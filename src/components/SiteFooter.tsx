import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Mail,
  Sparkles,
} from 'lucide-react';
import {
  formatBuildBadgeLabel,
  getClientBuildInfo,
} from '../config/buildInfo';
import {
  LEGAL_SUPPORT_CONFIG,
  PLATEGA_MODERATION_CODE,
} from '../config/legalAndModerationConfig';
import {
  OFFICIAL_THREADS_PROFILE_URL,
  OFFICIAL_X_PROFILE_URL,
} from '../engine/socialGrowthEngine';
import { useI18n } from '../context/I18nContext';
import type { UiTranslationKey } from '../i18n';
import { FooterCatPerched3D } from '../three/FooterCatPerched3D';
import type { LegalDocTab } from '../types/platega';
import { CatBrandMark } from './CatBrandMark';
import type { AppTab } from './TopNav';

export type FooterNavDestination =
  | AppTab
  | 'vocab'
  | 'puzzles'
  | 'warmup';

interface SiteFooterProps {
  variant?: 'app' | 'landing';
  onOpenLegalDoc: (tab: LegalDocTab) => void;
  onOpenTariffs: () => void;
  onOpenLanding?: () => void;
  onNavigate?: (destination: FooterNavDestination) => void;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  showMascot?: boolean;
}

type MobileSectionId = 'learn' | 'worlds' | 'help';

const LEARN_LINKS: {
  id: FooterNavDestination;
  labelKey: UiTranslationKey;
  testId: string;
}[] = [
  { id: 'learn', labelKey: 'footer.link.allLessons', testId: 'footer-nav-learn' },
  { id: 'dashboard', labelKey: 'footer.link.dashboard', testId: 'footer-nav-dashboard' },
  { id: 'vocab', labelKey: 'footer.link.vocabDeck', testId: 'footer-nav-vocab' },
  { id: 'dictionary', labelKey: 'footer.link.dictionary', testId: 'footer-nav-dictionary' },
  { id: 'profile', labelKey: 'footer.link.profileProgress', testId: 'footer-nav-profile' },
];

const WORLD_MODE_LINKS: {
  id: FooterNavDestination;
  name: string;
  subtitleKey: UiTranslationKey;
  testId: string;
}[] = [
  { id: 'multiplayer', name: 'Meowhub', subtitleKey: 'footer.sub.multiplayer', testId: 'footer-mode-meowhub' },
  { id: 'town', name: 'Meowland', subtitleKey: 'footer.sub.town', testId: 'footer-mode-meowland' },
  { id: 'talk', name: 'Purrchat', subtitleKey: 'footer.sub.talk', testId: 'footer-mode-purrchat' },
  { id: 'lab', name: 'Tinkerdeny', subtitleKey: 'footer.sub.lab', testId: 'footer-mode-tinkerdeny' },
  { id: 'detective', name: 'Sleuthpawy', subtitleKey: 'footer.sub.detective', testId: 'footer-mode-sleuthpawy' },
  { id: 'alphabet', name: 'Meowbloxy', subtitleKey: 'footer.sub.alphabet', testId: 'footer-mode-meowbloxy' },
  { id: 'cinema', name: 'Meowscreeny', subtitleKey: 'footer.sub.cinema', testId: 'footer-mode-meowscreeny' },
  { id: 'gambit', name: 'Meowclawy', subtitleKey: 'footer.sub.gambit', testId: 'footer-mode-meowclawy' },
  { id: 'meowthon', name: 'Meowthon', subtitleKey: 'footer.sub.meowthon', testId: 'footer-mode-meowthon' },
  { id: 'puzzles', name: 'Physics Puzzles', subtitleKey: 'footer.sub.puzzles', testId: 'footer-mode-puzzles' },
];

const XIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const ThreadsIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M19 12a7 7 0 1 0-3.2 5.9" />
    <path d="M15.5 11.8c0-2.6-1.4-4.1-3.6-4.1-2 0-3.4 1.3-3.4 3.2 0 1.8 1.3 3 3.2 3 1.4 0 2.5-.7 3.1-1.8" />
    <path d="M15.5 10.6c.2 3.1-.4 5-2.1 5.6" />
  </svg>
);

export const SiteFooter: React.FC<SiteFooterProps> = ({
  variant = 'app',
  onOpenLegalDoc,
  onOpenTariffs,
  onOpenLanding,
  onNavigate,
  reducedMotion = false,
  staticSceneMode = false,
  showMascot = true,
}) => {
  const { t } = useI18n();
  const buildInfo = getClientBuildInfo();
  const buildBadgeLabel = formatBuildBadgeLabel(buildInfo);
  const buildTooltip = buildInfo.builtAt
    ? `${buildBadgeLabel} · ${buildInfo.builtAt}`
    : buildBadgeLabel;
  const currentYear = new Date().getFullYear();

  const [brandActive, setBrandActive] = useState(false);
  const [openSections, setOpenSections] = useState<Record<MobileSectionId, boolean>>({
    learn: false,
    worlds: false,
    help: false,
  });

  const toggleSection = (id: MobileSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleNavAction = (dest: FooterNavDestination) => {
    if (onNavigate) {
      onNavigate(dest);
    } else if (dest === 'warmup' && onOpenLanding) {
      onOpenLanding();
    }
  };

  const focusRingClass =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6ED3A7] rounded-lg';

  return (
    <footer
      data-testid={variant === 'landing' ? 'landing-site-footer' : 'app-site-footer'}
      className={`relative overflow-x-clip mt-16 sm:mt-24 border-t-2 border-[#6ED3A7] bg-[#0B1117] text-slate-300 ${
        variant === 'app' ? 'pb-20 md:pb-4' : 'pb-6 md:pb-4'
      }`}
    >
      {/* Signature 3D cat sitting on the footer top mint border — skipped on tabs with an active 3D mascot */}
      {showMascot && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative pointer-events-none">
          <div className="pointer-events-none absolute -top-[68px] sm:-top-[110px] left-3 sm:left-6 z-20">
            <FooterCatPerched3D
              brandActive={brandActive}
              reducedMotion={reducedMotion}
              staticSceneMode={staticSceneMode}
              buttonAriaLabel={t('footer.mascotAria')}
            />
          </div>
        </div>
      )}

      <div
        className={`max-w-6xl mx-auto px-4 sm:px-6 pb-6 sm:pb-8 md:pb-8 ${
          showMascot ? 'pt-12 sm:pt-14 md:pt-16' : 'pt-8 sm:pt-10 md:pt-12'
        }`}
      >
        {/* 4-column desktop / stacked brand + expandable mobile groups */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.28fr_0.78fr_1.18fr_0.96fr] gap-8 lg:gap-9">
          {/* Column 1: Brand */}
          <div
            data-testid="footer-brand-block"
            onMouseEnter={() => setBrandActive(true)}
            onMouseLeave={() => setBrandActive(false)}
            onFocusCapture={() => setBrandActive(true)}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setBrandActive(false);
              }
            }}
            className="space-y-4 pb-2 md:pb-0 border-b border-slate-800/80 md:border-b-0"
          >
            <div className="flex items-center gap-3">
              <CatBrandMark className="w-9 h-9 shrink-0" />
              <span className="font-display text-2xl sm:text-[1.75rem] font-extrabold tracking-tight bg-gradient-to-r from-[#6ED3A7] via-emerald-200 to-amber-300 bg-clip-text text-transparent">
                {t('brand.name')}
              </span>
            </div>

            <p className="text-[15px] leading-relaxed text-slate-300 max-w-xs">
              {t('brand.tagline')}
            </p>

            <div>
              <button
                type="button"
                data-testid="footer-warmup-cta"
                onClick={() => handleNavAction('warmup')}
                className={`w-full md:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#6ED3A7] hover:bg-[#5ac496] active:bg-[#49b385] text-slate-950 font-bold text-sm sm:text-[15px] sm:whitespace-nowrap inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer ${focusRingClass}`}
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('footer.ctaWarmup')}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            {/* Existing social channels defined in socialGrowthEngine.ts + Support Email */}
            <div className="space-y-2 pt-1">
              <nav aria-label={t('footer.navAriaSocial')} className="flex flex-wrap items-center gap-3">
                <a
                  href={OFFICIAL_X_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-x"
                  className={`min-h-[44px] md:min-h-[36px] px-2.5 -ml-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white transition-colors ${focusRingClass}`}
                >
                  <XIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('footer.social.x')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={OFFICIAL_THREADS_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-threads"
                  className={`min-h-[44px] md:min-h-[36px] px-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white transition-colors ${focusRingClass}`}
                >
                  <ThreadsIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('footer.social.threads')}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 opacity-60 shrink-0" aria-hidden="true" />
                </a>
              </nav>
              <div>
                <a
                  href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
                  data-testid="footer-support-email"
                  className={`min-h-[44px] md:min-h-[36px] px-2.5 -ml-2.5 text-sm font-medium text-[#6ED3A7] hover:text-emerald-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${focusRingClass}`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{LEGAL_SUPPORT_CONFIG.supportEmail}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Learn */}
          <div className="border-b border-slate-800/80 md:border-b-0 pb-2 md:pb-0">
            <h2 className="hidden md:block text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colLearn')}
            </h2>
            <button
              type="button"
              data-testid="footer-mobile-toggle-learn"
              aria-expanded={openSections.learn}
              aria-controls="footer-group-learn"
              onClick={() => toggleSection('learn')}
              className={`md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-slate-300 hover:text-white ${focusRingClass}`}
            >
              <span>{t('footer.colLearn')}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openSections.learn ? 'rotate-180 text-[#6ED3A7]' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <nav
              id="footer-group-learn"
              aria-label={t('footer.navAriaLearn')}
              className={`${openSections.learn ? 'block pb-3 pt-1' : 'hidden'} md:block`}
            >
              <ul className="space-y-1 md:space-y-2.5">
                {LEARN_LINKS.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-testid={item.testId}
                      onClick={() => handleNavAction(item.id)}
                      className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                    >
                      <span>{t(item.labelKey)}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Column 3: Worlds & Modes */}
          <div className="border-b border-slate-800/80 md:border-b-0 pb-2 md:pb-0">
            <h2 className="hidden md:block text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colWorlds')}
            </h2>
            <button
              type="button"
              data-testid="footer-mobile-toggle-worlds"
              aria-expanded={openSections.worlds}
              aria-controls="footer-group-worlds"
              onClick={() => toggleSection('worlds')}
              className={`md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-slate-300 hover:text-white ${focusRingClass}`}
            >
              <span>{t('footer.colWorlds')}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openSections.worlds ? 'rotate-180 text-[#6ED3A7]' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <nav
              id="footer-group-worlds"
              aria-label={t('footer.navAriaWorlds')}
              className={`${openSections.worlds ? 'block pb-3 pt-1' : 'hidden'} md:block`}
            >
              <ul className="space-y-1.5 md:space-y-2.5">
                {WORLD_MODE_LINKS.map((mode) => (
                  <li key={mode.id}>
                    <button
                      type="button"
                      data-testid={mode.testId}
                      onClick={() => handleNavAction(mode.id)}
                      className={`group w-full min-h-[44px] md:min-h-0 py-1.5 md:py-0.5 text-left block cursor-pointer ${focusRingClass}`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-[15px] leading-snug font-semibold text-slate-200 group-hover:text-white transition-colors">
                        <span>{mode.name}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="block text-xs leading-snug text-slate-400 group-hover:text-slate-300 transition-colors">
                        {t(mode.subtitleKey)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          {/* Column 4: Help & Legal */}
          <div className="pb-1 md:pb-0">
            <h2 className="hidden md:block text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colHelpLegal')}
            </h2>
            <button
              type="button"
              data-testid="footer-mobile-toggle-help"
              aria-expanded={openSections.help}
              aria-controls="footer-group-help"
              onClick={() => toggleSection('help')}
              className={`md:hidden w-full min-h-[44px] py-2 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-slate-300 hover:text-white ${focusRingClass}`}
            >
              <span>{t('footer.colHelpLegal')}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                  openSections.help ? 'rotate-180 text-[#6ED3A7]' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            <nav
              id="footer-group-help"
              aria-label={t('footer.navAriaHelp')}
              className={`${openSections.help ? 'block pb-3 pt-1' : 'hidden'} md:block`}
            >
              <ul className="space-y-1 md:space-y-2.5">
                <li>
                  <button
                    type="button"
                    onClick={onOpenTariffs}
                    className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                  >
                    <span>{t('footer.tariffsRub')}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalDoc('privacy')}
                    className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                  >
                    <span>{t('footer.privacy')}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalDoc('terms')}
                    className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                  >
                    <span>{t('footer.terms')}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenLegalDoc('support')}
                    className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                  >
                    <span>{t('footer.support')}</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                </li>

                {onOpenLanding && (
                  <li>
                    <button
                      type="button"
                      data-testid="app-footer-landing-btn"
                      onClick={onOpenLanding}
                      className={`group w-full md:w-auto min-h-[44px] md:min-h-[28px] py-1.5 md:py-0.5 text-left text-[15px] leading-snug font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                    >
                      <span>{t('footer.link.landing')}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#6ED3A7] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-150 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                )}
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom hairline bar: Copyright + Always-visible Legal Links + Subtle Build Badge */}
        <div className="mt-8 sm:mt-10 pt-5 border-t border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-medium text-slate-300">
              {t('footer.copyright', { year: currentYear })}
            </span>

            <button
              type="button"
              data-testid="footer-tariffs-btn"
              onClick={onOpenTariffs}
              className={`min-h-[36px] py-1 font-medium text-slate-400 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
            >
              {t('footer.tariffsRub')}
            </button>
            <button
              type="button"
              data-testid="footer-privacy-btn"
              onClick={() => onOpenLegalDoc('privacy')}
              className={`min-h-[36px] py-1 font-medium text-slate-400 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
            >
              {t('footer.privacy')}
            </button>
            <button
              type="button"
              data-testid="footer-terms-btn"
              onClick={() => onOpenLegalDoc('terms')}
              className={`min-h-[36px] py-1 font-medium text-slate-400 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
            >
              {t('footer.terms')}
            </button>
            <button
              type="button"
              data-testid="footer-support-btn"
              onClick={() => onOpenLegalDoc('support')}
              className={`min-h-[36px] py-1 font-medium text-slate-400 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
            >
              {t('footer.support')}
            </button>

            {PLATEGA_MODERATION_CODE && (
              <span
                data-testid="footer-moderation-code"
                className="font-mono text-[11px] font-semibold tracking-wider text-slate-500"
              >
                {PLATEGA_MODERATION_CODE}
              </span>
            )}
          </div>

          <div className="flex items-center sm:justify-end">
            <span
              data-testid="footer-build-badge"
              title={buildTooltip}
              className="font-mono text-[11px] text-slate-500/90 tracking-tight break-all sm:text-right"
            >
              {buildBadgeLabel}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
