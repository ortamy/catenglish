import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows.ts';
import {
  CINEMA_LEVEL_OPTIONS,
  filterCinemaShows,
  getEpisodeComprehensionCheck,
} from './catCinemaEngine.ts';
import {
  DAILY_SPOTLIGHT_COINS,
  DAILY_SPOTLIGHT_XP,
  KIDS_SPOTLIGHT_ROTATION,
  STANDARD_SPOTLIGHT_ROTATION,
  resolveDailySpotlightModeId,
} from './dailySpotlightEngine.ts';
import { resolveAuthoritativeRewardSpec } from './economySecurity.ts';
import { GAME_MODES, getDailyGameSpotlight } from './gamesCatalog.ts';
import { getHallForShowId, getPaletteForShow } from './meowscreenyHallEngine.ts';
import {
  awardDailyGameSpotlightInProgress,
  createInitialProgress,
} from './progressEngine.ts';
import { getLessonBridgeMetaForCinemaShow } from './worldBridgeEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Stage 3: Daily Game Spotlight rotates deterministically and grants idempotent bonus once per day', () => {
  const dates = [
    '2026-12-20',
    '2026-12-21',
    '2026-12-22',
    '2026-12-23',
    '2026-12-24',
    '2026-12-25',
    '2026-12-26',
  ];
  const seenStandard = new Set(dates.map((d) => resolveDailySpotlightModeId(d, 'adults')));
  assert.ok(seenStandard.size >= 4);
  for (const modeId of seenStandard) {
    assert.ok(STANDARD_SPOTLIGHT_ROTATION.includes(modeId));
  }

  for (const d of dates) {
    const kidMode = resolveDailySpotlightModeId(d, 'kids');
    assert.ok(KIDS_SPOTLIGHT_ROTATION.includes(kidMode));
  }

  const today = '2026-12-25';
  const base = createInitialProgress('adults', today);
  const spotlight = getDailyGameSpotlight(today, base);
  assert.equal(spotlight.claimed, false);
  assert.equal(spotlight.xpReward, DAILY_SPOTLIGHT_XP);
  assert.equal(spotlight.coinReward, DAILY_SPOTLIGHT_COINS);

  // Non-matching game mode does not claim today's spotlight bonus
  const wrongMode = STANDARD_SPOTLIGHT_ROTATION.find((m) => m !== spotlight.mode.id)!;
  const ignored = awardDailyGameSpotlightInProgress(base, {
    modeId: wrongMode,
    todayIso: today,
  });
  assert.equal(ignored.awarded, false);
  assert.equal(ignored.awardedCoins, 0);

  // Matching spotlight game grants XP + coins and records daily claimId
  const granted = awardDailyGameSpotlightInProgress(base, {
    modeId: spotlight.mode.id,
    todayIso: today,
  });
  assert.equal(granted.awarded, true);
  assert.equal(granted.awardedXp, DAILY_SPOTLIGHT_XP);
  assert.ok(granted.awardedCoins >= DAILY_SPOTLIGHT_COINS);
  assert.ok(granted.nextProgress.claimedRewardIds?.includes(`daily-game:${today}`));
  assert.equal(getDailyGameSpotlight(today, granted.nextProgress).claimed, true);

  // Re-claiming same day is strictly idempotent
  const duplicate = awardDailyGameSpotlightInProgress(granted.nextProgress, {
    modeId: spotlight.mode.id,
    todayIso: today,
  });
  assert.equal(duplicate.awarded, false);
  assert.equal(duplicate.awardedCoins, 0);

  // Authoritative server reward spec validates daily-game-spotlight claimId
  const authSpec = resolveAuthoritativeRewardSpec(
    'daily-game-spotlight',
    `daily-game:${today}`,
    today
  );
  assert.equal(authSpec.ok, true);
  if (authSpec.ok) {
    assert.equal(authSpec.spec.coins, DAILY_SPOTLIGHT_COINS);
    assert.equal(authSpec.spec.xp, DAILY_SPOTLIGHT_XP);
  }
});

test('Stage 3: Meowscreeny expands to 7 series with C1 Lighthouse Symposium, hall mapping, and episode check', () => {
  assert.equal(CAT_CINEMA_SHOWS.length, 7);
  assert.ok(CINEMA_LEVEL_OPTIONS.some((opt) => opt.id === 'C1'));

  const c1Shows = filterCinemaShows(CAT_CINEMA_SHOWS, { level: 'C1' });
  assert.equal(c1Shows.length, 1);
  const symposium = c1Shows[0];
  assert.equal(symposium.id, 'the-lighthouse-symposium');
  assert.equal(symposium.episodes.length, 3);

  assert.equal(getHallForShowId('the-lighthouse-symposium').id, 'hall-stage');
  assert.equal(getPaletteForShow('the-lighthouse-symposium').accentHex, '#38BDF8');
  assert.equal(
    getLessonBridgeMetaForCinemaShow('the-lighthouse-symposium')?.id,
    'c1-register-hedging'
  );

  const cinemaSpec = GAME_MODES.find((m) => m.id === 'cinema');
  assert.equal(cinemaSpec?.levelRange, 'Kids–C1');

  for (const ep of symposium.episodes) {
    const check = getEpisodeComprehensionCheck(symposium, ep);
    assert.ok(check.prompt.length > 10);
    assert.ok(check.options.includes(check.correctAnswer));
    assert.ok(check.explanation.length > 10);
  }

  // Existing shows fall back cleanly to featured-word episode check
  const mfm = CAT_CINEMA_SHOWS[0];
  const fallbackCheck = getEpisodeComprehensionCheck(mfm, mfm.episodes[0]);
  assert.ok(fallbackCheck.options.includes(fallbackCheck.correctAnswer));
  assert.equal(fallbackCheck.options.length, 3);
});

test('Stage 3: Meowsleuth, Meowbloxy, Meowscreeny, and App wire Stumble Deck and Daily Spotlight hooks', () => {
  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  const sleuthShell = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SleuthpawyFullscreenShell.tsx'),
    'utf8'
  );
  const detectiveView = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/WordDetectiveView.tsx'),
    'utf8'
  );
  const bloxyShell = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowbloxyFullscreenShell.tsx'),
    'utf8'
  );
  const screenyShell = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowscreenyFullscreenShell.tsx'),
    'utf8'
  );

  assert.ok(appSource.includes('maybeAwardDailyGameSpotlight'));
  assert.ok(sleuthShell.includes('onRecordMistake?.('));
  assert.ok(detectiveView.includes('onRecordMistake?.('));
  assert.ok(bloxyShell.includes('onRecordMistake?.('));
  assert.ok(screenyShell.includes('onRecordMistake?.('));
  assert.ok(screenyShell.includes('getEpisodeComprehensionCheck'));
});
