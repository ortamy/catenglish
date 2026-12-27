import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildIslandDressingLayout,
  getAllHorizonMiniIslets,
  getIslandDressingColliders,
  isIslandCoordProtected,
} from './archipelagoDressingLayout.ts';
import {
  resolveCatWorldCollisions,
  resolveSupportSurface,
} from './catPhysicsEngine.ts';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
} from './meowlandArchipelagoEngine.ts';
import { COMPASS_ATOLL_SETPIECE, LOST_COMPASS_FOLLOW_TRAIL_OFFSETS } from './lostCompassQuestEngine.ts';
import { getIslandPuzzleSpec, getIslandTrapSpecs } from './meowlandPuzzlesEngine.ts';

test('archipelagoDressing: every offshore island produces deterministic, unique biome dressing and flora profiles', () => {
  const biomeLabels = new Set<string>();

  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(islandId);
    const first = buildIslandDressingLayout(spec);
    const second = buildIslandDressingLayout(spec);
    assert.deepEqual(first, second, `${islandId} dressing layout must be deterministic`);

    assert.ok(first.fences.length >= 2, `${islandId} should include cliff fences`);
    assert.ok(first.statues.length >= 1, `${islandId} should include guardian statues`);
    assert.ok(first.heroProps.length >= 2, `${islandId} should include hero landmark + biome accents`);
    assert.ok(first.floraProfile.grassCount >= 140, `${islandId} grass density too low`);
    assert.ok(first.floraProfile.pebbleCount >= 70, `${islandId} pebble density too low`);
    assert.ok(first.floraProfile.speciesMix.length >= 4, `${islandId} needs multi-species mix`);

    biomeLabels.add(first.floraProfile.biomeLabel);
  }

  assert.equal(biomeLabels.size, 8, 'All 8 offshore islands must have distinct biome themes');
});

test('archipelagoDressing: protected zones cover spawns, camera sightlines, NPCs, beacons, Lost Compass, puzzles, and traps', () => {
  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(islandId);
    const layout = buildIslandDressingLayout(spec);

    assert.equal(isIslandCoordProtected(spec, spec.spawnPos.x, spec.spawnPos.z), true);
    assert.equal(isIslandCoordProtected(spec, spec.center.x, spec.pierEndZ + 2.0), true);
    assert.equal(isIslandCoordProtected(spec, spec.beaconPos.x, spec.beaconPos.z - 2.2), true);

    for (const npc of spec.npcs) {
      assert.equal(isIslandCoordProtected(spec, npc.x, npc.z), true);
    }

    const puzzle = getIslandPuzzleSpec(islandId);
    if (puzzle) {
      assert.equal(
        isIslandCoordProtected(spec, spec.center.x + puzzle.centerDx, spec.center.z + puzzle.centerDz),
        true
      );
      for (const n of puzzle.nodes) {
        assert.equal(isIslandCoordProtected(spec, spec.center.x + n.dx, spec.center.z + n.dz), true);
      }
    }

    for (const trap of getIslandTrapSpecs(islandId)) {
      assert.equal(
        isIslandCoordProtected(spec, spec.center.x + trap.dx, spec.center.z + trap.dz),
        true
      );
    }

    for (const f of layout.fences) {
      assert.equal(isIslandCoordProtected(spec, f.x, f.z), false, `Fence ${f.id} in protected zone`);
    }
    for (const s of layout.statues) {
      assert.equal(isIslandCoordProtected(spec, s.x, s.z), false, `Statue ${s.id} in protected zone`);
    }
    for (const h of layout.heroProps) {
      assert.equal(isIslandCoordProtected(spec, h.x, h.z), false, `Hero prop ${h.id} in protected zone`);
    }
  }

  const compass = getArchipelagoIslandSpec('compass-atoll');
  assert.equal(
    isIslandCoordProtected(
      compass,
      compass.center.x + COMPASS_ATOLL_SETPIECE.pedestal.dx,
      compass.center.z + COMPASS_ATOLL_SETPIECE.pedestal.dz
    ),
    true
  );
  for (const stone of LOST_COMPASS_FOLLOW_TRAIL_OFFSETS) {
    assert.equal(
      isIslandCoordProtected(compass, compass.center.x + stone.dx, compass.center.z + stone.dz),
      true
    );
  }
});

test('archipelagoDressing: colliders block solid landmarks/fences/statues while keeping spawns, NPCs, and beacon clear', () => {
  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(islandId);
    const dressing = buildIslandDressingLayout(spec);
    const dressingColliders = getIslandDressingColliders(spec, (x, z) =>
      getArchipelagoIslandTerrainHeight(islandId, x, z)
    );
    assert.ok(dressingColliders.cylinders.length >= 10);
    assert.ok(dressingColliders.boxes.length >= 6);

    const layout = getArchipelagoIslandPhysicsLayout(islandId);

    // Spawn, NPCs, and Beacon approach must remain walkable without horizontal push
    const spawnSupport = resolveSupportSurface(spec.spawnPos, layout);
    const spawnCheck = resolveCatWorldCollisions(
      { x: spec.spawnPos.x, y: spawnSupport.y, z: spec.spawnPos.z },
      layout
    );
    assert.ok(Math.hypot(spawnCheck.x - spec.spawnPos.x, spawnCheck.z - spec.spawnPos.z) < 0.05);

    const beaconApproachX = spec.beaconPos.x;
    const beaconApproachZ = spec.beaconPos.z - 2.2;
    const beaconY = getArchipelagoIslandTerrainHeight(islandId, beaconApproachX, beaconApproachZ);
    const beaconCheck = resolveCatWorldCollisions(
      { x: beaconApproachX, y: beaconY, z: beaconApproachZ },
      layout
    );
    assert.ok(Math.hypot(beaconCheck.x - beaconApproachX, beaconCheck.z - beaconApproachZ) < 0.05);

    for (const npc of spec.npcs) {
      const npcY = getArchipelagoIslandTerrainHeight(islandId, npc.x, npc.z);
      const npcCheck = resolveCatWorldCollisions({ x: npc.x, y: npcY, z: npc.z }, layout);
      assert.ok(Math.hypot(npcCheck.x - npc.x, npcCheck.z - npc.z) < 0.05);
    }

    // Solid props must push the cat outward
    const towerY = getArchipelagoIslandTerrainHeight(islandId, dressing.summitTower.x, dressing.summitTower.z);
    const towerPush = resolveCatWorldCollisions(
      { x: dressing.summitTower.x + 0.5, y: towerY, z: dressing.summitTower.z },
      layout
    );
    assert.ok(
      Math.hypot(towerPush.x - dressing.summitTower.x, towerPush.z - dressing.summitTower.z) >=
        dressing.summitTower.baseRadius - 0.1
    );

    if (dressing.statues[0]) {
      const st = dressing.statues[0];
      const stY = getArchipelagoIslandTerrainHeight(islandId, st.x, st.z);
      const stPush = resolveCatWorldCollisions({ x: st.x + 0.08, y: stY, z: st.z }, layout);
      assert.ok(Math.hypot(stPush.x - st.x, stPush.z - st.z) > 0.25);
    }
  }

  const allIslets = getAllHorizonMiniIslets(MEOWLAND_ARCHIPELAGO_ISLANDS);
  assert.equal(allIslets.length, 24);
});
