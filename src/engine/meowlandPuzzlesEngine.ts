import type { ArchipelagoIslandId, UserProgress } from '../types/learning.ts';
import type { Vec3Town } from './catTownWorld.ts';
import {
  awardActivityProgress,
  evaluateUnlockedBadges,
  getTodayIso,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import {
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
} from './meowlandArchipelagoEngine.ts';
import type { BounceToyKind, BounceToySpec } from './catLocomotionKinematics.ts';

export type IslandPuzzleKind = 'mirror-align' | 'sequence-stones' | 'push-block';

export interface IslandPuzzleNodeOffset {
  id: string;
  label: string;
  dx: number;
  dz: number;
  initialStep?: number;
  targetStep?: number;
}

export interface IslandPuzzleSpec {
  id: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  kind: IslandPuzzleKind;
  title: string;
  plaqueTitle: string;
  verbCue: 'ROTATE' | 'LIGHT' | 'STEP' | 'PUSH';
  hintText: string;
  nodeCueLabels: readonly string[];
  rewardXp: number;
  rewardCoins: number;
  /** Offset from island.center where centerpiece crystal/chest/socket sits. */
  centerDx: number;
  centerDz: number;
  nodes: IslandPuzzleNodeOffset[];
  /** For push-block puzzles: starting offset & target socket offset from island.center. */
  pushStartDx?: number;
  pushStartDz?: number;
  pushTargetDx?: number;
  pushTargetDz?: number;
}

export type IslandTrapKind = 'pendulum-log' | 'geyser-vent' | 'spike-tiles' | 'rolling-boulder';
export type IslandTrapPhase = 'idle' | 'telegraph' | 'active' | 'cooldown';

export interface IslandTrapSpec {
  id: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  kind: IslandTrapKind;
  label: string;
  dx: number;
  dz: number;
  endDx?: number;
  endDz?: number;
  radius: number;
  periodSec: number;
  phaseOffsetSec: number;
  knockbackStrength: number;
}

export interface IslandTrapRuntimeState {
  trapId: string;
  kind: IslandTrapKind;
  phase: IslandTrapPhase;
  cycleNorm: number;
  telegraphIntensity: number;
  activeIntensity: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  swingAngleRad: number;
  hitRadius: number;
}

export interface IslandPuzzleRuntimeState {
  puzzleId: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  kind: IslandPuzzleKind;
  solved: boolean;
  /** mirror-align: current step indices (0..3); sequence-stones: lit count; push-block: progress 0..1 */
  mirrorSteps: number[];
  litCount: number;
  blockDx: number;
  blockDz: number;
  lastStepCooldownMs: number;
}

export const ISLAND_PUZZLE_SPECS: readonly IslandPuzzleSpec[] = [
  {
    id: 'puzzle-lantern-cove-tides',
    islandId: 'lantern-cove',
    kind: 'sequence-stones',
    title: 'Tide Lantern Chain',
    plaqueTitle: 'TIDE LANTERNS: 1 -> 2 -> 3',
    verbCue: 'LIGHT',
    hintText: 'Walk past the 3 shoreline tide lanterns in numbered order (1 → 2 → 3).',
    nodeCueLabels: ['1. WEST', '2. COVE', '3. EAST'],
    rewardXp: 16,
    rewardCoins: 18,
    centerDx: 0,
    centerDz: 10.5,
    nodes: [
      { id: 'lc-tide-1', label: 'West Tide Lantern', dx: -11.5, dz: -11.5 },
      { id: 'lc-tide-2', label: 'Cove Mid Lantern', dx: 0.0, dz: -3.5 },
      { id: 'lc-tide-3', label: 'East Tide Lantern', dx: 11.5, dz: 5.0 },
    ],
  },
  {
    id: 'puzzle-compass-atoll-rune',
    islandId: 'compass-atoll',
    kind: 'push-block',
    title: 'Sun-Cube Temple Socket',
    plaqueTitle: 'SUN-CUBE: PUSH SOUTH',
    verbCue: 'PUSH',
    hintText: 'Push the carved Sun-Cube south into the glowing golden terrace socket.',
    nodeCueLabels: ['PUSH SOUTH'],
    rewardXp: 20,
    rewardCoins: 24,
    centerDx: 15.5,
    centerDz: 13.5,
    nodes: [],
    pushStartDx: 15.5,
    pushStartDz: 7.5,
    pushTargetDx: 15.5,
    pushTargetDz: 13.5,
  },
  {
    id: 'puzzle-mist-observatory-mirrors',
    islandId: 'mist-observatory',
    kind: 'mirror-align',
    title: 'Astrolabe Mirror Array',
    plaqueTitle: 'MIRRORS: ALIGN 3 BEAMS',
    verbCue: 'ROTATE',
    hintText: 'Tap or press E near all 3 brass mirrors to focus beams onto the Astrolabe.',
    nodeCueLabels: ['WEST', 'SOUTH', 'EAST'],
    rewardXp: 24,
    rewardCoins: 28,
    centerDx: 0,
    centerDz: 1.5,
    nodes: [
      { id: 'mo-mir-1', label: 'West Brass Mirror', dx: -11.0, dz: 1.5, initialStep: 1, targetStep: 0 },
      { id: 'mo-mir-2', label: 'South Brass Mirror', dx: 0.0, dz: 10.5, initialStep: 2, targetStep: 0 },
      { id: 'mo-mir-3', label: 'East Brass Mirror', dx: 11.0, dz: 1.5, initialStep: 3, targetStep: 0 },
    ],
  },
  {
    id: 'puzzle-aurora-citadel-runes',
    islandId: 'aurora-citadel',
    kind: 'push-block',
    title: 'Starlight Prism Cube',
    plaqueTitle: 'PRISM CUBE: PUSH SOUTH',
    verbCue: 'PUSH',
    hintText: 'Push the glowing Starlight Cube into the aurora prism socket.',
    nodeCueLabels: ['PUSH SOUTH'],
    rewardXp: 26,
    rewardCoins: 32,
    centerDx: -14.0,
    centerDz: 10.5,
    nodes: [],
    pushStartDx: -14.0,
    pushStartDz: 4.5,
    pushTargetDx: -14.0,
    pushTargetDz: 10.5,
  },
  {
    id: 'puzzle-oasis-dunes-mirrors',
    islandId: 'oasis-dunes',
    kind: 'mirror-align',
    title: 'Sun-Mirror Obelisk Dial',
    plaqueTitle: 'SUN DIAL: ALIGN 3 BEAMS',
    verbCue: 'ROTATE',
    hintText: 'Rotate the 3 desert sun-mirrors until all golden beams ignite the obelisk.',
    nodeCueLabels: ['WEST', 'RIDGE', 'EAST'],
    rewardXp: 18,
    rewardCoins: 22,
    centerDx: 0,
    centerDz: 2.5,
    nodes: [
      { id: 'od-mir-1', label: 'West Sun Mirror', dx: -10.5, dz: 2.5, initialStep: 2, targetStep: 0 },
      { id: 'od-mir-2', label: 'Ridge Sun Mirror', dx: 0.0, dz: 11.5, initialStep: 1, targetStep: 0 },
      { id: 'od-mir-3', label: 'East Sun Mirror', dx: 10.5, dz: 2.5, initialStep: 3, targetStep: 0 },
    ],
  },
  {
    id: 'puzzle-coral-lagoon-shells',
    islandId: 'coral-lagoon',
    kind: 'sequence-stones',
    title: 'Pearl Shell Crossing',
    plaqueTitle: 'PEARL SHELLS: 1 -> 4',
    verbCue: 'STEP',
    hintText: 'Step across all 4 glowing clam shells around the lagoon in order (1 → 4).',
    nodeCueLabels: ['1. SHELL', '2. SHELL', '3. SHELL', '4. SHELL'],
    rewardXp: 20,
    rewardCoins: 24,
    centerDx: 0,
    centerDz: 11.5,
    nodes: [
      { id: 'cl-shell-1', label: 'Pearl Shell 1', dx: -9.5, dz: -9.5 },
      { id: 'cl-shell-2', label: 'Pearl Shell 2', dx: -7.5, dz: -1.5 },
      { id: 'cl-shell-3', label: 'Pearl Shell 3', dx: 7.5, dz: -1.5 },
      { id: 'cl-shell-4', label: 'Pearl Shell 4', dx: 9.5, dz: 6.5 },
    ],
  },
  {
    id: 'puzzle-citrus-harbor-braziers',
    islandId: 'citrus-harbor',
    kind: 'sequence-stones',
    title: 'Terrace Brazier Ritual',
    plaqueTitle: 'BRAZIERS: KINDLE 1 -> 3',
    verbCue: 'LIGHT',
    hintText: 'Kindle the 3 terracotta garden braziers ascending from lower court to terrace.',
    nodeCueLabels: ['1. COURT', '2. STEP', '3. TERRACE'],
    rewardXp: 22,
    rewardCoins: 26,
    centerDx: 0,
    centerDz: 11.0,
    nodes: [
      { id: 'ch-braz-1', label: 'Lower Courtyard Brazier', dx: -10.0, dz: -9.0 },
      { id: 'ch-braz-2', label: 'Fountain Step Brazier', dx: 10.0, dz: -2.0 },
      { id: 'ch-braz-3', label: 'Upper Terrace Brazier', dx: 0.0, dz: 7.0 },
    ],
  },
  {
    id: 'puzzle-frost-hearth-iceblock',
    islandId: 'frost-hearth',
    kind: 'push-block',
    title: 'Runic Hearth Thaw',
    plaqueTitle: 'RUNE BLOCK: PUSH SOUTH',
    verbCue: 'PUSH',
    hintText: 'Push the Glacial Rune Block onto the glowing Ember Brazier socket.',
    nodeCueLabels: ['PUSH SOUTH'],
    rewardXp: 24,
    rewardCoins: 30,
    centerDx: -12.5,
    centerDz: 9.5,
    nodes: [],
    pushStartDx: -12.5,
    pushStartDz: 3.5,
    pushTargetDx: -12.5,
    pushTargetDz: 9.5,
  },
];

export const ISLAND_TRAP_SPECS: readonly IslandTrapSpec[] = [
  {
    id: 'trap-lantern-cove-steam',
    islandId: 'lantern-cove',
    kind: 'geyser-vent',
    label: 'Coastal Steam Vent',
    dx: 12.5,
    dz: -2.0,
    radius: 2.1,
    periodSec: 4.4,
    phaseOffsetSec: 0.4,
    knockbackStrength: 7.2,
  },
  {
    id: 'trap-compass-atoll-pendulum',
    islandId: 'compass-atoll',
    kind: 'pendulum-log',
    label: 'Ruin Timber Pendulum',
    dx: -13.5,
    dz: 5.5,
    radius: 1.9,
    periodSec: 3.6,
    phaseOffsetSec: 0.0,
    knockbackStrength: 8.2,
  },
  {
    id: 'trap-compass-atoll-tiles',
    islandId: 'compass-atoll',
    kind: 'spike-tiles',
    label: 'Ancient Thorn Plates',
    dx: 11.5,
    dz: -3.5,
    radius: 2.1,
    periodSec: 4.0,
    phaseOffsetSec: 1.2,
    knockbackStrength: 6.8,
  },
  {
    id: 'trap-mist-observatory-geyser',
    islandId: 'mist-observatory',
    kind: 'geyser-vent',
    label: 'Basalt Steam Geyser',
    dx: -13.5,
    dz: -8.5,
    radius: 2.15,
    periodSec: 4.2,
    phaseOffsetSec: 0.8,
    knockbackStrength: 7.5,
  },
  {
    id: 'trap-mist-observatory-pendulum',
    islandId: 'mist-observatory',
    kind: 'pendulum-log',
    label: 'Astrolabe Counterweight',
    dx: 13.5,
    dz: 9.5,
    radius: 1.95,
    periodSec: 3.5,
    phaseOffsetSec: 1.1,
    knockbackStrength: 8.0,
  },
  {
    id: 'trap-aurora-citadel-spikes',
    islandId: 'aurora-citadel',
    kind: 'spike-tiles',
    label: 'Runic Crystal Plates',
    dx: 13.5,
    dz: 1.5,
    radius: 2.15,
    periodSec: 3.9,
    phaseOffsetSec: 0.3,
    knockbackStrength: 7.6,
  },
  {
    id: 'trap-aurora-citadel-boulder',
    islandId: 'aurora-citadel',
    kind: 'rolling-boulder',
    label: 'Starfall Stone Chute',
    dx: -18.5,
    dz: -9.5,
    endDx: -18.5,
    endDz: 1.0,
    radius: 1.75,
    periodSec: 4.8,
    phaseOffsetSec: 0.6,
    knockbackStrength: 8.8,
  },
  {
    id: 'trap-oasis-dunes-boulder',
    islandId: 'oasis-dunes',
    kind: 'rolling-boulder',
    label: 'Sandstone Boulder Chute',
    dx: -7.5,
    dz: -15.0,
    endDx: -7.5,
    endDz: -7.5,
    radius: 1.75,
    periodSec: 4.6,
    phaseOffsetSec: 0.5,
    knockbackStrength: 8.5,
  },
  {
    id: 'trap-coral-lagoon-geyser',
    islandId: 'coral-lagoon',
    kind: 'geyser-vent',
    label: 'Thermal Bubble Geyser',
    dx: 7.0,
    dz: -12.0,
    radius: 2.1,
    periodSec: 4.3,
    phaseOffsetSec: 0.9,
    knockbackStrength: 7.2,
  },
  {
    id: 'trap-coral-lagoon-spikes',
    islandId: 'coral-lagoon',
    kind: 'spike-tiles',
    label: 'Reef Spine Plates',
    dx: -13.5,
    dz: 8.5,
    radius: 2.05,
    periodSec: 4.1,
    phaseOffsetSec: 1.7,
    knockbackStrength: 6.9,
  },
  {
    id: 'trap-citrus-harbor-pendulum',
    islandId: 'citrus-harbor',
    kind: 'pendulum-log',
    label: 'Harbor Crane Boom',
    dx: -13.5,
    dz: 4.5,
    radius: 1.9,
    periodSec: 3.7,
    phaseOffsetSec: 0.2,
    knockbackStrength: 7.8,
  },
  {
    id: 'trap-frost-hearth-spikes',
    islandId: 'frost-hearth',
    kind: 'spike-tiles',
    label: 'Glacial Shard Plates',
    dx: 12.5,
    dz: 5.5,
    radius: 2.1,
    periodSec: 3.8,
    phaseOffsetSec: 0.6,
    knockbackStrength: 7.4,
  },
  {
    id: 'trap-frost-hearth-geyser',
    islandId: 'frost-hearth',
    kind: 'geyser-vent',
    label: 'Geothermal Frost Vent',
    dx: -7.5,
    dz: -13.5,
    radius: 2.1,
    periodSec: 4.5,
    phaseOffsetSec: 1.4,
    knockbackStrength: 7.5,
  },
];

export interface ArchipelagoBounceToyOffsetSpec {
  id: string;
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  kind: BounceToyKind;
  label: string;
  dx: number;
  dz: number;
  radius: number;
  launchVelY: number;
}

export const ARCHIPELAGO_BOUNCE_TOYS: readonly ArchipelagoBounceToyOffsetSpec[] = [
  { id: 'toy-lc-mushroom', islandId: 'lantern-cove', kind: 'mushroom', label: 'Coral Tide Mushroom', dx: -15.5, dz: 6.5, radius: 1.15, launchVelY: 10.8 },
  { id: 'toy-ca-mushroom', islandId: 'compass-atoll', kind: 'mushroom', label: 'Grove Bounce Mushroom', dx: -15.5, dz: -5.5, radius: 1.15, launchVelY: 11.2 },
  { id: 'toy-mo-updraft', islandId: 'mist-observatory', kind: 'updraft', label: 'Cloudcrest Thermal Updraft', dx: -15.0, dz: 7.0, radius: 1.2, launchVelY: 11.6 },
  { id: 'toy-ac-updraft', islandId: 'aurora-citadel', kind: 'updraft', label: 'Starlight Thermal Updraft', dx: 15.5, dz: -6.5, radius: 1.2, launchVelY: 11.8 },
  { id: 'toy-od-updraft', islandId: 'oasis-dunes', kind: 'updraft', label: 'Desert Dune Updraft', dx: 15.5, dz: -7.5, radius: 1.2, launchVelY: 11.2 },
  { id: 'toy-cl-mushroom', islandId: 'coral-lagoon', kind: 'mushroom', label: 'Lagoon Coral Pad', dx: 14.5, dz: 6.5, radius: 1.15, launchVelY: 11.0 },
  { id: 'toy-ch-mushroom', islandId: 'citrus-harbor', kind: 'mushroom', label: 'Terrace Garden Mushroom', dx: -15.0, dz: 11.5, radius: 1.15, launchVelY: 11.0 },
  { id: 'toy-fh-updraft', islandId: 'frost-hearth', kind: 'updraft', label: 'Hearth Steam Updraft', dx: 15.0, dz: -6.0, radius: 1.2, launchVelY: 11.4 },
];

export function getIslandBounceToys(islandId: ArchipelagoIslandId): BounceToySpec[] {
  if (islandId === 'lighthouse-port') return [];
  const island = getArchipelagoIslandSpec(islandId);
  const res: BounceToySpec[] = [];
  for (let i = 0; i < ARCHIPELAGO_BOUNCE_TOYS.length; i++) {
    const t = ARCHIPELAGO_BOUNCE_TOYS[i];
    if (t.islandId === islandId) {
      res.push({
        id: t.id,
        kind: t.kind,
        label: t.label,
        x: Number((island.center.x + t.dx).toFixed(2)),
        z: Number((island.center.z + t.dz).toFixed(2)),
        radius: t.radius,
        launchVelY: t.launchVelY,
      });
    }
  }
  return res;
}

export function getIslandPuzzleSpec(islandId: ArchipelagoIslandId): IslandPuzzleSpec | null {
  if (islandId === 'lighthouse-port') return null;
  return ISLAND_PUZZLE_SPECS.find((p) => p.islandId === islandId) ?? null;
}

export function getIslandTrapSpecs(islandId: ArchipelagoIslandId): IslandTrapSpec[] {
  if (islandId === 'lighthouse-port') return [];
  return ISLAND_TRAP_SPECS.filter((t) => t.islandId === islandId);
}

export function createIslandPuzzleRuntime(
  puzzle: IslandPuzzleSpec,
  solvedIds: readonly string[]
): IslandPuzzleRuntimeState {
  const solved = solvedIds.includes(puzzle.id);
  return {
    puzzleId: puzzle.id,
    islandId: puzzle.islandId,
    kind: puzzle.kind,
    solved,
    mirrorSteps: puzzle.nodes.map((n) => (solved ? n.targetStep ?? 0 : n.initialStep ?? 1)),
    litCount: solved ? puzzle.nodes.length : 0,
    blockDx: solved ? (puzzle.pushTargetDx ?? puzzle.centerDx) : (puzzle.pushStartDx ?? 0),
    blockDz: solved ? (puzzle.pushTargetDz ?? puzzle.centerDz) : (puzzle.pushStartDz ?? 0),
    lastStepCooldownMs: 0,
  };
}

export function rotatePuzzleMirrorNode(
  puzzle: IslandPuzzleSpec,
  state: IslandPuzzleRuntimeState,
  nodeIndex: number
): { nextState: IslandPuzzleRuntimeState; rotated: boolean; newlySolved: boolean } {
  if (state.solved || puzzle.kind !== 'mirror-align') {
    return { nextState: state, rotated: false, newlySolved: false };
  }
  if (nodeIndex < 0 || nodeIndex >= puzzle.nodes.length) {
    return { nextState: state, rotated: false, newlySolved: false };
  }
  const nextMirrors = [...state.mirrorSteps];
  nextMirrors[nodeIndex] = ((nextMirrors[nodeIndex] ?? 0) + 1) % 4;
  const allAligned = puzzle.nodes.every((n, idx) => nextMirrors[idx] === (n.targetStep ?? 0));
  return {
    nextState: {
      ...state,
      mirrorSteps: nextMirrors,
      solved: allAligned,
    },
    rotated: true,
    newlySolved: allAligned,
  };
}

export function stepPuzzleSequenceNode(
  puzzle: IslandPuzzleSpec,
  state: IslandPuzzleRuntimeState,
  nodeIndex: number
): { nextState: IslandPuzzleRuntimeState; litNow: boolean; resetOrder: boolean; newlySolved: boolean } {
  if (state.solved || puzzle.kind !== 'sequence-stones') {
    return { nextState: state, litNow: false, resetOrder: false, newlySolved: false };
  }
  if (nodeIndex < 0 || nodeIndex >= puzzle.nodes.length) {
    return { nextState: state, litNow: false, resetOrder: false, newlySolved: false };
  }
  if (nodeIndex < state.litCount) {
    return { nextState: state, litNow: false, resetOrder: false, newlySolved: false };
  }
  if (nodeIndex === state.litCount) {
    const nextLit = state.litCount + 1;
    const newlySolved = nextLit >= puzzle.nodes.length;
    return {
      nextState: {
        ...state,
        litCount: nextLit,
        solved: newlySolved,
      },
      litNow: true,
      resetOrder: false,
      newlySolved,
    };
  }
  // Out of order: fail-forward soft reset back to 0 (or 1 if player hit node 0)
  return {
    nextState: {
      ...state,
      litCount: 0,
    },
    litNow: false,
    resetOrder: state.litCount > 0,
    newlySolved: false,
  };
}

export function pushPuzzleCubeStep(
  puzzle: IslandPuzzleSpec,
  state: IslandPuzzleRuntimeState,
  catLocalDx: number,
  catLocalDz: number,
  dtSec: number
): { nextState: IslandPuzzleRuntimeState; pushed: boolean; newlySolved: boolean } {
  if (state.solved || puzzle.kind !== 'push-block') {
    return { nextState: state, pushed: false, newlySolved: false };
  }
  const targetDx = puzzle.pushTargetDx ?? puzzle.centerDx;
  const targetDz = puzzle.pushTargetDz ?? puzzle.centerDz;
  const startDx = puzzle.pushStartDx ?? state.blockDx;
  const startDz = puzzle.pushStartDz ?? state.blockDz;

  const dx = state.blockDx - catLocalDx;
  const dz = state.blockDz - catLocalDz;
  const dist = Math.hypot(dx, dz);
  if (dist > 1.55 || dist < 0.05) {
    return { nextState: state, pushed: false, newlySolved: false };
  }

  // Push along player-to-block vector, softly projected onto the track segment when close
  const pushSpeed = 3.2;
  const nx = dx / dist;
  const nz = dz / dist;
  let nextDx = state.blockDx + nx * pushSpeed * Math.min(0.05, Math.max(0.008, dtSec));
  let nextDz = state.blockDz + nz * pushSpeed * Math.min(0.05, Math.max(0.008, dtSec));

  const minX = Math.min(startDx, targetDx) - 2.4;
  const maxX = Math.max(startDx, targetDx) + 2.4;
  const minZ = Math.min(startDz, targetDz) - 2.4;
  const maxZ = Math.max(startDz, targetDz) + 2.4;
  nextDx = Math.max(minX, Math.min(maxX, nextDx));
  nextDz = Math.max(minZ, Math.min(maxZ, nextDz));

  const distToTarget = Math.hypot(nextDx - targetDx, nextDz - targetDz);
  if (distToTarget <= 1.08) {
    return {
      nextState: {
        ...state,
        blockDx: targetDx,
        blockDz: targetDz,
        solved: true,
      },
      pushed: true,
      newlySolved: true,
    };
  }

  return {
    nextState: {
      ...state,
      blockDx: Number(nextDx.toFixed(3)),
      blockDz: Number(nextDz.toFixed(3)),
    },
    pushed: true,
    newlySolved: false,
  };
}

/**
 * Evaluates deterministic periodic trap phases (`idle -> telegraph -> active -> cooldown`)
 * and exact world-space hazard position. Honors reducedMotion by freezing in `'idle'`.
 */
export function evaluateIslandTrapState(
  trap: IslandTrapSpec,
  elapsedSec: number,
  reducedMotion = false
): IslandTrapRuntimeState {
  const island = getArchipelagoIslandSpec(trap.islandId);
  const baseX = island.center.x + trap.dx;
  const baseZ = island.center.z + trap.dz;
  const baseY = getArchipelagoIslandTerrainHeight(trap.islandId, baseX, baseZ);

  if (reducedMotion) {
    return {
      trapId: trap.id,
      kind: trap.kind,
      phase: 'idle',
      cycleNorm: 0,
      telegraphIntensity: 0,
      activeIntensity: 0,
      worldX: baseX,
      worldY: baseY,
      worldZ: baseZ,
      swingAngleRad: 0,
      hitRadius: trap.radius,
    };
  }

  const period = Math.max(1.8, trap.periodSec);
  const cycleNorm = (((elapsedSec + trap.phaseOffsetSec) % period) + period) % period / period;

  // Phase schedule: 0.00..0.44 idle | 0.44..0.68 telegraph | 0.68..0.88 active | 0.88..1.00 cooldown
  let phase: IslandTrapPhase = 'idle';
  let telegraphIntensity = 0;
  let activeIntensity = 0;
  if (cycleNorm < 0.44) {
    phase = 'idle';
  } else if (cycleNorm < 0.68) {
    phase = 'telegraph';
    telegraphIntensity = (cycleNorm - 0.44) / 0.24;
  } else if (cycleNorm < 0.88) {
    phase = 'active';
    const aNorm = (cycleNorm - 0.68) / 0.20;
    activeIntensity = Math.sin(aNorm * Math.PI);
  } else {
    phase = 'cooldown';
  }

  let worldX = baseX;
  let worldZ = baseZ;
  let worldY = baseY;
  let swingAngleRad = 0;

  if (trap.kind === 'pendulum-log') {
    const wave = Math.sin(cycleNorm * Math.PI * 2);
    swingAngleRad = wave * 0.92;
    // Active danger when log sweeps lowest center arc (|swingAngleRad| < 0.42)
    const centerProximity = Math.max(0, 1 - Math.abs(swingAngleRad) / 0.46);
    if (Math.abs(swingAngleRad) < 0.34) {
      phase = 'active';
      activeIntensity = centerProximity;
      telegraphIntensity = 0;
    } else if (Math.abs(swingAngleRad) < 0.66) {
      phase = 'telegraph';
      telegraphIntensity = 0.7;
      activeIntensity = 0;
    } else {
      phase = 'idle';
      telegraphIntensity = 0;
      activeIntensity = 0;
    }
    worldX = baseX + Math.sin(swingAngleRad) * 2.55;
    worldY = baseY + 2.85 - Math.cos(swingAngleRad) * 2.45;
  } else if (trap.kind === 'rolling-boulder') {
    const endX = island.center.x + (trap.endDx ?? trap.dx);
    const endZ = island.center.z + (trap.endDz ?? trap.dz + 10);
    if (phase === 'active') {
      const rollT = (cycleNorm - 0.68) / 0.20;
      worldX = baseX + (endX - baseX) * rollT;
      worldZ = baseZ + (endZ - baseZ) * rollT;
      worldY = getArchipelagoIslandTerrainHeight(trap.islandId, worldX, worldZ) + 0.75;
    } else {
      worldY = baseY + 0.75;
    }
  }

  return {
    trapId: trap.id,
    kind: trap.kind,
    phase,
    cycleNorm,
    telegraphIntensity,
    activeIntensity,
    worldX,
    worldY,
    worldZ,
    swingAngleRad,
    hitRadius: trap.radius,
  };
}

export function computeTrapKnockback(
  trap: IslandTrapSpec,
  state: IslandTrapRuntimeState,
  catPos: Vec3Town,
  nowMs: number,
  lastHitAtMs: number
): { hit: boolean; impulseX: number; impulseZ: number } {
  if (state.phase !== 'active' || nowMs - lastHitAtMs < 1400) {
    return { hit: false, impulseX: 0, impulseZ: 0 };
  }
  const dx = catPos.x - state.worldX;
  const dz = catPos.z - state.worldZ;
  const dist = Math.hypot(dx, dz);
  const dy = Math.abs(catPos.y - state.worldY);
  if (dist > state.hitRadius || dy > 2.15) {
    return { hit: false, impulseX: 0, impulseZ: 0 };
  }
  const nx = dist > 0.05 ? dx / dist : 0.707;
  const nz = dist > 0.05 ? dz / dist : -0.707;
  return {
    hit: true,
    impulseX: nx * trap.knockbackStrength,
    impulseZ: nz * trap.knockbackStrength,
  };
}

export function completeIslandPuzzleInProgress(
  prev: UserProgress,
  puzzleId: string,
  todayIso = getTodayIso()
): {
  nextProgress: UserProgress;
  newlySolved: boolean;
  awardedXp: number;
  awardedCoins: number;
} {
  const puzzle = ISLAND_PUZZLE_SPECS.find((p) => p.id === puzzleId);
  if (!puzzle) {
    return { nextProgress: prev, newlySolved: false, awardedXp: 0, awardedCoins: 0 };
  }
  const solved = prev.meowlandProgress?.solvedIslandPuzzleIds ?? [];
  if (solved.includes(puzzleId)) {
    return { nextProgress: prev, newlySolved: false, awardedXp: 0, awardedCoins: 0 };
  }

  let next = updateMeowlandProgressInProgress(prev, (cur) => ({
    ...cur,
    solvedIslandPuzzleIds: Array.from(new Set([...(cur.solvedIslandPuzzleIds ?? []), puzzleId])),
  }));

  const awarded = awardActivityProgress(next, {
    xpReward: puzzle.rewardXp,
    coinReward: puzzle.rewardCoins,
    category: 'fluency',
    incrementTownActivity: true,
    todayIso,
  });

  next = {
    ...awarded.nextProgress,
    unlockedBadgeIds: evaluateUnlockedBadges(awarded.nextProgress),
  };

  return {
    nextProgress: next,
    newlySolved: true,
    awardedXp: awarded.awardedXp,
    awardedCoins: awarded.awardedCoins,
  };
}
