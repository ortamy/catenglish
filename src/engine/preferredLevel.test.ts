import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ONBOARDING_CEFR_LEVELS, sanitizePreferredLevel, exactPreferredLevel, preferredLevelIndex, isAdvancedPreference } from './preferredLevel.ts';
import { normalizeAudienceSelection, audienceEvents } from './audienceQualification';
import { getRecommendedNextAction, computeProficiencyRecommendations } from './dashboardEngine';
import { DASHBOARD_LESSON_STUBS, TOTAL_CURRICULUM_LESSONS_COUNT } from '../data/curriculumIndex';
import { createInitialProgress } from './progressEngine';
import { completeFirst60sOnboardingInProgress } from './retentionEngine';
import { shouldRestoreInitialDeepLink } from './landingRouting';
import { sanitizeUtmSource } from './productAnalytics';
import { resolveTalkDifficultyFromSettings } from './talkAiService';

test('every explicit CEFR preference is retained and surfaces a real lesson at the exact level',()=>{
  assert.equal(TOTAL_CURRICULUM_LESSONS_COUNT,311);
  for(const [i,level] of ONBOARDING_CEFR_LEVELS.entries()){
    assert.equal(sanitizePreferredLevel(level),level);
    assert.equal(preferredLevelIndex(level),i);
    const p={...createInitialProgress('adults'),onboardingConfirmed:true,preferredCefrLevel:level};
    const next = getRecommendedNextAction(p, DASHBOARD_LESSON_STUBS);
    assert.equal(next.lesson.estimatedLevel,level);
    assert.ok(next.lesson.id);
    const recs=computeProficiencyRecommendations(p,DASHBOARD_LESSON_STUBS);
    assert.equal(recs.activeCefrLevel,level);
    const selection=normalizeAudienceSelection('adults',level,'self','travel');
    assert.equal(selection.preferredCefrLevel,level);
    assert.equal(resolveTalkDifficultyFromSettings(p),i>=3?'fluent-c1':i>=2?'natural-b1':'easy-a2');
    assert.equal(audienceEvents(selection).at(-1),i>=2?'audience_level_b1plus':i===1?'audience_level_a2':'audience_level_a1');
  }
  assert.equal(sanitizePreferredLevel('B1+'),'B1+');
  assert.equal(exactPreferredLevel('B1+'),'B1');
  assert.equal(isAdvancedPreference('C2'),true);
  assert.equal(sanitizePreferredLevel('invalid'),undefined);
  assert.equal(exactPreferredLevel(undefined),'A1');
});
test('parent/child intent always uses A1 protected track, and replay cannot downgrade a selected C2 path',()=>{
  assert.equal(normalizeAudienceSelection('adults','C2','child','school').preferredCefrLevel,'A1');
  const p={...createInitialProgress('adults'),onboardingConfirmed:true,preferredCefrLevel:'C2' as const};
  const completed=completeFirst60sOnboardingInProgress(p,{calibratedLevel:'B1-B2',selectedPromptsCount:3});
  assert.equal(completed.nextProgress.preferredCefrLevel,'C2');
});
test('fresh guests resume learning routes but not query-driven shop, and acquisition is finite/non-PII',()=>{
  for(const q of ['?cinema=1','?town=1','?multiplayer=1','?autostart=1','?room=123','?utm_source=youtube'])
    assert.equal(shouldRestoreInitialDeepLink(new URLSearchParams(q),true),true);
  for(const q of ['?shop=1','?tariffs=1','?invite=1','?tab=invite']){
    assert.equal(shouldRestoreInitialDeepLink(new URLSearchParams(q),true),false);
    assert.equal(shouldRestoreInitialDeepLink(new URLSearchParams(q),false),true);
  }
  assert.equal(sanitizeUtmSource('YouTube'),'youtube');
  assert.equal(sanitizeUtmSource('telegram_launch'),'telegram_launch');
  assert.equal(sanitizeUtmSource('private@example.invalid'),'other');
  assert.equal(sanitizeUtmSource(''),null);
});
