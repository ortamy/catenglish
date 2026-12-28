import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  BookOpenText,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Compass,
  Layers,
  Lightbulb,
  MapPin,
  MessageSquare,
  Play,
  Puzzle,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { loadVocabDeckCatalog, peekVocabDeckCatalog } from '../data/lazyDatasets';
import { VOCAB_CARD_SUMMARY_ENTRIES } from '../data/vocabCardIndex';
import { checkTypedAnswer, getTodayIso } from '../engine/progressEngine';
import {
  extractVocabularyDeck,
  HydratedVocabCard,
  matchesCefrBucket,
  previewNextIntervals,
} from '../engine/vocabDeckEngine';
import {
  buildActiveUsagePrompt,
  buildClueDecodePrompt,
  buildContextCheckPrompt,
  VocabPracticeMode,
} from '../engine/vocabPracticeEngine';
import {
  getBridgeTargetFromMemoryAnchor,
  WorldBridgeTarget,
} from '../engine/worldBridgeEngine';
import {
  SceneSpec,
  UserProgress,
  VocabCardEntry,
  VocabSrsRating,
} from '../types/learning';
import { InteractiveText } from './InteractiveText';

type DeckFilterMode = 'due' | 'unlocked' | 'all';
type CefrBucket = 'all' | 'A1-A2' | 'B1-B2' | 'C1-C2';

interface VocabDeckViewProps {
  progress: UserProgress;
  catalog?: VocabCardEntry[];
  onBackToLessons: () => void;
  onSyncScene: (scene: SceneSpec, reaction?: 'happy' | 'oops' | 'pet') => void;
  onSpeak: (text: string) => void;
  onToggleRussian: () => void;
  onRateCard: (
    cardId: string,
    rating: VocabSrsRating
  ) => { awardedXp: number; nextDueLabel: string };
  onToggleSaveCard: (cardId: string) => void;
  onSeedStarterDeck: () => void;
  onOpenDictionary?: (query?: string) => void;
  onOpenWorldBridge?: (target: WorldBridgeTarget) => void;
}

const SOURCE_LABELS: Record<'mistake' | 'lesson' | 'detective' | 'saved', string> = {
  mistake: 'Challenging · Missed in lesson',
  lesson: 'From completed lesson',
  detective: 'From Meowsleuth',
  saved: 'Saved to deck',
};

const PRACTICE_MODE_OPTIONS: { id: VocabPracticeMode; label: string }[] = [
  { id: 'flashcards', label: '3D Flashcards' },
  { id: 'context-check', label: 'Context Check' },
  { id: 'clue-decode', label: 'Clue Decode' },
  { id: 'active-usage', label: 'Active Usage' },
];

export const VocabDeckView: React.FC<VocabDeckViewProps> = ({
  progress,
  catalog,
  onBackToLessons,
  onSyncScene,
  onSpeak,
  onToggleRussian,
  onRateCard,
  onToggleSaveCard,
  onSeedStarterDeck,
  onOpenDictionary,
  onOpenWorldBridge,
}) => {
  const { scaffolding, t } = useI18n();
  const [loadedCatalog, setLoadedCatalog] = useState<VocabCardEntry[] | null>(
    () => catalog ?? peekVocabDeckCatalog()
  );

  useEffect(() => {
    if (catalog) {
      setLoadedCatalog(catalog);
      return;
    }
    if (loadedCatalog) return;
    let cancelled = false;
    void loadVocabDeckCatalog().then((entries) => {
      if (!cancelled) {
        setLoadedCatalog(entries);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [catalog, loadedCatalog]);

  const activeCatalog = catalog ?? loadedCatalog ?? VOCAB_CARD_SUMMARY_ENTRIES;
  const todayIso = getTodayIso();
  const { cards: allHydrated, stats } = useMemo(
    () => extractVocabularyDeck(progress, activeCatalog, todayIso),
    [progress, activeCatalog, todayIso]
  );

  const [mode, setMode] = useState<DeckFilterMode>(() =>
    stats.dueCount > 0 ? 'due' : stats.unlockedCount > 0 ? 'unlocked' : 'unlocked'
  );
  const [practiceMode, setPracticeMode] = useState<VocabPracticeMode>('flashcards');
  const [cefrBucket, setCefrBucket] = useState<CefrBucket>('all');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showPhysicsHint, setShowPhysicsHint] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [quizSelection, setQuizSelection] = useState<string | null>(null);
  const [quizOutcome, setQuizOutcome] = useState<'correct' | 'wrong' | null>(null);
  // The rated card may immediately leave the due filter. Keep its feedback visible
  // until the learner explicitly advances, rather than grading a different card.
  const [answeredCard, setAnsweredCard] = useState<HydratedVocabCard | null>(null);
  const [answeredPeers, setAnsweredPeers] = useState<HydratedVocabCard[] | null>(null);
  const [typedUsageInput, setTypedUsageInput] = useState('');

  const visibleCards = useMemo(() => {
    return allHydrated.filter((c) => {
      if (!matchesCefrBucket(c.entry.level, cefrBucket)) return false;
      if (mode === 'due') return c.isDue;
      if (mode === 'unlocked') return c.isUnlocked;
      return true;
    });
  }, [allHydrated, mode, cefrBucket]);

  const activeCard: HydratedVocabCard | null = useMemo(() => {
    if (answeredCard) return answeredCard;
    if (visibleCards.length === 0) return null;
    if (selectedCardId) {
      const found = visibleCards.find((c) => c.entry.id === selectedCardId);
      if (found) return found;
    }
    return visibleCards[0];
  }, [visibleCards, selectedCardId, answeredCard]);

  const activeIndex = activeCard
    ? visibleCards.findIndex((c) => c.entry.id === activeCard.entry.id)
    : -1;

  const activeAnchorBridge = useMemo(
    () => getBridgeTargetFromMemoryAnchor(activeCard?.memoryAnchor),
    [activeCard?.memoryAnchor]
  );

  const contextPrompt = useMemo(
    () => (activeCard ? buildContextCheckPrompt(activeCard, answeredPeers ?? allHydrated) : null),
    [activeCard, allHydrated, answeredPeers]
  );

  const cluePrompt = useMemo(
    () => (activeCard ? buildClueDecodePrompt(activeCard, answeredPeers ?? allHydrated) : null),
    [activeCard, allHydrated, answeredPeers]
  );

  const usagePrompt = useMemo(
    () => (activeCard ? buildActiveUsagePrompt(activeCard, answeredPeers ?? allHydrated) : null),
    [activeCard, allHydrated, answeredPeers]
  );

  // Keep CatStage synchronized whenever the active flashcard or practice mode changes
  useEffect(() => {
    if (!activeCard) return;
    if (practiceMode === 'clue-decode' && cluePrompt) {
      onSyncScene(cluePrompt.scene);
    } else {
      onSyncScene(activeCard.entry.scene);
    }
  }, [activeCard?.entry.id, practiceMode]);

  const intervalPreviews = useMemo(() => {
    if (!activeCard) return null;
    return previewNextIntervals(
      activeCard.srs ?? undefined,
      activeCard.entry.id,
      todayIso
    );
  }, [activeCard, todayIso]);

  const resetPracticeTurnState = () => {
    setIsFlipped(false);
    setShowPhysicsHint(false);
    setQuizSelection(null);
    setQuizOutcome(null);
    setAnsweredCard(null);
    setAnsweredPeers(null);
    setTypedUsageInput('');
  };

  const handleSelectCard = (card: HydratedVocabCard) => {
    setSelectedCardId(card.entry.id);
    resetPracticeTurnState();
    setFeedbackBanner(null);
    onSyncScene(card.entry.scene);
  };

  const handleStep = (delta: number) => {
    if (visibleCards.length === 0) return;
    const nextIdx =
      (Math.max(0, activeIndex) + delta + visibleCards.length) % visibleCards.length;
    handleSelectCard(visibleCards[nextIdx]);
  };

  const handleFlip = () => {
    if (!activeCard) return;
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    onSyncScene(activeCard.entry.scene);
  };

  const handleRate = (rating: VocabSrsRating) => {
    if (!activeCard) return;
    const currentId = activeCard.entry.id;
    const remaining = visibleCards.filter((c) => c.entry.id !== currentId);
    const { awardedXp, nextDueLabel } = onRateCard(currentId, rating);

    onSyncScene(
      activeCard.entry.scene,
      rating === 'again' ? 'oops' : 'happy'
    );

    const xpText = awardedXp > 0 ? ` · +${awardedXp} XP` : '';
    setFeedbackBanner(
      `${activeCard.entry.word}: scheduled ${nextDueLabel.toLowerCase()}${xpText}`
    );
    resetPracticeTurnState();

    if (mode === 'due') {
      if (rating === 'again') {
        if (remaining.length > 0) {
          setSelectedCardId(remaining[0].entry.id);
        }
      } else if (remaining.length > 0) {
        setSelectedCardId(remaining[0].entry.id);
      } else {
        setSelectedCardId(null);
      }
    } else if (visibleCards.length > 1) {
      const nextIdx = (Math.max(0, activeIndex) + 1) % visibleCards.length;
      setSelectedCardId(visibleCards[nextIdx].entry.id);
    }
  };

  const handleSubmitPracticeAnswer = (
    selected: string,
    isCorrect: boolean,
    speakOnFinish?: string
  ) => {
    if (!activeCard || quizOutcome !== null) return;
    setAnsweredCard(activeCard);
    setAnsweredPeers(allHydrated);
    setQuizSelection(selected);
    setQuizOutcome(isCorrect ? 'correct' : 'wrong');
    const rating: VocabSrsRating = isCorrect ? 'good' : 'again';
    const { awardedXp, nextDueLabel } = onRateCard(activeCard.entry.id, rating);
    onSyncScene(
      practiceMode === 'clue-decode' && cluePrompt ? cluePrompt.scene : activeCard.entry.scene,
      isCorrect ? 'happy' : 'oops'
    );
    if (speakOnFinish) {
      onSpeak(speakOnFinish);
    }
    const xpText = awardedXp > 0 ? ` · +${awardedXp} XP` : '';
    setFeedbackBanner(
      isCorrect
        ? `${activeCard.entry.word}: nailed it (${nextDueLabel.toLowerCase()}${xpText})`
        : `${activeCard.entry.word}: queued for another look today`
    );
  };

  const handleAdvanceAfterQuiz = () => {
    if (!visibleCards.length) {
      resetPracticeTurnState();
      setSelectedCardId(null);
      return;
    }
    // In due-only mode a correct answer can remove the current card immediately.
    // Continue at the first remaining due card, without skipping it.
    const next = visibleCards[activeIndex < 0 ? 0 : (activeIndex + 1) % visibleCards.length];
    handleSelectCard(next);
  };

  return (
    <div className="space-y-4" data-testid="vocab-deck-view">
      {/* Header & Deck Stats */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToLessons}
            className="min-h-[36px] px-2.5 -ml-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Lessons
          </button>

          <button
            type="button"
            onClick={onToggleRussian}
            aria-pressed={progress.showRussian}
            className={`min-h-[36px] px-3 rounded-lg border text-xs font-semibold whitespace-nowrap transition-colors ${
              progress.showRussian
                ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-900 dark:text-emerald-300'
                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            RU {progress.showRussian ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-2.5">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              3D Flashcards · Spaced Repetition
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
              Vocabulary Deck
            </h1>
          </div>

          <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
            <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{stats.dueCount}</span> due
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{stats.unlockedCount}</span> in deck
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="font-bold text-emerald-700 dark:text-emerald-400">{stats.masteredCount}</span> mastered
          </p>
        </div>

        {/* Mode & Level Filters */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Vocabulary deck scope"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl"
          >
            {(
              [
                { id: 'due', label: `Due (${stats.dueCount})` },
                { id: 'unlocked', label: `Deck (${stats.unlockedCount})` },
                { id: 'all', label: `All (${stats.totalCatalogCount})` },
              ] as { id: DeckFilterMode; label: string }[]
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(tab.id);
                    setSelectedCardId(null);
                    resetPracticeTurnState();
                    setFeedbackBanner(null);
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap tabular-nums transition-colors ${
                    active
                      ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Filter cards by level"
            className="inline-flex items-center gap-1 bg-slate-100 dark:bg-[var(--surface-muted)] p-1 rounded-xl"
          >
            {(['all', 'A1-A2', 'B1-B2', 'C1-C2'] as CefrBucket[]).map((bucket) => {
              const active = cefrBucket === bucket;
              return (
                <button
                  key={bucket}
                  type="button"
                  onClick={() => {
                    setCefrBucket(bucket);
                    setSelectedCardId(null);
                    resetPracticeTurnState();
                  }}
                  aria-pressed={active}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  {bucket === 'all' ? 'All Levels' : bucket}
                </button>
              );
            })}
          </div>
        </div>

        {/* Practice Format Switcher */}
        <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Practice format"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl w-full sm:w-auto"
          >
            {PRACTICE_MODE_OPTIONS.map((opt) => {
              const active = practiceMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  data-testid={`vocab-practice-mode-${opt.id}`}
                  aria-selected={active}
                  onClick={() => {
                    setPracticeMode(opt.id);
                    resetPracticeTurnState();
                  }}
                  className={`flex-1 sm:flex-initial min-h-[34px] px-2.5 rounded-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] hidden sm:inline">
            {practiceMode === 'flashcards'
              ? 'Flip & grade spaced recall'
              : practiceMode === 'context-check'
                ? 'Choose exact meaning in scene'
                : practiceMode === 'clue-decode'
                  ? 'Decode roots, blocks & cues'
                  : 'Listen & complete in context'}
          </span>
        </div>
      </section>

      {feedbackBanner && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 px-4 py-2.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 flex items-center justify-between gap-2"
        >
          <span>{feedbackBanner}</span>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 shrink-0 tabular-nums">
            {stats.dueCount} left due
          </span>
        </div>
      )}

      {/* Interactive 3D Flashcard Stage OR Honest Empty / Caught-up State */}
      {activeCard ? (
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4">
          {/* Card Header Controls (outside flip button for clean HTML accessibility) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] truncate">
                <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">{activeCard.entry.level}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span>{activeCard.entry.partOfSpeech}</span>
                <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-500 dark:text-[var(--text-muted)]">From: {activeCard.entry.sourceLessonTitle}</span>
              </p>
              {activeCard.isChallenging && (
                <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 mt-0.5">
                  Challenging word · Prioritized from mistakes or lapses
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="vocab-physics-hint-toggle"
                aria-expanded={showPhysicsHint}
                onClick={() => setShowPhysicsHint((v) => !v)}
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  showPhysicsHint
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-300'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                Physics Hint / Why?
              </button>

              <button
                type="button"
                onClick={() =>
                  onSpeak(`${activeCard.entry.word}. ${activeCard.entry.example}`)
                }
                aria-label={`Hear pronunciation and example for ${activeCard.entry.word}`}
                className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Hear
              </button>

              <button
                type="button"
                onClick={() => onToggleSaveCard(activeCard.entry.id)}
                aria-pressed={Boolean(activeCard.srs?.savedManually)}
                aria-label={
                  activeCard.srs?.savedManually
                    ? `Remove ${activeCard.entry.word} bookmark`
                    : `Save ${activeCard.entry.word} to My Deck`
                }
                className={`min-h-[38px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                  activeCard.srs?.savedManually
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                {activeCard.srs?.savedManually ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    Save
                  </>
                )}
              </button>

              {onOpenDictionary && (
                <button
                  type="button"
                  data-testid="vocab-open-dictionary-btn"
                  onClick={() => onOpenDictionary(activeCard.entry.word)}
                  aria-label={`${t('dictionary.quickOpenBtn')}: ${activeCard.entry.word}`}
                  className="min-h-[38px] px-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-700 dark:text-[var(--text-secondary)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                >
                  <BookOpenText className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span className="hidden sm:inline">{t('nav.dictionary')}</span>
                </button>
              )}

              <div className="flex items-center border border-slate-200 dark:border-[var(--border-hairline)] rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Previous flashcard"
                  disabled={visibleCards.length <= 1}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] tabular-nums border-x border-slate-200 dark:border-[var(--border-hairline)]">
                  {activeIndex < 0 ? 'Reviewed' : `${activeIndex + 1}/${visibleCards.length}`}
                </span>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Next flashcard"
                  disabled={visibleCards.length <= 1}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-600 dark:text-[var(--text-muted)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Visual Memory Anchor Strip (Origin Context + 3D Scene Tag + Direct Return Link) */}
          {activeCard.memoryAnchor && (
            <div
              data-testid="vocab-memory-anchor-strip"
              className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/90 dark:border-[var(--border-hairline)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {activeCard.memoryAnchor.originMode === 'cinema' ? (
                  <Clapperboard className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : activeCard.memoryAnchor.originMode === 'town' ? (
                  <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : activeCard.memoryAnchor.originMode === 'detective' ? (
                  <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : activeCard.memoryAnchor.originMode === 'talk' ? (
                  <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Compass className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {activeCard.memoryAnchor.originLabel}
                    {activeCard.memoryAnchor.originDetail
                      ? ` · ${activeCard.memoryAnchor.originDetail}`
                      : ''}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] truncate">
                    Visual anchor: {activeCard.memoryAnchor.visualTag}
                    {progress.showRussian && activeCard.memoryAnchor.ruContext
                      ? ` · ${activeCard.memoryAnchor.ruContext}`
                      : ''}
                  </p>
                </div>
              </div>

              {activeAnchorBridge && onOpenWorldBridge && (
                <button
                  type="button"
                  data-testid="vocab-anchor-origin-btn"
                  onClick={() => onOpenWorldBridge(activeAnchorBridge)}
                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:border-emerald-400 text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                >
                  {activeAnchorBridge.label}
                  <ArrowUpRight className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                </button>
              )}
            </div>
          )}

          {showPhysicsHint && (
            <div
              data-testid="vocab-physics-hint-panel"
              className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-300 space-y-1.5"
            >
              {activeCard.entry.physicsCue ? (
                <div>
                  <p className="font-semibold">
                    <span className="text-amber-800 dark:text-amber-300 mr-1.5">3D Physics Cue:</span>
                    <InteractiveText
                      as="span"
                      text={activeCard.entry.physicsCue}
                      highlightTerms={[activeCard.entry.word]}
                      track={progress.track}
                      showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                      onSpeak={(word) => onSpeak(word)}
                    />
                  </p>
                  {!scaffolding.englishImmersionOnly && progress.showRussian && activeCard.entry.ruPhysicsCue && (
                    <p className="text-[11px] text-amber-900 dark:text-amber-300 italic mt-0.5">
                      {activeCard.entry.ruPhysicsCue}
                    </p>
                  )}
                </div>
              ) : (
                <p className="font-medium">
                  <InteractiveText
                    as="span"
                    text={activeCard.entry.memoryNote}
                    highlightTerms={[activeCard.entry.word]}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => onSpeak(word)}
                  />
                </p>
              )}
              {activeCard.entry.vectorFormula && (
                <p className="font-mono text-[11px] font-semibold bg-white/90 dark:bg-[var(--surface-card-alpha)] border border-amber-200 dark:border-amber-800/70 rounded-md px-2 py-1 inline-block text-slate-900 dark:text-[var(--text-primary)]">
                  {activeCard.entry.vectorFormula}
                </p>
              )}
              {activeCard.entry.contrastPair && (
                <p className="text-[11px] text-amber-900 dark:text-amber-300">
                  <span className="font-bold">Contrast: </span>
                  <InteractiveText
                    as="span"
                    text={activeCard.entry.contrastPair}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => onSpeak(word)}
                  />
                </p>
              )}
            </div>
          )}

          {/* MODE 1: 3D Perspective Interactive Flip Card */}
          {practiceMode === 'flashcards' && (
            <>
              <div className="flashcard-scene">
            <button
              type="button"
              onClick={handleFlip}
              aria-pressed={isFlipped}
              aria-label={`Flip 3D flashcard for ${activeCard.entry.word}`}
              data-testid="vocab-flashcard"
              data-flipped={String(isFlipped)}
              data-card-id={activeCard.entry.id}
              className="w-full text-left block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <div
                className={`flashcard-inner relative w-full min-h-[360px] sm:min-h-[380px] ${
                  isFlipped ? 'is-flipped' : ''
                } ${progress.reducedMotion ? 'reduced-motion' : ''}`}
              >
                {/* FRONT FACE */}
                <div
                  aria-hidden={isFlipped}
                  className={`flashcard-face absolute inset-0 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] border-b-4 border-b-slate-300 bg-white dark:bg-[var(--surface-card)] p-4 sm:p-6 flex flex-col justify-between overflow-y-auto ${
                    isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                      Front · Recall meaning
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {activeCard.nextDueLabel}
                    </span>
                  </div>

                  <div className="my-auto py-3 text-center space-y-2">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)]">
                      {activeCard.entry.word}
                    </h2>
                    <p className="font-mono text-xs sm:text-sm text-slate-500 dark:text-[var(--text-muted)]">
                      {activeCard.entry.phonetic}
                    </p>
                    {activeCard.entry.contrastPair && (
                      <p className="text-xs font-medium text-slate-600 dark:text-[var(--text-muted)] pt-1">
                        {activeCard.entry.contrastPair}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-[var(--border-subtle)] text-xs text-slate-500 dark:text-[var(--text-muted)]">
                    <span>
                      {activeCard.sources.length > 0
                        ? SOURCE_LABELS[activeCard.sources[0]]
                        : 'Curriculum word'}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap">
                      <RotateCw className="w-3.5 h-3.5 text-emerald-600" />
                      Tap card to flip
                    </span>
                  </div>
                </div>

                {/* BACK FACE */}
                <div
                  aria-hidden={!isFlipped}
                  className={`flashcard-face flashcard-face-back absolute inset-0 rounded-2xl border border-emerald-300 dark:border-emerald-700/80 border-b-4 border-b-emerald-400 bg-[#f3fbf7] dark:bg-emerald-950/40 p-3.5 sm:p-4 flex flex-col justify-between gap-1.5 overflow-y-auto ${
                    !isFlipped ? 'pointer-events-none' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs shrink-0">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300">
                      {activeCard.entry.word}
                    </span>
                    <span className="font-semibold text-slate-500 dark:text-[var(--text-muted)] inline-flex items-center gap-1 whitespace-nowrap">
                      <RotateCw className="w-3.5 h-3.5" />
                      Tap to flip back
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                        {activeCard.entry.meaning}
                      </p>
                      {progress.showRussian && (
                        <p className="text-xs font-medium text-emerald-900 dark:text-emerald-300 mt-0.5">
                          RU: {activeCard.entry.ruMeaning}
                        </p>
                      )}
                    </div>

                    {(activeCard.entry.physicsCue || activeCard.entry.vectorFormula) && (
                      <div className="rounded-xl bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 space-y-1">
                        {activeCard.entry.physicsCue && (
                          <div>
                            <p className="text-xs text-slate-800 dark:text-[var(--text-primary)] leading-snug">
                              <span className="font-bold text-emerald-800 dark:text-emerald-300 mr-1">
                                3D Physics Cue:
                              </span>
                              {activeCard.entry.physicsCue}
                            </p>
                            {progress.showRussian && activeCard.entry.ruPhysicsCue && (
                              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic mt-0.5">
                                {activeCard.entry.ruPhysicsCue}
                              </p>
                            )}
                          </div>
                        )}
                        {activeCard.entry.vectorFormula && (
                          <p className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[var(--text-primary)] bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-0.5 inline-block">
                            {activeCard.entry.vectorFormula}
                          </p>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-white dark:bg-[var(--surface-card)] border border-emerald-200 dark:border-emerald-800/70 px-3 py-2 space-y-1">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                        Example in scene
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-slate-800 dark:text-[var(--text-primary)] leading-snug">
                        “{activeCard.entry.example}”
                      </p>
                      {activeCard.entry.contrastPair && (
                        <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                          <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">Contrast: </span>
                          {activeCard.entry.contrastPair}
                        </p>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] pt-2 border-t border-emerald-200/70 leading-snug shrink-0">
                    <span className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">Memory cue: </span>
                    {activeCard.entry.memoryNote}
                  </p>
                </div>
              </div>
            </button>
          </div>

          {/* Spaced Repetition Grading Controls */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-[var(--text-secondary)]">
                Rate recall to schedule next review
              </span>
              <button
                type="button"
                onClick={() => onSyncScene(activeCard.entry.scene)}
                className="font-semibold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Play className="w-3 h-3 fill-current" />
                Replay 3D Cat
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                data-testid="srs-rate-again"
                onClick={() => handleRate('again')}
                className="min-h-[46px] px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 text-rose-900 dark:text-rose-300 text-xs font-semibold flex flex-col items-center justify-center transition-colors"
              >
                <span>Again</span>
                <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300 tabular-nums">
                  {intervalPreviews?.again ?? 'Today'}
                </span>
              </button>

              <button
                type="button"
                data-testid="srs-rate-hard"
                onClick={() => handleRate('hard')}
                className="min-h-[46px] px-3 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-900 dark:text-[var(--text-primary)] text-xs font-semibold flex flex-col items-center justify-center transition-colors"
              >
                <span>Hard</span>
                <span className="text-[11px] font-medium text-slate-600 dark:text-[var(--text-muted)] tabular-nums">
                  {intervalPreviews?.hard ?? '1d'}
                </span>
              </button>

              <button
                type="button"
                data-testid="srs-rate-good"
                onClick={() => handleRate('good')}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold flex flex-col items-center justify-center transition-colors"
              >
                <span>Good</span>
                <span className="text-[11px] font-semibold text-slate-800 dark:text-[var(--text-primary)] tabular-nums">
                  {intervalPreviews?.good ?? '1d'}
                </span>
              </button>

              <button
                type="button"
                data-testid="srs-rate-easy"
                onClick={() => handleRate('easy')}
                className="min-h-[46px] px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-950 dark:text-emerald-300 text-xs font-semibold flex flex-col items-center justify-center transition-colors"
              >
                <span>Easy</span>
                <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {intervalPreviews?.easy ?? '4d'}
                </span>
              </button>
            </div>
          </div>
            </>
          )}

          {/* MODE 2: Contextual Nuance & Meaning Check */}
          {practiceMode === 'context-check' && contextPrompt && (
            <div data-testid="vocab-practice-context" className="space-y-3.5">
              <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Context Check · {activeCard.entry.level}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSpeak(contextPrompt.speakText)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    Listen
                  </button>
                </div>
                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
                  “
                  <InteractiveText
                    as="span"
                    text={contextPrompt.sentenceDisplay}
                    sentenceRu={
                      !scaffolding.englishImmersionOnly && progress.showRussian
                        ? contextPrompt.ruPrompt
                        : undefined
                    }
                    highlightTerms={[activeCard.entry.word]}
                    track={progress.track}
                    showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                    onSpeak={(word) => onSpeak(word)}
                  />
                  ”
                </p>
                {!scaffolding.englishImmersionOnly && progress.showRussian && (
                  <p className="text-xs text-emerald-800 dark:text-emerald-300">{contextPrompt.ruPrompt}</p>
                )}
              </div>

              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {contextPrompt.questionPrompt}
              </p>

              <div className="grid grid-cols-1 gap-2">
                {contextPrompt.options.map((opt) => {
                  const answered = quizOutcome !== null;
                  const isCorrectOpt = opt === contextPrompt.correctAnswer;
                  const isPicked = quizSelection === opt;
                  let btnClass =
                    'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-emerald-400 hover:bg-emerald-50/40';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
                    } else if (isPicked) {
                      btnClass = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
                    } else {
                      btnClass = 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        handleSubmitPracticeAnswer(
                          opt,
                          isCorrectOpt,
                          contextPrompt.speakText
                        )
                      }
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors ${btnClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {quizOutcome && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
                      {quizOutcome === 'correct' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      {quizOutcome === 'correct' ? 'Spot on!' : 'Review again soon'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                      <InteractiveText
                        as="span"
                        text={contextPrompt.explanation}
                        sentenceRu={
                          !scaffolding.englishImmersionOnly && progress.showRussian
                            ? contextPrompt.ruExplanation
                            : undefined
                        }
                        highlightTerms={[activeCard.entry.word]}
                        track={progress.track}
                        showRussian={!scaffolding.englishImmersionOnly && progress.showRussian}
                        onSpeak={(word) => onSpeak(word)}
                      />
                    </p>
                    {!scaffolding.englishImmersionOnly && progress.showRussian && (
                      <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                        RU: {contextPrompt.ruExplanation}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="vocab-practice-next-btn"
                    onClick={handleAdvanceAfterQuiz}
                    className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Next Word
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Sleuthpawy Word-Block & Clue Decoder */}
          {practiceMode === 'clue-decode' && cluePrompt && (
            <div data-testid="vocab-practice-clue" className="space-y-3.5">
              <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                    <Puzzle className="w-3.5 h-3.5" />
                    {cluePrompt.strategyLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSpeak(cluePrompt.speakText)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    Hear
                  </button>
                </div>

                {/* Interactive Clue Blocks */}
                <div className="flex flex-wrap items-center gap-2">
                  {cluePrompt.blocks.map((blk, i) => (
                    <div
                      key={`${blk.text}-${i}`}
                      className={`rounded-xl border px-3 py-2 text-left ${
                        blk.kind === 'prefix'
                          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-300'
                          : blk.kind === 'suffix' || blk.kind === 'particle'
                            ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 text-sky-950'
                            : 'bg-white dark:bg-[var(--surface-card)] border-emerald-300 dark:border-emerald-700/80 text-slate-900 dark:text-[var(--text-primary)]'
                      }`}
                    >
                      <p className="font-mono text-sm font-bold">{blk.text}</p>
                      <p className="text-[10px] font-medium opacity-80">{blk.meaning}</p>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                  {cluePrompt.physicsHint}
                </p>
              </div>

              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                {cluePrompt.questionPrompt}
              </p>

              <div className="grid grid-cols-1 gap-2">
                {cluePrompt.options.map((opt) => {
                  const answered = quizOutcome !== null;
                  const isCorrectOpt = opt === cluePrompt.correctAnswer;
                  const isPicked = quizSelection === opt;
                  let btnClass =
                    'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)] hover:border-emerald-400 hover:bg-emerald-50/40';
                  if (answered) {
                    if (isCorrectOpt) {
                      btnClass = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
                    } else if (isPicked) {
                      btnClass = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
                    } else {
                      btnClass = 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]';
                    }
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={answered}
                      onClick={() =>
                        handleSubmitPracticeAnswer(
                          opt,
                          isCorrectOpt,
                          cluePrompt.speakText
                        )
                      }
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors ${btnClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {quizOutcome && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      {cluePrompt.clueFormula}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                      {cluePrompt.explanation}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="vocab-practice-next-btn"
                    onClick={handleAdvanceAfterQuiz}
                    className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Next Clue
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 4: Active Usage & Neural TTS Completion */}
          {practiceMode === 'active-usage' && usagePrompt && (
            <div data-testid="vocab-practice-usage" className="space-y-3.5">
              <div className="rounded-xl bg-slate-900 dark:bg-emerald-600 text-white p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6ED3A7]">
                    Active Usage · {usagePrompt.contextLabel}
                  </span>
                  <button
                    type="button"
                    data-testid="vocab-usage-listen-btn"
                    onClick={() => onSpeak(usagePrompt.speakText)}
                    className="min-h-[34px] px-3 rounded-lg bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Hear Full Sentence
                  </button>
                </div>

                <p className="font-display text-base sm:text-lg font-bold leading-relaxed">
                  {quizOutcome
                    ? usagePrompt.fullSentence
                    : usagePrompt.sentenceWithBlank}
                </p>

                <p className="text-xs text-emerald-200">
                  Meaning cue: {usagePrompt.ruTranslation}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800 dark:text-[var(--text-primary)]">
                  Tap the word/phrase that completes this scene naturally, or type it:
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {usagePrompt.choiceOptions.map((choice) => {
                    const answered = quizOutcome !== null;
                    const isCorrectChoice = checkTypedAnswer(
                      choice,
                      usagePrompt.correctChoice,
                      usagePrompt.acceptedAnswers
                    );
                    const isPicked = quizSelection === choice;
                    let btnClass =
                      'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:border-emerald-400 hover:bg-emerald-50/40';
                    if (answered) {
                      if (isCorrectChoice) {
                        btnClass = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
                      } else if (isPicked) {
                        btnClass = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
                      } else {
                        btnClass = 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]';
                      }
                    }
                    return (
                      <button
                        key={choice}
                        type="button"
                        disabled={answered}
                        onClick={() =>
                          handleSubmitPracticeAnswer(
                            choice,
                            isCorrectChoice,
                            usagePrompt.fullSentence
                          )
                        }
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold text-center transition-colors ${btnClass}`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>

                {!quizOutcome && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!typedUsageInput.trim()) return;
                      const right = checkTypedAnswer(
                        typedUsageInput,
                        usagePrompt.correctChoice,
                        usagePrompt.acceptedAnswers
                      );
                      handleSubmitPracticeAnswer(
                        typedUsageInput.trim(),
                        right,
                        usagePrompt.fullSentence
                      );
                    }}
                    className="flex items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={typedUsageInput}
                      onChange={(e) => setTypedUsageInput(e.target.value)}
                      placeholder="Or type the word / phrase..."
                      aria-label="Type target word or phrase"
                      className="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] focus:bg-white dark:focus:bg-[var(--surface-card)] text-sm text-slate-900 dark:text-[var(--text-primary)] focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      disabled={!typedUsageInput.trim()}
                      className="min-h-[42px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold whitespace-nowrap"
                    >
                      Check
                    </button>
                  </form>
                )}
              </div>

              {quizOutcome && (
                <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {quizOutcome === 'correct'
                        ? `Nice! “${usagePrompt.correctChoice}” locks right into the scene.`
                        : `Target fit: “${usagePrompt.correctChoice}”`}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">{usagePrompt.hintText}</p>
                  </div>
                  <button
                    type="button"
                    data-testid="vocab-practice-next-btn"
                    onClick={handleAdvanceAfterQuiz}
                    className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Next Prompt
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#e8f8f0] dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>

          {stats.unlockedCount === 0 ? (
            <>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  Your Vocabulary Deck grows as you learn
                </h2>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                  Complete lessons, solve Meowsleuth cases, or miss tricky questions to extract challenging words automatically. Want to start practicing right away?
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onSeedStarterDeck();
                    setMode('due');
                    setSelectedCardId(null);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 text-xs font-bold whitespace-nowrap transition-colors"
                >
                  Load 5 Starter Words
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('all');
                    setCefrBucket('all');
                    setSelectedCardId(null);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Browse All {stats.totalCatalogCount} Words
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {mode === 'due'
                    ? 'All due words reviewed for today'
                    : 'No cards match this level filter'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {mode === 'due'
                    ? 'Great recall session. Check My Deck to drill unlocked cards early or explore all levels.'
                    : 'Switch level filter back to All Levels or open the full curriculum word list.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('unlocked');
                    setCefrBucket('all');
                    setSelectedCardId(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
                >
                  Practice My Deck ({stats.unlockedCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('all');
                    setCefrBucket('all');
                    setSelectedCardId(null);
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-800 dark:text-[var(--text-primary)] text-xs font-semibold whitespace-nowrap"
                >
                  Browse All {stats.totalCatalogCount}
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Deck Queue List */}
      <section className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
            Deck Queue ({visibleCards.length})
          </h2>
          <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
            Tap any word to load its 3D scene
          </span>
        </div>

        {visibleCards.length === 0 ? (
          <p className="px-4 sm:px-5 py-4 text-xs text-slate-500 dark:text-[var(--text-muted)]">
            No cards in this view yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[var(--border-subtle)] max-h-[320px] overflow-y-auto">
            {visibleCards.map((card) => {
              const isSelected = activeCard?.entry.id === card.entry.id;
              return (
                <div
                  key={card.entry.id}
                  className={`px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    isSelected ? 'bg-emerald-50/70 dark:bg-emerald-950/40' : 'hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectCard(card)}
                    className="min-w-0 flex-1 text-left py-1"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                      {card.entry.word}
                      <span className="ml-2 font-medium text-slate-500 dark:text-[var(--text-muted)]">
                        {card.entry.level} · {card.entry.partOfSpeech}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] truncate mt-0.5 tabular-nums">
                      {card.isChallenging ? 'Challenging · ' : ''}
                      {card.nextDueLabel} · {card.entry.sourceLessonTitle}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleSaveCard(card.entry.id)}
                    aria-pressed={Boolean(card.srs?.savedManually)}
                    aria-label={
                      card.srs?.savedManually
                        ? `Remove ${card.entry.word} from My Deck`
                        : `Add ${card.entry.word} to My Deck`
                    }
                    className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                      card.srs?.savedManually
                        ? 'bg-white dark:bg-[var(--surface-card)] border-emerald-400 text-emerald-800 dark:text-emerald-300'
                        : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {card.srs?.savedManually ? 'Saved' : '+ Add'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
