import { OWNER_ARCHITECT_ID } from './engine/ownerArchitect';
import { redactCloudProgress, preserveDeviceAiConfig } from './engine/cloudProgressPrivacy';
import React, {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Loader2,
  Maximize2,
  Minimize2,
  X,
} from 'lucide-react';
import { neuralTts } from './audio/neuralTtsService';
import {
  playCatChirp,
  playCatMeow,
  setAudioMixVolumes,
  speakEnglish,
  stopSpeaking,
  warmupVoiceEngine,
} from './audio/soundEffects';
import type { SpeakOptions } from './audio/ttsVoices';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CatLoadingStage } from './components/CatLoadingStage';
import { Skeleton } from './components/Skeleton';
import { LegalDocsModal } from './components/LegalDocsModal';
import { FooterNavDestination, SiteFooter } from './components/SiteFooter';
import type { CatalogFilter } from './components/LearnView';
import type { LessonCompletionSummary } from './components/LessonCompleteOverlay';
import { AppTab, TopNav } from './components/TopNav';
import { I18nProvider, useI18n } from './context/I18nContext';
import { WordLookupProvider } from './context/WordLookupContext';
import {
  resolveMotionAttribute,
  resolveMotionConfigMode,
} from './engine/quietMotion';
import { OwnerQaLauncher, useQaAccess } from './components/OwnerQaLauncher';
import { useOwnerLoadout } from './components/useOwnerLoadout';
import { ownerAppearance, ownerShopProjection } from './engine/ownerLoadout';
import { MysteryDropBanner } from './components/MysteryDropBanner';
import { PromoBannerStack, PromoCountdownBar } from './components/PromoBanner';
import {
  dismissBannerUntilNextDay,
  getSafeBrowserStorage,
  isBannerHiddenForToday,
} from './engine/dashboardBannerEngine';
import { First60sExperience } from './components/First60sExperience';
import { CatStage } from './three/CatStage';
import { recordKidsAdventure } from './data/kidsAdventures';
import { normalizeAudienceSelection, trackAudienceSelection } from './engine/audienceQualification';
import { resolveAudiencePathSettings } from './engine/audienceOnboardingEngine';
import { exactPreferredLevel } from './engine/preferredLevel';
import { KIDS_LESSON_OVERRIDES } from './data/kidsLessonOverrides';
import { isKidsRestrictedTrack } from './engine/dashboardBannerEngine';
const KidsExperience = lazy(() => import('./components/KidsExperience'));
import { lazyWithRetry } from './utils/lazyWithRetry';

const CatTownView = lazyWithRetry(() =>
  import('./components/CatTownView').then((m) => ({ default: m.CatTownView }))
);
const DashboardView = lazyWithRetry(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const LandingView = lazyWithRetry(() =>
  import('./components/LandingView').then((m) => ({ default: m.LandingView }))
);
const GamesHubView = lazyWithRetry(() =>
  import('./components/GamesHubView').then((m) => ({ default: m.GamesHubView }))
);

const AccountSyncModal = lazyWithRetry(() =>
  import('./components/AccountSyncModal').then((m) => ({ default: m.AccountSyncModal }))
);
const MeowscreenyFullscreenShell = lazyWithRetry(() =>
  import('./components/MeowscreenyFullscreenShell').then((m) => ({
    default: m.MeowscreenyFullscreenShell,
  }))
);
const MeowclawyFullscreenShell = lazyWithRetry(() =>
  import('./components/MeowclawyFullscreenShell').then((m) => ({
    default: m.MeowclawyFullscreenShell,
  }))
);
const MeowthonFullscreenShell = lazyWithRetry(() =>
  import('./components/MeowthonFullscreenShell').then((m) => ({
    default: m.MeowthonFullscreenShell,
  }))
);
const CatOutfitShopView = lazyWithRetry(() =>
  import('./components/CatOutfitShopView').then((m) => ({ default: m.CatOutfitShopView }))
);

const DictionaryView = lazyWithRetry(() =>
  import('./components/DictionaryView').then((m) => ({ default: m.DictionaryView }))
);
const DoorHub3D = lazyWithRetry(() =>
  import('./components/DoorHub3D').then((m) => ({ default: m.DoorHub3D }))
);
const MeowhubCinemaHub = lazyWithRetry(() =>
  import('./components/MeowhubCinemaHub').then((m) => ({ default: m.MeowhubCinemaHub }))
);

const InviteEarnView = lazyWithRetry(() =>
  import('./components/InviteEarnView').then((m) => ({ default: m.InviteEarnView }))
);
const MeowbloxyFullscreenShell = lazyWithRetry(() =>
  import('./components/MeowbloxyFullscreenShell').then((m) => ({
    default: m.MeowbloxyFullscreenShell,
  }))
);
const LearnView = lazyWithRetry(() =>
  import('./components/LearnView').then((m) => ({ default: m.LearnView }))
);
const LessonCompleteOverlay = lazyWithRetry(() =>
  import('./components/LessonCompleteOverlay').then((m) => ({ default: m.LessonCompleteOverlay }))
);
const LessonPlayer = lazyWithRetry(() =>
  import('./components/LessonPlayer').then((m) => ({ default: m.LessonPlayer }))
);
const ModeDetailView = lazyWithRetry(() =>
  import('./components/ModeDetailView').then((m) => ({ default: m.ModeDetailView }))
);
const MultiplayerView = lazyWithRetry(() =>
  import('./components/MultiplayerView').then((m) => ({ default: m.MultiplayerView }))
);
const ProfileView = lazyWithRetry(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const ProgressView = lazyWithRetry(() =>
  import('./components/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const QuickSessionModal = lazyWithRetry(() =>
  import('./components/QuickSessionModal').then((m) => ({ default: m.QuickSessionModal }))
);
const QuickSetupFlow = lazyWithRetry(() =>
  import('./components/QuickSetupFlow').then((m) => ({ default: m.QuickSetupFlow }))
);
const SettingsModal = lazyWithRetry(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const SleuthpawyFullscreenShell = lazyWithRetry(() =>
  import('./components/SleuthpawyFullscreenShell').then((m) => ({
    default: m.SleuthpawyFullscreenShell,
  }))
);
const SleuthpawyIntroView = lazyWithRetry(() =>
  import('./components/SleuthpawyIntroView').then((m) => ({ default: m.SleuthpawyIntroView }))
);
const PurrchatExperience = lazyWithRetry(() =>
  import('./components/PurrchatExperience').then((m) => ({ default: m.PurrchatExperience }))
);
const TinkerdenyFullscreenShell = lazyWithRetry(() =>
  import('./components/TinkerdenyFullscreenShell').then((m) => ({
    default: m.TinkerdenyFullscreenShell,
  }))
);
const VocabDeckView = lazyWithRetry(() =>
  import('./components/VocabDeckView').then((m) => ({ default: m.VocabDeckView }))
);
const WordDetectiveView = lazyWithRetry(() =>
  import('./components/WordDetectiveView').then((m) => ({ default: m.WordDetectiveView }))
);
const DesignSystemView = lazyWithRetry(() =>
  import('./components/DesignSystemView').then((m) => ({ default: m.DesignSystemView }))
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
import { getMeowlandChestSpawn, GrandWorldDistrictId } from './engine/catTownWorld';
import {
  exitFullscreenSync,
  getFullscreenElement,
  requestFullscreenSync,
  subscribeFullscreenChange,
} from './engine/fullscreenHelper';
import { buildDoorHubDoorsForMode, getGameHubMode } from './engine/doorHubEngine';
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
  grantOwnedOutfitInProgress,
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
  type OpenChestOutcome,
  openPendingMilestoneChestInProgress,
  openWorldChestInProgress,
  awardActivityProgress,
  awardDailyGameSpotlightInProgress,
  awardTalkStudioXpAndCoinsInProgress,
  calculateLessonCompletionBonus,
  completeCinemaEpisodeInProgress,
  completeLessonInProgress,
  getTodayIso,
  hasCompletedFirstLearningAction,
  recordCatGambitRunInProgress,
  recordKidsAlphabetProgressInProgress,
  recordMeowthonBlockInProgress,
  recordSpatialQuizAnswerInProgress,
  recordTownChallengeInProgress,
  recordTownLandmarkVisitInProgress,
  resolveReviewItemInProgress,
  solveDetectiveCaseInProgress,
  solvePhysicsPuzzleInProgress,
  solveSleuthpawyPracticeRoomInProgress,
  updateMeowlandProgressInProgress,
} from './engine/progressEngine';
import type { SpotlightGameModeId } from './engine/dailySpotlightEngine';
import { reportVisitOnce, trackProductEvent } from './engine/productAnalytics';
import { hasSavedUserProfile, resolveInitialLandingState, shouldRestoreInitialDeepLink } from './engine/landingRouting';
import {
  completeIslandChallengeInProgress,
  recordArchipelagoVoyageInProgress,
  type ArchipelagoIslandId,
} from './engine/meowlandArchipelagoEngine';
import {
  claimDailyMeowlandPatrolInProgress,
  completeSanctuaryTrialRunInProgress,
  type MeowlandTrialId,
} from './engine/meowlandTrialsEngine';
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
  accountProgressScope,
  hasAccountProgress,
  consumeGuestProgress,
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
import {
  applyUiThemeToDocument,
  loadUiTheme,
  saveUiTheme,
  type UiTheme,
} from './engine/uiThemeEngine';
import { SeasonalOverlay } from './components/SeasonalOverlay';
import {
  SlowMoPhysicsTelemetry,
  SlowMoPlaybackRate,
  SlowMoSpeedPreset,
} from './engine/slowMoPhysicsEngine';
import type {
  StagePhysicsOverride,
  StageReactionType,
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
  TalkFocusMode,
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
  const is3d = labelKey === 'common.loading3d';
  return (
    <div className="space-y-4">
      <CatLoadingStage
        label={labelKey ? t(labelKey) : label}
        testId="view-loading-fallback"
      />
      <Skeleton
        variant={is3d ? 'scene3d' : 'card'}
        count={is3d ? 1 : 2}
        className="max-w-4xl mx-auto"
      />
    </div>
  );
};

const ActiveModeBreadcrumb: React.FC<{
  modeId: GameModeId;
  onBackToOverview: () => void;
  onBackToGames: () => void;
  onBackToHub?: () => void;
  onExitFullscreen?: () => void;
  isFullscreen?: boolean;
}> = ({
  modeId,
  onBackToOverview,
  onBackToGames,
  onBackToHub,
  onExitFullscreen,
  isFullscreen = false,
}) => {
  const { t } = useI18n();
  const spec = getGameModeSpec(modeId);
  const shortTitle = spec.title.split('·')[0].trim();
  return (
    <div
      data-testid="active-mode-topbar"
      className={
        isFullscreen
          ? 'bg-white dark:bg-[var(--surface-card)] border-b border-slate-200 dark:border-[var(--border-hairline)] px-3 sm:px-5 py-2 flex items-center justify-between gap-2 shrink-0 z-20 shadow-2xs'
          : 'bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-2xs'
      }
    >
      <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
        {onBackToHub && (
          <button
            type="button"
            data-testid="active-mode-hub-btn"
            onClick={onBackToHub}
            aria-label={t('common.hub')}
            className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{t('common.hub')}</span>
          </button>
        )}
        <button
          type="button"
          data-testid="active-mode-back-overview"
          onClick={onBackToOverview}
          className="min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap min-w-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{shortTitle}</span>
        </button>
        <span className="text-slate-300 select-none shrink-0" aria-hidden="true">
          /
        </span>
        <button
          type="button"
          data-testid="active-mode-back-games"
          onClick={onBackToGames}
          className="min-h-[38px] px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          {t('games.allGames')}
        </button>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap">
          {spec.levelRange} · {spec.categoryLabel}
        </span>
        {onExitFullscreen && (
          <button
            type="button"
            data-testid="active-mode-exit-btn"
            onClick={onExitFullscreen}
            aria-label={t('common.exit')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            <span>{t('common.exit')}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default function App() {
  useEffect(()=>{reportVisitOnce();},[]);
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
  const [setupMounted, setSetupMounted] = useState(false);
  const pendingLandingSetup = useRef<{destination: FooterNavDestination | 'tariffs'} | {lesson: Lesson} | null>(null);
  const initialFreshGuest = useRef(!hasSavedUserProfile(latestProgressRef.current));
  const initialDeepLinkHandled = useRef(false);
  const initialReferralHandled = useRef(false);
  const closeQuickSetup = useCallback(() => setShowQuickSetupSheet(false), []);
  useEffect(() => { if (showQuickSetupSheet) setSetupMounted(true); }, [showQuickSetupSheet]);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [showVocabDeck, setShowVocabDeck] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [kidsGrammarOpen, setKidsGrammarOpen] = useState(false);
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

  // Instant frictionless guest profile (no email/password needed to play multiplayer)
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() => loadGuestProfile());
  // Optional linked account & in-memory Bearer session token (never stored in localStorage; cookie-backed on /api/auth/*)
  const [linkedAccount, setLinkedAccount] = useState<LinkedAccountSummary | null>(null);
  const authEpochRef = useRef(0);
  const [authToken, setAuthToken] = useState<string | null>(null);
  // Server-verified capability is only a UI affordance, never economy authority.
  const ownerQaAccess = useQaAccess(authToken, Boolean(linkedAccount), false,
    linkedAccount ? `${linkedAccount.playerId}:${authEpochRef.current}` : '');
  const ownerQaEnabled = ownerQaAccess === 'allowed' && Boolean(linkedAccount);
  const ownerSessionKey = linkedAccount ? `${linkedAccount.playerId}:${authEpochRef.current}` : '';
  const ownerLoadout = useOwnerLoadout(ownerQaEnabled, ownerSessionKey, authToken);
  const verifiedOwner = ownerQaEnabled && ownerLoadout.status !== 'denied';
  const [authSyncBusy, setAuthSyncBusy] = useState(false);
  const [showAccountSyncModal, setShowAccountSyncModal] = useState(false);
  const [accountSyncEverOpened, setAccountSyncEverOpened] = useState(false);
  const [accountSyncInitialMode, setAccountSyncInitialMode] = useState<'link' | 'login'>('link');
  const [accountSyncPrefillRefCode, setAccountSyncPrefillRefCode] = useState<string | null>(null);
  const [activeMysteryDrop, setActiveMysteryDrop] = useState<MysteryDropRecord | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsEverOpened, setSettingsEverOpened] = useState(false);
  const [quickSessionEverOpened, setQuickSessionEverOpened] = useState(false);
  const [seasonalPreference, setSeasonalPreference] = useState<SeasonalPreference>(() =>
    loadSeasonalPreference()
  );
  const activeSeason = resolveActiveSeason(seasonalPreference);
  const handleSelectSeasonalPreference = useCallback((pref: SeasonalPreference) => {
    setSeasonalPreference(pref);
    saveSeasonalPreference(pref);
  }, []);
  const [uiTheme, setUiTheme] = useState<UiTheme>(() => loadUiTheme());
  useEffect(() => {
    applyUiThemeToDocument(uiTheme);
  }, [uiTheme]);
  useEffect(() => {
    setAudioMixVolumes({
      catMeow: progress.catMeowVolume ?? 1.0,
      uiChirp: progress.uiChirpVolume ?? 1.0,
    });
    neuralTts.setSpeechVolume(progress.speechVolume ?? 1.0);
  }, [progress.catMeowVolume, progress.uiChirpVolume, progress.speechVolume]);
  useEffect(() => {
    if (showSettingsModal) setSettingsEverOpened(true);
  }, [showSettingsModal]);
  useEffect(() => {
    if (showAccountSyncModal) setAccountSyncEverOpened(true);
  }, [showAccountSyncModal]);
  const handleSelectUiTheme = useCallback((theme: UiTheme) => {
    setUiTheme(theme);
    saveUiTheme(theme);
    applyUiThemeToDocument(theme);
  }, []);
  const [showQuickSession, setShowQuickSession] = useState(false);
  useEffect(() => {
    if (showQuickSession) setQuickSessionEverOpened(true);
  }, [showQuickSession]);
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
  const [modeHubStage, setModeHubStage] = useState<'hub' | 'submode'>('hub');
  const [alphabetSubMode, setAlphabetSubMode] = useState<'explore' | 'spell' | 'hunt'>('explore');
  const [alphabetSubModeNonce, setAlphabetSubModeNonce] = useState(0);
  const [talkFocusMode, setTalkFocusMode] = useState<TalkFocusMode>('friendly');
  const [talkFocusModeNonce, setTalkFocusModeNonce] = useState(0);
  const [meowhubLaunchIntent, setMeowhubLaunchIntent] = useState<{
    mode: 'quick-join' | 'clubs' | 'host';
    nonce: number;
  } | null>(null);
  const [townIsFullscreen, setTownIsFullscreen] = useState(false);
  const gameStageHostRef = useRef<HTMLDivElement | null>(null);
  const nativeGameFullscreenActiveRef = useRef(false);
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

  // Only visual projections; never sync these role-derived selections as purchased inventory.
  const ownerVisual = useMemo(()=>verifiedOwner && ownerLoadout.loadout ? ownerAppearance(ownerLoadout.loadout) : null,[verifiedOwner,ownerLoadout.loadout]);
  const ownerShopProgress=useMemo(()=>ownerVisual&&ownerLoadout.loadout?ownerShopProjection(progress,ownerLoadout.loadout):progress,[ownerVisual,ownerLoadout.loadout,progress]);
  const architectEquipped = Boolean(ownerVisual?.outfits.includes(OWNER_ARCHITECT_ID));
  const equippedOutfits = ownerVisual?.outfits ?? resolveEffectiveEquippedOutfits(progress);
  const activeCatPersona = ownerVisual?.persona ?? progress.activeCatPersona ?? 'classic';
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
        // The first A1 scene must show both the cat and its object between the
        // existing controls and caption, without requiring the learner to expand it.
        : activeLesson?.id === 'build-a-sentence'
          ? 'h-[245px] sm:h-[275px] lg:h-[540px]'
          : slowMoEnabled || activeWordAssembly
            ? 'h-[215px] sm:h-[250px] lg:h-[540px]'
            : 'h-[172px] sm:h-[215px] lg:h-[540px]';

  const renderMobileStageBar = () => (
    <div
      data-testid="mobile-stage-controls"
      className="lg:hidden mb-2 flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-3 py-1.5"
    >
      <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] truncate">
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
            className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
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
          className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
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

  const restrictedKids = isKidsRestrictedTrack(progress);
  const kidsExperience = restrictedKids && !showLanding;
  const activeUiLocale = resolveUiLocale(progress);
  const activeScaffoldingMode = resolveScaffoldingMode(progress);

  useEffect(() => {
    saveProgress(progress, linkedAccount ? accountProgressScope(linkedAccount) : undefined);
  }, [progress, linkedAccount]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeUiLocale;
    }
  }, [activeUiLocale]);

  useEffect(() => {
    if (!linkedAccount) saveGuestProfile(guestProfile);
  }, [guestProfile, linkedAccount]);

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
    const epoch = authEpochRef.current;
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
        if (cancelled || epoch !== authEpochRef.current || !data.authenticated || !data.account || !data.progress) {
          return;
        }

        const cloudAccount = data.account;
        const cloudProgress = data.progress;
        const { mergeUserProgress } = await import('./engine/progressMergeEngine');

        if (cancelled || epoch !== authEpochRef.current) return;
        const scope = accountProgressScope(cloudAccount);
        // A cookie hydration is not consent to import unrelated guest history.
        const legacyMatches = loadGuestProfile().playerId === cloudAccount.playerId;
        const sameAccountCache = hasAccountProgress(scope) ? loadProgress(scope)
          : legacyMatches ? latestProgressRef.current : null;
        const merged = sameAccountCache
          ? mergeUserProgress(sameAccountCache, cloudProgress)
          : cloudProgress;
        const restored = sameAccountCache ? preserveDeviceAiConfig(merged, sameAccountCache) : merged;
        // The first upgrade may have left the old signed-in save under the guest key.
        // A legacy matching player id is quarantined into the authenticated scope only.
        if (legacyMatches) {
          consumeGuestProgress();
          saveGuestProfile({ playerId: generateUniquePlayerId(), nickname: generateRandomGuestNickname() });
        }
        saveProgress(restored, scope);
        latestProgressRef.current = restored;
        setProgress(restored);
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

      } catch {
        // Offline or static-only preview: keep local guest progress intact
      }
    };

    void hydrateSession();
    return () => {
      cancelled = true;
    };
  }, [runProgressMutation]);

  // A successful sync changes lastSyncedAt, but not the account identity.
  // Depending on the entire account object would schedule an endless POST loop.
  const linkedAccountIdentity = linkedAccount?.email ?? null;
  const syncLinkedAccountNow = useCallback(async () => {
    if (!linkedAccountIdentity) return false;
    const epoch = authEpochRef.current;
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
          progress: redactCloudProgress(progress),
          nickname: guestProfile.nickname,
          expectedAccount: { email: linkedAccountIdentity, playerId: guestProfile.playerId },
        }),
      });
      if (epoch !== authEpochRef.current) return false;
      if (res.status === 401 || res.status === 403) {
        authEpochRef.current += 1;
        const guest = loadProgress();
        latestProgressRef.current = guest;
        setProgress(guest);
        setGuestProfile(loadGuestProfile());
        setLinkedAccount(null);
        setAuthToken(null);
        setAuthSyncBusy(false);
        return false;
      }
      if (!res.ok) return false;
      const data = (await res.json()) as {
        account?: LinkedAccountSummary;
        progress?: UserProgress;
      };
      if (epoch !== authEpochRef.current) return false;
      if (data.account) {
        setLinkedAccount(data.account);
      }
      if (data.progress && (data.progress.paidCoinsRevision ?? 0)>0) {
        const authoritative = data.progress;
        updateProgress((prev) => (prev.paidCoinsRevision ?? 0) === (authoritative.paidCoinsRevision ?? 0)
          ? prev : { ...prev, coins:authoritative.coins,paidCoinsRevision:authoritative.paidCoinsRevision,
            socialGrowth:authoritative.socialGrowth ?? prev.socialGrowth });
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
      if (epoch === authEpochRef.current) setAuthSyncBusy(false);
    }
  }, [authToken, linkedAccountIdentity, progress, guestProfile.nickname, updateProgress]);

  useEffect(() => {
    const refresh=()=>{void syncLinkedAccountNow();};
    window.addEventListener('catenglish:payment-confirmed',refresh);
    return()=>window.removeEventListener('catenglish:payment-confirmed',refresh);
  },[syncLinkedAccountNow]);

  useEffect(() => {
    if (!linkedAccountIdentity) return;
    const timer = window.setTimeout(() => {
      syncLinkedAccountNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [linkedAccountIdentity, progress, guestProfile.nickname, syncLinkedAccountNow]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (showLanding) return;
    if (isKidsRestrictedTrack(latestProgressRef.current)) {
      // A protected child path may never restore an unrelated adult or multiplayer deep link later.
      initialDeepLinkHandled.current = true;
      initialReferralHandled.current = true;
      return;
    }
    const applyDeepLink = !initialDeepLinkHandled.current &&
      shouldRestoreInitialDeepLink(params, initialFreshGuest.current);
    initialDeepLinkHandled.current = true;
    if (applyDeepLink) {
    if (params.get('multiplayer') === '1') {
      setActiveTab('multiplayer');
      setEnteredModePlay(true);
    } else if (params.get('gambit') === '1') {
      setActiveTab('gambit');
      setEnteredModePlay(true);
    } else if (params.get('meowthon') === '1') {
      setActiveTab('meowthon');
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
          const currentProgress = latestProgressRef.current;
          const desired = exactPreferredLevel(currentProgress.preferredCefrLevel);
          const first = lessons.find(l=>l.estimatedLevel===desired && !currentProgress.lessonRecords[l.id])
            ?? lessons.find(l=>l.estimatedLevel===desired) ?? lessons[0];
          if (first) {
            setActiveLesson(first);
            setStageScene(first.defaultScene);
          }
        })
        .catch(() => setActiveTab('dashboard'))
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

    }
    if (initialReferralHandled.current) return;
    initialReferralHandled.current = true;
    const refParam = params.get('ref');
    const isGiftParam = params.get('gift') === '1';
    if ((refParam || isGiftParam) && !kidsExperience && !isKidsRestrictedTrack(latestProgressRef.current)) {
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
  }, [runProgressMutation, showLanding]);

  const claimAuthoritativeEconomyReward = useCallback(
    async (
      kind:
        | 'first-60s-welcome'
        | 'quick-session-daily'
        | 'daily-game-spotlight'
        | 'gift-drop-welcome'
        | 'lost-compass-quest'
        | 'island-puzzle-solve',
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

  const maybeAwardDailyGameSpotlight = useCallback(
    (modeId: SpotlightGameModeId) => {
      const todayIso = getTodayIso();
      const outcome = runProgressMutation((prev) =>
        awardDailyGameSpotlightInProgress(prev, { modeId, todayIso })
      );
      if (outcome.awarded) {
        void claimAuthoritativeEconomyReward('daily-game-spotlight', outcome.claimId);
      }
    },
    [claimAuthoritativeEconomyReward, runProgressMutation]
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
      sourceKind?: 'lesson' | 'game' | 'quick-session' | 'detective';
    }) => {
      updateProgress((prev) =>
        enqueueStumbleItemInProgress(prev, {
          ...payload,
          sourceKind: payload.sourceKind ?? 'lesson',
          todayIso: getTodayIso(),
        })
      );
    },
    [updateProgress]
  );

  const handleRecordGameMistake = useCallback(
    (payload: {
      id: string;
      lessonId: string;
      exerciseId: string;
      reviewTag: string;
      prompt: string;
      correctAnswer: string;
    }) => {
      updateProgress((prev) =>
        enqueueStumbleItemInProgress(prev, {
          ...payload,
          missed: true,
          sourceKind: 'game',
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

  const handleOpenWorldChest = useCallback(
    (chestId: string): OpenChestOutcome => {
      const chestKind = getMeowlandChestSpawn(chestId)?.kind ?? 'common';
      const outcome = runProgressMutation((prev) =>
        openWorldChestInProgress(prev, { chestId, chestKind })
      );
      if (outcome.opened) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return outcome;
    },
    [runProgressMutation]
  );

  const handleOpenPendingMilestoneChest = useCallback(
    (pendingChestId: string): OpenChestOutcome => {
      const outcome = runProgressMutation((prev) =>
        openPendingMilestoneChestInProgress(prev, pendingChestId)
      );
      if (outcome.opened) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return outcome;
    },
    [runProgressMutation]
  );

  const handleEquipOutfitImmediate = useCallback(
    (outfitId: CatOutfitId) => {
      updateProgress((prev) => {
        if (!prev.ownedOutfitIds?.includes(outfitId)) return prev;
        return grantOwnedOutfitInProgress(prev, outfitId, true).nextProgress;
      });
      playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
    },
    [updateProgress]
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
      maybeAwardDailyGameSpotlight('town');
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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

  const handleRecordOpenSeaMiss = useCallback(
    (payload: {
      id: string;
      lessonId: string;
      exerciseId: string;
      reviewTag: string;
      prompt: string;
      correctAnswer: string;
    }) => {
      updateProgress((prev) =>
        enqueueStumbleItemInProgress(prev, {
          ...payload,
          missed: true,
          sourceKind: 'game',
        })
      );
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

  const handleCompleteSanctuaryTrial = useCallback(
    (payload: {
      trialId: MeowlandTrialId;
      correctCount: number;
      missedStageIds: string[];
    }) => {
      const outcome = runProgressMutation((prev) =>
        completeSanctuaryTrialRunInProgress(prev, payload)
      );
      if (outcome.cleared) {
        playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
      }
      return {
        cleared: outcome.cleared,
        stars: outcome.stars,
        newlyCleared: outcome.newlyCleared,
        awardedXp: outcome.awardedXp,
        awardedCoins: outcome.awardedCoins,
        chestGranted: outcome.chestGranted,
        dailyPatrolAwarded: outcome.dailyPatrolAwarded,
      };
    },
    [runProgressMutation]
  );

  const handleClaimDailyPatrol = useCallback(() => {
    const outcome = runProgressMutation((prev) => claimDailyMeowlandPatrolInProgress(prev));
    if (outcome.awarded) {
      playCatMeow(latestProgressRef.current.soundEnabled, 'happy');
    }
    return {
      awarded: outcome.awarded,
      awardedXp: outcome.awardedXp,
      awardedCoins: outcome.awardedCoins,
    };
  }, [runProgressMutation]);

  const handleAwardTalkBonus = useCallback(
    (xpReward: number, coinReward = 0) => {
      const result = runProgressMutation((prev) =>
        awardTalkStudioXpAndCoinsInProgress(prev, {
          xpReward,
          coinReward,
        })
      );
      if (xpReward > 0 || coinReward > 0) {
        maybeAwardDailyGameSpotlight('talk');
      }
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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
      maybeAwardDailyGameSpotlight('cinema');
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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
      maybeAwardDailyGameSpotlight('gambit');
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
  );

  const handleRecordMeowthonBlockFinish = useCallback(
    (payload: { xp: number; coins: number; scoreValue?: number }) => {
      runProgressMutation((prev) => recordMeowthonBlockInProgress(prev, payload));
      maybeAwardDailyGameSpotlight('meowthon');
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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
      maybeAwardDailyGameSpotlight('multiplayer');
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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

  const handleSignOut = useCallback(async () => {
    const epoch = ++authEpochRef.current;
    setAuthSyncBusy(true);
    const headers: Record<string, string> = { 'X-Requested-With': 'CatenglishApp' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin', headers });
      if (!res.ok) throw new Error('Sign out failed');
      if (epoch !== authEpochRef.current) return;
      const guest = loadProgress();
      latestProgressRef.current = guest;
      setProgress(guest);
      setGuestProfile(loadGuestProfile());
      setLinkedAccount(null);
      setAuthToken(null);
      setActiveTab('dashboard');
    } catch {
      // Keep account and cookie consistent; the user can retry safely.
      window.alert('Could not sign out. Please try again.');
    } finally {
      if (epoch === authEpochRef.current) setAuthSyncBusy(false);
    }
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
      alreadyEnqueuedMissIds?: string[];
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
          alreadyEnqueuedMissIds: result.alreadyEnqueuedMissIds,
        })
      );

      if (prevLessonCount === 0 && (latestProgressRef.current.kidsAdventureCompletedIds?.length??0)===0 && Object.keys(nextProgress.lessonRecords).length > 0) {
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

  const isModeDetailPlayFullscreen =
    !showLanding &&
    !activeLesson &&
    !showVocabDeck &&
    enteredModePlay &&
    (activeTab === 'talk' ||
      activeTab === 'multiplayer' ||
      activeTab === 'lab' ||
      activeTab === 'alphabet' ||
      activeTab === 'cinema' ||
      activeTab === 'gambit' ||
      activeTab === 'meowthon');
  const isSleuthpawyFullscreen =
    !showLanding &&
    !activeLesson &&
    !showVocabDeck &&
    activeTab === 'detective' &&
    detectiveViewMode === 'fullscreen';
  const isTownFullscreen =
    !showLanding &&
    !activeLesson &&
    !showVocabDeck &&
    activeTab === 'town' &&
    townIsFullscreen;
  const isGameHostFullscreen = isModeDetailPlayFullscreen || isSleuthpawyFullscreen;
  const isDoorHubActive =
    isModeDetailPlayFullscreen &&
    getGameHubMode(activeTab as GameModeId) === 'doors' &&
    modeHubStage === 'hub';
  const isAnyGameFullscreen = isGameHostFullscreen || isTownFullscreen;

  const requestGameHostFullscreenSync = useCallback(() => {
    requestFullscreenSync(gameStageHostRef.current, {
      onNativeEntered: () => {
        nativeGameFullscreenActiveRef.current = true;
      },
      onNativeRejected: () => {
        nativeGameFullscreenActiveRef.current = false;
      },
    });
  }, []);

  const exitGameHostFullscreen = useCallback(() => {
    exitFullscreenSync(
      typeof document !== 'undefined' ? document : null,
      gameStageHostRef.current
    );
    nativeGameFullscreenActiveRef.current = false;
    setDetectiveViewMode((prev) => (prev === 'fullscreen' ? 'intro' : prev));
    setEnteredModePlay(false);
    setModeHubStage('hub');
  }, []);

  const launchSleuthpawyFullscreen = useCallback(() => {
    requestGameHostFullscreenSync();
    setDetectiveViewMode('fullscreen');
  }, [requestGameHostFullscreenSync]);

  // Sync browser native fullscreen exit (e.g. Esc or OS gesture) across standard & webkit events
  useEffect(() => {
    return subscribeFullscreenChange(() => {
      const active =
        Boolean(gameStageHostRef.current) &&
        getFullscreenElement() === gameStageHostRef.current;
      if (!active && nativeGameFullscreenActiveRef.current) {
        nativeGameFullscreenActiveRef.current = false;
        setEnteredModePlay(false);
        setModeHubStage('hub');
        setDetectiveViewMode((prev) => (prev === 'fullscreen' ? 'intro' : prev));
      } else if (active) {
        nativeGameFullscreenActiveRef.current = true;
      }
    });
  }, []);

  // Lock body scroll and support Escape exit for unified in-app fullscreen game modes
  useEffect(() => {
    if (!isModeDetailPlayFullscreen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const blockerOpen = Boolean(
        document.querySelector(
          '[data-testid="word-lookup-popover"], [role="dialog"], [data-theater-mode="true"], [data-purrchat-seated="true"], [data-meowhub-overlay-open="true"]'
        )
      );
      if (blockerOpen) return;
      exitGameHostFullscreen();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [exitGameHostFullscreen, isModeDetailPlayFullscreen]);

  const handleTabSelect = useCallback(
    (tab: AppTab) => {
      stopSpeaking();
      exitFullscreenSync(
        typeof document !== 'undefined' ? document : null,
        gameStageHostRef.current
      );
      nativeGameFullscreenActiveRef.current = false;
      setTownIsFullscreen(false);
      setActiveTab(tab);
      setEnteredModePlay(false);
      setModeHubStage('hub');
      setMeowhubLaunchIntent(null);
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
      if (tab === 'talk') {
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
      if (showLanding && !latestProgressRef.current.onboardingConfirmed) {
        pendingLandingSetup.current = targetTab === 'dashboard' ? null : {destination: targetTab};
        setShowQuickSetupSheet(true); return;
      }
      markLandingVisited();
      setShowLanding(false);
      handleTabSelect(targetTab);
    },
    [handleTabSelect, showLanding]
  );

  const handleOpenQuickSetupFromLanding = useCallback(() => {
    if (!latestProgressRef.current.onboardingConfirmed) {
      pendingLandingSetup.current = null;
      setShowQuickSetupSheet(true);
      return;
    }
    handleEnterFromLanding('dashboard');
  }, [handleEnterFromLanding]);

  const handleSkipLandingToDashboard = useCallback(() => {
    if (!latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current=null;setShowQuickSetupSheet(true);return;}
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
      if (!latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current={destination:'warmup'};setShowQuickSetupSheet(true);return;}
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
      if (!latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current={lesson};setShowQuickSetupSheet(true);return;}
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
    if (!latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current={destination:'puzzles'};setShowQuickSetupSheet(true);return;}
    markLandingVisited();
    setShowLanding(false);
    handleOpenPuzzles();
  }, [handleOpenPuzzles]);

  const handleFooterNavigate = useCallback(
    (destination: FooterNavDestination) => {
      if (showLanding && !latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current={destination};setShowQuickSetupSheet(true);return;}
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
    if (showLanding && !latestProgressRef.current.onboardingConfirmed) {pendingLandingSetup.current={destination:'tariffs'};setShowQuickSetupSheet(true);return;}
    if (isKidsRestrictedTrack(latestProgressRef.current)) return;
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
  }, [showLanding]);

  const finishAudienceSetup = useCallback((skipped: boolean, track: AgeTrack, preferredCefrLevel: PreferredCefrChoice, learnerFor: NonNullable<UserProgress['learnerFor']>, mainLearningGoal: NonNullable<UserProgress['mainLearningGoal']>) => {
    const audience = normalizeAudienceSelection(track, preferredCefrLevel, learnerFor, mainLearningGoal);
    const alreadyConfirmed = latestProgressRef.current.onboardingConfirmed;
    const path = resolveAudiencePathSettings(audience);
    updateProgress(p=>{
      const updated={...p,...audience,onboardingConfirmed:true};
      return alreadyConfirmed ? updated : applyLanguagePreference(updated,resolveUiLocale(p),path.scaffoldingMode);
    });
    trackProductEvent(skipped?'quicksetup_skipped':'quicksetup_completed', audience);
    trackAudienceSelection(audience);
    markLandingVisited();
    const pending = pendingLandingSetup.current;
    pendingLandingSetup.current = null;
    setShowQuickSetupSheet(false);
    setShowLanding(false);
    setKidsGrammarOpen(false);
    // Child intent always takes precedence over untrusted links, games, checkout
    // and referrals. The existing protected home offers the first real 3D scene.
    if (isKidsRestrictedTrack(audience)) {
      initialDeepLinkHandled.current = true;
      initialReferralHandled.current = true;
      handleTabSelect('dashboard');
      return;
    }
    if (showLanding && pending) {
      initialDeepLinkHandled.current = true;
      if ('lesson' in pending) {handleStartLesson(pending.lesson);return;}
      if(pending.destination==='tariffs'){handleOpenRubTariffs();return;}
      handleFooterNavigate(pending.destination);return;
    }
    handleTabSelect('dashboard');
  },[updateProgress,showLanding,handleTabSelect,handleStartLesson,handleOpenRubTariffs,handleFooterNavigate]);

  const handleSolveDetectiveCase = useCallback(
    (caseId: string, xpReward = 15) => {
      const result = runProgressMutation((prev) =>
        solveDetectiveCaseInProgress(prev, caseId, xpReward)
      );
      maybeAwardDailyGameSpotlight('detective');
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
  );

  const handleSolveSleuthpawyPracticeRoom = useCallback(
    (roomId: string, xpReward = 10) => {
      const result = runProgressMutation((prev) =>
        solveSleuthpawyPracticeRoomInProgress(prev, roomId, xpReward)
      );
      maybeAwardDailyGameSpotlight('detective');
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
  );

  const handleRecordKidsAlphabet = useCallback(
    (payload: { letter?: string; wordId?: string; xpReward?: number }) => {
      const result = runProgressMutation((prev) =>
        recordKidsAlphabetProgressInProgress(prev, payload)
      );
      if (payload.wordId || payload.letter) {
        maybeAwardDailyGameSpotlight('alphabet');
      }
      return {
        awardedXp: result.awardedXp,
        alreadyRecorded: result.alreadyRecorded,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
  );

  const handleSolvePuzzle = useCallback(
    (puzzleId: string, xpReward = 20) => {
      const result = runProgressMutation((prev) =>
        solvePhysicsPuzzleInProgress(prev, puzzleId, xpReward)
      );
      maybeAwardDailyGameSpotlight('lab');
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [maybeAwardDailyGameSpotlight, runProgressMutation]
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

  const motionConfigMode = resolveMotionConfigMode(
    progress.reducedMotion,
    progress.staticSceneMode
  );
  const motionAttr = resolveMotionAttribute(
    progress.reducedMotion,
    progress.staticSceneMode
  );

  return (
    <MotionConfig reducedMotion={motionConfigMode}>
      <LazyMotion features={domAnimation}>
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
          {kidsExperience && kidsGrammarOpen ? (
            <div className="ce-kids" data-testid="kids-grammar">
              <main className="ce-kids-main">
                <button className="ce-kids-button mb-4" onClick={()=>{
                  stopSpeaking(); setCompletionSummary(null); setActiveLesson(null);
                  setLessonWordAssembly(undefined); setStageScene(DEFAULT_HOME_SCENE); setKidsGrammarOpen(false);
                }}><ArrowLeft size={20}/>{activeUiLocale==='ru'?'Назад':activeUiLocale==='es'?'Atrás':'Back'}</button>
                {completionSummary ? (
                  <section className="ce-kids-done">
                    <h1>{activeUiLocale==='ru'?'Молодец!':activeUiLocale==='es'?'¡Muy bien!':'Great job!'}</h1>
                    <button className="ce-kids-button ce-kids-primary" onClick={()=>{setCompletionSummary(null);setActiveLesson(null);setLessonWordAssembly(undefined);setStageScene(DEFAULT_HOME_SCENE);}}>{activeUiLocale==='ru'?'Ещё урок':activeUiLocale==='es'?'Otra lección':'More lessons'}</button>
                  </section>
                ) : isLoadingCurriculum ? <ViewLoadingFallback/> : activeLesson ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                    <div className="ce-kids-scene"><CatStage scene={stageScene} catPersona={activeCatPersona} ownerAuraId={ownerVisual?.crypto.auraId} equippedOutfits={ownerVisual?.outfits} activeToyId={ownerVisual?.toy} equippedDecorIds={ownerVisual?.decor} reactionNonce={reactionNonce} reactionType={reactionType} replayNonce={replayNonce} wordAssembly={activeWordAssembly} groundedInitialFrame hideStatusDecor hideSlowMo reducedMotion={progress.reducedMotion} staticSceneMode={progress.staticSceneMode} onReplay={handleReplayScene} onCatTap={handleCatTap} /></div>
                    <LessonPlayer key={`${activeLesson.id}-${lessonSessionKey}`} lesson={activeLesson} track="kids" soundEnabled={progress.soundEnabled} showRussian={progress.showRussian} reducedMotion={progress.reducedMotion} slowMoEnabled={false} onToggleSlowMo={()=>{}} onToggleRussian={handleToggleRussianHints} onSyncStage={handleSyncStage} onSyncWordAssembly={setLessonWordAssembly} onEnqueueStumbleItem={handleEnqueueStumbleItem} onSpeak={handleSpeak} onComplete={handleLessonComplete} onExit={()=>{setCompletionSummary(null);setActiveLesson(null);setLessonWordAssembly(undefined);setStageScene(DEFAULT_HOME_SCENE);}} />
                  </div>
                ) : <>
                  <h1>{activeUiLocale==='ru'?'Уроки грамматики':activeUiLocale==='es'?'Gramática':'Grammar lessons'}</h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">{Object.entries(KIDS_LESSON_OVERRIDES).map(([id,lesson])=>(
                    <button key={id} className="ce-kids-button justify-between whitespace-normal text-left" onClick={()=>handleOpenLessonById(id)}>{lesson.title??lesson.subtitle}<span aria-hidden="true">→</span></button>
                  ))}</div>
                </>}
              </main>
            </div>
          ) : kidsExperience ? (
            <KidsExperience
              key={guestProfile.playerId}
              progress={progress}
              isLinked={Boolean(linkedAccount)}
              onActivate={() => {
                markLandingVisited();
                setShowLanding(false);
                if (latestProgressRef.current.track !== 'kids' || latestProgressRef.current.learnerFor !== 'child' || !latestProgressRef.current.onboardingConfirmed) updateProgress(p=>({...p,track:'kids',learnerFor:'child',onboardingConfirmed:true,preferredCefrLevel:'A1'}));
              }}
              onAdventureStart={()=>trackProductEvent('kids_adventure_started')}
              onPracticeEvent={event=>trackProductEvent(event==='start'?'kids_practice_started':'kids_practice_completed')}
              onComplete={(id)=>{
                const before=latestProgressRef.current;
                const first=(before.kidsAdventureCompletedIds?.length??0)===0 && Object.keys(before.lessonRecords??{}).length===0;
                const recorded=updateProgress(p=>recordKidsAdventure(p,id));
                if(recorded.kidsAdventureCompletedIds?.includes(id)){
                  trackProductEvent('kids_adventure_completed');
                  if(first)trackProductEvent('first_lesson_completed');
                }
              }}
              onSpeak={handleSpeak}
              onStop={stopSpeaking}
              onToggleVoice={()=>updateProgress(p=>({...p,voiceEnabled:!p.voiceEnabled}))}
              onLocale={handleSelectUiLocale}
              onToggleReducedMotion={()=>updateProgress(p=>({...p,reducedMotion:!p.reducedMotion}))}
              onAccount={()=>handleOpenAccountSyncWithCode(undefined,linkedAccount?'link':'login')}
              onLegal={()=>setLegalModalTab('privacy')}
              onGrammar={()=>{
                stopSpeaking(); markLandingVisited(); setShowLanding(false);
                setCompletionSummary(null); setActiveLesson(null); setShowVocabDeck(false); setLessonWordAssembly(undefined);
                setActiveTab('learn'); setStageScene(DEFAULT_HOME_SCENE); setKidsGrammarOpen(true);
                if (latestProgressRef.current.track!=='kids'||latestProgressRef.current.learnerFor!=='child') updateProgress(p=>({...p,track:'kids',learnerFor:'child',onboardingConfirmed:true,preferredCefrLevel:'A1'}));
              }}
              onAdult={()=>{
                stopSpeaking();
                markLandingVisited();
                setShowLanding(false);
                setActiveTab('dashboard');
                setActiveLesson(null);
                setShowVocabDeck(false);
                setShowSettingsModal(false);
                pendingLandingSetup.current = null;
                setShowQuickSetupSheet(true);
              }}
            />
          ) : showLanding ? (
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
                onSelectUiLocale={handleSelectUiLocale}
                onMeow={handleMeow}
                onSpeak={handleSpeak}
              />
            </>
          ) : (
            <div
              className={`min-h-screen ${activeSeason ? SEASON_SPECS[activeSeason].pageBgClass : 'bg-[#f8faf9] dark:bg-[var(--surface-canvas)]'} text-slate-900 dark:text-[var(--text-primary)] flex flex-col transition-colors duration-300`}
              data-active-tab={showVocabDeck ? 'vocab' : activeTab}
              data-track={progress.track}
              data-locale={activeUiLocale}
              data-scaffolding={activeScaffoldingMode}
              data-season={activeSeason ?? 'off'}
              data-ui-theme={uiTheme}
              data-motion={motionAttr}
            >
              {!isAnyGameFullscreen && (
                <SeasonalOverlay
                  season={activeSeason}
                  reducedMotion={progress.reducedMotion}
                />
              )}
      {!isAnyGameFullscreen && (
        <TopNav
          activeTab={activeTab}
          isLandingActive={showLanding}
          showVocabDeck={showVocabDeck}
          onOpenVocabDeck={handleOpenVocabDeck}
          onSelectTab={handleTabSelect}
          xp={progress.xp}
          coins={progress.coins ?? 60}
          ownerQaEnabled={verifiedOwner}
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
          reducedMotion={progress.reducedMotion}
          staticSceneMode={progress.staticSceneMode}
        />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-24 md:py-6">
        {!isAnyGameFullscreen &&
          ((activeMysteryDrop &&
            !isBannerHiddenForToday(
              `mystery-drop-${activeMysteryDrop.id}`,
              Date.now(),
              getSafeBrowserStorage('localStorage')
            )) ||
            (!activeLesson &&
              !showVocabDeck &&
              activeTab === 'dashboard' &&
              first60sBannerMsg &&
              !isBannerHiddenForToday(
                'first60s-claimed',
                Date.now(),
                getSafeBrowserStorage('localStorage')
              ))) && (
            <PromoBannerStack testId="app-top-banners" className="mb-4">
              {activeMysteryDrop &&
                !isBannerHiddenForToday(
                  `mystery-drop-${activeMysteryDrop.id}`,
                  Date.now(),
                  getSafeBrowserStorage('localStorage')
                ) && (
                  <Suspense fallback={null}>
                    <MysteryDropBanner
                      drop={activeMysteryDrop}
                      incomingRefCode={progress.socialGrowth?.incomingRefCode}
                      referredByCode={progress.socialGrowth?.referredByCode}
                      showRussian={progress.showRussian}
                      isLinkedAccount={Boolean(linkedAccount)}
                      reducedMotion={progress.reducedMotion}
                      onDismiss={() => {
                        dismissBannerUntilNextDay(
                          `mystery-drop-${activeMysteryDrop.id}`,
                          Date.now(),
                          getSafeBrowserStorage('localStorage')
                        );
                        setActiveMysteryDrop(null);
                      }}
                      onOpenOutfitShop={handleOpenOutfitShop}
                      onOpenAccountSync={() =>
                        handleOpenAccountSyncWithCode(
                          progress.socialGrowth?.incomingRefCode ?? undefined
                        )
                      }
                    />
                  </Suspense>
                )}
              {!activeLesson &&
                !showVocabDeck &&
                activeTab === 'dashboard' &&
                first60sBannerMsg &&
                !isBannerHiddenForToday(
                  'first60s-claimed',
                  Date.now(),
                  getSafeBrowserStorage('localStorage')
                ) && (
                  <div
                    data-testid="first60s-claimed-banner"
                    className="relative overflow-hidden rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-[#122420] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-950 dark:text-emerald-200"
                  >
                    <span>{first60sBannerMsg}</span>
                    <button
                      type="button"
                      data-testid="first60s-claimed-dismiss-btn"
                      onClick={() => {
                        dismissBannerUntilNextDay(
                          'first60s-claimed',
                          Date.now(),
                          getSafeBrowserStorage('localStorage')
                        );
                        setFirst60sBannerMsg(null);
                      }}
                      aria-label={translate(activeUiLocale, 'common.close')}
                      title={translate(activeUiLocale, 'common.close')}
                      className="h-9 w-9 rounded-xl text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-white/10 inline-flex items-center justify-center shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <PromoCountdownBar
                      bannerId="first60s-claimed"
                      onComplete={() => {
                        dismissBannerUntilNextDay(
                          'first60s-claimed',
                          Date.now(),
                          getSafeBrowserStorage('localStorage')
                        );
                        setFirst60sBannerMsg(null);
                      }}
                      reducedMotion={progress.reducedMotion}
                    />
                  </div>
                )}
            </PromoBannerStack>
          )}
        {isLoadingCurriculum ? (
          <ViewLoadingFallback labelKey="common.loading3d" />
        ) : !activeLesson && !showVocabDeck && activeTab === 'dashboard' ? (
          <div className="space-y-5">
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
            ownerVerified={verifiedOwner}
            architectEquipped={architectEquipped}
            ownerAppearance={ownerVisual?{persona:ownerVisual.persona,outfits:ownerVisual.outfits,auraId:ownerVisual.crypto.auraId}:undefined}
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
            onSetDailyGoal={(dailyGoalXp) => updateProgress((p) => ({ ...p, dailyGoalXp }))}
            onOpenVocabDeck={handleOpenVocabDeck}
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
            architectEquipped={architectEquipped}
            ownerAppearance={ownerVisual?{persona:ownerVisual.persona,outfits:ownerVisual.outfits,auraId:ownerVisual.crypto.auraId}:undefined}
            guestNickname={guestProfile.nickname}
            initialTarget={townTarget}
            onSpeak={handleSpeak}
            onMeow={handleMeow}
            onOpenOutfitShop={handleOpenOutfitShop}
            onOpenProfile={() => handleTabSelect('profile')}
            onOpenSettings={() => setShowSettingsModal(true)}
            onBackToGames={() => handleTabSelect('games')}
            onCompleteTownChallenge={handleCompleteTownChallenge}
            onVisitLandmark={handleVisitLandmark}
            onUpdateMeowlandProgress={handleUpdateMeowlandProgress}
            onRecordOpenSeaMiss={handleRecordOpenSeaMiss}
            onRecordArchipelagoVoyage={handleRecordArchipelagoVoyage}
            onSubmitArchipelagoChallenge={handleSubmitArchipelagoChallenge}
            onCompleteSanctuaryTrial={handleCompleteSanctuaryTrial}
            onClaimDailyPatrol={handleClaimDailyPatrol}
            onAwardBonusProgress={handleAwardMultiplayerReward}
            onClaimEconomyReward={claimAuthoritativeEconomyReward}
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
            onOpenChest={handleOpenWorldChest}
            onEquipOutfitImmediate={handleEquipOutfitImmediate}
            onStartLessonById={handleOpenLessonById}
            onOpenVocabDeck={handleOpenVocabDeck}
            onFullscreenChange={setTownIsFullscreen}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'shop' ? (
          <>
          {(Boolean(linkedAccount)&&ownerQaAccess==='checking'||verifiedOwner&&!ownerLoadout.loadout) ? <section className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-900 p-4" data-testid="owner-shop-loading">
            {ownerQaAccess==='checking'||ownerLoadout.status==='loading'?'…':activeUiLocale==='ru'?'Не удалось открыть доступ владельца.':activeUiLocale==='es'?'Acceso no disponible.':'Owner access unavailable.'}
            {ownerLoadout.status==='unavailable'&&<button type="button" onClick={ownerLoadout.retry} className="ml-3 px-3 py-2 rounded-lg bg-white text-emerald-900">{activeUiLocale==='ru'?'Повторить':activeUiLocale==='es'?'Reintentar':'Retry'}</button>}
          </section> :
          <CatOutfitShopView
            progress={ownerShopProgress}
            accountProgress={progress}
            ownerAccess={ownerVisual?{busy:ownerLoadout.status==='saving',equippedArchitect:architectEquipped,onEquip:ownerLoadout.equip}:undefined}
            linkedAccount={linkedAccount}
            authToken={authToken}
            playerId={guestProfile.playerId}
            requestedSection={shopTargetSection}
            previewCryptoLoadout={previewCryptoLoadout}
            onChangePreviewCryptoLoadout={setPreviewCryptoLoadout}
            onSelectPersona={handleSelectPersona}
            onPurchaseOrToggleOutfit={handlePurchaseOrToggleOutfit}
            onPurchaseOrToggleOutfitSet={handlePurchaseOrToggleOutfitSet}
            onOpenPendingChest={handleOpenPendingMilestoneChest}
            onEquipOutfitImmediate={handleEquipOutfitImmediate}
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
          />}
          </>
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
        ) : !activeLesson && !showVocabDeck && activeTab === 'design-system' ? (
          <Suspense fallback={<ViewLoadingFallback />}>
            <DesignSystemView onBack={() => handleTabSelect('dashboard')} />
          </Suspense>
        ) : !activeLesson &&
          !showVocabDeck &&
          (activeTab === 'talk' ||
            activeTab === 'multiplayer' ||
            activeTab === 'lab' ||
            activeTab === 'alphabet' ||
            activeTab === 'cinema' ||
            activeTab === 'gambit' ||
            activeTab === 'meowthon' ||
            activeTab === 'detective') ? (
          <div
            ref={gameStageHostRef}
            data-testid={isGameHostFullscreen ? 'game-mode-fullscreen-shell' : undefined}
            className={
              isSleuthpawyFullscreen || isDoorHubActive
                ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden'
                : isModeDetailPlayFullscreen
                  ? 'fixed inset-0 z-50 bg-[#f8faf9] dark:bg-[var(--surface-canvas)] flex flex-col overflow-hidden'
                  : undefined
            }
          >
            {activeTab === 'detective' && detectiveViewMode === 'intro' ? (
              <SleuthpawyIntroView
                progress={progress}
                onPlayFullscreen={launchSleuthpawyFullscreen}
                onOpenQuickView={() => setDetectiveViewMode('quick')}
                onBackToGames={() => handleTabSelect('games')}
              />
            ) : activeTab === 'detective' && detectiveViewMode === 'fullscreen' ? (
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
                onRecordMistake={handleRecordGameMistake}
                onSwitchToQuickView={() => {
                  exitFullscreenSync(
                    typeof document !== 'undefined' ? document : null,
                    gameStageHostRef.current
                  );
                  nativeGameFullscreenActiveRef.current = false;
                  setDetectiveViewMode('quick');
                }}
                onExit={exitGameHostFullscreen}
                onPracticeLesson={handleOpenLessonById}
              />
            ) : activeTab === 'detective' ? (
              <div className="space-y-4">
                <ActiveModeBreadcrumb
                  modeId="detective"
                  onBackToOverview={() => setDetectiveViewMode('intro')}
                  onBackToGames={() => handleTabSelect('games')}
                />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 lg:gap-6 items-start">
                  <div className="lg:col-span-6 lg:sticky lg:top-22 min-w-0">
                    {renderMobileStageBar()}
                    <div className={mobileStageHeightClass}>
                      <CatStage
                        scene={stageScene}
                        professorAccessories={progress.professorAccessories}
                        catPersona={activeCatPersona}
                        equippedOutfits={equippedOutfits}
                        ownerAuraId={ownerVisual?.crypto.auraId}
                        activeToyId={ownerVisual?.toy}
                        equippedDecorIds={ownerVisual?.decor}
                        reactionNonce={reactionNonce}
                        reactionType={reactionType}
                        replayNonce={replayNonce}
                        slowMoActive={slowMoEnabled}
                        playbackRate={effectivePlaybackRate}
                        wordAssembly={activeWordAssembly}
                        onToggleSlowMo={handleToggleSlowMo}
                        onChangePlaybackRate={handleChangePlaybackRate}
                        reducedMotion={progress.reducedMotion}
                        staticSceneMode={progress.staticSceneMode}
                        isFullscreen={false}
                        onToggleFullscreen={launchSleuthpawyFullscreen}
                        fullscreenTestId="detective-fullscreen-btn"
                        onReplay={handleReplayScene}
                        onCatTap={handleCatTap}
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-6 min-w-0">
                    <WordDetectiveView
                      progress={progress}
                      initialCaseId={detectiveTarget}
                      onSyncScene={handleSyncDetectiveScene}
                      onSyncWordAssembly={setDetectiveWordAssembly}
                      onSpeak={handleSpeak}
                      onToggleRussian={handleToggleRussianHints}
                      onSolveCase={handleSolveDetectiveCase}
                      onRecordMistake={handleRecordGameMistake}
                      onPlayFullscreen={launchSleuthpawyFullscreen}
                      onBackToIntro={() => setDetectiveViewMode('intro')}
                      onPracticeLesson={handleOpenLessonById}
                    />
                  </div>
                </div>
              </div>
            ) : !enteredModePlay ? (
              <ModeDetailView
                mode={getGameModeSpec(activeTab)}
                progress={progress}
                activeSubMode={activeTab === 'lab' ? labSubMode : undefined}
                onBackToGames={() => handleTabSelect('games')}
                onPlay={async (subMode) => {
                  requestGameHostFullscreenSync();
                  if (activeTab === 'alphabet') {
                    await import('./components/MeowbloxyFullscreenShell');
                    setModeHubStage('submode');
                  } else if (activeTab === 'cinema') {
                    await import('./components/MeowscreenyFullscreenShell');
                    setModeHubStage('submode');
                  } else if (activeTab === 'gambit') {
                    await import('./components/MeowclawyFullscreenShell');
                    setModeHubStage('submode');
                  } else if (activeTab === 'meowthon') {
                    await import('./components/MeowthonFullscreenShell');
                    setModeHubStage('submode');
                  } else if (activeTab === 'lab') {
                    await import('./components/TinkerdenyFullscreenShell');
                    if (subMode) {
                      setLabSubMode(subMode);
                      setModeHubStage('submode');
                    } else if (getGameHubMode(activeTab) === 'doors') {
                      setModeHubStage('hub');
                    } else {
                      setModeHubStage('submode');
                    }
                  } else if (activeTab === 'talk') {
                    await import('./components/PurrchatExperience');
                    const loungeStarter = buildSceneForTalkAction(
                      'lounge-chat',
                      activeCatPersona,
                      equippedOutfits
                    );
                    setStageScene(loungeStarter.scene);
                    setReplayNonce((n) => n + 1);
                    setModeHubStage(getGameHubMode(activeTab) === 'doors' ? 'hub' : 'submode');
                  } else if (getGameHubMode(activeTab) === 'doors') {
                    setModeHubStage('hub');
                  } else {
                    setModeHubStage('submode');
                  }
                  setEnteredModePlay(true);
                  if (typeof window !== 'undefined') {
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }
                }}
              />
            ) : isDoorHubActive && activeTab === 'multiplayer' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MeowhubCinemaHub
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  professorAccessories={progress.professorAccessories}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  onEnterPortal={(portalId) => {
                    setMeowhubLaunchIntent({
                      mode: portalId,
                      nonce: Date.now(),
                    });
                    setModeHubStage('submode');
                  }}
                  onSpeak={(txt) => handleSpeak(txt)}
                  onExit={exitGameHostFullscreen}
                />
              </Suspense>
            ) : isDoorHubActive ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <DoorHub3D
                  modeId={activeTab}
                  modeTitle={getGameModeSpec(activeTab).title.split('·')[0].trim()}
                  doors={buildDoorHubDoorsForMode(activeTab, progress).map((doorSpec) => ({
                    ...doorSpec,
                    onEnter: () => {
                      if (activeTab === 'lab') {
                        setLabSubMode(doorSpec.id as 'lab' | 'arcade' | 'puzzles');
                      } else if (activeTab === 'alphabet') {
                        setAlphabetSubMode(doorSpec.id as 'explore' | 'spell' | 'hunt');
                        setAlphabetSubModeNonce((n) => n + 1);
                      } else if (activeTab === 'talk') {
                        setTalkFocusMode(doorSpec.id as TalkFocusMode);
                        setTalkFocusModeNonce((n) => n + 1);
                        const loungeStarter = buildSceneForTalkAction(
                          'lounge-chat',
                          activeCatPersona,
                          equippedOutfits
                        );
                        setStageScene(loungeStarter.scene);
                        setReplayNonce((n) => n + 1);
                      } else if (activeTab === 'multiplayer') {
                        setMeowhubLaunchIntent({
                          mode: doorSpec.id as 'quick-join' | 'clubs' | 'host',
                          nonce: Date.now(),
                        });
                      }
                      setModeHubStage('submode');
                    },
                  }))}
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  professorAccessories={progress.professorAccessories}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  touchJoystickEnabled={progress.sleuthpawyTouchJoystick}
                  onSpeak={(txt) => handleSpeak(txt)}
                  onExit={exitGameHostFullscreen}
                />
              </Suspense>
            ) : activeTab === 'talk' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <PurrchatExperience
                  progress={progress}
                  currentScene={stageScene}
                  initialFocusMode={talkFocusMode}
                  focusModeNonce={talkFocusModeNonce}
                  reactionNonce={reactionNonce}
                  reactionType={
                    reactionType === 'oops' || reactionType === 'pet' ? reactionType : 'happy'
                  }
                  onSyncScene={handleSyncDetectiveScene}
                  onSpeak={handleSpeak}
                  onMeow={handleMeow}
                  onToggleVoice={() =>
                    updateProgress((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
                  }
                  onAwardTalkBonus={handleAwardTalkBonus}
                  onSaveTalkPhrase={handleSaveTalkPhrase}
                  onBackToHub={() => {
                    stopSpeaking();
                    setModeHubStage('hub');
                  }}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            ) : activeTab === 'multiplayer' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MultiplayerView
                  architectEquipped={architectEquipped}
                  progress={progress}
                  guestPlayerId={guestProfile.playerId}
                  guestNickname={guestProfile.nickname}
                  linkedAccount={linkedAccount}
                  launchIntent={meowhubLaunchIntent}
                  immersiveShell
                  onBackToHub={() => {
                    stopSpeaking();
                    setModeHubStage('hub');
                  }}
                  onExitFullscreen={exitGameHostFullscreen}
                  onChangeGuestNickname={handleChangeGuestNickname}
                  onOpenAccountSync={() => setShowAccountSyncModal(true)}
                  onOpenOutfitShop={handleOpenOutfitShop}
                  onAwardMultiplayerReward={handleAwardMultiplayerReward}
                  onSpeak={handleSpeak}
                  onMeow={() => handleMeow('happy')}
                />
              </Suspense>
            ) : activeTab === 'lab' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <TinkerdenyFullscreenShell
                  subMode={labSubMode}
                  onChangeSubMode={setLabSubMode}
                  activeScene={stageScene}
                  track={progress.track}
                  showRussian={progress.showRussian}
                  professorAccessories={progress.professorAccessories}
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  reactionNonce={reactionNonce}
                  reactionType={reactionType}
                  replayNonce={replayNonce}
                  slowMoEnabled={slowMoEnabled}
                  playbackRate={effectivePlaybackRate}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  solvedPuzzleIds={progress.solvedPuzzleIds ?? []}
                  puzzleOverride={puzzleOverride}
                  puzzleTelemetry={puzzleTelemetry}
                  onTelemetrySample={setPuzzleTelemetry}
                  onSelectScene={handlePreviewScene}
                  onReplayScene={handleReplayScene}
                  onToggleProfessor={handleToggleProfessorSync}
                  onToggleSlowMo={handleToggleSlowMo}
                  onChangePlaybackRate={handleChangePlaybackRate}
                  onToggleRussian={handleToggleRussianHints}
                  onSyncPuzzleStage={handleSyncPuzzleStage}
                  onSolvePuzzle={handleSolvePuzzle}
                  onRecordMistake={handleRecordGameMistake}
                  onSpeak={handleSpeak}
                  onCatTap={handleCatTap}
                  onStartLesson={handleStartLesson}
                  onBackToOverview={exitGameHostFullscreen}
                  onBackToGames={() => handleTabSelect('games')}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            ) : activeTab === 'alphabet' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MeowbloxyFullscreenShell
                  progress={progress}
                  subMode={alphabetSubMode}
                  onChangeSubMode={(nextMode) => {
                    setAlphabetSubMode(nextMode);
                    setAlphabetSubModeNonce((n) => n + 1);
                  }}
                  activeScene={stageScene}
                  professorAccessories={progress.professorAccessories}
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  reactionNonce={reactionNonce}
                  reactionType={reactionType}
                  replayNonce={replayNonce}
                  slowMoEnabled={slowMoEnabled}
                  playbackRate={effectivePlaybackRate}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  onSyncScene={handleSyncDetectiveScene}
                  onReplayStage={handleReplayScene}
                  onToggleSlowMo={handleToggleSlowMo}
                  onChangePlaybackRate={handleChangePlaybackRate}
                  onMeow={() => handleMeow('happy')}
                  onCatTap={handleCatTap}
                  onRecordAlphabet={handleRecordKidsAlphabet}
                  onRecordMistake={handleRecordGameMistake}
                  onBackToOverview={exitGameHostFullscreen}
                  onBackToGames={() => handleTabSelect('games')}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            ) : activeTab === 'cinema' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MeowscreenyFullscreenShell
                  progress={progress}
                  initialTarget={cinemaTarget}
                  catPersona={activeCatPersona}
                  equippedOutfits={equippedOutfits}
                  onSpeak={handleSpeak}
                  onMeow={handleMeow}
                  onToggleRussian={handleToggleRussianHints}
                  onCompleteEpisode={handleCompleteCinemaEpisode}
                  onOpenLessonById={handleOpenLessonById}
                  onOpenVocabDeck={handleOpenVocabDeck}
                  onRecordMistake={handleRecordGameMistake}
                  onBackToOverview={exitGameHostFullscreen}
                  onBackToGames={() => handleTabSelect('games')}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            ) : activeTab === 'gambit' ? (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MeowclawyFullscreenShell
                  progress={progress}
                  onSpeak={handleSpeak}
                  onMeow={handleMeow}
                  onOpenOutfitShop={handleOpenOutfitShop}
                  onRecordRunFinish={handleRecordGambitRunFinish}
                  onRecordMistake={handleRecordGameMistake}
                  onBackToGames={() => handleTabSelect('games')}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<ViewLoadingFallback labelKey="common.loading3d" />}>
                <MeowthonFullscreenShell
                  progress={progress}
                  onSpeak={handleSpeak}
                  onMeow={handleMeow}
                  onAwardBlockReward={handleRecordMeowthonBlockFinish}
                  onRecordMistake={handleRecordGameMistake}
                  onBackToGames={() => handleTabSelect('games')}
                  onExitFullscreen={exitGameHostFullscreen}
                />
              </Suspense>
            )}
          </div>
        ) : (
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
                  ownerAuraId={ownerVisual?.crypto.auraId}
                  activeToyId={ownerVisual?.toy}
                  equippedDecorIds={ownerVisual?.decor}
                  reactionNonce={reactionNonce}
                  reactionType={reactionType}
                  replayNonce={replayNonce}
                  slowMoActive={slowMoEnabled}
                  playbackRate={effectivePlaybackRate}
                  wordAssembly={activeWordAssembly}
                  onToggleSlowMo={handleToggleSlowMo}
                  onChangePlaybackRate={handleChangePlaybackRate}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  hideSlowMo={progress.track === 'kids' && Boolean(activeLesson)}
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
                  reducedMotion={progress.reducedMotion}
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
              ) : (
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
              )}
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

      {(showSettingsModal || settingsEverOpened) && (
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
            uiTheme={uiTheme}
            onSelectUiTheme={handleSelectUiTheme}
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
            onChangeCatMeowVolume={(catMeowVolume) => {
              setAudioMixVolumes({ catMeow: catMeowVolume });
              updateProgress((p) => ({ ...p, catMeowVolume }));
            }}
            onChangeUiChirpVolume={(uiChirpVolume) => {
              setAudioMixVolumes({ uiChirp: uiChirpVolume });
              updateProgress((p) => ({ ...p, uiChirpVolume }));
            }}
            onChangeSpeechVolume={(speechVolume) => {
              neuralTts.setSpeechVolume(speechVolume);
              updateProgress((p) => ({ ...p, speechVolume }));
            }}
            onOpenAccountSync={() => setShowAccountSyncModal(true)}
            onResetProgress={() => {
              const cleared = clearProgress(linkedAccount ? accountProgressScope(linkedAccount) : undefined);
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

      {(showQuickSession || quickSessionEverOpened) && (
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

      {!isAnyGameFullscreen && (
        <SiteFooter
          variant="app"
          showMascot={
            !activeLesson &&
            !showVocabDeck &&
            activeTab !== 'dashboard' &&
            activeTab !== 'learn' &&
            activeTab !== 'profile' &&
            activeTab !== 'talk' &&
            activeTab !== 'detective'
          }
          reducedMotion={progress.reducedMotion}
          staticSceneMode={progress.staticSceneMode}
          onOpenLegalDoc={setLegalModalTab}
          onOpenTariffs={handleOpenRubTariffs}
          onOpenLanding={handleOpenLanding}
          onNavigate={handleFooterNavigate}
        />
      )}
            </div>
          )}
        </Suspense>

      {(showAccountSyncModal || accountSyncEverOpened) && (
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
              authEpochRef.current += 1;
              const scoped = preserveDeviceAiConfig(updatedProgress ?? targetProgress, latestProgressRef.current);
              const scope = accountProgressScope(account);
              saveProgress(scoped, scope);
              consumeGuestProgress();
              saveGuestProfile({ playerId: generateUniquePlayerId(), nickname: generateRandomGuestNickname() });
              setLinkedAccount(account);
              setAuthToken(token);
              latestProgressRef.current = scoped;
              setProgress(scoped);
              setGuestProfile({ playerId: account.playerId, nickname: sanitizeNickname(account.nickname) });
            }}
            onAccountLoaded={(account, token, loadedProgress, mergedGuestProgress) => {
              authEpochRef.current += 1;
              const scope = accountProgressScope(account);
              const scoped = hasAccountProgress(scope)
                ? preserveDeviceAiConfig(loadedProgress, loadProgress(scope))
                : loadedProgress;
              saveProgress(scoped, scope);
              if (mergedGuestProgress) {
                consumeGuestProgress();
                saveGuestProfile({ playerId: generateUniquePlayerId(), nickname: generateRandomGuestNickname() });
              }
              setLinkedAccount(account);
              setAuthToken(token);
              latestProgressRef.current = scoped;
              setProgress(scoped);
              setGuestProfile({ playerId: account.playerId, nickname: sanitizeNickname(account.nickname) });
            }}
            onSyncNow={syncLinkedAccountNow}
            onSignOut={handleSignOut}
          />
        </Suspense>
      )}

        {(showQuickSetupSheet || setupMounted) && (
          <Suspense fallback={null}>
            <QuickSetupFlow
              isOpen={showQuickSetupSheet}
              initialTrack={progress.track}
              initialLevel={progress.preferredCefrLevel ?? 'A1'}
              initialLearnerFor={progress.learnerFor}
              initialMainLearningGoal={progress.mainLearningGoal}
              draftScope={ownerSessionKey || guestProfile.playerId}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              onConfirm={(track,level,who,goal)=>finishAudienceSetup(false,track,level,who,goal)}
              onSkip={(track,level,who,goal)=>finishAudienceSetup(true,track,level,who,goal)}
              onClose={closeQuickSetup}
              onSelectUiLocale={handleSelectUiLocale}
            />
          </Suspense>
        )}

        {showFirst60sReplay && !kidsExperience && (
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

      {!kidsExperience && progress.voiceEnabled &&
        ttsStatus.state === 'loading' &&
        !dismissedVoiceNotice && (
          <div
            data-testid="tts-loading-tooltip"
            className="fixed bottom-[max(5rem,calc(var(--hud-dock-h,0px)+0.75rem))] md:bottom-[max(1rem,calc(var(--hud-dock-h,0px)+0.75rem))] right-4 z-40 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--stage-control-bg)] shadow-md px-3 py-2 flex items-center gap-2 text-xs text-slate-800 dark:text-[var(--text-primary)]"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="font-medium tabular-nums">
              {translate(activeUiLocale, 'settings.voiceDownloading', {
                progress: ttsStatus.progress,
              })}
            </span>
            <button
              type="button"
              onClick={() => setDismissedVoiceNotice(true)}
              aria-label={translate(activeUiLocale, 'common.close')}
              className="w-5 h-5 rounded-md text-slate-400 dark:text-[var(--text-subtle)] hover:text-slate-700 dark:hover:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      {linkedAccount && !isAnyGameFullscreen && <OwnerQaLauncher access={verifiedOwner ? ownerQaAccess : 'denied'} locale={activeUiLocale} />}
      </WordLookupProvider>
    </I18nProvider>
      </LazyMotion>
    </MotionConfig>
  );
}
