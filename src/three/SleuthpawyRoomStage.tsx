import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  createRoomEnvironmentTexture,
  detectSoftwareWebGL,
  scheduleWebGLFrame,
} from './webglLifecycle';
import {
  CatPhysicsBody,
  createCatPhysicsBody,
  resolveCatWorldCollisions,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  type BlockStickerId,
  SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z,
  SLEUTHPAWY_HUB_WINGS,
  TARGET_SLOT_X,
  type SleuthpawyPhysicalTargetSpec,
  type SleuthpawyRoomBlockSpec,
  type SleuthpawyRoomId,
  type SleuthpawyWingId,
  type TargetIconId,
  computeWingLanternProgress,
  evaluateBlockSpill,
  getSleuthpawyRoomPhysicsLayout,
  getSleuthpawyRoomSpec,
  resolveSleuthpawyHubDoorAtPosition,
  sanitizeBlockPadPosition,
} from '../engine/sleuthpawyRoomsEngine';
import '../engine/sleuthpawyPracticeRooms';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { drawBlockStickerIcon, drawTargetIcon } from './sleuthpawyStickers';

export interface SleuthpawyRoomStageProps {
  roomId: SleuthpawyRoomId;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  solvedDetectiveIds: string[];
  cinemaBonusWatched: boolean;
  collectedBlockIds: string[];
  wrongTargetIds: string[];
  dimmedTargetIds: string[];
  roomSolved: boolean;
  contrastVariant: 'A' | 'B';
  cinemaBeat: 'see' | 'look' | 'watch';
  spillNonce: number;
  bouncedBlockNonce: { blockId: string; nonce: number } | null;
  shakeTargetNonce: { targetId: string; nonce: number } | null;
  targetSlotOrder?: string[];
  shuffleTelegraphActive?: boolean;
  slowMoActive?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onSelectHubWing: (wingId: SleuthpawyWingId, openCinema?: boolean) => void;
  onPickBlock: (block: SleuthpawyRoomBlockSpec) => void;
  onInspectClueProp: () => void;
  onToggleContrastVariant: () => void;
  onCommitTarget: (target: SleuthpawyPhysicalTargetSpec) => void;
  onSelectCinemaBeat: (beat: 'see' | 'look' | 'watch') => void;
  onCatTap?: () => void;
  className?: string;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _moveVec = { x: 0, z: 0 };

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const BLOCK_THEME: Record<
  'prefix' | 'root' | 'suffix',
  { bodyHex: number; rimHex: number; bg: string; border: string }
> = {
  prefix: { bodyHex: 0xd1fae5, rimHex: 0x10b981, bg: '#ECFDF5', border: '#10B981' },
  root: { bodyHex: 0xffffff, rimHex: 0x334155, bg: '#FFFFFF', border: '#334155' },
  suffix: { bodyHex: 0xfef3c7, rimHex: 0xd97706, bg: '#FFFBEB', border: '#D97706' },
};

function createBrickTex(maxAniso: number, baseHex: string, mortarHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rH = 512 / rows;
  const cW = 512 / cols;
  for (let r = 0; r < rows; r += 1) {
    const off = r % 2 === 1 ? cW * 0.5 : 0;
    for (let col = -1; col <= cols; col += 1) {
      ctx.fillStyle = baseHex;
      ctx.beginPath();
      ctx.roundRect(col * cW + off + 3, r * rH + 3, cW - 6, rH - 6, 5);
      ctx.fill();
      ctx.fillStyle = r % 2 === col % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.04)';
      ctx.fillRect(col * cW + off + 6, r * rH + 6, cW - 12, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createFloorTex(
  maxAniso: number,
  palette: 'day' | 'cinema' | 'vault'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle =
    palette === 'cinema' ? '#1E293B' : palette === 'vault' ? '#27233B' : '#CBD5CF';
  ctx.fillRect(0, 0, 512, 512);
  const step = 128;
  const tiles =
    palette === 'cinema'
      ? ['#283548', '#233044', '#2C3A4E', '#212D40']
      : palette === 'vault'
      ? ['#352F52', '#2E2947', '#3C355C', '#2B2642']
      : ['#EAEFEA', '#E2EAE5', '#EEF3EF', '#DCE5E0'];
  for (let r = 0; r < 4; r += 1) {
    const off = r % 2 === 1 ? 64 : 0;
    for (let col = -1; col <= 4; col += 1) {
      ctx.fillStyle = tiles[(r * 3 + col + 6) % tiles.length];
      ctx.beginPath();
      ctx.roundRect(col * step + off + 4, r * step + 4, step - 8, step - 8, 8);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createBlockFaceTex(
  text: string,
  kind: 'prefix' | 'root' | 'suffix',
  sticker: BlockStickerId,
  maxAniso: number,
  square: boolean
): THREE.CanvasTexture {
  const pal = BLOCK_THEME[kind];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = square ? 512 : 340;
  const ctx = c.getContext('2d')!;
  const w = c.width;
  const h = c.height;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 30);
  ctx.stroke();

  // Interlocking silhouette tab indicator
  if (kind === 'prefix') {
    ctx.fillStyle = pal.border;
    ctx.beginPath();
    ctx.arc(w - 20, h * 0.56, 22, Math.PI * 0.5, Math.PI * 1.5);
    ctx.fill();
  } else if (kind === 'suffix') {
    ctx.fillStyle = pal.border;
    ctx.beginPath();
    ctx.arc(20, h * 0.56, 22, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
  }

  // Top-right vector sticker badge (<= 22% area, zero emoji fonts)
  if (sticker !== 'none') {
    const bSize = square ? 86 : 74;
    const bx = w - 26 - bSize * 0.65;
    const by = 26 + bSize * 0.65;
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(bx, by, bSize * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawBlockStickerIcon(ctx, sticker, bx, by, bSize * 0.9, pal.border);
  }

  const maxTextW = sticker !== 'none' ? w - 165 : w - 104;
  let fontSize = square ? 124 : 118;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (fontSize > 42) {
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(text).width <= maxTextW) break;
    fontSize -= 6;
  }
  ctx.fillStyle = '#0F172A';
  ctx.fillText(text, sticker !== 'none' ? w / 2 - 22 : w / 2, h / 2 + (square ? 18 : 14));

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createTargetBannerTex(
  label: string,
  icon: TargetIconId,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.roundRect(22, 22, 468, 468, 40);
  ctx.stroke();

  // Crisp centered icon
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(256, 188, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = accentHex;
  ctx.stroke();
  drawTargetIcon(ctx, icon, 256, 188, 148, accentHex);

  // Ultra-short 1-2 word label
  let fs = 82;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (fs > 40) {
    ctx.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(label).width <= 420) break;
    fs -= 6;
  }
  ctx.fillStyle = '#0F172A';
  ctx.fillText(label, 256, 386);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createHubArchTex(
  title: string,
  subtitle: string,
  litCount: number,
  totalCount: number,
  hasBonus: boolean,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 240, 28);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 12;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(title, 256, 86);

  ctx.font = '600 32px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(subtitle, 256, 144);

  const counterText = hasBonus
    ? `${litCount}/${totalCount} + Cinema`
    : `${litCount}/${totalCount} lanterns`;
  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText(counterText, 256, 198);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createClueSignTex(text: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(6, 6, 1012, 116, 20);
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.stroke();

  let fs = 42;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  while (fs > 22) {
    ctx.font = `700 ${fs}px system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(text).width <= 948) break;
    fs -= 2;
  }
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(text, 512, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export const SleuthpawyRoomStage: React.FC<SleuthpawyRoomStageProps> = ({
  roomId,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  solvedDetectiveIds,
  cinemaBonusWatched,
  collectedBlockIds,
  wrongTargetIds,
  dimmedTargetIds,
  roomSolved,
  contrastVariant,
  cinemaBeat,
  spillNonce,
  bouncedBlockNonce,
  shakeTargetNonce,
  targetSlotOrder,
  shuffleTelegraphActive = false,
  slowMoActive = false,
  reducedMotion = false,
  staticSceneMode = false,
  touchVectorRef,
  onSelectHubWing,
  onPickBlock,
  onInspectClueProp,
  onToggleContrastVariant,
  onCommitTarget,
  onSelectCinemaBeat,
  onCatTap,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [mountRetryNonce, setMountRetryNonce] = useState(0);
  const contextRestoreCountRef = useRef(0);
  const outfitsKey = equippedOutfits.join(',');

  const propsRef = useRef({
    roomId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    solvedDetectiveIds,
    cinemaBonusWatched,
    collectedBlockIds,
    wrongTargetIds,
    dimmedTargetIds,
    roomSolved,
    contrastVariant,
    cinemaBeat,
    spillNonce,
    bouncedBlockNonce,
    shakeTargetNonce,
    targetSlotOrder,
    shuffleTelegraphActive,
    slowMoActive,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onSelectHubWing,
    onPickBlock,
    onInspectClueProp,
    onToggleContrastVariant,
    onCommitTarget,
    onSelectCinemaBeat,
    onCatTap,
  });

  propsRef.current = {
    roomId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    solvedDetectiveIds,
    cinemaBonusWatched,
    collectedBlockIds,
    wrongTargetIds,
    dimmedTargetIds,
    roomSolved,
    contrastVariant,
    cinemaBeat,
    spillNonce,
    bouncedBlockNonce,
    shakeTargetNonce,
    targetSlotOrder,
    shuffleTelegraphActive,
    slowMoActive,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onSelectHubWing,
    onPickBlock,
    onInspectClueProp,
    onToggleContrastVariant,
    onCommitTarget,
    onSelectCinemaBeat,
    onCatTap,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    setWebglFallback(false);

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const isCinema = roomId === 'cinema-pov';
    const isHub = roomId === 'hub';
    const activeRoom = isHub ? null : getSleuthpawyRoomSpec(roomId);
    const isVault = activeRoom?.theme === 'vault-chamber';
    const isDarkRoom = isCinema || isVault;
    const bgColor = isCinema ? 0x0f172a : isVault ? 0x1e1933 : 0xeef5f0;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(bgColor, 1);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.Fog(bgColor, isDarkRoom ? 12 : 13, isDarkRoom ? 26 : 30);

    const envTex = createRoomEnvironmentTexture(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || 800) / (container.clientHeight || 520),
      0.1,
      60
    );
    camera.position.set(0, isHub ? 5.1 : 5.3, isHub ? 7.8 : 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 10.2;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = 1.18;
    controls.minAzimuthAngle = -0.52;
    controls.maxAzimuthAngle = 0.52;
    controls.target.set(0, 1.05, isHub ? -1.4 : -0.8);
    controls.update();

    // Warm/cool 3-point studio rig
    const hemi = new THREE.HemisphereLight(
      isCinema ? 0x93c5fd : isVault ? 0xddd6fe : 0xf0fdfa,
      isCinema ? 0x1e293b : isVault ? 0x2e1f4d : 0xcbd5cf,
      isDarkRoom ? 0.78 : 0.95
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(
      isCinema ? 0xe0f2fe : isVault ? 0xf5f3ff : 0xfff7ed,
      isCinema ? 1.15 : isVault ? 1.35 : 1.5
    );
    keyLight.position.set(4.5, 8.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(
      isCinema ? 0x38bdf8 : isVault ? 0xa78bfa : 0x6ed3a7,
      isVault ? 0.7 : 0.55
    );
    rimLight.position.set(-5.2, 4.2, -5.0);
    scene.add(rimLight);

    // Disposal trackers (Set deduplicates swapped dynamic textures)
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texSet = new Set<THREE.Texture>();
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      texSet.add(t);
      return t;
    };
    const disposeTex = (t: THREE.Texture | null | undefined) => {
      if (!t) return;
      texSet.delete(t);
      t.dispose();
    };

    const floorTex = trackTex(
      createFloorTex(maxAniso, isCinema ? 'cinema' : isVault ? 'vault' : 'day')
    );
    const brickTex = trackTex(
      createBrickTex(
        maxAniso,
        isCinema
          ? '#334155'
          : isVault
          ? '#3B325E'
          : activeRoom?.theme === 'contrast-studio'
          ? '#E6DDD1'
          : '#D5C7B6',
        isCinema ? '#1E293B' : isVault ? '#251F3E' : '#E2D8CC'
      )
    );
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.86, metalness: 0.02 })
    );
    const brickMat = trackMat(
      new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.84, metalness: 0.02 })
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isCinema ? 0x475569 : isVault ? 0x6d5fa0 : 0xf1f5f9,
        roughness: 0.65,
        metalness: isVault ? 0.14 : 0.05,
      })
    );
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x9c6b43, roughness: 0.72, metalness: 0.04 })
    );
    const mintMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6ed3a7, roughness: 0.45, metalness: 0.08 })
    );
    const hitInvisibleMat = trackMat(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
      })
    );

    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 0.3, 12.2)), floorMat);
    floor.position.set(0, -0.15, -0.2);
    floor.receiveShadow = true;
    scene.add(floor);

    // Side & back brick enclosure (kept low/wide on front so camera never clips)
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.6, 3.8, 0.5)), brickMat);
    backWall.position.set(0, 1.9, -4.95);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 3.2, 10.6)), brickMat);
    leftWall.position.set(-5.65, 1.6, -0.2);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 3.2, 10.6)), brickMat);
    rightWall.position.set(5.65, 1.6, -0.2);
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    // Player Cat
    const catMats = createCatMaterialLibrary(maxAniso);
    const playerCat = buildCatRig(catMats, 'primary');
    playerCat.applyAppearance({
      persona: catPersona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    const initialSpawn = isHub ? { x: 0, z: 2.35 } : activeRoom!.spawnPos;
    const body: CatPhysicsBody = createCatPhysicsBody({ x: initialSpawn.x, y: 0, z: initialSpawn.z });
    playerCat.root.position.set(initialSpawn.x, 0, initialSpawn.z);
    playerCat.root.rotation.y = Math.PI;
    scene.add(playerCat.root);

    // Target floor ring for tap-to-walk
    const walkRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.24, 0.36, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x10b981,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      )
    );
    walkRing.rotation.x = -Math.PI / 2;
    walkRing.position.y = 0.024;
    walkRing.visible = false;
    scene.add(walkRing);

    // Interactive registries
    const hubArchHitMeshes: THREE.Object3D[] = [];
    const blockHitMeshes: THREE.Object3D[] = [];
    const targetHitMeshes: THREE.Object3D[] = [];
    const propHitMeshes: THREE.Object3D[] = [];

    interface BlockVisualEntry {
      spec: SleuthpawyRoomBlockSpec;
      group: THREE.Group;
      shadow: THREE.Mesh;
      bounceTimer: number;
      frontMat?: THREE.MeshStandardMaterial;
      topMat?: THREE.MeshStandardMaterial;
      currentSticker: BlockStickerId;
    }
    const blockEntries: BlockVisualEntry[] = [];

    interface TargetVisualEntry {
      spec: SleuthpawyPhysicalTargetSpec;
      group: THREE.Group;
      doorMesh: THREE.Mesh;
      bannerMat: THREE.MeshStandardMaterial;
      baseY: number;
      baseX: number;
      currentSlotX: number;
      shakeTimer: number;
    }
    const targetEntries: TargetVisualEntry[] = [];

    interface HubWingVisualEntry {
      wing: (typeof SLEUTHPAWY_HUB_WINGS)[number];
      signMat: THREE.MeshBasicMaterial;
      doorMat: THREE.MeshStandardMaterial;
      thresholdRing: THREE.Mesh;
      ringMat: THREE.MeshBasicMaterial;
      lanternMats: THREE.MeshStandardMaterial[];
    }
    const hubWingEntries: HubWingVisualEntry[] = [];

    // Hub archways & lanterns (updated dynamically via propsRef so solving never rebuilds WebGL)
    if (isHub) {
      SLEUTHPAWY_HUB_WINGS.forEach((wing) => {
        const lp = computeWingLanternProgress(
          wing,
          propsRef.current.solvedDetectiveIds,
          propsRef.current.cinemaBonusWatched
        );
        const accentNum = new THREE.Color(wing.accentHex).getHex();
        const archGrp = new THREE.Group();
        archGrp.position.set(wing.archX, 0, wing.archZ);

        const pGeo = trackGeo(new THREE.BoxGeometry(0.42, 2.7, 0.55));
        const pL = new THREE.Mesh(pGeo, trimMat);
        pL.position.set(-1.12, 1.35, 0);
        pL.castShadow = !isSoftwareGl;
        const pR = new THREE.Mesh(pGeo, trimMat);
        pR.position.set(1.12, 1.35, 0);
        pR.castShadow = !isSoftwareGl;

        const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.44, 0.62)), trimMat);
        lintel.position.set(0, 2.82, 0);
        lintel.castShadow = !isSoftwareGl;

        const doorMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: accentNum,
            emissive: accentNum,
            emissiveIntensity: wing.entryRoomId ? 0.18 : 0.06,
            roughness: 0.45,
          })
        );
        const innerPanel = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.82, 2.55, 0.14)),
          doorMat
        );
        innerPanel.position.set(0, 1.28, -0.05);

        const ringMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: accentNum,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45,
          })
        );
        const thresholdRing = new THREE.Mesh(
          trackGeo(new THREE.RingGeometry(0.66, 0.86, 32)),
          ringMat
        );
        thresholdRing.rotation.x = -Math.PI / 2;
        thresholdRing.position.set(0, 0.022, SLEUTHPAWY_HUB_DOOR_ENTRY_OFFSET_Z);

        const signTex = trackTex(
          createHubArchTex(
            wing.title,
            wing.subtitle,
            lp.litCount,
            lp.totalCount,
            lp.hasBonus,
            wing.accentHex,
            maxAniso
          )
        );
        const signMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex }));
        const signMesh = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(2.5, 1.25)),
          signMat
        );
        signMesh.position.set(0, 3.55, 0.34);

        // Lantern row (lit = warm gold/mint glow, unlit = slate glass)
        const totalLanterns = lp.lanternStates.length;
        const lSpacing = 0.36;
        const startLX = -((totalLanterns - 1) * lSpacing) / 2;
        const lanternMats: THREE.MeshStandardMaterial[] = [];
        lp.lanternStates.forEach((lit, idx) => {
          const lMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: lit ? 0xfbbf24 : 0x64748b,
              emissive: lit ? 0xf59e0b : 0x0f172a,
              emissiveIntensity: lit ? 1.1 : 0.04,
              roughness: 0.25,
            })
          );
          lanternMats.push(lMat);
          const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), lMat);
          bulb.position.set(startLX + idx * lSpacing, 2.38, 0.34);
          archGrp.add(bulb);
        });

        const hitMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.6, 3.9, 0.9)),
          hitInvisibleMat
        );
        hitMesh.position.set(0, 1.95, 0.2);
        hitMesh.userData.wingId = wing.id;
        hubArchHitMeshes.push(hitMesh);

        archGrp.add(pL, pR, lintel, innerPanel, thresholdRing, signMesh, hitMesh);
        scene.add(archGrp);
        hubWingEntries.push({
          wing,
          signMat,
          doorMat,
          thresholdRing,
          ringMat,
          lanternMats,
        });
      });
    }

    // Room-specific elements
    let railBeam: THREE.Mesh | null = null;
    let brushPropGroup: THREE.Group | null = null;
    let shopPropGroup: THREE.Group | null = null;
    let scalesBeamGroup: THREE.Group | null = null;
    let weatherVaneGroup: THREE.Group | null = null;
    let surfaceMaskShell: THREE.Mesh | null = null;
    let damperRing: THREE.Mesh | null = null;
    let cinemaBirdMesh: THREE.Mesh | null = null;
    let cinemaSpotCone: THREE.Mesh | null = null;
    let cinemaBallMesh: THREE.Mesh | null = null;
    let cinemaLanternMesh: THREE.Mesh | null = null;

    if (activeRoom) {
      const accentNum = new THREE.Color(activeRoom.accentHex).getHex();

      // Pillars
      activeRoom.pillarCoords.forEach((pil) => {
        const g = new THREE.Group();
        g.position.set(pil.x, 0, pil.z);
        const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.28, 0.88)), trimMat);
        base.position.y = 0.14;
        const shaft = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(pil.radius * 0.86, pil.radius, pil.height - 0.5, 14)),
          brickMat
        );
        shaft.position.y = pil.height / 2;
        shaft.castShadow = !isSoftwareGl;
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.26, 0.88)), trimMat);
        cap.position.y = pil.height - 0.13;
        g.add(base, shaft, cap);
        scene.add(g);
      });

      // Physical Clue Prop & Stone Assembly Rail (non-Cinema rooms)
      if (activeRoom.mechanic !== 'cinema-pov') {
        const propGrp = new THREE.Group();
        propGrp.position.set(0, 0, -1.35);

        // Pedestal / table
        const pedW =
          activeRoom.cluePropKind === 'brush-lever' || activeRoom.cluePropKind === 'shop-lever'
            ? 1.9
            : 1.25;
        const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pedW, 0.62, 0.92)), woodMat);
        ped.position.y = 0.31;
        ped.castShadow = !isSoftwareGl;
        ped.receiveShadow = true;
        propGrp.add(ped);

        const topPlate = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(pedW + 0.1, 0.08, 1.02)),
          trimMat
        );
        topPlate.position.y = 0.66;
        topPlate.receiveShadow = true;
        propGrp.add(topPlate);

        if (activeRoom.cluePropKind === 'empty-bowl') {
          const bowlMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.1 })
          );
          const bowl = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.22, 18, 1, true)),
            bowlMat
          );
          bowl.position.set(0, 0.82, 0);
          propGrp.add(bowl);
          const rim = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.32, 0.035, 10, 22)),
            trimMat
          );
          rim.rotation.x = Math.PI / 2;
          rim.position.set(0, 0.93, 0);
          propGrp.add(rim);
        } else if (activeRoom.cluePropKind === 'label-book') {
          const coverMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.55 })
          );
          const pageMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 })
          );
          const cover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.06, 0.52)), coverMat);
          cover.position.set(0, 0.74, 0);
          cover.rotation.x = 0.22;
          const pageL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.05, 0.44)), pageMat);
          pageL.position.set(-0.18, 0.78, 0.01);
          pageL.rotation.set(0.22, 0, -0.08);
          const pageR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.05, 0.44)), pageMat);
          pageR.position.set(0.18, 0.78, 0.01);
          pageR.rotation.set(0.22, 0, 0.08);
          propGrp.add(cover, pageL, pageR);
        } else if (activeRoom.cluePropKind === 'brush-lever') {
          brushPropGroup = new THREE.Group();
          brushPropGroup.position.set(0, 0.84, 0);
          const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.14, 0.26)), mintMat);
          const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.34)), trimMat);
          head.position.set(0.28, -0.08, 0);
          brushPropGroup.add(handle, head);
          propGrp.add(brushPropGroup);

          // Tiny A/B lever posts flanking the brush
          const leverPost = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10)),
            trimMat
          );
          leverPost.position.set(-0.72, 0.86, 0.16);
          const leverKnob = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 }))
          );
          leverKnob.position.set(-0.72, 1.06, 0.16);
          propGrp.add(leverPost, leverKnob);
        } else if (activeRoom.cluePropKind === 'shop-lever') {
          shopPropGroup = new THREE.Group();
          shopPropGroup.position.set(0, 0.84, 0);
          const awning = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.95, 0.18, 0.56)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }))
          );
          awning.position.set(0.12, 0.28, 0);
          const bell = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.14, 14)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.65, roughness: 0.28 }))
          );
          bell.position.set(-0.22, -0.02, 0.12);
          const runnerArrow = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.14, 0.44, 8)),
            mintMat
          );
          runnerArrow.rotation.z = -Math.PI / 2;
          runnerArrow.position.set(0.28, 0, 0);
          shopPropGroup.add(awning, bell, runnerArrow);
          propGrp.add(shopPropGroup);

          const leverPost = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10)),
            trimMat
          );
          leverPost.position.set(-0.72, 0.86, 0.16);
          const leverKnob = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.11, 12, 10)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }))
          );
          leverKnob.position.set(-0.72, 1.06, 0.16);
          propGrp.add(leverPost, leverKnob);
        } else if (activeRoom.cluePropKind === 'scales') {
          const brassMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.32 })
          );
          const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.09, 0.58, 12)), brassMat);
          stand.position.set(0, 0.96, 0);
          propGrp.add(stand);

          scalesBeamGroup = new THREE.Group();
          scalesBeamGroup.position.set(0, 1.22, 0);
          const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.06, 0.08)), brassMat);
          const panL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 0.08, 14)), mintMat);
          panL.position.set(-0.42, -0.18, 0);
          const panR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.12, 0.08, 14)), trimMat);
          panR.position.set(0.42, -0.18, 0);
          scalesBeamGroup.add(beam, panL, panR);
          propGrp.add(scalesBeamGroup);
        } else if (activeRoom.cluePropKind === 'bond-bridge') {
          const nodeL = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.18, 14, 12)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }))
          );
          nodeL.position.set(-0.38, 0.88, 0);
          const nodeR = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.18, 14, 12)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 }))
          );
          nodeR.position.set(0.38, 0.88, 0);
          const arch = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.38, 0.06, 10, 20, Math.PI)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0x10b981,
                emissive: 0x059669,
                emissiveIntensity: 0.55,
              })
            )
          );
          arch.position.set(0, 0.88, 0);
          propGrp.add(nodeL, nodeR, arch);
        } else if (activeRoom.cluePropKind === 'mint-box') {
          const boxBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.42, 0.54)), mintMat);
          boxBody.position.set(0, 0.91, 0);
          const flapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.5)), mintMat);
          flapL.position.set(-0.42, 1.18, 0);
          flapL.rotation.z = 0.55;
          const flapR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.04, 0.5)), mintMat);
          flapR.position.set(0.42, 1.18, 0);
          flapR.rotation.z = -0.55;
          const glow = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.12, 12, 10)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xfde68a,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.9,
              })
            )
          );
          glow.position.set(0, 1.12, 0);
          propGrp.add(boxBody, flapL, flapR, glow);
        } else if (activeRoom.cluePropKind === 'weather-vane') {
          const mast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 0.58, 10)), trimMat);
          mast.position.set(0, 0.96, 0);
          propGrp.add(mast);

          weatherVaneGroup = new THREE.Group();
          weatherVaneGroup.position.set(0, 1.24, 0);
          const arrow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.07, 0.08)), mintMat);
          const sun = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.65 }))
          );
          sun.position.set(0.44, 0.06, 0);
          const drop = new THREE.Mesh(
            trackGeo(new THREE.ConeGeometry(0.12, 0.24, 10)),
            trackMat(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }))
          );
          drop.position.set(-0.44, 0.06, 0);
          weatherVaneGroup.add(arrow, sun, drop);
          propGrp.add(weatherVaneGroup);
        } else if (activeRoom.cluePropKind === 'surface-mask') {
          const innerCore = new THREE.Mesh(
            trackGeo(new THREE.OctahedronGeometry(0.22, 0)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xf59e0b,
                emissive: 0xd97706,
                emissiveIntensity: 0.75,
              })
            )
          );
          innerCore.position.set(0, 1.0, 0);
          surfaceMaskShell = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.62, 0.56, 0.1)),
            trackMat(
              new THREE.MeshStandardMaterial({
                color: 0xc4b5fd,
                transparent: true,
                opacity: 0.68,
                roughness: 0.25,
              })
            )
          );
          surfaceMaskShell.position.set(0, 1.0, 0.26);
          propGrp.add(innerCore, surfaceMaskShell);
        } else if (activeRoom.cluePropKind === 'felt-damper') {
          const padMat = trackMat(
            new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.92, metalness: 0.0 })
          );
          const padL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.52, 0.44)), padMat);
          padL.position.set(-0.32, 0.94, 0);
          const padR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.52, 0.44)), padMat);
          padR.position.set(0.32, 0.94, 0);
          const capPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.18, 0.46)), padMat);
          capPad.position.set(0, 1.2, 0);
          damperRing = new THREE.Mesh(
            trackGeo(new THREE.TorusGeometry(0.18, 0.035, 10, 20)),
            mintMat
          );
          damperRing.position.set(0, 0.94, 0);
          propGrp.add(padL, padR, capPad, damperRing);
        }

        // Bug 1 Fix: Anchor clue sentence flat on the floor strip clear of rail (z=0.19) and block pads (z>=1.20)
        // so all 4 target plaques remain 100% unobstructed from the player camera sightline.
        const clueTex = trackTex(createClueSignTex(activeRoom.clueSentence, activeRoom.accentHex, maxAniso));
        const sign = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(4.2, 0.46)),
          trackMat(
            new THREE.MeshBasicMaterial({
              map: clueTex,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
              depthWrite: false,
            })
          )
        );
        sign.rotation.x = -Math.PI / 2;
        sign.position.set(0, 0.024, 0.56);
        scene.add(sign);

        const propHit = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(pedW + 0.4, 1.45, 1.1)),
          hitInvisibleMat
        );
        propHit.position.set(0, 0.72, 0);
        propHit.userData.isClueProp = true;
        propHitMeshes.push(propHit);
        propGrp.add(propHit);
        scene.add(propGrp);

        // Bug 2 Fix: Ground spill crate flush on the floor (y=0.33 for 0.66m-tall box) in clear flank corner
        const crateGrp = new THREE.Group();
        crateGrp.position.set(activeRoom.spillOrigin.x, 0.33, activeRoom.spillOrigin.z);
        const crateBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.66, 0.76)), woodMat);
        crateBox.rotation.y = activeRoom.spillOrigin.x < 0 ? 0.16 : -0.16;
        crateBox.castShadow = !isSoftwareGl;
        crateBox.receiveShadow = true;
        crateGrp.add(crateBox);
        scene.add(crateGrp);

        // Stone assembly rail in front of prop
        const railW = Math.max(1.8, activeRoom.requiredBlockIds.length * 1.15 + 0.45);
        const railBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railW, 0.18, 0.68)), trimMat);
        railBase.position.set(0, 0.09, -0.15);
        railBase.receiveShadow = true;
        scene.add(railBase);

        railBeam = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(railW - 0.14, 0.05, 0.1)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x059669,
              emissiveIntensity: 0.7,
              roughness: 0.3,
            })
          )
        );
        railBeam.position.set(0, 0.21, -0.44);
        railBeam.visible = false;
        scene.add(railBeam);

        // Bug 2 Fix: Sanitize every block resting pad against room colliders (crate, pedestal, pillars, walls)
        const safePadLayout = getSleuthpawyRoomPhysicsLayout(roomId, false);

        // Morpheme Blocks with CanvasTexture vector stickers & silhouette notches
        activeRoom.blocks.forEach((rawBlk) => {
          const w = rawBlk.text.length >= 5 ? 0.94 : 0.72;
          const h = 0.48;
          const d = 0.48;
          const safePad = sanitizeBlockPadPosition(rawBlk.padPos, w / 2, d / 2, safePadLayout);
          const blk: SleuthpawyRoomBlockSpec =
            safePad.x === rawBlk.padPos.x && safePad.z === rawBlk.padPos.z
              ? rawBlk
              : { ...rawBlk, padPos: safePad };

          const pad = new THREE.Mesh(
            trackGeo(new THREE.RingGeometry(0.24, 0.36, 24)),
            trackMat(
              new THREE.MeshBasicMaterial({
                color: accentNum,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.36,
              })
            )
          );
          pad.rotation.x = -Math.PI / 2;
          pad.position.set(blk.padPos.x, 0.018, blk.padPos.z);
          scene.add(pad);

          const shadow = new THREE.Mesh(
            trackGeo(new THREE.PlaneGeometry(0.72, 0.72)),
            trackMat(
              new THREE.MeshBasicMaterial({
                color: 0x0f172a,
                transparent: true,
                opacity: 0.2,
                depthWrite: false,
              })
            )
          );
          shadow.rotation.x = -Math.PI / 2;
          shadow.position.set(blk.padPos.x, 0.015, blk.padPos.z);
          scene.add(shadow);

          const pal = BLOCK_THEME[blk.kind];
          const grp = new THREE.Group();
          grp.position.set(activeRoom.spillOrigin.x, activeRoom.spillOrigin.y, activeRoom.spillOrigin.z);

          const bodyMesh = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(w, h, d)),
            trackMat(new THREE.MeshStandardMaterial({ color: pal.bodyHex, roughness: 0.5 }))
          );
          bodyMesh.castShadow = !isSoftwareGl;

          const frontTex = trackTex(createBlockFaceTex(blk.text, blk.kind, blk.sticker, maxAniso, false));
          const topTex = trackTex(createBlockFaceTex(blk.text, blk.kind, blk.sticker, maxAniso, true));
          const frontMat = trackMat(new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.42 }));
          const topMat = trackMat(new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.42 }));

          const fFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 0.03, h - 0.04)), frontMat);
          fFace.position.z = d / 2 + 0.005;
          const tFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w - 0.04, d - 0.04)), topMat);
          tFace.rotation.x = -Math.PI / 2;
          tFace.position.y = h / 2 + 0.005;

          const hit = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(w + 0.24, h + 0.28, d + 0.24)),
            hitInvisibleMat
          );
          hit.userData.blockId = blk.id;
          blockHitMeshes.push(hit);

          grp.add(bodyMesh, fFace, tFace, hit);
          scene.add(grp);

          blockEntries.push({
            spec: blk,
            group: grp,
            shadow,
            bounceTimer: 0,
            frontMat,
            topMat,
            currentSticker: blk.sticker,
          });
        });
      }

      // Bonus Cinema Room Projection Screen & Live POV Elements
      if (activeRoom.mechanic === 'cinema-pov') {
        const frame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(7.2, 3.1, 0.28)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 }))
        );
        frame.position.set(0, 2.05, -4.45);
        scene.add(frame);

        const screen = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(6.6, 2.6)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x0b1220,
              emissive: 0x1e293b,
              emissiveIntensity: 0.45,
              roughness: 0.3,
            })
          )
        );
        screen.position.set(0, 2.05, -4.28);
        scene.add(screen);

        // 'see' fast peripheral bird flash
        cinemaBirdMesh = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.18, 0.5, 6)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0ea5e9,
              emissiveIntensity: 0.9,
            })
          )
        );
        cinemaBirdMesh.rotation.z = -Math.PI / 2;
        cinemaBirdMesh.position.set(-2.6, 2.35, -4.1);
        scene.add(cinemaBirdMesh);

        // 'look' focused spotlight cone aimed at lantern
        cinemaLanternMesh = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.38, 12)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xfbbf24,
              emissive: 0xf59e0b,
              emissiveIntensity: 0.9,
            })
          )
        );
        cinemaLanternMesh.position.set(0.0, 1.5, -4.08);
        scene.add(cinemaLanternMesh);

        cinemaSpotCone = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(0.85, 2.1, 20, 1, true)),
          trackMat(
            new THREE.MeshBasicMaterial({
              color: 0xfde68a,
              transparent: true,
              opacity: 0.28,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          )
        );
        cinemaSpotCone.position.set(0.0, 2.25, -4.02);
        scene.add(cinemaSpotCone);

        // 'watch' tracked glowing ball bouncing across time
        cinemaBallMesh = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.26, 16, 14)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x6ed3a7,
              emissive: 0x10b981,
              emissiveIntensity: 0.85,
            })
          )
        );
        cinemaBallMesh.position.set(0, 1.7, -4.08);
        scene.add(cinemaBallMesh);
      }

      // 4 Physical Answer Targets (Doors / Shelves / Stage Doors / Cinema Seats)
      const initialOrder = propsRef.current.targetSlotOrder;
      activeRoom.targets.forEach((tgt) => {
        const mappedIdx =
          initialOrder && initialOrder.length === activeRoom.targets.length
            ? initialOrder.indexOf(tgt.id)
            : -1;
        const startSlotX =
          mappedIdx >= 0 && mappedIdx < TARGET_SLOT_X.length
            ? TARGET_SLOT_X[mappedIdx]
            : tgt.position.x;

        const tGrp = new THREE.Group();
        tGrp.position.set(startSlotX, 0, tgt.position.z);

        const isSeat = tgt.style === 'cinema-seat';
        const dW = isSeat ? 1.48 : 1.55;
        const dH = isSeat ? 0.62 : 2.3;
        const dD = isSeat ? 0.92 : 0.26;

        const doorMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: isSeat ? 0x0ea5e9 : accentNum,
            emissive: 0xfbbf24,
            emissiveIntensity: 0,
            roughness: 0.55,
            metalness: 0.08,
            transparent: true,
            opacity: 1,
          })
        );
        const doorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(dW, dH, dD)), doorMat);
        doorMesh.position.y = dH / 2;
        doorMesh.castShadow = !isSoftwareGl;
        doorMesh.receiveShadow = true;

        const bTex = trackTex(createTargetBannerTex(tgt.label, tgt.icon, activeRoom.accentHex, maxAniso));
        const bannerMat = trackMat(
          new THREE.MeshStandardMaterial({
            map: bTex,
            roughness: 0.35,
            transparent: true,
            opacity: 1,
          })
        );
        const banner = new THREE.Mesh(
          trackGeo(new THREE.PlaneGeometry(1.36, 1.36)),
          bannerMat
        );
        if (isSeat) {
          banner.rotation.x = -0.35;
          banner.position.set(0, 0.92, 0.16);
        } else {
          banner.position.set(0, 1.35, dD / 2 + 0.018);
        }

        const hitMesh = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(dW + 0.2, Math.max(dH, 1.8), 1.0)),
          hitInvisibleMat
        );
        hitMesh.position.y = Math.max(dH, 1.8) / 2;
        hitMesh.userData.targetId = tgt.id;
        targetHitMeshes.push(hitMesh);

        tGrp.add(doorMesh, banner, hitMesh);
        scene.add(tGrp);

        targetEntries.push({
          spec: tgt,
          group: tGrp,
          doorMesh,
          bannerMat,
          baseY: 0,
          baseX: tgt.position.x,
          currentSlotX: startSlotX,
          shakeTimer: 0,
        });
      });
    }

    // Raycasting & input (strictly scoped to active room)
    const raycaster = new THREE.Raycaster();
    let clickTarget: { x: number; z: number } | null = null;
    let catYaw = Math.PI;
    let walkPhase = 0;
    let spillElapsed = 0;
    let lastSpillNonce = spillNonce;
    let lastBounceNonce = bouncedBlockNonce?.nonce ?? -1;
    let lastShakeNonce = shakeTargetNonce?.nonce ?? -1;
    let lastContrastForBrush = contrastVariant;
    const keys = new Set<string>();
    const pointerDownPos = { x: 0, y: 0 };
    // Hub auto-enter transition lock, one-shot trigger guard, and re-entry cooldown
    let enteringDoorId: SleuthpawyWingId | null = null;
    let doorEntryTimer = 0;
    let doorEntryDuration = 0.34;
    let doorEntryCommitted = false;
    let doorEntryCooldownUntilMs = performance.now() + 550;

    const beginEnterHubDoor = (wingId: SleuthpawyWingId) => {
      if (!isHub || enteringDoorId !== null || doorEntryCommitted) return;
      if (performance.now() < doorEntryCooldownUntilMs) return;
      enteringDoorId = wingId;
      doorEntryCommitted = false;
      doorEntryDuration = propsRef.current.reducedMotion ? 0.08 : 0.34;
      doorEntryTimer = doorEntryDuration;
      clickTarget = null;
      keys.clear();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (enteringDoorId !== null) return;
      keys.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (enteringDoorId !== null) return;
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 9) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);
      const p = propsRef.current;

      // 1) Cat tap
      if (raycaster.intersectObjects([playerCat.root], true).length > 0) {
        p.onCatTap?.();
        return;
      }

      // 2) Hub archways (same guarded transition as threshold walk-in)
      if (isHub) {
        const archHits = raycaster.intersectObjects(hubArchHitMeshes, false);
        const wingId = archHits[0]?.object?.userData?.wingId as SleuthpawyWingId | undefined;
        if (wingId) {
          beginEnterHubDoor(wingId);
          return;
        }
      }

      // 3) Room blocks (tap-to-magnetize!)
      if (!isHub && blockHitMeshes.length > 0) {
        const blkHits = raycaster.intersectObjects(blockHitMeshes, false);
        const blkId = blkHits[0]?.object?.userData?.blockId as string | undefined;
        if (blkId) {
          const entry = blockEntries.find((be) => be.spec.id === blkId);
          if (entry) {
            p.onPickBlock(entry.spec);
            return;
          }
        }
      }

      // 4) Clue prop / Contrast A-B lever
      if (!isHub && propHitMeshes.length > 0) {
        if (raycaster.intersectObjects(propHitMeshes, false).length > 0) {
          if (activeRoom?.mechanic === 'contrast-ab') {
            p.onToggleContrastVariant();
          } else {
            p.onInspectClueProp();
          }
          return;
        }
      }

      // 5) 4 Physical targets / 3 Cinema seats
      if (!isHub && targetHitMeshes.length > 0) {
        const tgtHits = raycaster.intersectObjects(targetHitMeshes, false);
        const tgtId = tgtHits[0]?.object?.userData?.targetId as string | undefined;
        if (tgtId) {
          const tEntry = targetEntries.find((te) => te.spec.id === tgtId);
          if (tEntry) {
            if (activeRoom?.mechanic === 'cinema-pov') {
              const beat = tEntry.spec.id.replace('cinema-', '') as 'see' | 'look' | 'watch';
              p.onSelectCinemaBeat(beat);
            } else {
              p.onCommitTarget(tEntry.spec);
            }
            return;
          }
        }
      }

      // 6) Tap-to-walk on floor (strictly clamped to active room)
      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const layout = getSleuthpawyRoomPhysicsLayout(roomId, p.roomSolved);
        const safe = resolveCatWorldCollisions(
          { x: _hitPoint.x, y: 0, z: _hitPoint.z },
          layout,
          { catRadius: 0.4 }
        );
        clickTarget = { x: safe.x, z: safe.z };
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let cancelPending: (() => void) | null = null;
    let disposed = false;
    let contextLost = false;
    let pausedForHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastHubSignature = `${propsRef.current.solvedDetectiveIds.join(',')}|${propsRef.current.cinemaBonusWatched ? 1 : 0}`;

    // Bug 4 Fix: WebGL context-loss & auto-recovery handlers
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelPending?.();
      cancelPending = null;
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      if (contextRestoreCountRef.current < 3) {
        contextRestoreCountRef.current += 1;
        setMountRetryNonce((n) => n + 1);
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Pre-warm shaders & render first frame synchronously to avoid black flash
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);

    const scheduleNext = () => {
      if (disposed || contextLost || pausedForHidden || propsRef.current.staticSceneMode) return;
      cancelPending?.();
      cancelPending = scheduleWebGLFrame(
        renderer,
        isSoftwareGl,
        () => disposed || contextLost || pausedForHidden || Boolean(propsRef.current.staticSceneMode),
        tick,
        80
      );
    };

    const tick = () => {
      if (disposed || contextLost || pausedForHidden) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const p = propsRef.current;
      const speedScale = p.slowMoActive ? 0.45 : 1;
      const dt = rawDt * speedScale;
      elapsed += dt;
      spillElapsed += dt;

      // Keep Hub lantern states & sign counters fresh without destroying WebGLRenderer
      if (isHub && hubWingEntries.length > 0) {
        const sig = `${p.solvedDetectiveIds.join(',')}|${p.cinemaBonusWatched ? 1 : 0}`;
        if (sig !== lastHubSignature) {
          lastHubSignature = sig;
          hubWingEntries.forEach((entry) => {
            const lp = computeWingLanternProgress(
              entry.wing,
              p.solvedDetectiveIds,
              p.cinemaBonusWatched
            );
            const oldSign = entry.signMat.map;
            entry.signMat.map = trackTex(
              createHubArchTex(
                entry.wing.title,
                entry.wing.subtitle,
                lp.litCount,
                lp.totalCount,
                lp.hasBonus,
                entry.wing.accentHex,
                maxAniso
              )
            );
            entry.signMat.needsUpdate = true;
            disposeTex(oldSign);
            entry.lanternMats.forEach((lm, idx) => {
              const lit = Boolean(lp.lanternStates[idx]);
              lm.color.setHex(lit ? 0xfbbf24 : 0x64748b);
              lm.emissive.setHex(lit ? 0xf59e0b : 0x0f172a);
              lm.emissiveIntensity = lit ? 1.1 : 0.04;
            });
          });
        }
      }

      if (p.spillNonce !== lastSpillNonce) {
        lastSpillNonce = p.spillNonce;
        spillElapsed = 0;
        if (!isHub && activeRoom) {
          body.pos.x = activeRoom.spawnPos.x;
          body.pos.z = activeRoom.spawnPos.z;
          clickTarget = null;
        }
      }

      if (p.bouncedBlockNonce && p.bouncedBlockNonce.nonce !== lastBounceNonce) {
        lastBounceNonce = p.bouncedBlockNonce.nonce;
        const found = blockEntries.find((be) => be.spec.id === p.bouncedBlockNonce!.blockId);
        if (found) found.bounceTimer = 0.55;
      }

      if (p.shakeTargetNonce && p.shakeTargetNonce.nonce !== lastShakeNonce) {
        lastShakeNonce = p.shakeTargetNonce.nonce;
        const found = targetEntries.find((te) => te.spec.id === p.shakeTargetNonce!.targetId);
        if (found) found.shakeTimer = 0.5;
      }

      // Dynamic sticker toggle on contrast root block (wd-brush & wd-run)
      const contrastCfg = activeRoom?.contrastLabels;
      if (contrastCfg && p.contrastVariant !== lastContrastForBrush) {
        lastContrastForBrush = p.contrastVariant;
        const rootEntry = blockEntries.find((be) => be.spec.id === contrastCfg.blockId);
        if (rootEntry && rootEntry.frontMat && rootEntry.topMat) {
          const nextSticker: BlockStickerId =
            p.contrastVariant === 'B' ? contrastCfg.stickerB : contrastCfg.stickerA;
          rootEntry.currentSticker = nextSticker;
          const oldF = rootEntry.frontMat.map;
          const oldT = rootEntry.topMat.map;
          rootEntry.frontMat.map = trackTex(
            createBlockFaceTex(rootEntry.spec.text, 'root', nextSticker, maxAniso, false)
          );
          rootEntry.topMat.map = trackTex(
            createBlockFaceTex(rootEntry.spec.text, 'root', nextSticker, maxAniso, true)
          );
          rootEntry.frontMat.needsUpdate = true;
          rootEntry.topMat.needsUpdate = true;
          disposeTex(oldF);
          disposeTex(oldT);
        }
      }

      // Update cat movement (keyboard / optional touch joystick / tap-to-walk)
      const layout = getSleuthpawyRoomPhysicsLayout(roomId, p.roomSolved);
      let mx = p.touchVectorRef?.current.x ?? 0;
      let mz = p.touchVectorRef?.current.z ?? 0;
      if (keys.has('w') || keys.has('arrowup')) mz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) mz += 1;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;

      let moving = false;
      if (isHub && enteringDoorId !== null) {
        const activeWing = SLEUTHPAWY_HUB_WINGS.find((w) => w.id === enteringDoorId);
        if (activeWing) {
          doorEntryTimer = Math.max(0, doorEntryTimer - rawDt);
          const tNorm =
            doorEntryDuration > 0 ? 1 - doorEntryTimer / doorEntryDuration : 1;
          const lerpRate = p.reducedMotion ? 1 : Math.min(1, 10 * rawDt);
          body.pos.x = THREE.MathUtils.lerp(body.pos.x, activeWing.archX, lerpRate);
          body.pos.z = THREE.MathUtils.lerp(body.pos.z, activeWing.archZ - 0.12, lerpRate);
          catYaw += shortestAngleDiff(catYaw, Math.PI) * Math.min(1, 14 * rawDt);
          if (!p.reducedMotion) {
            playerCat.bodyPivot.position.y = Math.sin(tNorm * Math.PI) * 0.24;
            const scaleTuck = 1 - Math.max(0, tNorm - 0.45) * 0.28;
            playerCat.root.scale.setScalar(scaleTuck);
          } else {
            playerCat.bodyPivot.position.y = 0;
            playerCat.root.scale.setScalar(1);
          }
          if (doorEntryTimer <= 0 && !doorEntryCommitted) {
            doorEntryCommitted = true;
            doorEntryCooldownUntilMs = performance.now() + 900;
            const committedWingId = activeWing.id;
            enteringDoorId = null;
            playerCat.root.scale.setScalar(1);
            playerCat.bodyPivot.position.y = 0;
            doorEntryCommitted = false;
            p.onSelectHubWing(committedWingId);
          }
        }
      } else if (Math.hypot(mx, mz) > 0.06) {
        clickTarget = null;
        const len = Math.hypot(mx, mz) || 1;
        _moveVec.x = mx / len;
        _moveVec.z = mz / len;
        stepCatPhysics(body, layout, {
          rawDt: dt,
          moveDir: _moveVec,
          moveSpeed: 4.5,
          reducedMotion: p.reducedMotion,
        });
        const yaw = Math.atan2(_moveVec.x, _moveVec.z);
        catYaw += shortestAngleDiff(catYaw, yaw) * Math.min(1, 10 * rawDt);
        moving = true;
      } else if (clickTarget) {
        const dx = clickTarget.x - body.pos.x;
        const dz = clickTarget.z - body.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.24) {
          clickTarget = null;
        } else {
          _moveVec.x = dx / dist;
          _moveVec.z = dz / dist;
          stepCatPhysics(body, layout, {
            rawDt: dt,
            moveDir: _moveVec,
            moveSpeed: 4.6,
            reducedMotion: p.reducedMotion,
          });
          const yaw = Math.atan2(_moveVec.x, _moveVec.z);
          catYaw += shortestAngleDiff(catYaw, yaw) * Math.min(1, 10 * rawDt);
          moving = true;
        }
      }

      playerCat.root.position.set(body.pos.x, body.pos.y, body.pos.z);
      playerCat.root.rotation.y = catYaw;
      if (!(isHub && enteringDoorId !== null)) {
        if (moving && !p.reducedMotion) {
          walkPhase += dt * 11;
          playerCat.bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.06;
          playerCat.tailPivot.rotation.y = Math.sin(walkPhase * 0.8) * 0.35;
        } else if (!p.reducedMotion) {
          playerCat.bodyPivot.position.y = THREE.MathUtils.damp(
            playerCat.bodyPivot.position.y,
            p.roomSolved ? Math.abs(Math.sin(elapsed * 6.5)) * 0.14 : Math.sin(elapsed * 2.2) * 0.015,
            10,
            rawDt
          );
          playerCat.tailPivot.rotation.y = Math.sin(elapsed * 2.1) * 0.18;
        }
      }

      // Automatic Hub doorway detection & portal threshold glow (no click-to-enter required)
      if (isHub && hubWingEntries.length > 0) {
        const nearbyWing = resolveSleuthpawyHubDoorAtPosition(body.pos.x, body.pos.z);
        if (
          nearbyWing &&
          !p.staticSceneMode &&
          enteringDoorId === null &&
          !doorEntryCommitted &&
          performance.now() >= doorEntryCooldownUntilMs
        ) {
          beginEnterHubDoor(nearbyWing.id);
        }

        hubWingEntries.forEach((entry) => {
          const isEnteringThis = entry.wing.id === enteringDoorId;
          const isNearThis = nearbyWing?.id === entry.wing.id;
          const targetGlow = isEnteringThis
            ? 0.78
            : isNearThis
              ? p.reducedMotion
                ? 0.55
                : 0.48 + Math.sin(elapsed * 5.2) * 0.14
              : 0.18;
          entry.doorMat.emissiveIntensity = p.reducedMotion
            ? targetGlow
            : THREE.MathUtils.damp(entry.doorMat.emissiveIntensity, targetGlow, 10, rawDt);

          const targetRingScale = isEnteringThis ? 1.24 : isNearThis ? 1.12 : 0.96;
          const s = p.reducedMotion
            ? targetRingScale
            : THREE.MathUtils.damp(entry.thresholdRing.scale.x, targetRingScale, 10, rawDt);
          entry.thresholdRing.scale.set(s, s, 1);
          entry.ringMat.opacity = isEnteringThis ? 0.95 : isNearThis ? 0.85 : 0.42;
        });
      }

      walkRing.visible = Boolean(clickTarget);
      if (clickTarget) {
        walkRing.position.set(clickTarget.x, 0.024, clickTarget.z);
      }

      // Animate blocks (ballistic spill -> pad -> magnetic snap to stone rail OR decoy bounce)
      if (activeRoom) {
        const reqIds = activeRoom.requiredBlockIds;
        const railStartX = -((reqIds.length - 1) * 1.1) / 2;
        const collectedSet = new Set(p.collectedBlockIds);

        blockEntries.forEach((entry, idx) => {
          const isCollected = collectedSet.has(entry.spec.id);
          if (isCollected) {
            const slotIdx = Math.max(0, reqIds.indexOf(entry.spec.id));
            const targetX = railStartX + slotIdx * 1.1;
            const targetY = 0.42;
            const targetZ = -0.15;
            entry.group.position.x = p.reducedMotion
              ? targetX
              : THREE.MathUtils.damp(entry.group.position.x, targetX, 11, rawDt);
            entry.group.position.y = p.reducedMotion
              ? targetY
              : THREE.MathUtils.damp(entry.group.position.y, targetY, 11, rawDt);
            entry.group.position.z = p.reducedMotion
              ? targetZ
              : THREE.MathUtils.damp(entry.group.position.z, targetZ, 11, rawDt);
            entry.group.rotation.x = THREE.MathUtils.damp(entry.group.rotation.x, 0, 12, rawDt);
            entry.group.rotation.y = THREE.MathUtils.damp(entry.group.rotation.y, 0, 12, rawDt);
            entry.group.rotation.z = THREE.MathUtils.damp(entry.group.rotation.z, 0, 12, rawDt);
          } else {
            const sample = evaluateBlockSpill(
              entry.spec,
              activeRoom.spillOrigin,
              spillElapsed,
              idx,
              p.reducedMotion
            );
            let hopY = 0;
            if (entry.bounceTimer > 0) {
              entry.bounceTimer = Math.max(0, entry.bounceTimer - rawDt);
              if (!p.reducedMotion) {
                hopY = Math.sin((entry.bounceTimer / 0.55) * Math.PI * 2) * 0.22;
              }
            }
            entry.group.position.set(sample.x, Math.max(0.24, sample.y + hopY), sample.z);
            entry.group.rotation.set(sample.rotX, sample.rotY, sample.rotZ);

            // Walk-over auto-collect within 1.15m
            if (
              sample.settled &&
              entry.bounceTimer === 0 &&
              Math.hypot(body.pos.x - sample.x, body.pos.z - sample.z) <= 1.15
            ) {
              p.onPickBlock(entry.spec);
            }
          }
          entry.shadow.position.set(entry.group.position.x, 0.015, entry.group.position.z);
        });

        if (railBeam) {
          railBeam.visible =
            reqIds.length > 0 && reqIds.every((id) => collectedSet.has(id));
        }

        // Brush A/B prop live animation
        if (brushPropGroup) {
          if (p.contrastVariant === 'B' && !p.reducedMotion) {
            brushPropGroup.position.x = Math.sin(elapsed * 4.5) * 0.35;
            brushPropGroup.position.y = 0.96 + Math.abs(Math.sin(elapsed * 4.5)) * 0.08;
            brushPropGroup.rotation.z = Math.sin(elapsed * 4.5) * 0.22;
          } else {
            brushPropGroup.position.x = THREE.MathUtils.damp(brushPropGroup.position.x, 0, 8, rawDt);
            brushPropGroup.position.y = THREE.MathUtils.damp(brushPropGroup.position.y, 0.84, 8, rawDt);
            brushPropGroup.rotation.z = THREE.MathUtils.damp(brushPropGroup.rotation.z, 0, 8, rawDt);
          }
        }

        // Phase 2 clue prop gentle ambient animations (honoring reducedMotion)
        if (shopPropGroup) {
          if (p.contrastVariant === 'B' && !p.reducedMotion) {
            shopPropGroup.rotation.y = Math.sin(elapsed * 1.8) * 0.14;
            shopPropGroup.position.x = THREE.MathUtils.damp(shopPropGroup.position.x, 0, 8, rawDt);
          } else if (!p.reducedMotion) {
            shopPropGroup.position.x = Math.sin(elapsed * 5.2) * 0.24;
            shopPropGroup.rotation.y = THREE.MathUtils.damp(shopPropGroup.rotation.y, 0, 8, rawDt);
          } else {
            shopPropGroup.position.x = 0;
            shopPropGroup.rotation.y = 0;
          }
        }
        if (scalesBeamGroup) {
          scalesBeamGroup.rotation.z = p.reducedMotion
            ? -0.22
            : -0.2 + Math.sin(elapsed * 1.6) * 0.08;
        }
        if (weatherVaneGroup && !p.reducedMotion) {
          weatherVaneGroup.rotation.y = elapsed * 0.95;
        }
        if (surfaceMaskShell) {
          surfaceMaskShell.position.x = p.reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.18;
        }
        if (damperRing) {
          const s = p.reducedMotion ? 1 : 0.88 + Math.abs(Math.sin(elapsed * 2.2)) * 0.16;
          damperRing.scale.set(s, s, 1);
        }

        // Bonus Cinema Room POV projection animations
        if (activeRoom.mechanic === 'cinema-pov') {
          if (cinemaBirdMesh) {
            cinemaBirdMesh.visible = p.cinemaBeat === 'see';
            if (p.cinemaBeat === 'see') {
              const bx = p.reducedMotion ? 0 : (((elapsed * 2.8) % 5.6) - 2.8);
              cinemaBirdMesh.position.set(bx, 2.35, -4.1);
            }
          }
          if (cinemaSpotCone && cinemaLanternMesh) {
            const isLook = p.cinemaBeat === 'look';
            cinemaSpotCone.visible = isLook;
            cinemaLanternMesh.visible = isLook;
          }
          if (cinemaBallMesh) {
            cinemaBallMesh.visible = p.cinemaBeat === 'watch';
            if (p.cinemaBeat === 'watch') {
              const tx = p.reducedMotion ? 0 : Math.sin(elapsed * 1.45) * 2.25;
              const ty = p.reducedMotion ? 1.8 : 1.65 + Math.abs(Math.sin(elapsed * 2.9)) * 0.65;
              cinemaBallMesh.position.set(tx, ty, -4.08);
            }
          }
        }

        // Animate 4 physical targets (slide slot positions, lift when solved, gentle shake on miss, 50/50 dim)
        const dimmedSet = new Set(p.dimmedTargetIds);
        const order = p.targetSlotOrder;
        targetEntries.forEach((tEntry) => {
          const isDimmed = dimmedSet.has(tEntry.spec.id);
          const baseDoorCenterY = tEntry.spec.style === 'cinema-seat' ? 0.31 : 1.15;
          const isSolvedDoor = p.roomSolved && tEntry.spec.isCorrect && tEntry.spec.style !== 'cinema-seat';
          const targetY = baseDoorCenterY + (isSolvedDoor ? 2.45 : tEntry.baseY);
          tEntry.doorMesh.position.y = p.reducedMotion
            ? targetY
            : THREE.MathUtils.damp(tEntry.doorMesh.position.y, targetY, 7, rawDt);

          // Bug 3 Fix: Smoothly animate target X toward shuffled slot coordinate
          const slotIdx =
            order && order.length === targetEntries.length
              ? order.indexOf(tEntry.spec.id)
              : -1;
          const goalX =
            slotIdx >= 0 && slotIdx < TARGET_SLOT_X.length
              ? TARGET_SLOT_X[slotIdx]
              : tEntry.baseX;
          tEntry.currentSlotX = p.reducedMotion
            ? goalX
            : THREE.MathUtils.damp(tEntry.currentSlotX, goalX, 8.5, rawDt);

          if (tEntry.shakeTimer > 0) {
            tEntry.shakeTimer = Math.max(0, tEntry.shakeTimer - rawDt);
            const sx = p.reducedMotion ? 0 : Math.sin((tEntry.shakeTimer / 0.5) * Math.PI * 5) * 0.11;
            tEntry.group.position.x = tEntry.currentSlotX + sx;
          } else {
            tEntry.group.position.x = tEntry.currentSlotX;
          }

          const doorMat = tEntry.doorMesh.material as THREE.MeshStandardMaterial;
          const targetOp = isDimmed ? 0.28 : 1;
          doorMat.opacity = THREE.MathUtils.damp(doorMat.opacity, targetOp, 8, rawDt);
          tEntry.bannerMat.opacity = THREE.MathUtils.damp(tEntry.bannerMat.opacity, targetOp, 8, rawDt);

          // Brief telegraph glow before periodic slot rotation
          if (p.shuffleTelegraphActive && !p.reducedMotion && !isDimmed && !p.roomSolved) {
            doorMat.emissiveIntensity = 0.22 + Math.abs(Math.sin(elapsed * 14)) * 0.28;
          } else {
            doorMat.emissiveIntensity = THREE.MathUtils.damp(doorMat.emissiveIntensity, 0, 10, rawDt);
          }
        });
      }

      controls.update();
      renderer.render(scene, camera);
      scheduleNext();
    };

    const onVisibilityChange = () => {
      pausedForHidden = typeof document !== 'undefined' && document.hidden;
      if (pausedForHidden) {
        cancelPending?.();
        cancelPending = null;
        keys.clear();
      } else if (!contextLost) {
        lastTime = performance.now();
        tick();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    if (propsRef.current.staticSceneMode) {
      tick();
    } else {
      scheduleNext();
    }

    return () => {
      disposed = true;
      cancelPending?.();
      cancelPending = null;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texSet.forEach((t) => t.dispose());
      texSet.clear();
      playerCat.dispose();
      catMats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
    // Rebuild cleanly only when switching rooms, persona/outfit key, or explicit retry nonce.
  }, [roomId, catPersona, outfitsKey, professorAccessories, mountRetryNonce]);

  if (webglFallback) {
    return (
      <div
        data-testid="sleuthpawy-room-stage-fallback"
        className={`flex flex-col items-center justify-center gap-3 bg-slate-900 text-slate-200 text-sm p-6 text-center ${className}`}
      >
        <p>3D view paused or unavailable — retry or open Quick Word &amp; Case View.</p>
        <button
          type="button"
          onClick={() => {
            contextRestoreCountRef.current = 0;
            setWebglFallback(false);
            setMountRetryNonce((n) => n + 1);
          }}
          className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
        >
          Retry 3D View
        </button>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="sleuthpawy-room-stage"
      className={`w-full h-full touch-none select-none overflow-hidden ${className}`}
    />
  );
};
