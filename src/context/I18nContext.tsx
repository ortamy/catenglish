import React, { createContext, useContext, useMemo } from 'react';
import {
  DEFAULT_SCAFFOLDING_MODE,
  DEFAULT_UI_LOCALE,
  resolveScaffoldingFlags,
  translate,
} from '../i18n/index.ts';
import type {
  ScaffoldingFlags,
  ScaffoldingMode,
  TranslationVars,
  UiLocale,
  UiTranslationKey,
} from '../i18n/index.ts';

interface I18nContextValue {
  locale: UiLocale;
  scaffoldingMode: ScaffoldingMode;
  scaffolding: ScaffoldingFlags;
  t: (key: UiTranslationKey, vars?: TranslationVars) => string;
}

const defaultScaffolding = resolveScaffoldingFlags({
  uiLocale: DEFAULT_UI_LOCALE,
  scaffoldingMode: DEFAULT_SCAFFOLDING_MODE,
  showRussian: false,
});

const DEFAULT_I18N_CONTEXT: I18nContextValue = {
  locale: DEFAULT_UI_LOCALE,
  scaffoldingMode: DEFAULT_SCAFFOLDING_MODE,
  scaffolding: defaultScaffolding,
  t: (key, vars) => translate(DEFAULT_UI_LOCALE, key, vars),
};

const I18nContext = createContext<I18nContextValue>(DEFAULT_I18N_CONTEXT);

interface I18nProviderProps {
  locale: UiLocale;
  scaffoldingMode: ScaffoldingMode;
  showRussian?: boolean;
  children: React.ReactNode;
}

export const I18nProvider: React.FC<I18nProviderProps> = ({
  locale,
  scaffoldingMode,
  showRussian,
  children,
}) => {
  const value = useMemo<I18nContextValue>(() => {
    const scaffolding = resolveScaffoldingFlags({
      uiLocale: locale,
      scaffoldingMode,
      showRussian,
    });
    return {
      locale: scaffolding.locale,
      scaffoldingMode: scaffolding.mode,
      scaffolding,
      t: (key, vars) => translate(scaffolding.locale, key, vars),
    };
  }, [locale, scaffoldingMode, showRussian]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
