import React, { useEffect, useRef, useState } from 'react';
import type { GameModeId } from '../engine/gamesCatalog';
import { GAME_MODE_PORTRAIT_SPECS } from '../three/gameModePortraitSpec';
import { GameModeIcon } from './GameModeIcon';

interface GameModePortrait3DProps {
  modeId: GameModeId;
  sizeClassName?: string;
  iconClassName?: string;
  hovered?: boolean;
  reducedMotion?: boolean;
  className?: string;
  frameOverrideClassName?: string;
  hideHalo?: boolean;
  plainCat?: boolean;
  testId?: string;
}

type PortraitEngineModule = typeof import('../three/gameModePortraitEngine');

let cachedPortraitEnginePromise: Promise<PortraitEngineModule> | null = null;
let nextPortraitInstanceId = 1;

function loadPortraitEngine(): Promise<PortraitEngineModule> {
  if (!cachedPortraitEnginePromise) {
    cachedPortraitEnginePromise = import('../three/gameModePortraitEngine');
  }
  return cachedPortraitEnginePromise;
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

export const GameModePortrait3D: React.FC<GameModePortrait3DProps> = ({
  modeId,
  sizeClassName = 'w-16 h-16 rounded-2xl',
  iconClassName = 'w-7 h-7',
  hovered = false,
  reducedMotion = false,
  className = '',
  frameOverrideClassName,
  hideHalo = false,
  plainCat = false,
  testId,
}) => {
  const spec = GAME_MODE_PORTRAIT_SPECS[modeId];
  const systemReduced = useSystemReducedMotion();
  const effectiveReducedMotion = Boolean(reducedMotion || systemReduced);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const instanceIdRef = useRef<number | null>(null);
  if (instanceIdRef.current === null) {
    instanceIdRef.current = nextPortraitInstanceId++;
  }
  const instanceId = instanceIdRef.current;

  const poolRef = useRef<ReturnType<PortraitEngineModule['getSharedGameModePortraitPool']> | null>(
    null
  );
  const [ready, setReady] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const hoveredRef = useRef(hovered);
  hoveredRef.current = hovered;
  const reducedRef = useRef(effectiveReducedMotion);
  reducedRef.current = effectiveReducedMotion;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    let cancelled = false;
    let bootStarted = false;
    let unregister: (() => void) | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let bootObserver: IntersectionObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let currentVisible = true;

    const measureCssSize = () =>
      Math.max(48, Math.round(host.clientWidth || host.clientHeight || 64));

    const startPortrait = () => {
      if (bootStarted || cancelled) return;
      bootStarted = true;
      bootObserver?.disconnect();
      bootObserver = null;

      loadPortraitEngine()
        .then((mod) => {
          if (cancelled) return;
          const pool = mod.getSharedGameModePortraitPool();
          poolRef.current = pool;
          unregister = pool.register({
            id: instanceId,
            modeId,
            canvas,
            cssSize: measureCssSize(),
            hovered: hoveredRef.current,
            reducedMotion: reducedRef.current,
            visible: currentVisible,
            plainCat,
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
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const rect = host.getBoundingClientRect();
      const viewH = window.innerHeight || 900;
      if (rect.top <= viewH + 240 && rect.bottom >= -240) {
        startPortrait();
      } else {
        bootObserver = new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              startPortrait();
            }
          },
          { rootMargin: '240px' }
        );
        bootObserver.observe(host);
      }
    } else {
      startPortrait();
    }

    return () => {
      cancelled = true;
      bootObserver?.disconnect();
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      unregister?.();
      poolRef.current = null;
    };
  }, [instanceId, modeId, plainCat]);

  useEffect(() => {
    poolRef.current?.update(instanceId, {
      hovered,
      reducedMotion: effectiveReducedMotion,
    });
  }, [effectiveReducedMotion, hovered, instanceId]);

  return (
    <div
      ref={hostRef}
      data-testid={testId ?? `mode-portrait-3d-${modeId}`}
      data-portrait-ready={ready ? 'true' : 'false'}
      aria-hidden="true"
      className={`relative overflow-hidden flex items-center justify-center shrink-0 select-none ${
        frameOverrideClassName ?? spec.frameClassName
      } ${sizeClassName} ${className}`}
    >
      {/* Subtle studio halo ring behind portrait */}
      {!hideHalo && (
        <div
          className="pointer-events-none absolute inset-1.5 rounded-full bg-white/55 dark:bg-transparent blur-[1px]"
          aria-hidden="true"
        />
      )}

      {/* Fallback vector icon when WebGL is loading, disabled, or context is lost */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
          ready && !fallbackActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <GameModeIcon
          modeId={modeId}
          className={`${iconClassName} ${spec.fallbackIconClassName}`}
        />
      </div>

      <canvas
        ref={canvasRef}
        className={`relative z-10 w-full h-full block transition-transform duration-300 ${
          hovered && !effectiveReducedMotion ? 'scale-[1.06]' : 'scale-100'
        } ${ready && !fallbackActive ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
