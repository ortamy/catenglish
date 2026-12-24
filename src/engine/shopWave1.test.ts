import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  CAT_DECOR_CATALOG,
  CAT_EMOTE_CATALOG,
  CAT_STATE_CATALOG,
  CAT_TOY_CATALOG,
  CAT_WISH_CATALOG,
} from './catCareAndCatalogEngine.ts';
import {
  BOUTIQUE_OUTFIT_SET_ITEM_IDS,
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_SETS,
  getOutfitSetQuote,
  purchaseOutfitSetInProgress,
  type CatOutfitItem,
} from './catOutfitShopEngine.ts';
import { CRYPTO_DROP_CATALOG } from './cryptoStoreEngine.ts';
import { MEOWLAND_ITEMS } from './meowlandInventoryEngine.ts';
import { PLATEGA_MAX_TRANSACTION_RUB, PLATEGA_TARIFFS } from './plategaEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import {
  filterShopCryptoItems,
  filterShopDecor,
  filterShopEmotes,
  filterShopOutfits,
  filterShopStates,
  filterShopToys,
  filterShopWishes,
  type ShopFilterCriteria,
} from './shopFilterEngine.ts';
import { evaluateShopUnlock, resolveShopAvailabilityStatus } from './shopUnlockEngine.ts';

function baseCriteria(overrides: Partial<ShopFilterCriteria> = {}): ShopFilterCriteria {
  return {
    catalogCategory: 'all',
    sourceFilter: 'all',
    slotFilter: 'all',
    rarityFilter: 'all',
    statusFilter: 'all',
    searchQuery: '',
    ...overrides,
  };
}

test('all Toys, Emotes, Wishes, States, and Decor items expose rarity, source, and ruName/esName metadata', () => {
  for (const list of [
    CAT_TOY_CATALOG,
    CAT_EMOTE_CATALOG,
    CAT_WISH_CATALOG,
    CAT_STATE_CATALOG,
    CAT_DECOR_CATALOG,
  ]) {
    for (const item of list) {
      assert.ok(item.rarity, `Missing rarity for ${item.id}`);
      assert.ok(item.source, `Missing source for ${item.id}`);
      assert.ok(item.ruName && item.ruName.trim().length > 0, `Missing ruName for ${item.id}`);
      assert.ok(item.esName && item.esName.trim().length > 0, `Missing esName for ${item.id}`);
    }
  }
});

test('all 7 MEOWLAND_ITEMS map 1:1 to Shop toys including espresso-cup and magnifier', () => {
  const mappedIds = new Set(
    CAT_TOY_CATALOG.map((toy) => toy.meowlandItemId).filter(Boolean)
  );
  for (const item of MEOWLAND_ITEMS) {
    assert.ok(mappedIds.has(item.id), `Missing Shop toy bridge for Meowland item ${item.id}`);
  }
});

test('evaluateShopUnlock evaluates lessons, streak, xp, quest, cefr-level, and chest-drop conditions', () => {
  const progress = createInitialProgress();
  assert.equal(evaluateShopUnlock(progress, { kind: 'lessons-completed', count: 2 }).unlocked, false);
  assert.equal(
    evaluateShopUnlock(
      {
        ...progress,
        lessonRecords: {
          l1: {
            lessonId: 'l1',
            completedCount: 1,
            bestAccuracy: 100,
            firstAttemptAccuracy: 100,
            xpAwarded: true,
            lastCompletedAt: '2026-01-01',
            tracksCompleted: ['adults'],
            needsReview: false,
          },
          l2: {
            lessonId: 'l2',
            completedCount: 1,
            bestAccuracy: 100,
            firstAttemptAccuracy: 100,
            xpAwarded: true,
            lastCompletedAt: '2026-01-02',
            tracksCompleted: ['adults'],
            needsReview: false,
          },
        },
      },
      { kind: 'lessons-completed', count: 2 }
    ).unlocked,
    true
  );

  assert.equal(evaluateShopUnlock({ ...progress, streakDays: 2 }, { kind: 'streak-days', days: 3 }).unlocked, false);
  assert.equal(evaluateShopUnlock({ ...progress, streakDays: 5 }, { kind: 'streak-days', days: 3 }).unlocked, true);

  assert.equal(evaluateShopUnlock({ ...progress, xp: 90 }, { kind: 'xp-total', minXp: 100 }).unlocked, false);
  assert.equal(evaluateShopUnlock({ ...progress, xp: 150 }, { kind: 'xp-total', minXp: 100 }).unlocked, true);

  assert.equal(
    evaluateShopUnlock(progress, { kind: 'quest-completed', questId: 'harbor-coffee' }).unlocked,
    false
  );
  assert.equal(
    evaluateShopUnlock(
      {
        ...progress,
        meowlandProgress: {
          ...progress.meowlandProgress!,
          completedCityQuestIds: ['harbor-coffee'],
        },
      },
      { kind: 'quest-completed', questId: 'harbor-coffee' }
    ).unlocked,
    true
  );

  assert.equal(evaluateShopUnlock(progress, { kind: 'chest-drop' }).unlocked, false);
  assert.equal(evaluateShopUnlock(progress, { kind: 'chest-drop' }, true).unlocked, true);

  const lockedStatus = resolveShopAvailabilityStatus({
    progress,
    isOwned: false,
    source: 'quest',
    price: 0,
    unlockCondition: { kind: 'quest-completed', questId: 'harbor-coffee' },
  });
  assert.equal(lockedStatus.status, 'locked-quest');
  assert.equal(lockedStatus.canBuyWithCoins, false);
});

test('pricing anomalies are normalized for star-crown, bumblebee-collar, propeller-beanie, and star-shades', () => {
  const byId = new Map(CAT_OUTFIT_CATALOG.map((item) => [item.id, item]));
  assert.equal(byId.get('star-crown')?.price, 60);
  assert.equal(byId.get('bumblebee-collar')?.price, 25);
  assert.equal(byId.get('propeller-beanie')?.price, 45);
  assert.equal(byId.get('star-shades')?.price, 45);
});

test('getOutfitSetQuote and purchaseOutfitSetInProgress block free or discounted capture of chest/milestone exclusives', () => {
  const originalCatalog = [...CAT_OUTFIT_CATALOG];
  const originalSets = [...CAT_OUTFIT_SETS];

  const syntheticMilestone: CatOutfitItem = {
    ...CAT_OUTFIT_CATALOG.find((i) => i.id === 'a1-aurora-crown')!,
    source: 'milestone',
    price: 0,
  };
  const syntheticShopItem = CAT_OUTFIT_CATALOG.find((i) => i.id === 'beret')!;

  try {
    CAT_OUTFIT_SETS.push({
      id: 'pastel-cozy-set',
      name: 'Synthetic Mixed Set',
      subtitle: 'Test mixed set',
      ruSubtitle: 'Тестовый набор',
      accentHex: '#10B981',
      discountPercent: 20,
      itemIds: [syntheticShopItem.id, syntheticMilestone.id],
    });
    // Temporarily swap out last set to point to mixed items at front of find()
    const insertedIdx = CAT_OUTFIT_SETS.length - 1;
    CAT_OUTFIT_SETS.unshift(CAT_OUTFIT_SETS.splice(insertedIdx, 1)[0]);

    const state = {
      ...createInitialProgress(),
      coins: 500,
    };

    const quote = getOutfitSetQuote(state, 'pastel-cozy-set')!;
    assert.ok(quote);
    assert.deepEqual(quote.purchasableMissingIds, [syntheticShopItem.id]);
    assert.deepEqual(quote.blockedMissingIds, [syntheticMilestone.id]);
    assert.equal(quote.isBundlePurchasable, false);
    assert.equal(quote.fullRetailPrice, syntheticShopItem.price);

    const res = purchaseOutfitSetInProgress(state, 'pastel-cozy-set');
    assert.equal(res.purchased, true);
    assert.equal(res.purchasedCount, 1);
    assert.ok(res.nextProgress.ownedOutfitIds.includes(syntheticShopItem.id));
    assert.ok(
      !res.nextProgress.ownedOutfitIds.includes(syntheticMilestone.id),
      'Milestone exclusive must NEVER be granted by bundle purchase'
    );

    // Second purchase attempt with only the milestone item missing must fail cleanly
    const secondRes = purchaseOutfitSetInProgress(res.nextProgress, 'pastel-cozy-set');
    assert.equal(secondRes.purchased, false);
    assert.equal(secondRes.coinsSpent, 0);
    assert.ok(!secondRes.nextProgress.ownedOutfitIds.includes(syntheticMilestone.id));
  } finally {
    CAT_OUTFIT_CATALOG.splice(0, CAT_OUTFIT_CATALOG.length, ...originalCatalog);
    CAT_OUTFIT_SETS.splice(0, CAT_OUTFIT_SETS.length, ...originalSets);
  }
});

test('shopFilterEngine applies rarity, crypto tab, availability, and localized search across all catalogs', () => {
  const progress = createInitialProgress();
  const rareToys = filterShopToys({
    catalog: CAT_TOY_CATALOG,
    criteria: baseCriteria({ rarityFilter: 'rare' }),
    ownedToyIds: [],
    progress,
  });
  assert.ok(rareToys.length > 0 && rareToys.every((t) => t.rarity === 'rare'));

  const legendaryCrypto = filterShopCryptoItems({
    catalog: CRYPTO_DROP_CATALOG,
    criteria: baseCriteria({ catalogCategory: 'crypto', rarityFilter: 'legendary' }),
    ownedCryptoSet: new Set(),
  });
  assert.ok(legendaryCrypto.length > 0);
  assert.ok(legendaryCrypto.every((item) => item.rarity === 'Edition 100'));

  // Outfits must not leak when crypto tab is active
  const outfitsInCrypto = filterShopOutfits({
    catalog: CAT_OUTFIT_CATALOG,
    criteria: baseCriteria({ catalogCategory: 'crypto' }),
    ownedOutfitSet: new Set(),
    progress,
  });
  assert.equal(outfitsInCrypto.length, 0);

  // Quest/milestone filter finds A1/A2/B1 milestone outfits and chest drops
  const lockedOutfits = filterShopOutfits({
    catalog: CAT_OUTFIT_CATALOG,
    criteria: baseCriteria({ statusFilter: 'locked-quest' }),
    ownedOutfitSet: new Set(),
    progress,
  });
  assert.ok(lockedOutfits.some((o) => o.id === 'a1-aurora-crown'));
  assert.ok(lockedOutfits.some((o) => o.id === 'starlight-beret'));

  // Spanish / Russian search works in secondary catalogs too
  const esToyMatches = filterShopToys({
    catalog: CAT_TOY_CATALOG,
    criteria: baseCriteria({ searchQuery: 'lupa' }),
    ownedToyIds: [],
    progress,
  });
  assert.deepEqual(
    esToyMatches.map((t) => t.id),
    ['magnifier']
  );

  // Smoke check remaining selectors with 'all'
  assert.equal(
    filterShopEmotes({ catalog: CAT_EMOTE_CATALOG, criteria: baseCriteria(), ownedEmoteIds: [], progress }).length,
    CAT_EMOTE_CATALOG.length
  );
  assert.equal(
    filterShopWishes({ catalog: CAT_WISH_CATALOG, criteria: baseCriteria(), ownedWishIds: [], progress }).length,
    CAT_WISH_CATALOG.length
  );
  assert.equal(
    filterShopStates({ catalog: CAT_STATE_CATALOG, criteria: baseCriteria(), ownedStateIds: [], progress }).length,
    CAT_STATE_CATALOG.length
  );
  assert.equal(
    filterShopDecor({ catalog: CAT_DECOR_CATALOG, criteria: baseCriteria(), ownedDecorIds: [], progress }).length,
    CAT_DECOR_CATALOG.length
  );
});

test('Wave 1 shop integration preserves critical invariants and wires ShopPersonaSwitcher + crypto tab', () => {
  assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.size, 36);
  assert.equal(PLATEGA_MAX_TRANSACTION_RUB, 10_000);
  for (const tariff of PLATEGA_TARIFFS) {
    assert.ok(tariff.priceRub <= PLATEGA_MAX_TRANSACTION_RUB);
  }

  const shopSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const switcherSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ShopPersonaSwitcher.tsx'),
    'utf8'
  );
  const tronSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TronCheckoutModal.tsx'),
    'utf8'
  );

  assert.ok(shopSrc.includes('onSelectPersona'));
  assert.ok(shopSrc.includes('ShopPersonaSwitcher'));
  assert.ok(shopSrc.includes("id: 'crypto'"));
  assert.ok(shopSrc.includes('shop-cat-tab-'));
  assert.ok(switcherSrc.includes('shop-persona-switcher'));
  assert.ok(switcherSrc.includes('shop-persona-btn-'));
  assert.ok(tronSrc.includes('/api/crypto/verify-tron'));
});
