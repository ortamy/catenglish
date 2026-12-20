import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildOptimisticRoomSummary,
  buildOptimisticSelfPlayer,
  evaluateCinemaHubCameraPose,
  getMeowhubCinemaPhysicsLayout,
  MEOWHUB_CINEMA_BOUNDS,
  MEOWHUB_CINEMA_PORTALS,
  MEOWHUB_CINEMA_SPAWN,
  pickDirectClubRoom,
  resolveMeowhubEscapeAction,
  resolveNearestCinemaPortal,
} from './meowhubCinemaEngine.ts';
import { createCatPhysicsBody, resolveCatWorldCollisions } from './catPhysicsEngine.ts';
import { PRESET_MULTIPLAYER_ROOMS } from './multiplayerEngine.ts';
import { SPEAKING_CLUB_ROOMS } from './speakingClubCatalog.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('Meowhub Cinema Hall keeps all 3 theatrical portals with Speaking Clubs center screen referencing 14 rooms', () => {
  assert.equal(MEOWHUB_CINEMA_PORTALS.length, 3);
  assert.deepEqual(
    MEOWHUB_CINEMA_PORTALS.map((p) => p.id),
    ['quick-join', 'clubs', 'host']
  );

  const center = MEOWHUB_CINEMA_PORTALS.find((p) => p.id === 'clubs');
  assert.ok(center?.isGrandCenter);
  assert.equal(center.progressBadge, '14 rooms');
  assert.equal(SPEAKING_CLUB_ROOMS.length, 14);
  assert.equal(PRESET_MULTIPLAYER_ROOMS.length, 14);
});

test('Meowhub Cinema Hall physics layout keeps spawn clear, anchors seats/stanchions with minYPad, and resolves portal proximity', () => {
  const layout = getMeowhubCinemaPhysicsLayout();
  assert.ok(layout.boxes.length >= 4);
  assert.ok(layout.cylinders.length >= 4);
  for (const box of layout.boxes) {
    assert.ok(box.minY <= -0.35, `Expected minYPad on ${box.id}`);
  }
  for (const cyl of layout.cylinders) {
    assert.ok(cyl.minY <= -0.35, `Expected minYPad on ${cyl.id}`);
  }

  const spawnBody = createCatPhysicsBody({
    x: MEOWHUB_CINEMA_SPAWN.x,
    y: 0,
    z: MEOWHUB_CINEMA_SPAWN.z,
  });
  const resolved = resolveCatWorldCollisions(spawnBody.pos, layout, { catRadius: 0.4 });
  assert.ok(
    Math.hypot(resolved.x - MEOWHUB_CINEMA_SPAWN.x, resolved.z - MEOWHUB_CINEMA_SPAWN.z) < 0.05
  );

  const clamped = resolveCatWorldCollisions({ x: 99, y: 0, z: -99 }, layout, { catRadius: 0.4 });
  assert.ok(clamped.x <= MEOWHUB_CINEMA_BOUNDS.maxX);
  assert.ok(clamped.z >= MEOWHUB_CINEMA_BOUNDS.minZ);

  assert.equal(resolveNearestCinemaPortal(MEOWHUB_CINEMA_SPAWN.x, MEOWHUB_CINEMA_SPAWN.z), null);
  assert.equal(resolveNearestCinemaPortal(0, -1.9)?.portal.id, 'clubs');
  assert.equal(resolveNearestCinemaPortal(-3.2, -1.5)?.portal.id, 'quick-join');
  assert.equal(resolveNearestCinemaPortal(3.2, -1.5)?.portal.id, 'host');
});

test('pickDirectClubRoom enters one of the 14 real 3D rooms immediately and supports optimistic snapshot across room switches', () => {
  const summaries = PRESET_MULTIPLAYER_ROOMS.map((r) => ({
    ...r,
    playerCount: 0,
    activeMode: 'speaking-club' as const,
  }));

  const a2Room = pickDirectClubRoom(summaries, 'A2', 'all');
  assert.ok(SPEAKING_CLUB_ROOMS.some((r) => r.roomId === a2Room.roomId));

  // Explicit Starlight Observatory switch keeps valid room metadata & self player spawn
  const obs = buildOptimisticRoomSummary(
    {
      roomId: 'observatory-club',
      themeId: 'starlight-observatory',
    },
    summaries
  );
  assert.equal(obs.title, 'Starlight Observatory');
  assert.equal(obs.locationId, 'observatory');

  const self = buildOptimisticSelfPlayer({
    playerId: 'guest-1234',
    nickname: 'StarCat',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
    isAccountLinked: false,
    room: obs,
  });
  assert.equal(self.playerId, 'guest-1234');
  assert.equal(self.pos.y, 0);

  // Cozy Real Estate Lounge works directly as fallback even with empty server list
  const fallback = pickDirectClubRoom([], 'B1', 'all');
  assert.ok(fallback.roomId.length > 0);
  assert.ok(SPEAKING_CLUB_ROOMS.some((r) => r.roomId === fallback.roomId));
});

test('resolveMeowhubEscapeAction prioritizes blockers -> drawers -> catalog -> back-to-hub -> exit', () => {
  assert.equal(
    resolveMeowhubEscapeAction({
      blockerOpen: true,
      roomsDrawerOpen: true,
      chatDrawerOpen: false,
      catalogViewOpen: false,
      inRoom: true,
    }),
    'ignore'
  );
  assert.equal(
    resolveMeowhubEscapeAction({
      blockerOpen: false,
      roomsDrawerOpen: true,
      chatDrawerOpen: false,
      catalogViewOpen: false,
      inRoom: true,
    }),
    'close-drawer'
  );
  assert.equal(
    resolveMeowhubEscapeAction({
      blockerOpen: false,
      roomsDrawerOpen: false,
      chatDrawerOpen: false,
      catalogViewOpen: true,
      inRoom: true,
    }),
    'close-catalog'
  );
  assert.equal(
    resolveMeowhubEscapeAction({
      blockerOpen: false,
      roomsDrawerOpen: false,
      chatDrawerOpen: false,
      catalogViewOpen: false,
      inRoom: true,
    }),
    'back-to-hub'
  );
  assert.equal(
    resolveMeowhubEscapeAction({
      blockerOpen: false,
      roomsDrawerOpen: false,
      chatDrawerOpen: false,
      catalogViewOpen: false,
      inRoom: false,
    }),
    'exit'
  );
});

test('Meowhub Cinema Hub camera, WebGL lifecycle, direct-entry contracts, and forbidden files hold', () => {
  const cam = evaluateCinemaHubCameraPose(0, MEOWHUB_CINEMA_SPAWN.z);
  assert.ok(cam.posZ > 4.5 && cam.targetZ < 0);

  const stageSrc = readProjectFile('src/three/MeowhubCinemaHubStage.tsx');
  assert.ok(stageSrc.includes('visibilitychange'));
  assert.ok(stageSrc.includes('webglcontextlost'));
  assert.ok(stageSrc.includes('webglcontextrestored'));
  assert.ok(stageSrc.includes('reducedMotion'));
  assert.ok(stageSrc.includes('staticSceneMode'));
  assert.ok(stageSrc.includes('renderer.dispose()'));
  assert.ok(stageSrc.includes('envTex.dispose()'));

  const hubSrc = readProjectFile('src/components/MeowhubCinemaHub.tsx');
  assert.ok(hubSrc.includes('data-testid="meowhub-cinema-hub"'));
  assert.ok(hubSrc.includes('data-testid="door-hub-exit-btn"'));
  assert.ok(hubSrc.includes('data-testid="door-hub-quick-strip"'));
  assert.equal(hubSrc.includes("from 'three'"), false);

  const mpSrc = readProjectFile('src/components/MultiplayerView.tsx');
  assert.ok(mpSrc.includes('pickDirectClubRoom'));
  assert.ok(mpSrc.includes('data-testid="meowhub-rooms-drawer"'));
  assert.ok(mpSrc.includes('data-testid="meowhub-overlay-collapse-btn"'));
  assert.ok(mpSrc.includes('data-testid="meowhub-view-mode-toggle"'));
  assert.ok(mpSrc.includes('data-meowhub-overlay-open='));

  const appSrc = readProjectFile('src/App.tsx');
  assert.ok(appSrc.includes("import('./components/MeowhubCinemaHub')"));
  assert.ok(appSrc.includes('[data-meowhub-overlay-open="true"]'));

  // CatMultiplayerStage must pause on hidden tab and respect staticSceneMode
  const mpStageSrc = readProjectFile('src/three/CatMultiplayerStage.tsx');
  assert.ok(mpStageSrc.includes('visibilitychange'));
  assert.ok(mpStageSrc.includes('staticSceneMode'));
});
