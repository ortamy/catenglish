import {RoomModerationPanel} from './RoomModerationPanel';
import {isJailed,isRoomMuted,visibleRoomOutfits,isVerifiedRoomAdmin} from '../engine/roomModerationClient';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Backpack,
  BookOpen,
  Cat,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Eye,
  EyeOff,
  Gamepad2,
  Gauge,
  Keyboard,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  Send,
  Ship,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  playChestSparkleRevealSound,
  playCorrectSound,
  playCubeTapPop,
  playGrassRustleSound,
  playStoneGrindSound,
  playWrongSound,
  stopSpeaking,
} from '../audio/soundEffects';
import { useI18n } from '../context/I18nContext';
import type { SpeakOptions } from '../audio/ttsVoices';
import {
  exitFullscreenSync,
  getFullscreenElement,
  requestFullscreenSync,
  subscribeFullscreenChange,
} from '../engine/fullscreenHelper';
import { OWNER_ARCHITECT_ID } from '../engine/ownerArchitect';
import { resolveEffectiveEquippedOutfits, RARITY_META } from '../engine/catOutfitShopEngine';
import { CatPhysicsEvents } from '../engine/catPhysicsEngine';
import {
  getContextualCoachPrompt,
  ParsedCatTownCommand,
  parseCatTownCommand,
} from '../engine/catTownParser';
import {
  getSuggestedVoiceChallenges,
  interpretVoiceCommandWithAi,
  resolveVoiceChallengeLevel,
  VoiceActionStep,
  VoiceCommandPlan,
  VoiceExecutionVerification,
} from '../engine/voiceCommandParser';
import {
  ALL_TOWN_HOTSPOTS,
  filterLocationsByLevel,
  getGrandWorldDistrictAt,
  getLocationSpec,
  getMeowlandChestSpawn,
  GRAND_WORLD_DISTRICTS,
  GRAND_WORLD_SPEC,
  GrandWorldDistrictId,
  GrandWorldDistrictSpec,
  TOWN_LOCATIONS,
  TownCefrFilter,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import {
  evaluateCityQuestProgress,
  GRAND_WORLD_QUESTS,
  type CityQuestEvalInput,
} from '../engine/grandWorldQuests';
import { syncShopInventoryToMeowlandState } from '../engine/catCareAndCatalogEngine';
import {
  collectWorldPickup,
  getPlaceableSpec,
  loadInventoryState,
  MEOWLAND_ITEMS,
  resolveCatInteractionPrompt,
  saveInventoryState,
  validatePropPlacement,
  type InteractableCatTarget,
  type MeowlandItemId,
  type MeowlandLocalInventoryState,
  type MeowlandPlaceableId,
  type ResolvedCatInteraction,
} from '../engine/meowlandInventoryEngine';
import {
  collectScavengerTrinket,
  getCompassBearingHint,
  MEOWLAND_SCAVENGER_TRINKETS,
} from '../engine/meowlandScavengerEngine';
import {
  getFavoriteItemLabel,
  getNpcDialogueProfile,
  type NpcDialogueProfile,
  type NpcRoleplayChoice,
} from '../engine/meowlandNpcDialogues';
import {
  ensureMeowlandProgress,
  openWorldChestInProgress,
  type OpenChestOutcome,
} from '../engine/progressEngine';
import { useGrandWorldMultiplayer } from '../engine/useGrandWorldMultiplayer';
import { sanitizeRoomId } from '../engine/multiplayerEngine';
import {
  cycleSlowMoPlaybackRate,
  formatPlaybackRateLabel,
  SlowMoPlaybackRate,
} from '../engine/slowMoPhysicsEngine';
import { CatTownStage, CatTownStageSample, type LostCompassStageEvent } from '../three/CatTownStage';
import { getCatTownThumbnailSet } from '../three/catTownThumbnailRenderer';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import { findDeckWordsInText } from '../engine/vocabMatcher';
import {
  ARCHIPELAGO_ISLAND_CHALLENGES,
  ARCHIPELAGO_TOTAL_BEACONS,
  type ArchipelagoIslandDistrictSpec,
  completeIslandChallengeInProgress,
  getArchipelagoIslandSpec,
  getRecommendedIslandForProgress,
  recordArchipelagoVoyageInProgress,
  type ArchipelagoIslandId,
} from '../engine/meowlandArchipelagoEngine';
import {
  completeIslandPuzzleInProgress,
  getIslandPuzzleSpec,
  type IslandPuzzleSpec,
} from '../engine/meowlandPuzzlesEngine';
import {
  createInitialLostCompassState,
  finishLostCompassRewardReveal,
  LOST_COMPASS_REWARD_COINS,
  LOST_COMPASS_REWARD_XP,
  sanitizeLostCompassState,
  startLostCompassFollow,
  stepLostCompassFollowStone,
  triggerLostCompassChestOpen,
  triggerLostCompassPushPlate,
  type LostCompassQuestState,
} from '../engine/lostCompassQuestEngine';
import {
  detectDefaultQualityTier,
  getQualityProfile,
  type MeowlandQualityTier,
} from '../engine/meowlandQualityEngine';
import { LostCompassQuestModal } from './LostCompassQuestModal';
import {
  claimDailyMeowlandPatrolInProgress,
  completeSanctuaryTrialRunInProgress,
  getDailyPatrolStatus,
  getMeowlandTrialById,
  type MeowlandTrialId,
} from '../engine/meowlandTrialsEngine';
import { trackProductEvent } from '../engine/productAnalytics';
import { CatOutfitId, MeowlandProgressState, UserProgress } from '../types/learning';
import { ArchipelagoVoyageModal } from './ArchipelagoVoyageModal';
import { MeowlandTrialModal, type TrialRunSummary } from './MeowlandTrialModal';
import { OpenSeaHUD, type SeaHudMode } from './OpenSeaHUD';
import { OpenSeaEventModal } from './OpenSeaEventModal';
import {
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  type SeaLanguageQuestion,
} from '../data/openSeaConfig';
import {
  collectSeaPickupInProgress,
  ensureOpenSeaState,
  evaluateMerchantPosition,
  evaluatePiratePosition,
  generateOpenSeaPickups,
  getBottleQuestById,
  markSeaCellExploredInProgress,
  OPEN_SEA_BOAT_DEFAULT_POS,
  resolveDerelictSceneInProgress,
  resolveMerchantBargainInProgress,
  resolveMicroIslandRepairInProgress,
  resolvePirateCombatHitInProgress,
  resolveRematchMarkerInProgress,
  resolveWhirlpoolEscapeInProgress,
  type OpenSeaActiveEvent,
} from '../engine/openSeaEngine';
import { InteractiveText } from './InteractiveText';
import { MeowlandLauncherView } from './MeowlandLauncherView';
import {
  MeowlandChatMessageItem,
  MeowlandToolSheet,
  MeowlandWorldDrawers,
} from './MeowlandWorldDrawers';

interface TownSpeechAlternativeLike {
  transcript?: string;
}
interface TownSpeechResultLike {
  isFinal?: boolean;
  0: TownSpeechAlternativeLike;
}
interface TownSpeechEventLike {
  results: ArrayLike<TownSpeechResultLike>;
}
interface TownSpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: TownSpeechEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type TownSpeechCtor = new () => TownSpeechRecognitionLike;

type ChatMessageItem = MeowlandChatMessageItem;

interface CatTownViewProps {
  progress: UserProgress;
  architectEquipped?: boolean;
  ownerAppearance?: {persona:NonNullable<UserProgress["activeCatPersona"]>;outfits:NonNullable<UserProgress["equippedOutfitIds"]>;auraId?:import("../types/cryptoStore").CryptoItemId|null};
  guestNickname?: string;
  initialTarget?: {
    districtId?: GrandWorldDistrictId;
    openQuests?: boolean;
    nonce: number;
  } | null;
  onSpeak: (text: string, options?: SpeakOptions) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
  onOpenOutfitShop: () => void;
  onCompleteTownChallenge: (
    challengeId: string,
    coinReward: number
  ) => { awardedCoins: number; awardedXp: number; alreadyCompleted: boolean };
  onVisitLandmark: (landmarkId: string) => void;
  onUpdateMeowlandProgress?: (
    updater: (prev: MeowlandProgressState) => MeowlandProgressState
  ) => void;
  onRecordOpenSeaMiss?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
  }) => void;
  onRecordArchipelagoVoyage?: (islandId: ArchipelagoIslandId) => void;
  onSubmitArchipelagoChallenge?: (
    challengeId: string,
    selectedOption: string
  ) => {
    correct: boolean;
    awardedXp: number;
    awardedCoins: number;
    beaconJustLit: boolean;
    newlyUnlockedOutfits: CatOutfitId[];
  };
  onCompleteSanctuaryTrial?: (payload: {
    trialId: MeowlandTrialId;
    correctCount: number;
    missedStageIds: string[];
  }) => TrialRunSummary;
  onClaimDailyPatrol?: () => {
    awarded: boolean;
    awardedXp: number;
    awardedCoins: number;
  };
  onAwardBonusProgress?: (xp: number, coins: number) => void;
  onClaimEconomyReward?: (
    kind: 'lost-compass-quest' | 'island-puzzle-solve',
    claimId: string
  ) => void;
  onSpendCoins?: (amount: number) => boolean;
  onSyncMeowlandUnlockToShop?: (unlocked: {
    itemId?: MeowlandItemId;
    placeableId?: MeowlandPlaceableId;
  }) => void;
  onOpenChest?: (chestId: string) => OpenChestOutcome | void;
  onEquipOutfitImmediate?: (outfitId: CatOutfitId) => void;
  onStartLessonById?: (lessonId: string) => void;
  onOpenVocabDeck?: () => void;
  onBackToGames?: () => void;
  onFullscreenChange?: (active: boolean) => void;
}

const LEVEL_BADGE_STYLES: Record<string, string> = {
  A1: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/80',
  'A1–A2': 'bg-teal-100 dark:bg-[#132928] text-teal-900 dark:text-teal-200 border-teal-300 dark:border-teal-600/50',
  A2: 'bg-sky-100 dark:bg-sky-900/45 text-sky-900 dark:text-sky-300 border-sky-300',
  'A2–B1': 'bg-amber-100 dark:bg-amber-900/45 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/70',
  B1: 'bg-indigo-100 dark:bg-indigo-900/45 text-indigo-900 dark:text-indigo-300 border-indigo-300',
  'B1–B2': 'bg-violet-100 dark:bg-violet-900/45 text-violet-900 dark:text-violet-300 border-violet-300',
  'A1–B2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  'A1–C2': 'bg-emerald-900 text-[#6ED3A7] border-emerald-700',
  B2: 'bg-slate-900 dark:bg-emerald-600 text-amber-300 border-slate-700',
};

export const CatTownView: React.FC<CatTownViewProps> = ({
  progress,
  architectEquipped = false,
  ownerAppearance,
  guestNickname,
  initialTarget,
  onSpeak,
  onMeow,
  onOpenOutfitShop,
  onCompleteTownChallenge,
  onVisitLandmark,
  onUpdateMeowlandProgress,
  onRecordOpenSeaMiss,
  onRecordArchipelagoVoyage,
  onSubmitArchipelagoChallenge,
  onCompleteSanctuaryTrial,
  onClaimDailyPatrol,
  onAwardBonusProgress,
  onClaimEconomyReward,
  onSpendCoins,
  onSyncMeowlandUnlockToShop,
  onOpenChest,
  onEquipOutfitImmediate,
  onStartLessonById,
  onOpenVocabDeck,
  onBackToGames,
  onFullscreenChange,
}) => {
  const { t } = useI18n();
  const [selectedLocationId, setSelectedLocationId] = useState<TownLocationId | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      const townParam = params.get('town');
      if (townParam === '1' || (roomParam && sanitizeRoomId(roomParam))) {
        return 'grand-world';
      }
    }
    return null;
  });
  const [levelFilter, setLevelFilter] = useState<TownCefrFilter>('all');
  const [thumbnails, setThumbnails] = useState<Partial<Record<TownLocationId, string>>>({});
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      const townParam = params.get('town');
      return townParam === '1' || Boolean(roomParam && sanitizeRoomId(roomParam));
    }
    return false;
  });

  const activeLocationSpec = useMemo(
    () => (selectedLocationId ? getLocationSpec(selectedLocationId) : null),
    [selectedLocationId]
  );

  const [catPos, setCatPos] = useState<Vec3Town>(() =>
    selectedLocationId === 'grand-world'
      ? { ...GRAND_WORLD_SPEC.spawn.position }
      : { ...TOWN_LOCATIONS[0].spawn.position }
  );
  const [companionPositions, setCompanionPositions] = useState<Vec3Town[]>(() =>
    selectedLocationId === 'grand-world'
      ? GRAND_WORLD_SPEC.hotspots.map((hs) => hs.npcPos)
      : []
  );
  const [activeHotspot, setActiveHotspot] = useState<TownHotspot | null>(() =>
    selectedLocationId === 'grand-world' ? GRAND_WORLD_SPEC.hotspots[0] ?? null : null
  );
  const [commandRequest, setCommandRequest] = useState<{
    command: ParsedCatTownCommand;
    nonce: number;
  } | null>(null);
  const [voiceCommandRequest, setVoiceCommandRequest] = useState<{
    plan: VoiceCommandPlan;
    nonce: number;
  } | null>(null);
  const [curiousTiltNonce, setCuriousTiltNonce] = useState(0);
  const [jumpNonce, setJumpNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<SlowMoPlaybackRate>(1);
  const [physicsNote, setPhysicsNote] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [geminiEnabled, setGeminiEnabled] = useState(false);
  const [lastExecutedCommand, setLastExecutedCommand] =
    useState<ParsedCatTownCommand | null>(null);
  const [lastVoicePlan, setLastVoicePlan] = useState<VoiceCommandPlan | null>(null);
  const [voiceActiveStep, setVoiceActiveStep] = useState<{
    index: number;
    total: number;
    step: VoiceActionStep;
  } | null>(null);
  const [voiceCorrection, setVoiceCorrection] = useState<{
    heard: string;
    message: string;
    hint: string;
  } | null>(null);
  const [voiceSuccessBanner, setVoiceSuccessBanner] = useState<string | null>(null);
  const [showVoiceHints, setShowVoiceHints] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [dpadOpen, setDpadOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [hudMinimalMode, setHudMinimalMode] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('catenglish.hudMinimal') === '1';
    } catch {
      return false;
    }
  });
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [windowedMoreOpen, setWindowedMoreOpen] = useState(false);
  const [mobileCmdExpanded, setMobileCmdExpanded] = useState(false);
  const [seaDockHeightPx, setSeaDockHeightPx] = useState(60);
  const [activeTrialId, setActiveTrialId] = useState<MeowlandTrialId | null>(null);
  const [lostCompassJournalOpen, setLostCompassJournalOpen] = useState(false);
  const [lostCompassState, setLostCompassState] = useState<LostCompassQuestState>(() => {
    try {
      const raw = window.localStorage.getItem('catenglish_lost_compass_v1');
      return raw ? sanitizeLostCompassState(JSON.parse(raw)) : createInitialLostCompassState();
    } catch {
      return createInitialLostCompassState();
    }
  });
  const latestLostCompassRef = useRef<LostCompassQuestState>(lostCompassState);
  latestLostCompassRef.current = lostCompassState;
  const compassToastTimerRef = useRef<number | null>(null);
  const [qualityTier, setQualityTier] = useState<MeowlandQualityTier>(() => {
    try {
      const saved = window.localStorage.getItem('catenglish_meowland_quality_v1');
      if (saved === 'low' || saved === 'balanced' || saved === 'high') return saved;
    } catch {
      // ignore storage errors
    }
    return detectDefaultQualityTier({
      hardwareConcurrency: typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : 4,
      isNarrowViewport: typeof window !== 'undefined' ? window.innerWidth < 768 : false,
    });
  });

  const persistLostCompass = useCallback((next: LostCompassQuestState) => {
    latestLostCompassRef.current = next;
    setLostCompassState(next);
    try {
      window.localStorage.setItem('catenglish_lost_compass_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleCycleQualityTier = () => {
    setQualityTier((cur) => {
      const next: MeowlandQualityTier =
        cur === 'low' ? 'balanced' : cur === 'balanced' ? 'high' : 'low';
      try {
        window.localStorage.setItem('catenglish_meowland_quality_v1', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const showCompassToast = useCallback((msg: string, durationMs = 3400) => {
    setQuestToast(msg);
    setFullscreenCoachNote(msg);
    if (compassToastTimerRef.current !== null) {
      window.clearTimeout(compassToastTimerRef.current);
    }
    compassToastTimerRef.current = window.setTimeout(() => {
      setQuestToast(null);
      compassToastTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (compassToastTimerRef.current !== null) {
        window.clearTimeout(compassToastTimerRef.current);
      }
    };
  }, []);

  const [activeToolSheet, setActiveToolSheet] = useState<MeowlandToolSheet | null>(() => {
    if (typeof window !== 'undefined') {
      const roomParam = new URLSearchParams(window.location.search).get('room');
      if (roomParam && sanitizeRoomId(roomParam)) {
        return 'friends';
      }
    }
    return null;
  });
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [micFallbackNote, setMicFallbackNote] = useState<string | null>(null);
  const [fullscreenCoachNote, setFullscreenCoachNote] = useState<string | null>(null);

  // Grand Open World: District Jump, City Quests, Minimap, Inventory & Friends
  const [focusDestination, setFocusDestination] = useState<{
    pos: Vec3Town;
    yaw?: number;
    nonce: number;
  } | null>(null);
  const worldContainerRef = useRef<HTMLDivElement | null>(null);
  const landDockRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const roundHubsRef = useRef<HTMLDivElement | null>(null);
  const windowedMoreRef = useRef<HTMLDivElement | null>(null);
  const nativeFullscreenActiveRef = useRef(false);
  const [playerYaw, setPlayerYaw] = useState(0);
  const [inventoryState, setInventoryState] = useState<MeowlandLocalInventoryState>(() => {
    const synced = syncShopInventoryToMeowlandState(loadInventoryState(), progress);
    saveInventoryState(synced);
    return synced;
  });
  const latestInventoryRef = useRef<MeowlandLocalInventoryState>(inventoryState);
  latestInventoryRef.current = inventoryState;
  useEffect(() => {
    setInventoryState((prev) => {
      const next = syncShopInventoryToMeowlandState(prev, progress);
      if (next === prev) return prev;
      saveInventoryState(next);
      return next;
    });
  }, [progress.ownedToyIds, progress.ownedDecorIds]);
  const persistedMeowland = useMemo(() => ensureMeowlandProgress(progress), [progress]);
  const [fallbackMeowland, setFallbackMeowland] = useState<MeowlandProgressState>(
    () => persistedMeowland
  );
  const meowlandState = onUpdateMeowlandProgress ? persistedMeowland : fallbackMeowland;
  const latestMeowlandRef = useRef<MeowlandProgressState>(meowlandState);
  latestMeowlandRef.current = meowlandState;
  const mutateMeowland = useCallback(
    (updater: (prev: MeowlandProgressState) => MeowlandProgressState): MeowlandProgressState => {
      const next = updater(latestMeowlandRef.current);
      latestMeowlandRef.current = next;
      if (onUpdateMeowlandProgress) {
        onUpdateMeowlandProgress(updater);
      } else {
        setFallbackMeowland(next);
      }
      return next;
    },
    [onUpdateMeowlandProgress]
  );

  const scavengerState = meowlandState.scavenger;
  const cityQuests = meowlandState.cityQuests;
  const completedFavorHotspots = meowlandState.completedFavorHotspots;

  const [celebrationFxRequest, setCelebrationFxRequest] = useState<{
    pos: Vec3Town;
    nonce: number;
  } | null>(null);
  const [nearInteractTarget, setNearInteractTarget] = useState<InteractableCatTarget | null>(null);
  const [activeInteractCard, setActiveInteractCard] = useState<ResolvedCatInteraction | null>(null);
  const [activeNpcDialogue, setActiveNpcDialogue] = useState<{
    profile: NpcDialogueProfile;
    target: InteractableCatTarget | null;
    selectedChoice: NpcRoleplayChoice | null;
    favorFulfilled: boolean;
  } | null>(null);
  const [signCustomText, setSignCustomText] = useState('Purr-fect English!');
  const [propFeedback, setPropFeedback] = useState<string | null>(null);
  const [questCefrFilter, setQuestCefrFilter] = useState<
    'all' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
  >('all');
  const [quickCheckFeedback, setQuickCheckFeedback] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [friendChatInput, setFriendChatInput] = useState('');
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [questToast, setQuestToast] = useState<string | null>(null);
  const [chestRewardPopup, setChestRewardPopup] = useState<{
    chestId: string;
    chestLabel: string;
    outcome: OpenChestOutcome;
  } | null>(null);

  // Archipelago Islands & Ferry State (restored from persisted meowlandProgress.archipelago)
  const [activeIslandId, setActiveIslandId] = useState<ArchipelagoIslandId>(
    () => persistedMeowland.archipelago?.currentIslandId ?? 'lighthouse-port'
  );
  const [voyageRequest, setVoyageRequest] = useState<{
    fromId: ArchipelagoIslandId;
    toId: ArchipelagoIslandId;
    nonce: number;
  } | null>(null);
  // A completed/cancelled request is cleared, but its identity must never be reused.
  // The mounted stage remembers the last processed nonce.
  const voyageNonceRef = useRef(0);
  const [isVoyaging, setIsVoyaging] = useState(false);
  const [archipelagoModalOpen, setArchipelagoModalOpen] = useState(false);
  const [archipelagoFocusIslandId, setArchipelagoFocusIslandId] =
    useState<ArchipelagoIslandId | null>(null);

  const activeIslandPuzzle = useMemo(
    () => (activeIslandId !== 'lighthouse-port' ? getIslandPuzzleSpec(activeIslandId) : null),
    [activeIslandId]
  );
  const canOpenClueDrawer = activeIslandId === 'compass-atoll' || Boolean(activeIslandPuzzle);

  useEffect(() => {
    if (selectedLocationId !== 'grand-world' || !canOpenClueDrawer) {
      setLostCompassJournalOpen(false);
    }
  }, [canOpenClueDrawer, selectedLocationId]);

  useEffect(() => {
    if (selectedLocationId !== 'grand-world' || !canOpenClueDrawer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setLostCompassJournalOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canOpenClueDrawer, selectedLocationId]);

  const touchVectorRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const recognitionRef = useRef<TownSpeechRecognitionLike | null>(null);
  const runCommandRef = useRef<(rawText: string) => Promise<void>>(async () => {});
  const lastDistrictSentRef = useRef<string | null>(null);
  const msgSeqRef = useRef(1);
  const nextMsgId = () => {
    msgSeqRef.current += 1;
    return `town-msg-${msgSeqRef.current}`;
  };

  const speechCtor = useMemo<TownSpeechCtor | null>(() => {
    if (typeof window === 'undefined') return null;
    const win = window as unknown as {
      SpeechRecognition?: TownSpeechCtor;
      webkitSpeechRecognition?: TownSpeechCtor;
    };
    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
  }, []);
  const micSupported = Boolean(speechCtor);

  const [messages, setMessages] = useState<ChatMessageItem[]>(() =>
    selectedLocationId === 'grand-world'
      ? [
          {
            id: 'town-msg-init',
            role: 'coach',
            text: `Welcome to ${GRAND_WORLD_SPEC.title} (${GRAND_WORLD_SPEC.level})! Join your friend room or type "${GRAND_WORLD_SPEC.suggestedCommands[0]}".`,
          },
        ]
      : []
  );

  const completedIds = progress.townCompletedChallengeIds ?? [];
  const visitedIds = progress.townVisitedLandmarks ?? [];
  const equippedOutfits = useMemo(
    () => resolveEffectiveEquippedOutfits(progress),
    [progress]
  );

  // Local role-only render; normal multiplayer payload below stays unchanged.
  const renderedOutfits = useMemo(() => ownerAppearance?.outfits??(architectEquipped ? [OWNER_ARCHITECT_ID] : equippedOutfits),[ownerAppearance,architectEquipped,equippedOutfits]);
  const mp = useGrandWorldMultiplayer({
    enabled: selectedLocationId === 'grand-world',
    nickname: guestNickname ?? 'CatExplorer',
    catPersona: progress.activeCatPersona ?? 'classic',
    equippedOutfits:architectEquipped?[OWNER_ARCHITECT_ID]:equippedOutfits,
    professorAccessories: Boolean(progress.professorAccessories),
    equippedItemId: selectedLocationId === 'grand-world' ? inventoryState.equippedItemId : null,
    onAwardMultiplayerReward: (xp, coinsReward) => {
      onAwardBonusProgress?.(xp > 0 ? xp : 10, coinsReward);
      onMeow('happy');
    },
    onCoopQuestUpdate: (payload) => {
      if (payload.newlyCompletedQuests.length > 0) {
        const q = payload.newlyCompletedQuests[0];
        onCompleteTownChallenge(`gw-${q.id}`, q.coinReward);
        onMeow('happy');
        const who = payload.actorNickname ? `${payload.actorNickname} & Friends` : 'Friends';
        const msg = `Co-Op Quest (${who}): ${q.title}! +${q.coinReward} Coins!`;
        setQuestToast(msg);
        setFullscreenCoachNote(msg);
        window.setTimeout(() => setQuestToast(null), 5000);
      } else if (payload.newlyCompletedSteps.length > 0 && payload.actorNickname) {
        const msg = `${payload.actorNickname} helped advance a Co-Op Quest step!`;
        setQuestToast(msg);
        window.setTimeout(() => setQuestToast(null), 3200);
      }
    },
    onIncomingSocialInteract: (interaction) => {
      onMeow('happy');
      const note = `${interaction.actorName} shared "${interaction.actionLabel}" with you! +5 Coins`;
      setPhysicsNote(note);
      setFullscreenCoachNote(note);
      setQuestToast(note);
      window.setTimeout(() => setQuestToast(null), 3800);
    },
    onBuddyReachWaypoint: (buddyPos) => {
      if (selectedLocationId !== 'grand-world') return;
      const curQuests = latestMeowlandRef.current.cityQuests;
      const res = evaluateCityQuestProgress(curQuests, { pos: buddyPos });
      if (
        res.newlyCompletedSteps.length === 0 &&
        res.newlyCompletedQuests.length === 0 &&
        res.next.visitedDistrictIds.length === curQuests.visitedDistrictIds.length
      ) {
        return;
      }
      mutateMeowland((m) => ({
        ...m,
        cityQuests: evaluateCityQuestProgress(m.cityQuests, { pos: buddyPos }).next,
      }));
      if (res.newlyCompletedQuests.length > 0) {
        const q = res.newlyCompletedQuests[0];
        onCompleteTownChallenge(`gw-${q.id}`, q.coinReward);
        onMeow('happy');
        setQuestToast(`Buddy Co-Op Quest Complete: ${q.title}! +${q.coinReward}c`);
        window.setTimeout(() => setQuestToast(null), 4600);
      }
    },
  });

  const roomConnected=mp.connectionState==='connected';
  const roomPending=Boolean(mp.activeRoomId)||mp.connectionState==='connecting'||mp.connectionState==='reconnecting';
  const roomVerified=roomConnected&&isVerifiedRoomAdmin(mp.selfServerPlayer);
  const localOwnerAppearance=(!roomConnected&&!roomPending||roomVerified)?ownerAppearance:undefined;
  const serverOutfits=visibleRoomOutfits(mp.selfServerPlayer);
  // Exclusive regalia remains server-attested online; other owner visuals are local only.
  const liveRoomOutfits=roomConnected?(localOwnerAppearance&&roomVerified&&!architectEquipped?localOwnerAppearance.outfits:serverOutfits):roomPending?equippedOutfits:renderedOutfits;
  const showArchitectBadge=mp.connectionState==='connected'?isVerifiedRoomAdmin(mp.selfServerPlayer)&&liveRoomOutfits.includes(OWNER_ARCHITECT_ID):architectEquipped&&!mp.activeRoomId;
  const selfModerationRef=useRef(mp.selfServerPlayer);selfModerationRef.current=mp.selfServerPlayer;
  const roomJailedNow=useCallback(()=>isJailed(selfModerationRef.current),[]);
  const roomMutedNow=useCallback(()=>isRoomMuted(selfModerationRef.current),[]);
  useEffect(()=>{
    if(!roomJailedNow())return;
    touchVectorRef.current.x=0;touchVectorRef.current.z=0;
    recognitionRef.current?.abort();setIsListeningMic(false);
    setIsVoyaging(false);setVoyageRequest(null);setOpenSeaHelmMode('land');
    setActiveSeaEvent(null);setArchipelagoModalOpen(false);setActiveTrialId(null);
    setCommandRequest(null);setVoiceCommandRequest(null);setFocusDestination(null);
  },[mp.selfServerPlayer?.jailUntilMs,roomJailedNow]);
  const advanceCityQuests = useCallback(
    (input: CityQuestEvalInput) => {
      if (selectedLocationId !== 'grand-world'||roomJailedNow()) return;

      // Sync non-move quest actions to the live multiplayer room so friends advance together
      if (
        mp.connectionState === 'connected' &&
        (input.completedHotspotId ||
          input.commandTargetId ||
          input.passedPortalId ||
          input.standingOnSurfaceId ||
          input.completedCheckId)
      ) {
        mp.reportCoopQuestAction(input);
      }

      const curQuests = latestMeowlandRef.current.cityQuests;
      const res = evaluateCityQuestProgress(curQuests, input);
      if (
        res.newlyCompletedSteps.length === 0 &&
        res.newlyCompletedQuests.length === 0 &&
        res.next.visitedDistrictIds.length === curQuests.visitedDistrictIds.length
      ) {
        return;
      }

      mutateMeowland((m) => ({
        ...m,
        cityQuests: evaluateCityQuestProgress(m.cityQuests, input).next,
      }));

      if (mp.connectionState !== 'connected') {
        if (res.newlyCompletedQuests.length > 0) {
          const q = res.newlyCompletedQuests[0];
          onCompleteTownChallenge(`gw-${q.id}`, q.coinReward);
          onMeow('happy');
          const msg = `City Quest Complete: ${q.title}! +${q.coinReward} Coins & +${q.xpReward} XP!`;
          setQuestToast(msg);
          setFullscreenCoachNote(msg);
          window.setTimeout(() => setQuestToast(null), 4800);
        } else if (res.newlyCompletedSteps.length > 0) {
          const step = res.newlyCompletedSteps[0];
          setQuestToast(`Quest step done: ${step.label}`);
          window.setTimeout(() => setQuestToast(null), 3200);
        }
      }
    },
    [mp, mutateMeowland, onCompleteTownChallenge, onMeow, selectedLocationId]
  );

  // Render 3D diorama thumbnails once for the Grand Open World + standalone Location Hub cards
  useEffect(() => {
    const generated = getCatTownThumbnailSet([GRAND_WORLD_SPEC, ...TOWN_LOCATIONS]);
    if (Object.keys(generated).length > 0) {
      setThumbnails(generated);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/cat-town/status')
      .then((res) => (res.ok ? res.json() : { geminiEnabled: false }))
      .then((data: { geminiEnabled?: boolean }) => {
        if (!cancelled) {
          setGeminiEnabled(Boolean(data?.geminiEnabled));
        }
      })
      .catch(() => {
        if (!cancelled) setGeminiEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tryRequestNativeFullscreen = useCallback((el: HTMLElement | null) => {
    requestFullscreenSync(el, {
      onNativeEntered: () => {
        nativeFullscreenActiveRef.current = true;
      },
      onNativeRejected: () => {
        nativeFullscreenActiveRef.current = false;
      },
    });
  }, []);

  const tryExitNativeFullscreen = useCallback(() => {
    exitFullscreenSync(
      typeof document !== 'undefined' ? document : null,
      worldContainerRef.current
    );
    nativeFullscreenActiveRef.current = false;
  }, []);

  // Sync browser native fullscreen exit (e.g. Esc or OS gesture) across standard & webkit events
  useEffect(() => {
    return subscribeFullscreenChange(() => {
      const active =
        Boolean(worldContainerRef.current) &&
        getFullscreenElement() === worldContainerRef.current;
      if (!active && nativeFullscreenActiveRef.current) {
        nativeFullscreenActiveRef.current = false;
        setIsFullscreen(false);
      } else if (active) {
        nativeFullscreenActiveRef.current = true;
        setIsFullscreen(true);
      }
    });
  }, []);

  // Notify App shell when Meowland enters/exits fullscreen so TopNav/SiteFooter stay hidden
  useEffect(() => {
    onFullscreenChange?.(Boolean(isFullscreen && activeLocationSpec));
    return () => {
      onFullscreenChange?.(false);
    };
  }, [activeLocationSpec, isFullscreen, onFullscreenChange]);

  // Lock page scroll while immersed in full-screen Meowland view
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!(isFullscreen && activeLocationSpec)) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow === 'hidden' ? '' : prevOverflow;
    };
  }, [activeLocationSpec, isFullscreen]);

  // Escape closes open drawers first, then exits full-screen mode when no word popover is open
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const popoverOpen = Boolean(document.querySelector('[data-testid="word-lookup-popover"]'));
        if (popoverOpen) {
          if (getFullscreenElement() === worldContainerRef.current) {
            e.preventDefault();
          }
          return;
        }
        if (activeToolSheet) {
          setActiveToolSheet(null);
          return;
        }
        setIsFullscreen(false);
        tryExitNativeFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeToolSheet, isFullscreen, tryExitNativeFullscreen]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const enterLocation = useCallback(
    (locId: TownLocationId, options?: { fullscreen?: boolean }) => {
      const spec = getLocationSpec(locId);
      const launchFullscreen = options?.fullscreen ?? true;
      recognitionRef.current?.abort();
      setIsListeningMic(false);
      setInterimTranscript('');
      setMicFallbackNote(null);
      setSelectedLocationId(locId);
      setIsFullscreen(launchFullscreen);
      setActiveToolSheet(null);
      setDockCollapsed(false);
      setDpadOpen(false);
      if (launchFullscreen) {
        tryRequestNativeFullscreen(worldContainerRef.current);
      }
      const savedIslandId: ArchipelagoIslandId =
        locId === 'grand-world'
          ? (latestMeowlandRef.current.archipelago?.currentIslandId ?? 'lighthouse-port')
          : 'lighthouse-port';
      const entrySpawn =
        locId === 'grand-world' && savedIslandId !== 'lighthouse-port'
          ? getArchipelagoIslandSpec(savedIslandId).spawnPos
          : spec.spawn.position;
      setCatPos({ ...entrySpawn });
      setCompanionPositions(spec.hotspots.map((hs) => hs.npcPos));
      setLastExecutedCommand(null);
      setLastVoicePlan(null);
      setVoiceActiveStep(null);
      setVoiceCorrection(null);
      setVoiceSuccessBanner(null);
      setFullscreenCoachNote(null);
      setPhysicsNote(null);
      setNearInteractTarget(null);
      setActiveInteractCard(null);
      setPropFeedback(null);
      setCommandRequest(null);
      setVoiceCommandRequest(null);
      setActiveIslandId(savedIslandId);
      setVoyageRequest(null);
      setIsVoyaging(false);
      setArchipelagoModalOpen(false);
      setArchipelagoFocusIslandId(null);
      setResetNonce((n) => n + 1);
      touchVectorRef.current = { x: 0, z: 0 };

      const firstUnfinished =
        spec.hotspots.find((h) => !completedIds.includes(h.id)) ?? spec.hotspots[0] ?? null;
      setActiveHotspot(firstUnfinished);
      setMessages([
        {
          id: nextMsgId(),
          role: 'coach',
          text: `Welcome to ${spec.title} (${spec.level})! Speak into the mic or type "${spec.suggestedCommands[0]}".`,
        },
      ]);
      onVisitLandmark(locId);
      onMeow('curious');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [completedIds, onMeow, onVisitLandmark, tryRequestNativeFullscreen]
  );

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        tryRequestNativeFullscreen(worldContainerRef.current);
      } else {
        tryExitNativeFullscreen();
      }
      return next;
    });
  }, [tryExitNativeFullscreen, tryRequestNativeFullscreen]);

  const exitToHub = useCallback(() => {
    if (selectedLocationId === 'grand-world' && activeIslandId !== 'lighthouse-port') {
      const notice = t('archipelago.onIslandNotice');
      setPhysicsNote(notice);
      setFullscreenCoachNote(notice);
      setQuestToast(notice);
      window.setTimeout(() => setQuestToast(null), 2800);
      return;
    }
    recognitionRef.current?.abort();
    setIsListeningMic(false);
    setInterimTranscript('');
    touchVectorRef.current = { x: 0, z: 0 };
    tryExitNativeFullscreen();
    setIsFullscreen(false);
    setActiveToolSheet(null);
    setDpadOpen(false);
    setDockCollapsed(false);
    setNearInteractTarget(null);
    setActiveInteractCard(null);
    setActiveNpcDialogue(null);
    setPropFeedback(null);
    setVoyageRequest(null);
    setIsVoyaging(false);
    setArchipelagoModalOpen(false);
    setSelectedLocationId(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeIslandId, selectedLocationId, t, tryExitNativeFullscreen]);

  const coachPromptState = useMemo(
    () =>
      getContextualCoachPrompt(
        catPos,
        completedIds,
        selectedLocationId ?? undefined
      ),
    [catPos, completedIds, selectedLocationId]
  );

  const voiceLevel = useMemo(() => resolveVoiceChallengeLevel(progress), [progress]);
  const voiceChallenges = useMemo(
    () =>
      activeLocationSpec
        ? getSuggestedVoiceChallenges(activeLocationSpec.id, voiceLevel)
        : [],
    [activeLocationSpec, voiceLevel]
  );
  const activeVoiceChallenge = useMemo(() => {
    if (voiceChallenges.length === 0) return null;
    const solvedVoice = new Set([
      ...meowlandState.completedVoiceChallengeIds,
      ...completedIds,
    ]);
    return (
      voiceChallenges.find((vc) => !solvedVoice.has(vc.id)) ?? voiceChallenges[0]
    );
  }, [completedIds, meowlandState.completedVoiceChallengeIds, voiceChallenges]);

  const handleSampleState = useCallback(
    (sample: CatTownStageSample) => {
      setCatPos(sample.pos);
      setPlayerYaw(sample.yaw);
      if (sample.companionPositions && sample.companionPositions.length > 0) {
        setCompanionPositions(sample.companionPositions);
      }
      if (sample.locationId === 'grand-world') {
        const curDistrict = getGrandWorldDistrictAt(sample.pos).id;
        if (curDistrict !== lastDistrictSentRef.current) {
          lastDistrictSentRef.current = curDistrict;
          advanceCityQuests({ pos: sample.pos });
        }
      }
      if (sample.nearbyHotspotId && activeLocationSpec) {
        const hs = activeLocationSpec.hotspots.find((h) => h.id === sample.nearbyHotspotId);
        if (hs && hs.id !== activeHotspot?.id) {
          setActiveHotspot(hs);
        }
      }
    },
    [activeHotspot?.id, activeLocationSpec, advanceCityQuests]
  );

  const updateInventory = useCallback(
    (updater: (prev: MeowlandLocalInventoryState) => MeowlandLocalInventoryState) => {
      setInventoryState((prev) => {
        const next = updater(prev);
        latestInventoryRef.current = next;
        saveInventoryState(next);
        return next;
      });
    },
    []
  );

  const handleCollectPickup = useCallback(
    (pickupId: string) => {
      if(roomJailedNow())return;
      const res = collectWorldPickup(latestInventoryRef.current, pickupId, Date.now());
      if (res.item) {
        latestInventoryRef.current = res.state;
        saveInventoryState(res.state);
        setInventoryState(res.state);
        onSyncMeowlandUnlockToShop?.({ itemId: res.item.id });
        onMeow('happy');
        onAwardBonusProgress?.(8, 3);
        const msg = `Picked up ${res.item.icon} ${res.item.name}! (+3 Coins)`;
        setPhysicsNote(msg);
        setFullscreenCoachNote(msg);
      }
    },
    [onAwardBonusProgress, onMeow, onSyncMeowlandUnlockToShop]
  );

  const handleCollectTrinket = useCallback(
    (trinketId: string) => {
      if(roomJailedNow())return;
      const prev = latestMeowlandRef.current.scavenger;
      const res = collectScavengerTrinket(prev, trinketId);
      if (res.trinket) {
        if (res.newlyFound) {
          mutateMeowland((m) => ({
            ...m,
            scavenger: collectScavengerTrinket(m.scavenger, trinketId).nextState,
          }));
          onAwardBonusProgress?.(res.xpAwarded, res.coinsAwarded);
          onMeow('happy');
          onSpeak(res.trinket.foundSentence);
          setCelebrationFxRequest((prevFx) => ({
            pos: res.trinket!.pos,
            nonce: (prevFx?.nonce ?? 0) + 1,
          }));
          const foundCount = res.nextState.foundTrinketIds.length;
          const banner = res.completedAllNow
            ? `Found all ${MEOWLAND_SCAVENGER_TRINKETS.length} Meowland Trinkets! +${res.coinsAwarded} Coins!`
            : `Found ${res.trinket.icon} ${res.trinket.name} (${foundCount}/${MEOWLAND_SCAVENGER_TRINKETS.length})! +${res.coinsAwarded}c`;
          setQuestToast(banner);
          setPhysicsNote(banner);
          setFullscreenCoachNote(banner);
          window.setTimeout(() => setQuestToast(null), 4800);
          advanceCityQuests({ pos: res.trinket.pos });
        }
        mp.reportScavengerCollect(trinketId);
      }
    },
    [advanceCityQuests, mp, mutateMeowland, onAwardBonusProgress, onMeow, onSpeak]
  );

  const handleOpenWorldChest = useCallback(
    (chestId: string) => {
      if(roomJailedNow())return;
      const spawn = getMeowlandChestSpawn(chestId);
      const outcome = onOpenChest
        ? onOpenChest(chestId)
        : (() => {
            const res = openWorldChestInProgress(
              { ...progress, meowlandProgress: latestMeowlandRef.current },
              { chestId, chestKind: spawn?.kind ?? 'common' }
            );
            if (res.opened && res.nextProgress.meowlandProgress) {
              mutateMeowland(() => res.nextProgress.meowlandProgress!);
            }
            return res;
          })();
      if (!outcome || !outcome.opened || !outcome.roll) return;
      playCorrectSound(progress.soundEnabled);
      onMeow('happy');
      setCelebrationFxRequest((prevFx) => ({
        pos: spawn?.pos ?? catPos,
        nonce: (prevFx?.nonce ?? 0) + 1,
      }));
      const banner = t('chest.worldBanner', {
        coins: outcome.awardedCoins,
        item: outcome.roll.item.name,
      });
      setChestRewardPopup({
        chestId,
        chestLabel: spawn?.label ?? 'Meowland Chest',
        outcome,
      });
      setQuestToast(banner);
      setPhysicsNote(banner);
      setFullscreenCoachNote(banner);
      window.setTimeout(() => setQuestToast(null), 4500);
    },
    [catPos, mutateMeowland, onMeow, onOpenChest, progress, t]
  );

  const handleSelectHintTrinket = useCallback(
    (trinketId: string) => {
      mutateMeowland((m) => ({
        ...m,
        scavenger: {
          ...m.scavenger,
          activeHintTrinketId: trinketId,
        },
      }));
    },
    [mutateMeowland]
  );

  const handleEquipItem = useCallback(
    (itemId: MeowlandItemId) => {
      updateInventory((prev) => {
        const count = prev.ownedItemCounts[itemId] ?? 0;
        if (count <= 0) return prev;
        return {
          ...prev,
          equippedItemId: prev.equippedItemId === itemId ? null : itemId,
        };
      });
    },
    [updateInventory]
  );

  const handleBuyItem = useCallback(
    (itemId: MeowlandItemId) => {
      const spec = MEOWLAND_ITEMS.find((i) => i.id === itemId);
      if (!spec) return;
      if (onSpendCoins && !onSpendCoins(spec.price)) {
        setPropFeedback(`Need ${spec.price} Coins for ${spec.name}. Solve challenges or quests!`);
        return;
      }
      updateInventory((prev) => ({
        ...prev,
        ownedItemCounts: {
          ...prev.ownedItemCounts,
          [itemId]: Math.min(9, (prev.ownedItemCounts[itemId] ?? 0) + 1),
        },
        equippedItemId: itemId,
      }));
      onSyncMeowlandUnlockToShop?.({ itemId });
      onMeow('happy');
      setPropFeedback(`Bought & equipped ${spec.icon} ${spec.name}!`);
    },
    [onMeow, onSpendCoins, onSyncMeowlandUnlockToShop, updateInventory]
  );

  const handleBuyPlaceable = useCallback(
    (propId: MeowlandPlaceableId) => {
      const spec = getPlaceableSpec(propId);
      if (inventoryState.ownedPlaceables.includes(propId)) {
        updateInventory((prev) => ({ ...prev, selectedPlaceableId: propId }));
        onSyncMeowlandUnlockToShop?.({ placeableId: propId });
        return;
      }
      if (onSpendCoins && !onSpendCoins(spec.price)) {
        setPropFeedback(`Need ${spec.price} Coins to unlock ${spec.name}.`);
        return;
      }
      updateInventory((prev) => ({
        ...prev,
        ownedPlaceables: [...prev.ownedPlaceables, propId],
        selectedPlaceableId: propId,
      }));
      onSyncMeowlandUnlockToShop?.({ placeableId: propId });
      onMeow('happy');
      setPropFeedback(`Unlocked ${spec.icon} ${spec.name}! Tap "Place Prop" to set it in the city.`);
    },
    [inventoryState.ownedPlaceables, onMeow, onSpendCoins, onSyncMeowlandUnlockToShop, updateInventory]
  );

  const handlePlaceSelectedProp = useCallback(() => {
      if(roomJailedNow())return;
    const propId = inventoryState.selectedPlaceableId;
    if (!inventoryState.ownedPlaceables.includes(propId)) {
      setPropFeedback('Unlock this prop in your Bag & Market first.');
      return;
    }
    const validation = validatePropPlacement({
      playerPos: catPos,
      playerYaw,
      propType: propId,
      locationId: 'grand-world',
      existingProps: mp.placedProps,
      customText: signCustomText,
    });
    if (!validation.ok) {
      setPropFeedback(validation.reason);
      return;
    }
    mp.placeWorldProp(propId, validation.pos, validation.yaw, validation.sanitizedText);
    advanceCityQuests({ placedPropType: propId });
    const spec = getPlaceableSpec(propId);
    onAwardBonusProgress?.(12, 4);
    onMeow('happy');
    onSpeak(spec.phrase);
    setPropFeedback(`Placed ${spec.icon} ${spec.name}! (+12 XP & +4 Coins)`);
  }, [
    advanceCityQuests,
    catPos,
    inventoryState.ownedPlaceables,
    inventoryState.selectedPlaceableId,
    mp,
    onAwardBonusProgress,
    onMeow,
    onSpeak,
    playerYaw,
    signCustomText,
  ]);

  const handleTriggerCatInteraction = useCallback(
    (explicitTarget?: InteractableCatTarget | null, overrideItemId?: MeowlandItemId | null) => {
      if(roomJailedNow()||roomMutedNow())return;
      const target = explicitTarget ?? nearInteractTarget;
      if (!target) return;
      const activeItem = overrideItemId !== undefined ? overrideItemId : inventoryState.equippedItemId;
      const resolved = resolveCatInteractionPrompt(activeItem, target);
      setActiveInteractCard(resolved);
      mp.sendSocialInteract({
        targetId: target.id,
        targetName: target.name,
        itemId: resolved.itemId,
        actionLabel: resolved.actionLabel,
        verb: resolved.verb,
        fxKind: resolved.fxKind,
        pos: target.pos,
      });
      advanceCityQuests({
        interactionVerb: resolved.verb,
        completedHotspotId: target.hotspotId ?? null,
        catCareTriggered: Boolean(resolved.itemId),
      });

      let extraFavorCoins = 0;
      let extraFavorXp = 0;
      let favorText: string | null = null;
      if (target.kind === 'npc' && target.hotspotId) {
        const profile = getNpcDialogueProfile(target.hotspotId, target.name);
        if (
          resolved.itemId === profile.favoriteItemId &&
          !latestMeowlandRef.current.completedFavorHotspots.includes(target.hotspotId)
        ) {
          extraFavorCoins = profile.favorBonusCoins;
          extraFavorXp = profile.favorBonusXp;
          favorText = profile.favorThanks;
          mutateMeowland((m) =>
            m.completedFavorHotspots.includes(target.hotspotId!)
              ? m
              : {
                  ...m,
                  completedFavorHotspots: [...m.completedFavorHotspots, target.hotspotId!],
                }
          );
          setCelebrationFxRequest((prevFx) => ({
            pos: target.pos,
            nonce: (prevFx?.nonce ?? 0) + 1,
          }));
        }
        setActiveNpcDialogue((prev) =>
          prev && prev.profile.hotspotId === target.hotspotId
            ? { ...prev, favorFulfilled: prev.favorFulfilled || extraFavorCoins > 0 }
            : prev
        );
      }

      const totalXp = resolved.xpReward + extraFavorXp;
      const totalCoins = resolved.coinReward + extraFavorCoins;
      onAwardBonusProgress?.(totalXp, totalCoins);
      onMeow('happy');
      onSpeak(favorText ?? resolved.sentence, { role: 'friend', speakerName: target.name });
      const banner = favorText
        ? `${target.name}: "${favorText}" (+${totalCoins} Coins!)`
        : `${resolved.actionLabel} with ${target.name}! +${totalCoins} Coins`;
      setPhysicsNote(banner);
      setFullscreenCoachNote(banner);
      if (favorText) {
        setQuestToast(`Favor Complete with ${target.name}! +${totalCoins}c`);
        window.setTimeout(() => setQuestToast(null), 4400);
      }
      updateInventory((prev) => ({
        ...prev,
        completedInteractionCount: prev.completedInteractionCount + 1,
      }));
    },
    [
      advanceCityQuests,
      inventoryState.equippedItemId,
      mp,
      mutateMeowland,
      nearInteractTarget,
      onAwardBonusProgress,
      onMeow,
      onSpeak,
      updateInventory,
    ]
  );

  const handlePhysicsEvent = useCallback(
    (events: CatPhysicsEvents) => {
      if(roomJailedNow())return;
      if (events.passedThroughPortalId) {
        advanceCityQuests({ passedPortalId: events.passedThroughPortalId });
        const note = `Walked cleanly through ${events.passedThroughPortalLabel ?? events.passedThroughPortalId}.`;
        setPhysicsNote(note);
        setFullscreenCoachNote(note);
        if (activeLocationSpec) {
          const matchedHs = activeLocationSpec.hotspots.find(
            (h) => h.targetId === events.passedThroughPortalId && h.prepositionTag === 'through'
          );
          if (matchedHs) {
            const res = onCompleteTownChallenge(matchedHs.id, matchedHs.coinReward);
            advanceCityQuests({ completedHotspotId: matchedHs.id });
            if (!res.alreadyCompleted && res.awardedCoins > 0) {
              onMeow('happy');
              const winMsg = `${note} +${res.awardedCoins} Coins!`;
              setFullscreenCoachNote(winMsg);
              setPhysicsNote(winMsg);
            }
          }
        }
        return;
      }

      if (events.justLanded && events.standingOnSurfaceId) {
        advanceCityQuests({ standingOnSurfaceId: events.standingOnSurfaceId });
        const note = `Landed on ${events.standingOnLabel ?? events.standingOnSurfaceId}.`;
        setPhysicsNote(note);
        if (activeLocationSpec) {
          const matchedHs = activeLocationSpec.hotspots.find(
            (h) =>
              h.targetId === events.standingOnSurfaceId &&
              (h.prepositionTag === 'onto' || h.prepositionTag === 'up')
          );
          if (matchedHs) {
            const res = onCompleteTownChallenge(matchedHs.id, matchedHs.coinReward);
            advanceCityQuests({ completedHotspotId: matchedHs.id });
            if (!res.alreadyCompleted && res.awardedCoins > 0) {
              onMeow('happy');
              const winMsg = `${note} Challenge solved! +${res.awardedCoins} Coins.`;
              setFullscreenCoachNote(winMsg);
              setPhysicsNote(winMsg);
            }
          }
        }
        return;
      }

      if (events.blockedByCatId) {
        setPhysicsNote('Stepping around companion cat.');
      }
    },
    [activeLocationSpec, advanceCityQuests, onCompleteTownChallenge, onMeow]
  );

  const handleSelectHotspot = useCallback(
    (hotspot: TownHotspot) => {
      if(roomJailedNow())return;
      setActiveHotspot(hotspot);
      onSpeak(hotspot.sentence);
    },
    [onSpeak]
  );

  const handlePropClick = useCallback(
    (targetId: TownTargetId) => {
      if(roomJailedNow())return;
      advanceCityQuests({ commandTargetId: targetId });
      if (!activeLocationSpec) return;
      const hs = activeLocationSpec.hotspots.find((h) => h.targetId === targetId);
      if (hs) {
        setActiveHotspot(hs);
      }
    },
    [activeLocationSpec, advanceCityQuests]
  );

  const handleNpcInteract = useCallback(
    (hotspot: TownHotspot) => {
      if(roomJailedNow())return;
      setActiveHotspot(hotspot);
      onMeow('friendly');
      const profile = getNpcDialogueProfile(
        hotspot.id,
        hotspot.npcName ?? hotspot.title,
        hotspot.sentence
      );
      const specIdx = activeLocationSpec?.hotspots.findIndex((h) => h.id === hotspot.id) ?? -1;
      const islandIdx =
        specIdx >= 0
          ? specIdx
          : getArchipelagoIslandSpec(activeIslandId).npcs.findIndex(
              (n) => n.hotspotId === hotspot.id
            );
      const npcTarget: InteractableCatTarget = {
        id: `npc:${hotspot.id}:${Math.max(0, islandIdx)}`,
        name: profile.npcName,
        kind: 'npc',
        pos: { ...hotspot.npcPos },
        hotspotId: hotspot.id,
      };
      setActiveNpcDialogue({
        profile,
        target: npcTarget,
        selectedChoice: null,
        favorFulfilled: completedFavorHotspots.includes(hotspot.id),
      });
      const line = `${profile.npcName}: ${profile.greeting}`;
      setPhysicsNote(line);
      setFullscreenCoachNote(line);
      onSpeak(profile.greeting, {
        speakerName: profile.npcName,
        role: hotspot.npcName ? 'shopkeeper' : 'narrator',
      });
    },
    [activeLocationSpec?.hotspots, completedFavorHotspots, onMeow, onSpeak]
  );

  const handleSelectNpcRoleplayChoice = useCallback(
    (choice: NpcRoleplayChoice) => {
      if(roomJailedNow())return;
      if (!activeNpcDialogue) return;
      const choiceKey = `${activeNpcDialogue.profile.hotspotId}:${choice.id}`;
      const alreadyClaimed = latestMeowlandRef.current.claimedNpcChoiceKeys.includes(choiceKey);
      if (!alreadyClaimed) {
        mutateMeowland((m) =>
          m.claimedNpcChoiceKeys.includes(choiceKey)
            ? m
            : { ...m, claimedNpcChoiceKeys: [...m.claimedNpcChoiceKeys, choiceKey] }
        );
        onAwardBonusProgress?.(choice.xpReward, choice.coinReward);
      }
      setActiveNpcDialogue((prev) =>
        prev ? { ...prev, selectedChoice: choice } : null
      );
      onMeow('happy');
      onSpeak(choice.replyText, {
        speakerName: activeNpcDialogue.profile.npcName,
        role: 'shopkeeper',
      });
      advanceCityQuests({ completedHotspotId: activeNpcDialogue.profile.hotspotId });
    },
    [activeNpcDialogue, advanceCityQuests, mutateMeowland, onAwardBonusProgress, onMeow, onSpeak]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleVoiceStepProgress = useCallback(
    (stepIndex: number, step: VoiceActionStep) => {
      if(roomJailedNow())return;
      setVoiceActiveStep((prev) => ({
        index: stepIndex,
        total: prev?.total ?? lastVoicePlan?.steps.length ?? 1,
        step,
      }));
    },
    [lastVoicePlan?.steps.length]
  );

  const handleVoicePlanComplete = useCallback(
    (plan: VoiceCommandPlan, verification: VoiceExecutionVerification) => {
      if(roomJailedNow())return;
      setVoiceActiveStep(null);
      if (plan.isStopCommand) {
        setPhysicsNote('Cat stopped cleanly.');
        setFullscreenCoachNote('Cat stopped cleanly.');
        return;
      }

      const proofParts: string[] = [];
      if (verification.passedPortalIds.length > 0) {
        proofParts.push(`passed through ${verification.passedPortalIds.join(', ')}`);
      }
      if (verification.landedSurfaceIds.length > 0) {
        proofParts.push(`landed on ${verification.landedSurfaceIds[verification.landedSurfaceIds.length - 1]}`);
      }

      const rewardId = plan.completedChallengeId ?? plan.voiceRewardId;
      const matchingChallenge = voiceChallenges.find(
        (vc) =>
          vc.prompt.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() ===
          plan.rawInput.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      );
      const finalRewardId = matchingChallenge?.id ?? rewardId;
      let rewardText = '';

      const firstStepTarget = plan.steps[0]?.targetId;
      const commandTargetId =
        firstStepTarget &&
        firstStepTarget !== 'companion' &&
        firstStepTarget !== 'tree' &&
        firstStepTarget !== 'stop'
          ? firstStepTarget
          : null;

      if (finalRewardId) {
        const rewardCoins = matchingChallenge?.rewardCoins ?? plan.coinReward;
        const res = onCompleteTownChallenge(finalRewardId, rewardCoins);
        advanceCityQuests({
          completedHotspotId: finalRewardId,
          commandTargetId,
          passedPortalId: verification.passedPortalIds[0] ?? null,
          standingOnSurfaceId:
            verification.landedSurfaceIds[verification.landedSurfaceIds.length - 1] ?? null,
        });
        if (!res.alreadyCompleted && (res.awardedCoins > 0 || res.awardedXp > 0)) {
          rewardText = ` · +${res.awardedXp} XP & +${res.awardedCoins} Coins!`;
        }
      } else if (commandTargetId) {
        advanceCityQuests({ commandTargetId });
      }

      onMeow('happy');
      const summary = `${plan.normalizedSentence}${proofParts.length > 0 ? ` (${proofParts.join(' & ')})` : ''}${rewardText}`;
      setVoiceSuccessBanner(summary);
      setPhysicsNote(summary);
      setFullscreenCoachNote(summary);

      setMessages((prev) => [
        ...prev.slice(-10),
        {
          id: nextMsgId(),
          role: 'coach',
          text: `Completed: ${summary}`,
          rewardCoins: rewardText ? matchingChallenge?.rewardCoins ?? plan.coinReward : undefined,
        },
      ]);
    },
    [advanceCityQuests, onCompleteTownChallenge, onMeow, voiceChallenges]
  );

  const handleRunCommand = async (rawText: string) => {
      if(roomJailedNow())return;
    const trimmed = rawText.trim();
    if (!trimmed || !activeLocationSpec) return;

    setChatInput('');
    setInterimTranscript('');
    setVoiceCorrection(null);
    setVoiceSuccessBanner(null);
    setMessages((prev) => [
      ...prev.slice(-10),
      { id: nextMsgId(), role: 'user', text: trimmed },
    ]);

    // Intercept two-way boat travel commands locally for instant water crossings
    if (activeLocationSpec.id === 'grand-world') {
      const localBoatCmd = parseCatTownCommand(trimmed, {
        catPos,
        locationId: activeLocationSpec.id,
        activeChallengeHotspotId: activeHotspot?.id ?? null,
        activeIslandId,
      });
      if (
        (localBoatCmd.motionKind === 'boatSail' || localBoatCmd.motionKind === 'boatReturn') &&
        localBoatCmd.boatDestinationId
      ) {
        setLastExecutedCommand(localBoatCmd);
        setFullscreenCoachNote(localBoatCmd.coachMessage);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: localBoatCmd.coachMessage,
            formula: localBoatCmd.vectorFormula,
          },
        ]);
        onSpeak(localBoatCmd.normalizedSentence);
        if (localBoatCmd.motionKind === 'boatReturn') {
          trackProductEvent('boat_return_clicked', {
            source: 'command',
            fromIslandId: activeIslandId,
          });
        }
        handleSailToIsland(localBoatCmd.boatDestinationId);
        return;
      }
    }

    setIsInterpreting(true);
    try {
      const plan = await interpretVoiceCommandWithAi({
        rawInput: trimmed,
        locationId: activeLocationSpec.id,
        catPos,
        companionPositions,
        aiConfig: progress.aiProviderConfig,
        serverGeminiEnabled: geminiEnabled,
      });

      if (!plan.recognized) {
        setLastVoicePlan(plan);
        setVoiceActiveStep(null);
        setCuriousTiltNonce((n) => n + 1);
        onMeow('curious');
        const hint = plan.correctionHint ?? `Try: "${activeLocationSpec.suggestedCommands[0]}"`;
        setVoiceCorrection({
          heard: trimmed,
          message: plan.coachMessage,
          hint,
        });
        setFullscreenCoachNote(`${plan.coachMessage} ${hint}`);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: `${plan.coachMessage} ${hint}`,
            formula: plan.vectorFormula,
          },
        ]);
        return;
      }

      // Special Coral Ball pickup/drop uses the ball-carry sequence cleanly
      if (plan.steps.length === 1 && plan.steps[0].motion === 'pickAndPlace') {
        const legacyBallCmd = parseCatTownCommand('Put the ball in the box', {
          catPos,
          locationId: activeLocationSpec.id,
          activeChallengeHotspotId: activeHotspot?.id ?? null,
        });
        setLastExecutedCommand(legacyBallCmd);
        setCommandRequest((prev) => ({
          command: legacyBallCmd,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        onMeow('happy');
        onSpeak(legacyBallCmd.normalizedSentence);
        setFullscreenCoachNote(legacyBallCmd.coachMessage);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: legacyBallCmd.coachMessage,
            formula: legacyBallCmd.vectorFormula,
          },
        ]);
        return;
      }

      setLastVoicePlan(plan);
      setLastExecutedCommand(null);
      if (plan.steps[0]?.matchedHotspotId) {
        const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === plan.steps[0].matchedHotspotId);
        if (hs) setActiveHotspot(hs);
      }

      if (!plan.isStopCommand) {
        setVoiceActiveStep({
          index: 0,
          total: plan.steps.length,
          step: plan.steps[0],
        });
        onSpeak(plan.normalizedSentence);
      } else {
        setVoiceActiveStep(null);
      }

      setVoiceCommandRequest((prev) => ({
        plan,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      setPhysicsNote(plan.coachMessage);
      setFullscreenCoachNote(plan.coachMessage);
      setMessages((prev) => [
        ...prev.slice(-10),
        {
          id: nextMsgId(),
          role: 'coach',
          text: plan.coachMessage,
          formula: plan.vectorFormula,
          source: plan.source === 'ai' ? 'gemini' : 'local',
        },
      ]);
    } finally {
      setIsInterpreting(false);
    }
  };

  runCommandRef.current = handleRunCommand;

  const handleToggleVoiceMic = useCallback(() => {
      if(roomJailedNow())return;
    if (!speechCtor) {
      setMicFallbackNote(
        'Microphone speech recognition is not supported in this browser — type your command below!'
      );
      return;
    }

    if (isListeningMic) {
      recognitionRef.current?.stop();
      setIsListeningMic(false);
      return;
    }

    try {
      const recognition = new speechCtor();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      let latestHeard = '';

      recognition.onresult = (event: TownSpeechEventLike) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          combined += r?.[0]?.transcript ?? '';
          if (r?.isFinal) hasFinal = true;
        }
        const cleaned = combined.trim();
        latestHeard = cleaned;
        setInterimTranscript(cleaned);
        if (hasFinal && cleaned) {
          setChatInput(cleaned);
        }
      };

      recognition.onerror = (ev) => {
        setIsListeningMic(false);
        setInterimTranscript('');
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setMicFallbackNote('Microphone permission denied — use the text input fallback below.');
        } else {
          setMicFallbackNote('Voice capture paused — speak again or type your command.');
        }
      };

      recognition.onend = () => {
        setIsListeningMic(false);
        const finalPhrase = latestHeard.trim();
        setInterimTranscript('');
        if (finalPhrase) {
          void runCommandRef.current(finalPhrase);
        }
      };

      recognitionRef.current = recognition;
      setMicFallbackNote(null);
      setVoiceCorrection(null);
      setInterimTranscript('');
      setIsListeningMic(true);
      recognition.start();
    } catch {
      setIsListeningMic(false);
      setMicFallbackNote('Could not access microphone right now — type your command instead.');
    }
  }, [isListeningMic, speechCtor]);

  const handleStopVoiceMotion = useCallback(() => {
    if (isListeningMic) {
      recognitionRef.current?.abort();
      setIsListeningMic(false);
      setInterimTranscript('');
    }
    void runCommandRef.current('Stop');
  }, [isListeningMic]);

  const handleCommandComplete = useCallback(
    (cmd: ParsedCatTownCommand) => {
      if(roomJailedNow())return;
      advanceCityQuests({
        completedHotspotId: cmd.completedChallengeId ?? null,
        commandTargetId: cmd.targetId,
      });
      if (!cmd.completedChallengeId) return;
      const hs = ALL_TOWN_HOTSPOTS.find((h) => h.id === cmd.completedChallengeId);
      const reward = hs?.coinReward ?? 15;
      const res = onCompleteTownChallenge(cmd.completedChallengeId, reward);
      if (!res.alreadyCompleted && res.awardedCoins > 0) {
        onMeow('happy');
        const winMsg = `Challenge complete! Earned +${res.awardedCoins} Coins and +${res.awardedXp} XP.`;
        setFullscreenCoachNote(winMsg);
        setMessages((prev) => [
          ...prev.slice(-10),
          {
            id: nextMsgId(),
            role: 'coach',
            text: winMsg,
            rewardCoins: res.awardedCoins,
          },
        ]);
      }
    },
    [advanceCityQuests, onCompleteTownChallenge, onMeow]
  );

  const setTouchMove = (x: number, z: number) => {
    touchVectorRef.current.x = x;
    touchVectorRef.current.z = z;
  };

  const filteredLocations = useMemo(
    () => filterLocationsByLevel(levelFilter),
    [levelFilter]
  );

  const coins = progress.coins ?? 60;
  const personaLabel =
    progress.activeCatPersona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';

  const solvedInActive = activeLocationSpec
    ? activeLocationSpec.hotspots.filter((h) => completedIds.includes(h.id)).length
    : 0;
  const totalInActive = activeLocationSpec ? activeLocationSpec.hotspots.length : 0;

  const touchDpadPad = (
    <div
      className="grid grid-cols-3 gap-1.5 w-[138px] shrink-0 select-none touch-none"
      aria-label="On-screen movement controls"
    >
      <div />
      <button
        type="button"
        aria-label="Move forward"
        onPointerDown={() => setTouchMove(0, -1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-300 dark:border-[var(--border-strong)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] active:bg-emerald-100 text-slate-800 dark:text-[var(--text-primary)] flex items-center justify-center shadow-xs"
      >
        <ArrowUp className="w-4 h-4" />
      </button>
      <div />
      <button
        type="button"
        aria-label="Move left"
        onPointerDown={() => setTouchMove(-1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-300 dark:border-[var(--border-strong)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] active:bg-emerald-100 text-slate-800 dark:text-[var(--text-primary)] flex items-center justify-center shadow-xs"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Move backward"
        onPointerDown={() => setTouchMove(0, 1)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-300 dark:border-[var(--border-strong)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] active:bg-emerald-100 text-slate-800 dark:text-[var(--text-primary)] flex items-center justify-center shadow-xs"
      >
        <ArrowDown className="w-4 h-4" />
      </button>
      <button
        type="button"
        aria-label="Move right"
        onPointerDown={() => setTouchMove(1, 0)}
        onPointerUp={() => setTouchMove(0, 0)}
        onPointerLeave={() => setTouchMove(0, 0)}
        onPointerCancel={() => setTouchMove(0, 0)}
        className="min-w-[42px] min-h-[42px] h-[42px] rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-300 dark:border-[var(--border-strong)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] active:bg-emerald-100 text-slate-800 dark:text-[var(--text-primary)] flex items-center justify-center shadow-xs"
      >
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );

  const effectiveCityQuests =
    mp.connectionState === 'connected' && mp.coopQuests ? mp.coopQuests : cityQuests;
  const isGrandWorld = activeLocationSpec?.id === 'grand-world';
  const currentDistrict = isGrandWorld ? getGrandWorldDistrictAt(catPos) : null;
  const completedQuestsCount = effectiveCityQuests.completedQuestIds.length;
  const deckHighlightWords = useMemo(() => {
    const cards = extractVocabularyDeck(progress).cards;
    if (cards.length === 0) return [];
    const questText = GRAND_WORLD_QUESTS.map(
      (q) => `${q.title} ${q.summary} ${q.steps.map((s) => s.cue).join(' ')}`
    ).join(' ');
    return findDeckWordsInText(questText, cards, 5).map((m) => m.card.entry.word);
  }, [progress]);

  const litBeaconIslandIds = meowlandState.archipelago?.litBeaconIslandIds ?? [];
  const isOnIsland = isGrandWorld && activeIslandId !== 'lighthouse-port';
  const currentHarborId = meowlandState.archipelago?.currentHarborId ?? 'grand-world';
  const recommendedIslandId = useMemo(
    () => getRecommendedIslandForProgress({ ...progress, meowlandProgress: meowlandState }),
    [meowlandState, progress]
  );
  const recommendedIslandSpec = useMemo(
    () => getArchipelagoIslandSpec(recommendedIslandId),
    [recommendedIslandId]
  );
  const activeArchipelagoSpec = useMemo(
    () => getArchipelagoIslandSpec(activeIslandId),
    [activeIslandId]
  );

  const handleOpenArchipelagoModal = useCallback(
    (islandId?: ArchipelagoIslandId) => {
      if(roomJailedNow())return;
      setArchipelagoFocusIslandId(islandId ?? activeIslandId);
      setArchipelagoModalOpen(true);
    },
    [activeIslandId]
  );

  const handleSailToIsland = useCallback(
    (destId: ArchipelagoIslandId) => {
      if(roomJailedNow())return;
      if (destId === activeIslandId && !isVoyaging) {
        const spec = getArchipelagoIslandSpec(destId);
        setFocusDestination((prev) => ({
          pos: { ...spec.spawnPos },
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        return;
      }
      const spec = getArchipelagoIslandSpec(destId);
      setActiveToolSheet(null);
      setDpadOpen(false);
      setIsVoyaging(true);
      setOpenSeaHelmMode('autopilot');
      setActiveSeaEvent(null);
      trackProductEvent('boat_voyage_started', {
        fromId: activeIslandId,
        toId: destId,
        isReturn: destId === 'lighthouse-port',
        harborId: currentHarborId,
      });
      setVoyageRequest({
        fromId: activeIslandId,
        toId: destId,
        nonce: ++voyageNonceRef.current,
      });
      const sailingMsg = t('archipelago.sailingStatus', { zone: spec.name });
      setPhysicsNote(sailingMsg);
      setFullscreenCoachNote(sailingMsg);
      onMeow('curious');
    },
    [activeIslandId, currentHarborId, isVoyaging, onMeow, t]
  );

  const handleReturnByBoat = useCallback(() => {
      if(roomJailedNow())return;
    trackProductEvent('boat_return_clicked', {
      source: 'button',
      fromIslandId: activeIslandId,
      harborId: currentHarborId,
    });
    handleSailToIsland('lighthouse-port');
  }, [activeIslandId, currentHarborId, handleSailToIsland]);

  const handleVoyageComplete = useCallback(
    (destId: ArchipelagoIslandId) => {
      if(roomJailedNow())return;
      const spec = getArchipelagoIslandSpec(destId);
      setActiveIslandId(destId);
      setIsVoyaging(false);
      setOpenSeaHelmMode('land');
      setSeaBoundaryWarnFactor(0);
      setVoyageRequest(null);
      setCatPos({ ...spec.spawnPos });
      trackProductEvent('boat_voyage_completed', {
        toId: destId,
        isReturn: destId === 'lighthouse-port',
        harborId: currentHarborId,
      });
      if (onRecordArchipelagoVoyage) {
        onRecordArchipelagoVoyage(destId);
      } else {
        mutateMeowland((m) => recordArchipelagoVoyageInProgress({ ...progress, meowlandProgress: m }, destId, currentHarborId).meowlandProgress ?? m);
      }
      onMeow('happy');
      const arrivedMsg = t('archipelago.currentZone', { zone: spec.name });
      setPhysicsNote(arrivedMsg);
      setFullscreenCoachNote(arrivedMsg);
      setQuestToast(arrivedMsg);
      window.setTimeout(() => setQuestToast(null), 3200);
    },
    [currentHarborId, mutateMeowland, onMeow, onRecordArchipelagoVoyage, progress, t]
  );

  const handleArchipelagoBeaconClick = useCallback(
    (islandId: ArchipelagoIslandId) => {
      if(roomJailedNow())return;
      onMeow('curious');
      handleOpenArchipelagoModal(islandId);
    },
    [handleOpenArchipelagoModal, onMeow]
  );

  const handleArchipelagoFerryClick = useCallback(() => {
      if(roomJailedNow())return;
    onMeow('curious');
    handleOpenArchipelagoModal(activeIslandId);
  }, [activeIslandId, handleOpenArchipelagoModal, onMeow]);

  // --- Open Sea state & handlers ---
  const openSeaState = useMemo(
    () => ensureOpenSeaState({ ...progress, meowlandProgress: meowlandState }),
    [progress, meowlandState]
  );
  const [openSeaHelmMode, setOpenSeaHelmMode] = useState<
    'land' | 'autopilot' | 'free-sail' | 'paused-event'
  >('land');
  const [prevHelmBeforeEvent, setPrevHelmBeforeEvent] = useState<'autopilot' | 'free-sail'>(
    'free-sail'
  );
  const [seaBoatPos, setSeaBoatPos] = useState<{ x: number; z: number; yaw: number }>(
    openSeaState.lastBoatPos ?? OPEN_SEA_BOAT_DEFAULT_POS
  );
  const [seaActiveWeatherId, setSeaActiveWeatherId] = useState<string | null>(null);
  const [seaBoundaryWarnFactor, setSeaBoundaryWarnFactor] = useState<number>(0);
  const [seaNearEvent, setSeaNearEvent] = useState<OpenSeaActiveEvent | null>(null);
  const [activeSeaEvent, setActiveSeaEvent] = useState<OpenSeaActiveEvent | null>(null);
  const lastExploredCellRef = useRef<string | null>(null);

  const seaHudMode: SeaHudMode = useMemo(() => {
    if (activeSeaEvent) {
      return activeSeaEvent.kind === 'pirate' || activeSeaEvent.kind === 'whirlpool'
        ? 'combat'
        : 'trade';
    }
    if (openSeaHelmMode === 'free-sail') return 'explore';
    if (openSeaHelmMode === 'autopilot') return 'autopilot';
    return 'docked';
  }, [activeSeaEvent, openSeaHelmMode]);

  const seaClockRef = useRef(0);
  useEffect(() => {
    if (seaHudMode === 'docked') return;
    const id = window.setInterval(() => {
      seaClockRef.current += 1;
    }, 1000);
    return () => window.clearInterval(id);
  }, [seaHudMode]);

  const toggleHudMinimalMode = useCallback(() => {
    setHudMinimalMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('catenglish.hudMinimal', next ? '1' : '0');
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSeaDockHeightChange = useCallback((heightPx: number) => {
    setSeaDockHeightPx((prev) => (prev === heightPx ? prev : heightPx));
  }, []);

  // Dynamically measure active dock height and publish --hud-dock-h to container + documentElement
  useEffect(() => {
    const applyHeight = (px: number) => {
      const safePx = Math.max(0, Math.round(px));
      const val = `${safePx}px`;
      worldContainerRef.current?.style.setProperty('--hud-dock-h', val);
      document.documentElement.style.setProperty('--hud-dock-h', val);
    };

    if (!isFullscreen) {
      applyHeight(0);
      return;
    }

    if (seaHudMode === 'explore' || seaHudMode === 'autopilot') {
      applyHeight(seaDockHeightPx);
      return;
    }

    if (seaHudMode !== 'docked') {
      applyHeight(0);
      return;
    }

    const measureLandDock = () => {
      const dockEl = landDockRef.current;
      const rootEl = worldContainerRef.current;
      if (!dockEl) {
        applyHeight(0);
        return;
      }
      if (rootEl) {
        const rootRect = rootEl.getBoundingClientRect();
        const dockRect = dockEl.getBoundingClientRect();
        applyHeight(Math.max(0, rootRect.bottom - dockRect.top));
      } else {
        applyHeight(dockEl.getBoundingClientRect().height + 12);
      }
    };

    measureLandDock();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureLandDock);
      return () => window.removeEventListener('resize', measureLandDock);
    }
    const ro = new ResizeObserver(measureLandDock);
    if (landDockRef.current) ro.observe(landDockRef.current);
    window.addEventListener('resize', measureLandDock);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureLandDock);
    };
  }, [isFullscreen, seaHudMode, seaDockHeightPx, dockCollapsed, hudMinimalMode, mobileCmdExpanded]);

  // Reset global CSS variable on unmount so App.tsx tooltips return to default offset
  useEffect(() => {
    return () => {
      document.documentElement.style.setProperty('--hud-dock-h', '0px');
    };
  }, []);

  // Dismiss More popovers on Escape or click outside
  useEffect(() => {
    if (!moreMenuOpen && !windowedMoreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreMenuOpen(false);
        setWindowedMoreOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (
        moreMenuOpen &&
        !moreMenuRef.current?.contains(target) &&
        !roundHubsRef.current?.contains(target)
      ) {
        setMoreMenuOpen(false);
      }
      if (windowedMoreOpen && !windowedMoreRef.current?.contains(target)) {
        setWindowedMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [moreMenuOpen, windowedMoreOpen]);

  // Auto-close More menu when switching into sailing/combat/trade
  useEffect(() => {
    if (seaHudMode !== 'docked') {
      setMoreMenuOpen(false);
    }
  }, [seaHudMode]);

  const handleOpenSeaTakeHelm = useCallback(() => {
      if(roomJailedNow())return;
    setIsVoyaging(false);
    setVoyageRequest(null);
    setActiveSeaEvent(null);
    setOpenSeaHelmMode('free-sail');
    onMeow('happy');
  }, [onMeow]);

  const handleOpenSeaResumeCourse = useCallback(() => {
      if(roomJailedNow())return;
    setArchipelagoFocusIslandId(activeIslandId === 'lighthouse-port' ? 'lantern-cove' : activeIslandId);
    setArchipelagoModalOpen(true);
  }, [activeIslandId]);

  const handleOpenSeaDockAtPort = useCallback(() => {
      if(roomJailedNow())return;
    setActiveSeaEvent(null);
    setSeaNearEvent(null);
    setSeaBoundaryWarnFactor(0);
    setIsVoyaging(false);
    setVoyageRequest(null);
    setOpenSeaHelmMode('land');
    setActiveIslandId('lighthouse-port');
    onMeow('friendly');
  }, [onMeow]);

  const handleExitBoatKeepIsland = useCallback(() => {
      if(roomJailedNow())return;
    setActiveSeaEvent(null);
    setSeaNearEvent(null);
    setSeaBoundaryWarnFactor(0);
    setIsVoyaging(false);
    setVoyageRequest(null);
    setOpenSeaHelmMode('land');
    onMeow('friendly');
  }, [onMeow]);

  const handleOpenSeaBoatSample = useCallback(
    (sample: {
      x: number;
      z: number;
      yaw: number;
      exploredCellKey: string;
      activeWeatherId: string | null;
      nearEvent: OpenSeaActiveEvent | null;
      boundaryWarningFactor?: number;
    }) => {
      if(roomJailedNow())return;
      const qx = Math.round(sample.x);
      const qz = Math.round(sample.z);
      const qy = Math.round(sample.yaw * 10) / 10;
      const qw = Math.round((sample.boundaryWarningFactor ?? 0) * 10) / 10;
      setSeaBoatPos((prev) =>
        prev.x === qx && prev.z === qz && prev.yaw === qy ? prev : { x: qx, z: qz, yaw: qy }
      );
      setSeaActiveWeatherId((prev) =>
        prev === sample.activeWeatherId ? prev : sample.activeWeatherId
      );
      setSeaBoundaryWarnFactor((prev) => (prev === qw ? prev : qw));
      setSeaNearEvent((prev) => {
        if (!prev && !sample.nearEvent) return prev;
        if (
          prev &&
          sample.nearEvent &&
          prev.kind === sample.nearEvent.kind &&
          JSON.stringify(prev) === JSON.stringify(sample.nearEvent)
        ) {
          return prev;
        }
        return sample.nearEvent;
      });
      if (lastExploredCellRef.current !== sample.exploredCellKey) {
        lastExploredCellRef.current = sample.exploredCellKey;
        mutateMeowland((cur) => {
          const next = markSeaCellExploredInProgress(
            { ...progress, meowlandProgress: cur },
            sample.exploredCellKey,
            { x: sample.x, z: sample.z, yaw: sample.yaw }
          );
          return next.meowlandProgress ?? cur;
        });
      }
    },
    [mutateMeowland, progress]
  );

  const handleOpenSeaEventOpen = useCallback(
    (evt: OpenSeaActiveEvent) => {
      if(roomJailedNow())return;
      if (openSeaHelmMode === 'autopilot' || openSeaHelmMode === 'free-sail') {
        setPrevHelmBeforeEvent(openSeaHelmMode);
      }
      setOpenSeaHelmMode('paused-event');
      setActiveSeaEvent(evt);
    },
    [openSeaHelmMode]
  );

  const handleOpenSeaEventClose = useCallback(() => {
    setActiveSeaEvent(null);
    if (openSeaHelmMode === 'paused-event') {
      setOpenSeaHelmMode(prevHelmBeforeEvent === 'autopilot' && isVoyaging ? 'autopilot' : 'free-sail');
    }
  }, [isVoyaging, openSeaHelmMode, prevHelmBeforeEvent]);

  const handleOpenSeaAutoTrigger = useCallback(
    (evt: { kind: 'pirate' | 'whirlpool' | 'mine' | 'flotsam'; id: string }) => {
      if(roomJailedNow())return;
      if (evt.kind === 'mine' || evt.kind === 'flotsam') {
        const pickup = generateOpenSeaPickups().find((p) => p.id === evt.id);
        if (!pickup) return;
        const outcome = collectSeaPickupInProgress(
          { ...progress, meowlandProgress: latestMeowlandRef.current },
          pickup
        );
        mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
        if (evt.kind === 'mine') {
          playWrongSound(progress.soundEnabled);
          setQuestToast(`Sea mine! -${outcome.hullDamage} hull`);
        } else {
          playCorrectSound(progress.soundEnabled);
          if (outcome.awardedCoins > 0 || outcome.awardedXp > 0) {
            onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
          }
          setQuestToast(`Flotsam! +${outcome.awardedCoins} coins`);
        }
        window.setTimeout(() => setQuestToast(null), 2600);
        return;
      }
      handleOpenSeaEventOpen({ kind: evt.kind, id: evt.id });
    },
    [handleOpenSeaEventOpen, mutateMeowland, onAwardBonusProgress, progress]
  );

  const enqueueOpenSeaMiss = useCallback(
    (q: SeaLanguageQuestion) => {
      onRecordOpenSeaMiss?.({
        id: `opensea:${q.id}`,
        lessonId: q.lessonId,
        exerciseId: q.id,
        reviewTag: q.reviewTag,
        prompt: q.prompt,
        correctAnswer: q.correctAnswer,
      });
    },
    [onRecordOpenSeaMiss]
  );

  const handleMerchantResolve = useCallback(
    (merchantId: string, correct: boolean, buyItem: boolean) => {
      if(roomJailedNow())return;
      const m = SEA_MERCHANTS.find((it) => it.id === merchantId);
      if (!m) return;
      const pos = evaluateMerchantPosition(m, seaClockRef.current);
      const outcome = resolveMerchantBargainInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        m,
        correct,
        buyItem,
        pos
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (outcome.paidCoins > 0) onSpendCoins?.(outcome.paidCoins);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(24, 0);
      } else {
        playWrongSound(progress.soundEnabled);
        enqueueOpenSeaMiss(m.bargainQuestion);
      }
    },
    [enqueueOpenSeaMiss, mutateMeowland, onAwardBonusProgress, onSpendCoins, progress]
  );

  const handlePirateSlotResolve = useCallback(
    (pirateId: string, slot: SeaLanguageQuestion, correct: boolean, finalVictory: boolean) => {
      if(roomJailedNow())return;
      const p = SEA_PIRATES.find((it) => it.id === pirateId);
      if (!p) return;
      const pos = evaluatePiratePosition(p, seaClockRef.current);
      const outcome = resolvePirateCombatHitInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        p,
        slot,
        correct,
        pos,
        finalVictory
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
      } else {
        playWrongSound(progress.soundEnabled);
        enqueueOpenSeaMiss(slot);
      }
    },
    [enqueueOpenSeaMiss, mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleDerelictSceneResolve = useCallback(
    (derelictId: string, question: SeaLanguageQuestion, correct: boolean, allScenesDone: boolean) => {
      if(roomJailedNow())return;
      const d = SEA_DERELICTS.find((it) => it.id === derelictId);
      if (!d) return;
      const outcome = resolveDerelictSceneInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        derelictId,
        question,
        correct,
        d.pos,
        allScenesDone
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        if (outcome.awardedCoins > 0 || outcome.awardedXp > 0) {
          onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
        }
      } else {
        playWrongSound(progress.soundEnabled);
        enqueueOpenSeaMiss(question);
      }
    },
    [enqueueOpenSeaMiss, mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleMicroIslandResolve = useCallback(
    (islandId: string, correct: boolean, usePlank: boolean) => {
      if(roomJailedNow())return;
      const outcome = resolveMicroIslandRepairInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        islandId,
        correct,
        usePlank
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
      } else {
        playWrongSound(progress.soundEnabled);
        const micro = SEA_MICRO_ISLANDS.find((m) => m.id === islandId);
        if (micro) enqueueOpenSeaMiss(micro.question);
      }
    },
    [enqueueOpenSeaMiss, mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleWhirlpoolResolve = useCallback(
    (escapedCleanly: boolean) => {
      if(roomJailedNow())return;
      const outcome = resolveWhirlpoolEscapeInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        escapedCleanly
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (escapedCleanly) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(outcome.awardedXp, 10);
      } else {
        playWrongSound(progress.soundEnabled);
      }
    },
    [mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleBottleResolve = useCallback(
    (pickupId: string, correct: boolean) => {
      if(roomJailedNow())return;
      const pickup = generateOpenSeaPickups().find((p) => p.id === pickupId);
      if (!pickup) return;
      const outcome = collectSeaPickupInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        pickup,
        { bottleCorrect: correct }
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
      } else {
        playWrongSound(progress.soundEnabled);
        const q = pickup.bottleQuestId ? getBottleQuestById(pickup.bottleQuestId) : undefined;
        if (q) enqueueOpenSeaMiss(q.question);
      }
    },
    [enqueueOpenSeaMiss, mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleRematchResolve = useCallback(
    (markerId: string, correct: boolean) => {
      if(roomJailedNow())return;
      const outcome = resolveRematchMarkerInProgress(
        { ...progress, meowlandProgress: latestMeowlandRef.current },
        markerId,
        correct
      );
      mutateMeowland(() => outcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
      if (correct) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(outcome.awardedXp, outcome.awardedCoins);
      }
    },
    [mutateMeowland, onAwardBonusProgress, progress]
  );

  const handleArchipelagoChallengeSubmit = useCallback(
    (challengeId: string, selectedOption: string) => {
      if(roomJailedNow())return {correct:false,awardedXp:0,awardedCoins:0,beaconJustLit:false,newlyUnlockedOutfits:[]};
      const result = onSubmitArchipelagoChallenge
        ? onSubmitArchipelagoChallenge(challengeId, selectedOption)
        : (() => {
            const localOutcome = completeIslandChallengeInProgress(
              { ...progress, meowlandProgress: latestMeowlandRef.current },
              { challengeId, selectedOption }
            );
            mutateMeowland(() => localOutcome.nextProgress.meowlandProgress ?? latestMeowlandRef.current);
            return {
              correct: localOutcome.correct,
              awardedXp: localOutcome.awardedXp,
              awardedCoins: localOutcome.awardedCoins,
              beaconJustLit: localOutcome.beaconJustLit,
              newlyUnlockedOutfits: localOutcome.newlyUnlockedOutfits,
            };
          })();

      if (result.correct) {
        playCorrectSound(progress.soundEnabled);
        if (result.beaconJustLit) {
          const chSpec = ARCHIPELAGO_ISLAND_CHALLENGES.find((c) => c.id === challengeId);
          advanceCityQuests({
            litBeaconIslandId: chSpec?.islandId ?? null,
          });
          setCelebrationFxRequest((prev) => ({
            pos: { ...catPos },
            nonce: (prev?.nonce ?? 0) + 1,
          }));
          const msg = t('archipelago.beaconLitNotice', {
            xp: result.awardedXp,
            coins: result.awardedCoins,
          });
          setQuestToast(msg);
          setFullscreenCoachNote(msg);
          window.setTimeout(() => setQuestToast(null), 4600);
        }
      } else {
        playWrongSound(progress.soundEnabled);
      }
      return result;
    },
    [advanceCityQuests, catPos, mutateMeowland, onSubmitArchipelagoChallenge, progress, t]
  );

  const handleOpenTrial = useCallback((trialId: string) => {
      if(roomJailedNow())return;
    const spec = getMeowlandTrialById(trialId);
    if (!spec) return;
    setActiveTrialId(spec.id);
    onMeow('curious');
  }, [onMeow]);

  const handleCompleteTrialRun = useCallback(
    (payload: {
      trialId: MeowlandTrialId;
      correctCount: number;
      missedStageIds: string[];
    }): TrialRunSummary => {
      if(roomJailedNow())return {cleared:false,stars:0,newlyCleared:false,awardedXp:0,awardedCoins:0,chestGranted:null,dailyPatrolAwarded:false};
      const outcome = onCompleteSanctuaryTrial
        ? onCompleteSanctuaryTrial(payload)
        : (() => {
            const localRes = completeSanctuaryTrialRunInProgress(
              { ...progress, meowlandProgress: latestMeowlandRef.current },
              payload
            );
            mutateMeowland(
              () => localRes.nextProgress.meowlandProgress ?? latestMeowlandRef.current
            );
            return {
              cleared: localRes.cleared,
              stars: localRes.stars,
              newlyCleared: localRes.newlyCleared,
              awardedXp: localRes.awardedXp,
              awardedCoins: localRes.awardedCoins,
              chestGranted: localRes.chestGranted,
              dailyPatrolAwarded: localRes.dailyPatrolAwarded,
            };
          })();

      if (outcome.cleared) {
        playCorrectSound(progress.soundEnabled);
        advanceCityQuests({ completedTrialId: payload.trialId });
        setCelebrationFxRequest((prev) => ({
          pos: { ...catPos },
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      } else {
        playWrongSound(progress.soundEnabled);
      }
      return outcome;
    },
    [advanceCityQuests, catPos, mutateMeowland, onCompleteSanctuaryTrial, progress]
  );

  const handleClaimDailyPatrolLocal = useCallback(() => {
      if(roomJailedNow())return;
    const res = onClaimDailyPatrol
      ? onClaimDailyPatrol()
      : (() => {
          const localRes = claimDailyMeowlandPatrolInProgress({
            ...progress,
            meowlandProgress: latestMeowlandRef.current,
          });
          mutateMeowland(
            () => localRes.nextProgress.meowlandProgress ?? latestMeowlandRef.current
          );
          return {
            awarded: localRes.awarded,
            awardedXp: localRes.awardedXp,
            awardedCoins: localRes.awardedCoins,
          };
        })();
    if (res.awarded) {
      playCorrectSound(progress.soundEnabled);
      setCelebrationFxRequest((prev) => ({
        pos: { ...catPos },
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      showCompassToast(`${t('meowland.patrol.title')} · +${res.awardedXp} XP · +${res.awardedCoins}`, 4200);
    }
  }, [catPos, mutateMeowland, onClaimDailyPatrol, progress, showCompassToast, t]);

  const handleLostCompassEvent = useCallback(
    (evt: LostCompassStageEvent) => {
      if(roomJailedNow())return;
      const cur = latestLostCompassRef.current;
      if (evt.type === 'enter-follow') {
        const res = startLostCompassFollow(cur);
        if (res.changed) {
          persistLostCompass(res.nextState);
        }
        onSpeak('Follow the stones');
        showCompassToast('FOLLOW the glowing stepping stones!');
      } else if (evt.type === 'light-stone') {
        const res = stepLostCompassFollowStone(cur, evt.stoneIndex);
        if (res.litNow) {
          persistLostCompass(res.nextState);
        }
        playCubeTapPop(progress.soundEnabled, evt.stoneIndex);
        if (res.followCompleted) {
          onSpeak('Push the glowing stone plate beside the temple arch.');
          showCompassToast('PUSH the amber plate beside the arch!');
        }
      } else if (evt.type === 'off-path') {
        playGrassRustleSound(progress.soundEnabled);
      } else if (evt.type === 'activate-push') {
        const res = triggerLostCompassPushPlate(cur);
        if (res.activated) {
          persistLostCompass(res.nextState);
        }
        playStoneGrindSound(progress.soundEnabled);
        onMeow('curious');
        showCompassToast('Gate opened! OPEN the brass chest inside!');
      } else if (evt.type === 'activate-open') {
        const res = triggerLostCompassChestOpen(cur);
        if (res.opened) {
          persistLostCompass(res.nextState);
        }
        playChestSparkleRevealSound(progress.soundEnabled);
        onSpeak('Golden fish discovered!');
        setCelebrationFxRequest((prev) => ({
          pos: { ...catPos },
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      } else if (evt.type === 'finish-reveal') {
        const res = finishLostCompassRewardReveal(cur);
        persistLostCompass(res.nextState);
        if (res.newlyCompleted) {
          playCorrectSound(progress.soundEnabled);
          onAwardBonusProgress?.(LOST_COMPASS_REWARD_XP, LOST_COMPASS_REWARD_COINS);
          onClaimEconomyReward?.('lost-compass-quest', 'lost-compass-compass-atoll');
          onMeow('happy');
          showCompassToast(
            `Golden Fish! +${LOST_COMPASS_REWARD_COINS} · +${LOST_COMPASS_REWARD_XP} XP`,
            4500
          );
        }
      }
    },
    [
      catPos,
      onAwardBonusProgress,
      onClaimEconomyReward,
      onMeow,
      onSpeak,
      persistLostCompass,
      progress.soundEnabled,
      showCompassToast,
    ]
  );

  const handleSolveIslandPuzzle = useCallback(
    (puzzle: IslandPuzzleSpec) => {
      if(roomJailedNow())return;
      let wasNew = false;
      mutateMeowland((m) => {
        const res = completeIslandPuzzleInProgress(
          { ...progress, meowlandProgress: m },
          puzzle.id
        );
        wasNew = res.newlySolved;
        return res.nextProgress.meowlandProgress ?? m;
      });
      if (wasNew) {
        playCorrectSound(progress.soundEnabled);
        onAwardBonusProgress?.(puzzle.rewardXp, puzzle.rewardCoins);
        onClaimEconomyReward?.('island-puzzle-solve', `puzzle:${puzzle.id}`);
        onMeow('happy');
        setCelebrationFxRequest((prev) => ({
          pos: { ...catPos },
          nonce: (prev?.nonce ?? 0) + 1,
        }));
        showCompassToast(
          `${puzzle.title}! +${puzzle.rewardCoins} · +${puzzle.rewardXp} XP`,
          4200
        );
      }
    },
    [
      catPos,
      mutateMeowland,
      onAwardBonusProgress,
      onClaimEconomyReward,
      onMeow,
      progress,
      showCompassToast,
    ]
  );

  const handleTrapHit = useCallback(() => {
      if(roomJailedNow())return;
    playWrongSound(progress.soundEnabled);
    onMeow('curious');
  }, [onMeow, progress.soundEnabled]);

  const handleJumpToDistrict = (district: GrandWorldDistrictSpec) => {
      if(roomJailedNow())return;
    setActiveIslandId('lighthouse-port');
    setIsVoyaging(false);
    setVoyageRequest(null);
    setFocusDestination((prev) => ({
      pos: { ...district.spawnPoint },
      yaw: district.spawnYaw,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setCatPos({ ...district.spawnPoint });
    advanceCityQuests({ pos: district.spawnPoint });
    onMeow('curious');
    setPhysicsNote(`Entered ${district.title} — ${district.subtitle}.`);
  };

  const handleJumpToIslandDistrict = (district: ArchipelagoIslandDistrictSpec) => {
      if(roomJailedNow())return;
    setIsVoyaging(false);
    setVoyageRequest(null);
    setFocusDestination((prev) => ({
      pos: { ...district.spawnPos },
      yaw: 0,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setCatPos({ ...district.spawnPos });
    onMeow('curious');
    setPhysicsNote(`Visited ${district.name} — ${district.subtitle}.`);
  };

  useEffect(() => {
    if (!initialTarget) return;
    if (selectedLocationId !== 'grand-world') {
      enterLocation('grand-world', { fullscreen: true });
    }
    const targetDist = initialTarget.districtId
      ? GRAND_WORLD_DISTRICTS.find((d) => d.id === initialTarget.districtId)
      : undefined;
    if (targetDist) {
      setFocusDestination((prev) => ({
        pos: { ...targetDist.spawnPoint },
        yaw: targetDist.spawnYaw,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      setCatPos({ ...targetDist.spawnPoint });
      setPhysicsNote(`Jumped to ${targetDist.title} — ${targetDist.subtitle}.`);
    }
    if (initialTarget.openQuests) {
      setActiveToolSheet('quests');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTarget]);

  const handleJumpToFriend = (friendPos: Vec3Town, friendName: string) => {
      if(roomJailedNow())return;
    const dest = { x: friendPos.x + 1.15, y: friendPos.y ?? 0, z: friendPos.z + 1.15 };
    setFocusDestination((prev) => ({
      pos: dest,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setCatPos(dest);
    onMeow('happy');
    setPhysicsNote(`Met up with ${friendName}! Press [E] or tap Interact nearby.`);
  };

  const handleCopyInviteCode = () => {
    if (!mp.activeRoomId || typeof navigator === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(mp.activeRoomId)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedRoomCode(true);
    window.setTimeout(() => setCopiedRoomCode(false), 2000);
  };

  const toggleToolSheet = (sheet: MeowlandToolSheet) => {
    setActiveToolSheet((cur) => (cur === sheet ? null : sheet));
  };

  const handleQuickCheckAnswer = (checkId: string, correct: boolean, answerText: string) => {
      if(roomJailedNow())return;
    setQuickCheckFeedback((prev) => ({
      ...prev,
      [checkId]: correct ? 'correct' : 'wrong',
    }));
    if (correct) {
      advanceCityQuests({ completedCheckId: checkId });
      onSpeak(answerText);
    } else {
      onMeow('curious');
    }
  };

  const statusLine = isListeningMic
    ? interimTranscript
      ? `Heard: "${interimTranscript}"`
      : 'Listening in English...'
    : voiceActiveStep
      ? `Step ${voiceActiveStep.index + 1}/${voiceActiveStep.total}: ${voiceActiveStep.step.sentence}`
      : fullscreenCoachNote ?? physicsNote ?? null;

  return (
    <div
      ref={worldContainerRef}
      className={
        activeLocationSpec && isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden'
          : ''
      }
    >
      {!activeLocationSpec ? (
        <MeowlandLauncherView
          guestNickname={guestNickname}
          personaLabel={personaLabel}
          equippedCount={equippedOutfits.length}
          completedIds={completedIds}
          visitedIds={visitedIds}
          thumbnails={thumbnails}
          levelFilter={levelFilter}
          filteredLocations={filteredLocations}
          onChangeLevelFilter={setLevelFilter}
          onPlayGrandWorld={() => enterLocation('grand-world', { fullscreen: true })}
          onEnterLocation={(locId) => enterLocation(locId, { fullscreen: true })}
          onBackToGames={onBackToGames}
          reducedMotion={progress.reducedMotion}
        />
      ) : (
        <div
          data-testid={isFullscreen ? 'cat-town-fullscreen' : 'cat-town-view'}
          className={
            isFullscreen
              ? 'relative flex-1 flex flex-col min-h-0 overflow-hidden'
              : 'space-y-3'
          }
        >
          {/* Slim Windowed Header Bar (only shown when user exits fullscreen into windowed view) */}
          {!isFullscreen && (
            <header className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
                {isOnIsland ? (
                  <button
                    type="button"
                    data-testid="town-return-by-boat-btn"
                    disabled={isVoyaging}
                    onClick={handleReturnByBoat}
                    aria-label={t('archipelago.sailBackMainland')}
                    className="w-full sm:w-auto min-h-[44px] px-3.5 rounded-xl border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
                  >
                    <Ship className="w-4 h-4 shrink-0" />
                    <span>{t('archipelago.returnByBoat')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="town-back-to-locations"
                    onClick={exitToHub}
                    className="min-h-[44px] sm:min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center sm:justify-start gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Launcher</span>
                  </button>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                      {isOnIsland ? activeArchipelagoSpec.name : activeLocationSpec.title}
                    </h1>
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${
                        LEVEL_BADGE_STYLES[
                          isOnIsland ? activeArchipelagoSpec.tierLabel : activeLocationSpec.level
                        ] ?? 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] border-slate-200 dark:border-[var(--border-hairline)]'
                      }`}
                    >
                      {isOnIsland ? activeArchipelagoSpec.tierLabel : activeLocationSpec.level}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums truncate">
                    {isOnIsland
                      ? t('archipelago.onIslandNotice')
                      : `${currentDistrict ? currentDistrict.title : activeLocationSpec.focusLabel} · ${solvedInActive}/${totalInActive} tasks solved`}
                  </p>
                </div>
              </div>

              <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums shrink-0">
                {solvedInActive}/{totalInActive}
              </span>
            </header>
          )}

          {/* Main 3D Stage Viewport (+ Optional Side Drawer in Windowed Mode) */}
          <div
            className={
              isFullscreen
                ? 'relative flex-1 min-h-0 flex flex-col'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start'
            }
          >
            <div
              className={
                isFullscreen
                  ? 'relative flex-1 min-h-0 flex flex-col'
                  : activeToolSheet
                    ? 'lg:col-span-8 space-y-2.5'
                    : 'lg:col-span-12 space-y-2.5'
              }
            >
              <div
                className={
                  isFullscreen
                    ? 'relative flex-1 min-h-0'
                    : 'relative h-[320px] sm:h-[440px] lg:h-[580px]'
                }
              >
                {showArchitectBadge && <span data-testid="owner-architect-world-badge" className="pointer-events-none absolute z-10 left-3 top-3 inline-flex h-8 items-center gap-1 rounded-full bg-slate-900 px-3 text-xs font-bold text-emerald-100">ADMIN ∞</span>}
                <CatTownStage
                  key={activeLocationSpec.id}
                  locationId={activeLocationSpec.id}
                  catPersona={localOwnerAppearance?.persona??progress.activeCatPersona??'classic'}
                  equippedOutfits={liveRoomOutfits}
                  ownerAuraId={localOwnerAppearance?.auraId}
                  professorAccessories={progress.professorAccessories}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  playbackRate={playbackRate}
                  activeHotspotId={activeHotspot?.id ?? null}
                  commandRequest={commandRequest}
                  voiceCommandRequest={voiceCommandRequest}
                  curiousTiltNonce={curiousTiltNonce}
                  jumpNonce={jumpNonce}
                  resetNonce={resetNonce}
                  touchVectorRef={touchVectorRef}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={handleToggleFullscreen}
                  onExitWorld={isOnIsland ? undefined : exitToHub}
                  focusDestination={focusDestination}
                  remotePlayers={isGrandWorld ? mp.remotePlayers : []}
                  selfModeration={isGrandWorld ? mp.selfServerPlayer : undefined}
                  chatBubblesByPlayer={isGrandWorld ? mp.chatBubblesByPlayer : {}}
                  gatherSpot={isGrandWorld ? mp.activeGatherSpot : null}
                  gatherArrived={isGrandWorld ? mp.gatherArrived : false}
                  onReachGatherSpot={isGrandWorld ? mp.reportGatherReached : undefined}
                  onEmitMultiplayerMove={isGrandWorld ? mp.sendMove : undefined}
                  onSelectHotspot={handleSelectHotspot}
                  onPropClick={handlePropClick}
                  onNpcInteract={handleNpcInteract}
                  onSampleState={handleSampleState}
                  onPhysicsEvent={handlePhysicsEvent}
                  onCommandComplete={handleCommandComplete}
                  onVoiceStepProgress={handleVoiceStepProgress}
                  onVoicePlanComplete={handleVoicePlanComplete}
                  onCatTap={() => onMeow('happy')}
                  equippedItemId={isGrandWorld ? inventoryState.equippedItemId : null}
                  pickupCooldownUntil={isGrandWorld ? inventoryState.pickupCooldownUntil : {}}
                  placedProps={isGrandWorld ? mp.placedProps : []}
                  recentSocialFx={isGrandWorld ? mp.recentSocialFx : []}
                  localPlayerId={isGrandWorld ? mp.selfPlayerId : undefined}
                  onCollectPickup={isGrandWorld ? handleCollectPickup : undefined}
                  foundTrinketIds={
                    isGrandWorld
                      ? mp.activeMiniGame?.mode === 'scavenger-hunt' &&
                        mp.activeMiniGame.scavenger &&
                        !mp.activeMiniGame.scavenger.collectedByPlayerIds.includes(mp.selfPlayerId)
                        ? scavengerState.foundTrinketIds.filter(
                            (id) => id !== mp.activeMiniGame!.scavenger!.trinketId
                          )
                        : scavengerState.foundTrinketIds
                      : []
                  }
                  highlightTrinketId={
                    isGrandWorld
                      ? (mp.activeMiniGame?.mode === 'scavenger-hunt'
                          ? mp.activeMiniGame.scavenger?.trinketId
                          : scavengerState.activeHintTrinketId) ?? null
                      : null
                  }
                  celebrationFxRequest={isGrandWorld ? celebrationFxRequest : null}
                  onCollectTrinket={isGrandWorld ? handleCollectTrinket : undefined}
                  openedChestIds={isGrandWorld ? (meowlandState.openedChestIds ?? []) : []}
                  onOpenChest={isGrandWorld ? handleOpenWorldChest : undefined}
                  onInteractTargetChange={isGrandWorld ? setNearInteractTarget : undefined}
                  onInteractRequested={isGrandWorld ? handleTriggerCatInteraction : undefined}
                  activeIslandId={isGrandWorld ? activeIslandId : 'lighthouse-port'}
                  voyageRequest={isGrandWorld ? voyageRequest : null}
                  litBeaconIslandIds={isGrandWorld ? litBeaconIslandIds : []}
                  onVoyageComplete={isGrandWorld ? handleVoyageComplete : undefined}
                  onArchipelagoBeaconClick={isGrandWorld ? handleArchipelagoBeaconClick : undefined}
                  onArchipelagoFerryClick={isGrandWorld ? handleArchipelagoFerryClick : undefined}
                  completedTrialIds={isGrandWorld ? (meowlandState.completedTrialIds ?? []) : []}
                  onOpenTrial={isGrandWorld ? handleOpenTrial : undefined}
                  lostCompassSteps={lostCompassState.completedSteps}
                  lostCompassState={isGrandWorld ? lostCompassState : undefined}
                  onLostCompassEvent={isGrandWorld ? handleLostCompassEvent : undefined}
                  solvedIslandPuzzleIds={isGrandWorld ? (meowlandState.solvedIslandPuzzleIds ?? []) : []}
                  onSolveIslandPuzzle={isGrandWorld ? handleSolveIslandPuzzle : undefined}
                  onTrapHit={isGrandWorld ? handleTrapHit : undefined}
                  qualityTier={qualityTier}
                  helmMode={isGrandWorld ? openSeaHelmMode : 'land'}
                  openSeaState={isGrandWorld ? openSeaState : undefined}
                  soundEnabled={progress.soundEnabled}
                  onOpenSeaBoatSample={isGrandWorld ? handleOpenSeaBoatSample : undefined}
                  onOpenSeaAutoTrigger={isGrandWorld ? handleOpenSeaAutoTrigger : undefined}
                  onOpenSeaObjectClick={isGrandWorld ? handleOpenSeaEventOpen : undefined}
                  onRequestBoardBoat={isGrandWorld ? handleOpenSeaTakeHelm : undefined}
                  onRequestExitBoat={isGrandWorld ? handleExitBoatKeepIsland : undefined}
                  inputLocked={
                    Boolean(
                      activeSeaEvent ||
                        archipelagoModalOpen ||
                        activeTrialId ||
                        openSeaHelmMode === 'paused-event'
                    )
                  }
                  className={isFullscreen ? 'w-full h-full' : ''}
                />

                {isGrandWorld&&<RoomModerationPanel players={mp.serverPlayers} selfId={mp.selfPlayerId} connected={mp.connectionState==='connected'} journal={mp.moderation} send={mp.sendModeration}/>}
                {isGrandWorld && (
                  <OpenSeaHUD
                    hudMode={seaHudMode}
                    isFullscreen={isFullscreen}
                    minimalMode={hudMinimalMode}
                    onToggleMinimalMode={toggleHudMinimalMode}
                    onDockHeightChange={handleSeaDockHeightChange}
                    boatPos={seaBoatPos}
                    openSea={openSeaState}
                    litBeaconIds={litBeaconIslandIds}
                    activeWeatherId={seaActiveWeatherId}
                    nearEvent={seaNearEvent}
                    soundEnabled={progress.soundEnabled}
                    reducedMotion={progress.reducedMotion || progress.staticSceneMode}
                    onOpenVocab={onOpenVocabDeck}
                    onTakeHelm={handleOpenSeaTakeHelm}
                    onResumeCourse={handleOpenSeaResumeCourse}
                    onDockAtPort={handleOpenSeaDockAtPort}
                    onOpenEvent={handleOpenSeaEventOpen}
                    onSelectLessonIsland={handleSailToIsland}
                    boundaryWarningFactor={seaBoundaryWarnFactor}
                  />
                )}

                {/* Fullscreen Top-Left Minimal Status Badge (≤ 4 chips, flex-nowrap, hidden during active sailing) */}
                {isFullscreen && seaHudMode === 'docked' && (
                  <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-nowrap items-center gap-1.5 max-w-[calc(100%-116px)] lg:max-w-[calc(100%-224px)]">
                    <div className="pointer-events-auto rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] px-2.5 py-1.5 shadow-sm flex flex-nowrap items-center gap-2 text-xs min-w-0">
                      <span className="font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                        {isVoyaging && voyageRequest
                          ? t('archipelago.sailingStatus', {
                              zone: getArchipelagoIslandSpec(voyageRequest.toId).name,
                            })
                          : isGrandWorld && activeIslandId !== 'lighthouse-port'
                            ? `${activeArchipelagoSpec.name} (${activeArchipelagoSpec.tierLabel})`
                            : currentDistrict
                              ? currentDistrict.shortName
                              : activeLocationSpec.shortName}
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums shrink-0">
                        {solvedInActive}/{totalInActive}
                      </span>
                      {!hudMinimalMode && isGrandWorld && (
                        <span
                          data-testid="town-archipelago-beacons-badge"
                          className="hidden md:inline-flex items-center gap-1 font-bold text-sky-800 dark:text-sky-300 tabular-nums shrink-0 pl-1.5 border-l border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap"
                        >
                          <Anchor className="w-3 h-3 text-sky-700 dark:text-sky-400 shrink-0" />
                          {litBeaconIslandIds.length}/{ARCHIPELAGO_TOTAL_BEACONS}
                        </span>
                      )}
                      {!hudMinimalMode && (
                        <span
                          data-testid="town-coin-balance"
                          className="hidden sm:inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 tabular-nums shrink-0 pl-1.5 border-l border-slate-200 dark:border-[var(--border-hairline)] whitespace-nowrap"
                        >
                          <Coins className="w-3 h-3 text-amber-600 shrink-0" />
                          {coins}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      data-testid="town-meow-btn"
                      onClick={() => onMeow('friendly')}
                      aria-label="Meow"
                      title="Meow"
                      className="pointer-events-auto min-w-[36px] min-h-[36px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center justify-center shadow-sm shrink-0"
                    >
                      <Cat className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    </button>

                    <button
                      type="button"
                      data-testid="town-hud-minimal-toggle"
                      onClick={toggleHudMinimalMode}
                      aria-pressed={hudMinimalMode}
                      aria-label={hudMinimalMode ? 'Show full HUD' : 'Minimal HUD'}
                      title={hudMinimalMode ? 'Standard HUD' : 'Minimal HUD'}
                      className={`pointer-events-auto min-w-[36px] min-h-[36px] rounded-xl border inline-flex items-center justify-center shadow-sm shrink-0 transition-colors ${
                        hudMinimalMode
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-white'
                      }`}
                    >
                      {hudMinimalMode ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                  </div>
                )}

                {/* Contextual Top-Center Quest Toast (non-overlapping, ephemeral) */}
                {questToast && (
                  <div
                    className={`pointer-events-none absolute left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-30 flex justify-center ${
                      seaHudMode === 'explore' || seaHudMode === 'autopilot'
                        ? 'top-[104px] lg:top-16'
                        : 'top-16'
                    }`}
                  >
                    <span
                      data-testid="town-quest-toast"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm text-center"
                    >
                      {questToast}
                    </span>
                  </div>
                )}

                {/* Interactive Chest Reward Popup (non-blocking, zero backdrop-blur) */}
                {isGrandWorld && chestRewardPopup && chestRewardPopup.outcome.roll && (
                  <div
                    data-testid="meowland-chest-reward-popup"
                    role="status"
                    className="pointer-events-auto absolute top-16 left-3 right-3 sm:left-auto sm:right-3 sm:w-80 z-30 rounded-2xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-amber-300 dark:border-amber-700/80 shadow-xl p-3.5 space-y-2.5"
                  >
                    {(() => {
                      const roll = chestRewardPopup.outcome.roll!;
                      const meta = RARITY_META[roll.item.rarity];
                      const chestMeta = RARITY_META[roll.chestKind];
                      return (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap shrink-0 ${chestMeta.badgeClass}`}
                              >
                                <Sparkles className="w-3 h-3 shrink-0" />
                                {t(chestMeta.labelKey)}
                              </span>
                              <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1">
                                {t('chest.rewardTitle')}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate">
                                {chestRewardPopup.chestLabel}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label="Close reward popup"
                              onClick={() => setChestRewardPopup(null)}
                              className="min-w-[30px] min-h-[30px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] flex items-center justify-center shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div
                            className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${meta.cardFrameClass}`}
                          >
                            <div className="min-w-0">
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                              >
                                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                {t(meta.labelKey)}
                              </span>
                              <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate mt-1">
                                {roll.item.name}
                              </p>
                              {roll.duplicateConverted && (
                                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 mt-0.5">
                                  {t('chest.duplicateBonus', { coins: roll.duplicateBonusCoins })}
                                </p>
                              )}
                            </div>

                            {onEquipOutfitImmediate && (
                              <button
                                type="button"
                                data-testid="meowland-chest-equip-btn"
                                onClick={() => {
                                  onEquipOutfitImmediate(roll.item.id);
                                  setChestRewardPopup(null);
                                  setPhysicsNote(`Equipped ${roll.item.name}!`);
                                }}
                                className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                              >
                                {t('chest.equipBtn')}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                            <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0">
                              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              {t('chest.coinsEarned', {
                                coins: chestRewardPopup.outcome.awardedCoins,
                              })}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                              +{chestRewardPopup.outcome.awardedXp} XP
                            </span>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* Contextual Active Mini-Game Widget (non-obstructive, solo or live room) */}
                {isGrandWorld && mp.activeMiniGame && (
                  <div
                    data-testid="town-minigame-card"
                    className={`pointer-events-auto absolute left-3 z-20 w-[min(320px,calc(100%-24px))] rounded-2xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-lg p-3 space-y-2 ${
                      isFullscreen ? 'top-14' : 'top-12'
                    } ${activeToolSheet ? 'hidden sm:block' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                        {mp.activeMiniGame.mode === 'quiz-relay'
                          ? `Word Relay · ${mp.activeMiniGame.quiz?.question.level ?? 'A2'}`
                          : mp.activeMiniGame.mode === 'clue-tag'
                            ? 'Clue Tag · Hide & Seek'
                            : mp.activeMiniGame.mode === 'scavenger-hunt'
                              ? `Trinket Hunt · ${mp.activeMiniGame.scavenger?.cefr ?? 'A2'}`
                              : 'District Dash'}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const m = mp.activeMiniGame?.mode;
                            if (
                              m === 'spatial-gather' ||
                              m === 'quiz-relay' ||
                              m === 'clue-tag' ||
                              m === 'scavenger-hunt'
                            ) {
                              mp.startMiniGame(m);
                            }
                          }}
                          className="min-h-[26px] px-2 rounded-lg bg-slate-100 dark:bg-[var(--surface-muted)] hover:bg-slate-200 dark:hover:bg-[#2b3340] text-[10px] font-bold text-slate-700 dark:text-[var(--text-secondary)]"
                        >
                          Next
                        </button>
                        <button
                          type="button"
                          onClick={mp.stopMiniGame}
                          aria-label="Close mini-game"
                          className="min-w-[26px] min-h-[26px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] inline-flex items-center justify-center"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {mp.activeMiniGame.mode === 'quiz-relay' && mp.activeMiniGame.quiz && (
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                          {mp.activeMiniGame.quiz.question.prompt}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {mp.activeMiniGame.quiz.question.options.map((opt) => {
                            const revealed = mp.activeMiniGame!.quiz!.revealed;
                            const isCorrect =
                              opt === mp.activeMiniGame!.quiz!.question.correctAnswer;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={revealed}
                                onClick={() => mp.submitQuizAnswer(opt)}
                                className={`min-h-[32px] px-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                                  revealed && isCorrect
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : revealed
                                      ? 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]'
                                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-800 dark:text-[var(--text-primary)]'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {mp.activeMiniGame.quiz.revealed && (
                          <p className="text-[11px] text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 rounded-lg px-2 py-1">
                            {mp.activeMiniGame.quiz.question.explanation}
                          </p>
                        )}
                      </div>
                    )}

                    {(mp.activeMiniGame.mode === 'spatial-gather' ||
                      mp.activeMiniGame.mode === 'clue-tag') &&
                      mp.activeGatherSpot && (
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                            <InteractiveText
                              text={mp.activeGatherSpot.prompt}
                              showRussian={progress.showRussian}
                              sourceContext={{
                                originMode: 'town',
                                originLabel: 'Meowland · Mini-Game',
                                originDetail: mp.activeGatherSpot.title,
                              }}
                              onSpeak={onSpeak}
                              onMeow={() => onMeow('curious')}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-violet-700 dark:text-violet-300">
                              {getCompassBearingHint(catPos, mp.activeGatherSpot.targetPos)}
                            </span>
                            <span
                              className={
                                mp.gatherArrived ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {mp.gatherArrived ? 'Found! ✓' : 'Follow clues!'}
                            </span>
                          </div>
                        </div>
                      )}

                    {mp.activeMiniGame.mode === 'scavenger-hunt' &&
                      mp.activeMiniGame.scavenger && (
                        <div className="space-y-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                            <InteractiveText
                              text={mp.activeMiniGame.scavenger.clue}
                              showRussian={progress.showRussian}
                              sourceContext={{
                                originMode: 'town',
                                originLabel: 'Meowland · Trinket Hunt',
                                originDetail: mp.activeMiniGame.scavenger.name,
                                districtId: mp.activeMiniGame.scavenger.districtId,
                              }}
                              onSpeak={onSpeak}
                              onMeow={() => onMeow('curious')}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-semibold">
                            <span className="text-amber-800 dark:text-amber-300">
                              {mp.activeMiniGame.scavenger.icon}{' '}
                              {getCompassBearingHint(catPos, mp.activeMiniGame.scavenger.targetPos)}
                            </span>
                            <span
                              className={
                                mp.activeMiniGame.scavenger.completed
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-600 dark:text-[var(--text-muted)]'
                              }
                            >
                              {mp.activeMiniGame.scavenger.completed ? 'Collected! ✓' : 'Walk & tap!'}
                            </span>
                          </div>
                        </div>
                      )}
                  </div>
                )}

                {/* Contextual Proximity Interact Card / Active NPC & Cat Interaction Cards */}
                {(nearInteractTarget || activeNpcDialogue || activeInteractCard || voiceCorrection || voiceSuccessBanner || micFallbackNote) && (
                  <div
                    className={`pointer-events-none absolute z-20 left-3 right-3 sm:left-16 sm:right-auto sm:max-w-md space-y-2 ${
                      isFullscreen ? 'bottom-[calc(var(--hud-dock-h,96px)+12px)]' : 'bottom-3'
                    }`}
                  >
                    {activeNpcDialogue && (
                      <div
                        data-testid="town-npc-dialogue-card"
                        className="pointer-events-auto bg-white/95 dark:bg-[var(--stage-control-bg)] rounded-2xl border border-emerald-300 dark:border-emerald-700/80 shadow-lg p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                              {activeNpcDialogue.profile.npcName} · {activeNpcDialogue.profile.roleTitle} ({activeNpcDialogue.profile.cefr})
                            </p>
                            <div className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 leading-snug">
                              <InteractiveText
                                text={
                                  activeNpcDialogue.selectedChoice
                                    ? activeNpcDialogue.selectedChoice.replyText
                                    : activeNpcDialogue.profile.greeting
                                }
                                showRussian={progress.showRussian}
                                sourceContext={{
                                  originMode: 'town',
                                  originLabel: `Meowland · ${activeNpcDialogue.profile.npcName}`,
                                  originDetail: activeNpcDialogue.profile.roleTitle,
                                  districtId: currentDistrict?.id,
                                }}
                                onSpeak={onSpeak}
                                onMeow={() => onMeow('curious')}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveNpcDialogue(null)}
                            aria-label="Close NPC conversation"
                            className="min-w-[30px] min-h-[30px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-500 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] flex items-center justify-center shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {activeNpcDialogue.selectedChoice ? (
                          <p className="text-[11px] text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-2.5 py-1.5">
                            <span className="font-bold">Tip: </span>
                            {activeNpcDialogue.selectedChoice.vocabTip}
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {activeNpcDialogue.profile.choices.map((ch, idx) => (
                              <button
                                key={ch.id}
                                type="button"
                                data-testid={`town-npc-choice-${idx}`}
                                onClick={() => handleSelectNpcRoleplayChoice(ch)}
                                className="min-h-[34px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:border-emerald-300 text-left text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] transition-colors"
                              >
                                &ldquo;{ch.label}&rdquo;
                              </button>
                            ))}
                          </div>
                        )}

                        {!activeNpcDialogue.favorFulfilled && (
                          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-amber-950 dark:text-amber-300 leading-snug">
                              <span className="font-bold">Favor: </span>
                              {activeNpcDialogue.profile.favorPrompt}
                            </span>
                            {(inventoryState.ownedItemCounts[
                              activeNpcDialogue.profile.favoriteItemId
                            ] ?? 0) > 0 &&
                              activeNpcDialogue.target && (
                                <button
                                  type="button"
                                  data-testid="town-npc-favor-btn"
                                  onClick={() =>
                                    handleTriggerCatInteraction(
                                      activeNpcDialogue.target,
                                      activeNpcDialogue.profile.favoriteItemId
                                    )
                                  }
                                  className="min-h-[30px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold whitespace-nowrap shrink-0"
                                >
                                  Give {getFavoriteItemLabel(activeNpcDialogue.profile.favoriteItemId)}
                                </button>
                              )}
                          </div>
                        )}
                      </div>
                    )}
                    {nearInteractTarget && (
                      <div
                        data-testid="town-cat-interact-bar"
                        className="pointer-events-auto bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700/80 rounded-2xl px-3 py-2 flex items-center justify-between gap-2 shadow-md"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-950 dark:text-emerald-300 truncate">
                            Near {nearInteractTarget.name}
                          </p>
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 truncate">
                            {
                              resolveCatInteractionPrompt(
                                inventoryState.equippedItemId,
                                nearInteractTarget
                              ).sentence
                            }
                          </p>
                        </div>
                        <button
                          type="button"
                          data-testid="town-cat-interact-btn"
                          onClick={() => handleTriggerCatInteraction(nearInteractTarget)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          {
                            resolveCatInteractionPrompt(
                              inventoryState.equippedItemId,
                              nearInteractTarget
                            ).buttonText
                          }
                        </button>
                      </div>
                    )}

                    {activeInteractCard && (
                      <div
                        data-testid="town-interact-learning-card"
                        className="pointer-events-auto bg-white/95 dark:bg-[var(--stage-control-bg)] rounded-2xl border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 shadow-md flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            {activeInteractCard.actionLabel} · {activeInteractCard.cefr}
                          </p>
                          <div className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                            <InteractiveText
                              text={activeInteractCard.sentence}
                              showRussian={progress.showRussian}
                              sourceContext={{
                                originMode: 'town',
                                originLabel: `Meowland · ${currentDistrict?.title ?? activeLocationSpec.title}`,
                                originDetail: `${activeInteractCard.actionLabel} · ${activeInteractCard.cefr}`,
                                visualTag: currentDistrict?.title ?? activeLocationSpec.title,
                                districtId: currentDistrict?.id,
                                lessonId: activeInteractCard.lessonId,
                              }}
                              onSpeak={onSpeak}
                              onMeow={() => onMeow('curious')}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSpeak(activeInteractCard.sentence)}
                            aria-label="Speak interaction sentence"
                            className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-center"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          {onStartLessonById && (
                            <button
                              type="button"
                              onClick={() => onStartLessonById(activeInteractCard.lessonId)}
                              className="min-h-[36px] px-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <BookOpen className="w-3 h-3 text-[#6ED3A7]" />
                              {activeInteractCard.cefr}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setActiveInteractCard(null)}
                            aria-label="Dismiss card"
                            className="min-w-[36px] min-h-[36px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-center"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {voiceCorrection && (
                      <div
                        data-testid="town-voice-correction"
                        className="pointer-events-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 px-3 py-2 shadow-md flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-[var(--text-primary)]">{voiceCorrection.message}</p>
                          <p className="text-amber-900 dark:text-amber-300 font-medium mt-0.5">
                            {voiceCorrection.hint}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVoiceCorrection(null)}
                          aria-label="Dismiss tip"
                          className="min-w-[32px] min-h-[32px] rounded-lg bg-white dark:bg-[var(--surface-card)] border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {voiceSuccessBanner && !voiceCorrection && (
                      <div
                        data-testid="town-voice-status"
                        className="pointer-events-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-300 dark:border-emerald-700/80 px-3 py-2 shadow-md text-xs font-semibold text-emerald-950 dark:text-emerald-300 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="truncate">{voiceSuccessBanner}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVoiceSuccessBanner(null)}
                          aria-label="Dismiss status"
                          className="min-w-[30px] min-h-[30px] rounded-lg bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {micFallbackNote && (
                      <div className="pointer-events-auto rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 shadow-md text-xs text-amber-900 dark:text-amber-300 flex items-center justify-between gap-2">
                        <span>{micFallbackNote}</span>
                        <button
                          type="button"
                          onClick={() => setMicFallbackNote(null)}
                          aria-label="Dismiss mic note"
                          className="min-w-[30px] min-h-[30px] rounded-lg bg-white dark:bg-[var(--surface-card)] border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Fullscreen On-Demand Floating D-Pad (Bottom Left strictly above --hud-dock-h) */}
                {isFullscreen && dpadOpen && (
                  <div className="pointer-events-auto absolute bottom-[calc(var(--hud-dock-h,96px)+12px)] left-3 z-20 bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-2xl p-2 shadow-lg">
                    {touchDpadPad}
                  </div>
                )}

                {/* Fullscreen On-Demand Centered Modal Drawer Sheet */}
                {isFullscreen && activeToolSheet && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs pointer-events-auto"
                    style={{
                      paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
                      paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
                      paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
                      paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
                    }}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        setActiveToolSheet(null);
                      }
                    }}
                  >
                    <div className="w-full max-w-lg max-h-full min-h-0 flex flex-col shadow-2xl rounded-2xl overflow-hidden">
                      <MeowlandWorldDrawers
                        activeSheet={activeToolSheet}
                        onClose={() => setActiveToolSheet(null)}
                        inModal
                        isGrandWorld={isGrandWorld}
                        activeLocationSpec={activeLocationSpec}
                        catPos={catPos}
                        playerYaw={playerYaw}
                        currentDistrict={currentDistrict}
                        completedIds={completedIds}
                        showRussian={progress.showRussian}
                        geminiEnabled={geminiEnabled}
                        playbackRate={playbackRate}
                        onCyclePlaybackRate={() => setPlaybackRate((r) => cycleSlowMoPlaybackRate(r))}
                        onSpeak={onSpeak}
                        onMeow={onMeow}
                        onOpenOutfitShop={onOpenOutfitShop}
                        onStartLessonById={onStartLessonById}
                        onJumpToDistrict={handleJumpToDistrict}
                        onJumpToIslandDistrict={handleJumpToIslandDistrict}
                        activeIslandId={activeIslandId}
                        litBeaconIslandIds={litBeaconIslandIds}
                        onOpenArchipelagoModal={isGrandWorld ? handleOpenArchipelagoModal : undefined}
                        inventoryState={inventoryState}
                        signCustomText={signCustomText}
                        onChangeSignText={setSignCustomText}
                        propFeedback={propFeedback}
                        onDismissPropFeedback={() => setPropFeedback(null)}
                        onEquipItem={handleEquipItem}
                        onBuyItem={handleBuyItem}
                        onBuyPlaceable={handleBuyPlaceable}
                        onPlaceSelectedProp={handlePlaceSelectedProp}
                        effectiveCityQuests={effectiveCityQuests}
                        completedQuestsCount={completedQuestsCount}
                        questCefrFilter={questCefrFilter}
                        onChangeQuestCefrFilter={setQuestCefrFilter}
                        quickCheckFeedback={quickCheckFeedback}
                        onQuickCheckAnswer={handleQuickCheckAnswer}
                        onAdvanceCityQuests={advanceCityQuests}
                        completedTrialIds={meowlandState.completedTrialIds ?? []}
                        trialBestStars={meowlandState.trialBestStars ?? {}}
                        dailyPatrolCompletedToday={getDailyPatrolStatus({
                          ...progress,
                          meowlandProgress: meowlandState,
                        }).completedToday}
                        dailyPatrolCount={meowlandState.dailyPatrolCount ?? 0}
                        onOpenTrial={isGrandWorld ? handleOpenTrial : undefined}
                        onClaimDailyPatrol={isGrandWorld ? handleClaimDailyPatrolLocal : undefined}
                        mp={mp}
                        scavengerState={scavengerState}
                        onSelectHintTrinket={handleSelectHintTrinket}
                        copiedRoomCode={copiedRoomCode}
                        onCopyInviteCode={handleCopyInviteCode}
                        onJumpToFriend={handleJumpToFriend}
                        friendChatInput={friendChatInput}
                        onChangeFriendChatInput={setFriendChatInput}
                        onSwitchToQuests={() => setActiveToolSheet('quests')}
                        activeHotspot={activeHotspot}
                        onSelectHotspot={handleSelectHotspot}
                        onRunCommand={handleRunCommand}
                        voiceLevel={voiceLevel}
                        activeVoiceChallenge={activeVoiceChallenge}
                        showVoiceHints={showVoiceHints}
                        onToggleVoiceHints={() => setShowVoiceHints((v) => !v)}
                        coachPromptState={coachPromptState}
                        messages={messages}
                        deckHighlightWords={deckHighlightWords}
                        onOpenVocabDeck={onOpenVocabDeck}
                      />
                    </div>
                  </div>
                )}

                {/* Fullscreen Left Vertical Round Hubs */}
                {isFullscreen && seaHudMode === 'docked' && isGrandWorld && (
                  <div
                    ref={roundHubsRef}
                    data-testid="town-round-hubs"
                    className="pointer-events-auto absolute left-[max(0.5rem,env(safe-area-inset-left))] top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1 sm:gap-1.5 max-h-[calc(100vh-90px)] overflow-y-auto no-scrollbar py-1 px-0.5"
                  >
                    {/* 1. Map */}
                    <button
                      type="button"
                      data-testid="town-minimap-toggle"
                      onClick={() => toggleToolSheet('districts')}
                      aria-expanded={activeToolSheet === 'districts'}
                      aria-label="Map"
                      title="Map"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'districts'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <Compass className="w-4 h-4" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Map
                        </span>
                      )}
                    </button>

                    {/* 2. Bag */}
                    <button
                      type="button"
                      data-testid="town-bag-toggle"
                      onClick={() => toggleToolSheet('bag')}
                      aria-expanded={activeToolSheet === 'bag'}
                      aria-label="Bag"
                      title="Bag"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'bag'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <Backpack className="w-4 h-4" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Bag
                        </span>
                      )}
                    </button>

                    {/* 3. Quests */}
                    <button
                      type="button"
                      data-testid="town-quests-toggle"
                      onClick={() => toggleToolSheet('quests')}
                      aria-expanded={activeToolSheet === 'quests'}
                      aria-label={`Quests ${completedQuestsCount}/${GRAND_WORLD_QUESTS.length}`}
                      title={`Quests ${completedQuestsCount}/${GRAND_WORLD_QUESTS.length}`}
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'quests'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold inline-flex items-center justify-center tabular-nums ring-1 ring-white">
                        {completedQuestsCount}
                      </span>
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm tabular-nums">
                          Quests {completedQuestsCount}/{GRAND_WORLD_QUESTS.length}
                        </span>
                      )}
                    </button>

                    {/* 4. Friends */}
                    <button
                      type="button"
                      data-testid="town-friends-toggle"
                      onClick={() => toggleToolSheet('friends')}
                      aria-expanded={activeToolSheet === 'friends'}
                      aria-label="Friends"
                      title="Friends"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'friends'
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <Users className="w-4 h-4" />
                      {mp.remotePlayers.length > 0 && (
                        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[9px] font-extrabold inline-flex items-center justify-center tabular-nums ring-1 ring-white">
                          {mp.remotePlayers.length}
                        </span>
                      )}
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Friends
                        </span>
                      )}
                    </button>

                    <div className="w-6 h-px bg-slate-200 dark:bg-[var(--border-hairline)] mx-auto my-0.5" />

                    {/* 5. Return / Sail */}
                    {isOnIsland ? (
                      <button
                        type="button"
                        data-testid="town-return-by-boat-btn-fs"
                        disabled={isVoyaging}
                        onClick={handleReturnByBoat}
                        aria-label={t('archipelago.sailBackMainland')}
                        title={t('archipelago.sailBackMainland')}
                        className="group relative mx-auto w-10 h-10 rounded-full border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white shadow-sm flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Ship className="w-4 h-4" />
                        {!hudMinimalMode && (
                          <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                            Return
                          </span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="town-sail-to-island-btn-fs"
                        disabled={isVoyaging}
                        onClick={() => handleSailToIsland(recommendedIslandId)}
                        aria-label={t('archipelago.sailToNamed', { zone: recommendedIslandSpec.name })}
                        title={t('archipelago.sailToNamed', { zone: recommendedIslandSpec.name })}
                        className="group relative mx-auto w-10 h-10 rounded-full border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-white shadow-sm flex items-center justify-center shrink-0 transition-colors"
                      >
                        <Ship className="w-4 h-4" />
                        {!hudMinimalMode && (
                          <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                            Sail
                          </span>
                        )}
                      </button>
                    )}

                    {/* 6. Islands */}
                    <button
                      type="button"
                      data-testid="town-voyage-toggle"
                      onClick={() => handleOpenArchipelagoModal(activeIslandId)}
                      aria-label={t('archipelago.voyageBtn')}
                      title={t('archipelago.voyageBtn')}
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        archipelagoModalOpen || activeIslandId !== 'lighthouse-port'
                          ? 'bg-sky-700 border-sky-700 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-sky-200 dark:border-sky-800/70 text-sky-800 dark:text-sky-300 hover:bg-sky-50'
                      }`}
                    >
                      <Anchor className="w-4 h-4" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Islands
                        </span>
                      )}
                    </button>

                    {/* 7. Tasks */}
                    <button
                      type="button"
                      data-testid="town-fullscreen-hotspots-toggle"
                      onClick={() => toggleToolSheet('hotspots')}
                      aria-expanded={activeToolSheet === 'hotspots'}
                      aria-label="Tasks"
                      title="Tasks"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'hotspots'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Tasks
                        </span>
                      )}
                    </button>

                    <div className="w-6 h-px bg-slate-200 dark:bg-[var(--border-hairline)] mx-auto my-0.5" />

                    {/* 8. Coach */}
                    <button
                      type="button"
                      data-testid="town-coach-drawer-toggle"
                      onClick={() => toggleToolSheet('coach')}
                      aria-expanded={activeToolSheet === 'coach'}
                      aria-label="Coach"
                      title="Coach"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        activeToolSheet === 'coach'
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          Coach
                        </span>
                      )}
                    </button>

                    {/* 9. D-Pad */}
                    <button
                      type="button"
                      data-testid="town-fullscreen-dpad-toggle"
                      onClick={() => setDpadOpen((v) => !v)}
                      aria-expanded={dpadOpen}
                      aria-label="D-Pad"
                      title="D-Pad"
                      className={`group relative mx-auto w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                        dpadOpen
                          ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                      }`}
                    >
                      <Gamepad2 className="w-4 h-4" />
                      {!hudMinimalMode && (
                        <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                          D-Pad
                        </span>
                      )}
                    </button>

                    {/* 10. More (sideways popover menu to the right) */}
                    <div ref={moreMenuRef} className="relative mx-auto">
                      <button
                        type="button"
                        data-testid="town-more-menu-toggle"
                        onClick={() => setMoreMenuOpen((v) => !v)}
                        aria-expanded={moreMenuOpen}
                        aria-label="More"
                        title="More"
                        className={`group relative w-10 h-10 rounded-full border shadow-sm flex items-center justify-center shrink-0 transition-colors ${
                          moreMenuOpen
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-emerald-50'
                        }`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                        {!hudMinimalMode && (
                          <span className="pointer-events-none hidden sm:group-hover:inline-flex absolute left-12 rounded-lg bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white whitespace-nowrap shadow-sm">
                            More
                          </span>
                        )}
                      </button>

                      {moreMenuOpen && (
                        <div
                          className="absolute left-full ml-2 top-0 z-30 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--stage-control-bg)] p-1.5 shadow-lg whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              toggleHudMinimalMode();
                            }}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            {hudMinimalMode ? 'Standard' : 'Minimal'}
                          </button>
                          <button
                            type="button"
                            data-testid="meowland-quality-toggle"
                            onClick={handleCycleQualityTier}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 whitespace-nowrap shrink-0"
                          >
                            {getQualityProfile(qualityTier).label}
                          </button>
                          {isGrandWorld && activeIslandId === 'compass-atoll' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMoreMenuOpen(false);
                                setLostCompassJournalOpen((v) => !v);
                              }}
                              className="h-8 px-2.5 rounded-lg border border-amber-300 bg-amber-50 text-[11px] font-extrabold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                            >
                              Compass
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Fullscreen Variant 2 Compact Bottom Command Dock (hidden during active sailing so OpenSeaHUD owns bottom center!) */}
                {isFullscreen && seaHudMode === 'docked' && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-2.5 sm:p-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex justify-center">
                    <div
                      ref={landDockRef}
                      data-testid="town-bottom-dock"
                      className="pointer-events-auto relative w-full max-w-xl bg-white/95 dark:bg-[var(--stage-control-bg)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-2xl p-2 shadow-lg"
                    >
                      {statusLine && (
                        <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 truncate px-1 mb-1">
                          {statusLine}
                        </p>
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRunCommand(chatInput);
                        }}
                        className="flex flex-wrap sm:flex-nowrap items-center gap-1.5"
                      >
                        <button
                          type="button"
                          data-testid="town-voice-mic-btn"
                          onClick={handleToggleVoiceMic}
                          aria-label={isListeningMic ? 'Stop listening' : 'Speak to Move'}
                          title={isListeningMic ? 'Stop listening' : 'Speak to Move'}
                          className={`min-w-[38px] h-9 px-2.5 rounded-xl inline-flex items-center justify-center shrink-0 transition-colors ${
                            isListeningMic
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-[#6ED3A7]'
                          }`}
                        >
                          {isListeningMic ? (
                            <MicOff className="w-4 h-4" />
                          ) : (
                            <Mic className="w-4 h-4" />
                          )}
                        </button>

                        {(isListeningMic || voiceActiveStep) && (
                          <button
                            type="button"
                            data-testid="town-voice-stop-btn"
                            onClick={handleStopVoiceMotion}
                            aria-label="Stop cat"
                            title="Stop cat"
                            className="min-w-[38px] h-9 px-2 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-rose-600 inline-flex items-center justify-center shrink-0"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                          </button>
                        )}

                        <input
                          type="text"
                          data-testid="town-chat-input"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onFocus={() => {
                            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                              setActiveToolSheet(null);
                              setDpadOpen(false);
                            }
                          }}
                          placeholder={`Command cat, e.g. "${activeLocationSpec.suggestedCommands[0]}"`}
                          aria-label="Enter an English cat command"
                          className="flex-1 min-w-0 h-9 px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-xs text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                        />

                        <button
                          type="submit"
                          data-testid="town-chat-submit"
                          disabled={isInterpreting || !chatInput.trim()}
                          aria-label="Send command"
                          title="Send command"
                          className="min-w-[38px] h-9 px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
                        >
                          <Send className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          data-testid="town-jump-btn"
                          onClick={() => setJumpNonce((n) => n + 1)}
                          aria-label="Hop"
                          title="Hop"
                          className="h-9 px-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 inline-flex items-center justify-center"
                        >
                          Hop
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>

              {/* Windowed Mode Compact Command & Tool Bar (shown when user toggles Minimize2) */}
              {!isFullscreen && (
                <div className="space-y-2.5">
                  <section
                    data-testid="town-voice-hud"
                    aria-label="Speak to Move voice and text command controls"
                    className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3 space-y-2.5"
                  >
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleRunCommand(chatInput);
                      }}
                      className="flex items-center gap-2"
                    >
                      <button
                        type="button"
                        data-testid="town-voice-mic-btn"
                        onClick={handleToggleVoiceMic}
                        aria-pressed={isListeningMic}
                        aria-label={isListeningMic ? 'Stop listening' : 'Speak to Move'}
                        className={`min-h-[42px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                          isListeningMic
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {isListeningMic ? (
                          <MicOff className="w-4 h-4" />
                        ) : (
                          <Mic className="w-4 h-4 text-[#6ED3A7]" />
                        )}
                        <span className="hidden sm:inline">
                          {isListeningMic ? 'Stop' : micSupported ? 'Speak' : 'Mic Off'}
                        </span>
                      </button>

                      {(isListeningMic || voiceActiveStep) && (
                        <button
                          type="button"
                          data-testid="town-voice-stop-btn"
                          onClick={handleStopVoiceMotion}
                          className="min-h-[42px] px-2.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                        >
                          <Square className="w-3.5 h-3.5 text-rose-600 fill-rose-600" />
                          <span className="hidden sm:inline">Stop</span>
                        </button>
                      )}

                      <input
                        type="text"
                        data-testid="town-chat-input"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder={`Command cat, e.g. "${activeLocationSpec.suggestedCommands[0]}"`}
                        aria-label="Enter an English cat command"
                        className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                      />

                      <button
                        type="submit"
                        data-testid="town-chat-submit"
                        disabled={isInterpreting || !chatInput.trim()}
                        aria-label="Send command"
                        className="min-w-[42px] min-h-[42px] px-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0"
                      >
                        <Send className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        data-testid="town-jump-btn"
                        onClick={() => setJumpNonce((n) => n + 1)}
                        className="min-h-[42px] px-3.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                      >
                        Hop
                      </button>
                    </form>

                    {/* Windowed Mode Tool Bar: ZERO overflow-x-auto, ≤ 5 single-word buttons + More ▾ popover */}
                    <div className="flex flex-nowrap items-center gap-1.5">
                      {isGrandWorld && (
                        <>
                          {isOnIsland ? (
                            <button
                              type="button"
                              data-testid="town-return-by-boat-dock-btn"
                              disabled={isVoyaging}
                              onClick={handleReturnByBoat}
                              aria-label={t('archipelago.sailBackMainland')}
                              className="h-9 px-3 rounded-xl border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-xs font-bold text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
                            >
                              <Ship className="w-3.5 h-3.5 shrink-0" />
                              <span>Return</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              data-testid="town-sail-to-island-btn"
                              disabled={isVoyaging}
                              onClick={() => handleSailToIsland(recommendedIslandId)}
                              aria-label={t('archipelago.sailToNamed', { zone: recommendedIslandSpec.name })}
                              className="h-9 px-3 rounded-xl border border-sky-600 bg-sky-700 hover:bg-sky-800 disabled:opacity-60 text-xs font-bold text-white inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 transition-colors"
                            >
                              <Ship className="w-3.5 h-3.5 shrink-0" />
                              <span>Sail</span>
                            </button>
                          )}

                          <button
                            type="button"
                            data-testid="town-voyage-toggle"
                            onClick={() => handleOpenArchipelagoModal(activeIslandId)}
                            aria-label={t('archipelago.voyageBtn')}
                            className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                              archipelagoModalOpen || activeIslandId !== 'lighthouse-port'
                                ? 'bg-sky-700 border-sky-700 text-white'
                                : 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800/70 text-sky-900 dark:text-sky-300 hover:bg-sky-100'
                            }`}
                          >
                            <Anchor className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden min-[420px]:inline">Islands</span>
                          </button>

                          <button
                            type="button"
                            data-testid="town-minimap-toggle"
                            onClick={() => toggleToolSheet('districts')}
                            aria-expanded={activeToolSheet === 'districts'}
                            aria-label="Map"
                            className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              activeToolSheet === 'districts'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            <Compass className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden min-[420px]:inline">Map</span>
                          </button>

                          <button
                            type="button"
                            data-testid="town-bag-toggle"
                            onClick={() => toggleToolSheet('bag')}
                            aria-expanded={activeToolSheet === 'bag'}
                            aria-label="Bag"
                            className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              activeToolSheet === 'bag'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            <Backpack className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden min-[420px]:inline">Bag</span>
                          </button>
                        </>
                      )}

                      <div ref={windowedMoreRef} className="relative shrink-0">
                        <button
                          type="button"
                          data-testid="town-windowed-more-toggle"
                          onClick={() => setWindowedMoreOpen((v) => !v)}
                          aria-expanded={windowedMoreOpen}
                          aria-label="More"
                          className={`h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                            windowedMoreOpen
                              ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                              : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />
                          <span>More</span>
                        </button>

                        <div
                          className={
                            windowedMoreOpen
                              ? 'absolute left-0 top-[calc(100%+6px)] z-30 flex flex-wrap items-center gap-1.5 w-64 sm:w-auto sm:flex-nowrap rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--stage-control-bg)] p-2 shadow-lg'
                              : 'hidden'
                          }
                        >
                          {isGrandWorld && (
                            <>
                              <button
                                type="button"
                                data-testid="town-quests-toggle"
                                onClick={() => {
                                  setWindowedMoreOpen(false);
                                  toggleToolSheet('quests');
                                }}
                                aria-expanded={activeToolSheet === 'quests'}
                                className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                                  activeToolSheet === 'quests'
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100'
                                }`}
                              >
                                <Award className="w-3.5 h-3.5 shrink-0" />
                                <span className="tabular-nums">
                                  Quests {completedQuestsCount}/{GRAND_WORLD_QUESTS.length}
                                </span>
                              </button>

                              <button
                                type="button"
                                data-testid="town-friends-toggle"
                                onClick={() => {
                                  setWindowedMoreOpen(false);
                                  toggleToolSheet('friends');
                                }}
                                aria-expanded={activeToolSheet === 'friends'}
                                className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                                  activeToolSheet === 'friends'
                                    ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                    : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100'
                                }`}
                              >
                                <Users className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {mp.remotePlayers.length > 0
                                    ? `Friends ${mp.remotePlayers.length}`
                                    : 'Friends'}
                                </span>
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            data-testid="town-mobile-hotspots-toggle"
                            onClick={() => {
                              setWindowedMoreOpen(false);
                              toggleToolSheet('hotspots');
                            }}
                            aria-expanded={activeToolSheet === 'hotspots'}
                            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              activeToolSheet === 'hotspots'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100'
                            }`}
                          >
                            <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="tabular-nums">
                              Tasks {solvedInActive}/{totalInActive}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-testid="town-chat-toggle"
                            onClick={() => {
                              setWindowedMoreOpen(false);
                              toggleToolSheet('coach');
                            }}
                            aria-expanded={activeToolSheet === 'coach'}
                            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              activeToolSheet === 'coach'
                                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            <span>Coach</span>
                          </button>

                          <button
                            type="button"
                            data-testid="town-dpad-toggle"
                            onClick={() => {
                              setWindowedMoreOpen(false);
                              setDpadOpen((v) => !v);
                            }}
                            aria-expanded={dpadOpen}
                            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                              dpadOpen
                                ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                                : 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100'
                            }`}
                          >
                            <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                            <span>D-Pad</span>
                          </button>

                          <button
                            type="button"
                            data-testid="town-slowmo-btn"
                            onClick={() => setPlaybackRate((r) => cycleSlowMoPlaybackRate(r))}
                            title="Toggle Slow-Mo physics playback speed"
                            className={`h-9 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                              playbackRate < 1
                                ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)]'
                            }`}
                          >
                            <Gauge className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            {formatPlaybackRateLabel(playbackRate)}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>

                  {dpadOpen && (
                    <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      {touchDpadPad}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
                            {lastVoicePlan?.recognized
                              ? lastVoicePlan.normalizedSentence
                              : lastExecutedCommand
                                ? lastExecutedCommand.normalizedSentence
                                : physicsNote ?? coachPromptState.prompt}
                          </span>
                        </div>
                        {(lastVoicePlan?.recognized || lastExecutedCommand) && (
                          <code className="inline-block font-mono text-[11px] bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-0.5 text-emerald-800 dark:text-emerald-300">
                            {lastVoicePlan?.recognized
                              ? lastVoicePlan.vectorFormula
                              : lastExecutedCommand?.vectorFormula}
                          </code>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Windowed Mode Side Drawer (only rendered when user toggles a tool tab) */}
            {!isFullscreen && activeToolSheet && (
              <div className="lg:col-span-4 min-w-0">
                <MeowlandWorldDrawers
                  activeSheet={activeToolSheet}
                  onClose={() => setActiveToolSheet(null)}
                  isGrandWorld={isGrandWorld}
                  activeLocationSpec={activeLocationSpec}
                  catPos={catPos}
                  playerYaw={playerYaw}
                  currentDistrict={currentDistrict}
                  completedIds={completedIds}
                  showRussian={progress.showRussian}
                  geminiEnabled={geminiEnabled}
                  playbackRate={playbackRate}
                  onCyclePlaybackRate={() => setPlaybackRate((r) => cycleSlowMoPlaybackRate(r))}
                  onSpeak={onSpeak}
                  onMeow={onMeow}
                  onOpenOutfitShop={onOpenOutfitShop}
                  onStartLessonById={onStartLessonById}
                  onJumpToDistrict={handleJumpToDistrict}
                  onJumpToIslandDistrict={handleJumpToIslandDistrict}
                  activeIslandId={activeIslandId}
                  litBeaconIslandIds={litBeaconIslandIds}
                  onOpenArchipelagoModal={isGrandWorld ? handleOpenArchipelagoModal : undefined}
                  inventoryState={inventoryState}
                  signCustomText={signCustomText}
                  onChangeSignText={setSignCustomText}
                  propFeedback={propFeedback}
                  onDismissPropFeedback={() => setPropFeedback(null)}
                  onEquipItem={handleEquipItem}
                  onBuyItem={handleBuyItem}
                  onBuyPlaceable={handleBuyPlaceable}
                  onPlaceSelectedProp={handlePlaceSelectedProp}
                  effectiveCityQuests={effectiveCityQuests}
                  completedQuestsCount={completedQuestsCount}
                  questCefrFilter={questCefrFilter}
                  onChangeQuestCefrFilter={setQuestCefrFilter}
                  quickCheckFeedback={quickCheckFeedback}
                  onQuickCheckAnswer={handleQuickCheckAnswer}
                  onAdvanceCityQuests={advanceCityQuests}
                  completedTrialIds={meowlandState.completedTrialIds ?? []}
                  trialBestStars={meowlandState.trialBestStars ?? {}}
                  dailyPatrolCompletedToday={getDailyPatrolStatus({
                    ...progress,
                    meowlandProgress: meowlandState,
                  }).completedToday}
                  dailyPatrolCount={meowlandState.dailyPatrolCount ?? 0}
                  onOpenTrial={isGrandWorld ? handleOpenTrial : undefined}
                  onClaimDailyPatrol={isGrandWorld ? handleClaimDailyPatrolLocal : undefined}
                  mp={mp}
                  scavengerState={scavengerState}
                  onSelectHintTrinket={handleSelectHintTrinket}
                  copiedRoomCode={copiedRoomCode}
                  onCopyInviteCode={handleCopyInviteCode}
                  onJumpToFriend={handleJumpToFriend}
                  friendChatInput={friendChatInput}
                  onChangeFriendChatInput={setFriendChatInput}
                  onSwitchToQuests={() => setActiveToolSheet('quests')}
                  activeHotspot={activeHotspot}
                  onSelectHotspot={handleSelectHotspot}
                  onRunCommand={handleRunCommand}
                  voiceLevel={voiceLevel}
                  activeVoiceChallenge={activeVoiceChallenge}
                  showVoiceHints={showVoiceHints}
                  onToggleVoiceHints={() => setShowVoiceHints((v) => !v)}
                  coachPromptState={coachPromptState}
                  messages={messages}
                  deckHighlightWords={deckHighlightWords}
                  onOpenVocabDeck={onOpenVocabDeck}
                />
              </div>
            )}
          </div>

          {isGrandWorld && (
            <ArchipelagoVoyageModal
              isOpen={archipelagoModalOpen}
              progress={{ ...progress, meowlandProgress: meowlandState }}
              activeIslandId={activeIslandId}
              initialFocusIslandId={archipelagoFocusIslandId}
              isVoyaging={isVoyaging}
              onClose={() => setArchipelagoModalOpen(false)}
              onSailToIsland={handleSailToIsland}
              onSubmitChallenge={handleArchipelagoChallengeSubmit}
              onSpeak={onSpeak}
              onMeow={onMeow}
              onOpenTrial={handleOpenTrial}
            />
          )}

          {isGrandWorld && (
            <MeowlandTrialModal
              trial={activeTrialId ? getMeowlandTrialById(activeTrialId) : null}
              progress={{ ...progress, meowlandProgress: meowlandState }}
              onClose={() => setActiveTrialId(null)}
              onCompleteTrialRun={handleCompleteTrialRun}
              onSpeak={onSpeak}
              onMeow={onMeow}
            />
          )}

          {isGrandWorld && (
            <LostCompassQuestModal
              open={lostCompassJournalOpen && canOpenClueDrawer}
              questState={lostCompassState}
              showCompassJournal={activeIslandId === 'compass-atoll'}
              activePuzzle={activeIslandPuzzle}
              puzzleSolved={Boolean(
                activeIslandPuzzle &&
                  (meowlandState.solvedIslandPuzzleIds ?? []).includes(activeIslandPuzzle.id)
              )}
              onSpeak={onSpeak}
              onClose={() => setLostCompassJournalOpen(false)}
            />
          )}

          {isGrandWorld && (
            <OpenSeaEventModal
              event={activeSeaEvent}
              openSea={openSeaState}
              coins={coins}
              reducedMotion={progress.reducedMotion || progress.staticSceneMode}
              onSpeak={onSpeak}
              onClose={handleOpenSeaEventClose}
              onMerchantResolve={handleMerchantResolve}
              onPirateSlotResolve={handlePirateSlotResolve}
              onDerelictSceneResolve={handleDerelictSceneResolve}
              onMicroIslandResolve={handleMicroIslandResolve}
              onWhirlpoolResolve={handleWhirlpoolResolve}
              onBottleResolve={handleBottleResolve}
              onRematchResolve={handleRematchResolve}
              onSailToIsland={handleSailToIsland}
            />
          )}
        </div>
      )}
    </div>
  );
};
