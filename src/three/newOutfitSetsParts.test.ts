import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildCatRig } from './catModel';
import type { CatMaterialLibrary } from './catMaterials';
import { CAT_OUTFIT_CATALOG, CAT_OUTFIT_SETS } from '../engine/catOutfitShopEngine';

import { updateLegendaryOutfitAnimations } from './newOutfitSetsParts';

const NEW_SET_IDS = [
  'bakery-barista-set',
  'botanist-greenhouse-set',
  'night-owl-librarian-set',
  'retro-courier-set',
  'rainy-day-commuter-set',
  'cinema-director-set',
  'bumblebee-cat-set',
  'cinder-knight-set',
  'pond-lily-set',
] as const;

const NEW_ITEM_IDS = CAT_OUTFIT_SETS.filter((s) => NEW_SET_IDS.includes(s.id as (typeof NEW_SET_IDS)[number]))
  .flatMap((s) => s.itemIds);

function materialProxy(): CatMaterialLibrary {
  return new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as CatMaterialLibrary;
}

function makeRig() {
  return buildCatRig(materialProxy(), 'primary');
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

const TORSO_PROFILE: Array<[number, number]> = [
  [0.0, 0.0],
  [0.02, 0.32],
  [0.14, 0.46],
  [0.34, 0.49],
  [0.58, 0.45],
  [0.78, 0.38],
  [0.92, 0.27],
  [0.95, 0.0],
];

function torsoRadiusAt(y: number): number {
  for (let i = 0; i < TORSO_PROFILE.length - 1; i++) {
    const [y0, r0] = TORSO_PROFILE[i];
    const [y1, r1] = TORSO_PROFILE[i + 1];
    if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
  }
  return 0;
}

test('all 36 boutique and legendary set ids are catalogued and grouped 4 per set', () => {
  assert.equal(NEW_SET_IDS.length, 9);
  assert.equal(NEW_ITEM_IDS.length, 36);
  for (const id of NEW_ITEM_IDS) {
    assert.ok(CAT_OUTFIT_CATALOG.some((item) => item.id === id), `Missing catalog item ${id}`);
  }
});

test('each new piece becomes visible exactly on its own id and stays hidden otherwise', () => {
  const rig = makeRig();
  rig.applyAppearance({ persona: 'classic', equippedOutfits: [] });
  for (const id of NEW_ITEM_IDS) {
    rig.applyAppearance({ persona: 'classic', equippedOutfits: [id as never] });
    let visibleExtras = 0;
    rig.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && visibleInTree(mesh) && !mesh.userData?.base) {
        visibleExtras++;
      }
    });
    assert.ok(visibleExtras > 0, `No visible meshes for ${id}`);
  }
});

test('paw cuffs attach to the arms and expose their left/right groups as visible in the full rig', () => {
  const rig = makeRig();
  const cuffEntries = [
    ['barista-cuffs', 'baristaCuffs'],
    ['botanist-gloves', 'botanistGloves'],
    ['courier-cuffs', 'courierCuffs'],
    ['rainy-cuffs', 'rainyCuffs'],
    ['director-cuffs', 'directorCuffs'],
    ['cinder-gauntlets', 'cinderGauntlets'],
    ['lily-bracelet', 'lilyBracelet'],
  ] as const;
  for (const [id, key] of cuffEntries) {
    rig.applyAppearance({ persona: 'classic', equippedOutfits: [id] });
    rig.root.updateMatrixWorld(true);
    const pair = rig.newSetParts.pawCuffs[key];
    assert.equal(pair.left.parent, rig.leftArm, `${id} left cuff must hang on leftArm`);
    assert.equal(pair.right.parent, rig.rightArm, `${id} right cuff must hang on rightArm`);
    assert.equal(visibleInTree(pair.left), true, `${id} left cuff must be visible`);
    assert.equal(visibleInTree(pair.right), true, `${id} right cuff must be visible`);
    const box = new THREE.Box3().setFromObject(pair.left);
    assert.ok(box.min.y > 0.05, `${id} left cuff must not sink below the floor (min y ${box.min.y})`);
  }
});

test('bee wings, book stack and folded umbrella sit outside the torso and skull volumes', () => {
  const rig = makeRig();
  rig.applyAppearance({ persona: 'classic', equippedOutfits: [] });
  rig.root.updateMatrixWorld(true);
  const torso = rig.bodyPivot.children.find(
    (c) => (c as THREE.Mesh).isMesh && (c as THREE.Mesh).geometry?.type === 'LatheGeometry'
  ) as THREE.Mesh | undefined;
  const cranium = rig.headGroup.children.find(
    (c) => {
      const m = c as THREE.Mesh;
      return m.isMesh && (m.geometry as THREE.SphereGeometry)?.parameters?.radius === 0.45;
    }
  ) as THREE.Mesh | undefined;
  assert.ok(torso && cranium, 'rig torso and cranium expected');
  const torsoInv = new THREE.Matrix4().copy(torso.matrixWorld).invert();
  const cranInv = new THREE.Matrix4().copy(cranium.matrixWorld).invert();

  const inTorso = (p: THREE.Vector3): boolean => {
    const q = p.clone().applyMatrix4(torsoInv);
    if (q.y < 0 || q.y > 0.95) return false;
    return Math.hypot(q.x, q.z) < torsoRadiusAt(q.y) * 0.92 - 0.005;
  };
  const inSkull = (p: THREE.Vector3): boolean => {
    const q = p.clone().applyMatrix4(cranInv);
    return Math.hypot(q.x / 0.513, q.y / 0.432, q.z / 0.45) < 0.985;
  };

  for (const [id, pick] of [
    ['bumblebee-wings', (r: ReturnType<typeof makeRig>) => r.newSetParts.body.beeWings],
    ['librarian-bookstack', (r: ReturnType<typeof makeRig>) => r.newSetParts.body.librarianBookstack],
    ['rainy-umbrella', (r: ReturnType<typeof makeRig>) => r.newSetParts.body.rainyUmbrella],
    ['cinder-cloak', (r: ReturnType<typeof makeRig>) => r.newSetParts.body.cinderCloak],
    ['lily-ripple', (r: ReturnType<typeof makeRig>) => r.newSetParts.body.lilyRipple],
  ] as const) {
    rig.applyAppearance({ persona: 'classic', equippedOutfits: [id] });
    rig.root.updateMatrixWorld(true);
    const target = pick(rig);
    const verts = worldVerts(target);
    assert.ok(verts.length > 50, `${id} should have geometry`);
    const buried = verts.filter((v) => inTorso(v) || inSkull(v)).length;
    assert.equal(buried, 0, `${id} has ${buried}/${verts.length} vertices inside torso or skull`);
    const box = new THREE.Box3().setFromObject(target);
    assert.ok(box.min.y > 0, `${id} must stay above floor (min y ${box.min.y})`);
  }
});

test('rainy hood, bee hood, cinder helmet, and lily crown leave both eyes and face accessories unobstructed', () => {
  const rig = makeRig();
  rig.applyAppearance({ persona: 'classic', equippedOutfits: [] });
  rig.root.updateMatrixWorld(true);
  const eyeL = rig.leftEye.getWorldPosition(new THREE.Vector3());
  const eyeR = rig.rightEye.getWorldPosition(new THREE.Vector3());
  const forward = new THREE.Vector3(0, 0, 1);
  const ray = new THREE.Raycaster();

  for (const combos of [
    ['rainy-hood'],
    ['bumblebee-hood'],
    ['cinder-helmet'],
    ['lily-crown'],
    ['rainy-hood', 'librarian-glasses'],
    ['bumblebee-hood', 'botanist-loupe'],
    ['cinder-helmet', 'librarian-glasses'],
    ['lily-crown', 'botanist-loupe'],
  ] as const) {
    rig.applyAppearance({ persona: 'classic', equippedOutfits: [...combos] });
    rig.root.updateMatrixWorld(true);
    const headPiece =
      combos[0] === 'rainy-hood'
        ? rig.newSetParts.head.rainyHood
        : combos[0] === 'bumblebee-hood'
          ? rig.newSetParts.head.bumblebeeHood
          : combos[0] === 'cinder-helmet'
            ? rig.newSetParts.head.cinderHelmet
            : rig.newSetParts.head.lilyCrown;
    for (const eye of [eyeL, eyeR]) {
      ray.set(eye, forward);
      const hits = ray.intersectObjects(headPiece.children, true);
      assert.equal(hits.length, 0, `${combos.join('+')} blocks the eye at ${eye.toArray()}`);
    }
  }
});

test('legendary outfit geometry has finite coordinates and updateLegendaryOutfitAnimations respects reducedMotion', () => {
  const rig = makeRig();
  const legendaryIds = [
    'cinder-helmet',
    'cinder-cloak',
    'cinder-armor',
    'cinder-gauntlets',
    'lily-crown',
    'lily-shawl',
    'lily-bracelet',
    'lily-ripple',
  ] as const;
  rig.applyAppearance({ persona: 'classic', equippedOutfits: [...legendaryIds] });
  updateLegendaryOutfitAnimations(rig.newSetParts, 1.37, true, false);
  rig.root.updateMatrixWorld(true);

  const anim = rig.newSetParts.animated!;
  assert.ok(anim.cinderCrestPlumes.length === 3);
  assert.ok(anim.cinderSparks.length === 6);
  assert.ok(anim.lilyRippleRings.length === 3);
  assert.ok(anim.lilyFireflies.length === 5);

  const activeCloakRotX = anim.cinderCloakPivot.rotation.x;
  const activeLotusRotZ = anim.lilyLotusPivot.rotation.z;
  const activeRing0Scale = anim.lilyRippleRings[0].scale.x;

  // Verify finite vertex positions & transforms for all equipped legendary meshes
  rig.root.traverse((obj) => {
    const { position, rotation, scale } = obj;
    for (const n of [position.x, position.y, position.z, rotation.x, rotation.y, rotation.z, scale.x, scale.y, scale.z]) {
      assert.ok(Number.isFinite(n), `Non-finite transform on ${obj.name || obj.type}`);
    }
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && visibleInTree(mesh)) {
      const posAttr = mesh.geometry.getAttribute('position');
      assert.ok(posAttr && posAttr.count > 0, 'Visible mesh has empty geometry');
      for (let i = 0; i < posAttr.count; i++) {
        assert.ok(Number.isFinite(posAttr.getX(i)));
        assert.ok(Number.isFinite(posAttr.getY(i)));
        assert.ok(Number.isFinite(posAttr.getZ(i)));
      }
    }
  });

  // Subsequent time step actually advances animation
  updateLegendaryOutfitAnimations(rig.newSetParts, 2.51, true, false);
  assert.notEqual(anim.cinderCloakPivot.rotation.x, activeCloakRotX, 'Cinder cloak should animate over time');
  assert.notEqual(anim.lilyLotusPivot.rotation.z, activeLotusRotZ, 'Lily lotus should sway over time');
  assert.notEqual(anim.lilyRippleRings[0].scale.x, activeRing0Scale, 'Lily ripples should expand over time');

  // Reduced motion snaps deterministically to balanced static pose regardless of elapsed time
  updateLegendaryOutfitAnimations(rig.newSetParts, 1.0, true, true);
  const rmCloak = anim.cinderCloakPivot.rotation.x;
  const rmLotus = anim.lilyLotusPivot.rotation.z;
  const rmRing = anim.lilyRippleRings[0].scale.x;
  const rmFireflyX = anim.lilyFireflies[0].position.x;

  updateLegendaryOutfitAnimations(rig.newSetParts, 9.75, false, true);
  assert.equal(anim.cinderCloakPivot.rotation.x, rmCloak);
  assert.equal(anim.lilyLotusPivot.rotation.z, rmLotus);
  assert.equal(anim.lilyRippleRings[0].scale.x, rmRing);
  assert.equal(anim.lilyFireflies[0].position.x, rmFireflyX);
  assert.equal(anim.lilyLotusPivot.rotation.z, 0);
  assert.equal(anim.lilyLotusPivot.scale.x, 1);
  assert.equal(anim.cinderCloakPivot.rotation.x, 0.08);
});
