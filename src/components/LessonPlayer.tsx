import { plainFirstLesson } from '../data/firstLessonPresentation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Film,
  Languages,
  Lightbulb,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {
  playCelebrateSound,
  playCorrectSound,
  playWrongSound,
} from '../audio/soundEffects';
import { resolveExerciseContrastPair } from '../engine/contrastSceneResolver';
import {
  calculateExerciseXp,
  checkSentenceOrder,
  checkTypedAnswer,
  shuffleDeterministically,
} from '../engine/progressEngine';
import { HESITATION_THRESHOLD_MS } from '../engine/retentionEngine';
import { createStudyAttemptGate } from '../engine/studyAttemptEngine';
import {
  applyKidsExerciseOverride,
  applyKidsExploreOverride,
  filterExercisesForTrack,
  getKidsLessonOverride,
  getKidsVisualSteps,
  getNextStageForKids,
  groupExploreOptionsForKids,
  isKidsLessonMode,
  KIDS_MAX_EXPLORE_PER_PAGE,
  withKidsSceneCaption,
} from '../engine/kidsLessonEngine';
import { getVerbClusterByLessonId } from '../engine/semanticAtlasEngine';
import { type StageReactionType, StageWordAssemblyConfig } from '../three/CatStage';
import {
  AgeTrack,
  ExerciseItem,
  Lesson,
  SceneSpec,
} from '../types/learning';
import { ExerciseWidget } from './ExerciseWidgets';
import { InteractiveText } from './InteractiveText';
import { OriginLoreAccordion } from './OriginLoreAccordion';
import { PossessionRoleExplorer } from './PossessionRoleExplorer';
import { useI18n } from '../context/I18nContext';

const LazySightCinemaExperience = React.lazy(() =>
  import('./SightCinemaExperience').then((m) => ({
    default: m.SightCinemaExperience,
  }))
);

interface LessonPlayerProps {
  lesson: Lesson;
  track: AgeTrack;
  soundEnabled: boolean;
  showRussian: boolean;
  reducedMotion?: boolean;
  slowMoEnabled?: boolean;
  onToggleSlowMo?: () => void;
  onToggleRussian: () => void;
  onSyncStage: (state: {
    scene: SceneSpec;
    reactionNonce?: number;
    reactionType?: StageReactionType;
    replayNonce?: number;
  }) => void;
  onSyncWordAssembly?: (config: StageWordAssemblyConfig | undefined) => void;
  onEnqueueStumbleItem?: (payload: {
    id: string;
    lessonId: string;
    exerciseId: string;
    reviewTag: string;
    prompt: string;
    correctAnswer: string;
    missed?: boolean;
    hesitatedMs?: number;
  }) => void;
  onSpeak: (text: string) => void;
  onComplete: (result: {
    earnedXp: number;
    firstAttemptCorrectCount: number;
    totalCount: number;
    missedExercises: ExerciseItem[];
    resolvedExerciseIds: string[];
    alreadyEnqueuedMissIds?: string[];
  }) => void;
  onExit: () => void;
}

type LessonStage = 'explore' | 'understand' | 'choose' | 'build' | 'apply' | 'review' | 'done';

const ALL_STAGE_KEYS: {
  id: LessonStage;
  shortKey:
    | 'lesson.stage.explore'
    | 'lesson.stage.understand'
    | 'lesson.stage.choose'
    | 'lesson.stage.build'
    | 'lesson.stage.apply'
    | 'lesson.stage.review';
}[] = [
  { id: 'explore', shortKey: 'lesson.stage.explore' },
  { id: 'understand', shortKey: 'lesson.stage.understand' },
  { id: 'choose', shortKey: 'lesson.stage.choose' },
  { id: 'build', shortKey: 'lesson.stage.build' },
  { id: 'apply', shortKey: 'lesson.stage.apply' },
  { id: 'review', shortKey: 'lesson.stage.review' },
];

interface Why3DBreakdownAccordionProps {
  resetKey: string;
  children: React.ReactNode;
}

const Why3DBreakdownAccordion: React.FC<Why3DBreakdownAccordionProps> = ({
  resetKey,
  children,
}) => {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [resetKey]);

  return (
    <div
      data-testid="why-3d-breakdown-accordion"
      className="mt-2 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white/95 dark:bg-[var(--stage-control-bg)] overflow-hidden"
    >
      <button
        type="button"
        data-testid="why-3d-breakdown-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-[40px] px-3 py-2 flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-800 dark:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
      >
        <span className="inline-flex items-center gap-1.5">
          <Lightbulb className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>{t('lesson.why3dBreakdown')}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] transition-transform duration-200 shrink-0 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <div className="px-3 pb-3 pt-1 border-t border-slate-100 dark:border-[var(--border-subtle)] space-y-2.5">
          {children}
        </div>
      )}
    </div>
  );
};

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson: originalLesson,
  track,
  soundEnabled,
  showRussian,
  reducedMotion = false,
  slowMoEnabled = false,
  onToggleSlowMo,
  onToggleRussian,
  onSyncStage,
  onSyncWordAssembly,
  onEnqueueStumbleItem,
  onSpeak,
  onComplete,
  onExit,
}) => {
  const { locale, scaffolding, t } = useI18n();
  const lesson=useMemo(()=>plainFirstLesson(originalLesson,locale),[originalLesson,locale]);
  const kidsMode = isKidsLessonMode(track);
  const kidsOverride = useMemo(
    () => (kidsMode ? getKidsLessonOverride(lesson.id) : null),
    [kidsMode, lesson.id]
  );
  const showRuNotes = showRussian && !scaffolding.englishImmersionOnly && !(lesson.id==='build-a-sentence' && locale==='ru');
  const [stage, setStage] = useState<LessonStage>('explore');
  const [exploreIdx, setExploreIdx] = useState(0);
  const [explorePage, setExplorePage] = useState(0);
  const [contrastSide, setContrastSide] = useState<'A' | 'B'>('A');
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [builderSeqNonce, setBuilderSeqNonce] = useState(0);

  useEffect(() => {
    setExplorePage(0);
    setExploreIdx(0);
  }, [lesson.id, kidsMode]);

  // Per-exercise interaction state
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [selectedTokenIndices, setSelectedTokenIndices] = useState<number[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [previewSceneOverride, setPreviewSceneOverride] = useState<SceneSpec | null>(null);
  const [showHint, setShowHint] = useState(false);

  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [feedbackText, setFeedbackText] = useState('');
  const [submittedLabel, setSubmittedLabel] = useState('');
  const [activeContrastSide, setActiveContrastSide] = useState<'correct' | 'incorrect' | null>(null);
  const [contrastPairOpen, setContrastPairOpen] = useState(false);
  const [reactionNonce, setReactionNonce] = useState(0);
  const [reactionType, setReactionType] = useState<StageReactionType>('happy');
  const [replayNonce, setReplayNonce] = useState(0);
  const [sightCinemaOpen, setSightCinemaOpen] = useState(false);
  // Resolves Cinema POV cluster lessons (e.g. 'see-watch', 'see-watch-notice-stare', hearing, movement)
  const matchedVerbCluster = getVerbClusterByLessonId(lesson.id);
  const cinemaClusterId =
    matchedVerbCluster?.id === 'sight' ||
    matchedVerbCluster?.id === 'hearing' ||
    matchedVerbCluster?.id === 'movement'
      ? matchedVerbCluster.id
      : null;
  const isSightCinemaLesson = cinemaClusterId !== null;
  const exerciseShownAtRef = useRef<number>(Date.now());
  const actionGate = useRef(createStudyAttemptGate());
  const enqueuedMissIds = useRef(new Set<string>());

  // Scoring & mistake tracking
  const [earnedXp, setEarnedXp] = useState(0);
  const [combo, setCombo] = useState(0);
  const [attemptedExerciseIds, setAttemptedExerciseIds] = useState<string[]>([]);
  const [firstAttemptCorrectIds, setFirstAttemptCorrectIds] = useState<string[]>([]);
  const [missedIds, setMissedIds] = useState<string[]>([]);
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);

  const renderPhysicsBreakdown = (
    item: {
      physicsCue?: string;
      ruPhysicsCue?: string;
      vectorFormula?: string;
      contrastPair?: string;
    },
    tone: 'neutral' | 'emerald' | 'rose' | 'amber' = 'neutral'
  ) => {
    if (!item.physicsCue && !item.vectorFormula && !item.contrastPair) return null;
    const boxTone =
      tone === 'emerald'
        ? 'bg-white/90 dark:bg-[var(--surface-card-alpha)] border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
        : tone === 'rose'
          ? 'bg-white/90 dark:bg-[var(--surface-card-alpha)] border-rose-200 dark:border-rose-800/70 text-rose-950'
          : tone === 'amber'
            ? 'bg-white/90 dark:bg-[var(--surface-card-alpha)] border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-300'
            : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-800 dark:text-[var(--text-primary)]';
    return (
      <div className={`rounded-lg border px-3 py-2 text-xs space-y-1.5 mt-2 ${boxTone}`}>
        {item.physicsCue && (
          <div>
            <p className="font-medium text-slate-900 dark:text-[var(--text-primary)] leading-relaxed">
              <span className="font-bold text-emerald-700 dark:text-emerald-400 mr-1.5">3D Physics Cue:</span>
              <InteractiveText
                as="span"
                text={item.physicsCue}
                sourceContext={{
                  originMode: 'lesson',
                  originLabel: lesson.title,
                  originDetail: lesson.estimatedLevel,
                  visualTag: `${lesson.estimatedLevel} · ${lesson.title}`,
                  lessonId: lesson.id,
                  sceneOverride: lesson.defaultScene,
                }}
              />
            </p>
            {showRuNotes && item.ruPhysicsCue && (
              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic mt-0.5 leading-relaxed">
                {item.ruPhysicsCue}
              </p>
            )}
          </div>
        )}
        {item.vectorFormula && (
          <p className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[var(--text-primary)] bg-slate-100 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-1 inline-block max-w-full break-words">
            {item.vectorFormula}
          </p>
        )}
        {item.contrastPair && (
          <p className="text-[11px] text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
            <span className="font-bold text-slate-900 dark:text-[var(--text-primary)]">Contrast: </span>
            <InteractiveText
              as="span"
              text={item.contrastPair}
              sourceContext={{
                originMode: 'lesson',
                originLabel: lesson.title,
                originDetail: lesson.estimatedLevel,
                visualTag: `${lesson.estimatedLevel} · ${lesson.title}`,
                lessonId: lesson.id,
                sceneOverride: lesson.defaultScene,
              }}
            />
          </p>
        )}
      </div>
    );
  };

  const activeExercises = useMemo(() => {
    const filtered = filterExercisesForTrack(lesson.exercises, track, lesson.estimatedLevel);
    if (!kidsMode || (lesson.id==='build-a-sentence' && locale!=='en')) return filtered;
    return filtered.map((ex) => applyKidsExerciseOverride(lesson.id, ex));
  }, [kidsMode, lesson.estimatedLevel, lesson.exercises, lesson.id, track, locale]);

  const exploreGroups = useMemo(() => {
    if (!kidsMode) return [lesson.exploreOptions];
    return groupExploreOptionsForKids(lesson.exploreOptions, KIDS_MAX_EXPLORE_PER_PAGE);
  }, [kidsMode, lesson.exploreOptions]);

  const safeExplorePage = Math.min(explorePage, Math.max(0, exploreGroups.length - 1));
  const visibleExploreItems = useMemo(() => {
    const baseOffset = kidsMode ? safeExplorePage * KIDS_MAX_EXPLORE_PER_PAGE : 0;
    const slice = exploreGroups[safeExplorePage] ?? lesson.exploreOptions;
    return slice.map((opt, localIdx) => ({
      opt,
      globalIdx: baseOffset + localIdx,
    }));
  }, [exploreGroups, kidsMode, lesson.exploreOptions, safeExplorePage]);

  const speakIfKids = (text: string) => {
    if (kidsMode && soundEnabled && text.trim()) {
      onSpeak(text);
    }
  };

  const stageExercises = useMemo(() => {
    if (stage === 'choose' || stage === 'build' || stage === 'apply') {
      return activeExercises.filter((e) => e.stage === stage);
    }
    if (stage === 'review') {
      return activeExercises.filter((e) => missedIds.includes(e.id));
    }
    return [];
  }, [activeExercises, stage, missedIds]);

  const currentExercise = stageExercises[exerciseIdx];
  const exerciseKey = `${stage}:${exerciseIdx}:${currentExercise?.id ?? 'none'}`;

  useEffect(() => {
    exerciseShownAtRef.current = Date.now();
  }, [stage, currentExercise?.id]);

  const lessonSourceContext = useMemo(
    () => ({
      originMode: 'lesson' as const,
      originLabel: lesson.title,
      originDetail: `${lesson.estimatedLevel} · ${stage}`,
      visualTag: `${lesson.estimatedLevel} · ${lesson.title}`,
      lessonId: lesson.id,
      sceneOverride:
        stage === 'explore'
          ? (lesson.exploreOptions[exploreIdx] ?? lesson.exploreOptions[0])?.scene
          : stage === 'understand'
            ? (contrastSide === 'A'
                ? lesson.understand.contrastA.scene
                : lesson.understand.contrastB.scene)
            : previewSceneOverride ?? currentExercise?.scene ?? lesson.defaultScene,
    }),
    [contrastSide, currentExercise, exploreIdx, lesson, previewSceneOverride, stage]
  );

  const resolvedContrast = useMemo(() => {
    if (!currentExercise || feedback === 'idle') return null;
    return resolveExerciseContrastPair(currentExercise, submittedLabel, feedback);
  }, [currentExercise, submittedLabel, feedback]);

  const handlePlayContrastSide = (side: 'correct' | 'incorrect') => {
    if (!resolvedContrast) return;
    const target =
      side === 'correct' ? resolvedContrast.correctSide : resolvedContrast.incorrectSide;
    setActiveContrastSide(side);
    setPreviewSceneOverride(target.scene);
    setReplayNonce((n) => n + 1);
  };

  const clearInputState = () => {
    setSelectedOption(null);
    setSelectedTokenIndices([]);
    setTypedAnswer('');
    setPreviewSceneOverride(null);
    setShowHint(false);
    setFeedback('idle');
    setFeedbackText('');
    setSubmittedLabel('');
    setActiveContrastSide(null);
    setContrastPairOpen(false);
  };

  // Sync 3D Cat Stage smoothly for every lesson stage
  useEffect(() => {
    if (stage === 'explore') {
      const opt = lesson.exploreOptions[exploreIdx] ?? lesson.exploreOptions[0];
      if (opt) {
        const scene = kidsMode
          ? withKidsSceneCaption(opt.scene, opt.exampleSentence)
          : opt.scene;
        onSyncStage({ scene, reactionNonce, reactionType, replayNonce });
      }
    } else if (stage === 'understand') {
      const side = contrastSide === 'A' ? lesson.understand.contrastA : lesson.understand.contrastB;
      onSyncStage({ scene: side.scene, reactionNonce, reactionType, replayNonce });
    } else if ((stage === 'choose' || stage === 'build' || stage === 'apply' || stage === 'review') && currentExercise) {
      const rawScene = previewSceneOverride ?? currentExercise.scene;
      const sceneToShow = kidsMode
        ? withKidsSceneCaption(
            rawScene,
            feedback === 'correct'
              ? currentExercise.spokenSentence
              : currentExercise.prompt
          )
        : rawScene;
      onSyncStage({
        scene: sceneToShow,
        reactionNonce,
        reactionType,
        replayNonce,
      });
    } else if (stage === 'done') {
      onSyncStage({
        scene: {
          sceneId: 'studio-neutral',
          action: 'smileHappy',
          mood: 'happy',
          accessibleText: 'The cat celebrates finishing the lesson.',
          caption: `${lesson.title} completed!`,
        },
        reactionNonce,
        reactionType: 'celebrate',
        replayNonce,
      });
    }
  }, [
    stage,
    exploreIdx,
    contrastSide,
    exerciseIdx,
    currentExercise,
    previewSceneOverride,
    reactionNonce,
    reactionType,
    replayNonce,
    lesson,
    kidsMode,
    feedback,
    onSyncStage,
  ]);

  const activeBuilderTokens = useMemo(() => {
    if (
      (stage === 'choose' || stage === 'build' || stage === 'apply' || stage === 'review') &&
      currentExercise?.type === 'sentence-builder' &&
      currentExercise.tokens &&
      currentExercise.tokens.length > 0 &&
      !previewSceneOverride
    ) {
      return shuffleDeterministically(currentExercise.tokens, currentExercise.id);
    }
    return null;
  }, [currentExercise, previewSceneOverride, stage]);

  // Clear word assembly state when leaving LessonPlayer
  useEffect(() => {
    return () => {
      onSyncWordAssembly?.(undefined);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync scattered 3D word cubes for sentence-builder exercises
  useEffect(() => {
    if (!onSyncWordAssembly) return;
    if (!activeBuilderTokens || !currentExercise) {
      onSyncWordAssembly(undefined);
      return;
    }

    onSyncWordAssembly({
      seed: `lesson:${lesson.id}:${currentExercise.id}`,
      mode: 'sentence',
      blocks: activeBuilderTokens.map((tok, idx) => ({
        id: `tok-${idx}`,
        text: tok,
        kind: 'word',
      })),
      collectedIds: selectedTokenIndices.map((idx) => `tok-${idx}`),
      fullSequenceNonce: builderSeqNonce,
      onSelectBlock:
        feedback === 'idle'
          ? (blockId) => {
              const idx = Number(blockId.replace('tok-', ''));
              if (!Number.isInteger(idx) || idx < 0 || idx >= activeBuilderTokens.length) return;
              setSelectedTokenIndices((prev) =>
                prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
              );
            }
          : undefined,
      onReset:
        feedback === 'idle'
          ? () => {
              setSelectedTokenIndices([]);
            }
          : undefined,
    });
  }, [
    activeBuilderTokens,
    builderSeqNonce,
    currentExercise,
    feedback,
    lesson.id,
    onSyncWordAssembly,
    selectedTokenIndices,
  ]);

  const resetForNextStep = (nextStage: LessonStage, nextIdx = 0) => {
    clearInputState();
    setStage(nextStage);
    setExerciseIdx(nextIdx);
  };

  const advanceToNextAvailableStage = (fromStage: LessonStage, nextMissedIds = missedIds) => {
    if (kidsMode) {
      const next = getNextStageForKids(fromStage, activeExercises, nextMissedIds);
      if (next === 'done') {
        finishLesson(nextMissedIds, resolvedIds);
      } else {
        resetForNextStep(next, 0);
      }
      return;
    }

    const order: LessonStage[] = ['explore', 'understand', 'choose', 'build', 'apply', 'review', 'done'];
    const startIdx = order.indexOf(fromStage) + 1;

    for (let i = startIdx; i < order.length; i++) {
      const candidate = order[i];
      if (candidate === 'choose' || candidate === 'build' || candidate === 'apply') {
        if (activeExercises.some((e) => e.stage === candidate)) {
          resetForNextStep(candidate, 0);
          return;
        }
      } else if (candidate === 'review') {
        if (nextMissedIds.length > 0) {
          resetForNextStep('review', 0);
          return;
        }
      } else if (candidate === 'done') {
        finishLesson(nextMissedIds, resolvedIds);
        return;
      } else {
        resetForNextStep(candidate, 0);
        return;
      }
    }
  };

  const finishLesson = (finalMissedIds: string[], finalResolvedIds: string[]) => {
    if (!actionGate.current.claim('finish')) return;
    setStage('done');
    setReactionType('celebrate');
    setReactionNonce((n) => n + 1);
    playCelebrateSound(soundEnabled);

    const missedExercises = activeExercises.filter((e) =>
      finalMissedIds.includes(e.id) && !finalResolvedIds.includes(e.id)
    );

    onComplete({
      earnedXp,
      firstAttemptCorrectCount: firstAttemptCorrectIds.length,
      totalCount: activeExercises.length,
      missedExercises,
      resolvedExerciseIds: finalResolvedIds,
      alreadyEnqueuedMissIds: [...enqueuedMissIds.current],
    });
  };

  const evaluateExercise = (): { isCorrect: boolean; selectedLabel: string } => {
    if (!currentExercise) return { isCorrect: false, selectedLabel: '' };

    if (currentExercise.type === 'sentence-builder') {
      const shuffled = shuffleDeterministically(
        currentExercise.tokens ?? [],
        currentExercise.id
      );
      const selectedWords = selectedTokenIndices.map((i) => shuffled[i]);
      const built = selectedWords.join(' ');
      return {
        isCorrect: checkSentenceOrder(selectedWords, currentExercise.correctAnswer),
        selectedLabel: built,
      };
    }

    if (currentExercise.type === 'typed-answer') {
      return {
        isCorrect: checkTypedAnswer(
          typedAnswer,
          currentExercise.correctAnswer,
          currentExercise.acceptedAnswers
        ),
        selectedLabel: typedAnswer.trim(),
      };
    }

    return {
      isCorrect: selectedOption === currentExercise.correctAnswer,
      selectedLabel: selectedOption ?? '',
    };
  };

  const handleCheckAnswer = () => {
    if (!currentExercise || !canSubmit || !actionGate.current.claim(`answer:${exerciseKey}`)) return;

    const { isCorrect, selectedLabel } = evaluateExercise();
    setSubmittedLabel(selectedLabel);
    const isFirstAttempt = !attemptedExerciseIds.includes(currentExercise.id);
    if (isFirstAttempt) {
      setAttemptedExerciseIds((prev) => [...prev, currentExercise.id]);
    }

    const elapsedMs = Math.max(0, Date.now() - exerciseShownAtRef.current);
    if ((!isCorrect || elapsedMs >= HESITATION_THRESHOLD_MS) && stage !== 'review') {
      onEnqueueStumbleItem?.({
        id: `${lesson.id}:${currentExercise.id}`,
        lessonId: lesson.id,
        exerciseId: currentExercise.id,
        reviewTag: currentExercise.reviewTag,
        prompt: currentExercise.prompt,
        correctAnswer: currentExercise.correctAnswer,
        missed: !isCorrect,
        hesitatedMs: elapsedMs >= HESITATION_THRESHOLD_MS ? elapsedMs : undefined,
      });
      if (!isCorrect && onEnqueueStumbleItem) enqueuedMissIds.current.add(currentExercise.id);
    }

    if (isCorrect) {
      // Reward XP on first attempt or resolution during Practice/Review
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      if (isFirstAttempt) {
        const gained = calculateExerciseXp(true, nextCombo, currentExercise.isTransfer ? 2 : 1);
        setEarnedXp((x) => x + gained);
        setFirstAttemptCorrectIds((prev) => [...prev, currentExercise.id]);
      }
      // A confident replay clears an existing review item; a newly hesitant
      // first answer stays scheduled. A successful review clears this session's miss.
      if (stage === 'review' || (isFirstAttempt && elapsedMs < HESITATION_THRESHOLD_MS)) {
        setResolvedIds((prev) => prev.includes(currentExercise.id) ? prev : [...prev, currentExercise.id]);
      }

      const contrastPair = resolveExerciseContrastPair(currentExercise, selectedLabel, 'correct');

      // If choose-scene / drag-position / switch-compare had an override or standard scene, ensure valid scene plays!
      if (currentExercise.type === 'choose-scene') {
        const matched = currentExercise.sceneChoices?.find(
          (c) => c.id === currentExercise.correctAnswer
        );
        if (matched) setPreviewSceneOverride(matched.scene);
      } else if (currentExercise.type === 'drag-position') {
        const matched = currentExercise.positionTargets?.find(
          (t) => t.id === currentExercise.correctAnswer
        );
        if (matched) setPreviewSceneOverride(matched.scene);
      } else if (currentExercise.type === 'switch-compare') {
        const matched = currentExercise.compareOptions?.find(
          (o) => o.id === currentExercise.correctAnswer
        );
        if (matched) setPreviewSceneOverride(matched.scene);
      } else if (currentExercise.type === 'sentence-builder') {
        setBuilderSeqNonce((n) => n + 1);
      } else if (contrastPair) {
        setPreviewSceneOverride(contrastPair.correctSide.scene);
        setReplayNonce((n) => n + 1);
      } else {
        // Animate the valid scene on fill-gap / choose-sentence
        setReplayNonce((n) => n + 1);
      }

      setActiveContrastSide('correct');
      setContrastPairOpen(false);
      setFeedback('correct');
      setFeedbackText(currentExercise.explanation);
      setReactionType('happy');
      setReactionNonce((n) => n + 1);
      playCorrectSound(soundEnabled);
    } else {
      // Do NOT animate wrong constrained builds as correct!
      setCombo(0);
      if (isFirstAttempt && stage !== 'review') {
        setMissedIds((prev) =>
          prev.includes(currentExercise.id) ? prev : [...prev, currentExercise.id]
        );
      }

      const contrastPair = resolveExerciseContrastPair(currentExercise, selectedLabel, 'wrong');
      if (
        contrastPair &&
        currentExercise.type !== 'sentence-builder' &&
        currentExercise.type !== 'choose-scene' &&
        currentExercise.type !== 'drag-position' &&
        currentExercise.type !== 'switch-compare'
      ) {
        setPreviewSceneOverride(contrastPair.incorrectSide.scene);
        setReplayNonce((n) => n + 1);
      }
      setActiveContrastSide('incorrect');
      setContrastPairOpen(true);

      const specificContrast =
        currentExercise.contrastFeedback?.[selectedLabel] ?? currentExercise.explanation;
      setFeedback('wrong');
      setFeedbackText(specificContrast);
      setReactionType('oops');
      setReactionNonce((n) => n + 1);
      playWrongSound(soundEnabled);
    }
  };

  const handleContinueExercise = () => {
    if (feedback === 'idle' || !actionGate.current.claim(`advance:${exerciseKey}`)) return;
    if (exerciseIdx < stageExercises.length - 1) {
      clearInputState();
      setExerciseIdx((i) => i + 1);
    } else {
      advanceToNextAvailableStage(stage);
    }
  };

  const canSubmit = (() => {
    if (!currentExercise || feedback !== 'idle') return false;
    if (currentExercise.type === 'sentence-builder') return selectedTokenIndices.length > 0;
    if (currentExercise.type === 'typed-answer') return typedAnswer.trim().length > 0;
    return Boolean(selectedOption);
  })();

  const visibleStages = useMemo(() => {
    return ALL_STAGE_KEYS.filter((item) => {
      if (item.id === 'explore' || item.id === 'understand') return true;
      if (item.id === 'choose' || item.id === 'build' || item.id === 'apply') {
        return activeExercises.some((e) => e.stage === item.id);
      }
      if (item.id === 'review') {
        return missedIds.length > 0 || stage === 'review';
      }
      return false;
    });
  }, [activeExercises, missedIds.length, stage]);

  const kidsSteps = useMemo(() => getKidsVisualSteps(stage), [stage]);
  const activeKidsStepIdx = kidsSteps.findIndex((s) => s.active);

  const activeStageIndex = visibleStages.findIndex((s) => s.id === stage);
  const overallPercent =
    stage === 'done'
      ? 100
      : kidsMode
        ? Math.round(((Math.max(0, activeKidsStepIdx) + 0.5) / kidsSteps.length) * 100)
        : Math.round(
            ((Math.max(0, activeStageIndex) + 0.5) / Math.max(1, visibleStages.length)) * 100
          );
  const currentStageMeta = ALL_STAGE_KEYS.find((s) => s.id === stage);

  const currentExplore = lesson.exploreOptions[exploreIdx] ?? lesson.exploreOptions[0];
  const currentExploreDisplay = useMemo(() => {
    if (!currentExplore) return null;
    if (!kidsMode || lesson.id==='build-a-sentence') {
      return {
        label: currentExplore.label,
        explanation: currentExplore.explanation,
        ruExplanation: currentExplore.ruExplanation,
      };
    }
    return applyKidsExploreOverride(lesson.id, currentExplore);
  }, [currentExplore, kidsMode, lesson.id]);
  const currentContrast =
    contrastSide === 'A' ? lesson.understand.contrastA : lesson.understand.contrastB;

  return (
    <div
      data-testid="lesson-player"
      data-lesson-stage={stage}
      data-kids-mode={kidsMode ? 'true' : 'false'}
      className="bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] p-4 sm:p-5 space-y-4"
    >
      {/* Top Bar: Back + Stage Progress + EN/RU Toggle + XP */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          aria-label={t('lesson.backToLessons')}
          className="min-w-[44px] min-h-[44px] -ml-1.5 px-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('common.back')}
        </button>

        <div className="flex-1 max-w-[200px]">
          <div className="h-2 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleRussian}
            aria-pressed={showRuNotes}
            title={t('settings.ruHintsTitle')}
            className={`min-h-[40px] px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
              showRuNotes
                ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            {showRuNotes ? 'EN + RU' : 'EN'}
          </button>

          <span className="text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] tabular-nums whitespace-nowrap pl-1">
            +{earnedXp} XP
          </span>
        </div>
      </div>

      {locale !== 'en' && stage !== 'done' && !kidsMode && (
        <p
          data-testid="lesson-immersion-notice"
          className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200/80 dark:border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5"
        >
          {t('lesson.englishImmersionNotice')}
        </p>
      )}

      {/* Dynamic Stage Step Indicator */}
      {kidsMode ? (
        <div
          data-testid="lesson-kids-steps"
          className="grid grid-cols-3 gap-2"
          aria-label="Lesson progress steps"
        >
          {kidsSteps.map((step, idx) => {
            const labelKey =
              step.id === 'watch'
                ? 'lesson.kids.watch'
                : step.id === 'pick'
                  ? 'lesson.kids.pick'
                  : 'lesson.kids.build';
            return (
              <span
                key={step.id}
                className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-center whitespace-nowrap transition-colors ${
                  step.active
                    ? 'bg-emerald-600 text-white'
                    : step.done
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)]'
                }`}
              >
                {idx + 1}. {t(labelKey)}
              </span>
            );
          })}
        </div>
      ) : (
        <div
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
          aria-label="Lesson progress steps"
        >
          {visibleStages.map((item, idx) => {
            const isCurrent = item.id === stage;
            const isPast = activeStageIndex > idx || stage === 'done';
            return (
              <span
                key={item.id}
                className={`flex-1 min-w-[60px] px-2 py-1.5 rounded-lg text-[11px] font-semibold text-center whitespace-nowrap transition-colors ${
                  isCurrent
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                    : isPast
                      ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-[var(--surface-muted)] text-slate-400 dark:text-[var(--text-subtle)]'
                }`}
              >
                {idx + 1}. {t(item.shortKey)}
              </span>
            );
          })}
        </div>
      )}

      {/* ================================================================= */}
      {/* STAGE 1: EXPLORE — Switch words & watch meaning change live       */}
      {/* ================================================================= */}
      {stage === 'explore' && currentExplore && currentExploreDisplay && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {kidsMode
                ? `${lesson.estimatedLevel} · ${kidsOverride?.title ?? lesson.title}`
                : `${lesson.levelLabel ?? lesson.estimatedLevel} · ${lesson.title}`}
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
              {lesson.id==='build-a-sentence' && !kidsMode
                ? (locale==='ru'?'Посмотри, что делает кот':locale==='es'?'Mira qué hace el gato':'Watch what the cat does')
                : kidsMode
                ? (locale==='en' ? kidsOverride?.exploreHeading : undefined) ?? t('lesson.kids.tapToWatch')
                : lesson.exploreOptions.some((opt) => Boolean(opt.roleCue))
                  ? 'Switch scene roles to see when have becomes has'
                  : 'Tap a word to see the cat act it out'}
            </h2>
          </div>

          {isSightCinemaLesson && !kidsMode && (
            <div className="rounded-xl border border-slate-800/80 bg-[#0c1322] text-slate-100 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                  <Film className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white leading-snug">
                    Screening Room POV · see / look at / watch
                  </p>
                  <p className="text-[11px] text-slate-300 leading-snug mt-0.5">
                    Curved 2.39:1 cinema screen with low-muzzle whiskers &amp; live eye-reflection plane.
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="lesson-open-sight-cinema"
                onClick={() => setSightCinemaOpen(true)}
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>Open</span>
              </button>
            </div>
          )}

          {!kidsMode && lesson.exploreOptions.some((opt) => Boolean(opt.roleCue)) ? (
            <PossessionRoleExplorer
              options={lesson.exploreOptions}
              selectedIdx={exploreIdx}
              onSelectIdx={(idx) => {
                setExploreIdx(idx);
                setReplayNonce((n) => n + 1);
              }}
              onReplay={() => setReplayNonce((n) => n + 1)}
              onSpeak={onSpeak}
              showRussian={showRuNotes}
              slowMoEnabled={slowMoEnabled}
              onToggleSlowMo={onToggleSlowMo}
            />
          ) : (
            <>
              <div
                data-testid="lesson-explore-options"
                className={
                  kidsMode
                    ? 'grid grid-cols-2 gap-2.5'
                    : 'flex flex-wrap gap-1.5'
                }
              >
                {visibleExploreItems.map(({ opt, globalIdx }) => {
                  const active = globalIdx === exploreIdx;
                  const labelText = kidsMode && lesson.id!=='build-a-sentence'
                    ? applyKidsExploreOverride(lesson.id, opt).label
                    : opt.label;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setExploreIdx(globalIdx);
                        setReplayNonce((n) => n + 1);
                        speakIfKids(opt.exampleSentence);
                      }}
                      aria-pressed={active}
                      className={`rounded-xl border font-bold transition-colors ${
                        kidsMode
                          ? 'min-h-[56px] px-4 py-3 text-base'
                          : 'min-h-[44px] px-3 py-1.5 text-xs'
                      } ${
                        active
                          ? kidsMode
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-white'
                          : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      {labelText}
                    </button>
                  );
                })}
              </div>

              {kidsMode && exploreGroups.length > 1 && (
                <div
                  data-testid="lesson-kids-explore-pager"
                  className="flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    disabled={safeExplorePage === 0}
                    onClick={() => {
                      const prevPage = Math.max(0, safeExplorePage - 1);
                      setExplorePage(prevPage);
                      const nextIdx = prevPage * KIDS_MAX_EXPLORE_PER_PAGE;
                      setExploreIdx(nextIdx);
                      setReplayNonce((n) => n + 1);
                      const first = lesson.exploreOptions[nextIdx];
                      if (first) speakIfKids(first.exampleSentence);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)] disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {t('lesson.kids.prevSet')}
                  </button>
                  <span className="text-xs font-bold text-slate-500 dark:text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    {t('lesson.kids.groupLabel', {
                      current: safeExplorePage + 1,
                      total: exploreGroups.length,
                    })}
                  </span>
                  <button
                    type="button"
                    disabled={safeExplorePage >= exploreGroups.length - 1}
                    onClick={() => {
                      const nextPage = Math.min(exploreGroups.length - 1, safeExplorePage + 1);
                      setExplorePage(nextPage);
                      const nextIdx = nextPage * KIDS_MAX_EXPLORE_PER_PAGE;
                      setExploreIdx(nextIdx);
                      setReplayNonce((n) => n + 1);
                      const first = lesson.exploreOptions[nextIdx];
                      if (first) speakIfKids(first.exampleSentence);
                    }}
                    className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-bold text-slate-700 dark:text-[var(--text-secondary)] disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {t('lesson.kids.nextSet')}
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={
                        kidsMode
                          ? 'text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]'
                          : 'text-base font-bold text-slate-900 dark:text-[var(--text-primary)]'
                      }
                    >
                      <InteractiveText
                        as="span"
                        text={currentExplore.exampleSentence}
                        sourceContext={lessonSourceContext}
                      />
                    </p>
                    <p
                      className={
                        kidsMode
                          ? 'text-sm font-medium text-slate-700 dark:text-[var(--text-secondary)] mt-1'
                          : 'text-xs text-slate-700 dark:text-[var(--text-secondary)] mt-1 leading-relaxed'
                      }
                    >
                      <InteractiveText
                        as="span"
                        text={currentExploreDisplay.explanation}
                        sourceContext={lessonSourceContext}
                      />
                    </p>
                    {showRuNotes && (
                      <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                        {currentExploreDisplay.ruExplanation}
                      </p>
                    )}
                    {!kidsMode &&
                      (currentExplore.physicsCue ||
                        currentExplore.vectorFormula ||
                        currentExplore.contrastPair) && (
                        <Why3DBreakdownAccordion
                          resetKey={`explore-${lesson.id}-${exploreIdx}`}
                        >
                          {renderPhysicsBreakdown(currentExplore, 'neutral')}
                        </Why3DBreakdownAccordion>
                      )}
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSpeak(currentExplore.exampleSentence)}
                      aria-label={`Listen: ${currentExplore.exampleSentence}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplayNonce((n) => n + 1)}
                      aria-label="Replay cat demonstration"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <Play className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            data-testid="lesson-explore-continue-btn"
            onClick={() =>
              kidsMode
                ? advanceToNextAvailableStage('explore')
                : resetForNextStep('understand')
            }
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            {kidsMode ? t('lesson.kids.play') : t('lesson.continueToRule')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* STAGE 2: UNDERSTAND — Side-by-side pattern contrast               */}
      {/* ================================================================= */}
      {stage === 'understand' && (
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              {t('lesson.patternContrast', { track })}
            </p>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)] mt-0.5">
              {lesson.understand.title}
            </h2>
          </div>

          {isSightCinemaLesson && matchedVerbCluster && (
            <div className="rounded-xl border border-slate-800/80 bg-[#0c1322] text-slate-100 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Film className="w-4 h-4 text-emerald-300 shrink-0" />
                <p className="text-xs font-semibold text-white truncate">
                  Cinema POV: {matchedVerbCluster.nodes.map((n) => n.verb).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                data-testid="lesson-open-sight-cinema"
                onClick={() => setSightCinemaOpen(true)}
                className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-3 h-3 fill-current shrink-0" />
                <span>Open</span>
              </button>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 dark:bg-[var(--surface-subtle)] border border-slate-200 dark:border-[var(--border-hairline)] p-3.5 space-y-1.5">
            <p className="text-sm text-slate-800 dark:text-[var(--text-primary)] leading-relaxed">
              <InteractiveText
                as="span"
                text={lesson.understand.explanation}
                sourceContext={lessonSourceContext}
              />
            </p>
            {lesson.id!=='build-a-sentence' && lesson.trackNotes?.[track] && (
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                Tip ({track}):{' '}
                <InteractiveText
                  as="span"
                  text={lesson.trackNotes[track]}
                  sourceContext={lessonSourceContext}
                />
              </p>
            )}
            {showRuNotes && (
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed pt-1 border-t border-slate-200 dark:border-[var(--border-hairline)]">
                {lesson.understand.ruExplanation}
              </p>
            )}
          </div>

          {/* Interactive Contrast Toggle Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['A', 'B'] as const).map((side) => {
              const data =
                side === 'A' ? lesson.understand.contrastA : lesson.understand.contrastB;
              const active = contrastSide === side;
              return (
                <button
                  key={side}
                  type="button"
                  onClick={() => {
                    setContrastSide(side);
                    setReplayNonce((n) => n + 1);
                  }}
                  aria-pressed={active}
                  className={`text-left rounded-xl border p-3.5 transition-colors ${
                    active
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-emerald-500'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">{data.label}</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] mt-1">{data.example}</p>
                  <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1">{data.note}</p>
                </button>
              );
            })}
          </div>

          {(lesson.understand.physicsCue ||
            lesson.understand.vectorFormula ||
            lesson.understand.originLore) && (
            <Why3DBreakdownAccordion resetKey={`understand-${lesson.id}`}>
              {renderPhysicsBreakdown(lesson.understand, 'neutral')}
              {lesson.understand.originLore && (
                <OriginLoreAccordion
                  lore={lesson.understand.originLore}
                  showRussian={showRuNotes}
                  defaultOpen={true}
                />
              )}
            </Why3DBreakdownAccordion>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => onSpeak(currentContrast.example)}
              className="w-full sm:w-auto min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 inline-flex items-center justify-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              {t('lesson.hearContrast')}
            </button>

            <button
              type="button"
              onClick={() => advanceToNextAvailableStage('understand')}
              className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              {t('lesson.startPractice')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STAGES 3-6: CHOOSE / BUILD / APPLY / REVIEW EXERCISES             */}
      {/* ================================================================= */}
      {(stage === 'choose' || stage === 'build' || stage === 'apply' || stage === 'review') &&
        currentExercise && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-[var(--text-muted)] tabular-nums">
                  {kidsMode
                    ? `${stage === 'choose' ? t('lesson.kids.pick') : t('lesson.kids.build')} · ${exerciseIdx + 1} / ${stageExercises.length}`
                    : `${currentStageMeta ? t(currentStageMeta.shortKey) : t('lesson.stage.apply')} · ${exerciseIdx + 1} / ${stageExercises.length}`}
                </span>
                {!kidsMode && currentExercise.isTransfer && (
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    · New context
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="physics-hint-toggle"
                  aria-expanded={showHint}
                  onClick={() => {
                    const nextOpen = !showHint;
                    setShowHint(nextOpen);
                    if (nextOpen) {
                      setReactionType('thinking');
                      setReactionNonce((n) => n + 1);
                    }
                  }}
                  className={`min-h-[40px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                    showHint
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-950 dark:text-amber-300'
                      : 'bg-white dark:bg-[var(--surface-card)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  {kidsMode || lesson.id==='build-a-sentence' ? t('lesson.kids.hint') : t('lesson.physicsHintBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => onSpeak(currentExercise.spokenSentence)}
                  aria-label="Hear English sentence"
                  className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {t('common.listen')}
                </button>
                {kidsMode && (
                  <button
                    type="button"
                    onClick={() => setReplayNonce((n) => n + 1)}
                    aria-label="Replay cat demonstration"
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] inline-flex items-center justify-center shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
                <InteractiveText
                  as="span"
                  text={currentExercise.prompt}
                  sourceContext={lessonSourceContext}
                />
              </h2>
              {lesson.estimatedLevel === 'A1' &&
                stage === 'choose' &&
                exerciseIdx === 0 &&
                showRuNotes &&
                (currentExercise.ruPromptHint || currentExercise.ruHint) && (
                  <p
                    data-testid="lesson-first-a1-ru-hint"
                    className="text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-300 leading-snug"
                  >
                    {currentExercise.ruPromptHint ?? currentExercise.ruHint}
                  </p>
                )}
            </div>

            {showHint && (
              <div className="text-xs text-amber-950 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3.5 py-2.5 space-y-1">
                <p>
                  <span className="font-bold">{t('lesson.hintLabel')} </span>
                  <InteractiveText
                    as="span"
                    text={currentExercise.hint}
                    sourceContext={lessonSourceContext}
                  />
                </p>
                {showRuNotes && currentExercise.ruHint && (
                  <p className="text-amber-800 dark:text-amber-300">{currentExercise.ruHint}</p>
                )}
                {!kidsMode && lesson.id!=='build-a-sentence' && renderPhysicsBreakdown(currentExercise, 'amber')}
                {!kidsMode && lesson.id==='build-a-sentence' && <Why3DBreakdownAccordion resetKey={'first-hint-'+currentExercise.id}>{renderPhysicsBreakdown(currentExercise, 'amber')}</Why3DBreakdownAccordion>}
              </div>
            )}

            <ExerciseWidget
              reducedMotion={reducedMotion}
              kidsMode={kidsMode}
              onAutoSpeak={speakIfKids}
              exercise={currentExercise}
              feedback={feedback}
              showRussian={showRuNotes}
              selectedOption={selectedOption}
              onSelectOption={setSelectedOption}
              selectedTokenIndices={selectedTokenIndices}
              onChangeTokenIndices={setSelectedTokenIndices}
              typedAnswer={typedAnswer}
              onChangeTypedAnswer={setTypedAnswer}
              onPreviewScene={(s) => setPreviewSceneOverride(s)}
              onSubmitEnter={handleCheckAnswer}
            />

            {/* Feedback Banner */}
            {feedback !== 'idle' && (
              <div
                role="status"
                className={`rounded-xl p-3.5 border space-y-1.5 ${
                  feedback === 'correct'
                    ? 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-950'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className={kidsMode ? 'text-base font-bold' : 'text-sm font-bold'}>
                    {feedback === 'correct'
                      ? (kidsMode ? t('lesson.kids.greatJob') : t('lesson.feedbackCorrect'))
                      : (kidsMode ? t('lesson.kids.tryAgainShort') : t('lesson.feedbackWrong'))}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReplayNonce((n) => n + 1)}
                    className="text-xs font-semibold underline underline-offset-2 inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {t('lesson.replayScene')}
                  </button>
                </div>
                <p className={kidsMode ? 'text-sm font-medium leading-snug' : 'text-xs leading-relaxed'}>
                  <InteractiveText
                    as="span"
                    text={feedbackText}
                    sourceContext={lessonSourceContext}
                  />
                </p>
                {showRuNotes && currentExercise.ruExplanation && (
                  <p className="text-xs opacity-80 leading-relaxed">
                    {currentExercise.ruExplanation}
                  </p>
                )}
                {!kidsMode &&
                  (currentExercise.physicsCue ||
                    currentExercise.vectorFormula ||
                    currentExercise.contrastPair) && (
                    <Why3DBreakdownAccordion
                      resetKey={`feedback-${currentExercise.id}-${feedback}`}
                    >
                      {renderPhysicsBreakdown(
                        currentExercise,
                        feedback === 'correct' ? 'emerald' : 'rose'
                      )}
                    </Why3DBreakdownAccordion>
                  )}

                {!kidsMode && resolvedContrast && (
                  <div
                    data-testid="real-world-contrast-pair"
                    className={`pt-2.5 mt-2.5 border-t space-y-2.5 ${
                      feedback === 'correct' ? 'border-emerald-200/80 dark:border-emerald-800/70' : 'border-rose-200/80 dark:border-rose-800/70'
                    }`}
                  >
                    <button
                      type="button"
                      data-testid="contrast-pair-toggle"
                      aria-expanded={contrastPairOpen}
                      onClick={() => setContrastPairOpen((v) => !v)}
                      className="w-full min-h-[38px] flex items-center justify-between gap-2 text-left rounded-lg px-2 py-1 hover:bg-white/60 dark:hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] min-w-0">
                        <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                        <span>{t('lesson.contrastPairTitle')}</span>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)] hidden sm:inline">
                          {t('lesson.contrastPairCompare')}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 dark:text-[var(--text-muted)] shrink-0 transition-transform duration-200 ${
                          contrastPairOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {contrastPairOpen && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-testid="contrast-play-correct"
                        aria-pressed={activeContrastSide === 'correct'}
                        onClick={() => handlePlayContrastSide('correct')}
                        className={`text-left rounded-xl border p-3 transition-colors flex flex-col justify-between gap-2 ${
                          activeContrastSide === 'correct'
                            ? 'bg-white dark:bg-[var(--surface-card)] border-emerald-500 ring-1 ring-emerald-400/50 text-emerald-950 dark:text-emerald-300'
                            : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-emerald-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>{resolvedContrast.correctSide.badge}</span>
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] break-words">
                            {resolvedContrast.correctSide.label}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                            {resolvedContrast.correctSide.explanation}
                          </p>
                          {showRuNotes && resolvedContrast.correctSide.ruExplanation && (
                            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic leading-relaxed">
                              {resolvedContrast.correctSide.ruExplanation}
                            </p>
                          )}
                          {resolvedContrast.correctSide.vectorFormula && (
                            <p className="font-mono text-[10.5px] font-semibold text-slate-900 dark:text-[var(--text-primary)] bg-slate-100/90 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-1 block w-full break-words">
                              {resolvedContrast.correctSide.vectorFormula}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 pt-1.5 border-t border-slate-200/70">
                          <Play className="w-3 h-3 fill-current shrink-0" />
                          <span>
                            {activeContrastSide === 'correct'
                              ? 'Playing on 3D CatStage'
                              : 'Show correct 3D scene'}
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        data-testid="contrast-play-incorrect"
                        aria-pressed={activeContrastSide === 'incorrect'}
                        onClick={() => handlePlayContrastSide('incorrect')}
                        className={`text-left rounded-xl border p-3 transition-colors flex flex-col justify-between gap-2 ${
                          activeContrastSide === 'incorrect'
                            ? feedback === 'wrong'
                              ? 'bg-white dark:bg-[var(--surface-card)] border-rose-500 ring-1 ring-rose-400/50 text-rose-950'
                              : 'bg-white dark:bg-[var(--surface-card)] border-amber-500 ring-1 ring-amber-400/50 text-amber-950 dark:text-amber-300'
                            : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-900 dark:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div
                            className={`flex items-center gap-1.5 text-[11px] font-bold ${
                              feedback === 'wrong' ? 'text-rose-800 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {feedback === 'wrong' ? (
                              <X className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{resolvedContrast.incorrectSide.badge}</span>
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)] break-words">
                            {resolvedContrast.incorrectSide.label}
                          </p>
                          <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                            {resolvedContrast.incorrectSide.explanation}
                          </p>
                          {showRuNotes && resolvedContrast.incorrectSide.ruExplanation && (
                            <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] italic leading-relaxed">
                              {resolvedContrast.incorrectSide.ruExplanation}
                            </p>
                          )}
                          {resolvedContrast.incorrectSide.vectorFormula && (
                            <p className="font-mono text-[10.5px] font-semibold text-slate-900 dark:text-[var(--text-primary)] bg-slate-100/90 dark:bg-[var(--surface-muted)] border border-slate-200 dark:border-[var(--border-hairline)] rounded-md px-2 py-1 block w-full break-words">
                              {resolvedContrast.incorrectSide.vectorFormula}
                            </p>
                          )}
                        </div>
                        <div
                          className={`flex items-center gap-1.5 text-[11px] font-semibold pt-1.5 border-t border-slate-200/70 ${
                            feedback === 'wrong' ? 'text-rose-800 dark:text-rose-300' : 'text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          <Play className="w-3 h-3 fill-current shrink-0" />
                          <span>
                            {activeContrastSide === 'incorrect'
                              ? 'Playing on 3D CatStage'
                              : feedback === 'wrong'
                                ? 'Show my pick in 3D'
                                : 'Preview contrast in 3D'}
                          </span>
                        </div>
                      </button>
                    </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
              {feedback === 'idle' ? '' : `${feedback === 'correct' ? t('lesson.feedbackCorrect') : t('lesson.feedbackWrong')}. ${feedbackText}`}
            </div>

            {/* Action Buttons: Never allow skipping unanswered exercises */}
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.25rem)] lg:static z-20 bg-white/95 dark:bg-[var(--stage-control-bg)] backdrop-blur-xs pt-2 pb-1 -mx-1 px-1 rounded-xl border-t border-slate-100 dark:border-[var(--border-subtle)] lg:border-t-0 lg:bg-transparent lg:p-0 lg:m-0">
              {feedback === 'idle' ? (
                <button
                  type="button"
                  data-testid="lesson-check-answer-btn"
                  disabled={!canSubmit}
                  onClick={handleCheckAnswer}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 dark:bg-emerald-600 disabled:bg-slate-200 disabled:text-slate-400 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  {kidsMode ? t('lesson.kids.check') : t('lesson.checkAnswer')}
                </button>
              ) : feedback === 'wrong' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      actionGate.current.release(`answer:${exerciseKey}`);
                      clearInputState();
                    }}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t('common.tryAgain')}
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueExercise}
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-700 dark:text-[var(--text-secondary)] font-semibold text-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    {stage === 'review' ? t('lesson.keepForLater') : t('lesson.reviewLater')}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="lesson-continue-btn"
                  onClick={handleContinueExercise}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#6ED3A7] hover:bg-[#5bc294] text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  {kidsMode
                    ? exerciseIdx < stageExercises.length - 1
                      ? t('lesson.kids.next')
                      : stage === 'review' || (stage === 'apply' && missedIds.length === 0)
                        ? t('lesson.kids.done')
                        : t('lesson.kids.next')
                    : exerciseIdx < stageExercises.length - 1
                      ? t('common.continue')
                      : stage === 'apply' && missedIds.length > 0
                        ? `${t('lesson.stage.review')} (${missedIds.length})`
                        : stage === 'review' || (stage === 'apply' && missedIds.length === 0)
                          ? t('lesson.finishLesson')
                          : t('lesson.nextStage')}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

      {/* ================================================================= */}
      {/* DONE SUMMARY (behind celebratory LessonCompleteOverlay)           */}
      {/* ================================================================= */}
      {stage === 'done' && (
        <div className="py-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
            {missedIds.length === 0 ? (
              <CheckCircle2 className="w-7 h-7" />
            ) : (
              <Award className="w-7 h-7" />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {lesson.title} completed
            </h2>
            <p className="text-sm text-slate-600 dark:text-[var(--text-muted)] mt-1">
              First-attempt score: {firstAttemptCorrectIds.length} / {activeExercises.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
          >
            {t('lesson.backToLessons')}
          </button>
        </div>
      )}

      {cinemaClusterId && sightCinemaOpen && (
        <React.Suspense fallback={null}>
          <LazySightCinemaExperience
            clusterId={cinemaClusterId}
            reducedMotion={reducedMotion}
            soundEnabled={soundEnabled}
            onClose={() => setSightCinemaOpen(false)}
          />
        </React.Suspense>
      )}
    </div>
  );
};
