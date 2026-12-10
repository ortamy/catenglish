import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronUp, Loader2, Maximize2, Minimize2, X } from 'lucide-react';
import { neuralTts } from './audio/neuralTtsService';
import {
  playCatChirp,
  playCatMeow,
  speakEnglish,
  stopSpeaking,
  warmupVoiceEngine,
} from './audio/soundEffects';
import type { SpeakOptions } from './audio/ttsVoices';
import { AccountSyncModal } from './components/AccountSyncModal';
import { ArcadeView } from './components/ArcadeView';
import { CatCinemaView } from './components/CatCinemaView';
import { CatGambitView } from './components/CatGambitView';
import { CatLabView } from './components/CatLabView';
import { CatOutfitShopView } from './components/CatOutfitShopView';
import { CatTownView } from './components/CatTownView';
import { DashboardView } from './components/DashboardView';
import { KidsAlphabetView } from './components/KidsAlphabetView';
import { LandingView } from './components/LandingView';
import { CatalogFilter, LearnView } from './components/LearnView';
import {
  LessonCompleteOverlay,
  LessonCompletionSummary,
} from './components/LessonCompleteOverlay';
import { LessonPlayer } from './components/LessonPlayer';
import { MultiplayerView } from './components/MultiplayerView';
import { PhysicsPuzzlesView } from './components/PhysicsPuzzlesView';
import { ProfileView } from './components/ProfileView';
import { ProgressView } from './components/ProgressView';
import { SettingsModal } from './components/SettingsModal';
import { SleuthpawyFullscreenShell } from './components/SleuthpawyFullscreenShell';
import { SleuthpawyIntroView } from './components/SleuthpawyIntroView';
import { AppTab, TopNav } from './components/TopNav';
import { TalkWithCatView } from './components/TalkWithCatView';
import { VocabDeckView } from './components/VocabDeckView';
import { WordDetectiveView } from './components/WordDetectiveView';
import { WordLookupProvider } from './context/WordLookupContext';
import {
  BADGE_DEFINITIONS,
  CURRICULUM_LESSONS,
  CURRICULUM_ROADMAP,
} from './data/curriculum';
import { VOCAB_DECK_CATALOG } from './data/vocabDeck';
import { BadgeActionTarget } from './engine/badgesEngine';
import { GrandWorldDistrictId } from './engine/catTownWorld';
import {
  awardCoinsInProgress,
  CatOutfitSetId,
  purchaseOutfitInProgress,
  purchaseOutfitSetInProgress,
  resolveEffectiveEquippedOutfits,
  selectCatPersonaInProgress,
} from './engine/catOutfitShopEngine';
import {
  toggleEquipCryptoItemInProgress,
  unlockCryptoItemInProgress,
} from './engine/cryptoStoreEngine';
import {
  generateRandomGuestNickname,
  generateUniquePlayerId,
  sanitizeNickname,
} from './engine/multiplayerEngine';
import {
  awardTalkStudioXpAndCoinsInProgress,
  calculateLessonCompletionBonus,
  completeCinemaEpisodeInProgress,
  completeLessonInProgress,
  getTodayIso,
  recordCatGambitRunInProgress,
  recordKidsAlphabetProgressInProgress,
  recordSpatialQuizAnswerInProgress,
  recordTownChallengeInProgress,
  recordTownLandmarkVisitInProgress,
  resolveReviewItemInProgress,
  solveDetectiveCaseInProgress,
  solvePhysicsPuzzleInProgress,
} from './engine/progressEngine';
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
import { WorldBridgeTarget } from './engine/worldBridgeEngine';
import { WordLookupEntry } from './engine/wordLookupEngine';
import {
  clearProgress,
  hasVisitedLanding,
  loadProgress,
  markLandingVisited,
  saveProgress,
} from './engine/storage';
import {
  SlowMoPhysicsTelemetry,
  SlowMoPlaybackRate,
  SlowMoSpeedPreset,
} from './engine/slowMoPhysicsEngine';
import {
  CatStage,
  StagePhysicsOverride,
  StageThinkingBubbleConfig,
  StageWordAssemblyConfig,
} from './three/CatStage';
import {
  AgeTrack,
  AiProviderConfig,
  CatOutfitId,
  CatPersonaId,
  CefrLevel,
  ExerciseItem,
  Lesson,
  SceneSpec,
  TalkDifficultyPreference,
  UserProgress,
  VocabSrsRating,
} from './types/learning';
import { CryptoItemId } from './types/cryptoStore';
import { LinkedAccountSummary } from './types/multiplayer';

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

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const hasDeepLink = [
        'multiplayer',
        'gambit',
        'autostart',
        'alphabet',
        'arcade',
        'puzzles',
        'town',
        'talk',
        'cinema',
        'home',
      ].some((key) => params.get(key) === '1') || Boolean(params.get('room'));
      if (hasDeepLink) return false;
      if (params.get('landing') === '1') return true;
    }
    return !hasVisitedLanding();
  });
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [showVocabDeck, setShowVocabDeck] = useState(false);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [lessonSessionKey, setLessonSessionKey] = useState(0);
  const [requestedLearnFilter, setRequestedLearnFilter] = useState<{
    filter: CatalogFilter;
    nonce: number;
  } | null>(null);
  const [completionSummary, setCompletionSummary] =
    useState<LessonCompletionSummary | null>(null);

  const [stageScene, setStageScene] = useState<SceneSpec>(DEFAULT_HOME_SCENE);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<'happy' | 'oops' | 'pet'>('happy');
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
  // Optional linked account & in-memory Bearer session token (never stored in localStorage)
  const [linkedAccount, setLinkedAccount] = useState<LinkedAccountSummary | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [showAccountSyncModal, setShowAccountSyncModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [mobileStageMode, setMobileStageMode] = useState<'compact' | 'expanded' | 'collapsed'>(
    'compact'
  );
  const [detectiveViewMode, setDetectiveViewMode] = useState<'intro' | 'quick' | 'fullscreen'>(
    'intro'
  );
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
            className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {mobileStageMode === 'expanded' ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                Compact
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                Larger 3D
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
          className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          {mobileStageMode === 'collapsed' ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Show 3D Stage
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Hide 3D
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

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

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

  const syncLinkedAccountNow = useCallback(async () => {
    if (!authToken || !linkedAccount) return false;
    try {
      const res = await fetch('/api/account/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          progress,
          nickname: guestProfile.nickname,
        }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { account?: LinkedAccountSummary };
      if (data.account) {
        setLinkedAccount(data.account);
      }
      return true;
    } catch {
      return false;
    }
  }, [authToken, linkedAccount, progress, guestProfile.nickname]);

  useEffect(() => {
    if (!authToken || !linkedAccount) return;
    const timer = window.setTimeout(() => {
      syncLinkedAccountNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [authToken, linkedAccount, progress, guestProfile.nickname, syncLinkedAccountNow]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('multiplayer') === '1') {
      setActiveTab('multiplayer');
    } else if (params.get('gambit') === '1') {
      setActiveTab('gambit');
    } else if (params.get('autostart') === '1') {
      const first = CURRICULUM_LESSONS[0];
      setActiveLesson(first);
      setStageScene(first.defaultScene);
    } else if (params.get('alphabet') === '1') {
      setActiveTab('alphabet');
    } else if (params.get('arcade') === '1') {
      setActiveTab('lab');
      setLabSubMode('arcade');
    } else if (params.get('puzzles') === '1') {
      setActiveTab('lab');
      setLabSubMode('puzzles');
    } else if (params.get('town') === '1' || Boolean(params.get('room'))) {
      setActiveTab('town');
    } else if (params.get('talk') === '1') {
      setActiveTab('talk');
      setStageScene(
        buildSceneForTalkAction(
          'lounge-chat',
          progress.activeCatPersona ?? 'classic',
          resolveEffectiveEquippedOutfits(progress)
        ).scene
      );
    } else if (params.get('cinema') === '1') {
      setActiveTab('cinema');
    }
  }, []);

  const handlePreviewScene = useCallback((scene: SceneSpec) => {
    setStageScene(scene);
    setReplayNonce((n) => n + 1);
  }, []);

  const handleReplayScene = useCallback(() => {
    setReplayNonce((n) => n + 1);
  }, []);

  const handleCatTap = useCallback(() => {
    playCatMeow(progress.soundEnabled, 'friendly');
    setReactionType('pet');
    setReactionNonce((n) => n + 1);
  }, [progress.soundEnabled]);

  const handleMeow = useCallback(
    (mood: 'friendly' | 'happy' | 'curious' | 'sleepy' = 'friendly') => {
      playCatMeow(progress.soundEnabled, mood);
      playCatChirp(false);
    },
    [progress.soundEnabled]
  );

  const handleSelectPersona = useCallback((persona: CatPersonaId) => {
    setProgress((prev) => selectCatPersonaInProgress(prev, persona));
  }, []);

  const handlePurchaseOrToggleOutfit = useCallback(
    (outfitId: CatOutfitId) => {
      const outcome = purchaseOutfitInProgress(progress, outfitId);
      setProgress(outcome.nextProgress);
      if (outcome.purchased) {
        playCatMeow(progress.soundEnabled, 'happy');
      }
      return { purchased: outcome.purchased, reason: outcome.reason };
    },
    [progress]
  );

  const handlePurchaseOrToggleOutfitSet = useCallback(
    (setId: CatOutfitSetId) => {
      const outcome = purchaseOutfitSetInProgress(progress, setId);
      setProgress(outcome.nextProgress);
      if (outcome.purchased) {
        playCatMeow(progress.soundEnabled, 'happy');
      }
      return {
        purchased: outcome.purchased,
        purchasedCount: outcome.purchasedCount,
        coinsSpent: outcome.coinsSpent,
        reason: outcome.reason,
      };
    },
    [progress]
  );

  const handleToggleProfessorSync = useCallback(() => {
    setProgress((prev) => {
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
  }, []);

  const handleCompleteTownChallenge = useCallback(
    (challengeId: string, coinReward = 15) => {
      const result = recordTownChallengeInProgress(progress, challengeId, coinReward);
      setProgress(result.nextProgress);
      if (!result.alreadyCompleted) {
        playCatMeow(progress.soundEnabled, 'happy');
      }
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
  );

  const handleVisitLandmark = useCallback((landmarkId: string) => {
    setProgress((prev) => recordTownLandmarkVisitInProgress(prev, landmarkId));
  }, []);

  const handleAwardTalkBonus = useCallback(
    (xpReward: number, coinReward = 0) => {
      const result = awardTalkStudioXpAndCoinsInProgress(progress, {
        xpReward,
        coinReward,
      });
      setProgress(result.nextProgress);
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
      };
    },
    [progress]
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
      setProgress((prev) => savePhraseToVocabDeckInProgress(prev, payload).nextProgress);
      playCatMeow(progress.soundEnabled, 'happy');
    },
    [progress.soundEnabled]
  );

  const handleCompleteCinemaEpisode = useCallback(
    (episodeId: string, _showTitle: string) => {
      const result = completeCinemaEpisodeInProgress(progress, {
        episodeId,
        xpReward: 25,
        coinReward: 10,
      });
      setProgress(result.nextProgress);
      if (!result.alreadyCompleted) {
        playCatMeow(progress.soundEnabled, 'happy');
      }
      return {
        awardedXp: result.awardedXp,
        awardedCoins: result.awardedCoins,
        alreadyCompleted: result.alreadyCompleted,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
  );

  const handleRecordGambitRunFinish = useCallback(
    (payload: {
      bankedCoins: number;
      bankedXp: number;
      scoreValue: number;
      won: boolean;
    }) => {
      const result = recordCatGambitRunInProgress(progress, payload);
      setProgress(result.nextProgress);
      if (payload.won) {
        playCatMeow(progress.soundEnabled, 'happy');
      }
      return {
        awardedCoins: result.awardedCoins,
        awardedXp: result.awardedXp,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
  );

  const handleAwardMultiplayerReward = useCallback((xp: number, coins: number) => {
    setProgress((prev) => {
      const withCoins = coins > 0 ? awardCoinsInProgress(prev, coins) : prev;
      if (xp <= 0) return withCoins;
      return {
        ...withCoins,
        xp: withCoins.xp + xp,
        todayXp: withCoins.todayXp + xp,
      };
    });
  }, []);

  const handleUnlockCryptoItem = useCallback(
    (itemId: CryptoItemId) => {
      let newlyUnlocked = false;
      setProgress((prev) => {
        const res = unlockCryptoItemInProgress(prev, itemId, true);
        newlyUnlocked = res.newlyUnlocked;
        return res.nextProgress;
      });
      playCatMeow(progress.soundEnabled, 'happy');
      return { newlyUnlocked };
    },
    [progress.soundEnabled]
  );

  const handleToggleEquipCryptoItem = useCallback((itemId: CryptoItemId) => {
    setProgress((prev) => toggleEquipCryptoItemInProgress(prev, itemId));
  }, []);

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

  const handleStartLesson = useCallback((lesson: Lesson) => {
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
      const found = CURRICULUM_LESSONS.find((l) => l.id === lessonId);
      if (found) {
        handleStartLesson(found);
      } else {
        setActiveLesson(null);
        setShowVocabDeck(false);
        setActiveTab('learn');
      }
    },
    [handleStartLesson]
  );

  const handleQuickPractice = useCallback(() => {
    const due = CURRICULUM_LESSONS.find((l) => progress.lessonRecords[l.id]?.needsReview);
    const next =
      due ??
      CURRICULUM_LESSONS.find((l) => !progress.lessonRecords[l.id]) ??
      CURRICULUM_LESSONS[0];
    handleStartLesson(next);
  }, [progress.lessonRecords, handleStartLesson]);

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

      const {
        nextProgress,
        awardedXp,
        alreadyAwarded,
        awardedCoins,
        dailyGoalCoinsAwarded,
      } = completeLessonInProgress(progress, {
        lesson: activeLesson,
        earnedXp: result.earnedXp,
        firstAttemptCorrectCount: result.firstAttemptCorrectCount,
        totalCount: result.totalCount,
        missedExercises: result.missedExercises,
        resolvedExerciseIds: result.resolvedExerciseIds,
      });

      const prevUnlocked = new Set(progress.unlockedBadgeIds);
      const newlyUnlockedBadges = BADGE_DEFINITIONS.filter(
        (b) => nextProgress.unlockedBadgeIds.includes(b.id) && !prevUnlocked.has(b.id)
      );

      setProgress(nextProgress);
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
    [activeLesson, progress]
  );

  const handleSyncStage = useCallback(
    (state: {
      scene: SceneSpec;
      reactionNonce?: number;
      reactionType?: 'happy' | 'oops' | 'pet';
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

  const handleSelectTrack = useCallback((track: AgeTrack) => {
    setProgress((prev) => ({ ...prev, track }));
  }, []);

  const handleTabSelect = useCallback(
    (tab: AppTab) => {
      stopSpeaking();
      setActiveTab(tab);
      setShowVocabDeck(false);
      if (tab !== 'learn') {
        setActiveLesson(null);
        setLessonWordAssembly(undefined);
      }
      if (tab !== 'detective') {
        setDetectiveWordAssembly(undefined);
        setDetectiveViewMode('intro');
      } else {
        setDetectiveViewMode('intro');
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

  const handleOpenArcade = useCallback(() => {
    stopSpeaking();
    setCompletionSummary(null);
    setActiveLesson(null);
    setLessonWordAssembly(undefined);
    setShowVocabDeck(false);
    setActiveTab('lab');
    setLabSubMode('arcade');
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
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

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

  const handleSolveDetectiveCase = useCallback(
    (caseId: string, xpReward = 15) => {
      const result = solveDetectiveCaseInProgress(progress, caseId, xpReward);
      setProgress(result.nextProgress);
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
  );

  const handleRecordKidsAlphabet = useCallback(
    (payload: { letter?: string; wordId?: string; xpReward?: number }) => {
      const result = recordKidsAlphabetProgressInProgress(progress, payload);
      setProgress(result.nextProgress);
      return {
        awardedXp: result.awardedXp,
        alreadyRecorded: result.alreadyRecorded,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
  );

  const handleSolvePuzzle = useCallback(
    (puzzleId: string, xpReward = 20) => {
      const result = solvePhysicsPuzzleInProgress(progress, puzzleId, xpReward);
      setProgress(result.nextProgress);
      return {
        awardedXp: result.awardedXp,
        alreadySolved: result.alreadySolved,
        awardedCoins: result.awardedCoins,
        dailyGoalCoinsAwarded: result.dailyGoalCoinsAwarded,
      };
    },
    [progress]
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
    (scene: SceneSpec, react?: 'happy' | 'oops' | 'pet') => {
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
      const result = rateVocabCardInProgress(progress, cardId, rating, todayIso);
      setProgress(result.nextProgress);
      return {
        awardedXp: result.awardedXp,
        nextDueLabel: formatSrsIntervalLabel(
          result.nextSrs.intervalDays,
          result.nextSrs.dueDateIso,
          todayIso
        ),
      };
    },
    [progress]
  );

  const handleToggleSaveVocabCard = useCallback((cardId: string) => {
    setProgress((prev) => toggleSaveVocabCardInProgress(prev, cardId));
  }, []);

  const handleSeedStarterDeck = useCallback(() => {
    setProgress((prev) => seedStarterVocabDeckInProgress(prev));
  }, []);

  const handleRecordSpatialQuizResult = useCallback((isCorrect: boolean) => {
    setProgress((prev) => recordSpatialQuizAnswerInProgress(prev, isCorrect).nextProgress);
  }, []);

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
    (entry: WordLookupEntry) => isLookupWordSavedInFlashcards(progress, entry),
    [progress]
  );

  const handleToggleSaveLookupWord = useCallback(
    (
      entry: WordLookupEntry,
      sentenceEn?: string,
      sourceContext?: VocabCaptureSourceContext
    ) => {
      setProgress((prev) =>
        toggleSaveLookupWordInProgress(
          prev,
          entry,
          sentenceEn,
          getTodayIso(),
          VOCAB_DECK_CATALOG,
          sourceContext
        ).nextProgress
      );
    },
    []
  );

  return (
    <WordLookupProvider
      track={progress.track}
      isWordSaved={isLookupWordSaved}
      onToggleSaveWord={handleToggleSaveLookupWord}
      onSpeak={handleSpeak}
      onMeow={() => handleMeow('curious')}
    >
      {showLanding ? (
        <LandingView
          progress={progress}
          onOpenHome={handleEnterFromLanding}
          onMeow={handleMeow}
          onSpeak={handleSpeak}
        />
      ) : (
      <div
        className="min-h-screen bg-[#f8faf9] text-slate-900 flex flex-col"
        data-active-tab={showVocabDeck ? 'vocab' : activeTab}
        data-track={progress.track}
      >
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleTabSelect}
        xp={progress.xp}
        coins={progress.coins ?? 60}
        streakDays={progress.streakDays}
        onQuickPractice={handleQuickPractice}
        onOpenOutfitShop={handleOpenOutfitShop}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenStreakDetails={() => handleTabSelect('progress')}
        onOpenXpRank={() => handleTabSelect('progress')}
        onOpenLanding={handleOpenLanding}
        settingsOpen={showSettingsModal}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-24 md:py-6">
        {!activeLesson && !showVocabDeck && activeTab === 'dashboard' ? (
          <DashboardView
            progress={progress}
            onStartLesson={handleStartLesson}
            onOpenLessonsAtLevel={handleOpenLessonsAtLevel}
            onSelectTab={handleTabSelect}
            onOpenVocabDeck={handleOpenVocabDeck}
            onOpenArcade={handleOpenArcade}
            onOpenPuzzles={handleOpenPuzzles}
            onOpenAlphabet={() => handleTabSelect('alphabet')}
            onOpenTown={() => handleTabSelect('town')}
            onOpenOutfitShop={handleOpenOutfitShop}
            onSetDailyGoal={(dailyGoalXp) =>
              setProgress((p) => ({ ...p, dailyGoalXp }))
            }
            onResolveReviewItem={(reviewId) =>
              setProgress((p) => resolveReviewItemInProgress(p, reviewId))
            }
            onSpeak={handleSpeak}
            onCatTap={handleCatTap}
            onRecordSpatialQuizResult={handleRecordSpatialQuizResult}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'progress' ? (
          <ProgressView
            progress={progress}
            onPracticeLesson={handleStartLesson}
            onResolveReviewItem={(reviewId) =>
              setProgress((p) => resolveReviewItemInProgress(p, reviewId))
            }
            onOpenVocabDeck={handleOpenVocabDeck}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'profile' ? (
          <ProfileView
            progress={progress}
            guestNickname={guestProfile.nickname}
            onChangeGuestNickname={handleChangeGuestNickname}
            onUpdateProfileTitle={(profileTitle) =>
              setProgress((p) => ({ ...p, profileTitle }))
            }
            onUpdateProfileBio={(profileBio) =>
              setProgress((p) => ({ ...p, profileBio }))
            }
            onStartLesson={handleStartLesson}
            onOpenLessonsAtLevel={handleOpenLessonsAtLevel}
            onResolveReviewItem={(reviewId) =>
              setProgress((p) => resolveReviewItemInProgress(p, reviewId))
            }
            onSelectTab={handleTabSelect}
            onBadgeAction={handleBadgeAction}
            onOpenOutfitShop={handleOpenOutfitShop}
            onCatTap={handleCatTap}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'town' ? (
          <CatTownView
            progress={progress}
            guestNickname={guestProfile.nickname}
            initialTarget={townTarget}
            onSpeak={handleSpeak}
            onMeow={handleMeow}
            onOpenOutfitShop={handleOpenOutfitShop}
            onCompleteTownChallenge={handleCompleteTownChallenge}
            onVisitLandmark={handleVisitLandmark}
            onAwardBonusProgress={handleAwardMultiplayerReward}
            onSpendCoins={(amount: number) => {
              if (amount <= 0) return true;
              const available = progress.coins ?? 60;
              if (available < amount) return false;
              setProgress((prev) => {
                const c = prev.coins ?? 60;
                if (c < amount) return prev;
                return { ...prev, coins: c - amount };
              });
              return true;
            }}
            onStartLessonById={handleOpenLessonById}
            onOpenVocabDeck={handleOpenVocabDeck}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'shop' ? (
          <CatOutfitShopView
            progress={progress}
            linkedAccount={linkedAccount}
            onSelectPersona={handleSelectPersona}
            onPurchaseOrToggleOutfit={handlePurchaseOrToggleOutfit}
            onPurchaseOrToggleOutfitSet={handlePurchaseOrToggleOutfitSet}
            onUnlockCryptoItem={handleUnlockCryptoItem}
            onToggleEquipCryptoItem={handleToggleEquipCryptoItem}
            onMeow={() => handleMeow('happy')}
            onBack={() => handleTabSelect('dashboard')}
            onOpenAccountSync={() => setShowAccountSyncModal(true)}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'cinema' ? (
          <CatCinemaView
            progress={progress}
            initialTarget={cinemaTarget}
            onSpeak={handleSpeak}
            onMeow={handleMeow}
            onToggleRussian={() =>
              setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
            }
            onCompleteEpisode={handleCompleteCinemaEpisode}
            onOpenLessonById={handleOpenLessonById}
            onOpenVocabDeck={handleOpenVocabDeck}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'gambit' ? (
          <CatGambitView
            progress={progress}
            onSpeak={handleSpeak}
            onMeow={handleMeow}
            onOpenOutfitShop={handleOpenOutfitShop}
            onRecordRunFinish={handleRecordGambitRunFinish}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'detective' && detectiveViewMode === 'intro' ? (
          <SleuthpawyIntroView
            progress={progress}
            onPlayFullscreen={() => setDetectiveViewMode('fullscreen')}
            onOpenQuickView={() => setDetectiveViewMode('quick')}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'detective' && detectiveViewMode === 'fullscreen' ? (
          <SleuthpawyFullscreenShell
            progress={progress}
            initialCaseId={detectiveTarget}
            onSyncScene={handleSyncDetectiveScene}
            onSyncWordAssembly={setDetectiveWordAssembly}
            onSpeak={handleSpeak}
            onSolveCase={handleSolveDetectiveCase}
            onSwitchToQuickView={() => setDetectiveViewMode('quick')}
            onExit={() => setDetectiveViewMode('intro')}
            onPracticeLesson={handleOpenLessonById}
            stageNode={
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
                reducedMotion={progress.reducedMotion}
                staticSceneMode={progress.staticSceneMode}
                isFullscreen={true}
                onToggleFullscreen={() => setDetectiveViewMode('quick')}
                fullscreenTestId="detective-fullscreen-btn"
                onReplay={handleReplayScene}
                onCatTap={handleCatTap}
                className="h-full rounded-none border-0"
              />
            }
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'multiplayer' ? (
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
        ) : !activeLesson && !showVocabDeck && activeTab === 'learn' ? (
          <LearnView
            lessons={CURRICULUM_LESSONS}
            roadmap={CURRICULUM_ROADMAP}
            progress={progress}
            requestedFilter={requestedLearnFilter}
            onStartLesson={handleStartLesson}
            onOpenDetective={() => handleTabSelect('detective')}
            onOpenVocabDeck={handleOpenVocabDeck}
            onOpenWorldBridge={handleOpenWorldBridge}
          />
        ) : !activeLesson && !showVocabDeck && activeTab === 'lab' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 py-3">
              <div>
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
                className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-xl border border-slate-200 w-full sm:w-auto shrink-0"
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
                      onToggleRussian={() =>
                        setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
                      }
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
                    setProgress((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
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
                  onToggleRussian={() =>
                    setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
                  }
                  onSyncStage={handleSyncStage}
                  onSyncWordAssembly={setLessonWordAssembly}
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
                  onBackToLessons={() => {
                    setShowVocabDeck(false);
                    setStageScene(DEFAULT_HOME_SCENE);
                  }}
                  onSyncScene={handleSyncDetectiveScene}
                  onSpeak={handleSpeak}
                  onToggleRussian={() =>
                    setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
                  }
                  onRateCard={handleRateVocabCard}
                  onToggleSaveCard={handleToggleSaveVocabCard}
                  onSeedStarterDeck={handleSeedStarterDeck}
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
                  onToggleRussian={() =>
                    setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
                  }
                  onSolveCase={handleSolveDetectiveCase}
                  onPlayFullscreen={() => setDetectiveViewMode('fullscreen')}
                  onBackToIntro={() => setDetectiveViewMode('intro')}
                  onPracticeLesson={handleOpenLessonById}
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
        />
      )}

      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        progress={progress}
        linkedAccount={linkedAccount}
        onSelectTrack={handleSelectTrack}
        onToggleRussian={() =>
          setProgress((p) => ({ ...p, showRussian: !p.showRussian }))
        }
        onSetDailyGoal={(dailyGoalXp) =>
          setProgress((p) => ({ ...p, dailyGoalXp }))
        }
        onToggleSound={() =>
          setProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
        }
        onToggleVoice={() =>
          setProgress((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
        }
        onToggleReducedMotion={() =>
          setProgress((p) => ({ ...p, reducedMotion: !p.reducedMotion }))
        }
        onToggleStaticSceneMode={() =>
          setProgress((p) => ({ ...p, staticSceneMode: !p.staticSceneMode }))
        }
        onToggleProfessor={handleToggleProfessorSync}
        onSelectPersona={handleSelectPersona}
        onOpenOutfitShop={handleOpenOutfitShop}
        onUpdateAiConfig={(aiProviderConfig: AiProviderConfig) =>
          setProgress((p) => ({ ...p, aiProviderConfig }))
        }
        onSelectTalkDifficulty={(talkDifficultyPreference: TalkDifficultyPreference) =>
          setProgress((p) => ({ ...p, talkDifficultyPreference }))
        }
        onOpenAccountSync={() => setShowAccountSyncModal(true)}
        onResetProgress={() => {
          setProgress(clearProgress());
          setStageScene(DEFAULT_HOME_SCENE);
        }}
        onOpenProfile={() => {
          setShowSettingsModal(false);
          handleTabSelect('profile');
        }}
      />

      <AccountSyncModal
        isOpen={showAccountSyncModal}
        onClose={() => setShowAccountSyncModal(false)}
        playerId={guestProfile.playerId}
        nickname={guestProfile.nickname}
        progress={progress}
        linkedAccount={linkedAccount}
        authToken={authToken}
        onAccountLinked={(account, token) => {
          setLinkedAccount(account);
          setAuthToken(token);
        }}
        onAccountLoaded={(account, token, loadedProgress) => {
          setLinkedAccount(account);
          setAuthToken(token);
          saveProgress(loadedProgress);
          setProgress(loadProgress());
          setGuestProfile({
            playerId: account.playerId,
            nickname: sanitizeNickname(account.nickname),
          });
        }}
        onSyncNow={syncLinkedAccountNow}
        onSignOut={() => {
          if (authToken) {
            fetch('/api/account/logout', {
              method: 'POST',
              headers: { Authorization: `Bearer ${authToken}` },
            }).catch(() => {});
          }
          setLinkedAccount(null);
          setAuthToken(null);
        }}
      />
      <footer className="hidden md:block border-t border-slate-200/80 bg-white/70 mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between text-xs text-slate-500">
          <span>Catenglish · 3D English Playground</span>
          <button
            type="button"
            data-testid="app-footer-landing-btn"
            onClick={handleOpenLanding}
            className="font-semibold text-slate-600 hover:text-emerald-700 transition-colors"
          >
            Landing Showcase
          </button>
        </div>
      </footer>
      </div>
      )}

      {progress.voiceEnabled &&
        ttsStatus.state === 'loading' &&
        !dismissedVoiceNotice && (
          <div
            data-testid="tts-loading-tooltip"
            className="fixed bottom-20 md:bottom-4 right-4 z-40 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-sm shadow-lg px-3 py-2 flex items-center gap-2 text-xs text-slate-700"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700 shrink-0" />
            <span className="font-medium tabular-nums">
              Preparing neural voice ({ttsStatus.progress}%)
            </span>
            <button
              type="button"
              onClick={() => setDismissedVoiceNotice(true)}
              aria-label="Hide voice preparation notice"
              className="w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 inline-flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
    </WordLookupProvider>
  );
}
