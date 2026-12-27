import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import {
  getQualityProfile,
  detectDefaultQualityTier,
  stepAdaptiveQualityTier,
  resolveScaledCount,
  MEOWLAND_QUALITY_PROFILES,
} from './meowlandQualityEngine.ts';
import {
  LOST_COMPASS_CLAIM_ID,
  LOST_COMPASS_FOLLOW_TRAIL_OFFSETS,
  LOST_COMPASS_REWARD_COINS,
  LOST_COMPASS_REWARD_XP,
  LOST_COMPASS_STEPS,
  COMPASS_ATOLL_SETPIECE,
  createInitialLostCompassState,
  sanitizeLostCompassState,
  getNextLostCompassStep,
  advanceLostCompassStep,
  startLostCompassFollow,
  stepLostCompassFollowStone,
  triggerLostCompassPushPlate,
  triggerLostCompassChestOpen,
  finishLostCompassRewardReveal,
  isPointNearLostCompassTrail,
  mergeLostCompassStates,
  buildCompassAtollSetpieceColliders,
  computeCompassAtollBridgeDeckY,
} from './lostCompassQuestEngine.ts';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
} from './meowlandArchipelagoEngine.ts';
import { resolveAuthoritativeRewardSpec } from './economySecurity.ts';
import {
  createMossyStonePbrSet,
  createTerrainDetailTexture,
  createWaterfallTexture,
  createTimberTexture,
  createCompassDialTexture,
  buildStylizedPalmGroup,
  buildStylizedPineGroup,
  buildJungleFloraCluster,
  buildRopeBridgeGroup,
  buildThatchedHutGroup,
  buildAdventureChestGroup,
} from '../three/meowlandArtCore.ts';
import { buildCompassAtollWorldDressing } from '../three/compassAtollWorldDressing.ts';
import { buildArchipelagoIslandDressing } from '../three/archipelagoIslandDressing.ts';
import { buildCompassAtollLostCompassSetpiece } from '../three/compassAtollSetpiece.ts';

test('meowlandQualityEngine profiles and scaling invariants', () => {
  assert.deepEqual(Object.keys(MEOWLAND_QUALITY_PROFILES), ['low', 'balanced', 'high']);

  const low = getQualityProfile('low');
  const balanced = getQualityProfile('balanced');
  const high = getQualityProfile('high');

  assert.equal(low.shadowsEnabled, false);
  assert.equal(balanced.shadowsEnabled, true);
  assert.equal(high.shadowsEnabled, true);
  assert.ok(low.maxDpr <= balanced.maxDpr && balanced.maxDpr <= high.maxDpr);
  assert.ok(low.shadowMapSize <= balanced.shadowMapSize && balanced.shadowMapSize <= high.shadowMapSize);
  assert.ok(low.foliageDensity < balanced.foliageDensity && balanced.foliageDensity < high.foliageDensity);

  // Device detection
  assert.equal(detectDefaultQualityTier({ isSoftwareGl: true, hardwareConcurrency: 16, deviceMemoryGb: 32 }), 'low');
  assert.equal(detectDefaultQualityTier({ hardwareConcurrency: 2, deviceMemoryGb: 8 }), 'low');
  assert.equal(detectDefaultQualityTier({ hardwareConcurrency: 8, deviceMemoryGb: 2 }), 'low');
  assert.equal(detectDefaultQualityTier({ hardwareConcurrency: 4, deviceMemoryGb: 8 }), 'balanced');
  assert.equal(detectDefaultQualityTier({ hardwareConcurrency: 8, deviceMemoryGb: 8, isNarrowViewport: true }), 'balanced');
  assert.equal(detectDefaultQualityTier({ hardwareConcurrency: 8, deviceMemoryGb: 16, isNarrowViewport: false }), 'high');

  // Adaptive stepping
  assert.equal(stepAdaptiveQualityTier('high', 20), 'balanced');
  assert.equal(stepAdaptiveQualityTier('balanced', 20), 'low');
  assert.equal(stepAdaptiveQualityTier('low', 18), 'low');
  assert.equal(stepAdaptiveQualityTier('low', 59), 'balanced');
  assert.equal(stepAdaptiveQualityTier('balanced', 59), 'high');
  assert.equal(stepAdaptiveQualityTier('balanced', 40), 'balanced');
  assert.equal(stepAdaptiveQualityTier('balanced', Number.NaN), 'balanced');

  // Count scaling
  assert.equal(resolveScaledCount(0, 'low'), 0);
  assert.equal(resolveScaledCount(20, 'high'), 20);
  assert.ok(resolveScaledCount(20, 'low') < resolveScaledCount(20, 'high'));
  assert.equal(resolveScaledCount(2, 'low', 1), 1);
});

test('lostCompassQuestEngine enforces FOLLOW -> PUSH -> OPEN sequence and idempotent merge', () => {
  const initial = createInitialLostCompassState();
  assert.equal(initial.started, false);
  assert.deepEqual(initial.completedSteps, []);
  assert.equal(getNextLostCompassStep(initial)?.id, 'follow');

  const [followStep, pushStep, openStep] = LOST_COMPASS_STEPS;
  assert.equal(followStep.verb, 'FOLLOW');
  assert.equal(pushStep.verb, 'PUSH');
  assert.equal(openStep.verb, 'OPEN');

  // Out-of-order attempt is blocked
  const skipPush = advanceLostCompassStep(initial, 'push', pushStep.comprehension.correctAnswer);
  assert.equal(skipPush.ok, false);
  assert.match(skipPush.tip, /FOLLOW/);

  // Wrong answer rejected without completing step
  const wrongFollow = advanceLostCompassStep(initial, 'follow', followStep.comprehension.options[1]);
  assert.equal(wrongFollow.ok, false);
  assert.equal(wrongFollow.nextState.started, true);
  assert.deepEqual(wrongFollow.nextState.completedSteps, []);

  // Correct sequential completion
  const step1 = advanceLostCompassStep(initial, 'follow', followStep.comprehension.correctAnswer, '2026-01-01T00:00:00.000Z');
  assert.equal(step1.ok, true);
  assert.equal(step1.allDone, false);
  assert.equal(getNextLostCompassStep(step1.nextState)?.id, 'push');

  const step2 = advanceLostCompassStep(step1.nextState, 'push', pushStep.comprehension.correctAnswer, '2026-01-01T00:01:00.000Z');
  assert.equal(step2.ok, true);
  assert.equal(step2.allDone, false);
  assert.equal(getNextLostCompassStep(step2.nextState)?.id, 'open');

  const step3 = advanceLostCompassStep(step2.nextState, 'open', openStep.comprehension.correctAnswer, '2026-01-01T00:02:00.000Z');
  assert.equal(step3.ok, true);
  assert.equal(step3.allDone, true);
  assert.equal(step3.nextState.comprehensionPassed, true);
  assert.equal(getNextLostCompassStep(step3.nextState), null);

  // Sanitization drops unknown values and deduplicates
  const sanitized = sanitizeLostCompassState({
    completedSteps: ['follow', 'invalid-step', 'follow'],
    comprehensionPassed: false,
    rewardClaimed: false,
  });
  assert.equal(sanitized.started, true);
  assert.deepEqual(sanitized.completedSteps, ['follow']);

  // Merge is union-idempotent
  const merged = mergeLostCompassStates(step1.nextState, {
    ...step3.nextState,
    rewardClaimed: true,
  });
  assert.deepEqual(merged.completedSteps, ['follow', 'push', 'open']);
  assert.equal(merged.comprehensionPassed, true);
  assert.equal(merged.rewardClaimed, true);
});

test('buildCompassAtollSetpieceColliders matches closed/open gate parity and attaches to island layout', () => {
  const spec = getArchipelagoIslandSpec('compass-atoll');
  assert.equal(spec.id, COMPASS_ATOLL_SETPIECE.islandId);

  const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z);
  const closed = buildCompassAtollSetpieceColliders(spec.center, terrainFn, { gateOpen: false });
  const open = buildCompassAtollSetpieceColliders(spec.center, terrainFn, { gateOpen: true });

  assert.ok(closed.boxes.some((b) => b.id === 'lc-temple-gate-door'));
  assert.ok(!open.boxes.some((b) => b.id === 'lc-temple-gate-door'));

  const bridge = closed.boxes.find((b) => b.id === 'lc-waterfall-bridge');
  assert.ok(bridge, 'Expected walkable waterfall bridge collider');
  const { deckY, streamY } = computeCompassAtollBridgeDeckY(spec.center, terrainFn);
  assert.ok(Math.abs((bridge.topSurfaceY ?? 0) - deckY) < 1e-6);
  assert.ok(deckY > streamY + 0.8, 'Bridge deck must span cleanly above the carved gorge stream');

  // Verify 2.5x+ radius expansion and 3 distinct vertical tiers on Compass Atoll
  assert.ok(spec.radius >= 65, `Expected expanded Compass Atoll radius >= 65, got ${spec.radius}`);
  const tier1Y = terrainFn(spec.center.x, spec.center.z - 52);
  const tier2Y = terrainFn(spec.center.x, spec.center.z - 20);
  const tier3Y = terrainFn(spec.beaconPos.x, spec.beaconPos.z);
  assert.ok(tier1Y < 1.5 && tier2Y > 3.2 && tier3Y > 11.0, `Expected 3-tier verticality: ${tier1Y}, ${tier2Y}, ${tier3Y}`);
  assert.ok(tier1Y < tier2Y && tier2Y < tier3Y);

  assert.ok(closed.cylinders.some((c) => c.id === 'lc-compass-pedestal'));
  assert.ok(closed.cylinders.some((c) => c.id === 'lc-waterfall-cliff'));

  // Island physics layout includes setpiece colliders
  const layout = getArchipelagoIslandPhysicsLayout('compass-atoll');
  assert.ok(layout.boxes.some((b) => b.id === 'lc-temple-gate-door'));
  assert.ok(layout.boxes.some((b) => b.id === 'lc-treasure-chest'));
  assert.ok(layout.cylinders.some((c) => c.id === 'lc-compass-pedestal'));
});

test('economySecurity resolves authoritative lost-compass-quest reward and rejects invalid claim IDs', () => {
  const okRes = resolveAuthoritativeRewardSpec('lost-compass-quest', LOST_COMPASS_CLAIM_ID, '2026-01-01');
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.normalizedClaimId, LOST_COMPASS_CLAIM_ID);
    assert.equal(okRes.spec.coins, LOST_COMPASS_REWARD_COINS);
    assert.equal(okRes.spec.xp, LOST_COMPASS_REWARD_XP);
    assert.equal(okRes.spec.category, 'prepositions');
  }

  const badRes = resolveAuthoritativeRewardSpec('lost-compass-quest', 'forged-claim-id', '2026-01-01');
  assert.equal(badRes.ok, false);
});

test('meowlandArtCore texture & composite 3D builders are SSR-safe and track disposables', () => {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const tracker = {
    geos,
    mats,
    texs,
    trackGeo<T extends THREE.BufferGeometry>(g: T): T {
      geos.push(g);
      return g;
    },
    trackMat<T extends THREE.Material>(m: T): T {
      mats.push(m);
      return m;
    },
    trackTex<T extends THREE.Texture>(t: T): T {
      texs.push(t);
      return t;
    },
  };

  // Textures must construct safely without document in Node
  const pbr = createMossyStonePbrSet({ mossAmount: 0.4 });
  const terrainTex = createTerrainDetailTexture({ kind: 'lush' });
  const waterfallTex = createWaterfallTexture(1);
  const timberTex = createTimberTexture('#b8895a', 1);
  const dialTex = createCompassDialTexture(1);

  assert.ok(pbr.map && pbr.bumpMap && pbr.roughnessMap);
  assert.ok(terrainTex && waterfallTex && timberTex && dialTex);

  const dummyMat = tracker.trackMat(new THREE.MeshStandardMaterial());
  const palm = buildStylizedPalmGroup(1, 42, dummyMat, dummyMat, dummyMat, dummyMat, tracker);
  const pine = buildStylizedPineGroup(1, true, dummyMat, dummyMat, dummyMat, dummyMat, tracker);
  const flora = buildJungleFloraCluster(1, 7, dummyMat, dummyMat, 0xffb7c5, tracker);
  const bridge = buildRopeBridgeGroup(4.5, 2.2, dummyMat, dummyMat, dummyMat, tracker);
  const hut = buildThatchedHutGroup(2.4, 2.2, 2.5, dummyMat, dummyMat, dummyMat, dummyMat, tracker);
  const chest = buildAdventureChestGroup(1, dummyMat, dummyMat, dummyMat, tracker);

  assert.ok(palm.children.length > 0);
  assert.ok(pine.children.length > 0);
  assert.ok(flora.children.length > 0);
  assert.ok(bridge.walkableDeck instanceof THREE.Mesh);
  assert.ok(hut.children.length > 0);
  assert.ok(chest.lidPivot && chest.rewardFish);
  assert.ok(geos.length > 10);

  // Dispose deterministically
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  pbr.dispose();
  terrainTex.dispose();
  waterfallTex.dispose();
  timberTex.dispose();
  dialTex.dispose();
});

test('buildCompassAtollWorldDressing builds 90+ grounded props, landmarks, and disposes safely in Node', () => {
  const spec = getArchipelagoIslandSpec('compass-atoll');
  const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z);
  const dressing = buildCompassAtollWorldDressing(spec.center, spec.radius, spec.beaconPos, terrainFn, 1);
  assert.ok(dressing.propCount >= 90, `Expected >= 90 props/instances, got ${dressing.propCount}`);
  assert.ok(dressing.group.children.length > 20);
  // Safe update under both active and reducedMotion modes
  dressing.update(1.5, false);
  dressing.update(1.5, true);
  dressing.dispose();
});

test('all 7 remaining offshore islands have 3-tier vertical terrain and themed dressing >= 90 props', () => {
  for (const id of ARCHIPELAGO_OFFSHORE_IDS) {
    if (id === 'compass-atoll') continue;
    const spec = getArchipelagoIslandSpec(id);
    assert.ok(spec.radius >= 56, `Expected ${id} radius >= 56, got ${spec.radius}`);
    assert.ok(spec.peakY >= 11.2, `Expected ${id} peakY >= 11.2, got ${spec.peakY}`);

    const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight(id, x, z);
    const scaleR = spec.radius / 68;
    const tier1Y = terrainFn(spec.center.x, spec.center.z - 52 * scaleR);
    const tier2Y = terrainFn(spec.center.x, spec.center.z - 18 * scaleR);
    const tier3Y = terrainFn(spec.beaconPos.x, spec.beaconPos.z);
    assert.ok(
      tier1Y < 1.5 && tier2Y > 2.8 && tier3Y > 9.5,
      `Expected 3-tier verticality on ${id}: t1=${tier1Y}, t2=${tier2Y}, t3=${tier3Y}`
    );
    assert.ok(tier1Y < tier2Y && tier2Y < tier3Y, `Monotonic tiers failed on ${id}`);

    const dressing = buildArchipelagoIslandDressing(spec, terrainFn, 1);
    assert.ok(
      dressing.propCount >= 90,
      `Expected >= 90 props/instances on ${id}, got ${dressing.propCount}`
    );
    assert.ok(dressing.group.children.length > 20, `Expected rich scene graph on ${id}`);
    dressing.update(1.25, false);
    dressing.update(1.25, true);
    dressing.dispose();
  }
});

test('live diegetic Lost Compass phase machine transitions IDLE -> FOLLOW_ACTIVE -> PUSH_ACTIVE -> OPEN_ACTIVE -> REWARD_REVEAL -> COMPLETED', () => {
  let state = createInitialLostCompassState();
  assert.equal(state.phase, 'IDLE');
  assert.equal(state.litStoneCount, 0);

  // Pushing plate or opening chest in IDLE is blocked
  assert.equal(triggerLostCompassPushPlate(state).activated, false);
  assert.equal(triggerLostCompassChestOpen(state).opened, false);

  // Approach pedestal -> FOLLOW_ACTIVE (idempotent on repeat)
  const started = startLostCompassFollow(state);
  assert.equal(started.changed, true);
  assert.equal(started.nextState.phase, 'FOLLOW_ACTIVE');
  assert.equal(startLostCompassFollow(started.nextState).changed, false);
  state = started.nextState;

  // Out-of-order jump straight to final stone is rejected
  assert.equal(
    stepLostCompassFollowStone(state, LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length - 1).litNow,
    false
  );

  // Off-path vs on-path trail detection
  assert.equal(
    isPointNearLostCompassTrail(
      LOST_COMPASS_FOLLOW_TRAIL_OFFSETS[2].dx,
      LOST_COMPASS_FOLLOW_TRAIL_OFFSETS[2].dz
    ),
    true
  );
  assert.equal(isPointNearLostCompassTrail(7.5, -14.0), false);

  // Sequential stone activation across all 7 stones transitions FOLLOW_ACTIVE -> PUSH_ACTIVE
  for (let i = 0; i < LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length; i++) {
    const res = stepLostCompassFollowStone(state, i);
    assert.equal(res.litNow, true);
    state = res.nextState;
    if (i < LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length - 1) {
      assert.equal(res.followCompleted, false);
      assert.equal(state.phase, 'FOLLOW_ACTIVE');
    } else {
      assert.equal(res.followCompleted, true);
      assert.equal(state.phase, 'PUSH_ACTIVE');
      assert.ok(state.completedSteps.includes('follow'));
    }
  }

  // Trigger pressure plate -> OPEN_ACTIVE and verify gate collider clears
  const pushed = triggerLostCompassPushPlate(state);
  assert.equal(pushed.activated, true);
  state = pushed.nextState;
  assert.equal(state.phase, 'OPEN_ACTIVE');
  assert.ok(state.completedSteps.includes('push'));

  const spec = getArchipelagoIslandSpec('compass-atoll');
  const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z);
  const openColliders = buildCompassAtollSetpieceColliders(spec.center, terrainFn, {
    gateOpen: state.completedSteps.includes('push'),
  });
  assert.ok(!openColliders.boxes.some((b) => b.id === 'lc-temple-gate-door'));

  // Open chest -> REWARD_REVEAL
  const opened = triggerLostCompassChestOpen(state, '2026-06-01T12:00:00.000Z');
  assert.equal(opened.opened, true);
  state = opened.nextState;
  assert.equal(state.phase, 'REWARD_REVEAL');
  assert.ok(state.completedSteps.includes('open'));

  // Finish reveal -> COMPLETED (idempotent on re-entry!)
  const done1 = finishLostCompassRewardReveal(state, '2026-06-01T12:00:02.000Z');
  assert.equal(done1.newlyCompleted, true);
  assert.equal(done1.nextState.phase, 'COMPLETED');
  assert.equal(done1.nextState.rewardClaimed, true);

  const done2 = finishLostCompassRewardReveal(done1.nextState);
  assert.equal(done2.newlyCompleted, false);
  assert.equal(startLostCompassFollow(done2.nextState).changed, false);
  assert.equal(triggerLostCompassPushPlate(done2.nextState).activated, false);
  assert.equal(triggerLostCompassChestOpen(done2.nextState).opened, false);
});

test('buildCompassAtollLostCompassSetpiece updates all phases cleanly and disposes in Node SSR', () => {
  const spec = getArchipelagoIslandSpec('compass-atoll');
  const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z);
  const visuals = buildCompassAtollLostCompassSetpiece(spec.center, terrainFn, 1);

  const phases = [
    { phase: 'IDLE' as const, completedSteps: [] as const, litStoneCount: 0 },
    { phase: 'FOLLOW_ACTIVE' as const, completedSteps: [] as const, litStoneCount: 3 },
    { phase: 'PUSH_ACTIVE' as const, completedSteps: ['follow'] as const, litStoneCount: 7 },
    { phase: 'OPEN_ACTIVE' as const, completedSteps: ['follow', 'push'] as const, litStoneCount: 7 },
    { phase: 'REWARD_REVEAL' as const, completedSteps: ['follow', 'push', 'open'] as const, litStoneCount: 7 },
    { phase: 'COMPLETED' as const, completedSteps: ['follow', 'push', 'open'] as const, litStoneCount: 7 },
  ];

  let t = 0;
  for (const st of phases) {
    visuals.setQuestState(st);
    visuals.update(t, false);
    visuals.update(t + 0.5, false);
    visuals.update(t + 1.0, true);
    t += 1.5;
  }

  visuals.dispose();
});

test('qualityTier scales instanced foliage prop counts cleanly across Compass Atoll and offshore islands', () => {
  const compass = getArchipelagoIslandSpec('compass-atoll');
  const compassTerrain = (x: number, z: number) => getArchipelagoIslandTerrainHeight('compass-atoll', x, z);
  const lowCompass = buildCompassAtollWorldDressing(compass.center, compass.radius, compass.beaconPos, compassTerrain, 1, {
    qualityTier: 'low',
  });
  const highCompass = buildCompassAtollWorldDressing(compass.center, compass.radius, compass.beaconPos, compassTerrain, 1, {
    qualityTier: 'high',
  });
  assert.ok(
    lowCompass.propCount < highCompass.propCount,
    `Expected low (${lowCompass.propCount}) < high (${highCompass.propCount})`
  );
  lowCompass.dispose();
  highCompass.dispose();

  const lantern = getArchipelagoIslandSpec('lantern-cove');
  const lanternTerrain = (x: number, z: number) => getArchipelagoIslandTerrainHeight('lantern-cove', x, z);
  const lowLantern = buildArchipelagoIslandDressing(lantern, lanternTerrain, 1, { qualityTier: 'low' });
  const highLantern = buildArchipelagoIslandDressing(lantern, lanternTerrain, 1, { qualityTier: 'high' });
  assert.ok(
    lowLantern.propCount < highLantern.propCount,
    `Expected low (${lowLantern.propCount}) < high (${highLantern.propCount})`
  );
  lowLantern.dispose();
  highLantern.dispose();
});


