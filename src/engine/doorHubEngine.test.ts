import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildDoorHubDoorsForMode,
  computeDoorProgressBulbs,
  DOOR_HUB_BOUNDS,
  DOOR_HUB_PLACEMENTS,
  DOOR_HUB_SPAWN,
  getDoorHubPhysicsLayout,
  getGameHubMode,
  resolveNearestDoor,
  shouldPreventHubKeyDefault,
} from './doorHubEngine.ts';
import { GAME_MODE_IDS } from './gamesCatalog.ts';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import { createInitialProgress } from './progressEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('8 Games-tab modes classify cleanly into doors vs direct hubMode without empty stubs', () => {
  assert.equal(getGameHubMode('detective'), 'doors');
  assert.equal(getGameHubMode('lab'), 'doors');
  assert.equal(getGameHubMode('talk'), 'doors');
  assert.equal(getGameHubMode('multiplayer'), 'doors');

  assert.equal(getGameHubMode('alphabet'), 'direct');
  assert.equal(getGameHubMode('town'), 'direct');
  assert.equal(getGameHubMode('cinema'), 'direct');
  assert.equal(getGameHubMode('gambit'), 'direct');

  for (const modeId of GAME_MODE_IDS) {
    const mode = getGameHubMode(modeId);
    assert.ok(mode === 'doors' || mode === 'direct');
  }
});

test('buildDoorHubDoorsForMode returns 3 live-progress doors with valid coordinates for all doors modes', () => {
  const base = createInitialProgress();
  const progress = {
    ...base,
    xp: 240,
    lessonRecords: {
      l1: {
        lessonId: 'l1',
        completedCount: 1,
        bestAccuracy: 95,
        firstAttemptAccuracy: 90,
        xpAwarded: true,
        lastCompletedAt: '2026-12-20T00:00:00.000Z',
        tracksCompleted: ['adults' as const],
        needsReview: false,
      },
      l2: {
        lessonId: 'l2',
        completedCount: 2,
        bestAccuracy: 100,
        firstAttemptAccuracy: 100,
        xpAwarded: true,
        lastCompletedAt: '2026-12-20T00:00:00.000Z',
        tracksCompleted: ['adults' as const],
        needsReview: false,
      },
    },
    solvedPuzzleIds: ['p1', 'p2', 'p3', 'p4', 'p5'],
    kidsAlphabetLetters: ['A', 'B', 'C'],
    kidsAlphabetWords: ['cat', 'sun'],
    vocabSrs: {
      v1: {
        cardId: 'v1',
        repetitions: 1,
        intervalDays: 1,
        easeFactor: 2.5,
        lapses: 0,
        dueDateIso: '2026-12-21T00:00:00.000Z',
        lastReviewedAt: '2026-12-20T00:00:00.000Z',
      },
    },
  };

  for (const modeId of ['lab', 'alphabet', 'talk', 'multiplayer'] as const) {
    const doors = buildDoorHubDoorsForMode(modeId, progress);
    assert.equal(doors.length, 3, `${modeId} must define exactly 3 doors`);
    doors.forEach((d, idx) => {
      assert.ok(d.id.length > 0);
      assert.ok(d.title.length > 0);
      assert.ok(d.subtitle.length > 0);
      assert.ok(d.progressBadge.length > 0);
      assert.match(d.accentColor, /^#[0-9A-F]{6}$/i);
      assert.equal(d.archX, DOOR_HUB_PLACEMENTS[idx].archX);
      assert.equal(d.archZ, DOOR_HUB_PLACEMENTS[idx].archZ);
    });
  }

  const labDoors = buildDoorHubDoorsForMode('lab', progress);
  assert.deepEqual(
    labDoors.map((d) => d.id),
    ['lab', 'arcade', 'puzzles']
  );
  assert.equal(labDoors[2].progressBadge, '5/10');
});

test('getDoorHubPhysicsLayout keeps flanking stone piers anchored with minYPad and clamps movement', () => {
  const layout = getDoorHubPhysicsLayout();
  assert.equal(layout.cylinders.length, 4);
  for (const c of layout.cylinders) {
    assert.ok(c.minY <= -0.35);
    assert.ok(c.radius > 0.3);
  }

  const spawnResolved = resolveCatWorldCollisions(
    { x: DOOR_HUB_SPAWN.x, y: 0, z: DOOR_HUB_SPAWN.z },
    layout,
    { catRadius: 0.4 }
  );
  assert.equal(spawnResolved.x, DOOR_HUB_SPAWN.x);
  assert.equal(spawnResolved.z, DOOR_HUB_SPAWN.z);

  const clamped = resolveCatWorldCollisions({ x: 99, y: 0, z: -99 }, layout, { catRadius: 0.4 });
  assert.ok(clamped.x <= DOOR_HUB_BOUNDS.maxX);
  assert.ok(clamped.z >= DOOR_HUB_BOUNDS.minZ);
});

test('resolveNearestDoor detects doorway threshold proximity and returns null when away', () => {
  const doors = buildDoorHubDoorsForMode('lab', createInitialProgress());
  assert.equal(resolveNearestDoor(0, 3.05, doors), null);

  const centerHit = resolveNearestDoor(0, -3.2, doors);
  assert.ok(centerHit);
  assert.equal(centerHit.door.id, 'arcade');
  assert.equal(centerHit.index, 1);

  const leftHit = resolveNearestDoor(-3.1, -2.7, doors);
  assert.ok(leftHit);
  assert.equal(leftHit.door.id, 'lab');
  assert.equal(leftHit.index, 0);

  const rightHit = resolveNearestDoor(3.15, -2.65, doors);
  assert.ok(rightHit);
  assert.equal(rightHit.door.id, 'puzzles');
  assert.equal(rightHit.index, 2);
});

test('shouldPreventHubKeyDefault prevents page scroll on arrows/WASD/Enter while sparing inputs', () => {
  assert.equal(shouldPreventHubKeyDefault('ArrowUp', 'BODY', false), true);
  assert.equal(shouldPreventHubKeyDefault('w', 'DIV', false), true);
  assert.equal(shouldPreventHubKeyDefault('Enter', 'BUTTON', false), true);
  assert.equal(shouldPreventHubKeyDefault('e', 'BODY', false), true);
  assert.equal(shouldPreventHubKeyDefault(' ', 'BODY', false), true);

  assert.equal(shouldPreventHubKeyDefault('ArrowUp', 'INPUT', false), false);
  assert.equal(shouldPreventHubKeyDefault('w', 'TEXTAREA', false), false);
  assert.equal(shouldPreventHubKeyDefault('Enter', 'SELECT', false), false);
  assert.equal(shouldPreventHubKeyDefault('e', 'DIV', true), false);
  assert.equal(shouldPreventHubKeyDefault('Escape', 'BODY', false), false);
});

test('computeDoorProgressBulbs lights 0..3 bulbs proportionally to progress', () => {
  assert.deepEqual(computeDoorProgressBulbs(0, 10), [false, false, false]);
  assert.deepEqual(computeDoorProgressBulbs(2, 10), [true, false, false]);
  assert.deepEqual(computeDoorProgressBulbs(5, 10), [true, true, false]);
  assert.deepEqual(computeDoorProgressBulbs(10, 10), [true, true, true]);
});

test('App.tsx, ModeDetailView, and DoorHub3D maintain Play -> Hub -> Submode -> Hub -> Exit contracts', () => {
  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');
  const hubSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/components/DoorHub3D.tsx'), 'utf8');
  const stageSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/DoorHub3DStage.tsx'),
    'utf8'
  );
  const modeDetailSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/ModeDetailView.tsx'),
    'utf8'
  );

  // Lazy-loaded DoorHub3D prevents pulling Three.js into initial entry chunk
  assert.ok(appSource.includes("import('./components/DoorHub3D')"));
  assert.ok(appSource.includes('isDoorHubActive'));
  assert.ok(appSource.includes('active-mode-hub-btn'));
  assert.ok(appSource.includes('getGameHubMode'));

  // Primary Play button triggers onPlay() via in-button async launcher cleanly without skipping hub
  assert.ok(
    modeDetailSource.includes('onClick={() => void handleLaunch()}') ||
      modeDetailSource.includes('onClick={() => onPlay()}')
  );
  assert.ok(modeDetailSource.includes('await onPlay(subMode)'));

  // DoorHub3D keeps single-word Exit, quick-jump chips, proximity prompt, and static fallback
  assert.ok(hubSource.includes('data-testid="door-hub-exit-btn"'));
  assert.ok(hubSource.includes('data-testid="door-hub-quick-strip"'));
  assert.ok(hubSource.includes('data-testid="door-hub-enter-prompt"'));
  assert.ok(hubSource.includes('data-testid="door-hub-static-fallback"'));
  assert.equal(hubSource.includes("from 'three'"), false);

  // Stage handles visibilitychange pause, context lost/restored, and full WebGL disposal
  assert.ok(stageSource.includes('visibilitychange'));
  assert.ok(stageSource.includes('webglcontextlost'));
  assert.ok(stageSource.includes('webglcontextrestored'));
  assert.ok(stageSource.includes('renderer.dispose()'));
  assert.ok(stageSource.includes('controls.dispose()'));
  assert.ok(stageSource.includes('envTex.dispose()'));
});
