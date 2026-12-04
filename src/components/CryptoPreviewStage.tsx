import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Footprints, Moon, Sparkles, Sun } from 'lucide-react';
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

type StageAtmosphere = 'vault' | 'studio';

interface TrailInstance {
  mesh: THREE.Group;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
  vz: number;
}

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
  const [atmosphere, setAtmosphere] = useState<StageAtmosphere>('vault');
  const [trailPulseNonce, setTrailPulseNonce] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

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
    atmosphere,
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
    s.atmosphere = atmosphere;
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
    atmosphere,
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
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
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
    scene.background = new THREE.Color('#090d16');
    scene.fog = new THREE.FogExp2('#090d16', 0.065);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0.2, 2.15, 4.7);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.72, 0);
    controls.minDistance = 2.6;
    controls.maxDistance = 7.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minPolarAngle = 0.35;

    // Three-point lighting
    const hemiLight = new THREE.HemisphereLight('#c7d2fe', '#0f172a', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#f8fafc', 1.5);
    keyLight.position.set(3.2, 5.4, 3.8);
    keyLight.castShadow = !isSoftware;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#06b6d4', 1.25);
    rimLight.position.set(-3.4, 2.8, -3.2);
    scene.add(rimLight);

    // Vault runway plinth
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.42,
      metalness: 0.25,
    });
    const floorDisk = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.45, 0.18, 48), floorMat);
    floorDisk.position.y = -0.09;
    floorDisk.receiveShadow = true;
    scene.add(floorDisk);

    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#10b981',
      transparent: true,
      opacity: 0.55,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.47, 64), outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.008;
    scene.add(outerRing);

    const gridHelper = new THREE.GridHelper(6.2, 16, '#1e293b', '#1e293b');
    gridHelper.position.y = 0.004;
    scene.add(gridHelper);

    // --- Location Prop Groups ---
    // 1. Neon Rooftop Pylons
    const neonGroup = new THREE.Group();
    const neonPylons: THREE.Mesh[] = [];
    const neonCyanMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#06b6d4',
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const neonPinkMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      emissive: '#ec4899',
      emissiveIntensity: 1.3,
      roughness: 0.25,
    });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.4;
      const dist = 2.72;
      const pylon = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.85 + (i % 3) * 0.45, 0.18),
        i % 2 === 0 ? neonCyanMat : neonPinkMat
      );
      pylon.position.set(Math.cos(ang) * dist, 0.42 + (i % 3) * 0.22, Math.sin(ang) * dist);
      neonGroup.add(pylon);
      neonPylons.push(pylon);
    }
    scene.add(neonGroup);

    // 2. Cozy Rainy Study Props (warm lamp + raindrops)
    const rainyGroup = new THREE.Group();
    const lampStandMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.35 });
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.35, 12), lampStandMat);
    lampPole.position.set(-1.95, 0.67, -1.35);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 18), lampShadeMat);
    lampShade.position.set(-1.95, 1.38, -1.35);
    rainyGroup.add(lampPole, lampShade);

    const rainDrops: THREE.Mesh[] = [];
    const rainMat = new THREE.MeshBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.55 });
    const rainGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6);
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

    // 3. Astral Cat Lounge Props (orbital astrolabe rings + stars)
    const astralGroup = new THREE.Group();
    const astralRingMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#a78bfa',
      emissiveIntensity: 0.45,
      metalness: 0.7,
      roughness: 0.25,
    });
    const astralRingA = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.025, 12, 64), astralRingMat);
    astralRingA.position.y = 1.05;
    astralRingA.rotation.x = 1.1;
    const astralRingB = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.02, 12, 64), astralRingMat);
    astralRingB.position.y = 1.15;
    astralRingB.rotation.set(0.6, 0.4, 0.5);
    astralGroup.add(astralRingA, astralRingB);
    const astralStars: THREE.Mesh[] = [];
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    for (let i = 0; i < 8; i++) {
      const star = new THREE.Mesh(starGeo, astralRingMat);
      const ang = (i / 8) * Math.PI * 2;
      star.position.set(Math.cos(ang) * 2.1, 0.8 + (i % 3) * 0.4, Math.sin(ang) * 2.1);
      astralGroup.add(star);
      astralStars.push(star);
    }
    scene.add(astralGroup);

    // Cat Mascot Rig
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const catMats = createCatMaterialLibrary(maxAniso);
    const cat = buildCatRig(catMats, 'primary');
    scene.add(cat.root);

    // Cat Wearable Aura & Gambit Flair Groups attached smoothly
    const auraGroup = new THREE.Group();
    cat.root.add(auraGroup);

    const haloMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#22d3ee',
      emissiveIntensity: 0.95,
      metalness: 0.4,
      roughness: 0.2,
    });
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 12, 48), haloMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 1.66;
    auraGroup.add(haloRing);

    const satGroup = new THREE.Group();
    const satMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#38bdf8',
      emissiveIntensity: 0.75,
      metalness: 0.65,
      roughness: 0.2,
    });
    const satA = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), satMat);
    const satB = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), satMat);
    satGroup.add(satA, satB);
    auraGroup.add(satGroup);

    const gambitGroup = new THREE.Group();
    const gambitMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      emissive: '#ef4444',
      emissiveIntensity: 0.9,
      metalness: 0.55,
      roughness: 0.25,
    });
    const gambitRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.92, 48),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    gambitRing.rotation.x = -Math.PI / 2;
    gambitRing.position.y = 0.02;
    gambitGroup.add(gambitRing);
    const gambitShards: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.03), gambitMat);
      gambitGroup.add(shard);
      gambitShards.push(shard);
    }
    auraGroup.add(gambitGroup);

    // Trail FX Pool (footprints, embers, glitch ripples, prism dust)
    const trailPool: TrailInstance[] = [];
    const trailGroup = new THREE.Group();
    scene.add(trailGroup);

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

      if (fx.style === 'paw') {
        const padMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.secondaryHex,
          emissiveIntensity: 0.95,
          transparent: true,
          opacity: 0.95,
        });
        const mainPad = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.014, 12), padMat);
        node.add(mainPad);
        for (let t = -1; t <= 1; t++) {
          const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.014, 8), padMat);
          toe.position.set(t * 0.055, 0, 0.085 - Math.abs(t) * 0.02);
          node.add(toe);
        }
      } else if (fx.style === 'ember') {
        const emberMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.glowHex,
          emissiveIntensity: 1.4,
          transparent: true,
          opacity: 0.95,
        });
        const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), emberMat);
        spark.position.y = 0.06;
        node.add(spark);
      } else if (fx.style === 'ripple') {
        const rippleMat = new THREE.MeshBasicMaterial({
          color: fx.primaryHex,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 20), rippleMat);
        ring.rotation.x = -Math.PI / 2;
        node.add(ring);
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.06, 0.06),
          new THREE.MeshBasicMaterial({ color: fx.secondaryHex, wireframe: true })
        );
        cube.position.y = 0.09;
        node.add(cube);
      } else {
        const prismMat = new THREE.MeshStandardMaterial({
          color: fx.primaryHex,
          emissive: fx.secondaryHex,
          emissiveIntensity: 1.0,
          transparent: true,
          opacity: 0.9,
        });
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), prismMat);
        crystal.position.y = 0.08;
        node.add(crystal);
      }

      trailGroup.add(node);
      trailPool.push({
        mesh: node,
        age: 0,
        maxAge: fx.style === 'paw' ? 1.5 : 1.15,
        vx: (Math.random() - 0.5) * 0.18,
        vy: fx.style === 'paw' ? 0.02 : 0.45,
        vz: (Math.random() - 0.5) * 0.18,
      });

      while (trailPool.length > 28) {
        const oldest = trailPool.shift();
        if (oldest) {
          trailGroup.remove(oldest.mesh);
        }
      }
    };

    // Click cat interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (e: PointerEvent) => {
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

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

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
      const dt = s.reducedMotion ? 0 : rawDt;
      elapsed += dt;
      if (s.dashTimer > 0) {
        s.dashTimer = Math.max(0, s.dashTimer - rawDt);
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

      // Apply Location Bundle lighting/props
      const locMeta = getCryptoDropById(s.activeLocationId)?.locationTheme;
      const isStudioLight = s.atmosphere === 'studio';
      if (locMeta && !isStudioLight) {
        scene.background = new THREE.Color(locMeta.skyHex);
        scene.fog = new THREE.FogExp2(locMeta.fogHex, 0.07);
        floorMat.color.set(locMeta.floorHex);
        keyLight.color.set(locMeta.keyLightHex);
        rimLight.color.set(locMeta.rimLightHex);
        outerRingMat.color.set(locMeta.rimLightHex);
      } else if (isStudioLight) {
        scene.background = new THREE.Color('#eef4f0');
        scene.fog = new THREE.FogExp2('#eef4f0', 0.04);
        floorMat.color.set('#dce8e1');
        keyLight.color.set('#fffbeb');
        rimLight.color.set('#6ee7b7');
        outerRingMat.color.set('#10b981');
      } else {
        scene.background = new THREE.Color('#090d16');
        scene.fog = new THREE.FogExp2('#090d16', 0.065);
        floorMat.color.set('#111827');
        keyLight.color.set('#f8fafc');
        rimLight.color.set('#06b6d4');
        outerRingMat.color.set('#10b981');
      }

      neonGroup.visible = s.activeLocationId === 'neon-rooftop-night';
      rainyGroup.visible = s.activeLocationId === 'cozy-rainy-study';
      astralGroup.visible = s.activeLocationId === 'astral-cat-lounge';

      if (neonGroup.visible && !s.reducedMotion) {
        neonPylons.forEach((p, idx) => {
          p.position.y = 0.42 + (idx % 3) * 0.22 + Math.sin(elapsed * 2 + idx) * 0.04;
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
        satA.position.set(Math.cos(a1) * 0.78, 0.86 + Math.sin(elapsed * 2.5) * 0.08, Math.sin(a1) * 0.78);
        satB.position.set(Math.cos(a1 + Math.PI) * 0.78, 0.86 - Math.sin(elapsed * 2.5) * 0.08, Math.sin(a1 + Math.PI) * 0.78);
        satA.rotation.y = elapsed * 2;
        satB.rotation.y = -elapsed * 2;
      }
      if (gambitGroup.visible) {
        gambitShards.forEach((shard, idx) => {
          const ang = (idx / 4) * Math.PI * 2 + (s.reducedMotion ? 0 : elapsed * 1.1);
          shard.position.set(Math.cos(ang) * 0.92, 0.56 + Math.sin(elapsed * 3 + idx) * 0.08, Math.sin(ang) * 0.92);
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
          trailCooldown -= rawDt;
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
        inst.age += rawDt;
        if (inst.age >= inst.maxAge) {
          trailGroup.remove(inst.mesh);
          trailPool.splice(i, 1);
          continue;
        }
        const progress = inst.age / inst.maxAge;
        inst.mesh.position.x += inst.vx * rawDt;
        inst.mesh.position.y += inst.vy * rawDt;
        inst.mesh.position.z += inst.vz * rawDt;
        const scale = 1 - progress * 0.45;
        inst.mesh.scale.setScalar(scale);
        inst.mesh.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material && 'opacity' in child.material) {
            (child.material as THREE.Material & { opacity: number }).opacity = Math.max(0, 1 - progress);
          }
        });
      }

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      cat.dispose();
      catMats.dispose();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [staticSceneMode]);

  const showFallback = staticSceneMode || webglUnavailable;

  return (
    <div
      data-testid="crypto-preview-stage"
      className="rounded-2xl border border-slate-800 bg-[#090d16] overflow-hidden shadow-xl"
    >
      {/* 3D Canvas Viewport */}
      <div className="relative h-[280px] sm:h-[330px] lg:h-[360px] w-full">
        {showFallback ? (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: activeLocation?.locationTheme
                ? `radial-gradient(circle at 50% 35%, ${activeLocation.locationTheme.rimLightHex}33, ${activeLocation.locationTheme.skyHex} 75%)`
                : 'radial-gradient(circle at 50% 35%, #06b6d422, #090d16 75%)',
            }}
          >
            <div className="w-16 h-16 rounded-2xl border border-white/15 bg-white/5 flex items-center justify-center mb-3">
              <Sparkles
                className="w-8 h-8"
                style={{ color: previewItem?.accentHex ?? '#10b981' }}
              />
            </div>
            <p className="font-display text-base font-bold text-white">
              {previewItem?.name ?? 'Crypto Vault 3D Preview'}
            </p>
            <p className="text-xs text-slate-300 max-w-xs mt-1">
              {previewItem?.tagline ??
                'Select any Location Bundle, Trail FX, or Aura drop to preview it live.'}
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-left Active Preview Overlay Label */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[72%] rounded-xl bg-black/55 backdrop-blur-sm border border-white/10 px-3 py-1.5">
          <p className="text-[10px] font-mono font-semibold text-emerald-300 uppercase tracking-wider">
            {previewItem ? `${previewItem.dropCode} · LIVE PREVIEW` : 'VAULT 3D STAGE'}
          </p>
          <p className="text-xs font-bold text-white truncate">
            {previewItem?.name ?? (activeLocation ? activeLocation.name : 'Obsidian Studio')}
          </p>
        </div>

        {/* Bottom-right Quick Stage Actions */}
        <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            data-testid="crypto-test-trail-btn"
            onClick={() => setTrailPulseNonce((n) => n + 1)}
            className="min-h-[34px] px-2.5 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors"
          >
            <Footprints className="w-3.5 h-3.5 text-emerald-400" />
            Test Trail
          </button>

          <button
            type="button"
            data-testid="crypto-toggle-atmosphere-btn"
            onClick={() => setAtmosphere((a) => (a === 'vault' ? 'studio' : 'vault'))}
            className="min-h-[34px] px-2.5 rounded-lg bg-black/65 hover:bg-black/85 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors"
          >
            {atmosphere === 'vault' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                Studio Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-cyan-300" />
                Vault Dark
              </>
            )}
          </button>
        </div>
      </div>

      {/* Equipped Crypto Loadout Strip */}
      <div className="px-4 py-3 bg-[#0f1623] border-t border-slate-800 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-slate-200">
            Active Vault Preview
          </span>
          <span className="text-[11px] text-slate-400">Drag 360° · Click cat to dash</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 truncate">
            <span className="text-slate-400">Scene: </span>
            <span className="font-semibold text-slate-100">
              {activeLocation?.name ?? 'Default Studio'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 truncate">
            <span className="text-slate-400">Trail FX: </span>
            <span className="font-semibold text-slate-100">
              {activeTrail?.name ?? 'None'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 truncate">
            <span className="text-slate-400">Aura: </span>
            <span className="font-semibold text-slate-100">
              {activeAura?.name ?? 'None'}
            </span>
          </div>
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 truncate">
            <span className="text-slate-400">Gambit: </span>
            <span className="font-semibold text-slate-100">
              {activeGambit?.name ?? 'Standard'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
