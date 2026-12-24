import React, { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { SpeakingClubThemeId } from '../types/multiplayer';

interface MeowhubRoomPreview3DProps {
  themeId: SpeakingClubThemeId;
  title: string;
  subtitle: string;
  isDarkScene: boolean;
  hovered?: boolean;
  reducedMotion?: boolean;
  className?: string;
  testId?: string;
}

type RoomPreviewEngineModule = typeof import('../three/meowhubRoomPreviewEngine');

let cachedRoomPreviewEnginePromise: Promise<RoomPreviewEngineModule> | null = null;
let nextRoomPreviewInstanceId = 1;

function loadRoomPreviewEngine(): Promise<RoomPreviewEngineModule> {
  if (!cachedRoomPreviewEnginePromise) {
    cachedRoomPreviewEnginePromise = import('../three/meowhubRoomPreviewEngine');
  }
  return cachedRoomPreviewEnginePromise;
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

export const MeowhubRoomPreview3D: React.FC<MeowhubRoomPreview3DProps> = ({
  themeId,
  title,
  subtitle,
  isDarkScene,
  hovered = false,
  reducedMotion = false,
  className = '',
  testId,
}) => {
  const systemReduced = useSystemReducedMotion();
  const effectiveReducedMotion = Boolean(reducedMotion || systemReduced);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceIdRef = useRef<number | null>(null);
  if (instanceIdRef.current === null) {
    instanceIdRef.current = nextRoomPreviewInstanceId++;
  }
  const instanceId = instanceIdRef.current;

  const poolRef = useRef<ReturnType<
    RoomPreviewEngineModule['getSharedMeowhubRoomPreviewPool']
  > | null>(null);
  const [ready, setReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const visibleRef = useRef(true);
  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;
  const reducedRef = useRef(effectiveReducedMotion);
  reducedRef.current = effectiveReducedMotion;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let cancelled = false;
    let unregister: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;

    const measureCssDims = () => {
      const w = Math.max(220, Math.round(host.clientWidth || 384));
      const h = Math.max(124, Math.round(host.clientHeight || Math.round((w * 9) / 16)));
      return { w, h };
    };

    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const isVis = entries.some((entry) => entry.isIntersecting);
          visibleRef.current = isVis;
          poolRef.current?.update(instanceId, { visible: isVis });
        },
        { rootMargin: '120px' }
      );
      intersectionObserver.observe(host);
    }

    loadRoomPreviewEngine()
      .then((mod) => {
        if (cancelled) return;
        const pool = mod.getSharedMeowhubRoomPreviewPool();
        poolRef.current = pool;
        const { w, h } = measureCssDims();
        unregister = pool.register({
          id: instanceId,
          themeId,
          canvas,
          cssWidth: w,
          cssHeight: h,
          visible: visibleRef.current,
          hovered: hoveredRef.current,
          reducedMotion: reducedRef.current,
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
            const next = measureCssDims();
            pool.update(instanceId, { cssWidth: next.w, cssHeight: next.h });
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
  }, [instanceId, themeId]);

  useEffect(() => {
    poolRef.current?.update(instanceId, {
      hovered,
      reducedMotion: effectiveReducedMotion,
    });
  }, [effectiveReducedMotion, hovered, instanceId]);

  return (
    <div
      ref={hostRef}
      data-testid={testId ?? `meowhub-room-preview-${themeId}`}
      data-preview-ready={ready ? 'true' : 'false'}
      role="img"
      aria-label={`${title} 3D breakout room preview`}
      className={`relative w-full h-full overflow-hidden select-none ${className}`}
    >
      {/* Clean fallback when WebGL is initializing, disabled, or context is lost */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center p-5 text-center transition-opacity duration-300 ${
          isDarkScene
            ? 'bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-slate-100'
            : 'bg-gradient-to-b from-[#e8f5ef] via-[#f4faf7] to-[#e4f0ea] dark:from-[#1b252d] dark:via-[#161e24] dark:to-[#11171c] text-slate-800 dark:text-[var(--text-primary)]'
        } ${ready && !fallbackActive ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
        <MapPin
          className={`w-7 h-7 mb-1.5 ${
            isDarkScene ? 'text-amber-300' : 'text-emerald-600'
          }`}
          aria-hidden="true"
        />
        <span className="font-display text-sm font-bold">{title}</span>
        <span className="text-[11px] opacity-75 mt-0.5">{subtitle}</span>
      </div>

      <canvas
        ref={canvasRef}
        className={`relative z-10 w-full h-full block transition-all duration-300 ${
          hovered && !effectiveReducedMotion ? 'scale-[1.03]' : 'scale-100'
        } ${ready && !fallbackActive ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
