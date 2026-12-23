import assert from 'node:assert/strict';
import test from 'node:test';
import {
  absorbMeowboundWord,
  applyMeowboundBlast,
  applyMeowboundNudge,
  chooseMeowboundPromotion,
  computeMeowboundOddsBook,
  createInitialMeowboundRun,
  MEOWBOUND_CORRECT_PER_SPIN,
  MEOWBOUND_FAMILY_WEIGHTS,
  recordLessonCorrectNoHint,
  resolveMeowboundSpin,
  resolveWaveKind,
  submitMeowboundLineAnswer,
  toggleMeowboundWordLock,
} from './meowboundEngine.ts';
import { resolveAuthoritativeRewardSpec } from './economySecurity.ts';

test('seeded Meowbound engine is deterministic and idempotent per requestId', () => {
  const runA = createInitialMeowboundRun({ userId: 'u-1', dateIso: '2026-12-23', runIndex: 0 });
  const runB = createInitialMeowboundRun({ userId: 'u-1', dateIso: '2026-12-23', runIndex: 0 });
  assert.equal(runA.seed, runB.seed);

  const first = resolveMeowboundSpin(runA, 'req-alpha');
  const second = resolveMeowboundSpin(runB, 'req-alpha');
  assert.equal(first.outcome.spinId, second.outcome.spinId);
  assert.deepEqual(
    first.outcome.tiles.map((t) => `${t.cardId}:${t.family}`),
    second.outcome.tiles.map((t) => `${t.cardId}:${t.family}`)
  );

  // Replaying same requestId must return exact same spin without deducting another spin
  const replay = resolveMeowboundSpin(first.nextState, 'req-alpha');
  assert.equal(replay.replayed, true);
  assert.equal(replay.outcome.spinId, first.outcome.spinId);
  assert.equal(replay.nextState.spinsRemaining, first.nextState.spinsRemaining);
});

test('tutorial spins succeed and mandatory pity triggers after 2 misses', () => {
  let state = createInitialMeowboundRun({ userId: 'u-pity', dateIso: '2026-12-23', runIndex: 1 });
  const spin1 = resolveMeowboundSpin(state, 'r-1');
  assert.equal(spin1.outcome.tutorialScripted, true);
  assert.ok(spin1.outcome.matchedLine !== null);

  state = spin1.nextState;
  const spin2 = resolveMeowboundSpin(state, 'r-2');
  assert.equal(spin2.outcome.tutorialScripted, true);
  assert.ok(spin2.outcome.matchedLine !== null);

  // Simulate 2 consecutive misses directly in engine state (never in view)
  state = { ...spin2.nextState, consecutiveMisses: 2, pityGuaranteedNext: true, spinsRemaining: 4 };
  const spin3 = resolveMeowboundSpin(state, 'r-3');
  assert.equal(spin3.outcome.pityTriggered, true);
  assert.ok(spin3.outcome.matchedLine !== null);
  assert.equal(spin3.nextState.consecutiveMisses, 0);
});

test('spin price stays constant (1 spin = 3 hint-free answers) and never charges RUB or USDC', () => {
  let state = createInitialMeowboundRun({ userId: 'u-econ', dateIso: '2026-12-23', runIndex: 0 });
  assert.equal(MEOWBOUND_CORRECT_PER_SPIN, 3);
  const step1 = recordLessonCorrectNoHint(state, 2);
  assert.equal(step1.spinsEarned, 0);
  const step2 = recordLessonCorrectNoHint(step1.nextState, 1);
  assert.equal(step2.spinsEarned, 1);
  const step3 = recordLessonCorrectNoHint(step2.nextState, 6);
  assert.equal(step3.spinsEarned, 2);

  const spec = resolveAuthoritativeRewardSpec('meowbound-spin-earned', 'meowbound-spin:1', '2026-12-23');
  assert.equal(spec.ok, true);
  if (spec.ok) {
    assert.equal(spec.spec.coins, 0);
  }
});

test('single weight table drives Odds Book, and waves 5/10 map to trial/boss', () => {
  const odds = computeMeowboundOddsBook();
  assert.equal(odds.entries.length, MEOWBOUND_FAMILY_WEIGHTS.length);
  const sum = odds.entries.reduce((acc, e) => acc + e.probabilityPercent, 0);
  assert.ok(sum >= 99 && sum <= 101);
  assert.ok(odds.jackpotNineInRowPercent > 0 && odds.jackpotNineInRowPercent < 1);
  assert.equal(resolveWaveKind(5), 'trial');
  assert.equal(resolveWaveKind(10), 'boss');
  assert.equal(resolveWaveKind(3), 'normal');
});

test('nudge, blast, absorb, lock, promotion, and non-destructive miss work deterministically', () => {
  let state = createInitialMeowboundRun({ userId: 'u-ops', dateIso: '2026-12-23', runIndex: 2 });
  const spun = resolveMeowboundSpin(state, 'ops-1');
  state = spun.nextState;

  const nudged = applyMeowboundNudge(state);
  assert.equal(nudged.ok, true);
  assert.equal(applyMeowboundNudge(nudged.nextState).ok, false);

  const blasted = applyMeowboundBlast(nudged.nextState);
  assert.ok(blasted.eliminated.length <= 2);

  const cardId = blasted.nextState.currentSpin!.tiles[0].cardId;
  const locked = toggleMeowboundWordLock(blasted.nextState, cardId);
  assert.equal(absorbMeowboundWord(locked, cardId).absorbed, false);

  const unlocked = toggleMeowboundWordLock(locked, cardId);
  const absorbed = absorbMeowboundWord(unlocked, cardId);
  assert.equal(absorbed.absorbed, true);
  assert.equal(absorbed.masteryLevel, 2);

  const promoted = chooseMeowboundPromotion(absorbed.nextState, cardId, 'idiom');
  assert.equal(promoted.promotionChoices[cardId], 'idiom');

  const missed = submitMeowboundLineAnswer(promoted, '__wrong__', 'text');
  assert.equal(missed.correct, false);
  assert.ok(missed.purrstoneAwarded >= 1);
  assert.ok(missed.nextState.missedWords.length >= 1);
});
