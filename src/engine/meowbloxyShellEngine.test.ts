import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getGameHubMode } from './doorHubEngine.ts';
import {
  formatMeowbloxyProgressBadge,
  MEOWBLOXY_DEFAULT_SCENE,
  stepHuntStreak,
  toggleMeowbloxyLayoutMode,
} from './meowbloxyShellEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Meowbloxy (alphabet) bypasses DoorHub3D and launches directly into the playroom scene', () => {
  assert.equal(getGameHubMode('alphabet'), 'direct');
  assert.equal(MEOWBLOXY_DEFAULT_SCENE.sceneId, 'word-blocks');
});

test('stepHuntStreak increments on correct picks and resets to zero on misses', () => {
  assert.equal(stepHuntStreak(0, true), 1);
  assert.equal(stepHuntStreak(2, true), 3);
  assert.equal(stepHuntStreak(3, false), 0);
  assert.equal(stepHuntStreak(-2, true), 1);
});

test('toggleMeowbloxyLayoutMode and progress badge formatting work deterministically', () => {
  assert.equal(toggleMeowbloxyLayoutMode('immersion'), 'split');
  assert.equal(toggleMeowbloxyLayoutMode('split'), 'immersion');
  assert.equal(formatMeowbloxyProgressBadge(5, 26, 3, 16), '5/26 · 3/16');
  assert.equal(formatMeowbloxyProgressBadge(-1, 26, 0, 16), '0/26 · 0/16');
});

test('MeowbloxyFullscreenShell keeps a single persistent CatStage, all 3 mechanics, A-Z drawer, streak, Split, and zero heavy imports', () => {
  const shellSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowbloxyFullscreenShell.tsx'),
    'utf8'
  );

  // Single persistent CatStage across explore / spell / hunt & immersion / split
  const catStageMounts = shellSource.match(/<CatStage\b/g) ?? [];
  assert.equal(catStageMounts.length, 1, 'Shell must mount exactly one persistent CatStage');

  // Core navigation & mode tabs
  assert.ok(shellSource.includes('data-testid="meowbloxy-fullscreen-shell"'));
  assert.ok(shellSource.includes('data-testid="alphabet-tab-explore"'));
  assert.ok(shellSource.includes('data-testid="alphabet-tab-spell"'));
  assert.ok(shellSource.includes('data-testid="alphabet-tab-hunt"'));
  assert.ok(shellSource.includes('data-testid="meowbloxy-split-toggle"'));
  assert.ok(shellSource.includes('data-testid="active-mode-exit-btn"'));

  // Three interactive mechanics + A-Z drawer + Sound Hunt streak
  assert.ok(shellSource.includes('data-testid="alphabet-hear-sound"'));
  assert.ok(shellSource.includes('data-testid="alphabet-toggle-action-scene"'));
  assert.ok(shellSource.includes('data-testid="meowbloxy-letters-drawer-toggle"'));
  assert.ok(shellSource.includes('data-testid="meowbloxy-letters-drawer"'));
  assert.ok(shellSource.includes('data-testid="alphabet-spell-auto"'));
  assert.ok(shellSource.includes('data-testid="alphabet-delivery-carry"'));
  assert.ok(shellSource.includes('data-testid="alphabet-delivery-push"'));
  assert.ok(shellSource.includes('data-testid="meowbloxy-hunt-streak"'));
  assert.ok(shellSource.includes('data-testid="alphabet-hunt-clue"'));

  // Quiet motion preset, no backdrop-blur over WebGL, no static heavy datasets
  assert.ok(shellSource.includes('QUIET_BOTTOM_SHEET_PRESET'));
  assert.equal(shellSource.includes('backdrop-blur'), false);
  assert.equal(shellSource.includes("from '../data/curriculum'"), false);
  assert.equal(shellSource.includes("from '../data/curriculumRoadmap'"), false);
  assert.equal(shellSource.includes("from '../data/vocabDeck'"), false);
  assert.equal(shellSource.includes("from 'three'"), false);
});

test('ModeDetailView uses an in-button quiet loader with double-click guard and no fullscreen dimmer', () => {
  const modeDetailSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ModeDetailView.tsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');

  assert.ok(modeDetailSource.includes('data-testid="mode-detail-play-loader"'));
  assert.ok(modeDetailSource.includes('QUIET_MICRO_TRANSITION'));
  assert.ok(modeDetailSource.includes('AnimatePresence'));
  assert.ok(modeDetailSource.includes('disabled={isLaunching}'));
  assert.ok(modeDetailSource.includes('mountedRef'));
  assert.ok(modeDetailSource.includes('data-testid="mode-detail-launch-error"'));
  assert.equal(modeDetailSource.includes('fixed inset-0'), false);

  // App preloads MeowbloxyFullscreenShell before switching into play mode
  assert.ok(appSource.includes("await import('./components/MeowbloxyFullscreenShell')"));
  assert.ok(appSource.includes('<MeowbloxyFullscreenShell'));
});
