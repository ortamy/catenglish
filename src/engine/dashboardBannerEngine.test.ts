import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  AUTH_PROMPT_STATE_KEY,
  BANNER_SESSION_SLOT_KEY,
  clearBannerMemoryFallback,
  dismissBannerUntilNextDay,
  EARN_BANNER_STATE_KEY,
  getLocalDateKey,
  getSafeBrowserStorage,
  isBannerHiddenForToday,
  isKidsRestrictedTrack,
  LEGACY_AUTH_PROMPT_DISMISSED_KEY,
  LEGACY_EARN_BANNER_DISMISSED_KEY,
  PROMO_BANNER_AUTO_HIDE_MS,
  recordAuthPromptDismissed,
  recordEarnBannerDismissed,
  resolveDashboardBannerState,
  type StorageLike,
} from './dashboardBannerEngine.ts';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
    removeItem(key: string) {
      data.delete(key);
    },
  };
}

const HOUR = 60 * 60 * 1000;
const DAY_1_MORNING = new Date(2026, 11, 24, 9, 0, 0).getTime();
const DAY_1_NIGHT = new Date(2026, 11, 24, 23, 55, 0).getTime();
const DAY_2_MORNING = new Date(2026, 11, 25, 8, 5, 0).getTime();
const DAY_3_MORNING = new Date(2026, 11, 26, 9, 0, 0).getTime();

test.beforeEach(() => {
  clearBannerMemoryFallback();
});

test('auto-hide duration is exactly 30 seconds and daily cooldown unlocks on next local calendar day', () => {
  assert.equal(PROMO_BANNER_AUTO_HIDE_MS, 30_000);
  const local = createMemoryStorage();

  assert.equal(isBannerHiddenForToday('shop-invite-plaque', DAY_1_MORNING, local), false);
  dismissBannerUntilNextDay('shop-invite-plaque', DAY_1_MORNING, local);
  assert.equal(isBannerHiddenForToday('shop-invite-plaque', DAY_1_NIGHT, local), true);
  assert.equal(isBannerHiddenForToday('shop-invite-plaque', DAY_2_MORNING, local), false);
  assert.equal(getLocalDateKey(DAY_1_MORNING) !== getLocalDateKey(DAY_2_MORNING), true);
});

test('getSafeBrowserStorage uses in-memory fallback when browser storage is absent or throws', () => {
  const safeStore = getSafeBrowserStorage('localStorage');
  dismissBannerUntilNextDay('shop-free-vs-paid', DAY_1_MORNING, safeStore);
  assert.equal(isBannerHiddenForToday('shop-free-vs-paid', DAY_1_NIGHT, safeStore), true);
  assert.equal(isBannerHiddenForToday('shop-free-vs-paid', DAY_2_MORNING, safeStore), false);

  const brokenStorage: StorageLike = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
    removeItem() {
      throw new Error('blocked');
    },
  };

  dismissBannerUntilNextDay('mystery-drop-test', DAY_1_MORNING, brokenStorage);
  assert.equal(isBannerHiddenForToday('mystery-drop-test', DAY_1_NIGHT, brokenStorage), true);
  assert.equal(isBannerHiddenForToday('mystery-drop-test', DAY_2_MORNING, brokenStorage), false);
});

test('legacy permanent earn-card dismiss flag from removed timer is cleared on load', () => {
  const local = createMemoryStorage({ [LEGACY_EARN_BANNER_DISMISSED_KEY]: '1' });
  const session = createMemoryStorage();

  const resolved = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: false,
    canShowAuthPrompt: false,
    track: 'adults',
    local,
    session,
  });

  assert.equal(local.getItem(LEGACY_EARN_BANNER_DISMISSED_KEY), null);
  assert.equal(resolved.slot, 'earn');
  assert.equal(resolved.showEarnBanner, true);
  assert.equal(resolved.showAuthPrompt, false);
});

test('guests alternate cleanly between Save Progress and Refer & Earn across days without blinking', () => {
  const local = createMemoryStorage();

  // Visit 1 (Day 1 morning): guest sees Save Progress first; repeated reads in same session stay pinned.
  const session1 = createMemoryStorage();
  const v1a = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local,
    session: session1,
  });
  const v1b = resolveDashboardBannerState({
    now: DAY_1_MORNING + 5 * 60 * 1000,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local,
    session: session1,
  });
  assert.equal(v1a.slot, 'save-progress');
  assert.equal(v1b.slot, 'save-progress');

  // Visit 2 (new session same day): rotates to Refer & Earn.
  const session2 = createMemoryStorage();
  const v2 = resolveDashboardBannerState({
    now: DAY_1_MORNING + 2 * HOUR,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local,
    session: session2,
  });
  assert.equal(v2.slot, 'earn');

  // Visit 3 (same day, Earn already shown today): Save Progress shows for guest.
  const session3 = createMemoryStorage();
  const v3 = resolveDashboardBannerState({
    now: DAY_1_NIGHT,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local,
    session: session3,
  });
  assert.equal(v3.slot, 'save-progress');

  // Visit 4 (next calendar day): Earn returns cleanly via lastShownSlot alternation.
  const session4 = createMemoryStorage();
  const v4 = resolveDashboardBannerState({
    now: DAY_3_MORNING,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local,
    session: session4,
  });
  assert.equal(v4.slot, 'earn');
});

test('dismissing Refer & Earn hides it until the next local day and keeps current session calm', () => {
  const local = createMemoryStorage();
  const session1 = createMemoryStorage();

  const initial = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: false,
    canShowAuthPrompt: false,
    track: 'teens',
    local,
    session: session1,
  });
  assert.equal(initial.showEarnBanner, true);

  recordEarnBannerDismissed(local, DAY_1_MORNING + 1000, session1);
  assert.equal(session1.getItem(BANNER_SESSION_SLOT_KEY), 'dismissed');

  // Same day, brand new session stays hidden.
  const session2 = createMemoryStorage();
  const sameDay = resolveDashboardBannerState({
    now: DAY_1_NIGHT,
    isGuest: false,
    canShowAuthPrompt: false,
    track: 'teens',
    local,
    session: session2,
  });
  assert.equal(sameDay.showEarnBanner, false);
  assert.equal(sameDay.slot, 'none');

  // Next day (past 24h boundary and next calendar date): returns.
  const session3 = createMemoryStorage();
  const nextDay = resolveDashboardBannerState({
    now: DAY_3_MORNING,
    isGuest: false,
    canShowAuthPrompt: false,
    track: 'teens',
    local,
    session: session3,
  });
  assert.equal(nextDay.showEarnBanner, true);
  assert.equal(nextDay.slot, 'earn');
});

test('dismissing Save Progress stays calm for current session and migrates legacy flag into next-day cooldown', () => {
  const legacyLocal = createMemoryStorage({ [LEGACY_AUTH_PROMPT_DISMISSED_KEY]: '1' });
  const session1 = createMemoryStorage();

  const migrated = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local: legacyLocal,
    session: session1,
  });
  assert.equal(legacyLocal.getItem(LEGACY_AUTH_PROMPT_DISMISSED_KEY), null);
  assert.ok(legacyLocal.getItem(AUTH_PROMPT_STATE_KEY));
  assert.equal(migrated.slot, 'earn');

  const freshLocal = createMemoryStorage();
  const session2 = createMemoryStorage();
  const first = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local: freshLocal,
    session: session2,
  });
  assert.equal(first.slot, 'save-progress');

  recordAuthPromptDismissed(freshLocal, DAY_1_MORNING, session2);
  const sameSession = resolveDashboardBannerState({
    now: DAY_1_MORNING + 5000,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    local: freshLocal,
    session: session2,
  });
  assert.equal(sameSession.slot, 'none');
});

test('kids track and child onboarding always hide referral banner while allowing Save Progress', () => {
  assert.equal(isKidsRestrictedTrack({ track: 'kids' }), true);
  assert.equal(isKidsRestrictedTrack({ track: 'adults', learnerFor: 'child' }), true);
  assert.equal(isKidsRestrictedTrack({ track: 'teens', learnerFor: 'self' }), false);

  const localKids = createMemoryStorage();
  const kidsSignedIn = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: false,
    canShowAuthPrompt: false,
    track: 'kids',
    local: localKids,
    session: createMemoryStorage(),
  });
  assert.equal(kidsSignedIn.isKidsRestricted, true);
  assert.equal(kidsSignedIn.showEarnBanner, false);
  assert.equal(localKids.getItem(EARN_BANNER_STATE_KEY), null);

  const childGuest = resolveDashboardBannerState({
    now: DAY_1_MORNING,
    isGuest: true,
    canShowAuthPrompt: true,
    track: 'adults',
    learnerFor: 'child',
    local: createMemoryStorage(),
    session: createMemoryStorage(),
  });
  assert.equal(childGuest.showEarnBanner, false);
  assert.equal(childGuest.showAuthPrompt, true);
});

test('Shop bottom promo and info banners are relocated into top PromoBannerStack with close buttons and 30s bars', () => {
  const shopSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CatOutfitShopView.tsx'),
    'utf8'
  );
  const stackAt = shopSrc.indexOf('testId="shop-top-banners"');
  const toolbarAt = shopSrc.indexOf('shop-search-input');
  const inviteAt = shopSrc.indexOf('data-testid="shop-invite-link-plaque"');
  const freeVsPaidAt = shopSrc.indexOf('data-testid="shop-free-vs-paid-card"');

  assert.ok(stackAt > -1 && toolbarAt > stackAt, 'shop-top-banners sits above catalog toolbar');
  assert.ok(inviteAt > stackAt && inviteAt < toolbarAt, 'Invite plaque sits inside top banner stack');
  assert.ok(freeVsPaidAt > stackAt && freeVsPaidAt < toolbarAt, 'Free-vs-Paid card sits inside top banner stack');
  assert.ok(shopSrc.includes('shop-dismiss-invite-plaque-btn'));
  assert.ok(shopSrc.includes('shop-dismiss-free-vs-paid-btn'));
  assert.ok(shopSrc.includes('bannerId="shop-invite-plaque"'));
  assert.ok(shopSrc.includes('bannerId="shop-free-vs-paid"'));
});
