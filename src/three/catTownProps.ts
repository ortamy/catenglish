import * as THREE from 'three';
import {
  getGrandWorldTerrainHeight,
  getLocationSpec,
  GRAND_WORLD_BEACH_UMBRELLAS,
  GRAND_WORLD_BOULDERS,
  GRAND_WORLD_CAMPFIRE_TENT,
  GRAND_WORLD_HARBOR_BOLLARDS,
  GRAND_WORLD_LAMP_COORDS,
  GRAND_WORLD_PALM_TREES,
  GRAND_WORLD_PINE_TREES,
  GRAND_WORLD_WATER_LEVEL,
  LOCATION_TREE_POSITIONS,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import {
  type ArchipelagoIslandId,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  MEOWLAND_ARCHIPELAGO_ISLANDS,
} from '../engine/meowlandArchipelagoEngine';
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
  terrainHitMeshes: THREE.Object3D[];
  fountainWaterRing: THREE.Mesh | null;
  steamWisps: THREE.Mesh[];
  coralBallMesh: THREE.Mesh | null;
  starTwinkles: THREE.Mesh[];
  lanternGlows: THREE.Mesh[];
  hotspotVisuals: TownHotspotVisual[];
  clickablePropMeshes: THREE.Object3D[];
  hotspotHitMeshes: THREE.Object3D[];
  archipelagoBeaconHitMeshes: THREE.Object3D[];
  archipelagoFerryHitMeshes: THREE.Object3D[];
  trajectoryLine: THREE.Line;
  targetRing: THREE.Mesh;
  setActiveHotspot: (hotspotId: string | null) => void;
  setBallPosition: (pos: Vec3Town) => void;
  setTrajectoryPath: (points: Vec3Town[], endPos?: Vec3Town | null) => void;
  setLitArchipelagoBeacons: (litIds: ArchipelagoIslandId[]) => void;
  setArchipelagoFerryPose: (
    pose: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      rollRad: number;
      pitchRad: number;
      wakeActive: boolean;
    },
    elapsed: number,
    reduced: boolean
  ) => void;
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
  if (locationId === 'grand-world') {
    return {
      skyHex: 0xdcf0f8,
      fogHex: 0xdcf0f8,
      fogNear: 68,
      fogFar: 205,
      hemiSkyHex: 0xe0f2fe,
      hemiGroundHex: 0xcbd5e1,
      hemiIntensity: 0.78,
      sunHex: 0xfffbeb,
      sunIntensity: 1.24,
      sunPosition: [16, 22, 14],
      envIntensity: 0.5,
      exposure: 1.0,
    };
  }
  return {
    skyHex: 0xeef5f1,
    fogHex: 0xeef5f1,
    fogNear: 24,
    fogFar: 54,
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

  const playableW = loc.bounds.maxX - loc.bounds.minX + 1.1;
  const playableD = loc.bounds.maxZ - loc.bounds.minZ + 1.1;
  let groundMesh: THREE.Mesh;
  const terrainHitMeshes: THREE.Object3D[] = [];
  const oceanTimeUniform = { value: 0 };
  const floatingBoats: { group: THREE.Group; baseY: number; phase: number }[] = [];
  const flameMeshes: { mesh: THREE.Mesh; baseScaleY: number; phase: number }[] = [];
  const waterfallPlumes: { mesh: THREE.Mesh; baseY: number; phase: number }[] = [];
  const cloudDriftGroups: { mesh: THREE.Mesh; baseX: number; speed: number }[] = [];
  let lighthouseBeamPivot: THREE.Group | null = null;

  const archipelagoBeaconHitMeshes: THREE.Object3D[] = [];
  const archipelagoFerryHitMeshes: THREE.Object3D[] = [];
  const archipelagoBeaconVisuals = new Map<
    ArchipelagoIslandId,
    {
      crystal: THREE.Mesh;
      crystalMat: THREE.MeshStandardMaterial;
      haloRing: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      colorHex: number;
    }
  >();
  let archipelagoFerryGroup: THREE.Group | null = null;
  const archipelagoWakePool: {
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    phaseOffset: number;
  }[] = [];

  if (locationId === 'grand-world') {
    // Sculpted 280x280 continuous heightfield terrain with per-vertex biome colors (meadow, sand cove, seabed, granite, snow)
    const terrainGeo = trackGeo(new THREE.PlaneGeometry(280, 280, 140, 140));
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const vy = getGrandWorldTerrainHeight(vx, vz);
      posAttr.setY(i, vy);

      // Biome vertex coloring
      const streamCenter = -3.2 + Math.sin(vz * 0.14) * 1.8;
      const inStream = vz < -22.5 && vz > -46.0 && Math.abs(vx - streamCenter) < 1.85;

      if (vy <= GRAND_WORLD_WATER_LEVEL - 0.04) {
        tmpColor.setHex(0x2890a4); // Teal coastal seabed
      } else if (vz > 20.4 && vx > 1.2 && vy < 0.08) {
        const wetFactor = Math.max(0, Math.min(1, (-vy) / 0.24));
        tmpColor.setHex(0xf3dfac).lerp(new THREE.Color(0xd9ba78), wetFactor * 0.65); // Golden beach sand
      } else if (inStream) {
        tmpColor.setHex(0x5bb2c7); // Mountain stream water/pebbles
      } else if (vy <= 0.04) {
        tmpColor.setHex(0xd4ebdd); // Core city soft park grass
      } else if (vy <= 4.75) {
        const t = Math.min(1, vy / 4.75);
        tmpColor.setHex(0x88cc99).lerp(new THREE.Color(0x529b6b), t); // Alpine meadow green
      } else if (vy <= 14.5) {
        const t = Math.min(1, (vy - 4.75) / 9.75);
        tmpColor.setHex(0x6d9379).lerp(new THREE.Color(0x8b9aa6), t); // Granite slopes
      } else {
        const t = Math.min(1, (vy - 14.5) / 4.5);
        tmpColor.setHex(0x98a6b3).lerp(new THREE.Color(0xf6fafe), t); // Snow-dusted mountain peaks
      }

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = trackMat(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    groundMesh = new THREE.Mesh(terrainGeo, terrainMat);
    groundMesh.receiveShadow = true;
    root.add(groundMesh);
    terrainHitMeshes.push(groundMesh);
  } else {
    // Extended surrounding backdrop ground (no floating void!) for standalone scenes
    const outerGround = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(46, 44)),
      outerLawnMat
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    outerGround.receiveShadow = true;
    root.add(outerGround);

    groundMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(playableW, playableD)),
      courtyardMat
    );
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = 0;
    groundMesh.receiveShadow = true;
    root.add(groundMesh);
    terrainHitMeshes.push(groundMesh);
  }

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
    const plazaDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.2, 44)), stoneTileMat);
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(0, 0.008, -0.4);
    plazaDisc.receiveShadow = true;
    root.add(plazaDisc);

    // Connecting wide stone boulevards linking all 5 downtown districts + path into mountains
    const avenueEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(56.0, 2.8)), stoneTileMat);
    avenueEW.rotation.x = -Math.PI / 2;
    avenueEW.position.set(0, 0.006, -0.4);
    avenueEW.receiveShadow = true;
    const avenueNS = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.0, 42.0)), stoneTileMat);
    avenueNS.rotation.x = -Math.PI / 2;
    avenueNS.position.set(0, 0.006, 0.0);
    avenueNS.receiveShadow = true;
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
      trackGeo(new THREE.PlaneGeometry(22.0, 19.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xbbe8cd, roughness: 0.92, metalness: 0.01 }))
    );
    parkLawn.rotation.x = -Math.PI / 2;
    parkLawn.position.set(16.8, 0.007, 9.6);
    parkLawn.receiveShadow = true;
    root.add(parkLawn);

    // District 4: Harbor & Market Row Cobble Quayside + Split Seawalls (leaving Pier & Cove Open)
    const harborCobble = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(31.0, 9.4)), stoneTileMat);
    harborCobble.rotation.x = -Math.PI / 2;
    harborCobble.position.set(-13.2, 0.007, 16.6);
    harborCobble.receiveShadow = true;
    const quayWallWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.0, 0.44, 0.56)), stoneMarbleMat);
    quayWallWest.position.set(-26.8, 0.22, 21.4);
    quayWallWest.castShadow = true;
    quayWallWest.receiveShadow = true;
    const quayWallMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19.4, 0.44, 0.56)), stoneMarbleMat);
    quayWallMid.position.set(-7.5, 0.22, 21.4);
    quayWallMid.castShadow = true;
    quayWallMid.receiveShadow = true;

    // Animated PBR Sea Surface spanning the entire southern horizon & Emerald Cove shoreline
    const oceanGeo = trackGeo(new THREE.PlaneGeometry(280, 190, 96, 64));
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.14,
        metalness: 0.08,
        transparent: true,
        opacity: 0.88,
      })
    );
    oceanMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = oceanTimeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime;\nvarying float vWaveCrest;\nvarying float vWorldZ;'
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float wWorldZ = position.z + 116.0;
          float shoreDamp = smoothstep(19.0, 32.0, wWorldZ);
          float w1 = sin(position.x * 0.34 + uTime * 1.45) * 0.055;
          float w2 = cos(wWorldZ * 0.42 - uTime * 1.15) * 0.045;
          float wave = (w1 + w2) * shoreDamp;
          transformed.y += wave;
          vWaveCrest = wave;
          vWorldZ = wWorldZ;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vWaveCrest;\nvarying float vWorldZ;'
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float crest = smoothstep(0.032, 0.095, vWaveCrest);
          float shoreFoam = 1.0 - smoothstep(22.0, 34.5, vWorldZ);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.96, 1.0), clamp(crest * 0.55 + shoreFoam * 0.14, 0.0, 0.72));`
        );
    };
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(0, GRAND_WORLD_WATER_LEVEL, 116);
    oceanMesh.receiveShadow = true;
    root.add(harborCobble, quayWallWest, quayWallMid, oceanMesh);

    // Four colorful sailboats bobbing gently in the open bay & past Emerald Cove
    [
      [-26.5, 29.5, 0.25, 1.0],
      [-12.2, 28.4, -0.32, 1.05],
      [11.5, 39.5, 0.45, 1.18],
      [34.0, 42.0, -0.5, 1.22],
    ].forEach(([bx, bz, rot, bScale], idx) => {
      const boat = new THREE.Group();
      boat.position.set(bx, GRAND_WORLD_WATER_LEVEL + 0.04, bz);
      boat.rotation.y = rot;
      boat.scale.setScalar(bScale);
      const hull = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.1, 0.42, 0.88)),
        idx % 2 === 0 ? mats.woodWarm : awningCoralMat
      );
      hull.position.y = 0.16;
      hull.castShadow = true;
      const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.26, 0.6)), mats.creamPorcelain);
      cabin.position.set(-0.2, 0.44, 0);
      const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 2.25, 8)), mats.woodDark);
      mast.position.y = 1.3;
      const sail = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.75, 1.7, 3)),
        idx % 2 === 0 ? mats.creamPorcelain : mats.mintPrimary
      );
      sail.position.set(0.24, 1.38, 0);
      sail.scale.set(0.14, 1, 1);
      boat.add(hull, cabin, mast, sail);
      floatingBoats.push({ group: boat, baseY: GRAND_WORLD_WATER_LEVEL + 0.05, phase: idx * 1.4 });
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

    // Boulevard Streetlamps (matching single-source cylinder colliders)
    GRAND_WORLD_LAMP_COORDS.forEach(([id, _label, lx, lz]) => {
      const interactive = id === 'streetlamp';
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
    GRAND_WORLD_HARBOR_BOLLARDS.forEach((bx) => {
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
    const grandTreeSpec = LOCATION_TREE_POSITIONS['grand-world']!;
    const parkTrees = grandTreeSpec.coords;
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
      const s = grandTreeSpec.scale;
      const ty = getGrandWorldTerrainHeight(tx, tz);
      dummy.position.set(tx, ty + 0.55 * s, tz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx, ty + 1.42 * s, tz);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      instCrown1.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(tx + 0.24 * s, ty + 1.9 * s, tz + 0.1 * s);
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

    grandTreeSpec.cypressCoords?.forEach(([cx, cz]) => {
      addVinylTree(cx, cz, grandTreeSpec.scale, true);
    });

    // --- District 6: Emerald Cove Ocean Pier, Striped Lighthouse & Golden Beach ---
    const pierSpec = propById['ocean-pier'];
    if (pierSpec) {
      const pierGroup = new THREE.Group();
      pierGroup.position.set(pierSpec.center.x, 0, pierSpec.center.z);
      const pierDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(pierSpec.halfExtents.hx * 2, 0.24, pierSpec.halfExtents.hz * 2)),
        mats.woodWarm
      );
      pierDeck.position.y = 0.12;
      pierDeck.castShadow = true;
      pierDeck.receiveShadow = true;
      pierGroup.add(pierDeck);
      terrainHitMeshes.push(pierDeck);

      for (let pz = -9.6; pz <= 9.61; pz += 3.2) {
        [-1.75, 1.75].forEach((px) => {
          const piling = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 1.9, 10)), mats.woodDark);
          piling.position.set(px, -0.35, pz);
          piling.castShadow = true;
          const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.85, 8)), mats.woodDark);
          post.position.set(px, 0.65, pz);
          pierGroup.add(piling, post);
        });
        if (Math.abs(pz) > 1.5 && Math.round(pz) % 6 === 0) {
          const lampGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), warmLampGlowMat);
          lampGlow.position.set(1.75, 1.15, pz);
          lanternGlows.push(lampGlow);
          pierGroup.add(lampGlow);
        }
      }
      // Side rope rails along the length of Ocean Pier
      [-1.75, 1.75].forEach((px) => {
        const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, pierSpec.halfExtents.hz * 2 - 0.8)), mats.creamPorcelain);
        rail.position.set(px, 0.92, -0.2);
        pierGroup.add(rail);
      });
      registerClickableProp(pierGroup, 'ocean-pier');
      root.add(pierGroup);
    }

    const lhSpec = propById.lighthouse;
    if (lhSpec) {
      const lhGroup = new THREE.Group();
      lhGroup.position.set(lhSpec.center.x, 0, lhSpec.center.z);

      // Walkable circular-cornered Breakwater Island Platform
      const lhIslandBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.6, 1.4, 5.4)), stoneMarbleMat);
      lhIslandBase.position.set(0, -0.45, -0.1);
      lhIslandBase.receiveShadow = true;
      const lhDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.16, 5.0)), mats.woodWarm);
      lhDeck.position.set(0, 0.2, -0.1);
      lhDeck.receiveShadow = true;
      terrainHitMeshes.push(lhDeck);

      // Multi-band red & white Striped Lighthouse Tower
      const towerBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.42, 1.62, 1.4, 24)), stoneMarbleMat);
      towerBase.position.y = 0.98;
      towerBase.castShadow = true;
      const bandColors = [mats.creamPorcelain, awningCoralMat, mats.creamPorcelain, awningCoralMat, mats.creamPorcelain];
      bandColors.forEach((bMat, bIdx) => {
        const rBottom = 1.38 - bIdx * 0.11;
        const rTop = 1.27 - bIdx * 0.11;
        const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rTop, rBottom, 1.32, 24)), bMat);
        band.position.y = 2.34 + bIdx * 1.3;
        band.castShadow = true;
        lhGroup.add(band);
      });
      const gallery = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.12, 0.96, 0.34, 24)), mats.glassesMetal);
      gallery.position.y = 8.45;
      const lanternGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 1.15, 20)), warmLampGlowMat);
      lanternGlass.position.y = 9.18;
      lanternGlows.push(lanternGlass);
      const lhDome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.95, 1.05, 20)), awningCoralMat);
      lhDome.position.y = 10.22;

      lighthouseBeamPivot = new THREE.Group();
      lighthouseBeamPivot.position.set(0, 9.18, 0);
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const beamCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.6, 13.5, 16, 1, true)), beamMat);
      beamCone.rotation.x = Math.PI / 2;
      beamCone.position.z = 7.1;
      lighthouseBeamPivot.add(beamCone);

      lhGroup.add(lhIslandBase, lhDeck, towerBase, gallery, lanternGlass, lhDome, lighthouseBeamPivot);
      registerClickableProp(lhGroup, 'lighthouse');
      root.add(lhGroup);
    }

    // Beach Umbrellas, Loungers & Surfboard Rack on Emerald Cove Golden Beach (each anchored independently to sand)
    GRAND_WORLD_BEACH_UMBRELLAS.forEach(([ux, uz, matIdx]) => {
      const uy = getGrandWorldTerrainHeight(ux, uz);
      const ly = getGrandWorldTerrainHeight(ux + 0.95, uz + 0.1);
      const bg = new THREE.Group();
      bg.position.set(ux, uy, uz);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 2.3, 10)), mats.woodDark);
      pole.position.y = 1.15;
      pole.castShadow = true;
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.45, 0.52, 8)),
        matIdx === 0 ? awningCoralMat : mats.mintPrimary
      );
      canopy.position.y = 2.25;
      canopy.castShadow = true;
      const lounger = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.16, 1.75)), mats.creamPorcelain);
      lounger.position.set(0.95, ly - uy + 0.12, 0.1);
      lounger.rotation.y = 0.25;
      lounger.castShadow = true;
      lounger.receiveShadow = true;
      bg.add(pole, canopy, lounger);
      registerClickableProp(bg, 'beach');
      root.add(bg);
    });

    const surfSpec = propById.surfboard;
    if (surfSpec) {
      const sy = getGrandWorldTerrainHeight(surfSpec.center.x, surfSpec.center.z);
      const sg = new THREE.Group();
      sg.position.set(surfSpec.center.x, sy, surfSpec.center.z);
      const rackBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.16, 1.1)), mats.woodWarm);
      rackBase.position.y = 0.08;
      rackBase.receiveShadow = true;
      const rackBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.7, 0.1, 0.12)), mats.woodDark);
      rackBar.position.set(0, 1.25, -0.22);
      [-0.85, 0, 0.85].forEach((sx, sIdx) => {
        const board = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.44, 1.95, 0.09)),
          sIdx === 0 ? awningCoralMat : sIdx === 1 ? mats.mintPrimary : mats.brassGold
        );
        board.position.set(sx, 1.05, 0);
        board.rotation.x = -0.18;
        board.castShadow = true;
        sg.add(board);
      });
      sg.add(rackBase, rackBar);
      registerClickableProp(sg, 'surfboard');
      root.add(sg);
    }

    // --- District 7: Pine Peaks Trail, Alpine Stream Bridge, Waterfall, Campfire & Summit Gazebo ---
    const bridgeSpec = propById['mountain-trail'];
    if (bridgeSpec) {
      const brGroup = new THREE.Group();
      brGroup.position.set(bridgeSpec.center.x, bridgeSpec.center.y, bridgeSpec.center.z);
      const brArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.36, 2.9)), stoneMarbleMat);
      brArch.position.y = 0.16;
      brArch.castShadow = true;
      brArch.receiveShadow = true;
      terrainHitMeshes.push(brArch);
      [-1.32, 1.32].forEach((bz) => {
        const parapet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.42, 0.24)), mats.woodWarm);
        parapet.position.set(0, 0.55, bz);
        parapet.castShadow = true;
        brGroup.add(parapet);
      });
      brGroup.add(brArch);
      registerClickableProp(brGroup, 'mountain-trail');
      root.add(brGroup);
    }

    const wfSpec = propById.waterfall;
    if (wfSpec) {
      const wy = getGrandWorldTerrainHeight(wfSpec.center.x, wfSpec.center.z);
      const wfGroup = new THREE.Group();
      wfGroup.position.set(wfSpec.center.x, wy, wfSpec.center.z);
      const cliffRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7b8b97, roughness: 0.9 }));
      const wfCliffL = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.1, 1)), cliffRockMat);
      wfCliffL.position.set(-1.35, 1.9, -0.4);
      wfCliffL.scale.set(1.0, 1.45, 0.9);
      wfCliffL.castShadow = true;
      const wfCliffR = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.0, 1)), cliffRockMat);
      wfCliffR.position.set(1.35, 1.75, -0.35);
      wfCliffR.scale.set(1.0, 1.35, 0.9);
      wfCliffR.castShadow = true;
      const wfStream = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 3.8, 0.48)), fountainWaterMat);
      wfStream.position.set(0, 1.85, 0.1);
      wfStream.rotation.x = 0.14;
      const wfPool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.25, 2.35, 0.14, 24)), fountainWaterMat);
      wfPool.position.set(0, 0.08, 1.25);
      for (let i = 0; i < 3; i++) {
        const splash = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32 + i * 0.08, 10, 8)), mats.steamWispMat);
        splash.position.set((i - 1) * 0.55, 0.35, 0.65);
        waterfallPlumes.push({ mesh: splash, baseY: 0.35, phase: i * 1.3 });
        wfGroup.add(splash);
      }
      wfGroup.add(wfCliffL, wfCliffR, wfStream, wfPool);
      registerClickableProp(wfGroup, 'waterfall');
      root.add(wfGroup);
    }

    const cfSpec = propById.campfire;
    if (cfSpec) {
      const cfGroup = new THREE.Group();
      cfGroup.position.set(cfSpec.center.x, cfSpec.center.y, cfSpec.center.z);
      const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x788591, roughness: 0.88 }));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const st = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.24, 0)), stoneMat);
        st.position.set(Math.cos(a) * 0.82, 0.14, Math.sin(a) * 0.82);
        st.castShadow = true;
        cfGroup.add(st);
      }
      [-0.35, 0.35].forEach((rot) => {
        const log = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 1.1, 8)), mats.woodDark);
        log.position.y = 0.16;
        log.rotation.z = Math.PI / 2;
        log.rotation.y = rot;
        cfGroup.add(log);
      });
      const flameMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfb923c,
          emissive: 0xf97316,
          emissiveIntensity: 1.15,
          roughness: 0.3,
        })
      );
      const flameOuter = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.38, 0.95, 10)), flameMat);
      flameOuter.position.y = 0.62;
      const flameInner = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.65, 10)), warmLampGlowMat);
      flameInner.position.y = 0.54;
      flameMeshes.push(
        { mesh: flameOuter, baseScaleY: 1.0, phase: 0 },
        { mesh: flameInner, baseScaleY: 1.0, phase: 1.2 }
      );
      // A-frame camper tent anchored directly to highland terrain with solid collider
      const tent = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.55, 1.75, 4)), mats.mintPrimary);
      const tentGroundY =
        getGrandWorldTerrainHeight(GRAND_WORLD_CAMPFIRE_TENT.x, GRAND_WORLD_CAMPFIRE_TENT.z) -
        GRAND_WORLD_CAMPFIRE_TENT.sinkOffset;
      tent.position.set(
        GRAND_WORLD_CAMPFIRE_TENT.x - cfSpec.center.x,
        tentGroundY - cfSpec.center.y + 0.875,
        GRAND_WORLD_CAMPFIRE_TENT.z - cfSpec.center.z
      );
      tent.rotation.y = Math.PI / 4;
      tent.castShadow = true;
      tent.receiveShadow = true;
      cfGroup.add(flameOuter, flameInner, tent);
      registerClickableProp(cfGroup, 'campfire');
      root.add(cfGroup);
    }

    const ovSpec = propById.overlook;
    if (ovSpec) {
      const ovGroup = new THREE.Group();
      ovGroup.position.set(ovSpec.center.x, ovSpec.center.y, ovSpec.center.z);
      const ovBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.7, 0.26, 4.7)), stoneMarbleMat);
      ovBase.position.y = 0.12;
      ovBase.receiveShadow = true;
      const ovDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.45, 0.12, 4.45)), mats.woodWarm);
      ovDeck.position.y = 0.22;
      ovDeck.receiveShadow = true;
      terrainHitMeshes.push(ovDeck);
      [
        [-1.85, -1.85],
        [1.85, -1.85],
        [-1.85, 1.85],
        [1.85, 1.85],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 2.9, 12)), mats.woodDark);
        post.position.set(px, 1.65, pz);
        post.castShadow = true;
        ovGroup.add(post);
      });
      const ovRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.55, 1.45, 4)), mats.mintPrimary);
      ovRoof.position.y = 3.72;
      ovRoof.rotation.y = Math.PI / 4;
      ovRoof.castShadow = true;
      const scopeStand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.0, 10)), mats.brassGold);
      scopeStand.position.set(0, 0.72, 1.35);
      const scopeTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 12)), mats.brassGold);
      scopeTube.position.set(0, 1.24, 1.38);
      scopeTube.rotation.x = Math.PI / 2 - 0.18;
      ovGroup.add(ovBase, ovDeck, ovRoof, scopeStand, scopeTube);
      registerClickableProp(ovGroup, 'overlook');
      root.add(ovGroup);
    }

    // --- Instanced Biome Nature: Alpine Pine Groves (58), Coastal Palms (14), Boulders (16) ---
    const alpinePineCoords = GRAND_WORLD_PINE_TREES;
    const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 1.4, 8));
    const pineTier1Geo = trackGeo(new THREE.ConeGeometry(0.95, 2.2, 8));
    const pineTier2Geo = trackGeo(new THREE.ConeGeometry(0.68, 1.8, 8));
    const pineDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f7553, roughness: 0.85 }));
    const instPineTrunks = new THREE.InstancedMesh(pineTrunkGeo, mats.woodDark, alpinePineCoords.length);
    const instPineTier1 = new THREE.InstancedMesh(pineTier1Geo, pineDarkMat, alpinePineCoords.length);
    const instPineTier2 = new THREE.InstancedMesh(pineTier2Geo, treeFoliageMat, alpinePineCoords.length);
    instPineTrunks.castShadow = true;
    instPineTier1.castShadow = true;
    instPineTier2.castShadow = true;

    alpinePineCoords.forEach(([px, pz, sc], idx) => {
      const py = getGrandWorldTerrainHeight(px, pz);
      dummy.rotation.set(0, (idx * 1.1) % Math.PI, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(px, py + 0.7 * sc, pz);
      dummy.updateMatrix();
      instPineTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, py + 2.0 * sc, pz);
      dummy.updateMatrix();
      instPineTier1.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(px, py + 3.1 * sc, pz);
      dummy.updateMatrix();
      instPineTier2.setMatrixAt(idx, dummy.matrix);
    });
    instPineTrunks.instanceMatrix.needsUpdate = true;
    instPineTier1.instanceMatrix.needsUpdate = true;
    instPineTier2.instanceMatrix.needsUpdate = true;
    instPineTrunks.computeBoundingSphere();
    instPineTier1.computeBoundingSphere();
    instPineTier2.computeBoundingSphere();
    root.add(instPineTrunks, instPineTier1, instPineTier2);

    // Coastal Palms along Emerald Cove beach
    const palmCoords = GRAND_WORLD_PALM_TREES;
    const palmTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.19, 3.1, 8));
    const palmCrownGeo = trackGeo(new THREE.ConeGeometry(1.45, 0.65, 7));
    const palmLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x34b87c, roughness: 0.75 }));
    const instPalmTrunks = new THREE.InstancedMesh(palmTrunkGeo, mats.woodWarm, palmCoords.length);
    const instPalmCrowns = new THREE.InstancedMesh(palmCrownGeo, palmLeafMat, palmCoords.length);
    instPalmTrunks.castShadow = true;
    instPalmCrowns.castShadow = true;

    palmCoords.forEach(([px, pz, sc], idx) => {
      const py = getGrandWorldTerrainHeight(px, pz);
      dummy.rotation.set(0.08, idx * 0.85, 0.08);
      dummy.scale.setScalar(sc);
      dummy.position.set(px, py + 1.5 * sc, pz);
      dummy.updateMatrix();
      instPalmTrunks.setMatrixAt(idx, dummy.matrix);

      dummy.rotation.set(Math.PI, idx * 0.85, 0);
      dummy.position.set(px + 0.15, py + 3.05 * sc, pz);
      dummy.updateMatrix();
      instPalmCrowns.setMatrixAt(idx, dummy.matrix);
    });
    instPalmTrunks.instanceMatrix.needsUpdate = true;
    instPalmCrowns.instanceMatrix.needsUpdate = true;
    instPalmTrunks.computeBoundingSphere();
    instPalmCrowns.computeBoundingSphere();
    root.add(instPalmTrunks, instPalmCrowns);

    // Granite Coastal & Alpine Boulders (InstancedMesh)
    const boulderCoords = GRAND_WORLD_BOULDERS;
    const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.65, 0));
    const boulderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d9aa6, roughness: 0.9 }));
    const instBoulders = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCoords.length);
    instBoulders.castShadow = true;
    instBoulders.receiveShadow = true;
    boulderCoords.forEach(([bx, bz, sc], idx) => {
      const by = getGrandWorldTerrainHeight(bx, bz);
      dummy.rotation.set(idx * 0.4, idx * 0.9, 0);
      dummy.scale.set(sc * 1.2, sc * 0.75, sc);
      dummy.position.set(bx, Math.max(-0.25, by + 0.24 * sc), bz);
      dummy.updateMatrix();
      instBoulders.setMatrixAt(idx, dummy.matrix);
    });
    instBoulders.instanceMatrix.needsUpdate = true;
    instBoulders.computeBoundingSphere();
    root.add(instBoulders);

    // Floating Horizon Sky Clouds drifting gently above alpine peaks
    const cloudMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0.0 })
    );
    const cloudGeo = trackGeo(new THREE.SphereGeometry(2.6, 10, 8));
    [
      [-38, 24, -64, 1.4],
      [-10, 27, -72, 1.7],
      [26, 25, -66, 1.5],
      [56, 26, -55, 1.6],
      [-55, 22, 18, 1.3],
      [48, 24, 52, 1.4],
    ].forEach(([cx, cy, cz, cs], idx) => {
      const cloud = new THREE.Mesh(cloudGeo, cloudMat);
      cloud.position.set(cx, cy, cz);
      cloud.scale.set(cs * 1.85, cs * 0.58, cs * 1.05);
      cloudDriftGroups.push({ mesh: cloud, baseX: cx, speed: 0.35 + (idx % 3) * 0.12 });
      root.add(cloud);
    });

    // =========================================================================
    // MEOWLAND ARCHIPELAGO: 4 OFFSHORE CEFR ISLANDS + EMBARKATION FERRY
    // =========================================================================
    const hubSpec = getArchipelagoIslandSpec('lighthouse-port');
    const ferryHitMat = trackMat(
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
    );

    // Lighthouse Port Embarkation Cleat + Mooring Marker beside the Breakwater
    const cleatPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.72, 10)),
      mats.woodDark
    );
    cleatPost.position.set(hubSpec.boatDockPos.x - 1.9, 0.32, hubSpec.boatDockPos.z - 0.65);
    cleatPost.castShadow = true;
    const cleatCross = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.56, 8)),
      mats.glassesMetal
    );
    cleatCross.rotation.z = Math.PI / 2;
    cleatCross.position.set(hubSpec.boatDockPos.x - 1.9, 0.56, hubSpec.boatDockPos.z - 0.65);
    const gangplank = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 0.1, 1.35)),
      mats.woodWarm
    );
    gangplank.position.set(hubSpec.boatDockPos.x - 1.65, 0.24, hubSpec.boatDockPos.z - 0.45);
    gangplank.rotation.z = -0.06;
    gangplank.castShadow = true;
    root.add(cleatPost, cleatCross, gangplank);

    // Build Composite Ferry / Sailboat moored at Lighthouse Port
    archipelagoFerryGroup = new THREE.Group();
    archipelagoFerryGroup.position.set(
      hubSpec.boatDockPos.x,
      hubSpec.boatDockPos.y,
      hubSpec.boatDockPos.z
    );
    archipelagoFerryGroup.rotation.y = hubSpec.boatDockYaw;

    const ferryHullMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.52, metalness: 0.08 })
    );
    const ferryTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 })
    );
    const ferrySailMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.65,
        side: THREE.DoubleSide,
      })
    );
    const ferryHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 0.52, 3.55)), ferryHullMat);
    ferryHull.position.y = 0.2;
    ferryHull.castShadow = true;
    ferryHull.receiveShadow = true;
    const ferryBow = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.92, 1.25, 4)),
      ferryHullMat
    );
    ferryBow.rotation.x = Math.PI / 2;
    ferryBow.rotation.y = Math.PI / 4;
    ferryBow.scale.set(1.0, 1.0, 0.48);
    ferryBow.position.set(0, 0.22, 2.15);
    ferryBow.castShadow = true;

    const ferryDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.1, 3.25)), mats.woodWarm);
    ferryDeck.position.y = 0.46;
    ferryDeck.receiveShadow = true;
    const ferryGunwale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.12, 3.62)), ferryTrimMat);
    ferryGunwale.position.y = 0.47;

    const ferryCabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.66, 1.1)), mats.creamPorcelain);
    ferryCabin.position.set(0, 0.82, -0.78);
    ferryCabin.castShadow = true;
    const ferryRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.12, 1.26)), awningCoralMat);
    ferryRoof.position.set(0, 1.18, -0.78);
    ferryRoof.castShadow = true;

    const ferryMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.75, 10)), mats.woodDark);
    ferryMast.position.set(0, 1.82, 0.45);
    ferryMast.castShadow = true;
    const ferrySail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.12, 1.95, 3)), ferrySailMat);
    ferrySail.scale.set(0.06, 1.0, 0.92);
    ferrySail.position.set(0, 2.05, 0.95);
    ferrySail.castShadow = true;
    const ferryPennant = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.56)), awningCoralMat);
    ferryPennant.position.set(0, 3.15, 0.22);

    const ferryLantern = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.16, 10, 8)),
      warmLampGlowMat
    );
    ferryLantern.position.set(0, 0.82, 1.75);
    lanternGlows.push(ferryLantern);

    const ferryHitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.4, 2.6, 4.4)),
      ferryHitMat
    );
    ferryHitMesh.position.set(0, 1.2, 0.2);
    ferryHitMesh.userData.archipelagoFerry = true;
    archipelagoFerryHitMeshes.push(ferryHitMesh);

    archipelagoFerryGroup.add(
      ferryHull,
      ferryBow,
      ferryGunwale,
      ferryDeck,
      ferryCabin,
      ferryRoof,
      ferryMast,
      ferrySail,
      ferryPennant,
      ferryLantern,
      ferryHitMesh
    );
    root.add(archipelagoFerryGroup);

    // Pre-allocated Wake Ring Pool (4 reusable rings, zero per-frame allocations)
    const wakeGeo = trackGeo(new THREE.RingGeometry(0.55, 0.86, 20));
    wakeGeo.rotateX(-Math.PI / 2);
    for (let w = 0; w < 4; w++) {
      const wakeMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        })
      );
      const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
      wakeMesh.visible = false;
      wakeMesh.position.y = GRAND_WORLD_WATER_LEVEL + 0.05;
      root.add(wakeMesh);
      archipelagoWakePool.push({ mesh: wakeMesh, mat: wakeMat, phaseOffset: w * 0.25 });
    }

    // Build all 4 Offshore Islands from MEOWLAND_ARCHIPELAGO_ISLANDS single-source registry
    const beaconCrystalGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
    const beaconHaloGeo = trackGeo(new THREE.RingGeometry(1.15, 1.45, 28));
    beaconHaloGeo.rotateX(-Math.PI / 2);
    const beaconHitGeo = trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 3.6, 14));

    MEOWLAND_ARCHIPELAGO_ISLANDS.forEach((island) => {
      if (island.id === 'lighthouse-port') return;

      const islandGroup = new THREE.Group();
      const terrainFn = (x: number, z: number) =>
        getArchipelagoIslandTerrainHeight(island.id, x, z);

      // 1. Sculpted radial island heightfield disc with exact visual/physics parity
      const radialSegments = 26;
      const islandTerrainGeo = trackGeo(
        new THREE.PlaneGeometry(island.radius * 2.1, island.radius * 2.1, radialSegments, radialSegments)
      );
      islandTerrainGeo.rotateX(-Math.PI / 2);
      const tPos = islandTerrainGeo.attributes.position as THREE.BufferAttribute;
      const tColors = new Float32Array(tPos.count * 3);
      const cSand = new THREE.Color(island.sandColorHex);
      const cTurf = new THREE.Color(island.turfColorHex);
      const cStone = new THREE.Color(island.stoneColorHex);
      const cMix = new THREE.Color();

      for (let i = 0; i < tPos.count; i++) {
        const lx = tPos.getX(i);
        const lz = tPos.getZ(i);
        const wx = island.center.x + lx;
        const wz = island.center.z + lz;
        const dist = Math.hypot(lx, lz);
        const rawH = getArchipelagoIslandTerrainHeight(island.id, wx, wz);
        // Sink outer skirt gently below ocean floor so shorelines wrap cleanly with zero holes
        const finalY = dist >= island.radius - 0.35 ? -0.95 : rawH;
        tPos.setY(i, finalY);

        if (rawH < 0.34) {
          cMix.copy(cSand);
        } else if (rawH < island.peakY * 0.82) {
          const factor = (rawH - 0.34) / Math.max(0.01, island.peakY * 0.82 - 0.34);
          cMix.copy(cTurf).lerp(cStone, Math.min(1, factor * 0.55));
        } else {
          cMix.copy(cStone);
        }
        tColors[i * 3] = cMix.r;
        tColors[i * 3 + 1] = cMix.g;
        tColors[i * 3 + 2] = cMix.b;
      }
      islandTerrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
      islandTerrainGeo.computeVertexNormals();

      const islandMesh = new THREE.Mesh(
        islandTerrainGeo,
        trackMat(
          new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.88,
            metalness: 0.02,
          })
        )
      );
      islandMesh.position.set(island.center.x, 0, island.center.z);
      islandMesh.receiveShadow = true;
      islandMesh.castShadow = true;
      islandGroup.add(islandMesh);
      terrainHitMeshes.push(islandMesh);

      // 2. Walkable Timber Landing Pier & Pilings matching exact physics pier box
      const pierLen = island.pierEndZ - island.pierStartZ;
      const pierMidZ = (island.pierStartZ + island.pierEndZ) * 0.5;
      const pierDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.8, 0.2, pierLen)),
        mats.woodWarm
      );
      pierDeck.position.set(island.center.x, 0.18, pierMidZ);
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
        [-1, 1].forEach((endDir) => {
          const post = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.4, 8)),
            mats.woodDark
          );
          post.position.set(island.center.x + rx, 0.28, pierMidZ + endDir * (pierLen * 0.42));
          islandGroup.add(post);
        });
      });

      // 3. Landmark Architectural Columns & Overhead Pavilion/Pergola Roof
      const stoneArchMat = trackMat(
        new THREE.MeshStandardMaterial({ color: island.stoneColorHex, roughness: 0.72 })
      );
      const roofArchMat = trackMat(
        new THREE.MeshStandardMaterial({ color: island.roofColorHex, roughness: 0.65 })
      );

      let avgPillarTopY = 3.2;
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

      if (island.landmarkStyle === 'coral-pavilion') {
        const canopy = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.1, 1.45, 8)), roofArchMat);
        canopy.position.set(island.beaconPos.x, avgPillarTopY + 0.68, island.beaconPos.z);
        canopy.castShadow = true;
        islandGroup.add(canopy);
      } else if (island.landmarkStyle === 'compass-terrace') {
        const pergola = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.26, 5.2)), mats.woodWarm);
        pergola.position.set(island.beaconPos.x, avgPillarTopY + 0.12, island.beaconPos.z);
        pergola.castShadow = true;
        const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.4, 1.1, 4)), roofArchMat);
        finial.position.set(island.beaconPos.x, avgPillarTopY + 0.8, island.beaconPos.z);
        islandGroup.add(pergola, finial);
      } else if (island.landmarkStyle === 'cloud-observatory') {
        const ringBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.6, 0.36, 16)), stoneArchMat);
        ringBeam.position.set(island.beaconPos.x, avgPillarTopY + 0.16, island.beaconPos.z);
        const cupola = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(2.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
          roofArchMat
        );
        cupola.position.set(island.beaconPos.x, avgPillarTopY + 0.28, island.beaconPos.z);
        cupola.castShadow = true;
        islandGroup.add(ringBeam, cupola);
      } else {
        const archRing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 3.8, 0.38, 18)), stoneArchMat);
        archRing.position.set(island.beaconPos.x, avgPillarTopY + 0.18, island.beaconPos.z);
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.8, 2.2, 6)), roofArchMat);
        spire.position.set(island.beaconPos.x, avgPillarTopY + 1.45, island.beaconPos.z);
        spire.castShadow = true;
        islandGroup.add(archRing, spire);
      }

      // 4. Anchored Trees & Coastal Boulders from single-source registry
      island.trees.forEach((tr) => {
        const ty = terrainFn(tr.x, tr.z) - 0.18;
        if (tr.kind === 'palm') {
          const trunk = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.11 * tr.scale, 0.18 * tr.scale, 2.9 * tr.scale, 8)),
            mats.woodWarm
          );
          trunk.position.set(tr.x, ty + 1.45 * tr.scale, tr.z);
          trunk.castShadow = true;
          const crown = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(1.4 * tr.scale, 0.6 * tr.scale, 7)),
            palmLeafMat
          );
          crown.rotation.x = Math.PI;
          crown.position.set(tr.x, ty + 2.95 * tr.scale, tr.z);
          crown.castShadow = true;
          islandGroup.add(trunk, crown);
        } else if (tr.kind === 'pine') {
          const trunk = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.18 * tr.scale, 0.25 * tr.scale, 1.5 * tr.scale, 8)),
            mats.woodDark
          );
          trunk.position.set(tr.x, ty + 0.75 * tr.scale, tr.z);
          trunk.castShadow = true;
          const cone1 = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(1.15 * tr.scale, 1.8 * tr.scale, 8)),
            pineDarkMat
          );
          cone1.position.set(tr.x, ty + 1.9 * tr.scale, tr.z);
          cone1.castShadow = true;
          const cone2 = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.85 * tr.scale, 1.4 * tr.scale, 8)),
            treeFoliageMat
          );
          cone2.position.set(tr.x, ty + 2.85 * tr.scale, tr.z);
          islandGroup.add(trunk, cone1, cone2);
        } else {
          const trunk = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.14 * tr.scale, 0.2 * tr.scale, 1.2 * tr.scale, 8)),
            mats.woodDark
          );
          trunk.position.set(tr.x, ty + 0.6 * tr.scale, tr.z);
          const foliage = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.62 * tr.scale, 3.1 * tr.scale, 9)),
            pineDarkMat
          );
          foliage.position.set(tr.x, ty + 2.4 * tr.scale, tr.z);
          foliage.castShadow = true;
          islandGroup.add(trunk, foliage);
        }
      });

      island.boulders.forEach((rk) => {
        const ry = terrainFn(rk.x, rk.z) - 0.2;
        const boulder = new THREE.Mesh(
          trackGeo(new THREE.DodecahedronGeometry(rk.radius * 0.85, 0)),
          boulderMat
        );
        boulder.scale.set(1.05, rk.height / Math.max(0.4, rk.radius * 1.4), 0.98);
        boulder.position.set(rk.x, ry + rk.height * 0.42, rk.z);
        boulder.castShadow = true;
        boulder.receiveShadow = true;
        islandGroup.add(boulder);
      });

      // 5. Island Emissive Beacon Pedestal & Crystal (lights up when cleared)
      const by = terrainFn(island.beaconPos.x, island.beaconPos.z) - 0.18;
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.82, 0.96, 1.05, 12)),
        stoneArchMat
      );
      plinth.position.set(island.beaconPos.x, by + 0.52, island.beaconPos.z);
      plinth.castShadow = true;

      const crystalMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          emissive: island.beaconColorHex,
          emissiveIntensity: 0.24,
          roughness: 0.22,
          metalness: 0.28,
        })
      );
      const crystal = new THREE.Mesh(beaconCrystalGeo, crystalMat);
      crystal.position.set(island.beaconPos.x, by + 1.72, island.beaconPos.z);
      crystal.castShadow = true;

      const haloMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: island.beaconColorHex,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
        })
      );
      const haloRing = new THREE.Mesh(beaconHaloGeo, haloMat);
      haloRing.position.set(island.beaconPos.x, by + 1.08, island.beaconPos.z);

      const beaconHit = new THREE.Mesh(beaconHitGeo, ferryHitMat);
      beaconHit.position.set(island.beaconPos.x, by + 1.8, island.beaconPos.z);
      beaconHit.userData.archipelagoIslandId = island.id;
      archipelagoBeaconHitMeshes.push(beaconHit);

      archipelagoBeaconVisuals.set(island.id, {
        crystal,
        crystalMat,
        haloRing,
        haloMat,
        colorHex: island.beaconColorHex,
      });

      islandGroup.add(plinth, crystal, haloRing, beaconHit);
      root.add(islandGroup);
    });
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
    group.position.set(hs.markerPos.x, hs.markerPos.y, hs.markerPos.z);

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

  const setLitArchipelagoBeacons = (litIds: ArchipelagoIslandId[]) => {
    const litSet = new Set(litIds);
    archipelagoBeaconVisuals.forEach((vis, id) => {
      const isLit = litSet.has(id);
      vis.crystalMat.color.setHex(isLit ? vis.colorHex : 0x94a3b8);
      vis.crystalMat.emissive.setHex(vis.colorHex);
      vis.crystalMat.emissiveIntensity = isLit ? 1.45 : 0.22;
      vis.haloMat.opacity = isLit ? 0.85 : 0.22;
      vis.haloRing.scale.setScalar(isLit ? 1.24 : 0.92);
    });
  };

  const setArchipelagoFerryPose = (
    pose: {
      x: number;
      y: number;
      z: number;
      yaw: number;
      rollRad: number;
      pitchRad: number;
      wakeActive: boolean;
    },
    elapsedTime: number,
    reduced: boolean
  ) => {
    if (!archipelagoFerryGroup) return;
    archipelagoFerryGroup.position.set(pose.x, pose.y, pose.z);
    archipelagoFerryGroup.rotation.set(pose.pitchRad, pose.yaw, pose.rollRad);

    const sinY = Math.sin(pose.yaw);
    const cosZ = Math.cos(pose.yaw);
    for (let i = 0; i < archipelagoWakePool.length; i++) {
      const wake = archipelagoWakePool[i];
      if (!pose.wakeActive || reduced) {
        wake.mesh.visible = false;
        continue;
      }
      wake.mesh.visible = true;
      const p = (elapsedTime * 1.15 + wake.phaseOffset) % 1;
      const trailDist = 1.6 + p * 3.8;
      wake.mesh.position.set(
        pose.x - sinY * trailDist,
        GRAND_WORLD_WATER_LEVEL + 0.045,
        pose.z - cosZ * trailDist
      );
      wake.mesh.scale.setScalar(0.75 + p * 1.65);
      wake.mat.opacity = 0.62 * (1 - p);
    }
  };

  const updateIdle = (elapsed: number, reduced: boolean) => {
    if (!reduced) {
      archipelagoBeaconVisuals.forEach((vis, id) => {
        const isLit = vis.crystalMat.emissiveIntensity > 0.8;
        vis.crystal.rotation.y = elapsed * (isLit ? 1.35 : 0.45);
        vis.haloRing.rotation.z = elapsed * 0.4;
        if (isLit) {
          const pulse = 1.18 + Math.sin(elapsed * 2.6 + id.length) * 0.1;
          vis.haloRing.scale.setScalar(pulse);
        }
      });
    }
    if (reduced) return;

    oceanTimeUniform.value = elapsed;

    if (lighthouseBeamPivot) {
      lighthouseBeamPivot.rotation.y = elapsed * 0.65;
    }

    floatingBoats.forEach((b) => {
      b.group.position.y = b.baseY + Math.sin(elapsed * 1.45 + b.phase) * 0.06;
      b.group.rotation.z = Math.sin(elapsed * 1.15 + b.phase) * 0.045;
    });

    flameMeshes.forEach((f) => {
      const flicker = 0.88 + Math.sin(elapsed * 7.5 + f.phase) * 0.16;
      f.mesh.scale.set(0.95 + Math.cos(elapsed * 5.2 + f.phase) * 0.08, f.baseScaleY * flicker, 0.95);
    });

    waterfallPlumes.forEach((wp) => {
      const p = (elapsed * 1.2 + wp.phase) % 1;
      wp.mesh.position.y = wp.baseY + p * 0.42;
      wp.mesh.scale.setScalar(0.75 + p * 0.55);
    });

    cloudDriftGroups.forEach((cl) => {
      cl.mesh.position.x = cl.baseX + Math.sin(elapsed * 0.06 * cl.speed) * 6.5;
    });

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
    terrainHitMeshes,
    fountainWaterRing,
    steamWisps,
    coralBallMesh,
    starTwinkles,
    lanternGlows,
    hotspotVisuals,
    clickablePropMeshes,
    hotspotHitMeshes,
    archipelagoBeaconHitMeshes,
    archipelagoFerryHitMeshes,
    trajectoryLine,
    targetRing,
    setActiveHotspot,
    setBallPosition,
    setTrajectoryPath,
    setLitArchipelagoBeacons,
    setArchipelagoFerryPose,
    updateIdle,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
