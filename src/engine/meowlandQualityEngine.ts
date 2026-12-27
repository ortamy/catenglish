export type MeowlandQualityTier = 'low' | 'balanced' | 'high';

export interface MeowlandQualityProfile {
  tier: MeowlandQualityTier;
  label: string;
  maxDpr: number;
  shadowsEnabled: boolean;
  shadowMapSize: 512 | 1024 | 2048;
  shadowRadius: number;
  foliageDensity: number;
  particleBudget: number;
  anisotropyCap: 1 | 4 | 8;
  waterAnimated: boolean;
  exposure: number;
}

export const MEOWLAND_QUALITY_PROFILES: Record<MeowlandQualityTier, MeowlandQualityProfile> = {
  low: {
    tier: 'low',
    label: 'Low',
    maxDpr: 1,
    shadowsEnabled: false,
    shadowMapSize: 512,
    shadowRadius: 1,
    foliageDensity: 0.45,
    particleBudget: 14,
    anisotropyCap: 1,
    waterAnimated: false,
    exposure: 1.0,
  },
  balanced: {
    tier: 'balanced',
    label: 'Balanced',
    maxDpr: 1.5,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    shadowRadius: 2.5,
    foliageDensity: 0.8,
    particleBudget: 32,
    anisotropyCap: 4,
    waterAnimated: true,
    exposure: 1.02,
  },
  high: {
    tier: 'high',
    label: 'High',
    maxDpr: 2,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    shadowRadius: 3.5,
    foliageDensity: 1,
    particleBudget: 64,
    anisotropyCap: 8,
    waterAnimated: true,
    exposure: 1.04,
  },
};

export interface QualityRuntimeSnapshot {
  tier: MeowlandQualityTier;
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
}

export function getQualityProfile(tier: MeowlandQualityTier): MeowlandQualityProfile {
  return MEOWLAND_QUALITY_PROFILES[tier] ?? MEOWLAND_QUALITY_PROFILES.balanced;
}

export function detectDefaultQualityTier(options: {
  isSoftwareGl?: boolean;
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  isNarrowViewport?: boolean;
}): MeowlandQualityTier {
  if (options.isSoftwareGl) return 'low';
  const cores = options.hardwareConcurrency ?? 4;
  const mem = options.deviceMemoryGb ?? 4;
  if (cores <= 2 || mem <= 2) return 'low';
  if (options.isNarrowViewport || cores <= 4 || mem <= 4) return 'balanced';
  return 'high';
}

export function stepAdaptiveQualityTier(
  current: MeowlandQualityTier,
  smoothedFps: number,
  targetFloorFps = 28
): MeowlandQualityTier {
  if (!Number.isFinite(smoothedFps) || smoothedFps <= 0) return current;
  if (smoothedFps < targetFloorFps) {
    if (current === 'high') return 'balanced';
    if (current === 'balanced') return 'low';
    return 'low';
  }
  if (smoothedFps > 54) {
    if (current === 'low') return 'balanced';
    if (current === 'balanced') return 'high';
  }
  return current;
}

export function resolveScaledCount(baseCount: number, tier: MeowlandQualityTier, minCount = 1): number {
  const safeBase = Math.max(0, Math.round(baseCount));
  if (safeBase === 0) return 0;
  const scaled = Math.round(safeBase * getQualityProfile(tier).foliageDensity);
  return Math.max(Math.min(minCount, safeBase), scaled);
}

export function shouldCastSmallFoliageShadow(tier: MeowlandQualityTier): boolean {
  return tier === 'high';
}

export function shouldCastKeyPropShadow(tier: MeowlandQualityTier): boolean {
  return getQualityProfile(tier).shadowsEnabled;
}

export function resolveSpawnRadiusScale(tier: MeowlandQualityTier): number {
  const density = getQualityProfile(tier).foliageDensity;
  // Smoothly tighten scatter radius on lower tiers while keeping core play paths rich
  return Math.max(0.75, Math.min(1, 0.58 + density * 0.42));
}

export type ShipDetailLevel = 'basic' | 'standard' | 'full';

export function resolveShipDetailLevel(tier: MeowlandQualityTier): ShipDetailLevel {
  if (tier === 'low') return 'basic';
  if (tier === 'high') return 'full';
  return 'standard';
}

export function shouldCastShipDetailShadow(tier: MeowlandQualityTier): boolean {
  return tier === 'high';
}
