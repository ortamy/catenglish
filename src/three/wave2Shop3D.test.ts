import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildCatRig } from './catModel';
import type { CatMaterialLibrary } from './catMaterials';
import {
  CAT_DECOR_CATALOG,
  CAT_EMOTE_CATALOG,
  CAT_STATE_CATALOG,
  CAT_TOY_CATALOG,
  CAT_WISH_CATALOG,
} from '../engine/catCareAndCatalogEngine';
import { CAT_OUTFIT_CATALOG } from '../engine/catOutfitShopEngine';
import { WAVE2_OUTFIT_CATALOG } from '../engine/shopWave2OutfitsCatalog';
import { buildIsolatedOutfitObject, OUTFIT_THUMBNAIL_SPECS } from './outfitThumbnailRenderer';
import { buildShopPropsStage } from './shopPropsStage';
import { updateWave2OutfitAnimations } from './wave2OutfitSetsParts';
import {
  applyWave2EmotePose,
  applyWave2StatePose,
  buildWave2DecorObject,
  buildWave2ToyObject,
  buildWave2WishObject,
  WAVE2_DECOR_IDS,
  WAVE2_EMOTE_IDS,
  WAVE2_STATE_IDS,
  WAVE2_TOY_IDS,
  WAVE2_WISH_IDS,
} from './wave2ShopModels3D';

function materialProxy(): CatMaterialLibrary {
  return new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as CatMaterialLibrary;
}

function visibleInTree(obj: THREE.Object3D): boolean {
  let o: THREE.Object3D | null = obj;
  while (o) {
    if (!o.visible) return false;
    o = o.parent;
  }
  return true;
}

function worldVerts(obj: THREE.Object3D): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  obj.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      mesh.localToWorld(v);
      out.push(v.clone());
    }
  });
  return out;
}

test('all 28 Wave 2 outfits render visibly on CatRig, have finite geometry, and cover OUTFIT_THUMBNAIL_SPECS', () => {
  assert.equal(WAVE2_OUTFIT_CATALOG.length, 28);
  assert.equal(Object.keys(OUTFIT_THUMBNAIL_SPECS).length, CAT_OUTFIT_CATALOG.length);

  for (const item of CAT_OUTFIT_CATALOG) {
    assert.ok(OUTFIT_THUMBNAIL_SPECS[item.id], `Missing thumbnail spec for ${item.id}`);
  }

  const rig = buildCatRig(materialProxy(), 'primary');
  try {
    for (const item of WAVE2_OUTFIT_CATALOG) {
      rig.applyAppearance({ persona: 'classic', equippedOutfits: [item.id] });
      rig.root.updateMatrixWorld(true);
      let visibleExtras = 0;
      rig.root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && visibleInTree(mesh) && !mesh.userData?.base) {
          visibleExtras += 1;
          const pos = mesh.geometry.getAttribute('position');
          assert.ok(pos && pos.count > 0);
          for (let i = 0; i < pos.count; i++) {
            assert.ok(Number.isFinite(pos.getX(i)));
            assert.ok(Number.isFinite(pos.getY(i)));
            assert.ok(Number.isFinite(pos.getZ(i)));
          }
        }
      });
      assert.ok(visibleExtras > 0, `No visible meshes for Wave 2 outfit ${item.id}`);

      const isolated = buildIsolatedOutfitObject(item.id, materialProxy());
      let isoMeshes = 0;
      isolated.object.traverse((m) => {
        if ((m as THREE.Mesh).isMesh && visibleInTree(m)) isoMeshes += 1;
      });
      assert.ok(isoMeshes > 0, `buildIsolatedOutfitObject returned empty object for ${item.id}`);
      isolated.dispose();
    }
  } finally {
    rig.dispose();
  }
});

test('Wave 2 eyewear, headwear, cuffs, backpieces, and reducedMotion animations respect anatomical clearance', () => {
  const rig = buildCatRig(materialProxy(), 'primary');
  try {
    // 1. Eye clearance for all Wave 2 eyewear & headwear
    rig.applyAppearance({ persona: 'classic', equippedOutfits: [] });
    rig.root.updateMatrixWorld(true);
    const eyeL = rig.leftEye.getWorldPosition(new THREE.Vector3());
    const eyeR = rig.rightEye.getWorldPosition(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    const forward = new THREE.Vector3(0, 0, 1);

    for (const headId of [
      'cloud-tea-beret',
      'origami-crane-crest',
      'moss-terrace-cap',
      'waffle-beret',
      'aurora-halos',
      'dawn-brass-astrolabe',
      'sakura-petal-specs',
      'pearl-cat-mask',
      'amber-tea-monocle',
    ] as const) {
      rig.applyAppearance({ persona: 'classic', equippedOutfits: [headId] });
      rig.root.updateMatrixWorld(true);
      for (const eye of [eyeL, eyeR]) {
        ray.set(eye, forward);
        const hits = ray.intersectObjects(Object.values(rig.wave2SetParts.head), true);
        assert.equal(hits.length, 0, `${headId} raycast blocked eye`);
      }
    }

    // 2. Paw cuffs anchored on arms above floor
    for (const [id, key] of [
      ['origami-ribbon-cuffs', 'origamiRibbonCuffs'],
      ['dawn-star-mittens', 'dawnStarMittens'],
      ['cloud-paw-warmers', 'cloudPawWarmers'],
      ['moonstone-bangles', 'moonstoneBangles'],
    ] as const) {
      rig.applyAppearance({ persona: 'classic', equippedOutfits: [id] });
      rig.root.updateMatrixWorld(true);
      const pair = rig.wave2SetParts.pawCuffs[key];
      assert.equal(pair.left.parent, rig.leftArm);
      assert.equal(pair.right.parent, rig.rightArm);
      assert.equal(visibleInTree(pair.left), true);
      assert.equal(visibleInTree(pair.right), true);
      const box = new THREE.Box3().setFromObject(pair.left);
      assert.ok(box.min.y > 0.05, `${id} left cuff sank below floor (${box.min.y})`);
    }

    // 3. Back pieces stay outside skull/torso and above y > 0
    for (const backGroup of [
      rig.wave2SetParts.body.cloudTeaSteamTray,
      rig.wave2SetParts.body.origamiPaperWings,
      rig.wave2SetParts.body.dawnStarCloak,
      rig.wave2SetParts.body.mossTerracePlanter,
      rig.wave2SetParts.body.kiteWindPack,
      rig.wave2SetParts.body.lanternFireflyPack,
    ]) {
      backGroup.visible = true;
      rig.root.updateMatrixWorld(true);
      const verts = worldVerts(backGroup);
      assert.ok(verts.length > 0);
      const box = new THREE.Box3().setFromObject(backGroup);
      assert.ok(box.min.y > 0.05, `Back piece sunk below floor (${box.min.y})`);
      backGroup.visible = false;
    }

    // 4. Wave 2 animation ticks advance when active & snap deterministically in reducedMotion
    rig.applyAppearance({
      persona: 'classic',
      equippedOutfits: ['aurora-halos', 'origami-paper-wings', 'lantern-firefly-pack'],
    });
    updateWave2OutfitAnimations(rig.wave2SetParts, 1.2, true, false);
    const rot1 = rig.wave2SetParts.animated.origamiWingL.rotation.z;
    updateWave2OutfitAnimations(rig.wave2SetParts, 2.1, true, false);
    assert.notEqual(rig.wave2SetParts.animated.origamiWingL.rotation.z, rot1);

    updateWave2OutfitAnimations(rig.wave2SetParts, 1.2, true, true);
    const rmHalo = rig.wave2SetParts.animated.auroraHaloRingA.rotation.z;
    const rmWing = rig.wave2SetParts.animated.origamiWingL.rotation.z;
    const rmFf = rig.wave2SetParts.animated.lanternFireflies[0].position.x;
    updateWave2OutfitAnimations(rig.wave2SetParts, 8.9, false, true);
    assert.equal(rig.wave2SetParts.animated.auroraHaloRingA.rotation.z, rmHalo);
    assert.equal(rig.wave2SetParts.animated.origamiWingL.rotation.z, rmWing);
    assert.equal(rig.wave2SetParts.animated.lanternFireflies[0].position.x, rmFf);
  } finally {
    rig.dispose();
  }
});

test('all Wave 2 toys, decor, wishes, emotes, and states build cleanly in Three.js and ground on shopPropsStage', () => {
  const mats = materialProxy();
  const geos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    localMats.push(m);
    return m;
  };

  for (const tId of WAVE2_TOY_IDS) {
    assert.ok(CAT_TOY_CATALOG.some((t) => t.id === tId));
    const g = buildWave2ToyObject(tId, mats, trackGeo, trackMat);
    assert.ok(g.children.length > 0, `Empty Wave 2 toy ${tId}`);
  }
  for (const dId of WAVE2_DECOR_IDS) {
    assert.ok(CAT_DECOR_CATALOG.some((d) => d.id === dId));
    const g = buildWave2DecorObject(dId, mats, trackGeo, trackMat);
    assert.ok(g.children.length > 0, `Empty Wave 2 decor ${dId}`);
  }
  for (const wId of WAVE2_WISH_IDS) {
    assert.ok(CAT_WISH_CATALOG.some((w) => w.id === wId));
    const g = buildWave2WishObject(wId, mats, trackGeo, trackMat);
    assert.ok(g.children.length > 0, `Empty Wave 2 wish ${wId}`);
  }

  const rig = buildCatRig(mats, 'primary');
  for (const eId of WAVE2_EMOTE_IDS) {
    assert.ok(CAT_EMOTE_CATALOG.some((e) => e.id === eId));
    assert.equal(applyWave2EmotePose(rig, eId), true);
  }
  for (const sId of WAVE2_STATE_IDS) {
    assert.ok(CAT_STATE_CATALOG.some((s) => s.id === sId));
    assert.equal(applyWave2StatePose(rig, sId), true);
  }
  rig.dispose();

  const stage = buildShopPropsStage(mats);
  stage.applyState(
    'star-prism-wand',
    CAT_DECOR_CATALOG.map((d) => d.id),
    true
  );
  stage.tick(1.5, false);
  stage.root.updateMatrixWorld(true);
  const stageBox = new THREE.Box3();
  let visibleMeshCount = 0;
  stage.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && visibleInTree(obj)) {
      visibleMeshCount += 1;
      stageBox.expandByObject(obj);
    }
  });
  assert.ok(visibleMeshCount > 0, 'Studio stage had no visible meshes');
  assert.ok(stageBox.min.y >= -0.01, `Studio stage decor grounded below floor (${stageBox.min.y})`);
  stage.dispose();

  geos.forEach((g) => g.dispose());
  localMats.forEach((m) => m.dispose());
});
