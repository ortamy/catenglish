import type { CryptoItemId } from '../types/cryptoStore.ts';
import type { UserProgress } from '../types/learning.ts';
import { redactCloudProgress } from './cloudProgressPrivacy.ts';
import {
  generateReferralCode,
  normalizeReferralCode,
} from './socialGrowthEngine.ts';

export interface StoredAccountRecord {
  emailNormalized: string;
  emailDisplay: string;
  playerId: string;
  nickname: string;
  saltHex: string;
  passcodeHashHex: string;
  linkedAt: string;
  lastSyncedAt: string;
  referralCode?: string;
  referredByCode?: string | null;
  referralCount?: number;
  referralCoinsEarned?: number;
  referralMilestoneGrantedToReferrer?: boolean;
  referralMilestonesCompleted?: number;
  verifiedCryptoItemIds?: CryptoItemId[];
  progress: UserProgress;
}

export interface StoredSessionRecord {
  tokenHashHex: string;
  emailNormalized: string;
  playerId: string;
  createdAtIso: string;
  expiresAt: number;
}

export interface StoredClaimedSocialPost {
  emailNormalized: string | null;
  playerId: string;
  claimedAtIso: string;
}

export interface StoredSocialActorQuota {
  lastClaimMs: number;
  claimCount: number;
}

export interface StoredCryptoRedemption {
  emailNormalized: string;
  itemId: CryptoItemId;
  redeemedAt: string;
}

export interface StoredAccountFile {
  version: 3;
  accounts: Record<string, StoredAccountRecord>;
  sessions: Record<string, StoredSessionRecord>;
  referralCodes: Record<string, string>;
  claimedSocialPosts: Record<string, StoredClaimedSocialPost>;
  socialCooldownByActor: Record<string, StoredSocialActorQuota>;
  claimedCryptoPayments: Record<string, StoredCryptoRedemption>;
}

export interface AccountPersistenceAdapter {
  // File/memory exist only in explicit test fixtures; the server always uses Supabase.
  readonly driver: 'supabase' | 'file' | 'memory';
  readonly description: string;
  load(): Promise<StoredAccountFile>;
  save(data: StoredAccountFile): Promise<void>;
}

export function createEmptyStoredAccountFile(): StoredAccountFile {
  return {
    version: 3,
    accounts: {},
    sessions: {},
    referralCodes: {},
    claimedSocialPosts: {},
    socialCooldownByActor: {},
    claimedCryptoPayments: {},
  };
}

export function migrateStoredAccountFile(raw: unknown): StoredAccountFile {
  const empty = createEmptyStoredAccountFile();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return empty;
  }
  const parsed = raw as Partial<StoredAccountFile>;
  const accounts =
    parsed.accounts && typeof parsed.accounts === 'object' ? { ...parsed.accounts } : {};
  const referralCodes: Record<string, string> =
    parsed.referralCodes && typeof parsed.referralCodes === 'object'
      ? { ...parsed.referralCodes }
      : {};

  // Ensure every existing account has an indexed referral code (v1/v2 migration)
  for (const [emailKey, rec] of Object.entries(accounts)) {
    if (!rec || typeof rec !== 'object') continue;
    if (rec.progress) rec.progress = redactCloudProgress(rec.progress);
    const candidateCode =
      normalizeReferralCode(rec.referralCode) ??
      normalizeReferralCode(rec.progress?.socialGrowth?.myReferralCode) ??
      generateReferralCode(emailKey);
    rec.referralCode = candidateCode;
    if (!referralCodes[candidateCode]) {
      referralCodes[candidateCode] = emailKey;
    }
  }

  const rawSessions =
    parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {};
  const sessions: Record<string, StoredSessionRecord> = {};
  for (const [hashKey, sess] of Object.entries(rawSessions)) {
    if (
      sess &&
      typeof sess === 'object' &&
      typeof sess.tokenHashHex === 'string' &&
      typeof sess.emailNormalized === 'string' &&
      typeof sess.expiresAt === 'number' &&
      sess.expiresAt > 0 &&
      accounts[sess.emailNormalized]
    ) {
      sessions[hashKey] = sess;
    }
  }

  const claimedCryptoPayments: Record<string, StoredCryptoRedemption> = {};
  for (const [txid, redemption] of Object.entries(parsed.claimedCryptoPayments ?? {})) {
    if (/^[0-9a-f]{64}$/i.test(txid) && redemption &&
        typeof redemption.emailNormalized === 'string' &&
        typeof redemption.itemId === 'string' && typeof redemption.redeemedAt === 'string') {
      claimedCryptoPayments[txid.toLowerCase()] = redemption;
    }
  }

  return {
    version: 3,
    accounts,
    claimedCryptoPayments,
    sessions,
    referralCodes,
    claimedSocialPosts:
      parsed.claimedSocialPosts && typeof parsed.claimedSocialPosts === 'object'
        ? parsed.claimedSocialPosts
        : {},
    socialCooldownByActor:
      parsed.socialCooldownByActor && typeof parsed.socialCooldownByActor === 'object'
        ? parsed.socialCooldownByActor
        : {},
  };
}

/** A known compare-and-swap miss; no write occurred. Safe to reload and retry. */
export class AccountStorageConflictError extends Error {
  constructor() {
    super('Account snapshot changed. Retry with fresh progress.');
    this.name = 'AccountStorageConflictError';
  }
}

/** Server-only bounded Supabase REST transport. No client SDK/service key is bundled. */
export class SupabaseAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'supabase' as const;
  readonly description = 'Catenglish Supabase private account store (revision CAS)';
  private readonly baseUrl: string;
  private readonly serviceKey: string;
  private readonly revisions = new WeakMap<StoredAccountFile, number>();
  constructor(config: { url: string; serviceKey: string; projectRef: string; fetcher?: typeof fetch }) {
    let url: URL;
    try { url = new URL(config.url); }
    catch { throw new Error('CATENGLISH_SUPABASE_URL must be the dedicated HTTPS Supabase project origin.'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash ||
        url.pathname !== '/' || !/^[a-z0-9-]+\.supabase\.co$/i.test(url.hostname) || url.port) {
      throw new Error('CATENGLISH_SUPABASE_URL must be the dedicated HTTPS Supabase project origin.');
    }
    const key = config.serviceKey.trim();
    // Accept the supported server key formats, not the publishable/anon key.
    let validRole = key.startsWith('sb_secret_');
    if (!validRole && key.split('.').length === 3) {
      try {
        validRole = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8')).role === 'service_role';
      } catch { /* reject malformed JWT */ }
    }
    if (!validRole) throw new Error('CATENGLISH_SUPABASE_SERVICE_ROLE_KEY requires a server-only service key.');
    if (!/^[a-z0-9-]+$/.test(config.projectRef) || url.hostname !== `${config.projectRef}.supabase.co`) {
      throw new Error('Catenglish storage requires the explicitly selected dedicated Supabase project.');
    }
    this.baseUrl = url.origin;
    this.serviceKey = key;
    this.fetcher = config.fetcher ?? fetch;
  }
  private readonly fetcher: typeof fetch;

  private async rpc(name: 'catenglish_account_store_read' | 'catenglish_account_store_write' | 'catenglish_studio_read' | 'catenglish_studio_business_read' | 'catenglish_record_product_event' | 'catenglish_platega_ready' | 'catenglish_platega_start' | 'catenglish_platega_read' | 'catenglish_platega_bind' | 'catenglish_platega_apply' | 'catenglish_owner_fitting_read' | 'catenglish_owner_fitting_write' | 'catenglish_owner_loadout_read' | 'catenglish_owner_loadout_write' | 'catenglish_multiplayer_status' | 'catenglish_multiplayer_bans_list' | 'catenglish_multiplayer_ban_write', body: object): Promise<unknown> {
    const headers: Record<string, string> = {
      apikey: this.serviceKey, 'Content-Type': 'application/json', Accept: 'application/json',
    };
    // New opaque sb_secret_ API keys are routed via the gateway apikey header.
    // Legacy service_role JWTs also use the Authorization bearer header.
    if (!this.serviceKey.startsWith('sb_secret_')) headers.Authorization = `Bearer ${this.serviceKey}`;
    const response = await this.fetcher(`${this.baseUrl}/rest/v1/rpc/${name}`, {
      method: 'POST', headers, body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000), redirect: 'error',
    });
    if (!response.ok) throw new Error(`Catenglish account storage unavailable (HTTP ${response.status}).`);
    return response.json();
  }

  async plategaReady(): Promise<boolean> {
    // Constructor binds the explicitly selected durable project. SQL also
    // requires a registered account; the separate merchant/live gates still apply.
    return (await this.rpc('catenglish_platega_ready', {})) === true;
  }
  plategaStart(hash:string, request:string, tariff:string) {
    return this.rpc('catenglish_platega_start',{p_hash:hash,p_request:request,p_tariff:tariff});
  }
  plategaRead(hash:string, order:string) {
    return this.rpc('catenglish_platega_read',{p_hash:hash,p_order:order});
  }
  plategaBind(order:string, provider:string, url:string) {
    return this.rpc('catenglish_platega_bind',{p_order:order,p_provider:provider,p_url:url});
  }
  plategaApply(v:{orderId:string;providerId:string;amount:number;currency:string;status:string},eventKey:string) {
    return this.rpc('catenglish_platega_apply',{p_order:v.orderId,p_provider:v.providerId,p_amount:v.amount,p_currency:v.currency,p_status:v.status,p_event_key:eventKey});
  }

  readOwnerFitting(tokenHash: string): Promise<unknown> {
    if (!/^[a-f0-9]{64}$/.test(tokenHash)) return Promise.resolve({authorized:false});
    return this.rpc('catenglish_owner_fitting_read',{p_token_hash:tokenHash});
  }
  writeOwnerFitting(tokenHash: string, descriptor:{kind:string;id:string}|null): Promise<unknown> {
    if (!/^[a-f0-9]{64}$/.test(tokenHash)) return Promise.resolve({authorized:false});
    return this.rpc('catenglish_owner_fitting_write',{p_token_hash:tokenHash,p_kind:descriptor?.kind??null,p_item_id:descriptor?.id??null});
  }

  readOwnerLoadout(tokenHash:string):Promise<unknown>{
    if(!/^[a-f0-9]{64}$/.test(tokenHash))return Promise.resolve({authorized:false});
    return this.rpc('catenglish_owner_loadout_read',{p_token_hash:tokenHash});
  }
  writeOwnerLoadout(tokenHash:string,loadout:{kind:string;id:string}[]):Promise<unknown>{
    if(!/^[a-f0-9]{64}$/.test(tokenHash))return Promise.resolve({authorized:false});
    return this.rpc('catenglish_owner_loadout_write',{p_token_hash:tokenHash,p_loadout:loadout});
  }

  multiplayerStatus(hash: string): Promise<unknown> {
    return this.rpc('catenglish_multiplayer_status',{p_hash:hash});
  }
  multiplayerBans(hash: string): Promise<unknown> {
    return this.rpc('catenglish_multiplayer_bans_list',{p_hash:hash});
  }
  multiplayerBanWrite(hash:string, targetHash:string|null, banId:string|null, reason:string, durationSeconds:number|null, permanent:boolean, unban:boolean):Promise<unknown>{
    return this.rpc('catenglish_multiplayer_ban_write',{p_hash:hash,p_target_hash:targetHash,p_ban_id:banId,p_reason:reason,p_duration_seconds:durationSeconds,p_permanent:permanent,p_unban:unban});
  }

  // Reuse the deployed server-authoritative Studio role check, without exposing its user rows.
  async readOwnerQaCapability(tokenHash: string): Promise<boolean> {
    if (!/^[a-f0-9]{64}$/.test(tokenHash)) return false;
    const result = await this.rpc('catenglish_studio_read', {
      p_token_hash: tokenHash, p_days: 7, p_limit: 1, p_offset: 0,
    });
    return !!result && typeof result === 'object' && (result as { authorized?: unknown }).authorized === true;
  }

  async readStudio(tokenHash: string, days: number, offset: number): Promise<unknown> {
    if (!/^[a-f0-9]{64}$/.test(tokenHash)) return { authorized: false };
    const base = await this.rpc('catenglish_studio_read', {
      p_token_hash: tokenHash, p_days: days, p_limit: 50, p_offset: offset,
    });
    if (!base || typeof base !== 'object' || (base as { authorized?: boolean }).authorized !== true) return base;
    // Older/staged databases may not yet have the payment reporting RPC. Never invent zero metrics.
    try {
      const business = await this.rpc('catenglish_studio_business_read', {
        p_token_hash: tokenHash, p_days: days,
      });
      return {...base, business: business && typeof business === 'object' && (business as { authorized?: boolean }).authorized === true ? business : null};
    } catch { return {...base,business:null}; }
  }

  async recordProductEvent(name: string): Promise<boolean> {
    return (await this.rpc('catenglish_record_product_event', { p_name: name })) === true;
  }

  async load(): Promise<StoredAccountFile> {
    const value = await this.rpc('catenglish_account_store_read', {}) as {
      revision?: unknown; payload?: unknown;
    } | null;
    const payload = value?.payload as Record<string, unknown> | undefined;
    const fields = ['accounts', 'sessions', 'referralCodes', 'claimedSocialPosts',
      'socialCooldownByActor', 'claimedCryptoPayments'];
    if (!value || typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) ||
        value.revision < 0 || !payload || payload.version !== 3 ||
        fields.some((key) => !payload[key] || typeof payload[key] !== 'object' || Array.isArray(payload[key]))) {
      throw new Error('Catenglish account storage returned an invalid snapshot.');
    }
    const snapshot = migrateStoredAccountFile(payload);
    this.revisions.set(snapshot, value.revision);
    return snapshot;
  }

  // Every HTTP startup validates a read from the exact dedicated project.
  // Empty initial stores are allowed by the explicit project selection;
  // this never initializes, resets, imports or writes an existing store.
  async verifyStorageReady(): Promise<void> {
    await this.load();
  }

  async save(data: StoredAccountFile): Promise<void> {
    const revision = this.revisions.get(data);
    if (revision === undefined) throw new Error('Account storage write requires its own fresh loaded snapshot.');
    const result = await this.rpc('catenglish_account_store_write', {
      p_expected_revision: revision, p_payload: data,
    });
    if (result === false) throw new AccountStorageConflictError();
    if (result !== true) throw new Error('Invalid account storage write confirmation.');
    this.revisions.set(data, revision + 1);
  }
}

/** Single server runtime. No driver selector and no local/cloud fallback.
 * Keep the deployed project-ref setting name for compatibility: it binds
 * identity and never requests a new/reset database on process restart. */
export function createAccountPersistenceAdapterFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): SupabaseAccountPersistenceAdapter {
  const projectRef = env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF?.trim() || '';
  if (!projectRef) throw new Error('CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF must identify the dedicated Supabase project.');
  return new SupabaseAccountPersistenceAdapter({
    url: env.CATENGLISH_SUPABASE_URL?.trim() || '',
    serviceKey: env.CATENGLISH_SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
    projectRef,
  });
}
