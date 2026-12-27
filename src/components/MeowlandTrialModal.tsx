import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Coins,
  Gem,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { speakEnglishPhrase } from '../audio/soundEffects';
import { useI18n } from '../context/I18nContext';
import {
  ADVENTURE_BACKDROP_PRESET,
  ADVENTURE_MODAL_PANEL_PRESET,
  ADVENTURE_MOTION,
  ADVENTURE_TAP_PROPS,
  ADVENTURE_WRONG_SHUDDER_TRANSITION,
  getAdventureChipStaggerProps,
  restoreModalTriggerFocus,
} from '../engine/adventureMotion';
import {
  type MeowlandSanctuaryTrial,
  type MeowlandTrialId,
} from '../engine/meowlandTrialsEngine';
import type { PendingMilestoneChest, UserProgress } from '../types/learning';
import { InteractiveText } from './InteractiveText';
import { NumberTicker } from './NumberTicker';

export interface TrialRunSummary {
  cleared: boolean;
  stars: number;
  newlyCleared: boolean;
  awardedXp: number;
  awardedCoins: number;
  chestGranted: PendingMilestoneChest | null;
  dailyPatrolAwarded: boolean;
}

interface MeowlandTrialModalProps {
  trial: MeowlandSanctuaryTrial | null;
  progress: UserProgress;
  onClose: () => void;
  onCompleteTrialRun: (payload: {
    trialId: MeowlandTrialId;
    correctCount: number;
    missedStageIds: string[];
  }) => TrialRunSummary;
  onSpeak: (text: string) => void;
  onMeow: (mood?: 'friendly' | 'happy' | 'curious' | 'sleepy') => void;
}

export const MeowlandTrialModal: React.FC<MeowlandTrialModalProps> = ({
  trial,
  progress,
  onClose,
  onCompleteTrialRun,
  onSpeak,
  onMeow,
}) => {
  const { t } = useI18n();
  const [stageIdx, setStageIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedStageIds, setMissedStageIds] = useState<string[]>([]);
  const [slowMode, setSlowMode] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [summary, setSummary] = useState<TrialRunSummary | null>(null);
  const [wrongShudder, setWrongShudder] = useState(false);

  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const wasOpenRef = useRef(false);
  const reducedMotion = Boolean(progress.reducedMotion || progress.staticSceneMode);

  useEffect(() => {
    if (trial && !wasOpenRef.current) {
      wasOpenRef.current = true;
      previousFocusRef.current =
        typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
    } else if (!trial && wasOpenRef.current) {
      wasOpenRef.current = false;
      restoreModalTriggerFocus(previousFocusRef.current);
      previousFocusRef.current = null;
    }
  }, [trial]);

  useEffect(() => {
    if (!trial) return;
    setStageIdx(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setMissedStageIds([]);
    setAudioUnavailable(false);
    setSummary(null);
    setWrongShudder(false);
  }, [trial]);

  useEffect(() => {
    if (!trial) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [trial, onClose]);

  const currentStage = trial ? trial.stages[stageIdx] ?? trial.stages[0] : null;
  const bestStars = trial ? progress.meowlandProgress?.trialBestStars?.[trial.id] ?? 0 : 0;

  const triggerSpeakPhrase = async (phrase: string, slowOverride?: boolean) => {
    const ok = await speakEnglishPhrase(phrase, progress.voiceEnabled, {
      slow: slowOverride ?? slowMode,
      onUnavailable: () => setAudioUnavailable(true),
    });
    if (ok) {
      setAudioUnavailable(false);
    }
  };

  const handleSelectOption = (opt: string) => {
    if (!trial || !currentStage || selectedOption !== null) return;
    setSelectedOption(opt);
    const isCorrect = opt === currentStage.correctAnswer;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      onMeow('happy');
      void triggerSpeakPhrase(currentStage.audioPhrase);
    } else {
      if (!reducedMotion) {
        setWrongShudder(true);
        window.setTimeout(() => setWrongShudder(false), ADVENTURE_MOTION.wrongShudder.durationMs);
      }
      setMissedStageIds((prev) =>
        prev.includes(currentStage.id) ? prev : [...prev, currentStage.id]
      );
      onMeow('curious');
    }
  };

  const handleAdvance = () => {
    if (!trial || !currentStage || selectedOption === null) return;
    if (stageIdx < trial.stages.length - 1) {
      setStageIdx((prev) => prev + 1);
      setSelectedOption(null);
      return;
    }
    const res = onCompleteTrialRun({
      trialId: trial.id,
      correctCount,
      missedStageIds,
    });
    setSummary(res);
  };

  const handleRetry = () => {
    setStageIdx(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setMissedStageIds([]);
    setSummary(null);
    setWrongShudder(false);
  };

  return (
    <AnimatePresence>
      {trial && (
        <m.div
          key="meowland-trial-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="meowland-trial-title"
          data-testid="meowland-trial-modal"
          {...ADVENTURE_BACKDROP_PRESET}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <m.div
            key="meowland-trial-panel"
            {...ADVENTURE_MODAL_PANEL_PRESET}
            animate={
              wrongShudder && !reducedMotion
                ? {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    x: [...ADVENTURE_MOTION.wrongShudder.keyframesX],
                    transition: ADVENTURE_WRONG_SHUDDER_TRANSITION,
                  }
                : ADVENTURE_MODAL_PANEL_PRESET.animate
            }
            className="w-full max-w-2xl bg-white dark:bg-[var(--surface-card)] rounded-3xl border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl overflow-hidden flex flex-col max-h-full"
          >
            {/* Header */}
            <header className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8fbf9] dark:bg-[var(--stage-backdrop)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${trial.accentHex}20`,
                    borderColor: `${trial.accentHex}55`,
                    color: trial.accentHex,
                  }}
                >
                  <Gem className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-[var(--text-muted)]">
                      {t('meowland.trial.eyebrow')} · {trial.level}
                    </span>
                    {bestStars > 0 && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 text-[10px] font-bold text-amber-800 dark:text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                        {bestStars}/3
                      </span>
                    )}
                  </div>
                  <h2
                    id="meowland-trial-title"
                    className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] truncate"
                  >
                    {trial.title}
                  </h2>
                </div>
              </div>

              <m.button
                ref={closeButtonRef}
                type="button"
                data-testid="meowland-trial-close-btn"
                onClick={onClose}
                {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                aria-label={t('meowland.trial.closeAria')}
                className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </m.button>
            </header>

            {/* Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              {/* Stage Progress Strip */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 flex-1">
                  {trial.stages.map((st, idx) => {
                    const active = !summary && idx === stageIdx;
                    const passed = summary
                      ? !missedStageIds.includes(st.id)
                      : idx < stageIdx && !missedStageIds.includes(st.id);
                    const missed =
                      (summary !== null || idx < stageIdx) && missedStageIds.includes(st.id);
                    return (
                      <div
                        key={st.id}
                        className={`h-2 flex-1 rounded-full transition-colors ${
                          passed
                            ? 'bg-emerald-500'
                            : missed
                              ? 'bg-amber-400'
                              : active
                                ? 'bg-slate-900 dark:bg-sky-400'
                                : 'bg-slate-200 dark:bg-[var(--surface-muted)]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="text-[11px] font-bold text-slate-600 dark:text-[var(--text-muted)] whitespace-nowrap shrink-0 tabular-nums">
                  {summary
                    ? `${summary.stars}/3★`
                    : t('meowland.trial.stageLabel', {
                        current: stageIdx + 1,
                        total: trial.stages.length,
                      })}
                </span>
              </div>

              {!summary && currentStage && (
                <div className="space-y-3.5" key={`trial-stage-${currentStage.id}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {currentStage.chamberTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                        {currentStage.skillTag} · {currentStage.reviewTag}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <m.button
                        type="button"
                        data-testid="meowland-trial-audio-btn"
                        {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                        onClick={() => void triggerSpeakPhrase(currentStage.audioPhrase)}
                        className="h-9 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold text-emerald-900 dark:text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>{t('meowland.trial.listenBtn')}</span>
                      </m.button>
                      <m.button
                        type="button"
                        {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                        onClick={() => {
                          const nextSlow = !slowMode;
                          setSlowMode(nextSlow);
                          void triggerSpeakPhrase(currentStage.audioPhrase, nextSlow);
                        }}
                        className={`h-9 px-2.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 tabular-nums ${
                          slowMode
                            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)]'
                        }`}
                      >
                        {slowMode ? '0.78×' : '1.0×'}
                      </m.button>
                    </div>
                  </div>

                  {audioUnavailable && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{t('audio.unavailableNotice')}</span>
                    </p>
                  )}

                  {/* Strictly English Prompt */}
                  <div className="rounded-2xl bg-[#f8fbf9] dark:bg-[var(--stage-backdrop)] border border-slate-200 dark:border-[var(--border-hairline)] p-4 space-y-1.5">
                    <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                      <InteractiveText
                        text={currentStage.prompt}
                        showRussian={progress.showRussian}
                        sourceContext={{
                          originMode: 'town',
                          originLabel: `Meowland Trial · ${trial.title}`,
                          originDetail: currentStage.skillTag,
                          lessonId: currentStage.lessonId,
                        }}
                        onSpeak={onSpeak}
                        onMeow={() => onMeow('curious')}
                      />
                    </div>
                  </div>

                  {/* Strictly English Options (35ms stagger + 80ms press spring) */}
                  <div className="space-y-2">
                    {currentStage.options.map((opt, idx) => {
                      const picked = selectedOption === opt;
                      const isCorrect = opt === currentStage.correctAnswer;
                      const revealed = selectedOption !== null;
                      return (
                        <m.button
                          key={opt}
                          type="button"
                          data-testid={`meowland-trial-option-${idx}`}
                          disabled={revealed}
                          {...getAdventureChipStaggerProps(idx, reducedMotion)}
                          {...(reducedMotion || revealed ? {} : ADVENTURE_TAP_PROPS)}
                          onClick={() => handleSelectOption(opt)}
                          className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors flex items-center justify-between gap-2 ${
                            revealed && isCorrect
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : revealed && picked && !isCorrect
                                ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-300 dark:border-rose-800/70 text-rose-900 dark:text-rose-300'
                                : revealed
                                  ? 'bg-slate-50 dark:bg-[var(--surface-subtle)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]'
                                  : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-slate-900 dark:text-[var(--text-primary)]'
                          }`}
                        >
                          <span>{opt}</span>
                          {revealed && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-white" />
                          )}
                        </m.button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && (
                    <m.div
                      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      data-testid="meowland-trial-stage-feedback"
                      className={`rounded-2xl border p-3.5 space-y-2.5 text-xs ${
                        selectedOption === currentStage.correctAnswer
                          ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
                      }`}
                    >
                      <p className="leading-snug font-medium">{currentStage.coachingNote}</p>
                      <div className="flex justify-end">
                        <m.button
                          type="button"
                          data-testid="meowland-trial-next-btn"
                          {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                          onClick={handleAdvance}
                          className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
                        >
                          {stageIdx < trial.stages.length - 1
                            ? t('meowland.trial.nextBtn')
                            : t('meowland.trial.finishBtn')}
                        </m.button>
                      </div>
                    </m.div>
                  )}
                </div>
              )}

              {summary && (
                <m.div
                  initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  data-testid="meowland-trial-summary"
                  className="rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-[#f8fbf9] dark:bg-[var(--stage-backdrop)] p-5 space-y-4 text-center"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <Star
                        key={i}
                        className={`w-8 h-8 ${
                          i < summary.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
                      {summary.cleared
                        ? t('meowland.trial.summaryCleared')
                        : t('meowland.trial.summaryRetry')}
                    </h3>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 text-xs font-bold text-emerald-900 dark:text-emerald-300 whitespace-nowrap shrink-0 tabular-nums">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                        <NumberTicker
                          value={summary.awardedXp}
                          prefix="+"
                          suffix=" XP"
                          durationMs={360}
                          flashOnIncrease
                          reducedMotion={reducedMotion}
                        />
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 text-xs font-bold text-amber-900 dark:text-amber-300 whitespace-nowrap shrink-0 tabular-nums">
                        <Coins className="w-3.5 h-3.5 text-amber-500" />
                        <NumberTicker
                          value={summary.awardedCoins}
                          prefix="+"
                          durationMs={360}
                          flashOnIncrease
                          reducedMotion={reducedMotion}
                        />
                      </span>
                    </div>
                  </div>

                  {summary.chestGranted && (
                    <p className="text-xs font-bold text-indigo-900 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/70 rounded-xl px-3 py-2 inline-flex items-center gap-1.5">
                      <Award className="w-4 h-4 shrink-0" />
                      <span>
                        {t('meowland.trial.chestGranted', { kind: summary.chestGranted.kind })}
                      </span>
                    </p>
                  )}

                  {summary.dailyPatrolAwarded && (
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3 py-2">
                      {t('meowland.trial.patrolBonus')}
                    </p>
                  )}

                  {missedStageIds.length > 0 && (
                    <p className="text-xs text-amber-900 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2">
                      {t('meowland.trial.stumbleNote')}
                    </p>
                  )}

                  <div className="flex items-center justify-center gap-2 pt-1">
                    <m.button
                      type="button"
                      data-testid="meowland-trial-retry-btn"
                      {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                      onClick={handleRetry}
                      className="h-10 px-4 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('meowland.trial.retryBtn')}</span>
                    </m.button>
                    <m.button
                      type="button"
                      data-testid="meowland-trial-done-btn"
                      {...(reducedMotion ? {} : ADVENTURE_TAP_PROPS)}
                      onClick={onClose}
                      className="h-10 px-5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      {t('meowland.trial.doneBtn')}
                    </m.button>
                  </div>
                </m.div>
              )}
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
