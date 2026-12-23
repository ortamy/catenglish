/**
 * Pure deterministic motion math for the Invite & Earn 3D cat-with-treasure-chest
 * loop. Kept free of Three.js/DOM so timing, coin trajectories and reduced-motion
 * behavior stay unit-testable without WebGL.
 *
 * Loop: hold -> open lid -> scatter coins + celebrate -> lift chest overhead ->
 * cheer -> lower chest -> close lid -> settle.
 */

export const CAT_CHEST_CYCLE_SECONDS = 6.4;
export const CAT_CHEST_COIN_COUNT = 18;
export const CAT_CHEST_COIN_BURST_START = 1.35;
export const CAT_CHEST_COIN_BURST_DURATION = 1.55;

export type CatChestPhase =
  | 'hold'
  | 'open'
  | 'scatter'
  | 'lift'
  | 'cheer'
  | 'lower'
  | 'close'
  | 'settle';

export interface CatChestPose {
  phase: CatChestPhase;
  cycleTime: number;
  /** 0 closed .. 1 fully open. */
  lidOpen: number;
  /** 0 chest carried in front .. 1 chest raised above the head. */
  lift: number;
  chestOffsetY: number;
  chestOffsetZ: number;
  chestTiltX: number;
  chestTiltZ: number;
  bodyBounceY: number;
  bodyLeanX: number;
  bodyLeanZ: number;
  headTiltX: number;
  headTiltZ: number;
  headTurnY: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  armScaleY: number;
  tailSwayY: number;
  earWiggleZ: number;
  eyeSquint: number;
  joy: number;
  /** 0..1 through the coin scatter; coins hidden outside (0, 1). */
  coinBurstProgress: number;
  coinsVisible: boolean;
  coinBurstSeconds: number;
}

export interface CoinBurstSpec {
  index: number;
  /** Horizontal launch direction in radians around +Z (toward viewer). */
  angle: number;
  vx: number;
  vy: number;
  vz: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  scale: number;
}

export interface CoinBurstPosition {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  visible: boolean;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function smoothstep01(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function ramp(t: number, from: number, to: number): number {
  if (to <= from) return t >= to ? 1 : 0;
  return smoothstep01((t - from) / (to - from));
}

function phaseForTime(t: number): CatChestPhase {
  if (t < 0.7) return 'hold';
  if (t < 1.35) return 'open';
  if (t < 3.35) return 'scatter';
  if (t < 4.05) return 'lift';
  if (t < 4.85) return 'cheer';
  if (t < 5.45) return 'lower';
  if (t < 6.05) return 'close';
  return 'settle';
}

/** Static, readable pose used for reduced-motion / offscreen fallback frames. */
export function buildStaticCatChestPose(): CatChestPose {
  return {
    phase: 'hold',
    cycleTime: 0,
    lidOpen: 0,
    lift: 0,
    chestOffsetY: 0.58,
    chestOffsetZ: 0.62,
    chestTiltX: 0,
    chestTiltZ: 0,
    bodyBounceY: 0,
    bodyLeanX: -0.02,
    bodyLeanZ: 0,
    headTiltX: -0.04,
    headTiltZ: 0.03,
    headTurnY: 0.08,
    leftArmX: -1.14,
    leftArmZ: 0.46,
    rightArmX: -1.14,
    rightArmZ: -0.46,
    armScaleY: 1,
    tailSwayY: 0.16,
    earWiggleZ: 0,
    eyeSquint: 0,
    joy: 0,
    coinBurstProgress: 0,
    coinsVisible: false,
    coinBurstSeconds: 0,
  };
}

/**
 * Evaluates the full cat + chest pose for a given elapsed time.
 * Deterministic, frame-rate independent and continuous across loop boundaries.
 */
export function evaluateCatChestPose(
  elapsedSec: number,
  reducedMotion = false
): CatChestPose {
  if (reducedMotion) return buildStaticCatChestPose();

  const safeElapsed = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const t = safeElapsed % CAT_CHEST_CYCLE_SECONDS;
  const phase = phaseForTime(t);

  // Lid opens smoothly, stays open through coin burst and lift, closes near the end.
  const opening = ramp(t, 0.7, 1.35);
  const closing = ramp(t, 5.45, 6.05);
  const lidOpen = clamp01(opening * (1 - closing));

  const liftUp = ramp(t, 3.35, 4.05);
  const liftDown = ramp(t, 4.85, 5.45);
  const lift = clamp01(liftUp * (1 - liftDown));

  const burstWindow = ramp(t, CAT_CHEST_COIN_BURST_START, CAT_CHEST_COIN_BURST_START + 0.12) *
    (1 - ramp(t, CAT_CHEST_COIN_BURST_START + CAT_CHEST_COIN_BURST_DURATION - 0.12,
      CAT_CHEST_COIN_BURST_START + CAT_CHEST_COIN_BURST_DURATION));
  const coinBurstProgress = clamp01(
    (t - CAT_CHEST_COIN_BURST_START) / CAT_CHEST_COIN_BURST_DURATION
  );
  const coinsVisible = coinBurstProgress > 0 && coinBurstProgress < 1;

  // Joy envelope peaks during scatter and during the overhead cheer.
  const scatterJoy = ramp(t, 1.3, 1.75) * (1 - ramp(t, 2.85, 3.35));
  const cheerJoy = ramp(t, 3.95, 4.2) * (1 - ramp(t, 4.7, 5.2));
  const joy = clamp01(Math.max(scatterJoy, cheerJoy));

  const scatterTime = t - CAT_CHEST_COIN_BURST_START;
  const scatterBounce =
    scatterJoy * Math.abs(Math.sin(scatterTime * Math.PI * 4.2)) * 0.085;
  const cheerBounce =
    cheerJoy * Math.abs(Math.sin((t - 4.05) * Math.PI * 4.5)) * 0.07;
  const liftStretch = liftUp * (1 - liftDown) * 0.035;
  const bodyBounceY = scatterBounce + cheerBounce + liftStretch;

  // Gentle sway in all phases; bigger side-to-side lean while celebrating.
  const sway = Math.sin(t * 2.25) * 0.025;
  const bodyLeanZ = sway + scatterJoy * Math.sin(scatterTime * Math.PI * 4.2) * 0.055;
  const bodyLeanX = -0.02 - lift * 0.055 + cheerJoy * 0.02;

  // Head looks down at chest during opening, then up toward raised chest, with happy tilts.
  const headTiltX =
    -0.04 + ramp(t, 0.55, 1.1) * 0.16 - lift * 0.42 +
    scatterJoy * Math.sin(scatterTime * Math.PI * 5.2) * 0.05;
  const headTiltZ = 0.03 + scatterJoy * Math.sin(scatterTime * Math.PI * 4.6) * 0.1;
  const headTurnY = 0.08 + Math.sin(t * 1.35) * 0.12 + scatterJoy * 0.08;

  // Arms hold the chest: forward + inward in front, then rotate overhead in a wide V.
  const armWiggleX = scatterJoy * Math.sin(scatterTime * Math.PI * 6) * 0.045;
  const armWiggleZ = scatterJoy * Math.sin(scatterTime * Math.PI * 5.4) * 0.05;
  const holdArmX = -1.14 + armWiggleX;
  const holdArmZ = 0.46 + armWiggleZ;
  const liftArmX = -2.94 + cheerJoy * Math.sin((t - 4.05) * Math.PI * 4.2) * 0.09;
  const liftArmZ = 0.24 + cheerJoy * Math.sin((t - 4.05) * Math.PI * 3.6) * 0.08;
  const leftArmX = holdArmX + (liftArmX - holdArmX) * lift;
  const rightArmX = leftArmX;
  const leftArmZ = holdArmZ + (liftArmZ - holdArmZ) * lift;
  const rightArmZ = -leftArmZ;
  const armScaleY = 1 + lift * 0.92;

  const tailSwayY =
    0.16 + Math.sin(t * 3.1) * 0.22 + scatterJoy * Math.sin(scatterTime * Math.PI * 7) * 0.24 +
    cheerJoy * Math.sin((t - 4.05) * Math.PI * 6) * 0.22;
  const earWiggleZ = joy * Math.sin(t * Math.PI * 9) * 0.09;
  const eyeSquint = joy * 0.32;

  const chestOffsetY = 0.58 + lift * 1.22 + cheerJoy * Math.sin((t - 4.05) * Math.PI * 4.5) * 0.035;
  const chestOffsetZ = 0.62 - lift * 0.36;
  const chestTiltX = -lift * 0.12 + scatterJoy * Math.sin(scatterTime * Math.PI * 4.2) * 0.035;
  const chestTiltZ = scatterJoy * Math.sin(scatterTime * Math.PI * 4.2) * 0.06 +
    cheerJoy * Math.sin((t - 4.05) * Math.PI * 4.5) * 0.08;

  return {
    phase,
    cycleTime: t,
    lidOpen,
    lift,
    chestOffsetY,
    chestOffsetZ,
    chestTiltX,
    chestTiltZ,
    bodyBounceY,
    bodyLeanX,
    bodyLeanZ,
    headTiltX,
    headTiltZ,
    headTurnY,
    leftArmX,
    leftArmZ,
    rightArmX,
    rightArmZ,
    armScaleY,
    tailSwayY,
    earWiggleZ,
    eyeSquint,
    joy,
    coinBurstProgress,
    coinsVisible,
    coinBurstSeconds: coinsVisible ? coinBurstProgress * CAT_CHEST_COIN_BURST_DURATION : 0,
  };
}

/**
 * Deterministic radial coin burst specs. Coins fly all around the chest and
 * slightly toward the viewer, with varied vertical launch and spin.
 */
export function buildCoinBurstSpecs(count = CAT_CHEST_COIN_COUNT): CoinBurstSpec[] {
  const safeCount = Math.max(1, Math.round(count));
  const specs: CoinBurstSpec[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < safeCount; i += 1) {
    const angle = (i * goldenAngle + 0.35) % (Math.PI * 2);
    const ring = 0.55 + 0.45 * ((i * 7) % Math.max(1, safeCount)) / Math.max(1, safeCount);
    const radialSpeed = 0.72 + ring * 0.98 + (i % 3) * 0.12;
    // Flatten Z slightly so the scatter reads as a wide fan facing the camera.
    const vz = Math.cos(angle) * radialSpeed * 0.62 + 0.42;
    const vx = Math.sin(angle) * radialSpeed * 1.08;
    const vy = 1.65 + ((i * 5) % 7) * 0.16 + (i % 2) * 0.18;
    specs.push({
      index: i,
      angle,
      vx,
      vy,
      vz,
      spinX: 5.5 + (i % 5) * 1.4,
      spinY: 3.8 + (i % 4) * 1.1,
      spinZ: 4.4 + (i % 6) * 0.9,
      scale: 0.82 + (i % 4) * 0.1,
    });
  }
  return specs;
}

const COIN_GRAVITY = 4.6;
const COIN_GROUND_Y = 0.045;
const COIN_ORIGIN_X = 0;
const COIN_ORIGIN_Y = 0.68;
const COIN_ORIGIN_Z = 0.66;

/** Evaluates one coin's local position during the burst. */
export function evaluateCoinBurstPosition(
  spec: CoinBurstSpec,
  burstSeconds: number,
  reducedMotion = false
): CoinBurstPosition {
  if (reducedMotion || burstSeconds <= 0 || burstSeconds >= CAT_CHEST_COIN_BURST_DURATION) {
    return {
      x: COIN_ORIGIN_X,
      y: COIN_ORIGIN_Y,
      z: COIN_ORIGIN_Z,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      scale: 0,
      visible: false,
    };
  }

  const t = burstSeconds;
  const x = COIN_ORIGIN_X + spec.vx * t;
  const rawY = COIN_ORIGIN_Y + spec.vy * t - 0.5 * COIN_GRAVITY * t * t;
  const landed = rawY <= COIN_GROUND_Y;
  const y = Math.max(COIN_GROUND_Y, rawY);
  const z = COIN_ORIGIN_Z + spec.vz * t;
  const fade = 1 - smoothstep01((t - (CAT_CHEST_COIN_BURST_DURATION - 0.28)) / 0.28);
  const scale = spec.scale * clamp01(fade);

  return {
    x,
    y,
    z,
    rotX: landed ? Math.PI / 2 : spec.spinX * t,
    rotY: spec.spinY * t,
    rotZ: spec.spinZ * t,
    scale,
    visible: scale > 0.02,
  };
}
