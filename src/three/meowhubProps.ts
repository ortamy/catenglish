import * as THREE from 'three';
import { getSpeakingClubRoomByTheme } from '../engine/speakingClubCatalog';
import type { SpeakingClubThemeId } from '../types/multiplayer';
import type { Vec3Town } from '../engine/catTownWorld';
import type { CatMaterialLibrary } from './catMaterials';
import type { LocationLightingMood } from './catTownProps';

export interface MeowhubBreakoutEnvironment {
  themeId: SpeakingClubThemeId;
  mood: LocationLightingMood;
  root: THREE.Group;
  trajectoryLine: THREE.Line;
  targetRing: THREE.Mesh;
  setTrajectoryPath: (points: Vec3Town[], endPos?: Vec3Town | null) => void;
  updateIdle: (elapsed: number, reduced: boolean) => void;
  dispose: () => void;
}

export function getBreakoutLightingMood(themeId: SpeakingClubThemeId): LocationLightingMood {
  if (themeId === 'starlight-observatory') {
    return {
      skyHex: 0x0f172a,
      fogHex: 0x0f172a,
      fogNear: 18,
      fogFar: 44,
      hemiSkyHex: 0x818cf8,
      hemiGroundHex: 0x1e1b4b,
      hemiIntensity: 0.78,
      sunHex: 0xe0e7ff,
      sunIntensity: 0.88,
      sunPosition: [9, 13, -7],
      envIntensity: 0.4,
      exposure: 1.08,
    };
  }
  if (themeId === 'midnight-jazz-rooftop') {
    return {
      skyHex: 0x18132e,
      fogHex: 0x18132e,
      fogNear: 18,
      fogFar: 44,
      hemiSkyHex: 0xc084fc,
      hemiGroundHex: 0x1f172a,
      hemiIntensity: 0.75,
      sunHex: 0xfde68a,
      sunIntensity: 0.86,
      sunPosition: [-7, 11, 8],
      envIntensity: 0.36,
      exposure: 1.08,
    };
  }
  if (themeId === 'sunset-departure-gate') {
    return {
      skyHex: 0x2b2242,
      fogHex: 0x2b2242,
      fogNear: 19,
      fogFar: 46,
      hemiSkyHex: 0xfda4af,
      hemiGroundHex: 0x334155,
      hemiIntensity: 0.78,
      sunHex: 0xfdba74,
      sunIntensity: 1.04,
      sunPosition: [-10, 9, 9],
      envIntensity: 0.4,
      exposure: 1.04,
    };
  }
  if (themeId === 'lantern-night-market') {
    return {
      skyHex: 0x231b2e,
      fogHex: 0x231b2e,
      fogNear: 19,
      fogFar: 45,
      hemiSkyHex: 0xfbbf24,
      hemiGroundHex: 0x292524,
      hemiIntensity: 0.76,
      sunHex: 0xfef08a,
      sunIntensity: 0.94,
      sunPosition: [8, 12, 8],
      envIntensity: 0.38,
      exposure: 1.08,
    };
  }
  if (themeId === 'cozy-real-estate-lounge') {
    return {
      skyHex: 0xedf6f0,
      fogHex: 0xedf6f0,
      fogNear: 24,
      fogFar: 52,
      hemiSkyHex: 0xf0fdf4,
      hemiGroundHex: 0xd1d5db,
      hemiIntensity: 0.76,
      sunHex: 0xfffbeb,
      sunIntensity: 1.18,
      sunPosition: [9, 14, 10],
      envIntensity: 0.48,
      exposure: 1.0,
    };
  }
  if (themeId === 'emerald-botanical-deck') {
    return {
      skyHex: 0xe9f7ef,
      fogHex: 0xe9f7ef,
      fogNear: 24,
      fogFar: 52,
      hemiSkyHex: 0xd1fae5,
      hemiGroundHex: 0x94a3b8,
      hemiIntensity: 0.78,
      sunHex: 0xfefce8,
      sunIntensity: 1.22,
      sunPosition: [10, 15, 9],
      envIntensity: 0.48,
      exposure: 1.0,
    };
  }
  if (themeId === 'startup-loft') {
    return {
      skyHex: 0xf1f5f9,
      fogHex: 0xf1f5f9,
      fogNear: 24,
      fogFar: 52,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0xcbd5e1,
      hemiIntensity: 0.76,
      sunHex: 0xffffff,
      sunIntensity: 1.15,
      sunPosition: [8, 14, 10],
      envIntensity: 0.48,
      exposure: 0.98,
    };
  }
  // cozy-cat-cafe
  return {
    skyHex: 0xf5efe6,
    fogHex: 0xf5efe6,
    fogNear: 24,
    fogFar: 52,
    hemiSkyHex: 0xfef3c7,
    hemiGroundHex: 0xd6d3d1,
    hemiIntensity: 0.74,
    sunHex: 0xfffbeb,
    sunIntensity: 1.18,
    sunPosition: [9, 14, 10],
    envIntensity: 0.46,
    exposure: 0.99,
  };
}

export function buildMeowhubBreakoutEnvironment(
  mats: CatMaterialLibrary,
  themeId: SpeakingClubThemeId
): MeowhubBreakoutEnvironment {
  const spec = getSpeakingClubRoomByTheme(themeId);
  const mood = getBreakoutLightingMood(themeId);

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
  root.name = `MeowhubRoom_${themeId}`;

  const isDarkTheme =
    themeId === 'starlight-observatory' ||
    themeId === 'midnight-jazz-rooftop' ||
    themeId === 'sunset-departure-gate' ||
    themeId === 'lantern-night-market';

  const outerColor =
    themeId === 'starlight-observatory'
      ? 0x0b1120
      : themeId === 'midnight-jazz-rooftop'
        ? 0x130e24
        : themeId === 'sunset-departure-gate'
          ? 0x1e1b33
          : themeId === 'lantern-night-market'
            ? 0x1c1522
            : themeId === 'emerald-botanical-deck'
              ? 0xc7ebd7
              : themeId === 'startup-loft'
                ? 0xe2e8f0
                : 0xdcece2;

  const deckColor =
    themeId === 'starlight-observatory'
      ? 0x262652
      : themeId === 'midnight-jazz-rooftop'
        ? 0x2b2142
        : themeId === 'sunset-departure-gate'
          ? 0x3b3556
          : themeId === 'lantern-night-market'
            ? 0x3a2a38
            : themeId === 'emerald-botanical-deck'
              ? 0xc6eed8
              : themeId === 'startup-loft'
                ? 0xf8fafc
                : themeId === 'cozy-real-estate-lounge'
                  ? 0xf2ece1
                  : 0xefe6d8;

  const outerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: outerColor, roughness: 0.95, metalness: 0 })
  );
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: deckColor, roughness: 0.88, metalness: 0.03 })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accentHex),
      roughness: 0.45,
      metalness: 0.08,
    })
  );
  const warmGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      roughness: 0.28,
      metalness: 0,
    })
  );
  const coralGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.72,
      roughness: 0.35,
      metalness: 0.04,
    })
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.1,
    })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.72, metalness: 0.02 })
  );
  const deepLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.75, metalness: 0.02 })
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.12,
      transparent: true,
      opacity: 0.86,
    })
  );

  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(44, 40)), outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.02;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  const playableW = spec.bounds.maxX - spec.bounds.minX + 1.1;
  const playableD = spec.bounds.maxZ - spec.bounds.minZ + 1.1;
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(playableW, playableD)), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Subtle floor border trim
  const trimMat = isDarkTheme ? mats.brassGold : mats.podiumWhite;
  const hTrimGeo = trackGeo(new THREE.BoxGeometry(playableW, 0.14, 0.24));
  const vTrimGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, playableD));
  const nTrim = new THREE.Mesh(hTrimGeo, trimMat);
  nTrim.position.set(0, 0.07, spec.bounds.minZ - 0.52);
  const sTrim = nTrim.clone();
  sTrim.position.z = spec.bounds.maxZ + 0.52;
  const wTrim = new THREE.Mesh(vTrimGeo, trimMat);
  wTrim.position.set(spec.bounds.minX - 0.52, 0.07, 0);
  const eTrim = wTrim.clone();
  eTrim.position.x = spec.bounds.maxX + 0.52;
  root.add(nTrim, sTrim, wTrim, eTrim);

  // Animated handles
  const twinkleStars: THREE.Mesh[] = [];
  const lanternBulbs: THREE.Mesh[] = [];
  let globeGroup: THREE.Group | null = null;
  const steamWisps: THREE.Mesh[] = [];
  let waterRing: THREE.Mesh | null = null;

  // =========================================================================
  // 1. COZY REAL ESTATE LOUNGE
  // =========================================================================
  if (themeId === 'cozy-real-estate-lounge') {
    const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.4, 36)), mats.loungeRugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.01, 0.1);
    root.add(rug);

    // Architectural Scale House on Display Plinth (center: 0, -0.8)
    const modelGroup = new THREE.Group();
    modelGroup.position.set(0, 0, -0.8);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.58, 1.4)), mats.podiumWhite);
    plinth.position.y = 0.29;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const baseTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.08, 1.15)), mats.loungeOakMat);
    baseTray.position.y = 0.62;
    const houseBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.62, 0.78)), mats.creamPorcelain);
    houseBody.position.set(-0.15, 0.96, 0);
    houseBody.castShadow = true;
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.85, 0.48, 4)), mats.coralToy);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.15, 1.5, 0);
    roof.castShadow = true;
    const garage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.58)), mats.mintPrimary);
    garage.position.set(0.55, 0.86, 0.04);
    garage.castShadow = true;
    const miniTree = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.44, 10)), foliageMat);
    miniTree.position.set(0.75, 0.86, -0.35);
    modelGroup.add(plinth, baseTray, houseBody, roof, garage, miniTree);
    root.add(modelGroup);

    // Blueprint Board Wall (0, -4.2)
    const bpGroup = new THREE.Group();
    bpGroup.position.set(0, 0, -4.25);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 2.5, 0.28)), mats.loungeWalnutMat);
    frame.position.y = 1.25;
    frame.castShadow = true;
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.75, 0.06)), mats.ceruleanCoat);
    sheet.position.set(0, 1.42, 0.16);
    const gridBarH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.05, 0.04)), mats.podiumWhite);
    gridBarH.position.set(0, 1.45, 0.2);
    const gridBarV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 1.4, 0.04)), mats.podiumWhite);
    gridBarV.position.set(-0.3, 1.45, 0.2);
    bpGroup.add(frame, sheet, gridBarH, gridBarV);
    root.add(bpGroup);

    // Two Facing Emerald Lounge Sofas
    [
      { x: -3.3, z: 1.15, ry: Math.PI / 2 },
      { x: 3.3, z: 1.15, ry: -Math.PI / 2 },
    ].forEach((s) => {
      const sg = new THREE.Group();
      sg.position.set(s.x, 0, s.z);
      sg.rotation.y = s.ry;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.42, 0.92)), mats.loungeSofaSageMat);
      base.position.y = 0.24;
      base.castShadow = true;
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.82, 0.24)), mats.mintEdge);
      back.position.set(0, 0.52, -0.34);
      back.castShadow = true;
      const pillow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.32, 0.16)), mats.loungePillowTerracottaMat);
      pillow.position.set(-0.52, 0.56, -0.1);
      pillow.rotation.z = 0.2;
      sg.add(base, back, pillow);
      root.add(sg);
    });

    // Warm Standing Floor Lamp (-4.2, -2.8)
    const lamp = new THREE.Group();
    lamp.position.set(-4.2, 0, -2.8);
    const lBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 16)), mats.brassGold);
    lBase.position.y = 0.05;
    const lPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 12)), mats.brassGold);
    lPole.position.y = 1.05;
    lPole.castShadow = true;
    const lShade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 0.48, 16)), warmGlowMat);
    lShade.position.y = 2.08;
    lanternBulbs.push(lShade);
    lamp.add(lBase, lPole, lShade);
    root.add(lamp);
  }

  // =========================================================================
  // 2. STARLIGHT OBSERVATORY
  // =========================================================================
  if (themeId === 'starlight-observatory') {
    const starMatRing = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.6, 36)), mats.loungeBookNavyMat);
    starMatRing.rotation.x = -Math.PI / 2;
    starMatRing.position.set(0, 0.012, 0.3);
    root.add(starMatRing);

    // Observatory Dome (-3.2, -2.9)
    const dome = new THREE.Group();
    dome.position.set(-3.2, 0, -2.9);
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.65, 1.3, 28)), mats.podiumWhite);
    drum.position.y = 0.65;
    drum.castShadow = true;
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.58, 0.08, 10, 28)), mats.brassGold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.3;
    const hemi = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      mats.loungeBookNavyMat
    );
    hemi.position.y = 1.3;
    hemi.castShadow = true;
    const fin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), warmGlowMat);
    fin.position.y = 2.92;
    dome.add(drum, collar, hemi, fin);
    root.add(dome);

    // Brass Telescope (2.4, -2.2)
    const scope = new THREE.Group();
    scope.position.set(2.4, 0, -2.2);
    scope.rotation.y = -0.45;
    const tripodHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12)), mats.brassGold);
    tripodHub.position.y = 1.15;
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
      const p = new THREE.Group();
      p.position.set(0, 1.15, 0);
      p.rotation.y = a;
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 1.24, 10)), mats.woodDark);
      leg.position.set(0, -0.58, 0.2);
      leg.rotation.x = -0.3;
      p.add(leg);
      scope.add(p);
    });
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.085, 1.2, 16)), mats.brassGold);
    barrel.position.set(0, 1.42, 0);
    barrel.rotation.x = Math.PI / 2 + 0.42;
    barrel.castShadow = true;
    scope.add(tripodHub, barrel);
    root.add(scope);

    // Spinning Celestial Globe (0, -1.6)
    const gWrap = new THREE.Group();
    gWrap.position.set(0, 0, -1.6);
    const gBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.56, 0.55, 18)), mats.podiumWhite);
    gBase.position.y = 0.275;
    gBase.castShadow = true;
    const gRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.04, 10, 24)), mats.brassGold);
    gRing.position.y = 1.05;
    globeGroup = new THREE.Group();
    globeGroup.position.y = 1.05;
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 20, 16)), cyanGlowMat);
    const orbitBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.5, 0.025, 8, 24)), warmGlowMat);
    orbitBand.rotation.x = 1.15;
    globeGroup.add(sphere, orbitBand);
    gWrap.add(gBase, gRing, globeGroup);
    root.add(gWrap);

    // Twinkling Sky Stars
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.09, 0));
    [
      [-5.2, 4.9, -5.8],
      [-1.4, 5.8, -6.5],
      [2.6, 5.2, -5.9],
      [5.4, 4.7, -4.5],
      [-4.6, 4.6, 3.8],
      [4.9, 5.0, 3.5],
    ].forEach(([sx, sy, sz]) => {
      const s = new THREE.Mesh(starGeo, warmGlowMat);
      s.position.set(sx, sy, sz);
      s.userData.baseY = sy;
      twinkleStars.push(s);
      root.add(s);
    });
  }

  // =========================================================================
  // 3. COZY CAT CAFÉ
  // =========================================================================
  if (themeId === 'cozy-cat-cafe') {
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.06, 9.2)), mats.woodWarm);
    deck.position.y = 0.03;
    deck.receiveShadow = true;
    root.add(deck);

    // Espresso & Pastry Counter (0, -3.0)
    const counter = new THREE.Group();
    counter.position.set(0, 0, -3.0);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 2.25, 1.4)), mats.creamPorcelain);
    body.position.y = 1.125;
    body.castShadow = true;
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 0.14, 1.56)), mats.woodDark);
    ledge.position.y = 1.05;
    const pastryDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)), mats.glassSky);
    pastryDome.position.set(-0.9, 1.12, 0.35);
    const croiss = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.055, 8, 12, Math.PI)), mats.croissantCrustMat);
    croiss.position.set(-0.9, 1.18, 0.35);
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.6, 0.12, 1.35)),
        i % 2 === 0 ? mats.coralToy : mats.creamPorcelain
      );
      stripe.position.set(-1.5 + i * 0.6, 2.24, 0.98);
      stripe.rotation.x = 0.28;
      stripe.castShadow = true;
      counter.add(stripe);
    }
    counter.add(body, ledge, pastryDome, croiss);
    root.add(counter);

    // Center Tea Table + Mugs + Steam (0, 0.1)
    const tbl = new THREE.Group();
    tbl.position.set(0, 0, 0.1);
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.12, 1.15)), mats.mintPrimary);
    top.position.y = 0.72;
    top.castShadow = true;
    [-0.68, 0.68].forEach((lx) => {
      [-0.42, 0.42].forEach((lz) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 10)), mats.mintEdge);
        leg.position.set(lx, 0.35, lz);
        tbl.add(leg);
      });
    });
    [
      { x: -0.28, mat: mats.coralToy },
      { x: 0.3, mat: mats.creamPorcelain },
    ].forEach((m) => {
      const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.085, 0.18, 14)), m.mat);
      mug.position.set(m.x, 0.87, 0);
      mug.castShadow = true;
      const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 8, 8)), mats.steamWispMat);
      wisp.position.set(m.x, 1.06, 0);
      wisp.userData.baseY = 1.06;
      steamWisps.push(wisp);
      tbl.add(mug, wisp);
    });
    root.add(tbl);

    // Side Bistro Tables (-3.2, 1.5) & (3.2, 1.5)
    [-3.2, 3.2].forEach((bx) => {
      const bt = new THREE.Group();
      bt.position.set(bx, 0, 1.5);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 20)), mats.loungeOakMat);
      disc.position.y = 0.74;
      disc.castShadow = true;
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.24, 0.72, 12)), mats.glassesMetal);
      ped.position.y = 0.36;
      bt.add(disc, ped);
      root.add(bt);
    });
  }

  // =========================================================================
  // 4. SUNSET DEPARTURE GATE
  // =========================================================================
  if (themeId === 'sunset-departure-gate') {
    const runwayFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.06, 3.4)), mats.loungeBookNavyMat);
    runwayFloor.position.set(0, 0.03, -3.5);
    root.add(runwayFloor);

    // Split-Flap Departure Board + Gate Arch (0, -3.65)
    const gate = new THREE.Group();
    gate.position.set(0, 0, -3.65);
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 1.6, 0.45)), mats.eyeDark);
    board.position.y = 1.75;
    board.castShadow = true;
    const screen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.55, 1.15, 0.08)), mats.loungeBookNavyMat);
    screen.position.set(0, 1.8, 0.23);
    for (let r = 0; r < 3; r++) {
      const rowBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.1, 0.16, 0.04)),
        r === 0 ? warmGlowMat : coralGlowMat
      );
      rowBar.position.set(0, 2.1 - r * 0.32, 0.28);
      gate.add(rowBar);
    }
    [-1.7, 1.7].forEach((px) => {
      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 12)), mats.glassesMetal);
      pillar.position.set(px, 1.1, 0);
      gate.add(pillar);
    });
    gate.add(board, screen);
    root.add(gate);

    // Gate Bench (-1.85, -0.9)
    const bench = new THREE.Group();
    bench.position.set(-1.85, 0, -0.9);
    const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.12, 0.66)), mats.woodWarm);
    bSeat.position.y = 0.46;
    bSeat.castShadow = true;
    const bBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.44, 0.12)), accentMat);
    bBack.position.set(0, 0.72, -0.27);
    [-0.7, 0.7].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.46, 0.56)), mats.glassesMetal);
      leg.position.set(lx, 0.23, 0);
      bench.add(leg);
    });
    bench.add(bSeat, bBack);
    root.add(bench);

    // Rolling Suitcases (2.1, -1.0)
    const bags = new THREE.Group();
    bags.position.set(2.1, 0, -1.0);
    const bag1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.82, 0.44)), mats.coralToy);
    bag1.position.set(-0.22, 0.44, 0);
    bag1.castShadow = true;
    const handle1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.06)), mats.glassesMetal);
    handle1.position.set(-0.22, 0.96, 0);
    const bag2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.6, 0.38)), mats.mintPrimary);
    bag2.position.set(0.45, 0.32, 0.1);
    bag2.rotation.y = -0.28;
    bag2.castShadow = true;
    bags.add(bag1, handle1, bag2);
    root.add(bags);

    // Runway Beacon Lamp (4.2, -2.5)
    const beacon = new THREE.Group();
    beacon.position.set(4.2, 0, -2.5);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 2.3, 12)), mats.glassesMetal);
    post.position.y = 1.15;
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 16, 12)), warmGlowMat);
    orb.position.y = 2.42;
    lanternBulbs.push(orb);
    beacon.add(post, orb);
    root.add(beacon);
  }

  // =========================================================================
  // 5. MIDNIGHT JAZZ ROOFTOP
  // =========================================================================
  if (themeId === 'midnight-jazz-rooftop') {
    // Low Stage Platform (0, -2.2)
    const stage = new THREE.Group();
    stage.position.set(0, 0, -2.2);
    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.6, 0.32, 28)), mats.loungeWalnutMat);
    deck.position.y = 0.16;
    deck.castShadow = true;
    deck.receiveShadow = true;
    const stageTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.52, 0.045, 8, 28)), accentMat);
    stageTrim.rotation.x = Math.PI / 2;
    stageTrim.position.y = 0.31;
    // Mic stand + brass horn
    const micPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 10)), mats.brassGold);
    micPole.position.set(0, 0.98, 0.45);
    const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), mats.glassesMetal);
    micHead.position.set(0, 1.68, 0.45);
    const speaker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.88, 0.48)), mats.eyeDark);
    speaker.position.set(-0.78, 0.74, -0.45);
    speaker.castShadow = true;
    const cone = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.12, 0.22, 18)), mats.brassGold);
    cone.position.set(-0.78, 0.82, -0.2);
    stage.add(deck, stageTrim, micPole, micHead, speaker, cone);
    root.add(stage);

    // String Lantern Posts (-4.1, -3.2) & (4.1, -3.2)
    [-4.1, 4.1].forEach((px) => {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.8, 10)), mats.glassesMetal);
      p.position.set(px, 1.4, -3.2);
      root.add(p);
    });
    for (let i = -3; i <= 3; i++) {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), warmGlowMat);
      const sag = Math.cos((i / 3) * (Math.PI / 2)) * 0.38;
      bulb.position.set(i * 1.1, 2.75 - sag, -3.2);
      lanternBulbs.push(bulb);
      root.add(bulb);
    }

    // Two Neon Bistro Tables (-3.1, 1.1) & (3.1, 1.1)
    [-3.1, 3.1].forEach((tx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, 1.1);
      const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.1, 1.15)), mats.eyeDark);
      tTop.position.y = 0.78;
      const neonRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.06, 1.2)), accentMat);
      neonRim.position.y = 0.76;
      const tBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.28, 0.76, 12)), mats.glassesMetal);
      tBase.position.y = 0.38;
      tg.add(tTop, neonRim, tBase);
      root.add(tg);
    });
  }

  // =========================================================================
  // 6. EMERALD BOTANICAL DECK
  // =========================================================================
  if (themeId === 'emerald-botanical-deck') {
    const woodPath = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.2, 0.05, 8.8)), mats.loungeOakMat);
    woodPath.position.y = 0.025;
    woodPath.receiveShadow = true;
    root.add(woodPath);

    // Conservatory Koi / Water Basin (0, -1.4)
    const basin = new THREE.Group();
    basin.position.set(0, 0, -1.4);
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.32, 1.44, 0.42, 24)), mats.podiumWhite);
    rim.position.y = 0.21;
    rim.castShadow = true;
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.14, 1.14, 0.34, 24)), waterMat);
    pool.position.y = 0.26;
    waterRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.42, 0.52, 24)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }))
    );
    waterRing.rotation.x = -Math.PI / 2;
    waterRing.position.y = 0.45;
    const lilyPad = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 14)), deepLeafMat);
    lilyPad.rotation.x = -Math.PI / 2;
    lilyPad.position.set(0.45, 0.445, 0.2);
    basin.add(rim, pool, waterRing, lilyPad);
    root.add(basin);

    // Monstera & Fern Ceramic Planters (-3.9, -2.8) & (3.9, -2.8)
    [-3.9, 3.9].forEach((px) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, -2.8);
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.42, 0.68, 16)), mats.loungePotMat);
      pot.position.y = 0.34;
      pot.castShadow = true;
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.38, 12, 10)),
          i % 2 === 0 ? foliageMat : deepLeafMat
        );
        const ang = (i * Math.PI) / 2;
        leaf.scale.set(1.2, 0.48, 0.8);
        leaf.position.set(Math.cos(ang) * 0.28, 0.92 + (i % 2) * 0.2, Math.sin(ang) * 0.28);
        leaf.castShadow = true;
        pg.add(leaf);
      }
      pg.add(pot);
      root.add(pg);
    });

    // Timber Pergola Overhead Beam + Garden Bench (-3.4, 1.2)
    const bench = new THREE.Group();
    bench.position.set(-3.4, 0, 1.2);
    bench.rotation.y = Math.PI / 2;
    const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.12, 0.62)), mats.woodWarm);
    bSeat.position.y = 0.46;
    const bLeg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.54)), mats.woodDark);
    bLeg1.position.set(-0.56, 0.23, 0);
    const bLeg2 = bLeg1.clone();
    bLeg2.position.x = 0.56;
    bench.add(bSeat, bLeg1, bLeg2);
    root.add(bench);
  }

  // =========================================================================
  // 7. LANTERN NIGHT MARKET
  // =========================================================================
  if (themeId === 'lantern-night-market') {
    // Hanging Lantern Gate Arch (0, -2.8)
    const arch = new THREE.Group();
    arch.position.set(0, 0, -2.8);
    [-1.75, 1.75].forEach((px) => {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.75, 14)), mats.coralToy);
      col.position.set(px, 1.375, 0);
      col.castShadow = true;
      arch.add(col);
    });
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.24, 0.34)), mats.woodDark);
    beam.position.y = 2.75;
    beam.castShadow = true;
    arch.add(beam);
    [-0.95, 0, 0.95].forEach((lx) => {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), warmGlowMat);
      bulb.scale.set(1, 1.25, 1);
      bulb.position.set(lx, 2.38, 0);
      lanternBulbs.push(bulb);
      arch.add(bulb);
    });
    root.add(arch);

    // Timber Market Cart (-3.2, -1.4) & Craft Stall (3.2, -1.4)
    [
      { x: -3.2, awning: coralGlowMat },
      { x: 3.2, awning: mats.mintPrimary },
    ].forEach((st) => {
      const sg = new THREE.Group();
      sg.position.set(st.x, 0, -1.4);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.92, 1.2)), mats.woodWarm);
      base.position.y = 0.46;
      base.castShadow = true;
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.14, 1.35)), st.awning);
      canopy.position.y = 2.02;
      canopy.rotation.x = 0.14;
      [-0.84, 0.84].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.15, 0.1)), mats.woodDark);
        post.position.set(px, 1.48, -0.45);
        sg.add(post);
      });
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.42, 0.48)), mats.loungeBookAmberMat);
      crate.position.set(-0.35, 1.13, 0.1);
      sg.add(base, canopy, crate);
      root.add(sg);
    });
  }

  // =========================================================================
  // 8. STARTUP LOFT
  // =========================================================================
  if (themeId === 'startup-loft') {
    const loftRug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.03, 5.4)), mats.loungeRugMat);
    loftRug.position.set(0, 0.015, 0);
    root.add(loftRug);

    // Glass Sticky-Note Whiteboard (0, -3.05)
    const wb = new THREE.Group();
    wb.position.set(0, 0, -3.05);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.0, 0.16)), mats.glassesMetal);
    frame.position.y = 1.25;
    frame.castShadow = true;
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.96, 1.72, 0.08)), mats.podiumWhite);
    glass.position.set(0, 1.28, 0.07);
    [
      { x: -0.8, y: 1.55, mat: mats.warmAmber },
      { x: -0.25, y: 1.6, mat: mats.mintPrimary },
      { x: 0.35, y: 1.48, mat: mats.coralToy },
      { x: 0.85, y: 1.56, mat: cyanGlowMat },
    ].forEach((n) => {
      const note = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.03)), n.mat);
      note.position.set(n.x, n.y, 0.12);
      wb.add(note);
    });
    [-1.35, 1.35].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 10)), mats.glassesMetal);
      leg.position.set(lx, 0.275, 0);
      wb.add(leg);
    });
    wb.add(frame, glass);
    root.add(wb);

    // Dual-Monitor Standing Desk (-2.95, -1.0)
    const desk = new THREE.Group();
    desk.position.set(-2.95, 0, -1.0);
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.1, 0.95)), mats.loungeOakMat);
    top.position.y = 0.84;
    top.castShadow = true;
    [-0.72, 0.72].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.82, 0.68)), mats.glassesMetal);
      leg.position.set(lx, 0.41, 0);
      desk.add(leg);
    });
    [-0.36, 0.36].forEach((mx) => {
      const mon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.38, 0.05)), mats.eyeDark);
      mon.position.set(mx, 1.15, -0.18);
      const scr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.32, 0.02)), cyanGlowMat);
      scr.position.set(mx, 1.15, -0.15);
      desk.add(mon, scr);
    });
    desk.add(top);
    root.add(desk);

    // Modular Huddle Sofa (2.95, -0.7)
    const sofa = new THREE.Group();
    sofa.position.set(2.95, 0, -0.7);
    sofa.rotation.y = -Math.PI / 2;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.42, 0.88)), accentMat);
    base.position.y = 0.24;
    base.castShadow = true;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.78, 0.24)), mats.loungeBookNavyMat);
    back.position.set(0, 0.48, -0.32);
    sofa.add(base, back);
    root.add(sofa);
  }

  // Click / Move indicator ring + dashed path
  const targetRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: isDarkTheme ? 0x34d399 : 0x059669,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  const trajectoryLineMat = trackMat(
    new THREE.LineDashedMaterial({
      color: isDarkTheme ? 0x6ee7b7 : 0x059669,
      dashSize: 0.24,
      gapSize: 0.14,
    })
  );

  const targetRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.32, 0.46, 28)), targetRingMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.03;
  targetRing.visible = false;
  root.add(targetRing);

  const lineGeo = trackGeo(new THREE.BufferGeometry());
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.04, 0, 0, 0.04, 0], 3));
  const trajectoryLine = new THREE.Line(lineGeo, trajectoryLineMat);
  trajectoryLine.visible = false;
  root.add(trajectoryLine);

  const setTrajectoryPath = (points: Vec3Town[], endPos?: Vec3Town | null) => {
    if (!points || points.length < 2) {
      trajectoryLine.visible = false;
      targetRing.visible = false;
      return;
    }
    const coords: number[] = [];
    for (const p of points) {
      coords.push(p.x, Math.max(0.04, p.y + 0.04), p.z);
    }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
    lineGeo.computeBoundingSphere();
    trajectoryLine.computeLineDistances();
    trajectoryLine.visible = true;
    const tip = endPos ?? points[points.length - 1];
    targetRing.position.set(tip.x, Math.max(0.03, tip.y + 0.03), tip.z);
    targetRing.visible = true;
  };

  const updateIdle = (elapsed: number, reduced: boolean) => {
    if (reduced) return;
    if (globeGroup) {
      globeGroup.rotation.y = elapsed * 0.55;
    }
    if (waterRing) {
      const s = 1 + ((elapsed * 0.7) % 1) * 0.95;
      waterRing.scale.setScalar(s);
    }
    for (let i = 0; i < twinkleStars.length; i++) {
      const star = twinkleStars[i];
      const baseY = Number(star.userData.baseY ?? star.position.y);
      star.position.y = baseY + Math.sin(elapsed * 2.2 + i) * 0.14;
      star.rotation.y = elapsed * 1.1 + i;
    }
    for (let i = 0; i < steamWisps.length; i++) {
      const wisp = steamWisps[i];
      const baseY = Number(wisp.userData.baseY ?? 1.06);
      const cyc = (elapsed * 0.55 + i * 0.45) % 1;
      wisp.position.y = baseY + cyc * 0.42;
      wisp.scale.setScalar(1 - cyc * 0.4);
    }
    for (let i = 0; i < lanternBulbs.length; i++) {
      const b = lanternBulbs[i];
      b.scale.setScalar(0.96 + Math.sin(elapsed * 2.4 + i) * 0.04);
    }
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    themeId,
    mood,
    root,
    trajectoryLine,
    targetRing,
    setTrajectoryPath,
    updateIdle,
    dispose,
  };
}
