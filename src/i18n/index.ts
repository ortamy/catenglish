import { DE_TRANSLATIONS } from './locales/de.ts';
import { EN_TRANSLATIONS } from './locales/en.ts';
import type { UiDictionary, UiTranslationKey } from './locales/en.ts';
import { ES_TRANSLATIONS } from './locales/es.ts';
import { FR_TRANSLATIONS } from './locales/fr.ts';
import { RU_TRANSLATIONS } from './locales/ru.ts';
import { TR_TRANSLATIONS } from './locales/tr.ts';
import type {
  FutureLocaleHint,
  LocaleDescriptor,
  ScaffoldingFlags,
  ScaffoldingMode,
  TranslationVars,
  UiLocale,
} from './types.ts';

export type {
  FutureLocaleHint,
  LocaleDescriptor,
  ScaffoldingFlags,
  ScaffoldingMode,
  TranslationVars,
  UiDictionary,
  UiLocale,
  UiTranslationKey,
};

export const DEFAULT_UI_LOCALE: UiLocale = 'en';
export const DEFAULT_SCAFFOLDING_MODE: ScaffoldingMode = 'guided';

export const SUPPORTED_UI_LOCALES: readonly LocaleDescriptor[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    shortCode: 'EN',
    bcp47: 'en-US',
    ready: true,
  },
  {
    code: 'ru',
    nativeName: 'Русский',
    englishName: 'Russian',
    shortCode: 'RU',
    bcp47: 'ru-RU',
    ready: true,
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    shortCode: 'ES',
    bcp47: 'es-ES',
    ready: true,
  },
] as const;

export const EXTENSIBLE_FUTURE_LOCALES: readonly FutureLocaleHint[] = [
  'pt',
  'fr',
  'de',
  'tr',
] as const;

export const SCAFFOLDING_MODE_IDS: readonly ScaffoldingMode[] = [
  'guided',
  'light',
  'english-only',
] as const;

const BUILTIN_DICTIONARIES: Record<UiLocale, Partial<UiDictionary>> = {
  en: EN_TRANSLATIONS,
  ru: RU_TRANSLATIONS,
  es: ES_TRANSLATIONS,
};

const customDictionaries: Record<string, Partial<UiDictionary>> = {};

/**
 * Allows registering additional UI locale dictionaries (for example `pt`, `fr`, `de`, `tr`)
 * or partial overrides cleanly without changing translation lookup or fallback code.
 */
export function registerLocaleDictionary(
  localeCode: string,
  entries: Partial<UiDictionary>
): void {
  const cleanCode = localeCode.trim().toLowerCase();
  if (!cleanCode) return;
  customDictionaries[cleanCode] = {
    ...(customDictionaries[cleanCode] ?? {}),
    ...entries,
  };
}

// Pre-register extensible UI chrome packs with automatic English fallback
registerLocaleDictionary('fr', FR_TRANSLATIONS);
registerLocaleDictionary('de', DE_TRANSLATIONS);
registerLocaleDictionary('tr', TR_TRANSLATIONS);

export function isValidUiLocale(value: unknown): value is UiLocale {
  return value === 'en' || value === 'ru' || value === 'es';
}

export function isValidScaffoldingMode(value: unknown): value is ScaffoldingMode {
  return value === 'guided' || value === 'light' || value === 'english-only';
}

export function sanitizeUiLocale(
  raw: unknown,
  legacyShowRussian?: boolean
): UiLocale {
  if (isValidUiLocale(raw)) {
    return raw;
  }
  if (legacyShowRussian === true) {
    return 'ru';
  }
  return DEFAULT_UI_LOCALE;
}

export function sanitizeScaffoldingMode(raw: unknown): ScaffoldingMode {
  if (isValidScaffoldingMode(raw)) {
    return raw;
  }
  return DEFAULT_SCAFFOLDING_MODE;
}

export interface LanguagePreferenceCarrier {
  uiLocale?: UiLocale;
  scaffoldingMode?: ScaffoldingMode;
  showRussian?: boolean;
}

export function resolveUiLocale(
  carrier?: LanguagePreferenceCarrier | null
): UiLocale {
  if (!carrier) return DEFAULT_UI_LOCALE;
  return sanitizeUiLocale(carrier.uiLocale, carrier.showRussian);
}

export function resolveScaffoldingMode(
  carrier?: LanguagePreferenceCarrier | null
): ScaffoldingMode {
  if (!carrier) return DEFAULT_SCAFFOLDING_MODE;
  return sanitizeScaffoldingMode(carrier.scaffoldingMode);
}

export function computeShowRussianFlag(
  locale: UiLocale,
  scaffoldingMode: ScaffoldingMode
): boolean {
  return locale === 'ru' && scaffoldingMode !== 'english-only';
}

export function resolveScaffoldingFlags(
  carrier?: LanguagePreferenceCarrier | null
): ScaffoldingFlags {
  const locale = resolveUiLocale(carrier);
  const mode = resolveScaffoldingMode(carrier);
  const englishImmersionOnly = mode === 'english-only';
  const showHints = mode !== 'english-only';
  const showNativeExplanations = mode === 'guided' && locale !== 'en';
  const showRussianNotes = Boolean(
    !englishImmersionOnly && (locale === 'ru' || carrier?.showRussian)
  );

  return {
    locale,
    mode,
    showNativeExplanations,
    showHints,
    englishImmersionOnly,
    showRussianNotes,
  };
}

export function applyLanguagePreference<T extends LanguagePreferenceCarrier>(
  progress: T,
  nextLocale: UiLocale,
  nextScaffoldingMode?: ScaffoldingMode
): T {
  const safeLocale = sanitizeUiLocale(nextLocale);
  const safeMode = sanitizeScaffoldingMode(
    nextScaffoldingMode ?? resolveScaffoldingMode(progress)
  );
  return {
    ...progress,
    uiLocale: safeLocale,
    scaffoldingMode: safeMode,
    showRussian: computeShowRussianFlag(safeLocale, safeMode),
  };
}

export function toggleRussianHintsPreference<T extends LanguagePreferenceCarrier>(
  progress: T
): T {
  const currentlyOn = Boolean(progress.showRussian);
  const currentLocale = resolveUiLocale(progress);
  const currentMode = resolveScaffoldingMode(progress);

  if (currentlyOn) {
    const nextMode: ScaffoldingMode =
      currentLocale === 'ru' ? 'english-only' : currentMode;
    return {
      ...progress,
      uiLocale: currentLocale,
      scaffoldingMode: nextMode,
      showRussian: false,
    };
  }

  return {
    ...progress,
    uiLocale: 'ru',
    scaffoldingMode: currentMode === 'english-only' ? 'guided' : currentMode,
    showRussian: true,
  };
}

function interpolateTemplate(
  template: string,
  vars?: TranslationVars
): string {
  if (!vars) return template;
  return template.replace(/\{\{?(\w+)\}?\}/g, (match, token: string) => {
    const replacement = vars[token];
    return replacement !== undefined ? String(replacement) : match;
  });
}

/**
 * Translates a UI key for the active locale with automatic fallback to English (`en`).
 * Accepts optional extra locale codes registered via `registerLocaleDictionary`.
 */
export function translate(
  locale: string | undefined | null,
  key: UiTranslationKey,
  vars?: TranslationVars
): string {
  const clean = (locale ?? DEFAULT_UI_LOCALE).trim().toLowerCase();
  const customEntry = customDictionaries[clean]?.[key];
  const builtinEntry = isValidUiLocale(clean)
    ? BUILTIN_DICTIONARIES[clean]?.[key]
    : undefined;
  const fallbackEntry = EN_TRANSLATIONS[key] ?? key;

  const template = customEntry ?? builtinEntry ?? fallbackEntry;
  return interpolateTemplate(template, vars);
}

export function getLocaleDescriptor(locale: UiLocale): LocaleDescriptor {
  return (
    SUPPORTED_UI_LOCALES.find((item) => item.code === locale) ??
    SUPPORTED_UI_LOCALES[0]
  );
}
