import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  canStartFooterBorderRun,
  canTriggerFooterChase,
  clearFooterAwayUntilMs,
  computeFooterAwayUntilMs,
  evaluateFooterBorderRun,
  evaluateFooterChase,
  FOOTER_AWAY_UNTIL_STORAGE_KEY,
  FOOTER_CHASE_AWAY_DURATION_MS,
  FOOTER_SEASONAL_OUTFITS,
  getFooterSeasonalOutfit,
  getRemainingFooterAwayMs,
  readFooterAwayUntilMs,
  resolveFooterEasterEggSeason,
  writeFooterAwayUntilMs,
} from './footerMascotSeasonalEngine.ts';
import { SEASON_IDS, saveSeasonalPreference } from './seasonalThemeEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Footer easter-egg season is driven strictly by calendar date from day 1 and ignores user settings', () => {
  assert.equal(resolveFooterEasterEggSeason(new Date('2026-01-10T12:00:00Z')), 'winter');
  assert.equal(resolveFooterEasterEggSeason(new Date('2026-04-15T12:00:00Z')), 'spring');
  assert.equal(resolveFooterEasterEggSeason(new Date('2026-07-20T12:00:00Z')), 'summer');
  assert.equal(resolveFooterEasterEggSeason(new Date('2026-10-05T12:00:00Z')), 'autumn');

  // Even when saveSeasonalPreference is called or no window exists, function ignores user prefs
  saveSeasonalPreference('off');
  assert.equal(resolveFooterEasterEggSeason(new Date('2026-10-05T12:00:00Z')), 'autumn');

  const componentSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/FooterCatPerched3D.tsx'),
    'utf8'
  );
  assert.ok(componentSrc.includes('resolveFooterEasterEggSeason'));
  assert.equal(componentSrc.includes('loadSeasonalPreference'), false);
  assert.equal(componentSrc.includes('resolveActiveSeason'), false);
});

test('Both cat and mouse have dedicated outfits for all 4 seasons, with autumn umbrella + scarf', () => {
  for (const season of SEASON_IDS) {
    const outfit = getFooterSeasonalOutfit(season);
    assert.equal(outfit.season, season);
    assert.ok(outfit.catAccessories.length >= 2, `${season} cat needs accessories`);
    assert.ok(outfit.mouseAccessories.length >= 2, `${season} mouse needs accessories`);
    assert.ok(outfit.catLabel.length > 0);
    assert.ok(outfit.mouseLabel.length > 0);
  }

  const autumn = FOOTER_SEASONAL_OUTFITS.autumn;
  assert.equal(autumn.hasUmbrella, true);
  assert.ok(autumn.catAccessories.includes('autumn-scarf'));
  assert.ok(autumn.catAccessories.includes('autumn-umbrella'));

  const outfits3dSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/footerSeasonalOutfits.ts'),
    'utf8'
  );
  assert.ok(outfits3dSrc.includes('umbrellaPivot'));
  assert.ok(outfits3dSrc.includes('mouseWinter'));
  assert.ok(outfits3dSrc.includes('mouseSpring'));
  assert.ok(outfits3dSrc.includes('mouseSummer'));
  assert.ok(outfits3dSrc.includes('mouseAutumn'));
});

test('Double-click guard, border-run eligibility, and 5-minute away persistence behave cleanly', () => {
  assert.equal(canTriggerFooterChase('idle'), true);
  assert.equal(canTriggerFooterChase('border-run'), true);
  assert.equal(canTriggerFooterChase('chasing'), false);
  assert.equal(canTriggerFooterChase('away'), false);
  assert.equal(canTriggerFooterChase('returning'), false);

  assert.equal(canStartFooterBorderRun('idle', false, false), true);
  assert.equal(canStartFooterBorderRun('idle', true, false), false);
  assert.equal(canStartFooterBorderRun('idle', false, true), false);
  assert.equal(canStartFooterBorderRun('away', false, false), false);

  assert.equal(FOOTER_CHASE_AWAY_DURATION_MS, 5 * 60 * 1000);
  const t0 = 1_700_000_000_000;
  const awayUntil = computeFooterAwayUntilMs(t0);
  assert.equal(awayUntil, t0 + 300_000);
  assert.equal(getRemainingFooterAwayMs(awayUntil, t0 + 120_000), 180_000);
  assert.equal(getRemainingFooterAwayMs(awayUntil, t0 + 305_000), 0);

  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
  };

  writeFooterAwayUntilMs(awayUntil, mockStorage);
  assert.equal(mem.get(FOOTER_AWAY_UNTIL_STORAGE_KEY), String(awayUntil));
  assert.equal(readFooterAwayUntilMs(mockStorage, t0 + 60_000), awayUntil);
  // Expired timestamp cleans itself up and returns null
  assert.equal(readFooterAwayUntilMs(mockStorage, t0 + 301_000), null);
  assert.equal(mem.has(FOOTER_AWAY_UNTIL_STORAGE_KEY), false);

  writeFooterAwayUntilMs(awayUntil, mockStorage);
  clearFooterAwayUntilMs(mockStorage);
  assert.equal(mem.has(FOOTER_AWAY_UNTIL_STORAGE_KEY), false);
});

test('Border runs and chase curves separate mouse lead, viewport exit, and reduced-motion calm fade', () => {
  const startBorder = evaluateFooterBorderRun(0, 72);
  const midBorder = evaluateFooterBorderRun(0.5, 72);
  const endBorder = evaluateFooterBorderRun(1, 72);
  assert.equal(startBorder.offsetPx, 0);
  assert.equal(midBorder.offsetPx, 72);
  assert.equal(endBorder.offsetPx, 0);

  const earlyChase = evaluateFooterChase(0.18, 900, false);
  assert.ok(earlyChase.mouseLeadPx > 25, 'mouse bolts ahead first');
  assert.ok(earlyChase.trackOffsetPx < 10, 'cat begins chase right after mouse startle');

  const endChase = evaluateFooterChase(1, 900, false);
  assert.equal(endChase.trackOffsetPx, 900);
  assert.equal(endChase.opacity, 0);

  const reducedChase = evaluateFooterChase(0.5, 900, true);
  assert.equal(reducedChase.trackOffsetPx, 0);
  assert.equal(reducedChase.mouseLeadPx, 0);
  assert.equal(reducedChase.catRunning, false);
});

test('Footer hit target stays >=44px without blocking scroll or footer navigation links', () => {
  const footerSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SiteFooter.tsx'),
    'utf8'
  );
  const perchedSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/FooterCatPerched3D.tsx'),
    'utf8'
  );

  assert.ok(footerSrc.includes('overflow-x-clip'));
  assert.ok(footerSrc.includes('pointer-events-none'));
  assert.ok(perchedSrc.includes('min-w-[44px] min-h-[44px]'));
  assert.ok(perchedSrc.includes('touch-manipulation'));
  assert.ok(perchedSrc.includes('data-testid="footer-cat-mouse-trigger"'));
  assert.ok(perchedSrc.includes('chaseLockRef'));
});
