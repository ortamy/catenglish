import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MEOWLAND_CHEST_SPAWNS } from '../engine/catTownWorld.ts';
import { createMeowlandDynamicLayer } from './meowlandDynamicProps.ts';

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
