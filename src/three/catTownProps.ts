import * as THREE from 'three';
import {
  getLocationSpec,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import { TUNNEL_DIMENSIONS } from './catEnergyState';
import { CatMaterialLibrary } from './catMaterials';

export interface TownHotspotVisual {
  hotspot: TownHotspot;
  group: THREE.Group;
  ring: THREE.Mesh;
  diamond: THREE.Mesh;
  hitCylinder: THREE.Mesh;
}

export interface LocationLightingMood {
  skyHex: number;
  fogHex: number;
  fogNear: number;
  fogFar: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  sunHex: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  envIntensity: number;
  exposure: number;
}

export interface CatTownEnvironment {
  locationId: TownLocationId;
  mood: LocationLightingMood;
  root: THREE.Group;
  groundMesh: THREE.Mesh;
  fountainWaterRing: THREE.Mesh | null;
  steamWisps: THREE.Mesh[];
  coralBallMesh: THREE.Mesh | null;
  starTwinkles: THREE.Mesh[];
  lanternGlows: THREE.Mesh[];
  hotspotVisuals: TownHotspotVisual[];
  clickablePropMeshes: THREE.Object3D[];
  hotspotHitMeshes: THREE.Object3D[];
  trajectoryLine: THREE.Line;
  targetRing: THREE.Mesh;
  setActiveHotspot: (hotspotId: string | null) => void;
  setBallPosition: (pos: Vec3Town) => void;
  setTrajectoryPath: (points: Vec3Town[], endPos?: Vec3Town | null) => void;
  updateIdle: (elapsed: number, reduced: boolean) => void;
  dispose: () => void;
}

export function getLocationLightingMood(locationId: TownLocationId): LocationLightingMood {
  if (locationId === 'bus-stop') {
    return {
      skyHex: 0x162038,
      fogHex: 0x162038,
      fogNear: 20,
      fogFar: 46,
      hemiSkyHex: 0x60a5fa,
      hemiGroundHex: 0x1e293b,
      hemiIntensity: 0.72,
      sunHex: 0xfde68a,
      sunIntensity: 0.88,
      sunPosition: [-8, 12, 8],
      envIntensity: 0.34,
      exposure: 1.06,
    };
  }
  if (locationId === 'observatory') {
    return {
      skyHex: 0x111833,
      fogHex: 0x111833,
      fogNear: 19,
      fogFar: 44,
      hemiSkyHex: 0x818cf8,
      hemiGroundHex: 0x1e1b4b,
      hemiIntensity: 0.74,
      sunHex: 0xe0e7ff,
      sunIntensity: 0.84,
      sunPosition: [9, 13, -7],
      envIntensity: 0.38,
      exposure: 1.08,
    };
  }
  if (locationId === 'roman-ruins') {
    return {
      skyHex: 0xf6efe2,
      fogHex: 0xf6efe2,
      fogNear: 24,
      fogFar: 52,
      hemiSkyHex: 0xfef3c7,
      hemiGroundHex: 0xd6c7b2,
      hemiIntensity: 0.72,
      sunHex: 0xfff3d1,
      sunIntensity: 1.25,
      sunPosition: [10, 14, 10],
      envIntensity: 0.48,
      exposure: 1.0,
    };
  }
  return {
    skyHex: 0xeef5f1,
    fogHex: 0xeef5f1,
    fogNear: locationId === 'grand-world' ? 38 : 24,
    fogFar: locationId === 'grand-world' ? 88 : 54,
    hemiSkyHex: 0xf0f9ff,
    hemiGroundHex: 0xcbd5e1,
    hemiIntensity: 0.7,
    sunHex: 0xfffbeb,
    sunIntensity: 1.18,
    sunPosition: [10, 15, 11],
    envIntensity: 0.46,
    exposure: 0.98,
  };
}

export function buildCatTownEnvironment(
  mats: CatMaterialLibrary,
  locationId: TownLocationId = 'plaza'
): CatTownEnvironment {
  const loc = getLocationSpec(locationId);
  const mood = getLocationLightingMood(locationId);
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `CatTownLocation_${locationId}`;

  const clickablePropMeshes: THREE.Object3D[] = [];
  const registerClickableProp = (obj: THREE.Object3D, targetId: TownTargetId) => {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.userData.townTargetId = targetId;
        clickablePropMeshes.push(child);
      }
    });
  };

  // Shared tracked materials for location atmospheres
  const outerLawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        locationId === 'bus-stop'
          ? 0x1e293b
          : locationId === 'observatory'
            ? 0x0f172a
            : locationId === 'roman-ruins'
              ? 0xdccbb2
              : 0xd2e8dc,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const courtyardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        locationId === 'bus-stop'
          ? 0x334155
          : locationId === 'observatory'
            ? 0x312e59
            : locationId === 'roman-ruins'
              ? 0xede2cf
              : locationId === 'park'
                ? 0xbbe8cd
                : 0xe6eee9,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const stoneTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      color:
        locationId === 'roman-ruins'
          ? 0xe2d3ba
          : locationId === 'observatory'
            ? 0x475569
            : 0xcbdad2,
      roughness: 0.88,
      metalness: 0.03,
    })
  );
  const treeFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: locationId === 'roman-ruins' ? 0x4d7c5b : 0x5cd8a2,
      roughness: 0.8,
      metalness: 0.01,
    })
  );
  const awningCoralMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4726c, roughness: 0.56, metalness: 0.02 })
  );
  const postRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52, metalness: 0.06 })
  );
  const fountainWaterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.16,
      metalness: 0.1,
      transparent: true,
      opacity: 0.86,
    })
  );
  const warmLampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.0,
    })
  );
  const warmLightPoolMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  const stoneMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1ebe1, roughness: 0.72, metalness: 0.04 })
  );
  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc86d4d, roughness: 0.68, metalness: 0.03 })
  );
  const domeNavyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.42, metalness: 0.18 })
  );
  const starGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.85,
    })
  );
  const targetRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: locationId === 'bus-stop' || locationId === 'observatory' ? 0x34d399 : 0x059669,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const trajectoryLineMat = trackMat(
    new THREE.LineDashedMaterial({
      color: locationId === 'bus-stop' || locationId === 'observatory' ? 0x6ee7b7 : 0x059669,
      dashSize: 0.24,
      gapSize: 0.14,
    })
  );

  // Extended surrounding backdrop ground (no floating void!)
  const outerGround = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(locationId === 'grand-world' ? 74 : 46, 44)),
    outerLawnMat
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Playable Courtyard / Floor
  const playableW = loc.bounds.maxX - loc.bounds.minX + 1.1;
  const playableD = loc.bounds.maxZ - loc.bounds.minZ + 1.1;
  const groundMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(playableW, playableD)),
    courtyardMat
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.y = 0;
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  let fountainWaterRing: THREE.Mesh | null = null;
  const steamWisps: THREE.Mesh[] = [];
  let coralBallMesh: THREE.Mesh | null = null;
  const starTwinkles: THREE.Mesh[] = [];
  const lanternGlows: THREE.Mesh[] = [];

  const addVinylTree = (tx: number, tz: number, scale = 1, cypress = false) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(scale);
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.15, 0.22, 1.1, 12)),
      mats.woodDark
    );
    trunk.position.y = 0.55;
    trunk.castShadow = true;
    if (cypress) {
      const cone1 = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.58, 2.4, 14)),
        treeFoliageMat
      );
      cone1.position.y = 2.05;
      cone1.castShadow = true;
      const cone2 = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.38, 1.1, 14)),
        mats.mintEdge
      );
      cone2.position.y = 3.0;
      cone2.castShadow = true;
      tg.add(trunk, cone1, cone2);
    } else {
      const crown1 = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.72, 16, 14)),
        treeFoliageMat
      );
      crown1.position.y = 1.42;
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.52, 16, 14)),
        mats.mintPrimary
      );
      crown2.position.set(0.24, 1.9, 0.1);
      crown2.castShadow = true;
      tg.add(trunk, crown1, crown2);
    }
    root.add(tg);
  };

  const addLowBorderCurbs = (mat: THREE.Material) => {
    const hGeo = trackGeo(new THREE.BoxGeometry(playableW, 0.14, 0.24));
    const vGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, playableD));
    const n = new THREE.Mesh(hGeo, mat);
    n.position.set(0, 0.07, loc.bounds.minZ - 0.55);
    const s = n.clone();
    s.position.z = loc.bounds.maxZ + 0.55;
    const w = new THREE.Mesh(vGeo, mat);
    w.position.set(loc.bounds.minX - 0.55, 0.07, 0);
    const e = w.clone();
    e.position.x = loc.bounds.maxX + 0.55;
    root.add(n, s, w, e);
  };

  const propById = Object.fromEntries(loc.props.map((p) => [p.id, p])) as Partial<
    Record<TownTargetId, (typeof loc.props)[number]>
  >;

  // =========================================================================
  // 1. CENTRAL PLAZA & FOUNTAIN (A1)
  // =========================================================================
  if (locationId === 'plaza') {
    addLowBorderCurbs(mats.podiumWhite);

    const centralCircle = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.6, 36)), stoneTileMat);
    centralCircle.rotation.x = -Math.PI / 2;
    centralCircle.position.set(0, 0.008, -0.6);
    centralCircle.receiveShadow = true;
    root.add(centralCircle);

    const walkH = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(playableW - 0.8, 1.85)), stoneTileMat);
    walkH.rotation.x = -Math.PI / 2;
    walkH.position.set(0, 0.006, -0.6);
    const walkV = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.85, playableD - 0.8)), stoneTileMat);
    walkV.rotation.x = -Math.PI / 2;
    walkV.position.set(0, 0.006, 0);
    root.add(walkH, walkV);

    // Fountain (multi-part composite)
    const fSpec = propById.fountain!;
    const fGroup = new THREE.Group();
    fGroup.position.set(fSpec.center.x, 0, fSpec.center.z);
    const fRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 1.92, 0.44, 28)), mats.podiumWhite);
    fRim.position.y = 0.22;
    fRim.castShadow = true;
    fRim.receiveShadow = true;
    const fRimCap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.76, 0.11, 10, 28)), mats.creamPorcelain);
    fRimCap.rotation.x = Math.PI / 2;
    fRimCap.position.y = 0.44;
    const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.56, 1.56, 0.32, 28)), fountainWaterMat);
    fWater.position.y = 0.29;
    fountainWaterRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.55, 0.66, 28)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }))
    );
    fountainWaterRing.rotation.x = -Math.PI / 2;
    fountainWaterRing.position.y = 0.465;
    const fPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 1.15, 20)), mats.podiumWhite);
    fPillar.position.y = 0.75;
    fPillar.castShadow = true;
    const fUpperBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.36, 0.3, 24)), mats.mintPrimary);
    fUpperBowl.position.y = 1.24;
    fUpperBowl.castShadow = true;
    const fJet = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.54, 16)), fountainWaterMat);
    fJet.position.y = 1.62;
    fJet.rotation.x = Math.PI;
    fGroup.add(fRim, fRimCap, fWater, fountainWaterRing, fPillar, fUpperBowl, fJet);
    registerClickableProp(fGroup, 'fountain');
    root.add(fGroup);

    // Plaza Bench
    const pbSpec = propById['plaza-bench']!;
    const pbGroup = new THREE.Group();
    pbGroup.position.set(pbSpec.center.x, 0, pbSpec.center.z);
    pbGroup.rotation.y = Math.PI / 2;
    const pbSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.66)), mats.woodWarm);
    pbSeat.position.y = 0.48;
    pbSeat.castShadow = true;
    const pbBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.12)), mats.woodDark);
    pbBack.position.set(0, 0.76, -0.26);
    pbBack.castShadow = true;
    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.48, 0.6)), mats.glassesMetal);
      leg.position.set(lx, 0.24, 0);
      leg.castShadow = true;
      pbGroup.add(leg);
    });
    pbGroup.add(pbSeat, pbBack);
    registerClickableProp(pbGroup, 'plaza-bench');
    root.add(pbGroup);

    // Classic Plaza Lantern
    const lanSpec = propById.lantern!;
    const lanGroup = new THREE.Group();
    lanGroup.position.set(lanSpec.center.x, 0, lanSpec.center.z);
    const lBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.45, 14)), mats.glassesMetal);
    lBase.position.y = 0.225;
    lBase.castShadow = true;
    const lPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.75, 12)), mats.glassesMetal);
    lPole.position.y = 1.25;
    lPole.castShadow = true;
    const lGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 16, 14)), warmLampGlowMat);
    lGlobe.position.y = 2.25;
    const lCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.22, 14)), mats.mintEdge);
    lCap.position.y = 2.5;
    lanternGlows.push(lGlobe);
    lanGroup.add(lBase, lPole, lGlobe, lCap);
    registerClickableProp(lanGroup, 'lantern');
    root.add(lanGroup);

    // Flower planters & perimeter vinyl trees
    [
      [-5.2, -5.2],
      [5.2, -5.2],
      [-5.5, 5.4],
      [5.5, 5.4],
    ].forEach(([tx, tz]) => addVinylTree(tx, tz, 0.95));
  }

  // =========================================================================
  // 2. COZY CAT CAFÉ (A1–A2)
  // =========================================================================
  if (locationId === 'cafe') {
    addLowBorderCurbs(mats.woodDark);

    const patioDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.05, 8.8)), mats.woodWarm);
    patioDeck.position.set(0, 0.025, 0);
    patioDeck.receiveShadow = true;
    root.add(patioDeck);

    // Café Kiosk + Striped Awning
    const kioskSpec = propById.cafe!;
    const cafeBuilding = new THREE.Group();
    cafeBuilding.position.set(kioskSpec.center.x, 0, kioskSpec.center.z);
    const kioskBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.4, 1.4)), mats.creamPorcelain);
    kioskBody.position.y = 1.2;
    kioskBody.castShadow = true;
    kioskBody.receiveShadow = true;
    const kioskWindow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.95, 0.08)), mats.glassSky);
    kioskWindow.position.set(0, 1.45, 0.71);
    const counterLedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.12, 0.44)), mats.woodDark);
    counterLedge.position.set(0, 0.96, 0.8);
    counterLedge.castShadow = true;
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.58, 0.12, 1.38)),
        i % 2 === 0 ? awningCoralMat : mats.creamPorcelain
      );
      stripe.position.set(-1.45 + i * 0.58, 2.3, 1.08);
      stripe.rotation.x = 0.28;
      stripe.castShadow = true;
      cafeBuilding.add(stripe);
    }
    cafeBuilding.add(kioskBody, kioskWindow, counterLedge);
    registerClickableProp(cafeBuilding, 'cafe');
    root.add(cafeBuilding);

    // Café Table + Mugs + Steam
    const tSpec = propById['cafe-table']!;
    const tableGroup = new THREE.Group();
    tableGroup.position.set(tSpec.center.x, 0, tSpec.center.z);
    const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.12, 1.32)), mats.mintPrimary);
    tTop.position.y = tSpec.topSurfaceY - 0.06;
    tTop.castShadow = true;
    tTop.receiveShadow = true;
    tableGroup.add(tTop);
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, tSpec.topSurfaceY - 0.1, 12));
    [
      [-0.7, -0.5],
      [0.7, -0.5],
      [-0.7, 0.5],
      [0.7, 0.5],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, mats.mintEdge);
      leg.position.set(lx, (tSpec.topSurfaceY - 0.1) / 2, lz);
      leg.castShadow = true;
      tableGroup.add(leg);
    });
    [
      { x: 0.28, z: 0.18, mat: mats.coralToy },
      { x: 0.45, z: -0.22, mat: mats.creamPorcelain },
    ].forEach((m) => {
      const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.08, 0.17, 14)), m.mat);
      mug.position.set(m.x, tSpec.topSurfaceY + 0.085, m.z);
      mug.castShadow = true;
      const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.05, 0.015, 8, 12)), m.mat);
      handle.position.set(m.x + 0.095, tSpec.topSurfaceY + 0.085, m.z);
      const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), mats.steamWispMat);
      wisp.position.set(m.x, tSpec.topSurfaceY + 0.26, m.z);
      wisp.userData.baseY = tSpec.topSurfaceY + 0.26;
      steamWisps.push(wisp);
      tableGroup.add(mug, handle, wisp);
    });
    [-1.12, 1.12].forEach((cx) => {
      const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.22, 0.48, 14)), mats.woodDark);
      stool.position.set(cx, 0.24, 0.05);
      stool.castShadow = true;
      tableGroup.add(stool);
    });
    registerClickableProp(tableGroup, 'cafe-table');
    root.add(tableGroup);

    // Mint Sofa
    const sSpec = propById.sofa!;
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(sSpec.center.x, 0, sSpec.center.z);
    const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.44, 0.96)), mats.mintPrimary);
    sofaBase.position.y = 0.28;
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.88, 0.26)), mats.mintEdge);
    sofaBack.position.set(0, 0.62, -0.35);
    sofaBack.castShadow = true;
    const sofaSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.16, 0.72)), mats.loungeSofaSageMat);
    sofaSeat.position.set(0, 0.52, 0.08);
    [-0.96, 0.96].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.66, 0.96)), mats.mintEdge);
      arm.position.set(ax, 0.38, 0);
      arm.castShadow = true;
      sofaGroup.add(arm);
    });
    sofaGroup.add(sofaBase, sofaBack, sofaSeat);
    registerClickableProp(sofaGroup, 'sofa');
    root.add(sofaGroup);

    // Patio Garden Umbrella
    const uSpec = propById.umbrella!;
    const umbGroup = new THREE.Group();
    umbGroup.position.set(uSpec.center.x, 0, uSpec.center.z);
    const uBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 18)), mats.podiumWhite);
    uBase.position.y = 0.07;
    const uPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.35, 12)), mats.woodDark);
    uPole.position.y = 1.2;
    uPole.castShadow = true;
    const uCanopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.55, 0.62, 10)), awningCoralMat);
    uCanopy.position.y = 2.38;
    uCanopy.castShadow = true;
    const uFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 12, 10)), mats.brassGold);
    uFinial.position.y = 2.72;
    umbGroup.add(uBase, uPole, uCanopy, uFinial);
    registerClickableProp(umbGroup, 'umbrella');
    root.add(umbGroup);

    addVinylTree(-5.6, -5.2, 0.95);
    addVinylTree(5.4, -5.0, 0.9);
    addVinylTree(5.6, 5.2, 0.95);
  }

  // =========================================================================
  // 3. SUNNY PARK & PLAYGROUND (A2)
  // =========================================================================
  if (locationId === 'park') {
    addLowBorderCurbs(mats.podiumWhite);

    const pathStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.2, playableD - 0.6)), stoneTileMat);
    pathStrip.rotation.x = -Math.PI / 2;
    pathStrip.position.set(-0.2, 0.008, 0);
    root.add(pathStrip);

    // Park Bench
    const bSpec = propById.bench!;
    const benchGroup = new THREE.Group();
    benchGroup.position.set(bSpec.center.x, 0, bSpec.center.z);
    const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.12, 0.68)), mats.woodWarm);
    benchSeat.position.y = 0.5;
    benchSeat.castShadow = true;
    const benchBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.46, 0.12)), mats.woodDark);
    benchBack.position.set(0, 0.78, -0.28);
    benchBack.castShadow = true;
    [-0.78, 0.78].forEach((bx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.5, 0.6)), mats.woodDark);
      leg.position.set(bx, 0.25, 0);
      leg.castShadow = true;
      benchGroup.add(leg);
    });
    benchGroup.add(benchSeat, benchBack);
    registerClickableProp(benchGroup, 'bench');
    root.add(benchGroup);

    // Mint Arch Tunnel
    const tunSpec = propById.tunnel!;
    const tunnelGroup = new THREE.Group();
    tunnelGroup.position.set(tunSpec.center.x, 0, tunSpec.center.z);
    const r = TUNNEL_DIMENSIONS.archRadius;
    const wH = TUNNEL_DIMENSIONS.wallHeight;
    const len = TUNNEL_DIMENSIONS.length + 0.35;
    const arch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(r, r, len, 28, 1, true, 0, Math.PI)),
      mats.mintTunnelArch
    );
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.y = wH;
    const wallGeo = trackGeo(new THREE.BoxGeometry(len, wH, 0.1));
    const wallN = new THREE.Mesh(wallGeo, mats.mintPrimary);
    wallN.position.set(0, wH / 2, -r);
    wallN.castShadow = true;
    const wallS = wallN.clone();
    wallS.position.z = r;
    const collarGeo = trackGeo(new THREE.TorusGeometry(r, 0.08, 12, 28, Math.PI));
    [-len / 2, len / 2].forEach((rx) => {
      const collar = new THREE.Mesh(collarGeo, mats.mintEdge);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(rx, wH, 0);
      tunnelGroup.add(collar);
    });
    tunnelGroup.add(arch, wallN, wallS);
    registerClickableProp(tunnelGroup, 'tunnel');
    root.add(tunnelGroup);

    // Mint Cardboard Box
    const boxSpec = propById.box!;
    const boxGroup = new THREE.Group();
    boxGroup.position.set(boxSpec.center.x, 0, boxSpec.center.z);
    const bxW = 1.48;
    const bxH = 0.74;
    const bxD = 1.34;
    const wT = 0.06;
    const bFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bxW, wT, bxD)), mats.mintPrimary);
    bFloor.position.y = wT / 2;
    const bFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bxW, bxH, wT)), mats.mintPrimary);
    bFront.position.set(0, bxH / 2, bxD / 2 - wT / 2);
    bFront.castShadow = true;
    const bBack = bFront.clone();
    bBack.position.z = -bxD / 2 + wT / 2;
    const bLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wT, bxH, bxD - wT * 2)), mats.mintEdge);
    bLeft.position.set(-bxW / 2 + wT / 2, bxH / 2, 0);
    bLeft.castShadow = true;
    const bRight = bLeft.clone();
    bRight.position.x = bxW / 2 - wT / 2;
    boxGroup.add(bFloor, bFront, bBack, bLeft, bRight);
    registerClickableProp(boxGroup, 'box');
    root.add(boxGroup);

    // Movable Coral Ball
    const ballSpec = propById.ball!;
    coralBallMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 20, 16)), mats.coralToy);
    coralBallMesh.position.set(ballSpec.center.x, 0.28, ballSpec.center.z);
    coralBallMesh.castShadow = true;
    registerClickableProp(coralBallMesh, 'ball');
    root.add(coralBallMesh);

    [
      [-5.6, -5.6],
      [5.8, -5.4],
      [-5.8, 5.4],
      [5.8, 5.6],
    ].forEach(([tx, tz]) => addVinylTree(tx, tz, 1.0));
  }

  // =========================================================================
  // 4. CAT POST OFFICE (A2–B1)
  // =========================================================================
  if (locationId === 'post-office') {
    addLowBorderCurbs(mats.podiumWhite);

    // Post Office Facade
    const postSpec = propById.post!;
    const poGroup = new THREE.Group();
    poGroup.position.set(postSpec.center.x, 0, postSpec.center.z);
    const poWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.6, 1.6)), mats.creamPorcelain);
    poWall.position.y = 1.3;
    poWall.castShadow = true;
    const poStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.86, 0.26, 1.66)), mats.mintPrimary);
    poStripe.position.y = 2.05;
    const poRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.22, 1.9)), postRedMat);
    poRoof.position.y = 2.68;
    poRoof.castShadow = true;
    const poAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.14, 0.95)), postRedMat);
    poAwning.position.set(0, 1.85, 1.12);
    poAwning.rotation.x = 0.24;
    const poDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 1.55, 0.1)), mats.woodDark);
    poDoor.position.set(0, 0.775, 0.81);
    poGroup.add(poWall, poStripe, poRoof, poAwning, poDoor);
    registerClickableProp(poGroup, 'post');
    root.add(poGroup);

    // Red Postbox
    const pbSpec = propById.postbox!;
    const postbox = new THREE.Group();
    postbox.position.set(pbSpec.center.x, 0, pbSpec.center.z);
    const pbStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 1.18, 16)), postRedMat);
    pbStand.position.y = 0.59;
    pbStand.castShadow = true;
    const pbCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      postRedMat
    );
    pbCap.position.y = 1.18;
    const pbSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.08, 0.08)), mats.eyeDark);
    pbSlot.position.set(0, 0.95, 0.3);
    const pbPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.05)), mats.brassGold);
    pbPlaque.position.set(0, 0.65, 0.31);
    postbox.add(pbStand, pbCap, pbSlot, pbPlaque);
    registerClickableProp(postbox, 'postbox');
    root.add(postbox);

    // Delivery Crate Deck
    const cSpec = propById.crate!;
    const crateGroup = new THREE.Group();
    crateGroup.position.set(cSpec.center.x, 0, cSpec.center.z);
    const mainCrate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.95, 1.65)), mats.woodWarm);
    mainCrate.position.y = 0.475;
    mainCrate.castShadow = true;
    mainCrate.receiveShadow = true;
    const crateRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.12, 1.72)), mats.woodDark);
    crateRim.position.y = 0.9;
    crateGroup.add(mainCrate, crateRim);
    registerClickableProp(crateGroup, 'crate');
    root.add(crateGroup);

    // Inclined Mint Ramp connecting Crate Deck (x=-0.95, y=0.95) to Ground (x=1.65, y=0)
    const rSpec = propById.ramp!;
    const rampGroup = new THREE.Group();
    rampGroup.position.set(rSpec.center.x, 0, rSpec.center.z);
    const rampBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.12, 1.22)), mats.mintPrimary);
    rampBoard.position.set(0, 0.47, 0);
    rampBoard.rotation.z = -0.355;
    rampBoard.castShadow = true;
    rampBoard.receiveShadow = true;
    [-0.56, 0.56].forEach((rz) => {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.16, 0.08)), mats.mintEdge);
      rail.position.set(0, 0.54, rz);
      rail.rotation.z = -0.355;
      rampGroup.add(rail);
    });
    rampGroup.add(rampBoard);
    registerClickableProp(rampGroup, 'ramp');
    root.add(rampGroup);

    addVinylTree(5.4, -5.2, 0.95);
    addVinylTree(-5.6, 5.2, 0.95);
  }

  // =========================================================================
  // 5. NIGHT BUS STOP & CROSSWALK (B1)
  // =========================================================================
  if (locationId === 'bus-stop') {
    // Raised Sidewalk along north side + Roadway south
    const sidewalk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(playableW, 0.1, 6.4)), stoneTileMat);
    sidewalk.position.set(0, 0.03, -3.2);
    sidewalk.receiveShadow = true;
    root.add(sidewalk);

    // Zebra Crosswalk stripes
    const cwSpec = propById.crosswalk!;
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cwSpec.center.x, 0.015, cwSpec.center.z);
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 2.2)), mats.podiumWhite);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i * 0.78, 0, 0);
      cwGroup.add(stripe);
    }
    registerClickableProp(cwGroup, 'crosswalk');
    root.add(cwGroup);

    // Bus Stop Shelter
    const bsSpec = propById['bus-stop']!;
    const busGroup = new THREE.Group();
    busGroup.position.set(bsSpec.center.x, 0, bsSpec.center.z);
    const shelterPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.08, 2.2)), mats.podiumWhite);
    shelterPad.position.y = 0.04;
    const backGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 1.85, 0.08)), mats.glassSky);
    backGlass.position.set(0, 1.0, -0.78);
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.05, 12));
    [-1.32, 1.32].forEach((px) => {
      const pole = new THREE.Mesh(poleGeo, mats.mintEdge);
      pole.position.set(px, 1.025, -0.75);
      busGroup.add(pole);
    });
    const canopyRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.1, 0.14, 1.7)), mats.mintPrimary);
    canopyRoof.position.set(0, 2.1, -0.15);
    canopyRoof.castShadow = true;
    const canopyLightBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.06, 0.2)), warmLampGlowMat);
    canopyLightBar.position.set(0, 2.01, -0.15);
    const busBench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.14, 0.56)), mats.woodWarm);
    busBench.position.set(0, 0.44, -0.35);
    const signPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 12)), mats.glassesMetal);
    signPole.position.set(1.8, 1.175, 0.35);
    const signDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 24)), mats.busSignMat);
    signDisc.rotation.x = Math.PI / 2;
    signDisc.position.set(1.8, 2.18, 0.35);
    busGroup.add(shelterPad, backGlass, canopyRoof, canopyLightBar, busBench, signPole, signDisc);
    registerClickableProp(busGroup, 'bus-stop');
    root.add(busGroup);

    // Tall Streetlamps + warm ground glow discs
    const lampPositions: [number, number, boolean][] = [
      [propById.streetlamp!.center.x, propById.streetlamp!.center.z, true],
      [4.2, -1.6, false],
    ];
    lampPositions.forEach(([lx, lz, interactive]) => {
      const sg = new THREE.Group();
      sg.position.set(lx, 0, lz);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 0.45, 12)), mats.glassesMetal);
      base.position.y = 0.225;
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 2.75, 12)), mats.glassesMetal);
      pole.position.y = 1.6;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.07, 0.07)), mats.glassesMetal);
      arm.position.set(0.24, 2.9, 0);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), warmLampGlowMat);
      bulb.position.set(0.45, 2.78, 0);
      const glowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.7, 24)), warmLightPoolMat);
      glowDisc.rotation.x = -Math.PI / 2;
      glowDisc.position.set(0.45, 0.09, 0);
      lanternGlows.push(bulb);
      sg.add(base, pole, arm, bulb, glowDisc);
      if (interactive) registerClickableProp(sg, 'streetlamp');
      root.add(sg);
    });
  }

  // =========================================================================
  // 6. ROMAN CAT RUINS (B1–B2)
  // =========================================================================
  if (locationId === 'roman-ruins') {
    addLowBorderCurbs(stoneMarbleMat);

    const centralMosaics = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.2, 32)), stoneTileMat);
    centralMosaics.rotation.x = -Math.PI / 2;
    centralMosaics.position.set(0, 0.008, -0.4);
    root.add(centralMosaics);

    // Triumphal Roman Archway (walk through)
    const archSpec = propById.arch!;
    const archGroup = new THREE.Group();
    archGroup.position.set(archSpec.center.x, 0, archSpec.center.z);
    [-1.45, 1.45].forEach((ax) => {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 2.2, 0.95)), stoneMarbleMat);
      pier.position.set(ax, 1.1, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      const plinthBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.24, 1.1)), stoneTileMat);
      plinthBase.position.set(ax, 0.12, 0);
      archGroup.add(pier, plinthBase);
    });
    const archSpan = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.45, 0.34, 12, 24, Math.PI)),
      stoneMarbleMat
    );
    archSpan.position.set(0, 2.05, 0);
    archSpan.castShadow = true;
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.32, 1.05)), stoneTileMat);
    lintel.position.set(0, 3.45, 0);
    lintel.castShadow = true;
    archGroup.add(archSpan, lintel);
    registerClickableProp(archGroup, 'arch');
    root.add(archGroup);

    // Pair of Fluted Marble Columns
    const colSpec = propById.column!;
    [colSpec.center.x, -colSpec.center.x].forEach((cx, idx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, colSpec.center.z);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.24, 0.9)), stoneMarbleMat);
      base.position.y = 0.12;
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.38, idx === 0 ? 2.5 : 1.75, 16)),
        stoneMarbleMat
      );
      shaft.position.y = idx === 0 ? 1.45 : 1.1;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.22, 0.86)), stoneTileMat);
      cap.position.y = idx === 0 ? 2.75 : 2.02;
      cg.add(base, shaft, cap);
      registerClickableProp(cg, 'column');
      root.add(cg);
    });

    // Stepped Marble Plinth (jump onto y=0.78)
    const pSpec = propById.plinth!;
    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(pSpec.center.x, 0, pSpec.center.z);
    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.38, 2.45)), stoneTileMat);
    step1.position.y = 0.19;
    step1.castShadow = true;
    step1.receiveShadow = true;
    const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.4, 1.95)), stoneMarbleMat);
    step2.position.y = 0.58;
    step2.castShadow = true;
    step2.receiveShadow = true;
    plinthGroup.add(step1, step2);
    registerClickableProp(plinthGroup, 'plinth');
    root.add(plinthGroup);

    // Ancient Terracotta Amphora Urn (LatheGeometry)
    const uSpec = propById.urn!;
    const urnGroup = new THREE.Group();
    urnGroup.position.set(uSpec.center.x, 0, uSpec.center.z);
    const lathePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.42, 0.45),
      new THREE.Vector2(0.2, 0.82),
      new THREE.Vector2(0.28, 1.02),
      new THREE.Vector2(0.22, 1.02),
    ];
    const urnMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(lathePts, 20)), terracottaMat);
    urnMesh.castShadow = true;
    urnGroup.add(urnMesh);
    registerClickableProp(urnGroup, 'urn');
    root.add(urnGroup);

    [
      [-5.8, -5.2],
      [5.8, -5.2],
      [-5.8, 5.2],
      [5.8, 5.2],
    ].forEach(([tx, tz]) => addVinylTree(tx, tz, 1.05, true));
  }

  // =========================================================================
  // 7. STARLIGHT ROOFTOP OBSERVATORY (B2)
  // =========================================================================
  if (locationId === 'observatory') {
    // Rooftop Parapet Perimeter
    const pSpec = propById.parapet!;
    const parapetGroup = new THREE.Group();
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(playableW, 0.72, 0.4)), stoneTileMat);
    nWall.position.set(0, 0.36, loc.bounds.minZ - 0.3);
    const sWall = nWall.clone();
    sWall.position.z = loc.bounds.maxZ + 0.3;
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.72, playableD)), stoneTileMat);
    wWall.position.set(loc.bounds.minX - 0.3, 0.36, 0);
    const eWall = wWall.clone();
    eWall.position.x = loc.bounds.maxX + 0.3;
    parapetGroup.add(nWall, sWall, wWall, eWall);
    registerClickableProp(parapetGroup, 'parapet');
    root.add(parapetGroup);

    // Stargazing Circular Rug
    const starRug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.4, 32)), mats.loungeBookNavyMat);
    starRug.rotation.x = -Math.PI / 2;
    starRug.position.set(0.5, 0.012, 0.6);
    root.add(starRug);

    // Observatory Dome
    const dSpec = propById.dome!;
    const domeGroup = new THREE.Group();
    domeGroup.position.set(dSpec.center.x, 0, dSpec.center.z);
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.62, 1.7, 1.35, 28)), mats.podiumWhite);
    drum.position.y = 0.675;
    drum.castShadow = true;
    const trimCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.64, 0.08, 10, 28)), mats.brassGold);
    trimCollar.rotation.x = Math.PI / 2;
    trimCollar.position.y = 1.35;
    const hemisphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.62, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      domeNavyMat
    );
    hemisphere.position.y = 1.35;
    hemisphere.castShadow = true;
    const slitShutter = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.655, 12, 12, Math.PI * 0.42, 0.28, 0.14, Math.PI * 0.4)),
      mats.brassGold
    );
    slitShutter.position.y = 1.35;
    const domeFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), mats.brassGold);
    domeFinial.position.y = 3.01;
    domeGroup.add(drum, trimCollar, hemisphere, slitShutter, domeFinial);
    registerClickableProp(domeGroup, 'dome');
    root.add(domeGroup);

    // Brass Telescope on Tripod (unified hub + coaxial tilted barrel)
    const telSpec = propById.telescope!;
    const telGroup = new THREE.Group();
    telGroup.position.set(telSpec.center.x, 0, telSpec.center.z);
    const hubY = 1.14;
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.048, 1.24, 10));
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((ang) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(0, hubY, 0);
      legPivot.rotation.y = ang;
      const legTilt = new THREE.Group();
      legTilt.rotation.x = 0.34;
      const leg = new THREE.Mesh(legGeo, mats.woodDark);
      leg.position.y = -0.61;
      leg.castShadow = true;
      legTilt.add(leg);
      legPivot.add(legTilt);
      telGroup.add(legPivot);
    });
    const mountHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.2, 14)), mats.brassGold);
    mountHead.position.y = hubY + 0.05;
    const yoke = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 12)), mats.brassGold);
    yoke.position.y = hubY + 0.2;

    const barrelPivot = new THREE.Group();
    barrelPivot.position.set(0, hubY + 0.3, 0);
    barrelPivot.rotation.x = 0.46;
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.082, 1.18, 16)), mats.brassGold);
    barrel.rotation.x = Math.PI / 2;
    barrel.castShadow = true;
    const dewShield = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.142, 0.132, 0.24, 16)), mats.brassGold);
    dewShield.rotation.x = Math.PI / 2;
    dewShield.position.z = -0.64;
    const lens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.12, 16)), mats.glassSky);
    lens.rotation.y = Math.PI;
    lens.position.z = -0.761;
    const eyepiece = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.058, 0.22, 12)), mats.woodDark);
    eyepiece.rotation.x = Math.PI / 2;
    eyepiece.position.z = 0.66;
    barrelPivot.add(barrel, dewShield, lens, eyepiece);

    telGroup.add(mountHead, yoke, barrelPivot);
    registerClickableProp(telGroup, 'telescope');
    root.add(telGroup);

    // Glowing Starlight Lantern
    const slSpec = propById['star-lantern']!;
    const slGroup = new THREE.Group();
    slGroup.position.set(slSpec.center.x, 0, slSpec.center.z);
    const slPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.55, 14)), stoneTileMat);
    slPedestal.position.y = 0.275;
    const slGlow = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), warmLampGlowMat);
    slGlow.position.y = 0.92;
    lanternGlows.push(slGlow);
    slGroup.add(slPedestal, slGlow);
    registerClickableProp(slGroup, 'star-lantern');
    root.add(slGroup);

    // Twinkling Sky Stars overhead
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.08, 0));
    const starCoords: [number, number, number][] = [
      [-6.5, 5.2, -7.2],
      [-2.2, 6.1, -8.5],
      [2.8, 5.6, -7.8],
      [6.4, 4.9, -6.5],
      [-5.1, 4.8, 4.6],
      [5.5, 5.4, 3.8],
      [0.4, 6.6, -6.4],
    ];
    starCoords.forEach(([sx, sy, sz]) => {
      const star = new THREE.Mesh(starGeo, starGlowMat);
      star.position.set(sx, sy, sz);
      star.userData.baseY = sy;
      starTwinkles.push(star);
      root.add(star);
    });
  }

  // =========================================================================
  // 8. CAT TOWN · GRAND OPEN WORLD (4-DISTRICT CONNECTED 3D CITY)
  // =========================================================================
  if (locationId === 'grand-world') {
    addLowBorderCurbs(mats.podiumWhite);

    const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.2, 44)), stoneTileMat);
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(0, 0.008, -0.4);
    plazaDisc.receiveShadow = true;
    root.add(plazaDisc);

    // Connecting wide stone boulevards linking all 5 districts
    const avenueEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(56.0, 2.8)), stoneTileMat);
    avenueEW.rotation.x = -Math.PI / 2;
    avenueEW.position.set(0, 0.006, -0.4);
    avenueEW.receiveShadow = true;
    const avenueNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 44.0)), stoneTileMat);
    avenueNS.rotation.x = -Math.PI / 2;
    avenueNS.position.set(0, 0.006, -1.0);
    avenueNS.receiveShadow = true;
    // Secondary north promenade linking Clocktower <-> Library <-> Arch <-> Bakery
    const northPromenade = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46.0, 2.6)), stoneTileMat);
    northPromenade.rotation.x = -Math.PI / 2;
    northPromenade.position.set(-1.5, 0.006, -12.4);
    northPromenade.receiveShadow = true;
    root.add(avenueEW, avenueNS, northPromenade);

    // District 2: Cozy Cat Café & Bakery Wooden Terrace Deck (West Wing)
    const cafeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.6, 0.05, 16.4)), mats.woodWarm);
    cafeDeck.position.set(-16.6, 0.025, -2.4);
    cafeDeck.receiveShadow = true;
    root.add(cafeDeck);

    // District 3: Sunny Park Meadow Lawn (East / Southeast Wing)
    const parkLawn = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(22.0, 20.0)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xbbe8cd, roughness: 0.92, metalness: 0.01 }))
    );
    parkLawn.rotation.x = -Math.PI / 2;
    parkLawn.position.set(16.8, 0.007, 9.6);
    parkLawn.receiveShadow = true;
    root.add(parkLawn);

    // District 4: Harbor & Market Row Cobble Quayside + Sparkling Harbor Water
    const harborCobble = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34.0, 9.4)), stoneTileMat);
    harborCobble.rotation.x = -Math.PI / 2;
    harborCobble.position.set(-10.5, 0.007, 16.8);
    harborCobble.receiveShadow = true;
    const quayEdgeWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.2, 0.42, 0.52)), stoneMarbleMat);
    quayEdgeWall.position.set(-11.0, 0.21, 21.4);
    quayEdgeWall.castShadow = true;
    quayEdgeWall.receiveShadow = true;
    const harborWater = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(38.0, 12.0)),
      fountainWaterMat
    );
    harborWater.rotation.x = -Math.PI / 2;
    harborWater.position.set(-11.0, -0.04, 27.6);
    root.add(harborCobble, quayEdgeWall, harborWater);

    // Two colorful toy sailboats moored off the harbor quay
    [
      [-21.5, 24.4, 0.22],
      [-12.0, 25.6, -0.35],
    ].forEach(([bx, bz, rot], idx) => {
      const boat = new THREE.Group();
      boat.position.set(bx, 0.02, bz);
      boat.rotation.y = rot;
      const hull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.75, 0.34, 0.72)),
        idx === 0 ? mats.woodWarm : awningCoralMat
      );
      hull.position.y = 0.14;
      hull.castShadow = true;
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 1.8, 8)), mats.woodDark);
      mast.position.y = 1.05;
      const sail = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.62, 1.35, 3)),
        idx === 0 ? mats.creamPorcelain : mats.mintPrimary
      );
      sail.position.set(0.18, 1.12, 0);
      sail.scale.set(0.15, 1, 1);
      boat.add(hull, mast, sail);
      root.add(boat);
    });

    // District 5: Library & Clocktower Mosaic Terrace (North / Northeast Wing)
    const ruinsTerraceMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xede2cf, roughness: 0.88, metalness: 0.02 })
    );
    const ruinsTerrace = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(7.0, 40)), ruinsTerraceMat);
    ruinsTerrace.rotation.x = -Math.PI / 2;
    ruinsTerrace.position.set(9.8, 0.009, -5.6);
    ruinsTerrace.receiveShadow = true;
    const libraryForecourt = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(30.0, 12.0)), stoneTileMat);
    libraryForecourt.rotation.x = -Math.PI / 2;
    libraryForecourt.position.set(6.5, 0.008, -16.8);
    libraryForecourt.receiveShadow = true;
    root.add(ruinsTerrace, libraryForecourt);

    // Boulevard Roadway & Zebra Crosswalk (spans whole city width at z = 11.4)
    const roadMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, metalness: 0.03 })
    );
    const roadStrip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(54.0, 3.1)), roadMat);
    roadStrip.rotation.x = -Math.PI / 2;
    roadStrip.position.set(0, 0.008, 11.4);
    roadStrip.receiveShadow = true;
    root.add(roadStrip);

    const cwSpec = propById.crosswalk!;
    const cwGroup = new THREE.Group();
    cwGroup.position.set(cwSpec.center.x, 0.015, cwSpec.center.z);
    for (let i = -3; i <= 3; i++) {
      const stripe = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 2.35)), mats.podiumWhite);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(i * 0.78, 0, 0);
      cwGroup.add(stripe);
    }
    registerClickableProp(cwGroup, 'crosswalk');
    root.add(cwGroup);

    // Boulevard Streetlamps (matching cylinder colliders)
    const lampCoords: [number, number, boolean][] = [
      [propById.streetlamp!.center.x, propById.streetlamp!.center.z, true],
      [4.8, 10.6, false],
      [-13.5, 10.6, false],
      [13.5, 10.6, false],
    ];
    lampCoords.forEach(([lx, lz, interactive]) => {
      const sg = new THREE.Group();
      sg.position.set(lx, 0, lz);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 0.45, 12)), mats.glassesMetal);
      base.position.y = 0.225;
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 2.75, 12)), mats.glassesMetal);
      pole.position.y = 1.6;
      pole.castShadow = true;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.07, 0.07)), mats.glassesMetal);
      arm.position.set(0.24, 2.9, 0);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), warmLampGlowMat);
      bulb.position.set(0.45, 2.78, 0);
      lanternGlows.push(bulb);
      sg.add(base, pole, arm, bulb);
      if (interactive) registerClickableProp(sg, 'streetlamp');
      root.add(sg);
    });

    // --- District 1: Central Fountain, Plaza Bench & Lantern ---
    const fSpec = propById.fountain!;
    const fGroup = new THREE.Group();
    fGroup.position.set(fSpec.center.x, 0, fSpec.center.z);
    const fRim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.78, 1.92, 0.44, 28)), mats.podiumWhite);
    fRim.position.y = 0.22;
    fRim.castShadow = true;
    fRim.receiveShadow = true;
    const fRimCap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.76, 0.11, 10, 28)), mats.creamPorcelain);
    fRimCap.rotation.x = Math.PI / 2;
    fRimCap.position.y = 0.44;
    const fWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.56, 1.56, 0.32, 28)), fountainWaterMat);
    fWater.position.y = 0.29;
    fountainWaterRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.55, 0.66, 28)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }))
    );
    fountainWaterRing.rotation.x = -Math.PI / 2;
    fountainWaterRing.position.y = 0.465;
    const fPillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 1.15, 20)), mats.podiumWhite);
    fPillar.position.y = 0.75;
    fPillar.castShadow = true;
    const fUpperBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.36, 0.3, 24)), mats.mintPrimary);
    fUpperBowl.position.y = 1.24;
    fUpperBowl.castShadow = true;
    const fJet = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.54, 16)), fountainWaterMat);
    fJet.position.y = 1.62;
    fJet.rotation.x = Math.PI;
    fGroup.add(fRim, fRimCap, fWater, fountainWaterRing, fPillar, fUpperBowl, fJet);
    registerClickableProp(fGroup, 'fountain');
    root.add(fGroup);

    const pbSpec = propById['plaza-bench']!;
    const pbGroup = new THREE.Group();
    pbGroup.position.set(pbSpec.center.x, 0, pbSpec.center.z);
    pbGroup.rotation.y = Math.PI / 2;
    const pbSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.66)), mats.woodWarm);
    pbSeat.position.y = 0.48;
    pbSeat.castShadow = true;
    const pbBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.44, 0.12)), mats.woodDark);
    pbBack.position.set(0, 0.76, -0.26);
    pbBack.castShadow = true;
    [-0.78, 0.78].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.48, 0.6)), mats.glassesMetal);
      leg.position.set(lx, 0.24, 0);
      pbGroup.add(leg);
    });
    pbGroup.add(pbSeat, pbBack);
    registerClickableProp(pbGroup, 'plaza-bench');
    root.add(pbGroup);

    const lanSpec = propById.lantern!;
    const lanGroup = new THREE.Group();
    lanGroup.position.set(lanSpec.center.x, 0, lanSpec.center.z);
    const lBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.45, 14)), mats.glassesMetal);
    lBase.position.y = 0.225;
    const lPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.75, 12)), mats.glassesMetal);
    lPole.position.y = 1.25;
    lPole.castShadow = true;
    const lGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 16, 14)), warmLampGlowMat);
    lGlobe.position.y = 2.25;
    const lCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.22, 14)), mats.mintEdge);
    lCap.position.y = 2.5;
    lanternGlows.push(lGlobe);
    lanGroup.add(lBase, lPole, lGlobe, lCap);
    registerClickableProp(lanGroup, 'lantern');
    root.add(lanGroup);

    // Community City Noticeboard (Fountain Plaza NE corner)
    const nbSpec = propById.noticeboard;
    if (nbSpec) {
      const nbGroup = new THREE.Group();
      nbGroup.position.set(nbSpec.center.x, 0, nbSpec.center.z);
      [-0.85, 0.85].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.075, 1.9, 10)), mats.woodDark);
        post.position.set(px, 0.95, 0);
        post.castShadow = true;
        nbGroup.add(post);
      });
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 1.15, 0.14)), mats.woodWarm);
      frame.position.set(0, 1.38, 0);
      frame.castShadow = true;
      const cork = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.92, 0.16)), mats.creamPorcelain);
      cork.position.set(0, 1.38, 0.01);
      const headerRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.16, 0.36)), mats.mintEdge);
      headerRoof.position.set(0, 2.02, 0);
      [
        [-0.48, 1.5, awningCoralMat],
        [0.02, 1.44, mats.mintPrimary],
        [0.5, 1.48, mats.brassGold],
      ].forEach(([cx, cy, cMat]) => {
        const card = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.36, 0.38, 0.03)),
          cMat as THREE.Material
        );
        card.position.set(cx as number, cy as number, 0.09);
        nbGroup.add(card);
      });
      nbGroup.add(frame, cork, headerRoof);
      registerClickableProp(nbGroup, 'noticeboard');
      root.add(nbGroup);
    }

    // --- District 2: Cat Café & Bakery Props (Bakery Building, Kiosk, Espresso Counter, Table, Bistro Table, Sofa, Umbrella) ---
    const bkSpec = propById.bakery;
    if (bkSpec) {
      const bkGroup = new THREE.Group();
      bkGroup.position.set(bkSpec.center.x, 0, bkSpec.center.z);
      const bkBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 3.2, 3.8)), mats.creamPorcelain);
      bkBody.position.y = 1.6;
      bkBody.castShadow = true;
      bkBody.receiveShadow = true;
      const bkRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.0, 1.5, 4)), terracottaMat);
      bkRoof.position.y = 3.95;
      bkRoof.rotation.y = Math.PI / 4;
      bkRoof.castShadow = true;
      const bkDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.75, 0.12)), mats.woodDark);
      bkDoor.position.set(-1.35, 0.875, 1.91);
      const bkWindow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.35, 1.25, 0.1)), mats.glassSky);
      bkWindow.position.set(0.85, 1.45, 1.91);
      const bkShelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.16, 0.56)), mats.woodWarm);
      bkShelf.position.set(0.85, 0.78, 2.12);
      const bkSign = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.09, 10, 18)), mats.brassGold);
      bkSign.position.set(0, 3.35, 1.95);
      for (let i = 0; i < 6; i++) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.75, 0.1, 1.15)),
          i % 2 === 0 ? mats.mintPrimary : mats.creamPorcelain
        );
        stripe.position.set(-1.85 + i * 0.75, 2.55, 2.25);
        stripe.rotation.x = 0.28;
        bkGroup.add(stripe);
      }
      bkGroup.add(bkBody, bkRoof, bkDoor, bkWindow, bkShelf, bkSign);
      registerClickableProp(bkGroup, 'bakery');
      root.add(bkGroup);
    }
    const kioskSpec = propById.cafe!;
    const cafeBuilding = new THREE.Group();
    cafeBuilding.position.set(kioskSpec.center.x, 0, kioskSpec.center.z);
    const kioskBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 2.55, 1.7)), mats.creamPorcelain);
    kioskBody.position.y = 1.275;
    kioskBody.castShadow = true;
    const kioskRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.25, 0.2, 1.9)), mats.mintEdge);
    kioskRoof.position.y = 2.6;
    const kioskWindow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.0, 0.08)), mats.glassSky);
    kioskWindow.position.set(0, 1.5, 0.86);
    const counterLedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.12, 0.46)), mats.woodDark);
    counterLedge.position.set(0, 0.96, 0.95);
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.66, 0.12, 1.48)),
        i % 2 === 0 ? awningCoralMat : mats.creamPorcelain
      );
      stripe.position.set(-1.65 + i * 0.66, 2.35, 1.25);
      stripe.rotation.x = 0.28;
      stripe.castShadow = true;
      cafeBuilding.add(stripe);
    }
    cafeBuilding.add(kioskBody, kioskRoof, kioskWindow, counterLedge);
    registerClickableProp(cafeBuilding, 'cafe');
    root.add(cafeBuilding);

    // Interactive Café Espresso & Pastry Order Counter
    const ccSpec = propById['cafe-counter'];
    if (ccSpec) {
      const ccGroup = new THREE.Group();
      ccGroup.position.set(ccSpec.center.x, 0, ccSpec.center.z);
      const ccBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.88, 1.15)), mats.woodWarm);
      ccBody.position.y = 0.44;
      ccBody.castShadow = true;
      const ccTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.74, 0.1, 1.28)), mats.creamPorcelain);
      ccTop.position.y = ccSpec.topSurfaceY - 0.05;
      ccTop.castShadow = true;
      const espressoBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.48, 0.42)), mats.glassesMetal);
      espressoBody.position.set(-0.65, ccSpec.topSurfaceY + 0.24, -0.1);
      espressoBody.castShadow = true;
      const clocheBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 18)), mats.woodDark);
      clocheBase.position.set(0.35, ccSpec.topSurfaceY + 0.03, 0.05);
      const croissant = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.05, 8, 14, Math.PI * 1.25)), mats.brassGold);
      croissant.position.set(0.35, ccSpec.topSurfaceY + 0.12, 0.05);
      croissant.rotation.x = Math.PI / 2;
      const orderMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 14)), mats.mintPrimary);
      orderMug.position.set(-0.08, ccSpec.topSurfaceY + 0.09, 0.24);
      const orderWisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 8)), mats.steamWispMat);
      orderWisp.position.set(-0.08, ccSpec.topSurfaceY + 0.28, 0.24);
      orderWisp.userData.baseY = ccSpec.topSurfaceY + 0.28;
      steamWisps.push(orderWisp);
      ccGroup.add(ccBody, ccTop, espressoBody, clocheBase, croissant, orderMug, orderWisp);
      registerClickableProp(ccGroup, 'cafe-counter');
      root.add(ccGroup);
    }

    const tSpec = propById['cafe-table']!;
    const tableGroup = new THREE.Group();
    tableGroup.position.set(tSpec.center.x, 0, tSpec.center.z);
    const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.12, 1.32)), mats.mintPrimary);
    tTop.position.y = tSpec.topSurfaceY - 0.06;
    tTop.castShadow = true;
    tableGroup.add(tTop);
    const tLegGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, tSpec.topSurfaceY - 0.1, 12));
    [
      [-0.7, -0.5],
      [0.7, -0.5],
      [-0.7, 0.5],
      [0.7, 0.5],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(tLegGeo, mats.mintEdge);
      leg.position.set(lx, (tSpec.topSurfaceY - 0.1) / 2, lz);
      tableGroup.add(leg);
    });
    [
      { x: 0.28, z: 0.18, mat: mats.coralToy },
      { x: 0.45, z: -0.22, mat: mats.creamPorcelain },
    ].forEach((m) => {
      const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.08, 0.17, 14)), m.mat);
      mug.position.set(m.x, tSpec.topSurfaceY + 0.085, m.z);
      const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), mats.steamWispMat);
      wisp.position.set(m.x, tSpec.topSurfaceY + 0.26, m.z);
      wisp.userData.baseY = tSpec.topSurfaceY + 0.26;
      steamWisps.push(wisp);
      tableGroup.add(mug, wisp);
    });
    [-1.12, 1.12].forEach((cx) => {
      const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.22, 0.48, 14)), mats.woodDark);
      stool.position.set(cx, 0.24, 0.05);
      tableGroup.add(stool);
    });
    registerClickableProp(tableGroup, 'cafe-table');
    root.add(tableGroup);

    // Terrace Round Bistro Table
    const btSpec = propById['bistro-table'];
    if (btSpec) {
      const btGroup = new THREE.Group();
      btGroup.position.set(btSpec.center.x, 0, btSpec.center.z);
      const btBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 16)), mats.glassesMetal);
      btBase.position.y = 0.04;
      const btStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.07, btSpec.topSurfaceY - 0.08, 12)), mats.glassesMetal);
      btStem.position.y = btSpec.topSurfaceY / 2;
      const btTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.09, 24)), mats.creamPorcelain);
      btTop.position.y = btSpec.topSurfaceY - 0.045;
      btTop.castShadow = true;
      const btCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.075, 0.16, 12)), mats.mintPrimary);
      btCup.position.set(0.18, btSpec.topSurfaceY + 0.08, 0.1);
      [-0.95, 0.95].forEach((cz) => {
        const chair = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.22, 0.48, 14)), mats.woodWarm);
        chair.position.set(0, 0.24, cz);
        btGroup.add(chair);
      });
      btGroup.add(btBase, btStem, btTop, btCup);
      registerClickableProp(btGroup, 'bistro-table');
      root.add(btGroup);
    }

    const sSpec = propById.sofa!;
    const sofaGroup = new THREE.Group();
    sofaGroup.position.set(sSpec.center.x, 0, sSpec.center.z);
    const sofaBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.44, 0.96)), mats.mintPrimary);
    sofaBase.position.y = 0.28;
    sofaBase.castShadow = true;
    const sofaBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.88, 0.26)), mats.mintEdge);
    sofaBack.position.set(0, 0.62, -0.35);
    sofaBack.castShadow = true;
    const sofaSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.16, 0.72)), mats.loungeSofaSageMat);
    sofaSeat.position.set(0, 0.52, 0.08);
    [-0.96, 0.96].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.66, 0.96)), mats.mintEdge);
      arm.position.set(ax, 0.38, 0);
      sofaGroup.add(arm);
    });
    sofaGroup.add(sofaBase, sofaBack, sofaSeat);
    registerClickableProp(sofaGroup, 'sofa');
    root.add(sofaGroup);

    const uSpec = propById.umbrella!;
    const umbGroup = new THREE.Group();
    umbGroup.position.set(uSpec.center.x, 0, uSpec.center.z);
    const uBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 18)), mats.podiumWhite);
    uBase.position.y = 0.07;
    const uPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.35, 12)), mats.woodDark);
    uPole.position.y = 1.2;
    const uCanopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.55, 0.62, 10)), awningCoralMat);
    uCanopy.position.y = 2.38;
    uCanopy.castShadow = true;
    const uFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 12, 10)), mats.brassGold);
    uFinial.position.y = 2.72;
    umbGroup.add(uBase, uPole, uCanopy, uFinial);
    registerClickableProp(umbGroup, 'umbrella');
    root.add(umbGroup);

    // --- District 3: Sunny Park & Tunnel Props (Bench, Tunnel, Box, Ball, Pergola) ---
    const bSpec = propById.bench!;
    const benchGroup = new THREE.Group();
    benchGroup.position.set(bSpec.center.x, 0, bSpec.center.z);
    const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.12, 0.68)), mats.woodWarm);
    benchSeat.position.y = 0.5;
    benchSeat.castShadow = true;
    const benchBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.92, 0.46, 0.12)), mats.woodDark);
    benchBack.position.set(0, 0.78, -0.28);
    [-0.78, 0.78].forEach((bx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.5, 0.6)), mats.woodDark);
      leg.position.set(bx, 0.25, 0);
      benchGroup.add(leg);
    });
    benchGroup.add(benchSeat, benchBack);
    registerClickableProp(benchGroup, 'bench');
    root.add(benchGroup);

    const tunSpec = propById.tunnel!;
    const tunnelGroup = new THREE.Group();
    tunnelGroup.position.set(tunSpec.center.x, 0, tunSpec.center.z);
    const tr = TUNNEL_DIMENSIONS.archRadius;
    const twH = TUNNEL_DIMENSIONS.wallHeight;
    const tlen = TUNNEL_DIMENSIONS.length + 0.35;
    const tArch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(tr, tr, tlen, 28, 1, true, 0, Math.PI)),
      mats.mintTunnelArch
    );
    tArch.rotation.z = Math.PI / 2;
    tArch.rotation.y = Math.PI / 2;
    tArch.position.y = twH;
    const tWallGeo = trackGeo(new THREE.BoxGeometry(tlen, twH, 0.1));
    const tWallN = new THREE.Mesh(tWallGeo, mats.mintPrimary);
    tWallN.position.set(0, twH / 2, -tr);
    tWallN.castShadow = true;
    const tWallS = tWallN.clone();
    tWallS.position.z = tr;
    const tCollarGeo = trackGeo(new THREE.TorusGeometry(tr, 0.08, 12, 28, Math.PI));
    [-tlen / 2, tlen / 2].forEach((rx) => {
      const collar = new THREE.Mesh(tCollarGeo, mats.mintEdge);
      collar.rotation.y = Math.PI / 2;
      collar.position.set(rx, twH, 0);
      tunnelGroup.add(collar);
    });
    tunnelGroup.add(tArch, tWallN, tWallS);
    registerClickableProp(tunnelGroup, 'tunnel');
    root.add(tunnelGroup);

    const boxSpec = propById.box!;
    const boxGroup = new THREE.Group();
    boxGroup.position.set(boxSpec.center.x, 0, boxSpec.center.z);
    const bxW = 1.48;
    const bxH = 0.74;
    const bxD = 1.34;
    const wT = 0.06;
    const bFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bxW, wT, bxD)), mats.mintPrimary);
    bFloor.position.y = wT / 2;
    const bFront = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bxW, bxH, wT)), mats.mintPrimary);
    bFront.position.set(0, bxH / 2, bxD / 2 - wT / 2);
    bFront.castShadow = true;
    const bBack = bFront.clone();
    bBack.position.z = -bxD / 2 + wT / 2;
    const bLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(wT, bxH, bxD - wT * 2)), mats.mintEdge);
    bLeft.position.set(-bxW / 2 + wT / 2, bxH / 2, 0);
    const bRight = bLeft.clone();
    bRight.position.x = bxW / 2 - wT / 2;
    boxGroup.add(bFloor, bFront, bBack, bLeft, bRight);
    registerClickableProp(boxGroup, 'box');
    root.add(boxGroup);

    const ballSpec = propById.ball!;
    coralBallMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 20, 16)), mats.coralToy);
    coralBallMesh.position.set(ballSpec.center.x, 0.28, ballSpec.center.z);
    coralBallMesh.castShadow = true;
    registerClickableProp(coralBallMesh, 'ball');
    root.add(coralBallMesh);

    const parkPergolaSpec = propById.park;
    if (parkPergolaSpec) {
      const pg = new THREE.Group();
      pg.position.set(parkPergolaSpec.center.x, 0, parkPergolaSpec.center.z);
      const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.03, 2.5)), awningCoralMat);
      rug.position.y = 0.025;
      pg.add(rug);
      const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.35, 12));
      [
        [-1.55, -1.55],
        [1.55, -1.55],
        [-1.55, 1.55],
        [1.55, 1.55],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(postGeo, mats.woodWarm);
        post.position.set(px, 1.175, pz);
        post.castShadow = true;
        pg.add(post);
      });
      const beamGeo = trackGeo(new THREE.BoxGeometry(3.45, 0.12, 0.14));
      for (let b = -1.2; b <= 1.21; b += 0.8) {
        const beam = new THREE.Mesh(beamGeo, mats.woodDark);
        beam.position.set(0, 2.36, b);
        beam.castShadow = true;
        pg.add(beam);
      }
      registerClickableProp(pg, 'park');
      root.add(pg);
    }

    // --- District 4: Arch & Promenade Props (Arch, Columns, Plinth, Urn, Postbox, Crate, Ramp) ---
    const archSpec = propById.arch!;
    const archGroup = new THREE.Group();
    archGroup.position.set(archSpec.center.x, 0, archSpec.center.z);
    [-1.45, 1.45].forEach((ax) => {
      const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 2.2, 0.95)), stoneMarbleMat);
      pier.position.set(ax, 1.1, 0);
      pier.castShadow = true;
      const plinthBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.24, 1.1)), stoneTileMat);
      plinthBase.position.set(ax, 0.12, 0);
      archGroup.add(pier, plinthBase);
    });
    const archSpan = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.45, 0.34, 12, 24, Math.PI)),
      stoneMarbleMat
    );
    archSpan.position.set(0, 2.05, 0);
    archSpan.castShadow = true;
    const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.32, 1.05)), stoneTileMat);
    lintel.position.set(0, 3.45, 0);
    lintel.castShadow = true;
    archGroup.add(archSpan, lintel);
    registerClickableProp(archGroup, 'arch');
    root.add(archGroup);

    const colSpec = propById.column!;
    [colSpec.center.x, colSpec.center.x + 6.8].forEach((cx, idx) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, colSpec.center.z);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.24, 0.9)), stoneMarbleMat);
      base.position.y = 0.12;
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.38, idx === 0 ? 2.5 : 1.75, 16)),
        stoneMarbleMat
      );
      shaft.position.y = idx === 0 ? 1.45 : 1.1;
      shaft.castShadow = true;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.22, 0.86)), stoneTileMat);
      cap.position.y = idx === 0 ? 2.75 : 2.02;
      cg.add(base, shaft, cap);
      registerClickableProp(cg, 'column');
      root.add(cg);
    });

    const pSpec = propById.plinth!;
    const plinthGroup = new THREE.Group();
    plinthGroup.position.set(pSpec.center.x, 0, pSpec.center.z);
    const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.45, 0.38, 2.45)), stoneTileMat);
    step1.position.y = 0.19;
    step1.castShadow = true;
    step1.receiveShadow = true;
    const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.95, 0.4, 1.95)), stoneMarbleMat);
    step2.position.y = 0.58;
    step2.castShadow = true;
    step2.receiveShadow = true;
    plinthGroup.add(step1, step2);
    registerClickableProp(plinthGroup, 'plinth');
    root.add(plinthGroup);

    const urnSpec = propById.urn!;
    const urnGroup = new THREE.Group();
    urnGroup.position.set(urnSpec.center.x, 0, urnSpec.center.z);
    const lathePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.42, 0.45),
      new THREE.Vector2(0.2, 0.82),
      new THREE.Vector2(0.28, 1.02),
      new THREE.Vector2(0.22, 1.02),
    ];
    const urnMesh = new THREE.Mesh(trackGeo(new THREE.LatheGeometry(lathePts, 20)), terracottaMat);
    urnMesh.castShadow = true;
    urnGroup.add(urnMesh);
    registerClickableProp(urnGroup, 'urn');
    root.add(urnGroup);

    const poBoxSpec = propById.postbox!;
    const postbox = new THREE.Group();
    postbox.position.set(poBoxSpec.center.x, 0, poBoxSpec.center.z);
    const pbStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 1.18, 16)), postRedMat);
    pbStand.position.y = 0.59;
    pbStand.castShadow = true;
    const pbCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      postRedMat
    );
    pbCap.position.y = 1.18;
    const pbSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.08, 0.08)), mats.eyeDark);
    pbSlot.position.set(0, 0.95, 0.3);
    const pbPlaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.05)), mats.brassGold);
    pbPlaque.position.set(0, 0.65, 0.31);
    postbox.add(pbStand, pbCap, pbSlot, pbPlaque);
    registerClickableProp(postbox, 'postbox');
    root.add(postbox);

    const cSpec = propById.crate!;
    const crateGroup = new THREE.Group();
    crateGroup.position.set(cSpec.center.x, 0, cSpec.center.z);
    const mainCrate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.95, 1.65)), mats.woodWarm);
    mainCrate.position.y = 0.475;
    mainCrate.castShadow = true;
    mainCrate.receiveShadow = true;
    const crateRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.12, 1.72)), mats.woodDark);
    crateRim.position.y = 0.9;
    crateGroup.add(mainCrate, crateRim);
    registerClickableProp(crateGroup, 'crate');
    root.add(crateGroup);

    const rSpec = propById.ramp!;
    const rampGroup = new THREE.Group();
    rampGroup.position.set(rSpec.center.x, 0, rSpec.center.z);
    const rampBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.12, 1.22)), mats.mintPrimary);
    rampBoard.position.set(0, 0.47, 0);
    rampBoard.rotation.z = -0.355;
    rampBoard.castShadow = true;
    [-0.56, 0.56].forEach((rz) => {
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.16, 0.08)), mats.mintEdge);
      rail.position.set(0, 0.54, rz);
      rail.rotation.z = -0.355;
      rampGroup.add(rail);
    });
    rampGroup.add(rampBoard);
    registerClickableProp(rampGroup, 'ramp');
    root.add(rampGroup);

    // --- District 4 Extras: Harbor Timber Pier & Market Stall ---
    const dockSpec = propById['harbor-dock'];
    if (dockSpec) {
      const dockGroup = new THREE.Group();
      dockGroup.position.set(dockSpec.center.x, 0, dockSpec.center.z);
      const deck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(dockSpec.halfExtents.hx * 2, 0.24, dockSpec.halfExtents.hz * 2)),
        mats.woodWarm
      );
      deck.position.y = 0.12;
      deck.receiveShadow = true;
      deck.castShadow = true;
      dockGroup.add(deck);
      for (let px = -3.8; px <= 3.81; px += 2.5) {
        const plankTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.26, dockSpec.halfExtents.hz * 2)), mats.woodDark);
        plankTrim.position.set(px, 0.12, 0);
        dockGroup.add(plankTrim);
      }
      registerClickableProp(dockGroup, 'harbor-dock');
      root.add(dockGroup);
    }
    [-24.2, -19.5, -14.8, -10.2].forEach((bx) => {
      const bollard = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.68, 12)), mats.woodDark);
      bollard.position.set(bx, 0.34, 20.6);
      bollard.castShadow = true;
      const bCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), mats.brassGold);
      bCap.position.set(bx, 0.7, 20.6);
      root.add(bollard, bCap);
    });

    const stallSpec = propById['market-stall'];
    if (stallSpec) {
      const stGroup = new THREE.Group();
      stGroup.position.set(stallSpec.center.x, 0, stallSpec.center.z);
      const stCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 0.92, 1.1)), mats.woodWarm);
      stCounter.position.y = 0.46;
      stCounter.castShadow = true;
      const stTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.68, 0.1, 1.24)), mats.creamPorcelain);
      stTop.position.y = 0.92;
      [
        [-1.65, -0.48],
        [1.65, -0.48],
        [-1.65, 0.48],
        [1.65, 0.48],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.065, 2.45, 8)), mats.woodDark);
        post.position.set(px, 1.225, pz);
        stGroup.add(post);
      });
      for (let i = 0; i < 6; i++) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.62, 0.12, 1.65)),
          i % 2 === 0 ? awningCoralMat : mats.creamPorcelain
        );
        stripe.position.set(-1.55 + i * 0.62, 2.48, 0);
        stripe.castShadow = true;
        stGroup.add(stripe);
      }
      const crateFish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.25, 0.55)), mats.mintPrimary);
      crateFish.position.set(-0.75, 1.09, 0);
      const crateFruit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 0.25, 0.55)), mats.coralToy);
      crateFruit.position.set(0.65, 1.09, 0);
      stGroup.add(stCounter, stTop, crateFish, crateFruit);
      registerClickableProp(stGroup, 'market-stall');
      root.add(stGroup);
    }

    // --- District 5 Extras: Grand Mint Clocktower, Public Library & Grammar Lectern ---
    const ctSpec = propById.clocktower;
    if (ctSpec) {
      const ctGroup = new THREE.Group();
      ctGroup.position.set(ctSpec.center.x, 0, ctSpec.center.z);
      const ctBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 1.2, 3.8)), stoneMarbleMat);
      ctBase.position.y = 0.6;
      ctBase.castShadow = true;
      const ctShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 4.4, 2.9)), mats.creamPorcelain);
      ctShaft.position.y = 3.4;
      ctShaft.castShadow = true;
      const ctTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.25, 0.3, 3.25)), mats.mintEdge);
      ctTrim.position.y = 5.65;
      const ctSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.35, 2.4, 4)), mats.mintPrimary);
      ctSpire.position.y = 6.95;
      ctSpire.rotation.y = Math.PI / 4;
      ctSpire.castShadow = true;
      const ctFinial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), mats.brassGold);
      ctFinial.position.y = 8.22;
      const ctDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.65, 0.16)), mats.woodDark);
      ctDoor.position.set(0, 0.825, 1.88);
      // Clock dials on Front & Side faces
      [
        [0, 4.75, 1.48, 0],
        [0, 4.75, -1.48, Math.PI],
        [1.48, 4.75, 0, Math.PI / 2],
        [-1.48, 4.75, 0, -Math.PI / 2],
      ].forEach(([dx, dy, dz, ry]) => {
        const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 22)), mats.podiumWhite);
        dial.position.set(dx, dy, dz);
        dial.rotation.x = Math.PI / 2;
        if (ry === Math.PI / 2 || ry === -Math.PI / 2) {
          dial.rotation.z = Math.PI / 2;
        }
        const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.06, 8, 22)), mats.brassGold);
        rim.position.set(dx, dy, dz);
        rim.rotation.y = ry;
        ctGroup.add(dial, rim);
      });
      ctGroup.add(ctBase, ctShaft, ctTrim, ctSpire, ctFinial, ctDoor);
      registerClickableProp(ctGroup, 'clocktower');
      root.add(ctGroup);
    }

    const libSpec = propById.library;
    if (libSpec) {
      const libGroup = new THREE.Group();
      libGroup.position.set(libSpec.center.x, 0, libSpec.center.z);
      const libBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 3.4, 4.1)), stoneMarbleMat);
      libBody.position.y = 1.7;
      libBody.castShadow = true;
      libBody.receiveShadow = true;
      const libRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.9, 0.45, 4.5)), mats.mintPrimary);
      libRoof.position.y = 3.6;
      libRoof.castShadow = true;
      const libPediment = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 1.15, 4)), stoneTileMat);
      libPediment.position.set(0, 4.2, 1.35);
      libPediment.rotation.y = Math.PI / 4;
      [-2.1, -0.9, 0.9, 2.1].forEach((cx) => {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 3.1, 14)), mats.creamPorcelain);
        col.position.set(cx, 1.55, 2.15);
        col.castShadow = true;
        libGroup.add(col);
      });
      const libDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 2.1, 0.14)), mats.woodDark);
      libDoor.position.set(0, 1.05, 2.02);
      libGroup.add(libBody, libRoof, libPediment, libDoor);
      registerClickableProp(libGroup, 'library');
      root.add(libGroup);
    }

    const lecSpec = propById.lectern;
    if (lecSpec) {
      const lecGroup = new THREE.Group();
      lecGroup.position.set(lecSpec.center.x, 0, lecSpec.center.z);
      const lecBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.42, 0.16, 14)), mats.woodDark);
      lecBase.position.y = 0.08;
      const lecStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.95, 12)), mats.woodWarm);
      lecStem.position.y = 0.6;
      lecStem.castShadow = true;
      const lecDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.08, 0.62)), mats.woodDark);
      lecDesk.position.set(0, 1.08, 0);
      lecDesk.rotation.x = 0.25;
      const lecBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.07, 0.4)), mats.creamPorcelain);
      lecBook.position.set(0, 1.15, 0.02);
      lecBook.rotation.x = 0.25;
      lecGroup.add(lecBase, lecStem, lecDesk, lecBook);
      registerClickableProp(lecGroup, 'lectern');
      root.add(lecGroup);
    }

    // --- Instanced Perimeter & District Trees (matching LOCATION_TREE_POSITIONS['grand-world']) ---
    const parkTrees: [number, number][] = [
      [-6.2, 6.2],
      [6.2, 6.2],
      [-6.2, -6.2],
      [4.2, -6.2],
      [-26.5, -13.5],
      [-25.8, 4.2],
      [-12.2, 8.2],
      [25.2, 3.2],
      [25.2, 16.8],
      [14.2, 18.4],
      [-26.2, 12.2],
    ];
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.22, 1.1, 12));
    const crown1Geo = trackGeo(new THREE.SphereGeometry(0.72, 14, 12));
    const crown2Geo = trackGeo(new THREE.SphereGeometry(0.52, 14, 12));
    const instTrunks = new THREE.InstancedMesh(trunkGeo, mats.woodDark, parkTrees.length);
    const instCrown1 = new THREE.InstancedMesh(crown1Geo, treeFoliageMat, parkTrees.length);
    const instCrown2 = new THREE.InstancedMesh(crown2Geo, mats.mintPrimary, parkTrees.length);
    instTrunks.castShadow = true;
    instCrown1.castShadow = true;
    instCrown2.castShadow = true;

    const dummy = new THREE.Object3D();
    parkTrees.forEach(([tx, tz], idx) => {
      const s = 1.0;
      dummy.position.set(tx, 0.55 * s, tz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, 1.42 * s, tz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instCrown1.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx + 0.24 * s, 1.9 * s, tz + 0.1 * s);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instCrown2.setMatrixAt(idx, dummy.matrix);
    });
    instTrunks.instanceMatrix.needsUpdate = true;
    instCrown1.instanceMatrix.needsUpdate = true;
    instCrown2.instanceMatrix.needsUpdate = true;
    instTrunks.computeBoundingSphere();
    instCrown1.computeBoundingSphere();
    instCrown2.computeBoundingSphere();
    root.add(instTrunks, instCrown1, instCrown2);

    addVinylTree(23.8, -12.5, 1.0, true);
    addVinylTree(5.4, -18.6, 1.0, true);
    addVinylTree(-8.8, -18.4, 1.0, true);
    addVinylTree(23.2, -20.5, 1.0, true);

    // Instanced outer skyline silhouettes outside 64x52m bounds (depth & vista with minimal draw calls)
    const skylineCoords: [number, number, number, number, number][] = [
      [-36, -30, 4.8, 7.2, 4.4],
      [-24, -32, 5.4, 9.8, 4.6],
      [-10, -32, 4.8, 8.2, 4.4],
      [4, -32, 5.5, 11.2, 4.8],
      [18, -32, 5.0, 8.6, 4.4],
      [32, -30, 4.8, 7.5, 4.2],
      [-37, -12, 4.6, 8.2, 5.0],
      [-37, 6, 4.8, 7.0, 4.8],
      [-36, 22, 4.6, 7.6, 4.4],
      [37, -8, 4.6, 8.0, 4.8],
      [37, 10, 4.8, 6.8, 4.8],
      [34, 26, 5.2, 8.4, 4.6],
    ];
    const skylineGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const skylineMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdbe7e1, roughness: 0.94, metalness: 0.0 })
    );
    const instSkyline = new THREE.InstancedMesh(skylineGeo, skylineMat, skylineCoords.length);
    skylineCoords.forEach(([sx, sz, sw, sh, sd], idx) => {
      dummy.position.set(sx, sh * 0.5 - 0.05, sz);
      dummy.scale.set(sw, sh, sd);
      dummy.updateMatrix();
      instSkyline.setMatrixAt(idx, dummy.matrix);
    });
    instSkyline.instanceMatrix.needsUpdate = true;
    instSkyline.computeBoundingSphere();
    root.add(instSkyline);
  }

  // =========================================================================
  // GLOWING HOTSPOT MARKERS (Scoped strictly to this standalone location)
  // =========================================================================
  const hotspotVisuals: TownHotspotVisual[] = [];
  const hotspotHitMeshes: THREE.Object3D[] = [];

  const hsRingGeo = trackGeo(new THREE.RingGeometry(0.42, 0.56, 28));
  const hsDiamondGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const hsHitGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.15, 14));
  const hsHitMat = trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );

  loc.hotspots.forEach((hs) => {
    const group = new THREE.Group();
    group.position.set(hs.markerPos.x, 0, hs.markerPos.z);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    const diamondMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.42,
        roughness: 0.3,
        metalness: 0.12,
      })
    );

    const ring = new THREE.Mesh(hsRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;

    const diamond = new THREE.Mesh(hsDiamondGeo, diamondMat);
    diamond.position.y = 0.68;

    const hitCylinder = new THREE.Mesh(hsHitGeo, hsHitMat);
    hitCylinder.position.y = 0.55;
    hitCylinder.userData.hotspotId = hs.id;
    hotspotHitMeshes.push(hitCylinder);

    group.add(ring, diamond, hitCylinder);
    root.add(group);
    hotspotVisuals.push({ hotspot: hs, group, ring, diamond, hitCylinder });
  });

  // =========================================================================
  // TRAJECTORY PREVIEW LINE & DESTINATION RING
  // =========================================================================
  const trajGeo = trackGeo(new THREE.BufferGeometry());
  const trajectoryLine = new THREE.Line(trajGeo, trajectoryLineMat);
  trajectoryLine.visible = false;
  root.add(trajectoryLine);

  const targetRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.32, 0.44, 24)),
    targetRingMat
  );
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.03;
  targetRing.visible = false;
  root.add(targetRing);

  const setActiveHotspot = (hotspotId: string | null) => {
    hotspotVisuals.forEach((v) => {
      const active = v.hotspot.id === hotspotId;
      const rMat = v.ring.material as THREE.MeshBasicMaterial;
      const dMat = v.diamond.material as THREE.MeshStandardMaterial;
      rMat.color.setHex(active ? 0xf59e0b : 0x10b981);
      rMat.opacity = active ? 0.95 : 0.72;
      dMat.color.setHex(active ? 0xfbbf24 : 0x34d399);
      dMat.emissive.setHex(active ? 0xd97706 : 0x059669);
      v.ring.scale.setScalar(active ? 1.24 : 1.0);
    });
  };

  const setBallPosition = (pos: Vec3Town) => {
    if (!coralBallMesh) return;
    coralBallMesh.position.set(pos.x, Math.max(0.28, pos.y + 0.28), pos.z);
  };

  const setTrajectoryPath = (points: Vec3Town[], endPos?: Vec3Town | null) => {
    if (points.length < 2) {
      trajectoryLine.visible = false;
    } else {
      const verts = new Float32Array(points.length * 3);
      points.forEach((pt, idx) => {
        verts[idx * 3] = pt.x;
        verts[idx * 3 + 1] = pt.y + 0.14;
        verts[idx * 3 + 2] = pt.z;
      });
      trajGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      trajGeo.computeBoundingSphere();
      trajectoryLine.computeLineDistances();
      trajectoryLine.visible = true;
    }

    if (endPos) {
      targetRing.position.set(endPos.x, endPos.y + 0.03, endPos.z);
      targetRing.visible = true;
    } else {
      targetRing.visible = false;
    }
  };

  const updateIdle = (elapsed: number, reduced: boolean) => {
    if (reduced) return;

    if (fountainWaterRing) {
      const rippleScale = 0.85 + ((elapsed * 0.55) % 1) * 1.15;
      fountainWaterRing.scale.setScalar(rippleScale);
      (fountainWaterRing.material as THREE.MeshBasicMaterial).opacity =
        0.75 * (1 - ((elapsed * 0.55) % 1));
    }

    steamWisps.forEach((w, idx) => {
      const base = (w.userData.baseY as number | undefined) ?? 1.2;
      const phase = (elapsed * 0.85 + idx * 0.5) % 1;
      w.position.y = base + phase * 0.36;
      w.scale.setScalar(0.8 + phase * 0.65);
    });

    starTwinkles.forEach((st, idx) => {
      const pulse = 0.78 + Math.sin(elapsed * 2.4 + idx * 1.1) * 0.32;
      st.scale.setScalar(pulse);
      st.rotation.y = elapsed * 0.7 + idx;
    });

    lanternGlows.forEach((gl, idx) => {
      const s = 0.96 + Math.sin(elapsed * 2.0 + idx) * 0.05;
      gl.scale.setScalar(s);
    });

    hotspotVisuals.forEach((v, idx) => {
      v.diamond.position.y = 0.68 + Math.sin(elapsed * 2.5 + idx) * 0.09;
      v.diamond.rotation.y = elapsed * 1.1 + idx;
    });
  };

  return {
    locationId,
    mood,
    root,
    groundMesh,
    fountainWaterRing,
    steamWisps,
    coralBallMesh,
    starTwinkles,
    lanternGlows,
    hotspotVisuals,
    clickablePropMeshes,
    hotspotHitMeshes,
    trajectoryLine,
    targetRing,
    setActiveHotspot,
    setBallPosition,
    setTrajectoryPath,
    updateIdle,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
