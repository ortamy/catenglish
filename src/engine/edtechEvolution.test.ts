import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { MemoryAccountPersistenceAdapter } from './accountPersistenceTestFixtures.ts';
import {
  FIRST_60S_CLAIM_ID,
  FIRST_60S_WELCOME_REWARD_COINS,
  FIRST_60S_WELCOME_REWARD_XP,
  GIFT_WELCOME_CLAIM_ID,
  MAX_PLAUSIBLE_COIN_BALANCE,
  QUICK_SESSION_DAILY_COINS,
  reconcileSyncedProgressWithServer,
  resolveAuthoritativeRewardSpec,
} from './economySecurity.ts';
import { applyLanguagePreference } from '../i18n/index.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import {
  buildQuickSessionItems,
  completeFirst60sOnboardingInProgress,
  completeQuickSessionInProgress,
  countDueStumbleItems,
  enqueueStumbleItemInProgress,
  FIRST_60S_PROMPTS_BY_LEVEL,
  getDueStumbleItems,
  HESITATION_THRESHOLD_MS,
  reviewStumbleItemInProgress,
} from './retentionEngine.ts';
import { ServerAccountStore } from './serverAccountStore.ts';

function readWorkspaceFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('Upgrade 1: First 60s prompts provide A1 & B1-B2 English tracks and idempotent welcome grant', () => {
  assert.ok(FIRST_60S_PROMPTS_BY_LEVEL.A1.length >= 3);
  assert.ok(FIRST_60S_PROMPTS_BY_LEVEL['B1-B2'].length >= 3);

  for (const track of ['A1', 'B1-B2'] as const) {
    for (const p of FIRST_60S_PROMPTS_BY_LEVEL[track]) {
      assert.ok(p.prompt.length > 5);
      assert.ok(!/[А-Яа-яЁё]/.test(p.prompt));
      assert.ok(!/[А-Яа-яЁё]/.test(p.spokenSentence));
      assert.ok(p.options.includes(p.correctAnswer));
      assert.ok(p.contrastScenes[p.correctAnswer]);
    }
  }

  const guest = createInitialProgress('teens');
  const startCoins = guest.coins;
  const startXp = guest.xp;

  // Skipping preserves frictionless guest play without claiming the completion bonus
  const skipped = completeFirst60sOnboardingInProgress(guest, {
    calibratedLevel: 'A1',
    selectedPromptsCount: 0,
    skipped: true,
    todayIso: '2026-12-14',
  });
  assert.equal(skipped.coinsAwarded, 0);
  assert.equal(skipped.xpAwarded, 0);
  assert.equal(skipped.nextProgress.coins, startCoins);
  assert.equal(skipped.nextProgress.first60sOnboarding?.skipped, true);
  assert.equal(skipped.nextProgress.first60sOnboarding?.rewardClaimed, false);

  // Completing B1-B2 warm-up sets preferredCefrLevel = B1+, claims +25 Coins & +20 XP once
  const firstComplete = completeFirst60sOnboardingInProgress(skipped.nextProgress, {
    calibratedLevel: 'B1-B2',
    selectedPromptsCount: 3,
    skipped: false,
    todayIso: '2026-12-14',
  });
  assert.equal(firstComplete.alreadyClaimed, false);
  assert.equal(firstComplete.coinsAwarded, FIRST_60S_WELCOME_REWARD_COINS);
  assert.equal(firstComplete.xpAwarded, FIRST_60S_WELCOME_REWARD_XP);
  assert.equal(firstComplete.nextProgress.preferredCefrLevel, 'B1+');
  assert.equal(firstComplete.nextProgress.onboardingConfirmed, true);
  assert.ok(firstComplete.nextProgress.claimedRewardIds?.includes(FIRST_60S_CLAIM_ID));

  // Replaying First 60s later updates calibration level cleanly but awards 0 duplicate coins/XP
  const replay = completeFirst60sOnboardingInProgress(firstComplete.nextProgress, {
    calibratedLevel: 'A1',
    selectedPromptsCount: 3,
    skipped: false,
    todayIso: '2026-12-15',
  });
  assert.equal(replay.alreadyClaimed, true);
  assert.equal(replay.coinsAwarded, 0);
  assert.equal(replay.xpAwarded, 0);
  assert.equal(replay.nextProgress.coins, firstComplete.nextProgress.coins);
  assert.equal(replay.nextProgress.preferredCefrLevel, 'A1');
});

test('Upgrade 2: Stumble Deck captures mistakes & >=15s hesitations, runs SM-2, and builds Quick Sessions', () => {
  let prog = createInitialProgress('adults');

  // Fast correct attempt (< 15s, no miss) is NOT added to Stumble Deck
  const fastResult = enqueueStumbleItemInProgress(prog, {
    id: 'lesson-1:ex-1',
    lessonId: 'lesson-1',
    exerciseId: 'ex-1',
    reviewTag: 'prepositions',
    prompt: 'The cat sits ___ the box.',
    correctAnswer: 'in',
    missed: false,
    hesitatedMs: 4200,
    todayIso: '2026-12-14',
  });
  assert.equal(fastResult.reviewQueue.length, 0);

  // Slow hesitation (>= 15,000ms) IS captured even without a wrong click
  prog = enqueueStumbleItemInProgress(prog, {
    id: 'lesson-1:ex-2',
    lessonId: 'lesson-1',
    exerciseId: 'ex-2',
    reviewTag: 'grammar',
    prompt: 'She has waited here ___ 9:00 AM.',
    correctAnswer: 'since',
    missed: false,
    hesitatedMs: HESITATION_THRESHOLD_MS + 1500,
    todayIso: '2026-12-14',
  });
  // Direct miss IS captured and increments mistakeCountsByTag
  prog = enqueueStumbleItemInProgress(prog, {
    id: 'lesson-2:ex-1',
    lessonId: 'lesson-2',
    exerciseId: 'ex-1',
    reviewTag: 'perception',
    prompt: 'We silently ___ the bird hop across the lawn.',
    correctAnswer: 'watch',
    missed: true,
    hesitatedMs: 6500,
    todayIso: '2026-12-14',
  });

  assert.equal(prog.reviewQueue.length, 2);
  assert.equal(countDueStumbleItems(prog, '2026-12-14'), 2);
  assert.equal(prog.mistakeCountsByTag.perception, 1);

  const orderedDue = getDueStumbleItems(prog, '2026-12-14');
  assert.equal(orderedDue[0].id, 'lesson-2:ex-1');

  // Quick Session always builds up to 5 calibrated cards prioritizing due Stumble items first
  const sprint = buildQuickSessionItems(prog, '2026-12-14', 5);
  assert.equal(sprint.length, 5);
  assert.equal(sprint[0].kind, 'stumble');
  assert.equal(sprint[0].reviewItemId, 'lesson-2:ex-1');
  assert.equal(sprint[1].kind, 'stumble');
  assert.equal(sprint[1].hesitatedMs, HESITATION_THRESHOLD_MS + 1500);

  // SM-2 rating 'good' pushes nextReviewDateIso +1 day; rating 'again' keeps due today; double 'easy' graduates
  const afterGood = reviewStumbleItemInProgress(prog, {
    reviewId: 'lesson-2:ex-1',
    rating: 'good',
    todayIso: '2026-12-14',
  });
  const goodCard = afterGood.reviewQueue.find((r) => r.id === 'lesson-2:ex-1');
  assert.ok(goodCard);
  assert.equal(goodCard.intervalDays, 1);
  assert.equal(goodCard.nextReviewDateIso, '2026-12-15');
  assert.equal(countDueStumbleItems(afterGood, '2026-12-14'), 1);

  const graduated = reviewStumbleItemInProgress(afterGood, {
    reviewId: 'lesson-2:ex-1',
    rating: 'easy',
    todayIso: '2026-12-15',
  });
  assert.equal(
    graduated.reviewQueue.some((r) => r.id === 'lesson-2:ex-1'),
    false
  );

  // Completing Quick Session claims daily bonus idempotently on first session of the day
  const sessionOne = completeQuickSessionInProgress(prog, {
    outcomes: [{ reviewItemId: 'lesson-2:ex-1', rating: 'good' }],
    correctCount: 5,
    totalCount: 5,
    todayIso: '2026-12-14',
  });
  assert.equal(sessionOne.dailyBonusClaimed, true);
  assert.equal(sessionOne.awardedCoins, QUICK_SESSION_DAILY_COINS);
  assert.equal(sessionOne.nextProgress.quickSessionsCompleted, 1);
  assert.equal(sessionOne.nextProgress.lastQuickSessionDateIso, '2026-12-14');

  const sessionTwo = completeQuickSessionInProgress(sessionOne.nextProgress, {
    outcomes: [],
    correctCount: 4,
    totalCount: 5,
    todayIso: '2026-12-14',
  });
  assert.equal(sessionTwo.dailyBonusClaimed, false);
  assert.equal(sessionTwo.awardedCoins - sessionTwo.dailyGoalCoinsAwarded, 5);
  assert.equal(sessionTwo.nextProgress.quickSessionsCompleted, 2);
});

test('Upgrade 3: Economy anti-spoofing, ServerAccountStore idempotent claims, and smart merge', async () => {
  assert.equal(
    resolveAuthoritativeRewardSpec('first-60s-welcome', FIRST_60S_CLAIM_ID, '2026-12-14').ok,
    true
  );
  assert.equal(
    resolveAuthoritativeRewardSpec('first-60s-welcome', 'tampered-id', '2026-12-14').ok,
    false
  );
  assert.equal(
    resolveAuthoritativeRewardSpec('gift-drop-welcome', GIFT_WELCOME_CLAIM_ID, '2026-12-14').ok,
    true
  );

  const serverBaseline = createInitialProgress('teens');
  const forgedClient = {
    ...serverBaseline,
    xp: serverBaseline.xp + 10,
    coins: 999_999_999,
    ownedCryptoItemIds: ['aurora-halo-ring' as const],
    equippedCryptoLoadout: {
      locationId: null,
      trailId: null,
      auraId: 'aurora-halo-ring' as const,
      gambitFlairId: null,
    },
    claimedRewardIds: [FIRST_60S_CLAIM_ID],
  };

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: forgedClient,
    serverProgress: serverBaseline,
    verifiedCryptoItemIds: [],
    serverReferralCode: 'CAT-TEST12',
    serverReferredByCode: null,
    serverReferralCount: 1,
    serverReferralCoinsEarned: 75,
    unseenReferralCoins: 0,
  });

  // Unverified crypto item + forged loadout stripped; absurd coins clamped well below MAX_PLAUSIBLE_COIN_BALANCE
  assert.deepEqual(reconciled.ownedCryptoItemIds, []);
  assert.equal(reconciled.equippedCryptoLoadout?.auraId, null);
  assert.ok(reconciled.coins < MAX_PLAUSIBLE_COIN_BALANCE);
  assert.ok(reconciled.coins <= serverBaseline.coins + 400);
  assert.equal(reconciled.socialGrowth?.referralCount, 1);
  assert.equal(reconciled.socialGrowth?.referralCoinsEarned, 75);

  // ServerAccountStore end-to-end persistence & idempotent reward claims
  const store = new ServerAccountStore(new MemoryAccountPersistenceAdapter());
  const reg = await store.registerAccount({
    email: 'scholar@catenglish.app',
    password: 'strong-password-1',
    playerId: 'p_scholar',
    nickname: 'ProfessorPaws',
    progress: createInitialProgress('teens'),
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;

  const firstClaim = await store.claimEconomyReward({
    token: reg.token,
    kind: 'first-60s-welcome',
    claimId: FIRST_60S_CLAIM_ID,
    todayIso: '2026-12-14',
  });
  assert.equal(firstClaim.ok, true);
  if (firstClaim.ok) {
    assert.equal(firstClaim.authenticated, true);
    assert.equal(firstClaim.alreadyClaimed, false);
    assert.equal(firstClaim.coinsAwarded, FIRST_60S_WELCOME_REWARD_COINS);
  }

  const secondClaim = await store.claimEconomyReward({
    token: reg.token,
    kind: 'first-60s-welcome',
    claimId: FIRST_60S_CLAIM_ID,
    todayIso: '2026-12-14',
  });
  assert.equal(secondClaim.ok, true);
  if (secondClaim.ok) {
    assert.equal(secondClaim.alreadyClaimed, true);
    assert.equal(secondClaim.coinsAwarded, 0);
  }

  // Server-verified crypto unlock survives subsequent client sync without unverified spoofs
  await store.recordVerifiedCryptoUnlock({ token: reg.token, itemId: 'aurora-halo-ring', txid: 'a'.repeat(64) });
  const syncAfterSpoof = await store.syncProgress(reg.token, {
    ...reg.progress,
    ownedCryptoItemIds: ['aurora-halo-ring', 'neon-rooftop-night'],
    coins: 5_000_000,
  });
  assert.equal(syncAfterSpoof.ok, true);
  if (syncAfterSpoof.ok) {
    assert.deepEqual(syncAfterSpoof.progress.ownedCryptoItemIds, ['aurora-halo-ring']);
    assert.ok(syncAfterSpoof.progress.coins < 50_000);
  }

  // Smart merge preserves new retention, calibration, locale, and claim fields non-destructively
  const localGuest = completeFirst60sOnboardingInProgress(
    applyLanguagePreference(createInitialProgress('kids'), 'es', 'light'),
    { calibratedLevel: 'B1-B2', selectedPromptsCount: 3, todayIso: '2026-12-14' }
  ).nextProgress;
  const cloudSave = {
    ...createInitialProgress('teens'),
    xp: 450,
    coins: 210,
    quickSessionsCompleted: 4,
    lastQuickSessionDateIso: '2026-12-13',
    claimedRewardIds: ['quick-session:2026-12-13'],
  };
  const merged = mergeUserProgress(localGuest, cloudSave);
  assert.equal(merged.uiLocale, 'es');
  assert.equal(merged.scaffoldingMode, 'light');
  assert.equal(merged.quickSessionsCompleted, 4);
  assert.equal(merged.first60sOnboarding?.completed, true);
  assert.ok(merged.claimedRewardIds?.includes(FIRST_60S_CLAIM_ID));
  assert.ok(merged.claimedRewardIds?.includes('quick-session:2026-12-13'));
});

test('Upgrades 4 & 5: 3D reactions, Shop clarity, Platega localization, ShareCard, and bundle boundaries', () => {
  const catStageSrc = readWorkspaceFile('src/three/CatStage.tsx');
  assert.ok(catStageSrc.includes("'celebrate'"));
  assert.ok(catStageSrc.includes("'thinking'"));
  assert.ok(catStageSrc.includes("'tryon'"));

  const appSrc = readWorkspaceFile('src/App.tsx');
  const shopSrc = readWorkspaceFile('src/components/CatOutfitShopView.tsx');
  assert.ok(shopSrc.includes('shop-free-vs-paid-card'));
  assert.ok(appSrc.includes("'tryon'"));

  const plategaSrc = readWorkspaceFile('src/components/PlategaTariffsSection.tsx');
  assert.ok(plategaSrc.includes('useI18n'));
  assert.ok(plategaSrc.includes('platega-email-input'));
  assert.ok(plategaSrc.includes('platega-pay-btn'));

  const inviteSrc = readWorkspaceFile('src/components/InviteEarnView.tsx');
  assert.ok(inviteSrc.includes('useI18n'));
  assert.ok(inviteSrc.includes('ShareCatCardPanel'));

  const shareCardSrc = readWorkspaceFile('src/components/ShareCatCardPanel.tsx');
  assert.ok(shareCardSrc.includes('renderCatShareCardToCanvas'));
  assert.ok(shareCardSrc.includes('buildCatShareCaption'));
  assert.ok(shareCardSrc.includes('share-card-download-btn'));
  assert.ok(shareCardSrc.includes('share-card-copy-caption-btn'));

  // Bundle isolation check: First60sExperience & QuickSessionModal must never import heavy datasets statically
  for (const rel of [
    'src/components/First60sExperience.tsx',
    'src/components/QuickSessionModal.tsx',
    'src/engine/retentionEngine.ts',
  ]) {
    const src = readWorkspaceFile(rel);
    assert.ok(!src.includes("data/curriculum'"), `${rel} must not statically import curriculum`);
    assert.ok(!src.includes("data/curriculum.ts"), `${rel} must not statically import curriculum.ts`);
    assert.ok(!src.includes("data/vocabDeck"), `${rel} must not statically import vocabDeck`);
  }
});

test('stale or forged paid revision cannot overwrite paid credit', () => {
  const baseline={...createInitialProgress('teens'),coins:160,paidCoinsRevision:1};
  const reconcile=(coins:number,paidCoinsRevision:number)=>reconcileSyncedProgressWithServer({
    clientProgress:{...baseline,coins,paidCoinsRevision},serverProgress:baseline,
    verifiedCryptoItemIds:[],serverReferralCode:'CAT-TEST12',serverReferredByCode:null,
    serverReferralCount:0,serverReferralCoinsEarned:0,unseenReferralCoins:0,
  });
  assert.equal(reconcile(60,0).coins,160);
  assert.equal(reconcile(9999,2).coins,160);
  assert.equal(reconcile(9999,2).paidCoinsRevision,1);
  assert.equal(reconcile(120,1).coins,120);
});
