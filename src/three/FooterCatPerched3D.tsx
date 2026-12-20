import React, { useCallback, useEffect, useRef, useState } from 'react';
import type * as THREE from 'three';
import {
  canStartFooterBorderRun,
  canTriggerFooterChase,
  clearFooterAwayUntilMs,
  computeFooterAwayUntilMs,
  evaluateFooterBorderRun,
  evaluateFooterChase,
  FOOTER_BORDER_RUN_DURATION_MS,
  FOOTER_BORDER_RUN_JITTER_MS,
  FOOTER_BORDER_RUN_MIN_DELAY_MS,
  FOOTER_CHASE_AWAY_DURATION_MS,
  FOOTER_CHASE_DURATION_MS,
  FOOTER_RETURN_DURATION_MS,
  FOOTER_SEASONAL_OUTFITS,
  type FooterMascotPhase,
  getRemainingFooterAwayMs,
  readFooterAwayUntilMs,
  resolveFooterEasterEggSeason,
  writeFooterAwayUntilMs,
} from '../engine/footerMascotSeasonalEngine';
import type { SeasonId } from '../engine/seasonalThemeEngine';

interface FooterCatPerched3DProps {
  brandActive?: boolean;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  buttonAriaLabel?: string;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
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

function useSmallViewport(): boolean {
  const [isSmall, setIsSmall] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 639px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e: MediaQueryListEvent) => setIsSmall(e.matches);
    setIsSmall(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isSmall;
}

interface StaticIllustrationProps {
  season: SeasonId;
  mouseLayerRef?: React.RefObject<SVGGElement | null>;
}

/**
 * Crisp static SVG fallback used on mobile (<640px), when prefers-reduced-motion
 * or staticSceneMode is active, and seamlessly beneath WebGL while loading.
 * Always depicts BOTH the cat and mouse dressed for the calendar season.
 */
const FooterCatStaticIllustration: React.FC<StaticIllustrationProps> = ({
  season,
  mouseLayerRef,
}) => (
  <svg
    viewBox="0 0 216 132"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="w-full h-full block select-none overflow-visible"
  >
    {/* Tail curving gracefully behind */}
    <path
      d="M52 104 C30 98, 22 76, 31 58 C36 47, 45 45, 48 53"
      stroke="#253248"
      strokeWidth="9.5"
      strokeLinecap="round"
    />

    {/* Seated pear-shaped body resting on y=110 border line */}
    <path
      d="M50 110 C50 84, 58 66, 77 66 C96 66, 104 84, 104 110 Z"
      fill="#FFFBF5"
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />

    {/* Autumn Umbrella (behind/held by left paw) */}
    {season === 'autumn' && (
      <g data-testid="footer-svg-autumn-umbrella">
        {/* Shaft & J-hook wooden handle */}
        <path
          d="M58 98 L45 20"
          stroke="#7C2D12"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M58 98 C59 105, 53 107, 50 103"
          stroke="#78350F"
          strokeWidth="3.2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Canopy dome */}
        <path
          d="M12 31 C22 10, 62 5, 78 21 C68 20, 58 22, 47 24 C36 26, 24 28, 12 31 Z"
          fill="#D97706"
          stroke="#7C2D12"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Ribbed warm highlight panel & brass tip */}
        <path
          d="M34 26 C38 14, 46 11, 56 22"
          fill="#FBBF24"
          opacity="0.7"
        />
        <path d="M44 13 L43 8" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    )}

    {/* Left resting paw on the border (or holding umbrella handle in autumn) */}
    <ellipse
      cx={season === 'autumn' ? 58 : 62}
      cy={season === 'autumn' ? 100 : 108}
      rx="8.5"
      ry="5.3"
      fill="#FFFBF5"
      stroke="#0F172A"
      strokeWidth="2"
    />

    {/* Right paw draped OVER the top border line (y=110 down to y=126) */}
    <path
      d="M89 88 C95 95, 97 110, 96 121 C96 126, 85 126, 84 120 C83 111, 83 97, 81 90"
      fill="#FFFBF5"
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M88 122 L88 124 M92 122 L92 124"
      stroke="#64748B"
      strokeWidth="1.2"
      strokeLinecap="round"
    />

    {/* Cat Neck Seasonal Accessories */}
    {season === 'winter' && (
      <g>
        <rect
          x="59"
          y="65"
          width="36"
          height="10"
          rx="5"
          fill="#DC2626"
          stroke="#0F172A"
          strokeWidth="1.7"
        />
        <path
          d="M82 73 L90 91 L80 93 L74 75 Z"
          fill="#DC2626"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <line x1="78" y1="86" x2="88" y2="84" stroke="#FEF3C7" strokeWidth="2.4" />
      </g>
    )}
    {season === 'spring' && (
      <g>
        <path d="M77 70 L66 65 L66 75 Z" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.5" />
        <path d="M77 70 L88 65 L88 75 Z" fill="#6ED3A7" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="77" cy="70" r="3.6" fill="#F472B6" stroke="#0F172A" strokeWidth="1.5" />
      </g>
    )}
    {season === 'summer' && (
      <g>
        <path
          d="M61 67 L93 67 L77 83 Z"
          fill="#14B8A6"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>
    )}
    {season === 'autumn' && (
      <g>
        <rect
          x="59"
          y="65"
          width="36"
          height="10"
          rx="5"
          fill="#EA580C"
          stroke="#0F172A"
          strokeWidth="1.7"
        />
        <path
          d="M82 73 L91 92 L80 94 L73 75 Z"
          fill="#EA580C"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <line x1="78" y1="87" x2="88" y2="85" stroke="#FBBF24" strokeWidth="2.4" />
      </g>
    )}

    {/* Head */}
    <g>
      {/* Ears */}
      <path
        d="M53 45 L49 23 L66 35 Z"
        fill="#FFFBF5"
        stroke="#0F172A"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M54 41 L52 28 L62 36 Z" fill="#F6B8C4" />
      <path
        d="M101 45 L105 23 L88 35 Z"
        fill="#253248"
        stroke="#0F172A"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M100 41 L102 28 L92 36 Z" fill="#F6B8C4" opacity="0.82" />
      {/* Cranium */}
      <ellipse
        cx="77"
        cy="49"
        rx="25"
        ry="20.5"
        fill="#FFFBF5"
        stroke="#0F172A"
        strokeWidth="2.2"
      />
      {/* Signature navy patch on right ear/temple */}
      <path
        d="M80 29 C91 31, 99 38, 101 47 C93 48, 84 43, 80 35 Z"
        fill="#253248"
      />

      {/* Eyes with catchlight OR summer shades */}
      {season === 'summer' ? (
        <g>
          <rect x="57" y="43" width="16" height="10" rx="3" fill="#0F172A" />
          <rect x="81" y="43" width="16" height="10" rx="3" fill="#0F172A" />
          <line x1="73" y1="47" x2="81" y2="47" stroke="#0F172A" strokeWidth="2.2" />
          <line x1="60" y1="46" x2="66" y2="46" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
          <line x1="84" y1="46" x2="90" y2="46" stroke="#38BDF8" strokeWidth="1.2" opacity="0.7" />
        </g>
      ) : (
        <g>
          <circle cx="67.5" cy="48.5" r="2.7" fill="#0F172A" />
          <circle cx="68.3" cy="47.4" r="0.9" fill="#FFFFFF" />
          <circle cx="86.5" cy="48.5" r="2.7" fill="#0F172A" />
          <circle cx="87.3" cy="47.4" r="0.9" fill="#FFFFFF" />
        </g>
      )}

      {/* Nose & Smile */}
      <polygon points="75,52.5 79,52.5 77,55" fill="#253248" />
      <path
        d="M72.5 56.5 Q74.8 59 77 56.2 Q79.2 59 81.5 56.5"
        stroke="#0F172A"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Whiskers */}
      <path
        d="M47 49 L56 50 M46 53 L56 52.5 M107 49 L98 50 M108 53 L98 52.5"
        stroke="#334155"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Cat Headwear by Season */}
      {season === 'winter' && (
        <g>
          <path
            d="M60 32 C61 17, 93 17, 94 32 Z"
            fill="#38BDF8"
            stroke="#0F172A"
            strokeWidth="1.8"
          />
          <rect
            x="58"
            y="29"
            width="38"
            height="6.5"
            rx="3.2"
            fill="#DC2626"
            stroke="#0F172A"
            strokeWidth="1.6"
          />
          <circle cx="77" cy="17" r="5" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}
      {season === 'spring' && (
        <g>
          <path
            d="M60 33 Q77 27 94 33"
            stroke="#6ED3A7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="64" cy="31" r="4" fill="#F9A8D4" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="64" cy="31" r="1.4" fill="#FACC15" />
          <circle cx="77" cy="29" r="4.4" fill="#F472B6" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="77" cy="29" r="1.6" fill="#FACC15" />
          <circle cx="90" cy="31" r="4" fill="#F9A8D4" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="90" cy="31" r="1.4" fill="#FACC15" />
        </g>
      )}
      {season === 'summer' && (
        <g>
          <ellipse
            cx="77"
            cy="31"
            rx="27"
            ry="5"
            fill="#F3D08A"
            stroke="#92400E"
            strokeWidth="1.6"
          />
          <path
            d="M63 30 L66 19 C67 17, 87 17, 88 19 L91 30 Z"
            fill="#F3D08A"
            stroke="#92400E"
            strokeWidth="1.6"
          />
          <rect x="64" y="26" width="26" height="3.5" fill="#14B8A6" />
        </g>
      )}
    </g>

    {/* Tiny Mouse perched nearby on the mint border (x≈148..178, y=110) — ALWAYS dressed seasonally */}
    <g ref={mouseLayerRef} data-testid="footer-svg-mouse">
      <path
        d="M170 107 C181 106, 189 99, 194 103 C198 106, 194 111, 188 110"
        stroke="#FDA4AF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <ellipse
        cx="158"
        cy="103"
        rx="13"
        ry="7.5"
        fill="#CBD5E1"
        stroke="#334155"
        strokeWidth="1.8"
      />
      <circle cx="151" cy="96" r="4.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
      <circle cx="151" cy="96" r="2.2" fill="#F9A8D4" />
      <circle cx="158" cy="95" r="4.5" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
      <circle cx="158" cy="95" r="2.2" fill="#F9A8D4" />
      {season === 'summer' ? (
        <rect x="145.5" y="100" width="7" height="3.2" rx="1" fill="#0F172A" />
      ) : (
        <circle cx="148.5" cy="102" r="1.4" fill="#0F172A" />
      )}
      <circle cx="144.8" cy="104.2" r="2" fill="#F472B6" />

      {/* Mouse Seasonal Outfits */}
      {season === 'winter' && (
        <g>
          <path d="M148 96 C150 88, 159 88, 161 96 Z" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.1" />
          <rect x="147.5" y="94.5" width="14" height="2.6" rx="1.2" fill="#DC2626" />
          <circle cx="154.5" cy="88.5" r="2.2" fill="#FEF3C7" stroke="#0F172A" strokeWidth="0.9" />
          <path d="M149 106 L156 108 L153 111 Z" fill="#DC2626" stroke="#0F172A" strokeWidth="0.9" />
        </g>
      )}
      {season === 'spring' && (
        <g>
          <ellipse cx="154.5" cy="94.5" rx="6" ry="2.4" fill="#F9A8D4" stroke="#0F172A" strokeWidth="1" />
          <circle cx="154.5" cy="93.5" r="1.4" fill="#FACC15" />
          <path d="M149.5 106 L155 108 L152 110.5 Z" fill="#6ED3A7" stroke="#0F172A" strokeWidth="0.9" />
        </g>
      )}
      {season === 'summer' && (
        <g>
          <ellipse cx="154.5" cy="94.5" rx="7.5" ry="2" fill="#F3D08A" stroke="#92400E" strokeWidth="1" />
          <path d="M150 94 L151.5 89.5 L157.5 89.5 L159 94 Z" fill="#F3D08A" stroke="#92400E" strokeWidth="1" />
        </g>
      )}
      {season === 'autumn' && (
        <g>
          <path
            d="M148 96 C150 88, 159 88, 161 96 Z"
            fill="#78350F"
            stroke="#0F172A"
            strokeWidth="1.1"
          />
          <line x1="154.5" y1="89" x2="155.8" y2="86" stroke="#451A03" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M149 106 L156 108 L153 111 Z" fill="#EA580C" stroke="#0F172A" strokeWidth="0.9" />
        </g>
      )}
    </g>
  </svg>
);

export const FooterCatPerched3D: React.FC<FooterCatPerched3DProps> = ({
  brandActive = false,
  reducedMotion = false,
  staticSceneMode = false,
  buttonAriaLabel = 'Play with the seasonal cat and mouse',
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const svgMouseRef = useRef<SVGGElement | null>(null);

  const systemReduced = useSystemReducedMotion();
  const isSmallScreen = useSmallViewport();

  const effectiveReduced = Boolean(reducedMotion || systemReduced);
  const shouldUseStatic = Boolean(staticSceneMode || effectiveReduced || isSmallScreen);

  // Pure calendar-driven season — completely independent of user preference settings
  const [season, setSeason] = useState<SeasonId>(() => resolveFooterEasterEggSeason());

  // Initialize away state cleanly from sessionStorage if the pair exited within the last 5 minutes
  const [phase, setPhase] = useState<FooterMascotPhase>(() => {
    const awayUntil = readFooterAwayUntilMs();
    return awayUntil !== null ? 'away' : 'idle';
  });

  const brandActiveRef = useRef(brandActive);
  brandActiveRef.current = brandActive;
  const reducedRef = useRef(effectiveReduced);
  reducedRef.current = effectiveReduced;
  const seasonRef = useRef(season);
  seasonRef.current = season;

  const phaseRef = useRef<FooterMascotPhase>(phase);
  phaseRef.current = phase;
  const phaseStartMsRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );
  const exitDistancePxRef = useRef<number>(900);
  const chaseProgressRef = useRef<number>(0);
  const borderRunProgressRef = useRef<number>(0);
  const chaseLockRef = useRef<boolean>(false);

  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const syncAwayTimerRef = useRef<number>(0);
  const returnTimerRef = useRef<number>(0);
  const borderRunScheduleRef = useRef<number>(0);
  const seasonalRigRef = useRef<{ setSeason: (s: SeasonId) => void } | null>(null);

  const clearTimers = useCallback(() => {
    if (syncAwayTimerRef.current) {
      window.clearTimeout(syncAwayTimerRef.current);
      syncAwayTimerRef.current = 0;
    }
    if (returnTimerRef.current) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = 0;
    }
    if (borderRunScheduleRef.current) {
      window.clearTimeout(borderRunScheduleRef.current);
      borderRunScheduleRef.current = 0;
    }
  }, []);

  const beginReturnFromAway = useCallback(() => {
    clearFooterAwayUntilMs();
    chaseLockRef.current = false;
    phaseStartMsRef.current = performance.now();
    phaseRef.current = 'returning';
    setPhase('returning');

    if (returnTimerRef.current) {
      window.clearTimeout(returnTimerRef.current);
    }
    const settleDelay = reducedRef.current ? 320 : FOOTER_RETURN_DURATION_MS;
    returnTimerRef.current = window.setTimeout(() => {
      returnTimerRef.current = 0;
      phaseRef.current = 'idle';
      setPhase('idle');
      if (trackRef.current) {
        trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        trackRef.current.style.opacity = '1';
      }
      if (svgMouseRef.current) {
        svgMouseRef.current.removeAttribute('transform');
      }
    }, settleDelay);
  }, []);

  const scheduleReturnAfterMs = useCallback(
    (delayMs: number) => {
      if (syncAwayTimerRef.current) {
        window.clearTimeout(syncAwayTimerRef.current);
      }
      syncAwayTimerRef.current = window.setTimeout(() => {
        syncAwayTimerRef.current = 0;
        beginReturnFromAway();
      }, Math.max(0, delayMs));
    },
    [beginReturnFromAway]
  );

  // Keep calendar season fresh when tab returns to focus across midnight / season rollover
  useEffect(() => {
    const refreshCalendarSeason = () => {
      const next = resolveFooterEasterEggSeason(new Date());
      if (next !== seasonRef.current) {
        seasonRef.current = next;
        setSeason(next);
        seasonalRigRef.current?.setSeason(next);
      }
    };
    window.addEventListener('focus', refreshCalendarSeason);
    document.addEventListener('visibilitychange', refreshCalendarSeason);
    return () => {
      window.removeEventListener('focus', refreshCalendarSeason);
      document.removeEventListener('visibilitychange', refreshCalendarSeason);
    };
  }, []);

  // Reconcile any persisted away timestamp on mount and on tab wake-up
  useEffect(() => {
    const checkAwayPersistence = () => {
      if (phaseRef.current === 'chasing' || phaseRef.current === 'returning') return;
      const awayUntil = readFooterAwayUntilMs();
      if (awayUntil === null) {
        if (phaseRef.current === 'away') {
          beginReturnFromAway();
        }
        return;
      }
      const remaining = getRemainingFooterAwayMs(awayUntil);
      if (remaining <= 0) {
        beginReturnFromAway();
      } else {
        if (phaseRef.current !== 'away') {
          phaseRef.current = 'away';
          setPhase('away');
        }
        scheduleReturnAfterMs(remaining);
      }
    };

    checkAwayPersistence();
    document.addEventListener('visibilitychange', checkAwayPersistence);
    return () => {
      document.removeEventListener('visibilitychange', checkAwayPersistence);
      clearTimers();
    };
  }, [beginReturnFromAway, clearTimers, scheduleReturnAfterMs]);

  // Occasional subtle border runs while resting in idle (disabled under reducedMotion or staticSceneMode)
  useEffect(() => {
    if (!canStartFooterBorderRun(phase, effectiveReduced, staticSceneMode)) {
      return;
    }

    const delayMs =
      FOOTER_BORDER_RUN_MIN_DELAY_MS +
      Math.round(Math.random() * FOOTER_BORDER_RUN_JITTER_MS);

    borderRunScheduleRef.current = window.setTimeout(() => {
      borderRunScheduleRef.current = 0;
      if (
        !canStartFooterBorderRun(phaseRef.current, reducedRef.current, staticSceneMode) ||
        document.hidden
      ) {
        return;
      }
      phaseStartMsRef.current = performance.now();
      borderRunProgressRef.current = 0;
      phaseRef.current = 'border-run';
      setPhase('border-run');
    }, delayMs);

    return () => {
      if (borderRunScheduleRef.current) {
        window.clearTimeout(borderRunScheduleRef.current);
        borderRunScheduleRef.current = 0;
      }
    };
  }, [phase, effectiveReduced, staticSceneMode]);

  // Drive smooth compositor-only translate3d motion for 'border-run', 'chasing', and 'returning'
  useEffect(() => {
    if (phase !== 'border-run' && phase !== 'chasing' && phase !== 'returning') {
      if (trackRef.current) {
        trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
        trackRef.current.style.opacity = phase === 'away' ? '0' : '1';
      }
      if (svgMouseRef.current) {
        svgMouseRef.current.removeAttribute('transform');
      }
      return;
    }

    let rafId = 0;
    const chaseDuration = effectiveReduced ? 420 : FOOTER_CHASE_DURATION_MS;

    const stepMotion = () => {
      const now = performance.now();
      const elapsedMs = now - phaseStartMsRef.current;

      if (phase === 'border-run') {
        const t = Math.min(1, elapsedMs / FOOTER_BORDER_RUN_DURATION_MS);
        borderRunProgressRef.current = t;
        const maxTravel = isSmallScreen ? 42 : 76;
        const pose = evaluateFooterBorderRun(t, maxTravel);
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${pose.offsetPx}px, ${pose.hopY}px, 0px)`;
          trackRef.current.style.opacity = '1';
        }
        if (svgMouseRef.current) {
          svgMouseRef.current.setAttribute(
            'transform',
            `translate(${pose.mouseLeadPx.toFixed(1)}, 0)`
          );
        }
        if (t >= 1) {
          borderRunProgressRef.current = 0;
          phaseRef.current = 'idle';
          setPhase('idle');
          return;
        }
      } else if (phase === 'chasing') {
        const t = Math.min(1, elapsedMs / chaseDuration);
        chaseProgressRef.current = t;
        const pose = evaluateFooterChase(
          t,
          exitDistancePxRef.current,
          effectiveReduced
        );
        if (trackRef.current) {
          trackRef.current.style.transform = `translate3d(${pose.trackOffsetPx.toFixed(1)}px, 0px, 0px)`;
          trackRef.current.style.opacity = pose.opacity.toFixed(3);
        }
        if (svgMouseRef.current) {
          const svgMouseLead = pose.mouseLeadPx * 0.65;
          svgMouseRef.current.setAttribute(
            'transform',
            `translate(${svgMouseLead.toFixed(1)}, ${(-Math.abs(Math.sin(t * Math.PI * 10)) * 3.5).toFixed(1)})`
          );
        }
        if (t >= 1) {
          const awayUntil = computeFooterAwayUntilMs(
            Date.now(),
            FOOTER_CHASE_AWAY_DURATION_MS
          );
          writeFooterAwayUntilMs(awayUntil);
          chaseProgressRef.current = 0;
          chaseLockRef.current = false;
          phaseRef.current = 'away';
          setPhase('away');
          scheduleReturnAfterMs(FOOTER_CHASE_AWAY_DURATION_MS);
          return;
        }
      } else if (phase === 'returning') {
        const dur = effectiveReduced ? 320 : FOOTER_RETURN_DURATION_MS;
        const t = Math.min(1, elapsedMs / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        if (trackRef.current) {
          const slideX = effectiveReduced ? 0 : (1 - ease) * 44;
          trackRef.current.style.transform = `translate3d(${slideX.toFixed(1)}px, 0px, 0px)`;
          trackRef.current.style.opacity = ease.toFixed(3);
        }
        if (t >= 1) {
          if (trackRef.current) {
            trackRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
            trackRef.current.style.opacity = '1';
          }
          if (svgMouseRef.current) {
            svgMouseRef.current.removeAttribute('transform');
          }
          return;
        }
      }

      rafId = requestAnimationFrame(stepMotion);
    };

    rafId = requestAnimationFrame(stepMotion);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [effectiveReduced, isSmallScreen, phase, scheduleReturnAfterMs]);

  const handleMascotInteract = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      // Hard double-click / rapid re-trigger guard while chasing, away, or returning
      if (chaseLockRef.current || !canTriggerFooterChase(phaseRef.current)) {
        return;
      }
      chaseLockRef.current = true;
      if (borderRunScheduleRef.current) {
        window.clearTimeout(borderRunScheduleRef.current);
        borderRunScheduleRef.current = 0;
      }

      const hostRect = hostRef.current?.getBoundingClientRect();
      const viewportW =
        typeof window !== 'undefined' ? window.innerWidth : 1280;
      const startLeft = hostRect ? hostRect.left : 24;
      exitDistancePxRef.current = Math.max(360, viewportW - startLeft + 120);

      const awayUntil = computeFooterAwayUntilMs(
        Date.now(),
        (reducedRef.current ? 420 : FOOTER_CHASE_DURATION_MS) +
          FOOTER_CHASE_AWAY_DURATION_MS
      );
      writeFooterAwayUntilMs(awayUntil);

      chaseProgressRef.current = 0;
      phaseStartMsRef.current = performance.now();
      phaseRef.current = 'chasing';
      setPhase('chasing');
    },
    []
  );

  // Sync live 3D accessories if calendar season rolls over while mounted
  useEffect(() => {
    seasonalRigRef.current?.setSeason(season);
  }, [season]);

  // 3D WebGL scene setup & lifecycle
  useEffect(() => {
    if (shouldUseStatic || webglFailed) {
      setWebglReady(false);
      return;
    }

    const host = hostRef.current;
    const canvasHost = canvasHostRef.current;
    if (!host || !canvasHost) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    let rigDispose: (() => void) | null = null;
    let matsDispose: (() => void) | null = null;
    let seasonalDispose: (() => void) | null = null;
    const customGeos: THREE.BufferGeometry[] = [];
    const customMats: THREE.Material[] = [];

    let frameId = 0;
    let timeoutId = 0;
    let isInViewport = true;
    let intersectionObs: IntersectionObserver | null = null;
    let resizeObs: ResizeObserver | null = null;

    const cleanupHandles = () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      }
      if (timeoutId) {
        window.clearTimeout(timeoutId);
        timeoutId = 0;
      }
    };

    const boot = async () => {
      const [
        THREEMod,
        { RoomEnvironment },
        { createCatMaterialLibrary },
        { buildCatRig },
        { attachFooterSeasonalAccessories },
      ] = await Promise.all([
        import('three'),
        import('three/addons/environments/RoomEnvironment.js'),
        import('./catMaterials'),
        import('./catModel'),
        import('./footerSeasonalOutfits'),
      ]);

      if (cancelled || !canvasHost) return;

      const isSoftwareGl = detectSoftwareWebGL();
      try {
        renderer = new THREEMod.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglFailed(true);
        return;
      }

      const width = Math.max(160, canvasHost.clientWidth || 216);
      const height = Math.max(100, canvasHost.clientHeight || 132);
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREEMod.SRGBColorSpace;
      renderer.toneMapping = THREEMod.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = false;
      renderer.setClearColor(0x000000, 0);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      canvasHost.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        cleanupHandles();
        setWebglReady(false);
        setWebglFailed(true);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

      const scene = new THREEMod.Scene();
      pmrem = new THREEMod.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      roomEnv.dispose();
      scene.environment = envTex;

      const hemi = new THREEMod.HemisphereLight(0xf8fafc, 0x1e293b, 0.86);
      const key = new THREEMod.DirectionalLight(0xfffbeb, 1.55);
      key.position.set(2.8, 3.6, 3.8);
      const fill = new THREEMod.DirectionalLight(0x6ee7b7, 0.72);
      fill.position.set(-3.0, 2.0, 2.0);
      const rim = new THREEMod.DirectionalLight(0x94a3b8, 0.65);
      rim.position.set(-1.4, 2.8, -3.2);
      scene.add(hemi, key, fill, rim);

      // Slightly generous headroom so hats, flower crowns & autumn umbrella fit flush above mint seam
      const camera = new THREEMod.PerspectiveCamera(32, width / height, 0.1, 20);
      camera.position.set(0.14, 0.82, 4.08);
      camera.lookAt(0.14, 0.82, 0);
      camera.updateProjectionMatrix();

      const catMats = createCatMaterialLibrary(
        Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1)
      );
      matsDispose = () => catMats.dispose();

      const rig = buildCatRig(catMats, 'primary');
      rigDispose = () => rig.dispose();
      rig.highlightRing.visible = false;
      rig.pointerStick.visible = false;
      rig.applyAppearance({
        persona: 'classic',
        equippedOutfits: [],
      });

      rig.root.position.set(-0.34, 0, 0);
      rig.root.rotation.y = 0.24;
      rig.bodyPivot.rotation.x = 0.1;

      const leftArmBasePos = { x: -0.37, y: 0.52, z: 0.16 };
      const rightArmBasePos = { x: 0.35, y: 0.34, z: 0.28 };
      rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
      rig.leftArm.rotation.set(-0.42, 0, 0.14);
      rig.rightArm.position.set(rightArmBasePos.x, rightArmBasePos.y, rightArmBasePos.z);
      rig.rightArm.scale.set(1.0, 1.32, 1.0);
      rig.rightArm.rotation.set(-0.18, 0, -0.06);

      // Tiny signature 3D mouse perched nearby on the right side of the border (y = 0)
      const mouseGroup = new THREEMod.Group();
      mouseGroup.position.set(0.68, 0, 0.18);
      mouseGroup.rotation.y = -0.92;
      mouseGroup.scale.setScalar(1.16);

      const mouseBodyMat = new THREEMod.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.52,
        metalness: 0.08,
      });
      const mouseEarPinkMat = new THREEMod.MeshStandardMaterial({
        color: 0xf9a8d4,
        roughness: 0.45,
        metalness: 0.04,
      });
      const mouseNoseMat = new THREEMod.MeshStandardMaterial({
        color: 0xf472b6,
        roughness: 0.35,
        metalness: 0.05,
      });
      const mouseEyeMat = new THREEMod.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.2,
      });
      customMats.push(mouseBodyMat, mouseEarPinkMat, mouseNoseMat, mouseEyeMat);

      const mouseBodyGeo = new THREEMod.SphereGeometry(0.115, 16, 14);
      customGeos.push(mouseBodyGeo);
      const mouseBody = new THREEMod.Mesh(mouseBodyGeo, mouseBodyMat);
      mouseBody.scale.set(0.82, 0.68, 1.25);
      mouseBody.position.set(0, 0.075, 0);
      mouseGroup.add(mouseBody);

      const mouseHeadGeo = new THREEMod.SphereGeometry(0.078, 14, 12);
      customGeos.push(mouseHeadGeo);
      const mouseHead = new THREEMod.Mesh(mouseHeadGeo, mouseBodyMat);
      mouseHead.scale.set(0.9, 0.8, 1.15);
      mouseHead.position.set(0, 0.095, 0.12);
      mouseGroup.add(mouseHead);

      const mouseEarGeo = new THREEMod.SphereGeometry(0.048, 12, 10);
      const mouseEarInnerGeo = new THREEMod.SphereGeometry(0.028, 10, 8);
      customGeos.push(mouseEarGeo, mouseEarInnerGeo);
      [-1, 1].forEach((side) => {
        const earOuter = new THREEMod.Mesh(mouseEarGeo, mouseBodyMat);
        earOuter.scale.set(0.95, 0.95, 0.35);
        earOuter.position.set(side * 0.055, 0.165, 0.095);
        earOuter.rotation.y = side * 0.32;
        const earInner = new THREEMod.Mesh(mouseEarInnerGeo, mouseEarPinkMat);
        earInner.scale.set(0.9, 0.9, 0.35);
        earInner.position.set(side * 0.056, 0.165, 0.104);
        earInner.rotation.y = side * 0.32;
        mouseGroup.add(earOuter, earInner);
      });

      const mouseEyeGeo = new THREEMod.SphereGeometry(0.015, 8, 8);
      customGeos.push(mouseEyeGeo);
      [-1, 1].forEach((side) => {
        const eye = new THREEMod.Mesh(mouseEyeGeo, mouseEyeMat);
        eye.position.set(side * 0.036, 0.115, 0.175);
        mouseGroup.add(eye);
      });

      const mouseNoseGeo = new THREEMod.SphereGeometry(0.02, 10, 8);
      customGeos.push(mouseNoseGeo);
      const mouseNose = new THREEMod.Mesh(mouseNoseGeo, mouseNoseMat);
      mouseNose.position.set(0, 0.095, 0.21);
      mouseGroup.add(mouseNose);

      const mouseTailCurve = new THREEMod.CatmullRomCurve3([
        new THREEMod.Vector3(0, 0.05, -0.12),
        new THREEMod.Vector3(0.08, 0.04, -0.22),
        new THREEMod.Vector3(0.18, 0.08, -0.26),
        new THREEMod.Vector3(0.24, 0.06, -0.18),
      ]);
      const mouseTailGeo = new THREEMod.TubeGeometry(mouseTailCurve, 14, 0.013, 8, false);
      customGeos.push(mouseTailGeo);
      const mouseTail = new THREEMod.Mesh(mouseTailGeo, mouseEarPinkMat);
      mouseGroup.add(mouseTail);

      scene.add(rig.root);
      scene.add(mouseGroup);

      // Attach composite seasonal wardrobes to BOTH cat and mouse
      const seasonalAcc = attachFooterSeasonalAccessories(rig, mouseGroup);
      seasonalAcc.setSeason(seasonRef.current);
      seasonalRigRef.current = seasonalAcc;
      seasonalDispose = () => {
        seasonalRigRef.current = null;
        seasonalAcc.dispose();
      };

      let prevTime = performance.now();
      let elapsed = 0;
      let brandBlend = 0;

      const renderFrame = (dt: number) => {
        if (cancelled || !renderer) return;
        elapsed += dt;

        const currentPhase = phaseRef.current;
        const targetBrand =
          brandActiveRef.current && !reducedRef.current && currentPhase === 'idle'
            ? 1
            : 0;
        brandBlend += (targetBrand - brandBlend) * Math.min(1, dt * 7);

        if (currentPhase === 'chasing' && !reducedRef.current) {
          const t = chaseProgressRef.current;
          const chasePose = evaluateFooterChase(t, exitDistancePxRef.current, false);
          const stride = chasePose.catStridePhase;

          // Mouse bolts ahead horizontally inside frame first
          mouseGroup.position.set(
            0.68 + Math.min(0.62, chasePose.mouseLeadPx * 0.011),
            Math.abs(Math.sin(t * 28)) * 0.08,
            0.18
          );
          mouseGroup.rotation.y = 1.48;
          mouseTail.rotation.y = Math.sin(t * 36) * 0.25;

          // Cat perks & un-drapes paw into energetic pursuit
          const pursueBlend = chasePose.catRunning ? 1 : t / 0.16;
          rig.root.rotation.y = 0.24 + pursueBlend * 0.92;
          rig.root.position.y = chasePose.catRunning
            ? Math.abs(Math.sin(stride)) * 0.075
            : 0;
          rig.bodyPivot.rotation.x = 0.1 + pursueBlend * 0.22;
          rig.headGroup.rotation.set(-0.08, 0.12, 0);
          rig.leftEar.rotation.z = 0.18;
          rig.rightEar.rotation.z = -0.18;

          const armSwing = chasePose.catRunning ? Math.sin(stride) * 0.65 : 0;
          rig.leftArm.position.set(-0.37, 0.56, 0.16);
          rig.leftArm.rotation.set(-0.35 + armSwing, 0, 0.12);
          rig.rightArm.scale.set(1.0, 1.0 + (1 - pursueBlend) * 0.32, 1.0);
          rig.rightArm.position.set(
            0.35,
            0.34 + pursueBlend * 0.2,
            0.28 - pursueBlend * 0.08
          );
          rig.rightArm.rotation.set(-0.35 - armSwing, 0, -0.12);
          rig.tailPivot.rotation.set(0.55, Math.sin(stride) * 0.28, 0);

          seasonalAcc.update(elapsed, true, 1.2);
        } else if (currentPhase === 'border-run' && !reducedRef.current) {
          const bPose = evaluateFooterBorderRun(borderRunProgressRef.current);
          const isScampering = Math.abs(bPose.mouseLeadPx) > 1.5;

          rig.root.position.set(-0.34, Math.abs(bPose.hopY) * 0.008, 0);
          rig.root.rotation.y = 0.24 + bPose.facingDir * 0.22;
          rig.bodyPivot.position.y = Math.sin(elapsed * 8) * 0.01;
          rig.bodyPivot.rotation.x = 0.12;
          rig.headGroup.rotation.set(0.02, bPose.facingDir * 0.14, 0);
          rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
          rig.leftArm.rotation.set(
            -0.42 + (isScampering ? Math.sin(elapsed * 12) * 0.14 : 0),
            0,
            0.14
          );
          rig.rightArm.scale.set(1.0, 1.15, 1.0);
          rig.rightArm.position.set(rightArmBasePos.x, 0.42, 0.24);
          rig.rightArm.rotation.set(
            -0.25 - (isScampering ? Math.sin(elapsed * 12) * 0.14 : 0),
            0,
            -0.06
          );
          rig.tailPivot.rotation.set(0.28, 0.35 + Math.sin(elapsed * 4) * 0.2, 0);

          mouseGroup.position.set(
            0.68 + bPose.mouseLeadPx * 0.01,
            Math.abs(Math.sin(elapsed * 14)) * 0.035,
            0.18
          );
          mouseGroup.rotation.y = bPose.facingDir > 0 ? 1.15 : -1.15;
          mouseTail.rotation.y = Math.sin(elapsed * 7) * 0.16;

          seasonalAcc.update(elapsed, true, 0.65);
        } else {
          // Idle resting perch with paw draped over mint edge
          const breath = Math.sin(elapsed * 1.45) * 0.012;
          rig.root.position.set(-0.34, 0, 0);
          rig.root.rotation.y = 0.24;
          rig.bodyPivot.position.y = breath;
          rig.bodyPivot.rotation.x = 0.1;
          rig.tailPivot.rotation.set(
            0.18,
            0.44 + Math.sin(elapsed * 1.55) * 0.16,
            Math.sin(elapsed * 0.95) * 0.05
          );

          const blinkCycle = elapsed % 3.8;
          const eyeScaleY =
            !reducedRef.current && blinkCycle > 3.63
              ? 1 - Math.sin(((blinkCycle - 3.63) / 0.17) * Math.PI) * 0.92
              : 1;
          rig.leftEye.scale.y = eyeScaleY;
          rig.rightEye.scale.y = eyeScaleY;

          const earTwitch =
            brandBlend > 0.02 ? Math.sin(elapsed * 11) * 0.05 * brandBlend : 0;
          rig.headGroup.rotation.set(
            0.04 - brandBlend * 0.08,
            0.06 - brandBlend * 0.18 + Math.sin(elapsed * 0.7) * 0.04,
            brandBlend * 0.13
          );
          rig.leftEar.rotation.z = 0.28 + earTwitch;
          rig.rightEar.rotation.z = -0.28 - brandBlend * 0.08;

          // Keep left paw angled slightly upward to grip autumn umbrella handle naturally
          if (seasonRef.current === 'autumn') {
            rig.leftArm.position.set(-0.39, 0.54, 0.18);
            rig.leftArm.rotation.set(-0.62, 0.12, 0.08);
          } else {
            rig.leftArm.position.set(leftArmBasePos.x, leftArmBasePos.y, leftArmBasePos.z);
            rig.leftArm.rotation.set(-0.42, 0, 0.14);
          }
          rig.rightArm.position.set(rightArmBasePos.x, rightArmBasePos.y, rightArmBasePos.z);
          rig.rightArm.scale.set(1.0, 1.32, 1.0);
          rig.rightArm.rotation.set(-0.18, 0, -0.06);

          mouseGroup.position.set(0.68, 0, 0.18);
          mouseGroup.rotation.y =
            -0.92 + Math.sin(elapsed * 1.1) * 0.04 - brandBlend * 0.12;
          mouseTail.rotation.y = Math.sin(elapsed * 2.1) * 0.09;

          seasonalAcc.update(elapsed, false, 0);
        }

        renderer.render(scene, camera);
      };

      const afterDraw = (cb: () => void) => {
        if (cancelled || !renderer) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          timeoutId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 85);
          }
        };
        timeoutId = window.setTimeout(poll, 6);
      };

      const scheduleTick = () => {
        if (cancelled || !renderer || !isInViewport || document.hidden) return;
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      const tick = () => {
        frameId = 0;
        timeoutId = 0;
        if (cancelled || !renderer || !isInViewport || document.hidden) return;
        const now = performance.now();
        const dt = Math.min(0.08, Math.max(0.001, (now - prevTime) / 1000));
        prevTime = now;
        if (phaseRef.current !== 'away') {
          renderFrame(dt);
        }
        scheduleTick();
      };

      const handleVisibility = () => {
        if (document.hidden) {
          cleanupHandles();
        } else if (isInViewport && !cancelled) {
          prevTime = performance.now();
          scheduleTick();
        }
      };

      const handleResize = () => {
        if (!renderer || !canvasHost) return;
        const w = Math.max(160, canvasHost.clientWidth || 216);
        const h = Math.max(100, canvasHost.clientHeight || 132);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        renderFrame(0.001);
      };

      document.addEventListener('visibilitychange', handleVisibility);
      if (typeof ResizeObserver !== 'undefined') {
        resizeObs = new ResizeObserver(handleResize);
        resizeObs.observe(canvasHost);
      }

      if (typeof IntersectionObserver !== 'undefined') {
        intersectionObs = new IntersectionObserver(
          (entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            if (visible === isInViewport) return;
            isInViewport = visible;
            if (!visible) {
              cleanupHandles();
            } else if (!document.hidden && !cancelled) {
              prevTime = performance.now();
              scheduleTick();
            }
          },
          { rootMargin: '180px 0px', threshold: 0.01 }
        );
        intersectionObs.observe(host);
      }

      renderFrame(0.016);
      setWebglReady(true);
      scheduleTick();

      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
        renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      };
    };

    let teardownListeners: (() => void) | undefined;
    boot()
      .then((teardown) => {
        teardownListeners = teardown;
      })
      .catch(() => {
        if (!cancelled) {
          setWebglFailed(true);
        }
      });

    return () => {
      cancelled = true;
      cleanupHandles();
      teardownListeners?.();
      intersectionObs?.disconnect();
      resizeObs?.disconnect();
      seasonalDispose?.();
      customGeos.forEach((g) => g.dispose());
      customMats.forEach((m) => m.dispose());
      rigDispose?.();
      matsDispose?.();
      envTex?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.domElement.remove();
        renderer.dispose();
        renderer = null;
      }
    };
  }, [shouldUseStatic, webglFailed]);

  const isAway = phase === 'away';
  const canInteract = canTriggerFooterChase(phase);
  const outfitSpec = FOOTER_SEASONAL_OUTFITS[season];

  return (
    <div
      ref={hostRef}
      data-testid="footer-cat-perched"
      data-season={season}
      data-chase-state={phase}
      data-render-mode={webglReady && !shouldUseStatic && !webglFailed ? 'webgl' : 'static'}
      className={`pointer-events-none select-none relative w-[132px] h-[82px] sm:w-[216px] sm:h-[132px] ${className}`}
    >
      <div
        ref={trackRef}
        className={`pointer-events-none absolute inset-0 will-change-transform ${
          isAway ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Static fallback SVG shown on mobile (<640px), reduced-motion, or while WebGL warms up */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
            webglReady && !shouldUseStatic && !webglFailed ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <FooterCatStaticIllustration season={season} mouseLayerRef={svgMouseRef} />
        </div>

        {/* Live 3D WebGL canvas on sm+ viewports */}
        {!shouldUseStatic && !webglFailed && (
          <div
            ref={canvasHostRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
              webglReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Accessible >=44px hit target over the cat+mouse silhouette without blocking footer links or page scroll */}
        <button
          type="button"
          data-testid="footer-cat-mouse-trigger"
          data-season-outfit={`${outfitSpec.catLabel}; ${outfitSpec.mouseLabel}`}
          aria-label={buttonAriaLabel}
          aria-hidden={!canInteract}
          disabled={!canInteract}
          tabIndex={canInteract ? 0 : -1}
          onClick={handleMascotInteract}
          className={`absolute left-0 right-0 top-[4px] bottom-[12px] sm:top-[6px] sm:bottom-[14px] min-w-[44px] min-h-[44px] rounded-2xl bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6ED3A7] touch-manipulation ${
            canInteract ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        />
      </div>
    </div>
  );
};
