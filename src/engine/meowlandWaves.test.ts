import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  ARCHIPELAGO_SAILOR_MILESTONES,
  completeIslandChallengeInProgress,
  getArchipelagoIslandChallenges,
  getArchipelagoIslandPhysicsLayout,
  getArchipelagoTrialShrineSpec,
  getRecommendedIslandForProgress,
} from './meowlandArchipelagoEngine.ts';
import {
  getLocationPhysicsLayout,
  MEOWLAND_MAINLAND_TRIAL_SHRINES,
} from './catTownWorld.ts';
import {
  evaluateCityQuestProgress,
  GRAND_WORLD_QUESTS,
} from './grandWorldQuests.ts';
import {
  claimDailyMeowlandPatrolInProgress,
  completeSanctuaryTrialRunInProgress,
  DAILY_PATROL_COINS,
  DAILY_PATROL_XP,
  getDailyPatrolStatus,
  MEOWLAND_SANCTUARY_TRIALS,
} from './meowlandTrialsEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { reconcileSyncedProgressWithServer } from './economySecurity.ts';

const CYRILLIC_RE = /[а-яё]/i;

test('all 6 Sanctuary Trials are strictly English, 3 stages each, and anchored with colliders', () => {
  assert.equal(MEOWLAND_SANCTUARY_TRIALS.length, 6);
  const grandLayout = getLocationPhysicsLayout('grand-world');

  for (const trial of MEOWLAND_SANCTUARY_TRIALS) {
    assert.equal(trial.stages.length, 3);
    assert.equal(CYRILLIC_RE.test(trial.title), false);
    assert.equal(CYRILLIC_RE.test(trial.subtitle), false);

    for (const stage of trial.stages) {
      assert.equal(CYRILLIC_RE.test(stage.prompt), false);
      assert.equal(CYRILLIC_RE.test(stage.audioPhrase), false);
      assert.equal(CYRILLIC_RE.test(stage.coachingNote), false);
      assert.equal(stage.options.length, 3);
      assert.ok(stage.options.includes(stage.correctAnswer));
      stage.options.forEach((opt) => assert.equal(CYRILLIC_RE.test(opt), false));
    }

    if (trial.islandId === 'lighthouse-port') {
      const col = grandLayout.cylinders.find((c) => c.id === `shrine-${trial.id}`);
      assert.ok(col, `Missing mainland shrine collider for ${trial.id}`);
      assert.ok(Math.abs(col.x - trial.pos.x) < 0.01);
      assert.ok(Math.abs(col.z - trial.pos.z) < 0.01);
    } else {
      const islandLayout = getArchipelagoIslandPhysicsLayout(trial.islandId);
      const col = islandLayout.cylinders.find((c) => c.id === `shrine-${trial.id}`);
      assert.ok(col, `Missing island shrine collider for ${trial.id}`);
      const spec = getArchipelagoTrialShrineSpec(trial.islandId);
      assert.ok(spec);
      assert.ok(Math.abs(col.x - trial.pos.x) < 0.01);
      assert.ok(Math.abs(col.z - trial.pos.z) < 0.01);
    }
  }
  assert.equal(MEOWLAND_MAINLAND_TRIAL_SHRINES.length, 3);
});

test('Sanctuary Trial completion awards rewards, queues Stumble Deck misses, and grants 3-star chest idempotently', () => {
  const base = createInitialProgress();
  const trial = MEOWLAND_SANCTUARY_TRIALS[0];

  // 2/3 clear with 1 miss
  const firstRun = completeSanctuaryTrialRunInProgress(base, {
    trialId: trial.id,
    correctCount: 2,
    missedStageIds: [trial.stages[1].id],
    todayIso: '2026-12-25',
  });
  assert.equal(firstRun.cleared, true);
  assert.equal(firstRun.newlyCleared, true);
  assert.equal(firstRun.stars, 2);
  assert.equal(firstRun.chestGranted, null);
  assert.equal(firstRun.dailyPatrolAwarded, true);
  assert.ok(firstRun.nextProgress.meowlandProgress?.completedTrialIds?.includes(trial.id));
  assert.equal(firstRun.nextProgress.meowlandProgress?.trialBestStars?.[trial.id], 2);
  assert.ok(
    (firstRun.nextProgress.reviewQueue ?? []).some(
      (s) => s.id === `trial-${trial.id}-${trial.stages[1].id}`
    )
  );

  // 3/3 mastery grants pending milestone chest once (and daily patrol NOT double-awarded)
  const masteryRun = completeSanctuaryTrialRunInProgress(firstRun.nextProgress, {
    trialId: trial.id,
    correctCount: 3,
    missedStageIds: [],
    todayIso: '2026-12-25',
  });
  assert.equal(masteryRun.cleared, true);
  assert.equal(masteryRun.newlyCleared, false);
  assert.equal(masteryRun.stars, 3);
  assert.equal(masteryRun.dailyPatrolAwarded, false);
  assert.ok(masteryRun.chestGranted);
  assert.equal(masteryRun.nextProgress.meowlandProgress?.trialBestStars?.[trial.id], 3);

  // Repeat 3/3 does NOT grant a second chest
  const repeatRun = completeSanctuaryTrialRunInProgress(masteryRun.nextProgress, {
    trialId: trial.id,
    correctCount: 3,
    missedStageIds: [],
    todayIso: '2026-12-26',
  });
  assert.equal(repeatRun.chestGranted, null);
  assert.equal(repeatRun.dailyPatrolAwarded, true);
});

test('Daily Meowland Patrol is idempotent per day', () => {
  const base = createInitialProgress();
  const status0 = getDailyPatrolStatus(base, '2026-12-25');
  assert.equal(status0.completedToday, false);

  const first = claimDailyMeowlandPatrolInProgress(base, { todayIso: '2026-12-25' });
  assert.equal(first.awarded, true);
  assert.equal(first.awardedXp, DAILY_PATROL_XP);
  assert.equal(first.awardedCoins, DAILY_PATROL_COINS);

  const second = claimDailyMeowlandPatrolInProgress(first.nextProgress, {
    todayIso: '2026-12-25',
  });
  assert.equal(second.awarded, false);
  assert.equal(second.awardedXp, 0);
  assert.equal(second.awardedCoins, 0);

  const nextDay = claimDailyMeowlandPatrolInProgress(first.nextProgress, {
    todayIso: '2026-12-26',
  });
  assert.equal(nextDay.awarded, true);
  assert.equal(nextDay.patrolCount, 2);
});

test('Archipelago 6-star and 8-star milestones and master voyager bonus unlock idempotently', () => {
  const required = ARCHIPELAGO_SAILOR_MILESTONES.map((m) => [m.requiredBeacons, m.outfitId]);
  assert.ok(required.some(([n, id]) => n === 6 && id === 'pilot-goggles'));
  assert.ok(required.some(([n, id]) => n === 8 && id === 'emblem-cape'));

  let state = createInitialProgress();
  for (const isleId of ARCHIPELAGO_OFFSHORE_IDS) {
    const chs = getArchipelagoIslandChallenges(isleId);
    for (const ch of chs) {
      state = completeIslandChallengeInProgress(state, {
        challengeId: ch.id,
        selectedOption: ch.correctAnswer,
      }).nextProgress;
    }
  }
  assert.equal(state.meowlandProgress?.archipelago?.litBeaconIslandIds.length, 8);
  assert.ok(state.ownedOutfitIds?.includes('pilot-goggles'));
  assert.ok(state.ownedOutfitIds?.includes('emblem-cape'));
  assert.ok(state.claimedRewardIds?.includes('archipelago-master-voyager'));

  // Recommendation still resolves cleanly to a valid offshore island
  const rec = getRecommendedIslandForProgress(createInitialProgress());
  assert.ok(ARCHIPELAGO_OFFSHORE_IDS.includes(rec));
});

test('new A2-C2 quests trigger on cat care, lit beacons, and Sanctuary Trials', () => {
  const questIds = new Set(GRAND_WORLD_QUESTS.map((q) => q.id));
  assert.ok(questIds.has('quest-care-kindness-bridge'));
  assert.ok(questIds.has('quest-voyager-atoll'));
  assert.ok(questIds.has('quest-b2-nuance-discourse'));
  assert.ok(questIds.has('quest-c1-rhetoric-frost'));
  assert.ok(questIds.has('quest-c2-aurora-summit'));

  const res = evaluateCityQuestProgress(
    { visitedDistrictIds: [], completedQuestIds: [], completedStepIds: [] },
    {
      catCareTriggered: true,
      completedTrialId: 'trial-aurora-vault',
      litBeaconIslandId: 'aurora-citadel',
      completedCheckId: 'qc-c2-precision',
    }
  );
  assert.ok(res.newlyCompletedSteps.some((s) => s.id.includes('care') || s.id.includes('aurora')));
  assert.ok(res.newlyCompletedQuests.some((q) => q.id === 'quest-c2-aurora-summit'));
});

test('mergeUserProgress and reconcileSyncedProgressWithServer preserve trials, patrol, and 8 islands', () => {
  const local = createInitialProgress();
  local.meowlandProgress = {
    ...local.meowlandProgress!,
    completedTrialIds: ['trial-sunbeam-market'],
    trialBestStars: { 'trial-sunbeam-market': 3 },
    dailyPatrolDateIso: '2026-12-25',
    dailyPatrolCount: 2,
    archipelago: {
      currentIslandId: 'frost-hearth',
      visitedIslandIds: ['lighthouse-port', 'oasis-dunes', 'frost-hearth'],
      completedChallengeIds: [],
      litBeaconIslandIds: ['oasis-dunes'],
      totalVoyages: 2,
    },
  };

  const remote = createInitialProgress();
  remote.meowlandProgress = {
    ...remote.meowlandProgress!,
    completedTrialIds: ['trial-reef-shrine'],
    trialBestStars: { 'trial-sunbeam-market': 2, 'trial-reef-shrine': 2 },
    dailyPatrolDateIso: '2026-12-24',
    dailyPatrolCount: 1,
    archipelago: {
      currentIslandId: 'coral-lagoon',
      visitedIslandIds: ['lighthouse-port', 'coral-lagoon', 'citrus-harbor'],
      completedChallengeIds: [],
      litBeaconIslandIds: ['coral-lagoon'],
      totalVoyages: 2,
    },
  };

  const merged = mergeUserProgress(local, remote);
  assert.deepEqual(
    [...(merged.meowlandProgress?.completedTrialIds ?? [])].sort(),
    ['trial-reef-shrine', 'trial-sunbeam-market']
  );
  assert.equal(merged.meowlandProgress?.trialBestStars?.['trial-sunbeam-market'], 3);
  assert.equal(merged.meowlandProgress?.dailyPatrolDateIso, '2026-12-25');
  assert.equal(merged.meowlandProgress?.dailyPatrolCount, 2);
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('oasis-dunes'));
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('citrus-harbor'));
  assert.ok(merged.meowlandProgress?.archipelago?.visitedIslandIds.includes('frost-hearth'));

  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: local,
    serverProgress: remote,
    serverReferralCode: 'TESTCODE',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.deepEqual(
    [...(reconciled.meowlandProgress?.completedTrialIds ?? [])].sort(),
    ['trial-reef-shrine', 'trial-sunbeam-market']
  );
  assert.equal(reconciled.meowlandProgress?.trialBestStars?.['trial-sunbeam-market'], 3);
});
