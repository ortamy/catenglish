import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { Lesson, UserProgress } from '../types/learning';

export interface GrammarRadarAxis {
  id:
    | 'sentence-order'
    | 'tenses-aspect'
    | 'modals-deduction'
    | 'passive-voice'
    | 'inversion-subjunctive'
    | 'space-lexicon';
  label: string;
  shortLabel: string;
  description: string;
  score: number; // 0..100
  completedLessons: number;
  totalLessons: number;
  averageAccuracy: number | null;
  pendingReviews: number;
  nextLessonId: string | null;
}

const AXIS_DEFINITIONS: Omit<
  GrammarRadarAxis,
  'score' | 'completedLessons' | 'totalLessons' | 'averageAccuracy' | 'pendingReviews' | 'nextLessonId'
>[] = [
  {
    id: 'sentence-order',
    label: 'Sentence Structure & Clauses',
    shortLabel: 'Clauses',
    description: 'SVO order, pronouns, relatives, and clause linking.',
  },
  {
    id: 'tenses-aspect',
    label: 'Tenses & Aspect',
    shortLabel: 'Tenses',
    description: 'Simple, continuous, perfect, participles, and conditionals.',
  },
  {
    id: 'modals-deduction',
    label: 'Modals & Past Deduction',
    shortLabel: 'Modals',
    description: 'Ability, obligation, modal perfects, and certainty.',
  },
  {
    id: 'passive-voice',
    label: 'Passive Voice & Focus',
    shortLabel: 'Passive',
    description: 'Receiver spotlight, by-agent vs. with-instrument.',
  },
  {
    id: 'inversion-subjunctive',
    label: 'Inversion & Subjunctive',
    shortLabel: 'Subjunctive',
    description: 'C1–C2 negative inversion, correlatives, and bare subjunctive.',
  },
  {
    id: 'space-lexicon',
    label: 'Space, Verbs & Lexicon',
    shortLabel: 'Verbs & Space',
    description: 'Prepositions, phrasal verbs, perception, and Word Detective.',
  },
];

export function classifyLessonAxes(lesson: Lesson): GrammarRadarAxis['id'][] {
  const tags = Array.from(new Set(lesson.reviewTags));
  const hasTag = (pattern: RegExp) => tags.some((t) => pattern.test(t));
  const axes = new Set<GrammarRadarAxis['id']>();

  if (
    lesson.id.includes('passive') ||
    hasTag(/passive|by-vs-with/)
  ) {
    axes.add('passive-voice');
  }

  if (
    lesson.id.includes('modal') ||
    hasTag(/modal|past-modals|deduction/)
  ) {
    axes.add('modals-deduction');
  }

  if (
    lesson.id === 'simple-continuous-perfect' ||
    lesson.id === 'am-is-are' ||
    hasTag(/aspect-contrast|simple-continuous-perfect|be-verb|conditional|participle/)
  ) {
    axes.add('tenses-aspect');
  }

  if (
    hasTag(/inversion|cleft|subjunctive|mandative|correlative|concessive|ellipsis|fronting/)
  ) {
    axes.add('inversion-subjunctive');
  }

  if (
    lesson.category === 'sentence-structure' ||
    lesson.category === 'pronouns-verbs' ||
    hasTag(/svo|pronoun|relative|register|hedging|cleft/)
  ) {
    axes.add('sentence-order');
  }

  if (
    lesson.category === 'prepositions' ||
    lesson.category === 'verbs-perspective' ||
    lesson.category === 'perception' ||
    lesson.category === 'phrasal-verbs' ||
    lesson.category === 'vocabulary' ||
    hasTag(/too-vs-enough|ed-vs-ing|word-formation|noun-suffixes|collocation-precision|c1-prepositions/)
  ) {
    axes.add('space-lexicon');
  }

  // Fallback guarantee so every curriculum lesson strengthens at least one axis
  if (axes.size === 0) {
    axes.add('sentence-order');
  }

  return Array.from(axes);
}

function reviewItemMatchesAxis(reviewTag: string, axisId: GrammarRadarAxis['id']): boolean {
  switch (axisId) {
    case 'passive-voice':
      return /passive|by-vs-with|relative/.test(reviewTag);
    case 'modals-deduction':
      return /modal|past-modals|deduction|obligation/.test(reviewTag);
    case 'tenses-aspect':
      return /aspect|tenses|simple-continuous-perfect|conditional|participle|be-verb/.test(reviewTag);
    case 'inversion-subjunctive':
      return /inversion|subjunctive|mandative|correlative|concessive|ellipsis|fronting|cleft/.test(
        reviewTag
      );
    case 'sentence-order':
      return /svo|pronoun|relative|register|hedging|cleft|word-order/.test(reviewTag);
    case 'space-lexicon':
      return /preposition|phrasal|bring-vs-take|borrow-vs-lend|look-for|hear-vs-listen|see-vs-watch|word-formation|noun-suffix|ed-vs-ing|too-vs-enough|in-on-at/.test(
        reviewTag
      );
  }
}

export function computeGrammarRadarProfile(
  progress: UserProgress,
  lessons: Lesson[]
): GrammarRadarAxis[] {
  const detectiveBoost =
    WORD_DETECTIVE_CASES.length > 0
      ? progress.solvedDetectiveIds.length / WORD_DETECTIVE_CASES.length
      : 0;

  return AXIS_DEFINITIONS.map((def) => {
    const matchingLessons = lessons.filter((l) => classifyLessonAxes(l).includes(def.id));
    const completed = matchingLessons.filter((l) => Boolean(progress.lessonRecords[l.id]));
    const accuracies = completed.map(
      (l) => progress.lessonRecords[l.id]?.bestAccuracy ?? 0
    );
    const avgAccuracy =
      accuracies.length > 0
        ? Math.round(accuracies.reduce((sum, n) => sum + n, 0) / accuracies.length)
        : null;

    const pendingReviews = progress.reviewQueue.filter(
      (item) =>
        reviewItemMatchesAxis(item.reviewTag, def.id) ||
        matchingLessons.some((l) => l.id === item.lessonId)
    ).length;

    const coverageRatio =
      matchingLessons.length > 0 ? completed.length / matchingLessons.length : 0;
    const accuracyRatio = avgAccuracy !== null ? avgAccuracy / 100 : 0;

    let rawScore =
      completed.length === 0
        ? 0
        : Math.round((coverageRatio * 0.55 + accuracyRatio * 0.45) * 100);

    if (def.id === 'space-lexicon' && detectiveBoost > 0) {
      rawScore = Math.min(100, rawScore + Math.round(detectiveBoost * 20));
    }

    const penalty = Math.min(15, pendingReviews * 4);
    const score = Math.max(0, Math.min(100, rawScore - penalty));

    const nextLesson =
      matchingLessons.find((l) => progress.lessonRecords[l.id]?.needsReview) ??
      matchingLessons.find((l) => !progress.lessonRecords[l.id]) ??
      matchingLessons[0] ??
      null;

    return {
      ...def,
      score,
      completedLessons: completed.length,
      totalLessons: matchingLessons.length,
      averageAccuracy: avgAccuracy,
      pendingReviews,
      nextLessonId: nextLesson ? nextLesson.id : null,
    };
  });
}
