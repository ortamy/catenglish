import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import {
  getGrandWorldDistrictAt,
  getLocationPhysicsLayout,
  GRAND_WORLD_SPEC,
} from './catTownWorld.ts';
import { MEOWLAND_ARCHIPELAGO_ISLANDS } from './meowlandArchipelagoEngine.ts';
import { MEOWLAND_ITEMS } from './meowlandInventoryEngine.ts';
import {
  getFavoriteItemLabel,
  getNpcDialogueProfile,
  MEOWLAND_NPC_PROFILES,
} from './meowlandNpcDialogues.ts';
import {
  collectScavengerTrinket,
  createInitialScavengerState,
  findNearestUnfoundTrinket,
  getCompassBearingHint,
  MEOWLAND_SCAVENGER_TRINKETS,
  SCAVENGER_COMPLETION_BONUS,
} from './meowlandScavengerEngine.ts';

test('all 10 Meowland Scavenger trinkets clear solid colliders and match biome grounding', () => {
  const layout = getLocationPhysicsLayout('grand-world');
  const seenIds = new Set<string>();
  const districtsCovered = new Set<string>();

  for (const trinket of MEOWLAND_SCAVENGER_TRINKETS) {
    assert.ok(!seenIds.has(trinket.id), `Duplicate trinket id ${trinket.id}`);
    seenIds.add(trinket.id);
    districtsCovered.add(trinket.districtId);

    const dist = getGrandWorldDistrictAt(trinket.pos);
    assert.equal(
      dist.id,
      trinket.districtId,
      `Trinket ${trinket.id} district ${dist.id} should match ${trinket.districtId}`
    );

    const resolved = resolveCatWorldCollisions(trinket.pos, layout);
    const horizontalShift = Math.hypot(
      resolved.x - trinket.pos.x,
      resolved.z - trinket.pos.z
    );
    assert.ok(
      horizontalShift < 0.02,
      `Trinket ${trinket.id} collides with solid obstacle (shift=${horizontalShift.toFixed(3)}m)`
    );
  }

  assert.equal(MEOWLAND_SCAVENGER_TRINKETS.length, 10);
  assert.equal(districtsCovered.size, 7, 'Scavenger hunt must cover all 7 biomes/districts');
});

test('collectScavengerTrinket awards per-trinket rewards, completion bonus, and prevents double-claims', () => {
  let state = createInitialScavengerState();
  assert.equal(state.foundTrinketIds.length, 0);
  assert.equal(state.activeHintTrinketId, MEOWLAND_SCAVENGER_TRINKETS[0].id);

  // Collect first trinket
  const first = collectScavengerTrinket(state, MEOWLAND_SCAVENGER_TRINKETS[0].id);
  assert.equal(first.newlyFound, true);
  assert.equal(first.completedAllNow, false);
  assert.equal(first.coinsAwarded, MEOWLAND_SCAVENGER_TRINKETS[0].coinReward);
  assert.equal(first.nextState.activeHintTrinketId, MEOWLAND_SCAVENGER_TRINKETS[1].id);
  state = first.nextState;

  // Duplicate collect yields 0 rewards
  const dup = collectScavengerTrinket(state, MEOWLAND_SCAVENGER_TRINKETS[0].id);
  assert.equal(dup.newlyFound, false);
  assert.equal(dup.coinsAwarded, 0);

  // Collect remaining trinkets up to 10/10
  let lastResult = first;
  for (let i = 1; i < MEOWLAND_SCAVENGER_TRINKETS.length; i++) {
    lastResult = collectScavengerTrinket(state, MEOWLAND_SCAVENGER_TRINKETS[i].id);
    state = lastResult.nextState;
  }

  assert.equal(state.foundTrinketIds.length, MEOWLAND_SCAVENGER_TRINKETS.length);
  assert.equal(state.completedAllBonusClaimed, true);
  assert.equal(lastResult.completedAllNow, true);
  assert.equal(
    lastResult.coinsAwarded,
    MEOWLAND_SCAVENGER_TRINKETS[MEOWLAND_SCAVENGER_TRINKETS.length - 1].coinReward +
      SCAVENGER_COMPLETION_BONUS.coins
  );
  assert.equal(lastResult.nextState.activeHintTrinketId, null);
});

test('findNearestUnfoundTrinket and getCompassBearingHint guide players accurately', () => {
  const target = MEOWLAND_SCAVENGER_TRINKETS[0];
  const near = findNearestUnfoundTrinket(
    { x: target.pos.x + 0.4, y: target.pos.y, z: target.pos.z - 0.3 },
    [],
    1.5
  );
  assert.equal(near?.id, target.id);

  const ignoredWhenFound = findNearestUnfoundTrinket(target.pos, [target.id], 1.5);
  assert.notEqual(ignoredWhenFound?.id, target.id);

  const hint = getCompassBearingHint({ x: 0, y: 0, z: 0 }, { x: 26.8, y: 4.5, z: -39.4 });
  assert.ok(hint.includes('north-east'));
  assert.ok(hint.includes('Pine Peaks'));
});

test('all NPC dialogue profiles reference valid hotspots, items, and 2-choice roleplay tips', () => {
  const validHotspotIds = new Set([
    ...GRAND_WORLD_SPEC.hotspots.map((h) => h.id),
    ...MEOWLAND_ARCHIPELAGO_ISLANDS.flatMap((island) =>
      island.npcs.map((npc) => npc.hotspotId)
    ),
  ]);
  const validItemIds = new Set(MEOWLAND_ITEMS.map((i) => i.id));

  for (const [hsId, profile] of Object.entries(MEOWLAND_NPC_PROFILES)) {
    assert.ok(
      validHotspotIds.has(hsId),
      `Profile ${hsId} must exist in GRAND_WORLD_SPEC.hotspots or MEOWLAND_ARCHIPELAGO_ISLANDS.npcs`
    );
    assert.ok(
      validItemIds.has(profile.favoriteItemId),
      `Profile ${hsId} favoriteItemId "${profile.favoriteItemId}" invalid`
    );
    assert.equal(profile.choices.length, 2);
    for (const ch of profile.choices) {
      assert.ok(ch.label.length >= 6);
      assert.ok(ch.replyText.length >= 12);
      assert.ok(ch.vocabTip.length >= 10);
      assert.ok(ch.coinReward > 0 && ch.xpReward > 0);
    }
    assert.ok(getFavoriteItemLabel(profile.favoriteItemId).length > 0);
  }

  const fallback = getNpcDialogueProfile('non-existent', 'Tester', 'Hello!');
  assert.equal(fallback.npcName, 'Tester');
  assert.equal(fallback.choices.length, 2);
});
