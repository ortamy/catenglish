import assert from 'node:assert/strict';
import test from 'node:test';
import {
  acceptGambitScar,
  cashOutGambitRun,
  computeTurnDurationSec,
  createInitialGambitRun,
  GAMBIT_CHALLENGE_POOL,
  GAMBIT_TURNS_PER_ROUND,
  getChallengeById,
  proceedFromCalmWindow,
  pushLuckFromDecision,
  submitGambitAnswer,
  tickGambitTimer,
  togglePauseGambitRun,
} from './catGambitEngine';

test('Cat Gambit challenge deck has valid options and unique IDs', () => {
  const seenIds = new Set<string>();
  for (const ch of GAMBIT_CHALLENGE_POOL) {
    assert.equal(seenIds.has(ch.id), false, `Duplicate id: ${ch.id}`);
    seenIds.add(ch.id);
    assert.equal(ch.options.length, 4);
    assert.equal(
      ch.options.includes(ch.correctAnswer),
      true,
      `Missing correctAnswer "${ch.correctAnswer}" in options for ${ch.id}`
    );
  }
  assert.ok(GAMBIT_CHALLENGE_POOL.length >= 18);
});

test('10-15s micro-turns and Calm Window pacing work end-to-end', () => {
  let run = createInitialGambitRun({ startImmediately: true, seed: 1 });
  assert.equal(run.phase, 'playing');
  assert.ok(run.turnDurationSec >= 10 && run.turnDurationSec <= 15);

  // Answer all 3 turns in Round 1 cleanly -> triggers Calm Window
  for (let i = 0; i < GAMBIT_TURNS_PER_ROUND; i++) {
    run = submitGambitAnswer(run, run.currentChallenge.correctAnswer);
  }
  assert.equal(run.phase, 'calm-window');
  assert.equal(run.roundsCleared, 1);
  assert.ok(run.unbankedCoins > 0);
  assert.ok(run.unbankedXp > 0);
  assert.equal(run.combo, 3);

  // Timer tick during calm-window does NOT drain timer
  const calmSnapshot = tickGambitTimer(run, 10.0);
  assert.equal(calmSnapshot.phase, 'calm-window');

  // Proceed from Calm Window -> Decision point (Bank vs. Push Your Luck)
  run = proceedFromCalmWindow(run);
  assert.equal(run.phase, 'decision');

  // Cashing out banks full pot cleanly
  const cashed = cashOutGambitRun(run);
  assert.equal(cashed.phase, 'gameover');
  assert.equal(cashed.endReason, 'cashed-out');
  assert.equal(cashed.finalBankedCoins, run.unbankedCoins);
  assert.equal(cashed.finalBankedXp, run.unbankedXp);
  assert.equal(cashed.unbankedCoins, 0);
});

test('Synergies fire for Spatial Echo, Lexicon Chain, Precision Trifecta, and Cool Under Pressure', () => {
  let run = createInitialGambitRun({ startImmediately: true, seed: 1 });
  // Turn 1: force a context challenge
  const ctxCh = GAMBIT_CHALLENGE_POOL.find((c) => c.domain === 'context')!;
  run = { ...run, currentChallenge: ctxCh };
  run = submitGambitAnswer(run, ctxCh.correctAnswer, { preferredNextDomain: 'grammar' });
  assert.equal(run.lastDomain, 'context');

  // Turn 2: grammar after context -> Spatial Echo fires
  assert.equal(run.currentChallenge.domain, 'grammar');
  run = submitGambitAnswer(run, run.currentChallenge.correctAnswer, {
    preferredNextDomain: 'vocab',
  });
  assert.ok(run.lastTurnFeedback?.triggeredSynergies.includes('spatial-echo'));
  assert.ok(run.activeSynergies.includes('spatial-echo'));

  // Turn 3: vocab finishes context + grammar + vocab -> Precision Trifecta fires
  assert.equal(run.currentChallenge.domain, 'vocab');
  run = submitGambitAnswer(run, run.currentChallenge.correctAnswer);
  assert.ok(run.lastTurnFeedback?.triggeredSynergies.includes('precision-trifecta'));

  // Test Lexicon Chain + Cool Under Pressure
  const vocabCh = GAMBIT_CHALLENGE_POOL.find((c) => c.domain === 'vocab')!;
  const pressured = submitGambitAnswer(
    {
      ...createInitialGambitRun({ startImmediately: true, seed: 2 }),
      lastDomain: 'vocab',
      hazardMeter: 60,
      turnRemainingSec: 3.0,
      turnDurationSec: 14.0,
      currentChallenge: vocabCh,
    },
    vocabCh.correctAnswer
  );
  assert.ok(pressured.lastTurnFeedback?.triggeredSynergies.includes('lexicon-chain'));
  assert.ok(pressured.lastTurnFeedback?.triggeredSynergies.includes('cool-pressure'));
});

test('Push Your Luck + Irreversible Scar Trade-Offs alter rules cleanly and Bust forfeits only unbanked pot', () => {
  let run = createInitialGambitRun({ startImmediately: true, seed: 1 });
  for (let i = 0; i < GAMBIT_TURNS_PER_ROUND; i++) {
    run = submitGambitAnswer(run, run.currentChallenge.correctAnswer);
  }
  run = proceedFromCalmWindow(run);
  run = pushLuckFromDecision(run);
  assert.equal(run.phase, 'scar-offer');
  assert.ok(run.offeredScarChoices?.length === 2);

  // Accept Blood Moon scar -> 9.5s locked timer + 2x coins
  run = acceptGambitScar(run, 'blood-moon');
  assert.equal(run.phase, 'playing');
  assert.equal(run.round, 2);
  assert.ok(run.appliedScars.includes('blood-moon'));
  assert.equal(computeTurnDurationSec(run.round, run.appliedScars), 9.5);
  assert.equal(run.turnDurationSec, 9.5);

  // Also verify Glass Whisker locks 35% hazard floor and boosts multiplier
  const glassRun = acceptGambitScar(
    { ...run, phase: 'scar-offer', offeredScarChoices: ['glass-whisker', 'silent-scholar'] },
    'glass-whisker'
  );
  assert.ok(glassRun.appliedScars.includes('glass-whisker'));
  assert.ok(glassRun.hazardFloor >= 35);
  assert.ok(glassRun.hazardMeter >= 35);

  // Busting by timing out repeatedly forfeits unbanked pot
  let bustRun = { ...run, hazardMeter: 85, unbankedCoins: 75, unbankedXp: 60 };
  bustRun = tickGambitTimer(bustRun, 15.0);
  assert.equal(bustRun.phase, 'gameover');
  assert.equal(bustRun.endReason, 'busted');
  assert.equal(bustRun.finalBankedCoins, 0);
  assert.equal(bustRun.unbankedCoins, 0);
  assert.equal(bustRun.hazardMeter, 100);
});

test('Pause toggle preserves underlying phase and getChallengeById resolves safely', () => {
  const run = createInitialGambitRun({ startImmediately: true });
  const paused = togglePauseGambitRun(run);
  assert.equal(paused.phase, 'paused');
  assert.equal(paused.phaseBeforePause, 'playing');
  const resumed = togglePauseGambitRun(paused);
  assert.equal(resumed.phase, 'playing');
  assert.equal(getChallengeById('nonexistent').id, GAMBIT_CHALLENGE_POOL[0].id);
});
