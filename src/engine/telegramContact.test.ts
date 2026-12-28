import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LazyMotion, domAnimation } from 'motion/react';
import { SiteFooter } from '../components/SiteFooter';
import { LegalDocsModal } from '../components/LegalDocsModal';
import { LandingView } from '../components/LandingView';
import { ProfileView } from '../components/ProfileView';
import { I18nProvider } from '../context/I18nContext';
import { createInitialProgress } from './progressEngine';
import { OFFICIAL_GITHUB_REPO_URL, OFFICIAL_TELEGRAM_CHANNEL_URL, OFFICIAL_YOUTUBE_CHANNEL_URL } from '../config/legalAndModerationConfig';
import { OFFICIAL_THREADS_PROFILE_URL, OFFICIAL_X_PROFILE_URL } from './socialGrowthEngine';

const noop = () => {};
const footerProps = { onOpenLegalDoc: noop, onOpenTariffs: noop, showMascot: false };
const channels = [
  ['telegram', OFFICIAL_TELEGRAM_CHANNEL_URL],
  ['youtube', OFFICIAL_YOUTUBE_CHANNEL_URL],
  ['github', OFFICIAL_GITHUB_REPO_URL],
  ['x', OFFICIAL_X_PROFILE_URL],
  ['threads', OFFICIAL_THREADS_PROFILE_URL],
] as const;

function assertLinks(markup: string, prefix: string) {
  for (const [id, href] of channels) {
    assert.ok(markup.includes(`href="${href}" target="_blank" rel="noopener noreferrer" data-testid="${prefix}-${id}"`), `${prefix} ${id}`);
  }
}

const render = (node: React.ReactElement, locale: 'en' | 'ru' | 'es' = 'en') =>
  renderToStaticMarkup(React.createElement(I18nProvider, { locale, scaffoldingMode: 'guided', children:
    React.createElement(LazyMotion, { features: domAnimation, children: node }) }));

test('official channels are linked from both landing and app footer with safe external navigation', () => {
  assert.equal(OFFICIAL_TELEGRAM_CHANNEL_URL, 'https://t.me/catenglishtv');
  assert.equal(OFFICIAL_YOUTUBE_CHANNEL_URL, 'https://www.youtube.com/@catenglish_tv');
  assert.equal(OFFICIAL_GITHUB_REPO_URL, 'https://github.com/ortamy/catenglish');
  for (const variant of ['landing', 'app'] as const) {
    const markup = render(React.createElement(SiteFooter, { ...footerProps, variant }));
    assertLinks(markup, 'footer-social');
    assert.match(markup, /footer-support-email/);
  }
});

test('contacts show all channels and retain direct email support in all supported locales', () => {
  for (const [locale, label] of [['en', 'Telegram channel'], ['ru', 'Канал в Telegram'], ['es', 'Canal de Telegram']] as const) {
    const markup = render(React.createElement(LegalDocsModal, {
      isOpen: true, activeTab: 'support', onChangeTab: noop, onClose: noop,
    }), locale);
    assertLinks(markup, 'legal-support');
    assert.ok(markup.includes(label));
    assert.ok(markup.includes('@catenglishtv'));
    assert.ok(markup.includes('@catenglish_tv'));
    assert.match(markup, /mailto:support@catenglish\.app/);
  }
});

test('guest landing and profile headers expose the same five accessible icon links without replacing the learning CTA', () => {
  const landing = render(React.createElement(LandingView, {
    progress: createInitialProgress(), onOpenHome: noop, onMeow: noop, onSpeak: noop,
  }));
  assertLinks(landing, 'landing-header-social');
  assert.ok(landing.includes('landing-hero-cta'));
  const profile = render(React.createElement(ProfileView, {
    progress: createInitialProgress(), guestNickname: 'Guest Cat', onChangeGuestNickname: noop,
    onUpdateProfileTitle: noop, onUpdateProfileBio: noop, onStartLesson: noop,
    onOpenLessonsAtLevel: noop, onResolveReviewItem: noop, onSelectTab: noop,
  }));
  assertLinks(profile, 'profile-header-social');
  assert.ok(profile.includes('profile-display-name'));
});
