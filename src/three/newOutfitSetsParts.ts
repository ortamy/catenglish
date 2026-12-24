import * as THREE from 'three';
import type { CatMaterialLibrary } from './catMaterials';

/**
 * Procedural 3D pieces for the 7 themed shop sets (Bakery Barista, Botanist Greenhouse,
 * Night Owl Librarian, Retro Courier, Rainy Day Commuter, Cinema Director, Bumblebee Cat)
 * plus the 2 animated Legendary sets (Cinder Knight, Pond Lily).
 *
 * All geometry and materials are created once per rig through `trackGeo` and attached to the
 * caller's groups, so there are zero allocations per frame. Every group starts hidden and is
 * toggled by `applyAppearance`, exactly like the existing curated sets.
 */

export interface NewOutfitSetPartsInput {
  mats: CatMaterialLibrary;
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  /** Draped felt beret assembly helper from catModel (reused by baker & director berets). */
  buildBeretAssembly: (
    crownMat: THREE.Material,
    bandMat: THREE.Material,
    stemMat: THREE.Material,
    pinMat: THREE.Material
  ) => THREE.Group;
  /** Tailored torso shell lathe from catModel (tracks the torso profile). */
  createTailoredCoatShellGeo: (
    radialOffset: number,
    yMin: number,
    phiHalfOpening: number
  ) => THREE.BufferGeometry;
  /** Hollow sleeve (tube + shoulder cap + cuff trim) added to an arm group. */
  buildArmSleeve: (
    side: -1 | 1,
    sleeveMat: THREE.Material,
    trimMat: THREE.Material,
    addCuffButton?: boolean
  ) => THREE.Group;
}

export interface NewOutfitSetPawCuffs {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
}

export interface LegendaryOutfitAnimHandles {
  cinderCloakPivot: THREE.Group;
  cinderCloakSideL: THREE.Group;
  cinderCloakSideR: THREE.Group;
  cinderCrestPlumes: THREE.Mesh[];
  cinderSparks: THREE.Mesh[];
  cinderLavaTex: THREE.Texture | null;
  cinderLavaEmissiveTex: THREE.Texture | null;
  cinderArmorMat: THREE.MeshStandardMaterial | null;
  cinderLavaMat: THREE.MeshStandardMaterial | null;
  lilyLotusPivot: THREE.Group;
  lilyOuterPetals: THREE.Mesh[];
  lilyInnerPetals: THREE.Mesh[];
  lilyRippleRings: THREE.Mesh[];
  lilyRippleBaseMats: THREE.MeshStandardMaterial[];
  lilyFireflies: THREE.Mesh[];
}

export interface NewOutfitSetParts {
  /** Head-group pieces (berets, hats, hoods, spectacles, loupe, legendary helms & crowns). */
  head: {
    baristaBeret: THREE.Group;
    botanistHat: THREE.Group;
    librarianGlasses: THREE.Group;
    botanistLoupe: THREE.Group;
    rainyHood: THREE.Group;
    directorBeret: THREE.Group;
    bumblebeeHood: THREE.Group;
    courierCap: THREE.Group;
    cinderHelmet: THREE.Group;
    lilyCrown: THREE.Group;
  };
  /** Body-group pieces (tops, neckwear, backwear, legendary armors, cloaks & ripples). */
  body: {
    baristaApron: THREE.Group;
    botanistJacket: THREE.Group;
    librarianCardigan: THREE.Group;
    courierWindbreaker: THREE.Group;
    rainySlicker: THREE.Group;
    directorVest: THREE.Group;
    bumblebeeSweater: THREE.Group;
    baristaWhisk: THREE.Group;
    librarianScarf: THREE.Group;
    directorClapper: THREE.Group;
    beeCollar: THREE.Group;
    librarianBookstack: THREE.Group;
    courierSatchel: THREE.Group;
    rainyUmbrella: THREE.Group;
    beeWings: THREE.Group;
    cinderArmor: THREE.Group;
    cinderCloak: THREE.Group;
    lilyShawl: THREE.Group;
    lilyRipple: THREE.Group;
  };
  /** Arm sleeves to attach to leftArm (L) / rightArm (R). */
  sleeves: {
    baristaApronSleeveL: THREE.Group;
    baristaApronSleeveR: THREE.Group;
    botanistJacketSleeveL: THREE.Group;
    botanistJacketSleeveR: THREE.Group;
    librarianCardiganSleeveL: THREE.Group;
    librarianCardiganSleeveR: THREE.Group;
    courierWindbreakerSleeveL: THREE.Group;
    courierWindbreakerSleeveR: THREE.Group;
    rainySlickerSleeveL: THREE.Group;
    rainySlickerSleeveR: THREE.Group;
    directorVestSleeveL: THREE.Group;
    directorVestSleeveR: THREE.Group;
    bumblebeeSweaterSleeveL: THREE.Group;
    bumblebeeSweaterSleeveR: THREE.Group;
    cinderArmorSleeveL: THREE.Group;
    cinderArmorSleeveR: THREE.Group;
    lilyShawlSleeveL: THREE.Group;
    lilyShawlSleeveR: THREE.Group;
  };
  /** Paw cuffs: attach `left` to leftArm and `right` to rightArm. */
  pawCuffs: {
    baristaCuffs: NewOutfitSetPawCuffs;
    botanistGloves: NewOutfitSetPawCuffs;
    courierCuffs: NewOutfitSetPawCuffs;
    rainyCuffs: NewOutfitSetPawCuffs;
    directorCuffs: NewOutfitSetPawCuffs;
    cinderGauntlets: NewOutfitSetPawCuffs;
    lilyBracelet: NewOutfitSetPawCuffs;
  };
  /** Pre-allocated animation handles for the 2 animated Legendary sets. */
  animated: LegendaryOutfitAnimHandles;
}

export function buildNewOutfitSetParts(input: NewOutfitSetPartsInput): NewOutfitSetParts {
  const { mats, trackGeo, buildBeretAssembly, createTailoredCoatShellGeo, buildArmSleeve } = input;

  const hidden = () => {
    const g = new THREE.Group();
    g.visible = false;
    return g;
  };
  const ball = (r: number) => trackGeo(new THREE.SphereGeometry(r, 10, 8));

  // ===========================================================================
  // HEAD PIECES
  // ===========================================================================

  // 59. Bakery Barista Beret — cream baker beret + fluted band + caramel rosette pin
  const baristaBeret = buildBeretAssembly(
    mats.baristaBeretMat,
    mats.baristaCreamMat,
    mats.baristaBeretMat,
    mats.brassGold
  );
  baristaBeret.visible = false;
  baristaBeret.position.set(0.07, 0.42, 0.01);
  baristaBeret.rotation.set(0.05, 0, -0.2);
  const rosette = new THREE.Mesh(ball(0.026), mats.baristaCreamMat);
  rosette.position.set(0.165, 0.05, 0.205);
  rosette.scale.set(1.25, 1.25, 0.5);
  const rosetteCore = new THREE.Mesh(ball(0.02), mats.brassGold);
  rosetteCore.position.set(0.165, 0.05, 0.217);
  rosetteCore.scale.set(0.5, 0.5, 0.4);
  baristaBeret.add(rosette, rosetteCore);

  // 60. Woven Straw Gardener Hat — wide brim, round straw crown, olive ribbon, brass leaf pins
  const botanistHat = hidden();
  botanistHat.position.set(0, 0.42, 0.01);
  botanistHat.rotation.x = -0.05;
  const strawBrimProfile = [
    new THREE.Vector2(0.18, 0.012),
    new THREE.Vector2(0.3, -0.004),
    new THREE.Vector2(0.42, -0.03),
    new THREE.Vector2(0.43, -0.012),
    new THREE.Vector2(0.2, 0.026),
  ];
  const strawBrim = new THREE.Mesh(
    trackGeo(new THREE.LatheGeometry(strawBrimProfile, 30)),
    mats.botanistStrawMat
  );
  strawBrim.scale.set(0.95, 1.0, 1.06);
  strawBrim.castShadow = true;
  const strawCrown = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.15, 0.215, 0.17, 24)),
    mats.botanistStrawMat
  );
  strawCrown.position.y = 0.09;
  strawCrown.scale.set(0.9, 1.0, 1.05);
  strawCrown.castShadow = true;
  const strawBand = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.208, 0.02, 8, 26)),
    mats.botanistMossMat
  );
  strawBand.rotation.x = Math.PI / 2;
  strawBand.scale.set(0.9, 1.05, 1.0);
  strawBand.position.y = 0.03;
  const leafPin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.03, 0.075, 6)), mats.brassGold);
  leafPin.position.set(0.01, 0.04, 0.222);
  leafPin.rotation.x = 0.4;
  const leafPin2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.055, 6)), mats.brassGold);
  leafPin2.position.set(-0.022, 0.04, 0.222);
  leafPin2.rotation.set(0.4, 0, -0.4);
  botanistHat.add(strawBrim, strawCrown, strawBand, leafPin, leafPin2);

  // 61. Round Reading Spectacles — thin gold round lenses, lavender tint, dangling chain beads
  const librarianGlasses = hidden();
  const roundRimGeo = trackGeo(new THREE.TorusGeometry(0.1, 0.013, 10, 26));
  const roundLensGeo = trackGeo(new THREE.SphereGeometry(0.094, 16, 12));
  const templeGeo = trackGeo(new THREE.BoxGeometry(0.016, 0.016, 0.32));
  const chainGeo = trackGeo(new THREE.BoxGeometry(0.01, 0.09, 0.01));
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(roundRimGeo, mats.brassGold);
    rim.position.set(side * 0.16, 0.02, 0.46);
    const lens = new THREE.Mesh(roundLensGeo, mats.celestialPeriwinkleMat);
    lens.scale.set(1.0, 1.0, 0.18);
    lens.position.set(side * 0.16, 0.02, 0.455);
    const arm = new THREE.Mesh(templeGeo, mats.brassGold);
    arm.position.set(side * 0.275, 0.03, 0.305);
    const chain = new THREE.Mesh(chainGeo, mats.librarianLavenderMat);
    chain.position.set(side * 0.262, -0.05, 0.44);
    chain.rotation.z = side * 0.2;
    librarianGlasses.add(rim, lens, arm, chain);
  });
  const glassesBridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.018, 0.018)), mats.brassGold);
  glassesBridge.position.set(0, 0.032, 0.462);
  librarianGlasses.add(glassesBridge);

  // 62. Brass Plant Loupe — brass ring over one eye, crystal lens, sage handle & cord
  const botanistLoupe = hidden();
  const loupeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.085, 0.016, 10, 26)), mats.brassGold);
  loupeRing.position.set(-0.16, 0.02, 0.465);
  const loupeGlass = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.076, 14, 12)),
    mats.celestialPeriwinkleMat
  );
  loupeGlass.scale.set(1, 1, 0.22);
  loupeGlass.position.set(-0.16, 0.02, 0.462);
  const loupeHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.13, 8)),
    mats.botanistMossMat
  );
  loupeHandle.position.set(-0.07, -0.1, 0.45);
  loupeHandle.rotation.z = 0.55;
  const loupeCord = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.09, 0.009, 6, 18)),
    mats.botanistMossMat
  );
  loupeCord.position.set(-0.16, -0.115, 0.45);
  botanistLoupe.add(loupeRing, loupeGlass, loupeHandle, loupeCord);

  // Hood shell: a vertical ring dome covering back and sides with a 105° face opening
  // centered on +Z (forward), so eyes, glasses and loupe stay fully visible.
  // three.js sphere: x=-r cos(phi), z=r sin(phi). Forward (+Z) is phi = PI/2.
  const buildHoodDomeGeo = (radius: number, yScale: number, zScale: number, openHalfAngle = 0.92) => {
    const phiLen = Math.PI * 2 - openHalfAngle * 2;
    const phiStart = Math.PI / 2 + openHalfAngle;
    const dome = new THREE.SphereGeometry(radius, 28, 16, phiStart, phiLen);
    dome.scale(1.14, yScale, zScale * 1.02);
    return trackGeo(dome);
  };
  const hoodDomeGeo = buildHoodDomeGeo(0.53, 0.97, 1.03);

  // 63. Raincloud Hood with Ears — glossy storm-blue hood with an open face window, cream ear lining
  const rainyHood = hidden();
  rainyHood.position.set(0, 0.02, -0.04);
  const hoodCrown = new THREE.Mesh(hoodDomeGeo, mats.rainyHoodMat);
  hoodCrown.position.set(0, 0.07, 0.03);
  hoodCrown.castShadow = true;
  const hoodBack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 22, 16)), mats.rainyHoodMat);
  hoodBack.position.set(0, 0.12, -0.12);
  hoodBack.scale.set(1.06, 1.0, 0.72);
  const hoodEarL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.3, 14)), mats.rainyHoodMat);
  hoodEarL.position.set(-0.31, 0.5, -0.02);
  hoodEarL.rotation.z = 0.26;
  const hoodEarR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.12, 0.3, 14)), mats.rainyHoodMat);
  hoodEarR.position.set(0.31, 0.5, -0.02);
  hoodEarR.rotation.z = -0.26;
  const hoodEarInL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.16, 12)), mats.cuffCreamMat);
  hoodEarInL.position.set(-0.3, 0.49, 0.0);
  hoodEarInL.rotation.z = 0.26;
  const hoodEarInR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.16, 12)), mats.cuffCreamMat);
  hoodEarInR.position.set(0.3, 0.49, 0.0);
  hoodEarInR.rotation.z = -0.26;
  rainyHood.add(hoodCrown, hoodBack, hoodEarL, hoodEarR, hoodEarInL, hoodEarInR);

  // 64. Director Notebook Beret — slate-indigo beret, crimson band, clapboard pin
  const directorBeret = buildBeretAssembly(
    mats.directorBeretMat,
    mats.directorClapperMat,
    mats.directorBeretMat,
    mats.crimsonCrestMat
  );
  directorBeret.visible = false;
  directorBeret.position.set(-0.07, 0.43, 0.01);
  directorBeret.rotation.set(0.05, 0, 0.18);
  const clapperPin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.06, 0.012)), mats.directorClapperMat);
  clapperPin.position.set(-0.16, 0.05, 0.205);
  clapperPin.rotation.y = -0.12;
  const clapperPinStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.016, 0.014)), mats.cuffCreamMat);
  clapperPinStripe.position.set(-0.164, 0.072, 0.212);
  clapperPinStripe.rotation.z = -0.12;
  directorBeret.add(clapperPin, clapperPinStripe);

  // 65. Bumblebee Hood with Antennae — sunny-yellow hood, ear pockets, striped band, antennae
  const bumblebeeHood = hidden();
  bumblebeeHood.position.set(0, 0.02, -0.03);
  const beeHoodCrown = new THREE.Mesh(trackGeo(buildHoodDomeGeo(0.5, 0.95, 0.97)), mats.beeYellowMat);
  beeHoodCrown.position.set(0, 0.07, 0.03);
  beeHoodCrown.castShadow = true;
  const beeHoodBack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 22, 16)), mats.beeYellowMat);
  beeHoodBack.position.set(0, 0.12, -0.12);
  beeHoodBack.scale.set(1.02, 0.95, 0.66);
  const beeHoodStripe = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.45, 0.034, 10, 28)),
    mats.directorClapperMat
  );
  beeHoodStripe.rotation.x = Math.PI / 2;
  beeHoodStripe.position.set(0, 0.33, -0.14);
  beeHoodStripe.scale.set(1.0, 0.72, 1);
  bumblebeeHood.add(beeHoodCrown, beeHoodBack, beeHoodStripe);
  // Ear pockets leave the cat's original ears visible: shell cones hug the ear base only.
  const beeEarPocketL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.33, 14)), mats.beeYellowMat);
  beeEarPocketL.position.set(-0.31, 0.44, -0.02);
  beeEarPocketL.rotation.z = 0.3;
  const beeEarPocketR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.33, 14)), mats.beeYellowMat);
  beeEarPocketR.position.set(0.31, 0.44, -0.02);
  beeEarPocketR.rotation.z = -0.3;
  bumblebeeHood.add(beeEarPocketL, beeEarPocketR);
  // Antennae: black stalk + ball tip
  [-1, 1].forEach((side) => {
    const stalk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.011, 0.015, 0.1, 8)),
      mats.directorClapperMat
    );
    stalk.position.set(side * 0.17, 0.5, 0.1);
    stalk.rotation.z = -side * 0.32;
    const tip = new THREE.Mesh(ball(0.036), mats.directorClapperMat);
    tip.position.set(side * 0.205, 0.575, 0.1);
    bumblebeeHood.add(stalk, tip);
  });

  // 66. Retro Courier Cap — sky-blue cycling cap, short visor, cream piping, winged-post patch
  const courierCap = hidden();
  courierCap.position.set(0, 0.4, 0.02);
  courierCap.rotation.x = 0.05;
  const capCrown = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.235, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    mats.courierCapMat
  );
  capCrown.scale.set(1.08, 0.74, 1.04);
  capCrown.castShadow = true;
  const capRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.225, 0.02, 8, 28)), mats.cuffCreamMat);
  capRim.rotation.x = Math.PI / 2;
  capRim.scale.set(1.06, 1.04, 1);
  capRim.position.y = 0.012;
  const capVisor = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.2, 0.235, 0.022, 18, 1, false, -0.72, 1.44)),
    mats.courierCapMat
  );
  capVisor.position.set(0, 0.016, 0.12);
  capVisor.rotation.x = 0.22;
  capVisor.scale.set(1.0, 1.0, 1.28);
  const capPipe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.012, 0.2)), mats.cuffCreamMat);
  capPipe.position.set(0, 0.036, 0.22);
  capPipe.rotation.x = 0.22;
  const postPatch = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 12)),
    mats.brassGold
  );
  postPatch.rotation.x = Math.PI / 2;
  postPatch.position.set(0, 0.05, 0.232);
  courierCap.add(capCrown, capRim, capVisor, capPipe, postPatch);

  // ===========================================================================
  // TOPS (body group, sleeves exported separately)
  // ===========================================================================

  // 67. Cream Bistro Apron — bib, pocket, waist tie + bow, shoulder straps, cream sleeves
  const baristaApron = hidden();
  const apronBib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.5, 0.03)), mats.baristaCreamMat);
  apronBib.position.set(0, 0.62, 0.415);
  apronBib.rotation.x = -0.16;
  const apronSkirt = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.5, 0.56, 0.42, 26, 1, true, -0.95, 1.9)),
    mats.baristaCreamMat
  );
  apronSkirt.position.set(0, 0.3, 0.0);
  apronSkirt.scale.set(1.0, 1, 0.94);
  const apronPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.15, 0.03)), mats.baristaButterCuffMat);
  apronPocket.position.set(0, 0.4, 0.52);
  apronPocket.rotation.x = -0.1;
  const apronPocketFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.05, 0.012)), mats.brassGold);
  apronPocketFlap.position.set(0, 0.455, 0.533);
  apronPocketFlap.rotation.x = -0.1;
  const apronTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.48, 0.024, 8, 28)), mats.baristaCreamMat);
  apronTie.rotation.x = Math.PI / 2;
  apronTie.scale.set(1.0, 0.92, 1);
  apronTie.position.y = 0.67;
  const apronTieBowL = new THREE.Mesh(ball(0.05), mats.baristaCreamMat);
  apronTieBowL.position.set(-0.05, 0.66, -0.47);
  apronTieBowL.scale.set(1.6, 1, 0.7);
  const apronTieBowR = new THREE.Mesh(ball(0.05), mats.baristaCreamMat);
  apronTieBowR.position.set(0.05, 0.66, -0.47);
  apronTieBowR.scale.set(1.6, 1, 0.7);
  [-1, 1].forEach((side) => {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.022)), mats.baristaCreamMat);
    strap.position.set(side * 0.21, 0.86, 0.34);
    strap.rotation.x = -0.34;
    strap.rotation.z = side * 0.14;
    baristaApron.add(strap);
  });
  baristaApron.add(apronBib, apronSkirt, apronPocket, apronPocketFlap, apronTie, apronTieBowL, apronTieBowR);

  // 68. Greenhouse Olive Jacket — olive canvas, moss collar, seed pockets, brass buttons
  const botanistJacket = hidden();
  const gardenShell = new THREE.Mesh(createTailoredCoatShellGeo(0.032, 0.21, 0.22), mats.botanistOliveMat);
  gardenShell.scale.set(1.02, 1.0, 0.92);
  gardenShell.castShadow = true;
  const gardenCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.3, 0.045, 10, 24, Math.PI * 1.6)),
    mats.botanistMossMat
  );
  gardenCollar.rotation.x = Math.PI / 2;
  gardenCollar.rotation.z = Math.PI * 0.7;
  gardenCollar.scale.set(1.02, 0.93, 1);
  gardenCollar.position.y = 0.86;
  botanistJacket.add(gardenShell, gardenCollar);
  [-1, 1].forEach((side) => {
    const seedPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.03)), mats.botanistMossMat);
    seedPocket.position.set(side * 0.2, 0.46, 0.425);
    seedPocket.rotation.y = side * 0.42;
    seedPocket.rotation.x = -0.12;
    const flap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.128, 0.036, 0.014)), mats.cuffCreamMat);
    flap.position.set(side * 0.205, 0.505, 0.438);
    flap.rotation.y = side * 0.42;
    flap.rotation.x = -0.12;
    botanistJacket.add(seedPocket, flap);
  });
  [0.66, 0.53, 0.4].forEach((by, idx) => {
    const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 12)), mats.brassGold);
    btn.rotation.x = Math.PI / 2 - 0.1;
    btn.position.set(0, by, 0.446 + (idx === 1 ? 0.024 : idx === 2 ? 0.03 : 0));
    botanistJacket.add(btn);
  });

  // 69. Night Owl Knit Cardigan — midnight-navy cable knit, lavender placket, pockets, horn buttons
  const librarianCardigan = hidden();
  const owlShell = new THREE.Mesh(createTailoredCoatShellGeo(0.028, 0.22, 0.24), mats.librarianKnitMat);
  owlShell.scale.set(1.02, 1.0, 0.92);
  owlShell.castShadow = true;
  librarianCardigan.add(owlShell);
  const owlPlacketGeo = trackGeo(new THREE.BoxGeometry(0.058, 0.44, 0.028));
  [-1, 1].forEach((side) => {
    const placket = new THREE.Mesh(owlPlacketGeo, mats.librarianLavenderMat);
    placket.position.set(side * 0.085, 0.53, 0.438);
    placket.rotation.x = -0.17;
    placket.rotation.y = side * 0.16;
    librarianCardigan.add(placket);
    const pocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.026)), mats.librarianLavenderMat);
    pocket.position.set(side * 0.24, 0.34, 0.41);
    pocket.rotation.y = side * 0.45;
    pocket.rotation.x = 0.06;
    librarianCardigan.add(pocket);
  });
  const hornBtnGeo = trackGeo(new THREE.CylinderGeometry(0.021, 0.021, 0.014, 12));
  [0.64, 0.51, 0.38].forEach((by, idx) => {
    const btn = new THREE.Mesh(hornBtnGeo, mats.woodDark);
    btn.rotation.x = Math.PI / 2 - 0.12;
    btn.position.set(0.086, by, 0.44 + idx * 0.02);
    librarianCardigan.add(btn);
  });

  // 70. Peach Pastel Windbreaker — peach body, sky yoke, collar, zip, reflective stripe
  const courierWindbreaker = hidden();
  const windShell = new THREE.Mesh(createTailoredCoatShellGeo(0.03, 0.21, 0.22), mats.courierWindbreakerMat);
  windShell.scale.set(1.02, 1.0, 0.92);
  windShell.castShadow = true;
  const windYoke = new THREE.Mesh(createTailoredCoatShellGeo(0.036, 0.68, 0.28), mats.courierCapMat);
  windYoke.scale.set(1.02, 1.0, 0.92);
  const windCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.31, 0.04, 10, 24, Math.PI * 1.6)),
    mats.courierCapMat
  );
  windCollar.rotation.x = Math.PI / 2;
  windCollar.rotation.z = Math.PI * 0.7;
  windCollar.scale.set(1.02, 0.93, 1);
  windCollar.position.y = 0.86;
  const windZip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.5, 0.02)), mats.creamPorcelain);
  windZip.position.set(0, 0.52, 0.452);
  windZip.rotation.x = -0.14;
  const reflectiveStripe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.018, 8, 28)), mats.creamPorcelain);
  reflectiveStripe.rotation.x = Math.PI / 2;
  reflectiveStripe.scale.set(1.02, 0.92, 1);
  reflectiveStripe.position.y = 0.3;
  courierWindbreaker.add(windShell, windYoke, windCollar, windZip, reflectiveStripe);
  [0.72, 0.62].forEach((by) => {
    const snap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 8, 8)), mats.brassGold);
    snap.position.set(0, by, 0.44);
    courierWindbreaker.add(snap);
  });

  // 71. Storm Commuter Slicker — mist-blue rain coat, storm placket, snap pockets, neon hem
  const rainySlicker = hidden();
  const slickerShell = new THREE.Mesh(createTailoredCoatShellGeo(0.036, 0.18, 0.2), mats.rainySlickerMat);
  slickerShell.scale.set(1.02, 1.0, 0.92);
  slickerShell.castShadow = true;
  const slickerHoodCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.07, 12, 26, Math.PI * 1.5)),
    mats.rainyHoodMat
  );
  slickerHoodCollar.rotation.x = Math.PI / 2;
  slickerHoodCollar.rotation.z = Math.PI * 0.75;
  slickerHoodCollar.position.y = 0.83;
  slickerHoodCollar.scale.set(1.04, 0.96, 1);
  const slickerPlacket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.56, 0.026)), mats.rainyHoodMat);
  slickerPlacket.position.set(0.04, 0.48, 0.448);
  slickerPlacket.rotation.x = -0.14;
  const slickerHem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.51, 0.02, 8, 28)), mats.beeYellowMat);
  slickerHem.rotation.x = Math.PI / 2;
  slickerHem.scale.set(1.02, 0.92, 1);
  slickerHem.position.y = 0.2;
  rainySlicker.add(slickerShell, slickerHoodCollar, slickerPlacket, slickerHem);
  [-1, 1].forEach((side) => {
    const snapPocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.13, 0.03)), mats.rainyHoodMat);
    snapPocket.position.set(side * 0.23, 0.36, 0.41);
    snapPocket.rotation.y = side * 0.45;
    snapPocket.rotation.x = 0.05;
    const snap = new THREE.Mesh(ball(0.02), mats.beeYellowMat);
    snap.position.set(side * 0.25, 0.41, 0.42);
    rainySlicker.add(snapPocket, snap);
  });

  // 72. Director Utility Vest — charcoal four-pocket vest, brass snaps, cream shirt sleeves
  const directorVest = hidden();
  const vestShell = new THREE.Mesh(createTailoredCoatShellGeo(0.036, 0.22, 0.26), mats.directorVestMat);
  vestShell.scale.set(1.02, 1.0, 0.92);
  vestShell.castShadow = true;
  const vestCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.3, 0.038, 10, 22, Math.PI * 1.5)),
    mats.directorVestMat
  );
  vestCollar.rotation.x = Math.PI / 2;
  vestCollar.rotation.z = Math.PI * 0.75;
  vestCollar.position.y = 0.87;
  vestCollar.scale.set(1.02, 0.94, 1);
  directorVest.add(vestShell, vestCollar);
  [0.62, 0.46, 0.31].forEach((by, idx) => {
    const btn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 12)), mats.brassGold);
    btn.rotation.x = Math.PI / 2 - 0.08;
    btn.position.set(0, by, 0.458 + idx * 0.012);
    directorVest.add(btn);
  });
  [-1, 1].forEach((side) => {
    [0.64, 0.42].forEach((py, idx) => {
      const bellows = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(idx === 0 ? 0.1 : 0.13, idx === 0 ? 0.1 : 0.14, 0.032)),
        mats.directorVestMat
      );
      bellows.position.set(side * (idx === 0 ? 0.24 : 0.2), py, idx === 0 ? 0.405 : 0.42);
      bellows.rotation.y = side * (idx === 0 ? 0.48 : 0.38);
      bellows.rotation.x = -0.12;
      const flap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(idx === 0 ? 0.108 : 0.138, 0.036, 0.014)),
        mats.directorClapperMat
      );
      flap.position.set(
        side * (idx === 0 ? 0.248 : 0.206),
        py + (idx === 0 ? 0.042 : 0.058),
        idx === 0 ? 0.416 : 0.432
      );
      flap.rotation.y = bellows.rotation.y;
      flap.rotation.x = -0.12;
      const snap = new THREE.Mesh(ball(0.013), mats.brassGold);
      snap.position.set(
        side * (idx === 0 ? 0.252 : 0.212),
        py + 0.045,
        idx === 0 ? 0.43 : 0.448
      );
      directorVest.add(bellows, flap, snap);
    });
  });

  // 73. Bumblebee Striped Sweater — yellow/charcoal knit stripes, ribbed hem, dark ribbed neck
  const bumblebeeSweater = hidden();
  const beeSweaterShell = new THREE.Mesh(createTailoredCoatShellGeo(0.032, 0.22, 0.24), mats.beeStripeKnitMat);
  beeSweaterShell.scale.set(1.02, 1.0, 0.92);
  beeSweaterShell.castShadow = true;
  const beeHemRib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.036, 10, 28)), mats.directorClapperMat);
  beeHemRib.rotation.x = Math.PI / 2;
  beeHemRib.scale.set(1.02, 0.92, 1);
  beeHemRib.position.y = 0.23;
  const beeNeckRib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.3, 0.04, 10, 26)), mats.directorClapperMat);
  beeNeckRib.rotation.x = Math.PI / 2;
  beeNeckRib.scale.set(1.02, 0.94, 1);
  beeNeckRib.position.y = 0.87;
  bumblebeeSweater.add(beeSweaterShell, beeHemRib, beeNeckRib);

  const sleeves = {
    baristaApronSleeveL: buildArmSleeve(-1, mats.baristaCreamMat, mats.baristaButterCuffMat),
    baristaApronSleeveR: buildArmSleeve(1, mats.baristaCreamMat, mats.baristaButterCuffMat),
    botanistJacketSleeveL: buildArmSleeve(-1, mats.botanistOliveMat, mats.botanistMossMat),
    botanistJacketSleeveR: buildArmSleeve(1, mats.botanistOliveMat, mats.botanistMossMat),
    librarianCardiganSleeveL: buildArmSleeve(-1, mats.librarianKnitMat, mats.librarianLavenderMat),
    librarianCardiganSleeveR: buildArmSleeve(1, mats.librarianKnitMat, mats.librarianLavenderMat),
    courierWindbreakerSleeveL: buildArmSleeve(-1, mats.courierWindbreakerMat, mats.courierCapMat),
    courierWindbreakerSleeveR: buildArmSleeve(1, mats.courierWindbreakerMat, mats.courierCapMat),
    rainySlickerSleeveL: buildArmSleeve(-1, mats.rainySlickerMat, mats.rainyHoodMat),
    rainySlickerSleeveR: buildArmSleeve(1, mats.rainySlickerMat, mats.rainyHoodMat),
    directorVestSleeveL: buildArmSleeve(-1, mats.cuffCreamMat, mats.directorClapperMat),
    directorVestSleeveR: buildArmSleeve(1, mats.cuffCreamMat, mats.directorClapperMat),
    bumblebeeSweaterSleeveL: buildArmSleeve(-1, mats.beeStripeKnitMat, mats.directorClapperMat),
    bumblebeeSweaterSleeveR: buildArmSleeve(1, mats.beeStripeKnitMat, mats.directorClapperMat),
  };

  // ===========================================================================
  // NECK PIECES
  // ===========================================================================

  // 74. Balloon Whisk & Cup — diagonal baking strap with steel whisk + latte cup on the chest
  const baristaWhisk = hidden();
  const bakingStrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.44, 0.026, 8, 28)), mats.baristaCreamMat);
  bakingStrap.rotation.set(Math.PI / 2, 0.6, 0.5);
  bakingStrap.position.set(0, 0.62, 0.02);
  const whiskHandle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.022, 0.028, 0.2, 10)),
    mats.woodWarm
  );
  whiskHandle.position.set(0.26, 0.62, 0.36);
  whiskHandle.rotation.z = -0.32;
  whiskHandle.rotation.x = -0.24;
  const whiskCollar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10)), mats.brassGold);
  whiskCollar.position.set(0.29, 0.71, 0.4);
  whiskCollar.rotation.z = -0.32;
  baristaWhisk.add(bakingStrap, whiskHandle, whiskCollar);
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.062, 0.009, 6, 18)), mats.pearlWhiteMat);
    loop.position.set(0.33 + side * 0.022, 0.79, 0.45);
    loop.rotation.set(0.2, side * 0.5, -0.32);
    baristaWhisk.add(loop);
  });
  const latteCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.06, 0.13, 14)), mats.creamPorcelain);
  latteCup.position.set(-0.24, 0.56, 0.36);
  const latteFoam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.075, 0.02, 14)), mats.baristaBeretMat);
  latteFoam.position.set(-0.24, 0.628, 0.36);
  const latteHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.04, 0.012, 6, 14, Math.PI)),
    mats.creamPorcelain
  );
  latteHandle.position.set(-0.315, 0.57, 0.36);
  latteHandle.rotation.z = Math.PI / 2;
  baristaWhisk.add(latteCup, latteFoam, latteHandle);

  // 75. Bookmark Tassel Scarf — plum-lavender ribbon collar, twin tails, golden tassels, owl clasp
  const librarianScarf = hidden();
  librarianScarf.position.set(0, 0.84, 0.03);
  const bookCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.335, 0.062, 12, 26)), mats.librarianLavenderMat);
  bookCollar.rotation.x = Math.PI / 2;
  bookCollar.scale.set(1.06, 0.96, 1);
  bookCollar.castShadow = true;
  const bookmarkTailA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.42, 0.05)), mats.librarianLavenderMat);
  bookmarkTailA.position.set(0.13, -0.2, 0.33);
  bookmarkTailA.rotation.set(-0.22, 0.12, -0.1);
  const bookmarkTailB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.32, 0.046)), mats.librarianBookMat);
  bookmarkTailB.position.set(0.03, -0.16, 0.34);
  bookmarkTailB.rotation.set(-0.24, -0.06, 0.14);
  const tasselGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.018, 0.11, 8));
  const tasselA = new THREE.Mesh(tasselGeo, mats.starGoldMat);
  tasselA.position.set(0.155, -0.42, 0.38);
  tasselA.rotation.set(-0.22, 0.12, -0.1);
  const tasselB = new THREE.Mesh(tasselGeo, mats.starGoldMat);
  tasselB.position.set(0.03, -0.34, 0.39);
  tasselB.rotation.set(-0.24, -0.06, 0.14);
  const owlClasp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 12, 10)), mats.brassGold);
  owlClasp.position.set(0.08, -0.02, 0.39);
  owlClasp.scale.set(1.15, 1.0, 0.55);
  const owlEyeL = new THREE.Mesh(ball(0.02), mats.eyeHighlight);
  owlEyeL.position.set(0.06, -0.015, 0.42);
  owlEyeL.scale.set(0.4, 0.4, 0.4);
  const owlEyeR = new THREE.Mesh(ball(0.02), mats.eyeHighlight);
  owlEyeR.position.set(0.1, -0.015, 0.42);
  owlEyeR.scale.set(0.4, 0.4, 0.4);
  librarianScarf.add(
    bookCollar,
    bookmarkTailA,
    bookmarkTailB,
    tasselA,
    tasselB,
    owlClasp,
    owlEyeL,
    owlEyeR
  );

  // 76. Clapperboard & Megaphone — striped clapper on chest strap + brass megaphone charm
  const directorClapper = hidden();
  const clapStrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.44, 0.026, 8, 28)), mats.directorClapperMat);
  clapStrap.rotation.set(Math.PI / 2, 0.55, -0.46);
  clapStrap.position.set(0, 0.62, 0.02);
  const clapperBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.17, 0.035)), mats.directorClapperMat);
  clapperBody.position.set(-0.2, 0.52, 0.44);
  clapperBody.rotation.set(-0.16, 0.18, 0.06);
  const clapperStripeA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.262, 0.022, 0.038)), mats.cuffCreamMat);
  clapperStripeA.position.set(-0.2, 0.462, 0.455);
  clapperStripeA.rotation.set(-0.16, 0.18, 0.06);
  const clapperTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.265, 0.05, 0.035)), mats.cuffCreamMat);
  clapperTop.position.set(-0.2, 0.625, 0.44);
  clapperTop.rotation.set(-0.16, 0.18, 0.06);
  const clapperTopBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.265, 0.02, 0.04)), mats.cuffCreamMat);
  clapperTopBar.position.set(-0.2, 0.625, 0.452);
  clapperTopBar.rotation.set(-0.16, 0.18, 0.06);
  const megaHorn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.2, 16, 1, true)), mats.brassGold);
  megaHorn.position.set(0.25, 0.56, 0.4);
  megaHorn.rotation.set(0.3, 0, 0.9);
  megaHorn.scale.set(1, 0.8, 0.8);
  const megaHandle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.026, 0.1, 8)), mats.directorClapperMat);
  megaHandle.position.set(0.2, 0.5, 0.4);
  megaHandle.rotation.z = 0.2;
  const megaMouth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.03, 10)), mats.directorClapperMat);
  megaMouth.position.set(0.17, 0.56, 0.4);
  megaMouth.rotation.z = 0.9;
  directorClapper.add(
    clapStrap,
    clapperBody,
    clapperStripeA,
    clapperTop,
    clapperTopBar,
    megaHorn,
    megaHandle,
    megaMouth
  );

  // 77. Fluffy Bumblebee Collar — cotton-white cloud puffs + embroidered bee brooch
  const beeCollar = hidden();
  beeCollar.position.set(0, 0.84, 0.03);
  const cloudBase = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.33, 0.085, 12, 22)), mats.beeFluffMat);
  cloudBase.rotation.x = Math.PI / 2;
  cloudBase.scale.set(1.06, 0.96, 1);
  cloudBase.castShadow = true;
  beeCollar.add(cloudBase);
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    const puff = new THREE.Mesh(puffGeo, mats.beeFluffMat);
    puff.position.set(Math.cos(ang) * 0.335, Math.sin(ang * 0.5) * 0.02, Math.sin(ang) * 0.335);
    puff.scale.set(1.0, 0.82, 1.0);
    beeCollar.add(puff);
  }
  const beeBrooch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), mats.beeYellowMat);
  beeBrooch.position.set(0.1, 0.0, 0.4);
  beeBrooch.scale.set(1.1, 1.3, 0.6);
  const beeBroochStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.016, 0.02)), mats.directorClapperMat);
  beeBroochStripe.position.set(0.1, 0.0, 0.425);
  beeCollar.add(beeBrooch, beeBroochStripe);

  // ===========================================================================
  // BACK PIECES
  // ===========================================================================

  // 78. Stacks of Books Quiver — three leather-bound books with gilded spines + ribbon bookmark
  const librarianBookstack = hidden();
  librarianBookstack.position.set(0, 0.58, -0.54);
  // Sits behind the back anchor, clear of the torso back (~z -0.43), head and tail sweep.
  const bookSpecs: Array<{
    w: number;
    h: number;
    d: number;
    x: number;
    y: number;
    rot: number;
    mat: THREE.Material;
  }> = [
    { w: 0.4, h: 0.13, d: 0.3, x: -0.02, y: 0.0, rot: 0.08, mat: mats.librarianBookMat },
    { w: 0.36, h: 0.12, d: 0.27, x: 0.03, y: 0.135, rot: -0.14, mat: mats.librarianLavenderMat },
    { w: 0.32, h: 0.1, d: 0.24, x: -0.01, y: 0.255, rot: 0.12, mat: mats.courierCanvasMat },
  ];
  bookSpecs.forEach((b) => {
    const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(b.w, b.h, b.d)), b.mat);
    book.position.set(b.x, b.y, 0);
    book.rotation.z = b.rot;
    book.castShadow = true;
    const pageBlock = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(b.w - 0.04, b.h * 0.62, b.d + 0.004)),
      mats.cuffCreamMat
    );
    pageBlock.position.set(b.x + (b.rot > 0 ? 0.012 : -0.012), b.y, 0.001);
    pageBlock.rotation.z = b.rot;
    const spine = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(b.h * 0.42, b.h * 0.42, b.w * 0.94, 8)),
      mats.starGoldMat
    );
    spine.rotation.z = Math.PI / 2 + b.rot;
    spine.position.set(b.x + Math.sin(b.rot) * b.h * 0.55, b.y + 0.055, -b.d / 2 - 0.002);
    librarianBookstack.add(book, pageBlock, spine);
  });
  const bookmarkRibbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.24, 0.012)), mats.crimsonCrestMat);
  bookmarkRibbon.position.set(0.12, 0.2, 0.16);
  bookmarkRibbon.rotation.z = 0.2;
  librarianBookstack.add(bookmarkRibbon);

  // 79. Crossbody Parcel Satchel — tan mail satchel with stone flap, twin buckles, airmail stripe
  const courierSatchel = hidden();
  courierSatchel.position.set(0, 0.5, -0.49);
  const satchelBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.36, 0.18)), mats.courierCanvasMat);
  satchelBody.castShadow = true;
  const satchelFlap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 0.19, 0.06)),
    mats.botanistStrawMat
  );
  satchelFlap.position.set(0, 0.085, -0.095);
  satchelFlap.rotation.x = 0.12;
  const satchelStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.035, 0.014)), mats.crimsonCrestMat);
  satchelStripe.position.set(0, 0.1, -0.13);
  satchelStripe.rotation.x = 0.12;
  const buckleL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.075, 0.03)), mats.brassGold);
  buckleL.position.set(-0.12, 0.02, -0.125);
  buckleL.rotation.x = 0.12;
  const buckleR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.075, 0.03)), mats.brassGold);
  buckleR.position.set(0.12, 0.02, -0.125);
  buckleR.rotation.x = 0.12;
  const satchelStrapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.36, 0.03)), mats.botanistStrawMat);
  satchelStrapL.position.set(-0.3, 0.22, 0.02);
  satchelStrapL.rotation.z = 0.22;
  const satchelStrapR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.36, 0.03)), mats.botanistStrawMat);
  satchelStrapR.position.set(0.3, 0.22, 0.02);
  satchelStrapR.rotation.z = -0.22;
  courierSatchel.add(
    satchelBody,
    satchelFlap,
    satchelStripe,
    buckleL,
    buckleR,
    satchelStrapL,
    satchelStrapR
  );

  // 80. Pocket Umbrella Charm — folded lemon-yellow umbrella tucked diagonally on the back
  // Strap removed: on the torso the torus loop sat inside the body; the clasp tie holds it visually.
  const rainyUmbrella = hidden();
  rainyUmbrella.position.set(-0.26, 0.5, -0.5);
  rainyUmbrella.rotation.set(0.22, 0, -0.5);
  rainyUmbrella.scale.set(0.86, 0.86, 0.86); // folded umbrella stays within the back silhouette
  const umbrellaCanopy = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.06, 0.085, 0.5, 10)),
    mats.beeYellowMat
  );
  umbrellaCanopy.position.y = -0.14;
  const umbrellaTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.062, 0.013, 6, 16)), mats.directorClapperMat);
  umbrellaTie.rotation.x = Math.PI / 2;
  umbrellaTie.position.y = -0.14;
  const umbrellaShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 8)), mats.goggleBrassMat);
  umbrellaShaft.position.y = 0.16;
  const umbrellaHandle = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.055, 0.02, 8, 16, Math.PI)),
    mats.woodWarm
  );
  umbrellaHandle.position.set(0.05, 0.24, 0);
  umbrellaHandle.rotation.z = -0.4;
  rainyUmbrella.add(umbrellaCanopy, umbrellaTie, umbrellaShaft, umbrellaHandle);

  // 81. Translucent Bee Wings — upper + lower translucent wings with amber veins
  const beeWings = hidden();
  // Wing roots sit behind the torso back (torso back ~z -0.43 at y 0.5..0.8),
  // panels fan outward and slightly back, well clear of the skull and tail.
  beeWings.position.set(0, 0.68, -0.46);
  beeWings.scale.set(0.9, 0.9, 0.9);
  const beeUpperShape = new THREE.Shape();
  beeUpperShape.moveTo(0, 0);
  beeUpperShape.bezierCurveTo(0.1, 0.24, 0.36, 0.36, 0.44, 0.18);
  beeUpperShape.bezierCurveTo(0.4, 0.0, 0.26, -0.06, 0.3, -0.2);
  beeUpperShape.bezierCurveTo(0.2, -0.24, 0.06, -0.18, 0, -0.06);
  const beeUpperWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(beeUpperShape, {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 1,
    })
  );
  const beeLowerShape = new THREE.Shape();
  beeLowerShape.moveTo(0, 0);
  beeLowerShape.bezierCurveTo(0.08, 0.12, 0.26, 0.14, 0.3, 0.02);
  beeLowerShape.bezierCurveTo(0.28, -0.1, 0.16, -0.14, 0.12, -0.18);
  beeLowerShape.bezierCurveTo(0.06, -0.14, 0.02, -0.08, 0, -0.02);
  const beeLowerWingGeo = trackGeo(
    new THREE.ExtrudeGeometry(beeLowerShape, {
      depth: 0.007,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
    })
  );
  const beeWingVeinGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.3, 6));
  [-1, 1].forEach((side) => {
    const upper = new THREE.Group();
    upper.position.set(side * 0.05, 0.02, 0);
    upper.rotation.y = side === 1 ? -0.5 : Math.PI + 0.5;
    upper.rotation.z = 0.16;
    const upperPanel = new THREE.Mesh(beeUpperWingGeo, mats.beeWingMat);
    const upperVein = new THREE.Mesh(beeWingVeinGeo, mats.brassGold);
    upperVein.position.set(0.16, 0.1, 0.01);
    upperVein.rotation.z = -1.02;
    upper.add(upperPanel, upperVein);

    const lower = new THREE.Group();
    lower.position.set(side * 0.07, -0.02, -0.02);
    lower.rotation.y = side === 1 ? -0.62 : Math.PI + 0.62;
    lower.rotation.z = -0.22;
    const lowerPanel = new THREE.Mesh(beeLowerWingGeo, mats.beeWingMat);
    lower.add(lowerPanel);

    beeWings.add(upper, lower);
  });

  // ===========================================================================
  // PAW CUFFS
  // ===========================================================================
  // These mirror the tailored/pastel cuff convention: pairs live on bodyPivot at arm-local
  // coordinates so the isolated thumbnail preview shows each cuff pair standalone.
  const buildPawCuff = (
    cuffMat: THREE.Material,
    trimMat: THREE.Material,
    accentMat: THREE.Material,
    variant: 'fold' | 'glove' | 'strap' | 'rubber' | 'director'
  ): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(0, -0.14, 0.05);
    g.rotation.set(-0.2, 0, 0.0);
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.118, 0.132, 0.11, 20)), cuffMat);
    band.position.y = -0.1;
    band.castShadow = true;
    g.add(band);
    const pipe = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.124, 0.015, 8, 22)), trimMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.y = -0.048;
    g.add(pipe);
    if (variant === 'fold') {
      const folded = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.128, 0.018, 8, 22)), cuffMat);
      folded.rotation.x = Math.PI / 2;
      folded.position.y = -0.15;
      g.add(folded);
      const btn = new THREE.Mesh(ball(0.02), accentMat);
      btn.position.set(0.128, -0.1, 0.02);
      g.add(btn);
    } else if (variant === 'glove') {
      const gauntlet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.125, 0.12, 20)), cuffMat);
      gauntlet.position.y = -0.19;
      gauntlet.castShadow = true;
      g.add(gauntlet);
      const tag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.028, 0.012)), accentMat);
      tag.position.set(0.11, -0.13, 0.06);
      tag.rotation.y = 0.5;
      g.add(tag);
      const thumb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), cuffMat);
      thumb.position.set(0.115, -0.14, 0.04);
      thumb.scale.set(0.8, 0.9, 0.8);
      g.add(thumb);
    } else if (variant === 'strap') {
      const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.04, 0.014)), accentMat);
      buckle.position.set(0.128, -0.1, 0.02);
      g.add(buckle);
      const loop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.121, 0.011, 6, 18)), trimMat);
      loop.rotation.x = Math.PI / 2;
      loop.position.y = -0.11;
      g.add(loop);
    } else if (variant === 'rubber') {
      const gloss = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.146, 0.06, 20)), cuffMat);
      gloss.position.y = -0.18;
      gloss.castShadow = true;
      g.add(gloss);
      const tab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.03, 0.014)), accentMat);
      tab.position.set(0.128, -0.11, 0.02);
      g.add(tab);
    } else {
      const stripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.134, 0.03, 20)), trimMat);
      stripe.position.y = -0.125;
      g.add(stripe);
      const stud = new THREE.Mesh(ball(0.02), accentMat);
      stud.position.set(0, -0.07, 0.13);
      g.add(stud);
    }
    return g;
  };

  // Paw cuffs live on leftArm / rightArm (arm-local coords, same convention as the
  // original 'paw-cuffs' and 'pastel-cuffs'). Pair.group is only a transparent holder
  // kept in the parts tree for the isolated thumbnail renderer, which reparents it.
  const makePawCuffs = (
    cuffMat: THREE.Material,
    trimMat: THREE.Material,
    accentMat: THREE.Material,
    variant: 'fold' | 'glove' | 'strap' | 'rubber' | 'director'
  ): NewOutfitSetPawCuffs => {
    const group = hidden();
    const left = buildPawCuff(cuffMat, trimMat, accentMat, variant);
    const right = buildPawCuff(cuffMat, trimMat, accentMat, variant);
    left.visible = true;
    right.visible = true;
    left.position.set(-0.04, -0.14, 0.05);
    left.rotation.set(-0.2, 0, 0.25);
    right.position.set(0.04, -0.14, 0.05);
    right.rotation.set(-0.2, 0, -0.25);
    return { group, left, right };
  };

  const pawCuffs = {
    baristaCuffs: makePawCuffs(mats.baristaButterCuffMat, mats.baristaCreamMat, mats.woodWarm, 'fold'),
    botanistGloves: makePawCuffs(mats.botanistGloveMat, mats.botanistMossMat, mats.brassGold, 'glove'),
    courierCuffs: makePawCuffs(mats.crimsonCrestMat, mats.courierCapMat, mats.brassGold, 'strap'),
    rainyCuffs: makePawCuffs(mats.rainyRubberMat, mats.directorClapperMat, mats.beeYellowMat, 'rubber'),
    directorCuffs: makePawCuffs(mats.cuffCreamMat, mats.directorClapperMat, mats.brassGold, 'director'),
    cinderGauntlets: (() => {
      const group = hidden();
      const buildGauntlet = (side: -1 | 1): THREE.Group => {
        const g = new THREE.Group();
        g.position.set(side * 0.04, -0.14, 0.05);
        g.rotation.set(-0.2, 0, -side * 0.25);
        const steelBand = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.124, 0.142, 0.125, 18)),
          mats.cinderArmorMat
        );
        steelBand.position.y = -0.1;
        steelBand.castShadow = true;
        const flareLip = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.148, 0.132, 0.036, 18)),
          mats.cinderSteelMat
        );
        flareLip.position.y = -0.042;
        const emberRim = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.13, 0.012, 8, 20)),
          mats.cinderEmberMat
        );
        emberRim.rotation.x = Math.PI / 2;
        emberRim.position.y = -0.155;
        const knucklePlate = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.12, 0.046, 0.03)),
          mats.cinderSteelMat
        );
        knucklePlate.position.set(0, -0.11, 0.122);
        const knuckleGem = new THREE.Mesh(
          trackGeo(new THREE.OctahedronGeometry(0.018, 0)),
          mats.cinderEmberMat
        );
        knuckleGem.position.set(0, -0.11, 0.14);
        knuckleGem.scale.set(0.9, 1.1, 0.5);
        g.add(steelBand, flareLip, emberRim, knucklePlate, knuckleGem);
        return g;
      };
      const left = buildGauntlet(-1);
      const right = buildGauntlet(1);
      left.visible = true;
      right.visible = true;
      return { group, left, right };
    })(),
    lilyBracelet: (() => {
      const group = hidden();
      const buildFloralWrist = (side: -1 | 1): THREE.Group => {
        const g = new THREE.Group();
        g.position.set(side * 0.04, -0.14, 0.05);
        g.rotation.set(-0.2, 0, -side * 0.25);
        const vine = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.124, 0.014, 8, 22)),
          mats.lilyPadMat
        );
        vine.rotation.x = Math.PI / 2;
        vine.position.y = -0.1;
        g.add(vine);
        const vine2 = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.122, 0.009, 6, 20)),
          mats.lilyMintShawlMat
        );
        vine2.rotation.x = Math.PI / 2 + 0.14;
        vine2.position.y = -0.125;
        g.add(vine2);
        // Mini sculpted lotus floret on outer wrist
        const floret = new THREE.Group();
        floret.position.set(0, -0.1, 0.128);
        const miniPetalGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 6));
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const p = new THREE.Mesh(miniPetalGeo, i % 2 === 0 ? mats.lilyPetalPinkMat : mats.lilyPetalCreamMat);
          p.position.set(Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0);
          p.scale.set(0.9, 1.35, 0.45);
          p.rotation.z = a - Math.PI / 2;
          floret.add(p);
        }
        const bead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.013, 8, 8)), mats.lilyPearlMat);
        bead.position.z = 0.012;
        floret.add(bead);
        g.add(floret);
        // Side dewdrop pearls
        for (const s of [-1, 1]) {
          const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 6)), mats.lilyPadMat);
          leaf.position.set(s * 0.095, -0.105, 0.08);
          leaf.scale.set(1.2, 0.35, 0.8);
          leaf.rotation.y = s * 0.65;
          g.add(leaf);
        }
        return g;
      };
      const left = buildFloralWrist(-1);
      const right = buildFloralWrist(1);
      left.visible = true;
      right.visible = true;
      return { group, left, right };
    })(),
  };

  // ===========================================================================
  // LEGENDARY SET 1: CINDER KNIGHT (head, top+sleeves, back+sparks, gauntlets)
  // ===========================================================================

  // Cinder Knight Helm — ear cutouts keep cat ears & pink bow fully visible; ember crest between ears
  const cinderHelmet = hidden();
  cinderHelmet.position.set(0, 0.01, -0.02);
  const helmShell = new THREE.Mesh(buildHoodDomeGeo(0.515, 0.96, 1.0, 1.02), mats.cinderArmorMat);
  helmShell.position.set(0, 0.075, 0.02);
  helmShell.castShadow = true;
  const helmBackPlate = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 22, 16)), mats.cinderSteelMat);
  helmBackPlate.position.set(0, 0.11, -0.14);
  helmBackPlate.scale.set(1.04, 0.94, 0.64);
  helmBackPlate.castShadow = true;
  // High brow visor framing forehead well above eyes
  const helmBrow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.46, 0.042, 10, 26, Math.PI * 0.92)),
    mats.cinderSteelMat
  );
  helmBrow.position.set(0, 0.23, 0.04);
  helmBrow.rotation.set(Math.PI * 0.48, 0, Math.PI * 0.04);
  helmBrow.scale.set(1.08, 0.96, 1.0);
  const browTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.465, 0.014, 6, 24, Math.PI * 0.72)),
    mats.cinderEmberMat
  );
  browTrim.position.set(0, 0.225, 0.055);
  browTrim.rotation.set(Math.PI * 0.48, 0, Math.PI * 0.14);
  browTrim.scale.set(1.08, 0.96, 1.0);
  cinderHelmet.add(helmShell, helmBackPlate, helmBrow, browTrim);
  // Subtle collar cheek guards leaving eyes completely open
  for (const side of [-1, 1]) {
    const cheekGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.2, 0.14)), mats.cinderSteelMat);
    cheekGuard.position.set(side * 0.46, -0.02, 0.2);
    cheekGuard.rotation.y = side * 0.35;
    cinderHelmet.add(cheekGuard);
    // Low ear-slit collar bezel hugging the ear base without covering the ear or bow
    const earRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.165, 0.02, 8, 16)),
      mats.cinderSteelMat
    );
    earRim.position.set(side * 0.31, 0.34, -0.02);
    earRim.rotation.x = Math.PI / 2;
    earRim.rotation.y = -side * 0.24;
    cinderHelmet.add(earRim);
  }
  // Central smoldering ember crest between ears (3 tapered flame plumes)
  const crestBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.065, 0.075, 0.42)),
    mats.cinderSteelMat
  );
  crestBase.position.set(0, 0.44, -0.04);
  crestBase.rotation.x = -0.1;
  cinderHelmet.add(crestBase);
  const cinderCrestPlumes: THREE.Mesh[] = [];
  const plumeSpecs = [
    { z: 0.12, y: 0.55, h: 0.18, r: 0.048, rx: -0.22 },
    { z: -0.02, y: 0.59, h: 0.23, r: 0.056, rx: -0.34 },
    { z: -0.17, y: 0.54, h: 0.18, r: 0.046, rx: -0.52 },
  ];
  for (const ps of plumeSpecs) {
    const plume = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(ps.r, ps.h, 8)),
      mats.cinderEmberMat
    );
    plume.position.set(0, ps.y, ps.z);
    plume.rotation.x = ps.rx;
    plume.scale.set(0.65, 1.0, 1.35);
    cinderHelmet.add(plume);
    cinderCrestPlumes.push(plume);
  }

  // Magma Plate Armor — dark forged cuirass with glowing magma cracks + pauldrons + sleeves
  const cinderArmor = hidden();
  const armorShell = new THREE.Mesh(createTailoredCoatShellGeo(0.038, 0.21, 0.19), mats.cinderArmorMat);
  armorShell.scale.set(1.02, 1.0, 0.92);
  armorShell.castShadow = true;
  const gorget = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.305, 0.045, 10, 26)),
    mats.cinderSteelMat
  );
  gorget.rotation.x = Math.PI / 2;
  gorget.scale.set(1.03, 0.94, 1);
  gorget.position.y = 0.86;
  const armorBelt = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.47, 0.032, 8, 28)),
    mats.cinderSteelMat
  );
  armorBelt.rotation.x = Math.PI / 2;
  armorBelt.scale.set(1.03, 0.93, 1);
  armorBelt.position.y = 0.36;
  const beltBuckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.036)), mats.brassGold);
  beltBuckle.position.set(0, 0.36, 0.455);
  const beltEmber = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.032, 0)), mats.cinderEmberMat);
  beltEmber.position.set(0, 0.36, 0.478);
  beltEmber.scale.set(0.9, 1.1, 0.55);
  const chestCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), mats.cinderEmberMat);
  chestCore.position.set(0, 0.64, 0.425);
  chestCore.rotation.x = -0.14;
  chestCore.scale.set(0.9, 1.25, 0.4);
  const chestPlateFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.19, 0.028)), mats.cinderSteelMat);
  chestPlateFrame.position.set(0, 0.64, 0.406);
  chestPlateFrame.rotation.x = -0.14;
  cinderArmor.add(armorShell, gorget, armorBelt, beltBuckle, beltEmber, chestPlateFrame, chestCore);
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      mats.cinderSteelMat
    );
    pauldron.position.set(side * 0.41, 0.82, 0.02);
    pauldron.rotation.z = -side * 0.58;
    pauldron.scale.set(1.05, 0.78, 1.12);
    pauldron.castShadow = true;
    const pauldronRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.132, 0.015, 6, 18)),
      mats.cinderEmberMat
    );
    pauldronRim.position.set(side * 0.43, 0.78, 0.02);
    pauldronRim.rotation.set(Math.PI / 2, side * 0.58, 0);
    cinderArmor.add(pauldron, pauldronRim);
  }

  // Molten Ember Cloak — animated lava cape behind torso back + rising spark embers
  const cinderCloak = hidden();
  cinderCloak.position.set(0, 0.78, -0.46);
  const cloakBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.068, 0.055)), mats.cinderSteelMat);
  cloakBar.position.set(0, 0.02, 0);
  cinderCloak.add(cloakBar);
  for (const side of [-1, 1]) {
    const clasp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.032, 12)), mats.brassGold);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(side * 0.27, 0.02, -0.028);
    const gem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), mats.cinderEmberMat);
    gem.position.set(side * 0.27, 0.02, -0.045);
    cinderCloak.add(clasp, gem);
  }
  const cinderCloakPivot = new THREE.Group();
  cinderCloak.add(cinderCloakPivot);

  const mainCloakGeo = trackGeo(new THREE.PlaneGeometry(0.7, 0.74, 4, 6));
  const mcPos = mainCloakGeo.getAttribute('position');
  for (let i = 0; i < mcPos.count; i++) {
    const x = mcPos.getX(i);
    const y = mcPos.getY(i);
    const tDown = (0.37 - y) / 0.74;
    const widen = 1 + tDown * 0.24;
    const curveZ = -0.04 - tDown * tDown * 0.16 - Math.abs(x) * 0.05;
    mcPos.setXYZ(i, x * widen, y - 0.37, curveZ);
  }
  mainCloakGeo.computeVertexNormals();
  const mainCloakMesh = new THREE.Mesh(mainCloakGeo, mats.cinderLavaCloakMat);
  mainCloakMesh.castShadow = true;
  cinderCloakPivot.add(mainCloakMesh);

  const sideWingGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.62, 2, 4));
  const swPos = sideWingGeo.getAttribute('position');
  for (let i = 0; i < swPos.count; i++) {
    const y = swPos.getY(i);
    const tDown = (0.31 - y) / 0.62;
    swPos.setXYZ(i, swPos.getX(i) * (1 + tDown * 0.18), y - 0.31, -tDown * 0.1);
  }
  sideWingGeo.computeVertexNormals();
  const cinderCloakSideL = new THREE.Group();
  cinderCloakSideL.position.set(-0.34, -0.02, -0.04);
  cinderCloakSideL.rotation.y = 0.28;
  cinderCloakSideL.rotation.z = -0.08;
  cinderCloakSideL.add(new THREE.Mesh(sideWingGeo, mats.cinderLavaCloakMat));
  const cinderCloakSideR = new THREE.Group();
  cinderCloakSideR.position.set(0.34, -0.02, -0.04);
  cinderCloakSideR.rotation.y = -0.28;
  cinderCloakSideR.rotation.z = 0.08;
  cinderCloakSideR.add(new THREE.Mesh(sideWingGeo, mats.cinderLavaCloakMat));
  cinderCloakPivot.add(cinderCloakSideL, cinderCloakSideR);

  const emberHemBar = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.84, 0.028, 0.024)),
    mats.cinderEmberMat
  );
  emberHemBar.position.set(0, -0.73, -0.2);
  cinderCloakPivot.add(emberHemBar);

  // 6 pooled ember sparks floating softly behind cloak (zero GC in loop)
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.024, 0));
  const cinderSparks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const spark = new THREE.Mesh(sparkGeo, mats.cinderEmberMat);
    spark.position.set((i - 2.5) * 0.14, -0.5 + (i % 3) * 0.18, -0.22 - (i % 2) * 0.08);
    cinderCloak.add(spark);
    cinderSparks.push(spark);
  }

  // ===========================================================================
  // LEGENDARY SET 2: POND LILY (crown, mint shawl+sleeves, bracelets, ripple)
  // ===========================================================================

  // Lotus & Leaf Crown — nestled cleanly between ears with gentle swaying lotus petals
  const lilyCrown = hidden();
  lilyCrown.position.set(0, 0.43, 0.02);
  const padBaseGeo = trackGeo(
    new THREE.CylinderGeometry(0.19, 0.19, 0.014, 18, 1, false, 0, Math.PI * 1.72)
  );
  const padL = new THREE.Mesh(padBaseGeo, mats.lilyPadMat);
  padL.position.set(-0.08, -0.01, -0.01);
  padL.rotation.set(-0.1, 0.7, 0.12);
  padL.scale.set(0.95, 1, 0.85);
  const padR = new THREE.Mesh(padBaseGeo, mats.lilyPadMat);
  padR.position.set(0.08, -0.01, -0.01);
  padR.rotation.set(-0.1, -2.5, -0.12);
  padR.scale.set(0.92, 1, 0.84);
  lilyCrown.add(padL, padR);

  const lilyLotusPivot = new THREE.Group();
  lilyLotusPivot.position.set(0, 0.02, 0.02);
  lilyCrown.add(lilyLotusPivot);

  const outerPetalGeo = trackGeo(new THREE.SphereGeometry(0.072, 10, 8));
  const lilyOuterPetals: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(outerPetalGeo, mats.lilyPetalPinkMat);
    petal.scale.set(0.76, 1.55, 0.28);
    petal.position.set(Math.cos(ang) * 0.095, 0.06, Math.sin(ang) * 0.095);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = 0.72;
    lilyLotusPivot.add(petal);
    lilyOuterPetals.push(petal);
  }
  const innerPetalGeo = trackGeo(new THREE.SphereGeometry(0.056, 10, 8));
  const lilyInnerPetals: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2 + 0.32;
    const petal = new THREE.Mesh(innerPetalGeo, mats.lilyPetalCreamMat);
    petal.scale.set(0.7, 1.48, 0.28);
    petal.position.set(Math.cos(ang) * 0.06, 0.085, Math.sin(ang) * 0.06);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = 0.44;
    lilyLotusPivot.add(petal);
    lilyInnerPetals.push(petal);
  }
  const lotusCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 12, 10)), mats.lilyFireflyMat);
  lotusCore.position.y = 0.06;
  lotusCore.scale.set(1.0, 0.75, 1.0);
  lilyLotusPivot.add(lotusCore);
  for (const s of [-1, 1]) {
    const dew = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), mats.lilyPearlMat);
    dew.position.set(s * 0.145, 0.008, 0.05);
    lilyCrown.add(dew);
  }

  // Mint Lotus Shawl — mint-turquoise shawl + pink scalloped petal collar + pearl brooch
  const lilyShawl = hidden();
  const shawlShell = new THREE.Mesh(createTailoredCoatShellGeo(0.035, 0.24, 0.22), mats.lilyMintShawlMat);
  shawlShell.scale.set(1.02, 1.0, 0.92);
  shawlShell.castShadow = true;
  const shawlHem = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.495, 0.022, 8, 28)),
    mats.lilyPetalPinkMat
  );
  shawlHem.rotation.x = Math.PI / 2;
  shawlHem.scale.set(1.02, 0.92, 1);
  shawlHem.position.y = 0.245;
  lilyShawl.add(shawlShell, shawlHem);
  const collarPetalGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const petal = new THREE.Mesh(collarPetalGeo, i % 2 === 0 ? mats.lilyPetalPinkMat : mats.lilyPetalCreamMat);
    petal.position.set(Math.cos(ang) * 0.34, 0.84, Math.sin(ang) * 0.32 + 0.01);
    petal.scale.set(1.18, 0.34, 0.92);
    petal.rotation.order = 'YXZ';
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = 0.38;
    lilyShawl.add(petal);
  }
  const pearlBrooch = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 14, 12)), mats.lilyPearlMat);
  pearlBrooch.position.set(0, 0.72, 0.425);
  pearlBrooch.scale.set(0.92, 1.15, 0.72);
  const pearlSetting = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.012, 8, 16)), mats.starGoldMat);
  pearlSetting.position.set(0, 0.72, 0.415);
  for (const s of [-1, 1]) {
    const calyx = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 6)), mats.lilyPadMat);
    calyx.position.set(s * 0.055, 0.73, 0.405);
    calyx.scale.set(1.25, 0.36, 0.55);
    calyx.rotation.z = s * 0.42;
    lilyShawl.add(calyx);
  }
  lilyShawl.add(pearlBrooch, pearlSetting);

  // Pond Ripple & Fireflies — translucent water ripple aura behind back + mini lily pad + orbiting fireflies
  const lilyRipple = hidden();
  lilyRipple.position.set(0, 0.56, -0.52);
  const centerPad = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.022, 20, 1, false, 0, Math.PI * 1.75)),
    mats.lilyPadMat
  );
  centerPad.rotation.x = Math.PI / 2;
  centerPad.rotation.z = 0.55;
  lilyRipple.add(centerPad);
  const padFlower = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.058, 10, 8)), mats.lilyPetalPinkMat);
  padFlower.position.set(0, 0, -0.024);
  padFlower.scale.set(1.0, 1.0, 0.55);
  const padCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), mats.lilyFireflyMat);
  padCore.position.set(0, 0, -0.05);
  lilyRipple.add(padFlower, padCore);

  const lilyRippleRings: THREE.Mesh[] = [];
  const lilyRippleBaseMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const rMat = mats.lilyWaterRippleMat.clone();
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.018, 8, 32)), rMat);
    ring.position.set(0, 0, -0.02 - i * 0.016);
    lilyRipple.add(ring);
    lilyRippleRings.push(ring);
    lilyRippleBaseMats.push(rMat);
  }

  const fireflyGeo = trackGeo(new THREE.SphereGeometry(0.024, 8, 8));
  const lilyFireflies: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const ff = new THREE.Mesh(fireflyGeo, mats.lilyFireflyMat);
    const a = (i / 5) * Math.PI * 2;
    ff.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.28, -0.08);
    lilyRipple.add(ff);
    lilyFireflies.push(ff);
  }

  const allSleeves = {
    ...sleeves,
    cinderArmorSleeveL: buildArmSleeve(-1, mats.cinderArmorMat, mats.cinderEmberMat),
    cinderArmorSleeveR: buildArmSleeve(1, mats.cinderArmorMat, mats.cinderEmberMat),
    lilyShawlSleeveL: buildArmSleeve(-1, mats.lilyMintShawlMat, mats.lilyPetalPinkMat),
    lilyShawlSleeveR: buildArmSleeve(1, mats.lilyMintShawlMat, mats.lilyPetalPinkMat),
  };

  return {
    head: {
      baristaBeret,
      botanistHat,
      librarianGlasses,
      botanistLoupe,
      rainyHood,
      directorBeret,
      bumblebeeHood,
      courierCap,
      cinderHelmet,
      lilyCrown,
    },
    body: {
      baristaApron,
      botanistJacket,
      librarianCardigan,
      courierWindbreaker,
      rainySlicker,
      directorVest,
      bumblebeeSweater,
      baristaWhisk,
      librarianScarf,
      directorClapper,
      beeCollar,
      librarianBookstack,
      courierSatchel,
      rainyUmbrella,
      beeWings,
      cinderArmor,
      cinderCloak,
      lilyShawl,
      lilyRipple,
    },
    sleeves: allSleeves,
    pawCuffs,
    animated: {
      cinderCloakPivot,
      cinderCloakSideL,
      cinderCloakSideR,
      cinderCrestPlumes,
      cinderSparks,
      cinderLavaTex: mats.cinderLavaCloakMat?.map ?? null,
      cinderLavaEmissiveTex: mats.cinderLavaCloakMat?.emissiveMap ?? null,
      cinderArmorMat: mats.cinderArmorMat ?? null,
      cinderLavaMat: mats.cinderLavaCloakMat ?? null,
      lilyLotusPivot,
      lilyOuterPetals,
      lilyInnerPetals,
      lilyRippleRings,
      lilyRippleBaseMats,
      lilyFireflies,
    },
  };
}

/**
 * Lightweight, allocation-free frame animation updater for the 2 animated Legendary sets
 * (Cinder Knight & Pond Lily). Respects `reducedMotion` by snapping cleanly to a balanced
 * static showcase pose. Skips work completely when neither legendary set is visible.
 */
export function updateLegendaryOutfitAnimations(
  parts: NewOutfitSetParts,
  elapsedSec: number,
  isMoving: boolean,
  reducedMotion: boolean
): void {
  const anim = parts.animated;
  if (!anim) return;
  const safeT = Number.isFinite(elapsedSec) ? elapsedSec : 0;

  // --- Cinder Knight: flowing lava texture, cape wave billow, crest flicker & rising sparks ---
  const cinderActive =
    parts.body.cinderCloak.visible ||
    parts.body.cinderArmor.visible ||
    parts.head.cinderHelmet.visible;

  if (cinderActive) {
    if (reducedMotion) {
      anim.cinderCloakPivot.rotation.set(0.08, 0, 0);
      anim.cinderCloakSideL.rotation.set(0, 0.28, -0.08);
      anim.cinderCloakSideR.rotation.set(0, -0.28, 0.08);
      if (anim.cinderLavaTex) anim.cinderLavaTex.offset.y = 0;
      if (anim.cinderLavaEmissiveTex) anim.cinderLavaEmissiveTex.offset.y = 0;
      if (anim.cinderArmorMat) anim.cinderArmorMat.emissiveIntensity = 0.72;
      if (anim.cinderLavaMat) anim.cinderLavaMat.emissiveIntensity = 0.78;
      for (let i = 0; i < anim.cinderCrestPlumes.length; i++) {
        anim.cinderCrestPlumes[i].scale.set(0.65, 1.0, 1.35);
      }
      for (let i = 0; i < anim.cinderSparks.length; i++) {
        const spark = anim.cinderSparks[i];
        spark.position.set((i - 2.5) * 0.14, -0.5 + (i % 3) * 0.18, -0.22 - (i % 2) * 0.08);
        spark.scale.setScalar(0.85);
      }
    } else {
      const moveBoost = isMoving ? 1.0 : 0.0;
      const billow = 0.06 + moveBoost * 0.14 + Math.sin(safeT * (2.6 + moveBoost * 5.2)) * (0.045 + moveBoost * 0.055);
      anim.cinderCloakPivot.rotation.set(billow, Math.sin(safeT * 1.4) * 0.03, 0);
      anim.cinderCloakSideL.rotation.set(0, 0.28 + Math.sin(safeT * 2.9) * 0.06, -0.08);
      anim.cinderCloakSideR.rotation.set(0, -0.28 - Math.sin(safeT * 2.9 + 0.5) * 0.06, 0.08);

      // Gentle upward/downward magma flow along tiled texture
      const lavaOffset = (safeT * (isMoving ? 0.28 : 0.16)) % 1;
      if (anim.cinderLavaTex) anim.cinderLavaTex.offset.y = -lavaOffset;
      if (anim.cinderLavaEmissiveTex) anim.cinderLavaEmissiveTex.offset.y = -lavaOffset;
      if (anim.cinderArmorMat) {
        anim.cinderArmorMat.emissiveIntensity = 0.62 + Math.sin(safeT * 2.4) * 0.18;
      }
      if (anim.cinderLavaMat) {
        anim.cinderLavaMat.emissiveIntensity = 0.72 + Math.sin(safeT * 3.1 + 0.7) * 0.14;
      }
      for (let i = 0; i < anim.cinderCrestPlumes.length; i++) {
        const flicker = 0.92 + Math.sin(safeT * 5.5 + i * 1.7) * 0.12;
        anim.cinderCrestPlumes[i].scale.set(0.65, flicker, 1.35);
      }
      for (let i = 0; i < anim.cinderSparks.length; i++) {
        const u = ((safeT * (0.45 + (i % 3) * 0.12)) + i * 0.19) % 1;
        const spark = anim.cinderSparks[i];
        const env = Math.sin(u * Math.PI);
        spark.position.set(
          (i - 2.5) * 0.14 + Math.sin(safeT * 2.8 + i * 1.3) * 0.045,
          -0.72 + u * 0.78,
          -0.22 - (i % 2) * 0.08 - u * 0.08
        );
        spark.rotation.set(safeT * 2.1 + i, safeT * 1.8, 0);
        spark.scale.setScalar(0.25 + env * 0.85);
      }
    }
  }

  // --- Pond Lily: gentle lotus sway/breath, expanding pond ripple rings & orbiting fireflies ---
  const lilyActive =
    parts.head.lilyCrown.visible ||
    parts.body.lilyRipple.visible ||
    parts.body.lilyShawl.visible;

  if (lilyActive) {
    if (reducedMotion) {
      anim.lilyLotusPivot.rotation.set(0, 0, 0);
      anim.lilyLotusPivot.scale.setScalar(1.0);
      for (let i = 0; i < anim.lilyRippleRings.length; i++) {
        const t = 0.22 + i * 0.28;
        anim.lilyRippleRings[i].scale.setScalar(0.85 + t * 0.9);
        anim.lilyRippleBaseMats[i].opacity = 0.42 - i * 0.1;
      }
      for (let i = 0; i < anim.lilyFireflies.length; i++) {
        const a = (i / anim.lilyFireflies.length) * Math.PI * 2;
        anim.lilyFireflies[i].position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.26, -0.09);
        anim.lilyFireflies[i].scale.setScalar(0.9);
      }
    } else {
      anim.lilyLotusPivot.rotation.z = Math.sin(safeT * 1.8) * 0.07;
      anim.lilyLotusPivot.rotation.x = Math.sin(safeT * 1.3 + 0.6) * 0.04;
      const breath = 1.0 + Math.sin(safeT * 2.1) * 0.045;
      anim.lilyLotusPivot.scale.setScalar(breath);

      for (let i = 0; i < anim.lilyRippleRings.length; i++) {
        const phase = (safeT * 0.42 + i / anim.lilyRippleRings.length) % 1;
        anim.lilyRippleRings[i].scale.setScalar(0.72 + phase * 1.45);
        anim.lilyRippleBaseMats[i].opacity = (1 - phase) * 0.56;
      }

      for (let i = 0; i < anim.lilyFireflies.length; i++) {
        const a = safeT * 0.95 + (i / anim.lilyFireflies.length) * Math.PI * 2;
        const bob = Math.sin(safeT * 2.6 + i * 1.9) * 0.07;
        const ff = anim.lilyFireflies[i];
        ff.position.set(Math.cos(a) * 0.4, Math.sin(a * 0.8 + i) * 0.24 + bob, -0.08 - Math.sin(a) * 0.05);
        ff.scale.setScalar(0.72 + Math.sin(safeT * 4.2 + i * 2.1) * 0.24);
      }
    }
  }
}
