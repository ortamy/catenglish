import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS, CURRICULUM_ROADMAP } from '../data/curriculum';
import { createStudyAttemptGate, resolveQuickSessionRating } from './studyAttemptEngine';
import { checkSentenceOrder, checkTypedAnswer, completeLessonInProgress, createInitialProgress, normalizeSentence } from './progressEngine';
import { enqueueStumbleItemInProgress } from './retentionEngine';
import { getCatalogCompletionCount, pickContinueLesson, pickDueReviewLesson } from './learnFilter';
import type { LessonRecord, ReviewItem } from '../types/learning';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LearnView } from '../components/LearnView';

test('rapid answer and next events cannot claim the same action twice; a deliberate retry releases only the answer', () => {
  const gate = createStudyAttemptGate();
  assert.equal(gate.claim('answer:choose:0'), true);
  assert.equal(gate.claim('answer:choose:0'), false);
  gate.release('answer:choose:0');
  assert.equal(gate.claim('answer:choose:0'), true);
  assert.equal(gate.claim('advance:choose:0'), true);
  assert.equal(gate.claim('advance:choose:0'), false);
  assert.equal(gate.claim('advance:choose:1'), true);
  assert.equal(gate.claim('finish'), true);
  assert.equal(gate.claim('finish'), false);
  gate.reset();
  assert.equal(gate.claim('finish'), true);
});

test('wrong quick-session answers always rate again, and correct answers respect deliberate review rating', () => {
  assert.equal(resolveQuickSessionRating(false, 'good'), 'again');
  assert.equal(resolveQuickSessionRating(false, 'easy'), 'again');
  assert.equal(resolveQuickSessionRating(true, 'easy'), 'easy');
  assert.equal(resolveQuickSessionRating(true), 'good');
});

test('mobile typographic apostrophes and flexible terminal punctuation are equivalent without accepting a wrong word', () => {
  assert.equal(checkTypedAnswer('  I don’t know .  ', "I don't know."), true);
  assert.equal(checkTypedAnswer('She hasnʼt arrived yet!', 'She hasn’t arrived yet.'), true);
  assert.equal(checkTypedAnswer('I dont know', "I don't know."), false);
  assert.equal(checkTypedAnswer('I know', "I don't know."), false);
});

test('immediate stumble stays persisted on abandon; completion does not count the same miss twice', () => {
  const lesson = CURRICULUM_LESSONS[0];
  const ex = lesson.exercises[0];
  const initial = createInitialProgress('teens','2026-12-27');
  const queued = enqueueStumbleItemInProgress(initial, {
    id: `${lesson.id}:${ex.id}`, lessonId: lesson.id, exerciseId: ex.id,
    reviewTag: ex.reviewTag, prompt: ex.prompt, correctAnswer: ex.correctAnswer,
    missed: true, todayIso: '2026-12-27',
  });
  assert.equal(queued.reviewQueue[0].timesMissed, 1);
  const completed = completeLessonInProgress(queued, {
    lesson, earnedXp: 0, firstAttemptCorrectCount: 0, totalCount: lesson.exercises.length,
    missedExercises: [ex], alreadyEnqueuedMissIds: [ex.id], todayIso: '2026-12-27',
  }).nextProgress;
  assert.equal(completed.reviewQueue[0].timesMissed, 1);
  assert.equal(completed.mistakeCountsByTag[ex.reviewTag], 1);
  const replay = completeLessonInProgress(completed, {
    lesson, earnedXp: 10, firstAttemptCorrectCount: lesson.exercises.length,
    totalCount: lesson.exercises.length, resolvedExerciseIds: [ex.id], todayIso: '2026-12-27',
  }).nextProgress;
  assert.equal(replay.reviewQueue.length, 0);
  assert.equal(replay.lessonRecords[lesson.id].needsReview, false);
  const direct = completeLessonInProgress(initial, {
    lesson, earnedXp: 0, firstAttemptCorrectCount: 0, totalCount: lesson.exercises.length,
    missedExercises: [ex], alreadyEnqueuedMissIds: [ex.id], todayIso: '2026-12-27',
  }).nextProgress;
  assert.equal(direct.reviewQueue[0].timesMissed, 1, 'missing immediate enqueue is recorded at completion');
});

test('catalog counts only current completed lessons, handles empty catalog, and offers due reviews separately', () => {
  const [first,second] = CURRICULUM_LESSONS;
  const records: Record<string, LessonRecord> = { deleted: {lessonId:'deleted', completedCount:1, bestAccuracy:90, firstAttemptAccuracy:90, xpAwarded:true, lastCompletedAt:'2026-12-25',tracksCompleted:['teens'],needsReview:false} };
  assert.equal(getCatalogCompletionCount([first,second],records),0);
  assert.equal(pickContinueLesson([first,second],records)?.mode,'start');
  assert.equal(pickContinueLesson([],records), null);
  const ex = second.exercises[0];
  const due = { id: `${second.id}:${ex.id}`, lessonId: second.id, exerciseId: ex.id,
    reviewTag:ex.reviewTag,prompt:ex.prompt,correctAnswer:ex.correctAnswer, timesMissed:2,timesResolved:0,
    missedAtIso:'2026-12-25',nextReviewDateIso:'2026-12-26',sourceKind:'lesson' } satisfies ReviewItem;
  assert.equal(pickDueReviewLesson([first,second],[due],'2026-12-27')?.id, second.id);
  assert.equal(pickDueReviewLesson([first,second],[{...due,nextReviewDateIso:'2026-12-29'}],'2026-12-27'),null);
  assert.equal(pickDueReviewLesson([first,second],[{...due,exerciseId:'deleted'}],'2026-12-27'),null);
  assert.equal(pickDueReviewLesson([first,second],[{...due,sourceKind:'game'}],'2026-12-27'),null);
  const markup = renderToStaticMarkup(React.createElement(LearnView, {
    lessons:[],roadmap:[],progress:createInitialProgress('teens','2026-12-27'),onStartLesson:()=>{throw Error('not called')},
  }));
  assert.match(markup,/data-testid="lessons-continue-cta"[^>]*disabled/);
});

test('every published A1–C2 exercise has an achievable canonical answer, including multi-word builder chunks', () => {
  assert.equal(CURRICULUM_LESSONS.length,311);
  assert.equal(CURRICULUM_ROADMAP.length,311);
  const ids = new Set<string>();
  let exercises = 0;
  for(const lesson of CURRICULUM_LESSONS) {
    assert.ok(!ids.has(lesson.id),lesson.id); ids.add(lesson.id);
    assert.ok(lesson.exercises.length > 0,lesson.id);
    const exIds = new Set<string>();
    for(const ex of lesson.exercises) {
      exercises++;
      const label = `${lesson.id}/${ex.id}`;
      assert.ok(!exIds.has(ex.id),label); exIds.add(ex.id);
      assert.ok(ex.prompt.trim() && ex.correctAnswer.trim(),label);
      if(ex.type==='sentence-builder'){
        const target=normalizeSentence(ex.correctAnswer);
        const reachable=(selected:string[],remaining:string[]):boolean=>
          checkSentenceOrder(selected,ex.correctAnswer) || remaining.some((token,i)=>{
            const prefix=normalizeSentence([...selected,token].join(' '));
            return target.startsWith(prefix) && (prefix===target || target[prefix.length]===' ') &&
              reachable([...selected,token],remaining.filter((_,j)=>i!==j));
          });
        assert.ok(reachable([],ex.tokens ?? []),label);
      } else if(ex.type==='typed-answer') {
        assert.ok(checkTypedAnswer(ex.correctAnswer,ex.correctAnswer,ex.acceptedAnswers),label);
      } else {
        const choices=ex.type==='choose-scene' ? ex.sceneChoices?.map(c=>c.id) :
          ex.type==='drag-position' ? ex.positionTargets?.map(c=>c.id) :
          ex.type==='switch-compare' ? ex.compareOptions?.map(c=>c.id) : ex.options;
        assert.ok(choices?.includes(ex.correctAnswer),label);
      }
    }
  }
  assert.ok(exercises>=1800);
});
