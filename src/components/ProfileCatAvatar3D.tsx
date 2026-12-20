import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCatMaterialLibrary } from '../three/catMaterials';
import { buildCatRig, CatRig } from '../three/catModel';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { CatHeadAvatar } from './CatHeadAvatar';

interface ProfileCatAvatar3DProps {
  persona: CatPersonaId;
  equippedOutfits: CatOutfitId[];
  professorAccessories?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onCatTap?: () => void;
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

export const ProfileCatAvatar3D: React.FC<ProfileCatAvatar3DProps> = ({
  persona,
  equippedOutfits,
  professorAccessories = false,
  reducedMotion = false,
  staticSceneMode = false,
  onCatTap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CatRig | null>(null);
  const pointerTargetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const tapTimerRef = useRef<number>(0);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [useStaticFallback, setUseStaticFallback] = useState<boolean>(
    () => staticSceneMode || (typeof document !== 'undefined' && detectSoftwareWebGL())
  );
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (staticSceneMode) {
      setUseStaticFallback(true);
      return;
    }
    setUseStaticFallback(typeof document !== 'undefined' && detectSoftwareWebGL());
  }, [staticSceneMode]);

  useEffect(() => {
    if (useStaticFallback || contextLost) return;
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseStaticFallback(true);
      return;
    }

    const width = Math.max(180, container.clientWidth || 240);
    const height = Math.max(180, container.clientHeight || 240);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xf1f5f9, 1.05);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(2.8, 4.4, 4.2);
    const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.72);
    fillLight.position.set(-3.2, 2.2, 2.6);
    const rimLight = new THREE.DirectionalLight(0xfef3c7, 0.65);
    rimLight.position.set(0.6, 3.2, -3.8);
    scene.add(hemiLight, keyLight, fillLight, rimLight);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0.24, 1.34, 2.08);
    camera.lookAt(0, 1.16, 0.03);

    const mats = createCatMaterialLibrary(
      Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1)
    );
    const rig = buildCatRig(mats, 'primary');
    rigRef.current = rig;

    // Frame cleanly as a head-and-collar portrait bust
    rig.highlightRing.visible = false;
    rig.tailPivot.visible = false;
    rig.leftArm.visible = false;
    rig.rightArm.visible = false;
    rig.pointerStick.visible = false;
    rig.applyAppearance({
      persona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    scene.add(rig.root);

    const handleResize = () => {
      if (!renderer || !container) return;
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const isReduced = reducedMotionRef.current;
      const pointer = pointerTargetRef.current;

      const targetYaw = pointer.active ? pointer.x * 0.34 : 0.14;
      const targetPitch = pointer.active ? -pointer.y * 0.18 : -0.02;

      if (tapTimerRef.current > 0) {
        tapTimerRef.current = Math.max(0, tapTimerRef.current - dt);
      }
      const tapPhase = tapTimerRef.current > 0 ? (tapTimerRef.current / 0.65) : 0;
      const tapWave = tapPhase > 0 ? Math.sin((1 - tapPhase) * Math.PI * 2) : 0;

      if (isReduced) {
        rig.headGroup.rotation.y = targetYaw;
        rig.headGroup.rotation.x = targetPitch;
        rig.headGroup.rotation.z = 0;
        rig.headGroup.position.y = 1.18;
        rig.leftEar.rotation.z = 0.28;
        rig.rightEar.rotation.z = -0.28;
      } else {
        const idleBreath = Math.sin(elapsed * 2.1) * 0.012;
        const earTwitch = Math.max(0, Math.sin(elapsed * 1.45)) * 0.04;
        rig.headGroup.rotation.y = THREE.MathUtils.damp(
          rig.headGroup.rotation.y,
          targetYaw + Math.sin(elapsed * 0.9) * 0.03,
          6.5,
          dt
        );
        rig.headGroup.rotation.x = THREE.MathUtils.damp(
          rig.headGroup.rotation.x,
          targetPitch + Math.sin(elapsed * 1.3) * 0.018,
          6.5,
          dt
        );
        rig.headGroup.rotation.z = THREE.MathUtils.damp(
          rig.headGroup.rotation.z,
          tapWave * 0.18,
          10,
          dt
        );
        rig.headGroup.position.y =
          1.18 + idleBreath + (tapPhase > 0 ? Math.abs(Math.sin((1 - tapPhase) * Math.PI)) * 0.055 : 0);
        rig.leftEar.rotation.z = 0.28 + earTwitch + tapPhase * 0.12;
        rig.rightEar.rotation.z = -0.28 - earTwitch * 0.5 - tapPhase * 0.12;
      }

      if (rig.propellerBeanieGroup.visible && !isReduced) {
        rig.propellerRotor.rotation.y += dt * 4.5;
      }

      renderer?.render(scene, camera);
      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      }
      rigRef.current = null;
      rig.dispose();
      mats.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
    };
  }, [useStaticFallback, contextLost]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.applyAppearance({
      persona,
      equippedOutfits,
      sceneProfessorMode: professorAccessories,
    });
    rig.pointerStick.visible = false;
  }, [persona, equippedOutfits, professorAccessories]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0, active: false };
  };

  const handleTap = () => {
    tapTimerRef.current = 0.65;
    onCatTap?.();
  };

  return (
    <button
      type="button"
      data-testid="profile-cat-avatar-3d"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleTap}
      aria-label="Interactive 3D cat avatar — click to pet"
      className={`group relative w-full h-[196px] sm:h-[240px] rounded-2xl border overflow-hidden flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
        persona === 'pink-teacher'
          ? 'bg-gradient-to-b from-rose-50 via-[#fff7fa] to-emerald-50/40 border-rose-200 dark:border-rose-800/70 hover:border-rose-300'
          : 'bg-gradient-to-b from-[#eef7f2] via-[#f6fbf8] to-slate-50 border-slate-200 dark:border-[var(--border-hairline)] hover:border-emerald-300'
      }`}
    >
      {useStaticFallback || contextLost ? (
        <div className="flex flex-col items-center justify-center gap-2 p-4">
          <CatHeadAvatar
            role="user"
            persona={persona}
            equippedOutfits={equippedOutfits}
            reducedMotion={reducedMotion}
            className="!w-28 !h-28"
          />
          <span className="text-[11px] font-medium text-slate-500 dark:text-[var(--text-muted)]">
            Click to pet
          </span>
        </div>
      ) : (
        <div ref={containerRef} className="w-full h-full" />
      )}
    </button>
  );
};
