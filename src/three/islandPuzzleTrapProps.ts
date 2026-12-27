import * as THREE from 'three';
import type { ArchipelagoIslandSpec } from '../engine/meowlandArchipelagoEngine';
import {
  evaluateIslandTrapState,
  getIslandBounceToys,
  getIslandPuzzleSpec,
  getIslandTrapSpecs,
  type IslandPuzzleRuntimeState,
  type IslandPuzzleSpec,
  type IslandTrapSpec,
} from '../engine/meowlandPuzzlesEngine';
import {
  buildAdventureChestGroup,
  createMossyStonePbrSet,
  createTimberTexture,
  type ArtAssetTracker,
} from './meowlandArtCore';

export interface IslandPuzzleTrapVisuals {
  group: THREE.Group;
  hitMeshes: THREE.Object3D[];
  syncPuzzleState: (state: IslandPuzzleRuntimeState | null) => void;
  update: (elapsedSec: number, reducedMotion: boolean) => void;
  dispose: () => void;
}

function createEnglishPlaqueTexture(
  titleText: string,
  subText: string,
  accentHexCss: string,
  maxAnisotropy: number,
  tracker: ArtAssetTracker
): THREE.Texture {
  if (typeof document === 'undefined') {
    const fallback = new THREE.DataTexture(new Uint8Array([30, 41, 59, 255]), 1, 1);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return tracker.trackTex(fallback);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 96);

    ctx.strokeStyle = accentHexCss;
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 246, 86);

    ctx.fillStyle = '#fde68a';
    ctx.font = '800 18px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(titleText.slice(0, 28), 128, 34);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 14px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(subText.slice(0, 24), 128, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tracker.trackTex(tex);
}

export function buildIslandPuzzleAndTrapVisuals(
  island: ArchipelagoIslandSpec,
  terrainFn: (x: number, z: number) => number,
  maxAnisotropy = 4
): IslandPuzzleTrapVisuals {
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
  group.name = `IslandPuzzlesTraps_${island.id}`;
  const hitMeshes: THREE.Object3D[] = [];

  const stoneSet = createMossyStonePbrSet({
    baseHex: island.climate === 'northern' ? '#b8cde0' : island.climate === 'desert' ? '#e3c38f' : '#b7ad93',
    mortarHex: '#5f594c',
    mossHex: island.climate === 'desert' || island.climate === 'northern' ? '#7a95a8' : '#58944a',
    mossAmount: island.climate === 'desert' || island.climate === 'northern' ? 0.1 : 0.38,
    repeat: [1.5, 1.5],
    seed: 9103 + island.radius,
    anisotropy: maxAnisotropy,
  });
  disposables.push(stoneSet);

  const stoneMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      roughnessMap: stoneSet.roughnessMap,
      bumpMap: stoneSet.bumpMap,
      bumpScale: 0.06,
      roughness: 0.88,
    })
  );
  const timberTex = tracker.trackTex(createTimberTexture('#8c6139', maxAnisotropy, [1, 1]));
  const woodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: timberTex, roughness: 0.8 })
  );
  const darkWoodMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.88 })
  );
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.28, metalness: 0.78 })
  );
  const mirrorDishMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.9,
    })
  );
  const hitMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );

  // =========================================================================
  // 1. DIEGETIC 3D PUZZLE VISUALS
  // =========================================================================
  const puzzleSpec: IslandPuzzleSpec | null = getIslandPuzzleSpec(island.id);
  let latestPuzzleState: IslandPuzzleRuntimeState | null = null;

  interface MirrorVisual {
    yoke: THREE.Group;
    beam: THREE.Mesh;
    beamMat: THREE.MeshBasicMaterial;
    ringMat: THREE.MeshBasicMaterial;
    baseYaw: number;
    targetStep: number;
  }
  const mirrorVisuals: MirrorVisual[] = [];
  let mirrorCenterOrb: THREE.Mesh | null = null;
  let mirrorCenterMat: THREE.MeshStandardMaterial | null = null;

  interface SequenceVisual {
    gemMat: THREE.MeshStandardMaterial;
    ringMat: THREE.MeshBasicMaterial;
    ringMesh: THREE.Mesh;
  }
  const sequenceVisuals: SequenceVisual[] = [];
  let sequenceChest: ReturnType<typeof buildAdventureChestGroup> | null = null;

  let pushCubeGroup: THREE.Group | null = null;
  let pushCubeMat: THREE.MeshStandardMaterial | null = null;
  let pushSocketMat: THREE.MeshBasicMaterial | null = null;
  const plaquePipMats: THREE.MeshStandardMaterial[] = [];

  if (puzzleSpec) {
    const cx = island.center.x;
    const cz = island.center.z;

    // Grounded carved English stone clue monolith with synchronized world progress pips
    const plaqueDx = puzzleSpec.kind === 'push-block'
      ? (puzzleSpec.pushStartDx ?? puzzleSpec.centerDx) - 1.9
      : puzzleSpec.centerDx - 2.05;
    const plaqueDz = puzzleSpec.kind === 'push-block'
      ? (puzzleSpec.pushStartDz ?? puzzleSpec.centerDz) - 1.35
      : puzzleSpec.centerDz - 1.55;
    const plaqueX = cx + plaqueDx;
    const plaqueZ = cz + plaqueDz;
    const plaqueY = terrainFn(plaqueX, plaqueZ) - 0.08;

    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(plaqueX, plaqueY, plaqueZ);
    plaqueGroup.rotation.y = 0.34;

    const plinthBase = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.48, 0.32, 0.62)),
      stoneMat
    );
    plinthBase.position.y = 0.16;
    plinthBase.castShadow = true;
    plinthBase.receiveShadow = true;

    const slabMesh = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.36, 0.78, 0.28)),
      stoneMat
    );
    slabMesh.position.set(0, 0.68, 0);
    slabMesh.rotation.x = -0.18;
    slabMesh.castShadow = true;

    const accentHexCss =
      puzzleSpec.kind === 'mirror-align'
        ? '#38bdf8'
        : puzzleSpec.kind === 'push-block'
          ? '#fbbf24'
          : '#34d399';
    const plaqueTex = createEnglishPlaqueTexture(
      puzzleSpec.plaqueTitle,
      `VERB: ${puzzleSpec.verbCue}`,
      accentHexCss,
      maxAnisotropy,
      tracker
    );
    const faceMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({ map: plaqueTex })
    );
    const facePlate = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(1.24, 0.48)),
      faceMat
    );
    facePlate.position.set(0, 0.72, 0.155);
    facePlate.rotation.x = -0.18;
    plaqueGroup.add(plinthBase, slabMesh, facePlate);

    const pipTotal = puzzleSpec.kind === 'push-block' ? 1 : Math.max(1, puzzleSpec.nodes.length);
    const pipBeadGeo = tracker.trackGeo(new THREE.SphereGeometry(0.085, 8, 6));
    for (let p = 0; p < pipTotal; p++) {
      const pipMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.22,
          roughness: 0.25,
        })
      );
      const pipMesh = new THREE.Mesh(pipBeadGeo, pipMat);
      const offsetX = (p - (pipTotal - 1) * 0.5) * 0.28;
      pipMesh.position.set(offsetX, 1.15, -0.05);
      plaqueGroup.add(pipMesh);
      plaquePipMats.push(pipMat);
    }
    group.add(plaqueGroup);

    if (puzzleSpec.kind === 'mirror-align') {
      const targetX = cx + puzzleSpec.centerDx;
      const targetZ = cz + puzzleSpec.centerDz;
      const targetY = terrainFn(targetX, targetZ) - 0.1;

      const plinth = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.86, 1.05, 1.15, 10)),
        stoneMat
      );
      plinth.position.set(targetX, targetY + 0.57, targetZ);
      plinth.castShadow = true;
      plinth.receiveShadow = true;

      mirrorCenterMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45,
          roughness: 0.22,
          metalness: 0.35,
        })
      );
      mirrorCenterOrb = new THREE.Mesh(
        tracker.trackGeo(new THREE.OctahedronGeometry(0.46, 0)),
        mirrorCenterMat
      );
      mirrorCenterOrb.position.set(targetX, targetY + 1.85, targetZ);
      mirrorCenterOrb.castShadow = true;

      const armillaryRing = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.72, 0.05, 8, 24)),
        brassMat
      );
      armillaryRing.position.set(targetX, targetY + 1.85, targetZ);
      armillaryRing.rotation.x = Math.PI * 0.32;
      group.add(plinth, mirrorCenterOrb, armillaryRing);

      const nodeHitGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.4, 10));
      const ringGeo = tracker.trackGeo(new THREE.RingGeometry(0.72, 0.92, 22));
      ringGeo.rotateX(-Math.PI / 2);

      puzzleSpec.nodes.forEach((node, idx) => {
        const nx = cx + node.dx;
        const nz = cz + node.dz;
        const ny = terrainFn(nx, nz) - 0.1;

        const baseYaw = Math.atan2(targetX - nx, targetZ - nz);
        const beamLen = Math.max(4.5, Math.hypot(targetX - nx, targetZ - nz));

        const ped = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.46, 0.58, 0.95, 8)),
          stoneMat
        );
        ped.position.set(nx, ny + 0.47, nz);
        ped.castShadow = true;

        const yoke = new THREE.Group();
        yoke.position.set(nx, ny + 1.32, nz);

        const frame = new THREE.Mesh(
          tracker.trackGeo(new THREE.TorusGeometry(0.42, 0.06, 7, 18)),
          brassMat
        );
        const dish = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 16)),
          mirrorDishMat
        );
        dish.rotation.x = Math.PI / 2;

        const beamMat = tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        const beamGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.16, beamLen, 8));
        beamGeo.rotateX(Math.PI / 2);
        beamGeo.translate(0, 0, beamLen * 0.5);
        const beam = new THREE.Mesh(beamGeo, beamMat);

        yoke.add(frame, dish, beam);

        const ringMat = tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.6,
            side: THREE.DoubleSide,
          })
        );
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.set(nx, ny + 0.14, nz);

        const nodeLabel = puzzleSpec.nodeCueLabels[idx] ?? `MIRROR ${idx + 1}`;
        const nodeTex = createEnglishPlaqueTexture(nodeLabel, 'ROTATE', '#38bdf8', maxAnisotropy, tracker);
        const nodePlate = new THREE.Mesh(
          tracker.trackGeo(new THREE.PlaneGeometry(0.76, 0.28)),
          tracker.trackMat(new THREE.MeshBasicMaterial({ map: nodeTex }))
        );
        nodePlate.position.set(nx, ny + 0.56, nz - 0.5);
        nodePlate.rotation.y = Math.PI;

        const hit = new THREE.Mesh(nodeHitGeo, hitMat);
        hit.position.set(nx, ny + 1.2, nz);
        hit.userData.islandPuzzleId = puzzleSpec.id;
        hit.userData.puzzleNodeIndex = idx;
        hitMeshes.push(hit);

        group.add(ped, yoke, ring, nodePlate, hit);
        mirrorVisuals.push({
          yoke,
          beam,
          beamMat,
          ringMat,
          baseYaw,
          targetStep: node.targetStep ?? 0,
        });
      });
    } else if (puzzleSpec.kind === 'sequence-stones') {
      const targetX = cx + puzzleSpec.centerDx;
      const targetZ = cz + puzzleSpec.centerDz;
      const targetY = terrainFn(targetX, targetZ) - 0.06;

      const glowFishMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.4,
          roughness: 0.22,
        })
      );
      sequenceChest = buildAdventureChestGroup(0.95, woodMat, brassMat, glowFishMat, tracker);
      sequenceChest.group.position.set(targetX, targetY, targetZ);
      group.add(sequenceChest.group);

      const nodeHitGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10));
      const ringGeo = tracker.trackGeo(new THREE.RingGeometry(0.68, 0.88, 22));
      ringGeo.rotateX(-Math.PI / 2);
      const pipGeo = tracker.trackGeo(new THREE.SphereGeometry(0.08, 7, 6));

      puzzleSpec.nodes.forEach((node, idx) => {
        const nx = cx + node.dx;
        const nz = cz + node.dz;
        const ny = terrainFn(nx, nz) - 0.08;

        const base = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.72, 8)),
          stoneMat
        );
        base.position.set(nx, ny + 0.36, nz);
        base.castShadow = true;

        const gemMat = tracker.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.25,
            roughness: 0.26,
          })
        );
        const lantern = new THREE.Mesh(
          tracker.trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
          gemMat
        );
        lantern.position.set(nx, ny + 1.02, nz);

        // Diegetic numbered pips (1..4) around top collar so order is clear in 3D
        const pipCount = idx + 1;
        for (let p = 0; p < pipCount; p++) {
          const offsetX = (p - (pipCount - 1) * 0.5) * 0.2;
          const pip = new THREE.Mesh(pipGeo, gemMat);
          pip.position.set(nx + offsetX, ny + 0.74, nz - 0.32);
          group.add(pip);
        }

        const ringMat = tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.position.set(nx, ny + 0.12, nz);

        const nodeLabel = puzzleSpec.nodeCueLabels[idx] ?? `${idx + 1}. STONE`;
        const nodeTex = createEnglishPlaqueTexture(nodeLabel, puzzleSpec.verbCue, '#34d399', maxAnisotropy, tracker);
        const nodePlate = new THREE.Mesh(
          tracker.trackGeo(new THREE.PlaneGeometry(0.76, 0.28)),
          tracker.trackMat(new THREE.MeshBasicMaterial({ map: nodeTex }))
        );
        nodePlate.position.set(nx, ny + 0.42, nz - 0.48);
        nodePlate.rotation.y = Math.PI;

        const hit = new THREE.Mesh(nodeHitGeo, hitMat);
        hit.position.set(nx, ny + 1.0, nz);
        hit.userData.islandPuzzleId = puzzleSpec.id;
        hit.userData.puzzleNodeIndex = idx;
        hitMeshes.push(hit);

        group.add(base, lantern, ringMesh, nodePlate, hit);
        sequenceVisuals.push({ gemMat, ringMat, ringMesh });
      });
    } else if (puzzleSpec.kind === 'push-block') {
      const startX = cx + (puzzleSpec.pushStartDx ?? 0);
      const startZ = cz + (puzzleSpec.pushStartDz ?? 0);
      const targetX = cx + (puzzleSpec.pushTargetDx ?? puzzleSpec.centerDx);
      const targetZ = cz + (puzzleSpec.pushTargetDz ?? puzzleSpec.centerDz);
      const targetY = terrainFn(targetX, targetZ);

      // Stone runway track from start to target socket
      const trackLen = Math.max(2, Math.hypot(targetX - startX, targetZ - startZ));
      const trackMidX = (startX + targetX) * 0.5;
      const trackMidZ = (startZ + targetZ) * 0.5;
      const trackY = terrainFn(trackMidX, trackMidZ);
      const runner = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.12, trackLen + 0.8)),
        stoneMat
      );
      runner.position.set(trackMidX, trackY + 0.04, trackMidZ);
      runner.rotation.y = Math.atan2(targetX - startX, targetZ - startZ);
      runner.receiveShadow = true;
      group.add(runner);

      // Target floor rune socket
      const socketRingGeo = tracker.trackGeo(new THREE.RingGeometry(0.75, 1.05, 24));
      socketRingGeo.rotateX(-Math.PI / 2);
      pushSocketMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      const socketRing = new THREE.Mesh(socketRingGeo, pushSocketMat);
      socketRing.position.set(targetX, targetY + 0.08, targetZ);
      group.add(socketRing);

      // Pushable carved Rune Cube
      pushCubeGroup = new THREE.Group();
      pushCubeMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x67e8f9,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.2,
        })
      );
      const cubeShell = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(1.06, 0.96, 1.06)),
        stoneMat
      );
      cubeShell.position.y = 0.48;
      cubeShell.castShadow = true;
      cubeShell.receiveShadow = true;

      const runeCore = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.66, 0.14, 0.66)),
        pushCubeMat
      );
      runeCore.position.y = 0.98;

      const hit = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(1.4, 1.4, 1.4)),
        hitMat
      );
      hit.position.y = 0.7;
      hit.userData.islandPuzzleId = puzzleSpec.id;
      hit.userData.puzzleNodeIndex = 0;
      hitMeshes.push(hit);

      pushCubeGroup.add(cubeShell, runeCore, hit);
      pushCubeGroup.position.set(startX, terrainFn(startX, startZ) - 0.04, startZ);
      group.add(pushCubeGroup);
    }
  }

  // =========================================================================
  // 2. TELEGRAPHED PERIODIC TRAP VISUALS
  // =========================================================================
  interface TrapVisualRuntime {
    spec: IslandTrapSpec;
    pendulumArm?: THREE.Group;
    dangerRingMat?: THREE.MeshBasicMaterial;
    geyserPlume?: THREE.Mesh;
    geyserMat?: THREE.MeshStandardMaterial;
    spikesGroup?: THREE.Group;
    spikeTrimMat?: THREE.MeshBasicMaterial;
    boulderMesh?: THREE.Mesh;
    boulderWarnMat?: THREE.MeshBasicMaterial;
  }

  const trapVisuals: TrapVisualRuntime[] = [];
  const trapSpecs = getIslandTrapSpecs(island.id);
  const basaltMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
  );
  const ironMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.68 })
  );

  for (const trap of trapSpecs) {
    const bx = island.center.x + trap.dx;
    const bz = island.center.z + trap.dz;
    const by = terrainFn(bx, bz) - 0.08;

    if (trap.kind === 'pendulum-log') {
      const gantry = new THREE.Group();
      gantry.position.set(bx, by, bz);

      // Timber A-frame supports outside hit sweep
      for (const sz of [-1.45, 1.45]) {
        const legL = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.7, 7)),
          darkWoodMat
        );
        legL.position.set(-1.1, 1.75, sz);
        legL.rotation.z = -0.3;
        legL.castShadow = true;

        const legR = new THREE.Mesh(
          tracker.trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 3.7, 7)),
          darkWoodMat
        );
        legR.position.set(1.1, 1.75, sz);
        legR.rotation.z = 0.3;
        legR.castShadow = true;
        gantry.add(legL, legR);
      }

      const axleBeam = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 3.3, 8)),
        woodMat
      );
      axleBeam.rotation.x = Math.PI / 2;
      axleBeam.position.y = 3.25;
      gantry.add(axleBeam);

      const armPivot = new THREE.Group();
      armPivot.position.y = 3.25;
      const rod = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 7)),
        ironMat
      );
      rod.position.y = -1.22;
      const log = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 2.2, 10)),
        woodMat
      );
      log.rotation.x = Math.PI / 2;
      log.position.y = -2.45;
      log.castShadow = true;
      const bandA = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 10)),
        ironMat
      );
      bandA.rotation.x = Math.PI / 2;
      bandA.position.set(0, -2.45, -0.7);
      const bandB = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.4, 0.4, 0.2, 10)),
        ironMat
      );
      bandB.rotation.x = Math.PI / 2;
      bandB.position.set(0, -2.45, 0.7);
      armPivot.add(rod, log, bandA, bandB);
      gantry.add(armPivot);

      const ringGeo = tracker.trackGeo(new THREE.RingGeometry(1.15, trap.radius, 24));
      ringGeo.rotateX(-Math.PI / 2);
      const dangerRingMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const dangerRing = new THREE.Mesh(ringGeo, dangerRingMat);
      dangerRing.position.set(0, 0.14, 0);
      gantry.add(dangerRing);

      group.add(gantry);
      trapVisuals.push({ spec: trap, pendulumArm: armPivot, dangerRingMat });
    } else if (trap.kind === 'geyser-vent') {
      const vent = new THREE.Group();
      vent.position.set(bx, by, bz);

      const caldera = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(1.18, 0.34, 7, 16)),
        basaltMat
      );
      caldera.rotation.x = Math.PI / 2;
      caldera.position.y = 0.22;
      caldera.castShadow = true;

      const ringGeo = tracker.trackGeo(new THREE.RingGeometry(1.35, trap.radius, 24));
      ringGeo.rotateX(-Math.PI / 2);
      const dangerRingMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const dangerRing = new THREE.Mesh(ringGeo, dangerRingMat);
      dangerRing.position.y = 0.12;

      const geyserMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.78,
          roughness: 0.2,
        })
      );
      const plumeGeo = tracker.trackGeo(new THREE.ConeGeometry(0.72, 3.6, 12));
      plumeGeo.translate(0, 1.8, 0);
      const geyserPlume = new THREE.Mesh(plumeGeo, geyserMat);
      geyserPlume.scale.set(0.65, 0.08, 0.65);

      vent.add(caldera, dangerRing, geyserPlume);
      group.add(vent);
      trapVisuals.push({ spec: trap, dangerRingMat, geyserPlume, geyserMat });
    } else if (trap.kind === 'spike-tiles') {
      const pad = new THREE.Group();
      pad.position.set(bx, by, bz);

      const frame = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(trap.radius * 1.68, 0.24, trap.radius * 1.68)),
        stoneMat
      );
      frame.position.y = 0.12;
      frame.receiveShadow = true;

      const spikeTrimMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        })
      );
      const trim = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(trap.radius * 1.76, 0.1, trap.radius * 1.76)),
        spikeTrimMat
      );
      trim.position.y = 0.22;

      const spikesGroup = new THREE.Group();
      const spikeGeo = tracker.trackGeo(new THREE.ConeGeometry(0.18, 1.05, 6));
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          const sp = new THREE.Mesh(spikeGeo, ironMat);
          sp.position.set(gx * 0.72, 0.42, gz * 0.72);
          sp.castShadow = true;
          spikesGroup.add(sp);
        }
      }
      spikesGroup.position.y = -0.58;

      pad.add(frame, trim, spikesGroup);
      group.add(pad);
      trapVisuals.push({ spec: trap, spikesGroup, spikeTrimMat });
    } else if (trap.kind === 'rolling-boulder') {
      const ex = island.center.x + (trap.endDx ?? trap.dx);
      const ez = island.center.z + (trap.endDz ?? trap.dz + 9);
      const ey = terrainFn(ex, ez) - 0.08;
      const chuteLen = Math.max(4, Math.hypot(ex - bx, ez - bz));
      const midX = (bx + ex) * 0.5;
      const midZ = (bz + ez) * 0.5;
      const midY = terrainFn(midX, midZ);
      const yaw = Math.atan2(ex - bx, ez - bz);

      const ramp = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(2.6, 0.16, chuteLen + 1.4)),
        basaltMat
      );
      ramp.position.set(midX, midY + 0.02, midZ);
      ramp.rotation.y = yaw;
      ramp.rotation.x = Math.atan2(by - ey, chuteLen);
      ramp.receiveShadow = true;
      group.add(ramp);

      const boulderWarnMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.4 })
      );
      const warnPost = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.32, 8, 6)),
        boulderWarnMat
      );
      warnPost.position.set(bx - 1.35, by + 1.4, bz);
      group.add(warnPost);

      const boulderMesh = new THREE.Mesh(
        tracker.trackGeo(new THREE.DodecahedronGeometry(0.88, 1)),
        stoneMat
      );
      boulderMesh.position.set(bx, by + 0.85, bz);
      boulderMesh.castShadow = true;
      group.add(boulderMesh);

      trapVisuals.push({ spec: trap, boulderMesh, boulderWarnMat });
    }
  }

  // =========================================================================
  // 2b. VERTICALITY SHORTCUT BOUNCE TOYS (Mushrooms & Thermal Updraft Pads)
  // =========================================================================
  const bounceToySpecs = getIslandBounceToys(island.id);
  const bounceRings: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  for (let i = 0; i < bounceToySpecs.length; i++) {
    const toy = bounceToySpecs[i];
    const ty = terrainFn(toy.x, toy.z);
    const bGroup = new THREE.Group();
    bGroup.position.set(toy.x, ty, toy.z);
    if (toy.kind === 'mushroom') {
      const stem = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.28, 0.38, 0.42, 12)),
        tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }))
      );
      stem.position.y = 0.21;
      const cap = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.86, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        tracker.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0xe11d48,
            emissiveIntensity: 0.22,
            roughness: 0.45,
          })
        )
      );
      cap.scale.set(1.0, 0.65, 1.0);
      cap.position.y = 0.34;
      cap.castShadow = true;
      const spotMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfffbeb,
          emissive: 0xfef3c7,
          emissiveIntensity: 0.3,
          roughness: 0.4,
        })
      );
      const spotGeo = tracker.trackGeo(new THREE.SphereGeometry(0.14, 8, 6));
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        const spot = new THREE.Mesh(spotGeo, spotMat);
        spot.scale.set(1, 0.55, 1);
        spot.position.set(Math.cos(ang) * 0.48, 0.68, Math.sin(ang) * 0.48);
        bGroup.add(spot);
      }
      const glowRingGeo = tracker.trackGeo(new THREE.RingGeometry(0.86, 1.08, 24));
      glowRingGeo.rotateX(-Math.PI / 2);
      const glowRing = new THREE.Mesh(
        glowRingGeo,
        tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfbbf24,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          })
        )
      );
      glowRing.position.y = 0.1;
      bounceRings.push({ mesh: glowRing, baseY: 0.1, phase: i * 1.1 });
      bGroup.add(stem, cap, glowRing);
    } else {
      const ventRing = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.95, 0.18, 8, 20)),
        stoneMat
      );
      ventRing.rotation.x = Math.PI / 2;
      ventRing.position.y = 0.12;
      ventRing.castShadow = true;
      const coreDisc = new THREE.Mesh(
        tracker.trackGeo(new THREE.CircleGeometry(0.82, 20)),
        tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        )
      );
      coreDisc.rotation.x = -Math.PI / 2;
      coreDisc.position.y = 0.14;
      const windRing = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.72, 0.055, 8, 24)),
        tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x7dd3fc,
            transparent: true,
            opacity: 0.72,
          })
        )
      );
      windRing.rotation.x = Math.PI / 2;
      windRing.position.y = 0.48;
      bounceRings.push({ mesh: windRing, baseY: 0.48, phase: i * 1.3 });
      bGroup.add(ventRing, coreDisc, windRing);
    }
    group.add(bGroup);
  }

  // =========================================================================
  // 3. STATE SYNC & ALLOCATION-FREE TICK UPDATE
  // =========================================================================
  const syncPuzzleState = (state: IslandPuzzleRuntimeState | null) => {
    latestPuzzleState = state;
    if (!puzzleSpec || !state) return;

    if (puzzleSpec.kind === 'mirror-align') {
      mirrorVisuals.forEach((mv, idx) => {
        const step = state.mirrorSteps[idx] ?? 0;
        const aligned = step === mv.targetStep;
        mv.yoke.rotation.y = mv.baseYaw + step * (Math.PI * 0.5);
        mv.beamMat.color.setHex(aligned || state.solved ? 0xfbbf24 : 0x38bdf8);
        mv.beamMat.opacity = state.solved ? 0.65 : aligned ? 0.52 : 0.25;
        mv.ringMat.color.setHex(aligned || state.solved ? 0x10b981 : 0x38bdf8);
      });
      if (mirrorCenterMat) {
        mirrorCenterMat.color.setHex(state.solved ? 0xfbbf24 : 0x38bdf8);
        mirrorCenterMat.emissive.setHex(state.solved ? 0xf59e0b : 0x0284c7);
        mirrorCenterMat.emissiveIntensity = state.solved ? 1.55 : 0.45;
      }
    } else if (puzzleSpec.kind === 'sequence-stones') {
      sequenceVisuals.forEach((sv, idx) => {
        const lit = idx < state.litCount || state.solved;
        sv.gemMat.color.setHex(lit ? 0x34d399 : 0x94a3b8);
        sv.gemMat.emissive.setHex(lit ? 0x10b981 : 0xf59e0b);
        sv.gemMat.emissiveIntensity = lit ? 1.35 : 0.25;
        sv.ringMat.color.setHex(lit ? 0x10b981 : 0xfbbf24);
        sv.ringMat.opacity = lit ? 0.85 : 0.42;
      });
      if (sequenceChest) {
        sequenceChest.lidPivot.rotation.x = state.solved ? -1.15 : 0;
        sequenceChest.rewardFish.visible = state.solved;
      }
    } else if (puzzleSpec.kind === 'push-block' && pushCubeGroup) {
      const wx = island.center.x + state.blockDx;
      const wz = island.center.z + state.blockDz;
      const wy = terrainFn(wx, wz) - 0.04;
      pushCubeGroup.position.set(wx, wy, wz);
      if (pushCubeMat) {
        pushCubeMat.color.setHex(state.solved ? 0x34d399 : 0x67e8f9);
        pushCubeMat.emissive.setHex(state.solved ? 0x10b981 : 0x0ea5e9);
        pushCubeMat.emissiveIntensity = state.solved ? 1.45 : 0.55;
      }
      if (pushSocketMat) {
        pushSocketMat.color.setHex(state.solved ? 0x10b981 : 0x38bdf8);
      }
    }

    for (let i = 0; i < plaquePipMats.length; i++) {
      const pipMat = plaquePipMats[i];
      let lit = state.solved;
      if (!lit && puzzleSpec.kind === 'mirror-align') {
        const mv = mirrorVisuals[i];
        lit = mv ? (state.mirrorSteps[i] ?? 0) === mv.targetStep : false;
      } else if (!lit && puzzleSpec.kind === 'sequence-stones') {
        lit = i < state.litCount;
      }
      pipMat.color.setHex(lit ? 0x34d399 : 0x64748b);
      pipMat.emissive.setHex(lit ? 0x10b981 : 0xf59e0b);
      pipMat.emissiveIntensity = lit ? 1.45 : 0.25;
    }
  };

  const update = (elapsedSec: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      if (mirrorCenterOrb) {
        mirrorCenterOrb.rotation.y = elapsedSec * (latestPuzzleState?.solved ? 1.6 : 0.65);
      }
      if (sequenceChest && latestPuzzleState?.solved) {
        sequenceChest.rewardFish.position.y = 0.88 + Math.sin(elapsedSec * 3.1) * 0.1;
        sequenceChest.rewardFish.rotation.y = elapsedSec * 1.8;
      }
      for (let i = 0; i < bounceRings.length; i++) {
        const br = bounceRings[i];
        br.mesh.position.y = br.baseY + Math.sin(elapsedSec * 3.2 + br.phase) * 0.12;
        br.mesh.scale.setScalar(0.95 + Math.sin(elapsedSec * 2.6 + br.phase) * 0.08);
      }
    }

    for (let i = 0; i < trapVisuals.length; i++) {
      const tv = trapVisuals[i];
      const st = evaluateIslandTrapState(tv.spec, elapsedSec, reducedMotion);

      if (tv.pendulumArm) {
        tv.pendulumArm.rotation.z = st.swingAngleRad;
      }
      if (tv.dangerRingMat) {
        if (st.phase === 'active') {
          tv.dangerRingMat.color.setHex(0xef4444);
          tv.dangerRingMat.opacity = 0.72;
        } else if (st.phase === 'telegraph') {
          tv.dangerRingMat.color.setHex(0xf59e0b);
          tv.dangerRingMat.opacity = 0.45 + st.telegraphIntensity * 0.35;
        } else {
          tv.dangerRingMat.color.setHex(0xf59e0b);
          tv.dangerRingMat.opacity = 0.18;
        }
      }
      if (tv.geyserPlume && tv.geyserMat) {
        if (st.phase === 'active') {
          tv.geyserPlume.scale.set(0.92, 0.25 + st.activeIntensity * 0.95, 0.92);
          tv.geyserMat.opacity = 0.82;
        } else if (st.phase === 'telegraph') {
          tv.geyserPlume.scale.set(0.75, 0.14 + st.telegraphIntensity * 0.14, 0.75);
          tv.geyserMat.opacity = 0.55;
        } else {
          tv.geyserPlume.scale.set(0.6, 0.06, 0.6);
          tv.geyserMat.opacity = 0.28;
        }
      }
      if (tv.spikesGroup && tv.spikeTrimMat) {
        if (st.phase === 'active') {
          tv.spikesGroup.position.y = -0.58 + st.activeIntensity * 0.68;
          tv.spikeTrimMat.color.setHex(0xef4444);
          tv.spikeTrimMat.opacity = 0.88;
        } else if (st.phase === 'telegraph') {
          tv.spikesGroup.position.y = -0.52 + st.telegraphIntensity * 0.16;
          tv.spikeTrimMat.color.setHex(0xf59e0b);
          tv.spikeTrimMat.opacity = 0.45 + st.telegraphIntensity * 0.4;
        } else {
          tv.spikesGroup.position.y = -0.58;
          tv.spikeTrimMat.color.setHex(0xf59e0b);
          tv.spikeTrimMat.opacity = 0.24;
        }
      }
      if (tv.boulderMesh && tv.boulderWarnMat) {
        tv.boulderMesh.position.set(st.worldX, st.worldY, st.worldZ);
        if (st.phase === 'active' && !reducedMotion) {
          tv.boulderMesh.rotation.x = elapsedSec * 5.2;
        }
        tv.boulderWarnMat.color.setHex(
          st.phase === 'active' ? 0xef4444 : st.phase === 'telegraph' ? 0xf59e0b : 0x64748b
        );
        tv.boulderWarnMat.opacity = st.phase === 'idle' ? 0.25 : 0.85;
      }
    }
  };

  return {
    group,
    hitMeshes,
    syncPuzzleState,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
