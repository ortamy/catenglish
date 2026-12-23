import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  applyChestCatPose,
  buildChestCatScene,
  evaluateChestCatPose,
  evaluateChestCoin,
  CHEST_CAT_CYCLE_SEC,
  CHEST_COIN_COUNT,
} from './chestCat3D.ts';
import type { CatMaterialLibrary } from './catMaterials';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function materialProxy(): CatMaterialLibrary {
  return new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as CatMaterialLibrary;
}

const wrap = (t: number) => ((t % CHEST_CAT_CYCLE_SEC) + CHEST_CAT_CYCLE_SEC) % CHEST_CAT_CYCLE_SEC;

test('evaluateChestCatPose cycles open -> toss -> triumph -> settle and closes the lid again', () => {
  const at = (f: number) => evaluateChestCatPose(wrap(f * CHEST_CAT_CYCLE_SEC));

  const cycleStart = at(0.0);
  const openPeak = at(0.19);
  const tossMid = at(0.3);
  const triumphPeak = at(0.62);
  const settleEnd = at(0.995);

  assert.equal(cycleStart.phase, 'open');
  assert.equal(openPeak.phase, 'open');
  assert.equal(tossMid.phase, 'toss');
  assert.equal(triumphPeak.phase, 'triumph');
  assert.equal(settleEnd.phase, 'settle');

  // Lid: closed at the start, wide open through the toss and triumph, closed at the end.
  assert.ok(cycleStart.lidAngle < 0.05, 'lid starts closed');
  assert.ok(openPeak.lidAngle > 1.6, 'lid swings wide open in the open beat');
  assert.ok(tossMid.lidAngle > 1.5, 'lid stays open while coins scatter');
  assert.ok(triumphPeak.lidAngle > 1.5, 'lid stays open while the chest is raised');
  assert.ok(settleEnd.lidAngle < 0.08, 'lid closes again at the end of the settle beat');

  // Arms: cradling while tossing, fully raised overhead during the triumph.
  assert.ok(tossMid.armsUp < 0.05, 'arms hold the chest at belly height while tossing');
  assert.ok(triumphPeak.armsUp > 0.95, 'arms lift the chest overhead in the triumph beat');
  assert.ok(settleEnd.armsUp < 0.05, 'arms come back down before the loop restarts');
  assert.ok(triumphPeak.chestLift > 0.95, 'chest is lifted overhead');
  assert.ok(settleEnd.chestLift < 0.05, 'chest is lowered before the loop restarts');

  // Coins: hidden while closed, scattered at the mid-toss, gone by the triumph peak.
  assert.ok(at(0.44).coinSpread > 0.9, 'coins are widely scattered by the end of the toss beat');
  assert.ok(tossMid.coinSpread > 0.45, 'coins are already streaming out in the toss beat');
  assert.equal(at(0.78).coinSpread < 0.01, true, 'coins have finished before the chest is lowered and closed');
  assert.ok(triumphPeak.hopY > 0.01, 'the happy hop lifts the cat during the triumph');

  // All values finite across the full cycle and beyond.
  for (let i = 0; i < 200; i++) {
    const pose = evaluateChestCatPose((i / 200) * CHEST_CAT_CYCLE_SEC * 3.5);
    for (const [k, v] of Object.entries(pose)) {
      if (typeof v === 'number') assert.ok(Number.isFinite(v), `${k} finite at step ${i}`);
    }
    assert.ok(pose.lidAngle >= 0 && pose.lidAngle <= 2.1, 'lid angle bounded');
    assert.ok(pose.armsUp >= -0.001 && pose.armsUp <= 1.001, 'armsUp bounded 0..1');
  }
});

test('evaluateChestCoin scatters coins to both sides and above the chest mouth', () => {
  let left = 0;
  let right = 0;
  let up = 0;
  for (let i = 0; i < CHEST_COIN_COUNT; i++) {
    const mid = evaluateChestCoin(i, 0.55, 0.6);
    assert.equal(mid.visible, true);
    for (const v of [mid.x, mid.y, mid.z, mid.rotX, mid.rotY, mid.scale]) {
      assert.ok(Number.isFinite(v), 'coin state finite');
    }
    if (mid.x < -0.15) left++;
    if (mid.x > 0.15) right++;
    if (mid.y > 0.1) up++;
  }
  assert.ok(left >= 3, `expected coins flying left, got ${left}`);
  assert.ok(right >= 3, `expected coins flying right, got ${right}`);
  assert.ok(up >= 8, `expected coins arcing upward, got ${up}`);

  const hidden = evaluateChestCoin(0, 0, 1.2);
  assert.equal(hidden.visible, false, 'coins are pooled off while the lid is closed');
});

test('applyChestCatPose moves the chest from belly height to above the head and back', () => {
  const scene = buildChestCatScene(null, materialProxy());
  try {
    const STEP = 1 / 60;
    const runTo = (target: number) => {
      let t = 0;
      let pose = evaluateChestCatPose(0);
      while (t < target) {
        t = Math.min(target, t + STEP);
        pose = evaluateChestCatPose(t);
        applyChestCatPose(scene, t);
      }
      return pose;
    };
    const rest = runTo(0.02 * CHEST_CAT_CYCLE_SEC);
    const restY = scene.restPosition.y + scene.rig.bodyPivot.position.y;
    assert.ok(Math.abs(scene.chestPivot.position.y - restY) < 0.15, 'chest pivot sits at belly height at rest');
    assert.ok(Math.abs(restY - 0.3) < 0.1, 'chest rests in the paws near belly height');
    assert.equal(rest.phase, 'open');

    // Mid-triumph: chest y must be above the ear tips (~1.78 world units above the base).
    const triumph = runTo(0.66 * CHEST_CAT_CYCLE_SEC);
    assert.ok(triumph.armsUp > 0.9);
    const chestTopY = scene.chestPivot.position.y + 0.55 * Math.cos(scene.chestPivot.rotation.x);
    assert.ok(chestTopY > 1.95, `chest top (${chestTopY.toFixed(2)}) should clear the ear tips`);

    // Settle: chest back in the paws and lid closed.
    const settled = runTo(0.995 * CHEST_CAT_CYCLE_SEC);
    assert.ok(settled.lidAngle < 0.08);
    assert.ok(scene.chestPivot.position.y < 0.62, 'chest lowered back down');
  } finally {
    scene.dispose();
  }
});

test('chest cat scene uses the canonical cat rig and a hinged 3D chest, with no paused loop in Node', () => {
  const scene = buildChestCatScene(null, materialProxy());
  try {
    assert.ok(scene.rig && scene.rig.headGroup && scene.rig.leftArm && scene.rig.rightArm);
    assert.equal(scene.chestLid.parent, scene.chestPivot, 'lid is hinged to the chest body');
    assert.equal(scene.coins.length, CHEST_COIN_COUNT);
    assert.ok(scene.sparkles.length >= 8);
    assert.equal(scene.rig.pointerStick.visible, false, 'teacher pointer hidden in the promo hero');
  } finally {
    scene.dispose();
  }
});

test('ChestCatHero3D matches the guardrails (non-2D, visibility pause, reduced motion, single controller)', () => {
  const heroSrc = readProjectFile('src/components/ChestCatHero3D.tsx');
  assert.ok(heroSrc.includes('ChestCatController'), 'uses the shared chest cat controller');
  assert.ok(heroSrc.includes('IntersectionObserver'), 'pauses off-screen via IntersectionObserver');
  assert.ok(heroSrc.includes('reducedMotion'), 'supports reducedMotion');
  assert.ok(heroSrc.includes('staticSceneMode'), 'supports staticSceneMode');
  assert.ok(!heroSrc.includes('<svg'), 'no 2D SVG fallback arrow or icons in the hero');

  const engineSrc = readProjectFile('src/three/chestCat3D.ts');
  assert.equal(/from-slate-600 via-slate-700 to-slate-800/.test(engineSrc), false);
  assert.ok(engineSrc.includes('visibilitychange'), 'pauses on hidden tab');
  assert.ok(engineSrc.includes('webglcontextlost'), 'handles context loss');
  assert.ok(engineSrc.includes('webglcontextrestored'), 'handles context restore');
  assert.ok(engineSrc.includes('isSoftwareGl'), 'degrades to a single static frame under software GL');
  assert.ok(engineSrc.includes('dispose'), 'disposes GPU resources');
});

test('Invite & Earn replaced the 2D cat/mouse accent and uses the 3D gift icons', () => {
  const inviteSrc = readProjectFile('src/components/InviteEarnView.tsx');
  assert.equal(inviteSrc.includes('CatMouseHeaderAccent'), false, '2D cat + mouse accent removed');
  assert.equal(inviteSrc.includes('<svg'), false, 'no inline 2D SVG in Invite & Earn');
  assert.equal(inviteSrc.includes('<Gift '), false, 'no lucide 2D Gift icon remains');
  assert.ok(inviteSrc.includes('<ChestCatHero3D'), 'renders the animated 3D chest cat');
  assert.ok(inviteSrc.includes('invite-chest-cat-3d-wrap'), 'invite hero wrapper kept');
  assert.ok(inviteSrc.includes('invite-header-gift-3d'), '3D gift in the invite header');
  assert.ok(inviteSrc.includes('bg-emerald-600'), 'copy link button is flat emerald');
  assert.equal(inviteSrc.includes('bg-gradient'), false, 'no gradient backgrounds in Invite & Earn');

  for (const rel of [
    'src/components/AccountSyncModal.tsx',
    'src/components/CatOutfitShopView.tsx',
    'src/components/LessonCompleteOverlay.tsx',
    'src/components/MysteryDropBanner.tsx',
  ]) {
    const src = readProjectFile(rel);
    assert.equal(src.includes('<Gift '), false, `${rel} must not render the 2D lucide Gift icon`);
    assert.ok(src.includes('InlineGift3D') || src.includes('GiftIcon3D'), `${rel} must render a 3D gift icon`);
  }
});

test('Share card preview keeps QR and actions separated and equal-height with the invite card', () => {
  const shareSrc = readProjectFile('src/components/ShareCatCardPanel.tsx');
  assert.ok(shareSrc.includes('data-testid="share-card-qr-box"'), 'QR has its own flex column');
  assert.equal(shareSrc.includes('bg-gradient'), false, 'share panel is flat');
  assert.equal(/createLinearGradient/.test(shareSrc), false, 'PNG export uses a flat studio background');
  assert.ok(shareSrc.includes('hideOwnHeader'), 'invite card owns a single title');
  assert.ok(shareSrc.includes('share-card-copy-caption-btn'));
  assert.ok(shareSrc.includes('share-card-download-btn'));
  assert.ok(shareSrc.includes('mt-auto'), 'actions pinned to bottom for equal-height columns');

  const inviteSrc = readProjectFile('src/components/InviteEarnView.tsx');
  assert.ok(inviteSrc.includes('data-testid="invite-share-row"'));
  assert.ok(inviteSrc.includes('items-stretch'), 'columns stretch to equal height');
  assert.ok(inviteSrc.includes('invite-gift-link-card'));
  assert.ok(inviteSrc.includes('invite-share-card-block'));
});

test('Flat surface rule: no gradient utility backgrounds remain on pages; gradient only on footer wordmark and CTA buttons', () => {
  const offenders: string[] = [];
  const roots = ['src/components', 'src/three'];
  for (const dir of roots) {
    for (const entry of fs.readdirSync(path.resolve(process.cwd(), dir))) {
      if (!/\.(tsx|ts)$/.test(entry) || /\.test\./.test(entry)) continue;
      const src = readProjectFile(`${dir}/${entry}`);
      const hits = src.match(/bg-gradient-to-[a-z]+|bg-linear-to-[a-z]+/g) ?? [];
      if (hits.length > 0) offenders.push(`${dir}/${entry}: ${hits.length}`);
    }
  }
  assert.deepEqual(offenders, [], `gradient background utilities remain: ${offenders.join(', ')}`);

  const css = readProjectFile('src/index.css');
  assert.ok(/\.bg-gradient-to-b[\s\S]*background-image:\s*none !important/.test(css), 'global flat-surface guard present');
  assert.ok(css.includes('.catenglish-footer-wordmark'), 'footer wordmark gradient kept');
  assert.ok(css.includes('.catenglish-cta-gradient'), 'primary CTA gradient kept');

  const footer = readProjectFile('src/components/SiteFooter.tsx');
  assert.ok(footer.includes('catenglish-footer-wordmark'));
  assert.ok(footer.includes('catenglish-cta-gradient'));

  const landing = readProjectFile('src/components/LandingView.tsx');
  const ctaCount = (landing.match(/catenglish-cta-gradient/g) ?? []).length;
  assert.equal(ctaCount, 3, 'hero, five-minute and final landing CTAs carry the CTA gradient');
});
