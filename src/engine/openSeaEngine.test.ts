import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OPEN_SEA_BOUNDS,
  OPEN_SEA_WORLD_SEED,
  SEA_BOTTLE_QUESTS,
  SEA_DERELICTS,
  SEA_MERCHANTS,
  SEA_MICRO_ISLANDS,
  SEA_PIRATES,
  SEA_WHIRLPOOLS,
} from '../data/openSeaConfig.ts';
import { MEOWLAND_ARCHIPELAGO_ISLANDS } from './meowlandArchipelagoEngine.ts';
import {
  collectSeaPickupInProgress,
  computeSeaCompassTargets,
  createDefaultOpenSeaState,
  ensureOpenSeaState,
  evaluateMerchantPosition,
  evaluatePiratePosition,
  generateOpenSeaPickups,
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
