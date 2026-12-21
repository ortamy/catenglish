import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import { getGameHubMode } from './doorHubEngine.ts';
import {
  formatOccupancyLabel,
  getFirstOpenSeat,
  getHallById,
  getHallForShowId,
  getMeowscreenyFloorY,
  getMeowscreenyHallPhysicsLayout,
  getOccupancyRatio,
  isNearProjector,
  MEOWSCREENY_HALLS,
  MEOWSCREENY_PROJECTOR_POS,
  MEOWSCREENY_SEATS,
  MEOWSCREENY_SPAWN,
  resolveAudienceReaction,
  resolveMeowscreenyEscapeAction,
  resolveNearestOpenSeat,
} from './meowscreenyHallEngine.ts';

const WORKSPACE_ROOT = process.cwd();

test('Meowscreeny (cinema) launches directly into 3D cinema hall with 6 occupancy-tracked rooms', () => {
  assert.equal(getGameHubMode('cinema'), 'direct');
  assert.equal(MEOWSCREENY_HALLS.length, 6);
  assert.equal(MEOWSCREENY_SEATS.length, 12);

  for (const hall of MEOWSCREENY_HALLS) {
    assert.equal(hall.capacity, 12);
    assert.ok(hall.occupiedSeatIds.length >= 4 && hall.occupiedSeatIds.length < hall.capacity);
    assert.equal(hall.viewers.length, hall.occupiedSeatIds.length);
    const ratio = getOccupancyRatio(hall.occupiedSeatIds.length, hall.capacity);
    assert.ok(ratio > 0 && ratio < 1);
    assert.match(formatOccupancyLabel(hall.occupiedSeatIds.length, hall.capacity), /^\d+\/12$/);
  }

  assert.equal(getHallForShowId('tiny-box-lab').id, 'hall-lab');
  assert.equal(getHallById('hall-mystery').defaultShowId, 'missing-fish-mystery');
});

test('Meowscreeny physics layout anchors 12 seats + projector with minYPad and clear spawn aisle', () => {
  const layout = getMeowscreenyHallPhysicsLayout();
  assert.equal(layout.boxes.length, 12);
  assert.equal(layout.cylinders.length, 1);

  for (const b of layout.boxes) {
    assert.ok(b.minY <= -0.35 || b.minY < getMeowscreenyFloorY(0, 0) + 0.5);
  }
  assert.ok(layout.cylinders[0].radius >= 0.6);

  const spawnResolved = resolveCatWorldCollisions(
    {
      x: MEOWSCREENY_SPAWN.x,
      y: getMeowscreenyFloorY(MEOWSCREENY_SPAWN.x, MEOWSCREENY_SPAWN.z),
      z: MEOWSCREENY_SPAWN.z,
    },
    layout,
    { catRadius: 0.36 }
  );
  assert.equal(spawnResolved.x, MEOWSCREENY_SPAWN.x);
  assert.equal(spawnResolved.z, MEOWSCREENY_SPAWN.z);
});

test('Sit proximity ignores occupied seats and projector proximity triggers at rear booth', () => {
  const hall = getHallById('hall-mystery');
  const openSeat = getFirstOpenSeat(hall.occupiedSeatIds);
  assert.equal(hall.occupiedSeatIds.includes(openSeat.id), false);

  const seatHit = resolveNearestOpenSeat(
    openSeat.approachX,
    openSeat.approachZ,
    hall.occupiedSeatIds
  );
  assert.ok(seatHit);
  assert.equal(seatHit.seat.id, openSeat.id);

  const occupiedSeat = MEOWSCREENY_SEATS.find((s) => s.id === hall.occupiedSeatIds[0])!;
  assert.equal(resolveNearestOpenSeat(occupiedSeat.x, occupiedSeat.z, [occupiedSeat.id], 0.8), null);

  assert.equal(isNearProjector(MEOWSCREENY_PROJECTOR_POS.x, MEOWSCREENY_PROJECTOR_POS.z - 1.2), true);
  assert.equal(isNearProjector(0, -2.0), false);
});

test('Audience reactions vary across dramatic beats and Escape stands up before exiting hall', () => {
  const twist = resolveAudienceReaction('twist', 'gasp');
  const payoff = resolveAudienceReaction('payoff', 'celebrate');
  const setup = resolveAudienceReaction('setup');
  assert.ok(twist.earPerk > setup.earPerk);
  assert.ok(payoff.bounceAmp > setup.bounceAmp);

  assert.equal(
    resolveMeowscreenyEscapeAction({
      lookupOpen: true,
      reelPickerOpen: true,
      hallsDrawerOpen: true,
      isSeated: true,
    }),
    'noop'
  );
  assert.equal(
    resolveMeowscreenyEscapeAction({
      lookupOpen: false,
      reelPickerOpen: true,
      hallsDrawerOpen: true,
      isSeated: true,
    }),
    'close-reel-picker'
  );
  assert.equal(
    resolveMeowscreenyEscapeAction({
      lookupOpen: false,
      reelPickerOpen: false,
      hallsDrawerOpen: true,
      isSeated: true,
    }),
    'close-halls-drawer'
  );
  assert.equal(
    resolveMeowscreenyEscapeAction({
      lookupOpen: false,
      reelPickerOpen: false,
      hallsDrawerOpen: false,
      isSeated: true,
    }),
    'stand-up'
  );
  assert.equal(
    resolveMeowscreenyEscapeAction({
      lookupOpen: false,
      reelPickerOpen: false,
      hallsDrawerOpen: false,
      isSeated: false,
    }),
    'exit-hall'
  );
});

test('MeowscreenyFullscreenShell, TheaterStage, and App maintain single-WebGL lifecycle and contracts', () => {
  const shellSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowscreenyFullscreenShell.tsx'),
    'utf8'
  );
  const stageSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/MeowscreenyTheaterStage.tsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(path.join(WORKSPACE_ROOT, 'src/App.tsx'), 'utf8');

  // Shell mounts exactly one persistent 3D theater across halls, reels, and Split view
  assert.equal((shellSource.match(/<MeowscreenyTheaterStage\b/g) ?? []).length, 1);
  assert.ok(shellSource.includes('data-testid="meowscreeny-fullscreen-shell"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-halls-toggle"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-halls-drawer"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-projector-modal"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-sit-toggle"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-reel-toggle"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-split-toggle"'));
  assert.ok(shellSource.includes('data-testid="meowscreeny-split-catalog"'));
  assert.ok(shellSource.includes('data-testid="active-mode-exit-btn"'));
  assert.ok(shellSource.includes('InteractiveText'));
  assert.ok(shellSource.includes('QUIET_BOTTOM_SHEET_PRESET'));
  assert.equal(shellSource.includes('backdrop-blur'), false);
  assert.equal(shellSource.includes("from '../data/curriculum'"), false);
  assert.equal(shellSource.includes("from '../data/vocabDeck'"), false);

  const lifecycleSource = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/webglLifecycle.ts'),
    'utf8'
  );

  // Stage follows Three.js lifecycle & performance guardrails
  assert.ok(stageSource.includes('createRoomEnvironmentTexture'));
  assert.ok(stageSource.includes('scheduleWebGLFrame'));
  assert.ok(lifecycleSource.includes('RoomEnvironment'));
  assert.ok(lifecycleSource.includes('pmrem.dispose()'));
  assert.ok(stageSource.includes('SRGBColorSpace'));
  assert.ok(stageSource.includes('visibilitychange'));
  assert.ok(stageSource.includes('webglcontextlost'));
  assert.ok(stageSource.includes('webglcontextrestored'));
  assert.ok(stageSource.includes('renderer.dispose()'));
  assert.ok(stageSource.includes('catMats.dispose()'));
  assert.ok(stageSource.includes('envTex.dispose()'));

  // App preloads chunk before entering Meowscreeny directly
  assert.ok(appSource.includes("await import('./components/MeowscreenyFullscreenShell')"));
  assert.ok(appSource.includes('<MeowscreenyFullscreenShell'));
});
