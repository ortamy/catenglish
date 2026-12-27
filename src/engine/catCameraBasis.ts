export type CameraTurnMode = 'strafe' | 'turn';

export interface CameraXZBasis {
  forwardX: number;
  forwardZ: number;
  rightX: number;
  rightZ: number;
}

export interface Vec2XZ {
  x: number;
  z: number;
}

/**
 * Normalizes keyboard input using physical `e.code` first so WASD / Q-E controls
 * work identically across English, Russian, Spanish, and other keyboard layouts.
 */
export function normalizeMovementCodeKey(code: string, key: string): string {
  switch (code) {
    case 'KeyW':
      return 'w';
    case 'KeyA':
      return 'a';
    case 'KeyS':
      return 's';
    case 'KeyD':
      return 'd';
    case 'KeyQ':
      return 'q';
    case 'KeyE':
      return 'e';
    case 'ArrowUp':
      return 'arrowup';
    case 'ArrowDown':
      return 'arrowdown';
    case 'ArrowLeft':
      return 'arrowleft';
    case 'ArrowRight':
      return 'arrowright';
    case 'Space':
      return ' ';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'shift';
    default:
      return (key || '').toLowerCase();
  }
}

/**
 * Projects a camera look direction onto the horizontal XZ plane and derives
 * orthonormal right-handed `forward` and `right = forward × up(0,1,0)` vectors.
 * Falls back safely to `(0, -1)` if looking nearly straight down/up.
 */
export function computeCameraXZBasis(
  camDirX: number,
  camDirZ: number,
  out: CameraXZBasis
): CameraXZBasis {
  const len = Math.hypot(camDirX, camDirZ);
  if (!Number.isFinite(len) || len < 1e-4) {
    out.forwardX = 0;
    out.forwardZ = -1;
    out.rightX = 1;
    out.rightZ = 0;
    return out;
  }
  const fx = camDirX / len;
  const fz = camDirZ / len;
  out.forwardX = fx;
  out.forwardZ = fz;
  // Cross product (fx, 0, fz) × (0, 1, 0) = (-fz, 0, fx)
  out.rightX = -fz;
  out.rightZ = fx;
  return out;
}

/**
 * Maps local movement input (`inputRight` in [-1, 1], `inputForward` in [-1, 1])
 * strictly into world XZ space using the camera's horizontal basis.
 * Diagonal magnitudes > 1 are normalized so diagonal speed never exceeds straight speed.
 */
export function mapInputToCameraWorldDir(
  inputRight: number,
  inputForward: number,
  basis: CameraXZBasis,
  out: Vec2XZ
): Vec2XZ {
  let wx = basis.rightX * inputRight + basis.forwardX * inputForward;
  let wz = basis.rightZ * inputRight + basis.forwardZ * inputForward;
  const len = Math.hypot(wx, wz);
  if (len > 1) {
    wx /= len;
    wz /= len;
  }
  out.x = len > 1e-5 ? wx : 0;
  out.z = len > 1e-5 ? wz : 0;
  return out;
}

/**
 * Computes camera orbit yaw step (radians) from Q/E (always) and A/D (in `'turn'` mode).
 * Positive delta orbits the camera counter-clockwise around the target (looking right).
 */
export function computeOrbitYawStep(
  qHeld: boolean,
  eHeld: boolean,
  aHeld: boolean,
  dHeld: boolean,
  turnMode: CameraTurnMode,
  dt: number,
  yawRateRadPerSec = 1.95
): number {
  let dir = 0;
  if (qHeld) dir += 1;
  if (eHeld) dir -= 1;
  if (turnMode === 'turn') {
    if (aHeld) dir += 1;
    if (dHeld) dir -= 1;
  }
  if (dir === 0 || !Number.isFinite(dt) || dt <= 0) return 0;
  const clamped = dir > 1 ? 1 : dir < -1 ? -1 : dir;
  return clamped * yawRateRadPerSec * dt;
}

/**
 * Zero-allocation horizontal rotation of an `(offsetX, offsetZ)` camera arm around Y.
 */
export function rotateOffsetAroundY(
  offsetX: number,
  offsetZ: number,
  angleRad: number,
  out: Vec2XZ
): Vec2XZ {
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  out.x = offsetX * c + offsetZ * s;
  out.z = -offsetX * s + offsetZ * c;
  return out;
}

/**
 * Strictly clamps camera polar angle to prevent top/bottom flip and gimbal lock.
 */
export function clampPolarAngleSafe(
  polarRad: number,
  minPolar = Math.PI * 0.14,
  maxPolar = Math.PI * 0.45
): number {
  if (!Number.isFinite(polarRad)) return (minPolar + maxPolar) * 0.5;
  return Math.max(minPolar, Math.min(maxPolar, polarRad));
}
