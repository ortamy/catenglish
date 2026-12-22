import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  acceptGambitScar,
  cashOutGambitRun,
  computeTurnDurationSec,
  computeVaultFillRatio,
  createInitialGambitRun,
  GAMBIT_CHALLENGE_POOL,
  GAMBIT_TURNS_PER_ROUND,
  GambitQuestionKind,
  getChallengeById,
  getGambitHazardTier,
  inferQuestionKind,
  proceedFromCalmWindow,
  pushLuckFromDecision,
  resolveGambitEscapeAction,
  shuffleGambitOptions,
  submitGambitAnswer,
  tickGambitTimer,
  togglePauseGambitRun,
} from './catGambitEngine';

test('Cat Gambit challenge deck has 48+ balanced templates covering all 5 question kinds and A1-C1 levels', () => {
  const seenIds = new Set<string>();
  const kindCounts: Record<string, number> = {};
  const levelCounts: Record<string, number> = {};
  for (const ch of GAMBIT_CHALLENGE_POOL) {
    assert.equal(seenIds.has(ch.id), false, `Duplicate id: ${ch.id}`);
    seenIds.add(ch.id);
    assert.equal(ch.options.length, 4);
    assert.equal(new Set(ch.options).size, 4, `Duplicate options in ${ch.id}`);
    assert.equal(
      ch.options.includes(ch.correctAnswer),
      true,
      `Missing correctAnswer "${ch.correctAnswer}" in options for ${ch.id}`
    );
    const kind = inferQuestionKind(ch);
    kindCounts[kind] = (kindCounts[kind] ?? 0) + 1;
    levelCounts[ch.level] = (levelCounts[ch.level] ?? 0) + 1;
  }
  assert.ok(GAMBIT_CHALLENGE_POOL.length >= 48, `Expected >= 48 challenges, got ${GAMBIT_CHALLENGE_POOL.length}`);
  for (const kind of [
    'scene-context',
    'verb-vector',
    'collocation-cloze',
    'nuance-trap',
    'sentence-repair',
  ] as GambitQuestionKind[]) {
    assert.ok((kindCounts[kind] ?? 0) >= 6, `Expected >= 6 challenges for kind ${kind}, got ${kindCounts[kind] ?? 0}`);
  }
  for (const level of ['A1', 'A2', 'B1', 'B2'] as const) {
    assert.ok((levelCounts[level] ?? 0) >= 8, `Expected >= 8 challenges for level ${level}, got ${levelCounts[level] ?? 0}`);
  }
  assert.ok((levelCounts.C1 ?? 0) >= 4, `Expected >= 4 challenges for C1, got ${levelCounts.C1 ?? 0}`);
});

test('Seeded option shuffle is deterministic and eliminates always-index-0 bias across the full deck', () => {
  const sample = GAMBIT_CHALLENGE_POOL[0];
  const runA = shuffleGambitOptions(sample, 42, 3);
  const runB = shuffleGambitOptions(sample, 42, 3);
  assert.deepEqual(runA.options, runB.options, 'Same seed + turnSalt must produce identical shuffle');
  assert.equal(runA.options.includes(runA.correctAnswer), true);

  const indexCounts = [0, 0, 0, 0];
  for (let i = 0; i < GAMBIT_CHALLENGE_POOL.length; i++) {
    const ch = GAMBIT_CHALLENGE_POOL[i];
    const shuffled = shuffleGambitOptions(ch, 100 + i, i * 7 + 1);
    const idx = shuffled.options.indexOf(shuffled.correctAnswer);
    assert.ok(idx >= 0 && idx <= 3);
    indexCounts[idx] += 1;
  }
  for (let slot = 0; slot < 4; slot++) {
    assert.ok(
      indexCounts[slot] > 0,
      `Expected correctAnswer to appear in slot ${slot}, got counts ${JSON.stringify(indexCounts)}`
    );
  }
  assert.ok(
    indexCounts[0] < GAMBIT_CHALLENGE_POOL.length * 0.45,
    `Slot 0 appeared too frequently: ${JSON.stringify(indexCounts)}`
  );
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

  // Glass Whisker locks 35% hazard floor and boosts multiplier
  const glassRun = acceptGambitScar(
    { ...run, phase: 'scar-offer', offeredScarChoices: ['glass-whisker', 'silent-scholar'] },
    'glass-whisker'
  );
  assert.ok(glassRun.appliedScars.includes('glass-whisker'));
  assert.ok(glassRun.hazardFloor >= 35);
  assert.ok(glassRun.hazardMeter >= 35);

  // Silent Scholar disables hints permanently
  const silentRun = acceptGambitScar(
    { ...run, phase: 'scar-offer', offeredScarChoices: ['silent-scholar', 'hyper-pounce'] },
    'silent-scholar'
  );
  assert.equal(silentRun.hintsDisabled, true);

  // Hyper Pounce removes normal hazard cooling on correct answers
  const hyperRun = acceptGambitScar(
    { ...run, phase: 'scar-offer', offeredScarChoices: ['hyper-pounce', 'silent-scholar'], hazardMeter: 40 },
    'hyper-pounce'
  );
  const afterHyperHit = submitGambitAnswer(hyperRun, hyperRun.currentChallenge.correctAnswer);
  assert.ok(afterHyperHit.hazardMeter >= hyperRun.hazardMeter);

  // Busting by timing out repeatedly forfeits unbanked pot
  let bustRun = { ...run, hazardMeter: 85, unbankedCoins: 75, unbankedXp: 60 };
  bustRun = tickGambitTimer(bustRun, 15.0);
  assert.equal(bustRun.phase, 'gameover');
  assert.equal(bustRun.endReason, 'busted');
  assert.equal(bustRun.finalBankedCoins, 0);
  assert.equal(bustRun.unbankedCoins, 0);
  assert.equal(bustRun.hazardMeter, 100);
});

test('Hazard tier, vault fill ratio, and Escape cascade resolve accurately', () => {
  assert.equal(getGambitHazardTier(0), 'calm');
  assert.equal(getGambitHazardTier(34), 'calm');
  assert.equal(getGambitHazardTier(35), 'elevated');
  assert.equal(getGambitHazardTier(64), 'elevated');
  assert.equal(getGambitHazardTier(65), 'critical');

  assert.equal(computeVaultFillRatio(0, 1), 0);
  assert.ok(computeVaultFillRatio(32.5, 1) > 0.45 && computeVaultFillRatio(32.5, 1) < 0.55);
  assert.equal(computeVaultFillRatio(999, 2), 1);

  assert.equal(resolveGambitEscapeAction({ lookupOpen: true, phase: 'playing', isSplit: true }), 'noop');
  assert.equal(resolveGambitEscapeAction({ lookupOpen: false, phase: 'playing', isSplit: true }), 'close-split');
  assert.equal(resolveGambitEscapeAction({ lookupOpen: false, phase: 'playing', isSplit: false }), 'resume-or-pause');
  assert.equal(resolveGambitEscapeAction({ lookupOpen: false, phase: 'paused', isSplit: false }), 'exit');
  assert.equal(resolveGambitEscapeAction({ lookupOpen: false, phase: 'title', isSplit: false }), 'exit');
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

test('Meowclawy shell, 3D stage, and App wiring uphold single-WebGL and quiet-motion contracts', () => {
  const shellSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MeowclawyFullscreenShell.tsx'),
    'utf8'
  );
  const stageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/three/CatGambitStage.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');

  // Single persistent CatGambitStage, zero backdrop-blur, zero static curriculum/vocabDeck imports
  assert.equal((shellSrc.match(/<CatGambitStage\b/g) ?? []).length, 1);
  assert.equal(/backdrop-blur/i.test(shellSrc), false);
  assert.equal(/from ['"][^'"]*(curriculum|vocabDeck)['"]/i.test(shellSrc), false);
  assert.match(shellSrc, /meowclawy-split-toggle/);
  assert.match(shellSrc, /active-mode-exit-btn/);
  assert.match(shellSrc, /InteractiveText/);
  assert.match(shellSrc, /QUIET_BOTTOM_SHEET_PRESET/);
  assert.match(shellSrc, /fullscreenchange/);
  assert.match(shellSrc, /try\s*\{\s*initialSeed =/);

  // 3D Stage lifecycle & Slotbound arena elements
  assert.match(stageSrc, /visibilitychange/);
  assert.match(stageSrc, /document\.hidden/);
  assert.match(stageSrc, /fullscreenchange/);
  assert.match(stageSrc, /isContextLost/);
  assert.match(stageSrc, /RoomEnvironment/);
  assert.match(stageSrc, /computeVaultFillRatio/);
  assert.match(stageSrc, /getGambitHazardTier/);
  assert.match(stageSrc, /brazierFlames/);
  assert.match(stageSrc, /contactShadow/);
  assert.match(stageSrc, /carpetDisc/);
  assert.match(stageSrc, /hideControls/);
  assert.match(stageSrc, /arenaGeos/);
  assert.match(stageSrc, /renderer\.dispose\(\)/);

  // App preloads & renders MeowclawyFullscreenShell directly
  assert.match(appSrc, /import\('\.\/components\/MeowclawyFullscreenShell'\)/);
  assert.match(appSrc, /<MeowclawyFullscreenShell/);
});
