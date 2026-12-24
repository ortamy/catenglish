import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  dismissBannerUntilNextDay,
  getSafeBrowserStorage,
  isBannerHiddenForToday,
  PROMO_BANNER_AUTO_HIDE_MS,
} from '../engine/dashboardBannerEngine';

/**
 * Manages daily cooldown state for any promo/info banner using
 * `getSafeBrowserStorage` with transparent in-memory fallback.
 */
export function useDailyPromoBanner(bannerId: string) {
  const [visible, setVisible] = useState<boolean>(
    () => !isBannerHiddenForToday(bannerId, Date.now(), getSafeBrowserStorage('localStorage'))
  );

  const dismiss = useCallback(() => {
    setVisible(false);
    dismissBannerUntilNextDay(bannerId, Date.now(), getSafeBrowserStorage('localStorage'));
  }, [bannerId]);

  return { visible, dismiss };
}

interface PromoBannerStackProps {
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

/**
 * Unified top-of-page container for dismissible promo and info banners.
 */
export const PromoBannerStack: React.FC<PromoBannerStackProps> = ({
  children,
  className = '',
  testId = 'promo-banner-stack',
}) => {
  const items = React.Children.toArray(children).filter(Boolean);
  if (items.length === 0) return null;
  return (
    <div data-testid={testId} className={`w-full space-y-2.5 ${className}`}>
      {items}
    </div>
  );
};

interface PromoCountdownBarProps {
  bannerId: string;
  onComplete: () => void;
  durationMs?: number;
  reducedMotion?: boolean;
  trackClassName?: string;
  fillClassName?: string;
}

/**
 * Bottom progress bar that smoothly drains from 100% to 0% over 30s
 * and then triggers `onComplete` to hide the banner until tomorrow.
 * Pauses accumulation while the tab is hidden (`document.visibilityState === 'hidden'`).
 */
export const PromoCountdownBar: React.FC<PromoCountdownBarProps> = ({
  bannerId,
  onComplete,
  durationMs = PROMO_BANNER_AUTO_HIDE_MS,
  reducedMotion = false,
  trackClassName = 'bg-slate-200/70 dark:bg-white/10',
  fillClassName = 'bg-emerald-500 dark:bg-emerald-400',
}) => {
  const fillRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const safeDuration = Math.max(1000, durationMs);
    let cancelled = false;
    let finished = false;
    let elapsed = 0;
    let lastTick = performance.now();
    let rafId = 0;
    let timerId: number | undefined;

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      if (fillRef.current) {
        fillRef.current.style.transform = 'scaleX(0)';
      }
      onCompleteRef.current();
    };

    if (reducedMotion) {
      if (fillRef.current) {
        fillRef.current.style.transform = 'scaleX(1)';
      }
      timerId = window.setTimeout(finish, safeDuration);
      return () => {
        cancelled = true;
        if (timerId !== undefined) window.clearTimeout(timerId);
      };
    }

    const tick = (now: number) => {
      if (cancelled || finished) return;
      const dt = Math.max(0, Math.min(250, now - lastTick));
      lastTick = now;

      const isHidden =
        typeof document !== 'undefined' && document.visibilityState === 'hidden';
      if (!isHidden) {
        elapsed += dt;
        const ratio = Math.max(0, 1 - elapsed / safeDuration);
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${ratio})`;
        }
        if (elapsed >= safeDuration) {
          finish();
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (fillRef.current) {
      fillRef.current.style.transform = 'scaleX(1)';
    }
    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [durationMs, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-testid={`promo-banner-progress-${bannerId}`}
      className={`pointer-events-none absolute bottom-0 left-0 right-0 h-1 overflow-hidden rounded-b-2xl ${trackClassName}`}
    >
      <div
        ref={fillRef}
        className={`h-full w-full origin-left ${fillClassName}`}
        style={{ transform: 'scaleX(1)' }}
      />
    </div>
  );
};
