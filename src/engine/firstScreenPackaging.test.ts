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

test('all 9 game modes preserve fun names with plain-language taglines and zero-free fresh summaries', () => {
  const expectedTitles = [
    'Meowland',
    'Meowchat',
    'Meowhub',
    'Meowlab',
    'Meowsleuth',
    'Meowbloxy',
    'Meowscreeny',
    'Meowclawy',
    'Meowthon',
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

test('UI source contracts: single-focus 3D-only landing, referral gating, age outcomes, and A1 hints stay intact', () => {
  const landingSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LandingView.tsx'),
    'utf8'
  );
  // Single-focus landing with canonical 3D scenes (zero 2D world/character SVG illustrations)
  // AI Studio main updated the hero copy; preserve the explicit visual promise and free start.
  assert.ok(landingSrc.includes('Learn English through 3D cat scenes.'));
  assert.ok(landingSrc.includes('Master real-world vocabulary in 5 minutes a day · No sign-up required'));
  assert.ok(landingSrc.includes('data-testid="landing-hero-cta"'));
  assert.ok(landingSrc.includes('<MeowlandCatParade3D'));
  assert.ok(landingSrc.includes('<FinalCtaCatSketch3D'));
  assert.ok(!landingSrc.includes('size="compact"'));
  assert.ok(landingSrc.includes('<CatStageLazy'));
  assert.ok(landingSrc.includes('frameless={true}'));
  assert.ok(landingSrc.includes('professorAccessories={false}'));
  assert.ok(landingSrc.includes('catPersona="classic"'));
  assert.ok(landingSrc.includes('equippedOutfits={EMPTY_LANDING_OUTFITS}'));
  assert.ok(landingSrc.includes('plainCats={true}'));
  assert.ok(landingSrc.includes('plainCat={true}'));
  assert.ok(landingSrc.includes('preferStatic3DFrame={true}'));
  assert.ok(landingSrc.includes('<IslandChain3D'));
  assert.ok(landingSrc.includes('<GameModePortrait3D'));
  assert.ok(landingSrc.includes('See it. Hear it. Say it.'));
  assert.ok(landingSrc.includes('The cat is in the box'));
  assert.ok(landingSrc.includes('Grow from island to island'));
  assert.ok(landingSrc.includes('Play talks. Games teach.'));
  assert.ok(landingSrc.includes('Five minutes a day is enough to start'));
  assert.ok(landingSrc.includes('Built for two beginnings'));
  assert.ok(landingSrc.includes('Your cat is already running'));
  assert.ok(landingSrc.includes('<SiteFooter'));
  assert.ok(landingSrc.includes('variant="landing"'));

  // Final CTA closeup 3D sketch: classic uncostumed cat, clickable CTA overlay, pause/visibility/reduced-motion safety
  const finalSketchSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/FinalCtaCatSketch3D.tsx'),
    'utf8'
  );
  assert.ok(finalSketchSrc.includes("persona: 'classic'"));
  assert.ok(finalSketchSrc.includes('equippedOutfits: []'));
  assert.ok(finalSketchSrc.includes('pointer-events-none'));
  assert.ok(finalSketchSrc.includes('pointer-events-auto'));
  assert.ok(finalSketchSrc.includes('IntersectionObserver'));
  assert.ok(finalSketchSrc.includes('visibilitychange'));
  assert.ok(finalSketchSrc.includes('webglcontextlost'));
  assert.ok(finalSketchSrc.includes('webglcontextrestored'));
  assert.ok(finalSketchSrc.includes('prefers-reduced-motion: reduce'));
  assert.ok(finalSketchSrc.includes('final-cta-sketch-fallback'));

  // CatStage frameless mode strips white backdrop/floor/overlays and 2D fallback
  const catStageSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/CatStage.tsx'),
    'utf8'
  );
  assert.ok(catStageSrc.includes('frameless = false'));
  assert.ok(catStageSrc.includes('alpha: frameless'));
  assert.ok(catStageSrc.includes('diorama.backdrops.root.visible = !frameless'));
  assert.ok(catStageSrc.includes('cat-3d-frameless-fallback'));
  assert.ok(catStageSrc.includes('{!frameless && ('));

  // Landing funnel analytics events
  assert.ok(landingSrc.includes("trackProductEvent('hero_cta_click'"));
  assert.ok(landingSrc.includes("trackProductEvent('scroll_to_demo'"));
  assert.ok(landingSrc.includes("trackProductEvent('demo_start'"));
  assert.ok(landingSrc.includes("trackProductEvent('demo_phrase_completed'"));

  // Stripped clutter & zero 2D world/character illustrations
  assert.ok(!landingSrc.includes('<First60sExperience'));
  assert.ok(!landingSrc.includes('MeowlandCatParade2D'));
  assert.ok(!landingSrc.includes('CatInBoxSvg'));
  assert.ok(!landingSrc.includes('IslandSvg'));
  assert.ok(!landingSrc.includes('DASHBOARD_LESSON_STUBS'));
  assert.ok(!landingSrc.includes('landing-recommended-'));
  assert.ok(!landingSrc.includes('landing-hero-explore-town'));
  assert.ok(!landingSrc.includes('landing-header-games'));
  assert.ok(!landingSrc.includes('landing-minimal-footer'));

  // 3D parade guards: canonical rigs, visibilitychange, IntersectionObserver, context-loss recovery, static 3D reduced-motion frame
  const paradeSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowlandCatParade3D.tsx'),
    'utf8'
  );
  assert.ok(paradeSrc.includes('buildCatRig'));
  assert.ok(paradeSrc.includes('createCatMaterialLibrary'));
  assert.ok(paradeSrc.includes('createRoomEnvironmentTexture'));
  assert.ok(paradeSrc.includes('visibilitychange'));
  assert.ok(paradeSrc.includes('IntersectionObserver'));
  assert.ok(paradeSrc.includes('webglcontextlost'));
  assert.ok(paradeSrc.includes('webglcontextrestored'));
  assert.ok(paradeSrc.includes('prefers-reduced-motion: reduce'));
  assert.ok(paradeSrc.includes('aria-hidden="true"'));
  assert.ok(paradeSrc.includes('meowland-parade-fallback'));
  assert.ok(paradeSrc.includes('meowland-parade-placeholder'));

  // 3D island chain guards: continuous A1–C2 progression (6 islands)
  assert.ok(landingSrc.includes('grid-cols-6'));
  for (const [level, label] of [
    ['A1', 'Port'],
    ['A2', 'Cove'],
    ['B1', 'Tropics'],
    ['B2', 'North'],
    ['C1', 'Volcano'],
    ['C2', 'Horizon'],
  ] as const) {
    assert.ok(
      landingSrc.includes(`{ level: '${level}', label: '${label}' }`),
      `LandingView ISLAND_CHAIN must include ${level} ${label}`
    );
  }
  const islandsSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/IslandChain3D.tsx'),
    'utf8'
  );
  assert.ok(islandsSrc.includes('1. A1 Port'));
  assert.ok(islandsSrc.includes('2. A2 Cove'));
  assert.ok(islandsSrc.includes('3. B1 Tropics'));
  assert.ok(islandsSrc.includes('4. B2 North'));
  assert.ok(islandsSrc.includes('5. C1 Volcano'));
  assert.ok(islandsSrc.includes('6. C2 Horizon'));
  assert.ok(islandsSrc.includes('xs = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]'));
  assert.ok(islandsSrc.includes('visibilitychange'));
  assert.ok(islandsSrc.includes('IntersectionObserver'));
  assert.ok(islandsSrc.includes('webglcontextlost'));
  assert.ok(islandsSrc.includes('webglcontextrestored'));
  assert.ok(islandsSrc.includes('prefers-reduced-motion: reduce'));
  assert.ok(islandsSrc.includes('island-chain-fallback'));

  const first60sSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/First60sExperience.tsx'),
    'utf8'
  );
  assert.ok(first60sSrc.includes('first60s-ru-hint'));
  assert.ok(first60sSrc.includes('first60s-slowmo-toggle'));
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
