import * as THREE from 'three';
import {
  COMPASS_ATOLL_SETPIECE,
  computeCompassAtollBridgeDeckY,
  LOST_COMPASS_FOLLOW_TRAIL_OFFSETS,
  type LostCompassPhase,
  type LostCompassStepId,
} from '../engine/lostCompassQuestEngine';
import {
  buildAdventureChestGroup,
  buildJungleFloraCluster,
  buildRopeBridgeGroup,
  buildThatchedHutGroup,
  createCompassDialTexture,
  createMossyStonePbrSet,
  createTimberTexture,
  createWaterfallTexture,
  type ArtAssetTracker,
  type JungleFloraMaterialCache,
} from './meowlandArtCore';
import { batchStaticMeshesByMaterial } from './staticMeshBatcher';

export interface LostCompassRuntimeVisuals {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  walkableMeshes: THREE.Object3D[];
  setProgress: (completedSteps: readonly LostCompassStepId[]) => void;
  setQuestState: (state: {
    phase: LostCompassPhase;
    completedSteps: readonly LostCompassStepId[];
    litStoneCount: number;
  }) => void;
  update: (elapsed: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

export function buildCompassAtollLostCompassSetpiece(
  islandCenter: { x: number; z: number },
  terrainFn: (x: number, z: number) => number,
  maxAnisotropy = 4
): LostCompassRuntimeVisuals {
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
  group.name = 'CompassAtoll_LostCompassSetpiece';
  const hitMeshes: THREE.Object3D[] = [];
  const walkableMeshes: THREE.Object3D[] = [];
  const sp = COMPASS_ATOLL_SETPIECE;

  // --- Shared PBR textures & materials ---
  const mossyStoneSet = createMossyStonePbrSet({
    baseHex: '#c2b698',
    mortarHex: '#5e5a49',
    mossHex: '#63914f',
    mossAmount: 0.48,
    repeat: [1.8, 1.8],
    seed: 1207,
    anisotropy: maxAnisotropy,
  });
  disposables.push(mossyStoneSet);

  const stoneMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: mossyStoneSet.map,
      roughnessMap: mossyStoneSet.roughnessMap,
      bumpMap: mossyStoneSet.bumpMap,
      bumpScale: 0.08,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const paverSet = createMossyStonePbrSet({
    baseHex: '#aba68e',
    mortarHex: '#587846',
    mossHex: '#66994e',
    mossAmount: 0.65,
    repeat: [1, 1],
    seed: 3329,
    anisotropy: maxAnisotropy,
  });
  disposables.push(paverSet);
  const paverMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: paverSet.map,
      roughnessMap: paverSet.roughnessMap,
      bumpMap: paverSet.bumpMap,
      bumpScale: 0.05,
      roughness: 0.92,
    })
  );

  const timberTex = tracker.trackTex(createTimberTexture('#bd8c5a', maxAnisotropy, [1, 1]));
  const timberMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.78, metalness: 0.02 })
  );
  const darkWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4b31, roughness: 0.86 })
  );
  const thatchTex = tracker.trackTex(createTimberTexture('#d4a758', maxAnisotropy, [2, 2]));
  const thatchMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: thatchTex, roughness: 0.92 })
  );
  const ropeMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0xd6c39c, roughness: 0.95 }));
  const vineMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8f4c, roughness: 0.82 }));
  const leafMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca65a, roughness: 0.78 }));
  const leafAltMat = tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0x72be5b, roughness: 0.74 }));
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.34, metalness: 0.68 })
  );
  const fishMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.22,
    })
  );
  const compassDialTex = tracker.trackTex(createCompassDialTexture(maxAnisotropy));
  const dialFaceMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: compassDialTex, roughness: 0.38, metalness: 0.08 })
  );
  const waterfallTex = tracker.trackTex(createWaterfallTexture(maxAnisotropy));
  const waterfallMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: waterfallTex,
      color: 0xe6fbff,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.92,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.16,
    })
  );
  const foamMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf0fdff,
      roughness: 0.45,
      transparent: true,
      opacity: 0.82,
    })
  );
  const transparentHitMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  const torchFlameMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf97316,
      emissiveIntensity: 1.45,
      roughness: 0.3,
    })
  );
  const plateMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.45,
      metalness: 0.25,
    })
  );
  const plateRingMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    })
  );

  // --- 1. Mossy Stepping-Stone Trail from Harbor Cove -> Terrace Ramp -> Bridge -> Temple -> Chest ---
  const paverGeo = tracker.trackGeo(new THREE.BoxGeometry(1.45, 0.14, 1.15));
  const trailPoints: Array<[number, number]> = [
    [0, -56.0],
    [-0.3, -52.5],
    [0.2, -49.0],
    [-0.2, -45.5],
    [0.1, -42.0],
    [-0.2, -38.5],
    [0.15, -35.0],
    [-0.1, -31.8],
    [0.05, -28.6],
    [-0.1, -25.4],
    [0.0, -23.0],
    [-0.2, -19.2],
    [-0.35, -17.6],
    [-0.4, -9.2],
    [-0.4, -7.8],
    [-0.4, -4.6],
    [-0.4, -3.5],
  ];
  trailPoints.forEach(([dx, dz], idx) => {
    const wx = islandCenter.x + dx;
    const wz = islandCenter.z + dz;
    const wy = terrainFn(wx, wz);
    const slab = new THREE.Mesh(paverGeo, paverMat);
    slab.position.set(wx, wy + 0.03, wz);
    slab.rotation.y = (idx % 3 - 1) * 0.12;
    slab.receiveShadow = true;
    group.add(slab);

    if (idx % 2 === 0 && dz < -13.5) {
      const side = new THREE.Mesh(paverGeo, paverMat);
      side.scale.set(0.75, 1, 0.85);
      const sx = wx + (idx % 4 === 0 ? 1.1 : -1.1);
      side.position.set(sx, terrainFn(sx, wz) + 0.025, wz + 0.2);
      side.rotation.y = 0.2;
      side.receiveShadow = true;
      group.add(side);
    }
  });

  // --- 2. Compass Stump Pedestal & Floating Golden Compass (FOLLOW step) ---
  const pedX = islandCenter.x + sp.pedestal.dx;
  const pedZ = islandCenter.z + sp.pedestal.dz;
  const pedY = terrainFn(pedX, pedZ) - 0.14;
  const pedGroup = new THREE.Group();
  pedGroup.position.set(pedX, pedY, pedZ);
  const stump = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 1.0, 10)),
    timberMat
  );
  stump.position.y = 0.5;
  stump.castShadow = true;
  stump.receiveShadow = true;
  const stumpRim = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 10)),
    darkWoodMat
  );
  stumpRim.position.y = 1.0;
  pedGroup.add(stump, stumpRim);

  const compassPivot = new THREE.Group();
  compassPivot.position.set(0, 1.44, 0);
  const cCase = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20)),
    brassMat
  );
  cCase.rotation.x = Math.PI / 2;
  cCase.castShadow = true;
  const cFace = new THREE.Mesh(
    tracker.trackGeo(new THREE.CircleGeometry(0.28, 20)),
    dialFaceMat
  );
  cFace.position.z = 0.068;
  const cFaceBack = cFace.clone();
  cFaceBack.rotation.y = Math.PI;
  cFaceBack.position.z = -0.068;
  const cRingTop = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.09, 0.025, 8, 14)),
    brassMat
  );
  cRingTop.position.y = 0.37;
  compassPivot.add(cCase, cFace, cFaceBack, cRingTop);
  pedGroup.add(compassPivot);

  const pedHaloGeo = tracker.trackGeo(new THREE.RingGeometry(0.75, 0.96, 24));
  pedHaloGeo.rotateX(-Math.PI / 2);
  const pedHaloMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  const pedHalo = new THREE.Mesh(pedHaloGeo, pedHaloMat);
  pedHalo.position.y = 0.18;
  pedGroup.add(pedHalo);

  const followHit = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 10)),
    transparentHitMat
  );
  followHit.position.y = 1.0;
  followHit.userData.lostCompassStep = 'follow';
  hitMeshes.push(followHit);
  pedGroup.add(followHit);
  group.add(pedGroup);

  // --- 3. Turquoise Stream, Mossy Waterfall Gorge & Wooden Rope-Post Bridge ---
  const brX = islandCenter.x + sp.bridge.dx;
  const brZ = islandCenter.z + sp.bridge.dz;
  const { deckY, streamY } = computeCompassAtollBridgeDeckY(islandCenter, terrainFn);
  const stream = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(24.0, 0.12, 5.8)),
    waterfallMat
  );
  stream.position.set(brX - 0.8, streamY + 0.06, brZ);
  stream.receiveShadow = true;
  group.add(stream);

  const bridge = buildRopeBridgeGroup(
    sp.bridge.length,
    sp.bridge.width,
    timberMat,
    darkWoodMat,
    ropeMat,
    tracker,
    0.24
  );
  // Rotate so length spans along Z axis (pier -> temple trail)
  bridge.group.rotation.y = Math.PI / 2;
  bridge.group.position.set(brX, deckY, brZ);
  walkableMeshes.push(bridge.walkableDeck);
  group.add(bridge.group);

  // Waterfall rocky mossy cliff bank on the west flank (tall cascading gorge!)
  const wfX = islandCenter.x + sp.waterfallCliff.dx;
  const wfZ = islandCenter.z + sp.waterfallCliff.dz;
  const wfBaseY = streamY - 0.25;
  const wfCliffGroup = new THREE.Group();
  wfCliffGroup.position.set(wfX, wfBaseY, wfZ);

  const rockMain = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(2.1, 1)),
    stoneMat
  );
  rockMain.scale.set(1.05, 1.45, 1.35);
  rockMain.position.set(-0.4, 1.7, 0);
  rockMain.castShadow = true;
  rockMain.receiveShadow = true;
  const rockSideL = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(1.3, 1)),
    stoneMat
  );
  rockSideL.scale.set(1.0, 1.15, 0.9);
  rockSideL.position.set(0.3, 1.15, -1.65);
  const rockSideR = new THREE.Mesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(1.25, 1)),
    stoneMat
  );
  rockSideR.scale.set(1.0, 1.05, 0.9);
  rockSideR.position.set(0.35, 1.05, 1.65);

  const cascadeSheet = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.55, 5.2, 2.7)),
    waterfallMat
  );
  cascadeSheet.position.set(1.35, 2.4, 0);
  cascadeSheet.rotation.z = -0.18;

  // Plunge foam puffs
  const foamPuffs: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = 0; i < 6; i++) {
    const puff = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.42 + (i % 2) * 0.14, 8, 6)),
      foamMat
    );
    puff.position.set(1.95, 0.28, (i - 2.5) * 0.48);
    wfCliffGroup.add(puff);
    foamPuffs.push({ mesh: puff, baseY: 0.28, phase: i * 1.15 });
  }
  wfCliffGroup.add(rockMain, rockSideL, rockSideR, cascadeSheet);
  group.add(wfCliffGroup);

  // --- 4. Two Flanking Thatched Wooden Jungle Huts ---
  for (const hut of [sp.hutLeft, sp.hutRight]) {
    const hx = islandCenter.x + hut.dx;
    const hz = islandCenter.z + hut.dz;
    const hutMesh = buildThatchedHutGroup(
      hut.halfX * 1.85,
      hut.halfZ * 1.85,
      hut.height,
      timberMat,
      darkWoodMat,
      thatchMat,
      darkWoodMat,
      tracker
    );
    hutMesh.position.set(hx, terrainFn(hx, hz) - 0.14, hz);
    hutMesh.rotation.y = hut.yaw;
    group.add(hutMesh);
  }

  // --- 5. Ancient Mossy Stone Temple Wall, Archway, Vines, Medallion & Sliding Gate (PUSH step) ---
  const tw = sp.templeWall;
  const twX = islandCenter.x + tw.dx;
  const twZ = islandCenter.z + tw.dz;
  const twY = terrainFn(twX, twZ) - 0.16;
  const templeGroup = new THREE.Group();
  templeGroup.position.set(twX, twY, twZ);

  const pillarOffsetX = tw.openingHalfWidth + tw.pillarHalfX;
  const pillarGeo = tracker.trackGeo(
    new THREE.BoxGeometry(tw.pillarHalfX * 2, tw.height, tw.pillarHalfZ * 2)
  );
  [-1, 1].forEach((dir) => {
    const p = new THREE.Mesh(pillarGeo, stoneMat);
    p.position.set(dir * pillarOffsetX, tw.height * 0.5, 0);
    p.castShadow = true;
    p.receiveShadow = true;
    templeGroup.add(p);

    // Stepped stone cap ledge
    const cap = new THREE.Mesh(
      tracker.trackGeo(
        new THREE.BoxGeometry(tw.pillarHalfX * 2 + 0.34, 0.34, tw.pillarHalfZ * 2 + 0.34)
      ),
      stoneMat
    );
    cap.position.set(dir * pillarOffsetX, tw.height + 0.12, 0);
    cap.castShadow = true;
    templeGroup.add(cap);
  });

  // Arch lintel header
  const lintelW = (tw.openingHalfWidth + tw.pillarHalfX * 2) * 2 + 0.5;
  const lintel = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(lintelW, 0.72, tw.pillarHalfZ * 2 + 0.25)),
    stoneMat
  );
  lintel.position.set(0, tw.height + 0.36, 0);
  lintel.castShadow = true;
  templeGroup.add(lintel);

  const crownSlab = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(lintelW - 1.2, 0.48, tw.pillarHalfZ * 2)),
    stoneMat
  );
  crownSlab.position.set(0, tw.height + 0.94, 0);
  crownSlab.castShadow = true;
  templeGroup.add(crownSlab);

  // Hanging emerald vine strips draping across temple blocks
  const vineGeo = tracker.trackGeo(new THREE.BoxGeometry(0.16, 1.5, 0.12));
  [-2.6, -1.65, 1.85, 2.75].forEach((vx, idx) => {
    const vine = new THREE.Mesh(vineGeo, vineMat);
    vine.scale.y = 0.75 + (idx % 2) * 0.55;
    vine.position.set(vx, tw.height - 0.15, tw.pillarHalfZ + 0.08);
    templeGroup.add(vine);
  });

  // Golden compass medallion mounted above the arch
  const medallionRim = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.16, 20)),
    brassMat
  );
  medallionRim.rotation.x = Math.PI / 2;
  medallionRim.position.set(0, tw.height + 0.38, tw.pillarHalfZ + 0.16);
  const medallionFace = new THREE.Mesh(
    tracker.trackGeo(new THREE.CircleGeometry(0.56, 20)),
    dialFaceMat
  );
  medallionFace.position.set(0, tw.height + 0.38, tw.pillarHalfZ + 0.25);
  templeGroup.add(medallionRim, medallionFace);

  // Sliding stone gate inside arch opening
  const gateDoor = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(tw.openingHalfWidth * 2 - 0.06, 2.85, 0.46)),
    stoneMat
  );
  gateDoor.position.set(0, 1.42, 0);
  gateDoor.castShadow = true;
  gateDoor.receiveShadow = true;
  const gateEmblem = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.55, 0.08, 8, 18)),
    brassMat
  );
  gateEmblem.position.set(0, 0.1, -0.26);
  gateDoor.add(gateEmblem);
  templeGroup.add(gateDoor);

  // Courtyard side ruin wings + glowing brass wall torches
  const torchFlames: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (const wing of [sp.courtyardWingLeft, sp.courtyardWingRight]) {
    const wx = islandCenter.x + wing.dx;
    const wz = islandCenter.z + wing.dz;
    const wy = terrainFn(wx, wz) - 0.12;
    const wMesh = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(wing.halfX * 2, wing.height, wing.halfZ * 2)),
      stoneMat
    );
    wMesh.position.set(wx, wy + wing.height * 0.5, wz);
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    group.add(wMesh);
  }
  [-1.65, 1.65].forEach((tx, idx) => {
    const sconce = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.05, 0.55, 8)),
      brassMat
    );
    sconce.position.set(tx, 1.85, tw.pillarHalfZ + 0.12);
    const flame = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(0.14, 0.34, 7)),
      torchFlameMat
    );
    flame.position.set(tx, 2.26, tw.pillarHalfZ + 0.12);
    templeGroup.add(sconce, flame);
    torchFlames.push({ mesh: flame, phase: idx * 1.9 });
  });
  group.add(templeGroup);

  // Pressure plate beside temple arch (PUSH trigger)
  const plX = islandCenter.x + sp.pressurePlate.dx;
  const plZ = islandCenter.z + sp.pressurePlate.dz;
  const plY = terrainFn(plX, plZ);
  const plateGroup = new THREE.Group();
  plateGroup.position.set(plX, plY, plZ);
  const plateBase = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.92, 1.0, 0.12, 16)),
    stoneMat
  );
  plateBase.position.y = 0.06;
  const plateButton = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.66, 0.72, 0.16, 16)),
    plateMat
  );
  plateButton.position.y = 0.16;
  const plateRingGeo = tracker.trackGeo(new THREE.RingGeometry(0.95, 1.18, 24));
  plateRingGeo.rotateX(-Math.PI / 2);
  const plateRing = new THREE.Mesh(plateRingGeo, plateRingMat);
  plateRing.position.y = 0.08;

  const pushHit = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10)),
    transparentHitMat
  );
  pushHit.position.y = 0.9;
  pushHit.userData.lostCompassStep = 'push';
  hitMeshes.push(pushHit);
  plateGroup.add(plateBase, plateButton, plateRing, pushHit);
  group.add(plateGroup);

  // --- 6. Hidden Courtyard Treasure Chest with Rising Golden Fish (OPEN step) ---
  const chX = islandCenter.x + sp.chest.dx;
  const chZ = islandCenter.z + sp.chest.dz;
  const chY = terrainFn(chX, chZ) - 0.06;
  const chest = buildAdventureChestGroup(1.08, timberMat, brassMat, fishMat, tracker);
  chest.group.position.set(chX, chY, chZ);
  // Face north toward the approaching explorer
  chest.group.rotation.y = Math.PI;
  const openHit = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.85, 1.65, 1.55)),
    transparentHitMat
  );
  openHit.position.y = 0.8;
  openHit.userData.lostCompassStep = 'open';
  hitMeshes.push(openHit);
  chest.group.add(openHit);
  group.add(chest.group);

  // --- 7. Lush Jungle Ferns & Pastel Tropical Blossoms framing the enlarged gorge & trail ---
  const floraSpots: Array<[number, number, number, number | null]> = [
    [-2.8, -22.2, 1.02, 0xf9a8d4],
    [2.9, -21.8, 0.96, 0xfdba74],
    [-3.1, -19.2, 1.08, 0xfde047],
    [3.1, -18.5, 1.05, 0xf9a8d4],
    [3.6, -13.5, 1.15, 0xfdba74],
    [-4.8, -18.8, 1.2, null],
    [4.9, -14.8, 1.02, 0xf9a8d4],
    [-4.6, -8.2, 1.12, 0xfde047],
    [4.8, -6.8, 0.98, 0xf9a8d4],
    [-2.8, -2.6, 0.92, 0xfdba74],
    [2.2, -2.6, 0.94, 0xf9a8d4],
    [-5.4, -4.6, 1.18, null],
    [-3.4, -31.5, 1.1, 0xfde047],
    [3.5, -31.2, 1.05, 0xf9a8d4],
    [-3.8, -42.5, 1.02, null],
    [4.0, -42.0, 0.96, 0xfdba74],
  ];
  const staticFloraGroup = new THREE.Group();
  staticFloraGroup.name = 'CompassAtoll_SetpieceStaticFlora';
  const floraMatCache: JungleFloraMaterialCache = { flowerByHex: new Map() };
  floraSpots.forEach(([fdx, fdz, sc, colorHex], idx) => {
    const fx = islandCenter.x + fdx;
    const fz = islandCenter.z + fdz;
    const bush = buildJungleFloraCluster(sc, 8100 + idx * 97, leafMat, leafAltMat, colorHex, tracker, floraMatCache);
    bush.position.set(fx, terrainFn(fx, fz) - 0.12, fz);
    staticFloraGroup.add(bush);
  });
  disposables.push(batchStaticMeshesByMaterial(staticFloraGroup));
  group.add(staticFloraGroup);

  // --- 8. Sequential Stepping-Stone Glow Pads (FOLLOW_ACTIVE) ---
  const stoneUnlitMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.72,
      emissive: 0x1e293b,
      emissiveIntensity: 0.1,
    })
  );
  const stoneNextMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    })
  );
  const stoneLitMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x34d399,
      emissiveIntensity: 1.05,
      roughness: 0.25,
    })
  );
  const runePadGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.46, 0.52, 0.05, 8));
  const runeRingGeo = tracker.trackGeo(new THREE.RingGeometry(0.5, 0.66, 16));
  runeRingGeo.rotateX(-Math.PI / 2);

  interface TrailRunePad {
    padMesh: THREE.Mesh;
    ringMesh: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    baseY: number;
  }
  const trailRunePads: TrailRunePad[] = LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.map((pt, idx) => {
    const wx = islandCenter.x + pt.dx;
    const wz = islandCenter.z + pt.dz;
    const baseY = pt.onBridge ? deckY + 0.055 : terrainFn(wx, wz) + 0.11;
    const padMesh = new THREE.Mesh(runePadGeo, stoneUnlitMat);
    padMesh.position.set(wx, baseY, wz);
    padMesh.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.16;
    padMesh.receiveShadow = true;

    const ringMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
      })
    );
    const ringMesh = new THREE.Mesh(runeRingGeo, ringMat);
    ringMesh.position.set(wx, baseY + 0.032, wz);
    group.add(padMesh, ringMesh);
    return { padMesh, ringMesh, ringMat, baseY };
  });

  // --- 9. Floating 3D Verb Cue Sprite (FOLLOW -> PUSH -> OPEN) ---
  function buildVerbCueTexture(label: 'FOLLOW' | 'PUSH' | 'OPEN', accentHex: string): THREE.Texture {
    if (typeof document === 'undefined') {
      const tex = new THREE.DataTexture(new Uint8Array([110, 231, 183, 255]), 1, 1, THREE.RGBAFormat);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tracker.trackTex(tex);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, 256, 96);
      // Soft drop shadow pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.beginPath();
      ctx.roundRect(14, 16, 228, 68, 34);
      ctx.fill();

      // Main crisp tablet badge
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.roundRect(12, 10, 232, 68, 34);
      ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle = accentHex;
      ctx.stroke();

      // Subtle inner shine
      ctx.fillStyle = accentHex;
      ctx.font = '900 40px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 128, 46);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tracker.trackTex(tex);
  }

  const cueTexFollow = buildVerbCueTexture('FOLLOW', '#059669');
  const cueTexPush = buildVerbCueTexture('PUSH', '#d97706');
  const cueTexOpen = buildVerbCueTexture('OPEN', '#0284c7');
  const verbSpriteMat = tracker.trackMat(
    new THREE.SpriteMaterial({
      map: cueTexFollow,
      transparent: true,
      depthWrite: false,
    })
  );
  const verbSprite = new THREE.Sprite(verbSpriteMat);
  verbSprite.scale.set(2.35, 0.88, 1);
  verbSprite.position.set(pedX, pedY + 2.55, pedZ);
  verbSprite.visible = false;
  group.add(verbSprite);

  // --- 10. Temple Gate Slide Dust Burst Pool (PUSH_ACTIVE -> OPEN_ACTIVE) ---
  const dustGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const dustMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe7e0cf,
      roughness: 0.96,
      transparent: true,
      opacity: 0.72,
    })
  );
  interface GateDustPuff {
    mesh: THREE.Mesh;
    sx: number;
    sy: number;
    sz: number;
    vx: number;
    vy: number;
    vz: number;
  }
  const gateDustPool: GateDustPuff[] = Array.from({ length: 14 }, (_, i) => {
    const mesh = new THREE.Mesh(dustGeo, dustMat);
    mesh.visible = false;
    templeGroup.add(mesh);
    const side = i % 2 === 0 ? -1 : 1;
    const frac = Math.floor(i / 2) / 6;
    return {
      mesh,
      sx: (frac - 0.5) * 2.5,
      sy: 0.22 + (i % 3) * 0.14,
      sz: side * 0.28,
      vx: (frac - 0.5) * 1.9,
      vy: 0.85 + (i % 3) * 0.42,
      vz: side * (1.2 + (i % 3) * 0.35),
    };
  });
  let gateDustElapsedStart = -1;

  // --- 11. Chest Glint + Golden Coin/Fish Arc Pool (OPEN_ACTIVE -> REWARD_REVEAL) ---
  const glintGeo = tracker.trackGeo(new THREE.RingGeometry(0.22, 0.85, 24));
  glintGeo.rotateX(-Math.PI / 2);
  const glintMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const chestGlintMesh = new THREE.Mesh(glintGeo, glintMat);
  chestGlintMesh.position.set(0, 0.92, 0);
  chestGlintMesh.visible = false;
  chest.group.add(chestGlintMesh);

  const arcCoinGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.036, 12));
  const arcShardGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.12, 0));
  const arcGoldMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.24,
      metalness: 0.75,
    })
  );
  interface ChestArcToken {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
  }
  const chestArcPool: ChestArcToken[] = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2;
    const isFishSpark = i % 5 === 0;
    const mesh = new THREE.Mesh(isFishSpark ? arcShardGeo : arcCoinGeo, arcGoldMat);
    mesh.visible = false;
    chest.group.add(mesh);
    return {
      mesh,
      vx: Math.cos(angle) * (0.95 + (i % 2) * 0.45),
      vy: 2.35 + (i % 3) * 0.48,
      vz: Math.sin(angle) * (0.95 + (i % 2) * 0.45),
    };
  });
  let chestBurstElapsedStart = -1;

  // State targets for smooth transitions
  let lastElapsedSec = 0;
  let activePhase: LostCompassPhase = 'IDLE';
  let activeLitStones = 0;
  let gateOpenTarget = 0;
  let gateOpenCur = 0;
  let chestOpenTarget = 0;
  let chestOpenCur = 0;
  let followDone = false;
  let prevPushed = false;
  let prevOpened = false;

  const setQuestState = (state: {
    phase: LostCompassPhase;
    completedSteps: readonly LostCompassStepId[];
    litStoneCount: number;
  }) => {
    const set = new Set(state.completedSteps);
    activePhase = state.phase;
    activeLitStones = state.litStoneCount;
    followDone = set.has('follow');
    const pushed = set.has('push');
    const opened = set.has('open');

    if (pushed && !prevPushed) {
      gateDustElapsedStart = lastElapsedSec;
    }
    prevPushed = pushed;

    if (opened && !prevOpened) {
      chestBurstElapsedStart = lastElapsedSec;
    }
    prevOpened = opened;

    // Compass pedestal halo
    pedHaloMat.color.setHex(
      followDone ? 0xfbbf24 : activePhase === 'FOLLOW_ACTIVE' ? 0x10b981 : 0x34d399
    );
    pedHaloMat.opacity = followDone ? 0.35 : activePhase === 'FOLLOW_ACTIVE' ? 0.9 : 0.72;

    // Stepping stones
    for (let i = 0; i < trailRunePads.length; i++) {
      const pad = trailRunePads[i];
      if (followDone || i < activeLitStones) {
        pad.padMesh.material = stoneLitMat;
        pad.ringMat.opacity = followDone ? 0.38 : 0.72;
      } else if (activePhase === 'FOLLOW_ACTIVE' && i === activeLitStones) {
        pad.padMesh.material = stoneNextMat;
        pad.ringMat.opacity = 0.88;
      } else {
        pad.padMesh.material = stoneUnlitMat;
        pad.ringMat.opacity = activePhase === 'FOLLOW_ACTIVE' ? 0.32 : 0.14;
      }
    }

    // Temple pressure plate & sliding gate
    gateOpenTarget = pushed ? 1 : 0;
    plateButton.position.y = pushed ? 0.08 : 0.16;
    plateMat.color.setHex(pushed ? 0x34d399 : 0xfbbf24);
    plateMat.emissive.setHex(pushed ? 0x059669 : 0xd97706);
    plateRingMat.color.setHex(pushed ? 0x34d399 : 0xfbbf24);
    plateRingMat.opacity = pushed ? 0.32 : activePhase === 'PUSH_ACTIVE' ? 0.92 : 0.55;

    // Brass chest & Golden Fish
    chestOpenTarget = opened ? 1 : 0;
    chest.rewardFish.visible = opened || chestOpenCur > 0.25;

    // Floating 3D verb cue sprite anchored directly above active objective
    if (activePhase === 'FOLLOW_ACTIVE') {
      verbSprite.visible = true;
      verbSpriteMat.map = cueTexFollow;
      verbSprite.position.set(pedX, pedY + 2.55, pedZ);
    } else if (activePhase === 'PUSH_ACTIVE') {
      verbSprite.visible = true;
      verbSpriteMat.map = cueTexPush;
      verbSprite.position.set(plX, plY + 1.85, plZ);
    } else if (activePhase === 'OPEN_ACTIVE') {
      verbSprite.visible = true;
      verbSpriteMat.map = cueTexOpen;
      verbSprite.position.set(chX, chY + 2.15, chZ);
    } else {
      verbSprite.visible = false;
    }
  };

  const setProgress = (completedSteps: readonly LostCompassStepId[]) => {
    const hasFollow = completedSteps.includes('follow');
    const hasPush = completedSteps.includes('push');
    const hasOpen = completedSteps.includes('open');
    const derivedPhase: LostCompassPhase = hasOpen
      ? 'COMPLETED'
      : hasPush
        ? 'OPEN_ACTIVE'
        : hasFollow
          ? 'PUSH_ACTIVE'
          : 'IDLE';
    setQuestState({
      phase: derivedPhase,
      completedSteps,
      litStoneCount: hasFollow ? trailRunePads.length : activeLitStones,
    });
  };

  const update = (elapsed: number, reducedMotion: boolean) => {
    lastElapsedSec = elapsed;

    if (reducedMotion) {
      gateOpenCur = gateOpenTarget;
      chestOpenCur = chestOpenTarget;
      gateDoor.position.y = 1.42 + gateOpenCur * 2.55;
      chest.lidPivot.rotation.x = -chestOpenCur * 1.48;
      chest.rewardFish.visible = chestOpenCur > 0.25;
      chest.rewardFish.position.y = 0.72 + chestOpenCur * 0.7;
      for (let i = 0; i < gateDustPool.length; i++) gateDustPool[i].mesh.visible = false;
      for (let i = 0; i < chestArcPool.length; i++) chestArcPool[i].mesh.visible = false;
      chestGlintMesh.visible = false;
      return;
    }

    // Smooth sliding gate + hinged lid damping
    gateOpenCur += (gateOpenTarget - gateOpenCur) * 0.14;
    gateDoor.position.y = 1.42 + gateOpenCur * 2.55;

    chestOpenCur += (chestOpenTarget - chestOpenCur) * 0.12;
    chest.lidPivot.rotation.x = -chestOpenCur * 1.48;
    if (chestOpenCur > 0.18) {
      chest.rewardFish.visible = true;
      chest.rewardFish.position.y = 0.72 + chestOpenCur * 0.72 + Math.sin(elapsed * 2.8) * 0.08;
      chest.rewardFish.rotation.y = elapsed * (activePhase === 'REWARD_REVEAL' ? 2.1 : 1.15);
    } else {
      chest.rewardFish.visible = false;
    }

    // Verb cue gentle float & pulse
    if (verbSprite.visible) {
      const baseVerbY =
        activePhase === 'FOLLOW_ACTIVE'
          ? pedY + 2.55
          : activePhase === 'PUSH_ACTIVE'
            ? plY + 1.85
            : chY + 2.15;
      verbSprite.position.y = baseVerbY + Math.sin(elapsed * 3.1) * 0.14;
      const pulse = 1 + Math.sin(elapsed * 4.0) * 0.05;
      verbSprite.scale.set(2.35 * pulse, 0.88 * pulse, 1);
    }

    // Next-stone beckon pulse during FOLLOW_ACTIVE
    if (activePhase === 'FOLLOW_ACTIVE' && activeLitStones < trailRunePads.length) {
      const nextPad = trailRunePads[activeLitStones];
      const sPulse = 1 + Math.sin(elapsed * 5.2) * 0.14;
      nextPad.ringMesh.scale.setScalar(sPulse);
    }
    for (let i = 0; i < trailRunePads.length; i++) {
      if (activePhase !== 'FOLLOW_ACTIVE' || i !== activeLitStones) {
        trailRunePads[i].ringMesh.scale.setScalar(1);
      }
    }

    // Pressure plate beckon ring pulse during PUSH_ACTIVE
    if (activePhase === 'PUSH_ACTIVE') {
      plateRing.scale.setScalar(1 + Math.sin(elapsed * 4.6) * 0.14);
    } else {
      plateRing.scale.setScalar(1);
    }

    // Dust burst animation on gate slide open
    if (gateDustElapsedStart >= 0) {
      const age = elapsed - gateDustElapsedStart;
      if (age >= 0 && age < 1.05) {
        const norm = age / 1.05;
        dustMat.opacity = 0.72 * (1 - norm);
        for (let i = 0; i < gateDustPool.length; i++) {
          const p = gateDustPool[i];
          p.mesh.visible = true;
          p.mesh.position.set(p.sx + p.vx * age, p.sy + p.vy * age, p.sz + p.vz * age);
          p.mesh.scale.setScalar(0.65 + norm * 1.15);
        }
      } else if (age >= 1.05) {
        gateDustElapsedStart = -1;
        for (let i = 0; i < gateDustPool.length; i++) gateDustPool[i].mesh.visible = false;
      }
    }

    // Chest glint halo + parabolic coin/fish arc reveal
    if (chestBurstElapsedStart >= 0) {
      const age = elapsed - chestBurstElapsedStart;
      if (age >= 0 && age < 1.35) {
        const glintNorm = Math.min(1, age / 0.85);
        chestGlintMesh.visible = glintNorm < 1;
        if (chestGlintMesh.visible) {
          chestGlintMesh.scale.setScalar(0.45 + glintNorm * 2.1);
          glintMat.opacity = 0.9 * (1 - glintNorm);
        }
        const gravity = 4.6;
        const arcScale = age > 1.05 ? Math.max(0.05, (1.35 - age) / 0.3) : 1;
        for (let i = 0; i < chestArcPool.length; i++) {
          const tok = chestArcPool[i];
          const py = 0.68 + tok.vy * age - 0.5 * gravity * age * age;
          tok.mesh.visible = py > 0.12;
          tok.mesh.position.set(tok.vx * age, Math.max(0.12, py), tok.vz * age);
          tok.mesh.rotation.y = elapsed * 6.5 + i;
          tok.mesh.rotation.x = elapsed * 4.2;
          tok.mesh.scale.setScalar(arcScale);
        }
      } else if (age >= 1.35) {
        chestBurstElapsedStart = -1;
        chestGlintMesh.visible = false;
        for (let i = 0; i < chestArcPool.length; i++) chestArcPool[i].mesh.visible = false;
      }
    }

    // Scroll waterfall sheet & bob foam
    waterfallTex.offset.y = -(elapsed * 0.52) % 1;
    for (let i = 0; i < foamPuffs.length; i++) {
      const f = foamPuffs[i];
      const wave = Math.sin(elapsed * 3.1 + f.phase);
      f.mesh.position.y = f.baseY + wave * 0.08;
      f.mesh.scale.setScalar(0.9 + wave * 0.16);
    }

    // Rotating compass medallion above stump
    compassPivot.position.y = 1.44 + Math.sin(elapsed * 2.4) * 0.08;
    compassPivot.rotation.y = elapsed * (followDone ? 0.55 : 1.25);

    // Torch flicker
    for (let i = 0; i < torchFlames.length; i++) {
      const fl = torchFlames[i];
      const s = 0.88 + Math.sin(elapsed * 9.5 + fl.phase) * 0.2;
      fl.mesh.scale.set(0.95, s, 0.95);
    }
  };

  return {
    group,
    hitMeshes,
    walkableMeshes,
    setProgress,
    setQuestState,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
