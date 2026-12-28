import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import { TOWN_LOCATIONS } from '../engine/catTownWorld.ts';
import { ARCHIPELAGO_OFFSHORE_IDS } from '../engine/meowlandArchipelagoEngine.ts';
import { createCatMaterialLibrary } from './catMaterials.ts';
import { buildCatTownEnvironment } from './catTownProps.ts';

function withMockCanvasDocument<T>(fn: () => T): T {
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement() {
      return {
        width: 256,
        height: 256,
        style: {},
        getContext() {
          return {
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            font: '',
            textAlign: '',
            textBaseline: '',
            globalAlpha: 1,
            shadowColor: '',
            shadowBlur: 0,
            fillRect() {},
            clearRect() {},
            strokeRect() {},
            beginPath() {},
            closePath() {},
            moveTo() {},
            lineTo() {},
            roundRect() {},
            rect() {},
            clip() {},
            arc() {},
            ellipse() {},
            quadraticCurveTo() {},
            bezierCurveTo() {},
            fill() {},
            stroke() {},
            save() {},
            restore() {},
            translate() {},
            rotate() {},
            scale() {},
            fillText() {},
            strokeText() {},
            setLineDash() {},
            createLinearGradient() {
              return { addColorStop() {} };
            },
            createRadialGradient() {
              return { addColorStop() {} };
            },
            createPattern() {
              return {};
            },
            getImageData() {
              return { data: new Uint8ClampedArray(256 * 256 * 4) };
            },
            putImageData() {},
            drawImage() {},
            measureText() {
              return { width: 10 };
            },
          };
        },
      };
    },
  };
  try {
    return fn();
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  }
}

test('grand-world builds, mounts every archipelago island and updates ferry and idle poses with finite matrices and no InstancedMesh overflow', () => {
  withMockCanvasDocument(() => {
    // Quality and atmospheric policy are owned by the stage/quality engine,
    // not CatTownEnvironment. Exercise the actual renderer contract here.
    const mats = createCatMaterialLibrary(1);
    const env = buildCatTownEnvironment(mats, 'grand-world');
    const verifyWorld = (location: string) => {
      env.root.updateMatrixWorld(true);
      let checked = 0;
      let instCount = 0;
      const instanceMatrix = new THREE.Matrix4();
      env.root.traverse((obj) => {
        checked += 1;
        const e = obj.matrixWorld.elements;
        for (let i = 0; i < 16; i += 1) {
          assert.ok(Number.isFinite(e[i]), `Non-finite matrixWorld element in ${obj.name || obj.type} (${location})`);
        }
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          const im = obj as THREE.InstancedMesh;
          instCount += 1;
          assert.ok(im.count > 0 && im.count <= im.instanceMatrix.count,
            `Invalid InstancedMesh count ${im.name}: ${im.count}/${im.instanceMatrix.count} (${location})`);
          for (let index = 0; index < im.count; index++) {
            im.getMatrixAt(index, instanceMatrix);
            assert.ok(instanceMatrix.elements.every(Number.isFinite), `Non-finite instance ${index} in ${location}`);
          }
        }
      });
      assert.ok(checked > 500, `Expected full grand-world hierarchy for ${location}`);
      // The current mainland builder directly creates nine instanced nature
      // batches (three park, three pine, two palm, one boulder).
      assert.ok(instCount >= 9, `Expected instanced nature batches for ${location}, got ${instCount}`);
    };
    try {
      env.setArchipelagoFerryPose(
        { x: 0, y: 0, z: 24, yaw: 0, rollRad: 0.02, pitchRad: 0.01, wakeActive: true },
        1.2, false,
      );
      verifyWorld('mainland');
      for (const islId of ARCHIPELAGO_OFFSHORE_IDS) {
        assert.equal(env.syncArchipelagoLod(islId, null, 1).mountedIslandId, islId);
        env.updateIdle(0, false);
        env.updateIdle(1.5, false);
        env.updateIdle(2.0, true);
        assert.ok(env.getArchipelagoHitMeshes().terrainHitMeshes.length > 0, `Terrain hit meshes for ${islId}`);
        verifyWorld(islId);
      }
      env.syncArchipelagoLod('lighthouse-port', 'mist-observatory', 0.5);
      env.setLitArchipelagoBeacons(['mist-observatory', 'lantern-cove']);
      env.setCompletedTrials(['trial-1']);
      env.setArchipelagoFerryPose(
        { x: 3, y: 0.1, z: 25, yaw: 0.4, rollRad: 0, pitchRad: 0, wakeActive: true },
        3.1, true,
      );
      env.updateIdle(3.1, false);
      verifyWorld('transition');
    } finally {
      env.dispose();
      mats.dispose();
    }
  });
});

test('all standalone town locations build and animate cleanly without crashing', () => {
  withMockCanvasDocument(() => {
    for (const loc of TOWN_LOCATIONS) {
      const mats = createCatMaterialLibrary(1);
      const env = buildCatTownEnvironment(mats, loc.id);
      env.updateIdle(0, false);
      env.updateIdle(1.25, false);
      env.updateIdle(2.5, true);
      env.root.updateMatrixWorld(true);
      env.root.traverse((obj) => {
        const e = obj.matrixWorld.elements;
        for (let i = 0; i < 16; i += 1) {
          assert.ok(Number.isFinite(e[i]), `Non-finite matrixWorld element in ${loc.id}`);
        }
      });
      env.dispose();
      mats.dispose();
    }
  });
});

test('Three.js standard shader includes required by custom Meowland onBeforeCompile hooks exist', () => {
  const std = THREE.ShaderLib.standard;
  assert.ok(std.vertexShader.includes('#include <common>'));
  assert.ok(std.vertexShader.includes('#include <begin_vertex>'));
  assert.ok(std.fragmentShader.includes('#include <common>'));
  assert.ok(std.fragmentShader.includes('#include <color_fragment>'));
});
