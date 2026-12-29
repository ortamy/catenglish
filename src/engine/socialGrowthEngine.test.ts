import { FileAccountPersistenceAdapter } from './accountPersistenceTestFixtures.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  BOUTIQUE_OUTFIT_SET_ITEM_IDS,
  CAT_OUTFIT_CATALOG,
  MYSTERY_DROP_ELIGIBLE_CATALOG,
} from './catOutfitShopEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { ServerAccountStore } from './serverAccountStore.ts';
import {
  GIFT_WELCOME_COINS,
  REFERRAL_INVITER_COINS,
  REFERRAL_NEWCOMER_COINS,
  SOCIAL_ALREADY_OWNED_FALLBACK_COINS,
  SOCIAL_CRATE_BONUS_COINS,
  SOCIAL_CRATE_COOLDOWN_MS,
  SOCIAL_CRATE_MAX_CLAIMS,
  activateReferralAttributionInProgress,
  applyReferralGiftDropInProgress,
  buildReferralShareUrl,
  claimSocialCrateInProgress,
  getOutfitRarity,
  normalizeReferralCode,
  rollWeightedMysteryOutfit,
  validateAndNormalizeSocialPostUrl,
} from './socialGrowthEngine.ts';

test('rollWeightedMysteryOutfit respects rarity tiers and excludes owned outfits until exhausted', () => {
  const commonItem = CAT_OUTFIT_CATALOG.find((o) => o.price < 30);
  const rareItem = CAT_OUTFIT_CATALOG.find((o) => o.price >= 30 && o.price < 45);
  const epicItem = CAT_OUTFIT_CATALOG.find((o) => o.price >= 45 && o.price < 55);
  const legendaryItem = CAT_OUTFIT_CATALOG.find((o) => o.price >= 55);
  assert.ok(commonItem && rareItem && epicItem && legendaryItem);
  assert.equal(getOutfitRarity(commonItem.id), 'common');
  assert.equal(getOutfitRarity(rareItem.id), 'rare');
  assert.equal(getOutfitRarity(epicItem.id), 'epic');
  assert.equal(getOutfitRarity(legendaryItem.id), 'legendary');

  // Only the original drop-eligible catalog participates in mystery rolls:
  // the 7 boutique sets and milestone items are excluded from free drops.
  const alreadyOwned = MYSTERY_DROP_ELIGIBLE_CATALOG.slice(0, -2).map((o) => o.id);
  const expectedRemaining = new Set(MYSTERY_DROP_ELIGIBLE_CATALOG.slice(-2).map((o) => o.id));

  for (const r of [0, 0.25, 0.5, 0.85, 0.99]) {
    const roll = rollWeightedMysteryOutfit(alreadyOwned, () => r);
    assert.ok(roll);
    assert.equal(roll.allAlreadyOwned, false);
    assert.equal(roll.poolSize, 2);
    assert.ok(expectedRemaining.has(roll.outfit.id));
  }

  // When every catalog item is owned, falls back cleanly with allAlreadyOwned = true
  const fullCatalogOwned = MYSTERY_DROP_ELIGIBLE_CATALOG.map((o) => o.id);
  const fallbackRoll = rollWeightedMysteryOutfit(fullCatalogOwned, () => 0.4);
  assert.ok(fallbackRoll);
  assert.equal(fallbackRoll.allAlreadyOwned, true);
  assert.equal(fallbackRoll.poolSize, MYSTERY_DROP_ELIGIBLE_CATALOG.length);

  // Exhaustive sweep: none of the 36 boutique/legendary set pieces may ever be rolled, even with a huge RNG grid.
  assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.size, 36);
  for (const legendaryId of [
    'cinder-helmet',
    'cinder-cloak',
    'cinder-armor',
    'cinder-gauntlets',
    'lily-crown',
    'lily-shawl',
    'lily-bracelet',
    'lily-ripple',
  ] as const) {
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(legendaryId), true, `Expected ${legendaryId} excluded from mystery pool`);
    assert.equal(MYSTERY_DROP_ELIGIBLE_CATALOG.some((item) => item.id === legendaryId), false, `${legendaryId} must not appear in mystery eligible pool`);
  }
  for (let i = 0; i < 400; i++) {
    const roll = rollWeightedMysteryOutfit([], () => i / 400);
    assert.ok(roll);
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(roll.outfit.id), false, `Boutique item ${roll.outfit.id} leaked into mystery drop`);
    assert.notEqual(roll.outfit.source, 'milestone');
  }
  for (const owned of [CAT_OUTFIT_CATALOG.map((o) => o.id), []]) {
    const roll = rollWeightedMysteryOutfit(owned, () => 0.5);
    assert.ok(roll);
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(roll.outfit.id), false);
  }
});

test('applyReferralGiftDropInProgress awards unowned outfit, +15 coins, and prevents double claims or self-referral', () => {
  const initial = createInitialProgress();
  const baseCoins = initial.coins;
  const myCode = initial.socialGrowth?.myReferralCode ?? '';
  assert.ok(normalizeReferralCode(myCode));

  // Self-referral URL must not trigger drop
  const selfAttempt = applyReferralGiftDropInProgress(initial, {
    refCode: myCode,
    isGift: true,
  });
  assert.equal(selfAttempt.dropped, null);
  assert.equal(selfAttempt.welcomeCoins, 0);

  // Valid incoming friend code + gift flag triggers Mystery Outfit Drop
  const friendCode = myCode === 'CAT-FRIEND1' ? 'CAT-FRIEND2' : 'CAT-FRIEND1';
  const dropRes = applyReferralGiftDropInProgress(initial, {
    refCode: friendCode.toLowerCase(),
    isGift: true,
    rng: () => 0.35,
  });
  assert.ok(dropRes.dropped);
  assert.equal(dropRes.welcomeCoins, GIFT_WELCOME_COINS);
  assert.equal(dropRes.nextProgress.coins, baseCoins + GIFT_WELCOME_COINS);
  assert.equal(dropRes.nextProgress.socialGrowth?.incomingRefCode, friendCode);
  assert.equal(dropRes.nextProgress.socialGrowth?.giftDropClaimed, true);
  assert.ok(dropRes.nextProgress.ownedOutfitIds.includes(dropRes.dropped.outfitId));
  assert.ok(dropRes.nextProgress.equippedOutfitIds?.includes(dropRes.dropped.outfitId));

  // StrictMode / reload idempotency: second pass never grants another outfit or coins
  const replay = applyReferralGiftDropInProgress(dropRes.nextProgress, {
    refCode: friendCode,
    isGift: true,
  });
  assert.equal(replay.dropped, null);
  assert.equal(replay.welcomeCoins, 0);
  assert.equal(replay.nextProgress.coins, dropRes.nextProgress.coins);
});

test('validateAndNormalizeSocialPostUrl canonicalizes X/Threads variants and rejects invalid links', () => {
  const xTwitter = validateAndNormalizeSocialPostUrl(
    'https://twitter.com/CatLearner_01/status/1899123456789012345?s=20&t=xyz'
  );
  const xCanonical = validateAndNormalizeSocialPostUrl(
    'https://x.com/catlearner_01/status/1899123456789012345/photo/1'
  );
  assert.equal(xTwitter.ok, true);
  assert.equal(xCanonical.ok, true);
  assert.equal(xTwitter.platform, 'x');
  assert.equal(xTwitter.normalizedUrl, 'https://x.com/catlearner_01/status/1899123456789012345');
  assert.equal(xTwitter.normalizedUrl, xCanonical.normalizedUrl);

  const threadsNet = validateAndNormalizeSocialPostUrl(
    'https://www.threads.net/@CatStudent/post/C9AbCdEf123?xmt=abc'
  );
  const threadsCom = validateAndNormalizeSocialPostUrl(
    'https://threads.com/catstudent/post/C9AbCdEf123'
  );
  assert.equal(threadsNet.ok, true);
  assert.equal(threadsCom.ok, true);
  assert.equal(threadsNet.platform, 'threads');
  assert.equal(threadsNet.normalizedUrl, 'https://www.threads.net/@catstudent/post/C9AbCdEf123');
  assert.equal(threadsNet.normalizedUrl, threadsCom.normalizedUrl);

  // Reject insecure http://, non-post profiles, and unsupported hosts
  assert.equal(
    validateAndNormalizeSocialPostUrl('http://x.com/cat/status/1899123456789012345').ok,
    false
  );
  assert.equal(validateAndNormalizeSocialPostUrl('https://x.com/Catenglish').ok, false);
  assert.equal(
    validateAndNormalizeSocialPostUrl('https://evil.example.com/user/status/1899123456789012345').ok,
    false
  );
  assert.equal(validateAndNormalizeSocialPostUrl('not a url').ok, false);

  const shareUrl = buildReferralShareUrl('https://catenglish.app/', 'cat-abc123');
  assert.equal(shareUrl, 'https://catenglish.app/?ref=CAT-ABC123&gift=1');
  assert.equal(normalizeReferralCode('https://catenglish.app/?ref=cat-xyz987&gift=1'), 'CAT-XYZ987');
});

test('claimSocialCrateInProgress enforces Step 2 follow, duplicate URL, cooldown, max claims & fallback coins', () => {
  const baseTime = Date.UTC(2026, 5, 1, 12, 0, 0);
  let state = createInitialProgress();

  // Reject when Step 2 follow toggle is unchecked
  const unchecked = claimSocialCrateInProgress(state, {
    postUrl: 'https://x.com/learner/status/1800000000000000001',
    followedOfficialHandle: false,
    nowMs: baseTime,
  });
  assert.equal(unchecked.claimed, false);

  // Successful 1st claim
  const first = claimSocialCrateInProgress(state, {
    postUrl: 'https://x.com/learner/status/1800000000000000001?s=20',
    followedOfficialHandle: true,
    nowMs: baseTime,
    rng: () => 0.1,
  });
  assert.equal(first.claimed, true);
  assert.equal(first.coinsAwarded, SOCIAL_CRATE_BONUS_COINS);
  assert.ok(first.dropRecord);
  assert.equal(first.nextProgress.coins, state.coins + SOCIAL_CRATE_BONUS_COINS);
  state = first.nextProgress;

  // Same post via twitter.com even after cooldown is blocked by canonical URL dedupe
  const dup = claimSocialCrateInProgress(state, {
    postUrl: 'https://twitter.com/Learner/status/1800000000000000001',
    followedOfficialHandle: true,
    nowMs: baseTime + SOCIAL_CRATE_COOLDOWN_MS + 10_000,
  });
  assert.equal(dup.claimed, false);
  assert.match(dup.error ?? '', /already been claimed/i);

  // Fresh post inside 24h cooldown is blocked
  const tooSoon = claimSocialCrateInProgress(state, {
    postUrl: 'https://x.com/learner/status/1800000000000000002',
    followedOfficialHandle: true,
    nowMs: baseTime + SOCIAL_CRATE_COOLDOWN_MS - 60_000,
  });
  assert.equal(tooSoon.claimed, false);
  assert.match(tooSoon.error ?? '', /cooldown/i);

  // Advance past cooldown up to SOCIAL_CRATE_MAX_CLAIMS
  for (let i = 2; i <= SOCIAL_CRATE_MAX_CLAIMS; i++) {
    const nextClaim = claimSocialCrateInProgress(state, {
      postUrl: `https://x.com/learner/status/180000000000000000${i}`,
      followedOfficialHandle: true,
      nowMs: baseTime + i * (SOCIAL_CRATE_COOLDOWN_MS + 1000),
      rng: () => 0.25,
    });
    assert.equal(nextClaim.claimed, true);
    state = nextClaim.nextProgress;
  }

  // 4th claim is rejected by max-3 account cap
  const overMax = claimSocialCrateInProgress(state, {
    postUrl: 'https://x.com/learner/status/1800000000000000099',
    followedOfficialHandle: true,
    nowMs: baseTime + 10 * SOCIAL_CRATE_COOLDOWN_MS,
  });
  assert.equal(overMax.claimed, false);
  assert.match(overMax.error ?? '', /Maximum of 3/i);

  // All-owned catalog grants extra fallback coins
  const allOwnedState = {
    ...createInitialProgress(),
    ownedOutfitIds: CAT_OUTFIT_CATALOG.map((o) => o.id),
  };
  const fallbackClaim = claimSocialCrateInProgress(allOwnedState, {
    postUrl: 'https://www.threads.net/@catfan/post/C9TestPost01',
    followedOfficialHandle: true,
    nowMs: baseTime,
  });
  assert.equal(fallbackClaim.claimed, true);
  assert.equal(
    fallbackClaim.coinsAwarded,
    SOCIAL_CRATE_BONUS_COINS + SOCIAL_ALREADY_OWNED_FALLBACK_COINS
  );
});

test('ServerAccountStore persists referral attribution, preserves offline referrer coins on sync, and blocks global post reuse', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catenglish-growth-'));
  try {
    const store = new ServerAccountStore(new FileAccountPersistenceAdapter(tmpDir));

    // 1. Account A registers
    const progA = createInitialProgress();
    const linkA = await store.linkAccount({
      email: 'alice@catenglish.app',
      passcode: 'secret123',
      playerId: 'player-alice',
      nickname: 'AliceCat',
      progress: progA,
    });
    assert.equal(linkA.ok, true);
    if (!linkA.ok) throw new Error('Alice link failed');
    const aliceCode = linkA.account.referralCode!;
    assert.ok(normalizeReferralCode(aliceCode));

    // Self-referral check on Alice's session
    const selfRef = await store.activateReferralForSession({
      token: linkA.token,
      referralCode: aliceCode,
    });
    assert.equal(selfRef.ok, false);
    assert.match(selfRef.error ?? '', /own account/i);

    // 2. Account B registers using Alice's referral code
    const progB = createInitialProgress();
    const linkB = await store.linkAccount({
      email: 'bob@catenglish.app',
      passcode: 'secret456',
      playerId: 'player-bob',
      nickname: 'BobCat',
      progress: progB,
      referralCode: aliceCode,
    });
    assert.equal(linkB.ok, true);
    if (!linkB.ok) throw new Error('Bob link failed');
    assert.equal(linkB.referralApplied, true);
    assert.equal(linkB.referralCoinsAwarded, REFERRAL_NEWCOMER_COINS);
    assert.equal(linkB.progress.coins, progB.coins + REFERRAL_NEWCOMER_COINS);
    assert.equal(linkB.progress.socialGrowth?.referredByCode, aliceCode);

    // Re-activating another referral code on Bob must fail
    const doubleRef = await store.activateReferralForSession({
      token: linkB.token,
      referralCode: aliceCode,
    });
    assert.equal(doubleRef.ok, false);

    // 3. Alice calls syncProgress with her older browser snapshot (referralCount: 0, coins: 60)
    // ServerAccountStore MUST preserve the +75 referral coins earned while Alice was offline!
    const syncA = await store.syncProgress(linkA.token, progA, 'AliceCat');
    assert.equal(syncA.ok, true);
    if (!syncA.ok) throw new Error('Alice sync failed');
    assert.equal(syncA.progress.coins, progA.coins + REFERRAL_INVITER_COINS);
    assert.equal(syncA.progress.socialGrowth?.referralCount, 1);
    assert.equal(syncA.progress.socialGrowth?.referralCoinsEarned, REFERRAL_INVITER_COINS);

    // Verify Account A login also reflects referral credit cleanly
    const loginA = await store.loginAccount({ email: 'alice@catenglish.app', passcode: 'secret123' });
    assert.equal(loginA.ok, true);
    if (!loginA.ok) throw new Error('Alice login failed');
    assert.equal(loginA.progress.coins, progA.coins + REFERRAL_INVITER_COINS);

    // 4. Global duplicate post URL rejection + 24h cooldown check
    const t0 = Date.UTC(2026, 6, 10, 10, 0, 0);
    const aliceCrate = await store.claimSocialCrate({
      token: linkA.token,
      postUrl: 'https://twitter.com/AliceCat/status/1900000000000000111?s=20',
      followedOfficialHandle: true,
      nowMs: t0,
      rng: () => 0.2,
    });
    assert.equal(aliceCrate.status, 200);
    assert.equal(aliceCrate.body.ok, true);
    assert.equal(aliceCrate.body.bonusCoins, SOCIAL_CRATE_BONUS_COINS);

    // Bob tries the canonicalized variant of Alice's post -> blocked globally with 409!
    const bobReuse = await store.claimSocialCrate({
      token: linkB.token,
      postUrl: 'https://x.com/alicecat/status/1900000000000000111/photo/1',
      followedOfficialHandle: true,
      nowMs: t0 + SOCIAL_CRATE_COOLDOWN_MS + 1000,
    });
    assert.equal(bobReuse.status, 409);
    assert.equal(bobReuse.body.ok, false);

    // Alice tries a new post within 24h cooldown -> blocked with 429
    const aliceTooSoon = await store.claimSocialCrate({
      token: linkA.token,
      postUrl: 'https://x.com/alicecat/status/1900000000000000222',
      followedOfficialHandle: true,
      nowMs: t0 + 60_000,
    });
    assert.equal(aliceTooSoon.status, 429);

    // Alice tries a new post after 24h cooldown -> succeeds with 200
    const aliceSecond = await store.claimSocialCrate({
      token: linkA.token,
      postUrl: 'https://www.threads.net/@alicecat/post/C9SecondPost',
      followedOfficialHandle: true,
      nowMs: t0 + SOCIAL_CRATE_COOLDOWN_MS + 5_000,
      rng: () => 0.7,
    });
    assert.equal(aliceSecond.status, 200);
    assert.equal(aliceSecond.body.ok, true);

    // Verify activateReferralAttributionInProgress helper agrees on pure update
    const pureRes = activateReferralAttributionInProgress(createInitialProgress(), {
      refCode: aliceCode,
    });
    assert.equal(pureRes.activated, true);
    assert.equal(pureRes.coinsAwarded, REFERRAL_NEWCOMER_COINS);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('server routes, App wiring, and UI components uphold Social Growth & Mystery Outfit contracts', () => {
  const root = process.cwd();
  const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  const appSource = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const inviteViewSource = fs.readFileSync(
    path.join(root, 'src/components/InviteEarnView.tsx'),
    'utf8'
  );
  const bannerSource = fs.readFileSync(
    path.join(root, 'src/components/MysteryDropBanner.tsx'),
    'utf8'
  );
  const syncModalSource = fs.readFileSync(
    path.join(root, 'src/components/AccountSyncModal.tsx'),
    'utf8'
  );

  assert.match(serverSource, /app\.get\('\/api\/growth\/status'/);
  assert.match(serverSource, /app\.post\('\/api\/growth\/activate-referral'/);
  assert.match(serverSource, /app\.post\('\/api\/growth\/claim-social-crate'/);
  assert.match(serverSource, /growthRateLimiter/);

  assert.match(appSource, /applyReferralGiftDropInProgress/);
  assert.match(appSource, /MysteryDropBanner/);
  assert.match(appSource, /handleClaimSocialCrateSuccess/);
  assert.match(appSource, /handleApplyReferralCode/);

  assert.match(inviteViewSource, /invite-earn-view/);
  assert.match(inviteViewSource, /invite-post-url-input/);
  assert.match(inviteViewSource, /invite-follow-checkbox/);
  assert.match(inviteViewSource, /invite-unlock-crate-btn/);
  assert.match(inviteViewSource, /copy-referral-link-btn/);
  assert.match(inviteViewSource, /\/api\/growth\/claim-social-crate/);

  assert.match(bannerSource, /mystery-drop-banner/);
  assert.match(syncModalSource, /account-referral-input/);
});
