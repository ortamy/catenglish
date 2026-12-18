export interface AppBuildInfo {
  version: string;
  commit: string;
  branch: string;
  builtAt: string;
  isProduction: boolean;
}

function normalizeShortCommit(raw: string | undefined): string {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) return '';
  if (/^[0-9a-f]{10,40}$/i.test(cleaned)) {
    return cleaned.slice(0, 7);
  }
  return cleaned.slice(0, 24);
}

export function formatBuildBadgeLabel(info: Pick<AppBuildInfo, 'version' | 'commit' | 'branch'>): string {
  const baseVersion = `v${info.version || '1.0.0'}`;
  const parts = [baseVersion];
  if (info.branch && info.branch !== 'unknown') {
    parts.push(info.branch);
  }
  if (info.commit && info.commit !== 'unknown') {
    parts.push(info.commit);
  }
  return parts.join(' · ');
}

export function getClientBuildInfo(): AppBuildInfo {
  const metaEnv =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | boolean | undefined> }).env
      ? (import.meta as unknown as { env: Record<string, string | boolean | undefined> }).env
      : {};

  const rawVersion =
    typeof metaEnv.VITE_APP_VERSION === 'string' && metaEnv.VITE_APP_VERSION.trim()
      ? metaEnv.VITE_APP_VERSION.trim()
      : '1.0.0';
  const rawCommit =
    typeof metaEnv.VITE_APP_COMMIT === 'string' ? metaEnv.VITE_APP_COMMIT : '';
  const rawBranch =
    typeof metaEnv.VITE_APP_BRANCH === 'string' ? metaEnv.VITE_APP_BRANCH.trim() : '';
  const rawBuiltAt =
    typeof metaEnv.VITE_APP_BUILT_AT === 'string' ? metaEnv.VITE_APP_BUILT_AT.trim() : '';

  return {
    version: rawVersion,
    commit: normalizeShortCommit(rawCommit) || 'workspace',
    branch: rawBranch || 'workspace',
    builtAt: rawBuiltAt || '',
    isProduction: Boolean(metaEnv.PROD),
  };
}
