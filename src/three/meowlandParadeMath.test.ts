import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  PARADE_BRIDGE_SPANS,
  computeParadeWrapLimit,
  getParadeGroundY,
  wrapParadeX,
} from './meowlandParadeMath.ts';
import {
  applyParadePaletteTheme,
  buildMeowlandParadeEnvironment,
  createParadePaletteMaterials,
} from './meowlandParadeProps.ts';

const WORKSPACE_ROOT = process.cwd();

test('computeParadeWrapLimit keeps cat spawn and despawn strictly outside camera frustum at 1440px and 390px', () => {
  // Desktop 1440x248: fov 26deg, z 15.2, walker plane 1.35
  const desktopAspect = 1440 / 248;
  const desktopDist = 15.2 - 1.35;
  const desktopVisibleHalfWidth =
    desktopDist * Math.tan(((26 * Math.PI) / 180) * 0.5) * desktopAspect;
  const desktopWrap = computeParadeWrapLimit({
    fovDeg: 26,
    aspect: desktopAspect,
    cameraZ: 15.2,
  });

  assert.ok(desktopWrap > desktopVisibleHalfWidth + 2.5);
  assert.ok(desktopWrap > 20, `expected >20m wrap limit for 1440px band, got ${desktopWrap}`);

  // Mobile 390x176: fov 33deg, z 12.6, walker plane 1.35
  const mobileAspect = 390 / 176;
  const mobileDist = 12.6 - 1.35;
  const mobileVisibleHalfWidth =
    mobileDist * Math.tan(((33 * Math.PI) / 180) * 0.5) * mobileAspect;
  const mobileWrap = computeParadeWrapLimit({
    fovDeg: 33,
    aspect: mobileAspect,
    cameraZ: 12.6,
  });

  assert.ok(mobileWrap > mobileVisibleHalfWidth + 2.5);
  assert.ok(mobileWrap >= 12.5);
});

test('wrapParadeX wraps walkers smoothly across [-wrapLimit, +wrapLimit] without clipping', () => {
  const limit = 21.8;
  assert.ok(Math.abs(wrapParadeX(22.1, limit) - -21.5) < 1e-9);
  assert.ok(Math.abs(wrapParadeX(-22.1, limit) - 21.5) < 1e-9);
  assert.equal(wrapParadeX(4.25, limit), 4.25);
});

test('getParadeGroundY stays grounded on promenade and arches smoothly across tidal footbridges', () => {
  assert.equal(getParadeGroundY(0), 0.08);
  assert.equal(getParadeGroundY(-18), 0.08);
  assert.equal(getParadeGroundY(18), 0.08);

  for (const [start, end] of PARADE_BRIDGE_SPANS) {
    const mid = (start + end) / 2;
    assert.ok(Math.abs(getParadeGroundY(start) - 0.08) < 1e-6);
    assert.ok(Math.abs(getParadeGroundY(end) - 0.08) < 1e-6);
    assert.ok(getParadeGroundY(mid) > 0.16);
  }
});

test('buildMeowlandParadeEnvironment constructs grounded 3D island props inside hero camera headroom and open harbor water', () => {
  const scene = new THREE.Scene();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const palette = createParadePaletteMaterials(THREE, (m) => {
    mats.push(m);
    return m;
  });
  const built = buildMeowlandParadeEnvironment(THREE, scene, palette, (g) => {
    geos.push(g);
    return g;
  });

  applyParadePaletteTheme(palette, true);
  assert.equal(palette.matTurf.color.getHex(), 0x174033);
  assert.equal(palette.matTurfKnoll.color.getHex(), 0x1d4f3f);
  assert.equal(palette.matAwning.color.getHex(), 0x15805d);

  scene.updateMatrixWorld(true);

  let maxY = -Infinity;
  let meshCount = 0;
  const box = new THREE.Box3();
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshCount++;
      box.setFromObject(obj);
      assert.ok(Number.isFinite(box.max.y) && Number.isFinite(box.min.y));
      if (box.max.y > maxY) maxY = box.max.y;
    }
  });

  assert.ok(meshCount >= 90, `expected rich composite 3D island props, got ${meshCount} meshes`);
  // 1440x248 top visible headroom at z=-2 is ~5.12m; keep highest spire <= 4.75m
  assert.ok(maxY <= 4.75, `tallest hero landmark (${maxY.toFixed(2)}m) should fit inside frustum`);

  // Sailboat sits strictly inside the open harbor cove bay (x in [11.4, 18.8], z in [-2.9, +0.45])
  const boatBox = new THREE.Box3().setFromObject(built.sailboat);
  assert.ok(boatBox.min.x > 11.4 && boatBox.max.x < 18.8);
  assert.ok(boatBox.min.z > -2.9 && boatBox.max.z < 0.45);
  assert.ok(built.lighthouseWorldPos[0] > 11.4 && built.lighthouseWorldPos[0] < 16.5);

  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
});

test('MeowlandCatParade3D uses dynamic frustum wrapping, safe WebGL lifecycle, and 3D coastal props', () => {
  const paradeSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/components/MeowlandCatParade3D.tsx'),
    'utf8'
  );
  const propsSrc = fs.readFileSync(
    path.join(WORKSPACE_ROOT, 'src/three/meowlandParadeProps.ts'),
    'utf8'
  );

  assert.ok(paradeSrc.includes('computeParadeWrapLimit'));
  assert.ok(paradeSrc.includes('wrapParadeX'));
  assert.ok(paradeSrc.includes('getParadeGroundY'));
  assert.ok(paradeSrc.includes('createSafeWebGLRenderer'));
  assert.ok(!paradeSrc.includes('loseContext'));

  assert.ok(propsSrc.includes('buildPalmTree'));
  assert.ok(propsSrc.includes('buildPineTree'));
  assert.ok(propsSrc.includes('buildBroadleafTree'));
  assert.ok(propsSrc.includes('buildBoulderCluster'));
  assert.ok(propsSrc.includes('buildFootbridge'));
  assert.ok(propsSrc.includes('buildCottage'));
  assert.ok(propsSrc.includes('sailboat'));
  assert.ok(propsSrc.includes('0x174033'));
  assert.ok(propsSrc.includes('0x1d4f3f'));
});
