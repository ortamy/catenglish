import React, { useEffect, useRef, useState } from 'react';
import { Award, Lock } from 'lucide-react';

interface CatBadgeEmblemProps {
  badgeId: string;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  hovered?: boolean;
  interactive?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  testId?: string;
}

type BadgeMedallionModule = typeof import('../three/badgeMedallion3D');

let cachedBadgeMedallionPromise: Promise<BadgeMedallionModule> | null = null;
let nextBadgeEmblemInstanceId = 1;

function loadBadgeMedallion3D(): Promise<BadgeMedallionModule> {
  if (!cachedBadgeMedallionPromise) {
    cachedBadgeMedallionPromise = import('../three/badgeMedallion3D');
  }
  return cachedBadgeMedallionPromise;
}

const SIZE_CLASS_MAP: Record<NonNullable<CatBadgeEmblemProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-16 h-16',
  lg: 'w-20 h-20',
};

const DEFAULT_CSS_SIZE_MAP: Record<NonNullable<CatBadgeEmblemProps['size']>, number> = {
  sm: 36,
  md: 64,
  lg: 80,
};

const FALLBACK_ICON_CLASS_MAP: Record<NonNullable<CatBadgeEmblemProps['size']>, string> = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-7 h-7',
};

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

function clampPitch(value: number): number {
  return Math.max(-0.45, Math.min(0.55, value));
}

export const CatBadgeEmblem: React.FC<CatBadgeEmblemProps> = ({
  badgeId,
  unlocked,
  size = 'md',
  className = '',
  hovered = false,
  interactive,
  reducedMotion = false,
  staticSceneMode = false,
  testId,
}) => {
  const isInteractive = interactive ?? size === 'lg';
  const systemReduced = useSystemReducedMotion();
  const effectiveReducedMotion = Boolean(reducedMotion || systemReduced);

  const [localHovered, setLocalHovered] = useState(false);
  const effectiveHovered = Boolean(hovered || localHovered);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceIdRef = useRef<number | null>(null);
  if (instanceIdRef.current === null) {
    instanceIdRef.current = nextBadgeEmblemInstanceId++;
  }
  const instanceId = instanceIdRef.current;

  const poolRef = useRef<ReturnType<BadgeMedallionModule['getSharedBadgeMedallionPool']> | null>(
    null
  );
  const [ready, setReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const visibleRef = useRef<boolean>(typeof IntersectionObserver === 'undefined');
  const hoveredRef = useRef(effectiveHovered);
  hoveredRef.current = effectiveHovered;
  const reducedRef = useRef(effectiveReducedMotion);
  reducedRef.current = effectiveReducedMotion;
  const interactiveRef = useRef(isInteractive);
  interactiveRef.current = isInteractive;
  const unlockedRef = useRef(unlocked);
  unlockedRef.current = unlocked;
  const badgeIdRef = useRef(badgeId);
  badgeIdRef.current = badgeId;

  const dragStateRef = useRef<{
    active: boolean;
    lastX: number;
    lastY: number;
    yawOffset: number;
    pitchOffset: number;
  }>({
    active: false,
    lastX: 0,
    lastY: 0,
    yawOffset: 0,
    pitchOffset: 0,
  });

  // Reset user inspection orbit when switching spotlight badge
  useEffect(() => {
    dragStateRef.current.yawOffset = 0;
    dragStateRef.current.pitchOffset = 0;
    poolRef.current?.update(instanceId, {
      badgeId,
      unlocked,
      yawOffset: 0,
      pitchOffset: 0,
    });
  }, [badgeId, instanceId, unlocked]);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas || staticSceneMode) {
      setReady(false);
      return;
    }

    let cancelled = false;
    let unregister: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    const measureCssSize = () =>
      Math.max(
        36,
        Math.round(host.clientWidth || host.clientHeight || DEFAULT_CSS_SIZE_MAP[size])
      );

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          const isVisible = Boolean(entry?.isIntersecting);
          visibleRef.current = isVisible;
          poolRef.current?.update(instanceId, { visible: isVisible });
        },
        { rootMargin: '120px' }
      );
      intersectionObserver.observe(host);
    } else {
      visibleRef.current = true;
    }

    loadBadgeMedallion3D()
      .then((mod) => {
        if (cancelled) return;
        const pool = mod.getSharedBadgeMedallionPool();
        poolRef.current = pool;
        unregister = pool.register({
          id: instanceId,
          badgeId: badgeIdRef.current,
          unlocked: unlockedRef.current,
          size,
          canvas,
          cssSize: measureCssSize(),
          visible: visibleRef.current,
          hovered: hoveredRef.current,
          interactive: interactiveRef.current,
          yawOffset: dragStateRef.current.yawOffset,
          pitchOffset: dragStateRef.current.pitchOffset,
          reducedMotion: reducedRef.current,
          staticSceneMode: false,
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
  }, [instanceId, size, staticSceneMode]);

  useEffect(() => {
    poolRef.current?.update(instanceId, {
      badgeId,
      unlocked,
      size,
      hovered: effectiveHovered,
      interactive: isInteractive,
      reducedMotion: effectiveReducedMotion,
      staticSceneMode,
    });
  }, [
    badgeId,
    effectiveHovered,
    effectiveReducedMotion,
    instanceId,
    isInteractive,
    size,
    staticSceneMode,
    unlocked,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isInteractive || staticSceneMode || fallbackActive) return;
    dragStateRef.current.active = true;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events in tests
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isInteractive || !dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.lastX;
    const dy = e.clientY - dragStateRef.current.lastY;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    dragStateRef.current.yawOffset += dx * 0.02;
    dragStateRef.current.pitchOffset = clampPitch(
      dragStateRef.current.pitchOffset + dy * 0.012
    );
    poolRef.current?.update(instanceId, {
      yawOffset: dragStateRef.current.yawOffset,
      pitchOffset: dragStateRef.current.pitchOffset,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic pointer events
    }
  };

  const handleDoubleClick = () => {
    if (!isInteractive) return;
    dragStateRef.current.yawOffset = 0;
    dragStateRef.current.pitchOffset = 0;
    poolRef.current?.update(instanceId, { yawOffset: 0, pitchOffset: 0 });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isInteractive || staticSceneMode || fallbackActive) return;
    let handled = true;
    if (e.key === 'ArrowLeft') {
      dragStateRef.current.yawOffset -= 0.28;
    } else if (e.key === 'ArrowRight') {
      dragStateRef.current.yawOffset += 0.28;
    } else if (e.key === 'ArrowUp') {
      dragStateRef.current.pitchOffset = clampPitch(dragStateRef.current.pitchOffset - 0.12);
    } else if (e.key === 'ArrowDown') {
      dragStateRef.current.pitchOffset = clampPitch(dragStateRef.current.pitchOffset + 0.12);
    } else {
      handled = false;
    }
    if (handled) {
      e.preventDefault();
      poolRef.current?.update(instanceId, {
        yawOffset: dragStateRef.current.yawOffset,
        pitchOffset: dragStateRef.current.pitchOffset,
      });
    }
  };

  const showCanvas = ready && !fallbackActive && !staticSceneMode;
  const FallbackIcon = unlocked ? Award : Lock;

  return (
    <div
      ref={hostRef}
      data-testid={testId}
      data-badge-id={badgeId}
      data-badge-ready={showCanvas ? 'true' : 'false'}
      onMouseEnter={() => setLocalHovered(true)}
      onMouseLeave={() => setLocalHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      tabIndex={isInteractive ? 0 : undefined}
      role={isInteractive ? 'img' : undefined}
      aria-label={
        isInteractive
          ? `Interactive 3D cat medallion for ${badgeId}. Drag or use arrow keys to rotate.`
          : undefined
      }
      aria-hidden={isInteractive ? undefined : true}
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full overflow-hidden select-none transition-transform duration-200 ${
        SIZE_CLASS_MAP[size]
      } ${
        unlocked
          ? 'bg-gradient-to-br from-emerald-50 dark:from-emerald-950/50 via-teal-50/90 to-amber-50/85 ring-1 ring-inset ring-emerald-500/15'
          : 'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800 shadow-inner'
      } ${
        isInteractive
          ? 'cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 touch-none'
          : ''
      } ${className}`}
    >
      {/* Metallic CSS + Lucide medallion shell visible while WebGL renders or in Static Scene Mode */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 rounded-full flex items-center justify-center transition-opacity duration-200 ${
          unlocked
            ? 'bg-gradient-to-br from-emerald-50 dark:from-emerald-950/50 via-amber-50 to-emerald-100 dark:to-emerald-900/55 text-emerald-700 dark:text-emerald-400'
            : 'bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800 text-slate-200'
        } ${showCanvas ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        <FallbackIcon className={FALLBACK_ICON_CLASS_MAP[size]} />
      </div>

      <canvas
        ref={canvasRef}
        className={`relative z-10 w-full h-full block rounded-full overflow-hidden transition-transform duration-200 ${
          effectiveHovered && !effectiveReducedMotion && !isInteractive ? 'scale-[1.06]' : 'scale-100'
        } ${showCanvas ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
