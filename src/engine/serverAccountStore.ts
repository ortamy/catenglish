import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { UserProgress } from '../types/learning.ts';
import type { LinkedAccountSummary } from '../types/multiplayer.ts';

interface StoredAccountRecord {
  emailNormalized: string;
  emailDisplay: string;
  playerId: string;
  nickname: string;
  saltHex: string;
  passcodeHashHex: string;
  linkedAt: string;
  lastSyncedAt: string;
  progress: UserProgress;
}

interface StoredAccountFile {
  version: 1;
  accounts: Record<string, StoredAccountRecord>;
}

interface ActiveSession {
  emailNormalized: string;
  playerId: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days in-memory session
const AUTH_WINDOW_MS = 60_000;
const AUTH_MAX_ATTEMPTS = 20;

export function normalizeEmailAddress(raw: string): string | null {
  const clean = raw.trim().toLowerCase();
  if (clean.length < 5 || clean.length > 120) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) return null;
  return clean;
}

function hashPasscode(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
}

function verifyPasscode(passcode: string, saltHex: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPasscode(passcode, saltHex), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export class ServerAccountStore {
  private readonly baseDir: string;
  private readonly storePath: string;
  private readonly sessions = new Map<string, ActiveSession>();
  private readonly authAttempts = new Map<string, number[]>();

  constructor(dataDir: string) {
    this.baseDir = path.resolve(dataDir);
    const candidate = path.resolve(this.baseDir, 'accounts.json');
    if (!candidate.startsWith(this.baseDir + path.sep)) {
      throw new Error('Invalid account store path configuration.');
    }
    this.storePath = candidate;
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  private readStore(): StoredAccountFile {
    try {
      if (!fs.existsSync(this.storePath)) {
        return { version: 1, accounts: {} };
      }
      const raw = fs.readFileSync(this.storePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoredAccountFile>;
      if (parsed && parsed.accounts && typeof parsed.accounts === 'object') {
        return { version: 1, accounts: parsed.accounts };
      }
      return { version: 1, accounts: {} };
    } catch {
      return { version: 1, accounts: {} };
    }
  }

  private writeStore(data: StoredAccountFile): void {
    const tmpPath = path.resolve(
      this.baseDir,
      `accounts.${process.pid}.${Date.now()}.tmp`
    );
    if (!tmpPath.startsWith(this.baseDir + path.sep)) {
      throw new Error('Confined path check failed.');
    }
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.storePath);
  }

  checkAuthRateLimit(key: string): boolean {
    const now = Date.now();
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

  private issueToken(emailNormalized: string, playerId: string): string {
    const token = crypto.randomBytes(32).toString('hex');
    this.sessions.set(token, {
      emailNormalized,
      playerId,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
    return token;
  }

  verifyToken(token: string | undefined | null): ActiveSession | null {
    if (!token || typeof token !== 'string') return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  revokeToken(token: string | undefined | null): void {
    if (token) this.sessions.delete(token);
  }

  linkAccount(params: {
    email: string;
    passcode: string;
    playerId: string;
    nickname: string;
    progress: UserProgress;
  }):
    | { ok: true; account: LinkedAccountSummary; token: string }
    | { ok: false; status: number; error: string } {
    const emailNormalized = normalizeEmailAddress(params.email);
    if (!emailNormalized) {
      return { ok: false, status: 400, error: 'Please enter a valid email address.' };
    }
    if (typeof params.passcode !== 'string' || params.passcode.trim().length < 6) {
      return {
        ok: false,
        status: 400,
        error: 'Please choose a passcode of at least 6 characters to protect your save.',
      };
    }

    const store = this.readStore();
    if (store.accounts[emailNormalized]) {
      return {
        ok: false,
        status: 409,
        error: 'An account with this email already exists. Sign in to load or sync it.',
      };
    }

    const nowIso = new Date().toISOString();
    const saltHex = crypto.randomBytes(16).toString('hex');
    const passcodeHashHex = hashPasscode(params.passcode, saltHex);
    const cleanNick = params.nickname.trim().slice(0, 18) || 'CatLearner';
    const playerId =
      params.playerId.trim().slice(0, 48) ||
      `acct_${crypto.randomBytes(8).toString('hex')}`;

    const record: StoredAccountRecord = {
      emailNormalized,
      emailDisplay: params.email.trim().slice(0, 120),
      playerId,
      nickname: cleanNick,
      saltHex,
      passcodeHashHex,
      linkedAt: nowIso,
      lastSyncedAt: nowIso,
      progress: params.progress,
    };

    store.accounts[emailNormalized] = record;
    this.writeStore(store);

    const token = this.issueToken(emailNormalized, playerId);
    return {
      ok: true,
      token,
      account: {
        email: record.emailDisplay,
        playerId: record.playerId,
        nickname: record.nickname,
        linkedAt: record.linkedAt,
        lastSyncedAt: record.lastSyncedAt,
      },
    };
  }

  loginAccount(params: {
    email: string;
    passcode: string;
  }):
    | { ok: true; account: LinkedAccountSummary; token: string; progress: UserProgress }
    | { ok: false; status: number; error: string } {
    const emailNormalized = normalizeEmailAddress(params.email);
    if (!emailNormalized || typeof params.passcode !== 'string') {
      return { ok: false, status: 400, error: 'Email and passcode are required.' };
    }

    const store = this.readStore();
    const record = store.accounts[emailNormalized];
    if (!record || !verifyPasscode(params.passcode, record.saltHex, record.passcodeHashHex)) {
      return { ok: false, status: 401, error: 'Email or passcode did not match.' };
    }

    const token = this.issueToken(emailNormalized, record.playerId);
    return {
      ok: true,
      token,
      progress: record.progress,
      account: {
        email: record.emailDisplay,
        playerId: record.playerId,
        nickname: record.nickname,
        linkedAt: record.linkedAt,
        lastSyncedAt: record.lastSyncedAt,
      },
    };
  }

  syncProgress(
    token: string,
    progress: UserProgress,
    nickname?: string
  ):
    | { ok: true; account: LinkedAccountSummary }
    | { ok: false; status: number; error: string } {
    const session = this.verifyToken(token);
    if (!session) {
      return { ok: false, status: 401, error: 'Session expired. Sign in again to sync.' };
    }

    const store = this.readStore();
    const record = store.accounts[session.emailNormalized];
    if (!record) {
      return { ok: false, status: 404, error: 'Linked account not found.' };
    }

    record.progress = progress;
    if (nickname && nickname.trim().length >= 2) {
      record.nickname = nickname.trim().slice(0, 18);
    }
    record.lastSyncedAt = new Date().toISOString();
    this.writeStore(store);

    return {
      ok: true,
      account: {
        email: record.emailDisplay,
        playerId: record.playerId,
        nickname: record.nickname,
        linkedAt: record.linkedAt,
        lastSyncedAt: record.lastSyncedAt,
      },
    };
  }
}
