import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Cat,
  Crosshair,
  RotateCcw,
} from 'lucide-react';
import { ParsedCatTownCommand } from '../engine/catTownParser';
import {
  clampToLocationBounds,
  findNearestLocationHotspot,
  getLocationSpec,
  getLocationSurfaceHeight,
  resolveLocationObstaclePush,
  TOWN_PROPS,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig } from './catModel';
import { buildCatTownEnvironment } from './catTownProps';

export interface CatTownStageSample {
  pos: Vec3Town;
  yaw: number;
  locationId: TownLocationId;
  nearbyHotspotId: string | null;
}

interface CatTownStageProps {
  locationId: TownLocationId;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  activeHotspotId: string | null;
  commandRequest: { command: ParsedCatTownCommand; nonce: number } | null;
  jumpNonce?: number;
  resetNonce?: number;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  isFullscreen?: boolean;
  onSelectHotspot: (hotspot: TownHotspot) => void;
  onPropClick?: (targetId: TownTargetId) => void;
  onSampleState?: (sample: CatTownStageSample) => void;
  onCommandComplete?: (command: ParsedCatTownCommand) => void;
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

const _rayNdc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

function shortestAngleDiff(current: number, target: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export const CatTownStage: React.FC<CatTownStageProps> = ({
  locationId,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  activeHotspotId,
  commandRequest,
  jumpNonce = 0,
  resetNonce = 0,
  touchVectorRef,
  isFullscreen = false,
  onSelectHotspot,
  onPropClick,
  onSampleState,
  onCommandComplete,
  onCatTap,
  className = '',
}) => {
  const locSpec = getLocationSpec(locationId);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [hudCoords, setHudCoords] = useState<Vec3Town>(locSpec.spawn.position);
  const [hudNearHotspot, setHudNearHotspot] = useState<string | null>(null);

  const stateRef = useRef({
    locationId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    activeHotspotId,
    catPos: { ...locSpec.spawn.position } as Vec3Town,
    catYaw: locSpec.spawn.yaw,
    velY: 0,
    grounded: true,
    walkCycle: 0,
    keys: new Set<string>(),
    clickTarget: null as Vec3Town | null,
    scriptedCommand: null as ParsedCatTownCommand | null,
    scriptedTimer: 0,
    scriptedCompleted: false,
    ballInBox: false,
    cameraResetRequested: false,
    cameraFocusTarget: null as Vec3Town | null,
    lastCommandNonce: 0,
    lastJumpNonce: 0,
    lastResetNonce: 0,
    lastSampleMs: 0,
    lastSampleHotspot: null as string | null,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onCommandComplete,
    onCatTap,
    syncAppearanceNow: null as (() => void) | null,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.locationId = locationId;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.professorAccessories = professorAccessories;
    s.reducedMotion = reducedMotion;
    s.activeHotspotId = activeHotspotId;
    s.touchVectorRef = touchVectorRef;
    s.onSelectHotspot = onSelectHotspot;
    s.onPropClick = onPropClick;
    s.onSampleState = onSampleState;
    s.onCommandComplete = onCommandComplete;
    s.onCatTap = onCatTap;

    if (commandRequest && commandRequest.nonce !== s.lastCommandNonce) {
      s.lastCommandNonce = commandRequest.nonce;
      s.clickTarget = null;
      s.scriptedCommand = commandRequest.command;
      s.scriptedTimer = reducedMotion ? commandRequest.command.durationSec : 0;
      s.scriptedCompleted = false;
      if (commandRequest.command.motionKind === 'pickAndPlaceBall') {
        s.ballInBox = false;
      }
      s.cameraFocusTarget = null;
    }

    if (jumpNonce !== s.lastJumpNonce) {
      s.lastJumpNonce = jumpNonce;
      if (s.grounded && !reducedMotion) {
        s.scriptedCommand = null;
        s.velY = 6.9;
        s.grounded = false;
      }
    }

    if (resetNonce !== s.lastResetNonce) {
      s.lastResetNonce = resetNonce;
      const spec = getLocationSpec(locationId);
      s.scriptedCommand = null;
      s.clickTarget = null;
      s.velY = 0;
      s.grounded = true;
      s.catPos = { ...spec.spawn.position };
      s.catYaw = spec.spawn.yaw;
      s.ballInBox = false;
      s.cameraFocusTarget = { ...spec.spawn.position };
    }

    s.syncAppearanceNow?.();
  }, [
    locationId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    activeHotspotId,
    commandRequest,
    jumpNonce,
    resetNonce,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onCommandComplete,
    onCatTap,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const spec = getLocationSpec(locationId);
    stateRef.current.catPos = { ...spec.spawn.position };
    stateRef.current.catYaw = spec.spawn.yaw;
    stateRef.current.velY = 0;
    stateRef.current.grounded = true;
    stateRef.current.scriptedCommand = null;
    stateRef.current.clickTarget = null;
    stateRef.current.ballInBox = false;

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
    const mats = createCatMaterialLibrary(maxAniso);
    const townEnv = buildCatTownEnvironment(mats, locationId);
    const { mood } = townEnv;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = mood.exposure;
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
    threeScene.background = new THREE.Color(mood.skyHex);
    threeScene.fog = new THREE.Fog(mood.fogHex, mood.fogNear, mood.fogFar);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    threeScene.environment = envTex;
    threeScene.environmentIntensity = mood.envIntensity;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 75);
    camera.position.set(
      spec.spawn.position.x + spec.cameraOffset.x,
      spec.cameraOffset.y,
      spec.spawn.position.z + spec.cameraOffset.z
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 18;
    controls.minPolarAngle = Math.PI * 0.14;
    controls.maxPolarAngle = Math.PI * 0.45;
    controls.target.set(
      spec.spawn.position.x + spec.cameraTargetOffset.x,
      spec.cameraTargetOffset.y,
      spec.spawn.position.z + spec.cameraTargetOffset.z
    );
    controls.update();

    const hemiLight = new THREE.HemisphereLight(
      mood.hemiSkyHex,
      mood.hemiGroundHex,
      mood.hemiIntensity
    );
    threeScene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(mood.sunHex, mood.sunIntensity);
    sunLight.position.set(...mood.sunPosition);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1.5;
      sunLight.shadow.camera.far = 36;
      sunLight.shadow.camera.left = -12;
      sunLight.shadow.camera.right = 12;
      sunLight.shadow.camera.top = 12;
      sunLight.shadow.camera.bottom = -12;
      sunLight.shadow.bias = -0.0005;
    }
    threeScene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(
      locationId === 'observatory' ? 0x818cf8 : 0xa7f3d0,
      0.38
    );
    rimLight.position.set(-9, 6, -9);
    threeScene.add(rimLight);

    // Night / twilight local warm glow lights (max 2 unshadowed PointLights)
    if (locationId === 'bus-stop') {
      const lampLight1 = new THREE.PointLight(0xfde68a, 3.2, 11, 1.6);
      lampLight1.position.set(-2.7, 2.75, -1.4);
      const lampLight2 = new THREE.PointLight(0xfde68a, 2.4, 10, 1.6);
      lampLight2.position.set(0, 1.95, -2.0);
      threeScene.add(lampLight1, lampLight2);
    } else if (locationId === 'observatory') {
      const lanternLight = new THREE.PointLight(0xfbbf24, 3.0, 10, 1.5);
      lanternLight.position.set(-2.9, 1.25, 1.6);
      threeScene.add(lanternLight);
    }

    threeScene.add(townEnv.root);

    // Player Cat Rig + soft contact shadow disc
    const playerCat = buildCatRig(mats, 'primary');
    playerCat.root.position.set(
      spec.spawn.position.x,
      spec.spawn.position.y,
      spec.spawn.position.z
    );
    playerCat.root.rotation.y = spec.spawn.yaw;

    const contactShadowGeo = new THREE.CircleGeometry(0.46, 20);
    const contactShadow = new THREE.Mesh(contactShadowGeo, mats.contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(spec.spawn.position.x, 0.018, spec.spawn.position.z);

    // Up to 2 companion NPC cats scoped specifically to this standalone location's hotspots
    const npcSlots = spec.hotspots.slice(0, 2).map((hs) => {
      const rig = buildCatRig(mats, hs.npcVariant);
      rig.root.scale.setScalar(hs.npcVariant === 'companionA' ? 0.84 : 0.82);
      rig.applyAppearance({
        persona: 'classic',
        equippedOutfits: hs.npcOutfits ?? [],
      });
      rig.root.position.set(hs.npcPos.x, hs.npcPos.y, hs.npcPos.z);
      rig.root.rotation.y = hs.npcYaw;
      threeScene.add(rig.root);
      return { rig, hs };
    });

    threeScene.add(playerCat.root, contactShadow);

    const applyPlayerAppearance = () => {
      const s = stateRef.current;
      playerCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        sceneProfessorMode: s.professorAccessories,
      });
      townEnv.setActiveHotspot(s.activeHotspotId);
    };
    stateRef.current.syncAppearanceNow = applyPlayerAppearance;
    applyPlayerAppearance();

    // Keyboard Controls (WASD / Arrow keys / Spacebar jump; release on window blur)
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)
      ) {
        if (key === ' ') {
          e.preventDefault();
          const st = stateRef.current;
          if (st.grounded && !st.reducedMotion) {
            st.scriptedCommand = null;
            st.velY = 6.9;
            st.grounded = false;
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

    // Pointer Interaction: Click Cat, Click Hotspot, Click Prop, or Click Ground to Walk
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _rayNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayNdc, camera);

      const catHits = raycaster.intersectObject(playerCat.root, true);
      if (catHits.length > 0) {
        const st = stateRef.current;
        if (st.grounded && !st.reducedMotion) {
          st.velY = 4.9;
          st.grounded = false;
        }
        st.onCatTap?.();
        return;
      }

      const hsHits = raycaster.intersectObjects(townEnv.hotspotHitMeshes, false);
      if (hsHits.length > 0) {
        const hsId = hsHits[0].object.userData.hotspotId as string | undefined;
        const found = spec.hotspots.find((h) => h.id === hsId);
        if (found) {
          stateRef.current.onSelectHotspot(found);
          return;
        }
      }

      const propHits = raycaster.intersectObjects(townEnv.clickablePropMeshes, false);
      if (propHits.length > 0) {
        const targetId = propHits[0].object.userData.townTargetId as TownTargetId | undefined;
        if (targetId) {
          stateRef.current.onPropClick?.(targetId);
          return;
        }
      }

      if (raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
        const clamped = clampToLocationBounds(
          { x: _hitPoint.x, y: 0, z: _hitPoint.z },
          locationId
        );
        const safe = resolveLocationObstaclePush(clamped, locationId);
        stateRef.current.scriptedCommand = null;
        stateRef.current.clickTarget = safe;
        townEnv.setTrajectoryPath([{ ...stateRef.current.catPos }, safe], safe);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    const onContextRestored = () => {
      setWebglFallback(false);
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
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function evaluateScriptedCommandPose(
      cmd: ParsedCatTownCommand,
      tNorm: number
    ): { pos: Vec3Town; yaw: number; ballPos: Vec3Town | null } {
      const pts = cmd.waypoints;
      if (pts.length === 0) {
        return { pos: { ...spec.spawn.position }, yaw: spec.spawn.yaw, ballPos: null };
      }
      if (pts.length === 1) {
        return { pos: { ...pts[0] }, yaw: cmd.endYaw, ballPos: null };
      }

      const segCount = pts.length - 1;
      const scaled = Math.min(segCount - 0.0001, Math.max(0, tNorm * segCount));
      const segIdx = Math.floor(scaled);
      const segT = scaled - segIdx;
      const a = pts[segIdx];
      const b = pts[segIdx + 1];

      const x = THREE.MathUtils.lerp(a.x, b.x, segT);
      const z = THREE.MathUtils.lerp(a.z, b.z, segT);
      let y = THREE.MathUtils.lerp(a.y, b.y, segT);

      if (cmd.motionKind === 'jumpArc' && segIdx === segCount - 1) {
        y += Math.sin(segT * Math.PI) * cmd.arcHeight;
      } else if (cmd.motionKind === 'jumpOnto' && segIdx === segCount - 1) {
        y += Math.sin(segT * Math.PI) * 0.62;
      }

      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const yaw =
        tNorm >= 0.98
          ? cmd.endYaw
          : Math.hypot(dx, dz) > 0.05
            ? Math.atan2(dx, dz)
            : cmd.endYaw;

      let ballPos: Vec3Town | null = null;
      if (cmd.motionKind === 'pickAndPlaceBall' && locationId === 'park') {
        const ballCenter = TOWN_PROPS.ball.center;
        const boxCenter = TOWN_PROPS.box.center;
        if (segIdx === 0) {
          ballPos = { ...ballCenter, y: 0 };
        } else if (segIdx === 1 || (segIdx === 2 && segT < 0.7)) {
          ballPos = {
            x: x + Math.sin(yaw) * 0.45,
            y: y + 0.16,
            z: z + Math.cos(yaw) * 0.45,
          };
        } else {
          const dropT = segIdx === 2 ? (segT - 0.7) / 0.3 : 1;
          ballPos = {
            x: THREE.MathUtils.lerp(x + Math.sin(yaw) * 0.45, boxCenter.x, dropT),
            y: Math.sin(dropT * Math.PI) * 0.55 + THREE.MathUtils.lerp(0.25, 0.08, dropT),
            z: THREE.MathUtils.lerp(z + Math.cos(yaw) * 0.45, boxCenter.z, dropT),
          };
        }
      }

      return { pos: { x, y, z }, yaw, ballPos };
    }

    function animateNpcRig(rig: CatRig, hs: TownHotspot, t: number, reduced: boolean) {
      rig.root.visible = true;
      const p = reduced ? 0.5 : (t * 0.42) % 1;
      if (hs.npcAction === 'jumpOver') {
        const z = THREE.MathUtils.lerp(hs.npcPos.z + 1.15, hs.npcPos.z - 1.15, p);
        const y = Math.sin(p * Math.PI) * 1.15;
        rig.root.position.set(hs.npcPos.x, y, z);
        rig.root.rotation.y = Math.PI;
      } else if (hs.npcAction === 'moveThrough') {
        const pingPong = reduced ? 0.5 : Math.sin(t * 1.2) * 0.5 + 0.5;
        const x = THREE.MathUtils.lerp(hs.npcPos.x - 1.65, hs.npcPos.x + 1.65, pingPong);
        rig.root.position.set(x, 0, hs.npcPos.z);
        rig.root.rotation.y = Math.cos(t * 1.2) >= 0 ? Math.PI / 2 : -Math.PI / 2;
      } else if (hs.npcAction === 'slideDown') {
        const x = THREE.MathUtils.lerp(hs.npcPos.x - 1.15, hs.npcPos.x + 1.35, p);
        const y = THREE.MathUtils.lerp(0.92, 0, p);
        rig.root.position.set(x, y, hs.npcPos.z);
        rig.root.rotation.y = Math.PI / 2;
      } else if (hs.npcAction === 'sitBehind') {
        const peekX = reduced ? 0 : Math.sin(t * 1.9) * 0.25;
        rig.root.position.set(hs.npcPos.x + peekX, 0, hs.npcPos.z);
        rig.root.rotation.y = hs.npcYaw;
      } else {
        rig.root.position.set(hs.npcPos.x, hs.npcPos.y, hs.npcPos.z);
        rig.root.rotation.y = hs.npcYaw;
      }
      rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1) * 0.26;
      rig.bodyPivot.position.y = reduced ? 0 : Math.sin(t * 2.5) * 0.015;
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(isSoftwareGl ? 0.25 : 0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;
      const prevCatX = s.catPos.x;
      const prevCatZ = s.catPos.z;
      let isMoving = false;

      // 1. Manual WASD / Arrow Keys / Touch D-pad override
      let moveX = s.touchVectorRef?.current.x ?? 0;
      let moveZ = s.touchVectorRef?.current.z ?? 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) moveZ -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) moveZ += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) moveX -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) moveX += 1;

      if (Math.hypot(moveX, moveZ) > 0.05) {
        s.scriptedCommand = null;
        s.clickTarget = null;
        townEnv.setTrajectoryPath([], null);
        const len = Math.hypot(moveX, moveZ);
        const speed = 4.6;
        const stepPos = {
          x: s.catPos.x + (moveX / len) * speed * dt,
          y: s.catPos.y,
          z: s.catPos.z + (moveZ / len) * speed * dt,
        };
        const resolved = resolveLocationObstaclePush(stepPos, locationId);
        s.catPos.x = resolved.x;
        s.catPos.z = resolved.z;
        const desiredYaw = Math.atan2(moveX, moveZ);
        s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * dt);
        isMoving = true;
      } else if (s.scriptedCommand) {
        // 2. Scripted Natural-Language Command Trajectory Playback
        const cmd = s.scriptedCommand;
        if (s.reducedMotion) {
          s.scriptedTimer = cmd.durationSec;
        } else {
          s.scriptedTimer = Math.min(cmd.durationSec, s.scriptedTimer + dt);
        }
        const tNorm = cmd.durationSec > 0 ? Math.min(1, s.scriptedTimer / cmd.durationSec) : 1;
        const pose = evaluateScriptedCommandPose(cmd, tNorm);
        s.catPos.x = pose.pos.x;
        s.catPos.y = pose.pos.y;
        s.catPos.z = pose.pos.z;
        s.catYaw += shortestAngleDiff(s.catYaw, pose.yaw) * Math.min(1, 14 * dt);
        isMoving = tNorm < 0.99;

        townEnv.setTrajectoryPath(
          cmd.waypoints,
          cmd.waypoints[cmd.waypoints.length - 1]
        );

        if (pose.ballPos) {
          townEnv.setBallPosition(pose.ballPos);
          if (tNorm >= 0.99) {
            s.ballInBox = true;
          }
        }

        if (tNorm >= 1 && !s.scriptedCompleted) {
          s.scriptedCompleted = true;
          s.onCommandComplete?.(cmd);
        }
      } else if (s.clickTarget) {
        // 3. Click-to-move on ground
        const dx = s.clickTarget.x - s.catPos.x;
        const dz = s.clickTarget.z - s.catPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.14 || s.reducedMotion) {
          s.catPos.x = s.clickTarget.x;
          s.catPos.z = s.clickTarget.z;
          s.clickTarget = null;
          townEnv.setTrajectoryPath([], null);
        } else {
          const step = Math.min(dist, 4.4 * dt);
          const candidate = {
            x: s.catPos.x + (dx / dist) * step,
            y: s.catPos.y,
            z: s.catPos.z + (dz / dist) * step,
          };
          const resolved = resolveLocationObstaclePush(candidate, locationId);
          s.catPos.x = resolved.x;
          s.catPos.z = resolved.z;
          const desiredYaw = Math.atan2(dx, dz);
          s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * dt);
          isMoving = true;
        }
      }

      // Surface height / ramp / plinth / table support & vertical jump gravity
      if (!s.scriptedCommand) {
        const floorY = getLocationSurfaceHeight(s.catPos, locationId);
        if (!s.grounded || s.catPos.y > floorY + 0.02) {
          s.velY -= 18 * dt;
          s.catPos.y += s.velY * dt;
          if (s.catPos.y <= floorY) {
            s.catPos.y = floorY;
            s.velY = 0;
            s.grounded = true;
          }
        } else {
          s.catPos.y = floorY;
          s.grounded = true;
        }
      }

      // Park Coral Ball resting position when not mid-command
      if (
        locationId === 'park' &&
        (!s.scriptedCommand || s.scriptedCommand.motionKind !== 'pickAndPlaceBall')
      ) {
        if (s.ballInBox) {
          townEnv.setBallPosition({
            x: TOWN_PROPS.box.center.x,
            y: 0.08,
            z: TOWN_PROPS.box.center.z,
          });
        } else {
          townEnv.setBallPosition({ ...TOWN_PROPS.ball.center, y: 0 });
        }
      }

      // Apply Player Cat transform + lively gait/idle kinematics + contact shadow
      playerCat.root.position.set(s.catPos.x, s.catPos.y, s.catPos.z);
      playerCat.root.rotation.y = s.catYaw;
      contactShadow.position.set(s.catPos.x, Math.max(0.018, getLocationSurfaceHeight(s.catPos, locationId) + 0.018), s.catPos.z);
      const heightAboveFloor = Math.max(0, s.catPos.y - contactShadow.position.y);
      contactShadow.scale.setScalar(Math.max(0.5, 1 - heightAboveFloor * 0.25));

      const isPinkTeacher = s.catPersona === 'pink-teacher';
      if (isMoving && !s.reducedMotion) {
        s.walkCycle += dt * (s.scriptedCommand?.verb === 'run' ? 13 : isPinkTeacher ? 10.4 : 9.5);
        playerCat.bodyPivot.position.y =
          Math.abs(Math.sin(s.walkCycle)) * (isPinkTeacher ? 0.08 : 0.065);
        playerCat.leftArm.rotation.x = Math.sin(s.walkCycle) * (isPinkTeacher ? 0.54 : 0.45);
        playerCat.rightArm.rotation.x = -Math.sin(s.walkCycle) * (isPinkTeacher ? 0.54 : 0.45);
        playerCat.tailPivot.rotation.y = Math.sin(s.walkCycle * 0.8) * 0.34;
        playerCat.headGroup.rotation.z = isPinkTeacher ? Math.sin(s.walkCycle * 0.5) * 0.055 : 0;
      } else {
        const isNap = s.scriptedCommand?.motionKind === 'sleepNap' && s.scriptedCompleted;
        const isWave = s.scriptedCommand?.motionKind === 'waveMeow' && s.scriptedCompleted;
        playerCat.lowBatteryGroup.visible = isNap;
        if (isNap) {
          const hasVeryTallHeadgear =
            playerCat.wizardHatGroup.visible || playerCat.bunnyEarsGroup.visible;
          const hasTallHeadgear =
            playerCat.hatGroup.visible ||
            playerCat.headphonesGroup.visible ||
            playerCat.starCrownGroup.visible ||
            playerCat.astroHelmetGroup.visible;
          playerCat.lowBatteryGroup.position.set(
            0,
            hasVeryTallHeadgear ? 2.34 : hasTallHeadgear ? 2.14 : 1.98,
            0
          );
          playerCat.lowBatteryGroup.lookAt(camera.position);
          playerCat.bodyPivot.position.y = -0.09;
          playerCat.headGroup.rotation.x = 0.28;
          playerCat.headGroup.rotation.z = 0;
          playerCat.leftEye.scale.y = 0.25;
          playerCat.rightEye.scale.y = 0.25;
        } else {
          playerCat.bodyPivot.position.y = s.reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.015;
          playerCat.headGroup.rotation.x = 0;
          playerCat.headGroup.rotation.z =
            isPinkTeacher && !s.reducedMotion ? Math.sin(elapsed * 1.9) * 0.035 : 0;
          playerCat.leftEye.scale.y = !s.reducedMotion && elapsed % 4.3 > 4.14 ? 0.15 : 1;
          playerCat.rightEye.scale.y = playerCat.leftEye.scale.y;
        }

        if (isWave && !s.reducedMotion) {
          playerCat.rightArm.rotation.z = 1.05 + Math.sin(elapsed * 6.5) * 0.24;
          playerCat.rightArm.rotation.x = -0.5;
          playerCat.leftArm.rotation.z = isPinkTeacher ? -0.68 : 0;
        } else {
          playerCat.rightArm.rotation.z = THREE.MathUtils.damp(playerCat.rightArm.rotation.z, 0, 10, dt);
          playerCat.rightArm.rotation.x = THREE.MathUtils.damp(playerCat.rightArm.rotation.x, 0, 10, dt);
          playerCat.leftArm.rotation.z = THREE.MathUtils.damp(playerCat.leftArm.rotation.z, 0, 10, dt);
        }
        playerCat.leftArm.rotation.x = THREE.MathUtils.damp(playerCat.leftArm.rotation.x, 0, 10, dt);
        playerCat.tailPivot.rotation.y = s.reducedMotion ? 0.1 : Math.sin(elapsed * 2.3) * 0.22;
      }

      if (playerCat.wingsGroup.visible && !s.reducedMotion) {
        const flapFreq = isMoving || !s.grounded ? 10.5 : 3.2;
        const flapAmp = isMoving || !s.grounded ? 0.14 : 0.04;
        playerCat.wingsGroup.children.forEach((wing, idx) => {
          const sign = idx === 0 ? -1 : 1;
          wing.rotation.y =
            (sign === 1 ? -0.48 : Math.PI + 0.48) + sign * Math.sin(elapsed * flapFreq) * flapAmp;
        });
      }
      if (playerCat.capeGroup.visible && !s.reducedMotion) {
        playerCat.capeGroup.rotation.x =
          isMoving || !s.grounded
            ? 0.16 + Math.sin(elapsed * 9.0) * 0.09
            : Math.sin(elapsed * 2.2) * 0.03;
      }

      npcSlots.forEach(({ rig, hs }) => {
        animateNpcRig(rig, hs, elapsed, s.reducedMotion);
      });

      townEnv.updateIdle(elapsed, s.reducedMotion);

      // Smooth Orbit-preserving Camera Follow
      if (s.cameraResetRequested || s.cameraFocusTarget) {
        const focus = s.cameraFocusTarget ?? s.catPos;
        const desiredTargetX = focus.x + spec.cameraTargetOffset.x * 0.3;
        const desiredTargetY = 0.85;
        const desiredTargetZ = focus.z - 0.5;
        const desiredCamX = focus.x + spec.cameraOffset.x;
        const desiredCamY = spec.cameraOffset.y;
        const desiredCamZ = focus.z + spec.cameraOffset.z;

        if (s.reducedMotion) {
          controls.target.set(desiredTargetX, desiredTargetY, desiredTargetZ);
          camera.position.set(desiredCamX, desiredCamY, desiredCamZ);
          s.cameraResetRequested = false;
          s.cameraFocusTarget = null;
        } else {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetX, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetY, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetZ, 7, dt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 7, dt);
          if (Math.hypot(camera.position.x - desiredCamX, camera.position.z - desiredCamZ) < 0.08) {
            s.cameraResetRequested = false;
            s.cameraFocusTarget = null;
          }
        }
      } else {
        const dX = s.catPos.x - prevCatX;
        const dZ = s.catPos.z - prevCatZ;
        if (Math.abs(dX) > 0.0001 || Math.abs(dZ) > 0.0001) {
          controls.target.x += dX;
          controls.target.z += dZ;
          camera.position.x += dX;
          camera.position.z += dZ;
        }
      }

      // Throttled HUD + callback telemetry (<= 8Hz)
      if (now - s.lastSampleMs >= 130) {
        s.lastSampleMs = now;
        const nearHs = findNearestLocationHotspot(s.catPos, locationId, 2.2)?.hotspot.id ?? null;
        if (nearHs !== s.lastSampleHotspot) {
          s.lastSampleHotspot = nearHs;
          setHudNearHotspot(nearHs);
        }
        setHudCoords({
          x: Number(s.catPos.x.toFixed(2)),
          y: Number(s.catPos.y.toFixed(2)),
          z: Number(s.catPos.z.toFixed(2)),
        });
        s.onSampleState?.({
          pos: { ...s.catPos },
          yaw: s.catYaw,
          locationId,
          nearbyHotspotId: nearHs,
        });
      }

      controls.update();
      renderer.render(threeScene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      stateRef.current.syncAppearanceNow = null;
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      resizeObserver.disconnect();
      controls.dispose();
      contactShadowGeo.dispose();
      playerCat.dispose();
      npcSlots.forEach((n) => n.rig.dispose());
      townEnv.dispose();
      mats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [locationId]);

  const isDarkAtmosphere = locSpec.atmosphere !== 'day';

  return (
    <div
      data-testid="cat-town-stage"
      data-location={locationId}
      data-landmark={locationId}
      data-player-coords={`${hudCoords.x.toFixed(2)},${hudCoords.y.toFixed(2)},${hudCoords.z.toFixed(2)}`}
      data-active-hotspot={activeHotspotId ?? hudNearHotspot ?? 'none'}
      data-persona={catPersona}
      className={`relative w-full h-full overflow-hidden ${
        isFullscreen ? 'rounded-none border-0' : 'rounded-2xl border border-slate-200'
      } ${isDarkAtmosphere ? 'bg-slate-950' : 'bg-[#eef5f1]'} ${className}`}
    >
      {!webglFallback ? (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-50">
          <Cat className="w-8 h-8 text-emerald-600 mb-2" />
          <p className="text-sm font-bold text-slate-900">
            {locSpec.title} 3D stage is in fallback view
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Use the hotspots and Action Chat console to practice English commands here.
          </p>
        </div>
      )}

      {/* Compact Top-Left Location Readout (non-fullscreen; fullscreen renders its own unified HUD) */}
      {!isFullscreen && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 shadow-xs flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-900">{locSpec.shortName}</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-slate-600 tabular-nums">
            ({hudCoords.x.toFixed(1)}, {hudCoords.y.toFixed(1)}, {hudCoords.z.toFixed(1)})
          </span>
        </div>
      )}

      {/* Compact Top-Right Camera Controls */}
      <div className={`absolute right-3 z-10 flex items-center gap-1.5 ${isFullscreen ? 'top-24 sm:top-16' : 'top-3'}`}>
        <button
          type="button"
          data-testid="town-recenter-cat"
          onClick={() => {
            stateRef.current.cameraResetRequested = true;
          }}
          title="Center camera on cat"
          aria-label="Center camera on cat"
          className="min-w-[34px] min-h-[34px] px-2.5 rounded-lg bg-white/95 border border-slate-200 hover:bg-white text-slate-700 text-xs font-semibold inline-flex items-center gap-1 shadow-xs whitespace-nowrap"
        >
          <Crosshair className="w-3.5 h-3.5 text-emerald-700" />
          <span className="hidden sm:inline">Center Cat</span>
        </button>
        <button
          type="button"
          data-testid="town-reset-spawn"
          onClick={() => {
            stateRef.current.scriptedCommand = null;
            stateRef.current.clickTarget = null;
            stateRef.current.velY = 0;
            stateRef.current.grounded = true;
            stateRef.current.catPos = { ...locSpec.spawn.position };
            stateRef.current.catYaw = locSpec.spawn.yaw;
            stateRef.current.ballInBox = false;
            stateRef.current.cameraFocusTarget = { ...locSpec.spawn.position };
          }}
          title="Reset cat to entrance"
          aria-label="Reset cat to entrance"
          className="min-w-[34px] min-h-[34px] rounded-lg bg-white/95 border border-slate-200 hover:bg-white text-slate-700 flex items-center justify-center shadow-xs"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom Controls Hint (only when not fullscreen so fullscreen HUD stays clean) */}
      {!isFullscreen && (
        <div className="pointer-events-none hidden sm:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-10 rounded-lg bg-white/95 border border-slate-200 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-xs whitespace-nowrap">
          WASD / Arrow keys to move · Space to jump · Click ground to walk · Tap glowing hotspots
        </div>
      )}
    </div>
  );
};
