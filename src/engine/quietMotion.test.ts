import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  QUIET_BACKDROP_PRESET,
  QUIET_BOTTOM_SHEET_PRESET,
  QUIET_CANVAS_SAFE_CARD_PRESET,
  QUIET_DIALOG_PRESET,
  QUIET_DURATION,
  QUIET_EASE,
  QUIET_LIST_TRANSITION,
  QUIET_MENU_PRESET,
  QUIET_MICRO_TRANSITION,
  QUIET_PANEL_PRESET,
  QUIET_PANEL_TRANSITION,
  QUIET_TAB_INDICATOR_TRANSITION,
  QUIET_VIEW_PRESET,
  QUIET_VIEW_TRANSITION,
  resolveMotionAttribute,
  resolveMotionConfigMode,
} from './quietMotion.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

function assertNoSpringOrBounce(obj: unknown, label: string): void {
  const serialized = JSON.stringify(obj);
  assert.ok(!serialized.includes('"spring"'), `${label} must not use spring physics`);
  assert.ok(!serialized.includes('"bounce"'), `${label} must not use bounce`);
}

test('QUIET_EASE is a monotonic non-overshooting cubic bezier and timings match spec', () => {
  assert.deepEqual([...QUIET_EASE], [0.22, 1, 0.36, 1]);
  // y1/y2 must stay within [0, 1] to guarantee zero overshoot
  assert.ok(QUIET_EASE[1] >= 0 && QUIET_EASE[1] <= 1);
  assert.ok(QUIET_EASE[3] >= 0 && QUIET_EASE[3] <= 1);

  assert.equal(QUIET_DURATION.micro, 0.12);
  assert.equal(QUIET_DURATION.list, 0.16);
  assert.equal(QUIET_DURATION.panel, 0.18);
  assert.equal(QUIET_DURATION.view, 0.2);
});

test('all quietMotion transitions and presets are tween-only without spring/bounce', () => {
  const items: Array<[string, { type?: string; duration?: number; ease?: readonly number[] }]> = [
    ['QUIET_MICRO_TRANSITION', QUIET_MICRO_TRANSITION],
    ['QUIET_LIST_TRANSITION', QUIET_LIST_TRANSITION],
    ['QUIET_PANEL_TRANSITION', QUIET_PANEL_TRANSITION],
    ['QUIET_VIEW_TRANSITION', QUIET_VIEW_TRANSITION],
    ['QUIET_TAB_INDICATOR_TRANSITION', QUIET_TAB_INDICATOR_TRANSITION],
    ['QUIET_BACKDROP_PRESET.transition', QUIET_BACKDROP_PRESET.transition],
    ['QUIET_DIALOG_PRESET.transition', QUIET_DIALOG_PRESET.transition],
    ['QUIET_BOTTOM_SHEET_PRESET.transition', QUIET_BOTTOM_SHEET_PRESET.transition],
    ['QUIET_MENU_PRESET.transition', QUIET_MENU_PRESET.transition],
    ['QUIET_VIEW_PRESET.transition', QUIET_VIEW_PRESET.transition],
    ['QUIET_PANEL_PRESET.transition', QUIET_PANEL_PRESET.transition],
    ['QUIET_CANVAS_SAFE_CARD_PRESET.transition', QUIET_CANVAS_SAFE_CARD_PRESET.transition],
  ];

  for (const [name, transition] of items) {
    assert.equal(transition.type, 'tween', `${name} must use tween`);
    assert.ok(
      typeof transition.duration === 'number' && transition.duration > 0 && transition.duration <= 0.2,
      `${name} duration must be calm and <= 0.2s`
    );
    assert.deepEqual([...(transition.ease ?? [])], [...QUIET_EASE]);
    assertNoSpringOrBounce(transition, name);
  }

  assert.equal('scale' in QUIET_CANVAS_SAFE_CARD_PRESET.initial, false);
  assert.equal('y' in QUIET_CANVAS_SAFE_CARD_PRESET.initial, false);
  assert.equal(QUIET_VIEW_PRESET.initial.y, 6);
  assert.equal(QUIET_VIEW_PRESET.animate.y, 0);
});

test('resolveMotionConfigMode and resolveMotionAttribute honor reducedMotion and staticSceneMode', () => {
  assert.equal(resolveMotionConfigMode(false, false), 'user');
  assert.equal(resolveMotionConfigMode(true, false), 'always');
  assert.equal(resolveMotionConfigMode(false, true), 'always');
  assert.equal(resolveMotionConfigMode(true, true), 'always');

  assert.equal(resolveMotionAttribute(false, false), 'quiet');
  assert.equal(resolveMotionAttribute(true, false), 'reduced');
  assert.equal(resolveMotionAttribute(false, true), 'reduced');
  assert.equal(resolveMotionAttribute(true, true), 'reduced');
});

test('App wraps root in MotionConfig with data-motion and preserves forbidden zones', () => {
  const appSource = readProjectFile('src/App.tsx');
  assert.ok(appSource.includes('<MotionConfig'), 'App must wrap root in MotionConfig');
  assert.ok(appSource.includes('<LazyMotion features={domAnimation}>'), 'App must wrap root in LazyMotion with domAnimation bundle');
  assert.ok(appSource.includes("from 'motion/react'"), 'App keeps motion/react import for LazyMotion');
  assert.ok(appSource.includes('resolveMotionConfigMode'), 'App must map reducedMotion/staticSceneMode');
  assert.ok(appSource.includes('data-motion={'), 'App must expose data-motion attribute');

  const dictSource = readProjectFile('src/components/DictionaryView.tsx');
  assert.ok(
    dictSource.includes("import { AnimatePresence, m } from 'motion/react';"),
    'Preserve DictionaryView motion/react import contract (AnimatePresence + m under LazyMotion)'
  );

  const badgesSource = readProjectFile('src/components/BadgesGallery.tsx');
  assert.ok(!badgesSource.includes('layout="position"'), 'BadgesGallery must not put layout="position" on canvas tiles');
  assert.ok(badgesSource.includes('layoutId="badges-active-filter-pill"'), 'BadgesGallery should use layoutId for active filter indicator');
  assert.ok(badgesSource.includes('key={item.badge.id}'), 'BadgesGallery must keep stable badge keys to avoid canvas remounts');
  assert.ok(badgesSource.includes('badge-spotlight'), 'Preserve badge-spotlight testid');

  const settingsSource = readProjectFile('src/components/SettingsModal.tsx');
  assert.ok(settingsSource.includes('layoutId="settings-active-tab-pill"'), 'SettingsModal should use layoutId for active tab indicator');

  const quickSessionSource = readProjectFile('src/components/QuickSessionModal.tsx');
  assert.ok(!quickSessionSource.includes('QUIET_DIALOG_PRESET'), 'QuickSessionModal wraps CatStage and must not apply scale transform');

  const topNavSource = readProjectFile('src/components/TopNav.tsx');
  assert.ok(topNavSource.includes('role="dialog"'), 'TopNav drawer must preserve role="dialog"');

  const modalFiles = [
    'src/components/SettingsModal.tsx',
    'src/components/AccountSyncModal.tsx',
    'src/components/LegalDocsModal.tsx',
    'src/components/QuickSessionModal.tsx',
    'src/components/ArchipelagoVoyageModal.tsx',
    'src/components/TronCheckoutModal.tsx',
  ];
  for (const file of modalFiles) {
    const src = readProjectFile(file);
    assert.ok(src.includes('AnimatePresence'), `${file} must use AnimatePresence`);
    assert.ok(src.includes('role="dialog"'), `${file} must preserve role="dialog"`);
  }

  const viewFiles = [
    'src/components/ModeDetailView.tsx',
    'src/components/DashboardView.tsx',
    'src/components/LearnView.tsx',
    'src/components/GamesHubView.tsx',
  ];
  for (const file of viewFiles) {
    const src = readProjectFile(file);
    assert.ok(src.includes('QUIET_VIEW_PRESET'), `${file} must use QUIET_VIEW_PRESET`);
  }
});
