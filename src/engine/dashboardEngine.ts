import {
  BadgeDefinition,
  CefrLevel,
  CurriculumTopicMeta,
  Lesson,
  SceneSpec,
  UserProgress,
} from '../types/learning';
import { getTodayIso, shiftIsoDate, shuffleDeterministically } from './progressEngine';
import {
  classifyLessonAxes,
  computeGrammarRadarProfile,
  GrammarRadarAxis,
} from './radarMetrics';
import { VocabDeckStats } from './vocabDeckEngine';

export interface RecommendedAction {
  kind: 'review-lesson' | 'next-lesson' | 'mastery-practice';
  lesson: Lesson;
  ctaLabel: string;
  eyebrow: string;
  reason: string;
}

export interface ProficiencyRecommendationItem {
  lesson: Lesson;
  matchKind: 'review' | 'weak-axis' | 'next-step' | 'stretch' | 'refresh';
  signalLabel: string;
  reason: string;
  ctaLabel: string;
  axisId: GrammarRadarAxis['id'];
  axisLabel: string;
  axisShortLabel: string;
  axisScore: number;
  previousBestAccuracy: number | null;
  queuedMistakes: number;
  score: number;
}

export interface ProficiencyRecommendationResult {
  activeCefrLevel: CefrLevel;
  activeCefrLabel: string;
  overallAccuracy: number | null;
  focusAxis: GrammarRadarAxis | null;
  pendingReviewCount: number;
  completedCount: number;
  allMastered: boolean;
  items: ProficiencyRecommendationItem[];
}

export interface CefrMatrixEntry {
  level: CefrLevel;
  label: string;
  readyTotal: number;
  readyCompleted: number;
  percent: number;
  roadmapTotal: number;
  avgAccuracy: number | null;
  nextLessonId: string | null;
}

export interface DailyChecklistItem {
  id: 'complete-lesson' | 'daily-xp' | 'vocab-review' | 'detective-clue';
  label: string;
  detail: string;
  done: boolean;
  actionLabel: string;
  actionTarget: 'start-lesson' | 'vocab-deck' | 'detective' | 'learn';
}

export interface DailyGoalSummary {
  todayXp: number;
  dailyGoalXp: number;
  percent: number;
  remainingXp: number;
  goalMet: boolean;
  checklist: DailyChecklistItem[];
  completedChecklistCount: number;
}

export interface WeeklyDayPoint {
  dateIso: string;
  dayShort: string;
  xp: number;
  lessonsCompleted: number;
  metGoal: boolean;
  isToday: boolean;
}

export interface WeeklyMomentumSummary {
  days: WeeklyDayPoint[];
  totalXp: number;
  totalLessons: number;
  activeDays: number;
  goalDaysMet: number;
  maxDayXp: number;
}

export interface BadgeMilestoneSummary {
  badge: BadgeDefinition;
  currentValue: number;
  targetValue: number;
  percent: number;
  remainingLabel: string;
}

export interface DashboardQuickCheck {
  id: string;
  level: CefrLevel;
  topic: string;
  prompt: string;
  sentence: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  ruExplanation: string;
  lessonId: string;
}

export interface DailyGrammarNugget {
  id: string;
  level: CefrLevel;
  topic: string;
  title: string;
  tip: string;
  ruTip: string;
  exampleCorrect: string;
  exampleContrast: string;
  lessonId: string;
}

const CEFR_LEVEL_TITLES: Record<CefrLevel, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper-Int.',
  C1: 'Advanced',
  C2: 'Mastery',
};

const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

export const DASHBOARD_QUICK_CHECKS: DashboardQuickCheck[] = [
  {
    id: 'qc-a-brush-to-brush',
    level: 'A1',
    topic: '[a] Object vs. [to →] Launch Vector',
    prompt: 'You want to point at the physical bristled item resting on the counter.',
    sentence: 'Hand me ___ green brush beside the bowl.',
    options: ['a', 'to', 'in', 'into'],
    correctAnswer: 'a',
    explanation: '[a] works as Object Packaging isolating one static item resting in space ("a brush"); [to →] fires that word as a motion vector ("to brush the cat").',
    ruExplanation: '[a] упаковывает один неподвижный предмет в пространстве («щётка»), а [to →] запускает его как вектор действия («расчёсывать»).',
    lessonId: 'build-a-sentence',
  },
  {
    id: 'qc-borrow-lend',
    level: 'A2',
    topic: 'Directional Transfer: Borrow ← vs. Lend →',
    prompt: 'You want to pull a friend’s pen INWARD toward yourself for five minutes.',
    sentence: 'Can I ___ your pen for a moment?',
    options: ['borrow', 'lend', 'give', 'fetch'],
    correctAnswer: 'borrow',
    explanation: 'Borrow draws an object vector INWARD from someone toward you (← from); lend pushes the vector OUTWARD from you to someone else (→ to).',
    ruExplanation: 'Borrow тянет предмет К ТЕБЕ (← from), а lend направляет его ОТ ТЕБЯ к другому (→ to).',
    lessonId: 'borrow-lend',
  },
  {
    id: 'qc-bored-boring',
    level: 'B1',
    topic: 'Receiver [-ed] vs. Emitter [-ing]',
    prompt: 'Energy radiated OUT from the monotonous talk and landed INSIDE the listeners.',
    sentence: 'The lecture dragged on, so the students felt ___.',
    options: ['bored', 'boring', 'boringly', 'bore'],
    correctAnswer: 'bored',
    explanation: '[-ed] captures the Internal Receiver absorbing energy ("students felt bored"); [-ing] marks the External Emitter radiating dullness outward ("a boring lecture").',
    ruExplanation: '[-ed] — внутреннее состояние приёмника, поглотившего эффект; [-ing] — внешний источник, излучающий скуку наружу.',
    lessonId: 'bored-boring',
  },
  {
    id: 'qc-look-find',
    level: 'A2',
    topic: 'Search Sweep vs. Target Lock',
    prompt: 'The radar beam is still sweeping behind obstacles — no contact click yet.',
    sentence: 'She is still ___ her keys under the sofa.',
    options: ['looking for', 'finding', 'found', 'discovering'],
    correctAnswer: 'looking for',
    explanation: '"Look for" sweeps a scanning gaze cone through space; "find" snaps the target lock the instant you touch the lost item.',
    ruExplanation: '"Look for" — широкий луч поиска в пространстве; "find" — мгновенный захват найденной цели.',
    lessonId: 'look-for-find',
  },
  {
    id: 'qc-hear-listen',
    level: 'A2',
    topic: 'Passive Waves vs. Aimed Beam',
    prompt: 'Aim a focused beam of attention straight onto the audio track.',
    sentence: 'I like to ___ to English podcasts while walking.',
    options: ['listen', 'hear', 'notice', 'sound'],
    correctAnswer: 'listen',
    explanation: 'Sound strikes open ears automatically (hear); "listen to" uses particle [to →] to lock an intentional focus beam onto a source.',
    ruExplanation: 'Hear — звуковая волна сама бьёт в ухо; listen to направляет туда сфокусированный луч внимания через [to →].',
    lessonId: 'hear-listen',
  },
  {
    id: 'qc-in-on-at-time',
    level: 'A1',
    topic: 'Volume [IN], Surface [ON], Pinpoint [AT]',
    prompt: 'Pin this weekly meetup onto a flat day tile on the calendar.',
    sentence: 'Our speaking club meets ___ Wednesday.',
    options: ['on', 'in', 'at', 'by'],
    correctAnswer: 'on',
    explanation: 'Think geometry: ON pins onto a 2D surface or calendar day tile (on Wednesday), IN encloses inside a 3D box/month, AT snaps onto an exact clock tick.',
    ruExplanation: 'Геометрия времени: ON крепит событие на плоскую плитку дня (on Wednesday), IN помещает внутрь объёма месяца, AT ставит точку на часах.',
    lessonId: 'in-on-at',
  },
  {
    id: 'qc-passive-by-with',
    level: 'B1',
    topic: 'Force Source [by] vs. Contact Tool [with]',
    prompt: 'The marker had no will of its own — it served purely as the physical tool.',
    sentence: 'The note was written ___ a green marker.',
    options: ['with', 'by', 'from', 'of'],
    correctAnswer: 'with',
    explanation: 'Trace the force backward: [by] anchors the living Originator behind the move, while [with] hooks onto the passive physical tool touching the page.',
    ruExplanation: 'Вектор причины: [by] указывает на живой источник энергии, а [with] — на физический инструмент касания.',
    lessonId: 'b1-passive-voice-blueprint',
  },
  {
    id: 'qc-modal-perfect',
    level: 'B2',
    topic: 'Backward Sightline Deduction',
    prompt: 'Physical evidence (soaked streets) beams certainty straight backward to last night.',
    sentence: 'It ___ rained heavily overnight.',
    options: ['must have', 'should have', 'can’t have', 'might not'],
    correctAnswer: 'must have',
    explanation: 'Present wet pavement sends a high-pressure certainty sightline backward: "must have + V3" locks onto the clear past cause.',
    ruExplanation: 'Мокрый асфальт даёт жёсткий вектор уверенности назад во времени: "must have + V3".',
    lessonId: 'b2-modal-perfects-blueprint',
  },
  {
    id: 'qc-negative-inversion',
    level: 'C1',
    topic: 'Fronted Plinth Inversion',
    prompt: 'Moving limiter "Seldom" onto the front plinth pulls the fulcrum ahead of the actor.',
    sentence: 'Seldom ___ seen such rapid progress in one term.',
    options: ['have I', 'I have', 'did I saw', 'was I'],
    correctAnswer: 'have I',
    explanation: 'Dragging a negative limiter ("Seldom") onto the front plinth flips torque so the auxiliary fulcrum steps ahead of the anchor ("have I seen").',
    ruExplanation: 'Вынос ограничителя на передний подиум вытягивает опорный рычаг вперёд актёра: "have I seen".',
    lessonId: 'negative-inversion',
  },
];

export function getRecommendedNextAction(
  progress: UserProgress,
  lessons: Lesson[]
): RecommendedAction {
  const sortedLessons = [...lessons].sort((a, b) => a.order - b.order);
  const completedCount = Object.keys(progress.lessonRecords).length;

  const reviewLesson = sortedLessons.find(
    (l) => progress.lessonRecords[l.id]?.needsReview
  );
  if (reviewLesson) {
    return {
      kind: 'review-lesson',
      lesson: reviewLesson,
      ctaLabel: 'Review Lesson',
      eyebrow: 'Priority Review',
      reason: 'Revisit missed items or boost accuracy above 80% in this interactive scene.',
    };
  }

  const preferredMinLevelIdx =
    progress.preferredCefrLevel === 'B1+'
      ? 2
      : progress.preferredCefrLevel === 'A2'
        ? 1
        : 0;
  const preferredUnfinished =
    preferredMinLevelIdx > 0
      ? sortedLessons.find(
          (l) =>
            !progress.lessonRecords[l.id] &&
            CEFR_ORDER.indexOf(l.estimatedLevel) >= preferredMinLevelIdx
        )
      : undefined;
  const nextUnfinished =
    preferredUnfinished ?? sortedLessons.find((l) => !progress.lessonRecords[l.id]);
  if (nextUnfinished) {
    return {
      kind: 'next-lesson',
      lesson: nextUnfinished,
      ctaLabel: completedCount === 0 ? 'Start First Lesson' : 'Continue Lesson',
      eyebrow: completedCount === 0 ? 'Recommended Start' : 'Up Next on Your Path',
      reason:
        completedCount === 0 && nextUnfinished.order === 1
          ? 'Begin with the 3D Domino Chain (Actor → Action Vector → Target) and build momentum.'
          : `${nextUnfinished.objectives[0] ?? nextUnfinished.subtitle}`,
    };
  }

  const lowestAccuracy = [...sortedLessons].sort((a, b) => {
    const accA = progress.lessonRecords[a.id]?.bestAccuracy ?? 100;
    const accB = progress.lessonRecords[b.id]?.bestAccuracy ?? 100;
    return accA - accB;
  })[0];

  return {
    kind: 'mastery-practice',
    lesson: lowestAccuracy ?? sortedLessons[0],
    ctaLabel: 'Practice Mastery',
    eyebrow: 'Full Curriculum Complete',
    reason: 'All interactive lessons completed — sharpen your lowest-accuracy topic.',
  };
}

function formatTagHuman(tag: string): string {
  return tag
    .replace(/^(b1|b2|c1|c2)-/, '')
    .replace(/-/g, ' ');
}

export function computeProficiencyRecommendations(
  progress: UserProgress,
  lessons: Lesson[],
  radarAxes?: GrammarRadarAxis[],
  limit = 3
): ProficiencyRecommendationResult {
  const axes = radarAxes ?? computeGrammarRadarProfile(progress, lessons);
  const axisById = new Map(axes.map((a) => [a.id, a]));
  const completedCount = Object.keys(progress.lessonRecords).length;
  const overallAccuracy =
    progress.firstAttemptTotal > 0
      ? Math.round((progress.firstAttemptCorrect / progress.firstAttemptTotal) * 100)
      : null;

  // 1. Infer learner's active CEFR proficiency frontier from completed lessons & accuracy
  const levelStats = CEFR_ORDER.map((level) => {
    const levelLessons = lessons.filter((l) => l.estimatedLevel === level);
    const completed = levelLessons.filter((l) => Boolean(progress.lessonRecords[l.id]));
    const avgAcc =
      completed.length > 0
        ? completed.reduce(
            (sum, l) => sum + (progress.lessonRecords[l.id]?.bestAccuracy ?? 0),
            0
          ) / completed.length
        : null;
    return {
      level,
      total: levelLessons.length,
      completed: completed.length,
      avgAcc,
    };
  });

  let frontierIdx = 0;
  for (let i = 0; i < CEFR_ORDER.length - 1; i++) {
    const cur = levelStats[i];
    const ratio = cur.total > 0 ? cur.completed / cur.total : 0;
    const completedAllAtLevel = cur.total > 0 && cur.completed === cur.total && (cur.avgAcc ?? 0) >= 70;
    const strongMajorityAtLevel = ratio >= 0.6 && (cur.avgAcc ?? 0) >= 80;
    const provenHigherLevel = levelStats.slice(i + 1).some((later) => {
      const laterLessons = lessons.filter((l) => l.estimatedLevel === later.level);
      return laterLessons.some(
        (l) => (progress.lessonRecords[l.id]?.bestAccuracy ?? 0) >= 75
      );
    });

    if (completedAllAtLevel || strongMajorityAtLevel || provenHigherLevel) {
      frontierIdx = i + 1;
    } else {
      break;
    }
  }

  const preferredFloorIdx =
    progress.preferredCefrLevel === 'B1+'
      ? 2
      : progress.preferredCefrLevel === 'A2'
        ? 1
        : 0;
  frontierIdx = Math.max(frontierIdx, preferredFloorIdx);

  const activeCefrLevel = CEFR_ORDER[frontierIdx];
  const activeCefrLabel = CEFR_LEVEL_TITLES[activeCefrLevel];
  const lessonsById = new Map(lessons.map((l) => [l.id, l]));

  // 2. Map review queue counts & mistake tags
  const reviewQueueByLesson = new Map<string, number>();
  const queuedTagCounts = new Map<string, number>();
  for (const item of progress.reviewQueue) {
    reviewQueueByLesson.set(item.lessonId, (reviewQueueByLesson.get(item.lessonId) ?? 0) + 1);
    queuedTagCounts.set(item.reviewTag, (queuedTagCounts.get(item.reviewTag) ?? 0) + item.timesMissed);
  }

  // 3. Identify primary focus radar axis relevant to active/adjacent CEFR levels
  const frontierReachableAxes = axes.filter((axis) =>
    lessons.some(
      (l) =>
        classifyLessonAxes(l).includes(axis.id) &&
        CEFR_ORDER.indexOf(l.estimatedLevel) <= frontierIdx + 1 &&
        (!progress.lessonRecords[l.id] || progress.lessonRecords[l.id]?.needsReview)
    )
  );
  const candidateFocusAxes = frontierReachableAxes.length > 0 ? frontierReachableAxes : axes;
  const focusAxis =
    completedCount === 0
      ? axisById.get('sentence-order') ?? axes[0] ?? null
      : [...candidateFocusAxes].sort((a, b) => {
          if (b.pendingReviews !== a.pendingReviews) {
            return b.pendingReviews - a.pendingReviews;
          }
          if (a.score !== b.score) {
            return a.score - b.score;
          }
          return (a.averageAccuracy ?? 100) - (b.averageAccuracy ?? 100);
        })[0] ?? null;

  if (lessons.length === 0 || limit <= 0) {
    return {
      activeCefrLevel,
      activeCefrLabel,
      overallAccuracy,
      focusAxis,
      pendingReviewCount: progress.reviewQueue.length,
      completedCount,
      allMastered: false,
      items: [],
    };
  }

  // 4. Score every candidate lesson deterministically
  interface ScoredCandidate {
    lesson: Lesson;
    baseScore: number;
    needsReview: boolean;
    isMastered: boolean;
    matchKind: ProficiencyRecommendationItem['matchKind'];
    signalLabel: string;
    reason: string;
    ctaLabel: string;
    primaryAxis: GrammarRadarAxis;
    previousBestAccuracy: number | null;
    queuedMistakes: number;
  }

  const candidates: ScoredCandidate[] = lessons.map((lesson) => {
    const rec = progress.lessonRecords[lesson.id];
    const queuedMistakes = reviewQueueByLesson.get(lesson.id) ?? 0;
    const prevAccuracy = rec ? rec.bestAccuracy : null;
    const needsReview =
      Boolean(rec?.needsReview) ||
      queuedMistakes > 0 ||
      (rec !== undefined && rec.bestAccuracy < 80);
    const isMastered = rec !== undefined && !needsReview && rec.bestAccuracy >= 80;

    const lessonAxes = classifyLessonAxes(lesson)
      .map((id) => axisById.get(id))
      .filter((a): a is GrammarRadarAxis => Boolean(a));
    const primaryAxis =
      [...lessonAxes].sort((a, b) => a.score - b.score)[0] ??
      axes[0];

    const levelIdx = CEFR_ORDER.indexOf(lesson.estimatedLevel);
    const distance = levelIdx - frontierIdx;
    const unmetPrereqs = lesson.prerequisites.filter((pid) => {
      if (progress.lessonRecords[pid]) return false;
      if (preferredFloorIdx > 0) {
        const prereq = lessonsById.get(pid);
        if (prereq && CEFR_ORDER.indexOf(prereq.estimatedLevel) < preferredFloorIdx) {
          return false;
        }
      }
      return true;
    }).length;

    let totalTagMistakes = 0;
    let topMatchedTag: string | null = null;
    let topMatchedCount = 0;
    for (const tag of lesson.reviewTags) {
      const count = (progress.mistakeCountsByTag[tag] ?? 0) + (queuedTagCounts.get(tag) ?? 0);
      totalTagMistakes += count;
      if (count > topMatchedCount) {
        topMatchedCount = count;
        topMatchedTag = tag;
      }
    }

    let score = 0;
    if (isMastered) {
      score = -500 + (100 - (prevAccuracy ?? 100)) - lesson.order * 0.1;
    } else {
      if (needsReview) {
        score += 175 + (100 - (prevAccuracy ?? 75)) + queuedMistakes * 20;
      }

      if (distance === 0) {
        score += 95;
      } else if (distance === -1) {
        score += 55;
      } else if (distance === 1) {
        score += overallAccuracy !== null && overallAccuracy >= 85 ? 62 : 26;
      } else if (distance >= 2) {
        score -= 130 * distance;
      } else {
        score -= 35 * Math.abs(distance);
      }

      if (preferredFloorIdx > 0 && levelIdx < preferredFloorIdx && !needsReview) {
        score -= 95 * (preferredFloorIdx - levelIdx);
      }

      if (unmetPrereqs === 0) {
        score += 24;
      } else {
        score -= Math.min(48, unmetPrereqs * 16);
      }

      score += Math.min(72, totalTagMistakes * 22);

      if (completedCount > 0 && distance >= -1 && distance <= 1) {
        if (primaryAxis.score < 80) {
          score += Math.round((100 - primaryAxis.score) * 0.42);
        }
        if (primaryAxis.pendingReviews > 0) {
          score += 18;
        }
      }

      score -= lesson.order * 0.25;
    }

    let matchKind: ProficiencyRecommendationItem['matchKind'] = 'next-step';
    let signalLabel =
      completedCount === 0
        ? `${lesson.estimatedLevel} Foundation`
        : `${lesson.estimatedLevel} Next Step`;
    let ctaLabel = 'Start Lesson';
    let reason =
      completedCount === 0
        ? lesson.objectives[0] ?? lesson.subtitle
        : `Matches your ${activeCefrLevel} level · ${lesson.objectives[0] ?? lesson.subtitle}`;

    if (isMastered) {
      matchKind = 'refresh';
      signalLabel = 'Mastery Refresh';
      ctaLabel = 'Practice';
      reason = `Completed at ${prevAccuracy ?? 100}% best accuracy — quick replay keeps fluency sharp.`;
    } else if (needsReview) {
      matchKind = 'review';
      signalLabel = 'Priority Review';
      ctaLabel = 'Review Lesson';
      if (queuedMistakes > 0 && prevAccuracy !== null) {
        reason = `Scored ${prevAccuracy}% with ${queuedMistakes} queued miss${queuedMistakes === 1 ? '' : 'es'} — revisit to lock in 80%+ mastery.`;
      } else if (queuedMistakes > 0) {
        reason = `${queuedMistakes} missed item${queuedMistakes === 1 ? '' : 's'} queued in this topic — practice now to clear your review list.`;
      } else {
        reason = `Completed at ${prevAccuracy ?? 0}% accuracy — replay to lift retention above 80%.`;
      }
    } else if (topMatchedTag && totalTagMistakes > 0) {
      matchKind = 'weak-axis';
      signalLabel = 'Targeted Practice';
      ctaLabel = 'Practice';
      reason = `Targets '${formatTagHuman(topMatchedTag)}' where recent exercise misses occurred.`;
    } else if (completedCount > 0 && primaryAxis.score < 75 && distance <= 1) {
      matchKind = 'weak-axis';
      signalLabel = `Skill Focus · ${primaryAxis.shortLabel}`;
      ctaLabel = 'Start Lesson';
      reason = `Strengthens your ${primaryAxis.label} score (${primaryAxis.score}%) at ${lesson.estimatedLevel} readiness.`;
    } else if (distance > 0) {
      matchKind = 'stretch';
      signalLabel = `${lesson.estimatedLevel} Stretch`;
      ctaLabel = 'Try Challenge';
      reason = `Your ${overallAccuracy ?? 85}% accuracy supports stretching into ${lesson.estimatedLevel} grammar.`;
    }

    return {
      lesson,
      baseScore: score,
      needsReview,
      isMastered,
      matchKind,
      signalLabel,
      reason,
      ctaLabel,
      primaryAxis,
      previousBestAccuracy: prevAccuracy,
      queuedMistakes,
    };
  });

  const allMastered = candidates.every((c) => c.isMastered);

  // 5. Greedy selection with mild axis diversity so top picks cover complementary skills
  const remaining = [...candidates];
  const chosen: ProficiencyRecommendationItem[] = [];
  const chosenAxes = new Set<GrammarRadarAxis['id']>();

  while (chosen.length < Math.min(limit, remaining.length)) {
    remaining.sort((a, b) => {
      const divA = !a.isMastered && !chosenAxes.has(a.primaryAxis.id) ? 24 : 0;
      const divB = !b.isMastered && !chosenAxes.has(b.primaryAxis.id) ? 24 : 0;
      const totalA = a.baseScore + divA;
      const totalB = b.baseScore + divB;
      if (Math.abs(totalB - totalA) > 0.001) {
        return totalB - totalA;
      }
      return a.lesson.order - b.lesson.order;
    });

    const pick = remaining.shift()!;
    chosenAxes.add(pick.primaryAxis.id);
    chosen.push({
      lesson: pick.lesson,
      matchKind: pick.matchKind,
      signalLabel: pick.signalLabel,
      reason: pick.reason,
      ctaLabel: pick.ctaLabel,
      axisId: pick.primaryAxis.id,
      axisLabel: pick.primaryAxis.label,
      axisShortLabel: pick.primaryAxis.shortLabel,
      axisScore: pick.primaryAxis.score,
      previousBestAccuracy: pick.previousBestAccuracy,
      queuedMistakes: pick.queuedMistakes,
      score: Math.round(pick.baseScore),
    });
  }

  return {
    activeCefrLevel,
    activeCefrLabel,
    overallAccuracy,
    focusAxis,
    pendingReviewCount: progress.reviewQueue.length,
    completedCount,
    allMastered,
    items: chosen,
  };
}

export function computeCefrMatrixSummary(
  progress: UserProgress,
  lessons: Lesson[],
  roadmap: CurriculumTopicMeta[]
): CefrMatrixEntry[] {
  return CEFR_ORDER.map((level) => {
    const levelLessons = lessons
      .filter((l) => l.estimatedLevel === level)
      .sort((a, b) => a.order - b.order);
    const completed = levelLessons.filter((l) =>
      Boolean(progress.lessonRecords[l.id])
    );
    const roadmapTotal = roadmap.filter((t) => t.estimatedLevel === level).length;
    const accuracies = completed.map(
      (l) => progress.lessonRecords[l.id]?.bestAccuracy ?? 0
    );
    const avgAccuracy =
      accuracies.length > 0
        ? Math.round(accuracies.reduce((sum, n) => sum + n, 0) / accuracies.length)
        : null;

    const nextLesson =
      levelLessons.find((l) => progress.lessonRecords[l.id]?.needsReview) ??
      levelLessons.find((l) => !progress.lessonRecords[l.id]) ??
      levelLessons[0] ??
      null;

    const readyTotal = levelLessons.length;
    const readyCompleted = completed.length;
    const percent =
      readyTotal > 0 ? Math.round((readyCompleted / readyTotal) * 100) : 0;

    return {
      level,
      label: CEFR_LEVEL_TITLES[level],
      readyTotal,
      readyCompleted,
      percent,
      roadmapTotal,
      avgAccuracy,
      nextLessonId: nextLesson ? nextLesson.id : null,
    };
  });
}

export function computeDailyGoalState(
  progress: UserProgress,
  vocabStats: VocabDeckStats,
  todayIso = getTodayIso()
): DailyGoalSummary {
  const effectiveTodayXp =
    progress.lastActiveDateIso === todayIso ? progress.todayXp : 0;
  const dailyGoalXp = Math.max(10, progress.dailyGoalXp);
  const percent = Math.min(100, Math.round((effectiveTodayXp / dailyGoalXp) * 100));
  const remainingXp = Math.max(0, dailyGoalXp - effectiveTodayXp);
  const goalMet = effectiveTodayXp >= dailyGoalXp;

  const todayHistory = progress.activityHistory.find((d) => d.dateIso === todayIso);
  const lessonsDoneToday = todayHistory?.lessonsCompleted ?? 0;
  const reviewedVocabToday = Object.values(progress.vocabSrs).some(
    (card) => card.lastReviewedAt === todayIso
  );
  const vocabClear =
    (vocabStats.unlockedCount > 0 && vocabStats.dueCount === 0) ||
    reviewedVocabToday;

  const checklist: DailyChecklistItem[] = [
    {
      id: 'complete-lesson',
      label: 'Complete 1 interactive lesson',
      detail:
        lessonsDoneToday > 0
          ? `${lessonsDoneToday} completed today`
          : 'Earns XP and updates your skill radar',
      done: lessonsDoneToday > 0,
      actionLabel: lessonsDoneToday > 0 ? 'Practice' : 'Start',
      actionTarget: 'start-lesson',
    },
    {
      id: 'vocab-review',
      label: 'Review Vocabulary Deck flashcards',
      detail:
        vocabStats.dueCount > 0
          ? `${vocabStats.dueCount} cards due today`
          : reviewedVocabToday
            ? 'Today’s SRS review completed'
            : vocabStats.unlockedCount === 0
              ? 'Load starter deck or unlock via lessons'
              : 'All unlocked cards up to date',
      done: vocabClear,
      actionLabel: vocabStats.dueCount > 0 ? 'Review' : 'Open Deck',
      actionTarget: 'vocab-deck',
    },
    {
      id: 'detective-clue',
      label: 'Decode a Meowsleuth mystery',
      detail: `${progress.solvedDetectiveIds.length} mysteries solved overall`,
      done: progress.solvedDetectiveIds.length > 0,
      actionLabel: 'Investigate',
      actionTarget: 'detective',
    },
    {
      id: 'daily-xp',
      label: `Reach ${dailyGoalXp} XP daily target`,
      detail: goalMet
        ? `${effectiveTodayXp} XP earned today`
        : `${remainingXp} XP left for today`,
      done: goalMet,
      actionLabel: 'Earn XP',
      actionTarget: 'learn',
    },
  ];

  return {
    todayXp: effectiveTodayXp,
    dailyGoalXp,
    percent,
    remainingXp,
    goalMet,
    checklist,
    completedChecklistCount: checklist.filter((item) => item.done).length,
  };
}

export function computeWeeklyMomentum(
  progress: UserProgress,
  todayIso = getTodayIso()
): WeeklyMomentumSummary {
  const byDate = new Map(progress.activityHistory.map((d) => [d.dateIso, d]));
  const days: WeeklyDayPoint[] = [];

  for (let offset = -6; offset <= 0; offset++) {
    const dateIso = shiftIsoDate(todayIso, offset);
    const found = byDate.get(dateIso);
    const xp = found?.xp ?? 0;
    const lessonsCompleted = found?.lessonsCompleted ?? 0;
    const dt = new Date(`${dateIso}T00:00:00Z`);
    const dayShort = dt
      .toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
      .slice(0, 2);

    days.push({
      dateIso,
      dayShort,
      xp,
      lessonsCompleted,
      metGoal: xp >= progress.dailyGoalXp,
      isToday: dateIso === todayIso,
    });
  }

  const totalXp = days.reduce((sum, d) => sum + d.xp, 0);
  const totalLessons = days.reduce((sum, d) => sum + d.lessonsCompleted, 0);
  const activeDays = days.filter((d) => d.xp > 0 || d.lessonsCompleted > 0).length;
  const goalDaysMet = days.filter((d) => d.metGoal).length;
  const maxDayXp = Math.max(progress.dailyGoalXp, ...days.map((d) => d.xp));

  return {
    days,
    totalXp,
    totalLessons,
    activeDays,
    goalDaysMet,
    maxDayXp,
  };
}

export function computeNextBadgeMilestone(
  progress: UserProgress,
  badges: BadgeDefinition[]
): BadgeMilestoneSummary | null {
  const unlockedSet = new Set(progress.unlockedBadgeIds);
  const locked = badges.filter((b) => !unlockedSet.has(b.id));
  if (locked.length === 0) return null;

  const completedCount = Object.keys(progress.lessonRecords).length;
  const bestAcc = Object.values(progress.lessonRecords).reduce(
    (max, r) => Math.max(max, r.bestAccuracy),
    0
  );

  const reviewedCardsCount = Object.values(progress.vocabSrs ?? {}).filter((c) =>
    Boolean(c.lastReviewedAt)
  ).length;
  const spatialTotal = progress.spatialQuizStats?.totalAnswered ?? 0;

  const candidates: BadgeMilestoneSummary[] = locked.map((badge) => {
    let currentValue = 0;
    let unit = '';
    switch (badge.id) {
      case 'first-purr':
        currentValue = Math.min(1, completedCount);
        unit = 'lesson';
        break;
      case 'early-bird':
        currentValue = Math.min(1, progress.morningLessonsCount ?? 0);
        unit = 'morning lesson';
        break;
      case 'spatial-whisker':
        currentValue = progress.lessonRecords['in-on-at'] ? 1 : 0;
        unit = 'In/On/At lesson';
        break;
      case 'sharp-ears':
        currentValue = bestAcc;
        unit = '% accuracy';
        break;
      case 'grammar-guru':
        currentValue = Math.min(5, spatialTotal);
        unit = 'spatial scenes';
        break;
      case 'three-day-streak':
        currentValue = progress.streakDays;
        unit = 'days';
        break;
      case 'all-age-scholar':
        currentValue = completedCount;
        unit = 'lessons';
        break;
      case 'grammar-professor':
        currentValue = progress.xp;
        unit = 'XP';
        break;
      case 'word-detective':
        currentValue = progress.solvedDetectiveIds.length;
        unit = 'cases';
        break;
      case 'vocab-collector':
        currentValue = Math.min(5, reviewedCardsCount);
        unit = 'cards';
        break;
      case 'cat-chronicler':
        currentValue = Math.min(5, progress.moodDiary?.length ?? 0);
        unit = 'mood logs';
        break;
      case 'upper-level-explorer':
        currentValue = 0;
        unit = 'B1–C2 lesson';
        break;
      default:
        currentValue = 0;
        unit = 'steps';
    }

    const target = Math.max(1, badge.targetValue);
    const ratio = Math.min(1, currentValue / target);
    const percent = Math.round(ratio * 100);
    const remaining = Math.max(0, target - currentValue);
    const remainingLabel =
      badge.id === 'sharp-ears'
        ? `Best accuracy: ${currentValue}% / 100%`
        : badge.id === 'spatial-whisker'
          ? 'Complete Lesson 04 (In / On / At)'
          : badge.id === 'early-bird'
            ? 'Finish 1 lesson (5 AM–11:59 AM)'
            : badge.id === 'grammar-guru'
              ? '5+ Spatial Quiz scenes at ≥80%'
              : badge.id === 'upper-level-explorer'
                ? 'Complete any B1–C2 lesson'
                : `${remaining} ${unit} to unlock`;

    return {
      badge,
      currentValue,
      targetValue: target,
      percent,
      remainingLabel,
    };
  });

  candidates.sort((a, b) => b.percent - a.percent);
  return candidates[0];
}

export const DAILY_GRAMMAR_NUGGETS: DailyGrammarNugget[] = [
  // A1 (4 nuggets)
  {
    id: 'nugget-a1-svo',
    level: 'A1',
    topic: 'Physical Domino Chain',
    title: 'Energy Travels Left-to-Right: Actor → Vector → Target',
    tip: 'Line up English blocks like falling dominoes: Actor Anchor stands first, pushes energy along the Action Vector, and strikes the Target (rest poses like sleep stop with no target).',
    ruTip: 'Энергия фразы идёт слева направо как цепочка домино: Источник → Вектор действия → Цель (у покоя вроде sleep цели нет).',
    exampleCorrect: 'The cat eats fish.',
    exampleContrast: 'Avoid breaking force order: Eats the cat fish.',
    lessonId: 'build-a-sentence',
  },
  {
    id: 'nugget-a1-a-vs-to',
    level: 'A1',
    topic: '[a] Packaging vs. [to →] Vector',
    title: 'Article [a] Packs an Object; Particle [to →] Fires an Action',
    tip: 'Article [a/an] acts as Object Packaging isolating one static item sitting in space (a brush). Particle [to] aims a Launch Vector directing energy onto a target (to → brush fur).',
    ruTip: 'Артикль [a/an] упаковывает один предмет в покое (a brush), а частица [to →] направляет энергию в движение (to brush).',
    exampleCorrect: 'Take a brush to brush the sleepy cat.',
    exampleContrast: 'Static [a brush] sits on table ↔ Launch [to → brush] smooths fur.',
    lessonId: 'build-a-sentence',
  },
  {
    id: 'nugget-a1-in-on-at',
    level: 'A1',
    topic: '3D Spatial & Time Geometry',
    title: 'IN = 3D Volume, ON = 2D Surface Plane, AT = Exact Pinpoint',
    tip: 'Picture geometry across space and time: IN wraps a 3D enclosed container (in the box, in June), ON rests on a flat contact surface or calendar tile (on the rug, on Monday), and AT snaps onto an exact coordinate or clock tick.',
    ruTip: 'Единая 3D-геометрия: IN — замкнутый объём/месяц, ON — 2D-поверхность или плитка дня, AT — точечная координата на карте или часах.',
    exampleCorrect: 'We meet at 8 o’clock on Monday in November.',
    exampleContrast: 'Avoid mixing frames: We meet in Monday at November.',
    lessonId: 'in-on-at',
  },
  {
    id: 'nugget-a1-pronouns-it-they',
    level: 'A1',
    topic: 'Pointer Anchors',
    title: 'IT Locks Onto One Item; THEY Locks Onto a Cluster',
    tip: 'Pinpoint a single isolated item or creature with IT, and sweep a broader frame around any cluster of two or more entities—cats or bowls alike—with THEY.',
    ruTip: 'IT фиксирует один объект в кадре, а THEY объединяет любой кластер от двух объектов и больше.',
    exampleCorrect: 'The bowls are clean, so they shine.',
    exampleContrast: 'Avoid mismatching cluster count: The bowls are clean, so it shines.',
    lessonId: 'subject-pronouns',
  },

  // A2 (4 nuggets)
  {
    id: 'nugget-a2-borrow-lend',
    level: 'A2',
    topic: 'Opposite Transfer Vectors',
    title: 'Borrow Pulls Inward (←); Lend Pushes Outward (→)',
    tip: 'Track which way the pen travels in 3D space: if the vector moves INWARD toward your hand from an owner, use borrow; if it pushes OUTWARD from your hand to a friend, use lend.',
    ruTip: 'Следи за стрелкой в пространстве: предмет движется К ТЕБЕ — borrow (← from); ОТ ТЕБЯ — lend (→ to).',
    exampleCorrect: 'Could you lend me your pen, or can I borrow yours?',
    exampleContrast: 'Vector error: Can you borrow me your pen?',
    lessonId: 'borrow-lend',
  },
  {
    id: 'nugget-a2-ed-vs-ing',
    level: 'A2',
    topic: 'Energy Absorption vs. Emission',
    title: '[-ed] Absorbs Inside; [-ing] Radiates Outward',
    tip: 'Check who emits vs. receives the wave: situations and lectures beam boredom OUTWARD (-ing external emitter: boring lecture), while living listeners absorb that state INSIDE (-ed internal receiver: bored cat).',
    ruTip: 'Проверь направление волны: источник излучает свойство наружу [-ing], а живой приёмник поглощает состояние внутрь [-ed].',
    exampleCorrect: 'The story was exciting, so the learners felt inspired.',
    exampleContrast: 'Flipped emitter/receiver: I am boring in class.',
    lessonId: 'bored-boring',
  },
  {
    id: 'nugget-a2-too-enough',
    level: 'A2',
    topic: 'Boundary Tolerance Check',
    title: 'TOO Signals Wall Overflow Before Quality; ENOUGH Marks Clearance After',
    tip: 'Place TOO before a property to sound an overflow alarm (too small — cat gets stuck outside), and place ENOUGH right behind to confirm safe clearance (big enough — fits cleanly inside).',
    ruTip: 'TOO перед свойством бьёт тревогу о нехватке зазора (too small), а ENOUGH после свойства подтверждает проход внутрь (big enough).',
    exampleCorrect: 'The box is big enough now, not too tight.',
    exampleContrast: 'Inverted position: The box is enough big.',
    lessonId: 'too-enough',
  },
  {
    id: 'nugget-a2-movement-triad',
    level: 'A2',
    topic: '3D Motion Vectors',
    title: 'Across = 2D Plane, Through = 3D Tunnel, Past = Bypass Lane',
    tip: 'Match your arrow to the geometry: skimming a flat surface takes ACROSS, piercing inside a walled tunnel takes THROUGH, and gliding alongside without contact takes PAST.',
    ruTip: 'ACROSS пересекает плоскую поверхность, THROUGH пронзает 3D-туннель насквозь, а PAST обходит объект по касательной мимо.',
    exampleCorrect: 'Dash across the rug, through the tunnel, and past the armchair.',
    exampleContrast: 'Avoid mismatching 3D tube with 2D carpet: walk through the flat rug.',
    lessonId: 'position-and-movement',
  },

  // B1 (4 nuggets)
  {
    id: 'nugget-b1-suffix-mechanics',
    level: 'B1',
    topic: 'Suffix Force Engineering',
    title: '-MENT Packs Footprint, -TION Runs Process, -SHIP Stretches Bridge, -NESS Isolates State',
    tip: '-MENT seals a concrete footprint left by action (encouragement), -TION/-SION turns a running mechanism (celebration), -SHIP stretches a relational force field (friendship), and -NESS isolates a pure quality in vacuum (softness).',
    ruTip: '-MENT — упакованный след результата; -TION — запущенный процесс/механизм; -SHIP — силовое поле связи; -NESS — чистое качество в вакууме.',
    exampleCorrect: 'Encouragement and warm friendship filled the cheerful celebration with softness.',
    exampleContrast: 'Compare: a friend (one anchor) ↔ friendship (bridge between anchors).',
    lessonId: 'word-parts-noun-suffixes',
  },
  {
    id: 'nugget-b1-passive-by-with',
    level: 'B1',
    topic: 'Passive Energy Trace',
    title: 'BY Anchors the Force Origin; WITH Hooks Onto the Physical Tool',
    tip: 'Trace kinetic push backward from the receiver on the pedestal: introduce the self-driven originator with BY, and attach the passive contact tool or paw with WITH.',
    ruTip: 'Проследи импульс назад от объекта на пьедестале: BY указывает на живой источник силы, WITH — на инструмент касания.',
    exampleCorrect: 'The door was opened by the cat with a gentle paw.',
    exampleContrast: 'Tool-as-origin error: Opened by a key.',
    lessonId: 'b1-passive-voice-blueprint',
  },
  {
    id: 'nugget-b1-modals-mustnt-neednt',
    level: 'B1',
    topic: 'Barrier Wall vs. Open Gate',
    title: 'MUSTN’T Bolts a Force Barrier; DON’T HAVE TO Leaves the Gate Unlatched',
    tip: 'Positive must and have to both push forward—yet negative mustn’t slams a rigid red wall across the doorway (forbidden), while don’t have to clears all force so passing is purely optional.',
    ruTip: 'Mustn’t ставит глухой красный барьер («запрещено»), а don’t have to снимает нагрузку («проход открыт, выбирай сам»).',
    exampleCorrect: 'You don’t have to rush, but you mustn’t skip safety checks.',
    exampleContrast: 'Hard barrier: You mustn’t cross this red line.',
    lessonId: 'modal-verbs-nuance',
  },
  {
    id: 'nugget-b1-phrasal-particles',
    level: 'B1',
    topic: '3D Gaze & Motion Particles',
    title: 'Particles Steer Your Verb Beam Through Space',
    tip: 'Read phrasal particles as physical vectors: LOOK UP AT aims an eye ray skyward onto a target coordinate, LOOK INTO probes inside a closed container, and GET OVER arcs cleanly past a hurdle.',
    ruTip: 'Частицы задают 3D-вектор луча: LOOK UP AT бьёт взглядом вверх в цель, LOOK INTO проникает внутрь коробки, GET OVER переносит по дуге через преграду.',
    exampleCorrect: 'Look up at the high perch, then look into the empty box.',
    exampleContrast: 'Separable wrap: Figure the pattern out / Figure it out.',
    lessonId: 'phrasal-verbs-picture',
  },

  // B2 (4 nuggets)
  {
    id: 'nugget-b2-raises-vs-rises',
    level: 'B2',
    topic: 'External Force vs. Self-Ascent',
    title: 'RAISES Pushes a Target Upward; RISES Floats Upward on Its Own',
    tip: 'Use RAISES whenever an external force grips and lifts another object (cat raises its paw → object moved). Use RISES for pure self-driven ascent with zero object pushed (steam rises, sun rises).',
    ruTip: 'RAISES передаёт внешнюю силу на объект вверх (raise a paw), а RISES описывает самостоятельный подъём без объекта (steam rises).',
    exampleCorrect: 'The cat raises its paw while warm mist rises above the bowl.',
    exampleContrast: 'Self-ascent error: Warm steam raises by itself.',
    lessonId: 'b2-participles-mixed-clauses',
  },
  {
    id: 'nugget-b2-modal-perfects',
    level: 'B2',
    topic: 'Backward Evidence Beam',
    title: 'MUST HAVE & CAN’T HAVE Trace Physical Proof Backward',
    tip: 'Stand beside present clues and project backward certainty: "must have + V3" locks onto the clear cause behind soaked puddles, while "can’t have + V3" blocks impossible past paths.',
    ruTip: 'От улик в настоящем луч уверенности идёт назад: "must have + V3" фиксирует причину, "can’t have + V3" отсекает невозможное.',
    exampleCorrect: 'The bowl is empty—someone must have finished the snacks.',
    exampleContrast: 'Broken form: Someone mustn’t have finished it.',
    lessonId: 'b2-modal-perfects-blueprint',
  },
  {
    id: 'nugget-b2-neednt-have',
    level: 'B2',
    topic: 'Hindsight Energy Check',
    title: 'DIDN’T NEED TO Saved Energy; NEEDN’T HAVE Burned It Anyway',
    tip: 'Check the physical logbook: "didn’t need to lift" means the weight stayed safely on the floor; "needn’t have lifted" traces completed effort that turned out redundant in hindsight.',
    ruTip: '"Didn’t need to" — энергию сберегли и не действовали; "needn’t have done" — импульс потрачен впустую, хотя нужды не было.',
    exampleCorrect: 'You needn’t have brought an umbrella—the sky stayed clear.',
    exampleContrast: 'Saved effort: We didn’t need to buy tickets because entry was free.',
    lessonId: 'b2-conditionals-hindsight',
  },
  {
    id: 'nugget-b2-participle-subject',
    level: 'B2',
    topic: 'Domino Baton Alignment',
    title: 'Hand Opening Participle Momentum to the Matching Actor',
    tip: 'An opening participle builds kinetic energy before the comma—make sure the very first physical anchor waiting on the right side of the comma is the body carrying that energy.',
    ruTip: 'Стартовый причастный блок передаёт импульс через запятую строго тому же физическому герою, который стоит сразу справа от запятой.',
    exampleCorrect: 'Having reviewed the clues, the detective closed the file.',
    exampleContrast: 'Dangling baton: Having reviewed the clues, the file was closed.',
    lessonId: 'b2-participles-mixed-clauses',
  },

  // C1 (4 nuggets)
  {
    id: 'nugget-c1-negative-inversion',
    level: 'C1',
    topic: 'Fronted Plinth Torque',
    title: 'Fronting Restrictive Triggers Flips Auxiliary Fulcrum Forward',
    tip: 'Hauling Seldom, Rarely, Never, or Not only onto the front spotlight plinth creates syntax torque that swings the auxiliary lever ahead of the actor.',
    ruTip: 'Вынос ограничителя вроде Seldom или Never на передний подиум создаёт вращение, выводящее вспомогательный рычаг перед актёром.',
    exampleCorrect: 'Seldom have we seen such steady progress in one month.',
    exampleContrast: 'Flat slip: Seldom we have seen such progress.',
    lessonId: 'negative-inversion',
  },
  {
    id: 'nugget-c1-not-until-only-after',
    level: 'C1',
    topic: 'Delayed Bridge Inversion',
    title: 'Keep Gate Frame Flat; Flip Auxiliary on the Main Stage After ONLY AFTER / NOT UNTIL',
    tip: 'Treat the opening time boundary ("Not until the rain stopped...") as a stable anchor ramp, and fire the inverted auxiliary switch ("...did the team resume") only on the main stage beyond it.',
    ruTip: 'Держите стартовую рамку времени ровной, а инверсный переключатель ("did the team...") включайте только на главной сцене после неё.',
    exampleCorrect: 'Not until the rain stopped did the team resume play.',
    exampleContrast: 'Premature flip: Not until did the rain stop the team resumed.',
    lessonId: 'c1-inversion-fronting-blueprint',
  },
  {
    id: 'nugget-c1-concessive-as',
    level: 'C1',
    topic: 'Weight Fronting Tension',
    title: 'Front the Quality + AS/THOUGH to Launch Against Resistance',
    tip: 'Heave the heavy property right to the front wall before AS/THOUGH ("Hard as she pushed...") so listeners feel the resistance force before the breakthrough lands.',
    ruTip: 'Выбрось свойство на передний край перед AS/THOUGH ("Hard as..."), чтобы сразу почувствовать встречное сопротивление.',
    exampleCorrect: 'Challenging as the passage looked, her summary was exact.',
    exampleContrast: 'Flat version: Although the passage looked challenging…',
    lessonId: 'c1-inversion-concessive-syntax',
  },
  {
    id: 'nugget-c1-hedging-register',
    level: 'C1',
    topic: 'Force Calibration & Shell',
    title: 'Tune Certainty Force with Measured Dampeners',
    tip: 'In technical writing, cushion absolute walls using appear to, tend to, or mitigate—calibrating your claim’s pressure to match the real physical evidence underneath.',
    ruTip: 'В аналитической речи калибруй давление вывода мягкими буферами appear to, tend to и mitigate, не завышая силу без опоры.',
    exampleCorrect: 'Spaced repetition appears to improve long-term recall significantly.',
    exampleContrast: 'Over-pressurized wall: Spaced repetition always guarantees total recall.',
    lessonId: 'c1-register-hedging',
  },

  // C2 (4 nuggets)
  {
    id: 'nugget-c2-mandative-subjunctive',
    level: 'C2',
    topic: 'Mandate Force Field',
    title: 'Blueprint Demands Strip Time Endings Down to Bare Metal [BE]',
    tip: 'Triggers like insist, recommend, and it is imperative that open a blueprint force field instead of settled fact—stripping off "-s", "is", and "are" down to raw uninflected metal (be, remain, stay).',
    ruTip: 'Триггеры требования открывают силовое поле чертежа, снимая с глагола время и -s до чистой основы (be, remain, stay).',
    exampleCorrect: 'The committee insisted that every draft be verified twice.',
    exampleContrast: 'Fact-frame leak: Insisted that every draft is verified.',
    lessonId: 'c2-subjunctive-mood-blueprint',
  },
  {
    id: 'nugget-c2-inverted-third-conditional',
    level: 'C2',
    topic: 'Removed Gate Fulcrum',
    title: 'Drop IF and Mount WERE / HAD / SHOULD Directly on the Front Pivot',
    tip: 'Remove the "if" gate altogether and balance the clause on inverted Were it not for…, Had they spotted…, or Should friction rise… for effortless high-altitude precision.',
    ruTip: 'Убери входной шлюз "if" и поставь прямо на переднюю ось Were, Had или Should для компактной точности.',
    exampleCorrect: 'Had the warning arrived earlier, the delay could have been averted.',
    exampleContrast: 'Uncompressed hinge: If the warning had arrived earlier…',
    lessonId: 'c2-correlatives-subjunctive-clauses',
  },
  {
    id: 'nugget-c2-the-more-correlative',
    level: 'C2',
    topic: 'Coupled Pulley Scales',
    title: 'Link Rising Pulley Weights with THE + Comparative, THE + Comparative',
    tip: 'Couple two mechanical scales in parallel: pulling weight down on side A ("The steadier the rhythm") lifts side B smoothly ("the sharper the reflex") with redundant connector verbs trimmed out.',
    ruTip: 'Соедини две чаши весов тросом ("The + больше, the + точнее"): тяга слева синхронно поднимает результат справа без лишних связок.',
    exampleCorrect: 'The more deliberate the practice, the sharper the intuition.',
    exampleContrast: 'Unlinked phrasing: When practice is more deliberate, intuition becomes sharper.',
    lessonId: 'c2-correlatives-subjunctive-clauses',
  },
  {
    id: 'nugget-c2-auxiliary-ellipsis',
    level: 'C2',
    topic: 'Anchor-Stranding Compression',
    title: 'Leave Only the Tail Anchor Standing After Heavy Phrases Drop Away',
    tip: 'Clear away repeated verb weight cleanly and strand only the crisp hinge particle (might have, intends to, rarely does) at the edge so the rhythm snaps shut without drag.',
    ruTip: 'Сбрось повторяющийся балласт, оставив на краю лишь точный опорный крючок (might have, intends to, rarely does).',
    exampleCorrect: 'She didn’t intend to interrupt, though she realized later she might have.',
    exampleContrast: 'Heavy drag: …might have interrupted.',
    lessonId: 'c2-precision-mastery',
  },
];

export function getDailyGrammarNugget(
  activeLevel: CefrLevel,
  todayIso = getTodayIso(),
  offset = 0
): { nugget: DailyGrammarNugget; dayPoolSize: number; dayIndex: number } {
  const levelPool = DAILY_GRAMMAR_NUGGETS.filter((n) => n.level === activeLevel);
  const pool = levelPool.length > 0 ? levelPool : DAILY_GRAMMAR_NUGGETS;
  const orderedPool = shuffleDeterministically(pool, `daily-nugget-${activeLevel}`);

  const parsedMs = Date.parse(`${todayIso}T00:00:00Z`);
  let daySeed = 0;
  if (!Number.isNaN(parsedMs)) {
    daySeed = Math.floor(parsedMs / 86_400_000);
  } else {
    for (let i = 0; i < todayIso.length; i++) {
      daySeed = (daySeed * 31 + todayIso.charCodeAt(i)) >>> 0;
    }
  }

  const dayIndex =
    (((daySeed + offset) % orderedPool.length) + orderedPool.length) %
    orderedPool.length;

  return {
    nugget: orderedPool[dayIndex],
    dayPoolSize: orderedPool.length,
    dayIndex,
  };
}

export function getInitialQuickCheckIndex(todayIso = getTodayIso()): number {
  let hash = 0;
  for (let i = 0; i < todayIso.length; i++) {
    hash = (hash * 31 + todayIso.charCodeAt(i)) >>> 0;
  }
  return hash % DASHBOARD_QUICK_CHECKS.length;
}

export function getPlaceholderScene(): SceneSpec {
  return {
    sceneId: 'studio-neutral',
    action: 'idle',
    mood: 'curious',
    accessibleText: 'Neutral study studio scene.',
    caption: 'Ready to learn',
  };
}
