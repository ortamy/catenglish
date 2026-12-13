import React, { useEffect, useState } from 'react';
import { Check, Copy, FileText, LifeBuoy, Mail, Shield, X } from 'lucide-react';
import {
  LEGAL_SUPPORT_CONFIG,
  PLATEGA_MODERATION_CODE,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_USE_SECTIONS,
} from '../config/legalAndModerationConfig';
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
  const [copiedEmail, setCopiedEmail] = useState(false);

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

  if (!isOpen) return null;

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
    <div
      data-testid="legal-docs-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Catenglish legal documents and direct support"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {activeTab === 'privacy'
                ? 'Политика конфиденциальности · Privacy Policy'
                : activeTab === 'terms'
                  ? 'Пользовательское соглашение · Terms of Use'
                  : 'Служба поддержки · Direct Support'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {LEGAL_SUPPORT_CONFIG.projectName} · Effective {LEGAL_SUPPORT_CONFIG.effectiveDate}
              {PLATEGA_MODERATION_CODE ? ` · ${PLATEGA_MODERATION_CODE}` : ''}
            </p>
          </div>
          <button
            type="button"
            data-testid="legal-modal-close-btn"
            onClick={onClose}
            aria-label="Close legal and support modal"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div
            role="tablist"
            aria-label="Legal and support sections"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'privacy'}
              data-testid="legal-tab-privacy"
              onClick={() => onChangeTab('privacy')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'privacy'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-emerald-600" />
              <span>Privacy Policy</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'terms'}
              data-testid="legal-tab-terms"
              onClick={() => onChangeTab('terms')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'terms'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Terms of Use</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'support'}
              data-testid="legal-tab-support"
              onClick={() => onChangeTab('support')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'support'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LifeBuoy className="w-3.5 h-3.5 text-emerald-600" />
              <span>Direct Support</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {activeTab === 'support' ? (
            <div data-testid="legal-support-content" className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Direct Support Contact (Email)
                </p>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {showRussian
                    ? 'По всем вопросам оплаты, возвратов, восстановления покупок или работы уроков пишите напрямую в службу поддержки Catenglish (без групповых чатов и ботов):'
                    : 'For receipt inquiries, refund requests, account sync help, or technical issues, contact Catenglish direct support directly via email:'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`mailto:${LEGAL_SUPPORT_CONFIG.supportEmail}`}
                    data-testid="legal-support-mailto"
                    className="min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Mail className="w-4 h-4 text-emerald-300" />
                    <span>{LEGAL_SUPPORT_CONFIG.supportEmail}</span>
                  </a>
                  <button
                    type="button"
                    data-testid="legal-support-copy-btn"
                    onClick={handleCopyEmail}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy email</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-slate-600">
                  {showRussian
                    ? LEGAL_SUPPORT_CONFIG.supportHoursRu
                    : LEGAL_SUPPORT_CONFIG.supportHours}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-xs text-slate-600 leading-relaxed">
                <p className="font-bold text-slate-900">
                  {showRussian
                    ? 'Что указать в обращении по оплате'
                    : 'What to include for billing inquiries'}
                </p>
                <p>
                  {showRussian
                    ? 'Укажите email, на который оформлялась заявка, ID заказа (например, CAT-...) и дату обращения. Максимальная сумма любой разовой операции на сайте — 10 000 RUB.'
                    : 'Please include your receipt email, Order ID (e.g. CAT-...), and a brief summary. Every single transaction on Catenglish is strictly capped at 10,000 RUB.'}
                </p>
                {PLATEGA_MODERATION_CODE && (
                  <p className="font-mono text-slate-800 pt-1">
                    Moderation verification code: <strong>{PLATEGA_MODERATION_CODE}</strong>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div data-testid={`legal-${activeTab}-content`} className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800">
                  {LEGAL_SUPPORT_CONFIG.operatorNoticeRu}
                </p>
                <p>{LEGAL_SUPPORT_CONFIG.operatorNoticeEn}</p>
              </div>

              {sections.map((section) => (
                <section
                  key={section.headingEn}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    {section.headingRu} / {section.headingEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {section.bodyRu}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed border-t border-slate-100 pt-2">
                    {section.bodyEn}
                  </p>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs text-slate-500 shrink-0">
          <span className="truncate">
            Support: {LEGAL_SUPPORT_CONFIG.supportEmail}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
