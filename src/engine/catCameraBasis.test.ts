import assert from 'node:assert/strict';
import test from 'node:test';

import {
  clampPolarAngleSafe,
  computeCameraXZBasis,
  computeOrbitYawStep,
  mapInputToCameraWorldDir,
  normalizeMovementCodeKey,
  rotateOffsetAroundY,
} from './catCameraBasis.ts';

function assertClose(actual: number, expected: number, eps = 1e-5) {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`
  );
}

test('computeCameraXZBasis projects forward and right strictly onto XZ across 0/90/180/270 deg and vertical edge', () => {
  const basis = { forwardX: 0, forwardZ: 0, rightX: 0, rightZ: 0 };

  // Facing -Z (default north)
  computeCameraXZBasis(0, -1, basis);
  assertClose(basis.forwardX, 0);
  assertClose(basis.forwardZ, -1);
  assertClose(basis.rightX, 1);
  assertClose(basis.rightZ, 0);

  // Facing +X (rotated 90° right)
  computeCameraXZBasis(1, 0, basis);
  assertClose(basis.forwardX, 1);
  assertClose(basis.forwardZ, 0);
  assertClose(basis.rightX, 0);
  assertClose(basis.rightZ, 1);

  // Facing +Z (rotated 180° — W must move +Z, S must move -Z, D must move -X)
  computeCameraXZBasis(0, 1, basis);
  assertClose(basis.forwardX, 0);
  assertClose(basis.forwardZ, 1);
  assertClose(basis.rightX, -1);
  assertClose(basis.rightZ, 0);

  // Facing -X (rotated 270°)
  computeCameraXZBasis(-1, 0, basis);
  assertClose(basis.forwardX, -1);
  assertClose(basis.forwardZ, 0);
  assertClose(basis.rightX, 0);
  assertClose(basis.rightZ, -1);

  // Straight-down degenerate camera safely falls back to -Z / +X (no NaN)
  computeCameraXZBasis(0, 0, basis);
  assertClose(basis.forwardX, 0);
  assertClose(basis.forwardZ, -1);
  assertClose(basis.rightX, 1);
  assertClose(basis.rightZ, 0);
});

test('mapInputToCameraWorldDir respects W/S/A/D camera basis and normalizes diagonals', () => {
  const basis = { forwardX: 0, forwardZ: 0, rightX: 0, rightZ: 0 };
  const out = { x: 0, z: 0 };

  // Camera looking east (+X)
  computeCameraXZBasis(1, 0, basis);

  // Pressing W goes +X (forward of camera), NOT -Z
  mapInputToCameraWorldDir(0, 1, basis, out);
  assertClose(out.x, 1);
  assertClose(out.z, 0);

  // Pressing S goes -X (not inverted)
  mapInputToCameraWorldDir(0, -1, basis, out);
  assertClose(out.x, -1);
  assertClose(out.z, 0);

  // Pressing D goes +Z (right of camera looking +X)
  mapInputToCameraWorldDir(1, 0, basis, out);
  assertClose(out.x, 0);
  assertClose(out.z, 1);

  // Diagonal W+D has unit length
  mapInputToCameraWorldDir(1, 1, basis, out);
  assertClose(Math.hypot(out.x, out.z), 1);
  assertClose(out.x, Math.SQRT1_2);
  assertClose(out.z, Math.SQRT1_2);
});

test('normalizeMovementCodeKey handles physical EN and RU layouts and arrow keys', () => {
  assert.equal(normalizeMovementCodeKey('KeyW', 'ц'), 'w');
  assert.equal(normalizeMovementCodeKey('KeyA', 'ф'), 'a');
  assert.equal(normalizeMovementCodeKey('KeyS', 'ы'), 's');
  assert.equal(normalizeMovementCodeKey('KeyD', 'в'), 'd');
  assert.equal(normalizeMovementCodeKey('KeyQ', 'й'), 'q');
  assert.equal(normalizeMovementCodeKey('KeyE', 'у'), 'e');
  assert.equal(normalizeMovementCodeKey('ArrowUp', 'ArrowUp'), 'arrowup');
  assert.equal(normalizeMovementCodeKey('ArrowDown', 'ArrowDown'), 'arrowdown');
  assert.equal(normalizeMovementCodeKey('Space', ' '), ' ');
  assert.equal(normalizeMovementCodeKey('ShiftLeft', 'Shift'), 'shift');
});

test('computeOrbitYawStep handles Q/E always and A/D only in turn mode', () => {
  assert.equal(computeOrbitYawStep(false, false, true, false, 'strafe', 0.1), 0);
  assert.ok(computeOrbitYawStep(false, false, true, false, 'turn', 0.1) > 0);
  assert.ok(computeOrbitYawStep(false, false, false, true, 'turn', 0.1) < 0);
  assert.ok(computeOrbitYawStep(true, false, false, false, 'strafe', 0.1) > 0);
  assert.ok(computeOrbitYawStep(false, true, false, false, 'strafe', 0.1) < 0);
  assert.equal(computeOrbitYawStep(true, true, false, false, 'strafe', 0.1), 0);
});

test('rotateOffsetAroundY preserves distance and clampPolarAngleSafe prevents flips', () => {
  const out = { x: 0, z: 0 };
  rotateOffsetAroundY(0, 10, Math.PI / 2, out);
  assertClose(out.x, 10);
  assertClose(out.z, 0);
  assertClose(Math.hypot(out.x, out.z), 10);

  assert.equal(clampPolarAngleSafe(0), Math.PI * 0.14);
  assert.equal(clampPolarAngleSafe(Math.PI), Math.PI * 0.45);
  assertClose(clampPolarAngleSafe(Number.NaN), (Math.PI * 0.14 + Math.PI * 0.45) * 0.5);
});
