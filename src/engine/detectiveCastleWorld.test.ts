import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CASTLE_ROOMS,
  CASTLE_WORD_BLOCKS,
  evaluateCastleRoomSolution,
  findNearbyCollectibleBlock,
  getCastlePhysicsLayout,
  getRoomForZ,
  getUnlockedCastleRoomsFromCaseIds,
} from './detectiveCastleWorld';
import { createCatPhysicsBody, stepCatPhysics } from './catPhysicsEngine';
import { createInitialProgress, solveDetectiveCaseInProgress } from './progressEngine';

test('castle world defines 4 connected rooms and 16 collectible word blocks', () => {
  assert.equal(CASTLE_ROOMS.length, 4);
  assert.equal(CASTLE_WORD_BLOCKS.length, 16);
  for (const room of CASTLE_ROOMS) {
    const blocksInRoom = CASTLE_WORD_BLOCKS.filter((b) => b.roomId === room.id);
    assert.ok(blocksInRoom.length >= 4, `Room ${room.id} should have at least 4 blocks`);
  }
});

test('locked gate blocks the cat physically, and unlocking removes the gate collider', () => {
  const lockedLayout = getCastlePhysicsLayout([]);
  assert.ok(lockedLayout.boxes.some((b) => b.id === 'gate-entrance-hall'));

  // Cat standing just south of Gate 1 (z = 4.8) trying to walk north through z = 4.0
  const body = createCatPhysicsBody({ x: 0, y: 0, z: 4.8 });
  for (let i = 0; i < 40; i += 1) {
    stepCatPhysics(body, lockedLayout, {
      rawDt: 1 / 60,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.4,
      jumpRequested: false,
    });
  }
  assert.ok(body.pos.z >= 4.25, `Cat should be stopped by locked gate at z=4.0, got ${body.pos.z}`);

  // Now unlock Entrance Hall -> gate collider disappears and cat passes smoothly into Room 2
  const unlockedLayout = getCastlePhysicsLayout(['entrance-hall']);
  assert.ok(!unlockedLayout.boxes.some((b) => b.id === 'gate-entrance-hall'));
  for (let i = 0; i < 60; i += 1) {
    stepCatPhysics(body, unlockedLayout, {
      rawDt: 1 / 60,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.4,
      jumpRequested: false,
    });
  }
  assert.ok(body.pos.z < 3.4, `Cat should walk north into Room 2 after unlock, got ${body.pos.z}`);
});

test('Preposition Passage stone arch allows walking straight through center opening', () => {
  const layout = getCastlePhysicsLayout(['entrance-hall', 'affix-gallery']);
  const body = createCatPhysicsBody({ x: 0, y: 0, z: -10.5 });
  for (let i = 0; i < 50; i += 1) {
    stepCatPhysics(body, layout, {
      rawDt: 1 / 60,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.4,
      jumpRequested: false,
    });
  }
  assert.ok(body.pos.z < -12.6, `Cat should pass through arch center at z=-12, got ${body.pos.z}`);
  assert.equal(getRoomForZ(body.pos.z).id, 'preposition-passage');
});

test('evaluateCastleRoomSolution validates order-independent morphemes and gives helpful trap feedback', () => {
  // Reversed click order ("happy" then "un-") still solves Entrance Hall
  const solvedR1 = evaluateCastleRoomSolution('entrance-hall', ['blk-happy', 'blk-un']);
  assert.equal(solvedR1.solved, true);
  assert.equal(solvedR1.assembledWord, 'unhappy');

  // Wrong suffix trap in Room 2 ("help" + "-less") gives specific explanation
  const wrongR2 = evaluateCastleRoomSolution('affix-gallery', ['blk-help', 'blk-less']);
  assert.equal(wrongR2.solved, false);
  assert.equal(wrongR2.assembledWord, 'helpless');
  assert.ok(wrongR2.feedback.includes('WITHOUT help'));

  // Room 3 single preposition & Room 4 mis- + judge
  assert.equal(evaluateCastleRoomSolution('preposition-passage', ['blk-through']).solved, true);
  assert.equal(evaluateCastleRoomSolution('mystery-study', ['blk-mis', 'blk-judge']).solved, true);
});

test('findNearbyCollectibleBlock picks up uncollected blocks within radius', () => {
  const first = CASTLE_WORD_BLOCKS[0];
  const hit = findNearbyCollectibleBlock({ x: first.position.x + 0.4, z: first.position.z - 0.3 }, []);
  assert.equal(hit?.id, first.id);

  const alreadyCollected = findNearbyCollectibleBlock(
    { x: first.position.x, z: first.position.z },
    [first.id]
  );
  assert.equal(alreadyCollected, null);
});

test('solving castle rooms syncs with solveDetectiveCaseInProgress and unlocks rooms', () => {
  let progress = createInitialProgress('adults');
  for (const room of CASTLE_ROOMS.slice(0, 3)) {
    const res = solveDetectiveCaseInProgress(progress, room.caseId, room.xpReward, '2026-12-07');
    progress = res.nextProgress;
    assert.ok(res.awardedXp > 0);
  }
  const unlocked = getUnlockedCastleRoomsFromCaseIds(progress.solvedDetectiveIds);
  assert.deepEqual(unlocked, ['entrance-hall', 'affix-gallery', 'preposition-passage']);
});
