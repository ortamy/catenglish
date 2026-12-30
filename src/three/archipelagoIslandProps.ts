import * as THREE from 'three';
import { GRAND_WORLD_WATER_LEVEL } from '../engine/catTownWorld';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  type ArchipelagoBuildingSpec,
  type ArchipelagoIslandId,
  type ArchipelagoIslandSpec,
  getArchipelagoCoastSeed,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  getArchipelagoShoreRadiusAtAngle,
  getArchipelagoTrialShrineSpec,
} from '../engine/meowlandArchipelagoEngine';
import {
  buildIslandDressingLayout,
} from '../engine/archipelagoDressingLayout';
import {
  type MeowlandQualityTier,
} from '../engine/meowlandQualityEngine';
import { type CatMaterialLibrary } from './catMaterials';
import {
  buildJungleFloraCluster,
  buildStylizedPalmGroup,
  buildStylizedPineGroup,
  buildTwistedCypressGroup,
  createMossyStonePbrSet,
  createTerrainDetailTexture,
  createTimberTexture,
  type ArtAssetTracker,
  type PbrTextureSet,
  type JungleFloraMaterialCache,
} from './meowlandArtCore';
import { batchStaticMeshesByMaterial } from './staticMeshBatcher';
import {
  buildCompassAtollLostCompassSetpiece,
  type LostCompassRuntimeVisuals,
} from './compassAtollSetpiece';
import type { LostCompassPhase, LostCompassStepId } from '../engine/lostCompassQuestEngine';
import {
  buildCompassAtollWorldDressing,
  type CompassAtollDressingRuntime,
} from './compassAtollWorldDressing';
import {
  buildArchipelagoIslandDressing,
  type ArchipelagoIslandDressingRuntime,
} from './archipelagoIslandDressing';
import {
  buildIslandPuzzleAndTrapVisuals,
  type IslandPuzzleTrapVisuals,
} from './islandPuzzleTrapProps';
import type { IslandPuzzleRuntimeState } from '../engine/meowlandPuzzlesEngine';
import {
  buildDownsampledIslandSilhouetteGeometry,
  buildSculptedRidgeArchetypeGeometry,
  computeStorybookTerrainVertexColor,
} from './archipelagoStorybookArt';

interface AnimatedFlameItem {
  mesh: THREE.Mesh;
  baseScaleY: number;
  phase: number;
}

interface AnimatedRippleItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
}

interface AnimatedSmokeItem {
  mesh: THREE.Mesh;
  baseY: number;
  baseX: number;
  phase: number;
}

interface DetailedIslandRuntime {
  id: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  group: THREE.Group;
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
  disposables: Array<{ dispose: () => void }>;
  terrainHitMeshes: THREE.Object3D[];
  beaconHitMeshes: THREE.Object3D[];
  trialHitMeshes: THREE.Object3D[];
  lostCompassHitMeshes: THREE.Object3D[];
  puzzleHitMeshes: THREE.Object3D[];
  lostCompass?: LostCompassRuntimeVisuals;
  worldDressing?: CompassAtollDressingRuntime;
  islandDressing?: ArchipelagoIslandDressingRuntime;
  puzzleTraps?: IslandPuzzleTrapVisuals;
  auroraRibbons: Array<{ mesh: THREE.Mesh; baseX: number; phase: number }>;
  trialShrine?: {
    id: string;
    accentHex: string;
    crystal: THREE.Mesh;
    crystalMat: THREE.MeshStandardMaterial;
    orbitRing: THREE.Mesh;
    haloRing: THREE.Mesh;
    haloMat: THREE.MeshBasicMaterial;
  };
  beaconCrystal: THREE.Mesh;
  beaconCrystalMat: THREE.MeshStandardMaterial;
  beaconHalo: THREE.Mesh;
  beaconHaloMat: THREE.MeshBasicMaterial;
  beaconColorHex: number;
  flames: AnimatedFlameItem[];
  ripples: AnimatedRippleItem[];
  smokeWisps: AnimatedSmokeItem[];
}

interface SilhouetteRuntime {
  id: Exclude<ArchipelagoIslandId, 'lighthouse-port'>;
  group: THREE.Group;
  beaconDotMat: THREE.MeshBasicMaterial;
  colorHex: number;
}

export interface ArchipelagoLodSyncResult {
  changed: boolean;
  mountedIslandId: ArchipelagoIslandId;
}

export interface ArchipelagoIslandManager {
  syncLod: (
    activeIslandId: ArchipelagoIslandId,
    targetIslandId: ArchipelagoIslandId | null,
    tNorm: number
  ) => ArchipelagoLodSyncResult;
  setLitBeacons: (litIds: ArchipelagoIslandId[]) => void;
  setCompletedTrials: (completedTrialIds: string[]) => void;
  setLostCompassSteps: (steps: readonly LostCompassStepId[]) => void;
  setLostCompassQuestState: (state: {
    phase: LostCompassPhase;
    completedSteps: readonly LostCompassStepId[];
    litStoneCount: number;
  }) => void;
  setIslandPuzzleState: (state: IslandPuzzleRuntimeState | null) => void;
  setQualityTier: (tier: MeowlandQualityTier) => void;
  getMountedIslandId: () => ArchipelagoIslandId;
  getActiveTerrainHitMeshes: () => THREE.Object3D[];
  getActiveBeaconHitMeshes: () => THREE.Object3D[];
  getActiveTrialHitMeshes: () => THREE.Object3D[];
  getActiveLostCompassHitMeshes: () => THREE.Object3D[];
  getActivePuzzleHitMeshes: () => THREE.Object3D[];
  updateIdle: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function createArchipelagoIslandManager(
  root: THREE.Group,
  mats: CatMaterialLibrary,
  initialQualityTier: MeowlandQualityTier = 'balanced'
): ArchipelagoIslandManager {
  const sharedGeos: THREE.BufferGeometry[] = [];
  const sharedMats: THREE.Material[] = [];

  const trackSharedGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    sharedGeos.push(g);
    return g;
  };
  const trackSharedMat = <T extends THREE.Material>(m: T): T => {
    sharedMats.push(m);
    return m;
  };

  // Shared beacon geometry across on-demand islands
  const beaconCrystalGeo = trackSharedGeo(new THREE.OctahedronGeometry(0.46, 0));
  const beaconHaloGeo = trackSharedGeo(new THREE.RingGeometry(1.22, 1.56, 28));
  beaconHaloGeo.rotateX(-Math.PI / 2);
  const beaconHitGeo = trackSharedGeo(new THREE.CylinderGeometry(1.9, 1.9, 3.8, 14));
  const transparentHitMat = trackSharedMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );

  // =========================================================================
  // 1. EXACT-HEIGHT DOWNSAMPLED HORIZON SHELLS (Direction A, fog-integrated)
  // =========================================================================
  const silhouettes = new Map<
    Exclude<ArchipelagoIslandId, 'lighthouse-port'>,
    SilhouetteRuntime
  >();
  const silhouetteRoofGeo = trackSharedGeo(new THREE.ConeGeometry(0.54, 1.0, 8));
  const silhouetteTowerGeo = trackSharedGeo(new THREE.CylinderGeometry(0.38, 0.52, 1.0, 10));
  const silhouetteCupolaGeo = trackSharedGeo(
    new THREE.SphereGeometry(0.85, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)
  );
  const silhouetteArchGeo = trackSharedGeo(new THREE.BoxGeometry(1, 1, 1));
  const silhouetteMiniIsletGeo = trackSharedGeo(buildSculptedRidgeArchetypeGeometry('whaleback', 6, 3));
  const silhouetteDotGeo = trackSharedGeo(new THREE.SphereGeometry(1.15, 8, 6));

  const hexToCssLocal = (hex: number): string => `#${hex.toString(16).padStart(6, '0')}`;
  const seedFromIdLocal = (id: string): number => {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) {
      h ^= id.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  for (const islandId of ARCHIPELAGO_OFFSHORE_IDS) {
    const island = getArchipelagoIslandSpec(islandId);
    const silGroup = new THREE.Group();
    // Match detailed island elevation exactly (no vertical cone inflation).
    silGroup.position.set(island.center.x, 0, island.center.z);
    const silShellGeo = trackSharedGeo(
      buildDownsampledIslandSilhouetteGeometry({
        islandId: island.id,
        centerX: island.center.x,
        centerZ: island.center.z,
        radius: island.radius,
        peakY: island.peakY,
        sandHex: island.sandColorHex,
        turfHex: island.turfColorHex,
        stoneHex: island.stoneColorHex,
        silhouetteTintHex: island.silhouetteColorHex,
        sampleHeight: (wx, wz) => getArchipelagoIslandTerrainHeight(island.id, wx, wz),
        sampleShoreRadius: (dx, dz) => getArchipelagoShoreRadiusAtAngle(island, dx, dz),
        sectors: 24,
      })
    );
    const silTerrainMat = trackSharedMat(
      new THREE.MeshLambertMaterial({vertexColors: true, fog: true})
    );
    const silMat = trackSharedMat(
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(island.stoneColorHex).lerp(new THREE.Color(island.silhouetteColorHex), 0.3),
        fog: true,
      })
    );
    const silRoofMat = trackSharedMat(
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(island.roofColorHex).lerp(new THREE.Color(island.silhouetteColorHex), 0.2),
        fog: true,
      })
    );
    const silTerrainMesh = new THREE.Mesh(silShellGeo, silTerrainMat);
    silTerrainMesh.receiveShadow = false;
    silTerrainMesh.castShadow = false;

    const landmarkGroup = new THREE.Group();
    const lx = island.beaconPos.x - island.center.x;
    const lz = island.beaconPos.z - island.center.z;
    const ly = Math.max(0.4, getArchipelagoIslandTerrainHeight(island.id, island.beaconPos.x, island.beaconPos.z)) + 0.2;
    landmarkGroup.position.set(lx, ly, lz);
    if (island.landmarkStyle === 'cloud-observatory') {
      const tower = new THREE.Mesh(silhouetteTowerGeo, silMat);
      tower.scale.set(3.4, 3.6, 3.4);
      tower.position.y = 1.6;
      const dome = new THREE.Mesh(silhouetteCupolaGeo, silRoofMat);
      dome.scale.set(2.4, 2.2, 2.4);
      dome.position.y = 3.2;
      landmarkGroup.add(tower, dome);
    } else if (island.landmarkStyle === 'desert-sun-arch') {
      const pL = new THREE.Mesh(silhouetteArchGeo, silMat);
      pL.scale.set(1.2, 4.4, 1.2);
      pL.position.set(-2.1, 2.1, 0);
      const pR = new THREE.Mesh(silhouetteArchGeo, silMat);
      pR.scale.set(1.2, 4.4, 1.2);
      pR.position.set(2.1, 2.1, 0);
      const span = new THREE.Mesh(silhouetteArchGeo, silRoofMat);
      span.scale.set(5.8, 1.1, 1.3);
      span.position.set(0, 4.4, 0);
      landmarkGroup.add(pL, pR, span);
    } else if (island.landmarkStyle === 'northern-hearth-cairn') {
      const cabin = new THREE.Mesh(silhouetteArchGeo, silMat);
      cabin.scale.set(4.8, 2.8, 4.2);
      cabin.position.y = 1.4;
      const spire = new THREE.Mesh(silhouetteRoofGeo, silRoofMat);
      spire.scale.set(4.2, 3.2, 4.2);
      spire.position.y = 3.9;
      landmarkGroup.add(cabin, spire);
    } else if (island.landmarkStyle === 'coral-pavilion') {
      const archL = new THREE.Mesh(silhouetteTowerGeo, silMat);
      archL.scale.set(1.1, 3.4, 1.1);
      archL.position.set(-2.0, 1.6, 0);
      const archR = new THREE.Mesh(silhouetteTowerGeo, silMat);
      archR.scale.set(1.1, 3.4, 1.1);
      archR.position.set(2.0, 1.6, 0);
      const pavilionRoof = new THREE.Mesh(silhouetteRoofGeo, silRoofMat);
      pavilionRoof.scale.set(6.2, 2.4, 4.4);
      pavilionRoof.position.y = 4.1;
      const finial = new THREE.Mesh(silhouetteCupolaGeo, silMat);
      finial.scale.set(0.9, 1.2, 0.9);
      finial.position.y = 5.1;
      landmarkGroup.add(archL, archR, pavilionRoof, finial);
    } else if (island.landmarkStyle === 'compass-terrace') {
      const plinth = new THREE.Mesh(silhouetteArchGeo, silMat);
      plinth.scale.set(6.0, 1.4, 6.0);
      plinth.position.y = 0.7;
      const shaft = new THREE.Mesh(silhouetteTowerGeo, silMat);
      shaft.scale.set(2.4, 4.2, 2.4);
      shaft.position.y = 3.1;
      const crown = new THREE.Mesh(silhouetteRoofGeo, silRoofMat);
      crown.scale.set(3.4, 2.2, 3.4);
      crown.position.y = 6.0;
      landmarkGroup.add(plinth, shaft, crown);
    } else if (island.landmarkStyle === 'aurora-colonnade') {
      for (let p = 0; p < 4; p++) {
        const ang = (p * Math.PI) / 2 + Math.PI / 4;
        const pillar = new THREE.Mesh(silhouetteTowerGeo, silMat);
        pillar.scale.set(0.85, 4.6, 0.85);
        pillar.position.set(Math.cos(ang) * 2.4, 2.2, Math.sin(ang) * 2.4);
        landmarkGroup.add(pillar);
      }
      const haloRoof = new THREE.Mesh(silhouetteCupolaGeo, silRoofMat);
      haloRoof.scale.set(3.2, 1.1, 3.2);
      haloRoof.position.y = 4.4;
      const spireCrystal = new THREE.Mesh(silhouetteRoofGeo, silRoofMat);
      spireCrystal.scale.set(1.5, 2.6, 1.5);
      spireCrystal.position.y = 6.4;
      landmarkGroup.add(haloRoof, spireCrystal);
    } else if (island.landmarkStyle === 'tropical-overlook') {
      const stiltBase = new THREE.Mesh(silhouetteTowerGeo, silMat);
      stiltBase.scale.set(1.6, 3.2, 1.6);
      stiltBase.position.y = 1.5;
      const deck = new THREE.Mesh(silhouetteArchGeo, silMat);
      deck.scale.set(5.4, 0.9, 4.6);
      deck.position.y = 3.0;
      const canopy = new THREE.Mesh(silhouetteCupolaGeo, silRoofMat);
      canopy.scale.set(4.1, 2.1, 3.7);
      canopy.position.y = 3.35;
      landmarkGroup.add(stiltBase, deck, canopy);
    } else {
      // subtropical-belvedere: terraced stone villa + cypress spire + pergola bar
      const villa = new THREE.Mesh(silhouetteArchGeo, silMat);
      villa.scale.set(5.2, 2.4, 3.6);
      villa.position.y = 1.2;
      const pergola = new THREE.Mesh(silhouetteArchGeo, silRoofMat);
      pergola.scale.set(6.4, 0.7, 2.4);
      pergola.position.set(0, 2.8, 0.8);
      const cypress = new THREE.Mesh(silhouetteRoofGeo, silRoofMat);
      cypress.scale.set(1.8, 5.2, 1.8);
      cypress.position.set(-2.6, 3.8, -0.5);
      const cupola = new THREE.Mesh(silhouetteCupolaGeo, silRoofMat);
      cupola.scale.set(1.8, 1.5, 1.8);
      cupola.position.set(1.2, 2.4, -0.4);
      landmarkGroup.add(villa, pergola, cypress, cupola);
    }

    // Horizon mini-islet sea stacks visible from afar so LOD unmounts never pop out islets
    const dressingLayout = buildIslandDressingLayout(island);
    for (let m = 0; m < dressingLayout.horizonIslets.length; m++) {
      const islet = dressingLayout.horizonIslets[m];
      const miniMesh = new THREE.Mesh(silhouetteMiniIsletGeo, silTerrainMat);
      miniMesh.scale.set(islet.radius * 0.92, Math.max(2.0, islet.height * 0.78), islet.radius * 0.92);
      miniMesh.position.set(
        islet.x - island.center.x,
        GRAND_WORLD_WATER_LEVEL - 0.1,
        islet.z - island.center.z
      );
      silGroup.add(miniMesh);
    }

    const beaconDotMat = trackSharedMat(
      new THREE.MeshBasicMaterial({
        color: island.beaconColorHex,
        transparent: true,
        opacity: 0.42,
        fog: true,
      })
    );
    const beaconDot = new THREE.Mesh(silhouetteDotGeo, beaconDotMat);
    beaconDot.position.set(
      island.beaconPos.x - island.center.x,
      ly + 4.2,
      island.beaconPos.z - island.center.z
    );

    silGroup.add(silTerrainMesh, landmarkGroup, beaconDot);
    root.add(silGroup);
    silhouettes.set(islandId, {
      id: islandId,
      group: silGroup,
      beaconDotMat,
      colorHex: island.beaconColorHex,
    });
  }

  // =========================================================================
  // 2. ON-DEMAND DETAILED ISLAND LOD CACHE (Max 1 mounted at a time!)
  // =========================================================================
  let currentQualityTier: MeowlandQualityTier = initialQualityTier;
  const cachedStonePbrSets = new Map<ArchipelagoIslandId, PbrTextureSet>();
  const cachedTimberTexs = new Map<ArchipelagoIslandId, THREE.Texture>();

  const getCachedStonePbrSet = (island: ArchipelagoIslandSpec): PbrTextureSet => {
    const existing = cachedStonePbrSets.get(island.id);
    if (existing) return existing;
    const isNorthern = island.climate === 'northern';
    const isDesert = island.climate === 'desert';
    const isAurora = island.climate === 'aurora';
    const isMist = island.climate === 'mist';
    const isWarmPalm =
      island.climate === 'coral' ||
      island.climate === 'tropical' ||
      island.climate === 'subtropical';
    const created =
      island.id === 'compass-atoll'
        ? createMossyStonePbrSet({
            baseHex: '#c8bea6',
            mortarHex: '#635c4d',
            mossHex: '#5c8c4a',
            mossAmount: 0.44,
            repeat: [2.2, 2.2],
            seed: 5517,
            anisotropy: 4,
          })
        : createMossyStonePbrSet({
            baseHex: isNorthern
              ? '#c8d6e5'
              : isDesert
                ? '#e8c996'
                : isAurora
                  ? '#d8d0f2'
                  : isMist
                    ? '#d7e0ea'
                    : hexToCssLocal(island.stoneColorHex),
            mortarHex: isNorthern
              ? '#64748b'
              : isDesert
                ? '#9c7844'
                : isAurora
                  ? '#7c6ca8'
                  : '#5e5b52',
            mossHex: isWarmPalm ? '#4ca358' : isMist ? '#6b9080' : '#738d6e',
            mossAmount: isDesert || isNorthern ? 0.06 : isAurora ? 0.14 : 0.36,
            repeat: [2.0, 2.0],
            seed: 1000 + (seedFromIdLocal(island.id) % 8000),
            anisotropy: 4,
          });
    cachedStonePbrSets.set(island.id, created);
    return created;
  };

  const getCachedTimberTex = (island: ArchipelagoIslandSpec): THREE.Texture => {
    const existing = cachedTimberTexs.get(island.id);
    if (existing) return existing;
    const hex =
      island.id === 'compass-atoll'
        ? '#b88753'
        : island.climate === 'northern'
          ? '#8c6949'
          : '#a87b4e';
    const created = createTimberTexture(hex, 4, [1, 1]);
    cachedTimberTexs.set(island.id, created);
    return created;
  };

  let currentLitIds: ArchipelagoIslandId[] = [];
  let currentCompletedTrialIds: string[] = [];
  let currentLostCompassState: {
    phase: LostCompassPhase;
    completedSteps: readonly LostCompassStepId[];
    litStoneCount: number;
  } = {
    phase: 'IDLE',
    completedSteps: [],
    litStoneCount: 0,
  };
  let currentPuzzleState: IslandPuzzleRuntimeState | null = null;
  let mountedIsland: DetailedIslandRuntime | null = null;
  let emptyHits: THREE.Object3D[] = [];

  function unloadMountedIsland() {
    if (!mountedIsland) return;
    const prev = mountedIsland;
    mountedIsland = null;
    root.remove(prev.group);
    prev.lostCompass?.dispose();
    prev.worldDressing?.dispose();
    prev.islandDressing?.dispose();
    prev.puzzleTraps?.dispose();
    prev.disposables.forEach((d) => d.dispose());
    prev.geos.forEach((g) => g.dispose());
    prev.mats.forEach((m) => m.dispose());
    prev.texs.forEach((t) => t.dispose());
    const sil = silhouettes.get(prev.id);
    if (sil) sil.group.visible = true;
  }

  function applyLitToRuntime(runtime: DetailedIslandRuntime) {
    const isLit = currentLitIds.includes(runtime.id);
    runtime.beaconCrystalMat.color.setHex(isLit ? runtime.beaconColorHex : 0x94a3b8);
    runtime.beaconCrystalMat.emissive.setHex(runtime.beaconColorHex);
    runtime.beaconCrystalMat.emissiveIntensity = isLit ? 1.5 : 0.25;
    runtime.beaconHaloMat.opacity = isLit ? 0.85 : 0.22;
    runtime.beaconHalo.scale.setScalar(isLit ? 1.24 : 0.92);
  }

  function applyTrialsToRuntime(runtime: DetailedIslandRuntime) {
    const sh = runtime.trialShrine;
    if (!sh) return;
    const cleared = currentCompletedTrialIds.includes(sh.id);
    if (cleared) {
      sh.crystalMat.color.setHex(0xfbbf24);
      sh.crystalMat.emissive.setHex(0xfbbf24);
      sh.crystalMat.emissiveIntensity = 1.05;
      sh.haloMat.color.setHex(0xfbbf24);
      sh.haloMat.opacity = 0.85;
    } else {
      sh.crystalMat.color.set(sh.accentHex);
      sh.crystalMat.emissive.set(sh.accentHex);
      sh.crystalMat.emissiveIntensity = 0.65;
      sh.haloMat.color.set(sh.accentHex);
      sh.haloMat.opacity = 0.55;
    }
  }

  function buildCompositeBuilding(
    bld: ArchipelagoBuildingSpec,
    island: ArchipelagoIslandSpec,
    terrainFn: (x: number, z: number) => number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    flames: AnimatedFlameItem[],
    smokeWisps: AnimatedSmokeItem[]
  ): THREE.Group {
    const group = new THREE.Group();
    const gy = terrainFn(bld.x, bld.z) - 0.16;
    group.position.set(bld.x, gy, bld.z);
    group.rotation.y = bld.yaw ?? 0;

    const w = bld.halfX * 1.92;
    const d = bld.halfZ * 1.92;
    const h = bld.height;

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bld.wallColorHex ?? island.stoneColorHex,
        roughness: 0.78,
      })
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: bld.roofColorHex ?? island.roofColorHex,
        roughness: 0.62,
      })
    );
    const windowGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
        roughness: 0.28,
      })
    );

    if (bld.kind === 'hearth-stove') {
      // Authentic Glowing Stone Hearth Stove ("печь") for Frost Hearth Island
      const hearthStoneMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 })
      );
      const whitewashMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 })
      );
      const brickTrimMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.78 })
      );
      const emberMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfb923c,
          emissive: 0xf97316,
          emissiveIntensity: 1.75,
          roughness: 0.3,
        })
      );
      const smokeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          transparent: true,
          opacity: 0.42,
          roughness: 0.95,
        })
      );

      // Base plinth & whitewashed stove body
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.55, d)), hearthStoneMat);
      plinth.position.y = 0.28;
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      const stoveBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.88, 1.18, d * 0.86)),
        whitewashMat
      );
      stoveBody.position.y = 1.14;
      stoveBody.castShadow = true;

      const upperBunk = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.94, 0.22, d * 0.92)),
        brickTrimMat
      );
      upperBunk.position.y = 1.78;
      upperBunk.castShadow = true;

      const chimneyBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.75, 1.35, 0.75)),
        whitewashMat
      );
      chimneyBase.position.set(0.25, 2.45, -0.2);
      chimneyBase.castShadow = true;

      const chimneyCap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.95)),
        hearthStoneMat
      );
      chimneyCap.position.set(0.25, 3.16, -0.2);

      // Firebox surround + glowing ember bed + animated flame tongues
      const fireboxFrame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.92, 0.68, 0.2)),
        brickTrimMat
      );
      fireboxFrame.position.set(0, 0.86, d * 0.43);

      const emberBed = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.32, 10, 8)),
        emberMat
      );
      emberBed.scale.set(1.25, 0.55, 0.7);
      emberBed.position.set(0, 0.72, d * 0.44);

      for (let f = 0; f < 3; f++) {
        const flameMesh = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.11, 0.34, 6)),
          emberMat
        );
        flameMesh.position.set((f - 1) * 0.16, 0.92, d * 0.45);
        group.add(flameMesh);
        flames.push({ mesh: flameMesh, baseScaleY: 1.0, phase: f * 1.4 });
      }

      // Warm glow light from hearth firebox
      const hearthLight = new THREE.PointLight(0xfb923c, 5.5, 13, 1.5);
      hearthLight.position.set(0, 1.05, d * 0.7);

      // Stacked firewood logs beside stove
      for (let log = 0; log < 3; log++) {
        const logMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.68, 7)),
          mats.woodDark
        );
        logMesh.rotation.z = Math.PI / 2;
        logMesh.position.set(w * 0.5 + 0.18, 0.22 + (log === 2 ? 0.14 : 0), (log - 1) * 0.12);
        group.add(logMesh);
      }

      // Chimney smoke wisps
      for (let s = 0; s < 3; s++) {
        const smoke = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 6)), smokeMat);
        const baseY = 3.35 + s * 0.38;
        smoke.position.set(0.25, baseY, -0.2);
        group.add(smoke);
        smokeWisps.push({ mesh: smoke, baseY, baseX: 0.25, phase: s * 0.33 });
      }

      group.add(
        plinth,
        stoveBody,
        upperBunk,
        chimneyBase,
        chimneyCap,
        fireboxFrame,
        emberBed,
        hearthLight
      );
      return group;
    }

    if (bld.kind === 'pergola' || bld.kind === 'garden-arch') {
      // Open-walkthrough pergola / floral garden arch (pillars only at corners)
      const pxOffsets = [
        [-bld.halfX + 0.28, -bld.halfZ + 0.28],
        [bld.halfX - 0.28, -bld.halfZ + 0.28],
        [-bld.halfX + 0.28, bld.halfZ - 0.28],
        [bld.halfX - 0.28, bld.halfZ - 0.28],
      ];
      pxOffsets.forEach(([ox, oz]) => {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.16, 0.2, h, 10)),
          wallMat
        );
        col.position.set(ox, h * 0.5, oz);
        col.castShadow = true;
        group.add(col);
      });

      const beamTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.35, 0.22, d + 0.35)),
        mats.woodWarm
      );
      beamTop.position.y = h;
      beamTop.castShadow = true;
      group.add(beamTop);

      for (let b = -1; b <= 1; b++) {
        const rafter = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.18, 0.16, d + 0.5)),
          roofMat
        );
        rafter.position.set(b * (w * 0.32), h + 0.18, 0);
        group.add(rafter);
      }

      if (bld.kind === 'garden-arch') {
        const vineMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
        );
        const blossomMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.55 })
        );
        const canopy = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(w + 0.2, 0.32, d + 0.2)),
          vineMat
        );
        canopy.position.y = h + 0.28;
        group.add(canopy);
        for (let fl = 0; fl < 4; fl++) {
          const bloom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 7, 6)), blossomMat);
          bloom.position.set((fl - 1.5) * 0.85, h + 0.32, (fl % 2 === 0 ? 1 : -1) * 0.7);
          group.add(bloom);
        }
      }
      return group;
    }

    if (bld.kind === 'bazaar-tent') {
      const rug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.1, d)), roofMat);
      rug.position.y = 0.05;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pole = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.07, 0.08, h * 0.76, 8)),
            mats.woodDark
          );
          pole.position.set(sx * (bld.halfX - 0.18), h * 0.38, sz * (bld.halfZ - 0.18));
          group.add(pole);
        }
      }
      const tentRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.35, 4)),
        roofMat
      );
      tentRoof.rotation.y = Math.PI / 4;
      tentRoof.position.y = h * 0.78 + 0.55;
      tentRoof.castShadow = true;

      const spiceCrate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.1, 0.52, 0.8)),
        mats.woodWarm
      );
      spiceCrate.position.set(0, 0.32, 0.25);

      const lantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 6)), windowGlowMat);
      lantern.position.set(0, h * 0.62, bld.halfZ - 0.2);

      group.add(rug, tentRoof, spiceCrate, lantern);
      return group;
    }

    if (bld.kind === 'stilt-hut') {
      // Raised coastal hut on timber stilts
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const stilt = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.15, 8)),
            mats.woodDark
          );
          stilt.position.set(sx * (bld.halfX - 0.25), 0.35, sz * (bld.halfZ - 0.25));
          group.add(stilt);
        }
      }
      const deck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.4, 0.16, d + 0.4)),
        mats.woodWarm
      );
      deck.position.y = 0.88;
      deck.castShadow = true;

      const cabin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.84, 1.35, d * 0.82)),
        wallMat
      );
      cabin.position.y = 1.62;
      cabin.castShadow = true;

      const thatch = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.76, 1.28, 4)),
        roofMat
      );
      thatch.rotation.y = Math.PI / 4;
      thatch.position.y = 2.85;
      thatch.castShadow = true;

      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.42, 0.08)), windowGlowMat);
      win.position.set(0, 1.65, d * 0.42);

      group.add(deck, cabin, thatch, win);
      return group;
    }

    // Standard composite buildings: cottage, market-stall, villa, nordic-cabin
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.2, 0.24, d + 0.2)),
      mats.podiumWhite ?? wallMat
    );
    plinth.position.y = 0.12;
    plinth.receiveShadow = true;

    const bodyH = h * 0.56;
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, bodyH, d)), wallMat);
    body.position.y = 0.24 + bodyH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.92, 0.1)),
      mats.woodDark
    );
    door.position.set(0, 0.7, d * 0.5 + 0.02);

    const winL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.44, 0.08)), windowGlowMat);
    winL.position.set(-w * 0.28, 0.92, d * 0.5 + 0.02);
    const winR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.44, 0.08)), windowGlowMat);
    winR.position.set(w * 0.28, 0.92, d * 0.5 + 0.02);

    if (bld.kind === 'market-stall') {
      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.45, 0.22, d + 0.5)),
        roofMat
      );
      awning.position.set(0, 0.24 + bodyH + 0.14, 0.1);
      awning.rotation.x = 0.12;
      awning.castShadow = true;
      group.add(plinth, body, door, winL, winR, awning);
    } else if (bld.kind === 'villa') {
      const hipRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.15, 4)),
        roofMat
      );
      hipRoof.rotation.y = Math.PI / 4;
      hipRoof.position.y = 0.24 + bodyH + 0.54;
      hipRoof.castShadow = true;
      group.add(plinth, body, door, winL, winR, hipRoof);
    } else {
      // cottage or nordic-cabin with gable roof & chimney (+ snow trim on nordic-cabin)
      const roofPeak = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.8, 1.35, 4)),
        roofMat
      );
      roofPeak.rotation.y = Math.PI / 4;
      roofPeak.position.y = 0.24 + bodyH + 0.62;
      roofPeak.castShadow = true;

      const chimney = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.42, 0.95, 0.42)),
        mats.podiumWhite ?? wallMat
      );
      chimney.position.set(w * 0.28, 0.24 + bodyH + 0.68, -d * 0.18);
      chimney.castShadow = true;
      group.add(plinth, body, door, winL, winR, roofPeak, chimney);

      if (bld.kind === 'nordic-cabin') {
        const snowTrim = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 0.45, 4)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 }))
        );
        snowTrim.rotation.y = Math.PI / 4;
        snowTrim.position.y = 0.24 + bodyH + 1.12;
        group.add(snowTrim);
      }
    }

    return group;
  }

  function ensureDetailedIsland(
    islandId: Exclude<ArchipelagoIslandId, 'lighthouse-port'>
  ): DetailedIslandRuntime {
    if (mountedIsland && mountedIsland.id === islandId) {
      return mountedIsland;
    }
    unloadMountedIsland();

    const sil = silhouettes.get(islandId);
    if (sil) sil.group.visible = false;

    const island = getArchipelagoIslandSpec(islandId);
    const islandGroup = new THREE.Group();
    const geos: THREE.BufferGeometry[] = [];
    const matsList: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];
    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      matsList.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      texs.push(t);
      return t;
    };
    const artTracker: ArtAssetTracker = { trackGeo, trackMat, trackTex };

    const terrainHitMeshes: THREE.Object3D[] = [];
    const beaconHitMeshes: THREE.Object3D[] = [];
    const auroraRibbons: Array<{ mesh: THREE.Mesh; baseX: number; phase: number }> = [];
    const flames: AnimatedFlameItem[] = [];
    const ripples: AnimatedRippleItem[] = [];
    const smokeWisps: AnimatedSmokeItem[] = [];

    const terrainFn = (x: number, z: number) => getArchipelagoIslandTerrainHeight(island.id, x, z);

    // 1. High-resolution sculpted island terrain with climate & multi-tier vertex colors
    const segs = island.radius >= 50 ? 92 : 48;
    const terrainGeo = trackGeo(
      new THREE.PlaneGeometry(island.radius * 2.18, island.radius * 2.18, segs, segs)
    );
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const tColors = new Float32Array(tPos.count * 3);
    const cSand = new THREE.Color(island.sandColorHex);
    const cTurf = new THREE.Color(island.turfColorHex);
    const cStone = new THREE.Color(island.stoneColorHex);
    const cCliff = new THREE.Color(0x8e8673);
    const cSnow = new THREE.Color(0xf8fafc);
    const cMix = new THREE.Color();

    const coastSeed = getArchipelagoCoastSeed(island.id);
    const cliffHex =
      island.climate === 'northern'
        ? 0x7b93ab
        : island.climate === 'desert'
          ? 0xc49c63
          : island.climate === 'aurora'
            ? 0x7e7aa8
            : island.climate === 'mist'
              ? 0x8697a8
              : 0x8e8673;
    cCliff.setHex(cliffHex);

    for (let i = 0; i < tPos.count; i++) {
      const lx = tPos.getX(i);
      const lz = tPos.getZ(i);
      const wx = island.center.x + lx;
      const wz = island.center.z + lz;
      const dist = Math.hypot(lx, lz);
      const rawH = getArchipelagoIslandTerrainHeight(island.id, wx, wz);
      const safeH = Number.isFinite(rawH) ? rawH : 0.2;
      const ang = Math.atan2(lz, lx);
      const organicCoast =
        1 +
        Math.sin(ang * 3 + coastSeed) * 0.045 +
        Math.cos(ang * 5 - coastSeed * 1.4) * 0.028;
      const effDist = dist / organicCoast;
      const skirtStart = Math.max(0.5, island.radius - 1.8);
      let finalY = safeH;
      if (effDist >= skirtStart) {
        const t = Math.min(1, (effDist - skirtStart) / Math.max(0.2, island.radius - skirtStart + 1.2));
        finalY = safeH * (1 - t) - 1.45 * t;
      }
      tPos.setY(i, Number.isFinite(finalY) ? finalY : -1.2);

      if (island.id === 'compass-atoll') {
        // Normal-based layered cliff colors are computed after normals.
        continue;
      }
      // Unified 3-tier elevation vertex coloring tuned per climate
      const hNorm = safeH / Math.max(1, island.peakY);
      if (island.climate === 'northern') {
        if (safeH < 1.05) {
          cMix.copy(cSand);
        } else if (safeH < 2.95) {
          const f = (safeH - 1.05) / 1.9;
          cMix.copy(cSand).lerp(cCliff, f * 0.72);
        } else if (safeH < 6.8) {
          const f = (safeH - 2.95) / 3.85;
          cMix.copy(cTurf).lerp(cSnow, 0.35 + f * 0.45);
        } else if (safeH < island.peakY * 0.8) {
          const f = (safeH - 6.8) / Math.max(0.2, island.peakY * 0.8 - 6.8);
          cMix.copy(cCliff).lerp(cSnow, 0.3 + f * 0.45);
        } else {
          cMix.copy(cSnow).lerp(cStone, 0.22);
        }
      } else if (island.climate === 'desert') {
        if (safeH < 1.15) {
          cMix.copy(cSand);
        } else if (safeH < 3.0) {
          const f = (safeH - 1.15) / 1.85;
          cMix.copy(cSand).lerp(cTurf, f * 0.65);
        } else if (safeH < 6.8) {
          const f = (safeH - 3.0) / 3.8;
          cMix.copy(cTurf).lerp(cCliff, f * 0.52);
        } else if (safeH < island.peakY * 0.82) {
          const f = (safeH - 6.8) / Math.max(0.2, island.peakY * 0.82 - 6.8);
          cMix.copy(cCliff).lerp(cStone, f * 0.55);
        } else {
          cMix.copy(cStone);
        }
      } else if (safeH < 1.25) {
        cMix.copy(cSand);
      } else if (safeH < 2.95) {
        const factor = (safeH - 1.25) / 1.7;
        cMix.copy(cSand).lerp(cCliff, factor * 0.62).lerp(cTurf, factor * 0.45);
      } else if (safeH < 6.4) {
        const factor = (safeH - 2.95) / 3.45;
        cMix.copy(cTurf).lerp(cStone, factor * 0.24);
      } else if (hNorm < 0.8) {
        const factor = (safeH - 6.4) / Math.max(0.2, island.peakY * 0.8 - 6.4);
        cMix.copy(cCliff).lerp(cStone, Math.min(1, factor * 0.45));
      } else {
        cMix.copy(cTurf).lerp(cStone, 0.52);
      }
      tColors[i * 3] = cMix.r;
      tColors[i * 3 + 1] = cMix.g;
      tColors[i * 3 + 2] = cMix.b;
    }
    terrainGeo.computeVertexNormals();
    if (island.id === 'compass-atoll') {
      const tNorm = terrainGeo.attributes.normal as THREE.BufferAttribute;
      for (let i = 0; i < tPos.count; i++) {
        const lx = tPos.getX(i);
        const lz = tPos.getZ(i);
        const py = tPos.getY(i);
        computeStorybookTerrainVertexColor(cMix, {
          height: py,
          peakY: island.peakY,
          normalY: tNorm.getY(i),
          worldX: island.center.x + lx,
          worldZ: island.center.z + lz,
          sandHex: island.sandColorHex,
          turfHex: island.turfColorHex,
          stoneHex: island.stoneColorHex,
        });
        tColors[i * 3] = cMix.r;
        tColors[i * 3 + 1] = cMix.g;
        tColors[i * 3 + 2] = cMix.b;
      }
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

    const terrainKind =
      island.climate === 'desert'
        ? 'sand'
        : island.climate === 'northern'
          ? 'snow'
          : island.climate === 'mist'
            ? 'stone'
            : 'lush';
    const terrainDetailTex = trackTex(
      createTerrainDetailTexture({ kind: terrainKind, repeat: [7, 7], seed: 300 + island.radius })
    );
    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      trackMat(
        new THREE.MeshStandardMaterial({
          map: terrainDetailTex,
          vertexColors: true,
          roughness: island.climate === 'northern' ? 0.72 : 0.88,
          metalness: island.climate === 'northern' ? 0.05 : 0.02,
        })
      )
    );
    terrainMesh.position.set(island.center.x, 0, island.center.z);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    islandGroup.add(terrainMesh);
    terrainHitMeshes.push(terrainMesh);

    // 2. Walkable Timber Landing Pier & Pilings & Mooring Cleat
    const pierTimberTex = trackTex(createTimberTexture('#bd8c5a', 4, [1, 2.2]));
    const pierTimberMat = trackMat(
      new THREE.MeshStandardMaterial({ map: pierTimberTex, roughness: 0.76, metalness: 0.02 })
    );
    const pierLen = island.pierEndZ - island.pierStartZ;
    const pierMidZ = (island.pierStartZ + island.pierEndZ) * 0.5;
    const pierDeck = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.8, 0.22, pierLen)),
      pierTimberMat
    );
    pierDeck.position.set(island.center.x, 0.17, pierMidZ);
    pierDeck.castShadow = true;
    pierDeck.receiveShadow = true;
    islandGroup.add(pierDeck);
    terrainHitMeshes.push(pierDeck);

    [-1.85, 1.85].forEach((rx) => {
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.14, 0.62, Math.max(0.5, pierLen - 0.35))),
        mats.woodDark
      );
      rail.position.set(island.center.x + rx, 0.56, pierMidZ);
      rail.castShadow = true;
      islandGroup.add(rail);
      [-1, 0, 1].forEach((endDir) => {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.45, 8)),
          mats.woodDark
        );
        post.position.set(island.center.x + rx, 0.26, pierMidZ + endDir * (pierLen * 0.42));
        islandGroup.add(post);
      });
    });

    // 3. Coastal Village Buildings + Northern Stone Hearth Stove
    island.buildings.forEach((bld) => {
      islandGroup.add(
        buildCompositeBuilding(bld, island, terrainFn, trackGeo, trackMat, flames, smokeWisps)
      );
    });

    // 4. Climate Water Features (Oases, Lagoons, Citrus Fountains, Ice Pond)
    island.waterFeatures.forEach((wf, wIdx) => {
      if (wf.kind === 'oasis' || wf.kind === 'lagoon') {
        const waterDiscGeo = trackGeo(new THREE.CircleGeometry(1, 24));
        waterDiscGeo.rotateX(-Math.PI / 2);
        const waterMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: wf.waterColorHex,
            roughness: 0.12,
            metalness: 0.1,
            transparent: true,
            opacity: 0.86,
          })
        );
        const waterMesh = new THREE.Mesh(waterDiscGeo, waterMat);
        waterMesh.scale.set(wf.radiusX, 1, wf.radiusZ);
        waterMesh.position.set(wf.x, GRAND_WORLD_WATER_LEVEL + 0.04, wf.z);
        islandGroup.add(waterMesh);

        const rippleMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          })
        );
        const rGeo = trackGeo(new THREE.RingGeometry(0.65, 0.85, 22));
        rGeo.rotateX(-Math.PI / 2);
        const rippleMesh = new THREE.Mesh(rGeo, rippleMat);
        rippleMesh.position.set(wf.x, GRAND_WORLD_WATER_LEVEL + 0.06, wf.z);
        islandGroup.add(rippleMesh);
        ripples.push({ mesh: rippleMesh, mat: rippleMat, phase: wIdx * 0.4 });
      } else if (wf.kind === 'garden-fountain') {
        const fy = terrainFn(wf.x, wf.z) - 0.12;
        const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 }));
        const outerRim = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(wf.radiusX * 0.72, wf.radiusX * 0.78, 0.55, 18)),
          rimMat
        );
        outerRim.position.set(wf.x, fy + 0.28, wf.z);
        outerRim.castShadow = true;

        const basinWater = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(wf.radiusX * 0.62, wf.radiusX * 0.62, 0.08, 18)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: wf.waterColorHex,
              roughness: 0.1,
              metalness: 0.12,
            })
          )
        );
        basinWater.position.set(wf.x, fy + 0.54, wf.z);

        const spire = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 1.05, 12)),
          rimMat
        );
        spire.position.set(wf.x, fy + 0.82, wf.z);

        const rippleMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.5,
            depthWrite: false,
          })
        );
        const rGeo = trackGeo(new THREE.RingGeometry(0.45, 0.62, 18));
        rGeo.rotateX(-Math.PI / 2);
        const rippleMesh = new THREE.Mesh(rGeo, rippleMat);
        rippleMesh.position.set(wf.x, fy + 0.6, wf.z);
        islandGroup.add(outerRim, basinWater, spire, rippleMesh);
        ripples.push({ mesh: rippleMesh, mat: rippleMat, phase: wIdx * 0.35 });
      } else {
        // ice-pond
        const iy = terrainFn(wf.x, wf.z) + 0.02;
        const iceGeo = trackGeo(new THREE.CircleGeometry(1, 22));
        iceGeo.rotateX(-Math.PI / 2);
        const iceMesh = new THREE.Mesh(
          iceGeo,
          trackMat(
            new THREE.MeshStandardMaterial({
              color: wf.waterColorHex,
              roughness: 0.08,
              metalness: 0.25,
            })
          )
        );
        iceMesh.scale.set(wf.radiusX, 1, wf.radiusZ);
        iceMesh.position.set(wf.x, iy, wf.z);
        iceMesh.receiveShadow = true;
        islandGroup.add(iceMesh);
      }
    });

    // 5. Hilltop Landmark Pillars, Roof & Glowing Beacon Crystal
    const stoneArchMat = trackMat(
      new THREE.MeshStandardMaterial({ color: island.stoneColorHex, roughness: 0.72 })
    );
    const roofArchMat = trackMat(
      new THREE.MeshStandardMaterial({ color: island.roofColorHex, roughness: 0.62 })
    );

    let avgPillarTopY = island.peakY + 2.5;
    if (island.pillars.length > 0) {
      let sumTop = 0;
      island.pillars.forEach((p) => {
        const py = terrainFn(p.x, p.z) - 0.16;
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(p.radius * 0.85, p.radius, p.height, 12)),
          stoneArchMat
        );
        col.position.set(p.x, py + p.height * 0.5, p.z);
        col.castShadow = true;
        col.receiveShadow = true;
        islandGroup.add(col);
        sumTop += py + p.height;
      });
      avgPillarTopY = sumTop / island.pillars.length;
    }

    if (island.landmarkStyle === 'coral-pavilion' || island.landmarkStyle === 'tropical-overlook') {
      const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.3, 1.55, 8)), roofArchMat);
      canopy.position.set(island.beaconPos.x, avgPillarTopY + 0.72, island.beaconPos.z);
      canopy.castShadow = true;
      islandGroup.add(canopy);
    } else if (
      island.landmarkStyle === 'compass-terrace' ||
      island.landmarkStyle === 'subtropical-belvedere'
    ) {
      const pergola = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(6.6, 0.28, 6.2)),
        mats.woodWarm
      );
      pergola.position.set(island.beaconPos.x, avgPillarTopY + 0.14, island.beaconPos.z);
      pergola.castShadow = true;
      const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.5, 1.25, 6)), roofArchMat);
      finial.position.set(island.beaconPos.x, avgPillarTopY + 0.9, island.beaconPos.z);
      islandGroup.add(pergola, finial);
    } else if (island.landmarkStyle === 'cloud-observatory') {
      const ringBeam = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.1, 4.2, 0.36, 18)),
        stoneArchMat
      );
      ringBeam.position.set(island.beaconPos.x, avgPillarTopY + 0.16, island.beaconPos.z);
      const cupola = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(3.3, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        roofArchMat
      );
      cupola.position.set(island.beaconPos.x, avgPillarTopY + 0.28, island.beaconPos.z);
      cupola.castShadow = true;
      islandGroup.add(ringBeam, cupola);
    } else if (island.landmarkStyle === 'desert-sun-arch') {
      const lintel = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.9, 0.38, 10, 20, Math.PI)),
        stoneArchMat
      );
      lintel.position.set(island.beaconPos.x, avgPillarTopY + 0.1, island.beaconPos.z);
      lintel.castShadow = true;
      const sunDisc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 16)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.45,
          })
        )
      );
      sunDisc.rotation.x = Math.PI / 2;
      sunDisc.position.set(island.beaconPos.x, avgPillarTopY + 3.4, island.beaconPos.z);
      islandGroup.add(lintel, sunDisc);
    } else if (island.landmarkStyle === 'northern-hearth-cairn') {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.1, 4.3, 0.38, 16)),
        stoneArchMat
      );
      ring.position.set(island.beaconPos.x, avgPillarTopY + 0.18, island.beaconPos.z);
      const frostRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(2.6, 2.2, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }))
      );
      frostRoof.position.set(island.beaconPos.x, avgPillarTopY + 1.38, island.beaconPos.z);
      islandGroup.add(ring, frostRoof);
    } else {
      const archRing = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.2, 4.4, 0.38, 18)),
        stoneArchMat
      );
      archRing.position.set(island.beaconPos.x, avgPillarTopY + 0.18, island.beaconPos.z);
      const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.0, 2.4, 6)), roofArchMat);
      spire.position.set(island.beaconPos.x, avgPillarTopY + 1.48, island.beaconPos.z);
      spire.castShadow = true;
      islandGroup.add(archRing, spire);
    }

    // 6. Anchored Composite Climate Trees, Flora Blossoms & Mossy Boulders
    const palmTrunkTex = trackTex(createTimberTexture('#9f7349', 4, [1, 2]));
    const palmTrunkMat = trackMat(new THREE.MeshStandardMaterial({ map: palmTrunkTex, roughness: 0.86 }));
    const islandPalmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ea85a, roughness: 0.72 }));
    const islandPalmAltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62bd58, roughness: 0.68 }));
    const islandCoconutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6d4727, roughness: 0.82 }));
    const islandPineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1d6a43, roughness: 0.82 }));
    const islandPineLightMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f8a57, roughness: 0.78 }));
    const snowCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 }));
    const stonePbr = createMossyStonePbrSet({
      baseHex: island.climate === 'northern' ? '#b8d4e8' : island.climate === 'desert' ? '#d9bc8c' : '#969c92',
      mortarHex: island.climate === 'northern' ? '#7a9ab5' : '#585c4f',
      mossHex: island.climate === 'atoll' || island.climate === 'tropical' ? '#58944a' : '#738d6e',
      mossAmount: island.climate === 'desert' || island.climate === 'northern' ? 0.08 : 0.42,
      repeat: [1.5, 1.5],
      seed: 2201 + island.radius,
    });
    disposables.push(stonePbr);
    const boulderMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: stonePbr.map,
        roughnessMap: stonePbr.roughnessMap,
        bumpMap: stonePbr.bumpMap,
        bumpScale: 0.06,
        roughness: 0.88,
      })
    );
    const iceBoulderMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.14,
        roughness: 0.18,
        metalness: 0.22,
      })
    );

    const staticFloraGroup = new THREE.Group();
    staticFloraGroup.name = `${island.id}_StaticFloraAndBoulders`;
    const floraMatCache: JungleFloraMaterialCache = { flowerByHex: new Map() };

    island.trees.forEach((tr, tIdx) => {
      const ty = terrainFn(tr.x, tr.z) - 0.16;
      if (tr.kind === 'palm') {
        const palm = buildStylizedPalmGroup(
          tr.scale,
          4100 + tIdx * 137 + Math.round(tr.x),
          palmTrunkMat,
          islandPalmMat,
          islandPalmAltMat,
          islandCoconutMat,
          artTracker,
          'standard'
        );
        palm.position.set(tr.x, ty, tr.z);
        staticFloraGroup.add(palm);
      } else if (tr.kind === 'pine') {
        const pine = buildStylizedPineGroup(
          tr.scale,
          Boolean(tr.frosted),
          mats.woodDark,
          islandPineMat,
          islandPineLightMat,
          snowCapMat,
          artTracker
        );
        pine.position.set(tr.x, ty, tr.z);
        staticFloraGroup.add(pine);
      } else {
        const cypress = buildTwistedCypressGroup(
          tr.scale,
          5100 + tIdx * 131 + Math.round(tr.x),
          mats.woodDark,
          islandPineMat,
          islandPineLightMat,
          artTracker
        );
        cypress.position.set(tr.x, ty, tr.z);
        staticFloraGroup.add(cypress);
      }
    });

    island.boulders.forEach((rk, rIdx) => {
      const ry = terrainFn(rk.x, rk.z) - 0.2;
      const boulder = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(rk.radius * 0.88, 1)),
        rk.icy ? iceBoulderMat : boulderMat
      );
      boulder.scale.set(1.06, rk.height / Math.max(0.4, rk.radius * 1.4), 0.98);
      boulder.rotation.set(rIdx * 0.35, rIdx * 0.85, 0);
      boulder.position.set(rk.x, ry + rk.height * 0.42, rk.z);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      staticFloraGroup.add(boulder);
    });

    // Subtle lush floral undergrowth clusters on non-desert/non-northern islands
    if (island.climate !== 'desert' && island.climate !== 'northern') {
      const flowerPalette = [0xf9a8d4, 0xfdba74, 0xfde047, 0xc4b5fd];
      for (let fl = 0; fl < 8; fl++) {
        const angle = (fl / 8) * Math.PI * 2 + 0.32;
        const dist = island.radius * (fl % 2 === 0 ? 0.42 : 0.62);
        const fx = island.center.x + Math.cos(angle) * dist;
        const fz = island.center.z + Math.sin(angle) * dist;
        if (Math.hypot(fx - island.beaconPos.x, fz - island.beaconPos.z) < 4.5) continue;
        const fy = terrainFn(fx, fz);
        if (fy < 0.25) continue;
        const cluster = buildJungleFloraCluster(
          0.78 + (fl % 3) * 0.14,
          6200 + fl * 79,
          islandPalmMat,
          islandPalmAltMat,
          fl % 2 === 0 ? flowerPalette[fl % flowerPalette.length] : null,
          artTracker, floraMatCache
        );
        cluster.position.set(fx, fy - 0.1, fz);
        staticFloraGroup.add(cluster);
      }
    }

    disposables.push(batchStaticMeshesByMaterial(staticFloraGroup));
    islandGroup.add(staticFloraGroup);

    // 6b. Island Signature Atmosphere & Hero Landmarks
    let lostCompass: LostCompassRuntimeVisuals | undefined = undefined;
    let worldDressing: CompassAtollDressingRuntime | undefined = undefined;
    let islandDressing: ArchipelagoIslandDressingRuntime | undefined = undefined;
    const lostCompassHitMeshes: THREE.Object3D[] = [];
    if (island.id === 'compass-atoll') {
      lostCompass = buildCompassAtollLostCompassSetpiece(island.center, terrainFn, 4);
      islandGroup.add(lostCompass.group);
      lostCompassHitMeshes.push(...lostCompass.hitMeshes);
      terrainHitMeshes.push(...lostCompass.walkableMeshes);
      lostCompass.setQuestState(currentLostCompassState);

      worldDressing = buildCompassAtollWorldDressing(
        island.center,
        island.radius,
        island.beaconPos,
        terrainFn,
        4,
        {
          qualityTier: currentQualityTier,
          sharedStoneSet: getCachedStonePbrSet(island),
          sharedTimberTex: getCachedTimberTex(island),
        }
      );
      islandGroup.add(worldDressing.group);
    } else {
      islandDressing = buildArchipelagoIslandDressing(island, terrainFn, 4, {
        qualityTier: currentQualityTier,
        sharedStoneSet: getCachedStonePbrSet(island),
        sharedTimberTex: getCachedTimberTex(island),
      });
      islandGroup.add(islandDressing.group);
    }

    const puzzleTraps = buildIslandPuzzleAndTrapVisuals(island, terrainFn, 4);
    islandGroup.add(puzzleTraps.group);
    if (currentPuzzleState && currentPuzzleState.islandId === island.id) {
      puzzleTraps.syncPuzzleState(currentPuzzleState);
    }
    if (island.id === 'mist-observatory') {
      // Soft floating alpine clouds circling Cloudcrest Dome
      const cloudMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          roughness: 0.96,
          transparent: true,
          opacity: 0.88,
        })
      );
      const cloudGeo = trackGeo(new THREE.SphereGeometry(2.2, 10, 8));
      for (let c = 0; c < 5; c++) {
        const ca = (c / 5) * Math.PI * 2;
        const cloud = new THREE.Mesh(cloudGeo, cloudMat);
        cloud.scale.set(1.75, 0.48, 1.05);
        cloud.position.set(
          island.center.x + Math.cos(ca) * 18,
          10.5 + (c % 2) * 2.2,
          island.center.z + Math.sin(ca) * 16
        );
        islandGroup.add(cloud);
      }
    } else if (island.id === 'aurora-citadel') {
      // Shimmering translucent northern-lights ribbons arcing above Starlight Citadel
      const auroraColors = [0x34d399, 0x38bdf8, 0xc084fc];
      auroraColors.forEach((hex, idx) => {
        const ribMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: hex,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false,
            fog: false,
          })
        );
        const rib = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(34, 6.2, 14, 1)),
          ribMat
        );
        const baseX = island.center.x + (idx - 1) * 8;
        rib.position.set(baseX, 18 + idx * 1.9, island.center.z + 10 - idx * 3);
        rib.rotation.y = (idx - 1) * 0.24;
        islandGroup.add(rib);
        auroraRibbons.push({ mesh: rib, baseX, phase: idx * 1.7 });
      });
    } else if (island.id === 'lantern-cove') {
      // Warm tropical harbor lantern posts welcoming newcomers from the pier
      const postGlowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.05,
          roughness: 0.25,
        })
      );
      [
        [-2.8, -19.5],
        [2.8, -19.5],
        [-2.8, -12.5],
        [2.8, -12.5],
      ].forEach(([ldx, ldz]) => {
        const lx = island.center.x + ldx;
        const lz = island.center.z + ldz;
        const ly = terrainFn(lx, lz);
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 1.9, 8)),
          mats.woodDark
        );
        post.position.set(lx, ly + 0.9, lz);
        post.castShadow = true;
        const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), postGlowMat);
        orb.position.set(lx, ly + 1.96, lz);
        islandGroup.add(post, orb);
      });
    }

    // 7. Beacon Pedestal, Crystal, Halo & Interactive Hit Volume
    const by = terrainFn(island.beaconPos.x, island.beaconPos.z) - 0.16;
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.84, 0.98, 1.05, 12)),
      stoneArchMat
    );
    plinth.position.set(island.beaconPos.x, by + 0.52, island.beaconPos.z);
    plinth.castShadow = true;

    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: island.beaconColorHex,
        emissiveIntensity: 0.25,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const crystal = new THREE.Mesh(beaconCrystalGeo, crystalMat);
    crystal.position.set(island.beaconPos.x, by + 1.75, island.beaconPos.z);
    crystal.castShadow = true;

    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: island.beaconColorHex,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );
    const haloRing = new THREE.Mesh(beaconHaloGeo, haloMat);
    haloRing.position.set(island.beaconPos.x, by + 1.08, island.beaconPos.z);

    const beaconHit = new THREE.Mesh(beaconHitGeo, transparentHitMat);
    beaconHit.position.set(island.beaconPos.x, by + 1.8, island.beaconPos.z);
    beaconHit.userData.archipelagoIslandId = island.id;
    beaconHitMeshes.push(beaconHit);

    islandGroup.add(plinth, crystal, haloRing, beaconHit);

    // 8. Optional Anchored Sanctuary Trial Shrine
    const trialHitMeshes: THREE.Object3D[] = [];
    let trialShrine: DetailedIslandRuntime['trialShrine'] = undefined;
    const shrineSpec = getArchipelagoTrialShrineSpec(island.id);
    if (shrineSpec) {
      const sx = Number((island.center.x + shrineSpec.dx).toFixed(2));
      const sz = Number((island.center.z + shrineSpec.dz).toFixed(2));
      const sy = terrainFn(sx, sz) - 0.14;

      const sGroup = new THREE.Group();
      sGroup.position.set(sx, sy, sz);

      const sStep = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.88, 0.96, 0.16, 8)),
        stoneArchMat
      );
      sStep.position.y = 0.08;
      sStep.receiveShadow = true;

      const sPlinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.68, 0.84, 0.62, 8)),
        stoneArchMat
      );
      sPlinth.position.y = 0.45;
      sPlinth.castShadow = true;

      const sCrystalMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: shrineSpec.accentHex,
          emissive: shrineSpec.accentHex,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.3,
        })
      );
      const sCrystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.36, 0)), sCrystalMat);
      sCrystal.position.y = 1.48;
      sCrystal.castShadow = true;

      const sOrbit = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.04, 8, 24)), sCrystalMat);
      sOrbit.position.y = 1.48;
      sOrbit.rotation.x = Math.PI * 0.35;

      const sHaloMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: shrineSpec.accentHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      const sHaloGeo = trackGeo(new THREE.RingGeometry(0.95, 1.24, 28));
      sHaloGeo.rotateX(-Math.PI / 2);
      const sHalo = new THREE.Mesh(sHaloGeo, sHaloMat);
      sHalo.position.y = 0.14;

      const sHit = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.5, 12)),
        transparentHitMat
      );
      sHit.position.y = 1.25;
      sHit.userData.trialId = shrineSpec.id;
      trialHitMeshes.push(sHit);

      sGroup.add(sStep, sPlinth, sCrystal, sOrbit, sHalo, sHit);
      islandGroup.add(sGroup);

      trialShrine = {
        id: shrineSpec.id,
        accentHex: shrineSpec.accentHex,
        crystal: sCrystal,
        crystalMat: sCrystalMat,
        orbitRing: sOrbit,
        haloRing: sHalo,
        haloMat: sHaloMat,
      };
    }

    root.add(islandGroup);

    const runtime: DetailedIslandRuntime = {
      id: islandId,
      group: islandGroup,
      geos,
      mats: matsList,
      texs,
      disposables,
      terrainHitMeshes,
      beaconHitMeshes,
      trialHitMeshes,
      lostCompassHitMeshes,
      puzzleHitMeshes: puzzleTraps.hitMeshes,
      lostCompass,
      worldDressing,
      islandDressing,
      puzzleTraps,
      auroraRibbons,
      trialShrine,
      beaconCrystal: crystal,
      beaconCrystalMat: crystalMat,
      beaconHalo: haloRing,
      beaconHaloMat: haloMat,
      beaconColorHex: island.beaconColorHex,
      flames,
      ripples,
      smokeWisps,
    };
    mountedIsland = runtime;
    applyLitToRuntime(runtime);
    applyTrialsToRuntime(runtime);
    return runtime;
  }

  const syncLod = (
    activeIslandId: ArchipelagoIslandId,
    targetIslandId: ArchipelagoIslandId | null,
    tNorm: number
  ): ArchipelagoLodSyncResult => {
    let desiredMountedId: ArchipelagoIslandId = 'lighthouse-port';

    if (targetIslandId && targetIslandId !== 'lighthouse-port') {
      if (tNorm >= 0.38) {
        desiredMountedId = targetIslandId;
      } else if (activeIslandId !== 'lighthouse-port') {
        desiredMountedId = activeIslandId;
      }
    } else if (targetIslandId === 'lighthouse-port') {
      desiredMountedId = tNorm < 0.55 ? activeIslandId : 'lighthouse-port';
    } else {
      desiredMountedId = activeIslandId;
    }

    const currentMountedId: ArchipelagoIslandId = mountedIsland?.id ?? 'lighthouse-port';
    if (desiredMountedId === currentMountedId) {
      return { changed: false, mountedIslandId: currentMountedId };
    }

    if (desiredMountedId === 'lighthouse-port') {
      unloadMountedIsland();
    } else {
      ensureDetailedIsland(desiredMountedId);
    }
    return { changed: true, mountedIslandId: desiredMountedId };
  };

  const setLitBeacons = (litIds: ArchipelagoIslandId[]) => {
    currentLitIds = litIds;
    const litSet = new Set(litIds);
    silhouettes.forEach((sil, id) => {
      const isLit = litSet.has(id);
      sil.beaconDotMat.opacity = isLit ? 0.95 : 0.35;
      sil.beaconDotMat.color.setHex(isLit ? sil.colorHex : 0x94a3b8);
    });
    if (mountedIsland) {
      applyLitToRuntime(mountedIsland);
    }
  };

  const setCompletedTrials = (completedTrialIds: string[]) => {
    currentCompletedTrialIds = completedTrialIds;
    if (mountedIsland) {
      applyTrialsToRuntime(mountedIsland);
    }
  };

  const setLostCompassSteps = (steps: readonly LostCompassStepId[]) => {
    const hasFollow = steps.includes('follow');
    const hasPush = steps.includes('push');
    const hasOpen = steps.includes('open');
    currentLostCompassState = {
      phase: hasOpen ? 'COMPLETED' : hasPush ? 'OPEN_ACTIVE' : hasFollow ? 'PUSH_ACTIVE' : 'IDLE',
      completedSteps: steps,
      litStoneCount: hasFollow ? 7 : currentLostCompassState.litStoneCount,
    };
    mountedIsland?.lostCompass?.setQuestState(currentLostCompassState);
  };

  const setLostCompassQuestState = (state: {
    phase: LostCompassPhase;
    completedSteps: readonly LostCompassStepId[];
    litStoneCount: number;
  }) => {
    currentLostCompassState = state;
    mountedIsland?.lostCompass?.setQuestState(state);
  };

  const setIslandPuzzleState = (state: IslandPuzzleRuntimeState | null) => {
    currentPuzzleState = state;
    if (state && mountedIsland && state.islandId === mountedIsland.id) {
      mountedIsland.puzzleTraps?.syncPuzzleState(state);
    }
  };

  const updateIdle = (elapsed: number, reducedMotion: boolean) => {
    if (!mountedIsland) return;
    mountedIsland.lostCompass?.update(elapsed, reducedMotion);
    mountedIsland.worldDressing?.update(elapsed, reducedMotion);
    mountedIsland.islandDressing?.update(elapsed, reducedMotion);
    mountedIsland.puzzleTraps?.update(elapsed, reducedMotion);
    if (reducedMotion) return;

    const isLit = mountedIsland.beaconCrystalMat.emissiveIntensity > 0.8;
    mountedIsland.beaconCrystal.rotation.y = elapsed * (isLit ? 1.45 : 0.5);
    mountedIsland.beaconHalo.rotation.z = elapsed * 0.42;
    if (isLit) {
      mountedIsland.beaconHalo.scale.setScalar(1.2 + Math.sin(elapsed * 2.5) * 0.1);
    }

    if (mountedIsland.trialShrine) {
      const sh = mountedIsland.trialShrine;
      const cleared = sh.crystalMat.emissiveIntensity > 0.9;
      sh.crystal.position.y = 1.48 + Math.sin(elapsed * 2.2) * 0.1;
      sh.crystal.rotation.y = elapsed * (cleared ? 1.5 : 0.75);
      sh.orbitRing.rotation.z = elapsed * 0.9;
      sh.orbitRing.rotation.x = Math.PI * 0.35 + Math.sin(elapsed * 1.1) * 0.2;
      sh.haloRing.scale.setScalar((cleared ? 1.08 : 1.0) + Math.sin(elapsed * 2.4) * 0.06);
    }

    for (let i = 0; i < mountedIsland.auroraRibbons.length; i++) {
      const ar = mountedIsland.auroraRibbons[i];
      ar.mesh.position.x = ar.baseX + Math.sin(elapsed * 0.35 + ar.phase) * 2.6;
      ar.mesh.position.y += Math.sin(elapsed * 0.55 + ar.phase) * 0.008;
    }

    for (let i = 0; i < mountedIsland.flames.length; i++) {
      const fl = mountedIsland.flames[i];
      const flicker = 0.85 + Math.sin(elapsed * 8.2 + fl.phase) * 0.22;
      fl.mesh.scale.set(
        0.92 + Math.cos(elapsed * 5.6 + fl.phase) * 0.1,
        fl.baseScaleY * flicker,
        0.92
      );
    }

    for (let i = 0; i < mountedIsland.ripples.length; i++) {
      const rp = mountedIsland.ripples[i];
      const p = (elapsed * 0.48 + rp.phase) % 1;
      rp.mesh.scale.setScalar(0.8 + p * 1.4);
      rp.mat.opacity = 0.55 * (1 - p);
    }

    for (let i = 0; i < mountedIsland.smokeWisps.length; i++) {
      const sm = mountedIsland.smokeWisps[i];
      const p = (elapsed * 0.55 + sm.phase) % 1;
      sm.mesh.position.y = sm.baseY + p * 1.25;
      sm.mesh.position.x = sm.baseX + Math.sin(elapsed * 1.6 + sm.phase * 6) * 0.2;
      sm.mesh.scale.setScalar(0.75 + p * 0.75);
    }
  };

  const setQualityTier = (tier: MeowlandQualityTier) => {
    if (tier === currentQualityTier) return;
    currentQualityTier = tier;
    if (mountedIsland) {
      const remountId = mountedIsland.id;
      unloadMountedIsland();
      ensureDetailedIsland(remountId);
    }
  };

  return {
    syncLod,
    setLitBeacons,
    setCompletedTrials,
    setLostCompassSteps,
    setLostCompassQuestState,
    setIslandPuzzleState,
    setQualityTier,
    getMountedIslandId: () => mountedIsland?.id ?? 'lighthouse-port',
    getActiveTerrainHitMeshes: () => mountedIsland?.terrainHitMeshes ?? emptyHits,
    getActiveBeaconHitMeshes: () => mountedIsland?.beaconHitMeshes ?? emptyHits,
    getActiveTrialHitMeshes: () => mountedIsland?.trialHitMeshes ?? emptyHits,
    getActiveLostCompassHitMeshes: () => mountedIsland?.lostCompassHitMeshes ?? emptyHits,
    getActivePuzzleHitMeshes: () => mountedIsland?.puzzleHitMeshes ?? emptyHits,
    updateIdle,
    dispose: () => {
      unloadMountedIsland();
      silhouettes.forEach((sil) => root.remove(sil.group));
      silhouettes.clear();
      cachedStonePbrSets.forEach((s) => s.dispose());
      cachedStonePbrSets.clear();
      cachedTimberTexs.forEach((t) => t.dispose());
      cachedTimberTexs.clear();
      sharedGeos.forEach((g) => g.dispose());
      sharedMats.forEach((m) => m.dispose());
    },
  };
}
