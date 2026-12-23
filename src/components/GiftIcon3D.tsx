import React, { useEffect, useRef, useState } from 'react';

export type GiftIconSize = 'xs' | 'sm' | 'md' | 'lg';

interface GiftIcon3DProps {
  size?: GiftIconSize;
  /** Visual accent of the 3D box (defaults to emerald lid + amber ribbon gift). */
  tone?: 'emerald' | 'amber' | 'purple';
  hovered?: boolean;
  /** Opt into the rAF loop (e.g. the header hero gift). Default is a single static 3D frame. */
  animated?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
  testId?: string;
}

const SIZE_CLASSES: Record<GiftIconSize, { box: string; cssPx: number }> = {
  xs: { box: 'w-5 h-5', cssPx: 20 },
  sm: { box: 'w-7 h-7', cssPx: 28 },
  md: { box: 'w-10 h-10', cssPx: 40 },
  lg: { box: 'w-14 h-14', cssPx: 56 },
};

type GiftEngineModule = typeof import('../three/giftBox3D');

let cachedGiftEnginePromise: Promise<GiftEngineModule> | null = null;
let nextGiftInstanceId = 1;

function loadGiftEngine(): Promise<GiftEngineModule> {
  if (!cachedGiftEnginePromise) {
    cachedGiftEnginePromise = import('../three/giftBox3D');
  }
  return cachedGiftEnginePromise;
}

function useSystemReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    setPrefersReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return prefersReduced;
}

/**
 * Isometric CSS 3D fallback cube used ONLY when WebGL is unavailable or its
 * context is lost. Zero 2D SVG gift icons.
 */
const CssFallbackGiftCube: React.FC<{ sizePx: number }> = ({ sizePx }) => {
  const half = Math.max(5, Math.round(sizePx * 0.28));
  const faceBase: React.CSSProperties = {
    position: 'absolute',
    width: half * 2,
    height: half * 2,
    left: '50%',
    top: '54%',
    marginLeft: -half,
    marginTop: -half,
    borderRadius: Math.max(2, Math.round(sizePx * 0.06)),
    boxSizing: 'border-box',
  };

  return (
    <span
      aria-hidden="true"
      className="relative block w-full h-full"
      style={{ perspective: `${sizePx * 3.2}px` }}
    >
      <span
        className="block w-full h-full"
        style={{
          position: 'relative',
          transformStyle: 'preserve-3d',
          transform: 'rotateX(-24deg) rotateY(32deg)',
        }}
      >
        <span
          style={{
            ...faceBase,
            transform: `translateZ(${half}px)`,
            background: 'linear-gradient(90deg, #fff8e7 40%, #f59e0b 40%, #f59e0b 60%, #fff8e7 60%)',
          }}
        />
        <span
          style={{
            ...faceBase,
            transform: `rotateY(90deg) translateZ(${half}px)`,
            background: 'linear-gradient(90deg, #fde68a 40%, #d97706 40%, #d97706 60%, #fde68a 60%)',
          }}
        />
        <span
          style={{
            ...faceBase,
            transform: `rotateX(90deg) translateZ(${half}px)`,
            background:
              'linear-gradient(90deg, transparent 40%, #f59e0b 40%, #f59e0b 60%, transparent 60%), linear-gradient(0deg, #6ee7b7 40%, #f59e0b 40%, #f59e0b 60%, #6ee7b7 60%)',
          }}
        />
      </span>
    </span>
  );
};

export const GiftIcon3D: React.FC<GiftIcon3DProps> = ({
  size = 'lg',
  tone = 'emerald',
  hovered = false,
  animated = false,
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
  testId,
}) => {
  const { box, cssPx } = SIZE_CLASSES[size];
  const systemReduced = useSystemReducedMotion();
  const effectiveReducedMotion = Boolean(reducedMotion || systemReduced);

  const hostRef = useRef<HTMLSpanElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceIdRef = useRef<number | null>(null);
  if (instanceIdRef.current === null) {
    instanceIdRef.current = nextGiftInstanceId++;
  }
  const instanceId = instanceIdRef.current;

  const poolRef = useRef<ReturnType<GiftEngineModule['getSharedGiftBoxPool']> | null>(null);
  const [ready, setReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;
  const reducedRef = useRef(effectiveReducedMotion);
  reducedRef.current = effectiveReducedMotion;
  const staticRef = useRef(staticSceneMode);
  staticRef.current = staticSceneMode;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let cancelled = false;
    let unregister: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let currentVisible = true;

    const measureCssSize = () =>
      Math.max(20, Math.round(host.clientWidth || host.clientHeight || cssPx));

    loadGiftEngine()
      .then((mod) => {
        if (cancelled) return;
        const pool = mod.getSharedGiftBoxPool();
        poolRef.current = pool;
        // Static-first: paint one on-demand 3D frame and register as non-animated.
        // Only when the pool can animate (hardware WebGL, motion allowed) do we
        // opt this icon into the rAF loop; this keeps a page with many gift icons
        // at a single static render each until one is hovered or animated.
        const canAnimate =
          (hoveredRef.current || animated) && pool.getRenderable() && !reducedRef.current && !staticRef.current;
        unregister = pool.register({
          id: instanceId,
          canvas,
          cssSize: measureCssSize(),
          hovered: hoveredRef.current,
          tone,
          reducedMotion: !canAnimate || reducedRef.current,
          staticSceneMode: !canAnimate || staticRef.current,
          visible: currentVisible,
          onReady: () => {
            if (!cancelled) {
              setFallbackActive(false);
              setReady(true);
            }
          },
          onContextLost: () => {
            if (!cancelled) {
              setReady(false);
              setFallbackActive(true);
            }
          },
        });

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            pool.update(instanceId, { cssSize: measureCssSize() });
          });
          resizeObserver.observe(host);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              currentVisible = first.isIntersecting;
              pool.update(instanceId, { visible: currentVisible });
            },
            { rootMargin: '80px' }
          );
          intersectionObserver.observe(host);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFallbackActive(true);
        }
      });

    return () => {
      cancelled = true;
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      unregister?.();
      poolRef.current = null;
    };
  }, [instanceId, cssPx]);

  useEffect(() => {
    poolRef.current?.update(instanceId, {
      hovered,
      tone,
      reducedMotion: effectiveReducedMotion,
      staticSceneMode: staticSceneMode || !animated,
    });
  }, [instanceId, hovered, effectiveReducedMotion, staticSceneMode, tone, animated]);

  return (
    <span
      ref={hostRef}
      data-testid={testId}
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${box} ${className}`}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`block w-full h-full pointer-events-none transition-opacity duration-200 ${
          ready && !fallbackActive ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {fallbackActive && (
        <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <CssFallbackGiftCube sizePx={cssPx} />
        </span>
      )}
    </span>
  );
};

/**
 * Inline 3D-style wrapped gift (isometric CSS cuboid, zero SVG, zero WebGL).
 * Used inside small chrome (text inputs, pill buttons) where a pooled WebGL
 * icon would add a canvas context for a 16-20px glyph. Matches the header
 * gift palette: emerald lid, warm ivory body, amber ribbon and bow.
 */
export const InlineGift3D: React.FC<{ className?: string; testId?: string }> = ({
  className = '',
  testId,
}) => (
  <span
    data-testid={testId}
    data-gift-3d="inline"
    aria-hidden="true"
    className={`relative inline-block w-4 h-4 shrink-0 select-none pointer-events-none ${className}`}
    style={{ perspective: '48px' }}
  >
    <span
      className="absolute inset-0 block"
      style={{
        transformStyle: 'preserve-3d',
        transform: 'rotateX(-24deg) rotateY(32deg)',
      }}
    >
      <span
        className="absolute left-1/2 top-1/2 block rounded-[2px] bg-emerald-400 border-t border-emerald-200"
        style={{ width: 10, height: 10, marginLeft: -5, marginTop: -5, transform: 'translateZ(5px) rotateX(90deg)' }}
      />
      <span
        className="absolute left-1/2 top-1/2 block rounded-[2px] bg-emerald-500"
        style={{ width: 10, height: 10, marginLeft: -5, marginTop: -5, transform: 'translateZ(5px)' }}
      >
        <span className="absolute inset-y-0 left-1/2 -ml-[1.5px] w-[3px] bg-amber-400" />
      </span>
      <span
        className="absolute left-1/2 top-1/2 block rounded-[2px] bg-emerald-700"
        style={{ width: 10, height: 10, marginLeft: -5, marginTop: -5, transform: 'rotateY(90deg) translateZ(5px)' }}
      >
        <span className="absolute inset-y-0 left-1/2 -ml-[1.5px] w-[3px] bg-amber-500" />
      </span>
      <span
        className="absolute left-1/2 top-1/2 block rounded-[2px] bg-amber-300"
        style={{ width: 4, height: 7, marginLeft: -2, marginTop: -12, transform: 'translateZ(5px) rotate(-18deg)' }}
      />
      <span
        className="absolute left-1/2 top-1/2 block rounded-[2px] bg-amber-400"
        style={{ width: 4, height: 7, marginLeft: -2, marginTop: -12, transform: 'translateZ(5px) rotate(18deg)' }}
      />
    </span>
  </span>
);
