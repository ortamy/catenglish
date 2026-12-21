import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_TOWN_HOTSPOTS,
  clampToLocationBounds,
  filterLocationsByLevel,
  findNearestLocationHotspot,
  getGrandWorldDistrictAt,
  getGrandWorldTerrainHeight,
  getLocationPhysicsLayout,
  getLocationSpec,
  getLocationSurfaceHeight,
  GRAND_WORLD_DISTRICTS,
  GRAND_WORLD_SPEC,
  MEOWLAND_CHEST_SPAWNS,
  resolveLocationObstaclePush,
  TOWN_HOTSPOTS,
  TOWN_LOCATIONS,
  TOWN_PROPS,
} from './catTownWorld.ts';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import { MEOWLAND_WORLD_PICKUPS } from './meowlandInventoryEngine.ts';

test('Meowland features Grand Open World plus 7 standalone CEFR-leveled locations and 31 total hotspots', () => {
  assert.equal(GRAND_WORLD_SPEC.id, 'grand-world');
  assert.equal(GRAND_WORLD_SPEC.title, 'Meowland · Grand Open World');
  assert.equal(GRAND_WORLD_SPEC.hotspots.length, 16);
  assert.deepEqual(GRAND_WORLD_SPEC.bounds, { minX: -56, maxX: 56, minZ: -48, maxZ: 48 });
  assert.equal(TOWN_LOCATIONS.length, 7);
  assert.equal(TOWN_HOTSPOTS.length, 15);
  assert.equal(ALL_TOWN_HOTSPOTS.length, 31);
  assert.deepEqual(
    TOWN_LOCATIONS.map((l) => l.id),
    ['plaza', 'cafe', 'park', 'post-office', 'bus-stop', 'roman-ruins', 'observatory']
  );

  // Every location has at least 2 hotspots and distinct suggested commands
  for (const loc of TOWN_LOCATIONS) {
    assert.ok(loc.hotspots.length >= 2, `${loc.id} should have >= 2 hotspots`);
    assert.ok(loc.suggestedCommands.length >= 3);
  }
});

test('filterLocationsByLevel filters standalone locations cleanly by CEFR band', () => {
  assert.equal(filterLocationsByLevel('all').length, 7);
  assert.deepEqual(
    filterLocationsByLevel('A1').map((l) => l.id),
    ['plaza', 'cafe']
  );
  assert.deepEqual(
    filterLocationsByLevel('A2').map((l) => l.id),
    ['park', 'post-office']
  );
  assert.deepEqual(
    filterLocationsByLevel('B1').map((l) => l.id),
    ['bus-stop', 'roman-ruins']
  );
  assert.deepEqual(
    filterLocationsByLevel('B2').map((l) => l.id),
    ['observatory']
  );
});

test('clampToLocationBounds keeps cat strictly inside active location margins', () => {
  const plaza = getLocationSpec('plaza');
  const clamped = clampToLocationBounds({ x: 99, y: -3, z: -99 }, 'plaza');
  assert.ok(clamped.x <= plaza.bounds.maxX);
  assert.ok(clamped.z >= plaza.bounds.minZ);
  assert.equal(clamped.y, 0);
});

test('resolveLocationObstaclePush prevents ground clipping while allowing high jump clearance', () => {
  const fountain = TOWN_PROPS.fountain;
  const pushed = resolveLocationObstaclePush(
    {
      x: fountain.center.x,
      y: 0,
      z: fountain.center.z + 0.1,
    },
    'plaza'
  );
  const distFromCenter = Math.hypot(
    pushed.x - fountain.center.x,
    pushed.z - fountain.center.z
  );
  assert.ok(distFromCenter >= fountain.halfExtents.hz);

  // High jump clearance passes cleanly over Park bench and Roman plinth
  const bench = TOWN_PROPS.bench;
  const highCleared = resolveLocationObstaclePush(
    { x: bench.center.x, y: 1.1, z: bench.center.z },
    'park'
  );
  assert.equal(highCleared.x, bench.center.x);
  assert.equal(highCleared.z, bench.center.z);
});

test('getLocationSurfaceHeight computes ramp slopes and elevated platforms accurately', () => {
  const ramp = TOWN_PROPS.ramp;
  const midRampY = getLocationSurfaceHeight(
    { x: ramp.center.x, y: 0.5, z: ramp.center.z },
    'post-office'
  );
  assert.ok(midRampY > 0.35 && midRampY < 0.65);

  const plinth = TOWN_PROPS.plinth;
  const plinthY = getLocationSurfaceHeight(
    { x: plinth.center.x, y: 0.85, z: plinth.center.z },
    'roman-ruins'
  );
  assert.equal(plinthY, plinth.topSurfaceY);
});

test('findNearestLocationHotspot detects nearby location hotspot within radius', () => {
  const obs = getLocationSpec('observatory');
  const telHs = obs.hotspots.find((h) => h.id === 'hs-obs-telescope')!;
  const found = findNearestLocationHotspot(telHs.markerPos, 'observatory');
  assert.ok(found);
  assert.equal(found.hotspot.id, 'hs-obs-telescope');

  const far = findNearestLocationHotspot({ x: -7, y: 0, z: -7 }, 'observatory', 1.1);
  assert.equal(far, null);
});

test('Grand Open World maps coordinates across all seven districts and computes terrain heights cleanly', () => {
  assert.equal(GRAND_WORLD_DISTRICTS.length, 7);
  assert.equal(getGrandWorldDistrictAt({ x: 0, y: 0, z: 4 }).id, 'fountain-plaza');
  assert.equal(getGrandWorldDistrictAt({ x: -12, y: 0, z: -2 }).id, 'cat-cafe');
  assert.equal(getGrandWorldDistrictAt({ x: 11, y: 0, z: 5 }).id, 'sunny-park');
  assert.equal(getGrandWorldDistrictAt({ x: -10.8, y: 0, z: 15 }).id, 'harbor-market');
  assert.equal(getGrandWorldDistrictAt({ x: 9.8, y: 0, z: -6 }).id, 'library-clocktower');
  assert.equal(getGrandWorldDistrictAt({ x: 18, y: 0, z: 27 }).id, 'sunny-cove');
  assert.equal(getGrandWorldDistrictAt({ x: -22, y: 3.2, z: -38 }).id, 'pine-peaks');

  // Core downtown stays perfectly level at y = 0
  assert.equal(getGrandWorldTerrainHeight(0, 0), 0);
  assert.equal(getGrandWorldTerrainHeight(-14, 14), 0);
  // Emerald Cove slopes gently below zero into shallow surf
  assert.ok(getGrandWorldTerrainHeight(16, 28) < 0);
  assert.ok(getGrandWorldTerrainHeight(16, 34) < -0.2);
  // Pine Peaks Campfire & Summit Overlook sit on level alpine plateaus
  assert.ok(Math.abs(getGrandWorldTerrainHeight(-22, -38) - 3.2) < 0.05);
  assert.ok(Math.abs(getGrandWorldTerrainHeight(24, -42) - 4.55) < 0.05);
});

test('All district spawns, resting NPC positions, hotspot markers, and pickups sit clear of solid colliders', () => {
  const grand = getLocationPhysicsLayout('grand-world');

  for (const district of GRAND_WORLD_DISTRICTS) {
    const res = resolveCatWorldCollisions(district.spawnPoint, grand);
    const shift = Math.hypot(res.x - district.spawnPoint.x, res.z - district.spawnPoint.z);
    assert.ok(shift < 0.01, `District ${district.id} spawnPoint overlaps ${res.blockedByColliderId} by ${shift.toFixed(3)}m`);
  }

  for (const hs of GRAND_WORLD_SPEC.hotspots) {
    const markerRes = resolveCatWorldCollisions(hs.markerPos, grand);
    const markerShift = Math.hypot(markerRes.x - hs.markerPos.x, markerRes.z - hs.markerPos.z);
    assert.ok(markerShift < 0.01, `Hotspot ${hs.id} markerPos overlaps ${markerRes.blockedByColliderId} by ${markerShift.toFixed(3)}m`);

    if (hs.npcAction !== 'jumpOver' && hs.npcAction !== 'slideDown') {
      const npcRes = resolveCatWorldCollisions(hs.npcPos, grand);
      const npcShift = Math.hypot(npcRes.x - hs.npcPos.x, npcRes.z - hs.npcPos.z);
      assert.ok(npcShift < 0.01, `Hotspot ${hs.id} npcPos overlaps ${npcRes.blockedByColliderId} by ${npcShift.toFixed(3)}m`);
    }
  }

  for (const pickup of MEOWLAND_WORLD_PICKUPS) {
    const pickRes = resolveCatWorldCollisions(pickup.pos, grand);
    const pickShift = Math.hypot(pickRes.x - pickup.pos.x, pickRes.z - pickup.pos.z);
    assert.ok(pickShift < 0.01, `Pickup ${pickup.id} overlaps ${pickRes.blockedByColliderId} by ${pickShift.toFixed(3)}m`);
  }
});

test('Meowland treasure chests ground accurately to terrain and register anchored solid box colliders', () => {
  const grand = getLocationPhysicsLayout('grand-world');
  assert.equal(MEOWLAND_CHEST_SPAWNS.length, 5);

  for (const chest of MEOWLAND_CHEST_SPAWNS) {
    const terrainY = getGrandWorldTerrainHeight(chest.pos.x, chest.pos.z);
    assert.ok(
      Math.abs(chest.pos.y - terrainY) < 0.02,
      `Chest ${chest.id} pos.y=${chest.pos.y} drifted from terrainY=${terrainY}`
    );
    const collider = grand.boxes.find((b) => b.id === `chest-${chest.id}`);
    assert.ok(collider, `Missing BoxCollider chest-${chest.id}`);
    assert.ok(collider.minY <= terrainY - 0.3, `Chest ${chest.id} collider needs slope minYPad`);
  }
});
