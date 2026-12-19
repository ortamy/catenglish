import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { LESSONS_12 } from '../data/lessons12.ts';
import { getClientBuildInfo } from '../config/buildInfo.ts';
import {
  GAME_MODES,
  getGameModeProgressSummary,
  getGameModeSpec,
} from './gamesCatalog.ts';
import {
  clearRecordedProductEvents,
  getRecordedProductEvents,
  trackProductEvent,
} from './productAnalytics.ts';
import {
  createInitialProgress,
  hasCompletedFirstLearningAction,
} from './progressEngine.ts';
import { FIRST_60S_PROMPTS_BY_LEVEL } from './retentionEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('hasCompletedFirstLearningAction distinguishes fresh guest state from first win', () => {
  const fresh = createInitialProgress('teens', '2026-12-17');
  assert.equal(hasCompletedFirstLearningAction(fresh), false);

  const skippedWarmup = {
    ...fresh,
    first60sOnboarding: {
      completed: true,
      calibratedLevel: 'A1' as const,
      selectedPromptsCount: 0,
      completedAtIso: '2026-12-17T00:00:00.000Z',
      skipped: true,
      rewardClaimed: false,
      rewardCoinsAwarded: 0,
    },
  };
  assert.equal(hasCompletedFirstLearningAction(skippedWarmup), false);

  const completedWarmup = {
    ...fresh,
    first60sOnboarding: {
      completed: true,
      calibratedLevel: 'A1' as const,
      selectedPromptsCount: 2,
      completedAtIso: '2026-12-17T00:01:00.000Z',
      skipped: false,
      rewardClaimed: true,
      rewardCoinsAwarded: 25,
    },
  };
  assert.equal(hasCompletedFirstLearningAction(completedWarmup), true);

  const withLesson = {
    ...fresh,
    lessonRecords: {
      'basic-structure': {
        lessonId: 'basic-structure',
        bestAccuracy: 100,
        firstAttemptAccuracy: 100,
        xpAwarded: true,
        lastCompletedAt: '2026-12-17T00:02:00.000Z',
        attempts: 1,
        bestTimeSec: 45,
        completedCount: 1,
        tracksCompleted: ['teens'] as ('kids' | 'teens' | 'adults')[],
        needsReview: false,
      },
    },
  };
  assert.equal(hasCompletedFirstLearningAction(withLesson), true);
});

test('all 8 game modes preserve fun names with plain-language taglines and zero-free fresh summaries', () => {
  const expectedTitles = [
    'Meowland',
    'PurrChat',
    'Meowhub',
    'Tinkerdeny',
    'Sleuthpawy',
    'Meowbloxy',
    'Meowscreeny',
    'Meowclawy',
  ];
  assert.deepEqual(
    GAME_MODES.map((m) => m.title),
    expectedTitles
  );

  assert.equal(
    getGameModeSpec('town').tagline,
    'Move the cat with English voice or text commands.'
  );
  assert.equal(
    getGameModeSpec('talk').tagline,
    'Chat tasks that turn into actions.'
  );
  assert.equal(
    getGameModeSpec('detective').tagline,
    'Decode words by roots and clues.'
  );

  const fresh = createInitialProgress('teens', '2026-12-17');
  for (const mode of GAME_MODES) {
    assert.ok(mode.tagline.trim().length > 10, `${mode.title} has a plain-language tagline`);
    const summary = getGameModeProgressSummary(mode.id, fresh);
    assert.ok(
      !/^0\b|\b0\s*\/|\b0\s+(runs|watched|solved|explored)/i.test(summary),
      `${mode.title} summary should not show demotivating zero progress: "${summary}"`
    );
  }
});

test('first A1 warm-up and initial A1 lesson tasks provide Russian prompt hints when scaffolding allows', () => {
  const a1Prompts = FIRST_60S_PROMPTS_BY_LEVEL.A1;
  assert.equal(a1Prompts.length, 3);
  assert.equal(a1Prompts[0].id, 'f60-a1-in-on');
  for (const prompt of a1Prompts) {
    assert.ok(
      prompt.ruPromptHint && prompt.ruPromptHint.trim().length > 8,
      `Prompt ${prompt.id} should include ruPromptHint`
    );
  }

  const inOnLesson = LESSONS_12.find((l) => l.id === 'in-on-at');
  assert.ok(inOnLesson, 'in-on-at lesson exists');
  const firstInOnExercise = inOnLesson.exercises[0];
  assert.ok(
    firstInOnExercise.ruPromptHint && firstInOnExercise.ruPromptHint.trim().length > 5,
    'First A1 in-on-at exercise includes ruPromptHint'
  );

  const buildSentenceLesson = LESSONS_12.find((l) => l.id === 'build-a-sentence');
  assert.ok(buildSentenceLesson, 'build-a-sentence lesson exists');
  assert.ok(
    buildSentenceLesson.exercises[0].ruPromptHint &&
      buildSentenceLesson.exercises[0].ruPromptHint.trim().length > 5,
    'First A1 build-a-sentence exercise includes ruPromptHint'
  );
});

test('first-party funnel analytics emits required events with version, commit, and UTM source without external vendors', () => {
  clearRecordedProductEvents();
  const prevWindow = (globalThis as unknown as { window?: unknown }).window;
  const dispatched: unknown[] = [];
  const storageMap = new Map<string, string>();

  (globalThis as unknown as { window: unknown }).window = {
    location: { search: '?utm_source=telegram_launch' },
    sessionStorage: {
      getItem: (k: string) => storageMap.get(k) ?? null,
      setItem: (k: string, v: string) => storageMap.set(k, v),
    },
    dispatchEvent: (ev: { detail?: unknown }) => {
      dispatched.push(ev.detail);
      return true;
    },
    __CATENGLISH_ANALYTICS__: [] as unknown[],
  };

  try {
    const build = getClientBuildInfo();
    const eventNames = [
      'warmup_started',
      'warmup_completed',
      'first_lesson_started',
      'first_lesson_completed',
      'signup_after_success',
    ] as const;

    for (const name of eventNames) {
      trackProductEvent(name, { step: name });
    }

    const events = getRecordedProductEvents();
    assert.equal(events.length, 5);
    assert.deepEqual(
      events.map((e) => e.name),
      [...eventNames]
    );
    for (const ev of events) {
      assert.equal(ev.utmSource, 'telegram_launch');
      assert.equal(ev.version, build.version);
      assert.equal(ev.commit, build.commit);
    }
    assert.equal(dispatched.length, 5);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
    }
    clearRecordedProductEvents();
  }
});

test('UI source contracts: first-screen packaging, IN vs ON hero warm-up, referral gating, age outcomes, and A1 hints stay intact', () => {
  const landingSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LandingView.tsx'),
    'utf8'
  );
  assert.ok(landingSrc.includes('<First60sExperience'));
  assert.ok(landingSrc.includes('variant="hero"'));
  assert.ok(landingSrc.includes('LANDING_MODE_TEASERS'));
  assert.ok(landingSrc.includes('Physics Puzzles'));
  assert.ok(landingSrc.includes('DASHBOARD_LESSON_STUBS'));
  assert.ok(!landingSrc.includes('landing-hero-explore-town'));
  assert.ok(!landingSrc.includes('landing-header-games'));
  assert.ok(!landingSrc.includes('HeroCatWorldCanvas'));
  assert.ok(!landingSrc.includes('ScrollPeekingCatWidget'));

  const first60sSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/First60sExperience.tsx'),
    'utf8'
  );
  assert.ok(first60sSrc.includes('first60s-ru-hint'));
  assert.ok(first60sSrc.includes('first60s-slowmo-toggle'));
  assert.ok(first60sSrc.includes("t('footer.ctaWarmup')"));
  assert.ok(first60sSrc.includes("t('landing.skipToDashboard')"));
  assert.ok(first60sSrc.includes("trackProductEvent('warmup_started'"));
  assert.ok(first60sSrc.includes("trackProductEvent('warmup_completed'"));

  const quickSetupSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/QuickSetupFlow.tsx'),
    'utf8'
  );
  assert.ok(quickSetupSrc.includes('dashboard-onboarding-card'));
  assert.ok(quickSetupSrc.includes("label: 'Kids · 6–11'"));
  assert.ok(quickSetupSrc.includes("label: 'Teens · 12–17'"));
  assert.ok(quickSetupSrc.includes("label: 'Adults · 18+'"));
  assert.ok(quickSetupSrc.includes('outcome:'));
  assert.ok(quickSetupSrc.includes("t('dashboard.skipForNow')"));

  const dashboardSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
    'utf8'
  );
  assert.ok(dashboardSrc.includes('dashboard-invite-teaser'));
  assert.ok(!dashboardSrc.includes('<SocialGrowthCard'));
  assert.ok(!dashboardSrc.includes('copy-referral-link-btn'));
  assert.ok(!dashboardSrc.includes('dashboard-onboarding-card'));
  assert.ok(dashboardSrc.includes('!hasFirstAction'));

  const topNavSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'),
    'utf8'
  );
  assert.ok(topNavSrc.includes("t('nav.dayOneStart')"));
  assert.ok(topNavSrc.includes("t('nav.starterBadge')"));

  const lessonPlayerSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LessonPlayer.tsx'),
    'utf8'
  );
  assert.ok(lessonPlayerSrc.includes('lesson-first-a1-ru-hint'));
  assert.ok(lessonPlayerSrc.includes("lesson.estimatedLevel === 'A1'"));

  const appSrc = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("trackProductEvent('first_lesson_started'"));
  assert.ok(appSrc.includes("trackProductEvent('first_lesson_completed'"));
  assert.ok(appSrc.includes("trackProductEvent('signup_after_success'"));
});
