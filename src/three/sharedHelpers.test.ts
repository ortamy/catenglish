import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createCorkBoardTexture,
  createPlaymatTexture,
  createTextureRegistry,
  createWainscotTexture,
  createWoodPlankTexture,
} from './proceduralTextures';
import {
  createBookshelfProp,
  createLeafyPlanterProp,
  createPalmClusterProp,
  createPipedCushionProp,
  createSlatCrateProp,
  createStudioBackdropRig,
  createWarmSconceProp,
  type PropHandle,
} from './sharedPropBuilders';
import {
  createManagedRenderLoop,
  detectSoftwareWebGL,
  resetSoftwareWebGLCache,
} from './webglLifecycle';

test('proceduralTextures create <=512 SSR-safe textures and registry tracks/disposes all entries', () => {
  const registry = createTextureRegistry();
  const wood = registry.track(createWoodPlankTexture({ repeat: [2, 3], maxAnisotropy: 16 }));
  const cork = registry.track(createCorkBoardTexture());
  const wainscot = registry.track(createWainscotTexture());
  const playmat = registry.track(createPlaymatTexture());

  assert.equal(registry.count(), 4);
  for (const tex of [wood, cork, wainscot, playmat]) {
    assert.ok(tex instanceof THREE.Texture);
    assert.equal(tex.colorSpace, THREE.SRGBColorSpace);
    const img = tex.image as { width: number; height: number } | undefined;
    if (img) {
      assert.ok(img.width <= 512 && img.height <= 512, 'Procedural texture dimensions must remain <= 512');
    }
  }
  assert.equal(wood.wrapS, THREE.RepeatWrapping);
  assert.equal(wood.wrapT, THREE.RepeatWrapping);
  assert.equal(wood.repeat.x, 2);
  assert.equal(wood.repeat.y, 3);
  assert.ok(wood.anisotropy <= 8, 'anisotropy should clamp safely');

  registry.dispose();
  assert.equal(registry.count(), 0);
});

test('sharedPropBuilders populate InstancedMesh boundingSphere and cleanly dispose geometries/materials', () => {
  const handles: PropHandle[] = [
    createStudioBackdropRig({ curved: false }),
    createStudioBackdropRig({ curved: true }),
    createBookshelfProp({ includeGlobe: true }),
    createLeafyPlanterProp({ includeStand: true, leafCount: 12 }),
    createPalmClusterProp({ frondCount: 7 }),
    createPipedCushionProp({ radius: 0.5, height: 0.12 }),
    createSlatCrateProp(),
    createWarmSconceProp(),
  ];

  let instancedCount = 0;
  let totalMeshes = 0;

  for (const h of handles) {
    assert.ok(h.group instanceof THREE.Group);
    assert.ok(h.group.children.length > 0, `${h.group.name} should contain meshes`);
    h.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        totalMeshes++;
      }
      if (obj instanceof THREE.InstancedMesh) {
        instancedCount++;
        assert.ok(
          obj.boundingSphere !== null && obj.boundingSphere.radius > 0,
          `${h.group.name} InstancedMesh must call computeBoundingSphere()`
        );
      }
    });
  }

  assert.ok(instancedCount >= 5, 'Expected InstancedMesh usage for books, leaves, fronds, and crate slats');
  assert.ok(totalMeshes >= 20, 'Expected rich multi-mesh composite props');

  handles.forEach((h) => h.dispose());
});

test('webglLifecycle safely detects software WebGL in Node and manages staticSceneMode render loops', () => {
  resetSoftwareWebGLCache();
  assert.equal(detectSoftwareWebGL(), true, 'Node headless environment without document must fall back cleanly');

  const fakeDomElement = {
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const fakeRenderer = {
    domElement: fakeDomElement,
    getContext: () => null,
  } as unknown as THREE.WebGLRenderer;

  let ticks = 0;
  let lastDt = -1;
  const loop = createManagedRenderLoop({
    renderer: fakeRenderer,
    isSoftwareGl: true,
    staticSceneMode: () => true,
    onTick: (dt) => {
      ticks++;
      lastDt = dt;
    },
  });

  loop.start();
  assert.equal(ticks, 1, 'staticSceneMode should render once without scheduling ongoing frames');
  assert.equal(lastDt, 0);
  assert.equal(loop.isDisposed(), false);

  loop.dispose();
  assert.equal(loop.isDisposed(), true);
  loop.start();
  assert.equal(ticks, 1, 'disposed loop must not tick again');
});
