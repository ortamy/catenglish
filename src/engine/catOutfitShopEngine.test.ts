import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardCoinsInProgress,
  CAT_OUTFIT_CATALOG,
  INITIAL_COINS,
  isValidCatOutfitId,
  previewOutfitWithEquipped,
  purchaseOutfitInProgress,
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

test('expanded catalog covers headwear, neckwear, face, and backwear and enforces single item per slot', () => {
  const expectedIds = [
    'star-crown',
    'wizard-hat',
    'astro-helmet',
    'bunny-ears',
    'beret',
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
    'spiked-collar',
    'pearl-necklace',
    'walkie-strap',
    'superhero-cape',
    'mini-jetpack',
    'fairy-wings',
    'explorer-pack',
    'rocket-booster',
    'pencil-quiver',
    'sushi-pillow',
    'emblem-cape',
  ] as const;

  for (const id of expectedIds) {
    assert.equal(isValidCatOutfitId(id), true, `Expected ${id} in catalog`);
  }
  assert.equal(CAT_OUTFIT_CATALOG.length, expectedIds.length);

  let state = awardCoinsInProgress(createInitialProgress(), 1200);
  state = selectCatPersonaInProgress(state, 'pink-teacher');

  // Equip wizard-hat, mint-scarf, professor-set, and superhero-cape simultaneously (different slots)
  state = purchaseOutfitInProgress(state, 'wizard-hat').nextProgress;
  state = purchaseOutfitInProgress(state, 'mint-scarf').nextProgress;
  state = purchaseOutfitInProgress(state, 'professor-set').nextProgress;
  state = purchaseOutfitInProgress(state, 'superhero-cape').nextProgress;

  assert.deepEqual(
    new Set(resolveEffectiveEquippedOutfits(state)),
    new Set(['wizard-hat', 'mint-scarf', 'professor-set', 'superhero-cape'])
  );

  // Buying star-shades swaps professor-set out of face slot and clears legacy flag
  state = purchaseOutfitInProgress(state, 'star-shades').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('star-shades'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('professor-set'));
  assert.equal(state.professorAccessories, false);

  // Buying spiked-collar swaps mint-scarf out of neck slot
  state = purchaseOutfitInProgress(state, 'spiked-collar').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('spiked-collar'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('mint-scarf'));

  // Buying sushi-pillow swaps superhero-cape out of back slot, keeping head/neck/face intact
  state = purchaseOutfitInProgress(state, 'sushi-pillow').nextProgress;
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('sushi-pillow'));
  assert.ok(!resolveEffectiveEquippedOutfits(state).includes('superhero-cape'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('wizard-hat'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('spiked-collar'));
  assert.ok(resolveEffectiveEquippedOutfits(state).includes('star-shades'));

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
    'roman-crest',
    'propeller-beanie',
    'neon-visor',
    'chef-hat',
    'monocle-mustache',
    'star-shades',
    'detective-loupe',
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
