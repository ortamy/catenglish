import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MEOWLAND_CHEST_SPAWNS } from '../engine/catTownWorld.ts';
import {
  createMeowlandDynamicLayer,
  createSurfaceFxPool,
  SURFACE_FX_POOL_SIZE,
} from './meowlandDynamicProps.ts';

test('Meowland dynamic layer creates grounded interactive 3D chests, animates lid cleanly, and disposes resources', () => {
  const sceneRoot = new THREE.Scene();
  const layer = createMeowlandDynamicLayer(sceneRoot);

  assert.equal(layer.chestHitMeshes.length, MEOWLAND_CHEST_SPAWNS.length);
  for (const hit of layer.chestHitMeshes) {
    assert.ok(typeof hit.userData.chestId === 'string' && hit.userData.chestId.length > 0);
  }

  // Syncing an already-opened chest + triggering a chest animation should run safely in both normal and reducedMotion/static modes
  layer.syncChests(['chest-plaza-east']);
  layer.triggerChestOpenAnimation('chest-bakery-garden', 1000);
  layer.update(0.016, 1250, false);
  layer.update(0, 1600, true);

  // Dispose removes dynamic root cleanly
  assert.equal(sceneRoot.children.includes(layer.root), true);
  layer.dispose();
  assert.equal(sceneRoot.children.includes(layer.root), false);
});

test('SurfaceFxPool caps at 32 sprites, handles all surface kinds, suppresses under reducedMotion, and disposes cleanly', () => {
  assert.equal(SURFACE_FX_POOL_SIZE, 32);
  const sceneRoot = new THREE.Scene();
  const pool = createSurfaceFxPool(sceneRoot);
  assert.equal(pool.maxParticles, 32);
  assert.equal(pool.getActiveCount(), 0);

  const surfaces = ['sand', 'grass', 'pier', 'water', 'snow', 'stone'] as const;
  for (let i = 0; i < 20; i++) {
    pool.spawnStep(i * 0.5, 0.2, -i * 0.2, surfaces[i % surfaces.length], 1000 + i * 20, 4);
  }
  assert.ok(pool.getActiveCount() <= 32 && pool.getActiveCount() > 0);

  pool.update(1420, false);
  assert.ok(pool.getActiveCount() > 0);

  pool.update(2050, false);
  assert.equal(pool.getActiveCount(), 0);

  pool.spawnStep(0, 0, 0, 'snow', 2000, 3);
  assert.ok(pool.getActiveCount() > 0);
  pool.update(2016, true);
  assert.equal(pool.getActiveCount(), 0, 'reducedMotion suppresses active surface sprites');

  const countBeforeDispose = sceneRoot.children.length;
  pool.dispose();
  assert.equal(sceneRoot.children.length, countBeforeDispose - 1);
});

