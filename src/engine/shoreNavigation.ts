/**
 * Single-source registry of coastal swim-exit stairs/slipways and water buoyancy
 * rules for Meowland mainland & offshore islands.
 *
 * Keeps visual stair/ramp geometry in `catTownProps.ts` and physics
 * `RampCollider`s / quay openings in `catTownWorld.ts` 100% locked together so
 * cats entering water next to the pier or quay ALWAYS have an achievable exit.
 */

export interface HarborExitRampSpec {
  readonly id: string;
  readonly label: string;
  readonly axis: 'x' | 'z';
  readonly centerX: number;
  readonly halfX: number;
  readonly centerZ: number;
  readonly halfZ: number;
  readonly highCoord: number;
  readonly lowCoord: number;
  readonly highY: number;
  readonly lowY: number;
  readonly kind: 'timber-stairs' | 'stone-slipway';
}

/**
 * Water buoyancy depth offset below surface `WATER_LEVEL` when wading/swimming.
 * Keeping swimming feet near `WATER_LEVEL - 0.14` ensures the cat never sinks
 * down to `-0.85m` below piers, stairs, or beaches and can climb out smoothly.
 */
export const CAT_SWIM_FOOT_OFFSET = 0.14;

/**
 * Single-source mainland harbor stairs & slipways connecting water back onto
 * the boardwalk, pier, lighthouse breakwater, and Emerald Cove beach.
 */
export const MAINLAND_HARBOR_EXITS: readonly HarborExitRampSpec[] = [
  {
    id: 'harbor-stairs-west',
    label: 'West Harbor Timber Stairs',
    axis: 'z',
    centerX: -24.4,
    halfX: 1.5,
    centerZ: 22.15,
    halfZ: 1.65,
    highCoord: 20.5,
    lowCoord: 23.8,
    highY: 0.04,
    lowY: -0.34,
    kind: 'timber-stairs',
  },
  {
    id: 'harbor-stairs-east',
    label: 'East Harbor Timber Stairs',
    axis: 'z',
    centerX: -14.2,
    halfX: 1.5,
    centerZ: 22.15,
    halfZ: 1.65,
    highCoord: 20.5,
    lowCoord: 23.8,
    highY: 0.04,
    lowY: -0.34,
    kind: 'timber-stairs',
  },
  {
    id: 'harbor-cove-slipway',
    label: 'Emerald Cove Stone Slipway',
    axis: 'z',
    centerX: 0.2,
    halfX: 1.6,
    centerZ: 22.15,
    halfZ: 1.75,
    highCoord: 20.4,
    lowCoord: 23.9,
    highY: 0.02,
    lowY: -0.3,
    kind: 'stone-slipway',
  },
  {
    id: 'lighthouse-stairs-west',
    label: 'Lighthouse Landing Steps',
    axis: 'x',
    centerX: -24.3,
    halfX: 1.4,
    centerZ: 43.7,
    halfZ: 1.15,
    highCoord: -22.9,
    lowCoord: -25.7,
    highY: 0.28,
    lowY: -0.32,
    kind: 'timber-stairs',
  },
];

export interface CatWaterContactState {
  readonly isInWater: boolean;
  readonly isSwimming: boolean;
  readonly waterSurfaceY: number;
  readonly depth: number;
}

/**
 * Pure water contact evaluation for wading splashes, swim buoyancy, and
 * animation switching in `CatTownStage.tsx`.
 */
export function evaluateCatWaterState(
  terrainY: number,
  waterLevel: number
): CatWaterContactState {
  const depth = waterLevel - terrainY;
  const isInWater = depth > 0.03;
  const isSwimming = depth > 0.22;
  return {
    isInWater,
    isSwimming,
    waterSurfaceY: waterLevel,
    depth: Math.max(0, depth),
  };
}
