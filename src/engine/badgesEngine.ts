import { BadgeDefinition, UserProgress } from '../types/learning';

export type BadgeGalleryFilter =
  | 'all'
  | 'unlocked'
  | 'locked'
  | BadgeDefinition['category'];

export type BadgeActionTarget =
  | 'learn'
  | 'spatial-quiz'
  | 'detective'
  | 'vocab'
  | 'dashboard';

export interface BadgeProgressItem {
  badge: BadgeDefinition;
  unlocked: boolean;
  categoryLabel: string;
  currentValue: number;
  targetValue: number;
  progressPercent: number;
  progressText: string;
  unlockRequirement: string;
  catStory: string;
  ctaLabel: string;
  ctaTarget: BadgeActionTarget;
}

export interface BadgesGalleryState {
  totalUnlocked: number;
  totalBadges: number;
  completionPercent: number;
  items: BadgeProgressItem[];
  countsByFilter: Record<BadgeGalleryFilter, number>;
  nextClosestBadge: BadgeProgressItem | null;
}

const CATEGORY_LABELS: Record<BadgeDefinition['category'], string> = {
  explorer: 'Explorer',
  accuracy: 'Precision',
  streak: 'Routine',
  mastery: 'Mastery',
};

const UPPER_LEVEL_BADGE_LESSON_IDS = new Set([
  'phrasal-verbs-picture',
  'simple-continuous-perfect',
  'modal-verbs-nuance',
  'word-parts-noun-suffixes',
  'b2-conditionals-hindsight',
  'negative-inversion',
  'c1-register-hedging',
  'c2-precision-mastery',
  'b1-passive-relative-clauses',
  'b2-participles-mixed-clauses',
  'c1-inversion-concessive-syntax',
  'c2-correlatives-subjunctive-clauses',
  'b1-passive-voice-blueprint',
  'b2-modal-perfects-blueprint',
  'c1-inversion-fronting-blueprint',
  'c2-subjunctive-mood-blueprint',
]);

export function computeBadgeProgress(
  badge: BadgeDefinition,
  progress: UserProgress
): BadgeProgressItem {
  const unlocked = progress.unlockedBadgeIds.includes(badge.id);
  const completedCount = Object.keys(progress.lessonRecords).length;
  const bestAcc = Object.values(progress.lessonRecords).reduce(
    (max, rec) => Math.max(max, rec.bestAccuracy),
    0
  );
  const reviewedCardsCount = Object.values(progress.vocabSrs ?? {}).filter((card) =>
    Boolean(card.lastReviewedAt)
  ).length;
  const moodDiaryCount = progress.moodDiary?.length ?? 0;
  const spatialTotal = progress.spatialQuizStats?.totalAnswered ?? 0;
  const spatialCorrect = progress.spatialQuizStats?.totalCorrect ?? 0;
  const spatialAcc =
    spatialTotal > 0 ? Math.round((spatialCorrect / spatialTotal) * 100) : 0;

  let currentValue = 0;
  const targetValue = Math.max(1, badge.targetValue);
  let progressText = '';
  let unlockRequirement = badge.description;
  let catStory = '';
  let ctaLabel = 'Open Lessons';
  let ctaTarget: BadgeActionTarget = 'learn';

  switch (badge.id) {
    case 'first-purr':
      currentValue = Math.min(1, completedCount);
      progressText = unlocked ? 'Completed 1st lesson' : `${currentValue} / 1 lesson`;
      unlockRequirement = 'Finish any interactive lesson from start to completion.';
      catStory = 'Your cat let out its very first purr on the mint mat.';
      ctaLabel = 'Start First Lesson';
      ctaTarget = 'learn';
      break;
    case 'early-bird':
      currentValue = Math.min(1, progress.morningLessonsCount ?? 0);
      progressText = unlocked ? 'Morning session logged' : '0 / 1 morning lesson';
      unlockRequirement = 'Complete any interactive lesson between 5:00 AM and 11:59 AM local time.';
      catStory = 'Up with the sunrise, whiskers perked while catching the morning bird.';
      ctaLabel = 'Start a Lesson';
      ctaTarget = 'learn';
      break;
    case 'spatial-whisker':
      currentValue = progress.lessonRecords['in-on-at'] ? 1 : 0;
      progressText = unlocked ? 'In · On · At mastered' : '0 / 1 spatial lesson';
      unlockRequirement = 'Complete Lesson 04 (Prepositions of Space & Time: IN, ON, AT).';
      catStory = 'Mastered the mint cube, tabletop plane, and exact coordinate pins.';
      ctaLabel = 'Practice In · On · At';
      ctaTarget = 'learn';
      break;
    case 'sharp-ears':
      currentValue = unlocked ? 100 : bestAcc;
      progressText = unlocked ? '100% best run' : `Best: ${bestAcc}% / 100%`;
      unlockRequirement = 'Answer every exercise right on the first try in any lesson.';
      catStory = 'Not a single audio cue or grammar contrast slipped past those ears.';
      ctaLabel = 'Aim for 100%';
      ctaTarget = 'learn';
      break;
    case 'grammar-guru': {
      const cappedCount = Math.min(5, spatialTotal);
      currentValue = unlocked ? 5 : cappedCount;
      progressText =
        spatialTotal > 0
          ? `${cappedCount} / 5 scenes · ${spatialAcc}% acc.`
          : '0 / 5 spatial scenes';
      unlockRequirement =
        'Complete at least 5 Spatial Quiz 3D scenes on the Dashboard with 80%+ overall accuracy.';
      catStory = 'Professor Cat balances 3D axes and directional vectors without breaking stride.';
      ctaLabel = 'Open Spatial Quiz';
      ctaTarget = 'spatial-quiz';
      break;
    }
    case 'three-day-streak':
      currentValue = unlocked ? 3 : Math.min(3, progress.streakDays);
      progressText = unlocked ? '3-day streak achieved' : `${progress.streakDays} / 3 days`;
      unlockRequirement = 'Complete lessons, clues, or vocab reviews on 3 consecutive days.';
      catStory = 'Consistent daily footsteps turned short bursts into a steady habit.';
      ctaLabel = 'Continue Streak';
      ctaTarget = 'dashboard';
      break;
    case 'all-age-scholar':
      currentValue = Math.min(3, completedCount);
      progressText = `${currentValue} / 3 lessons`;
      unlockRequirement = 'Complete 3 distinct lessons across the Catenglish curriculum.';
      catStory = 'With map in paw, the curious cat wandered past the first chapter.';
      ctaLabel = 'Browse Curriculum';
      ctaTarget = 'learn';
      break;
    case 'word-detective':
      currentValue = Math.min(3, progress.solvedDetectiveIds.length);
      progressText = `${currentValue} / 3 mysteries`;
      unlockRequirement = 'Solve 3 prefix, root, or context mysteries in Word Detective.';
      catStory = 'Traced every prefix, root, and suffix brick back to its real meaning.';
      ctaLabel = 'Open Word Detective';
      ctaTarget = 'detective';
      break;
    case 'vocab-collector':
      currentValue = Math.min(5, reviewedCardsCount);
      progressText = `${currentValue} / 5 cards reviewed`;
      unlockRequirement = 'Rate at least 5 flashcards inside the 3D Vocabulary Deck.';
      catStory = 'Sorted and stacked five physical word cards with crisp spaced timing.';
      ctaLabel = 'Open Vocab Deck';
      ctaTarget = 'vocab';
      break;
    case 'cat-chronicler':
      currentValue = Math.min(5, moodDiaryCount);
      progressText = `${currentValue} / 5 diary logs`;
      unlockRequirement = 'Record 5 lesson reflections in your Dashboard Cat Mood Diary.';
      catStory = 'Captured five playful, curious, and focused moods across your study journal.';
      ctaLabel = 'View Mood Diary';
      ctaTarget = 'dashboard';
      break;
    case 'upper-level-explorer': {
      const hasUpper = Object.keys(progress.lessonRecords).some((id) =>
        UPPER_LEVEL_BADGE_LESSON_IDS.has(id)
      );
      currentValue = unlocked || hasUpper ? 1 : 0;
      progressText = currentValue >= 1 ? 'Upper-level cleared' : '0 / 1 B1–C2 lesson';
      unlockRequirement = 'Complete any B1, B2, C1, or C2 interactive lesson.';
      catStory = 'Scaled the B1–C2 terraces to conquer inversion, hedging, and nuance.';
      ctaLabel = 'Try B1–C2 Lessons';
      ctaTarget = 'learn';
      break;
    }
    case 'grammar-professor':
      currentValue = Math.min(500, progress.xp);
      progressText = `${progress.xp} / 500 XP`;
      unlockRequirement = 'Accumulate 500 total XP across lessons, detective clues, and reviews.';
      catStory = 'Earned the signature spectacles, bow tie, and Professor Whiskers crest.';
      ctaLabel = 'Earn More XP';
      ctaTarget = 'learn';
      break;
    default:
      currentValue = unlocked ? targetValue : 0;
      progressText = unlocked ? 'Unlocked' : `0 / ${targetValue}`;
      catStory = badge.description;
  }

  let progressPercent = unlocked
    ? 100
    : Math.min(99, Math.round((currentValue / targetValue) * 100));

  if (badge.id === 'grammar-guru' && !unlocked && spatialTotal >= 5 && spatialAcc < 80) {
    // User answered 5+ scenes, now needs to raise accuracy to 80%+
    progressPercent = Math.min(95, spatialAcc);
  }

  return {
    badge,
    unlocked,
    categoryLabel: CATEGORY_LABELS[badge.category],
    currentValue,
    targetValue,
    progressPercent,
    progressText,
    unlockRequirement,
    catStory,
    ctaLabel,
    ctaTarget,
  };
}

export function computeBadgesGalleryState(
  progress: UserProgress,
  badges: BadgeDefinition[]
): BadgesGalleryState {
  const items = badges.map((badge) => computeBadgeProgress(badge, progress));
  const totalBadges = items.length;
  const totalUnlocked = items.filter((i) => i.unlocked).length;
  const completionPercent =
    totalBadges > 0 ? Math.round((totalUnlocked / totalBadges) * 100) : 0;

  const countsByFilter: Record<BadgeGalleryFilter, number> = {
    all: totalBadges,
    unlocked: totalUnlocked,
    locked: totalBadges - totalUnlocked,
    explorer: items.filter((i) => i.badge.category === 'explorer').length,
    accuracy: items.filter((i) => i.badge.category === 'accuracy').length,
    streak: items.filter((i) => i.badge.category === 'streak').length,
    mastery: items.filter((i) => i.badge.category === 'mastery').length,
  };

  const locked = items.filter((i) => !i.unlocked);
  const nextClosestBadge =
    locked.length > 0
      ? [...locked].sort((a, b) => b.progressPercent - a.progressPercent)[0]
      : null;

  return {
    totalUnlocked,
    totalBadges,
    completionPercent,
    items,
    countsByFilter,
    nextClosestBadge,
  };
}

export function filterBadgesGalleryItems(
  items: BadgeProgressItem[],
  filter: BadgeGalleryFilter
): BadgeProgressItem[] {
  switch (filter) {
    case 'all':
      return items;
    case 'unlocked':
      return items.filter((item) => item.unlocked);
    case 'locked':
      return items.filter((item) => !item.unlocked);
    default:
      return items.filter((item) => item.badge.category === filter);
  }
}
