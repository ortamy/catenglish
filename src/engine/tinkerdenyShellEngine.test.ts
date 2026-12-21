import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { CAT_LAB_PRESETS, filterLabPresets } from '../data/catLabCatalog.ts';
import {
  countLabPresetsByCategory,
  isTinkerdenyPropId,
  PROP_TO_LAB_PRESETS,
  resolveNextPresetForProp,
  resolvePrimaryPropForPreset,
} from './tinkerdenyShellEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Tinkerdeny verb catalog covers all categories and search filters cleanly', () => {
  const counts = countLabPresetsByCategory(CAT_LAB_PRESETS);
  assert.equal(counts.all, CAT_LAB_PRESETS.length);
  assert.ok(counts.all >= 30, 'Expected full Tinkerdeny preset catalog');
  assert.equal(
    counts['action-verbs'] +
      counts['space-vectors'] +
      counts.perspective +
      counts['senses-mind'],
    counts.all
  );
  assert.ok(filterLabPresets(CAT_LAB_PRESETS, { query: 'pounce' }).some((p) => p.id === 'pounce-spring'));
  assert.ok(filterLabPresets(CAT_LAB_PRESETS, { query: 'stretch' }).some((p) => p.id === 'stretch-bow'));
  assert.ok(filterLabPresets(CAT_LAB_PRESETS, { query: 'peek out' }).some((p) => p.id === 'peek-out'));
  assert.ok(filterLabPresets(CAT_LAB_PRESETS, { query: 'jump over' }).some((p) => p.id === 'jump-over'));
});

test('interactive 3D prop mappings resolve to real presets and cycle smoothly', () => {
  const presetIds = new Set(CAT_LAB_PRESETS.map((p) => p.id));
  for (const [propId, mappedIds] of Object.entries(PROP_TO_LAB_PRESETS)) {
    assert.ok(isTinkerdenyPropId(propId));
    assert.ok(mappedIds.length > 0, `Prop ${propId} must map to at least one preset`);
    for (const id of mappedIds) {
      assert.ok(presetIds.has(id), `Prop ${propId} references missing preset ${id}`);
    }
  }

  // Cycling box moves cleanly through peek-out -> jump-into -> jump-out-of -> in-box -> peek-out
  const first = resolveNextPresetForProp('box', 'in-box', CAT_LAB_PRESETS);
  assert.equal(first?.id, 'peek-out');
  const second = resolveNextPresetForProp('box', 'peek-out', CAT_LAB_PRESETS);
  assert.equal(second?.id, 'jump-into');
  const fenceHit = resolveNextPresetForProp('fence', 'peek-out', CAT_LAB_PRESETS);
  assert.equal(fenceHit?.id, 'jump-over');
  assert.equal(resolveNextPresetForProp('nonexistent-prop', 'peek-out', CAT_LAB_PRESETS), null);
  assert.equal(resolvePrimaryPropForPreset('jump-over'), 'fence');
  assert.equal(resolvePrimaryPropForPreset('peek-out'), 'box');
});

test('TinkerdenyFullscreenShell preserves continuous single-stage WebGL, Verb Dock, Slow-Mo/Replay, mode switcher, Split toggle, and zero heavy imports', () => {
  const shellSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TinkerdenyFullscreenShell.tsx'),
    'utf8'
  );
  // Zero heavy dataset imports
  assert.equal(
    /from\s+['"](?:\.\.?\/)+data\/(?:curriculum|curriculumRoadmap|vocabDeck)['"]/.test(shellSrc),
    false,
    'TinkerdenyFullscreenShell must not statically import heavy curriculum/vocab datasets'
  );
  // Essential controls and testids
  for (const marker of [
    'data-testid="tinkerdeny-fullscreen-shell"',
    'data-testid="active-mode-exit-btn"',
    'data-testid="lab-mode-explorer"',
    'data-testid="lab-mode-arcade"',
    'data-testid="lab-mode-puzzles"',
    'data-testid="tinkerdeny-split-toggle"',
    'data-testid="tinkerdeny-verb-dock"',
    'data-testid="tinkerdeny-verb-dock-toggle"',
    'data-testid="lab-search-input"',
    'data-testid={`lab-category-${opt.id}`}',
    'data-testid={`lab-preset-${preset.id}`}',
    'data-testid="lab-slowmo-toggle"',
    'data-testid="lab-slowmo-speed-switch"',
    'data-testid="lab-replay-btn"',
    'data-testid="tinkerdeny-vector-formula"',
    'QUIET_BOTTOM_SHEET_PRESET',
    'QUIET_PANEL_PRESET',
    'onPropTap',
  ]) {
    assert.ok(shellSrc.includes(marker), `Missing required contract marker: ${marker}`);
  }
  // Single persistent CatStage mount inside TinkerdenyFullscreenShell
  assert.equal((shellSrc.match(/<CatStage\b/g) ?? []).length, 1);
  // Default immersion layout
  assert.ok(shellSrc.includes("useState<TinkerdenyLayoutMode>('immersion')"));
});

test('CatStage pauses on document.hidden and App wires TinkerdenyFullscreenShell with fullscreenchange Exit', () => {
  const catStageSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/CatStage.tsx'),
    'utf8'
  );
  assert.ok(catStageSrc.includes('visibilitychange'));
  assert.ok(catStageSrc.includes('document.hidden'));
  assert.ok(catStageSrc.includes('onPropTap'));

  const appSrc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes('TinkerdenyFullscreenShell'));
  assert.ok(appSrc.includes('subscribeFullscreenChange'));
  assert.ok(appSrc.includes('onExitFullscreen={exitGameHostFullscreen}'));

  const detailSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ModeDetailView.tsx'),
    'utf8'
  );
  assert.equal((detailSrc.match(/mode\.formatLabel/g) ?? []).length, 1);
});
