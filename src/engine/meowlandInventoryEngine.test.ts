import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import {
  createInitialCityQuestState,
  evaluateCityQuestProgress,
  GRAND_WORLD_QUESTS,
} from './grandWorldQuests';
import {
  collectWorldPickup,
  createInitialInventoryState,
  findNearestAvailablePickup,
  findNearestInteractableCat,
  MEOWLAND_WORLD_PICKUPS,
  PICKUP_RESPAWN_MS,
  resolveCatInteractionPrompt,
  validatePropPlacement,
} from './meowlandInventoryEngine';

test('collectWorldPickup increments inventory, starts respawn cooldown, and respawns cleanly', () => {
  const init = createInitialInventoryState();
  const node = MEOWLAND_WORLD_PICKUPS[0];
  const t0 = 1_000_000;

  const first = collectWorldPickup(init, node.id, t0);
  assert.ok(first.item);
  assert.equal(first.item?.id, node.itemId);
  assert.equal(
    first.state.ownedItemCounts[node.itemId],
    init.ownedItemCounts[node.itemId] + 1
  );

  // Immediately blocked during respawn window
  const blocked = collectWorldPickup(first.state, node.id, t0 + 5_000);
  assert.equal(blocked.item, null);

  // Available again after PICKUP_RESPAWN_MS
  const respawned = collectWorldPickup(first.state, node.id, t0 + PICKUP_RESPAWN_MS + 10);
  assert.ok(respawned.item);

  const nearNode = findNearestAvailablePickup(node.pos, init, t0);
  assert.equal(nearNode?.id, node.id);
});

test('resolveCatInteractionPrompt produces contextual item actions and high-paw fallback', () => {
  const target = {
    id: 'friend-1',
    name: 'MochiFriend',
    kind: 'friend' as const,
    pos: { x: 2, y: 0, z: 3 },
  };

  const withBrush = resolveCatInteractionPrompt('soft-brush', target);
  assert.equal(withBrush.verb, 'brush');
  assert.match(withBrush.buttonText, /\[E\]/);
  assert.equal(withBrush.fxKind, 'hearts');

  const emptyPaw = resolveCatInteractionPrompt(null, target);
  assert.equal(emptyPaw.verb, 'greet');
  assert.match(emptyPaw.buttonText, /High-Paw MochiFriend \[E\]/);

  const found = findNearestInteractableCat({ x: 2.5, y: 0, z: 3.1 }, [], [target]);
  assert.equal(found?.target.id, 'friend-1');
});

test('validatePropPlacement blocks harbor water edge, obstacles, and overlaps while allowing clear plaza patches', () => {
  const onOpenPlaza = validatePropPlacement({
    playerPos: { x: 2.5, y: 0, z: 4.0 },
    playerYaw: 0,
    propType: 'message-sign',
    locationId: 'grand-world',
    existingProps: [],
    customText: '  <b>Welcome   Friends!</b>  ',
  });
  assert.equal(onOpenPlaza.ok, true);
  if (onOpenPlaza.ok) {
    assert.equal(onOpenPlaza.sanitizedText, 'bWelcome Friends!/b');
  }

  // Harbor edge blocked
  const nearWater = validatePropPlacement({
    playerPos: { x: -10, y: 0, z: 19.6 },
    playerYaw: 0,
    propType: 'picnic-blanket',
    locationId: 'grand-world',
    existingProps: [],
  });
  assert.equal(nearWater.ok, false);

  // Overlapping prop blocked
  if (onOpenPlaza.ok) {
    const overlap = validatePropPlacement({
      playerPos: { x: 2.5, y: 0, z: 4.0 },
      playerYaw: 0,
      propType: 'cozy-cushion',
      locationId: 'grand-world',
      existingProps: [
        {
          id: 'p1',
          propType: 'message-sign',
          pos: onOpenPlaza.pos,
          yaw: 0,
        },
      ],
    });
    assert.equal(overlap.ok, false);
  }
});

test('all Meowland A1-C2 quests map to valid curriculum lessons and evaluate interaction/quickCheck progress', () => {
  const lessonIds = new Set(CURRICULUM_LESSONS.map((l) => l.id));
  assert.ok(GRAND_WORLD_QUESTS.length >= 7);
  const levels = new Set(GRAND_WORLD_QUESTS.map((q) => q.level));
  for (const lvl of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
    assert.equal(levels.has(lvl), true, `Missing quest tier ${lvl}`);
  }
  for (const q of GRAND_WORLD_QUESTS) {
    assert.equal(lessonIds.has(q.lessonId), true, `Quest ${q.id} lessonId ${q.lessonId} must exist`);
  }

  let qState = createInitialCityQuestState();
  // Complete C2 subjunctive quest via chalkboard sign placement + C2 quickCheck
  const step1 = evaluateCityQuestProgress(qState, { placedPropType: 'message-sign' });
  qState = step1.next;
  const c2Win = evaluateCityQuestProgress(qState, { completedCheckId: 'chk-c2-subjunctive' });
  assert.equal(c2Win.newlyCompletedQuests.some((q) => q.level === 'C2'), true);
});
