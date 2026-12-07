import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Cat,
  Crosshair,
  RotateCcw,
} from 'lucide-react';
import {
  CatActorCollider,
  CatPhysicsBody,
  CatPhysicsEvents,
  createCatPhysicsBody,
  resolveCatWorldCollisions,
  resolveSupportSurface,
  stepCatPhysics,
} from '../engine/catPhysicsEngine';
import { ParsedCatTownCommand } from '../engine/catTownParser';
import {
  advanceVoicePlanPhysics,
  createVoiceExecutionState,
  VoiceActionStep,
  VoiceCommandPlan,
  VoiceExecutionVerification,
  VoiceStepRuntimeState,
} from '../engine/voiceCommandParser';
import {
  clampToLocationBounds,
  findNearestLocationHotspot,
  getLocationPhysicsLayout,
  getLocationSpec,
  TOWN_PROPS,
  TownHotspot,
  TownLocationId,
  TownTargetId,
  Vec3Town,
} from '../engine/catTownWorld';
import { SlowMoPlaybackRate } from '../engine/slowMoPhysicsEngine';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig } from './catModel';
import { buildCatTownEnvironment } from './catTownProps';

export interface CatTownStageSample {
  pos: Vec3Town;
  yaw: number;
  locationId: TownLocationId;
  nearbyHotspotId: string | null;
  physics: CatPhysicsEvents;
  companionPositions?: Vec3Town[];
}

interface CatTownStageProps {
  locationId: TownLocationId;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  playbackRate?: SlowMoPlaybackRate;
  activeHotspotId: string | null;
  commandRequest: { command: ParsedCatTownCommand; nonce: number } | null;
  voiceCommandRequest?: { plan: VoiceCommandPlan; nonce: number } | null;
  curiousTiltNonce?: number;
  jumpNonce?: number;
  resetNonce?: number;
  touchVectorRef?: React.MutableRefObject<{ x: number; z: number }>;
  isFullscreen?: boolean;
  onSelectHotspot: (hotspot: TownHotspot) => void;
  onPropClick?: (targetId: TownTargetId) => void;
  onSampleState?: (sample: CatTownStageSample) => void;
  onPhysicsEvent?: (events: CatPhysicsEvents) => void;
  onCommandComplete?: (command: ParsedCatTownCommand) => void;
  onVoiceStepProgress?: (stepIndex: number, step: VoiceActionStep) => void;
  onVoicePlanComplete?: (
    plan: VoiceCommandPlan,
    verification: VoiceExecutionVerification
  ) => void;
  onCatTap?: () => void;
  onNpcInteract?: (hotspot: TownHotspot) => void;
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
  playbackRate = 1,
  activeHotspotId,
  commandRequest,
  voiceCommandRequest = null,
  curiousTiltNonce = 0,
  jumpNonce = 0,
  resetNonce = 0,
  touchVectorRef,
  isFullscreen = false,
  onSelectHotspot,
  onPropClick,
  onSampleState,
  onPhysicsEvent,
  onCommandComplete,
  onVoiceStepProgress,
  onVoicePlanComplete,
  onCatTap,
  onNpcInteract,
  className = '',
}) => {
  const locSpec = getLocationSpec(locationId);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [hudCoords, setHudCoords] = useState<Vec3Town>(locSpec.spawn.position);
  const [hudNearHotspot, setHudNearHotspot] = useState<string | null>(null);
  const [hudPhysics, setHudPhysics] = useState<{
    grounded: boolean;
    surfaceId: string | null;
    surfaceLabel: string | null;
    portalId: string | null;
  }>({
    grounded: true,
    surfaceId: null,
    surfaceLabel: null,
    portalId: null,
  });

  const stateRef = useRef({
    locationId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    playbackRate,
    activeHotspotId,
    physicsBody: createCatPhysicsBody(locSpec.spawn.position) as CatPhysicsBody,
    catPos: { ...locSpec.spawn.position } as Vec3Town,
    catYaw: locSpec.spawn.yaw,
    jumpQueued: false,
    walkCycle: 0,
    keys: new Set<string>(),
    clickTarget: null as Vec3Town | null,
    scriptedCommand: null as ParsedCatTownCommand | null,
    scriptedTimer: 0,
    scriptedCompleted: false,
    voicePlan: null as VoiceCommandPlan | null,
    voiceRuntime: null as VoiceStepRuntimeState | null,
    voiceVerification: null as {
      passedPortalIds: Set<string>;
      landedSurfaceIds: Set<string>;
      lastStepIndex: number;
    } | null,
    curiousTiltUntil: 0,
    ballInBox: false,
    cameraResetRequested: false,
    cameraFocusTarget: null as Vec3Town | null,
    lastCommandNonce: 0,
    lastVoiceNonce: 0,
    lastCuriousTiltNonce: 0,
    lastJumpNonce: 0,
    lastResetNonce: 0,
    lastSampleMs: 0,
    lastSampleHotspot: null as string | null,
    lastPassedPortalId: null as string | null,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onPhysicsEvent,
    onCommandComplete,
    onVoiceStepProgress,
    onVoicePlanComplete,
    onCatTap,
    onNpcInteract,
    syncAppearanceNow: null as (() => void) | null,
  });

  useEffect(() => {
    const s = stateRef.current;
    s.locationId = locationId;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.professorAccessories = professorAccessories;
    s.reducedMotion = reducedMotion;
    s.playbackRate = playbackRate;
    s.activeHotspotId = activeHotspotId;
    s.touchVectorRef = touchVectorRef;
    s.onSelectHotspot = onSelectHotspot;
    s.onPropClick = onPropClick;
    s.onSampleState = onSampleState;
    s.onPhysicsEvent = onPhysicsEvent;
    s.onCommandComplete = onCommandComplete;
    s.onVoiceStepProgress = onVoiceStepProgress;
    s.onVoicePlanComplete = onVoicePlanComplete;
    s.onCatTap = onCatTap;
    s.onNpcInteract = onNpcInteract;

    if (commandRequest && commandRequest.nonce !== s.lastCommandNonce) {
      s.lastCommandNonce = commandRequest.nonce;
      s.clickTarget = null;
      s.jumpQueued = false;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.scriptedCommand = commandRequest.command;
      s.scriptedTimer = reducedMotion ? commandRequest.command.durationSec : 0;
      s.scriptedCompleted = false;
      if (commandRequest.command.motionKind === 'pickAndPlaceBall') {
        s.ballInBox = false;
      }
      s.cameraFocusTarget = null;
    }

    if (voiceCommandRequest && voiceCommandRequest.nonce !== s.lastVoiceNonce) {
      s.lastVoiceNonce = voiceCommandRequest.nonce;
      s.clickTarget = null;
      s.scriptedCommand = null;
      s.jumpQueued = false;
      const plan = voiceCommandRequest.plan;
      if (plan.isStopCommand || !plan.recognized || plan.steps.length === 0) {
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        if (plan.isStopCommand) {
          onVoicePlanComplete?.(plan, {
            completed: true,
            stepsCompleted: 1,
            passedPortalIds: [],
            landedSurfaceIds: s.physicsBody.standingOnSurfaceId
              ? [s.physicsBody.standingOnSurfaceId]
              : [],
            finalPos: { ...s.catPos },
            grounded: s.physicsBody.grounded,
          });
        }
      } else {
        s.voicePlan = plan;
        s.voiceRuntime = createVoiceExecutionState();
        s.voiceVerification = {
          passedPortalIds: new Set<string>(),
          landedSurfaceIds: new Set<string>(),
          lastStepIndex: 0,
        };
        if (plan.steps[0]) {
          onVoiceStepProgress?.(0, plan.steps[0]);
        }
      }
      s.cameraFocusTarget = null;
    }

    if (curiousTiltNonce !== s.lastCuriousTiltNonce) {
      s.lastCuriousTiltNonce = curiousTiltNonce;
      s.curiousTiltUntil = performance.now() + 1450;
    }

    if (jumpNonce !== s.lastJumpNonce) {
      s.lastJumpNonce = jumpNonce;
      if (!reducedMotion) {
        s.scriptedCommand = null;
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        s.jumpQueued = true;
      }
    }

    if (resetNonce !== s.lastResetNonce) {
      s.lastResetNonce = resetNonce;
      const spec = getLocationSpec(locationId);
      s.scriptedCommand = null;
      s.voicePlan = null;
      s.voiceRuntime = null;
      s.voiceVerification = null;
      s.clickTarget = null;
      s.jumpQueued = false;
      s.physicsBody = createCatPhysicsBody(spec.spawn.position);
      s.catPos = { ...spec.spawn.position };
      s.catYaw = spec.spawn.yaw;
      s.ballInBox = false;
      s.lastPassedPortalId = null;
      s.cameraFocusTarget = { ...spec.spawn.position };
    }

    s.syncAppearanceNow?.();
  }, [
    locationId,
    catPersona,
    equippedOutfits,
    professorAccessories,
    reducedMotion,
    playbackRate,
    activeHotspotId,
    commandRequest,
    voiceCommandRequest,
    curiousTiltNonce,
    jumpNonce,
    resetNonce,
    touchVectorRef,
    onSelectHotspot,
    onPropClick,
    onSampleState,
    onPhysicsEvent,
    onCommandComplete,
    onVoiceStepProgress,
    onVoicePlanComplete,
    onCatTap,
    onNpcInteract,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const spec = getLocationSpec(locationId);
    const physicsLayout = getLocationPhysicsLayout(locationId);
    stateRef.current.physicsBody = createCatPhysicsBody(spec.spawn.position);
    stateRef.current.catPos = { ...spec.spawn.position };
    stateRef.current.catYaw = spec.spawn.yaw;
    stateRef.current.jumpQueued = false;
    stateRef.current.scriptedCommand = null;
    stateRef.current.voicePlan = null;
    stateRef.current.voiceRuntime = null;
    stateRef.current.voiceVerification = null;
    stateRef.current.clickTarget = null;
    stateRef.current.ballInBox = false;
    stateRef.current.lastPassedPortalId = null;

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
    controls.maxDistance = locationId === 'grand-world' ? 28 : 18;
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
      const shadowSpan = locationId === 'grand-world' ? 19 : 12;
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1.5;
      sunLight.shadow.camera.far = locationId === 'grand-world' ? 50 : 36;
      sunLight.shadow.camera.left = -shadowSpan;
      sunLight.shadow.camera.right = shadowSpan;
      sunLight.shadow.camera.top = shadowSpan;
      sunLight.shadow.camera.bottom = -shadowSpan;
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

    // Companion NPC cats: up to 6 in Grand Open World, 2 in standalone locations
    const npcLimit = locationId === 'grand-world' ? 6 : 2;
    const npcSlots = spec.hotspots.slice(0, npcLimit).map((hs, idx) => {
      const rig = buildCatRig(mats, hs.npcVariant);
      rig.root.scale.setScalar(hs.npcVariant === 'companionA' ? 0.84 : 0.82);
      rig.applyAppearance({
        persona: 'classic',
        equippedOutfits: hs.npcOutfits ?? [],
      });
      rig.root.position.set(hs.npcPos.x, hs.npcPos.y, hs.npcPos.z);
      rig.root.rotation.y = hs.npcYaw;
      threeScene.add(rig.root);
      return {
        rig,
        hs,
        phaseOffset: idx * 1.35,
        greetCooldownUntil: 0,
        waveUntil: 0,
      };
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

    // Pre-allocated pool for companion NPC capsule colliders (zero per-frame allocations)
    const npcColliderPool: CatActorCollider[] = npcSlots.map((slot, idx) => ({
      id: `npc-${slot.hs.id}-${idx}`,
      label: slot.hs.npcVariant === 'companionA' ? 'Ginger Companion Cat' : 'Companion Kitten',
      x: slot.hs.npcPos.x,
      y: slot.hs.npcPos.y,
      z: slot.hs.npcPos.z,
      radius: 0.38,
      height: 1.4,
    }));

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
          if (!st.reducedMotion) {
            st.scriptedCommand = null;
            st.voicePlan = null;
            st.voiceRuntime = null;
            st.voiceVerification = null;
            st.jumpQueued = true;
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
        if (st.physicsBody.grounded && !st.reducedMotion) {
          st.physicsBody.velY = 4.9;
          st.physicsBody.grounded = false;
        }
        st.onCatTap?.();
        return;
      }

      for (const slot of npcSlots) {
        const npcHits = raycaster.intersectObject(slot.rig.root, true);
        if (npcHits.length > 0) {
          const nowMs = performance.now();
          slot.waveUntil = nowMs + 1800;
          slot.greetCooldownUntil = nowMs + 6000;
          stateRef.current.onSelectHotspot(slot.hs);
          stateRef.current.onNpcInteract?.(slot.hs);
          return;
        }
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
        const resolved = resolveCatWorldCollisions(clamped, physicsLayout, {
          otherCats: npcColliderPool,
        });
        const safe = { x: resolved.x, y: resolved.y, z: resolved.z };
        stateRef.current.scriptedCommand = null;
        stateRef.current.voicePlan = null;
        stateRef.current.voiceRuntime = null;
        stateRef.current.voiceVerification = null;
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
      if (
        cmd.motionKind === 'pickAndPlaceBall' &&
        (locationId === 'park' || locationId === 'grand-world')
      ) {
        const ballCenter = spec.props.find((p) => p.id === 'ball')?.center ?? TOWN_PROPS.ball.center;
        const boxCenter = spec.props.find((p) => p.id === 'box')?.center ?? TOWN_PROPS.box.center;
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

    const npcProbePos = { x: 0, y: 0, z: 0 };

    function animateNpcSlot(
      slot: (typeof npcSlots)[number],
      t: number,
      nowMs: number,
      reduced: boolean
    ) {
      const { rig, hs, phaseOffset, waveUntil } = slot;
      rig.root.visible = true;
      const p = reduced ? 0.5 : (t * 0.42 + phaseOffset * 0.1) % 1;
      const isWaving = nowMs < waveUntil && !reduced;

      if (hs.patrolWaypoints && hs.patrolWaypoints.length >= 2) {
        const pts = hs.patrolWaypoints;
        const count = pts.length;
        const progress = reduced ? 0 : ((t * 0.22 + phaseOffset * 0.17) % count + count) % count;
        const segIdx = Math.floor(progress);
        const segT = progress - segIdx;
        const a = pts[segIdx];
        const b = pts[(segIdx + 1) % count];
        const rawX = THREE.MathUtils.lerp(a.x, b.x, segT);
        const rawZ = THREE.MathUtils.lerp(a.z, b.z, segT);
        npcProbePos.x = rawX;
        npcProbePos.y = 0;
        npcProbePos.z = rawZ;
        const safe = resolveCatWorldCollisions(npcProbePos, physicsLayout, { catRadius: 0.38 });
        rig.root.position.set(safe.x, safe.y, safe.z);
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        if (Math.hypot(dx, dz) > 0.04) {
          rig.root.rotation.y = Math.atan2(dx, dz);
        }
        const stride = reduced ? 0 : t * 7.2 + phaseOffset;
        rig.leftArm.rotation.x = Math.sin(stride) * 0.36;
        rig.rightArm.rotation.x = isWaving ? -0.45 : -Math.sin(stride) * 0.36;
        rig.rightArm.rotation.z = isWaving ? 0.95 + Math.sin(t * 7) * 0.2 : 0;
        rig.bodyPivot.position.y = reduced ? 0 : Math.abs(Math.sin(stride)) * 0.045;
        rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
        return;
      }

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
      rig.rightArm.rotation.z = isWaving ? 1.0 + Math.sin(t * 7) * 0.22 : 0;
      rig.rightArm.rotation.x = isWaving ? -0.45 : 0;
      rig.tailPivot.rotation.y = reduced ? 0.1 : Math.sin(t * 3.1 + phaseOffset) * 0.26;
      rig.bodyPivot.position.y = reduced ? 0 : Math.sin(t * 2.5 + phaseOffset) * 0.015;
    }

    const moveVec = { x: 0, z: 0 };

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const s = stateRef.current;
      const rawDt = Math.min(isSoftwareGl ? 0.1 : 0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const dt = rawDt * (s.reducedMotion ? 1 : s.playbackRate);
      elapsed += dt;

      const prevCatX = s.catPos.x;
      const prevCatZ = s.catPos.z;
      let isMoving = false;

      // Update NPC rigs first so player collision sees exact live companion positions
      npcSlots.forEach((slot, idx) => {
        animateNpcSlot(slot, elapsed, now, s.reducedMotion);
        npcColliderPool[idx].x = slot.rig.root.position.x;
        npcColliderPool[idx].y = slot.rig.root.position.y;
        npcColliderPool[idx].z = slot.rig.root.position.z;
      });

      // Gather manual WASD / Arrow / Touch input
      let moveX = s.touchVectorRef?.current.x ?? 0;
      let moveZ = s.touchVectorRef?.current.z ?? 0;
      if (s.keys.has('w') || s.keys.has('arrowup')) moveZ -= 1;
      if (s.keys.has('s') || s.keys.has('arrowdown')) moveZ += 1;
      if (s.keys.has('a') || s.keys.has('arrowleft')) moveX -= 1;
      if (s.keys.has('d') || s.keys.has('arrowright')) moveX += 1;

      const hasManualInput = Math.hypot(moveX, moveZ) > 0.05;
      let latestPhysics: CatPhysicsEvents = {
        grounded: s.physicsBody.grounded,
        airborne: !s.physicsBody.grounded,
        standingOnSurfaceId: s.physicsBody.standingOnSurfaceId,
        standingOnLabel: s.physicsBody.standingOnLabel,
        justLanded: false,
        passedThroughPortalId: null,
        passedThroughPortalLabel: null,
        blockedByColliderId: null,
        blockedByLabel: null,
        blockedByCatId: null,
        hitBounds: false,
      };

      if (hasManualInput) {
        s.scriptedCommand = null;
        s.voicePlan = null;
        s.voiceRuntime = null;
        s.voiceVerification = null;
        s.clickTarget = null;
        townEnv.setTrajectoryPath([], null);
        moveVec.x = moveX;
        moveVec.z = moveZ;
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        latestPhysics = stepCatPhysics(s.physicsBody, physicsLayout, {
          rawDt,
          playbackRate: s.playbackRate,
          moveDir: moveVec,
          moveSpeed: 4.6,
          jumpRequested: jumpReq,
          otherCats: npcColliderPool,
          reducedMotion: s.reducedMotion,
        });

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;

        const desiredYaw = Math.atan2(moveX, moveZ);
        s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * dt);
        isMoving = true;
      } else if (s.voicePlan && s.voiceRuntime) {
        // Real Fixed-Step Physics Voice Command Controller (slides around colliders, climbs plinths, crosses portals)
        const activePlan = s.voicePlan;
        const runtime = s.voiceRuntime;
        const verif = s.voiceVerification ?? {
          passedPortalIds: new Set<string>(),
          landedSurfaceIds: new Set<string>(),
          lastStepIndex: 0,
        };
        s.voiceVerification = verif;
        s.jumpQueued = false;

        const pts: Vec3Town[] = [{ ...s.catPos }];
        activePlan.steps.forEach((st) => {
          if (st.approachPoint) pts.push(st.approachPoint);
          if (st.orbitWaypoints && st.orbitWaypoints.length > 0) {
            pts.push(...st.orbitWaypoints);
          } else if (st.exitPoint) {
            pts.push(st.waypoint, st.exitPoint);
          } else {
            pts.push(st.waypoint);
          }
        });
        townEnv.setTrajectoryPath(pts, pts[pts.length - 1] ?? null);

        let stepRes = advanceVoicePlanPhysics(s.physicsBody, activePlan, runtime, physicsLayout, {
          rawDt: s.reducedMotion ? 1 / 60 : rawDt,
          playbackRate: s.reducedMotion ? 1 : s.playbackRate,
          otherCats: npcColliderPool,
          reducedMotion: false,
        });

        if (s.reducedMotion) {
          // Step cleanly through deterministic physics so reducedMotion respects all solid walls & portals
          let safety = 0;
          while (!stepRes.completed && safety < 420) {
            if (stepRes.events.passedThroughPortalId) {
              verif.passedPortalIds.add(stepRes.events.passedThroughPortalId);
            }
            if (stepRes.events.grounded && stepRes.events.standingOnSurfaceId) {
              verif.landedSurfaceIds.add(stepRes.events.standingOnSurfaceId);
            }
            stepRes = advanceVoicePlanPhysics(s.physicsBody, activePlan, runtime, physicsLayout, {
              rawDt: 1 / 60,
              playbackRate: 1,
              otherCats: npcColliderPool,
              reducedMotion: false,
            });
            safety += 1;
          }
        }

        latestPhysics = stepRes.events;
        if (latestPhysics.passedThroughPortalId) {
          verif.passedPortalIds.add(latestPhysics.passedThroughPortalId);
        }
        if (latestPhysics.grounded && latestPhysics.standingOnSurfaceId) {
          verif.landedSurfaceIds.add(latestPhysics.standingOnSurfaceId);
        }

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;

        if (stepRes.desiredYaw !== null) {
          if (s.reducedMotion) {
            s.catYaw = stepRes.desiredYaw;
          } else {
            s.catYaw += shortestAngleDiff(s.catYaw, stepRes.desiredYaw) * Math.min(1, 13 * dt);
          }
        }
        isMoving = stepRes.isMoving && !s.reducedMotion;

        if (runtime.stepIndex !== verif.lastStepIndex && activePlan.steps[runtime.stepIndex]) {
          verif.lastStepIndex = runtime.stepIndex;
          s.onVoiceStepProgress?.(runtime.stepIndex, activePlan.steps[runtime.stepIndex]);
        }

        if (stepRes.completed) {
          s.voicePlan = null;
          s.voiceRuntime = null;
          s.voiceVerification = null;
          townEnv.setTrajectoryPath([], null);
          s.onVoicePlanComplete?.(activePlan, {
            completed: true,
            stepsCompleted: activePlan.steps.length,
            passedPortalIds: Array.from(verif.passedPortalIds),
            landedSurfaceIds: Array.from(verif.landedSurfaceIds),
            finalPos: { ...s.catPos },
            grounded: s.physicsBody.grounded,
          });
        }
      } else if (s.scriptedCommand) {
        // Scripted Natural-Language Command Trajectory Playback (scaled by playbackRate)
        const cmd = s.scriptedCommand;
        s.jumpQueued = false;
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
        s.physicsBody.pos.x = pose.pos.x;
        s.physicsBody.pos.y = pose.pos.y;
        s.physicsBody.pos.z = pose.pos.z;
        s.physicsBody.velY = 0;
        const sup = resolveSupportSurface(s.physicsBody.pos, physicsLayout);
        const groundedScripted = pose.pos.y <= sup.y + 0.05;
        s.physicsBody.grounded = groundedScripted;
        s.physicsBody.standingOnSurfaceId = groundedScripted ? sup.surfaceId : null;
        s.physicsBody.standingOnLabel = groundedScripted ? sup.surfaceLabel : null;
        latestPhysics.grounded = groundedScripted;
        latestPhysics.airborne = !groundedScripted;
        latestPhysics.standingOnSurfaceId = s.physicsBody.standingOnSurfaceId;
        latestPhysics.standingOnLabel = s.physicsBody.standingOnLabel;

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
        // Click-to-move resolved cleanly through fixed-step obstacle sliding
        const dx = s.clickTarget.x - s.catPos.x;
        const dz = s.clickTarget.z - s.catPos.z;
        const dist = Math.hypot(dx, dz);
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        if (dist < 0.16) {
          s.clickTarget = null;
          townEnv.setTrajectoryPath([], null);
          moveVec.x = 0;
          moveVec.z = 0;
          latestPhysics = stepCatPhysics(s.physicsBody, physicsLayout, {
            rawDt,
            playbackRate: s.playbackRate,
            moveDir: moveVec,
            jumpRequested: jumpReq,
            otherCats: npcColliderPool,
            reducedMotion: s.reducedMotion,
          });
        } else if (s.reducedMotion) {
          const snapped = resolveCatWorldCollisions(s.clickTarget, physicsLayout, {
            otherCats: npcColliderPool,
          });
          s.physicsBody.pos.x = snapped.x;
          s.physicsBody.pos.z = snapped.z;
          s.clickTarget = null;
          townEnv.setTrajectoryPath([], null);
        } else {
          moveVec.x = dx / dist;
          moveVec.z = dz / dist;
          latestPhysics = stepCatPhysics(s.physicsBody, physicsLayout, {
            rawDt,
            playbackRate: s.playbackRate,
            moveDir: moveVec,
            moveSpeed: 4.4,
            jumpRequested: jumpReq,
            otherCats: npcColliderPool,
            reducedMotion: s.reducedMotion,
          });
          const desiredYaw = Math.atan2(dx, dz);
          s.catYaw += shortestAngleDiff(s.catYaw, desiredYaw) * Math.min(1, 12 * dt);
          isMoving = true;

          // Clear target if blocked against an obstacle close to target
          if (
            (latestPhysics.blockedByColliderId || latestPhysics.blockedByCatId) &&
            Math.hypot(s.physicsBody.pos.x - prevCatX, s.physicsBody.pos.z - prevCatZ) < 0.004
          ) {
            s.clickTarget = null;
            townEnv.setTrajectoryPath([], null);
          }
        }

        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;
      } else {
        // Stationary physics tick (handles gravity, jump arcs, landing, and NPC push-out)
        moveVec.x = 0;
        moveVec.z = 0;
        const jumpReq = s.jumpQueued;
        s.jumpQueued = false;

        latestPhysics = stepCatPhysics(s.physicsBody, physicsLayout, {
          rawDt,
          playbackRate: s.playbackRate,
          moveDir: moveVec,
          jumpRequested: jumpReq,
          otherCats: npcColliderPool,
          reducedMotion: s.reducedMotion,
        });
        s.catPos.x = s.physicsBody.pos.x;
        s.catPos.y = s.physicsBody.pos.y;
        s.catPos.z = s.physicsBody.pos.z;
      }

      // Emit discrete physics events immediately (landing, portal traversal, NPC collision)
      if (latestPhysics.passedThroughPortalId) {
        s.lastPassedPortalId = latestPhysics.passedThroughPortalId;
      }
      if (
        latestPhysics.justLanded ||
        latestPhysics.passedThroughPortalId ||
        latestPhysics.blockedByCatId
      ) {
        s.onPhysicsEvent?.(latestPhysics);
      }

      // Park Coral Ball resting position when not mid-command
      if (
        (locationId === 'park' || locationId === 'grand-world') &&
        (!s.scriptedCommand || s.scriptedCommand.motionKind !== 'pickAndPlaceBall')
      ) {
        const localBox = spec.props.find((p) => p.id === 'box') ?? TOWN_PROPS.box;
        const localBall = spec.props.find((p) => p.id === 'ball') ?? TOWN_PROPS.ball;
        if (s.ballInBox) {
          townEnv.setBallPosition({
            x: localBox.center.x,
            y: 0.08,
            z: localBox.center.z,
          });
        } else {
          townEnv.setBallPosition({ ...localBall.center, y: 0 });
        }
      }

      // Apply Player Cat transform + lively gait/idle kinematics + contact shadow
      playerCat.root.position.set(s.catPos.x, s.catPos.y, s.catPos.z);
      playerCat.root.rotation.y = s.catYaw;
      const floorSupportY = resolveSupportSurface(s.catPos, physicsLayout).y;
      contactShadow.position.set(s.catPos.x, Math.max(0.018, floorSupportY + 0.018), s.catPos.z);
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
          const isCuriousTilt = now < s.curiousTiltUntil && !s.reducedMotion;
          playerCat.bodyPivot.position.y = s.reducedMotion ? 0 : Math.sin(elapsed * 2.2) * 0.015;
          playerCat.headGroup.rotation.x = THREE.MathUtils.damp(
            playerCat.headGroup.rotation.x,
            isCuriousTilt ? -0.09 : 0,
            10,
            dt
          );
          const idleHeadRoll = isCuriousTilt
            ? 0.32
            : isPinkTeacher && !s.reducedMotion
              ? Math.sin(elapsed * 1.9) * 0.035
              : 0;
          playerCat.headGroup.rotation.z = THREE.MathUtils.damp(
            playerCat.headGroup.rotation.z,
            idleHeadRoll,
            10,
            dt
          );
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
        const flapFreq = isMoving || !latestPhysics.grounded ? 10.5 : 3.2;
        const flapAmp = isMoving || !latestPhysics.grounded ? 0.14 : 0.04;
        playerCat.wingsGroup.children.forEach((wing, idx) => {
          const sign = idx === 0 ? -1 : 1;
          wing.rotation.y =
            (sign === 1 ? -0.48 : Math.PI + 0.48) + sign * Math.sin(elapsed * flapFreq) * flapAmp;
        });
      }
      if (playerCat.capeGroup.visible && !s.reducedMotion) {
        playerCat.capeGroup.rotation.x =
          isMoving || !latestPhysics.grounded
            ? 0.16 + Math.sin(elapsed * 9.0) * 0.09
            : Math.sin(elapsed * 2.2) * 0.03;
      }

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
          controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTargetX, 7, rawDt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTargetY, 7, rawDt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTargetZ, 7, rawDt);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 7, rawDt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 7, rawDt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 7, rawDt);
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

      // Throttled HUD + callback telemetry (<= 8Hz) & proximity NPC greeting
      if (now - s.lastSampleMs >= 130) {
        s.lastSampleMs = now;
        for (const slot of npcSlots) {
          const dNpc = Math.hypot(
            s.catPos.x - slot.rig.root.position.x,
            s.catPos.z - slot.rig.root.position.z
          );
          if (dNpc < 1.68 && now >= slot.greetCooldownUntil) {
            slot.greetCooldownUntil = now + 7500;
            slot.waveUntil = now + 1800;
            s.onNpcInteract?.(slot.hs);
            break;
          }
        }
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
        setHudPhysics({
          grounded: latestPhysics.grounded,
          surfaceId: latestPhysics.standingOnSurfaceId,
          surfaceLabel: latestPhysics.standingOnLabel,
          portalId: s.lastPassedPortalId,
        });
        s.onSampleState?.({
          pos: { ...s.catPos },
          yaw: s.catYaw,
          locationId,
          nearbyHotspotId: nearHs,
          physics: latestPhysics,
          companionPositions: npcColliderPool.map((npc) => ({
            x: npc.x,
            y: npc.y,
            z: npc.z,
          })),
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
      data-grounded={hudPhysics.grounded ? 'true' : 'false'}
      data-surface={hudPhysics.surfaceId ?? 'ground'}
      data-portal-passed={hudPhysics.portalId ?? 'none'}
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

      {/* Compact Top-Left Location & Physics Readout (non-fullscreen; fullscreen renders its own unified HUD) */}
      {!isFullscreen && (
        <div className="pointer-events-none absolute top-3 left-3 z-10 max-w-[calc(100%-116px)] rounded-xl border border-slate-200 bg-white/95 px-2.5 sm:px-3 py-1.5 shadow-xs flex items-center gap-2 text-xs">
          <span className="font-bold text-slate-900 truncate">{locSpec.shortName}</span>
          <span className="text-slate-300 hidden lg:inline" aria-hidden="true">·</span>
          <span className="hidden lg:inline font-mono text-[11px] text-slate-600 tabular-nums">
            ({hudCoords.x.toFixed(1)}, {hudCoords.y.toFixed(1)}, {hudCoords.z.toFixed(1)})
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-[11px] font-semibold text-emerald-700 truncate">
            {!hudPhysics.grounded
              ? 'Airborne'
              : hudPhysics.surfaceLabel
                ? `On ${hudPhysics.surfaceLabel}`
                : 'Grounded'}
          </span>
        </div>
      )}

      {/* Compact Top-Right Camera Controls */}
      <div className={`absolute right-3 z-10 flex items-center gap-1.5 ${isFullscreen ? 'top-14 sm:top-16' : 'top-3'}`}>
        <button
          type="button"
          data-testid="town-recenter-cat"
          onClick={() => {
            stateRef.current.cameraResetRequested = true;
          }}
          title="Center camera on cat"
          aria-label="Center camera on cat"
          className="min-w-[40px] min-h-[40px] lg:min-w-[34px] lg:min-h-[34px] px-2.5 rounded-xl lg:rounded-lg bg-white/95 border border-slate-200 hover:bg-white text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1 shadow-xs whitespace-nowrap"
        >
          <Crosshair className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-emerald-700" />
          <span className="hidden sm:inline">Center Cat</span>
        </button>
        <button
          type="button"
          data-testid="town-reset-spawn"
          onClick={() => {
            stateRef.current.scriptedCommand = null;
            stateRef.current.voicePlan = null;
            stateRef.current.voiceRuntime = null;
            stateRef.current.voiceVerification = null;
            stateRef.current.clickTarget = null;
            stateRef.current.jumpQueued = false;
            stateRef.current.physicsBody = createCatPhysicsBody(locSpec.spawn.position);
            stateRef.current.catPos = { ...locSpec.spawn.position };
            stateRef.current.catYaw = locSpec.spawn.yaw;
            stateRef.current.ballInBox = false;
            stateRef.current.lastPassedPortalId = null;
            stateRef.current.cameraFocusTarget = { ...locSpec.spawn.position };
          }}
          title="Reset cat to entrance"
          aria-label="Reset cat to entrance"
          className="min-w-[40px] min-h-[40px] lg:min-w-[34px] lg:min-h-[34px] rounded-xl lg:rounded-lg bg-white/95 border border-slate-200 hover:bg-white text-slate-700 flex items-center justify-center shadow-xs"
        >
          <RotateCcw className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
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
