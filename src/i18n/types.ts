export type UiLocale = 'en' | 'ru' | 'es';

export type FutureLocaleHint = 'pt' | 'fr' | 'de' | 'tr';

export type ScaffoldingMode = 'guided' | 'light' | 'english-only';

export interface LocaleDescriptor {
  code: UiLocale;
  nativeName: string;
  englishName: string;
  shortCode: string;
  bcp47: string;
  /** True when the locale ships with built-in UI translation dictionaries. */
  ready: boolean;
}

export interface ScaffoldingFlags {
  locale: UiLocale;
  mode: ScaffoldingMode;
  /** Full native scaffolding notes & error headers enabled alongside UI language. */
  showNativeExplanations: boolean;
  /** Bilingual hints enabled (true in 'guided' and 'light', false in 'english-only'). */
  showHints: boolean;
  /** Maximum immersion: hides bilingual/native translation aids inside study tasks. */
  englishImmersionOnly: boolean;
  /** True when existing Russian curriculum notes (`ruExplanation` / `ruHint`) should display. */
  showRussianNotes: boolean;
}

export type TranslationVars = Record<string, string | number>;
