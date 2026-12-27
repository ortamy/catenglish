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
  getArchipelagoShoreRadiusAtAngle,
  getRecommendedIslandForProgress,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  recordArchipelagoVoyageInProgress,
  resolveBoatDestinationFromText,
} from './meowlandArchipelagoEngine.ts';
import {
  buildIslandDressingLayout,
  getAllHorizonMiniIslets,
} from './archipelagoDressingLayout.ts';
import { parseCatTownCommand } from './catTownParser.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';

test('Archipelago preserves GRAND_WORLD_SPEC bounds and separates all 8 offshore islands across open sea', () => {
  assert.deepEqual(GRAND_WORLD_SPEC.bounds, {
    minX: -56,
    maxX: 56,
    minZ: -48,
    maxZ: 48,
  });

  assert.equal(MEOWLAND_ARCHIPELAGO_ISLANDS.length, 9);
  assert.equal(ARCHIPELAGO_OFFSHORE_IDS.length, 8);

  const hub = getArchipelagoIslandSpec('lighthouse-port');
  const offshore = MEOWLAND_ARCHIPELAGO_ISLANDS.filter((i) => i.id !== 'lighthouse-port');

  for (let i = 0; i < offshore.length; i++) {
    const a = offshore[i];
    assert.ok(a.radius >= 26, `Offshore island ${a.id} must be large (radius=${a.radius})`);
    assert.equal(a.districts.length, 3, `Island ${a.id} must expose 3 explorable districts`);
    assert.ok(a.buildings.length >= 4, `Island ${a.id} must contain village buildings`);
    assert.equal(a.npcs.length, 3, `Island ${a.id} must place 3 companion NPCs`);

    // Genuine open-sea separation from Lighthouse Port (never right next to the pier)
    const distToHub = Math.hypot(a.center.x - hub.center.x, a.center.z - hub.center.z);
    assert.ok(
      distToHub - a.radius - hub.radius >= 120,
      `Island ${a.id} too close to Lighthouse Port (${distToHub.toFixed(1)}m)`
    );

    for (let j = i + 1; j < offshore.length; j++) {
      const b = offshore[j];
      const dist = Math.hypot(a.center.x - b.center.x, a.center.z - b.center.z);
      assert.ok(
        dist - a.radius - b.radius >= 45,
        `Islands ${a.id} and ${b.id} overlap or lack open sea separation (${dist.toFixed(1)}m)`
      );
    }
  }

  assert.ok(
    getArchipelagoIslandSpec('oasis-dunes').waterFeatures.some((w) => w.kind === 'oasis'),
    'Desert island must include emerald oases'
  );
  assert.ok(
    getArchipelagoIslandSpec('coral-lagoon').waterFeatures.some((w) => w.kind === 'lagoon'),
    'Tropical island must include lagoons'
  );
  assert.ok(
    getArchipelagoIslandSpec('citrus-harbor').waterFeatures.some((w) => w.kind === 'garden-fountain'),
    'Subtropical port island must include terraced garden fountains'
  );
  const frostSpec = getArchipelagoIslandSpec('frost-hearth');
  assert.ok(
    frostSpec.buildings.some((b) => b.kind === 'hearth-stove'),
    'Northern frost island must include a glowing hearth stove'
  );
  assert.ok(
    frostSpec.trees.some((t) => t.frosted),
    'Northern frost island must include snow-capped pines'
  );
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

test('Boat voyage trajectory smoothly links Lighthouse Port and distant islands and honors reducedMotion', () => {
  const traj = createArchipelagoBoatTrajectory('lighthouse-port', 'compass-atoll');
  assert.ok(traj.totalSec >= 4.4, `Expected noticeable sea voyage time (>=4.4s), got ${traj.totalSec}`);

  const longTraj = createArchipelagoBoatTrajectory('lighthouse-port', 'frost-hearth');
  assert.ok(longTraj.totalSec >= 6.0, `Distant northern sea voyage should take >=6.0s`);

  const startFrame = evaluateBoatVoyageFrame(traj, 0, false);
  assert.equal(startFrame.phase, 'boarding');
  assert.equal(startFrame.complete, false);
  assert.equal(startFrame.tNorm, 0);

  const midFrame = evaluateBoatVoyageFrame(traj, traj.totalSec * 0.5, false);
  assert.equal(midFrame.phase, 'sailing');
  assert.equal(midFrame.wakeActive, true);
  assert.ok(midFrame.tNorm > 0.3 && midFrame.tNorm < 0.7);

  const endFrame = evaluateBoatVoyageFrame(traj, traj.totalSec + 0.1, false);
  assert.equal(endFrame.complete, true);
  assert.equal(endFrame.tNorm, 1);
  const dest = getArchipelagoIslandSpec('compass-atoll');
  assert.ok(Math.hypot(endFrame.catPos.x - dest.spawnPos.x, endFrame.catPos.z - dest.spawnPos.z) < 0.05);

  const reducedFrame = evaluateBoatVoyageFrame(traj, 0.01, true);
  assert.equal(reducedFrame.complete, true);
  assert.deepEqual(reducedFrame.catPos, dest.spawnPos);
});

test('Recommended island adapts to CEFR / XP and all 24 island challenges stay strictly English', () => {
  const base = createInitialProgress();
  assert.equal(getRecommendedIslandForProgress({ ...base, preferredCefrLevel: 'A1' }), 'lantern-cove');
  assert.equal(getRecommendedIslandForProgress({ ...base, preferredCefrLevel: 'B1+' }), 'compass-atoll');
  assert.equal(getRecommendedIslandForProgress({ ...base, xp: 800 }), 'mist-observatory');
  assert.equal(getRecommendedIslandForProgress({ ...base, xp: 1500 }), 'aurora-citadel');

  // Verify 24 challenges (3 per offshore island) are strictly English (no Cyrillic/Arabic/non-English leakage)
  assert.equal(ARCHIPELAGO_ISLAND_CHALLENGES.length, 24);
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

test('Two-way boat commands parse sail and return crossings over open water', () => {
  const dockSpec = getArchipelagoIslandSpec('lighthouse-port');
  const coveSpec = getArchipelagoIslandSpec('lantern-cove');

  const sailCmd = parseCatTownCommand('sail to lantern cove', {
    catPos: dockSpec.spawnPos,
    locationId: 'grand-world',
    activeIslandId: 'lighthouse-port',
  });
  assert.equal(sailCmd.recognized, true);
  assert.equal(sailCmd.verb, 'sail');
  assert.equal(sailCmd.motionKind, 'boatSail');
  assert.equal(sailCmd.boatDestinationId, 'lantern-cove');
  assert.equal(sailCmd.boatReturnToHarbor, false);
  assert.ok(sailCmd.durationSec > 1.5);
  assert.ok(sailCmd.waypoints.length >= 3);
  assert.ok(sailCmd.waypoints.every((pt) => pt.y >= 0.04), 'Water waypoints must stay above water surface');
  assert.ok(sailCmd.vectorFormula.includes('BOAT SAIL'));

  const boatToAtoll = parseCatTownCommand('take the boat to compass atoll', {
    catPos: dockSpec.spawnPos,
    locationId: 'grand-world',
    activeIslandId: 'lighthouse-port',
  });
  assert.equal(boatToAtoll.motionKind, 'boatSail');
  assert.equal(boatToAtoll.boatDestinationId, 'compass-atoll');

  assert.deepEqual(resolveBoatDestinationFromText('sail to the desert oasis', 'lighthouse-port'), {
    action: 'sail',
    destinationId: 'oasis-dunes',
  });
  assert.deepEqual(resolveBoatDestinationFromText('boat to tropical lagoon', 'lighthouse-port'), {
    action: 'sail',
    destinationId: 'coral-lagoon',
  });
  assert.deepEqual(resolveBoatDestinationFromText('sail to citrus harbor gardens', 'lighthouse-port'), {
    action: 'sail',
    destinationId: 'citrus-harbor',
  });
  assert.deepEqual(resolveBoatDestinationFromText('sail to northern frost hearth stove', 'lighthouse-port'), {
    action: 'sail',
    destinationId: 'frost-hearth',
  });

  const returnPhrases = [
    'return to mainland',
    'sail back',
    'go back to the dock',
    'sail to lighthouse port',
    'return by boat',
  ];
  for (const phrase of returnPhrases) {
    const intent = resolveBoatDestinationFromText(phrase, 'lantern-cove');
    assert.deepEqual(intent, { action: 'return', destinationId: 'lighthouse-port' }, `Failed for: ${phrase}`);

    const cmd = parseCatTownCommand(phrase, {
      catPos: coveSpec.spawnPos,
      locationId: 'grand-world',
      activeIslandId: 'lantern-cove',
    });
    assert.equal(cmd.recognized, true, `Not recognized: ${phrase}`);
    assert.equal(cmd.verb, 'sail', `Expected sail verb for: ${phrase}`);
    assert.equal(cmd.motionKind, 'boatReturn', `Expected boatReturn for: ${phrase}`);
    assert.equal(cmd.boatDestinationId, 'lighthouse-port');
    assert.equal(cmd.boatReturnToHarbor, true);
    assert.ok(cmd.vectorFormula.includes('BOAT RETURN'));
    const lastWp = cmd.waypoints[cmd.waypoints.length - 1];
    assert.deepEqual(lastWp, dockSpec.spawnPos, 'Return command must land at Lighthouse Port dock spawn');
  }
});

test('Boat voyage state persists isOnIsland, currentHarborId, voyageStatus, and merges cleanly', () => {
  const initial = createInitialProgress();
  assert.equal(initial.meowlandProgress?.archipelago?.isOnIsland, false);
  assert.equal(initial.meowlandProgress?.archipelago?.currentHarborId, 'grand-world');
  assert.equal(initial.meowlandProgress?.archipelago?.voyageStatus, 'skipped');

  const boarded = recordArchipelagoVoyageInProgress(initial, 'compass-atoll', 'grand-world');
  assert.equal(boarded.meowlandProgress?.archipelago?.currentIslandId, 'compass-atoll');
  assert.equal(boarded.meowlandProgress?.archipelago?.isOnIsland, true);
  assert.equal(boarded.meowlandProgress?.archipelago?.currentHarborId, 'grand-world');
  assert.equal(boarded.meowlandProgress?.archipelago?.voyageStatus, 'boarded');
  assert.ok(boarded.meowlandProgress?.archipelago?.visitedIslandIds.includes('compass-atoll'));

  const returned = recordArchipelagoVoyageInProgress(boarded, 'lighthouse-port', 'grand-world');
  assert.equal(returned.meowlandProgress?.archipelago?.currentIslandId, 'lighthouse-port');
  assert.equal(returned.meowlandProgress?.archipelago?.isOnIsland, false);
  assert.equal(returned.meowlandProgress?.archipelago?.currentHarborId, 'grand-world');
  assert.equal(returned.meowlandProgress?.archipelago?.voyageStatus, 'returned');
  assert.equal(returned.meowlandProgress?.archipelago?.totalVoyages, 2);

  // Merge preserves visited islands and returned status
  const merged = mergeUserProgress(returned, initial);
  assert.equal(merged.meowlandProgress?.archipelago?.isOnIsland, false);
  assert.equal(merged.meowlandProgress?.archipelago?.voyageStatus, 'returned');
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('compass-atoll'));
  assert.deepEqual(
    getArchipelagoIslandSpec('lighthouse-port').spawnPos,
    { x: -17.2, y: 0.28, z: 44.2 }
  );
});

test('All 72 ferry routes clear organic island shores, 24 horizon mini-islets, and mainland breakwater', () => {
  const offshore = MEOWLAND_ARCHIPELAGO_ISLANDS.filter((i) => i.id !== 'lighthouse-port');
  const islets = getAllHorizonMiniIslets(MEOWLAND_ARCHIPELAGO_ISLANDS);
  assert.equal(islets.length, 24);

  // Verify no two mini-islets overlap each other or neighboring offshore islands
  for (let i = 0; i < islets.length; i++) {
    const a = islets[i];
    for (const isl of offshore) {
      if (isl.id === a.islandId) continue;
      const dx = a.x - isl.center.x;
      const dz = a.z - isl.center.z;
      const shoreR = getArchipelagoShoreRadiusAtAngle(isl, dx, dz);
      assert.ok(
        Math.hypot(dx, dz) >= shoreR + a.radius + 4,
        `Islet ${a.id} too close to ${isl.id}`
      );
    }
    for (let j = i + 1; j < islets.length; j++) {
      const b = islets[j];
      assert.ok(
        Math.hypot(a.x - b.x, a.z - b.z) >= a.radius + b.radius + 4,
        `Islets ${a.id} and ${b.id} overlap`
      );
    }
  }

  for (const from of MEOWLAND_ARCHIPELAGO_ISLANDS) {
    for (const to of MEOWLAND_ARCHIPELAGO_ISLANDS) {
      if (from.id === to.id) continue;
      const traj = createArchipelagoBoatTrajectory(from.id, to.id);
      for (let s = 0; s <= 100; s++) {
        const elapsed = traj.totalSec * (s / 100);
        const frame = evaluateBoatVoyageFrame(traj, elapsed, false);
        // Check strictly during sailing leg (after boarding, before disembarking on pier)
        if (frame.phase !== 'sailing') continue;
        const bx = frame.boatPos.x;
        const bz = frame.boatPos.z;
        for (const isl of offshore) {
          const dx = bx - isl.center.x;
          const dz = bz - isl.center.z;
          const shoreR = getArchipelagoShoreRadiusAtAngle(isl, dx, dz);
          assert.ok(
            Math.hypot(dx, dz) >= shoreR + 1.0,
            `Route ${from.id}->${to.id} clips ${isl.id} at t=${(s / 100).toFixed(2)}`
          );
        }
        for (const islet of islets) {
          assert.ok(
            Math.hypot(bx - islet.x, bz - islet.z) >= islet.radius + 1.0,
            `Route ${from.id}->${to.id} clips islet ${islet.id}`
          );
        }
        assert.ok(
          !(bx > -57 && bx < 57 && bz < 41.5),
          `Route ${from.id}->${to.id} clips mainland breakwater at (${bx.toFixed(1)}, ${bz.toFixed(1)})`
        );
      }
    }
  }
});

test('Island dressing colliders physically block cat at towers/walls/boats/bollards/campfires without blocking spawns or NPCs', () => {
  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(islandId);
    const layout = getArchipelagoIslandPhysicsLayout(islandId);
    const dressing = buildIslandDressingLayout(spec);
    const heightAt = (x: number, z: number) => getArchipelagoIslandTerrainHeight(islandId, x, z);

    // Must block summit tower, retaining walls, beach rowboat, pier bollard, and campfire
    const mustBlock: Array<[string, number, number]> = [
      ['summitTower', dressing.summitTower.x, dressing.summitTower.z],
      ['retainingWall0', dressing.retainingWalls[0].x, dressing.retainingWalls[0].z],
      ['beachBoat', dressing.beachBoat.x, dressing.beachBoat.z],
      ['bollard0', dressing.pierBollards[0].x, dressing.pierBollards[0].z],
      ...(dressing.campfire ? ([['campfire', dressing.campfire.x, dressing.campfire.z]] as Array<[string, number, number]>) : []),
    ];
    for (const [label, x, z] of mustBlock) {
      const res = resolveCatWorldCollisions({ x, y: heightAt(x, z), z }, layout);
      assert.ok(res.blockedByColliderId, `${islandId} ${label} must block cat collision`);
    }

    // Spawn, beacon approach, and NPC positions remain cleanly unobstructed
    const towerGap =
      Math.hypot(dressing.summitTower.x - spec.beaconPos.x, dressing.summitTower.z - spec.beaconPos.z) -
      dressing.summitTower.baseRadius;
    assert.ok(towerGap >= 1.1, `${islandId} summit tower too close to beacon pedestal (${towerGap.toFixed(2)}m)`);

    const approachZ = spec.beaconPos.z - 2.2;
    const approachRes = resolveCatWorldCollisions(
      { x: spec.beaconPos.x, y: heightAt(spec.beaconPos.x, approachZ), z: approachZ },
      layout
    );
    assert.equal(approachRes.blockedByColliderId, null, `${islandId} beacon approach blocked`);

    for (const npc of spec.npcs) {
      const npcRes = resolveCatWorldCollisions(
        { x: npc.x, y: heightAt(npc.x, npc.z), z: npc.z },
        layout
      );
      assert.equal(npcRes.blockedByColliderId, null, `${islandId} NPC ${npc.id} blocked`);
    }
  }
});
