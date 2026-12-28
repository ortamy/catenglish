import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getStudioLearningSnapshot, StudioOverview, StudioProduct, STUDIO_LEARNING_TARGETS, type StudioData, type StudioDaily,
} from '../components/StudioMetrics';

const daily = (day: string, eventCounts: Record<string, number>): StudioDaily =>
  ({ day, registrations: 0, events: Object.values(eventCounts).reduce((a,b) => a+b,0), eventCounts });
const data: StudioData = {
  authorized:true,totalUsers:1,registeredToday:0,activeToday:1,
  users:[{id:'private-child-fixture',nickname:'Private Child',createdAt:null,lastActive:null,lessons:1}],
  daily:[daily('2026-01-01',{first_lesson_started:1, first_lesson_completed:3, kids_adventure_started:4, kids_adventure_completed:2, kids_practice_started:6, kids_practice_completed:3, lesson_task_correct:7}),daily('2026-01-02',{first_lesson_started:2,first_lesson_completed:1})],
  totalUserRows:1,analyticsSince:'2026-01-01',days:7,business:null,
};
const tr=(en:string,_ru:string)=>en;
const noop=()=>{};
test('owner target hypotheses are immutable definitions, not actual metrics',()=>{
  assert.deepEqual(STUDIO_LEARNING_TARGETS.map(({percent})=>percent),[40,25,10]);
  const result=getStudioLearningSnapshot(data.daily);
  assert.equal(result.firstStarted,3);
  assert.equal(result.firstCompleted,4); // separate adult/kids aggregate events cannot establish conversion
  assert.equal(result.kidsStarted,4); assert.equal(result.kidsCompleted,2);
  assert.equal(result.kidsPracticeStarted,6); assert.equal(result.kidsPracticeCompleted,3);
  assert.equal(result.correctTasks,7); assert.equal(result.signupAfterSuccess,null);
  assert.equal(result.activation,null); assert.equal(result.returnD1,null);assert.equal(result.returnD7,null);
});
test('unknown and observed zero remain distinct',()=>{
  assert.equal(getStudioLearningSnapshot([]).firstStarted,null);
  assert.equal(getStudioLearningSnapshot([daily('2026-01-01',{first_lesson_started:0})]).firstStarted,0);
  assert.equal(getStudioLearningSnapshot([daily('2026-01-01',{first_lesson_started:-1})]).firstStarted,null);
});
test('product panel shows targets not guessed cohort metrics and no child identifiers',()=>{
  const html=renderToStaticMarkup(React.createElement(StudioProduct,{data,tr,live:false,onOpenAnalytics:noop,onOpenPayments:noop}));
  assert.match(html,/data-testid="studio-product"/);
  assert.match(html,/Target: ≥40%/); assert.match(html,/Target: ≥25%/);assert.match(html,/Target: ≥10%/);
  assert.match(html,/Actual percentages unavailable/);
  assert.match(html,/First lesson completions may include a first kids adventure/);
  assert.doesNotMatch(html,/133%|Private Child|private-child-fixture/);
  assert.match(html,/Kids practice starts/); assert.match(html,/Kids practice completions/);
  assert.match(html,/Checkout disabled/);
  assert.match(html,/not a deployment status/);
});
test('owner overview shows same learning targets and absent cohort actuals',()=>{
  const html=renderToStaticMarkup(React.createElement(StudioOverview,{data,tr,onOpenPayments:noop,onOpenAnalytics:noop,onOpenProduct:noop}));
  assert.match(html,/data-testid="studio-learning-targets"/);
  assert.match(html,/aria-label="Actual unavailable">—/);
  assert.match(html,/Actual percentages unavailable/);
  assert.match(html,/Product/);
});
