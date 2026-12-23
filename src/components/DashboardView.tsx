import { NumberTicker } from './NumberTicker';
import React, { useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  BookOpenText,
  Box,
  Check,
  ChevronDown,
  Clapperboard,
  Clock,
  Cloud,
  Coins,
  Compass,
  Flame,
  Gamepad2,
  Layers,
  LogIn,
  MessageCircle,
  Play,
  RotateCw,
  Search,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type { SeasonId } from '../engine/seasonalThemeEngine';
import { BADGE_DEFINITIONS } from '../data/badges';
import {
  DASHBOARD_LESSON_STUBS,
  TOTAL_CURRICULUM_LESSONS_COUNT,
  TOTAL_CURRICULUM_ROADMAP_COUNT,
} from '../data/curriculumIndex';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  computeDailyGoalState,
  computeProficiencyRecommendations,
  DASHBOARD_QUICK_CHECKS,
  getDailyGrammarNugget,
  getInitialQuickCheckIndex,
  getRecommendedNextAction,
} from '../engine/dashboardEngine';
import { ALL_TOWN_HOTSPOTS, countSolvedTownHotspots } from '../engine/catTownWorld';
import { getGameModeSpec } from '../engine/gamesCatalog';
import { getCategoryGroupLabel } from '../engine/learnFilter';
import {
  computeLevelFromXp,
  computeOverallAccuracy,
  getTodayIso,
  hasCompletedFirstLearningAction,
} from '../engine/progressEngine';
import { computeGrammarRadarProfile } from '../engine/radarMetrics';
import { countDueStumbleItems } from '../engine/retentionEngine';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import {
  CAT_PERSONA_CATALOG,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import { InteractiveText } from './InteractiveText';
import {
  evaluateSpatialQuizAnswer,
  getShuffledSpatialOptions,
  pickNextSpatialQuizQuestion,
  SpatialQuizQuestion,
} from '../engine/spatialQuizEngine';
import { CatStage } from '../three/CatStage';
import {
  CatOutfitId,
  CefrLevel,
  Lesson,
  UserProgress,
} from '../types/learning';
import type { LinkedAccountSummary } from '../types/multiplayer';
import { CatMoodDiaryWidget } from './CatMoodDiaryWidget';
import { GiftIcon3D } from './GiftIcon3D';
import { QUIET_VIEW_PRESET } from '../engine/quietMotion';
import { AppTab } from './TopNav';
import { useI18n } from '../context/I18nContext';

interface DashboardViewProps {
  progress: UserProgress;
  activeSeason?: SeasonId | null;
  playerId?: string;
  authToken?: string | null;
  linkedAccount?: LinkedAccountSummary | null;
  onStartLesson: (lesson: Lesson) => void;
  onOpenLessonsAtLevel: (level: CefrLevel | 'all' | 'roadmap') => void;
  onSelectTab: (tab: AppTab) => void;
  onOpenVocabDeck: () => void;
  onOpenDictionary?: (query?: string) => void;
  onOpenArcade?: () => void;
  onOpenPuzzles?: () => void;
  onOpenAlphabet?: () => void;
  onOpenTown?: () => void;
  onOpenOutfitShop?: () => void;
  onOpenQuickSession?: () => void;
  onReplayFirst60s?: () => void;
  onSetDailyGoal: (xp: number) => void;
  onReopenOnboarding?: () => void;
  onResolveReviewItem?: (reviewId: string) => void;
  onSpeak: (text: string) => void;
  onCatTap?: () => void;
  onRecordSpatialQuizResult?: (isCorrect: boolean) => void;
  onClaimSocialCrateSuccess?: (payload: {
    postUrl: string;
    followedOfficialHandle: boolean;
    mysteryOutfitId?: CatOutfitId | null;
    rarity?: 'common' | 'rare' | 'epic' | 'legendary' | null;
    bonusCoins?: number;
  }) => {
    claimed: boolean;
    error?: string;
    coinsAwarded: number;
  };
  onApplyReferralCode?: (
    code: string
  ) => Promise<{ ok: boolean; message: string }>;
  onOpenAccountSync?: (
    prefillReferralCode?: string,
    initialMode?: 'link' | 'login'
  ) => void;
}

const DAILY_GOAL_PRESETS = [30, 60, 100];

const LESSON_CATEGORY_LABELS: Record<Lesson['category'], string> = {
  'sentence-structure': 'Sentence Structure',
  'pronouns-verbs': 'Pronouns & Be Verbs',
  prepositions: 'Prepositions',
  'verbs-perspective': 'Verbs & Perspective',
  perception: 'Perception Verbs',
  grammar: 'Grammar & Modals',
  'phrasal-verbs': 'Phrasal Verbs',
  vocabulary: 'Word Parts & Lexicon',
  fluency: 'Fluency & Register',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  progress,
  activeSeason: _activeSeason = null,
  playerId = 'guest',
  authToken,
  linkedAccount,
  onStartLesson,
  onOpenLessonsAtLevel,
  onSelectTab,
  onOpenVocabDeck,
  onOpenDictionary,
  onOpenArcade,
  onOpenPuzzles,
  onOpenAlphabet,
  onOpenTown,
  onOpenOutfitShop,
  onOpenQuickSession,
  onReplayFirst60s,
  onSetDailyGoal,
  onReopenOnboarding,
  onSpeak,
  onCatTap,
  onRecordSpatialQuizResult,
  onClaimSocialCrateSuccess,
  onApplyReferralCode,
  onOpenAccountSync,
}) => {
  const { scaffolding, t } = useI18n();
  const todayIso = getTodayIso();
  const [diaryOpenMobile, setDiaryOpenMobile] = useState(false);
  const [earnCardHovered, setEarnCardHovered] = useState(false);
  const [earnCardTimeRemaining, setEarnCardTimeRemaining] = useState<number>(12000);
  const [earnCardPaused, setEarnCardPaused] = useState<boolean>(false);
  const [earnCardDismissed, setEarnCardDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('catenglish_earn_card_dismissed_v1') === '1';
    } catch {
      return false;
    }
  });
  const handleDismissEarnCard = () => {
    setEarnCardDismissed(true);
    try {
      window.localStorage.setItem('catenglish_earn_card_dismissed_v1', '1');
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (earnCardDismissed || progress.reducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (!earnCardPaused && !isHidden) {
        setEarnCardTimeRemaining((prev) => {
          const next = prev - dt;
          if (next <= 0) {
            handleDismissEarnCard();
            return 0;
          }
          return next;
        });
      } else {
        lastTime = performance.now();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [earnCardDismissed, earnCardPaused, progress.reducedMotion]);
  // One-screen dashboard: secondary blocks live behind the "More" accordion (closed by default).
  const [showMoreDashboard, setShowMoreDashboard] = useState(false);
  const [authPromptDismissed, setAuthPromptDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('catenglish_auth_prompt_dismissed_v1') === '1';
    } catch {
      return false;
    }
  });
  const handleDismissAuthPrompt = () => {
    setAuthPromptDismissed(true);
    try {
      window.localStorage.setItem('catenglish_auth_prompt_dismissed_v1', '1');
    } catch {
      // ignore storage errors
    }
  };
  const [practiceTab, setPracticeTab] = useState<'spatial' | 'quick-check' | 'nugget'>('spatial');
  const [quickCheckIdx, setQuickCheckIdx] = useState<number>(() =>
    getInitialQuickCheckIndex(todayIso)
  );
  const [selectedQuickOption, setSelectedQuickOption] = useState<string | null>(null);
  const [quickQuizScore, setQuickQuizScore] = useState<{ answered: number; correct: number }>({
    answered: 0,
    correct: 0,
  });
  const [nuggetOffset, setNuggetOffset] = useState<number>(0);

  useEffect(() => {
    const handleFocusSpatial = () => {
      setShowMoreDashboard(true);
      setPracticeTab('spatial');
    };
    window.addEventListener('catenglish:focus-spatial-quiz', handleFocusSpatial);
    return () => window.removeEventListener('catenglish:focus-spatial-quiz', handleFocusSpatial);
  }, []);

  // Spatial Quiz Mode state (deck-cycled so every 3D scene appears before repeating)
  const [spatialQuestion, setSpatialQuestion] = useState<SpatialQuizQuestion>(() =>
    pickNextSpatialQuizQuestion(null)
  );
  const [seenSpatialIds, setSeenSpatialIds] = useState<string[]>(() => [spatialQuestion.id]);
  const [spatialRound, setSpatialRound] = useState<number>(1);
  const [selectedSpatialOption, setSelectedSpatialOption] = useState<string | null>(null);
  const [showSpatialHint, setShowSpatialHint] = useState<boolean>(false);
  const [spatialReplayNonce, setSpatialReplayNonce] = useState<number>(1);
  const [spatialReactionNonce, setSpatialReactionNonce] = useState<number>(0);
  const [spatialReactionType, setSpatialReactionType] = useState<'happy' | 'oops' | 'pet'>('happy');
  const [spatialScore, setSpatialScore] = useState<{
    answered: number;
    correct: number;
    streak: number;
  }>({
    answered: 0,
    correct: 0,
    streak: 0,
  });

  const levelInfo = useMemo(() => computeLevelFromXp(progress.xp), [progress.xp]);
  const accuracy = useMemo(() => computeOverallAccuracy(progress), [progress]);
  const vocabStats = useMemo(
    () => extractVocabularyDeck(progress, VOCAB_CARD_SUMMARY_ENTRIES, todayIso).stats,
    [progress, todayIso]
  );
  const recommended = useMemo(
    () => getRecommendedNextAction(progress, DASHBOARD_LESSON_STUBS),
    [progress]
  );
  const dailyGoal = useMemo(
    () => computeDailyGoalState(progress, vocabStats, todayIso),
    [progress, vocabStats, todayIso]
  );
  const radarAxes = useMemo(
    () => computeGrammarRadarProfile(progress, DASHBOARD_LESSON_STUBS),
    [progress]
  );
  const proficiencyRecs = useMemo(
    () =>
      computeProficiencyRecommendations(
        progress,
        DASHBOARD_LESSON_STUBS,
        radarAxes,
        3
      ),
    [progress, radarAxes]
  );

  const completedLessonsCount = Object.keys(progress.lessonRecords).length;
  const currentQuickCheck = DASHBOARD_QUICK_CHECKS[quickCheckIdx];
  const quickCheckLesson = DASHBOARD_LESSON_STUBS.find(
    (l) => l.id === currentQuickCheck.lessonId
  );
  const dailyNuggetState = useMemo(
    () =>
      getDailyGrammarNugget(
        proficiencyRecs.activeCefrLevel,
        todayIso,
        nuggetOffset
      ),
    [proficiencyRecs.activeCefrLevel, todayIso, nuggetOffset]
  );
  const dailyNugget = dailyNuggetState.nugget;
  const nuggetLesson = DASHBOARD_LESSON_STUBS.find(
    (l) => l.id === dailyNugget.lessonId
  );
  const formattedTodayLabel = useMemo(() => {
    const dt = new Date(`${todayIso}T00:00:00Z`);
    return Number.isNaN(dt.getTime())
      ? todayIso
      : dt.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });
  }, [todayIso]);

  // SVG Ring math (radius 44, circumference ~276.46)
  const ringRadius = 44;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (dailyGoal.percent / 100) * ringCircumference;

  const spatialOptions = useMemo(
    () => getShuffledSpatialOptions(spatialQuestion, `${todayIso}-${spatialRound}`),
    [spatialQuestion, todayIso, spatialRound]
  );
  const spatialRelatedLesson = useMemo(
    () => DASHBOARD_LESSON_STUBS.find((l) => l.id === spatialQuestion.relatedLessonId),
    [spatialQuestion.relatedLessonId]
  );

  const handleAnswerSpatialQuiz = (option: string) => {
    if (selectedSpatialOption !== null) return;
    const result = evaluateSpatialQuizAnswer(spatialQuestion, option);
    setSelectedSpatialOption(option);
    setSpatialScore((prev) => ({
      answered: prev.answered + 1,
      correct: prev.correct + (result.isCorrect ? 1 : 0),
      streak: result.isCorrect ? prev.streak + 1 : 0,
    }));
    onRecordSpatialQuizResult?.(result.isCorrect);
    setSpatialReactionType(result.isCorrect ? 'happy' : 'oops');
    setSpatialReactionNonce((n) => n + 1);
  };

  const handleNextSpatialScene = () => {
    setSelectedSpatialOption(null);
    setShowSpatialHint(false);
    const nextQ = pickNextSpatialQuizQuestion(
      spatialQuestion.id,
      Math.random,
      seenSpatialIds
    );
    setSpatialQuestion(nextQ);
    setSeenSpatialIds((prev) =>
      prev.includes(nextQ.id) ? [spatialQuestion.id, nextQ.id] : [...prev, nextQ.id]
    );
    setSpatialRound((r) => r + 1);
    setSpatialReplayNonce((n) => n + 1);
  };

  const handleAnswerQuickCheck = (option: string) => {
    if (selectedQuickOption !== null) return;
    setSelectedQuickOption(option);
    setQuickQuizScore((prev) => ({
      answered: prev.answered + 1,
      correct: prev.correct + (option === currentQuickCheck.correctAnswer ? 1 : 0),
    }));
  };

  const handleNextQuickCheck = () => {
    setSelectedQuickOption(null);
    setQuickCheckIdx((idx) => (idx + 1) % DASHBOARD_QUICK_CHECKS.length);
  };

  const handleChecklistAction = (
    target: 'start-lesson' | 'vocab-deck' | 'detective' | 'learn'
  ) => {
    if (target === 'start-lesson') {
      onStartLesson(recommended.lesson);
    } else if (target === 'vocab-deck') {
      onOpenVocabDeck();
    } else if (target === 'detective') {
      onSelectTab('detective');
    } else {
      onOpenLessonsAtLevel('all');
    }
  };

  const xpToNextRank = Math.max(0, levelInfo.nextLevelXp - progress.xp);
  const activePersonaInfo =
    CAT_PERSONA_CATALOG.find((p) => p.id === (progress.activeCatPersona ?? 'classic')) ??
    CAT_PERSONA_CATALOG[0];
  const activeOutfitCount = resolveEffectiveEquippedOutfits(progress).length;
  const coinBalance = progress.coins ?? 60;
  const hasFirstAction = hasCompletedFirstLearningAction(progress);
  const dueStumbleCount = useMemo(() => countDueStumbleItems(progress), [progress]);
  const solvedTownHotspots = countSolvedTownHotspots(progress.townCompletedChallengeIds);
  const talkCompletedCount = (progress.talkCompletedTaskIds ?? []).length;
  const solvedDetectiveCount = progress.solvedDetectiveIds.length;
  const alphabetLettersCount = (progress.kidsAlphabetLetters ?? []).length;
  const solvedPuzzlesCount = (progress.solvedPuzzleIds ?? []).length;

  const authPromptSection =
    !linkedAccount && !authPromptDismissed && onOpenAccountSync ? (
      <section
        aria-label={t('dashboard.saveProgressTitle')}
        data-testid="dashboard-auth-prompt"
        className="bg-white dark:bg-[var(--surface-card)] border border-emerald-200/90 rounded-2xl px-3.5 py-2.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3"
      >
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
            <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{t('dashboard.saveProgressTitle')}</span>
          </p>
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
            {progress.xp > 0
              ? t('dashboard.saveProgressDesc', {
                  xp: progress.xp,
                  coins: coinBalance,
                })
              : t('dashboard.saveProgressDescGuestFresh', {
                  coins: coinBalance,
                })}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="dashboard-create-account-btn"
            onClick={() => onOpenAccountSync(undefined, 'link')}
            className="w-full sm:w-auto h-10 px-3.5 rounded-xl border border-slate-900 dark:border-emerald-500 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border"
          >
            <UserPlus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            {t('common.createAccount')}
          </button>
          <button
            type="button"
            data-testid="dashboard-login-btn"
            onClick={() => onOpenAccountSync(undefined, 'login')}
            className="w-full sm:w-auto h-10 px-3.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-bold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border"
          >
            <LogIn className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            {t('common.logIn')}
          </button>
          <button
            type="button"
            data-testid="dashboard-dismiss-auth-prompt-btn"
            onClick={handleDismissAuthPrompt}
            aria-label={t('common.close')}
            title={t('common.close')}
            className="h-10 w-10 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-[var(--text-primary)] inline-flex items-center justify-center leading-none box-border transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </section>
    ) : null;

  const primaryLessonCard = (spanClassName: string) => (
    <section
      className={`${spanClassName} min-w-0 flex flex-col justify-between gap-3`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[var(--text-muted)]">
          <span className="font-semibold text-emerald-700 dark:text-emerald-400">{recommended.eyebrow}</span>
          <span aria-hidden="true">·</span>
          <span>{recommended.lesson.levelLabel ?? recommended.lesson.estimatedLevel}</span>
          <span aria-hidden="true">·</span>
          <span>{getCategoryGroupLabel(recommended.lesson.category)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3 h-3" />
            {recommended.lesson.estimatedMinutes} min
          </span>
        </div>

        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] text-balance">
            {String(recommended.lesson.order).padStart(2, '0')}. {recommended.lesson.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1.5 leading-relaxed max-w-2xl">
            {recommended.lesson.subtitle} — {recommended.reason}
          </p>
        </div>
      </div>

      {/* One screen — one main step: a single green lesson CTA in this card. */}
      <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]">
        <button
          type="button"
          data-testid="dashboard-primary-cta"
          onClick={() => onStartLesson(recommended.lesson)}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
        >
          <Play className="w-4 h-4 fill-current" />
          {recommended.ctaLabel}
        </button>
      </div>
    </section>
  );

  const dailyGoalCard = (spanClassName: string) => (
    <section
      className={`${spanClassName} min-w-0 flex flex-col justify-between gap-3`}
    >
      <div className="flex items-center gap-3">
        {/* Circular Progress Ring (compact) */}
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg
            className="w-16 h-16 -rotate-90"
            viewBox="0 0 104 104"
            aria-hidden="true"
          >
            <circle
              cx="52"
              cy="52"
              r={ringRadius}
              fill="none"
              stroke="#f1f5f9"
              strokeWidth="9"
            />
            <circle
              cx="52"
              cy="52"
              r={ringRadius}
              fill="none"
              stroke={dailyGoal.goalMet ? '#10b981' : '#6ED3A7'}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className={progress.reducedMotion ? '' : 'transition-all duration-300'}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {hasFirstAction ? (
              <>
                <span className="font-display text-base font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums leading-none">
                  {dailyGoal.percent}%
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                  today
                </span>
              </>
            ) : (
              <>
                <span className="font-display text-sm font-bold text-emerald-700 dark:text-emerald-400 leading-none">
                  {t('nav.starterBadge')}
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
                  {t('nav.dayOneStart')}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            {t('dashboard.dailyGoalTitle')}
          </p>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
            {hasFirstAction ? (
              <>
                <NumberTicker value={dailyGoal.todayXp} durationMs={520} reducedMotion={progress.reducedMotion || progress.staticSceneMode} />{' '}
                / {dailyGoal.dailyGoalXp} XP
              </>
            ) : (
              t('dashboard.readyToStart')
            )}
          </p>
          <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
            {!hasFirstAction
              ? t('dashboard.freshStartGoal')
              : dailyGoal.goalMet
                ? t('dashboard.dailyGoalMet')
                : t('dashboard.dailyGoalRemaining', { xp: dailyGoal.remainingXp })}
          </p>
        </div>
      </div>

      {/* Daily Goal Target Presets */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)]">
        <span className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] whitespace-nowrap">
          {t('dashboard.dailyTargetLabel')}
        </span>
        <div
          role="group"
          aria-label="Daily XP target"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-lg"
        >
          {DAILY_GOAL_PRESETS.map((goal) => {
            const active = progress.dailyGoalXp === goal;
            return (
              <button
                key={goal}
                type="button"
                onClick={() => onSetDailyGoal(goal)}
                aria-pressed={active}
                className={`h-8 px-2.5 text-xs font-semibold rounded-md inline-flex items-center justify-center leading-none tabular-nums whitespace-nowrap box-border transition-colors ${
                  active
                    ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-sm'
                    : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                }`}
              >
                {goal} XP
              </button>
            );
          })}
        </div>
      </div>

      {/* Gamification Rank Summary (explicitly distinct from CEFR proficiency) */}
      <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-1.5">
        <div className="flex items-center justify-between text-xs gap-2">
          <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
            Rank {levelInfo.level} · {levelInfo.title}
          </span>
          <span className="text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap">
            {progress.xp > 0
              ? `${progress.xp} XP · ${xpToNextRank} left`
              : t('dashboard.freshStartLabel')}
          </span>
        </div>
        <div className="h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
          <div
            className="h-full bg-slate-900 dark:bg-emerald-600 transition-all duration-300"
            style={{ width: `${levelInfo.progressPercent}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
          Rank reflects study XP and consistency, separate from CEFR level.
        </p>
      </div>
    </section>
  );

  const statsAndGoalSection = (
    <div className="space-y-5">
      {/* Row 2: 4-Column Interactive Summary KPI Shortcuts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          data-testid="dashboard-stat-lessons"
          onClick={() => onOpenLessonsAtLevel('all')}
          className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-between gap-2">
            <span>{t('dashboard.lessonsCompleted')}</span>
            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
              {completedLessonsCount > 0
                ? `${completedLessonsCount} / ${TOTAL_CURRICULUM_LESSONS_COUNT}`
                : 'Lesson 01'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>{TOTAL_CURRICULUM_ROADMAP_COUNT} roadmap topics</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-streak"
          onClick={() => onSelectTab('progress')}
          className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-between gap-2">
            <span>{t('dashboard.streakAndAccuracy')}</span>
            <Flame className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
              {hasFirstAction && progress.streakDays > 0
                ? `${progress.streakDays}d · ${accuracy}%`
                : `${t('nav.dayOneStart')} · Ready`}
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>{t('dashboard.viewAnalytics')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-vocab"
          onClick={onOpenVocabDeck}
          className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-between gap-2">
            <span>{t('dashboard.vocabDeck')}</span>
            <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
              {vocabStats.dueCount > 0 ? `${vocabStats.dueCount} due` : 'Word Deck'}
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>
                {vocabStats.unlockedCount > 0
                  ? `${vocabStats.unlockedCount} saved · ${vocabStats.masteredCount} mastered`
                  : 'Tap any word to save'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-detective"
          onClick={() => onSelectTab('detective')}
          className="group text-left bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 dark:text-[var(--text-muted)] flex items-center justify-between gap-2">
            <span>Meowsleuth</span>
            <Search className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums">
              {solvedDetectiveCount > 0
                ? `${solvedDetectiveCount} / ${WORD_DETECTIVE_CASES.length}`
                : `${WORD_DETECTIVE_CASES.length} Cases`}
            </p>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 flex items-center justify-between gap-1">
              <span>Decode words by roots</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>
      </div>

      {/* Row 2A: Smart Stumble Deck & 2–3 Min Quick Session Launcher */}
      {onOpenQuickSession && (
        <section
          data-testid="dashboard-quick-session-card"
          aria-label={t('quickSession.title')}
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[var(--surface-card)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Clock className="w-3.5 h-3.5" />
                {t('stumble.deckTitle')}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                  dueStumbleCount > 0
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70'
                    : 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                }`}
              >
                {dueStumbleCount > 0
                  ? t('quickSession.dueBadge', { count: dueStumbleCount })
                  : t('quickSession.caughtUp')}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('quickSession.title')}
            </h2>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed max-w-2xl">
              {t('quickSession.subtitle')} {t('stumble.deckDesc')}
            </p>
          </div>

          <button
            type="button"
            data-testid="quick-session-launch-btn"
            onClick={onOpenQuickSession}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Zap className="w-4 h-4 text-[#6ED3A7]" />
            {dueStumbleCount > 0
              ? t('quickSession.ctaReviewDue', { count: dueStumbleCount })
              : t('quickSession.ctaStart')}
          </button>
        </section>
      )}
    </div>
  );

  // Thin quick-link row under the main card: the only other first-screen transitions.
  const quickLinksRow = (
    <nav aria-label="Quick links" data-testid="dashboard-quick-links" className="grid grid-cols-3 gap-2">
      <button
        type="button"
        data-testid="dashboard-quick-link-games"
        onClick={() => onSelectTab('games')}
        className="h-10 px-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/30 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
      >
        <Gamepad2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        {t('nav.games')}
      </button>
      <button
        type="button"
        data-testid="dashboard-quick-link-lessons"
        onClick={() => onOpenLessonsAtLevel('all')}
        className="h-10 px-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/30 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
      >
        <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        {t('nav.lessons')}
      </button>
      <button
        type="button"
        data-testid="dashboard-quick-link-deck"
        onClick={onOpenVocabDeck}
        className="h-10 px-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/30 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors"
      >
        <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        {t('dashboard.vocabDeck')}
      </button>
    </nav>
  );

  const quickLaunchSection = (
    <section
      aria-labelledby="interactive-modes-shop-heading"
      data-testid="dashboard-quick-launch"
      className="space-y-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="interactive-modes-shop-heading"
            className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]"
          >
            {t('dashboard.quickLaunchTitle')}
          </h2>
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">{t('dashboard.quickLaunchDesc')}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        <button
          type="button"
          data-testid="dashboard-open-multiplayer"
          onClick={() => onSelectTab('multiplayer')}
          className="group text-left rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/70 dark:bg-emerald-950/40 hover:border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-700/70 dark:text-emerald-400/80 group-hover:text-emerald-800 dark:group-hover:text-emerald-200 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowhub</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('multiplayer').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-town"
          onClick={() => (onOpenTown ? onOpenTown() : onSelectTab('town'))}
          className="group text-left rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            {solvedTownHotspots > 0 ? (
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {solvedTownHotspots}/{ALL_TOWN_HOTSPOTS.length}
              </span>
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-emerald-700/70 dark:text-emerald-400/80 group-hover:text-emerald-800 dark:group-hover:text-emerald-200 shrink-0 transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowland</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('town').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-talk"
          onClick={() => onSelectTab('talk')}
          className="group text-left rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            {talkCompletedCount > 0 ? (
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {talkCompletedCount}/6
              </span>
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-emerald-700/70 dark:text-emerald-400/80 group-hover:text-emerald-800 dark:group-hover:text-emerald-200 shrink-0 transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowchat</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('talk').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-lab"
          onClick={() => onSelectTab('lab')}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Box className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowlab</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('lab').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-detective"
          onClick={() => onSelectTab('detective')}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Search className="w-4 h-4" />
            </div>
            {solvedDetectiveCount > 0 ? (
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {solvedDetectiveCount}/{WORD_DETECTIVE_CASES.length}
              </span>
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowsleuth</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('detective').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-alphabet"
          onClick={() => (onOpenAlphabet ? onOpenAlphabet() : onSelectTab('alphabet'))}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Sparkles className="w-4 h-4" />
            </div>
            {alphabetLettersCount > 0 ? (
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {alphabetLettersCount}/26
              </span>
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowbloxy</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('alphabet').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-cinema"
          onClick={() => onSelectTab('cinema')}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Clapperboard className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowscreeny</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('cinema').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-gambit"
          onClick={() => onSelectTab('gambit')}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Zap className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowclawy</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('gambit').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-meowthon"
          onClick={() => onSelectTab('meowthon')}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Trophy className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowthon</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {getGameModeSpec('meowthon').tagline}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-puzzles"
          onClick={() => (onOpenPuzzles ? onOpenPuzzles() : onSelectTab('lab'))}
          className="group text-left rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/20 dark:hover:bg-emerald-950/30 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] group-hover:bg-emerald-100 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-800 dark:group-hover:text-emerald-300 flex items-center justify-center shrink-0 transition-colors">
              <Layers className="w-4 h-4" />
            </div>
            {solvedPuzzlesCount > 0 ? (
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0">
                {solvedPuzzlesCount}/10
              </span>
            ) : (
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 dark:text-[var(--text-subtle)] group-hover:text-emerald-700 dark:group-hover:text-emerald-300 shrink-0 transition-colors" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Meowphysics</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              Launch the cat across 10 slow-mo arc challenges
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-shop"
          onClick={() => (onOpenOutfitShop ? onOpenOutfitShop() : onSelectTab('profile'))}
          className="group text-left rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/35 hover:border-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/55 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/45 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-300 tabular-nums whitespace-nowrap shrink-0">
              <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <NumberTicker value={coinBalance} durationMs={520} reducedMotion={progress.reducedMotion || progress.staticSceneMode} />
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">Cat Outfit Shop</p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 tabular-nums line-clamp-2 leading-snug">
              {activeOutfitCount > 0
                ? `${activePersonaInfo.name} · ${activeOutfitCount} equipped`
                : `${activePersonaInfo.name} · Style your cat`}
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-open-dictionary"
          onClick={() => (onOpenDictionary ? onOpenDictionary() : onSelectTab('dictionary'))}
          className="group text-left rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/30 hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 p-3 sm:p-3.5 min-h-[104px] flex flex-col justify-between gap-2 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <BookOpenText className="w-4 h-4" />
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-700/70 dark:text-emerald-400/80 group-hover:text-emerald-800 dark:group-hover:text-emerald-200 shrink-0 transition-colors" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
              {t('nav.dictionary')}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] mt-0.5 line-clamp-2 leading-snug">
              {t('dictionary.quickOpenDesc')}
            </p>
          </div>
        </button>
      </div>
    </section>
  );

  return (
    <m.div
      {...QUIET_VIEW_PRESET}
      className="space-y-3 sm:space-y-4"
      data-testid="dashboard-view"
    >
      {/* Save Your Progress — very top of the content (dismissible) */}
      {authPromptSection}

      {/* Study Dashboard Header Card */}
      <section
        aria-label="Study dashboard header"
        className="bg-white dark:bg-[var(--surface-card)] border border-slate-200/80 dark:border-[var(--border-hairline)] rounded-2xl px-4 py-2.5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
      >
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] text-balance">
            {t('dashboard.title')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {onReplayFirst60s && (
            <button
              type="button"
              data-testid="dashboard-replay-first60s"
              onClick={onReplayFirst60s}
              className="h-9 px-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-xs font-semibold text-emerald-900 dark:text-emerald-300 inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors"
            >
              {t('first60s.replayTrigger')}
            </button>
          )}
          {onReopenOnboarding && (
            <button
              type="button"
              data-testid="dashboard-reopen-onboarding"
              onClick={onReopenOnboarding}
              className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors"
            >
              {t('dashboard.changeTrackLevel')}
            </button>
          )}
        </div>
      </section>

      {/* Dismissible Refer & Earn card (solid deep emerald surface across light/dark themes + pooled 3D gift) */}
      {!earnCardDismissed && (
        <section
          data-testid="dashboard-invite-teaser"
          aria-label={t('dashboard.referEarnCardTitle')}
          onMouseEnter={() => {
            setEarnCardHovered(true);
            setEarnCardPaused(true);
          }}
          onMouseLeave={() => {
            setEarnCardHovered(false);
            setEarnCardPaused(false);
          }}
          onFocus={() => setEarnCardPaused(true)}
          onBlur={() => setEarnCardPaused(false)}
          className="relative w-full rounded-2xl border border-emerald-800 dark:border-emerald-500/30 bg-emerald-700 dark:bg-[#161c24] px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 overflow-hidden"
        >
          <div className="flex items-center gap-3 pr-10 sm:pr-0 min-w-0 flex-1">
            <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center shrink-0">
              <GiftIcon3D
                size="lg"
                hovered={earnCardHovered}
                reducedMotion={progress.reducedMotion}
                staticSceneMode={progress.staticSceneMode}
                testId="dashboard-invite-gift-3d"
              />
            </div>
            <div className="space-y-0.5 min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-white dark:text-slate-100 truncate">
                {t('dashboard.referEarnCardTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50 dark:text-slate-300 leading-snug">
                {t('dashboard.referEarnCardBody')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              data-testid="dashboard-open-invite-btn"
              onClick={() => onSelectTab('invite')}
              className="w-full sm:w-auto h-10 px-4 rounded-xl bg-white hover:bg-emerald-50 text-emerald-950 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>{t('dashboard.referEarnCardCta')}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              data-testid="dashboard-dismiss-earn-card-btn"
              onClick={handleDismissEarnCard}
              aria-label={t('common.close')}
              title={t('common.close')}
              className="absolute top-2.5 right-2.5 sm:static h-10 w-10 rounded-xl text-emerald-50 hover:text-white hover:bg-emerald-800 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center justify-center leading-none box-border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!progress.reducedMotion && (
            <div
              aria-hidden="true"
              data-testid="dashboard-earn-card-progress"
              className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-900/40 dark:bg-emerald-950/60 overflow-hidden rounded-b-2xl"
            >
              <div
                className="h-full bg-emerald-300 dark:bg-emerald-400 transition-all duration-100 ease-linear"
                style={{ width: `${Math.max(0, Math.min(100, (earnCardTimeRemaining / 12000) * 100))}%` }}
              />
            </div>
          )}
        </section>
      )}

      {/* Section 1: Progress & Daily Focus */}
      <section className="space-y-5">
        {/* One main card: next lesson (7 cols) + compact daily-goal ring & rank (5 cols) */}
        <div className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {primaryLessonCard('lg:col-span-7')}
          {dailyGoalCard('lg:col-span-5 lg:border-l lg:border-slate-100 dark:lg:border-[var(--border-subtle)] lg:pl-4')}
        </div>
      </section>

      {/* Thin quick-link row: Games · Lessons · Word Deck */}
      {quickLinksRow}

      {/* More accordion: everything secondary stays off the first screen until expanded */}
      <section aria-label="More dashboard sections" className="space-y-4">
        <button
          type="button"
          data-testid="dashboard-more-toggle"
          aria-expanded={showMoreDashboard}
          aria-controls="dashboard-more-panel"
          onClick={() => setShowMoreDashboard((v) => !v)}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] flex items-center justify-between gap-2 text-left text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]"
        >
          <span>{showMoreDashboard ? t('dashboard.less') : t('dashboard.more')}</span>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] transition-transform ${showMoreDashboard ? 'rotate-180' : ''}`}
          />
        </button>

        {showMoreDashboard && (
          <div id="dashboard-more-panel" data-testid="dashboard-more-panel" className="space-y-5 sm:space-y-6">
            {statsAndGoalSection}

            {/* Section 2: Quick Launch · 3D Worlds & Modes */}
            {quickLaunchSection}

      {/* Section 3: Recommended for You */}
      <section
        aria-labelledby="recommended-for-you-heading"
        data-testid="recommended-for-you-section"
        className="space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="recommended-for-you-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]"
            >
              Recommended for You
            </h2>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>Matched to your proficiency</span>
              <span aria-hidden="true">·</span>
              <span>
                Active level:{' '}
                <strong className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                  {proficiencyRecs.activeCefrLevel} ({proficiencyRecs.activeCefrLabel})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              {proficiencyRecs.overallAccuracy !== null ? (
                <span>
                  1st-try accuracy:{' '}
                  <strong className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                    {proficiencyRecs.overallAccuracy}%
                  </strong>
                </span>
              ) : (
                <span>New learner baseline</span>
              )}
              {proficiencyRecs.focusAxis && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Focus skill:{' '}
                    <strong className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                      {proficiencyRecs.focusAxis.shortLabel}
                    </strong>
                    {proficiencyRecs.completedCount > 0
                      ? ` (${proficiencyRecs.focusAxis.score}%)`
                      : ''}
                  </span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLessonsAtLevel('all')}
            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Browse all {TOTAL_CURRICULUM_LESSONS_COUNT} lessons
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {proficiencyRecs.items.map((item, idx) => {
            const isTopPick = idx === 0;
            const signalToneClass =
              item.matchKind === 'review'
                ? 'text-amber-700 dark:text-amber-400'
                : item.matchKind === 'stretch' || item.matchKind === 'refresh'
                  ? 'text-slate-700 dark:text-[var(--text-secondary)]'
                  : 'text-emerald-700 dark:text-emerald-400';

            return (
              <article
                key={item.lesson.id}
                data-testid={`recommended-lesson-card-${idx}`}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isTopPick
                    ? 'bg-emerald-50/25 dark:bg-[#172227] border-emerald-300 dark:border-emerald-500/35'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:border-slate-300 dark:hover:border-[var(--border-strong)]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold truncate ${signalToneClass}`}>
                      {isTopPick ? `Best Match · ${item.signalLabel}` : item.signalLabel}
                    </span>
                    <span className="text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {item.lesson.estimatedMinutes} min
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] mt-2 leading-snug">
                    {String(item.lesson.order).padStart(2, '0')}. {item.lesson.title}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
                    <span>{item.lesson.estimatedLevel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{LESSON_CATEGORY_LABELS[item.lesson.category]}</span>
                    {item.previousBestAccuracy !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.previousBestAccuracy}% best</span>
                      </>
                    )}
                    {item.queuedMistakes > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          {item.queuedMistakes} queued
                        </span>
                      </>
                    )}
                  </p>

                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-2.5 leading-relaxed">
                    {item.reason}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] truncate tabular-nums">
                    {completedLessonsCount > 0
                      ? `${item.axisShortLabel} radar: ${item.axisScore}%`
                      : `${item.axisShortLabel} · Ready to start`}
                  </span>
                  <button
                    type="button"
                    data-testid={`recommended-lesson-cta-${idx}`}
                    onClick={() => onStartLesson(item.lesson)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors ${
                      isTopPick
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                    {item.ctaLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4: Daily Practice & Quick Review */}
      <section
        aria-labelledby="daily-practice-heading"
        data-testid="dashboard-daily-practice"
        className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-6 space-y-4 scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[var(--border-subtle)]">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {t('dashboard.sectionPractice')} · 1-Tap Switcher
            </p>
            <h2
              id="daily-practice-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]"
            >
              {practiceTab === 'spatial'
                ? 'Describe the Cat’s 3D Position'
                : practiceTab === 'quick-check'
                  ? 'Quick English Check'
                  : 'Daily Grammar Nugget'}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Daily 2-minute practice modes"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] w-full md:w-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={practiceTab === 'spatial'}
              data-testid="daily-practice-tab-spatial"
              onClick={() => setPracticeTab('spatial')}
              className={`h-9 px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors ${
                practiceTab === 'spatial'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              Spatial Quiz
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={practiceTab === 'quick-check'}
              data-testid="daily-practice-tab-quick-check"
              onClick={() => setPracticeTab('quick-check')}
              className={`h-9 px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors ${
                practiceTab === 'quick-check'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              Quick Check
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={practiceTab === 'nugget'}
              data-testid="daily-practice-tab-nugget"
              onClick={() => setPracticeTab('nugget')}
              className={`h-9 px-2.5 sm:px-3.5 rounded-lg text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center leading-none whitespace-nowrap box-border transition-colors ${
                practiceTab === 'nugget'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              Grammar Tip
            </button>
          </div>
        </div>

        {practiceTab === 'spatial' && (
          <div
            role="tabpanel"
            data-testid="dashboard-spatial-quiz"
            className="space-y-4 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Live 3D Scene · {spatialQuestion.landmarkLabel}
                </span>
                {(spatialScore.answered > 0 || (progress.spatialQuizStats?.totalAnswered ?? 0) > 0) && (
                  <span
                    data-testid="spatial-quiz-score"
                    className="font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums"
                  >
                    · {progress.spatialQuizStats?.totalCorrect ?? spatialScore.correct}/
                    {progress.spatialQuizStats?.totalAnswered ?? spatialScore.answered} right ·{' '}
                    {progress.spatialQuizStats?.currentStreak ?? spatialScore.streak} streak
                    {progress.unlockedBadgeIds.includes('grammar-guru')
                      ? ' · Grammar Guru unlocked'
                      : ''}
                  </span>
                )}
              </div>

              <button
                type="button"
                data-testid="spatial-quiz-randomize"
                onClick={handleNextSpatialScene}
                className="w-full sm:w-auto h-9 sm:h-10 px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 leading-none whitespace-nowrap shrink-0 box-border transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                New Random Scene
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {/* Left: Live 3D CatStage */}
              <div className="lg:col-span-6 h-[210px] sm:h-[270px] lg:h-[300px]">
                <CatStage
                  scene={spatialQuestion.scene}
                  professorAccessories={progress.professorAccessories}
                  catPersona={progress.activeCatPersona ?? 'classic'}
                  equippedOutfits={resolveEffectiveEquippedOutfits(progress)}
                  reactionNonce={spatialReactionNonce}
                  reactionType={spatialReactionType}
                  replayNonce={spatialReplayNonce}
                  reducedMotion={progress.reducedMotion}
                  staticSceneMode={progress.staticSceneMode}
                  hideActionLabel={selectedSpatialOption === null}
                  onReplay={() => setSpatialReplayNonce((n) => n + 1)}
                  onCatTap={onCatTap}
                />
              </div>

              {/* Right: Prompt, Options & 3D Physics Feedback */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-4 min-w-0">
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-4 py-3 flex items-center justify-between gap-3">
                    <p
                      data-testid="spatial-quiz-prompt"
                      className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-[var(--text-primary)]"
                    >
                      {selectedSpatialOption ? (
                        spatialQuestion.completedSentence
                      ) : (
                        <>
                          {spatialQuestion.promptTemplate.split('___')[0]}
                          <span className="inline-block min-w-[54px] border-b-2 border-emerald-500 text-emerald-700 dark:text-emerald-400 text-center px-1 mx-0.5">
                            ___
                          </span>
                          {spatialQuestion.promptTemplate.split('___')[1]}
                        </>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={() => onSpeak(spatialQuestion.completedSentence)}
                      aria-label="Listen to spatial sentence"
                      className="min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-center shrink-0 transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Spatial position choices">
                    {spatialOptions.map((opt) => {
                      const isSelected = selectedSpatialOption === opt;
                      const isCorrectOpt = opt === spatialQuestion.targetPreposition;
                      const answered = selectedSpatialOption !== null;

                      let btnClass =
                        'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-slate-400 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]';
                      if (answered) {
                        if (isCorrectOpt) {
                          btnClass = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
                        } else if (isSelected) {
                          btnClass = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-900 dark:text-rose-300';
                        } else {
                          btnClass = 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          data-testid={`spatial-quiz-option-${opt.replace(/\s+/g, '-')}`}
                          disabled={answered}
                          onClick={() => handleAnswerSpatialQuiz(opt)}
                          className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold text-left transition-colors ${btnClass}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedSpatialOption === null && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setShowSpatialHint((prev) => !prev)}
                        className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:underline whitespace-nowrap shrink-0"
                      >
                        {showSpatialHint ? 'Hide Hint' : 'Hint'}
                      </button>
                      {showSpatialHint && (
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/40 p-3 space-y-1">
                          <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                            {spatialQuestion.physicsCue}
                          </p>
                          {progress.showRussian && (
                            <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                              {spatialQuestion.ruPhysicsCue}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {selectedSpatialOption !== null && (
                  <div
                    data-testid="spatial-quiz-feedback"
                    className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                        {selectedSpatialOption === spatialQuestion.targetPreposition
                          ? 'Spot on! Exact 3D match.'
                          : `Best fit: “${spatialQuestion.targetPreposition}”`}
                      </p>
                      <code className="text-[11px] font-mono text-emerald-800 dark:text-emerald-300 bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-0.5">
                        {spatialQuestion.vectorFormula}
                      </code>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                      {spatialQuestion.physicsCue}
                    </p>

                    {progress.showRussian && (
                      <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                        {spatialQuestion.ruPhysicsCue}
                      </p>
                    )}

                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                      Contrast: {spatialQuestion.contrastTip}
                    </p>

                    <div className="pt-2 border-t border-slate-200/70 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid="spatial-quiz-next"
                        onClick={handleNextSpatialScene}
                        className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Next Random Scene
                      </button>

                      {spatialRelatedLesson && (
                        <button
                          type="button"
                          onClick={() => onStartLesson(spatialRelatedLesson)}
                          className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          Practice in 3D Lesson
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {practiceTab === 'quick-check' && (
          <div
            role="tabpanel"
            data-testid="dashboard-quick-check"
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 min-w-0">
                {currentQuickCheck.level} · {currentQuickCheck.topic}
                {quickQuizScore.answered > 0 && (
                  <span className="text-slate-500 dark:text-[var(--text-muted)] font-semibold tabular-nums ml-2">
                    · {quickQuizScore.correct}/{quickQuizScore.answered} right
                  </span>
                )}
              </p>

              <button
                type="button"
                onClick={handleNextQuickCheck}
                aria-label="Next quick check question"
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Next Question
              </button>
            </div>

            <p className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
              {currentQuickCheck.prompt}
            </p>

            <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-4 py-3 flex items-center justify-between gap-3">
              <p className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                <InteractiveText
                  as="span"
                  text={
                    selectedQuickOption
                      ? currentQuickCheck.sentence.replace('___', currentQuickCheck.correctAnswer)
                      : currentQuickCheck.sentence
                  }
                  highlightTerms={
                    selectedQuickOption ? [currentQuickCheck.correctAnswer] : undefined
                  }
                  track={progress.track}
                  showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                  onSpeak={(word) => onSpeak(word)}
                />
              </p>
              <button
                type="button"
                onClick={() =>
                  onSpeak(
                    currentQuickCheck.sentence.replace(
                      '___',
                      currentQuickCheck.correctAnswer
                    )
                  )
                }
                aria-label="Listen to example sentence"
                className="min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-center shrink-0 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {currentQuickCheck.options.map((opt) => {
                const isSelected = selectedQuickOption === opt;
                const isCorrect = opt === currentQuickCheck.correctAnswer;
                const answered = selectedQuickOption !== null;

                let btnStyle =
                  'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-slate-400 hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]';
                if (answered) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-900 dark:text-rose-300';
                  } else {
                    btnStyle = 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswerQuickCheck(opt)}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-sm font-semibold text-left transition-colors ${btnStyle}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedQuickOption && (
              <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {selectedQuickOption === currentQuickCheck.correctAnswer
                      ? 'Correct!'
                      : `Best fit: “${currentQuickCheck.correctAnswer}”`}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                    <InteractiveText
                      as="span"
                      text={currentQuickCheck.explanation}
                      sentenceRu={
                        !scaffolding.englishImmersionOnly && progress.showRussian
                          ? currentQuickCheck.ruExplanation
                          : undefined
                      }
                      highlightTerms={[currentQuickCheck.correctAnswer]}
                      track={progress.track}
                      showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                      onSpeak={(word) => onSpeak(word)}
                    />
                  </p>
                  {!scaffolding.englishImmersionOnly && progress.showRussian && (
                    <p className="text-xs text-emerald-800 dark:text-emerald-300">
                      {currentQuickCheck.ruExplanation}
                    </p>
                  )}
                </div>

                {quickCheckLesson && (
                  <button
                    type="button"
                    onClick={() => onStartLesson(quickCheckLesson)}
                    className="w-full sm:w-auto min-h-[42px] sm:min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    Practice in 3D Lesson
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {practiceTab === 'nugget' && (
          <div
            role="tabpanel"
            data-testid="daily-grammar-nugget"
            className="space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums min-w-0">
                <span>{dailyNugget.level}</span>
                <span aria-hidden="true">·</span>
                <span>{dailyNugget.topic}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-500 dark:text-[var(--text-muted)] font-medium">
                  {nuggetOffset === 0
                    ? formattedTodayLabel
                    : `Tip ${dailyNuggetState.dayIndex + 1}/${dailyNuggetState.dayPoolSize}`}
                </span>
              </p>

              <button
                type="button"
                data-testid="daily-grammar-nugget-next"
                onClick={() => setNuggetOffset((n) => n + 1)}
                aria-label="Show another grammar tip for your level"
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Another tip
              </button>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                {dailyNugget.title}
              </h3>
              <p className="text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                <InteractiveText
                  as="span"
                  text={dailyNugget.tip}
                  sentenceRu={
                    !scaffolding.englishImmersionOnly && progress.showRussian
                      ? dailyNugget.ruTip
                      : undefined
                  }
                  track={progress.track}
                  showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                  onSpeak={(word) => onSpeak(word)}
                />
              </p>
              {!scaffolding.englishImmersionOnly && progress.showRussian && (
                <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  {dailyNugget.ruTip}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-[var(--text-primary)]">
                  “
                  <InteractiveText
                    as="span"
                    text={dailyNugget.exampleCorrect}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => onSpeak(word)}
                  />
                  ”
                </p>
                <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  <InteractiveText
                    as="span"
                    text={dailyNugget.exampleContrast}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => onSpeak(word)}
                  />
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSpeak(dailyNugget.exampleCorrect)}
                aria-label="Listen to grammar nugget example"
                className="min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-700 dark:text-[var(--text-secondary)] flex items-center justify-center shrink-0 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-xs text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                Tailored to your {proficiencyRecs.activeCefrLevel} level · New tip daily
              </span>

              {nuggetLesson && (
                <button
                  type="button"
                  data-testid="daily-grammar-nugget-cta"
                  onClick={() => onStartLesson(nuggetLesson)}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-3.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  Practice {nuggetLesson.title}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Section 5: Routine & Mastery Path + Cat Diary (mobile collapsible) */}
      <section aria-labelledby="dashboard-section-routine" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="dashboard-section-routine"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[var(--text-muted)]"
          >
            {t('dashboard.sectionRoutineMastery')}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-6 flex flex-col gap-5">
            {/* Today's Study Checklist */}
            <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Today’s Study Routine
                </h3>
                <span className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                  {dailyGoal.completedChecklistCount > 0
                    ? `${dailyGoal.completedChecklistCount}/${dailyGoal.checklist.length} done`
                    : `${dailyGoal.checklist.length} starter steps`}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)]">
                {dailyGoal.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <div
                        className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          item.done
                            ? 'bg-emerald-500 text-white'
                            : 'border border-slate-300 dark:border-[var(--border-strong)] text-transparent'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="w-3 h-3" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs sm:text-sm font-semibold leading-snug ${
                            item.done ? 'text-slate-500 dark:text-[var(--text-muted)] line-through' : 'text-slate-900 dark:text-[var(--text-primary)]'
                          }`}
                        >
                          {item.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed mt-0.5">
                          {item.detail}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleChecklistAction(item.actionTarget)}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] whitespace-nowrap shrink-0 transition-colors"
                    >
                      {item.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Profile Analytics & Badges Shortcut Card */}
            <section
              data-testid="dashboard-profile-analytics-card"
              className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    CEFR Path, Grammar Radar &amp; Badges
                  </h3>
                  <span className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums shrink-0">
                    {progress.unlockedBadgeIds.length > 0
                      ? `${progress.unlockedBadgeIds.length}/${BADGE_DEFINITIONS.length} badges`
                      : `${BADGE_DEFINITIONS.length} badges to earn`}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed tabular-nums">
                  {completedLessonsCount > 0
                    ? `${completedLessonsCount}/${TOTAL_CURRICULUM_LESSONS_COUNT} lessons completed · `
                    : `${TOTAL_CURRICULUM_LESSONS_COUNT} guided lessons ready · `}
                  {progress.reviewQueue.length > 0
                    ? `${progress.reviewQueue.length} item${progress.reviewQueue.length === 1 ? '' : 's'} in review queue · `
                    : ''}
                  Level {levelInfo.level} ({levelInfo.title}).
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <button
                  type="button"
                  data-testid="dashboard-open-profile-analytics"
                  onClick={() => onSelectTab('profile')}
                  className="w-full sm:w-auto min-h-[42px] sm:min-h-[38px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 text-center transition-colors"
                >
                  View full CEFR path, grammar radar &amp; badges in Profile
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </section>
          </div>

          {/* Cat Mood Diary & Personality Evolution (Mobile Accordion, Always Open on md+) */}
          <div className="lg:col-span-6 space-y-2">
            <button
              type="button"
              data-testid="dashboard-accordion-diary"
              aria-expanded={diaryOpenMobile}
              aria-controls="dashboard-diary-panel"
              onClick={() => setDiaryOpenMobile((v) => !v)}
              className="md:hidden w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] flex items-center justify-between gap-2 text-left text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]"
            >
              <span>Cat Mood Diary</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] transition-transform ${
                  diaryOpenMobile ? 'rotate-180' : ''
                }`}
              />
            </button>
            <div
              id="dashboard-diary-panel"
              className={diaryOpenMobile ? 'block' : 'hidden md:block'}
            >
              <CatMoodDiaryWidget
                progress={progress}
                lessons={DASHBOARD_LESSON_STUBS}
                todayIso={todayIso}
                recommendedLesson={recommended.lesson}
                onStartLesson={onStartLesson}
              />
            </div>
          </div>
        </div>
      </section>

          </div>
        )}
      </section>
    </m.div>
  );
};
