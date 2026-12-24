import * as THREE from 'three';
import type { CatDecorId, CatToyId } from '../types/learning';
import type { CatMaterialLibrary } from './catMaterials';
import { buildWave2DecorObject, buildWave2ToyObject } from './wave2ShopModels3D';

export interface ShopPropsStageHandle {
  root: THREE.Group;
  applyState: (
    activeToyId: CatToyId | null | undefined,
    equippedDecorIds: readonly CatDecorId[] | undefined,
    visible: boolean
  ) => void;
  tick: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function buildShopPropsStage(mats: CatMaterialLibrary): ShopPropsStageHandle {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };

  const root = new THREE.Group();
  root.name = 'ShopStudioPropsRoot';
  root.visible = false;

  // Custom lightweight studio materials (tracked & disposed cleanly)
  const blanketCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, metalness: 0 })
  );
  const blanketMintStripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6ed3a7, roughness: 0.85, metalness: 0 })
  );
  const featherSkyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55, metalness: 0.05 })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.6,
    })
  );
  const boomboxBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.2 })
  );
  const chalkboardSurfaceMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0 })
  );
  const sisalRopeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.92, metalness: 0 })
  );

  // ==========================================================
  // DECOR GROUPS (Anchored flush to floor y = 0)
  // ==========================================================

  // 1. Picnic Blanket (under studio cat)
  const picnicBlanketGroup = new THREE.Group();
  picnicBlanketGroup.position.set(0, 0, 0.04);
  const blanketBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.18, 1.2, 0.022, 36)),
    blanketCreamMat
  );
  blanketBase.position.y = 0.011;
  blanketBase.receiveShadow = true;
  const blanketTrim = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.92, 1.15, 36)),
    blanketMintStripeMat
  );
  blanketTrim.rotation.x = -Math.PI / 2;
  blanketTrim.position.y = 0.024;
  picnicBlanketGroup.add(blanketBase, blanketTrim);

  // 2. Cozy Velvet Cushion (front-left)
  const cozyCushionGroup = new THREE.Group();
  cozyCushionGroup.position.set(-0.92, 0, 0.16);
  const cushionBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.35, 0.14, 24)),
    mats.loungePillowTerracottaMat
  );
  cushionBase.position.y = 0.07;
  cushionBase.castShadow = true;
  cushionBase.receiveShadow = true;
  const cushionTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.31, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    mats.loungePillowTerracottaMat
  );
  cushionTop.scale.y = 0.38;
  cushionTop.position.y = 0.11;
  const cushionButton = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 14)),
    mats.creamPorcelain
  );
  cushionButton.position.y = 0.22;
  cozyCushionGroup.add(cushionBase, cushionTop, cushionButton);

  // 3. Paper Lantern on slender wooden pole (back-left)
  const paperLanternGroup = new THREE.Group();
  paperLanternGroup.position.set(-1.1, 0, -0.55);
  const lanternFoot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 18)),
    mats.woodDark
  );
  lanternFoot.position.y = 0.02;
  lanternFoot.receiveShadow = true;
  const lanternPole = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.028, 1.38, 12)),
    mats.woodWarm
  );
  lanternPole.position.y = 0.71;
  lanternPole.castShadow = true;
  const lanternArm = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.28, 10)),
    mats.woodWarm
  );
  lanternArm.rotation.z = Math.PI / 2;
  lanternArm.position.set(0.12, 1.36, 0);
  const lanternShade = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.17, 18, 14)),
    lanternGlowMat
  );
  lanternShade.scale.set(1, 1.18, 1);
  lanternShade.position.set(0.24, 1.15, 0);
  const lanternCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 14)),
    mats.woodDark
  );
  lanternCap.position.set(0.24, 1.34, 0);
  const lanternTassel = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.035, 0.12, 10)),
    mats.coralToy
  );
  lanternTassel.rotation.x = Math.PI;
  lanternTassel.position.set(0.24, 0.91, 0);
  paperLanternGroup.add(
    lanternFoot,
    lanternPole,
    lanternArm,
    lanternShade,
    lanternCap,
    lanternTassel
  );

  // 4. Mini Boombox (back-right)
  const miniBoomboxGroup = new THREE.Group();
  miniBoomboxGroup.position.set(0.96, 0, -0.45);
  miniBoomboxGroup.rotation.y = -0.35;
  const boomBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.24, 0.18)),
    boomboxBodyMat
  );
  boomBody.position.y = 0.12;
  boomBody.castShadow = true;
  boomBody.receiveShadow = true;
  const speakerL = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 16)),
    blanketMintStripeMat
  );
  speakerL.rotation.x = Math.PI / 2;
  speakerL.position.set(-0.13, 0.12, 0.09);
  const speakerR = speakerL.clone();
  speakerR.position.x = 0.13;
  const boomHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.015, 8, 16, Math.PI)),
    mats.mintPrimary
  );
  boomHandle.position.set(0, 0.24, 0);
  miniBoomboxGroup.add(boomBody, speakerL, speakerR, boomHandle);

  // 5. Chalkboard Sign (front-right, slightly angled)
  const messageSignGroup = new THREE.Group();
  messageSignGroup.position.set(1.1, 0, 0.18);
  messageSignGroup.rotation.y = -0.45;
  const signLegL = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.62, 0.04)),
    mats.woodWarm
  );
  signLegL.position.set(-0.16, 0.3, -0.06);
  signLegL.rotation.x = 0.14;
  const signLegR = signLegL.clone();
  signLegR.position.x = 0.16;
  const signFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.34, 0.04)),
    mats.woodWarm
  );
  signFrame.position.set(0, 0.45, 0.02);
  signFrame.rotation.x = -0.14;
  signFrame.castShadow = true;
  const signSlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.38, 0.28, 0.046)),
    chalkboardSurfaceMat
  );
  signSlate.position.set(0, 0.45, 0.022);
  signSlate.rotation.x = -0.14;
  messageSignGroup.add(signLegL, signLegR, signFrame, signSlate);

  // 6. Oak Cat Tower (center-back behind cat)
  const warmCatTreeGroup = new THREE.Group();
  warmCatTreeGroup.position.set(0, 0, -1.08);
  const treeBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 24)),
    mats.woodWarm
  );
  treeBase.position.y = 0.03;
  treeBase.receiveShadow = true;
  const postLower = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.72, 16)),
    sisalRopeMat
  );
  postLower.position.set(-0.12, 0.42, 0);
  postLower.castShadow = true;
  const tierOne = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 22)),
    mats.woodWarm
  );
  tierOne.position.set(-0.08, 0.78, 0);
  tierOne.castShadow = true;
  const postUpper = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.54, 16)),
    sisalRopeMat
  );
  postUpper.position.set(0.12, 1.07, 0);
  postUpper.castShadow = true;
  const tierTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 22)),
    mats.creamPorcelain
  );
  tierTop.position.set(0.12, 1.35, 0);
  tierTop.castShadow = true;
  warmCatTreeGroup.add(treeBase, postLower, tierOne, postUpper, tierTop);

  // 7..14 Wave 2 studio decor (grounded flush to y = 0 in ring around cat)
  const wave2DecorPlacements: Array<[CatDecorId, number, number, number, number]> = [
    ['terracotta-herb-box', -0.62, -0.78, 0.25, 0.9],
    ['bonsai-window-planter', 0.65, -0.82, -0.35, 0.92],
    ['matcha-tea-table', -1.25, 0.45, 0.3, 0.92],
    ['shoji-floor-lamp', 1.32, -0.25, -0.45, 1.0],
    ['pastel-bookshelf', -0.58, -1.24, 0.2, 0.95],
    ['starlight-wind-chime', 1.24, 0.62, -0.5, 0.95],
    ['ceramic-fish-fountain', 0.56, -1.18, -0.18, 0.9],
    ['aurora-hearth-rug', 0, 0.04, 0, 1.15],
  ];

  const decorMap = new Map<CatDecorId, THREE.Group>([
    ['picnic-blanket', picnicBlanketGroup],
    ['cozy-cushion', cozyCushionGroup],
    ['paper-lantern', paperLanternGroup],
    ['mini-boombox', miniBoomboxGroup],
    ['message-sign', messageSignGroup],
    ['warm-cat-tree', warmCatTreeGroup],
  ]);

  for (const [dId, dx, dz, ry, sc] of wave2DecorPlacements) {
    const g = buildWave2DecorObject(dId, mats, trackGeo, trackMat, sc);
    g.position.set(dx, 0, dz);
    g.rotation.y = ry;
    decorMap.set(dId, g);
  }

  decorMap.forEach((group) => {
    group.visible = false;
    root.add(group);
  });

  // ==========================================================
  // ACTIVE TOY STAGE (Positioned at front-right beside cat paw)
  // ==========================================================
  const toyHolder = new THREE.Group();
  toyHolder.position.set(0.58, 0, 0.52);
  root.add(toyHolder);

  // 1. Yarn Ball
  const yarnGroup = new THREE.Group();
  const yarnSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.14, 18, 14)),
    blanketMintStripeMat
  );
  yarnSphere.position.y = 0.14;
  yarnSphere.castShadow = true;
  const yarnWrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.135, 0.02, 8, 22)),
    mats.coralToy
  );
  yarnWrap.position.y = 0.14;
  yarnWrap.rotation.set(0.7, 0.4, 0.2);
  yarnGroup.add(yarnSphere, yarnWrap);

  // 2. Soft Brush
  const brushGroup = new THREE.Group();
  const brushPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.2, 0.055, 0.11)),
    mats.woodWarm
  );
  brushPad.position.y = 0.055;
  brushPad.castShadow = true;
  const brushBristles = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.18, 0.035, 0.095)),
    blanketMintStripeMat
  );
  brushBristles.position.y = 0.022;
  const brushHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.024, 0.18, 10)),
    mats.woodWarm
  );
  brushHandle.rotation.z = Math.PI / 2;
  brushHandle.position.set(-0.16, 0.055, 0);
  brushGroup.add(brushPad, brushBristles, brushHandle);

  // 3. Fish Treat Dish
  const fishTreatGroup = new THREE.Group();
  const treatPlate = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.19, 0.14, 0.035, 22)),
    mats.creamPorcelain
  );
  treatPlate.position.y = 0.018;
  treatPlate.receiveShadow = true;
  const biscuitOne = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.035, 0.06)),
    mats.coralToy
  );
  biscuitOne.position.set(-0.04, 0.052, 0.02);
  biscuitOne.rotation.y = 0.4;
  const biscuitTwo = biscuitOne.clone();
  biscuitTwo.position.set(0.05, 0.052, -0.025);
  biscuitTwo.rotation.y = -0.35;
  fishTreatGroup.add(treatPlate, biscuitOne, biscuitTwo);

  // 4. Sky Feather Wand
  const featherWandGroup = new THREE.Group();
  const wandBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.03, 14)),
    mats.woodDark
  );
  wandBase.position.y = 0.015;
  const wandRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.52, 10)),
    mats.woodWarm
  );
  wandRod.position.set(0, 0.27, 0);
  wandRod.rotation.z = -0.26;
  const featherTop = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.065, 0.16, 10)),
    featherSkyMat
  );
  featherTop.position.set(0.1, 0.48, 0);
  featherTop.rotation.z = 2.45;
  featherWandGroup.add(wandBase, wandRod, featherTop);

  // 5. Snapshot Camera
  const cameraToyGroup = new THREE.Group();
  const camBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.15, 0.12)),
    blanketMintStripeMat
  );
  camBody.position.y = 0.075;
  camBody.castShadow = true;
  const camLens = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.06, 16)),
    boomboxBodyMat
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(0, 0.075, 0.075);
  const camButton = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12)),
    mats.coralToy
  );
  camButton.position.set(0.07, 0.16, 0);
  cameraToyGroup.add(camBody, camLens, camButton);

  // 6. Ribbon Gift Parcel
  const ribbonGiftGroup = new THREE.Group();
  const giftBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.2, 0.22)),
    blanketMintStripeMat
  );
  giftBox.position.y = 0.1;
  giftBox.castShadow = true;
  const ribbonX = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.23, 0.208, 0.04)),
    mats.coralToy
  );
  ribbonX.position.y = 0.104;
  const ribbonZ = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.208, 0.23)),
    mats.coralToy
  );
  ribbonZ.position.y = 0.104;
  const ribbonBow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.045, 0.015, 8, 14)),
    mats.coralToy
  );
  ribbonBow.position.y = 0.22;
  ribbonBow.rotation.x = Math.PI / 2;
  ribbonGiftGroup.add(giftBox, ribbonX, ribbonZ, ribbonBow);

  // 7. Oat Cortado Espresso Cup
  const espressoCupGroup = new THREE.Group();
  const espressoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.4, metalness: 0.05 })
  );
  const cupBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.065, 0.13, 14)),
    mats.creamPorcelain
  );
  cupBody.position.y = 0.065;
  cupBody.castShadow = true;
  const cupFoam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 14)),
    espressoMat
  );
  cupFoam.position.y = 0.13;
  const cupHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.042, 0.012, 8, 12)),
    mats.creamPorcelain
  );
  cupHandle.position.set(0.09, 0.07, 0);
  espressoCupGroup.add(cupBody, cupFoam, cupHandle);

  // 8. Brass Detective Loupe
  const magnifierGroup = new THREE.Group();
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.5 })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.72,
    })
  );
  const magHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.18, 10)),
    mats.woodWarm
  );
  magHandle.rotation.z = -0.78;
  magHandle.position.set(-0.08, 0.06, 0);
  const magRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.015, 10, 20)), brassMat);
  magRim.position.set(0.04, 0.16, 0);
  const magLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 18)), glassMat);
  magLens.rotation.x = Math.PI / 2;
  magLens.position.set(0.04, 0.16, 0);
  magnifierGroup.add(magHandle, magRim, magLens);

  const toyMap = new Map<CatToyId, THREE.Group>([
    ['yarn-ball', yarnGroup],
    ['soft-brush', brushGroup],
    ['fish-treat', fishTreatGroup],
    ['espresso-cup', espressoCupGroup],
    ['feather-wand', featherWandGroup],
    ['magnifier', magnifierGroup],
    ['snapshot-camera', cameraToyGroup],
    ['ribbon-gift', ribbonGiftGroup],
    ['bell-mouse', buildWave2ToyObject('bell-mouse', mats, trackGeo, trackMat)],
    ['matcha-whisk-toy', buildWave2ToyObject('matcha-whisk-toy', mats, trackGeo, trackMat)],
    ['origami-crane-toy', buildWave2ToyObject('origami-crane-toy', mats, trackGeo, trackMat)],
    ['star-prism-wand', buildWave2ToyObject('star-prism-wand', mats, trackGeo, trackMat)],
  ]);

  toyMap.forEach((group) => {
    group.visible = false;
    toyHolder.add(group);
  });

  let currentToyId: CatToyId | null = null;

  return {
    root,
    applyState: (activeToyId, equippedDecorIds, visible) => {
      root.visible = visible;
      if (!visible) return;
      const equippedSet = new Set<CatDecorId>(equippedDecorIds ?? []);
      decorMap.forEach((group, id) => {
        group.visible = equippedSet.has(id);
      });
      currentToyId = activeToyId ?? null;
      toyMap.forEach((group, id) => {
        group.visible = currentToyId === id;
      });
    },
    tick: (elapsed, reducedMotion) => {
      if (!root.visible) return;
      if (paperLanternGroup.visible) {
        lanternShade.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.4) * 0.04;
      }
      if (currentToyId) {
        if (reducedMotion) {
          toyHolder.position.y = 0;
          toyHolder.rotation.y = 0;
        } else {
          toyHolder.position.y = Math.max(0, Math.sin(elapsed * 2.8) * 0.025);
          toyHolder.rotation.y = Math.sin(elapsed * 1.3) * 0.22;
        }
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
