/**
 * Pure boat state machine, parabolic boarding/dismounting kinematics,
 * safe shore dismount solver, and terrain/NaN recovery watchdog.
 *
 * Zero Three.js imports, SSR-safe, zero per-frame allocations.
 */

export type BoatControlState = 'on_foot' | 'boarding' | 'piloting' | 'dismounting';

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface BoundsXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BoatSeatWorldPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitchRad: number;
  rollRad: number;
}

export interface ParabolicHopPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  scaleXZ: number;
  scaleY: number;
}

export interface BoatHopRuntime {
  mode: 'boarding' | 'dismounting';
  elapsedSec: number;
  durationSec: number;
  arcHeight: number;
  from: Vec3Like;
  to: Vec3Like;
  fromYaw: number;
  toYaw: number;
}

export interface RecoveryWatchdogRuntime {
  invalidSec: number;
  recoveryCount: number;
}

export const BOAT_BOARDING_RADIUS = 5.4;
export const BOAT_HOP_DURATION_SEC = 0.56;
export const BOAT_HOP_ARC_HEIGHT = 1.15;
export const BOAT_SEAT_LOCAL_OFFSET: Readonly<Vec3Like> = { x: 0, y: 0.58, z: -0.35 };

export const RECOVERY_WATCHDOG_THRESHOLD_SEC = 0.5;
export const TERRAIN_UNDER_TOLERANCE = 0.35;
export const TERRAIN_CLAMP_EPSILON = 0.02;
export const BOAT_DISMOUNT_WATER_LEVEL = 0.0;
export const BOAT_DISMOUNT_MIN_DRY_CLEARANCE = 0.16;

export function shortestAngleDelta(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function isFiniteVec3(pos: Vec3Like | null | undefined): pos is Vec3Like {
  return (
    !!pos &&
    Number.isFinite(pos.x) &&
    Number.isFinite(pos.y) &&
    Number.isFinite(pos.z)
  );
}

export function sanitizeVec3(pos: Vec3Like, fallback: Vec3Like, out: Vec3Like): Vec3Like {
  out.x = Number.isFinite(pos.x) ? pos.x : fallback.x;
  out.y = Number.isFinite(pos.y) ? pos.y : fallback.y;
  out.z = Number.isFinite(pos.z) ? pos.z : fallback.z;
  return out;
}

/**
 * Computes the cat's exact world seat transform locked to the boat's local seat anchor,
 * including bob, pitch, roll, and heading yaw so the cat never drops or desyncs.
 */
export function computeBoatSeatWorldPose(
  boatX: number,
  boatY: number,
  boatZ: number,
  boatYaw: number,
  boatRollRad: number,
  boatPitchRad: number,
  out: BoatSeatWorldPose,
  localOffset: Vec3Like = BOAT_SEAT_LOCAL_OFFSET
): BoatSeatWorldPose {
  const cp = Math.cos(boatPitchRad);
  const sp = Math.sin(boatPitchRad);
  const cr = Math.cos(boatRollRad);
  const sr = Math.sin(boatRollRad);
  const cy = Math.cos(boatYaw);
  const sy = Math.sin(boatYaw);

  // Rotate local offset by pitch (X), then roll (Z), then yaw (Y)
  const y1 = localOffset.y * cp - localOffset.z * sp;
  const z1 = localOffset.y * sp + localOffset.z * cp;
  const x2 = localOffset.x * cr - y1 * sr;
  const y2 = localOffset.x * sr + y1 * cr;
  const rx = x2 * cy + z1 * sy;
  const rz = -x2 * sy + z1 * cy;

  out.x = Number.isFinite(boatX + rx) ? boatX + rx : 0;
  out.y = Number.isFinite(boatY + y2) ? boatY + y2 : 0.56;
  out.z = Number.isFinite(boatZ + rz) ? boatZ + rz : 0;
  out.yaw = Number.isFinite(boatYaw) ? boatYaw : 0;
  out.pitchRad = Number.isFinite(boatPitchRad) ? boatPitchRad : 0;
  out.rollRad = Number.isFinite(boatRollRad) ? boatRollRad : 0;
  return out;
}

/**
 * Smooth parabolic jump-arc with yaw alignment and squash/stretch envelope
 * for boarding and dismounting the boat.
 */
export function evaluateParabolicHop(
  from: Vec3Like,
  to: Vec3Like,
  fromYaw: number,
  toYaw: number,
  tRaw: number,
  arcHeight: number,
  out: ParabolicHopPose
): ParabolicHopPose {
  const t = Math.max(0, Math.min(1, Number.isFinite(tRaw) ? tRaw : 0));
  const smoothT = t * t * (3 - 2 * t);

  out.x = from.x + (to.x - from.x) * smoothT;
  out.z = from.z + (to.z - from.z) * smoothT;
  const baseY = from.y + (to.y - from.y) * smoothT;
  out.y = baseY + 4 * arcHeight * t * (1 - t);
  out.yaw = fromYaw + shortestAngleDelta(fromYaw, toYaw) * smoothT;

  if (t < 0.16) {
    const p = t / 0.16;
    const dip = Math.sin(p * Math.PI);
    out.scaleXZ = 1 + dip * 0.13;
    out.scaleY = 1 - dip * 0.15;
  } else if (t <= 0.84) {
    const p = (t - 0.16) / 0.68;
    const stretch = Math.sin(p * Math.PI);
    out.scaleXZ = 1 - stretch * 0.1;
    out.scaleY = 1 + stretch * 0.14;
  } else {
    const p = (t - 0.84) / 0.16;
    const squash = Math.sin(p * Math.PI);
    out.scaleXZ = 1 + squash * 0.16;
    out.scaleY = 1 - squash * 0.17;
  }
  return out;
}

const DISMOUNT_LOCAL_PROBES: ReadonlyArray<{ side: number; fwd: number }> = [
  { side: 2.6, fwd: 0 },
  { side: -2.6, fwd: 0 },
  { side: 0, fwd: -2.8 },
  { side: 0, fwd: 2.8 },
  { side: 3.6, fwd: -1.4 },
  { side: -3.6, fwd: -1.4 },
  { side: 3.6, fwd: 1.4 },
  { side: -3.6, fwd: 1.4 },
  { side: 4.8, fwd: 0 },
  { side: -4.8, fwd: 0 },
];

/**
 * Finds the safest dry, unobstructed dock/shore landing position when dismounting a boat.
 * Never returns deep water or a blocked collider point; falls back cleanly to dockAnchor.
 */
export function findSafeDismountPoint(
  boatX: number,
  boatZ: number,
  boatYaw: number,
  dockAnchor: Vec3Like,
  terrainHeightAt: (x: number, z: number) => number,
  isBlockedFn?: (x: number, z: number, y: number) => boolean,
  waterLevel: number = BOAT_DISMOUNT_WATER_LEVEL
): Vec3Like {
  const safeDockTerrainY = terrainHeightAt(dockAnchor.x, dockAnchor.z);
  const safeDockY = Math.max(
    Number.isFinite(dockAnchor.y) ? dockAnchor.y : 0.25,
    Number.isFinite(safeDockTerrainY) ? safeDockTerrainY + TERRAIN_CLAMP_EPSILON : 0.25
  );
  const fallback: Vec3Like = { x: dockAnchor.x, y: safeDockY, z: dockAnchor.z };

  // Prefer the pier/dock anchor directly if we're reasonably close to it (keeps dock flow crisp).
  if (Math.hypot(boatX - dockAnchor.x, boatZ - dockAnchor.z) <= 10) {
    if (!isBlockedFn || !isBlockedFn(fallback.x, fallback.z, fallback.y)) {
      return fallback;
    }
  }

  const cy = Math.cos(boatYaw);
  const sy = Math.sin(boatYaw);
  const minDryY = waterLevel + BOAT_DISMOUNT_MIN_DRY_CLEARANCE;

  for (let i = 0; i < DISMOUNT_LOCAL_PROBES.length; i++) {
    const probe = DISMOUNT_LOCAL_PROBES[i];
    const cx = boatX + probe.side * cy + probe.fwd * sy;
    const cz = boatZ - probe.side * sy + probe.fwd * cy;
    if (!Number.isFinite(cx) || !Number.isFinite(cz)) continue;
    const ty = terrainHeightAt(cx, cz);
    if (!Number.isFinite(ty) || ty < minDryY) continue;
    const py = ty + TERRAIN_CLAMP_EPSILON;
    if (isBlockedFn && isBlockedFn(cx, cz, py)) continue;
    return { x: cx, y: py, z: cz };
  }

  return fallback;
}

/**
 * Checks whether the player cat is invalid (NaN/Infinity, out of bounds, or under terrain).
 */
export function isCatStateInvalid(
  pos: Vec3Like | null | undefined,
  bounds: BoundsXZ,
  terrainHeightAt: (x: number, z: number) => number,
  options?: { graceMargin?: number; underTerrainTolerance?: number }
): boolean {
  if (!isFiniteVec3(pos)) return true;
  const grace = options?.graceMargin ?? 6;
  if (
    pos.x < bounds.minX - grace ||
    pos.x > bounds.maxX + grace ||
    pos.z < bounds.minZ - grace ||
    pos.z > bounds.maxZ + grace
  ) {
    return true;
  }
  const terrainY = terrainHeightAt(pos.x, pos.z);
  if (!Number.isFinite(terrainY)) return true;
  const underTol = options?.underTerrainTolerance ?? TERRAIN_UNDER_TOLERANCE;
  if (pos.y < terrainY - underTol) return true;
  return false;
}

export function createRecoveryWatchdogRuntime(): RecoveryWatchdogRuntime {
  return { invalidSec: 0, recoveryCount: 0 };
}

/**
 * Advances the >0.5s terrain/bounds/NaN failsafe watchdog.
 * Returns true on the frame recovery should snap cat & camera back to a safe anchor.
 */
export function stepTerrainRecoveryWatchdog(
  runtime: RecoveryWatchdogRuntime,
  isSeated: boolean,
  isInvalid: boolean,
  dtSec: number,
  thresholdSec: number = RECOVERY_WATCHDOG_THRESHOLD_SEC
): boolean {
  if (isSeated || !isInvalid) {
    runtime.invalidSec = 0;
    return false;
  }
  const safeDt = Number.isFinite(dtSec) ? Math.max(0, Math.min(0.25, dtSec)) : 0.016;
  runtime.invalidSec += safeDt;
  if (runtime.invalidSec > thresholdSec) {
    runtime.invalidSec = 0;
    runtime.recoveryCount += 1;
    return true;
  }
  return false;
}

export function computeNearestSafeAnchor(
  pos: Vec3Like,
  anchors: ReadonlyArray<Vec3Like>,
  fallback: Vec3Like
): Vec3Like {
  if (!isFiniteVec3(pos) || anchors.length === 0) {
    return { ...fallback };
  }
  let best = fallback;
  let bestDistSq = Infinity;
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    if (!isFiniteVec3(a)) continue;
    const dx = a.x - pos.x;
    const dz = a.z - pos.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      best = a;
    }
  }
  return { ...best };
}
