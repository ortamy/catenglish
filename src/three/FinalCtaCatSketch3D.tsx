import React, { useEffect, useRef, useState } from 'react';
import {
  computeFinalCtaSketchLayout,
  evaluateFinalCtaSketch,
  FINAL_CTA_SKETCH_TIMELINE,
  type FinalCtaSketchLayout,
  type FinalCtaSketchPose,
} from './finalCtaCatSketchMath';

interface FinalCtaCatSketch3DProps {
  children: React.ReactNode;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

function isDocumentDark(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export const FinalCtaCatSketch3D: React.FC<FinalCtaCatSketch3DProps> = ({
  children,
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const buttonSpringRef = useRef<HTMLDivElement | null>(null);

  const osReducedMotion = usePrefersReducedMotion();
  const isStatic = Boolean(reducedMotion || staticSceneMode || osReducedMotion);

  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const staticRef = useRef(isStatic);
  staticRef.current = isStatic;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let disposed = false;
    let bootStarted = false;
    let inViewport = false;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let cancelFrame: (() => void) | null = null;
    let pauseTimerId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let bootObserver: IntersectionObserver | null = null;
    let visibilityObserver: IntersectionObserver | null = null;
    let themeObserver: MutationObserver | null = null;
    let cleanupScene: (() => void) | null = null;

    const resetButtonTransform = () => {
      if (buttonSpringRef.current) {
        buttonSpringRef.current.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
      }
    };

    const applyButtonTransform = (pose: FinalCtaSketchPose) => {
      const target = buttonSpringRef.current;
      if (!target) return;
      if (
        Math.abs(pose.buttonNudgePxX) < 0.02 &&
        Math.abs(pose.buttonNudgePxY) < 0.02 &&
        Math.abs(pose.buttonNudgeRotDeg) < 0.02
      ) {
        target.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
        return;
      }
      target.style.transform = `translate3d(${pose.buttonNudgePxX.toFixed(2)}px, ${pose.buttonNudgePxY.toFixed(2)}px, 0px) rotate(${pose.buttonNudgeRotDeg.toFixed(2)}deg)`;
    };

    const init = async () => {
      try {
        const [THREE, lifecycle, catMaterialsMod, catModelMod] = await Promise.all([
          import('three'),
          import('./webglLifecycle'),
          import('./catMaterials'),
          import('./catModel'),
        ]);
        if (disposed || !hostRef.current || !canvasRef.current) return;

        const isSoftwareGl = lifecycle.detectSoftwareWebGL();
        const safeRenderer = lifecycle.createSafeWebGLRenderer(
          {
            canvas,
            antialias: !isSoftwareGl,
            alpha: true,
            powerPreference: 'default',
          },
          THREE
        );
        if (!safeRenderer) {
          setContextLost(true);
          return;
        }
        const renderer = safeRenderer;
        const maxAniso = isSoftwareGl
          ? 1
          : Math.min(4, renderer.capabilities.getMaxAnisotropy());
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.04;
        renderer.shadowMap.enabled = false;
        renderer.setClearColor(0x000000, 0);

        const scene = new THREE.Scene();
        scene.background = null;
        const envTexture = lifecycle.createRoomEnvironmentTexture(renderer, 0.04);
        scene.environment = envTexture;

        const camera = new THREE.PerspectiveCamera(30, 4, 0.1, 40);
        camera.position.set(0, 1.04, 4.2);
        camera.lookAt(0, 0.92, 0);

        const hemiLight = new THREE.HemisphereLight(0xeef6fb, 0x1e293b, 0.85);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.4);
        keyLight.position.set(3.2, 4.2, 4.5);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight(0x6ee7b7, 0.5);
        fillLight.position.set(-3.4, 2.2, 2.6);
        scene.add(fillLight);

        const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
        rimLight.position.set(-2.2, 3.0, -3.5);
        scene.add(rimLight);

        const catMats = catMaterialsMod.createCatMaterialLibrary(maxAniso);
        // Strictly classic uncostumed base cat on the starter landing page
        const rig = catModelMod.buildCatRig(catMats, 'primary');
        rig.applyAppearance({
          persona: 'classic',
          equippedOutfits: [],
          sceneProfessorMode: false,
          sceneHat: false,
          sceneHeadphones: false,
        });
        rig.highlightRing.visible = false;
        rig.pointerStick.visible = false;
        scene.add(rig.root);

        const shadowGeo = new THREE.CircleGeometry(0.66, 24);
        shadowGeo.rotateX(-Math.PI / 2);
        const shadowMat = new THREE.MeshBasicMaterial({
          color: 0x05080d,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        });
        const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
        scene.add(shadowMesh);

        let activeLayout: FinalCtaSketchLayout = computeFinalCtaSketchLayout({
          fovDeg: 30,
          aspect: 4,
          cameraZ: 4.2,
          hostWidthPx: 640,
          hostHeightPx: 256,
          buttonLeftPx: 210,
          buttonTopPx: 102,
          buttonHeightPx: 52,
        });

        const applyTheme = () => {
          const dark = isDocumentDark();
          if (dark) {
            hemiLight.color.setHex(0xeef6fb);
            hemiLight.groundColor.setHex(0x1e293b);
            hemiLight.intensity = 0.84;
            keyLight.intensity = 1.4;
            fillLight.intensity = 0.52;
            rimLight.intensity = 0.56;
            shadowMat.color.setHex(0x04070b);
          } else {
            hemiLight.color.setHex(0xffffff);
            hemiLight.groundColor.setHex(0xcbd5e1);
            hemiLight.intensity = 1.02;
            keyLight.intensity = 1.38;
            fillLight.intensity = 0.34;
            rimLight.intensity = 0.42;
            shadowMat.color.setHex(0x0f172a);
          }
        };

        const updateLayout = () => {
          const width = Math.max(240, Math.round(host.clientWidth || 640));
          const height = Math.max(160, Math.round(host.clientHeight || 240));
          const isNarrow = width < 640;
          const fov = isNarrow ? 34 : 30;
          const camZ = isNarrow ? 4.4 : 4.2;

          renderer.setSize(width, height, false);
          camera.fov = fov;
          camera.aspect = width / height;
          camera.position.set(0, isNarrow ? 0.96 : 1.04, camZ);
          camera.lookAt(0, isNarrow ? 0.88 : 0.92, 0);
          camera.updateProjectionMatrix();

          const hostRect = host.getBoundingClientRect();
          const btnEl = buttonSpringRef.current;
          const btnRect = btnEl?.getBoundingClientRect();
          const btnLeftPx =
            btnRect && btnRect.width > 0
              ? btnRect.left - hostRect.left
              : width * 0.5 - 110;
          const btnTopPx =
            btnRect && btnRect.height > 0 ? btnRect.top - hostRect.top : height * 0.4;
          const btnHeightPx = btnRect && btnRect.height > 0 ? btnRect.height : 52;

          activeLayout = computeFinalCtaSketchLayout({
            fovDeg: fov,
            aspect: camera.aspect,
            cameraZ: camZ,
            hostWidthPx: width,
            hostHeightPx: height,
            buttonLeftPx: btnLeftPx,
            buttonTopPx: btnTopPx,
            buttonHeightPx: btnHeightPx,
          });
          rig.root.scale.setScalar(activeLayout.catScale);
        };

        applyTheme();
        updateLayout();

        let cycleSec = 0;
        let lastMs = performance.now();
        let isContextLostLocal = false;

        const applyPoseAndRender = (pose: FinalCtaSketchPose) => {
          if (disposed || isContextLostLocal) return;

          rig.root.visible = pose.visible;
          shadowMesh.visible = pose.visible && pose.shadowOpacity > 0.01;

          if (pose.visible) {
            rig.root.position.set(pose.x, pose.y, 0);
            rig.root.rotation.y = pose.yaw;
            rig.bodyPivot.rotation.set(pose.bodyTiltX, 0, pose.bodyRollZ);
            rig.headGroup.rotation.set(pose.headPitch, pose.headYaw, pose.headRollZ);
            rig.leftArm.rotation.set(pose.leftArmRotX, 0, pose.leftArmRotZ);
            rig.rightArm.rotation.set(pose.rightArmRotX, 0, pose.rightArmRotZ);
            rig.tailPivot.rotation.set(pose.tailRotX, pose.tailRotY, 0);
            rig.leftEar.rotation.z = 0.08 + pose.earWiggleZ;
            rig.rightEar.rotation.z = -0.08 - pose.earWiggleZ;
            rig.leftEye.scale.y = pose.eyeScaleY;
            rig.rightEye.scale.y = pose.eyeScaleY;

            const dark = isDocumentDark();
            shadowMesh.position.set(pose.x, activeLayout.floorY + 0.01, 0);
            shadowMesh.scale.set(
              activeLayout.catScale * 0.96,
              1,
              activeLayout.catScale * 0.42
            );
            shadowMat.opacity = (dark ? 0.28 : 0.14) * pose.shadowOpacity;
          }

          if (staticRef.current) {
            resetButtonTransform();
          } else {
            applyButtonTransform(pose);
          }

          renderer.render(scene, camera);
        };

        const clearScheduled = () => {
          cancelFrame?.();
          cancelFrame = null;
          if (pauseTimerId) {
            window.clearTimeout(pauseTimerId);
            pauseTimerId = 0;
          }
        };

        const canLoop = () =>
          !disposed &&
          !isContextLostLocal &&
          !docHidden &&
          inViewport &&
          !staticRef.current;

        const tick = () => {
          cancelFrame = null;
          pauseTimerId = 0;
          if (!canLoop()) return;

          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
          lastMs = now;
          cycleSec = (cycleSec + dt) % FINAL_CTA_SKETCH_TIMELINE.totalCycleSec;

          const pose = evaluateFinalCtaSketch(cycleSec, activeLayout, false);
          applyPoseAndRender(pose);

          // During off-screen pause window, clear button transform once and wait quietly
          if (pose.phase === 'pause') {
            const remainingPauseMs = Math.max(
              180,
              Math.round((FINAL_CTA_SKETCH_TIMELINE.totalCycleSec - cycleSec) * 1000)
            );
            pauseTimerId = window.setTimeout(() => {
              pauseTimerId = 0;
              if (!canLoop()) return;
              cycleSec = 0;
              lastMs = performance.now();
              tick();
            }, remainingPauseMs);
            return;
          }

          cancelFrame = lifecycle.scheduleWebGLFrame(
            renderer,
            isSoftwareGl,
            () => !canLoop(),
            tick,
            64
          );
        };

        const startOrRenderStatic = () => {
          clearScheduled();
          if (disposed || isContextLostLocal) return;

          if (staticRef.current) {
            const staticPose = evaluateFinalCtaSketch(0, activeLayout, true);
            applyPoseAndRender(staticPose);
            return;
          }

          if (canLoop()) {
            lastMs = performance.now();
            tick();
          } else {
            // Ensure initial frame stays clean when off-screen or hidden
            resetButtonTransform();
          }
        };

        const onContextLost = (event: Event) => {
          event.preventDefault();
          isContextLostLocal = true;
          clearScheduled();
          resetButtonTransform();
          if (!disposed) setContextLost(true);
        };

        const onContextRestored = () => {
          isContextLostLocal = false;
          if (!disposed) {
            setContextLost(false);
            applyTheme();
            updateLayout();
            startOrRenderStatic();
          }
        };

        const onVisibilityChange = () => {
          docHidden = document.hidden;
          if (docHidden) {
            clearScheduled();
            resetButtonTransform();
          } else {
            startOrRenderStatic();
          }
        };

        canvas.addEventListener('webglcontextlost', onContextLost);
        canvas.addEventListener('webglcontextrestored', onContextRestored);
        document.addEventListener('visibilitychange', onVisibilityChange);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            if (disposed || isContextLostLocal) return;
            updateLayout();
            if (staticRef.current) {
              applyPoseAndRender(evaluateFinalCtaSketch(0, activeLayout, true));
            } else if (!canLoop()) {
              applyPoseAndRender(evaluateFinalCtaSketch(cycleSec, activeLayout, false));
            }
          });
          resizeObserver.observe(host);
          if (buttonSpringRef.current) {
            resizeObserver.observe(buttonSpringRef.current);
          }
        }

        if (typeof IntersectionObserver !== 'undefined') {
          visibilityObserver = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              const nowVisible = entry.isIntersecting;
              if (nowVisible === inViewport) return;
              inViewport = nowVisible;
              if (!inViewport) {
                clearScheduled();
                resetButtonTransform();
              } else {
                // Begin fresh active arrival when user scrolls the block into view
                if (cycleSec >= FINAL_CTA_SKETCH_TIMELINE.activeSec) {
                  cycleSec = 0;
                }
                startOrRenderStatic();
              }
            },
            { threshold: 0.15 }
          );
          visibilityObserver.observe(host);
        } else {
          inViewport = true;
        }

        if (typeof MutationObserver !== 'undefined') {
          themeObserver = new MutationObserver(() => {
            if (disposed || isContextLostLocal) return;
            applyTheme();
            applyPoseAndRender(
              evaluateFinalCtaSketch(cycleSec, activeLayout, staticRef.current)
            );
          });
          themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
          });
        }

        // Initial guaranteed 3D render (static closeup pose if reduced-motion, or frame 0)
        const initialRect = host.getBoundingClientRect();
        const viewH = window.innerHeight || 900;
        inViewport =
          initialRect.bottom > viewH * 0.12 && initialRect.top < viewH * 0.92;

        applyPoseAndRender(
          evaluateFinalCtaSketch(0, activeLayout, staticRef.current)
        );
        setReady(true);
        startOrRenderStatic();

        cleanupScene = () => {
          clearScheduled();
          resetButtonTransform();
          canvas.removeEventListener('webglcontextlost', onContextLost);
          canvas.removeEventListener('webglcontextrestored', onContextRestored);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          resizeObserver?.disconnect();
          visibilityObserver?.disconnect();
          themeObserver?.disconnect();
          rig.dispose();
          catMats.dispose();
          shadowGeo.dispose();
          shadowMat.dispose();
          envTexture.dispose();
          renderer.dispose();
        };
      } catch {
        if (!disposed) {
          setContextLost(true);
        }
      }
    };

    const triggerBoot = () => {
      if (bootStarted || disposed) return;
      bootStarted = true;
      bootObserver?.disconnect();
      bootObserver = null;
      void init();
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const rect = host.getBoundingClientRect();
      const viewH = window.innerHeight || 900;
      if (rect.top <= viewH + 240 && rect.bottom >= -240) {
        triggerBoot();
      } else {
        bootObserver = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              triggerBoot();
            }
          },
          { rootMargin: '240px' }
        );
        bootObserver.observe(host);
      }
    } else {
      triggerBoot();
    }

    return () => {
      disposed = true;
      cancelFrame?.();
      if (pauseTimerId) {
        window.clearTimeout(pauseTimerId);
      }
      bootObserver?.disconnect();
      resizeObserver?.disconnect();
      visibilityObserver?.disconnect();
      themeObserver?.disconnect();
      cleanupScene?.();
    };
  }, []);

  // Sync static / live mode immediately when reducedMotion or staticSceneMode changes
  useEffect(() => {
    if (!ready || contextLost) return;
    document.dispatchEvent(new Event('visibilitychange'));
  }, [isStatic, ready, contextLost]);

  return (
    <div
      ref={hostRef}
      data-testid="final-cta-cat-sketch"
      data-sketch-ready={ready ? 'true' : 'false'}
      data-sketch-static={isStatic ? 'true' : 'false'}
      className={`relative w-full h-[228px] sm:h-[256px] overflow-hidden select-none ${className}`}
    >
      {contextLost && (
        <div
          data-testid="final-cta-sketch-fallback"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        />
      )}

      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full block transition-opacity duration-300 ${
          ready && !contextLost ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Interactive CTA stays 100% clickable & keyboard-focusable above canvas */}
      <div className="relative z-10 h-full w-full flex flex-col items-center justify-start pt-5 sm:justify-center sm:pt-0 pointer-events-none px-5">
        <div
          ref={buttonSpringRef}
          data-testid="landing-final-cta-spring"
          className="pointer-events-auto will-change-transform"
        >
          {children}
        </div>
      </div>
    </div>
  );
};
