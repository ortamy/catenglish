import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KIDS_ADVENTURES } from '../data/kidsAdventures.ts';
import { buildKidsPractice, recordKidsRecall, kidsPracticeSummary } from './kidsPracticeEngine.ts';

test('Practice is available only after a completed mission and uses canonical 3D words', () => {
  assert.equal(buildKidsPractice([], {}), null);
  assert.equal(buildKidsPractice(['invalid'], {}), null);
  const practice = buildKidsPractice(['places'], {})!;
  assert.equal(practice.id, 'adaptive-practice');
  assert.deepEqual(practice.words, KIDS_ADVENTURES[1].words);
  assert.equal(new Set(practice.words.map(word => word.word)).size, 3);
});

test('missed words are prioritized, other review slots span already visited contexts', () => {
  const missed = KIDS_ADVENTURES[1].words[2];
  const memory = recordKidsRecall({}, missed, false);
  const practice = buildKidsPractice(['actions','places','motion'], memory)!;
  assert.equal(practice.words[0], missed);
  assert.ok(KIDS_ADVENTURES[0].words.includes(practice.words[1]));
  assert.ok(KIDS_ADVENTURES[2].words.includes(practice.words[2]));
  assert.equal(kidsPracticeSummary(['actions','places','motion'], memory).wordsToRevisit, 1);
  assert.equal(kidsPracticeSummary(['actions'], memory).wordsToRevisit, 0);
});

test('independent first-try recall resolves a missed word without changing other state', () => {
  const word = KIDS_ADVENTURES[0].words[0];
  const first = recordKidsRecall({}, word, false);
  const second = recordKidsRecall(first, word, true);
  assert.equal(first.eat.needsReview, true);
  assert.equal(second.eat.needsReview, false);
  assert.equal(second.eat.lastSeen, 2);
});

test('recall selects less recent words and never duplicates review-day vocabulary', () => {
  const actions = KIDS_ADVENTURES[0].words;
  const memory = actions.reduce((state, word) => recordKidsRecall(state, word, true), {});
  const practice = buildKidsPractice(['actions','review','places','motion'], memory)!;
  assert.equal(practice.words[0].word, 'in');
  assert.equal(new Set(practice.words.map(word => word.word)).size, 3);
  assert.deepEqual(kidsPracticeSummary(['actions','review'], memory), {wordsPracticed: 3, wordsToRevisit: 0});
});
