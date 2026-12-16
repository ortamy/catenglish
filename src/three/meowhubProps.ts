import * as THREE from 'three';
import { getSpeakingClubRoomByTheme } from '../engine/speakingClubCatalog';
import type { SpeakingClubThemeId } from '../types/multiplayer';
import type { Vec3Town } from '../engine/catTownWorld';
import type { CatMaterialLibrary } from './catMaterials';
import type { LocationLightingMood } from './catTownProps';
import {
  createBlueprintArtTexture,
  createBrickWallTexture,
  createBroadsheetProofTexture,
  createCafeChalkboardTexture,
  createCafeTileTexture,
  createCitySkylineTexture,
  createCobblestoneTexture,
  createConcreteFloorTexture,
  createDarkDeckPlanksTexture,
  createDaySkylineTexture,
  createDebateMotionPlacardTexture,
  createDepartureBoardTexture,
  createFerryTeakDeckTexture,
  createHerringboneOakTexture,
  createIlluminatedManuscriptTexture,
  createLaptopScreenTexture,
  createMahoganyVaultTileTexture,
  createMarketSignTexture,
  createMarquetryDebateFloorTexture,
  createNauticalChartTexture,
  createObservatorySlateTexture,
  createPressTypeCaseTexture,
  createPressroomOakAndInkTexture,
  createStarChartTexture,
  createStonePaverTexture,
  createStrategyMatrixTexture,
  createStudioAcousticWallTexture,
  createSunsetHorizonTexture,
  createTerrazzoTexture,
  createVinylLabelTexture,
  createWalnutBoardroomFloorTexture,
  createWhiteboardSprintTexture,
  createWovenRugTexture,
} from './meowhubTextures';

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

// Pre-allocated scratch helpers for zero-allocation updateIdle()
const _tmpMatrix = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3(1, 1, 1);

export function getBreakoutLightingMood(themeId: SpeakingClubThemeId): LocationLightingMood {
  if (themeId === 'starlight-observatory') {
    return {
      skyHex: 0x0b1229,
      fogHex: 0x0b1229,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0x818cf8,
      hemiGroundHex: 0x1e1b4b,
      hemiIntensity: 0.82,
      sunHex: 0xe0e7ff,
      sunIntensity: 0.92,
      sunPosition: [9, 13, -7],
      envIntensity: 0.44,
      exposure: 1.08,
    };
  }
  if (themeId === 'midnight-jazz-rooftop') {
    return {
      skyHex: 0x151029,
      fogHex: 0x151029,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0xc084fc,
      hemiGroundHex: 0x1f172a,
      hemiIntensity: 0.78,
      sunHex: 0xfde68a,
      sunIntensity: 0.9,
      sunPosition: [-7, 11, 8],
      envIntensity: 0.4,
      exposure: 1.08,
    };
  }
  if (themeId === 'sunset-departure-gate') {
    return {
      skyHex: 0x2b2142,
      fogHex: 0x2b2142,
      fogNear: 21,
      fogFar: 50,
      hemiSkyHex: 0xfda4af,
      hemiGroundHex: 0x334155,
      hemiIntensity: 0.84,
      sunHex: 0xfdba74,
      sunIntensity: 1.12,
      sunPosition: [-10, 9, 9],
      envIntensity: 0.44,
      exposure: 1.06,
    };
  }
  if (themeId === 'lantern-night-market') {
    return {
      skyHex: 0x1e1629,
      fogHex: 0x1e1629,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0xfbbf24,
      hemiGroundHex: 0x292524,
      hemiIntensity: 0.78,
      sunHex: 0xfef08a,
      sunIntensity: 0.96,
      sunPosition: [8, 12, 8],
      envIntensity: 0.4,
      exposure: 1.08,
    };
  }
  if (themeId === 'cozy-real-estate-lounge') {
    return {
      skyHex: 0xedf6f0,
      fogHex: 0xedf6f0,
      fogNear: 24,
      fogFar: 54,
      hemiSkyHex: 0xf0fdf4,
      hemiGroundHex: 0xd1d5db,
      hemiIntensity: 0.8,
      sunHex: 0xfffbeb,
      sunIntensity: 1.22,
      sunPosition: [9, 14, 10],
      envIntensity: 0.5,
      exposure: 1.02,
    };
  }
  if (themeId === 'emerald-botanical-deck') {
    return {
      skyHex: 0xe6f7ee,
      fogHex: 0xe6f7ee,
      fogNear: 24,
      fogFar: 54,
      hemiSkyHex: 0xd1fae5,
      hemiGroundHex: 0x94a3b8,
      hemiIntensity: 0.82,
      sunHex: 0xfefce8,
      sunIntensity: 1.24,
      sunPosition: [10, 15, 9],
      envIntensity: 0.5,
      exposure: 1.02,
    };
  }
  if (themeId === 'startup-loft') {
    return {
      skyHex: 0xf1f5f9,
      fogHex: 0xf1f5f9,
      fogNear: 24,
      fogFar: 54,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0xcbd5e1,
      hemiIntensity: 0.8,
      sunHex: 0xffffff,
      sunIntensity: 1.18,
      sunPosition: [8, 14, 10],
      envIntensity: 0.5,
      exposure: 1.0,
    };
  }
  if (themeId === 'midnight-press-salon') {
    return {
      skyHex: 0x1a1412,
      fogHex: 0x1a1412,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0xf59e0b,
      hemiGroundHex: 0x29201b,
      hemiIntensity: 0.78,
      sunHex: 0xfef3c7,
      sunIntensity: 0.96,
      sunPosition: [7, 12, 8],
      envIntensity: 0.42,
      exposure: 1.08,
    };
  }
  if (themeId === 'velvet-debate-amphitheater') {
    return {
      skyHex: 0x1a0e16,
      fogHex: 0x1a0e16,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0xfb7185,
      hemiGroundHex: 0x2d1421,
      hemiIntensity: 0.8,
      sunHex: 0xfde68a,
      sunIntensity: 1.02,
      sunPosition: [0, 14, 7],
      envIntensity: 0.42,
      exposure: 1.08,
    };
  }
  if (themeId === 'sunken-archive-vault') {
    return {
      skyHex: 0x0d1f1a,
      fogHex: 0x0d1f1a,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0x34d399,
      hemiGroundHex: 0x172620,
      hemiIntensity: 0.82,
      sunHex: 0xfef08a,
      sunIntensity: 0.94,
      sunPosition: [-7, 13, 8],
      envIntensity: 0.44,
      exposure: 1.08,
    };
  }
  if (themeId === 'glass-boardroom-terrace') {
    return {
      skyHex: 0xeaf2f8,
      fogHex: 0xeaf2f8,
      fogNear: 24,
      fogFar: 54,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0xcbd5e1,
      hemiIntensity: 0.84,
      sunHex: 0xffffff,
      sunIntensity: 1.24,
      sunPosition: [9, 14, 10],
      envIntensity: 0.52,
      exposure: 1.0,
    };
  }
  if (themeId === 'vintage-vinyl-booth') {
    return {
      skyHex: 0x241926,
      fogHex: 0x241926,
      fogNear: 20,
      fogFar: 48,
      hemiSkyHex: 0xf472b6,
      hemiGroundHex: 0x2e1f33,
      hemiIntensity: 0.82,
      sunHex: 0xfde68a,
      sunIntensity: 0.98,
      sunPosition: [7, 12, 8],
      envIntensity: 0.44,
      exposure: 1.08,
    };
  }
  if (themeId === 'harbor-ferry-deck') {
    return {
      skyHex: 0x102033,
      fogHex: 0x102033,
      fogNear: 20,
      fogFar: 50,
      hemiSkyHex: 0x38bdf8,
      hemiGroundHex: 0x1e293b,
      hemiIntensity: 0.82,
      sunHex: 0xfef3c7,
      sunIntensity: 0.98,
      sunPosition: [-8, 12, 9],
      envIntensity: 0.44,
      exposure: 1.08,
    };
  }
  // cozy-cat-cafe
  return {
    skyHex: 0xf5efe6,
    fogHex: 0xf5efe6,
    fogNear: 24,
    fogFar: 54,
    hemiSkyHex: 0xfef3c7,
    hemiGroundHex: 0xd6d3d1,
    hemiIntensity: 0.78,
    sunHex: 0xfffbeb,
    sunIntensity: 1.22,
    sunPosition: [9, 14, 10],
    envIntensity: 0.48,
    exposure: 1.0,
  };
}

export function buildMeowhubBreakoutEnvironment(
  mats: CatMaterialLibrary,
  themeId: SpeakingClubThemeId,
  maxAniso = 2
): MeowhubBreakoutEnvironment {
  const spec = getSpeakingClubRoomByTheme(themeId);
  const mood = getBreakoutLightingMood(themeId);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const root = new THREE.Group();
  root.name = `MeowhubRoom_${themeId}`;

  const isDarkTheme =
    themeId === 'starlight-observatory' ||
    themeId === 'midnight-jazz-rooftop' ||
    themeId === 'sunset-departure-gate' ||
    themeId === 'lantern-night-market' ||
    themeId === 'midnight-press-salon' ||
    themeId === 'velvet-debate-amphitheater' ||
    themeId === 'sunken-archive-vault' ||
    themeId === 'vintage-vinyl-booth' ||
    themeId === 'harbor-ferry-deck';

  const outerColor =
    themeId === 'starlight-observatory'
      ? 0x090f20
      : themeId === 'midnight-jazz-rooftop'
        ? 0x110c21
        : themeId === 'sunset-departure-gate'
          ? 0x1d1931
          : themeId === 'lantern-night-market'
            ? 0x17111e
            : themeId === 'midnight-press-salon'
              ? 0x130e0c
              : themeId === 'velvet-debate-amphitheater'
                ? 0x12090f
                : themeId === 'sunken-archive-vault'
                  ? 0x091612
                  : themeId === 'vintage-vinyl-booth'
                    ? 0x19111b
                    : themeId === 'harbor-ferry-deck'
                      ? 0x0a1624
                      : themeId === 'glass-boardroom-terrace'
                        ? 0xd5e4ef
                        : themeId === 'emerald-botanical-deck'
                          ? 0xc3e9d4
                          : themeId === 'startup-loft'
                            ? 0xe2e8f0
                            : 0xdcece2;

  const outerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: outerColor, roughness: 0.95, metalness: 0 })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accentHex),
      roughness: 0.42,
      metalness: 0.1,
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
  const crimsonGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfca5a5,
      emissive: 0xef4444,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.04,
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
  const limeLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.68, metalness: 0.02 })
  );
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.16,
      transparent: true,
      opacity: 0.82,
    })
  );
  const glassPaneMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  const stoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.84, metalness: 0.04 })
  );
  const ironMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 })
  );

  // Outer infinity horizon skirt
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(46, 40)), outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Textured main playable floor slab
  const playableW = spec.bounds.maxX - spec.bounds.minX + 1.2;
  const playableD = spec.bounds.maxZ - spec.bounds.minZ + 1.2;
  let floorTex: THREE.Texture | null = null;
  if (themeId === 'cozy-real-estate-lounge' || themeId === 'cozy-cat-cafe') {
    floorTex = trackTex(createHerringboneOakTexture(maxAniso, 4, 4));
  } else if (themeId === 'starlight-observatory') {
    floorTex = trackTex(createObservatorySlateTexture(maxAniso));
  } else if (themeId === 'sunset-departure-gate') {
    floorTex = trackTex(createTerrazzoTexture(maxAniso, 4, 4));
  } else if (themeId === 'midnight-jazz-rooftop') {
    floorTex = trackTex(createDarkDeckPlanksTexture(maxAniso, 4, 4));
  } else if (themeId === 'emerald-botanical-deck') {
    floorTex = trackTex(createStonePaverTexture(maxAniso, 4, 4));
  } else if (themeId === 'lantern-night-market') {
    floorTex = trackTex(createCobblestoneTexture(maxAniso, 4, 4));
  } else if (themeId === 'startup-loft') {
    floorTex = trackTex(createConcreteFloorTexture(maxAniso, 3, 3));
  } else if (themeId === 'midnight-press-salon') {
    floorTex = trackTex(createPressroomOakAndInkTexture(maxAniso, 4, 4));
  } else if (themeId === 'velvet-debate-amphitheater') {
    floorTex = trackTex(createMarquetryDebateFloorTexture(maxAniso));
  } else if (themeId === 'sunken-archive-vault') {
    floorTex = trackTex(createMahoganyVaultTileTexture(maxAniso, 4, 4));
  } else if (themeId === 'glass-boardroom-terrace') {
    floorTex = trackTex(createWalnutBoardroomFloorTexture(maxAniso, 4, 4));
  } else if (themeId === 'vintage-vinyl-booth') {
    floorTex = trackTex(createDarkDeckPlanksTexture(maxAniso, 4, 4));
  } else if (themeId === 'harbor-ferry-deck') {
    floorTex = trackTex(createFerryTeakDeckTexture(maxAniso, 4, 4));
  }

  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: floorTex,
      roughness: themeId === 'startup-loft' || themeId === 'sunset-departure-gate' ? 0.62 : 0.84,
      metalness: 0.04,
    })
  );
  const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(playableW, 0.14, playableD)), floorMat);
  floorMesh.position.y = -0.07;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Architectural floor plinth trim
  const trimMat = isDarkTheme ? mats.brassGold : mats.podiumWhite;
  const hTrimGeo = trackGeo(new THREE.BoxGeometry(playableW + 0.16, 0.14, 0.24));
  const vTrimGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.14, playableD + 0.16));
  const nTrim = new THREE.Mesh(hTrimGeo, trimMat);
  nTrim.position.set(0, 0.02, spec.bounds.minZ - 0.56);
  const sTrim = nTrim.clone();
  sTrim.position.z = spec.bounds.maxZ + 0.56;
  const wTrim = new THREE.Mesh(vTrimGeo, trimMat);
  wTrim.position.set(spec.bounds.minX - 0.56, 0.02, 0);
  const eTrim = wTrim.clone();
  eTrim.position.x = spec.bounds.maxX + 0.56;
  root.add(nTrim, sTrim, wTrim, eTrim);

  // Shared helper for crisp potted indoor/conservatory foliage (4–7 parts, bottom-center grounded)
  const addPottedPlant = (
    px: number,
    pz: number,
    scale = 1,
    potMat: THREE.Material = mats.loungePotMat,
    withFlowers = false
  ): THREE.Group => {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.scale.setScalar(scale);

    const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.42, 0.06, 16)), potMat);
    saucer.position.y = 0.03;
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.34, 0.58, 16)), potMat);
    pot.position.y = 0.34;
    pot.castShadow = true;
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.48, 0.045, 8, 18)), potMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.62;
    const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 14)), mats.woodDark);
    soil.position.y = 0.6;
    pg.add(saucer, pot, rim, soil);

    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      const leaf = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.32, 10, 8)),
        i % 3 === 0 ? limeLeafMat : i % 2 === 0 ? foliageMat : deepLeafMat
      );
      leaf.scale.set(1.25, 0.32, 0.72);
      leaf.position.set(Math.cos(ang) * 0.28, 0.85 + (i % 2) * 0.16, Math.sin(ang) * 0.28);
      leaf.rotation.set(0.25, -ang, 0.22);
      leaf.castShadow = true;
      pg.add(leaf);
    }
    if (withFlowers) {
      for (let f = 0; f < 3; f++) {
        const ang = f * 2.1 + 0.4;
        const blossom = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(0.09, 0)),
          f % 2 === 0 ? coralGlowMat : warmGlowMat
        );
        blossom.position.set(Math.cos(ang) * 0.24, 1.06 + f * 0.04, Math.sin(ang) * 0.24);
        pg.add(blossom);
      }
    }
    root.add(pg);
    return pg;
  };

  // Animated handles
  const twinkleStars: THREE.Mesh[] = [];
  const lanternBulbs: THREE.Mesh[] = [];
  const swayingLanternGroups: THREE.Group[] = [];
  const swayingPlants: THREE.Object3D[] = [];
  const steamWisps: THREE.Mesh[] = [];
  const waterRings: THREE.Mesh[] = [];
  const koiFishGroups: { group: THREE.Group; phase: number; radius: number; speed: number }[] = [];
  const beaconLights: THREE.Mesh[] = [];
  const candleFlames: THREE.Mesh[] = [];
  let globeGroup: THREE.Group | null = null;
  let orreryArmGroup: THREE.Group | null = null;
  let telescopeSwivel: THREE.Group | null = null;
  let botPropGroup: THREE.Group | null = null;
  let pressWheelGroup: THREE.Group | null = null;
  let hourglassGroup: THREE.Group | null = null;
  let magnifierGroup: THREE.Group | null = null;
  const turntableDiscs: THREE.Object3D[] = [];
  let beaconBeamGroup: THREE.Group | null = null;
  let helmWheel: THREE.Group | null = null;
  let dustMotesMesh: THREE.InstancedMesh | null = null;
  let dustMoteSeeds: { x: number; y: number; z: number; phase: number; speed: number }[] = [];
  let starFieldInstanced: THREE.InstancedMesh | null = null;
  let starFieldSeeds: { x: number; y: number; z: number; baseScale: number; phase: number }[] = [];

  // =========================================================================
  // 1. COZY REAL ESTATE LOUNGE
  // =========================================================================
  if (themeId === 'cozy-real-estate-lounge') {
    const rugTex = trackTex(createWovenRugTexture(maxAniso));
    const rugMat = trackMat(
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92, metalness: 0 })
    );
    const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.45, 3.45, 0.024, 40)), rugMat);
    rug.position.set(0, 0.012, 0.15);
    rug.receiveShadow = true;
    root.add(rug);

    // Paneled Wainscoted North & West Walls (open South/East for clear camera sightlines)
    const wallY = 1.95;
    const northWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.9, 0.28)), mats.loungeWallMat);
    northWall.position.set(0, wallY, -7.28);
    northWall.receiveShadow = true;
    const northWainscot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 1.15, 0.34)), mats.loungeWainscotMat);
    northWainscot.position.set(0, 0.575, -7.25);
    const northCrown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.3, 0.16, 0.4)), mats.podiumWhite);
    northCrown.position.set(0, 3.9, -7.22);

    const westWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.9, 15.2)), mats.loungeWallMat);
    westWall.position.set(-7.28, wallY, 0);
    westWall.receiveShadow = true;
    const westWainscot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 1.15, 15.2)), mats.loungeWainscotMat);
    westWainscot.position.set(-7.25, 0.575, 0);
    root.add(northWall, northWainscot, northCrown, westWall, westWainscot);

    // Sunlit Mullioned Windows on North & West Walls
    const addWindow = (wx: number, wz: number, ry: number) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 2.25, wz);
      wg.rotation.y = ry;
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.95, 0.14)), mats.podiumWhite);
      const glowBack = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.15, 1.65)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xfef9c3 }))
      );
      glowBack.position.z = 0.08;
      const glass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.15, 1.65)), glassPaneMat);
      glass.position.z = 0.095;
      const vBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.7, 0.12)), mats.podiumWhite);
      vBar.position.z = 0.09;
      const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.08, 0.12)), mats.podiumWhite);
      hBar.position.z = 0.09;
      // Soft sage curtains flanking window
      [-1.18, 1.18].forEach((cx) => {
        const curtain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 2.15, 12)), mats.loungeSofaCreamMat);
        curtain.position.set(cx, -0.05, 0.16);
        wg.add(curtain);
      });
      wg.add(frame, glowBack, glass, vBar, hBar);
      root.add(wg);
    };
    addWindow(-4.2, -7.1, 0);
    addWindow(4.2, -7.1, 0);
    addWindow(-7.1, -2.5, Math.PI / 2);

    // Framed Architectural Floorplan Artwork on West Wall
    const artTex = trackTex(createBlueprintArtTexture(maxAniso));
    const artMat = trackMat(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.45 }));
    const artFrame = new THREE.Group();
    artFrame.position.set(-7.08, 2.18, 2.4);
    artFrame.rotation.y = Math.PI / 2;
    const outerF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.25, 0.08)), mats.loungeWalnutMat);
    const canvasPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.98, 1.04)), artMat);
    canvasPlane.position.z = 0.045;
    artFrame.add(outerF, canvasPlane);
    root.add(artFrame);

    // Curated Bookshelf against North-West Corner (-5.5, -6.3)
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(-5.6, 0, -6.45);
    const shelfBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 2.25, 0.48)), mats.loungeWalnutMat);
    shelfBack.position.y = 1.125;
    shelfBack.castShadow = true;
    shelfGroup.add(shelfBack);
    [0.55, 1.15, 1.75].forEach((sy, sIdx) => {
      const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.08, 0.54)), mats.loungeOakMat);
      plank.position.set(0, sy, 0.04);
      shelfGroup.add(plank);
      const bookMats = [mats.loungeBookNavyMat, mats.loungeBookAmberMat, mats.loungeBookTerracottaMat, mats.mintPrimary];
      for (let b = 0; b < 5; b++) {
        const bk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.34 + (b % 2) * 0.08, 0.28)), bookMats[(b + sIdx) % 4]);
        bk.position.set(-0.5 + b * 0.22, sy + 0.21, 0.08);
        shelfGroup.add(bk);
      }
    });
    root.add(shelfGroup);

    // Architectural Scale House on Illuminated Display Plinth (center: 0, -0.8)
    const modelGroup = new THREE.Group();
    modelGroup.position.set(0, 0, -0.8);
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.58, 1.4)), mats.podiumWhite);
    plinth.position.y = 0.29;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    const plinthTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.26, 0.07, 1.46)), mats.brassGold);
    plinthTrim.position.y = 0.55;
    const baseTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.08, 1.18)), mats.loungeOakMat);
    baseTray.position.y = 0.63;
    const lawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.82, 0.04, 1.06)), foliageMat);
    lawn.position.y = 0.68;
    const houseBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.58, 0.74)), mats.creamPorcelain);
    houseBody.position.set(-0.18, 0.99, 0);
    houseBody.castShadow = true;
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.82, 0.46, 4)), mats.coralToy);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(-0.18, 1.5, 0);
    roof.castShadow = true;
    const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.32, 0.14)), mats.loungeBookTerracottaMat);
    chimney.position.set(-0.42, 1.56, -0.14);
    const frontDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.32, 0.05)), mats.loungeWalnutMat);
    frontDoor.position.set(-0.18, 0.85, 0.38);
    const winL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.18, 0.04)), warmGlowMat);
    winL.position.set(-0.48, 0.98, 0.38);
    const winR = winL.clone();
    winR.position.x = 0.12;
    const garage = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.42, 0.58)), mats.mintPrimary);
    garage.position.set(0.54, 0.9, 0.04);
    garage.castShadow = true;
    const miniTree = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.42, 10)), deepLeafMat);
    miniTree.position.set(0.72, 0.9, -0.34);
    const glassCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 1.02, 1.2)), glassPaneMat);
    glassCover.position.y = 1.15;
    modelGroup.add(plinth, plinthTrim, baseTray, lawn, houseBody, roof, chimney, frontDoor, winL, winR, garage, miniTree, glassCover);
    root.add(modelGroup);

    // Blueprint Board Wall (0, -4.25)
    const bpGroup = new THREE.Group();
    bpGroup.position.set(0, 0, -4.25);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 2.5, 0.28)), mats.loungeWalnutMat);
    frame.position.y = 1.25;
    frame.castShadow = true;
    const bpTex = trackTex(createBlueprintArtTexture(maxAniso));
    const bpSheetMat = trackMat(new THREE.MeshStandardMaterial({ map: bpTex, roughness: 0.42 }));
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 1.85, 0.06)), bpSheetMat);
    sheet.position.set(0, 1.4, 0.15);
    bpGroup.add(frame, sheet);
    root.add(bpGroup);

    // Two Facing Plush Tufted Emerald Lounge Sofas
    [
      { x: -3.3, z: 1.15, ry: Math.PI / 2 },
      { x: 3.3, z: 1.15, ry: -Math.PI / 2 },
    ].forEach((s) => {
      const sg = new THREE.Group();
      sg.position.set(s.x, 0, s.z);
      sg.rotation.y = s.ry;
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.36, 0.92)), mats.loungeSofaSageMat);
      base.position.y = 0.26;
      base.castShadow = true;
      const seatCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.14, 0.78)), mats.mintPrimary);
      seatCushion.position.set(0, 0.47, 0.04);
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.8, 0.24)), mats.mintEdge);
      back.position.set(0, 0.56, -0.34);
      back.castShadow = true;
      [-0.86, 0.86].forEach((ax) => {
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.56, 0.92)), mats.mintEdge);
        arm.position.set(ax, 0.42, 0);
        sg.add(arm);
        [-0.36, 0.36].forEach((lz) => {
          const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.03, 0.12, 8)), mats.loungeWalnutMat);
          leg.position.set(ax * 0.85, 0.06, lz);
          sg.add(leg);
        });
      });
      const pillowA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.32, 0.16)), mats.loungePillowTerracottaMat);
      pillowA.position.set(-0.5, 0.66, -0.1);
      pillowA.rotation.set(-0.2, 0.15, 0.22);
      const pillowB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.3, 0.15)), mats.loungePillowCreamMat);
      pillowB.position.set(0.52, 0.65, -0.1);
      pillowB.rotation.set(-0.2, -0.15, -0.2);
      sg.add(base, seatCushion, back, pillowA, pillowB);
      root.add(sg);
    });

    // Central Oak Coffee Table with Brass Keys, Brochures & Mugs (0, 1.15)
    const coffeeTbl = new THREE.Group();
    coffeeTbl.position.set(0, 0, 1.15);
    const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.08, 0.82)), mats.loungeOakMat);
    tTop.position.y = 0.42;
    tTop.castShadow = true;
    tTop.receiveShadow = true;
    [-0.54, 0.54].forEach((lx) => {
      [-0.3, 0.3].forEach((lz) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.028, 0.4, 8)), mats.loungeWalnutMat);
        leg.position.set(lx, 0.2, lz);
        coffeeTbl.add(leg);
      });
    });
    const brochure = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.025, 0.24)), mats.podiumWhite);
    brochure.position.set(-0.25, 0.47, 0.05);
    brochure.rotation.y = 0.24;
    const keyRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.014, 8, 16)), mats.brassGold);
    keyRing.rotation.x = Math.PI / 2;
    keyRing.position.set(0.18, 0.47, 0.14);
    const mugA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.055, 0.13, 12)), mats.coralToy);
    mugA.position.set(0.34, 0.52, -0.12);
    coffeeTbl.add(tTop, brochure, keyRing, mugA);
    root.add(coffeeTbl);

    // Warm Standing Floor Lamp (-4.2, -2.8) + Local Warm Pool Light
    const lamp = new THREE.Group();
    lamp.position.set(-4.2, 0, -2.8);
    const lBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.1, 16)), mats.brassGold);
    lBase.position.y = 0.05;
    const lPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.05, 12)), mats.brassGold);
    lPole.position.y = 1.06;
    lPole.castShadow = true;
    const lShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.46, 0.48, 18)), warmGlowMat);
    lShade.position.y = 2.12;
    lanternBulbs.push(lShade);
    const lampLight = new THREE.PointLight(0xfde68a, 1.35, 8.5, 2);
    lampLight.position.set(0, 2.0, 0);
    lamp.add(lBase, lPole, lShade, lampLight);
    root.add(lamp);

    addPottedPlant(-5.6, 2.4, 1.0, mats.loungePotMat, false);
    addPottedPlant(5.6, -5.2, 0.92, mats.creamPorcelain, true);

    // Sunlit Dust Motes InstancedMesh
    const moteGeo = trackGeo(new THREE.SphereGeometry(0.026, 6, 6));
    const moteMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 })
    );
    dustMotesMesh = new THREE.InstancedMesh(moteGeo, moteMat, 22);
    dustMotesMesh.frustumCulled = false;
    dustMoteSeeds = Array.from({ length: 22 }, (_, i) => ({
      x: -4.6 + ((i * 1.37) % 9.2),
      y: 0.9 + ((i * 0.47) % 2.1),
      z: -5.2 + ((i * 1.91) % 7.5),
      phase: i * 0.7,
      speed: 0.4 + (i % 4) * 0.15,
    }));
    root.add(dustMotesMesh);
  }

  // =========================================================================
  // 2. STARLIGHT OBSERVATORY
  // =========================================================================
  if (themeId === 'starlight-observatory') {
    const starMatRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.35, 2.58, 40)),
      mats.brassGold
    );
    starMatRing.rotation.x = -Math.PI / 2;
    starMatRing.position.set(0, 0.015, 0.3);
    root.add(starMatRing);

    // Carved Stone Balustrade Parapet along North & West Rim
    const buildParapetSegment = (x: number, z: number, len: number, horizontal: boolean) => {
      const pg = new THREE.Group();
      pg.position.set(x, 0, z);
      if (!horizontal) pg.rotation.y = Math.PI / 2;
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.22, 0.34)), stoneMat);
      plinth.position.y = 0.11;
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.14, 0.36)), mats.podiumWhite);
      rail.position.y = 0.92;
      pg.add(plinth, rail);
      const count = Math.max(3, Math.floor(len / 1.1));
      for (let i = 0; i <= count; i++) {
        const bx = -len / 2 + (i * len) / count;
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 0.64, 10)), stoneMat);
        post.position.set(bx, 0.54, 0);
        pg.add(post);
      }
      root.add(pg);
    };
    buildParapetSegment(0, -7.24, 14.8, true);
    buildParapetSegment(-7.24, 0, 14.8, false);

    // Warm Brass Parapet Lantern Pillars
    [
      [-6.8, -6.8],
      [0, -7.15],
      [6.8, -6.8],
      [-7.15, 1.5],
    ].forEach(([lx, lz]) => {
      const p = new THREE.Group();
      p.position.set(lx, 0, lz);
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 1.25, 0.42)), stoneMat);
      col.position.y = 0.625;
      const baseB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.12, 10)), mats.brassGold);
      baseB.position.y = 1.3;
      const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 1)), warmGlowMat);
      bulb.position.y = 1.52;
      lanternBulbs.push(bulb);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.14, 6)), mats.brassGold);
      cap.position.y = 1.72;
      p.add(col, baseB, bulb, cap);
      root.add(p);
    });

    // Ribbed Observatory Dome with Open Slit (-3.2, -2.9)
    const dome = new THREE.Group();
    dome.position.set(-3.2, 0, -2.9);
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.56, 1.66, 1.32, 28)), mats.podiumWhite);
    drum.position.y = 0.66;
    drum.castShadow = true;
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.58, 0.08, 10, 28)), mats.brassGold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.32;
    const hemi = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.55, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      mats.loungeBookNavyMat
    );
    hemi.position.y = 1.32;
    hemi.castShadow = true;
    const slitGlow = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.32, 1.25, 0.85)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.72 }))
    );
    slitGlow.position.set(0.42, 2.02, 0.88);
    slitGlow.rotation.set(-0.45, 0.42, 0);
    for (let r = 0; r < 6; r++) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.56, 0.025, 6, 20, Math.PI)), mats.brassGold);
      rib.position.y = 1.32;
      rib.rotation.y = (r * Math.PI) / 6;
      dome.add(rib);
    }
    const fin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 12, 10)), warmGlowMat);
    fin.position.y = 2.94;
    dome.add(drum, collar, hemi, slitGlow, fin);
    root.add(dome);

    // Articulated Brass Telescope (2.4, -2.2)
    const scope = new THREE.Group();
    scope.position.set(2.4, 0, -2.2);
    const tripodHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 14)), mats.brassGold);
    tripodHub.position.y = 1.18;
    [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((a) => {
      const p = new THREE.Group();
      p.position.set(0, 1.16, 0);
      p.rotation.y = a;
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.055, 1.26, 10)), mats.woodDark);
      leg.position.set(0, -0.59, 0.22);
      leg.rotation.x = -0.32;
      p.add(leg);
      scope.add(p);
    });
    telescopeSwivel = new THREE.Group();
    telescopeSwivel.position.set(0, 1.38, 0);
    telescopeSwivel.rotation.y = -0.45;
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 1.28, 18)), mats.brassGold);
    barrel.rotation.x = Math.PI / 2 + 0.42;
    barrel.castShadow = true;
    const lensRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.022, 8, 18)), mats.podiumWhite);
    lensRing.position.set(0, 0.24, -0.58);
    lensRing.rotation.x = 0.42;
    const finder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.44, 10)), mats.loungeBookNavyMat);
    finder.position.set(0.13, 0.14, 0.06);
    finder.rotation.x = Math.PI / 2 + 0.42;
    telescopeSwivel.add(barrel, lensRing, finder);
    scope.add(tripodHub, telescopeSwivel);
    root.add(scope);

    // Glowing Celestial Globe & Orbiting Orrery Planets (0, -1.6)
    const gWrap = new THREE.Group();
    gWrap.position.set(0, 0, -1.6);
    const gBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.46, 0.58, 0.55, 20)), mats.podiumWhite);
    gBase.position.y = 0.275;
    gBase.castShadow = true;
    const gRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.58, 0.042, 10, 26)), mats.brassGold);
    gRing.position.y = 1.06;
    globeGroup = new THREE.Group();
    globeGroup.position.y = 1.06;
    const sphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 20, 16)), cyanGlowMat);
    const orbitBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.54, 0.024, 8, 28)), warmGlowMat);
    orbitBand.rotation.x = 1.15;
    globeGroup.add(sphere, orbitBand);
    orreryArmGroup = new THREE.Group();
    orreryArmGroup.position.y = 1.06;
    const planet1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), warmGlowMat);
    planet1.position.set(0.72, 0.06, 0);
    const planet2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), coralGlowMat);
    planet2.position.set(-0.66, -0.05, 0.25);
    orreryArmGroup.add(planet1, planet2);
    const orreryLight = new THREE.PointLight(0x67e8f9, 1.1, 6.5, 2);
    orreryLight.position.set(0, 1.1, 0);
    gWrap.add(gBase, gRing, globeGroup, orreryArmGroup, orreryLight);
    root.add(gWrap);

    // Star Chart Lectern & Stacked Astronomy Books (-1.4, -4.6)
    const lectern = new THREE.Group();
    lectern.position.set(-1.4, 0, -4.6);
    const lecStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.26, 0.92, 12)), mats.loungeWalnutMat);
    lecStand.position.y = 0.46;
    const lecBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.62, 0.06)), mats.loungeOakMat);
    lecBoard.position.set(0, 0.98, 0.04);
    lecBoard.rotation.x = -0.52;
    const starChartTex = trackTex(createStarChartTexture(maxAniso));
    const starChartPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.68, 0.52)),
      trackMat(new THREE.MeshBasicMaterial({ map: starChartTex }))
    );
    starChartPlane.position.set(0, 1.01, 0.065);
    starChartPlane.rotation.x = -0.52;
    const book1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.09, 0.24)), mats.loungeBookNavyMat);
    book1.position.set(0.36, 0.045, 0.16);
    const book2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.22)), mats.loungeBookAmberMat);
    book2.position.set(0.35, 0.13, 0.15);
    book2.rotation.y = 0.2;
    lectern.add(lecStand, lecBoard, starChartPlane, book1, book2);
    root.add(lectern);

    // Soft Nebula Glow Clouds & Instanced Distant Starfield + Hero Twinkling Octahedrons
    const nebulaMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.16 })
    );
    [
      [-4.2, 5.4, -8.5, 2.2],
      [2.8, 5.9, -9.0, 2.6],
    ].forEach(([nx, ny, nz, nr]) => {
      const neb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(nr, 14, 12)), nebulaMat);
      neb.scale.set(1.8, 0.65, 0.8);
      neb.position.set(nx, ny, nz);
      root.add(neb);
    });

    const starFieldGeo = trackGeo(new THREE.OctahedronGeometry(0.065, 0));
    const starFieldMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe0e7ff }));
    starFieldInstanced = new THREE.InstancedMesh(starFieldGeo, starFieldMat, 36);
    starFieldInstanced.frustumCulled = false;
    starFieldSeeds = Array.from({ length: 36 }, (_, i) => ({
      x: -10 + ((i * 2.9) % 20),
      y: 3.6 + ((i * 0.73) % 4.5),
      z: -9.5 + ((i * 1.7) % 10),
      baseScale: 0.65 + (i % 4) * 0.3,
      phase: i * 0.85,
    }));
    root.add(starFieldInstanced);

    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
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
    const tileTex = trackTex(createCafeTileTexture(maxAniso, 3, 2));
    const tileMat = trackMat(new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55 }));
    const counterTileZone = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.8, 3.6)), tileMat);
    counterTileZone.rotation.x = -Math.PI / 2;
    counterTileZone.position.set(0, 0.015, -3.2);
    counterTileZone.receiveShadow = true;
    root.add(counterTileZone);

    // Warm Brick & Cream Plaster L-Walls + Chalkboard Menu + Arched Windows
    const brickTex = trackTex(createBrickWallTexture(maxAniso, 'cafe', 4, 2));
    const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }));
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.8, 0.28)), brickMat);
    backWall.position.set(0, 1.9, -7.28);
    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.8, 15.2)), mats.creamPorcelain);
    leftWall.position.set(-7.28, 1.9, 0);
    const chalkboardTex = trackTex(createCafeChalkboardTexture(maxAniso));
    const chalkBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 1.55, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ map: chalkboardTex, roughness: 0.72 }))
    );
    chalkBoard.position.set(0, 2.35, -7.08);
    root.add(backWall, leftWall, chalkBoard);

    // Arched Sunlit Café Windows
    [-4.3, 4.3].forEach((wx) => {
      const win = new THREE.Group();
      win.position.set(wx, 2.15, -7.1);
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.9, 0.12)), mats.woodDark);
      const arch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 18, 1, false, 0, Math.PI)),
        mats.woodDark
      );
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 0.95;
      const sunPane = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.85, 1.7)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 }))
      );
      sunPane.position.z = 0.07;
      win.add(frame, sunPane);
      root.add(win);
    });

    // Hanging Potted Café Plants & String Bulbs
    [-3.6, 3.6].forEach((px, idx) => {
      const hang = new THREE.Group();
      hang.position.set(px, 3.45, -4.6);
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 6)), mats.woodDark);
      cord.position.y = -0.35;
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.16, 0.26, 12)), mats.loungePotMat);
      pot.position.y = -0.78;
      const leafBall = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.3, 1)), idx % 2 === 0 ? foliageMat : limeLeafMat);
      leafBall.position.y = -0.68;
      hang.add(cord, pot, leafBall);
      swayingPlants.push(hang);
      root.add(hang);
    });
    for (let i = -4; i <= 4; i++) {
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), warmGlowMat);
      const sag = Math.cos((i / 4) * (Math.PI / 2)) * 0.3;
      bulb.position.set(i * 1.15, 3.3 - sag, -4.2);
      lanternBulbs.push(bulb);
      root.add(bulb);
    }

    // Espresso & Pastry Counter (0, -3.0) with Espresso Machine, Stacked Mugs & Pastries
    const counter = new THREE.Group();
    counter.position.set(0, 0, -3.0);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 2.25, 1.4)), mats.creamPorcelain);
    body.position.y = 1.125;
    body.castShadow = true;
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 0.14, 1.56)), mats.woodDark);
    ledge.position.y = 1.05;
    // Brass & steel espresso machine
    const espBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.48, 0.44)), mats.glassesMetal);
    espBody.position.set(0.65, 1.36, 0.15);
    const espCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.08, 0.46)), mats.brassGold);
    espCap.position.set(0.65, 1.62, 0.15);
    const espPortafilter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 10)), mats.woodDark);
    espPortafilter.position.set(0.65, 1.32, 0.42);
    // Stacked ceramic mugs
    [-0.1, 0.08].forEach((mx, idx) => {
      const m1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.14, 12)), idx === 0 ? mats.coralToy : mats.mintPrimary);
      m1.position.set(mx, 1.19, 0.25);
      counter.add(m1);
    });
    // Glass pastry dome + golden croissants & berry tart
    const pastryDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.36, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassPaneMat
    );
    pastryDome.position.set(-0.95, 1.12, 0.35);
    const croiss = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.055, 8, 12, Math.PI)), mats.croissantCrustMat);
    croiss.position.set(-1.02, 1.19, 0.35);
    const tart = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.1, 0.06, 12)), mats.coralToy);
    tart.position.set(-0.82, 1.15, 0.38);
    // Striped coral & cream awning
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
    counter.add(body, ledge, espBody, espCap, espPortafilter, pastryDome, croiss, tart);
    root.add(counter);

    // Center Tea Table + Mugs + Saucers + Multi-puff Steam (0, 0.1)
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
      { x: -0.32, mat: mats.coralToy },
      { x: 0.32, mat: mats.creamPorcelain },
    ].forEach((m, mIdx) => {
      const saucer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.025, 14)), mats.podiumWhite);
      saucer.position.set(m.x, 0.79, 0);
      const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.085, 0.18, 14)), m.mat);
      mug.position.set(m.x, 0.89, 0);
      mug.castShadow = true;
      tbl.add(saucer, mug);
      for (let w = 0; w < 2; w++) {
        const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 8, 8)), mats.steamWispMat);
        wisp.position.set(m.x + (w - 0.5) * 0.04, 1.08 + w * 0.16, 0);
        wisp.userData.baseY = 1.06;
        wisp.userData.phase = mIdx * 0.45 + w * 0.5;
        steamWisps.push(wisp);
        tbl.add(wisp);
      }
    });
    root.add(tbl);

    // Side Bistro Tables (-3.2, 1.5) & (3.2, 1.5) with Mugs & Vase
    [-3.2, 3.2].forEach((bx, idx) => {
      const bt = new THREE.Group();
      bt.position.set(bx, 0, 1.5);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 22)), mats.loungeOakMat);
      disc.position.y = 0.74;
      disc.castShadow = true;
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.26, 0.72, 12)), mats.glassesMetal);
      ped.position.y = 0.36;
      const vase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 10)), mats.mintPrimary);
      vase.position.set(0, 0.87, 0);
      const flower = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), idx === 0 ? coralGlowMat : warmGlowMat);
      flower.position.set(0, 1.0, 0);
      bt.add(disc, ped, vase, flower);
      root.add(bt);
    });
  }

  // =========================================================================
  // 4. SUNSET DEPARTURE GATE
  // =========================================================================
  if (themeId === 'sunset-departure-gate') {
    const runwayFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.06, 3.4)), mats.loungeBookNavyMat);
    runwayFloor.position.set(0, 0.03, -3.5);
    root.add(runwayFloor);

    // Tall Panoramic Glass Terminal Wall along North overlooking Sunset Apron & Distant Cat-Airliner
    const sunsetTex = trackTex(createSunsetHorizonTexture(maxAniso));
    const sunsetBackdrop = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 8.2)),
      trackMat(new THREE.MeshBasicMaterial({ map: sunsetTex }))
    );
    sunsetBackdrop.position.set(0, 3.2, -13.5);
    root.add(sunsetBackdrop);

    // Outside Tarmac Apron & Distant Parked Aircraft Silhouette (z = -9.8)
    const tarmac = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 6.5)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }))
    );
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.position.set(0, -0.01, -10.2);
    root.add(tarmac);

    const plane = new THREE.Group();
    plane.position.set(-2.8, 0.75, -10.4);
    plane.rotation.y = 0.42;
    const fuselage = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.42, 2.8, 6, 14)), mats.creamPorcelain);
    fuselage.rotation.z = Math.PI / 2;
    const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.08, 3.4)), mats.podiumWhite);
    wing.position.set(0.1, -0.1, 0);
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 0.85, 0.1)), mats.coralToy);
    tail.position.set(-1.35, 0.55, 0);
    const tailBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), coralGlowMat);
    tailBeacon.position.set(-1.4, 1.0, 0);
    beaconLights.push(tailBeacon);
    plane.add(fuselage, wing, tail, tailBeacon);
    root.add(plane);

    // Runway Edge Blinking Beacons outside terminal glass
    [-6.0, -3.0, 0, 3.0, 6.0].forEach((rx) => {
      const rOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 10, 8)), warmGlowMat);
      rOrb.position.set(rx, 0.16, -8.5);
      beaconLights.push(rOrb);
      root.add(rOrb);
    });

    // Panoramic Terminal Glass Curtain Wall + Steel Mullions (z = -7.2)
    const terminalWall = new THREE.Group();
    terminalWall.position.set(0, 0, -7.2);
    const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.8, 3.6)), glassPaneMat);
    glassPane.position.y = 1.9;
    const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.0, 0.45, 0.3)), mats.glassesMetal);
    sill.position.y = 0.225;
    const header = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.0, 0.24, 0.34)), ironMat);
    header.position.y = 3.75;
    terminalWall.add(glassPane, sill, header);
    [-6.8, -3.4, 0, 3.4, 6.8].forEach((mx) => {
      const mullion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 3.7, 0.24)), ironMat);
      mullion.position.set(mx, 1.85, 0);
      terminalWall.add(mullion);
    });
    root.add(terminalWall);

    // Brick Structural Terminal Column on West (-6.4, -5.8)
    const brickTex = trackTex(createBrickWallTexture(maxAniso, 'loft', 2, 2));
    const col = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 3.8, 0.85)),
      trackMat(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }))
    );
    col.position.set(-6.4, 1.9, -5.8);
    root.add(col);

    // Split-Flap Departure Board + Gate Arch (0, -3.65)
    const gate = new THREE.Group();
    gate.position.set(0, 0, -3.65);
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.0, 1.68, 0.46)), mats.eyeDark);
    board.position.y = 1.78;
    board.castShadow = true;
    const depTex = trackTex(createDepartureBoardTexture(maxAniso));
    const screen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.65, 1.32)),
      trackMat(new THREE.MeshBasicMaterial({ map: depTex }))
    );
    screen.position.set(0, 1.78, 0.24);
    const statusDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 10, 8)), warmGlowMat);
    statusDot.position.set(1.65, 2.38, 0.24);
    beaconLights.push(statusDot);
    [-1.75, 1.75].forEach((px) => {
      const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 2.2, 12)), mats.glassesMetal);
      pillar.position.set(px, 1.1, 0);
      gate.add(pillar);
    });
    gate.add(board, screen, statusDot);
    root.add(gate);

    // Staffed Boarding Podium (-3.8, -2.5)
    const podium = new THREE.Group();
    podium.position.set(-3.8, 0, -2.5);
    const pBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.05, 0.72)), mats.loungeBookNavyMat);
    pBody.position.y = 0.525;
    pBody.castShadow = true;
    const pTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.08, 0.78)), mats.podiumWhite);
    pTop.position.y = 1.07;
    const scanner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.22)), cyanGlowMat);
    scanner.position.set(0.25, 1.15, 0.1);
    podium.add(pBody, pTop, scanner);
    root.add(podium);

    // Self Check-In Kiosk (3.6, -3.4)
    const kiosk = new THREE.Group();
    kiosk.position.set(3.6, 0, -3.4);
    const kBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.48, 0.65)), mats.podiumWhite);
    kBase.position.y = 0.74;
    kBase.castShadow = true;
    const kScr = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.44, 0.05)), cyanGlowMat);
    kScr.position.set(0, 1.25, 0.33);
    kScr.rotation.x = -0.25;
    kiosk.add(kBase, kScr);
    root.add(kiosk);

    // Airport Lounge Bench (-1.85, -0.9)
    const bench = new THREE.Group();
    bench.position.set(-1.85, 0, -0.9);
    const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.12, 0.68)), mats.woodWarm);
    bSeat.position.y = 0.46;
    bSeat.castShadow = true;
    const bBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.46, 0.12)), accentMat);
    bBack.position.set(0, 0.73, -0.28);
    [-0.85, 0, 0.85].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.56)), mats.glassesMetal);
      arm.position.set(ax, 0.58, 0);
      bench.add(arm);
    });
    [-0.7, 0.7].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.46, 0.56)), mats.glassesMetal);
      leg.position.set(lx, 0.23, 0);
      bench.add(leg);
    });
    bench.add(bSeat, bBack);
    root.add(bench);

    // Chrome Luggage Cart + Vintage Suitcases (2.1, -1.0)
    const bags = new THREE.Group();
    bags.position.set(2.1, 0, -1.0);
    const cartDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.08, 0.72)), mats.glassesMetal);
    cartDeck.position.y = 0.14;
    const cartRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.92, 0.68)), mats.brassGold);
    cartRail.position.set(0.55, 0.6, 0);
    const bag1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.78, 0.44)), mats.coralToy);
    bag1.position.set(-0.18, 0.56, 0);
    bag1.castShadow = true;
    const handle1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, 0.06)), mats.glassesMetal);
    handle1.position.set(-0.18, 1.04, 0);
    const bag2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.58, 0.38)), mats.mintPrimary);
    bag2.position.set(0.35, 0.46, 0.08);
    bag2.rotation.y = -0.24;
    bag2.castShadow = true;
    bags.add(cartDeck, cartRail, bag1, handle1, bag2);
    root.add(bags);

    // Runway Beacon Lamp (4.2, -2.5) + Terminal Palms
    const beacon = new THREE.Group();
    beacon.position.set(4.2, 0, -2.5);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 2.3, 12)), mats.glassesMetal);
    post.position.y = 1.15;
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 16, 12)), warmGlowMat);
    orb.position.y = 2.42;
    beaconLights.push(orb);
    beacon.add(post, orb);
    root.add(beacon);

    addPottedPlant(-5.6, 2.2, 1.05, mats.podiumWhite, false);
    addPottedPlant(5.6, -5.2, 0.95, mats.podiumWhite, false);
  }

  // =========================================================================
  // 5. MIDNIGHT JAZZ ROOFTOP
  // =========================================================================
  if (themeId === 'midnight-jazz-rooftop') {
    // Evening City Skyline Silhouette Backdrop behind North Balustrade
    const skylineTex = trackTex(createCitySkylineTexture(maxAniso));
    const skylinePanel = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 7.6)),
      trackMat(new THREE.MeshBasicMaterial({ map: skylineTex }))
    );
    skylinePanel.position.set(0, 3.0, -12.0);
    root.add(skylinePanel);

    // Wrought-Iron & Glass Rooftop Safety Railing along North & West Rim
    const addRailing = (rx: number, rz: number, len: number, horizontal: boolean) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      if (!horizontal) rg.rotation.y = Math.PI / 2;
      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.09, 0.12)), ironMat);
      topRail.position.y = 0.96;
      const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len - 0.2, 0.78, 0.04)), glassPaneMat);
      glass.position.y = 0.52;
      rg.add(topRail, glass);
      const posts = 6;
      for (let i = 0; i <= posts; i++) {
        const px = -len / 2 + (i * len) / posts;
        const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.98, 0.08)), ironMat);
        p.position.set(px, 0.49, 0);
        rg.add(p);
      }
      root.add(rg);
    };
    addRailing(0, -7.24, 14.8, true);
    addRailing(-7.24, 0, 14.8, false);

    // Raised Walnut & Brass Circular Jazz Stage (0, -2.2) + Acoustic Wood Screen + Bass + Keyboard
    const stage = new THREE.Group();
    stage.position.set(0, 0, -2.2);
    const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.65, 0.32, 28)), mats.loungeWalnutMat);
    deck.position.y = 0.16;
    deck.castShadow = true;
    deck.receiveShadow = true;
    const stageTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.56, 0.048, 8, 28)), accentMat);
    stageTrim.rotation.x = Math.PI / 2;
    stageTrim.position.y = 0.31;
    // Acoustic wood-slat curved stage backdrop
    for (let s = -4; s <= 4; s++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.85, 0.08)), mats.loungeOakMat);
      const ang = s * 0.16;
      slat.position.set(Math.sin(ang) * 1.42, 1.15, -Math.cos(ang) * 1.42);
      slat.rotation.y = -ang;
      stage.add(slat);
    }
    // Vintage microphone stand
    const micPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 10)), mats.brassGold);
    micPole.position.set(0, 0.98, 0.52);
    const micHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), mats.glassesMetal);
    micHead.position.set(0, 1.68, 0.52);
    // Upright Wooden Double Bass (right of stage)
    const bass = new THREE.Group();
    bass.position.set(0.86, 0.32, -0.18);
    bass.rotation.set(0.12, -0.35, -0.14);
    const bassBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.52, 6, 14)), mats.loungeBookTerracottaMat);
    bassBody.position.y = 0.58;
    const bassNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.07, 0.72, 0.06)), mats.woodDark);
    bassNeck.position.y = 1.25;
    const bassPin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 6)), mats.glassesMetal);
    bassPin.position.y = 0.12;
    bass.add(bassBody, bassNeck, bassPin);
    // Compact Stage Keyboard (left front)
    const kbStand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.62, 0.34)), ironMat);
    kbStand.position.set(-0.82, 0.62, 0.28);
    const kbKeys = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.08, 0.38)), mats.podiumWhite);
    kbKeys.position.set(-0.82, 0.94, 0.28);
    // Speaker cab
    const speaker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.82, 0.46)), mats.eyeDark);
    speaker.position.set(-0.68, 0.72, -0.68);
    speaker.castShadow = true;
    const cone = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.11, 0.21, 18)), mats.brassGold);
    cone.position.set(-0.68, 0.8, -0.44);
    const stageLight = new THREE.PointLight(0xc084fc, 1.4, 7.5, 2);
    stageLight.position.set(0, 2.2, 0.2);
    stage.add(deck, stageTrim, micPole, micHead, bass, kbStand, kbKeys, speaker, cone, stageLight);
    root.add(stage);

    // Overhead Swaying Festoon String Lanterns (-4.1, -3.2) to (4.1, -3.2)
    [-4.1, 4.1].forEach((px) => {
      const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.85, 10)), mats.glassesMetal);
      p.position.set(px, 1.42, -3.2);
      root.add(p);
    });
    for (let i = -3; i <= 3; i++) {
      const lg = new THREE.Group();
      const sag = Math.cos((i / 3) * (Math.PI / 2)) * 0.38;
      lg.position.set(i * 1.1, 2.82 - sag, -3.2);
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6)), ironMat);
      cord.position.y = -0.09;
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), i % 2 === 0 ? warmGlowMat : coralGlowMat);
      bulb.position.y = -0.22;
      lanternBulbs.push(bulb);
      lg.add(cord, bulb);
      swayingLanternGroups.push(lg);
      root.add(lg);
    }

    // Two Neon Bistro Tables with Glowing Table Candles & Jazz Glasses (-3.1, 1.1) & (3.1, 1.1)
    [-3.1, 3.1].forEach((tx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, 1.1);
      const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.1, 1.15)), mats.eyeDark);
      tTop.position.y = 0.78;
      const neonRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.06, 1.2)), accentMat);
      neonRim.position.y = 0.76;
      const tBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.28, 0.76, 12)), mats.glassesMetal);
      tBase.position.y = 0.38;
      const candleJar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.07, 0.14, 12)), glassPaneMat);
      candleJar.position.set(0, 0.9, 0);
      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.11, 8)), warmGlowMat);
      flame.position.set(0, 0.94, 0);
      candleFlames.push(flame);
      const glassDrink = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.04, 0.16, 10)), cyanGlowMat);
      glassDrink.position.set(0.28, 0.91, 0.18);
      tg.add(tTop, neonRim, tBase, candleJar, flame, glassDrink);
      root.add(tg);
    });
  }

  // =========================================================================
  // 6. EMERALD BOTANICAL DECK
  // =========================================================================
  if (themeId === 'emerald-botanical-deck') {
    // Cedar Conservatory Deck Zone + Timber Pergola + Arched Greenhouse Wall
    const cedarTex = trackTex(createHerringboneOakTexture(maxAniso, 3, 3));
    const cedarPath = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.0, 0.06, 8.6)),
      trackMat(new THREE.MeshStandardMaterial({ map: cedarTex, roughness: 0.78 }))
    );
    cedarPath.position.y = 0.03;
    cedarPath.receiveShadow = true;
    root.add(cedarPath);

    // Conservatory Glass-and-Timber Back Wall along North (z = -7.2)
    const ghWall = new THREE.Group();
    ghWall.position.set(0, 0, -7.2);
    const ghBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.0, 0.55, 0.28)), stoneMat);
    ghBase.position.y = 0.275;
    const ghGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14.6, 3.3)), glassPaneMat);
    ghGlass.position.y = 2.2;
    const ghTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.0, 0.18, 0.3)), mats.loungeOakMat);
    ghTop.position.y = 3.85;
    ghWall.add(ghBase, ghGlass, ghTop);
    [-6.6, -3.3, 0, 3.3, 6.6].forEach((px) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 3.85, 0.26)), mats.loungeWalnutMat);
      post.position.set(px, 1.925, 0);
      ghWall.add(post);
    });
    root.add(ghWall);

    // Overhead Timber Pergola Rafters draped with Climbing Vines (z = -4.2)
    const pergola = new THREE.Group();
    pergola.position.set(0, 0, -4.4);
    [-4.8, 4.8].forEach((px) => {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 3.4, 0.24)), mats.loungeWalnutMat);
      post.position.set(px, 1.7, 0);
      post.castShadow = true;
      pergola.add(post);
    });
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.2, 0.26)), mats.loungeOakMat);
    beam.position.y = 3.4;
    pergola.add(beam);
    for (let r = -3; r <= 3; r++) {
      const vine = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.34, 1)), r % 2 === 0 ? foliageMat : limeLeafMat);
      vine.position.set(r * 1.35, 3.22, 0.15);
      swayingPlants.push(vine);
      pergola.add(vine);
    }
    root.add(pergola);

    // Stone Koi Pond Basin + Multi-Ring Ripples + Lily Pads + 3 Swimming Koi Fish (0, -1.4)
    const basin = new THREE.Group();
    basin.position.set(0, 0, -1.4);
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.36, 1.48, 0.44, 28)), stoneMat);
    rim.position.y = 0.22;
    rim.castShadow = true;
    const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.18, 1.18, 0.36, 28)), waterMat);
    pool.position.y = 0.26;
    for (let w = 0; w < 2; w++) {
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.36, 0.44, 24)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.68 }))
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.455;
      ring.userData.phase = w * 0.5;
      waterRings.push(ring);
      basin.add(ring);
    }
    [
      { x: 0.48, z: 0.22, r: 0.24, hasLotus: true },
      { x: -0.52, z: -0.28, r: 0.2, hasLotus: false },
    ].forEach((lp) => {
      const pad = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(lp.r, 14)), deepLeafMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(lp.x, 0.45, lp.z);
      basin.add(pad);
      if (lp.hasLotus) {
        const lotus = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.08, 0)), coralGlowMat);
        lotus.position.set(lp.x, 0.5, lp.z);
        basin.add(lotus);
      }
    });
    // 3 Animated Multi-Part Koi Fish
    [
      { color: 0xf97316, phase: 0, radius: 0.62, speed: 0.85 },
      { color: 0xfacc15, phase: 2.1, radius: 0.48, speed: 1.05 },
      { color: 0xfb7185, phase: 4.2, radius: 0.78, speed: 0.72 },
    ].forEach((k) => {
      const koi = new THREE.Group();
      const kMat = trackMat(new THREE.MeshStandardMaterial({ color: k.color, roughness: 0.35 }));
      const kBody = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8)), kMat);
      kBody.rotation.z = Math.PI / 2;
      const kTail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.1, 4)), mats.creamPorcelain);
      kTail.rotation.z = -Math.PI / 2;
      kTail.position.x = -0.14;
      koi.add(kBody, kTail);
      koi.position.y = 0.34;
      basin.add(koi);
      koiFishGroups.push({ group: koi, phase: k.phase, radius: k.radius, speed: k.speed });
    });
    root.add(basin);

    // Carved Stone Garden Lanterns (-4.8, -5.4) & (4.8, -5.4)
    [-4.8, 4.8].forEach((lx) => {
      const gl = new THREE.Group();
      gl.position.set(lx, 0, -5.4);
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.82, 8)), stoneMat);
      post.position.y = 0.41;
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.32)), warmGlowMat);
      box.position.y = 0.96;
      lanternBulbs.push(box);
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 0.24, 6)), stoneMat);
      cap.position.y = 1.24;
      gl.add(post, box, cap);
      root.add(gl);
    });

    // Monstera & Flowering Conservatory Planters
    const pW = addPottedPlant(-3.9, -2.8, 1.15, mats.loungePotMat, true);
    const pE = addPottedPlant(3.9, -2.8, 1.15, mats.loungePotMat, true);
    swayingPlants.push(pW, pE);
    addPottedPlant(-5.6, 2.6, 0.95, mats.loungePotMat, true);
    addPottedPlant(5.4, 2.2, 0.92, mats.loungePotMat, false);

    // Cedar Tea Bench + Ceramic Teapot (-3.4, 1.2)
    const bench = new THREE.Group();
    bench.position.set(-3.4, 0, 1.2);
    bench.rotation.y = Math.PI / 2;
    const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.12, 0.62)), mats.woodWarm);
    bSeat.position.y = 0.46;
    const bLeg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.54)), mats.woodDark);
    bLeg1.position.set(-0.56, 0.23, 0);
    const bLeg2 = bLeg1.clone();
    bLeg2.position.x = 0.56;
    const teapot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), mats.mintPrimary);
    teapot.position.set(0.35, 0.6, 0);
    bench.add(bSeat, bLeg1, bLeg2, teapot);
    root.add(bench);
  }

  // =========================================================================
  // 7. LANTERN NIGHT MARKET
  // =========================================================================
  if (themeId === 'lantern-night-market') {
    // Market Archway + Ribbed Paper Lanterns + Tassels (0, -2.8)
    const arch = new THREE.Group();
    arch.position.set(0, 0, -2.8);
    [-1.75, 1.75].forEach((px) => {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.8, 14)), mats.coralToy);
      col.position.set(px, 1.4, 0);
      col.castShadow = true;
      const baseStone = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.32, 0.24, 12)), stoneMat);
      baseStone.position.set(px, 0.12, 0);
      arch.add(col, baseStone);
    });
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.24, 0.36)), mats.woodDark);
    beam.position.y = 2.8;
    beam.castShadow = true;
    const topEave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.14, 0.52)), mats.coralToy);
    topEave.position.y = 2.98;
    arch.add(beam, topEave);

    [-1.1, 0, 1.1].forEach((lx, idx) => {
      const lg = new THREE.Group();
      lg.position.set(lx, 2.75, 0);
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6)), mats.woodDark);
      cord.position.y = -0.11;
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.24, 14, 12)),
        idx === 1 ? warmGlowMat : crimsonGlowMat
      );
      bulb.scale.set(1, 1.25, 1);
      bulb.position.y = -0.4;
      const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 10)), mats.brassGold);
      cap.position.y = -0.16;
      const tassel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.05, 0.18, 8)), mats.brassGold);
      tassel.position.y = -0.74;
      lanternBulbs.push(bulb);
      lg.add(cord, cap, bulb, tassel);
      swayingLanternGroups.push(lg);
      arch.add(lg);
    });
    root.add(arch);

    // Two Richly Detailed Market Stalls (-3.2, -1.4) & (3.2, -1.4)
    const stallMeta = [
      {
        x: -3.2,
        awning: coralGlowMat,
        title: 'NOODLES',
        sub: 'HOT BOWLS • 3',
        hasSteamer: true,
      },
      {
        x: 3.2,
        awning: mats.mintPrimary,
        title: 'CRAFTS',
        sub: 'GOOD VALUE • 5',
        hasSteamer: false,
      },
    ];
    stallMeta.forEach((st, stIdx) => {
      const sg = new THREE.Group();
      sg.position.set(st.x, 0, -1.4);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.92, 1.2)), mats.woodWarm);
      base.position.y = 0.46;
      base.castShadow = true;
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.14, 1.38)), st.awning);
      canopy.position.y = 2.04;
      canopy.rotation.x = 0.14;
      [-0.84, 0.84].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 1.15, 0.1)), mats.woodDark);
        post.position.set(px, 1.48, -0.45);
        sg.add(post);
      });
      // Hanging corner lantern
      const cornerL = new THREE.Group();
      cornerL.position.set(stIdx === 0 ? 0.92 : -0.92, 1.98, 0.62);
      const lOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10)), warmGlowMat);
      lOrb.position.y = -0.22;
      lanternBulbs.push(lOrb);
      cornerL.add(lOrb);
      swayingLanternGroups.push(cornerL);
      sg.add(cornerL);

      // Painted Sign Board
      const signTex = trackTex(createMarketSignTexture(maxAniso, st.title, st.sub));
      const sign = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.35, 0.44, 0.06)),
        trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.48 }))
      );
      sign.position.set(0, 1.78, 0.56);

      // Bowls / Woven Baskets / Steamer Pot
      if (st.hasSteamer) {
        const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.22, 0.26, 14)), mats.glassesMetal);
        pot.position.set(0.32, 1.05, 0.12);
        sg.add(pot);
        for (let w = 0; w < 2; w++) {
          const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), mats.steamWispMat);
          wisp.position.set(0.32 + w * 0.05, 1.28, 0.12);
          wisp.userData.baseY = 1.25;
          wisp.userData.phase = w * 0.5;
          steamWisps.push(wisp);
          sg.add(wisp);
        }
      }
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.42, 0.48)), mats.loungeBookAmberMat);
      crate.position.set(-0.42, 1.13, 0.1);
      const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.09, 0.12, 12)), mats.creamPorcelain);
      bowl.position.set(0.05, 0.98, 0.22);
      sg.add(base, canopy, sign, crate, bowl);
      root.add(sg);
    });

    // Warm Market Perimeter Lantern String along North Edge (z = -6.4)
    for (let i = -3; i <= 3; i++) {
      const mPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8)), mats.woodDark);
      if (Math.abs(i) === 3) {
        mPost.position.set(i * 1.9, 1.1, -6.4);
        root.add(mPost);
      }
      const mLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), i % 2 === 0 ? crimsonGlowMat : warmGlowMat);
      mLantern.position.set(i * 1.65, 2.1, -6.4);
      lanternBulbs.push(mLantern);
      root.add(mLantern);
    }
  }

  // =========================================================================
  // 8. STARTUP LOFT
  // =========================================================================
  if (themeId === 'startup-loft') {
    const rugTex = trackTex(createHerringboneOakTexture(maxAniso, 3, 2));
    const loftRug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.0, 0.032, 5.5)),
      trackMat(new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.78 }))
    );
    loftRug.position.set(0, 0.016, 0);
    loftRug.receiveShadow = true;
    root.add(loftRug);

    // Exposed Red-Brick Loft Walls with Industrial Black-Steel Studio Windows
    const brickTex = trackTex(createBrickWallTexture(maxAniso, 'loft', 4, 2));
    const brickMat = trackMat(new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86 }));
    const backBrick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.9, 0.28)), brickMat);
    backBrick.position.set(0, 1.95, -7.28);
    const leftBrick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.9, 15.2)), brickMat);
    leftBrick.position.set(-7.28, 1.95, 0);
    root.add(backBrick, leftBrick);

    [-4.3, 4.3].forEach((wx) => {
      const loftWin = new THREE.Group();
      loftWin.position.set(wx, 2.2, -7.1);
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.1, 0.14)), ironMat);
      const daylight = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.35, 1.85)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xe0f2fe }))
      );
      daylight.position.z = 0.08;
      const barV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 1.9, 0.12)), ironMat);
      barV.position.z = 0.09;
      const barH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.08, 0.12)), ironMat);
      barH.position.z = 0.09;
      loftWin.add(frame, daylight, barV, barH);
      root.add(loftWin);
    });

    // Large Rolling Glass Whiteboard with Sprint Chart & Sticky Notes (0, -3.05)
    const wb = new THREE.Group();
    wb.position.set(0, 0, -3.05);
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.25, 2.05, 0.16)), mats.glassesMetal);
    frame.position.y = 1.25;
    frame.castShadow = true;
    const wbTex = trackTex(createWhiteboardSprintTexture(maxAniso));
    const glass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.98, 1.74)),
      trackMat(new THREE.MeshStandardMaterial({ map: wbTex, roughness: 0.28 }))
    );
    glass.position.set(0, 1.28, 0.09);
    [-1.35, 1.35].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.55, 10)), ironMat);
      leg.position.set(lx, 0.275, 0);
      wb.add(leg);
    });
    wb.add(frame, glass);
    root.add(wb);

    // Dual-Monitor Standing Oak Desk + Laptop + Mug + Hovering Prototype Gadget (-2.95, -1.0)
    const desk = new THREE.Group();
    desk.position.set(-2.95, 0, -1.0);
    const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.1, 0.96)), mats.loungeOakMat);
    top.position.y = 0.84;
    top.castShadow = true;
    [-0.74, 0.74].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.82, 0.68)), ironMat);
      leg.position.set(lx, 0.41, 0);
      desk.add(leg);
    });
    const uiTex = trackTex(createLaptopScreenTexture(maxAniso));
    const uiMat = trackMat(new THREE.MeshBasicMaterial({ map: uiTex }));
    [-0.36, 0.36].forEach((mx) => {
      const mon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.38, 0.05)), mats.eyeDark);
      mon.position.set(mx, 1.15, -0.2);
      const scr = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.52, 0.32)), uiMat);
      scr.position.set(mx, 1.15, -0.17);
      desk.add(mon, scr);
    });
    const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10)), mats.coralToy);
    mug.position.set(-0.62, 0.95, 0.22);
    const notebook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.03, 0.22)), mats.warmAmber);
    notebook.position.set(0.08, 0.9, 0.24);
    // Hovering miniature prototype gadget/bot on right side of desk
    botPropGroup = new THREE.Group();
    botPropGroup.position.set(0.62, 1.06, 0.2);
    const botBody = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.11, 0)), cyanGlowMat);
    const botRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.015, 6, 16)), mats.brassGold);
    botRing.rotation.x = Math.PI / 2.4;
    botPropGroup.add(botBody, botRing);
    desk.add(top, mug, notebook, botPropGroup);
    root.add(desk);

    // Modular Huddle Sofa (2.95, -0.7) + Lounge Pouf (2.4, 1.55)
    const sofa = new THREE.Group();
    sofa.position.set(2.95, 0, -0.7);
    sofa.rotation.y = -Math.PI / 2;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.42, 0.88)), accentMat);
    base.position.y = 0.24;
    base.castShadow = true;
    const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.8, 0.24)), mats.loungeBookNavyMat);
    back.position.set(0, 0.5, -0.32);
    sofa.add(base, back);
    root.add(sofa);

    const pouf = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.44, 0.34, 18)), mats.coralToy);
    pouf.position.set(2.4, 0.17, 1.55);
    pouf.castShadow = true;
    root.add(pouf);

    // Industrial Shelf with Books & Succulent (4.8, -5.8)
    const loftShelf = new THREE.Group();
    loftShelf.position.set(4.8, 0, -6.1);
    const lFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 2.0, 0.44)), ironMat);
    lFrame.position.y = 1.0;
    const lPlank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.54, 0.08, 0.48)), mats.loungeOakMat);
    lPlank.position.y = 1.35;
    loftShelf.add(lFrame, lPlank);
    root.add(loftShelf);
    addPottedPlant(-5.6, 2.2, 0.9, mats.podiumWhite, false);
  }

  // =========================================================================
  // 9. MIDNIGHT PRESS & EDITORIAL SALON (C1)
  // =========================================================================
  if (themeId === 'midnight-press-salon') {
    const emeraldShadeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x047857,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      })
    );
    const leatherMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c2d1e, roughness: 0.72, metalness: 0.05 })
    );

    // Rich Walnut-Paneled North & West Walls
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.9, 0.28)), mats.loungeWalnutMat);
    nWall.position.set(0, 1.95, -7.28);
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.9, 15.2)), mats.loungeWalnutMat);
    wWall.position.set(-7.28, 1.95, 0);
    root.add(nWall, wWall);

    // Warm Amber Transom Windows on North Wall
    [-4.1, 4.1].forEach((wx) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 2.35, -7.1);
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 1.55, 0.14)), mats.brassGold);
      const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.25, 1.3)), warmGlowMat);
      pane.position.z = 0.08;
      wg.add(frame, pane);
      root.add(wg);
    });

    // Framed Broadsheet Proof Poster on North & West Walls
    const proofTex = trackTex(createBroadsheetProofTexture(maxAniso));
    const proofMat = trackMat(new THREE.MeshStandardMaterial({ map: proofTex, roughness: 0.42 }));
    const nProof = new THREE.Group();
    nProof.position.set(0, 2.25, -7.08);
    const nF = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 1.7, 0.08)), mats.brassGold);
    const nP = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.48, 1.5)), proofMat);
    nP.position.z = 0.045;
    nProof.add(nF, nP);
    root.add(nProof);

    // Centerpiece Platen Printing Press & Editorial Table (0, -1.85)
    const press = new THREE.Group();
    press.position.set(0, 0, -1.85);
    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.86, 1.24)), mats.loungeWalnutMat);
    bed.position.y = 0.43;
    bed.castShadow = true;
    const platenArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.65, 0.22)), ironMat);
    platenArch.position.set(-0.25, 1.18, -0.15);
    const roller = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.1, 14)), mats.brassGold);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(-0.25, 0.98, 0.16);
    pressWheelGroup = new THREE.Group();
    pressWheelGroup.position.set(-0.98, 0.92, 0.45);
    const wheelRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.04, 8, 20)), mats.brassGold);
    const spokeA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.05, 0.04)), mats.brassGold);
    const spokeB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.6, 0.04)), mats.brassGold);
    pressWheelGroup.add(wheelRim, spokeA, spokeB);
    // Stacked Fresh Proof Sheets on Right of Press Bed
    const sheetStack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.14, 0.62)), proofMat);
    sheetStack.position.set(0.75, 0.93, 0.15);
    // Green Banker Lamp on Press Table
    const bStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.05, 0.42, 10)), mats.brassGold);
    bStem.position.set(1.05, 1.07, -0.35);
    const bShade = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 0.14, 12)), emeraldShadeMat);
    bShade.position.set(1.05, 1.28, -0.35);
    const pressLight = new THREE.PointLight(0xfbbf24, 1.35, 7, 2);
    pressLight.position.set(0.6, 1.6, 0.1);
    press.add(bed, platenArch, roller, pressWheelGroup, sheetStack, bStem, bShade, pressLight);
    root.add(press);

    // Compositor Type-Drawer Cabinet (-3.8, -4.8)
    const cabinet = new THREE.Group();
    cabinet.position.set(-3.8, 0, -4.8);
    const cabBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 1.35, 0.85)), mats.woodDark);
    cabBody.position.y = 0.675;
    cabBody.castShadow = true;
    const typeTex = trackTex(createPressTypeCaseTexture(maxAniso));
    const typeTray = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.55, 0.08, 0.72)),
      trackMat(new THREE.MeshStandardMaterial({ map: typeTex, roughness: 0.65 }))
    );
    typeTray.position.set(0, 1.4, 0.06);
    typeTray.rotation.x = 0.28;
    cabinet.add(cabBody, typeTray);
    root.add(cabinet);

    // Editorial Proof Desk (3.55, -1.4) + Espresso Mug + Steam
    const desk = new THREE.Group();
    desk.position.set(3.55, 0, -1.4);
    const dTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.1, 1.15)), mats.loungeOakMat);
    dTop.position.y = 0.82;
    dTop.castShadow = true;
    [-0.58, 0.58].forEach((lx) => {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.82, 0.92)), ironMat);
      leg.position.set(lx, 0.41, 0);
      desk.add(leg);
    });
    const dLampShade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.18)), emeraldShadeMat);
    dLampShade.position.set(-0.35, 1.18, -0.25);
    const dMug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 10)), mats.creamPorcelain);
    dMug.position.set(0.35, 0.93, 0.22);
    const wisp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), mats.steamWispMat);
    wisp.position.set(0.35, 1.08, 0.22);
    wisp.userData.baseY = 1.06;
    wisp.userData.phase = 0.2;
    steamWisps.push(wisp);
    desk.add(dTop, dLampShade, dMug, wisp);
    root.add(desk);

    // Leather Reading Armchair (-3.55, 0.85) & Brass Salon Lamp (-4.6, -0.3)
    const chair = new THREE.Group();
    chair.position.set(-3.55, 0, 0.85);
    chair.rotation.y = 0.55;
    const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.46, 0.98)), leatherMat);
    cBase.position.y = 0.23;
    const cBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.72, 0.24)), leatherMat);
    cBack.position.set(0, 0.58, -0.36);
    chair.add(cBase, cBack);
    root.add(chair);

    const lamp = new THREE.Group();
    lamp.position.set(-4.6, 0, -0.3);
    const lPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 2.0, 10)), mats.brassGold);
    lPole.position.y = 1.0;
    const lOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), warmGlowMat);
    lOrb.position.y = 2.08;
    beaconLights.push(lOrb);
    lamp.add(lPole, lOrb);
    root.add(lamp);

    // Dust Motes floating above Pressroom
    dustMoteSeeds = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 1.7) % 8) - 4,
      y: 1.1 + (i % 4) * 0.45,
      z: ((i * 1.3) % 7) - 4,
      phase: i * 0.7,
      speed: 0.45 + (i % 3) * 0.18,
    }));
    const moteGeo = trackGeo(new THREE.SphereGeometry(0.032, 6, 6));
    dustMotesMesh = new THREE.InstancedMesh(moteGeo, warmGlowMat, dustMoteSeeds.length);
    root.add(dustMotesMesh);
  }

  // =========================================================================
  // 10. VELVET DEBATE AMPHITHEATER (C2)
  // =========================================================================
  if (themeId === 'velvet-debate-amphitheater') {
    const velvetMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.78, metalness: 0.04 })
    );
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 4.0, 0.28)), mats.loungeWalnutMat);
    nWall.position.set(0, 2.0, -7.28);
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 4.0, 15.2)), mats.loungeWalnutMat);
    wWall.position.set(-7.28, 2.0, 0);
    root.add(nWall, wWall);

    // Motion Plaque on North Wall
    const motionTex = trackTex(createDebateMotionPlacardTexture(maxAniso));
    const motionFrame = new THREE.Group();
    motionFrame.position.set(0, 2.55, -7.08);
    const mOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 1.75, 0.1)), mats.brassGold);
    const mFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.25, 1.54)),
      trackMat(new THREE.MeshStandardMaterial({ map: motionTex, roughness: 0.35 }))
    );
    mFace.position.z = 0.055;
    motionFrame.add(mOuter, mFace);
    root.add(motionFrame);

    // Velvet Tiered Amphitheater Gallery along North (z = -4.2 .. -6.3)
    const tierA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.45, 1.95)), mats.woodDark);
    tierA.position.set(0, 0.225, -5.25);
    const tierVelvetA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, 0.14, 0.72)), velvetMat);
    tierVelvetA.position.set(0, 0.5, -4.75);
    const tierB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.92, 1.05)), mats.woodDark);
    tierB.position.set(0, 0.46, -5.75);
    const tierVelvetB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.4, 0.14, 0.7)), velvetMat);
    tierVelvetB.position.set(0, 0.98, -5.65);
    root.add(tierA, tierVelvetA, tierB, tierVelvetB);

    // Brass Wall Sconces along Gallery
    [-3.6, 3.6].forEach((sx) => {
      const sOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), warmGlowMat);
      sOrb.position.set(sx, 2.35, -6.95);
      lanternBulbs.push(sOrb);
      root.add(sOrb);
    });

    // Central Brass & Walnut Debate Lectern + Sand Hourglass (0, -2.1)
    const lectern = new THREE.Group();
    lectern.position.set(0, 0, -2.1);
    const lPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.14, 0.88)), mats.woodDark);
    lPlinth.position.y = 0.07;
    const lCol = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 1.02, 0.56)), mats.loungeWalnutMat);
    lCol.position.y = 0.62;
    lCol.castShadow = true;
    const lRunner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.88, 0.04)), velvetMat);
    lRunner.position.set(0, 0.64, 0.29);
    const lDesk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.05, 0.08, 0.68)), mats.brassGold);
    lDesk.position.set(0, 1.15, 0.04);
    lDesk.rotation.x = 0.2;
    // Brass & Sand Hourglass
    hourglassGroup = new THREE.Group();
    hourglassGroup.position.set(0.34, 1.38, 0.04);
    const hgTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.16, 12)), glassPaneMat);
    hgTop.rotation.x = Math.PI;
    hgTop.position.y = 0.08;
    const hgBot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.1, 0.16, 12)), warmGlowMat);
    hgBot.position.y = -0.08;
    const hgCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12)), mats.brassGold);
    hgCap.position.y = 0.17;
    const hgBase = hgCap.clone();
    hgBase.position.y = -0.17;
    hourglassGroup.add(hgTop, hgBot, hgCap, hgBase);
    const stageSpot = new THREE.PointLight(0xfde68a, 1.5, 8, 2);
    stageSpot.position.set(0, 2.5, 0.4);
    lectern.add(lPlinth, lCol, lRunner, lDesk, hourglassGroup, stageSpot);
    root.add(lectern);

    // Two Opposing Velvet Debate Podiums (-3.45, -1.1) & (3.45, -1.1)
    [-3.45, 3.45].forEach((px, idx) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, -1.1);
      const pCyl = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 1.05, 20)),
        idx === 0 ? velvetMat : mats.loungeBookNavyMat
      );
      pCyl.position.y = 0.525;
      pCyl.castShadow = true;
      const pRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.47, 0.035, 8, 20)), mats.brassGold);
      pRim.rotation.x = Math.PI / 2;
      pRim.position.y = 1.05;
      const noteCard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.02, 0.2)), mats.podiumWhite);
      noteCard.position.set(0, 1.07, 0.08);
      pg.add(pCyl, pRim, noteCard);
      root.add(pg);
    });
  }

  // =========================================================================
  // 11. SUNKEN ARCHIVE & RARE FOLIO VAULT (C2)
  // =========================================================================
  if (themeId === 'sunken-archive-vault') {
    const emeraldLampMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.72,
        roughness: 0.25,
      })
    );
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 4.1, 0.28)), mats.woodDark);
    nWall.position.set(0, 2.05, -7.28);
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 4.1, 15.2)), mats.woodDark);
    wWall.position.set(-7.28, 2.05, 0);
    root.add(nWall, wWall);

    // Emerald Lancet Stained Glass Arch at North Center (0, -7.08)
    const archGlass = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.95, 1.4, 4, 14)), emeraldLampMat);
    archGlass.position.set(0, 2.2, -7.1);
    root.add(archGlass);

    // Towering Mahogany Folio Bookcases (-4.4, -5.85) & (4.4, -5.85) + Rolling Ladder
    const bookMats = [mats.loungeBookNavyMat, mats.loungeBookAmberMat, mats.loungeBookTerracottaMat];
    [-4.4, 4.4].forEach((bx, bi) => {
      const shelf = new THREE.Group();
      shelf.position.set(bx, 0, -5.85);
      const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 2.75, 0.95)), mats.loungeWalnutMat);
      frame.position.y = 1.375;
      frame.castShadow = true;
      shelf.add(frame);
      for (let row = 0; row < 3; row++) {
        for (let b = 0; b < 7; b++) {
          const bk = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.24, 0.42 + ((b + row) % 2) * 0.08, 0.34)),
            bookMats[(b + row + bi) % bookMats.length]
          );
          bk.position.set(-0.95 + b * 0.31, 0.68 + row * 0.74, 0.36);
          shelf.add(bk);
        }
      }
      root.add(shelf);
    });

    // Brass Rolling Library Ladder leaning on West Bookcase
    const ladder = new THREE.Group();
    ladder.position.set(-3.7, 0, -5.22);
    ladder.rotation.x = -0.18;
    [-0.22, 0.22].forEach((rx) => {
      const rail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.55, 8)), mats.brassGold);
      rail.position.set(rx, 1.25, 0);
      ladder.add(rail);
    });
    for (let r = 0; r < 6; r++) {
      const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 8)), mats.loungeOakMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0.35 + r * 0.38, 0);
      ladder.add(rung);
    }
    root.add(ladder);

    // Central Illuminated Folio Pedestal & Open Manuscript (0, -1.9)
    const ped = new THREE.Group();
    ped.position.set(0, 0, -1.9);
    const pBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.88, 0.98, 20)), mats.loungeWalnutMat);
    pBase.position.y = 0.49;
    pBase.castShadow = true;
    const pTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.76, 0.04, 8, 20)), mats.brassGold);
    pTrim.rotation.x = Math.PI / 2;
    pTrim.position.y = 0.98;
    const msTex = trackTex(createIlluminatedManuscriptTexture(maxAniso));
    const msBook = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.06, 0.08, 0.72)),
      trackMat(new THREE.MeshStandardMaterial({ map: msTex, roughness: 0.45 }))
    );
    msBook.position.set(0, 1.06, 0.04);
    msBook.rotation.x = 0.24;
    magnifierGroup = new THREE.Group();
    magnifierGroup.position.set(0.28, 1.28, 0.14);
    const magRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 18)), mats.brassGold);
    magRing.rotation.x = Math.PI / 2.6;
    const magGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.145, 16)), glassPaneMat);
    magGlass.rotation.x = Math.PI / 2.6;
    magnifierGroup.add(magRing, magGlass);
    const vaultLight = new THREE.PointLight(0x34d399, 1.2, 7.5, 2);
    vaultLight.position.set(0, 2.2, 0.2);
    ped.add(pBase, pTrim, msBook, magnifierGroup, vaultLight);
    root.add(ped);

    // Scholar Reading Tables with Emerald Banker Lamps (-3.65, -1.1) & (3.65, -1.1)
    [-3.65, 3.65].forEach((tx) => {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, -1.1);
      const tTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.1, 1.05)), mats.loungeWalnutMat);
      tTop.position.y = 0.8;
      tTop.castShadow = true;
      [-0.58, 0.58].forEach((lx) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.8, 0.82)), mats.woodDark);
        leg.position.set(lx, 0.4, 0);
        tg.add(leg);
      });
      const lampHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.18)), emeraldLampMat);
      lampHood.position.set(0, 1.15, -0.2);
      const lexicon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.12, 0.28)), mats.loungeBookAmberMat);
      lexicon.position.set(0.25, 0.91, 0.18);
      tg.add(tTop, lampHood, lexicon);
      root.add(tg);
    });
  }

  // =========================================================================
  // 12. GLASS BOARDROOM & DEAL TERRACE (C1)
  // =========================================================================
  if (themeId === 'glass-boardroom-terrace') {
    const dayTex = trackTex(createDaySkylineTexture(maxAniso));
    const skyBackdrop = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(24, 7.8)),
      trackMat(new THREE.MeshBasicMaterial({ map: dayTex }))
    );
    skyBackdrop.position.set(0, 3.0, -12.2);
    root.add(skyBackdrop);

    // Architectural Glass Terrace Balustrade along North & West
    const addGlassRail = (rx: number, rz: number, len: number, horizontal: boolean) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      if (!horizontal) rg.rotation.y = Math.PI / 2;
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.12)), mats.glassesMetal);
      rail.position.y = 0.98;
      const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len - 0.2, 0.82, 0.04)), glassPaneMat);
      pane.position.y = 0.52;
      rg.add(rail, pane);
      root.add(rg);
    };
    addGlassRail(0, -7.24, 14.8, true);
    addGlassRail(-7.24, 0, 14.8, false);

    // Glass Strategy Matrix Wall (0, -4.2)
    const board = new THREE.Group();
    board.position.set(0, 0, -4.2);
    const bFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 2.1, 0.16)), mats.glassesMetal);
    bFrame.position.y = 1.3;
    bFrame.castShadow = true;
    const stratTex = trackTex(createStrategyMatrixTexture(maxAniso));
    const bFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.55, 1.82)),
      trackMat(new THREE.MeshStandardMaterial({ map: stratTex, roughness: 0.25 }))
    );
    bFace.position.set(0, 1.32, 0.09);
    board.add(bFrame, bFace);
    root.add(board);

    // Sculpted Walnut Conference Table (0, -1.5) + Architectural Tower Model + Espresso Cups
    const table = new THREE.Group();
    table.position.set(0, 0, -1.5);
    const tSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.25, 0.1, 1.35)), mats.loungeWalnutMat);
    tSlab.position.y = 0.82;
    tSlab.castShadow = true;
    [-1.1, 1.1].forEach((lx) => {
      const ped = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 0.82, 14)), mats.glassesMetal);
      ped.position.set(lx, 0.41, 0);
      table.add(ped);
    });
    const miniTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.48, 0.28)), cyanGlowMat);
    miniTower.position.set(0, 1.1, -0.1);
    const tabletA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.02, 0.22)), mats.eyeDark);
    tabletA.position.set(-0.95, 0.88, 0.24);
    const tabletB = tabletA.clone();
    tabletB.position.x = 0.95;
    table.add(tSlab, miniTower, tabletA, tabletB);
    root.add(table);

    // Sculptural Executive Lounge Chairs (-3.5, -0.3) & (3.5, -0.3)
    [-3.5, 3.5].forEach((cx, idx) => {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, -0.3);
      ch.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
      const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.42, 0.92)), accentMat);
      seat.position.y = 0.26;
      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.56, 0.18)), mats.podiumWhite);
      back.position.set(0, 0.62, -0.36);
      ch.add(seat, back);
      root.add(ch);
    });

    const pNW = addPottedPlant(-5.1, -4.5, 1.1, mats.podiumWhite, false);
    const pNE = addPottedPlant(5.1, -4.5, 1.1, mats.podiumWhite, false);
    swayingPlants.push(pNW, pNE);
    addPottedPlant(-5.4, 2.2, 0.95, mats.podiumWhite, false);
  }

  // =========================================================================
  // 13. VINTAGE VINYL & RADIO BOOTH (A2)
  // =========================================================================
  if (themeId === 'vintage-vinyl-booth') {
    const wallTex = trackTex(createStudioAcousticWallTexture(maxAniso, 4, 2));
    const acMat = trackMat(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82 }));
    const nWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 3.9, 0.28)), acMat);
    nWall.position.set(0, 1.95, -7.28);
    const wWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 3.9, 15.2)), acMat);
    wWall.position.set(-7.28, 1.95, 0);
    root.add(nWall, wWall);

    // Glowing ON AIR Sign Board on North Wall
    const onAirTex = trackTex(createMarketSignTexture(maxAniso, 'ON AIR · FM', 'MEOW RADIO 98.4'));
    const onAirSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.8, 1.25, 0.14)),
      trackMat(new THREE.MeshStandardMaterial({ map: onAirTex, roughness: 0.35 }))
    );
    onAirSign.position.set(0, 2.45, -7.06);
    const neonBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.92, 0.08, 0.18)), coralGlowMat);
    neonBar.position.set(0, 3.12, -7.05);
    root.add(onAirSign, neonBar);

    // Analog Radio Console + Two Spinning Vinyl Turntables + Broadcast Mic (0, -1.9)
    const consoleG = new THREE.Group();
    consoleG.position.set(0, 0, -1.9);
    const deskBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.05, 0.92, 1.18)), mats.loungeWalnutMat);
    deskBody.position.y = 0.46;
    deskBody.castShadow = true;
    const vuMeter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.28, 0.14)), cyanGlowMat);
    vuMeter.position.set(0, 1.06, -0.28);
    const vinylTex = trackTex(createVinylLabelTexture(maxAniso));
    const vinylMat = trackMat(new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.25 }));
    [-0.86, 0.86].forEach((vx) => {
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.08, 0.72)), mats.eyeDark);
      plinth.position.set(vx, 0.96, 0.06);
      const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.02, 24)), vinylMat);
      disc.position.set(vx, 1.02, 0.06);
      turntableDiscs.push(disc);
      consoleG.add(plinth, disc);
    });
    const boomPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 8)), mats.brassGold);
    boomPole.position.set(0, 1.15, 0.22);
    const micCaps = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 10)), mats.glassesMetal);
    micCaps.position.set(0, 1.38, 0.22);
    consoleG.add(deskBody, vuMeter, boomPole, micCaps);
    root.add(consoleG);

    // Two Record Crate Benches (-3.6, -0.6) & (3.6, -0.6)
    [-3.6, 3.6].forEach((bx) => {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, -0.6);
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.56, 1.1)), mats.woodWarm);
      crate.position.y = 0.28;
      crate.castShadow = true;
      for (let s = -1; s <= 1; s++) {
        const sleeve = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.54, 0.52, 0.06)),
          s === 0 ? accentMat : s < 0 ? mats.mintPrimary : mats.warmAmber
        );
        sleeve.position.set(0, 0.58, s * 0.18);
        bg.add(sleeve);
      }
      bg.add(crate);
      root.add(bg);
    });

    // Retro Studio Lamp (-4.6, -3.8)
    const rLamp = new THREE.Group();
    rLamp.position.set(-4.6, 0, -3.8);
    const rPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.07, 1.85, 10)), mats.brassGold);
    rPost.position.y = 0.925;
    const rShade = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), coralGlowMat);
    rShade.position.y = 1.92;
    beaconLights.push(rShade);
    rLamp.add(rPost, rShade);
    root.add(rLamp);
  }

  // =========================================================================
  // 14. HARBOR NIGHT FERRY DECK (B1)
  // =========================================================================
  if (themeId === 'harbor-ferry-deck') {
    // Shimmering Harbor Sea Water outside Teak Deck
    const sea = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(44, 40)), waterMat);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.025;
    root.add(sea);

    // Distant Harbor Lighthouse & Rotating Beacon Beam (4.5, -10.6)
    const lh = new THREE.Group();
    lh.position.set(4.5, 0, -10.6);
    const lhTower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.82, 5.2, 16)), mats.podiumWhite);
    lhTower.position.y = 2.6;
    const lhStripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.66, 0.72, 1.1, 16)), mats.coralToy);
    lhStripe.position.y = 2.6;
    const lhLantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.65, 12)), warmGlowMat);
    lhLantern.position.y = 5.4;
    beaconBeamGroup = new THREE.Group();
    beaconBeamGroup.position.y = 5.4;
    const beamCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.1, 7.5, 12, 1, true)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))
    );
    beamCone.rotation.z = Math.PI / 2;
    beamCone.position.x = 3.75;
    beaconBeamGroup.add(beamCone);
    lh.add(lhTower, lhStripe, lhLantern, beaconBeamGroup);
    root.add(lh);

    // Ferry Deck Guard Railings + Coral Lifebuoys along North & West
    const addDeckRail = (rx: number, rz: number, len: number, horizontal: boolean) => {
      const rg = new THREE.Group();
      rg.position.set(rx, 0, rz);
      if (!horizontal) rg.rotation.y = Math.PI / 2;
      const topR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.08, 0.1)), mats.podiumWhite);
      topR.position.y = 0.96;
      const midR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.05, 0.06)), mats.brassGold);
      midR.position.y = 0.52;
      const buoy = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.08, 8, 16)), mats.coralToy);
      buoy.position.set(-2.2, 0.56, 0.12);
      rg.add(topR, midR, buoy);
      for (let i = -3; i <= 3; i++) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.98, 0.08)), mats.podiumWhite);
        post.position.set(i * (len / 6.5), 0.49, 0);
        rg.add(post);
      }
      root.add(rg);
    };
    addDeckRail(0, -7.24, 14.8, true);
    addDeckRail(-7.24, 0, 14.8, false);

    // Wheelhouse Cabin Facade at North (0, -5.65)
    const cabin = new THREE.Group();
    cabin.position.set(0, 0, -5.65);
    const cBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 2.55, 1.55)), mats.podiumWhite);
    cBody.position.y = 1.275;
    cBody.castShadow = true;
    const cTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.65, 0.22, 1.65)), mats.loungeBookNavyMat);
    cTrim.position.y = 2.56;
    [-1.25, 0, 1.25].forEach((px) => {
      const port = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16)), warmGlowMat);
      port.rotation.x = Math.PI / 2;
      port.position.set(px, 1.55, 0.78);
      cabin.add(port);
    });
    cabin.add(cBody, cTrim);
    root.add(cabin);

    // Central Brass Ship Helm & Nautical Chart Binnacle (0, -2.0)
    const helm = new THREE.Group();
    helm.position.set(0, 0, -2.0);
    const binnacle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.78, 0.92, 18)), mats.loungeWalnutMat);
    binnacle.position.y = 0.46;
    binnacle.castShadow = true;
    const chartTex = trackTex(createNauticalChartTexture(maxAniso));
    const chart = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.9, 0.04, 0.7)),
      trackMat(new THREE.MeshStandardMaterial({ map: chartTex, roughness: 0.45 }))
    );
    chart.position.set(0, 0.94, 0.12);
    helmWheel = new THREE.Group();
    helmWheel.position.set(0, 1.15, -0.35);
    const wRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.34, 0.035, 8, 20)), mats.brassGold);
    const wSpoke1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.04, 0.04)), mats.brassGold);
    const wSpoke2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.76, 0.04)), mats.brassGold);
    helmWheel.add(wRing, wSpoke1, wSpoke2);
    helm.add(binnacle, chart, helmWheel);
    root.add(helm);

    // Teak Deck Benches (-3.5, -0.3) & (3.5, -0.3)
    [-3.5, 3.5].forEach((bx) => {
      const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.42, 1.15)), mats.woodWarm);
      bSeat.position.set(bx, 0.28, -0.3);
      bSeat.castShadow = true;
      root.add(bSeat);
    });

    // Mooring Bollards (-5.2, 2.0) & (5.2, 2.0)
    [-5.2, 5.2].forEach((px) => {
      const boll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.72, 12)), ironMat);
      boll.position.set(px, 0.36, 2.0);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 12, 8)), mats.brassGold);
      cap.position.set(px, 0.74, 2.0);
      root.add(boll, cap);
    });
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

  // Initialize static pose for instanced meshes so frame 0 / reducedMotion renders crisply
  const updateInstancedParticles = (elapsed: number, reduced: boolean) => {
    if (dustMotesMesh) {
      const t = reduced ? 0 : elapsed;
      for (let i = 0; i < dustMoteSeeds.length; i++) {
        const s = dustMoteSeeds[i];
        _tmpPos.set(
          s.x + Math.sin(t * s.speed + s.phase) * 0.25,
          s.y + Math.cos(t * (s.speed * 0.9) + s.phase) * 0.18,
          s.z + Math.sin(t * 0.5 + s.phase) * 0.2
        );
        const sc = 0.75 + 0.3 * Math.sin(t * 1.4 + s.phase);
        _tmpScale.setScalar(sc);
        _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
        dustMotesMesh.setMatrixAt(i, _tmpMatrix);
      }
      dustMotesMesh.instanceMatrix.needsUpdate = true;
    }
    if (starFieldInstanced) {
      const t = reduced ? 0 : elapsed;
      for (let i = 0; i < starFieldSeeds.length; i++) {
        const s = starFieldSeeds[i];
        _tmpPos.set(s.x, s.y, s.z);
        const sc = s.baseScale * (0.72 + 0.35 * Math.sin(t * 2.1 + s.phase));
        _tmpScale.setScalar(sc);
        _tmpMatrix.compose(_tmpPos, _tmpQuat, _tmpScale);
        starFieldInstanced.setMatrixAt(i, _tmpMatrix);
      }
      starFieldInstanced.instanceMatrix.needsUpdate = true;
    }
  };
  updateInstancedParticles(0, true);

  const updateIdle = (elapsed: number, reduced: boolean) => {
    if (reduced) return;
    if (globeGroup) {
      globeGroup.rotation.y = elapsed * 0.55;
    }
    if (orreryArmGroup) {
      orreryArmGroup.rotation.y = -elapsed * 0.75;
    }
    if (telescopeSwivel) {
      telescopeSwivel.rotation.y = -0.45 + Math.sin(elapsed * 0.45) * 0.24;
    }
    for (let i = 0; i < waterRings.length; i++) {
      const ring = waterRings[i];
      const phase = Number(ring.userData.phase ?? 0);
      const cyc = (elapsed * 0.55 + phase) % 1;
      ring.scale.setScalar(1 + cyc * 1.35);
    }
    for (let i = 0; i < koiFishGroups.length; i++) {
      const k = koiFishGroups[i];
      const ang = elapsed * k.speed + k.phase;
      k.group.position.x = Math.cos(ang) * k.radius;
      k.group.position.z = Math.sin(ang) * k.radius;
      k.group.rotation.y = -ang + Math.PI / 2;
      k.group.rotation.z = Math.sin(elapsed * 5.2 + k.phase) * 0.08;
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
      const phase = Number(wisp.userData.phase ?? i * 0.4);
      const cyc = (elapsed * 0.52 + phase) % 1;
      wisp.position.y = baseY + cyc * 0.46;
      wisp.scale.setScalar(1 - cyc * 0.45);
    }
    for (let i = 0; i < lanternBulbs.length; i++) {
      const b = lanternBulbs[i];
      b.scale.setScalar(0.96 + Math.sin(elapsed * 2.4 + i) * 0.045);
    }
    for (let i = 0; i < swayingLanternGroups.length; i++) {
      const lg = swayingLanternGroups[i];
      lg.rotation.z = Math.sin(elapsed * 1.45 + i * 0.9) * 0.075;
    }
    for (let i = 0; i < swayingPlants.length; i++) {
      const pl = swayingPlants[i];
      pl.rotation.z = Math.sin(elapsed * 1.3 + i * 1.1) * 0.04;
    }
    for (let i = 0; i < candleFlames.length; i++) {
      const fl = candleFlames[i];
      fl.scale.set(
        0.92 + Math.sin(elapsed * 6.5 + i) * 0.12,
        0.9 + Math.cos(elapsed * 8.2 + i) * 0.18,
        0.92 + Math.sin(elapsed * 6.5 + i) * 0.12
      );
    }
    for (let i = 0; i < beaconLights.length; i++) {
      const bl = beaconLights[i];
      const blink = 0.72 + 0.36 * Math.sin(elapsed * 3.8 + i * 0.9);
      bl.scale.setScalar(blink);
    }
    if (botPropGroup) {
      botPropGroup.position.y = 1.06 + Math.sin(elapsed * 2.4) * 0.05;
      botPropGroup.rotation.y = elapsed * 0.9;
    }
    if (pressWheelGroup) {
      pressWheelGroup.rotation.z = -elapsed * 0.75;
    }
    if (hourglassGroup) {
      hourglassGroup.rotation.z = Math.sin(elapsed * 0.85) * 0.14;
    }
    if (magnifierGroup) {
      magnifierGroup.position.y = 1.28 + Math.sin(elapsed * 1.6) * 0.04;
      magnifierGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.32;
    }
    for (let i = 0; i < turntableDiscs.length; i++) {
      turntableDiscs[i].rotation.y = elapsed * (i % 2 === 0 ? 1.8 : -1.5);
    }
    if (beaconBeamGroup) {
      beaconBeamGroup.rotation.y = elapsed * 0.55;
    }
    if (helmWheel) {
      helmWheel.rotation.z = Math.sin(elapsed * 0.9) * 0.26;
    }
    warmGlowMat.emissiveIntensity = 0.88 + Math.sin(elapsed * 2.3) * 0.16;
    cyanGlowMat.emissiveIntensity = 0.64 + Math.sin(elapsed * 2.7) * 0.18;
    crimsonGlowMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 2.1) * 0.16;
    updateInstancedParticles(elapsed, false);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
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
