import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALL_TOWN_HOTSPOT_IDS,
  countSolvedTownHotspots,
} from './catTownWorld.ts';
import { unlockCryptoItemInProgress } from './cryptoStoreEngine.ts';
import { getOrderedGameModes, getRecommendedModeIds } from './gamesCatalog.ts';
import {
  awardActivityProgress,
  createInitialProgress,
  DAILY_GOAL_COIN_BONUS,
  recordTownChallengeInProgress,
  updateMeowlandProgressInProgress,
} from './progressEngine.ts';
import { createIpRateLimiter } from './rateLimiter.ts';
import { loadProgress, saveProgress } from './storage.ts';

const WORKSPACE_ROOT = process.cwd();

test('awardActivityProgress resets todayXp at midnight rollover, updates streak, and grants daily goal bonus coins once per day', () => {
  const initial = createInitialProgress('teens', '2026-12-10');
  const step1 = awardActivityProgress(initial, {
    xpReward: 40,
    coinReward: 10,
    category: 'fluency',
    todayIso: '2026-12-10',
  });
  assert.equal(step1.nextProgress.xp, 40);
  assert.equal(step1.nextProgress.todayXp, 40);
  assert.equal(step1.nextProgress.coins, 70);
  assert.equal(step1.nextProgress.streakDays, 1);
  assert.equal(step1.dailyGoalCoinsAwarded, 0);

  // Reaching 60 XP daily goal on same day awards DAILY_GOAL_COIN_BONUS once
  const step2 = awardActivityProgress(step1.nextProgress, {
    xpReward: 25,
    coinReward: 5,
    category: 'fluency',
    todayIso: '2026-12-10',
  });
  assert.equal(step2.nextProgress.todayXp, 65);
  assert.equal(step2.dailyGoalCoinsAwarded, DAILY_GOAL_COIN_BONUS);
  assert.equal(step2.nextProgress.coins, 70 + 5 + DAILY_GOAL_COIN_BONUS);

  // Subsequent XP same day does not re-award daily goal bonus
  const step3 = awardActivityProgress(step2.nextProgress, {
    xpReward: 20,
    coinReward: 5,
    category: 'fluency',
    todayIso: '2026-12-10',
  });
  assert.equal(step3.dailyGoalCoinsAwarded, 0);
  assert.equal(step3.nextProgress.todayXp, 85);

  // Next day resets todayXp before adding and increments streak to 2
  const nextDay = awardActivityProgress(step3.nextProgress, {
    xpReward: 15,
    coinReward: 5,
    category: 'fluency',
    todayIso: '2026-12-11',
  });
  assert.equal(nextDay.nextProgress.todayXp, 15);
  assert.equal(nextDay.nextProgress.streakDays, 2);
  assert.equal(nextDay.nextProgress.xp, 100);
});

test('chained progress mutations preserve cumulative XP, coins, townActivityCount, and unique hotspot count', () => {
  const hotspotId = Array.from(ALL_TOWN_HOTSPOT_IDS)[0];
  let progress = createInitialProgress('adults', '2026-12-10');

  // Repeatable minigame round
  const r1 = recordTownChallengeInProgress(progress, 'gw-gather-round-1', 12, 15, '2026-12-10');
  progress = r1.nextProgress;
  // City quest completion
  const r2 = recordTownChallengeInProgress(progress, 'gw-quest-harbor', 20, 25, '2026-12-10');
  progress = r2.nextProgress;
  // Voice challenge completion
  const r3 = recordTownChallengeInProgress(progress, 'vc-fountain-1', 10, 15, '2026-12-10');
  progress = r3.nextProgress;
  // Unique hotspot completion
  const r4 = recordTownChallengeInProgress(progress, hotspotId, 15, 20, '2026-12-10');
  progress = r4.nextProgress;

  assert.equal(progress.townActivityCount, 4);
  assert.equal(countSolvedTownHotspots(progress.townCompletedChallengeIds), 1);
  assert.deepEqual(progress.townCompletedChallengeIds, [hotspotId]);
  assert.deepEqual(progress.meowlandProgress?.completedCityQuestIds, ['gw-quest-harbor']);
  assert.deepEqual(progress.meowlandProgress?.completedVoiceChallengeIds, ['vc-fountain-1']);
  // 15 + 25 + 20 + 15 = 75 XP -> crosses 60 XP daily goal
  assert.equal(progress.xp, 75);
  assert.equal(progress.coins, 60 + 12 + 20 + 10 + 15 + DAILY_GOAL_COIN_BONUS);
});

test('updateMeowlandProgressInProgress and storage loadProgress sanitize/migrate legacy quest and scavenger data', () => {
  const initial = createInitialProgress('teens', '2026-12-10');
  const updated = updateMeowlandProgressInProgress(initial, (prev) => ({
    ...prev,
    claimedNpcChoiceKeys: ['baker-whiskers:polite'],
    completedFavorHotspots: ['favor-cafe'],
    scavenger: {
      ...prev.scavenger,
      foundTrinketIds: ['trinket-plaza-coin'],
    },
  }));

  assert.deepEqual(updated.meowlandProgress?.claimedNpcChoiceKeys, ['baker-whiskers:polite']);
  assert.deepEqual(updated.meowlandProgress?.completedFavorHotspots, ['favor-cafe']);
  assert.deepEqual(updated.meowlandProgress?.scavenger.foundTrinketIds, ['trinket-plaza-coin']);

  // Mock browser window.localStorage to verify migration & gw-/vc- stripping
  const store = new Map<string, string>();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    },
  };

  try {
    const hotspotId = Array.from(ALL_TOWN_HOTSPOT_IDS)[0];
    store.set(
      'catenglish_gw_quests_v1',
      JSON.stringify({
        visitedDistrictIds: ['harbor-market'],
        completedStepIds: ['step-1'],
        completedQuestIds: ['quest-harbor'],
      })
    );
    store.set(
      'catenglish_meowland_scavenger_v1',
      JSON.stringify({
        foundTrinketIds: ['trinket-plaza-coin', 'trinket-harbor-bell'],
        activeHintTrinketId: 'trinket-park-acorn',
        completedAllBonusClaimed: false,
      })
    );
    saveProgress({
      ...initial,
      meowlandProgress: undefined,
      townCompletedChallengeIds: [hotspotId, 'gw-quest-legacy', 'vc-voice-legacy', hotspotId],
    });

    const loaded = loadProgress();
    assert.deepEqual(loaded.townCompletedChallengeIds, [hotspotId]);
    assert.equal(countSolvedTownHotspots(loaded.townCompletedChallengeIds), 1);
    assert.ok(loaded.meowlandProgress?.completedCityQuestIds.includes('gw-quest-legacy'));
    assert.ok(loaded.meowlandProgress?.completedVoiceChallengeIds.includes('vc-voice-legacy'));
    assert.ok(loaded.meowlandProgress?.cityQuests.visitedDistrictIds.includes('fountain-plaza'));
    assert.ok(loaded.meowlandProgress?.cityQuests.visitedDistrictIds.includes('harbor-market'));
    assert.deepEqual(loaded.meowlandProgress?.scavenger.foundTrinketIds, [
      'trinket-plaza-coin',
      'trinket-harbor-bell',
    ]);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window: unknown }).window = prevWindow;
    }
  }
});

test('crypto unlock helper and App/TronCheckoutModal enforce verified-only fail-closed unlocks', () => {
  const initial = createInitialProgress('adults', '2026-12-10');
  const unlocked = unlockCryptoItemInProgress(initial, 'neon-rooftop-night', true);
  assert.equal(unlocked.newlyUnlocked, true);
  assert.ok(unlocked.nextProgress.ownedCryptoItemIds?.includes('neon-rooftop-night'));
  assert.equal(unlocked.nextProgress.equippedCryptoLoadout?.locationId, 'neon-rooftop-night');

  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appSource.includes('if (meta?.simulated || !meta?.verified)'));

  const modalSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TronCheckoutModal.tsx'),
    'utf8'
  );
  assert.ok(modalSource.includes('/api/crypto/verify-tron'));
  assert.ok(modalSource.includes('Preview Only (Demo)'));
});

test('createIpRateLimiter enforces sliding window limits, Retry-After, window recovery, and reset', () => {
  const limiter = createIpRateLimiter({
    windowMs: 60_000,
    maxRequests: 2,
    maxBuckets: 64,
  });

  const t0 = 1_700_000_000_000;
  const r1 = limiter.consume('198.51.100.4', t0);
  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);

  const r2 = limiter.consume('198.51.100.4', t0 + 10_000);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);

  const r3 = limiter.consume('198.51.100.4', t0 + 20_000);
  assert.equal(r3.allowed, false);
  assert.equal(r3.retryAfterSeconds, 40);

  // Separate IP remains unaffected
  const otherIp = limiter.consume('198.51.100.9', t0 + 20_000);
  assert.equal(otherIp.allowed, true);

  // After window expires, IP is allowed again
  const recovered = limiter.consume('198.51.100.4', t0 + 61_000);
  assert.equal(recovered.allowed, true);

  limiter.reset();
  const afterReset = limiter.consume('198.51.100.4', t0 + 61_000);
  assert.equal(afterReset.allowed, true);
  assert.equal(afterReset.remaining, 1);
});

test('getOrderedGameModes and getRecommendedModeIds tailor storefront ordering by track and CEFR level', () => {
  const kidsModes = getOrderedGameModes({ track: 'kids', preferredCefrLevel: 'A1' });
  assert.equal(kidsModes[0].id, 'alphabet');
  assert.ok(getRecommendedModeIds({ track: 'kids', preferredCefrLevel: 'A1' }).has('alphabet'));

  const b1Modes = getOrderedGameModes({ track: 'adults', preferredCefrLevel: 'B1+' });
  assert.equal(b1Modes[0].id, 'talk');
  assert.ok(getRecommendedModeIds({ track: 'adults', preferredCefrLevel: 'B1+' }).has('detective'));

  const a2Modes = getOrderedGameModes({ track: 'teens', preferredCefrLevel: 'A2' });
  assert.equal(a2Modes[0].id, 'town');
  assert.ok(getRecommendedModeIds({ track: 'teens', preferredCefrLevel: 'A2' }).has('cinema'));
});

test('TopNav exposes 5-tab mobile bottom nav (Dashboard, Lessons, Deck, Profile, Games) and QuickSetupFlow owns onboarding controls outside DashboardView', () => {
  const topNavSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'),
    'utf8'
  );
  assert.ok(topNavSource.includes('grid-cols-5 h-14'));
  assert.ok(topNavSource.includes("{ id: 'dashboard', label: 'Dashboard', labelKey: 'nav.dashboard'"));
  assert.ok(topNavSource.includes("{ id: 'deck', label: 'Vocab Deck', mobileLabel: 'Deck'"));
  assert.ok(topNavSource.includes("{ id: 'progress', label: 'Profile'"));
  assert.ok(
    topNavSource.includes(
      "{ id: 'games', label: 'Games', labelKey: 'nav.games', icon: Gamepad2 }"
    )
  );

  const dashboardSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
    'utf8'
  );
  assert.equal(dashboardSource.includes('dashboard-onboarding-card'), false);
  assert.ok(dashboardSource.includes('dashboard-reopen-onboarding'));
  assert.ok(fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/components/ProfileView.tsx'), 'utf8').includes('dashboard-accordion-diary'));
  assert.ok(dashboardSource.includes('dashboard-start-guide'));
  assert.ok(dashboardSource.includes('dashboard-invite-teaser'));
  assert.equal(dashboardSource.includes('dashboard-accordion-rewards'), false);

  const quickSetupSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/QuickSetupFlow.tsx'),
    'utf8'
  );
  assert.ok(quickSetupSource.includes('dashboard-onboarding-card'));
  assert.ok(quickSetupSource.includes('onboarding-confirm-btn'));
  assert.ok(quickSetupSource.includes('onboarding-dismiss-btn'));
});
