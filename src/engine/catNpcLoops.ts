import type { Vec3Town } from './catTownWorld.ts';

export interface NpcLoopPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  isWalking: boolean;
  isAirborne: boolean;
  isSliding: boolean;
  strideSpeed: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(t: number): number {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

function smoothstep01(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * clamp01(t);
}

export const JUMP_OVER_LOOP_PERIOD = 5.4;
export const RAMP_LOOP_PERIOD = 6.2;

/**
 * Evaluates a continuous, zero-teleport hurdle loop over a bench/obstacle centered at `center`:
 *  1) Approach run-up from +Z toward bench
 *  2) Parabolic leap over bench (-Z)
 *  3) Soft landing & pause
 *  4) Smooth walk-around return arc outside the bench collider back to start
 *  5) Smooth turn-around & ready beat
 */
export function evaluateSmoothJumpOverPose(
  center: Vec3Town,
  cycleTimeSec: number,
  options: {
    startOffsetZ?: number;
    takeoffOffsetZ?: number;
    landOffsetZ?: number;
    jumpPeakY?: number;
    sideDetourX?: number;
  } = {}
): NpcLoopPose {
  const startOffsetZ = options.startOffsetZ ?? 1.45;
  const takeoffOffsetZ = options.takeoffOffsetZ ?? 0.92;
  const landOffsetZ = options.landOffsetZ ?? -1.15;
  const jumpPeakY = options.jumpPeakY ?? 1.18;
  const sideDetourX = options.sideDetourX ?? 1.55;

  const t = ((cycleTimeSec % JUMP_OVER_LOOP_PERIOD) + JUMP_OVER_LOOP_PERIOD) % JUMP_OVER_LOOP_PERIOD;
  const startZ = center.z + startOffsetZ;
  const takeoffZ = center.z + takeoffOffsetZ;
  const landZ = center.z + landOffsetZ;

  // Phase 1: Run-up approach (0.0 -> 0.75s)
  if (t < 0.75) {
    const u = smoothstep01(t / 0.75);
    return {
      x: center.x,
      y: 0,
      z: lerp(startZ, takeoffZ, u),
      yaw: Math.PI,
      isWalking: true,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 8.5,
    };
  }

  // Phase 2: Parabolic hurdle jump over bench (0.75 -> 1.90s)
  if (t < 1.9) {
    const u = clamp01((t - 0.75) / 1.15);
    return {
      x: center.x,
      y: Math.sin(u * Math.PI) * jumpPeakY,
      z: lerp(takeoffZ, landZ, u),
      yaw: Math.PI,
      isWalking: false,
      isAirborne: true,
      isSliding: false,
      strideSpeed: 0,
    };
  }

  // Phase 3: Clean landing & brief pause (1.90 -> 2.35s)
  if (t < 2.35) {
    const u = smoothstep01((t - 1.9) / 0.45);
    return {
      x: center.x,
      y: 0,
      z: landZ,
      yaw: lerpAngle(Math.PI, Math.PI * 0.42, u),
      isWalking: false,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 0,
    };
  }

  // Phase 4: Smooth walk-around return path outside the bench collider (2.35 -> 4.75s)
  if (t < 4.75) {
    const u = clamp01((t - 2.35) / 2.4);
    const s = smoothstep01(u);
    const x = center.x + Math.sin(s * Math.PI) * sideDetourX;
    const z = lerp(landZ, startZ, s);
    // Analytic tangent for natural heading
    const dx = Math.cos(s * Math.PI) * Math.PI * sideDetourX;
    const dz = startZ - landZ;
    const yaw = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : 0;
    return {
      x,
      y: 0,
      z,
      yaw,
      isWalking: true,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 7.4,
    };
  }

  // Phase 5: Smooth turn back toward bench & ready beat (4.75 -> 5.40s)
  const u = smoothstep01((t - 4.75) / 0.65);
  return {
    x: center.x,
    y: 0,
    z: startZ,
    yaw: lerpAngle(Math.PI * 1.72, Math.PI, u),
    isWalking: false,
    isAirborne: false,
    isSliding: false,
    strideSpeed: 0,
  };
}

/**
 * Evaluates a continuous, zero-teleport climb-up and slide-down loop along an inclined ramp:
 *  1) Climb steadily up the ramp slope from low end to high deck
 *  2) Pause at the top & turn smoothly down-slope
 *  3) Gravity-accelerated slide down the ramp back to the ground
 *  4) Smooth coast & turn back around ready to climb again
 */
export function evaluateSmoothRampLoopPose(
  ramp: {
    highX: number;
    lowX: number;
    highY: number;
    lowY: number;
    centerZ: number;
  },
  cycleTimeSec: number
): NpcLoopPose {
  const t = ((cycleTimeSec % RAMP_LOOP_PERIOD) + RAMP_LOOP_PERIOD) % RAMP_LOOP_PERIOD;
  const footX = ramp.lowX + 0.45;
  const coastX = ramp.lowX + 0.9;
  const topX = ramp.highX + 0.08;
  const upYaw = ramp.highX < ramp.lowX ? -Math.PI / 2 : Math.PI / 2;
  const downYaw = -upYaw;

  const heightAt = (x: number) => {
    const denom = ramp.lowX - ramp.highX || 1;
    const frac = clamp01((x - ramp.highX) / denom);
    return ramp.highY + frac * (ramp.lowY - ramp.highY);
  };

  // Phase 1: Climb up from ground foot to ramp top (0.0 -> 2.0s)
  if (t < 2.0) {
    const u = smoothstep01(t / 2.0);
    const x = lerp(footX, topX, u);
    return {
      x,
      y: heightAt(x),
      z: ramp.centerZ,
      yaw: upYaw,
      isWalking: true,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 7.2,
    };
  }

  // Phase 2: Top deck pose & smooth 180° turn (2.0 -> 2.65s)
  if (t < 2.65) {
    const u = smoothstep01((t - 2.0) / 0.65);
    return {
      x: topX,
      y: heightAt(topX),
      z: ramp.centerZ,
      yaw: lerpAngle(upYaw, downYaw, u),
      isWalking: false,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 0,
    };
  }

  // Phase 3: Smooth gravity slide down the incline (2.65 -> 3.8s)
  if (t < 3.8) {
    const u = clamp01((t - 2.65) / 1.15);
    const ease = u * (0.35 + 0.65 * u);
    const x = lerp(topX, footX, ease);
    return {
      x,
      y: heightAt(x),
      z: ramp.centerZ,
      yaw: downYaw,
      isWalking: false,
      isAirborne: false,
      isSliding: true,
      strideSpeed: 0,
    };
  }

  // Phase 4: Flat coast forward off ramp foot (3.8 -> 4.35s)
  if (t < 4.35) {
    const u = smoothstep01((t - 3.8) / 0.55);
    return {
      x: lerp(footX, coastX, u),
      y: 0,
      z: ramp.centerZ,
      yaw: downYaw,
      isWalking: true,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 5.5,
    };
  }

  // Phase 5: Turn smoothly & trot back to footX ready to climb (4.35 -> 5.6s)
  if (t < 5.6) {
    const u = clamp01((t - 4.35) / 1.25);
    if (u < 0.35) {
      return {
        x: coastX,
        y: 0,
        z: ramp.centerZ,
        yaw: lerpAngle(downYaw, upYaw, u / 0.35),
        isWalking: false,
        isAirborne: false,
        isSliding: false,
        strideSpeed: 0,
      };
    }
    const walkU = smoothstep01((u - 0.35) / 0.65);
    return {
      x: lerp(coastX, footX, walkU),
      y: 0,
      z: ramp.centerZ,
      yaw: upYaw,
      isWalking: true,
      isAirborne: false,
      isSliding: false,
      strideSpeed: 6.4,
    };
  }

  // Phase 6: Brief ready beat at foot of ramp (5.6 -> 6.2s)
  return {
    x: footX,
    y: 0,
    z: ramp.centerZ,
    yaw: upYaw,
    isWalking: false,
    isAirborne: false,
    isSliding: false,
    strideSpeed: 0,
  };
}
