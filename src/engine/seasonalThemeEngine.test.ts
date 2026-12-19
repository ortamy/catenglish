import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  detectSeasonFromDate,
  isSeasonalPreference,
  resolveActiveSeason,
  SEASON_IDS,
  SEASON_SPECS,
} from './seasonalThemeEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Seasonal engine detects all four seasons accurately from dates', () => {
  assert.equal(detectSeasonFromDate(new Date('2026-12-19T12:00:00Z')), 'winter');
  assert.equal(detectSeasonFromDate(new Date('2026-01-15T12:00:00Z')), 'winter');
  assert.equal(detectSeasonFromDate(new Date('2026-02-28T12:00:00Z')), 'winter');
  assert.equal(detectSeasonFromDate(new Date('2026-03-10T12:00:00Z')), 'spring');
  assert.equal(detectSeasonFromDate(new Date('2026-05-20T12:00:00Z')), 'spring');
  assert.equal(detectSeasonFromDate(new Date('2026-06-01T12:00:00Z')), 'summer');
  assert.equal(detectSeasonFromDate(new Date('2026-08-31T12:00:00Z')), 'summer');
  assert.equal(detectSeasonFromDate(new Date('2026-09-15T12:00:00Z')), 'autumn');
  assert.equal(detectSeasonFromDate(new Date('2026-11-30T12:00:00Z')), 'autumn');
});

test('Seasonal preference resolves auto, explicit seasons, and off cleanly', () => {
  const dec = new Date('2026-12-19T12:00:00Z');
  assert.equal(resolveActiveSeason('auto', dec), 'winter');
  assert.equal(resolveActiveSeason('spring', dec), 'spring');
  assert.equal(resolveActiveSeason('summer', dec), 'summer');
  assert.equal(resolveActiveSeason('autumn', dec), 'autumn');
  assert.equal(resolveActiveSeason('off', dec), null);

  assert.equal(isSeasonalPreference('auto'), true);
  assert.equal(isSeasonalPreference('winter'), true);
  assert.equal(isSeasonalPreference('off'), true);
  assert.equal(isSeasonalPreference('monsoon'), false);

  for (const id of SEASON_IDS) {
    const spec = SEASON_SPECS[id];
    assert.ok(spec.particleCount >= 10 && spec.particleCount <= 28, `${id} particle budget stays lightweight`);
    assert.ok(spec.particleColors.length >= 2);
    assert.ok(spec.pageBgClass.startsWith('bg-[#'));
  }
});

test('Seasonal overlay honors reducedMotion and keeps pointer-events-none wiring', () => {
  const overlaySrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SeasonalOverlay.tsx'),
    'utf8'
  );
  const settingsSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SettingsModal.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/App.tsx'),
    'utf8'
  );

  assert.ok(overlaySrc.includes('pointer-events-none'));
  assert.ok(overlaySrc.includes('aria-hidden="true"'));
  assert.ok(overlaySrc.includes('if (reducedMotion)'));
  assert.ok(overlaySrc.includes("document.visibilityState === 'hidden'"));
  assert.ok(settingsSrc.includes('settings-season-selector'));
  assert.ok(appSrc.includes('<SeasonalOverlay'));
});
