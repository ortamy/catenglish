import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  HardDrive,
  Languages,
  Layers,
  Lock,
  MessageCircle,
  Play,
  RotateCw,
  Search,
  Settings,
  ShoppingBag,
  Shuffle,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  CURRICULUM_LESSONS,
  CURRICULUM_ROADMAP,
} from '../data/curriculum';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import {
  computeCefrMatrixSummary,
  computeDailyGoalState,
  computeNextBadgeMilestone,
  computeProficiencyRecommendations,
  computeWeeklyMomentum,
  DASHBOARD_QUICK_CHECKS,
  getDailyGrammarNugget,
  getInitialQuickCheckIndex,
  getRecommendedNextAction,
} from '../engine/dashboardEngine';
import { TOWN_HOTSPOTS } from '../engine/catTownWorld';
import { getCategoryGroupLabel } from '../engine/learnFilter';
import {
  computeLevelFromXp,
  computeOverallAccuracy,
  getTodayIso,
} from '../engine/progressEngine';
import { computeGrammarRadarProfile } from '../engine/radarMetrics';
import { extractVocabularyDeck } from '../engine/vocabDeckEngine';
import {
  CAT_PERSONA_CATALOG,
  resolveEffectiveEquippedOutfits,
} from '../engine/catOutfitShopEngine';
import {
  evaluateSpatialQuizAnswer,
  getShuffledSpatialOptions,
  pickNextSpatialQuizQuestion,
  SpatialQuizQuestion,
} from '../engine/spatialQuizEngine';
import { CatStage } from '../three/CatStage';
import { AgeTrack, CefrLevel, Lesson, UserProgress } from '../types/learning';
import { CatMoodDiaryWidget } from './CatMoodDiaryWidget';
import { GrammarRadarChart } from './GrammarRadarChart';
import { AppTab } from './TopNav';

interface DashboardViewProps {
  progress: UserProgress;
  onStartLesson: (lesson: Lesson) => void;
  onOpenLessonsAtLevel: (level: CefrLevel | 'all' | 'roadmap') => void;
  onSelectTab: (tab: AppTab) => void;
  onOpenVocabDeck: () => void;
  onOpenArcade?: () => void;
  onOpenPuzzles?: () => void;
  onOpenAlphabet?: () => void;
  onOpenTown?: () => void;
  onOpenOutfitShop?: () => void;
  onSelectTrack: (track: AgeTrack) => void;
  onSetDailyGoal: (xp: number) => void;
  onToggleRussian: () => void;
  onResolveReviewItem: (reviewId: string) => void;
  onSpeak: (text: string) => void;
  onCatTap?: () => void;
  onRecordSpatialQuizResult?: (isCorrect: boolean) => void;
}

const TRACK_OPTIONS: { id: AgeTrack; label: string }[] = [
  { id: 'kids', label: 'Kids' },
  { id: 'teens', label: 'Teens' },
  { id: 'adults', label: 'Adults' },
];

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
  onStartLesson,
  onOpenLessonsAtLevel,
  onSelectTab,
  onOpenVocabDeck,
  onOpenArcade,
  onOpenPuzzles,
  onOpenAlphabet,
  onOpenTown,
  onOpenOutfitShop,
  onSelectTrack,
  onSetDailyGoal,
  onToggleRussian,
  onResolveReviewItem,
  onSpeak,
  onCatTap,
  onRecordSpatialQuizResult,
}) => {
  const todayIso = getTodayIso();
  const [quickCheckIdx, setQuickCheckIdx] = useState<number>(() =>
    getInitialQuickCheckIndex(todayIso)
  );
  const [selectedQuickOption, setSelectedQuickOption] = useState<string | null>(null);
  const [quickQuizScore, setQuickQuizScore] = useState<{ answered: number; correct: number }>({
    answered: 0,
    correct: 0,
  });
  const [nuggetOffset, setNuggetOffset] = useState<number>(0);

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
    () => extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, todayIso).stats,
    [progress, todayIso]
  );
  const recommended = useMemo(
    () => getRecommendedNextAction(progress, CURRICULUM_LESSONS),
    [progress]
  );
  const cefrMatrix = useMemo(
    () => computeCefrMatrixSummary(progress, CURRICULUM_LESSONS, CURRICULUM_ROADMAP),
    [progress]
  );
  const dailyGoal = useMemo(
    () => computeDailyGoalState(progress, vocabStats, todayIso),
    [progress, vocabStats, todayIso]
  );
  const weekly = useMemo(
    () => computeWeeklyMomentum(progress, todayIso),
    [progress, todayIso]
  );
  const radarAxes = useMemo(
    () => computeGrammarRadarProfile(progress, CURRICULUM_LESSONS),
    [progress]
  );
  const proficiencyRecs = useMemo(
    () =>
      computeProficiencyRecommendations(
        progress,
        CURRICULUM_LESSONS,
        radarAxes,
        3
      ),
    [progress, radarAxes]
  );
  const nextMilestone = useMemo(
    () => computeNextBadgeMilestone(progress, BADGE_DEFINITIONS),
    [progress]
  );

  const completedLessonsCount = Object.keys(progress.lessonRecords).length;
  const currentQuickCheck = DASHBOARD_QUICK_CHECKS[quickCheckIdx];
  const quickCheckLesson = CURRICULUM_LESSONS.find(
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
  const nuggetLesson = CURRICULUM_LESSONS.find(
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
    () => CURRICULUM_LESSONS.find((l) => l.id === spatialQuestion.relatedLessonId),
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

  return (
    <div className="space-y-6" data-testid="dashboard-view">
      {/* Page Title & Preferences Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <span>English Learning Overview</span>
            <span aria-hidden="true">·</span>
            <span>{progress.track} track</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <HardDrive className="w-3 h-3 text-slate-400" />
              Saved locally
            </span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1 text-balance">
            Your Study Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Audience Track Segmented Control */}
          <div
            role="group"
            aria-label="Audience track"
            className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200"
          >
            {TRACK_OPTIONS.map((opt) => {
              const active = progress.track === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSelectTrack(opt.id)}
                  aria-pressed={active}
                  className={`min-h-[34px] px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleRussian}
            aria-pressed={progress.showRussian}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              progress.showRussian
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            RU Hints: {progress.showRussian ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className="hidden sm:inline-flex min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            Settings
          </button>
        </div>
      </div>

      {/* Row 1: Hero Split — Next Recommended Lesson (7 cols) + Daily Goal Ring & Rank (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Primary Action Hero */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-emerald-700">
                {recommended.eyebrow}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {recommended.lesson.levelLabel ?? recommended.lesson.estimatedLevel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{getCategoryGroupLabel(recommended.lesson.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                {recommended.lesson.estimatedMinutes} min
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 text-balance">
                {String(recommended.lesson.order).padStart(2, '0')}.{' '}
                {recommended.lesson.title}
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-2xl">
                {recommended.lesson.subtitle} — {recommended.reason}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-testid="dashboard-primary-cta"
                onClick={() => onStartLesson(recommended.lesson)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                {recommended.ctaLabel}
              </button>

              <button
                type="button"
                onClick={() => onOpenLessonsAtLevel('all')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                All {CURRICULUM_LESSONS.length} Lessons
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {progress.track === 'kids' && (
                <button
                  type="button"
                  data-testid="dashboard-hero-alphabet"
                  onClick={() => (onOpenAlphabet ? onOpenAlphabet() : onSelectTab('alphabet'))}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  Kids ABC Cubes
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenLessonsAtLevel('roadmap')}
              className="min-h-[40px] px-2 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0"
            >
              Explore {CURRICULUM_ROADMAP.length}-topic roadmap
            </button>
          </div>
        </section>

        {/* Daily Goal Ring & Rank Card */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Circular Progress Ring */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg
                className="w-24 h-24 -rotate-90"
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
                <span className="font-display text-lg font-bold text-slate-900 tabular-nums leading-none">
                  {dailyGoal.percent}%
                </span>
                <span className="text-[11px] font-medium text-slate-500 mt-0.5">
                  today
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-emerald-700">
                Daily XP Goal
              </p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                {dailyGoal.todayXp} / {dailyGoal.dailyGoalXp} XP
              </p>
              <p className="text-xs text-slate-600">
                {dailyGoal.goalMet
                  ? 'Daily target reached. Keep momentum!'
                  : `${dailyGoal.remainingXp} XP left to complete today’s goal`}
              </p>
            </div>
          </div>

          {/* Daily Goal Target Presets */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Daily target
            </span>
            <div
              role="group"
              aria-label="Daily XP target"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {DAILY_GOAL_PRESETS.map((goal) => {
                const active = progress.dailyGoalXp === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => onSetDailyGoal(goal)}
                    aria-pressed={active}
                    className={`min-h-[30px] px-2.5 text-xs font-semibold rounded-md tabular-nums whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {goal} XP
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gamification Rank Summary (explicitly distinct from CEFR proficiency) */}
          <div className="pt-3 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-semibold text-slate-900 truncate">
                Rank {levelInfo.level} · {levelInfo.title}
              </span>
              <span className="text-slate-500 tabular-nums whitespace-nowrap">
                {progress.xp} XP · {xpToNextRank} left
              </span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-900 transition-all duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Rank reflects study XP and consistency, separate from CEFR level.
            </p>
          </div>
        </section>
      </div>

      {/* Row 2: 4-Column Interactive Summary KPI Shortcuts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          data-testid="dashboard-stat-lessons"
          onClick={() => onOpenLessonsAtLevel('all')}
          className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>Lessons Completed</span>
            <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {completedLessonsCount} / {CURRICULUM_LESSONS.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>{CURRICULUM_ROADMAP.length} roadmap topics</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-streak"
          onClick={() => onSelectTab('progress')}
          className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>Streak &amp; Accuracy</span>
            <Flame className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {progress.streakDays}d · {accuracy}%
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>View study analytics</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-vocab"
          onClick={onOpenVocabDeck}
          className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>Vocabulary Deck</span>
            <Layers className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {vocabStats.dueCount} due
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center justify-between gap-1 tabular-nums">
              <span>
                {vocabStats.unlockedCount} saved · {vocabStats.masteredCount} mastered
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>

        <button
          type="button"
          data-testid="dashboard-stat-detective"
          onClick={() => onSelectTab('detective')}
          className="group text-left bg-white rounded-2xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/20 p-4 transition-colors min-h-[112px] flex flex-col justify-between"
        >
          <span className="text-xs font-medium text-slate-500 flex items-center justify-between gap-2">
            <span>Word Detective</span>
            <Search className="w-4 h-4 text-emerald-600 shrink-0" />
          </span>
          <div className="mt-2">
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {progress.solvedDetectiveIds.length} / {WORD_DETECTIVE_CASES.length}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 flex items-center justify-between gap-1">
              <span>Prefixes, roots &amp; context</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
            </p>
          </div>
        </button>
      </div>

      {/* Row 2B: Interactive Modes & Cat Shop Quick-Launch Strip */}
      <section
        aria-labelledby="interactive-modes-shop-heading"
        data-testid="dashboard-quick-launch"
        className="space-y-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="interactive-modes-shop-heading"
              className="font-display text-base sm:text-lg font-bold text-slate-900"
            >
              Interactive Modes &amp; Cat Shop
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Jump into 3D worlds, live voice chat, physics experiments, or customize your cat.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            data-testid="dashboard-open-multiplayer"
            onClick={() => onSelectTab('multiplayer')}
            className="group text-left rounded-2xl border border-emerald-300 bg-emerald-50/70 hover:border-emerald-500 hover:bg-emerald-50 p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-700/70 group-hover:text-emerald-800 shrink-0 transition-colors" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Multiplayer Plaza</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Shared 3D rooms · Chat &amp; co-op play
              </p>
            </div>
          </button>
          <button
            type="button"
            data-testid="dashboard-open-town"
            onClick={() => (onOpenTown ? onOpenTown() : onSelectTab('town'))}
            className="group text-left rounded-2xl border border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 hover:bg-emerald-50 p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-700/70 group-hover:text-emerald-800 shrink-0 transition-colors" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Cat Town</p>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {(progress.townCompletedChallengeIds ?? []).length}/{TOWN_HOTSPOTS.length} hotspots · 7 3D locations
              </p>
            </div>
          </button>

          <button
            type="button"
            data-testid="dashboard-open-talk"
            onClick={() => onSelectTab('talk')}
            className="group text-left rounded-2xl border border-emerald-200 bg-emerald-50/40 hover:border-emerald-400 hover:bg-emerald-50 p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-700/70 group-hover:text-emerald-800 shrink-0 transition-colors" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Talk with Cat</p>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {(progress.talkCompletedTaskIds ?? []).length}/6 tasks · Voice &amp; text chat
              </p>
            </div>
          </button>

          <button
            type="button"
            data-testid="dashboard-open-lab"
            onClick={() => onSelectTab('lab')}
            className="group text-left rounded-2xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/20 p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 group-hover:bg-emerald-100 group-hover:text-emerald-800 flex items-center justify-center shrink-0 transition-colors">
                <Box className="w-4 h-4" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 transition-colors" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">3D Lab &amp; Puzzles</p>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {(progress.solvedPuzzleIds ?? []).length}/10 puzzles · Arcade &amp; Slow-Mo physics
              </p>
            </div>
          </button>

          <button
            type="button"
            data-testid="dashboard-open-shop"
            onClick={() => (onOpenOutfitShop ? onOpenOutfitShop() : onSelectTab('profile'))}
            className="group text-left rounded-2xl border border-amber-200 bg-amber-50/50 hover:border-amber-400 hover:bg-amber-50 p-4 flex flex-col justify-between gap-3 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-amber-900 tabular-nums whitespace-nowrap">
                {coinBalance} coins
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">Cat Outfit Shop</p>
              <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                {activePersonaInfo.name} · {activeOutfitCount} equipped
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recommended for You: Proficiency-Based Lesson Picks (Curated top 3, not a full dump) */}
      <section
        aria-labelledby="recommended-for-you-heading"
        data-testid="recommended-for-you-section"
        className="space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="recommended-for-you-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900"
            >
              Recommended for You
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>Matched to your proficiency</span>
              <span aria-hidden="true">·</span>
              <span>
                Active level:{' '}
                <strong className="font-semibold text-slate-800">
                  {proficiencyRecs.activeCefrLevel} ({proficiencyRecs.activeCefrLabel})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              {proficiencyRecs.overallAccuracy !== null ? (
                <span>
                  1st-try accuracy:{' '}
                  <strong className="font-semibold text-slate-800">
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
                    <strong className="font-semibold text-slate-800">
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
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Browse all {CURRICULUM_LESSONS.length} lessons
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {proficiencyRecs.items.map((item, idx) => {
            const isTopPick = idx === 0;
            const signalToneClass =
              item.matchKind === 'review'
                ? 'text-amber-700'
                : item.matchKind === 'stretch' || item.matchKind === 'refresh'
                  ? 'text-slate-700'
                  : 'text-emerald-700';

            return (
              <article
                key={item.lesson.id}
                data-testid={`recommended-lesson-card-${idx}`}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isTopPick
                    ? 'bg-emerald-50/20 border-emerald-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold truncate ${signalToneClass}`}>
                      {isTopPick ? `Best Match · ${item.signalLabel}` : item.signalLabel}
                    </span>
                    <span className="text-slate-500 tabular-nums whitespace-nowrap inline-flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {item.lesson.estimatedMinutes} min
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 mt-2 leading-snug">
                    {String(item.lesson.order).padStart(2, '0')}. {item.lesson.title}
                  </h3>

                  <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums">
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
                        <span className="text-amber-700 font-medium">
                          {item.queuedMistakes} queued
                        </span>
                      </>
                    )}
                  </p>

                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                    {item.reason}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-medium text-slate-500 truncate tabular-nums">
                    {item.axisShortLabel} radar: {item.axisScore}%
                  </span>
                  <button
                    type="button"
                    data-testid={`recommended-lesson-cta-${idx}`}
                    onClick={() => onStartLesson(item.lesson)}
                    className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      isTopPick
                        ? 'bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950'
                        : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    {item.ctaLabel}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Spatial Quiz Mode (Live 3D Random Scene Preposition Challenge) */}
      <section
        aria-labelledby="spatial-quiz-heading"
        data-testid="dashboard-spatial-quiz"
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 space-y-4 scroll-mt-20"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-emerald-700 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span>Spatial Quiz Mode</span>
              <span aria-hidden="true">·</span>
              <span>Live 3D Scene</span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-600">{spatialQuestion.landmarkLabel}</span>
            </p>

            {(spatialScore.answered > 0 || (progress.spatialQuizStats?.totalAnswered ?? 0) > 0) && (
              <span
                data-testid="spatial-quiz-score"
                className="text-xs font-semibold text-slate-600 tabular-nums"
              >
                {progress.spatialQuizStats?.totalCorrect ?? spatialScore.correct}/
                {progress.spatialQuizStats?.totalAnswered ?? spatialScore.answered} right ·{' '}
                {progress.spatialQuizStats?.currentStreak ?? spatialScore.streak} streak
                {progress.unlockedBadgeIds.includes('grammar-guru')
                  ? ' · Grammar Guru unlocked'
                  : ''}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="spatial-quiz-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900"
            >
              Describe the Cat’s 3D Position
            </h2>

            <button
              type="button"
              data-testid="spatial-quiz-randomize"
              onClick={handleNextSpatialScene}
              className="min-h-[38px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5 text-emerald-700" />
              New Random Scene
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Live 3D CatStage */}
          <div className="lg:col-span-6 h-[250px] sm:h-[290px] lg:h-[310px]">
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
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3.5 flex items-center justify-between gap-3">
                <p
                  data-testid="spatial-quiz-prompt"
                  className="font-display text-base sm:text-lg font-semibold text-slate-900"
                >
                  {selectedSpatialOption ? (
                    spatialQuestion.completedSentence
                  ) : (
                    <>
                      {spatialQuestion.promptTemplate.split('___')[0]}
                      <span className="inline-block min-w-[54px] border-b-2 border-emerald-500 text-emerald-700 text-center px-1 mx-0.5">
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
                  className="min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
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
                    'bg-white border-slate-200 text-slate-800 hover:border-slate-400 hover:bg-slate-50';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                    } else if (isSelected) {
                      btnClass = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else {
                      btnClass = 'bg-white border-slate-200 text-slate-400';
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
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                  >
                    {showSpatialHint ? 'Hide 3D Physics Hint' : 'Need a 3D Physics Hint?'}
                  </button>
                  {showSpatialHint && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-1">
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {spatialQuestion.physicsCue}
                      </p>
                      {progress.showRussian && (
                        <p className="text-xs text-emerald-800 leading-relaxed">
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
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    {selectedSpatialOption === spatialQuestion.targetPreposition
                      ? 'Spot on! Exact 3D match.'
                      : `Best fit: “${spatialQuestion.targetPreposition}”`}
                  </p>
                  <code className="text-[11px] font-mono text-emerald-800 bg-white border border-slate-200 rounded-md px-2 py-0.5">
                    {spatialQuestion.vectorFormula}
                  </code>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  {spatialQuestion.physicsCue}
                </p>

                {progress.showRussian && (
                  <p className="text-xs text-emerald-800 leading-relaxed">
                    {spatialQuestion.ruPhysicsCue}
                  </p>
                )}

                <p className="text-[11px] text-slate-500">
                  Contrast: {spatialQuestion.contrastTip}
                </p>

                <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid="spatial-quiz-next"
                    onClick={handleNextSpatialScene}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Next Random Scene
                  </button>

                  {spatialRelatedLesson && (
                    <button
                      type="button"
                      onClick={() => onStartLesson(spatialRelatedLesson)}
                      className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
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
      </section>

      {/* Row 3: Balanced 6/6 Split — CEFR Path & 7-Day Activity (left) + Grammar Proficiency Radar (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* CEFR A1-C2 Mastery Matrix */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  CEFR Learning Path (A1–C2)
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenLessonsAtLevel('roadmap')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap shrink-0"
                >
                  Full roadmap
                </button>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Select a level to filter interactive lessons and roadmap topics.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {cefrMatrix.map((entry) => (
                <button
                  key={entry.level}
                  type="button"
                  data-testid={`cefr-tile-${entry.level}`}
                  onClick={() => onOpenLessonsAtLevel(entry.level)}
                  className="text-left rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 p-3.5 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-baseline justify-between gap-1.5">
                    <span className="font-display text-lg font-bold text-slate-900">
                      {entry.level}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 text-right leading-tight">
                      {entry.label}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-700 tabular-nums mb-1.5">
                      <span className="font-semibold">
                        {entry.readyCompleted}/{entry.readyTotal} ready
                      </span>
                      <span className="text-slate-500">{entry.percent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#6ED3A7] transition-all duration-300"
                        style={{ width: `${entry.percent}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 tabular-nums leading-snug">
                    {entry.roadmapTotal} roadmap topics
                    {entry.avgAccuracy !== null ? ` · ${entry.avgAccuracy}% avg` : ''}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* 7-Day Study Momentum */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  7-Day Study Activity
                </h2>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  Goal: {progress.dailyGoalXp} XP/day ({weekly.goalDaysMet}/7 met)
                </span>
              </div>
              <p className="text-xs text-slate-500 tabular-nums leading-relaxed">
                {weekly.totalXp} XP earned · {weekly.totalLessons} lessons · {weekly.activeDays}/7 active days
              </p>
            </div>

            <div className="grid grid-cols-7 gap-2 items-stretch flex-1 min-h-[172px] pt-2">
              {weekly.days.map((day) => {
                const heightPct =
                  day.xp > 0
                    ? Math.max(14, Math.round((day.xp / weekly.maxDayXp) * 100))
                    : 6;
                return (
                  <div
                    key={day.dateIso}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums min-h-[16px]">
                      {day.xp > 0 ? day.xp : ''}
                    </span>
                    <div className="w-full max-w-[38px] flex-1 min-h-[100px] bg-slate-50 border border-slate-100 rounded-lg flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-md transition-all duration-300 ${
                          day.metGoal
                            ? 'bg-emerald-500'
                            : day.xp > 0
                              ? 'bg-[#6ED3A7]'
                              : 'bg-slate-200'
                        }`}
                        style={{ height: day.xp > 0 ? `${heightPct}%` : '4px' }}
                      />
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        day.isToday ? 'text-emerald-700' : 'text-slate-600'
                      }`}
                    >
                      {day.isToday ? 'Today' : day.dayShort}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column (6 cols): D3 Grammar Proficiency Radar */}
        <div className="lg:col-span-6">
          <GrammarRadarChart
            axes={radarAxes}
            lessons={CURRICULUM_LESSONS}
            reducedMotion={progress.reducedMotion}
            onPracticeLesson={onStartLesson}
          />
        </div>
      </div>

      {/* Row 4: Balanced 6/6 Split — Quick English Check (left) + Daily Grammar Nugget (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Quick English Check (Zero 3D!) */}
        <section
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 h-full flex flex-col justify-between gap-4"
          data-testid="dashboard-quick-check"
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-emerald-700 min-w-0">
                  Quick English Check · {currentQuickCheck.level} · {currentQuickCheck.topic}
                </p>

                <div className="flex items-center gap-2 shrink-0">
                  {quickQuizScore.answered > 0 && (
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {quickQuizScore.correct}/{quickQuizScore.answered}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleNextQuickCheck}
                    aria-label="Next quick check question"
                    className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Next
                  </button>
                </div>
              </div>

              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug">
                {currentQuickCheck.prompt}
              </h2>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
              <p className="font-display text-base sm:text-lg font-semibold text-slate-900">
                {selectedQuickOption
                  ? currentQuickCheck.sentence.replace('___', currentQuickCheck.correctAnswer)
                  : currentQuickCheck.sentence}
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
                className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {currentQuickCheck.options.map((opt) => {
                const isSelected = selectedQuickOption === opt;
                const isCorrect = opt === currentQuickCheck.correctAnswer;
                const answered = selectedQuickOption !== null;

                let btnStyle =
                  'bg-white border-slate-200 text-slate-800 hover:border-slate-400 hover:bg-slate-50';
                if (answered) {
                  if (isCorrect) {
                    btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                  } else {
                    btnStyle = 'bg-white border-slate-200 text-slate-400';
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
              <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900">
                    {selectedQuickOption === currentQuickCheck.correctAnswer
                      ? 'Correct!'
                      : `Best fit: “${currentQuickCheck.correctAnswer}”`}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentQuickCheck.explanation}
                  </p>
                  {progress.showRussian && (
                    <p className="text-xs text-emerald-800">
                      {currentQuickCheck.ruExplanation}
                    </p>
                  )}
                </div>

                {quickCheckLesson && (
                  <button
                    type="button"
                    onClick={() => onStartLesson(quickCheckLesson)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    Practice in 3D Lesson
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Daily Grammar Nugget (Level-matched, refreshes daily) */}
        <section
          aria-labelledby="daily-grammar-nugget-heading"
          data-testid="daily-grammar-nugget"
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 h-full flex flex-col justify-between gap-4"
        >
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-emerald-700 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 tabular-nums min-w-0">
                  <span>Daily Grammar Nugget</span>
                  <span aria-hidden="true">·</span>
                  <span>{dailyNugget.level}</span>
                  <span aria-hidden="true">·</span>
                  <span>{dailyNugget.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 font-medium">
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
                  className="min-h-[34px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  Another tip
                </button>
              </div>

              <h2
                id="daily-grammar-nugget-heading"
                className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug"
              >
                {dailyNugget.title}
              </h2>
            </div>

            <div className="space-y-2">
              <p className="text-sm text-slate-700 leading-relaxed">
                {dailyNugget.tip}
              </p>
              {progress.showRussian && (
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {dailyNugget.ruTip}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3.5">
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-semibold text-slate-900">
                  “{dailyNugget.exampleCorrect}”
                </p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  {dailyNugget.exampleContrast}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSpeak(dailyNugget.exampleCorrect)}
                aria-label="Listen to grammar nugget example"
                className="min-w-[38px] min-h-[38px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 transition-colors"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-xs text-slate-500 tabular-nums">
                Tailored to your {proficiencyRecs.activeCefrLevel} level · New tip daily
              </span>

              {nuggetLesson && (
                <button
                  type="button"
                  data-testid="daily-grammar-nugget-cta"
                  onClick={() => onStartLesson(nuggetLesson)}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  Practice {nuggetLesson.title}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Row 5: Balanced 6/6 Split — Today's Routine & Mistakes/Milestones (left) + Cat Mood Diary (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Today's Study Checklist */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Today’s Study Routine
              </h2>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {dailyGoal.completedChecklistCount}/{dailyGoal.checklist.length} done
              </span>
            </div>

            <div className="divide-y divide-slate-100">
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
                          : 'border border-slate-300 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-3 h-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs sm:text-sm font-semibold leading-snug ${
                          item.done ? 'text-slate-500 line-through' : 'text-slate-900'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                        {item.detail}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleChecklistAction(item.actionTarget)}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {item.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Review Queue & Next Badge Milestone */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  Mistakes & Milestones
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectTab('progress')}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline whitespace-nowrap"
                >
                  Full analytics
                </button>
              </div>

              {progress.reviewQueue.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-amber-800">
                    {progress.reviewQueue.length} item
                    {progress.reviewQueue.length === 1 ? '' : 's'} due for review
                  </p>
                  {progress.reviewQueue.slice(0, 2).map((item) => {
                    const targetLesson = CURRICULUM_LESSONS.find(
                      (l) => l.id === item.lessonId
                    );
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 leading-snug">
                            {item.prompt}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            Target: {item.correctAnswer}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {targetLesson && (
                            <button
                              type="button"
                              onClick={() => onStartLesson(targetLesson)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                            >
                              Practice
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onResolveReviewItem(item.id)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center gap-2.5 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-200 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Review queue is clear. Missed exercise items appear here.</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="font-semibold text-slate-900 flex items-center gap-1.5 min-w-0">
                  {nextMilestone ? (
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {nextMilestone ? `Next Badge: ${nextMilestone.badge.title}` : 'All Badges Unlocked'}
                  </span>
                </span>
                <span className="text-slate-500 tabular-nums shrink-0">
                  {progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length}
                </span>
              </div>

              {nextMilestone && (
                <>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#6ED3A7] transition-all duration-300"
                      style={{ width: `${nextMilestone.percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {nextMilestone.badge.description} · {nextMilestone.remainingLabel}
                  </p>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Cat Mood Diary & Personality Evolution */}
        <div className="lg:col-span-6">
          <CatMoodDiaryWidget
            progress={progress}
            lessons={CURRICULUM_LESSONS}
            todayIso={todayIso}
            recommendedLesson={recommended.lesson}
            onStartLesson={onStartLesson}
          />
        </div>
      </div>

      {/* Row 6: Balanced 2x4 Specialized Study Labs & Shortcuts */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
              Study Labs &amp; Skill Builders
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Jump directly into structured 3D lessons, spatial challenges, phonics cubes, or spaced-repetition drills.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            8 study tools
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onOpenLessonsAtLevel('all')}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  3D Grammar &amp; Scene Lessons
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5 tabular-nums">
                  {CURRICULUM_LESSONS.length} interactive lessons · A1 to C2
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('detective')}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Search className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Word Detective Lab
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                  Decode prefixes, roots, and context clues
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            onClick={onOpenVocabDeck}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  3D Vocabulary Flashcards
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5 tabular-nums">
                  {vocabStats.dueCount} due · spaced repetition deck
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            data-testid="dashboard-open-arcade"
            onClick={() => (onOpenArcade ? onOpenArcade() : onSelectTab('lab'))}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  3D Spatial Arcade Mode
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                  Drag &amp; drop 3D props with live coordinates and preposition HUD
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            data-testid="dashboard-open-puzzles"
            onClick={() => (onOpenPuzzles ? onOpenPuzzles() : onSelectTab('lab'))}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Compass className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  3D Physics Puzzles
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5 tabular-nums">
                  {(progress.solvedPuzzleIds ?? []).length}/10 solved · trajectories, vectors &amp; Slow-Mo timing
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('lab')}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Box className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  3D Cat Scene Sandbox
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5">
                  Explore spatial prepositions, clauses, and poses freely
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            data-testid="dashboard-open-alphabet"
            onClick={() => (onOpenAlphabet ? onOpenAlphabet() : onSelectTab('alphabet'))}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Kids ABC Letter Cubes
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5 tabular-nums">
                  {(progress.kidsAlphabetLetters ?? []).length}/26 letters · playful 3D phonics &amp; spelling
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>

          <button
            type="button"
            data-testid="dashboard-open-progress"
            onClick={() => onSelectTab('progress')}
            className="rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 p-3.5 flex items-start justify-between gap-3 text-left transition-colors group"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                <Award className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 transition-colors">
                  Study Progress &amp; Badges
                </p>
                <p className="text-xs text-slate-500 leading-relaxed mt-0.5 tabular-nums">
                  {progress.unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length} badges · full history &amp; review queue
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-700 shrink-0 mt-1 transition-colors" />
          </button>
        </div>
      </section>
    </div>
  );
};
