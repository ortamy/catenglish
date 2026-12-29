import type { CryptoItemId, CryptoLoadout } from './cryptoStore.ts';
import type { SocialGrowthState } from './growth.ts';
import type { GrandWorldDistrictId } from '../engine/catTownWorld.ts';
import type { ScaffoldingMode, UiLocale } from '../i18n/types.ts';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type AgeTrack = 'kids' | 'teens' | 'adults';

export type LessonCategory =
  | 'sentence-structure'
  | 'pronouns-verbs'
  | 'prepositions'
  | 'verbs-perspective'
  | 'perception'
  | 'grammar'
  | 'vocabulary'
  | 'phrasal-verbs'
  | 'fluency';

export type SceneId =
  | 'studio-neutral'
  | 'fish-meal'
  | 'box-place'
  | 'table-counter'
  | 'doorway'
  | 'calendar-clock'
  | 'tunnel-path'
  | 'stairs'
  | 'fence'
  | 'sofa'
  | 'rug-chair'
  | 'toy-back'
  | 'two-cats-exchange'
  | 'requester-path'
  | 'fallen-bowl'
  | 'headphones-music'
  | 'bird-perch'
  | 'classroom-lecture'
  | 'tiny-vs-fit-box'
  | 'word-blocks'
  | 'shop-counter'
  | 'cushion-stool'
  | 'passive-stage'
  | 'clause-bridge'
  | 'cozy-lounge';

export type CatAction =
  | 'idle'
  | 'eatFish'
  | 'sleep'
  | 'sitInside'
  | 'sitOn'
  | 'waitBeside'
  | 'jumpInto'
  | 'jumpOutOf'
  | 'moveThrough'
  | 'jumpOff'
  | 'climbUp'
  | 'climbDown'
  | 'jumpOver'
  | 'hideUnder'
  | 'moveAcross'
  | 'movePast'
  | 'giveObject'
  | 'receiveObject'
  | 'searchFor'
  | 'discover'
  | 'listenTo'
  | 'noticeSound'
  | 'speakTo'
  | 'whisperTo'
  | 'watchBird'
  | 'noticeBird'
  | 'lookBored'
  | 'lecture'
  | 'squeezeFail'
  | 'fitComfortably'
  | 'smileHappy'
  | 'lookHungry'
  | 'inspectClues'
  | 'runShop'
  | 'runFast'
  | 'calmDown'
  | 'recoverRest'
  | 'compareBig'
  | 'focusAgent'
  | 'focusReceiver'
  | 'linkCauseEffect'
  | 'invertClauses'
  | 'correlateRise'
  | 'stretchBow'
  | 'pounceSpring'
  | 'kneadPaws'
  | 'knockOver'
  | 'peekOut'
  | 'sayWords'
  | 'tellListener'
  | 'doTask'
  | 'makeBuild'
  | 'riseSelf'
  | 'raiseObject'
  | 'remindTrigger'
  | 'waveHello'
  | 'hoverAbove'
  | 'sitBehind'
  | 'sitInFront'
  | 'sitBetween'
  | 'brushCat';

export type ScenePropItem =
  | 'brush'
  | 'milk'
  | 'book'
  | 'key'
  | 'ball'
  | 'gift'
  | 'cup'
  | 'umbrella'
  | 'lamp'
  | 'letter'
  | 'hat'
  | 'mirror'
  | 'phone'
  | 'treat'
  | 'coat'
  | 'window'
  | 'fish'
  | 'camera'
  | 'ticket'
  | 'piano'
  | 'apple'
  | 'mouse'
  | 'dish'
  | 'star'
  | 'sun'
  | 'flower'
  | 'cake'
  | 'trophy'
  | 'bag';

export type SceneStageTheme =
  | 'studio'
  | 'kitchen'
  | 'garden'
  | 'library'
  | 'detective'
  | 'cafe'
  | 'market'
  | 'space'
  | 'arena'
  | 'classroom'
  | 'rainy';

export type SceneGagEffect =
  | 'bubbles'
  | 'steam'
  | 'sparkle'
  | 'scurry'
  | 'rain'
  | 'doubleTake'
  | 'confetti';

export type CatMood = 'idle' | 'happy' | 'curious' | 'sleepy' | 'teaching' | 'bored' | 'surprised';

export type SubjectHighlight =
  | 'none'
  | 'speaker'
  | 'listener'
  | 'friend-cat'
  | 'toy'
  | 'group'
  | 'requester';

export interface SceneSpec {
  sceneId: SceneId;
  action: CatAction;
  mood: CatMood;
  accessibleText: string;
  caption: string;
  professorMode?: boolean;
  characterCount?: 1 | 2 | 3;
  highlight?: SubjectHighlight;
  boxSize?: 'normal' | 'tiny' | 'adequate';
  timeDisplay?: {
    kind: 'month' | 'day' | 'clock';
    label: string;
  };
  wordBlocksLabels?: string[];
  clauseLabels?: [string, string, string?];
  showToyItem?: boolean;
  showBird?: boolean;
  showHeadphones?: boolean;
  showFallenBowl?: boolean;
  propItem?: ScenePropItem;
  propCount?: 1 | 2 | 3 | 4;
  secondaryProp?: 'bowl' | 'window' | 'brush' | 'fish' | 'soap' | 'door' | 'flowers';
  secondaryPropCount?: 1 | 2 | 3;
  stageTheme?: SceneStageTheme;
  gagEffect?: SceneGagEffect;
}

export type ExerciseType =
  | 'choose-sentence'
  | 'choose-scene'
  | 'fill-gap'
  | 'sentence-builder'
  | 'drag-position'
  | 'switch-compare'
  | 'correct-error'
  | 'typed-answer';

export type PossessionPronounKey = 'I' | 'you' | 'he-she-it' | 'we' | 'they';

export interface ExploreRoleCue {
  pronounKey: PossessionPronounKey;
  shortLabel: string;
  roleBadge: string;
  personRole: string;
  verbForm: string;
  cueSummary: string;
  ruCueSummary?: string;
}

export interface ExploreOption {
  id: string;
  label: string;
  exampleSentence: string;
  explanation: string;
  ruExplanation: string;
  physicsCue?: string;
  ruPhysicsCue?: string;
  vectorFormula?: string;
  contrastPair?: string;
  roleCue?: ExploreRoleCue;
  scene: SceneSpec;
}

export interface OriginLoreSection {
  heading: string;
  ruHeading?: string;
  body: string;
  ruBody?: string;
}

export interface OriginLoreBlock {
  triggerLabel?: string;
  ruTriggerLabel?: string;
  title: string;
  ruTitle?: string;
  subtitle?: string;
  ruSubtitle?: string;
  sections: OriginLoreSection[];
  takeaway: string;
  ruTakeaway?: string;
}

export interface UnderstandBlock {
  title: string;
  explanation: string;
  ruExplanation: string;
  physicsCue?: string;
  ruPhysicsCue?: string;
  vectorFormula?: string;
  originLore?: OriginLoreBlock;
  contrastA: {
    label: string;
    example: string;
    note: string;
    scene: SceneSpec;
  };
  contrastB: {
    label: string;
    example: string;
    note: string;
    scene: SceneSpec;
  };
}

export interface PositionTarget {
  id: string;
  label: string;
  scene: SceneSpec;
}

export interface SceneChoiceOption {
  id: string;
  label: string;
  scene: SceneSpec;
}

export interface ContrastSceneEntry {
  label?: string;
  note?: string;
  ruNote?: string;
  vectorFormula?: string;
  scene: SceneSpec;
}

export interface ExerciseItem {
  id: string;
  stage: 'choose' | 'build' | 'apply';
  type: ExerciseType;
  isTransfer?: boolean;
  reviewTag: string;
  prompt: string;
  spokenSentence: string;
  hint: string;
  ruHint?: string;
  ruPromptHint?: string;
  physicsCue?: string;
  ruPhysicsCue?: string;
  vectorFormula?: string;
  contrastPair?: string;
  scene: SceneSpec;
  // choose-sentence, fill-gap, correct-error
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[];
  // sentence-builder
  tokens?: string[];
  // choose-scene
  sceneChoices?: SceneChoiceOption[];
  // drag-position
  positionTargets?: PositionTarget[];
  // switch-compare
  compareOptions?: ExploreOption[];
  // error correction display sentence
  erroneousSentence?: string;
  // gap fill template with ___
  gapTemplate?: string;
  explanation: string;
  ruExplanation: string;
  contrastFeedback?: Record<string, string>;
  contrastScenes?: Record<string, ContrastSceneEntry>;
}

export interface Lesson {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  estimatedLevel: CefrLevel;
  levelLabel?: string; // e.g. "A1–A2 Review"
  category: LessonCategory;
  estimatedMinutes: number;
  prerequisites: string[];
  objectives: string[];
  reviewTags: string[];
  defaultScene: SceneSpec;
  exploreOptions: ExploreOption[];
  understand: UnderstandBlock;
  exercises: ExerciseItem[];
  trackNotes?: Record<AgeTrack, string>;
}

export interface CurriculumTopicMeta {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  estimatedLevel: CefrLevel;
  levelLabel?: string;
  category: LessonCategory;
  prerequisites: string[];
  objectives: string[];
  explanations: string[];
  ruExplanations?: string[];
  examples: string[];
  sceneVariants: SceneId[];
  exerciseTypes: ExerciseType[];
  acceptedAnswers?: string[];
  feedback?: string;
  reviewTags: string[];
  status: 'ready' | 'coming-soon';
  queuePriority?: 'next-content' | 'roadmap';
}

export interface ComplexGrammarLessonStructure {
  id: string;
  title: string;
  subtitle: string;
  estimatedLevel: Extract<CefrLevel, 'B1' | 'B2' | 'C1' | 'C2'>;
  grammarTopic: string;
  category: LessonCategory;
  status: 'ready' | 'coming-soon';
  estimatedMinutes: number;
  prerequisites: string[];
  objectives: string[];
  explanations: string[];
  ruExplanations: string[];
  reviewTags: string[];
  defaultScene: SceneSpec;
  exploreOptions: ExploreOption[];
  understand: UnderstandBlock;
  exercises: ExerciseItem[];
}

export interface LessonRecord {
  lessonId: string;
  completedCount: number;
  bestAccuracy: number;
  firstAttemptAccuracy: number;
  xpAwarded: boolean;
  lastCompletedAt: string;
  tracksCompleted: AgeTrack[];
  needsReview: boolean;
}

export interface ReviewItem {
  id: string; // `${lessonId}:${exerciseId}`
  lessonId: string;
  exerciseId: string;
  reviewTag: string;
  prompt: string;
  correctAnswer: string;
  missedAtIso: string;
  timesMissed: number;
  timesResolved: number;
  hesitatedMs?: number;
  easeFactor?: number;
  intervalDays?: number;
  nextReviewDateIso?: string;
  lastReviewedAtIso?: string;
  sourceKind?: 'lesson' | 'game' | 'quick-session' | 'detective';
}

export interface First60sOnboardingState {
  completed: boolean;
  completedAtIso: string | null;
  calibratedLevel: 'A1' | 'B1-B2' | null;
  rewardClaimed: boolean;
  rewardCoinsAwarded: number;
  selectedPromptsCount: number;
  skipped?: boolean;
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'accuracy' | 'mastery' | 'explorer';
  targetValue: number;
}

export interface DailyActivity {
  dateIso: string;
  xp: number;
  lessonsCompleted: number;
}

export interface SpatialQuizStats {
  totalAnswered: number;
  totalCorrect: number;
  currentStreak: number;
  bestStreak: number;
}

export interface CatMoodDiaryEntry {
  id: string; // `${dateIso}:${lessonId}`
  dateIso: string;
  lessonId: string;
  lessonTitle: string;
  lessonOrder: number;
  category: LessonCategory;
  mood: CatMood;
  accuracy: number;
  note: string;
}

export interface WordDetectiveContrast {
  labelA: string;
  sentenceA: string;
  roleA: string;
  sceneA: SceneSpec;
  labelB: string;
  sentenceB: string;
  roleB: string;
  sceneB: SceneSpec;
}

export interface WordDetectiveCase {
  id: string;
  word: string;
  level: CefrLevel;
  clueStrategy: 'word-parts' | 'how-used' | 'context';
  clueStrategyLabel: string;
  sentence: string;
  sentenceRu: string;
  phonetic: string;
  partOfSpeech: string;
  ruTranslation: string;
  dictionaryDefinition: string;
  cautionNote: string;
  physicsCue?: string;
  ruPhysicsCue?: string;
  vectorFormula?: string;
  contrastPair?: string;
  wordBlocks: { text: string; kind: 'prefix' | 'root' | 'suffix'; meaning: string }[];
  contrast?: WordDetectiveContrast;
  options: string[];
  correctMeaning: string;
  explanation: string;
  ruExplanation: string;
  scene: SceneSpec;
}

export type VocabSrsRating = 'again' | 'hard' | 'good' | 'easy';

export type VocabSourceKind = 'lesson' | 'mistake' | 'detective' | 'saved';

export type VocabAnchorMode =
  | 'cinema'
  | 'town'
  | 'detective'
  | 'lesson'
  | 'talk'
  | 'multiplayer'
  | 'gambit'
  | 'dictionary';

export interface VocabMemoryAnchor {
  originMode: VocabAnchorMode;
  originLabel: string;
  originDetail?: string;
  visualTag: string;
  showId?: string;
  episodeId?: string;
  districtId?: string;
  caseId?: string;
  lessonId?: string;
  capturedSentence?: string;
  ruContext?: string;
  wordBlocks?: string[];
  capturedScene?: SceneSpec;
}

export interface VocabCardEntry {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  level: CefrLevel;
  sourceLessonId: string;
  sourceLessonTitle: string;
  sourceDetectiveId?: string;
  meaning: string;
  ruMeaning: string;
  example: string;
  memoryNote: string;
  physicsCue?: string;
  ruPhysicsCue?: string;
  vectorFormula?: string;
  contrastPair?: string;
  reviewTags: string[];
  scene: SceneSpec;
  memoryAnchor?: VocabMemoryAnchor;
}

export interface VocabCardProgress {
  cardId: string;
  savedManually?: boolean;
  flaggedChallenging?: boolean;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  dueDateIso: string;
  lastReviewedAt: string | null;
  lastRating?: VocabSrsRating;
}

export type CatPersonaId = 'classic' | 'pink-teacher';

export type CatItemRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'mythic'
  | 'legendary';

export type CatItemSource = 'shop' | 'chest' | 'milestone' | 'starter' | 'quest';

export type ShopUnlockCondition =
  | { kind: 'cefr-level'; level: 'A1' | 'A2' | 'B1' }
  | { kind: 'lessons-completed'; count: number }
  | { kind: 'streak-days'; days: number }
  | { kind: 'xp-total'; minXp: number }
  | { kind: 'quest-completed'; questId: string; label?: string }
  | { kind: 'chest-drop' };

export type ShopAvailabilityStatus = 'owned' | 'unlocked' | 'locked-quest' | 'chest-only';

export type MeowlandChestKind = 'common' | 'rare' | 'mythic' | 'legendary';

export interface PendingMilestoneChest {
  id: string;
  kind: MeowlandChestKind;
  sourceKey: string;
  sourceLabel: string;
  grantedAtIso: string;
}

export type CatOutfitId =
  | 'owner-architect' // role-derived visual only, not an inventory entitlement
  | 'beret'
  | 'navy-beret'
  | 'sailor-hat'
  | 'explorer-hat'
  | 'detective-cap'
  | 'professor-set'
  | 'pilot-goggles'
  | 'headphones'
  | 'mint-scarf'
  | 'dapper-bowtie'
  | 'necktie'
  | 'ruffle-collar'
  | 'sailor-scarf'
  | 'pastel-cardigan'
  | 'scholar-blazer'
  | 'sailor-jacket'
  | 'mountain-vest'
  | 'detective-trench'
  | 'paw-cuffs'
  | 'pastel-cuffs'
  | 'star-crown'
  | 'wizard-hat'
  | 'astro-helmet'
  | 'bunny-ears'
  | 'superhero-cape'
  | 'mini-jetpack'
  | 'fairy-wings'
  | 'explorer-pack'
  | 'roman-crest'
  | 'propeller-beanie'
  | 'neon-visor'
  | 'chef-hat'
  | 'monocle-mustache'
  | 'star-shades'
  | 'detective-loupe'
  | 'spiked-collar'
  | 'pearl-necklace'
  | 'walkie-strap'
  | 'rocket-booster'
  | 'pencil-quiver'
  | 'sushi-pillow'
  | 'emblem-cape'
  | 'starlight-beret'
  | 'prism-scarf'
  | 'celestial-shades'
  | 'a1-aurora-crown'
  | 'a2-celestial-cape'
  | 'b1-sovereign-coat'
  | 'barista-beret'
  | 'barista-apron'
  | 'barista-whisk'
  | 'barista-cuffs'
  | 'botanist-hat'
  | 'botanist-jacket'
  | 'botanist-loupe'
  | 'botanist-gloves'
  | 'librarian-cardigan'
  | 'librarian-glasses'
  | 'librarian-tassel-scarf'
  | 'librarian-bookstack'
  | 'courier-cap'
  | 'courier-windbreaker'
  | 'courier-satchel'
  | 'courier-cuffs'
  | 'rainy-slicker'
  | 'rainy-hood'
  | 'rainy-umbrella'
  | 'rainy-cuffs'
  | 'director-beret'
  | 'director-vest'
  | 'director-clapper'
  | 'director-cuffs'
  | 'bumblebee-hood'
  | 'bumblebee-sweater'
  | 'bumblebee-collar'
  | 'bumblebee-wings'
  | 'cinder-helmet'
  | 'cinder-cloak'
  | 'cinder-armor'
  | 'cinder-gauntlets'
  | 'lily-crown'
  | 'lily-shawl'
  | 'lily-bracelet'
  | 'lily-ripple'
  | 'cloud-tea-beret'
  | 'cloud-tea-cardigan'
  | 'cloud-tea-teapot-charm'
  | 'cloud-tea-steam-tray'
  | 'origami-crane-crest'
  | 'origami-kimono-wrap'
  | 'origami-ribbon-cuffs'
  | 'origami-paper-wings'
  | 'dawn-brass-astrolabe'
  | 'dawn-star-cloak'
  | 'dawn-compass-collar'
  | 'dawn-star-mittens'
  | 'moss-terrace-cap'
  | 'moss-terrace-sweater'
  | 'moss-terrace-scarf'
  | 'moss-terrace-planter'
  | 'sakura-petal-specs'
  | 'pearl-cat-mask'
  | 'amber-tea-monocle'
  | 'cloud-paw-warmers'
  | 'moonstone-bangles'
  | 'matcha-bell-ribbon'
  | 'celadon-jade-amulet'
  | 'lavender-shawl-wrap'
  | 'kite-wind-pack'
  | 'lantern-firefly-pack'
  | 'waffle-beret'
  | 'aurora-halos';

export type AiProviderMode = 'free' | 'paid' | 'local';

export interface AiProviderConfig {
  mode: AiProviderMode;
  paidEndpoint: string;
  paidApiKey: string;
  paidModel: string;
  localBaseUrl: string;
  localModel: string;
}

export type TalkDifficultyPreference = 'auto' | 'kids' | 'easy-a2' | 'natural-b1' | 'fluent-c1';

export type TalkFocusMode = 'friendly' | 'coach' | 'quiz';

export type PreferredCefrChoice = 'A1' | 'A2' | 'B1+';

export type ArchipelagoIslandId =
  | 'lighthouse-port'
  | 'lantern-cove'
  | 'compass-atoll'
  | 'mist-observatory'
  | 'aurora-citadel'
  | 'oasis-dunes'
  | 'coral-lagoon'
  | 'citrus-harbor'
  | 'frost-hearth';

export interface ArchipelagoProgressState {
  currentIslandId: ArchipelagoIslandId;
  visitedIslandIds: ArchipelagoIslandId[];
  completedChallengeIds: string[];
  litBeaconIslandIds: ArchipelagoIslandId[];
  totalVoyages: number;
  isOnIsland?: boolean;
  currentHarborId?: string | null;
  voyageStatus?: 'boarded' | 'returned' | 'skipped';
}

export interface OpenSeaRematchMarker {
  id: string;
  wordOrTag: string;
  prompt: string;
  correctAnswer: string;
  lessonId: string;
  x: number;
  z: number;
  source: 'pirate' | 'merchant' | 'bottle';
  createdAtIso: string;
}

export interface OpenSeaProgressState {
  hull: number;
  maxHull: number;
  planks: number;
  cargoCapacity: number;
  cardFragments: number;
  exploredCells: string[];
  collectedPickupIds: string[];
  clearedEncounterIds: string[];
  rematchMarkers: OpenSeaRematchMarker[];
  lastBoatPos?: { x: number; z: number; yaw: number } | null;
}

export interface MeowlandProgressState {
  cityQuests: {
    visitedDistrictIds: GrandWorldDistrictId[];
    completedStepIds: string[];
    completedQuestIds: string[];
  };
  scavenger: {
    foundTrinketIds: string[];
    activeHintTrinketId: string | null;
    completedAllBonusClaimed: boolean;
  };
  claimedNpcChoiceKeys: string[];
  completedFavorHotspots: string[];
  completedVoiceChallengeIds: string[];
  completedCityQuestIds: string[];
  openedChestIds?: string[];
  pendingMilestoneChests?: PendingMilestoneChest[];
  archipelago?: ArchipelagoProgressState;
  completedTrialIds?: string[];
  trialBestStars?: Record<string, number>;
  solvedIslandPuzzleIds?: string[];
  dailyPatrolDateIso?: string | null;
  dailyPatrolCount?: number;
  openSea?: OpenSeaProgressState;
}

export type CatToyId =
  | 'soft-brush'
  | 'fish-treat'
  | 'yarn-ball'
  | 'espresso-cup'
  | 'snapshot-camera'
  | 'magnifier'
  | 'ribbon-gift'
  | 'feather-wand'
  | 'bell-mouse'
  | 'matcha-whisk-toy'
  | 'origami-crane-toy'
  | 'star-prism-wand';

export type CatEmoteId =
  | 'purr-happy'
  | 'celebrate-spin'
  | 'curious-tilt'
  | 'pounce-play'
  | 'zen-stretch'
  | 'starry-dance'
  | 'teapot-bow'
  | 'origami-flap'
  | 'coffee-sip'
  | 'sky-gaze'
  | 'drum-roll-paws'
  | 'aurora-float';

export type CatDecorId =
  | 'picnic-blanket'
  | 'cozy-cushion'
  | 'paper-lantern'
  | 'mini-boombox'
  | 'message-sign'
  | 'warm-cat-tree'
  | 'matcha-tea-table'
  | 'bonsai-window-planter'
  | 'pastel-bookshelf'
  | 'shoji-floor-lamp'
  | 'ceramic-fish-fountain'
  | 'terracotta-herb-box'
  | 'starlight-wind-chime'
  | 'aurora-hearth-rug';

export type CatWishId =
  | 'cozy-feast-wish'
  | 'crystal-spring-wish'
  | 'moonlit-nap-wish'
  | 'lost-toy-detective-wish'
  | 'matcha-tea-wish'
  | 'sunbeam-sill-wish'
  | 'harbor-salmon-wish'
  | 'origami-friend-wish'
  | 'stargazer-lantern-wish'
  | 'rainbow-yarn-wish';

export type CatStateId =
  | 'state-warm-welcome'
  | 'state-scholarly-focus'
  | 'state-sunny-stretch'
  | 'state-confetti-joy'
  | 'state-purring-serenity'
  | 'state-matcha-zen'
  | 'state-curious-spark'
  | 'state-breezy-daydream'
  | 'state-library-scholar'
  | 'state-aurora-dreamer';

export interface CatCareState {
  lastFedAtMs: number | null;
  lastWateredAtMs: number | null;
  lastSleptAtMs: number | null;
  storyDateIso: string | null;
  storiesSolvedToday: number;
  solvedStoryIds: string[];
  activeStoryId: string | null;
  totalCareActions: number;
}

export interface UserProgress {
  track: AgeTrack;
  onboardingConfirmed?: boolean;
  preferredCefrLevel?: PreferredCefrChoice;
  xp: number;
  coins: number;
  /** Monotonic server-only paid credit revision; stale sync cannot erase payment grants. */
  paidCoinsRevision?: number;
  streakDays: number;
  lastActiveDateIso: string | null;
  lastDailyGoalCoinDateIso?: string | null;
  dailyGoalXp: number;
  todayXp: number;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  catMeowVolume?: number;
  uiChirpVolume?: number;
  speechVolume?: number;
  professorAccessories: boolean;
  activeCatPersona: CatPersonaId;
  ownedOutfitIds: CatOutfitId[];
  equippedOutfitIds: CatOutfitId[];
  ownedToyIds?: CatToyId[];
  activeToyId?: CatToyId | null;
  ownedEmoteIds?: CatEmoteId[];
  ownedDecorIds?: CatDecorId[];
  equippedDecorIds?: CatDecorId[];
  ownedWishIds?: CatWishId[];
  activeWishId?: CatWishId | null;
  ownedStateIds?: CatStateId[];
  activeStateId?: CatStateId | null;
  catCare?: CatCareState;
  ownedCryptoItemIds?: CryptoItemId[];
  equippedCryptoLoadout?: CryptoLoadout;
  profileTitle?: string;
  profileBio?: string;
  uiLocale?: UiLocale;
  scaffoldingMode?: ScaffoldingMode;
  showRussian: boolean;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  sleuthpawyTouchJoystick?: boolean;
  aiProviderConfig?: AiProviderConfig;
  talkDifficultyPreference?: TalkDifficultyPreference;
  lessonRecords: Record<string, LessonRecord>;
  solvedDetectiveIds: string[];
  sleuthpawyPracticeSolvedIds?: string[];
  solvedPuzzleIds: string[];
  kidsAlphabetLetters?: string[];
  kidsAlphabetWords?: string[];
  townCompletedChallengeIds?: string[];
  townVisitedLandmarks?: string[];
  townActivityCount?: number;
  meowlandProgress?: MeowlandProgressState;
  talkCompletedTaskIds?: string[];
  completedCinemaEpisodeIds?: string[];
  gambitBestScore?: number;
  gambitRunsCompleted?: number;
  gambitRunsWon?: number;
  meowthonBestScore?: number;
  meowthonRunsCompleted?: number;
  vocabSrs: Record<string, VocabCardProgress>;
  customVocabCards?: VocabCardEntry[];
  memoryAnchorsByCardId?: Record<string, VocabMemoryAnchor>;
  categoryXp: Record<LessonCategory, number>;
  mistakeCountsByTag: Record<string, number>;
  reviewQueue: ReviewItem[];
  unlockedBadgeIds: string[];
  activityHistory: DailyActivity[];
  moodDiary: CatMoodDiaryEntry[];
  morningLessonsCount: number;
  spatialQuizStats: SpatialQuizStats;
  firstAttemptCorrect: number;
  firstAttemptTotal: number;
  totalCorrectAnswers: number;
  totalAnswers: number;
  socialGrowth?: SocialGrowthState;
  first60sOnboarding?: First60sOnboardingState;
  learnerFor?: 'self' | 'child' | 'students' | 'skipped';
  mainLearningGoal?: 'speak' | 'school' | 'travel' | 'work-or-study' | 'skipped';
  claimedRewardIds?: string[];
  quickSessionsCompleted?: number;
  lastQuickSessionDateIso?: string | null;
  dailyMicroChallenge?: {
    lastCompletedDateIso: string | null;
    totalCompleted: number;
    streakDays: number;
    lastCorrect?: boolean;
  };
  completedMiniSceneIds?: string[];
  kidsAdventureCompletedIds?: string[];
}

export interface LevelInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}
