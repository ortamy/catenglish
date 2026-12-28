import crypto from 'node:crypto';
import type { CryptoItemId } from '../types/cryptoStore.ts';
import { isValidCryptoItemId, isValidTronTxid } from './cryptoStoreEngine.ts';
import type { CatOutfitId, UserProgress } from '../types/learning.ts';
import type { ClaimSocialCrateServerResponse, GrowthStatusResponse } from '../types/growth.ts';
import type { LinkedAccountSummary } from '../types/multiplayer.ts';
import {
  type AccountPersistenceAdapter,
  AccountStorageConflictError,
  FileAccountPersistenceAdapter,
  type StoredAccountFile,
  type StoredAccountRecord,
  type StoredSessionRecord,
} from './accountPersistenceAdapter.ts';
import {
  type EconomyRewardKind,
  normalizeClaimedRewardIds,
  reconcileSyncedProgressWithServer,
  resolveAuthoritativeRewardSpec,
} from './economySecurity.ts';
import { awardActivityProgress, shiftIsoDate } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { redactCloudProgress } from './cloudProgressPrivacy.ts';
import {
  REFERRAL_INVITER_COINS,
  REFERRAL_MILESTONE_INVITER_COINS,
  SOCIAL_ALREADY_OWNED_FALLBACK_COINS,
  SOCIAL_CRATE_BONUS_COINS,
  SOCIAL_CRATE_COOLDOWN_MS,
  SOCIAL_CRATE_MAX_CLAIMS,
  activateReferralAttributionInProgress,
  applyReferralMilestoneInProgress,
  claimSocialCrateInProgress,
  createDefaultSocialGrowthState,
  generateReferralCode,
  hasEarnedReferralMilestoneActivity,
  normalizeReferralCode,
  rollWeightedMysteryOutfit,
  sanitizeSocialGrowthState,
  validateAndNormalizeSocialPostUrl,
} from './socialGrowthEngine.ts';

export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 20;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };

export function normalizeEmailAddress(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim().toLowerCase();
  if (clean.length < 5 || clean.length > 120) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return null;
  return clean;
}

export function sanitizeAuthNickname(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return 'CatLearner';
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 20);
  return cleaned.length >= 2 ? cleaned : 'CatLearner';
}

function hashPasscode(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64, SCRYPT_OPTIONS).toString('hex');
}

function verifyPasscode(passcode: string, saltHex: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPasscode(passcode, saltHex), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export class ServerAccountStore {
  private readonly adapter: AccountPersistenceAdapter;
  private readonly authAttempts = new Map<string, number[]>();
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(dataDirOrAdapter: string | AccountPersistenceAdapter) {
    this.adapter =
      typeof dataDirOrAdapter === 'string'
        ? new FileAccountPersistenceAdapter(dataDirOrAdapter)
        : dataDirOrAdapter;
  }

  get storageDriver(): AccountPersistenceAdapter['driver'] {
    return this.adapter.driver;
  }

  get storageDescription(): string {
    return this.adapter.description;
  }

  private withLock<T>(task: () => Promise<T>): Promise<T> {
    const retryKnownConflict = async () => {
      // Only an explicit CAS miss guarantees the attempted write did not occur.
      // Transport failures (including an unknown commit outcome) are never retried here.
      for (let attempt = 0; ; attempt++) {
        try { return await task(); }
        catch (error) {
          if (!(error instanceof AccountStorageConflictError) || attempt >= 2) throw error;
        }
      }
    };
    const run = this.writeQueue.then(retryKnownConflict, retryKnownConflict);
    this.writeQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  private pruneExpiredSessions(store: StoredAccountFile, nowMs = Date.now()): boolean {
    let changed = false;
    for (const [hashKey, session] of Object.entries(store.sessions)) {
      if (!session || session.expiresAt <= nowMs || !store.accounts[session.emailNormalized]) {
        delete store.sessions[hashKey];
        changed = true;
      }
    }
    return changed;
  }

  private createSessionInStore(
    store: StoredAccountFile,
    emailNormalized: string,
    playerId: string,
    nowMs = Date.now()
  ): { token: string; expiresAt: number } {
    this.pruneExpiredSessions(store, nowMs);
    const token = crypto.randomBytes(32).toString('base64url');
    const tokenHashHex = hashSessionToken(token);
    const expiresAt = nowMs + SESSION_TTL_MS;
    const record: StoredSessionRecord = {
      tokenHashHex,
      emailNormalized,
      playerId,
      createdAtIso: new Date(nowMs).toISOString(),
      expiresAt,
    };
    store.sessions[tokenHashHex] = record;
    return { token, expiresAt };
  }

  private findValidSessionInStore(
    store: StoredAccountFile,
    token: string | undefined | null,
    nowMs = Date.now()
  ): StoredSessionRecord | null {
    if (!token || typeof token !== 'string' || token.trim().length < 16) {
      return null;
    }
    const tokenHashHex = hashSessionToken(token.trim());
    const session = store.sessions[tokenHashHex];
    if (!session) return null;
    if (session.expiresAt <= nowMs || !store.accounts[session.emailNormalized]) {
      delete store.sessions[tokenHashHex];
      return null;
    }
    return session;
  }

  private pruneExpiredAuthAttempts(now = Date.now()): void {
    for (const [key, timestamps] of this.authAttempts.entries()) {
      const recent = timestamps.filter((t) => now - t < AUTH_WINDOW_MS);
      if (recent.length === 0) {
        this.authAttempts.delete(key);
      } else if (recent.length !== timestamps.length) {
        this.authAttempts.set(key, recent);
      }
    }
  }

  checkAuthRateLimit(key: string): boolean {
    const now = Date.now();
    if (this.authAttempts.size > 500) {
      this.pruneExpiredAuthAttempts(now);
    }
    const recent = (this.authAttempts.get(key) ?? []).filter(
      (t) => now - t < AUTH_WINDOW_MS
    );
    if (recent.length >= AUTH_MAX_ATTEMPTS) {
      this.authAttempts.set(key, recent);
      return false;
    }
    recent.push(now);
    this.authAttempts.set(key, recent);
    return true;
  }

  private allocateUniqueReferralCode(
    store: StoredAccountFile,
    preferred: string | null | undefined,
    seed: string
  ): string {
    const normPref = normalizeReferralCode(preferred);
    if (normPref && !store.referralCodes[normPref]) {
      return normPref;
    }
    const deterministic = generateReferralCode(seed);
    if (!store.referralCodes[deterministic]) {
      return deterministic;
    }
    for (let i = 0; i < 8; i++) {
      const candidate = generateReferralCode();
      if (!store.referralCodes[candidate]) {
        return candidate;
      }
    }
    return `CAT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }

  private buildAccountSummary(
    record: StoredAccountRecord,
    referralCode: string
  ): LinkedAccountSummary {
    return {
      email: record.emailDisplay,
      playerId: record.playerId,
      nickname: record.nickname,
      linkedAt: record.linkedAt,
      lastSyncedAt: record.lastSyncedAt,
      referralCode,
    };
  }

  private resolveAccountProgress(
    store: StoredAccountFile,
    record: StoredAccountRecord,
    emailNormalized: string
  ): { progress: UserProgress; referralCode: string } {
    const referralCode =
      normalizeReferralCode(record.referralCode) ??
      this.allocateUniqueReferralCode(
        store,
        record.progress?.socialGrowth?.myReferralCode,
        emailNormalized
      );
    record.referralCode = referralCode;
    if (!store.referralCodes[referralCode]) {
      store.referralCodes[referralCode] = emailNormalized;
    }
    const growth = sanitizeSocialGrowthState(record.progress.socialGrowth, referralCode);
    const resolved: UserProgress = {
      ...record.progress,
      socialGrowth: {
        ...growth,
        myReferralCode: referralCode,
        referredByCode: record.referredByCode ?? growth.referredByCode,
        referralCount: Math.max(record.referralCount ?? 0, growth.referralCount),
        referralCoinsEarned: Math.max(record.referralCoinsEarned ?? 0, growth.referralCoinsEarned),
        referralMilestoneUnlocked: Boolean(
          record.referralMilestoneGrantedToReferrer || growth.referralMilestoneUnlocked
        ),
        referralMilestonesCompleted: Math.max(
          record.referralMilestonesCompleted ?? 0,
          growth.referralMilestonesCompleted ?? 0
        ),
      },
    };
    return { progress: resolved, referralCode };
  }

  private applyReferralAttributionBetweenAccounts(
    store: StoredAccountFile,
    params: {
      newcomerRecord: StoredAccountRecord;
      rawReferralCode: string | null | undefined;
      nowIso: string;
    }
  ): {
    activated: boolean;
    referredByCode: string | null;
    newcomerCoinsAwarded: number;
    error?: string;
  } {
    const code = normalizeReferralCode(params.rawReferralCode);
    if (!code) {
      return {
        activated: false,
        referredByCode: null,
        newcomerCoinsAwarded: 0,
        error: 'Invalid referral code format.',
      };
    }

    const existingReferred =
      normalizeReferralCode(params.newcomerRecord.referredByCode) ??
      normalizeReferralCode(params.newcomerRecord.progress?.socialGrowth?.referredByCode);
    if (existingReferred) {
      return {
        activated: false,
        referredByCode: existingReferred,
        newcomerCoinsAwarded: 0,
        error: `Referral already activated (${existingReferred}).`,
      };
    }

    const referrerEmail = store.referralCodes[code];
    if (!referrerEmail || !store.accounts[referrerEmail]) {
      return {
        activated: false,
        referredByCode: null,
        newcomerCoinsAwarded: 0,
        error: 'Referral code was not found. Double-check your friend’s invite code.',
      };
    }

    if (referrerEmail === params.newcomerRecord.emailNormalized) {
      return {
        activated: false,
        referredByCode: null,
        newcomerCoinsAwarded: 0,
        error: 'You cannot refer your own account.',
      };
    }

    const newcomerResult = activateReferralAttributionInProgress(params.newcomerRecord.progress, {
      refCode: code,
      nowIso: params.nowIso,
      awardNewcomerCoins: true,
    });
    if (!newcomerResult.activated) {
      return {
        activated: false,
        referredByCode: null,
        newcomerCoinsAwarded: 0,
        error: newcomerResult.error ?? 'Could not apply referral code.',
      };
    }

    params.newcomerRecord.progress = newcomerResult.nextProgress;
    params.newcomerRecord.referredByCode = code;

    // Credit the referrer atomically in the same store write
    const referrerRecord = store.accounts[referrerEmail];
    const referrerGrowth = sanitizeSocialGrowthState(
      referrerRecord.progress.socialGrowth,
      referrerRecord.referralCode
    );
    const nextReferrerCount =
      Math.max(referrerRecord.referralCount ?? 0, referrerGrowth.referralCount) + 1;
    const nextReferrerCoinsEarned =
      Math.max(referrerRecord.referralCoinsEarned ?? 0, referrerGrowth.referralCoinsEarned) +
      REFERRAL_INVITER_COINS;

    referrerRecord.referralCount = nextReferrerCount;
    referrerRecord.referralCoinsEarned = nextReferrerCoinsEarned;
    referrerRecord.progress = {
      ...referrerRecord.progress,
      coins: (referrerRecord.progress.coins ?? 60) + REFERRAL_INVITER_COINS,
      socialGrowth: {
        ...referrerGrowth,
        myReferralCode: referrerRecord.referralCode ?? referrerGrowth.myReferralCode,
        referralCount: nextReferrerCount,
        referralCoinsEarned: nextReferrerCoinsEarned,
      },
    };
    referrerRecord.lastSyncedAt = params.nowIso;

    return {
      activated: true,
      referredByCode: code,
      newcomerCoinsAwarded: newcomerResult.coinsAwarded,
    };
  }

  async verifyToken(
    token: string | undefined | null,
    nowMs = Date.now()
  ): Promise<{ emailNormalized: string; playerId: string; expiresAt: number } | null> {
    if (!token || typeof token !== 'string') return null;
    const store = await this.adapter.load();
    const sess = this.findValidSessionInStore(store, token, nowMs);
    if (!sess) return null;
    return {
      emailNormalized: sess.emailNormalized,
      playerId: sess.playerId,
      expiresAt: sess.expiresAt,
    };
  }

  async getSessionAccount(
    token: string | undefined | null,
    nowMs = Date.now()
  ): Promise<
    | { ok: true; account: LinkedAccountSummary; progress: UserProgress; expiresAt: number }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      if (!token || typeof token !== 'string' || token.trim().length < 16) {
        return { ok: false, status: 401, error: 'Not signed in.' };
      }
      const store = await this.adapter.load();
      const hadExpired = this.pruneExpiredSessions(store, nowMs);
      const sess = this.findValidSessionInStore(store, token, nowMs);
      if (!sess) {
        if (hadExpired) {
          await this.adapter.save(store);
        }
        return { ok: false, status: 401, error: 'Session expired or invalid.' };
      }

      const record = store.accounts[sess.emailNormalized];
      if (!record) {
        return { ok: false, status: 401, error: 'Account not found for session.' };
      }

      const { progress, referralCode } = this.resolveAccountProgress(
        store,
        record,
        sess.emailNormalized
      );
      if (hadExpired) {
        await this.adapter.save(store);
      }

      return {
        ok: true,
        account: this.buildAccountSummary(record, referralCode),
        progress,
        expiresAt: sess.expiresAt,
      };
    });
  }

  async revokeToken(token: string | undefined | null): Promise<void> {
    if (!token || typeof token !== 'string') return;
    await this.withLock(async () => {
      const store = await this.adapter.load();
      const tokenHashHex = hashSessionToken(token.trim());
      const pruned = this.pruneExpiredSessions(store);
      const existed = Boolean(store.sessions[tokenHashHex]);
      if (existed) {
        delete store.sessions[tokenHashHex];
      }
      if (existed || pruned) {
        await this.adapter.save(store);
      }
    });
  }

  async linkAccount(params: {
    email: string;
    passcode: string;
    playerId: string;
    nickname: string;
    progress: UserProgress;
    referralCode?: string | null;
    nowMs?: number;
  }): Promise<
    | {
        ok: true;
        account: LinkedAccountSummary;
        token: string;
        expiresAt: number;
        progress: UserProgress;
        referralApplied: boolean;
        referralCoinsAwarded: number;
      }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const emailNormalized = normalizeEmailAddress(params.email);
      if (!emailNormalized) {
        return { ok: false, status: 400, error: 'Please enter a valid email address.' };
      }
      if (typeof params.passcode !== 'string' || params.passcode.trim().length < 6) {
        return {
          ok: false,
          status: 400,
          error: 'Please choose a password of at least 6 characters to protect your save.',
        };
      }
      if (params.passcode.length > 128) {
        return { ok: false, status: 400, error: 'Password must be 128 characters or fewer.' };
      }

      const store = await this.adapter.load();
      if (store.accounts[emailNormalized]) {
        return {
          ok: false,
          status: 409,
          error: 'An account with this email already exists. Log in to load or merge your save.',
        };
      }

      const nowMs = params.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const saltHex = crypto.randomBytes(16).toString('hex');
      const passcodeHashHex = hashPasscode(params.passcode, saltHex);
      const cleanNick = sanitizeAuthNickname(params.nickname);
      const playerId =
        params.playerId.trim().slice(0, 48) ||
        `acct_${crypto.randomBytes(8).toString('hex')}`;

      const myReferralCode = this.allocateUniqueReferralCode(
        store,
        params.progress?.socialGrowth?.myReferralCode,
        emailNormalized
      );
      const sanitizedGrowth = sanitizeSocialGrowthState(
        params.progress?.socialGrowth,
        myReferralCode
      );

      // A device snapshot is not proof of an on-chain purchase.
      // Only server-verified redemption may grant permanent premium items.
      const record: StoredAccountRecord = {
        emailNormalized,
        emailDisplay: params.email.trim().slice(0, 120),
        playerId,
        nickname: cleanNick,
        saltHex,
        passcodeHashHex,
        linkedAt: nowIso,
        lastSyncedAt: nowIso,
        referralCode: myReferralCode,
        referredByCode: null,
        referralCount: 0,
        referralCoinsEarned: 0,
        verifiedCryptoItemIds: [],
        progress: {
          ...redactCloudProgress(params.progress),
          paidCoinsRevision: 0,
          ownedCryptoItemIds: [],
          equippedCryptoLoadout: { locationId: null, trailId: null, auraId: null, gambitFlairId: null },
          claimedRewardIds: normalizeClaimedRewardIds(params.progress?.claimedRewardIds),
          socialGrowth: {
            ...sanitizedGrowth,
            myReferralCode,
            referredByCode: null,
            referralCount: 0,
            referralCoinsEarned: 0,
          },
        },
      };

      store.accounts[emailNormalized] = record;
      store.referralCodes[myReferralCode] = emailNormalized;

      let referralApplied = false;
      let referralCoinsAwarded = 0;
      const candidateRefCode = normalizeReferralCode(params.referralCode);
      if (candidateRefCode) {
        const refOutcome = this.applyReferralAttributionBetweenAccounts(store, {
          newcomerRecord: record,
          rawReferralCode: candidateRefCode,
          nowIso,
        });
        if (refOutcome.activated) {
          referralApplied = true;
          referralCoinsAwarded = refOutcome.newcomerCoinsAwarded;
        }
      }

      const { token, expiresAt } = this.createSessionInStore(
        store,
        emailNormalized,
        playerId,
        nowMs
      );
      await this.adapter.save(store);

      return {
        ok: true,
        token,
        expiresAt,
        progress: record.progress,
        referralApplied,
        referralCoinsAwarded,
        account: this.buildAccountSummary(record, myReferralCode),
      };
    });
  }

  async registerAccount(params: {
    email: string;
    password: string;
    playerId: string;
    nickname: string;
    progress: UserProgress;
    referralCode?: string | null;
    nowMs?: number;
  }) {
    return this.linkAccount({
      email: params.email,
      passcode: params.password,
      playerId: params.playerId,
      nickname: params.nickname,
      progress: params.progress,
      referralCode: params.referralCode,
      nowMs: params.nowMs,
    });
  }

  async loginAccount(params: {
    email: string;
    passcode: string;
    guestProgress?: UserProgress;
    nowMs?: number;
  }): Promise<
    | {
        ok: true;
        account: LinkedAccountSummary;
        token: string;
        expiresAt: number;
        progress: UserProgress;
        mergedGuestProgress: boolean;
      }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const emailNormalized = normalizeEmailAddress(params.email);
      if (!emailNormalized || typeof params.passcode !== 'string' || !params.passcode || params.passcode.length > 128) {
        return { ok: false, status: 400, error: 'Email and password are required.' };
      }

      const store = await this.adapter.load();
      const record = store.accounts[emailNormalized];
      if (!record || !verifyPasscode(params.passcode, record.saltHex, record.passcodeHashHex)) {
        return { ok: false, status: 401, error: 'Email or password did not match.' };
      }

      const nowMs = params.nowMs ?? Date.now();
      const { progress: cloudProgress, referralCode } = this.resolveAccountProgress(
        store,
        record,
        emailNormalized
      );

      let finalProgress = cloudProgress;
      let mergedGuestProgress = false;
      if (params.guestProgress && typeof params.guestProgress === 'object') {
        const merged = mergeUserProgress(redactCloudProgress(params.guestProgress), cloudProgress);
        // Preserve local learning history, but never promote guest-supplied premium items.
        const growth = sanitizeSocialGrowthState(cloudProgress.socialGrowth, referralCode);
        finalProgress = reconcileSyncedProgressWithServer({
          clientProgress: merged,
          serverProgress: cloudProgress,
          verifiedCryptoItemIds: record.verifiedCryptoItemIds,
          serverReferralCode: referralCode,
          serverReferredByCode: record.referredByCode ?? growth.referredByCode,
          serverReferralCount: Math.max(record.referralCount ?? 0, growth.referralCount),
          serverReferralCoinsEarned: Math.max(record.referralCoinsEarned ?? 0, growth.referralCoinsEarned),
          serverReferralMilestonesCompleted: record.referralMilestonesCompleted,
          serverReferralMilestoneUnlocked: record.referralMilestoneGrantedToReferrer,
          unseenReferralCoins: 0,
        });
        record.progress = finalProgress;
        record.lastSyncedAt = new Date(nowMs).toISOString();
        mergedGuestProgress = true;
      }

      const { token, expiresAt } = this.createSessionInStore(
        store,
        emailNormalized,
        record.playerId,
        nowMs
      );
      await this.adapter.save(store);

      return {
        ok: true,
        token,
        expiresAt,
        progress: finalProgress,
        mergedGuestProgress,
        account: this.buildAccountSummary(record, referralCode),
      };
    });
  }

  async syncProgress(
    token: string,
    progress: UserProgress,
    nickname?: string,
    options?: { merge?: boolean; expectedAccount?: { email: string; playerId: string } }
  ): Promise<
    | { ok: true; account: LinkedAccountSummary; progress: UserProgress }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const store = await this.adapter.load();
      const session = this.findValidSessionInStore(store, token);
      if (!session) {
        return { ok: false, status: 401, error: 'Session expired. Sign in again to sync.' };
      }

      if (options?.expectedAccount && (
        normalizeEmailAddress(options.expectedAccount.email) !== session.emailNormalized
        || options.expectedAccount.playerId !== session.playerId
      )) {
        return { ok: false, status: 403, error: 'Account changed in another tab. Sign in again.' };
      }
      const record = store.accounts[session.emailNormalized];
      if (!record) {
        return { ok: false, status: 404, error: 'Linked account not found.' };
      }

      const referralCode =
        normalizeReferralCode(record.referralCode) ??
        this.allocateUniqueReferralCode(
          store,
          record.progress?.socialGrowth?.myReferralCode,
          session.emailNormalized
        );
      record.referralCode = referralCode;
      if (!store.referralCodes[referralCode]) {
        store.referralCodes[referralCode] = session.emailNormalized;
      }

      const prevServerGrowth = sanitizeSocialGrowthState(record.progress?.socialGrowth, referralCode);
      const clientGrowth = sanitizeSocialGrowthState(progress.socialGrowth, referralCode);

      const serverCount = Math.max(record.referralCount ?? 0, prevServerGrowth.referralCount);
      const serverCoinsEarned = Math.max(
        record.referralCoinsEarned ?? 0,
        prevServerGrowth.referralCoinsEarned
      );
      const serverMilestonesCompleted = Math.max(
        record.referralMilestonesCompleted ?? 0,
        prevServerGrowth.referralMilestonesCompleted ?? 0
      );
      const serverMilestoneUnlocked = Boolean(
        record.referralMilestoneGrantedToReferrer || prevServerGrowth.referralMilestoneUnlocked
      );
      const unseenReferralCoins = Math.max(0, serverCoinsEarned - clientGrowth.referralCoinsEarned);

      const mergedClaimsMap = new Map(
        prevServerGrowth.socialClaims.map((c) => [c.normalizedUrl, c] as const)
      );
      for (const c of clientGrowth.socialClaims) {
        mergedClaimsMap.set(c.normalizedUrl, c);
      }

      const baseSynced: UserProgress = options?.merge
        ? mergeUserProgress(redactCloudProgress(progress), record.progress)
        : redactCloudProgress(progress);

      const reconciled = reconcileSyncedProgressWithServer({
        clientProgress: baseSynced,
        serverProgress: record.progress,
        verifiedCryptoItemIds: record.verifiedCryptoItemIds,
        serverReferralCode: referralCode,
        serverReferredByCode:
          normalizeReferralCode(record.referredByCode) ?? prevServerGrowth.referredByCode ?? null,
        serverReferralCount: serverCount,
        serverReferralCoinsEarned: serverCoinsEarned,
        serverReferralMilestonesCompleted: serverMilestonesCompleted,
        serverReferralMilestoneUnlocked: serverMilestoneUnlocked,
        unseenReferralCoins: options?.merge ? 0 : unseenReferralCoins,
      });

      const mergedProgress: UserProgress = {
        ...reconciled,
        socialGrowth: {
          ...(reconciled.socialGrowth ?? clientGrowth),
          myReferralCode: referralCode,
          referredByCode:
            normalizeReferralCode(record.referredByCode) ??
            prevServerGrowth.referredByCode ??
            clientGrowth.referredByCode,
          referralCount: serverCount,
          referralCoinsEarned: serverCoinsEarned,
          referralMilestoneUnlocked: serverMilestoneUnlocked,
          referralMilestonesCompleted: serverMilestonesCompleted,
          socialClaims: Array.from(mergedClaimsMap.values()).slice(-SOCIAL_CRATE_MAX_CLAIMS),
        },
      };

      record.progress = mergedProgress;
      if (nickname && nickname.trim().length >= 2) {
        record.nickname = sanitizeAuthNickname(nickname);
      }
      record.lastSyncedAt = new Date().toISOString();
      await this.adapter.save(store);

      return {
        ok: true,
        progress: mergedProgress,
        account: this.buildAccountSummary(record, referralCode),
      };
    });
  }

  async claimEconomyReward(params: {
    token?: string | null;
    kind: EconomyRewardKind;
    claimId: string;
    todayIso?: string;
    nowMs?: number;
  }): Promise<
    | {
        ok: true;
        authenticated: boolean;
        alreadyClaimed: boolean;
        claimId: string;
        coinsAwarded: number;
        xpAwarded: number;
        progress?: UserProgress;
      }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const nowMs = params.nowMs ?? Date.now();
      // The authoritative reward day is derived from server time, not a client clock.
      // An adjacent local date is accepted only as an alias for this same UTC day,
      // so time-zone differences do not create an extra spendable daily reward.
      const todayIso = new Date(nowMs).toISOString().slice(0, 10);
      const dailyPrefixes: Partial<Record<EconomyRewardKind, string>> = {
        'quick-session-daily': 'quick-session',
        'daily-micro-challenge': 'daily-micro',
        'daily-game-spotlight': 'daily-game',
      };
      const prefix = dailyPrefixes[params.kind];
      let claimId = params.claimId;
      if (prefix) {
        const clientDay = params.todayIso ?? todayIso;
        const validLocalDays = [shiftIsoDate(todayIso, -1), todayIso, shiftIsoDate(todayIso, 1)];
        if (!validLocalDays.includes(clientDay) || claimId !== `${prefix}:${clientDay}`) {
          return { ok: false, status: 400, error: 'Daily reward date does not match the current server day.' };
        }
        claimId = `${prefix}:${todayIso}`;
      }
      const specResult = resolveAuthoritativeRewardSpec(params.kind, claimId, todayIso);
      if (!specResult.ok) {
        return { ok: false, status: 400, error: specResult.error };
      }

      const store = await this.adapter.load();
      const session = this.findValidSessionInStore(store, params.token, nowMs);
      if (!session || !store.accounts[session.emailNormalized]) {
        return {
          ok: true,
          authenticated: false,
          alreadyClaimed: false,
          claimId: specResult.normalizedClaimId,
          coinsAwarded: specResult.spec.coins,
          xpAwarded: specResult.spec.xp,
        };
      }

      const record = store.accounts[session.emailNormalized];
      const existingClaims = normalizeClaimedRewardIds(record.progress.claimedRewardIds);
      if (existingClaims.includes(specResult.normalizedClaimId)) {
        return {
          ok: true,
          authenticated: true,
          alreadyClaimed: true,
          claimId: specResult.normalizedClaimId,
          coinsAwarded: 0,
          xpAwarded: 0,
          progress: record.progress,
        };
      }

      const awarded = awardActivityProgress(
        {
          ...record.progress,
          claimedRewardIds: [...existingClaims, specResult.normalizedClaimId],
        },
        {
          xpReward: specResult.spec.xp,
          coinReward: specResult.spec.coins,
          category: specResult.spec.category,
          todayIso,
        }
      );

      record.progress = awarded.nextProgress;
      record.lastSyncedAt = new Date(nowMs).toISOString();
      await this.adapter.save(store);

      return {
        ok: true,
        authenticated: true,
        alreadyClaimed: false,
        claimId: specResult.normalizedClaimId,
        coinsAwarded: awarded.awardedCoins,
        xpAwarded: awarded.awardedXp,
        progress: record.progress,
      };
    });
  }

  async recordVerifiedCryptoUnlock(params: {
    token?: string | null;
    itemId: CryptoItemId;
    txid: string;
    nowMs?: number;
  }): Promise<{ ok: true; alreadyRedeemed: boolean } | { ok: false; status: number; error: string }> {
    if (!isValidTronTxid(params.txid) || !isValidCryptoItemId(params.itemId)) {
      return { ok: false, status: 400, error: 'Invalid verified payment reference.' };
    }
    if (!params.token) return { ok: false, status: 401, error: 'Sign in to redeem a verified payment.' };
    const txid = params.txid.toLowerCase();
    return this.withLock(async () => {
      const store = await this.adapter.load();
      const nowMs = params.nowMs ?? Date.now();
      const session = this.findValidSessionInStore(store, params.token, nowMs);
      if (!session) return { ok: false, status: 401, error: 'Sign in to redeem a verified payment.' };
      const record = store.accounts[session.emailNormalized];
      if (!record) return { ok: false, status: 401, error: 'Account not found.' };
      const prior = store.claimedCryptoPayments[txid];
      if (prior) {
        if (prior.emailNormalized === session.emailNormalized && prior.itemId === params.itemId) {
          return { ok: true, alreadyRedeemed: true };
        }
        return { ok: false, status: 409, error: 'This transaction has already been redeemed.' };
      }
      const nextVerified = Array.from(new Set<CryptoItemId>([...(record.verifiedCryptoItemIds ?? []), params.itemId]));
      const nextOwned = Array.from(new Set<CryptoItemId>([...(record.progress.ownedCryptoItemIds ?? []), params.itemId]));
      record.verifiedCryptoItemIds = nextVerified;
      record.progress = { ...record.progress, ownedCryptoItemIds: nextOwned };
      record.lastSyncedAt = new Date(nowMs).toISOString();
      store.claimedCryptoPayments[txid] = {
        emailNormalized: session.emailNormalized,
        itemId: params.itemId,
        redeemedAt: record.lastSyncedAt,
      };
      await this.adapter.save(store);
      return { ok: true, alreadyRedeemed: false };
    });
  }

  async activateReferralForSession(params: {
    token: string;
    referralCode: string;
  }): Promise<
    | {
        ok: true;
        referredByCode: string;
        coinsAwarded: number;
        progress: UserProgress;
      }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const store = await this.adapter.load();
      const session = this.findValidSessionInStore(store, params.token);
      if (!session) {
        return {
          ok: false,
          status: 401,
          error: 'Sign in or create an account to activate a friend’s referral code and credit both accounts.',
        };
      }

      const record = store.accounts[session.emailNormalized];
      if (!record) {
        return { ok: false, status: 404, error: 'Linked account not found.' };
      }

      const nowIso = new Date().toISOString();
      const outcome = this.applyReferralAttributionBetweenAccounts(store, {
        newcomerRecord: record,
        rawReferralCode: params.referralCode,
        nowIso,
      });

      if (!outcome.activated || !outcome.referredByCode) {
        return {
          ok: false,
          status: 400,
          error: outcome.error ?? 'Could not activate referral code.',
        };
      }

      record.lastSyncedAt = nowIso;
      await this.adapter.save(store);

      return {
        ok: true,
        referredByCode: outcome.referredByCode,
        coinsAwarded: outcome.newcomerCoinsAwarded,
        progress: record.progress,
      };
    });
  }

  async completeReferralMilestone(params: {
    token: string;
    hasActivityCompleted?: boolean;
    nowMs?: number;
  }): Promise<
    | {
        ok: true;
        unlocked: boolean;
        alreadyUnlocked: boolean;
        newcomerCoinsAwarded: number;
        inviterCoinsAwarded: number;
        progress: UserProgress;
      }
    | { ok: false; status: number; error: string }
  > {
    return this.withLock(async () => {
      const nowMs = params.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const store = await this.adapter.load();
      const session = this.findValidSessionInStore(store, params.token, nowMs);
      if (!session) {
        return { ok: false, status: 401, error: 'Sign in required to claim milestone bonus.' };
      }

      const record = store.accounts[session.emailNormalized];
      if (!record) {
        return { ok: false, status: 404, error: 'Linked account not found.' };
      }

      const referredByCode =
        normalizeReferralCode(record.referredByCode) ??
        normalizeReferralCode(record.progress?.socialGrowth?.referredByCode);
      if (!referredByCode) {
        return {
          ok: true,
          unlocked: false,
          alreadyUnlocked: false,
          newcomerCoinsAwarded: 0,
          inviterCoinsAwarded: 0,
          progress: record.progress,
        };
      }

      if (
        record.referralMilestoneGrantedToReferrer ||
        record.progress?.socialGrowth?.referralMilestoneUnlocked
      ) {
        return {
          ok: true,
          unlocked: false,
          alreadyUnlocked: true,
          newcomerCoinsAwarded: 0,
          inviterCoinsAwarded: 0,
          progress: record.progress,
        };
      }

      const eligible =
        Boolean(params.hasActivityCompleted) ||
        hasEarnedReferralMilestoneActivity(record.progress);
      if (!eligible) {
        return {
          ok: false,
          status: 400,
          error:
            'Complete the 60s Warm-Up, a 2-Min Quick Session, or the Daily 30s Challenge first.',
        };
      }

      const referrerEmail = store.referralCodes[referredByCode];
      if (!referrerEmail || !store.accounts[referrerEmail] || referrerEmail === record.emailNormalized) {
        return {
          ok: true,
          unlocked: false,
          alreadyUnlocked: false,
          newcomerCoinsAwarded: 0,
          inviterCoinsAwarded: 0,
          progress: record.progress,
        };
      }

      const milestoneOutcome = applyReferralMilestoneInProgress(record.progress, {
        nowIso,
        awardNewcomerCoins: true,
      });
      if (!milestoneOutcome.unlocked) {
        return {
          ok: true,
          unlocked: false,
          alreadyUnlocked: true,
          newcomerCoinsAwarded: 0,
          inviterCoinsAwarded: 0,
          progress: record.progress,
        };
      }

      record.referralMilestoneGrantedToReferrer = true;
      record.progress = milestoneOutcome.nextProgress;
      record.lastSyncedAt = nowIso;

      const referrerRecord = store.accounts[referrerEmail];
      const referrerGrowth = sanitizeSocialGrowthState(
        referrerRecord.progress.socialGrowth,
        referrerRecord.referralCode
      );
      const nextMilestonesCount =
        Math.max(
          referrerRecord.referralMilestonesCompleted ?? 0,
          referrerGrowth.referralMilestonesCompleted ?? 0
        ) + 1;
      const nextCoinsEarned =
        Math.max(
          referrerRecord.referralCoinsEarned ?? 0,
          referrerGrowth.referralCoinsEarned
        ) + REFERRAL_MILESTONE_INVITER_COINS;

      referrerRecord.referralMilestonesCompleted = nextMilestonesCount;
      referrerRecord.referralCoinsEarned = nextCoinsEarned;
      referrerRecord.progress = {
        ...referrerRecord.progress,
        coins: (referrerRecord.progress.coins ?? 60) + REFERRAL_MILESTONE_INVITER_COINS,
        socialGrowth: {
          ...referrerGrowth,
          myReferralCode: referrerRecord.referralCode ?? referrerGrowth.myReferralCode,
          referralCoinsEarned: nextCoinsEarned,
          referralMilestonesCompleted: nextMilestonesCount,
        },
      };
      referrerRecord.lastSyncedAt = nowIso;

      await this.adapter.save(store);

      return {
        ok: true,
        unlocked: true,
        alreadyUnlocked: false,
        newcomerCoinsAwarded: milestoneOutcome.coinsAwarded,
        inviterCoinsAwarded: REFERRAL_MILESTONE_INVITER_COINS,
        progress: record.progress,
      };
    });
  }

  async getGrowthStatus(params: {
    token?: string | null;
    playerId?: string;
    clientIp?: string;
    nowMs?: number;
  }): Promise<GrowthStatusResponse & { syncedCoins?: number }> {
    const nowMs = params.nowMs ?? Date.now();
    const store = await this.adapter.load();
    const session = this.findValidSessionInStore(store, params.token, nowMs);

    if (session && store.accounts[session.emailNormalized]) {
      const rec = store.accounts[session.emailNormalized];
      const code =
        normalizeReferralCode(rec.referralCode) ??
        normalizeReferralCode(rec.progress.socialGrowth?.myReferralCode) ??
        generateReferralCode(rec.emailNormalized);
      const growth = sanitizeSocialGrowthState(rec.progress.socialGrowth, code);
      const actorQuota = store.socialCooldownByActor[`acct:${rec.emailNormalized}`];
      const lastMs = Math.max(
        actorQuota?.lastClaimMs ?? 0,
        growth.lastSocialClaimAtIso ? Date.parse(growth.lastSocialClaimAtIso) || 0 : 0
      );
      const remainingMs =
        lastMs > 0 ? Math.max(0, SOCIAL_CRATE_COOLDOWN_MS - (nowMs - lastMs)) : 0;

      return {
        ok: true,
        referralCode: code,
        referredByCode: rec.referredByCode ?? growth.referredByCode,
        referralCount: Math.max(rec.referralCount ?? 0, growth.referralCount),
        referralCoinsEarned: Math.max(rec.referralCoinsEarned ?? 0, growth.referralCoinsEarned),
        referralMilestoneUnlocked: Boolean(
          rec.referralMilestoneGrantedToReferrer || growth.referralMilestoneUnlocked
        ),
        referralMilestonesCompleted: Math.max(
          rec.referralMilestonesCompleted ?? 0,
          growth.referralMilestonesCompleted ?? 0
        ),
        socialClaimsCount: Math.max(actorQuota?.claimCount ?? 0, growth.socialClaims.length),
        maxSocialClaims: SOCIAL_CRATE_MAX_CLAIMS,
        cooldownRemainingMs: remainingMs,
        nextEligibleAtIso: remainingMs > 0 ? new Date(nowMs + remainingMs).toISOString() : null,
        syncedCoins: rec.progress.coins,
      };
    }

    const guestActorKey = `guest:${(params.playerId || params.clientIp || 'anon').slice(0, 48)}`;
    const guestQuota = store.socialCooldownByActor[guestActorKey];
    const remainingMs =
      guestQuota && guestQuota.lastClaimMs > 0
        ? Math.max(0, SOCIAL_CRATE_COOLDOWN_MS - (nowMs - guestQuota.lastClaimMs))
        : 0;

    return {
      ok: true,
      referralCode: createDefaultSocialGrowthState().myReferralCode,
      referredByCode: null,
      referralCount: 0,
      referralCoinsEarned: 0,
      referralMilestoneUnlocked: false,
      referralMilestonesCompleted: 0,
      socialClaimsCount: guestQuota?.claimCount ?? 0,
      maxSocialClaims: SOCIAL_CRATE_MAX_CLAIMS,
      cooldownRemainingMs: remainingMs,
      nextEligibleAtIso: remainingMs > 0 ? new Date(nowMs + remainingMs).toISOString() : null,
    };
  }

  async claimSocialCrate(params: {
    token?: string | null;
    playerId?: string;
    clientIp?: string;
    postUrl: string;
    followedOfficialHandle: boolean;
    ownedOutfitIds?: CatOutfitId[];
    nowMs?: number;
    rng?: () => number;
  }): Promise<{ status: number; body: ClaimSocialCrateServerResponse }> {
    return this.withLock(async () => {
      if (!params.followedOfficialHandle) {
        return {
          status: 400,
          body: {
            ok: false,
            error: 'Confirm Step 2 (Follow @Catenglish) before unlocking the Mystery Crate.',
          },
        };
      }

      const urlCheck = validateAndNormalizeSocialPostUrl(params.postUrl);
      if (!urlCheck.ok || !urlCheck.normalizedUrl || !urlCheck.platform) {
        return {
          status: 400,
          body: {
            ok: false,
            error: urlCheck.error ?? 'Please enter a valid X or Threads post URL.',
          },
        };
      }

      const nowMs = params.nowMs ?? Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const store = await this.adapter.load();

      if (store.claimedSocialPosts[urlCheck.normalizedUrl]) {
        return {
          status: 409,
          body: {
            ok: false,
            error:
              'This post URL has already been used to unlock a Mystery Crate. Share a fresh post to claim again.',
          },
        };
      }

      const session = this.findValidSessionInStore(store, params.token, nowMs);
      const linkedRecord = session ? store.accounts[session.emailNormalized] : undefined;
      const actorKey = linkedRecord
        ? `acct:${linkedRecord.emailNormalized}`
        : `guest:${(params.playerId || params.clientIp || 'anon').trim().slice(0, 48)}`;

      const existingQuota = store.socialCooldownByActor[actorKey] ?? {
        lastClaimMs: 0,
        claimCount: 0,
      };
      const accountClaimsCount = linkedRecord?.progress?.socialGrowth?.socialClaims?.length ?? 0;
      const effectiveClaimsCount = Math.max(existingQuota.claimCount, accountClaimsCount);

      if (effectiveClaimsCount >= SOCIAL_CRATE_MAX_CLAIMS) {
        return {
          status: 429,
          body: {
            ok: false,
            error: `Maximum of ${SOCIAL_CRATE_MAX_CLAIMS} Social Mystery Crates claimed for this profile.`,
          },
        };
      }

      const accountLastMs = linkedRecord?.progress?.socialGrowth?.lastSocialClaimAtIso
        ? Date.parse(linkedRecord.progress.socialGrowth.lastSocialClaimAtIso) || 0
        : 0;
      const lastClaimMs = Math.max(existingQuota.lastClaimMs, accountLastMs);
      if (lastClaimMs > 0) {
        const remainingMs = SOCIAL_CRATE_COOLDOWN_MS - (nowMs - lastClaimMs);
        if (remainingMs > 0) {
          return {
            status: 429,
            body: {
              ok: false,
              cooldownRemainingMs: remainingMs,
              nextEligibleAtIso: new Date(nowMs + remainingMs).toISOString(),
              error: 'Cooldown active: you can claim another Social Mystery Crate once every 24 hours.',
            },
          };
        }
      }

      const ownedPool = Array.from(
        new Set<CatOutfitId>([
          ...(params.ownedOutfitIds ?? []),
          ...(linkedRecord?.progress?.ownedOutfitIds ?? []),
        ])
      );

      const roll = rollWeightedMysteryOutfit(ownedPool, params.rng);
      const fallbackCoins = roll?.allAlreadyOwned ? SOCIAL_ALREADY_OWNED_FALLBACK_COINS : 0;
      const bonusCoins = SOCIAL_CRATE_BONUS_COINS + fallbackCoins;

      store.claimedSocialPosts[urlCheck.normalizedUrl] = {
        emailNormalized: linkedRecord?.emailNormalized ?? null,
        playerId: (params.playerId || linkedRecord?.playerId || 'guest').slice(0, 48),
        claimedAtIso: nowIso,
      };
      store.socialCooldownByActor[actorKey] = {
        lastClaimMs: nowMs,
        claimCount: effectiveClaimsCount + 1,
      };

      if (linkedRecord) {
        const updated = claimSocialCrateInProgress(linkedRecord.progress, {
          postUrl: urlCheck.normalizedUrl,
          followedOfficialHandle: true,
          forcedOutfitId: roll?.outfit.id ?? null,
          forcedRarity: roll?.rarity ?? null,
          forcedBonusCoins: SOCIAL_CRATE_BONUS_COINS,
          nowMs,
          nowIso,
        });
        if (updated.claimed) {
          linkedRecord.progress = updated.nextProgress;
          linkedRecord.lastSyncedAt = nowIso;
        }
      }

      await this.adapter.save(store);

      return {
        status: 200,
        body: {
          ok: true,
          platform: urlCheck.platform,
          normalizedUrl: urlCheck.normalizedUrl,
          mysteryOutfitId: roll?.outfit.id ?? null,
          rarity: roll?.rarity ?? null,
          bonusCoins,
          alreadyOwnedFallbackCoins: fallbackCoins || undefined,
          claimedAtIso: nowIso,
          nextEligibleAtIso: new Date(nowMs + SOCIAL_CRATE_COOLDOWN_MS).toISOString(),
          cooldownRemainingMs: SOCIAL_CRATE_COOLDOWN_MS,
        },
      };
    });
  }
}
