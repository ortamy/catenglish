import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardCoinsInProgress,
  CAT_OUTFIT_CATALOG,
  INITIAL_COINS,
  isOutfitPurchasableWithCoins,
  isValidCatOutfitId,
  previewOutfitWithEquipped,
  purchaseOutfitInProgress,
  RARITY_META,
  resolveEffectiveEquippedOutfits,
  selectCatPersonaInProgress,
  shouldShowPinkSignatureBow,
  toggleEquipOutfitInProgress,
} from './catOutfitShopEngine';
import { createInitialProgress } from './progressEngine';

test('persona switching updates activeCatPersona cleanly', () => {
  const base = createInitialProgress();
  assert.equal(base.coins, INITIAL_COINS);
  assert.equal(base.activeCatPersona, 'classic');

  const pink = selectCatPersonaInProgress(base, 'pink-teacher');
  assert.equal(pink.activeCatPersona, 'pink-teacher');
});

test('purchasing and equipping outfits deducts coins and swaps head slot items', () => {
  let state = createInitialProgress();
  // Buy beret (25 coins) -> 35 remaining
  const buyBeret = purchaseOutfitInProgress(state, 'beret');
  assert.equal(buyBeret.purchased, true);
  state = buyBeret.nextProgress;
  assert.equal(state.coins, 35);
  assert.ok(state.ownedOutfitIds?.includes('beret'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('beret'));

  // Buy headphones (35 coins) -> 0 remaining; should replace beret in head slot
  const buyPhones = purchaseOutfitInProgress(state, 'headphones');
  assert.equal(buyPhones.purchased, true);
  state = buyPhones.nextProgress;
  assert.equal(state.coins, 0);
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('headphones'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('beret'));

  // Insufficient coins blocks purchase without mutating coins
  const buyPack = purchaseOutfitInProgress(state, 'explorer-pack');
  assert.equal(buyPack.purchased, false);
  assert.match(buyPack.reason ?? '', /Need 40 more coins/);
  assert.equal(buyPack.nextProgress.coins, 0);

  // Re-equipping owned beret swaps headphones off without spending coins
  state = toggleEquipOutfitInProgress(state, 'beret');
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('beret'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('headphones'));
});

test('professor-set outfit stays synchronized with legacy professorAccessories flag', () => {
  let state = awardCoinsInProgress(createInitialProgress(), 50);
  const res = purchaseOutfitInProgress(state, 'professor-set');
  assert.equal(res.purchased, true);
  state = res.nextProgress;
  assert.equal(state.professorAccessories, true);
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('professor-set'));

  state = toggleEquipOutfitInProgress(state, 'professor-set');
  assert.equal(state.professorAccessories, false);
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('professor-set'));
});

test('expanded catalog covers headwear, neckwear, top, paws, face, and backwear and enforces single item per slot', () => {
  const expectedIds = [
    'star-crown',
    'wizard-hat',
    'astro-helmet',
    'bunny-ears',
    'beret',
    'navy-beret',
    'sailor-hat',
    'explorer-hat',
    'detective-cap',
    'headphones',
    'roman-crest',
    'propeller-beanie',
    'neon-visor',
    'chef-hat',
    'professor-set',
    'pilot-goggles',
    'monocle-mustache',
    'star-shades',
    'detective-loupe',
    'mint-scarf',
    'dapper-bowtie',
    'necktie',
    'ruffle-collar',
    'sailor-scarf',
    'spiked-collar',
    'pearl-necklace',
    'walkie-strap',
    'pastel-cardigan',
    'scholar-blazer',
    'sailor-jacket',
    'mountain-vest',
    'detective-trench',
    'paw-cuffs',
    'pastel-cuffs',
    'superhero-cape',
    'mini-jetpack',
    'fairy-wings',
    'explorer-pack',
    'rocket-booster',
    'pencil-quiver',
    'sushi-pillow',
    'emblem-cape',
    'starlight-beret',
    'prism-scarf',
    'celestial-shades',
    'a1-aurora-crown',
    'a2-celestial-cape',
    'b1-sovereign-coat',
    'barista-beret',
    'barista-apron',
    'barista-whisk',
    'barista-cuffs',
    'botanist-hat',
    'botanist-jacket',
    'botanist-loupe',
    'botanist-gloves',
    'librarian-cardigan',
    'librarian-glasses',
    'librarian-tassel-scarf',
    'librarian-bookstack',
    'courier-cap',
    'courier-windbreaker',
    'courier-satchel',
    'courier-cuffs',
    'rainy-hood',
    'rainy-slicker',
    'rainy-umbrella',
    'rainy-cuffs',
    'director-beret',
    'director-vest',
    'director-clapper',
    'director-cuffs',
    'bumblebee-hood',
    'bumblebee-sweater',
    'bumblebee-collar',
    'bumblebee-wings',
    'cinder-helmet',
    'cinder-cloak',
    'cinder-armor',
    'cinder-gauntlets',
    'lily-crown',
    'lily-shawl',
    'lily-bracelet',
    'lily-ripple',
    'cloud-tea-beret',
    'cloud-tea-cardigan',
    'cloud-tea-teapot-charm',
    'cloud-tea-steam-tray',
    'origami-crane-crest',
    'origami-kimono-wrap',
    'origami-ribbon-cuffs',
    'origami-paper-wings',
    'dawn-brass-astrolabe',
    'dawn-star-cloak',
    'dawn-compass-collar',
    'dawn-star-mittens',
    'moss-terrace-cap',
    'moss-terrace-sweater',
    'moss-terrace-scarf',
    'moss-terrace-planter',
    'sakura-petal-specs',
    'pearl-cat-mask',
    'amber-tea-monocle',
    'cloud-paw-warmers',
    'moonstone-bangles',
    'matcha-bell-ribbon',
    'celadon-jade-amulet',
    'lavender-shawl-wrap',
    'kite-wind-pack',
    'lantern-firefly-pack',
    'waffle-beret',
    'aurora-halos',
  ] as const;

  for (const id of expectedIds) {
    assert.equal(isValidCatOutfitId(id), true, `Expected ${id} in catalog`);
  }
  assert.equal(CAT_OUTFIT_CATALOG.length, expectedIds.length);

  let state = awardCoinsInProgress(createInitialProgress(), 1200);
  state = selectCatPersonaInProgress(state, 'pink-teacher');

  // Equip items across all 6 distinct slots simultaneously
  state = purchaseOutfitInProgress(state, 'wizard-hat').nextProgress;
  state = purchaseOutfitInProgress(state, 'mint-scarf').nextProgress;
  state = purchaseOutfitInProgress(state, 'professor-set').nextProgress;
  state = purchaseOutfitInProgress(state, 'scholar-blazer').nextProgress;
  state = purchaseOutfitInProgress(state, 'paw-cuffs').nextProgress;
  state = purchaseOutfitInProgress(state, 'superhero-cape').nextProgress;

  assert.deepEqual(
    new Set(resolveEffectiveEquippedOutfits(state)),
    new Set([
      'wizard-hat',
      'mint-scarf',
      'professor-set',
      'scholar-blazer',
      'paw-cuffs',
      'superhero-cape',
    ])
  );

  // Buying pastel-cardigan swaps scholar-blazer out of top slot while keeping other slots
  state = purchaseOutfitInProgress(state, 'pastel-cardigan').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('pastel-cardigan'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('scholar-blazer'));

  // Buying pastel-cuffs swaps paw-cuffs out of paws slot while keeping top/head/neck/face/back
  state = purchaseOutfitInProgress(state, 'pastel-cuffs').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('pastel-cuffs'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('paw-cuffs'));

  // Buying star-shades swaps professor-set out of face slot and clears legacy flag
  state = purchaseOutfitInProgress(state, 'star-shades').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('star-shades'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('professor-set'));
  assert.equal(state.professorAccessories, false);

  // Buying spiked-collar swaps mint-scarf out of neck slot
  state = purchaseOutfitInProgress(state, 'spiked-collar').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('spiked-collar'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('mint-scarf'));

  // Buying sushi-pillow swaps superhero-cape out of back slot, keeping other slots intact
  state = purchaseOutfitInProgress(state, 'sushi-pillow').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('sushi-pillow'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('superhero-cape'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('wizard-hat'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('spiked-collar'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('star-shades'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('pastel-cardigan'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('pastel-cuffs'));

  // Buying pencil-quiver swaps sushi-pillow out of back slot
  state = purchaseOutfitInProgress(state, 'pencil-quiver').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('pencil-quiver'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('sushi-pillow'));

  // Buying chef-hat swaps wizard-hat out of head slot
  state = purchaseOutfitInProgress(state, 'chef-hat').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('chef-hat'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('wizard-hat'));

  // Buying walkie-strap swaps spiked-collar out of neck slot
  state = purchaseOutfitInProgress(state, 'walkie-strap').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('walkie-strap'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('spiked-collar'));

  // Buying detective-loupe swaps star-shades out of face slot
  state = purchaseOutfitInProgress(state, 'detective-loupe').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('detective-loupe'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('star-shades'));
});

test('shouldShowPinkSignatureBow keeps Pink Teacher Cat signature bow visible with compatible outfits', () => {
  assert.equal(shouldShowPinkSignatureBow('classic', []), false);
  assert.equal(shouldShowPinkSignatureBow('pink-teacher', []), true);
  for (const id of [
    'star-crown',
    'wizard-hat',
    'astro-helmet',
    'bunny-ears',
    'navy-beret',
    'sailor-hat',
    'explorer-hat',
    'detective-cap',
    'roman-crest',
    'propeller-beanie',
    'neon-visor',
    'chef-hat',
    'monocle-mustache',
    'star-shades',
    'detective-loupe',
    'necktie',
    'ruffle-collar',
    'sailor-scarf',
    'pastel-cardigan',
    'scholar-blazer',
    'sailor-jacket',
    'mountain-vest',
    'detective-trench',
    'paw-cuffs',
    'pastel-cuffs',
    'spiked-collar',
    'pearl-necklace',
    'walkie-strap',
    'rocket-booster',
    'pencil-quiver',
    'sushi-pillow',
    'emblem-cape',
  ] as const) {
    assert.equal(
      shouldShowPinkSignatureBow('pink-teacher', [id]),
      true,
      `Expected Pink Teacher Cat bow visible with ${id}`
    );
  }
});

test('previewOutfitWithEquipped swaps conflicting slot items for live 3D Try-On without mutating base list', () => {
  const base: ('beret' | 'mint-scarf' | 'star-shades')[] = [
    'beret',
    'mint-scarf',
    'star-shades',
  ];
  assert.deepEqual(previewOutfitWithEquipped(base, null), [
    'beret',
    'mint-scarf',
    'star-shades',
  ]);

  // Trying on roman-crest (head slot) replaces beret while keeping neck and face slots
  assert.deepEqual(
    new Set(previewOutfitWithEquipped(base, 'roman-crest')),
    new Set(['roman-crest', 'mint-scarf', 'star-shades'])
  );

  // Trying on pearl-necklace (neck slot) replaces mint-scarf while keeping beret and star-shades
  assert.deepEqual(
    new Set(previewOutfitWithEquipped(base, 'pearl-necklace')),
    new Set(['beret', 'pearl-necklace', 'star-shades'])
  );

  // Trying on emblem-cape (back slot) keeps head, neck, and face intact
  assert.deepEqual(
    new Set(previewOutfitWithEquipped(base, 'emblem-cape')),
    new Set(['beret', 'mint-scarf', 'star-shades', 'emblem-cape'])
  );
});

test('curated outfit sets prorate owned pieces, discount missing pieces, and equip cleanly', async () => {
  const engine = await import('./catOutfitShopEngine');
  let state = awardCoinsInProgress(createInitialProgress(), 300);

  // Every set must occupy distinct slots so every piece equips simultaneously
  for (const setSpec of engine.CAT_OUTFIT_SETS) {
    const items = setSpec.itemIds.map((id) =>
      CAT_OUTFIT_CATALOG.find((item) => item.id === id)
    );
    const slotSet = new Set(items.map((item) => item?.slot));
    assert.equal(
      slotSet.size,
      setSpec.itemIds.length,
      `Set ${setSpec.id} has conflicting item slots`
    );
  }

  // Buy beret individually first (25 coins), then quote pastel-cozy-set
  state = purchaseOutfitInProgress(state, 'beret').nextProgress;
  const quote = engine.getOutfitSetQuote(state, 'pastel-cozy-set');
  assert.ok(quote);
  assert.deepEqual(quote.ownedIds, ['beret']);
  assert.deepEqual(new Set(quote.missingIds), new Set(['pastel-cardigan', 'ruffle-collar', 'pastel-cuffs']));
  // Missing retail: 45 + 25 + 20 = 90; 20% off = 72
  assert.equal(quote.missingRetailPrice, 90);
  assert.equal(quote.missingBundlePrice, 72);
  assert.equal(quote.savings, 18);

  const coinsBefore = state.coins;
  const buySet = engine.purchaseOutfitSetInProgress(state, 'pastel-cozy-set');
  assert.equal(buySet.purchased, true);
  assert.equal(buySet.purchasedCount, 3);
  assert.equal(buySet.coinsSpent, 72);
  state = buySet.nextProgress;
  assert.equal(state.coins, coinsBefore - 72);

  const equipped = resolveEffectiveEquippedOutfits(state);
  for (const id of ['beret', 'pastel-cardigan', 'ruffle-collar', 'pastel-cuffs'] as const) {
    assert.ok(equipped.includes(id), `Expected ${id} equipped after set purchase`);
  }

  // Calling equipOutfitSetInProgress when full set is equipped removes set pieces cleanly
  state = engine.equipOutfitSetInProgress(state, 'pastel-cozy-set');
  assert.equal(resolveEffectiveEquippedOutfits(state).length, 0);

  // Re-equipping equips all pieces again without charging coins
  const coinsAfterRemove = state.coins;
  state = engine.equipOutfitSetInProgress(state, 'pastel-cozy-set');
  assert.equal(state.coins, coinsAfterRemove);
  assert.equal(resolveEffectiveEquippedOutfits(state).length, 4);

  // Live 3D full-set preview combines without mutating base equipped list
  const previewed = engine.previewOutfitSetWithEquipped(['superhero-cape'], 'scholar-blazer-set');
  assert.deepEqual(
    new Set(previewed),
    new Set([
      'superhero-cape',
      'navy-beret',
      'scholar-blazer',
      'necktie',
      'professor-set',
      'paw-cuffs',
    ])
  );
});

test('every catalog item carries a valid rarity tier and blocks direct coin purchase for chest/milestone items', () => {
  for (const item of CAT_OUTFIT_CATALOG) {
    assert.ok(RARITY_META[item.rarity], `Missing RARITY_META for ${item.id}`);
    assert.ok(
      item.source === 'shop' || item.source === 'chest' || item.source === 'milestone',
      `Invalid source for ${item.id}`
    );
  }

  let state = awardCoinsInProgress(createInitialProgress(), 5000);
  const chestItem = CAT_OUTFIT_CATALOG.find((i) => i.id === 'starlight-beret')!;
  const milestoneItem = CAT_OUTFIT_CATALOG.find((i) => i.id === 'a1-aurora-crown')!;
  assert.equal(isOutfitPurchasableWithCoins(chestItem), false);
  assert.equal(isOutfitPurchasableWithCoins(milestoneItem), false);

  const chestBuy = purchaseOutfitInProgress(state, 'starlight-beret');
  assert.equal(chestBuy.purchased, false);
  assert.equal(chestBuy.nextProgress.coins, state.coins);

  const milestoneBuy = purchaseOutfitInProgress(state, 'a1-aurora-crown');
  assert.equal(milestoneBuy.purchased, false);
  assert.match(milestoneBuy.reason ?? '', /Complete A1/);
  assert.equal(milestoneBuy.nextProgress.coins, state.coins);
});

test('7 new themed outfit sets and 2 legendary animated sets are registered with 4 pieces each, one per slot, 20% discount and unique ids', async () => {
  const engine = await import('./catOutfitShopEngine');
  const expectedNewSets = [
    'bakery-barista-set',
    'botanist-greenhouse-set',
    'night-owl-librarian-set',
    'retro-courier-set',
    'rainy-day-commuter-set',
    'cinema-director-set',
    'bumblebee-cat-set',
    'cinder-knight-set',
    'pond-lily-set',
  ] as const;
  const legendarySetIds = new Set<string>(['cinder-knight-set', 'pond-lily-set']);
  const allSetIds = engine.CAT_OUTFIT_SETS.map((s) => s.id);
  assert.equal(new Set(allSetIds).size, allSetIds.length, 'set ids must be unique');
  for (const id of expectedNewSets) {
    const setSpec = engine.CAT_OUTFIT_SETS.find((s) => s.id === id);
    assert.ok(setSpec, `Missing new set ${id}`);
    assert.equal(setSpec.itemIds.length, 4, `Set ${id} must have exactly 4 items`);
    assert.equal(setSpec.discountPercent, 20);
    if (legendarySetIds.has(id)) {
      assert.ok(setSpec.name && setSpec.name.trim().length > 0, `Set ${id} missing EN name`);
      assert.ok(setSpec.ruName && setSpec.ruName.trim().length > 0, `Set ${id} missing RU name`);
      assert.ok(setSpec.esName && setSpec.esName.trim().length > 0, `Set ${id} missing ES name`);
      assert.ok(setSpec.esSubtitle && setSpec.esSubtitle.trim().length > 0, `Set ${id} missing ES subtitle`);
    }
    const items = setSpec.itemIds.map((itemId) =>
      CAT_OUTFIT_CATALOG.find((item) => item.id === itemId)
    );
    for (const item of items) {
      assert.ok(item, `Set ${id} references a missing catalog item`);
      assert.equal(item!.setId, id, `${item!.id} must point back to ${id}`);
      assert.equal(item!.source, 'shop');
      assert.ok(item!.price > 0);
      assert.equal(item!.keepsPinkBowVisible, true);
      if (legendarySetIds.has(id)) {
        assert.equal(item!.rarity, 'legendary', `${item!.id} must be legendary rarity`);
        assert.ok(item!.ruName && item!.ruName.trim().length > 0, `${item!.id} missing RU name`);
        assert.ok(item!.esName && item!.esName.trim().length > 0, `${item!.id} missing ES name`);
        assert.ok(item!.esDescription && item!.esDescription.trim().length > 0, `${item!.id} missing ES description`);
      }
    }
    const slots = new Set(items.map((item) => item!.slot));
    assert.equal(slots.size, 4, `Set ${id} must occupy 4 distinct slots`);
  }

  // Full-set purchase equips all 4 pieces and charges the 20% bundle price.
  let state = awardCoinsInProgress(createInitialProgress(), 3000);
  for (const id of expectedNewSets) {
    const quote = engine.getOutfitSetQuote(state, id);
    assert.ok(quote);
    assert.equal(quote.items.length, 4);
    const expectedBundle = Math.max(1, Math.round(quote.fullRetailPrice * 0.8));
    assert.equal(quote.fullBundlePrice, expectedBundle);
    const res = engine.purchaseOutfitSetInProgress(state, id);
    assert.equal(res.purchased, true, `Set ${id} should be purchasable`);
    assert.equal(res.purchasedCount, 4);
    assert.equal(res.coinsSpent, expectedBundle);
    state = res.nextProgress;
    const equipped = resolveEffectiveEquippedOutfits(state);
    for (const pieceId of quote.set.itemIds) {
      assert.ok(equipped.includes(pieceId), `Expected ${pieceId} equipped after buying ${id}`);
    }
  }

  // Catalog exposes 5 legacy + 7 boutique + 2 legendary + 4 wave 2 = 18 sets; every legacy set id is untouched.
  assert.equal(engine.CAT_OUTFIT_SETS.length, 18);
  for (const legacy of [
    'pastel-cozy-set',
    'scholar-blazer-set',
    'harbor-sailor-set',
    'mountain-explorer-set',
    'detective-trench-set',
  ] as const) {
    assert.ok(engine.CAT_OUTFIT_SETS.some((s) => s.id === legacy), `Legacy set ${legacy} must stay`);
  }
});
