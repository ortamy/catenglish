import type { UserProgress } from '../types/learning.ts';

/** Provider credentials belong to this browser, not the account cloud save. */
export function redactCloudProgress(progress: UserProgress): UserProgress {
  if (!progress?.aiProviderConfig) return progress;
  return {
    ...progress,
    aiProviderConfig: { ...progress.aiProviderConfig, paidApiKey: '' },
  };
}

/** Keep existing browser AI configuration when applying a server progress snapshot. */
export function preserveDeviceAiConfig(cloud: UserProgress, local: UserProgress): UserProgress {
  return { ...redactCloudProgress(cloud), aiProviderConfig: local.aiProviderConfig };
}

/** Minimal structural boundary for untrusted HTTP progress snapshots.
 * The current client always migrates legacy local saves before submission. */
export function isCloudProgressSnapshot(value: unknown): value is UserProgress {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const p = value as Record<string, unknown>;
  const isRecord = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!['kids', 'teens', 'adults'].includes(String(p.track))) return false;
  for (const key of ['xp', 'coins', 'streakDays', 'dailyGoalXp', 'todayXp', 'morningLessonsCount',
    'firstAttemptCorrect', 'firstAttemptTotal', 'totalCorrectAnswers', 'totalAnswers']) {
    const v = p[key];
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return false;
  }
  for (const key of ['lessonRecords','vocabSrs','categoryXp','mistakeCountsByTag','spatialQuizStats']) {
    if (!isRecord(p[key])) return false;
  }
  for (const key of ['lessonRecords', 'vocabSrs']) {
    if (Object.values(p[key] as Record<string,unknown>).some(x => !isRecord(x))) return false;
  }
  for (const key of ['ownedOutfitIds','equippedOutfitIds','solvedDetectiveIds','solvedPuzzleIds',
    'reviewQueue','unlockedBadgeIds','activityHistory','moodDiary']) {
    if (!Array.isArray(p[key])) return false;
  }
  if (p.aiProviderConfig !== undefined && !isRecord(p.aiProviderConfig)) return false;
  if (p.profileBio !== undefined && (typeof p.profileBio !== 'string' || p.profileBio.length > 120)) return false;
  return true;
}
