import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OPEN_SEA_BOUNDS,
  OPEN_SEA_WORLD_SEED,
  SEA_BASIN_BOUNDARY,
  SEA_BOTTLE_QUESTS,
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WHIRLPOOLS,
} from '../data/openSeaConfig.ts';
import {
  MEOWLAND_ARCHIPELAGO_ISLANDS,
  getArchipelagoShoreRadiusAtAngle,
} from './meowlandArchipelagoEngine.ts';
import { getAllHorizonMiniIslets } from './archipelagoDressingLayout.ts';
import {
  clampToOpenSeaBasin,
  collectSeaPickupInProgress,
  computeSeaCompassTargets,
  createDefaultOpenSeaState,
  ensureOpenSeaState,
  evaluateMerchantPosition,
  evaluateNearestIslandForLod,
  evaluatePiratePosition,
  evaluateSeaBoundaryState,
  generateOpenSeaPickups,
  generateOuterMountainRingSpecs,
  resolveDerelictSceneInProgress,
  resolveMerchantBargainInProgress,
  resolveMicroIslandRepairInProgress,
  resolvePirateCombatHitInProgress,
  resolveRematchMarkerInProgress,
  resolveWhirlpoolEscapeInProgress,
  stepFreeSailBoat,
} from './openSeaEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { reconcileSyncedProgressWithServer } from './economySecurity.ts';

const CYRILLIC_RE = /[а-яё]/i;

test('openSea: deterministic pickup generation clears all islands and dock approaches', () => {
  const first = generateOpenSeaPickups(OPEN_SEA_WORLD_SEED);
  const second = generateOpenSeaPickups(OPEN_SEA_WORLD_SEED);
  assert.deepEqual(first, second);
  assert.ok(first.length >= 20);

  for (const p of first) {
    assert.ok(p.x >= OPEN_SEA_BOUNDS.minX && p.x <= OPEN_SEA_BOUNDS.maxX);
    assert.ok(p.z >= OPEN_SEA_BOUNDS.minZ && p.z <= OPEN_SEA_BOUNDS.maxZ);
    for (const isl of MEOWLAND_ARCHIPELAGO_ISLANDS) {
      if (isl.id === 'lighthouse-port') continue;
      const dist = Math.hypot(p.x - isl.center.x, p.z - isl.center.z);
      assert.ok(
        dist >= isl.radius + 8,
        `pickup ${p.id} too close to island ${isl.id}: ${dist.toFixed(1)}`
      );
    }
    for (const micro of SEA_MICRO_ISLANDS) {
      const dist = Math.hypot(p.x - micro.pos.x, p.z - micro.pos.z);
      assert.ok(
        dist >= micro.radius + 8,
        `pickup ${p.id} too close to micro-island ${micro.id}`
      );
    }
  }
});

test('openSea: all target English questions, prompts, and options contain zero Cyrillic', () => {
  const allQuestions = [
    ...SEA_MERCHANTS.map((m) => m.bargainQuestion),
    ...SEA_PIRATES.flatMap((p) => p.shieldSlots),
    ...SEA_DERELICTS.flatMap((d) => d.scenes.map((s) => s.question)),
    ...SEA_MICRO_ISLANDS.map((m) => m.question),
    ...SEA_BOTTLE_QUESTS.map((b) => b.question),
  ];
  for (const q of allQuestions) {
    assert.equal(CYRILLIC_RE.test(q.prompt), false, `prompt Cyrillic in ${q.id}`);
    assert.equal(CYRILLIC_RE.test(q.audioPhrase), false, `audio Cyrillic in ${q.id}`);
    assert.equal(CYRILLIC_RE.test(q.coachingNote), false, `note Cyrillic in ${q.id}`);
    assert.ok(q.options.includes(q.correctAnswer), `correctAnswer missing in options for ${q.id}`);
    for (const opt of q.options) {
      assert.equal(CYRILLIC_RE.test(opt), false, `option Cyrillic in ${q.id}`);
    }
  }
  for (const wp of SEA_WHIRLPOOLS) {
    for (const cmd of wp.crewCommands) {
      assert.equal(CYRILLIC_RE.test(cmd.prompt), false, `whirlpool prompt Cyrillic in ${cmd.id}`);
      assert.ok(cmd.options.includes(cmd.correctAnswer));
    }
  }
});

test('openSea: free-sail physics moves boat, clamps bounds, bounces off islands, and pulls in whirlpools', () => {
  const sea = createDefaultOpenSeaState();
  const moved = stepFreeSailBoat(
    { x: -12, z: 70, yaw: 0, speed: 0 },
    { throttle: 1, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.ok(moved.body.z > 70);
  assert.ok(moved.body.speed > 0);

  const clamped = stepFreeSailBoat(
    { x: -900, z: 900, yaw: 0, speed: 0 },
    { throttle: 0, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.ok(clamped.body.x >= OPEN_SEA_BOUNDS.minX);
  assert.ok(clamped.body.z <= OPEN_SEA_BOUNDS.maxZ);

  const island = MEOWLAND_ARCHIPELAGO_ISLANDS.find((i) => i.id === 'lantern-cove')!;
  const bounced = stepFreeSailBoat(
    { x: island.center.x, z: island.center.z, yaw: 0, speed: 10 },
    { throttle: 0, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.ok(
    Math.hypot(bounced.body.x - island.center.x, bounced.body.z - island.center.z) >=
      island.radius + 3
  );

  const wp = SEA_WHIRLPOOLS[0];
  const pulled = stepFreeSailBoat(
    { x: wp.pos.x + 2, z: wp.pos.z + 2, yaw: 0, speed: 0 },
    { throttle: 0, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.equal(pulled.hitWhirlpoolId, wp.id);
});

test('openSea: merchant bargaining grants discount and cargo bonus on success, enqueues SRS rematch on miss', () => {
  const base = createInitialProgress();
  const merchant = SEA_MERCHANTS[0];
  const pos = evaluateMerchantPosition(merchant, 10);

  const win = resolveMerchantBargainInProgress(base, merchant, true, true, pos, '2026-12-25');
  assert.equal(win.discounted, true);
  assert.equal(win.paidCoins, merchant.itemOffered.discountedPrice);
  assert.equal(win.bonusCargo, merchant.itemOffered.cargoBonusOnSuccess);
  assert.ok(ensureOpenSeaState(win.nextProgress).cargoCapacity > ensureOpenSeaState(base).cargoCapacity);

  const miss = resolveMerchantBargainInProgress(base, merchant, false, false, pos, '2026-12-25');
  assert.equal(ensureOpenSeaState(miss.nextProgress).rematchMarkers.length, 1);
  assert.ok((miss.nextProgress.reviewQueue ?? []).some((r) => r.id === `opensea:${merchant.bargainQuestion.id}`));
});

test('openSea: pirate combat damages hull and spawns SRS rematch on miss, clears and awards loot on victory', () => {
  const base = createInitialProgress();
  const pirate = SEA_PIRATES[0];
  const pos = evaluatePiratePosition(pirate, 5);
  const slot = pirate.shieldSlots[0];

  const miss = resolvePirateCombatHitInProgress(base, pirate, slot, false, pos, false, '2026-12-25');
  assert.equal(miss.hullDamage, pirate.hullDamageOnMiss);
  assert.equal(ensureOpenSeaState(miss.nextProgress).hull, 100 - pirate.hullDamageOnMiss);
  assert.equal(ensureOpenSeaState(miss.nextProgress).rematchMarkers.length, 1);

  const hitAndWin = resolvePirateCombatHitInProgress(
    miss.nextProgress,
    pirate,
    slot,
    true,
    pos,
    true,
    '2026-12-25'
  );
  assert.equal(hitAndWin.clearedRematchIds.length, 1);
  assert.equal(ensureOpenSeaState(hitAndWin.nextProgress).rematchMarkers.length, 0);
  assert.ok(ensureOpenSeaState(hitAndWin.nextProgress).clearedEncounterIds.includes(pirate.id));
  assert.ok(hitAndWin.awardedCoins >= pirate.coinReward);

  const compass = computeSeaCompassTargets(
    { x: -12, z: 62 },
    0,
    ensureOpenSeaState(miss.nextProgress),
    [],
    5
  );
  assert.ok(compass.some((t) => t.kind === 'rematch'));
  assert.ok(compass.some((t) => t.kind === 'lesson'));
  assert.ok(compass.some((t) => t.kind === 'merchant'));
});

test('openSea: derelict, micro-island repair, whirlpool, pickup, rematch, merge, and server reconcile', () => {
  const base = createInitialProgress();
  const derelict = SEA_DERELICTS[0];
  const dOut = resolveDerelictSceneInProgress(
    base,
    derelict.id,
    derelict.scenes[1].question,
    true,
    derelict.pos,
    true,
    '2026-12-25'
  );
  assert.ok(ensureOpenSeaState(dOut.nextProgress).clearedEncounterIds.includes(derelict.id));

  const damaged = {
    ...dOut.nextProgress,
    meowlandProgress: {
      ...dOut.nextProgress.meowlandProgress!,
      openSea: {
        ...ensureOpenSeaState(dOut.nextProgress),
        hull: 40,
      },
    },
  };
  const repaired = resolveMicroIslandRepairInProgress(
    damaged,
    SEA_MICRO_ISLANDS[0].id,
    true,
    true,
    '2026-12-25'
  );
  assert.ok(ensureOpenSeaState(repaired.nextProgress).hull > 40);

  const wpEsc = resolveWhirlpoolEscapeInProgress(repaired.nextProgress, false, '2026-12-25');
  assert.equal(wpEsc.hullDamage, 15);

  const flotsam = generateOpenSeaPickups().find((p) => p.kind === 'flotsam')!;
  const picked = collectSeaPickupInProgress(wpEsc.nextProgress, flotsam, { todayIso: '2026-12-25' });
  assert.ok(ensureOpenSeaState(picked.nextProgress).collectedPickupIds.includes(flotsam.id));

  // Verify rematch clear
  const merchant = SEA_MERCHANTS[0];
  const withRm = resolveMerchantBargainInProgress(
    picked.nextProgress,
    merchant,
    false,
    false,
    { x: 0, z: 100 },
    '2026-12-25'
  ).nextProgress;
  const rmId = ensureOpenSeaState(withRm).rematchMarkers[0].id;
  const clearedRm = resolveRematchMarkerInProgress(withRm, rmId, true, '2026-12-25');
  assert.equal(ensureOpenSeaState(clearedRm.nextProgress).rematchMarkers.length, 0);

  // Verify merge & server reconcile preserve openSea
  const merged = mergeUserProgress(withRm, base);
  assert.ok(merged.meowlandProgress?.openSea?.collectedPickupIds.includes(flotsam.id));
  assert.equal(merged.meowlandProgress?.openSea?.rematchMarkers.length, 1);

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: withRm,
    serverProgress: base,
    serverReferralCode: 'CAT123',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.ok(reconciled.meowlandProgress?.openSea?.collectedPickupIds.includes(flotsam.id));
});

test('openSea: free-sail boat deflects cleanly off mini-islets and mainland breakwater; all sea actors stay in deep water', () => {
  const sea = createDefaultOpenSeaState();
  const offshore = MEOWLAND_ARCHIPELAGO_ISLANDS.filter((i) => i.id !== 'lighthouse-port');
  const islets = getAllHorizonMiniIslets(MEOWLAND_ARCHIPELAGO_ISLANDS);

  // Deflect off mainland breakwater
  const wallHit = stepFreeSailBoat(
    { x: 10, z: 40, yaw: Math.PI, speed: 12 },
    { throttle: 1, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.ok(wallHit.body.z >= 44.0, `Boat should stay outside mainland breakwater (z=${wallHit.body.z})`);

  // Deflect off horizon mini-islet with tangential sliding
  const sampleIslet = islets[0];
  const isletHit = stepFreeSailBoat(
    { x: sampleIslet.x, z: sampleIslet.z - 2, yaw: 0, speed: 10 },
    { throttle: 0, steer: 0 },
    0.05,
    { elapsedSec: 0, openSea: sea }
  );
  assert.ok(
    Math.hypot(isletHit.body.x - sampleIslet.x, isletHit.body.z - sampleIslet.z) >= sampleIslet.radius + 3.1,
    `Boat clipped mini-islet ${sampleIslet.id}`
  );

  // Verify every merchant, pirate, micro-island, derelict, whirlpool, and pickup stays clear of all land
  const assertDeepWater = (label: string, x: number, z: number, pad: number) => {
    assert.ok(!(x > -58 - pad && x < 58 + pad && z < 44 + pad), `${label} too close to mainland`);
    for (const isl of offshore) {
      const dx = x - isl.center.x;
      const dz = z - isl.center.z;
      const sr = getArchipelagoShoreRadiusAtAngle(isl, dx, dz);
      assert.ok(Math.hypot(dx, dz) >= sr + pad, `${label} overlaps ${isl.id}`);
    }
    for (const m of islets) {
      assert.ok(Math.hypot(x - m.x, z - m.z) >= m.radius + pad, `${label} overlaps islet ${m.id}`);
    }
  };

  for (const mc of SEA_MERCHANTS) {
    for (let t = 0; t < 120; t += 4) {
      const p = evaluateMerchantPosition(mc, t);
      assertDeepWater(`merchant:${mc.id}@${t}`, p.x, p.z, 4);
    }
  }
  for (const pi of SEA_PIRATES) {
    for (let t = 0; t < 60; t += 4) {
      const p = evaluatePiratePosition(pi, t);
      assertDeepWater(`pirate:${pi.id}@${t}`, p.x, p.z, 4);
    }
  }
  for (const mi of SEA_MICRO_ISLANDS) assertDeepWater(`micro:${mi.id}`, mi.pos.x, mi.pos.z, mi.radius + 3);
  for (const dr of SEA_DERELICTS) assertDeepWater(`derelict:${dr.id}`, dr.pos.x, dr.pos.z, 5);
  for (const wp of SEA_WHIRLPOOLS) assertDeepWater(`whirlpool:${wp.id}`, wp.pos.x, wp.pos.z, wp.outerRadius + 2);
  for (const pk of generateOpenSeaPickups()) assertDeepWater(`pickup:${pk.id}`, pk.x, pk.z, 3);
});

test('openSea: outer mountain ring encloses navigable sea basin with soft warning and hard clamp', () => {
  const safeCenter = evaluateSeaBoundaryState(SEA_BASIN_BOUNDARY.centerX, SEA_BASIN_BOUNDARY.centerZ);
  assert.equal(safeCenter.inSoftWarning, false);
  assert.equal(safeCenter.warningFactor, 0);

  // Near eastern cliff wall inside softWarningWidth
  const nearWall = evaluateSeaBoundaryState(
    SEA_BASIN_BOUNDARY.centerX + SEA_BASIN_BOUNDARY.rx - 12,
    SEA_BASIN_BOUNDARY.centerZ
  );
  assert.equal(nearWall.inSoftWarning, true);
  assert.ok(nearWall.warningFactor > 0 && nearWall.warningFactor < 1);
  assert.ok(nearWall.inwardNormalX < -0.5);

  // Far outside basin gets hard-clamped inside navigable ring
  const clamped = clampToOpenSeaBasin(
    SEA_BASIN_BOUNDARY.centerX + SEA_BASIN_BOUNDARY.rx + 180,
    SEA_BASIN_BOUNDARY.centerZ + 140
  );
  assert.equal(clamped.clamped, true);
  const afterClamp = evaluateSeaBoundaryState(clamped.x, clamped.z);
  assert.ok(afterClamp.distanceToWall >= SEA_BASIN_BOUNDARY.hullClearance - 0.5);

  // Sailing straight east into the outer ring warns and clamps boat cleanly
  const sea = createDefaultOpenSeaState();
  const sailHit = stepFreeSailBoat(
    {
      x: SEA_BASIN_BOUNDARY.centerX + SEA_BASIN_BOUNDARY.rx - 1.0,
      z: SEA_BASIN_BOUNDARY.centerZ,
      yaw: Math.PI * 0.5,
      speed: 14,
    },
    { throttle: 1, steer: 0 },
    0.08,
    { elapsedSec: 12, openSea: sea }
  );
  assert.ok(sailHit.boundaryWarningFactor > 0.5);
  assert.equal(sailHit.clampedBySeaBoundary, true);

  // Deterministic multi-layer outer mountain ring stays outside playable sea perimeter
  const ringA = generateOuterMountainRingSpecs();
  const ringB = generateOuterMountainRingSpecs();
  assert.equal(ringA.length, ringB.length);
  assert.ok(ringA.length >= 250);

  const layers = new Set(ringA.map((n) => n.layer));
  assert.ok(layers.has('coastal-boulder'));
  assert.ok(layers.has('sea-stack'));
  assert.ok(layers.has('cliff-wall'));
  assert.ok(layers.has('alpine-peak'));

  for (const node of ringA) {
    const b = evaluateSeaBoundaryState(node.x, node.z);
    assert.ok(
      b.normDist >= 1.0,
      `Outer ring node (${node.layer}) intruded playable basin at (${node.x}, ${node.z})`
    );
  }
});

test('openSea: evaluateNearestIslandForLod enforces mount/unmount hysteresis to prevent LOD thrashing', () => {
  const lantern = MEOWLAND_ARCHIPELAGO_ISLANDS.find((i) => i.id === 'lantern-cove')!;

  // Far away -> stays at lighthouse-port
  assert.equal(evaluateNearestIslandForLod(0, 80, 'lighthouse-port'), 'lighthouse-port');

  // Inside mount zone north of island (radius + 60m <= radius + 78m) -> mounts lantern-cove
  const mountDist = lantern.radius + 60;
  assert.equal(
    evaluateNearestIslandForLod(lantern.center.x, lantern.center.z - mountDist, 'lighthouse-port'),
    'lantern-cove'
  );

  // Moving back out north to radius + 90m (between mountPad=78 and unmountPad=104) stays mounted!
  const holdDist = lantern.radius + 90;
  assert.equal(
    evaluateNearestIslandForLod(lantern.center.x, lantern.center.z - holdDist, 'lantern-cove'),
    'lantern-cove'
  );

  // Moving beyond unmountPad (> radius + 104m) unmounts cleanly back to lighthouse-port
  const farDist = lantern.radius + 120;
  assert.equal(
    evaluateNearestIslandForLod(lantern.center.x, lantern.center.z - farDist, 'lantern-cove'),
    'lighthouse-port'
  );
});


