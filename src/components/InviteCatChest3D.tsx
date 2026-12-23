import React, { useEffect, useRef, useState } from 'react';

interface InviteCatChest3DProps {
  /** Overrides the OS prefers-reduced-motion setting when true. */
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
  testId?: string;
}

function useSystemReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

/**
 * CSS-only 3D chest fallback used when WebGL is unavailable or a context is
 * lost. No 2D cat/mouse SVG icons are shown.
 */
const CssFallbackChest: React.FC = () => (
  <span
    aria-hidden="true"
    className="absolute inset-0 flex items-center justify-center pointer-events-none"
  >
    <span
      className="relative block"
      style={{ width: 48, height: 38, perspective: '160px' }}
    >
      <span
        className="absolute left-0 right-0 bottom-0 rounded-[7px] border border-amber-300/80"
        style={{
          height: 24,
          background: '#b06a35',
          boxShadow: 'inset 0 0 0 3px rgba(251,191,36,0.55)',
        }}
      />
      <span
        className="absolute left-[-2px] right-[-2px] top-[7px] h-[11px] rounded-t-[7px] border border-amber-300/80"
        style={{
          background: '#c77c3f',
          transform: 'rotateX(-18deg)',
          transformOrigin: 'bottom center',
          boxShadow: 'inset 0 0 0 2px rgba(251,191,36,0.5)',
        }}
      />
      <span
        className="absolute left-1/2 top-[15px] -translate-x-1/2 rounded-[3px]"
        style={{ width: 10, height: 11, background: '#fbbf24' }}
      />
    </span>
  </span>
);

/**
 * Animated 3D cat holding a treasure chest for the Invite & Earn header.
 * One lazily loaded WebGL canvas, offscreen/hidden pause, clamped DPR and
 * static reduced-motion pose.
 */
export const InviteCatChest3D: React.FC<InviteCatChest3DProps> = ({
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
  testId = 'invite-cat-chest-3d',
}) => {
  const systemReduced = useSystemReducedMotion();
  const isStatic = Boolean(reducedMotion || staticSceneMode || systemReduced);

  const hostRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticRef = useRef(isStatic);
  staticRef.current = isStatic;

  const [ready, setReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const forceStaticRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let disposed = false;
    let contextLost = false;
    let inViewport = true;
    let docHidden = typeof document !== 'undefined' ? document.hidden : false;
    let cancelFrame: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let cleanupScene: (() => void) | null = null;

    const init = async () => {
      try {
        const [THREE, lifecycle, sceneMod] = await Promise.all([
          import('three'),
          import('../three/webglLifecycle'),
          import('../three/catChestCelebration3D'),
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
          setFallbackActive(true);
          return;
        }
        const renderer = safeRenderer;
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.04;
        renderer.shadowMap.enabled = false;

        const built = sceneMod.createCatChestCelebrationScene(
          isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy())
        );
        const envTexture = lifecycle.createRoomEnvironmentTexture(renderer, 0.04);
        built.scene.environment = envTexture;
        cleanupScene = () => {
          built.scene.environment = null;
          envTexture.dispose();
          built.dispose();
        };

        const updateSize = () => {
          const width = Math.max(96, Math.round(host.clientWidth || 220));
          const height = Math.max(80, Math.round(host.clientHeight || 180));
          renderer.setSize(width, height, false);
          built.resize(width / height);
        };
        updateSize();

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(updateSize);
          resizeObserver.observe(host);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              inViewport = first.isIntersecting;
              if (inViewport) startOrRenderStatic();
              else {
                cancelFrame?.();
                cancelFrame = null;
              }
            },
            { rootMargin: '80px' }
          );
          intersectionObserver.observe(host);
        }

        let elapsed = 0;
        let lastMs = performance.now();

        const renderFrame = (dt: number, animate: boolean) => {
          if (disposed || contextLost) return;
          if (animate) elapsed += dt;
          built.update(animate ? elapsed : 0, !animate || staticRef.current);
          renderer.render(built.scene, built.camera);
        };

        const canLoop = () =>
          !disposed && !contextLost && !docHidden && inViewport && !staticRef.current;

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
          if (disposed || contextLost) return;
          if (staticRef.current) {
            renderFrame(0, false);
            return;
          }
          if (canLoop()) {
            lastMs = performance.now();
            tick();
          }
        };

        forceStaticRenderRef.current = () => {
          cancelFrame?.();
          cancelFrame = null;
          if (staticRef.current) renderFrame(0, false);
          else startOrRenderStatic();
        };

        const onContextLost = (event: Event) => {
          event.preventDefault();
          contextLost = true;
          cancelFrame?.();
          cancelFrame = null;
          setReady(false);
          setFallbackActive(true);
        };

        const onContextRestored = () => {
          contextLost = false;
          setFallbackActive(false);
          updateSize();
          renderFrame(0, false);
          startOrRenderStatic();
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

        canvas.addEventListener('webglcontextlost', onContextLost, false);
        canvas.addEventListener('webglcontextrestored', onContextRestored, false);
        document.addEventListener('visibilitychange', onVisibilityChange);

        setReady(true);
        setFallbackActive(false);
        // Paint the held-chest pose immediately, then start the loop if allowed.
        renderFrame(0, false);
        startOrRenderStatic();

        cleanupScene = (() => {
          const originalCleanup = cleanupScene;
          return () => {
            cancelFrame?.();
            cancelFrame = null;
            document.removeEventListener('visibilitychange', onVisibilityChange);
            canvas.removeEventListener('webglcontextlost', onContextLost);
            canvas.removeEventListener('webglcontextrestored', onContextRestored);
            originalCleanup?.();
            renderer.dispose();
          };
        })();
      } catch {
        if (!disposed) {
          setReady(false);
          setFallbackActive(true);
        }
      }
    };

    void init();

    return () => {
      disposed = true;
      forceStaticRenderRef.current = null;
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      cleanupScene?.();
      cleanupScene = null;
    };
  }, []);

  useEffect(() => {
    if (forceStaticRenderRef.current) {
      forceStaticRenderRef.current();
    }
  }, [isStatic]);

  const active = ready && !fallbackActive;

  return (
    <span
      ref={hostRef}
      data-testid={testId}
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`}
      style={{ minWidth: 96, minHeight: 80 }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid={`${testId}-canvas`}
        className={`block w-full h-full pointer-events-none transition-opacity duration-200 ${
          active ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {fallbackActive && <CssFallbackChest />}
    </span>
  );
};
