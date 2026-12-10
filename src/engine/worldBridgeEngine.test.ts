import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { VOCAB_DECK_CATALOG } from '../data/vocabDeck';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases';
import { createInitialProgress } from './progressEngine';
import { extractVocabularyDeck, seedStarterVocabDeckInProgress } from './vocabDeckEngine';
import {
  findDeckWordsInText,
  getBridgeTargetFromMemoryAnchor,
  getLessonBridgeForCinemaShow,
  getLessonBridgeForDetectiveCase,
  getWorldBridgesForLesson,
} from './worldBridgeEngine';

test('getWorldBridgesForLesson builds town, cinema, and detective bridges across A1-C2 lessons', () => {
  const sampleIds = [
    'in-on-at',
    'bored-boring',
    'b1-passive-voice-blueprint',
    'b2-modal-perfects-blueprint',
    'c1-register-hedging',
    'c2-precision-mastery',
  ];

  for (const id of sampleIds) {
    const lesson = CURRICULUM_LESSONS.find((l) => l.id === id);
    assert.ok(lesson, `Missing lesson ${id}`);
    const bridges = getWorldBridgesForLesson(lesson);
    assert.equal(bridges.length, 3);
    assert.ok(bridges.some((b) => b.kind === 'town' && Boolean(b.districtId)));
    assert.ok(bridges.some((b) => b.kind === 'cinema' && Boolean(b.showId)));
    assert.ok(bridges.some((b) => b.kind === 'detective' && Boolean(b.caseId)));
  }
});

test('getLessonBridgeForCinemaShow and getLessonBridgeForDetectiveCase return mapped curriculum lessons', () => {
  const showLesson = getLessonBridgeForCinemaShow('missing-fish-mystery', CURRICULUM_LESSONS);
  assert.equal(showLesson?.id, 'in-on-at');

  const upperShowLesson = getLessonBridgeForCinemaShow('pedestal-of-passive-fame', CURRICULUM_LESSONS);
  assert.equal(upperShowLesson?.id, 'b1-passive-voice-blueprint');

  const detectiveCase = WORD_DETECTIVE_CASES.find((c) => c.id === 'wd-ostensibly');
  assert.ok(detectiveCase);
  const detectiveLesson = getLessonBridgeForDetectiveCase(detectiveCase, CURRICULUM_LESSONS);
  assert.equal(detectiveLesson?.id, 'c1-register-hedging');
});

test('getBridgeTargetFromMemoryAnchor routes cinema, town, and detective anchors back to their scenes', () => {
  const cinemaBridge = getBridgeTargetFromMemoryAnchor({
    originMode: 'cinema',
    originLabel: 'The Missing Fish Mystery · Ep. 1',
    visualTag: 'Missing Fish',
    showId: 'missing-fish-mystery',
    episodeId: 'mfm-ep-1',
  });
  assert.equal(cinemaBridge?.kind, 'cinema');
  assert.equal(cinemaBridge?.showId, 'missing-fish-mystery');
  assert.equal(cinemaBridge?.episodeId, 'mfm-ep-1');

  const townBridge = getBridgeTargetFromMemoryAnchor({
    originMode: 'town',
    originLabel: 'Meowland · Harbor & Market Row',
    visualTag: 'Harbor & Market',
    districtId: 'harbor-market',
  });
  assert.equal(townBridge?.kind, 'town');
  assert.equal(townBridge?.districtId, 'harbor-market');

  const detectiveBridge = getBridgeTargetFromMemoryAnchor({
    originMode: 'detective',
    originLabel: 'Sleuthpawy · ostensibly',
    visualTag: 'C1 Clue',
    caseId: 'wd-ostensibly',
  });
  assert.equal(detectiveBridge?.kind, 'detective');
  assert.equal(detectiveBridge?.caseId, 'wd-ostensibly');
});

test('findDeckWordsInText detects unlocked deck vocabulary inside dialogue subtitles', () => {
  const today = '2026-11-24';
  const progress = seedStarterVocabDeckInProgress(
    createInitialProgress('teens', today),
    ['vc-beside', 'vc-figure-out'],
    today
  );
  const { cards } = extractVocabularyDeck(progress, VOCAB_DECK_CATALOG, today);

  const matches = findDeckWordsInText(
    'Wait beside the bakery counter while we figure out who opened the tin.',
    cards,
    6
  );

  assert.equal(matches.length, 2);
  assert.ok(matches.some((m) => m.card.entry.id === 'vc-beside'));
  assert.ok(matches.some((m) => m.card.entry.id === 'vc-figure-out'));
});
