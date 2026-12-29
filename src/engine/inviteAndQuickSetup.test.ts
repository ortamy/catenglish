import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  clearRecordedProductEvents,
  getRecordedProductEvents,
  trackProductEvent,
} from './productAnalytics.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import {
  REFERRAL_INVITER_COINS,
  REFERRAL_NEWCOMER_COINS,
  SOCIAL_CRATE_BONUS_COINS,
  applyReferralGiftDropInProgress,
  buildReferralShareUrl,
} from './socialGrowthEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Invite & Earn preserves exact coin rewards, dynamic origin URL, and non-overwriting ?ref= code', () => {
  assert.equal(REFERRAL_INVITER_COINS, 75);
  assert.equal(REFERRAL_NEWCOMER_COINS, 35);
  assert.equal(SOCIAL_CRATE_BONUS_COINS, 45);

  const shareUrl = buildReferralShareUrl('https://example.org', 'CAT-AB12CD');
  assert.equal(shareUrl, 'https://example.org/?ref=CAT-AB12CD&gift=1');

  const initial = createInitialProgress('teens', '2026-12-19');
  const first = applyReferralGiftDropInProgress(initial, {
    refCode: 'CAT-FIRST1',
    isGift: true,
    nowIso: '2026-12-19T00:00:00.000Z',
  });
  assert.equal(first.nextProgress.socialGrowth?.incomingRefCode, 'CAT-FIRST1');

  const second = applyReferralGiftDropInProgress(first.nextProgress, {
    refCode: 'CAT-OTHER2',
    isGift: true,
    nowIso: '2026-12-19T00:05:00.000Z',
  });
  assert.equal(
    second.nextProgress.socialGrowth?.incomingRefCode,
    'CAT-FIRST1',
    'Saved ?ref= code must never be silently overwritten'
  );
});

test('Invite & Earn UI replaces duplicate referral cards and keeps honest non-money / no-payout messaging', () => {
  const inviteSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/InviteEarnView.tsx'),
    'utf8'
  );
  const dashboardSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
    'utf8'
  );
  const shopSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const topNavSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'),
    'utf8'
  );

  assert.ok(inviteSrc.includes('copy-referral-link-btn'));
  assert.ok(inviteSrc.includes('invite-subtab-referrals'));
  assert.ok(inviteSrc.includes('invite-subtab-partners'));
  assert.ok(inviteSrc.includes('partner-payout-notice'));
  assert.ok(inviteSrc.includes('partner-become-cta'));
  assert.ok(inviteSrc.includes('coinsDisclaimer'));
  assert.ok(inviteSrc.includes('LEGAL_SUPPORT_CONFIG.supportEmail'));
  assert.equal(inviteSrc.includes('cat-english.ai.studio'), false);
  assert.equal(inviteSrc.includes('USDC'), false);

  assert.ok(dashboardSrc.includes('dashboard-invite-teaser'));
  assert.ok(shopSrc.includes('shop-invite-link-plaque'));

  assert.ok(topNavSrc.includes('nav-tab-invite'));
  assert.equal(topNavSrc.includes('topnav-earn-coins-btn'), false);
  assert.ok(topNavSrc.includes('showNumericStats &&'));
  assert.ok(dashboardSrc.includes('dashboard-dismiss-earn-card-btn'));
  assert.ok(inviteSrc.includes('earn-current-balance'));
  assert.ok(inviteSrc.includes('copy-referral-code-btn'));
  assert.ok(inviteSrc.includes('earn-invite-status-list'));
  assert.ok(inviteSrc.includes('earn-how-to-list'));
});

test('Quick Setup goal fields merge safely and new analytics events record cleanly', () => {
  const local = {
    ...createInitialProgress('adults', '2026-12-19'),
    onboardingConfirmed: true,
    learnerFor: 'skipped' as const,
    mainLearningGoal: 'travel' as const,
  };
  const cloud = {
    ...createInitialProgress('adults', '2026-12-19'),
    onboardingConfirmed: true,
    learnerFor: 'child' as const,
    mainLearningGoal: 'skipped' as const,
  };
  const merged = mergeUserProgress(local, cloud);
  assert.equal(merged.learnerFor, 'child');
  assert.equal(merged.mainLearningGoal, 'travel');

  clearRecordedProductEvents();
  const newEvents = [
    'invite_tab_viewed',
    'invite_link_copied',
    'invite_code_entered',
    'cat_card_copied',
    'cat_card_downloaded',
    'crate_unlock_attempted',
    'partner_cta_clicked',
    'goal_question_viewed',
    'goal_question_answered',
    'goal_question_skipped',
    'quicksetup_completed',
    'quicksetup_skipped',
  ] as const;

  for (const name of newEvents) {
    trackProductEvent(name, { ok: true });
  }
  assert.deepEqual(
    getRecordedProductEvents().map((e) => e.name),
    [...newEvents]
  );
  clearRecordedProductEvents();
});

test('QuickSetupFlow uses Meowland naming and provides three short steps, protected parent and student choices, and optional goals', () => {
  const quickSetupSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/QuickSetupFlow.tsx'),
    'utf8'
  );
  assert.equal(quickSetupSrc.includes('Cat Town'), false);
  assert.ok(quickSetupSrc.includes('Meowland'));
  assert.ok(quickSetupSrc.includes('onboarding-who-'));
  assert.ok(quickSetupSrc.includes('onboarding-goal-'));
  assert.ok(quickSetupSrc.includes("trackProductEvent('goal_question_viewed'"));
  assert.ok(quickSetupSrc.includes("trackProductEvent('goal_question_answered'"));
  assert.ok(quickSetupSrc.includes("trackProductEvent('goal_question_skipped'"));
  assert.ok(quickSetupSrc.includes('total:3'));
  assert.ok(quickSetupSrc.includes('onboarding-preview'));
  assert.ok(quickSetupSrc.includes('onboarding-level-unsure'));
});
