import type { MeowlandSurfaceKind } from '../audio/soundEffects.ts';
import type { TownLocationId } from './catTownWorld.ts';
import type { ArchipelagoIslandId } from './meowlandArchipelagoEngine.ts';

export const LOCOMOTION_KINEMATICS_CONSTANTS = {
  accelTauSec: 0.09,
  decelTauSec: 0.07,
  earTrailTauSec: 0.06,
  maxSprintPitchRad: 0.14,
  maxBankRollRad: 0.18,
  crouchAnticipationSec: 0.045,
  crouchScaleY: 0.84,
  crouchScaleXZ: 1.1,
  airborneScaleY: 1.12,
  airborneScaleXZ: 0.92,
  landingSpringOmega: 24,
  landingSpringZeta: 0.65,
  cameraBaseFovDeg: 50,
  cameraCruiseFovDeg: 56,
  cameraMaxFovDeg: 60,
  cameraLeadMinM: 0.6,
  cameraLeadMaxM: 1.4,
  landingDipDurationSec: 0.035,
  landingDipMaxM: -0.12,
  walkSpeed: 4.6,
  sprintSpeed: 6.4,
} as const;

export type JumpSquashPhase = 'idle' | 'crouch' | 'airborne' | 'land';

export interface CatLocomotionRuntime {
  smoothVelX: number;
  smoothVelZ: number;
  smoothSpeed: number;
  sprintPitchRad: number;
  bankRollRad: number;
  earLagPitchRad: number;
  earLagRollRad: number;
  jumpPhase: JumpSquashPhase;
  crouchTimerSec: number;
  pendingJumpImpulse: boolean;
  scaleY: number;
  scaleVelY: number;
  scaleXZ: number;
  prevWalkCycleHalfStep: number;
  wasGrounded: boolean;
  prevVelY: number;
  cameraLeadX: number;
  cameraLeadZ: number;
  cameraFovDeg: number;
  landingDipTimerSec: number;
  landingDipY: number;
  landingDipStrength: number;
}

export function createCatLocomotionRuntime(): CatLocomotionRuntime {
  return {
    smoothVelX: 0,
    smoothVelZ: 0,
    smoothSpeed: 0,
    sprintPitchRad: 0,
    bankRollRad: 0,
    earLagPitchRad: 0,
    earLagRollRad: 0,
    jumpPhase: 'idle',
    crouchTimerSec: 0,
    pendingJumpImpulse: false,
    scaleY: 1,
    scaleVelY: 0,
    scaleXZ: 1,
    prevWalkCycleHalfStep: 0,
    wasGrounded: true,
    prevVelY: 0,
    cameraLeadX: 0,
    cameraLeadZ: 0,
    cameraFovDeg: LOCOMOTION_KINEMATICS_CONSTANTS.cameraBaseFovDeg,
    landingDipTimerSec: 0,
    landingDipY: 0,
    landingDipStrength: 0,
  };
}

export function expSmoothingAlpha(dt: number, tauSec: number): number {
  if (dt <= 0) return 0;
  if (tauSec <= 0.0001) return 1;
  return 1 - Math.exp(-dt / tauSec);
}

/**
 * Exponential/S-curve velocity smoothing with separate accel (0.09s) and decel (0.07s) taus.
 * Mutates `runtime` in-place so the render loop incurs zero allocations.
 */
export function stepLocomotionVelocity(
  runtime: CatLocomotionRuntime,
  targetVelX: number,
  targetVelZ: number,
  dt: number,
  reducedMotion: boolean
): void {
  if (reducedMotion) {
    runtime.smoothVelX = targetVelX;
    runtime.smoothVelZ = targetVelZ;
    runtime.smoothSpeed = Math.hypot(targetVelX, targetVelZ);
    runtime.sprintPitchRad = 0;
    runtime.bankRollRad = 0;
    runtime.earLagPitchRad = 0;
    runtime.earLagRollRad = 0;
    return;
  }

  const targetSpeed = Math.hypot(targetVelX, targetVelZ);
  const tau =
    targetSpeed >= runtime.smoothSpeed
      ? LOCOMOTION_KINEMATICS_CONSTANTS.accelTauSec
      : LOCOMOTION_KINEMATICS_CONSTANTS.decelTauSec;
  const alpha = expSmoothingAlpha(dt, tau);

  runtime.smoothVelX += (targetVelX - runtime.smoothVelX) * alpha;
  runtime.smoothVelZ += (targetVelZ - runtime.smoothVelZ) * alpha;
  if (Math.abs(runtime.smoothVelX) < 0.001 && targetVelX === 0) runtime.smoothVelX = 0;
  if (Math.abs(runtime.smoothVelZ) < 0.001 && targetVelZ === 0) runtime.smoothVelZ = 0;
  runtime.smoothSpeed = Math.hypot(runtime.smoothVelX, runtime.smoothVelZ);
}

/**
 * Computes forward sprint pitch (up to 0.14 rad), yaw-delta banking roll ([-0.18, 0.18] rad),
 * and ~60ms ear trail lag without allocating objects.
 */
export function stepBodyLeanAndEars(
  runtime: CatLocomotionRuntime,
  yawDeltaRad: number,
  maxRunSpeed: number,
  dt: number,
  reducedMotion: boolean
): void {
  if (reducedMotion || dt <= 0) {
    runtime.sprintPitchRad = 0;
    runtime.bankRollRad = 0;
    runtime.earLagPitchRad = 0;
    runtime.earLagRollRad = 0;
    return;
  }

  const speedRatio = Math.min(1, runtime.smoothSpeed / Math.max(0.1, maxRunSpeed));
  const targetPitch = speedRatio * speedRatio * LOCOMOTION_KINEMATICS_CONSTANTS.maxSprintPitchRad;

  const yawRate = yawDeltaRad / Math.max(0.004, dt);
  const rawBank = -yawRate * 0.028 * (0.35 + speedRatio * 0.65);
  const targetBank = Math.max(
    -LOCOMOTION_KINEMATICS_CONSTANTS.maxBankRollRad,
    Math.min(LOCOMOTION_KINEMATICS_CONSTANTS.maxBankRollRad, rawBank)
  );

  const bodyAlpha = expSmoothingAlpha(dt, 0.07);
  runtime.sprintPitchRad += (targetPitch - runtime.sprintPitchRad) * bodyAlpha;
  runtime.bankRollRad += (targetBank - runtime.bankRollRad) * bodyAlpha;

  // ~60ms ear trail lag following opposite inertia
  const earAlpha = expSmoothingAlpha(dt, LOCOMOTION_KINEMATICS_CONSTANTS.earTrailTauSec);
  const targetEarPitch = -runtime.sprintPitchRad * 1.15;
  const targetEarRoll = -runtime.bankRollRad * 0.85;
  runtime.earLagPitchRad += (targetEarPitch - runtime.earLagPitchRad) * earAlpha;
  runtime.earLagRollRad += (targetEarRoll - runtime.earLagRollRad) * earAlpha;
}

/**
 * 3-phase jump deformation:
 * 1) 45ms crouch anticipation (0.84 / 1.10) before physics impulse fires
 * 2) airborne stretch (1.12 / 0.92)
 * 3) damped spring landing squash recovery (omega = 24, zeta = 0.65)
 *
 * Returns `true` on the exact frame the delayed jump impulse should fire into physics.
 */
export function stepThreePhaseJump(
  runtime: CatLocomotionRuntime,
  options: {
    jumpPressed: boolean;
    grounded: boolean;
    justLanded: boolean;
    impactVelY: number;
    dt: number;
    reducedMotion: boolean;
  }
): boolean {
  const { jumpPressed, grounded, justLanded, impactVelY, dt, reducedMotion } = options;

  if (reducedMotion) {
    runtime.jumpPhase = grounded ? 'idle' : 'airborne';
    runtime.crouchTimerSec = 0;
    runtime.pendingJumpImpulse = false;
    runtime.scaleY = 1;
    runtime.scaleVelY = 0;
    runtime.scaleXZ = 1;
    runtime.wasGrounded = grounded;
    return jumpPressed && grounded;
  }

  let fireJumpImpulse = false;

  if (jumpPressed && grounded && runtime.jumpPhase !== 'crouch') {
    runtime.jumpPhase = 'crouch';
    runtime.crouchTimerSec = LOCOMOTION_KINEMATICS_CONSTANTS.crouchAnticipationSec;
    runtime.pendingJumpImpulse = true;
  }

  if (runtime.jumpPhase === 'crouch') {
    runtime.crouchTimerSec -= dt;
    const blend = Math.min(
      1,
      (LOCOMOTION_KINEMATICS_CONSTANTS.crouchAnticipationSec - Math.max(0, runtime.crouchTimerSec)) /
        LOCOMOTION_KINEMATICS_CONSTANTS.crouchAnticipationSec
    );
    const eased = Math.sin(blend * Math.PI * 0.5);
    runtime.scaleY = 1 + (LOCOMOTION_KINEMATICS_CONSTANTS.crouchScaleY - 1) * eased;
    runtime.scaleXZ = 1 + (LOCOMOTION_KINEMATICS_CONSTANTS.crouchScaleXZ - 1) * eased;
    runtime.scaleVelY = 0;

    if (runtime.crouchTimerSec <= 0) {
      runtime.crouchTimerSec = 0;
      if (runtime.pendingJumpImpulse) {
        runtime.pendingJumpImpulse = false;
        fireJumpImpulse = true;
      }
      runtime.jumpPhase = 'airborne';
      runtime.scaleY = LOCOMOTION_KINEMATICS_CONSTANTS.airborneScaleY;
      runtime.scaleXZ = LOCOMOTION_KINEMATICS_CONSTANTS.airborneScaleXZ;
    }
    runtime.wasGrounded = grounded;
    return fireJumpImpulse;
  }

  if (!grounded) {
    runtime.jumpPhase = 'airborne';
    const airAlpha = expSmoothingAlpha(dt, 0.055);
    runtime.scaleY += (LOCOMOTION_KINEMATICS_CONSTANTS.airborneScaleY - runtime.scaleY) * airAlpha;
    runtime.scaleXZ += (LOCOMOTION_KINEMATICS_CONSTANTS.airborneScaleXZ - runtime.scaleXZ) * airAlpha;
    runtime.scaleVelY = 0;
    runtime.wasGrounded = false;
    return false;
  }

  if (justLanded || (!runtime.wasGrounded && grounded)) {
    runtime.jumpPhase = 'land';
    const impactFactor = Math.min(1.25, Math.max(0.65, Math.abs(impactVelY) / 5.2));
    runtime.scaleY = Math.max(0.78, 1 - (1 - LOCOMOTION_KINEMATICS_CONSTANTS.crouchScaleY) * impactFactor);
    runtime.scaleVelY = -3.4 * impactFactor;
    runtime.scaleXZ = 1 + (1 - runtime.scaleY) * 0.62;
  }

  if (runtime.jumpPhase === 'land') {
    const omega = LOCOMOTION_KINEMATICS_CONSTANTS.landingSpringOmega;
    const zeta = LOCOMOTION_KINEMATICS_CONSTANTS.landingSpringZeta;
    // Substep slightly if frame dt is large so omega=24 remains unconditionally stable
    const substeps = dt > 0.018 ? 2 : 1;
    const subDt = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      const disp = runtime.scaleY - 1;
      const accel = -omega * omega * disp - 2 * zeta * omega * runtime.scaleVelY;
      runtime.scaleVelY += accel * subDt;
      runtime.scaleY += runtime.scaleVelY * subDt;
    }
    runtime.scaleXZ = 1 + (1 - runtime.scaleY) * 0.62;

    if (Math.abs(runtime.scaleY - 1) < 0.004 && Math.abs(runtime.scaleVelY) < 0.08) {
      runtime.jumpPhase = 'idle';
      runtime.scaleY = 1;
      runtime.scaleXZ = 1;
      runtime.scaleVelY = 0;
    }
  } else {
    runtime.jumpPhase = 'idle';
    runtime.scaleY = 1;
    runtime.scaleXZ = 1;
    runtime.scaleVelY = 0;
  }

  runtime.wasGrounded = true;
  return false;
}

/**
 * Velocity-lead orbit target (0.6m-1.4m), speed-linked FOV (50 -> 56 -> 60 deg),
 * and 35ms heavy-landing dip (-0.12m). Mutates `runtime` cleanly.
 */
export function stepCameraKinematics(
  runtime: CatLocomotionRuntime,
  options: {
    velX: number;
    velZ: number;
    maxSpeed: number;
    justLanded: boolean;
    impactVelY: number;
    dt: number;
    reducedMotion: boolean;
    isSailingFast?: boolean;
  }
): void {
  const { velX, velZ, maxSpeed, justLanded, impactVelY, dt, reducedMotion, isSailingFast } = options;

  if (reducedMotion) {
    runtime.cameraLeadX = 0;
    runtime.cameraLeadZ = 0;
    runtime.cameraFovDeg = LOCOMOTION_KINEMATICS_CONSTANTS.cameraBaseFovDeg;
    runtime.landingDipTimerSec = 0;
    runtime.landingDipY = 0;
    runtime.landingDipStrength = 0;
    return;
  }

  const speed = Math.hypot(velX, velZ);
  const speedRatio = Math.min(1, speed / Math.max(0.1, maxSpeed));
  let desiredLeadX = 0;
  let desiredLeadZ = 0;
  if (speed > 0.25) {
    const leadDist =
      LOCOMOTION_KINEMATICS_CONSTANTS.cameraLeadMinM +
      (LOCOMOTION_KINEMATICS_CONSTANTS.cameraLeadMaxM -
        LOCOMOTION_KINEMATICS_CONSTANTS.cameraLeadMinM) *
        speedRatio;
    const inv = 1 / speed;
    desiredLeadX = velX * inv * leadDist;
    desiredLeadZ = velZ * inv * leadDist;
  }

  const leadAlpha = expSmoothingAlpha(dt, 0.14);
  runtime.cameraLeadX += (desiredLeadX - runtime.cameraLeadX) * leadAlpha;
  runtime.cameraLeadZ += (desiredLeadZ - runtime.cameraLeadZ) * leadAlpha;
  if (Math.abs(runtime.cameraLeadX) < 0.002 && desiredLeadX === 0) runtime.cameraLeadX = 0;
  if (Math.abs(runtime.cameraLeadZ) < 0.002 && desiredLeadZ === 0) runtime.cameraLeadZ = 0;

  // FOV progression: 50 deg idle -> 56 deg cruise -> 60 deg full sprint/high-speed sail
  const targetFov =
    speedRatio <= 0.65
      ? LOCOMOTION_KINEMATICS_CONSTANTS.cameraBaseFovDeg +
        (speedRatio / 0.65) *
          (LOCOMOTION_KINEMATICS_CONSTANTS.cameraCruiseFovDeg -
            LOCOMOTION_KINEMATICS_CONSTANTS.cameraBaseFovDeg)
      : LOCOMOTION_KINEMATICS_CONSTANTS.cameraCruiseFovDeg +
        ((speedRatio - 0.65) / 0.35) *
          (LOCOMOTION_KINEMATICS_CONSTANTS.cameraMaxFovDeg -
            LOCOMOTION_KINEMATICS_CONSTANTS.cameraCruiseFovDeg);
  const clampedTargetFov = isSailingFast
    ? Math.max(targetFov, 54 + speedRatio * 6)
    : targetFov;
  const fovAlpha = expSmoothingAlpha(dt, 0.18);
  runtime.cameraFovDeg += (clampedTargetFov - runtime.cameraFovDeg) * fovAlpha;

  // 35ms heavy-landing camera dip (-0.12m)
  if (justLanded && Math.abs(impactVelY) >= 2.8) {
    runtime.landingDipTimerSec = LOCOMOTION_KINEMATICS_CONSTANTS.landingDipDurationSec;
    runtime.landingDipStrength = Math.min(1, Math.abs(impactVelY) / 5.4);
  }

  if (runtime.landingDipTimerSec > 0) {
    runtime.landingDipTimerSec = Math.max(0, runtime.landingDipTimerSec - dt);
    const progress =
      1 - runtime.landingDipTimerSec / LOCOMOTION_KINEMATICS_CONSTANTS.landingDipDurationSec;
    const dipCurve = Math.sin(progress * Math.PI * 0.5);
    runtime.landingDipY =
      LOCOMOTION_KINEMATICS_CONSTANTS.landingDipMaxM * runtime.landingDipStrength * dipCurve;
  } else if (Math.abs(runtime.landingDipY) > 0.001) {
    const recAlpha = expSmoothingAlpha(dt, 0.055);
    runtime.landingDipY += (0 - runtime.landingDipY) * recAlpha;
  } else {
    runtime.landingDipY = 0;
  }
}

/**
 * Resolves the surface type underneath the player cat for pooled 3D surface FX and Foley SFX.
 */
export function resolveMeowlandSurfaceKind(
  locationId: TownLocationId,
  activeIslandId: ArchipelagoIslandId,
  standingOnSurfaceId: string | null,
  x: number,
  y: number,
  z: number
): MeowlandSurfaceKind {
  if (standingOnSurfaceId) {
    const sid = standingOnSurfaceId.toLowerCase();
    if (
      sid.includes('pier') ||
      sid.includes('bridge') ||
      sid.includes('dock') ||
      sid.includes('deck') ||
      sid.includes('plank') ||
      sid.includes('bench') ||
      sid.includes('crate') ||
      sid.includes('ramp') ||
      sid.includes('lounger') ||
      sid.includes('boat') ||
      sid.includes('wood')
    ) {
      return 'pier';
    }
    if (
      sid.includes('plinth') ||
      sid.includes('stone') ||
      sid.includes('wall') ||
      sid.includes('column') ||
      sid.includes('arch')
    ) {
      return 'stone';
    }
  }

  if (locationId === 'grand-world') {
    if (activeIslandId !== 'lighthouse-port') {
      if (y <= 0.16) return 'water';
      if (activeIslandId === 'frost-hearth') {
        return y >= 0.2 ? 'snow' : 'water';
      }
      if (activeIslandId === 'oasis-dunes') {
        return 'sand';
      }
      if (y <= 1.35) return 'sand';
      return 'grass';
    }

    // Mainland grand-world zones
    if (y <= 0.12 && z >= 25.5) return 'water';
    if (z >= 21.0 && y <= 1.35) return 'sand';
    if (z <= -16.0) return 'grass';
    if (Math.abs(x) <= 9.5 && z >= -9.5 && z <= 9.5) return 'stone';
    return 'grass';
  }

  if (locationId === 'park') return 'grass';
  if (locationId === 'plaza' || locationId === 'roman-ruins' || locationId === 'observatory' || locationId === 'bus-stop' || locationId === 'post-office') {
    return 'stone';
  }
  return 'pier';
}

export type BounceToyKind = 'mushroom' | 'updraft';

export interface BounceToySpec {
  id: string;
  kind: BounceToyKind;
  label: string;
  x: number;
  z: number;
  radius: number;
  launchVelY: number;
}

/**
 * Checks whether the player is grounded/standing on any bounce mushroom or thermal updraft pad,
 * enforcing per-pad cooldown cleanly with zero object allocations.
 */
export function evaluateBounceToyTrigger(
  toys: readonly BounceToySpec[],
  posX: number,
  posY: number,
  posZ: number,
  groundY: number,
  nowMs: number,
  cooldownMap: Map<string, number>,
  cooldownMs = 650
): BounceToySpec | null {
  for (let i = 0; i < toys.length; i++) {
    const toy = toys[i];
    const dist = Math.hypot(posX - toy.x, posZ - toy.z);
    if (dist <= toy.radius && Math.abs(posY - groundY) <= 1.25) {
      const readyAt = cooldownMap.get(toy.id) ?? 0;
      if (nowMs >= readyAt) {
        cooldownMap.set(toy.id, nowMs + cooldownMs);
        return toy;
      }
    }
  }
  return null;
}
