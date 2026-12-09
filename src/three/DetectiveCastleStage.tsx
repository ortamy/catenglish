import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Cat, Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import {
  CatPhysicsBody,
  createCatPhysicsBody,
  resolveCatWorldCollisions,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  CASTLE_PROPS,
  CASTLE_ROOMS,
  CASTLE_WORD_BLOCKS,
  CastleWordBlockKind,
  CastleWordBlockSpec,
  findNearbyCollectibleBlock,
  getCastlePhysicsLayout,
  getRoomForZ,
} from '../engine/detectiveCastleWorld';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';

export interface DetectiveCastleStageProps {
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  collectedBlockIds: string[];
  unlockedRoomIds: string[];
  jumpNonce?: number;
  teleportRequest?: { roomId: string; nonce: number } | null;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onCollectBlock: (block: CastleWordBlockSpec) => void;
  onRoomChange?: (roomId: string) => void;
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

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

const BLOCK_STYLES: Record<
  CastleWordBlockKind,
  { bodyHex: number; rimHex: number; bg: string; border: string; badge: string }
> = {
  prefix: {
    bodyHex: 0xd1fae5,
    rimHex: 0x10b981,
    bg: '#ECFDF5',
    border: '#10B981',
    badge: 'PREFIX',
  },
  root: {
    bodyHex: 0xffffff,
    rimHex: 0x334155,
    bg: '#FFFFFF',
    border: '#334155',
    badge: 'ROOT',
  },
  suffix: {
    bodyHex: 0xfef3c7,
    rimHex: 0xd97706,
    bg: '#FFFBEB',
    border: '#D97706',
    badge: 'SUFFIX',
  },
  preposition: {
    bodyHex: 0xe0f2fe,
    rimHex: 0x0284c7,
    bg: '#F0F9FF',
    border: '#0284C7',
    badge: 'PREP',
  },
};

function createBrickWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#E2D8CC'; // soft stone mortar
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  const tones = ['#D6C7B5', '#CEBEAB', '#DECFC0', '#CBB9A5', '#D9C8B4'];

  for (let r = 0; r < rows; r += 1) {
    const offset = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = -1; c <= cols; c += 1) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      ctx.fillStyle = tones[(r * 5 + c + 8) % tones.length];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 5);
      ctx.fill();

      // subtle top highlight
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 4, y + 3, w - 8, 5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createFlagstoneFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#CBD5CF'; // cool stone grout
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  const tiles = ['#EAEFEA', '#E3EAE6', '#EEF3EF', '#DEE6E1'];
  for (let r = 0; r < 4; r += 1) {
    const offset = r % 2 === 1 ? 64 : 0;
    for (let c = -1; c <= 4; c += 1) {
      const x = c * step + offset + 4;
      const y = r * step + 4;
      ctx.fillStyle = tiles[(r * 3 + c + 6) % tiles.length];
      ctx.beginPath();
      ctx.roundRect(x, y, step - 8, step - 8, 8);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 11);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBlockLabelTexture(
  block: CastleWordBlockSpec,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const style = BLOCK_STYLES[block.kind];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = style.bg;
  ctx.fillRect(0, 0, 512, 320);

  ctx.lineWidth = 14;
  ctx.strokeStyle = style.border;
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 284, 28);
  ctx.stroke();

  // Top accent bar
  ctx.fillStyle = style.border;
  ctx.beginPath();
  ctx.roundRect(36, 34, 440, 16, 8);
  ctx.fill();

  // Kind tag
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = style.border;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.badge, 256, 82);

  // Word text scaled to fit cleanly
  let fontSize = 112;
  while (fontSize > 44) {
    ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(block.text).width <= 410) break;
    fontSize -= 6;
  }
  ctx.fillStyle = '#0F172A';
  ctx.fillText(block.text, 256, 192);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGateBannerTexture(roomNum: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.roundRect(4, 4, 248, 88, 16);
  ctx.fill();

  ctx.lineWidth = 4;
  ctx.strokeStyle = '#FBBF24';
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 80, 14);
  ctx.stroke();

  ctx.fillStyle = '#FEF3C7';
  ctx.font = '800 32px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`GATE ${roomNum}`, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

export const DetectiveCastleStage: React.FC<DetectiveCastleStageProps> = ({
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  collectedBlockIds,
  unlockedRoomIds,
  jumpNonce = 0,
  teleportRequest = null,
  touchVectorRef,
  onCollectBlock,
  onRoomChange,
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
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const stateRef = useRef({
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    collectedBlockIds,
    unlockedRoomIds,
    touchVectorRef,
    onCollectBlock,
    onRoomChange,
    onCatTap,
    physicsBody: createCatPhysicsBody({ x: 0, y: 0, z: 11.4 }) as CatPhysicsBody,
    catYaw: Math.PI,
    walkCycle: 0,
    jumpQueued: false,
    clickTarget: null as { x: number; z: number } | null,
    hoveredBlockId: null as string | null,
    currentRoomId: 'entrance-hall',
    lastJumpNonce: jumpNonce,
    lastTeleportNonce: teleportRequest?.nonce ?? 0,
    keys: new Set<string>(),
    syncAppearanceNow: null as (() => void) | null,
    teleportNow: null as ((roomId: string) => void) | null,
    cameraResetRequested: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.professorAccessories = professorAccessories;
    s.reducedMotion = reducedMotion;
    s.collectedBlockIds = collectedBlockIds;
    s.unlockedRoomIds = unlockedRoomIds;
    s.touchVectorRef = touchVectorRef;
    s.onCollectBlock = onCollectBlock;
    s.onRoomChange = onRoomChange;
    s.onCatTap = onCatTap;

    if (jumpNonce !== s.lastJumpNonce) {
      s.lastJumpNonce = jumpNonce;
      if (!reducedMotion) {
        s.jumpQueued = true;
      }
    }
    if (teleportRequest && teleportRequest.nonce !== s.lastTeleportNonce) {
      s.lastTeleportNonce = teleportRequest.nonce;
      s.teleportNow?.(teleportRequest.roomId);
    }
    s.syncAppearanceNow?.();
  }, [
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    collectedBlockIds,
    unlockedRoomIds,
    jumpNonce,
    teleportRequest,
    touchVectorRef,
    onCollectBlock,
    onRoomChange,
    onCatTap,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    threeScene.background = new THREE.Color(0xeaf2ee);
    threeScene.fog = new THREE.Fog(0xeaf2ee, 22, 50);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    threeScene.environment = envTex;
    threeScene.environmentIntensity = 0.72;
    pmrem.dispose();

    const spawn = CASTLE_ROOMS[0].spawnPos;
    stateRef.current.physicsBody = createCatPhysicsBody({ x: spawn.x, y: 0, z: spawn.z });
    stateRef.current.catYaw = Math.PI; // face North toward Gate 1
    stateRef.current.clickTarget = null;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(spawn.x, 4.9, spawn.z + 6.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.enablePan = false;
    controls.minDistance = 4.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.target.set(spawn.x, 1.0, spawn.z - 1.2);
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight(0xf8fffb, 0x9fb2a8, 0.78);
    threeScene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff7e6, 1.45);
    dirLight.position.set(8, 16, 12);
    dirLight.castShadow = !isSoftwareGl;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 48;
    dirLight.shadow.camera.left = -10;
    dirLight.shadow.camera.right = 10;
    dirLight.shadow.camera.top = 18;
    dirLight.shadow.camera.bottom = -28;
    dirLight.shadow.bias = -0.0005;
    threeScene.add(dirLight);

    // Track disposable geometries, materials, textures
    const disposables: { dispose: () => void }[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    const mats = createCatMaterialLibrary(maxAniso);
    const brickTex = trackTex(createBrickWallTexture(maxAniso));
    const floorTex = trackTex(createFlagstoneFloorTexture(maxAniso));

    const brickMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: brickTex,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const trimStoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xbec9c2,
        roughness: 0.72,
        metalness: 0.05,
      })
    );
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.85,
        metalness: 0.02,
      })
    );
    const carpetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2a9d74,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const carpetTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf6c453,
        roughness: 0.55,
        metalness: 0.15,
      })
    );
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9c6b43,
        roughness: 0.72,
        metalness: 0.05,
      })
    );
    const darkMetalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.4,
        metalness: 0.65,
      })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0x78350f,
        emissiveIntensity: 0.25,
        roughness: 0.32,
        metalness: 0.72,
      })
    );
    const torchGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
        roughness: 0.3,
      })
    );

    const castleGroup = new THREE.Group();
    threeScene.add(castleGroup);

    // Flagstone Castle Floor (x: [-6.4, 6.4], z: [-29, 15] -> 12.8 x 44)
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.8, 0.3, 44.0)), floorMat);
    floorMesh.position.set(0, -0.15, -7.0);
    floorMesh.receiveShadow = true;
    castleGroup.add(floorMesh);

    // Emerald & Gold Castle Carpet Runner
    const runnerMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.025, 39.2)), carpetMat);
    runnerMesh.position.set(0, 0.014, -6.4);
    runnerMesh.receiveShadow = true;
    const runnerTrimL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.1, 0.028, 39.2)),
      carpetTrimMat
    );
    runnerTrimL.position.set(-0.9, 0.015, -6.4);
    const runnerTrimR = runnerTrimL.clone();
    runnerTrimR.position.x = 0.9;
    castleGroup.add(runnerMesh, runnerTrimL, runnerTrimR);

    // Outer Perimeter Brick Walls (Left, Right, South, North)
    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.8, 3.5, 44.0));
    const wallBrickSideTex = brickTex.clone();
    wallBrickSideTex.needsUpdate = true;
    wallBrickSideTex.repeat.set(9, 1.5);
    trackTex(wallBrickSideTex);
    const sideWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: wallBrickSideTex,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const leftWall = new THREE.Mesh(sideWallGeo, sideWallMat);
    leftWall.position.set(-6.05, 1.75, -7.0);
    leftWall.receiveShadow = true;
    const rightWall = new THREE.Mesh(sideWallGeo, sideWallMat);
    rightWall.position.set(6.05, 1.75, -7.0);
    rightWall.receiveShadow = true;

    const endWallGeo = trackGeo(new THREE.BoxGeometry(12.9, 3.6, 0.8));
    const southWall = new THREE.Mesh(endWallGeo, brickMat);
    southWall.position.set(0, 1.8, 14.65);
    const northWall = new THREE.Mesh(endWallGeo, brickMat);
    northWall.position.set(0, 1.8, -28.65);
    castleGroup.add(leftWall, rightWall, southWall, northWall);

    // Crenellations along North Wall & Side Walls
    const merlonGeo = trackGeo(new THREE.BoxGeometry(0.85, 0.45, 0.65));
    for (let x = -5.2; x <= 5.2; x += 1.7) {
      const m = new THREE.Mesh(merlonGeo, trimStoneMat);
      m.position.set(x, 3.82, -28.65);
      castleGroup.add(m);
    }

    // Wall Lantern Sconces along rooms
    const sconceBracketGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.14));
    const sconceLanternGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 8));
    [-5.55, 5.55].forEach((wx) => {
      [11.5, 7.2, 1.5, -3.5, -9.5, -14.8, -20.5, -25.8].forEach((wz) => {
        const bracket = new THREE.Mesh(sconceBracketGeo, darkMetalMat);
        bracket.position.set(wx + (wx < 0 ? 0.15 : -0.15), 2.1, wz);
        const lantern = new THREE.Mesh(sconceLanternGeo, torchGlowMat);
        lantern.position.set(wx + (wx < 0 ? 0.25 : -0.25), 2.28, wz);
        castleGroup.add(bracket, lantern);
      });
    });

    // Partition Walls + Archways + Lockable Animated Gates
    interface GateEntry {
      roomId: string;
      gateMeshGroup: THREE.Group;
      crestMat: THREE.MeshStandardMaterial;
      closedY: number;
      openY: number;
    }
    const gateEntries: GateEntry[] = [];
    const wingGeo = trackGeo(new THREE.BoxGeometry(4.5, 3.4, 0.72));
    const archPillarGeo = trackGeo(new THREE.BoxGeometry(0.55, 2.85, 0.92));
    const lintelGeo = trackGeo(new THREE.BoxGeometry(4.1, 0.68, 0.96));
    const gateSlabGeo = trackGeo(new THREE.BoxGeometry(3.02, 2.58, 0.26));
    const gateBarGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.54, 8));
    const bannerGeo = trackGeo(new THREE.PlaneGeometry(1.4, 0.52));

    CASTLE_ROOMS.forEach((room) => {
      if (room.gateZ === null) return;
      const z = room.gateZ;

      const leftWing = new THREE.Mesh(wingGeo, brickMat);
      leftWing.position.set(-3.8, 1.7, z);
      leftWing.castShadow = true;
      leftWing.receiveShadow = true;

      const rightWing = new THREE.Mesh(wingGeo, brickMat);
      rightWing.position.set(3.8, 1.7, z);
      rightWing.castShadow = true;
      rightWing.receiveShadow = true;

      const pierL = new THREE.Mesh(archPillarGeo, trimStoneMat);
      pierL.position.set(-1.72, 1.425, z);
      const pierR = new THREE.Mesh(archPillarGeo, trimStoneMat);
      pierR.position.set(1.72, 1.425, z);
      const lintel = new THREE.Mesh(lintelGeo, trimStoneMat);
      lintel.position.set(0, 3.08, z);

      const bannerTex = trackTex(createGateBannerTexture(room.roomNumber, maxAniso));
      const bannerMat = trackMat(
        new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide })
      );
      const bannerFront = new THREE.Mesh(bannerGeo, bannerMat);
      bannerFront.position.set(0, 3.1, z + 0.49);

      const crestMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.75,
          roughness: 0.35,
        })
      );
      const crest = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), crestMat);
      crest.position.set(0, 3.68, z);

      // Animated sliding stone-and-iron portcullis gate
      const gateGroup = new THREE.Group();
      gateGroup.position.set(0, 0, z);
      const gatePanel = new THREE.Mesh(gateSlabGeo, woodMat);
      gatePanel.position.y = 1.29;
      gatePanel.castShadow = true;
      gateGroup.add(gatePanel);

      for (let bx = -1.1; bx <= 1.1; bx += 0.55) {
        const bar = new THREE.Mesh(gateBarGeo, darkMetalMat);
        bar.position.set(bx, 1.29, 0.14);
        gateGroup.add(bar);
      }
      const lockPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.34)),
        goldMat
      );
      lockPlate.position.set(0, 1.25, 0);
      gateGroup.add(lockPlate);

      castleGroup.add(leftWing, rightWing, pierL, pierR, lintel, bannerFront, crest, gateGroup);
      gateEntries.push({
        roomId: room.id,
        gateMeshGroup: gateGroup,
        crestMat,
        closedY: 0,
        openY: 2.68,
      });
    });

    // Interior Props (pillars, display pedestals, Room 3 walkable Stone Arch, Room 4 study & chest)
    let chestLidGroup: THREE.Group | null = null;
    let chestGlowMat: THREE.MeshStandardMaterial | null = null;

    CASTLE_PROPS.forEach((prop) => {
      if (prop.kind === 'pillar') {
        const grp = new THREE.Group();
        grp.position.set(prop.x, 0, prop.z);
        const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.32, 0.95)), trimStoneMat);
        plinth.position.y = 0.16;
        const shaft = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.34, 0.38, prop.height - 0.5, 14)),
          brickMat
        );
        shaft.position.y = prop.height / 2;
        shaft.castShadow = true;
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.28, 0.95)), trimStoneMat);
        cap.position.y = prop.height - 0.14;
        grp.add(plinth, shaft, cap);
        castleGroup.add(grp);
      } else if (prop.kind === 'pedestal') {
        const grp = new THREE.Group();
        grp.position.set(prop.x, 0, prop.z);
        const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.22, 0.95)), trimStoneMat);
        base.position.y = 0.11;
        const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.65, 0.62)), brickMat);
        col.position.y = 0.54;
        const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.16, 0.9)), trimStoneMat);
        top.position.y = 0.95;
        const tablet = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.5, 0.08, 0.36)),
          carpetMat
        );
        tablet.position.y = 1.08;
        tablet.rotation.x = 0.25;
        grp.add(base, col, top, tablet);
        castleGroup.add(grp);
      } else if (prop.kind === 'arch-pier') {
        const pier = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width, prop.height, prop.depth)),
          brickMat
        );
        pier.position.set(prop.x, prop.height / 2, prop.z);
        pier.castShadow = true;
        const cap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width + 0.14, 0.24, prop.depth + 0.14)),
          trimStoneMat
        );
        cap.position.set(prop.x, prop.height + 0.12, prop.z);
        castleGroup.add(pier, cap);
      } else if (prop.kind === 'crate') {
        const crate = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width, prop.height, prop.depth)),
          woodMat
        );
        crate.position.set(prop.x, prop.height / 2, prop.z);
        crate.castShadow = true;
        const strap = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width + 0.04, 0.12, prop.depth + 0.04)),
          darkMetalMat
        );
        strap.position.set(prop.x, prop.height * 0.55, prop.z);
        castleGroup.add(crate, strap);
      } else if (prop.kind === 'desk') {
        const grp = new THREE.Group();
        grp.position.set(prop.x, 0, prop.z);
        const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.12, 0.95)), woodMat);
        top.position.y = 0.86;
        const legGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.82, 0.12));
        [
          [-0.65, -0.35],
          [0.65, -0.35],
          [-0.65, 0.35],
          [0.65, 0.35],
        ].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(legGeo, woodMat);
          leg.position.set(lx, 0.41, lz);
          grp.add(leg);
        });
        const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.18, 0.25, 10)), goldMat);
        lamp.position.set(-0.45, 1.04, -0.15);
        const shade = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.2, 12)), torchGlowMat);
        shade.position.set(-0.45, 1.24, -0.15);
        grp.add(top, lamp, shade);
        castleGroup.add(grp);
      } else if (prop.kind === 'bookshelf') {
        const grp = new THREE.Group();
        grp.position.set(prop.x, 0, prop.z);
        const frame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width, prop.height, prop.depth)),
          woodMat
        );
        frame.position.y = prop.height / 2;
        const books = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width - 0.18, 0.42, prop.depth + 0.04)),
          carpetMat
        );
        books.position.set(0, 1.45, 0);
        const books2 = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(prop.width - 0.18, 0.42, prop.depth + 0.04)),
          goldMat
        );
        books2.position.set(0, 0.82, 0);
        grp.add(frame, books, books2);
        castleGroup.add(grp);
      } else if (prop.kind === 'chest-pedestal') {
        const grp = new THREE.Group();
        grp.position.set(prop.x, 0, prop.z);
        const dais = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.28, 1.25)), trimStoneMat);
        dais.position.y = 0.14;
        const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.48, 0.72)), woodMat);
        body.position.y = 0.52;
        const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.1, 0.76)), goldMat);
        trim.position.y = 0.68;

        chestGlowMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.2,
            roughness: 0.3,
          })
        );
        const treasure = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.2, 0.52)), chestGlowMat);
        treasure.position.y = 0.7;

        chestLidGroup = new THREE.Group();
        chestLidGroup.position.set(0, 0.76, -0.36);
        const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.22, 0.74)), woodMat);
        lid.position.set(0, 0.11, 0.36);
        const lidBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.24, 0.16)), goldMat);
        lidBand.position.set(0, 0.12, 0.36);
        chestLidGroup.add(lid, lidBand);

        grp.add(dais, body, trim, treasure, chestLidGroup);
        castleGroup.add(grp);
      }
    });

    // Overhead Stone Bridge Beam for Room 3 Walkable Arch (z = -12.0, clears y = 2.6!)
    const archCrossBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.1, 0.62, 1.32)),
      trimStoneMat
    );
    archCrossBeam.position.set(0, 2.95, -12.0);
    castleGroup.add(archCrossBeam);

    // Collectible 3D Word Blocks
    interface BlockVisualEntry {
      spec: CastleWordBlockSpec;
      group: THREE.Group;
      hitMesh: THREE.Mesh;
      padRing: THREE.Mesh;
      collectedScale: number;
    }
    const blockEntries: BlockVisualEntry[] = [];
    const blockHitMeshes: THREE.Object3D[] = [];
    const blockBodyGeo = trackGeo(new THREE.BoxGeometry(1.06, 0.68, 0.56));
    const blockLabelGeo = trackGeo(new THREE.PlaneGeometry(1.0, 0.62));
    const blockPadGeo = trackGeo(new THREE.RingGeometry(0.34, 0.46, 24));
    const blockHitGeo = trackGeo(new THREE.BoxGeometry(1.25, 0.95, 0.85));
    const invisibleHitMat = trackMat(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
      })
    );

    CASTLE_WORD_BLOCKS.forEach((spec) => {
      const style = BLOCK_STYLES[spec.kind];
      const grp = new THREE.Group();
      grp.position.set(spec.position.x, spec.position.y, spec.position.z);

      const bodyMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: style.bodyHex,
          roughness: 0.42,
          metalness: 0.08,
        })
      );
      const box = new THREE.Mesh(blockBodyGeo, bodyMat);
      box.castShadow = true;

      const labelTex = trackTex(createBlockLabelTexture(spec, maxAniso));
      const labelMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: labelTex,
        })
      );
      const frontLabel = new THREE.Mesh(blockLabelGeo, labelMat);
      frontLabel.position.z = 0.285;
      const backLabel = new THREE.Mesh(blockLabelGeo, labelMat);
      backLabel.position.z = -0.285;
      backLabel.rotation.y = Math.PI;

      const hitMesh = new THREE.Mesh(blockHitGeo, invisibleHitMat);
      hitMesh.userData.blockId = spec.id;

      grp.add(box, frontLabel, backLabel, hitMesh);
      threeScene.add(grp);

      const padMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: style.rimHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      const padRing = new THREE.Mesh(blockPadGeo, padMat);
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.set(spec.position.x, 0.02, spec.position.z);
      threeScene.add(padRing);

      blockHitMeshes.push(hitMesh);
      blockEntries.push({
        spec,
        group: grp,
        hitMesh,
        padRing,
        collectedScale: 1,
      });
    });

    // Click Target Ring
    const targetRingGeo = trackGeo(new THREE.RingGeometry(0.24, 0.36, 24));
    const targetRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      })
    );
    const targetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.visible = false;
    threeScene.add(targetRing);

    // Player Cat Rig
    const playerCat = buildCatRig(mats, 'primary');
    playerCat.root.position.set(spawn.x, 0, spawn.z);
    playerCat.root.rotation.y = stateRef.current.catYaw;
    const contactShadowGeo = trackGeo(new THREE.CircleGeometry(0.46, 20));
    const contactShadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(spawn.x, 0.02, spawn.z);
    threeScene.add(playerCat.root, contactShadow);

    const syncAppearance = () => {
      const s = stateRef.current;
      playerCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        sceneProfessorMode: s.professorAccessories,
      });
    };
    stateRef.current.syncAppearanceNow = syncAppearance;
    syncAppearance();

    stateRef.current.teleportNow = (roomId: string) => {
      const targetRoom = CASTLE_ROOMS.find((r) => r.id === roomId);
      if (!targetRoom) return;
      const s = stateRef.current;
      s.physicsBody = createCatPhysicsBody({
        x: targetRoom.spawnPos.x,
        y: 0,
        z: targetRoom.spawnPos.z,
      });
      s.clickTarget = null;
      s.catYaw = Math.PI;
      s.currentRoomId = targetRoom.id;
      s.onRoomChange?.(targetRoom.id);
    };

    // Input handlers
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)
      ) {
        if (key === ' ') {
          e.preventDefault();
          if (!stateRef.current.reducedMotion) {
            stateRef.current.jumpQueued = true;
          }
        } else {
          stateRef.current.keys.add(key);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys.delete(e.key.toLowerCase());
    };
    const onWindowBlur = () => {
      stateRef.current.keys.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);
      const hits = raycaster.intersectObjects(blockHitMeshes, false);
      const hitBlockId = hits[0]?.object?.userData?.blockId as string | undefined;
      if (hitBlockId && !stateRef.current.collectedBlockIds.includes(hitBlockId)) {
        stateRef.current.hoveredBlockId = hitBlockId;
        renderer.domElement.style.cursor = 'pointer';
      } else {
        stateRef.current.hoveredBlockId = null;
        renderer.domElement.style.cursor = 'grab';
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      const dragDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dragDist > 8) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);

      // 1) Check cat click
      const catHits = raycaster.intersectObjects([playerCat.root], true);
      if (catHits.length > 0) {
        stateRef.current.onCatTap?.();
        return;
      }

      // 2) Check word block click (collect if close, or walk straight to it!)
      const blkHits = raycaster.intersectObjects(blockHitMeshes, false);
      const hitBlockId = blkHits[0]?.object?.userData?.blockId as string | undefined;
      if (hitBlockId && !stateRef.current.collectedBlockIds.includes(hitBlockId)) {
        const blk = CASTLE_WORD_BLOCKS.find((b) => b.id === hitBlockId);
        if (blk) {
          const s = stateRef.current;
          const dist = Math.hypot(
            s.physicsBody.pos.x - blk.position.x,
            s.physicsBody.pos.z - blk.position.z
          );
          if (dist <= 2.4) {
            s.onCollectBlock(blk);
          } else {
            s.clickTarget = { x: blk.position.x, z: blk.position.z };
          }
          return;
        }
      }

      // 3) Ground click-to-move
      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const s = stateRef.current;
        const layout = getCastlePhysicsLayout(s.unlockedRoomIds);
        const safe = resolveCatWorldCollisions(
          { x: _hitPoint.x, y: 0, z: _hitPoint.z },
          layout,
          { catRadius: 0.4 }
        );
        s.clickTarget = { x: safe.x, z: safe.z };
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let cachedUnlockKey = '';
    let cachedLayout = getCastlePhysicsLayout(stateRef.current.unlockedRoomIds);
    const moveVec = { x: 0, z: 0 };

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const s = stateRef.current;
      const rawDt = Math.min(isSoftwareGl ? 0.1 : 0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += rawDt;

      // Refresh physics layout only when unlockedRoomIds actually change
      const nextUnlockKey = s.unlockedRoomIds.join('|');
      if (nextUnlockKey !== cachedUnlockKey) {
        cachedUnlockKey = nextUnlockKey;
        cachedLayout = getCastlePhysicsLayout(s.unlockedRoomIds);
      }

      // Animate gates smoothly open when unlocked
      const unlockedSet = new Set(s.unlockedRoomIds);
      for (const ge of gateEntries) {
        const isUnlocked = unlockedSet.has(ge.roomId);
        const targetY = isUnlocked ? ge.openY : ge.closedY;
        ge.gateMeshGroup.position.y = THREE.MathUtils.damp(
          ge.gateMeshGroup.position.y,
          targetY,
          7.5,
          rawDt
        );
        ge.crestMat.color.setHex(isUnlocked ? 0x10b981 : 0xf59e0b);
        ge.crestMat.emissive.setHex(isUnlocked ? 0x059669 : 0xd97706);
      }

      // Animate Room 4 mystery chest open when Mystery Study is solved
      if (chestLidGroup && chestGlowMat) {
        const studySolved = unlockedSet.has('mystery-study');
        chestLidGroup.rotation.x = THREE.MathUtils.damp(
          chestLidGroup.rotation.x,
          studySolved ? -1.18 : 0,
          6,
          rawDt
        );
        chestGlowMat.emissiveIntensity = studySolved ? 1.5 : 0.2;
      }

      // Gather manual input
      let moveX = s.touchVectorRef?.current.x ?? 0;
      let moveZ = s.touchVectorRef?.current.z ?? 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) moveZ -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) moveZ += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) moveX -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) moveX += 1;

      const hasManual = Math.hypot(moveX, moveZ) > 0.05;
      const jumpReq = s.jumpQueued;
      s.jumpQueued = false;
      let isMoving = false;

      if (hasManual) {
        s.clickTarget = null;
        const len = Math.hypot(moveX, moveZ) || 1;
        moveVec.x = moveX / len;
        moveVec.z = moveZ / len;
        stepCatPhysics(s.physicsBody, cachedLayout, {
          rawDt,
          moveDir: moveVec,
          moveSpeed: 4.8,
          jumpRequested: jumpReq,
          reducedMotion: s.reducedMotion,
        });
        const desiredYaw = Math.atan2(moveVec.x, moveVec.z);
        s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * rawDt);
        isMoving = true;
      } else if (s.clickTarget) {
        const dx = s.clickTarget.x - s.physicsBody.pos.x;
        const dz = s.clickTarget.z - s.physicsBody.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.25) {
          s.clickTarget = null;
          moveVec.x = 0;
          moveVec.z = 0;
          stepCatPhysics(s.physicsBody, cachedLayout, {
            rawDt,
            moveDir: moveVec,
            jumpRequested: jumpReq,
            reducedMotion: s.reducedMotion,
          });
        } else {
          const prevX = s.physicsBody.pos.x;
          const prevZ = s.physicsBody.pos.z;
          moveVec.x = dx / dist;
          moveVec.z = dz / dist;
          const ev = stepCatPhysics(s.physicsBody, cachedLayout, {
            rawDt,
            moveDir: moveVec,
            moveSpeed: 4.8,
            jumpRequested: jumpReq,
            reducedMotion: s.reducedMotion,
          });
          const desiredYaw = Math.atan2(moveVec.x, moveVec.z);
          s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * rawDt);
          isMoving = true;
          if (
            ev.blockedByColliderId &&
            Math.hypot(s.physicsBody.pos.x - prevX, s.physicsBody.pos.z - prevZ) < 0.004
          ) {
            s.clickTarget = null;
          }
        }
      } else {
        moveVec.x = 0;
        moveVec.z = 0;
        stepCatPhysics(s.physicsBody, cachedLayout, {
          rawDt,
          moveDir: moveVec,
          jumpRequested: jumpReq,
          reducedMotion: s.reducedMotion,
        });
      }

      // Click target visual indicator
      if (s.clickTarget) {
        targetRing.visible = true;
        targetRing.position.set(s.clickTarget.x, 0.025, s.clickTarget.z);
        const pulse = s.reducedMotion ? 1 : 0.92 + Math.sin(elapsed * 6) * 0.12;
        targetRing.scale.setScalar(pulse);
      } else {
        targetRing.visible = false;
      }

      // Auto-collect nearby uncollected word blocks
      const nearby = findNearbyCollectibleBlock(
        { x: s.physicsBody.pos.x, z: s.physicsBody.pos.z },
        s.collectedBlockIds,
        1.38
      );
      if (nearby) {
        s.onCollectBlock(nearby);
      }

      // Track active castle room transitions
      const activeRoom = getRoomForZ(s.physicsBody.pos.z);
      if (activeRoom.id !== s.currentRoomId) {
        s.currentRoomId = activeRoom.id;
        s.onRoomChange?.(activeRoom.id);
      }

      // Animate collectible 3D word blocks
      const collectedSet = new Set(s.collectedBlockIds);
      for (let i = 0; i < blockEntries.length; i += 1) {
        const entry = blockEntries[i];
        const isCollected = collectedSet.has(entry.spec.id);
        if (isCollected) {
          entry.collectedScale = THREE.MathUtils.damp(entry.collectedScale, 0, 14, rawDt);
          entry.group.visible = entry.collectedScale > 0.04;
          entry.padRing.visible = false;
          entry.group.scale.setScalar(entry.collectedScale);
          entry.group.position.y = entry.spec.position.y + (1 - entry.collectedScale) * 0.9;
        } else {
          entry.group.visible = true;
          entry.padRing.visible = true;
          const hovered = s.hoveredBlockId === entry.spec.id;
          const targetScale = hovered ? 1.15 : 1.0;
          entry.collectedScale = THREE.MathUtils.damp(entry.collectedScale, targetScale, 10, rawDt);
          entry.group.scale.setScalar(entry.collectedScale);
          const bob = s.reducedMotion ? 0 : Math.sin(elapsed * 2.5 + i * 0.9) * 0.08;
          entry.group.position.y = entry.spec.position.y + bob;
          entry.group.rotation.y = s.reducedMotion ? 0 : Math.sin(elapsed * 1.1 + i) * 0.22;
        }
      }

      // Apply Cat rig transform + walk animation
      const catPos = s.physicsBody.pos;
      playerCat.root.position.set(catPos.x, catPos.y, catPos.z);
      playerCat.root.rotation.y = s.catYaw;
      contactShadow.position.set(catPos.x, 0.02, catPos.z);
      contactShadow.scale.setScalar(Math.max(0.55, 1 - catPos.y * 0.24));

      if (isMoving && !s.reducedMotion) {
        s.walkCycle += rawDt * 9.8;
        playerCat.bodyPivot.position.y = Math.abs(Math.sin(s.walkCycle)) * 0.065;
        playerCat.leftArm.rotation.x = Math.sin(s.walkCycle) * 0.45;
        playerCat.rightArm.rotation.x = -Math.sin(s.walkCycle) * 0.45;
        playerCat.tailPivot.rotation.y = Math.sin(s.walkCycle * 0.8) * 0.34;
      } else {
        playerCat.bodyPivot.position.y = THREE.MathUtils.damp(
          playerCat.bodyPivot.position.y,
          s.reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.015,
          10,
          rawDt
        );
        playerCat.leftArm.rotation.x = THREE.MathUtils.damp(playerCat.leftArm.rotation.x, 0, 10, rawDt);
        playerCat.rightArm.rotation.x = THREE.MathUtils.damp(playerCat.rightArm.rotation.x, 0, 10, rawDt);
        playerCat.tailPivot.rotation.y = s.reducedMotion ? 0.1 : Math.sin(elapsed * 2.4) * 0.22;
      }

      // Smooth third-person chase camera tracking the cat
      const desiredTargetX = catPos.x * 0.65;
      const desiredTargetY = catPos.y + 0.95;
      const desiredTargetZ = catPos.z - 0.85;
      if (s.cameraResetRequested) {
        controls.target.set(desiredTargetX, desiredTargetY, desiredTargetZ);
        camera.position.set(desiredTargetX, desiredTargetY + 4.4, desiredTargetZ + 6.4);
        s.cameraResetRequested = false;
      } else {
        const prevTargetX = controls.target.x;
        const prevTargetZ = controls.target.z;
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetX, 6.5, rawDt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetY, 6.5, rawDt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetZ, 6.5, rawDt);
        camera.position.x += controls.target.x - prevTargetX;
        camera.position.z += controls.target.z - prevTargetZ;
      }
      controls.update();

      renderer.render(threeScene, camera);

      const scheduleNext = () => {
        if (disposed) return;
        if (isSoftwareGl) {
          frameId = window.setTimeout(tick, 48);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const afterDraw = (window as { afterDraw?: (cb: () => void) => void }).afterDraw;
      if (isSoftwareGl && typeof afterDraw === 'function') {
        afterDraw(scheduleNext);
      } else {
        scheduleNext();
      }
    }

    tick();

    return () => {
      disposed = true;
      stateRef.current.syncAppearanceNow = null;
      stateRef.current.teleportNow = null;
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      controls.dispose();
      playerCat.dispose();
      mats.dispose();
      disposables.forEach((d) => d.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  const stageControls = (
    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
      {!webglFallback && (
        <button
          type="button"
          onClick={() => {
            stateRef.current.cameraResetRequested = true;
          }}
          aria-label="Center Cat"
          title="Center Cat"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 hover:bg-white border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-slate-900 transition-colors"
        >
          <Crosshair className="w-4 h-4 text-emerald-700" />
        </button>
      )}
      <button
        type="button"
        data-testid="castle-fullscreen-btn"
        onClick={() => setIsFullscreen((v) => !v)}
        aria-pressed={isFullscreen}
        aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        className={`min-w-[40px] min-h-[40px] rounded-xl border shadow-xs flex items-center justify-center transition-colors ${
          isFullscreen
            ? 'bg-slate-900 border-slate-900 text-[#6ED3A7] hover:bg-slate-800'
            : 'bg-white/95 border-slate-200 text-slate-700 hover:text-slate-900 hover:bg-white'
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

  if (webglFallback) {
    return (
      <div
        data-testid="detective-castle-stage"
        className={`${
          isFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : `relative w-full h-full ${className}`
        } flex flex-col items-center justify-center bg-[#eaf2ee] p-6 text-center`}
      >
        <Cat className="w-9 h-9 text-emerald-600 mb-2" />
        <p className="text-sm font-bold text-slate-900">Detective Castle 3D Fallback</p>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Use the word blocks in your clue dock below to unlock all 4 castle gates.
        </p>
        {stageControls}
      </div>
    );
  }

  return (
    <div
      data-testid="detective-castle-stage"
      className={`${
        isFullscreen ? 'fixed inset-0 z-50 w-screen h-screen' : `relative w-full h-full ${className}`
      } overflow-hidden bg-[#eaf2ee]`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      {stageControls}
    </div>
  );
};
