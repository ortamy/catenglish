import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CatHeadAvatar } from '../components/CatHeadAvatar';
import { CatOutfitId, CatPersonaId } from '../types/learning';
import { createCatMaterialLibrary } from './catMaterials';
import { buildCatRig, CatRig } from './catModel';

interface ScrollPeekingCatWidgetProps {
  activeStep: 0 | 1 | 2;
  persona?: CatPersonaId;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  onCatTap?: () => void;
}

const STEP_LABELS: Record<0 | 1 | 2, { badge: string; caption: string; outfits: CatOutfitId[] }> = {
  0: {
    badge: 'Step 1 · Track Pick',
    caption: 'Tailors explanations and pacing for Kids, Teens, or Adults.',
    outfits: ['mint-scarf'],
  },
  1: {
    badge: 'Step 2 · Live Worlds',
    caption: 'Moves, speaks, and practices in themed 3D topic rooms.',
    outfits: ['headphones', 'mint-scarf'],
  },
  2: {
    badge: 'Step 3 · XP & Outfits',
    caption: 'Unlocks badges, titles, and custom 3D outfits as you level up.',
    outfits: ['star-crown', 'professor-set'],
  },
};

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

export const ScrollPeekingCatWidget: React.FC<ScrollPeekingCatWidgetProps> = ({
  activeStep,
  persona = 'classic',
  reducedMotion = false,
  staticSceneMode = false,
  onCatTap,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<CatRig | null>(null);
  const activeStepRef = useRef<0 | 1 | 2>(activeStep);
  activeStepRef.current = activeStep;
  const tapTimerRef = useRef(0);
  const reducedMotionRef = useRef(reducedMotion);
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

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setUseStaticFallback(true);
      return;
    }

    const width = Math.max(180, container.clientWidth || 320);
    const height = Math.max(180, container.clientHeight || 240);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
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

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xf1f5f9, 1.08);
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    keyLight.position.set(2.6, 4.2, 4.0);
    const fillLight = new THREE.DirectionalLight(0xd1fae5, 0.72);
    fillLight.position.set(-3.0, 2.2, 2.4);
    scene.add(hemiLight, keyLight, fillLight);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 20);
    camera.position.set(0.18, 1.48, 2.22);
    camera.lookAt(0, 1.12, 0);

    // Mint ledge rim the cat peeks over
    const ledgeGeo = new THREE.BoxGeometry(2.4, 0.24, 0.55);
    const ledgeMat = new THREE.MeshStandardMaterial({
      color: 0xa7f3d0,
      roughness: 0.65,
      metalness: 0.04,
    });
    const ledgeMesh = new THREE.Mesh(ledgeGeo, ledgeMat);
    ledgeMesh.position.set(0, 0.45, 0.42);
    scene.add(ledgeMesh);

    const catMats = createCatMaterialLibrary(
      Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1)
    );
    const rig = buildCatRig(catMats, 'primary');
    rigRef.current = rig;
    rig.highlightRing.visible = false;
    rig.tailPivot.visible = false;
    rig.pointerStick.visible = false;
    rig.applyAppearance({
      persona,
      equippedOutfits: STEP_LABELS[activeStepRef.current].outfits,
      sceneProfessorMode: activeStepRef.current === 2,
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

    let frameId = 0;
    let prevTime = performance.now();
    let elapsed = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed || !renderer) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const step = activeStepRef.current;
      const isReduced = reducedMotionRef.current;

      if (tapTimerRef.current > 0) {
        tapTimerRef.current = Math.max(0, tapTimerRef.current - dt);
      }
      const tapBoost = tapTimerRef.current > 0 ? Math.sin((tapTimerRef.current / 0.55) * Math.PI) * 0.1 : 0;

      // Scroll-linked peek height + playful rotation per step
      const targetPeekY = step === 0 ? -0.1 : step === 1 ? -0.02 : 0.06;
      const targetYaw = step === 0 ? -0.18 : step === 1 ? 0.14 : 0;
      const targetPitch = step === 0 ? 0.05 : step === 1 ? -0.06 : -0.1;

      const blinkCycle = elapsed % 3.4;
      const eyeScaleY =
        !isReduced && blinkCycle > 3.24 ? 1 - Math.sin(((blinkCycle - 3.24) / 0.16) * Math.PI) * 0.92 : 1;
      rig.leftEye.scale.y = eyeScaleY;
      rig.rightEye.scale.y = eyeScaleY;

      if (isReduced) {
        rig.root.position.y = targetPeekY;
        rig.headGroup.rotation.y = targetYaw;
        rig.headGroup.rotation.x = targetPitch;
      } else {
        const bob = Math.sin(elapsed * (step === 2 ? 3.2 : 2.1)) * (step === 2 ? 0.032 : 0.015);
        rig.root.position.y = THREE.MathUtils.damp(
          rig.root.position.y,
          targetPeekY + bob + tapBoost,
          8,
          dt
        );
        rig.headGroup.rotation.y = THREE.MathUtils.damp(
          rig.headGroup.rotation.y,
          targetYaw + Math.sin(elapsed * 1.1) * 0.08,
          6.5,
          dt
        );
        rig.headGroup.rotation.x = THREE.MathUtils.damp(
          rig.headGroup.rotation.x,
          targetPitch + Math.sin(elapsed * 1.4) * 0.04,
          6.5,
          dt
        );
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          step >= 1 ? -0.55 - Math.sin(elapsed * 4) * 0.2 : -0.15,
          8,
          dt
        );
        rig.leftEar.rotation.z = 0.28 + (step === 1 ? 0.09 : 0) + Math.max(0, Math.sin(elapsed * 1.8)) * 0.04;
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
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
      catMats.dispose();
      ledgeGeo.dispose();
      ledgeMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
    };
  }, [useStaticFallback, contextLost, persona]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.applyAppearance({
      persona,
      equippedOutfits: STEP_LABELS[activeStep].outfits,
      sceneProfessorMode: activeStep === 2,
    });
    rig.pointerStick.visible = false;
  }, [activeStep, persona]);

  const meta = STEP_LABELS[activeStep];

  return (
    <div
      data-testid="scroll-peeking-cat-widget"
      className="rounded-3xl border border-slate-200 bg-white overflow-hidden"
    >
      <button
        type="button"
        onClick={() => {
          tapTimerRef.current = 0.55;
          onCatTap?.();
        }}
        aria-label="Scroll-linked 3D peeking cat companion — tap to pet"
        className="w-full h-[210px] sm:h-[240px] lg:h-[260px] bg-gradient-to-b from-[#eef8f3] to-[#f8fafc] flex items-center justify-center relative focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-emerald-600"
      >
        {useStaticFallback || contextLost ? (
          <div className="flex flex-col items-center gap-2 p-4">
            <CatHeadAvatar
              role="user"
              persona={persona}
              equippedOutfits={meta.outfits}
              animateState={activeStep === 1 ? 'speaking' : 'idle'}
              reducedMotion={reducedMotion}
              className="!w-24 !h-24"
            />
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}
      </button>

      <div className="px-5 py-4 border-t border-slate-100 bg-white space-y-1">
        <p className="text-xs font-bold text-emerald-700">{meta.badge}</p>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{meta.caption}</p>
      </div>
    </div>
  );
};
