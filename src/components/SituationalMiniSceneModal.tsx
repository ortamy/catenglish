import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  MessageSquare,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  playCatMeow,
  playCorrectSound,
  playWrongSound,
  speakEnglishPhrase,
} from '../audio/soundEffects';
import { useI18n } from '../context/I18nContext';
import {
  SITUATIONAL_MINI_SCENES,
  type SituationalMiniScene,
  type SituationalTurnOption,
} from '../engine/situationalEngine';
import type { StageReactionType } from '../three/CatStage';
import type { UserProgress } from '../types/learning';

const CatStage = lazy(() =>
  import('../three/CatStage').then((m) => ({ default: m.CatStage }))
);

interface SituationalMiniSceneModalProps {
  isOpen: boolean;
  progress: UserProgress;
  onClose: () => void;
  onCompleteScene: (payload: {
    sceneId: string;
    correctCount: number;
    totalTurns: number;
  }) => {
    awardedXp: number;
    awardedCoins: number;
    alreadyCompleted: boolean;
  };
}

export const SituationalMiniSceneModal: React.FC<SituationalMiniSceneModalProps> = ({
  isOpen,
  progress,
  onClose,
  onCompleteScene,
}) => {
  const { t } = useI18n();
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    SITUATIONAL_MINI_SCENES[0].id
  );
  const [turnIndex, setTurnIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [slowMode, setSlowMode] = useState(false);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [summary, setSummary] = useState<{
    awardedXp: number;
    awardedCoins: number;
    alreadyCompleted: boolean;
  } | null>(null);

  const completedIds = progress.completedMiniSceneIds ?? [];
  const activeScene: SituationalMiniScene =
    SITUATIONAL_MINI_SCENES.find((s) => s.id === selectedSceneId) ??
    SITUATIONAL_MINI_SCENES[0];
  const currentTurn = activeScene.turns[turnIndex];

  useEffect(() => {
    if (!isOpen) return;
    setTurnIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setSummary(null);
    setAudioUnavailable(false);
    setReactionType('happy');
    setReactionNonce((n) => n + 1);
  }, [isOpen, selectedSceneId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const triggerSpeak = async (phrase: string, slowOverride?: boolean) => {
    const ok = await speakEnglishPhrase(phrase, progress.voiceEnabled, {
      slow: slowOverride ?? slowMode,
      onUnavailable: () => setAudioUnavailable(true),
    });
    if (ok) {
      setAudioUnavailable(false);
    }
  };

  const naturalOpt =
    currentTurn?.options.find((o) => o.isNatural) ?? currentTurn?.options[0] ?? null;
  const selectedOpt =
    currentTurn?.options.find((o) => o.id === selectedOption) ?? null;
  const isCorrect = Boolean(selectedOpt?.isNatural);

  const handleSelectOption = (option: SituationalTurnOption) => {
    if (!currentTurn || selectedOption !== null) return;
    setSelectedOption(option.id);
    if (option.isNatural) {
      setCorrectCount((c) => c + 1);
      setReactionType(option.reaction);
      setReactionNonce((n) => n + 1);
      playCorrectSound(progress.soundEnabled);
    } else {
      setReactionType(option.reaction);
      setReactionNonce((n) => n + 1);
      playWrongSound(progress.soundEnabled);
    }
    if (progress.voiceEnabled && naturalOpt) {
      void triggerSpeak(naturalOpt.text);
    }
  };

  const handleAdvanceTurn = () => {
    if (!currentTurn) return;
    if (turnIndex < activeScene.turns.length - 1) {
      setTurnIndex((i) => i + 1);
      setSelectedOption(null);
      setReactionType('happy');
      setReactionNonce((n) => n + 1);
      return;
    }

    const res = onCompleteScene({
      sceneId: activeScene.id,
      correctCount,
      totalTurns: activeScene.turns.length,
    });
    setSummary(res);
    setReactionType('celebrate');
    setReactionNonce((n) => n + 1);
    playCatMeow(progress.soundEnabled, 'happy');
  };

  const progressPct = Math.round(
    ((summary
      ? activeScene.turns.length
      : turnIndex + (selectedOption !== null ? 1 : 0)) /
      Math.max(1, activeScene.turns.length)) *
      100
  );

  return (
    <div
      data-testid="mini-scenes-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mini-scenes-heading"
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden my-auto">
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 uppercase tracking-wider text-emerald-700">
                  <MessageSquare className="w-3.5 h-3.5" />
                  {t('miniScenes.badge')}
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500 tabular-nums">
                  {t('miniScenes.completedCount', {
                    done: completedIds.length,
                    total: SITUATIONAL_MINI_SCENES.length,
                  })}
                </span>
              </div>
              <h2
                id="mini-scenes-heading"
                className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-0.5 truncate"
              >
                {t('miniScenes.title')}
              </h2>
              <p className="text-xs text-slate-600">{t('miniScenes.subtitle')}</p>
            </div>

            <button
              type="button"
              data-testid="mini-scenes-close-btn"
              onClick={onClose}
              aria-label={t('common.close')}
              className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 4 Scene Selector Tabs */}
          <div
            role="tablist"
            aria-label={t('miniScenes.badge')}
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {SITUATIONAL_MINI_SCENES.map((scene) => {
              const active = scene.id === activeScene.id;
              const cleared = completedIds.includes(scene.id);
              return (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`mini-scene-tab-${scene.id}`}
                  onClick={() => setSelectedSceneId(scene.id)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                    <span className="text-emerald-700">{scene.level}</span>
                    {cleared && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs font-bold truncate mt-0.5">{scene.title}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-slate-100 w-full">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-6">
          {summary ? (
            <div data-testid="mini-scene-summary" className="text-center space-y-5 py-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Award className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-2xl font-bold text-slate-900">
                  {t('miniScenes.completeTitle')}
                </h3>
                <p className="text-sm text-slate-600">{t('miniScenes.completeDesc')}</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-semibold text-slate-500">XP</p>
                  <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    +{summary.awardedXp}
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3">
                  <p className="text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1 justify-center">
                    <Coins className="w-3 h-3" />
                    Coins
                  </p>
                  <p className="font-display text-xl font-bold text-amber-950 tabular-nums mt-0.5">
                    +{summary.awardedCoins}
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3">
                  <p className="text-[11px] font-semibold text-emerald-800">Turns</p>
                  <p className="font-display text-xl font-bold text-emerald-950 tabular-nums mt-0.5">
                    {correctCount}/{activeScene.turns.length}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  {t('quickSession.doneBtn')}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : currentTurn ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
              <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-slate-50/40 overflow-hidden h-[220px] md:h-[320px]">
                <Suspense
                  fallback={
                    <div className="h-full flex items-center justify-center text-xs font-semibold text-slate-500">
                      {t('common.loading3d')}
                    </div>
                  }
                >
                  <CatStage
                    scene={currentTurn.scene}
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
                    <span className="text-xs font-bold text-emerald-800 tabular-nums">
                      {activeScene.settingLabel} ·{' '}
                      {t('miniScenes.turnProgress', {
                        current: turnIndex + 1,
                        total: activeScene.turns.length,
                      })}
                    </span>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="mini-scene-slow-toggle"
                        aria-pressed={slowMode}
                        onClick={() => setSlowMode((s) => !s)}
                        className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-bold transition-colors ${
                          slowMode
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        {slowMode ? t('audio.slowSpeed') : t('audio.normalSpeed')}
                      </button>

                      <button
                        type="button"
                        data-testid="mini-scene-listen-btn"
                        onClick={() => void triggerSpeak(currentTurn.partnerLine)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                        {t('common.listen')}
                      </button>
                    </div>
                  </div>

                  {audioUnavailable && (
                    <div
                      role="status"
                      data-testid="audio-unavailable-notice"
                      className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-center gap-2"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-700" />
                      <span>{t('audio.unavailableNotice')}</span>
                    </div>
                  )}

                  {/* Strictly English Partner Line */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {currentTurn.partnerRole}
                    </p>
                    <p
                      data-testid="mini-scene-partner-line"
                      className="font-display text-base sm:text-lg font-bold text-slate-900 leading-snug"
                    >
                      “{currentTurn.partnerLine}”
                    </p>
                  </div>

                  {/* Strictly English Response Options */}
                  <div className="grid grid-cols-1 gap-2">
                    {currentTurn.options.map((opt) => {
                      const picked = selectedOption === opt.id;
                      const isNatural = opt.isNatural;
                      let style =
                        'border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-900';
                      if (selectedOption !== null) {
                        if (isNatural) {
                          style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                        } else if (picked) {
                          style = 'border-rose-400 bg-rose-50 text-rose-950';
                        } else {
                          style = 'border-slate-200 bg-slate-50 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={selectedOption !== null}
                          data-testid={`mini-scene-option-${opt.id}`}
                          onClick={() => handleSelectOption(opt)}
                          className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-sm font-semibold text-left transition-colors ${style}`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>

                  {selectedOption !== null && naturalOpt && (
                    <div
                      data-testid="mini-scene-feedback"
                      className={`rounded-xl border p-3 text-xs leading-relaxed ${
                        isCorrect
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-amber-200 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <p className="font-bold flex items-center gap-1.5 mb-0.5">
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                        {isCorrect
                          ? t('miniScenes.naturalChoice')
                          : `${t('miniScenes.tryDifferentPhrasing')}: "${naturalOpt.text}"`}
                      </p>
                      <p>{selectedOpt?.coachingNote ?? naturalOpt.coachingNote}</p>
                    </div>
                  )}
                </div>

                {selectedOption !== null && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button
                      type="button"
                      data-testid="mini-scene-next-btn"
                      onClick={handleAdvanceTurn}
                      className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-1.5"
                    >
                      {turnIndex < activeScene.turns.length - 1
                        ? t('first60s.nextPrompt')
                        : t('lesson.finishLesson')}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
