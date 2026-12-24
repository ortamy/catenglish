function readEnvFlagValue(key: string): string | undefined {
  const metaEnv = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  )?.env;
  if (metaEnv && typeof metaEnv[key] === 'string') {
    return metaEnv[key];
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key];
  }
  return undefined;
}

const DISABLED_FLAG_VALUES = new Set(['false', '0', 'off', 'no', 'disabled']);
const ENABLED_FLAG_VALUES = new Set(['true', '1', 'on', 'yes', 'enabled']);

/**
 * Gated behind `VITE_MEOWBOUND_ENABLED` (`false` by default; supports `?meowbound=1` override).
 */
export function isMeowboundEnabled(override?: string | null): boolean {
  if (override === undefined && typeof window !== 'undefined') {
    try {
      const q = new URLSearchParams(window.location.search).get('meowbound')?.trim().toLowerCase();
      if (q && ENABLED_FLAG_VALUES.has(q)) return true;
      if (q && DISABLED_FLAG_VALUES.has(q)) return false;
    } catch {
      // ignore URL parsing errors
    }
  }

  const raw =
    override !== undefined
      ? override
      : readEnvFlagValue('VITE_MEOWBOUND_ENABLED') ?? readEnvFlagValue('MEOWBOUND_ENABLED');

  if (!raw) return false;
  return ENABLED_FLAG_VALUES.has(String(raw).trim().toLowerCase());
}

/**
 * Rollback flag for the Meowland Resident Pass card (`variant="pass"`) in ProfileView.
 * Defaults to enabled unless `VITE_MEOWLAND_PASS_CARD` (or `MEOWLAND_PASS_CARD`) is explicitly disabled.
 */
export function isMeowlandPassCardEnabled(override?: string | null): boolean {
  const raw =
    override !== undefined
      ? override
      : readEnvFlagValue('VITE_MEOWLAND_PASS_CARD') ?? readEnvFlagValue('MEOWLAND_PASS_CARD');

  if (raw === undefined || raw === null) {
    return true;
  }

  const normalized = String(raw).trim().toLowerCase();
  if (!normalized) {
    return true;
  }
  return !DISABLED_FLAG_VALUES.has(normalized);
}
