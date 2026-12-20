import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, Maximize2, Minimize2 } from 'lucide-react';
import { GambitPhase, GambitScarId } from '../engine/catGambitEngine';
import { CatOutfitId, CatPersonaId, SceneSpec } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { buildDioramaProps } from './dioramaProps';
import { resolveCompanionPoses, resolveStageMotion } from './sceneMotion';
import { StaticSceneFallback } from './StaticSceneFallback';

interface CatGambitStageProps {
  scene: SceneSpec;
  catPersona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  phase: GambitPhase;
  hazardMeter: number;
  multiplier: number;
  combo: number;
  appliedScars: GambitScarId[];
  reactionNonce: number;
  reactionType: 'happy' | 'oops' | 'synergy' | 'scar';
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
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

const _targetPos = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _pointer = new THREE.Vector2();

export const CatGambitStage: React.FC<CatGambitStageProps> = ({
  scene: sceneSpec,
  catPersona,
  equippedOutfits,
  professorAccessories = false,
  phase,
  hazardMeter,
  multiplier,
  combo,
  appliedScars,
  reactionNonce,
  reactionType,
  reducedMotion = false,
  staticSceneMode = false,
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
    sceneSpec,
    catPersona,
    equippedOutfits,
    professorAccessories,
    phase,
    hazardMeter,
    multiplier,
    combo,
    appliedScars,
    reducedMotion,
    onCatTap,
    lastSceneKey: '',
    actionTimer: reducedMotion ? 99 : 0,
    hopTimer: 0,
    oopsTimer: 0,
    pulseTimer: 0,
    lastReactionNonce: reactionNonce,
    reactionType,
    cameraResetRequested: false,
  });

  useEffect(() => {
    const s = stateRef.current;
    const nextSceneKey = JSON.stringify({
      sceneId: sceneSpec.sceneId,
      action: sceneSpec.action,
      mood: sceneSpec.mood,
      propItem: sceneSpec.propItem,
      boxSize: sceneSpec.boxSize,
      characterCount: sceneSpec.characterCount,
    });
    if (s.lastSceneKey !== nextSceneKey) {
      s.lastSceneKey = nextSceneKey;
      s.actionTimer = reducedMotion ? 99 : 0;
    }
    if (reactionNonce !== s.lastReactionNonce) {
      s.lastReactionNonce = reactionNonce;
      s.reactionType = reactionType;
      if (!reducedMotion) {
        if (reactionType === 'oops') {
          s.oopsTimer = 0.65;
        } else {
          s.hopTimer = 0.72;
          s.pulseTimer = reactionType === 'synergy' || reactionType === 'scar' ? 1.0 : 0.45;
        }
      }
    }
    s.sceneSpec = sceneSpec;
    s.catPersona = catPersona;
    s.equippedOutfits = equippedOutfits;
    s.professorAccessories = professorAccessories;
    s.phase = phase;
    s.hazardMeter = hazardMeter;
    s.multiplier = multiplier;
    s.combo = combo;
    s.appliedScars = appliedScars;
    s.reducedMotion = reducedMotion;
    s.onCatTap = onCatTap;
  }, [
    sceneSpec,
    catPersona,
    equippedOutfits,
    professorAccessories,
    phase,
    hazardMeter,
    multiplier,
    combo,
    appliedScars,
    reactionNonce,
    reactionType,
    reducedMotion,
    onCatTap,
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
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const threeScene = new THREE.Scene();
    const bgColor = new THREE.Color(0xf3f7f4);
    threeScene.background = bgColor;
    threeScene.fog = new THREE.Fog(0xf3f7f4, 8.2, 18.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRoom = new RoomEnvironment();
    const envTex = pmrem.fromScene(envRoom, 0.04).texture;
    threeScene.environment = envTex;
    threeScene.environmentIntensity = 0.65;
    envRoom.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.1, 45);
    camera.position.set(2.35, 2.25, 3.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.3;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = Math.PI * 0.16;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(0, 0.85, 0);

    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0xe7e5e4, 0.95);
    threeScene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(3.8, 6.0, 4.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    threeScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 0.72);
    rimLight.position.set(-4.0, 3.6, -3.5);
    threeScene.add(rimLight);

    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf3f7f4,
      roughness: 0.94,
      metalness: 0.0,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    threeScene.add(floor);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const mats = createCatMaterialLibrary(maxAniso);
    const primaryCat = buildCatRig(mats, 'primary');
    const companionA = buildCatRig(mats, 'companionA');
    const companionB = buildCatRig(mats, 'companionB');
    const diorama = buildDioramaProps(mats);

    companionA.root.visible = false;
    companionB.root.visible = false;

    // Gambit Arena Ring: conveys hazard level + synergy shockwave + calm serenity
    const arenaRingGeo = new THREE.RingGeometry(1.48, 1.62, 48);
    const arenaRingMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const arenaRing = new THREE.Mesh(arenaRingGeo, arenaRingMat);
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.y = 0.018;

    const pulseRingGeo = new THREE.RingGeometry(1.42, 1.54, 48);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.022;

    // Floating Streak / Multiplier Tokens orbiting gently behind the cat
    const orbGroup = new THREE.Group();
    const orbGeo = new THREE.OctahedronGeometry(0.11, 0);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.7,
    });
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.visible = false;
      orbGroup.add(orb);
      orbs.push(orb);
    }

    threeScene.add(
      diorama.root,
      arenaRing,
      pulseRing,
      orbGroup,
      primaryCat.root,
      companionA.root,
      companionB.root
    );

    diorama.applySceneSpec(stateRef.current.sceneSpec);
    if (!isSoftwareGl) {
      renderer.compile(threeScene, camera);
    }
    renderer.render(threeScene, camera);

    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObject(primaryCat.root, true);
      if (hits.length > 0) {
        if (!stateRef.current.reducedMotion) {
          stateRef.current.hopTimer = 0.6;
        }
        stateRef.current.onCatTap?.();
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

    const targetBg = new THREE.Color();
    const targetRim = new THREE.Color();
    const targetRingColor = new THREE.Color();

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
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      const isPaused = s.phase === 'paused';
      const hasHyperPounce = s.appliedScars.includes('hyper-pounce');
      const hasBloodMoon = s.appliedScars.includes('blood-moon');
      const hasGlassWhisker = s.appliedScars.includes('glass-whisker');
      const hasSilentScholar = s.appliedScars.includes('silent-scholar');
      const isCalm = s.phase === 'calm-window';

      const tempo = isCalm ? 0.58 : hasHyperPounce ? 1.45 : hasBloodMoon ? 1.18 : 1.0;
      const dt = isPaused ? 0 : rawDt * tempo;
      elapsed += dt;

      // Atmosphere shifts permanently based on active Scars or Calm Window
      if (hasBloodMoon) {
        targetBg.setHex(isCalm ? 0x2c1b28 : 0x23111c);
        targetRim.setHex(0xfb7185);
        hemiLight.intensity = 0.72;
        keyLight.intensity = 1.25;
      } else if (hasSilentScholar) {
        targetBg.setHex(isCalm ? 0x182532 : 0x13192b);
        targetRim.setHex(0x818cf8);
        hemiLight.intensity = 0.78;
        keyLight.intensity = 1.3;
      } else if (isCalm) {
        targetBg.setHex(0xe8f5ee);
        targetRim.setHex(0x34d399);
        hemiLight.intensity = 1.05;
        keyLight.intensity = 1.45;
      } else {
        targetBg.setHex(hasGlassWhisker ? 0xeef3f8 : 0xf3f7f4);
        targetRim.setHex(hasGlassWhisker ? 0x38bdf8 : 0x6ee7b7);
        hemiLight.intensity = 0.95;
        keyLight.intensity = 1.55;
      }

      bgColor.lerp(targetBg, s.reducedMotion ? 1 : Math.min(1, rawDt * 7.5));
      threeScene.background = bgColor;
      if (threeScene.fog instanceof THREE.Fog) {
        threeScene.fog.color.copy(bgColor);
      }
      floorMat.color.copy(bgColor);
      rimLight.color.lerp(targetRim, s.reducedMotion ? 1 : Math.min(1, rawDt * 7.5));

      const spec = s.sceneSpec;
      const motion = resolveStageMotion(spec, undefined, null, [], true);
      if (s.reducedMotion) {
        s.actionTimer = motion.duration;
      } else if (!isPaused) {
        s.actionTimer = Math.min(motion.duration, s.actionTimer + dt);
      }
      const p = motion.duration > 0 ? Math.min(1, s.actionTimer / motion.duration) : 1;

      diorama.applySceneSpec(spec);
      const pose = motion.catAtProgress(p, _targetPos);

      primaryCat.root.position.set(_targetPos.x, _targetPos.y, _targetPos.z);
      primaryCat.root.rotation.y = pose.rotY;
      primaryCat.root.scale.setScalar(pose.scale);

      primaryCat.applyAppearance({
        persona: s.catPersona,
        equippedOutfits: s.equippedOutfits,
        sceneProfessorMode: Boolean(spec.professorMode || s.professorAccessories),
        sceneHat: spec.propItem === 'hat',
        sceneHeadphones: Boolean(spec.showHeadphones),
      });

      const companions = resolveCompanionPoses(spec, null);
      companionA.root.visible = companions.companionA.visible;
      companionB.root.visible = companions.companionB.visible;
      if (companions.companionA.visible) {
        companionA.root.position.set(
          companions.companionA.x,
          companions.companionA.y,
          companions.companionA.z
        );
        companionA.root.rotation.y = companions.companionA.rotY;
        companionA.root.scale.setScalar(companions.companionA.scale);
      }
      if (companions.companionB.visible) {
        companionB.root.position.set(
          companions.companionB.x,
          companions.companionB.y,
          companions.companionB.z
        );
        companionB.root.rotation.y = companions.companionB.rotY;
        companionB.root.scale.setScalar(companions.companionB.scale);
      }

      // Expressive cat body & hop/oops reactions
      if (s.hopTimer > 0 && !s.reducedMotion) {
        s.hopTimer = Math.max(0, s.hopTimer - rawDt);
        const hopPhase = 1 - s.hopTimer / 0.72;
        primaryCat.bodyPivot.position.y = Math.sin(hopPhase * Math.PI) * 0.28;
        primaryCat.leftArm.rotation.set(-0.7, 0, -0.35);
        primaryCat.rightArm.rotation.set(-0.7, 0, 0.35);
      } else if (s.oopsTimer > 0 && !s.reducedMotion) {
        s.oopsTimer = Math.max(0, s.oopsTimer - rawDt);
        const wobble = Math.sin(s.oopsTimer * 28) * 0.14;
        primaryCat.bodyPivot.position.y = 0;
        primaryCat.headGroup.rotation.set(0.18, wobble, wobble * 0.5);
      } else {
        const breath = s.reducedMotion ? 0 : Math.sin(elapsed * 2.5) * 0.018;
        primaryCat.bodyPivot.position.y = 0;
        primaryCat.bodyPivot.scale.set(1 + breath * 0.3, 1 + breath, 1 + breath * 0.3);
        primaryCat.headGroup.rotation.set(isCalm ? 0.06 : -0.02, 0, 0);
        primaryCat.leftArm.rotation.set(-0.14, 0, -0.14);
        primaryCat.rightArm.rotation.set(-0.14, 0, 0.14);
      }
      primaryCat.tailPivot.rotation.y = s.reducedMotion
        ? 0.1
        : Math.sin(elapsed * (isCalm ? 1.4 : 3.4)) * 0.32;

      // Arena Hazard Ring color & pulse
      if (isCalm) {
        targetRingColor.setHex(0x10b981);
      } else if (s.hazardMeter >= 65) {
        targetRingColor.setHex(0xf43f5e);
      } else if (s.hazardMeter >= 35) {
        targetRingColor.setHex(0xf59e0b);
      } else {
        targetRingColor.setHex(0x10b981);
      }
      arenaRingMat.color.lerp(targetRingColor, 0.2);
      const hazardScale =
        !s.reducedMotion && !isCalm && s.hazardMeter >= 55
          ? 1 + Math.sin(elapsed * 6.5) * 0.045
          : 1;
      arenaRing.scale.setScalar(hazardScale);

      // Expanding reaction ring on Synergy / Scar / Cashout
      if (s.pulseTimer > 0 && !s.reducedMotion) {
        s.pulseTimer = Math.max(0, s.pulseTimer - rawDt * 1.4);
        const prog = 1 - s.pulseTimer;
        pulseRing.scale.setScalar(1 + prog * 1.25);
        pulseRingMat.color.setHex(
          s.reactionType === 'scar' ? 0xf43f5e : s.reactionType === 'synergy' ? 0x34d399 : 0xfbbf24
        );
        pulseRingMat.opacity = (1 - prog) * 0.78;
      } else {
        pulseRingMat.opacity = 0;
      }

      // Floating Streak/Multiplier Coins orbiting behind cat
      const activeOrbs = Math.min(orbs.length, Math.max(0, s.combo));
      orbGroup.position.set(_targetPos.x, _targetPos.y + 1.05, _targetPos.z);
      for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];
        orb.visible = i < activeOrbs;
        if (orb.visible) {
          const angle = elapsed * 1.6 + (i / Math.max(1, activeOrbs)) * Math.PI * 2;
          orb.position.set(
            Math.cos(angle) * 0.92,
            Math.sin(elapsed * 2.5 + i) * 0.12 + 0.1,
            Math.sin(angle) * 0.92
          );
          orb.rotation.y = elapsed * 2.4 + i;
        }
      }

      // Smooth camera tracking with Hyper Pounce tight close-up scar
      const camZoomFactor = hasHyperPounce ? 0.8 : isCalm ? 1.08 : 0.96;
      _camOffset.subVectors(motion.camPos, motion.camTarget).multiplyScalar(camZoomFactor);
      _desiredCam.copy(motion.camTarget).add(_camOffset);
      if (s.cameraResetRequested) {
        controls.target.copy(motion.camTarget);
        camera.position.copy(_desiredCam);
        s.cameraResetRequested = false;
      } else {
        controls.target.lerp(motion.camTarget, s.reducedMotion ? 1 : Math.min(1, rawDt * 4.5));
        camera.position.lerp(_desiredCam, s.reducedMotion ? 1 : Math.min(1, rawDt * 3.8));
      }
      controls.update();

      renderer.render(threeScene, camera);

      if (!disposed) {
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        window.cancelAnimationFrame(frameId);
      }
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      diorama.dispose();
      primaryCat.dispose();
      companionA.dispose();
      companionB.dispose();
      mats.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      arenaRingGeo.dispose();
      arenaRingMat.dispose();
      pulseRingGeo.dispose();
      pulseRingMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [staticSceneMode]);

  const stageControls = (
    <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
      {!staticSceneMode && !webglFallback && (
        <button
          type="button"
          onClick={() => {
            stateRef.current.cameraResetRequested = true;
          }}
          aria-label="Center Cat"
          title="Center Cat"
          className="min-w-[40px] min-h-[40px] rounded-xl bg-white/95 dark:bg-[var(--stage-control-bg)] hover:bg-white dark:hover:bg-[var(--surface-elevated)] border border-slate-200 dark:border-[var(--border-hairline)] shadow-xs flex items-center justify-center text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] transition-colors"
        >
          <Crosshair className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
        </button>
      )}
      <button
        type="button"
        data-testid="gambit-fullscreen-btn"
        onClick={() => setIsFullscreen((v) => !v)}
        aria-pressed={isFullscreen}
        aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        title={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
        className={`min-w-[40px] min-h-[40px] rounded-xl border shadow-xs flex items-center justify-center transition-colors ${
          isFullscreen
            ? 'bg-slate-900 dark:bg-emerald-600 border-slate-900 dark:border-emerald-500 text-[#6ED3A7] hover:bg-slate-800 dark:hover:bg-emerald-500'
            : 'bg-white/95 dark:bg-[var(--stage-control-bg)] border-slate-200 dark:border-[var(--border-hairline)] text-slate-700 dark:text-[var(--text-secondary)] hover:text-slate-900 dark:hover:text-[var(--text-primary)] hover:bg-white dark:hover:bg-[var(--surface-elevated)]'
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

  if (staticSceneMode || webglFallback) {
    return (
      <div
        className={`${
          isFullscreen
            ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0'
            : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${className}`
        } overflow-hidden bg-[#f3f7f4] dark:bg-[var(--stage-backdrop)]`}
      >
        <StaticSceneFallback scene={sceneSpec} />
        {stageControls}
      </div>
    );
  }

  return (
    <div
      data-testid="gambit-3d-stage"
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen rounded-none border-0'
          : `relative w-full h-full rounded-2xl border border-slate-200 dark:border-[var(--border-hairline)] ${className}`
      } overflow-hidden bg-[#f3f7f4] dark:bg-[var(--stage-backdrop)]`}
    >
      <div ref={mountRef} className="w-full h-full" />
      {stageControls}
    </div>
  );
};
