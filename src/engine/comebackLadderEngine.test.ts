import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canClaimDailyComeback,
  getComebackRewardsForStreak,
} from './comebackLadderEngine.ts';

test('Comeback ladder calculates rewards and prevents duplicate same-day claims', () => {
  const rewards = getComebackRewardsForStreak(3);
  assert.equal(rewards.length, 5);
  assert.equal(rewards[0].claimed, true);
  assert.equal(rewards[2].claimed, true);
  assert.equal(rewards[4].claimed, false);

  const today = '2026-12-23T10:00:00.000Z';
  const earlierToday = '2026-12-23T02:00:00.000Z';
  const yesterday = '2026-12-22T10:00:00.000Z';

  assert.equal(canClaimDailyComeback(undefined, today), true);
  assert.equal(canClaimDailyComeback(earlierToday, today), false);
  assert.equal(canClaimDailyComeback(yesterday, today), true);
});
