import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createRoomEnvironmentTexture,
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  scheduleWebGLFrame,
} from './webglLifecycle';
import type { CinemaEpisode, CinemaLine, CinemaShow } from '../engine/catCinemaEngine';
import { resolveCatWorldCollisions } from '../engine/catPhysicsEngine';
import {
  getMeowscreenyFloorY,
  getMeowscreenyHallPhysicsLayout,
  isNearProjector,
  MEOWSCREENY_HALL_BOUNDS,
  MEOWSCREENY_PROJECTOR_POS,
  MEOWSCREENY_ROW_RISERS,
  MEOWSCREENY_SCREEN_SPEC,
  MEOWSCREENY_SEATS,
  MEOWSCREENY_SPAWN,
  resolveAudienceReaction,
  resolveNearestOpenSeat,
  type MeowscreenyHallSpec,
  type MeowscreenySeatSpec,
} from '../engine/meowscreenyHallEngine';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, type CatRig } from './catModel';

export interface MeowscreenyProximityState {
  nearSeat: MeowscreenySeatSpec | null;
  nearProjector: boolean;
}

export interface MeowscreenyTheaterStageProps {
  hall: MeowscreenyHallSpec;
  show: CinemaShow;
  episode: CinemaEpisode;
  currentLine: CinemaLine;
  lineIndex: number;
  isPlaying: boolean;
  seatedSeatId: string | null;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories: boolean;
  reducedMotion: boolean;
  staticSceneMode: boolean;
  controlsBlocked: boolean;
  onProximityChange: (state: MeowscreenyProximityState) => void;
  onSelectSeat: (seatId: string) => void;
  onOpenProjector: () => void;
  onToggleSit: () => void;
  className?: string;
}

// Module-scope scratch math objects (zero GC allocations inside tick loop)
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _moveVec = new THREE.Vector3();
const _nextPos = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentCamLook = new THREE.Vector3(0, 1.8, -3.5);
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();

function createCarpetTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c1826';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle woven diamond motif
  ctx.strokeStyle = 'rgba(217, 179, 108, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 32, y + 6);
      ctx.lineTo(x + 58, y + 32);
      ctx.lineTo(x + 32, y + 58);
      ctx.lineTo(x + 6, y + 32);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Gold runner borders
  ctx.fillStyle = '#c8a258';
  ctx.fillRect(10, 0, 6, 512);
  ctx.fillRect(240, 0, 6, 512);
  ctx.fillStyle = 'rgba(245, 215, 140, 0.35)';
  ctx.fillRect(22, 0, 3, 512);
  ctx.fillRect(231, 0, 3, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAniso);
  return tex;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function paintCinemaScreen(
  canvas: HTMLCanvasElement,
  params: {
    hall: MeowscreenyHallSpec;
    show: CinemaShow;
    episode: CinemaEpisode;
    line: CinemaLine;
    lineIndex: number;
    isPlaying: boolean;
  }
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const { hall, show, episode, line, lineIndex, isPlaying } = params;
  const palette = hall.palette;

  // Warm cinema backdrop gradient tailored to active reel
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, palette.screenTop);
  grad.addColorStop(0.55, '#172033');
  grad.addColorStop(1, palette.screenBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Soft stage spotlight glow behind characters
  const spot = ctx.createRadialGradient(width * 0.5, height * 0.44, 24, width * 0.5, height * 0.44, 340);
  spot.addColorStop(0, `${palette.accentHex}55`);
  spot.addColorStop(0.55, `${palette.accentHex}18`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative silhouette floor / horizon arch
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, height * 0.72, width, height * 0.28);
  ctx.strokeStyle = `${palette.accentHex}44`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, height * 0.72);
  ctx.lineTo(width - 40, height * 0.72);
  ctx.stroke();

  // Stylized movie cast silhouettes (Cat / Ginger / Professor) reacting to active speaker
  const drawCatSilhouette = (
    cx: number,
    cy: number,
    scale: number,
    coatColor: string,
    active: boolean
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    if (active) {
      const aura = ctx.createRadialGradient(0, -18, 8, 0, -18, 66);
      aura.addColorStop(0, `${palette.accentHex}66`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -18, 66, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body
    ctx.fillStyle = coatColor;
    ctx.beginPath();
    ctx.ellipse(0, 26, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head
    ctx.beginPath();
    ctx.arc(0, -18, 28, 0, Math.PI * 2);
    ctx.fill();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-22, -32);
    ctx.lineTo(-27, -56);
    ctx.lineTo(-6, -42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -32);
    ctx.lineTo(27, -56);
    ctx.lineTo(6, -42);
    ctx.closePath();
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-10, -19, 3.8, active ? 5.2 : 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -19, 3.8, active ? 5.2 : 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-9, -21, 1.4, 0, Math.PI * 2);
    ctx.arc(11, -21, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, -11, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Speaker ring
    if (active) {
      ctx.strokeStyle = palette.accentHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -18, 34, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawCatSilhouette(
    width * 0.28,
    height * 0.56,
    line.speaker === 'Ginger' ? 1.15 : 0.94,
    '#ea9252',
    line.speaker === 'Ginger'
  );
  drawCatSilhouette(
    width * 0.5,
    height * 0.54,
    line.speaker === 'Cat' ? 1.24 : 0.98,
    '#f4f4f6',
    line.speaker === 'Cat'
  );
  drawCatSilhouette(
    width * 0.72,
    height * 0.56,
    line.speaker === 'Professor' ? 1.15 : 0.94,
    '#94a3b8',
    line.speaker === 'Professor'
  );

  // Top marquee bar
  ctx.fillStyle = 'rgba(2, 6, 23, 0.52)';
  ctx.fillRect(0, 0, width, 54);
  ctx.fillStyle = palette.accentHex;
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`NOW SHOWING · ${show.level} · ${show.genre.toUpperCase()}`, 28, 27);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(
    `${show.title}  ·  Ep ${episode.episodeNumber}  (${lineIndex + 1}/${episode.lines.length})`,
    width - 28,
    27
  );

  // In-world subtitle band near bottom of projected image
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(48, height - 116, width - 96, 92);
  ctx.strokeStyle = `${palette.accentHex}70`;
  ctx.lineWidth = 2;
  ctx.strokeRect(48, height - 116, width - 96, 92);

  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accentHex;
  ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
  const speakerLabel = line.characterName ?? line.speaker;
  ctx.fillText(
    `${speakerLabel.toUpperCase()}${line.sceneTitle ? `  ·  ${line.sceneTitle}` : ''}`,
    width / 2,
    height - 92
  );

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  const wrapped = wrapCanvasText(ctx, line.textEn, width - 140);
  wrapped.slice(0, 2).forEach((row, i) => {
    ctx.fillText(row, width / 2, height - 60 + i * 27);
  });

  // Pause indicator corner stamp
  if (!isPlaying) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(width - 126, 68, 98, 34);
    ctx.strokeStyle = palette.accentHex;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(width - 126, 68, 98, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', width - 77, 86);
  }

  // Subtle corner vignette
  const vig = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.25,
    width / 2,
    height / 2,
    width * 0.65
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,6,23,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

interface ViewerPoolSlot {
  rig: CatRig;
  phaseOffset: number;
  seat: MeowscreenySeatSpec | null;
}

export const MeowscreenyTheaterStage: React.FC<MeowscreenyTheaterStageProps> = ({
  hall,
  show,
  episode,
  currentLine,
  lineIndex,
  isPlaying,
  seatedSeatId,
  catPersona,
  equippedOutfits,
  professorAccessories,
  reducedMotion,
  staticSceneMode,
  controlsBlocked,
  onProximityChange,
  onSelectSeat,
  onOpenProjector,
  onToggleSit,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Latest props synced to refs so WebGLRenderer never tears down on UI state changes
  const hallRef = useRef(hall);
  const showRef = useRef(show);
  const episodeRef = useRef(episode);
  const lineRef = useRef(currentLine);
  const lineIndexRef = useRef(lineIndex);
  const isPlayingRef = useRef(isPlaying);
  const seatedSeatIdRef = useRef(seatedSeatId);
  const reducedMotionRef = useRef(reducedMotion);
  const staticSceneModeRef = useRef(staticSceneMode);
  const controlsBlockedRef = useRef(controlsBlocked);
  const callbacksRef = useRef({
    onProximityChange,
    onSelectSeat,
    onOpenProjector,
    onToggleSit,
  });

  hallRef.current = hall;
  showRef.current = show;
  episodeRef.current = episode;
  lineRef.current = currentLine;
  lineIndexRef.current = lineIndex;
  isPlayingRef.current = isPlaying;
  seatedSeatIdRef.current = seatedSeatId;
  reducedMotionRef.current = reducedMotion;
  staticSceneModeRef.current = staticSceneMode;
  controlsBlockedRef.current = controlsBlocked;
  callbacksRef.current = {
    onProximityChange,
    onSelectSeat,
    onOpenProjector,
    onToggleSit,
  };

  // Imperative scene updaters stored in refs for reactive effects
  const updateScreenRef = useRef<(() => void) | null>(null);
  const updateHallViewersRef = useRef<(() => void) | null>(null);
  const updatePlayerAppearanceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    updateScreenRef.current?.();
  }, [hall.id, show.id, episode.id, lineIndex, currentLine.id, isPlaying]);

  useEffect(() => {
    updateHallViewersRef.current?.();
  }, [hall.id, seatedSeatId]);

  useEffect(() => {
    updatePlayerAppearanceRef.current?.();
  }, [catPersona, equippedOutfits, professorAccessories]);

  // Store latest appearance in ref for updatePlayerAppearanceRef
  const appearanceRef = useRef({ catPersona, equippedOutfits, professorAccessories });
  appearanceRef.current = { catPersona, equippedOutfits, professorAccessories };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'default',
    });
    if (!renderer) return;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1322');
    scene.fog = new THREE.FogExp2('#0c1322', 0.036);

    const envTex = createRoomEnvironmentTexture(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 60);
    camera.position.set(0, 3.05, 5.15);
    camera.lookAt(_currentCamLook);

    // Deterministic resource tracking for leak-free disposal
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    // Lighting rig: cool navy theater atmosphere + warm sconce fill + screen bounce
    const hemiLight = new THREE.HemisphereLight('#7ea1d4', '#1d1424', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#ffe4c4', 0.95);
    keyLight.position.set(4.5, 7.2, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const screenBounceLight = new THREE.PointLight(hallRef.current.palette.glowHex, 6.2, 16, 1.5);
    screenBounceLight.position.set(0, 2.55, -3.55);
    scene.add(screenBounceLight);

    const projectorGlowLight = new THREE.PointLight('#ffdca8', 2.4, 7, 2);
    projectorGlowLight.position.set(0, 2.0, 4.65);
    scene.add(projectorGlowLight);

    // Room shell materials
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#141b2c', roughness: 0.92, metalness: 0.05 })
    );
    const acousticPanelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1c243a', roughness: 0.88, metalness: 0.08 })
    );
    const darkWoodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2b1d1b', roughness: 0.72, metalness: 0.08 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#d4ab5a', roughness: 0.24, metalness: 0.92 })
    );
    const stepLightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fcd34d',
        emissive: '#f59e0b',
        emissiveIntensity: 1.4,
        roughness: 0.35,
      })
    );
    const velvetSeatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#7a1f34', roughness: 0.85, metalness: 0.05 })
    );
    const openSeatRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );

    // Main floor & walls
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 16)), wallMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.02;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const floorClickTarget = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(13.5, 11.5)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    floorClickTarget.rotation.x = -Math.PI / 2;
    floorClickTarget.position.set(0, 0.02, 1.0);

    // Ceiling
    const ceilingMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 16)), wallMat);
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.y = 5.65;
    scene.add(ceilingMesh);

    // Side walls & back wall
    const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 5.8, 15.5)), wallMat);
    leftWall.position.set(-6.95, 2.85, 0.6);
    scene.add(leftWall);
    const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 5.8, 15.5)), wallMat);
    rightWall.position.set(6.95, 2.85, 0.6);
    scene.add(rightWall);
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.3, 5.8, 0.4)), wallMat);
    backWall.position.set(0, 2.85, 7.15);
    scene.add(backWall);
    const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.3, 5.8, 0.4)), wallMat);
    frontWall.position.set(0, 2.85, -5.9);
    scene.add(frontWall);

    // Acoustic wall ribs + warm sconce fixtures along left & right walls
    const ribGeo = trackGeo(new THREE.BoxGeometry(0.18, 4.4, 1.3));
    const sconceGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 0.34, 10));
    const sconceGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.5,
        roughness: 0.3,
      })
    );
    for (const zPos of [-3.2, -0.6, 2.0, 4.6]) {
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(ribGeo, acousticPanelMat);
        rib.position.set(side * 6.66, 2.75, zPos);
        scene.add(rib);

        const sconce = new THREE.Mesh(sconceGeo, sconceGlowMat);
        sconce.position.set(side * 6.5, 3.15, zPos);
        scene.add(sconce);
      }
    }

    // Stepped wooden risers (offset cleanly by Y so zero z-fighting)
    for (const riser of MEOWSCREENY_ROW_RISERS) {
      if (riser.floorY > 0.001) {
        const leftRiser = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.95, riser.floorY, 2.3)),
          darkWoodMat
        );
        leftRiser.position.set(-4.1, riser.floorY / 2, riser.z + 0.25);
        leftRiser.receiveShadow = true;
        scene.add(leftRiser);

        const rightRiser = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.95, riser.floorY, 2.3)),
          darkWoodMat
        );
        rightRiser.position.set(4.1, riser.floorY / 2, riser.z + 0.25);
        rightRiser.receiveShadow = true;
        scene.add(rightRiser);
      }

      // Warm recessed aisle step-lights flanking the center carpet
      for (const side of [-1, 1]) {
        const lightBar = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.14, 0.06, 0.5)),
          stepLightMat
        );
        lightBar.position.set(side * 1.56, riser.floorY + 0.05, riser.z - 0.15);
        scene.add(lightBar);
      }
    }

    // Center sloped red-velvet carpet runner
    const carpetTex = trackTex(createCarpetTexture(maxAniso));
    const carpetMat = trackMat(
      new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92, metalness: 0.02 })
    );
    const runnerFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.8, 3.8)), carpetMat);
    runnerFront.rotation.x = -Math.PI / 2;
    runnerFront.position.set(0, 0.02, -2.45);
    runnerFront.receiveShadow = true;
    scene.add(runnerFront);

    const runnerRamp = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.8, 4.95)), carpetMat);
    runnerRamp.rotation.x = -Math.PI / 2 + Math.atan2(0.48, 4.8);
    runnerRamp.position.set(0, 0.255, 1.85);
    runnerRamp.receiveShadow = true;
    scene.add(runnerRamp);

    const runnerTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.8, 2.2)), carpetMat);
    runnerTop.rotation.x = -Math.PI / 2;
    runnerTop.position.set(0, 0.5, 5.25);
    runnerTop.receiveShadow = true;
    scene.add(runnerTop);

    // Curved 2.39:1 Cinema Screen with live procedural CanvasTexture
    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 1024;
    screenCanvas.height = 428;
    const screenTex = trackTex(new THREE.CanvasTexture(screenCanvas));
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = Math.max(1, maxAniso);

    const screenGeo = trackGeo(
      new THREE.CylinderGeometry(16, 16, MEOWSCREENY_SCREEN_SPEC.height, 40, 1, true, Math.PI - 0.27, 0.54)
    );
    // Flip UVs horizontally so inner concave face reads cleanly left-to-right
    const uvAttr = screenGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setX(i, 1 - uvAttr.getX(i));
    }
    uvAttr.needsUpdate = true;

    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.BackSide })
    );
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, MEOWSCREENY_SCREEN_SPEC.y, MEOWSCREENY_SCREEN_SPEC.z + 16);
    scene.add(screenMesh);

    // Screen velvet stage frame & proscenium curtains
    const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 0.35, 0.4)), brassMat);
    frameTop.position.set(0, 4.48, MEOWSCREENY_SCREEN_SPEC.z - 0.12);
    scene.add(frameTop);
    const frameBottom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, 0.42, 0.72)), darkWoodMat);
    frameBottom.position.set(0, 0.52, MEOWSCREENY_SCREEN_SPEC.z - 0.05);
    scene.add(frameBottom);
    const curtainMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#4c1421', roughness: 0.9, metalness: 0.04 })
    );
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.45, 0.55, 5.2, 12)),
        curtainMat
      );
      curtain.scale.set(1.1, 1, 0.55);
      curtain.position.set(side * 4.95, 2.6, MEOWSCREENY_SCREEN_SPEC.z + 0.08);
      scene.add(curtain);
    }

    // 12 Composite Plush Velvet Seats (single-source MEOWSCREENY_SEATS registry)
    const seatHitTargets: THREE.Mesh[] = [];
    const seatHighlightRings = new Map<string, THREE.Mesh>();
    const seatBaseGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.22, 0.64));
    const seatBackGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.76, 0.16));
    const armGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.28, 0.62));
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8));
    const ringGeo = trackGeo(new THREE.RingGeometry(0.46, 0.58, 24));
    const seatHitGeo = trackGeo(new THREE.BoxGeometry(1.02, 1.05, 0.82));
    const seatHitMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));

    for (const seat of MEOWSCREENY_SEATS) {
      const group = new THREE.Group();
      group.position.set(seat.x, seat.floorY, seat.z);

      const pedestal = new THREE.Mesh(legGeo, brassMat);
      pedestal.position.set(0, 0.16, 0);
      group.add(pedestal);

      const cushion = new THREE.Mesh(seatBaseGeo, velvetSeatMat);
      cushion.position.set(0, 0.36, -0.05);
      cushion.castShadow = !isSoftwareGl;
      cushion.receiveShadow = true;
      group.add(cushion);

      const back = new THREE.Mesh(seatBackGeo, velvetSeatMat);
      back.position.set(0, 0.76, 0.24);
      back.rotation.x = 0.09;
      back.castShadow = !isSoftwareGl;
      group.add(back);

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(armGeo, darkWoodMat);
        arm.position.set(side * 0.44, 0.52, -0.04);
        group.add(arm);
      }

      const ring = new THREE.Mesh(ringGeo, openSeatRingMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.03, -0.05);
      ring.visible = false;
      group.add(ring);
      seatHighlightRings.set(seat.id, ring);

      const hit = new THREE.Mesh(seatHitGeo, seatHitMat);
      hit.position.set(0, 0.55, 0);
      hit.userData = { kind: 'seat', seatId: seat.id };
      group.add(hit);
      seatHitTargets.push(hit);

      scene.add(group);
    }

    // 3–12 Part Composite Vintage 3D Film Projector (with swappable spinning film reels!)
    const projectorGroup = new THREE.Group();
    const projFloorY = getMeowscreenyFloorY(
      MEOWSCREENY_PROJECTOR_POS.x,
      MEOWSCREENY_PROJECTOR_POS.z
    );
    projectorGroup.position.set(
      MEOWSCREENY_PROJECTOR_POS.x,
      projFloorY,
      MEOWSCREENY_PROJECTOR_POS.z
    );

    const projBodyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.42, metalness: 0.72 })
    );
    const reelAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hallRef.current.palette.reelHex,
        emissive: hallRef.current.palette.reelHex,
        emissiveIntensity: 0.32,
        roughness: 0.3,
        metalness: 0.65,
      })
    );
    const lensGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#fef3c7',
        emissive: '#fde68a',
        emissiveIntensity: 1.6,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1,
      })
    );

    // Baseplate + stand column + body housing + lens barrel
    const basePlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.56, 0.64, 0.12, 20)),
      brassMat
    );
    basePlate.position.y = 0.06;
    projectorGroup.add(basePlate);

    const standCol = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.18, 14)),
      projBodyMat
    );
    standCol.position.y = 0.65;
    projectorGroup.add(standCol);

    const projCradle = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.54, 0.12, 0.88)),
      brassMat
    );
    projCradle.position.y = 1.22;
    projectorGroup.add(projCradle);

    const projBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.44, 0.76)),
      projBodyMat
    );
    projBody.position.set(0, 1.48, 0.02);
    projBody.castShadow = !isSoftwareGl;
    projectorGroup.add(projBody);

    const lensBarrel = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 16)),
      brassMat
    );
    lensBarrel.rotation.x = Math.PI / 2;
    lensBarrel.position.set(0, 1.48, -0.48);
    projectorGroup.add(lensBarrel);

    const lensElement = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.095, 16, 12)),
      lensGlassMat
    );
    lensElement.position.set(0, 1.48, -0.63);
    projectorGroup.add(lensElement);

    // Twin rotating film reels ("пластинки" / spools)
    const buildReel = (zOffset: number): THREE.Group => {
      const reel = new THREE.Group();
      reel.position.set(0.28, 1.72, zOffset);

      const outerRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.28, 0.028, 10, 24)),
        brassMat
      );
      outerRim.rotation.y = Math.PI / 2;
      reel.add(outerRim);

      const labelDisc = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.23, 0.23, 0.035, 20)),
        reelAccentMat
      );
      labelDisc.rotation.z = Math.PI / 2;
      reel.add(labelDisc);

      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.045, 0.04, 0.52)),
          projBodyMat
        );
        spoke.rotation.x = (i * Math.PI) / 3;
        reel.add(spoke);
      }
      return reel;
    };
    const frontReel = buildReel(-0.18);
    const rearReel = buildReel(0.22);
    projectorGroup.add(frontReel);
    projectorGroup.add(rearReel);

    // Projector proximity ring
    const projectorRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(0.78, 0.94, 28)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: '#fbbf24',
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        })
      )
    );
    projectorRing.rotation.x = -Math.PI / 2;
    projectorRing.position.y = 0.03;
    projectorGroup.add(projectorRing);

    // Click proxy box for projector
    const projHit = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.15, 2.25, 1.15)),
      trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    projHit.position.set(0, 1.1, 0);
    projHit.userData = { kind: 'projector' };
    projectorGroup.add(projHit);

    scene.add(projectorGroup);

    // Volumetric light beam cone from projector lens toward curved screen
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: hallRef.current.palette.glowHex,
        transparent: true,
        opacity: 0.085,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      })
    );
    const beamLength = 10.6;
    const beamGeo = trackGeo(new THREE.CylinderGeometry(0.14, 2.35, beamLength, 24, 1, true));
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(0, 2.24, -0.35);
    beamMesh.rotation.x = Math.PI / 2 + Math.atan2(0.57, beamLength);
    beamMesh.renderOrder = 2;
    scene.add(beamMesh);

    // Slow drifting dust motes inside projector beam
    const moteCount = 60;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const t = Math.random();
      const spread = 0.25 + t * 2.1;
      motePositions[i * 3] = (Math.random() - 0.5) * spread * 2;
      motePositions[i * 3 + 1] = 1.9 + t * 0.65 + (Math.random() - 0.5) * 1.1;
      motePositions[i * 3 + 2] = 4.6 - t * 9.2;
      moteSeeds[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = trackGeo(new THREE.BufferGeometry());
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteMat = trackMat(
      new THREE.PointsMaterial({
        color: '#fde68a',
        size: 0.055,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const dustMotes = new THREE.Points(moteGeo, moteMat);
    dustMotes.renderOrder = 3;
    scene.add(dustMotes);

    // Cat rigs: 1 walkable player cat + 11 pooled reusable audience viewer cats
    const catMats = createCatMaterialLibrary(maxAniso);
    const playerRig = buildCatRig(catMats, 'primary');
    playerRig.applyAppearance({
      persona: appearanceRef.current.catPersona,
      equippedOutfits: appearanceRef.current.equippedOutfits,
      sceneProfessorMode: appearanceRef.current.professorAccessories,
    });
    playerRig.root.scale.setScalar(0.84);
    playerRig.root.position.set(
      MEOWSCREENY_SPAWN.x,
      getMeowscreenyFloorY(MEOWSCREENY_SPAWN.x, MEOWSCREENY_SPAWN.z),
      MEOWSCREENY_SPAWN.z
    );
    playerRig.root.rotation.y = MEOWSCREENY_SPAWN.yaw;
    scene.add(playerRig.root);

    const viewerPool: ViewerPoolSlot[] = [];
    for (let i = 0; i < MEOWSCREENY_SEATS.length - 1; i++) {
      const variant =
        i % 3 === 0 ? 'companionA' : i % 3 === 1 ? 'companionB' : 'primary';
      const rig = buildCatRig(catMats, variant);
      rig.root.scale.setScalar(0.76);
      rig.root.visible = false;
      rig.root.rotation.y = Math.PI; // facing screen (-Z)
      scene.add(rig.root);
      viewerPool.push({ rig, phaseOffset: i * 1.1, seat: null });
    }

    const physicsLayout = getMeowscreenyHallPhysicsLayout();

    // Runtime state (no React state churn inside RAF loop)
    let playerX: number = MEOWSCREENY_SPAWN.x;
    let playerZ: number = MEOWSCREENY_SPAWN.z;
    let playerYaw: number = MEOWSCREENY_SPAWN.yaw;
    let walkTarget: { x: number; z: number; sitSeatId?: string } | null = null;
    const keysDown = new Set<string>();
    let lastNearSeatId: string | null = null;
    let lastNearProjector = false;

    const refreshScreen = () => {
      paintCinemaScreen(screenCanvas, {
        hall: hallRef.current,
        show: showRef.current,
        episode: episodeRef.current,
        line: lineRef.current,
        lineIndex: lineIndexRef.current,
        isPlaying: isPlayingRef.current,
      });
      screenTex.needsUpdate = true;

      const pal = hallRef.current.palette;
      reelAccentMat.color.set(pal.reelHex);
      reelAccentMat.emissive.set(pal.reelHex);
      beamMat.color.setHex(pal.glowHex);
      screenBounceLight.color.setHex(pal.glowHex);
    };

    const refreshViewers = () => {
      const currentHall = hallRef.current;
      viewerPool.forEach((slot, idx) => {
        const viewer = currentHall.viewers[idx];
        if (!viewer) {
          slot.rig.root.visible = false;
          slot.seat = null;
          return;
        }
        const seat = MEOWSCREENY_SEATS.find((s) => s.id === viewer.seatId) ?? null;
        if (!seat) {
          slot.rig.root.visible = false;
          slot.seat = null;
          return;
        }
        slot.seat = seat;
        slot.phaseOffset = viewer.phaseOffset;
        slot.rig.root.visible = true;
        slot.rig.root.position.set(seat.x, seat.seatTopY, seat.z - 0.04);
        slot.rig.root.rotation.y = Math.PI;
      });
    };

    const refreshAppearance = () => {
      playerRig.applyAppearance({
        persona: appearanceRef.current.catPersona,
        equippedOutfits: appearanceRef.current.equippedOutfits,
        sceneProfessorMode: appearanceRef.current.professorAccessories,
      });
    };

    updateScreenRef.current = refreshScreen;
    updateHallViewersRef.current = refreshViewers;
    updatePlayerAppearanceRef.current = refreshAppearance;

    refreshScreen();
    refreshViewers();

    // Pre-warm shaders on hardware GPU only
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Event listeners
    const onKeyDown = (e: KeyboardEvent) => {
      if (controlsBlockedRef.current) return;
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
      ) {
        e.preventDefault();
        // Starting manual walk cancels auto-target & stands up gracefully if seated
        if (seatedSeatIdRef.current) {
          callbacksRef.current.onToggleSit();
        }
        walkTarget = null;
        keysDown.add(key);
      } else if (key === 'e') {
        e.preventDefault();
        if (seatedSeatIdRef.current) {
          callbacksRef.current.onToggleSit();
          return;
        }
        if (isNearProjector(playerX, playerZ)) {
          callbacksRef.current.onOpenProjector();
          return;
        }
        const near = resolveNearestOpenSeat(playerX, playerZ, hallRef.current.occupiedSeatIds);
        if (near) {
          callbacksRef.current.onSelectSeat(near.seat.id);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      if (controlsBlockedRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_pointer, camera);

      // Priority 1: Projector click opens reel selector
      const projHits = _raycaster.intersectObject(projHit, false);
      if (projHits.length > 0) {
        callbacksRef.current.onOpenProjector();
        return;
      }

      // Priority 2: Seat click walks to & sits in open seat
      const seatHits = _raycaster.intersectObjects(seatHitTargets, false);
      if (seatHits.length > 0) {
        const seatId = seatHits[0].object.userData?.seatId as string | undefined;
        if (seatId && !hallRef.current.occupiedSeatIds.includes(seatId)) {
          const seat = MEOWSCREENY_SEATS.find((s) => s.id === seatId);
          if (seat) {
            walkTarget = { x: seat.approachX, z: seat.approachZ, sitSeatId: seat.id };
            if (seatedSeatIdRef.current) {
              callbacksRef.current.onToggleSit();
            }
          }
          return;
        }
      }

      // Priority 3: Floor click walks smoothly to that spot
      if (_raycaster.ray.intersectPlane(_floorPlane, _hitPoint)) {
        const cx = THREE.MathUtils.clamp(
          _hitPoint.x,
          MEOWSCREENY_HALL_BOUNDS.minX + 0.5,
          MEOWSCREENY_HALL_BOUNDS.maxX - 0.5
        );
        const cz = THREE.MathUtils.clamp(
          _hitPoint.z,
          MEOWSCREENY_HALL_BOUNDS.minZ + 0.5,
          MEOWSCREENY_HALL_BOUNDS.maxZ - 0.5
        );
        if (seatedSeatIdRef.current) {
          callbacksRef.current.onToggleSit();
        }
        walkTarget = { x: cx, z: cz };
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Loop scheduling with visibility pause, context lost/restored, and software GL afterDraw pacing
    let disposed = false;
    let pausedForHidden = document.hidden;
    let contextLost = false;
    let cancelPending: (() => void) | null = null;
    let lastTimeMs = performance.now();
    let elapsed = 0;

    const scheduleNext = () => {
      if (disposed || pausedForHidden || contextLost) return;
      cancelPending?.();
      cancelPending = scheduleWebGLFrame(
        renderer,
        isSoftwareGl,
        () => disposed || pausedForHidden || contextLost,
        tick,
        80
      );
    };

    const tick = () => {
      if (disposed || pausedForHidden || contextLost) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimeMs) / 1000));
      lastTimeMs = now;
      const isStatic = reducedMotionRef.current || staticSceneModeRef.current;
      if (!isStatic) {
        elapsed += dt;
      }

      const activeSeat = seatedSeatIdRef.current
        ? MEOWSCREENY_SEATS.find((s) => s.id === seatedSeatIdRef.current) ?? null
        : null;

      // Movement logic (when standing)
      let isMoving = false;
      if (!activeSeat) {
        let vx = 0;
        let vz = 0;
        if (keysDown.has('w') || keysDown.has('arrowup')) vz -= 1;
        if (keysDown.has('s') || keysDown.has('arrowdown')) vz += 1;
        if (keysDown.has('a') || keysDown.has('arrowleft')) vx -= 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) vx += 1;

        const speed = 3.8;
        if (vx !== 0 || vz !== 0) {
          const len = Math.hypot(vx, vz);
          _moveVec.set((vx / len) * speed * dt, 0, (vz / len) * speed * dt);
          isMoving = true;
        } else if (walkTarget) {
          const dx = walkTarget.x - playerX;
          const dz = walkTarget.z - playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.22) {
            const sitId = walkTarget.sitSeatId;
            walkTarget = null;
            if (sitId) {
              callbacksRef.current.onSelectSeat(sitId);
            }
          } else {
            const step = Math.min(dist, speed * dt);
            _moveVec.set((dx / dist) * step, 0, (dz / dist) * step);
            isMoving = true;
          }
        }

        if (isMoving) {
          _nextPos.set(
            playerX + _moveVec.x,
            getMeowscreenyFloorY(playerX + _moveVec.x, playerZ + _moveVec.z),
            playerZ + _moveVec.z
          );
          const resolved = resolveCatWorldCollisions(_nextPos, physicsLayout, {
            catRadius: 0.36,
          });
          playerX = resolved.x;
          playerZ = resolved.z;
          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * (isStatic ? 1 : Math.min(1, dt * 10));
        }

        const floorY = getMeowscreenyFloorY(playerX, playerZ);
        const bob = isMoving && !isStatic ? Math.abs(Math.sin(elapsed * 9.5)) * 0.08 : 0;
        playerRig.root.position.set(playerX, floorY + bob, playerZ);
        playerRig.root.rotation.y = playerYaw;
        playerRig.bodyPivot.rotation.x = isMoving && !isStatic ? 0.08 : 0;
        playerRig.tailPivot.rotation.y = isStatic ? 0 : Math.sin(elapsed * 3.1) * 0.22;
      } else {
        // Seated cleanly inside chosen plush chair facing the wide cinema screen
        playerX = activeSeat.x;
        playerZ = activeSeat.z - 0.04;
        playerYaw = Math.PI;
        playerRig.root.position.set(activeSeat.x, activeSeat.seatTopY, activeSeat.z - 0.04);
        playerRig.root.rotation.y = Math.PI;
        playerRig.bodyPivot.rotation.x = -0.05;
        playerRig.tailPivot.rotation.y = 0;
      }

      // Subtle animated reel spin + beam shimmer when movie is playing
      if (isPlayingRef.current && !isStatic) {
        frontReel.rotation.x += dt * 1.45;
        rearReel.rotation.x += dt * 1.45;
        beamMat.opacity = 0.078 + Math.sin(elapsed * 7.2) * 0.008;
        const posAttr = moteGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          const base = posAttr.getY(i);
          posAttr.setY(i, base + Math.sin(elapsed * 0.7 + moteSeeds[i]) * 0.0009);
        }
        posAttr.needsUpdate = true;
      } else {
        beamMat.opacity = 0.05;
      }

      // Audience cats react live to the active dramatic beat / line reaction
      const reactionProfile = resolveAudienceReaction(
        lineRef.current.dramaticBeat,
        lineRef.current.reaction
      );
      for (const slot of viewerPool) {
        if (!slot.rig.root.visible || !slot.seat) continue;
        if (isStatic) {
          slot.rig.root.position.y = slot.seat.seatTopY;
          slot.rig.bodyPivot.rotation.x = reactionProfile.leanForward * 0.5;
          slot.rig.leftEar.rotation.z = 0;
          slot.rig.rightEar.rotation.z = 0;
        } else {
          const phase = elapsed * reactionProfile.swaySpeed + slot.phaseOffset;
          const hop = isPlayingRef.current
            ? Math.max(0, Math.sin(phase)) * reactionProfile.bounceAmp
            : Math.sin(phase * 0.5) * 0.01;
          slot.rig.root.position.y = slot.seat.seatTopY + hop;
          slot.rig.bodyPivot.rotation.x =
            reactionProfile.leanForward + Math.sin(phase * 0.8) * 0.03;
          const earTilt = Math.sin(phase * 1.4) * reactionProfile.earPerk * 0.35;
          slot.rig.leftEar.rotation.z = earTilt;
          slot.rig.rightEar.rotation.z = -earTilt;
          slot.rig.headGroup.rotation.y = Math.sin(phase * 0.45) * 0.08;
        }
      }

      // Proximity checks + open seat highlight ring
      const nearSeatMatch = activeSeat
        ? null
        : resolveNearestOpenSeat(playerX, playerZ, hallRef.current.occupiedSeatIds);
      const nearProj = activeSeat ? false : isNearProjector(playerX, playerZ);
      const nearSeatId = nearSeatMatch?.seat.id ?? null;

      if (nearSeatId !== lastNearSeatId || nearProj !== lastNearProjector) {
        lastNearSeatId = nearSeatId;
        lastNearProjector = nearProj;
        callbacksRef.current.onProximityChange({
          nearSeat: nearSeatMatch?.seat ?? null,
          nearProjector: nearProj,
        });
      }

      for (const [id, ring] of seatHighlightRings.entries()) {
        const occupied = hallRef.current.occupiedSeatIds.includes(id);
        ring.visible = !occupied && (id === nearSeatId || (!activeSeat && id === seatedSeatIdRef.current));
      }
      projectorRing.visible = !activeSeat;

      // Exponentially damped camera transition: Follow view ↔ Seated Cinema POV
      if (activeSeat) {
        _camTargetPos.set(
          activeSeat.x * 0.58,
          activeSeat.seatTopY + 0.92,
          activeSeat.z - 0.55
        );
        _camTargetLook.set(0, MEOWSCREENY_SCREEN_SPEC.y - 0.05, MEOWSCREENY_SCREEN_SPEC.z);
      } else {
        _camTargetPos.set(
          THREE.MathUtils.clamp(playerX * 0.65, -3.4, 3.4),
          getMeowscreenyFloorY(playerX, playerZ) + 2.35,
          THREE.MathUtils.clamp(playerZ + 3.05, 0.4, 6.6)
        );
        _camTargetLook.set(playerX * 0.35, 1.85, playerZ - 3.6);
      }

      const lambda = isStatic ? 60 : 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, lambda, dt);
      _currentCamLook.x = THREE.MathUtils.damp(_currentCamLook.x, _camTargetLook.x, lambda, dt);
      _currentCamLook.y = THREE.MathUtils.damp(_currentCamLook.y, _camTargetLook.y, lambda, dt);
      _currentCamLook.z = THREE.MathUtils.damp(_currentCamLook.z, _camTargetLook.z, lambda, dt);
      camera.lookAt(_currentCamLook);

      renderer.render(scene, camera);
      scheduleNext();
    };

    const onVisibilityChange = () => {
      pausedForHidden = document.hidden;
      if (pausedForHidden) {
        cancelPending?.();
        cancelPending = null;
        keysDown.clear();
      } else {
        lastTimeMs = performance.now();
        scheduleNext();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelPending?.();
      cancelPending = null;
    };

    const onContextRestored = () => {
      contextLost = false;
      lastTimeMs = performance.now();
      scheduleNext();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    scheduleNext();

    return () => {
      disposed = true;
      cancelPending?.();
      cancelPending = null;
      updateScreenRef.current = null;
      updateHallViewersRef.current = null;
      updatePlayerAppearanceRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      playerRig.dispose();
      viewerPool.forEach((slot) => slot.rig.dispose());
      catMats.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      floorClickTarget.geometry.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="meowscreeny-theater-canvas-host"
      className={`w-full h-full relative overflow-hidden bg-[#0c1322] select-none cursor-pointer ${className}`}
      aria-label={`3D Cinema Hall: ${hall.name}, showing ${show.title}`}
    />
  );
};
