import React from 'react';
import { ArrowRight, Mail, Send, Sparkles, Youtube } from 'lucide-react';
import { formatBuildBadgeLabel, getClientBuildInfo } from '../config/buildInfo';
import { LEGAL_SUPPORT_CONFIG, OFFICIAL_TELEGRAM_CHANNEL_URL, OFFICIAL_YOUTUBE_CHANNEL_URL, PLATEGA_MODERATION_CODE } from '../config/legalAndModerationConfig';
import { OFFICIAL_THREADS_PROFILE_URL, OFFICIAL_X_PROFILE_URL } from '../engine/socialGrowthEngine';
import { useI18n } from '../context/I18nContext';
import type { UiLocale } from '../i18n/types';
import type { UiTranslationKey } from '../i18n';
import { FooterCatPerched3D } from '../three/FooterCatPerched3D';
import type { LegalDocTab } from '../types/platega';
import { CatBrandMark } from './CatBrandMark';
import type { AppTab } from './TopNav';

export type FooterNavDestination = AppTab | 'vocab' | 'puzzles' | 'warmup' | 'design-system';

interface SiteFooterProps {
  variant?: 'app' | 'landing';
  onOpenLegalDoc: (tab: LegalDocTab) => void;
  onOpenTariffs: () => void;
  onOpenLanding?: () => void;
  onNavigate?: (destination: FooterNavDestination) => void;
  uiLocale?: UiLocale;
  onSelectUiLocale?: (locale: UiLocale) => void;
  onOpenAccountSync?: () => void;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  showMascot?: boolean;
}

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

const LEARN_LINKS: { id: FooterNavDestination; labelKey: UiTranslationKey }[] = [
  { id: 'learn', labelKey: 'footer.link.allLessons' },
  { id: 'dashboard', labelKey: 'footer.link.dashboard' },
  { id: 'vocab', labelKey: 'footer.link.vocabDeck' },
  { id: 'dictionary', labelKey: 'footer.link.dictionary' },
  { id: 'profile', labelKey: 'footer.link.profileProgress' },
];

interface WorldModeLink {
  id: FooterNavDestination;
  label: string;
  subKey: UiTranslationKey;
}

const WORLD_MODE_LINKS: WorldModeLink[] = [
  { id: 'town', label: 'Meowland', subKey: 'footer.sub.town' },
  { id: 'talk', label: 'Meowchat', subKey: 'footer.sub.talk' },
  { id: 'detective', label: 'Meowsleuth', subKey: 'footer.sub.detective' },
  { id: 'alphabet', label: 'Meowbloxy', subKey: 'footer.sub.alphabet' },
  { id: 'multiplayer', label: 'Meowhub', subKey: 'footer.sub.multiplayer' },
  { id: 'lab', label: 'Meowlab', subKey: 'footer.sub.lab' },
  { id: 'cinema', label: 'Meowscreeny', subKey: 'footer.sub.cinema' },
  { id: 'gambit', label: 'Meowclawy', subKey: 'footer.sub.gambit' },
  { id: 'meowthon', label: 'Meowthon', subKey: 'footer.sub.meowthon' },
  { id: 'puzzles', label: 'Meowphysics', subKey: 'footer.sub.puzzles' },
];

export const SiteFooter: React.FC<SiteFooterProps> = ({
  variant = 'app',
  onOpenLegalDoc,
  onOpenTariffs,
  onOpenLanding,
  onNavigate,
  onOpenAccountSync,
  reducedMotion = false,
  staticSceneMode = false,
  showMascot = true,
}) => {
  const { t } = useI18n();
  const clientBuildInfo = getClientBuildInfo();
  const currentYear = new Date().getFullYear();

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
      className={`relative overflow-x-clip border-t-2 border-[#6ED3A7] bg-[#0f1419] text-slate-300 ${
        variant === 'app' ? 'mt-16 sm:mt-24 pb-20 md:pb-4' : 'mt-0 pb-6 md:pb-4'
      }`}
    >
      {showMascot && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative pointer-events-none">
          <div className="pointer-events-none absolute -top-[68px] sm:-top-[110px] left-3 sm:left-6 z-20">
            <FooterCatPerched3D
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.2fr_0.75fr_1.3fr_0.85fr] gap-8 lg:gap-9">
          {/* Column 1: Brand */}
          <div data-testid="footer-brand-block" className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <CatBrandMark className="w-7 h-7 shrink-0" />
              <span className="font-display font-semibold text-lg tracking-tight text-white whitespace-nowrap">
                Catenglish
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
                className={`w-full md:w-auto h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 leading-none whitespace-nowrap box-border transition-colors cursor-pointer ${focusRingClass}`}
              >
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('footer.ctaWarmup')}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1.5 pt-1">
              <nav aria-label={t('footer.navAriaSocial')} className="flex flex-wrap items-center gap-2">
                <a
                  href={OFFICIAL_X_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-x"
                  className={`h-9 px-2.5 -ml-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white leading-none whitespace-nowrap box-border transition-colors ${focusRingClass}`}
                >
                  <XIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('footer.social.x')}</span>
                </a>
                <a
                  href={OFFICIAL_THREADS_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-threads"
                  className={`h-9 px-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white leading-none whitespace-nowrap box-border transition-colors ${focusRingClass}`}
                >
                  <ThreadsIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('footer.social.threads')}</span>
                </a>
                <a
                  href={OFFICIAL_TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-telegram"
                  aria-label={t('legal.telegramChannel')}
                  className={`h-9 px-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white leading-none whitespace-nowrap box-border transition-colors ${focusRingClass}`}
                >
                  <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Telegram</span>
                </a>
                <a
                  href={OFFICIAL_YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-youtube"
                  aria-label={t('legal.youtubeChannel')}
                  className={`h-9 px-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white leading-none whitespace-nowrap box-border transition-colors ${focusRingClass}`}
                >
                  <Youtube className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>YouTube</span>
                </a>
              </nav>
              <div>
                <a
                  href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
                  data-testid="footer-support-email"
                  className={`h-9 px-2.5 -ml-2.5 text-sm font-medium text-[#6ED3A7] hover:text-emerald-200 inline-flex items-center gap-1.5 leading-none whitespace-nowrap box-border transition-colors ${focusRingClass}`}
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{LEGAL_SUPPORT_CONFIG.supportEmail}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Learn */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colLearn')}
            </h2>
            <ul className="space-y-2">
              {LEARN_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNavAction(link.id)}
                    className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
                  >
                    {t(link.labelKey)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Games */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colWorlds')}
            </h2>
            <ul className="space-y-3">
              {WORLD_MODE_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => handleNavAction(link.id)}
                    className={`group text-left transition-colors cursor-pointer block ${focusRingClass}`}
                  >
                    <span className="text-[15px] font-medium text-slate-300 group-hover:text-white transition-colors block leading-snug">
                      {link.label}
                    </span>
                    <span className="text-xs text-slate-500 group-hover:text-slate-400 transition-colors block leading-tight mt-0.5">
                      {t(link.subKey)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Support */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400 mb-4">
              {t('footer.colHelpLegal')}
            </h2>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  data-testid="footer-landing-link"
                  onClick={() => handleNavAction('warmup')}
                  className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
                >
                  {t('footer.link.landing')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTariffs}
                  className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
                >
                  {t('footer.tariffsRub')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-testid="footer-privacy-btn"
                  onClick={() => onOpenLegalDoc('privacy')}
                  className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer text-left flex items-center justify-start ${focusRingClass}`}
                >
                  {t('footer.privacy')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-testid="footer-terms-btn"
                  onClick={() => onOpenLegalDoc('terms')}
                  className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer text-left flex items-center justify-start ${focusRingClass}`}
                >
                  {t('footer.terms')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegalDoc('support')}
                  className={`text-[15px] font-medium text-slate-300 hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
                >
                  {t('footer.support')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  data-testid="footer-design-system-link"
                  onClick={() => handleNavAction('design-system')}
                  className={`text-[15px] font-semibold text-[#6ED3A7] hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${focusRingClass}`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Design System</span>
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom hairline bar with copyright, Platega moderation code, sync & build badge */}
        <div className="mt-10 sm:mt-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>
              {t('footer.copyright', { year: String(currentYear) })}
            </span>
            {PLATEGA_MODERATION_CODE && (
              <span
                data-testid="footer-moderation-code"
                className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-400 font-mono text-[11px]"
              >
                {PLATEGA_MODERATION_CODE}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onOpenAccountSync && (
              <button
                type="button"
                onClick={onOpenAccountSync}
                className={`hover:text-white transition-colors cursor-pointer ${focusRingClass}`}
              >
                {t('common.syncNow')}
              </button>
            )}
            <span
              data-testid="footer-build-badge"
              className="px-2.5 py-1 rounded-full bg-slate-800/90 border border-slate-700/60 text-slate-300 font-mono text-[11px] tabular-nums"
            >
              {formatBuildBadgeLabel(clientBuildInfo)}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

