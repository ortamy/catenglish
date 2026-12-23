import assert from 'node:assert/strict';
import test from 'node:test';
import { CURRICULUM_LESSONS } from '../data/curriculum.ts';
import {
  applyLanguagePreference,
  EXTENSIBLE_FUTURE_LOCALES,
  registerLocaleDictionary,
  resolveScaffoldingFlags,
  sanitizeScaffoldingMode,
  sanitizeUiLocale,
  SUPPORTED_UI_LOCALES,
  toggleRussianHintsPreference,
  translate,
} from '../i18n/index.ts';
import { EN_TRANSLATIONS } from '../i18n/locales/en.ts';
import { ES_TRANSLATIONS } from '../i18n/locales/es.ts';
import { RU_TRANSLATIONS } from '../i18n/locales/ru.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { loadProgress } from './storage.ts';

test('i18n dictionaries localize supported locales and interpolate variables', () => {
  const codes = SUPPORTED_UI_LOCALES.map((item) => item.code);
  assert.deepEqual(codes, ['en', 'ru', 'es']);
  assert.ok(EXTENSIBLE_FUTURE_LOCALES.includes('pt'));
  assert.ok(EXTENSIBLE_FUTURE_LOCALES.includes('fr'));
  assert.ok(EXTENSIBLE_FUTURE_LOCALES.includes('de'));
  assert.ok(EXTENSIBLE_FUTURE_LOCALES.includes('tr'));

  assert.equal(translate('en', 'nav.lessons'), 'Lessons');
  assert.equal(translate('ru', 'nav.lessons'), 'Уроки');
  assert.equal(translate('es', 'nav.lessons'), 'Lecciones');

  assert.equal(translate('en', 'nav.coinsCount', { coins: 42 }), '42 coins');
  assert.equal(translate('ru', 'nav.coinsCount', { coins: 42 }), '42 монет');
  assert.equal(translate('es', 'nav.coinsCount', { coins: 42 }), '42 monedas');

  // Built-in RU and ES cover all keys from EN_TRANSLATIONS cleanly
  const enKeys = Object.keys(EN_TRANSLATIONS) as Array<keyof typeof EN_TRANSLATIONS>;
  for (const key of enKeys) {
    assert.ok(RU_TRANSLATIONS[key], `Missing RU translation for key "${key}"`);
    assert.ok(ES_TRANSLATIONS[key], `Missing ES translation for key "${key}"`);
  }
});

test('i18n supports adding new locales with automatic fallback to English', () => {
  registerLocaleDictionary('pt', {
    'nav.home': 'Início',
    'settings.languageTitle': 'Idioma da interface',
  });

  assert.equal(translate('pt', 'nav.home'), 'Início');
  assert.equal(translate('pt', 'settings.languageTitle'), 'Idioma da interface');
  // Unprovided keys fall back automatically to English
  assert.equal(translate('pt', 'nav.lessons'), EN_TRANSLATIONS['nav.lessons']);
  // Unknown locale falls back cleanly to English
  assert.equal(translate('xx-unknown', 'nav.settings'), EN_TRANSLATIONS['nav.settings']);
});

test('scaffolding modes and language preference updates keep showRussian synchronized', () => {
  const base = createInitialProgress('teens');
  assert.equal(base.uiLocale, 'en');
  assert.equal(base.scaffoldingMode, 'guided');
  assert.equal(base.showRussian, false);

  const ruGuided = applyLanguagePreference(base, 'ru', 'guided');
  assert.equal(ruGuided.uiLocale, 'ru');
  assert.equal(ruGuided.scaffoldingMode, 'guided');
  assert.equal(ruGuided.showRussian, true);

  const ruFlags = resolveScaffoldingFlags(ruGuided);
  assert.equal(ruFlags.showNativeExplanations, true);
  assert.equal(ruFlags.showHints, true);
  assert.equal(ruFlags.englishImmersionOnly, false);
  assert.equal(ruFlags.showRussianNotes, true);

  const ruEnglishOnly = applyLanguagePreference(ruGuided, 'ru', 'english-only');
  assert.equal(ruEnglishOnly.uiLocale, 'ru');
  assert.equal(ruEnglishOnly.scaffoldingMode, 'english-only');
  assert.equal(ruEnglishOnly.showRussian, false);

  const immersionFlags = resolveScaffoldingFlags(ruEnglishOnly);
  assert.equal(immersionFlags.englishImmersionOnly, true);
  assert.equal(immersionFlags.showHints, false);
  assert.equal(immersionFlags.showNativeExplanations, false);
  assert.equal(immersionFlags.showRussianNotes, false);

  const esLight = applyLanguagePreference(ruEnglishOnly, 'es', 'light');
  assert.equal(esLight.uiLocale, 'es');
  assert.equal(esLight.scaffoldingMode, 'light');
  assert.equal(esLight.showRussian, false);

  const esFlags = resolveScaffoldingFlags(esLight);
  assert.equal(esFlags.showHints, true);
  assert.equal(esFlags.showNativeExplanations, false);
  assert.equal(esFlags.englishImmersionOnly, false);

  // Toggling Russian hints from EN switches to RU and turning off from RU keeps UI in RU with english-only mode
  const toggledOn = toggleRussianHintsPreference(base);
  assert.equal(toggledOn.uiLocale, 'ru');
  assert.equal(toggledOn.showRussian, true);
  const toggledOff = toggleRussianHintsPreference(toggledOn);
  assert.equal(toggledOff.uiLocale, 'ru');
  assert.equal(toggledOff.scaffoldingMode, 'english-only');
  assert.equal(toggledOff.showRussian, false);

  assert.equal(sanitizeUiLocale('es'), 'es');
  assert.equal(sanitizeUiLocale('invalid', true), 'ru');
  assert.equal(sanitizeUiLocale('invalid', false), 'en');
  assert.equal(sanitizeScaffoldingMode('light'), 'light');
  assert.equal(sanitizeScaffoldingMode('bogus'), 'guided');
});

test('storage loadProgress migrates legacy showRussian and restores saved uiLocale & scaffoldingMode', () => {
  const originalWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, val: string) => {
        store.set(key, val);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    },
  };

  try {
    // Legacy save with only showRussian: true migrates to uiLocale: 'ru'
    store.set(
      'catenglish_progress_v2',
      JSON.stringify({
        track: 'adults',
        xp: 120,
        showRussian: true,
      })
    );
    const migrated = loadProgress();
    assert.equal(migrated.uiLocale, 'ru');
    assert.equal(migrated.scaffoldingMode, 'guided');
    assert.equal(migrated.showRussian, true);

    // Explicit Spanish + light scaffolding persists cleanly across reloads
    store.set(
      'catenglish_progress_v2',
      JSON.stringify({
        track: 'teens',
        xp: 250,
        uiLocale: 'es',
        scaffoldingMode: 'light',
        showRussian: false,
      })
    );
    const restored = loadProgress();
    assert.equal(restored.uiLocale, 'es');
    assert.equal(restored.scaffoldingMode, 'light');
    assert.equal(restored.showRussian, false);
  } finally {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  }
});

test('mergeUserProgress preserves uiLocale and scaffoldingMode without losing progress', () => {
  const local = applyLanguagePreference(
    {
      ...createInitialProgress('teens'),
      xp: 150,
      coins: 40,
    },
    'es',
    'light'
  );
  const cloud = applyLanguagePreference(
    {
      ...createInitialProgress('teens'),
      xp: 300,
      coins: 95,
    },
    'en',
    'guided'
  );

  const merged = mergeUserProgress(local, cloud);
  assert.equal(merged.uiLocale, 'es');
  assert.equal(merged.scaffoldingMode, 'light');
  assert.equal(merged.showRussian, false);
  assert.equal(merged.xp, 300);
  assert.equal(merged.coins, 95);

  // When local has no explicit preference set, cloud preference wins cleanly
  const unconfiguredLocal = {
    ...createInitialProgress('teens'),
    uiLocale: undefined,
    scaffoldingMode: undefined,
    showRussian: false,
    xp: 20,
  };
  const ruCloud = applyLanguagePreference(createInitialProgress('teens'), 'ru', 'english-only');
  const mergedFromCloud = mergeUserProgress(unconfiguredLocal, ruCloud);
  assert.equal(mergedFromCloud.uiLocale, 'ru');
  assert.equal(mergedFromCloud.scaffoldingMode, 'english-only');
  assert.equal(mergedFromCloud.showRussian, false);
});

test('target English curriculum exercises remain strictly in English regardless of UI locale', () => {
  const sampleLessons = CURRICULUM_LESSONS.slice(0, 5);
  assert.ok(sampleLessons.length > 0);
  for (const lesson of sampleLessons) {
    assert.ok(/[A-Za-z]/.test(lesson.title));
    assert.ok(!/[А-Яа-яЁё]/.test(lesson.title));
    for (const opt of lesson.exploreOptions) {
      assert.ok(/[A-Za-z]/.test(opt.exampleSentence));
      assert.ok(!/[А-Яа-яЁё]/.test(opt.exampleSentence));
    }
    for (const ex of lesson.exercises) {
      assert.ok(/[A-Za-z]/.test(ex.prompt));
      assert.ok(!/[А-Яа-яЁё]/.test(ex.prompt));
      assert.ok(!/[А-Яа-яЁё]/.test(ex.spokenSentence));
      assert.ok(!/[А-Яа-яЁё]/.test(ex.correctAnswer));
    }
  }
});

test('registered fr, de, and tr locale packs resolve core labels and fall back cleanly to English', () => {
  assert.notEqual(translate('fr', 'nav.dashboard'), 'nav.dashboard');
  assert.notEqual(translate('de', 'nav.dashboard'), 'nav.dashboard');
  assert.notEqual(translate('tr', 'nav.dashboard'), 'nav.dashboard');
  assert.equal(translate('fr', 'meowhub.reconnecting'), translate('en', 'meowhub.reconnecting'));
  assert.equal(translate('de', 'meowhub.reconnecting'), translate('en', 'meowhub.reconnecting'));
  assert.equal(translate('tr', 'meowhub.reconnecting'), translate('en', 'meowhub.reconnecting'));
});
