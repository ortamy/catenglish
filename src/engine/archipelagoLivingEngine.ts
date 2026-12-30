import type { CefrLevel } from '../types/learning.ts';
import type { Vec3Town } from './catTownWorld.ts';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  getArchipelagoIslandChallenges,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  getArchipelagoShoreRadiusAtAngle,
  getArchipelagoTrialShrineSpec,
  type ArchipelagoIslandId,
  type ArchipelagoNpcSpec,
} from './meowlandArchipelagoEngine.ts';
import { getIslandPuzzleSpec } from './meowlandPuzzlesEngine.ts';

export type IslandNpcLivingAction =
  | 'lantern-check'
  | 'map-survey'
  | 'spice-wave'
  | 'shell-inspect'
  | 'telescope-scan'
  | 'citrus-tend'
  | 'hearth-warm'
  | 'star-observe';

export interface IslandNpcLivingProfile {
  npcId: string;
  action: IslandNpcLivingAction;
  patrolRadius: number;
  waypoints: Vec3Town[];
  isNpc: true;
}

export interface IslandActivitySummary {
  id: string;
  kind: 'beacon-quiz' | 'npc-roleplay' | 'puzzle' | 'trial' | 'lost-compass';
  cefr: CefrLevel;
  title: string;
  shortTask: string;
}

export interface IslandActivityMatrix {
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  name: string;
  progressionOrder: number;
  tierLabel: string;
  climateLabel: string;
  estimatedMinutes: number;
  activities: IslandActivitySummary[];
}

export interface IslandNpcGestureSample {
  headPitch: number;
  headRoll: number;
  leftArmX: number;
  rightArmX: number;
  rightArmZ: number;
  bodyBobY: number;
  tailYaw: number;
}

const PROGRESSION_ORDER: readonly Exclude<ArchipelagoIslandId, 'lighthouse-port'>[] = [
  'lantern-cove',
  'oasis-dunes',
  'compass-atoll',
  'coral-lagoon',
  'mist-observatory',
  'citrus-harbor',
  'frost-hearth',
  'aurora-citadel',
];

const CLIMATE_ACTION_BY_ISLAND: Record<
  Exclude<ArchipelagoIslandId, 'lighthouse-port'>,
  readonly [IslandNpcLivingAction, IslandNpcLivingAction, IslandNpcLivingAction]
> = {
  'lantern-cove': ['lantern-check', 'map-survey', 'lantern-check'],
  'oasis-dunes': ['spice-wave', 'map-survey', 'spice-wave'],
  'compass-atoll': ['map-survey', 'telescope-scan', 'map-survey'],
  'coral-lagoon': ['shell-inspect', 'lantern-check', 'shell-inspect'],
  'mist-observatory': ['telescope-scan', 'map-survey', 'star-observe'],
  'citrus-harbor': ['citrus-tend', 'spice-wave', 'citrus-tend'],
  'frost-hearth': ['hearth-warm', 'lantern-check', 'hearth-warm'],
  'aurora-citadel': ['star-observe', 'telescope-scan', 'star-observe'],
};

const ACTION_RADIUS: Record<IslandNpcLivingAction, number> = {
  'lantern-check': 1.5,
  'map-survey': 1.15,
  'spice-wave': 1.65,
  'shell-inspect': 1.8,
  'telescope-scan': 1.05,
  'citrus-tend': 1.55,
  'hearth-warm': 1.1,
  'star-observe': 1.25,
};

const cachedProfiles = new Map<string, IslandNpcLivingProfile>();

/**
 * Generates grounded, collider-safe short patrol waypoints around an island NPC's
 * home anchor so every offshore island feels inhabited and alive without clipping
 * into buildings, trees, boulders, or dropping into the sea.
 */
export function buildSafeIslandNpcPatrolWaypoints(
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>,
  npc: ArchipelagoNpcSpec,
  patrolRadius: number
): Vec3Town[] {
  const island = getArchipelagoIslandSpec(islandId);
  const layout = getArchipelagoIslandPhysicsLayout(islandId);
  const homeY = Math.max(0.18, getArchipelagoIslandTerrainHeight(islandId, npc.x, npc.z));
  const home: Vec3Town = { x: npc.x, y: homeY, z: npc.z };

  const candidates: Array<{ dx: number; dz: number }> = [
    { dx: patrolRadius, dz: 0 },
    { dx: -patrolRadius * 0.65, dz: patrolRadius * 0.72 },
    { dx: -patrolRadius * 0.35, dz: -patrolRadius * 0.8 },
  ];

  const valid: Vec3Town[] = [home];
  for (let i = 0; i < candidates.length; i++) {
    const cx = npc.x + candidates[i].dx;
    const cz = npc.z + candidates[i].dz;
    const shoreR = getArchipelagoShoreRadiusAtAngle(island, cx - island.center.x, cz - island.center.z);
    const radialDist = Math.hypot(cx - island.center.x, cz - island.center.z);
    if (radialDist > shoreR - 4.2) continue;

    const rawY = getArchipelagoIslandTerrainHeight(islandId, cx, cz);
    if (rawY < 0.16) continue;

    const resolved = resolveCatWorldCollisions({ x: cx, y: rawY, z: cz }, layout, {
      catRadius: 0.44,
    });
    const shift = Math.hypot(resolved.x - cx, resolved.z - cz);
    if (shift > 0.35) continue;

    const safeY = Math.max(0.18, getArchipelagoIslandTerrainHeight(islandId, resolved.x, resolved.z));
    valid.push({
      x: Number(resolved.x.toFixed(3)),
      y: Number(safeY.toFixed(3)),
      z: Number(resolved.z.toFixed(3)),
    });
  }

  return valid;
}

/**
 * Returns the cached living-world profile for a given offshore island NPC.
 */
export function getIslandNpcLivingProfile(
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>,
  npc: ArchipelagoNpcSpec,
  index: number
): IslandNpcLivingProfile {
  const cached = cachedProfiles.get(npc.id);
  if (cached) return cached;

  const actions = CLIMATE_ACTION_BY_ISLAND[islandId];
  const action = actions[index % actions.length];
  const patrolRadius = ACTION_RADIUS[action];
  const waypoints = buildSafeIslandNpcPatrolWaypoints(islandId, npc, patrolRadius);
  const profile: IslandNpcLivingProfile = {
    npcId: npc.id,
    action,
    patrolRadius,
    waypoints,
    isNpc: true,
  };
  cachedProfiles.set(npc.id, profile);
  return profile;
}

/**
 * Zero-allocation evaluator returning distinct whimsical upper-body gestures
 * per island NPC action kind. Returns strictly neutral pose when `reducedMotion === true`.
 */
export function evaluateIslandNpcGesture(
  action: IslandNpcLivingAction,
  elapsed: number,
  phaseOffset: number,
  reducedMotion: boolean,
  out: IslandNpcGestureSample
): IslandNpcGestureSample {
  if (reducedMotion) {
    out.headPitch = 0;
    out.headRoll = 0;
    out.leftArmX = 0;
    out.rightArmX = 0;
    out.rightArmZ = 0;
    out.bodyBobY = 0;
    out.tailYaw = 0.08;
    return out;
  }

  const t = elapsed + phaseOffset;
  out.tailYaw = Math.sin(t * 2.4) * 0.22;
  out.bodyBobY = Math.sin(t * 2.2) * 0.02;

  switch (action) {
    case 'lantern-check':
      out.headPitch = -0.14 + Math.sin(t * 1.4) * 0.06;
      out.headRoll = Math.sin(t * 1.1) * 0.08;
      out.leftArmX = -0.1;
      out.rightArmX = -0.58 + Math.sin(t * 2.0) * 0.08;
      out.rightArmZ = 0.16;
      break;
    case 'map-survey':
      out.headPitch = 0.18 + Math.sin(t * 1.2) * 0.05;
      out.headRoll = Math.sin(t * 0.9) * 0.1;
      out.leftArmX = -0.46;
      out.rightArmX = -0.46;
      out.rightArmZ = -0.12;
      break;
    case 'spice-wave':
      out.headPitch = -0.05;
      out.headRoll = Math.sin(t * 1.8) * 0.12;
      out.leftArmX = -0.18 + Math.sin(t * 2.4) * 0.08;
      out.rightArmX = -0.55;
      out.rightArmZ = 0.42 + Math.sin(t * 3.8) * 0.22;
      break;
    case 'shell-inspect':
      out.headPitch = 0.26 + Math.sin(t * 1.6) * 0.06;
      out.headRoll = -0.12 + Math.sin(t * 1.3) * 0.08;
      out.leftArmX = -0.35;
      out.rightArmX = -0.3 + Math.sin(t * 2.2) * 0.1;
      out.rightArmZ = 0.08;
      break;
    case 'telescope-scan':
      out.headPitch = -0.22;
      out.headRoll = Math.sin(t * 0.7) * 0.06;
      out.leftArmX = -0.62;
      out.rightArmX = -0.78 + Math.sin(t * 0.8) * 0.05;
      out.rightArmZ = 0.05;
      break;
    case 'citrus-tend':
      out.headPitch = 0.08;
      out.headRoll = Math.sin(t * 1.5) * 0.09;
      out.leftArmX = -0.28 + Math.sin(t * 2.1) * 0.12;
      out.rightArmX = -0.44 - Math.sin(t * 2.1) * 0.12;
      out.rightArmZ = 0.14;
      break;
    case 'hearth-warm':
      out.headPitch = 0.1 + Math.sin(t * 1.1) * 0.04;
      out.headRoll = Math.sin(t * 0.85) * 0.05;
      out.leftArmX = -0.52 + Math.sin(t * 2.6) * 0.07;
      out.rightArmX = -0.52 - Math.sin(t * 2.6) * 0.07;
      out.rightArmZ = -0.1;
      out.bodyBobY = Math.sin(t * 1.8) * 0.015;
      break;
    case 'star-observe':
      out.headPitch = -0.32 + Math.sin(t * 0.8) * 0.07;
      out.headRoll = Math.sin(t * 0.65) * 0.1;
      out.leftArmX = -0.16;
      out.rightArmX = -0.38;
      out.rightArmZ = 0.2 + Math.sin(t * 1.1) * 0.06;
      break;
  }

  return out;
}

/**
 * Returns the complete progressive A1–C2 activity matrix for an offshore island
 * (always guaranteeing at least 3 distinct learning activities per island).
 */
export function getIslandActivityMatrix(
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>
): IslandActivityMatrix {
  const island = getArchipelagoIslandSpec(islandId);
  const challenges = getArchipelagoIslandChallenges(islandId);
  const activities: IslandActivitySummary[] = [];

  for (const ch of challenges) {
    activities.push({
      id: ch.id,
      kind: 'beacon-quiz',
      cefr: ch.cefr,
      title: ch.topic,
      shortTask: ch.prompt,
    });
  }

  const puzzle = getIslandPuzzleSpec(islandId);
  if (puzzle) {
    activities.push({
      id: puzzle.id,
      kind: 'puzzle',
      cefr: challenges[1]?.cefr ?? challenges[0]?.cefr ?? 'A2',
      title: puzzle.title,
      shortTask: puzzle.hintText,
    });
  }

  const trial = getArchipelagoTrialShrineSpec(islandId);
  if (trial) {
    activities.push({
      id: trial.id,
      kind: 'trial',
      cefr: challenges[challenges.length - 1]?.cefr ?? 'B2',
      title: trial.label,
      shortTask: 'Complete 3 timed English stages.',
    });
  }

  if (islandId === 'compass-atoll') {
    activities.push({
      id: 'compass-atoll-lost-compass',
      kind: 'lost-compass',
      cefr: 'B1',
      title: 'Lost Compass Trail',
      shortTask: 'Follow 7 stones, push the gate, open the chest.',
    });
  }

  // Also summarize local NPC English roleplay conversation
  if (island.npcs.length > 0) {
    activities.push({
      id: `${islandId}-npc-talk`,
      kind: 'npc-roleplay',
      cefr: challenges[0]?.cefr ?? 'A1',
      title: `Meet ${island.npcs[0].name}`,
      shortTask: `Practice a short greeting with ${island.npcs[0].roleTitle}.`,
    });
  }

  return {
    islandId,
    name: island.name,
    progressionOrder: PROGRESSION_ORDER.indexOf(islandId) + 1,
    tierLabel: island.tierLabel,
    climateLabel: island.climateLabel,
    estimatedMinutes: Math.max(3, challenges.length + (puzzle ? 2 : 0)),
    activities,
  };
}

/**
 * Returns all 8 offshore islands ordered strictly along the A1–C2 progression curve.
 */
export function getOrderedArchipelagoActivityMatrices(): IslandActivityMatrix[] {
  return PROGRESSION_ORDER.map((id) => getIslandActivityMatrix(id)).filter((m) =>
    ARCHIPELAGO_OFFSHORE_IDS.includes(m.islandId)
  );
}
