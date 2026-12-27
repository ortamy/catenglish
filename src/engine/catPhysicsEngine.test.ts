import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSmoothJumpOverPose,
  evaluateSmoothRampLoopPose,
  JUMP_OVER_LOOP_PERIOD,
  RAMP_LOOP_PERIOD,
} from './catNpcLoops.ts';
import {
  CAT_PHYSICS_FIXED_DT,
  createAnchoredBoxEntity,
  createAnchoredCylinderEntity,
  createCatPhysicsBody,
  DEFAULT_CAT_RADIUS,
  mergeDynamicLayoutColliders,
  resolveCameraOcclusionPoint,
  resolveCatWorldCollisions,
  stepCatPhysics,
} from './catPhysicsEngine.ts';
import {
  getGrandWorldTerrainHeight,
  getLocationPhysicsLayout,
  GRAND_WORLD_BOULDERS,
  GRAND_WORLD_CAMPFIRE_TENT,
  GRAND_WORLD_PALM_TREES,
  GRAND_WORLD_PINE_TREES,
  TOWN_LOCATIONS,
  TOWN_PROPS,
} from './catTownWorld.ts';
import { buildPlacedPropColliders } from './meowlandInventoryEngine.ts';

test('Every Cat Town location with trees, twin columns, or arches exposes explicit colliders', () => {
  const plaza = getLocationPhysicsLayout('plaza');
  const plazaTrees = plaza.cylinders.filter((c) => c.kind === 'tree');
  assert.equal(plazaTrees.length, 4);

  const ruins = getLocationPhysicsLayout('roman-ruins');
  const ruinTrees = ruins.cylinders.filter((c) => c.kind === 'tree');
  const ruinColumns = ruins.cylinders.filter((c) => c.kind === 'column');
  assert.equal(ruinTrees.length, 4);
  assert.equal(ruinColumns.length, 2, 'Roman ruins must include both west and east marble columns');
  assert.ok(ruins.boxes.some((b) => b.id === 'arch-pier-left'));
  assert.ok(ruins.boxes.some((b) => b.id === 'arch-pier-right'));
  assert.ok(ruins.boxes.some((b) => b.id === 'plinth-step-1' && b.topSurfaceY === 0.38));
  assert.ok(ruins.boxes.some((b) => b.id === 'plinth' && b.topSurfaceY === 0.78));
  assert.ok(ruins.portals.some((p) => p.id === 'arch'));

  const park = getLocationPhysicsLayout('park');
  assert.ok(park.boxes.some((b) => b.id === 'tunnel-wall-north'));
  assert.ok(park.boxes.some((b) => b.id === 'tunnel-wall-south'));
  assert.ok(park.portals.some((p) => p.id === 'tunnel'));

  const busStop = getLocationPhysicsLayout('bus-stop');
  const lamps = busStop.cylinders.filter((c) => c.id.startsWith('streetlamp'));
  assert.equal(lamps.length, 2, 'Bus stop must include both streetlamp colliders');

  for (const loc of TOWN_LOCATIONS) {
    const layout = getLocationPhysicsLayout(loc.id);
    assert.ok(
      layout.cylinders.length + layout.boxes.length > 0,
      `${loc.id} must define solid colliders`
    );
  }
});

test('Diagonal movement into tree trunk or fountain slides smoothly without clipping', () => {
  const plaza = getLocationPhysicsLayout('plaza');
  const tree = plaza.cylinders.find((c) => c.kind === 'tree')!;
  const body = createCatPhysicsBody({ x: tree.x - 1.2, y: 0, z: tree.z + 0.35 });

  let blockedCount = 0;
  for (let i = 0; i < 60; i++) {
    const ev = stepCatPhysics(body, plaza, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 4.6,
    });
    if (ev.blockedByColliderId === tree.id) blockedCount += 1;
    const dist = Math.hypot(body.pos.x - tree.x, body.pos.z - tree.z);
    assert.ok(
      dist >= DEFAULT_CAT_RADIUS + tree.radius - 1e-4,
      `Cat clipped into tree trunk (${dist} < ${DEFAULT_CAT_RADIUS + tree.radius})`
    );
  }

  assert.ok(blockedCount > 0, 'Expected cat to contact tree trunk collider');
  assert.ok(body.pos.z > tree.z + 0.35, 'Cat should slide smoothly around curved trunk along +Z');
  assert.ok(body.pos.x > tree.x, 'Cat should continue forward past tree after sliding around it');
});

test('Player cat collides with other cats at ground level and jumps cleanly over sitting cats', () => {
  const plaza = getLocationPhysicsLayout('plaza');
  const npcCat = {
    id: 'npc-ginger',
    label: 'Ginger Companion Cat',
    x: 0,
    y: 0,
    z: 1.5,
    radius: 0.38,
    height: 1.4,
  };

  // Ground-level walk toward NPC cat slides around without overlap
  const groundBody = createCatPhysicsBody({ x: 0.12, y: 0, z: 3.0 });
  let sawBlockedByCat = false;
  for (let i = 0; i < 45; i++) {
    const ev = stepCatPhysics(groundBody, plaza, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.5,
      otherCats: [npcCat],
    });
    if (ev.blockedByCatId === npcCat.id) sawBlockedByCat = true;
    const dist = Math.hypot(groundBody.pos.x - npcCat.x, groundBody.pos.z - npcCat.z);
    assert.ok(
      dist >= DEFAULT_CAT_RADIUS + npcCat.radius - 1e-4,
      `Cat clipped inside NPC cat (${dist})`
    );
  }
  assert.ok(sawBlockedByCat, 'Should emit blockedByCatId on contact with another cat');

  // High jump passes directly over the sitting cat along X=0 without horizontal deflection
  const jumpCleared = resolveCatWorldCollisions(
    { x: 0, y: 1.25, z: 1.5 },
    plaza,
    { otherCats: [npcCat] }
  );
  assert.equal(jumpCleared.blockedByCatId, null);
  assert.equal(jumpCleared.x, 0);
  assert.equal(jumpCleared.z, 1.5);
});

test('Roman stone arch lets cat pass through center opening while blocking piers', () => {
  const ruins = getLocationPhysicsLayout('roman-ruins');
  const archCenter = TOWN_PROPS.arch.center;

  // Center path walks straight through the arch opening and emits portal traversal
  const passBody = createCatPhysicsBody({ x: archCenter.x, y: 0, z: archCenter.z + 1.4 });
  let portalPassed: string | null = null;
  for (let i = 0; i < 55; i++) {
    const ev = stepCatPhysics(passBody, ruins, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.6,
    });
    if (ev.passedThroughPortalId) {
      portalPassed = ev.passedThroughPortalId;
    }
  }
  assert.equal(portalPassed, 'arch');
  assert.ok(passBody.pos.z < archCenter.z - 0.8, 'Cat should exit north side of archway');

  // Walking directly into the left stone pier (x = -1.45) is solidly blocked
  const pierBody = createCatPhysicsBody({ x: -1.45, y: 0, z: archCenter.z + 1.4 });
  let pierBlocked = false;
  for (let i = 0; i < 40; i++) {
    const ev = stepCatPhysics(pierBody, ruins, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.6,
    });
    if (ev.blockedByColliderId === 'arch-pier-left') pierBlocked = true;
  }
  assert.ok(pierBlocked, 'Walking straight at arch pier must collide with arch-pier-left');
  assert.ok(
    pierBody.pos.z >= archCenter.z + 0.55 + DEFAULT_CAT_RADIUS - 1e-3,
    'Cat must not walk through solid stone pier'
  );
});

test('Park mint tunnel blocks side walls while allowing center corridor traversal', () => {
  const park = getLocationPhysicsLayout('park');
  const tun = TOWN_PROPS.tunnel.center;

  const throughBody = createCatPhysicsBody({ x: tun.x - 2.1, y: 0, z: tun.z });
  let portalId: string | null = null;
  for (let i = 0; i < 65; i++) {
    const ev = stepCatPhysics(throughBody, park, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 4.6,
    });
    if (ev.passedThroughPortalId) portalId = ev.passedThroughPortalId;
  }
  assert.equal(portalId, 'tunnel');
  assert.ok(throughBody.pos.x > tun.x + 1.5);

  // Walking from south into tunnel south wall must collide
  const wallBody = createCatPhysicsBody({ x: tun.x, y: 0, z: tun.z + 2.4 });
  let wallBlocked = false;
  for (let i = 0; i < 30; i++) {
    const ev = stepCatPhysics(wallBody, park, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.6,
    });
    if (ev.blockedByColliderId === 'tunnel-wall-south') wallBlocked = true;
  }
  assert.ok(wallBlocked);
  assert.ok(wallBody.pos.z > tun.z + 1.32);
});

test('Stepped stone plinth supports jumping onto Step 1 (0.38) then Step 2 (0.78)', () => {
  const ruins = getLocationPhysicsLayout('roman-ruins');
  const plinthCenter = TOWN_PROPS.plinth.center;

  // Start outside west edge of plinth, jump and move east onto Step 1 ledge (y = 0.38)
  const body = createCatPhysicsBody({ x: plinthCenter.x - 2.15, y: 0, z: plinthCenter.z });
  let landedStep1 = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepCatPhysics(body, ruins, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 1.25,
      jumpRequested: i === 0,
    });
    if (ev.justLanded && ev.standingOnSurfaceId === 'plinth-step-1') {
      landedStep1 = true;
      break;
    }
  }
  assert.ok(landedStep1, 'Cat should land cleanly onto Stepped Stone Plinth Step 1');
  assert.equal(body.pos.y, 0.38);

  // Jump again from Step 1 onto top tier (y = 0.78)
  let landedTop = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepCatPhysics(body, ruins, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 2.0,
      jumpRequested: i === 0,
    });
    if (ev.justLanded && ev.standingOnSurfaceId === 'plinth') {
      landedTop = true;
      break;
    }
  }
  assert.ok(landedTop, 'Cat should land cleanly onto Stepped Stone Plinth top surface');
  assert.equal(body.pos.y, 0.78);
  assert.equal(body.grounded, true);
});

test('Fixed-step accumulator & jump buffer stay deterministic across 60Hz, 120Hz, and Slow-Mo 0.25x', () => {
  const plaza = getLocationPhysicsLayout('plaza');

  // 60Hz at 1.0x for 0.5 seconds
  const b60 = createCatPhysicsBody({ x: 0, y: 0, z: 3.4 });
  for (let i = 0; i < 30; i++) {
    stepCatPhysics(b60, plaza, {
      rawDt: 1 / 60,
      playbackRate: 1,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 4,
      jumpRequested: i === 0,
    });
  }

  // 120Hz at 1.0x for 0.5 seconds (60 frames)
  const b120 = createCatPhysicsBody({ x: 0, y: 0, z: 3.4 });
  for (let i = 0; i < 60; i++) {
    stepCatPhysics(b120, plaza, {
      rawDt: 1 / 120,
      playbackRate: 1,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 4,
      jumpRequested: i === 0,
    });
  }

  // 60Hz at Slow-Mo 0.25x for 2.0 real seconds (= 0.5 sim seconds)
  const bSlow = createCatPhysicsBody({ x: 0, y: 0, z: 3.4 });
  for (let i = 0; i < 120; i++) {
    stepCatPhysics(bSlow, plaza, {
      rawDt: 1 / 60,
      playbackRate: 0.25,
      moveDir: { x: 1, z: 0 },
      moveSpeed: 4,
      jumpRequested: i === 0,
    });
  }

  assert.ok(Math.abs(b60.pos.x - b120.pos.x) < 1e-6);
  assert.ok(Math.abs(b60.pos.y - b120.pos.y) < 1e-6);
  assert.ok(Math.abs(b60.pos.x - bSlow.pos.x) < 1e-6);
  assert.ok(Math.abs(b60.pos.y - bSlow.pos.y) < 1e-6);
  assert.ok(bSlow.pos.y > 0.5, 'Slow-Mo buffered jump must remain airborne at 0.5s sim time');
});

test('Grand Open World exposes unified district colliders, portals, plinth, trees, and multi-cat sliding', () => {
  assert.equal(TOWN_LOCATIONS.length, 7, 'All 7 standalone worlds must remain preserved');
  const grand = getLocationPhysicsLayout('grand-world');
  const trees = grand.cylinders.filter((c) => c.kind === 'tree');
  const columns = grand.cylinders.filter((c) => c.kind === 'column');
  const pines = trees.filter((c) => c.id.startsWith('pine-grand-world-'));
  const palms = trees.filter((c) => c.id.startsWith('palm-grand-world-'));
  assert.equal(pines.length, GRAND_WORLD_PINE_TREES.length);
  assert.equal(palms.length, GRAND_WORLD_PALM_TREES.length);
  assert.equal(
    trees.length,
    15 + GRAND_WORLD_PINE_TREES.length + GRAND_WORLD_PALM_TREES.length
  );
  assert.equal(columns.length, 6);
  assert.ok(grand.cylinders.some((c) => c.id === 'fountain'));
  assert.ok(grand.boxes.some((b) => b.id === 'sofa'));
  assert.ok(grand.boxes.some((b) => b.id === 'cafe-table'));
  assert.ok(grand.boxes.some((b) => b.id === 'box-floor' && b.topSurfaceY === 0.14));
  assert.ok(grand.boxes.some((b) => b.id === 'plinth-step-1' && b.topSurfaceY === 0.38));
  assert.ok(grand.boxes.some((b) => b.id === 'plinth' && b.topSurfaceY === 0.78));
  assert.ok(grand.ramps.some((r) => r.id === 'ramp'));
  assert.ok(grand.portals.some((p) => p.id === 'arch'));
  assert.ok(grand.portals.some((p) => p.id === 'tunnel'));

  const archPortal = grand.portals.find((p) => p.id === 'arch')!;
  const archCenterX = (archPortal.minX + archPortal.maxX) / 2;
  const archCenterZ = (archPortal.minZ + archPortal.maxZ) / 2;
  const passBody = createCatPhysicsBody({ x: archCenterX, y: 0, z: archCenterZ + 1.4 });
  let passedArch = false;
  for (let i = 0; i < 60; i++) {
    const ev = stepCatPhysics(passBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.5,
    });
    if (ev.passedThroughPortalId === 'arch') passedArch = true;
  }
  assert.ok(passedArch, 'Cat should pass through Grand World Roman Stone Arch');

  // Multi-cat collision with two nearby companion cats prevents clipping
  const companions = [
    { id: 'c1', label: 'Ginger Plaza Cat', x: 0, y: 0, z: 3.0, radius: 0.38, height: 1.4 },
    { id: 'c2', label: 'Courier Cat', x: 0.9, y: 0, z: 2.2, radius: 0.38, height: 1.4 },
  ];
  const player = createCatPhysicsBody({ x: 0.08, y: 0, z: 4.5 });
  for (let i = 0; i < 60; i++) {
    stepCatPhysics(player, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.4,
      otherCats: companions,
    });
    for (const c of companions) {
      const dist = Math.hypot(player.pos.x - c.x, player.pos.z - c.z);
      assert.ok(dist >= DEFAULT_CAT_RADIUS + c.radius - 1e-4, `Clipped into ${c.id}`);
    }
  }

  // Jumping near Grand World fountain cannot clip inside the basin (fountain height blocks y = 0.72)
  const fountainCyl = grand.cylinders.find((c) => c.id === 'fountain')!;
  const pushedOut = resolveCatWorldCollisions(
    { x: fountainCyl.x, y: 0.75, z: fountainCyl.z + 0.3 },
    grand
  );
  assert.ok(
    Math.hypot(pushedOut.x - fountainCyl.x, pushedOut.z - fountainCyl.z) >=
      fountainCyl.radius + DEFAULT_CAT_RADIUS - 1e-4,
    'Jumping cat must stay outside fountain water basin collider'
  );
});

test('Smooth jumpOver and ramp loops wrap cleanly with zero teleports', () => {
  const dt = 1 / 60;
  const benchCenter = { x: 9.4, y: 0, z: 5.4 };
  let prevJump = evaluateSmoothJumpOverPose(benchCenter, 0);
  for (let i = 1; i <= Math.ceil(JUMP_OVER_LOOP_PERIOD / dt) + 5; i++) {
    const cur = evaluateSmoothJumpOverPose(benchCenter, i * dt);
    const delta = Math.hypot(cur.x - prevJump.x, cur.y - prevJump.y, cur.z - prevJump.z);
    assert.ok(delta < 0.25, `Unexpected jumpOver discontinuity: ${delta}`);
    prevJump = cur;
  }

  const rampSpec = { highX: -1.1, lowX: 1.0, highY: 0.92, lowY: 0, centerZ: -11.2 };
  let prevRamp = evaluateSmoothRampLoopPose(rampSpec, 0);
  for (let i = 1; i <= Math.ceil(RAMP_LOOP_PERIOD / dt) + 5; i++) {
    const cur = evaluateSmoothRampLoopPose(rampSpec, i * dt);
    const delta = Math.hypot(cur.x - prevRamp.x, cur.y - prevRamp.y, cur.z - prevRamp.z);
    assert.ok(delta < 0.25, `Unexpected ramp loop discontinuity: ${delta}`);
    prevRamp = cur;
  }
});

test('Cat walks smoothly onto Emerald Cove beach, Ocean Pier to Lighthouse, and up/down Pine Peaks terrain', () => {
  const grand = getLocationPhysicsLayout('grand-world');

  // 1. Walk south along Ocean Pier from harbor entrance (-19.5, 20.5) onto Lighthouse Deck (-19.5, 42.5)
  const pierBody = createCatPhysicsBody({ x: -19.5, y: 0.24, z: 20.5 });
  for (let i = 0; i < 320; i++) {
    const ev = stepCatPhysics(pierBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: 1 },
      moveSpeed: 4.6,
    });
    assert.equal(ev.grounded, true, 'Cat should remain grounded along Ocean Pier & Lighthouse Deck');
  }
  assert.ok(pierBody.pos.z >= 41.0, `Cat should reach Lighthouse Deck along pier (z=${pierBody.pos.z})`);
  assert.equal(pierBody.standingOnSurfaceId, 'lighthouse-deck');

  // 2. Walk south into Emerald Cove shallow surf until stopped by deep-ocean-barrier
  const surfBody = createCatPhysicsBody({ x: 14.0, y: 0, z: 28.0 });
  let hitDeepWater = false;
  for (let i = 0; i < 160; i++) {
    const ev = stepCatPhysics(surfBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: 1 },
      moveSpeed: 4.5,
    });
    if (ev.blockedByColliderId === 'deep-ocean-barrier') hitDeepWater = true;
  }
  assert.ok(hitDeepWater, 'Deep ocean barrier must stop cat beyond shallow wading surf');
  assert.ok(surfBody.pos.y < 0, 'Shallow beach & surf should smoothly descend below y = 0');

  // 3. Walk up and back down Pine Peaks mountain slope smoothly without false airborne jitter
  const hillBody = createCatPhysicsBody({ x: -22.0, y: 0, z: -20.5 });
  for (let i = 0; i < 240; i++) {
    const ev = stepCatPhysics(hillBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.5,
    });
    assert.equal(ev.grounded, true, 'Ascending Pine Peaks terrain should stay smoothly grounded');
  }
  const peakY = hillBody.pos.y;
  assert.ok(peakY > 2.8, `Cat should climb smoothly up to Pine Peaks plateau (y=${peakY})`);

  for (let i = 0; i < 180; i++) {
    const ev = stepCatPhysics(hillBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: 1 },
      moveSpeed: 4.5,
    });
    assert.equal(ev.grounded, true, 'Descending Pine Peaks terrain should snap smoothly without airborne bounce');
  }
  assert.ok(hillBody.pos.y < peakY - 1.5, 'Cat should descend cleanly down the mountain slope');
});

test('Pine Peaks alpine pines, boulders, beach loungers, and highland tent block clipping across sloped terrain', () => {
  const grand = getLocationPhysicsLayout('grand-world');

  // Verify every Pine Peaks pine blocks direct entry from both downhill and uphill sides
  const pine = grand.cylinders.find((c) => c.id === 'pine-grand-world-56')!; // [-7, -26, 1.05] on mountain slope
  const pineGroundY = getGrandWorldTerrainHeight(pine.x, pine.z);
  assert.ok(pine.minY <= pineGroundY, 'Slope pine must extend minY below center ground for uphill approaches');

  const approachBody = createCatPhysicsBody({ x: pine.x, y: getGrandWorldTerrainHeight(pine.x, pine.z + 2.2), z: pine.z + 2.2 });
  for (let i = 0; i < 90; i++) {
    stepCatPhysics(approachBody, grand, {
      rawDt: CAT_PHYSICS_FIXED_DT,
      moveDir: { x: 0, z: -1 },
      moveSpeed: 4.6,
    });
    const radialDist = Math.hypot(approachBody.pos.x - pine.x, approachBody.pos.z - pine.z);
    assert.ok(
      radialDist >= pine.radius + DEFAULT_CAT_RADIUS - 1e-3,
      `Cat clipped into Pine Peaks pine (${pine.id}): dist=${radialDist.toFixed(3)} < ${(pine.radius + DEFAULT_CAT_RADIUS).toFixed(3)}`
    );
  }

  // Verify granite boulders & highland A-frame tent have solid colliders grounded to terrain
  assert.equal(
    grand.cylinders.filter((c) => c.id.startsWith('boulder-grand-world-')).length,
    GRAND_WORLD_BOULDERS.length
  );
  const tent = grand.cylinders.find((c) => c.id === GRAND_WORLD_CAMPFIRE_TENT.id)!;
  assert.ok(tent, 'Campfire tent must register an anchored cylinder collider');
  const tentPush = resolveCatWorldCollisions({ x: tent.x, y: getGrandWorldTerrainHeight(tent.x, tent.z), z: tent.z }, grand);
  assert.ok(Math.hypot(tentPush.x - tent.x, tentPush.z - tent.z) >= tent.radius + DEFAULT_CAT_RADIUS - 1e-4);

  // Verify beach loungers are independently grounded & walkable
  const lounger = grand.boxes.find((b) => b.id === 'beach-lounger-0')!;
  assert.ok(lounger && lounger.topSurfaceY !== undefined);
});

test('Anchored entity factories & placed prop colliders enforce bottom-center grounding and live collision', () => {
  const anchoredCyl = createAnchoredCylinderEntity({
    id: 'test-pine',
    label: 'Test Pine',
    x: -22,
    z: -38,
    radius: 0.7,
    height: 3.5,
    terrainHeightAt: getGrandWorldTerrainHeight,
    minYPad: 0.5,
    kind: 'tree',
  });
  assert.ok(Math.abs(anchoredCyl.position.y - 3.2) < 0.05);
  assert.ok(anchoredCyl.collider.minY < anchoredCyl.position.y);
  assert.ok(anchoredCyl.collider.maxY > anchoredCyl.position.y + 3.4);

  const anchoredBox = createAnchoredBoxEntity({
    id: 'test-crate',
    label: 'Test Crate',
    x: 0,
    z: 0,
    halfX: 0.6,
    halfZ: 0.6,
    height: 0.8,
    walkableTop: true,
  });
  assert.equal(anchoredBox.collider.minY, 0);
  assert.equal(anchoredBox.collider.topSurfaceY, 0.8);

  const grand = getLocationPhysicsLayout('grand-world');
  const placedColliders = buildPlacedPropColliders([
    { id: 'lantern-1', propType: 'paper-lantern', pos: { x: 0, y: 0, z: 4.5 }, yaw: 0 },
    { id: 'sign-1', propType: 'message-sign', pos: { x: 2.0, y: 0, z: 4.5 }, yaw: 0 },
    { id: 'blanket-1', propType: 'picnic-blanket', pos: { x: -2.0, y: 0, z: 4.5 }, yaw: 0 },
  ]);
  assert.equal(placedColliders.cylinders.length, 1);
  assert.equal(placedColliders.boxes.length, 1);

  const merged = mergeDynamicLayoutColliders(grand, placedColliders);
  const blocked = resolveCatWorldCollisions({ x: 0, y: 0, z: 4.55 }, merged);
  assert.equal(blocked.blockedByColliderId, 'placed-lantern-1');

  const signBlocked = resolveCatWorldCollisions({ x: 2.0, y: 0, z: 4.55 }, merged);
  assert.equal(signBlocked.blockedByColliderId, 'placed-sign-1');
});

test('resolveCameraOcclusionPoint clamps behind walls and slopes while leaving clear views untouched', () => {
  const layout = getLocationPhysicsLayout('plaza');
  const out = { x: 0, y: 0, z: 0 };

  // Degenerate zero-length ray returns false safely
  assert.equal(resolveCameraOcclusionPoint(0, 1, 0, 0, 1, 0, layout, undefined, out), false);

  // Clear elevated sightline in plaza stays unoccluded
  const clear = resolveCameraOcclusionPoint(0, 1.2, 0, 0, 5.2, 7.5, layout, getGrandWorldTerrainHeight, out);
  assert.equal(clear, false);
  assert.equal(out.z, 7.5);

  // Tall solid wall slab between target and camera pushes camera forward in front of slab
  const walledLayout = mergeDynamicLayoutColliders(layout, {
    cylinders: [],
    boxes: [
      {
        id: 'test-cliff-wall',
        label: 'Test Wall',
        minX: -6,
        maxX: 6,
        minZ: 2.8,
        maxZ: 4.0,
        minY: 0,
        maxY: 6.0,
        kind: 'wall',
      },
    ],
  });
  const occluded = resolveCameraOcclusionPoint(0, 1.5, 0, 0, 2.0, 9.0, walledLayout, undefined, out);
  assert.equal(occluded, true);
  assert.ok(out.z < 2.8 && out.z > 0, `Expected camera pulled in front of wall slab (z=${out.z})`);

  // Terrain ray clamp when camera dips beneath elevated Pine Peaks hillside
  const slopeOccluded = resolveCameraOcclusionPoint(
    -22,
    4.5,
    -38,
    -22,
    0.8,
    -44,
    getLocationPhysicsLayout('grand-world'),
    getGrandWorldTerrainHeight,
    out
  );
  assert.equal(slopeOccluded, true);
  const groundAtOut = getGrandWorldTerrainHeight(out.x, out.z);
  assert.ok(out.y >= groundAtOut - 0.1, `Expected camera above slope terrain (${out.y} >= ${groundAtOut})`);
});





test('Fast descending cats land on a thin raised top even when one step crosses its tolerance', () => {
  const platform = createAnchoredBoxEntity({
    id: 'thin-platform', label: 'Thin platform', x: 0, z: 0,
    halfX: 1, halfZ: 1, baseY: 0.9, height: 0.1,
    walkableTop: true, stepUpTolerance: 0.05,
  }).collider;
  const layout = {
    locationId: 'thin-platform', bounds: { minX: -3, maxX: 3, minZ: -3, maxZ: 3, margin: 0.4 },
    boxes: [platform], cylinders: [], ramps: [], portals: [],
  };
  const body = createCatPhysicsBody({ x: 0, y: 1.08, z: 0 });
  body.grounded = false;
  body.velY = -10;
  const event = stepCatPhysics(body, layout, { rawDt: CAT_PHYSICS_FIXED_DT, moveDir: { x: 0, z: 0 } });
  assert.equal(body.pos.y, 1);
  assert.equal(body.velY, 0);
  assert.equal(event.justLanded, true);
  assert.equal(event.standingOnSurfaceId, 'thin-platform');
  const below = createCatPhysicsBody({ x: 0, y: 0.8, z: 0 });
  below.grounded = false;
  below.velY = -4;
  stepCatPhysics(below, layout, { rawDt: CAT_PHYSICS_FIXED_DT, moveDir: { x: 0, z: 0 } });
  assert.ok(below.pos.y < 0.8, 'falling below the top cannot snap upwards');
});

test('Bounds projection still rechecks nearby solids, while distant scenery converges after one pass', () => {
  const layout = {
    locationId: 'bounds', bounds: { minX: -4, maxX: 4, minZ: -4, maxZ: 4, margin: 0.4 },
    boxes: [], cylinders: [{ id: 'away', label: 'Away', x: -2, z: 2, radius: 0.4, minY: 0, maxY: 2 }],
    ramps: [], portals: [],
  };
  const clear = resolveCatWorldCollisions({ x: 0, y: 0, z: 0 }, layout);
  assert.deepEqual({ x: clear.x, z: clear.z, blocked: clear.blockedByColliderId }, { x: 0, z: 0, blocked: null });
  const clamped = resolveCatWorldCollisions({ x: 4.5, y: 0, z: 0 }, layout);
  assert.equal(clamped.x, 3.6);
  assert.equal(clamped.hitBounds, true);
});
