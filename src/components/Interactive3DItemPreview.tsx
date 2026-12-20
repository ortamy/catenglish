import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { CatPersonaId } from '../types/learning';
import {
  enqueueInitialShopPreviewRender,
  getDefaultShopPreviewPose,
  sharedShopInteractive3DPool,
  type ShopPreviewDescriptor,
} from '../three/shopInteractive3D';

interface Interactive3DItemPreviewProps {
  descriptor: ShopPreviewDescriptor;
  persona?: CatPersonaId;
  accentHex: string;
  fallbackEmoji?: string;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  testId?: string;
  fallbackTestId?: string;
  ariaLabel: string;
  className?: string;
}

const MIN_PITCH = -0.55;
const MAX_PITCH = 0.72;

export const Interactive3DItemPreview: React.FC<Interactive3DItemPreviewProps> = ({
  descriptor,
  persona = 'classic',
  accentHex,
  fallbackEmoji,
  reducedMotion = false,
  staticSceneMode = false,
  testId,
  fallbackTestId,
  ariaLabel,
  className = '',
}) => {
  const defaults = getDefaultShopPreviewPose(descriptor);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef<number>(defaults.yaw);
  const pitchRef = useRef<number>(defaults.pitch);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startYaw: number;
    startPitch: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startYaw: defaults.yaw,
    startPitch: defaults.pitch,
    moved: false,
  });
  const dragRafRef = useRef<number | null>(null);
  const isVisibleRef = useRef(false);

  const [renderedOk, setRenderedOk] = useState<boolean>(true);
  const [hasInteracted, setHasInteracted] = useState(false);

  const drawFrameNow = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ok = sharedShopInteractive3DPool.renderToCanvas(
      descriptor,
      yawRef.current,
      pitchRef.current,
      canvas,
      persona
    );
    setRenderedOk(ok);
  }, [descriptor.kind, descriptor.id, persona]);

  const scheduleRedraw = useCallback(() => {
    if (dragRafRef.current !== null) return;
    dragRafRef.current = window.requestAnimationFrame(() => {
      dragRafRef.current = null;
      drawFrameNow();
    });
  }, [drawFrameNow]);

  // Reset pose & retain shared WebGL pool while mounted
  useEffect(() => {
    sharedShopInteractive3DPool.retain();
    return () => {
      sharedShopInteractive3DPool.release();
      if (dragRafRef.current !== null) {
        window.cancelAnimationFrame(dragRafRef.current);
        dragRafRef.current = null;
      }
    };
  }, []);

  // Re-render when descriptor, persona, or visibility triggers
  useEffect(() => {
    const nextDefaults = getDefaultShopPreviewPose(descriptor);
    yawRef.current = nextDefaults.yaw;
    pitchRef.current = nextDefaults.pitch;
    setHasInteracted(false);

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelQueue: (() => void) | null = null;
    if (typeof IntersectionObserver === 'undefined') {
      isVisibleRef.current = true;
      cancelQueue = enqueueInitialShopPreviewRender(drawFrameNow);
      return () => cancelQueue?.();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            isVisibleRef.current = true;
            cancelQueue?.();
            cancelQueue = enqueueInitialShopPreviewRender(drawFrameNow);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '140px' }
    );
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      cancelQueue?.();
    };
  }, [descriptor.kind, descriptor.id, persona, drawFrameNow]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startYaw: yawRef.current,
      startPitch: pitchRef.current,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event environments
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    st.moved = true;
    if (!hasInteracted) setHasInteracted(true);
    yawRef.current = st.startYaw + dx * 0.018;
    pitchRef.current = Math.max(MIN_PITCH, Math.min(MAX_PITCH, st.startPitch + dy * 0.012));
    scheduleRedraw();
  };

  const endDrag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = dragRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    st.pointerId = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      yawRef.current -= 0.32;
      setHasInteracted(true);
      scheduleRedraw();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      yawRef.current += 0.32;
      setHasInteracted(true);
      scheduleRedraw();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      pitchRef.current = Math.max(MIN_PITCH, pitchRef.current - 0.16);
      setHasInteracted(true);
      scheduleRedraw();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      pitchRef.current = Math.min(MAX_PITCH, pitchRef.current + 0.16);
      setHasInteracted(true);
      scheduleRedraw();
    }
  };

  const handleDoubleClick = () => {
    const nextDefaults = getDefaultShopPreviewPose(descriptor);
    yawRef.current = nextDefaults.yaw;
    pitchRef.current = nextDefaults.pitch;
    setHasInteracted(false);
    scheduleRedraw();
  };

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none ${className}`}
      onMouseEnter={() => {
        if (!reducedMotion && !staticSceneMode && !dragRef.current.active && !hasInteracted) {
          yawRef.current = defaults.yaw + 0.28;
          scheduleRedraw();
        }
      }}
      onMouseLeave={() => {
        if (!reducedMotion && !staticSceneMode && !dragRef.current.active && !hasInteracted) {
          yawRef.current = defaults.yaw;
          scheduleRedraw();
        }
      }}
    >
      {renderedOk ? (
        <>
          <canvas
            ref={canvasRef}
            width={260}
            height={200}
            tabIndex={0}
            role="img"
            aria-label={ariaLabel}
            data-testid={testId}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={handleKeyDown}
            onDoubleClick={handleDoubleClick}
            style={{ touchAction: 'pan-y' }}
            className="w-full h-full object-contain cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
          />
          {!hasInteracted && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 left-2 px-1.5 py-0.5 rounded-md bg-white/85 dark:bg-[var(--surface-card-alpha)] border border-slate-200/80 dark:border-[var(--border-hairline)] text-[10px] font-semibold text-slate-600 dark:text-[var(--text-muted)] inline-flex items-center gap-1"
            >
              <MoveHorizontal className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
              360°
            </span>
          )}
        </>
      ) : (
        <div
          data-testid={fallbackTestId}
          className="flex flex-col items-center justify-center gap-1.5"
        >
          <span
            className="w-11 h-11 rounded-xl border-2 border-white shadow-sm flex items-center justify-center text-xl"
            style={{ backgroundColor: accentHex }}
          >
            {fallbackEmoji ?? ''}
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-[var(--text-muted)]">3D Model</span>
        </div>
      )}
    </div>
  );
};
