import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
}

test('GamesHubView wraps header in unified card and prevents segmented filter wrapping', () => {
  const gamesSrc = readProjectFile('src/components/GamesHubView.tsx');
  const enLocale = readProjectFile('src/i18n/locales/en.ts');
  const ruLocale = readProjectFile('src/i18n/locales/ru.ts');

  assert.ok(
    enLocale.includes("'games.title': 'Games'"),
    'Games title in English must be strictly Games without trailing 3D Worlds'
  );
  assert.ok(
    ruLocale.includes("'games.title': 'Игры'"),
    'Games title in Russian must be strictly Игры'
  );

  assert.ok(
    gamesSrc.includes('data-testid="games-header-card"'),
    'GamesHubView must wrap title and description in a dedicated header card'
  );
  assert.ok(
    gamesSrc.includes('bg-white dark:bg-[var(--surface-card)] rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] px-4 sm:px-5 py-4'),
    'GamesHubView header card matches the benchmark standard styling'
  );
  assert.ok(
    gamesSrc.includes('overflow-x-auto no-scrollbar max-w-full shrink-0'),
    'GamesHubView segmented filters must be in a single horizontal scrollable row without duplicate wrapping'
  );
  assert.ok(
    gamesSrc.includes('data-testid={`games-filter-${cat.id}`}'),
    'Preserve games-filter-${cat.id} filter buttons'
  );
});

test('DashboardView removes cluttered meta-line above Study Dashboard heading', () => {
  const dashSrc = readProjectFile('src/components/DashboardView.tsx');

  assert.ok(
    !dashSrc.includes("t('dashboard.overviewLabel')"),
    'DashboardView must remove dashboard.overviewLabel meta-string'
  );
  assert.ok(
    !dashSrc.includes('data-testid="dashboard-season-badge"'),
    'DashboardView must remove clutter season badge from the header'
  );
  assert.ok(
    !dashSrc.includes("t('dashboard.savedLocally')"),
    'DashboardView must remove savedLocally clutter from the header'
  );
  assert.ok(
    dashSrc.includes("t('dashboard.title')"),
    'DashboardView preserves the clear dashboard title'
  );
  assert.ok(
    dashSrc.includes('px-4 sm:px-5 py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3.5'),
    'DashboardView header card matches benchmark card spacing and alignment'
  );
});

test('DictionaryView header matches benchmark and consolidates filters into compact popover', () => {
  const dictSrc = readProjectFile('src/components/DictionaryView.tsx');

  // Verify motion/react contract
  assert.ok(
    dictSrc.includes("import { AnimatePresence, motion } from 'motion/react';"),
    'Preserve DictionaryView motion/react import contract'
  );

  // Verify unified header card
  assert.ok(
    dictSrc.includes('data-testid="dictionary-header-banner"'),
    'DictionaryView must have a unified header banner card'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-result-count"'),
    'Preserve dictionary-result-count testid'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-open-vocab-deck-btn"'),
    'Preserve dictionary-open-vocab-deck-btn testid'
  );

  // Verify compact filter toggle & badge
  assert.ok(
    dictSrc.includes('data-testid="dictionary-filter-toggle-btn"'),
    'DictionaryView must have compact filter toggle button'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-filter-badge"'),
    'DictionaryView must display active filter badge count'
  );

  // Verify popover panel and all filter controls inside
  assert.ok(
    dictSrc.includes('data-testid="dictionary-filters-panel"'),
    'DictionaryView must have filters popover panel'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-cefr-all"'),
    'Preserve dictionary-cefr-all'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-world-select"'),
    'Preserve dictionary-world-select'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-family-select"'),
    'Preserve dictionary-family-select'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-saved-filter"'),
    'Preserve dictionary-saved-filter'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-idioms-filter"'),
    'Preserve dictionary-idioms-filter'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-reset-filters-btn"'),
    'Preserve dictionary-reset-filters-btn'
  );
  assert.ok(
    dictSrc.includes('data-testid={`dictionary-morph-chip-${item.morphKey}`}'),
    'Preserve popular morpheme chips'
  );

  // Verify search controls
  assert.ok(
    dictSrc.includes('data-testid="dictionary-search-input"'),
    'Preserve dictionary-search-input'
  );
  assert.ok(
    dictSrc.includes('data-testid="dictionary-search-clear-btn"'),
    'Preserve dictionary-search-clear-btn'
  );
});

test('LearnView preserves benchmark cleanliness and Continue CTA banner', () => {
  const learnSrc = readProjectFile('src/components/LearnView.tsx');

  assert.ok(
    learnSrc.includes('data-testid="lessons-continue-banner"'),
    'LearnView must preserve the continue learning banner'
  );
  assert.ok(
    learnSrc.includes('data-testid="lessons-continue-cta"'),
    'LearnView must preserve the continue CTA button'
  );
  assert.ok(
    learnSrc.includes('data-testid="curriculum-search-input"'),
    'LearnView preserves curriculum search input'
  );
  assert.ok(
    learnSrc.includes('data-testid="lessons-filter-toggle-btn"'),
    'LearnView preserves lessons filter toggle button'
  );
  assert.ok(
    learnSrc.includes('data-testid="lessons-filters-panel"'),
    'LearnView preserves lessons filters panel'
  );
});
