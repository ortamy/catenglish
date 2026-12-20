import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CatPhysicsBody,
  createCatPhysicsBody,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  evaluateCinemaHubCameraPose,
  getMeowhubCinemaPhysicsLayout,
  MEOWHUB_CINEMA_BOUNDS,
  MEOWHUB_CINEMA_PORTALS,
  MEOWHUB_CINEMA_SPAWN,
  MEOWHUB_SEAT_BANKS,
  MEOWHUB_STANCHION_COORDS,
  resolveNearestCinemaPortal,
  type MeowhubCinemaPortalSpec,
  type MeowhubPortalId,
} from '../engine/meowhubCinemaEngine';
import { shouldPreventHubKeyDefault } from '../engine/doorHubEngine';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';

export interface MeowhubCinemaHubStageProps {
  portals: readonly (MeowhubCinemaPortalSpec & { onEnter: () => void })[];
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onNearbyPortalChange?: (portalId: MeowhubPortalId | null) => void;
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

function createCinemaCarpetTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  // Rich dark burgundy carpet runner with subtle art-deco diamond pattern
  ctx.fillStyle = '#3B1020';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = 'rgba(245, 190, 96, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 0, 236, 512);
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.1)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(128, y + 8);
    ctx.lineTo(188, y + 32);
    ctx.lineTo(128, y + 56);
    ctx.lineTo(68, y + 32);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createCinemaPosterTex(
  portal: MeowhubCinemaPortalSpec,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 400;
  const ctx = c.getContext('2d')!;

  // Deep theatrical screen gradient
  const grad = ctx.createLinearGradient(0, 0, 640, 400);
  grad.addColorStop(0, '#0C1222');
  grad.addColorStop(0.55, '#131A2E');
  grad.addColorStop(1, '#080B14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 400);

  // Accent radial glow
  const radial = ctx.createRadialGradient(320, 165, 24, 320, 165, 280);
  radial.addColorStop(0, `${portal.accentColor}44`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 640, 400);

  // Subtle horizontal cinema scan/curtain lines
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 400; y += 8) {
    ctx.fillRect(0, y, 640, 1);
  }

  // Outer glowing border
  ctx.strokeStyle = portal.accentColor;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, 612, 372, 22);
  ctx.stroke();

  // Top marquee eyebrow
  ctx.fillStyle = portal.accentColor;
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(portal.marqueeTag, 320, 74);

  // Main screening title
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '900 56px system-ui, -apple-system, sans-serif';
  ctx.fillText(portal.title, 320, 162);

  // Room preview strip
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText(portal.roomPreviewLabel, 320, 232);

  // Bottom glowing pill badge
  ctx.fillStyle = portal.accentColor;
  ctx.beginPath();
  ctx.roundRect(205, 288, 230, 56, 28);
  ctx.fill();
  ctx.fillStyle = '#090D16';
  ctx.font = '900 26px system-ui, sans-serif';
  ctx.fillText(portal.progressBadge.toUpperCase(), 320, 317);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export const MeowhubCinemaHubStage: React.FC<MeowhubCinemaHubStageProps> = ({
  portals,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  staticSceneMode = false,
  touchVectorRef,
  onNearbyPortalChange,
  onCatTap,
  onWebglUnavailable,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    portals,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onNearbyPortalChange,
    onCatTap,
    onWebglUnavailable,
  });
  propsRef.current = {
    portals,
    reducedMotion,
    staticSceneMode,
    touchVectorRef,
    onNearbyPortalChange,
    onCatTap,
    onWebglUnavailable,
  };

  const outfitsKey = equippedOutfits.join(',');
  const portalsKey = portals.map((p) => `${p.id}:${p.progressBadge}`).join('|');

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
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090D16');
    scene.fog = new THREE.Fog('#090D16', 10.5, 22);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envTex = pmrem.fromScene(envScene, 0.04).texture;
    scene.environment = envTex;
    envScene.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 45);
    const initCam = evaluateCinemaHubCameraPose(MEOWHUB_CINEMA_SPAWN.x, MEOWHUB_CINEMA_SPAWN.z);
    camera.position.set(initCam.posX, initCam.posY, initCam.posZ);
    _currentLook.set(initCam.targetX, initCam.targetY, initCam.targetZ);
    camera.lookAt(_currentLook);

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

    // Theatrical dark cinema lighting: moody indigo hemi + warm key spot on cat & center stage
    const hemi = new THREE.HemisphereLight('#475569', '#1E1422', 0.65);
    scene.add(hemi);

    const stageSpot = new THREE.DirectionalLight('#FFE7C2', 1.25);
    stageSpot.position.set(0.5, 7.2, 4.8);
    if (!isSoftwareGl) {
      stageSpot.castShadow = true;
      stageSpot.shadow.mapSize.set(1024, 1024);
      const s = 7.5;
      stageSpot.shadow.camera.left = -s;
      stageSpot.shadow.camera.right = s;
      stageSpot.shadow.camera.top = s;
      stageSpot.shadow.camera.bottom = -s;
    }
    scene.add(stageSpot);

    const centerMarqueeLight = new THREE.PointLight('#818CF8', 3.4, 9.5, 1.5);
    centerMarqueeLight.position.set(0, 2.4, -1.9);
    scene.add(centerMarqueeLight);

    const leftMarqueeLight = new THREE.PointLight('#10B981', 2.0, 7.2, 1.5);
    leftMarqueeLight.position.set(-3.2, 2.0, -1.5);
    scene.add(leftMarqueeLight);

    const rightMarqueeLight = new THREE.PointLight('#F59E0B', 2.0, 7.2, 1.5);
    rightMarqueeLight.position.set(3.2, 2.0, -1.5);
    scene.add(rightMarqueeLight);

    // Shared cinema materials
    const darkFloorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#111622', roughness: 0.85, metalness: 0.08 })
    );
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#101420', roughness: 0.92, metalness: 0.04 })
    );
    const curtainMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#3E1123', roughness: 0.86, metalness: 0.02 })
    );
    const velvetSeatMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#5A162D', roughness: 0.78, metalness: 0.05 })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#D4A853', roughness: 0.32, metalness: 0.82 })
    );
    const bezelMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#181E2C', roughness: 0.42, metalness: 0.55 })
    );
    const ledStripMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#FCD34D', transparent: true, opacity: 0.75 })
    );
    const carpetTex = trackTex(createCinemaCarpetTex(maxAniso));
    const carpetMat = trackMat(
      new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.92, metalness: 0.02 })
    );
    const stageDeckMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1A1F2E', roughness: 0.68, metalness: 0.14 })
    );

    // Auditorium floor + burgundy velvet carpet runner + LED aisle strips
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 12)), darkFloorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 0.5);
    floor.receiveShadow = true;
    scene.add(floor);

    const runner = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.55, 8.2)), carpetMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(0, 0.015, 0.85);
    runner.receiveShadow = true;
    scene.add(runner);

    const ledGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.02, 7.6));
    [-1.32, 1.32].forEach((lx) => {
      const strip = new THREE.Mesh(ledGeo, ledStripMat);
      strip.position.set(lx, 0.018, 0.95);
      scene.add(strip);
    });

    // Raised back stage apron below the 3 grand screens
    const stageApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.14, 2.2)), stageDeckMat);
    stageApron.position.set(0, 0.07, -3.15);
    stageApron.receiveShadow = true;
    scene.add(stageApron);

    // Curved-feel theater walls + fluted burgundy velvet side drapes
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 5.2, 0.2)), wallMat);
    backWall.position.set(0, 2.6, -4.15);
    scene.add(backWall);

    const sideWallGeo = trackGeo(new THREE.BoxGeometry(0.2, 5.2, 10.5));
    const drapeGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 4.9, 10));
    [-5.85, 5.85].forEach((sx) => {
      const sw = new THREE.Mesh(sideWallGeo, wallMat);
      sw.position.set(sx, 2.6, 0.6);
      scene.add(sw);
      for (let z = -3.0; z <= 3.6; z += 1.1) {
        const fold = new THREE.Mesh(drapeGeo, curtainMat);
        fold.position.set(sx > 0 ? sx - 0.22 : sx + 0.22, 2.45, z);
        scene.add(fold);
      }
    });

    // Fluted velvet curtains framing back corners
    for (let i = 0; i < 4; i++) {
      const lx = -5.2 + i * 0.26;
      const rx = 5.2 - i * 0.26;
      const lc = new THREE.Mesh(drapeGeo, curtainMat);
      lc.position.set(lx, 2.45, -3.85);
      const rc = new THREE.Mesh(drapeGeo, curtainMat);
      rc.position.set(rx, 2.45, -3.85);
      scene.add(lc, rc);
    }

    // Subtle overhead soft light beam cone focused down the central runner
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#818CF8',
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const projectorBeam = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.6, 5.2, 24, 1, true)),
      beamMat
    );
    projectorBeam.position.set(0, 2.65, -0.45);
    scene.add(projectorBeam);

    // Velvet theater seat rows flanking the aisle (matching MEOWHUB_SEAT_BANKS colliders)
    const seatBackGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.72, 0.14));
    const seatBaseGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.2, 0.44));
    const seatArmGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.44, 0.46));
    MEOWHUB_SEAT_BANKS.forEach((bank) => {
      const row = new THREE.Group();
      row.position.set(bank.x, 0, bank.z);
      const riser = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(bank.halfX * 2 + 0.12, bank.z > 1.5 ? 0.18 : 0.08, bank.halfZ * 2 + 0.1)),
        stageDeckMat
      );
      riser.position.y = bank.z > 1.5 ? 0.09 : 0.04;
      row.add(riser);
      const baseY = bank.z > 1.5 ? 0.18 : 0.08;
      [-0.72, 0, 0.72].forEach((sx) => {
        const back = new THREE.Mesh(seatBackGeo, velvetSeatMat);
        back.position.set(sx, baseY + 0.46, 0.18);
        back.castShadow = !isSoftwareGl;
        const base = new THREE.Mesh(seatBaseGeo, velvetSeatMat);
        base.position.set(sx, baseY + 0.16, -0.02);
        const armL = new THREE.Mesh(seatArmGeo, bezelMat);
        armL.position.set(sx - 0.3, baseY + 0.26, 0);
        const armR = new THREE.Mesh(seatArmGeo, bezelMat);
        armR.position.set(sx + 0.3, baseY + 0.26, 0);
        row.add(back, base, armL, armR);
      });
      scene.add(row);
    });

    // Brass stanchions & draped crimson velvet ropes (matching MEOWHUB_STANCHION_COORDS)
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.78, 12));
    const baseDiscGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 16));
    const finialGeo = trackGeo(new THREE.SphereGeometry(0.065, 12, 10));
    MEOWHUB_STANCHION_COORDS.forEach((st) => {
      const post = new THREE.Group();
      post.position.set(st.x, 0, st.z);
      const disc = new THREE.Mesh(baseDiscGeo, brassMat);
      disc.position.y = 0.025;
      const rod = new THREE.Mesh(postGeo, brassMat);
      rod.position.y = 0.42;
      rod.castShadow = !isSoftwareGl;
      const top = new THREE.Mesh(finialGeo, brassMat);
      top.position.y = 0.84;
      post.add(disc, rod, top);
      scene.add(post);
    });

    // Rope curves between front & back stanchions on each side
    [-1.55, 1.55].forEach((rx) => {
      const ropeCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(rx, 0.72, 0.55),
        new THREE.Vector3(rx, 0.5, 1.35),
        new THREE.Vector3(rx, 0.72, 2.15)
      );
      const ropeMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(ropeCurve, 16, 0.03, 8, false)),
        curtainMat
      );
      scene.add(ropeMesh);
    });

    // ------------------------------------------------------------------
    // Three Theatrical Arched Screening Portals
    // ------------------------------------------------------------------
    interface PortalEntry {
      spec: MeowhubCinemaPortalSpec;
      hitGroup: THREE.Group;
      ringMat: THREE.MeshBasicMaterial;
      thresholdRing: THREE.Mesh;
      marqueeMat: THREE.MeshBasicMaterial;
    }
    const portalEntries: PortalEntry[] = [];

    portals.forEach((portal) => {
      const group = new THREE.Group();
      group.position.set(portal.archX, 0, portal.archZ);
      group.rotation.y = portal.yaw;

      const frameW = portal.screenWidth + 0.34;
      const frameH = portal.screenHeight + 0.36;
      const screenY = portal.isGrandCenter ? 1.85 : 1.62;

      // Dark metallic bezel & brass marquee header bar
      const bezel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(frameW, frameH, 0.22)),
        bezelMat
      );
      bezel.position.y = screenY;
      group.add(bezel);

      // Pillars anchoring the screen firmly to the stage floor
      const pillarH = screenY - frameH / 2 + 0.08;
      const pillarGeo = trackGeo(new THREE.BoxGeometry(0.18, Math.max(0.2, pillarH), 0.24));
      const pL = new THREE.Mesh(pillarGeo, bezelMat);
      pL.position.set(-frameW / 2 + 0.14, pillarH / 2, 0);
      const pR = new THREE.Mesh(pillarGeo, bezelMat);
      pR.position.set(frameW / 2 - 0.14, pillarH / 2, 0);
      group.add(pL, pR);

      // Screening poster canvas texture
      const posterTex = trackTex(createCinemaPosterTex(portal, maxAniso));
      const posterMat = trackMat(
        new THREE.MeshBasicMaterial({ map: posterTex })
      );
      const screenMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(portal.screenWidth, portal.screenHeight)),
        posterMat
      );
      screenMesh.position.set(0, screenY, 0.12);
      group.add(screenMesh);

      // Glowing marquee light bar above the screen
      const marqueeMat = trackMat(
        new THREE.MeshBasicMaterial({ color: portal.glowColorHex, transparent: true, opacity: 0.72 })
      );
      const marqueeBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(frameW * 0.88, 0.08, 0.14)),
        marqueeMat
      );
      marqueeBar.position.set(0, screenY + frameH / 2 + 0.08, 0.08);
      group.add(marqueeBar);

      // Glowing threshold ring right on the floor in front of the screening portal
      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: portal.glowColorHex,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const thresholdRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.62, 0.8, 36)),
        ringMat
      );
      thresholdRing.rotation.x = -Math.PI / 2;
      thresholdRing.position.set(0, 0.032, 0.92);
      group.add(thresholdRing);

      scene.add(group);
      portalEntries.push({
        spec: portal,
        hitGroup: group,
        ringMat,
        thresholdRing,
        marqueeMat,
      });
    });

    const walkRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#818CF8',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const walkRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.22, 0.31, 28)), walkRingMat);
    walkRing.rotation.x = -Math.PI / 2;
    walkRing.position.y = 0.036;
    walkRing.visible = false;
    scene.add(walkRing);

    // Player sculpted cat rig
    const playerCat = buildCatRig(catMats, 'primary');
    playerCat.applyAppearance({
      persona: catPersona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    playerCat.root.position.set(MEOWHUB_CINEMA_SPAWN.x, 0, MEOWHUB_CINEMA_SPAWN.z);
    playerCat.root.rotation.y = MEOWHUB_CINEMA_SPAWN.yaw;
    scene.add(playerCat.root);

    const layout = getMeowhubCinemaPhysicsLayout();
    const body: CatPhysicsBody = createCatPhysicsBody({
      x: MEOWHUB_CINEMA_SPAWN.x,
      y: 0,
      z: MEOWHUB_CINEMA_SPAWN.z,
    });
    let catYaw: number = MEOWHUB_CINEMA_SPAWN.yaw;
    let nearbyPortalId: MeowhubPortalId | null = null;
    let walkPhase = 0;
    let clickTarget: { x: number; z: number } | null = null;

    const keys = new Set<string>();
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      _rayNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (shouldPreventHubKeyDefault(e.key, target?.tagName ?? 'BODY', Boolean(target?.isContentEditable))) {
        e.preventDefault();
      } else {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'e' || k === 'enter' || k === ' ') {
        if (nearbyPortalId) {
          const hit = propsRef.current.portals.find((p) => p.id === nearbyPortalId);
          hit?.onEnter();
        }
        return;
      }
      keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };
    const onBlur = () => keys.clear();

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayNdc, camera);
      const hoveringPortal = portalEntries.some(
        (pe) => raycaster.intersectObject(pe.hitGroup, true).length > 0
      );
      renderer.domElement.style.cursor = hoveringPortal ? 'pointer' : 'default';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 10) return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(_rayNdc, camera);

      for (const entry of portalEntries) {
        if (raycaster.intersectObject(entry.hitGroup, true).length > 0) {
          const live = propsRef.current.portals.find((p) => p.id === entry.spec.id);
          live?.onEnter();
          return;
        }
      }

      if (raycaster.intersectObject(playerCat.root, true).length > 0) {
        propsRef.current.onCatTap?.();
        return;
      }

      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        clickTarget = {
          x: Math.max(MEOWHUB_CINEMA_BOUNDS.minX + 0.45, Math.min(MEOWHUB_CINEMA_BOUNDS.maxX - 0.45, _hitPoint.x)),
          z: Math.max(MEOWHUB_CINEMA_BOUNDS.minZ + 0.55, Math.min(MEOWHUB_CINEMA_BOUNDS.maxZ - 0.45, _hitPoint.z)),
        };
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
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
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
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

      let mx = p.touchVectorRef?.current.x ?? 0;
      let mz = p.touchVectorRef?.current.z ?? 0;
      if (keys.has('w') || keys.has('arrowup')) mz -= 1;
      if (keys.has('s') || keys.has('arrowdown')) mz += 1;
      if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
      if (keys.has('d') || keys.has('arrowright')) mx += 1;

      let moving = false;
      if (Math.hypot(mx, mz) > 0.06) {
        clickTarget = null;
        const len = Math.hypot(mx, mz) || 1;
        _moveVec.x = mx / len;
        _moveVec.z = mz / len;
        stepCatPhysics(body, layout, {
          rawDt,
          moveDir: _moveVec,
          moveSpeed: 4.35,
          reducedMotion: calm,
        });
        const yaw = Math.atan2(_moveVec.x, _moveVec.z);
        catYaw += shortestAngleDiff(catYaw, yaw) * Math.min(1, 10 * rawDt);
        moving = true;
      } else if (clickTarget) {
        const dx = clickTarget.x - body.pos.x;
        const dz = clickTarget.z - body.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.22) {
          clickTarget = null;
        } else {
          _moveVec.x = dx / dist;
          _moveVec.z = dz / dist;
          stepCatPhysics(body, layout, {
            rawDt,
            moveDir: _moveVec,
            moveSpeed: 4.45,
            reducedMotion: calm,
          });
          const yaw = Math.atan2(_moveVec.x, _moveVec.z);
          catYaw += shortestAngleDiff(catYaw, yaw) * Math.min(1, 10 * rawDt);
          moving = true;
        }
      }

      playerCat.root.position.set(body.pos.x, body.pos.y, body.pos.z);
      playerCat.root.rotation.y = catYaw;

      if (moving && !calm) {
        walkPhase += rawDt * 11;
        playerCat.bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.06;
        playerCat.tailPivot.rotation.y = Math.sin(walkPhase * 0.8) * 0.32;
      } else if (!calm) {
        playerCat.bodyPivot.position.y = THREE.MathUtils.damp(
          playerCat.bodyPivot.position.y,
          Math.sin(elapsed * 2.1) * 0.014,
          10,
          rawDt
        );
        playerCat.tailPivot.rotation.y = Math.sin(elapsed * 1.9) * 0.16;
      } else {
        playerCat.bodyPivot.position.y = 0;
        playerCat.tailPivot.rotation.y = 0;
      }

      walkRing.visible = Boolean(clickTarget);
      if (clickTarget) {
        walkRing.position.set(clickTarget.x, 0.036, clickTarget.z);
      }

      // Check portal proximity & update subtle glow
      const hit = resolveNearestCinemaPortal(body.pos.x, body.pos.z, MEOWHUB_CINEMA_PORTALS);
      const nextId = hit ? hit.portal.id : null;
      if (nextId !== nearbyPortalId) {
        nearbyPortalId = nextId;
        p.onNearbyPortalChange?.(nextId);
      }

      for (const entry of portalEntries) {
        const active = entry.spec.id === nearbyPortalId;
        const pulse = calm ? 1 : 1 + Math.sin(elapsed * 3.8) * 0.08;
        entry.thresholdRing.scale.set(active ? 1.15 * pulse : 0.96, active ? 1.15 * pulse : 0.96, 1);
        entry.ringMat.opacity = active ? 0.9 : 0.34;
        entry.marqueeMat.opacity = active ? 1 : 0.62;
      }

      const camPose = evaluateCinemaHubCameraPose(body.pos.x, body.pos.z);
      _camGoal.set(camPose.posX, camPose.posY, camPose.posZ);
      _lookGoal.set(camPose.targetX, camPose.targetY, camPose.targetZ);
      if (calm) {
        camera.position.copy(_camGoal);
        _currentLook.copy(_lookGoal);
      } else {
        const alpha = Math.min(1, rawDt * 4.5);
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
      window.removeEventListener('blur', onBlur);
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
      catMats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [catPersona, outfitsKey, professorAccessories, portalsKey]);

  return (
    <div
      ref={mountRef}
      data-testid="meowhub-cinema-hub-stage"
      className={`w-full h-full touch-none select-none overflow-hidden ${className}`}
    />
  );
};
