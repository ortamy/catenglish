import React, { useEffect, useRef, useState } from 'react';
import type { ChestCatController as ChestCatControllerType } from '../three/chestCat3D';

type ChestCatModule = typeof import('../three/chestCat3D');

let cachedModule: Promise<ChestCatModule> | null = null;

function loadChestCatEngine(): Promise<ChestCatModule> {
  if (!cachedModule) {
    cachedModule = import('../three/chestCat3D');
  }
  return cachedModule;
}

interface ChestCatHero3DProps {
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  className?: string;
  /** Accessible description; the cat is decorative unless a parent gives it meaning. */
  ariaLabel?: string;
  testId?: string;
}

/**
 * Static fallback shown only when WebGL is unavailable: a flat CSS treasure chest,
 * never a 2D SVG cat. Real rendering uses the canonical 3D cat rig + 3D chest.
 */
const CssFallbackChest: React.FC = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 flex items-center justify-center pointer-events-none"
  >
    <div className="relative w-20 h-16">
      <div className="absolute left-0 right-0 top-1 h-7 rounded-t-full bg-amber-500 border-2 border-amber-700" />
      <div className="absolute left-1/2 top-0 -translate-x-1/2 w-3 h-8 bg-emerald-300 rounded-b" />
      <div className="absolute left-0 right-0 bottom-0 h-9 rounded-b-lg bg-amber-600 border-2 border-amber-800" />
      <div className="absolute left-1/2 top-[26px] -translate-x-1/2 w-4 h-4 rounded-full bg-yellow-300 border-2 border-amber-900" />
    </div>
  </div>
);

export const ChestCatHero3D: React.FC<ChestCatHero3DProps> = ({
  reducedMotion = false,
  staticSceneMode = false,
  className = '',
  ariaLabel,
  testId = 'invite-chest-cat-3d',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<ChestCatControllerType | null>(null);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);

  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const staticRef = useRef(staticSceneMode);
  staticRef.current = staticSceneMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let intersectionObserver: IntersectionObserver | null = null;

    loadChestCatEngine()
      .then((mod) => {
        if (cancelled) return;
        const controller = new mod.ChestCatController();
        controllerRef.current = controller;
        controller.attach({
          canvas,
          onReady: () => {
            if (!cancelled) {
              setFallback(false);
              setReady(true);
            }
          },
          onContextLost: () => {
            if (!cancelled) {
              setReady(false);
              setFallback(true);
            }
          },
        });
        controller.setOptions({
          reducedMotion: reducedRef.current,
          staticSceneMode: staticRef.current,
        });
        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const first = entries[0];
              if (!first) return;
              controller.setVisible(first.isIntersecting);
            },
            { rootMargin: '120px' }
          );
          intersectionObserver.observe(canvas);
        }
      })
      .catch(() => {
        if (!cancelled) setFallback(true);
      });

    return () => {
      cancelled = true;
      intersectionObserver?.disconnect();
      controllerRef.current?.detach();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setOptions({ reducedMotion, staticSceneMode });
  }, [reducedMotion, staticSceneMode]);

  const decorative = !ariaLabel;

  return (
    <div
      data-testid={testId}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-static-scene={staticSceneMode ? 'true' : 'false'}
      role={decorative ? undefined : 'img'}
      aria-label={ariaLabel}
      aria-hidden={decorative ? true : undefined}
      className={`relative w-full h-full overflow-hidden rounded-2xl border border-emerald-200/80 dark:border-emerald-800/70 bg-[#e6efea] dark:bg-[var(--stage-backdrop)] select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        data-testid={`${testId}-canvas`}
        aria-hidden="true"
        className={`block w-full h-full pointer-events-none transition-opacity duration-300 ${
          ready && !fallback ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {fallback && <CssFallbackChest />}
    </div>
  );
};
