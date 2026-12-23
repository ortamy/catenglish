/**
 * Runtime feature flags for staged P0 rollouts.
 * Defaults to `false` so experimental layers stay hidden unless explicitly enabled.
 * Turning a flag off hides the UI layer cleanly without deleting persisted user data.
 */

export const MEOWBOUND_LOCAL_FLAG_KEY = 'catenglish_ff_meowbound_v1';

export function isMeowboundEnabled(envValue?: string | boolean): boolean {
  if (typeof envValue === 'boolean') return envValue;
  if (typeof envValue === 'string') {
    const normalized = envValue.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }

  try {
    const rawEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env
      ?.VITE_MEOWBOUND_ENABLED;
    if (rawEnv === 'true' || rawEnv === true || rawEnv === '1') return true;
  } catch {
    // Non-Vite Node/tsx environment
  }

  if (typeof window !== 'undefined') {
    try {
      const qs = new URLSearchParams(window.location.search).get('meowbound');
      if (qs === '1' || qs === 'true') return true;
      if (qs === '0' || qs === 'false') return false;
      const stored = window.localStorage?.getItem(MEOWBOUND_LOCAL_FLAG_KEY);
      if (stored === 'true' || stored === '1') return true;
    } catch {
      // Ignore storage access failures
    }
  }

  return false;
}
