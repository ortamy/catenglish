import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFerryCrewJointPose,
  createFerryCrewSimulation,
  evaluateFerryCrewPose,
  FERRY_CREW_RADIUS,
  FERRY_CREW_SPECS,
  FERRY_DECK_MAX_Z,
  FERRY_DECK_MIN_Z,
  FERRY_DECK_OBSTACLES,
  FERRY_DECK_TOP_Y,
  FERRY_MIN_CREW_SPACING,
  getFerryDeckHalfBeamAtZ,
  stepFerryCrewSimulation,
} from './ferryCrewEngine.ts';
import { createCustomShip } from '../three/customShipsBuilder.ts';

function assertDeckClear(x: number, z: number, label: string): void {
  assert.ok(z >= FERRY_DECK_MIN_Z + FERRY_CREW_RADIUS - 1e-6, `${label}: Z behind stern (${z})`);
  assert.ok(z <= FERRY_DECK_MAX_Z - FERRY_CREW_RADIUS + 1e-6, `${label}: Z past bow (${z})`);
  const maxHalfX = getFerryDeckHalfBeamAtZ(z) - FERRY_CREW_RADIUS;
  assert.ok(Math.abs(x) <= maxHalfX + 1e-6, `${label}: X outside rails (${x} vs ±${maxHalfX})`);

  for (const ob of FERRY_DECK_OBSTACLES) {
    if (ob.kind === 'cylinder') {
      const d = Math.hypot(x - ob.x, z - ob.z);
      assert.ok(
        d >= ob.radius + FERRY_CREW_RADIUS - 1e-5,
        `${label}: overlaps cylinder ${ob.id} (dist=${d})`
      );
    } else {
      const cx = Math.max(ob.minX, Math.min(ob.maxX, x));
      const cz = Math.max(ob.minZ, Math.min(ob.maxZ, z));
      const d = Math.hypot(x - cx, z - cz);
      assert.ok(d >= FERRY_CREW_RADIUS - 1e-5, `${label}: overlaps box ${ob.id} (dist=${d})`);
    }
  }
}

test('all ferry crew specs are NPCs with collision-free waypoints and distinct roles', () => {
  assert.equal(FERRY_CREW_SPECS.length, 3);
  for (const spec of FERRY_CREW_SPECS) {
    assert.equal(spec.isNpc, true, `${spec.id} must be explicitly marked NPC`);
    assert.ok(spec.waypoints.length >= 2, `${spec.id} needs patrol waypoints`);
    for (let i = 0; i < spec.waypoints.length; i++) {
      const wp = spec.waypoints[i];
      assertDeckClear(wp.x, wp.z, `${spec.id} wp${i}`);
    }
  }
});

test('ferry crew simulation keeps feet grounded, clear of player cockpit, obstacles, rails, and each other', () => {
  const sim = createFerryCrewSimulation();
  const seenModes = new Set<string>();
  const seenActions = new Set<string>();

  for (let step = 0; step < 900; step++) {
    const elapsed = step * 0.05;
    stepFerryCrewSimulation(sim, elapsed, false);

    for (let i = 0; i < sim.members.length; i++) {
      const m = sim.members[i];
      assert.equal(m.y, FERRY_DECK_TOP_Y, 'crew feet must stay flush on ferry deck top');
      assert.ok(Number.isFinite(m.x) && Number.isFinite(m.z) && Number.isFinite(m.yaw));
      assertDeckClear(m.x, m.z, `step ${step} ${FERRY_CREW_SPECS[i].id}`);
      seenModes.add(m.mode);
      if (m.activeAction) seenActions.add(m.activeAction);
    }

    // Check pairwise spacing so crew never walk through each other
    for (let i = 0; i < sim.members.length; i++) {
      for (let j = i + 1; j < sim.members.length; j++) {
        const a = sim.members[i];
        const b = sim.members[j];
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        assert.ok(
          d >= FERRY_MIN_CREW_SPACING - 1e-3,
          `step ${step}: crew ${i}/${j} overlapped (dist=${d})`
        );
      }
    }
  }

  assert.ok(seenModes.has('walking'), 'crew should walk smoothly between waypoints');
  assert.ok(seenModes.has('acting'), 'crew should dwell and perform deck actions');
  assert.ok(seenActions.has('fish-over-rail'));
  assert.ok(seenActions.has('yawn'));
  assert.ok(seenActions.has('read-map'));
  assert.ok(seenActions.has('yarn-play'));
});

test('reducedMotion snaps ferry crew to resting waypoints with zero velocity and neutral oscillation', () => {
  const sim = createFerryCrewSimulation();
  stepFerryCrewSimulation(sim, 12.5, false);
  stepFerryCrewSimulation(sim, 12.6, true);
  const pose = createFerryCrewJointPose();

  for (let i = 0; i < sim.members.length; i++) {
    const m = sim.members[i];
    const wp0 = FERRY_CREW_SPECS[i].waypoints[0];
    assert.equal(m.x, wp0.x);
    assert.equal(m.z, wp0.z);
    assert.equal(m.speed, 0);
    assert.equal(m.mode, 'idle');
    evaluateFerryCrewPose(m, 99.0, FERRY_CREW_SPECS[i].phase, true, pose);
    assert.equal(pose.bodyOffsetY, 0);
    assert.equal(pose.tailRotY, 0);
    assert.equal(pose.leftLegX, 0);
  }
});

test('each ferry crew action produces distinct readable joint and prop poses', () => {
  const sim = createFerryCrewSimulation();
  const pose = createFerryCrewJointPose();

  const sampleAction = (action: 'fish-over-rail' | 'yawn' | 'read-map' | 'yarn-play', t: number) => {
    const m = sim.members[0];
    m.mode = 'acting';
    m.activeAction = action;
    m.actionTime = t;
    return evaluateFerryCrewPose(m, t, 0, false, pose);
  };

  const fish = { ...sampleAction('fish-over-rail', 3.5) };
  assert.equal(fish.showRod, true);
  assert.equal(fish.showMap, false);
  assert.equal(fish.showYarn, false);

  const yawn = { ...sampleAction('yawn', 1.6) };
  assert.ok(yawn.eyeScaleY < 0.4, 'yawn should nearly close eyes');
  assert.ok(yawn.earDroopZ > 0.2, 'yawn should droop ears');
  assert.ok(yawn.headRotX < -0.2, 'yawn should tilt head back');

  const map = { ...sampleAction('read-map', 1.2) };
  assert.equal(map.showMap, true);
  assert.equal(map.showRod, false);

  const yarn = { ...sampleAction('yarn-play', 0.5) };
  assert.equal(yarn.showYarn, true);
  assert.ok(yarn.yarnHopY >= 0);
});

test('player ferry mounts living NPC crew cleanly and disposes without leaking', () => {
  const ship = createCustomShip({ archetype: 'ferry', playerCockpit: true });
  const crewGroup = ship.group.getObjectByName('ferry-living-crew');
  assert.ok(crewGroup, 'Lighthouse Port player ferry should mount living crew group');
  assert.ok(crewGroup.getObjectByName('ferry-npc-captain-barnaby'));
  assert.ok(crewGroup.getObjectByName('ferry-npc-mate-pip'));
  assert.ok(crewGroup.getObjectByName('ferry-npc-deckhand-milo'));
  assert.ok(crewGroup.getObjectByName('ferry-deck-yarn-tether'));

  // Animate across live and reduced-motion frames
  ship.updateAnimation(0.5, false, true);
  ship.updateAnimation(2.2, false, false);
  ship.updateAnimation(2.3, true, false);
  ship.dispose();
});
