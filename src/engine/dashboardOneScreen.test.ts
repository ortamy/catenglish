import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const WORKSPACE_ROOT = process.cwd();

const dashboardSource = fs.readFileSync(
  path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
  'utf8'
);

// Everything rendered by the dashboard return (definitions above it use the same testids).
const returnSource = dashboardSource.slice(dashboardSource.indexOf('data-testid="dashboard-view"'));

const countOccurrences = (haystack: string, needle: string) => haystack.split(needle).length - 1;

test('action-first start: dashboard header and main lesson precede optional promo banners', () => {
  const bannersAt = returnSource.indexOf('dashboard-top-banners');
  const authAt = returnSource.indexOf('{authPromptSection}');
  const earnAt = returnSource.indexOf('dashboard-invite-teaser');
  const headerAt = returnSource.indexOf('dashboard-replay-first60s');
  // The CTA itself lives in the primaryLessonCard definition; its render site follows the top stack.
  const cardAt = returnSource.indexOf('primaryLessonCard(');

  assert.ok(bannersAt > cardAt, 'optional promo stack follows the main learning action');
  assert.ok(authAt > bannersAt, 'auth prompt lives inside unified top banner stack');
  assert.ok(earnAt > authAt, 'Refer & Earn lives inside unified top banner stack');
  assert.ok(headerAt > -1 && headerAt < cardAt, 'onboarding controls precede the main lesson');
  assert.ok(returnSource.indexOf('dashboard-start-guide') > cardAt, 'first-time action guide follows the main lesson');
  assert.ok(cardAt > headerAt, 'main lesson card follows the header');
});

test('exactly one main lesson CTA exists and the primary lesson card has a single button', () => {
  assert.equal(countOccurrences(dashboardSource, 'dashboard-primary-cta'), 1);

  const cardSegment = dashboardSource.slice(
    dashboardSource.indexOf('const primaryLessonCard'),
    dashboardSource.indexOf('const quickSessionSection')
  );
  assert.equal(countOccurrences(cardSegment, '<button'), 1);
  assert.equal(cardSegment.includes('dashboard-hero-alphabet'), false);
});

test('thin quick-link row has Games, Lessons, Word Deck in order, before the More accordion', () => {
  // The row is a pre-built section variable: order is checked in its definition,
  // and its render site in the return tree must precede the More toggle.
  const gamesAt = dashboardSource.indexOf('dashboard-quick-link-games');
  const lessonsAt = dashboardSource.indexOf('dashboard-quick-link-lessons');
  const deckAt = dashboardSource.indexOf('dashboard-quick-link-deck');

  assert.ok(gamesAt > -1 && lessonsAt > gamesAt && deckAt > lessonsAt, 'quick links keep Games/Lessons/Deck order');
  assert.ok(
    returnSource.indexOf('{quickLinksRow}') > -1 &&
      returnSource.indexOf('{quickLinksRow}') < returnSource.indexOf('dashboard-more-toggle'),
    'quick-link row renders before the More accordion'
  );
});

test('secondary practice blocks (Quick Launch, Recommended, spatial quiz, routine) render only inside the closed-by-default More accordion', () => {
  assert.ok(
    dashboardSource.includes('useState(false)') && dashboardSource.includes('const [showMoreDashboard, setShowMoreDashboard] = useState(false)'),
    'More accordion starts closed'
  );

  const panelAt = returnSource.indexOf('dashboard-more-panel');
  assert.ok(panelAt > -1, 'More panel exists in the return tree');

  // Quick Launch is a pre-built section variable: its render site must sit inside the panel.
  assert.ok(dashboardSource.includes('data-testid="dashboard-quick-launch"'), 'Quick Launch section is preserved');
  assert.ok(returnSource.indexOf('{quickLaunchSection}') > panelAt, 'Quick Launch renders inside the More panel');

  for (const testId of [
    'recommended-for-you-section',
    'dashboard-spatial-quiz',
  ]) {
    const at = returnSource.indexOf(testId);
    assert.ok(at > panelAt, `${testId} is rendered after (inside) the More panel`);
  }
});

test('profile is the canonical learning analytics surface and is reachable directly from home', () => {
  const profileSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/components/ProfileView.tsx'), 'utf8');
  assert.ok(returnSource.indexOf('dashboard-profile-analytics-card') < returnSource.indexOf('dashboard-more-toggle'));
  assert.ok(returnSource.includes("onClick={() => onSelectTab('profile')}"));
  for (const id of ['dashboard-stat-lessons', 'dashboard-stat-streak', 'dashboard-stat-vocab', 'dashboard-stat-detective', 'dashboard-accordion-diary']) {
    assert.ok(!dashboardSource.includes(id), id + ' must not be duplicated on home');
    assert.ok(profileSource.includes(id), id + ' remains accessible in Profile');
  }
  assert.ok(profileSource.includes('profile-progress-overview'));
  const topNavSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'), 'utf8');
  assert.ok(topNavSource.includes("handleNavClick(item.id === 'progress' ? 'profile' : item.id)"));
});

test('top-stack controls and motion contracts are preserved', () => {
  for (const testId of [
    'dashboard-create-account-btn',
    'dashboard-login-btn',
    'dashboard-dismiss-auth-prompt-btn',
    'dashboard-replay-first60s',
    'dashboard-reopen-onboarding',
    'dashboard-dismiss-earn-card-btn',
    'dashboard-open-invite-btn',
  ]) {
    assert.ok(dashboardSource.includes(testId), `${testId} is preserved`);
  }
  assert.ok(dashboardSource.includes('QUIET_VIEW_PRESET'), 'quiet-motion preset is preserved');
  assert.ok(dashboardSource.includes('showMoreDashboard &&'), 'secondary panel is conditionally rendered');
});

test('More/Less labels exist in en, ru and es locales; shell gains no direct curriculum import', () => {
  for (const locale of ['en', 'ru', 'es']) {
    const localeSource = fs.readFileSync(
      path.join(WORKSPACE_ROOT, `src/i18n/locales/${locale}.ts`),
      'utf8'
    );
    assert.ok(localeSource.includes("'dashboard.more':"), `${locale} has dashboard.more`);
    assert.ok(localeSource.includes("'dashboard.less':"), `${locale} has dashboard.less`);
  }
  assert.equal(dashboardSource.includes("from '../data/curriculum'"), false);
});

test('Dashboard promo banners use unified top stack, 30s countdown bars, kids guard, and next-day cooldown', () => {
  assert.ok(dashboardSource.includes('PromoBannerStack'), 'renders unified PromoBannerStack');
  assert.ok(dashboardSource.includes('PromoCountdownBar'), 'renders 30s countdown bar');
  assert.ok(dashboardSource.includes('bannerId="dashboard-auth"'), 'auth prompt has countdown bar');
  assert.ok(dashboardSource.includes('bannerId="dashboard-earn"'), 'earn banner has countdown bar');
  assert.ok(dashboardSource.includes('resolveDashboardBannerState'), 'uses banner rotation engine');
  assert.ok(dashboardSource.includes('isKidsRestrictedTrack'), 'enforces kids/AgeTrack guard');
  assert.ok(dashboardSource.includes('recordEarnBannerDismissed'), 'persists next-day dismiss cooldown');
  assert.ok(dashboardSource.includes('recordAuthPromptDismissed'), 'persists auth prompt cooldown');
  assert.equal(dashboardSource.includes('catenglish_earn_card_dismissed_v1'), false, 'no permanent v1 dismiss flag');
});

