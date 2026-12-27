import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BOAT_HOP_ARC_HEIGHT,
  computeBoatSeatWorldPose,
  computeNearestSafeAnchor,
  createRecoveryWatchdogRuntime,
  evaluateParabolicHop,
  findSafeDismountPoint,
  isCatStateInvalid,
  stepTerrainRecoveryWatchdog,
} from './catBoatAndRecovery.ts';

test('computeBoatSeatWorldPose locks cat to boat local offset with bob, pitch, roll, and yaw', () => {
  const out = { x: 0, y: 0, z: 0, yaw: 0, pitchRad: 0, rollRad: 0 };
  computeBoatSeatWorldPose(10, -0.1, 20, 0, 0, 0, out);
  assert.ok(Math.abs(out.x - 10) < 1e-6);
  assert.ok(Math.abs(out.y - 0.48) < 1e-6);
  assert.ok(Math.abs(out.z - 19.65) < 1e-6);

  // Rotate boat 90 deg around Y (heading +X): local z=-0.35 moves toward -X
  computeBoatSeatWorldPose(10, -0.1, 20, Math.PI / 2, 0.05, -0.04, out);
  assert.ok(Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z));
  assert.ok(out.x < 10, 'seat should trail behind boat heading');
  assert.equal(out.yaw, Math.PI / 2);
});

test('evaluateParabolicHop produces smooth arc, yaw alignment, and squash/stretch', () => {
  const pose = { x: 0, y: 0, z: 0, yaw: 0, scaleXZ: 1, scaleY: 1 };
  const from = { x: 0, y: 0.2, z: 0 };
  const to = { x: 2, y: 0.6, z: 0 };

  evaluateParabolicHop(from, to, 0, Math.PI / 2, 0, BOAT_HOP_ARC_HEIGHT, pose);
  assert.equal(pose.x, 0);
  assert.equal(pose.y, 0.2);
  assert.equal(pose.yaw, 0);

  evaluateParabolicHop(from, to, 0, Math.PI / 2, 0.5, BOAT_HOP_ARC_HEIGHT, pose);
  assert.ok(pose.y > 1.4, 'mid-air hop must rise above linear midpoint');
  assert.ok(pose.scaleY > 1.05, 'mid-air hop should stretch vertically');
  assert.ok(Math.abs(pose.yaw - Math.PI / 4) < 1e-6);

  evaluateParabolicHop(from, to, 0, Math.PI / 2, 1, BOAT_HOP_ARC_HEIGHT, pose);
  assert.equal(pose.x, 2);
  assert.equal(pose.y, 0.6);
  assert.equal(pose.yaw, Math.PI / 2);
});

test('findSafeDismountPoint never selects deep water or blocked spots', () => {
  const dock = { x: -13.6, y: 0.4, z: 42.0 };
  // Near dock: snaps cleanly to dock anchor
  const nearDock = findSafeDismountPoint(
    -13.6,
    45.2,
    0,
    dock,
    () => -0.8,
    () => false
  );
  assert.equal(nearDock.x, dock.x);
  assert.equal(nearDock.z, dock.z);

  // Far from dock with dry shore only on starboard (+X)
  const farShore = findSafeDismountPoint(
    30,
    40,
    0,
    dock,
    (x) => (x >= 32.0 ? 0.65 : -0.7),
    (x, z) => Math.abs(x - 32.6) < 0.2 && Math.abs(z - 40) < 0.2
  );
  assert.ok(farShore.y >= 0.65, 'should pick dry ground rather than water');
  assert.ok(!(Math.abs(farShore.x - 32.6) < 0.2 && Math.abs(farShore.z - 40) < 0.2));

  // Far from dock in open deep water with no dry land nearby: falls back to dock
  const deepWater = findSafeDismountPoint(
    40,
    80,
    0,
    dock,
    () => -2.0,
    () => false
  );
  assert.equal(deepWater.x, dock.x);
  assert.equal(deepWater.z, dock.z);
});

test('watchdog ignores seated states and triggers only after >0.5s invalid', () => {
  const bounds = { minX: -56, maxX: 56, minZ: -48, maxZ: 48 };
  assert.equal(isCatStateInvalid({ x: NaN, y: 0, z: 0 }, bounds, () => 0), true);
  assert.equal(isCatStateInvalid({ x: 0, y: -1.0, z: 0 }, bounds, () => 0), true);
  assert.equal(isCatStateInvalid({ x: 90, y: 0, z: 0 }, bounds, () => 0), true);
  assert.equal(isCatStateInvalid({ x: 0, y: 0.02, z: 0 }, bounds, () => 0), false);

  const rt = createRecoveryWatchdogRuntime();
  assert.equal(stepTerrainRecoveryWatchdog(rt, true, true, 1.0), false);
  assert.equal(rt.invalidSec, 0);

  assert.equal(stepTerrainRecoveryWatchdog(rt, false, true, 0.2), false);
  assert.equal(stepTerrainRecoveryWatchdog(rt, false, true, 0.2), false);
  assert.equal(stepTerrainRecoveryWatchdog(rt, false, true, 0.15), true);
  assert.equal(rt.recoveryCount, 1);
  assert.equal(rt.invalidSec, 0);

  // Brief valid frame clears timer
  assert.equal(stepTerrainRecoveryWatchdog(rt, false, true, 0.2), false);
  assert.equal(stepTerrainRecoveryWatchdog(rt, false, false, 0.016), false);
  assert.equal(rt.invalidSec, 0);
});

test('computeNearestSafeAnchor selects closest finite ground anchor', () => {
  const anchors = [
    { x: 0, y: 0, z: 0 },
    { x: -13.6, y: 0.4, z: 42 },
    { x: NaN, y: 0, z: 10 },
  ];
  const near = computeNearestSafeAnchor({ x: -10, y: -5, z: 39 }, anchors, anchors[0]);
  assert.equal(near.x, -13.6);
  const onNaN = computeNearestSafeAnchor({ x: NaN, y: 0, z: 0 }, anchors, anchors[0]);
  assert.equal(onNaN.x, 0);
});
