import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CatPhysicsBody,
  createCatPhysicsBody,
  resolveCatWorldCollisions,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import {
  computeDoorProgressBulbs,
  DOOR_HUB_PLACEMENTS,
  DOOR_HUB_SPAWN,
  getDoorHubPhysicsLayout,
  resolveNearestDoor,
  shouldPreventHubKeyDefault,
} from '../engine/doorHubEngine';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';

export interface DoorHubStageDoorInput {
  id: string;
  title: string;
  subtitle: string;
  progressBadge: string;
  accentColor: string;
  completedCount?: number;
  totalCount?: number;
  archX?: number;
  archZ?: number;
  onEnter: () => void;
}

export interface DoorHub3DStageProps {
  modeId: string;
  doors: readonly DoorHubStageDoorInput[];
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  onNearbyDoorChange?: (doorIndex: number) => void;
  onCatTap?: () => void;
  onWebglUnavailable?: () => void;
  className?: string;
}

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _moveVec = { x: 0, z: 0 };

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

function createFloorTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E8EFEA';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = ((x + y) / 64) % 2 === 0 ? '#E3ECE6' : '#DCE7E0';
      ctx.fillRect(x + 2, y + 2, 60, 60);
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

function createBrickTex(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E2D8CC';
  ctx.fillRect(0, 0, 512, 512);
  const rows = 10;
  const rowH = 512 / rows;
  const colW = 128;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let col = -1; col < 5; col++) {
      const bx = col * colW + offset;
      const by = r * rowH;
      ctx.fillStyle = (r + col) % 2 === 0 ? '#D7C8B7' : '#CFBFA9';
      ctx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createDoorSignTex(
  title: string,
  subtitle: string,
  progressBadge: string,
  accentColor: string,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 240, 26);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(14, 14, 484, 228, 22);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 74);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 25px system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 128);

  // Badge pill
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(144, 162, 224, 52, 26);
  ctx.fill();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(progressBadge, 256, 189);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

export const DoorHub3DStage: React.FC<DoorHub3DStageProps> = ({
  modeId,
  doors,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  touchVectorRef,
  onNearbyDoorChange,
  onCatTap,
  onWebglUnavailable,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({
    doors,
    reducedMotion,
    touchVectorRef,
    onNearbyDoorChange,
    onCatTap,
    onWebglUnavailable,
  });
  propsRef.current = {
    doors,
    reducedMotion,
    touchVectorRef,
    onNearbyDoorChange,
    onCatTap,
    onWebglUnavailable,
  };

  const outfitsKey = equippedOutfits.join(',');
  const doorsKey = doors
    .map((d) => `${d.id}:${d.title}:${d.progressBadge}:${d.accentColor}`)
    .join('|');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      propsRef.current.onWebglUnavailable?.();
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 16, 30);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    const envTex = envTarget.texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 5.1, 7.8);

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
    controls.target.set(0, 1.05, -1.4);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xf0fdfa, 0xcbd5cf, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.48);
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

    const rimLight = new THREE.DirectionalLight(0x6ed3a7, 0.58);
    rimLight.position.set(-5.2, 4.2, -5.0);
    scene.add(rimLight);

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

    const floorTex = trackTex(createFloorTex(maxAniso));
    const brickTex = trackTex(createBrickTex(maxAniso));

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85, metalness: 0.02 })
    );
    const brickMat = trackMat(
      new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.82, metalness: 0.02 })
    );
    const trimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.62, metalness: 0.06 })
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

    // Flanking anchored stone piers matching physics cylinders
    const hubLayout = getDoorHubPhysicsLayout();
    hubLayout.cylinders.forEach((cyl) => {
      const pierGrp = new THREE.Group();
      pierGrp.position.set(cyl.x, 0, cyl.z);
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.28, 0.9)), trimMat);
      base.position.y = 0.14;
      const shaft = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(cyl.radius * 0.85, cyl.radius, cyl.maxY - 0.5, 14)),
        brickMat
      );
      shaft.position.y = cyl.maxY / 2;
      shaft.castShadow = !isSoftwareGl;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.26, 0.9)), trimMat);
      cap.position.y = cyl.maxY - 0.13;
      pierGrp.add(base, shaft, cap);
      scene.add(pierGrp);
    });

    // Player Cat Rig
    const catMats = createCatMaterialLibrary(maxAniso);
    const playerCat = buildCatRig(catMats, 'primary');
    playerCat.applyAppearance({
      persona: catPersona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    const body: CatPhysicsBody = createCatPhysicsBody({
      x: DOOR_HUB_SPAWN.x,
      y: 0,
      z: DOOR_HUB_SPAWN.z,
    });
    playerCat.root.position.set(DOOR_HUB_SPAWN.x, 0, DOOR_HUB_SPAWN.z);
    playerCat.root.rotation.y = Math.PI;
    scene.add(playerCat.root);

    // Tap-to-walk target floor ring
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

    // Build 3 interactive portal archways
    const doorHitMeshes: THREE.Object3D[] = [];
    interface DoorVisualEntry {
      index: number;
      doorMat: THREE.MeshStandardMaterial;
      thresholdRing: THREE.Mesh;
      ringMat: THREE.MeshBasicMaterial;
    }
    const doorEntries: DoorVisualEntry[] = [];

    doors.forEach((door, idx) => {
      const placement = DOOR_HUB_PLACEMENTS[idx] ?? DOOR_HUB_PLACEMENTS[0];
      const ax = door.archX ?? placement.archX;
      const az = door.archZ ?? placement.archZ;
      const accentNum = new THREE.Color(door.accentColor).getHex();

      const archGrp = new THREE.Group();
      archGrp.position.set(ax, 0, az);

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
          emissiveIntensity: 0.22,
          roughness: 0.42,
        })
      );
      const innerPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.82, 2.55, 0.14)),
        doorMat
      );
      innerPanel.position.set(0, 1.28, -0.05);

      const signTex = trackTex(
        createDoorSignTex(
          door.title,
          door.subtitle,
          door.progressBadge,
          door.accentColor,
          maxAniso
        )
      );
      const signMat = trackMat(new THREE.MeshBasicMaterial({ map: signTex }));
      const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.5, 1.25)), signMat);
      signMesh.position.set(0, 3.55, 0.34);

      const bulbs = computeDoorProgressBulbs(door.completedCount, door.totalCount);
      const spacing = 0.42;
      const startX = -((bulbs.length - 1) * spacing) / 2;
      bulbs.forEach((lit, bIdx) => {
        const bulbMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: lit ? 0xfbbf24 : 0x64748b,
            emissive: lit ? 0xf59e0b : 0x0f172a,
            emissiveIntensity: lit ? 1.05 : 0.05,
            roughness: 0.25,
          })
        );
        const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), bulbMat);
        bulb.position.set(startX + bIdx * spacing, 2.38, 0.34);
        archGrp.add(bulb);
      });

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: accentNum,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        })
      );
      const thresholdRing = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.62, 0.78, 32)),
        ringMat
      );
      thresholdRing.rotation.x = -Math.PI / 2;
      thresholdRing.position.set(0, 0.022, 0.85);
      archGrp.add(thresholdRing);

      const hitMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.6, 3.9, 0.9)),
        hitInvisibleMat
      );
      hitMesh.position.set(0, 1.95, 0.2);
      hitMesh.userData.doorIndex = idx;
      doorHitMeshes.push(hitMesh);

      archGrp.add(pL, pR, lintel, innerPanel, signMesh, hitMesh);
      scene.add(archGrp);
      doorEntries.push({ index: idx, doorMat, thresholdRing, ringMat });
    });

    const raycaster = new THREE.Raycaster();
    let clickTarget: { x: number; z: number } | null = null;
    let catYaw = Math.PI;
    let walkPhase = 0;
    let catHopTimer = 0;
    let nearbyIdx = -1;
    const keys = new Set<string>();
    const pointerDownPos = { x: 0, y: 0 };

    const triggerEnterDoor = (idx: number) => {
      const target = propsRef.current.doors[idx];
      if (!target) return;
      keys.clear();
      clickTarget = null;
      target.onEnter();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (shouldPreventHubKeyDefault(e.key, activeEl?.tagName, activeEl?.isContentEditable)) {
        e.preventDefault();
      } else {
        return;
      }

      const lower = e.key.toLowerCase();
      if ((lower === 'e' || lower === 'enter') && !e.repeat) {
        if (nearbyIdx >= 0) {
          triggerEnterDoor(nearbyIdx);
        }
        return;
      }
      keys.add(lower);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 9) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);

      if (raycaster.intersectObjects([playerCat.root], true).length > 0) {
        catHopTimer = 0.45;
        propsRef.current.onCatTap?.();
        return;
      }

      const doorHits = raycaster.intersectObjects(doorHitMeshes, false);
      const hitIdx = doorHits[0]?.object?.userData?.doorIndex as number | undefined;
      if (typeof hitIdx === 'number') {
        triggerEnterDoor(hitIdx);
        return;
      }

      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const safe = resolveCatWorldCollisions(
          { x: _hitPoint.x, y: 0, z: _hitPoint.z },
          hubLayout,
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

    let frameId = 0;
    let disposed = false;
    let contextLost = false;
    let contextRestoreRetries = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      propsRef.current.onWebglUnavailable?.();
    };
    const onContextRestored = () => {
      if (disposed) return;
      contextLost = false;
      if (contextRestoreRetries < 3) {
        contextRestoreRetries += 1;
        lastTime = performance.now();
        scheduleNextFrame();
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed || document.hidden) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function scheduleNextFrame() {
      if (disposed || contextLost || document.hidden) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    const tick = () => {
      if (disposed || contextLost || document.hidden) return;
      const now = performance.now();
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += rawDt;

      const p = propsRef.current;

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
        stepCatPhysics(body, hubLayout, {
          rawDt,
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
          stepCatPhysics(body, hubLayout, {
            rawDt,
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

      if (catHopTimer > 0) {
        catHopTimer = Math.max(0, catHopTimer - rawDt);
        if (!p.reducedMotion) {
          playerCat.bodyPivot.position.y = Math.sin((catHopTimer / 0.45) * Math.PI) * 0.22;
        }
      } else if (moving && !p.reducedMotion) {
        walkPhase += rawDt * 11;
        playerCat.bodyPivot.position.y = Math.abs(Math.sin(walkPhase)) * 0.06;
        playerCat.tailPivot.rotation.y = Math.sin(walkPhase * 0.8) * 0.35;
      } else if (!p.reducedMotion) {
        playerCat.bodyPivot.position.y = THREE.MathUtils.damp(
          playerCat.bodyPivot.position.y,
          Math.sin(elapsed * 2.2) * 0.015,
          10,
          rawDt
        );
        playerCat.tailPivot.rotation.y = Math.sin(elapsed * 2.1) * 0.18;
      } else {
        playerCat.bodyPivot.position.y = 0;
        playerCat.tailPivot.rotation.y = 0;
      }

      walkRing.visible = Boolean(clickTarget);
      if (clickTarget) {
        walkRing.position.set(clickTarget.x, 0.024, clickTarget.z);
      }

      // Update door proximity & visual glow without rebuilding WebGL
      const match = resolveNearestDoor(body.pos.x, body.pos.z, p.doors);
      const nextNearbyIdx = match ? match.index : -1;
      if (nextNearbyIdx !== nearbyIdx) {
        nearbyIdx = nextNearbyIdx;
        p.onNearbyDoorChange?.(nextNearbyIdx);
      }

      doorEntries.forEach((entry) => {
        const isActive = entry.index === nearbyIdx;
        const targetGlow = isActive
          ? p.reducedMotion
            ? 0.65
            : 0.55 + Math.sin(elapsed * 4.5) * 0.15
          : 0.2;
        entry.doorMat.emissiveIntensity = p.reducedMotion
          ? targetGlow
          : THREE.MathUtils.damp(entry.doorMat.emissiveIntensity, targetGlow, 10, rawDt);

        const targetScale = isActive ? 1.18 : 0.94;
        const s = p.reducedMotion
          ? targetScale
          : THREE.MathUtils.damp(entry.thresholdRing.scale.x, targetScale, 10, rawDt);
        entry.thresholdRing.scale.set(s, s, 1);
        entry.ringMat.opacity = isActive ? 0.92 : 0.36;
      });

      controls.update();
      renderer.render(scene, camera);
      scheduleNextFrame();
    };

    const onVisibilityChange = () => {
      if (disposed) return;
      if (document.hidden) {
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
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
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
  }, [modeId, catPersona, outfitsKey, professorAccessories, doorsKey]);

  return (
    <div
      ref={mountRef}
      data-testid="door-hub-3d-stage"
      className={`w-full h-full touch-none select-none overflow-hidden ${className}`}
    />
  );
};
