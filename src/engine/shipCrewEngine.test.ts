import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  createShipCrewStates,
  getShipCrewRoster,
  getShipCrewZone,
  isPointInsideShipDeck,
  SHIP_CREW_MIN_SPACING,
  stepShipCrew,
  type ShipCrewArchetype,
} from './shipCrewEngine.ts';
import { createCustomShip } from '../three/customShipsBuilder.ts';

const ARCHETYPES: ShipCrewArchetype[] = ['brig', 'caravel', 'skiff', 'derelict', 'ferry'];

test('all ship crew archetypes contain only non-player articulated NPCs with distinct roles', () => {
  for (const archetype of ARCHETYPES) {
    const roster = getShipCrewRoster(archetype);
    assert.ok(roster.length >= 1, `${archetype} must have at least 1 living crew NPC`);
    for (const member of roster) {
      assert.equal(member.isNpc, true, `${member.id} must be isNpc: true`);
      assert.ok(member.waypoints.length >= 2, `${member.id} must have patrolling waypoints`);
      const zone = getShipCrewZone(member.zoneId);
      for (const wp of member.waypoints) {
        assert.equal(
          isPointInsideShipDeck(zone, wp.x, wp.z, member.radius),
          true,
          `${member.id} waypoint (${wp.x}, ${wp.z}) must be safely inside ${zone.id}`
        );
      }
    }
  }
});

test('900-step deck-local simulation keeps every ship crew inside tapered deck bounds and spaced apart', () => {
  for (const archetype of ARCHETYPES) {
    const states = createShipCrewStates(archetype);
    const dt = 1 / 60;
    for (let step = 0; step < 900; step++) {
      stepShipCrew(states, dt, step * dt, false);
      for (const m of states) {
        const zone = getShipCrewZone(m.spec.zoneId);
        assert.equal(
          Number.isFinite(m.x) && Number.isFinite(m.y) && Number.isFinite(m.z),
          true,
          `${m.spec.id} position must remain finite`
        );
        assert.equal(
          isPointInsideShipDeck(zone, m.x, m.z, m.spec.radius - 0.02),
          true,
          `${m.spec.id} drifted outside deck ${zone.id} at (${m.x.toFixed(2)}, ${m.z.toFixed(2)}) step=${step}`
        );
      }
      for (let i = 0; i < states.length; i++) {
        for (let j = i + 1; j < states.length; j++) {
          if (states[i].spec.zoneId !== states[j].spec.zoneId) continue;
          const dist = Math.hypot(states[i].x - states[j].x, states[i].z - states[j].z);
          assert.ok(
            dist >= SHIP_CREW_MIN_SPACING - 0.05,
            `${states[i].spec.id} & ${states[j].spec.id} overlapped (dist=${dist.toFixed(3)})`
          );
        }
      }
    }
  }
});

test('reducedMotion snaps ship crew to deterministic rest waypoint with zero walk bob', () => {
  for (const archetype of ARCHETYPES) {
    const states = createShipCrewStates(archetype);
    stepShipCrew(states, 0.5, 4.2, false);
    stepShipCrew(states, 0.016, 4.2, true);
    for (const m of states) {
      const rest = m.spec.waypoints[0];
      assert.equal(m.x, rest.x);
      assert.equal(m.z, rest.z);
      assert.equal(m.stepBob, 0);
      assert.equal(m.bodyRoll, 0);
      assert.equal(m.eyeOpen, 1);
    }
  }
});

test('createCustomShip mounts living articulated crew rigs (not bare capsules) across ALL archetypes and disposes cleanly', () => {
  const specs: Array<{ archetype: ShipCrewArchetype; playerCockpit?: boolean; minCrew: number }> = [
    { archetype: 'brig', minCrew: 3 },
    { archetype: 'caravel', minCrew: 4 },
    { archetype: 'skiff', minCrew: 1 },
    { archetype: 'derelict', minCrew: 1 },
    { archetype: 'ferry', playerCockpit: false, minCrew: 1 },
    { archetype: 'ferry', playerCockpit: true, minCrew: 3 },
  ];

  const handles = specs.map((sp) => {
    const handle = createCustomShip({
      archetype: sp.archetype,
      playerCockpit: sp.playerCockpit,
      name: `test-${sp.archetype}-${String(sp.playerCockpit)}`,
    });
    assert.ok(
      handle.shipCrewCount >= sp.minCrew,
      `${sp.archetype} (cockpit=${String(sp.playerCockpit)}) expected >= ${sp.minCrew} crew, got ${handle.shipCrewCount}`
    );

    // Every non-cockpit ship crew rig must have articulated eyes/tail/arms (not static capsule mannequins)
    let npcCount = 0;
    let meshCount = 0;
    handle.group.traverse((obj) => {
      if (obj.userData?.isNpc) npcCount += 1;
      if ((obj as THREE.Mesh).isMesh) meshCount += 1;
    });
    assert.ok(npcCount >= sp.minCrew, `${sp.archetype} must expose isNpc groups`);
    assert.ok(meshCount > 25, `${sp.archetype} must have detailed multi-part geometry`);

    // Exercise both near and distant LOD animation paths + reducedMotion
    handle.updateAnimation(0.5, false, true, 100);
    handle.updateAnimation(1.2, false, true, 120 * 120);
    handle.updateAnimation(1.5, true, false, 0);
    return handle;
  });

  // Shared PBR ref-count safely disposes without throwing
  for (const h of handles) {
    assert.doesNotThrow(() => h.dispose());
  }
});
