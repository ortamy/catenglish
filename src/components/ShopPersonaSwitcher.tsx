import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { CAT_PERSONA_CATALOG } from '../engine/catOutfitShopEngine';
import type { CatPersonaId } from '../types/learning';
import { useI18n } from '../context/I18nContext';

interface ShopPersonaSwitcherProps {
  activePersona: CatPersonaId;
  onSelectPersona: (persona: CatPersonaId) => void;
  onPersonaChanged?: (persona: CatPersonaId) => void;
}

export const ShopPersonaSwitcher: React.FC<ShopPersonaSwitcherProps> = ({
  activePersona,
  onSelectPersona,
  onPersonaChanged,
}) => {
  const { t } = useI18n();

  return (
    <section
      data-testid="shop-persona-switcher"
      aria-label={t('shop.persona.switcherLabel')}
      className="bg-white dark:bg-[#161e24] rounded-2xl border border-slate-200 dark:border-white/10 p-3.5 sm:px-4 sm:py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
    >
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[var(--text-secondary)]">
          {t('shop.persona.switcherLabel')}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 lg:max-w-3xl">
        {CAT_PERSONA_CATALOG.map((persona) => {
          const isActive = activePersona === persona.id;
          const localizedName =
            persona.id === 'pink-teacher'
              ? t('shop.persona.pinkTeacherName')
              : t('shop.persona.classicName');
          const localizedTagline =
            persona.id === 'pink-teacher'
              ? t('shop.persona.pinkTeacherTagline')
              : t('shop.persona.classicTagline');

          return (
            <button
              key={persona.id}
              type="button"
              data-testid={`shop-persona-btn-${persona.id}`}
              aria-pressed={isActive}
              onClick={() => {
                onSelectPersona(persona.id);
                onPersonaChanged?.(persona.id);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
                isActive
                  ? 'border-emerald-500 bg-emerald-50/50 dark:bg-[#122420] dark:border-emerald-500/75'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[var(--surface-subtle)] hover:bg-slate-100 dark:hover:bg-[var(--surface-hover)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className="inline-flex items-center -space-x-1 shrink-0"
                >
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 dark:border-white/25"
                    style={{ backgroundColor: persona.coatColors[0] }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 dark:border-white/25"
                    style={{ backgroundColor: persona.coatColors[1] }}
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)] truncate">
                    {localizedName}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-[var(--text-muted)] truncate">
                    {localizedTagline}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                    : 'bg-white dark:bg-[#161e24] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[var(--text-secondary)]'
                }`}
              >
                {isActive && <Check className="w-3 h-3 shrink-0" />}
                <span>{isActive ? t('shop.persona.active') : t('shop.persona.select')}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
