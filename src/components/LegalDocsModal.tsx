import React, { useEffect, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { Check, Copy, FileText, LifeBuoy, Mail, Send, Shield, X, Youtube } from 'lucide-react';
import {
  LEGAL_SUPPORT_CONFIG,
  OFFICIAL_TELEGRAM_CHANNEL_URL,
  OFFICIAL_YOUTUBE_CHANNEL_URL,
  PLATEGA_MODERATION_CODE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_USE_SECTIONS,
} from '../config/legalAndModerationConfig';
import { useI18n } from '../context/I18nContext';
import { QUIET_BACKDROP_PRESET, QUIET_DIALOG_PRESET } from '../engine/quietMotion';
import type { LegalDocTab } from '../types/platega';

interface LegalDocsModalProps {
  isOpen: boolean;
  activeTab: LegalDocTab;
  showRussian?: boolean;
  onChangeTab: (tab: LegalDocTab) => void;
  onClose: () => void;
}

export const LegalDocsModal: React.FC<LegalDocsModalProps> = ({
  isOpen,
  activeTab,
  showRussian = false,
  onChangeTab,
  onClose,
}) => {
  const { t, locale } = useI18n();
  const [copiedEmail, setCopiedEmail] = useState(false);
  const effectiveRu = showRussian || locale === 'ru';

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sections =
    activeTab === 'privacy' ? PRIVACY_POLICY_SECTIONS : TERMS_OF_USE_SECTIONS;

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(LEGAL_SUPPORT_CONFIG.supportEmail)
        .then(() => {
          setCopiedEmail(true);
          setTimeout(() => setCopiedEmail(false), 2000);
        })
        .catch(() => {});
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          key="legal-docs-modal-backdrop"
          data-testid="legal-docs-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Catenglish legal documents and direct support"
          {...QUIET_BACKDROP_PRESET}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center"
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) {
              onClose();
            }
          }}
        >
          <m.div
            key="legal-docs-modal-panel"
            {...QUIET_DIALOG_PRESET}
            className="w-full max-w-2xl max-h-full rounded-2xl bg-white dark:bg-[var(--surface-card)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-2xl flex flex-col overflow-hidden"
          >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-[var(--text-primary)]">
              {activeTab === 'privacy'
                ? t('legal.privacyTitle')
                : activeTab === 'terms'
                  ? t('legal.termsTitle')
                  : t('legal.supportTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] mt-0.5">
              {LEGAL_SUPPORT_CONFIG.projectName} · Effective {LEGAL_SUPPORT_CONFIG.effectiveDate}
              {PLATEGA_MODERATION_CODE ? ` · ${PLATEGA_MODERATION_CODE}` : ''}
            </p>
          </div>
          <button
            type="button"
            data-testid="legal-modal-close-btn"
            onClick={onClose}
            aria-label="Close legal and support modal"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-slate-100 dark:border-[var(--border-subtle)] bg-slate-50/70 dark:bg-[var(--surface-subtle)] shrink-0">
          <div
            role="tablist"
            aria-label="Legal and support sections"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-[var(--surface-muted)] rounded-xl border border-slate-200 dark:border-[var(--border-hairline)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'privacy'}
              data-testid="legal-tab-privacy"
              onClick={() => onChangeTab('privacy')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'privacy'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('footer.privacy')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'terms'}
              data-testid="legal-tab-terms"
              onClick={() => onChangeTab('terms')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'terms'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('footer.terms')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'support'}
              data-testid="legal-tab-support"
              onClick={() => onChangeTab('support')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'support'
                  ? 'bg-white dark:bg-[var(--surface-card)] text-slate-900 dark:text-[var(--text-primary)] shadow-xs'
                  : 'text-slate-600 dark:text-[var(--text-muted)] hover:text-slate-900 dark:hover:text-[var(--text-primary)]'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('footer.support')}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {activeTab === 'support' ? (
            <div data-testid="legal-support-content" className="space-y-4">
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/40 p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  {t('legal.directSupportHeading')}
                </p>
                <p className="text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                  {t('legal.directSupportIntro')}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
                    data-testid="legal-support-mailto"
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4 text-emerald-300" />
                    <span>{LEGAL_SUPPORT_CONFIG.supportEmail}</span>
                  </a>
                  <button
                    type="button"
                    data-testid="legal-support-copy-btn"
                    onClick={handleCopyEmail}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-xs font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-1.5"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{t('legal.copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>{t('legal.copyEmail')}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-[var(--text-muted)]">
                  {effectiveRu
                    ? LEGAL_SUPPORT_CONFIG.supportHoursRu
                    : LEGAL_SUPPORT_CONFIG.supportHours}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-[var(--text-muted)]">
                  {t('legal.officialChannels')}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={OFFICIAL_TELEGRAM_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="legal-support-telegram"
                    aria-label={t('legal.telegramChannel')}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-sm font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-500"
                  >
                    <Send className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    @catenglishtv
                  </a>
                  <a
                    href={OFFICIAL_YOUTUBE_CHANNEL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="legal-support-youtube"
                    aria-label={t('legal.youtubeChannel')}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] hover:bg-slate-50 dark:hover:bg-[var(--surface-muted)] text-sm font-semibold text-slate-700 dark:text-[var(--text-secondary)] inline-flex items-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-emerald-500"
                  >
                    <Youtube className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    @catenglish_tv
                  </a>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-2 text-xs text-slate-600 dark:text-[var(--text-muted)] leading-relaxed">
                <p className="font-bold text-slate-900 dark:text-[var(--text-primary)]">
                  {t('legal.billingHeading')}
                </p>
                <p>
                  {t('legal.billingBody')}
                </p>
                {PLATEGA_MODERATION_CODE && (
                  <p className="font-mono text-slate-800 dark:text-[var(--text-primary)] pt-1">
                    {t('legal.verificationCode')} <strong>{PLATEGA_MODERATION_CODE}</strong>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div data-testid={`legal-${activeTab}-content`} className="space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] p-3.5 text-xs text-slate-600 dark:text-[var(--text-muted)] space-y-1">
                <p className="font-semibold text-slate-800 dark:text-[var(--text-primary)]">
                  {LEGAL_SUPPORT_CONFIG.operatorNoticeRu}
                </p>
                <p>{LEGAL_SUPPORT_CONFIG.operatorNoticeEn}</p>
              </div>

              {sections.map((section) => (
                <section
                  key={section.headingEn}
                  className="rounded-xl border border-slate-200 dark:border-[var(--border-hairline)] bg-white dark:bg-[var(--surface-card)] p-4 space-y-2"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-[var(--text-primary)]">
                    {section.headingRu} / {section.headingEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-[var(--text-secondary)] leading-relaxed">
                    {section.bodyRu}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-[var(--text-muted)] leading-relaxed border-t border-slate-100 dark:border-[var(--border-subtle)] pt-2">
                    {section.bodyEn}
                  </p>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-[var(--border-hairline)] bg-slate-50 dark:bg-[var(--surface-subtle)] flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-[var(--text-muted)] shrink-0">
          <span className="truncate">
            {t('footer.support')}: {LEGAL_SUPPORT_CONFIG.supportEmail}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-500 text-white text-xs font-semibold shrink-0"
          >
            {t('common.close')}
          </button>
        </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};
