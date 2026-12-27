import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import { TOWN_LOCATIONS } from '../engine/catTownWorld.ts';
import { ARCHIPELAGO_OFFSHORE_IDS } from '../engine/meowlandArchipelagoEngine.ts';
import type { MeowlandQualityTier } from '../engine/meowlandQualityEngine.ts';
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

test('grand-world builds cleanly across all quality tiers and archipelago islands with zero NaN or InstancedMesh overflow', () => {
  withMockCanvasDocument(() => {
    const skyCol = new THREE.Color(0xdcf0f8);
    const fogCol = new THREE.Color(0xdcf0f8);
    const sunCol = new THREE.Color(0xfff1cf);
    const tiers: MeowlandQualityTier[] = ['low', 'balanced', 'high'];

    for (const tier of tiers) {
      const mats = createCatMaterialLibrary(1);
      const env = buildCatTownEnvironment(mats, 'grand-world', tier);
      env.syncAtmosphere(0, 10, 20, skyCol, fogCol, sunCol, 'lighthouse-port');
      env.setArchipelagoFerryPose(
        { x: 0, y: 0, z: 24, yaw: 0, rollRad: 0.02, pitchRad: 0.01, wakeActive: true },
        1.2,
        false
      );
      for (const islId of ARCHIPELAGO_OFFSHORE_IDS) {
        env.syncArchipelagoLod(islId, null, 1);
        env.syncAtmosphere(0, 10, 20, skyCol, fogCol, sunCol, islId);
        env.updateIdle(0, false);
        env.updateIdle(1.5, false);
        env.updateIdle(2.0, true);
        env.getArchipelagoHitMeshes();
      }
      env.syncArchipelagoLod('lighthouse-port', 'mist-observatory', 0.5);
      env.setLitArchipelagoBeacons(['mist-observatory', 'lantern-cove']);
      env.setCompletedTrials(['trial-1']);
      env.setLostCompassQuestState({ phase: 'FOLLOW_ACTIVE', completedSteps: [], litStoneCount: 1 });
      env.setIslandPuzzleState(null);
      env.setQualityTier('low');
      env.setQualityTier('balanced');
      env.setQualityTier('high');
      env.updateIdle(3.1, false);

      env.root.updateMatrixWorld(true);
      let checked = 0;
      let instCount = 0;
      env.root.traverse((obj) => {
        checked += 1;
        const e = obj.matrixWorld.elements;
        for (let i = 0; i < 16; i += 1) {
          assert.ok(Number.isFinite(e[i]), `Non-finite matrixWorld element in ${obj.name || obj.type} (${tier})`);
        }
        if ((obj as THREE.InstancedMesh).isInstancedMesh) {
          const im = obj as THREE.InstancedMesh;
          instCount += 1;
          assert.ok(
            im.count <= im.instanceMatrix.count,
            `InstancedMesh overflow ${im.name}: ${im.count} > ${im.instanceMatrix.count}`
          );
        }
      });
      assert.ok(checked > 500, `Expected full grand-world hierarchy for ${tier}`);
      assert.ok(instCount >= 20, `Expected instanced props/foliage/ships/gulls for ${tier}`);
      env.dispose();
      mats.dispose();
    }
  });
});

test('all standalone town locations build and animate cleanly without crashing', () => {
  withMockCanvasDocument(() => {
    for (const loc of TOWN_LOCATIONS) {
      const mats = createCatMaterialLibrary(1);
      const env = buildCatTownEnvironment(mats, loc.id, 'balanced');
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
