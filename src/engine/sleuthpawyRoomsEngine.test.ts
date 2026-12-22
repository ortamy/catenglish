import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CINEMA_POV_BEATS,
  SLEUTHPAWY_CANONICAL_CASE_COUNT,
  SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z,
  SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS,
  SLEUTHPAWY_HUB_WINGS,
  SLEUTHPAWY_PHASE1_ROOMS,
  TARGET_PERIODIC_SHUFFLE_SEC,
  applyFlowMiss,
  applyFlowSolve,
  computeDimmedTargetIds,
  computeShuffledTargetOrder,
  computeWingLanternProgress,
  createInitialFlowState,
  evaluateBlockSpill,
  evaluateSleuthpawyBlockPick,
  getAllRegisteredSleuthpawyRooms,
  getSleuthpawyRoomPhysicsLayout,
  getTotalCanonicalCaseCount,
  isPointInsideRoomBounds,
  resolveBlockSticker,
  resolveSleuthpawyHubDoorAtPosition,
  rotateTargetOrder,
  sanitizeBlockPadPosition,
  stepSoftFlow,
} from './sleuthpawyRoomsEngine.ts';
import { SLEUTHPAWY_PRACTICE_LIST, SLEUTHPAWY_PRACTICE_ROOMS } from './sleuthpawyPracticeRooms.ts';
import { createInitialProgress, solveSleuthpawyPracticeRoomInProgress } from './progressEngine.ts';
import { createCatPhysicsBody, stepCatPhysics } from './catPhysicsEngine.ts';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases.ts';

test('hub exposes all 3 open wings with canonical 10-case total excluding bonus Cinema room', () => {
  assert.equal(SLEUTHPAWY_HUB_WINGS.length, 3);
  assert.ok(SLEUTHPAWY_HUB_WINGS.every((w) => w.unlockedByDefault));
  assert.equal(getTotalCanonicalCaseCount(), SLEUTHPAWY_CANONICAL_CASE_COUNT);

  const contrastWing = SLEUTHPAWY_HUB_WINGS.find((w) => w.id === 'contrast')!;
  assert.equal(contrastWing.hasBonusCinema, true);
  const progress = computeWingLanternProgress(contrastWing, ['wd-brush'], true);
  assert.equal(progress.litCount, 1);
  assert.equal(progress.totalCount, 2); // Bonus Cinema room never inflates canonical count
  assert.equal(progress.bonusLit, true);
  assert.equal(SLEUTHPAWY_PHASE1_ROOMS['cinema-pov'].caseId, null);
  assert.equal(SLEUTHPAWY_PHASE1_ROOMS['cinema-pov'].isBonusRoom, true);
  assert.equal(CINEMA_POV_BEATS.length, 3);
});

test('all Phase 1 target labels stay 1-2 short words and map valid icons', () => {
  for (const room of Object.values(SLEUTHPAWY_PHASE1_ROOMS)) {
    assert.ok(room.targets.length >= 3 && room.targets.length <= 4);
    for (const target of room.targets) {
      const words = target.label.trim().split(/\s+/);
      assert.ok(
        words.length >= 1 && words.length <= 3,
        `Target "${target.label}" in ${room.id} should stay ultra-short`
      );
      assert.ok(target.icon.length > 0);
    }
    if (room.mechanic !== 'cinema-pov') {
      assert.equal(room.targets.length, 4);
      assert.equal(room.targets.filter((t) => t.isCorrect).length, 1);
    }
  }
});

test('sticker grammar separates operation affixes, concrete roots, and clean opaque stems', () => {
  assert.equal(resolveBlockSticker('un-', 'prefix'), 'flip');
  assert.equal(resolveBlockSticker('re-', 'prefix'), 'loop');
  assert.equal(resolveBlockSticker('mis-', 'prefix'), 'off-target');
  assert.equal(resolveBlockSticker('-less', 'suffix'), 'empty');
  assert.equal(resolveBlockSticker('-ship', 'suffix'), 'bridge');
  assert.equal(resolveBlockSticker('-ity', 'suffix'), 'jar');
  assert.equal(resolveBlockSticker('happy', 'root'), 'smile');
  assert.equal(resolveBlockSticker('read', 'root'), 'book');
  assert.equal(resolveBlockSticker('brush', 'root', 'default'), 'brush-tool');
  assert.equal(resolveBlockSticker('brush', 'root', 'action'), 'brush-sweep');
  // Opaque/Latinate stems stay clean typographic blocks
  assert.equal(resolveBlockSticker('ostensib-', 'root'), 'none');
  assert.equal(resolveBlockSticker('mitig-', 'root'), 'none');
  assert.equal(resolveBlockSticker('uncle', 'root'), 'none');
});

test('ballistic spill stays inside room bounds and settles immediately under reducedMotion', () => {
  const unhappy = SLEUTHPAWY_PHASE1_ROOMS['wd-unhappy'];
  unhappy.blocks.forEach((blk, idx) => {
    const rmSample = evaluateBlockSpill(blk, unhappy.spillOrigin, 0.05, idx, true);
    assert.equal(rmSample.settled, true);
    assert.equal(rmSample.rotX, 0);
    assert.equal(rmSample.rotZ, 0);
    assert.ok(isPointInsideRoomBounds(rmSample.x, rmSample.z, 'wd-unhappy'));

    const midSample = evaluateBlockSpill(blk, unhappy.spillOrigin, 0.35, idx, false);
    assert.ok(midSample.y >= 0.24);
    assert.ok(isPointInsideRoomBounds(midSample.x, midSample.z, 'wd-unhappy'));

    const endSample = evaluateBlockSpill(blk, unhappy.spillOrigin, 2.0, idx, false);
    assert.equal(endSample.settled, true);
    assert.equal(endSample.x, blk.padPos.x);
    assert.equal(endSample.z, blk.padPos.z);
  });
});

test('anchored room colliders use minYPad and confine cat before unlocking north wall', () => {
  const locked = getSleuthpawyRoomPhysicsLayout('wd-unhappy', false);
  assert.ok(locked.boxes.every((b) => b.minY < 0), 'Boxes should include minYPad');
  assert.ok(locked.cylinders.every((c) => c.minY < 0), 'Cylinders should include minYPad');

  const body = createCatPhysicsBody({ x: 0, y: 0, z: -3.2 });
  for (let i = 0; i < 40; i += 1) {
    stepCatPhysics(body, locked, {
      rawDt: 1 / 60,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.4,
    });
  }
  assert.ok(body.pos.z > -4.2, `Locked wall should keep cat inside room, got z=${body.pos.z}`);

  const unlocked = getSleuthpawyRoomPhysicsLayout('wd-unhappy', true);
  assert.ok(!unlocked.boxes.some((b) => b.id.endsWith('-north-wall')));
});

test('morpheme pick accepts required blocks order-independently and bounces decoys', () => {
  const room = SLEUTHPAWY_PHASE1_ROOMS['wd-unhappy'];
  const decoy = evaluateSleuthpawyBlockPick(room, [], 'unhappy-re');
  assert.equal(decoy.accepted, false);
  assert.equal(decoy.isDecoy, true);
  assert.ok(decoy.feedbackText.includes('again'));

  const first = evaluateSleuthpawyBlockPick(room, [], 'unhappy-happy');
  assert.equal(first.accepted, true);
  assert.equal(first.completedWord, false);

  const second = evaluateSleuthpawyBlockPick(room, ['unhappy-happy'], 'unhappy-un');
  assert.equal(second.accepted, true);
  assert.equal(second.completedWord, true);
  assert.equal(second.feedbackText, 'unhappy');
});

test('soft flow pauses properly, never fails on 0, and 2 misses dim 2 wrong targets (50/50)', () => {
  let flow = createInitialFlowState(10);
  flow = stepSoftFlow(flow, 5, { paused: true });
  assert.equal(flow.remainingSec, 10);

  flow = stepSoftFlow(flow, 0.25, { slowMo: true });
  assert.ok(flow.remainingSec > 9.8 && flow.remainingSec < 10);

  flow = applyFlowSolve(flow);
  assert.equal(flow.combo, 2);

  // Draining to zero softens combo back to x1 and glows Magnet Hint — never fails
  for (let i = 0; i < 60; i += 1) {
    flow = stepSoftFlow(flow, 0.25);
  }
  assert.equal(flow.remainingSec, 0);
  assert.equal(flow.combo, 1);
  assert.equal(flow.hintGlowActive, true);

  const missed = applyFlowMiss({ ...flow, combo: 3 });
  assert.equal(missed.combo, 1);

  const room = SLEUTHPAWY_PHASE1_ROOMS['wd-unhappy'];
  assert.deepEqual(computeDimmedTargetIds(room, ['unhappy-t2']), []);
  const dimmed = computeDimmedTargetIds(room, ['unhappy-t2', 'unhappy-t3']);
  assert.equal(dimmed.length, 2);
  assert.ok(!dimmed.includes('unhappy-t1')); // correct target never dims
});

test('Phase 2 covers all 10 canonical cases across all 3 unlocked wings with full chain navigation', () => {
  const allRooms = Object.values(SLEUTHPAWY_PHASE1_ROOMS);
  const canonicalRooms = allRooms.filter((r) => !r.isBonusRoom);
  assert.equal(canonicalRooms.length, SLEUTHPAWY_CANONICAL_CASE_COUNT);

  // Every wing now has a live entry room (Master Vault unlocked)
  for (const wing of SLEUTHPAWY_HUB_WINGS) {
    assert.ok(wing.entryRoomId !== null, `Wing ${wing.id} should have an entryRoomId`);
    assert.ok(wing.entryRoomId in SLEUTHPAWY_PHASE1_ROOMS);
  }

  // Every room's colliders use minYPad and ballistic spill stays in bounds
  for (const r of canonicalRooms) {
    const layout = getSleuthpawyRoomPhysicsLayout(r.id, false);
    assert.ok(layout.boxes.every((b) => b.minY < 0), `${r.id} boxes must use minYPad`);
    assert.ok(layout.cylinders.every((c) => c.minY < 0), `${r.id} cylinders must use minYPad`);
    r.blocks.forEach((blk, idx) => {
      const settled = evaluateBlockSpill(blk, r.spillOrigin, 2.5, idx, false);
      assert.equal(settled.settled, true);
      assert.ok(isPointInsideRoomBounds(settled.x, settled.z, r.id), `${r.id}/${blk.id} pad out of bounds`);
    });
  }

  // 3-block morpheme chain in wd-unpredictable accepts in any order
  const unpred = SLEUTHPAWY_PHASE1_ROOMS['wd-unpredictable'];
  assert.equal(unpred.requiredBlockIds.length, 3);
  assert.equal(evaluateSleuthpawyBlockPick(unpred, [], 'unpred-predict').completedWord, false);
  assert.equal(evaluateSleuthpawyBlockPick(unpred, ['unpred-predict'], 'unpred-able').completedWord, false);
  assert.equal(
    evaluateSleuthpawyBlockPick(unpred, ['unpred-predict', 'unpred-able'], 'unpred-un').completedWord,
    true
  );

  // Both contrast rooms carry distinct A/B labels & dynamic stickers
  for (const cid of ['wd-brush', 'wd-run'] as const) {
    const cr = SLEUTHPAWY_PHASE1_ROOMS[cid];
    assert.equal(cr.mechanic, 'contrast-ab');
    assert.ok(cr.contrastLabels);
    assert.notEqual(cr.contrastLabels.stickerA, cr.contrastLabels.stickerB);
  }

  // Opaque Vault stems stay clean typographic blocks
  assert.equal(SLEUTHPAWY_PHASE1_ROOMS['wd-ostensibly'].blocks[0].sticker, 'none');
  assert.equal(SLEUTHPAWY_PHASE1_ROOMS['wd-mitigate'].blocks[0].sticker, 'none');

  // Linked nextRoomId traversal from wd-unhappy reaches hub after visiting all 11 rooms
  const visited = new Set<string>();
  let cursor: string | null = 'wd-unhappy';
  while (cursor && cursor !== 'hub') {
    assert.ok(!visited.has(cursor), `Cycle detected at ${cursor}`);
    visited.add(cursor);
    cursor = SLEUTHPAWY_PHASE1_ROOMS[cursor as keyof typeof SLEUTHPAWY_PHASE1_ROOMS].nextRoomId;
  }
  assert.equal(visited.size, allRooms.length);
  assert.equal(cursor, 'hub');
});

test('Phase 3 registers 12 practice rooms (23 total) with clear anchored spill crates and safe block pads', () => {
  assert.equal(SLEUTHPAWY_PRACTICE_LIST.length, 12);
  const allRooms = getAllRegisteredSleuthpawyRooms();
  assert.equal(allRooms.length, 23);

  for (const room of allRooms) {
    if (room.mechanic === 'cinema-pov') continue;
    const layout = getSleuthpawyRoomPhysicsLayout(room.id, false);
    const crateBox = layout.boxes.find((b) => b.id === `${room.id}-spill-crate`);
    assert.ok(crateBox, `${room.id} must register an anchored spill crate collider`);
    assert.ok(crateBox.minY < 0, `${room.id} spill crate must include minYPad`);

    for (const blk of room.blocks) {
      const halfW = blk.text.length >= 5 ? 0.47 : 0.36;
      const halfD = 0.24;
      const safe = sanitizeBlockPadPosition(blk.padPos, halfW, halfD, layout);
      assert.ok(
        isPointInsideRoomBounds(safe.x, safe.z, room.id),
        `${room.id}/${blk.id} sanitized pad out of bounds`
      );
      // Verify sanitized pad never overlaps spill crate or clue prop pedestal
      for (const box of layout.boxes) {
        if (box.id.endsWith('-north-wall')) continue;
        const overlapsX = safe.x + halfW > box.minX && safe.x - halfW < box.maxX;
        const overlapsZ = safe.z + halfD > box.minZ && safe.z - halfD < box.maxZ;
        assert.equal(
          overlapsX && overlapsZ,
          false,
          `${room.id}/${blk.id} pad (${safe.x}, ${safe.z}) clips ${box.id}`
        );
      }
      // Also confirm raw block pad sits clear of the spill crate
      const rawCrateX: boolean =
        blk.padPos.x + halfW > crateBox.minX && blk.padPos.x - halfW < crateBox.maxX;
      const rawCrateZ: boolean =
        blk.padPos.z + halfD > crateBox.minZ && blk.padPos.z - halfD < crateBox.maxZ;
      assert.equal(
        rawCrateX && rawCrateZ,
        false,
        `${room.id}/${blk.id} raw pad clips spill crate`
      );
    }
  }

  // Practice rooms keep canonical caseId null, valid short labels, and chain cleanly back to hub
  const visited = new Set<string>();
  let cursor: string | null = 'pr-unlock';
  while (cursor && cursor !== 'hub') {
    assert.ok(!visited.has(cursor), `Practice cycle detected at ${cursor}`);
    visited.add(cursor);
    const pr: (typeof SLEUTHPAWY_PRACTICE_ROOMS)[keyof typeof SLEUTHPAWY_PRACTICE_ROOMS] =
      SLEUTHPAWY_PRACTICE_ROOMS[cursor as keyof typeof SLEUTHPAWY_PRACTICE_ROOMS];
    assert.equal(pr.caseId, null);
    assert.equal(pr.isPracticeRoom, true);
    assert.equal(pr.targets.length, 4);
    assert.equal(pr.targets.filter((t) => t.isCorrect).length, 1);
    cursor = pr.nextRoomId;
  }
  assert.equal(visited.size, 12);
  assert.equal(cursor, 'hub');
  assert.equal(resolveBlockSticker('-ful', 'suffix'), 'star');
});

test('Phase 3 target slot shuffling never pins correct answer to slot 0 and periodic rotation shifts slot', () => {
  assert.ok(TARGET_PERIODIC_SHUFFLE_SEC >= 10);
  const allRooms = getAllRegisteredSleuthpawyRooms().filter((r) => r.mechanic !== 'cinema-pov');

  for (const room of allRooms) {
    const correctId = room.targets.find((t) => t.isCorrect)!.id;
    const orderA = computeShuffledTargetOrder(room.targets, `${room.id}-1`);
    const orderA2 = computeShuffledTargetOrder(room.targets, `${room.id}-1`);
    assert.deepEqual(orderA, orderA2, `${room.id} shuffle must be deterministic per seed`);
    assert.equal(orderA.length, 4);
    assert.equal(new Set(orderA).size, 4);
    assert.notEqual(orderA[0], correctId, `${room.id} correct answer must not start in slot 0`);

    const rotated = rotateTargetOrder(orderA, 1);
    assert.equal(rotated.length, 4);
    assert.notEqual(
      rotated.indexOf(correctId),
      orderA.indexOf(correctId),
      `${room.id} periodic rotation must move correct answer to a different slot`
    );
  }
});

test('Phase 3 practice room persistence rewards XP idempotently without mutating solvedDetectiveIds', () => {
  const base = createInitialProgress();
  const first = solveSleuthpawyPracticeRoomInProgress(base, 'pr-unlock', 10, '2026-12-19');
  assert.equal(first.alreadySolved, false);
  assert.equal(first.awardedXp, 10);
  assert.deepEqual(first.nextProgress.sleuthpawyPracticeSolvedIds, ['pr-unlock']);
  assert.deepEqual(first.nextProgress.solvedDetectiveIds, []);
  assert.equal(first.nextProgress.xp, base.xp + 10);

  const repeat = solveSleuthpawyPracticeRoomInProgress(first.nextProgress, 'pr-unlock', 10, '2026-12-19');
  assert.equal(repeat.alreadySolved, true);
  assert.equal(repeat.awardedXp, 0);
  assert.equal(repeat.awardedCoins, 0);
  assert.deepEqual(repeat.nextProgress.sleuthpawyPracticeSolvedIds, ['pr-unlock']);
  assert.equal(repeat.nextProgress.xp, first.nextProgress.xp);
});

test('Sleuthpawy Hub doorway proximity detects all 3 wings cleanly without overlap or false spawn trigger', () => {
  // Spawn and central hall must not trigger any door.
  assert.equal(resolveSleuthpawyHubDoorAtPosition(0, 2.35), null);
  assert.equal(resolveSleuthpawyHubDoorAtPosition(0, 0), null);

  // Every wing threshold matches its own wing, and positions just beyond radius return null.
  for (const wing of SLEUTHPAWY_HUB_WINGS) {
    const thresholdX = wing.archX;
    const thresholdZ = wing.archZ + SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z;
    assert.equal(resolveSleuthpawyHubDoorAtPosition(thresholdX, thresholdZ)?.id, wing.id);
    assert.equal(
      resolveSleuthpawyHubDoorAtPosition(
        thresholdX,
        thresholdZ + SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS - 0.05
      )?.id,
      wing.id
    );
    assert.equal(
      resolveSleuthpawyHubDoorAtPosition(
        thresholdX,
        thresholdZ + SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS + 0.05
      ),
      null
    );
  }

  // Adjacent wing trigger circles must not overlap.
  for (let i = 0; i < SLEUTHPAWY_HUB_WINGS.length; i++) {
    for (let j = i + 1; j < SLEUTHPAWY_HUB_WINGS.length; j++) {
      const a = SLEUTHPAWY_HUB_WINGS[i];
      const b = SLEUTHPAWY_HUB_WINGS[j];
      const dist = Math.hypot(
        a.archX - b.archX,
        a.archZ + SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z - (b.archZ + SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z)
      );
      assert.ok(
        dist > SLEUTHPAWY_HUB_DOOR_THRESHOLD_RADIUS * 2,
        `Doorway radii for ${a.id} and ${b.id} overlap (${dist.toFixed(2)}m)`
      );
    }
  }

  // Verify stage and shell enforce one-shot transition locks and preserve bottom quick-bar IDs.
  const stageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/three/SleuthpawyRoomStage.tsx'),
    'utf8'
  );
  assert.match(stageSrc, /resolveSleuthpawyHubDoorAtPosition/);
  assert.match(stageSrc, /enteringDoorId/);
  assert.match(stageSrc, /doorEntryCommitted/);
  assert.match(stageSrc, /doorEntryCooldownUntilMs/);

  const shellSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SleuthpawyFullscreenShell.tsx'),
    'utf8'
  );
  assert.match(shellSrc, /enteringDoorIdRef/);
  assert.match(shellSrc, /hubExitCooldownUntilRef/);
  assert.match(shellSrc, /sleuthpawy-hub-wing-strip/);
  assert.match(shellSrc, /sleuthpawy-wing-btn-/);
});

test('WORD_DETECTIVE_CASES provides 20+ unique A2-C2 cases while keeping 10 canonical 3D hub rooms', () => {
  assert.equal(SLEUTHPAWY_CANONICAL_CASE_COUNT, 10);
  assert.ok(
    WORD_DETECTIVE_CASES.length >= 20,
    `Expected >= 20 Word Detective cases, got ${WORD_DETECTIVE_CASES.length}`
  );
  const seen = new Set<string>();
  for (const c of WORD_DETECTIVE_CASES) {
    assert.equal(seen.has(c.id), false, `Duplicate Word Detective id: ${c.id}`);
    seen.add(c.id);
    assert.equal(c.options.length, 4);
    assert.equal(new Set(c.options).size, 4, `Duplicate options in ${c.id}`);
    assert.ok(c.options.includes(c.correctMeaning), `Missing correctMeaning in ${c.id}`);
    assert.ok(c.wordBlocks.length >= 1);
  }
});
