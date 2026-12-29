import * as THREE from 'three';
import {
  buildIslandDressingLayout,
  isIslandCoordProtected,
} from '../engine/archipelagoDressingLayout';
import { MEOWLAND_ARCHIPELAGO_ISLANDS } from '../engine/meowlandArchipelagoEngine';
import { type MeowlandQualityTier } from '../engine/meowlandQualityEngine';
import { buildBiomeDressingLayers } from './islandBiomeDressingHelper';
import {
  buildJungleFloraCluster,
  buildStylizedPalmGroup,
  createMossyStonePbrSet,
  createTimberTexture,
  type ArtAssetTracker,
  type PbrTextureSet,
  type JungleFloraMaterialCache,
} from './meowlandArtCore';
import { batchStaticMeshesByMaterial } from './staticMeshBatcher';

export interface CompassAtollDressingRuntime {
  group: THREE.Group;
  propCount: number;
  update: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Rich architectural landmarking, 3 horizon mini-islets, 85+ clustered props,
 * instanced coastal pebbles/grass, and ambient life for the expanded 68m
 * three-tier Compass Atoll. Zero per-frame allocations; full disposal.
 */
export function buildCompassAtollWorldDressing(
  islandCenter: { x: number; z: number },
  islandRadius: number,
  beaconPos: { x: number; y: number; z: number },
  terrainFn: (x: number, z: number) => number,
  maxAnisotropy = 4,
  options?: {
    qualityTier?: MeowlandQualityTier;
    sharedStoneSet?: PbrTextureSet;
    sharedTimberTex?: THREE.Texture;
  }
): CompassAtollDressingRuntime {
  const qualityTier = options?.qualityTier ?? 'balanced';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const tracker: ArtAssetTracker = {
    trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    },
    trackMat: <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    },
    trackTex: <T extends THREE.Texture>(t: T): T => {
      texs.push(t);
      return t;
    },
  };

  const group = new THREE.Group();
  group.name = 'CompassAtoll_WorldDressing';
  const compassSpec = MEOWLAND_ARCHIPELAGO_ISLANDS.find((i) => i.id === 'compass-atoll');
  const dressingLayout = compassSpec ? buildIslandDressingLayout(compassSpec) : null;
  const rand = mulberry32(20260711);
  let propCount = 0;

  // --- Shared PBR Materials (cached when supplied by LOD manager) ---
  const stoneSet =
    options?.sharedStoneSet ??
    createMossyStonePbrSet({
      baseHex: '#c8bea6',
      mortarHex: '#635c4d',
      mossHex: '#5c8c4a',
      mossAmount: 0.44,
      repeat: [2.2, 2.2],
      seed: 5517,
      anisotropy: maxAnisotropy,
    });
  if (!options?.sharedStoneSet) {
    disposables.push(stoneSet);
  }
  const stoneMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      roughnessMap: stoneSet.roughnessMap,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const cliffRockMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8d8777,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const timberTex =
    options?.sharedTimberTex ??
    tracker.trackTex(createTimberTexture('#b88753', maxAnisotropy, [1, 1]));
  const woodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.78, metalness: 0.02 })
  );
  const darkWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x61432a, roughness: 0.86 })
  );
  const terracottaMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcf5624, roughness: 0.64 })
  );
  const sailCreamMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, side: THREE.DoubleSide })
  );
  const bannerRedMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.78, side: THREE.DoubleSide })
  );
  const bannerTealMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.78, side: THREE.DoubleSide })
  );
  const ropeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.95 })
  );
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.34, metalness: 0.7 })
  );
  const lanternGlowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  const emberMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.7,
      roughness: 0.3,
    })
  );
  const palmLeafMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3ea85a, roughness: 0.74 })
  );
  const palmLeafAltMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x67be5a, roughness: 0.7 })
  );
  const coconutMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6d4727, roughness: 0.84 })
  );

  // Shared animation arrays
  const banners: Array<{ mesh: THREE.Mesh; baseRotY: number; phase: number }> = [];
  const flames: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const smokeWisps: Array<{ mesh: THREE.Mesh; baseY: number; baseX: number; phase: number }> = [];
  const birds: Array<{
    pivot: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    y: number;
    speed: number;
    phase: number;
  }> = [];

  // Shared prop geometries
  const barrelGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.32, 0.35, 0.76, 10));
  const barrelRimGeo = tracker.trackGeo(new THREE.TorusGeometry(0.33, 0.03, 6, 12));
  const crateGeo = tracker.trackGeo(new THREE.BoxGeometry(0.78, 0.72, 0.78));
  const sackGeo = tracker.trackGeo(new THREE.SphereGeometry(0.32, 8, 6));
  const ropeCoilGeo = tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.07, 6, 12));
  ropeCoilGeo.rotateX(Math.PI / 2);
  const poleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 8));
  const lampOrbGeo = tracker.trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const signPostGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 7));
  const signBoardGeo = tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.34, 0.08));
  const cairnGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.28, 0));

  const addBarrel = (wx: number, wz: number, yaw = 0, scale = 1) => {
    const wy = terrainFn(wx, wz) - 0.05;
    const g = new THREE.Group();
    const body = new THREE.Mesh(barrelGeo, woodMat);
    body.position.y = 0.38;
    body.castShadow = true;
    const rim = new THREE.Mesh(barrelRimGeo, brassMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.54;
    g.add(body, rim);
    g.scale.setScalar(scale);
    g.position.set(wx, wy, wz);
    g.rotation.y = yaw;
    group.add(g);
    propCount += 1;
  };

  const addCrate = (wx: number, wz: number, yaw = 0, scale = 1) => {
    const wy = terrainFn(wx, wz) - 0.04;
    const m = new THREE.Mesh(crateGeo, darkWoodMat);
    m.scale.setScalar(scale);
    m.position.set(wx, wy + 0.36 * scale, wz);
    m.rotation.y = yaw;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    propCount += 1;
  };

  const addSack = (wx: number, wz: number, scale = 1) => {
    const wy = terrainFn(wx, wz) - 0.04;
    const m = new THREE.Mesh(sackGeo, ropeMat);
    m.scale.set(1.1 * scale, 0.85 * scale, 0.95 * scale);
    m.position.set(wx, wy + 0.25 * scale, wz);
    m.castShadow = true;
    group.add(m);
    propCount += 1;
  };

  const addRopeCoil = (wx: number, wz: number) => {
    const wy = terrainFn(wx, wz) + 0.04;
    const m = new THREE.Mesh(ropeCoilGeo, ropeMat);
    m.position.set(wx, wy, wz);
    group.add(m);
    propCount += 1;
  };

  const staticDressingGroup = new THREE.Group();
  staticDressingGroup.name = 'CompassAtoll_StaticLampsAndFlora';
  const lampArmGeo = tracker.trackGeo(new THREE.BoxGeometry(0.65, 0.1, 0.1));
  const addLanternPost = (wx: number, wz: number) => {
    const wy = terrainFn(wx, wz) - 0.08;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, darkWoodMat);
    pole.position.y = 1.25;
    pole.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, darkWoodMat);
    arm.position.set(0.28, 2.38, 0);
    const orb = new THREE.Mesh(lampOrbGeo, lanternGlowMat);
    orb.position.set(0.55, 2.15, 0);
    g.add(pole, arm, orb);
    g.position.set(wx, wy, wz);
    g.rotation.y = rand() * Math.PI * 2;
    staticDressingGroup.add(g);
    propCount += 1;
  };

  const addSignpost = (wx: number, wz: number, yaw: number) => {
    const wy = terrainFn(wx, wz) - 0.08;
    const g = new THREE.Group();
    const post = new THREE.Mesh(signPostGeo, darkWoodMat);
    post.position.y = 0.95;
    post.castShadow = true;
    const board1 = new THREE.Mesh(signBoardGeo, woodMat);
    board1.position.set(0.22, 1.62, 0);
    board1.rotation.y = 0.18;
    const board2 = new THREE.Mesh(signBoardGeo, sailCreamMat);
    board2.scale.set(0.86, 0.86, 1);
    board2.position.set(-0.18, 1.25, 0.05);
    board2.rotation.y = -0.35;
    g.add(post, board1, board2);
    g.position.set(wx, wy, wz);
    g.rotation.y = yaw;
    group.add(g);
    propCount += 1;
  };

  const addBannerFlag = (wx: number, wz: number, height: number, mat: THREE.Material, phase: number) => {
    const wy = terrainFn(wx, wz) - 0.1;
    const pole = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.07, 0.1, height, 8)),
      darkWoodMat
    );
    pole.position.set(wx, wy + height * 0.5, wz);
    pole.castShadow = true;
    const cloth = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(1.75, 0.82, 4, 1)),
      mat
    );
    cloth.position.set(wx + 0.88, wy + height - 0.52, wz);
    cloth.castShadow = true;
    group.add(pole, cloth);
    banners.push({ mesh: cloth, baseRotY: 0, phase });
    propCount += 1;
  };

  // =========================================================================
  // 1. DOMINANT SUMMIT LANDMARK: Compass Watchtower (Visible from Everywhere!)
  // =========================================================================
  const wtX = dressingLayout ? dressingLayout.summitTower.x : beaconPos.x;
  const wtZ = dressingLayout ? dressingLayout.summitTower.z : beaconPos.z + 6.4;
  const wtGroundY = terrainFn(wtX, wtZ) - 0.35;
  const tower = new THREE.Group();
  tower.position.set(wtX, wtGroundY, wtZ);

  // Heavy mossy stone bastion base
  const bastion = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(4.4, 5.2, 2.6, 8)),
    stoneMat
  );
  bastion.position.y = 1.3;
  bastion.castShadow = true;
  bastion.receiveShadow = true;

  // Tapered main stone tower shaft (10.5m)
  const shaft = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.35, 3.35, 10.5, 12)),
    stoneMat
  );
  shaft.position.y = 7.4;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  // Terracotta accent stripe band
  const band = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.68, 2.82, 1.35, 12)),
    terracottaMat
  );
  band.position.y = 9.2;

  // Timber observation gallery & railing posts
  const gallery = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(3.4, 3.15, 0.48, 12)),
    woodMat
  );
  gallery.position.y = 12.65;
  gallery.castShadow = true;

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.25, 6)),
      darkWoodMat
    );
    post.position.set(Math.cos(a) * 3.05, 13.4, Math.sin(a) * 3.05);
    tower.add(post);
  }
  const railRing = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(3.05, 0.08, 6, 16)),
    darkWoodMat
  );
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 13.95;

  // Glowing lantern room glass core + roof spire + brass windvane
  const lanternRoom = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 2.1, 10)),
    lanternGlowMat
  );
  lanternRoom.position.y = 13.85;

  const towerRoof = new THREE.Mesh(
    tracker.trackGeo(new THREE.ConeGeometry(2.9, 2.9, 8)),
    terracottaMat
  );
  towerRoof.position.y = 16.25;
  towerRoof.castShadow = true;

  const vanePivot = new THREE.Group();
  vanePivot.position.y = 18.0;
  const vaneMast = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 6)),
    brassMat
  );
  const vaneArrow = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(2.0, 0.18, 0.08)),
    brassMat
  );
  vaneArrow.position.y = 0.55;
  vanePivot.add(vaneMast, vaneArrow);

  // Rotating volumetric golden light beam
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 13.95;
  const beamMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const beamGeo = tracker.trackGeo(new THREE.ConeGeometry(4.2, 26, 14, 1, true));
  beamGeo.rotateX(Math.PI / 2);
  beamGeo.translate(0, 0, 14);
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  beamPivot.add(beamA, beamB);

  tower.add(bastion, shaft, band, gallery, railRing, lanternRoom, towerRoof, vanePivot, beamPivot);
  group.add(tower);

  // 4 Hero fluttering banners framing the upper cliff watchtower terrace
  [
    [-8.5, 22.0, bannerRedMat],
    [8.5, 22.0, bannerTealMat],
    [-11.0, 32.5, bannerTealMat],
    [11.0, 32.5, bannerRedMat],
  ].forEach(([bdx, bdz, bMat], idx) => {
    addBannerFlag(
      islandCenter.x + (bdx as number),
      islandCenter.z + (bdz as number),
      5.2,
      bMat as THREE.Material,
      idx * 1.4
    );
  });

  // =========================================================================
  // 2. TIERED ARCHITECTURE: Retaining Terrace Walls, Timber Steps & Awning
  // =========================================================================
  const wallSegGeo = tracker.trackGeo(new THREE.BoxGeometry(6.2, 2.2, 1.35));
  [-18.5, -12.0, 12.0, 18.5].forEach((wdx, idx) => {
    const wx = islandCenter.x + wdx;
    const wz = islandCenter.z - 25.5 + Math.abs(wdx) * 0.08;
    const wy = terrainFn(wx, wz) - 0.85;
    const wall = new THREE.Mesh(wallSegGeo, stoneMat);
    wall.position.set(wx, wy + 0.9, wz);
    wall.rotation.y = (idx < 2 ? 0.14 : -0.14);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    propCount += 1;
  });

  // Broad wooden terrace steps leading from Beach Cove -> Middle Terrace
  const stepGeo = tracker.trackGeo(new THREE.BoxGeometry(4.4, 0.24, 1.05));
  for (let s = 0; s < 10; s++) {
    const sz = islandCenter.z - 39.0 + s * 1.35;
    const sx = islandCenter.x;
    const sy = terrainFn(sx, sz);
    const step = new THREE.Mesh(stepGeo, woodMat);
    step.position.set(sx, sy + 0.05, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
    propCount += 1;
  }

  // Timber dock bollards with draped rope lines extending from main pier
  [-1.9, 1.9].forEach((rx) => {
    for (let p = 0; p < 4; p++) {
      const bz = islandCenter.z - 71.0 + p * 2.8;
      const bollard = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.19, 0.92, 8)),
        darkWoodMat
      );
      bollard.position.set(islandCenter.x + rx, 0.56, bz);
      bollard.castShadow = true;
      group.add(bollard);
      propCount += 1;
    }
  });

  // =========================================================================
  // 3. THREE NEIGHBORING HORIZON MINI-ISLETS / SEA STACKS
  // =========================================================================
  // 3a. West Natural Stone Sea-Arch Islet
  const archSpec = dressingLayout?.horizonIslets[0];
  const archIslet = new THREE.Group();
  archIslet.position.set(
    archSpec ? archSpec.x : islandCenter.x - 88,
    -0.4,
    archSpec ? archSpec.z : islandCenter.z + 28
  );
  const archBase = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(11, 16, 5.2, 10)),
    cliffRockMat
  );
  archBase.position.y = 2.0;
  const archLegL = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(5.5, 13, 6.2)),
    stoneMat
  );
  archLegL.position.set(-7.5, 6.2, 0);
  const archLegR = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(5.5, 11.5, 6.2)),
    stoneMat
  );
  archLegR.position.set(7.5, 5.5, 0);
  const archSpan = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(20.5, 3.8, 6.8)),
    stoneMat
  );
  archSpan.position.set(0, 12.2, 0);
  const archPalm = buildStylizedPalmGroup(
    1.85,
    991,
    darkWoodMat,
    palmLeafMat,
    palmLeafAltMat,
    coconutMat,
    tracker,
    'low'
  );
  archPalm.position.set(2.0, 14.0, 0);
  archIslet.add(archBase, archLegL, archLegR, archSpan, archPalm);
  group.add(archIslet);

  // 3b. East Sunken Wreck Shoal (tilted half-submerged wooden hull + broken mast)
  const wreckSpec = dressingLayout?.horizonIslets[1];
  const wreckIslet = new THREE.Group();
  wreckIslet.position.set(
    wreckSpec ? wreckSpec.x : islandCenter.x + 92,
    -0.2,
    wreckSpec ? wreckSpec.z : islandCenter.z - 36
  );
  const shoal = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(9.5, 1)),
    cliffRockMat
  );
  shoal.scale.set(1.3, 0.42, 0.95);
  shoal.position.y = 0.8;
  const hull = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(11.5, 3.2, 4.4)),
    darkWoodMat
  );
  hull.position.set(1.5, 1.8, 2.2);
  hull.rotation.set(0.18, 0.42, -0.24);
  const brokenMast = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 9.5, 7)),
    woodMat
  );
  brokenMast.position.set(1.8, 5.6, 2.5);
  brokenMast.rotation.z = -0.32;
  const wreckLantern = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.55, 8, 6)),
    lanternGlowMat
  );
  wreckLantern.position.set(3.2, 9.6, 2.5);
  wreckIslet.add(shoal, hull, brokenMast, wreckLantern);
  group.add(wreckIslet);

  // 3c. South-East Tall Ruin Spire Sea-Stack
  const spireSpec = dressingLayout?.horizonIslets[2];
  const spireIslet = new THREE.Group();
  spireIslet.position.set(
    spireSpec ? spireSpec.x : islandCenter.x + 84,
    -0.4,
    spireSpec ? spireSpec.z : islandCenter.z + 66
  );
  const stackA = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(5.5, 10.5, 19, 9)),
    cliffRockMat
  );
  stackA.position.y = 9.0;
  const stackCol = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.35, 7.5, 8)),
    stoneMat
  );
  stackCol.position.set(-1.5, 21.5, 0);
  const stackFlag = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(4.2, 1.8, 3, 1)),
    bannerRedMat
  );
  stackFlag.position.set(0.8, 24.4, 0);
  banners.push({ mesh: stackFlag, baseRotY: 0.2, phase: 2.3 });
  spireIslet.add(stackA, stackCol, stackFlag);
  group.add(spireIslet);

  // =========================================================================
  // 4. DENSE CLUSTERED PROP DRESSING (85+ Small Grounded Props — No Grid!)
  // =========================================================================

  // --- Cluster A: Harbor Pier & Beach Cove ---
  const coveX = islandCenter.x;
  const coveZ = islandCenter.z - 58.0;
  // Overturned wooden rowboat resting on sandy beach
  const boatX = coveX - 11.5;
  const boatZ = coveZ + 4.2;
  const boatGroup = new THREE.Group();
  const boatShell = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.95, 1.25, 4.4, 10, 1, false, 0, Math.PI)),
    darkWoodMat
  );
  boatShell.rotation.z = Math.PI / 2;
  boatShell.rotation.x = Math.PI;
  boatShell.position.y = 0.65;
  boatShell.castShadow = true;
  boatGroup.add(boatShell);
  boatGroup.position.set(boatX, terrainFn(boatX, boatZ) - 0.12, boatZ);
  boatGroup.rotation.y = 0.45;
  group.add(boatGroup);
  propCount += 1;

  // Cove cargo clusters (barrels, crates, sacks, ropes, lanterns, signposts)
  [
    [4.4, -61.5], [5.3, -61.2], [4.9, -60.3], [-4.8, -60.8],
    [-5.6, -59.9], [11.2, -55.5], [12.0, -54.8], [-10.2, -53.0],
  ].forEach(([dx, dz], idx) => {
    const wx = islandCenter.x + dx;
    const wz = islandCenter.z + dz;
    if (idx % 3 === 0) addBarrel(wx, wz, idx * 0.6, 0.92 + (idx % 2) * 0.16);
    else if (idx % 3 === 1) addCrate(wx, wz, idx * 0.45, 0.9 + (idx % 2) * 0.22);
    else addSack(wx, wz, 1.0);
  });
  addRopeCoil(coveX - 3.6, coveZ - 2.6);
  addRopeCoil(coveX + 3.8, coveZ - 1.9);
  addLanternPost(coveX - 3.4, coveZ - 4.2);
  addLanternPost(coveX + 3.4, coveZ - 4.2);
  addLanternPost(coveX - 4.2, islandCenter.z - 46.5);
  addLanternPost(coveX + 4.2, islandCenter.z - 46.5);
  addSignpost(coveX + 3.2, coveZ + 3.4, -0.5);

  // --- Cluster B: Middle Terrace Market Village & Campfire Clearing ---
  const campX = islandCenter.x + 15.5;
  const campZ = islandCenter.z - 19.5;
  const campY = terrainFn(campX, campZ);
  const campGroup = new THREE.Group();
  campGroup.position.set(campX, campY, campZ);
  for (let r = 0; r < 8; r++) {
    const a = (r / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(cairnGeo, cliffRockMat);
    stone.position.set(Math.cos(a) * 1.15, 0.14, Math.sin(a) * 1.15);
    stone.scale.set(1.1, 0.72, 1.0);
    campGroup.add(stone);
  }
  for (let f = 0; f < 3; f++) {
    const flame = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.24, 0.85, 6)),
      emberMat
    );
    flame.position.set((f - 1) * 0.22, 0.42, (f % 2 - 0.5) * 0.16);
    campGroup.add(flame);
    flames.push({ mesh: flame, phase: f * 1.9 });
  }
  const smokeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.4,
      roughness: 0.95,
    })
  );
  for (let s = 0; s < 3; s++) {
    const wisp = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.32, 7, 6)), smokeMat);
    wisp.position.set(0, 1.1 + s * 0.65, 0);
    campGroup.add(wisp);
    smokeWisps.push({ mesh: wisp, baseY: 1.1 + s * 0.65, baseX: 0, phase: s * 0.34 });
  }
  // 2 log benches around campfire
  for (const ang of [0.6, 3.7]) {
    const bench = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.26, 2.2, 8)),
      darkWoodMat
    );
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = ang;
    bench.position.set(Math.cos(ang + 1.5) * 2.5, 0.24, Math.sin(ang + 1.5) * 2.5);
    bench.castShadow = true;
    campGroup.add(bench);
    propCount += 1;
  }
  group.add(campGroup);
  propCount += 1;

  // Village supply clusters around the flanking huts & crossroads
  [
    [-12.2, -21.8], [-11.5, -22.6], [-13.0, -19.2], [-12.6, -18.2],
    [10.8, -19.8], [11.6, -18.9], [10.4, -17.6], [19.2, -16.4],
    [18.4, -17.2], [6.4, -22.5], [7.2, -21.8], [-6.8, -22.4],
    [-25.5, -16.5], [-26.4, -15.8], [26.2, -16.8], [25.4, -15.6],
    [-29.2, 9.5], [-28.0, 10.6], [28.4, 8.8], [29.6, 9.9],
  ].forEach(([dx, dz], idx) => {
    const wx = islandCenter.x + dx;
    const wz = islandCenter.z + dz;
    if (idx % 4 === 0) addBarrel(wx, wz, idx * 0.5, 0.95);
    else if (idx % 4 === 1) addCrate(wx, wz, idx * 0.7, 0.95);
    else if (idx % 4 === 2) addSack(wx, wz, 1.08);
    else addRopeCoil(wx, wz);
  });

  // Lanterns & signposts marking crossroads
  [
    [-4.2, -25.2], [4.2, -25.2],
    [-4.8, -18.0], [4.8, -18.0],
    [-5.5, -8.5], [5.5, -8.5],
    [-5.2, 3.8], [5.2, 3.8],
    [-4.6, 15.8], [4.6, 15.8],
    [-5.8, 24.5], [5.8, 24.5],
  ].forEach(([ldx, ldz]) => addLanternPost(islandCenter.x + ldx, islandCenter.z + ldz));
  addSignpost(islandCenter.x - 4.4, islandCenter.z - 22.8, 0.55);
  addSignpost(islandCenter.x + 5.8, islandCenter.z + 4.8, -0.35);

  // Extra jungle flora clusters enriching cliff flanks & cove edge
  const flowerPalette = [0xf9a8d4, 0xfdba74, 0xfde047, 0x93c5fd];
  const floraMatCache: JungleFloraMaterialCache = { flowerByHex: new Map() };
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + 0.15;
    const rad = 24 + (i % 3) * 11;
    const fx = islandCenter.x + Math.cos(ang) * rad;
    const fz = islandCenter.z + Math.sin(ang) * rad;
    if (compassSpec && isIslandCoordProtected(compassSpec, fx, fz, 0.3)) continue;
    const fy = terrainFn(fx, fz);
    if (fy < 0.35) continue;
    const bush = buildJungleFloraCluster(
      0.88 + (i % 3) * 0.18,
      7100 + i * 83,
      palmLeafMat,
      palmLeafAltMat,
      i % 2 === 0 ? flowerPalette[i % flowerPalette.length] : null,
      tracker, floraMatCache
    );
    bush.position.set(fx, fy - 0.1, fz);
    staticDressingGroup.add(bush);
    propCount += 1;
  }

  // Brass lookout spyglass on watchtower cliff edge overlooking the cove
  const sgX = islandCenter.x - 5.2;
  const sgZ = islandCenter.z + 18.8;
  const spyglass = new THREE.Group();
  const tripod = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.22, 1.3, 6)),
    darkWoodMat
  );
  tripod.position.y = 0.65;
  const scope = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 1.05, 8)),
    brassMat
  );
  scope.rotation.x = Math.PI / 2 - 0.12;
  scope.position.set(0, 1.35, -0.15);
  spyglass.add(tripod, scope);
  spyglass.position.set(sgX, terrainFn(sgX, sgZ) - 0.08, sgZ);
  spyglass.rotation.y = Math.PI;
  group.add(spyglass);
  propCount += 1;

  disposables.push(batchStaticMeshesByMaterial(staticDressingGroup));
  group.add(staticDressingGroup);

  // --- Biome Hero Sundial, Statues, Fences, Vine Curtains & 6 Instanced Flora Layers ---
  if (compassSpec && dressingLayout) {
    propCount += buildBiomeDressingLayers({
      island: compassSpec,
      layout: dressingLayout,
      terrainFn,
      group,
      tracker,
      mats: {
        stoneMat,
        cliffRockMat,
        woodMat,
        darkWoodMat,
        ropeMat,
        brassMat,
        accentMat: terracottaMat,
        beaconGlowMat: lanternGlowMat,
        foliageMat: palmLeafMat,
        foliageAltMat: palmLeafAltMat,
        snowMat: sailCreamMat,
        iceMat: brassMat,
      },
      qualityTier,
    });
  }

  // =========================================================================
  // 5. AMBIENT LIFE: Shore Foam Wave Ring, Soaring Seabirds & Sun Motes
  // =========================================================================
  const foamRingGeo = tracker.trackGeo(
    new THREE.RingGeometry(islandRadius - 3.8, islandRadius + 2.6, 64)
  );
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamRingMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  const foamRing = new THREE.Mesh(foamRingGeo, foamRingMat);
  foamRing.position.set(islandCenter.x, 0.08, islandCenter.z);
  group.add(foamRing);

  // 5 stylized gliding seabirds circling high above the cliffs & islets
  const wingGeo = tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.06, 0.42));
  const birdMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
  );
  for (let b = 0; b < 5; b++) {
    const pivot = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.56;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.56;
    pivot.add(lw, rw);
    group.add(pivot);
    birds.push({
      pivot,
      leftWing: lw,
      rightWing: rw,
      cx: islandCenter.x + (b - 2) * 14,
      cz: islandCenter.z + (b % 2 === 0 ? -10 : 14),
      rx: 28 + b * 6,
      rz: 22 + b * 5,
      y: 20 + b * 2.8,
      speed: 0.16 + b * 0.025,
      phase: b * 1.35,
    });
  }

  // Sunlit floating pollen/air motes
  const moteCount = 48;
  const motePositions = new Float32Array(moteCount * 3);
  const moteBaseY = new Float32Array(moteCount);
  for (let m = 0; m < moteCount; m++) {
    const a = rand() * Math.PI * 2;
    const rad = 6 + rand() * 48;
    motePositions[m * 3] = islandCenter.x + Math.cos(a) * rad;
    const by = 2.5 + rand() * 14.5;
    motePositions[m * 3 + 1] = by;
    moteBaseY[m] = by;
    motePositions[m * 3 + 2] = islandCenter.z + Math.sin(a) * rad;
  }
  const moteGeo = tracker.trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = tracker.trackMat(
    new THREE.PointsMaterial({
      color: 0xfef9c3,
      size: 0.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  const update = (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;

    // Rotating watchtower light beam & weathervane
    beamPivot.rotation.y = elapsed * 0.42;
    vanePivot.rotation.y = Math.sin(elapsed * 0.65) * 0.45;

    // Breathing coastal wave foam ring
    const wave = Math.sin(elapsed * 1.15);
    foamRing.scale.setScalar(1.0 + wave * 0.024);
    foamRingMat.opacity = 0.36 + (wave * 0.5 + 0.5) * 0.2;

    // Fluttering pennant banners
    for (let i = 0; i < banners.length; i++) {
      const bn = banners[i];
      bn.mesh.rotation.y = bn.baseRotY + Math.sin(elapsed * 3.1 + bn.phase) * 0.24;
    }

    // Campfire flames & rising smoke wisps
    for (let i = 0; i < flames.length; i++) {
      const fl = flames[i];
      const s = 0.85 + Math.sin(elapsed * 8.4 + fl.phase) * 0.22;
      fl.mesh.scale.set(0.95, s, 0.95);
    }
    for (let i = 0; i < smokeWisps.length; i++) {
      const sm = smokeWisps[i];
      const p = (elapsed * 0.45 + sm.phase) % 1;
      sm.mesh.position.y = sm.baseY + p * 2.2;
      sm.mesh.position.x = sm.baseX + Math.sin(elapsed * 1.4 + sm.phase * 5) * 0.35;
      sm.mesh.scale.setScalar(0.7 + p * 0.95);
    }

    // Soaring seabirds
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i];
      const ang = elapsed * b.speed + b.phase;
      const nx = b.cx + Math.cos(ang) * b.rx;
      const nz = b.cz + Math.sin(ang) * b.rz;
      b.pivot.position.set(nx, b.y + Math.sin(elapsed * 1.2 + b.phase) * 0.65, nz);
      b.pivot.rotation.y = -ang;
      const flap = Math.sin(elapsed * 4.2 + b.phase) * 0.36;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Gentle sunlit floating motes
    const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    for (let m = 0; m < moteCount; m++) {
      posAttr.setY(m, moteBaseY[m] + Math.sin(elapsed * 0.85 + m * 0.7) * 0.65);
    }
    posAttr.needsUpdate = true;
  };

  return {
    group,
    propCount,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
