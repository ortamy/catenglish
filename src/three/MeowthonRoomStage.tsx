import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { MeowthonPhase, MeowthonPublicPlayerStatus } from '../engine/meowthonEngine';
import type { CatOutfitId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import {
  createPlaymatTexture,
  createTextureRegistry,
  createWainscotTexture,
  createWoodPlankTexture,
} from './proceduralTextures';
import {
  createBookshelfProp,
  createLeafyPlanterProp,
  createPipedCushionProp,
  createSlatCrateProp,
  createWarmSconceProp,
  type PropHandle,
} from './sharedPropBuilders';
import { StaticSceneFallback } from './StaticSceneFallback';
import {
  createRoomEnvironmentTexture,
  detectSoftwareWebGL,
  scheduleWebGLFrame,
} from './webglLifecycle';

export interface MeowthonRoomStageProps {
  phase: MeowthonPhase;
  roomCode: string;
  boardTitle: string;
  boardSubtitle: string;
  questionProgressLabel: string;
  players: MeowthonPublicPlayerStatus[];
  activePlayerId: string | null;
  equippedOutfits?: CatOutfitId[];
  reactionNonce: number;
  reactionMap: Record<string, 'nod' | 'hop' | 'oops' | 'idle'>;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
}

function drawRoomBoardTexture(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  payload: {
    phase: MeowthonPhase;
    roomCode: string;
    boardTitle: string;
    boardSubtitle: string;
    questionProgressLabel: string;
    players: MeowthonPublicPlayerStatus[];
  }
): void {
  // Chalkboard / classroom lounge matte dark slate surface
  ctx.fillStyle = '#14212b';
  ctx.fillRect(0, 0, w, h);

  // Subtle inner border frame
  ctx.strokeStyle = payload.phase === 'reveal' ? '#34d399' : '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Header strip
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`MEOWTHON · ${payload.roomCode}`, 44, 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = payload.phase === 'reveal' ? '#6ee7b7' : '#fcd34d';
  ctx.fillText(payload.questionProgressLabel || 'READY', w - 44, 62);

  // Main title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  const title = (payload.boardTitle || 'Meowthon Co-op').slice(0, 34);
  ctx.fillText(title, w / 2, 168);

  // Subtitle
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 26px system-ui, -apple-system, sans-serif';
  const sub = (payload.boardSubtitle || 'Blind answers → Reveal → Score').slice(0, 52);
  ctx.fillText(sub, w / 2, 224);

  // Player status pills along bottom of board (strictly blind: only "READY/LOCKED" during turn-blind)
  const count = Math.max(1, payload.players.length);
  const pillW = Math.min(200, (w - 110 - (count - 1) * 18) / count);
  const totalRowW = pillW * count + (count - 1) * 18;
  const startX = (w - totalRowW) / 2;

  payload.players.forEach((p, idx) => {
    const px = startX + idx * (pillW + 18);
    const py = 286;
    const ph = 78;
    ctx.fillStyle = p.answered ? '#065f46' : '#1e293b';
    ctx.fillRect(px, py, pillW, ph);
    ctx.strokeStyle = p.accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(px, py, pillW, ph);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.fillText(p.name.slice(0, 10), px + pillW / 2, py + 32);

    ctx.fillStyle = p.answered ? '#a7f3d0' : '#94a3b8';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    const badge =
      payload.phase === 'turn-blind'
        ? p.answered
          ? 'LOCKED'
          : 'THINKING'
        : `${p.score} pts`;
    ctx.fillText(badge, px + pillW / 2, py + 60);
  });
}

const SEAT_LAYOUTS: Record<number, Array<{ x: number; z: number; yaw: number }>> = {
  2: [
    { x: -1.15, z: 0.72, yaw: Math.PI * 0.86 },
    { x: 1.15, z: 0.72, yaw: -Math.PI * 0.86 },
  ],
  3: [
    { x: -1.65, z: 0.45, yaw: Math.PI * 0.76 },
    { x: 0, z: 1.12, yaw: Math.PI },
    { x: 1.65, z: 0.45, yaw: -Math.PI * 0.76 },
  ],
  4: [
    { x: -1.85, z: 0.25, yaw: Math.PI * 0.72 },
    { x: -0.68, z: 1.05, yaw: Math.PI * 0.9 },
    { x: 0.68, z: 1.05, yaw: -Math.PI * 0.9 },
    { x: 1.85, z: 0.25, yaw: -Math.PI * 0.72 },
  ],
};

export const MeowthonRoomStage: React.FC<MeowthonRoomStageProps> = ({
  phase,
  roomCode,
  boardTitle,
  boardSubtitle,
  questionProgressLabel,
  players,
  activePlayerId,
  equippedOutfits = [],
  reactionNonce,
  reactionMap,
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const stateRef = useRef({
    phase,
    roomCode,
    boardTitle,
    boardSubtitle,
    questionProgressLabel,
    players,
    activePlayerId,
    equippedOutfits,
    reducedMotion,
    lastBoardKey: '',
    lastReactionNonce: reactionNonce,
    animMap: {} as Record<string, { kind: 'nod' | 'hop' | 'oops' | 'idle'; timer: number }>,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.phase = phase;
    s.roomCode = roomCode;
    s.boardTitle = boardTitle;
    s.boardSubtitle = boardSubtitle;
    s.questionProgressLabel = questionProgressLabel;
    s.players = players;
    s.activePlayerId = activePlayerId;
    s.equippedOutfits = equippedOutfits;
    s.reducedMotion = reducedMotion;

    if (reactionNonce !== s.lastReactionNonce) {
      s.lastReactionNonce = reactionNonce;
      if (!reducedMotion) {
        for (const [pid, kind] of Object.entries(reactionMap)) {
          s.animMap[pid] = { kind, timer: kind === 'nod' ? 0.55 : 0.72 };
        }
      }
    }
  }, [
    phase,
    roomCode,
    boardTitle,
    boardSubtitle,
    questionProgressLabel,
    players,
    activePlayerId,
    equippedOutfits,
    reactionNonce,
    reactionMap,
    reducedMotion,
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
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    const bgHex = 0xe9efe9;
    threeScene.background = new THREE.Color(bgHex);
    threeScene.fog = new THREE.Fog(bgHex, 9.5, 22);

    const envTex = createRoomEnvironmentTexture(renderer);
    threeScene.environment = envTex;
    threeScene.environmentIntensity = 0.58;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 45);
    camera.position.set(0, 2.55, 5.25);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.target.set(0, 1.05, -1.0);

    // Warm/cool matte studio lighting
    const hemi = new THREE.HemisphereLight(0xf1f5f9, 0xd6ccc2, 0.96);
    const key = new THREE.DirectionalLight(0xfff7ed, 1.38);
    key.position.set(3.8, 6.2, 4.6);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    const d = 4.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    const rim = new THREE.DirectionalLight(0xa7f3d0, 0.52);
    rim.position.set(-4.2, 3.8, -3.6);
    threeScene.add(hemi, key, rim);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const texRegistry = createTextureRegistry();
    const propHandles: PropHandle[] = [];
    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const texs: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      mats.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      texs.push(t);
      return t;
    };

    const floorTex = texRegistry.track(
      createWoodPlankTexture({
        baseHex: '#decbb5',
        grainHex: 'rgba(102, 68, 38, 0.10)',
        repeat: [5, 5],
        maxAnisotropy: maxAniso,
      })
    );
    const woodTex = texRegistry.track(
      createWoodPlankTexture({
        baseHex: '#9d7048',
        repeat: [2, 1],
        maxAnisotropy: maxAniso,
      })
    );
    const wainscotTex = texRegistry.track(
      createWainscotTexture({
        upperHex: '#efe9df',
        panelHex: '#e2d7c5',
        trimHex: '#c6b49c',
        maxAnisotropy: maxAniso,
      })
    );
    const playmatTex = texRegistry.track(
      createPlaymatTexture({
        baseHex: '#0f766e',
        ringHex: '#159187',
        borderHex: '#e6d5b8',
        accentHex: '#fbbf24',
        maxAnisotropy: maxAniso,
      })
    );

    // Matte Cozy Classroom Lounge Room
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0xf4ece0,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(14, 48)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;

    const rugMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: playmatTex,
        roughness: 0.96,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const rugTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe6d5b8,
        roughness: 0.88,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.72, 48)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.012, 0.35);
    rug.receiveShadow = true;
    const rugTrim = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.58, 2.74, 48)), rugTrimMat);
    rugTrim.rotation.x = -Math.PI / 2;
    rugTrim.position.set(0, 0.016, 0.35);

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.92, metalness: 0.0 })
    );
    const wainscotMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: wainscotTex,
        color: 0xb98d64,
        roughness: 0.82,
        metalness: 0.02,
      })
    );
    const woodMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: woodTex,
        color: 0xb5865a,
        roughness: 0.78,
        metalness: 0.03,
      })
    );

    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 4.4, 0.25)), wallMat);
    backWall.position.set(0, 2.2, -2.55);
    backWall.receiveShadow = true;

    const wainscot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.0, 0.29)), wainscotMat);
    wainscot.position.set(0, 0.5, -2.53);

    // Side classroom walls with dado trim and warm sconces
    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.25, 4.4, 7.2));
    const sideWainscotGeo = trackGeo(new THREE.BoxGeometry(0.29, 1.0, 7.2));
    const sideDadoGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.07, 7.2));
    for (const side of [-1, 1]) {
      const sWall = new THREE.Mesh(sideWallGeo, wallMat);
      sWall.position.set(side * 4.72, 2.2, 0.95);
      sWall.receiveShadow = true;
      const sWain = new THREE.Mesh(sideWainscotGeo, wainscotMat);
      sWain.position.set(side * 4.7, 0.5, 0.95);
      const sDado = new THREE.Mesh(sideDadoGeo, woodMat);
      sDado.position.set(side * 4.69, 1.02, 0.95);
      threeScene.add(sWall, sWain, sDado);

      const sconce = createWarmSconceProp({ scale: 1.1 });
      sconce.group.position.set(side * 4.56, 2.1, -0.75);
      sconce.group.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      propHandles.push(sconce);
      threeScene.add(sconce.group);
    }

    // Dynamic Chalkboard / Screen updated ONLY via CanvasTexture (never recreating meshes)
    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = 1024;
    boardCanvas.height = 420;
    const boardCtx = boardCanvas.getContext('2d');
    const boardTex = trackTex(new THREE.CanvasTexture(boardCanvas));
    boardTex.colorSpace = THREE.SRGBColorSpace;
    boardTex.anisotropy = maxAniso;

    const boardFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.15, 2.22, 0.14)), woodMat);
    boardFrame.position.set(0, 1.98, -2.36);
    boardFrame.castShadow = !isSoftwareGl;
    const boardScreenMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: boardTex,
        roughness: 0.68,
        metalness: 0.05,
      })
    );
    const boardScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.86, 1.98)),
      boardScreenMat
    );
    boardScreen.position.set(0, 1.98, -2.28);

    const chalkTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.09, 0.22)), woodMat);
    chalkTray.position.set(0, 0.87, -2.24);

    // Chalk sticks + wooden felt eraser resting on chalkTray
    const chalkWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
    const chalkGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }));
    const eraserWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92653d, roughness: 0.72 }));
    const eraserFeltMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.95 }));
    const chalkGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10));
    const chalkA = new THREE.Mesh(chalkGeo, chalkWhiteMat);
    chalkA.rotation.set(0, 0.14, Math.PI / 2);
    chalkA.position.set(-1.35, 0.93, -2.21);
    const chalkB = new THREE.Mesh(chalkGeo, chalkGoldMat);
    chalkB.rotation.set(0, -0.22, Math.PI / 2);
    chalkB.position.set(-1.12, 0.93, -2.23);
    const eraserWood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.042, 0.085)), eraserWoodMat);
    eraserWood.position.set(1.22, 0.945, -2.21);
    const eraserFelt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.02, 0.085)), eraserFeltMat);
    eraserFelt.position.set(1.22, 0.918, -2.21);

    // Flanking handcrafted planters & corner bookshelf + slat crate
    for (const side of [-1, 1]) {
      const planter = createLeafyPlanterProp({
        scale: 0.96,
        potColor: '#b97e5d',
        rimColor: '#cf9574',
        leafColor: '#3b8c66',
        leafCount: 12,
        includeStand: true,
        castShadow: !isSoftwareGl,
      });
      planter.group.position.set(side * 3.15, 0, -1.78);
      propHandles.push(planter);
      threeScene.add(planter.group);
    }

    const sideShelf = createBookshelfProp({
      width: 1.06,
      height: 1.54,
      depth: 0.34,
      woodColor: '#ab794e',
      backColor: '#7b5231',
      woodMap: woodTex,
      includeGlobe: true,
      castShadow: !isSoftwareGl,
    });
    sideShelf.group.position.set(3.45, 0, -0.58);
    sideShelf.group.rotation.y = -0.36;
    propHandles.push(sideShelf);
    threeScene.add(sideShelf.group);

    const supplyCrate = createSlatCrateProp({
      width: 0.56,
      height: 0.38,
      depth: 0.44,
      woodColor: '#c89b6b',
      frameColor: '#96673d',
      woodMap: woodTex,
      castShadow: !isSoftwareGl,
    });
    supplyCrate.group.position.set(-3.45, 0, -0.62);
    supplyCrate.group.rotation.y = 0.28;
    propHandles.push(supplyCrate);
    threeScene.add(supplyCrate.group);

    threeScene.add(
      floor,
      rug,
      rugTrim,
      backWall,
      wainscot,
      boardFrame,
      boardScreen,
      chalkTray,
      chalkA,
      chalkB,
      eraserWood,
      eraserFelt
    );

    // Pre-allocate 4 plush cat rigs + piped cushions so players never leak or remount WebGL
    const catMats = createCatMaterialLibrary(maxAniso);
    const activeHaloGeo = trackGeo(new THREE.RingGeometry(0.54, 0.62, 32));
    const slotPool = Array.from({ length: 4 }, (_, idx) => {
      const rig = buildCatRig(catMats, idx === 0 ? 'primary' : idx === 1 ? 'companionA' : 'companionB');
      const cushionHandle = createPipedCushionProp({
        radius: 0.5,
        height: 0.12,
        fabricColor: '#10b981',
        pipingColor: '#f8fafc',
        buttonColor: '#fbbf24',
        castShadow: !isSoftwareGl,
      });
      propHandles.push(cushionHandle);
      const cushionMat = (cushionHandle.group.children[0] as THREE.Mesh)
        .material as THREE.MeshStandardMaterial;

      const haloMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        })
      );
      const halo = new THREE.Mesh(activeHaloGeo, haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.025;
      halo.visible = false;

      const group = new THREE.Group();
      group.add(cushionHandle.group, halo, rig.root);
      rig.root.position.y = 0.12;
      group.visible = false;
      threeScene.add(group);
      return { group, rig, cushionMat, halo, lastPersona: '', lastColor: '' };
    });

    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }

    let cancelPendingFrame: (() => void) | null = null;
    let disposed = false;
    let contextLost = false;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTime = performance.now();
    let elapsed = 0;

    const refreshBoard = () => {
      const s = stateRef.current;
      const key = JSON.stringify({
        phase: s.phase,
        roomCode: s.roomCode,
        boardTitle: s.boardTitle,
        boardSubtitle: s.boardSubtitle,
        questionProgressLabel: s.questionProgressLabel,
        players: s.players.map((p) => `${p.id}:${p.name}:${p.answered}:${p.score}:${p.accentHex}`),
      });
      if (key === s.lastBoardKey || !boardCtx) return;
      s.lastBoardKey = key;
      drawRoomBoardTexture(boardCtx, boardCanvas.width, boardCanvas.height, s);
      boardTex.needsUpdate = true;
    };

    const scheduleNext = () => {
      if (disposed || docHidden || contextLost) return;
      cancelPendingFrame = scheduleWebGLFrame(
        renderer,
        isSoftwareGl,
        () => disposed || docHidden || contextLost,
        tick,
        85
      );
    };

    const onVisibilityChange = () => {
      docHidden = document.hidden;
      if (docHidden) {
        cancelPendingFrame?.();
        cancelPendingFrame = null;
        return;
      }
      lastTime = performance.now();
      scheduleNext();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelPendingFrame?.();
      cancelPendingFrame = null;
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      contextLost = false;
      setWebglFallback(false);
      lastTime = performance.now();
      refreshBoard();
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

    const tick = () => {
      if (disposed || docHidden || contextLost) return;
      const now = performance.now();
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;
      elapsed += s.reducedMotion ? 0 : dt;

      refreshBoard();

      const layout = SEAT_LAYOUTS[Math.min(4, Math.max(2, s.players.length))] ?? SEAT_LAYOUTS[2];
      for (let i = 0; i < slotPool.length; i++) {
        const slot = slotPool[i];
        const player = s.players[i];
        if (!player) {
          slot.group.visible = false;
          continue;
        }
        slot.group.visible = true;
        const seat = layout[i] ?? layout[0];
        slot.group.position.set(seat.x, 0, seat.z);
        slot.rig.root.rotation.y = seat.yaw;

        if (slot.lastPersona !== player.persona) {
          slot.lastPersona = player.persona;
          slot.rig.applyAppearance({
            persona: player.persona,
            equippedOutfits: i === 0 ? s.equippedOutfits : [],
          });
        }
        if (slot.lastColor !== player.accentHex) {
          slot.lastColor = player.accentHex;
          slot.cushionMat.color.set(player.accentHex);
        }

        const isActive = s.phase === 'turn-blind' && player.id === s.activePlayerId;
        slot.halo.visible = isActive || (s.phase === 'turn-blind' && player.answered);
        slot.halo.scale.setScalar(
          isActive && !s.reducedMotion ? 1 + Math.sin(elapsed * 4.5) * 0.05 : 1
        );

        const anim = s.animMap[player.id];
        if (anim && anim.timer > 0 && !s.reducedMotion) {
          anim.timer = Math.max(0, anim.timer - dt);
          if (anim.kind === 'hop') {
            const prog = 1 - anim.timer / 0.72;
            slot.rig.bodyPivot.position.y = Math.sin(prog * Math.PI) * 0.28;
            slot.rig.headGroup.rotation.set(-0.08, 0, 0);
            slot.rig.leftArm.rotation.set(-0.7, 0, -0.35);
            slot.rig.rightArm.rotation.set(-0.7, 0, 0.35);
          } else if (anim.kind === 'oops') {
            const wob = Math.sin(anim.timer * 24) * 0.14;
            slot.rig.bodyPivot.position.y = 0;
            slot.rig.headGroup.rotation.set(0.16, wob, wob * 0.5);
          } else if (anim.kind === 'nod') {
            const nod = Math.sin((1 - anim.timer / 0.55) * Math.PI * 2) * 0.22;
            slot.rig.bodyPivot.position.y = 0;
            slot.rig.headGroup.rotation.set(Math.max(0, nod), 0, 0);
          }
        } else {
          const breath = s.reducedMotion ? 0 : Math.sin(elapsed * 2.2 + i * 1.1) * 0.014;
          slot.rig.bodyPivot.position.y = 0;
          slot.rig.bodyPivot.scale.set(1 + breath * 0.25, 1 + breath, 1 + breath * 0.25);
          slot.rig.headGroup.rotation.set(isActive ? -0.05 : 0.02, 0, 0);
          slot.rig.leftArm.rotation.set(-0.14, 0, -0.14);
          slot.rig.rightArm.rotation.set(-0.14, 0, 0.14);
        }
        slot.rig.tailPivot.rotation.y = s.reducedMotion
          ? 0.08
          : Math.sin(elapsed * 2.6 + i) * 0.26;
      }

      controls.update();
      renderer.render(threeScene, camera);
      scheduleNext();
    };

    refreshBoard();
    renderer.render(threeScene, camera);
    scheduleNext();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cancelPendingFrame?.();
      cancelPendingFrame = null;
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      slotPool.forEach((slot) => slot.rig.dispose());
      propHandles.forEach((h) => h.dispose());
      texRegistry.dispose();
      catMats.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [staticSceneMode]);

  if (staticSceneMode || webglFallback) {
    return (
      <div
        data-testid="meowthon-3d-stage"
        className={`relative w-full h-full overflow-hidden bg-[#e9efe9] dark:bg-[var(--stage-backdrop)] ${className}`}
      >
        <StaticSceneFallback
          scene={{
            sceneId: 'cozy-lounge',
            action: 'smileHappy',
            mood: 'happy',
            characterCount: players.length >= 3 ? 3 : 2,
            accessibleText: 'Plush cats gathered in the Meowthon quiz lounge.',
            caption: `${boardTitle || 'Meowthon'} · ${roomCode}`,
          }}
        />
      </div>
    );
  }

  return (
    <div
      data-testid="meowthon-3d-stage"
      className={`relative w-full h-full overflow-hidden bg-[#e9efe9] dark:bg-[var(--stage-backdrop)] ${className}`}
    >
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
};
