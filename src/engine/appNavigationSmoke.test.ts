import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CAT_CINEMA_SHOWS } from '../data/catCinemaShows.ts';
import { DASHBOARD_LESSON_STUBS } from '../data/curriculumIndex.ts';
import { WORD_DETECTIVE_CASES } from '../data/wordDetectiveCases.ts';
import { filterCinemaShows, getAvailableCinemaGenres } from '../engine/catCinemaEngine.ts';
import {
  ALL_TOWN_HOTSPOTS,
  GRAND_WORLD_DISTRICTS,
  GRAND_WORLD_SPEC,
  TOWN_LOCATIONS,
} from '../engine/catTownWorld.ts';
import {
  GAME_MODES,
  GAME_MODE_CATEGORIES,
  GAME_MODE_IDS,
  getGameModeProgressSummary,
  getGameModeSpec,
  isGameModeTab,
} from '../engine/gamesCatalog.ts';
import { createInitialProgress } from '../engine/progressEngine.ts';
import {
  getBridgeTargetFromMemoryAnchor,
  getLessonBridgeMetaForCinemaShow,
  getLessonBridgeMetaForDetectiveCase,
  getWorldBridgesForLesson,
} from '../engine/worldBridgeEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('entry shell, world modes, storefront, and lazy views keep zero static imports of heavy curriculum/vocab datasets', () => {
  const isolatedFiles = [
    'src/App.tsx',
    'src/components/TopNav.tsx',
    'src/components/LandingView.tsx',
    'src/components/QuickSetupFlow.tsx',
    'src/components/GamesHubView.tsx',
    'src/components/InviteEarnView.tsx',
    'src/components/ModeDetailView.tsx',
    'src/components/DoorHub3D.tsx',
    'src/components/DashboardView.tsx',
    'src/components/CatTownView.tsx',
    'src/components/CatCinemaView.tsx',
    'src/components/WordDetectiveView.tsx',
    'src/components/SleuthpawyFullscreenShell.tsx',
    'src/components/MeowthonFullscreenShell.tsx',
    'src/components/VocabDeckView.tsx',
    'src/components/ProgressView.tsx',
    'src/components/ProfileView.tsx',
    'src/components/CatLabView.tsx',
    'src/components/LearnView.tsx',
    'src/components/DictionaryView.tsx',
    'src/engine/doorHubEngine.ts',
    'src/engine/gamesCatalog.ts',
    'src/engine/meowthonEngine.ts',
    'src/engine/progressEngine.ts',
    'src/engine/worldBridgeEngine.ts',
    'src/engine/wordLookupEngine.ts',
    'src/engine/dictionaryAtlasEngine.ts',
    'src/data/dictionaryAtlas.ts',
    'src/engine/vocabDeckEngine.ts',
    'src/engine/vocabPracticeEngine.ts',
    'src/engine/talkAiService.ts',
  ];

  const staticHeavyImportRegex =
    /from\s+['"](?:\.\.?\/)+data\/(?:curriculum|curriculumRoadmap|vocabDeck)['"]/;

  for (const relPath of isolatedFiles) {
    const absPath = path.join(WORKSPACE_ROOT, relPath);
    const source = fs.readFileSync(absPath, 'utf8');
    assert.equal(
      staticHeavyImportRegex.test(source),
      false,
      `${relPath} must not statically import heavy curriculum/vocab datasets`
    );
  }
});

test('TopNav replaces More dropdown with unified Games tab and orders burger drawer into 3 blocks with Landing above Settings', () => {
  const topNavSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/TopNav.tsx'),
    'utf8'
  );
  assert.ok(topNavSource.includes("{ id: 'landing', label: 'Landing', labelKey: 'nav.landing' }"));
  assert.equal(topNavSource.includes('Landing (Start)'), false);
  assert.ok(topNavSource.includes("{ id: 'dashboard', label: 'Dashboard', labelKey: 'nav.dashboard' }"));
  assert.ok(
    topNavSource.includes("{ id: 'dictionary', label: 'Dictionary', labelKey: 'nav.dictionary' }")
  );
  assert.ok(topNavSource.includes("{ id: 'games', label: 'Games', labelKey: 'nav.games' }"));
  assert.ok(
    topNavSource.includes(
      "{ id: 'games', label: 'Games', labelKey: 'nav.games', icon: Gamepad2 }"
    )
  );
  assert.ok(topNavSource.includes('nav-tab-${item.id}'));
  assert.ok(topNavSource.includes('mobile-nav-tab-${item.id}'));
  assert.equal(topNavSource.includes('nav-more-btn'), false);
  assert.equal(topNavSource.includes('mobile-nav-tab-more'), false);
  assert.equal(topNavSource.includes('topnav-showcase-btn'), false);
  assert.equal(topNavSource.includes('topnav-landing-btn'), false);
  assert.ok(topNavSource.includes('topnav-burger-btn'));
  assert.ok(topNavSource.includes('topnav-burger-menu'));
  assert.ok(topNavSource.includes('aria-expanded={menuOpen}'));
  assert.ok(topNavSource.includes('setMenuOpen(false)'));
  assert.ok(topNavSource.includes('[activeTab, showVocabDeck, isLandingActive]'));
  assert.ok(topNavSource.includes('topnav-settings-btn'));
  assert.ok(topNavSource.includes('topnav-profile-btn'));
  assert.ok(topNavSource.includes('topnav-auth-btn'));
  assert.ok(topNavSource.includes("event.key === 'Escape'"));

  // Enforce exact 3-block drawer order:
  // 1) Earn / Gifts, Daily Lesson, Outfit Shop, Save / Sign In
  // 2) Dashboard, Lessons, Dictionary, Games, Cat Profile
  // 3) Landing, Settings
  const drawerStart = topNavSource.indexOf('data-testid="topnav-burger-menu"');
  assert.ok(drawerStart !== -1);
  const drawerSrc = topNavSource.slice(drawerStart);
  const orderTokens = [
    'data-testid="nav-tab-invite"',
    'data-testid="topnav-daily-lesson-btn"',
    'data-testid="topnav-outfit-shop-btn"',
    'data-testid="topnav-auth-btn"',
    "BURGER_NAV_ITEMS.filter(",
    'data-testid="topnav-profile-btn"',
    'data-testid="nav-tab-landing"',
    'data-testid="topnav-settings-btn"',
  ];
  let prevIdx = -1;
  for (const token of orderTokens) {
    const idx = drawerSrc.indexOf(token);
    assert.ok(idx > prevIdx, `Expected drawer token "${token}" after previous block item`);
    prevIdx = idx;
  }
});

test('Game detail cards keep localized All Games inside the white card and avoid duplicate above-card coins/Meow/Outfit Shop bars', () => {
  const launcherSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowlandLauncherView.tsx'),
    'utf8'
  );
  const modeDetailSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ModeDetailView.tsx'),
    'utf8'
  );
  const sleuthIntroSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SleuthpawyIntroView.tsx'),
    'utf8'
  );

  // No duplicate coin balance, Meow button, or Outfit Shop button in MeowlandLauncherView
  assert.equal(launcherSource.includes('town-coin-balance'), false);
  assert.equal(launcherSource.includes('town-meow-btn'), false);
  assert.equal(launcherSource.includes('town-open-shop'), false);

  // All Games back link is localized and placed inside the hero <section>
  for (const source of [launcherSource, modeDetailSource, sleuthIntroSource]) {
    assert.ok(source.includes("t('games.allGames')"));
    const sectionIdx = source.indexOf('<section');
    const backBtnIdx = Math.max(
      source.indexOf('town-back-games-btn'),
      source.indexOf('mode-detail-back-games'),
      source.indexOf('sleuthpawy-back-games-btn')
    );
    assert.ok(sectionIdx !== -1 && backBtnIdx > sectionIdx);
    assert.ok(source.includes('GameModePortrait3D'));
  }

  const gamesHubSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/GamesHubView.tsx'),
    'utf8'
  );
  const portraitWrapperSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/GameModePortrait3D.tsx'),
    'utf8'
  );
  const portraitEngineSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/gameModePortraitEngine.ts'),
    'utf8'
  );
  assert.ok(gamesHubSource.includes('GameModePortrait3D'));
  assert.equal(portraitWrapperSource.includes("from 'three'"), false);
  assert.ok(portraitEngineSource.includes('webglcontextlost'));
  assert.ok(portraitEngineSource.includes('devicePixelRatio || 1, 2'));

  const multiplayerSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MultiplayerView.tsx'),
    'utf8'
  );
  const roomPreviewWrapperSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowhubRoomPreview3D.tsx'),
    'utf8'
  );
  const roomPreviewEngineSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/meowhubRoomPreviewEngine.ts'),
    'utf8'
  );
  assert.ok(multiplayerSource.includes('MeowhubRoomPreview3D'));
  assert.equal(multiplayerSource.includes('getSpeakingClubThumbnailSet'), false);
  assert.equal(roomPreviewWrapperSource.includes("from 'three'"), false);
  assert.ok(roomPreviewWrapperSource.includes('IntersectionObserver'));
  assert.ok(roomPreviewEngineSource.includes('webglcontextlost'));
  assert.ok(roomPreviewEngineSource.includes('devicePixelRatio || 1, 2'));
});

test('Games storefront catalog covers all 9 interactive modes with valid specs and progress summaries', () => {
  assert.equal(GAME_MODE_IDS.length, 9);
  assert.equal(GAME_MODES.length, 9);
  assert.ok(GAME_MODE_CATEGORIES.length >= 4);

  const initialProgress = createInitialProgress();
  const seenIds = new Set<string>();

  for (const id of GAME_MODE_IDS) {
    assert.equal(seenIds.has(id), false, `Duplicate game mode id: ${id}`);
    seenIds.add(id);
    assert.equal(isGameModeTab(id), true);

    const spec = getGameModeSpec(id);
    assert.equal(spec.id, id);
    assert.ok(spec.title.length > 0);
    assert.ok(spec.tagline.length > 0);
    assert.ok(spec.overview.length > 0);
    assert.equal(spec.highlights.length, 3);
    assert.ok(spec.tips.length >= 2);
    assert.ok(spec.primaryPlayLabel.length > 0);

    const summary = getGameModeProgressSummary(id, initialProgress);
    assert.ok(summary.length > 0);
  }

  assert.equal(isGameModeTab('games'), false);
  assert.equal(isGameModeTab('learn'), false);
  assert.equal(isGameModeTab('dashboard'), false);

  const labSpec = getGameModeSpec('lab');
  assert.equal(labSpec.subLaunchers?.length, 3);
});

test('Meowland launcher storefront spec, districts, and neighborhood portals resolve cleanly', () => {
  assert.equal(GRAND_WORLD_SPEC.id, 'grand-world');
  assert.equal(GRAND_WORLD_DISTRICTS.length, 7);
  assert.ok(TOWN_LOCATIONS.length >= 7);
  assert.ok(ALL_TOWN_HOTSPOTS.length >= GRAND_WORLD_SPEC.hotspots.length);

  for (const district of GRAND_WORLD_DISTRICTS) {
    assert.ok(district.id.length > 0);
    assert.ok(district.title.length > 0);
    assert.ok(Number.isFinite(district.spawnPoint.x) && Number.isFinite(district.spawnPoint.z));
  }
});

test('Meowscreeny and Sleuthpawy resolve lightweight lesson bridge metadata without loading full curriculum', () => {
  const genres = getAvailableCinemaGenres(CAT_CINEMA_SHOWS);
  assert.ok(genres.length >= 2);

  const filtered = filterCinemaShows(CAT_CINEMA_SHOWS, {
    level: 'all',
    genre: 'all',
    query: '',
  });
  assert.equal(filtered.length, CAT_CINEMA_SHOWS.length);

  for (const show of CAT_CINEMA_SHOWS) {
    const bridgeMeta = getLessonBridgeMetaForCinemaShow(show.id);
    if (bridgeMeta) {
      assert.ok(bridgeMeta.id.length > 0);
      assert.ok(bridgeMeta.title.length > 0);
      assert.ok(bridgeMeta.estimatedLevel.length > 0);
    }
  }

  for (const c of WORD_DETECTIVE_CASES) {
    const bridgeMeta = getLessonBridgeMetaForDetectiveCase(c);
    assert.ok(bridgeMeta);
    assert.ok(bridgeMeta.id.length > 0);
    assert.ok(bridgeMeta.title.length > 0);
    assert.ok(bridgeMeta.estimatedLevel.length > 0);
  }
});

test('Dashboard lesson stubs and memory anchors bridge cleanly to Meowland, Meowscreeny, and Sleuthpawy', () => {
  const sampleLesson = DASHBOARD_LESSON_STUBS[0];
  const bridges = getWorldBridgesForLesson(sampleLesson);
  assert.equal(bridges.length, 3);
  assert.deepEqual(
    bridges.map((b) => b.kind),
    ['town', 'cinema', 'detective']
  );

  const cinemaTarget = getBridgeTargetFromMemoryAnchor({
    originMode: 'cinema',
    originLabel: 'Meowscreeny',
    visualTag: 'cinema-stage',
    showId: CAT_CINEMA_SHOWS[0].id,
    episodeId: CAT_CINEMA_SHOWS[0].episodes[0].id,
  });
  assert.equal(cinemaTarget?.kind, 'cinema');

  const townTarget = getBridgeTargetFromMemoryAnchor({
    originMode: 'town',
    originLabel: 'Meowland',
    visualTag: 'emerald-cove-pier',
    districtId: 'sunny-cove',
  });
  assert.equal(townTarget?.kind, 'town');
  assert.equal(townTarget?.districtId, 'sunny-cove');
});

test('All 9 interactive mode titles stay unified across catalog, DashboardView, LandingView, footer build badge, and main-only deploy config', () => {
  const expectedTitles = [
    'Meowhub',
    'Meowland',
    'Meowchat',
    'Meowlab',
    'Meowsleuth',
    'Meowbloxy',
    'Meowscreeny',
    'Meowclawy',
    'Meowthon',
  ];

  const catalogTitles = GAME_MODES.map((m) => m.title);
  for (const expected of expectedTitles) {
    assert.ok(catalogTitles.includes(expected), `Missing mode in GAME_MODES: ${expected}`);
  }

  const dashboardSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/DashboardView.tsx'),
    'utf8'
  );
  const landingSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LandingView.tsx'),
    'utf8'
  );
  for (const expected of expectedTitles) {
    assert.ok(dashboardSource.includes(expected), `DashboardView missing mode name: ${expected}`);
  }
  // Landing highlights strictly 3 verb-led game cards; the other 6 modes stay off the landing page
  for (const featured of ['Meowchat', 'Meowbloxy', 'Meowsleuth']) {
    assert.ok(landingSource.includes(featured), `LandingView missing featured mode: ${featured}`);
  }
  for (const excluded of ['Meowhub', 'Meowlab', 'Meowscreeny', 'Meowclawy', 'Meowthon']) {
    assert.equal(
      landingSource.includes(excluded),
      false,
      `LandingView should not list extra mode: ${excluded}`
    );
  }

  const footerSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/SiteFooter.tsx'),
    'utf8'
  );
  assert.ok(footerSource.includes('footer-build-badge'));
  assert.ok(footerSource.includes('formatBuildBadgeLabel'));
  assert.ok(footerSource.includes('footer-warmup-cta'));
  assert.ok(footerSource.includes('FooterCatPerched3D'));
  assert.ok(footerSource.includes('showMascot = true'));
  assert.ok(footerSource.includes('{showMascot && ('));
  assert.ok(footerSource.includes('Meowphysics'));
  for (const expected of expectedTitles) {
    assert.ok(footerSource.includes(expected), `SiteFooter missing mode name: ${expected}`);
  }

  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appSource.includes('showMascot={'));
  assert.ok(appSource.includes("activeTab !== 'dashboard'"));
  assert.ok(appSource.includes("activeTab !== 'learn'"));
  assert.ok(appSource.includes('!showVocabDeck'));
  assert.ok(appSource.includes("activeTab !== 'profile'"));
  assert.ok(appSource.includes("activeTab !== 'talk'"));
  assert.ok(appSource.includes("activeTab !== 'detective'"));

  const workflowSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, '.github/workflows/deploy-cloud-run.yml'),
    'utf8'
  );
  assert.ok(workflowSource.includes('- main'));
  assert.ok(workflowSource.includes("github.ref == 'refs/heads/main'"));
  assert.ok(workflowSource.includes("github.event_name == 'workflow_dispatch'"));
  assert.ok(workflowSource.includes("vars.CATENGLISH_LEGACY_MIGRATION_VERIFIED == '1'"));

  const serverSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'server.ts'), 'utf8');
  assert.ok(serverSource.includes('no-store, no-cache, must-revalidate'));
  assert.ok(serverSource.includes('SERVER_BUILD_METADATA'));
});

test('LearnView renders a slim Continue Learning strip without secondary mode/shortcut chips while keeping search, filters, and resume CTA', () => {
  const learnSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/LearnView.tsx'),
    'utf8'
  );
  assert.ok(learnSource.includes('data-testid="lessons-continue-banner"'));
  assert.ok(learnSource.includes('data-testid="lessons-continue-cta"'));
  assert.ok(learnSource.includes('data-testid="curriculum-search-input"'));
  assert.ok(learnSource.includes('data-testid="lessons-filter-toggle-btn"'));
  assert.ok(learnSource.includes('data-testid="lessons-card-grid"'));

  for (const removedShortcutId of [
    'lessons-quick-detective-btn',
    'open-vocab-deck-btn',
    'learn-open-dictionary-btn',
    'learn-quick-session-btn',
    'lessons-bridge-',
  ]) {
    assert.equal(
      learnSource.includes(removedShortcutId),
      false,
      `LearnView should not render secondary shortcut chip: ${removedShortcutId}`
    );
  }
});

test('AnimatePresence overlays mount direct motion children and modals/popovers close reliably across pages', () => {
  const componentsDir = path.join(WORKSPACE_ROOT, 'src/components');
  const componentFiles = fs
    .readdirSync(componentsDir)
    .filter((file) => file.endsWith('.tsx'))
    .sort();

  const nonMotionDirectChildren: string[] = [];
  for (const file of componentFiles) {
    const src = fs.readFileSync(path.join(componentsDir, file), 'utf8');
    const regex = /<AnimatePresence\b[^>]*>([\s\S]*?)<\/AnimatePresence>/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(src)) !== null) {
      const inner = match[1];
      // Find the first JSX opening tag inside the AnimatePresence block.
      const firstTagMatch = inner.match(/<([A-Za-z][A-Za-z0-9.]*)\b/);
      if (firstTagMatch && !firstTagMatch[1].startsWith('m.') && !firstTagMatch[1].startsWith('motion.')) {
        nonMotionDirectChildren.push(`${file}: <${firstTagMatch[1]}>`);
      }
    }
  }

  assert.deepEqual(
    nonMotionDirectChildren,
    [],
    `AnimatePresence direct children must be motion.* elements to avoid stuck exit overlays: ${nonMotionDirectChildren.join(', ')}`
  );

  const topNavSource = fs.readFileSync(path.join(componentsDir, 'TopNav.tsx'), 'utf8');
  assert.ok(topNavSource.includes('key="topnav-burger-backdrop"'));
  assert.ok(topNavSource.includes('data-testid="topnav-burger-backdrop"'));
  assert.ok(topNavSource.includes('if (settingsOpen)'));
  assert.ok(topNavSource.includes("addEventListener('popstate'"));
  assert.ok(topNavSource.includes("addEventListener('hashchange'"));

  const accountSyncSource = fs.readFileSync(
    path.join(componentsDir, 'AccountSyncModal.tsx'),
    'utf8'
  );
  assert.ok(accountSyncSource.includes("event.key === 'Escape'"));

  const learnSource = fs.readFileSync(path.join(componentsDir, 'LearnView.tsx'), 'utf8');
  assert.ok(learnSource.includes("addEventListener('pointerdown'"));
  assert.equal(learnSource.includes("addEventListener('mousedown'"), false);
  assert.ok(learnSource.includes("event.key === 'Escape'"));

  for (const file of ['DictionaryView.tsx', 'CatOutfitShopView.tsx']) {
    const src = fs.readFileSync(path.join(componentsDir, file), 'utf8');
    assert.ok(
      src.includes("addEventListener('pointerdown'"),
      `${file} should use pointerdown for touch-friendly outside click closing`
    );
    assert.equal(
      src.includes("addEventListener('mousedown'"),
      false,
      `${file} should not rely on mousedown for outside click closing`
    );
  }
});
