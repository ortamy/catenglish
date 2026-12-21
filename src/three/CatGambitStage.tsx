import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import {
  computeVaultFillRatio,
  GambitPhase,
  GambitScarId,
  getGambitHazardTier,
} from '../engine/catGambitEngine';
import { CatOutfitId, CatPersonaId, SceneSpec } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { buildDioramaProps } from './dioramaProps';
import { resolveCompanionPoses, resolveStageMotion } from './sceneMotion';
import { StaticSceneFallback } from './StaticSceneFallback';

interface CatGambitStageProps {
  scene: SceneSpec;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  phase: GambitPhase;
  hazardMeter: number;
  multiplier: number;
  combo: number;
  unbankedCoins?: number;
  round?: number;
  appliedScars: GambitScarId[];
  reactionNonce: number;
  reactionType: 'happy' | 'oops' | 'synergy' | 'scar';
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  hideControls?: boolean;
  onCatTap?: () => void;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const _targetPos = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _pointer = new THREE.Vector2();

export const CatGambitStage: React.FC<CatGambitStageProps> = ({
  scene: sceneSpec,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  phase,
  hazardMeter,
  multiplier,
  combo,
  unbankedCoins = 0,
  round = 1,
  appliedScars,
  reactionNonce,
  reactionType,
  reducedMotion = false,
  staticSceneMode = false,
  hideControls = false,
  onCatTap,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [isFullscreen]);

  const stateRef = useRef({
    sceneSpec,
    catPersona,
    equippedOutfits,
    professorAccessories,
    phase,
    hazardMeter,
    multiplier,
    combo,
    unbankedCoins,
    round,
    appliedScars,
    reducedMotion,
    onCatTap,
    lastSceneKey: '',
    actionTimer: reducedMotion ? 99 : 0,
    hopTimer: 0,
    oopsTimer: 0,
    pulseTimer: 0,
    lastReactionNonce: reactionNonce,
    reactionType,
    cameraResetRequested: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    const nextSceneKey = JSON.stringify({
      sceneId: sceneSpec.sceneId,
      action: sceneSpec.action,
      mood: sceneSpec.mood,
      propItem: sceneSpec.propItem,
      boxSize: sceneSpec.boxSize,
      characterCount: sceneSpec.characterCount,
    });
    if (s.lastSceneKey !== nextSceneKey) {
      s.lastSceneKey = nextSceneKey;
      s.actionTimer = reducedMotion ? 99 : 0;
    }
    if (reactionNonce !== s.lastReactionNonce) {
      s.lastReactionNonce = reactionNonce;
      s.reactionType = reactionType;
      if (!reducedMotion) {
        if (reactionType === 'oops') {
          s.oopsTimer = 0.65;
        } else {
          s.hopTimer = 0.72;
          s.pulseTimer = reactionType === 'synergy' || reactionType === 'scar' ? 1.0 : 0.45;
        }
      }
    }
    s.sceneSpec = sceneSpec;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.professorAccessories = professorAccessories;
    s.phase = phase;
    s.hazardMeter = hazardMeter;
    s.multiplier = multiplier;
    s.combo = combo;
    s.unbankedCoins = unbankedCoins;
    s.round = round;
    s.appliedScars = appliedScars;
    s.reducedMotion = reducedMotion;
    s.onCatTap = onCatTap;
  }, [
    sceneSpec,
    catPersona,
    equippedOutfits,
    professorAccessories,
    phase,
    hazardMeter,
    multiplier,
    combo,
    unbankedCoins,
    round,
    appliedScars,
    reactionNonce,
    reactionType,
    reducedMotion,
    onCatTap,
  ]);

  useEffect(() => {
    if (staticSceneMode) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
        preserveDrawingBuffer: isSoftwareGl,
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    const bgColor = new THREE.Color(0xf3f7f4);
    threeScene.background = bgColor;
    threeScene.fog = new THREE.Fog(0xf3f7f4, 8.2, 18.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRoom = new RoomEnvironment();
    const envTex = pmrem.fromScene(envRoom, 0.04).texture;
    threeScene.environment = envTex;
    threeScene.environmentIntensity = 0.65;
    envRoom.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.1, 45);
    camera.position.set(2.35, 2.25, 3.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.3;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 0.85, 0);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xe7e5e4, 0.95);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(3.8, 6.0, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.72);
    rimLight.position.set(-4.0, 3.6, -3.5);
    threeScene.add(rimLight);

    const vaultLight = new THREE.PointLight(0xfbbf24, 0.85, 6.5, 1.8);
    vaultLight.position.set(-2.55, 1.65, -1.35);
    threeScene.add(vaultLight);

    // Track arena geometries and materials for deterministic disposal
    const arenaGeos: THREE.BufferGeometry[] = [];
    const arenaMats: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      arenaGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      arenaMats.push(m);
      return m;
    };

    const FLOOR_Y = -0.18;
    const floorGeo = trackGeo(new THREE.CircleGeometry(18, 48));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6efe9,
        roughness: 0.94,
        metalness: 0.0,
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = FLOOR_Y;
    floor.receiveShadow = true;
    threeScene.add(floor);

    // Stepped Circular Slotbound Dais (top flush at y = 0.0 so cats/diorama sit grounded)
    const daisBaseMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd3dfd8, roughness: 0.78, metalness: 0.08 })
    );
    const daisTopMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf7faf8, roughness: 0.56, metalness: 0.06 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.34, metalness: 0.78 })
    );
    const stoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5d0, roughness: 0.74, metalness: 0.06 })
    );
    const slateMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.52 })
    );
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.72, metalness: 0.05 })
    );

    const daisBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.68, 2.86, 0.1, 48)), daisBaseMat);
    daisBase.position.y = FLOOR_Y + 0.05;
    daisBase.receiveShadow = true;
    daisBase.castShadow = !isSoftwareGl;

    const daisTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.26, 2.38, 0.08, 48)), daisTopMat);
    daisTop.position.y = -0.04;
    daisTop.receiveShadow = true;
    daisTop.castShadow = !isSoftwareGl;

    const daisBrassRim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.15, 2.24, 48)), brassMat);
    daisBrassRim.rotation.x = -Math.PI / 2;
    daisBrassRim.position.y = 0.008;

    const compassTicks = new THREE.Group();
    const tickGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.012, 0.18));
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, brassMat);
      tick.position.set(Math.sin(ang) * 1.76, 0.009, Math.cos(ang) * 1.76);
      tick.rotation.y = ang;
      compassTicks.add(tick);
    }

    // Fluted Background Colonnade + Arch Lintels + Hazard-Reactive Lanterns
    const colonnadeGroup = new THREE.Group();
    const plinthGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.24, 0.68));
    const shaftGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.25, 3.05, 10));
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 12));
    const capGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.22, 0.68));
    const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.16, 6));
    const lanternCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
    const lanternChainGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6));

    const lanternMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.35,
        roughness: 0.22,
        metalness: 0.1,
      })
    );
    const lanternCores: THREE.Mesh[] = [];
    const pillarPositions: THREE.Vector3[] = [];
    const pillarAngles = [
      Math.PI * 1.98,
      Math.PI * 1.74,
      Math.PI * 1.5,
      Math.PI * 1.26,
      Math.PI * 1.02,
      Math.PI * 0.82,
    ];
    for (let i = 0; i < pillarAngles.length; i++) {
      const ang = pillarAngles[i];
      const px = Math.cos(ang) * 4.75;
      const pz = Math.sin(ang) * 4.15;
      pillarPositions.push(new THREE.Vector3(px, FLOOR_Y + 3.42, pz));

      const pillar = new THREE.Group();
      pillar.position.set(px, FLOOR_Y, pz);
      pillar.lookAt(0, FLOOR_Y, 0);

      const plinth = new THREE.Mesh(plinthGeo, stoneMat);
      plinth.position.y = 0.12;
      plinth.castShadow = !isSoftwareGl;
      plinth.receiveShadow = true;

      const shaft = new THREE.Mesh(shaftGeo, stoneMat);
      shaft.position.y = 0.24 + 1.525;
      shaft.castShadow = !isSoftwareGl;
      shaft.receiveShadow = true;

      const lowCollar = new THREE.Mesh(collarGeo, brassMat);
      lowCollar.position.y = 0.29;
      const highCollar = new THREE.Mesh(collarGeo, brassMat);
      highCollar.position.y = 3.24;

      const cap = new THREE.Mesh(capGeo, stoneMat);
      cap.position.y = 3.4;
      cap.castShadow = !isSoftwareGl;

      // Hanging glowing lantern bracket mounted inward toward arena
      const chain = new THREE.Mesh(lanternChainGeo, brassMat);
      chain.position.set(0, 2.75, 0.42);
      const lCap = new THREE.Mesh(lanternCapGeo, brassMat);
      lCap.position.set(0, 2.6, 0.42);
      const lCore = new THREE.Mesh(lanternCoreGeo, lanternMat);
      lCore.position.set(0, 2.42, 0.42);
      lanternCores.push(lCore);

      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.48)), brassMat);
      arm.position.set(0, 2.92, 0.24);

      pillar.add(plinth, shaft, lowCollar, highCollar, cap, arm, chain, lCap, lCore);
      colonnadeGroup.add(pillar);
    }

    // Lintel arch beams bridging adjacent columns
    for (let i = 0; i < pillarPositions.length - 1; i++) {
      const a = pillarPositions[i];
      const b = pillarPositions[i + 1];
      const dist = a.distanceTo(b);
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dist, 0.26, 0.36)), stoneMat);
      beam.position.copy(a).lerp(b, 0.5);
      beam.position.y += 0.14;
      beam.lookAt(b.x, beam.position.y, b.z);
      beam.rotateY(Math.PI / 2);
      beam.castShadow = !isSoftwareGl;
      colonnadeGroup.add(beam);

      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dist, 0.06, 0.4)), brassMat);
      trim.position.copy(beam.position);
      trim.position.y -= 0.12;
      trim.rotation.copy(beam.rotation);
      colonnadeGroup.add(trim);

      // Low curved sanctuary balustrade wall segment linking adjacent plinths
      const lowWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(dist, 0.68, 0.24)),
        stoneMat
      );
      lowWall.position.copy(a).lerp(b, 0.5);
      lowWall.position.y = FLOOR_Y + 0.34;
      lowWall.lookAt(b.x, lowWall.position.y, b.z);
      lowWall.rotateY(Math.PI / 2);
      lowWall.castShadow = !isSoftwareGl;
      lowWall.receiveShadow = true;
      colonnadeGroup.add(lowWall);

      const coping = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(dist + 0.06, 0.08, 0.3)),
        daisBaseMat
      );
      coping.position.copy(lowWall.position);
      coping.position.y = FLOOR_Y + 0.72;
      coping.rotation.copy(lowWall.rotation);
      colonnadeGroup.add(coping);
    }

    // Woven Inlay Arena Carpet + Contact Shadow under Hero Cat
    const carpetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f766e,
        roughness: 0.92,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const carpetTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd4a64a,
        roughness: 0.58,
        metalness: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const carpetDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.36, 40)), carpetMat);
    carpetDisc.rotation.x = -Math.PI / 2;
    carpetDisc.position.y = 0.004;
    carpetDisc.receiveShadow = true;
    const carpetRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.24, 1.32, 40)), carpetTrimMat);
    carpetRing.rotation.x = -Math.PI / 2;
    carpetRing.position.y = 0.006;

    const contactShadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    const contactShadow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.56, 24)),
      contactShadowMat
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.011;

    // Overhead Pennant Garland linking colonnade arches (tints with active Pact Scars)
    const pennantMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.68,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    );
    const pennantGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.24, 3));
    const garlandGroup = new THREE.Group();
    for (let i = 0; i < pillarPositions.length - 1; i++) {
      const a = pillarPositions[i];
      const b = pillarPositions[i + 1];
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const flag = new THREE.Mesh(pennantGeo, pennantMat);
        flag.position.copy(a).lerp(b, t);
        flag.position.y -= 0.14 + Math.sin(t * Math.PI) * 0.18;
        flag.rotation.z = Math.PI;
        garlandGroup.add(flag);
      }
    }

    // Twin Hazard-Reactive Corner Braziers flanking the front edge of the dais
    const brazierFlames: THREE.Mesh[] = [];
    const brazierPositions = [
      [-2.12, FLOOR_Y, 1.38],
      [2.12, FLOOR_Y, 1.38],
    ] as const;
    const brazierGroup = new THREE.Group();
    const bFlameOuterGeo = trackGeo(new THREE.OctahedronGeometry(0.15, 0));
    const bBowlGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.15, 0.18, 12));
    const bStemGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.11, 0.56, 10));
    const bBaseGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.24, 0.1, 12));
    for (const [bx, by, bz] of brazierPositions) {
      const unit = new THREE.Group();
      unit.position.set(bx, by, bz);
      const base = new THREE.Mesh(bBaseGeo, slateMat);
      base.position.y = 0.05;
      base.castShadow = !isSoftwareGl;
      const stem = new THREE.Mesh(bStemGeo, slateMat);
      stem.position.y = 0.36;
      const bowl = new THREE.Mesh(bBowlGeo, brassMat);
      bowl.position.y = 0.72;
      bowl.castShadow = !isSoftwareGl;
      const flame = new THREE.Mesh(bFlameOuterGeo, lanternMat);
      flame.position.y = 0.94;
      flame.scale.set(0.85, 1.45, 0.85);
      brazierFlames.push(flame);
      unit.add(base, stem, bowl, flame);
      brazierGroup.add(unit);
    }

    // Twin Studio Potted Foliage Urns for organic warmth & depth
    const urnGroup = new THREE.Group();
    const urnPotMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9a6b4c, roughness: 0.84, metalness: 0.02 })
    );
    const urnLeafMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.72, metalness: 0.02 })
    );
    const urnCoords = [
      [-3.55, FLOOR_Y, 0.45],
      [3.55, FLOOR_Y, 0.45],
    ] as const;
    const potBodyGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.2, 0.48, 12));
    const potRimGeo = trackGeo(new THREE.TorusGeometry(0.27, 0.035, 8, 18));
    const leafGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 0));
    for (const [ux, uy, uz] of urnCoords) {
      const plant = new THREE.Group();
      plant.position.set(ux, uy, uz);
      const pot = new THREE.Mesh(potBodyGeo, urnPotMat);
      pot.position.y = 0.24;
      pot.castShadow = !isSoftwareGl;
      pot.receiveShadow = true;
      const rim = new THREE.Mesh(potRimGeo, urnPotMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.48;
      const crownA = new THREE.Mesh(leafGeo, urnLeafMat);
      crownA.position.set(0, 0.72, 0);
      crownA.scale.set(1.05, 1.15, 1.05);
      const crownB = new THREE.Mesh(leafGeo, urnLeafMat);
      crownB.position.set(0.14, 0.62, 0.08);
      crownB.scale.set(0.75, 0.85, 0.75);
      const crownC = new THREE.Mesh(leafGeo, urnLeafMat);
      crownC.position.set(-0.14, 0.64, -0.06);
      crownC.scale.set(0.72, 0.8, 0.72);
      plant.add(pot, rim, crownA, crownB, crownC);
      urnGroup.add(plant);
    }

    // 3D Coin Vault / Safe Pedestal (left flank — visualizes Unbanked Pot)
    const vaultGroup = new THREE.Group();
    vaultGroup.position.set(-2.68, FLOOR_Y, -1.62);
    vaultGroup.rotation.y = 0.62;

    const vPedestal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.46, 0.92)), stoneMat);
    vPedestal.position.y = 0.23;
    vPedestal.receiveShadow = true;
    vPedestal.castShadow = !isSoftwareGl;

    const vBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.86, 0.72)), slateMat);
    vBody.position.y = 0.46 + 0.43;
    vBody.castShadow = !isSoftwareGl;
    vBody.receiveShadow = true;

    const vFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.9, 0.06)), brassMat);
    vFrame.position.set(0, 0.89, 0.34);

    const vInner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.72, 0.08)), slateMat);
    vInner.position.set(0, 0.89, 0.35);

    const vWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.028, 8, 20)), brassMat);
    vWheel.position.set(0, 0.89, 0.41);

    const vSpokeGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.032, 0.032));
    const vSpokeA = new THREE.Mesh(vSpokeGeo, brassMat);
    vSpokeA.position.copy(vWheel.position);
    const vSpokeB = new THREE.Mesh(vSpokeGeo, brassMat);
    vSpokeB.position.copy(vWheel.position);
    vSpokeB.rotation.z = Math.PI / 2;

    const vaultCoins: THREE.Mesh[] = [];
    const coinGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.045, 16));
    const coinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.28,
        roughness: 0.22,
        metalness: 0.86,
      })
    );
    for (let i = 0; i < 12; i++) {
      const coin = new THREE.Mesh(coinGeo, coinMat);
      const col = i % 3;
      const row = Math.floor(i / 3);
      coin.position.set((col - 1) * 0.25, 1.34 + row * 0.055, (col === 1 ? 0.08 : -0.05));
      coin.visible = false;
      vaultGroup.add(coin);
      vaultCoins.push(coin);
    }
    vaultGroup.add(vPedestal, vBody, vFrame, vInner, vWheel, vSpokeA, vSpokeB);

    // Right-flank Scholar Lectern & Cozy Bench (visual balance opposite the Vault)
    const benchGroup = new THREE.Group();
    benchGroup.position.set(2.58, FLOOR_Y, -1.78);
    benchGroup.rotation.y = -0.58;

    const benchTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.12, 0.56)), woodMat);
    benchTop.position.y = 0.52;
    benchTop.castShadow = !isSoftwareGl;
    benchTop.receiveShadow = true;

    const legGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.5, 0.44));
    const legL = new THREE.Mesh(legGeo, slateMat);
    legL.position.set(-0.46, 0.25, 0);
    const legR = new THREE.Mesh(legGeo, slateMat);
    legR.position.set(0.46, 0.25, 0);

    const bookMatA = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55, metalness: 0.08 })
    );
    const bookMatB = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55, metalness: 0.08 })
    );
    const bookA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.09, 0.26)), bookMatA);
    bookA.position.set(-0.22, 0.625, 0.02);
    bookA.rotation.y = 0.18;
    const bookB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.08, 0.22)), bookMatB);
    bookB.position.set(-0.2, 0.71, 0.01);
    bookB.rotation.y = -0.14;

    const deskPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.58, 10)), brassMat);
    deskPost.position.set(0.36, 0.87, -0.06);
    const deskGlobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 12)), lanternMat);
    deskGlobe.position.set(0.36, 1.2, -0.06);
    benchGroup.add(benchTop, legL, legR, bookA, bookB, deskPost, deskGlobe);

    // Floating Scar Sigil Shards (1 per Pact Scar)
    const scarShardOrder: GambitScarId[] = [
      'blood-moon',
      'glass-whisker',
      'silent-scholar',
      'hyper-pounce',
    ];
    const scarShardColors: Record<GambitScarId, number> = {
      'blood-moon': 0xf43f5e,
      'glass-whisker': 0x38bdf8,
      'silent-scholar': 0x818cf8,
      'hyper-pounce': 0xfbbf24,
    };
    const scarShardGeo = trackGeo(new THREE.OctahedronGeometry(0.17, 0));
    const scarShards: THREE.Mesh[] = scarShardOrder.map((scarId) => {
      const m = trackMat(
        new THREE.MeshStandardMaterial({
          color: scarShardColors[scarId],
          emissive: scarShardColors[scarId],
          emissiveIntensity: 0.72,
          roughness: 0.2,
          metalness: 0.6,
        })
      );
      const mesh = new THREE.Mesh(scarShardGeo, m);
      mesh.visible = false;
      return mesh;
    });
    const scarGroup = new THREE.Group();
    scarShards.forEach((s) => scarGroup.add(s));

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const mats = createCatMaterialLibrary(maxAniso);
    const primaryCat = buildCatRig(mats, 'primary');
    const companionA = buildCatRig(mats, 'companionA');
    const companionB = buildCatRig(mats, 'companionB');
    const diorama = buildDioramaProps(mats);

    companionA.root.visible = false;
    companionB.root.visible = false;

    // Gambit Arena Ring: conveys hazard level + synergy shockwave + calm serenity
    const arenaRingGeo = trackGeo(new THREE.RingGeometry(1.48, 1.62, 48));
    const arenaRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    const arenaRing = new THREE.Mesh(arenaRingGeo, arenaRingMat);
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = 0.018;

    const pulseRingGeo = trackGeo(new THREE.RingGeometry(1.42, 1.54, 48));
    const pulseRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.024;

    // Floating Streak / Multiplier Tokens orbiting gently behind the cat
    const orbGroup = new THREE.Group();
    const orbGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const orbMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.7,
      })
    );
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.visible = false;
      orbGroup.add(orb);
      orbs.push(orb);
    }

    threeScene.add(
      daisBase,
      daisTop,
      daisBrassRim,
      compassTicks,
      carpetDisc,
      carpetRing,
      contactShadow,
      colonnadeGroup,
      garlandGroup,
      brazierGroup,
      urnGroup,
      vaultGroup,
      benchGroup,
      scarGroup,
      diorama.root,
      arenaRing,
      pulseRing,
      orbGroup,
      primaryCat.root,
      companionA.root,
      companionB.root
    );

    diorama.applySceneSpec(stateRef.current.sceneSpec);
    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }
    renderer.render(threeScene, camera);

    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObject(primaryCat.root, true);
      if (hits.length > 0) {
        if (!stateRef.current.reducedMotion) {
          stateRef.current.hopTimer = 0.6;
        }
        stateRef.current.onCatTap?.();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        window.cancelAnimationFrame(frameId);
      }
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFallback(false);
      lastTime = performance.now();
      renderer.render(threeScene, camera);
      scheduleNext();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(threeScene, camera);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let disposed = false;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let elapsed = 0;

    const targetBg = new THREE.Color();
    const targetRim = new THREE.Color();
    const targetRingColor = new THREE.Color();
    const targetLanternColor = new THREE.Color();

    function scheduleNext() {
      if (disposed || docHidden || contextLost) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    function onVisibilityChange() {
      docHidden = document.hidden;
      if (docHidden) {
        if (isSoftwareGl) {
          window.clearTimeout(frameId);
        } else {
          window.cancelAnimationFrame(frameId);
        }
        return;
      }
      lastTime = performance.now();
      scheduleNext();
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    function afterDraw(cb: () => void) {
      if (disposed || docHidden || contextLost) return;
      const gl = renderer.getContext() as WebGL2RenderingContext | null;
      if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 85);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || docHidden || contextLost || gl.isContextLost()) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed || docHidden) return;
      const now = performance.now();
      const rawDt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const isPaused = s.phase === 'paused';
      const hasHyperPounce = s.appliedScars.includes('hyper-pounce');
      const hasBloodMoon = s.appliedScars.includes('blood-moon');
      const hasGlassWhisker = s.appliedScars.includes('glass-whisker');
      const hasSilentScholar = s.appliedScars.includes('silent-scholar');
      const isCalm = s.phase === 'calm-window';

      const tempo = isCalm ? 0.58 : hasHyperPounce ? 1.45 : hasBloodMoon ? 1.18 : 1.0;
      const dt = isPaused ? 0 : rawDt * tempo;
      elapsed += dt;

      // Atmosphere shifts permanently based on active Scars or Calm Window
      if (hasBloodMoon) {
        targetBg.setHex(isCalm ? 0x2c1b28 : 0x23111c);
        targetRim.setHex(0xfb7185);
        hemiLight.intensity = 0.72;
        keyLight.intensity = 1.25;
      } else if (hasSilentScholar) {
        targetBg.setHex(isCalm ? 0x182532 : 0x13192b);
        targetRim.setHex(0x818cf8);
        hemiLight.intensity = 0.78;
        keyLight.intensity = 1.3;
      } else if (isCalm) {
        targetBg.setHex(0xe8f5ee);
        targetRim.setHex(0x34d399);
        hemiLight.intensity = 1.05;
        keyLight.intensity = 1.45;
      } else {
        targetBg.setHex(hasGlassWhisker ? 0xeef3f8 : 0xf3f7f4);
        targetRim.setHex(hasGlassWhisker ? 0x38bdf8 : 0x6ee7b7);
        hemiLight.intensity = 0.95;
        keyLight.intensity = 1.55;
      }

      bgColor.lerp(targetBg, s.reducedMotion ? 1 : Math.min(1, rawDt * 7.5));
      threeScene.background = bgColor;
      if (threeScene.fog instanceof THREE.Fog) {
        threeScene.fog.color.copy(bgColor);
      }
      floorMat.color.copy(bgColor).multiplyScalar(0.95);
      rimLight.color.lerp(targetRim, s.reducedMotion ? 1 : Math.min(1, rawDt * 7.5));

      const spec = s.sceneSpec;
      const motion = resolveStageMotion(spec, undefined, null, [], true);
      if (s.reducedMotion) {
        s.actionTimer = motion.duration;
      } else if (!isPaused) {
        s.actionTimer = Math.min(motion.duration, s.actionTimer + dt);
      }
      const p = motion.duration > 0 ? Math.min(1, s.actionTimer / motion.duration) : 1;

      diorama.applySceneSpec(spec);
      const pose = motion.catAtProgress(p, _targetPos);

      primaryCat.root.position.set(_targetPos.x, _targetPos.y, _targetPos.z);
      primaryCat.root.rotation.y = pose.rotY;
      primaryCat.root.scale.setScalar(pose.scale);
      contactShadow.position.set(_targetPos.x, 0.011, _targetPos.z);
      const liftShrink = Math.max(0.48, 1 - Math.max(0, _targetPos.y) * 0.45);
      contactShadow.scale.setScalar(pose.scale * liftShrink);

      primaryCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        sceneProfessorMode: Boolean(spec.professorMode || s.professorAccessories),
        sceneHat: spec.propItem === 'hat',
        sceneHeadphones: Boolean(spec.showHeadphones),
      });

      const companions = resolveCompanionPoses(spec, null);
      companionA.root.visible = companions.companionA.visible;
      companionB.root.visible = companions.companionB.visible;
      if (companions.companionA.visible) {
        companionA.root.position.set(
          companions.companionA.x,
          companions.companionA.y,
          companions.companionA.z
        );
        companionA.root.rotation.y = companions.companionA.rotY;
        companionA.root.scale.setScalar(companions.companionA.scale);
      }
      if (companions.companionB.visible) {
        companionB.root.position.set(
          companions.companionB.x,
          companions.companionB.y,
          companions.companionB.z
        );
        companionB.root.rotation.y = companions.companionB.rotY;
        companionB.root.scale.setScalar(companions.companionB.scale);
      }

      // Expressive cat body & hop/oops reactions
      if (s.hopTimer > 0 && !s.reducedMotion) {
        s.hopTimer = Math.max(0, s.hopTimer - rawDt);
        const hopPhase = 1 - s.hopTimer / 0.72;
        primaryCat.bodyPivot.position.y = Math.sin(hopPhase * Math.PI) * 0.28;
        primaryCat.leftArm.rotation.set(-0.7, 0, -0.35);
        primaryCat.rightArm.rotation.set(-0.7, 0, 0.35);
      } else if (s.oopsTimer > 0 && !s.reducedMotion) {
        s.oopsTimer = Math.max(0, s.oopsTimer - rawDt);
        const wobble = Math.sin(s.oopsTimer * 28) * 0.14;
        primaryCat.bodyPivot.position.y = 0;
        primaryCat.headGroup.rotation.set(0.18, wobble, wobble * 0.5);
      } else {
        const breath = s.reducedMotion ? 0 : Math.sin(elapsed * 2.5) * 0.018;
        primaryCat.bodyPivot.position.y = 0;
        primaryCat.bodyPivot.scale.set(1 + breath * 0.3, 1 + breath, 1 + breath * 0.3);
        primaryCat.headGroup.rotation.set(isCalm ? 0.06 : -0.02, 0, 0);
        primaryCat.leftArm.rotation.set(-0.14, 0, -0.14);
        primaryCat.rightArm.rotation.set(-0.14, 0, 0.14);
      }
      primaryCat.tailPivot.rotation.y = s.reducedMotion
        ? 0.1
        : Math.sin(elapsed * (isCalm ? 1.4 : 3.4)) * 0.32;

      // Arena Hazard Ring color & pulse
      if (isCalm) {
        targetRingColor.setHex(0x10b981);
      } else if (s.hazardMeter >= 65) {
        targetRingColor.setHex(0xf43f5e);
      } else if (s.hazardMeter >= 35) {
        targetRingColor.setHex(0xf59e0b);
      } else {
        targetRingColor.setHex(0x10b981);
      }
      arenaRingMat.color.lerp(targetRingColor, 0.2);
      const hazardScale =
        !s.reducedMotion && !isCalm && s.hazardMeter >= 55
          ? 1 + Math.sin(elapsed * 6.5) * 0.045
          : 1;
      arenaRing.scale.setScalar(hazardScale);

      // Expanding reaction ring on Synergy / Scar / Cashout
      if (s.pulseTimer > 0 && !s.reducedMotion) {
        s.pulseTimer = Math.max(0, s.pulseTimer - rawDt * 1.4);
        const prog = 1 - s.pulseTimer;
        pulseRing.scale.setScalar(1 + prog * 1.25);
        pulseRingMat.color.setHex(
          s.reactionType === 'scar' ? 0xf43f5e : s.reactionType === 'synergy' ? 0x34d399 : 0xfbbf24
        );
        pulseRingMat.opacity = (1 - prog) * 0.78;
      } else {
        pulseRingMat.opacity = 0;
      }

      // Floating Streak/Multiplier Coins orbiting behind cat
      const activeOrbs = Math.min(orbs.length, Math.max(0, s.combo));
      orbGroup.position.set(_targetPos.x, _targetPos.y + 1.05, _targetPos.z);
      for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];
        orb.visible = i < activeOrbs;
        if (orb.visible) {
          const angle = elapsed * 1.6 + (i / Math.max(1, activeOrbs)) * Math.PI * 2;
          orb.position.set(
            Math.cos(angle) * 0.92,
            Math.sin(elapsed * 2.5 + i) * 0.12 + 0.1,
            Math.sin(angle) * 0.92
          );
          orb.rotation.y = elapsed * 2.4 + i;
        }
      }

      // Dynamic Vault Coins & Safe Dial glow tied to Unbanked Pot
      const fillRatio = computeVaultFillRatio(s.unbankedCoins, s.round);
      const visibleCoins = Math.round(fillRatio * vaultCoins.length);
      for (let i = 0; i < vaultCoins.length; i++) {
        vaultCoins[i].visible = i < visibleCoins;
      }
      vWheel.rotation.z = s.reducedMotion ? 0 : s.unbankedCoins * 0.04;
      vSpokeA.rotation.z = vWheel.rotation.z;
      vSpokeB.rotation.z = vWheel.rotation.z + Math.PI / 2;
      vaultLight.intensity = 0.55 + fillRatio * 1.45;

      // Hazard- & Scar-reactive colonnade lanterns
      const hazardTier = getGambitHazardTier(s.hazardMeter);
      if (hasBloodMoon) {
        targetLanternColor.setHex(0xf43f5e);
      } else if (hasSilentScholar) {
        targetLanternColor.setHex(0x818cf8);
      } else if (hasGlassWhisker && hazardTier === 'calm') {
        targetLanternColor.setHex(0x38bdf8);
      } else if (hazardTier === 'critical') {
        targetLanternColor.setHex(0xf43f5e);
      } else if (hazardTier === 'elevated') {
        targetLanternColor.setHex(0xf59e0b);
      } else {
        targetLanternColor.setHex(0x34d399);
      }
      lanternMat.color.lerp(targetLanternColor, 0.18);
      lanternMat.emissive.copy(lanternMat.color);
      const flicker =
        !s.reducedMotion && hazardTier === 'critical'
          ? 1.15 + Math.sin(elapsed * 9.0) * 0.38
          : 1.25;
      lanternMat.emissiveIntensity = flicker;
      for (let i = 0; i < lanternCores.length; i++) {
        lanternCores[i].rotation.y = s.reducedMotion ? 0 : elapsed * 0.9 + i * 0.7;
      }
      pennantMat.color.lerp(targetLanternColor, 0.14);
      const flameHeightBase = hazardTier === 'critical' ? 1.85 : hazardTier === 'elevated' ? 1.55 : 1.25;
      for (let i = 0; i < brazierFlames.length; i++) {
        const wave = s.reducedMotion ? 0 : Math.sin(elapsed * 7.5 + i * 2.1) * 0.18;
        brazierFlames[i].scale.set(0.85, flameHeightBase + wave, 0.85);
        brazierFlames[i].rotation.y = s.reducedMotion ? 0 : elapsed * 2.2 + i;
      }

      // Orbiting Pact Scar Sigil Shards
      for (let i = 0; i < scarShards.length; i++) {
        const active = s.appliedScars.includes(scarShardOrder[i]);
        scarShards[i].visible = active;
        if (active) {
          const ang = (s.reducedMotion ? 0 : elapsed * 0.55) + (i / scarShards.length) * Math.PI * 2;
          scarShards[i].position.set(
            Math.cos(ang) * 2.55,
            2.15 + (s.reducedMotion ? 0 : Math.sin(elapsed * 2.0 + i * 1.4) * 0.18),
            Math.sin(ang) * 1.85 - 0.55
          );
          scarShards[i].rotation.y = s.reducedMotion ? 0.3 : elapsed * 1.8 + i;
          scarShards[i].rotation.x = s.reducedMotion ? 0.1 : elapsed * 0.7;
        }
      }

      // Smooth camera tracking with Hyper Pounce tight close-up scar
      const camZoomFactor = hasHyperPounce ? 0.8 : isCalm ? 1.08 : 0.96;
      _camOffset.subVectors(motion.camPos, motion.camTarget).multiplyScalar(camZoomFactor);
      _desiredCam.copy(motion.camTarget).add(_camOffset);
      if (s.cameraResetRequested) {
        controls.target.copy(motion.camTarget);
        camera.position.copy(_desiredCam);
        s.cameraResetRequested = false;
      } else {
        controls.target.lerp(motion.camTarget, s.reducedMotion ? 1 : Math.min(1, rawDt * 4.5));
        camera.position.lerp(_desiredCam, s.reducedMotion ? 1 : Math.min(1, rawDt * 3.8));
      }
      controls.update();

      renderer.render(threeScene, camera);

      scheduleNext();
    }

    scheduleNext();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        window.cancelAnimationFrame(frameId);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      diorama.dispose();
      primaryCat.dispose();
      companionA.dispose();
      companionB.dispose();
      mats.dispose();
      for (let i = 0; i < arenaGeos.length; i++) {
        arenaGeos[i].dispose();
      }
      for (let i = 0; i < arenaMats.length; i++) {
        arenaMats[i].dispose();
      }
      envTex.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [staticSceneMode]);

  const stageControls = hideControls ? null : (
    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
      {!staticSceneMode && !webglFallback && (
        <button
          type="button"
          onClick={() => {
            stateRef.current.cameraResetRequested = true;
          }}
          aria-label="Center Cat"
          title="Center Cat"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-xs flex items-center justify-center text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] transition-colors"
        >
          <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
        </button>
      )}
      <button
        type="button"
        data-testid="gambit-fullscreen-btn"
        onClick={() => setIsFullscreen((v) => !v)}
        aria-pressed={isFullscreen}
        aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        className={`min-w-[40px] min-h-[40px] rounded-xl border shadow-xs flex items-center justify-center transition-colors ${
          isFullscreen
            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-[#6ED3A7] hover:bg-slate-800 dark:hover:bg-emerald-500'
            : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4" />
        ) : (
          <Maximize2 className="w-4 h-4" />
        )}
      </button>
    </div>
  );

  if (staticSceneMode || webglFallback) {
    return (
      <div
        className={`${
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0'
            : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${className}`
        } overflow-hidden bg-[#f3f7f4] dark:bg-[var(--stage-backdrop)]`}
      >
        <StaticSceneFallback scene={sceneSpec} />
        {stageControls}
      </div>
    );
  }

  return (
    <div
      data-testid="gambit-3d-stage"
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0'
          : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${className}`
      } overflow-hidden bg-[#f3f7f4] dark:bg-[var(--stage-backdrop)]`}
    >
      <div ref={mountRef} className="w-full h-full" />
      {stageControls}
    </div>
  );
};
