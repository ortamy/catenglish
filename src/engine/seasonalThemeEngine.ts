export type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonalPreference = 'auto' | SeasonId | 'off';

export const SEASONAL_PREF_STORAGE_KEY = 'catenglish_season_pref_v1';

export type SeasonalParticleShape = 'snowflake' | 'petal' | 'firefly' | 'leaf';

export interface SeasonSpec {
  id: SeasonId;
  /** Subtle page wash class (Tailwind literal so JIT picks it up) */
  pageBgClass: string;
  /** Whisper-soft eyebrow label styling */
  accentTextClass: string;
  particleShape: SeasonalParticleShape;
  particleCount: number;
  particleColors: readonly string[];
  minSize: number;
  maxSize: number;
  speedMin: number;
  speedMax: number;
  driftAmp: number;
  labelKey:
    | 'season.winter'
    | 'season.spring'
    | 'season.summer'
    | 'season.autumn';
  greetingKey:
    | 'season.greeting.winter'
    | 'season.greeting.spring'
    | 'season.greeting.summer'
    | 'season.greeting.autumn';
}

export const SEASON_IDS: readonly SeasonId[] = [
  'winter',
  'spring',
  'summer',
  'autumn',
];

export const SEASON_SPECS: Record<SeasonId, SeasonSpec> = {
  winter: {
    id: 'winter',
    pageBgClass: 'bg-[#f4f9fc] dark:bg-[#0b1016]',
    accentTextClass: 'text-sky-700',
    particleShape: 'snowflake',
    particleCount: 22,
    particleColors: [
      'rgba(125, 195, 232, 0.55)',
      'rgba(186, 224, 245, 0.65)',
      'rgba(148, 198, 228, 0.45)',
    ],
    minSize: 3,
    maxSize: 6,
    speedMin: 14,
    speedMax: 28,
    driftAmp: 16,
    labelKey: 'season.winter',
    greetingKey: 'season.greeting.winter',
  },
  spring: {
    id: 'spring',
    pageBgClass: 'bg-[#f6fbf8] dark:bg-[#0b100e]',
    accentTextClass: 'text-rose-600',
    particleShape: 'petal',
    particleCount: 18,
    particleColors: [
      'rgba(244, 178, 197, 0.55)',
      'rgba(251, 207, 220, 0.6)',
      'rgba(167, 226, 199, 0.45)',
    ],
    minSize: 3.5,
    maxSize: 6.5,
    speedMin: 16,
    speedMax: 30,
    driftAmp: 22,
    labelKey: 'season.spring',
    greetingKey: 'season.greeting.spring',
  },
  summer: {
    id: 'summer',
    pageBgClass: 'bg-[#fbfbf5] dark:bg-[#0e100b]',
    accentTextClass: 'text-amber-700',
    particleShape: 'firefly',
    particleCount: 16,
    particleColors: [
      'rgba(245, 196, 81, 0.42)',
      'rgba(110, 211, 167, 0.36)',
      'rgba(252, 222, 134, 0.48)',
    ],
    minSize: 2.5,
    maxSize: 5,
    speedMin: 8,
    speedMax: 16,
    driftAmp: 20,
    labelKey: 'season.summer',
    greetingKey: 'season.greeting.summer',
  },
  autumn: {
    id: 'autumn',
    pageBgClass: 'bg-[#fbf8f3] dark:bg-[#100e0b]',
    accentTextClass: 'text-orange-700',
    particleShape: 'leaf',
    particleCount: 18,
    particleColors: [
      'rgba(217, 132, 67, 0.46)',
      'rgba(234, 179, 82, 0.48)',
      'rgba(180, 108, 72, 0.38)',
    ],
    minSize: 4,
    maxSize: 7,
    speedMin: 18,
    speedMax: 34,
    driftAmp: 24,
    labelKey: 'season.autumn',
    greetingKey: 'season.greeting.autumn',
  },
};

export function detectSeasonFromDate(date: Date = new Date()): SeasonId {
  const month = date.getMonth(); // 0 = Jan .. 11 = Dec
  if (month === 11 || month === 0 || month === 1) return 'winter';
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  return 'autumn';
}

export function resolveActiveSeason(
  pref: SeasonalPreference,
  date: Date = new Date()
): SeasonId | null {
  if (pref === 'off') return null;
  if (pref === 'auto') return detectSeasonFromDate(date);
  return pref;
}

export function isSeasonalPreference(value: unknown): value is SeasonalPreference {
  return (
    value === 'auto' ||
    value === 'off' ||
    value === 'winter' ||
    value === 'spring' ||
    value === 'summer' ||
    value === 'autumn'
  );
}

export function loadSeasonalPreference(): SeasonalPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(SEASONAL_PREF_STORAGE_KEY);
    return isSeasonalPreference(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function saveSeasonalPreference(pref: SeasonalPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEASONAL_PREF_STORAGE_KEY, pref);
  } catch {
    // ignore storage failures
  }
}
