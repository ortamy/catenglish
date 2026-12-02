import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  SPATIAL_QUIZ_BANK,
  evaluateSpatialQuizAnswer,
  getShuffledSpatialOptions,
  pickNextSpatialQuizQuestion,
} from './spatialQuizEngine';

test('SPATIAL_QUIZ_BANK covers unique IDs, valid 3D scenes, valid lesson links, and zero dry grammar jargon', () => {
  const ids = new Set(SPATIAL_QUIZ_BANK.map((q) => q.id));
  assert.equal(ids.size, SPATIAL_QUIZ_BANK.length);
  assert.ok(SPATIAL_QUIZ_BANK.length >= 12);

  const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  const bareJargonRegex =
    /\((Noun|Verb|Adj|adj|adj\.|tool|action|subject|verb|object|noun|preposition|Adjective|adverb)\)/;

  for (const q of SPATIAL_QUIZ_BANK) {
    assert.ok(q.promptTemplate.includes('___'), `${q.id} promptTemplate must include ___`);
    assert.ok(
      q.options.includes(q.targetPreposition),
      `${q.id} options must contain targetPreposition`
    );
    assert.equal(q.options.length, 4, `${q.id} should offer 4 options`);
    assert.ok(q.scene.accessibleText.length > 0);
    assert.ok(q.physicsCue.length > 0);
    assert.ok(q.vectorFormula.length > 0);
    assert.ok(
      lessonIds.has(q.relatedLessonId),
      `${q.id} links missing lesson ${q.relatedLessonId}`
    );
    assert.equal(bareJargonRegex.test(q.physicsCue), false);
    assert.equal(bareJargonRegex.test(q.contrastTip), false);
  }
});

test('pickNextSpatialQuizQuestion never repeats the immediately preceding scene and getShuffledSpatialOptions preserves all 4 choices', () => {
  for (const current of SPATIAL_QUIZ_BANK) {
    const nextMin = pickNextSpatialQuizQuestion(current.id, () => 0);
    const nextMax = pickNextSpatialQuizQuestion(current.id, () => 0.99);
    assert.notEqual(nextMin.id, current.id);
    assert.notEqual(nextMax.id, current.id);
  }

  const sample = SPATIAL_QUIZ_BANK[0];
  const shuffled = getShuffledSpatialOptions(sample, 'round-4');
  assert.equal(shuffled.length, 4);
  assert.deepEqual([...shuffled].sort(), [...sample.options].sort());

  const ok = evaluateSpatialQuizAnswer(sample, sample.targetPreposition);
  assert.equal(ok.isCorrect, true);
  assert.equal(ok.completedSentence, sample.completedSentence);

  const wrong = evaluateSpatialQuizAnswer(sample, sample.options.find((o) => o !== sample.targetPreposition)!);
  assert.equal(wrong.isCorrect, false);

  const visited: string[] = [];
  let prevId: string | null = null;
  for (let i = 0; i < SPATIAL_QUIZ_BANK.length; i += 1) {
    const next = pickNextSpatialQuizQuestion(prevId, () => 0.37, visited);
    assert.equal(visited.includes(next.id), false);
    visited.push(next.id);
    prevId = next.id;
  }
  assert.equal(visited.length, SPATIAL_QUIZ_BANK.length);
});
