import React, { useId, useState } from 'react';
import { BookOpen, ChevronDown, Sparkles } from 'lucide-react';
import { OriginLoreBlock } from '../types/learning';
import { InteractiveText } from './InteractiveText';

interface OriginLoreAccordionProps {
  lore: OriginLoreBlock;
  showRussian: boolean;
  defaultOpen?: boolean;
}

export const OriginLoreAccordion: React.FC<OriginLoreAccordionProps> = ({
  lore,
  showRussian,
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const contentId = useId();

  const triggerText = lore.triggerLabel ?? 'Where did this come from? (Origin & Lore)';

  return (
    <div
      data-testid="origin-lore-accordion"
      className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] overflow-hidden"
    >
      <button
        type="button"
        data-testid="origin-lore-toggle"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[46px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] transition-colors"
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {triggerText}
            </span>
            {showRussian && lore.ruTriggerLabel && (
              <span className="block text-[11px] text-slate-500 dark:text-[var(--text-muted)]">
                {lore.ruTriggerLabel}
              </span>
            )}
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)] shrink-0">
          <span>{isOpen ? 'Hide' : 'Read why'}</span>
          <ChevronDown
            className={`w-4 h-4 text-slate-600 dark:text-[var(--text-muted)] transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && (
        <div
          id={contentId}
          data-testid="origin-lore-content"
          className="border-t border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] px-3.5 py-3.5 space-y-3"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">{lore.title}</h3>
            {showRussian && lore.ruTitle && (
              <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">{lore.ruTitle}</p>
            )}
            {lore.subtitle && (
              <p className="text-xs text-slate-600 dark:text-[var(--text-muted)] mt-1 leading-relaxed">
                <InteractiveText as="span" text={lore.subtitle} />
              </p>
            )}
            {showRussian && lore.ruSubtitle && (
              <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] mt-0.5">{lore.ruSubtitle}</p>
            )}
          </div>

          <div className="space-y-2.5">
            {lore.sections.map((section, idx) => (
              <div
                key={`${section.heading}-${idx}`}
                className="rounded-lg border border-slate-200/90 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] px-3 py-2.5 space-y-1"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-[var(--text-primary)]">{section.heading}</p>
                {showRussian && section.ruHeading && (
                  <p className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">{section.ruHeading}</p>
                )}
                <p className="text-xs text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                  <InteractiveText as="span" text={section.body} />
                </p>
                {showRussian && section.ruBody && (
                  <p className="text-[11px] text-slate-500 dark:text-[var(--text-muted)] leading-relaxed">{section.ruBody}</p>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/45 px-3 py-2.5 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-emerald-950 dark:text-emerald-300 leading-relaxed">
                Quick takeaway: <InteractiveText as="span" text={lore.takeaway} />
              </p>
              {showRussian && lore.ruTakeaway && (
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  Итог: {lore.ruTakeaway}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
