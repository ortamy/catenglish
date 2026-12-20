import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CatPhysicsBody,
  createCatPhysicsBody,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  evaluatePurrchatCameraPose,
  getPurrchatLoungePhysicsLayout,
  isNearPlayerSofa,
  PURRCHAT_COMPANION_SOFA,
  PURRCHAT_ENTRY_SETTLE_SEC,
  PURRCHAT_LOUNGE_BOUNDS,
  PURRCHAT_LOUNGE_SPAWN,
  PURRCHAT_MODE_SPECS,
  PURRCHAT_PLAYER_SOFA,
  PURRCHAT_SOFA_STAND_SPOT,
  type PurrchatLoungeState,
  type PurrchatViewMode,
} from '../engine/purrchatLoungeEngine';
import type { CatOutfitId, CatPersonaId, TalkFocusMode } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';

export interface PurrchatLoungeStageProps {
  loungeState: PurrchatLoungeState;
  focusMode: TalkFocusMode;
  viewMode: PurrchatViewMode;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  isReplying?: boolean;
  isDrafting?: boolean;
  reactionNonce?: number;
  reactionType?: 'happy' | 'oops' | 'pet';
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onEntrySettled?: () => void;
  onNearSofaChange?: (near: boolean) => void;
  onRequestSit?: () => void;
  onCatTap?: () => void;
  onWebglUnavailable?: () => void;
  className?: string;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _moveVec = { x: 0, z: 0 };
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _currentLook = new THREE.Vector3();
const _lampTargetColor = new THREE.Color();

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

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function createWarmWoodFloorTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E6D6BF';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const shift = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + shift;
      const shade = (row + col) % 3;
      ctx.fillStyle =
        shade === 0 ? '#DFCBB0' : shade === 1 ? '#E8D8C2' : '#D8C2A5';
      ctx.fillRect(x + 2, y + 2, 252, plankH - 4);
      ctx.fillStyle = 'rgba(130, 96, 62, 0.08)';
      ctx.fillRect(x + 2, y + 18, 252, 2);
      ctx.fillRect(x + 2, y + 42, 252, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createCozyWallTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#F5EFE4');
  grad.addColorStop(1, '#EBE1D2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(140, 118, 92, 0.045)';
  for (let i = 0; i < 256; i += 16) {
    ctx.fillRect(i, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export const PurrchatLoungeStage: React.FC<PurrchatLoungeStageProps> = ({
  loungeState,
  focusMode,
  viewMode,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  isReplying = false,
  isDrafting = false,
  reactionNonce = 0,
  reactionType = 'happy',
  reducedMotion = false,
  staticSceneMode = false,
  touchVectorRef,
  onEntrySettled,
  onNearSofaChange,
  onRequestSit,
  onCatTap,
  onWebglUnavailable,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    loungeState,
    focusMode,
    viewMode,
    isReplying,
    isDrafting,
    reactionNonce,
    reactionType,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onEntrySettled,
    onNearSofaChange,
    onRequestSit,
    onCatTap,
    onWebglUnavailable,
  });
  propsRef.current = {
    loungeState,
    focusMode,
    viewMode,
    isReplying,
    isDrafting,
    reactionNonce,
    reactionType,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onEntrySettled,
    onNearSofaChange,
    onRequestSit,
    onCatTap,
    onWebglUnavailable,
  };

  const outfitsKey = equippedOutfits.join(',');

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
      propsRef.current.onWebglUnavailable?.();
      return;
    }

    const initW = Math.max(1, container.clientWidth || 640);
    const initH = Math.max(1, container.clientHeight || 480);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E8DDD0');
    scene.fog = new THREE.Fog('#E8DDD0', 11.5, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTex;
    envScene.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, initW / initH, 0.1, 45);
    const initialPose = evaluatePurrchatCameraPose(
      propsRef.current.loungeState,
      PURRCHAT_LOUNGE_SPAWN.x,
      PURRCHAT_LOUNGE_SPAWN.z,
      propsRef.current.viewMode
    );
    camera.position.set(initialPose.posX, initialPose.posY, initialPose.posZ);
    _currentLook.set(initialPose.targetX, initialPose.targetY, initialPose.targetZ);
    camera.lookAt(_currentLook);

    // Track disposable resources deterministically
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

    const catMats = createCatMaterialLibrary(maxAniso);

    // Lighting rig: cozy daylight + warm arched brass floor lamp accent
    const hemiLight = new THREE.HemisphereLight('#FFFBF4', '#C4B39E', 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3E0', 1.45);
    keyLight.position.set(4.5, 6.8, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      const s = 6.2;
      keyLight.shadow.camera.left = -s;
      keyLight.shadow.camera.right = s;
      keyLight.shadow.camera.top = s;
      keyLight.shadow.camera.bottom = -s;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#DCEBF7', 0.42);
    fillLight.position.set(-4.8, 3.6, 2.5);
    scene.add(fillLight);

    const initLampHex = PURRCHAT_MODE_SPECS[propsRef.current.focusMode].lampColorHex;
    const lampLight = new THREE.PointLight(initLampHex, 2.1, 8.5, 1.4);
    lampLight.position.set(-2.35, 1.65, -0.55);
    scene.add(lampLight);

    // Custom room materials (cloned/created cleanly so lamp shade tint stays isolated)
    const floorTex = trackTex(createWarmWoodFloorTex(maxAniso));
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.78,
        metalness: 0.04,
      })
    );
    const wallTex = trackTex(createCozyWallTex(maxAniso));
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.92,
        metalness: 0.0,
      })
    );
    const lampShadeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF9ED',
        emissive: new THREE.Color(initLampHex),
        emissiveIntensity: 0.72,
        roughness: 0.52,
        metalness: 0.04,
      })
    );
    const sofaHaloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#10B981',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const walkRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#0EA5E9',
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const notebookMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FAF6EE',
        roughness: 0.85,
      })
    );
    const steamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      })
    );

    // ------------------------------------------------------------------
    // Floor + Walls + Wainscoting
    // ------------------------------------------------------------------
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 9.2)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0.55);
    floor.receiveShadow = true;
    scene.add(floor);

    // Back wall
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 3.6, 0.16)), wallMat);
    backWall.position.set(0, 1.8, -2.68);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const backWainscot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6, 0.84, 0.2)),
      catMats.loungeWainscotMat
    );
    backWainscot.position.set(0, 0.42, -2.65);
    backWainscot.receiveShadow = true;
    scene.add(backWainscot);

    const backDado = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.65, 0.06, 0.24)),
      catMats.loungeOakMat
    );
    backDado.position.set(0, 0.85, -2.64);
    scene.add(backDado);

    // Side walls
    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.16, 3.6, 7.2));
    const sideWainscotGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.84, 7.2));
    const sideDadoGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.06, 7.2));
    [-4.55, 4.55].forEach((sx) => {
      const sw = new THREE.Mesh(sideWallGeo, wallMat);
      sw.position.set(sx, 1.8, 0.85);
      sw.receiveShadow = true;
      const ws = new THREE.Mesh(sideWainscotGeo, catMats.loungeWainscotMat);
      ws.position.set(sx, 0.42, 0.85);
      const dd = new THREE.Mesh(sideDadoGeo, catMats.loungeOakMat);
      dd.position.set(sx, 0.85, 0.85);
      scene.add(sw, ws, dd);
    });

    // Subtle arched botanical window panel on the left wall for warm depth
    const windowFrame = new THREE.Group();
    windowFrame.position.set(-4.44, 1.85, -0.3);
    windowFrame.rotation.y = Math.PI / 2;
    const winOuter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.75, 1.45, 0.08)),
      catMats.loungeOakMat
    );
    const winGlassMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#DDEEF8' })
    );
    const winGlass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.52, 1.24)),
      winGlassMat
    );
    winGlass.position.z = 0.045;
    const winMullionV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 1.28, 0.06)),
      catMats.loungeOakMat
    );
    winMullionV.position.z = 0.04;
    const winMullionH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.56, 0.05, 0.06)),
      catMats.loungeOakMat
    );
    winMullionH.position.z = 0.04;
    windowFrame.add(winOuter, winGlass, winMullionV, winMullionH);
    scene.add(windowFrame);

    // Two minimalist framed botanical artworks centered between the bookshelves
    [-0.44, 0.44].forEach((fx, idx) => {
      const frameGroup = new THREE.Group();
      frameGroup.position.set(fx, 1.72, -2.56);
      const frameOuter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.62, 0.78, 0.05)),
        catMats.loungeOakMat
      );
      frameOuter.castShadow = !isSoftwareGl;
      const frameInner = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.5, 0.66, 0.055)),
        catMats.loungePillowCreamMat
      );
      const artStem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.01, 0.012, 0.34, 8)),
        catMats.loungeWalnutMat
      );
      artStem.position.set(0, -0.02, 0.032);
      const artLeafGeo = trackGeo(new THREE.SphereGeometry(0.075, 10, 8));
      const leafMat = idx === 0 ? catMats.loungeLeafMat : catMats.loungeSofaSageMat;
      const leafA = new THREE.Mesh(artLeafGeo, leafMat);
      leafA.scale.set(0.65, 1.25, 0.22);
      leafA.position.set(-0.055, 0.08, 0.034);
      leafA.rotation.z = 0.42;
      const leafB = new THREE.Mesh(artLeafGeo, leafMat);
      leafB.scale.set(0.65, 1.25, 0.22);
      leafB.position.set(0.055, 0.02, 0.034);
      leafB.rotation.z = -0.46;
      const leafC = new THREE.Mesh(artLeafGeo, leafMat);
      leafC.scale.set(0.62, 1.15, 0.22);
      leafC.position.set(0, 0.14, 0.034);
      frameGroup.add(frameOuter, frameInner, artStem, leafA, leafB, leafC);
      scene.add(frameGroup);
    });

    // Woven oval area rug
    const rugTrim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.15, 2.15, 0.02, 42)),
      catMats.loungeRugTrimMat
    );
    rugTrim.scale.set(1.16, 1, 0.72);
    rugTrim.position.set(0, 0.012, 0.28);
    rugTrim.receiveShadow = true;

    const rugInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.0, 2.0, 0.024, 42)),
      catMats.loungeRugMat
    );
    rugInner.scale.set(1.14, 1, 0.7);
    rugInner.position.set(0, 0.018, 0.28);
    rugInner.receiveShadow = true;
    scene.add(rugTrim, rugInner);

    // Subtle doorway mat behind player spawn
    const welcomeMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.4, 0.02, 0.78)),
      catMats.loungeRugTrimMat
    );
    welcomeMat.position.set(0, 0.01, 3.05);
    welcomeMat.receiveShadow = true;
    scene.add(welcomeMat);

    // Bookshelves (matching physics layout boxes at x = ±2.05, z = -2.2)
    const makeBookshelf = (xPos: number, isLeft: boolean) => {
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(xPos, 0, -2.2);
      const w = 1.32;
      const h = 2.04;
      const d = 0.44;
      const sideGeo = trackGeo(new THREE.BoxGeometry(0.06, h, d));
      const sideL = new THREE.Mesh(sideGeo, catMats.loungeOakMat);
      sideL.position.set(-w / 2 + 0.03, h / 2, 0);
      sideL.castShadow = !isSoftwareGl;
      const sideR = new THREE.Mesh(sideGeo, catMats.loungeOakMat);
      sideR.position.set(w / 2 - 0.03, h / 2, 0);
      sideR.castShadow = !isSoftwareGl;
      const back = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.035)),
        catMats.loungeWalnutMat
      );
      back.position.set(0, h / 2, -d / 2 + 0.02);
      const crown = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w + 0.09, 0.07, d + 0.05)),
        catMats.loungeOakMat
      );
      crown.position.set(0, h + 0.02, 0.01);
      shelfGroup.add(sideL, sideR, back, crown);

      const plankGeo = trackGeo(new THREE.BoxGeometry(w - 0.08, 0.045, d - 0.04));
      [0.14, 0.68, 1.22, 1.76].forEach((sy) => {
        const plank = new THREE.Mesh(plankGeo, catMats.loungeOakMat);
        plank.position.set(0, sy, 0.01);
        plank.receiveShadow = true;
        shelfGroup.add(plank);
      });

      const bookMats = [
        catMats.loungeBookNavyMat,
        catMats.loungeBookTerracottaMat,
        catMats.loungeBookAmberMat,
        catMats.loungeSofaSageMat,
        catMats.loungePillowCreamMat,
      ];
      const rows = [
        { y: 1.24, offsets: [-0.46, -0.37, -0.28, -0.19, -0.09, 0.02], tiltLast: false },
        { y: 0.7, offsets: [-0.42, -0.33, -0.24, 0.16, 0.25, 0.34], tiltLast: true },
        { y: 1.78, offsets: isLeft ? [-0.4, -0.3, -0.2] : [0.15, 0.25, 0.35], tiltLast: false },
      ];
      rows.forEach((row, rIdx) => {
        row.offsets.forEach((bx, bIdx) => {
          const bh = 0.28 + ((bIdx + rIdx) % 3) * 0.05;
          const book = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.068, bh, 0.24)),
            bookMats[(bIdx + rIdx + (isLeft ? 0 : 2)) % bookMats.length]
          );
          book.position.set(bx, row.y + bh / 2, 0.02);
          if (row.tiltLast && bIdx === row.offsets.length - 1) {
            book.rotation.z = -0.16;
            book.position.x += 0.03;
          }
          shelfGroup.add(book);
        });
      });

      const basket = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.46, 0.28, 0.3)),
        catMats.loungeRugTrimMat
      );
      basket.position.set(isLeft ? -0.26 : 0.26, 0.3, 0.02);
      shelfGroup.add(basket);

      const smallPot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.07, 0.15, 12)),
        catMats.loungePotMat
      );
      smallPot.position.set(isLeft ? 0.3 : -0.3, 1.85, 0.03);
      const smallCrown = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.12, 10, 8)),
        catMats.loungeLeafMat
      );
      smallCrown.scale.set(1.15, 0.85, 1.15);
      smallCrown.position.set(isLeft ? 0.3 : -0.3, 1.98, 0.03);
      shelfGroup.add(smallPot, smallCrown);

      scene.add(shelfGroup);
    };
    makeBookshelf(-2.05, true);
    makeBookshelf(2.05, false);

    // ------------------------------------------------------------------
    // Two Plush Facing Sofas (seat surface flush at y = 0.50!)
    // ------------------------------------------------------------------
    const makePlushSofa = (
      fabricMat: THREE.MeshStandardMaterial,
      pillowMat: THREE.MeshStandardMaterial,
      pillowSideSign: number
    ) => {
      const sofa = new THREE.Group();
      const legGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.03, 0.18, 10));
      [
        [-0.5, -0.38],
        [0.5, -0.38],
        [-0.5, 0.38],
        [0.5, 0.38],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, catMats.loungeWalnutMat);
        leg.position.set(lx, 0.09, lz);
        leg.castShadow = !isSoftwareGl;
        sofa.add(leg);
      });

      const frame = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.24, 0.17, 0.98)),
        fabricMat
      );
      frame.position.set(0, 0.265, 0);
      frame.castShadow = !isSoftwareGl;
      frame.receiveShadow = true;
      sofa.add(frame);

      const cushion = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.02, 0.15, 0.78)),
        fabricMat
      );
      cushion.position.set(0, 0.425, 0.09);
      cushion.castShadow = !isSoftwareGl;
      cushion.receiveShadow = true;
      sofa.add(cushion);

      const frontBolster = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 1.02, 14)),
        fabricMat
      );
      frontBolster.rotation.z = Math.PI / 2;
      frontBolster.position.set(0, 0.425, 0.47);
      sofa.add(frontBolster);

      const backrest = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.24, 0.58, 0.2)),
        fabricMat
      );
      backrest.position.set(0, 0.72, -0.4);
      backrest.rotation.x = -0.1;
      backrest.castShadow = !isSoftwareGl;
      sofa.add(backrest);

      const backRoll = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 1.24, 14)),
        fabricMat
      );
      backRoll.rotation.z = Math.PI / 2;
      backRoll.position.set(0, 0.99, -0.43);
      sofa.add(backRoll);

      const armBodyGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.34, 0.96));
      const armRollGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.96, 12));
      [-0.55, 0.55].forEach((ax) => {
        const armBody = new THREE.Mesh(armBodyGeo, fabricMat);
        armBody.position.set(ax, 0.5, 0);
        armBody.castShadow = !isSoftwareGl;
        const armRoll = new THREE.Mesh(armRollGeo, fabricMat);
        armRoll.rotation.x = Math.PI / 2;
        armRoll.position.set(ax, 0.67, 0);
        sofa.add(armBody, armRoll);
      });

      const pillow = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.28, 0.26, 0.11)),
        pillowMat
      );
      pillow.position.set(pillowSideSign * 0.32, 0.62, -0.22);
      pillow.rotation.set(-0.24, -pillowSideSign * 0.35, pillowSideSign * 0.14);
      sofa.add(pillow);

      return sofa;
    };

    const playerSofaGroup = makePlushSofa(
      catMats.loungeSofaSageMat,
      catMats.loungePillowCreamMat,
      -1
    );
    playerSofaGroup.name = 'PurrchatPlayerSofa';
    playerSofaGroup.position.set(PURRCHAT_PLAYER_SOFA.x, 0, PURRCHAT_PLAYER_SOFA.z);
    playerSofaGroup.rotation.y = PURRCHAT_PLAYER_SOFA.yaw;
    scene.add(playerSofaGroup);

    const companionSofaGroup = makePlushSofa(
      catMats.loungeSofaCreamMat,
      catMats.loungePillowTerracottaMat,
      1
    );
    companionSofaGroup.name = 'PurrchatCompanionSofa';
    companionSofaGroup.position.set(PURRCHAT_COMPANION_SOFA.x, 0, PURRCHAT_COMPANION_SOFA.z);
    companionSofaGroup.rotation.y = PURRCHAT_COMPANION_SOFA.yaw;
    scene.add(companionSofaGroup);

    // Clickable floor halo around the player sofa inviting the player to sit
    const sofaHalo = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.76, 0.96, 36)),
      sofaHaloMat
    );
    sofaHalo.rotation.x = -Math.PI / 2;
    sofaHalo.position.set(PURRCHAT_PLAYER_SOFA.x + 0.14, 0.036, PURRCHAT_PLAYER_SOFA.z + 0.42);
    scene.add(sofaHalo);

    const walkRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.22, 0.32, 28)),
      walkRingMat
    );
    walkRing.rotation.x = -Math.PI / 2;
    walkRing.position.y = 0.038;
    walkRing.visible = false;
    scene.add(walkRing);

    // Low walnut coffee table between the two sofas (matches physics box at 0, 0.25)
    const coffeeTable = new THREE.Group();
    coffeeTable.position.set(0, 0, 0.25);
    const ctTop = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 28)),
      catMats.loungeWalnutMat
    );
    ctTop.position.y = 0.33;
    ctTop.castShadow = !isSoftwareGl;
    ctTop.receiveShadow = true;
    const ctRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.41, 0.41, 0.025, 28)),
      catMats.loungeOakMat
    );
    ctRim.position.y = 0.298;
    coffeeTable.add(ctTop, ctRim);

    const ctLegGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.022, 0.31, 10));
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3 + 0.3;
      const leg = new THREE.Mesh(ctLegGeo, catMats.loungeWalnutMat);
      leg.position.set(Math.cos(ang) * 0.26, 0.15, Math.sin(ang) * 0.26);
      leg.rotation.z = -Math.cos(ang) * 0.14;
      leg.rotation.x = Math.sin(ang) * 0.14;
      coffeeTable.add(leg);
    }

    // Teapot + two tea mugs + open notebook
    const teapot = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.09, 14, 12)),
      catMats.creamPorcelain
    );
    teapot.scale.set(1.1, 0.85, 1.1);
    teapot.position.set(0, 0.42, -0.07);
    const lid = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.034, 10, 8)),
      catMats.loungeSofaSageMat
    );
    lid.position.set(0, 0.5, -0.07);
    coffeeTable.add(teapot, lid);

    const mugGeo = trackGeo(new THREE.CylinderGeometry(0.044, 0.037, 0.08, 12));
    const steamMeshes: THREE.Mesh[] = [];
    const steamGeo = trackGeo(new THREE.SphereGeometry(0.026, 8, 6));
    [
      [-0.19, 0.1],
      [0.19, 0.1],
    ].forEach(([mx, mz]) => {
      const mug = new THREE.Mesh(mugGeo, catMats.loungePillowCreamMat);
      mug.position.set(mx, 0.395, mz);
      coffeeTable.add(mug);
      const puff = new THREE.Mesh(steamGeo, steamMat);
      puff.position.set(mx, 0.48, mz);
      coffeeTable.add(puff);
      steamMeshes.push(puff);
    });

    const notebook = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.02, 0.16)),
      notebookMat
    );
    notebook.position.set(0, 0.365, 0.16);
    notebook.rotation.y = 0.22;
    coffeeTable.add(notebook);
    scene.add(coffeeTable);

    // Arched brass floor lamp (matches cylinder collider at -2.85, -0.95)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-2.85, 0, -0.95);
    const lampBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.06, 20)),
      catMats.brassGold
    );
    lampBase.position.y = 0.03;
    const lampStem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 1.72, 10)),
      catMats.brassGold
    );
    lampStem.position.y = 0.89;
    const lampArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.68, 10)),
      catMats.brassGold
    );
    lampArm.position.set(0.26, 1.78, 0.14);
    lampArm.rotation.z = -1.1;
    lampArm.rotation.y = -0.35;
    const lampShade = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 0.24, 18, 1, true)),
      lampShadeMat
    );
    lampShade.position.set(0.5, 1.72, 0.26);
    lampGroup.add(lampBase, lampStem, lampArm, lampShade);
    scene.add(lampGroup);

    // Potted corner fiddle-leaf plant (matches cylinder collider at 2.85, -0.95)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(2.85, 0, -0.95);
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.44, 16)),
      catMats.loungePotMat
    );
    pot.position.y = 0.22;
    pot.castShadow = !isSoftwareGl;
    const trunk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 0.66, 8)),
      catMats.loungeWalnutMat
    );
    trunk.position.y = 0.72;
    const leafGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
    [
      [0, 1.18, 0, 1.15, 0.9, 1.15],
      [-0.2, 0.98, 0.16, 0.95, 0.75, 0.95],
      [0.2, 1.02, -0.14, 0.95, 0.8, 0.95],
    ].forEach(([lx, ly, lz, sx, sy, sz]) => {
      const crown = new THREE.Mesh(leafGeo, catMats.loungeLeafMat);
      crown.position.set(lx, ly, lz);
      crown.scale.set(sx, sy, sz);
      crown.castShadow = !isSoftwareGl;
      plantGroup.add(crown);
    });
    plantGroup.add(pot, trunk);
    scene.add(plantGroup);

    // ------------------------------------------------------------------
    // Two Full Sculpted Cat Rigs
    // ------------------------------------------------------------------
    const playerCat = buildCatRig(catMats, 'primary');
    playerCat.applyAppearance({
      persona: catPersona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    playerCat.root.position.set(PURRCHAT_LOUNGE_SPAWN.x, 0, PURRCHAT_LOUNGE_SPAWN.z);
    playerCat.root.rotation.y = PURRCHAT_LOUNGE_SPAWN.yaw;
    scene.add(playerCat.root);

    const companionCat = buildCatRig(catMats, 'companionA');
    companionCat.applyAppearance({
      persona: 'classic',
      equippedOutfits: [],
      sceneProfessorMode: false,
    });
    companionCat.root.position.set(
      PURRCHAT_COMPANION_SOFA.x,
      PURRCHAT_COMPANION_SOFA.seatY,
      PURRCHAT_COMPANION_SOFA.z
    );
    companionCat.root.rotation.y = PURRCHAT_COMPANION_SOFA.yaw;
    scene.add(companionCat.root);

    // ------------------------------------------------------------------
    // Physics, State Transitions & Input
    // ------------------------------------------------------------------
    const layout = getPurrchatLoungePhysicsLayout();
    const body: CatPhysicsBody = createCatPhysicsBody({
      x: PURRCHAT_LOUNGE_SPAWN.x,
      y: 0,
      z: PURRCHAT_LOUNGE_SPAWN.z,
    });
    let catYaw: number = PURRCHAT_LOUNGE_SPAWN.yaw;
    let prevLoungeState: PurrchatLoungeState = propsRef.current.loungeState;
    let entryTimer = 0;
    let entrySignaled = propsRef.current.loungeState !== 'entry';
    let lastNearSofa = isNearPlayerSofa(body.pos.x, body.pos.z);
    propsRef.current.onNearSofaChange?.(lastNearSofa);

    let lastReactionNonce = propsRef.current.reactionNonce;
    let companionHopTimer = 0;
    let playerHopTimer = 0;
    let sofaHovered = false;
    let walkPhase = 0;
    let clickTarget: { x: number; z: number } | null = null;

    const keys = new Set<string>();
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const updateNdcFromClient = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _rayNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e.target)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (propsRef.current.loungeState === 'standing') {
          e.preventDefault();
        }
        keys.add(k);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    const onWindowBlur = () => {
      keys.clear();
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.loungeState !== 'standing') {
        if (sofaHovered) {
          sofaHovered = false;
          renderer.domElement.style.cursor = 'default';
        }
        return;
      }
      updateNdcFromClient(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayNdc, camera);
      const hitSofa = raycaster.intersectObject(playerSofaGroup, true).length > 0;
      sofaHovered = hitSofa;
      renderer.domElement.style.cursor = hitSofa ? 'pointer' : 'default';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 10) {
        return;
      }
      updateNdcFromClient(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayNdc, camera);

      // Click on player sofa -> request sit!
      if (
        propsRef.current.loungeState === 'standing' &&
        (raycaster.intersectObject(playerSofaGroup, true).length > 0 ||
          raycaster.intersectObject(sofaHalo, false).length > 0)
      ) {
        clickTarget = null;
        propsRef.current.onRequestSit?.();
        return;
      }

      // Click on player cat or companion cat -> friendly tap reaction
      if (
        raycaster.intersectObject(playerCat.root, true).length > 0 ||
        raycaster.intersectObject(companionCat.root, true).length > 0
      ) {
        companionHopTimer = 0.42;
        playerHopTimer = 0.36;
        propsRef.current.onCatTap?.();
        return;
      }

      // Click on floor while standing -> walk there
      if (
        propsRef.current.loungeState === 'standing' &&
        raycaster.ray.intersectPlane(_groundPlane, _hitPoint)
      ) {
        clickTarget = {
          x: Math.max(PURRCHAT_LOUNGE_BOUNDS.minX + 0.42, Math.min(PURRCHAT_LOUNGE_BOUNDS.maxX - 0.42, _hitPoint.x)),
          z: Math.max(PURRCHAT_LOUNGE_BOUNDS.minZ + 0.42, Math.min(PURRCHAT_LOUNGE_BOUNDS.maxZ - 0.42, _hitPoint.z)),
        };
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let disposed = false;
    let contextLost = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const handleResize = () => {
      if (disposed) return;
      const w = Math.max(1, container.clientWidth || 1);
      const h = Math.max(1, container.clientHeight || 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => handleResize())
        : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };
    const onContextRestored = () => {
      contextLost = false;
      lastTime = performance.now();
      scheduleNextFrame();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scheduleNextFrame = () => {
      if (disposed || contextLost || document.hidden) return;
      if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 48);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed || contextLost || document.hidden) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += rawDt;

      const p = propsRef.current;
      const calm = Boolean(p.reducedMotion || p.staticSceneMode || isSoftwareGl);

      // Handle state transitions cleanly
      if (p.loungeState !== prevLoungeState) {
        if (prevLoungeState === 'seated' && p.loungeState === 'standing') {
          body.pos.x = PURRCHAT_SOFA_STAND_SPOT.x;
          body.pos.y = 0;
          body.pos.z = PURRCHAT_SOFA_STAND_SPOT.z;
          catYaw = PURRCHAT_SOFA_STAND_SPOT.yaw;
          clickTarget = null;
          keys.clear();
        } else if (p.loungeState === 'seated') {
          clickTarget = null;
          keys.clear();
        }
        prevLoungeState = p.loungeState;
      }

      // Entry auto-settle into standing exploration
      if (p.loungeState === 'entry' && !entrySignaled) {
        entryTimer += rawDt;
        if (calm || entryTimer >= PURRCHAT_ENTRY_SETTLE_SEC) {
          entrySignaled = true;
          p.onEntrySettled?.();
        }
      }

      // Detect reaction nonce changes from chat turns
      if (p.reactionNonce !== lastReactionNonce) {
        lastReactionNonce = p.reactionNonce;
        companionHopTimer = p.reactionType === 'oops' ? 0.25 : 0.48;
      }

      // Mode lamp color shift without rebuilding WebGL
      const modeSpec = PURRCHAT_MODE_SPECS[p.focusMode];
      _lampTargetColor.setHex(modeSpec.lampColorHex);
      if (calm) {
        lampLight.color.copy(_lampTargetColor);
        lampShadeMat.emissive.copy(_lampTargetColor);
      } else {
        lampLight.color.lerp(_lampTargetColor, Math.min(1, rawDt * 4.5));
        lampShadeMat.emissive.lerp(_lampTargetColor, Math.min(1, rawDt * 4.5));
      }

      // Movement & grounding for player cat
      let moving = false;
      if (p.loungeState === 'seated') {
        if (calm) {
          playerCat.root.position.set(
            PURRCHAT_PLAYER_SOFA.x,
            PURRCHAT_PLAYER_SOFA.seatY,
            PURRCHAT_PLAYER_SOFA.z
          );
          catYaw = PURRCHAT_PLAYER_SOFA.yaw;
        } else {
          playerCat.root.position.x = THREE.MathUtils.damp(
            playerCat.root.position.x,
            PURRCHAT_PLAYER_SOFA.x,
            10,
            rawDt
          );
          playerCat.root.position.y = THREE.MathUtils.damp(
            playerCat.root.position.y,
            PURRCHAT_PLAYER_SOFA.seatY,
            10,
            rawDt
          );
          playerCat.root.position.z = THREE.MathUtils.damp(
            playerCat.root.position.z,
            PURRCHAT_PLAYER_SOFA.z,
            10,
            rawDt
          );
          catYaw += shortestAngleDiff(catYaw, PURRCHAT_PLAYER_SOFA.yaw) * Math.min(1, 10 * rawDt);
        }
        playerCat.root.rotation.y = catYaw;
      } else {
        if (p.loungeState === 'standing') {
          let mx = p.touchVectorRef?.current.x ?? 0;
          let mz = p.touchVectorRef?.current.z ?? 0;
          if (keys.has('w') || keys.has('arrowup')) mz -= 1;
          if (keys.has('s') || keys.has('arrowdown')) mz += 1;
          if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
          if (keys.has('d') || keys.has('arrowright')) mx += 1;

          if (Math.hypot(mx, mz) > 0.06) {
            clickTarget = null;
            const len = Math.hypot(mx, mz) || 1;
            _moveVec.x = mx / len;
            _moveVec.z = mz / len;
            stepCatPhysics(body, layout, {
              rawDt,
              moveDir: _moveVec,
              moveSpeed: 3.45,
              reducedMotion: calm,
            });
            const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
            catYaw += shortestAngleDiff(catYaw, targetYaw) * Math.min(1, 11 * rawDt);
            moving = true;
          } else if (clickTarget) {
            const dx = clickTarget.x - body.pos.x;
            const dz = clickTarget.z - body.pos.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.2) {
              clickTarget = null;
            } else {
              _moveVec.x = dx / dist;
              _moveVec.z = dz / dist;
              stepCatPhysics(body, layout, {
                rawDt,
                moveDir: _moveVec,
                moveSpeed: 3.55,
                reducedMotion: calm,
              });
              const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
              catYaw += shortestAngleDiff(catYaw, targetYaw) * Math.min(1, 11 * rawDt);
              moving = true;
            }
          }
        }

        const nearNow = isNearPlayerSofa(body.pos.x, body.pos.z);
        if (nearNow !== lastNearSofa) {
          lastNearSofa = nearNow;
          p.onNearSofaChange?.(nearNow);
        }

        playerCat.root.position.set(body.pos.x, body.pos.y, body.pos.z);
        playerCat.root.rotation.y = catYaw;
      }

      // Player cat idle / walk / drafting animation
      if (playerHopTimer > 0) {
        playerHopTimer = Math.max(0, playerHopTimer - rawDt);
        playerCat.bodyPivot.position.y = calm
          ? 0
          : Math.sin((playerHopTimer / 0.36) * Math.PI) * 0.14;
      } else if (moving && !calm) {
        walkPhase += rawDt * 10.5;
        playerCat.bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.055;
        playerCat.tailPivot.rotation.y = Math.sin(walkPhase * 0.8) * 0.32;
        playerCat.headGroup.rotation.x = THREE.MathUtils.damp(playerCat.headGroup.rotation.x, 0, 8, rawDt);
      } else if (!calm) {
        playerCat.bodyPivot.position.y = THREE.MathUtils.damp(
          playerCat.bodyPivot.position.y,
          Math.sin(elapsed * 2.1) * 0.012,
          8,
          rawDt
        );
        playerCat.tailPivot.rotation.y = Math.sin(elapsed * 1.9) * 0.16;
        const draftTilt = p.isDrafting && p.loungeState === 'seated' ? 0.12 : 0;
        playerCat.headGroup.rotation.x = THREE.MathUtils.damp(
          playerCat.headGroup.rotation.x,
          draftTilt,
          7,
          rawDt
        );
      } else {
        playerCat.bodyPivot.position.y = 0;
        playerCat.tailPivot.rotation.y = 0;
        playerCat.headGroup.rotation.x = 0;
      }

      // Companion cat expressive reactions
      if (companionHopTimer > 0) {
        companionHopTimer = Math.max(0, companionHopTimer - rawDt);
        companionCat.bodyPivot.position.y = calm
          ? 0
          : Math.sin((companionHopTimer / 0.48) * Math.PI) * 0.16;
      } else if (!calm) {
        companionCat.bodyPivot.position.y = THREE.MathUtils.damp(
          companionCat.bodyPivot.position.y,
          Math.sin(elapsed * 2.3 + 0.8) * 0.014,
          8,
          rawDt
        );
      } else {
        companionCat.bodyPivot.position.y = 0;
      }

      if (!calm) {
        const modeTiltZ =
          p.focusMode === 'coach' ? 0.14 : p.focusMode === 'quiz' ? -0.1 : 0.04;
        const replyBob = p.isReplying ? Math.sin(elapsed * 7.2) * 0.07 : 0;
        const draftPerk = p.isDrafting ? -0.06 : 0;
        companionCat.headGroup.rotation.z = THREE.MathUtils.damp(
          companionCat.headGroup.rotation.z,
          modeTiltZ + (p.isReplying ? Math.sin(elapsed * 4.2) * 0.08 : 0),
          6,
          rawDt
        );
        companionCat.headGroup.rotation.x = THREE.MathUtils.damp(
          companionCat.headGroup.rotation.x,
          replyBob + draftPerk,
          8,
          rawDt
        );
        companionCat.tailPivot.rotation.y = Math.sin(elapsed * 2.4 + 1.2) * 0.22;
        companionCat.leftArm.rotation.x = THREE.MathUtils.damp(
          companionCat.leftArm.rotation.x,
          p.isReplying ? -0.38 + Math.sin(elapsed * 6.5) * 0.16 : 0,
          8,
          rawDt
        );
      } else {
        companionCat.headGroup.rotation.set(0, 0, 0);
        companionCat.tailPivot.rotation.y = 0;
        companionCat.leftArm.rotation.x = 0;
      }

      // Soft sofa halo & click-to-walk indicator
      const showHalo = p.loungeState === 'standing';
      sofaHalo.visible = showHalo;
      if (showHalo) {
        const haloPulse = calm ? 1 : 1 + Math.sin(elapsed * 3.4) * 0.06;
        sofaHalo.scale.set(haloPulse, haloPulse, 1);
        sofaHaloMat.opacity = sofaHovered ? 0.85 : lastNearSofa ? 0.68 : 0.28;
      }

      walkRing.visible = Boolean(clickTarget) && p.loungeState === 'standing';
      if (clickTarget) {
        walkRing.position.set(clickTarget.x, 0.038, clickTarget.z);
      }

      // Gentle steam wisps on coffee table mugs
      for (let i = 0; i < steamMeshes.length; i++) {
        const puff = steamMeshes[i];
        if (calm) {
          puff.visible = false;
        } else {
          puff.visible = true;
          const phase = (elapsed * 0.55 + i * 0.5) % 1;
          puff.position.y = 0.46 + phase * 0.22;
          const sc = 0.7 + Math.sin(phase * Math.PI) * 0.65;
          puff.scale.set(sc, sc, sc);
        }
      }

      // Smooth calm camera framing across entry / standing / seated / viewMode
      const pose = evaluatePurrchatCameraPose(
        p.loungeState,
        p.loungeState === 'seated' ? PURRCHAT_PLAYER_SOFA.x : body.pos.x,
        p.loungeState === 'seated' ? PURRCHAT_PLAYER_SOFA.z : body.pos.z,
        p.viewMode
      );
      _camGoal.set(pose.posX, pose.posY, pose.posZ);
      _lookGoal.set(pose.targetX, pose.targetY, pose.targetZ);

      if (calm) {
        camera.position.copy(_camGoal);
        _currentLook.copy(_lookGoal);
      } else {
        const alpha = Math.min(1, rawDt * 4.2);
        camera.position.lerp(_camGoal, alpha);
        _currentLook.lerp(_lookGoal, alpha);
      }
      camera.lookAt(_currentLook);

      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    const onVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        keys.clear();
      } else {
        lastTime = performance.now();
        scheduleNextFrame();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    scheduleNextFrame();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texSet.forEach((t) => t.dispose());
      texSet.clear();
      playerCat.dispose();
      companionCat.dispose();
      catMats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [catPersona, outfitsKey, professorAccessories]);

  return (
    <div
      ref={mountRef}
      data-testid="purrchat-lounge-stage"
      className={`w-full h-full touch-none select-none overflow-hidden ${className}`}
    />
  );
};
