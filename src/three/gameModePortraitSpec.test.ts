import assert from 'node:assert/strict';
import test from 'node:test';
import { GAME_MODE_IDS } from '../engine/gamesCatalog.ts';
import {
  evaluateGameModePortraitPose,
  GAME_MODE_PORTRAIT_SPECS,
} from './gameModePortraitSpec.ts';

test('GAME_MODE_PORTRAIT_SPECS covers all 8 game modes with distinct props and studio accents', () => {
  const seenProps = new Set<string>();
  const seenFrames = new Set<string>();

  for (const modeId of GAME_MODE_IDS) {
    const spec = GAME_MODE_PORTRAIT_SPECS[modeId];
    assert.ok(spec, `Missing 3D portrait spec for ${modeId}`);
    assert.equal(spec.modeId, modeId);
    assert.ok(spec.outfits.length >= 1, `${modeId} should equip mode-tailored outfits`);
    assert.equal(seenProps.has(spec.propKind), false, `Duplicate propKind for ${modeId}`);
    assert.equal(seenFrames.has(spec.frameClassName), false, `Duplicate frameClassName for ${modeId}`);
    seenProps.add(spec.propKind);
    seenFrames.add(spec.frameClassName);
  }
});

test('evaluateGameModePortraitPose produces smooth bounded motion and freezes cleanly under reducedMotion', () => {
  for (const modeId of GAME_MODE_IDS) {
    const poseA = evaluateGameModePortraitPose(modeId, 0.4, 0, false);
    const poseB = evaluateGameModePortraitPose(modeId, 1.35, 1, false);
    const reducedA = evaluateGameModePortraitPose(modeId, 0.4, 0, true);
    const reducedB = evaluateGameModePortraitPose(modeId, 3.2, 1, true);

    assert.deepEqual(reducedA, reducedB, `${modeId} reducedMotion pose should stay stationary`);
    assert.equal(reducedA.eyeScaleY, 1);

    for (const val of Object.values(poseB)) {
      assert.equal(Number.isFinite(val), true, `${modeId} pose contains non-finite value`);
    }

    assert.notDeepEqual(poseA, poseB, `${modeId} active portrait should animate over time`);
  }
});
