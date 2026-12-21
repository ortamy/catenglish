import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildMeowthonLeaderboardRows,
  computeMeowthonReward,
  computeMeowthonTurnScore,
  createInitialMeowthonState,
  createLocalPassAndPlayAdapter,
  filterMeowthonLessonSummaries,
  getNextLessonIdInQueue,
  getPublicMeowthonView,
  proceedFromLeaderboard,
  proceedFromReveal,
  shuffleMeowthonOptions,
  startMeowthonBlock,
  submitMeowthonTurnAnswer,
  tickMeowthonTimer,
  type MeowthonQuestion,
} from './meowthonEngine.ts';

const WORKSPACE_ROOT = process.cwd();

function makeSampleQuestions(): MeowthonQuestion[] {
  return [
    {
      id: 'l1:q1',
      lessonId: 'l1',
      lessonTitle: 'Morning Routine',
      level: 'A1',
      prompt: 'Choose the right verb.',
      spokenSentence: 'She walks to school.',
      displaySentence: 'She ___ to school.',
      options: ['walks', 'walk', 'walking', 'walked'],
      correctAnswer: 'walks',
      explanation: 'Third-person singular uses -s.',
    },
    {
      id: 'l1:q2',
      lessonId: 'l1',
      lessonTitle: 'Morning Routine',
      level: 'A1',
      prompt: 'Choose the preposition.',
      spokenSentence: 'The cat sits on the mat.',
      displaySentence: 'The cat sits ___ the mat.',
      options: ['in', 'on', 'under', 'over'],
      correctAnswer: 'on',
      explanation: 'Use "on" for surfaces.',
    },
  ];
}

test('getPublicMeowthonView strictly hides correctAnswer and other players selectedOption during turn-blind', () => {
  const initial = createInitialMeowthonState({ seed: 7, playerCount: 3, timerSec: 15 });
  const questions = makeSampleQuestions();
  let state = startMeowthonBlock(initial, questions);
  assert.equal(state.phase, 'turn-blind');

  // Player 1 submits an answer privately
  state = submitMeowthonTurnAnswer(state, 'walks');
  assert.equal(state.phase, 'turn-blind');
  assert.equal(state.activePlayerIndex, 1);

  const publicView = getPublicMeowthonView(state);
  const rawJson = JSON.stringify(publicView);
  assert.equal('correctAnswer' in publicView, false);
  assert.equal(rawJson.includes('correctAnswer'), false);
  assert.equal(rawJson.includes('selectedOption'), false);
  assert.equal(publicView.activePlayerId, 'p-2');
  assert.equal(publicView.players[0].answered, true);
  assert.equal(publicView.players[1].answered, false);
  assert.equal(publicView.players[2].answered, false);
});

test('shuffleMeowthonOptions is deterministic and avoids always-index-0 bias', () => {
  const options = ['correct', 'wrong-a', 'wrong-b', 'wrong-c'];
  const first = shuffleMeowthonOptions(options, 42, 5);
  const second = shuffleMeowthonOptions(options, 42, 5);
  assert.deepEqual(first, second);
  assert.equal(first.length, 4);
  assert.equal(new Set(first).size, 4);

  const slotCounts = [0, 0, 0, 0];
  for (let i = 0; i < 120; i++) {
    const shuffled = shuffleMeowthonOptions(options, i + 1, i * 7);
    const idx = shuffled.indexOf('correct');
    assert.ok(idx >= 0 && idx < 4);
    slotCounts[idx]++;
  }
  for (const count of slotCounts) {
    assert.ok(count >= 15, `Expected balanced distribution across slots, got ${slotCounts}`);
  }
});

test('computeMeowthonTurnScore rewards accuracy, speed, and streaks cleanly', () => {
  const wrong = computeMeowthonTurnScore({
    isCorrect: false,
    remainingSec: 12,
    durationSec: 15,
    prevStreak: 4,
  });
  assert.equal(wrong.totalPoints, 0);
  assert.equal(wrong.nextStreak, 0);

  const slowFirst = computeMeowthonTurnScore({
    isCorrect: true,
    remainingSec: 0,
    durationSec: 15,
    prevStreak: 0,
  });
  assert.equal(slowFirst.totalPoints, 100);
  assert.equal(slowFirst.speedBonus, 0);
  assert.equal(slowFirst.streakBonus, 0);
  assert.equal(slowFirst.nextStreak, 1);

  const fastStreak = computeMeowthonTurnScore({
    isCorrect: true,
    remainingSec: 15,
    durationSec: 15,
    prevStreak: 5,
  });
  assert.equal(fastStreak.speedBonus, 50);
  assert.equal(fastStreak.streakBonus, 60);
  assert.equal(fastStreak.totalPoints, 210);
  assert.equal(fastStreak.nextStreak, 6);
});

test('full state machine cycle handles blind turns, timeout, reveal, leaderboard, summary, and rewards', () => {
  const initial = createInitialMeowthonState({ seed: 11, playerCount: 2, timerSec: 10 });
  const questions = makeSampleQuestions();
  let state = startMeowthonBlock(initial, questions);

  // Question 1: Player 1 fast correct, Player 2 wrong
  state = tickMeowthonTimer(state, 2);
  assert.equal(state.turnRemainingSec, 8);
  state = submitMeowthonTurnAnswer(state, 'walks');
  assert.equal(state.phase, 'turn-blind');
  state = submitMeowthonTurnAnswer(state, 'walk');
  assert.equal(state.phase, 'reveal');
  assert.equal(state.lastReveal.length, 2);
  assert.equal(state.lastReveal[0].isCorrect, true);
  assert.equal(state.lastReveal[1].isCorrect, false);

  state = proceedFromReveal(state);
  assert.equal(state.phase, 'leaderboard');
  assert.equal(state.summaryRows[0].id, 'p-1');
  assert.equal(state.summaryRows[0].rank, 1);

  // Question 2: Player 1 fast correct, Player 2 times out
  state = proceedFromLeaderboard(state);
  assert.equal(state.phase, 'turn-blind');
  assert.equal(state.questionIndex, 1);
  state = submitMeowthonTurnAnswer(state, 'on');
  state = tickMeowthonTimer(state, 10);
  assert.equal(state.phase, 'reveal');
  assert.equal(state.lastReveal[1].timedOut, true);
  assert.equal(state.lastReveal[1].isCorrect, false);

  state = proceedFromReveal(state);
  state = proceedFromLeaderboard(state);
  assert.equal(state.phase, 'summary');
  assert.ok(state.reward);
  assert.equal(state.reward.coopBonusCoins, 8);
  assert.equal(state.reward.winnerBonusCoins, 10);
  assert.equal(
    state.reward.totalCoins,
    state.reward.baseCoins + state.reward.coopBonusCoins + state.reward.winnerBonusCoins
  );

  // Leaderboard ordering helper respects score, correct count, then faster speed
  const rows = buildMeowthonLeaderboardRows(state.players);
  assert.equal(rows[0].id, 'p-1');
  assert.equal(rows[0].accuracyPct, 100);
  assert.equal(rows[1].accuracyPct, 0);

  // Reward scales with extra players in the room
  const soloReward = computeMeowthonReward([state.players[0]], 2);
  const quadReward = computeMeowthonReward(
    [state.players[0], state.players[1], state.players[1], state.players[1]],
    2
  );
  assert.equal(soloReward.coopBonusCoins, 0);
  assert.equal(quadReward.coopBonusCoins, 24);
  assert.ok(quadReward.totalCoins > soloReward.totalCoins);
});

test('getNextLessonIdInQueue wraps cleanly and adapter exposes local pass-and-play metadata', () => {
  const summaries = filterMeowthonLessonSummaries({ level: 'A1', limit: 3 });
  assert.ok(summaries.length >= 2);
  const state = createInitialMeowthonState({ seed: 3, levelPreset: 'A1' });
  const step1 = getNextLessonIdInQueue(state);
  assert.equal(step1.nextQueueIndex, 1 % state.selectedLessonIds.length);
  assert.equal(step1.nextLessonId, state.selectedLessonIds[step1.nextQueueIndex]);

  const wrapped = getNextLessonIdInQueue({
    ...state,
    lessonQueueIndex: state.selectedLessonIds.length - 1,
  });
  assert.equal(wrapped.nextQueueIndex, 0);
  assert.equal(wrapped.nextLessonId, state.selectedLessonIds[0]);

  const calls: string[] = [];
  const adapter = createLocalPassAndPlayAdapter(state.roomCode, (playerId, option) => {
    calls.push(`${playerId}:${option}`);
  });
  assert.equal(adapter.kind, 'local-pass-and-play');
  assert.ok(adapter.getShareLabel().includes(state.roomCode));
  adapter.submitAnswer('p-1', 'walks', 11);
  assert.deepEqual(calls, ['p-1:walks']);
});

test('MeowthonFullscreenShell and MeowthonRoomStage satisfy lazy-load, performance, and HUD contracts', () => {
  const shellSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowthonFullscreenShell.tsx'),
    'utf8'
  );
  const stageSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/MeowthonRoomStage.tsx'),
    'utf8'
  );

  // Zero static heavy imports in shell
  assert.equal(
    /from\s+['"](?:\.\.?\/)+data\/(?:curriculum|curriculumRoadmap|vocabDeck)['"]/.test(
      shellSource
    ),
    false
  );
  // Zero backdrop-blur CSS classes over WebGL (ignore inline comments)
  const shellCodeOnly = shellSource
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\/[^\n]*/g, '');
  assert.equal(shellCodeOnly.includes('backdrop-blur'), false);
  // Uses quietMotion, MotionConfig, and exactly one <MeowthonRoomStage /> mount
  assert.ok(shellSource.includes('quietMotion'));
  assert.ok(shellSource.includes('MotionConfig'));
  assert.equal((shellSource.match(/<MeowthonRoomStage\b/g) ?? []).length, 1);
  assert.ok(shellSource.includes('data-testid="meowthon-next-lesson-btn"'));

  const lifecycleSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/webglLifecycle.ts'),
    'utf8'
  );

  // Renderer lifecycle & safety guards
  assert.ok(stageSource.includes('dispose('));
  assert.ok(stageSource.includes('visibilitychange'));
  assert.ok(stageSource.includes('webglcontextlost'));
  assert.ok(stageSource.includes('scheduleWebGLFrame'));
  assert.ok(lifecycleSource.includes('fenceSync'));
  assert.ok(stageSource.includes('reducedMotion'));
  assert.ok(stageSource.includes('StaticSceneFallback'));
});
