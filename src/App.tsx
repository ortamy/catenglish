import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Maximize2, Minimize2, X } from 'lucide-react';
import { neuralTts } from './audio/neuralTtsService';
import {
  playCatChirp,
  playCatMeow,
  speakEnglish,
  stopSpeaking,
  warmupVoiceEngine,
} from './audio/soundEffects';
import type { SpeakOptions } from './audio/ttsVoices';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CatLoadingStage } from './components/CatLoadingStage';
import { LegalDocsModal } from './components/LegalDocsModal';
import { FooterNavDestination, SiteFooter } from './components/SiteFooter';
import type { CatalogFilter } from './components/LearnView';
import type { LessonCompletionSummary } from './components/LessonCompleteOverlay';
import { AppTab, TopNav } from './components/TopNav';
import { I18nProvider, useI18n } from './context/I18nContext';
import { WordLookupProvider } from './context/WordLookupContext';

const MysteryDropBanner = lazy(() =>
  import('./components/MysteryDropBanner').then((m) => ({ default: m.MysteryDropBanner }))
);

const AccountSyncModal = lazy(() =>
  import('./components/AccountSyncModal').then((m) => ({ default: m.AccountSyncModal }))
);
const ArcadeView = lazy(() =>
  import('./components/ArcadeView').then((m) => ({ default: m.ArcadeView }))
);
const CatCinemaView = lazy(() =>
  import('./components/CatCinemaView').then((m) => ({ default: m.CatCinemaView }))
);
const CatGambitView = lazy(() =>
  import('./components/CatGambitView').then((m) => ({ default: m.CatGambitView }))
);
const CatLabView = lazy(() =>
  import('./components/CatLabView').then((m) => ({ default: m.CatLabView }))
);
const CatOutfitShopView = lazy(() =>
  import('./components/CatOutfitShopView').then((m) => ({ default: m.CatOutfitShopView }))
);
const CatTownView = lazy(() =>
  import('./components/CatTownView').then((m) => ({ default: m.CatTownView }))
);
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const DictionaryView = lazy(() =>
  import('./components/DictionaryView').then((m) => ({ default: m.DictionaryView }))
);
const First60sExperience = lazy(() =>
  import('./components/First60sExperience').then((m) => ({ default: m.First60sExperience }))
);
const GamesHubView = lazy(() =>
  import('./components/GamesHubView').then((m) => ({ default: m.GamesHubView }))
);
const InviteEarnView = lazy(() =>
  import('./components/InviteEarnView').then((m) => ({ default: m.InviteEarnView }))
);
const KidsAlphabetView = lazy(() =>
  import('./components/KidsAlphabetView').then((m) => ({ default: m.KidsAlphabetView }))
);
const LandingView = lazy(() =>
  import('./components/LandingView').then((m) => ({ default: m.LandingView }))
);
const LearnView = lazy(() =>
  import('./components/LearnView').then((m) => ({ default: m.LearnView }))
);
const LessonCompleteOverlay = lazy(() =>
  import('./components/LessonCompleteOverlay').then((m) => ({ default: m.LessonCompleteOverlay }))
);
const LessonPlayer = lazy(() =>
  import('./components/LessonPlayer').then((m) => ({ default: m.LessonPlayer }))
);
const ModeDetailView = lazy(() =>
  import('./components/ModeDetailView').then((m) => ({ default: m.ModeDetailView }))
);
const MultiplayerView = lazy(() =>
  import('./components/MultiplayerView').then((m) => ({ default: m.MultiplayerView }))
);
const PhysicsPuzzlesView = lazy(() =>
  import('./components/PhysicsPuzzlesView').then((m) => ({ default: m.PhysicsPuzzlesView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const ProgressView = lazy(() =>
  import('./components/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const QuickSessionModal = lazy(() =>
  import('./components/QuickSessionModal').then((m) => ({ default: m.QuickSessionModal }))
);
const QuickSetupFlow = lazy(() =>
  import('./components/QuickSetupFlow').then((m) => ({ default: m.QuickSetupFlow }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const SleuthpawyFullscreenShell = lazy(() =>
  import('./components/SleuthpawyFullscreenShell').then((m) => ({
    default: m.SleuthpawyFullscreenShell,
  }))
);
const SleuthpawyIntroView = lazy(() =>
  import('./components/SleuthpawyIntroView').then((m) => ({ default: m.SleuthpawyIntroView }))
);
const TalkWithCatView = lazy(() =>
  import('./components/TalkWithCatView').then((m) => ({ default: m.TalkWithCatView }))
);
const VocabDeckView = lazy(() =>
  import('./components/VocabDeckView').then((m) => ({ default: m.VocabDeckView }))
);
const WordDetectiveView = lazy(() =>
  import('./components/WordDetectiveView').then((m) => ({ default: m.WordDetectiveView }))
);
const CatStage = lazy(() =>
  import('./three/CatStage').then((m) => ({ default: m.CatStage }))
);
import { BADGE_DEFINITIONS } from './data/badges';
import {
  loadCurriculumBundle,
  loadCurriculumLessons,
  loadVocabDeckCatalog,
  peekCurriculumBundle,
  peekVocabDeckCatalog,
} from './data/lazyDatasets';
import { VOCAB_CARD_SUMMARY_ENTRIES } from './data/vocabCardIndex';
import { BadgeActionTarget } from './engine/badgesEngine';
import { GrandWorldDistrictId } from './engine/catTownWorld';
import { GameModeId, getGameModeSpec } from './engine/gamesCatalog';
import {
  type CatNeedKind,
  grantMeowlandUnlockInProgress,
  performCatCareNeedInProgress,
  purchaseEmoteInProgress,
  purchaseOrToggleDecorInProgress,
  purchaseOrToggleStateInProgress,
  purchaseOrToggleToyInProgress,
  purchaseOrToggleWishInProgress,
  resolveLostToyMicroStoryInProgress,
  syncShopInventoryToMeowlandState,
} from './engine/catCareAndCatalogEngine';
import {
  CatOutfitSetId,
  purchaseOutfitInProgress,
  purchaseOutfitSetInProgress,
  resolveEffectiveEquippedOutfits,
  selectCatPersonaInProgress,
} from './engine/catOutfitShopEngine';
import {
  loadInventoryState as loadMeowlandInventoryState,
  saveInventoryState as saveMeowlandInventoryState,
  type MeowlandItemId,
  type MeowlandPlaceableId,
} from './engine/meowlandInventoryEngine';
import {
  toggleEquipCryptoItemInProgress,
  unlockCryptoItemInProgress,
} from './engine/cryptoStoreEngine';
import {
  activateReferralAttributionInProgress,
  applyReferralGiftDropInProgress,
  claimSocialCrateInProgress,
  normalizeReferralCode,
} from './engine/socialGrowthEngine';
import {
  generateRandomGuestNickname,
  generateUniquePlayerId,
  sanitizeNickname,
} from './engine/multiplayerEngine';
import {
  awardActivityProgress,
  awardTalkStudioXpAndCoinsInProgress,
  calculateLessonCompletionBonus,
  completeCinemaEpisodeInProgress,
  completeLessonInProgress,
  getTodayIso,
  hasCompletedFirstLearningAction,
  recordCatGambitRunInProgress,
  recordKidsAlphabetProgressInProgress,
  recordSpatialQuizAnswerInProgress,
  recordTownChallengeInProgress,
  recordTownLandmarkVisitInProgress,
  resolveReviewItemInProgress,
  solveDetectiveCaseInProgress,
  solvePhysicsPuzzleInProgress,
  solveSleuthpawyPracticeRoomInProgress,
  updateMeowlandProgressInProgress,
} from './engine/progressEngine';
import { trackProductEvent } from './engine/productAnalytics';
import { hasSavedUserProfile, resolveInitialLandingState } from './engine/landingRouting';
import {
  completeIslandChallengeInProgress,
  recordArchipelagoVoyageInProgress,
  type ArchipelagoIslandId,
} from './engine/meowlandArchipelagoEngine';
import {
  completeFirst60sOnboardingInProgress,
  completeQuickSessionInProgress,
  enqueueStumbleItemInProgress,
  type CalibrationTrackLevel,
  type StumbleRating,
} from './engine/retentionEngine';
import { buildSceneForTalkAction } from './engine/talkWithCatEngine';
import {
  formatSrsIntervalLabel,
  isLookupWordSavedInFlashcards,
  rateVocabCardInProgress,
  savePhraseToVocabDeckInProgress,
  seedStarterVocabDeckInProgress,
  toggleSaveLookupWordInProgress,
  toggleSaveVocabCardInProgress,
  VocabCaptureSourceContext,
} from './engine/vocabDeckEngine';
import type { WorldBridgeTarget } from './engine/worldBridgeEngine';
import { WordLookupEntry } from './engine/wordLookupEngine';
import {
  applyLanguagePreference,
  resolveScaffoldingMode,
  resolveUiLocale,
  toggleRussianHintsPreference,
  translate,
} from './i18n/index';
import type { ScaffoldingMode, UiLocale, UiTranslationKey } from './i18n/index';
import {
  clearProgress,
  hasVisitedLanding,
  loadProgress,
  markLandingVisited,
  saveProgress,
} from './engine/storage';
import {
  loadSeasonalPreference,
  resolveActiveSeason,
  saveSeasonalPreference,
  SEASON_SPECS,
  type SeasonalPreference,
} from './engine/seasonalThemeEngine';
import { SeasonalOverlay } from './components/SeasonalOverlay';
import {
  SlowMoPhysicsTelemetry,
  SlowMoPlaybackRate,
  SlowMoSpeedPreset,
} from './engine/slowMoPhysicsEngine';
import type {
  StagePhysicsOverride,
  StageReactionType,
  StageThinkingBubbleConfig,
  StageWordAssemblyConfig,
} from './three/CatStage';
import {
  AgeTrack,
  AiProviderConfig,
  CatDecorId,
  CatEmoteId,
  CatOutfitId,
  CatPersonaId,
  CatStateId,
  CatToyId,
  CatWishId,
  CefrLevel,
  CurriculumTopicMeta,
  ExerciseItem,
  Lesson,
  MeowlandProgressState,
  PreferredCefrChoice,
  SceneSpec,
  TalkDifficultyPreference,
  UserProgress,
  VocabCardEntry,
  VocabSrsRating,
} from './types/learning';
import { CryptoItemId, CryptoLoadout } from './types/cryptoStore';
import type { MysteryDropRecord } from './types/growth';
import { LinkedAccountSummary } from './types/multiplayer';
import type { LegalDocTab } from './types/platega';

const GUEST_PROFILE_STORAGE_KEY = 'catenglish_guest_profile_v1';

interface GuestProfile {
  playerId: string;
  nickname: string;
}

function loadGuestProfile(): GuestProfile {
  const fallback: GuestProfile = {
    playerId: generateUniquePlayerId(),
    nickname: generateRandomGuestNickname(),
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<GuestProfile>;
    const playerId =
      typeof parsed.playerId === 'string' && parsed.playerId.trim().length >= 6
        ? parsed.playerId.trim().slice(0, 48)
        : fallback.playerId;
    const nickname =
      typeof parsed.nickname === 'string' && parsed.nickname.trim().length >= 2
        ? sanitizeNickname(parsed.nickname)
        : fallback.nickname;
    return { playerId, nickname };
  } catch {
    return fallback;
  }
}

function saveGuestProfile(profile: GuestProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GUEST_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_HOME_SCENE: SceneSpec = {
  sceneId: 'box-place',
  action: 'sitInside',
  mood: 'curious',
  accessibleText: 'The cat sits inside a mint box. Drag to orbit or tap the cat.',
  caption: 'The cat is in the box. Tap a scene or start a lesson!',
};

const ViewLoadingFallback: React.FC<{
  label?: string;
  labelKey?: UiTranslationKey;
}> = ({ label, labelKey }) => {
  const { t } = useI18n();
  return (
    <CatLoadingStage
      label={labelKey ? t(labelKey) : label}
      testId="view-loading-fallback"
    />
  );
};

const ActiveModeBreadcrumb: React.FC<{
  modeId: GameModeId;
  onBackToOverview: () => void;
  onBackToGames: () => void;
}> = ({ modeId, onBackToOverview, onBackToGames }) => {
  const { t } = useI18n();
  const spec = getGameModeSpec(modeId);
  return (
    <div
      data-testid="active-mode-topbar"
      className="bg-white rounded-2xl border border-slate-200 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          data-testid="active-mode-back-overview"
          onClick={onBackToOverview}
          className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span>{spec.title} · {t('common.open')}</span>
        </button>
        <span className="text-slate-300 select-none" aria-hidden="true">
          /
        </span>
        <button
          type="button"
          data-testid="active-mode-back-games"
          onClick={onBackToGames}
          className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap"
        >
          {t('games.allGames')}
        </button>
      </div>

      <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
        {spec.levelRange} · {spec.categoryLabel}
      </span>
    </div>
  );
};

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const latestProgressRef = useRef<UserProgress>(progress);
  latestProgressRef.current = progress;

  const updateProgress = useCallback(
    (updater: (prev: UserProgress) => UserProgress): UserProgress => {
      const next = updater(latestProgressRef.current);
      latestProgressRef.current = next;
      setProgress((prev) => updater(prev));
      return next;
    },
    []
  );

  const runProgressMutation = useCallback(
    <R extends { nextProgress: UserProgress }>(compute: (prev: UserProgress) => R): R => {
      const outcome = compute(latestProgressRef.current);
      latestProgressRef.current = outcome.nextProgress;
      setProgress((prev) => compute(prev).nextProgress);
      return outcome;
    },
    []
  );

  const [previewCryptoLoadout, setPreviewCryptoLoadout] = useState<CryptoLoadout | null>(null);
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return resolveInitialLandingState(search, {
      visitedLanding: hasVisitedLanding(),
      hasSavedProfile: hasSavedUserProfile(latestProgressRef.current),
    });
  });
  const [showQuickSetupSheet, setShowQuickSetupSheet] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [showVocabDeck, setShowVocabDeck] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [lessonSessionKey, setLessonSessionKey] = useState(0);
  const [requestedLearnFilter, setRequestedLearnFilter] = useState<{
    filter: CatalogFilter;
    nonce: number;
  } | null>(null);
  const [requestedDictionaryQuery, setRequestedDictionaryQuery] = useState<{
    query: string;
    nonce: number;
  } | null>(null);
  const [completionSummary, setCompletionSummary] =
    useState<LessonCompletionSummary | null>(null);
  const [curriculumBundle, setCurriculumBundle] = useState<{
    lessons: Lesson[];
    roadmap: CurriculumTopicMeta[];
  } | null>(() => {
    const cached = peekCurriculumBundle();
    return cached ? { lessons: cached.lessons, roadmap: cached.roadmap } : null;
  });
  const [isLoadingCurriculum, setIsLoadingCurriculum] = useState(false);
  const [vocabCatalog, setVocabCatalog] = useState<VocabCardEntry[] | null>(() =>
    peekVocabDeckCatalog()
  );

  const [stageScene, setStageScene] = useState<SceneSpec>(DEFAULT_HOME_SCENE);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [replayNonce, setReplayNonce] = useState(0);
  const [slowMoEnabled, setSlowMoEnabled] = useState(false);
  const [slowMoSpeed, setSlowMoSpeed] = useState<SlowMoSpeedPreset>(0.5);
  const [labSubMode, setLabSubMode] = useState<'lab' | 'arcade' | 'puzzles'>('lab');
  const [puzzleOverride, setPuzzleOverride] = useState<StagePhysicsOverride | undefined>(undefined);
  const [puzzleTelemetry, setPuzzleTelemetry] = useState<SlowMoPhysicsTelemetry | null>(null);
  const [lessonWordAssembly, setLessonWordAssembly] = useState<StageWordAssemblyConfig | undefined>(
    undefined
  );
  const [detectiveWordAssembly, setDetectiveWordAssembly] = useState<
    StageWordAssemblyConfig | undefined
  >(undefined);
  const [kidsWordAssembly, setKidsWordAssembly] = useState<
    StageWordAssemblyConfig | undefined
  >(undefined);
  const [talkThinkingBubble, setTalkThinkingBubble] =
    useState<StageThinkingBubbleConfig | null>(null);

  // Instant frictionless guest profile (no email/password needed to play multiplayer)
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() => loadGuestProfile());
  // Optional linked account & in-memory Bearer session token (never stored in localStorage; cookie-backed on /api/auth/*)
  const [linkedAccount, setLinkedAccount] = useState<LinkedAccountSummary | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authSyncBusy, setAuthSyncBusy] = useState(false);
  const [showAccountSyncModal, setShowAccountSyncModal] = useState(false);
  const [accountSyncInitialMode, setAccountSyncInitialMode] = useState<'link' | 'login'>('link');
  const [accountSyncPrefillRefCode, setAccountSyncPrefillRefCode] = useState<string | null>(null);
  const [activeMysteryDrop, setActiveMysteryDrop] = useState<MysteryDropRecord | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [seasonalPreference, setSeasonalPreference] = useState<SeasonalPreference>(() =>
    loadSeasonalPreference()
  );
  const activeSeason = resolveActiveSeason(seasonalPreference);
  const handleSelectSeasonalPreference = useCallback((pref: SeasonalPreference) => {
    setSeasonalPreference(pref);
    saveSeasonalPreference(pref);
  }, []);
  const [showQuickSession, setShowQuickSession] = useState(false);
  const [showFirst60sReplay, setShowFirst60sReplay] = useState(false);
  const [first60sBannerMsg, setFirst60sBannerMsg] = useState<string | null>(null);
  const [legalModalTab, setLegalModalTab] = useState<LegalDocTab | null>(null);
  const [shopTargetSection, setShopTargetSection] = useState<{
    section: 'wardrobe' | 'rub' | 'crypto';
    nonce: number;
  } | null>(null);
  const [mobileStageMode, setMobileStageMode] = useState<'compact' | 'expanded' | 'collapsed'>(
    'compact'
  );
  const [detectiveViewMode, setDetectiveViewMode] = useState<'intro' | 'quick' | 'fullscreen'>(
    'intro'
  );
  const [enteredModePlay, setEnteredModePlay] = useState(false);
  const [townTarget, setTownTarget] = useState<{
    districtId?: GrandWorldDistrictId;
    openQuests?: boolean;
    nonce: number;
  } | null>(null);
  const [cinemaTarget, setCinemaTarget] = useState<{
    showId?: string;
    episodeId?: string;
    nonce: number;
  } | null>(null);
  const [detectiveTarget, setDetectiveTarget] = useState<{
    caseId: string;
    nonce: number;
  } | null>(null);
  const [dismissedVoiceNotice, setDismissedVoiceNotice] = useState(false);

  const ttsStatus = useSyncExternalStore(
    neuralTts.subscribeStatus,
    neuralTts.getStatus,
    neuralTts.getStatus
  );

  const equippedOutfits = resolveEffectiveEquippedOutfits(progress);
  const activeCatPersona = progress.activeCatPersona ?? 'classic';
  const effectivePlaybackRate: SlowMoPlaybackRate = slowMoEnabled ? slowMoSpeed : 1;
  const activeWordAssembly = activeLesson
    ? lessonWordAssembly
    : !showVocabDeck && activeTab === 'detective'
      ? detectiveWordAssembly
      : !showVocabDeck && activeTab === 'alphabet'
        ? kidsWordAssembly
        : undefined;

  const mobileStageHeightClass =
    mobileStageMode === 'collapsed'
      ? 'h-[1px] overflow-hidden opacity-0 pointer-events-none lg:h-[540px] lg:overflow-visible lg:opacity-100 lg:pointer-events-auto'
      : mobileStageMode === 'expanded'
        ? 'h-[275px] sm:h-[320px] lg:h-[540px]'
        : slowMoEnabled || activeWordAssembly
          ? 'h-[215px] sm:h-[250px] lg:h-[540px]'
          : 'h-[172px] sm:h-[215px] lg:h-[540px]';

  const renderMobileStageBar = () => (
    <div
      data-testid="mobile-stage-controls"
      className="lg:hidden mb-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5"
    >
      <span className="text-xs font-semibold text-slate-700 truncate">
        3D Stage ·{' '}
        {mobileStageMode === 'collapsed'
          ? 'Hidden'
          : mobileStageMode === 'expanded'
            ? 'Expanded'
            : 'Compact'}
      </span>
      <div className="flex items-center gap-1.5 shrink-0">
        {mobileStageMode !== 'collapsed' && (
          <button
            type="button"
            data-testid="mobile-stage-toggle-size"
            onClick={() =>
              setMobileStageMode((prev) => (prev === 'expanded' ? 'compact' : 'expanded'))
            }
            className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {mobileStageMode === 'expanded' ? (
              <>
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                Compact
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                Expand
              </>
            )}
          </button>
        )}
        <button
          type="button"
          data-testid="mobile-stage-toggle-collapse"
          onClick={() =>
            setMobileStageMode((prev) => (prev === 'collapsed' ? 'compact' : 'collapsed'))
          }
          className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {mobileStageMode === 'collapsed' ? (
            <>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              Show
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              Hide
            </>
          )}
        </button>
      </div>
    </div>
  );

  const handleToggleSlowMo = useCallback(() => {
    setSlowMoEnabled((prev) => !prev);
  }, []);

  const handleChangePlaybackRate = useCallback((rate: SlowMoPlaybackRate) => {
    if (rate === 1) {
      setSlowMoEnabled(false);
    } else {
      setSlowMoEnabled(true);
      setSlowMoSpeed(rate);
    }
  }, []);

  const activeUiLocale = resolveUiLocale(progress);
  const activeScaffoldingMode = resolveScaffoldingMode(progress);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeUiLocale;
    }
  }, [activeUiLocale]);

  useEffect(() => {
    saveGuestProfile(guestProfile);
  }, [guestProfile]);

  useEffect(() => {
    if (!progress.voiceEnabled) {
      stopSpeaking();
      return;
    }
    const timer = window.setTimeout(() => {
      warmupVoiceEngine();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [progress.voiceEnabled]);

  // Hydrate persistent HttpOnly cookie session on startup and smart-merge guest + cloud progress
  useEffect(() => {
    let cancelled = false;
    const hydrateSession = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { 'X-Requested-With': 'CatenglishApp' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return;
        if (res.status === 401 || !res.ok) return;

        const data = (await res.json()) as {
          authenticated?: boolean;
          account?: LinkedAccountSummary;
          progress?: UserProgress;
        };
        if (cancelled || !data.authenticated || !data.account || !data.progress) {
          return;
        }

        const cloudAccount = data.account;
        const cloudProgress = data.progress;
        const { mergeUserProgress } = await import('./engine/progressMergeEngine');

        const mergedOutcome = runProgressMutation((prev) => ({
          nextProgress: mergeUserProgress(prev, cloudProgress),
        }));

        if (cancelled) return;
        setLinkedAccount(cloudAccount);
        setGuestProfile({
          playerId: cloudAccount.playerId,
          nickname: sanitizeNickname(cloudAccount.nickname),
        });
        if (
          typeof window !== 'undefined' &&
          new URLSearchParams(window.location.search).get('landing') !== '1'
        ) {
          markLandingVisited();
          setShowLanding(false);
        }

        // Push merged progress back to cloud if local device had unsynced XP/coins/lessons/outfits
        const merged = mergedOutcome.nextProgress;
        const cloudNeedsCatchup =
          merged.xp > cloudProgress.xp ||
          (merged.coins ?? 0) !== (cloudProgress.coins ?? 0) ||
          Object.keys(merged.lessonRecords).length >
            Object.keys(cloudProgress.lessonRecords).length ||
          (merged.ownedOutfitIds ?? []).length >
            (cloudProgress.ownedOutfitIds ?? []).length;

        if (cloudNeedsCatchup) {
          await fetch('/api/auth/sync', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              'X-Requested-With': 'CatenglishApp',
            },
            body: JSON.stringify({
              progress: merged,
              nickname: cloudAccount.nickname,
              merge: true,
            }),
          }).catch(() => {});
        }
      } catch {
        // Offline or static-only preview: keep local guest progress intact
      }
    };

    void hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [runProgressMutation]);

  const syncLinkedAccountNow = useCallback(async () => {
    if (!linkedAccount) return false;
    setAuthSyncBusy(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Requested-With': 'CatenglishApp',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/auth/sync', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({
          progress,
          nickname: guestProfile.nickname,
        }),
      });
      if (res.status === 401) {
        setLinkedAccount(null);
        setAuthToken(null);
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        progress?: UserProgress;
      };
      if (data.account) {
        setLinkedAccount(data.account);
      }
      if (data.progress?.socialGrowth) {
        const serverGrowth = data.progress.socialGrowth;
        updateProgress((prev) => {
          const prevGrowth = prev.socialGrowth;
          const prevEarned = prevGrowth?.referralCoinsEarned ?? 0;
          const unseenCoins = Math.max(0, serverGrowth.referralCoinsEarned - prevEarned);
          if (
            unseenCoins === 0 &&
            prevGrowth?.referralCount === serverGrowth.referralCount &&
            prevGrowth?.referredByCode === serverGrowth.referredByCode
          ) {
            return prev;
          }
          return {
            ...prev,
            coins: (prev.coins ?? 60) + unseenCoins,
            socialGrowth: {
              ...(prevGrowth ?? serverGrowth),
              myReferralCode: serverGrowth.myReferralCode,
              referredByCode: serverGrowth.referredByCode ?? prevGrowth?.referredByCode ?? null,
              referralCount: Math.max(prevGrowth?.referralCount ?? 0, serverGrowth.referralCount),
              referralCoinsEarned: Math.max(prevEarned, serverGrowth.referralCoinsEarned),
            },
          };
        });
      }
      return true;
    } catch {
      return false;
    } finally {
      setAuthSyncBusy(false);
    }
  }, [authToken, linkedAccount, progress, guestProfile.nickname, updateProgress]);

  useEffect(() => {
    if (!linkedAccount) return;
    const timer = window.setTimeout(() => {
      syncLinkedAccountNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [linkedAccount, progress, guestProfile.nickname, syncLinkedAccountNow]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('multiplayer') === '1') {
      setActiveTab('multiplayer');
      setEnteredModePlay(true);
    } else if (params.get('gambit') === '1') {
      setActiveTab('gambit');
      setEnteredModePlay(true);
    } else if (params.get('autostart') === '1') {
      setIsLoadingCurriculum(true);
      void loadCurriculumLessons()
        .then((lessons) => {
          setCurriculumBundle((prev) =>
            prev ?? {
              lessons,
              roadmap: peekCurriculumBundle()?.roadmap ?? [],
            }
          );
          const first = lessons[0];
          if (first) {
            setActiveLesson(first);
            setStageScene(first.defaultScene);
          }
        })
        .finally(() => {
          setIsLoadingCurriculum(false);
        });
    } else if (params.get('alphabet') === '1') {
      setActiveTab('alphabet');
      setEnteredModePlay(true);
    } else if (params.get('arcade') === '1') {
      setActiveTab('lab');
      setLabSubMode('arcade');
      setEnteredModePlay(true);
    } else if (params.get('puzzles') === '1') {
      setActiveTab('lab');
      setLabSubMode('puzzles');
      setEnteredModePlay(true);
    } else if (params.get('town') === '1' || Boolean(params.get('room'))) {
      setActiveTab('town');
      setEnteredModePlay(true);
    } else if (params.get('talk') === '1') {
      setActiveTab('talk');
      setEnteredModePlay(true);
      setStageScene(
        buildSceneForTalkAction(
          'lounge-chat',
          progress.activeCatPersona ?? 'classic',
          resolveEffectiveEquippedOutfits(progress)
        ).scene
      );
    } else if (params.get('cinema') === '1') {
      setActiveTab('cinema');
      setEnteredModePlay(true);
    } else if (params.get('tariffs') === '1') {
      setActiveTab('shop');
      setShopTargetSection((prev) => ({
        section: 'rub',
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    } else if (params.get('shop') === '1') {
      setActiveTab('shop');
    } else if (params.get('invite') === '1' || params.get('tab') === 'invite') {
      setActiveTab('invite');
    }

    const refParam = params.get('ref');
    const isGiftParam = params.get('gift') === '1';
    if (refParam || isGiftParam) {
      const dropOutcome = runProgressMutation((prev) => {
        const res = applyReferralGiftDropInProgress(prev, {
          refCode: refParam,
          isGift: isGiftParam,
        });
        return { nextProgress: res.nextProgress, result: res };
      });
      if (dropOutcome.result.dropped) {
        setActiveMysteryDrop(dropOutcome.result.dropped);
        setReactionType('tryon');
        setReactionNonce((n) => n + 1);
      }
    }
  }, [runProgressMutation]);

  const claimAuthoritativeEconomyReward = useCallback(
    async (
      kind: 'first-60s-welcome' | 'quick-session-daily' | 'gift-drop-welcome',
      claimId: string
    ) => {
      if (!linkedAccount) return;
      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'CatenglishApp',
        };
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }
        await fetch('/api/economy/claim-reward', {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({
            kind,
            claimId,
            todayIso: getTodayIso(),
          }),
        });
      } catch {
        // Offline / static preview fallback persists locally
      }
    },
    [authToken, linkedAccount]
  );

  const handleCompleteFirst60s = useCallback(
    (payload: {
      calibratedLevel: CalibrationTrackLevel;
      selectedPromptsCount: number;
      skipped: boolean;
    }) => {
      const todayIso = getTodayIso();
      const outcome = runProgressMutation((prev) =>
        completeFirst60sOnboardingInProgress(prev, { ...payload, todayIso })
      );
      setShowFirst60sReplay(false);
      if (!payload.skipped) {
        setReactionType('celebrate');
        setReactionNonce((n) => n + 1);
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
        if (outcome.coinsAwarded > 0) {
          setFirst60sBannerMsg(translate(activeUiLocale, 'first60s.claimedNotice'));
          void claimAuthoritativeEconomyReward('first-60s-welcome', 'first-60s-welcome');
        }
      }
    },
    [activeUiLocale, claimAuthoritativeEconomyReward, runProgressMutation]
  );

  const handleEnqueueStumbleItem = useCallback(
    (payload: {
      id: string;
      lessonId: string;
      exerciseId: string;
      reviewTag: string;
      prompt: string;
      correctAnswer: string;
      missed?: boolean;
      hesitatedMs?: number;
    }) => {
      updateProgress((prev) =>
        enqueueStumbleItemInProgress(prev, {
          ...payload,
          sourceKind: 'lesson',
          todayIso: getTodayIso(),
        })
      );
    },
    [updateProgress]
  );

  const handleCompleteQuickSession = useCallback(
    (payload: {
      outcomes: Array<{ reviewItemId?: string; rating: StumbleRating }>;
      correctCount: number;
      totalCount: number;
    }) => {
      const todayIso = getTodayIso();
      const outcome = runProgressMutation((prev) =>
        completeQuickSessionInProgress(prev, { ...payload, todayIso })
      );
      setReactionType('celebrate');
      setReactionNonce((n) => n + 1);
      playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      if (outcome.dailyBonusClaimed) {
        void claimAuthoritativeEconomyReward(
          'quick-session-daily',
          `quick-session:${todayIso}`
        );
      }
      return {
        awardedXp: outcome.awardedXp,
        awardedCoins: outcome.awardedCoins,
        dailyGoalCoinsAwarded: outcome.dailyGoalCoinsAwarded,
        dailyBonusClaimed: outcome.dailyBonusClaimed,
      };
    },
    [claimAuthoritativeEconomyReward, runProgressMutation]
  );

  useEffect(() => {
    if (activeTab !== 'learn' || activeLesson || showVocabDeck) return;
    if (!curriculumBundle) {
      let cancelled = false;
      void loadCurriculumBundle().then((bundle) => {
        if (!cancelled) {
          setCurriculumBundle({
            lessons: bundle.lessons,
            roadmap: bundle.roadmap,
          });
        }
      });
      return () => {
        cancelled = true;
      };
    }
    return undefined;
  }, [activeTab, activeLesson, showVocabDeck, curriculumBundle]);

  useEffect(() => {
    if ((!showVocabDeck && activeTab !== 'learn' && activeTab !== 'dictionary') || vocabCatalog) {
      return;
    }
    let cancelled = false;
    void loadVocabDeckCatalog().then((entries) => {
      if (!cancelled) {
        setVocabCatalog(entries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, showVocabDeck, vocabCatalog]);

  const handlePreviewScene = useCallback((scene: SceneSpec) => {
    setStageScene(scene);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleReplayScene = useCallback(() => {
    setReplayNonce((n) => n + 1);
  }, []);

  const handleCatTap = useCallback(() => {
    playCatMeow(latestProgressRef.current.soundEnabled, 'friendly');
    setReactionType('pet');
    setReactionNonce((n) => n + 1);
  }, []);

  const handleMeow = useCallback(
    (mood: 'friendly' | 'happy' | 'curious' | 'sleepy' = 'friendly') => {
      playCatMeow(latestProgressRef.current.soundEnabled, mood);
      playCatChirp(false);
    },
    []
  );

  const handleSelectPersona = useCallback(
    (persona: CatPersonaId) => {
      updateProgress((prev) => selectCatPersonaInProgress(prev, persona));
    },
    [updateProgress]
  );

  const handlePurchaseOrToggleOutfit = useCallback(
    (outfitId: CatOutfitId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOutfitInProgress(prev, outfitId)
      );
      if (outcome.purchased) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return { purchased: outcome.purchased, reason: outcome.reason };
    },
    [runProgressMutation]
  );

  const handlePurchaseOrToggleOutfitSet = useCallback(
    (setId: CatOutfitSetId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOutfitSetInProgress(prev, setId)
      );
      if (outcome.purchased) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        purchasedCount: outcome.purchasedCount,
        coinsSpent: outcome.coinsSpent,
        reason: outcome.reason,
      };
    },
    [runProgressMutation]
  );

  const handlePurchaseOrToggleToy = useCallback(
    (toyId: CatToyId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOrToggleToyInProgress(prev, toyId)
      );
      if (outcome.purchased || outcome.equipped) {
        const synced = syncShopInventoryToMeowlandState(
          loadMeowlandInventoryState(),
          outcome.nextProgress
        );
        saveMeowlandInventoryState(synced);
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        equipped: outcome.equipped,
        reason: outcome.reason,
      };
    },
    [runProgressMutation]
  );

  const handlePurchaseEmote = useCallback(
    (emoteId: CatEmoteId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseEmoteInProgress(prev, emoteId)
      );
      if (outcome.purchased) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return { purchased: outcome.purchased, reason: outcome.reason };
    },
    [runProgressMutation]
  );

  const handlePurchaseOrToggleDecor = useCallback(
    (decorId: CatDecorId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOrToggleDecorInProgress(prev, decorId)
      );
      if (outcome.purchased || outcome.equipped) {
        const synced = syncShopInventoryToMeowlandState(
          loadMeowlandInventoryState(),
          outcome.nextProgress
        );
        saveMeowlandInventoryState(synced);
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        equipped: outcome.equipped,
        reason: outcome.reason,
      };
    },
    [runProgressMutation]
  );

  const handlePurchaseOrToggleWish = useCallback(
    (wishId: CatWishId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOrToggleWishInProgress(prev, wishId)
      );
      if (outcome.purchased || outcome.activated) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        activated: outcome.activated,
        reason: outcome.reason,
      };
    },
    [runProgressMutation]
  );

  const handlePurchaseOrToggleState = useCallback(
    (stateId: CatStateId) => {
      const outcome = runProgressMutation((prev) =>
        purchaseOrToggleStateInProgress(prev, stateId)
      );
      if (outcome.purchased || outcome.activated) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        activated: outcome.activated,
        reason: outcome.reason,
      };
    },
    [runProgressMutation]
  );

  const handlePerformCatCareNeed = useCallback(
    (needKind: CatNeedKind) => {
      const outcome = runProgressMutation((prev) =>
        performCatCareNeedInProgress(prev, needKind)
      );
      if (outcome.performed) {
        playCatMeow(
          latestProgressRef.current.soundEnabled,
          needKind === 'sleep' ? 'sleepy' : 'happy'
        );
      }
      return {
        performed: outcome.performed,
        cooldownRemainingMs: outcome.cooldownRemainingMs,
        awardedXp: outcome.awardedXp,
        comfortScore: outcome.comfortScore,
      };
    },
    [runProgressMutation]
  );

  const handleSolveLostToyStory = useCallback(
    (storyId: string, selectedOptionIndex: number) => {
      const outcome = runProgressMutation((prev) =>
        resolveLostToyMicroStoryInProgress(prev, storyId, selectedOptionIndex)
      );
      if (outcome.correct) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        correct: outcome.correct,
        rewardClaimed: outcome.rewardClaimed,
        dailyCapReached: outcome.dailyCapReached,
        awardedXp: outcome.awardedXp,
        awardedCoins: outcome.awardedCoins,
        nextStory: outcome.nextStory,
      };
    },
    [runProgressMutation]
  );

  const handleSyncMeowlandUnlockToShop = useCallback(
    (unlocked: { itemId?: MeowlandItemId; placeableId?: MeowlandPlaceableId }) => {
      updateProgress((prev) => grantMeowlandUnlockInProgress(prev, unlocked));
    },
    [updateProgress]
  );

  const handleToggleProfessorSync = useCallback(() => {
    updateProgress((prev) => {
      const nextVal = !prev.professorAccessories;
      const ownedSet = new Set<CatOutfitId>(prev.ownedOutfitIds ?? []);
      const equippedSet = new Set<CatOutfitId>(prev.equippedOutfitIds ?? []);
      if (nextVal) {
        ownedSet.add('professor-set');
        equippedSet.add('professor-set');
      } else {
        equippedSet.delete('professor-set');
      }
      return {
        ...prev,
        professorAccessories: nextVal,
        ownedOutfitIds: Array.from(ownedSet),
        equippedOutfitIds: Array.from(equippedSet),
      };
    });
  }, [updateProgress]);

  const handleCompleteTownChallenge = useCallback(
    (challengeId: string, coinReward = 15) => {
      const result = runProgressMutation((prev) =>
        recordTownChallengeInProgress(prev, challengeId, coinReward)
      );
      if (!result.alreadyCompleted) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleVisitLandmark = useCallback(
    (landmarkId: string) => {
      updateProgress((prev) => recordTownLandmarkVisitInProgress(prev, landmarkId));
    },
    [updateProgress]
  );

  const handleUpdateMeowlandProgress = useCallback(
    (updater: (prev: MeowlandProgressState) => MeowlandProgressState) => {
      updateProgress((prev) => updateMeowlandProgressInProgress(prev, updater));
    },
    [updateProgress]
  );

  const handleRecordArchipelagoVoyage = useCallback(
    (islandId: ArchipelagoIslandId) => {
      updateProgress((prev) => recordArchipelagoVoyageInProgress(prev, islandId));
    },
    [updateProgress]
  );

  const handleSubmitArchipelagoChallenge = useCallback(
    (challengeId: string, selectedOption: string) => {
      const outcome = runProgressMutation((prev) =>
        completeIslandChallengeInProgress(prev, { challengeId, selectedOption })
      );
      if (outcome.correct) {
        playCatMeow(
          latestProgressRef.current.soundEnabled,
          outcome.beaconJustLit ? 'happy' : 'friendly'
        );
      }
      return {
        correct: outcome.correct,
        awardedXp: outcome.awardedXp,
        awardedCoins: outcome.awardedCoins,
        beaconJustLit: outcome.beaconJustLit,
        newlyUnlockedOutfits: outcome.newlyUnlockedOutfits,
      };
    },
    [runProgressMutation]
  );

  const handleAwardTalkBonus = useCallback(
    (xpReward: number, coinReward = 0) => {
      const result = runProgressMutation((prev) =>
        awardTalkStudioXpAndCoinsInProgress(prev, {
          xpReward,
          coinReward,
        })
      );
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
      };
    },
    [runProgressMutation]
  );

  const handleSaveTalkPhrase = useCallback(
    (payload: {
      phrase: string;
      meaning: string;
      example: string;
      level?: CefrLevel;
      tip?: string;
      scene?: SceneSpec;
    }) => {
      updateProgress((prev) => savePhraseToVocabDeckInProgress(prev, payload).nextProgress);
      playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
    },
    [updateProgress]
  );

  const handleCompleteCinemaEpisode = useCallback(
    (episodeId: string, _showTitle: string) => {
      const result = runProgressMutation((prev) =>
        completeCinemaEpisodeInProgress(prev, {
          episodeId,
          xpReward: 25,
          coinReward: 10,
        })
      );
      if (!result.alreadyCompleted) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleRecordGambitRunFinish = useCallback(
    (payload: {
      bankedCoins: number;
      bankedXp: number;
      scoreValue: number;
      won: boolean;
    }) => {
      const result = runProgressMutation((prev) =>
        recordCatGambitRunInProgress(prev, payload)
      );
      if (payload.won) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleAwardMultiplayerReward = useCallback(
    (xp: number, coins: number) => {
      runProgressMutation((prev) =>
        awardActivityProgress(prev, {
          xpReward: xp,
          coinReward: coins,
          category: 'fluency',
        })
      );
    },
    [runProgressMutation]
  );

  const handleUnlockCryptoItem = useCallback(
    (
      itemId: CryptoItemId,
      meta?: { txid?: string; simulated?: boolean; verified?: boolean }
    ) => {
      if (meta?.simulated || !meta?.verified) {
        return { newlyUnlocked: false };
      }
      const outcome = runProgressMutation((prev) =>
        unlockCryptoItemInProgress(prev, itemId, true)
      );
      playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      return { newlyUnlocked: outcome.newlyUnlocked };
    },
    [runProgressMutation]
  );

  const handleToggleEquipCryptoItem = useCallback(
    (itemId: CryptoItemId) => {
      updateProgress((prev) => toggleEquipCryptoItemInProgress(prev, itemId));
    },
    [updateProgress]
  );

  const handleOpenAccountSyncWithCode = useCallback(
    (prefillCode?: string, initialMode: 'link' | 'login' = 'link') => {
      const clean = normalizeReferralCode(prefillCode);
      setAccountSyncPrefillRefCode(clean);
      setAccountSyncInitialMode(initialMode);
      setShowAccountSyncModal(true);
    },
    []
  );

  const handleSignOut = useCallback(() => {
    const headers: Record<string, string> = {
      'X-Requested-With': 'CatenglishApp',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
    }).catch(() => {});
    setLinkedAccount(null);
    setAuthToken(null);
  }, [authToken]);

  const handleClaimSocialCrateSuccess = useCallback(
    (payload: {
      postUrl: string;
      followedOfficialHandle: boolean;
      mysteryOutfitId?: CatOutfitId | null;
      rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
      bonusCoins?: number;
    }) => {
      const outcome = runProgressMutation((prev) => {
        const res = claimSocialCrateInProgress(prev, {
          postUrl: payload.postUrl,
          followedOfficialHandle: payload.followedOfficialHandle,
          forcedOutfitId: payload.mysteryOutfitId ?? null,
          forcedRarity: payload.rarity ?? null,
          forcedBonusCoins: payload.bonusCoins,
        });
        return { nextProgress: res.nextProgress, res };
      });
      if (outcome.res.claimed) {
        if (outcome.res.dropRecord) {
          setActiveMysteryDrop(outcome.res.dropRecord);
        }
        setReactionType('happy');
        setReactionNonce((n) => n + 1);
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        claimed: outcome.res.claimed,
        error: outcome.res.error,
        coinsAwarded: outcome.res.coinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleApplyReferralCode = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      const clean = normalizeReferralCode(code);
      if (!clean) {
        return { ok: false, message: 'Enter a valid referral code (for example, CAT-A2B3C4).' };
      }

      if (!linkedAccount) {
        handleOpenAccountSyncWithCode(clean, 'link');
        return {
          ok: true,
          message: 'Create an account in the dialog to activate both your +35 Coins and your friend’s +75 Coins.',
        };
      }

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          'X-Requested-With': 'CatenglishApp',
        };
        if (authToken) {
          headers.Authorization = `Bearer ${authToken}`;
        }
        const res = await fetch('/api/growth/activate-referral', {
          method: 'POST',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({ referralCode: clean }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          referredByCode?: string;
          coinsAwarded?: number;
          error?: string;
        };
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            message: data.error ?? 'Could not activate that referral code.',
          };
        }

        const outcome = runProgressMutation((prev) => {
          const applied = activateReferralAttributionInProgress(prev, {
            refCode: data.referredByCode ?? clean,
            awardNewcomerCoins: true,
          });
          return { nextProgress: applied.nextProgress, applied };
        });
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
        return {
          ok: true,
          message: `Referral ${data.referredByCode ?? clean} activated! You got +${outcome.applied.coinsAwarded} Coins and your friend was credited.`,
        };
      } catch {
        return { ok: false, message: 'Network error while verifying referral code.' };
      }
    },
    [authToken, linkedAccount, handleOpenAccountSyncWithCode, runProgressMutation]
  );

  const handleChangeGuestNickname = useCallback((nextName: string) => {
    const clean = sanitizeNickname(nextName);
    setGuestProfile((prev) => ({ ...prev, nickname: clean }));
  }, []);

  const handleSpeak = useCallback(
    (text: string, options?: SpeakOptions) => {
      speakEnglish(text, progress.voiceEnabled, undefined, undefined, options);
    },
    [progress.voiceEnabled]
  );

  const launchFullLesson = useCallback((lesson: Lesson) => {
    const isFirstLessonStart =
      Object.keys(latestProgressRef.current.lessonRecords).length === 0;
    if (isFirstLessonStart) {
      trackProductEvent('first_lesson_started', {
        lessonId: lesson.id,
        level: lesson.estimatedLevel,
      });
    }
    stopSpeaking();
    setCompletionSummary(null);
    setShowVocabDeck(false);
    setLessonWordAssembly(undefined);
    setActiveLesson(lesson);
    setLessonSessionKey((k) => k + 1);
    setActiveTab('learn');
    setStageScene(lesson.defaultScene);
    setReplayNonce((n) => n + 1);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenLessonById = useCallback(
    (lessonId: string) => {
      const cached = peekCurriculumBundle()?.lessons;
      if (cached) {
        const found = cached.find((l) => l.id === lessonId);
        if (found) {
          launchFullLesson(found);
        } else {
          setActiveLesson(null);
          setShowVocabDeck(false);
          setActiveTab('learn');
        }
        return;
      }

      setIsLoadingCurriculum(true);
      void loadCurriculumLessons()
        .then((lessons) => {
          setCurriculumBundle((prev) =>
            prev ?? {
              lessons,
              roadmap: peekCurriculumBundle()?.roadmap ?? [],
            }
          );
          const found = lessons.find((l) => l.id === lessonId);
          if (found) {
            launchFullLesson(found);
          } else {
            setActiveLesson(null);
            setShowVocabDeck(false);
            setActiveTab('learn');
          }
        })
        .catch(() => {
          setActiveLesson(null);
          setShowVocabDeck(false);
          setActiveTab('learn');
        })
        .finally(() => {
          setIsLoadingCurriculum(false);
        });
    },
    [launchFullLesson]
  );

  const handleStartLesson = useCallback(
    (lesson: Lesson) => {
      if (!Array.isArray(lesson.exercises) || lesson.exercises.length === 0) {
        handleOpenLessonById(lesson.id);
        return;
      }
      launchFullLesson(lesson);
    },
    [handleOpenLessonById, launchFullLesson]
  );

  const handleQuickPractice = useCallback(() => {
    const pickAndLaunch = (lessons: Lesson[]) => {
      const records = latestProgressRef.current.lessonRecords;
      const due = lessons.find((l) => records[l.id]?.needsReview);
      const next =
        due ?? lessons.find((l) => !records[l.id]) ?? lessons[0];
      if (next) {
        launchFullLesson(next);
      }
    };

    const cached = peekCurriculumBundle()?.lessons;
    if (cached) {
      pickAndLaunch(cached);
      return;
    }

    setIsLoadingCurriculum(true);
    void loadCurriculumLessons()
      .then((lessons) => {
        setCurriculumBundle((prev) =>
          prev ?? {
            lessons,
            roadmap: peekCurriculumBundle()?.roadmap ?? [],
          }
        );
        pickAndLaunch(lessons);
      })
      .finally(() => {
        setIsLoadingCurriculum(false);
      });
  }, [launchFullLesson]);

  const handleLessonComplete = useCallback(
    (result: {
      earnedXp: number;
      firstAttemptCorrectCount: number;
      totalCount: number;
      missedExercises: ExerciseItem[];
      resolvedExerciseIds: string[];
    }) => {
      if (!activeLesson) return;
      const { accuracy, completionBonus } = calculateLessonCompletionBonus(
        result.firstAttemptCorrectCount,
        result.totalCount
      );

      const prevLessonCount = Object.keys(latestProgressRef.current.lessonRecords).length;
      const prevUnlocked = new Set(latestProgressRef.current.unlockedBadgeIds);
      const {
        nextProgress,
        awardedXp,
        alreadyAwarded,
        awardedCoins,
        dailyGoalCoinsAwarded,
      } = runProgressMutation((prev) =>
        completeLessonInProgress(prev, {
          lesson: activeLesson,
          earnedXp: result.earnedXp,
          firstAttemptCorrectCount: result.firstAttemptCorrectCount,
          totalCount: result.totalCount,
          missedExercises: result.missedExercises,
          resolvedExerciseIds: result.resolvedExerciseIds,
        })
      );

      if (prevLessonCount === 0 && Object.keys(nextProgress.lessonRecords).length > 0) {
        trackProductEvent('first_lesson_completed', {
          lessonId: activeLesson.id,
          level: activeLesson.estimatedLevel,
          accuracy,
        });
      }

      const newlyUnlockedBadges = BADGE_DEFINITIONS.filter(
        (b) => nextProgress.unlockedBadgeIds.includes(b.id) && !prevUnlocked.has(b.id)
      );

      setCompletionSummary({
        lesson: activeLesson,
        track: nextProgress.track,
        exerciseXp: alreadyAwarded ? 0 : result.earnedXp,
        bonusXp: alreadyAwarded ? 0 : completionBonus,
        totalXpGained: awardedXp,
        coinsEarned: awardedCoins,
        dailyGoalCoinsAwarded,
        alreadyAwarded,
        accuracy,
        correctCount: result.firstAttemptCorrectCount,
        totalCount: result.totalCount,
        streakDays: nextProgress.streakDays,
        totalAccountXp: nextProgress.xp,
        newlyUnlockedBadges,
      });
    },
    [activeLesson, runProgressMutation]
  );

  const handleSyncStage = useCallback(
    (state: {
      scene: SceneSpec;
      reactionNonce?: number;
      reactionType?: StageReactionType;
      replayNonce?: number;
    }) => {
      setStageScene(state.scene);
      if (state.reactionNonce !== undefined && state.reactionNonce > 0) {
        setReactionType(state.reactionType ?? 'happy');
        setReactionNonce(state.reactionNonce);
      }
      if (state.replayNonce !== undefined && state.replayNonce > 0) {
        setReplayNonce(state.replayNonce);
      }
    },
    []
  );

  const handleSelectTrack = useCallback(
    (track: AgeTrack) => {
      updateProgress((prev) => ({ ...prev, track }));
    },
    [updateProgress]
  );

  const handleSelectUiLocale = useCallback(
    (nextLocale: UiLocale) => {
      updateProgress((prev) => applyLanguagePreference(prev, nextLocale));
    },
    [updateProgress]
  );

  const handleSelectScaffoldingMode = useCallback(
    (nextMode: ScaffoldingMode) => {
      updateProgress((prev) =>
        applyLanguagePreference(prev, resolveUiLocale(prev), nextMode)
      );
    },
    [updateProgress]
  );

  const handleToggleRussianHints = useCallback(() => {
    updateProgress((prev) => toggleRussianHintsPreference(prev));
  }, [updateProgress]);

  const handleTabSelect = useCallback(
    (tab: AppTab) => {
      stopSpeaking();
      setActiveTab(tab);
      setEnteredModePlay(false);
      setShowVocabDeck(false);
      if (tab !== 'learn') {
        setActiveLesson(null);
        setLessonWordAssembly(undefined);
      }
      setLabSubMode('lab');
      setDetectiveViewMode('intro');
      if (tab !== 'detective') {
        setDetectiveWordAssembly(undefined);
      }
      if (tab !== 'alphabet') {
        setKidsWordAssembly(undefined);
      }
      if (tab !== 'talk') {
        setTalkThinkingBubble(null);
      } else {
        const loungeStarter = buildSceneForTalkAction(
          'lounge-chat',
          activeCatPersona,
          equippedOutfits
        );
        setStageScene(loungeStarter.scene);
        setReplayNonce((n) => n + 1);
      }
      if (tab !== 'detective' && tab !== 'alphabet' && tab !== 'talk') {
        setStageScene(DEFAULT_HOME_SCENE);
        setReplayNonce((n) => n + 1);
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [activeCatPersona, equippedOutfits]
  );

  const handleEnterFromLanding = useCallback(
    (targetTab: AppTab = 'dashboard') => {
      markLandingVisited();
      setShowLanding(false);
      handleTabSelect(targetTab);
    },
    [handleTabSelect]
  );

  const handleOpenQuickSetupFromLanding = useCallback(() => {
    if (!latestProgressRef.current.onboardingConfirmed) {
      setShowQuickSetupSheet(true);
      return;
    }
    handleEnterFromLanding('dashboard');
  }, [handleEnterFromLanding]);

  const handleSkipLandingToDashboard = useCallback(() => {
    markLandingVisited();
    setShowQuickSetupSheet(false);
    setShowLanding(false);
    handleTabSelect('dashboard');
  }, [handleTabSelect]);

  const handleCompleteWarmupFromLanding = useCallback(
    (payload: {
      calibratedLevel: CalibrationTrackLevel;
      selectedPromptsCount: number;
      skipped: boolean;
    }) => {
      handleCompleteFirst60s(payload);
      markLandingVisited();
      setShowQuickSetupSheet(false);
      setShowLanding(false);
      handleTabSelect('dashboard');
    },
    [handleCompleteFirst60s, handleTabSelect]
  );

  const handleStartLessonFromLanding = useCallback(
    (lesson: Lesson) => {
      markLandingVisited();
      setShowLanding(false);
      handleStartLesson(lesson);
    },
    [handleStartLesson]
  );

  const handleOpenLanding = useCallback(() => {
    stopSpeaking();
    setShowSettingsModal(false);
    setShowAccountSyncModal(false);
    setCompletionSummary(null);
    setActiveLesson(null);
    setShowVocabDeck(false);
    setShowLanding(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenVocabDeck = useCallback(() => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setActiveTab('learn');
    setShowVocabDeck(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenDictionary = useCallback((query?: string) => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setEnteredModePlay(false);
    if (query && query.trim().length > 0) {
      const cleaned = query.trim();
      setRequestedDictionaryQuery((prev) => ({
        query: cleaned,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
    setActiveTab('dictionary');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenArcade = useCallback(() => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setActiveTab('lab');
    setLabSubMode('arcade');
    setEnteredModePlay(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenPuzzles = useCallback(() => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setActiveTab('lab');
    setLabSubMode('puzzles');
    setEnteredModePlay(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenPuzzlesFromLanding = useCallback(() => {
    markLandingVisited();
    setShowLanding(false);
    handleOpenPuzzles();
  }, [handleOpenPuzzles]);

  const handleFooterNavigate = useCallback(
    (destination: FooterNavDestination) => {
      if (destination === 'warmup' && showLanding) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      markLandingVisited();
      setShowLanding(false);
      if (destination === 'warmup') {
        setActiveLesson(null);
        setShowVocabDeck(false);
        setShowFirst60sReplay(true);
        handleTabSelect('dashboard');
        return;
      }
      if (destination === 'vocab') {
        handleOpenVocabDeck();
        return;
      }
      if (destination === 'dictionary') {
        handleOpenDictionary();
        return;
      }
      if (destination === 'puzzles') {
        handleOpenPuzzles();
        return;
      }
      handleTabSelect(destination);
    },
    [handleOpenDictionary, handleOpenPuzzles, handleOpenVocabDeck, handleTabSelect, showLanding]
  );

  const handleOpenLessonsAtLevel = useCallback((filter: CatalogFilter) => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setRequestedLearnFilter((prev) => ({
      filter,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setActiveTab('learn');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenOutfitShop = useCallback(() => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setActiveTab('shop');
    setStageScene(DEFAULT_HOME_SCENE);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleOpenRubTariffs = useCallback(() => {
    markLandingVisited();
    setShowLanding(false);
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setActiveTab('shop');
    setShopTargetSection((prev) => ({
      section: 'rub',
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setStageScene(DEFAULT_HOME_SCENE);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleSolveDetectiveCase = useCallback(
    (caseId: string, xpReward = 15) => {
      const result = runProgressMutation((prev) =>
        solveDetectiveCaseInProgress(prev, caseId, xpReward)
      );
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleSolveSleuthpawyPracticeRoom = useCallback(
    (roomId: string, xpReward = 10) => {
      const result = runProgressMutation((prev) =>
        solveSleuthpawyPracticeRoomInProgress(prev, roomId, xpReward)
      );
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleRecordKidsAlphabet = useCallback(
    (payload: { letter?: string; wordId?: string; xpReward?: number }) => {
      const result = runProgressMutation((prev) =>
        recordKidsAlphabetProgressInProgress(prev, payload)
      );
      return {
        awardedXp: result.awardedXp,
        alreadyRecorded: result.alreadyRecorded,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleSolvePuzzle = useCallback(
    (puzzleId: string, xpReward = 20) => {
      const result = runProgressMutation((prev) =>
        solvePhysicsPuzzleInProgress(prev, puzzleId, xpReward)
      );
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleSyncPuzzleStage = useCallback(
    (payload: {
      scene: SceneSpec;
      physicsOverride: StagePhysicsOverride;
      replay?: boolean;
      reaction?: 'happy' | 'oops';
      autoEnableSlowMo?: boolean;
    }) => {
      setStageScene(payload.scene);
      setPuzzleOverride(payload.physicsOverride);
      if (payload.autoEnableSlowMo !== undefined) {
        setSlowMoEnabled(payload.autoEnableSlowMo);
      }
      if (payload.replay) {
        setReplayNonce((n) => n + 1);
      }
      if (payload.reaction) {
        setReactionType(payload.reaction);
        setReactionNonce((n) => n + 1);
      }
    },
    []
  );

  const handleSyncDetectiveScene = useCallback(
    (scene: SceneSpec, react?: StageReactionType) => {
      setStageScene(scene);
      setReplayNonce((n) => n + 1);
      if (react) {
        setReactionType(react);
        setReactionNonce((n) => n + 1);
      }
    },
    []
  );

  const handleRateVocabCard = useCallback(
    (cardId: string, rating: VocabSrsRating) => {
      const todayIso = getTodayIso();
      const result = runProgressMutation((prev) =>
        rateVocabCardInProgress(prev, cardId, rating, todayIso)
      );
      return {
        awardedXp: result.awardedXp,
        nextDueLabel: formatSrsIntervalLabel(
          result.nextSrs.intervalDays,
          result.nextSrs.dueDateIso,
          todayIso
        ),
      };
    },
    [runProgressMutation]
  );

  const handleToggleSaveVocabCard = useCallback(
    (cardId: string) => {
      updateProgress((prev) => toggleSaveVocabCardInProgress(prev, cardId));
    },
    [updateProgress]
  );

  const handleSeedStarterDeck = useCallback(() => {
    updateProgress((prev) => seedStarterVocabDeckInProgress(prev));
  }, [updateProgress]);

  const handleRecordSpatialQuizResult = useCallback(
    (isCorrect: boolean) => {
      updateProgress((prev) =>
        recordSpatialQuizAnswerInProgress(prev, isCorrect).nextProgress
      );
    },
    [updateProgress]
  );

  const handleBadgeAction = useCallback(
    (target: BadgeActionTarget) => {
      if (target === 'vocab') {
        handleOpenVocabDeck();
        return;
      }
      if (target === 'detective') {
        handleTabSelect('detective');
        return;
      }
      if (target === 'learn') {
        handleOpenLessonsAtLevel('all');
        return;
      }
      handleTabSelect('dashboard');
      if (target === 'spatial-quiz' && typeof document !== 'undefined') {
        window.dispatchEvent(new Event('catenglish:focus-spatial-quiz'));
        setTimeout(() => {
          document
            .querySelector('[data-testid="dashboard-spatial-quiz"]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    },
    [handleOpenLessonsAtLevel, handleOpenVocabDeck, handleTabSelect]
  );

  const handleOpenWorldBridge = useCallback(
    (target: WorldBridgeTarget) => {
      stopSpeaking();
      setCompletionSummary(null);
      setShowVocabDeck(false);
      setActiveLesson(null);
      setLessonWordAssembly(undefined);

      if (target.kind === 'town') {
        setActiveTab('town');
        setTownTarget((prev) => ({
          districtId: target.districtId,
          openQuests: Boolean(target.questId),
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      } else if (target.kind === 'cinema') {
        setActiveTab('cinema');
        setEnteredModePlay(true);
        setCinemaTarget((prev) => ({
          showId: target.showId,
          episodeId: target.episodeId,
          nonce: (prev?.nonce ?? 0) + 1,
        }));
      } else if (target.kind === 'detective') {
        setActiveTab('detective');
        setDetectiveViewMode('quick');
        if (target.caseId) {
          setDetectiveTarget((prev) => ({
            caseId: target.caseId!,
            nonce: (prev?.nonce ?? 0) + 1,
          }));
        }
      }

      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    []
  );

  const isLookupWordSaved = useCallback(
    (entry: WordLookupEntry) =>
      isLookupWordSavedInFlashcards(
        progress,
        entry,
        vocabCatalog ?? VOCAB_CARD_SUMMARY_ENTRIES
      ),
    [progress, vocabCatalog]
  );

  const handleToggleSaveLookupWord = useCallback(
    (
      entry: WordLookupEntry,
      sentenceEn?: string,
      sourceContext?: VocabCaptureSourceContext
    ) => {
      const cachedCatalog = peekVocabDeckCatalog();
      if (!cachedCatalog) {
        void loadVocabDeckCatalog().then(setVocabCatalog);
      }
      updateProgress((prev) =>
        toggleSaveLookupWordInProgress(
          prev,
          entry,
          sentenceEn,
          getTodayIso(),
          cachedCatalog ?? VOCAB_CARD_SUMMARY_ENTRIES,
          sourceContext
        ).nextProgress
      );
    },
    [updateProgress]
  );

  return (
    <I18nProvider
      locale={activeUiLocale}
      scaffoldingMode={activeScaffoldingMode}
      showRussian={progress.showRussian}
    >
      <WordLookupProvider
        track={progress.track}
        isWordSaved={isLookupWordSaved}
        onToggleSaveWord={handleToggleSaveLookupWord}
        onOpenDictionary={handleOpenDictionary}
        onSpeak={handleSpeak}
        onMeow={() => handleMeow('curious')}
      >
      <ErrorBoundary
        resetKeys={[
          showLanding,
          activeTab,
          activeLesson?.id,
          showVocabDeck,
          labSubMode,
          detectiveViewMode,
          enteredModePlay,
        ]}
        onResetHome={() => {
          setShowLanding(false);
          setActiveLesson(null);
          setShowVocabDeck(false);
          setDetectiveViewMode('intro');
          setEnteredModePlay(false);
          setActiveTab('dashboard');
        }}
      >
        <Suspense fallback={<ViewLoadingFallback />}>
          {showLanding ? (
            <>
              <SeasonalOverlay
                season={activeSeason}
                reducedMotion={progress.reducedMotion}
              />
              <LandingView
                progress={progress}
                activeMysteryDrop={activeMysteryDrop}
                onDismissMysteryDrop={() => setActiveMysteryDrop(null)}
                onOpenAccountSync={handleOpenAccountSyncWithCode}
                onOpenHome={handleEnterFromLanding}
                onOpenQuickSetup={handleOpenQuickSetupFromLanding}
                onSkipToDashboard={handleSkipLandingToDashboard}
                onCompleteWarmup={handleCompleteWarmupFromLanding}
                onStartLesson={handleStartLessonFromLanding}
                onOpenPuzzles={handleOpenPuzzlesFromLanding}
                onFooterNavigate={handleFooterNavigate}
                onOpenTariffs={handleOpenRubTariffs}
                onOpenLegalDoc={setLegalModalTab}
                onMeow={handleMeow}
                onSpeak={handleSpeak}
              />
            </>
          ) : (
            <div
              className={`min-h-screen ${activeSeason ? SEASON_SPECS[activeSeason].pageBgClass : 'bg-[#f8faf9]'} text-slate-900 flex flex-col transition-colors duration-300`}
              data-active-tab={showVocabDeck ? 'vocab' : activeTab}
              data-track={progress.track}
              data-locale={activeUiLocale}
              data-scaffolding={activeScaffoldingMode}
              data-season={activeSeason ?? 'off'}
            >
              <SeasonalOverlay
                season={activeSeason}
                reducedMotion={progress.reducedMotion}
              />
      <TopNav
        activeTab={activeTab}
        isLandingActive={showLanding}
        showVocabDeck={showVocabDeck}
        onOpenVocabDeck={handleOpenVocabDeck}
        onSelectTab={handleTabSelect}
        xp={progress.xp}
        coins={progress.coins ?? 60}
        streakDays={progress.streakDays}
        hasFirstAction={hasCompletedFirstLearningAction(progress)}
        linkedAccount={linkedAccount}
        onOpenAccountSync={(mode) => handleOpenAccountSyncWithCode(undefined, mode ?? 'link')}
        onQuickPractice={handleQuickPractice}
        onOpenOutfitShop={handleOpenOutfitShop}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenStreakDetails={() => handleTabSelect('progress')}
        onOpenXpRank={() => handleTabSelect('progress')}
        onOpenLanding={handleOpenLanding}
        settingsOpen={showSettingsModal}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-24 md:py-6">
        {activeMysteryDrop && (
          <div className="mb-4">
            <Suspense fallback={null}>
              <MysteryDropBanner
                drop={activeMysteryDrop}
                incomingRefCode={progress.socialGrowth?.incomingRefCode}
                referredByCode={progress.socialGrowth?.referredByCode}
                showRussian={progress.showRussian}
                isLinkedAccount={Boolean(linkedAccount)}
                onDismiss={() => setActiveMysteryDrop(null)}
                onOpenOutfitShop={handleOpenOutfitShop}
                onOpenAccountSync={() =>
                  handleOpenAccountSyncWithCode(
                    progress.socialGrowth?.incomingRefCode ?? undefined
                  )
                }
              />
            </Suspense>
          </div>
        )}
        {isLoadingCurriculum ? (
          <ViewLoadingFallback labelKey="common.loading3d" />
        ) : !activeLesson && !showVocabDeck && activeTab === 'dashboard' ? (
          <div className="space-y-5">
            {first60sBannerMsg && (
              <div
                data-testid="first60s-claimed-banner"
                className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-950"
              >
                <span>{first60sBannerMsg}</span>
                <button
                  type="button"
                  onClick={() => setFirst60sBannerMsg(null)}
                  className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  {translate(activeUiLocale, 'common.close')}
                </button>
              </div>
            )}
            <DashboardView
              progress={progress}
              activeSeason={activeSeason}
              playerId={guestProfile.playerId}
              authToken={authToken}
              linkedAccount={linkedAccount}
              onStartLesson={handleStartLesson}
              onOpenLessonsAtLevel={handleOpenLessonsAtLevel}
              onSelectTab={handleTabSelect}
              onOpenVocabDeck={handleOpenVocabDeck}
              onOpenDictionary={handleOpenDictionary}
              onOpenArcade={handleOpenArcade}
              onOpenPuzzles={handleOpenPuzzles}
              onOpenAlphabet={() => handleTabSelect('alphabet')}
              onOpenTown={() => handleTabSelect('town')}
              onOpenOutfitShop={handleOpenOutfitShop}
              onOpenQuickSession={() => setShowQuickSession(true)}
              onReplayFirst60s={() => setShowFirst60sReplay(true)}
              onSetDailyGoal={(dailyGoalXp) =>
                updateProgress((p) => ({ ...p, dailyGoalXp }))
              }
              onReopenOnboarding={() => setShowQuickSetupSheet(true)}
              onResolveReviewItem={(reviewId) =>
                updateProgress((p) => resolveReviewItemInProgress(p, reviewId))
              }
              onSpeak={handleSpeak}
              onCatTap={handleCatTap}
              onRecordSpatialQuizResult={handleRecordSpatialQuizResult}
              onClaimSocialCrateSuccess={handleClaimSocialCrateSuccess}
              onApplyReferralCode={handleApplyReferralCode}
              onOpenAccountSync={handleOpenAccountSyncWithCode}
            />
          </div>
        ) : !activeLesson && !showVocabDeck && activeTab === 'progress' ? (
          <ProgressView
            progress={progress}
            onPracticeLesson={handleStartLesson}
            onResolveReviewItem={(reviewId) =>
              updateProgress((p) => resolveReviewItemInProgress(p, reviewId))
            }
            onOpenVocabDeck={handleOpenVocabDeck}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'profile' ? (
          <ProfileView
            progress={progress}
            guestNickname={guestProfile.nickname}
            linkedAccount={linkedAccount}
            authSyncBusy={authSyncBusy}
            onChangeGuestNickname={handleChangeGuestNickname}
            onUpdateProfileTitle={(profileTitle) =>
              updateProgress((p) => ({ ...p, profileTitle }))
            }
            onUpdateProfileBio={(profileBio) =>
              updateProgress((p) => ({ ...p, profileBio }))
            }
            onOpenAccountSync={(mode) => handleOpenAccountSyncWithCode(undefined, mode ?? 'link')}
            onSyncNow={syncLinkedAccountNow}
            onSignOut={handleSignOut}
            onStartLesson={handleStartLesson}
            onOpenLessonsAtLevel={handleOpenLessonsAtLevel}
            onResolveReviewItem={(reviewId) =>
              updateProgress((p) => resolveReviewItemInProgress(p, reviewId))
            }
            onSelectTab={handleTabSelect}
            onBadgeAction={handleBadgeAction}
            onOpenOutfitShop={handleOpenOutfitShop}
            onCatTap={handleCatTap}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'games' ? (
          <GamesHubView
            progress={progress}
            onSelectMode={(modeId) => handleTabSelect(modeId)}
            onOpenLanding={handleOpenLanding}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'town' ? (
          <CatTownView
            progress={progress}
            guestNickname={guestProfile.nickname}
            initialTarget={townTarget}
            onSpeak={handleSpeak}
            onMeow={handleMeow}
            onOpenOutfitShop={handleOpenOutfitShop}
            onBackToGames={() => handleTabSelect('games')}
            onCompleteTownChallenge={handleCompleteTownChallenge}
            onVisitLandmark={handleVisitLandmark}
            onUpdateMeowlandProgress={handleUpdateMeowlandProgress}
            onRecordArchipelagoVoyage={handleRecordArchipelagoVoyage}
            onSubmitArchipelagoChallenge={handleSubmitArchipelagoChallenge}
            onAwardBonusProgress={handleAwardMultiplayerReward}
            onSpendCoins={(amount: number) => {
              if (amount <= 0) return true;
              if ((latestProgressRef.current.coins ?? 60) < amount) return false;
              let spent = false;
              updateProgress((prev) => {
                const c = prev.coins ?? 60;
                if (c < amount) return prev;
                spent = true;
                return { ...prev, coins: c - amount };
              });
              return spent;
            }}
            onSyncMeowlandUnlockToShop={handleSyncMeowlandUnlockToShop}
            onStartLessonById={handleOpenLessonById}
            onOpenVocabDeck={handleOpenVocabDeck}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'shop' ? (
          <CatOutfitShopView
            progress={progress}
            linkedAccount={linkedAccount}
            authToken={authToken}
            playerId={guestProfile.playerId}
            requestedSection={shopTargetSection}
            previewCryptoLoadout={previewCryptoLoadout}
            onChangePreviewCryptoLoadout={setPreviewCryptoLoadout}
            onSelectPersona={handleSelectPersona}
            onPurchaseOrToggleOutfit={handlePurchaseOrToggleOutfit}
            onPurchaseOrToggleOutfitSet={handlePurchaseOrToggleOutfitSet}
            onPurchaseOrToggleToy={handlePurchaseOrToggleToy}
            onPurchaseEmote={handlePurchaseEmote}
            onPurchaseOrToggleDecor={handlePurchaseOrToggleDecor}
            onPurchaseOrToggleWish={handlePurchaseOrToggleWish}
            onPurchaseOrToggleState={handlePurchaseOrToggleState}
            onPerformCatCareNeed={handlePerformCatCareNeed}
            onSolveLostToyStory={handleSolveLostToyStory}
            onUnlockCryptoItem={handleUnlockCryptoItem}
            onToggleEquipCryptoItem={handleToggleEquipCryptoItem}
            onClaimSocialCrateSuccess={handleClaimSocialCrateSuccess}
            onApplyReferralCode={handleApplyReferralCode}
            onMeow={() => handleMeow('happy')}
            onSpeak={handleSpeak}
            onBack={() => handleTabSelect('dashboard')}
            onOpenAccountSync={handleOpenAccountSyncWithCode}
            onOpenLegalDoc={setLegalModalTab}
            onOpenInviteEarn={() => handleTabSelect('invite')}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'invite' ? (
          <InviteEarnView
            progress={progress}
            playerId={guestProfile.playerId}
            authToken={authToken}
            linkedAccount={linkedAccount}
            onClaimSocialCrateSuccess={handleClaimSocialCrateSuccess}
            onApplyReferralCode={handleApplyReferralCode}
            onOpenAccountSync={handleOpenAccountSyncWithCode}
            onBack={() => handleTabSelect('dashboard')}
          />
        ) : !activeLesson &&
          !showVocabDeck &&
          !enteredModePlay &&
          (activeTab === 'talk' ||
            activeTab === 'multiplayer' ||
            activeTab === 'lab' ||
            activeTab === 'alphabet' ||
            activeTab === 'cinema' ||
            activeTab === 'gambit') ? (
          <ModeDetailView
            mode={getGameModeSpec(activeTab)}
            progress={progress}
            activeSubMode={activeTab === 'lab' ? labSubMode : undefined}
            onBackToGames={() => handleTabSelect('games')}
            onPlay={(subMode) => {
              if (activeTab === 'lab' && subMode) {
                setLabSubMode(subMode);
              }
              if (activeTab === 'talk') {
                const loungeStarter = buildSceneForTalkAction(
                  'lounge-chat',
                  activeCatPersona,
                  equippedOutfits
                );
                setStageScene(loungeStarter.scene);
                setReplayNonce((n) => n + 1);
              }
              setEnteredModePlay(true);
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'cinema' ? (
          <div className="space-y-4">
            <ActiveModeBreadcrumb
              modeId="cinema"
              onBackToOverview={() => setEnteredModePlay(false)}
              onBackToGames={() => handleTabSelect('games')}
            />
            <CatCinemaView
              progress={progress}
              initialTarget={cinemaTarget}
              onSpeak={handleSpeak}
              onMeow={handleMeow}
              onToggleRussian={handleToggleRussianHints}
              onCompleteEpisode={handleCompleteCinemaEpisode}
              onOpenLessonById={handleOpenLessonById}
              onOpenVocabDeck={handleOpenVocabDeck}
            />
          </div>
        ) : !activeLesson && !showVocabDeck && activeTab === 'gambit' ? (
          <div className="space-y-4">
            <ActiveModeBreadcrumb
              modeId="gambit"
              onBackToOverview={() => setEnteredModePlay(false)}
              onBackToGames={() => handleTabSelect('games')}
            />
            <CatGambitView
              progress={progress}
              onSpeak={handleSpeak}
              onMeow={handleMeow}
              onOpenOutfitShop={handleOpenOutfitShop}
              onRecordRunFinish={handleRecordGambitRunFinish}
            />
          </div>
        ) : !activeLesson && !showVocabDeck && activeTab === 'detective' && detectiveViewMode === 'intro' ? (
          <SleuthpawyIntroView
            progress={progress}
            onPlayFullscreen={() => setDetectiveViewMode('fullscreen')}
            onOpenQuickView={() => setDetectiveViewMode('quick')}
            onBackToGames={() => handleTabSelect('games')}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'detective' && detectiveViewMode === 'fullscreen' ? (
          <SleuthpawyFullscreenShell
            progress={progress}
            initialCaseId={detectiveTarget}
            catPersona={activeCatPersona}
            equippedOutfits={equippedOutfits}
            slowMoActive={slowMoEnabled}
            onToggleSlowMo={handleToggleSlowMo}
            onToggleSound={() =>
              updateProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
            }
            onSyncScene={handleSyncDetectiveScene}
            onSyncWordAssembly={setDetectiveWordAssembly}
            onSpeak={handleSpeak}
            onSolveCase={handleSolveDetectiveCase}
            onSolvePracticeRoom={handleSolveSleuthpawyPracticeRoom}
            onSwitchToQuickView={() => setDetectiveViewMode('quick')}
            onExit={() => setDetectiveViewMode('intro')}
            onPracticeLesson={handleOpenLessonById}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'multiplayer' ? (
          <div className="space-y-4">
            <ActiveModeBreadcrumb
              modeId="multiplayer"
              onBackToOverview={() => setEnteredModePlay(false)}
              onBackToGames={() => handleTabSelect('games')}
            />
            <MultiplayerView
              progress={progress}
              guestPlayerId={guestProfile.playerId}
              guestNickname={guestProfile.nickname}
              linkedAccount={linkedAccount}
              onChangeGuestNickname={handleChangeGuestNickname}
              onOpenAccountSync={() => setShowAccountSyncModal(true)}
              onOpenOutfitShop={handleOpenOutfitShop}
              onAwardMultiplayerReward={handleAwardMultiplayerReward}
              onSpeak={handleSpeak}
              onMeow={() => handleMeow('happy')}
            />
          </div>
        ) : !activeLesson && !showVocabDeck && activeTab === 'learn' ? (
          curriculumBundle ? (
            <LearnView
              lessons={curriculumBundle.lessons}
              roadmap={curriculumBundle.roadmap}
              progress={progress}
              vocabCatalog={vocabCatalog ?? undefined}
              requestedFilter={requestedLearnFilter}
              onStartLesson={handleStartLesson}
              onOpenDetective={() => handleTabSelect('detective')}
              onOpenVocabDeck={handleOpenVocabDeck}
              onOpenDictionary={handleOpenDictionary}
              onOpenQuickSession={() => setShowQuickSession(true)}
              onOpenWorldBridge={handleOpenWorldBridge}
            />
          ) : (
            <ViewLoadingFallback labelKey="common.loading3d" />
          )
        ) : !activeLesson && !showVocabDeck && activeTab === 'dictionary' ? (
          <DictionaryView
            progress={progress}
            vocabCatalog={vocabCatalog ?? undefined}
            initialQuery={requestedDictionaryQuery}
            onToggleSaveWord={handleToggleSaveLookupWord}
            onOpenVocabDeck={handleOpenVocabDeck}
            onSelectTab={handleTabSelect}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'lab' ? (
          <div className="space-y-4">
            <ActiveModeBreadcrumb
              modeId="lab"
              onBackToOverview={() => setEnteredModePlay(false)}
              onBackToGames={() => handleTabSelect('games')}
            />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3">
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                  {labSubMode === 'arcade'
                    ? 'Tinkerdeny · 3D Spatial Arcade Mode'
                    : labSubMode === 'puzzles'
                      ? 'Tinkerdeny · 3D Spatial Physics Puzzles'
                      : 'Tinkerdeny · 3D Verb & Vector Lab'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {labSubMode === 'arcade'
                    ? 'Drag and drop 3D props freely to inspect live coordinates, distance from the cat, and prepositions.'
                    : labSubMode === 'puzzles'
                      ? 'Tune trajectories, movement vectors, boundaries, and Slow-Mo timing so the cat hits the target.'
                      : 'Inspect cat verbs, contrast pairs, and spatial physics vectors.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Tinkerdeny workspace mode"
                className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-full lg:w-auto shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  data-testid="lab-mode-explorer"
                  aria-selected={labSubMode === 'lab'}
                  onClick={() => setLabSubMode('lab')}
                  className={`flex-auto sm:flex-initial min-h-[36px] px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-colors ${
                    labSubMode === 'lab'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Verb Lab
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="lab-mode-arcade"
                  aria-selected={labSubMode === 'arcade'}
                  onClick={() => setLabSubMode('arcade')}
                  className={`flex-auto sm:flex-initial min-h-[36px] px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-colors ${
                    labSubMode === 'arcade'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Arcade Mode
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="lab-mode-puzzles"
                  aria-selected={labSubMode === 'puzzles'}
                  onClick={() => setLabSubMode('puzzles')}
                  className={`flex-auto sm:flex-initial min-h-[36px] px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-colors ${
                    labSubMode === 'puzzles'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Physics Puzzles
                </button>
              </div>
            </div>

            {labSubMode === 'arcade' ? (
              <ArcadeView
                showRussian={progress.showRussian}
                professorAccessories={progress.professorAccessories}
                catPersona={activeCatPersona}
                equippedOutfits={equippedOutfits}
                reducedMotion={progress.reducedMotion}
                onSpeak={handleSpeak}
                onCatTap={handleCatTap}
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
                <div className="lg:col-span-6 lg:sticky lg:top-22 min-w-0">
                  {renderMobileStageBar()}
                  <div className={mobileStageHeightClass}>
                    <CatStage
                      scene={stageScene}
                      professorAccessories={progress.professorAccessories}
                      catPersona={activeCatPersona}
                      equippedOutfits={equippedOutfits}
                      reactionNonce={reactionNonce}
                      reactionType={reactionType}
                      replayNonce={replayNonce}
                      slowMoActive={slowMoEnabled}
                      playbackRate={effectivePlaybackRate}
                      physicsOverride={labSubMode === 'puzzles' ? puzzleOverride : undefined}
                      onTelemetrySample={
                        labSubMode === 'puzzles' ? setPuzzleTelemetry : undefined
                      }
                      onToggleSlowMo={handleToggleSlowMo}
                      onChangePlaybackRate={handleChangePlaybackRate}
                      reducedMotion={progress.reducedMotion}
                      staticSceneMode={progress.staticSceneMode}
                      onReplay={handleReplayScene}
                      onCatTap={handleCatTap}
                    />
                  </div>
                </div>

                <div className="lg:col-span-6 min-w-0">
                  {labSubMode === 'puzzles' ? (
                    <PhysicsPuzzlesView
                      solvedPuzzleIds={progress.solvedPuzzleIds ?? []}
                      showRussian={progress.showRussian}
                      slowMoEnabled={slowMoEnabled}
                      liveTelemetry={puzzleTelemetry}
                      onSyncPuzzleStage={handleSyncPuzzleStage}
                      onToggleSlowMo={handleToggleSlowMo}
                      onSpeak={handleSpeak}
                      onToggleRussian={handleToggleRussianHints}
                      onSolvePuzzle={handleSolvePuzzle}
                    />
                  ) : (
                    <CatLabView
                      activeScene={stageScene}
                      track={progress.track}
                      showRussian={progress.showRussian}
                      professorAccessories={progress.professorAccessories}
                      playbackRate={effectivePlaybackRate}
                      onSelectScene={handlePreviewScene}
                      onReplayScene={handleReplayScene}
                      onToggleProfessor={handleToggleProfessorSync}
                      onTogglePlaybackRate={handleToggleSlowMo}
                      onChangePlaybackRate={handleChangePlaybackRate}
                      onSpeak={handleSpeak}
                      onStartLesson={handleStartLesson}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {!activeLesson &&
              !showVocabDeck &&
              (activeTab === 'alphabet' ||
                activeTab === 'talk' ||
                activeTab === 'detective') && (
                <ActiveModeBreadcrumb
                  modeId={activeTab}
                  onBackToOverview={() => {
                    if (activeTab === 'detective') {
                      setDetectiveViewMode('intro');
                    } else {
                      setEnteredModePlay(false);
                    }
                  }}
                  onBackToGames={() => handleTabSelect('games')}
                />
              )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
            {/* Interactive Cat Stage: compact/collapsible on <lg, sticky 540px on desktop */}
            <div className="lg:col-span-6 lg:sticky lg:top-22 min-w-0">
              {renderMobileStageBar()}
              <div className={mobileStageHeightClass}>
                <CatStage
                  scene={stageScene}
                  professorAccessories={progress.professorAccessories}
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  reactionNonce={reactionNonce}
                  reactionType={reactionType}
                  replayNonce={replayNonce}
                  slowMoActive={slowMoEnabled}
                  playbackRate={effectivePlaybackRate}
                  wordAssembly={activeWordAssembly}
                  onToggleSlowMo={handleToggleSlowMo}
                  onChangePlaybackRate={handleChangePlaybackRate}
                  showVoiceControl={activeTab === 'talk' && !activeLesson && !showVocabDeck}
                  voiceEnabled={progress.voiceEnabled}
                  onToggleVoice={() =>
                    updateProgress((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
                  }
                  onMeow={() => handleMeow('happy')}
                  thinkingBubble={
                    activeTab === 'talk' && !activeLesson && !showVocabDeck
                      ? talkThinkingBubble
                      : null
                  }
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  isFullscreen={
                    activeTab === 'detective' && !activeLesson && !showVocabDeck
                      ? false
                      : undefined
                  }
                  onToggleFullscreen={
                    activeTab === 'detective' && !activeLesson && !showVocabDeck
                      ? () => setDetectiveViewMode('fullscreen')
                      : undefined
                  }
                  fullscreenTestId={
                    activeTab === 'detective' && !activeLesson && !showVocabDeck
                      ? 'detective-fullscreen-btn'
                      : undefined
                  }
                  onReplay={handleReplayScene}
                  onCatTap={handleCatTap}
                />
              </div>
            </div>

            {/* Interactive 3D Workspace Deck */}
            <div className="lg:col-span-6 min-w-0">
              {activeLesson ? (
                <LessonPlayer
                  key={`${activeLesson.id}-${lessonSessionKey}`}
                  lesson={activeLesson}
                  track={progress.track}
                  soundEnabled={progress.soundEnabled}
                  showRussian={progress.showRussian}
                  slowMoEnabled={slowMoEnabled}
                  onToggleSlowMo={handleToggleSlowMo}
                  onToggleRussian={handleToggleRussianHints}
                  onSyncStage={handleSyncStage}
                  onSyncWordAssembly={setLessonWordAssembly}
                  onEnqueueStumbleItem={handleEnqueueStumbleItem}
                  onSpeak={handleSpeak}
                  onComplete={handleLessonComplete}
                  onExit={() => {
                    setCompletionSummary(null);
                    setActiveLesson(null);
                    setLessonWordAssembly(undefined);
                    setStageScene(DEFAULT_HOME_SCENE);
                  }}
                />
              ) : showVocabDeck ? (
                <VocabDeckView
                  progress={progress}
                  catalog={vocabCatalog ?? undefined}
                  onBackToLessons={() => {
                    setShowVocabDeck(false);
                    setStageScene(DEFAULT_HOME_SCENE);
                  }}
                  onSyncScene={handleSyncDetectiveScene}
                  onSpeak={handleSpeak}
                  onToggleRussian={handleToggleRussianHints}
                  onRateCard={handleRateVocabCard}
                  onToggleSaveCard={handleToggleSaveVocabCard}
                  onSeedStarterDeck={handleSeedStarterDeck}
                  onOpenDictionary={handleOpenDictionary}
                  onOpenWorldBridge={handleOpenWorldBridge}
                />
              ) : activeTab === 'alphabet' ? (
                <KidsAlphabetView
                  progress={progress}
                  onSyncScene={handleSyncDetectiveScene}
                  onSyncWordAssembly={setKidsWordAssembly}
                  onReplayStage={handleReplayScene}
                  onRecordAlphabet={handleRecordKidsAlphabet}
                />
              ) : activeTab === 'talk' ? (
                <TalkWithCatView
                  progress={progress}
                  currentScene={stageScene}
                  onSyncScene={handleSyncDetectiveScene}
                  onSpeak={handleSpeak}
                  onMeow={handleMeow}
                  onThinkingBubbleChange={setTalkThinkingBubble}
                  onAwardTalkBonus={handleAwardTalkBonus}
                  onSaveTalkPhrase={handleSaveTalkPhrase}
                />
              ) : (
                <WordDetectiveView
                  progress={progress}
                  initialCaseId={detectiveTarget}
                  onSyncScene={handleSyncDetectiveScene}
                  onSyncWordAssembly={setDetectiveWordAssembly}
                  onSpeak={handleSpeak}
                  onToggleRussian={handleToggleRussianHints}
                  onSolveCase={handleSolveDetectiveCase}
                  onPlayFullscreen={() => setDetectiveViewMode('fullscreen')}
                  onBackToIntro={() => setDetectiveViewMode('intro')}
                  onPracticeLesson={handleOpenLessonById}
                />
              )}
            </div>
          </div>
          </div>
        )}
      </main>

      {completionSummary && (
        <LessonCompleteOverlay
          summary={completionSummary}
          onContinue={() => {
            setCompletionSummary(null);
            setActiveLesson(null);
            setLessonWordAssembly(undefined);
            setStageScene(DEFAULT_HOME_SCENE);
          }}
          onReplay={() => {
            const lesson = completionSummary.lesson;
            setCompletionSummary(null);
            setLessonWordAssembly(undefined);
            setActiveLesson(lesson);
            setLessonSessionKey((k) => k + 1);
            setStageScene(lesson.defaultScene);
            setReplayNonce((n) => n + 1);
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
          onViewProgress={() => {
            setCompletionSummary(null);
            setActiveLesson(null);
            setLessonWordAssembly(undefined);
            setActiveTab('progress');
            setStageScene(DEFAULT_HOME_SCENE);
          }}
          onOpenVocabDeck={handleOpenVocabDeck}
          onOpenWorldBridge={handleOpenWorldBridge}
          onOpenInviteEarn={() => {
            setCompletionSummary(null);
            setActiveLesson(null);
            setLessonWordAssembly(undefined);
            handleTabSelect('invite');
          }}
        />
      )}

      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
            progress={progress}
            linkedAccount={linkedAccount}
            onSelectTrack={handleSelectTrack}
            onSelectUiLocale={handleSelectUiLocale}
            onSelectScaffoldingMode={handleSelectScaffoldingMode}
            onToggleRussian={handleToggleRussianHints}
            onSetDailyGoal={(dailyGoalXp) =>
              updateProgress((p) => ({ ...p, dailyGoalXp }))
            }
            onToggleSound={() =>
              updateProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
            }
            onToggleVoice={() =>
              updateProgress((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
            }
            onToggleReducedMotion={() =>
              updateProgress((p) => ({ ...p, reducedMotion: !p.reducedMotion }))
            }
            onToggleStaticSceneMode={() =>
              updateProgress((p) => ({ ...p, staticSceneMode: !p.staticSceneMode }))
            }
            seasonalPreference={seasonalPreference}
            onSelectSeasonalPreference={handleSelectSeasonalPreference}
            onToggleProfessor={handleToggleProfessorSync}
            onToggleSleuthpawyJoystick={() =>
              updateProgress((p) => ({
                ...p,
                sleuthpawyTouchJoystick: !p.sleuthpawyTouchJoystick,
              }))
            }
            onSelectPersona={handleSelectPersona}
            onOpenOutfitShop={handleOpenOutfitShop}
            onUpdateAiConfig={(aiProviderConfig: AiProviderConfig) =>
              updateProgress((p) => ({ ...p, aiProviderConfig }))
            }
            onSelectTalkDifficulty={(talkDifficultyPreference: TalkDifficultyPreference) =>
              updateProgress((p) => ({ ...p, talkDifficultyPreference }))
            }
            onOpenAccountSync={() => setShowAccountSyncModal(true)}
            onResetProgress={() => {
              const cleared = clearProgress();
              latestProgressRef.current = cleared;
              setProgress(cleared);
              setPreviewCryptoLoadout(null);
              setShowQuickSetupSheet(false);
              setStageScene(DEFAULT_HOME_SCENE);
            }}
            onOpenProfile={() => {
              setShowSettingsModal(false);
              handleTabSelect('profile');
            }}
          />
        </Suspense>
      )}

      {showQuickSession && (
        <Suspense fallback={null}>
          <QuickSessionModal
            isOpen={showQuickSession}
            progress={progress}
            onClose={() => setShowQuickSession(false)}
            onCompleteSession={handleCompleteQuickSession}
            onSpeak={handleSpeak}
          />
        </Suspense>
      )}

      {showAccountSyncModal && (
        <Suspense fallback={null}>
          <AccountSyncModal
            isOpen={showAccountSyncModal}
            onClose={() => setShowAccountSyncModal(false)}
            playerId={guestProfile.playerId}
            nickname={guestProfile.nickname}
            progress={progress}
            linkedAccount={linkedAccount}
            authToken={authToken}
            initialReferralCode={accountSyncPrefillRefCode}
            initialMode={accountSyncInitialMode}
            accountSyncBusy={authSyncBusy}
            onNicknameChange={handleChangeGuestNickname}
            onAccountLinked={(account, token, updatedProgress) => {
              const targetProgress = updatedProgress ?? latestProgressRef.current;
              if (hasCompletedFirstLearningAction(targetProgress)) {
                trackProductEvent('signup_after_success', {
                  xp: targetProgress.xp,
                  lessonsCompleted: Object.keys(targetProgress.lessonRecords).length,
                });
              }
              setLinkedAccount(account);
              setAuthToken(token);
              if (updatedProgress) {
                saveProgress(updatedProgress);
                const reloaded = loadProgress();
                latestProgressRef.current = reloaded;
                setProgress(reloaded);
              }
            }}
            onAccountLoaded={(account, token, loadedProgress) => {
              setLinkedAccount(account);
              setAuthToken(token);
              saveProgress(loadedProgress);
              const reloaded = loadProgress();
              latestProgressRef.current = reloaded;
              setProgress(reloaded);
              setGuestProfile({
                playerId: account.playerId,
                nickname: sanitizeNickname(account.nickname),
              });
            }}
            onSyncNow={syncLinkedAccountNow}
            onSignOut={handleSignOut}
          />
        </Suspense>
      )}
      <SiteFooter
        variant="app"
        reducedMotion={progress.reducedMotion}
        staticSceneMode={progress.staticSceneMode}
        onOpenLegalDoc={setLegalModalTab}
        onOpenTariffs={handleOpenRubTariffs}
        onOpenLanding={handleOpenLanding}
        onNavigate={handleFooterNavigate}
      />
            </div>
          )}
        </Suspense>

        {showQuickSetupSheet && (
          <Suspense fallback={null}>
            <QuickSetupFlow
              isOpen={showQuickSetupSheet}
              initialTrack={progress.track}
              initialLevel={progress.preferredCefrLevel ?? 'A1'}
              initialLearnerFor={progress.learnerFor}
              initialMainLearningGoal={progress.mainLearningGoal}
              onConfirm={(
                track: AgeTrack,
                preferredCefrLevel: PreferredCefrChoice,
                learnerFor,
                mainLearningGoal
              ) => {
                updateProgress((p) => ({
                  ...p,
                  track,
                  preferredCefrLevel,
                  learnerFor,
                  mainLearningGoal,
                  onboardingConfirmed: true,
                }));
                trackProductEvent('quicksetup_completed', {
                  track,
                  level: preferredCefrLevel,
                  learnerFor,
                  mainLearningGoal,
                });
                markLandingVisited();
                setShowQuickSetupSheet(false);
                if (showLanding) {
                  setShowLanding(false);
                  handleTabSelect('dashboard');
                }
              }}
              onSkip={(learnerFor, mainLearningGoal) => {
                updateProgress((p) => ({
                  ...p,
                  learnerFor,
                  mainLearningGoal,
                  onboardingConfirmed: true,
                }));
                trackProductEvent('quicksetup_skipped', {
                  learnerFor,
                  mainLearningGoal,
                });
                markLandingVisited();
                setShowQuickSetupSheet(false);
                if (showLanding) {
                  setShowLanding(false);
                  handleTabSelect('dashboard');
                }
              }}
              onClose={() => setShowQuickSetupSheet(false)}
            />
          </Suspense>
        )}

        {showFirst60sReplay && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div
              aria-hidden="true"
              onClick={() => setShowFirst60sReplay(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label={translate(activeUiLocale, 'first60s.title')}
              className="relative z-10 w-full sm:max-w-5xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl"
            >
              <Suspense fallback={null}>
                <First60sExperience
                  progress={progress}
                  variant="card"
                  onComplete={handleCompleteFirst60s}
                />
              </Suspense>
            </div>
          </div>
        )}
      </ErrorBoundary>

      <LegalDocsModal
        isOpen={legalModalTab !== null}
        activeTab={legalModalTab ?? 'privacy'}
        showRussian={progress.showRussian}
        onChangeTab={(tab) => setLegalModalTab(tab)}
        onClose={() => setLegalModalTab(null)}
      />

      {progress.voiceEnabled &&
        ttsStatus.state === 'loading' &&
        !dismissedVoiceNotice && (
          <div
            data-testid="tts-loading-tooltip"
            className="fixed bottom-20 md:bottom-4 right-4 z-40 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-sm shadow-lg px-3 py-2 flex items-center gap-2 text-xs text-slate-700"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 shrink-0" />
            <span className="font-medium tabular-nums">
              {translate(activeUiLocale, 'settings.voiceDownloading', {
                progress: ttsStatus.progress,
              })}
            </span>
            <button
              type="button"
              onClick={() => setDismissedVoiceNotice(true)}
              aria-label={translate(activeUiLocale, 'common.close')}
              className="w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </WordLookupProvider>
    </I18nProvider>
  );
}
