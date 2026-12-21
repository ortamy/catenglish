/**
 * Pure simulation & choreography math for the Screening Room Perception POV
 * ("see" vs "look at" vs "watch").
 *
 * Zero DOM / Three.js dependencies so every beat invariant is directly
 * unit-testable with `node:test` + `tsx`.
 */

export type SightBeatId = 'see' | 'look-at' | 'watch';

export type BirdActivityState =
  | 'hop-awning'
  | 'perch-alert'
  | 'hop-bench'
  | 'flutter-lamp'
  | 'preen';

export interface SightBeatSpec {
  id: SightBeatId;
  order: 1 | 2 | 3;
  verb: string;
  captionMarker: string;
  tagline: string;
  intent: string;
  durationSec: number;
  matrix: {
    headAndStride: string;
    whiskersAndNose: string;
    eyes: string;
    cameraCue: string;
  };
}

export const SIGHT_BEATS: readonly SightBeatSpec[] = [
  {
    id: 'see',
    order: 1,
    verb: 'see',
    captionMarker: '"see" — accidental, instant',
    tagline: 'Light hits the eyes effortlessly while walking forward.',
    intent: 'Passive peripheral perception — no effort or intention yet.',
    durationSec: 4.2,
    matrix: {
      headAndStride: 'Steady forward walk',
      whiskersAndNose: 'Pointed straight ahead',
      eyes: 'Neutral lids, gaze forward',
      cameraCue: 'Bird enters soft periphery; brief glint',
    },
  },
  {
    id: 'look-at',
    order: 2,
    verb: 'look at',
    captionMarker: '"look at" — aimed, intentional',
    tagline: 'The cat stops, aims its head, and locks focus onto the bird.',
    intent: 'Deliberate attentional shift and sharp visual aiming.',
    durationSec: 3.8,
    matrix: {
      headAndStride: 'Walk stops; quick head snap',
      whiskersAndNose: 'Swing to aim at bird; fan forward',
      eyes: 'Lids widen, irises snap, pupils dilate',
      cameraCue: 'Rack focus + slight zoom + single lock pulse',
    },
  },
  {
    id: 'watch',
    order: 3,
    verb: 'watch',
    captionMarker: '"watch" — continuous over time',
    tagline: 'Ongoing concentration tracking every hop, flutter, and preen.',
    intent: 'Sustained tracking over time as the subject moves.',
    durationSec: 7.0,
    matrix: {
      headAndStride: 'Still body; smooth head arc',
      whiskersAndNose: 'Forward-angled; micro-tracking',
      eyes: 'Unblinking, smooth pursuit',
      cameraCue: 'Bird moves in frame; room dims; time-bar ticks',
    },
  },
] as const;

export const SIGHT_BEAT_MAP: Record<SightBeatId, SightBeatSpec> = {
  see: SIGHT_BEATS[0],
  'look-at': SIGHT_BEATS[1],
  watch: SIGHT_BEATS[2],
};

export const SIGHT_TOTAL_CYCLE_SEC = SIGHT_BEATS.reduce(
  (sum, b) => sum + b.durationSec,
  0
);

export interface SightCinemaFrame {
  beat: SightBeatId;
  beatTimeSec: number;
  beatProgress: number; // 0..1 within current beat

  // Street POV stride & head pose (meters & radians)
  walkSpeed: number;
  walkScrollZ: number;
  strideBobY: number;
  strideSwayX: number;
  cameraDropY: number; // planted-paws drop (~-0.028m)
  headYaw: number; // positive = look right
  headPitch: number; // positive = look up
  headRoll: number;

  // Low-muzzle anchor (whiskers & nose)
  whiskerFan: number; // 0 = relaxed swept back, 1 = fanned forward alert
  whiskerQuiver: number; // subtle tip tremor during sustained watch
  muzzleOffsetX: number; // shifts cleanly against street during micro-tilts
  muzzleOffsetY: number;

  // Mirrored eye-reflection plane
  eyelidOpen: number; // 0..1 (neutral ~0.55, wide ~0.96, unblinking 1.0)
  irisX: number; // -1..1 (positive = right)
  irisY: number; // -1..1 (positive = up)
  pupilScale: number; // 1.0 normal .. 1.45 dilated
  earFlick: number; // 0..1 brief flick during sensory awareness in "see"

  // Sparrow trajectory & animation in street world coordinates
  birdWorldX: number;
  birdWorldY: number;
  birdWorldZ: number;
  birdState: BirdActivityState;
  birdWingSpread: number; // 0 = folded, 1 = wide flutter
  birdHeadTilt: number;
  birdHopY: number;

  // Projected approximate UV on 2.39:1 curved cinema screen (0..1, bottom-left origin)
  birdScreenX: number;
  birdScreenY: number;

  // Optical & theater contrast cues
  birdSoftness: number; // 0 = razor sharp, 1 = soft peripheral
  streetBlur: number; // 0 = crisp street, 1 = rack-focused soft background
  screenZoom: number; // 1.0 = base, 1.06..1.08 in look-at/watch
  peripheralGlint: number; // 0..1 brief 0.3s halo at edge of vision ("see")
  reticlePulse: number; // 0..1 single-frame lock ring expansion ("look-at")
  reticleOpacity: number; // 0..1 visibility of lock reticle
  beamIntensity: number; // projector beam brightness multiplier
  beamFocusX: number; // -1..1 projector quadrant target X
  beamFocusY: number; // -1..1 projector quadrant target Y
  roomDimFactor: number; // 0..0.18 extra tunnel-vision theater dimming ("watch")
  continuityProgress: number; // 0..1 elapsed progress ring/tick
  chirpTrigger: boolean; // true near the moment lock hits in "look-at"
}

function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

/**
 * Given a continuous elapsed time in the auto-tour loop, resolve active beat & local time.
 */
export function resolveBeatFromCycleTime(cycleTimeSec: number): {
  beat: SightBeatId;
  beatTimeSec: number;
  beatIndex: number;
} {
  const wrapped =
    ((cycleTimeSec % SIGHT_TOTAL_CYCLE_SEC) + SIGHT_TOTAL_CYCLE_SEC) %
    SIGHT_TOTAL_CYCLE_SEC;
  let cursor = 0;
  for (let i = 0; i < SIGHT_BEATS.length; i++) {
    const spec = SIGHT_BEATS[i];
    if (wrapped < cursor + spec.durationSec) {
      return {
        beat: spec.id,
        beatTimeSec: wrapped - cursor,
        beatIndex: i,
      };
    }
    cursor += spec.durationSec;
  }
  const last = SIGHT_BEATS[SIGHT_BEATS.length - 1];
  return {
    beat: last.id,
    beatTimeSec: last.durationSec,
    beatIndex: SIGHT_BEATS.length - 1,
  };
}

/**
 * Compute sparrow trajectory during Beat 3 (WATCH):
 * - 0.00..0.34: hops along the park bench (right-mid -> center-right)
 * - 0.34..0.64: flutters gracefully across to the lamppost arm (center-left elevated)
 * - 0.64..1.00: settles on lamppost and preens wings
 */
function evaluateWatchBirdPath(p: number, reducedMotion: boolean): {
  x: number;
  y: number;
  z: number;
  state: BirdActivityState;
  wingSpread: number;
  hopY: number;
  headTilt: number;
} {
  if (p < 0.34) {
    const u = p / 0.34;
    const x = lerp(1.55, 0.35, easeInOutCubic(u));
    const hopPhase = reducedMotion ? 0 : Math.sin(u * Math.PI * 5);
    const hopY = reducedMotion ? 0 : Math.abs(hopPhase) * 0.14;
    return {
      x,
      y: 0.72 + hopY,
      z: -4.65 + lerp(-0.15, 0.25, u),
      state: 'hop-bench',
      wingSpread: reducedMotion ? 0.08 : 0.08 + Math.abs(hopPhase) * 0.22,
      hopY,
      headTilt: reducedMotion ? 0.15 : Math.sin(u * Math.PI * 4) * 0.24,
    };
  }

  if (p < 0.64) {
    const u = (p - 0.34) / 0.3;
    const eased = easeInOutCubic(u);
    const arcLift = Math.sin(u * Math.PI) * 0.95;
    const flap = reducedMotion ? 0.65 : 0.45 + 0.55 * Math.abs(Math.sin(u * Math.PI * 10));
    return {
      x: lerp(0.35, -1.12, eased),
      y: lerp(0.72, 1.56, eased) + arcLift,
      z: lerp(-4.4, -5.1, eased),
      state: 'flutter-lamp',
      wingSpread: flap,
      hopY: arcLift,
      headTilt: -0.18,
    };
  }

  const u = (p - 0.64) / 0.36;
  const preenBob = reducedMotion ? 0 : Math.sin(u * Math.PI * 6) * 0.05;
  return {
    x: -1.12 + preenBob * 0.3,
    y: 1.56 + preenBob * 0.25,
    z: -5.1,
    state: 'preen',
    wingSpread: reducedMotion ? 0.32 : 0.28 + 0.26 * Math.abs(Math.sin(u * Math.PI * 5)),
    hopY: 0,
    headTilt: reducedMotion ? 0.35 : 0.28 + Math.sin(u * Math.PI * 7) * 0.3,
  };
}

/**
 * Evaluate exact deterministic pose, camera, eye-reflection, bird, and theater cues.
 */
export function evaluateSightCinemaFrame(
  beat: SightBeatId,
  beatTimeSec: number,
  elapsedSec: number,
  reducedMotion = false
): SightCinemaFrame {
  const spec = SIGHT_BEAT_MAP[beat];
  const t = Math.max(0, beatTimeSec);
  const p = clamp01(t / spec.durationSec);

  if (beat === 'see') {
    // Beat 1: Steady forward walking bob down the sunlit sidewalk; bird in soft upper-right periphery.
    const stridePhase = reducedMotion ? 0 : elapsedSec * 5.2;
    const strideBobY = reducedMotion ? 0 : Math.sin(stridePhase) * 0.018;
    const strideSwayX = reducedMotion ? 0 : Math.cos(stridePhase * 0.5) * 0.014;

    // Sparrow hops onto right-side awning / fence edge around t = 0.5s
    const enterU = easeOutCubic(clamp01((t - 0.35) / 1.1));
    const hopFreq = reducedMotion ? 0 : Math.abs(Math.sin(t * 5.4));
    const birdWorldX = lerp(2.95, 1.95, reducedMotion ? 1 : enterU);
    const birdWorldY = 1.24 + (reducedMotion ? 0 : hopFreq * 0.09);
    const birdWorldZ = -5.2;

    // Brief faint 0.3s peripheral glint halo once bird enters sight (t ≈ 1.4s..1.85s)
    const glintWindow = clamp01((t - 1.35) / 0.16) * (1 - clamp01((t - 1.65) / 0.3));
    const peripheralGlint = reducedMotion ? 0.35 : glintWindow;

    // Tiny ear-flick on shadow silhouette synced right as glint registers
    const earWindow = clamp01((t - 1.38) / 0.09) * (1 - clamp01((t - 1.62) / 0.24));
    const earFlick = reducedMotion ? 0.12 : earWindow;

    return {
      beat,
      beatTimeSec: t,
      beatProgress: p,
      walkSpeed: reducedMotion ? 0 : 1.0,
      walkScrollZ: reducedMotion ? 0 : (elapsedSec * 1.15) % 8.0,
      strideBobY,
      strideSwayX,
      cameraDropY: 0,
      headYaw: 0,
      headPitch: reducedMotion ? 0 : Math.sin(stridePhase * 0.5) * 0.012,
      headRoll: reducedMotion ? 0 : Math.cos(stridePhase * 0.5) * 0.01,
      whiskerFan: 0.05,
      whiskerQuiver: 0,
      muzzleOffsetX: strideSwayX * 0.85,
      muzzleOffsetY: strideBobY * 0.85,
      eyelidOpen: 0.56,
      irisX: 0.0,
      irisY: 0.0,
      pupilScale: 1.0,
      earFlick,
      birdWorldX,
      birdWorldY,
      birdWorldZ,
      birdState: 'hop-awning',
      birdWingSpread: reducedMotion ? 0.1 : 0.12 + hopFreq * 0.18,
      birdHeadTilt: reducedMotion ? 0.08 : Math.sin(t * 3.1) * 0.2,
      birdHopY: reducedMotion ? 0 : hopFreq * 0.09,
      birdScreenX: lerp(0.92, 0.78, reducedMotion ? 1 : enterU),
      birdScreenY: 0.72,
      birdSoftness: 0.65,
      streetBlur: 0.0,
      screenZoom: 1.0,
      peripheralGlint,
      reticlePulse: 0,
      reticleOpacity: 0,
      beamIntensity: 1.0,
      beamFocusX: 0.0,
      beamFocusY: 0.0,
      roomDimFactor: 0.0,
      continuityProgress: p * 0.18,
      chirpTrigger: false,
    };
  }

  if (beat === 'look-at') {
    // Beat 2: Walk halts abruptly; camera drops 2-3cm; head snaps cleanly up-right; rack focus + reticle pulse.
    const haltU = reducedMotion ? 1 : easeOutCubic(clamp01(t / 0.28));
    const snapU = reducedMotion ? 1 : easeOutBack(clamp01((t - 0.12) / 0.34));
    const focusU = reducedMotion ? 1 : easeOutCubic(clamp01((t - 0.22) / 0.55));
    const birdPerchBob = reducedMotion ? 0 : Math.sin(t * 3.8) * 0.025;

    const birdWorldX = 1.65;
    const birdWorldY = 1.24 + birdPerchBob;
    const birdWorldZ = -4.95;

    // Single-frame lock reticle pulse peaking right after snap settles
    const pulseStart = 0.42;
    const pulseNorm = clamp01((t - pulseStart) / 0.68);
    const reticleOpacity = reducedMotion
      ? 0.78
      : pulseNorm > 0 && pulseNorm < 1
        ? Math.sin(pulseNorm * Math.PI)
        : 0;
    const reticlePulse = reducedMotion ? 0.45 : pulseNorm;

    // Head snaps up-right toward sparrow on awning
    const headYaw = lerp(0, 0.27, clamp01(snapU));
    const headPitch = lerp(0, 0.16, clamp01(snapU));

    return {
      beat,
      beatTimeSec: t,
      beatProgress: p,
      walkSpeed: 0,
      walkScrollZ: 0,
      strideBobY: 0,
      strideSwayX: 0,
      cameraDropY: -0.028 * haltU, // planted paws drop camera ~2.8 cm
      headYaw,
      headPitch,
      headRoll: lerp(0, -0.055, focusU),
      whiskerFan: lerp(0.05, 0.88, focusU),
      whiskerQuiver: reducedMotion ? 0 : Math.sin(t * 14) * 0.01 * focusU,
      muzzleOffsetX: headYaw * 0.26,
      muzzleOffsetY: headPitch * 0.22 - 0.015 * haltU,
      eyelidOpen: lerp(0.56, 0.96, focusU),
      irisX: lerp(0, 0.62, focusU),
      irisY: lerp(0, 0.42, focusU),
      pupilScale: lerp(1.0, 1.3, focusU),
      earFlick: 0.0,
      birdWorldX,
      birdWorldY,
      birdWorldZ,
      birdState: 'perch-alert',
      birdWingSpread: reducedMotion ? 0.12 : 0.12 + Math.abs(Math.sin(t * 5.2)) * 0.12,
      birdHeadTilt: reducedMotion ? -0.15 : -0.18 + Math.sin(t * 4.5) * 0.12,
      birdHopY: 0,
      birdScreenX: 0.72,
      birdScreenY: 0.68,
      birdSoftness: lerp(0.65, 0.0, focusU),
      streetBlur: lerp(0.0, 0.58, focusU),
      screenZoom: lerp(1.0, 1.072, focusU),
      peripheralGlint: 0,
      reticlePulse,
      reticleOpacity,
      beamIntensity: lerp(1.0, 1.34, focusU),
      beamFocusX: lerp(0.0, 0.46, focusU),
      beamFocusY: lerp(0.0, 0.24, focusU),
      roomDimFactor: lerp(0.0, 0.05, focusU),
      continuityProgress: lerp(0.18, 0.36, p),
      chirpTrigger: !reducedMotion && t >= 0.4 && t < 0.46,
    };
  }

  // Beat 3: WATCH — Continuous smooth pursuit as sparrow moves awning -> bench -> lamppost -> preen.
  const bird = evaluateWatchBirdPath(p, reducedMotion);
  // Smooth pursuit tracking angle matching bird world coordinates
  const targetYaw = THREE_CLAMP(Math.atan2(bird.x, Math.abs(bird.z)) * 0.92, -0.34, 0.36);
  const targetPitch = THREE_CLAMP((bird.y - 0.58) * 0.2, 0.02, 0.28);

  // Subtle normalized screen projection target (smoothly keeping bird framed near center-ish)
  const birdScreenX = clamp01(0.5 + bird.x * 0.14);
  const birdScreenY = clamp01(0.38 + (bird.y - 0.55) * 0.24);

  const whiskerQuiver = reducedMotion ? 0 : Math.sin(elapsedSec * 13.5) * 0.022;
  const dimRamp = reducedMotion ? 0.13 : lerp(0.06, 0.15, easeOutCubic(clamp01(p * 2.2)));

  return {
    beat,
    beatTimeSec: t,
    beatProgress: p,
    walkSpeed: 0,
    walkScrollZ: 0,
    strideBobY: 0,
    strideSwayX: 0,
    cameraDropY: -0.03,
    headYaw: targetYaw,
    headPitch: targetPitch,
    headRoll: -targetYaw * 0.12,
    whiskerFan: 0.94,
    whiskerQuiver,
    muzzleOffsetX: targetYaw * 0.24,
    muzzleOffsetY: targetPitch * 0.18 - 0.018,
    eyelidOpen: 1.0, // unblinking continuous tracking
    irisX: THREE_CLAMP(bird.x * 0.44, -0.7, 0.7),
    irisY: THREE_CLAMP((bird.y - 0.72) * 0.45 + 0.18, -0.1, 0.65),
    pupilScale: 1.42, // wide dilated focused pupils
    earFlick: 0.0,
    birdWorldX: bird.x,
    birdWorldY: bird.y,
    birdWorldZ: bird.z,
    birdState: bird.state,
    birdWingSpread: bird.wingSpread,
    birdHeadTilt: bird.headTilt,
    birdHopY: bird.hopY,
    birdScreenX,
    birdScreenY,
    birdSoftness: 0.0,
    streetBlur: 0.68,
    screenZoom: 1.078,
    peripheralGlint: 0,
    reticlePulse: 0,
    reticleOpacity: 0.0,
    beamIntensity: 1.38,
    beamFocusX: (birdScreenX - 0.5) * 1.4,
    beamFocusY: (birdScreenY - 0.5) * 1.1,
    roomDimFactor: dimRamp,
    continuityProgress: p,
    chirpTrigger: false,
  };
}

function THREE_CLAMP(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
