import type {
  CatMood,
  CatMoodDiaryEntry,
  Lesson,
  UserProgress,
} from '../types/learning.ts';
import { getTodayIso } from './progressEngine.ts';

export interface CatPersonalityStage {
  stage: 1 | 2 | 3 | 4 | 5;
  title: string;
  minLessons: number;
  nextStageLessons: number | null;
  tagline: string;
  summaryTemplate: (completedCount: number, dominantMoodLabel: string | null) => string;
}

export interface CatMoodMeta {
  mood: CatMood;
  label: string;
  energyDescription: string;
  badgeTextClass: string;
  surfaceClass: string;
  barClass: string;
}

export interface MoodBreakdownItem {
  mood: CatMood;
  label: string;
  count: number;
  percent: number;
  barClass: string;
  badgeTextClass: string;
}

export interface CatMoodDiarySummary {
  entries: CatMoodDiaryEntry[];
  todayEntries: CatMoodDiaryEntry[];
  latestEntry: CatMoodDiaryEntry | null;
  completedLessonsCount: number;
  currentStage: CatPersonalityStage;
  nextStage: CatPersonalityStage | null;
  lessonsToNextStage: number;
  stageProgressPercent: number;
  personalitySummary: string;
  dominantMood: MoodBreakdownItem | null;
  moodBreakdown: MoodBreakdownItem[];
  loggedToday: boolean;
}

export const MOOD_META_MAP: Record<CatMood, CatMoodMeta> = {
  happy: {
    mood: 'happy',
    label: 'Happy',
    energyDescription: 'Purring smoothly after locking in clear 3D patterns',
    badgeTextClass: 'text-emerald-700 dark:text-emerald-300',
    surfaceClass: 'bg-emerald-50 border-emerald-200 dark:bg-[#122621] dark:border-emerald-500/40',
    barClass: 'bg-emerald-500',
  },
  curious: {
    mood: 'curious',
    label: 'Curious',
    energyDescription: 'Tilting ears and probing containers, arrows, and word parts',
    badgeTextClass: 'text-sky-700 dark:text-sky-300',
    surfaceClass: 'bg-sky-50 border-sky-200 dark:bg-[#122434] dark:border-sky-500/40',
    barClass: 'bg-sky-500',
  },
  teaching: {
    mood: 'teaching',
    label: 'Focused',
    energyDescription: 'Sitting poised in scholar posture, tracing syntax force cleanly',
    badgeTextClass: 'text-slate-800 dark:text-slate-200',
    surfaceClass: 'bg-slate-100 border-slate-200 dark:bg-[#1e2730] dark:border-white/15',
    barClass: 'bg-slate-700 dark:bg-slate-400',
  },
  surprised: {
    mood: 'surprised',
    label: 'Alert',
    energyDescription: 'Whiskers perked wide at sudden perspective shifts and twists',
    badgeTextClass: 'text-amber-700 dark:text-amber-300',
    surfaceClass: 'bg-amber-50 border-amber-200 dark:bg-[#241e13] dark:border-amber-500/40',
    barClass: 'bg-amber-500',
  },
  sleepy: {
    mood: 'sleepy',
    label: 'Cozy',
    energyDescription: 'Curled in calm recovery while steady grammar habits settle',
    badgeTextClass: 'text-indigo-700 dark:text-indigo-300',
    surfaceClass: 'bg-indigo-50 border-indigo-200 dark:bg-[#1b1f33] dark:border-indigo-500/40',
    barClass: 'bg-indigo-400',
  },
  bored: {
    mood: 'bored',
    label: 'Restless',
    energyDescription: 'Ready for a livelier vector swap or sharper challenge',
    badgeTextClass: 'text-rose-700 dark:text-rose-300',
    surfaceClass: 'bg-rose-50 border-rose-200 dark:bg-[#2a1920] dark:border-rose-500/40',
    barClass: 'bg-rose-400',
  },
  idle: {
    mood: 'idle',
    label: 'Calm',
    energyDescription: 'Balanced resting stance waiting for the next cue',
    badgeTextClass: 'text-slate-600 dark:text-slate-300',
    surfaceClass: 'bg-slate-50 border-slate-200 dark:bg-[#161e24] dark:border-white/10',
    barClass: 'bg-slate-400',
  },
};

export const PERSONALITY_STAGES: CatPersonalityStage[] = [
  {
    stage: 1,
    title: 'Curious Kitten',
    minLessons: 0,
    nextStageLessons: 1,
    tagline: 'Wide-eyed observer sniffing around empty boxes',
    summaryTemplate: () =>
      'Your cat is just stepping onto the 3D stage. Complete your first daily lesson to log its mood and begin shaping its study personality.',
  },
  {
    stage: 2,
    title: 'Playful Explorer',
    minLessons: 1,
    nextStageLessons: 4,
    tagline: 'Testing boundaries, rugs, and launch vectors',
    summaryTemplate: (count, dominant) =>
      `Across ${count} completed ${count === 1 ? 'lesson' : 'lessons'}, your cat eagerly pokes containers and bats action vectors into order${
        dominant ? ` — showing a ${dominant.toLowerCase()} streak` : ''
      }.`,
  },
  {
    stage: 3,
    title: 'Attentive Listener',
    minLessons: 4,
    nextStageLessons: 10,
    tagline: 'Perking ears toward speakers, time tiles, and gaze cues',
    summaryTemplate: (count, dominant) =>
      `With ${count} lessons logged, your cat reads spatial cues and perspective shifts cleanly${
        dominant ? `, leaning ${dominant.toLowerCase()} through daily practice` : ''
      }.`,
  },
  {
    stage: 4,
    title: 'Spatial Strategist',
    minLessons: 10,
    nextStageLessons: 20,
    tagline: 'Balancing clauses, suffixes, and cause-effect dominoes',
    summaryTemplate: (count, dominant) =>
      `After ${count} lessons, early curiosity has grown into steady pattern recognition${
        dominant ? ` with a distinctly ${dominant.toLowerCase()} temperament` : ''
      }.`,
  },
  {
    stage: 5,
    title: 'Whiskered Mentor',
    minLessons: 20,
    nextStageLessons: null,
    tagline: 'Composed guide across nuance, torque, and syntax',
    summaryTemplate: (count, dominant) =>
      `With ${count} lessons mastered, your cat carries calm mentor poise${
        dominant ? ` — pairing ${dominant.toLowerCase()} energy with advanced fluency` : ''
      }.`,
  },
];

export const MAX_MOOD_DIARY_ENTRIES = 30;

export function deriveCatMoodForLesson(lesson: Lesson, accuracy: number): CatMood {
  const baseMood = lesson.defaultScene.mood;

  if (baseMood === 'bored') {
    return accuracy >= 90 ? 'happy' : 'bored';
  }
  if (accuracy < 60) {
    return 'curious';
  }
  if (baseMood === 'idle') {
    return accuracy >= 80 ? 'happy' : 'curious';
  }
  if (accuracy === 100 && baseMood === 'sleepy') {
    return 'happy';
  }
  return baseMood;
}

export function buildMoodDiaryNote(
  lesson: Lesson,
  mood: CatMood,
  accuracy: number
): string {
  const moodLabel = MOOD_META_MAP[mood].label.toLowerCase();
  if (accuracy >= 90) {
    return `Felt ${moodLabel} mastering “${lesson.title}” (${accuracy}% accuracy).`;
  }
  if (accuracy >= 70) {
    return `Stayed ${moodLabel} practicing “${lesson.title}” (${accuracy}% accuracy).`;
  }
  return `Explored “${lesson.title}” with ${moodLabel} persistence (${accuracy}% accuracy).`;
}

export function mergeMoodDiaryEntries(
  existing: CatMoodDiaryEntry[],
  entry: CatMoodDiaryEntry,
  maxEntries = MAX_MOOD_DIARY_ENTRIES
): CatMoodDiaryEntry[] {
  const byId = new Map<string, CatMoodDiaryEntry>();
  for (const item of existing) {
    if (item && item.id) {
      byId.set(item.id, item);
    }
  }
  byId.set(entry.id, entry);

  return Array.from(byId.values())
    .sort((a, b) => {
      const dateCmp = b.dateIso.localeCompare(a.dateIso);
      if (dateCmp !== 0) return dateCmp;
      return b.lessonOrder - a.lessonOrder;
    })
    .slice(0, maxEntries);
}

export function createMoodDiaryEntryForLesson(
  lesson: Lesson,
  accuracy: number,
  dateIso: string
): CatMoodDiaryEntry {
  const mood = deriveCatMoodForLesson(lesson, accuracy);
  return {
    id: `${dateIso}:${lesson.id}`,
    dateIso,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    lessonOrder: lesson.order,
    category: lesson.category,
    mood,
    accuracy,
    note: buildMoodDiaryNote(lesson, mood, accuracy),
  };
}

export function formatDiaryDateShort(dateIso: string, todayIso: string): string {
  if (dateIso === todayIso) return 'Today';
  const [y, m, d] = dateIso.split('-').map(Number);
  if (!y || !m || !d) return dateIso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function resolvePersonalityStage(completedLessonsCount: number): {
  currentStage: CatPersonalityStage;
  nextStage: CatPersonalityStage | null;
  lessonsToNextStage: number;
  stageProgressPercent: number;
} {
  const safeCount = Math.max(0, Math.floor(completedLessonsCount));
  let currentIndex = 0;
  for (let i = 0; i < PERSONALITY_STAGES.length; i++) {
    if (safeCount >= PERSONALITY_STAGES[i].minLessons) {
      currentIndex = i;
    }
  }

  const currentStage = PERSONALITY_STAGES[currentIndex];
  const nextStage = PERSONALITY_STAGES[currentIndex + 1] ?? null;

  if (!nextStage) {
    return {
      currentStage,
      nextStage: null,
      lessonsToNextStage: 0,
      stageProgressPercent: 100,
    };
  }

  const lessonsToNextStage = Math.max(1, nextStage.minLessons - safeCount);
  const stageProgressPercent = Math.min(
    100,
    Math.max(0, Math.round((safeCount / nextStage.minLessons) * 100))
  );

  return {
    currentStage,
    nextStage,
    lessonsToNextStage,
    stageProgressPercent,
  };
}

export function buildCatMoodDiarySummary(
  progress: UserProgress,
  lessons: Lesson[],
  todayIso = getTodayIso()
): CatMoodDiarySummary {
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const entryMap = new Map<string, CatMoodDiaryEntry>();
  const loggedLessonIds = new Set<string>();

  for (const entry of progress.moodDiary ?? []) {
    entryMap.set(entry.id, entry);
    loggedLessonIds.add(entry.lessonId);
  }

  // Reconstruct diary entries for completed lessons that pre-date moodDiary persistence
  for (const rec of Object.values(progress.lessonRecords)) {
    if (loggedLessonIds.has(rec.lessonId)) continue;
    const lesson = lessonById.get(rec.lessonId);
    if (!lesson) continue;
    const dateIso = rec.lastCompletedAt || todayIso;
    const reconstructed = createMoodDiaryEntryForLesson(
      lesson,
      rec.bestAccuracy ?? rec.firstAttemptAccuracy ?? 100,
      dateIso
    );
    entryMap.set(reconstructed.id, reconstructed);
    loggedLessonIds.add(rec.lessonId);
  }

  const entries = Array.from(entryMap.values()).sort((a, b) => {
    const dateCmp = b.dateIso.localeCompare(a.dateIso);
    if (dateCmp !== 0) return dateCmp;
    return b.lessonOrder - a.lessonOrder;
  });

  const todayEntries = entries.filter((e) => e.dateIso === todayIso);
  const completedLessonsCount = Object.keys(progress.lessonRecords).length;

  const {
    currentStage,
    nextStage,
    lessonsToNextStage,
    stageProgressPercent,
  } = resolvePersonalityStage(completedLessonsCount);

  const moodCounts = new Map<CatMood, number>();
  for (const e of entries) {
    moodCounts.set(e.mood, (moodCounts.get(e.mood) ?? 0) + 1);
  }

  const totalEntries = entries.length;
  const moodBreakdown: MoodBreakdownItem[] = Array.from(moodCounts.entries())
    .map(([mood, count]) => {
      const meta = MOOD_META_MAP[mood];
      return {
        mood,
        label: meta.label,
        count,
        percent: totalEntries > 0 ? Math.round((count / totalEntries) * 100) : 0,
        barClass: meta.barClass,
        badgeTextClass: meta.badgeTextClass,
      };
    })
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.label.localeCompare(b.label);
    });

  const dominantMood = moodBreakdown[0] ?? null;
  const personalitySummary = currentStage.summaryTemplate(
    completedLessonsCount,
    dominantMood ? dominantMood.label : null
  );

  return {
    entries,
    todayEntries,
    latestEntry: entries[0] ?? null,
    completedLessonsCount,
    currentStage,
    nextStage,
    lessonsToNextStage,
    stageProgressPercent,
    personalitySummary,
    dominantMood,
    moodBreakdown,
    loggedToday: todayEntries.length > 0,
  };
}
