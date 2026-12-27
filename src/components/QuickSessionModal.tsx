import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Coins,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { QUIET_BACKDROP_PRESET, QUIET_PANEL_TRANSITION } from '../engine/quietMotion';
import {
  buildQuickSessionItems,
  countDueStumbleItems,
  type QuickSessionQuestion,
  type StumbleRating,
} from '../engine/retentionEngine';
import {
  playCatMeow,
  playCorrectSound,
  playWrongSound,
  speakEnglish,
} from '../audio/soundEffects';
import type { StageReactionType } from '../three/CatStage';
import type { UserProgress } from '../types/learning';
import { createStudyAttemptGate, resolveQuickSessionRating } from '../engine/studyAttemptEngine';

const CatStage = lazy(() =>
  import('../three/CatStage').then((m) => ({ default: m.CatStage }))
);

interface QuickSessionModalProps {
  isOpen: boolean;
  progress: UserProgress;
  onClose: () => void;
  onCompleteSession: (payload: {
    outcomes: Array<{ reviewItemId?: string; rating: StumbleRating }>;
    correctCount: number;
    totalCount: number;
  }) => {
    awardedXp: number;
    awardedCoins: number;
    dailyGoalCoinsAwarded: number;
    dailyBonusClaimed: boolean;
  };
  onSpeak?: (text: string) => void;
}

export const QuickSessionModal: React.FC<QuickSessionModalProps> = ({
  isOpen,
  progress,
  onClose,
  onCompleteSession,
  onSpeak,
}) => {
  const { t } = useI18n();
  const actionGate = useRef(createStudyAttemptGate());
  const [items, setItems] = useState<QuickSessionQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [outcomes, setOutcomes] = useState<Array<{ reviewItemId?: string; rating: StumbleRating }>>(
    []
  );
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [summary, setSummary] = useState<{
    awardedXp: number;
    awardedCoins: number;
    dailyGoalCoinsAwarded: number;
    dailyBonusClaimed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    actionGate.current.reset();
    setItems(buildQuickSessionItems(progress));
    setCurrentIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setOutcomes([]);
    setSummary(null);
    setReactionType('happy');
    setReactionNonce((n) => n + 1);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const currentItem = items[currentIndex];
  const dueCount = countDueStumbleItems(progress);
  const isCorrect =
    Boolean(currentItem && selectedOption) &&
    selectedOption!.toLowerCase() === currentItem.correctAnswer.toLowerCase();

  const handleSelectOption = (option: string) => {
    if (!currentItem || selectedOption !== null || !actionGate.current.claim(`answer:${currentIndex}`)) return;
    setSelectedOption(option);
    const matched = option.toLowerCase() === currentItem.correctAnswer.toLowerCase();
    if (matched) {
      setCorrectCount((c) => c + 1);
      setReactionType('celebrate');
      setReactionNonce((n) => n + 1);
      playCorrectSound(progress.soundEnabled);
    } else {
      setReactionType('thinking');
      setReactionNonce((n) => n + 1);
      playWrongSound(progress.soundEnabled);
    }
    if (progress.voiceEnabled) {
      if (onSpeak) {
        onSpeak(currentItem.spokenSentence);
      } else {
        speakEnglish(currentItem.spokenSentence, true);
      }
    }
  };

  const handleAdvanceCard = (rating?: StumbleRating) => {
    if (!currentItem || selectedOption === null || !actionGate.current.claim(`advance:${currentIndex}`)) return;
    const resolvedRating = resolveQuickSessionRating(isCorrect, rating);
    const nextOutcomes = currentItem.reviewItemId
      ? [...outcomes, { reviewItemId: currentItem.reviewItemId, rating: resolvedRating }]
      : outcomes;
    const finalCorrect = correctCount;

    if (currentIndex < items.length - 1) {
      setOutcomes(nextOutcomes);
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setReactionType('happy');
      setReactionNonce((n) => n + 1);
      return;
    }

    const res = onCompleteSession({
      outcomes: nextOutcomes,
      correctCount: finalCorrect,
      totalCount: items.length,
    });
    setOutcomes(nextOutcomes);
    setSummary(res);
    setReactionType('celebrate');
    setReactionNonce((n) => n + 1);
    playCatMeow(progress.soundEnabled, 'happy');
  };

  const progressPct =
    items.length > 0
      ? Math.round(((summary ? items.length : currentIndex + (selectedOption ? 1 : 0)) / items.length) * 100)
      : 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="quick-session-modal-backdrop"
          data-testid="quick-session-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-session-heading"
          {...QUIET_BACKDROP_PRESET}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <m.div
            key="quick-session-modal-panel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={QUIET_PANEL_TRANSITION}
            className="w-full max-w-3xl max-h-full flex flex-col bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl overflow-hidden"
          >
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <Clock className="w-3.5 h-3.5" />
                {t('quickSession.title')}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                {dueCount > 0
                  ? t('quickSession.dueBadge', { count: dueCount })
                  : t('quickSession.caughtUp')}
              </span>
            </div>
            <h2
              id="quick-session-heading"
              className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5 truncate"
            >
              {summary
                ? t('quickSession.completeTitle')
                : t('quickSession.progressLabel', {
                    current: Math.min(currentIndex + 1, Math.max(1, items.length)),
                    total: Math.max(1, items.length),
                  })}
            </h2>
          </div>

          <button
            type="button"
            data-testid="quick-session-close-btn"
            onClick={onClose}
            aria-label={t('common.close')}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-slate-100 dark:bg-[var(--surface-muted)] w-full">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 min-h-0">
          {summary ? (
            <div data-testid="quick-session-summary" className="text-center space-y-5 py-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <Award className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('quickSession.completeTitle')}
                </h3>
                <p className="text-sm text-slate-600 dark:text-[var(--text-muted)]">{t('quickSession.completeDesc')}</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                <div className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">XP</p>
                  <p className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] tabular-nums mt-0.5">
                    +{summary.awardedXp}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/40 p-3">
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 justify-center">
                    <Coins className="w-3 h-3" />
                    Coins
                  </p>
                  <p className="font-display text-xl font-bold text-amber-950 dark:text-amber-300 tabular-nums mt-0.5">
                    +{summary.awardedCoins}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/40 p-3">
                  <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1 justify-center">
                    <Flame className="w-3 h-3" />
                    Accuracy
                  </p>
                  <p className="font-display text-xl font-bold text-emerald-950 dark:text-emerald-300 tabular-nums mt-0.5">
                    {correctCount}/{items.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="quick-session-done-btn"
                onClick={onClose}
                className="min-h-[44px] px-6 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
              >
                {t('quickSession.doneBtn')}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : currentItem ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              <div className="md:col-span-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/40 dark:bg-[#121820] overflow-hidden h-[210px] md:h-[290px]">
                <Suspense
                  fallback={
                    <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                      {t('common.loading3d')}
                    </div>
                  }
                >
                  <CatStage
                    scene={currentItem.scene}
                    catPersona={progress.activeCatPersona}
                    equippedOutfits={progress.equippedOutfitIds}
                    professorAccessories={progress.professorAccessories}
                    reducedMotion={progress.reducedMotion}
                    staticSceneMode={progress.staticSceneMode}
                    reactionNonce={reactionNonce}
                    reactionType={reactionType}
                    onCatTap={() => {
                      setReactionType('pet');
                      setReactionNonce((n) => n + 1);
                      playCatMeow(progress.soundEnabled, 'happy');
                    }}
                    className="h-full"
                  />
                </Suspense>
              </div>

              <div className="md:col-span-7 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:text-[var(--text-secondary)]">
                        <Sparkles className="w-3 h-3 text-emerald-600" />
                        {currentItem.sourceLabel}
                      </span>
                      {currentItem.hesitatedMs && currentItem.hesitatedMs >= 15_000 && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                          {t('stumble.hesitationTag', {
                            sec: Math.round(currentItem.hesitatedMs / 1000),
                          })}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSpeak
                          ? onSpeak(currentItem.spokenSentence)
                          : speakEnglish(currentItem.spokenSentence, true)
                      }
                      className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                      {t('common.listen')}
                    </button>
                  </div>

                  {/* Target English study question always stays strictly in English */}
                  <p
                    data-testid="quick-session-prompt"
                    className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug"
                  >
                    {currentItem.prompt}
                  </p>

                  <div className="grid grid-cols-1 gap-2">
                    {currentItem.options.map((opt) => {
                      const picked = selectedOption === opt;
                      const isAnswer =
                        opt.toLowerCase() === currentItem.correctAnswer.toLowerCase();
                      let style =
                        'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-900 dark:text-[var(--text-primary)]';
                      if (selectedOption !== null) {
                        if (isAnswer) {
                          style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-300';
                        } else if (picked) {
                          style = 'border-rose-400 bg-rose-50 dark:bg-rose-950/35 text-rose-950';
                        } else {
                          style = 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] text-slate-400 dark:text-[var(--text-subtle)]';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={selectedOption !== null}
                          data-testid={`quick-session-option-${opt.replace(/\s+/g, '-')}`}
                          onClick={() => handleSelectOption(opt)}
                          className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-sm font-semibold text-left transition-colors ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <div
                      data-testid="quick-session-feedback" role="status" aria-live="polite"
                      className={`rounded-xl border p-3 text-xs leading-relaxed ${
                        isCorrect
                          ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-300'
                          : 'border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-300'
                      }`}
                    >
                      <p className="font-bold flex items-center gap-1.5 mb-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        {isCorrect
                          ? t('lesson.feedbackCorrect')
                          : `${t('lesson.feedbackWrong')} · ${currentItem.correctAnswer}`}
                      </p>
                      <p>{currentItem.hint}</p>
                    </div>
                  )}
                </div>

                {selectedOption !== null && (
                  <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)]">
                    {currentItem.kind === 'stumble' && currentItem.reviewItemId ? (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          data-testid="quick-session-rate-again"
                          onClick={() => handleAdvanceCard('again')}
                          className="min-h-[44px] px-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-100 text-rose-900 dark:text-rose-300 text-xs font-bold inline-flex items-center justify-center gap-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {t('quickSession.rateAgain')}
                        </button>
                        <button
                          type="button"
                          data-testid="quick-session-rate-good"
                          disabled={!isCorrect}
                          onClick={() => handleAdvanceCard('good')}
                          className="min-h-[44px] px-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-900 dark:text-emerald-300 text-xs font-bold disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {t('quickSession.rateGood')}
                        </button>
                        <button
                          type="button"
                          data-testid="quick-session-rate-easy"
                          disabled={!isCorrect}
                          onClick={() => handleAdvanceCard('easy')}
                          className="min-h-[44px] px-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          {t('quickSession.rateEasy')}
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          data-testid="quick-session-next-btn"
                          onClick={() => handleAdvanceCard()}
                          className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-1.5"
                        >
                          {currentIndex < items.length - 1
                            ? t('first60s.nextPrompt')
                            : t('lesson.finishLesson')}
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
