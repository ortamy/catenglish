import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChallengeDeckOrder,
  createInitialGambitRun,
  filterGambitChallengesByLevel,
  GAMBIT_CHALLENGE_POOL,
  GAMBIT_LEVEL_FILTERS,
} from './catGambitEngine.ts';
import {
  evaluatePhysicsPuzzleAttempt,
  filterPhysicsPuzzlesByLevel,
  PHYSICS_LEVEL_FILTERS,
  PHYSICS_PUZZLES,
} from './physicsPuzzlesEngine.ts';
import { GAME_MODES, getGameModeProgressSummary } from './gamesCatalog.ts';
import {
  filterMeowthonLessonSummaries,
  getDefaultLessonIdsForPreset,
  MEOWTHON_LEVEL_PRESETS,
} from './meowthonEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { loadProgress, saveProgress } from './storage.ts';
import {
  buildQuickCheckForTurn,
  difficultyToCefrLevel,
  formatTalkDifficultyLabel,
  resolveTalkDifficultyFromSettings,
} from './talkAiService.ts';
import {
  buildSceneForTalkAction,
  generateLocalCatReply,
  TALK_DIFFICULTY_OPTIONS,
} from './talkWithCatEngine.ts';

test('Stage 2: Meowclawy expands to 56 challenges covering A1–C2 and level band filtering', () => {
  assert.equal(GAMBIT_CHALLENGE_POOL.length, 56);
  const c1 = GAMBIT_CHALLENGE_POOL.filter((c) => c.level === 'C1');
  const c2 = GAMBIT_CHALLENGE_POOL.filter((c) => c.level === 'C2');
  assert.equal(c1.length, 8);
  assert.equal(c2.length, 4);

  assert.equal(GAMBIT_LEVEL_FILTERS.length, 4);
  const cBand = filterGambitChallengesByLevel('C1-C2');
  assert.equal(cBand.length, 12);
  assert.ok(cBand.every((c) => c.level === 'C1' || c.level === 'C2'));

  const deck = buildChallengeDeckOrder(1337, 'C1-C2');
  assert.equal(deck.length, 12);

  const run = createInitialGambitRun({ startImmediately: true, seed: 42, levelFilter: 'C1-C2' });
  assert.equal(run.levelFilter, 'C1-C2');
  assert.equal(run.challengeOrder.length, 12);
  const firstChallenge = GAMBIT_CHALLENGE_POOL.find((c) => c.id === run.challengeOrder[0]);
  assert.ok(firstChallenge && (firstChallenge.level === 'C1' || firstChallenge.level === 'C2'));
});

test('Stage 2: Meowphysics expands to 18 puzzles with C2 challenges and CEFR filter bands', () => {
  assert.equal(PHYSICS_PUZZLES.length, 18);
  const c2Puzzles = PHYSICS_PUZZLES.filter((p) => p.level === 'C2');
  assert.equal(c2Puzzles.length, 2);

  assert.equal(PHYSICS_LEVEL_FILTERS.length, 4);
  const cBand = filterPhysicsPuzzlesByLevel('C1-C2');
  assert.equal(cBand.length, 4);
  assert.ok(cBand.every((p) => p.level === 'C1' || p.level === 'C2'));

  const albeitPuzzle = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-concessive-vault-c2');
  assert.ok(albeitPuzzle);
  assert.equal(
    evaluatePhysicsPuzzleAttempt(albeitPuzzle, { selectedPhrase: 'albeit', tunerValue: 1.3 }).passed,
    true
  );
  assert.equal(
    evaluatePhysicsPuzzleAttempt(albeitPuzzle, { selectedPhrase: 'albeit', tunerValue: 1.7 }).physicsPassed,
    false
  );

  const inversionPuzzle = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-inversion-bridge-c2');
  assert.ok(inversionPuzzle);
  assert.equal(
    evaluatePhysicsPuzzleAttempt(inversionPuzzle, {
      selectedPhrase: 'when',
      selectedVectorId: 'vec-inverted-pivot',
    }).passed,
    true
  );
  assert.equal(
    evaluatePhysicsPuzzleAttempt(inversionPuzzle, {
      selectedPhrase: 'than',
      selectedVectorId: 'vec-inverted-pivot',
    }).passed,
    false
  );

  const labMode = GAME_MODES.find((item) => item.id === 'lab');
  assert.ok(labMode);
  const puzzleHighlight = labMode.highlights.find((h) => h.id === 'puzzles');
  assert.equal(puzzleHighlight?.title, '18 Meowphysics');
  assert.equal(
    getGameModeProgressSummary('lab', {
      ...createInitialProgress('adults'),
      solvedPuzzleIds: ['puzzle-concessive-vault-c2'],
    }),
    '1/18 physics puzzles solved'
  );
});

test('Stage 2: Meowthon exposes C1 and C2 presets backed by real curriculum lessons', () => {
  assert.ok(MEOWTHON_LEVEL_PRESETS.includes('C1'));
  assert.ok(MEOWTHON_LEVEL_PRESETS.includes('C2'));

  const c1Lessons = filterMeowthonLessonSummaries({ level: 'C1' });
  const c2Lessons = filterMeowthonLessonSummaries({ level: 'C2' });
  assert.ok(c1Lessons.length >= 1);
  assert.ok(c2Lessons.length >= 1);

  assert.ok(getDefaultLessonIdsForPreset('C1').length >= 1);
  assert.ok(getDefaultLessonIdsForPreset('C2').length >= 1);
});

test('Stage 2: Meowchat supports optional fluent-c1 (B2–C2) without altering adults auto default', () => {
  assert.ok(TALK_DIFFICULTY_OPTIONS.some((o) => o.id === 'fluent-c1'));

  const adultsProg = createInitialProgress('adults');
  assert.equal(resolveTalkDifficultyFromSettings(adultsProg), 'natural-b1');

  const fluentProg = { ...adultsProg, talkDifficultyPreference: 'fluent-c1' as const };
  assert.equal(resolveTalkDifficultyFromSettings(fluentProg), 'fluent-c1');
  assert.equal(difficultyToCefrLevel('fluent-c1'), 'C1');
  assert.equal(formatTalkDifficultyLabel('fluent-c1'), 'Fluent (B2–C2)');

  const c1Check = buildQuickCheckForTurn({
    difficulty: 'fluent-c1',
    focusMode: 'quiz',
    turnIndex: 0,
    userText: 'Give me a check.',
    activeTargets: [],
  });
  assert.ok(c1Check && c1Check.prompt.includes('C1'));

  const reply = generateLocalCatReply({
    userText: 'It was a demanding day, albeit rewarding.',
    difficulty: 'fluent-c1',
    topicId: 'routine',
    persona: 'classic',
    equippedOutfits: [],
    currentScene: buildSceneForTalkAction('lounge-chat').scene,
    completedTaskIds: [],
  });
  assert.ok(reply.reply.length > 10);
  assert.ok(reply.followUpHints.length > 0);

  // Storage preserves fluent-c1 cleanly
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };
  const prevWindow = (globalThis as Record<string, unknown>).window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: { localStorage: mockLocalStorage },
  });
  try {
    saveProgress(fluentProg);
    const loaded = loadProgress();
    assert.equal(loaded.talkDifficultyPreference, 'fluent-c1');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        writable: true,
        value: prevWindow,
      });
    }
  }
});
