import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CAT_CHEST_COIN_BURST_DURATION,
  CAT_CHEST_COIN_BURST_START,
  CAT_CHEST_COIN_COUNT,
  CAT_CHEST_CYCLE_SECONDS,
  buildCoinBurstSpecs,
  buildStaticCatChestPose,
  evaluateCatChestPose,
  evaluateCoinBurstPosition,
} from './catChestCelebrationMath.ts';

const WORKSPACE_ROOT = process.cwd();

test('cat chest loop hits every required beat in order', () => {
  const hold = evaluateCatChestPose(0.2);
  assert.equal(hold.phase, 'hold');
  assert.ok(hold.lidOpen < 0.05);
  assert.ok(hold.lift < 0.05);
  assert.equal(hold.coinsVisible, false);

  const open = evaluateCatChestPose(1.1);
  assert.equal(open.phase, 'open');
  assert.ok(open.lidOpen > 0.4 && open.lidOpen <= 1);

  const scatter = evaluateCatChestPose(1.8);
  assert.equal(scatter.phase, 'scatter');
  assert.ok(scatter.lidOpen > 0.95, 'lid stays open during coin scatter');
  assert.ok(scatter.coinsVisible, 'coins scatter after the chest opens');
  assert.ok(scatter.joy > 0.5, 'cat celebrates during scatter');

  const lift = evaluateCatChestPose(3.7);
  assert.equal(lift.phase, 'lift');
  assert.ok(lift.lift > 0.2 && lift.lift < 0.95, 'lift transitions smoothly');

  const cheer = evaluateCatChestPose(4.35);
  assert.equal(cheer.phase, 'cheer');
  assert.ok(cheer.lift > 0.95, 'chest is held overhead at peak');
  assert.ok(cheer.chestOffsetY > 1.72, 'overhead chest clears the cat ears');
  assert.ok(cheer.armScaleY > 1.8, 'arms stretch upward to hold the raised chest');
  assert.ok(cheer.leftArmX < -2.2, 'arms raise the chest above the head');
  assert.equal(cheer.coinsVisible, false, 'coins are not emitted while cheering');

  const lower = evaluateCatChestPose(5.1);
  assert.equal(lower.phase, 'lower');
  assert.ok(lower.lift > 0.05 && lower.lift < 0.95);

  const close = evaluateCatChestPose(5.9);
  assert.equal(close.phase, 'close');
  assert.ok(close.lift < 0.05, 'chest is lowered before the lid closes');
  assert.ok(close.lidOpen > 0.02 && close.lidOpen < 0.95);

  const settle = evaluateCatChestPose(6.25);
  assert.equal(settle.phase, 'settle');
  assert.ok(settle.lidOpen < 0.03, 'lid closes at the end of the loop');
  assert.ok(settle.coinsVisible === false);

  // Loop wraps seamlessly back to the hold beat.
  const wrapped = evaluateCatChestPose(CAT_CHEST_CYCLE_SECONDS + 0.2);
  assert.equal(wrapped.phase, 'hold');
  assert.ok(Math.abs(wrapped.lidOpen - hold.lidOpen) < 1e-6);
  assert.ok(Math.abs(wrapped.lift - hold.lift) < 1e-6);
});

test('pose remains finite and bounded across the full loop at 60 fps', () => {
  const step = 1 / 60;
  for (let t = 0; t <= CAT_CHEST_CYCLE_SECONDS + 0.5; t += step) {
    const pose = evaluateCatChestPose(t);
    for (const value of [
      pose.lidOpen,
      pose.lift,
      pose.chestOffsetY,
      pose.chestOffsetZ,
      pose.bodyBounceY,
      pose.leftArmX,
      pose.rightArmX,
      pose.armScaleY,
      pose.tailSwayY,
      pose.joy,
      pose.coinBurstProgress,
    ]) {
      assert.ok(Number.isFinite(value), `non-finite pose value at t=${t}`);
    }
    assert.ok(pose.lidOpen >= 0 && pose.lidOpen <= 1);
    assert.ok(pose.lift >= 0 && pose.lift <= 1);
    assert.ok(pose.joy >= 0 && pose.joy <= 1);
    assert.ok(pose.bodyBounceY >= 0 && pose.bodyBounceY <= 0.2);
    assert.ok(pose.chestOffsetY <= 2.0);
  }
});

test('reduced motion returns a stable, closed-chest held pose with no coins', () => {
  const staticPose = buildStaticCatChestPose();
  for (const t of [0, 1.5, 4.3, 5.9, 12.7]) {
    const pose = evaluateCatChestPose(t, true);
    assert.deepEqual(pose, staticPose);
    assert.equal(pose.lidOpen, 0);
    assert.equal(pose.lift, 0);
    assert.equal(pose.coinsVisible, false);
    assert.equal(pose.joy, 0);
  }
});

test('coin burst scatters deterministically in every direction around the chest', () => {
  const specsA = buildCoinBurstSpecs();
  const specsB = buildCoinBurstSpecs();
  assert.equal(specsA.length, CAT_CHEST_COIN_COUNT);
  assert.deepEqual(specsA, specsB);

  assert.ok(specsA.some((s) => s.vx > 0.3), 'coins fly right');
  assert.ok(specsA.some((s) => s.vx < -0.3), 'coins fly left');
  assert.ok(specsA.some((s) => s.vz > 0.5), 'coins fly toward viewer');
  assert.ok(specsA.some((s) => s.vz < -0.05), 'coins fan behind');
  assert.ok(specsA.every((s) => s.vy > 0), 'all coins launch upward');

  // Sample mid-burst: every coin is finite, above the floor and visible.
  const mid = CAT_CHEST_COIN_BURST_DURATION * 0.45;
  const positions = specsA.map((spec) => evaluateCoinBurstPosition(spec, mid));
  assert.ok(positions.every((p) => p.visible && p.scale > 0));
  assert.ok(positions.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)));
  assert.ok(positions.every((p) => p.y >= 0.045));
  assert.ok(positions.some((p) => p.x > 0.25) && positions.some((p) => p.x < -0.25));

  // Outside the burst window every coin is hidden.
  for (const t of [0, -1, CAT_CHEST_COIN_BURST_DURATION]) {
    const p = evaluateCoinBurstPosition(specsA[0], t);
    assert.equal(p.visible, false);
    assert.equal(p.scale, 0);
  }
  assert.equal(evaluateCoinBurstPosition(specsA[0], mid, true).visible, false);

  // Progress stays within the scatter phase.
  const scatterStart = evaluateCatChestPose(CAT_CHEST_COIN_BURST_START + 0.05);
  assert.ok(scatterStart.coinsVisible);
  const scatterEnd = evaluateCatChestPose(
    CAT_CHEST_COIN_BURST_START + CAT_CHEST_COIN_BURST_DURATION + 0.05
  );
  assert.equal(scatterEnd.coinsVisible, false);
});

test('Invite & Earn swaps 2D cat/mouse SVG for the 3D cat with chest and 3D gift icons', () => {
  const inviteSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/InviteEarnView.tsx'),
    'utf8'
  );
  assert.ok(!inviteSrc.includes('CatMouseHeaderAccent'), 'old 2D cat/mouse accent must be removed');
  assert.ok(!/<svg[\s\S]*?cat silhouette/i.test(inviteSrc), 'no 2D cat SVG in invite view');
  assert.ok(inviteSrc.includes('InviteCatChest3D'), '3D animated cat with chest is mounted');
  assert.ok(inviteSrc.includes('GiftIcon3D'), 'gift icons use the shared 3D gift box');
  assert.ok(!/<Gift\s+className=/.test(inviteSrc), 'no remaining lucide 2D Gift icons in invite view');

  const catSceneSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/catChestCelebration3D.ts'),
    'utf8'
  );
  assert.ok(catSceneSrc.includes('buildCatRig'), 'uses the canonical Catenglish 3D cat rig');
  assert.ok(catSceneSrc.includes('lidGroup.rotation.x'), 'animates the chest lid');
  assert.ok(catSceneSrc.includes('CatChestCoinEntry') && catSceneSrc.includes('evaluateCoinBurstPosition'));

  const componentSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/InviteCatChest3D.tsx'),
    'utf8'
  );
  assert.ok(componentSrc.includes('IntersectionObserver'), 'pauses when offscreen');
  assert.ok(componentSrc.includes('visibilitychange'), 'pauses when tab is hidden');
  assert.ok(componentSrc.includes('detectSoftwareWebGL'), 'respects software WebGL throttle');
  assert.ok(componentSrc.includes('scheduleWebGLFrame'), 'uses shared adaptive frame scheduler');
  assert.ok(componentSrc.includes('webglcontextlost'), 'falls back on context loss');
  assert.ok(!componentSrc.includes('<svg'), 'fallback is CSS-only, not a 2D SVG icon');
});
