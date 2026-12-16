import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import test from 'node:test';
import { SPEAKING_CLUB_ROOMS } from '../engine/speakingClubCatalog.ts';
import {
  evaluateMeowhubRoomPreviewFrame,
  MEOWHUB_ROOM_PREVIEW_PROFILES,
} from './meowhubRoomPreviewSpec.ts';

test('MEOWHUB_ROOM_PREVIEW_PROFILES covers every speaking-club room theme', () => {
  for (const room of SPEAKING_CLUB_ROOMS) {
    const profile = MEOWHUB_ROOM_PREVIEW_PROFILES[room.themeId];
    assert.ok(profile, `Missing preview motion profile for ${room.themeId}`);
    assert.equal(profile.themeId, room.themeId);
    assert.ok(profile.hostTempo > 0.5);
    assert.ok(profile.cameraOrbitAmpX > 0);
  }
});

test('evaluateMeowhubRoomPreviewFrame produces finite lively motion and freezes cleanly under reducedMotion', () => {
  for (const room of SPEAKING_CLUB_ROOMS) {
    const frameA = evaluateMeowhubRoomPreviewFrame(room.themeId, 0.35, 0, false);
    const frameB = evaluateMeowhubRoomPreviewFrame(room.themeId, 1.45, 1, false);
    const reducedA = evaluateMeowhubRoomPreviewFrame(room.themeId, 0.35, 0, true);
    const reducedB = evaluateMeowhubRoomPreviewFrame(room.themeId, 3.8, 1, true);

    assert.deepEqual(
      reducedA,
      reducedB,
      `${room.themeId} reducedMotion preview frame must stay stationary`
    );
    assert.equal(reducedA.cameraDriftX, 0);
    assert.equal(reducedA.hostA.eyeScaleY, 1);
    assert.equal(reducedA.hostB.eyeScaleY, 1);

    assert.notDeepEqual(frameA, frameB, `${room.themeId} active room preview should animate`);

    const numericValues = [
      frameB.cameraDriftX,
      frameB.cameraDriftY,
      frameB.cameraDriftZ,
      frameB.targetDriftX,
      frameB.targetDriftY,
      frameB.envElapsedSec,
      ...Object.values(frameB.hostA),
      ...Object.values(frameB.hostB),
    ];

    for (const val of numericValues) {
      assert.equal(Number.isFinite(val), true, `${room.themeId} frame has non-finite value`);
    }
  }
});

test('Meowhub room environments cover all 14 room themes, sRGB canvas textures, and deterministic disposal', () => {
  const propsSource = fs.readFileSync(path.resolve('src/three/meowhubProps.ts'), 'utf8');
  const texturesSource = fs.readFileSync(path.resolve('src/three/meowhubTextures.ts'), 'utf8');

  for (const room of SPEAKING_CLUB_ROOMS) {
    assert.ok(
      propsSource.includes(`'${room.themeId}'`),
      `meowhubProps.ts missing theme branch for ${room.themeId}`
    );
  }

  assert.ok(propsSource.includes('textures.forEach((t) => t.dispose())'));
  assert.ok(propsSource.includes('geometries.forEach((g) => g.dispose())'));
  assert.ok(propsSource.includes('materials.forEach((m) => m.dispose())'));
  assert.ok(texturesSource.includes('THREE.SRGBColorSpace'));
});

