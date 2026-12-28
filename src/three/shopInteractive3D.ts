import * as THREE from 'three';
import { createRoomEnvironmentTexture, createSafeWebGLRenderer } from './webglLifecycle';
import { CAT_OUTFIT_SETS, type CatOutfitSetId } from '../engine/catOutfitShopEngine';
import type {
  CatDecorId,
  CatEmoteId,
  CatOutfitId,
  CatPersonaId,
  CatStateId,
  CatToyId,
  CatWishId,
} from '../types/learning';
import { createCatMaterialLibrary, type CatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import {
  buildIsolatedOutfitObject,
  OUTFIT_THUMBNAIL_SPECS,
  PERSONA_THUMBNAIL_SPECS,
} from './outfitThumbnailRenderer';
import {
  applyWave2EmotePose,
  applyWave2StatePose,
  buildWave2DecorObject,
  buildWave2ToyObject,
  buildWave2WishObject,
  WAVE2_DECOR_IDS,
  WAVE2_STATE_RING_COLOR,
  WAVE2_TOY_IDS,
  WAVE2_WISH_IDS,
} from './wave2ShopModels3D';
import { updateWave2OutfitAnimations } from './wave2OutfitSetsParts';

import type { CryptoItemId } from '../types/cryptoStore';
import type { PlategaTariffId } from '../types/platega';

export type ShopPreviewKind =
  | 'outfit'
  | 'set'
  | 'persona'
  | 'toy'
  | 'emote'
  | 'decor'
  | 'wish'
  | 'state'
  | 'pack'
  | 'crypto';

export interface ShopPreviewDescriptor {
  kind: ShopPreviewKind;
  id: string;
}

export interface ShopPreviewPoseDefaults {
  yaw: number;
  pitch: number;
  fitPadding: number;
}

interface CachedPreviewModel {
  key: string;
  displayWrap: THREE.Group;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  fitPadding: number;
  dispose: () => void;
}

const PREVIEW_WIDTH = 260;
const PREVIEW_HEIGHT = 200;
const MAX_CACHED_MODELS = 22;

export function getShopPreviewKey(desc: ShopPreviewDescriptor): string {
  return `${desc.kind}:${desc.id}`;
}

export function getDefaultShopPreviewPose(desc: ShopPreviewDescriptor): ShopPreviewPoseDefaults {
  if (desc.kind === 'outfit') {
    const spec = OUTFIT_THUMBNAIL_SPECS[desc.id as CatOutfitId];
    if (spec) {
      return { yaw: spec.yaw, pitch: spec.pitch, fitPadding: spec.fitPadding };
    }
    return { yaw: 0.36, pitch: 0.18, fitPadding: 1.16 };
  }
  if (desc.kind === 'persona') {
    const spec = PERSONA_THUMBNAIL_SPECS[desc.id as CatPersonaId];
    if (spec) {
      return { yaw: spec.yaw, pitch: spec.pitch, fitPadding: spec.fitPadding };
    }
  }
  if (desc.kind === 'set') {
    return { yaw: 0.38, pitch: 0.12, fitPadding: 1.12 };
  }
  if (desc.kind === 'emote' || desc.kind === 'state') {
    return { yaw: 0.34, pitch: 0.14, fitPadding: 1.12 };
  }
  if (desc.kind === 'decor') {
    return { yaw: 0.52, pitch: 0.24, fitPadding: 1.18 };
  }
  if (desc.kind === 'pack') {
    return { yaw: 0.48, pitch: 0.26, fitPadding: 1.16 };
  }
  if (desc.kind === 'crypto') {
    return { yaw: 0.44, pitch: 0.22, fitPadding: 1.16 };
  }
  return { yaw: 0.44, pitch: 0.24, fitPadding: 1.18 };
}

function buildOwnedResourceContainer(): {
  group: THREE.Group;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  return {
    group,
    trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    },
    trackMat: <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

function buildToyPreviewObject(
  id: CatToyId,
  lib: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const { group, trackGeo, trackMat, dispose } = buildOwnedResourceContainer();
  const mintStripe = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ed3a7, roughness: 0.8, metalness: 0 })
  );
  const featherSky = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5, metalness: 0.05 })
  );
  const darkSlate = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 })
  );

  if (WAVE2_TOY_IDS.has(id)) {
    const wave2Toy = buildWave2ToyObject(id, lib, trackGeo, trackMat);
    group.add(wave2Toy);
    return { object: group, dispose };
  }

  if (id === 'yarn-ball') {
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 22, 16)), mintStripe);
    const wrapA = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.31, 0.04, 10, 28)),
      lib.coralToy
    );
    wrapA.rotation.set(0.65, 0.4, 0.2);
    const wrapB = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.31, 0.032, 10, 28)),
      lib.creamPorcelain
    );
    wrapB.rotation.set(-0.55, 1.1, 0.4);
    group.add(sphere, wrapA, wrapB);
  } else if (id === 'soft-brush') {
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.12, 0.25)), lib.woodWarm);
    pad.position.y = 0.05;
    const bristles = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.22)),
      mintStripe
    );
    bristles.position.y = -0.04;
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 12)),
      lib.woodWarm
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.38, 0.05, 0);
    group.add(pad, bristles, handle);
  } else if (id === 'fish-treat') {
    const plate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.32, 0.09, 26)),
      lib.creamPorcelain
    );
    const biscuitA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.08, 0.13)), lib.coralToy);
    biscuitA.position.set(-0.08, 0.08, 0.04);
    biscuitA.rotation.y = 0.38;
    const biscuitB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.12)), lib.coralToy);
    biscuitB.position.set(0.11, 0.08, -0.06);
    biscuitB.rotation.y = -0.4;
    const biscuitC = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.07, 0.11)), lib.coralToy);
    biscuitC.position.set(-0.02, 0.14, -0.02);
    biscuitC.rotation.set(0.12, 0.9, 0);
    group.add(plate, biscuitA, biscuitB, biscuitC);
  } else if (id === 'feather-wand') {
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 18)),
      lib.woodDark
    );
    base.position.y = -0.34;
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.03, 0.88, 12)),
      lib.woodWarm
    );
    rod.position.set(-0.04, 0.08, 0);
    rod.rotation.z = -0.25;
    const featherA = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.28, 12)), featherSky);
    featherA.position.set(0.14, 0.44, 0);
    featherA.rotation.z = 2.45;
    const featherB = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.22, 12)), mintStripe);
    featherB.position.set(0.2, 0.35, 0.05);
    featherB.rotation.set(0.2, 0, 2.2);
    group.add(base, rod, featherA, featherB);
  } else if (id === 'espresso-cup') {
    const saucer = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.36, 0.28, 0.05, 22)),
      lib.creamPorcelain
    );
    saucer.position.y = -0.17;
    const cup = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 20)),
      lib.creamPorcelain
    );
    cup.position.y = 0.02;
    const espressoMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.35, metalness: 0.05 })
    );
    const foam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 18)),
      espressoMat
    );
    foam.position.y = 0.17;
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.11, 0.03, 10, 16)),
      lib.creamPorcelain
    );
    handle.position.set(0.22, 0.03, 0);
    group.add(saucer, cup, foam, handle);
  } else if (id === 'magnifier') {
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.32, metalness: 0.55 })
    );
    const glassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.14,
        metalness: 0.1,
        transparent: true,
        opacity: 0.72,
      })
    );
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.042, 12, 26)), brassMat);
    rim.position.set(0.08, 0.14, 0);
    const lens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.23, 0.23, 0.026, 22)),
      glassMat
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0.08, 0.14, 0);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.046, 0.42, 14)),
      lib.woodWarm
    );
    handle.position.set(-0.18, -0.11, 0);
    handle.rotation.z = -0.78;
    group.add(rim, lens, handle);
  } else if (id === 'snapshot-camera') {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.36, 0.24)), mintStripe);
    const lensRing = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.12, 0.13, 0.12, 20)),
      darkSlate
    );
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(0, -0.01, 0.15);
    const shutter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.05, 14)),
      lib.coralToy
    );
    shutter.position.set(0.16, 0.2, 0);
    const flash = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.12, 0.06, 0.04)),
      lib.creamPorcelain
    );
    flash.position.set(-0.14, 0.1, 0.13);
    group.add(body, lensRing, shutter, flash);
  } else {
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.38, 0.42)), mintStripe);
    const ribX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.4, 0.08)), lib.coralToy);
    const ribZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.4, 0.44)), lib.coralToy);
    const bowA = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.09, 0.028, 10, 18)),
      lib.coralToy
    );
    bowA.position.set(-0.06, 0.23, 0);
    bowA.rotation.set(0.4, 0.4, 0);
    const bowB = bowA.clone();
    bowB.position.set(0.06, 0.23, 0);
    bowB.rotation.set(0.4, -0.4, 0);
    group.add(box, ribX, ribZ, bowA, bowB);
  }

  return { object: group, dispose };
}

function buildDecorPreviewObject(
  id: CatDecorId,
  lib: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const { group, trackGeo, trackMat, dispose } = buildOwnedResourceContainer();
  const blanketCream = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, metalness: 0 })
  );
  const mintStripe = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ed3a7, roughness: 0.85, metalness: 0 })
  );
  const lanternGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    })
  );
  const boomBody = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 })
  );
  const chalkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0 })
  );
  const sisalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.92, metalness: 0 })
  );

  if (WAVE2_DECOR_IDS.has(id)) {
    const wave2Decor = buildWave2DecorObject(id, lib, trackGeo, trackMat);
    group.add(wave2Decor);
    return { object: group, dispose };
  }

  if (id === 'picnic-blanket') {
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.66, 0.68, 0.04, 34)),
      blanketCream
    );
    const trim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.54, 0.045, 10, 34)),
      mintStripe
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.02;
    group.add(base, trim);
  } else if (id === 'cozy-cushion') {
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.2, 26)),
      lib.loungePillowTerracottaMat
    );
    const top = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.44, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46)),
      lib.loungePillowTerracottaMat
    );
    top.scale.y = 0.42;
    top.position.y = 0.06;
    const btn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14)),
      lib.creamPorcelain
    );
    btn.position.y = 0.24;
    group.add(base, top, btn);
  } else if (id === 'message-sign') {
    const legL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.85, 0.06)), lib.woodWarm);
    legL.position.set(-0.24, 0, -0.07);
    legL.rotation.x = 0.14;
    const legR = legL.clone();
    legR.position.x = 0.24;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.48, 0.06)), lib.woodWarm);
    frame.position.set(0, 0.18, 0.04);
    frame.rotation.x = -0.14;
    const slate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.39, 0.068)), chalkMat);
    slate.position.set(0, 0.18, 0.044);
    slate.rotation.x = -0.14;
    group.add(legL, legR, frame, slate);
  } else if (id === 'paper-lantern') {
    const foot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 18)),
      lib.woodDark
    );
    foot.position.y = -0.58;
    const pole = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.034, 1.16, 12)),
      lib.woodWarm
    );
    pole.position.set(-0.14, 0, 0);
    const arm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10)),
      lib.woodWarm
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.01, 0.54, 0);
    const shade = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 20, 14)), lanternGlow);
    shade.scale.set(1, 1.2, 1);
    shade.position.set(0.16, 0.31, 0);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 0.04, 14)),
      lib.woodDark
    );
    cap.position.set(0.16, 0.53, 0);
    const tassel = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.045, 0.16, 10)), lib.coralToy);
    tassel.rotation.x = Math.PI;
    tassel.position.set(0.16, 0.01, 0);
    group.add(foot, pole, arm, shade, cap, tassel);
  } else if (id === 'mini-boombox') {
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.38, 0.28)), boomBody);
    const spL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 18)), mintStripe);
    spL.rotation.x = Math.PI / 2;
    spL.position.set(-0.2, 0, 0.14);
    const spR = spL.clone();
    spR.position.x = 0.2;
    const handle = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.17, 0.024, 10, 18, Math.PI)),
      lib.mintPrimary
    );
    handle.position.set(0, 0.19, 0);
    group.add(body, spL, spR, handle);
  } else {
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.48, 0.07, 24)),
      lib.woodWarm
    );
    base.position.y = -0.58;
    const post1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.56, 14)),
      sisalMat
    );
    post1.position.set(-0.14, -0.27, 0);
    const tier1 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 22)),
      lib.woodWarm
    );
    tier1.position.set(-0.1, 0.02, 0);
    const post2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.46, 14)),
      sisalMat
    );
    post2.position.set(0.12, 0.27, 0);
    const tier2 = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.3, 0.3, 0.055, 22)),
      lib.creamPorcelain
    );
    tier2.position.set(0.12, 0.52, 0);
    group.add(base, post1, tier1, post2, tier2);
  }

  return { object: group, dispose };
}

function buildWishPreviewObject(
  id: CatWishId,
  lib: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const { group, trackGeo, trackMat, dispose } = buildOwnedResourceContainer();
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      roughness: 0.32,
      metalness: 0.35,
    })
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.15,
    })
  );
  const lavenderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc4b5fd, roughness: 0.72, metalness: 0 })
  );
  const violetGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.4,
      roughness: 0.35,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.45 })
  );
  const lensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    })
  );

  if (WAVE2_WISH_IDS.has(id)) {
    const wave2Wish = buildWave2WishObject(id, lib, trackGeo, trackMat);
    group.add(wave2Wish);
    return { object: group, dispose };
  }

  if (id === 'cozy-feast-wish') {
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.4, 0.3, 0.2, 24)),
      lib.creamPorcelain
    );
    bowl.position.y = -0.08;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.4, 0.032, 10, 26)), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    const salmonA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 0.14)), lib.coralToy);
    salmonA.position.set(-0.07, 0.05, 0.04);
    salmonA.rotation.y = 0.32;
    const salmonB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.13)), lib.coralToy);
    salmonB.position.set(0.09, 0.07, -0.05);
    salmonB.rotation.set(0.15, -0.45, 0);
    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.13, 0)), goldMat);
    star.position.set(0, 0.34, 0);
    group.add(bowl, rim, salmonA, salmonB, star);
  } else if (id === 'crystal-spring-wish') {
    const bowl = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.42, 0.32, 0.22, 26)),
      lib.creamPorcelain
    );
    bowl.position.y = -0.08;
    const waterPool = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 24)),
      waterMat
    );
    waterPool.position.y = 0.02;
    const ripple = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.022, 10, 24)), waterMat);
    ripple.rotation.x = Math.PI / 2;
    ripple.position.y = 0.06;
    const drop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.22, 14)), waterMat);
    drop.position.set(0, 0.3, 0);
    group.add(bowl, waterPool, ripple, drop);
  } else if (id === 'moonlit-nap-wish') {
    const cushion = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.44, 0.48, 0.18, 24)),
      lavenderMat
    );
    cushion.position.y = -0.14;
    const moon = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.22, 0.065, 12, 24, Math.PI * 1.35)),
      violetGlow
    );
    moon.position.set(0, 0.24, 0);
    moon.rotation.z = 0.7;
    const starA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.065, 0)), violetGlow);
    starA.position.set(0.24, 0.36, 0.05);
    group.add(cushion, moon, starA);
  } else {
    const noteTile = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.06, 0.44)),
      lib.creamPorcelain
    );
    noteTile.position.y = -0.22;
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.045, 12, 26)), brassMat);
    ring.position.set(0.08, 0.14, 0);
    const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 24)), lensMat);
    glass.rotation.x = Math.PI / 2;
    glass.position.set(0.08, 0.14, 0);
    const handle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.038, 0.045, 0.4, 14)),
      lib.woodWarm
    );
    handle.position.set(-0.18, -0.1, 0);
    handle.rotation.z = -0.78;
    group.add(noteTile, ring, glass, handle);
  }

  return { object: group, dispose };
}

function buildEmoteOrStatePreviewObject(
  kind: 'emote' | 'state',
  id: string,
  persona: CatPersonaId,
  mats: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const rig = buildCatRig(mats, 'primary');
  rig.applyAppearance({ persona, equippedOutfits: [] });

  const container = new THREE.Group();
  const extraGeos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];

  if (kind === 'emote') {
    const eId = id as CatEmoteId;
    if (!applyWave2EmotePose(rig, eId)) {
      if (eId === 'celebrate-spin') {
        rig.headGroup.rotation.set(-0.08, 0, 0.04);
        rig.leftArm.rotation.set(-0.4, 0, 1.35);
        rig.rightArm.rotation.set(-0.4, 0, -1.35);
        rig.tailPivot.rotation.set(0.35, 0.4, 0);
      } else if (eId === 'curious-tilt') {
        rig.headGroup.rotation.set(0.12, -0.18, 0.28);
        rig.leftArm.rotation.set(-0.18, 0, 0.24);
        rig.rightArm.rotation.set(-0.55, 0, -0.35);
        rig.tailPivot.rotation.set(0.24, -0.22, 0);
      } else if (eId === 'pounce-play') {
        rig.bodyPivot.rotation.set(0, 0.38, 0);
        rig.headGroup.rotation.set(0.05, -0.28, -0.06);
        rig.leftArm.rotation.set(-0.35, 0, 0.55);
        rig.rightArm.rotation.set(-0.22, 0, -0.45);
        rig.tailPivot.rotation.set(0.4, 0.45, 0);
      } else if (eId === 'zen-stretch') {
        rig.bodyPivot.rotation.set(0.24, 0, 0);
        rig.headGroup.rotation.set(-0.2, 0, 0.06);
        rig.leftArm.rotation.set(-0.85, 0, 0.22);
        rig.rightArm.rotation.set(-0.85, 0, -0.22);
        rig.tailPivot.rotation.set(0.35, 0, 0);
      } else if (eId === 'starry-dance') {
        rig.bodyPivot.rotation.set(0, 0, 0.12);
        rig.headGroup.rotation.set(-0.04, 0.15, -0.12);
        rig.leftArm.rotation.set(-0.35, 0, 1.05);
        rig.rightArm.rotation.set(-0.18, 0, -0.42);
        rig.tailPivot.rotation.set(0.3, -0.48, 0);
      } else {
        rig.headGroup.rotation.set(0.06, -0.08, 0.05);
        rig.leftArm.rotation.set(-0.18, 0, 0.25);
        rig.rightArm.rotation.set(-0.46, 0, -0.62);
        rig.tailPivot.rotation.set(0.28, 0.34, 0);
      }
    }
    container.add(rig.root);
  } else {
    const sId = id as CatStateId;
    const accentByState: Record<string, number> = {
      'state-warm-welcome': 0x10b981,
      'state-scholarly-focus': 0x0284c7,
      'state-sunny-stretch': 0x34d399,
      'state-confetti-joy': 0xf59e0b,
      'state-purring-serenity': 0x6366f1,
      ...WAVE2_STATE_RING_COLOR,
    };
    const ringGeo = new THREE.TorusGeometry(0.68, 0.05, 10, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: accentByState[sId] ?? 0x10b981,
      emissive: accentByState[sId] ?? 0x10b981,
      emissiveIntensity: 0.2,
      roughness: 0.35,
    });
    extraGeos.push(ringGeo);
    extraMats.push(ringMat);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;

    if (!applyWave2StatePose(rig, sId)) {
      if (sId === 'state-scholarly-focus') {
        rig.headGroup.rotation.set(0.14, -0.16, 0.22);
        rig.rightArm.rotation.set(-0.55, 0, -0.3);
      } else if (sId === 'state-sunny-stretch') {
        rig.bodyPivot.rotation.set(0.22, 0, 0);
        rig.leftArm.rotation.set(-0.78, 0, 0.2);
        rig.rightArm.rotation.set(-0.78, 0, -0.2);
      } else if (sId === 'state-confetti-joy') {
        rig.leftArm.rotation.set(-0.35, 0, 1.3);
        rig.rightArm.rotation.set(-0.35, 0, -1.3);
        rig.headGroup.rotation.set(-0.08, 0, 0.05);
      } else if (sId === 'state-purring-serenity') {
        rig.leftEye.scale.y = 0.28;
        rig.rightEye.scale.y = 0.28;
        rig.headGroup.rotation.set(0.12, 0, 0.08);
        rig.tailPivot.rotation.set(0.15, 0.42, 0);
      } else {
        rig.headGroup.rotation.set(0.04, -0.08, -0.04);
        rig.rightArm.rotation.set(-0.44, 0, -0.58);
      }
    }
    container.add(ring, rig.root);
  }

  return {
    object: container,
    dispose: () => {
      rig.dispose();
      extraGeos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}

export function buildPackTreasureChestObject(
  id: PlategaTariffId,
  lib: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const { group, trackGeo, trackMat, dispose } = buildOwnedResourceContainer();

  const tierMap: Record<PlategaTariffId, 1 | 2 | 3 | 4> = {
    'mini-coin-pouch': 1,
    'starter-coin-pouch': 1,
    'scholar-wardrobe-pass': 2,
    'meowland-collector-pack': 3,
    'academy-supporter-pack': 4,
  };
  const tier = tierMap[id] ?? 1;

  const woodColor =
    tier === 4 ? 0x5c2d16 : tier === 3 ? 0x6d3b1e : tier === 2 ? 0x7c4824 : 0x8b5a2b;
  const trimColor = tier >= 3 ? 0xf59e0b : tier === 2 ? 0xd97706 : 0xb45309;

  const chestWood = trackMat(
    new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.72, metalness: 0.05 })
  );
  const brassTrim = trackMat(
    new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.28, metalness: 0.68 })
  );
  const velvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: tier === 4 ? 0x7f1d1d : tier === 3 ? 0x065f46 : 0x1e293b,
      roughness: 0.92,
      metalness: 0,
    })
  );
  const coinGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.16 + tier * 0.03,
      roughness: 0.22,
      metalness: 0.78,
    })
  );
  const emeraldGemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.2,
    })
  );
  const skyGemMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
      roughness: 0.14,
      metalness: 0.2,
    })
  );

  // Subtle scale up per tier so larger packs feel richer while preserving framing
  const chestScale = 0.88 + tier * 0.07;
  const chestRoot = new THREE.Group();
  chestRoot.scale.setScalar(chestScale);

  const w = 0.76;
  const h = 0.34;
  const d = 0.48;
  const wallT = 0.048;

  // Hollow open chest tub: bottom + 4 walls + velvet bed
  const bottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, wallT, d)), chestWood);
  bottom.position.y = -h * 0.5 + wallT * 0.5;
  const velvet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w - wallT * 2, 0.024, d - wallT * 2)),
    velvetMat
  );
  velvet.position.y = -h * 0.5 + wallT + 0.01;

  const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, wallT)), chestWood);
  frontWall.position.set(0, 0, d * 0.5 - wallT * 0.5);
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, wallT)), chestWood);
  backWall.position.set(0, 0, -d * 0.5 + wallT * 0.5);
  const leftWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(wallT, h, d - wallT * 2)),
    chestWood
  );
  leftWall.position.set(-w * 0.5 + wallT * 0.5, 0, 0);
  const rightWall = leftWall.clone();
  rightWall.position.x = w * 0.5 - wallT * 0.5;

  // Brass rim & vertical corner straps + lock plate
  const bandGeo = trackGeo(new THREE.BoxGeometry(0.055, h + 0.02, d + 0.02));
  const strapL = new THREE.Mesh(bandGeo, brassTrim);
  strapL.position.x = -w * 0.33;
  const strapR = new THREE.Mesh(bandGeo, brassTrim);
  strapR.position.x = w * 0.33;

  const frontRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w + 0.022, 0.036, 0.062)),
    brassTrim
  );
  frontRim.position.set(0, h * 0.5, d * 0.5 - wallT * 0.45);
  const lockPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.13, 0.032)),
    brassTrim
  );
  lockPlate.position.set(0, 0.07, d * 0.5 + 0.01);

  const hingeKnuckleGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.095, 10));
  const hingeKnuckleL = new THREE.Mesh(hingeKnuckleGeo, brassTrim);
  hingeKnuckleL.rotation.z = Math.PI / 2;
  hingeKnuckleL.position.set(-w * 0.24, h * 0.5, -d * 0.5);
  const hingeKnuckleR = new THREE.Mesh(hingeKnuckleGeo, brassTrim);
  hingeKnuckleR.rotation.z = Math.PI / 2;
  hingeKnuckleR.position.set(w * 0.24, h * 0.5, -d * 0.5);

  chestRoot.add(
    bottom,
    velvet,
    frontWall,
    backWall,
    leftWall,
    rightWall,
    strapL,
    strapR,
    frontRim,
    lockPlate,
    hingeKnuckleL,
    hingeKnuckleR
  );

  // Hinged open arched lid: pivot anchored flush on rear top edge (0, +h/2, -d/2) so lid never floats away
  const lidPivot = new THREE.Group();
  lidPivot.name = 'chest-lid-pivot';
  lidPivot.position.set(0, h * 0.5, -d * 0.5);
  lidPivot.rotation.x = -1.68;

  // Half-cylinder (axis +Y, arch +X) rotated ONLY around Z (+PI/2) aligns width along X and arch along +Y
  const lidArch = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(d * 0.5, d * 0.5, w, 16, 1, false, 0, Math.PI)
    ),
    chestWood
  );
  lidArch.name = 'chest-lid-arch';
  lidArch.rotation.z = Math.PI / 2;
  lidArch.position.set(0, 0, d * 0.5);

  const lidBandL = new THREE.Mesh(
    trackGeo(
      new THREE.CylinderGeometry(d * 0.514, d * 0.514, 0.056, 16, 1, false, 0, Math.PI)
    ),
    brassTrim
  );
  lidBandL.name = 'chest-lid-band-left';
  lidBandL.rotation.z = Math.PI / 2;
  lidBandL.position.set(-w * 0.33, 0, d * 0.5);
  const lidBandR = lidBandL.clone();
  lidBandR.name = 'chest-lid-band-right';
  lidBandR.position.x = w * 0.33;

  // Solid underside plate + velvet interior backing so open chest lid reads cleanly from every drag angle
  const lidRimPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w + 0.008, 0.022, d + 0.008)),
    chestWood
  );
  lidRimPlate.position.set(0, 0.008, d * 0.5);
  const lidVelvetLining = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(w - wallT * 1.4, 0.018, d - wallT * 1.4)),
    velvetMat
  );
  lidVelvetLining.position.set(0, 0.004, d * 0.5);

  lidPivot.add(lidArch, lidBandL, lidBandR, lidRimPlate, lidVelvetLining);
  chestRoot.add(lidPivot);

  // Tiered Coin Fill & Overflow inside the open chest
  const coinDiscGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 14));
  const coinPositions: [number, number, number, number, number][] = [];

  if (tier === 1) {
    // Tier 1 (250 Coins): neat base layer inside chest, visible cleanly inside rim
    const ringCount = 12;
    for (let i = 0; i < ringCount; i++) {
      const col = (i % 4) - 1.5;
      const row = Math.floor(i / 4) - 1;
      coinPositions.push([
        col * 0.145 + (row % 2) * 0.03,
        -0.08 + (i % 2) * 0.018,
        row * 0.11,
        (i % 3) * 0.1 - 0.1,
        (i % 2) * 0.08 - 0.04,
      ]);
    }
  } else {
    // Tier 2..4: sculpted glowing gold mound cresting progressively higher + coins layered atop
    const moundHeight = tier === 2 ? 0.14 : tier === 3 ? 0.24 : 0.34;
    const moundBaseY = tier === 2 ? -0.02 : tier === 3 ? 0.04 : 0.09;
    const mound = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      coinGoldMat
    );
    mound.scale.set(1.02, moundHeight / 0.32, 0.62);
    mound.position.set(0, moundBaseY, 0);
    chestRoot.add(mound);

    const surfaceCoins = tier === 2 ? 16 : tier === 3 ? 26 : 36;
    for (let i = 0; i < surfaceCoins; i++) {
      const t = i / surfaceCoins;
      const angle = i * 2.39996;
      const radX = Math.sqrt(t) * 0.29;
      const radZ = Math.sqrt(t) * 0.175;
      const cx = Math.cos(angle) * radX;
      const cz = Math.sin(angle) * radZ;
      const domeLift = Math.max(0, 1 - t) * moundHeight;
      coinPositions.push([
        cx,
        moundBaseY + domeLift + 0.02,
        cz,
        Math.sin(angle) * 0.28,
        Math.cos(angle) * 0.24,
      ]);
    }
  }

  // Tier 3 & 4: gem accents nestled in the gold + overflowing coins spilling around the chest
  if (tier >= 3) {
    const gemA = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(tier === 4 ? 0.095 : 0.078, 0)),
      emeraldGemMat
    );
    gemA.position.set(-0.11, tier === 4 ? 0.37 : 0.26, 0.04);
    gemA.rotation.set(0.3, 0.5, 0.2);
    chestRoot.add(gemA);

    const gemB = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(tier === 4 ? 0.088 : 0.068, 0)),
      skyGemMat
    );
    gemB.position.set(0.13, tier === 4 ? 0.35 : 0.24, -0.02);
    gemB.rotation.set(-0.2, 0.8, 0.4);
    chestRoot.add(gemB);
  }

  if (tier === 4) {
    // Crown jewel star above overflowing mound + 3 spilled coin stacks in front/side of chest
    const starGem = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.11, 0)),
      coinGoldMat
    );
    starGem.scale.set(1, 1.35, 1);
    starGem.position.set(0, 0.49, 0.01);
    chestRoot.add(starGem);

    const spillClusters: [number, number, number][] = [
      [-0.28, -h * 0.5 + 0.02, d * 0.5 + 0.13],
      [0.24, -h * 0.5 + 0.02, d * 0.5 + 0.12],
      [0.44, -h * 0.5 + 0.02, 0.04],
      [-0.45, -h * 0.5 + 0.02, 0.08],
    ];
    spillClusters.forEach(([sx, sy, sz], idx) => {
      const stackCount = idx % 2 === 0 ? 4 : 3;
      for (let s = 0; s < stackCount; s++) {
        coinPositions.push([sx, sy + s * 0.024, sz, 0, s * 0.2]);
      }
      // Single loose coin resting tilted next to stack
      coinPositions.push([sx + 0.09, sy + 0.01, sz + 0.06, 0.18, -0.14]);
    });
  } else if (tier === 3) {
    // A couple of spilled coins peeking beside front corner
    coinPositions.push([-0.24, -h * 0.5 + 0.015, d * 0.5 + 0.1, 0.12, -0.1]);
    coinPositions.push([0.22, -h * 0.5 + 0.015, d * 0.5 + 0.09, -0.08, 0.15]);
  }

  for (const [cx, cy, cz, rx, rz] of coinPositions) {
    const coin = new THREE.Mesh(coinDiscGeo, coinGoldMat);
    coin.position.set(cx, cy, cz);
    coin.rotation.set(rx, 0, rz);
    chestRoot.add(coin);
  }

  // Subtle pedestal pad on tier 4 for visual grandeur
  if (tier >= 3) {
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.56, 0.6, 0.028, 28)),
      lib.creamPorcelain
    );
    pad.position.y = -h * 0.5 - 0.014;
    chestRoot.add(pad);
  }

  group.add(chestRoot);
  return { object: group, dispose };
}

function buildCryptoPreviewObject(
  id: CryptoItemId,
  lib: CatMaterialLibrary
): { object: THREE.Object3D; dispose: () => void } {
  const { group, trackGeo, trackMat, dispose } = buildOwnedResourceContainer();
  const cyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.25,
    })
  );
  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 })
  );
  const pinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.28,
      roughness: 0.28,
    })
  );
  const amberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.3,
      roughness: 0.28,
      metalness: 0.45,
    })
  );
  const mintMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );
  const violetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.3,
      roughness: 0.25,
      metalness: 0.2,
    })
  );
  const crimsonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.2,
    })
  );

  if (id === 'neon-rooftop-night') {
    const slab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.72)), obsidianMat);
    slab.position.y = -0.26;
    const pylonL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.62, 0.11)), cyanMat);
    pylonL.position.set(-0.26, 0.08, -0.14);
    const pylonR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.48, 0.11)), pinkMat);
    pylonR.position.set(0.26, 0.01, -0.1);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.06, 0.06)), cyanMat);
    bar.position.set(0, 0.34, -0.12);
    group.add(slab, pylonL, pylonR, bar);
  } else if (id === 'cozy-rainy-study') {
    const floor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.06, 26)), lib.woodWarm);
    floor.position.y = -0.28;
    const arch = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.045, 10, 24, Math.PI)),
      lib.creamPorcelain
    );
    arch.position.set(0, 0.02, -0.06);
    const lamp = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.15, 0.16, 16)), amberMat);
    lamp.position.set(0.16, 0.08, 0.1);
    const dropA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.05, 0)), cyanMat);
    dropA.position.set(-0.14, 0.24, 0.1);
    const dropB = dropA.clone();
    dropB.position.set(-0.04, 0.12, 0.14);
    group.add(floor, arch, lamp, dropA, dropB);
  } else if (id === 'astral-cat-lounge') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.07, 24)), obsidianMat);
    base.position.y = -0.32;
    const ringA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.032, 10, 32)), amberMat);
    ringA.rotation.set(0.6, 0.3, 0.2);
    const ringB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.026, 10, 28)), violetMat);
    ringB.rotation.set(-0.5, 0.8, 0);
    const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), violetMat);
    group.add(base, ringA, ringB, star);
  } else if (id === 'starlight-pawprints') {
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24)), obsidianMat);
    disc.position.y = -0.14;
    const pad = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 16, 12)), mintMat);
    pad.scale.set(1.15, 0.45, 0.95);
    pad.position.set(0, -0.06, 0.06);
    const toeCoords: [number, number][] = [
      [-0.17, -0.12],
      [-0.06, -0.19],
      [0.06, -0.19],
      [0.17, -0.12],
    ];
    toeCoords.forEach(([tx, tz]) => {
      const toe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), amberMat);
      toe.scale.y = 0.55;
      toe.position.set(tx, -0.05, tz);
      group.add(toe);
    });
    const gem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.09, 0)), amberMat);
    gem.position.set(0, 0.24, 0);
    group.add(disc, pad, gem);
  } else if (id === 'ember-step') {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.42, 0.06, 22)), obsidianMat);
    base.position.y = -0.22;
    const flameA = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.46, 12)), crimsonMat);
    flameA.position.set(-0.04, 0.06, 0);
    const flameB = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.34, 12)), amberMat);
    flameB.position.set(0.11, 0.02, 0.08);
    flameB.rotation.z = -0.25;
    const spark = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.075, 0)), amberMat);
    spark.position.set(-0.04, 0.38, 0.02);
    group.add(base, flameA, flameB, spark);
  } else if (id === 'glitch-ripple') {
    const r1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.028, 10, 32)), cyanMat);
    r1.rotation.x = Math.PI / 2;
    r1.position.y = -0.14;
    const r2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.024, 10, 26)), pinkMat);
    r2.rotation.x = Math.PI / 2;
    r2.position.y = -0.12;
    const cubeA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.16, 0.16)), cyanMat);
    cubeA.position.set(0, 0.12, 0);
    cubeA.rotation.set(0.5, 0.6, 0.2);
    const cubeB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.09, 0.09)), pinkMat);
    cubeB.position.set(0.19, 0.24, 0.08);
    group.add(r1, r2, cubeA, cubeB);
  } else if (id === 'prism-dust') {
    const shardA = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), pinkMat);
    shardA.scale.set(0.75, 1.45, 0.75);
    const shardB = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), cyanMat);
    shardB.position.set(0.24, 0.1, 0.08);
    shardB.rotation.set(0.4, 0.3, -0.4);
    const shardC = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), amberMat);
    shardC.position.set(-0.22, -0.08, 0.06);
    group.add(shardA, shardB, shardC);
  } else if (id === 'aurora-halo-ring') {
    const outer = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.36, 0.045, 12, 34)), mintMat);
    outer.rotation.x = 1.18;
    const inner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.25, 0.03, 12, 30)), cyanMat);
    inner.rotation.x = 1.18;
    inner.position.y = 0.09;
    group.add(outer, inner);
  } else if (id === 'cyber-prism-satellites') {
    const core = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), obsidianMat);
    const orbit = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.018, 8, 32)), amberMat);
    orbit.rotation.x = 1.2;
    const satL = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), amberMat);
    satL.position.set(-0.34, 0.06, 0.08);
    const satR = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.1, 0)), cyanMat);
    satR.position.set(0.34, -0.06, -0.08);
    group.add(core, orbit, satL, satR);
  } else {
    // gambit-velvet-vault
    const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.34, 0.4, 0.14, 24)), obsidianMat);
    ped.position.y = -0.22;
    const trim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.025, 10, 26)), amberMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.15;
    const card = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.36, 0.04)), crimsonMat);
    card.position.set(0, 0.14, 0);
    card.rotation.set(-0.14, 0.25, 0.08);
    const emblem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), amberMat);
    emblem.position.set(0, 0.15, 0.05);
    group.add(ped, trim, card, emblem);
  }

  return { object: group, dispose };
}

class ShopInteractive3DPool {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTex: THREE.Texture | null = null;
  private mats: CatMaterialLibrary | null = null;
  private modelCache = new Map<string, CachedPreviewModel>();
  private webglFailed = false;
  private refCount = 0;
  private disposeTimer: number | null = null;

  private readonly scratchBox = new THREE.Box3();
  private readonly scratchSize = new THREE.Vector3();
  private readonly scratchCenter = new THREE.Vector3();

  retain(): void {
    this.refCount += 1;
    if (this.disposeTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.disposeTimer);
      this.disposeTimer = null;
    }
  }

  release(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount === 0 && typeof window !== 'undefined') {
      if (this.disposeTimer !== null) {
        window.clearTimeout(this.disposeTimer);
      }
      this.disposeTimer = window.setTimeout(() => {
        if (this.refCount === 0) {
          this.disposeAll();
        }
      }, 600);
    }
  }

  private ensureContext(): boolean {
    if (this.webglFailed || typeof document === 'undefined') return false;
    if (this.renderer && this.scene && this.camera && this.mats) return true;

    try {
      const renderer = createSafeWebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: false,
        powerPreference: 'default',
      });
      if (!renderer) {
        this.webglFailed = true;
        return false;
      }
      renderer.setSize(PREVIEW_WIDTH, PREVIEW_HEIGHT, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      renderer.setClearColor(0x000000, 0);

      renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.disposeAll();
      });
      renderer.domElement.addEventListener('webglcontextrestored', () => {
        this.webglFailed = false;
      });

      const scene = new THREE.Scene();
      const envTex = createRoomEnvironmentTexture(renderer);
      scene.environment = envTex;

      const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.7);
      const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.32);
      keyLight.position.set(3.2, 4.8, 4.5);
      const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.48);
      fillLight.position.set(-3.4, 2.4, 2.8);
      const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.52);
      rimLight.position.set(0.8, 3.6, -4.0);
      scene.add(hemiLight, keyLight, fillLight, rimLight);

      const camera = new THREE.PerspectiveCamera(
        34,
        PREVIEW_WIDTH / PREVIEW_HEIGHT,
        0.05,
        30
      );
      const mats = createCatMaterialLibrary(1);

      this.renderer = renderer;
      this.scene = scene;
      this.camera = camera;
      this.envTex = envTex;
      this.mats = mats;
      return true;
    } catch {
      this.webglFailed = true;
      return false;
    }
  }

  private getOrBuildModel(
    desc: ShopPreviewDescriptor,
    persona: CatPersonaId
  ): CachedPreviewModel | null {
    if (!this.mats) return null;
    const personaTag =
      desc.kind === 'set' || desc.kind === 'emote' || desc.kind === 'state'
        ? `:${persona}`
        : '';
    const cacheKey = `${getShopPreviewKey(desc)}${personaTag}`;
    const existing = this.modelCache.get(cacheKey);
    if (existing) {
      // Refresh LRU ordering
      this.modelCache.delete(cacheKey);
      this.modelCache.set(cacheKey, existing);
      return existing;
    }

    let built: { object: THREE.Object3D; dispose: () => void } | null = null;
    const defaults = getDefaultShopPreviewPose(desc);

    if (desc.kind === 'outfit') {
      built = buildIsolatedOutfitObject(desc.id as CatOutfitId, this.mats);
    } else if (desc.kind === 'persona') {
      const rig = buildCatRig(this.mats, 'primary');
      rig.applyAppearance({ persona: desc.id as CatPersonaId, equippedOutfits: [] });
      rig.headGroup.rotation.set(0.05, -0.06, desc.id === 'pink-teacher' ? 0.07 : -0.04);
      rig.leftArm.rotation.set(-0.18, 0, 0.25);
      rig.rightArm.rotation.set(-0.42, 0, -0.58);
      rig.tailPivot.rotation.set(0.28, 0.34, 0);
      built = { object: rig.root, dispose: () => rig.dispose() };
    } else if (desc.kind === 'set') {
      const setSpec = CAT_OUTFIT_SETS.find((s) => s.id === (desc.id as CatOutfitSetId));
      const rig = buildCatRig(this.mats, 'primary');
      rig.applyAppearance({
        persona,
        equippedOutfits: setSpec?.itemIds ?? [],
      });
      updateWave2OutfitAnimations(rig.wave2SetParts, 0, false, true);
      rig.headGroup.rotation.set(0.04, -0.08, -0.03);
      rig.leftArm.rotation.set(-0.18, 0, 0.22);
      rig.rightArm.rotation.set(-0.36, 0, -0.45);
      rig.tailPivot.rotation.set(0.25, 0.32, 0);
      built = { object: rig.root, dispose: () => rig.dispose() };
    } else if (desc.kind === 'toy') {
      built = buildToyPreviewObject(desc.id as CatToyId, this.mats);
    } else if (desc.kind === 'decor') {
      built = buildDecorPreviewObject(desc.id as CatDecorId, this.mats);
    } else if (desc.kind === 'wish') {
      built = buildWishPreviewObject(desc.id as CatWishId, this.mats);
    } else if (desc.kind === 'emote' || desc.kind === 'state') {
      built = buildEmoteOrStatePreviewObject(desc.kind, desc.id, persona, this.mats);
    } else if (desc.kind === 'pack') {
      built = buildPackTreasureChestObject(desc.id as PlategaTariffId, this.mats);
    } else if (desc.kind === 'crypto') {
      built = buildCryptoPreviewObject(desc.id as CryptoItemId, this.mats);
    }

    if (!built) return null;

    // Normalize pivot once at origin
    const pivot = new THREE.Group();
    pivot.add(built.object);
    pivot.updateMatrixWorld(true);
    this.scratchBox.setFromObject(pivot);
    this.scratchBox.getCenter(this.scratchCenter);
    built.object.position.sub(this.scratchCenter);
    pivot.updateMatrixWorld(true);

    this.scratchBox.setFromObject(pivot);
    this.scratchBox.getSize(this.scratchSize);

    const displayWrap = new THREE.Group();
    displayWrap.add(pivot);

    const entry: CachedPreviewModel = {
      key: cacheKey,
      displayWrap,
      sizeX: Math.max(0.2, this.scratchSize.x),
      sizeY: Math.max(0.2, this.scratchSize.y),
      sizeZ: Math.max(0.2, this.scratchSize.z),
      fitPadding: defaults.fitPadding,
      dispose: built.dispose,
    };

    this.modelCache.set(cacheKey, entry);
    if (this.modelCache.size > MAX_CACHED_MODELS) {
      const oldestKey = this.modelCache.keys().next().value;
      if (oldestKey) {
        const oldest = this.modelCache.get(oldestKey);
        this.modelCache.delete(oldestKey);
        oldest?.dispose();
      }
    }

    return entry;
  }

  renderToCanvas(
    desc: ShopPreviewDescriptor,
    yaw: number,
    pitch: number,
    targetCanvas: HTMLCanvasElement,
    persona: CatPersonaId = 'classic'
  ): boolean {
    if (!this.ensureContext()) return false;
    if (!this.renderer || !this.scene || !this.camera) return false;

    const model = this.getOrBuildModel(desc, persona);
    if (!model) return false;

    const ctx2d = targetCanvas.getContext('2d');
    if (!ctx2d) return false;

    model.displayWrap.rotation.set(pitch, yaw, 0);
    model.displayWrap.position.set(0, 0, 0);
    model.displayWrap.updateMatrixWorld(true);

    // Fast analytic camera fit without allocating bounding boxes on every drag tick
    const maxHoriz = Math.max(model.sizeX, model.sizeZ);
    const maxSpan = Math.max(maxHoriz, model.sizeY);
    const fovRad = (this.camera.fov * Math.PI) / 180;
    const aspect = PREVIEW_WIDTH / PREVIEW_HEIGHT;
    const halfTan = Math.tan(fovRad / 2);
    const fitHeight = (model.sizeY * model.fitPadding) / (2 * halfTan);
    const fitWidth = (maxHoriz * model.fitPadding) / (2 * halfTan * aspect);
    const dist = Math.max(0.7, Math.max(fitHeight, fitWidth) + maxSpan * 0.45);

    this.camera.position.set(0, 0, dist);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();

    this.scene.add(model.displayWrap);
    this.renderer.render(this.scene, this.camera);
    this.scene.remove(model.displayWrap);

    if (targetCanvas.width !== PREVIEW_WIDTH || targetCanvas.height !== PREVIEW_HEIGHT) {
      targetCanvas.width = PREVIEW_WIDTH;
      targetCanvas.height = PREVIEW_HEIGHT;
    }
    ctx2d.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx2d.drawImage(this.renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
    return true;
  }

  disposeAll(): void {
    this.modelCache.forEach((entry) => entry.dispose());
    this.modelCache.clear();
    this.mats?.dispose();
    this.mats = null;
    this.envTex?.dispose();
    this.envTex = null;
    if (this.renderer) {
      try {
        this.renderer.dispose();
      } catch {
        // Ignore teardown errors
      }
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
  }
}

export const sharedShopInteractive3DPool = new ShopInteractive3DPool();

// Coalesced initial visibility render queue (max 4 builds per frame so opening shop never janks)
type QueuedRenderJob = () => void;
const initialRenderQueue: QueuedRenderJob[] = [];
let queueRafId: number | null = null;
let queueVisBound = false;

function scheduleQueueFlush(): void {
  if (queueRafId !== null || typeof window === 'undefined' || initialRenderQueue.length === 0) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  queueRafId = window.requestAnimationFrame(flushInitialQueue);
}

function flushInitialQueue(): void {
  queueRafId = null;
  if (typeof document !== 'undefined' && document.hidden) return;
  const budget = 4;
  for (let i = 0; i < budget && initialRenderQueue.length > 0; i++) {
    const job = initialRenderQueue.shift();
    job?.();
  }
  if (initialRenderQueue.length > 0) {
    scheduleQueueFlush();
  }
}

export function enqueueInitialShopPreviewRender(job: QueuedRenderJob): () => void {
  if (!queueVisBound && typeof document !== 'undefined') {
    queueVisBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && initialRenderQueue.length > 0) {
        scheduleQueueFlush();
      }
    });
  }
  initialRenderQueue.push(job);
  scheduleQueueFlush();
  return () => {
    const idx = initialRenderQueue.indexOf(job);
    if (idx !== -1) {
      initialRenderQueue.splice(idx, 1);
    }
  };
}

export function disposeShopInteractive3D(): void {
  if (queueRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(queueRafId);
    queueRafId = null;
  }
  sharedShopInteractive3DPool.disposeAll();
}
