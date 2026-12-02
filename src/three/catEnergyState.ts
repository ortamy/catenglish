import { SceneSpec } from '../types/learning';

export const TUNNEL_DIMENSIONS = {
  wallHeight: 0.5,
  archRadius: 1.32,
  apexHeight: 1.82,
  length: 2.12,
  stripWidth: 3.4,
  stripDepth: 2.72,
  catMaxHatHeight: 1.875,
  catMaxEarHeight: 1.71,
} as const;

export function tunnelFitsCat(catScale = 0.78, maxBounceY = 0.08): {
  catTopHeight: number;
  headroom: number;
  fitsWithoutClipping: boolean;
} {
  const catTopHeight = catScale * TUNNEL_DIMENSIONS.catMaxHatHeight + maxBounceY;
  const headroom = TUNNEL_DIMENSIONS.apexHeight - catTopHeight;
  return {
    catTopHeight,
    headroom,
    fitsWithoutClipping: headroom >= 0.18,
  };
}

const LOW_ENERGY_TEXT_RE =
  /\b(calm down|energy drop|energy drops|calm rest|flat calm|drained|exhausted|low battery|sleepy|tired|nap)\b/i;

const NON_TIRED_CALM_RE = /\b(shop|service|greeting|mitigate|shield|concession)\b/i;

export function shouldShowLowBatteryIndicator(spec: SceneSpec): boolean {
  if (spec.mood === 'teaching') {
    return false;
  }
  const text = `${spec.caption} ${spec.accessibleText}`;
  if (LOW_ENERGY_TEXT_RE.test(text)) {
    return true;
  }
  if (spec.mood === 'sleepy') {
    return true;
  }
  if (spec.action === 'calmDown') {
    if (NON_TIRED_CALM_RE.test(text)) return false;
    return true;
  }
  return false;
}

export interface TiredPosturePose {
  factor: number;
  bodyDropY: number;
  bodyPitchX: number;
  bodySquashY: number;
  headPitchX: number;
  headRollZ: number;
  earDroopAngle: number;
  eyeScaleY: number;
  armRelaxX: number;
  armRelaxZ: number;
  tailSpeed: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function computeTiredPosture(spec: SceneSpec, progress: number): TiredPosturePose {
  const p = Math.max(0, Math.min(1, progress));
  const showLowBattery = shouldShowLowBatteryIndicator(spec);

  let factor = 0;
  if (spec.action === 'calmDown') {
    // Energy starts tense/agitated early and drops smoothly down into calm rest
    const baseTarget = showLowBattery ? 1 : 0.55;
    factor = smoothstep(0.22, 0.9, p) * baseTarget;
  } else if (spec.mood === 'sleepy' || showLowBattery) {
    factor = 1;
  }

  return {
    factor,
    bodyDropY: -0.11 * factor,
    bodyPitchX: 0.16 * factor,
    bodySquashY: 0.13 * factor,
    headPitchX: 0.31 * factor,
    headRollZ: -0.09 * factor,
    earDroopAngle: 0.28 + 0.34 * factor,
    eyeScaleY: 1 - 0.74 * factor,
    armRelaxX: 0.22 * factor,
    armRelaxZ: 0.12 * factor,
    tailSpeed: 5.2 - 4.3 * factor,
  };
}
