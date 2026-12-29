import {
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  type BoxCollider,
  type CylinderCollider,
} from './catPhysicsEngine.ts';
import type { ArchipelagoIslandId } from './meowlandArchipelagoEngine.ts';

export type LostCompassStepId = 'follow' | 'push' | 'open';

export type LostCompassPhase =
  | 'IDLE'
  | 'FOLLOW_ACTIVE'
  | 'PUSH_ACTIVE'
  | 'OPEN_ACTIVE'
  | 'REWARD_REVEAL'
  | 'COMPLETED';

export type LostCompassStageEvent =
  | { type: 'enter-follow' }
  | { type: 'light-stone'; stoneIndex: number }
  | { type: 'off-path' }
  | { type: 'activate-push' }
  | { type: 'activate-open' }
  | { type: 'finish-reveal' };

export interface LostCompassQuestState {
  started: boolean;
  phase: LostCompassPhase;
  litStoneCount: number;
  completedSteps: LostCompassStepId[];
  comprehensionPassed: boolean;
  rewardClaimed: boolean;
  completedAtIso?: string;
}

export interface LostCompassStepSpec {
  id: LostCompassStepId;
  verb: string;
  label: string;
  cefr: 'A2' | 'B1';
  instruction: string;
  audioPhrase: string;
  /** Offset relative to Compass Atoll center (`dx`, `dz`) */
  dx: number;
  dz: number;
  interactRadius: number;
  comprehension: {
    prompt: string;
    options: [string, string, string];
    correctAnswer: string;
    tip: string;
  };
}

export interface LostCompassTrailStoneOffset {
  dx: number;
  dz: number;
  onBridge: boolean;
}

export const LOST_COMPASS_CLAIM_ID = 'lost-compass-compass-atoll';
export const LOST_COMPASS_REWARD_COINS = 60;
export const LOST_COMPASS_REWARD_XP = 45;

/**
 * Sequential stepping stones leading from the Compass Pedestal across the wooden
 * rope bridge right up to the ancient stone temple threshold (island-relative).
 */
export const LOST_COMPASS_FOLLOW_TRAIL_OFFSETS: readonly LostCompassTrailStoneOffset[] = [
  { dx: -0.2, dz: -19.2, onBridge: false },
  { dx: -0.35, dz: -17.6, onBridge: false },
  { dx: -0.4, dz: -15.3, onBridge: true },
  { dx: -0.4, dz: -13.5, onBridge: true },
  { dx: -0.4, dz: -11.7, onBridge: true },
  { dx: -0.4, dz: -9.2, onBridge: false },
  { dx: -0.4, dz: -7.8, onBridge: false },
];

export const LOST_COMPASS_TRIGGER_RADII = {
  pedestalStart: 4.4,
  stoneStep: 1.85,
  trailPathTolerance: 2.05,
  pressurePlate: 1.75,
  chestOpen: 2.2,
} as const;

/**
 * Single source of truth for Compass Atoll's Lost Compass setpiece layout
 * (offsets relative to island center `(-25, 246)`, radius `68m`).
 * Both Three.js geometry (`compassAtollSetpiece.ts`) and physics colliders
 * (`getArchipelagoIslandPhysicsLayout`) read directly from this spec.
 */
export const COMPASS_ATOLL_SETPIECE = {
  islandId: 'compass-atoll' as const,
  pedestal: { dx: 0.0, dz: -21.0, radius: 0.62, height: 1.12 },
  bridge: { dx: -0.4, dz: -13.5, width: 3.1, length: 7.4, deckY: 4.15 },
  waterfallCliff: { dx: -8.6, dz: -13.5, radius: 2.8, height: 5.8 },
  hutLeft: { dx: -9.4, dz: -20.5, halfX: 1.75, halfZ: 1.5, height: 3.2, yaw: 1.25 },
  hutRight: { dx: 8.2, dz: -18.8, halfX: 1.65, halfZ: 1.45, height: 3.1, yaw: -1.35 },
  templeWall: {
    dx: -0.4,
    dz: -5.8,
    openingHalfWidth: 1.65,
    pillarHalfX: 1.2,
    pillarHalfZ: 0.85,
    height: 4.4,
  },
  pressurePlate: { dx: 2.7, dz: -7.2, radius: 0.95 },
  courtyardWingLeft: { dx: -3.8, dz: -3.2, halfX: 0.52, halfZ: 2.0, height: 1.9 },
  courtyardWingRight: { dx: 3.0, dz: -3.2, halfX: 0.52, halfZ: 2.0, height: 1.9 },
  chest: { dx: -0.4, dz: -2.6, halfX: 0.78, halfZ: 0.54, height: 0.84 },
};

/**
 * Shared height helper ensuring the waterfall bridge visual deck and physics
 * collider `topSurfaceY` always stay flush with the north/south canyon banks.
 */
export function computeCompassAtollBridgeDeckY(
  islandCenter: { x: number; z: number },
  terrainFn: (x: number, z: number) => number
): { bankBaseY: number; deckY: number; streamY: number } {
  const sp = COMPASS_ATOLL_SETPIECE.bridge;
  const brX = islandCenter.x + sp.dx;
  const brZ = islandCenter.z + sp.dz;
  const halfLen = sp.length * 0.5;
  const northY = terrainFn(brX, brZ - halfLen);
  const southY = terrainFn(brX, brZ + halfLen);
  const centerY = terrainFn(brX, brZ);
  const bankBaseY = Math.max(northY, southY, centerY, sp.deckY - 0.24);
  const deckY = bankBaseY + 0.24;
  const streamY = Math.min(centerY, bankBaseY - 0.85);
  return { bankBaseY, deckY, streamY };
}

export const LOST_COMPASS_STEPS: readonly LostCompassStepSpec[] = [
  {
    id: 'follow',
    verb: 'FOLLOW',
    label: 'Follow the trail',
    cefr: 'A2',
    instruction: 'FOLLOW the mossy stepping stones from the compass stump across the wooden bridge.',
    audioPhrase: 'Follow the stones.',
    dx: 0.0,
    dz: -21.0,
    interactRadius: 3.2,
    comprehension: {
      prompt: 'Which path do you take to reach the bridge?',
      options: [
        'Follow the mossy stepping stones straight ahead.',
        'Swim far out into the deep ocean behind the pier.',
        'Climb up the cliff walls above the waterfall.',
      ],
      correctAnswer: 'Follow the mossy stepping stones straight ahead.',
      tip: '"Follow" means moving along a path, guide, or clue in the same direction.',
    },
  },
  {
    id: 'push',
    verb: 'PUSH',
    label: 'Push the plate',
    cefr: 'B1',
    instruction: 'PUSH the glowing stone plate beside the temple arch to slide open the ruin gate.',
    audioPhrase: 'Push the glowing stone plate beside the temple arch.',
    dx: 2.7,
    dz: -7.2,
    interactRadius: 3.0,
    comprehension: {
      prompt: 'What happens when you push the stone plate next to the arch?',
      options: [
        'The ancient temple gate slides open.',
        'The rope bridge collapses into the river.',
        'The boat returns immediately to the mainland.',
      ],
      correctAnswer: 'The ancient temple gate slides open.',
      tip: '"Push" applies force forward or downward to move or activate a mechanism.',
    },
  },
  {
    id: 'open',
    verb: 'OPEN',
    label: 'Open the chest',
    cefr: 'B1',
    instruction: 'OPEN the brass-trimmed chest inside the sanctuary courtyard to claim the Golden Fish.',
    audioPhrase: 'Open the brass chest inside the sanctuary courtyard.',
    dx: -0.4,
    dz: -2.6,
    interactRadius: 3.1,
    comprehension: {
      prompt: 'Where is the hidden treasure chest located?',
      options: [
        'Inside the stone courtyard behind the open arch.',
        'On the top of the lighthouse tower roof.',
        'Floating out inside a pirate whirlpool.',
      ],
      correctAnswer: 'Inside the stone courtyard behind the open arch.',
      tip: '"Open" lifts a lid or unlocks a container so you can see what is inside.',
    },
  },
];

export const ARCHIPELAGO_STORY_HOOKS: ReadonlyArray<{
  islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  chapterTitle: string;
  cefr: string;
  focus: string;
  verbs: string[];
}> = [
  {
    islandId: 'lantern-cove',
    chapterTitle: 'Harbor Signal',
    cefr: 'A1–A2',
    focus: 'Spatial prepositions & harbor directions',
    verbs: ['WALK', 'LOOK', 'WAVE'],
  },
  {
    islandId: 'compass-atoll',
    chapterTitle: 'The Lost Compass',
    cefr: 'B1',
    focus: 'Action sequences & trail mechanisms',
    verbs: ['FOLLOW', 'PUSH', 'OPEN'],
  },
  {
    islandId: 'mist-observatory',
    chapterTitle: 'Echoes Above the Clouds',
    cefr: 'B2',
    focus: 'Listening clues & alpine deductions',
    verbs: ['LISTEN', 'CLIMB', 'ALIGN'],
  },
  {
    islandId: 'aurora-citadel',
    chapterTitle: 'The Prism Vault',
    cefr: 'C1–C2',
    focus: 'Complex clauses & crystal investigation',
    verbs: ['DEDUCE', 'COMPARE', 'UNLOCK'],
  },
];

const PHASE_ORDER: Record<LostCompassPhase, number> = {
  IDLE: 0,
  FOLLOW_ACTIVE: 1,
  PUSH_ACTIVE: 2,
  OPEN_ACTIVE: 3,
  REWARD_REVEAL: 4,
  COMPLETED: 5,
};

export function deriveLostCompassPhase(input: {
  started?: boolean;
  phase?: LostCompassPhase;
  completedSteps: readonly LostCompassStepId[];
  comprehensionPassed?: boolean;
  rewardClaimed?: boolean;
}): LostCompassPhase {
  const hasFollow = input.completedSteps.includes('follow');
  const hasPush = input.completedSteps.includes('push');
  const hasOpen = input.completedSteps.includes('open');
  if (input.rewardClaimed) return 'COMPLETED';
  if (hasOpen || input.comprehensionPassed) {
    return input.phase === 'COMPLETED' ? 'COMPLETED' : 'REWARD_REVEAL';
  }
  if (hasPush) return 'OPEN_ACTIVE';
  if (hasFollow) return 'PUSH_ACTIVE';
  if (input.phase === 'FOLLOW_ACTIVE' || input.started) return 'FOLLOW_ACTIVE';
  return 'IDLE';
}

export function createInitialLostCompassState(): LostCompassQuestState {
  return {
    started: false,
    phase: 'IDLE',
    litStoneCount: 0,
    completedSteps: [],
    comprehensionPassed: false,
    rewardClaimed: false,
  };
}

export function sanitizeLostCompassState(raw: unknown): LostCompassQuestState {
  if (!raw || typeof raw !== 'object') return createInitialLostCompassState();
  const obj = raw as Partial<LostCompassQuestState>;
  const valid = new Set<LostCompassStepId>(['follow', 'push', 'open']);
  const completedSteps = Array.isArray(obj.completedSteps)
    ? Array.from(
        new Set(
          obj.completedSteps.filter((s): s is LostCompassStepId =>
            valid.has(s as LostCompassStepId)
          )
        )
      )
    : [];
  const validPhases = new Set<LostCompassPhase>([
    'IDLE',
    'FOLLOW_ACTIVE',
    'PUSH_ACTIVE',
    'OPEN_ACTIVE',
    'REWARD_REVEAL',
    'COMPLETED',
  ]);
  const explicitPhase =
    typeof obj.phase === 'string' && validPhases.has(obj.phase as LostCompassPhase)
      ? (obj.phase as LostCompassPhase)
      : undefined;
  const started = Boolean(obj.started) || completedSteps.length > 0 || explicitPhase === 'FOLLOW_ACTIVE';
  const rewardClaimed = Boolean(obj.rewardClaimed) || explicitPhase === 'COMPLETED';
  const comprehensionPassed =
    Boolean(obj.comprehensionPassed) || completedSteps.includes('open') || rewardClaimed;
  const phase = deriveLostCompassPhase({
    started,
    phase: explicitPhase,
    completedSteps,
    comprehensionPassed,
    rewardClaimed,
  });
  const totalStones = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length;
  const rawLit =
    typeof obj.litStoneCount === 'number' && Number.isFinite(obj.litStoneCount)
      ? Math.max(0, Math.min(totalStones, Math.floor(obj.litStoneCount)))
      : 0;
  const litStoneCount = completedSteps.includes('follow') ? totalStones : rawLit;

  return {
    started,
    phase,
    litStoneCount,
    completedSteps,
    comprehensionPassed,
    rewardClaimed,
    completedAtIso: typeof obj.completedAtIso === 'string' ? obj.completedAtIso : undefined,
  };
}

export function getNextLostCompassStep(state: LostCompassQuestState): LostCompassStepSpec | null {
  for (const step of LOST_COMPASS_STEPS) {
    if (!state.completedSteps.includes(step.id)) return step;
  }
  return null;
}

/**
 * Transitions IDLE -> FOLLOW_ACTIVE when approaching the compass stump.
 * Idempotent: returns unchanged state if already started or completed.
 */
export function startLostCompassFollow(state: LostCompassQuestState): {
  changed: boolean;
  nextState: LostCompassQuestState;
} {
  if (state.phase !== 'IDLE') {
    return { changed: false, nextState: state };
  }
  return {
    changed: true,
    nextState: {
      ...state,
      started: true,
      phase: 'FOLLOW_ACTIVE',
    },
  };
}

/**
 * Lights stepping stones sequentially along the Compass Atoll trail during FOLLOW_ACTIVE.
 * Allows advancing to stoneIndex === litStoneCount (or litStoneCount + 1 so fast walking
 * across adjacent planks never stalls), completing FOLLOW -> PUSH_ACTIVE on the final stone.
 */
export function stepLostCompassFollowStone(
  state: LostCompassQuestState,
  stoneIndex: number
): {
  litNow: boolean;
  followCompleted: boolean;
  nextState: LostCompassQuestState;
} {
  if (state.phase !== 'FOLLOW_ACTIVE' || state.completedSteps.includes('follow')) {
    return { litNow: false, followCompleted: false, nextState: state };
  }
  const totalStones = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length;
  if (stoneIndex < state.litStoneCount || stoneIndex > Math.min(totalStones - 1, state.litStoneCount + 1)) {
    return { litNow: false, followCompleted: false, nextState: state };
  }
  const nextLit = Math.min(totalStones, stoneIndex + 1);
  if (nextLit <= state.litStoneCount) {
    return { litNow: false, followCompleted: false, nextState: state };
  }
  const followCompleted = nextLit >= totalStones;
  const completedSteps = followCompleted
    ? Array.from(new Set<LostCompassStepId>([...state.completedSteps, 'follow']))
    : state.completedSteps;

  return {
    litNow: true,
    followCompleted,
    nextState: {
      ...state,
      started: true,
      litStoneCount: nextLit,
      completedSteps,
      phase: followCompleted ? 'PUSH_ACTIVE' : 'FOLLOW_ACTIVE',
    },
  };
}

/**
 * Activates the glowing temple pressure plate during PUSH_ACTIVE -> OPEN_ACTIVE.
 */
export function triggerLostCompassPushPlate(state: LostCompassQuestState): {
  activated: boolean;
  nextState: LostCompassQuestState;
} {
  if (state.phase !== 'PUSH_ACTIVE' || state.completedSteps.includes('push')) {
    return { activated: false, nextState: state };
  }
  const completedSteps = Array.from(new Set<LostCompassStepId>([...state.completedSteps, 'push']));
  return {
    activated: true,
    nextState: {
      ...state,
      started: true,
      litStoneCount: LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length,
      completedSteps,
      phase: 'OPEN_ACTIVE',
    },
  };
}

/**
 * Opens the brass sanctuary chest during OPEN_ACTIVE -> REWARD_REVEAL.
 */
export function triggerLostCompassChestOpen(
  state: LostCompassQuestState,
  nowIso = new Date().toISOString()
): {
  opened: boolean;
  nextState: LostCompassQuestState;
} {
  if (state.phase !== 'OPEN_ACTIVE' || state.completedSteps.includes('open')) {
    return { opened: false, nextState: state };
  }
  const completedSteps = Array.from(new Set<LostCompassStepId>([...state.completedSteps, 'open']));
  return {
    opened: true,
    nextState: {
      ...state,
      started: true,
      litStoneCount: LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length,
      completedSteps,
      comprehensionPassed: true,
      phase: 'REWARD_REVEAL',
      completedAtIso: state.completedAtIso ?? nowIso,
    },
  };
}

/**
 * Settles REWARD_REVEAL -> COMPLETED cleanly and idempotently marks rewardClaimed.
 */
export function finishLostCompassRewardReveal(
  state: LostCompassQuestState,
  nowIso = new Date().toISOString()
): {
  newlyCompleted: boolean;
  nextState: LostCompassQuestState;
} {
  if (state.phase === 'COMPLETED' && state.rewardClaimed) {
    return { newlyCompleted: false, nextState: state };
  }
  if (state.phase !== 'REWARD_REVEAL' && !state.completedSteps.includes('open')) {
    return { newlyCompleted: false, nextState: state };
  }
  const completedSteps = Array.from(
    new Set<LostCompassStepId>([...state.completedSteps, 'follow', 'push', 'open'])
  );
  return {
    newlyCompleted: !state.rewardClaimed,
    nextState: {
      ...state,
      started: true,
      litStoneCount: LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length,
      completedSteps,
      comprehensionPassed: true,
      rewardClaimed: true,
      phase: 'COMPLETED',
      completedAtIso: state.completedAtIso ?? nowIso,
    },
  };
}

/**
 * Returns true if an island-relative `(dx, dz)` coordinate lies near the mossy
 * follow trail corridor from compass stump across the wooden bridge.
 */
export function isPointNearLostCompassTrail(
  dx: number,
  dz: number,
  tolerance = LOST_COMPASS_TRIGGER_RADII.trailPathTolerance
): boolean {
  const pts = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS;
  // Include segment starting right at the compass pedestal
  let prevX = COMPASS_ATOLL_SETPIECE.pedestal.dx;
  let prevZ = COMPASS_ATOLL_SETPIECE.pedestal.dz;
  const tolSq = tolerance * tolerance;

  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const segDx = p.dx - prevX;
    const segDz = p.dz - prevZ;
    const lenSq = segDx * segDx + segDz * segDz;
    let t = 0;
    if (lenSq > 1e-6) {
      t = Math.max(0, Math.min(1, ((dx - prevX) * segDx + (dz - prevZ) * segDz) / lenSq));
    }
    const projX = prevX + segDx * t;
    const projZ = prevZ + segDz * t;
    const distSq = (dx - projX) * (dx - projX) + (dz - projZ) * (dz - projZ);
    if (distSq <= tolSq) return true;
    prevX = p.dx;
    prevZ = p.dz;
  }
  return false;
}

/**
 * Resolve the next spatial quest action from the real on-foot position. Stage
 * callers must gate this on the active Compass island, grounded/not jailed,
 * unlocked input and no voyage. A targeted E/tap is never a remote activation.
 * Quest mutations and rewards remain in the existing state transition layer.
 */
export function resolveLostCompassSpatialEvent(
  state: LostCompassQuestState,
  pos: { x: number; y: number; z: number },
  center: { x: number; z: number },
  terrainHeightAt: (x: number, z: number) => number,
  requestedStep?: LostCompassStepId
): LostCompassStageEvent | null {
  if (![pos.x, pos.y, pos.z].every(Number.isFinite)) return null;
  const near = (offset: { dx: number; dz: number }, radius: number, onBridge = false) => {
    const x = center.x + offset.dx, z = center.z + offset.dz;
    if (Math.hypot(pos.x - x, pos.z - z) > radius) return false;
    const supportY = onBridge
      ? computeCompassAtollBridgeDeckY(center, terrainHeightAt).deckY
      : terrainHeightAt(x, z);
    return Number.isFinite(supportY) && Math.abs(pos.y - supportY) <= 1.65;
  };
  if (state.phase === 'IDLE' && (!requestedStep || requestedStep === 'follow')
    && near(COMPASS_ATOLL_SETPIECE.pedestal, LOST_COMPASS_TRIGGER_RADII.pedestalStart)) {
    return { type: 'enter-follow' };
  }
  if (state.phase === 'FOLLOW_ACTIVE' && !requestedStep) {
    const next = state.litStoneCount;
    // Never advance farther than the transition engine permits, even with a fast frame.
    for (let index = next; index <= Math.min(next + 1, LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length - 1); index++) {
      const stone = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS[index];
      if (stone && near(stone, LOST_COMPASS_TRIGGER_RADII.stoneStep, stone.onBridge)) return { type: 'light-stone', stoneIndex: index };
    }
  }
  if (state.phase === 'PUSH_ACTIVE' && (!requestedStep || requestedStep === 'push')
    && near(COMPASS_ATOLL_SETPIECE.pressurePlate, LOST_COMPASS_TRIGGER_RADII.pressurePlate)) {
    return { type: 'activate-push' };
  }
  if (state.phase === 'OPEN_ACTIVE' && (!requestedStep || requestedStep === 'open')
    && near(COMPASS_ATOLL_SETPIECE.chest, LOST_COMPASS_TRIGGER_RADII.chestOpen)) {
    return { type: 'activate-open' };
  }
  return null;
}

export function advanceLostCompassStep(
  state: LostCompassQuestState,
  stepId: LostCompassStepId,
  selectedAnswer: string,
  nowIso = new Date().toISOString()
): { ok: boolean; nextState: LostCompassQuestState; allDone: boolean; tip: string } {
  const spec = LOST_COMPASS_STEPS.find((s) => s.id === stepId);
  if (!spec) {
    return { ok: false, nextState: state, allDone: false, tip: 'Unknown quest step.' };
  }
  // Enforce sequence order (FOLLOW -> PUSH -> OPEN)
  const expected = getNextLostCompassStep(state);
  if (expected && expected.id !== stepId && !state.completedSteps.includes(stepId)) {
    return {
      ok: false,
      nextState: state,
      allDone: false,
      tip: `Complete ${expected.verb} first.`,
    };
  }
  if (selectedAnswer !== spec.comprehension.correctAnswer) {
    return {
      ok: false,
      nextState: {
        ...state,
        started: true,
        phase: state.phase === 'IDLE' ? 'FOLLOW_ACTIVE' : state.phase,
      },
      allDone: false,
      tip: spec.comprehension.tip,
    };
  }
  const completedSteps = Array.from(new Set([...state.completedSteps, stepId]));
  const allDone = completedSteps.length === LOST_COMPASS_STEPS.length;
  const litStoneCount = completedSteps.includes('follow')
    ? LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length
    : state.litStoneCount;
  const phase = deriveLostCompassPhase({
    started: true,
    phase: allDone ? 'REWARD_REVEAL' : state.phase,
    completedSteps,
    comprehensionPassed: allDone ? true : state.comprehensionPassed,
    rewardClaimed: state.rewardClaimed,
  });

  return {
    ok: true,
    allDone,
    tip: spec.comprehension.tip,
    nextState: {
      started: true,
      phase,
      litStoneCount,
      completedSteps,
      comprehensionPassed: allDone ? true : state.comprehensionPassed,
      rewardClaimed: state.rewardClaimed,
      completedAtIso: allDone ? state.completedAtIso ?? nowIso : state.completedAtIso,
    },
  };
}

export function mergeLostCompassStates(
  a?: LostCompassQuestState | null,
  b?: LostCompassQuestState | null
): LostCompassQuestState {
  const sa = sanitizeLostCompassState(a);
  const sb = sanitizeLostCompassState(b);
  const completedSteps = Array.from(new Set([...sa.completedSteps, ...sb.completedSteps]));
  const started = sa.started || sb.started || completedSteps.length > 0;
  const comprehensionPassed = sa.comprehensionPassed || sb.comprehensionPassed;
  const rewardClaimed = sa.rewardClaimed || sb.rewardClaimed;
  const litStoneCount = completedSteps.includes('follow')
    ? LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length
    : Math.max(sa.litStoneCount, sb.litStoneCount);
  const higherExplicitPhase =
    PHASE_ORDER[sa.phase] >= PHASE_ORDER[sb.phase] ? sa.phase : sb.phase;

  return {
    started,
    phase: deriveLostCompassPhase({
      started,
      phase: higherExplicitPhase,
      completedSteps,
      comprehensionPassed,
      rewardClaimed,
    }),
    litStoneCount,
    completedSteps,
    comprehensionPassed,
    rewardClaimed,
    completedAtIso: sa.completedAtIso ?? sb.completedAtIso,
  };
}

/**
 * Generates anchored colliders for the Compass Atoll Lost Compass setpiece
 * so visuals and physics match identically.
 */
export function buildCompassAtollSetpieceColliders(
  islandCenter: { x: number; z: number },
  terrainFn: (x: number, z: number) => number,
  options: { gateOpen?: boolean } = {}
): { boxes: BoxCollider[]; cylinders: CylinderCollider[] } {
  const boxes: BoxCollider[] = [];
  const cylinders: CylinderCollider[] = [];
  const sp = COMPASS_ATOLL_SETPIECE;

  // 1. Compass stump pedestal
  cylinders.push(
    createAnchoredCylinderEntity({
      id: 'lc-compass-pedestal',
      label: 'Compass Pedestal',
      x: islandCenter.x + sp.pedestal.dx,
      z: islandCenter.z + sp.pedestal.dz,
      radius: sp.pedestal.radius,
      height: sp.pedestal.height,
      sinkOffset: 0.14,
      minYPad: 0.45,
      kind: 'prop',
      terrainHeightAt: terrainFn,
    }).collider
  );

  // 2. Walkable wooden rope bridge deck spanning across the carved waterfall gorge
  const { bankBaseY } = computeCompassAtollBridgeDeckY(islandCenter, terrainFn);
  boxes.push(
    createAnchoredBoxEntity({
      id: 'lc-waterfall-bridge',
      label: 'Waterfall Rope Bridge',
      x: islandCenter.x + sp.bridge.dx,
      z: islandCenter.z + sp.bridge.dz,
      halfX: sp.bridge.width * 0.5,
      halfZ: sp.bridge.length * 0.5,
      height: 0.24,
      baseY: bankBaseY,
      walkableTop: true,
      stepUpTolerance: 0.65,
      minYPad: 0.85,
      kind: 'pier',
      terrainHeightAt: terrainFn,
    }).collider
  );

  // 3. Waterfall cliff rock bank on west flank
  cylinders.push(
    createAnchoredCylinderEntity({
      id: 'lc-waterfall-cliff',
      label: 'Waterfall Cliff',
      x: islandCenter.x + sp.waterfallCliff.dx,
      z: islandCenter.z + sp.waterfallCliff.dz,
      radius: sp.waterfallCliff.radius,
      height: sp.waterfallCliff.height,
      sinkOffset: 0.25,
      minYPad: 0.6,
      kind: 'prop',
      terrainHeightAt: terrainFn,
    }).collider
  );

  // 4. Flanking thatched huts
  for (const [id, label, hut] of [
    ['lc-hut-left', 'Explorer Hut West', sp.hutLeft],
    ['lc-hut-right', 'Explorer Hut East', sp.hutRight],
  ] as const) {
    boxes.push(
      createAnchoredBoxEntity({
        id,
        label,
        x: islandCenter.x + hut.dx,
        z: islandCenter.z + hut.dz,
        halfX: hut.halfX,
        halfZ: hut.halfZ,
        height: hut.height,
        sinkOffset: 0.14,
        minYPad: 0.45,
        kind: 'wall',
        terrainHeightAt: terrainFn,
      }).collider
    );
  }

  // 5. Temple arch pillars (always solid) + sliding gate (removed when open!)
  const tw = sp.templeWall;
  const pillarOffsetX = tw.openingHalfWidth + tw.pillarHalfX;
  for (const [id, label, dir] of [
    ['lc-temple-pillar-w', 'Temple Arch Pillar West', -1],
    ['lc-temple-pillar-e', 'Temple Arch Pillar East', 1],
  ] as const) {
    boxes.push(
      createAnchoredBoxEntity({
        id,
        label,
        x: islandCenter.x + tw.dx + dir * pillarOffsetX,
        z: islandCenter.z + tw.dz,
        halfX: tw.pillarHalfX,
        halfZ: tw.pillarHalfZ,
        height: tw.height,
        sinkOffset: 0.16,
        minYPad: 0.5,
        kind: 'wall',
        terrainHeightAt: terrainFn,
      }).collider
    );
  }

  if (!options.gateOpen) {
    boxes.push(
      createAnchoredBoxEntity({
        id: 'lc-temple-gate-door',
        label: 'Temple Sliding Gate',
        x: islandCenter.x + tw.dx,
        z: islandCenter.z + tw.dz,
        halfX: tw.openingHalfWidth,
        halfZ: 0.28,
        height: 2.8,
        sinkOffset: 0.12,
        minYPad: 0.45,
        kind: 'wall',
        terrainHeightAt: terrainFn,
      }).collider
    );
  }

  // 6. Courtyard side walls
  for (const [id, label, wing] of [
    ['lc-courtyard-w', 'Courtyard Wall West', sp.courtyardWingLeft],
    ['lc-courtyard-e', 'Courtyard Wall East', sp.courtyardWingRight],
  ] as const) {
    boxes.push(
      createAnchoredBoxEntity({
        id,
        label,
        x: islandCenter.x + wing.dx,
        z: islandCenter.z + wing.dz,
        halfX: wing.halfX,
        halfZ: wing.halfZ,
        height: wing.height,
        sinkOffset: 0.12,
        minYPad: 0.45,
        kind: 'wall',
        terrainHeightAt: terrainFn,
      }).collider
    );
  }

  // 7. Brass-trimmed courtyard chest
  boxes.push(
    createAnchoredBoxEntity({
      id: 'lc-treasure-chest',
      label: 'Lost Compass Treasure Chest',
      x: islandCenter.x + sp.chest.dx,
      z: islandCenter.z + sp.chest.dz,
      halfX: sp.chest.halfX,
      halfZ: sp.chest.halfZ,
      height: sp.chest.height,
      sinkOffset: 0.1,
      minYPad: 0.4,
      kind: 'prop',
      terrainHeightAt: terrainFn,
    }).collider
  );

  return { boxes, cylinders };
}
