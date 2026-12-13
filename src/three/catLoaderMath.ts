export interface LoaderSpringState {
  value: number;
  velocity: number;
}

export interface LoaderPoseState {
  /** Normalized progress arc along the circular tail sweep [0.06, 1.0]. */
  arcFraction: number;
  /** Progress percentage [0, 100] when determinate, or cycling estimate. */
  displayPercent: number;
  /** Current phase of the loader animation. */
  phase: 'unrolling' | 'completing';
  /** Celebration sparkle/wag blend [0, 1] peaked near arc completion. */
  celebrationMix: number;
  /** Target cat head yaw (radians) tracking curiosity / tail sweep. */
  targetHeadYaw: number;
  /** Target cat head tilt / roll (radians). */
  targetHeadTilt: number;
  /** Target cat head pitch (radians). */
  targetHeadPitch: number;
  /** Subtle ear perk rotation (radians). */
  targetEarPerk: number;
  /** Eye vertical scale for organic blinking (1 = open, 0.08 = blink). */
  blinkScaleY: number;
  /** Gentle tail-tip wag oscillation (radians) accented near completion. */
  tipWagRad: number;
}

export const LOADER_STATUS_PHRASES: readonly string[] = [
  'Unrolling the tail...',
  'Warming up the paws...',
  'Tilting ears for English...',
  'Straightening whiskers...',
];

export const LOADER_LOOP_DURATION_SEC = 3.8;
export const LOADER_TAIL_ROOT_FRACTION = 0.1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const x = clamp(t, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/**
 * Second-order damped spring step for silky head tilts, ear perks, and playful taps.
 */
export function stepLoaderSpring(
  state: LoaderSpringState,
  target: number,
  stiffness: number,
  damping: number,
  dtSec: number
): number {
  const safeDt = clamp(dtSec, 0.001, 0.05);
  const force = -stiffness * (state.value - target);
  const damper = -damping * state.velocity;
  state.velocity += (force + damper) * safeDt;
  state.value += state.velocity * safeDt;
  return state.value;
}

/**
 * Returns a calm, friendly status line for the loader overlay.
 */
export function getLoaderStatusPhrase(elapsedSec: number, customLabel?: string): string {
  const trimmed = customLabel?.trim();
  if (trimmed) return trimmed;
  const index = Math.floor(Math.max(0, elapsedSec) / 1.9) % LOADER_STATUS_PHRASES.length;
  return LOADER_STATUS_PHRASES[index] ?? LOADER_STATUS_PHRASES[0];
}

/**
 * Computes responsive camera distance so both 1440x900 desktop and 375x812 portrait mobile
 * fit the entire circular tail progress ring and cat silhouette with clean breathing room.
 */
export function computeLoaderCameraDistance(aspect: number, verticalFovDeg = 38): number {
  const safeAspect = clamp(Number.isFinite(aspect) ? aspect : 1, 0.35, 3.0);
  const tanHalfV = Math.tan(((verticalFovDeg * Math.PI) / 180) * 0.5);
  const requiredVerticalRadius = 1.95;
  const requiredHorizontalRadius = 2.08;
  const distForVertical = requiredVerticalRadius / tanHalfV;
  const distForHorizontal = requiredHorizontalRadius / (tanHalfV * Math.min(safeAspect, 1));
  return Math.max(distForVertical, distForHorizontal);
}

/**
 * Evaluates a point on the circular tail track around the centered cat.
 * Starts behind the cat (-PI / 2) and sweeps clockwise around the front (+PI / 2) back to -PI / 2.
 */
export function evaluateTailRingPoint(
  ringFraction: number,
  radius = 1.42
): { x: number; y: number; z: number; angleRad: number } {
  const u = clamp(ringFraction, 0, 1);
  // Clockwise sweep in top-down XZ view starting behind cat at (0, -radius) -> +X -> +Z -> -X -> (0, -radius)
  const angleRad = -Math.PI * 0.5 + u * Math.PI * 2;
  const x = Math.cos(angleRad) * radius;
  const z = Math.sin(angleRad) * radius;
  // Slight gentle rise around the front so the tail feels floating & buoyant above the floor
  const y = 0.17 + Math.sin(u * Math.PI) * 0.05;
  return { x, y, z, angleRad };
}

/**
 * Computes the stylized cat's head curiosity angles, blink state, and circular tail progress
 * for both determinate (0..100) and indeterminate looping loading states.
 */
export function resolveLoaderProgressState(
  elapsedSec: number,
  explicitProgress?: number,
  reducedMotion = false
): LoaderPoseState {
  const hasExplicit = typeof explicitProgress === 'number' && Number.isFinite(explicitProgress);
  const normalizedExplicit = hasExplicit ? clamp(explicitProgress / 100, 0, 1) : 0;

  if (reducedMotion) {
    const arcFraction = hasExplicit ? clamp(normalizedExplicit, 0.04, 1) : 0.68;
    return {
      arcFraction,
      displayPercent: Math.round(arcFraction * 100),
      phase: arcFraction >= 0.98 ? 'completing' : 'unrolling',
      celebrationMix: arcFraction >= 0.98 ? 0.5 : 0,
      targetHeadYaw: 0.14,
      targetHeadTilt: 0.1,
      targetHeadPitch: 0.03,
      targetEarPerk: 0.04,
      blinkScaleY: 1,
      tipWagRad: 0,
    };
  }

  const t = Math.max(0, elapsedSec);

  let arcFraction: number;
  let phase: 'unrolling' | 'completing';
  let celebrationMix: number;

  if (hasExplicit) {
    arcFraction = clamp(normalizedExplicit, 0.04, 1);
    phase = arcFraction >= 0.985 ? 'completing' : 'unrolling';
    celebrationMix = phase === 'completing' ? Math.min(1, (arcFraction - 0.985) / 0.015) : 0;
  } else {
    const cycleIndex = Math.floor(t / LOADER_LOOP_DURATION_SEC);
    const cyclePhase = (t % LOADER_LOOP_DURATION_SEC) / LOADER_LOOP_DURATION_SEC;

    if (cyclePhase < 0.76) {
      // Smoothly unroll tail around the cat
      const u = easeInOutCubic(cyclePhase / 0.76);
      arcFraction = 0.06 + u * 0.94;
      phase = arcFraction >= 0.97 ? 'completing' : 'unrolling';
      celebrationMix = clamp((arcFraction - 0.9) / 0.1, 0, 1) * 0.65;
    } else if (cyclePhase < 0.9) {
      // Completed full circle: playful hold + sparkle + wag
      const holdU = (cyclePhase - 0.76) / 0.14;
      arcFraction = 1.0;
      phase = 'completing';
      celebrationMix = Math.sin(clamp(holdU, 0, 1) * Math.PI);
    } else {
      // Smooth quick retract ready for next curious unroll
      const resetU = easeOutBack((cyclePhase - 0.9) / 0.1);
      arcFraction = clamp(1.0 - resetU * 0.94, 0.06, 1.0);
      phase = 'unrolling';
      celebrationMix = 0;
    }

    // Gentle curiosity offset per cycle so each loop feels alive
    void cycleIndex;
  }

  // Head subtly follows the active sweeping tail tip around the circle + adds playful tilts
  const tipRing = evaluateTailRingPoint(arcFraction);
  const trackingYaw = clamp(tipRing.x * 0.28, -0.38, 0.38);
  const playfulSwayYaw = Math.sin(t * 1.45) * 0.14;
  const targetHeadYaw = trackingYaw * 0.72 + playfulSwayYaw;

  // Tilt curiosity shifts nicely left-right and perks slightly at completion
  const targetHeadTilt =
    Math.sin(t * 1.85 + 0.4) * 0.17 + (phase === 'completing' ? 0.11 : 0);

  // Subtle curious chin-up / chin-down motion as cat watches the tip pass the front
  const frontWatch = Math.max(0, tipRing.z) * -0.06;
  const targetHeadPitch = frontWatch + Math.sin(t * 2.2) * 0.055;

  // Occasional quick ear perk wave
  const earWave = Math.pow(Math.max(0, Math.sin(t * 2.7)), 3);
  const targetEarPerk = earWave * 0.16 + celebrationMix * 0.14;

  // Natural double-or-single blink every ~3.2s
  const blinkCycle = t % 3.2;
  let blinkScaleY = 1;
  if (blinkCycle > 2.95 && blinkCycle < 3.12) {
    const b = (blinkCycle - 2.95) / 0.17;
    blinkScaleY = 1 - Math.sin(b * Math.PI) * 0.9;
  }

  const tipWagRad =
    Math.sin(t * 6.5) * 0.12 + celebrationMix * Math.sin(t * 17.5) * 0.28;

  return {
    arcFraction,
    displayPercent: Math.round(arcFraction * 100),
    phase,
    celebrationMix,
    targetHeadYaw,
    targetHeadTilt,
    targetHeadPitch,
    targetEarPerk,
    blinkScaleY,
    tipWagRad,
  };
}
