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

test('top stack order: Save Progress first, then Study Dashboard header, then Refer & Earn, then the main lesson card', () => {
  const authAt = returnSource.indexOf('{authPromptSection}');
  const headerAt = returnSource.indexOf('dashboard-replay-first60s');
  const earnAt = returnSource.indexOf('dashboard-invite-teaser');
  // The CTA itself lives in the primaryLessonCard definition; its render site follows the top stack.
  const cardAt = returnSource.indexOf('primaryLessonCard(');

  assert.ok(authAt > -1, 'auth prompt is rendered in the return tree');
  assert.ok(headerAt > authAt, 'dashboard header follows the auth prompt');
  assert.ok(earnAt > headerAt, 'Refer & Earn follows the dashboard header');
  assert.ok(cardAt > earnAt, 'main lesson card follows the top stack');
});

test('exactly one main lesson CTA exists and the primary lesson card has a single button', () => {
  assert.equal(countOccurrences(dashboardSource, 'dashboard-primary-cta'), 1);

  const cardSegment = dashboardSource.slice(
    dashboardSource.indexOf('const primaryLessonCard'),
    dashboardSource.indexOf('const dailyGoalCard')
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

test('secondary blocks (Quick Launch, Recommended, spatial quiz, routine/CEFR, diary) render only inside the closed-by-default More accordion', () => {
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
    'dashboard-profile-analytics-card',
    'dashboard-accordion-diary',
  ]) {
    const at = returnSource.indexOf(testId);
    assert.ok(at > panelAt, `${testId} is rendered after (inside) the More panel`);
  }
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

test('Refer & Earn banner supports auto-hide timer with bottom progress bar and pause controls', () => {
  assert.ok(dashboardSource.includes('dashboard-earn-card-progress'), 'progress bar element exists');
  assert.ok(dashboardSource.includes('earnCardTimeRemaining'), 'time remaining timer state exists');
  assert.ok(dashboardSource.includes('earnCardPaused'), 'pause state exists');
  assert.ok(dashboardSource.includes('visibilityState'), 'visibility check is supported');
});

