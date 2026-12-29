import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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
  readonly driver: 'file' | 'firestore' | 'postgres' | 'supabase' | 'memory';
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

export class MemoryAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'memory' as const;
  readonly description = 'In-memory ephemeral store (tests)';
  private state: StoredAccountFile;

  constructor(initial?: StoredAccountFile) {
    this.state = initial
      ? migrateStoredAccountFile(structuredClone(initial))
      : createEmptyStoredAccountFile();
  }

  async load(): Promise<StoredAccountFile> {
    return migrateStoredAccountFile(structuredClone(this.state));
  }

  async save(data: StoredAccountFile): Promise<void> {
    this.state = migrateStoredAccountFile(structuredClone(data));
  }
}

export class FileAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'file' as const;
  readonly description: string;
  private readonly baseDir: string;
  private readonly storePath: string;

  constructor(dataDir: string) {
    this.baseDir = path.resolve(dataDir);
    const candidate = path.resolve(this.baseDir, 'accounts.json');
    if (!candidate.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid account store path configuration.');
    }
    this.storePath = candidate;
    this.description = `Local atomic JSON file (${this.storePath})`;
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  async load(): Promise<StoredAccountFile> {
    try {
      const raw = await fs.promises.readFile(this.storePath, 'utf8');
      return migrateStoredAccountFile(JSON.parse(raw));
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') return createEmptyStoredAccountFile();
      throw new Error('Local account storage could not be read.');
    }
  }

  async save(data: StoredAccountFile): Promise<void> {
    await fs.promises.mkdir(this.baseDir, { recursive: true });
    const tmpPath = path.resolve(
      this.baseDir,
      `accounts.${process.pid}.${Date.now()}.${Math.floor(Math.random() * 10000)}.tmp`
    );
    if (!tmpPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Confined path check failed.');
    }
    await fs.promises.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.promises.rename(tmpPath, this.storePath);
  }
}

interface ServiceAccountJson {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface FirestoreAdapterConfig {
  projectId: string;
  collection?: string;
  documentId?: string;
  emulatorHost?: string;
  serviceAccountJson?: string;
}

export class FirestoreRestAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'firestore' as const;
  readonly description: string;
  private readonly projectId: string;
  private readonly collection: string;
  private readonly documentId: string;
  private readonly emulatorHost: string | null;
  private readonly serviceAccountJson: string | null;
  private cachedToken: { accessToken: string; expiresAtMs: number } | null = null;

  constructor(config: FirestoreAdapterConfig) {
    this.projectId = config.projectId.trim();
    if (!/^[a-zA-Z0-9_-]{3,80}$/.test(this.projectId)) {
      throw new Error('Invalid Firestore projectId.');
    }
    this.collection = (config.collection || 'catenglish_auth').replace(/[^a-zA-Z0-9_-]/g, '');
    this.documentId = (config.documentId || 'store_v3').replace(/[^a-zA-Z0-9_-]/g, '');
    this.emulatorHost = config.emulatorHost?.trim() || null;
    this.serviceAccountJson = config.serviceAccountJson?.trim() || null;
    this.description = this.emulatorHost
      ? `Firestore Emulator (${this.projectId}/${this.collection}/${this.documentId})`
      : `Google Cloud Firestore REST (${this.projectId}/${this.collection}/${this.documentId})`;
  }

  private getDocumentUrl(): string {
    const docPath = `projects/${encodeURIComponent(this.projectId)}/databases/(default)/documents/${encodeURIComponent(this.collection)}/${encodeURIComponent(this.documentId)}`;
    if (this.emulatorHost) {
      const cleanHost = this.emulatorHost.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
      return `http://${cleanHost}/v1/${docPath}`;
    }
    return `https://firestore.googleapis.com/v1/${docPath}`;
  }

  private async getAccessToken(): Promise<string> {
    if (this.emulatorHost) return 'owner';
    if (this.cachedToken && Date.now() < this.cachedToken.expiresAtMs - 60_000) {
      return this.cachedToken.accessToken;
    }

    // Option 1: Service account credentials JSON from env or GOOGLE_APPLICATION_CREDENTIALS file
    let rawSa = this.serviceAccountJson;
    if (!rawSa && process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim()) {
      const credPath = path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS.trim());
      rawSa = await fs.promises.readFile(credPath, 'utf8');
    }

    if (rawSa) {
      const sa = JSON.parse(rawSa) as ServiceAccountJson;
      const nowSec = Math.floor(Date.now() / 1000);
      const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';
      const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString(
        'base64url'
      );
      const claim = Buffer.from(
        JSON.stringify({
          iss: sa.client_email,
          scope: 'https://www.googleapis.com/auth/datastore',
          aud: tokenUri,
          iat: nowSec,
          exp: nowSec + 3600,
        })
      ).toString('base64url');
      const unsigned = `${header}.${claim}`;
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(unsigned);
      const sig = signer.sign(sa.private_key).toString('base64url');
      const assertion = `${unsigned}.${sig}`;

      const tokenRes = await fetch(tokenUri, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion,
        }).toString(),
      });
      if (!tokenRes.ok) {
        throw new Error(`Firestore service account token error (${tokenRes.status}).`);
      }
      const tokenData = (await tokenRes.json()) as { access_token: string; expires_in?: number };
      this.cachedToken = {
        accessToken: tokenData.access_token,
        expiresAtMs: Date.now() + (tokenData.expires_in ?? 3600) * 1000,
      };
      return this.cachedToken.accessToken;
    }

    // Option 2: Cloud Run / GCE Metadata Server default service account token
    const metaRes = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      { headers: { 'Metadata-Flavor': 'Google' } }
    );
    if (!metaRes.ok) {
      throw new Error(`Cloud metadata token fetch failed (${metaRes.status}).`);
    }
    const metaData = (await metaRes.json()) as { access_token: string; expires_in?: number };
    this.cachedToken = {
      accessToken: metaData.access_token,
      expiresAtMs: Date.now() + (metaData.expires_in ?? 3600) * 1000,
    };
    return this.cachedToken.accessToken;
  }

  async load(): Promise<StoredAccountFile> {
    const token = await this.getAccessToken();
    const res = await fetch(this.getDocumentUrl(), {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (res.status === 404) {
      return createEmptyStoredAccountFile();
    }
    if (!res.ok) {
      throw new Error(`Firestore load failed (${res.status}).`);
    }
    const doc = (await res.json()) as {
      fields?: { payload?: { stringValue?: string } };
    };
    const rawPayload = doc.fields?.payload?.stringValue;
    if (!rawPayload) return createEmptyStoredAccountFile();
    return migrateStoredAccountFile(JSON.parse(rawPayload));
  }

  async save(data: StoredAccountFile): Promise<void> {
    const token = await this.getAccessToken();
    const res = await fetch(this.getDocumentUrl(), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        fields: {
          version: { integerValue: '3' },
          updatedAt: { stringValue: new Date().toISOString() },
          payload: { stringValue: JSON.stringify(data) },
        },
      }),
    });
    if (!res.ok) {
      throw new Error(`Firestore save failed (${res.status}).`);
    }
  }
}

interface MinimalPgPool {
  query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

export class PostgresAccountPersistenceAdapter implements AccountPersistenceAdapter {
  readonly driver = 'postgres' as const;
  readonly description = 'PostgreSQL durable KV table (catenglish_auth_store)';
  private readonly connectionString: string;
  private readonly storeKey: string;
  private poolPromise: Promise<MinimalPgPool> | null = null;
  private schemaReady = false;

  constructor(connectionString: string, storeKey = 'store_v3') {
    if (!connectionString.trim()) {
      throw new Error('DATABASE_URL is required for PostgresAccountPersistenceAdapter.');
    }
    this.connectionString = connectionString.trim();
    this.storeKey = storeKey;
  }

  private async getPool(): Promise<MinimalPgPool> {
    if (!this.poolPromise) {
      this.poolPromise = (async () => {
        const pgPkg = 'pg';
        const mod = (await import(/* @vite-ignore */ pgPkg)) as {
          Pool: new (opts: { connectionString: string; max?: number }) => MinimalPgPool;
        };
        return new mod.Pool({ connectionString: this.connectionString, max: 5 });
      })();
    }
    const pool = await this.poolPromise;
    if (!this.schemaReady) {
      await pool.query(
        'CREATE TABLE IF NOT EXISTS catenglish_auth_store (store_key TEXT PRIMARY KEY, payload JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())'
      );
      this.schemaReady = true;
    }
    return pool;
  }

  async load(): Promise<StoredAccountFile> {
    const pool = await this.getPool();
    const res = await pool.query(
      'SELECT payload FROM catenglish_auth_store WHERE store_key = $1',
      [this.storeKey]
    );
    const row = res.rows[0];
    if (!row || !row.payload) {
      return createEmptyStoredAccountFile();
    }
    const parsed =
      typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
    return migrateStoredAccountFile(parsed);
  }

  async save(data: StoredAccountFile): Promise<void> {
    const pool = await this.getPool();
    await pool.query(
      'INSERT INTO catenglish_auth_store (store_key, payload, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (store_key) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()',
      [this.storeKey, JSON.stringify(data)]
    );
  }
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
  private readonly minimumImportedAccounts: number | undefined;
  private readonly freshStartApproved: boolean;
  constructor(config: { url: string; serviceKey: string; fetcher?: typeof fetch;
    importGate?: { projectRef: string; minimumAccounts: number }; freshStartProjectRef?: string }) {
    const url = new URL(config.url);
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
    if (config.importGate) {
      const { projectRef, minimumAccounts } = config.importGate;
      if (!/^[a-z0-9-]+$/.test(projectRef) || url.hostname !== `${projectRef}.supabase.co` ||
          !Number.isSafeInteger(minimumAccounts) || minimumAccounts < 1) {
        throw new Error('Invalid Catenglish imported-store project or expected account count.');
      }
      this.minimumImportedAccounts = minimumAccounts;
    }
    if (config.freshStartProjectRef && (config.importGate || !/^[a-z0-9-]+$/.test(config.freshStartProjectRef) ||
        url.hostname !== `${config.freshStartProjectRef}.supabase.co`)) {
      throw new Error('Fresh start requires the explicitly selected Catenglish project and no import gate.');
    }
    this.freshStartApproved = Boolean(config.freshStartProjectRef);
    this.baseUrl = url.origin;
    this.serviceKey = key;
    this.fetcher = config.fetcher ?? fetch;
  }
  private readonly fetcher: typeof fetch;

  private async rpc(name: 'catenglish_account_store_read' | 'catenglish_account_store_write' | 'catenglish_studio_read' | 'catenglish_studio_business_read' | 'catenglish_record_product_event' | 'catenglish_platega_ready' | 'catenglish_platega_start' | 'catenglish_platega_read' | 'catenglish_platega_bind' | 'catenglish_platega_apply', body: object): Promise<unknown> {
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
    // Only an explicitly approved durable account store can accept money; SQL also requires a registered account.
    return (this.minimumImportedAccounts !== undefined || this.freshStartApproved) && (await this.rpc('catenglish_platega_ready', {})) === true;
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

  // Verify a new deployment cannot begin serving against an empty, wrong or
  // unreachable database. A count floor is checked on startup, not on every
  // successful account save. It supplements (never replaces) full import readback.
  async verifyStorageReady(): Promise<void> {
    const snapshot = await this.load();
    const revision = this.revisions.get(snapshot);
    if (this.minimumImportedAccounts !== undefined &&
        ((revision ?? 0) < 1 || Object.keys(snapshot.accounts).length < this.minimumImportedAccounts)) {
      throw new Error('Catenglish imported-store readiness check failed; do not switch production.');
    }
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

export function createAccountPersistenceAdapterFromEnv(
  fallbackDataDir: string
): AccountPersistenceAdapter {
  const driver = (process.env.AUTH_STORAGE_DRIVER || 'auto').trim().toLowerCase();

  if (driver === 'supabase') {
    const projectRef = process.env.CATENGLISH_SUPABASE_MIGRATION_PROJECT_REF?.trim() || '';
    const count = process.env.CATENGLISH_SUPABASE_MIN_IMPORTED_ACCOUNTS?.trim() || '';
    const requireImportGate = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE) ||
      process.env.SERVE_DIST === 'true';
    const freshStartProjectRef = process.env.CATENGLISH_SUPABASE_FRESH_START_PROJECT_REF?.trim() || '';
    if (freshStartProjectRef && (projectRef || count)) throw new Error('Choose either fresh start or verified migration, not both.');
    if (!freshStartProjectRef && (requireImportGate || projectRef || count) &&
        (!projectRef || !/^[1-9][0-9]*$/.test(count) || !Number.isSafeInteger(Number(count)))) {
      throw new Error('Production Supabase requires the verified migration project ref and a positive imported account count.');
    }
    return new SupabaseAccountPersistenceAdapter({
      importGate: projectRef && count ? { projectRef, minimumAccounts: Number(count) } : undefined,
      freshStartProjectRef: freshStartProjectRef || undefined,
      url: process.env.CATENGLISH_SUPABASE_URL?.trim() || '',
      serviceKey: process.env.CATENGLISH_SUPABASE_SERVICE_ROLE_KEY?.trim() || '',
    });
  }

  if (driver === 'memory') {
    return new MemoryAccountPersistenceAdapter();
  }

  if (driver === 'postgres') {
    const databaseUrl = process.env.DATABASE_URL?.trim() || '';
    if (!databaseUrl) throw new Error('DATABASE_URL is required for explicit postgres auth storage.');
    return new PostgresAccountPersistenceAdapter(databaseUrl);
  }

  const firestoreProjectId =
    process.env.AUTH_FIRESTORE_PROJECT_ID?.trim() ||
    process.env.FIRESTORE_PROJECT_ID?.trim() ||
    process.env.GOOGLE_CLOUD_PROJECT?.trim() ||
    '';

  if (driver === 'firestore') {
    if (!firestoreProjectId) throw new Error('AUTH_FIRESTORE_PROJECT_ID is required for explicit firestore auth storage.');
    return new FirestoreRestAccountPersistenceAdapter({
      projectId: firestoreProjectId,
      collection: process.env.AUTH_FIRESTORE_COLLECTION?.trim() || 'catenglish_auth',
      emulatorHost: process.env.FIRESTORE_EMULATOR_HOST?.trim(),
      serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim(),
    });
  }

  if (driver === 'auto') {
    if (
      firestoreProjectId &&
      (process.env.FIRESTORE_EMULATOR_HOST?.trim() ||
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim() ||
        process.env.K_SERVICE)
    ) {
      return new FirestoreRestAccountPersistenceAdapter({
        projectId: firestoreProjectId,
        collection: process.env.AUTH_FIRESTORE_COLLECTION?.trim() || 'catenglish_auth',
        emulatorHost: process.env.FIRESTORE_EMULATOR_HOST?.trim(),
        serviceAccountJson: process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim(),
      });
    }
  }

  if (driver !== 'file' && driver !== 'auto') throw new Error('Unknown AUTH_STORAGE_DRIVER.');
  return new FileAccountPersistenceAdapter(fallbackDataDir);
}
