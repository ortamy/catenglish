import test from 'node:test';
import assert from 'node:assert/strict';
import { CURRICULUM_LESSON_SUMMARIES } from '../data/curriculumIndex.ts';
import { BOUTIQUE_OUTFIT_SET_ITEM_IDS, RARITY_META } from './catOutfitShopEngine.ts';
import {
  CEFR_LEGENDARY_OUTFIT_MAP,
  CHEST_DROP_TABLES,
  CURRICULUM_BLOCK_CHEST_REWARDS,
  evaluateMilestonesAndGrantRewards,
  getCefrCompletionStats,
  getChestEligibleItems,
  isOutfitUnlockedByMilestone,
  rollChestReward,
} from './chestDropEngine.ts';
import { reconcileSyncedProgressWithServer } from './economySecurity.ts';
import {
  awardActivityProgress,
  createInitialProgress,
  openPendingMilestoneChestInProgress,
  openWorldChestInProgress,
} from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import type { LessonRecord } from '../types/learning.ts';

function makeLessonRecord(lessonId: string): LessonRecord {
  return {
    lessonId,
    completedCount: 1,
    bestAccuracy: 100,
    firstAttemptAccuracy: 100,
    xpAwarded: true,
    lastCompletedAt: '2026-06-01T12:00:00.000Z',
    tracksCompleted: ['adults'],
    needsReview: false,
  };
}

test('chest drop pools exclude CEFR milestone exclusives and honor weighted rarity tiers', () => {
  const eligible = getChestEligibleItems();
  assert.ok(eligible.length > 0);
  for (const item of eligible) {
    assert.notEqual(item.source, 'milestone');
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(item.id), false, `Boutique item ${item.id} leaked into chest pool`);
  }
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
    assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(legendaryId), true, `Expected ${legendaryId} excluded from chest pool`);
    assert.equal(eligible.some((item) => item.id === legendaryId), false, `${legendaryId} must not appear in chest eligible pool`);
  }

  // Exhaustive sweep over every rarity bucket and RNG value: no chest ever yields a boutique set piece.
  for (const kind of ['common', 'rare', 'mythic', 'legendary'] as const) {
    for (let i = 0; i < 100; i++) {
      const roll = rollChestReward([], kind, () => i / 100);
      assert.equal(BOUTIQUE_OUTFIT_SET_ITEM_IDS.has(roll.item.id), false, `Chest ${kind} dropped boutique item ${roll.item.id}`);
    }
  }

  for (const kind of ['common', 'rare', 'mythic', 'legendary'] as const) {
    const spec = CHEST_DROP_TABLES[kind];
    const rollLow = rollChestReward([], kind, () => 0.01);
    const rollHigh = rollChestReward([], kind, () => 0.99);
    assert.ok(rollLow.baseCoins >= spec.coinRange[0] && rollLow.baseCoins <= spec.coinRange[1]);
    assert.ok(rollHigh.baseCoins >= spec.coinRange[0] && rollHigh.baseCoins <= spec.coinRange[1]);
    assert.notEqual(rollLow.item.source, 'milestone');
    assert.notEqual(rollHigh.item.source, 'milestone');
  }
});

test('duplicate chest drop converts automatically to bonus coins without duplicating ownedOutfitIds', () => {
  const firstRoll = rollChestReward([], 'rare', () => 0.5);
  assert.equal(firstRoll.duplicateConverted, false);
  assert.equal(firstRoll.duplicateBonusCoins, 0);

  const dupRoll = rollChestReward([firstRoll.item.id], 'rare', () => 0.5);
  assert.equal(dupRoll.item.id, firstRoll.item.id);
  assert.equal(dupRoll.duplicateConverted, true);
  assert.equal(dupRoll.duplicateBonusCoins, RARITY_META[firstRoll.item.rarity].duplicateCoins);
  assert.equal(dupRoll.totalCoinsAwarded, dupRoll.baseCoins + dupRoll.duplicateBonusCoins);

  const initial = createInitialProgress();
  const baseCoins = initial.coins ?? 60;
  const withPreOwned = {
    ...initial,
    ownedOutfitIds: [firstRoll.item.id],
  };
  const opened = openWorldChestInProgress(withPreOwned, {
    chestId: 'chest-plaza-east',
    chestKind: 'rare',
    rng: () => 0.5,
    todayIso: '2026-06-01',
  });
  assert.equal(opened.opened, true);
  assert.equal(opened.roll?.duplicateConverted, true);
  assert.ok((opened.nextProgress.coins ?? 0) >= baseCoins + dupRoll.totalCoinsAwarded);
  assert.equal(
    opened.nextProgress.ownedOutfitIds?.filter((id) => id === firstRoll.item.id).length,
    1
  );

  // Re-opening the same world chest is strictly idempotent
  const secondTry = openWorldChestInProgress(opened.nextProgress, {
    chestId: 'chest-plaza-east',
    chestKind: 'rare',
    rng: () => 0.5,
    todayIso: '2026-06-01',
  });
  assert.equal(secondTry.opened, false);
  assert.equal(secondTry.alreadyOpened, true);
  assert.equal(secondTry.awardedCoins, 0);
});

test('completing all A1, A2, and B1 lessons unlocks exclusive Legendaries without early unlocks', () => {
  const base = createInitialProgress();
  const stats0 = getCefrCompletionStats(base);
  assert.equal(stats0.A1.isComplete, false);
  assert.equal(
    isOutfitUnlockedByMilestone(base, {
      id: CEFR_LEGENDARY_OUTFIT_MAP.A1,
      name: 'A1 Aurora Crown',
      slot: 'head',
      rarity: 'legendary',
      source: 'milestone',
      unlockCondition: { kind: 'cefr-level', level: 'A1' },
      price: 0,
      description: '',
      ruDescription: '',
      accentHex: '#fff',
      keepsPinkBowVisible: true,
    }),
    false
  );

  const a1Ids = CURRICULUM_LESSON_SUMMARIES.filter((l) => l.estimatedLevel === 'A1').map((l) => l.id);
  const partialA1: Record<string, LessonRecord> = {};
  for (const id of a1Ids.slice(0, a1Ids.length - 1)) {
    partialA1[id] = makeLessonRecord(id);
  }
  const partialEval = evaluateMilestonesAndGrantRewards(
    { ...base, lessonRecords: partialA1 },
    '2026-06-01'
  );
  assert.equal(partialEval.newlyUnlockedOutfitIds.includes('a1-aurora-crown'), false);

  const allA1: Record<string, LessonRecord> = {
    ...partialA1,
    [a1Ids[a1Ids.length - 1]]: makeLessonRecord(a1Ids[a1Ids.length - 1]),
  };
  const completeA1 = evaluateMilestonesAndGrantRewards(
    { ...base, lessonRecords: allA1 },
    '2026-06-01'
  );
  assert.ok(completeA1.newlyUnlockedOutfitIds.includes('a1-aurora-crown'));
  assert.ok(completeA1.nextProgress.ownedOutfitIds?.includes('a1-aurora-crown'));

  const a2B1Records: Record<string, LessonRecord> = { ...allA1 };
  for (const l of CURRICULUM_LESSON_SUMMARIES) {
    if (l.estimatedLevel === 'A2' || l.estimatedLevel === 'B1') {
      a2B1Records[l.id] = makeLessonRecord(l.id);
    }
  }
  const completeAll = evaluateMilestonesAndGrantRewards(
    { ...completeA1.nextProgress, lessonRecords: a2B1Records },
    '2026-06-01'
  );
  assert.ok(completeAll.newlyUnlockedOutfitIds.includes('a2-celestial-cape'));
  assert.ok(completeAll.newlyUnlockedOutfitIds.includes('b1-sovereign-coat'));
});

test('thematic block completion and streak milestones grant idempotent chests that cannot resurrect on sync', () => {
  const perceptionIds = CURRICULUM_LESSON_SUMMARIES.filter(
    (l) => l.category === CURRICULUM_BLOCK_CHEST_REWARDS[4].category
  ).map((l) => l.id);
  const records: Record<string, LessonRecord> = {};
  for (const id of perceptionIds) {
    records[id] = makeLessonRecord(id);
  }

  let state = awardActivityProgress(
    {
      ...createInitialProgress(),
      lessonRecords: records,
      streakDays: 7,
      lastActiveDateIso: '2026-06-01',
    },
    { xpReward: 20, coinReward: 10, todayIso: '2026-06-01' }
  ).nextProgress;

  const pending = state.meowlandProgress?.pendingMilestoneChests ?? [];
  const sourceKeys = new Set(pending.map((c) => c.sourceKey));
  assert.ok(sourceKeys.has('chest-block:perception'));
  assert.ok(sourceKeys.has('chest-streak:3'));
  assert.ok(sourceKeys.has('chest-streak:7'));
  assert.equal(sourceKeys.has('chest-streak:14'), false);

  const streak7Chest = pending.find((c) => c.sourceKey === 'chest-streak:7')!;
  assert.equal(streak7Chest.kind, 'mythic');

  const openRes = openPendingMilestoneChestInProgress(
    state,
    streak7Chest.id,
    () => 0.4,
    '2026-06-01'
  );
  assert.equal(openRes.opened, true);
  assert.ok(
    openRes.nextProgress.meowlandProgress?.openedChestIds?.includes('chest-streak:7')
  );
  assert.equal(
    openRes.nextProgress.meowlandProgress?.pendingMilestoneChests?.some(
      (c) => c.sourceKey === 'chest-streak:7'
    ),
    false
  );

  // Merge with stale state still holding the pending chest should not resurrect it
  const merged = mergeUserProgress(state, openRes.nextProgress);
  assert.equal(
    merged.meowlandProgress?.pendingMilestoneChests?.some(
      (c) => c.sourceKey === 'chest-streak:7'
    ),
    false
  );
  assert.ok(merged.meowlandProgress?.openedChestIds?.includes('chest-streak:7'));

  // Server reconciliation preserves openedChestIds & pendingMilestoneChests cleanly
  const reconciled = reconcileSyncedProgressWithServer({
    clientProgress: merged,
    serverProgress: state,
    serverReferralCode: state.socialGrowth?.myReferralCode ?? 'TEST',
    serverReferredByCode: null,
    serverReferralCount: 0,
    serverReferralCoinsEarned: 0,
    unseenReferralCoins: 0,
  });
  assert.equal(
    reconciled.meowlandProgress?.pendingMilestoneChests?.some(
      (c) => c.sourceKey === 'chest-streak:7'
    ),
    false
  );
});
