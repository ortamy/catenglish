import { isAdvancedPreference } from '../engine/preferredLevel.ts';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Coins, Gauge, Sparkles, Volume2, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { trackProductEvent } from '../engine/productAnalytics';
import {
  type CalibrationTrackLevel,
  FIRST_60S_PROMPTS_BY_LEVEL,
} from '../engine/retentionEngine';
import type { SlowMoPlaybackRate, SlowMoSpeedPreset } from '../engine/slowMoPhysicsEngine';
import {
  playCatMeow,
  playCorrectSound,
  playWrongSound,
  speakEnglish,
} from '../audio/soundEffects';
import type { StageReactionType } from '../three/CatStage';
import type { UserProgress } from '../types/learning';

const CatStage = lazy(() =>
  import('../three/CatStage').then((m) => ({ default: m.CatStage }))
);

interface First60sExperienceProps {
  progress: UserProgress;
  variant?: 'hero' | 'card';
  controlledLevel?: CalibrationTrackLevel;
  onLevelChange?: (level: CalibrationTrackLevel) => void;
  onPrimaryCtaClick?: () => void;
  onSkipToDashboard?: () => void;
  onComplete: (payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped: boolean;
  }) => void;
}

export const First60sExperience: React.FC<First60sExperienceProps> = ({
  progress,
  variant = 'card',
  controlledLevel,
  onLevelChange,
  onPrimaryCtaClick,
  onSkipToDashboard,
  onComplete,
}) => {
  const { scaffolding, t } = useI18n();
  const [internalLevel, setInternalLevel] = useState<CalibrationTrackLevel>(
    isAdvancedPreference(progress.preferredCefrLevel) ? 'B1-B2' : 'A1'
  );
  const calibratedLevel = controlledLevel ?? internalLevel;
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [slowMoEnabled, setSlowMoEnabled] = useState(false);
  const [slowMoSpeed, setSlowMoSpeed] = useState<SlowMoSpeedPreset>(0.5);
  const startedTrackedRef = useRef(false);

  useEffect(() => {
    if (startedTrackedRef.current) return;
    startedTrackedRef.current = true;
    trackProductEvent('warmup_started', {
      level: calibratedLevel,
    });
  }, [calibratedLevel]);

  const prompts = FIRST_60S_PROMPTS_BY_LEVEL[calibratedLevel];
  const currentPrompt = prompts[stepIndex] ?? prompts[0];
  const isCorrectPick =
    selectedOption !== null &&
    selectedOption.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();

  const activeScene =
    (selectedOption && currentPrompt.contrastScenes[selectedOption]) || currentPrompt.scene;
  const effectivePlaybackRate: SlowMoPlaybackRate = slowMoEnabled ? slowMoSpeed : 1;

  const handleSwitchLevel = (nextLevel: CalibrationTrackLevel) => {
    setInternalLevel(nextLevel);
    onLevelChange?.(nextLevel);
    setStepIndex(0);
    setSelectedOption(null);
    setReactionType('thinking');
    setReactionNonce((n) => n + 1);
    setReplayNonce((n) => n + 1);
  };

  const handleToggleSlowMo = () => {
    setSlowMoEnabled((prev) => {
      const next = !prev;
      if (next) {
        setReplayNonce((n) => n + 1);
      }
      return next;
    });
  };

  const handleChangePlaybackRate = (rate: SlowMoPlaybackRate) => {
    if (rate === 1) {
      setSlowMoEnabled(false);
    } else {
      setSlowMoEnabled(true);
      setSlowMoSpeed(rate);
      setReplayNonce((n) => n + 1);
    }
  };

  const handlePickOption = (option: string) => {
    setSelectedOption(option);
    const correct = option.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();
    if (!answeredIds.includes(currentPrompt.id)) {
      setAnsweredIds((prev) => [...prev, currentPrompt.id]);
    }
    setReplayNonce((n) => n + 1);
    if (correct) {
      setReactionType('celebrate');
      setReactionNonce((n) => n + 1);
      playCorrectSound(progress.soundEnabled);
      speakEnglish(currentPrompt.spokenSentence, progress.voiceEnabled);
    } else {
      setReactionType('thinking');
      setReactionNonce((n) => n + 1);
      playWrongSound(progress.soundEnabled);
    }
  };

  const handleNextOrFinish = () => {
    if (stepIndex < prompts.length - 1) {
      setStepIndex((i) => i + 1);
      setSelectedOption(null);
      setReactionType('happy');
      setReactionNonce((n) => n + 1);
      setReplayNonce((n) => n + 1);
      return;
    }
    const promptsCount = Math.max(1, answeredIds.length);
    trackProductEvent('warmup_completed', {
      level: calibratedLevel,
      promptsCount,
    });
    onComplete({
      calibratedLevel,
      selectedPromptsCount: promptsCount,
      skipped: false,
    });
  };

  const isHero = variant === 'hero';

  return (
    <section
      data-testid="first60s-onboarding-section"
      aria-label={t('first60s.title')}
      className="rounded-3xl border border-emerald-200 dark:border-emerald-800/70 bg-white dark:bg-[var(--surface-card)] shadow-sm p-4 sm:p-6 space-y-4"
    >
      {/* Header: Hero Packaging vs Card Replay */}
      {isHero ? (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-100 dark:border-[var(--border-subtle)]">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>No Grammar Tables · 3D Cause &amp; Effect</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-[var(--text-primary)] leading-[1.1]">
              {t('first60s.title')}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
              Watch the cat move <strong>in</strong> a box or <strong>on</strong> a table in live 3D, listen to native English, and test Slow-Mo physics.
            </p>
          </div>

          <div className="flex flex-col items-stretch sm:items-start lg:items-end gap-2 shrink-0">
            {onSkipToDashboard && (
              <button
                type="button"
                data-testid="landing-skip-dashboard"
                onClick={onSkipToDashboard}
                className="min-h-[36px] px-2 text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] hover:text-emerald-700 transition-colors self-center lg:self-end focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 rounded-lg whitespace-nowrap"
              >
                {t('landing.skipToDashboard')} →
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('first60s.badge')}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {t('first60s.title')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[var(--text-muted)] max-w-2xl">
              {t('first60s.subtitle')}
            </p>
          </div>

          <button
            type="button"
            data-testid="first60s-skip-btn"
            onClick={() =>
              onComplete({
                calibratedLevel,
                selectedPromptsCount: answeredIds.length,
                skipped: true,
              })
            }
            className="self-start min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1.5 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            {t('first60s.skip')}
          </button>
        </div>
      )}

      {/* Live A1 vs B1-B2 Level Calibration Toggle + Step Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] p-2.5">
        <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            data-testid="first60s-level-a1"
            onClick={() => handleSwitchLevel('A1')}
            aria-pressed={calibratedLevel === 'A1'}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors ${
              calibratedLevel === 'A1'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
            }`}
          >
            {t('first60s.levelA1')}
          </button>
          <button
            type="button"
            data-testid="first60s-level-b1b2"
            onClick={() => handleSwitchLevel('B1-B2')}
            aria-pressed={calibratedLevel === 'B1-B2'}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors ${
              calibratedLevel === 'B1-B2'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                : 'bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
            }`}
          >
            {t('first60s.levelB1B2')}
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] px-1">
          <span>
            {t('first60s.stepProgress', { step: stepIndex + 1, total: prompts.length })}
          </span>
          {!isHero && (
            <span className="text-amber-700 dark:text-amber-400 inline-flex items-center gap-1 font-bold">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              +25
            </span>
          )}
        </div>
      </div>

      {/* Split 3D Micro-Scene + Interactive Prompt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/40 dark:bg-[#121820] overflow-hidden min-h-[240px] sm:min-h-[300px]">
          <Suspense
            fallback={
              <div className="h-[240px] sm:h-[300px] flex items-center justify-center text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)]">
                {t('common.loading3d')}
              </div>
            }
          >
            <CatStage
              scene={activeScene}
              catPersona={progress.activeCatPersona}
              equippedOutfits={progress.equippedOutfitIds}
              professorAccessories={progress.professorAccessories}
              reducedMotion={progress.reducedMotion}
              staticSceneMode={progress.staticSceneMode}
              reactionNonce={reactionNonce}
              reactionType={reactionType}
              replayNonce={replayNonce}
              slowMoActive={slowMoEnabled}
              playbackRate={effectivePlaybackRate}
              onToggleSlowMo={handleToggleSlowMo}
              onChangePlaybackRate={handleChangePlaybackRate}
              onReplay={() => setReplayNonce((n) => n + 1)}
              onCatTap={() => {
                setReactionType('pet');
                setReactionNonce((n) => n + 1);
                playCatMeow(progress.soundEnabled, 'happy');
              }}
              className="h-[240px] sm:h-[300px]"
            />
          </Suspense>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                {currentPrompt.title}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="first60s-slowmo-toggle"
                  onClick={handleToggleSlowMo}
                  aria-pressed={slowMoEnabled}
                  className={`min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                    slowMoEnabled
                      ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)]'
                  }`}
                >
                  <Gauge className="w-3.5 h-3.5 shrink-0" />
                  <span>{slowMoEnabled ? `Slow-Mo ${slowMoSpeed}x` : 'Slow-Mo'}</span>
                </button>
                <button
                  type="button"
                  data-testid="first60s-listen-btn"
                  onClick={() => speakEnglish(currentPrompt.spokenSentence, true)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                  {t('common.listen')}
                </button>
              </div>
            </div>

            {/* Target English study prompt always stays strictly in English */}
            <div className="space-y-1">
              <p className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-[var(--text-primary)] leading-snug">
                {currentPrompt.prompt}
              </p>
              {currentPrompt.ruPromptHint && !scaffolding.englishImmersionOnly && (
                <p
                  data-testid="first60s-ru-hint"
                  className="text-xs font-medium text-emerald-800 dark:text-emerald-300 leading-snug"
                >
                  {currentPrompt.ruPromptHint}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentPrompt.options.map((opt) => {
                const picked = selectedOption === opt;
                const isAnswer = opt.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();
                let btnStyle =
                  'border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-900 dark:text-[var(--text-primary)]';
                if (picked && isAnswer) {
                  btnStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-300';
                } else if (picked && !isAnswer) {
                  btnStyle = 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-300';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    data-testid={`first60s-option-${opt.replace(/\s+/g, '-')}`}
                    onClick={() => handlePickOption(opt)}
                    className={`min-h-[44px] px-4 py-2.5 rounded-xl border-2 text-sm font-bold text-left transition-colors ${btnStyle}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selectedOption && (
              <div
                data-testid="first60s-feedback"
                className={`rounded-xl border p-3 text-xs leading-relaxed ${
                  isCorrectPick
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/45 text-emerald-950 dark:text-emerald-300'
                    : 'border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-300'
                }`}
              >
                <p className="font-bold flex items-center gap-1.5 mb-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {isCorrectPick
                    ? currentPrompt.spokenSentence
                    : activeScene.caption}
                </p>
                <p>{currentPrompt.coachingHint}</p>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
              {t('first60s.levelUpdated', {
                level: calibratedLevel === 'A1' ? 'A1' : 'B1–B2',
              })}
            </span>
            <button
              type="button"
              data-testid="first60s-continue-btn"
              onClick={handleNextOrFinish}
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              {stepIndex < prompts.length - 1 ? t('first60s.nextPrompt') : t('first60s.finishCta')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

