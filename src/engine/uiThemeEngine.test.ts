import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  isUiTheme,
  loadUiTheme,
  UI_THEME_META_COLORS,
  UI_THEME_STORAGE_KEY,
} from './uiThemeEngine.ts';
import { EN_TRANSLATIONS } from '../i18n/locales/en.ts';
import { RU_TRANSLATIONS } from '../i18n/locales/ru.ts';
import { ES_TRANSLATIONS } from '../i18n/locales/es.ts';

const WORKSPACE_ROOT = process.cwd();

test('uiThemeEngine validates theme ids and defaults safely to light', () => {
  assert.equal(isUiTheme('light'), true);
  assert.equal(isUiTheme('dark'), true);
  assert.equal(isUiTheme('auto'), false);
  assert.equal(isUiTheme('midnight'), false);
  assert.equal(isUiTheme(null), false);
  assert.equal(loadUiTheme(), 'light');
  assert.equal(UI_THEME_META_COLORS.light, '#f8faf9');
  assert.equal(UI_THEME_META_COLORS.dark, '#0b0d10');
});

test('index.html includes synchronous zero-flash bootstrap synced to UI_THEME_STORAGE_KEY', () => {
  const html = fs.readFileSync(path.join(WORKSPACE_ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('<meta name="theme-color" content="#f8faf9" />'));
  assert.ok(html.includes(UI_THEME_STORAGE_KEY));
  assert.ok(html.includes("classList.add('dark')"));
  assert.ok(html.includes('colorScheme'));
  assert.ok(html.includes('dataset.theme'));
});

test('src/index.css configures Tailwind v4 dark variant, CSS variables, color-scheme, and reduced motion without !important inversion hacks', () => {
  const css = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/index.css'), 'utf8');
  assert.ok(css.includes('@custom-variant dark (&:where(.dark, .dark *));'));
  assert.ok(css.includes('color-scheme: light;'));
  assert.ok(css.includes('color-scheme: dark;'));
  assert.ok(css.includes('--surface-canvas: #f8faf9;'));
  assert.ok(css.includes('--surface-canvas: #0f1419;'));
  assert.ok(css.includes('--border-hairline:'));
  assert.ok(css.includes('data-theme-switching="true"'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'));

  // Never invert single-theme Tailwind utilities globally with !important
  assert.equal(/\.dark\s+\.bg-white\s*\{[^}]*!important/.test(css), false);
  assert.equal(/\.dark\s+\.text-slate-900\s*\{[^}]*!important/.test(css), false);
});

test('SettingsModal, App.tsx, and locales wire the 1-word Light/Dark switcher cleanly', () => {
  const settingsSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SettingsModal.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  const catStageSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/CatStage.tsx'),
    'utf8'
  );

  assert.ok(settingsSrc.includes('data-testid="settings-theme-switcher"'));
  assert.ok(settingsSrc.includes('settings-theme-${id}'));
  assert.ok(settingsSrc.includes('onSelectUiTheme'));

  assert.ok(appSrc.includes('loadUiTheme'));
  assert.ok(appSrc.includes('saveUiTheme'));
  assert.ok(appSrc.includes('applyUiThemeToDocument'));
  assert.ok(appSrc.includes('data-ui-theme={uiTheme}'));

  // 3D stage frame and overlay controls adapt to dark CSS variables
  assert.ok(catStageSrc.includes('dark:bg-[var(--stage-backdrop)]'));
  assert.ok(catStageSrc.includes('dark:bg-[var(--stage-control-bg)]'));

  // Rule 12: 1-word localized theme labels
  for (const dict of [EN_TRANSLATIONS, RU_TRANSLATIONS, ES_TRANSLATIONS]) {
    assert.ok((dict['settings.themeTitle'] ?? '').length > 0);
    assert.equal((dict['settings.theme.light'] ?? '').trim().split(/\s+/).length, 1);
    assert.equal((dict['settings.theme.dark'] ?? '').trim().split(/\s+/).length, 1);
  }
});
