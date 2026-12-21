import * as THREE from 'three';
import { SceneGagEffect, SceneSpec, SceneStageTheme } from '../types/learning';
import { CatMaterialLibrary } from './catMaterials';
import {
  createLeafyPlanterProp,
  createStudioBackdropRig,
  type PropHandle,
} from './sharedPropBuilders';

export interface DioramaBackdropsHandle {
  root: THREE.Group;
  applySceneSpec: (spec: SceneSpec) => void;
  tickAnimation: (elapsed: number, reduced: boolean, spec: SceneSpec) => void;
  dispose: () => void;
}

export function inferStageTheme(spec: SceneSpec): SceneStageTheme {
  if (spec.stageTheme) return spec.stageTheme;

  const text = `${spec.accessibleText} ${spec.caption}`;

  if (spec.sceneId === 'cozy-lounge') return 'studio';
  if (spec.sceneId === 'classroom-lecture' || spec.sceneId === 'word-blocks') {
    return 'classroom';
  }
  if (spec.propItem === 'umbrella' || /\b(rain|raining|rainy|storm|puddle|umbrella)\b/i.test(text)) {
    return 'rainy';
  }
  if (
    spec.propItem === 'star' ||
    /\b(outer space|in space|spacecraft|spaceship|rocket|planet|galaxy|starry|astronaut|cosmos|crescent moon|moonlight)\b/i.test(
      text
    )
  ) {
    return 'space';
  }
  if (spec.propItem === 'trophy' || /\b(trophy|medal|champion|arena|race|stadium|win)\b/i.test(text)) {
    return 'arena';
  }
  if (
    spec.propItem === 'sun' ||
    spec.propItem === 'flower' ||
    spec.sceneId === 'bird-perch' ||
    spec.sceneId === 'fence' ||
    /\b(garden|flower|flowers|park|sunny|meadow|tree|sunshine|leaves)\b/i.test(text)
  ) {
    return 'garden';
  }
  if (
    spec.propItem === 'dish' ||
    spec.propItem === 'apple' ||
    spec.propItem === 'milk' ||
    spec.sceneId === 'fish-meal' ||
    spec.sceneId === 'fallen-bowl' ||
    /\b(kitchen|dish|dishes|wash|sink|lunch|breakfast|dinner|plate|meal|fridge)\b/i.test(text)
  ) {
    return 'kitchen';
  }
  if (
    spec.propItem === 'cake' ||
    (spec.propItem === 'cup' && /\b(caf[eé]|tea|coffee|bakery|cake|pastry|mug|latte|hot)\b/i.test(text))
  ) {
    return 'cafe';
  }
  if (
    spec.propItem === 'mouse' ||
    spec.propItem === 'key' ||
    spec.propItem === 'camera' ||
    /\b(detective|clue|mystery|magnif|lost|search|mice|mouse)\b/i.test(text)
  ) {
    return 'detective';
  }
  if (
    spec.propItem === 'book' ||
    spec.propItem === 'lamp' ||
    spec.propItem === 'letter' ||
    spec.propItem === 'piano' ||
    /\b(library|book|read|study|notebook|letter|desk|piano|music)\b/i.test(text)
  ) {
    return 'library';
  }
  if (
    spec.sceneId === 'shop-counter' ||
    spec.propItem === 'bag' ||
    spec.propItem === 'ticket' ||
    spec.propItem === 'coat' ||
    /\b(shop|market|store|buy|sell|checkout|price|parcel|grocer)\b/i.test(text)
  ) {
    return 'market';
  }

  return 'studio';
}

export function inferGagEffect(spec: SceneSpec): SceneGagEffect | null {
  if (spec.gagEffect) return spec.gagEffect;
  const text = `${spec.accessibleText} ${spec.caption}`;

  if (
    (spec.propItem === 'dish' || spec.secondaryProp === 'soap') &&
    /\b(wash|soap|clean|rinse|bubble|scrub)\b/i.test(text)
  ) {
    return 'bubbles';
  }
  if (spec.propItem === 'cup' && !/\b(cold|iced)\b/i.test(text)) {
    return 'steam';
  }
  if (spec.propItem === 'umbrella' && /\b(rain|raining|rainy|storm|wet|drizzle)\b/i.test(text)) {
    return 'rain';
  }
  if (spec.propItem === 'mouse' && /\b(scurr|ran|past|hide|chase|quick|tiny)\b/i.test(text)) {
    return 'scurry';
  }
  if (
    spec.propItem === 'star' ||
    spec.propItem === 'sun' ||
    spec.propItem === 'apple' ||
    spec.propItem === 'flower'
  ) {
    return 'sparkle';
  }
  if (spec.propItem === 'trophy' || spec.propItem === 'gift' || spec.propItem === 'cake') {
    return 'confetti';
  }
  if (spec.mood === 'surprised' || spec.action === 'noticeSound') {
    return 'doubleTake';
  }
  return null;
}

export function buildDioramaBackdrops(
  mats: CatMaterialLibrary,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T
): DioramaBackdropsHandle {
  const localMaterials: THREE.Material[] = [];
  const propHandles: PropHandle[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMaterials.push(m);
    return m;
  };

  const makeMat = (color: number, roughness = 0.78, metalness = 0.04) =>
    trackMat(new THREE.MeshStandardMaterial({ color, roughness, metalness }));

  const matTileAqua = makeMat(0xdcf5ea, 0.72, 0.02);
  const matCounterCream = makeMat(0xfaf6ee, 0.76, 0.02);
  const matChrome = makeMat(0xdbe3ee, 0.25, 0.82);
  const matMeadowGreen = makeMat(0xbbe9c5, 0.9, 0.0);
  const matHillMint = makeMat(0x88d4ab, 0.86, 0.0);
  const matTerracotta = makeMat(0xd97d63, 0.78, 0.02);
  const matPetalCoral = makeMat(0xf78c82, 0.65, 0.02);
  const matPetalButter = makeMat(0xfde074, 0.65, 0.02);
  const matSlateFloor = makeMat(0xc7d6e6, 0.85, 0.02);
  const matPuddle = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.72,
    })
  );
  const matCloudWhite = makeMat(0xf8fafc, 0.9, 0.0);
  const matRainDrop = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.85,
    })
  );
  const matBubble = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f7ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.08,
      transparent: true,
      opacity: 0.74,
    })
  );
  const matSpaceFloor = makeMat(0x283558, 0.88, 0.02);
  const matSaturn = makeMat(0xf5c882, 0.68, 0.06);
  const matSaturnRing = makeMat(0xfde6b8, 0.62, 0.08);
  const matBrick = makeMat(0xd98a73, 0.86, 0.02);
  const matLampIron = makeMat(0x2d3a4b, 0.45, 0.55);
  const matStonePodium = makeMat(0xe8ecf0, 0.78, 0.04);
  const matStudioMat = makeMat(0xedf4f0, 0.94, 0.0);
  const matStudioAccent = makeMat(0xd2ece0, 0.88, 0.0);
  const matSparkleGold = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 0.48,
      roughness: 0.25,
      metalness: 0.35,
    })
  );
  const matCafeTerracotta = makeMat(0xe98074, 0.72, 0.03);
  const matMarketSage = makeMat(0x63c79b, 0.74, 0.03);
  const matSunWarm = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.3,
      roughness: 0.38,
    })
  );

  const root = new THREE.Group();
  root.name = 'DioramaBackdrops';

  // Helper: flat themed floor rug/disc placed safely at y = 0.008 (below contactShadow 0.014)
  const makeFloorMat = (radius: number, mat: THREE.Material, scaleX = 1.15, scaleZ = 0.95) => {
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(radius, radius, 0.012, 40)), mat);
    disc.position.set(0, 0.006, 0.06);
    disc.scale.set(scaleX, 1, scaleZ);
    disc.receiveShadow = true;
    return disc;
  };

  // ------------------------------------------------------------------
  // 1. STUDIO BACKDROP (never sterile white — subtle pastel stage rug & twin corner greenery)
  // ------------------------------------------------------------------
  const studioGroup = new THREE.Group();
  const studioDisc = makeFloorMat(1.85, matStudioMat, 1.12, 0.94);
  const studioRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.78, 1.88, 40)),
    matStudioAccent
  );
  studioRing.rotation.x = -Math.PI / 2;
  studioRing.position.set(0, 0.013, 0.06);
  studioRing.scale.set(1.12, 0.94, 1);

  const makeCornerPlant = (px: number, pz: number, scale = 1) => {
    const handle = createLeafyPlanterProp({
      scale: scale * 0.85,
      potColor: '#d97d63',
      rimColor: '#e7957c',
      leafColor: '#3f8f63',
      leafCount: 10,
      includeStand: false,
      castShadow: true,
    });
    handle.group.position.set(px, 0, pz);
    propHandles.push(handle);
    return handle.group;
  };

  const addIndoorBackdrop = (
    targetGroup: THREE.Group,
    wallColor: string,
    wainscotColor: string,
    trimColor = '#b48a62'
  ) => {
    const rig = createStudioBackdropRig({
      width: 4.3,
      height: 1.98,
      curved: true,
      wallColor,
      wainscotColor,
      trimColor,
    });
    rig.group.position.set(0, 0, 1.2);
    propHandles.push(rig);
    targetGroup.add(rig.group);
  };
  studioGroup.add(
    studioDisc,
    studioRing,
    makeCornerPlant(-1.82, -1.55, 0.95),
    makeCornerPlant(1.82, -1.55, 0.85)
  );

  // ------------------------------------------------------------------
  // 2. KITCHEN BACKDROP ('kitchen' — tiled sink corner + dish rack + checker rug)
  // ------------------------------------------------------------------
  const kitchenGroup = new THREE.Group();
  const kitchenFloor = makeFloorMat(1.9, matTileAqua, 1.18, 0.95);
  kitchenGroup.add(kitchenFloor);
  addIndoorBackdrop(kitchenGroup, '#eef7f3', '#d4eee3', '#b8946d');

  const kitchenCounter = new THREE.Group();
  kitchenCounter.position.set(-1.32, 0, -1.78);
  const kCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.86, 0.48)), matCounterCream);
  kCab.position.y = 0.43;
  kCab.castShadow = true;
  const kTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.07, 0.54)), mats.mintPrimary);
  kTop.position.y = 0.88;
  const kBacksplash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.55, 0.06)), matTileAqua);
  kBacksplash.position.set(0, 1.18, -0.22);
  const kBasin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.04, 0.36)), matChrome);
  kBasin.position.set(-0.2, 0.925, 0);
  const kFaucetPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 10)), matChrome);
  kFaucetPole.position.set(-0.2, 1.06, -0.14);
  const kFaucetSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10)), matChrome);
  kFaucetSpout.rotation.x = Math.PI / 2;
  kFaucetSpout.position.set(-0.2, 1.18, -0.08);
  const kRackPlate1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16)), mats.creamPorcelain);
  kRackPlate1.rotation.z = Math.PI / 2;
  kRackPlate1.position.set(0.32, 1.04, 0);
  const kRackPlate2 = kRackPlate1.clone();
  kRackPlate2.position.set(0.41, 1.04, 0);
  kitchenCounter.add(kCab, kTop, kBacksplash, kBasin, kFaucetPole, kFaucetSpout, kRackPlate1, kRackPlate2);

  // Corner kitchen shelf on right rear
  const kShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.05, 0.26)), mats.loungeOakMat);
  kShelf.position.set(1.38, 1.38, -1.82);
  const kJar1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 12)), mats.coralToy);
  kJar1.position.set(1.22, 1.48, -1.82);
  const kJar2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12)), mats.warmAmber);
  kJar2.position.set(1.42, 1.47, -1.82);
  kitchenGroup.add(kitchenCounter, kShelf, kJar1, kJar2);

  // ------------------------------------------------------------------
  // 3. GARDEN BACKDROP ('garden' — sunny meadow disc, picket posts & blooming flower clusters)
  // ------------------------------------------------------------------
  const gardenGroup = new THREE.Group();
  const gardenMat = makeFloorMat(1.96, matMeadowGreen, 1.2, 0.96);
  gardenGroup.add(gardenMat);

  // Rolling pastel hills well in the background (z = -1.92)
  const hillL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)), matHillMint);
  hillL.scale.set(1.35, 0.55, 0.45);
  hillL.position.set(-1.35, 0, -1.92);
  const hillR = hillL.clone();
  hillR.scale.set(1.2, 0.48, 0.42);
  hillR.position.set(1.45, 0, -1.94);
  gardenGroup.add(hillL, hillR);

  // Cute mini garden flower bed in back left & right corners
  const makeDaisyCluster = (cx: number, cz: number, petalMat: THREE.Material) => {
    const fg = new THREE.Group();
    fg.position.set(cx, 0, cz);
    [-0.14, 0.12].forEach((ox, idx) => {
      const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.018, 0.36 + idx * 0.1, 8)), mats.loungeLeafMat);
      stem.position.set(ox, 0.18 + idx * 0.05, idx * 0.06);
      const center = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), matPetalButter);
      center.position.set(ox, 0.38 + idx * 0.1, idx * 0.06);
      fg.add(stem, center);
      for (let p = 0; p < 5; p++) {
        const ang = (p * Math.PI * 2) / 5;
        const petal = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), petalMat);
        petal.scale.set(1.2, 0.45, 0.85);
        petal.position.set(ox + Math.cos(ang) * 0.065, 0.38 + idx * 0.1, idx * 0.06 + Math.sin(ang) * 0.065);
        fg.add(petal);
      }
    });
    return fg;
  };
  gardenGroup.add(
    makeDaisyCluster(-1.58, -1.62, matPetalCoral),
    makeDaisyCluster(1.62, -1.62, matPetalCoral)
  );

  // ------------------------------------------------------------------
  // 4. RAINY BACKDROP ('rainy' — slate floor, glossy puddles & overhead cloud canopy)
  // ------------------------------------------------------------------
  const rainyGroup = new THREE.Group();
  const rainyFloor = makeFloorMat(1.9, matSlateFloor, 1.15, 0.95);
  const puddleA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.006, 24)), matPuddle);
  puddleA.position.set(-0.95, 0.014, 0.45);
  puddleA.scale.set(1.25, 1, 0.8);
  const puddleB = puddleA.clone();
  puddleB.position.set(0.98, 0.014, -0.35);
  puddleB.scale.set(0.95, 1, 0.7);

  // Plump raincloud suspended high at y = 2.48, z = -1.1
  const cloudGroup = new THREE.Group();
  cloudGroup.position.set(0.25, 2.48, -1.12);
  [
    [0, 0.08, 0, 0.36],
    [-0.34, 0, 0.02, 0.27],
    [0.36, 0, -0.02, 0.28],
    [-0.18, 0.15, 0.04, 0.25],
    [0.18, 0.14, 0.03, 0.26],
  ].forEach(([cx, cy, cz, r]) => {
    const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 14, 12)), matCloudWhite);
    puff.position.set(cx, cy, cz);
    cloudGroup.add(puff);
  });
  rainyGroup.add(rainyFloor, puddleA, puddleB, cloudGroup);

  // ------------------------------------------------------------------
  // 5. LIBRARY BACKDROP ('library' — warm oak corner bookcase & rug)
  // ------------------------------------------------------------------
  const libraryGroup = new THREE.Group();
  libraryGroup.add(makeFloorMat(1.88, mats.loungeRugMat, 1.15, 0.94));
  addIndoorBackdrop(libraryGroup, '#f4efe7', '#e5dac8', '#9e744e');
  const libShelf = new THREE.Group();
  libShelf.position.set(-1.45, 0, -1.78);
  const libFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 1.65, 0.34)), mats.loungeOakMat);
  libFrame.position.y = 0.825;
  libFrame.castShadow = true;
  libShelf.add(libFrame);
  [0.42, 0.92, 1.38].forEach((sy, rIdx) => {
    const bMats = [mats.loungeBookNavyMat, mats.loungeBookAmberMat, mats.loungeBookTerracottaMat, mats.mintPrimary];
    for (let i = 0; i < 6; i++) {
      const bk = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, 0.26 + (i % 3) * 0.04, 0.22)),
        bMats[(i + rIdx) % bMats.length]
      );
      bk.position.set(-0.32 + i * 0.12, sy, 0.12);
      libShelf.add(bk);
    }
  });
  libraryGroup.add(libShelf, makeCornerPlant(1.65, -1.65, 0.9));

  // ------------------------------------------------------------------
  // 6. DETECTIVE BACKDROP ('detective' — vintage streetlamp + brick corner pier)
  // ------------------------------------------------------------------
  const detectiveGroup = new THREE.Group();
  detectiveGroup.add(makeFloorMat(1.88, matStudioMat, 1.14, 0.94));
  const brickPier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 1.85, 0.42)), matBrick);
  brickPier.position.set(-1.62, 0.925, -1.78);
  brickPier.castShadow = true;
  const streetLamp = new THREE.Group();
  streetLamp.position.set(1.58, 0, -1.74);
  const slPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.065, 1.95, 12)), matLampIron);
  slPost.position.y = 0.975;
  slPost.castShadow = true;
  const slLantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.24, 6)), mats.warmAmber);
  slLantern.position.y = 2.04;
  const slCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.12, 6)), matLampIron);
  slCap.position.y = 2.2;
  streetLamp.add(slPost, slLantern, slCap);
  detectiveGroup.add(brickPier, streetLamp);

  // ------------------------------------------------------------------
  // 7. CAFE BACKDROP ('cafe' — striped terracotta & cream bistro awning + menu board)
  // ------------------------------------------------------------------
  const cafeGroup = new THREE.Group();
  cafeGroup.add(makeFloorMat(1.88, mats.loungeRugMat, 1.15, 0.94));
  addIndoorBackdrop(cafeGroup, '#f7f0ea', '#ead6cb', '#9f6b53');
  const cafeAwning = new THREE.Group();
  cafeAwning.position.set(-1.28, 0, -1.78);
  [-0.58, 0.58].forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 1.95, 10)), mats.woodDark);
    post.position.set(px, 0.975, -0.05);
    cafeAwning.add(post);
  });
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.62)),
      i % 2 === 0 ? matCafeTerracotta : mats.creamPorcelain
    );
    stripe.position.set(-0.55 + i * 0.22, 1.96, 0.14);
    stripe.rotation.x = 0.28;
    cafeAwning.add(stripe);
  }
  const menuBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.92, 0.06)), mats.furNavy);
  menuBoard.position.set(1.52, 0.64, -1.75);
  menuBoard.rotation.y = -0.28;
  cafeGroup.add(cafeAwning, menuBoard);

  // ------------------------------------------------------------------
  // 8. MARKET BACKDROP ('market' — striped mint market canopy + crate corner)
  // ------------------------------------------------------------------
  const marketGroup = new THREE.Group();
  marketGroup.add(makeFloorMat(1.88, matStudioMat, 1.15, 0.94));
  addIndoorBackdrop(marketGroup, '#ebf4ef', '#d4e7dd', '#ad835a');
  const marketCanopy = new THREE.Group();
  marketCanopy.position.set(1.28, 0, -1.78);
  [-0.56, 0.56].forEach((px) => {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 1.92, 10)), mats.loungeOakMat);
    post.position.set(px, 0.96, -0.05);
    marketCanopy.add(post);
  });
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.21, 0.08, 0.58)),
      i % 2 === 0 ? matMarketSage : mats.creamPorcelain
    );
    stripe.position.set(-0.52 + i * 0.21, 1.92, 0.12);
    stripe.rotation.x = 0.26;
    marketCanopy.add(stripe);
  }
  const marketCrate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.34, 0.42)), mats.loungeOakMat);
  marketCrate.position.set(-1.56, 0.17, -1.72);
  marketGroup.add(marketCanopy, marketCrate);

  // ------------------------------------------------------------------
  // 9. SPACE BACKDROP ('space' — starry indigo disc + ringed planet + crescent moon)
  // ------------------------------------------------------------------
  const spaceGroup = new THREE.Group();
  spaceGroup.add(makeFloorMat(1.94, matSpaceFloor, 1.16, 0.95));
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-1.42, 2.02, -1.72);
  const planetSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 18, 14)), matSaturn);
  const planetRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.45, 0.045, 8, 28)), matSaturnRing);
  planetRing.rotation.set(Math.PI / 2.6, 0.22, 0.3);
  planetGroup.add(planetSphere, planetRing);

  const bgStarGeo = trackGeo(new THREE.OctahedronGeometry(0.09, 0));
  [
    [1.35, 2.18, -1.74],
    [1.72, 1.65, -1.7],
    [-0.55, 2.38, -1.85],
    [0.52, 2.34, -1.85],
  ].forEach(([sx, sy, sz]) => {
    const st = new THREE.Mesh(bgStarGeo, matSparkleGold);
    st.position.set(sx, sy, sz);
    spaceGroup.add(st);
  });
  spaceGroup.add(planetGroup);

  // ------------------------------------------------------------------
  // 10. ARENA BACKDROP ('arena' — marble victory columns & laurel podium mat)
  // ------------------------------------------------------------------
  const arenaGroup = new THREE.Group();
  arenaGroup.add(makeFloorMat(1.9, matStonePodium, 1.15, 0.94));
  [-1.62, 1.62].forEach((cx) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(cx, 0, -1.75);
    const colBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.36)), matStonePodium);
    colBase.position.y = 0.07;
    const colShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 1.68, 14)), mats.podiumWhite);
    colShaft.position.y = 0.98;
    colShaft.castShadow = true;
    const colCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.12, 0.36)), mats.brassGold);
    colCap.position.y = 1.86;
    colGroup.add(colBase, colShaft, colCap);
    arenaGroup.add(colGroup);
  });

  // ------------------------------------------------------------------
  // 11. CLASSROOM BACKDROP ('classroom' — subtle warm mat when lecture easel already sits center-back)
  // ------------------------------------------------------------------
  const classroomBackdrop = new THREE.Group();
  classroomBackdrop.add(makeFloorMat(1.9, matStudioMat, 1.16, 0.95));
  addIndoorBackdrop(classroomBackdrop, '#edf3f0', '#d8e6df', '#b48a62');

  const themeGroups: Record<SceneStageTheme, THREE.Group> = {
    studio: studioGroup,
    kitchen: kitchenGroup,
    garden: gardenGroup,
    rainy: rainyGroup,
    library: libraryGroup,
    detective: detectiveGroup,
    cafe: cafeGroup,
    market: marketGroup,
    space: spaceGroup,
    arena: arenaGroup,
    classroom: classroomBackdrop,
  };

  Object.values(themeGroups).forEach((tg) => {
    tg.visible = false;
    root.add(tg);
  });

  // ------------------------------------------------------------------
  // ANIMATED VISUAL GAG POOLS (zero runtime allocations!)
  // ------------------------------------------------------------------
  const bubblesGroup = new THREE.Group();
  const bubbleMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const r = 0.042 + (i % 3) * 0.022;
    const b = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 10, 10)), matBubble);
    b.position.set(-0.28 + (i % 4) * 0.22, 0.35 + i * 0.14, 0.35 + ((i % 2) - 0.5) * 0.18);
    bubblesGroup.add(b);
    bubbleMeshes.push(b);
  }
  bubblesGroup.visible = false;
  root.add(bubblesGroup);

  const sparkleGroup = new THREE.Group();
  const sparkleMeshes: THREE.Mesh[] = [];
  const sparkleGeo = trackGeo(new THREE.OctahedronGeometry(0.068, 0));
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(sparkleGeo, matSparkleGold);
    sp.position.set(-0.4 + i * 0.34, 0.45 + (i % 3) * 0.25, 0.35);
    sparkleGroup.add(sp);
    sparkleMeshes.push(sp);
  }
  sparkleGroup.visible = false;
  root.add(sparkleGroup);

  const rainGroup = new THREE.Group();
  const rainMeshes: THREE.Mesh[] = [];
  const rainGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6));
  for (let i = 0; i < 10; i++) {
    const rd = new THREE.Mesh(rainGeo, matRainDrop);
    rd.rotation.z = -0.16;
    rd.position.set(-0.65 + (i % 5) * 0.38, 0.6 + (i % 3) * 0.55, -0.7 + Math.floor(i / 5) * 0.75);
    rainGroup.add(rd);
    rainMeshes.push(rd);
  }
  rainGroup.visible = false;
  root.add(rainGroup);

  const confettiGroup = new THREE.Group();
  const confettiMeshes: THREE.Mesh[] = [];
  const confettiGeo = trackGeo(new THREE.BoxGeometry(0.075, 0.075, 0.015));
  const confettiMats = [mats.coralToy, mats.mintPrimary, matSparkleGold, mats.plumAccent];
  for (let i = 0; i < 8; i++) {
    const cf = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
    cf.position.set(-0.85 + i * 0.24, 0.8 + (i % 3) * 0.32, 0.25 + ((i % 2) - 0.5) * 0.35);
    confettiGroup.add(cf);
    confettiMeshes.push(cf);
  }
  confettiGroup.visible = false;
  root.add(confettiGroup);

  // Warm ambient sun disc subtly shown when garden + sun mood active (optional visual pop)
  const gardenSunOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 16, 14)), matSunWarm);
  gardenSunOrb.position.set(1.48, 2.28, -1.78);
  gardenGroup.add(gardenSunOrb);

  const applySceneSpec = (spec: SceneSpec) => {
    Object.values(themeGroups).forEach((tg) => {
      tg.visible = false;
    });

    // Cozy lounge has its own bespoke full-room walls/bookshelves/rug
    if (spec.sceneId === 'cozy-lounge') {
      bubblesGroup.visible = false;
      sparkleGroup.visible = false;
      rainGroup.visible = false;
      confettiGroup.visible = false;
      return;
    }

    const theme = inferStageTheme(spec);
    themeGroups[theme].visible = true;

    const gag = inferGagEffect(spec);
    bubblesGroup.visible = gag === 'bubbles';
    sparkleGroup.visible = gag === 'sparkle';
    rainGroup.visible = gag === 'rain';
    confettiGroup.visible = gag === 'confetti';
  };

  const tickAnimation = (elapsed: number, reduced: boolean, spec: SceneSpec) => {
    if (spec.sceneId === 'cozy-lounge') return;

    const gag = inferGagEffect(spec);

    if (bubblesGroup.visible && gag === 'bubbles') {
      const originX = spec.sceneId === 'table-counter' ? 0.0 : 0.72;
      const originY = spec.sceneId === 'table-counter' ? 1.15 : 0.28;
      for (let i = 0; i < bubbleMeshes.length; i++) {
        const b = bubbleMeshes[i];
        const phase = reduced ? (i * 0.13) % 1 : (elapsed * 0.55 + i * 0.17) % 1;
        b.position.set(
          originX + Math.sin(i * 1.9 + elapsed * 1.4) * 0.32,
          originY + phase * 0.85,
          0.25 + Math.cos(i * 2.1) * 0.16
        );
        const popScale = phase > 0.85 ? Math.max(0.2, (1 - phase) * 6.5) : 0.65 + phase * 0.45;
        b.scale.setScalar(popScale);
      }
    }

    if (sparkleGroup.visible && gag === 'sparkle') {
      const centerX = spec.sceneId === 'table-counter' ? 0.0 : 0.65;
      const baseY = spec.sceneId === 'table-counter' ? 1.32 : 0.48;
      for (let i = 0; i < sparkleMeshes.length; i++) {
        const sp = sparkleMeshes[i];
        const ang = (i * Math.PI * 2) / sparkleMeshes.length + (reduced ? 0 : elapsed * 0.9);
        const rad = 0.42 + (i % 2) * 0.14;
        sp.position.set(
          centerX + Math.cos(ang) * rad,
          baseY + Math.sin(elapsed * 2.4 + i) * 0.12 + (i % 2) * 0.18,
          0.32 + Math.sin(ang) * 0.24
        );
        if (!reduced) {
          sp.rotation.y = elapsed * 2.4 + i;
          sp.rotation.z = elapsed * 1.6;
        }
      }
    }

    if (rainGroup.visible && gag === 'rain') {
      for (let i = 0; i < rainMeshes.length; i++) {
        const rd = rainMeshes[i];
        const fall = reduced ? (i * 0.11) % 1 : (elapsed * 1.35 + i * 0.19) % 1;
        rd.position.set(
          -0.85 + (i % 5) * 0.44,
          2.25 - fall * 2.1,
          -0.65 + Math.floor(i / 5) * 0.75
        );
      }
    }

    if (confettiGroup.visible && gag === 'confetti') {
      for (let i = 0; i < confettiMeshes.length; i++) {
        const cf = confettiMeshes[i];
        const drop = reduced ? (i * 0.12) % 1 : (elapsed * 0.45 + i * 0.16) % 1;
        cf.position.set(
          -0.75 + i * 0.24 + (reduced ? 0 : Math.sin(elapsed * 2 + i) * 0.08),
          1.85 - drop * 1.35,
          0.35 + ((i % 2) - 0.5) * 0.28
        );
        if (!reduced) {
          cf.rotation.x = elapsed * 2.6 + i;
          cf.rotation.y = elapsed * 1.9 + i * 0.5;
        }
      }
    }

    if (spaceGroup.visible && !reduced) {
      planetGroup.rotation.y = Math.sin(elapsed * 0.5) * 0.16;
    }
  };

  return {
    root,
    applySceneSpec,
    tickAnimation,
    dispose: () => {
      propHandles.forEach((h) => h.dispose());
      localMaterials.forEach((m) => m.dispose());
    },
  };
}
