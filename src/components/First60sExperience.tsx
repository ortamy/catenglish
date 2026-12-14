import React, { Suspense, lazy, useState } from 'react';
import { ArrowRight, CheckCircle2, Coins, Sparkles, Volume2, X } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import {
  type CalibrationTrackLevel,
  FIRST_60S_PROMPTS_BY_LEVEL,
} from '../engine/retentionEngine';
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
  onComplete: (payload: {
    calibratedLevel: CalibrationTrackLevel;
    selectedPromptsCount: number;
    skipped: boolean;
  }) => void;
}

export const First60sExperience: React.FC<First60sExperienceProps> = ({
  progress,
  onComplete,
}) => {
  const { t } = useI18n();
  const [calibratedLevel, setCalibratedLevel] = useState<CalibrationTrackLevel>(
    progress.preferredCefrLevel === 'B1+' ? 'B1-B2' : 'A1'
  );
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answeredIds, setAnsweredIds] = useState<string[]>([]);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');

  const prompts = FIRST_60S_PROMPTS_BY_LEVEL[calibratedLevel];
  const currentPrompt = prompts[stepIndex] ?? prompts[0];
  const isCorrectPick =
    selectedOption !== null &&
    selectedOption.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();

  const activeScene =
    (selectedOption && currentPrompt.contrastScenes[selectedOption]) || currentPrompt.scene;

  const handleSwitchLevel = (nextLevel: CalibrationTrackLevel) => {
    setCalibratedLevel(nextLevel);
    setStepIndex(0);
    setSelectedOption(null);
    setReactionType('thinking');
    setReactionNonce((n) => n + 1);
  };

  const handlePickOption = (option: string) => {
    setSelectedOption(option);
    const correct = option.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();
    if (!answeredIds.includes(currentPrompt.id)) {
      setAnsweredIds((prev) => [...prev, currentPrompt.id]);
    }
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
      return;
    }
    onComplete({
      calibratedLevel,
      selectedPromptsCount: Math.max(1, answeredIds.length),
      skipped: false,
    });
  };

  return (
    <section
      data-testid="first60s-onboarding-section"
      aria-label={t('first60s.title')}
      className="rounded-3xl border border-emerald-200 bg-white shadow-sm p-4 sm:p-6 space-y-4"
    >
      {/* Header + Calibration Level Toggle + Skip */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('first60s.badge')}</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {t('first60s.title')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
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
          className="self-start min-h-[40px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5 shrink-0"
        >
          <X className="w-3.5 h-3.5" />
          {t('first60s.skip')}
        </button>
      </div>

      {/* Live A1 vs B1-B2 Level Calibration Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5">
        <div className="grid grid-cols-2 gap-1.5 w-full sm:w-auto">
          <button
            type="button"
            data-testid="first60s-level-a1"
            onClick={() => handleSwitchLevel('A1')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors ${
              calibratedLevel === 'A1'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('first60s.levelA1')}
          </button>
          <button
            type="button"
            data-testid="first60s-level-b1b2"
            onClick={() => handleSwitchLevel('B1-B2')}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold transition-colors ${
              calibratedLevel === 'B1-B2'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {t('first60s.levelB1B2')}
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 px-1">
          <span>
            {t('first60s.stepProgress', { step: stepIndex + 1, total: prompts.length })}
          </span>
          <span className="text-amber-700 inline-flex items-center gap-1 font-bold">
            <Coins className="w-3.5 h-3.5 text-amber-600" />
            +25
          </span>
        </div>
      </div>

      {/* Split 3D Micro-Scene + Interactive Prompt */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-slate-50/40 overflow-hidden min-h-[260px] sm:min-h-[300px]">
          <Suspense
            fallback={
              <div className="h-[260px] sm:h-[300px] flex items-center justify-center text-xs font-semibold text-slate-500">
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
              onCatTap={() => {
                setReactionType('pet');
                setReactionNonce((n) => n + 1);
                playCatMeow(progress.soundEnabled, 'happy');
              }}
              className="h-[260px] sm:h-[300px]"
            />
          </Suspense>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                {currentPrompt.title}
              </span>
              <button
                type="button"
                onClick={() => speakEnglish(currentPrompt.spokenSentence, true)}
                className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                {t('common.listen')}
              </button>
            </div>

            {/* Target English study prompt always stays strictly in English */}
            <p className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {currentPrompt.prompt}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentPrompt.options.map((opt) => {
                const picked = selectedOption === opt;
                const isAnswer = opt.toLowerCase() === currentPrompt.correctAnswer.toLowerCase();
                let btnStyle =
                  'border-slate-200 bg-slate-50/70 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-900';
                if (picked && isAnswer) {
                  btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                } else if (picked && !isAnswer) {
                  btnStyle = 'border-amber-400 bg-amber-50 text-amber-950';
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
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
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

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">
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
