import * as THREE from 'three';
import { buildOwnerCryptoAura } from './ownerCryptoAura';
import type { CryptoItemId } from '../types/cryptoStore';
import { OWNER_ARCHITECT_ID } from '../engine/ownerArchitect';
import { buildOwnerArchitectParts, updateOwnerArchitectAnimation, type OwnerArchitectParts } from './ownerArchitectRig';
import { shouldShowPinkSignatureBow } from '../engine/catOutfitShopEngine';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { CatMaterialLibrary } from './catMaterials';
import { buildNewOutfitSetParts, type NewOutfitSetParts } from './newOutfitSetsParts';
import { buildWave2OutfitSetParts, type Wave2OutfitSetParts } from './wave2OutfitSetsParts';

export type CatVariant = 'primary' | 'companionA' | 'companionB';

export interface CatAppearanceOptions {
  persona?: CatPersonaId;
  equippedOutfits?: CatOutfitId[];
  sceneProfessorMode?: boolean;
  sceneHat?: boolean;
  sceneHeadphones?: boolean;
  ownerAuraId?:CryptoItemId|null;
}

export interface CatRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  tailPivot: THREE.Group;
  professorGroup: THREE.Group;
  headphonesGroup: THREE.Group;
  highlightRing: THREE.Mesh;
  backAnchor: THREE.Group;
  pawAnchor: THREE.Group;
  pointerStick: THREE.Mesh;
  pawBrushGroup: THREE.Group;
  hatGroup: THREE.Group;
  scarfGroup: THREE.Group;
  starCrownGroup: THREE.Group;
  wizardHatGroup: THREE.Group;
  astroHelmetGroup: THREE.Group;
  bunnyEarsGroup: THREE.Group;
  capeGroup: THREE.Group;
  jetpackGroup: THREE.Group;
  wingsGroup: THREE.Group;
  backpackGroup: THREE.Group;
  pilotGogglesGroup: THREE.Group;
  dapperBowTieGroup: THREE.Group;
  romanCrestGroup: THREE.Group;
  propellerBeanieGroup: THREE.Group;
  propellerRotor: THREE.Group;
  neonVisorGroup: THREE.Group;
  chefHatGroup: THREE.Group;
  monocleMustacheGroup: THREE.Group;
  starShadesGroup: THREE.Group;
  detectiveLoupeGroup: THREE.Group;
  spikedCollarGroup: THREE.Group;
  pearlNecklaceGroup: THREE.Group;
  walkieStrapGroup: THREE.Group;
  rocketBoosterGroup: THREE.Group;
  pencilQuiverGroup: THREE.Group;
  sushiPillowGroup: THREE.Group;
  emblemCapeGroup: THREE.Group;
  navyBeretGroup: THREE.Group;
  sailorHatGroup: THREE.Group;
  explorerHatGroup: THREE.Group;
  detectiveCapGroup: THREE.Group;
  necktieGroup: THREE.Group;
  ruffleCollarGroup: THREE.Group;
  sailorScarfGroup: THREE.Group;
  pastelCardiganGroup: THREE.Group;
  pastelCardiganSleeveL: THREE.Group;
  pastelCardiganSleeveR: THREE.Group;
  scholarBlazerGroup: THREE.Group;
  scholarBlazerSleeveL: THREE.Group;
  scholarBlazerSleeveR: THREE.Group;
  sailorJacketGroup: THREE.Group;
  sailorJacketSleeveL: THREE.Group;
  sailorJacketSleeveR: THREE.Group;
  mountainVestGroup: THREE.Group;
  mountainVestSleeveL: THREE.Group;
  mountainVestSleeveR: THREE.Group;
  detectiveTrenchGroup: THREE.Group;
  detectiveTrenchSleeveL: THREE.Group;
  detectiveTrenchSleeveR: THREE.Group;
  pawCuffsLeftGroup: THREE.Group;
  pawCuffsRightGroup: THREE.Group;
  pastelCuffsLeftGroup: THREE.Group;
  pastelCuffsRightGroup: THREE.Group;
  starlightBeretGroup: THREE.Group;
  prismScarfGroup: THREE.Group;
  celestialShadesGroup: THREE.Group;
  a1AuroraCrownGroup: THREE.Group;
  a2CelestialCapeGroup: THREE.Group;
  b1SovereignCoatGroup: THREE.Group;
  b1SovereignCoatSleeveL: THREE.Group;
  b1SovereignCoatSleeveR: THREE.Group;
  /** 7 new themed sets (Bakery Barista, Botanist, Night Owl, Courier, Rainy Day, Cinema Director, Bumblebee). */
  newSetParts: NewOutfitSetParts;
  /** Wave 2 shop & progression outfit parts (28 modular pieces). */
  wave2SetParts: Wave2OutfitSetParts;
  pinkBlushGroup: THREE.Group;
  pinkBowGroup: THREE.Group;
  eyelashGroup: THREE.Group;
  lowBatteryGroup: THREE.Group;
  lowBatteryBar: THREE.Mesh;
  applyAppearance: (opts: CatAppearanceOptions) => void;
  updateOwnerArchitectMotion: (elapsed:number,dt:number,moving:boolean,reduced:boolean)=>void;
  dispose: () => void;
}

export function buildCatRig(
  mats: CatMaterialLibrary,
  variant: CatVariant = 'primary'
): CatRig {
  const geometries: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  const baseFur =
    variant === 'companionA'
      ? mats.furGinger
      : variant === 'companionB'
        ? mats.furSoftGrey
        : mats.furWhite;
  const spotFur =
    variant === 'companionA'
      ? mats.furGingerSpot
      : variant === 'companionB'
        ? mats.furCharcoal
        : mats.furNavy;

  const baseFurMeshes: THREE.Mesh[] = [];
  const spotFurMeshes: THREE.Mesh[] = [];
  const trackBaseMesh = (m: THREE.Mesh) => {
    baseFurMeshes.push(m);
    return m;
  };
  const trackSpotMesh = (m: THREE.Mesh) => {
    spotFurMeshes.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `CatRig_${variant}`;

  const highlightRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.58, 0.72, 32)),
    mats.highlightRingMat
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.025;
  highlightRing.visible = false;
  root.add(highlightRing);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. Primary Silhouette: Sculpted pear-shaped clay torso (LatheGeometry)
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.32, 0.02),
    new THREE.Vector2(0.46, 0.14),
    new THREE.Vector2(0.49, 0.34),
    new THREE.Vector2(0.45, 0.58),
    new THREE.Vector2(0.38, 0.78),
    new THREE.Vector2(0.27, 0.92),
    new THREE.Vector2(0.0, 0.95),
  ];
  const torsoGeo = trackGeo(new THREE.LatheGeometry(torsoProfile, 28));
  const torsoMesh = trackBaseMesh(new THREE.Mesh(torsoGeo, baseFur));
  torsoMesh.scale.set(1.02, 1.0, 0.92);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);

  // Hip spot
  const spotGeo = trackGeo(new THREE.SphereGeometry(0.24, 20, 16));
  const hipSpot = trackSpotMesh(new THREE.Mesh(spotGeo, spotFur));
  hipSpot.position.set(-0.26, 0.32, -0.24);
  hipSpot.scale.set(0.95, 1.15, 0.85);
  hipSpot.castShadow = true;
  bodyPivot.add(hipSpot);

  // Anchors for carried/stuck toys
  const backAnchor = new THREE.Group();
  backAnchor.position.set(0.0, 0.65, -0.42);
  bodyPivot.add(backAnchor);

  const pawAnchor = new THREE.Group();
  pawAnchor.position.set(0.0, 0.42, 0.55);
  bodyPivot.add(pawAnchor);

  // 2. Stubby rounded legs / feet grounded at y = 0
  const footGeo = trackGeo(new THREE.CapsuleGeometry(0.115, 0.14, 8, 16));
  const toeGeo = trackGeo(new THREE.SphereGeometry(0.085, 14, 12));

  [-1, 1].forEach((side) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.2, 0.13, 0.14);

    const footMesh = trackBaseMesh(new THREE.Mesh(footGeo, baseFur));
    footMesh.rotation.x = Math.PI / 2.2;
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;
    leg.add(footMesh);

    if (side === 1) {
      const toeCap = trackSpotMesh(new THREE.Mesh(toeGeo, spotFur));
      toeCap.position.set(0, -0.02, 0.1);
      toeCap.scale.set(1.05, 0.85, 1.1);
      leg.add(toeCap);
    }

    bodyPivot.add(leg);
  });

  // 3. Articulated arms
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.105, 0.28, 8, 16));
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.42, 0.72, 0.06);
  const leftArmMesh = trackBaseMesh(new THREE.Mesh(armGeo, baseFur));
  leftArmMesh.position.set(-0.04, -0.14, 0.05);
  leftArmMesh.rotation.z = 0.25;
  leftArmMesh.rotation.x = -0.2;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.42, 0.72, 0.06);
  const rightArmMesh = trackBaseMesh(new THREE.Mesh(armGeo, baseFur));
  rightArmMesh.position.set(0.04, -0.14, 0.05);
  rightArmMesh.rotation.z = -0.25;
  rightArmMesh.rotation.x = -0.2;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);
  bodyPivot.add(rightArm);

  // 4. Curved S-shaped tail (TubeGeometry)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.18, -0.38);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.06, 0.05, -0.25),
    new THREE.Vector3(-0.18, 0.25, -0.44),
    new THREE.Vector3(-0.24, 0.52, -0.38),
    new THREE.Vector3(-0.18, 0.72, -0.26),
  ]);
  const tailGeo = trackGeo(new THREE.TubeGeometry(tailCurve, 24, 0.075, 12, false));
  const tailMesh = trackSpotMesh(new THREE.Mesh(tailGeo, spotFur));
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);

  const tailTip = trackSpotMesh(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 12, 12)), spotFur)
  );
  tailTip.position.set(-0.18, 0.72, -0.26);
  tailPivot.add(tailTip);
  bodyPivot.add(tailPivot);

  // 5. Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.18, 0.03);
  bodyPivot.add(headGroup);

  const craniumGeo = trackGeo(new THREE.SphereGeometry(0.45, 28, 24));
  const cranium = trackBaseMesh(new THREE.Mesh(craniumGeo, baseFur));
  cranium.scale.set(1.14, 0.96, 1.0);
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  headGroup.add(cranium);

  const patchGeo = trackGeo(
    new THREE.SphereGeometry(0.456, 26, 18, Math.PI * 0.58, Math.PI * 0.74, 0.08, Math.PI * 0.46)
  );
  const headPatch = trackSpotMesh(new THREE.Mesh(patchGeo, spotFur));
  headPatch.scale.set(1.14, 0.96, 1.0);
  headGroup.add(headPatch);

  // 6. Sculpted Ears
  const earOuterGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.34, 18));
  const earInnerGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.2, 14));

  const leftEar = new THREE.Group();
  leftEar.position.set(-0.31, 0.36, -0.02);
  leftEar.rotation.z = 0.28;
  const leftEarOuter = trackBaseMesh(new THREE.Mesh(earOuterGeo, baseFur));
  leftEarOuter.castShadow = true;
  leftEar.add(leftEarOuter);
  const leftEarInner = new THREE.Mesh(earInnerGeo, mats.innerEar);
  leftEarInner.position.set(0, -0.02, 0.06);
  leftEar.add(leftEarInner);

  // Pink Teacher Cat signature satin bow on front-outer base of left ear
  const pinkBowGroup = new THREE.Group();
  pinkBowGroup.visible = false;
  pinkBowGroup.position.set(-0.04, -0.04, 0.145);
  pinkBowGroup.rotation.set(0.14, -0.2, 0.12);
  const bowLoopGeo = trackGeo(new THREE.SphereGeometry(0.082, 14, 12));
  const bowLoopL = new THREE.Mesh(bowLoopGeo, mats.pinkBowRibbonMat);
  bowLoopL.position.set(-0.072, 0.015, 0);
  bowLoopL.scale.set(1.18, 0.72, 0.56);
  bowLoopL.rotation.z = 0.3;
  bowLoopL.castShadow = true;
  const bowLoopR = new THREE.Mesh(bowLoopGeo, mats.pinkBowRibbonMat);
  bowLoopR.position.set(0.072, 0.015, 0);
  bowLoopR.scale.set(1.18, 0.72, 0.56);
  bowLoopR.rotation.z = -0.3;
  bowLoopR.castShadow = true;
  const bowTailGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.088, 0.018));
  const bowTailL = new THREE.Mesh(bowTailGeo, mats.pinkBowRibbonMat);
  bowTailL.position.set(-0.038, -0.062, -0.005);
  bowTailL.rotation.z = -0.28;
  const bowTailR = new THREE.Mesh(bowTailGeo, mats.pinkBowRibbonMat);
  bowTailR.position.set(0.038, -0.062, -0.005);
  bowTailR.rotation.z = 0.28;
  const bowCenterPearl = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.038, 12, 10)),
    mats.starGoldMat
  );
  bowCenterPearl.position.set(0, 0.01, 0.018);
  pinkBowGroup.add(bowLoopL, bowLoopR, bowTailL, bowTailR, bowCenterPearl);
  leftEar.add(pinkBowGroup);

  headGroup.add(leftEar);

  const rightEar = new THREE.Group();
  rightEar.position.set(0.31, 0.36, -0.02);
  rightEar.rotation.z = -0.28;
  const rightEarOuter = trackSpotMesh(new THREE.Mesh(earOuterGeo, spotFur));
  rightEarOuter.castShadow = true;
  rightEar.add(rightEarOuter);
  headGroup.add(rightEar);

  // 7. Eyes with specular catchlights & expressive teacher eyelashes
  const eyeBallGeo = trackGeo(new THREE.SphereGeometry(0.048, 16, 14));
  const catchlightGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 8));
  const lashGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.004, 0.056, 6));
  const eyelashGroup = new THREE.Group();
  eyelashGroup.visible = false;
  const leftEyeLashes = new THREE.Group();
  leftEyeLashes.visible = false;
  const rightEyeLashes = new THREE.Group();
  rightEyeLashes.visible = false;

  const makeEye = (x: number, side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(x, 0.02, 0.41);
    const ball = new THREE.Mesh(eyeBallGeo, mats.eyeDark);
    ball.scale.set(1.0, 1.15, 0.7);
    g.add(ball);

    const glints = new THREE.Mesh(catchlightGeo, mats.eyeHighlight);
    glints.position.set(0.015, 0.018, 0.032);
    g.add(glints);

    const lashContainer = side === -1 ? leftEyeLashes : rightEyeLashes;
    const lashUpper = new THREE.Mesh(lashGeo, mats.eyeDark);
    lashUpper.position.set(side * 0.044, 0.038, 0.012);
    lashUpper.rotation.z = -side * 0.72;
    const lashLower = new THREE.Mesh(lashGeo, mats.eyeDark);
    lashLower.position.set(side * 0.052, 0.015, 0.008);
    lashLower.rotation.z = -side * 1.12;
    lashLower.scale.setScalar(0.84);
    lashContainer.add(lashUpper, lashLower);
    g.add(lashContainer);

    return g;
  };

  const leftEye = makeEye(-0.16, -1);
  const rightEye = makeEye(0.16, 1);
  headGroup.add(leftEye, rightEye);

  // 8. Nose & Mouth + Whiskers + Rosy Teacher Cheeks
  const noseGeo = trackGeo(new THREE.SphereGeometry(0.036, 12, 10));
  const nose = trackSpotMesh(new THREE.Mesh(noseGeo, spotFur));
  nose.position.set(0, -0.04, 0.445);
  nose.scale.set(1.2, 0.85, 0.7);
  headGroup.add(nose);

  const pinkBlushGroup = new THREE.Group();
  pinkBlushGroup.visible = false;
  const cheekGeo = trackGeo(new THREE.SphereGeometry(0.068, 14, 12));
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(cheekGeo, mats.pinkBlush);
    cheek.position.set(side * 0.27, -0.065, 0.375);
    cheek.scale.set(1.25, 0.72, 0.35);
    pinkBlushGroup.add(cheek);
  });
  headGroup.add(pinkBlushGroup);

  const mouthCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0.44),
    new THREE.Vector3(-0.03, -0.095, 0.435),
    new THREE.Vector3(-0.07, -0.085, 0.425),
  ]);
  const mouthCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.06, 0.44),
    new THREE.Vector3(0.03, -0.095, 0.435),
    new THREE.Vector3(0.07, -0.085, 0.425),
  ]);
  const mouthL = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(mouthCurveL, 8, 0.009, 6, false)),
    mats.eyeDark
  );
  const mouthR = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(mouthCurveR, 8, 0.009, 6, false)),
    mats.eyeDark
  );
  headGroup.add(mouthL, mouthR);

  const whiskerGeo = trackGeo(new THREE.CylinderGeometry(0.007, 0.005, 0.19, 6));
  [-1, 1].forEach((side) => {
    [-0.08, 0.02, 0.12].forEach((angle, idx) => {
      const whisker = new THREE.Mesh(whiskerGeo, mats.eyeDark);
      whisker.position.set(side * 0.31, -0.04 - idx * 0.03, 0.34);
      whisker.rotation.z = Math.PI / 2 + side * angle;
      whisker.rotation.y = -side * 0.28;
      headGroup.add(whisker);
    });
  });

  // 9. Studio Cat Headphones (padded headband, sliders, plush cushions, mint shells & cat-ear accents)
  const headphonesGroup = new THREE.Group();
  headphonesGroup.visible = false;
  const bandGeo = trackGeo(new THREE.TorusGeometry(0.515, 0.034, 12, 30, Math.PI));
  const headband = new THREE.Mesh(bandGeo, mats.headphoneDark);
  headband.position.set(0, 0.03, 0.0);
  headband.castShadow = true;
  const headbandPad = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.49, 0.024, 10, 24, Math.PI * 0.68)),
    mats.headphonePlushMat
  );
  headbandPad.rotation.z = Math.PI * 0.16;
  headbandPad.position.set(0, 0.03, 0.0);
  headphonesGroup.add(headband, headbandPad);

  const hpEarShape = new THREE.Shape();
  hpEarShape.moveTo(-0.072, 0);
  hpEarShape.quadraticCurveTo(-0.02, 0.14, 0, 0.145);
  hpEarShape.quadraticCurveTo(0.02, 0.14, 0.072, 0);
  hpEarShape.closePath();
  const hpEarGeo = trackGeo(
    new THREE.ExtrudeGeometry(hpEarShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 3,
    })
  );
  hpEarGeo.translate(0, 0, -0.017);
  const hpEarInnerGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.095, 10));
  [-1, 1].forEach((side) => {
    const earAccent = new THREE.Group();
    earAccent.position.set(side * 0.225, 0.455, 0.0);
    earAccent.rotation.z = -side * 0.4;
    const shellEar = new THREE.Mesh(hpEarGeo, mats.headphoneShellMat);
    shellEar.castShadow = true;
    const innerEarAccent = new THREE.Mesh(hpEarInnerGeo, mats.creamPorcelain);
    innerEarAccent.position.set(0, 0.055, 0.016);
    innerEarAccent.scale.set(1.0, 1.0, 0.35);
    earAccent.add(shellEar, innerEarAccent);
    headphonesGroup.add(earAccent);
  });

  const hpSliderGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.11, 0.044));
  const hpCushionGeo = trackGeo(new THREE.TorusGeometry(0.125, 0.038, 12, 24));
  const hpCupDomeGeo = trackGeo(
    new THREE.SphereGeometry(0.148, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)
  );
  const hpAccentRingGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.014, 8, 22));
  const hpLogoCapGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.018, 18));

  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.505, 0.01, 0.0);

    const slider = new THREE.Mesh(hpSliderGeo, mats.jetpackSilverMat);
    slider.position.set(side * 0.014, 0.135, 0);
    slider.rotation.z = side * 0.1;

    const cushion = new THREE.Mesh(hpCushionGeo, mats.headphonePlushMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(-side * 0.018, 0, 0);

    const dome = new THREE.Mesh(hpCupDomeGeo, mats.headphoneShellMat);
    dome.rotation.z = -side * Math.PI / 2;
    dome.scale.set(1.0, 0.62, 1.0);
    dome.position.set(side * 0.008, 0, 0);
    dome.castShadow = true;

    const ring = new THREE.Mesh(hpAccentRingGeo, mats.brassGold);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.065, 0, 0);

    const logoCap = new THREE.Mesh(hpLogoCapGeo, mats.creamPorcelain);
    logoCap.rotation.z = Math.PI / 2;
    logoCap.position.set(side * 0.088, 0, 0);

    cup.add(slider, cushion, dome, ring, logoCap);
    headphonesGroup.add(cup);
  });
  headGroup.add(headphonesGroup);

  // 10. Professor Whiskers Accessories (glasses + bow tie + mint pointer stick)
  const professorGroup = new THREE.Group();
  professorGroup.name = 'ProfessorGlasses';
  professorGroup.visible = false;

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.11, 0.013, 10, 24));
  const leftRim = new THREE.Mesh(rimGeo, mats.glassesMetal);
  leftRim.position.set(-0.16, 0.02, 0.455);
  const rightRim = new THREE.Mesh(rimGeo, mats.glassesMetal);
  rightRim.position.set(0.16, 0.02, 0.455);
  const bridge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8)),
    mats.glassesMetal
  );
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.03, 0.455);
  headGroup.add(professorGroup);
  professorGroup.add(leftRim, rightRim, bridge);

  const bowTieGroup = new THREE.Group();
  bowTieGroup.name = 'ProfessorBowTie';
  bowTieGroup.position.set(0, 0.78, 0.36);
  const wingGeo = trackGeo(new THREE.ConeGeometry(0.075, 0.13, 12));
  const leftWing = trackSpotMesh(new THREE.Mesh(wingGeo, spotFur));
  leftWing.rotation.z = -Math.PI / 2;
  leftWing.position.set(-0.075, 0, 0);
  const rightWing = trackSpotMesh(new THREE.Mesh(wingGeo, spotFur));
  rightWing.rotation.z = Math.PI / 2;
  rightWing.position.set(0.075, 0, 0);
  const bowKnot = trackSpotMesh(
    new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 12, 10)), spotFur)
  );
  bowTieGroup.add(leftWing, rightWing, bowKnot);

  const pointerGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.023, 0.96, 10));
  const pointerStick = new THREE.Mesh(pointerGeo, mats.mintPrimary);
  pointerStick.name = 'ProfessorPointer';
  pointerStick.position.set(0.24, 0.06, 0.34);
  pointerStick.rotation.x = Math.PI / 3.4;
  pointerStick.rotation.z = -0.78;
  pointerStick.castShadow = true;
  pointerStick.visible = false;
  rightArm.add(pointerStick);

  // 11. Paw-held Green Grooming Brush (for active brushing scenes)
  const pawBrushGroup = new THREE.Group();
  pawBrushGroup.visible = false;
  pawBrushGroup.position.set(0.08, -0.25, 0.28);
  pawBrushGroup.rotation.set(Math.PI / 2.6, -0.24, 0);
  pawBrushGroup.scale.setScalar(1.18);
  const pBrushHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.034, 0.044, 0.34, 12)),
    mats.mintEdge
  );
  pBrushHandle.position.set(0, 0, -0.14);
  pBrushHandle.rotation.x = Math.PI / 2;
  pBrushHandle.castShadow = true;
  const pBrushFerrule = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.055, 12)),
    mats.brassGold
  );
  pBrushFerrule.position.set(0, 0, 0.05);
  pBrushFerrule.rotation.x = Math.PI / 2;
  const pBrushHead = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 14, 10)),
    mats.mintPrimary
  );
  pBrushHead.scale.set(1.0, 0.42, 1.38);
  pBrushHead.position.set(0, 0, 0.2);
  pBrushHead.castShadow = true;
  const pBrushPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.15, 0.03, 0.22)),
    mats.creamPorcelain
  );
  pBrushPad.position.set(0, -0.042, 0.2);
  pawBrushGroup.add(pBrushHandle, pBrushFerrule, pBrushHead, pBrushPad);
  const pBristleGeo = trackGeo(new THREE.CylinderGeometry(0.01, 0.013, 0.065, 6));
  [-0.04, 0.04].forEach((bx) => {
    [0.13, 0.2, 0.27].forEach((bz) => {
      const tuft = new THREE.Mesh(pBristleGeo, mats.creamPorcelain);
      tuft.position.set(bx, -0.075, bz);
      pawBrushGroup.add(tuft);
    });
  });
  rightArm.add(pawBrushGroup);

  // Helper for sculpted draped felt berets
  const beretProfile = [
    new THREE.Vector2(0.215, 0.0),
    new THREE.Vector2(0.275, 0.025),
    new THREE.Vector2(0.325, 0.068),
    new THREE.Vector2(0.31, 0.118),
    new THREE.Vector2(0.205, 0.148),
    new THREE.Vector2(0.065, 0.136),
    new THREE.Vector2(0.0, 0.142),
  ];
  const beretCrownGeo = trackGeo(new THREE.LatheGeometry(beretProfile, 28));
  const beretBandGeo = trackGeo(new THREE.TorusGeometry(0.222, 0.026, 10, 26));
  const beretStemGeo = trackGeo(new THREE.CylinderGeometry(0.013, 0.021, 0.062, 10));
  const beretPinGeo = trackGeo(new THREE.SphereGeometry(0.026, 10, 10));

  const buildBeretAssembly = (
    crownMat: THREE.Material,
    bandMat: THREE.Material,
    stemMat: THREE.Material,
    pinMat: THREE.Material
  ) => {
    const grp = new THREE.Group();
    grp.visible = false;
    grp.position.set(0.09, 0.415, 0.01);
    grp.rotation.set(0.04, 0, -0.22);

    const band = new THREE.Mesh(beretBandGeo, bandMat);
    band.rotation.x = Math.PI / 2;
    const crown = new THREE.Mesh(beretCrownGeo, crownMat);
    crown.scale.set(1.04, 1.0, 1.08);
    crown.castShadow = true;
    const stem = new THREE.Mesh(beretStemGeo, stemMat);
    stem.position.set(-0.015, 0.16, 0);
    stem.rotation.z = 0.24;
    const pin = new THREE.Mesh(beretPinGeo, pinMat);
    pin.position.set(0.18, 0.045, 0.205);
    pin.scale.set(1.0, 1.0, 0.55);

    grp.add(band, crown, stem, pin);
    return grp;
  };

  // 12. Sculpted Mint Artist Beret (for 'beret' & 'hat' scenes — keeps Pink Cat ear bow clear)
  const hatGroup = buildBeretAssembly(
    mats.mintFeltMat,
    mats.plumAccent,
    mats.plumAccent,
    mats.coralToy
  );
  headGroup.add(hatGroup);

  // 13. Overhead Anime Low-Battery Indicator (floats above ears/hats with zero clipping)
  const lowBatteryGroup = new THREE.Group();
  lowBatteryGroup.name = `LowBattery_${variant}`;
  lowBatteryGroup.visible = false;
  lowBatteryGroup.position.set(0, 1.94, 0);
  lowBatteryGroup.scale.setScalar(0.82);

  const lowBatteryPlaque = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.72, 0.405)),
    mats.lowBatteryMat
  );
  lowBatteryPlaque.renderOrder = 10;

  const lowBatteryBar = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.092, 0.11)),
    mats.lowBatteryBarMat
  );
  lowBatteryBar.position.set(-0.16, 0.017, 0.005);
  lowBatteryBar.renderOrder = 11;

  lowBatteryGroup.add(lowBatteryPlaque, lowBatteryBar);
  root.add(lowBatteryGroup);

  // 14. Cozy Striped Scarf (shop outfit)
  const scarfGroup = new THREE.Group();
  scarfGroup.visible = false;
  scarfGroup.position.set(0, 0.83, 0.03);
  const scarfCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.33, 0.072, 12, 26)),
    mats.mintScarfMat
  );
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.scale.set(1.06, 0.96, 1.0);
  scarfCollar.castShadow = true;
  const scarfTail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.34, 0.058)),
    mats.mintScarfMat
  );
  scarfTail.position.set(0.16, -0.15, 0.31);
  scarfTail.rotation.set(-0.22, 0.1, -0.14);
  scarfTail.castShadow = true;
  const scarfFringe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.126, 0.032, 0.064)),
    mats.creamPorcelain
  );
  scarfFringe.position.set(0.18, -0.32, 0.35);
  scarfFringe.rotation.set(-0.22, 0.1, -0.14);
  scarfGroup.add(scarfCollar, scarfTail, scarfFringe);
  bodyPivot.add(scarfGroup);

  // 15. Royal Five-Point Gold Crown (shop outfit)
  const starCrownGroup = new THREE.Group();
  starCrownGroup.visible = false;
  starCrownGroup.position.set(0, 0.42, 0.03);
  const crownBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.21, 0.19, 0.075, 24)),
    mats.starGoldMat
  );
  crownBase.castShadow = true;
  starCrownGroup.add(crownBase);

  const crownPeakGeo = trackGeo(new THREE.ConeGeometry(0.056, 0.125, 6));
  const crownTipGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const peak = new THREE.Mesh(crownPeakGeo, mats.starGoldMat);
    peak.position.set(Math.cos(ang) * 0.165, 0.095, Math.sin(ang) * 0.165);
    peak.rotation.z = -Math.cos(ang) * 0.18;
    peak.rotation.x = Math.sin(ang) * 0.18;
    peak.castShadow = true;
    const tip = new THREE.Mesh(crownTipGeo, mats.starGoldMat);
    tip.position.set(Math.cos(ang) * 0.18, 0.16, Math.sin(ang) * 0.18);
    starCrownGroup.add(peak, tip);
  }
  const crownFrontGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.044, 0)),
    mats.rubyGemMat
  );
  crownFrontGem.position.set(0, 0.02, 0.215);
  crownFrontGem.scale.set(0.95, 1.1, 0.55);
  starCrownGroup.add(crownFrontGem);
  headGroup.add(starCrownGroup);

  // 16. Starry Wizard Hat (shop outfit)
  const wizardHatGroup = new THREE.Group();
  wizardHatGroup.visible = false;
  wizardHatGroup.position.set(0, 0.48, -0.02);
  wizardHatGroup.rotation.x = -0.12;
  const wizardBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.36, 0.37, 0.03, 26)),
    mats.wizardHatMat
  );
  wizardBrim.castShadow = true;
  const wizardBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.22, 0.024, 10, 24)),
    mats.starGoldMat
  );
  wizardBand.rotation.x = Math.PI / 2;
  wizardBand.position.y = 0.024;
  const wizardCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.22, 0.54, 24)),
    mats.wizardHatMat
  );
  wizardCone.position.y = 0.28;
  wizardCone.castShadow = true;
  const wizardTipStar = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.052, 0)),
    mats.starGoldMat
  );
  wizardTipStar.position.set(0, 0.56, 0);
  wizardHatGroup.add(wizardBrim, wizardBand, wizardCone, wizardTipStar);
  headGroup.add(wizardHatGroup);

  // 17. Astronaut Helmet (clear bubble visor + metallic visor rim + space collar + ear comm pods)
  const astroHelmetGroup = new THREE.Group();
  astroHelmetGroup.visible = false;
  const astroCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.34, 0.062, 12, 26)),
    mats.astroTrimMat
  );
  astroCollar.rotation.x = Math.PI / 2;
  astroCollar.position.set(0, -0.34, 0.01);
  const astroStripe = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.345, 0.018, 8, 24)),
    mats.coralToy
  );
  astroStripe.rotation.x = Math.PI / 2;
  astroStripe.position.set(0, -0.34, 0.01);
  const astroDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.585, 28, 22)),
    mats.astroDomeMat
  );
  astroDome.position.set(0, 0.08, 0.02);
  astroDome.renderOrder = 8;

  const astroVisorRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.565, 0.02, 10, 32)),
    mats.astroTrimMat
  );
  astroVisorRim.position.set(0, 0.08, 0.14);

  const astroCrest = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.585, 0.022, 10, 24, Math.PI * 0.72)),
    mats.astroTrimMat
  );
  astroCrest.rotation.y = Math.PI / 2;
  astroCrest.rotation.z = Math.PI * 0.18;
  astroCrest.position.set(0, 0.08, 0.02);

  const commPodGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.058, 16));
  const commPodL = new THREE.Mesh(commPodGeo, mats.astroTrimMat);
  commPodL.rotation.z = Math.PI / 2;
  commPodL.position.set(-0.56, 0.04, 0.02);
  const commPodR = commPodL.clone();
  commPodR.position.set(0.56, 0.04, 0.02);
  const antennaRod = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.18, 8)),
    mats.astroTrimMat
  );
  antennaRod.position.set(0.57, 0.15, 0.02);
  const antennaTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.028, 10, 10)),
    mats.mintPrimary
  );
  antennaTip.position.set(0.57, 0.25, 0.02);
  astroHelmetGroup.add(
    astroCollar,
    astroStripe,
    astroVisorRim,
    astroCrest,
    commPodL,
    commPodR,
    antennaRod,
    antennaTip,
    astroDome
  );
  headGroup.add(astroHelmetGroup);

  // 18. Plush Bunny Ears (centered cleanly between cat ears so bow stays clear)
  const bunnyEarsGroup = new THREE.Group();
  bunnyEarsGroup.visible = false;
  const bunnyBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.022, 10, 24, Math.PI)),
    mats.bunnyInnerMat
  );
  bunnyBand.position.set(0, 0.14, 0.02);
  bunnyEarsGroup.add(bunnyBand);

  const bunnyOuterGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.34, 8, 14));
  const bunnyInnerGeo = trackGeo(new THREE.CapsuleGeometry(0.038, 0.24, 6, 10));
  [-1, 1].forEach((side) => {
    const earWrap = new THREE.Group();
    earWrap.position.set(side * 0.135, 0.56, 0.02);
    earWrap.rotation.z = -side * 0.13;
    if (side === 1) {
      earWrap.rotation.x = 0.16;
    }
    const outer = new THREE.Mesh(bunnyOuterGeo, mats.bunnyOuterMat);
    outer.scale.set(1.0, 1.0, 0.62);
    outer.castShadow = true;
    const inner = new THREE.Mesh(bunnyInnerGeo, mats.bunnyInnerMat);
    inner.position.set(0, -0.01, 0.034);
    inner.scale.set(1.0, 1.0, 0.45);
    earWrap.add(outer, inner);
    bunnyEarsGroup.add(earWrap);
  });
  headGroup.add(bunnyEarsGroup);

  // 19. Superhero Cape (flowing coral cape + gold collar clasp)
  const capeGroup = new THREE.Group();
  capeGroup.visible = false;
  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.24, 0);
  capeShape.lineTo(0.24, 0);
  capeShape.quadraticCurveTo(0.38, -0.35, 0.44, -0.72);
  capeShape.quadraticCurveTo(0.0, -0.66, -0.44, -0.72);
  capeShape.quadraticCurveTo(-0.38, -0.35, -0.24, 0);
  const capeGeo = trackGeo(
    new THREE.ExtrudeGeometry(capeShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  const capeMesh = new THREE.Mesh(capeGeo, mats.capeCoralMat);
  capeMesh.position.set(0, 0.81, -0.28);
  capeMesh.rotation.x = 0.42;
  capeMesh.castShadow = true;

  const capeCord = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.29, 0.018, 8, 22, Math.PI * 0.9)),
    mats.starGoldMat
  );
  capeCord.rotation.x = Math.PI / 2;
  capeCord.rotation.z = Math.PI * 0.05;
  capeCord.position.set(0, 0.8, 0.02);
  const claspGeo = trackGeo(new THREE.SphereGeometry(0.038, 10, 10));
  const claspL = new THREE.Mesh(claspGeo, mats.starGoldMat);
  claspL.position.set(-0.24, 0.8, 0.14);
  const claspR = new THREE.Mesh(claspGeo, mats.starGoldMat);
  claspR.position.set(0.24, 0.8, 0.14);
  capeGroup.add(capeMesh, capeCord, claspL, claspR);
  bodyPivot.add(capeGroup);

  // 20. Mini Jetpack (twin rocket canisters + booster flames + shoulder straps)
  const jetpackGroup = new THREE.Group();
  jetpackGroup.visible = false;
  jetpackGroup.position.set(0, 0.57, -0.45);
  const jpBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.08)),
    mats.packNavyMat
  );
  const jpGauge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 14)),
    mats.mintPrimary
  );
  jpGauge.rotation.x = Math.PI / 2;
  jpGauge.position.set(0, 0.02, -0.045);
  jetpackGroup.add(jpBridge, jpGauge);

  const jpTankGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.095, 0.36, 16));
  const jpCapGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 10));
  const jpNozzleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.08, 0.09, 14));
  const jpFlameGeo = trackGeo(new THREE.ConeGeometry(0.062, 0.14, 12));
  [-0.145, 0.145].forEach((tx) => {
    const tank = new THREE.Mesh(jpTankGeo, mats.jetpackSilverMat);
    tank.position.set(tx, 0, -0.02);
    tank.castShadow = true;
    const cap = new THREE.Mesh(jpCapGeo, mats.coralToy);
    cap.position.set(tx, 0.18, -0.02);
    const nozzle = new THREE.Mesh(jpNozzleGeo, mats.packNavyMat);
    nozzle.position.set(tx, -0.21, -0.02);
    const flame = new THREE.Mesh(jpFlameGeo, mats.jetpackFlameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(tx, -0.31, -0.02);
    jetpackGroup.add(tank, cap, nozzle, flame);
  });
  bodyPivot.add(jetpackGroup);

  // 21. Fairy / Dragon Wings (sculpted iridescent pastel wings + golden frame ribs)
  const wingsGroup = new THREE.Group();
  wingsGroup.visible = false;
  wingsGroup.position.set(0, 0.64, -0.35);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.bezierCurveTo(0.24, 0.28, 0.58, 0.42, 0.68, 0.2);
  wingShape.bezierCurveTo(0.62, 0.0, 0.44, -0.06, 0.5, -0.22);
  wingShape.bezierCurveTo(0.36, -0.34, 0.14, -0.26, 0, -0.1);
  const fairyWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    })
  );
  const wingSpineGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.016, 0.56, 8));
  [-1, 1].forEach((side) => {
    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.08, 0, 0);
    wingPivot.rotation.y = side === 1 ? -0.48 : Math.PI + 0.48;
    wingPivot.rotation.z = 0.14;
    const panel = new THREE.Mesh(fairyWingGeo, mats.fairyWingMat);
    const spine = new THREE.Mesh(wingSpineGeo, mats.starGoldMat);
    spine.position.set(0.26, 0.14, 0.01);
    spine.rotation.z = -1.06;
    wingPivot.add(panel, spine);
    wingsGroup.add(wingPivot);
  });
  bodyPivot.add(wingsGroup);

  // 22. School Explorer Backpack (with shoulder straps & brass buckle)
  const backpackGroup = new THREE.Group();
  backpackGroup.visible = false;
  backpackGroup.position.set(0, 0.56, -0.42);
  const packBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.24)),
    mats.packNavyMat
  );
  packBody.castShadow = true;
  const packPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.2, 0.08)),
    mats.packStrapMat
  );
  packPocket.position.set(0, -0.07, -0.14);
  const packFlap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.44, 0.12, 0.26)),
    mats.mintPrimary
  );
  packFlap.position.set(0, 0.18, 0);
  const packBuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.04)),
    mats.starGoldMat
  );
  packBuckle.position.set(0, 0.13, -0.14);
  const strapGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.026, 8, 16, Math.PI));
  [-0.22, 0.22].forEach((sx) => {
    const strap = new THREE.Mesh(strapGeo, mats.packStrapMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.12, 0.34);
    backpackGroup.add(strap);
  });
  backpackGroup.add(packBody, packPocket, packFlap, packBuckle);
  bodyPivot.add(backpackGroup);

  // 23. Aviator Pilot Goggles (brow leather strap + brass frames + sky-blue domed lenses)
  const pilotGogglesGroup = new THREE.Group();
  pilotGogglesGroup.visible = false;
  const goggleStrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.475, 0.022, 8, 28)),
    mats.goggleLeatherMat
  );
  goggleStrap.rotation.x = Math.PI / 2 - 0.16;
  goggleStrap.position.set(0, 0.21, -0.01);
  pilotGogglesGroup.add(goggleStrap);

  const goggleVisor = new THREE.Group();
  goggleVisor.position.set(0, 0.255, 0.395);
  goggleVisor.rotation.x = -0.24;
  const goggleFrameGeo = trackGeo(new THREE.TorusGeometry(0.108, 0.021, 10, 22));
  const goggleLensGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 12));
  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.145, 0, 0.015);
    cup.rotation.y = side * 0.16;
    const frame = new THREE.Mesh(goggleFrameGeo, mats.goggleBrassMat);
    frame.castShadow = true;
    const lens = new THREE.Mesh(goggleLensGeo, mats.goggleLensMat);
    lens.scale.set(1.0, 0.92, 0.36);
    lens.position.z = 0.008;
    cup.add(frame, lens);
    goggleVisor.add(cup);
  });
  const goggleBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.078, 0.032, 0.028)),
    mats.goggleLeatherMat
  );
  goggleBridge.position.set(0, 0, 0.022);
  goggleVisor.add(goggleBridge);
  pilotGogglesGroup.add(goggleVisor);
  headGroup.add(pilotGogglesGroup);

  // 24. Dapper Satin Bow Tie (chest collar crimson bow with gold pin)
  const dapperBowTieGroup = new THREE.Group();
  dapperBowTieGroup.visible = false;
  dapperBowTieGroup.position.set(0, 0.77, 0.385);
  const dapperWingGeo = trackGeo(new THREE.ConeGeometry(0.088, 0.155, 14));
  const dapperLeftWing = new THREE.Mesh(dapperWingGeo, mats.dapperBowMat);
  dapperLeftWing.rotation.z = -Math.PI / 2;
  dapperLeftWing.scale.set(0.88, 1.0, 0.62);
  dapperLeftWing.position.set(-0.085, 0, 0);
  dapperLeftWing.castShadow = true;
  const dapperRightWing = new THREE.Mesh(dapperWingGeo, mats.dapperBowMat);
  dapperRightWing.rotation.z = Math.PI / 2;
  dapperRightWing.scale.set(0.88, 1.0, 0.62);
  dapperRightWing.position.set(0.085, 0, 0);
  dapperRightWing.castShadow = true;
  const dapperKnot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.042, 12, 10)),
    mats.dapperBowMat
  );
  dapperKnot.scale.set(0.95, 1.05, 0.72);
  const dapperPin = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.018, 10, 8)),
    mats.starGoldMat
  );
  dapperPin.position.set(0, 0, 0.03);
  dapperBowTieGroup.add(dapperLeftWing, dapperRightWing, dapperKnot, dapperPin);
  bodyPivot.add(dapperBowTieGroup);

  // 25. Roman Centurion Crest (brass helmet dome + brow plate + sweeping crimson horsehair plume)
  const romanCrestGroup = new THREE.Group();
  romanCrestGroup.visible = false;
  romanCrestGroup.position.set(0, 0.34, 0.01);
  const romanDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    mats.starGoldMat
  );
  romanDome.scale.set(1.06, 0.72, 1.12);
  romanDome.castShadow = true;
  const romanBrowBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.254, 0.258, 0.048, 22, 1, false, -0.95, 1.9)),
    mats.goggleBrassMat
  );
  romanBrowBand.position.set(0, 0.022, 0.022);
  romanBrowBand.rotation.x = 0.08;
  const romanRidge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.056, 0.055, 0.36)),
    mats.goggleBrassMat
  );
  romanRidge.position.set(0, 0.165, -0.01);
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.24, 0);
  crestShape.bezierCurveTo(-0.3, 0.12, -0.22, 0.22, -0.04, 0.24);
  crestShape.bezierCurveTo(0.14, 0.24, 0.26, 0.16, 0.23, 0.01);
  crestShape.lineTo(0.16, 0);
  crestShape.bezierCurveTo(0.15, 0.09, -0.14, 0.09, -0.17, 0);
  crestShape.closePath();
  const crestGeo = trackGeo(
    new THREE.ExtrudeGeometry(crestShape, {
      depth: 0.054,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    })
  );
  crestGeo.translate(0, 0, -0.027);
  const romanPlume = new THREE.Mesh(crestGeo, mats.crimsonCrestMat);
  romanPlume.rotation.y = Math.PI / 2;
  romanPlume.position.set(0, 0.17, -0.01);
  romanPlume.castShadow = true;
  romanCrestGroup.add(romanDome, romanBrowBand, romanRidge, romanPlume);
  headGroup.add(romanCrestGroup);

  // 26. Propeller Beanie (color-blocked cap + coral visor + spinning dual-blade rotor)
  const propellerBeanieGroup = new THREE.Group();
  propellerBeanieGroup.visible = false;
  propellerBeanieGroup.position.set(0, 0.34, 0.01);
  const beanieBase = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.235, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    mats.ceruleanCoat
  );
  beanieBase.scale.set(1.06, 0.78, 1.06);
  beanieBase.castShadow = true;
  const beaniePanelL = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.239, 14, 12, Math.PI * 0.15, Math.PI * 0.45, 0.04, Math.PI * 0.5)),
    mats.coralToy
  );
  beaniePanelL.scale.set(1.06, 0.78, 1.06);
  const beaniePanelR = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.239, 14, 12, Math.PI * 1.15, Math.PI * 0.45, 0.04, Math.PI * 0.5)),
    mats.pencilYellowMat
  );
  beaniePanelR.scale.set(1.06, 0.78, 1.06);
  const beanieBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.245, 0.022, 18, 1, false, -0.82, 1.64)),
    mats.coralToy
  );
  beanieBrim.scale.set(1.0, 1.0, 1.42);
  beanieBrim.position.set(0, 0.005, 0.075);
  beanieBrim.rotation.x = 0.14;
  const beanieSpindle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.02, 0.085, 10)),
    mats.starGoldMat
  );
  beanieSpindle.position.set(0, 0.195, 0);
  const propellerRotor = new THREE.Group();
  propellerRotor.position.set(0, 0.235, 0);
  const rotorHub = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.032, 12, 10)),
    mats.crimsonCrestMat
  );
  const rotorBladeGeo = trackGeo(new THREE.BoxGeometry(0.165, 0.012, 0.052));
  const rotorBladeL = new THREE.Mesh(rotorBladeGeo, mats.pencilYellowMat);
  rotorBladeL.position.set(-0.085, 0, 0);
  rotorBladeL.rotation.x = 0.22;
  rotorBladeL.castShadow = true;
  const rotorBladeR = new THREE.Mesh(rotorBladeGeo, mats.coralToy);
  rotorBladeR.position.set(0.085, 0, 0);
  rotorBladeR.rotation.x = -0.22;
  rotorBladeR.castShadow = true;
  const rotorTipGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 8));
  const rotorTipL = new THREE.Mesh(rotorTipGeo, mats.mintPrimary);
  rotorTipL.scale.set(0.6, 0.35, 1.0);
  rotorTipL.position.set(-0.165, 0, 0);
  const rotorTipR = new THREE.Mesh(rotorTipGeo, mats.mintPrimary);
  rotorTipR.scale.set(0.6, 0.35, 1.0);
  rotorTipR.position.set(0.165, 0, 0);
  propellerRotor.add(rotorHub, rotorBladeL, rotorBladeR, rotorTipL, rotorTipR);
  propellerBeanieGroup.add(
    beanieBase,
    beaniePanelL,
    beaniePanelR,
    beanieBrim,
    beanieSpindle,
    propellerRotor
  );
  headGroup.add(propellerBeanieGroup);

  // 27. Neon Gamer Visor / Cat Ear Headset (glowing cyan LED band + cyber ears + holo visor)
  const neonVisorGroup = new THREE.Group();
  neonVisorGroup.visible = false;
  const neonBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.495, 0.028, 10, 28, Math.PI)),
    mats.headphoneDark
  );
  neonBand.position.set(0, 0.04, 0.01);
  const neonLedStrip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.512, 0.011, 8, 28, Math.PI * 0.92)),
    mats.neonCyanMat
  );
  neonLedStrip.rotation.z = Math.PI * 0.04;
  neonLedStrip.position.set(0, 0.04, 0.01);
  const cyberEarFrameGeo = trackGeo(new THREE.ConeGeometry(0.092, 0.18, 4));
  const cyberEarGlowGeo = trackGeo(new THREE.ConeGeometry(0.056, 0.12, 4));
  [-1, 1].forEach((side) => {
    const earMount = new THREE.Group();
    earMount.position.set(side * 0.25, 0.49, 0.02);
    earMount.rotation.z = -side * 0.42;
    const frame = new THREE.Mesh(cyberEarFrameGeo, mats.headphoneDark);
    frame.scale.set(1.0, 1.0, 0.46);
    frame.rotation.y = Math.PI / 4;
    frame.castShadow = true;
    const glow = new THREE.Mesh(cyberEarGlowGeo, mats.neonCyanMat);
    glow.scale.set(1.0, 1.0, 0.5);
    glow.rotation.y = Math.PI / 4;
    glow.position.set(0, -0.01, 0.022);
    earMount.add(frame, glow);
    neonVisorGroup.add(earMount);
  });
  const neonCupGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.072, 18));
  const neonCupRingGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.013, 8, 20));
  [-1, 1].forEach((side) => {
    const cup = new THREE.Group();
    cup.position.set(side * 0.515, 0.02, 0.01);
    const body = new THREE.Mesh(neonCupGeo, mats.headphoneDark);
    body.rotation.z = Math.PI / 2;
    const ring = new THREE.Mesh(neonCupRingGeo, mats.neonCyanMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = side * 0.037;
    cup.add(body, ring);
    neonVisorGroup.add(cup);
  });
  const holoVisor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.492, 0.492, 0.145, 24, 1, true, -0.76, 1.52)),
    mats.neonVisorGlassMat
  );
  holoVisor.position.set(0, 0.025, 0.02);
  holoVisor.renderOrder = 9;
  const holoBrowTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.496, 0.012, 8, 24, 1.54)),
    mats.neonCyanMat
  );
  holoBrowTrim.rotation.x = Math.PI / 2;
  holoBrowTrim.rotation.z = Math.PI / 2 - 0.77;
  holoBrowTrim.position.set(0, 0.096, 0.02);
  neonVisorGroup.add(neonBand, neonLedStrip, holoVisor, holoBrowTrim);
  headGroup.add(neonVisorGroup);

  // 28. Chef Soufflé Hat (pleated white toque collar + billowy puffs + golden croissant crest)
  const chefHatGroup = new THREE.Group();
  chefHatGroup.visible = false;
  chefHatGroup.position.set(0, 0.44, 0.01);
  const toqueCollar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.22, 0.2, 0.16, 22)),
    mats.creamPorcelain
  );
  toqueCollar.castShadow = true;
  const toqueTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.014, 8, 24)),
    mats.mintPrimary
  );
  toqueTrim.rotation.x = Math.PI / 2;
  toqueTrim.position.y = -0.068;
  chefHatGroup.add(toqueCollar, toqueTrim);
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.145, 16, 14));
  const puffCenter = new THREE.Mesh(puffGeo, mats.creamPorcelain);
  puffCenter.position.set(0, 0.16, 0);
  puffCenter.scale.set(1.12, 1.06, 1.12);
  puffCenter.castShadow = true;
  chefHatGroup.add(puffCenter);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const puff = new THREE.Mesh(puffGeo, mats.creamPorcelain);
    puff.position.set(Math.cos(ang) * 0.135, 0.135, Math.sin(ang) * 0.135);
    puff.scale.set(0.9, 0.85, 0.9);
    puff.castShadow = true;
    chefHatGroup.add(puff);
  }
  const croissantGroup = new THREE.Group();
  croissantGroup.position.set(0, 0.305, 0.02);
  croissantGroup.rotation.x = 0.25;
  const croissantBody = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.068, 0.03, 10, 18, Math.PI * 1.2)),
    mats.croissantCrustMat
  );
  croissantBody.rotation.z = -Math.PI * 0.1;
  croissantBody.scale.set(1.15, 0.85, 0.85);
  croissantBody.castShadow = true;
  const croissantCenter = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.044, 12, 10)),
    mats.croissantCrustMat
  );
  croissantCenter.position.set(0, 0.064, 0);
  croissantCenter.scale.set(1.2, 0.88, 0.9);
  croissantGroup.add(croissantBody, croissantCenter);
  chefHatGroup.add(croissantGroup);
  headGroup.add(chefHatGroup);

  // 29. Monocle & Mustache (gold monocle + draped chain + handlebar mustache)
  const monocleMustacheGroup = new THREE.Group();
  monocleMustacheGroup.visible = false;
  const monocleRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.095, 0.013, 10, 24)),
    mats.starGoldMat
  );
  monocleRim.position.set(0.16, 0.02, 0.465);
  const monocleGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.008, 20)),
    mats.goggleLensMat
  );
  monocleGlass.rotation.x = Math.PI / 2;
  monocleGlass.position.set(0.16, 0.02, 0.465);
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.255, 0.015, 0.455),
    new THREE.Vector3(0.325, -0.09, 0.41),
    new THREE.Vector3(0.335, -0.22, 0.35),
    new THREE.Vector3(0.26, -0.34, 0.32),
  ]);
  const monocleChain = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(chainCurve, 14, 0.008, 6, false)),
    mats.starGoldMat
  );
  const mustacheTipGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 8));
  [-1, 1].forEach((side) => {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.072, 0.462),
      new THREE.Vector3(side * 0.065, -0.088, 0.458),
      new THREE.Vector3(side * 0.145, -0.088, 0.432),
      new THREE.Vector3(side * 0.195, -0.056, 0.405),
    ]);
    const wing = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(mCurve, 12, 0.022, 8, false)),
      mats.mustacheBrownMat
    );
    wing.castShadow = true;
    const tip = new THREE.Mesh(mustacheTipGeo, mats.mustacheBrownMat);
    tip.position.set(side * 0.195, -0.056, 0.405);
    monocleMustacheGroup.add(wing, tip);
  });
  monocleMustacheGroup.add(monocleRim, monocleGlass, monocleChain);
  headGroup.add(monocleMustacheGroup);

  // 30. Star Shades (pop-star 5-point hot-pink star frames + violet-rose lenses)
  const starShadesGroup = new THREE.Group();
  starShadesGroup.visible = false;
  const makeStarPath = (outerR: number, innerR: number): THREE.Shape => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const ang = (i * Math.PI) / 5 + Math.PI / 2;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) s.moveTo(px, py);
      else s.lineTo(px, py);
    }
    s.closePath();
    return s;
  };
  const starOuterShape = makeStarPath(0.132, 0.064);
  const starHole = makeStarPath(0.096, 0.046);
  starOuterShape.holes.push(starHole);
  const starFrameGeo = trackGeo(
    new THREE.ExtrudeGeometry(starOuterShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  const starLensGeo = trackGeo(
    new THREE.ExtrudeGeometry(makeStarPath(0.098, 0.048), {
      depth: 0.01,
      bevelEnabled: false,
    })
  );
  const templeArmGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.02, 0.34));
  [-1, 1].forEach((side) => {
    const shadeSide = new THREE.Group();
    shadeSide.position.set(side * 0.165, 0.025, 0.455);
    shadeSide.rotation.y = side * 0.08;
    const frame = new THREE.Mesh(starFrameGeo, mats.starShadeFrameMat);
    frame.castShadow = true;
    const lens = new THREE.Mesh(starLensGeo, mats.starShadeLensMat);
    lens.position.z = 0.006;
    const arm = new THREE.Mesh(templeArmGeo, mats.starShadeFrameMat);
    arm.position.set(side * 0.125, 0.012, -0.155);
    shadeSide.add(frame, lens, arm);
    starShadesGroup.add(shadeSide);
  });
  const starBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.022, 0.02)),
    mats.starGoldMat
  );
  starBridge.position.set(0, 0.032, 0.466);
  starShadesGroup.add(starBridge);
  headGroup.add(starShadesGroup);

  // 31. Detective Magnifier (sleek dark detective spectacles + hinged brass magnifying loupe)
  const detectiveLoupeGroup = new THREE.Group();
  detectiveLoupeGroup.visible = false;
  const detRimGeo = trackGeo(new THREE.TorusGeometry(0.102, 0.015, 10, 24));
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(detRimGeo, mats.noriDarkMat);
    rim.position.set(side * 0.16, 0.02, 0.458);
    const arm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.016, 0.018, 0.33)),
      mats.noriDarkMat
    );
    arm.position.set(side * 0.275, 0.032, 0.305);
    detectiveLoupeGroup.add(rim, arm);
  });
  const detBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.105, 0.02, 0.018)),
    mats.noriDarkMat
  );
  detBridge.position.set(0, 0.032, 0.462);
  const loupeHinge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.052, 0.03, 0.042)),
    mats.goggleBrassMat
  );
  loupeHinge.position.set(-0.275, 0.03, 0.472);
  const loupeBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.068, 20)),
    mats.goggleBrassMat
  );
  loupeBarrel.rotation.x = Math.PI / 2;
  loupeBarrel.position.set(-0.16, 0.02, 0.495);
  loupeBarrel.castShadow = true;
  const loupeGlass = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.062, 16, 12)),
    mats.goggleLensMat
  );
  loupeGlass.scale.set(1.0, 1.0, 0.42);
  loupeGlass.position.set(-0.16, 0.02, 0.528);
  const auxLensFrame = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.045, 0.009, 8, 16)),
    mats.goggleBrassMat
  );
  auxLensFrame.position.set(-0.26, 0.105, 0.482);
  auxLensFrame.rotation.z = 0.35;
  const auxLensGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.008, 14)),
    mats.goggleLensMat
  );
  auxLensGlass.rotation.x = Math.PI / 2;
  auxLensGlass.position.set(-0.26, 0.105, 0.482);
  detectiveLoupeGroup.add(
    detBridge,
    loupeHinge,
    loupeBarrel,
    loupeGlass,
    auxLensFrame,
    auxLensGlass
  );
  headGroup.add(detectiveLoupeGroup);

  // 32. Spiked Collar & Tag (midnight collar + 8 silver studs + golden bone charm)
  const spikedCollarGroup = new THREE.Group();
  spikedCollarGroup.visible = false;
  const spikeBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.345, 0.044, 12, 28)),
    mats.noriDarkMat
  );
  spikeBand.rotation.x = Math.PI / 2;
  spikeBand.scale.set(1.06, 0.96, 1.0);
  spikeBand.position.set(0, 0.84, 0.015);
  spikeBand.castShadow = true;
  spikedCollarGroup.add(spikeBand);
  const spikeGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.072, 10));
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const cx = Math.cos(ang) * 0.39 * 1.06;
    const cz = Math.sin(ang) * 0.39 * 0.96 + 0.015;
    const spike = new THREE.Mesh(spikeGeo, mats.jetpackSilverMat);
    spike.position.set(cx, 0.84, cz);
    spike.lookAt(cx * 2, 0.84, cz * 2);
    spike.rotateX(Math.PI / 2);
    spikedCollarGroup.add(spike);
  }
  const tagRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.024, 0.007, 8, 14)),
    mats.starGoldMat
  );
  tagRing.position.set(0, 0.785, 0.382);
  const boneBar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.115, 8)),
    mats.starGoldMat
  );
  boneBar.rotation.z = Math.PI / 2;
  boneBar.position.set(0, 0.735, 0.392);
  const boneEndGeo = trackGeo(new THREE.SphereGeometry(0.022, 10, 8));
  [-0.056, 0.056].forEach((bx) => {
    [-0.015, 0.015].forEach((by) => {
      const knuckle = new THREE.Mesh(boneEndGeo, mats.starGoldMat);
      knuckle.position.set(bx, 0.735 + by, 0.392);
      spikedCollarGroup.add(knuckle);
    });
  });
  spikedCollarGroup.add(tagRing, boneBar);
  bodyPivot.add(spikedCollarGroup);

  // 33. Pearl & Crystal Necklace (strand of 16 lustrous pearls + glowing aqua diamond pendant)
  const pearlNecklaceGroup = new THREE.Group();
  pearlNecklaceGroup.visible = false;
  const pearlGeo = trackGeo(new THREE.SphereGeometry(0.042, 12, 10));
  const pearlCount = 16;
  for (let i = 0; i < pearlCount; i++) {
    const ang = (i / pearlCount) * Math.PI * 2 + Math.PI / 2;
    const frontFactor = Math.max(0, Math.sin(ang));
    const px = Math.cos(ang) * 0.375;
    const pz = Math.sin(ang) * 0.345 + 0.025;
    const py = 0.85 - frontFactor * 0.085;
    const pearl = new THREE.Mesh(pearlGeo, mats.pearlWhiteMat);
    pearl.position.set(px, py, pz);
    pearl.castShadow = true;
    pearlNecklaceGroup.add(pearl);
  }
  const pendantBezel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.048, 0.011, 8, 18)),
    mats.starGoldMat
  );
  pendantBezel.position.set(0, 0.675, 0.4);
  const pendantGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.056, 0)),
    mats.crystalAquaMat
  );
  pendantGem.scale.set(0.85, 1.25, 0.56);
  pendantGem.position.set(0, 0.675, 0.406);
  pearlNecklaceGroup.add(pendantBezel, pendantGem);
  bodyPivot.add(pearlNecklaceGroup);

  // 34. Walkie-Talkie Strap (cross-body leather strap + mint field radio & whip antenna)
  const walkieStrapGroup = new THREE.Group();
  walkieStrapGroup.visible = false;
  const strapLoopCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.24, 0.89, 0.04),
      new THREE.Vector3(-0.18, 0.77, 0.39),
      new THREE.Vector3(0.04, 0.55, 0.46),
      new THREE.Vector3(0.32, 0.34, 0.36),
      new THREE.Vector3(0.51, 0.3, 0.01),
      new THREE.Vector3(0.31, 0.34, -0.37),
      new THREE.Vector3(0.02, 0.58, -0.45),
      new THREE.Vector3(-0.24, 0.84, -0.25),
    ],
    true
  );
  const crossStrap = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(strapLoopCurve, 44, 0.026, 8, true)),
    mats.goggleLeatherMat
  );
  crossStrap.castShadow = true;
  walkieStrapGroup.add(crossStrap);

  const radioGroup = new THREE.Group();
  radioGroup.position.set(-0.15, 0.68, 0.425);
  radioGroup.rotation.set(-0.14, -0.22, -0.22);
  const radioBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.112, 0.188, 0.064)),
    mats.noriDarkMat
  );
  radioBody.castShadow = true;
  const radioFace = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.088, 0.148, 0.016)),
    mats.mintPrimary
  );
  radioFace.position.set(0, 0.006, 0.032);
  const radioScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.068, 0.046, 0.012)),
    mats.eyeDark
  );
  radioScreen.position.set(0, 0.042, 0.038);
  const radioLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.012, 8, 8)),
    mats.neonCyanMat
  );
  radioLed.position.set(0.028, 0.076, 0.038);
  const radioPtt = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.018, 0.052, 0.03)),
    mats.coralToy
  );
  radioPtt.position.set(-0.062, 0.015, 0.0);
  const radioAntenna = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.013, 0.18, 8)),
    mats.noriDarkMat
  );
  radioAntenna.position.set(0.034, 0.175, 0);
  const radioAntennaTip = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.014, 8, 8)),
    mats.coralToy
  );
  radioAntennaTip.position.set(0.034, 0.268, 0);
  radioGroup.add(
    radioBody,
    radioFace,
    radioScreen,
    radioLed,
    radioPtt,
    radioAntenna,
    radioAntennaTip
  );
  walkieStrapGroup.add(radioGroup);
  bodyPivot.add(walkieStrapGroup);

  // 35. Tiny Rocket Booster (crimson-and-white twin angled delta rockets + glowing cyan exhaust)
  const rocketBoosterGroup = new THREE.Group();
  rocketBoosterGroup.visible = false;
  rocketBoosterGroup.position.set(0, 0.62, -0.5);
  const rHarness = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.06)),
    mats.crimsonCrestMat
  );
  rocketBoosterGroup.add(rHarness);
  const rStrapGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.024, 8, 16, Math.PI));
  [-0.22, 0.22].forEach((sx) => {
    const strap = new THREE.Mesh(rStrapGeo, mats.packNavyMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.1, 0.4);
    rocketBoosterGroup.add(strap);
  });
  const rBodyGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.088, 0.28, 16));
  const rConeGeo = trackGeo(new THREE.ConeGeometry(0.072, 0.14, 16));
  const rFinGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.11, 0.085));
  const rRingGeo = trackGeo(new THREE.TorusGeometry(0.074, 0.014, 8, 16));
  const rPlumeGeo = trackGeo(new THREE.ConeGeometry(0.056, 0.15, 12));
  [-1, 1].forEach((side) => {
    const pod = new THREE.Group();
    pod.position.set(side * 0.15, 0.02, -0.04);
    pod.rotation.z = -side * 0.14;
    const body = new THREE.Mesh(rBodyGeo, mats.creamPorcelain);
    body.castShadow = true;
    const nose = new THREE.Mesh(rConeGeo, mats.crimsonCrestMat);
    nose.position.y = 0.205;
    nose.castShadow = true;
    const ring = new THREE.Mesh(rRingGeo, mats.neonCyanMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.14;
    const finOut = new THREE.Mesh(rFinGeo, mats.crimsonCrestMat);
    finOut.position.set(side * 0.086, -0.09, 0);
    finOut.rotation.z = side * 0.24;
    const finBack = new THREE.Mesh(rFinGeo, mats.crimsonCrestMat);
    finBack.rotation.y = Math.PI / 2;
    finBack.position.set(0, -0.09, -0.086);
    const flame = new THREE.Mesh(rPlumeGeo, mats.neonCyanMat);
    flame.rotation.x = Math.PI;
    flame.position.y = -0.23;
    pod.add(body, nose, ring, finOut, finBack, flame);
    rocketBoosterGroup.add(pod);
  });
  bodyPivot.add(rocketBoosterGroup);

  // 36. Pencil & Book Quiver (back quiver holding giant #2 pencil, coral pencil, and 2 books)
  const pencilQuiverGroup = new THREE.Group();
  pencilQuiverGroup.visible = false;
  pencilQuiverGroup.position.set(0, 0.56, -0.44);
  const qStrapGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.024, 8, 16, Math.PI));
  [-0.22, 0.22].forEach((sx) => {
    const strap = new THREE.Mesh(qStrapGeo, mats.goggleLeatherMat);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.13, 0.35);
    pencilQuiverGroup.add(strap);
  });
  const quiverWrap = new THREE.Group();
  quiverWrap.rotation.z = -0.22;
  const qTube = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.138, 0.115, 0.36, 16)),
    mats.packNavyMat
  );
  qTube.castShadow = true;
  const qRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.14, 0.018, 8, 20)),
    mats.goggleLeatherMat
  );
  qRim.rotation.x = Math.PI / 2;
  qRim.position.y = 0.175;
  // Giant #2 Yellow Pencil rising cleanly above shoulder
  const pencilShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.54, 6)),
    mats.pencilYellowMat
  );
  pencilShaft.position.set(-0.025, 0.27, 0.015);
  pencilShaft.castShadow = true;
  const pencilFerrule = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.065, 14)),
    mats.jetpackSilverMat
  );
  pencilFerrule.position.set(-0.025, 0.565, 0.015);
  const pencilEraser = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.062, 14)),
    mats.bunnyInnerMat
  );
  pencilEraser.position.set(-0.025, 0.625, 0.015);
  // Secondary angled coral crayon/pencil
  const coralPencil = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 6)),
    mats.coralToy
  );
  coralPencil.position.set(0.065, 0.24, -0.02);
  coralPencil.rotation.z = -0.18;
  const coralWoodTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.032, 0.085, 6)),
    mats.woodWarm
  );
  coralWoodTip.position.set(0.105, 0.485, -0.02);
  coralWoodTip.rotation.z = -0.18;
  const coralLeadTip = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.012, 0.032, 6)),
    mats.coralToy
  );
  coralLeadTip.position.set(0.115, 0.54, -0.02);
  coralLeadTip.rotation.z = -0.18;
  quiverWrap.add(
    qTube,
    qRim,
    pencilShaft,
    pencilFerrule,
    pencilEraser,
    coralPencil,
    coralWoodTip,
    coralLeadTip
  );
  // Two colorful pocket books strapped to outside of quiver
  const bookA = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.24, 0.26, 0.048)),
    mats.mintPrimary
  );
  bookA.position.set(-0.04, -0.05, -0.145);
  bookA.rotation.z = 0.08;
  const bookB = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.22, 0.23, 0.044)),
    mats.ceruleanCoat
  );
  bookB.position.set(0.02, -0.03, -0.195);
  bookB.rotation.z = -0.1;
  pencilQuiverGroup.add(quiverWrap, bookA, bookB);
  bodyPivot.add(pencilQuiverGroup);

  // 37. Sushi Roll Pillow (plush salmon nigiri cushion + cream rice + nori seaweed band)
  const sushiPillowGroup = new THREE.Group();
  sushiPillowGroup.visible = false;
  sushiPillowGroup.position.set(0, 0.67, -0.5);
  sushiPillowGroup.rotation.x = 0.14;
  const sushiStrapGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.024, 8, 16, Math.PI));
  [-0.22, 0.22].forEach((sx) => {
    const strap = new THREE.Mesh(sushiStrapGeo, mats.mintPrimary);
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.1, 0.4);
    sushiPillowGroup.add(strap);
  });
  const riceShape = new THREE.Shape();
  riceShape.moveTo(-0.18, -0.08);
  riceShape.lineTo(0.18, -0.08);
  riceShape.quadraticCurveTo(0.23, 0, 0.18, 0.08);
  riceShape.lineTo(-0.18, 0.08);
  riceShape.quadraticCurveTo(-0.23, 0, -0.18, -0.08);
  const riceBed = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(riceShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 4,
      })
    ),
    mats.creamPorcelain
  );
  riceBed.position.set(0, 0, -0.12);
  riceBed.castShadow = true;
  const salmonSlice = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(riceShape, {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.035,
        bevelSegments: 4,
      })
    ),
    mats.sushiSalmonMat
  );
  salmonSlice.scale.set(1.08, 1.06, 1.0);
  salmonSlice.position.set(0, 0, -0.195);
  salmonSlice.castShadow = true;
  const noriBand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.26, 0.28)),
    mats.noriDarkMat
  );
  noriBand.position.set(0, 0, -0.095);
  [-0.12, 0.12].forEach((sx) => {
    const marble = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.018, 0.16, 0.016)),
      mats.creamPorcelain
    );
    marble.position.set(sx, 0, -0.228);
    marble.rotation.z = 0.25;
    sushiPillowGroup.add(marble);
  });
  sushiPillowGroup.add(riceBed, salmonSlice, noriBand);
  bodyPivot.add(sushiPillowGroup);

  // 38. Mini Cape with Emblem (cropped royal-indigo scalloped shoulder cape + cream/gold star crest)
  const emblemCapeGroup = new THREE.Group();
  emblemCapeGroup.visible = false;
  const miniCapeShape = new THREE.Shape();
  miniCapeShape.moveTo(-0.23, 0);
  miniCapeShape.lineTo(0.23, 0);
  miniCapeShape.quadraticCurveTo(0.32, -0.22, 0.35, -0.45);
  miniCapeShape.quadraticCurveTo(0.17, -0.49, 0, -0.43);
  miniCapeShape.quadraticCurveTo(-0.17, -0.49, -0.35, -0.45);
  miniCapeShape.quadraticCurveTo(-0.32, -0.22, -0.23, 0);
  const miniCapeMesh = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(miniCapeShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    ),
    mats.indigoEmblemCapeMat
  );
  miniCapeMesh.position.set(0, 0.83, -0.33);
  miniCapeMesh.rotation.x = 0.5;
  miniCapeMesh.castShadow = true;
  const miniCapeCord = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.29, 0.018, 8, 22, Math.PI * 0.9)),
    mats.starGoldMat
  );
  miniCapeCord.rotation.x = Math.PI / 2;
  miniCapeCord.rotation.z = Math.PI * 0.05;
  miniCapeCord.position.set(0, 0.81, 0.02);
  const miniClaspGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 10));
  const miniClaspL = new THREE.Mesh(miniClaspGeo, mats.starGoldMat);
  miniClaspL.position.set(-0.23, 0.81, 0.14);
  const miniClaspR = new THREE.Mesh(miniClaspGeo, mats.starGoldMat);
  miniClaspR.position.set(0.23, 0.81, 0.14);
  const crestGroup = new THREE.Group();
  crestGroup.position.set(0, 0.62, -0.465);
  crestGroup.rotation.x = 0.5;
  const crestDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.118, 0.118, 0.022, 24)),
    mats.creamPorcelain
  );
  crestDisc.rotation.x = Math.PI / 2;
  const crestStar = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(makeStarPath(0.095, 0.044), {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.003,
        bevelSegments: 1,
      })
    ),
    mats.starGoldMat
  );
  crestStar.position.z = -0.026;
  crestGroup.add(crestDisc, crestStar);
  emblemCapeGroup.add(miniCapeMesh, miniCapeCord, miniClaspL, miniClaspR, crestGroup);
  bodyPivot.add(emblemCapeGroup);

  // 39. Navy Felt Beret (Headwear — scholar & classic French artist beret)
  const navyBeretGroup = buildBeretAssembly(
    mats.navyFeltMat,
    mats.cuffCreamMat,
    mats.navyFeltMat,
    mats.brassGold
  );
  headGroup.add(navyBeretGroup);

  // 40. Harbor Sailor Cap (Crisp canvas crown + upturned rolled brim + navy ribbon band + anchor badge)
  const sailorHatGroup = new THREE.Group();
  sailorHatGroup.visible = false;
  sailorHatGroup.position.set(0, 0.405, 0.03);
  sailorHatGroup.rotation.x = 0.06;
  const sailorCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.228, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mats.sailorCanvasMat
  );
  sailorCrown.scale.set(1.06, 0.72, 1.06);
  sailorCrown.castShadow = true;
  const sailorCuffProfile = [
    new THREE.Vector2(0.215, -0.02),
    new THREE.Vector2(0.262, 0.015),
    new THREE.Vector2(0.258, 0.068),
    new THREE.Vector2(0.226, 0.072),
    new THREE.Vector2(0.222, 0.025),
  ];
  const sailorCuff = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(sailorCuffProfile, 28)),
    mats.sailorCanvasMat
  );
  sailorCuff.castShadow = true;
  const sailorRibbon = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.246, 0.018, 8, 28)),
    mats.navyFeltMat
  );
  sailorRibbon.rotation.x = Math.PI / 2;
  sailorRibbon.position.y = 0.015;
  const sailorTailGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.11, 0.01));
  [-0.024, 0.024].forEach((tx, idx) => {
    const tail = new THREE.Mesh(sailorTailGeo, mats.navyFeltMat);
    tail.position.set(tx, -0.04, -0.245);
    tail.rotation.z = idx === 0 ? 0.16 : -0.16;
    tail.rotation.x = 0.2;
    sailorHatGroup.add(tail);
  });
  const anchorCrest = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.014, 14)),
    mats.brassGold
  );
  anchorCrest.rotation.x = Math.PI / 2;
  anchorCrest.position.set(0, 0.042, 0.258);
  sailorHatGroup.add(sailorCrown, sailorCuff, sailorRibbon, anchorCrest);
  headGroup.add(sailorHatGroup);

  // 41. Highland Explorer Hat (Wavy safari brim + pinched crown + leather hatband + brass compass pin)
  const explorerHatGroup = new THREE.Group();
  explorerHatGroup.visible = false;
  explorerHatGroup.position.set(0, 0.42, 0.01);
  explorerHatGroup.rotation.x = -0.05;
  const expBrimProfile = [
    new THREE.Vector2(0.19, 0.01),
    new THREE.Vector2(0.28, -0.005),
    new THREE.Vector2(0.36, -0.022),
    new THREE.Vector2(0.37, -0.01),
    new THREE.Vector2(0.2, 0.022),
  ];
  const expBrim = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(expBrimProfile, 28)),
    mats.explorerFeltMat
  );
  expBrim.scale.set(0.92, 1.0, 1.08);
  expBrim.castShadow = true;
  const expCrown = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.165, 0.21, 0.16, 22)),
    mats.explorerFeltMat
  );
  expCrown.position.y = 0.085;
  expCrown.scale.set(0.9, 1.0, 1.08);
  expCrown.castShadow = true;
  const expBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.205, 0.016, 8, 26)),
    mats.goggleLeatherMat
  );
  expBand.rotation.x = Math.PI / 2;
  expBand.scale.set(0.9, 1.08, 1.0);
  expBand.position.y = 0.024;
  const expBadge = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 12)),
    mats.brassGold
  );
  expBadge.rotation.x = Math.PI / 2;
  expBadge.position.set(0, 0.036, 0.218);
  explorerHatGroup.add(expBrim, expCrown, expBand, expBadge);
  headGroup.add(explorerHatGroup);

  // 42. Sleuth Deerstalker Cap (Checkered tweed crown + twin front/back visors + tied ear flaps)
  const detectiveCapGroup = new THREE.Group();
  detectiveCapGroup.visible = false;
  detectiveCapGroup.position.set(0, 0.39, 0.01);
  const detCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    mats.detectiveTweedMat
  );
  detCrown.scale.set(1.02, 0.78, 1.12);
  detCrown.castShadow = true;
  const detButton = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.026, 10, 8)),
    mats.goggleLeatherMat
  );
  detButton.position.set(0, 0.19, 0);
  const detVisorGeo = trackGeo(
    new THREE.CylinderGeometry(0.22, 0.25, 0.022, 18, 1, false, -0.78, 1.56)
  );
  const detFrontVisor = new THREE.Mesh(detVisorGeo, mats.detectiveTweedMat);
  detFrontVisor.position.set(0, 0.015, 0.09);
  detFrontVisor.rotation.x = 0.22;
  detFrontVisor.scale.set(0.95, 1.0, 1.25);
  const detBackVisor = new THREE.Mesh(detVisorGeo, mats.detectiveTweedMat);
  detBackVisor.position.set(0, 0.015, -0.09);
  detBackVisor.rotation.y = Math.PI;
  detBackVisor.rotation.x = 0.22;
  detBackVisor.scale.set(0.95, 1.0, 1.25);
  const flapGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.14, 0.11));
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(flapGeo, mats.detectiveTweedMat);
    flap.position.set(side * 0.215, 0.075, 0);
    flap.rotation.z = side * 0.36;
    detectiveCapGroup.add(flap);
  });
  const flapTie = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8)),
    mats.goggleLeatherMat
  );
  flapTie.rotation.z = Math.PI / 2;
  flapTie.position.set(0, 0.192, 0);
  detectiveCapGroup.add(detCrown, detButton, detFrontVisor, detBackVisor, flapTie);
  headGroup.add(detectiveCapGroup);

  // 43. Scholar Striped Necktie (Winged white shirt collar + Windsor knot + tapered regimental tie blade)
  const necktieGroup = new THREE.Group();
  necktieGroup.visible = false;
  const shirtCollarBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.305, 0.032, 10, 26)),
    mats.cuffCreamMat
  );
  shirtCollarBand.rotation.x = Math.PI / 2;
  shirtCollarBand.scale.set(1.04, 0.94, 1.0);
  shirtCollarBand.position.set(0, 0.855, 0.02);
  const collarTipShape = new THREE.Shape();
  collarTipShape.moveTo(0, 0);
  collarTipShape.lineTo(0.115, 0.025);
  collarTipShape.lineTo(0.075, -0.085);
  collarTipShape.closePath();
  const collarTipGeo = trackGeo(
    new THREE.ExtrudeGeometry(collarTipShape, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    })
  );
  const collarTipL = new THREE.Mesh(collarTipGeo, mats.cuffCreamMat);
  collarTipL.position.set(-0.02, 0.83, 0.325);
  collarTipL.rotation.y = Math.PI - 0.38;
  collarTipL.rotation.x = -0.18;
  const collarTipR = new THREE.Mesh(collarTipGeo, mats.cuffCreamMat);
  collarTipR.position.set(0.02, 0.83, 0.325);
  collarTipR.rotation.y = 0.38;
  collarTipR.rotation.x = 0.18;

  const tieKnot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.046, 0.032, 0.062, 6)),
    mats.necktieSilkMat
  );
  tieKnot.position.set(0, 0.79, 0.368);
  tieKnot.scale.set(1.05, 1.0, 0.62);
  tieKnot.castShadow = true;

  const tieBladeShape = new THREE.Shape();
  tieBladeShape.moveTo(-0.024, 0);
  tieBladeShape.lineTo(0.024, 0);
  tieBladeShape.lineTo(0.048, -0.22);
  tieBladeShape.lineTo(0, -0.285);
  tieBladeShape.lineTo(-0.048, -0.22);
  tieBladeShape.closePath();
  const tieBladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(tieBladeShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    })
  );
  const tieBlade = new THREE.Mesh(tieBladeGeo, mats.necktieSilkMat);
  tieBlade.position.set(0, 0.77, 0.358);
  tieBlade.rotation.x = -0.21;
  tieBlade.castShadow = true;

  const tieBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.088, 0.014, 0.024)),
    mats.brassGold
  );
  tieBar.position.set(0, 0.64, 0.402);
  tieBar.rotation.x = -0.21;

  necktieGroup.add(shirtCollarBand, collarTipL, collarTipR, tieKnot, tieBlade, tieBar);
  bodyPivot.add(necktieGroup);

  // 44. Velvet Ruffle Collar (14 pleated pastel ruffles + velvet neck band + pearl brooch)
  const ruffleCollarGroup = new THREE.Group();
  ruffleCollarGroup.visible = false;
  ruffleCollarGroup.position.set(0, 0.835, 0.025);
  const ruffleRibbon = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.305, 0.024, 10, 28)),
    mats.pinkBowRibbonMat
  );
  ruffleRibbon.rotation.x = Math.PI / 2;
  ruffleRibbon.scale.set(1.04, 0.94, 1.0);
  ruffleCollarGroup.add(ruffleRibbon);

  const pleatGeo = trackGeo(new THREE.SphereGeometry(0.068, 12, 10));
  const pleatCount = 14;
  for (let i = 0; i < pleatCount; i++) {
    const ang = (i / pleatCount) * Math.PI * 2;
    const pleat = new THREE.Mesh(
      pleatGeo,
      i % 2 === 0 ? mats.ruffleVelvetMat : mats.cuffCreamMat
    );
    pleat.position.set(Math.cos(ang) * 0.345, -0.024, Math.sin(ang) * 0.315);
    pleat.scale.set(0.9, 0.46, 1.35);
    pleat.rotation.y = -ang + Math.PI / 2;
    pleat.rotation.x = 0.35;
    pleat.castShadow = true;
    ruffleCollarGroup.add(pleat);
  }
  const cameoRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.034, 0.008, 8, 16)),
    mats.starGoldMat
  );
  cameoRim.position.set(0, -0.02, 0.352);
  const cameoPearl = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.028, 12, 10)),
    mats.pearlWhiteMat
  );
  cameoPearl.scale.set(0.95, 1.15, 0.58);
  cameoPearl.position.set(0, -0.02, 0.356);
  ruffleCollarGroup.add(cameoRim, cameoPearl);
  bodyPivot.add(ruffleCollarGroup);

  // 45. Harbor Neckerchief (Navy sailor back collar flap with cream stripes + knotted front kerchief)
  const sailorScarfGroup = new THREE.Group();
  sailorScarfGroup.visible = false;
  const sailorBackFlapShape = new THREE.Shape();
  sailorBackFlapShape.moveTo(-0.24, 0);
  sailorBackFlapShape.lineTo(0.24, 0);
  sailorBackFlapShape.lineTo(0.27, -0.26);
  sailorBackFlapShape.lineTo(-0.27, -0.26);
  sailorBackFlapShape.closePath();
  const sailorBackFlap = new THREE.Mesh(
    trackGeo(
      new THREE.ExtrudeGeometry(sailorBackFlapShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.005,
        bevelSegments: 2,
      })
    ),
    mats.navyFeltMat
  );
  sailorBackFlap.position.set(0, 0.85, -0.27);
  sailorBackFlap.rotation.x = 0.36;
  sailorBackFlap.castShadow = true;
  const sailorStripeBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.47, 0.024, 0.024)),
    mats.cuffCreamMat
  );
  sailorStripeBar.position.set(0, 0.64, -0.355);
  sailorStripeBar.rotation.x = 0.36;
  const sailorCollarWrap = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.036, 10, 26)),
    mats.navyFeltMat
  );
  sailorCollarWrap.rotation.x = Math.PI / 2;
  sailorCollarWrap.scale.set(1.06, 0.96, 1.0);
  sailorCollarWrap.position.set(0, 0.84, 0.02);
  const kerchiefKnot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.052, 12, 10)),
    mats.cuffCreamMat
  );
  kerchiefKnot.scale.set(1.1, 0.95, 0.72);
  kerchiefKnot.position.set(0, 0.77, 0.372);
  const kerchiefTailGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.16, 0.022));
  [-0.032, 0.032].forEach((kx, idx) => {
    const tail = new THREE.Mesh(kerchiefTailGeo, mats.cuffCreamMat);
    tail.position.set(kx, 0.68, 0.39);
    tail.rotation.z = idx === 0 ? -0.18 : 0.18;
    tail.rotation.x = -0.22;
    sailorScarfGroup.add(tail);
  });
  sailorScarfGroup.add(sailorBackFlap, sailorStripeBar, sailorCollarWrap, kerchiefKnot);
  bodyPivot.add(sailorScarfGroup);

  // Helper: Tailored Torso Coat Shell + Articulated Arm Sleeves (tracks torso LatheGeometry tightly with zero tail/arm clipping)
  const createTailoredCoatShellGeo = (
    radialOffset: number,
    yMin: number,
    phiHalfOpening: number
  ) => {
    const pts = [
      new THREE.Vector2(0.46 + radialOffset, yMin),
      new THREE.Vector2(0.49 + radialOffset, 0.34),
      new THREE.Vector2(0.45 + radialOffset, 0.58),
      new THREE.Vector2(0.38 + radialOffset, 0.78),
      new THREE.Vector2(0.305 + radialOffset, 0.875),
    ];
    return trackGeo(
      new THREE.LatheGeometry(
        pts,
        28,
        phiHalfOpening,
        Math.PI * 2 - phiHalfOpening * 2
      )
    );
  };

  const makeNotchedLapelGeo = () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(0.085, 0.03);
    s.lineTo(0.055, -0.09);
    s.lineTo(0.082, -0.115);
    s.lineTo(0.015, -0.28);
    s.lineTo(-0.01, -0.27);
    s.closePath();
    return trackGeo(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.005,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
  };
  const sharedLapelGeo = makeNotchedLapelGeo();

  const armSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.116, 0.124, 0.21, 18));
  const armSleeveCapGeo = trackGeo(
    new THREE.SphereGeometry(0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)
  );
  const armSleeveCuffGeo = trackGeo(new THREE.TorusGeometry(0.122, 0.016, 8, 20));
  const buildArmSleeve = (
    side: -1 | 1,
    sleeveMat: THREE.Material,
    trimMat: THREE.Material,
    addCuffButton = false
  ) => {
    const g = new THREE.Group();
    g.visible = false;
    g.position.set(side * 0.04, -0.14, 0.05);
    g.rotation.set(-0.2, 0, -side * 0.25);

    const tube = new THREE.Mesh(armSleeveGeo, sleeveMat);
    tube.position.set(0, 0.035, 0);
    tube.castShadow = true;

    const shoulderCap = new THREE.Mesh(armSleeveCapGeo, sleeveMat);
    shoulderCap.position.set(0, 0.135, 0);
    shoulderCap.castShadow = true;

    const cuffTrim = new THREE.Mesh(armSleeveCuffGeo, trimMat);
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.set(0, -0.068, 0);

    g.add(tube, shoulderCap, cuffTrim);
    if (addCuffButton) {
      const btn = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.015, 8, 8)),
        mats.brassGold
      );
      btn.position.set(side * 0.125, -0.04, 0.02);
      g.add(btn);
    }
    return g;
  };

  // 46. Pastel Cozy Cardigan (Top — sage knit cardigan shell + cream placket + pockets + wooden buttons + synced sleeves)
  const pastelCardiganGroup = new THREE.Group();
  pastelCardiganGroup.visible = false;
  const cardShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.028, 0.22, 0.24),
    mats.pastelCardiganMat
  );
  cardShell.scale.set(1.02, 1.0, 0.92);
  cardShell.castShadow = true;
  pastelCardiganGroup.add(cardShell);

  const cardPlacketGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.44, 0.028));
  [-1, 1].forEach((side) => {
    const placket = new THREE.Mesh(cardPlacketGeo, mats.cuffCreamMat);
    placket.position.set(side * 0.09, 0.53, 0.435);
    placket.rotation.x = -0.17;
    placket.rotation.y = side * 0.16;
    pastelCardiganGroup.add(placket);

    const pocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.024)),
      mats.cuffCreamMat
    );
    pocket.position.set(side * 0.23, 0.34, 0.41);
    pocket.rotation.y = side * 0.45;
    pocket.rotation.x = 0.06;
    pastelCardiganGroup.add(pocket);
  });
  const woodBtnGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12));
  [0.64, 0.51, 0.38].forEach((by, idx) => {
    const btn = new THREE.Mesh(woodBtnGeo, mats.woodWarm);
    btn.rotation.x = Math.PI / 2 - 0.12;
    btn.position.set(0.088, by, 0.432 + idx * 0.022);
    pastelCardiganGroup.add(btn);
  });
  bodyPivot.add(pastelCardiganGroup);
  const pastelCardiganSleeveL = buildArmSleeve(-1, mats.pastelCardiganMat, mats.cuffCreamMat);
  const pastelCardiganSleeveR = buildArmSleeve(1, mats.pastelCardiganMat, mats.cuffCreamMat);
  leftArm.add(pastelCardiganSleeveL);
  rightArm.add(pastelCardiganSleeveR);

  // 47. Oxford Scholar Blazer (Top — navy wool blazer + notched lapels + crest pocket + brass buttons + sleeves)
  const scholarBlazerGroup = new THREE.Group();
  scholarBlazerGroup.visible = false;
  const blazerShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.03, 0.22, 0.22),
    mats.scholarBlazerMat
  );
  blazerShell.scale.set(1.02, 1.0, 0.92);
  blazerShell.castShadow = true;
  scholarBlazerGroup.add(blazerShell);

  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(sharedLapelGeo, mats.navyFeltMat);
    lapel.position.set(side * 0.08, 0.84, 0.365);
    lapel.rotation.x = -0.22;
    lapel.rotation.y = side === 1 ? 0.22 : Math.PI - 0.22;
    scholarBlazerGroup.add(lapel);
  });
  const blazerChestPocket = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.095, 0.085, 0.02)),
    mats.navyFeltMat
  );
  blazerChestPocket.position.set(0.22, 0.62, 0.39);
  blazerChestPocket.rotation.y = 0.48;
  blazerChestPocket.rotation.x = -0.18;
  const blazerCrestPin = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 12)),
    mats.starGoldMat
  );
  blazerCrestPin.rotation.x = Math.PI / 2;
  blazerCrestPin.position.set(0.228, 0.625, 0.402);
  const brassBtnGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 14));
  [0.54, 0.42, 0.31].forEach((by, idx) => {
    const btn = new THREE.Mesh(brassBtnGeo, mats.brassGold);
    btn.rotation.x = Math.PI / 2 - 0.06;
    btn.position.set(0, by, 0.456 + (idx === 1 ? 0.022 : idx === 2 ? 0.018 : 0));
    scholarBlazerGroup.add(btn);
  });
  scholarBlazerGroup.add(blazerChestPocket, blazerCrestPin);
  bodyPivot.add(scholarBlazerGroup);
  const scholarBlazerSleeveL = buildArmSleeve(-1, mats.scholarBlazerMat, mats.brassGold, true);
  const scholarBlazerSleeveR = buildArmSleeve(1, mats.scholarBlazerMat, mats.brassGold, true);
  leftArm.add(scholarBlazerSleeveL);
  rightArm.add(scholarBlazerSleeveR);

  // 48. Harbor Sailor Jacket (Top — double-breasted navy pea coat + cream lapel trim + 4 anchor buttons + sleeves)
  const sailorJacketGroup = new THREE.Group();
  sailorJacketGroup.visible = false;
  const sailorShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.03, 0.22, 0.2),
    mats.sailorJacketMat
  );
  sailorShell.scale.set(1.02, 1.0, 0.92);
  sailorShell.castShadow = true;
  sailorJacketGroup.add(sailorShell);

  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(sharedLapelGeo, mats.sailorJacketMat);
    lapel.position.set(side * 0.075, 0.84, 0.365);
    lapel.rotation.x = -0.22;
    lapel.rotation.y = side === 1 ? 0.22 : Math.PI - 0.22;
    sailorJacketGroup.add(lapel);

    [0.54, 0.4].forEach((by) => {
      const btn = new THREE.Mesh(brassBtnGeo, mats.brassGold);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(side * 0.075, by, 0.462);
      sailorJacketGroup.add(btn);
    });
  });
  const sailorHemTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.495, 0.016, 8, 28, Math.PI * 1.72)),
    mats.cuffCreamMat
  );
  sailorHemTrim.rotation.x = Math.PI / 2;
  sailorHemTrim.rotation.z = Math.PI * 0.64;
  sailorHemTrim.scale.set(1.02, 0.92, 1.0);
  sailorHemTrim.position.y = 0.23;
  sailorJacketGroup.add(sailorHemTrim);
  bodyPivot.add(sailorJacketGroup);
  const sailorJacketSleeveL = buildArmSleeve(-1, mats.sailorJacketMat, mats.cuffCreamMat, true);
  const sailorJacketSleeveR = buildArmSleeve(1, mats.sailorJacketMat, mats.cuffCreamMat, true);
  leftArm.add(sailorJacketSleeveL);
  rightArm.add(sailorJacketSleeveR);

  // 49. Mountain Explorer Jacket (Top — terracotta field jacket + slate yoke + chest bellows pockets + utility belt)
  const mountainVestGroup = new THREE.Group();
  mountainVestGroup.visible = false;
  const fieldShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.032, 0.22, 0.22),
    mats.mountainVestMat
  );
  fieldShell.scale.set(1.02, 1.0, 0.92);
  fieldShell.castShadow = true;
  const shoulderYoke = new THREE.Mesh(
    createTailoredCoatShellGeo(0.038, 0.68, 0.28),
    mats.packNavyMat
  );
  shoulderYoke.scale.set(1.02, 1.0, 0.92);
  const fieldCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.036, 10, 24, Math.PI * 1.6)),
    mats.packNavyMat
  );
  fieldCollar.rotation.x = Math.PI / 2;
  fieldCollar.rotation.z = Math.PI * 0.7;
  fieldCollar.scale.set(1.03, 0.93, 1.0);
  fieldCollar.position.y = 0.87;
  mountainVestGroup.add(fieldShell, shoulderYoke, fieldCollar);

  [-1, 1].forEach((side) => {
    const chestPocket = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.12, 0.028)),
      mats.explorerFeltMat
    );
    chestPocket.position.set(side * 0.21, 0.56, 0.415);
    chestPocket.rotation.y = side * 0.44;
    chestPocket.rotation.x = -0.14;
    const snap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.014, 8, 8)),
      mats.brassGold
    );
    snap.position.set(side * 0.22, 0.595, 0.428);
    mountainVestGroup.add(chestPocket, snap);
  });
  bodyPivot.add(mountainVestGroup);
  const mountainVestSleeveL = buildArmSleeve(-1, mats.mountainVestMat, mats.explorerFeltMat);
  const mountainVestSleeveR = buildArmSleeve(1, mats.mountainVestMat, mats.explorerFeltMat);
  leftArm.add(mountainVestSleeveL);
  rightArm.add(mountainVestSleeveR);

  // 50. Sleuth Trench Coat (Top — camel gabardine coat + storm lapels + belted brass buckle + sleeves)
  const detectiveTrenchGroup = new THREE.Group();
  detectiveTrenchGroup.visible = false;
  const trenchShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.032, 0.2, 0.2),
    mats.trenchGabardineMat
  );
  trenchShell.scale.set(1.02, 1.0, 0.92);
  trenchShell.castShadow = true;
  detectiveTrenchGroup.add(trenchShell);

  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(sharedLapelGeo, mats.trenchGabardineMat);
    lapel.position.set(side * 0.085, 0.84, 0.368);
    lapel.rotation.x = -0.22;
    lapel.rotation.y = side === 1 ? 0.22 : Math.PI - 0.22;
    detectiveTrenchGroup.add(lapel);
  });
  const trenchBelt = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.515, 0.024, 10, 28)),
    mats.goggleLeatherMat
  );
  trenchBelt.rotation.x = Math.PI / 2;
  trenchBelt.scale.set(1.02, 0.92, 1.0);
  trenchBelt.position.y = 0.42;
  const trenchBuckle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.075, 0.068, 0.026)),
    mats.brassGold
  );
  trenchBuckle.position.set(0, 0.42, 0.478);
  const trenchButtonCol = [0.6, 0.51, 0.31];
  trenchButtonCol.forEach((by) => {
    [-0.07, 0.07].forEach((bx) => {
      const btn = new THREE.Mesh(brassBtnGeo, mats.goggleLeatherMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(bx, by, 0.464);
      detectiveTrenchGroup.add(btn);
    });
  });
  detectiveTrenchGroup.add(trenchBelt, trenchBuckle);
  bodyPivot.add(detectiveTrenchGroup);
  const detectiveTrenchSleeveL = buildArmSleeve(
    -1,
    mats.trenchGabardineMat,
    mats.goggleLeatherMat,
    true
  );
  const detectiveTrenchSleeveR = buildArmSleeve(
    1,
    mats.trenchGabardineMat,
    mats.goggleLeatherMat,
    true
  );
  leftArm.add(detectiveTrenchSleeveL);
  rightArm.add(detectiveTrenchSleeveR);

  // 51. Tailored Paw Cuffs (Paws — symmetrical cream-and-navy folded cuffs + gold cufflinks on both paws)
  const cuffConeGeo = trackGeo(new THREE.CylinderGeometry(0.118, 0.132, 0.088, 22));
  const cuffPipeGeo = trackGeo(new THREE.TorusGeometry(0.121, 0.014, 8, 22));
  const cuffStudGeo = trackGeo(new THREE.SphereGeometry(0.02, 10, 8));

  const buildTailoredPawCuff = (side: -1 | 1) => {
    const grp = new THREE.Group();
    grp.visible = false;
    grp.position.set(side * 0.04, -0.14, 0.05);
    grp.rotation.set(-0.2, 0, -side * 0.25);

    const cuff = new THREE.Mesh(cuffConeGeo, mats.cuffCreamMat);
    cuff.position.set(0, -0.095, 0);
    cuff.castShadow = true;

    const topPipe = new THREE.Mesh(cuffPipeGeo, mats.navyFeltMat);
    topPipe.rotation.x = Math.PI / 2;
    topPipe.position.set(0, -0.052, 0);

    const stud = new THREE.Mesh(cuffStudGeo, mats.brassGold);
    stud.position.set(side * 0.128, -0.098, 0.02);

    grp.add(cuff, topPipe, stud);
    return grp;
  };
  const pawCuffsLeftGroup = buildTailoredPawCuff(-1);
  const pawCuffsRightGroup = buildTailoredPawCuff(1);
  leftArm.add(pawCuffsLeftGroup);
  rightArm.add(pawCuffsRightGroup);

  // 52. Plush Pastel Cuffs (Paws — lavender ribbed cuffs + scalloped mint puffs + coral pearl charm)
  const pastelBaseGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.126, 0.092, 22));
  const puffBeadGeo = trackGeo(new THREE.SphereGeometry(0.03, 10, 8));

  const buildPastelPawCuff = (side: -1 | 1) => {
    const grp = new THREE.Group();
    grp.visible = false;
    grp.position.set(side * 0.04, -0.14, 0.05);
    grp.rotation.set(-0.2, 0, -side * 0.25);

    const cuff = new THREE.Mesh(pastelBaseGeo, mats.cuffPastelMat);
    cuff.position.set(0, -0.095, 0);
    cuff.castShadow = true;

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(puffBeadGeo, mats.mintFeltMat);
      puff.position.set(Math.cos(ang) * 0.124, -0.054, Math.sin(ang) * 0.124);
      grp.add(puff);
    }

    const charm = new THREE.Mesh(cuffStudGeo, mats.pearlWhiteMat);
    charm.position.set(side * 0.13, -0.095, 0.022);
    grp.add(cuff, charm);
    return grp;
  };
  const pastelCuffsLeftGroup = buildPastelPawCuff(-1);
  const pastelCuffsRightGroup = buildPastelPawCuff(1);
  leftArm.add(pastelCuffsLeftGroup);
  rightArm.add(pastelCuffsRightGroup);

  // 53. Starlight Beret (Rare — pastel sky-blue draped felt beret with golden star crest & cream band)
  const starlightBeretGroup = buildBeretAssembly(
    mats.starlightSkyFeltMat,
    mats.cuffCreamMat,
    mats.starlightSkyFeltMat,
    mats.auroraMintGoldMat
  );
  const starlightGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.036, 0)),
    mats.crystalAquaMat
  );
  starlightGem.position.set(0.18, 0.048, 0.222);
  starlightGem.scale.set(0.9, 1.15, 0.55);
  starlightBeretGroup.add(starlightGem);
  headGroup.add(starlightBeretGroup);

  // 54. Prism Scarf (Mythic — luminous orchid silk scarf with twin layered tails & crystal brooch)
  const prismScarfGroup = new THREE.Group();
  prismScarfGroup.visible = false;
  prismScarfGroup.position.set(0, 0.83, 0.03);
  const prismCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.335, 0.072, 12, 26)),
    mats.prismOrchidSilkMat
  );
  prismCollar.rotation.x = Math.PI / 2;
  prismCollar.scale.set(1.06, 0.96, 1.0);
  prismCollar.castShadow = true;
  const prismTailA = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.125, 0.35, 0.056)),
    mats.prismOrchidSilkMat
  );
  prismTailA.position.set(0.15, -0.155, 0.315);
  prismTailA.rotation.set(-0.22, 0.12, -0.14);
  prismTailA.castShadow = true;
  const prismTailB = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.105, 0.26, 0.048)),
    mats.crystalAquaMat
  );
  prismTailB.position.set(0.04, -0.12, 0.335);
  prismTailB.rotation.set(-0.24, -0.06, 0.12);
  const prismBrooch = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.042, 0)),
    mats.auroraMintGoldMat
  );
  prismBrooch.position.set(0.11, -0.01, 0.375);
  prismBrooch.scale.set(0.9, 1.1, 0.55);
  const prismFringe = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.132, 0.034, 0.062)),
    mats.auroraMintGoldMat
  );
  prismFringe.position.set(0.172, -0.33, 0.356);
  prismFringe.rotation.set(-0.22, 0.12, -0.14);
  prismScarfGroup.add(prismCollar, prismTailA, prismTailB, prismBrooch, prismFringe);
  bodyPivot.add(prismScarfGroup);

  // 55. Celestial Shades (Legendary — gold crescent-rimmed sunglasses with iridescent periwinkle lenses)
  const celestialShadesGroup = new THREE.Group();
  celestialShadesGroup.visible = false;
  const celRimGeo = trackGeo(new THREE.TorusGeometry(0.112, 0.017, 10, 24));
  const celLensGeo = trackGeo(new THREE.SphereGeometry(0.104, 14, 12));
  const celArmGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.02, 0.34));
  [-1, 1].forEach((side) => {
    const shadeUnit = new THREE.Group();
    shadeUnit.position.set(side * 0.165, 0.025, 0.458);
    shadeUnit.rotation.y = side * 0.08;
    const rim = new THREE.Mesh(celRimGeo, mats.auroraMintGoldMat);
    rim.scale.set(1.12, 0.92, 1.0);
    rim.castShadow = true;
    const lens = new THREE.Mesh(celLensGeo, mats.celestialPeriwinkleMat);
    lens.scale.set(1.06, 0.88, 0.22);
    lens.position.z = 0.004;
    const earArm = new THREE.Mesh(celArmGeo, mats.auroraMintGoldMat);
    earArm.position.set(side * 0.124, 0.012, -0.155);
    const wingTip = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.024, 0)),
      mats.crystalAquaMat
    );
    wingTip.position.set(side * 0.128, 0.048, 0.012);
    shadeUnit.add(rim, lens, earArm, wingTip);
    celestialShadesGroup.add(shadeUnit);
  });
  const celBridge = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.105, 0.024, 0.02)),
    mats.auroraMintGoldMat
  );
  celBridge.position.set(0, 0.032, 0.466);
  const celBridgeStar = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.026, 0)),
    mats.crystalAquaMat
  );
  celBridgeStar.position.set(0, 0.056, 0.472);
  celBridgeStar.scale.set(0.9, 1.1, 0.6);
  celestialShadesGroup.add(celBridge, celBridgeStar);
  headGroup.add(celestialShadesGroup);

  // 56. A1 Aurora Crown (Exclusive Legendary — engraved aurora gold circlet with prism crystal spires)
  const a1AuroraCrownGroup = new THREE.Group();
  a1AuroraCrownGroup.visible = false;
  a1AuroraCrownGroup.position.set(0, 0.425, 0.025);
  const auroraBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.224, 0.198, 0.072, 26)),
    mats.auroraMintGoldMat
  );
  auroraBand.castShadow = true;
  const auroraHalo = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.215, 0.014, 8, 26)),
    mats.crystalAquaMat
  );
  auroraHalo.rotation.x = Math.PI / 2;
  auroraHalo.position.y = -0.028;
  a1AuroraCrownGroup.add(auroraBand, auroraHalo);
  const auroraSpireGeo = trackGeo(new THREE.ConeGeometry(0.048, 0.145, 6));
  const auroraCrystalGeo = trackGeo(new THREE.OctahedronGeometry(0.03, 0));
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + Math.PI / 2;
    const isFront = i === 0;
    const spire = new THREE.Mesh(auroraSpireGeo, mats.auroraMintGoldMat);
    spire.position.set(Math.cos(ang) * 0.175, isFront ? 0.115 : 0.095, Math.sin(ang) * 0.175);
    spire.scale.setScalar(isFront ? 1.16 : 0.96);
    spire.rotation.z = -Math.cos(ang) * 0.16;
    spire.rotation.x = Math.sin(ang) * 0.16;
    spire.castShadow = true;
    const orb = new THREE.Mesh(auroraCrystalGeo, mats.crystalAquaMat);
    orb.position.set(Math.cos(ang) * 0.19, isFront ? 0.195 : 0.165, Math.sin(ang) * 0.19);
    a1AuroraCrownGroup.add(spire, orb);
  }
  const auroraFrontGem = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.048, 0)),
    mats.prismOrchidSilkMat
  );
  auroraFrontGem.position.set(0, 0.015, 0.224);
  auroraFrontGem.scale.set(0.95, 1.2, 0.56);
  a1AuroraCrownGroup.add(auroraFrontGem);
  headGroup.add(a1AuroraCrownGroup);

  // 57. A2 Celestial Cape (Exclusive Legendary — flowing starry twilight-indigo mantle with gold trim)
  const a2CelestialCapeGroup = new THREE.Group();
  a2CelestialCapeGroup.visible = false;
  const celCapeMesh = new THREE.Mesh(capeGeo, mats.celestialCapeMat);
  celCapeMesh.position.set(0, 0.81, -0.28);
  celCapeMesh.rotation.x = 0.42;
  celCapeMesh.castShadow = true;
  const celCapeCord = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.295, 0.02, 8, 22, Math.PI * 0.9)),
    mats.auroraMintGoldMat
  );
  celCapeCord.rotation.x = Math.PI / 2;
  celCapeCord.rotation.z = Math.PI * 0.05;
  celCapeCord.position.set(0, 0.8, 0.02);
  const celClaspGeo = trackGeo(new THREE.SphereGeometry(0.04, 10, 10));
  const celClaspL = new THREE.Mesh(celClaspGeo, mats.auroraMintGoldMat);
  celClaspL.position.set(-0.24, 0.8, 0.14);
  const celClaspR = new THREE.Mesh(celClaspGeo, mats.auroraMintGoldMat);
  celClaspR.position.set(0.24, 0.8, 0.14);
  const celCapeCrest = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.072, 0)),
    mats.auroraMintGoldMat
  );
  celCapeCrest.position.set(0, 0.52, -0.46);
  celCapeCrest.scale.set(1.0, 1.2, 0.45);
  celCapeCrest.rotation.x = 0.42;
  a2CelestialCapeGroup.add(celCapeMesh, celCapeCord, celClaspL, celClaspR, celCapeCrest);
  bodyPivot.add(a2CelestialCapeGroup);

  // 58. B1 Sovereign Coat (Exclusive Legendary — tailored sovereign ivory coat + gold lapels + orchid sash)
  const b1SovereignCoatGroup = new THREE.Group();
  b1SovereignCoatGroup.visible = false;
  const sovereignShell = new THREE.Mesh(
    createTailoredCoatShellGeo(0.032, 0.2, 0.2),
    mats.sovereignIvoryMat
  );
  sovereignShell.scale.set(1.02, 1.0, 0.92);
  sovereignShell.castShadow = true;
  b1SovereignCoatGroup.add(sovereignShell);
  [-1, 1].forEach((side) => {
    const lapel = new THREE.Mesh(sharedLapelGeo, mats.auroraMintGoldMat);
    lapel.position.set(side * 0.085, 0.84, 0.368);
    lapel.rotation.x = -0.22;
    lapel.rotation.y = side === 1 ? 0.22 : Math.PI - 0.22;
    b1SovereignCoatGroup.add(lapel);
  });
  const sovSash = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.515, 0.025, 10, 28)),
    mats.prismOrchidSilkMat
  );
  sovSash.rotation.x = Math.PI / 2;
  sovSash.scale.set(1.02, 0.92, 1.0);
  sovSash.position.y = 0.42;
  const sovBuckle = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.048, 0)),
    mats.auroraMintGoldMat
  );
  sovBuckle.position.set(0, 0.42, 0.482);
  sovBuckle.scale.set(1.1, 1.1, 0.52);
  [0.6, 0.51, 0.31].forEach((by) => {
    [-0.07, 0.07].forEach((bx) => {
      const btn = new THREE.Mesh(brassBtnGeo, mats.auroraMintGoldMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(bx, by, 0.464);
      b1SovereignCoatGroup.add(btn);
    });
  });
  b1SovereignCoatGroup.add(sovSash, sovBuckle);
  bodyPivot.add(b1SovereignCoatGroup);
  const b1SovereignCoatSleeveL = buildArmSleeve(
    -1,
    mats.sovereignIvoryMat,
    mats.auroraMintGoldMat,
    true
  );
  const b1SovereignCoatSleeveR = buildArmSleeve(
    1,
    mats.sovereignIvoryMat,
    mats.auroraMintGoldMat,
    true
  );
  leftArm.add(b1SovereignCoatSleeveL);
  rightArm.add(b1SovereignCoatSleeveR);

  // 59-82. Seven themed shop sets (4 pieces each): build once, wire into head/body/arms below
  const newSetParts = buildNewOutfitSetParts({
    mats,
    trackGeo,
    buildBeretAssembly,
    createTailoredCoatShellGeo,
    buildArmSleeve,
  });
  Object.values(newSetParts.head).forEach((g) => headGroup.add(g));
  Object.values(newSetParts.body).forEach((g) => bodyPivot.add(g));
  leftArm.add(
    newSetParts.sleeves.baristaApronSleeveL,
    newSetParts.sleeves.botanistJacketSleeveL,
    newSetParts.sleeves.librarianCardiganSleeveL,
    newSetParts.sleeves.courierWindbreakerSleeveL,
    newSetParts.sleeves.rainySlickerSleeveL,
    newSetParts.sleeves.directorVestSleeveL,
    newSetParts.sleeves.bumblebeeSweaterSleeveL,
    newSetParts.sleeves.cinderArmorSleeveL,
    newSetParts.sleeves.lilyShawlSleeveL
  );
  rightArm.add(
    newSetParts.sleeves.baristaApronSleeveR,
    newSetParts.sleeves.botanistJacketSleeveR,
    newSetParts.sleeves.librarianCardiganSleeveR,
    newSetParts.sleeves.courierWindbreakerSleeveR,
    newSetParts.sleeves.rainySlickerSleeveR,
    newSetParts.sleeves.directorVestSleeveR,
    newSetParts.sleeves.bumblebeeSweaterSleeveR,
    newSetParts.sleeves.cinderArmorSleeveR,
    newSetParts.sleeves.lilyShawlSleeveR
  );
  // Paw cuffs attach to the arms themselves (leftArm / rightArm), exactly like the
  // original 'paw-cuffs' and 'pastel-cuffs', and toggle their own meshes.
  Object.values(newSetParts.pawCuffs).forEach((pair) => {
    leftArm.add(pair.left);
    rightArm.add(pair.right);
  });

  // Wave 2 modular outfit set pieces (28 pieces across head, face, top, neck, back, paws)
  const wave2SetParts = buildWave2OutfitSetParts({
    mats,
    trackGeo,
    buildBeretAssembly,
    createTailoredCoatShellGeo,
    buildArmSleeve,
  });
  Object.values(wave2SetParts.head).forEach((g) => headGroup.add(g));
  Object.values(wave2SetParts.body).forEach((g) => bodyPivot.add(g));
  leftArm.add(
    wave2SetParts.sleeves.cloudTeaCardiganSleeveL,
    wave2SetParts.sleeves.origamiKimonoSleeveL,
    wave2SetParts.sleeves.mossTerraceSweaterSleeveL
  );
  rightArm.add(
    wave2SetParts.sleeves.cloudTeaCardiganSleeveR,
    wave2SetParts.sleeves.origamiKimonoSleeveR,
    wave2SetParts.sleeves.mossTerraceSweaterSleeveR
  );
  Object.values(wave2SetParts.pawCuffs).forEach((pair) => {
    leftArm.add(pair.left);
    rightArm.add(pair.right);
  });

  const syncAccessories = new THREE.Group();
  syncAccessories.add(bowTieGroup);
  bodyPivot.add(syncAccessories);
  syncAccessories.visible = false;

  const profProxy = new Proxy(professorGroup, {
    set(target, prop, value) {
      if (prop === 'visible') {
        syncAccessories.visible = Boolean(value);
        pointerStick.visible = Boolean(value);
      }
      return Reflect.set(target, prop, value);
    },
  });

  let ownerArchitect: OwnerArchitectParts | null = null;
  let ownerAura: ReturnType<typeof buildOwnerCryptoAura> = null;
  let ownerAuraId:CryptoItemId|null=null;
  let activePersonaCache: CatPersonaId = 'classic';
  const applyAppearance = (opts: CatAppearanceOptions) => {
    const aura=variant==='primary'?opts.ownerAuraId??null:null;
    if(aura!==ownerAuraId){ownerAura?.dispose();ownerAura=aura?buildOwnerCryptoAura(aura,root):null;ownerAuraId=aura;}
    const targetPersona: CatPersonaId =
      variant === 'primary' ? (opts.persona ?? 'classic') : 'classic';
    if (variant === 'primary' && targetPersona !== activePersonaCache) {
      activePersonaCache = targetPersona;
      const nextBase =
        targetPersona === 'pink-teacher' ? mats.furPinkCream : mats.furWhite;
      const nextSpot =
        targetPersona === 'pink-teacher' ? mats.furPinkSpot : mats.furNavy;
      baseFurMeshes.forEach((m) => {
        m.material = nextBase;
      });
      spotFurMeshes.forEach((m) => {
        m.material = nextSpot;
      });
    }

    const isPinkTeacher = variant === 'primary' && targetPersona === 'pink-teacher';
    pinkBlushGroup.visible = isPinkTeacher;
    leftEyeLashes.visible = isPinkTeacher;
    rightEyeLashes.visible = isPinkTeacher;
    eyelashGroup.visible = isPinkTeacher;

    const ownerEnabled = variant === 'primary' && Boolean(opts.equippedOutfits?.includes(OWNER_ARCHITECT_ID));
    if (ownerEnabled && !ownerArchitect) ownerArchitect = buildOwnerArchitectParts(headGroup, bodyPivot, root);
    ownerArchitect?.setVisible(ownerEnabled);
    const equipped = ownerEnabled ? [] : opts.equippedOutfits ?? [];
    const equippedSet = new Set(equipped);
    const showProf = Boolean(
      !ownerEnabled && (opts.sceneProfessorMode || equippedSet.has('professor-set'))
    );
    const showHat = Boolean(!ownerEnabled && (opts.sceneHat || equippedSet.has('beret')));
    const showHeadphones = Boolean(
      !ownerEnabled && (opts.sceneHeadphones || equippedSet.has('headphones'))
    );
    const hasCustomNeckwear =
      variant === 'primary' &&
      (equippedSet.has('mint-scarf') ||
        equippedSet.has('librarian-tassel-scarf') ||
        equippedSet.has('bumblebee-collar') ||
        equippedSet.has('prism-scarf') ||
        equippedSet.has('dapper-bowtie') ||
        equippedSet.has('spiked-collar') ||
        equippedSet.has('pearl-necklace') ||
        equippedSet.has('walkie-strap') ||
        equippedSet.has('necktie') ||
        equippedSet.has('ruffle-collar') ||
        equippedSet.has('sailor-scarf') ||
        equippedSet.has('cloud-tea-teapot-charm') ||
        equippedSet.has('dawn-compass-collar') ||
        equippedSet.has('moss-terrace-scarf') ||
        equippedSet.has('matcha-bell-ribbon') ||
        equippedSet.has('celadon-jade-amulet') ||
        equippedSet.has('lavender-shawl-wrap'));

    pinkBowGroup.visible =
      variant === 'primary' &&
      !ownerEnabled && shouldShowPinkSignatureBow(targetPersona, equipped);

    profProxy.visible = showProf;
    if (hasCustomNeckwear) {
      // Keep professor glasses & pointer visible, defer chest bow-tie slot to active neckwear
      syncAccessories.visible = false;
    }
    hatGroup.visible = showHat;
    headphonesGroup.visible = showHeadphones;
    navyBeretGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('navy-beret');
    starlightBeretGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('starlight-beret');
    sailorHatGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('sailor-hat');
    explorerHatGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('explorer-hat');
    detectiveCapGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('detective-cap');

    scarfGroup.visible = variant === 'primary' && equippedSet.has('mint-scarf');
    prismScarfGroup.visible = variant === 'primary' && equippedSet.has('prism-scarf');
    starCrownGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('star-crown');
    a1AuroraCrownGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('a1-aurora-crown');
    wizardHatGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('wizard-hat');
    astroHelmetGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('astro-helmet');
    bunnyEarsGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('bunny-ears');
    romanCrestGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('roman-crest');
    propellerBeanieGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('propeller-beanie');
    neonVisorGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('neon-visor');
    chefHatGroup.visible =
      variant === 'primary' && !showHat && equippedSet.has('chef-hat');
    capeGroup.visible =
      variant === 'primary' && equippedSet.has('superhero-cape');
    a2CelestialCapeGroup.visible =
      variant === 'primary' && equippedSet.has('a2-celestial-cape');
    jetpackGroup.visible =
      variant === 'primary' && equippedSet.has('mini-jetpack');
    wingsGroup.visible =
      variant === 'primary' && equippedSet.has('fairy-wings');
    backpackGroup.visible =
      variant === 'primary' && equippedSet.has('explorer-pack');
    rocketBoosterGroup.visible =
      variant === 'primary' && equippedSet.has('rocket-booster');
    pencilQuiverGroup.visible =
      variant === 'primary' && equippedSet.has('pencil-quiver');
    sushiPillowGroup.visible =
      variant === 'primary' && equippedSet.has('sushi-pillow');
    emblemCapeGroup.visible =
      variant === 'primary' && equippedSet.has('emblem-cape');
    pilotGogglesGroup.visible =
      variant === 'primary' && equippedSet.has('pilot-goggles');
    monocleMustacheGroup.visible =
      variant === 'primary' && equippedSet.has('monocle-mustache');
    starShadesGroup.visible =
      variant === 'primary' && equippedSet.has('star-shades');
    celestialShadesGroup.visible =
      variant === 'primary' && equippedSet.has('celestial-shades');
    detectiveLoupeGroup.visible =
      variant === 'primary' && equippedSet.has('detective-loupe');
    dapperBowTieGroup.visible =
      variant === 'primary' && equippedSet.has('dapper-bowtie');
    spikedCollarGroup.visible =
      variant === 'primary' && equippedSet.has('spiked-collar');
    pearlNecklaceGroup.visible =
      variant === 'primary' && equippedSet.has('pearl-necklace');
    walkieStrapGroup.visible =
      variant === 'primary' && equippedSet.has('walkie-strap');
    necktieGroup.visible = variant === 'primary' && equippedSet.has('necktie');
    ruffleCollarGroup.visible =
      variant === 'primary' && equippedSet.has('ruffle-collar');
    sailorScarfGroup.visible =
      variant === 'primary' && equippedSet.has('sailor-scarf');

    const showCardigan =
      variant === 'primary' && equippedSet.has('pastel-cardigan');
    pastelCardiganGroup.visible = showCardigan;
    pastelCardiganSleeveL.visible = showCardigan;
    pastelCardiganSleeveR.visible = showCardigan;

    const showBlazer =
      variant === 'primary' && equippedSet.has('scholar-blazer');
    scholarBlazerGroup.visible = showBlazer;
    scholarBlazerSleeveL.visible = showBlazer;
    scholarBlazerSleeveR.visible = showBlazer;

    const showSailorJacket =
      variant === 'primary' && equippedSet.has('sailor-jacket');
    sailorJacketGroup.visible = showSailorJacket;
    sailorJacketSleeveL.visible = showSailorJacket;
    sailorJacketSleeveR.visible = showSailorJacket;

    const showMountainVest =
      variant === 'primary' && equippedSet.has('mountain-vest');
    mountainVestGroup.visible = showMountainVest;
    mountainVestSleeveL.visible = showMountainVest;
    mountainVestSleeveR.visible = showMountainVest;

    const showTrench =
      variant === 'primary' && equippedSet.has('detective-trench');
    detectiveTrenchGroup.visible = showTrench;
    detectiveTrenchSleeveL.visible = showTrench;
    detectiveTrenchSleeveR.visible = showTrench;

    const showSovereignCoat =
      variant === 'primary' && equippedSet.has('b1-sovereign-coat');
    b1SovereignCoatGroup.visible = showSovereignCoat;
    b1SovereignCoatSleeveL.visible = showSovereignCoat;
    b1SovereignCoatSleeveR.visible = showSovereignCoat;

    const showTailoredCuffs =
      variant === 'primary' && equippedSet.has('paw-cuffs');
    pawCuffsLeftGroup.visible = showTailoredCuffs;
    pawCuffsRightGroup.visible = showTailoredCuffs;

    const showPastelCuffs =
      variant === 'primary' && equippedSet.has('pastel-cuffs');
    pastelCuffsLeftGroup.visible = showPastelCuffs;
    pastelCuffsRightGroup.visible = showPastelCuffs;

    // ===== 7 new themed sets + 2 animated legendary sets (32 single pieces) =====
    const main = variant === 'primary';
    const on = (id: string) => main && equippedSet.has(id as CatOutfitId);
    const p = newSetParts;
    // Head pieces
    p.head.baristaBeret.visible = on('barista-beret') && !showHat;
    p.head.botanistHat.visible = on('botanist-hat') && !showHat;
    p.head.courierCap.visible = on('courier-cap') && !showHat;
    p.head.directorBeret.visible = on('director-beret') && !showHat;
    p.head.rainyHood.visible = on('rainy-hood') && !showHat;
    p.head.bumblebeeHood.visible = on('bumblebee-hood') && !showHat;
    p.head.cinderHelmet.visible = on('cinder-helmet') && !showHat;
    p.head.lilyCrown.visible = on('lily-crown') && !showHat;
    p.head.librarianGlasses.visible = on('librarian-glasses');
    p.head.botanistLoupe.visible = on('botanist-loupe');
    // Tops (shell + synced sleeves)
    const showBaristaApron = on('barista-apron');
    p.body.baristaApron.visible = showBaristaApron;
    p.sleeves.baristaApronSleeveL.visible = showBaristaApron;
    p.sleeves.baristaApronSleeveR.visible = showBaristaApron;
    const showBotanistJacket = on('botanist-jacket');
    p.body.botanistJacket.visible = showBotanistJacket;
    p.sleeves.botanistJacketSleeveL.visible = showBotanistJacket;
    p.sleeves.botanistJacketSleeveR.visible = showBotanistJacket;
    const showLibrarianCardigan = on('librarian-cardigan');
    p.body.librarianCardigan.visible = showLibrarianCardigan;
    p.sleeves.librarianCardiganSleeveL.visible = showLibrarianCardigan;
    p.sleeves.librarianCardiganSleeveR.visible = showLibrarianCardigan;
    const showCourierWindbreaker = on('courier-windbreaker');
    p.body.courierWindbreaker.visible = showCourierWindbreaker;
    p.sleeves.courierWindbreakerSleeveL.visible = showCourierWindbreaker;
    p.sleeves.courierWindbreakerSleeveR.visible = showCourierWindbreaker;
    const showRainySlicker = on('rainy-slicker');
    p.body.rainySlicker.visible = showRainySlicker;
    p.sleeves.rainySlickerSleeveL.visible = showRainySlicker;
    p.sleeves.rainySlickerSleeveR.visible = showRainySlicker;
    const showDirectorVest = on('director-vest');
    p.body.directorVest.visible = showDirectorVest;
    p.sleeves.directorVestSleeveL.visible = showDirectorVest;
    p.sleeves.directorVestSleeveR.visible = showDirectorVest;
    const showBeeSweater = on('bumblebee-sweater');
    p.body.bumblebeeSweater.visible = showBeeSweater;
    p.sleeves.bumblebeeSweaterSleeveL.visible = showBeeSweater;
    p.sleeves.bumblebeeSweaterSleeveR.visible = showBeeSweater;
    const showCinderArmor = on('cinder-armor');
    p.body.cinderArmor.visible = showCinderArmor;
    p.sleeves.cinderArmorSleeveL.visible = showCinderArmor;
    p.sleeves.cinderArmorSleeveR.visible = showCinderArmor;
    const showLilyShawl = on('lily-shawl');
    p.body.lilyShawl.visible = showLilyShawl;
    p.sleeves.lilyShawlSleeveL.visible = showLilyShawl;
    p.sleeves.lilyShawlSleeveR.visible = showLilyShawl;
    // Neck & back pieces
    p.body.baristaWhisk.visible = on('barista-whisk');
    p.body.librarianScarf.visible = on('librarian-tassel-scarf');
    p.body.directorClapper.visible = on('director-clapper');
    p.body.beeCollar.visible = on('bumblebee-collar');
    p.body.librarianBookstack.visible = on('librarian-bookstack');
    p.body.courierSatchel.visible = on('courier-satchel');
    p.body.rainyUmbrella.visible = on('rainy-umbrella');
    p.body.beeWings.visible = on('bumblebee-wings');
    p.body.cinderCloak.visible = on('cinder-cloak');
    p.body.lilyRipple.visible = on('lily-ripple');
    // Paw cuffs
    for (const [cuffId, pair] of [
      ['barista-cuffs', p.pawCuffs.baristaCuffs],
      ['botanist-gloves', p.pawCuffs.botanistGloves],
      ['courier-cuffs', p.pawCuffs.courierCuffs],
      ['rainy-cuffs', p.pawCuffs.rainyCuffs],
      ['director-cuffs', p.pawCuffs.directorCuffs],
      ['cinder-gauntlets', p.pawCuffs.cinderGauntlets],
      ['lily-bracelet', p.pawCuffs.lilyBracelet],
    ] as const) {
      const onCuff = on(cuffId);
      pair.left.visible = onCuff;
      pair.right.visible = onCuff;
    }

    // ===== Wave 2 outfits (28 pieces) =====
    const w2 = wave2SetParts;
    w2.head.cloudTeaBeret.visible = on('cloud-tea-beret') && !showHat;
    w2.head.origamiCraneCrest.visible = on('origami-crane-crest') && !showHat;
    w2.head.mossTerraceCap.visible = on('moss-terrace-cap') && !showHat;
    w2.head.waffleBeret.visible = on('waffle-beret') && !showHat;
    w2.head.auroraHalos.visible = on('aurora-halos') && !showHat;
    w2.head.dawnBrassAstrolabe.visible = on('dawn-brass-astrolabe');
    w2.head.sakuraPetalSpecs.visible = on('sakura-petal-specs');
    w2.head.pearlCatMask.visible = on('pearl-cat-mask');
    w2.head.amberTeaMonocle.visible = on('amber-tea-monocle');

    const showCloudTeaCardigan = on('cloud-tea-cardigan');
    w2.body.cloudTeaCardigan.visible = showCloudTeaCardigan;
    w2.sleeves.cloudTeaCardiganSleeveL.visible = showCloudTeaCardigan;
    w2.sleeves.cloudTeaCardiganSleeveR.visible = showCloudTeaCardigan;

    const showOrigamiKimono = on('origami-kimono-wrap');
    w2.body.origamiKimonoWrap.visible = showOrigamiKimono;
    w2.sleeves.origamiKimonoSleeveL.visible = showOrigamiKimono;
    w2.sleeves.origamiKimonoSleeveR.visible = showOrigamiKimono;

    const showMossSweater = on('moss-terrace-sweater');
    w2.body.mossTerraceSweater.visible = showMossSweater;
    w2.sleeves.mossTerraceSweaterSleeveL.visible = showMossSweater;
    w2.sleeves.mossTerraceSweaterSleeveR.visible = showMossSweater;

    w2.body.cloudTeaTeapotCharm.visible = on('cloud-tea-teapot-charm');
    w2.body.dawnCompassCollar.visible = on('dawn-compass-collar');
    w2.body.mossTerraceScarf.visible = on('moss-terrace-scarf');
    w2.body.matchaBellRibbon.visible = on('matcha-bell-ribbon');
    w2.body.celadonJadeAmulet.visible = on('celadon-jade-amulet');
    w2.body.lavenderShawlWrap.visible = on('lavender-shawl-wrap');

    w2.body.cloudTeaSteamTray.visible = on('cloud-tea-steam-tray');
    w2.body.origamiPaperWings.visible = on('origami-paper-wings');
    w2.body.dawnStarCloak.visible = on('dawn-star-cloak');
    w2.body.mossTerracePlanter.visible = on('moss-terrace-planter');
    w2.body.kiteWindPack.visible = on('kite-wind-pack');
    w2.body.lanternFireflyPack.visible = on('lantern-firefly-pack');

    for (const [cuffId, pair] of [
      ['origami-ribbon-cuffs', w2.pawCuffs.origamiRibbonCuffs],
      ['dawn-star-mittens', w2.pawCuffs.dawnStarMittens],
      ['cloud-paw-warmers', w2.pawCuffs.cloudPawWarmers],
      ['moonstone-bangles', w2.pawCuffs.moonstoneBangles],
    ] as const) {
      const onCuff = on(cuffId);
      pair.left.visible = onCuff;
      pair.right.visible = onCuff;
    }
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftEar,
    rightEar,
    leftEye,
    rightEye,
    leftArm,
    rightArm,
    tailPivot,
    professorGroup: profProxy,
    headphonesGroup,
    highlightRing,
    backAnchor,
    pawAnchor,
    pointerStick,
    pawBrushGroup,
    hatGroup,
    scarfGroup,
    starCrownGroup,
    wizardHatGroup,
    astroHelmetGroup,
    bunnyEarsGroup,
    capeGroup,
    jetpackGroup,
    wingsGroup,
    backpackGroup,
    pilotGogglesGroup,
    dapperBowTieGroup,
    romanCrestGroup,
    propellerBeanieGroup,
    propellerRotor,
    neonVisorGroup,
    chefHatGroup,
    monocleMustacheGroup,
    starShadesGroup,
    detectiveLoupeGroup,
    spikedCollarGroup,
    pearlNecklaceGroup,
    walkieStrapGroup,
    rocketBoosterGroup,
    pencilQuiverGroup,
    sushiPillowGroup,
    emblemCapeGroup,
    navyBeretGroup,
    sailorHatGroup,
    explorerHatGroup,
    detectiveCapGroup,
    necktieGroup,
    ruffleCollarGroup,
    sailorScarfGroup,
    pastelCardiganGroup,
    pastelCardiganSleeveL,
    pastelCardiganSleeveR,
    scholarBlazerGroup,
    scholarBlazerSleeveL,
    scholarBlazerSleeveR,
    sailorJacketGroup,
    sailorJacketSleeveL,
    sailorJacketSleeveR,
    mountainVestGroup,
    mountainVestSleeveL,
    mountainVestSleeveR,
    detectiveTrenchGroup,
    detectiveTrenchSleeveL,
    detectiveTrenchSleeveR,
    pawCuffsLeftGroup,
    pawCuffsRightGroup,
    pastelCuffsLeftGroup,
    pastelCuffsRightGroup,
    starlightBeretGroup,
    prismScarfGroup,
    celestialShadesGroup,
    a1AuroraCrownGroup,
    a2CelestialCapeGroup,
    b1SovereignCoatGroup,
    b1SovereignCoatSleeveL,
    b1SovereignCoatSleeveR,
    newSetParts,
    wave2SetParts,
    pinkBlushGroup,
    pinkBowGroup,
    eyelashGroup,
    lowBatteryGroup,
    lowBatteryBar,
    applyAppearance,
    updateOwnerArchitectMotion: (elapsed,dt,moving,reduced) => { if(ownerArchitect) updateOwnerArchitectAnimation(ownerArchitect,elapsed,dt,moving,reduced); ownerAura?.update(elapsed,reduced); },
    dispose: () => {
      ownerArchitect?.dispose(); ownerArchitect=null; ownerAura?.dispose(); ownerAura=null;
      geometries.forEach((g) => g.dispose());
      newSetParts.animated?.lilyRippleBaseMats.forEach((m) => m.dispose());
      wave2SetParts.dispose();
    },
  };
}
