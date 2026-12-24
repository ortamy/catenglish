import type { AgeTrack } from '../types/learning.ts';

export type DashboardBannerSlot = 'none' | 'save-progress' | 'earn';
type InternalSessionBannerSlot = DashboardBannerSlot | 'dismissed';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface EarnBannerPersistedState {
  lastDismissedAt?: number;
  lastDismissedDate?: string;
  lastShownAt?: number;
}

export interface AuthPromptPersistedState {
  lastDismissedAt?: number;
  lastDismissedDate?: string;
}

export interface BannerEligibilityInput {
  now: number;
  isGuest: boolean;
  canShowAuthPrompt: boolean;
  track: AgeTrack;
  learnerFor?: 'self' | 'child' | 'students' | 'skipped';
  local: StorageLike | null;
  session: StorageLike | null;
  dismissCooldownMs?: number;
  showCooldownMs?: number;
  authDismissCooldownMs?: number;
}

export interface ResolvedDashboardBanners {
  slot: DashboardBannerSlot;
  showEarnBanner: boolean;
  showAuthPrompt: boolean;
  isKidsRestricted: boolean;
  earnState: EarnBannerPersistedState;
  authState: AuthPromptPersistedState;
}

export const PROMO_BANNER_AUTO_HIDE_MS = 30_000;
export const PROMO_BANNER_COOLDOWN_PREFIX = 'catenglish_promo_banner_dismissed_date_v1:';

export const EARN_BANNER_STATE_KEY = 'catenglish_earn_card_state_v2';
export const LEGACY_EARN_BANNER_DISMISSED_KEY = 'catenglish_earn_card_dismissed_v1';
export const AUTH_PROMPT_STATE_KEY = 'catenglish_auth_prompt_state_v2';
export const LEGACY_AUTH_PROMPT_DISMISSED_KEY = 'catenglish_auth_prompt_dismissed_v1';
export const BANNER_LAST_SHOWN_SLOT_KEY = 'catenglish_dashboard_banner_last_slot_v1';
export const BANNER_SESSION_SLOT_KEY = 'catenglish_dashboard_banner_session_slot_v1';

/** Next-day calendar cooldown is primary; legacy ms constants remain exported for compatibility. */
export const EARN_BANNER_DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const EARN_BANNER_SHOW_COOLDOWN_MS = 24 * 60 * 60 * 1000;
export const AUTH_PROMPT_DISMISS_COOLDOWN_MS = 24 * 60 * 60 * 1000;

/**
 * In-memory fallback used automatically whenever browser storage is unavailable
 * or throws (private mode, sandboxed iframes, quota errors).
 */
const memoryLocalFallback = new Map<string, string>();
const memorySessionFallback = new Map<string, string>();

function createMemoryStorageAdapter(backing: Map<string, string>): StorageLike {
  return {
    getItem(key: string): string | null {
      return backing.has(key) ? backing.get(key)! : null;
    },
    setItem(key: string, value: string): void {
      backing.set(key, value);
    },
    removeItem(key: string): void {
      backing.delete(key);
    },
  };
}

export function clearBannerMemoryFallback(): void {
  memoryLocalFallback.clear();
  memorySessionFallback.clear();
}

export function getSafeBrowserStorage(
  kind: 'localStorage' | 'sessionStorage'
): StorageLike {
  const fallbackMap = kind === 'localStorage' ? memoryLocalFallback : memorySessionFallback;
  if (typeof window !== 'undefined') {
    try {
      const store = window[kind];
      if (store) {
        const failedWriteKeys = new Set<string>();
        return {
          getItem(key: string): string | null {
            try {
              const val = store.getItem(key);
              if (val !== null) return val;
              if (failedWriteKeys.has(key)) {
                return fallbackMap.has(key) ? fallbackMap.get(key)! : null;
              }
              return null;
            } catch {
              return fallbackMap.has(key) ? fallbackMap.get(key)! : null;
            }
          },
          setItem(key: string, value: string): void {
            try {
              store.setItem(key, value);
              failedWriteKeys.delete(key);
              fallbackMap.delete(key);
            } catch {
              failedWriteKeys.add(key);
              fallbackMap.set(key, value);
            }
          },
          removeItem(key: string): void {
            failedWriteKeys.delete(key);
            fallbackMap.delete(key);
            try {
              store.removeItem(key);
            } catch {
              // ignore storage remove errors; fallback already cleaned
            }
          },
        };
      }
    } catch {
      // fall through to in-memory adapter
    }
  }
  return createMemoryStorageAdapter(fallbackMap);
}

function safeGet(storage: StorageLike | null, key: string, useSessionFallback = false): string | null {
  const fallback = useSessionFallback ? memorySessionFallback : memoryLocalFallback;
  if (!storage) {
    return fallback.has(key) ? fallback.get(key)! : null;
  }
  try {
    return storage.getItem(key);
  } catch {
    return fallback.has(key) ? fallback.get(key)! : null;
  }
}

function safeSet(
  storage: StorageLike | null,
  key: string,
  value: string,
  useSessionFallback = false
): void {
  const fallback = useSessionFallback ? memorySessionFallback : memoryLocalFallback;
  if (!storage) {
    fallback.set(key, value);
    return;
  }
  try {
    storage.setItem(key, value);
  } catch {
    fallback.set(key, value);
  }
}

function safeRemove(
  storage: StorageLike | null,
  key: string,
  useSessionFallback = false
): void {
  const fallback = useSessionFallback ? memorySessionFallback : memoryLocalFallback;
  if (!storage) {
    fallback.delete(key);
    return;
  }
  try {
    storage.removeItem(key);
  } catch {
    fallback.delete(key);
  }
}

/** Returns local calendar day key (YYYY-MM-DD) for next-day cooldown checks. */
export function getLocalDateKey(nowMs: number = Date.now()): string {
  const dt = new Date(nowMs);
  if (Number.isNaN(dt.getTime())) return 'invalid-date';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTimestamp(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

function parseDateKey(value: unknown): string | undefined {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value
    : undefined;
}

/**
 * Returns true if the given promo/info banner was closed or auto-hidden earlier today.
 * It becomes visible again on the next local calendar day.
 */
export function isBannerHiddenForToday(
  bannerId: string,
  nowMs: number = Date.now(),
  storage: StorageLike | null = getSafeBrowserStorage('localStorage')
): boolean {
  const savedDate = safeGet(storage, `${PROMO_BANNER_COOLDOWN_PREFIX}${bannerId}`);
  return savedDate === getLocalDateKey(nowMs);
}

/**
 * Marks a promo/info banner as hidden until the next local calendar day.
 */
export function dismissBannerUntilNextDay(
  bannerId: string,
  nowMs: number = Date.now(),
  storage: StorageLike | null = getSafeBrowserStorage('localStorage')
): string {
  const today = getLocalDateKey(nowMs);
  safeSet(storage, `${PROMO_BANNER_COOLDOWN_PREFIX}${bannerId}`, today);
  return today;
}

/**
 * Returns true whenever the learner is on a kids AgeTrack or onboarding
 * marked the account for a child. Referral/external-link banners must stay hidden.
 */
export function isKidsRestrictedTrack(params: {
  track: AgeTrack;
  learnerFor?: 'self' | 'child' | 'students' | 'skipped';
}): boolean {
  return params.track === 'kids' || params.learnerFor === 'child';
}

export function loadEarnBannerState(local: StorageLike | null): EarnBannerPersistedState {
  if (safeGet(local, LEGACY_EARN_BANNER_DISMISSED_KEY) !== null) {
    safeRemove(local, LEGACY_EARN_BANNER_DISMISSED_KEY);
  }

  const raw = safeGet(local, EARN_BANNER_STATE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      lastDismissedAt: parseTimestamp(parsed.lastDismissedAt),
      lastDismissedDate: parseDateKey(parsed.lastDismissedDate),
      lastShownAt: parseTimestamp(parsed.lastShownAt),
    };
  } catch {
    return {};
  }
}

export function saveEarnBannerState(
  local: StorageLike | null,
  state: EarnBannerPersistedState
): void {
  safeSet(local, EARN_BANNER_STATE_KEY, JSON.stringify(state));
}

export function loadAuthPromptState(
  local: StorageLike | null,
  now: number
): AuthPromptPersistedState {
  const raw = safeGet(local, AUTH_PROMPT_STATE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return {
        lastDismissedAt: parseTimestamp(parsed.lastDismissedAt),
        lastDismissedDate: parseDateKey(parsed.lastDismissedDate),
      };
    } catch {
      return {};
    }
  }

  if (safeGet(local, LEGACY_AUTH_PROMPT_DISMISSED_KEY) === '1') {
    safeRemove(local, LEGACY_AUTH_PROMPT_DISMISSED_KEY);
    const migrated: AuthPromptPersistedState = {
      lastDismissedAt: now,
      lastDismissedDate: getLocalDateKey(now),
    };
    safeSet(local, AUTH_PROMPT_STATE_KEY, JSON.stringify(migrated));
    return migrated;
  }

  return {};
}

export function saveAuthPromptState(
  local: StorageLike | null,
  state: AuthPromptPersistedState
): void {
  safeSet(local, AUTH_PROMPT_STATE_KEY, JSON.stringify(state));
}

export function recordEarnBannerDismissed(
  local: StorageLike | null,
  now: number,
  session?: StorageLike | null
): EarnBannerPersistedState {
  const today = getLocalDateKey(now);
  const current = loadEarnBannerState(local);
  const next: EarnBannerPersistedState = {
    ...current,
    lastDismissedAt: now,
    lastDismissedDate: today,
  };
  saveEarnBannerState(local, next);
  safeSet(local, `${PROMO_BANNER_COOLDOWN_PREFIX}dashboard-earn`, today);
  if (session !== undefined) {
    safeSet(session, BANNER_SESSION_SLOT_KEY, 'dismissed', true);
  }
  return next;
}

export function recordAuthPromptDismissed(
  local: StorageLike | null,
  now: number,
  session?: StorageLike | null
): AuthPromptPersistedState {
  const today = getLocalDateKey(now);
  const next: AuthPromptPersistedState = {
    lastDismissedAt: now,
    lastDismissedDate: today,
  };
  saveAuthPromptState(local, next);
  safeSet(local, `${PROMO_BANNER_COOLDOWN_PREFIX}dashboard-auth`, today);
  if (session !== undefined) {
    safeSet(session, BANNER_SESSION_SLOT_KEY, 'dismissed', true);
  }
  return next;
}

function isDismissedToday(
  dismissedDate: string | undefined,
  dismissedAt: number | undefined,
  now: number,
  fallbackCooldownMs: number
): boolean {
  const today = getLocalDateKey(now);
  if (dismissedDate) {
    return dismissedDate === today;
  }
  if (!dismissedAt || fallbackCooldownMs <= 0) return false;
  return getLocalDateKey(dismissedAt) === today || now - dismissedAt < fallbackCooldownMs;
}

function readLastShownSlot(local: StorageLike | null): DashboardBannerSlot | null {
  const raw = safeGet(local, BANNER_LAST_SHOWN_SLOT_KEY);
  return raw === 'save-progress' || raw === 'earn' ? raw : null;
}

/**
 * Resolves which top dashboard banner should be shown for the current visit/session.
 *
 * Rules:
 * - Kids AgeTrack (`track === 'kids'` or `learnerFor === 'child'`) never shows referrals.
 * - Closing or auto-hiding (30s timer) hides a banner until the next local calendar day.
 * - Chosen banner stays pinned in `sessionStorage` within the same session (no flicker).
 * - Guests alternate between Save Progress and Refer & Earn by `lastShownSlot`.
 * - Storage failures fall back transparently to in-memory Maps.
 */
export function resolveDashboardBannerState(
  input: BannerEligibilityInput
): ResolvedDashboardBanners {
  const {
    now,
    isGuest,
    canShowAuthPrompt,
    track,
    learnerFor,
    local,
    session,
    dismissCooldownMs = EARN_BANNER_DISMISS_COOLDOWN_MS,
    showCooldownMs = EARN_BANNER_SHOW_COOLDOWN_MS,
    authDismissCooldownMs = AUTH_PROMPT_DISMISS_COOLDOWN_MS,
  } = input;

  const isKidsRestricted = isKidsRestrictedTrack({ track, learnerFor });
  const earnState = loadEarnBannerState(local);
  const authState = loadAuthPromptState(local, now);

  const earnDismissedToday =
    isDismissedToday(earnState.lastDismissedDate, earnState.lastDismissedAt, now, dismissCooldownMs) ||
    isBannerHiddenForToday('dashboard-earn', now, local);
  const authDismissedToday =
    isDismissedToday(authState.lastDismissedDate, authState.lastDismissedAt, now, authDismissCooldownMs) ||
    isBannerHiddenForToday('dashboard-auth', now, local);

  const earnShownToday =
    typeof earnState.lastShownAt === 'number' &&
    (getLocalDateKey(earnState.lastShownAt) === getLocalDateKey(now) ||
      (showCooldownMs > 0 && now - earnState.lastShownAt < showCooldownMs));

  const authEligible = isGuest && canShowAuthPrompt && !authDismissedToday;
  const sessionSlot = safeGet(
    session,
    BANNER_SESSION_SLOT_KEY,
    true
  ) as InternalSessionBannerSlot | null;

  if (sessionSlot === 'dismissed') {
    return {
      slot: 'none',
      showEarnBanner: false,
      showAuthPrompt: false,
      isKidsRestricted,
      earnState,
      authState,
    };
  }
  if (sessionSlot === 'earn' && !isKidsRestricted && !earnDismissedToday) {
    return {
      slot: 'earn',
      showEarnBanner: true,
      showAuthPrompt: false,
      isKidsRestricted,
      earnState,
      authState,
    };
  }
  if (sessionSlot === 'save-progress' && authEligible) {
    return {
      slot: 'save-progress',
      showEarnBanner: false,
      showAuthPrompt: true,
      isKidsRestricted,
      earnState,
      authState,
    };
  }

  const earnEligible = !isKidsRestricted && !earnDismissedToday && !earnShownToday;

  let chosen: DashboardBannerSlot = 'none';
  if (authEligible && earnEligible) {
    chosen = readLastShownSlot(local) === 'save-progress' ? 'earn' : 'save-progress';
  } else if (earnEligible) {
    chosen = 'earn';
  } else if (authEligible) {
    chosen = 'save-progress';
  }

  let nextEarnState = earnState;
  if (chosen === 'earn') {
    nextEarnState = {
      ...earnState,
      lastShownAt: now,
    };
    saveEarnBannerState(local, nextEarnState);
  }
  if (chosen === 'earn' || chosen === 'save-progress') {
    safeSet(local, BANNER_LAST_SHOWN_SLOT_KEY, chosen);
  }

  safeSet(session, BANNER_SESSION_SLOT_KEY, chosen, true);

  return {
    slot: chosen,
    showEarnBanner: chosen === 'earn',
    showAuthPrompt: chosen === 'save-progress',
    isKidsRestricted,
    earnState: nextEarnState,
    authState,
  };
}
