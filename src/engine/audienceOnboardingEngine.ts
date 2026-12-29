import { isAdvancedPreference } from './preferredLevel.ts';
import type { ScaffoldingMode } from '../i18n/types.ts';
import type {
  AgeTrack,
  PreferredCefrChoice,
  UserProgress,
} from '../types/learning.ts';

export type AudienceHomeView = 'kids-home' | 'teens-home' | 'adults-home';
export type AudienceLearnerFor = 'self' | 'child' | 'students' | 'skipped';
export type AudienceMainGoal =
  | 'speak'
  | 'school'
  | 'travel'
  | 'work-or-study'
  | 'skipped';

export interface AudiencePathSettings {
  track: AgeTrack;
  preferredCefrLevel: PreferredCefrChoice;
  scaffoldingMode: ScaffoldingMode;
  learnerFor: AudienceLearnerFor;
  mainLearningGoal: AudienceMainGoal;
  defaultHomeView: AudienceHomeView;
}

const NON_QUALIFYING_LANDING_DESTINATIONS: ReadonlySet<string> = new Set([
  'landing',
  'tariffs',
  'design-system',
]);

/**
 * First-time visitors entering the product from Landing must complete (or explicitly skip)
 * the audience qualification step once so the app knows which UI path and state to show.
 */
export function shouldQualifyAudienceFromLanding(
  progress: Pick<UserProgress, 'onboardingConfirmed'>,
  destination = 'dashboard'
): boolean {
  if (progress.onboardingConfirmed) return false;
  if (NON_QUALIFYING_LANDING_DESTINATIONS.has(destination)) return false;
  return true;
}

/**
 * Suggests a matching "Who is learning?" selection once the user picks an age track.
 */
export function suggestLearnerForTrack(
  track: AgeTrack
): Exclude<AudienceLearnerFor, 'skipped'> {
  if (track === 'kids') return 'child';
  return 'self';
}

/**
 * Resolves the UI path and initial learning state applied after audience qualification.
 */
export function resolveAudiencePathSettings(params: {
  track: AgeTrack;
  preferredCefrLevel: PreferredCefrChoice;
  learnerFor: AudienceLearnerFor;
  mainLearningGoal: AudienceMainGoal;
}): AudiencePathSettings {
  const { track, preferredCefrLevel, learnerFor, mainLearningGoal } = params;

  if (track === 'kids') {
    return {
      track: 'kids',
      preferredCefrLevel,
      scaffoldingMode: 'guided',
      learnerFor,
      mainLearningGoal,
      defaultHomeView: 'kids-home',
    };
  }

  if (track === 'teens') {
    return {
      track: 'teens',
      preferredCefrLevel,
      scaffoldingMode: isAdvancedPreference(preferredCefrLevel) ? 'english-only' : 'light',
      learnerFor,
      mainLearningGoal,
      defaultHomeView: 'teens-home',
    };
  }

  return {
    track: 'adults',
    preferredCefrLevel,
    scaffoldingMode: isAdvancedPreference(preferredCefrLevel) ? 'english-only' : 'guided',
    learnerFor,
    mainLearningGoal,
    defaultHomeView: 'adults-home',
  };
}

/**
 * Resolves where to navigate immediately after onboarding completes from Landing.
 * - Kids clicking the hero CTA / warmup enter their simplified My Cat home instead of
 *   the adult calibration warmup.
 * - Visitors who clicked a specific game card (e.g. Meowchat / Meowbloxy / Meowsleuth)
 *   proceed directly to that game with their qualified track state active.
 */
export function resolveLandingResumeDestination<T extends string>(
  pendingDestination: T | null,
  track: AgeTrack
): T | 'dashboard' {
  if (!pendingDestination) return 'dashboard';
  if (pendingDestination === 'warmup' && track === 'kids') {
    return 'dashboard';
  }
  return pendingDestination;
}

/**
 * Returns the i18n key suffix for a compact track-path label on the full Dashboard.
 */
export function getDashboardTrackLabelKey(
  track: AgeTrack
): 'dashboard.trackPath.kids' | 'dashboard.trackPath.teens' | 'dashboard.trackPath.adults' {
  if (track === 'kids') return 'dashboard.trackPath.kids';
  if (track === 'teens') return 'dashboard.trackPath.teens';
  return 'dashboard.trackPath.adults';
}
