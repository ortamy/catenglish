import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createCatPhysicsBody,
  stepCatPhysics,
  type WorldPhysicsLayout,
} from './catPhysicsEngine.ts';
import {
  getLocationPhysicsLayout,
  GRAND_WORLD_WATER_LEVEL,
} from './catTownWorld.ts';
import {
  getArchipelagoIslandPhysicsLayout,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
} from './meowlandArchipelagoEngine.ts';
import {
  CAT_SWIM_FOOT_OFFSET,
  evaluateCatWaterState,
  MAINLAND_HARBOR_EXITS,
} from './shoreNavigation.ts';

function walkCat(
  layout: WorldPhysicsLayout,
  start: { x: number; y: number; z: number },
  moveDir: { x: number; z: number },
  steps = 90
) {
  const body = createCatPhysicsBody(start);
  for (let i = 0; i < steps; i++) {
    stepCatPhysics(body, layout, {
      rawDt: 1 / 60,
      moveDir,
      moveSpeed: 4.8,
      reducedMotion: false,
    });
  }
  return body;
}

test('evaluateCatWaterState detects wading and swimming accurately', () => {
  const dry = evaluateCatWaterState(0.25, GRAND_WORLD_WATER_LEVEL);
  assert.equal(dry.isInWater, false);
  assert.equal(dry.isSwimming, false);

  const wading = evaluateCatWaterState(GRAND_WORLD_WATER_LEVEL - 0.1, GRAND_WORLD_WATER_LEVEL);
  assert.equal(wading.isInWater, true);
  assert.equal(wading.isSwimming, false);

  const swimming = evaluateCatWaterState(GRAND_WORLD_WATER_LEVEL - 0.5, GRAND_WORLD_WATER_LEVEL);
  assert.equal(swimming.isInWater, true);
  assert.equal(swimming.isSwimming, true);
});

test('mainland water buoyancy prevents sinking below piers, stairs, and beaches', () => {
  const layout = getLocationPhysicsLayout('grand-world');
  assert.equal(layout.waterLevel, GRAND_WORLD_WATER_LEVEL);
  const body = walkCat(layout, { x: -24.4, y: GRAND_WORLD_WATER_LEVEL, z: 26.0 }, { x: 0, z: 0 }, 40);
  const minSwimY = GRAND_WORLD_WATER_LEVEL - CAT_SWIM_FOOT_OFFSET;
  assert.ok(
    body.pos.y >= minSwimY - 0.01,
    `Cat sank below swim floor: y=${body.pos.y.toFixed(3)} < ${minSwimY.toFixed(3)}`
  );
});

test('mainland harbor exits allow water -> boardwalk and boardwalk -> water in both directions', () => {
  const layout = getLocationPhysicsLayout('grand-world');

  // West Harbor Stairs, East Harbor Stairs, Emerald Cove Slipway (Z-axis ramps)
  for (const exitId of ['harbor-stairs-west', 'harbor-stairs-east', 'harbor-cove-slipway']) {
    const exit = MAINLAND_HARBOR_EXITS.find((e) => e.id === exitId)!;
    // Water -> Boardwalk (walking north, -Z)
    const climbed = walkCat(
      layout,
      { x: exit.centerX, y: GRAND_WORLD_WATER_LEVEL - 0.14, z: 24.4 },
      { x: 0, z: -1 },
      95
    );
    assert.ok(
      climbed.pos.z <= 20.3,
      `${exitId} failed water->shore exit: ended at z=${climbed.pos.z.toFixed(2)}, y=${climbed.pos.y.toFixed(2)}`
    );
    assert.ok(climbed.pos.y >= -0.02, `${exitId} should climb onto boardwalk height, got y=${climbed.pos.y.toFixed(2)}`);

    // Boardwalk -> Water (walking south, +Z)
    const entered = walkCat(
      layout,
      { x: exit.centerX, y: 0.02, z: 19.8 },
      { x: 0, z: 1 },
      95
    );
    assert.ok(
      entered.pos.z >= 23.8,
      `${exitId} failed shore->water entry: ended at z=${entered.pos.z.toFixed(2)}`
    );
  }

  // Diagonal water -> shore climb on West Harbor Stairs
  const diag = walkCat(
    layout,
    { x: -24.0, y: GRAND_WORLD_WATER_LEVEL - 0.14, z: 24.2 },
    { x: -0.22, z: -0.97 },
    105
  );
  assert.ok(
    diag.pos.z <= 20.5,
    `Diagonal approach on harbor-stairs-west blocked at z=${diag.pos.z.toFixed(2)}`
  );

  // Lighthouse Breakwater Landing Steps (X-axis ramp)
  const lhExit = MAINLAND_HARBOR_EXITS.find((e) => e.id === 'lighthouse-stairs-west')!;
  const lhUp = walkCat(
    layout,
    { x: -26.4, y: GRAND_WORLD_WATER_LEVEL - 0.14, z: lhExit.centerZ },
    { x: 1, z: 0 },
    110
  );
  assert.ok(
    lhUp.pos.x >= -22.6,
    `lighthouse-stairs-west failed water->deck exit: x=${lhUp.pos.x.toFixed(2)}, y=${lhUp.pos.y.toFixed(2)}`
  );
});

test('all offshore archipelago islands keep swim buoyancy and achievable water -> shore exits', () => {
  for (const island of MEOWLAND_ARCHIPELAGO_ISLANDS) {
    if (island.id === 'lighthouse-port') continue;
    const layout = getArchipelagoIslandPhysicsLayout(island.id);
    assert.equal(layout.waterLevel, GRAND_WORLD_WATER_LEVEL, `${island.id} must define waterLevel`);

    // Check north pier water-side entry -> pier deck
    const pierStartZ = island.pierStartZ + 0.4;
    const pierWalk = walkCat(
      layout,
      { x: island.center.x, y: GRAND_WORLD_WATER_LEVEL - 0.14, z: pierStartZ },
      { x: 0, z: 1 },
      120
    );
    assert.ok(
      pierWalk.pos.z >= island.pierEndZ - 1.5,
      `${island.id} failed pier swim-to-shore walk: ended z=${pierWalk.pos.z.toFixed(2)} (pierEndZ=${island.pierEndZ})`
    );
    assert.ok(
      pierWalk.pos.y >= GRAND_WORLD_WATER_LEVEL - CAT_SWIM_FOOT_OFFSET - 0.01,
      `${island.id} sank below water buoyancy`
    );

    // Test radial beach swim -> dry land at 4 cardinal/diagonal bearings (avoiding pier rail line)
    for (const angle of [0.65, 2.35, 3.85, 5.55]) {
      const startR = island.radius - 1.2;
      const sx = island.center.x + Math.cos(angle) * startR;
      const sz = island.center.z + Math.sin(angle) * startR;
      const dirX = -Math.cos(angle);
      const dirZ = -Math.sin(angle);
      const res = walkCat(layout, { x: sx, y: GRAND_WORLD_WATER_LEVEL - 0.14, z: sz }, { x: dirX, z: dirZ }, 100);
      const endR = Math.hypot(res.pos.x - island.center.x, res.pos.z - island.center.z);
      assert.ok(
        endR < startR - 1.2,
        `${island.id} angle=${angle.toFixed(2)} stuck at coast: startR=${startR.toFixed(1)}, endR=${endR.toFixed(1)}`
      );
    }
  }
});
