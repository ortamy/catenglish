import * as THREE from 'three';
import {
  buildIslandDressingLayout,
  isIslandCoordProtected,
} from '../engine/archipelagoDressingLayout';
import { type ArchipelagoIslandSpec } from '../engine/meowlandArchipelagoEngine';
import { type MeowlandQualityTier } from '../engine/meowlandQualityEngine';
import { buildBiomeDressingLayers } from './islandBiomeDressingHelper';
import {
  buildJungleFloraCluster,
  buildStylizedPalmGroup,
  buildStylizedPineGroup,
  createMossyStonePbrSet,
  createTimberTexture,
  type ArtAssetTracker,
  type PbrTextureSet,
} from './meowlandArtCore';

export interface ArchipelagoIslandDressingRuntime {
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

function seedFromId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isInsideWaterFeature(
  island: ArchipelagoIslandSpec,
  wx: number,
  wz: number,
  pad = 1.6
): boolean {
  for (const wf of island.waterFeatures) {
    const ex = (wx - wf.x) / Math.max(0.5, wf.radiusX + pad);
    const ez = (wz - wf.z) / Math.max(0.5, wf.radiusZ + pad);
    if (ex * ex + ez * ez <= 1.0) return true;
  }
  return false;
}

function hexToCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/**
 * Rich biome-distinct landmark tower, 3 horizon mini-islets, tiered retaining
 * walls & terrace steps, 90+ grounded props, instanced micro-dressing, and
 * ambient life (shore foam, seabirds, flames/smoke, motes or falling snow) for
 * the 7 enlarged 3-tier offshore islands outside Compass Atoll.
 *
 * Zero per-frame allocations; full deterministic disposal.
 */
export function buildArchipelagoIslandDressing(
  island: ArchipelagoIslandSpec,
  terrainFn: (x: number, z: number) => number,
  maxAnisotropy = 4,
  options?: {
    qualityTier?: MeowlandQualityTier;
    sharedStoneSet?: PbrTextureSet;
    sharedTimberTex?: THREE.Texture;
  }
): ArchipelagoIslandDressingRuntime {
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
  group.name = `ArchipelagoDressing_${island.id}`;
  const dressingLayout = buildIslandDressingLayout(island);
  const rand = mulberry32(seedFromId(island.id));
  const scaleR = island.radius / 68;
  const cx = island.center.x;
  const cz = island.center.z;
  let propCount = 0;

  const isNorthern = island.climate === 'northern';
  const isDesert = island.climate === 'desert';
  const isAurora = island.climate === 'aurora';
  const isMist = island.climate === 'mist';
  const isWarmPalm =
    island.climate === 'coral' ||
    island.climate === 'tropical' ||
    island.climate === 'subtropical';

  // --- Shared Biome-Styled PBR Materials (cached across LOD swaps when supplied) ---
  const stonePbr =
    options?.sharedStoneSet ??
    createMossyStonePbrSet({
      baseHex: isNorthern
        ? '#c8d6e5'
        : isDesert
          ? '#e8c996'
          : isAurora
            ? '#d8d0f2'
            : isMist
              ? '#d7e0ea'
              : hexToCss(island.stoneColorHex),
      mortarHex: isNorthern ? '#64748b' : isDesert ? '#9c7844' : isAurora ? '#7c6ca8' : '#5e5b52',
      mossHex: isWarmPalm ? '#4ca358' : isMist ? '#6b9080' : '#738d6e',
      mossAmount: isDesert || isNorthern ? 0.06 : isAurora ? 0.14 : 0.36,
      repeat: [2.0, 2.0],
      seed: 1000 + (seedFromId(island.id) % 8000),
      anisotropy: maxAnisotropy,
    });
  if (!options?.sharedStoneSet) {
    disposables.push(stonePbr);
  }

  const stoneMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: stonePbr.map,
      roughnessMap: stonePbr.roughnessMap,
      bumpMap: stonePbr.bumpMap,
      bumpScale: 0.075,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const cliffRockMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern
        ? 0x7b93ab
        : isDesert
          ? 0xc49c63
          : isAurora
            ? 0x6d6990
            : isMist
              ? 0x7c8e9e
              : 0x868173,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const timberHex = isNorthern ? '#7a5941' : isAurora ? '#8b735f' : isDesert ? '#a97a4a' : '#b88652';
  const timberTex =
    options?.sharedTimberTex ??
    tracker.trackTex(createTimberTexture(timberHex, maxAnisotropy, [1, 1]));
  const woodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.78, metalness: 0.02 })
  );
  const darkWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: isNorthern ? 0x453226 : 0x5d4129, roughness: 0.86 })
  );
  const accentMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: island.roofColorHex, roughness: 0.6 })
  );
  const whitewashMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isDesert ? 0xf6e6c8 : isAurora ? 0xf3f0ff : 0xf8fafc,
      roughness: 0.78,
    })
  );
  const bannerPrimaryMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: island.beaconColorHex,
      roughness: 0.74,
      side: THREE.DoubleSide,
    })
  );
  const bannerSecondaryMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: island.roofColorHex,
      roughness: 0.76,
      side: THREE.DoubleSide,
    })
  );
  const ropeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: isNorthern ? 0xb5b8c2 : 0xd6c39c, roughness: 0.94 })
  );
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern ? 0x94a3b8 : 0xd9a441,
      roughness: 0.32,
      metalness: 0.72,
    })
  );
  const snowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.66, metalness: 0.04 })
  );
  const iceMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16,
      roughness: 0.18,
      metalness: 0.2,
    })
  );
  const beaconGlowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: island.beaconColorHex,
      emissiveIntensity: 1.45,
      roughness: 0.22,
    })
  );
  const lanternGlowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern ? 0xe0f2fe : 0xfef3c7,
      emissive: isNorthern ? 0x38bdf8 : 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.25,
    })
  );
  const emberMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.75,
      roughness: 0.28,
    })
  );
  const foliageMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: island.climate === 'tropical' ? 0x269e68 : isMist ? 0x2d7a64 : 0x3ea85a,
      roughness: 0.74,
    })
  );
  const foliageAltMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: island.climate === 'tropical' ? 0x45c77e : isMist ? 0x4d9d7e : 0x67be5a,
      roughness: 0.7,
    })
  );
  const coconutMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6d4727, roughness: 0.84 })
  );

  // Animation lists
  const banners: Array<{ mesh: THREE.Mesh; baseRotY: number; phase: number }> = [];
  const flames: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  const smokeWisps: Array<{ mesh: THREE.Mesh; baseY: number; baseX: number; phase: number }> = [];
  const spinPivots: Array<{ obj: THREE.Object3D; speed: number; axis: 'y' | 'z' }> = [];
  const swayPivots: Array<{ obj: THREE.Object3D; speed: number; amp: number; axis: 'x' | 'y' | 'z' }> = [];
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
  const barrelGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.31, 0.34, 0.76, 10));
  const barrelRimGeo = tracker.trackGeo(new THREE.TorusGeometry(0.32, 0.03, 6, 12));
  const crateGeo = tracker.trackGeo(new THREE.BoxGeometry(0.76, 0.7, 0.76));
  const sackGeo = tracker.trackGeo(new THREE.SphereGeometry(0.31, 8, 6));
  const ropeCoilGeo = tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.07, 6, 12));
  ropeCoilGeo.rotateX(Math.PI / 2);
  const poleGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.45, 8));
  const lampOrbGeo = tracker.trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const lampArmGeo = tracker.trackGeo(new THREE.BoxGeometry(0.62, 0.1, 0.1));
  const signPostGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.88, 7));
  const signBoardGeo = tracker.trackGeo(new THREE.BoxGeometry(1.12, 0.34, 0.08));
  const cairnGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.28, 0));

  const addBarrel = (wx: number, wz: number, yaw = 0, scale = 1) => {
    if (isInsideWaterFeature(island, wx, wz, 1.1)) return;
    const wy = terrainFn(wx, wz) - 0.05;
    if (wy < 0.12) return;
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
    if (isInsideWaterFeature(island, wx, wz, 1.1)) return;
    const wy = terrainFn(wx, wz) - 0.04;
    if (wy < 0.12) return;
    const m = new THREE.Mesh(crateGeo, darkWoodMat);
    m.scale.setScalar(scale);
    m.position.set(wx, wy + 0.35 * scale, wz);
    m.rotation.y = yaw;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    propCount += 1;
  };

  const addSack = (wx: number, wz: number, scale = 1) => {
    if (isInsideWaterFeature(island, wx, wz, 1.0)) return;
    const wy = terrainFn(wx, wz) - 0.04;
    if (wy < 0.12) return;
    const m = new THREE.Mesh(sackGeo, ropeMat);
    m.scale.set(1.1 * scale, 0.85 * scale, 0.95 * scale);
    m.position.set(wx, wy + 0.24 * scale, wz);
    m.castShadow = true;
    group.add(m);
    propCount += 1;
  };

  const addRopeCoil = (wx: number, wz: number) => {
    if (isInsideWaterFeature(island, wx, wz, 1.0)) return;
    const wy = terrainFn(wx, wz) + 0.04;
    if (wy < 0.12) return;
    const m = new THREE.Mesh(ropeCoilGeo, ropeMat);
    m.position.set(wx, wy, wz);
    group.add(m);
    propCount += 1;
  };

  const addLanternPost = (wx: number, wz: number) => {
    if (isInsideWaterFeature(island, wx, wz, 1.2)) return;
    const wy = terrainFn(wx, wz) - 0.08;
    if (wy < 0.12) return;
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, darkWoodMat);
    pole.position.y = 1.22;
    pole.castShadow = true;
    const arm = new THREE.Mesh(lampArmGeo, darkWoodMat);
    arm.position.set(0.28, 2.34, 0);
    const orb = new THREE.Mesh(lampOrbGeo, lanternGlowMat);
    orb.position.set(0.55, 2.12, 0);
    g.add(pole, arm, orb);
    g.position.set(wx, wy, wz);
    g.rotation.y = rand() * Math.PI * 2;
    group.add(g);
    propCount += 1;
  };

  const addSignpost = (wx: number, wz: number, yaw: number) => {
    if (isInsideWaterFeature(island, wx, wz, 1.2)) return;
    const wy = terrainFn(wx, wz) - 0.08;
    if (wy < 0.12) return;
    const g = new THREE.Group();
    const post = new THREE.Mesh(signPostGeo, darkWoodMat);
    post.position.y = 0.94;
    post.castShadow = true;
    const board1 = new THREE.Mesh(signBoardGeo, woodMat);
    board1.position.set(0.22, 1.6, 0);
    board1.rotation.y = 0.18;
    const board2 = new THREE.Mesh(signBoardGeo, whitewashMat);
    board2.scale.set(0.84, 0.84, 1);
    board2.position.set(-0.18, 1.22, 0.05);
    board2.rotation.y = -0.35;
    g.add(post, board1, board2);
    g.position.set(wx, wy, wz);
    g.rotation.y = yaw;
    group.add(g);
    propCount += 1;
  };

  const addBannerFlag = (
    wx: number,
    wz: number,
    height: number,
    mat: THREE.Material,
    phase: number
  ) => {
    const wy = terrainFn(wx, wz) - 0.12;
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

  const addRotatingBeam = (parent: THREE.Group, y: number, colorHex: number, length = 25) => {
    const beamPivot = new THREE.Group();
    beamPivot.position.y = y;
    const beamMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beamGeo = tracker.trackGeo(new THREE.ConeGeometry(4.0, length, 14, 1, true));
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, length * 0.54);
    const beamA = new THREE.Mesh(beamGeo, beamMat);
    const beamB = new THREE.Mesh(beamGeo, beamMat);
    beamB.rotation.y = Math.PI;
    beamPivot.add(beamA, beamB);
    parent.add(beamPivot);
    spinPivots.push({ obj: beamPivot, speed: 0.38, axis: 'y' });
  };

  // =========================================================================
  // 1. SIGNATURE BIOME SUMMIT LANDMARK TOWER (clear behind beacon shrine!)
  // =========================================================================
  const wtX = dressingLayout.summitTower.x;
  const wtZ = dressingLayout.summitTower.z;
  const wtY = terrainFn(wtX, wtZ) - 0.55;
  const tower = new THREE.Group();
  tower.position.set(wtX, wtY, wtZ);

  if (island.id === 'lantern-cove') {
    // Coral Lantern Lighthouse: striped tower, gallery, warm amber lantern room
    const base = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.4, 4.1, 2.5, 10)), stoneMat);
    base.position.y = 1.25;
    base.castShadow = true;
    const shaft = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.1, 3.0, 10.2, 14)), whitewashMat);
    shaft.position.y = 7.4;
    shaft.castShadow = true;
    const stripe1 = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.74, 2.9, 1.8, 14)), accentMat);
    stripe1.position.y = 4.9;
    const stripe2 = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.36, 2.52, 1.75, 14)), accentMat);
    stripe2.position.y = 9.3;
    const gallery = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.1, 2.9, 0.44, 14)), woodMat);
    gallery.position.y = 12.6;
    const rail = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.8, 0.08, 6, 18)), darkWoodMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 13.5;
    const glass = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 2.2, 12)), lanternGlowMat);
    glass.position.y = 13.9;
    const dome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(2.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      accentMat
    );
    dome.position.y = 14.9;
    const finial = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.32, 1.8, 8)), brassMat);
    finial.position.y = 17.5;
    tower.add(base, shaft, stripe1, stripe2, gallery, rail, glass, dome, finial);
    addRotatingBeam(tower, 13.9, 0xfef08a, 24);
  } else if (island.id === 'mist-observatory') {
    // Cloudcrest Observatory Dome Spire: tall limestone cylinder + cobalt slit dome + brass telescope
    const base = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.8, 4.3, 2.8, 12)), stoneMat);
    base.position.y = 1.4;
    const shaft = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.85, 3.25, 9.6, 14)), whitewashMat);
    shaft.position.y = 7.4;
    shaft.castShadow = true;
    const cornice = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.45, 3.2, 0.65, 14)), stoneMat);
    cornice.position.y = 12.4;
    const domePivot = new THREE.Group();
    domePivot.position.y = 12.7;
    const dome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(3.15, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      accentMat
    );
    const scope = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.34, 0.48, 3.8, 10)), brassMat);
    scope.rotation.x = Math.PI * 0.28;
    scope.position.set(0, 2.1, -2.5);
    const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.55, 10, 8)), beaconGlowMat);
    orb.position.y = 3.55;
    domePivot.add(dome, scope, orb);
    swayPivots.push({ obj: domePivot, speed: 0.22, amp: 0.55, axis: 'y' });
    const ring = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(3.85, 0.14, 8, 28)), brassMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 11.2;
    tower.add(base, shaft, cornice, domePivot, ring);
    addRotatingBeam(tower, 15.8, 0xbae6fd, 26);
  } else if (island.id === 'aurora-citadel') {
    // Starlight Citadel Spire: fluted marble needle tower + crystal ring + rotating aurora halo
    const plinth = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.6, 4.4, 2.6, 8)), stoneMat);
    plinth.position.y = 1.3;
    const shaft = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(1.75, 2.75, 11.6, 8)), whitewashMat);
    shaft.position.y = 8.1;
    shaft.castShadow = true;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const buttress = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.95, 7.2, 1.45)), stoneMat);
      buttress.position.set(Math.cos(a) * 2.55, 4.8, Math.sin(a) * 2.55);
      buttress.rotation.y = -a + Math.PI / 2;
      tower.add(buttress);
    }
    const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(1.55, 0)), beaconGlowMat);
    crystal.position.y = 15.4;
    const needle = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(1.35, 3.6, 8)), accentMat);
    needle.position.y = 18.2;
    const haloOuter = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(3.25, 0.14, 8, 32)),
      tracker.trackMat(
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72 })
      )
    );
    haloOuter.position.y = 15.4;
    haloOuter.rotation.x = Math.PI * 0.36;
    const haloInner = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(2.45, 0.12, 8, 28)),
      tracker.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.78 })
      )
    );
    haloInner.position.y = 15.4;
    haloInner.rotation.y = Math.PI * 0.3;
    spinPivots.push({ obj: crystal, speed: 0.9, axis: 'y' });
    spinPivots.push({ obj: haloOuter, speed: 0.48, axis: 'z' });
    spinPivots.push({ obj: haloInner, speed: -0.62, axis: 'y' });
    tower.add(plinth, shaft, crystal, needle, haloOuter, haloInner);
    addRotatingBeam(tower, 15.4, 0xd8b4fe, 28);
  } else if (island.id === 'oasis-dunes') {
    // Sun-Dial Sandstone Obelisk: stepped ziggurat base + tapered obelisk + solar disc
    const step1 = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(7.2, 1.9, 7.2)), stoneMat);
    step1.position.y = 0.95;
    step1.castShadow = true;
    const step2 = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(5.2, 1.8, 5.2)), stoneMat);
    step2.position.y = 2.65;
    const step3 = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(3.8, 1.2, 3.8)), accentMat);
    step3.position.y = 4.05;
    const obelisk = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.95, 1.85, 10.6, 4)), stoneMat);
    obelisk.rotation.y = Math.PI / 4;
    obelisk.position.y = 9.8;
    obelisk.castShadow = true;
    const pyramidion = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(1.38, 1.9, 4)), brassMat);
    pyramidion.rotation.y = Math.PI / 4;
    pyramidion.position.y = 16.0;
    const sunRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(1.9, 0.14, 8, 28)), brassMat);
    sunRing.position.y = 17.5;
    const sunDisc = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.9, 12, 10)), beaconGlowMat);
    sunDisc.position.y = 17.5;
    spinPivots.push({ obj: sunRing, speed: 0.45, axis: 'y' });
    tower.add(step1, step2, step3, obelisk, pyramidion, sunRing, sunDisc);
    addRotatingBeam(tower, 17.5, 0xfde68a, 27);
  } else if (island.id === 'coral-lagoon') {
    // Emerald Lagoon Bamboo Watch-Beacon: raised stilt tower + thatched pyramid roof
    const mound = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.2, 3.9, 1.5, 10)), stoneMat);
    mound.position.y = 0.75;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 12.2, 8)), woodMat);
        leg.position.set(sx * 1.95, 6.8, sz * 1.95);
        leg.rotation.z = sx * 0.08;
        leg.rotation.x = -sz * 0.08;
        leg.castShadow = true;
        tower.add(leg);
      }
    }
    const midDeck = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.4, 0.38, 4.4)), darkWoodMat);
    midDeck.position.y = 6.6;
    const topDeck = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(5.2, 0.46, 5.2)), woodMat);
    topDeck.position.y = 12.4;
    topDeck.castShadow = true;
    const cabin = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(1.55, 1.65, 2.3, 8)), lanternGlowMat);
    cabin.position.y = 13.7;
    const thatch = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(3.9, 3.4, 8)), accentMat);
    thatch.position.y = 16.5;
    thatch.castShadow = true;
    const spire = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 6)), brassMat);
    spire.position.y = 18.8;
    tower.add(mound, midDeck, topDeck, cabin, thatch, spire);
    addRotatingBeam(tower, 13.8, 0x99f6e4, 25);
  } else if (island.id === 'citrus-harbor') {
    // Belvedere Campanile Belltower: square Mediterranean cream tower + arched belfry + bronze bell
    const plinth = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(5.2, 2.4, 5.2)), stoneMat);
    plinth.position.y = 1.2;
    const body = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(3.9, 10.0, 3.9)), whitewashMat);
    body.position.y = 7.3;
    body.castShadow = true;
    const cornice = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.5, 0.48, 4.5)), accentMat);
    cornice.position.y = 12.4;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const col = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 3.2, 8)), whitewashMat);
        col.position.set(sx * 1.48, 14.2, sz * 1.48);
        tower.add(col);
      }
    }
    const bellPivot = new THREE.Group();
    bellPivot.position.y = 15.2;
    const bell = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.75, 1.3, 12)), brassMat);
    bell.position.y = -0.8;
    const bellGlow = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.32, 8, 6)), lanternGlowMat);
    bellGlow.position.y = -1.45;
    bellPivot.add(bell, bellGlow);
    swayPivots.push({ obj: bellPivot, speed: 1.8, amp: 0.2, axis: 'z' });
    const roof = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(3.55, 2.9, 4)), accentMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 17.2;
    roof.castShadow = true;
    const finial = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.36, 10, 8)), brassMat);
    finial.position.y = 18.8;
    tower.add(plinth, body, cornice, bellPivot, roof, finial);
    addRotatingBeam(tower, 14.2, 0xfed7aa, 25);
  } else {
    // Frost Hearth: Northern Frost Cairn Lighthouse with slate bastion, snow-capped roof & fire braziers
    const bastion = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(3.8, 4.6, 2.9, 8)), cliffRockMat);
    bastion.position.y = 1.45;
    bastion.castShadow = true;
    const shaft = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.25, 3.15, 9.8, 8)), stoneMat);
    shaft.position.y = 7.4;
    shaft.castShadow = true;
    const trim = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(2.9, 2.65, 0.72, 8)), accentMat);
    trim.position.y = 12.5;
    const chamber = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 2.35, 8)), beaconGlowMat);
    chamber.position.y = 14.0;
    const roof = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(2.95, 3.3, 8)), accentMat);
    roof.position.y = 16.7;
    roof.castShadow = true;
    const snowCap = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(2.35, 1.45, 8)), snowMat);
    snowCap.position.y = 17.75;
    // Two flanking warm glowing braziers on the bastion ledge
    for (const bx of [-3.0, 3.0]) {
      const bowl = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.55, 0.35, 0.55, 8)), cliffRockMat);
      bowl.position.set(bx, 3.05, -2.1);
      const fire = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.32, 0.95, 6)), emberMat);
      fire.position.set(bx, 3.7, -2.1);
      tower.add(bowl, fire);
      flames.push({ mesh: fire, phase: bx > 0 ? 1.5 : 0.2 });
    }
    tower.add(bastion, shaft, trim, chamber, roof, snowCap);
    addRotatingBeam(tower, 14.0, 0x67e8f9, 28);
  }
  group.add(tower);

  // 4 fluttering summit banners framing the upper cliff monument
  [
    [-9.2 * scaleR, -6.2 * scaleR, bannerSecondaryMat],
    [9.2 * scaleR, -6.2 * scaleR, bannerPrimaryMat],
    [-11.2 * scaleR, 6.2 * scaleR, bannerPrimaryMat],
    [11.2 * scaleR, 6.2 * scaleR, bannerSecondaryMat],
  ].forEach(([dx, dz, mat], idx) => {
    addBannerFlag(
      island.hillCenter.x + (dx as number),
      island.hillCenter.z + (dz as number),
      4.9,
      mat as THREE.Material,
      idx * 1.45
    );
  });

  // =========================================================================
  // 2. TIERED ARCHITECTURE: Retaining Walls, Broad Terrace Steps & Bollards
  // =========================================================================
  const wallSegGeo = tracker.trackGeo(new THREE.BoxGeometry(5.6 * scaleR, 2.2, 1.3));
  [-18.2 * scaleR, -11.6 * scaleR, 11.6 * scaleR, 18.2 * scaleR].forEach((wdx, idx) => {
    const wx = cx + wdx;
    const wz = cz - 25.5 * scaleR + Math.abs(wdx) * 0.08;
    const wy = terrainFn(wx, wz) - 0.85;
    const wall = new THREE.Mesh(wallSegGeo, stoneMat);
    wall.position.set(wx, wy + 0.9, wz);
    wall.rotation.y = idx < 2 ? 0.14 : -0.14;
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    propCount += 1;
  });

  const stepGeo = tracker.trackGeo(new THREE.BoxGeometry(4.2, 0.24, 1.0));
  for (let s = 0; s < 10; s++) {
    const sz = cz - 39.0 * scaleR + s * 1.35 * scaleR;
    const sy = terrainFn(cx, sz);
    const step = new THREE.Mesh(stepGeo, woodMat);
    step.position.set(cx, sy + 0.05, sz);
    step.receiveShadow = true;
    step.castShadow = true;
    group.add(step);
    propCount += 1;
  }

  // Mooring bollards along each island's actual pier coordinates
  const pierLen = Math.max(2, island.pierEndZ - island.pierStartZ);
  [-1.9, 1.9].forEach((rx) => {
    for (let p = 0; p < 4; p++) {
      const bz = island.pierStartZ + 0.7 + (p / 3) * (pierLen - 1.4);
      const bollard = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 0.92, 8)),
        darkWoodMat
      );
      bollard.position.set(cx + rx, 0.56, bz);
      bollard.castShadow = true;
      group.add(bollard);
      propCount += 1;
    }
  });

  // =========================================================================
  // 3. THREE NEIGHBORING HORIZON MINI-ISLETS (stay well inside OPEN_SEA_BOUNDS)
  // =========================================================================
  // 3a. West Natural Sea-Arch Islet
  const archSpec = dressingLayout.horizonIslets[0];
  const archIslet = new THREE.Group();
  archIslet.position.set(archSpec.x, -0.4, archSpec.z);
  const archBase = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(9.5, 13.5, 4.8, 10)),
    isNorthern ? iceMat : cliffRockMat
  );
  archBase.position.y = 1.9;
  const archLegL = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.8, 11.5, 5.4)), stoneMat);
  archLegL.position.set(-6.4, 5.5, 0);
  const archLegR = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.8, 10.5, 5.4)), stoneMat);
  archLegR.position.set(6.4, 5.0, 0);
  const archSpan = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(17.5, 3.3, 6.0)), stoneMat);
  archSpan.position.set(0, 10.8, 0);
  archIslet.add(archBase, archLegL, archLegR, archSpan);
  if (isNorthern) {
    const cap = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(17.8, 0.85, 6.2)), snowMat);
    cap.position.set(0, 12.6, 0);
    archIslet.add(cap);
  } else if (!isDesert) {
    const crownTree = isWarmPalm
      ? buildStylizedPalmGroup(1.55, 701 + seedFromId(island.id) % 50, darkWoodMat, foliageMat, foliageAltMat, coconutMat, tracker, 'low')
      : buildStylizedPineGroup(1.4, false, darkWoodMat, foliageMat, foliageAltMat, snowMat, tracker);
    crownTree.position.set(1.8, 12.4, 0);
    archIslet.add(crownTree);
  }
  group.add(archIslet);

  // 3b. East Outcrop / Sunken Hull / Ice-Floe Shoal with Glowing Buoy Lantern
  const wreckSpec = dressingLayout.horizonIslets[1];
  const wreckIslet = new THREE.Group();
  wreckIslet.position.set(wreckSpec.x, -0.2, wreckSpec.z);
  const shoal = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(8.2, 1)),
    isNorthern ? iceMat : cliffRockMat
  );
  shoal.scale.set(1.28, 0.4, 0.94);
  shoal.position.y = 0.75;
  const hull = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(10.0, 2.8, 4.0)), darkWoodMat);
  hull.position.set(1.2, 1.7, 1.8);
  hull.rotation.set(0.16, 0.38, -0.22);
  const brokenMast = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.26, 8.6, 7)), woodMat);
  brokenMast.position.set(1.5, 5.2, 2.0);
  brokenMast.rotation.z = -0.3;
  const wreckLantern = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.5, 8, 6)), lanternGlowMat);
  wreckLantern.position.set(2.8, 8.9, 2.0);
  wreckIslet.add(shoal, hull, brokenMast, wreckLantern);
  group.add(wreckIslet);

  // 3c. South-East Tall Ruin Spire Stack with fluttering pennant
  const spireSpec = dressingLayout.horizonIslets[2];
  const spireIslet = new THREE.Group();
  spireIslet.position.set(spireSpec.x, -0.4, spireSpec.z);
  const stackA = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(4.8, 9.2, 16.5, 9)),
    isNorthern ? cliffRockMat : cliffRockMat
  );
  stackA.position.y = 8.0;
  const stackCol = new THREE.Mesh(
    tracker.trackGeo(
      isDesert
        ? new THREE.CylinderGeometry(0.65, 1.45, 7.2, 4)
        : new THREE.CylinderGeometry(0.95, 1.25, 6.8, 8)
    ),
    stoneMat
  );
  stackCol.position.set(-1.1, 18.8, 0);
  if (isNorthern) {
    const cap = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(4.6, 2.2, 9)), snowMat);
    cap.position.y = 17.2;
    spireIslet.add(cap);
  }
  const stackFlag = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(3.8, 1.65, 3, 1)),
    bannerSecondaryMat
  );
  stackFlag.position.set(1.0, 21.5, 0);
  banners.push({ mesh: stackFlag, baseRotY: 0.2, phase: 2.1 });
  spireIslet.add(stackA, stackCol, stackFlag);
  group.add(spireIslet);

  // =========================================================================
  // 4. DENSE CLUSTERED PROP DRESSING (90+ Grounded Props + Instanced Micro)
  // =========================================================================
  const coveZ = cz - 54.0 * scaleR;

  // Overturned beach skiff / rowboat on landing beach
  const boatX = cx - 10.6 * scaleR;
  const boatZ = coveZ + 4.0 * scaleR;
  const boatGroup = new THREE.Group();
  const boatShell = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.92, 1.2, 4.2, 10, 1, false, 0, Math.PI)),
    darkWoodMat
  );
  boatShell.rotation.z = Math.PI / 2;
  boatShell.rotation.x = Math.PI;
  boatShell.position.y = 0.62;
  boatShell.castShadow = true;
  boatGroup.add(boatShell);
  boatGroup.position.set(boatX, terrainFn(boatX, boatZ) - 0.12, boatZ);
  boatGroup.rotation.y = 0.42;
  group.add(boatGroup);
  propCount += 1;

  // Cove harbor cargo cluster
  [
    [4.4, -56.5], [5.3, -55.8], [4.9, -54.8], [-4.8, -56.0],
    [-5.7, -55.0], [10.6, -50.5], [11.5, -49.8], [-9.8, -48.5],
  ].forEach(([dx, dz], idx) => {
    const wx = cx + dx * scaleR;
    const wz = cz + dz * scaleR;
    if (idx % 3 === 0) addBarrel(wx, wz, idx * 0.6, 0.92 + (idx % 2) * 0.15);
    else if (idx % 3 === 1) addCrate(wx, wz, idx * 0.45, 0.9 + (idx % 2) * 0.2);
    else addSack(wx, wz, 1.0);
  });
  addRopeCoil(cx - 3.6 * scaleR, coveZ - 2.4 * scaleR);
  addRopeCoil(cx + 3.8 * scaleR, coveZ - 1.8 * scaleR);
  addLanternPost(cx - 3.4 * scaleR, coveZ - 4.0 * scaleR);
  addLanternPost(cx + 3.4 * scaleR, coveZ - 4.0 * scaleR);
  addLanternPost(cx - 4.2 * scaleR, cz - 44.5 * scaleR);
  addLanternPost(cx + 4.2 * scaleR, cz - 44.5 * scaleR);
  addSignpost(cx + 3.2 * scaleR, coveZ + 3.2 * scaleR, -0.5);

  // Campfire / Hearth Brazier Clearing on Middle Terrace
  const campX = cx + 14.5 * scaleR;
  const campZ = cz - 19.2 * scaleR;
  if (!isInsideWaterFeature(island, campX, campZ, 2.2)) {
    const campY = terrainFn(campX, campZ);
    const campGroup = new THREE.Group();
    campGroup.position.set(campX, campY, campZ);
    for (let r = 0; r < 8; r++) {
      const a = (r / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(cairnGeo, cliffRockMat);
      stone.position.set(Math.cos(a) * 1.12, 0.14, Math.sin(a) * 1.12);
      stone.scale.set(1.08, 0.7, 1.0);
      campGroup.add(stone);
    }
    for (let f = 0; f < 3; f++) {
      const flame = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(0.24, 0.82, 6)),
        emberMat
      );
      flame.position.set((f - 1) * 0.22, 0.4, (f % 2 - 0.5) * 0.16);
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
      const wisp = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.3, 7, 6)), smokeMat);
      wisp.position.set(0, 1.05 + s * 0.62, 0);
      campGroup.add(wisp);
      smokeWisps.push({ mesh: wisp, baseY: 1.05 + s * 0.62, baseX: 0, phase: s * 0.34 });
    }
    for (const ang of [0.6, 3.7]) {
      const bench = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.23, 0.25, 2.1, 8)),
        darkWoodMat
      );
      bench.rotation.z = Math.PI / 2;
      bench.rotation.y = ang;
      bench.position.set(Math.cos(ang + 1.5) * 2.4, 0.23, Math.sin(ang + 1.5) * 2.4);
      bench.castShadow = true;
      campGroup.add(bench);
      propCount += 1;
    }
    group.add(campGroup);
    propCount += 1;
  }

  // Village supply clusters around flanking terraces & crossroads
  [
    [-12.2, -21.5], [-11.4, -22.4], [-13.0, -19.0], [-12.5, -18.0],
    [10.8, -19.6], [11.6, -18.8], [10.4, -17.4], [19.0, -16.2],
    [18.2, -17.0], [6.4, -22.2], [7.2, -21.6], [-6.8, -22.0],
    [-24.8, -16.0], [-25.6, -15.2], [25.2, -16.2], [24.4, -15.2],
    [-28.0, 9.2], [-27.0, 10.2], [27.4, 8.6], [28.6, 9.6],
  ].forEach(([dx, dz], idx) => {
    const wx = cx + dx * scaleR;
    const wz = cz + dz * scaleR;
    if (idx % 4 === 0) addBarrel(wx, wz, idx * 0.5, 0.95);
    else if (idx % 4 === 1) addCrate(wx, wz, idx * 0.7, 0.95);
    else if (idx % 4 === 2) addSack(wx, wz, 1.05);
    else addRopeCoil(wx, wz);
  });

  // Lanterns & signposts marking the pilgrimage path up to the summit tower
  [
    [-4.2, -25.0], [4.2, -25.0],
    [-4.8, -17.8], [4.8, -17.8],
    [-5.4, -8.2], [5.4, -8.2],
    [-5.2, 4.0], [5.2, 4.0],
    [-4.6, 15.8], [4.6, 15.8],
    [-5.6, 23.8], [5.6, 23.8],
  ].forEach(([ldx, ldz]) => addLanternPost(cx + ldx * scaleR, cz + ldz * scaleR));
  addSignpost(cx - 4.4 * scaleR, cz - 22.5 * scaleR, 0.55);
  addSignpost(cx + 5.6 * scaleR, cz + 4.8 * scaleR, -0.35);

  // Brass lookout spyglass on upper cliff terrace overlooking the harbor bay
  const sgX = cx - 5.2 * scaleR;
  const sgZ = cz + 18.8 * scaleR;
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

  // Extra biome-appropriate undergrowth / cairns around cliff flanks
  if (!isDesert && !isNorthern) {
    const flowerPalette = isAurora
      ? [0xc084fc, 0x818cf8, 0x38bdf8, 0xf0abfc]
      : isMist
        ? [0x93c5fd, 0xe0f2fe, 0xa7f3d0, 0xc4b5fd]
        : [0xf9a8d4, 0xfdba74, 0xfde047, 0x93c5fd];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.18;
      const rad = (23 + (i % 3) * 10) * scaleR;
      const fx = cx + Math.cos(ang) * rad;
      const fz = cz + Math.sin(ang) * rad;
      if (isInsideWaterFeature(island, fx, fz, 1.5)) continue;
      if (isIslandCoordProtected(island, fx, fz, 0.3)) continue;
      const fy = terrainFn(fx, fz);
      if (fy < 0.35) continue;
      const bush = buildJungleFloraCluster(
        0.86 + (i % 3) * 0.16,
        3300 + (seedFromId(island.id) % 900) + i * 71,
        foliageMat,
        foliageAltMat,
        i % 2 === 0 ? flowerPalette[i % flowerPalette.length] : null,
        tracker
      );
      bush.position.set(fx, fy - 0.1, fz);
      group.add(bush);
      propCount += 1;
    }
  } else {
    // Desert sandstone cairns or northern frost cairns & snow mounds
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + 0.22;
      const rad = (21 + (i % 3) * 9) * scaleR;
      const fx = cx + Math.cos(ang) * rad;
      const fz = cz + Math.sin(ang) * rad;
      if (isInsideWaterFeature(island, fx, fz, 1.5)) continue;
      if (isIslandCoordProtected(island, fx, fz, 0.3)) continue;
      const fy = terrainFn(fx, fz);
      if (fy < 0.3) continue;
      const cGroup = new THREE.Group();
      const s1 = new THREE.Mesh(cairnGeo, isNorthern ? snowMat : cliffRockMat);
      s1.scale.set(1.5, 0.85, 1.35);
      s1.position.y = 0.22;
      const s2 = new THREE.Mesh(cairnGeo, isNorthern ? iceMat : stoneMat);
      s2.scale.set(0.95, 0.72, 0.9);
      s2.position.set(0.05, 0.62, 0);
      cGroup.add(s1, s2);
      cGroup.position.set(fx, fy - 0.08, fz);
      group.add(cGroup);
      propCount += 1;
    }
  }

  // --- Biome Landmarks, Statues, Fences, Vine Curtains & 6 Instanced Flora Layers ---
  propCount += buildBiomeDressingLayers({
    island,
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
      accentMat,
      beaconGlowMat,
      foliageMat,
      foliageAltMat,
      snowMat,
      iceMat,
    },
    qualityTier,
  });

  // =========================================================================
  // 5. AMBIENT LIFE: Shore Foam Ring, Soaring Seabirds & Motes / Falling Snow
  // =========================================================================
  const foamRingGeo = tracker.trackGeo(
    new THREE.RingGeometry(island.radius - 3.6, island.radius + 2.4, 64)
  );
  foamRingGeo.rotateX(-Math.PI / 2);
  const foamRingMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: isNorthern ? 0xdbeafe : 0xe6fbff,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );
  const foamRing = new THREE.Mesh(foamRingGeo, foamRingMat);
  foamRing.position.set(cx, 0.08, cz);
  group.add(foamRing);

  const wingGeo = tracker.trackGeo(new THREE.BoxGeometry(1.12, 0.06, 0.4));
  const birdMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: isNorthern ? 0xe0f2fe : isAurora ? 0xf5f3ff : 0xf8fafc,
      roughness: 0.65,
    })
  );
  for (let b = 0; b < 5; b++) {
    const pivot = new THREE.Group();
    const lw = new THREE.Mesh(wingGeo, birdMat);
    lw.position.x = -0.55;
    const rw = new THREE.Mesh(wingGeo, birdMat);
    rw.position.x = 0.55;
    pivot.add(lw, rw);
    group.add(pivot);
    birds.push({
      pivot,
      leftWing: lw,
      rightWing: rw,
      cx: cx + (b - 2) * 12 * scaleR,
      cz: cz + (b % 2 === 0 ? -9 : 13) * scaleR,
      rx: (26 + b * 5.5) * scaleR,
      rz: (21 + b * 4.5) * scaleR,
      y: 19.5 + b * 2.6,
      speed: 0.16 + b * 0.025,
      phase: b * 1.32,
    });
  }

  // Ambient air motes (falling snow on Frost Hearth, sunlit pollen/sparkles elsewhere)
  const moteCount = 48;
  const motePositions = new Float32Array(moteCount * 3);
  const moteBaseX = new Float32Array(moteCount);
  const moteBaseY = new Float32Array(moteCount);
  for (let m = 0; m < moteCount; m++) {
    const a = rand() * Math.PI * 2;
    const rad = 5 + rand() * 46 * scaleR;
    const mx = cx + Math.cos(a) * rad;
    const my = 2.2 + rand() * (isNorthern ? 20.0 : 14.5);
    motePositions[m * 3] = mx;
    motePositions[m * 3 + 1] = my;
    motePositions[m * 3 + 2] = cz + Math.sin(a) * rad;
    moteBaseX[m] = mx;
    moteBaseY[m] = my;
  }
  const moteGeo = tracker.trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = tracker.trackMat(
    new THREE.PointsMaterial({
      color: isNorthern ? 0xf8fafc : isAurora ? 0xd8b4fe : isMist ? 0xe0f2fe : 0xfef9c3,
      size: isNorthern ? 0.56 : 0.42,
      transparent: true,
      opacity: isNorthern ? 0.85 : 0.72,
      depthWrite: false,
    })
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  const update = (elapsed: number, reducedMotion: boolean) => {
    if (reducedMotion) return;

    for (let i = 0; i < spinPivots.length; i++) {
      const sp = spinPivots[i];
      if (sp.axis === 'y') sp.obj.rotation.y = elapsed * sp.speed;
      else sp.obj.rotation.z = elapsed * sp.speed;
    }
    for (let i = 0; i < swayPivots.length; i++) {
      const sw = swayPivots[i];
      const v = Math.sin(elapsed * sw.speed) * sw.amp;
      if (sw.axis === 'x') sw.obj.rotation.x = v;
      else if (sw.axis === 'y') sw.obj.rotation.y = v;
      else sw.obj.rotation.z = v;
    }

    const wave = Math.sin(elapsed * 1.15);
    foamRing.scale.setScalar(1.0 + wave * 0.024);
    foamRingMat.opacity = 0.34 + (wave * 0.5 + 0.5) * 0.2;

    for (let i = 0; i < banners.length; i++) {
      const bn = banners[i];
      bn.mesh.rotation.y = bn.baseRotY + Math.sin(elapsed * 3.1 + bn.phase) * 0.24;
    }

    for (let i = 0; i < flames.length; i++) {
      const fl = flames[i];
      const s = 0.85 + Math.sin(elapsed * 8.4 + fl.phase) * 0.22;
      fl.mesh.scale.set(0.95, s, 0.95);
    }
    for (let i = 0; i < smokeWisps.length; i++) {
      const sm = smokeWisps[i];
      const p = (elapsed * 0.45 + sm.phase) % 1;
      sm.mesh.position.y = sm.baseY + p * 2.1;
      sm.mesh.position.x = sm.baseX + Math.sin(elapsed * 1.4 + sm.phase * 5) * 0.32;
      sm.mesh.scale.setScalar(0.7 + p * 0.92);
    }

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

    const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    if (isNorthern) {
      // Gently falling snow particles looping from sky down to shore
      for (let m = 0; m < moteCount; m++) {
        const y = ((moteBaseY[m] - elapsed * 2.2) % 21 + 21) % 21 + 1.0;
        posAttr.setY(m, y);
        posAttr.setX(m, moteBaseX[m] + Math.sin(elapsed * 0.9 + m * 0.8) * 1.15);
      }
    } else {
      for (let m = 0; m < moteCount; m++) {
        posAttr.setY(m, moteBaseY[m] + Math.sin(elapsed * 0.85 + m * 0.7) * 0.65);
      }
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
