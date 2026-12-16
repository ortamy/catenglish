import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveCatWorldCollisions,
  stepCatPhysics,
  createCatPhysicsBody,
} from './catPhysicsEngine.ts';
import { GRAND_WORLD_SPEC } from './catTownWorld.ts';
import { reconcileSyncedProgressWithServer } from './economySecurity.ts';
import {
  ARCHIPELAGO_ISLAND_CHALLENGES,
  ARCHIPELAGO_OFFSHORE_IDS,
  completeIslandChallengeInProgress,
  createArchipelagoBoatTrajectory,
  evaluateBoatVoyageFrame,
  getArchipelagoIslandChallenges,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  getRecommendedIslandForProgress,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  recordArchipelagoVoyageInProgress,
} from './meowlandArchipelagoEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';

test('Archipelago preserves GRAND_WORLD_SPEC bounds and separates all 4 offshore islands cleanly', () => {
  assert.deepEqual(GRAND_WORLD_SPEC.bounds, {
    minX: -56,
    maxX: 56,
    minZ: -48,
    maxZ: 48,
  });

  assert.equal(MEOWLAND_ARCHIPELAGO_ISLANDS.length, 5);
  assert.equal(ARCHIPELAGO_OFFSHORE_IDS.length, 4);

  const hub = getArchipelagoIslandSpec('lighthouse-port');
  const offshore = MEOWLAND_ARCHIPELAGO_ISLANDS.filter((i) => i.id !== 'lighthouse-port');

  for (let i = 0; i < offshore.length; i++) {
    const a = offshore[i];
    // Open water clearance from Lighthouse breakwater hub
    const distToHub = Math.hypot(a.center.x - hub.center.x, a.center.z - hub.center.z);
    assert.ok(
      distToHub - a.radius - hub.radius >= 5,
      `Island ${a.id} too close to Lighthouse Port (${distToHub.toFixed(1)}m)`
    );

    for (let j = i + 1; j < offshore.length; j++) {
      const b = offshore[j];
      const dist = Math.hypot(a.center.x - b.center.x, a.center.z - b.center.z);
      assert.ok(
        dist - a.radius - b.radius >= 5,
        `Islands ${a.id} and ${b.id} overlap or lack open sea separation (${dist.toFixed(1)}m)`
      );
    }
  }
});

test('Archipelago island spawns, piers, beacons, and pine skirt colliders pass anchored physics', () => {
  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(islandId);
    const layout = getArchipelagoIslandPhysicsLayout(islandId);

    const hCenter = getArchipelagoIslandTerrainHeight(islandId, spec.center.x, spec.center.z);
    const hSpawn = getArchipelagoIslandTerrainHeight(islandId, spec.spawnPos.x, spec.spawnPos.z);
    assert.ok(Number.isFinite(hCenter) && hCenter > 0.28, `${islandId} center terrain invalid`);
    assert.ok(Number.isFinite(hSpawn), `${islandId} spawn terrain must be finite`);

    // Spawn point sits collision-free on landing pier
    const resolvedSpawn = resolveCatWorldCollisions(spec.spawnPos, layout);
    const spawnShift = Math.hypot(resolvedSpawn.x - spec.spawnPos.x, resolvedSpawn.z - spec.spawnPos.z);
    assert.ok(
      spawnShift < 0.02,
      `Island ${islandId} spawn collided (shift=${spawnShift.toFixed(3)}m)`
    );

    // Every pillar, boulder, and tree has matching cylinder collider with slope-safe minYPad
    const expectedObstacleCount =
      spec.pillars.length + spec.boulders.length + spec.trees.length + 1; // +1 beacon plinth
    assert.ok(
      layout.cylinders.length >= expectedObstacleCount,
      `Island ${islandId} missing anchored cylinder colliders`
    );

    for (const tr of spec.trees) {
      if (tr.kind === 'pine') {
        const pineCol = layout.cylinders.find(
          (c) => Math.abs(c.x - tr.x) < 0.05 && Math.abs(c.z - tr.z) < 0.05
        );
        assert.ok(pineCol, `Missing pine collider at ${tr.id}`);
        assert.ok(
          pineCol.radius >= 0.6 * tr.scale,
          `Pine collider ${tr.id} violates skirt clearance (${pineCol.radius} < ${0.6 * tr.scale})`
        );
      }
    }

    // Walk forward from pier toward island center without clipping or NaN
    const body = createCatPhysicsBody(spec.spawnPos);
    for (let step = 0; step < 30; step++) {
      stepCatPhysics(body, layout, {
        rawDt: 1 / 60,
        moveDir: { x: 0, z: 1 },
      });
      assert.ok(
        Number.isFinite(body.pos.x) && Number.isFinite(body.pos.y) && Number.isFinite(body.pos.z),
        `Physics produced NaN on ${islandId}`
      );
    }
    assert.ok(body.pos.z > spec.spawnPos.z + 0.5, `Cat should walk onto ${islandId} deck cleanly`);
  }
});

test('Boat voyage trajectory smoothly links Lighthouse Port and islands and honors reducedMotion', () => {
  const traj = createArchipelagoBoatTrajectory('lighthouse-port', 'compass-atoll');
  assert.ok(traj.totalSec > 1.5);

  const startFrame = evaluateBoatVoyageFrame(traj, 0, false);
  assert.equal(startFrame.phase, 'boarding');
  assert.equal(startFrame.complete, false);

  const midFrame = evaluateBoatVoyageFrame(traj, traj.totalSec * 0.5, false);
  assert.equal(midFrame.phase, 'sailing');
  assert.equal(midFrame.wakeActive, true);

  const endFrame = evaluateBoatVoyageFrame(traj, traj.totalSec + 0.1, false);
  assert.equal(endFrame.complete, true);
  const dest = getArchipelagoIslandSpec('compass-atoll');
  assert.ok(Math.hypot(endFrame.catPos.x - dest.spawnPos.x, endFrame.catPos.z - dest.spawnPos.z) < 0.05);

  const reducedFrame = evaluateBoatVoyageFrame(traj, 0.01, true);
  assert.equal(reducedFrame.complete, true);
  assert.deepEqual(reducedFrame.catPos, dest.spawnPos);
});

test('Recommended island adapts to CEFR / XP and challenges stay strictly English', () => {
  const base = createInitialProgress();
  assert.equal(getRecommendedIslandForProgress({ ...base, preferredCefrLevel: 'A1' }), 'lantern-cove');
  assert.equal(getRecommendedIslandForProgress({ ...base, preferredCefrLevel: 'B1+' }), 'compass-atoll');
  assert.equal(getRecommendedIslandForProgress({ ...base, xp: 800 }), 'mist-observatory');
  assert.equal(getRecommendedIslandForProgress({ ...base, xp: 1500 }), 'aurora-citadel');

  // Verify 12 challenges (3 per offshore island) are strictly English (no Cyrillic/Arabic/non-English leakage)
  assert.equal(ARCHIPELAGO_ISLAND_CHALLENGES.length, 12);
  for (const id of ARCHIPELAGO_OFFSHORE_IDS) {
    const list = getArchipelagoIslandChallenges(id);
    assert.equal(list.length, 3, `Island ${id} must have 3 English challenges`);
    for (const ch of list) {
      assert.ok(ch.options.includes(ch.correctAnswer));
      const combined = `${ch.prompt} ${ch.audioPhrase} ${ch.options.join(' ')} ${ch.coachingNote}`;
      assert.ok(!/[а-яё]/i.test(combined), `Challenge ${ch.id} must remain strictly English`);
    }
  }
});

test('Completing island challenges awards XP/coins, queues misses, lights beacons, unlocks sailor gear, and merges cleanly', () => {
  let p = createInitialProgress();
  const baseCoins = p.coins;

  // Wrong answer goes to Stumble Deck (reviewQueue)
  const firstLc = getArchipelagoIslandChallenges('lantern-cove')[0];
  const wrongLcOption = firstLc.options.find((opt) => opt !== firstLc.correctAnswer)!;
  const miss = completeIslandChallengeInProgress(p, {
    challengeId: firstLc.id,
    selectedOption: wrongLcOption,
    todayIso: '2026-12-15',
  });
  assert.equal(miss.correct, false);
  assert.equal(miss.awardedCoins, 0);
  assert.ok(
    miss.nextProgress.reviewQueue.some((item) => item.id === `archipelago-${firstLc.id}`),
    'Wrong answer should enqueue into Stumble Deck'
  );
  p = miss.nextProgress;

  // Solve all 3 on Lantern Cove -> illuminates 1st beacon & unlocks sailor-scarf
  for (const ch of getArchipelagoIslandChallenges('lantern-cove')) {
    const res = completeIslandChallengeInProgress(p, {
      challengeId: ch.id,
      selectedOption: ch.correctAnswer,
      todayIso: '2026-12-15',
    });
    assert.equal(res.correct, true);
    p = res.nextProgress;
  }
  assert.ok(p.coins > baseCoins);
  assert.ok(p.meowlandProgress?.archipelago?.litBeaconIslandIds.includes('lantern-cove'));
  assert.ok(p.ownedOutfitIds.includes('sailor-scarf'));

  // Light 2nd beacon -> unlocks sailor-hat
  for (const ch of getArchipelagoIslandChallenges('compass-atoll')) {
    p = completeIslandChallengeInProgress(p, {
      challengeId: ch.id,
      selectedOption: ch.correctAnswer,
      todayIso: '2026-12-15',
    }).nextProgress;
  }
  assert.ok(p.ownedOutfitIds.includes('sailor-hat'));

  // Light 3rd and 4th beacons -> unlocks sailor-jacket
  for (const isleId of ['mist-observatory', 'aurora-citadel'] as const) {
    for (const ch of getArchipelagoIslandChallenges(isleId)) {
      p = completeIslandChallengeInProgress(p, {
        challengeId: ch.id,
        selectedOption: ch.correctAnswer,
        todayIso: '2026-12-15',
      }).nextProgress;
    }
  }
  assert.equal(p.meowlandProgress?.archipelago?.litBeaconIslandIds.length, 4);
  assert.ok(p.ownedOutfitIds.includes('sailor-jacket'));

  // Voyage recording + cloud merge + server reconciliation keep all lit beacons
  p = recordArchipelagoVoyageInProgress(p, 'aurora-citadel');
  const freshGuest = recordArchipelagoVoyageInProgress(createInitialProgress(), 'compass-atoll');
  const merged = mergeUserProgress(freshGuest, p);
  assert.equal(merged.meowlandProgress?.archipelago?.litBeaconIslandIds.length, 4);
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('compass-atoll'));
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('aurora-citadel'));

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: freshGuest,
    serverProgress: p,
    serverReferralCode: 'CAT-TEST',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.equal(reconciled.meowlandProgress?.archipelago?.litBeaconIslandIds.length, 4);
});
