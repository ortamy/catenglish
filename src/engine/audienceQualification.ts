import { sanitizePreferredLevel, isAdvancedPreference } from './preferredLevel.ts';
import type { AgeTrack, PreferredCefrChoice, UserProgress } from '../types/learning';
import { trackProductEvent, type FunnelAnalyticsEventName } from './productAnalytics';
export type AudienceSelection = Required<Pick<UserProgress,'track'|'preferredCefrLevel'|'learnerFor'|'mainLearningGoal'>>;
export function normalizeAudienceSelection(
  track:AgeTrack, preferredCefrLevel:PreferredCefrChoice,
  learnerFor:AudienceSelection['learnerFor'], mainLearningGoal:AudienceSelection['mainLearningGoal']
): AudienceSelection {
  // A child designation routes to the protected visual path even if an adult parent selected their own age.
  const actualTrack = learnerFor==='child'?'kids':track;
  return {track:actualTrack,preferredCefrLevel:actualTrack==='kids'?'A1':sanitizePreferredLevel(preferredCefrLevel)??'A1',learnerFor,mainLearningGoal};
}
export function audienceEvents(selection:AudienceSelection): FunnelAnalyticsEventName[] {
  const age = {kids:'audience_age_kids',teens:'audience_age_teens',adults:'audience_age_adults'} as const;
  const who = {self:'audience_for_self',child:'audience_for_child',students:'audience_for_students',skipped:'audience_for_unknown'} as const;
  const goal={speak:'audience_goal_speak',school:'audience_goal_school',travel:'audience_goal_travel','work-or-study':'audience_goal_work_study',skipped:'audience_goal_unknown'} as const;
  // Preserve the existing anonymous server analytics contract: only A1/A2/B1+ buckets.
  const level = isAdvancedPreference(selection.preferredCefrLevel) ? 'audience_level_b1plus'
    : selection.preferredCefrLevel === 'A2' ? 'audience_level_a2' : 'audience_level_a1';
  return [age[selection.track],who[selection.learnerFor],goal[selection.mainLearningGoal],level];
}
export function trackAudienceSelection(selection:AudienceSelection) { for(const event of audienceEvents(selection))trackProductEvent(event); }
export type AudienceFocus = 'learn'|'cinema'|'talk'|'dictionary'|'town'|'kids';
export function audienceFocus(progress:Pick<UserProgress,'track'|'learnerFor'|'mainLearningGoal'>):AudienceFocus {
  if(progress.track==='kids'||progress.learnerFor==='child')return 'kids';
  if(progress.learnerFor==='students')return 'dictionary';
  if(progress.track==='teens')return progress.mainLearningGoal==='school'||progress.mainLearningGoal==='work-or-study'?'learn':progress.mainLearningGoal==='speak'?'cinema':'town';
  return progress.mainLearningGoal==='speak'||progress.mainLearningGoal==='travel'?'talk':'learn';
}
