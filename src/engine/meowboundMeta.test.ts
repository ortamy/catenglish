import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createDefaultMeowboundMeta,
  sanitizeMeowboundMeta,
} from './meowboundPersistence.ts';
import {
  getClaimableSeasonTiers,
  MEOWBOUND_SEASON_MILESTONES,
  resolveCurrentSeasonWindow,
  SEASON_CYCLE_DAYS,
} from './meowboundSeasonEngine.ts';
import { MEOWBOUND_META_SHOP } from './meowboundEngine.ts';

test('meowboundPersistence sanitizes malformed fields safely and caps extra garden slots', () => {
  const clean = sanitizeMeowboundMeta({
    purrstoneBalance: -10,
    starShardsBalance: 'invalid',
    extraGardenSlots: 99,
    bonusDailyNudgeDateIso: 'bad-date',
    ownedCosmeticIds: ['board-mint-moss', 'board-mint-moss', 123],
  });
  assert.equal(clean.purrstoneBalance, 0);
  assert.equal(clean.starShardsBalance, 0);
  assert.equal(clean.extraGardenSlots, 8);
  assert.equal(clean.bonusDailyNudgeDateIso, null);
  assert.deepEqual(clean.ownedCosmeticIds, ['board-mint-moss']);

  const base = createDefaultMeowboundMeta();
  assert.equal(base.garden.plots.length, 4);
});

test('14-day cosmetic season cycle and meta shop stay strictly non-pay-to-win', () => {
  const win = resolveCurrentSeasonWindow(Date.UTC(2026, 0, 15));
  assert.equal(win.seasonNumber, 2);
  assert.equal(win.dayInSeason, 1);
  assert.equal(win.daysRemaining, SEASON_CYCLE_DAYS);

  const claimable = getClaimableSeasonTiers(65, [1]);
  assert.deepEqual(claimable, [2]);
  assert.ok(MEOWBOUND_SEASON_MILESTONES.length === 5);

  // Meta shop never sells spins, grammar, lessons, or power
  for (const item of MEOWBOUND_META_SHOP) {
    assert.ok(item.currency === 'purrstone' || item.currency === 'star-shards');
    assert.ok(
      item.kind === 'cosmetic' ||
        item.kind === 'garden-slot' ||
        item.kind === 'daily-nudge'
    );
  }
});
