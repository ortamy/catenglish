import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildSafeIslandNpcPatrolWaypoints,
  evaluateIslandNpcGesture,
  getIslandNpcLivingProfile,
  getOrderedArchipelagoActivityMatrices,
  type IslandNpcGestureSample,
  type IslandNpcLivingAction,
} from './archipelagoLivingEngine.ts';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  getArchipelagoShoreRadiusAtAngle,
} from './meowlandArchipelagoEngine.ts';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import { getArchipelagoIslandPhysicsLayout } from './meowlandArchipelagoEngine.ts';

describe('archipelagoLivingEngine', () => {
  it('orders all 8 offshore islands A1–C2 with at least 3 distinct activities per island', () => {
    const matrices = getOrderedArchipelagoActivityMatrices();
    assert.equal(matrices.length, ARCHIPELAGO_OFFSHORE_IDS.length);

    for (let i = 0; i < matrices.length; i++) {
      const m = matrices[i];
      assert.equal(m.progressionOrder, i + 1);
      assert.ok(m.activities.length >= 3, `${m.islandId} must have >=3 activities`);
      const uniqueIds = new Set(m.activities.map((a) => a.id));
      assert.equal(uniqueIds.size, m.activities.length, `${m.islandId} activity IDs must be unique`);
      assert.ok(m.estimatedMinutes >= 3);
      assert.ok(m.climateLabel.length > 0);
    }

    assert.equal(matrices[0].islandId, 'lantern-cove');
    assert.equal(matrices[matrices.length - 1].islandId, 'aurora-citadel');
    assert.ok(
      matrices.find((m) => m.islandId === 'compass-atoll')!.activities.some((a) => a.kind === 'lost-compass')
    );
  });

  it('produces grounded, finite, collider-safe patrol waypoints for all 24 offshore island NPCs', () => {
    let totalNpcs = 0;
    const seenActions = new Set<IslandNpcLivingAction>();

    for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
      const island = getArchipelagoIslandSpec(islandId);
      const layout = getArchipelagoIslandPhysicsLayout(islandId);
      for (let i = 0; i < island.npcs.length; i++) {
        const npc = island.npcs[i];
        totalNpcs += 1;
        const profile = getIslandNpcLivingProfile(islandId, npc, i);
        assert.equal(profile.isNpc, true);
        assert.ok(profile.waypoints.length >= 1);
        seenActions.add(profile.action);

        for (const wp of profile.waypoints) {
          assert.ok(Number.isFinite(wp.x) && Number.isFinite(wp.y) && Number.isFinite(wp.z));
          const terrainY = getArchipelagoIslandTerrainHeight(islandId, wp.x, wp.z);
          assert.ok(wp.y >= terrainY - 0.05, `${npc.id} waypoint must stay grounded`);
          assert.ok(wp.y >= 0.16, `${npc.id} waypoint must stay above water`);

          const radial = Math.hypot(wp.x - island.center.x, wp.z - island.center.z);
          const shoreR = getArchipelagoShoreRadiusAtAngle(
            island,
            wp.x - island.center.x,
            wp.z - island.center.z
          );
          assert.ok(radial <= shoreR, `${npc.id} waypoint must stay inside island shore`);

          const resolved = resolveCatWorldCollisions(wp, layout, { catRadius: 0.36 });
          assert.ok(
            Math.hypot(resolved.x - wp.x, resolved.z - wp.z) <= 0.45,
            `${npc.id} waypoint must not sit deep inside a solid collider`
          );
        }

        // Also sanity-check direct builder helper matches
        const rebuilt = buildSafeIslandNpcPatrolWaypoints(islandId, npc, profile.patrolRadius);
        assert.equal(rebuilt.length, profile.waypoints.length);
      }
    }

    assert.equal(totalNpcs, 24);
    assert.ok(seenActions.size >= 6, `expected diverse biome gestures, got ${seenActions.size}`);
  });

  it('evaluates zero-alloc distinct gestures and neutralizes cleanly under reducedMotion', () => {
    const out: IslandNpcGestureSample = {
      headPitch: 0,
      headRoll: 0,
      leftArmX: 0,
      rightArmX: 0,
      rightArmZ: 0,
      bodyBobY: 0,
      tailYaw: 0,
    };

    const actions: IslandNpcLivingAction[] = [
      'lantern-check',
      'map-survey',
      'spice-wave',
      'shell-inspect',
      'telescope-scan',
      'citrus-tend',
      'hearth-warm',
      'star-observe',
    ];

    const signatures = new Set<string>();
    for (const action of actions) {
      const sameRef = evaluateIslandNpcGesture(action, 1.2, 0.4, false, out);
      assert.equal(sameRef, out);
      signatures.add(
        `${out.headPitch.toFixed(2)}:${out.leftArmX.toFixed(2)}:${out.rightArmX.toFixed(2)}:${out.rightArmZ.toFixed(2)}`
      );

      evaluateIslandNpcGesture(action, 1.2, 0.4, true, out);
      assert.equal(out.headPitch, 0);
      assert.equal(out.headRoll, 0);
      assert.equal(out.leftArmX, 0);
      assert.equal(out.rightArmX, 0);
      assert.equal(out.rightArmZ, 0);
      assert.equal(out.bodyBobY, 0);
      assert.equal(out.tailYaw, 0.08);
    }

    assert.equal(signatures.size, actions.length, 'every living action must have a distinct pose');
  });
});
