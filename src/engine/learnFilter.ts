import {
  CefrLevel,
  CurriculumTopicMeta,
  Lesson,
  LessonCategory,
  LessonRecord,
  ReviewItem,
} from '../types/learning';

export type LearnCategoryFilter = 'all' | 'grammar' | 'vocabulary' | 'conversational';
export type LearnCompletionFilter = 'all' | 'uncompleted' | 'completed' | 'needs-review';

export const LEARN_CATEGORY_OPTIONS: {
  id: LearnCategoryFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All Types' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'conversational', label: 'Conversational' },
];

export const LEARN_COMPLETION_OPTIONS: {
  id: LearnCompletionFilter;
  label: string;
}[] = [
  { id: 'all', label: 'All Status' },
  { id: 'uncompleted', label: 'Uncompleted' },
  { id: 'completed', label: 'Completed' },
  { id: 'needs-review', label: 'Needs Review' },
];

export function mapCategoryToFilterGroup(
  category: LessonCategory
): Exclude<LearnCategoryFilter, 'all'> {
  if (
    category === 'grammar' ||
    category === 'sentence-structure' ||
    category === 'pronouns-verbs' ||
    category === 'prepositions'
  ) {
    return 'grammar';
  }
  if (
    category === 'vocabulary' ||
    category === 'verbs-perspective' ||
    category === 'perception'
  ) {
    return 'vocabulary';
  }
  return 'conversational';
}

export function getCategoryGroupLabel(category: LessonCategory): string {
  const group = mapCategoryToFilterGroup(category);
  if (group === 'grammar') return 'Grammar';
  if (group === 'vocabulary') return 'Vocabulary';
  return 'Conversational';
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getLessonSearchHaystack(lesson: Lesson): string {
  const parts: (string | undefined)[] = [
    lesson.title,
    lesson.subtitle,
    lesson.estimatedLevel,
    lesson.levelLabel,
    getCategoryGroupLabel(lesson.category),
    ...lesson.objectives,
    ...lesson.reviewTags,
    lesson.understand.title,
    lesson.understand.contrastA.label,
    lesson.understand.contrastA.example,
    lesson.understand.contrastB.label,
    lesson.understand.contrastB.example,
  ];

  for (const opt of lesson.exploreOptions) {
    parts.push(opt.label, opt.exampleSentence);
  }

  for (const ex of lesson.exercises) {
    parts.push(
      ex.prompt,
      ex.spokenSentence,
      ex.correctAnswer,
      ex.gapTemplate,
      ex.reviewTag
    );
    if (ex.acceptedAnswers) {
      parts.push(...ex.acceptedAnswers);
    }
    if (ex.tokens) {
      parts.push(...ex.tokens);
    }
  }

  return parts.filter((v): v is string => Boolean(v)).join(' ').toLowerCase();
}

function matchesCombined(combinedLower: string, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const terms = normalizedQuery.split(' ').filter(Boolean);
  return terms.every((term) => combinedLower.includes(term));
}

export function lessonMatchesCompletionStatus(
  lessonId: string,
  completionStatus: LearnCompletionFilter,
  lessonRecords?: Record<string, LessonRecord>
): boolean {
  if (completionStatus === 'all') return true;
  const record = lessonRecords?.[lessonId];
  if (completionStatus === 'uncompleted') {
    return !record;
  }
  if (completionStatus === 'completed') {
    return Boolean(record);
  }
  // 'needs-review'
  return Boolean(record?.needsReview);
}

export function filterReadyLessons(
  lessons: Lesson[],
  options: {
    level?: CefrLevel | 'all';
    category?: LearnCategoryFilter;
    completionStatus?: LearnCompletionFilter;
    lessonRecords?: Record<string, LessonRecord>;
    query?: string;
  }
): Lesson[] {
  const level = options.level ?? 'all';
  const category = options.category ?? 'all';
  const completionStatus = options.completionStatus ?? 'all';
  const q = normalizeSearchQuery(options.query ?? '');

  return lessons.filter((lesson) => {
    if (level !== 'all' && lesson.estimatedLevel !== level) {
      return false;
    }
    if (category !== 'all' && mapCategoryToFilterGroup(lesson.category) !== category) {
      return false;
    }
    if (!lessonMatchesCompletionStatus(lesson.id, completionStatus, options.lessonRecords)) {
      return false;
    }
    if (!q) return true;
    return matchesCombined(getLessonSearchHaystack(lesson), q);
  });
}

export function filterRoadmapTopics(
  roadmap: CurriculumTopicMeta[],
  options: {
    level?: CefrLevel | 'all';
    category?: LearnCategoryFilter;
    query?: string;
    status?: 'ready' | 'coming-soon' | 'all';
  }
): CurriculumTopicMeta[] {
  const level = options.level ?? 'all';
  const category = options.category ?? 'all';
  const status = options.status ?? 'all';
  const q = normalizeSearchQuery(options.query ?? '');

  return roadmap.filter((topic) => {
    if (level !== 'all' && topic.estimatedLevel !== level) {
      return false;
    }
    if (category !== 'all' && mapCategoryToFilterGroup(topic.category) !== category) {
      return false;
    }
    if (status !== 'all' && topic.status !== status) {
      return false;
    }
    const combined = [
      topic.title,
      topic.subtitle,
      topic.estimatedLevel,
      topic.levelLabel,
      getCategoryGroupLabel(topic.category),
      ...topic.objectives,
      ...topic.explanations,
      ...topic.examples,
      ...topic.reviewTags,
    ]
      .filter((v): v is string => Boolean(v))
      .join(' ')
      .toLowerCase();
    return matchesCombined(combined, q);
  });
}

export function pickContinueLesson(
  lessons: Lesson[],
  lessonRecords: Record<string, LessonRecord>
): { lesson: Lesson; mode: 'start' | 'continue' | 'review' } | null {
  if (lessons.length === 0) return null;
  const completedIds = lessons.filter(lesson => Boolean(lessonRecords[lesson.id]));
  if (completedIds.length === 0) {
    return { lesson: lessons[0], mode: 'start' };
  }

  const nextUncompleted = lessons.find((l) => !lessonRecords[l.id]);
  if (nextUncompleted) {
    return { lesson: nextUncompleted, mode: 'continue' };
  }

  const due = lessons.find((l) => lessonRecords[l.id]?.needsReview);
  if (due) {
    return { lesson: due, mode: 'review' };
  }

  // Fallback to most recently completed lesson
  let latestLesson = lessons[lessons.length - 1];
  let latestIso = '';
  for (const lesson of lessons) {
    const rec = lessonRecords[lesson.id];
    if (rec && rec.lastCompletedAt >= latestIso) {
      latestIso = rec.lastCompletedAt;
      latestLesson = lesson;
    }
  }
  return { lesson: latestLesson, mode: 'continue' };
}

/** Count only lessons that still exist in the currently published curriculum. */
export function getCatalogCompletionCount(lessons: Lesson[], lessonRecords: Record<string, LessonRecord>): number {
  return lessons.filter(lesson => Boolean(lessonRecords[lesson.id])).length;
}

/** Surface spaced repetitions without blocking the learner's new lesson path.
 * Historic/deleted lessons and future review dates are not offered.
 */
export function pickDueReviewLesson(lessons: Lesson[], queue: ReviewItem[], todayIso: string): Lesson | null {
  const lessonById = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const target = queue.filter(item =>
    item.sourceKind !== 'game' && item.sourceKind !== 'detective' && item.sourceKind !== 'quick-session' &&
    (!item.nextReviewDateIso || item.nextReviewDateIso <= todayIso) &&
    lessonById.get(item.lessonId)?.exercises.some(ex => ex.id === item.exerciseId)
  ).sort((a,b) => (a.nextReviewDateIso ?? a.missedAtIso).localeCompare(b.nextReviewDateIso ?? b.missedAtIso) ||
    b.timesMissed - a.timesMissed || a.id.localeCompare(b.id))[0];
  return target ? lessonById.get(target.lessonId) ?? null : null;
}
