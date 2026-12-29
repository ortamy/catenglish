import { firstLessonBuilderTip } from '../data/firstLessonPresentation';
import React, { useMemo, useState } from 'react';
import { Check, GripHorizontal, RotateCcw, X } from 'lucide-react';
import { shuffleDeterministically } from '../engine/progressEngine';
import { ExerciseItem, SceneSpec } from '../types/learning';
import { InteractiveText } from './InteractiveText';
import { useI18n } from '../context/I18nContext';

interface ExerciseWidgetProps {
  exercise: ExerciseItem;
  feedback: 'idle' | 'correct' | 'wrong';
  showRussian: boolean;
  reducedMotion?: boolean;
  kidsMode?: boolean;
  onAutoSpeak?: (text: string) => void;
  // State managed by LessonPlayer
  selectedOption: string | null;
  onSelectOption: (val: string) => void;
  selectedTokenIndices: number[];
  onChangeTokenIndices: (indices: number[]) => void;
  typedAnswer: string;
  onChangeTypedAnswer: (val: string) => void;
  onPreviewScene: (scene: SceneSpec) => void;
  onSubmitEnter?: () => void;
}

export const ExerciseWidget: React.FC<ExerciseWidgetProps> = ({
  exercise,
  feedback,
  showRussian,
  reducedMotion = false,
  kidsMode = false,
  onAutoSpeak,
  selectedOption,
  onSelectOption,
  selectedTokenIndices,
  onChangeTokenIndices,
  typedAnswer,
  onChangeTypedAnswer,
  onPreviewScene,
  onSubmitEnter,
}) => {
  const { t, locale } = useI18n();
  const [draggingCat, setDraggingCat] = useState(false);

  const shuffledOptions = useMemo(
    () => (exercise.options ? shuffleDeterministically(exercise.options, exercise.id) : []),
    [exercise.id, exercise.options]
  );

  const shuffledTokens = useMemo(
    () => (exercise.tokens ? shuffleDeterministically(exercise.tokens, exercise.id) : []),
    [exercise.id, exercise.tokens]
  );

  const shuffledScenes = useMemo(
    () =>
      exercise.sceneChoices
        ? shuffleDeterministically(exercise.sceneChoices, exercise.id)
        : [],
    [exercise.id, exercise.sceneChoices]
  );

  const targets = exercise.positionTargets ?? [];
  const compareOpts = exercise.compareOptions ?? [];

  // Render gap template preview
  const renderGapSentence = (template: string, selected: string | null) => {
    const parts = template.split('___');
    if (parts.length < 2) {
      return <InteractiveText as="span" text={template} />;
    }
    const fullContext = template.replace('___', selected ?? '...');
    return (
      <span>
        <InteractiveText as="span" text={parts[0]} sentenceEn={fullContext} />
        <span
          className={`inline-block min-w-[64px] px-2 py-0.5 mx-1 rounded-md border text-center font-bold ${
            selected
              ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
              : 'bg-slate-100 dark:bg-[var(--surface-muted)] border-slate-300 dark:border-[var(--border-strong)] text-slate-400 dark:text-[var(--text-subtle)]'
          }`}
        >
          {selected ?? '___'}
        </span>
        <InteractiveText
          as="span"
          text={parts.slice(1).join('___')}
          sentenceEn={fullContext}
        />
      </span>
    );
  };

  // ------------------------------------------------------------------
  // 1. CHOOSE-SENTENCE / FILL-GAP / CORRECT-ERROR
  // ------------------------------------------------------------------
  if (
    exercise.type === 'choose-sentence' ||
    exercise.type === 'fill-gap' ||
    exercise.type === 'correct-error'
  ) {
    return (
      <div className="space-y-3">
        {exercise.type === 'correct-error' && exercise.erroneousSentence && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/40 px-3.5 py-2.5">
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              Spot & fix this sentence:
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] line-through decoration-rose-500 mt-0.5">
              <InteractiveText as="span" text={exercise.erroneousSentence} />
            </p>
          </div>
        )}

        {exercise.type === 'fill-gap' && exercise.gapTemplate && (
          <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] px-4 py-3 text-sm font-medium text-slate-900 dark:text-[var(--text-primary)]">
            {renderGapSentence(exercise.gapTemplate, selectedOption)}
          </div>
        )}

        <div className="space-y-2">
          {shuffledOptions.map((option) => {
            const isSelected = selectedOption === option;
            const isCorrectOpt = option === exercise.correctAnswer;

            let btnStyle =
              'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]';
            if (feedback !== 'idle') {
              if (feedback === 'correct' && isCorrectOpt) {
                btnStyle = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
              } else if (isSelected && feedback === 'wrong') {
                btnStyle = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
              }
            } else if (isSelected) {
              btnStyle = 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white';
            }

            return (
              <button
                key={option}
                type="button"
                disabled={feedback !== 'idle'}
                onClick={() => {
                  onSelectOption(option);
                  if (kidsMode && onAutoSpeak) {
                    const spoken =
                      exercise.type === 'fill-gap' && exercise.gapTemplate
                        ? exercise.gapTemplate.replace('___', option)
                        : option;
                    onAutoSpeak(spoken);
                  }
                }}
                aria-pressed={isSelected}
                className={`w-full text-left px-4 rounded-xl border font-semibold transition-colors flex items-center justify-between gap-3 ${
                  kidsMode ? 'min-h-[54px] py-3 text-base' : 'min-h-[46px] py-2.5 text-sm'
                } ${btnStyle}`}
              >
                <span>{option}</span>
                {feedback === 'correct' && isCorrectOpt && (
                  <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                )}
                {feedback === 'wrong' && isSelected && (
                  <X className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 2. CHOOSE-SCENE (select & inspect scene options live)
  // ------------------------------------------------------------------
  if (exercise.type === 'choose-scene') {
    return (
      <div className="space-y-2.5">
        {!kidsMode && (
          <p className="text-xs text-slate-500 dark:text-[var(--text-muted)]">
            Tap each option to preview it in the 3D scene, then check your answer.
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {shuffledScenes.map((choice) => {
            const isSelected = selectedOption === choice.id;
            const isCorrectOpt = choice.id === exercise.correctAnswer;

            let cardStyle =
              'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]';
            if (feedback === 'correct' && isCorrectOpt) {
              cardStyle = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
            } else if (feedback === 'wrong' && isSelected) {
              cardStyle = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
            } else if (isSelected) {
              cardStyle = 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white';
            }

            return (
              <button
                key={choice.id}
                type="button"
                disabled={feedback !== 'idle'}
                onClick={() => {
                  onSelectOption(choice.id);
                  onPreviewScene(choice.scene);
                  if (kidsMode && onAutoSpeak) {
                    onAutoSpeak(choice.label);
                  }
                }}
                aria-pressed={isSelected}
                className={`min-h-[60px] text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${cardStyle}`}
              >
                <div>
                  <p className={kidsMode ? 'text-base font-bold' : 'text-sm font-bold'}>
                    {choice.label}
                  </p>
                  {!kidsMode && (
                    <p
                      className={`text-[11px] mt-0.5 ${
                        isSelected && feedback === 'idle'
                          ? 'text-slate-300'
                          : 'text-slate-500 dark:text-[var(--text-muted)]'
                      }`}
                    >
                      {isSelected ? 'Shown in 3D scene' : 'Tap to preview in 3D'}
                    </p>
                  )}
                </div>
                {feedback === 'correct' && isCorrectOpt && (
                  <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                )}
                {feedback === 'wrong' && isSelected && (
                  <X className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 3. SENTENCE-BUILDER (tap word tiles in order)
  // ------------------------------------------------------------------
  if (exercise.type === 'sentence-builder') {
    const selectedWords = selectedTokenIndices.map((idx) => shuffledTokens[idx]);

    return (
      <div className="space-y-3">
        {!kidsMode && (
          <div className="rounded-lg bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] px-3 py-1.5 text-[11px] text-slate-700 dark:text-[var(--text-secondary)]">
            {exercise.id==='bs-build-1' ? <span className="font-semibold text-emerald-800 dark:text-emerald-300">{firstLessonBuilderTip(locale)}</span> : <>
            <span className="font-semibold text-emerald-800 dark:text-emerald-300">Domino Chain: </span>
            <span className="font-mono font-medium">
              Actor / Anchor → Action Vector → Target → Place / Time Frame
            </span>
            {showRussian && (
              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5 italic">
                Цепочка домино: Актёр / Опора → Вектор действия → Цель → Место / Время
              </p>
            )}
            </>}
          </div>
        )}

        <div
          aria-label="Assembled sentence tray"
          className="min-h-[56px] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3 flex flex-wrap items-center gap-2"
        >
          {selectedWords.length === 0 ? (
            <span className="text-xs text-slate-400 dark:text-[var(--text-subtle)]">
              {kidsMode || exercise.id==='bs-build-1'
                ? t('lesson.kids.tapWordsOrder')
                : 'Tap scattered 3D word cubes on stage or tiles below in order...'}
            </span>
          ) : (
            selectedTokenIndices.map((tokenIdx, posIdx) => (
              <button
                key={`tray-${tokenIdx}-${posIdx}`}
                type="button"
                disabled={feedback !== 'idle'}
                aria-label={`Remove ${shuffledTokens[tokenIdx]}`}
                onClick={() =>
                  onChangeTokenIndices(
                    selectedTokenIndices.filter((_, i) => i !== posIdx)
                  )
                }
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-emerald-500 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>{shuffledTokens[tokenIdx]}</span>
                {feedback === 'idle' && (
                  <X className="w-3 h-3 text-slate-400 dark:text-[var(--text-subtle)] shrink-0" aria-hidden="true" />
                )}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {shuffledTokens.map((tok, idx) => {
            const used = selectedTokenIndices.includes(idx);
            return (
              <button
                key={`bank-${idx}-${tok}`}
                type="button"
                disabled={used || feedback !== 'idle'}
                onClick={() => {
                  onChangeTokenIndices([...selectedTokenIndices, idx]);
                  if (kidsMode && onAutoSpeak) {
                    onAutoSpeak(tok);
                  }
                }}
                className={`px-4 rounded-xl border font-semibold transition-colors ${
                  kidsMode ? 'min-h-[52px] py-2.5 text-base' : 'min-h-[44px] py-2 text-xs'
                } ${
                  used
                    ? 'bg-slate-100 dark:bg-[var(--surface-muted)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-400 dark:text-[var(--text-subtle)]'
                    : 'bg-white dark:bg-[var(--surface-card)] border-slate-300 dark:border-[var(--border-strong)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                }`}
              >
                {tok}
              </button>
            );
          })}

          {selectedTokenIndices.length > 0 && feedback === 'idle' && (
            <button
              type="button"
              onClick={() => onChangeTokenIndices([])}
              aria-label="Clear selected words"
              className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 4. DRAG-POSITION (drag chip OR tap/click OR Left/Right arrow keys)
  // ------------------------------------------------------------------
  if (exercise.type === 'drag-position') {
    const selectTarget = (targetId: string) => {
      if (feedback !== 'idle') return;
      const found = targets.find((t) => t.id === targetId);
      if (!found) return;
      onSelectOption(found.id);
      onPreviewScene(found.scene);
    };

    const handleKeyMove = (e: React.KeyboardEvent) => {
      if (feedback !== 'idle' || targets.length === 0) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const curIdx = targets.findIndex((t) => t.id === selectedOption);
        const nextIdx = curIdx < 0 ? 0 : (curIdx + 1) % targets.length;
        selectTarget(targets[nextIdx].id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const curIdx = targets.findIndex((t) => t.id === selectedOption);
        const prevIdx =
          curIdx <= 0 ? targets.length - 1 : (curIdx - 1 + targets.length) % targets.length;
        selectTarget(targets[prevIdx].id);
      }
    };

    return (
      <div className="space-y-3">
        {/* Draggable Cat Token Bar */}
        {kidsMode ? (
          <p className="text-sm font-semibold text-slate-600 dark:text-[var(--text-muted)]">
            {t('lesson.kids.pickSpot')}
          </p>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] px-3.5 py-2.5">
            <div
              draggable={feedback === 'idle'}
              onDragStart={() => setDraggingCat(true)}
              onDragEnd={() => setDraggingCat(false)}
              tabIndex={0}
              onKeyDown={handleKeyMove}
              aria-label="Draggable cat position token. Use Left/Right arrows or tap a target zone below."
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-grab active:cursor-grabbing select-none focus-visible:outline-2 focus-visible:outline-emerald-600 ${
                draggingCat
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] border-slate-300 dark:border-[var(--border-strong)]'
              }`}
            >
              <GripHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Drag Cat Token
            </div>
            <span className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
              Drag, tap, or use ← / → keys
            </span>
          </div>
        )}

        {/* Target Drop Zones */}
        <div
          className={`grid gap-2.5 ${
            targets.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          {targets.map((target) => {
            const isSelected = selectedOption === target.id;
            const isCorrectOpt = target.id === exercise.correctAnswer;

            let zoneStyle =
              'bg-white dark:bg-[var(--surface-card)] border-dashed border-slate-300 dark:border-[var(--border-strong)] text-slate-800 dark:text-[var(--text-primary)] hover:border-emerald-500 hover:bg-emerald-50/40';
            if (feedback === 'correct' && isCorrectOpt) {
              zoneStyle = 'bg-emerald-50 dark:bg-emerald-950/45 border-solid border-emerald-500 text-emerald-950 dark:text-emerald-300';
            } else if (feedback === 'wrong' && isSelected) {
              zoneStyle = 'bg-rose-50 dark:bg-rose-950/35 border-solid border-rose-400 text-rose-950';
            } else if (isSelected) {
              zoneStyle = 'bg-slate-900 dark:bg-emerald-600 border-solid border-slate-900 dark:border-emerald-500 text-white';
            }

            return (
              <button
                key={target.id}
                type="button"
                disabled={feedback !== 'idle'}
                onClick={() => selectTarget(target.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingCat(false);
                  selectTarget(target.id);
                }}
                aria-pressed={isSelected}
                className={`min-h-[58px] px-3 py-3 rounded-xl border-2 text-center transition-colors flex flex-col items-center justify-center gap-1 ${zoneStyle}`}
              >
                <span className="text-xs font-bold">{target.label}</span>
                {isSelected && (
                  <span
                    className={`text-[10px] ${
                      feedback === 'idle' ? 'text-emerald-300' : 'text-slate-600 dark:text-[var(--text-muted)]'
                    }`}
                  >
                    {feedback === 'correct'
                      ? 'Matched!'
                      : feedback === 'wrong'
                        ? 'Try another spot'
                        : 'Cat placed here'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 5. SWITCH-COMPARE (switch options to watch scene change, then pick)
  // ------------------------------------------------------------------
  if (exercise.type === 'switch-compare') {
    const activeCompare = compareOpts.find((o) => o.id === selectedOption);
    return (
      <div className="space-y-3">
        <div
          className={`grid gap-2 ${
            compareOpts.length <= 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
          }`}
        >
          {compareOpts.map((opt) => {
            const isSelected = selectedOption === opt.id;
            const isCorrectOpt = opt.id === exercise.correctAnswer;

            let btnStyle =
              'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]';
            if (feedback === 'correct' && isCorrectOpt) {
              btnStyle = 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-500 text-emerald-950 dark:text-emerald-300';
            } else if (feedback === 'wrong' && isSelected) {
              btnStyle = 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 text-rose-950';
            } else if (isSelected) {
              btnStyle = 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white';
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={feedback !== 'idle'}
                onClick={() => {
                  onSelectOption(opt.id);
                  onPreviewScene(opt.scene);
                }}
                aria-pressed={isSelected}
                className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-colors ${btnStyle}`}
              >
                <p className="text-xs font-bold">{opt.label}</p>
              </button>
            );
          })}
        </div>

        {activeCompare && !kidsMode && (
          <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] px-3.5 py-2.5">
            <p className="text-xs font-semibold text-slate-900 dark:text-[var(--text-primary)]">
              <InteractiveText as="span" text={activeCompare.exampleSentence} />
            </p>
            <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-0.5">
              <InteractiveText as="span" text={activeCompare.explanation} />
            </p>
            {showRussian && activeCompare.ruExplanation && (
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1">{activeCompare.ruExplanation}</p>
            )}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 6. TYPED-ANSWER (free input with accepted alternatives)
  // ------------------------------------------------------------------
  return (
    <div className="space-y-2.5">
      <label className="block">
        <span className="sr-only">Type your English answer</span>
        <input
          type="text"
          value={typedAnswer}
          disabled={feedback !== 'idle'}
          onChange={(e) => onChangeTypedAnswer(e.target.value)}
          onFocus={(e) => {
            const el = e.currentTarget;
            window.setTimeout(() => {
              if (!el.isConnected || document.activeElement !== el) return;
              const behavior = reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
              const checkBtn = document.querySelector('[data-testid="lesson-check-answer-btn"]');
              if (checkBtn) {
                checkBtn.scrollIntoView({ behavior, block: 'nearest' });
              } else {
                el.scrollIntoView({ behavior, block: 'center' });
              }
            }, 220);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing && !e.repeat && typedAnswer.trim() && feedback === 'idle') {
              e.preventDefault();
              onSubmitEnter?.();
            }
          }}
          placeholder="Type your answer here..."
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-[var(--border-strong)] bg-white dark:bg-[var(--surface-card)] text-base sm:text-sm font-semibold text-slate-900 dark:text-[var(--text-primary)] placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 disabled:bg-slate-50 scroll-mb-36"
        />
      </label>
      <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
        Capitalization and ending period are flexible. Press Enter to check.
      </p>
    </div>
  );
};
