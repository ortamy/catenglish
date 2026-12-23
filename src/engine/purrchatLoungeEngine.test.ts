import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createInitialPurrchatSnapshot,
  evaluatePurrchatCameraPose,
  getPurrchatLoungePhysicsLayout,
  isNearPlayerSofa,
  PURRCHAT_COMPANION_SOFA,
  PURRCHAT_LOUNGE_SPAWN,
  PURRCHAT_MODE_SPECS,
  PURRCHAT_PLAYER_SOFA,
  PURRCHAT_SOFA_STAND_SPOT,
  reducePurrchatLoungeState,
  resolvePurrchatEscapeAction,
} from './purrchatLoungeEngine.ts';
import { createCatPhysicsBody, resolveCatWorldCollisions } from './catPhysicsEngine.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('Purrchat lounge FSM runs full entry -> standing -> seated -> mode switch -> standing -> exit loop without resetting sceneInstanceId', () => {
  const s0 = createInitialPurrchatSnapshot('friendly', 'in-world');
  assert.equal(s0.loungeState, 'entry');
  assert.equal(s0.focusMode, 'friendly');
  assert.equal(s0.viewMode, 'in-world');
  assert.equal(s0.sceneInstanceId, 1);

  const s1 = reducePurrchatLoungeState(s0, { type: 'ENTRY_SETTLED' });
  assert.equal(s1.loungeState, 'standing');
  assert.equal(s1.sceneInstanceId, 1);

  const s2 = reducePurrchatLoungeState(s1, { type: 'SIT' });
  assert.equal(s2.loungeState, 'seated');
  assert.equal(s2.sceneInstanceId, 1);

  // Switching between Friendly Chat, Writing Coach, and Quick Quiz must NOT leave seated or reset sceneInstanceId
  const s3 = reducePurrchatLoungeState(s2, { type: 'SWITCH_MODE', mode: 'coach' });
  assert.equal(s3.loungeState, 'seated');
  assert.equal(s3.focusMode, 'coach');
  assert.equal(s3.sceneInstanceId, 1);

  const s4 = reducePurrchatLoungeState(s3, { type: 'SWITCH_MODE', mode: 'quiz' });
  assert.equal(s4.loungeState, 'seated');
  assert.equal(s4.focusMode, 'quiz');
  assert.equal(s4.sceneInstanceId, 1);

  // Toggling Classic / Split UI <-> In-World must keep state and scene alive
  const s5 = reducePurrchatLoungeState(s4, { type: 'SET_VIEW_MODE', viewMode: 'classic' });
  assert.equal(s5.viewMode, 'classic');
  assert.equal(s5.loungeState, 'seated');
  assert.equal(s5.sceneInstanceId, 1);

  const s6 = reducePurrchatLoungeState(s5, { type: 'SET_VIEW_MODE', viewMode: 'in-world' });
  assert.equal(s6.viewMode, 'in-world');
  assert.equal(s6.loungeState, 'seated');
  assert.equal(s6.sceneInstanceId, 1);

  const s7 = reducePurrchatLoungeState(s6, { type: 'STAND' });
  assert.equal(s7.loungeState, 'standing');
  assert.equal(s7.sceneInstanceId, 1);

  const s8 = reducePurrchatLoungeState(s7, { type: 'EXIT' });
  assert.equal(s8.loungeState, 'exit');

  // Cannot sit after exit without reset
  const sAfterExit = reducePurrchatLoungeState(s8, { type: 'SIT' });
  assert.equal(sAfterExit.loungeState, 'exit');
});

test('Purrchat Escape resolution steps back when seated and respects open blockers', () => {
  assert.equal(resolvePurrchatEscapeAction({ loungeState: 'seated', blockerOpen: false }), 'stand');
  assert.equal(resolvePurrchatEscapeAction({ loungeState: 'seated', blockerOpen: true }), 'ignore');
  assert.equal(resolvePurrchatEscapeAction({ loungeState: 'standing', blockerOpen: false }), 'exit');
  assert.equal(resolvePurrchatEscapeAction({ loungeState: 'entry', blockerOpen: false }), 'exit');
  assert.equal(resolvePurrchatEscapeAction({ loungeState: 'standing', blockerOpen: true }), 'ignore');
});

test('Purrchat lounge physics layout keeps spawn and stand spot collision-free and detects sofa proximity', () => {
  const layout = getPurrchatLoungePhysicsLayout();
  assert.ok(layout.boxes.length >= 5, 'Sofas, coffee table, and bookshelves must have colliders');
  assert.ok(layout.cylinders.length >= 2, 'Lamp and plant must have colliders');

  for (const box of layout.boxes) {
    assert.ok(box.minY <= -0.3, `Expected minYPad on ${box.id}`);
  }
  for (const cyl of layout.cylinders) {
    assert.ok(cyl.minY <= -0.3, `Expected minYPad on ${cyl.id}`);
  }

  const spawnBody = createCatPhysicsBody({
    x: PURRCHAT_LOUNGE_SPAWN.x,
    y: 0,
    z: PURRCHAT_LOUNGE_SPAWN.z,
  });
  const spawnCheck = resolveCatWorldCollisions(spawnBody.pos, layout);
  assert.ok(
    Math.hypot(spawnCheck.x - PURRCHAT_LOUNGE_SPAWN.x, spawnCheck.z - PURRCHAT_LOUNGE_SPAWN.z) < 0.05,
    'Spawn spot must be free of collisions'
  );

  assert.equal(isNearPlayerSofa(PURRCHAT_SOFA_STAND_SPOT.x, PURRCHAT_SOFA_STAND_SPOT.z), true);
  assert.equal(isNearPlayerSofa(PURRCHAT_COMPANION_SOFA.x + 2.2, PURRCHAT_COMPANION_SOFA.z + 2.4), false);
  assert.ok(PURRCHAT_PLAYER_SOFA.x < 0 && PURRCHAT_COMPANION_SOFA.x > 0);
});

test('Purrchat camera framing lifts both seated cats in In-World mode and covers all 3 modes', () => {
  const entry = evaluatePurrchatCameraPose('entry', 0, 2.55, 'in-world');
  const standing = evaluatePurrchatCameraPose('standing', -0.5, 1.5, 'in-world');
  const seatedInWorld = evaluatePurrchatCameraPose('seated', -1.16, 0.25, 'in-world');
  const seatedClassic = evaluatePurrchatCameraPose('seated', -1.16, 0.25, 'classic');

  assert.ok(entry.posZ > standing.posZ - 0.5);
  assert.ok(seatedInWorld.targetY < seatedClassic.targetY, 'In-World seated view shifts target downward so cats sit cleanly above bottom overlay');

  assert.ok(PURRCHAT_MODE_SPECS.friendly.label === 'Friendly Chat');
  assert.ok(PURRCHAT_MODE_SPECS.coach.label === 'Writing Coach');
  assert.ok(PURRCHAT_MODE_SPECS.quiz.label === 'Quick Quiz');
});

test('Meowchat UI branding stays strictly Meowchat across catalog, views, locales, and stage contracts', () => {
  const catalogSrc = readProjectFile('src/engine/gamesCatalog.ts');
  assert.ok(catalogSrc.includes("title: 'Meowchat'"), 'GAME_MODES must name Meowchat strictly');
  assert.ok(!catalogSrc.includes("title: 'PurrChat'"));
  assert.ok(!catalogSrc.includes("title: 'Purrchat'"));

  const stageSrc = readProjectFile('src/three/PurrchatLoungeStage.tsx');
  assert.ok(stageSrc.includes('visibilitychange'), 'Stage must pause on document.hidden');
  assert.ok(stageSrc.includes('webglcontextlost'), 'Stage must handle webglcontextlost');
  assert.ok(stageSrc.includes('webglcontextrestored'), 'Stage must handle webglcontextrestored');
  assert.ok(stageSrc.includes('staticSceneMode'), 'Stage must respect staticSceneMode');
  assert.ok(stageSrc.includes('reducedMotion'), 'Stage must respect reducedMotion');
  assert.ok(stageSrc.includes('renderer.dispose()'), 'Stage must dispose WebGL renderer cleanly');

  const expSrc = readProjectFile('src/components/PurrchatExperience.tsx');
  assert.ok(expSrc.includes('data-testid="purrchat-view-mode-toggle"'), 'Must expose Classic / Split UI toggle');
  assert.ok(expSrc.includes('data-purrchat-seated={isSeated ? \'true\' : undefined}'), 'Must expose seated Escape guard attribute');
  assert.ok(expSrc.includes('data-testid="purrchat-sit-btn"'), 'Must expose Sit trigger');
  assert.ok(expSrc.includes('data-testid="purrchat-stand-btn"'), 'Must expose Stand trigger');
  assert.equal((expSrc.match(/<PurrchatLoungeStage/g) ?? []).length, 1, 'Must mount exactly one persistent PurrchatLoungeStage');
  assert.equal((expSrc.match(/<TalkWithCatView/g) ?? []).length, 1, 'Must mount exactly one persistent TalkWithCatView');

  const appSrc = readProjectFile('src/App.tsx');
  assert.ok(appSrc.includes('[data-purrchat-seated="true"]'), 'App Escape handler must yield to seated Purrchat state');
  assert.ok(appSrc.includes('<PurrchatExperience'), 'App must render PurrchatExperience in fullscreen host');

  const uiFiles = [
    'src/components/DashboardView.tsx',
    'src/components/SiteFooter.tsx',
    'src/components/LandingView.tsx',
    'src/components/TalkWithCatView.tsx',
    'src/components/PurrchatExperience.tsx',
    'src/i18n/locales/en.ts',
    'src/i18n/locales/ru.ts',
    'src/i18n/locales/es.ts',
    'src/engine/dictionaryAtlasEngine.ts',
    'src/engine/vocabDeckEngine.ts',
    'src/data/dictionaryAtlas.ts',
    'src/config/legalAndModerationConfig.ts',
  ];
  for (const file of uiFiles) {
    const content = readProjectFile(file);
    assert.ok(!content.includes('PurrChat'), `${file} must not contain legacy PurrChat casing`);
    assert.ok(!/\bPurrchat\b/.test(content), `${file} must not contain legacy Purrchat name`);
  }
});
