import { hasCompletedFirstLearningAction } from './progressEngine.ts';
import type { UserProgress } from '../types/learning.ts';

const DEEP_LINK_FLAGS = [
  'multiplayer',
  'gambit',
  'meowthon',
  'autostart',
  'alphabet',
  'arcade',
  'puzzles',
  'town',
  'talk',
  'cinema',
  'home',
  'dashboard',
  'shop',
  'tariffs',
] as const;

/**
 * Returns true if the learner already has a saved profile or any recorded activity
 * so returning/logged-in users enter their Dashboard directly instead of guest Landing.
 */
export function hasSavedUserProfile(
  progress: UserProgress,
  linkedAccount?: { id?: string; email?: string } | null
): boolean {
  if (linkedAccount) return true;
  if (hasCompletedFirstLearningAction(progress)) return true;
  if (progress.onboardingConfirmed) return true;
  if (progress.first60sOnboarding?.completed) return true;
  if (progress.xp > 0 || progress.streakDays > 0 || progress.todayXp > 0) return true;
  if (Object.keys(progress.lessonRecords ?? {}).length > 0) return true;
  if (Object.keys(progress.vocabSrs ?? {}).length > 0) return true;
  if ((progress.customVocabCards?.length ?? 0) > 0) return true;
  if ((progress.solvedDetectiveIds?.length ?? 0) > 0) return true;
  if ((progress.solvedPuzzleIds?.length ?? 0) > 0) return true;
  if ((progress.kidsAdventureCompletedIds?.length ?? 0) > 0) return true;
  if ((progress.kidsAlphabetLetters?.length ?? 0) > 0) return true;
  if ((progress.kidsAlphabetWords?.length ?? 0) > 0) return true;
  if ((progress.talkCompletedTaskIds?.length ?? 0) > 0) return true;
  if ((progress.completedCinemaEpisodeIds?.length ?? 0) > 0) return true;
  if ((progress.gambitRunsCompleted ?? 0) > 0) return true;
  if ((progress.townCompletedChallengeIds?.length ?? 0) > 0) return true;
  if ((progress.spatialQuizStats?.totalAnswered ?? 0) > 0) return true;
  if ((progress.quickSessionsCompleted ?? 0) > 0) return true;
  if ((progress.moodDiary?.length ?? 0) > 0) return true;
  return false;
}

/**
 * Resolves whether the initial screen should be the guest Landing or the Study Dashboard,
 * while preserving all existing query-string deep links (?cinema=1, ?town=1, ?landing=1, ?room=..., etc.).
 */
export function resolveInitialLandingState(
  search: string,
  options: {
    visitedLanding: boolean;
    hasSavedProfile: boolean;
  }
): boolean {
  const params = new URLSearchParams(search);
  const hasDeepLink =
    DEEP_LINK_FLAGS.some((key) => params.get(key) === '1') || Boolean(params.get('room'));
  if (params.get('landing') === '1') return true;
  // A visit to the public landing or a deep link is not audience qualification.
  // New learners always start at the landing; established learners retain deep links.
  if (!options.hasSavedProfile) return true;
  if (hasDeepLink) return false;
  return false;
}


/** Fresh external links may resume a learning game after qualification. A link
 * is never authority to purchase, collect a reward, or navigate into checkout. */
export function shouldRestoreInitialDeepLink(params: URLSearchParams, freshGuest: boolean): boolean {
  if (!freshGuest) return true;
  return !['shop','tariffs','invite'].some(flag=>params.get(flag)==='1') && params.get('tab')!=='invite';
}
