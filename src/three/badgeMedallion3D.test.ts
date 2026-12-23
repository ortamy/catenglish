import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BADGE_DEFINITIONS } from '../data/badges';
import {
  BADGE_MEDALLION_SPECS,
  disposeBadgeMedallionPool,
  evaluateBadgeMedallionPose,
  getSharedBadgeMedallionPool,
  resolveBadgeMedallionId,
} from './badgeMedallion3D';

test('all 12 BADGE_DEFINITIONS have dedicated 3D medallion specs with finite parameters', () => {
  assert.equal(BADGE_DEFINITIONS.length, 12);
  for (const badge of BADGE_DEFINITIONS) {
    const spec = BADGE_MEDALLION_SPECS[badge.id as keyof typeof BADGE_MEDALLION_SPECS];
    assert.ok(spec, `Missing BADGE_MEDALLION_SPECS entry for ${badge.id}`);
    assert.equal(spec.id, badge.id);
    assert.ok(spec.outfits.length > 0, `Expected outfits for ${badge.id}`);
    assert.ok(Number.isFinite(spec.baseYaw));
    assert.ok(Number.isFinite(spec.basePitch));
    assert.ok(Number.isFinite(spec.accentHex));
    assert.ok(Number.isFinite(spec.discTintHex));
    assert.ok(Number.isFinite(spec.rimHex));
    assert.ok(Number.isFinite(spec.keyLightHex));
    assert.equal(resolveBadgeMedallionId(badge.id), badge.id);
  }
  assert.equal(resolveBadgeMedallionId('unknown-badge'), 'grammar-professor');
});

test('evaluateBadgeMedallionPose produces finite transforms and freezes cleanly under reducedMotion', () => {
  for (const badge of BADGE_DEFINITIONS) {
    const animated = evaluateBadgeMedallionPose(badge.id, 1.8, 0.75, true, false);
    for (const [k, val] of Object.entries(animated)) {
      assert.ok(Number.isFinite(val), `${badge.id}.${k} must be finite`);
    }

    const reducedA = evaluateBadgeMedallionPose(badge.id, 0.0, 0.0, true, true);
    const reducedB = evaluateBadgeMedallionPose(badge.id, 9.5, 1.0, false, true);
    assert.deepEqual(reducedA, reducedB, `${badge.id} reducedMotion pose must stay frozen`);
  }

  // First Purr shows relaxed purr eyes when idle and opens eyes on hover
  const purrIdle = evaluateBadgeMedallionPose('first-purr', 0, 0, true, false);
  const purrHover = evaluateBadgeMedallionPose('first-purr', 0, 1, true, false);
  assert.ok(purrIdle.eyeScaleY < 0.5);
  assert.ok(purrHover.eyeScaleY > 0.8);
});

test('SharedBadgeMedallionPool gracefully handles Node environments without DOM/WebGL', () => {
  const pool = getSharedBadgeMedallionPool();
  assert.equal(pool.getCachedModelCount(), 0);
  disposeBadgeMedallionPool();
});

test('CatBadgeEmblem loads 3D medallions lazily without inline 2D SVG badge illustrations and keeps BadgesGallery testids', () => {
  const emblemSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatBadgeEmblem.tsx'),
    'utf8'
  );
  const gallerySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/BadgesGallery.tsx'),
    'utf8'
  );

  assert.match(emblemSrc, /import\('\.\.\/three\/badgeMedallion3D'\)/);
  assert.equal(/renderBadgeIllustration|<svg/i.test(emblemSrc), false);
  assert.match(emblemSrc, /rounded-full overflow-hidden/);
  // Flat studio rule: the locked medallion shell is a solid slate surface (no gradient).
  assert.match(emblemSrc, /bg-slate-700/);
  assert.equal(/bg-gradient-to-br/.test(emblemSrc), false);

  for (const requiredTestId of [
    'badges-gallery',
    'badges-gallery-summary',
    'badges-filter-',
    'badge-spotlight',
    'badge-spotlight-title',
    'badge-spotlight-cta',
    'badges-empty-filter',
    'badges-grid',
    'badge-card-',
  ]) {
    assert.ok(gallerySrc.includes(requiredTestId), `Missing testid ${requiredTestId} in BadgesGallery`);
  }
});
