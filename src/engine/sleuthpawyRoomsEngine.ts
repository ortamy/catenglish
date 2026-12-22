import {
  type BoxCollider,
  type CylinderCollider,
  type WorldPhysicsLayout,
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
} from './catPhysicsEngine.ts';

export type SleuthpawyWingId = 'forge' | 'contrast' | 'vault';

export type SleuthpawyPracticeRoomId =
  | 'pr-unlock'
  | 'pr-rebuild'
  | 'pr-helpless'
  | 'pr-mislead'
  | 'pr-kindness'
  | 'pr-carefully'
  | 'pr-watch'
  | 'pr-bark'
  | 'pr-light'
  | 'pr-ambiguous'
  | 'pr-resilient'
  | 'pr-pragmatic';

export type SleuthpawyRoomId =
  | 'hub'
  | 'wd-unhappy'
  | 'wd-reread'
  | 'wd-misjudge'
  | 'wd-friendship'
  | 'wd-curiosity'
  | 'wd-unpredictable'
  | 'wd-brush'
  | 'wd-run'
  | 'cinema-pov'
  | 'wd-ostensibly'
  | 'wd-mitigate'
  | SleuthpawyPracticeRoomId;

export type SleuthpawyMechanicKind = 'morpheme' | 'contrast-ab' | 'cinema-pov';

export type BlockStickerId =
  | 'none'
  | 'flip'
  | 'loop'
  | 'off-target'
  | 'empty'
  | 'smile'
  | 'book'
  | 'brush-tool'
  | 'brush-sweep'
  | 'run-sprint'
  | 'run-shop'
  | 'friends'
  | 'spark-eye'
  | 'compass'
  | 'lock-open'
  | 'bridge'
  | 'jar'
  | 'scale'
  | 'star';

export type TargetIconId =
  | 'droop-bowl'
  | 'sparkle'
  | 'loop-arrow'
  | 'wing-foot'
  | 'loop-book'
  | 'crossed-book'
  | 'quill'
  | 'sound-wave'
  | 'comb-wave'
  | 'wheel'
  | 'bell-burst'
  | 'angry-brow'
  | 'eye-flash'
  | 'spotlight'
  | 'tracking-rail'
  | 'tilt-scale'
  | 'ruler'
  | 'megaphone'
  | 'bond-heart'
  | 'boat'
  | 'empty-box'
  | 'search-lens'
  | 'moon-dark'
  | 'stack-books'
  | 'fast-clock'
  | 'shuffle-wind'
  | 'calendar'
  | 'crack-wrench'
  | 'shop-store'
  | 'paint-brush'
  | 'stairs-up'
  | 'key-off'
  | 'mask-shell'
  | 'check-heart'
  | 'calendar-one'
  | 'cushion-soft'
  | 'door-stop';

export interface SleuthpawyRoomBlockSpec {
  id: string;
  text: string;
  kind: 'prefix' | 'root' | 'suffix';
  sticker: BlockStickerId;
  required: boolean;
  spokenHint: string;
  bounceHint: string;
  padPos: { x: number; z: number };
}

export interface SleuthpawyPhysicalTargetSpec {
  id: string;
  label: string; // Strictly 1–2 short words for clean 3D legibility
  icon: TargetIconId;
  isCorrect: boolean;
  spokenLabel: string;
  slotIndex: number;
  position: { x: number; z: number };
  style: 'door' | 'shelf' | 'stage-door' | 'cinema-seat';
}

export interface CinemaBeatSpec {
  id: 'see' | 'look' | 'watch';
  label: string;
  icon: TargetIconId;
  spokenCue: string;
  captionShort: string;
}

export interface SleuthpawyRoomSpec {
  id: SleuthpawyRoomId;
  wingId: SleuthpawyWingId;
  caseId: string | null; // null for bonus Cinema POV & Phase 3 practice rooms
  isBonusRoom: boolean;
  isPracticeRoom?: boolean;
  roomLabel: string;
  wordTitle: string;
  levelBadge: string;
  mechanic: SleuthpawyMechanicKind;
  theme: 'brick-hall' | 'library-nook' | 'contrast-studio' | 'cinema-room' | 'vault-chamber';
  accentHex: string;
  cluePropKind:
    | 'empty-bowl'
    | 'label-book'
    | 'brush-lever'
    | 'shop-lever'
    | 'scales'
    | 'bond-bridge'
    | 'mint-box'
    | 'weather-vane'
    | 'surface-mask'
    | 'felt-damper'
    | 'projector-screen';
  clueSentence: string;
  clueSpokenText: string;
  contrastLabels?: {
    aShort: string;
    bShort: string;
    aToast: string;
    bToast: string;
    aSpeak: string;
    bSpeak: string;
    blockId: string;
    stickerA: BlockStickerId;
    stickerB: BlockStickerId;
  };
  spillOrigin: { x: number; y: number; z: number };
  spawnPos: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  blocks: SleuthpawyRoomBlockSpec[];
  requiredBlockIds: string[];
  assembledWord: string;
  targets: SleuthpawyPhysicalTargetSpec[];
  nextRoomId: SleuthpawyRoomId | null;
  xpReward: number;
  cinemaBeats?: CinemaBeatSpec[];
  pillarCoords: { id: string; x: number; z: number; radius: number; height: number }[];
}

export interface SleuthpawyHubWingSpec {
  id: SleuthpawyWingId;
  title: string;
  subtitle: string;
  accentHex: string;
  canonicalCaseIds: string[];
  hasBonusCinema: boolean;
  entryRoomId: SleuthpawyRoomId | null; // null while Phase 2 wing rooms are pending
  archX: number;
  archZ: number;
  unlockedByDefault: true;
}

export interface SleuthpawyWingLanternProgress {
  wingId: SleuthpawyWingId;
  litCount: number;
  totalCount: number;
  bonusLit: boolean;
  hasBonus: boolean;
  lanternStates: boolean[];
}

export interface SoftFlowState {
  remainingSec: number;
  maxSec: number;
  combo: number;
  maxComboReached: number;
  paused: boolean;
  hintGlowActive: boolean;
  idleSec: number;
}

export interface BlockSpillSample {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  settled: boolean;
}

export interface MorphemeAssemblyOutcome {
  accepted: boolean;
  completedWord: boolean;
  feedbackText: string;
  isDecoy: boolean;
}

export const SLEUTHPAWY_CANONICAL_CASE_COUNT = 10;

export const SLEUTHPAWY_HUB_WINGS: SleuthpawyHubWingSpec[] = [
  {
    id: 'forge',
    title: 'Brick Forge',
    subtitle: 'Prefix & Suffix',
    accentHex: '#10B981',
    canonicalCaseIds: [
      'wd-unhappy',
      'wd-reread',
      'wd-misjudge',
      'wd-friendship',
      'wd-curiosity',
      'wd-unpredictable',
    ],
    hasBonusCinema: false,
    entryRoomId: 'wd-unhappy',
    archX: -3.2,
    archZ: -3.6,
    unlockedByDefault: true,
  },
  {
    id: 'contrast',
    title: 'Contrast Studio',
    subtitle: 'A/B + Cinema',
    accentHex: '#F59E0B',
    canonicalCaseIds: ['wd-brush', 'wd-run'],
    hasBonusCinema: true,
    entryRoomId: 'wd-brush',
    archX: 0,
    archZ: -4.2,
    unlockedByDefault: true,
  },
  {
    id: 'vault',
    title: 'Master Vault',
    subtitle: 'Context C1–C2',
    accentHex: '#7C3AED',
    canonicalCaseIds: ['wd-ostensibly', 'wd-mitigate'],
    hasBonusCinema: false,
    entryRoomId: 'wd-ostensibly',
    archX: 3.2,
    archZ: -3.6,
    unlockedByDefault: true,
  },
];

export const SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z = 0.85;
export const SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS = 1.35;

/**
 * Resolves the nearest unlocked Sleuthpawy Hub archway whose front doorway threshold
 * overlaps the cat's XZ position. Returns null when away from every doorway.
 */
export function resolveSleuthpawyHubDoorAtPosition(
  catX: number,
  catZ: number,
  radius = SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS
): SleuthpawyHubWingSpec | null {
  let best: SleuthpawyHubWingSpec | null = null;
  let bestDist = Infinity;
  for (const wing of SLEUTHPAWY_HUB_WINGS) {
    if (!wing.unlockedByDefault || !wing.entryRoomId) continue;
    const tx = wing.archX;
    const tz = wing.archZ + SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z;
    const dist = Math.hypot(catX - tx, catZ - tz);
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      best = wing;
    }
  }
  return best;
}

export const CINEMA_POV_BEATS: CinemaBeatSpec[] = [
  {
    id: 'see',
    label: 'See',
    icon: 'eye-flash',
    spokenCue: 'See: a bird flashes past your eyes by chance.',
    captionShort: 'Chance flash',
  },
  {
    id: 'look',
    label: 'Look',
    icon: 'spotlight',
    spokenCue: 'Look: aim your gaze right at the lantern.',
    captionShort: 'Aim gaze',
  },
  {
    id: 'watch',
    label: 'Watch',
    icon: 'tracking-rail',
    spokenCue: 'Watch: follow the moving ball across time.',
    captionShort: 'Track motion',
  },
];

export const SLEUTHPAWY_PHASE1_ROOMS: Record<
  Exclude<SleuthpawyRoomId, 'hub' | SleuthpawyPracticeRoomId>,
  SleuthpawyRoomSpec
> = {
  'wd-unhappy': {
    id: 'wd-unhappy',
    wingId: 'forge',
    caseId: 'wd-unhappy',
    isBonusRoom: false,
    roomLabel: 'Forge 1/6',
    wordTitle: 'unhappy',
    levelBadge: 'A2',
    mechanic: 'morpheme',
    theme: 'brick-hall',
    accentHex: '#10B981',
    cluePropKind: 'empty-bowl',
    clueSentence: 'The cat looks ___ beside its empty bowl.',
    clueSpokenText: 'The cat looks unhappy beside its empty bowl.',
    spillOrigin: { x: -3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'unhappy-un',
        text: 'un-',
        kind: 'prefix',
        sticker: 'flip',
        required: true,
        spokenHint: 'un — flips meaning opposite',
        bounceHint: '',
        padPos: { x: -2.35, z: 1.35 },
      },
      {
        id: 'unhappy-happy',
        text: 'happy',
        kind: 'root',
        sticker: 'smile',
        required: true,
        spokenHint: 'happy — glad and warm',
        bounceHint: '',
        padPos: { x: 0.75, z: 1.55 },
      },
      {
        id: 'unhappy-re',
        text: 're-',
        kind: 'prefix',
        sticker: 'loop',
        required: false,
        spokenHint: 're — means again',
        bounceHint: 're- means again — try the flip prefix!',
        padPos: { x: -0.95, z: 2.05 },
      },
      {
        id: 'unhappy-read',
        text: 'read',
        kind: 'root',
        sticker: 'book',
        required: false,
        spokenHint: 'read — look at words',
        bounceHint: 'Empty bowl needs a mood word, not read.',
        padPos: { x: 2.35, z: 1.2 },
      },
    ],
    requiredBlockIds: ['unhappy-un', 'unhappy-happy'],
    assembledWord: 'unhappy',
    targets: [
      {
        id: 'unhappy-t1',
        label: 'Sad',
        icon: 'droop-bowl',
        isCorrect: true,
        spokenLabel: 'sad or not pleased',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unhappy-t2',
        label: 'Excited',
        icon: 'sparkle',
        isCorrect: false,
        spokenLabel: 'very excited and cheerful',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unhappy-t3',
        label: 'Again',
        icon: 'loop-arrow',
        isCorrect: false,
        spokenLabel: 'happening again twice',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unhappy-t4',
        label: 'Run fast',
        icon: 'wing-foot',
        isCorrect: false,
        spokenLabel: 'running fast outdoors',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'wd-reread',
    xpReward: 15,
    pillarCoords: [
      { id: 'unhappy-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'unhappy-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-reread': {
    id: 'wd-reread',
    wingId: 'forge',
    caseId: 'wd-reread',
    isBonusRoom: false,
    roomLabel: 'Forge 2/6',
    wordTitle: 'reread',
    levelBadge: 'A2',
    mechanic: 'morpheme',
    theme: 'library-nook',
    accentHex: '#059669',
    cluePropKind: 'label-book',
    clueSentence: 'Please ___ the label before feeding.',
    clueSpokenText: 'Please reread the label before feeding the kitten.',
    spillOrigin: { x: 3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'reread-re',
        text: 're-',
        kind: 'prefix',
        sticker: 'loop',
        required: true,
        spokenHint: 're — loop back again',
        bounceHint: '',
        padPos: { x: -2.25, z: 1.45 },
      },
      {
        id: 'reread-read',
        text: 'read',
        kind: 'root',
        sticker: 'book',
        required: true,
        spokenHint: 'read — scan words',
        bounceHint: '',
        padPos: { x: 0.8, z: 1.25 },
      },
      {
        id: 'reread-un',
        text: 'un-',
        kind: 'prefix',
        sticker: 'flip',
        required: false,
        spokenHint: 'un — opposite flip',
        bounceHint: 'un- flips opposite — try the loop prefix!',
        padPos: { x: -0.8, z: 2.0 },
      },
      {
        id: 'reread-less',
        text: '-less',
        kind: 'suffix',
        sticker: 'empty',
        required: false,
        spokenHint: 'less — without',
        bounceHint: '-less means without. Check the loop prefix!',
        padPos: { x: 2.35, z: 1.45 },
      },
    ],
    requiredBlockIds: ['reread-re', 'reread-read'],
    assembledWord: 'reread',
    targets: [
      {
        id: 'reread-t1',
        label: 'Read again',
        icon: 'loop-book',
        isCorrect: true,
        spokenLabel: 'read something again carefully',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'reread-t2',
        label: 'Refuse',
        icon: 'crossed-book',
        isCorrect: false,
        spokenLabel: 'refuse to read anything',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'reread-t3',
        label: 'Write new',
        icon: 'quill',
        isCorrect: false,
        spokenLabel: 'write a brand-new book',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'reread-t4',
        label: 'Read loud',
        icon: 'sound-wave',
        isCorrect: false,
        spokenLabel: 'read out loud quickly',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'shelf',
      },
    ],
    nextRoomId: 'wd-misjudge',
    xpReward: 15,
    pillarCoords: [
      { id: 'reread-pil-l', x: -4.15, z: -0.25, radius: 0.42, height: 2.9 },
      { id: 'reread-pil-r', x: 4.15, z: -0.25, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-misjudge': {
    id: 'wd-misjudge',
    wingId: 'forge',
    caseId: 'wd-misjudge',
    isBonusRoom: false,
    roomLabel: 'Forge 3/6',
    wordTitle: 'misjudge',
    levelBadge: 'B1',
    mechanic: 'morpheme',
    theme: 'brick-hall',
    accentHex: '#10B981',
    cluePropKind: 'scales',
    clueSentence: 'Wait before you ___ her quiet tone.',
    clueSpokenText: 'Wait until she speaks before you misjudge her quiet tone.',
    spillOrigin: { x: -3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'misjudge-mis',
        text: 'mis-',
        kind: 'prefix',
        sticker: 'off-target',
        required: true,
        spokenHint: 'mis — aimed off target',
        bounceHint: '',
        padPos: { x: -2.25, z: 1.4 },
      },
      {
        id: 'misjudge-judge',
        text: 'judge',
        kind: 'root',
        sticker: 'scale',
        required: true,
        spokenHint: 'judge — weigh value carefully',
        bounceHint: '',
        padPos: { x: 0.85, z: 1.3 },
      },
      {
        id: 'misjudge-re',
        text: 're-',
        kind: 'prefix',
        sticker: 'loop',
        required: false,
        spokenHint: 're — loop again',
        bounceHint: 're- means again — find the off-target prefix!',
        padPos: { x: -0.8, z: 2.0 },
      },
      {
        id: 'misjudge-ship',
        text: '-ship',
        kind: 'suffix',
        sticker: 'bridge',
        required: false,
        spokenHint: 'ship — bond bridge',
        bounceHint: '-ship links bonds, not errors.',
        padPos: { x: 2.35, z: 1.45 },
      },
    ],
    requiredBlockIds: ['misjudge-mis', 'misjudge-judge'],
    assembledWord: 'misjudge',
    targets: [
      {
        id: 'misjudge-t1',
        label: 'Wrong view',
        icon: 'tilt-scale',
        isCorrect: true,
        spokenLabel: 'form a wrong or unfair opinion about',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'misjudge-t2',
        label: 'Measure',
        icon: 'ruler',
        isCorrect: false,
        spokenLabel: 'measure something with a ruler',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'misjudge-t3',
        label: 'Praise',
        icon: 'megaphone',
        isCorrect: false,
        spokenLabel: 'praise loudly in public',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'misjudge-t4',
        label: 'Repeat',
        icon: 'loop-arrow',
        isCorrect: false,
        spokenLabel: 'repeat a trial three times',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'wd-friendship',
    xpReward: 15,
    pillarCoords: [
      { id: 'misjudge-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'misjudge-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-friendship': {
    id: 'wd-friendship',
    wingId: 'forge',
    caseId: 'wd-friendship',
    isBonusRoom: false,
    roomLabel: 'Forge 4/6',
    wordTitle: 'friendship',
    levelBadge: 'B1',
    mechanic: 'morpheme',
    theme: 'brick-hall',
    accentHex: '#10B981',
    cluePropKind: 'bond-bridge',
    clueSentence: 'Daily play built lasting ___ between them.',
    clueSpokenText: 'Warm daily play built a lasting friendship between the two cats.',
    spillOrigin: { x: 3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'friendship-friend',
        text: 'friend',
        kind: 'root',
        sticker: 'friends',
        required: true,
        spokenHint: 'friend — trusted companion',
        bounceHint: '',
        padPos: { x: -2.2, z: 1.45 },
      },
      {
        id: 'friendship-ship',
        text: '-ship',
        kind: 'suffix',
        sticker: 'bridge',
        required: true,
        spokenHint: 'ship — bond bridge between companions',
        bounceHint: '',
        padPos: { x: 0.85, z: 1.3 },
      },
      {
        id: 'friendship-un',
        text: 'un-',
        kind: 'prefix',
        sticker: 'flip',
        required: false,
        spokenHint: 'un — opposite flip',
        bounceHint: 'We need a warm bond, not a flip!',
        padPos: { x: -0.8, z: 2.0 },
      },
      {
        id: 'friendship-read',
        text: 'read',
        kind: 'root',
        sticker: 'book',
        required: false,
        spokenHint: 'read — scan words',
        bounceHint: 'Look for the two-cat bond word!',
        padPos: { x: 2.35, z: 1.45 },
      },
    ],
    requiredBlockIds: ['friendship-friend', 'friendship-ship'],
    assembledWord: 'friendship',
    targets: [
      {
        id: 'friendship-t1',
        label: 'Close bond',
        icon: 'bond-heart',
        isCorrect: true,
        spokenLabel: 'a close mutual bond linking companions together',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'friendship-t2',
        label: 'Big boat',
        icon: 'boat',
        isCorrect: false,
        spokenLabel: 'a large wooden boat crossing the ocean',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'friendship-t3',
        label: 'Loud noise',
        icon: 'bell-burst',
        isCorrect: false,
        spokenLabel: 'a sudden loud noise near the fence',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'friendship-t4',
        label: 'Empty box',
        icon: 'empty-box',
        isCorrect: false,
        spokenLabel: 'an empty container with no lid',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'wd-curiosity',
    xpReward: 15,
    pillarCoords: [
      { id: 'friendship-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'friendship-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-curiosity': {
    id: 'wd-curiosity',
    wingId: 'forge',
    caseId: 'wd-curiosity',
    isBonusRoom: false,
    roomLabel: 'Forge 5/6',
    wordTitle: 'curiosity',
    levelBadge: 'B2',
    mechanic: 'morpheme',
    theme: 'library-nook',
    accentHex: '#059669',
    cluePropKind: 'mint-box',
    clueSentence: 'Her natural ___ drew her to the mint box.',
    clueSpokenText: 'Her natural curiosity drew her toward the open mint box.',
    spillOrigin: { x: -3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'curiosity-curious',
        text: 'curious',
        kind: 'root',
        sticker: 'spark-eye',
        required: true,
        spokenHint: 'curious — eager to discover',
        bounceHint: '',
        padPos: { x: -2.15, z: 1.4 },
      },
      {
        id: 'curiosity-ity',
        text: '-ity',
        kind: 'suffix',
        sticker: 'jar',
        required: true,
        spokenHint: 'ity — quality container',
        bounceHint: '',
        padPos: { x: 0.9, z: 1.3 },
      },
      {
        id: 'curiosity-mis',
        text: 'mis-',
        kind: 'prefix',
        sticker: 'off-target',
        required: false,
        spokenHint: 'mis — off target',
        bounceHint: 'No error prefix here — pack the trait into -ity!',
        padPos: { x: -0.75, z: 2.0 },
      },
      {
        id: 'curiosity-less',
        text: '-less',
        kind: 'suffix',
        sticker: 'empty',
        required: false,
        spokenHint: 'less — without',
        bounceHint: '-less empties out. Use the -ity container!',
        padPos: { x: 2.4, z: 1.45 },
      },
    ],
    requiredBlockIds: ['curiosity-curious', 'curiosity-ity'],
    assembledWord: 'curiosity',
    targets: [
      {
        id: 'curiosity-t1',
        label: 'Explore urge',
        icon: 'search-lens',
        isCorrect: true,
        spokenLabel: 'an eager desire to explore and know more',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'curiosity-t2',
        label: 'Dark fear',
        icon: 'moon-dark',
        isCorrect: false,
        spokenLabel: 'fear of dark hallways',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'curiosity-t3',
        label: 'Neat stack',
        icon: 'stack-books',
        isCorrect: false,
        spokenLabel: 'a neat stack of notebooks',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'shelf',
      },
      {
        id: 'curiosity-t4',
        label: 'Rush work',
        icon: 'fast-clock',
        isCorrect: false,
        spokenLabel: 'careless rushing through homework',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'shelf',
      },
    ],
    nextRoomId: 'wd-unpredictable',
    xpReward: 15,
    pillarCoords: [
      { id: 'curiosity-pil-l', x: -4.15, z: -0.25, radius: 0.42, height: 2.9 },
      { id: 'curiosity-pil-r', x: 4.15, z: -0.25, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-unpredictable': {
    id: 'wd-unpredictable',
    wingId: 'forge',
    caseId: 'wd-unpredictable',
    isBonusRoom: false,
    roomLabel: 'Forge 6/6',
    wordTitle: 'unpredictable',
    levelBadge: 'B2',
    mechanic: 'morpheme',
    theme: 'brick-hall',
    accentHex: '#10B981',
    cluePropKind: 'weather-vane',
    clueSentence: 'April weather is famously ___ — pack both!',
    clueSpokenText: 'Coastal weather in April is famously unpredictable — pack both sunglasses and a coat.',
    spillOrigin: { x: 3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'unpred-un',
        text: 'un-',
        kind: 'prefix',
        sticker: 'flip',
        required: true,
        spokenHint: 'un — flips lock open',
        bounceHint: '',
        padPos: { x: -2.45, z: 1.35 },
      },
      {
        id: 'unpred-predict',
        text: 'predict',
        kind: 'root',
        sticker: 'compass',
        required: true,
        spokenHint: 'predict — look ahead',
        bounceHint: '',
        padPos: { x: -0.1, z: 1.35 },
      },
      {
        id: 'unpred-able',
        text: '-able',
        kind: 'suffix',
        sticker: 'lock-open',
        required: true,
        spokenHint: 'able — can be locked',
        bounceHint: '',
        padPos: { x: 2.15, z: 1.3 },
      },
      {
        id: 'unpred-re',
        text: 're-',
        kind: 'prefix',
        sticker: 'loop',
        required: false,
        spokenHint: 're — loop again',
        bounceHint: 'Not a loop — flip predict off with un-!',
        padPos: { x: -1.3, z: 2.1 },
      },
      {
        id: 'unpred-ity',
        text: '-ity',
        kind: 'suffix',
        sticker: 'jar',
        required: false,
        spokenHint: 'ity — quality jar',
        bounceHint: 'Use -able (lockable), not -ity.',
        padPos: { x: 1.25, z: 2.1 },
      },
    ],
    requiredBlockIds: ['unpred-un', 'unpred-predict', 'unpred-able'],
    assembledWord: 'unpredictable',
    targets: [
      {
        id: 'unpred-t1',
        label: 'Hard to guess',
        icon: 'shuffle-wind',
        isCorrect: true,
        spokenLabel: 'impossible to guess or forecast in advance',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unpred-t2',
        label: 'Easy plan',
        icon: 'calendar',
        isCorrect: false,
        spokenLabel: 'easy to schedule weeks ahead',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unpred-t3',
        label: 'Broken',
        icon: 'crack-wrench',
        isCorrect: false,
        spokenLabel: 'broken beyond repair',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'unpred-t4',
        label: 'Every Monday',
        icon: 'loop-arrow',
        isCorrect: false,
        spokenLabel: 'repeated every Monday at 8:00',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'wd-brush',
    xpReward: 15,
    pillarCoords: [
      { id: 'unpred-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'unpred-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-brush': {
    id: 'wd-brush',
    wingId: 'contrast',
    caseId: 'wd-brush',
    isBonusRoom: false,
    roomLabel: 'Studio 1/2',
    wordTitle: 'brush',
    levelBadge: 'A2',
    mechanic: 'contrast-ab',
    theme: 'contrast-studio',
    accentHex: '#F59E0B',
    cluePropKind: 'brush-lever',
    clueSentence: 'a green brush  ↔  to brush my cat',
    clueSpokenText: 'Hand me that green brush so I can gently brush my cat.',
    contrastLabels: {
      aShort: 'a brush',
      bShort: 'to brush',
      aToast: 'a green brush — tool',
      bToast: 'to brush my cat — action',
      aSpeak: 'a green brush',
      bSpeak: 'to brush my cat',
      blockId: 'brush-root',
      stickerA: 'brush-tool',
      stickerB: 'brush-sweep',
    },
    spillOrigin: { x: -3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.15 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'brush-root',
        text: 'brush',
        kind: 'root',
        sticker: 'brush-tool',
        required: true,
        spokenHint: 'a brush — tool, or to brush — grooming motion',
        bounceHint: '',
        padPos: { x: 0, z: 1.3 },
      },
    ],
    requiredBlockIds: ['brush-root'],
    assembledWord: 'brush',
    targets: [
      {
        id: 'brush-t1',
        label: 'Tool / Groom',
        icon: 'comb-wave',
        isCorrect: true,
        spokenLabel: 'a tool for smoothing fur or the action of smoothing with it',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'brush-t2',
        label: 'Vehicle',
        icon: 'wheel',
        isCorrect: false,
        spokenLabel: 'only a kind of fast vehicle',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'brush-t3',
        label: 'Loud noise',
        icon: 'bell-burst',
        isCorrect: false,
        spokenLabel: 'a loud noise at the doorway',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'brush-t4',
        label: 'Angry',
        icon: 'angry-brow',
        isCorrect: false,
        spokenLabel: 'an angry facial expression',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'stage-door',
      },
    ],
    nextRoomId: 'wd-run',
    xpReward: 15,
    pillarCoords: [
      { id: 'brush-pil-l', x: -4.2, z: -0.45, radius: 0.36, height: 2.8 },
      { id: 'brush-pil-r', x: 4.2, z: -0.45, radius: 0.36, height: 2.8 },
    ],
  },
  'wd-run': {
    id: 'wd-run',
    wingId: 'contrast',
    caseId: 'wd-run',
    isBonusRoom: false,
    roomLabel: 'Studio 2/2',
    wordTitle: 'run',
    levelBadge: 'B1',
    mechanic: 'contrast-ab',
    theme: 'contrast-studio',
    accentHex: '#F59E0B',
    cluePropKind: 'shop-lever',
    clueSentence: 'run fast  ↔  run a shop',
    clueSpokenText: 'You do not have to sprint fast to run a friendly neighborhood shop.',
    contrastLabels: {
      aShort: 'run fast',
      bShort: 'run a shop',
      aToast: 'run fast — sprint across floor',
      bToast: 'run a shop — steer a business',
      aSpeak: 'run fast across the rug',
      bSpeak: 'run a friendly neighborhood shop',
      blockId: 'run-root',
      stickerA: 'run-sprint',
      stickerB: 'run-shop',
    },
    spillOrigin: { x: 3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.15 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'run-root',
        text: 'run',
        kind: 'root',
        sticker: 'run-sprint',
        required: true,
        spokenHint: 'run fast — sprint, or run a shop — manage',
        bounceHint: '',
        padPos: { x: 0, z: 1.3 },
      },
    ],
    requiredBlockIds: ['run-root'],
    assembledWord: 'run',
    targets: [
      {
        id: 'run-t1',
        label: 'Manage shop',
        icon: 'shop-store',
        isCorrect: true,
        spokenLabel: 'manage or be in charge of a neighborhood shop',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'run-t2',
        label: 'Paint mint',
        icon: 'paint-brush',
        isCorrect: false,
        spokenLabel: 'paint a wall bright mint green',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'run-t3',
        label: 'Sprint stairs',
        icon: 'stairs-up',
        isCorrect: false,
        spokenLabel: 'sprint quickly down a staircase',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'stage-door',
      },
      {
        id: 'run-t4',
        label: 'Lost keys',
        icon: 'key-off',
        isCorrect: false,
        spokenLabel: 'lose keys inside a tunnel',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'stage-door',
      },
    ],
    nextRoomId: 'cinema-pov',
    xpReward: 15,
    pillarCoords: [
      { id: 'run-pil-l', x: -4.2, z: -0.45, radius: 0.36, height: 2.8 },
      { id: 'run-pil-r', x: 4.2, z: -0.45, radius: 0.36, height: 2.8 },
    ],
  },
  'cinema-pov': {
    id: 'cinema-pov',
    wingId: 'contrast',
    caseId: null,
    isBonusRoom: true,
    roomLabel: 'Cinema Bonus',
    wordTitle: 'see · look · watch',
    levelBadge: 'POV',
    mechanic: 'cinema-pov',
    theme: 'cinema-room',
    accentHex: '#0EA5E9',
    cluePropKind: 'projector-screen',
    clueSentence: 'See · Look · Watch',
    clueSpokenText: 'See happens by chance. Look aims your eyes. Watch follows motion.',
    spillOrigin: { x: 0, y: 1.5, z: 1.6 },
    spawnPos: { x: 0, z: 3.15 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [],
    requiredBlockIds: [],
    assembledWord: 'see look watch',
    cinemaBeats: CINEMA_POV_BEATS,
    targets: [
      {
        id: 'cinema-see',
        label: 'See',
        icon: 'eye-flash',
        isCorrect: true,
        spokenLabel: 'See: a bird flashes past your eyes by chance.',
        slotIndex: 0,
        position: { x: -2.2, z: -0.75 },
        style: 'cinema-seat',
      },
      {
        id: 'cinema-look',
        label: 'Look',
        icon: 'spotlight',
        isCorrect: true,
        spokenLabel: 'Look: aim your gaze right at the lantern.',
        slotIndex: 1,
        position: { x: 0, z: -0.75 },
        style: 'cinema-seat',
      },
      {
        id: 'cinema-watch',
        label: 'Watch',
        icon: 'tracking-rail',
        isCorrect: true,
        spokenLabel: 'Watch: follow the moving ball across time.',
        slotIndex: 2,
        position: { x: 2.2, z: -0.75 },
        style: 'cinema-seat',
      },
    ],
    nextRoomId: 'wd-ostensibly',
    xpReward: 0,
    pillarCoords: [],
  },
  'wd-ostensibly': {
    id: 'wd-ostensibly',
    wingId: 'vault',
    caseId: 'wd-ostensibly',
    isBonusRoom: false,
    roomLabel: 'Vault 1/2',
    wordTitle: 'ostensibly',
    levelBadge: 'C1',
    mechanic: 'morpheme',
    theme: 'vault-chamber',
    accentHex: '#7C3AED',
    cluePropKind: 'surface-mask',
    clueSentence: 'She ___ calmed the room, though worry lingered.',
    clueSpokenText: 'The director ostensibly calmed the room, though her tight voice betrayed lingering worry.',
    spillOrigin: { x: -3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'osten-root',
        text: 'ostensib-',
        kind: 'root',
        sticker: 'none', // Opaque Latinate stem stays clean typographic
        required: true,
        spokenHint: 'ostensib — outer surface display',
        bounceHint: '',
        padPos: { x: -2.15, z: 1.4 },
      },
      {
        id: 'osten-ly',
        text: '-ly',
        kind: 'suffix',
        sticker: 'none',
        required: true,
        spokenHint: 'ly — how the action reads',
        bounceHint: '',
        padPos: { x: 0.85, z: 1.3 },
      },
      {
        id: 'osten-un',
        text: 'un-',
        kind: 'prefix',
        sticker: 'flip',
        required: false,
        spokenHint: 'un — opposite flip',
        bounceHint: 'No un- prefix here — check the surface shell clue!',
        padPos: { x: -0.75, z: 2.0 },
      },
      {
        id: 'osten-ity',
        text: '-ity',
        kind: 'suffix',
        sticker: 'jar',
        required: false,
        spokenHint: 'ity — quality container',
        bounceHint: 'This modifies calmed — pick -ly!',
        padPos: { x: 2.4, z: 1.45 },
      },
    ],
    requiredBlockIds: ['osten-root', 'osten-ly'],
    assembledWord: 'ostensibly',
    targets: [
      {
        id: 'osten-t1',
        label: 'On surface',
        icon: 'mask-shell',
        isCorrect: true,
        spokenLabel: 'apparently on the surface even if reality differs',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'osten-t2',
        label: 'Sincere',
        icon: 'check-heart',
        isCorrect: false,
        spokenLabel: 'with total effortless sincerity',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'osten-t3',
        label: 'Loud shout',
        icon: 'megaphone',
        isCorrect: false,
        spokenLabel: 'loudly and aggressively at everyone',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'osten-t4',
        label: 'First ever',
        icon: 'calendar-one',
        isCorrect: false,
        spokenLabel: 'for the very first time in history',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'wd-mitigate',
    xpReward: 15,
    pillarCoords: [
      { id: 'osten-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'osten-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
  'wd-mitigate': {
    id: 'wd-mitigate',
    wingId: 'vault',
    caseId: 'wd-mitigate',
    isBonusRoom: false,
    roomLabel: 'Vault 2/2',
    wordTitle: 'mitigate',
    levelBadge: 'C2',
    mechanic: 'morpheme',
    theme: 'vault-chamber',
    accentHex: '#7C3AED',
    cluePropKind: 'felt-damper',
    clueSentence: 'Thick felt helped ___ the doorway clatter.',
    clueSpokenText: 'Lining the doorway with thick felt helped mitigate the clatter so the kitten could sleep.',
    spillOrigin: { x: 3.85, y: 1.05, z: 2.65 },
    spawnPos: { x: 0, z: 3.1 },
    bounds: { minX: -4.8, maxX: 4.8, minZ: -4.8, maxZ: 4.2 },
    blocks: [
      {
        id: 'mitig-root',
        text: 'mitig-',
        kind: 'root',
        sticker: 'none', // Opaque Latinate stem stays clean typographic
        required: true,
        spokenHint: 'mitig — soften harsh impact',
        bounceHint: '',
        padPos: { x: -2.15, z: 1.4 },
      },
      {
        id: 'mitig-ate',
        text: '-ate',
        kind: 'suffix',
        sticker: 'none',
        required: true,
        spokenHint: 'ate — push toward milder state',
        bounceHint: '',
        padPos: { x: 0.85, z: 1.3 },
      },
      {
        id: 'mitig-re',
        text: 're-',
        kind: 'prefix',
        sticker: 'loop',
        required: false,
        spokenHint: 're — loop again',
        bounceHint: 'Felt softens impact — not repeating it!',
        padPos: { x: -0.75, z: 2.0 },
      },
      {
        id: 'mitig-less',
        text: '-less',
        kind: 'suffix',
        sticker: 'empty',
        required: false,
        spokenHint: 'less — without',
        bounceHint: 'Pair mitig- with the verb ending -ate.',
        padPos: { x: 2.4, z: 1.45 },
      },
    ],
    requiredBlockIds: ['mitig-root', 'mitig-ate'],
    assembledWord: 'mitigate',
    targets: [
      {
        id: 'mitig-t1',
        label: 'Make softer',
        icon: 'cushion-soft',
        isCorrect: true,
        spokenLabel: 'make less harsh or less severe',
        slotIndex: 0,
        position: { x: -2.85, z: -3.95 },
        style: 'door',
      },
      {
        id: 'mitig-t2',
        label: 'Double loud',
        icon: 'sound-wave',
        isCorrect: false,
        spokenLabel: 'double the volume intentionally',
        slotIndex: 1,
        position: { x: -0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'mitig-t3',
        label: 'Measure gap',
        icon: 'ruler',
        isCorrect: false,
        spokenLabel: 'measure the width of a doorway',
        slotIndex: 2,
        position: { x: 0.95, z: -3.95 },
        style: 'door',
      },
      {
        id: 'mitig-t4',
        label: 'Block entry',
        icon: 'door-stop',
        isCorrect: false,
        spokenLabel: 'prohibit visitors from entering',
        slotIndex: 3,
        position: { x: 2.85, z: -3.95 },
        style: 'door',
      },
    ],
    nextRoomId: 'hub',
    xpReward: 15,
    pillarCoords: [
      { id: 'mitig-pil-l', x: -4.15, z: -0.35, radius: 0.42, height: 2.9 },
      { id: 'mitig-pil-r', x: 4.15, z: -0.35, radius: 0.42, height: 2.9 },
    ],
  },
};

export const SLEUTHPAWY_ROOMS = SLEUTHPAWY_PHASE1_ROOMS;
export const SLEUTHPAWY_ROOM_LIST: SleuthpawyRoomSpec[] = Object.values(SLEUTHPAWY_PHASE1_ROOMS);

const _extraRoomRegistry: Record<string, SleuthpawyRoomSpec> = {};

/**
 * Registers Phase 3 practice rooms without bloating or altering the canonical 10-case map.
 */
export function registerSleuthpawyPracticeRooms(
  rooms: Record<SleuthpawyPracticeRoomId, SleuthpawyRoomSpec>
): void {
  Object.entries(rooms).forEach(([id, spec]) => {
    _extraRoomRegistry[id] = spec;
  });
}

export function getAllRegisteredSleuthpawyRooms(): SleuthpawyRoomSpec[] {
  return [...Object.values(SLEUTHPAWY_PHASE1_ROOMS), ...Object.values(_extraRoomRegistry)];
}

export const HUB_PHYSICS_BOUNDS = {
  minX: -5.4,
  maxX: 5.4,
  minZ: -4.6,
  maxZ: 4.4,
} as const;

export function getSleuthpawyRoomSpec(
  roomId: Exclude<SleuthpawyRoomId, 'hub'>
): SleuthpawyRoomSpec {
  return (
    (SLEUTHPAWY_PHASE1_ROOMS as Record<string, SleuthpawyRoomSpec>)[roomId] ??
    _extraRoomRegistry[roomId] ??
    SLEUTHPAWY_PHASE1_ROOMS['wd-unhappy']
  );
}

/**
 * Computes lantern indicator progress for each Hub wing.
 * Notice: bonus Cinema POV room is tracked separately and NEVER inflates the canonical 10-case total.
 */
export function computeWingLanternProgress(
  wing: SleuthpawyHubWingSpec,
  solvedDetectiveIds: string[],
  cinemaBonusWatched = false
): SleuthpawyWingLanternProgress {
  const solvedSet = new Set(solvedDetectiveIds);
  const lanternStates = wing.canonicalCaseIds.map((id) => solvedSet.has(id));
  const litCount = lanternStates.filter(Boolean).length;
  return {
    wingId: wing.id,
    litCount,
    totalCount: wing.canonicalCaseIds.length,
    bonusLit: wing.hasBonusCinema && cinemaBonusWatched,
    hasBonus: wing.hasBonusCinema,
    lanternStates,
  };
}

export function getTotalCanonicalCaseCount(): number {
  return SLEUTHPAWY_HUB_WINGS.reduce((sum, w) => sum + w.canonicalCaseIds.length, 0);
}

/**
 * Single-source sticker resolver following the strict visual grammar:
 * - Affixes show the operation (flip/loop/off-target/empty/bridge/jar)
 * - Concrete A1–B1 roots show minimal iconic cues (smile/book/brush/scale)
 * - Opaque/Latinate stems and false-clue lookalikes always return 'none'
 */
export function resolveBlockSticker(
  text: string,
  kind: 'prefix' | 'root' | 'suffix',
  variant: 'default' | 'action' = 'default'
): BlockStickerId {
  const clean = text.trim().toLowerCase();
  if (kind === 'prefix') {
    if (clean === 'un-' || clean === 'un') return 'flip';
    if (clean === 're-' || clean === 're') return 'loop';
    if (clean === 'mis-' || clean === 'mis') return 'off-target';
    return 'none';
  }
  if (kind === 'suffix') {
    if (clean === '-less' || clean === 'less') return 'empty';
    if (clean === '-ship' || clean === 'ship') return 'bridge';
    if (clean === '-ity' || clean === 'ity') return 'jar';
    if (clean === '-able' || clean === 'able') return 'lock-open';
    if (clean === '-ful' || clean === 'ful') return 'star';
    return 'none';
  }
  if (clean === 'happy') return 'smile';
  if (clean === 'read') return 'book';
  if (clean === 'judge') return 'scale';
  if (clean === 'friend') return 'friends';
  if (clean === 'curious') return 'spark-eye';
  if (clean === 'predict') return 'compass';
  if (clean === 'brush') return variant === 'action' ? 'brush-sweep' : 'brush-tool';
  if (clean === 'run') return variant === 'action' ? 'run-shop' : 'run-sprint';
  return 'none';
}

/**
 * Builds anchored room colliders with minYPad using the shared physics factory helpers.
 * Keeps raycasts and movement strictly confined to the active room.
 */
export function getSleuthpawyRoomPhysicsLayout(
  roomId: SleuthpawyRoomId,
  doorUnlocked = false
): WorldPhysicsLayout {
  const boxes: BoxCollider[] = [];
  const cylinders: CylinderCollider[] = [];

  if (roomId === 'hub') {
    // Flanking stone piers framing the 3 open Hub archways
    const pierPositions = [
      { id: 'hub-pier-1', x: -4.75, z: -3.6 },
      { id: 'hub-pier-2', x: -1.65, z: -3.9 },
      { id: 'hub-pier-3', x: 1.65, z: -3.9 },
      { id: 'hub-pier-4', x: 4.75, z: -3.6 },
    ];
    for (const p of pierPositions) {
      cylinders.push(
        createAnchoredCylinderEntity({
          id: p.id,
          label: p.id,
          x: p.x,
          z: p.z,
          radius: 0.42,
          height: 3.1,
          minYPad: 0.35,
          kind: 'column',
        }).collider
      );
    }

    return {
      locationId: 'sleuthpawy-hub',
      bounds: { ...HUB_PHYSICS_BOUNDS, margin: 0.42 },
      boxes,
      cylinders,
      ramps: [],
      portals: [],
    };
  }

  const room = getSleuthpawyRoomSpec(roomId);

  // Room pillars
  for (const pil of room.pillarCoords) {
    cylinders.push(
      createAnchoredCylinderEntity({
        id: pil.id,
        label: pil.id,
        x: pil.x,
        z: pil.z,
        radius: pil.radius,
        height: pil.height,
        minYPad: 0.35,
        kind: 'column',
      }).collider
    );
  }

  // Clue prop pedestal & anchored spill crate (non-Cinema rooms)
  if (room.mechanic !== 'cinema-pov') {
    boxes.push(
      createAnchoredBoxEntity({
        id: `${room.id}-clue-prop`,
        label: 'Clue Prop',
        x: 0,
        z: -1.35,
        halfX:
          room.cluePropKind === 'brush-lever' || room.cluePropKind === 'shop-lever' ? 0.95 : 0.62,
        halfZ: 0.52,
        height: 0.85,
        minYPad: 0.35,
        kind: 'prop',
      }).collider
    );

    boxes.push(
      createAnchoredBoxEntity({
        id: `${room.id}-spill-crate`,
        label: 'Spill Crate',
        x: room.spillOrigin.x,
        z: room.spillOrigin.z,
        halfX: 0.44,
        halfZ: 0.44,
        height: 0.72,
        minYPad: 0.35,
        kind: 'prop',
      }).collider
    );
  }

  // Sealed back wall when not yet unlocked (door targets sit slightly in front of z=-4.5)
  if (!doorUnlocked && room.mechanic !== 'cinema-pov') {
    boxes.push(
      createAnchoredBoxEntity({
        id: `${room.id}-north-wall`,
        label: 'Locked Wall',
        x: 0,
        z: -4.55,
        halfX: 4.8,
        halfZ: 0.32,
        height: 3.2,
        minYPad: 0.4,
        kind: 'wall',
      }).collider
    );
  }

  return {
    locationId: `sleuthpawy-${room.id}`,
    bounds: { ...room.bounds, margin: 0.42 },
    boxes,
    cylinders,
    ramps: [],
    portals: [],
  };
}

export function isPointInsideRoomBounds(
  x: number,
  z: number,
  roomId: SleuthpawyRoomId
): boolean {
  const b = roomId === 'hub' ? HUB_PHYSICS_BOUNDS : getSleuthpawyRoomSpec(roomId).bounds;
  return x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
}

// ---------------------------------------------------------------------------
// Bug 3 Fix: Deterministic Target Slot Shuffling & Periodic Rotation
// ---------------------------------------------------------------------------
export const TARGET_SLOT_X = [-2.85, -0.95, 0.95, 2.85] as const;
export const TARGET_PERIODIC_SHUFFLE_SEC = 18;

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

/**
 * Deterministic Fisher-Yates permutation returning ordered target IDs for slots 0..N-1.
 * Avoids placing the correct target in slot 0 when at least 2 options exist.
 */
export function computeShuffledTargetOrder(
  targets: SleuthpawyPhysicalTargetSpec[],
  seed: string
): string[] {
  const ids = targets.map((t) => t.id);
  if (ids.length <= 1) return ids;

  let rng = hashSeed(seed);
  const nextRand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = ids[i];
    ids[i] = ids[j];
    ids[j] = tmp;
  }

  const correctId = targets.find((t) => t.isCorrect)?.id;
  if (correctId && ids[0] === correctId) {
    const swapIdx = 1 + (rng % (ids.length - 1));
    ids[0] = ids[swapIdx];
    ids[swapIdx] = correctId;
  }

  return ids;
}

/**
 * Shifts slot positions deterministically so the correct answer is guaranteed to change slot.
 */
export function rotateTargetOrder(
  currentOrder: string[],
  shiftStep = 1
): string[] {
  const len = currentOrder.length;
  if (len <= 1) return [...currentOrder];
  const step = ((shiftStep % (len - 1)) + (len - 1)) % (len - 1) + 1; // 1..len-1
  const next: string[] = new Array(len);
  for (let i = 0; i < len; i += 1) {
    next[(i + step) % len] = currentOrder[i];
  }
  return next;
}

// ---------------------------------------------------------------------------
// Bug 2 Fix: Safe Block Pad Clearance & Unstick Sanitization
// ---------------------------------------------------------------------------
export function sanitizeBlockPadPosition(
  padPos: { x: number; z: number },
  blockHalfW: number,
  blockHalfD: number,
  layout: WorldPhysicsLayout
): { x: number; z: number } {
  const margin = 0.14;
  let x = Math.max(layout.bounds.minX + blockHalfW + 0.1, Math.min(layout.bounds.maxX - blockHalfW - 0.1, padPos.x));
  let z = Math.max(1.05, Math.min(layout.bounds.maxZ - blockHalfD - 0.2, padPos.z));

  for (const box of layout.boxes) {
    if (box.id.endsWith('-north-wall')) continue;
    const minX = box.minX - blockHalfW - margin;
    const maxX = box.maxX + blockHalfW + margin;
    const minZ = box.minZ - blockHalfD - margin;
    const maxZ = box.maxZ + blockHalfD + margin;
    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      // Push laterally toward center room safe zone
      x = x < 0 ? Math.min(maxX + 0.15, 0) : Math.max(minX - 0.15, 0);
      if (x > minX && x < maxX) {
        z = minZ - 0.15;
      }
    }
  }

  for (const cyl of layout.cylinders) {
    const dx = x - cyl.x;
    const dz = z - cyl.z;
    const minDist = cyl.radius + Math.max(blockHalfW, blockHalfD) + margin;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : x <= 0 ? 1 : -1;
      const nz = dist > 0.001 ? dz / dist : 0;
      x = cyl.x + nx * minDist;
      z = cyl.z + nz * minDist;
    }
  }

  return { x, z };
}

/**
 * Deterministic seeded ballistic spill trajectory from the room crate to a safe upright floor pad.
 * Zero rigid-body physics overhead, zero corner trapping, instant upright landing in reducedMotion.
 */
export function evaluateBlockSpill(
  block: SleuthpawyRoomBlockSpec,
  origin: { x: number; y: number; z: number },
  elapsedSec: number,
  blockIndex: number,
  reducedMotion = false
): BlockSpillSample {
  const blockCenterY = 0.24;
  if (reducedMotion) {
    return {
      x: block.padPos.x,
      y: blockCenterY,
      z: block.padPos.z,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      settled: true,
    };
  }

  const delay = blockIndex * 0.11;
  const duration = 0.68;
  const rawT = (elapsedSec - delay) / duration;
  if (rawT <= 0) {
    return {
      x: origin.x,
      y: origin.y,
      z: origin.z,
      rotX: 0.15,
      rotY: blockIndex * 0.4,
      rotZ: 0,
      settled: false,
    };
  }
  if (rawT >= 1) {
    return {
      x: block.padPos.x,
      y: blockCenterY,
      z: block.padPos.z,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      settled: true,
    };
  }

  const t = rawT;
  const arcPeak = 0.92 + (blockIndex % 2) * 0.18;
  const x = origin.x + (block.padPos.x - origin.x) * t;
  const z = origin.z + (block.padPos.z - origin.z) * t;
  const linearY = origin.y + (blockCenterY - origin.y) * t;
  // Parabolic arc + gentle final bounce settle
  const bounce = t > 0.76 ? Math.sin(((t - 0.76) / 0.24) * Math.PI) * 0.14 : 0;
  const mainArc = Math.sin(Math.min(1, t / 0.76) * Math.PI) * arcPeak * (t <= 0.76 ? 1 : 0);
  const y = Math.max(blockCenterY, linearY + mainArc + bounce);

  const settleSpinFade = 1 - Math.min(1, t / 0.85);
  return {
    x,
    y,
    z,
    rotX: settleSpinFade * (blockIndex % 2 === 0 ? 1 : -1) * Math.PI * 0.45,
    rotY: settleSpinFade * (blockIndex + 1) * 0.65,
    rotZ: settleSpinFade * 0.28,
    settled: false,
  };
}

/**
 * Validates tapping / magnetizing a morpheme block onto the room's stone rail.
 * Decoy blocks bounce back gently with a short cue instead of failing the player.
 */
export function evaluateSleuthpawyBlockPick(
  room: SleuthpawyRoomSpec,
  collectedIds: string[],
  pickedBlockId: string
): MorphemeAssemblyOutcome {
  const block = room.blocks.find((b) => b.id === pickedBlockId);
  if (!block) {
    return {
      accepted: false,
      completedWord: false,
      feedbackText: '',
      isDecoy: false,
    };
  }

  if (collectedIds.includes(block.id)) {
    return {
      accepted: true,
      completedWord: room.requiredBlockIds.every((id) => collectedIds.includes(id)),
      feedbackText: block.spokenHint,
      isDecoy: false,
    };
  }

  if (!block.required) {
    return {
      accepted: false,
      completedWord: false,
      feedbackText: block.bounceHint || 'Try a different clue block!',
      isDecoy: true,
    };
  }

  const next = [...collectedIds, block.id];
  const allFound = room.requiredBlockIds.every((id) => next.includes(id));
  return {
    accepted: true,
    completedWord: allFound,
    feedbackText: allFound ? room.assembledWord : block.spokenHint,
    isDecoy: false,
  };
}

/**
 * Computes which target IDs should gently dim after 2 misses so kids/A1 learners get a 50/50 rescue.
 */
export function computeDimmedTargetIds(
  room: SleuthpawyRoomSpec,
  wrongTargetIds: string[]
): string[] {
  if (wrongTargetIds.length < 2 || room.mechanic === 'cinema-pov') {
    return [];
  }
  const wrongSet = new Set(wrongTargetIds);
  const wrongTargets = room.targets.filter((t) => !t.isCorrect);
  // Always dim up to 2 wrong targets, prioritizing the ones already tried
  const ordered = [
    ...wrongTargets.filter((t) => wrongSet.has(t.id)),
    ...wrongTargets.filter((t) => !wrongSet.has(t.id)),
  ];
  return ordered.slice(0, 2).map((t) => t.id);
}

// ---------------------------------------------------------------------------
// Soft Flow Timer & Combo (Never fails player at 0 — awards bonus combo only)
// ---------------------------------------------------------------------------
export const SOFT_FLOW_DEFAULT_SEC = 45;
export const SOFT_FLOW_HINT_IDLE_SEC = 12;

export function createInitialFlowState(maxSec = SOFT_FLOW_DEFAULT_SEC): SoftFlowState {
  return {
    remainingSec: maxSec,
    maxSec,
    combo: 1,
    maxComboReached: 1,
    paused: false,
    hintGlowActive: false,
    idleSec: 0,
  };
}

export function stepSoftFlow(
  state: SoftFlowState,
  dtSec: number,
  options: { paused?: boolean; slowMo?: boolean; reducedMotion?: boolean } = {}
): SoftFlowState {
  if (options.paused || state.paused || dtSec <= 0) {
    return state;
  }
  const rate = options.slowMo ? 0.5 : 1;
  const effectiveDt = Math.min(0.25, dtSec) * rate;
  const nextRemaining = Math.max(0, state.remainingSec - effectiveDt);
  const nextIdle = state.idleSec + dtSec;
  const shouldGlowHint = nextIdle >= SOFT_FLOW_HINT_IDLE_SEC || nextRemaining === 0;
  // Never fail on 0: simply ease combo multiplier down to x1 and glow the Magnet Hint
  const nextCombo = nextRemaining === 0 ? 1 : state.combo;

  if (
    nextRemaining === state.remainingSec &&
    nextCombo === state.combo &&
    shouldGlowHint === state.hintGlowActive &&
    Math.floor(nextIdle) === Math.floor(state.idleSec)
  ) {
    return state;
  }

  return {
    ...state,
    remainingSec: nextRemaining,
    combo: nextCombo,
    idleSec: nextIdle,
    hintGlowActive: shouldGlowHint,
  };
}

export function resetFlowIdle(state: SoftFlowState): SoftFlowState {
  return {
    ...state,
    idleSec: 0,
    hintGlowActive: state.remainingSec === 0,
  };
}

export function applyFlowSolve(state: SoftFlowState): SoftFlowState {
  const earnedComboBump = state.remainingSec > 0 ? 1 : 0;
  const nextCombo = Math.min(3, Math.max(1, state.combo + earnedComboBump));
  return {
    ...state,
    remainingSec: state.maxSec,
    combo: nextCombo,
    maxComboReached: Math.max(state.maxComboReached, nextCombo),
    idleSec: 0,
    hintGlowActive: false,
  };
}

export function applyFlowMiss(state: SoftFlowState): SoftFlowState {
  return {
    ...state,
    combo: 1,
    idleSec: 0,
  };
}
