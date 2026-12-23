import React, { useEffect, useRef, useState } from 'react';
import type { CatOutfitId, CatPersonaId } from '../types/learning';
import type { CatRig, CatVariant } from '../three/catModel';
import {
  computeParadeWrapLimit,
  getParadeGroundY,
  wrapParadeX,
} from '../three/meowlandParadeMath';
import {
  applyParadePaletteTheme,
  buildMeowlandParadeEnvironment,
  createParadePaletteMaterials,
} from '../three/meowlandParadeProps';

interface MeowlandCatParade3DProps {
  /** 'hero' gives a tall scenic band; 'compact' gives a slimmer band above the footer. */
  size?: 'hero' | 'compact';
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  plainCats?: boolean;
  className?: string;
}

interface ParadeWalkerSpec {
  variant: CatVariant;
  persona: CatPersonaId;
  outfits: CatOutfitId[];
  startRatio: number;
  z: number;
  speed: number;
  scale: number;
  phase: number;
  desktopOnly?: boolean;
}

const PARADE_WALKERS: readonly ParadeWalkerSpec[] = [
  {
    variant: 'primary',
    persona: 'classic',
    outfits: ['explorer-hat', 'mint-scarf'],
    startRatio: -0.84,
    z: 1.56,
    speed: 1.28,
    scale: 0.72,
    phase: 0.0,
    desktopOnly: true,
  },
  {
    variant: 'companionA',
    persona: 'classic',
    outfits: ['sailor-scarf'],
    startRatio: -0.52,
    z: 1.88,
    speed: 1.18,
    scale: 0.67,
    phase: 1.7,
  },
  {
    variant: 'companionB',
    persona: 'pink-teacher',
    outfits: ['pastel-cuffs'],
    startRatio: -0.18,
    z: 1.48,
    speed: 1.24,
    scale: 0.69,
    phase: 3.1,
  },
  {
    variant: 'primary',
    persona: 'classic',
    outfits: ['navy-beret'],
    startRatio: 0.16,
    z: 2.08,
    speed: 1.14,
    scale: 0.64,
    phase: 4.5,
  },
  {
    variant: 'companionA',
    persona: 'classic',
    outfits: ['dapper-bowtie'],
    startRatio: 0.5,
    z: 1.74,
    speed: 1.22,
    scale: 0.66,
    phase: 2.4,
  },
  {
    variant: 'companionB',
    persona: 'classic',
    outfits: ['mint-scarf'],
    startRatio: 0.82,
    z: 1.52,
    speed: 1.16,
    scale: 0.65,
    phase: 5.2,
    desktopOnly: true,
  },
];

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

export const MeowlandCatParade3D: React.FC<MeowlandCatParade3DProps> = ({
  size = 'hero',
  reducedMotion = false,
  staticSceneMode = false,
  plainCats = false,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const osReducedMotion = usePrefersReducedMotion();
  const isStatic = Boolean(reducedMotion || staticSceneMode || osReducedMotion);

  const [ready, setReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const staticRef = useRef(isStatic);
  staticRef.current = isStatic;

  const isCompact = size === 'compact';

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let disposed = false;
    let bootStarted = false;
    let inViewport = true;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let cancelFrame: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let bootObserver: IntersectionObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let themeObserver: MutationObserver | null = null;
    let cleanupScene: (() => void) | null = null;

    const init = async () => {
      try {
        const [THREE, lifecycle, catMaterialsMod, catModelMod] = await Promise.all([
          import('three'),
          import('../three/webglLifecycle'),
          import('../three/catMaterials'),
          import('../three/catModel'),
        ]);
        if (disposed || !hostRef.current || !canvasRef.current) return;

        const isSoftwareGl = lifecycle.detectSoftwareWebGL();
        const safeRenderer = lifecycle.createSafeWebGLRenderer(
          {
            canvas,
            antialias: !isSoftwareGl,
            alpha: false,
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
        renderer.toneMappingExposure = 0.98;
        renderer.shadowMap.enabled = false;

        const scene = new THREE.Scene();
        const envTexture = lifecycle.createRoomEnvironmentTexture(renderer, 0.04);
        scene.environment = envTexture;

        const camera = new THREE.PerspectiveCamera(26, 4, 0.5, 110);
        camera.position.set(0, isCompact ? 2.45 : 2.85, isCompact ? 13.6 : 15.2);
        camera.lookAt(0, isCompact ? 1.15 : 1.32, -0.3);

        const geometries: import('three').BufferGeometry[] = [];
        const materials: import('three').Material[] = [];
        const trackGeo = <T extends import('three').BufferGeometry>(g: T): T => {
          geometries.push(g);
          return g;
        };
        const trackMat = <T extends import('three').Material>(m: T): T => {
          materials.push(m);
          return m;
        };

        const fog = new THREE.Fog(0x0f1419, 26, 62);
        scene.fog = fog;
        const bgColor = new THREE.Color(0x0f1419);
        scene.background = bgColor;

        // Calm balanced lighting: zero glare or harsh bloom over dark palette
        const hemiLight = new THREE.HemisphereLight(0xc4daf0, 0x1e2833, 0.74);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xffe9c7, 1.18);
        keyLight.position.set(7, 11, 8);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0x78b6cc, 0.45);
        rimLight.position.set(-9, 6, -7);
        scene.add(rimLight);

        const palette = createParadePaletteMaterials(THREE, trackMat);
        const { beamPivot, sailboat, sailboatBaseY, lighthouseWorldPos } =
          buildMeowlandParadeEnvironment(THREE, scene, palette, trackGeo);

        const lighthouseSpot = new THREE.PointLight(0xfbbf24, 0.85, 14, 1.6);
        lighthouseSpot.position.set(
          lighthouseWorldPos[0],
          lighthouseWorldPos[1],
          lighthouseWorldPos[2]
        );
        scene.add(lighthouseSpot);

        const matShadow = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0x05080d,
            transparent: true,
            opacity: 0.26,
            depthWrite: false,
          })
        );

        // Canonical 3D Catenglish cat walkers
        const catMats = catMaterialsMod.createCatMaterialLibrary(maxAniso);
        const walkers: {
          rig: CatRig;
          shadow: import('three').Mesh;
          spec: ParadeWalkerSpec;
          x: number;
        }[] = [];

        const shadowGeo = trackGeo(new THREE.CircleGeometry(0.56, 16));
        shadowGeo.rotateX(-Math.PI / 2);

        let activeWrapLimit = 18;
        let hasMoved = false;

        for (const spec of PARADE_WALKERS) {
          const rig = catModelMod.buildCatRig(catMats, spec.variant);
          rig.applyAppearance({
            persona: plainCats ? 'classic' : spec.persona,
            equippedOutfits: plainCats ? [] : spec.outfits,
          });
          rig.highlightRing.visible = false;
          rig.root.scale.setScalar(spec.scale);
          rig.root.rotation.y = Math.PI / 2; // face right (marching left -> right)
          const startX = spec.startRatio * activeWrapLimit;
          const startY = getParadeGroundY(startX);
          rig.root.position.set(startX, startY, spec.z);
          scene.add(rig.root);

          const shadow = new THREE.Mesh(shadowGeo, matShadow);
          shadow.scale.set(spec.scale * 1.12, 1, spec.scale * 0.7);
          shadow.position.set(startX, startY + 0.008, spec.z);
          scene.add(shadow);

          walkers.push({ rig, shadow, spec, x: startX });
        }

        const applyTheme = () => {
          const dark = isDocumentDark();
          applyParadePaletteTheme(palette, dark);
          if (dark) {
            bgColor.setHex(0x0f1419);
            fog.color.setHex(0x0f1419);
            hemiLight.color.setHex(0xc4daf0);
            hemiLight.groundColor.setHex(0x1e2833);
            hemiLight.intensity = 0.74;
            keyLight.color.setHex(0xffe9c7);
            keyLight.intensity = 1.18;
            rimLight.color.setHex(0x78b6cc);
            rimLight.intensity = 0.45;
            lighthouseSpot.intensity = 0.85;
            matShadow.opacity = 0.26;
          } else {
            bgColor.setHex(0xf8faf9);
            fog.color.setHex(0xf8faf9);
            hemiLight.color.setHex(0xf0f7fb);
            hemiLight.groundColor.setHex(0xcbd5c8);
            hemiLight.intensity = 1.04;
            keyLight.color.setHex(0xfff5e4);
            keyLight.intensity = 1.32;
            rimLight.color.setHex(0x9ecbe0);
            rimLight.intensity = 0.4;
            lighthouseSpot.intensity = 0.24;
            matShadow.opacity = 0.13;
          }
        };

        applyTheme();

        const updateSize = () => {
          const width = Math.max(240, Math.round(host.clientWidth || 640));
          const height = Math.max(120, Math.round(host.clientHeight || (isCompact ? 160 : 210)));
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          const isNarrow = width < 640;
          camera.fov = isNarrow ? 33 : 26;
          camera.position.set(
            0,
            isCompact ? 2.45 : isNarrow ? 2.75 : 2.85,
            isCompact ? 13.6 : isNarrow ? 12.6 : 15.2
          );
          camera.lookAt(0, isCompact ? 1.15 : isNarrow ? 1.25 : 1.32, -0.3);
          camera.updateProjectionMatrix();

          activeWrapLimit = computeParadeWrapLimit({
            fovDeg: camera.fov,
            aspect: camera.aspect,
            cameraZ: camera.position.z,
            furthestWalkerPlaneZ: 1.35,
            catMargin: 3.2,
          });

          for (const w of walkers) {
            if (w.spec.desktopOnly) {
              const show = !isNarrow;
              w.rig.root.visible = show;
              w.shadow.visible = show;
            }
            w.x = hasMoved
              ? wrapParadeX(w.x, activeWrapLimit)
              : w.spec.startRatio * activeWrapLimit;
            const groundY = getParadeGroundY(w.x);
            w.rig.root.position.x = w.x;
            w.rig.root.position.y = groundY;
            w.shadow.position.set(w.x, groundY + 0.008, w.spec.z);
          }
        };

        updateSize();

        let elapsed = 0;
        let lastMs = performance.now();
        let isContextLostLocal = false;

        const applyPose = (dt: number, animate: boolean) => {
          if (animate) {
            hasMoved = true;
            elapsed += dt;
            beamPivot.rotation.y = Math.sin(elapsed * 0.55) * 0.72 + 0.35;
            sailboat.position.y = sailboatBaseY + Math.sin(elapsed * 1.45) * 0.035;
            sailboat.rotation.z = Math.sin(elapsed * 1.1) * 0.04;
          } else {
            beamPivot.rotation.y = 0.35;
            sailboat.position.y = sailboatBaseY;
            sailboat.rotation.z = 0;
          }

          for (const w of walkers) {
            if (!w.rig.root.visible) continue;
            if (animate) {
              w.x = wrapParadeX(w.x + w.spec.speed * dt, activeWrapLimit);
            }
            const t = elapsed * 5.6 + w.spec.phase;
            const stride = animate ? Math.sin(t) : Math.sin(w.spec.phase) * 0.35;
            const bob = animate ? Math.abs(Math.sin(t)) * 0.08 : 0;
            const groundY = getParadeGroundY(w.x);

            w.rig.root.position.x = w.x;
            w.rig.root.position.y = groundY + bob;
            w.shadow.position.x = w.x;
            w.shadow.position.y = groundY + 0.008;

            w.rig.bodyPivot.rotation.z = animate ? Math.sin(t * 0.5) * 0.035 : 0;
            w.rig.headGroup.rotation.x = animate ? Math.sin(t) * 0.04 : -0.02;
            w.rig.headGroup.rotation.y = animate ? Math.sin(t * 0.35) * 0.14 : 0.12;
            w.rig.leftArm.rotation.x = stride * 0.55;
            w.rig.rightArm.rotation.x = -stride * 0.55;
            w.rig.tailPivot.rotation.y = animate ? Math.sin(t * 0.65) * 0.38 : 0.15;
            w.rig.leftEar.rotation.z = animate ? Math.sin(t * 0.5) * 0.06 : 0;
            w.rig.rightEar.rotation.z = animate ? -Math.sin(t * 0.5) * 0.06 : 0;
          }
        };

        const renderFrame = (dt: number, animate: boolean) => {
          if (disposed || isContextLostLocal) return;
          applyPose(dt, animate);
          renderer.render(scene, camera);
        };

        const canLoop = () =>
          !disposed &&
          !isContextLostLocal &&
          !docHidden &&
          inViewport &&
          !staticRef.current;

        const tick = () => {
          cancelFrame = null;
          if (!canLoop()) return;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
          lastMs = now;
          renderFrame(dt, true);
          cancelFrame = lifecycle.scheduleWebGLFrame(
            renderer,
            isSoftwareGl,
            () => !canLoop(),
            tick,
            64
          );
        };

        const startOrRenderStatic = () => {
          cancelFrame?.();
          cancelFrame = null;
          if (disposed || isContextLostLocal) return;
          if (staticRef.current) {
            renderFrame(0, false);
            return;
          }
          if (canLoop()) {
            lastMs = performance.now();
            tick();
          }
        };

        const onContextLost = (event: Event) => {
          event.preventDefault();
          isContextLostLocal = true;
          cancelFrame?.();
          cancelFrame = null;
          if (!disposed) setContextLost(true);
        };

        const onContextRestored = () => {
          isContextLostLocal = false;
          if (!disposed) {
            setContextLost(false);
            applyTheme();
            updateSize();
            renderFrame(0, false);
            startOrRenderStatic();
          }
        };

        const onVisibilityChange = () => {
          docHidden = document.hidden;
          if (docHidden) {
            cancelFrame?.();
            cancelFrame = null;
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
            updateSize();
            if (!canLoop()) {
              renderFrame(0, false);
            }
          });
          resizeObserver.observe(host);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              inViewport = first.isIntersecting;
              if (!inViewport) {
                cancelFrame?.();
                cancelFrame = null;
              } else {
                startOrRenderStatic();
              }
            },
            { rootMargin: '80px' }
          );
          intersectionObserver.observe(host);
        }

        if (typeof MutationObserver !== 'undefined') {
          themeObserver = new MutationObserver(() => {
            if (disposed || isContextLostLocal) return;
            applyTheme();
            if (!canLoop()) {
              renderFrame(0, false);
            }
          });
          themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
          });
        }

        // Initial guaranteed 3D frame (both live and reduced-motion static 3D frame)
        renderFrame(0, false);
        setReady(true);
        startOrRenderStatic();

        cleanupScene = () => {
          cancelFrame?.();
          cancelFrame = null;
          canvas.removeEventListener('webglcontextlost', onContextLost);
          canvas.removeEventListener('webglcontextrestored', onContextRestored);
          document.removeEventListener('visibilitychange', onVisibilityChange);
          resizeObserver?.disconnect();
          intersectionObserver?.disconnect();
          themeObserver?.disconnect();
          for (const w of walkers) {
            w.rig.dispose();
          }
          catMats.dispose();
          for (const g of geometries) g.dispose();
          for (const m of materials) m.dispose();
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
      bootObserver?.disconnect();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      cleanupScene?.();
    };
  }, [isCompact, plainCats]);

  // Keep static / live state synchronized if the user toggles reducedMotion at runtime
  useEffect(() => {
    if (!ready || contextLost) return;
    const event = new Event('visibilitychange');
    document.dispatchEvent(event);
  }, [isStatic, ready, contextLost]);

  const heightClass = isCompact
    ? 'h-[144px] sm:h-[172px]'
    : 'h-[176px] sm:h-[224px] lg:h-[248px]';

  return (
    <div
      ref={hostRef}
      data-testid={isCompact ? 'meowland-parade-compact' : 'meowland-parade-hero'}
      data-parade-3d-ready={ready ? 'true' : 'false'}
      data-parade-static={isStatic ? 'true' : 'false'}
      aria-hidden="true"
      className={`relative w-full ${heightClass} overflow-hidden pointer-events-none select-none bg-[#f8faf9] dark:bg-[#0f1419] ${className}`}
    >
      {contextLost && (
        <div
          data-testid="meowland-parade-fallback"
          className="absolute inset-0 bg-[#f0f4f2] dark:bg-[#141a22] border-t border-slate-200/80 dark:border-[var(--border-hairline)]"
        />
      )}

      {!ready && !contextLost && (
        <div
          data-testid="meowland-parade-placeholder"
          className="absolute inset-0 bg-[#f8faf9] dark:bg-[#0f1419]"
        />
      )}

      <canvas
        ref={canvasRef}
        className={`w-full h-full block transition-opacity duration-300 ${
          ready && !contextLost ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
