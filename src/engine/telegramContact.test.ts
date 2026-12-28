import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SiteFooter } from '../components/SiteFooter';
import { LegalDocsModal } from '../components/LegalDocsModal';
import { I18nProvider } from '../context/I18nContext';
import { OFFICIAL_TELEGRAM_CHANNEL_URL, OFFICIAL_YOUTUBE_CHANNEL_URL } from '../config/legalAndModerationConfig';

const noop = () => {};
const footerProps = { onOpenLegalDoc: noop, onOpenTariffs: noop, showMascot: false };

test('the official channel is linked from both landing and app footer with safe external navigation', () => {
  assert.equal(OFFICIAL_TELEGRAM_CHANNEL_URL, 'https://t.me/catenglishtv');
  assert.equal(OFFICIAL_YOUTUBE_CHANNEL_URL, 'https://www.youtube.com/@catenglish_tv');
  for (const variant of ['landing', 'app'] as const) {
    const markup = renderToStaticMarkup(React.createElement(SiteFooter, { ...footerProps, variant }));
    assert.match(markup, /href="https:\/\/t\.me\/catenglishtv" target="_blank" rel="noopener noreferrer" data-testid="footer-social-telegram"/);
    assert.match(markup, /href="https:\/\/www\.youtube\.com\/@catenglish_tv" target="_blank" rel="noopener noreferrer" data-testid="footer-social-youtube"/);
    assert.match(markup, /footer-support-email/);
  }
});

test('contacts show the channel, not a replacement for direct email support, in all supported locales', () => {
  for (const [locale, label] of [['en', 'Telegram channel'], ['ru', 'Канал в Telegram'], ['es', 'Canal de Telegram']] as const) {
    const markup = renderToStaticMarkup(React.createElement(I18nProvider, {
      locale, scaffoldingMode: 'guided', children: React.createElement(LegalDocsModal, {
        isOpen: true, activeTab: 'support', onChangeTab: noop, onClose: noop,
      }),
    }));
    assert.match(markup, /href="https:\/\/t\.me\/catenglishtv" target="_blank" rel="noopener noreferrer" data-testid="legal-support-telegram"/);
    assert.ok(markup.includes(label));
    assert.ok(markup.includes('@catenglishtv'));
    assert.ok(markup.includes('@catenglish_tv'));
    assert.match(markup, /href="https:\/\/www\.youtube\.com\/@catenglish_tv" target="_blank" rel="noopener noreferrer" data-testid="legal-support-youtube"/);
    assert.match(markup, /mailto:support@catenglish\.app/);
  }
});
