import React from 'react';
import {
  LEGAL_SUPPORT_CONFIG,
  PLATEGA_MODERATION_CODE,
} from '../config/legalAndModerationConfig';
import { useI18n } from '../context/I18nContext';
import type { LegalDocTab } from '../types/platega';

interface SiteFooterProps {
  variant?: 'app' | 'landing';
  onOpenLegalDoc: (tab: LegalDocTab) => void;
  onOpenTariffs: () => void;
  onOpenLanding?: () => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  variant = 'app',
  onOpenLegalDoc,
  onOpenTariffs,
  onOpenLanding,
}) => {
  const { t } = useI18n();

  return (
    <footer
      data-testid={variant === 'landing' ? 'landing-site-footer' : 'app-site-footer'}
      className={`border-t border-slate-200/80 bg-white mt-auto ${
        variant === 'app' ? 'pb-20 md:pb-4' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-display font-bold text-slate-900">{t('brand.name')}</span>
          <span className="text-slate-300">·</span>
          <span>{t('brand.tagline')}</span>
          <span className="text-slate-300">·</span>
          <a
            href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
            data-testid="footer-support-email"
            className="font-semibold text-emerald-700 hover:underline"
          >
            {LEGAL_SUPPORT_CONFIG.supportEmail}
          </a>
          {PLATEGA_MODERATION_CODE && (
            <>
              <span className="text-slate-300">·</span>
              <span
                data-testid="footer-moderation-code"
                className="font-mono font-bold text-slate-800 tracking-wider"
              >
                {PLATEGA_MODERATION_CODE}
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button
            type="button"
            data-testid="footer-tariffs-btn"
            onClick={onOpenTariffs}
            className="min-h-[32px] font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
          >
            {t('footer.tariffsRub')}
          </button>
          <button
            type="button"
            data-testid="footer-privacy-btn"
            onClick={() => onOpenLegalDoc('privacy')}
            className="min-h-[32px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t('footer.privacy')}
          </button>
          <button
            type="button"
            data-testid="footer-terms-btn"
            onClick={() => onOpenLegalDoc('terms')}
            className="min-h-[32px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t('footer.terms')}
          </button>
          <button
            type="button"
            data-testid="footer-support-btn"
            onClick={() => onOpenLegalDoc('support')}
            className="min-h-[32px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t('footer.support')}
          </button>
          {onOpenLanding && (
            <button
              type="button"
              data-testid="app-footer-landing-btn"
              onClick={onOpenLanding}
              className="min-h-[32px] font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
            >
              {t('nav.landingFull')}
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
