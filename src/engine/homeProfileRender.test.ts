import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LazyMotion, domAnimation } from 'motion/react';
import { DashboardView } from '../components/DashboardView';
import { ProfileView } from '../components/ProfileView';
import { I18nProvider } from '../context/I18nContext';
import { createInitialProgress } from './progressEngine';

const noop = () => {};
const render = (node: React.ReactElement, locale: 'en' | 'ru' | 'es' = 'en') =>
  renderToStaticMarkup(createElement(I18nProvider, { locale, scaffoldingMode: 'guided', children:
    createElement(LazyMotion, { features: domAnimation, children: node }) }));

test('fresh guest home renders a learning action and localized guide before optional signup; no detailed analytics', () => {
  for (const locale of ['en', 'ru', 'es'] as const) {
    const html = render(createElement(DashboardView, {
      progress: createInitialProgress(), onStartLesson: noop, onOpenLessonsAtLevel: noop,
      onSelectTab: noop, onOpenVocabDeck: noop, onSetDailyGoal: noop, onSpeak: noop,
      onReplayFirst60s: noop, onReopenOnboarding: noop, onOpenAccountSync: noop,
    }), locale);
    assert.ok(html.includes('dashboard-start-guide'));
    assert.ok(html.includes('dashboard-primary-cta'));
    assert.ok(html.includes('dashboard-reopen-onboarding'));
    assert.ok(html.includes('dashboard-replay-first60s'));
    assert.ok(html.includes('dashboard-open-profile-analytics'));
    assert.ok(!html.includes('dashboard-stat-streak'));
    assert.ok(!html.includes('dashboard-accordion-diary'));
    assert.ok(!html.includes('dashboard-invite-teaser'));
    if (html.includes('dashboard-auth-prompt')) {
      assert.ok(html.indexOf('dashboard-primary-cta') < html.indexOf('dashboard-auth-prompt'));
    }
    assert.ok(!html.includes('dashboard.startGuideTitle'));
  }
});

test('a new guest Profile exposes account access and actual zero-data analytics without a second dashboard', () => {
  const html = render(createElement(ProfileView, {
    progress: createInitialProgress(), guestNickname: 'Guest Cat', onChangeGuestNickname: noop,
    onUpdateProfileTitle: noop, onUpdateProfileBio: noop,
    onStartLesson: noop, onOpenLessonsAtLevel: noop, onResolveReviewItem: noop,
    onSelectTab: noop, onOpenVocabDeck: noop, onOpenAccountSync: noop, onSetDailyGoal: noop,
  }));
  for (const id of ['profile-create-account-btn', 'profile-login-btn', 'profile-progress-overview',
    'dashboard-stat-streak', 'dashboard-stat-vocab', 'dashboard-accordion-diary']) {
    assert.ok(html.includes(id), id);
  }
  assert.ok(!html.includes('dashboard-start-guide'));
  assert.ok(html.includes('0 / 60 XP') || html.includes('0 / 30 XP') || html.includes('0 / 100 XP'));
});
