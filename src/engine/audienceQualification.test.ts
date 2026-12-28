import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeAudienceSelection,audienceEvents,audienceFocus} from './audienceQualification';
test('Child intent selects protected kids path even with a parent age and advanced level',()=>{
 const p=normalizeAudienceSelection('adults','B1+','child','school');
 assert.deepEqual(p,{track:'kids',preferredCefrLevel:'A1',learnerFor:'child',mainLearningGoal:'school'});
 assert.equal(audienceFocus(p),'kids');
 assert.deepEqual(audienceEvents(p),['audience_age_kids','audience_for_child','audience_goal_school','audience_level_a1']);
});
test('Track, goal and teacher context select distinct non-child shortcuts',()=>{
 assert.equal(audienceFocus(normalizeAudienceSelection('teens','A2','self','speak')),'cinema');
 assert.equal(audienceFocus(normalizeAudienceSelection('adults','B1+','self','travel')),'talk');
 assert.equal(audienceFocus(normalizeAudienceSelection('adults','A1','students','school')),'dictionary');
 assert.equal(audienceFocus(normalizeAudienceSelection('teens','A1','self','school')),'learn');
});
