import assert from 'node:assert/strict';
import test from 'node:test';
import {
  completeIslandPuzzleInProgress,
  createIslandPuzzleRuntime,
  computeTrapKnockback,
  evaluateIslandTrapState,
  getIslandBounceToys,
  getIslandPuzzleSpec,
  getIslandTrapSpecs,
  ISLAND_PUZZLE_SPECS,
  ISLAND_TRAP_SPECS,
  pushPuzzleCubeStep,
  rotatePuzzleMirrorNode,
  stepPuzzleSequenceNode,
} from './meowlandPuzzlesEngine.ts';
import { ARCHIPELAGO_OFFSHORE_IDS, getArchipelagoIslandSpec } from './meowlandArchipelagoEngine.ts';
import { GRAND_WORLD_SPEC, MAINLAND_BOUNCE_TOYS } from './catTownWorld.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { reconcileSyncedProgressWithServer, resolveAuthoritativeRewardSpec } from './economySecurity.ts';

test('meowlandPuzzles: every offshore island has a unique puzzle and valid trap layout', () => {
  assert.equal(ISLAND_PUZZLE_SPECS.length, 8);
  assert.ok(ISLAND_TRAP_SPECS.length >= 12);

  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const puzzle = getIslandPuzzleSpec(islandId);
    assert.ok(puzzle, `${islandId} missing puzzle spec`);
    const traps = getIslandTrapSpecs(islandId);
    assert.ok(traps.length >= 1, `${islandId} missing periodic traps`);
    const isl = getArchipelagoIslandSpec(islandId);
    assert.ok(Math.hypot(puzzle.centerDx, puzzle.centerDz) < isl.radius * 0.75);
  }
});

test('meowlandPuzzles: mirror-align, sequence-stones, and push-block state machines solve cleanly', () => {
  // 1. mirror-align (mist-observatory)
  const mirrorPuzzle = getIslandPuzzleSpec('mist-observatory')!;
  let mirrorState = createIslandPuzzleRuntime(mirrorPuzzle, []);
  assert.equal(mirrorState.solved, false);
  for (let i = 0; i < mirrorPuzzle.nodes.length; i++) {
    const node = mirrorPuzzle.nodes[i];
    const target = node.targetStep ?? 0;
    while (mirrorState.mirrorSteps[i] !== target) {
      const res = rotatePuzzleMirrorNode(mirrorPuzzle, mirrorState, i);
      assert.equal(res.rotated, true);
      mirrorState = res.nextState;
    }
  }
  assert.equal(mirrorState.solved, true);

  // 2. sequence-stones (lantern-cove): wrong order soft-resets, right order completes
  const seqPuzzle = getIslandPuzzleSpec('lantern-cove')!;
  let seqState = createIslandPuzzleRuntime(seqPuzzle, []);
  const s1 = stepPuzzleSequenceNode(seqPuzzle, seqState, 0);
  assert.equal(s1.litNow, true);
  seqState = s1.nextState;
  const wrongOrder = stepPuzzleSequenceNode(seqPuzzle, seqState, 2);
  assert.equal(wrongOrder.resetOrder, true);
  assert.equal(wrongOrder.nextState.litCount, 0);
  seqState = wrongOrder.nextState;

  for (let i = 0; i < seqPuzzle.nodes.length; i++) {
    const stepRes = stepPuzzleSequenceNode(seqPuzzle, seqState, i);
    assert.equal(stepRes.litNow, true);
    seqState = stepRes.nextState;
  }
  assert.equal(seqState.solved, true);

  // 3. push-block (compass-atoll): pushing toward target socket snaps and solves
  const pushPuzzle = getIslandPuzzleSpec('compass-atoll')!;
  let pushState = createIslandPuzzleRuntime(pushPuzzle, []);
  assert.equal(pushState.solved, false);
  for (let step = 0; step < 90 && !pushState.solved; step++) {
    const res = pushPuzzleCubeStep(
      pushPuzzle,
      pushState,
      pushState.blockDx,
      pushState.blockDz - 0.75,
      0.04
    );
    pushState = res.nextState;
  }
  assert.equal(pushState.solved, true);
  assert.equal(pushState.blockDx, pushPuzzle.pushTargetDx);
  assert.equal(pushState.blockDz, pushPuzzle.pushTargetDz);
});

test('meowlandPuzzles: periodic traps telegraph -> activate, obey reducedMotion, and knock cat away cleanly', () => {
  const vent = ISLAND_TRAP_SPECS.find((t) => t.kind === 'geyser-vent')!;
  const periods = new Set<string>();
  for (let t = 0; t < vent.periodSec; t += 0.15) {
    periods.add(evaluateIslandTrapState(vent, t, false).phase);
  }
  assert.ok(periods.has('idle'));
  assert.ok(periods.has('telegraph'));
  assert.ok(periods.has('active'));

  // reducedMotion stays safely idle
  const rmState = evaluateIslandTrapState(vent, vent.periodSec * 0.78, true);
  assert.equal(rmState.phase, 'idle');

  // Knockback during active window pushes outward and respects 1.4s cooldown
  let activeState = evaluateIslandTrapState(vent, 0, false);
  for (let t = 0; t < vent.periodSec * 2; t += 0.1) {
    const st = evaluateIslandTrapState(vent, t, false);
    if (st.phase === 'active') {
      activeState = st;
      break;
    }
  }
  assert.equal(activeState.phase, 'active');

  const hit = computeTrapKnockback(
    vent,
    activeState,
    { x: activeState.worldX + 0.5, y: activeState.worldY, z: activeState.worldZ },
    5000,
    1000
  );
  assert.equal(hit.hit, true);
  assert.ok(hit.impulseX > 2);

  const cdHit = computeTrapKnockback(
    vent,
    activeState,
    { x: activeState.worldX + 0.5, y: activeState.worldY, z: activeState.worldZ },
    5500,
    5000
  );
  assert.equal(cdHit.hit, false);
});

test('meowlandPuzzles: solvedIslandPuzzleIds award idempotently and survive merge and server reconciliation', () => {
  const base = createInitialProgress();
  const puzzle = ISLAND_PUZZLE_SPECS[0];

  const first = completeIslandPuzzleInProgress(base, puzzle.id, '2026-12-27');
  assert.equal(first.newlySolved, true);
  assert.ok(first.awardedCoins >= puzzle.rewardCoins);
  assert.ok(first.nextProgress.meowlandProgress?.solvedIslandPuzzleIds?.includes(puzzle.id));

  const repeat = completeIslandPuzzleInProgress(first.nextProgress, puzzle.id, '2026-12-27');
  assert.equal(repeat.newlySolved, false);
  assert.equal(repeat.awardedCoins, 0);

  const merged = mergeUserProgress(first.nextProgress, base);
  assert.ok(merged.meowlandProgress?.solvedIslandPuzzleIds?.includes(puzzle.id));

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: first.nextProgress,
    serverProgress: base,
    serverReferralCode: 'CAT123',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.ok(reconciled.meowlandProgress?.solvedIslandPuzzleIds?.includes(puzzle.id));
});

test('meowlandPuzzles: English stone plaques, bounce toys, and server puzzle reward whitelist', () => {
  const cyrillicRe = /[\u0400-\u04FF]/;

  for (const puzzle of ISLAND_PUZZLE_SPECS) {
    assert.ok(puzzle.plaqueTitle.length >= 6, `${puzzle.id} missing plaqueTitle`);
    assert.equal(cyrillicRe.test(puzzle.plaqueTitle), false, `${puzzle.id} plaqueTitle contains Cyrillic`);
    assert.equal(cyrillicRe.test(puzzle.hintText), false, `${puzzle.id} hintText contains Cyrillic`);
    assert.ok(puzzle.nodeCueLabels.length >= 1, `${puzzle.id} missing nodeCueLabels`);
    for (const lbl of puzzle.nodeCueLabels) {
      assert.ok(lbl.trim().length > 0);
      assert.equal(cyrillicRe.test(lbl), false, `${puzzle.id} nodeCueLabel "${lbl}" contains Cyrillic`);
    }

    const authOk = resolveAuthoritativeRewardSpec('island-puzzle-solve', `puzzle:${puzzle.id}`, '2026-12-27');
    assert.equal(authOk.ok, true);
    if (authOk.ok) {
      assert.equal(authOk.normalizedClaimId, `puzzle:${puzzle.id}`);
      assert.equal(authOk.spec.coins, puzzle.rewardCoins);
      assert.equal(authOk.spec.xp, puzzle.rewardXp);
    }
  }

  // Invalid / spoofed puzzle claim IDs are rejected
  assert.equal(resolveAuthoritativeRewardSpec('island-puzzle-solve', 'forged-id', '2026-12-27').ok, false);
  assert.equal(resolveAuthoritativeRewardSpec('island-puzzle-solve', 'puzzle:nonexistent', '2026-12-27').ok, false);

  // Every offshore island has grounded bounce toys inside shore radius
  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const toys = getIslandBounceToys(islandId);
    assert.ok(toys.length >= 1, `${islandId} missing bounce toy`);
    const isl = getArchipelagoIslandSpec(islandId);
    for (const toy of toys) {
      const dist = Math.hypot(toy.x - isl.center.x, toy.z - isl.center.z);
      assert.ok(dist < isl.radius * 0.85, `${toy.id} too close to cliff rim`);
      assert.ok(toy.launchVelY >= 10);
    }
  }

  // Mainland bounce toys sit inside navigable bounds and clear of center plaza spawn
  assert.ok(MAINLAND_BOUNCE_TOYS.length >= 2);
  for (const toy of MAINLAND_BOUNCE_TOYS) {
    assert.ok(toy.x >= GRAND_WORLD_SPEC.bounds.minX + 5 && toy.x <= GRAND_WORLD_SPEC.bounds.maxX - 5);
    assert.ok(toy.z >= GRAND_WORLD_SPEC.bounds.minZ + 5 && toy.z <= GRAND_WORLD_SPEC.bounds.maxZ - 5);
    assert.ok(Math.hypot(toy.x, toy.z) > 10, `${toy.id} should sit outside central plaza`);
  }
});

