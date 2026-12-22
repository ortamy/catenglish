import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPuzzlePreviewScene,
  evaluatePhysicsPuzzleAttempt,
  PHYSICS_PUZZLES,
} from './physicsPuzzlesEngine';

test('PHYSICS_PUZZLES pack includes all four spatial physics mechanics with valid unique definitions', () => {
  assert.ok(PHYSICS_PUZZLES.length >= 16);
  const ids = new Set(PHYSICS_PUZZLES.map((p) => p.id));
  assert.equal(ids.size, PHYSICS_PUZZLES.length);

  const mechanics = new Set(PHYSICS_PUZZLES.map((p) => p.mechanic));
  assert.ok(mechanics.has('trajectory-tuner'));
  assert.ok(mechanics.has('vector-choice'));
  assert.ok(mechanics.has('boundary-fit'));
  assert.ok(mechanics.has('slowmo-timing'));

  // Every puzzle includes its correctPhrase inside phraseOptions
  for (const puzzle of PHYSICS_PUZZLES) {
    assert.ok(
      puzzle.phraseOptions.includes(puzzle.correctPhrase),
      `${puzzle.id} missing correctPhrase in phraseOptions`
    );
  }
});

test('trajectory-tuner puzzles validate barrier clearance, overshoot, and crouch clearance', () => {
  const boxArc = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-box-rim-arc')!;
  const tooLow = evaluatePhysicsPuzzleAttempt(boxArc, {
    selectedPhrase: 'into',
    tunerValue: 0.5,
  });
  assert.equal(tooLow.physicsPassed, false);
  assert.equal(tooLow.passed, false);
  assert.equal(tooLow.markerStatus, 'miss');

  const overshoot = evaluatePhysicsPuzzleAttempt(boxArc, {
    selectedPhrase: 'into',
    tunerValue: 1.55,
  });
  assert.equal(overshoot.physicsPassed, false);
  assert.equal(overshoot.passed, false);

  const validBoth = evaluatePhysicsPuzzleAttempt(boxArc, {
    selectedPhrase: 'into',
    tunerValue: 1.1,
  });
  assert.equal(validBoth.physicsPassed, true);
  assert.equal(validBoth.phrasePassed, true);
  assert.equal(validBoth.passed, true);
  assert.equal(validBoth.markerStatus, 'hit');

  // Crouch clearance under sofa
  const sofa = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-sofa-clearance')!;
  const tallHit = evaluatePhysicsPuzzleAttempt(sofa, {
    selectedPhrase: 'under',
    tunerValue: 0.75,
  });
  assert.equal(tallHit.physicsPassed, false);
  const tucked = evaluatePhysicsPuzzleAttempt(sofa, {
    selectedPhrase: 'under',
    tunerValue: 0.4,
  });
  assert.equal(tucked.passed, true);
});

test('vector-choice and boundary-fit puzzles resolve live preview scenes and grade attempts', () => {
  const tunnel = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-tunnel-vector')!;
  const previewOver = buildPuzzlePreviewScene(tunnel, {
    selectedPhrase: null,
    selectedVectorId: 'vec-over',
  });
  assert.equal(previewOver.action, 'jumpOver');

  const wrongVec = evaluatePhysicsPuzzleAttempt(tunnel, {
    selectedPhrase: 'through',
    selectedVectorId: 'vec-over',
  });
  assert.equal(wrongVec.physicsPassed, false);
  assert.equal(wrongVec.passed, false);

  const solvedTunnel = evaluatePhysicsPuzzleAttempt(tunnel, {
    selectedPhrase: 'through',
    selectedVectorId: 'vec-through',
  });
  assert.equal(solvedTunnel.passed, true);

  const boxFit = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-box-volume-fit')!;
  const previewFit = buildPuzzlePreviewScene(boxFit, {
    selectedPhrase: null,
    selectedBoundaryId: 'wide-box',
  });
  assert.equal(previewFit.action, 'fitComfortably');
  assert.equal(previewFit.boxSize, 'adequate');
});

test('slowmo-timing puzzle checks threshold lock window and completes with matching preposition', () => {
  const timing = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-slowmo-rim-timing')!;
  const early = evaluatePhysicsPuzzleAttempt(timing, {
    selectedPhrase: 'over',
    capturedTimingPercent: 18,
  });
  assert.equal(early.physicsPassed, false);

  const late = evaluatePhysicsPuzzleAttempt(timing, {
    selectedPhrase: 'over',
    capturedTimingPercent: 85,
  });
  assert.equal(late.physicsPassed, false);

  const onRim = evaluatePhysicsPuzzleAttempt(timing, {
    selectedPhrase: 'over',
    capturedTimingPercent: 50,
  });
  assert.equal(onRim.passed, true);
  assert.equal(onRim.markerStatus, 'hit');
});

import {
  createInitialProgress,
  solvePhysicsPuzzleInProgress,
} from './progressEngine';

test('solvePhysicsPuzzleInProgress awards XP once per puzzle and persists solvedPuzzleIds', () => {
  const initial = createInitialProgress('teens', '2026-11-27');
  assert.deepEqual(initial.solvedPuzzleIds, []);

  const first = solvePhysicsPuzzleInProgress(initial, 'puzzle-box-rim-arc', 20, '2026-11-27');
  assert.equal(first.alreadySolved, false);
  assert.equal(first.awardedXp, 20);
  assert.equal(first.nextProgress.xp, 20);
  assert.equal(first.nextProgress.todayXp, 20);
  assert.deepEqual(first.nextProgress.solvedPuzzleIds, ['puzzle-box-rim-arc']);
  assert.equal(first.nextProgress.categoryXp.prepositions, 20);

  const replay = solvePhysicsPuzzleInProgress(
    first.nextProgress,
    'puzzle-box-rim-arc',
    20,
    '2026-11-27'
  );
  assert.equal(replay.alreadySolved, true);
  assert.equal(replay.awardedXp, 0);
  assert.equal(replay.nextProgress.xp, 20);
  assert.deepEqual(replay.nextProgress.solvedPuzzleIds, ['puzzle-box-rim-arc']);
});

test('Wave 3 physics puzzles validate slow-mo fence apex and stair climb reach', () => {
  const fenceApex = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-fence-peak-timing')!;
  assert.ok(fenceApex);
  assert.equal(
    evaluatePhysicsPuzzleAttempt(fenceApex, { selectedPhrase: 'over', capturedTimingPercent: 52 }).passed,
    true
  );
  assert.equal(
    evaluatePhysicsPuzzleAttempt(fenceApex, { selectedPhrase: 'over', capturedTimingPercent: 20 }).physicsPassed,
    false
  );

  const stairsClimb = PHYSICS_PUZZLES.find((p) => p.id === 'puzzle-stair-climb-arc')!;
  assert.ok(stairsClimb);
  assert.equal(
    evaluatePhysicsPuzzleAttempt(stairsClimb, { selectedPhrase: 'up', tunerValue: 0.9 }).passed,
    true
  );
  assert.equal(
    evaluatePhysicsPuzzleAttempt(stairsClimb, { selectedPhrase: 'up', tunerValue: 0.45 }).physicsPassed,
    false
  );
});

