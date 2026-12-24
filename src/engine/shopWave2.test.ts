import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CAT_DECOR_CATALOG,
  CAT_EMOTE_CATALOG,
  CAT_STATE_CATALOG,
  CAT_TOY_CATALOG,
  CAT_WISH_CATALOG,
  computeCareStatus,
  performCatCareNeedInProgress,
  purchaseEmoteInProgress,
  purchaseOrToggleDecorInProgress,
  purchaseOrToggleStateInProgress,
  purchaseOrToggleToyInProgress,
  purchaseOrToggleWishInProgress,
} from './catCareAndCatalogEngine.ts';
import {
  CAT_OUTFIT_CATALOG,
  CAT_OUTFIT_SETS,
  getOutfitSetQuote,
  MYSTERY_DROP_ELIGIBLE_CATALOG,
  purchaseOutfitInProgress,
  purchaseOutfitSetInProgress,
  resolveEffectiveEquippedOutfits,
  BOUTIQUE_OUTFIT_SET_ITEM_IDS,
} from './catOutfitShopEngine.ts';
import {
  CHEST_DROP_TABLES,
  evaluateMilestonesAndGrantRewards,
  getChestEligibleItems,
  rollChestReward,
} from './chestDropEngine.ts';
import { awardActivityProgress, createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { WAVE2_OUTFIT_CATALOG, WAVE2_OUTFIT_SETS, WAVE2_SHOP_SET_EXCLUSIVE_ITEM_IDS } from './shopWave2OutfitsCatalog.ts';
import { ROOM_COMFORT_TIERS, resolveRoomComfortTier } from './shopWave2CareCatalog.ts';
import { EN_TRANSLATIONS } from '../i18n/locales/en.ts';
import { RU_TRANSLATIONS } from '../i18n/locales/ru.ts';
import { ES_TRANSLATIONS } from '../i18n/locales/es.ts';
import type { LessonRecord, UserProgress } from '../types/learning.ts';

function makeCompletedLesson(lessonId: string): LessonRecord {
  return {
    lessonId,
    completedCount: 1,
    bestAccuracy: 100,
    firstAttemptAccuracy: 100,
    xpAwarded: true,
    lastCompletedAt: '2026-12-24T00:00:00.000Z',
    tracksCompleted: ['adults'],
    needsReview: false,
  };
}

test('Wave 2 catalog totals, complete rarity/source metadata, and EN/RU/ES localization hold across all categories', () => {
  assert.equal(CAT_OUTFIT_CATALOG.length, 112);
  assert.equal(CAT_OUTFIT_SETS.length, 18);
  assert.equal(CAT_TOY_CATALOG.length, 12);
  assert.equal(CAT_EMOTE_CATALOG.length, 12);
  assert.equal(CAT_WISH_CATALOG.length, 10);
  assert.equal(CAT_STATE_CATALOG.length, 10);
  assert.equal(CAT_DECOR_CATALOG.length, 14);

  for (const item of CAT_OUTFIT_CATALOG) {
    assert.ok(item.name.trim().length > 0);
    assert.ok(item.ruDescription?.trim().length);
    assert.ok(item.rarity);
    assert.ok(item.source);
  }

  for (const item of WAVE2_OUTFIT_CATALOG) {
    assert.ok(item.ruName?.trim().length);
    assert.ok(item.esName?.trim().length);
    assert.ok(item.esDescription?.trim().length);
  }

  for (const setSpec of CAT_OUTFIT_SETS) {
    assert.equal(setSpec.discountPercent, 20);
    assert.ok(setSpec.itemIds.length >= 4);
    assert.ok(setSpec.name.trim().length > 0);
  }
  assert.equal(WAVE2_OUTFIT_SETS.length, 4);
  for (const setSpec of WAVE2_OUTFIT_SETS) {
    assert.equal(setSpec.itemIds.length, 4);
    assert.ok(setSpec.ruName?.trim().length);
    assert.ok(setSpec.esName?.trim().length);
  }

  for (const catalog of [
    CAT_TOY_CATALOG,
    CAT_EMOTE_CATALOG,
    CAT_WISH_CATALOG,
    CAT_STATE_CATALOG,
    CAT_DECOR_CATALOG,
  ]) {
    for (const entry of catalog) {
      assert.ok(entry.rarity);
      assert.ok(entry.source);
      assert.ok(entry.name.trim().length > 0);
      assert.ok(entry.ruName?.trim().length);
      assert.ok(entry.esName?.trim().length);
      assert.ok(entry.esDescription?.trim().length);
    }
  }

  for (const key of [
    'shop.claim',
    'shop.readyToClaim',
    'shop.unlockViaPlay',
    'shop.decor.comfortTierBadge',
    'shop.decor.comfortOverflow',
    'shop.setShopOnlyHint',
  ] as const) {
    assert.ok(EN_TRANSLATIONS[key].trim().length > 0);
    assert.ok(RU_TRANSLATIONS[key]?.trim().length);
    assert.ok(ES_TRANSLATIONS[key]?.trim().length);
  }
});

test('Mixed Wave 2 set (moss-terrace-cozy-set) applies 20% discount strictly to shop items and never grants milestone/chest pieces', () => {
  let state = { ...createInitialProgress(), coins: 500 };

  const quote = getOutfitSetQuote(state, 'moss-terrace-cozy-set');
  assert.ok(quote);
  assert.equal(quote.items.length, 4);
  // moss-terrace-cap (35, shop) + moss-terrace-sweater (55, shop) = 90 retail; 20% off = 72
  assert.deepEqual(new Set(quote.purchasableMissingIds), new Set(['moss-terrace-cap', 'moss-terrace-sweater']));
  assert.deepEqual(new Set(quote.blockedMissingIds), new Set(['moss-terrace-scarf', 'moss-terrace-planter']));
  assert.equal(quote.missingRetailPrice, 90);
  assert.equal(quote.missingBundlePrice, 72);
  assert.equal(quote.savings, 18);

  const buyRes = purchaseOutfitSetInProgress(state, 'moss-terrace-cozy-set');
  assert.equal(buyRes.purchased, true);
  assert.equal(buyRes.purchasedCount, 2);
  assert.equal(buyRes.coinsSpent, 72);
  state = buyRes.nextProgress;
  assert.equal(state.coins, 428);

  assert.ok(state.ownedOutfitIds.includes('moss-terrace-cap'));
  assert.ok(state.ownedOutfitIds.includes('moss-terrace-sweater'));
  assert.equal(state.ownedOutfitIds.includes('moss-terrace-scarf'), false);
  assert.equal(state.ownedOutfitIds.includes('moss-terrace-planter'), false);

  // Full progress-gated set cannot be purchased with coins at all
  const scholarAttempt = purchaseOutfitSetInProgress(state, 'cloud-tea-scholar-set');
  assert.equal(scholarAttempt.purchased, false);
  assert.equal(scholarAttempt.coinsSpent, 0);
  assert.equal(state.coins, 428);
});

test('Progress-gated Wave 2 outfits and care items unlock on real progression and claim idempotently via claimedRewardIds', () => {
  const lockedState = createInitialProgress();

  // Locked initially
  assert.equal(purchaseOutfitInProgress(lockedState, 'cloud-tea-beret').purchased, false);
  assert.equal(purchaseOrToggleToyInProgress(lockedState, 'origami-crane-toy').purchased, false);
  assert.equal(purchaseEmoteInProgress(lockedState, 'origami-flap').purchased, false);
  assert.equal(purchaseOrToggleWishInProgress(lockedState, 'sunbeam-sill-wish').purchased, false);
  assert.equal(purchaseOrToggleStateInProgress(lockedState, 'state-library-scholar').purchased, false);
  assert.equal(purchaseOrToggleDecorInProgress(lockedState, 'pastel-bookshelf').purchased, false);

  // Satisfy lesson count >= 9, streak >= 6, xp >= 2000, quests directly before auto-grant
  const lessons: Record<string, LessonRecord> = {};
  for (let i = 1; i <= 15; i++) {
    lessons[`l-${i}`] = makeCompletedLesson(`l-${i}`);
  }
  let unlockedState: UserProgress = {
    ...lockedState,
    coins: 120,
    xp: 2000,
    streakDays: 14,
    lessonRecords: lessons,
    meowlandProgress: {
      cityQuests: {
        visitedDistrictIds: [],
        completedStepIds: [],
        completedQuestIds: ['quest-city-tour', 'quest-cafe-barista', 'quest-library-inversion'],
      },
      scavenger: {
        foundTrinketIds: ['scav-1', 'scav-2', 'scav-3', 'scav-4', 'scav-5'],
        activeHintTrinketId: null,
        completedAllBonusClaimed: false,
      },
      claimedNpcChoiceKeys: [],
      completedFavorHotspots: [],
      completedVoiceChallengeIds: [],
      completedCityQuestIds: ['quest-city-tour', 'quest-cafe-barista', 'quest-library-inversion'],
    },
  };

  // Claim progress-gated outfit at 0 coins
  const coinsBefore = unlockedState.coins;
  const claimBeret = purchaseOutfitInProgress(unlockedState, 'cloud-tea-beret');
  assert.equal(claimBeret.purchased, true);
  assert.equal(claimBeret.nextProgress.coins, coinsBefore);
  assert.ok(claimBeret.nextProgress.ownedOutfitIds.includes('cloud-tea-beret'));
  assert.ok(claimBeret.nextProgress.claimedRewardIds?.includes('milestone-outfit:cloud-tea-beret'));
  assert.ok(resolveEffectiveEquippedOutfits(claimBeret.nextProgress).includes('cloud-tea-beret'));
  unlockedState = claimBeret.nextProgress;

  // Repeating claim on already-owned milestone outfit is idempotent (no duplicate claim key, toggles equip)
  const repeatBeret = purchaseOutfitInProgress(unlockedState, 'cloud-tea-beret');
  assert.equal(repeatBeret.purchased, false);
  assert.equal(
    repeatBeret.nextProgress.claimedRewardIds?.filter((k) => k === 'milestone-outfit:cloud-tea-beret').length,
    1
  );

  // Even if outfit was omitted from ownedOutfitIds manually, claimedRewardIds prevents evaluateMilestonesAndGrantRewards re-grant
  const tamperedOutfit = {
    ...unlockedState,
    ownedOutfitIds: unlockedState.ownedOutfitIds.filter((id) => id !== 'cloud-tea-beret'),
  };
  const evalTampered = evaluateMilestonesAndGrantRewards(tamperedOutfit, '2026-12-24');
  assert.equal(evalTampered.newlyUnlockedOutfitIds.includes('cloud-tea-beret'), false);

  // Claim one milestone/quest item per care category idempotently
  const claimToy = purchaseOrToggleToyInProgress(unlockedState, 'origami-crane-toy');
  assert.equal(claimToy.purchased, true);
  assert.equal(claimToy.nextProgress.coins, coinsBefore);
  assert.ok(claimToy.nextProgress.claimedRewardIds?.includes('shop-unlock:toy:origami-crane-toy'));
  unlockedState = claimToy.nextProgress;

  const claimEmote = purchaseEmoteInProgress(unlockedState, 'origami-flap');
  assert.equal(claimEmote.purchased, true);
  assert.equal(claimEmote.nextProgress.coins, coinsBefore);
  assert.ok(claimEmote.nextProgress.claimedRewardIds?.includes('shop-unlock:emote:origami-flap'));
  unlockedState = claimEmote.nextProgress;

  const claimWish = purchaseOrToggleWishInProgress(unlockedState, 'sunbeam-sill-wish');
  assert.equal(claimWish.purchased, true);
  assert.equal(claimWish.nextProgress.coins, coinsBefore);
  assert.ok(claimWish.nextProgress.claimedRewardIds?.includes('shop-unlock:wish:sunbeam-sill-wish'));
  unlockedState = claimWish.nextProgress;

  const claimState = purchaseOrToggleStateInProgress(unlockedState, 'state-library-scholar');
  assert.equal(claimState.purchased, true);
  assert.equal(claimState.nextProgress.coins, coinsBefore);
  assert.ok(claimState.nextProgress.claimedRewardIds?.includes('shop-unlock:state:state-library-scholar'));
  unlockedState = claimState.nextProgress;

  const claimDecor = purchaseOrToggleDecorInProgress(unlockedState, 'pastel-bookshelf');
  assert.equal(claimDecor.purchased, true);
  assert.equal(claimDecor.nextProgress.coins, coinsBefore);
  assert.ok(claimDecor.nextProgress.claimedRewardIds?.includes('shop-unlock:decor:pastel-bookshelf'));
  unlockedState = claimDecor.nextProgress;

  // Milestone auto-evaluator grants remaining unlocked milestone outfits once via milestone-outfit:*
  const autoEval = evaluateMilestonesAndGrantRewards(unlockedState, '2026-12-24');
  assert.ok(autoEval.nextProgress.ownedOutfitIds.includes('aurora-halos'));
  assert.ok(autoEval.nextProgress.claimedRewardIds?.includes('milestone-outfit:aurora-halos'));
  const reEval = evaluateMilestonesAndGrantRewards(autoEval.nextProgress, '2026-12-24');
  assert.equal(reEval.newlyUnlockedOutfitIds.length, 0);

  // Cloud merge preserves claimedRewardIds union
  const merged = mergeUserProgress(lockedState, autoEval.nextProgress);
  assert.ok(merged.claimedRewardIds?.includes('shop-unlock:decor:pastel-bookshelf'));

  // Activity progress runner also guarantees idempotent milestone reward evaluation
  const afterActivity = awardActivityProgress(autoEval.nextProgress, {
    xpReward: 10,
    coinReward: 0,
    todayIso: '2026-12-24',
  }).nextProgress;
  assert.ok(afterActivity.ownedOutfitIds.includes('aurora-halos'));
});

test('Chest drop pool includes Wave 2 chest exclusives, upgrades legendary rate, and excludes boutique & Wave 2 shop exclusives', () => {
  assert.equal(CHEST_DROP_TABLES.legendary.rarityWeights.legendary, 40);
  const chestEligible = getChestEligibleItems();
  const chestEligibleIds = new Set(chestEligible.map((i) => i.id));
  for (const w2ChestId of [
    'pearl-cat-mask',
    'lantern-firefly-pack',
    'celadon-jade-amulet',
    'moonstone-bangles',
    'moss-terrace-planter',
  ] as const) {
    assert.ok(chestEligibleIds.has(w2ChestId), `${w2ChestId} should be in chest pool`);
  }

  for (const excludedId of WAVE2_SHOP_SET_EXCLUSIVE_ITEM_IDS) {
    assert.equal(chestEligibleIds.has(excludedId), false, `${excludedId} must stay excluded from chest pool`);
    assert.equal(
      MYSTERY_DROP_ELIGIBLE_CATALOG.some((i) => i.id === excludedId),
      false,
      `${excludedId} must stay excluded from mystery pool`
    );
  }

  for (let i = 0; i < 120; i++) {
    const roll = rollChestReward([], 'legendary', () => i / 120);
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(roll.item.id), false);
    assert.equal(WAVE2_SHOP_SET_EXCLUSIVE_ITEM_IDS.has(roll.item.id), false);
  }
});

test('Room Comfort Tier scales cleanly past 100 while Care Need XP reward stays strictly +2 XP', () => {
  const highDecor = CAT_DECOR_CATALOG.map((d) => d.id);
  const state = {
    ...createInitialProgress(),
    ownedDecorIds: highDecor,
    equippedDecorIds: highDecor,
  };
  const care = computeCareStatus(state, 1_700_000_000_000, '2026-12-24');
  assert.ok(care.comfortScore > 150, `Expected uncapped comfort > 150, got ${care.comfortScore}`);
  assert.equal(care.comfortTier.tier.id, 'celestial-loft');
  assert.equal(resolveRoomComfortTier(75).tier.id, 'snug-nook');
  assert.equal(resolveRoomComfortTier(100).tier.id, 'radiant-sanctuary');
  assert.equal(resolveRoomComfortTier(130).tier.id, 'grand-haven');
  assert.equal(ROOM_COMFORT_TIERS.length, 5);

  const feedRes = performCatCareNeedInProgress(state, 'eat', 1_700_000_000_000, '2026-12-24');
  assert.equal(feedRes.performed, true);
  assert.equal(feedRes.awardedXp, 2);
});

test('Shop UI integrates modular unlock status footer and comfort tier badge cleanly', () => {
  const shopSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const footerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ShopUnlockStatusFooter.tsx'),
    'utf8'
  );
  assert.ok(shopSrc.includes('ShopPriceOrLockStatus'));
  assert.ok(shopSrc.includes('ShopComfortTierBadge'));
  assert.ok(shopSrc.includes("t('shop.setShopOnlyHint'"));
  assert.ok(footerSrc.includes('shop-decor-comfort-badge'));
  assert.ok(footerSrc.includes('shop-decor-comfort-overflow'));
});
