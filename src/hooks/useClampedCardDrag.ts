import React, { useCallback, useEffect, useRef, useState } from 'react';

interface DragOffset {
  x: number;
  y: number;
}

interface ActiveDragSession {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startOffsetX: number;
  startOffsetY: number;
  minDeltaX: number;
  maxDeltaX: number;
  minDeltaY: number;
  maxDeltaY: number;
}

interface UseClampedCardDragOptions {
  margin?: number;
  reclampKey?: string | number | boolean;
}

export function useClampedCardDrag(
  cardRef: React.RefObject<HTMLDivElement | null>,
  options: UseClampedCardDragOptions = {}
) {
  const margin = options.margin ?? 8;
  const reclampKey = options.reclampKey;

  const [offset, setOffset] = useState<DragOffset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const sessionRef = useRef<ActiveDragSession | null>(null);

  const clampIntoViewport = useCallback(() => {
    const el = cardRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let adjustX = 0;
    let adjustY = 0;

    if (rect.left < margin) {
      adjustX = margin - rect.left;
    } else if (rect.right > vw - margin) {
      adjustX = Math.max(margin - rect.left, vw - margin - rect.right);
    }

    if (rect.top < margin) {
      adjustY = margin - rect.top;
    } else if (rect.bottom > vh - margin) {
      adjustY = Math.max(margin - rect.top, vh - margin - rect.bottom);
    }

    if (Math.abs(adjustX) >= 1 || Math.abs(adjustY) >= 1) {
      setOffset((prev) => ({
        x: Math.round(prev.x + adjustX),
        y: Math.round(prev.y + adjustY),
      }));
    }
  }, [cardRef, margin]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raf = window.requestAnimationFrame(() => {
      if (offset.x !== 0 || offset.y !== 0) {
        clampIntoViewport();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [reclampKey, clampIntoViewport, offset.x, offset.y]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      if (offset.x !== 0 || offset.y !== 0) {
        clampIntoViewport();
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampIntoViewport, offset.x, offset.y]);

  const resetPosition = useCallback(() => {
    sessionRef.current = null;
    setIsDragging(false);
    setOffset({ x: 0, y: 0 });
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea, [data-no-drag="true"]')) {
        return;
      }

      const cardEl = cardRef.current;
      if (!cardEl || typeof window === 'undefined') return;

      const rect = cardEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const minDeltaX = margin - rect.left;
      const maxDeltaX = Math.max(minDeltaX, vw - margin - rect.right);
      const minDeltaY = margin - rect.top;
      const maxDeltaY = Math.max(minDeltaY, vh - margin - rect.bottom);

      sessionRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: offset.x,
        startOffsetY: offset.y,
        minDeltaX,
        maxDeltaX,
        minDeltaY,
        maxDeltaY,
      };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported in simulated environments
      }
      e.preventDefault();
      setIsDragging(true);
    },
    [cardRef, margin, offset.x, offset.y]
  );

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const session = sessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;

    const rawDx = e.clientX - session.startClientX;
    const rawDy = e.clientY - session.startClientY;

    const clampedDx = Math.min(session.maxDeltaX, Math.max(session.minDeltaX, rawDx));
    const clampedDy = Math.min(session.maxDeltaY, Math.max(session.minDeltaY, rawDy));

    setOffset({
      x: Math.round(session.startOffsetX + clampedDx),
      y: Math.round(session.startOffsetY + clampedDy),
    });
  }, []);

  const endDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const session = sessionRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    sessionRef.current = null;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  }, []);

  return {
    offset,
    isDragging,
    hasMoved: offset.x !== 0 || offset.y !== 0,
    resetPosition,
    dragHandleProps: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onDoubleClick: resetPosition,
    },
  };
}
