import { detectSeasonFromDate, type SeasonId } from './seasonalThemeEngine.ts';

export type FooterMascotPhase =
  | 'idle'
  | 'border-run'
  | 'chasing'
  | 'away'
  | 'returning';

export interface FooterSeasonalOutfitSpec {
  season: SeasonId;
  catLabel: string;
  mouseLabel: string;
  catAccessories: readonly string[];
  mouseAccessories: readonly string[];
  hasUmbrella: boolean;
  primaryAccentHex: string;
  secondaryAccentHex: string;
}

export const FOOTER_CHASE_AWAY_DURATION_MS = 5 * 60 * 1000;
export const FOOTER_CHASE_DURATION_MS = 2300;
export const FOOTER_BORDER_RUN_DURATION_MS = 3800;
export const FOOTER_RETURN_DURATION_MS = 950;
export const FOOTER_BORDER_RUN_MIN_DELAY_MS = 8500;
export const FOOTER_BORDER_RUN_JITTER_MS = 5500;
export const FOOTER_AWAY_UNTIL_STORAGE_KEY =
  'catenglish_footer_chase_away_until_v1';

export const FOOTER_SEASONAL_OUTFITS: Record<
  SeasonId,
  FooterSeasonalOutfitSpec
> = {
  winter: {
    season: 'winter',
    catLabel: 'Pom-pom knit beanie and crimson winter scarf',
    mouseLabel: 'Mini knit winter cap and tiny crimson scarf',
    catAccessories: ['winter-beanie', 'winter-scarf'],
    mouseAccessories: ['mouse-winter-cap', 'mouse-winter-scarf'],
    hasUmbrella: false,
    primaryAccentHex: '#DC2626',
    secondaryAccentHex: '#38BDF8',
  },
  spring: {
    season: 'spring',
    catLabel: 'Blossom flower crown and pastel mint ribbon',
    mouseLabel: 'Cherry petal cap and pastel mint ribbon',
    catAccessories: ['spring-flower-crown', 'spring-pastel-ribbon'],
    mouseAccessories: ['mouse-petal-cap', 'mouse-pastel-ribbon'],
    hasUmbrella: false,
    primaryAccentHex: '#F472B6',
    secondaryAccentHex: '#6ED3A7',
  },
  summer: {
    season: 'summer',
    catLabel: 'Woven straw sunhat, sunglasses, and coastal bandana',
    mouseLabel: 'Mini straw sun cap and tiny sunglasses',
    catAccessories: ['summer-sunhat', 'summer-shades', 'summer-bandana'],
    mouseAccessories: ['mouse-sun-cap', 'mouse-shades'],
    hasUmbrella: false,
    primaryAccentHex: '#F59E0B',
    secondaryAccentHex: '#14B8A6',
  },
  autumn: {
    season: 'autumn',
    catLabel: 'Warm amber scarf and held autumn umbrella',
    mouseLabel: 'Cozy acorn cap and warm amber scarf',
    catAccessories: ['autumn-scarf', 'autumn-umbrella'],
    mouseAccessories: ['mouse-acorn-cap', 'mouse-autumn-scarf'],
    hasUmbrella: true,
    primaryAccentHex: '#EA580C',
    secondaryAccentHex: '#FBBF24',
  },
};

/**
 * Resolves the footer easter-egg season solely from the calendar date.
 * User settings (including SeasonalPreference = 'off' or manual overrides)
 * never disable or override the footer mascot's wardrobe.
 */
export function resolveFooterEasterEggSeason(date: Date = new Date()): SeasonId {
  return detectSeasonFromDate(date);
}

export function getFooterSeasonalOutfit(
  season: SeasonId
): FooterSeasonalOutfitSpec {
  return FOOTER_SEASONAL_OUTFITS[season];
}

/**
 * Prevents double-click or rapid click/tap re-triggers while a chase,
 * away period, or return animation is already active.
 */
export function canTriggerFooterChase(phase: FooterMascotPhase): boolean {
  return phase === 'idle' || phase === 'border-run';
}

export function canStartFooterBorderRun(
  phase: FooterMascotPhase,
  reducedMotion: boolean,
  staticSceneMode: boolean
): boolean {
  return phase === 'idle' && !reducedMotion && !staticSceneMode;
}

export function computeFooterAwayUntilMs(
  nowMs: number,
  awayDurationMs: number = FOOTER_CHASE_AWAY_DURATION_MS
): number {
  return nowMs + Math.max(0, awayDurationMs);
}

export function getRemainingFooterAwayMs(
  awayUntilMs: number | null | undefined,
  nowMs: number = Date.now()
): number {
  if (typeof awayUntilMs !== 'number' || !Number.isFinite(awayUntilMs)) {
    return 0;
  }
  return Math.max(0, awayUntilMs - nowMs);
}

export function readFooterAwayUntilMs(
  storage?: Pick<Storage, 'getItem' | 'removeItem'> | null,
  nowMs: number = Date.now()
): number | null {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!store) return null;
    const raw = store.getItem(FOOTER_AWAY_UNTIL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= nowMs) {
      store.removeItem?.(FOOTER_AWAY_UNTIL_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeFooterAwayUntilMs(
  awayUntilMs: number,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!store) return;
    store.setItem(FOOTER_AWAY_UNTIL_STORAGE_KEY, String(awayUntilMs));
  } catch {
    // ignore storage failures in private browsing
  }
}

export function clearFooterAwayUntilMs(
  storage?: Pick<Storage, 'removeItem'> | null
): void {
  try {
    const store =
      storage ??
      (typeof window !== 'undefined' ? window.sessionStorage : null);
    if (!store) return;
    store.removeItem(FOOTER_AWAY_UNTIL_STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export interface FooterBorderRunPose {
  offsetPx: number;
  mouseLeadPx: number;
  facingDir: 1 | -1;
  hopY: number;
}

/**
 * Computes a gentle, non-jarring border scamper along the footer seam
 * (`0 -> +maxTravelPx -> 0`) so both mouse and cat occasionally stretch their legs.
 */
export function evaluateFooterBorderRun(
  progress01: number,
  maxTravelPx: number = 68
): FooterBorderRunPose {
  const t = clamp01(progress01);
  if (t <= 0 || t >= 1) {
    return { offsetPx: 0, mouseLeadPx: 0, facingDir: 1, hopY: 0 };
  }

  let factor = 0;
  let facingDir: 1 | -1 = 1;
  if (t < 0.42) {
    factor = smoothstep01(t / 0.42);
    facingDir = 1;
  } else if (t < 0.58) {
    factor = 1;
    facingDir = t < 0.5 ? 1 : -1;
  } else {
    factor = 1 - smoothstep01((t - 0.58) / 0.42);
    facingDir = -1;
  }

  const moveEnvelope =
    t < 0.42
      ? Math.sin((t / 0.42) * Math.PI)
      : t >= 0.58
        ? Math.sin(((t - 0.58) / 0.42) * Math.PI)
        : 0;

  return {
    offsetPx: Math.round(factor * maxTravelPx * 10) / 10,
    mouseLeadPx: Math.round(moveEnvelope * 14 * facingDir * 10) / 10,
    facingDir,
    hopY: -Math.abs(Math.sin(t * Math.PI * 6)) * moveEnvelope * 3.5,
  };
}

export interface FooterChasePose {
  trackOffsetPx: number;
  mouseLeadPx: number;
  catStridePhase: number;
  opacity: number;
  catRunning: boolean;
}

/**
 * Computes the click-triggered chase trajectory:
 * - Standard motion: mouse bolts first (0..0.24), cat drops paw & pursues,
 *   both accelerate past the viewport right edge into away state.
 * - Reduced motion: skips horizontal zooming across the screen and performs
 *   a calm opacity fade-out straight into the 5-minute away state.
 */
export function evaluateFooterChase(
  progress01: number,
  exitDistancePx: number,
  reducedMotion: boolean
): FooterChasePose {
  const t = clamp01(progress01);

  if (reducedMotion) {
    return {
      trackOffsetPx: 0,
      mouseLeadPx: 0,
      catStridePhase: 0,
      opacity: t < 0.85 ? Math.max(0, 1 - t / 0.85) : 0,
      catRunning: false,
    };
  }

  // Phase 1 (0..0.24): mouse startles and bolts ahead first
  const mouseStartle = clamp01(t / 0.24);
  const mouseLeadPx = smoothstep01(mouseStartle) * 58;

  // Phase 2 (0.16..1.0): both sprint rightward past viewport edge
  const sprintT = clamp01((t - 0.16) / 0.84);
  const sprintCurve = sprintT * sprintT * (1.25 - 0.25 * sprintT);
  const safeExit = Math.max(280, exitDistancePx);

  return {
    trackOffsetPx: sprintCurve * safeExit,
    mouseLeadPx,
    catStridePhase: sprintT * 18,
    opacity: t >= 1 ? 0 : t > 0.9 ? Math.max(0, 1 - (t - 0.9) / 0.1) : 1,
    catRunning: t >= 0.14,
  };
}
