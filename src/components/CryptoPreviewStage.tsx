import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Crosshair,
  Footprints,
  Gauge,
  RotateCw,
  Sparkles,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getCryptoDropById } from '../engine/cryptoStoreEngine';
import { createCatMaterialLibrary } from '../three/catMaterials';
import { buildCatRig } from '../three/catModel';
import type { CryptoDropItem, CryptoItemId, CryptoLoadout } from '../types/cryptoStore';
import type { CatOutfitId, CatPersonaId } from '../types/learning';

interface CryptoPreviewStageProps {
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  equippedLoadout: CryptoLoadout;
  previewItem: CryptoDropItem | null;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onCatTap?: () => void;
}

type LightStudioPreset = 'mint-studio' | 'crisp-white';
type SlowMoSpeed = 1 | 0.5 | 0.25;
type PreviewCameraAngle = 'front' | 'back';

interface TrailInstance {
  mesh: THREE.Group;
  materials: THREE.Material[];
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

const STUDIO_BG_MINT = new THREE.Color('#f4f7f5');
const STUDIO_BG_WHITE = new THREE.Color('#ffffff');
const STUDIO_FLOOR_MINT = new THREE.Color('#eef4f0');
const STUDIO_FLOOR_WHITE = new THREE.Color('#f8fafc');
const STUDIO_KEY_LIGHT = new THREE.Color('#fff7ed');
const STUDIO_RIM_LIGHT = new THREE.Color('#d1fae5');

function detectSoftwareOrNoWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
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

export const CryptoPreviewStage: React.FC<CryptoPreviewStageProps> = ({
  catPersona,
  equippedOutfits,
  equippedLoadout,
  previewItem,
  reducedMotion = false,
  staticSceneMode = false,
  onCatTap,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [studioPreset, setStudioPreset] = useState<LightStudioPreset>('mint-studio');
  const [playbackSpeed, setPlaybackSpeed] = useState<SlowMoSpeed>(1);
  const [cameraAngle, setCameraAngle] = useState<PreviewCameraAngle>('front');
  const [trailPulseNonce, setTrailPulseNonce] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controlsApiRef = useRef<{
    zoomBy: (factor: number) => void;
    resetView: (angle: PreviewCameraAngle) => void;
  } | null>(null);

  // Merge active equipped loadout with currently previewed item
  const activeLocationId: CryptoItemId | null =
    previewItem?.category === 'location-bundles'
      ? previewItem.id
      : equippedLoadout.locationId;
  const activeTrailId: CryptoItemId | null =
    previewItem?.category === 'trails-fx'
      ? previewItem.id
      : equippedLoadout.trailId;
  const activeAuraId: CryptoItemId | null =
    previewItem?.category === 'accessories-auras'
      ? previewItem.id
      : equippedLoadout.auraId;
  const activeGambitId: CryptoItemId | null =
    previewItem?.category === 'gambit-flair'
      ? previewItem.id
      : equippedLoadout.gambitFlairId;

  const activeLocation = getCryptoDropById(activeLocationId);
  const activeTrail = getCryptoDropById(activeTrailId);
  const activeAura = getCryptoDropById(activeAuraId);
  const activeGambit = getCryptoDropById(activeGambitId);

  const stateRef = useRef({
    catPersona,
    equippedOutfits,
    activeLocationId,
    activeTrailId,
    activeAuraId,
    activeGambitId,
    studioPreset,
    playbackSpeed,
    reducedMotion,
    dashTimer: 0,
    lastTrailPulseNonce: trailPulseNonce,
    onCatTap,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.activeLocationId = activeLocationId;
    s.activeTrailId = activeTrailId;
    s.activeAuraId = activeAuraId;
    s.activeGambitId = activeGambitId;
    s.studioPreset = studioPreset;
    s.playbackSpeed = playbackSpeed;
    s.reducedMotion = reducedMotion;
    s.onCatTap = onCatTap;
    if (trailPulseNonce !== s.lastTrailPulseNonce) {
      s.lastTrailPulseNonce = trailPulseNonce;
      s.dashTimer = 2.4;
    }
  }, [
    catPersona,
    equippedOutfits,
    activeLocationId,
    activeTrailId,
    activeAuraId,
    activeGambitId,
    studioPreset,
    playbackSpeed,
    reducedMotion,
    trailPulseNonce,
    onCatTap,
  ]);

  useEffect(() => {
    if (staticSceneMode) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftware = detectSoftwareOrNoWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftware,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = STUDIO_BG_MINT.clone();
    scene.fog = new THREE.Fog(0xf4f7f5, 10, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    camera.position.set(0.2, 2.05, 4.65);

    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableDamping = !isSoftware;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.72, 0);
    controls.minDistance = 2.4;
    controls.maxDistance = 7.4;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.3;
    controls.update();

    const zoomOffsetScratch = new THREE.Vector3();
    controlsApiRef.current = {
      zoomBy: (factor: number) => {
        zoomOffsetScratch.subVectors(camera.position, controls.target);
        const currentDist = zoomOffsetScratch.length() || 4.6;
        const nextDist = THREE.MathUtils.clamp(
          currentDist * factor,
          controls.minDistance,
          controls.maxDistance
        );
        zoomOffsetScratch.setLength(nextDist);
        camera.position.copy(controls.target).add(zoomOffsetScratch);
        controls.update();
      },
      resetView: (angle: PreviewCameraAngle) => {
        controls.target.set(0, 0.72, 0);
        if (angle === 'back') {
          camera.position.set(-0.2, 2.05, -4.65);
        } else {
          camera.position.set(0.2, 2.05, 4.65);
        }
        controls.update();
      },
    };

    // Bright 3-point daylight studio lighting matching CatStage
    const hemiLight = new THREE.HemisphereLight('#dbeafe', '#e7e5e4', 0.98);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.55);
    keyLight.position.set(3.5, 5.8, 4.0);
    keyLight.castShadow = !isSoftware;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#d1fae5', 0.65);
    rimLight.position.set(-3.6, 3.2, -3.4);
    scene.add(rimLight);

    // Light studio floor & subtle showcase plinth (never dark)
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#f4f7f5',
      roughness: 0.95,
      metalness: 0.0,
    });
    const floorPlane = new THREE.Mesh(floorGeo, floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.01;
    floorPlane.receiveShadow = true;
    scene.add(floorPlane);

    const plinthGeo = new THREE.CylinderGeometry(3.2, 3.35, 0.14, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.55,
      metalness: 0.05,
    });
    const plinthDisk = new THREE.Mesh(plinthGeo, plinthMat);
    plinthDisk.position.y = -0.07;
    plinthDisk.receiveShadow = true;
    scene.add(plinthDisk);

    const outerRingGeo = new THREE.RingGeometry(2.38, 2.44, 64);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#10b981',
      transparent: true,
      opacity: 0.48,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.008;
    scene.add(outerRing);

    const gridHelper = new THREE.GridHelper(6.0, 14, '#cbd5e1', '#e2e8f0');
    gridHelper.position.y = 0.003;
    scene.add(gridHelper);

    // Track disposable geometries & materials created for props
    const trackedGeos: THREE.BufferGeometry[] = [floorGeo, plinthGeo, outerRingGeo];
    const trackedMats: THREE.Material[] = [floorMat, plinthMat, outerRingMat];

    // --- Location Prop Groups (styled cleanly for White/Light Studio Backdrop) ---
    // 1. Sleek Daylight Architectural Pylons (Neon Rooftop light studio adaptation)
    const neonGroup = new THREE.Group();
    const neonPylons: THREE.Mesh[] = [];
    const pylonBodyMat = new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      roughness: 0.35,
      metalness: 0.1,
    });
    const neonCyanTrimMat = new THREE.MeshStandardMaterial({
      color: '#06b6d4',
      emissive: '#22d3ee',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const neonPinkTrimMat = new THREE.MeshStandardMaterial({
      color: '#ec4899',
      emissive: '#f472b6',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const pylonCapGeo = new THREE.BoxGeometry(0.2, 0.07, 0.2);
    trackedGeos.push(pylonCapGeo);
    trackedMats.push(pylonBodyMat, neonCyanTrimMat, neonPinkTrimMat);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.4;
      const dist = 2.68;
      const h = 0.8 + (i % 3) * 0.36;
      const geo = new THREE.BoxGeometry(0.18, h, 0.18);
      trackedGeos.push(geo);
      const pylon = new THREE.Mesh(geo, pylonBodyMat);
      const baseY = h * 0.5;
      pylon.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
      pylon.castShadow = !isSoftware;
      const cap = new THREE.Mesh(pylonCapGeo, i % 2 === 0 ? neonCyanTrimMat : neonPinkTrimMat);
      cap.position.y = h * 0.5 + 0.04;
      pylon.add(cap);
      neonGroup.add(pylon);
      neonPylons.push(pylon);
    }
    scene.add(neonGroup);

    // 2. Bright Conservatory Study Props (warm floor lamp + crisp sky-blue raindrops)
    const rainyGroup = new THREE.Group();
    const lampStandMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.5,
      roughness: 0.35,
    });
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const lampPoleGeo = new THREE.CylinderGeometry(0.035, 0.05, 1.35, 12);
    const lampShadeGeo = new THREE.ConeGeometry(0.28, 0.28, 18);
    const rainGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.22, 6);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.55,
    });
    trackedGeos.push(lampPoleGeo, lampShadeGeo, rainGeo);
    trackedMats.push(lampStandMat, lampShadeMat, rainMat);

    const lampPole = new THREE.Mesh(lampPoleGeo, lampStandMat);
    lampPole.position.set(-1.95, 0.67, -1.35);
    lampPole.castShadow = !isSoftware;
    const lampShade = new THREE.Mesh(lampShadeGeo, lampShadeMat);
    lampShade.position.set(-1.95, 1.38, -1.35);
    rainyGroup.add(lampPole, lampShade);

    const rainDrops: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) {
      const drop = new THREE.Mesh(rainGeo, rainMat);
      drop.position.set(
        Math.sin(i * 1.9) * 2.5,
        0.4 + ((i * 0.37) % 2.4),
        Math.cos(i * 2.3) * 2.4
      );
      rainyGroup.add(drop);
      rainDrops.push(drop);
    }
    scene.add(rainyGroup);

    // 3. Daylight Observatory Props (brushed brass astrolabe rings + crystal stars)
    const astralGroup = new THREE.Group();
    const astralRingMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#a78bfa',
      emissiveIntensity: 0.22,
      metalness: 0.65,
      roughness: 0.25,
    });
    const astralRingAGeo = new THREE.TorusGeometry(2.15, 0.024, 12, 64);
    const astralRingBGeo = new THREE.TorusGeometry(2.45, 0.02, 12, 64);
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    trackedGeos.push(astralRingAGeo, astralRingBGeo, starGeo);
    trackedMats.push(astralRingMat);

    const astralRingA = new THREE.Mesh(astralRingAGeo, astralRingMat);
    astralRingA.position.y = 1.05;
    astralRingA.rotation.x = 1.1;
    const astralRingB = new THREE.Mesh(astralRingBGeo, astralRingMat);
    astralRingB.position.y = 1.15;
    astralRingB.rotation.set(0.6, 0.4, 0.5);
    astralGroup.add(astralRingA, astralRingB);
    const astralStars: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const star = new THREE.Mesh(starGeo, astralRingMat);
      const ang = (i / 8) * Math.PI * 2;
      star.position.set(Math.cos(ang) * 2.1, 0.8 + (i % 3) * 0.4, Math.sin(ang) * 2.1);
      astralGroup.add(star);
      astralStars.push(star);
    }
    scene.add(astralGroup);

    // Cat Mascot Rig
    const maxAniso = isSoftware ? 1 : Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const catMats = createCatMaterialLibrary(maxAniso);
    const cat = buildCatRig(catMats, 'primary');
    scene.add(cat.root);

    // Cat Wearable Aura & Gambit Flair Groups
    const auraGroup = new THREE.Group();
    cat.root.add(auraGroup);

    const haloGeo = new THREE.TorusGeometry(0.34, 0.028, 12, 48);
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#06b6d4',
      emissiveIntensity: 0.45,
      metalness: 0.35,
      roughness: 0.2,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 1.66;
    auraGroup.add(haloRing);

    const satGroup = new THREE.Group();
    const satGeo = new THREE.OctahedronGeometry(0.095, 0);
    const satMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.22,
    });
    const satA = new THREE.Mesh(satGeo, satMat);
    const satB = new THREE.Mesh(satGeo, satMat);
    satGroup.add(satA, satB);
    auraGroup.add(satGroup);

    const gambitGroup = new THREE.Group();
    const gambitMat = new THREE.MeshStandardMaterial({
      color: '#e11d48',
      emissive: '#fbbf24',
      emissiveIntensity: 0.3,
      metalness: 0.45,
      roughness: 0.25,
    });
    const gambitRingGeo = new THREE.RingGeometry(0.76, 0.9, 48);
    const gambitRingMat = new THREE.MeshBasicMaterial({
      color: '#e11d48',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });
    const gambitRing = new THREE.Mesh(gambitRingGeo, gambitRingMat);
    gambitRing.rotation.x = -Math.PI / 2;
    gambitRing.position.y = 0.02;
    gambitGroup.add(gambitRing);
    const gambitShardGeo = new THREE.BoxGeometry(0.11, 0.22, 0.03);
    const gambitShards: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(gambitShardGeo, gambitMat);
      gambitGroup.add(shard);
      gambitShards.push(shard);
    }
    auraGroup.add(gambitGroup);
    trackedGeos.push(haloGeo, satGeo, gambitRingGeo, gambitShardGeo);
    trackedMats.push(haloMat, satMat, gambitMat, gambitRingMat);

    // Shared geometries for Trail FX Pool (zero geometry churn + deterministic disposal)
    const pawMainGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.014, 12);
    const pawToeGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.014, 8);
    const emberGeo = new THREE.OctahedronGeometry(0.075, 0);
    const rippleRingGeo = new THREE.RingGeometry(0.11, 0.16, 20);
    const rippleCubeGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const prismGeo = new THREE.OctahedronGeometry(0.085, 0);
    trackedGeos.push(pawMainGeo, pawToeGeo, emberGeo, rippleRingGeo, rippleCubeGeo, prismGeo);

    const trailPool: TrailInstance[] = [];
    const trailGroup = new THREE.Group();
    scene.add(trailGroup);

    const disposeTrailInstance = (inst: TrailInstance) => {
      trailGroup.remove(inst.mesh);
      inst.materials.forEach((m) => m.dispose());
    };

    const spawnTrailParticle = (
      x: number,
      z: number,
      yaw: number,
      trailId: CryptoItemId
    ) => {
      const fx = getCryptoDropById(trailId)?.trailFx;
      if (!fx) return;

      const node = new THREE.Group();
      node.position.set(x, 0.02, z);
      node.rotation.y = yaw;
      const instanceMaterials: THREE.Material[] = [];

      if (fx.style === 'paw') {
        const padMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.secondaryHex,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.92,
        });
        instanceMaterials.push(padMat);
        const mainPad = new THREE.Mesh(pawMainGeo, padMat);
        node.add(mainPad);
        for (let t = -1; t <= 1; t++) {
          const toe = new THREE.Mesh(pawToeGeo, padMat);
          toe.position.set(t * 0.055, 0, 0.085 - Math.abs(t) * 0.02);
          node.add(toe);
        }
      } else if (fx.style === 'ember') {
        const emberMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.glowHex,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.92,
        });
        instanceMaterials.push(emberMat);
        const spark = new THREE.Mesh(emberGeo, emberMat);
        spark.position.y = 0.06;
        node.add(spark);
      } else if (fx.style === 'ripple') {
        const rippleMat = new THREE.MeshBasicMaterial({
          color: fx.primaryHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        });
        const wireMat = new THREE.MeshBasicMaterial({
          color: fx.secondaryHex,
          wireframe: true,
          transparent: true,
          opacity: 0.85,
        });
        instanceMaterials.push(rippleMat, wireMat);
        const ring = new THREE.Mesh(rippleRingGeo, rippleMat);
        ring.rotation.x = -Math.PI / 2;
        node.add(ring);
        const cube = new THREE.Mesh(rippleCubeGeo, wireMat);
        cube.position.y = 0.09;
        node.add(cube);
      } else {
        const prismMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.secondaryHex,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.9,
        });
        instanceMaterials.push(prismMat);
        const crystal = new THREE.Mesh(prismGeo, prismMat);
        crystal.position.y = 0.08;
        node.add(crystal);
      }

      trailGroup.add(node);
      trailPool.push({
        mesh: node,
        materials: instanceMaterials,
        age: 0,
        maxAge: fx.style === 'paw' ? 1.5 : 1.15,
        vx: (Math.random() - 0.5) * 0.18,
        vy: fx.style === 'paw' ? 0.02 : 0.45,
        vz: (Math.random() - 0.5) * 0.18,
      });

      while (trailPool.length > 28) {
        const oldest = trailPool.shift();
        if (oldest) {
          disposeTrailInstance(oldest);
        }
      }
    };

    // Tap / Click Cat interaction (distinguish click from drag)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(cat.root, true).length > 0) {
        stateRef.current.dashTimer = 1.4;
        stateRef.current.onCatTap?.();
      }
    };
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let trailCooldown = 0;
    let lastAppearanceKey = '';

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;
      const dt = s.reducedMotion ? 0 : rawDt * s.playbackSpeed;
      elapsed += dt;
      if (s.dashTimer > 0) {
        s.dashTimer = Math.max(0, s.dashTimer - rawDt * s.playbackSpeed);
      }

      // Sync cat persona & outfits
      const appKey = `${s.catPersona}|${s.equippedOutfits.join(',')}`;
      if (appKey !== lastAppearanceKey) {
        lastAppearanceKey = appKey;
        cat.applyAppearance({
          persona: s.catPersona,
          equippedOutfits: s.equippedOutfits,
          sceneProfessorMode: s.equippedOutfits.includes('professor-set'),
        });
      }

      // Always keep white/light studio backdrop & lighting (never dark/neon night backgrounds)
      const activeDrop = getCryptoDropById(s.activeLocationId);
      const isCrispWhite = s.studioPreset === 'crisp-white';
      const targetBg = isCrispWhite ? STUDIO_BG_WHITE : STUDIO_BG_MINT;
      const targetFloor = isCrispWhite ? STUDIO_FLOOR_WHITE : STUDIO_FLOOR_MINT;

      if (scene.background instanceof THREE.Color) {
        scene.background.copy(targetBg);
      }
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(targetBg);
      }
      floorMat.color.copy(targetBg);
      plinthMat.color.copy(targetFloor);
      keyLight.color.copy(STUDIO_KEY_LIGHT);

      if (activeDrop?.locationTheme) {
        rimLight.color.set(activeDrop.locationTheme.rimLightHex);
        outerRingMat.color.set(activeDrop.accentHex);
      } else {
        rimLight.color.copy(STUDIO_RIM_LIGHT);
        outerRingMat.color.set('#10b981');
      }

      neonGroup.visible = s.activeLocationId === 'neon-rooftop-night';
      rainyGroup.visible = s.activeLocationId === 'cozy-rainy-study';
      astralGroup.visible = s.activeLocationId === 'astral-cat-lounge';

      if (neonGroup.visible && !s.reducedMotion) {
        neonPylons.forEach((p, idx) => {
          const h = 0.8 + (idx % 3) * 0.36;
          p.position.y = h * 0.5 + Math.sin(elapsed * 2 + idx) * 0.035;
        });
      }
      if (rainyGroup.visible && !s.reducedMotion) {
        rainDrops.forEach((drop) => {
          drop.position.y -= dt * 3.8;
          if (drop.position.y < 0.05) {
            drop.position.y = 2.6;
          }
        });
      }
      if (astralGroup.visible && !s.reducedMotion) {
        astralRingA.rotation.z = elapsed * 0.35;
        astralRingB.rotation.y = elapsed * 0.25;
        astralStars.forEach((st, idx) => {
          st.rotation.y = elapsed * 1.4 + idx;
          st.position.y = 0.8 + (idx % 3) * 0.38 + Math.sin(elapsed * 2.2 + idx) * 0.09;
        });
      }

      // Aura & Gambit Flair Visibility + Animation
      haloRing.visible = s.activeAuraId === 'aurora-halo-ring';
      satGroup.visible = s.activeAuraId === 'cyber-prism-satellites';
      gambitGroup.visible = s.activeGambitId === 'gambit-velvet-vault';

      if (haloRing.visible) {
        haloRing.position.y = 1.66 + (s.reducedMotion ? 0 : Math.sin(elapsed * 3) * 0.035);
        haloRing.rotation.z = s.reducedMotion ? 0 : elapsed * 0.8;
      }
      if (satGroup.visible) {
        const a1 = s.reducedMotion ? 0.6 : elapsed * 1.8;
        satA.position.set(
          Math.cos(a1) * 0.78,
          0.86 + Math.sin(elapsed * 2.5) * 0.08,
          Math.sin(a1) * 0.78
        );
        satB.position.set(
          Math.cos(a1 + Math.PI) * 0.78,
          0.86 - Math.sin(elapsed * 2.5) * 0.08,
          Math.sin(a1 + Math.PI) * 0.78
        );
        satA.rotation.y = elapsed * 2;
        satB.rotation.y = -elapsed * 2;
      }
      if (gambitGroup.visible) {
        gambitShards.forEach((shard, idx) => {
          const ang = (idx / 4) * Math.PI * 2 + (s.reducedMotion ? 0 : elapsed * 1.1);
          shard.position.set(
            Math.cos(ang) * 0.92,
            0.56 + Math.sin(elapsed * 3 + idx) * 0.08,
            Math.sin(ang) * 0.92
          );
          shard.rotation.y = -ang;
        });
      }

      // Cat locomotion (orbits when Trail FX is active or dashing; poses warmly otherwise)
      const isMovingForTrail = Boolean(s.activeTrailId) || s.dashTimer > 0;
      const speed = s.dashTimer > 0 ? 2.5 : 1.25;
      if (isMovingForTrail && !s.reducedMotion) {
        const orbitAng = elapsed * speed;
        const radius = 1.05;
        const nextX = Math.cos(orbitAng) * radius;
        const nextZ = Math.sin(orbitAng) * radius;
        cat.root.position.set(nextX, Math.abs(Math.sin(elapsed * speed * 4)) * 0.09, nextZ);
        cat.root.rotation.y = -orbitAng;
        cat.leftArm.rotation.x = Math.sin(elapsed * speed * 4) * 0.45;
        cat.rightArm.rotation.x = -Math.sin(elapsed * speed * 4) * 0.45;
        cat.tailPivot.rotation.y = Math.sin(elapsed * 6) * 0.35;

        if (s.activeTrailId) {
          trailCooldown -= dt;
          if (trailCooldown <= 0) {
            trailCooldown = s.dashTimer > 0 ? 0.08 : 0.16;
            spawnTrailParticle(nextX, nextZ, -orbitAng, s.activeTrailId);
          }
        }
      } else {
        cat.root.position.set(0, 0, 0);
        cat.root.rotation.y = s.reducedMotion ? 0.2 : Math.sin(elapsed * 0.8) * 0.35;
        cat.leftArm.rotation.set(-0.22, 0, -0.15);
        cat.rightArm.rotation.set(-0.15, 0, 0.12);
        cat.tailPivot.rotation.y = s.reducedMotion ? 0.15 : Math.sin(elapsed * 2.2) * 0.25;
      }

      // Update active Trail instances
      for (let i = trailPool.length - 1; i >= 0; i--) {
        const inst = trailPool[i];
        inst.age += dt;
        if (inst.age >= inst.maxAge) {
          disposeTrailInstance(inst);
          trailPool.splice(i, 1);
          continue;
        }
        const progress = inst.age / inst.maxAge;
        inst.mesh.position.x += inst.vx * dt;
        inst.mesh.position.y += inst.vy * dt;
        inst.mesh.position.z += inst.vz * dt;
        const scale = 1 - progress * 0.45;
        inst.mesh.scale.setScalar(scale);
        const alpha = Math.max(0, 1 - progress);
        for (const mat of inst.materials) {
          if ('opacity' in mat) {
            (mat as THREE.Material & { opacity: number }).opacity = alpha;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      disposed = true;
      controlsApiRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      while (trailPool.length > 0) {
        const inst = trailPool.pop();
        if (inst) disposeTrailInstance(inst);
      }
      gridHelper.dispose();
      trackedGeos.forEach((g) => g.dispose());
      trackedMats.forEach((m) => m.dispose());

      cat.dispose();
      catMats.dispose();
      controls.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [staticSceneMode]);

  const showFallback = staticSceneMode || webglUnavailable;

  const handleCycleSlowMo = () => {
    setPlaybackSpeed((prev) => (prev === 1 ? 0.5 : prev === 0.5 ? 0.25 : 1));
  };

  const handleToggleCameraAngle = () => {
    setCameraAngle((prev) => {
      const next: PreviewCameraAngle = prev === 'front' ? 'back' : 'front';
      controlsApiRef.current?.resetView(next);
      return next;
    });
  };

  return (
    <div
      data-testid="crypto-preview-stage"
      className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm lg:shadow-xs"
    >
      {/* Light 3D Studio Canvas Viewport */}
      <div className="relative h-[280px] sm:h-[330px] lg:h-[360px] w-full bg-[#f4f7f5]">
        {showFallback ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#e4ede7] via-[#eef4f0] to-[#d9e7de]">
            <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-white shadow-xs flex items-center justify-center mb-3">
              <Sparkles
                className="w-8 h-8"
                style={{ color: previewItem?.accentHex ?? '#10b981' }}
              />
            </div>
            <p className="font-display text-base font-bold text-slate-900">
              {previewItem?.name ?? '3D Studio Preview'}
            </p>
            <p className="text-xs text-slate-600 max-w-xs mt-1">
              {previewItem?.tagline ??
                'Select any Location Bundle, Trail FX, or Aura drop to preview it live.'}
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-left Light Overlay Label */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[58%] rounded-lg bg-white/95 border border-slate-200 px-2.5 py-1.5 shadow-xs">
          <p className="text-[10px] font-mono font-bold text-emerald-700 uppercase tracking-wider truncate">
            {previewItem ? `${previewItem.dropCode} · LIVE PREVIEW` : 'LIGHT STUDIO'}
          </p>
          <p className="text-xs font-bold text-slate-900 truncate">
            {previewItem?.name ?? (activeLocation ? activeLocation.name : 'Light Studio')}
          </p>
        </div>

        {/* Top-right Slow-Mo & Camera / Zoom Controls */}
        {!showFallback && (
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
            <button
              type="button"
              data-testid="crypto-slowmo-toggle"
              onClick={handleCycleSlowMo}
              aria-pressed={playbackSpeed !== 1}
              aria-label={`Slow-Mo playback speed (${playbackSpeed}x)`}
              title="Slow-Mo inspection speed"
              className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs transition-colors ${
                playbackSpeed !== 1
                  ? 'bg-emerald-600 border-emerald-700 text-white hover:bg-emerald-700'
                  : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Gauge className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">
                {playbackSpeed === 1 ? 'Slow-Mo' : `${playbackSpeed}x`}
              </span>
            </button>

            <button
              type="button"
              data-testid="crypto-zoom-in-btn"
              onClick={() => controlsApiRef.current?.zoomBy(0.84)}
              aria-label="Zoom in 3D preview"
              title="Zoom in"
              className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white/95 hover:bg-white text-slate-700 hover:text-slate-900 inline-flex items-center justify-center shadow-xs transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              data-testid="crypto-zoom-out-btn"
              onClick={() => controlsApiRef.current?.zoomBy(1.18)}
              aria-label="Zoom out 3D preview"
              title="Zoom out"
              className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white/95 hover:bg-white text-slate-700 hover:text-slate-900 inline-flex items-center justify-center shadow-xs transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              data-testid="crypto-reset-view-btn"
              onClick={() => controlsApiRef.current?.resetView(cameraAngle)}
              aria-label="Center Cat"
              title="Center Cat"
              className="min-w-[34px] min-h-[34px] rounded-lg border border-slate-200 bg-white/95 hover:bg-white text-emerald-700 hover:text-emerald-900 inline-flex items-center justify-center shadow-xs transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Bottom-right Quick Studio Actions */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
          {!showFallback && (
            <button
              type="button"
              data-testid="crypto-camera-angle-btn"
              onClick={handleToggleCameraAngle}
              className="min-h-[34px] px-2.5 rounded-lg bg-white/95 hover:bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 shadow-xs transition-colors"
            >
              <RotateCw className="w-3 h-3 text-slate-600" />
              {cameraAngle === 'front' ? 'Back View' : 'Front View'}
            </button>
          )}

          <button
            type="button"
            data-testid="crypto-test-trail-btn"
            onClick={() => setTrailPulseNonce((n) => n + 1)}
            className="min-h-[34px] px-2.5 rounded-lg bg-white/95 hover:bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Footprints className="w-3.5 h-3.5 text-emerald-600" />
            Test Trail
          </button>

          <button
            type="button"
            data-testid="crypto-toggle-atmosphere-btn"
            onClick={() =>
              setStudioPreset((p) => (p === 'mint-studio' ? 'crisp-white' : 'mint-studio'))
            }
            className="min-h-[34px] px-2.5 rounded-lg bg-white/95 hover:bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            {studioPreset === 'mint-studio' ? 'Crisp White' : 'Mint Studio'}
          </button>
        </div>
      </div>

      {/* Light Equipped Loadout Footer Matching Coin Wardrobe */}
      <div className="px-3.5 py-3 bg-white border-t border-slate-200 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-900">
            Active 3D Loadout
          </span>
          <span className="text-[11px] text-slate-500">
            Drag to inspect 360° or tap the cat!
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 truncate">
            <span className="text-slate-500">Scene: </span>
            <span className="font-semibold text-slate-900">
              {activeLocation?.name ?? 'Light Studio'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 truncate">
            <span className="text-slate-500">Trail FX: </span>
            <span className="font-semibold text-slate-900">
              {activeTrail?.name ?? 'None'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 truncate">
            <span className="text-slate-500">Aura: </span>
            <span className="font-semibold text-slate-900">
              {activeAura?.name ?? 'None'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 truncate">
            <span className="text-slate-500">Gambit: </span>
            <span className="font-semibold text-slate-900">
              {activeGambit?.name ?? 'Standard'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
