import { KIDS_LESSON_OVERRIDES, type KidsLessonOverride } from '../data/kidsLessonOverrides';
import type { AgeTrack, CefrLevel, ExerciseItem, ExploreOption } from '../types/learning';

export type LessonFlowStage =
  | 'explore'
  | 'understand'
  | 'choose'
  | 'build'
  | 'apply'
  | 'review'
  | 'done';

export const KIDS_MAX_EXPLORE_PER_PAGE = 4;

export function isKidsLessonMode(track: AgeTrack): boolean {
  return track === 'kids';
}

export function getKidsLessonOverride(lessonId: string): KidsLessonOverride | null {
  return KIDS_LESSON_OVERRIDES[lessonId] ?? null;
}

/**
 * In Kids Mode on A1, drop text-heavy typed-answer and correct-error items
 * so young learners focus on visual selection, matching, and word building.
 * Falls back to the full list if filtering would leave zero exercises.
 */
export function filterExercisesForTrack(
  exercises: ExerciseItem[],
  track: AgeTrack,
  level: CefrLevel
): ExerciseItem[] {
  if (!isKidsLessonMode(track) || level !== 'A1') {
    return exercises;
  }
  const filtered = exercises.filter(
    (ex) => ex.type !== 'typed-answer' && ex.type !== 'correct-error'
  );
  return filtered.length > 0 ? filtered : exercises;
}

/**
 * Splits oversized explore option lists (e.g. 12 prepositions) into tactile
 * groups of at most `pageSize` buttons so kids see 3-4 big choices at once.
 */
export function groupExploreOptionsForKids(
  options: ExploreOption[],
  pageSize: number = KIDS_MAX_EXPLORE_PER_PAGE
): ExploreOption[][] {
  const safeSize = Math.max(1, Math.floor(pageSize));
  if (options.length <= safeSize) {
    return options.length > 0 ? [options] : [];
  }
  const groups: ExploreOption[][] = [];
  for (let i = 0; i < options.length; i += safeSize) {
    groups.push(options.slice(i, i + safeSize));
  }
  return groups;
}

export interface KidsVisualStep {
  id: 'watch' | 'pick' | 'build';
  active: boolean;
  done: boolean;
}

/**
 * Maps internal lesson stages onto a simple 3-step visual flow for kids:
 * Watch -> Pick -> Build.
 */
export function getKidsVisualSteps(stage: LessonFlowStage): KidsVisualStep[] {
  const activeStep: 'watch' | 'pick' | 'build' | 'done' =
    stage === 'explore' || stage === 'understand'
      ? 'watch'
      : stage === 'choose'
        ? 'pick'
        : stage === 'build' || stage === 'apply' || stage === 'review'
          ? 'build'
          : 'done';

  const order: ('watch' | 'pick' | 'build')[] = ['watch', 'pick', 'build'];
  const activeIdx = activeStep === 'done' ? order.length : order.indexOf(activeStep);

  return order.map((id, idx) => ({
    id,
    active: activeStep === id,
    done: idx < activeIdx,
  }));
}

/**
 * Computes the next stage in Kids Mode, skipping the text-heavy 'understand'
 * rule lecture so kids go directly from Watch (Explore) to Pick (Choose).
 */
export function getNextStageForKids(
  fromStage: LessonFlowStage,
  activeExercises: ExerciseItem[],
  missedIds: string[]
): LessonFlowStage {
  const order: LessonFlowStage[] = ['explore', 'choose', 'build', 'apply', 'review', 'done'];
  const normalizedFrom: LessonFlowStage = fromStage === 'understand' ? 'explore' : fromStage;
  const startIdx = order.indexOf(normalizedFrom) + 1;

  for (let i = startIdx; i < order.length; i++) {
    const candidate = order[i];
    if (candidate === 'choose' || candidate === 'build' || candidate === 'apply') {
      if (activeExercises.some((e) => e.stage === candidate)) {
        return candidate;
      }
    } else if (candidate === 'review') {
      if (missedIds.length > 0) {
        return 'review';
      }
    } else if (candidate === 'done') {
      return 'done';
    }
  }
  return 'done';
}

/**
 * Applies kid-friendly copy overrides to an explore option when available.
 */
export function applyKidsExploreOverride(
  lessonId: string,
  option: ExploreOption
): { label: string; explanation: string; ruExplanation: string } {
  const override = getKidsLessonOverride(lessonId)?.explore[option.id];
  if (override) {
    return {
      label: override.label,
      explanation: override.explanation,
      ruExplanation: override.ruExplanation ?? option.ruExplanation,
    };
  }
  return {
    label: option.label.split('·')[0].split('(')[0].trim() || option.label,
    explanation: option.exampleSentence,
    ruExplanation: option.ruExplanation,
  };
}

/**
 * Applies kid-friendly copy overrides to an exercise item without mutating source data.
 */
export function applyKidsExerciseOverride(
  lessonId: string,
  exercise: ExerciseItem
): ExerciseItem {
  const override = getKidsLessonOverride(lessonId)?.exercises[exercise.id];
  if (!override) {
    return exercise;
  }
  return {
    ...exercise,
    prompt: override.prompt ?? exercise.prompt,
    hint: override.hint ?? exercise.hint,
    ruHint: override.ruHint ?? exercise.ruHint,
    ruPromptHint: override.ruPromptHint ?? exercise.ruPromptHint,
    explanation: override.explanation ?? exercise.explanation,
    ruExplanation: override.ruExplanation ?? exercise.ruExplanation,
    sceneChoices:
      override.sceneChoiceLabels && exercise.sceneChoices
        ? exercise.sceneChoices.map((choice) => ({
            ...choice,
            label: override.sceneChoiceLabels?.[choice.id] ?? choice.label,
          }))
        : exercise.sceneChoices,
  };
}

/**
 * Ensures the 3D CatStage bottom caption stays kid-friendly and free of
 * physics jargon ("energy flows", "force chain", "vector", "anchor", etc.).
 */
export function withKidsSceneCaption<T extends { caption: string }>(
  scene: T,
  preferredCaption?: string
): T {
  const cleanPreferred = preferredCaption?.trim();
  if (cleanPreferred) {
    return scene.caption === cleanPreferred ? scene : { ...scene, caption: cleanPreferred };
  }
  const stripped = scene.caption.split('·')[0].trim();
  return {
    ...scene,
    caption: stripped || scene.caption,
  };
}
