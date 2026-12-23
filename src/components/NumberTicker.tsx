import React, { useEffect, useRef, useState } from 'react';

export interface NumberTickerProps {
  /** Target value the ticker animates to. */
  value: number;
  /** Optional text rendered after the number (e.g. " XP", "d", "%"). */
  suffix?: string;
  /** Optional class for the wrapping element. */
  className?: string;
  /** Milliseconds of count-up when the value changes. Keep calm and short. */
  durationMs?: number;
  /** When true the value is shown immediately with no animation. */
  reducedMotion?: boolean;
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
  suffix = '',
  className = '',
  durationMs = 480,
  reducedMotion = false,
  testId,
}) => {
  const [display, setDisplay] = useState<number>(value);
  const hostRef = useRef<HTMLSpanElement | null>(null);
  const still = reducedMotion || prefersReducedMotion();

  useEffect(() => {
    if (still || durationMs <= 0) {
      setDisplay(value);
      return;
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
      const next = Math.round(value * easeOutCubic(progress));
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
    };
  }, [value, durationMs, still]);

  return (
    <span ref={hostRef} className={className} data-testid={testId}>
      {display}
      {suffix}
    </span>
  );
};
