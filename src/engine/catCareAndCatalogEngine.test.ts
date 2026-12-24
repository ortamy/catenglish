import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CARE_ACTION_COOLDOWNS_MS,
  CARE_COMFORT_BASE,
  CAT_DECOR_CATALOG,
  CAT_EMOTE_CATALOG,
  CAT_STATE_CATALOG,
  CAT_TOY_CATALOG,
  CAT_WISH_CATALOG,
  computeCareStatus,
  grantMeowlandUnlockInProgress,
  LOST_TOY_MICRO_STORIES,
  LOST_TOY_STORY_REWARD_COINS,
  LOST_TOY_STORY_REWARD_XP,
  MAX_LOST_TOY_STORIES_PER_DAY,
  performCatCareNeedInProgress,
  pickNextLostToyStory,
  purchaseEmoteInProgress,
  purchaseOrToggleDecorInProgress,
  purchaseOrToggleStateInProgress,
  purchaseOrToggleToyInProgress,
  purchaseOrToggleWishInProgress,
  resolveEquippedDecorIds,
  resolveLostToyMicroStoryInProgress,
  resolveOwnedEmoteIds,
  resolveOwnedStateIds,
  resolveOwnedWishIds,
  STARTER_EMOTE_ID,
  STARTER_STATE_ID,
  syncShopInventoryToMeowlandState,
} from './catCareAndCatalogEngine';
import { reconcileSyncedProgressWithServer } from './economySecurity';
import { loadInventoryState } from './meowlandInventoryEngine';
import { createInitialProgress } from './progressEngine';
import { mergeUserProgress } from './progressMergeEngine';
import { buildPackTreasureChestObject } from '../three/shopInteractive3D';
import type { CatMaterialLibrary } from '../three/catMaterials';
import { PLATEGA_TARIFFS } from './plategaEngine';

test('toys purchase, toggle active studio toy, and bridge bidirectionally with Meowland', () => {
  let state = { ...createInitialProgress(), coins: 100 };

  const buyYarn = purchaseOrToggleToyInProgress(state, 'yarn-ball');
  assert.equal(buyYarn.purchased, true);
  assert.equal(buyYarn.equipped, true);
  state = buyYarn.nextProgress;
  assert.equal(state.coins, 80);
  assert.equal(state.activeToyId, 'yarn-ball');
  assert.ok(state.ownedToyIds?.includes('yarn-ball'));

  // Toggling owned toy puts it away without charging coins
  const hideYarn = purchaseOrToggleToyInProgress(state, 'yarn-ball');
  assert.equal(hideYarn.purchased, false);
  assert.equal(hideYarn.equipped, false);
  state = hideYarn.nextProgress;
  assert.equal(state.activeToyId, null);
  assert.equal(state.coins, 80);

  // Sync Shop unlocks -> Meowland inventory
  const baseInv = loadInventoryState();
  const syncedInv = syncShopInventoryToMeowlandState(baseInv, state);
  assert.ok((syncedInv.ownedItemCounts['yarn-ball'] ?? 0) >= 1);

  // Grant Meowland pickup/market unlock -> Shop UserProgress
  const syncedBack = grantMeowlandUnlockInProgress(state, {
    itemId: 'snapshot-camera',
    placeableId: 'paper-lantern',
  });
  assert.ok(syncedBack.ownedToyIds?.includes('snapshot-camera'));
  assert.ok(syncedBack.ownedDecorIds?.includes('paper-lantern'));
});

test('emotes include free starter greeting and allow coin unlocks', () => {
  let state = { ...createInitialProgress(), coins: 40 };
  assert.ok(resolveOwnedEmoteIds(state).includes(STARTER_EMOTE_ID));

  const buyDance = purchaseEmoteInProgress(state, 'starry-dance');
  assert.equal(buyDance.purchased, true);
  state = buyDance.nextProgress;
  assert.equal(state.coins, 5);
  assert.ok(resolveOwnedEmoteIds(state).includes('starry-dance'));

  // Starter or owned emote cannot be charged twice
  const repeat = purchaseEmoteInProgress(state, 'starry-dance');
  assert.equal(repeat.purchased, false);
  assert.equal(repeat.nextProgress.coins, 5);
});

test('home decor increases room comfort percentage and toggles placement cleanly', () => {
  let state = { ...createInitialProgress(), coins: 120 };
  const initialStatus = computeCareStatus(state, 1_000_000, '2026-12-19');
  assert.equal(initialStatus.comfortScore, CARE_COMFORT_BASE);

  const buyTree = purchaseOrToggleDecorInProgress(state, 'warm-cat-tree');
  assert.equal(buyTree.purchased, true);
  assert.equal(buyTree.equipped, true);
  state = buyTree.nextProgress;

  const treeSpec = CAT_DECOR_CATALOG.find((d) => d.id === 'warm-cat-tree')!;
  const afterBuy = computeCareStatus(state, 1_000_000, '2026-12-19');
  assert.equal(afterBuy.comfortScore, CARE_COMFORT_BASE + treeSpec.comfortBonus);

  // Toggling off removes it from studio while keeping ownership
  const toggleOff = purchaseOrToggleDecorInProgress(state, 'warm-cat-tree');
  assert.equal(toggleOff.purchased, false);
  assert.equal(toggleOff.equipped, false);
  state = toggleOff.nextProgress;
  assert.ok(state.ownedDecorIds?.includes('warm-cat-tree'));
  assert.deepEqual(resolveEquippedDecorIds(state), []);
});

test('free cat care actions enforce soft cooldowns and award +2 XP with 0 coins', () => {
  const baseCoins = 50;
  let state = { ...createInitialProgress(), coins: baseCoins };
  const t0 = 1_700_000_000_000;

  const feed1 = performCatCareNeedInProgress(state, 'eat', t0, '2026-12-19');
  assert.equal(feed1.performed, true);
  assert.equal(feed1.awardedXp, 2);
  assert.equal(feed1.nextProgress.coins, baseCoins);
  state = feed1.nextProgress;

  // Immediate repeat is blocked by soft cooldown
  const feedTooSoon = performCatCareNeedInProgress(state, 'eat', t0 + 10_000, '2026-12-19');
  assert.equal(feedTooSoon.performed, false);
  assert.ok(feedTooSoon.cooldownRemainingMs > 0);

  // Other needs remain independently ready
  const drink1 = performCatCareNeedInProgress(state, 'drink', t0 + 10_000, '2026-12-19');
  assert.equal(drink1.performed, true);

  // After cooldown elapses, feed is ready again
  const feedAfterCooldown = performCatCareNeedInProgress(
    drink1.nextProgress,
    'eat',
    t0 + CARE_ACTION_COOLDOWNS_MS.eat + 100,
    '2026-12-19'
  );
  assert.equal(feedAfterCooldown.performed, true);
});

test('lost-toy micro-stories stay strictly English and enforce the 3/day coin reward cap', () => {
  let state = { ...createInitialProgress(), coins: 60, xp: 0 };
  const today = '2026-12-19';

  for (const story of LOST_TOY_MICRO_STORIES) {
    assert.ok(/^[A-Za-z0-9\s.,!?'"’\-_:;()]+$/.test(story.storyText));
    assert.ok(/^[A-Za-z0-9\s.,!?'"’\-_:;()]+$/.test(story.question));
  }

  for (let i = 0; i < MAX_LOST_TOY_STORIES_PER_DAY; i++) {
    const active = pickNextLostToyStory(state.catCare!);
    const wrongIdx = (active.correctIndex + 1) % 3;
    const wrongRes = resolveLostToyMicroStoryInProgress(state, active.id, wrongIdx, today);
    assert.equal(wrongRes.correct, false);
    assert.equal(wrongRes.rewardClaimed, false);

    const rightRes = resolveLostToyMicroStoryInProgress(
      state,
      active.id,
      active.correctIndex,
      today
    );
    assert.equal(rightRes.correct, true);
    assert.equal(rightRes.rewardClaimed, true);
    assert.equal(rightRes.awardedXp, LOST_TOY_STORY_REWARD_XP);
    assert.equal(rightRes.awardedCoins, LOST_TOY_STORY_REWARD_COINS);
    state = rightRes.nextProgress;
  }

  assert.equal(state.coins, 60 + MAX_LOST_TOY_STORIES_PER_DAY * LOST_TOY_STORY_REWARD_COINS);

  // 4th story same day stays playable, updates solvedStoryIds, but grants 0 bonus coins/XP
  const fourth = pickNextLostToyStory(state.catCare!);
  const fourthRes = resolveLostToyMicroStoryInProgress(
    state,
    fourth.id,
    fourth.correctIndex,
    today
  );
  assert.equal(fourthRes.correct, true);
  assert.equal(fourthRes.rewardClaimed, false);
  assert.equal(fourthRes.dailyCapReached, true);
  assert.equal(fourthRes.awardedCoins, 0);
  assert.equal(fourthRes.nextProgress.coins, state.coins);
});

test('mergeUserProgress and reconcileSyncedProgressWithServer sanitize toys, emotes, decor, and catCare', () => {
  const local = {
    ...createInitialProgress(),
    ownedToyIds: ['yarn-ball'] as const,
    activeToyId: 'yarn-ball' as const,
    ownedEmoteIds: ['purr-happy', 'zen-stretch'] as const,
    ownedDecorIds: ['picnic-blanket'] as const,
    equippedDecorIds: ['picnic-blanket'] as const,
  };
  const cloud = {
    ...createInitialProgress(),
    xp: 200,
    ownedToyIds: ['soft-brush'] as const,
    ownedDecorIds: ['paper-lantern'] as const,
    equippedDecorIds: ['paper-lantern'] as const,
  };

  const merged = mergeUserProgress(
    { ...local, ownedToyIds: [...local.ownedToyIds], ownedEmoteIds: [...local.ownedEmoteIds], ownedDecorIds: [...local.ownedDecorIds], equippedDecorIds: [...local.equippedDecorIds] },
    { ...cloud, ownedToyIds: [...cloud.ownedToyIds], ownedDecorIds: [...cloud.ownedDecorIds], equippedDecorIds: [...cloud.equippedDecorIds] }
  );
  assert.ok(merged.ownedToyIds?.includes('yarn-ball'));
  assert.ok(merged.ownedToyIds?.includes('soft-brush'));
  assert.ok(merged.ownedEmoteIds?.includes('zen-stretch'));
  assert.ok(merged.ownedDecorIds?.includes('picnic-blanket'));
  assert.ok(merged.ownedDecorIds?.includes('paper-lantern'));

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: {
      ...merged,
      ownedToyIds: ['yarn-ball', 'fake-toy' as never],
      ownedDecorIds: ['picnic-blanket', 'fake-decor' as never],
      equippedDecorIds: ['picnic-blanket', 'paper-lantern'],
      ownedWishIds: ['cozy-feast-wish', 'bad-wish' as never],
      activeWishId: 'cozy-feast-wish',
      ownedStateIds: [STARTER_STATE_ID, 'state-confetti-joy', 'bad-state' as never],
      activeStateId: 'state-confetti-joy',
    },
    serverProgress: {
      ...createInitialProgress(),
      ownedToyIds: [],
      ownedDecorIds: [],
      ownedWishIds: [],
      ownedStateIds: [STARTER_STATE_ID],
    },
    serverReferralCode: 'TEST1234',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.deepEqual(reconciled.ownedToyIds, ['yarn-ball']);
  assert.deepEqual(reconciled.ownedDecorIds, ['picnic-blanket']);
  assert.deepEqual(reconciled.equippedDecorIds, ['picnic-blanket']);
  assert.deepEqual(reconciled.ownedWishIds, ['cozy-feast-wish']);
  assert.equal(reconciled.activeWishId, 'cozy-feast-wish');
  assert.deepEqual(reconciled.ownedStateIds, [STARTER_STATE_ID, 'state-confetti-joy']);
  assert.equal(reconciled.activeStateId, 'state-confetti-joy');
});

test('wishes and states purchase, activate, and prevent double charging', () => {
  let state = { ...createInitialProgress(), coins: 60 };
  assert.ok(resolveOwnedStateIds(state).includes(STARTER_STATE_ID));
  assert.deepEqual(resolveOwnedWishIds(state), []);

  const buyWish = purchaseOrToggleWishInProgress(state, 'cozy-feast-wish');
  assert.equal(buyWish.purchased, true);
  assert.equal(buyWish.activated, true);
  state = buyWish.nextProgress;
  assert.equal(state.coins, 45);
  assert.equal(state.activeWishId, 'cozy-feast-wish');

  // Toggle wish off without charging
  const pauseWish = purchaseOrToggleWishInProgress(state, 'cozy-feast-wish');
  assert.equal(pauseWish.purchased, false);
  assert.equal(pauseWish.activated, false);
  state = pauseWish.nextProgress;
  assert.equal(state.coins, 45);
  assert.equal(state.activeWishId, null);

  const buyState = purchaseOrToggleStateInProgress(state, 'state-confetti-joy');
  assert.equal(buyState.purchased, true);
  assert.equal(buyState.activated, true);
  state = buyState.nextProgress;
  assert.equal(state.coins, 20);
  assert.equal(state.activeStateId, 'state-confetti-joy');

  // Re-activating an owned state never deducts coins again
  const reactivateState = purchaseOrToggleStateInProgress(state, 'state-confetti-joy');
  assert.equal(reactivateState.purchased, false);
  assert.equal(reactivateState.nextProgress.coins, 20);
});

test('Decluttered Shop catalog, Packs treasure chests, mixed Crypto drops, Currency filter, and zero Try-It-On buttons remain intact', () => {
  assert.equal(CAT_TOY_CATALOG.length, 12);
  assert.equal(CAT_EMOTE_CATALOG.length, 12);
  assert.equal(CAT_DECOR_CATALOG.length, 14);
  assert.equal(CAT_WISH_CATALOG.length, 10);
  assert.equal(CAT_STATE_CATALOG.length, 10);

  const espressoBridge = purchaseOrToggleToyInProgress(
    { ...createInitialProgress(), coins: 200 },
    'espresso-cup'
  );
  assert.equal(espressoBridge.purchased, true);
  const syncedEspressoInv = syncShopInventoryToMeowlandState(
    loadInventoryState(),
    espressoBridge.nextProgress
  );
  assert.ok((syncedEspressoInv.ownedItemCounts['espresso-cup'] ?? 0) >= 1);

  const magnifierBridge = purchaseOrToggleToyInProgress(
    { ...createInitialProgress(), coins: 200 },
    'magnifier'
  );
  assert.equal(magnifierBridge.purchased, true);
  const syncedMagnifierInv = syncShopInventoryToMeowlandState(
    loadInventoryState(),
    magnifierBridge.nextProgress
  );
  assert.ok((syncedMagnifierInv.ownedItemCounts['magnifier'] ?? 0) >= 1);

  const reverseBridge = grantMeowlandUnlockInProgress(createInitialProgress(), {
    itemId: 'espresso-cup',
  });
  assert.ok(reverseBridge.ownedToyIds?.includes('espresso-cup'));

  const shopSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const plategaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PlategaTariffsSection.tsx'),
    'utf8'
  );
  const poolSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/three/shopInteractive3D.ts'),
    'utf8'
  );

  assert.ok(!shopSrc.includes('shop-coin-balance'), 'Duplicate coin badge must stay removed from Shop header');
  assert.ok(!shopSrc.includes('shop-tab-crypto-vault'), 'Crypto Only header tab must remain removed');
  assert.ok(!shopSrc.includes('shop-tab-rub-tariffs'), 'RUB Tariffs header tab must remain removed');
  assert.ok(!shopSrc.includes('shop-open-tryon-modal-btn'), 'Try It On button must remain removed from Shop header');
  assert.ok(!shopSrc.includes('shop-preview-btn-'), 'Try On buttons must remain removed from Shop cards');
  assert.ok(!shopSrc.includes('shop-outfit-sets-section'), 'Duplicate Curated Outfit Sets strip must remain removed');
  assert.ok(!shopSrc.includes('shop-sets-toggle-btn'), 'Collapsible Curated Outfit Sets strip toggle must remain removed');
  assert.ok(!shopSrc.includes('lg:col-span-5'), 'Left sticky 3D/Care column must remain removed from Shop main layout');

  assert.ok(shopSrc.includes('shop-free-vs-paid-card'));
  assert.ok(shopSrc.includes('shop-invite-link-plaque'));
  assert.ok(shopSrc.includes('shop-search-input'));
  assert.ok(shopSrc.includes('shop-filter-toggle-btn'));
  assert.ok(shopSrc.includes('shop-source-filter-'));
  assert.ok(shopSrc.includes('shop-cat-tab-'));
  assert.ok(shopSrc.includes("id: 'sets'"));
  assert.ok(shopSrc.includes("id: 'packs'"));
  assert.ok(shopSrc.includes('shop-crypto-section'));
  assert.ok(shopSrc.includes('shop-packs-section'));
  assert.ok(shopSrc.includes('shop-wishes-section'));
  assert.ok(shopSrc.includes('shop-states-section'));
  assert.ok(shopSrc.includes('Interactive3DItemPreview'));
  assert.ok(shopSrc.includes('PlategaTariffsSection'));
  assert.ok(shopSrc.includes('TronCheckoutModal'));

  assert.ok(plategaSrc.includes("descriptor={{ kind: 'pack', id: tariff.id }}"));
  assert.ok(poolSrc.includes('ShopInteractive3DPool'));
  assert.ok(poolSrc.includes('buildPackTreasureChestObject'));
  assert.ok(poolSrc.includes('buildCryptoPreviewObject'));
  assert.ok(poolSrc.includes('MAX_CACHED_MODELS'));
});

test('3D pack treasure chests anchor lid pivot flush on rear hinge without Y-axis twist across all tiers', () => {
  for (const tariff of PLATEGA_TARIFFS) {
    const built = buildPackTreasureChestObject(tariff.id, {} as unknown as CatMaterialLibrary);
    try {
      const lidPivot = built.object.getObjectByName('chest-lid-pivot');
      const lidArch = built.object.getObjectByName('chest-lid-arch');
      const lidBandL = built.object.getObjectByName('chest-lid-band-left');
      assert.ok(lidPivot, `Missing chest-lid-pivot for ${tariff.id}`);
      assert.ok(lidArch, `Missing chest-lid-arch for ${tariff.id}`);
      assert.ok(lidBandL, `Missing chest-lid-band-left for ${tariff.id}`);

      // Hinged flush on rear top edge (y = h*0.5 = 0.17, z = -d*0.5 = -0.24) and tilted open
      assert.ok(Math.abs(lidPivot.position.x) < 1e-6);
      assert.ok(Math.abs(lidPivot.position.y - 0.17) < 1e-4);
      assert.ok(Math.abs(lidPivot.position.z + 0.24) < 1e-4);
      assert.ok(lidPivot.rotation.x < -1.0, 'Chest lid must remain open/tilted backward');

      // Half-cylinder length aligned along X (only rotation.z = PI/2, rotation.y = 0)
      assert.ok(Math.abs(lidArch.rotation.y) < 1e-6);
      assert.ok(Math.abs(lidArch.rotation.z - Math.PI / 2) < 1e-4);
      assert.ok(Math.abs(lidBandL.rotation.y) < 1e-6);
      assert.ok(Math.abs(lidBandL.rotation.z - Math.PI / 2) < 1e-4);
    } finally {
      built.dispose();
    }
  }
});

test('Shop header desktop inline alignment, 1-word buttons, icon-prefixed pills, and concise legal links are enforced', () => {
  const shopSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const plategaSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PlategaTariffsSection.tsx'),
    'utf8'
  );

  // Desktop sm+ inline header actions + mobile stack
  assert.ok(shopSrc.includes('sm:flex-row sm:items-center sm:justify-between'));
  // Single-line 1-word buttons and Coins/Check/Tag prefixed pills
  assert.ok(shopSrc.includes("t('shop.buy')"));
  assert.ok(shopSrc.includes("t('shop.buySet')"));
  assert.ok(shopSrc.includes('<Coins className="w-3.5 h-3.5'));
  assert.ok(shopSrc.includes('whitespace-nowrap shrink-0'));

  // Legal/support footer inside PlategaTariffsSection uses concise 1-word labels
  assert.ok(!plategaSrc.includes('Terms / Оферта'));
  assert.ok(plategaSrc.includes('>Terms<') || plategaSrc.includes('Terms\n'));
  assert.ok(plategaSrc.includes('Privacy'));
  assert.ok(plategaSrc.includes('Support'));
});
