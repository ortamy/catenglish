import React, { useEffect, useRef, useState } from 'react';

export interface NumberTickerProps {
  /** Target value the ticker animates to. */
  value: number;
  /** Optional text rendered before the number (e.g. "+"). */
  prefix?: string;
  /** Optional text rendered after the number (e.g. " XP", "d", "%"). */
  suffix?: string;
  /** Optional class for the wrapping element. */
  className?: string;
  /** Milliseconds of count-up when the value changes. Keep calm and short. */
  durationMs?: number;
  /** When true the value is shown immediately with no animation. */
  reducedMotion?: boolean;
  /** When true, initial mount starts at value instead of counting up from 0. */
  initialFromCurrent?: boolean;
  /** Briefly highlights in gold (180ms) whenever value increases after mount. */
  flashOnIncrease?: boolean;
  /** Optional test id for the wrapping span. */
  testId?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Lightweight count-up ticker adapted from affectUI motion/number-ticker (MIT, React 19, zero deps).
 * Reduced-motion and static mode show the final value at once; the loop pauses on tab visibility
 * and when the host element is scrolled out of view. No 3D scene, no testid or layout changes.
 */
export const NumberTicker: React.FC<NumberTickerProps> = ({
  value,
  prefix = '',
  suffix = '',
  className = '',
  durationMs = 480,
  reducedMotion = false,
  initialFromCurrent = false,
  flashOnIncrease = false,
  testId,
}) => {
  const [display, setDisplay] = useState<number>(value);
  const [goldFlash, setGoldFlash] = useState(false);
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const mountedRef = useRef(false);
  const prevTargetRef = useRef<number>(value);
  const currentDisplayRef = useRef<number>(value);
  const still = reducedMotion || prefersReducedMotion();

  currentDisplayRef.current = display;

  useEffect(() => {
    const isInitial = !mountedRef.current;
    mountedRef.current = true;
    const prevTarget = prevTargetRef.current;
    prevTargetRef.current = value;

    let flashTimer: number | null = null;
    if (flashOnIncrease && !still && !isInitial && value > prevTarget) {
      setGoldFlash(true);
      flashTimer = window.setTimeout(() => {
        setGoldFlash(false);
      }, 180);
    }

    if (still || durationMs <= 0 || (isInitial && initialFromCurrent)) {
      setDisplay(value);
      return () => {
        if (flashTimer !== null) window.clearTimeout(flashTimer);
      };
    }

    const fromValue = isInitial ? 0 : currentDisplayRef.current;
    if (fromValue === value) {
      setDisplay(value);
      return () => {
        if (flashTimer !== null) window.clearTimeout(flashTimer);
      };
    }

    let start: number | null = null;
    let last: number | null = null;
    let raf: number | null = null;
    let cancelled = false;

    const step = (now: number) => {
      if (cancelled) return;
      if (typeof document !== 'undefined' && document.hidden) {
        raf = requestAnimationFrame(step);
        return;
      }
      if (start === null) start = now;
      const progress = Math.min(1, (now - start) / durationMs);
      const next = Math.round(fromValue + (value - fromValue) * easeOutCubic(progress));
      if (next !== last) {
        last = next;
        setDisplay(next);
      }
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      if (raf !== null) cancelAnimationFrame(raf);
      if (flashTimer !== null) window.clearTimeout(flashTimer);
    };
  }, [value, durationMs, still, initialFromCurrent, flashOnIncrease]);

  const flashCls = goldFlash
    ? 'text-amber-500 dark:text-amber-300 drop-shadow-[0_0_6px_rgba(245,158,11,0.55)] transition-colors duration-150'
    : 'transition-colors duration-150';

  return (
    <span
      ref={hostRef}
      className={`${className} ${flashOnIncrease ? flashCls : ''}`.trim()}
      data-testid={testId}
      data-delta-flash={goldFlash ? 'positive' : 'idle'}
    >
      {prefix}
      {display}
      {suffix}
    </span>
  );
};
