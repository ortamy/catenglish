/**
 * Pure simulation & choreography math for multi-cluster Screening Room Cinema POV:
 * - 'sight'    (see / look at / watch) -> delegated to sightCinemaMath.ts
 * - 'hearing'  (hear / listen / eavesdrop)
 * - 'movement' (walk / pace / sneak)
 *
 * Zero DOM / Three.js dependencies so every invariant is unit-tested via `node:test`.
 */

import {
  evaluateSightCinemaFrame,
  SIGHT_BEATS,
  type SightBeatId,
  type SightCinemaFrame,
} from './sightCinemaMath.ts';

export type CinemaClusterId = 'sight' | 'hearing' | 'movement';
export type HearingBeatId = 'hear' | 'listen' | 'eavesdrop';
export type MovementBeatId = 'walk' | 'pace' | 'sneak';
export type SemanticCinemaBeatId = SightBeatId | HearingBeatId | MovementBeatId;

export interface SemanticCinemaBeatSpec {
  id: SemanticCinemaBeatId;
  clusterId: CinemaClusterId;
  order: 1 | 2 | 3;
  verb: string;
  captionMarker: string;
  tagline: string;
  intent: string;
  durationSec: number;
  matrix: {
    col1: string;
    col2: string;
    col3: string;
    col4: string;
  };
}

export interface SemanticCinemaClusterMeta {
  id: CinemaClusterId;
  ariaLabel: string;
  matrixTitle: string;
  colHeaders: readonly [string, string, string, string];
  accentHex: string;
}

export interface SemanticCinemaFrame extends SightCinemaFrame {
  clusterId: CinemaClusterId;
  semanticBeatId: SemanticCinemaBeatId;
  activityLabel: string;
  // Auditory cues ('hearing')
  earSwivelL: number; // radians
  earSwivelR: number; // radians
  auditoryFocus: number; // 0..1
  bandpassTightness: number; // 0..1
  bellSwing: number; // radians
  bellPulse: number; // 0..1
  pianoGlow: number; // 0..1
  curtainPart: number; // 0..1
  // Locomotion cues ('movement')
  gaitPhase: number;
  routeProgressX: number; // -1..1 normalized sideways/porch turn offset
  dogAlertLevel: number; // 0..1
  tailTension: number; // 0..1
  // Deterministic sound trigger for non-sight clusters
  audioTriggerKind: 'none' | 'bell' | 'piano' | 'whisper' | 'step-walk' | 'step-pace' | 'step-sneak';
}

export const SEMANTIC_CINEMA_CLUSTER_META: Record<CinemaClusterId, SemanticCinemaClusterMeta> = {
  sight: {
    id: 'sight',
    ariaLabel: 'Sight Cinema: See, Look at, Watch',
    matrixTitle: 'Summary Contrast Matrix — see / look at / watch',
    colHeaders: ['Head & Stride', 'Whiskers & Nose', 'Eyes', 'Camera / Screen Cue'],
    accentHex: '#10b981',
  },
  hearing: {
    id: 'hearing',
    ariaLabel: 'Hearing Cinema: Hear, Listen, Eavesdrop',
    matrixTitle: 'Summary Contrast Matrix — hear / listen / eavesdrop',
    colHeaders: ['Ears & Head', 'Sound Filter', 'Posture', 'Stage / Audio Cue'],
    accentHex: '#38bdf8',
  },
  movement: {
    id: 'movement',
    ariaLabel: 'Movement Cinema: Walk, Pace, Sneak',
    matrixTitle: 'Summary Contrast Matrix — walk / pace / sneak',
    colHeaders: ['Gait & Cadence', 'Path & Turns', 'Body & Whiskers', 'Camera / Space Cue'],
    accentHex: '#f59e0b',
  },
};

const HEARING_BEATS: readonly SemanticCinemaBeatSpec[] = [
  {
    id: 'hear',
    clusterId: 'hearing',
    order: 1,
    verb: 'hear',
    captionMarker: '"hear" — passive sound arrival',
    tagline: 'A courtyard bell drifts in effortlessly while standing on the sunny balcony.',
    intent: 'Unintentional acoustic reception — sound reaches the ear on its own.',
    durationSec: 4.0,
    matrix: {
      col1: 'One ear swivels gently right; relaxed gaze',
      col2: 'Wide open street ambience; zero filtering',
      col3: 'Neutral upright posture, calm whiskers',
      col4: 'Brass alley bell glints & chimes off-axis',
    },
  },
  {
    id: 'listen',
    clusterId: 'hearing',
    order: 2,
    verb: 'listen',
    captionMarker: '"listen" — intentional tuning',
    tagline: 'Both ears cup forward toward the upstairs window to catch every piano phrase.',
    intent: 'Deliberate focus aimed at a chosen musical or spoken source.',
    durationSec: 4.8,
    matrix: {
      col1: 'Both ears locked symmetrically forward; slight chin tilt',
      col2: 'Street hiss attenuated; warm piano centered',
      col3: 'Still balanced crouch at the window sill',
      col4: 'Rack focus + warm window lamp glow + pulse ring',
    },
  },
  {
    id: 'eavesdrop',
    clusterId: 'hearing',
    order: 3,
    verb: 'eavesdrop',
    captionMarker: '"eavesdrop" — covert, sustained',
    tagline: 'Crouched quietly beside a parted velvet curtain to catch hushed hallway words.',
    intent: 'Secret, sustained listening behind cover.',
    durationSec: 6.2,
    matrix: {
      col1: 'Head tucked low; ears angled acutely to doorway gap',
      col2: 'Tight bandpass isolating hushed corridor whispers',
      col3: 'Flat silent crouch; whiskers pinned taut',
      col4: 'Vignetted corridor glow; curtain parts slightly',
    },
  },
] as const;

const MOVEMENT_BEATS: readonly SemanticCinemaBeatSpec[] = [
  {
    id: 'walk',
    clusterId: 'movement',
    order: 1,
    verb: 'walk',
    captionMarker: '"walk" — neutral baseline gait',
    tagline: 'Unhurried rhythmic steps moving naturally down the sunlit garden wall.',
    intent: 'Regular forward locomotion with balanced tempo and relaxed posture.',
    durationSec: 4.5,
    matrix: {
      col1: 'Smooth 1.0x stride cadence with gentle bob',
      col2: 'Straight open path down the bright sidewalk',
      col3: 'Upright shoulder level; relaxed neutral whiskers',
      col4: 'Wide crisp daylight frame; steady forward scroll',
    },
  },
  {
    id: 'pace',
    clusterId: 'movement',
    order: 2,
    verb: 'pace',
    captionMarker: '"pace" — restless confined loop',
    tagline: 'Brisk back-and-forth turns between two porch posts while waiting impatiently.',
    intent: 'Repetitive, anxious looping inside a narrow space.',
    durationSec: 5.0,
    matrix: {
      col1: 'Faster 1.45x cadence; abrupt pivot at both ends',
      col2: 'Tight back-and-forth arc between wooden bollards',
      col3: 'Elevated whisker tension; restless head sweeps',
      col4: 'Locked porch pan + slightly tighter edge mask',
    },
  },
  {
    id: 'sneak',
    clusterId: 'movement',
    order: 3,
    verb: 'sneak',
    captionMarker: '"sneak" — low silent stealth',
    tagline: 'Belly skims close to the floor, gliding silently past a sleeping hound.',
    intent: 'Deliberate, slow, ultra-quiet stealth to pass undetected.',
    durationSec: 5.8,
    matrix: {
      col1: 'Slow 0.45x micro-steps; near-zero vertical bounce',
      col2: 'Measured bypass creeping left around sleeping hound',
      col3: 'Deep floor-skimming crouch; razor-focused eyes',
      col4: 'Low stealth camera + deep focus vignette + lock ring',
    },
  },
] as const;

export const SEMANTIC_CINEMA_BEATS: Record<CinemaClusterId, readonly SemanticCinemaBeatSpec[]> = {
  sight: SIGHT_BEATS.map((b) => ({
    id: b.id,
    clusterId: 'sight',
    order: b.order,
    verb: b.verb,
    captionMarker: b.captionMarker,
    tagline: b.tagline,
    intent: b.intent,
    durationSec: b.durationSec,
    matrix: {
      col1: b.matrix.headAndStride,
      col2: b.matrix.whiskersAndNose,
      col3: b.matrix.eyes,
      col4: b.matrix.cameraCue,
    },
  })),
  hearing: HEARING_BEATS,
  movement: MOVEMENT_BEATS,
};

export function getSemanticBeatsForCluster(
  clusterId: CinemaClusterId
): readonly SemanticCinemaBeatSpec[] {
  return SEMANTIC_CINEMA_BEATS[clusterId];
}

export function getDefaultBeatForCluster(clusterId: CinemaClusterId): SemanticCinemaBeatId {
  return SEMANTIC_CINEMA_BEATS[clusterId][0].id;
}

export function resolveBeatOffsetSec(
  clusterId: CinemaClusterId,
  beatId: SemanticCinemaBeatId
): number {
  const beats = SEMANTIC_CINEMA_BEATS[clusterId];
  let cursor = 0;
  for (const spec of beats) {
    if (spec.id === beatId) return cursor;
    cursor += spec.durationSec;
  }
  return 0;
}

export function resolveSemanticBeatFromCycleTime(
  clusterId: CinemaClusterId,
  cycleTimeSec: number
): {
  beat: SemanticCinemaBeatId;
  beatTimeSec: number;
  beatIndex: number;
} {
  const beats = SEMANTIC_CINEMA_BEATS[clusterId];
  const totalSec = beats.reduce((sum, b) => sum + b.durationSec, 0);
  const wrapped = ((cycleTimeSec % totalSec) + totalSec) % totalSec;
  let cursor = 0;
  for (let i = 0; i < beats.length; i++) {
    const spec = beats[i];
    if (wrapped < cursor + spec.durationSec) {
      return {
        beat: spec.id,
        beatTimeSec: wrapped - cursor,
        beatIndex: i,
      };
    }
    cursor += spec.durationSec;
  }
  const last = beats[beats.length - 1];
  return {
    beat: last.id,
    beatTimeSec: last.durationSec,
    beatIndex: beats.length - 1,
  };
}

export function normalizeClusterBeatId(
  clusterId: CinemaClusterId,
  candidate?: string
): SemanticCinemaBeatId {
  const beats = SEMANTIC_CINEMA_BEATS[clusterId];
  if (candidate && beats.some((b) => b.id === candidate)) {
    return candidate as SemanticCinemaBeatId;
  }
  return beats[0].id;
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

function evaluateHearingCinemaFrame(
  rawBeat: SemanticCinemaBeatId,
  beatTimeSec: number,
  elapsedSec: number,
  reducedMotion: boolean
): SemanticCinemaFrame {
  const beat: HearingBeatId =
    rawBeat === 'listen' || rawBeat === 'eavesdrop' ? rawBeat : 'hear';
  const spec = HEARING_BEATS.find((b) => b.id === beat) ?? HEARING_BEATS[0];
  const t = Math.max(0, beatTimeSec);
  const p = clamp01(t / spec.durationSec);

  if (beat === 'hear') {
    const glint = reducedMotion
      ? 0.36
      : clamp01((t - 0.85) / 0.18) * (1 - clamp01((t - 1.35) / 0.4));
    const earSwivel = reducedMotion ? 0.22 : glint * 0.58;
    const bellSwing = reducedMotion ? 0.12 : Math.sin(t * 5.6) * 0.28 * (0.4 + glint * 0.6);

    return {
      clusterId: 'hearing',
      semanticBeatId: beat,
      beat: 'see',
      beatTimeSec: t,
      beatProgress: p,
      activityLabel: 'Alley bell chimes',
      walkSpeed: 0,
      walkScrollZ: 0,
      strideBobY: 0,
      strideSwayX: 0,
      cameraDropY: 0,
      headYaw: earSwivel * 0.16,
      headPitch: 0.04,
      headRoll: reducedMotion ? 0 : Math.sin(t * 1.4) * 0.015,
      whiskerFan: 0.1,
      whiskerQuiver: 0,
      muzzleOffsetX: earSwivel * 0.06,
      muzzleOffsetY: 0.01,
      eyelidOpen: 0.62,
      irisX: earSwivel * 0.35,
      irisY: 0.1,
      pupilScale: 1.04,
      earFlick: earSwivel,
      earSwivelL: -0.06,
      earSwivelR: 0.22 + earSwivel * 0.72,
      auditoryFocus: 0.18 + glint * 0.25,
      bandpassTightness: 0.08,
      bellSwing,
      bellPulse: glint,
      pianoGlow: 0.1,
      curtainPart: 0,
      gaitPhase: 0,
      routeProgressX: 0,
      dogAlertLevel: 0,
      tailTension: 0.1,
      birdWorldX: 1.75,
      birdWorldY: 1.48,
      birdWorldZ: -4.85,
      birdState: 'hop-awning',
      birdWingSpread: 0,
      birdHeadTilt: 0,
      birdHopY: 0,
      birdScreenX: 0.74,
      birdScreenY: 0.74,
      birdSoftness: 0.48,
      streetBlur: 0.08,
      screenZoom: 1.0,
      peripheralGlint: glint,
      reticlePulse: 0,
      reticleOpacity: 0,
      beamIntensity: 0.96,
      beamFocusX: 0.25,
      beamFocusY: 0.2,
      roomDimFactor: 0.02,
      continuityProgress: p * 0.24,
      chirpTrigger: false,
      audioTriggerKind: !reducedMotion && t >= 0.9 && t < 0.98 ? 'bell' : 'none',
    };
  }

  if (beat === 'listen') {
    const focusU = reducedMotion ? 1 : easeOutCubic(clamp01(t / 0.55));
    const pulseNorm = clamp01((t - 0.5) / 0.72);
    const reticleOpacity = reducedMotion
      ? 0.72
      : pulseNorm > 0 && pulseNorm < 1
        ? Math.sin(pulseNorm * Math.PI)
        : 0;
    const pianoGlow = reducedMotion ? 0.85 : 0.68 + Math.sin(elapsedSec * 4.4) * 0.22;

    return {
      clusterId: 'hearing',
      semanticBeatId: beat,
      beat: 'look-at',
      beatTimeSec: t,
      beatProgress: p,
      activityLabel: 'Focused on upstairs piano',
      walkSpeed: 0,
      walkScrollZ: 0,
      strideBobY: 0,
      strideSwayX: 0,
      cameraDropY: -0.022 * focusU,
      headYaw: lerp(0.05, 0.22, focusU),
      headPitch: lerp(0.04, 0.14, focusU),
      headRoll: lerp(0, -0.09, focusU),
      whiskerFan: lerp(0.15, 0.72, focusU),
      whiskerQuiver: reducedMotion ? 0 : Math.sin(elapsedSec * 8) * 0.008,
      muzzleOffsetX: 0.055 * focusU,
      muzzleOffsetY: 0.02 * focusU,
      eyelidOpen: lerp(0.62, 0.88, focusU),
      irisX: 0.38 * focusU,
      irisY: 0.26 * focusU,
      pupilScale: lerp(1.04, 1.26, focusU),
      earFlick: 0,
      earSwivelL: lerp(-0.08, -0.34, focusU),
      earSwivelR: lerp(0.24, 0.34, focusU),
      auditoryFocus: lerp(0.28, 0.9, focusU),
      bandpassTightness: lerp(0.15, 0.62, focusU),
      bellSwing: 0.04,
      bellPulse: 0,
      pianoGlow,
      curtainPart: 0,
      gaitPhase: 0,
      routeProgressX: 0,
      dogAlertLevel: 0,
      tailTension: 0.35,
      birdWorldX: 1.48,
      birdWorldY: 1.56,
      birdWorldZ: -4.6,
      birdState: 'perch-alert',
      birdWingSpread: 0,
      birdHeadTilt: 0,
      birdHopY: 0,
      birdScreenX: 0.68,
      birdScreenY: 0.72,
      birdSoftness: 0.04,
      streetBlur: lerp(0.1, 0.48, focusU),
      screenZoom: lerp(1.0, 1.055, focusU),
      peripheralGlint: 0,
      reticlePulse: reducedMotion ? 0.42 : pulseNorm,
      reticleOpacity,
      beamIntensity: lerp(1.0, 1.22, focusU),
      beamFocusX: 0.38 * focusU,
      beamFocusY: 0.28 * focusU,
      roomDimFactor: lerp(0.02, 0.1, focusU),
      continuityProgress: lerp(0.24, 0.56, p),
      chirpTrigger: false,
      audioTriggerKind: !reducedMotion && t >= 0.42 && t < 0.5 ? 'piano' : 'none',
    };
  }

  // Beat 3: EAVESDROP
  const leanU = reducedMotion ? 1 : easeOutCubic(clamp01(t / 0.65));
  const whisperOsc = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsedSec * 6.5);
  return {
    clusterId: 'hearing',
    semanticBeatId: beat,
    beat: 'watch',
    beatTimeSec: t,
    beatProgress: p,
    activityLabel: 'Hushed doorway whisper',
    walkSpeed: 0,
    walkScrollZ: 0,
    strideBobY: 0,
    strideSwayX: 0,
    cameraDropY: -0.075 * leanU,
    headYaw: lerp(0.1, -0.24, leanU),
    headPitch: 0.04,
    headRoll: lerp(-0.04, 0.14, leanU),
    whiskerFan: 0.92,
    whiskerQuiver: reducedMotion ? 0 : Math.sin(elapsedSec * 14) * 0.016,
    muzzleOffsetX: -0.06 * leanU,
    muzzleOffsetY: -0.03 * leanU,
    eyelidOpen: 0.94,
    irisX: -0.45 * leanU,
    irisY: 0.08,
    pupilScale: 1.38,
    earFlick: 0,
    earSwivelL: lerp(-0.34, -0.62, leanU),
    earSwivelR: lerp(0.34, 0.12, leanU),
    auditoryFocus: 0.96,
    bandpassTightness: 0.94,
    bellSwing: 0,
    bellPulse: 0,
    pianoGlow: 0.12,
    curtainPart: lerp(0.15, 0.82, leanU) + whisperOsc * 0.05,
    gaitPhase: 0,
    routeProgressX: 0,
    dogAlertLevel: 0,
    tailTension: 0.84,
    birdWorldX: -0.95,
    birdWorldY: 0.88,
    birdWorldZ: -4.15,
    birdState: 'preen',
    birdWingSpread: 0,
    birdHeadTilt: 0,
    birdHopY: 0,
    birdScreenX: 0.34,
    birdScreenY: 0.52,
    birdSoftness: 0,
    streetBlur: 0.7,
    screenZoom: 1.078,
    peripheralGlint: 0,
    reticlePulse: 0.35,
    reticleOpacity: reducedMotion ? 0.3 : 0.25 + whisperOsc * 0.15,
    beamIntensity: 0.95,
    beamFocusX: -0.34,
    beamFocusY: 0.05,
    roomDimFactor: 0.18,
    continuityProgress: lerp(0.56, 1.0, p),
    chirpTrigger: false,
    audioTriggerKind: !reducedMotion && t >= 0.65 && t < 0.73 ? 'whisper' : 'none',
  };
}

function evaluateMovementCinemaFrame(
  rawBeat: SemanticCinemaBeatId,
  beatTimeSec: number,
  elapsedSec: number,
  reducedMotion: boolean
): SemanticCinemaFrame {
  const beat: MovementBeatId =
    rawBeat === 'pace' || rawBeat === 'sneak' ? rawBeat : 'walk';
  const spec = MOVEMENT_BEATS.find((b) => b.id === beat) ?? MOVEMENT_BEATS[0];
  const t = Math.max(0, beatTimeSec);
  const p = clamp01(t / spec.durationSec);

  if (beat === 'walk') {
    const phase = reducedMotion ? 0 : elapsedSec * 5.0;
    const bob = reducedMotion ? 0 : Math.sin(phase) * 0.017;
    const sway = reducedMotion ? 0 : Math.cos(phase * 0.5) * 0.013;
    const stepWindow = !reducedMotion && Math.sin(phase) > 0.94;

    return {
      clusterId: 'movement',
      semanticBeatId: beat,
      beat: 'see',
      beatTimeSec: t,
      beatProgress: p,
      activityLabel: 'Steady garden walk',
      walkSpeed: reducedMotion ? 0 : 1.0,
      walkScrollZ: reducedMotion ? 0 : (elapsedSec * 1.18) % 8.0,
      strideBobY: bob,
      strideSwayX: sway,
      cameraDropY: 0,
      headYaw: 0,
      headPitch: reducedMotion ? 0 : Math.sin(phase * 0.5) * 0.012,
      headRoll: reducedMotion ? 0 : Math.cos(phase * 0.5) * 0.01,
      whiskerFan: 0.16,
      whiskerQuiver: 0,
      muzzleOffsetX: sway * 0.85,
      muzzleOffsetY: bob * 0.8,
      eyelidOpen: 0.68,
      irisX: 0,
      irisY: 0,
      pupilScale: 1.05,
      earFlick: 0,
      earSwivelL: -0.22,
      earSwivelR: 0.22,
      auditoryFocus: 0.3,
      bandpassTightness: 0.1,
      bellSwing: 0,
      bellPulse: 0,
      pianoGlow: 0,
      curtainPart: 0,
      gaitPhase: phase,
      routeProgressX: 0,
      dogAlertLevel: 0,
      tailTension: 0.18,
      birdWorldX: 0,
      birdWorldY: 0.55,
      birdWorldZ: -5.0,
      birdState: 'hop-awning',
      birdWingSpread: 0,
      birdHeadTilt: 0,
      birdHopY: 0,
      birdScreenX: 0.5,
      birdScreenY: 0.45,
      birdSoftness: 0.18,
      streetBlur: 0.12,
      screenZoom: 1.0,
      peripheralGlint: 0,
      reticlePulse: 0,
      reticleOpacity: 0,
      beamIntensity: 1.02,
      beamFocusX: 0,
      beamFocusY: 0,
      roomDimFactor: 0.02,
      continuityProgress: p * 0.28,
      chirpTrigger: false,
      audioTriggerKind: stepWindow ? 'step-walk' : 'none',
    };
  }

  if (beat === 'pace') {
    const loopSpeed = 1.6;
    const wave = reducedMotion ? 0.45 : Math.sin(t * loopSpeed);
    const velCos = reducedMotion ? 0 : Math.cos(t * loopSpeed);
    const stepPhase = reducedMotion ? 0 : elapsedSec * 7.8;
    const bob = reducedMotion ? 0 : Math.abs(Math.sin(stepPhase)) * 0.022;
    const yawTurn = wave * 0.36;
    const sway = wave * 0.42;

    return {
      clusterId: 'movement',
      semanticBeatId: beat,
      beat: 'look-at',
      beatTimeSec: t,
      beatProgress: p,
      activityLabel: 'Porch back-and-forth',
      walkSpeed: reducedMotion ? 0 : 1.45,
      walkScrollZ: 0,
      strideBobY: bob,
      strideSwayX: sway,
      cameraDropY: -0.015,
      headYaw: yawTurn + (velCos >= 0 ? 0.08 : -0.08),
      headPitch: -0.03,
      headRoll: -velCos * 0.04,
      whiskerFan: 0.68,
      whiskerQuiver: reducedMotion ? 0 : Math.sin(elapsedSec * 12) * 0.014,
      muzzleOffsetX: sway * 0.14,
      muzzleOffsetY: bob * 0.6,
      eyelidOpen: 0.86,
      irisX: clamp01((wave + 1) * 0.5) * 0.9 - 0.45,
      irisY: -0.06,
      pupilScale: 1.24,
      earFlick: 0.12,
      earSwivelL: -0.26,
      earSwivelR: 0.26,
      auditoryFocus: 0.5,
      bandpassTightness: 0.25,
      bellSwing: 0,
      bellPulse: 0,
      pianoGlow: 0,
      curtainPart: 0,
      gaitPhase: stepPhase,
      routeProgressX: wave,
      dogAlertLevel: 0.15,
      tailTension: 0.72,
      birdWorldX: -wave * 0.8,
      birdWorldY: 0.58,
      birdWorldZ: -4.2,
      birdState: 'hop-bench',
      birdWingSpread: 0,
      birdHeadTilt: 0,
      birdHopY: 0,
      birdScreenX: clamp01(0.5 - wave * 0.22),
      birdScreenY: 0.44,
      birdSoftness: 0.08,
      streetBlur: 0.36,
      screenZoom: 1.045,
      peripheralGlint: 0,
      reticlePulse: reducedMotion ? 0.3 : Math.abs(velCos) < 0.2 ? 0.8 : 0,
      reticleOpacity: reducedMotion ? 0.35 : Math.abs(velCos) < 0.2 ? 0.55 : 0,
      beamIntensity: 1.18,
      beamFocusX: -wave * 0.35,
      beamFocusY: 0,
      roomDimFactor: 0.09,
      continuityProgress: lerp(0.28, 0.64, p),
      chirpTrigger: false,
      audioTriggerKind: !reducedMotion && Math.abs(velCos) < 0.09 ? 'step-pace' : 'none',
    };
  }

  // Beat 3: SNEAK — belly low, slow measured glide past sleeping hound
  const crawlProgress = reducedMotion ? 0.55 : p;
  const sneakX = lerp(-0.46, -0.82, easeOutCubic(crawlProgress));
  const crouchDrop = -0.175;
  const microSlide = reducedMotion ? 0 : Math.sin(t * 2.2) * 0.004;

  return {
    clusterId: 'movement',
    semanticBeatId: beat,
    beat: 'watch',
    beatTimeSec: t,
    beatProgress: p,
    activityLabel: 'Silent crouch past hound',
    walkSpeed: reducedMotion ? 0 : 0.45,
    walkScrollZ: reducedMotion ? 0 : (t * 0.42) % 8.0,
    strideBobY: microSlide,
    strideSwayX: sneakX,
    cameraDropY: crouchDrop,
    headYaw: lerp(0.22, 0.34, crawlProgress),
    headPitch: 0.05,
    headRoll: -0.04,
    whiskerFan: 0.96,
    whiskerQuiver: reducedMotion ? 0 : Math.sin(elapsedSec * 15) * 0.02,
    muzzleOffsetX: 0.04,
    muzzleOffsetY: -0.035,
    eyelidOpen: 0.98,
    irisX: 0.52,
    irisY: 0.06,
    pupilScale: 1.44,
    earFlick: 0,
    earSwivelL: -0.45,
    earSwivelR: 0.18,
    auditoryFocus: 0.85,
    bandpassTightness: 0.82,
    bellSwing: 0,
    bellPulse: 0,
    pianoGlow: 0,
    curtainPart: 0,
    gaitPhase: t * 2.2,
    routeProgressX: sneakX,
    dogAlertLevel: 0.1 + 0.12 * Math.sin(t * 1.9),
    tailTension: 0.94,
    birdWorldX: 0.52,
    birdWorldY: 0.32,
    birdWorldZ: -4.25,
    birdState: 'preen',
    birdWingSpread: 0,
    birdHeadTilt: 0,
    birdHopY: 0,
    birdScreenX: 0.64,
    birdScreenY: 0.46,
    birdSoftness: 0.0,
    streetBlur: 0.62,
    screenZoom: 1.078,
    peripheralGlint: 0,
    reticlePulse: 0.35,
    reticleOpacity: 0.52,
    beamIntensity: 0.92,
    beamFocusX: 0.25,
    beamFocusY: -0.05,
    roomDimFactor: 0.17,
    continuityProgress: lerp(0.64, 1.0, p),
    chirpTrigger: false,
    audioTriggerKind: !reducedMotion && Math.abs((t % 1.4) - 0.5) < 0.04 ? 'step-sneak' : 'none',
  };
}

export function evaluateSemanticCinemaFrame(
  clusterId: CinemaClusterId,
  beatId: SemanticCinemaBeatId,
  beatTimeSec: number,
  elapsedSec: number,
  reducedMotion = false
): SemanticCinemaFrame {
  if (clusterId === 'hearing') {
    return evaluateHearingCinemaFrame(beatId, beatTimeSec, elapsedSec, reducedMotion);
  }
  if (clusterId === 'movement') {
    return evaluateMovementCinemaFrame(beatId, beatTimeSec, elapsedSec, reducedMotion);
  }

  const sightBeat: SightBeatId =
    beatId === 'look-at' || beatId === 'watch' ? beatId : 'see';
  const base = evaluateSightCinemaFrame(sightBeat, beatTimeSec, elapsedSec, reducedMotion);
  const labelMap: Record<string, string> = {
    'hop-awning': 'Awning hop',
    'perch-alert': 'Perch alert',
    'hop-bench': 'Bench hop',
    'flutter-lamp': 'Flutter to lamp',
    preen: 'Preening wings',
  };

  return {
    ...base,
    clusterId: 'sight',
    semanticBeatId: sightBeat,
    activityLabel: labelMap[base.birdState] ?? base.birdState,
    earSwivelL: -0.22 - base.earFlick * 0.08,
    earSwivelR: 0.22 + base.earFlick * 0.42,
    auditoryFocus: 0.25,
    bandpassTightness: 0.1,
    bellSwing: 0,
    bellPulse: 0,
    pianoGlow: 0,
    curtainPart: 0,
    gaitPhase: elapsedSec * 5.2,
    routeProgressX: 0,
    dogAlertLevel: 0,
    tailTension: sightBeat === 'watch' ? 0.65 : 0.2,
    audioTriggerKind: 'none',
  };
}
