import {OWNER_ARCHITECT_ID} from './src/engine/ownerArchitect.ts';

import { migrateOwnerFitting, parseOwnerLoadout } from './src/engine/ownerLoadout.ts';
import { parseQaFittingDescriptor } from './src/engine/ownerQaCatalog.ts';
import 'dotenv/config';
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CRYPTO_WALLET_CONFIG } from './src/config/cryptoWalletConfig.ts';
import { resolvePlategaModerationCode } from './src/config/legalAndModerationConfig.ts';
import {
  getCryptoDropById,
  isValidTronTxid,
  verifyTronTransactionPayloads,
} from './src/engine/cryptoStoreEngine.ts';
import {
  PLATEGA_MAX_TRANSACTION_RUB,
  buildPreModerationStubResponse,
  buildPlategaTransactionPayload,
  getPublicPlategaTariffs,
  resolvePlategaGatewayStatus,
  validatePlategaPurchaseRequest,
} from './src/engine/plategaEngine.ts';
import { authenticCallback, isPaymentUuid, PlategaGateway, readPlategaConfig, reconcilePlatega, tokenHash, type PaymentOrder } from './src/engine/plategaGateway.ts';
import { MultiplayerRoomManager } from './src/engine/multiplayerRoomManager.ts';
import { ADMIN_REFRESH_MS, parseAccountBan, parseMultiplayerStatus, isBanId, createSocketPlayerId, hashSameOriginSession, parseRoomModeration, verifyRoomAdmin } from './src/engine/multiplayerAuthority.ts';
import { isValidCatOutfitId } from './src/engine/catOutfitShopEngine.ts';
import type { EconomyRewardKind } from './src/engine/economySecurity.ts';
import { sanitizeDiagnosticPayload } from './src/engine/errorDiagnostics.ts';
import {
  createInitialMeowboundRun,
  resolveMeowboundSpin,
  type MeowboundRunState,
} from './src/engine/meowboundEngine.ts';
import { createIpRateLimiter, type IpRateLimiter } from './src/engine/rateLimiter.ts';
import { AccountStorageConflictError, SupabaseAccountPersistenceAdapter, createAccountPersistenceAdapterFromEnv } from './src/engine/accountPersistenceAdapter.ts';
import { SESSION_TTL_MS, ServerAccountStore } from './src/engine/serverAccountStore.ts';
import { isCloudProgressSnapshot } from './src/engine/cloudProgressPrivacy.ts';
import {
  buildDeterministicCoHostTurn,
  detectGentleCoachHint,
  getSpeakingClubRoomByTheme,
} from './src/engine/speakingClubCatalog.ts';
import type { CatOutfitId, UserProgress } from './src/types/learning.ts';
import type {
  AiCoHostPersona,
  ClientToServerEvent,
  ServerToClientEvent,
  SpeakingClubThemeId,
} from './src/types/multiplayer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.K_SERVICE) ||
  process.env.SERVE_DIST === 'true';

function resolveServerBuildMetadata() {
  let version = '1.0.0';
  try {
    const pkg = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')
    ) as { version?: string };
    if (pkg.version?.trim()) version = pkg.version.trim();
  } catch {
    version = '1.0.0';
  }

  const readGit = (cmd: string): string => {
    try {
      return execSync(cmd, { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'] })
        .toString('utf8')
        .trim();
    } catch {
      return '';
    }
  };

  const rawCommit =
    process.env.APP_COMMIT_SHA ||
    process.env.VITE_APP_COMMIT ||
    process.env.GITHUB_SHA ||
    process.env.COMMIT_SHA ||
    process.env.SOURCE_VERSION ||
    readGit('git rev-parse --short HEAD') ||
    process.env.K_REVISION ||
    'workspace';

  const commit = /^[0-9a-f]{10,40}$/i.test(rawCommit.trim())
    ? rawCommit.trim().slice(0, 7)
    : rawCommit.trim();

  const branch =
    (
      process.env.APP_BRANCH ||
      process.env.VITE_APP_BRANCH ||
      process.env.GITHUB_REF_NAME ||
      readGit('git rev-parse --abbrev-ref HEAD') ||
      (process.env.K_SERVICE ? 'ai-studio' : 'workspace')
    ).trim();

  return {
    version,
    commit,
    branch,
    revision: process.env.K_REVISION || null,
    env: isProd ? 'production' : 'development',
  };
}

const SERVER_BUILD_METADATA = resolveServerBuildMetadata();

const VALID_VERBS = [
  'walk',
  'run',
  'go',
  'jump',
  'hop',
  'sit',
  'wait',
  'stand',
  'hide',
  'put',
  'slide',
  'climb',
  'wave',
  'sleep',
  'visit',
  'stop',
] as const;

const VALID_PREPOSITIONS = [
  'to',
  'in',
  'inside',
  'into',
  'on',
  'onto',
  'on top of',
  'over',
  'under',
  'behind',
  'beside',
  'next to',
  'near',
  'between',
  'across',
  'through',
  'down',
  'up',
  'at',
  'around',
  'in front of',
] as const;

const VALID_TARGETS = [
  'fountain',
  'plaza-bench',
  'lantern',
  'cafe',
  'cafe-counter',
  'cafe-table',
  'bistro-table',
  'sofa',
  'umbrella',
  'park',
  'bench',
  'tunnel',
  'box',
  'ball',
  'post',
  'postbox',
  'ramp',
  'crate',
  'bus-stop',
  'crosswalk',
  'streetlamp',
  'arch',
  'column',
  'plinth',
  'urn',
  'telescope',
  'dome',
  'star-lantern',
  'parapet',
  'noticeboard',
  'bakery',
  'market-stall',
  'harbor-dock',
  'clocktower',
  'library',
  'lectern',
  'tree',
  'companion',
] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  const interpretRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const talkRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const cohostRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const verifyTronRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const plategaRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const growthRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 40 });
  const economyRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 80 });
  const diagnosticsRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 80 });
  const ownerQaRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const authRegisterRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const authLoginRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 60 });
  const authSyncRateLimiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 180 });

  const enforceIpRateLimit = (
    limiter: IpRateLimiter,
    req: express.Request,
    res: express.Response
  ): boolean => {
    const check = limiter.consume(req.ip || 'unknown');
    if (!check.allowed) {
      res.setHeader('Retry-After', String(check.retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        retryAfterSeconds: check.retryAfterSeconds,
      });
      return false;
    }
    return true;
  };

  const SESSION_COOKIE_NAME = 'catenglish_session';

  const parseCookieValue = (cookieHeader: string | undefined, name: string): string => {
    if (!cookieHeader) return '';
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) {
        try {
          return decodeURIComponent(part.slice(idx + 1).trim());
        } catch {
          return part.slice(idx + 1).trim();
        }
      }
    }
    return '';
  };

  const extractSessionToken = (
    req: express.Request
  ): { token: string; viaCookie: boolean } => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      if (bearer) return { token: bearer, viaCookie: false };
    }
    const cookieVal = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
    return { token: cookieVal, viaCookie: Boolean(cookieVal) };
  };

  const verifyCookieCsrf = (req: express.Request, res: express.Response): boolean => {
    const requestedWith = String(req.headers['x-requested-with'] ?? '').trim();
    if (requestedWith === 'CatenglishApp') return true;

    const originHeader = String(req.headers.origin ?? '').trim();
    if (originHeader) {
      try {
        const originHost = new URL(originHeader).host.toLowerCase();
        const forwardedHost = String(req.headers['x-forwarded-host'] ?? '')
          .split(',')[0]
          .trim()
          .toLowerCase();
        const hostHeader = String(req.headers.host ?? '').trim().toLowerCase();
        if (originHost && (originHost === forwardedHost || originHost === hostHeader)) {
          return true;
        }
      } catch {
        // reject malformed origin
      }
    }

    res.status(403).json({ error: 'Cross-site request validation failed.' });
    return false;
  };

  const buildSessionCookieHeader = (
    req: express.Request,
    value: string,
    maxAgeSeconds: number
  ): string => {
    const proto = String(req.headers['x-forwarded-proto'] ?? '').toLowerCase();
    const isHttps = req.secure || proto === 'https';
    const parts = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
      'Path=/',
      `Max-Age=${maxAgeSeconds}`,
      'HttpOnly',
    ];
    if (maxAgeSeconds <= 0) {
      parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
    }
    if (isHttps) {
      parts.push('Secure', 'SameSite=None', 'Partitioned');
    } else {
      parts.push('SameSite=Lax');
    }
    return parts.join('; ');
  };

  // Session replacement/logout closes local room privileges immediately; the
  // DB-backed capability is revalidated independently on all privileged actions.
  let invalidateMultiplayerSession = (_hash: string) => {};
  const invalidateSocketCookie = (req: express.Request, newToken?: string) => {
    const previous = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
    if (previous && previous !== newToken) invalidateMultiplayerSession(crypto.createHash('sha256').update(previous).digest('hex'));
    const bearer = extractSessionToken(req).token;
    if (bearer && bearer !== newToken) invalidateMultiplayerSession(crypto.createHash('sha256').update(bearer).digest('hex'));
  };

  const setSessionCookie = (req: express.Request, res: express.Response, token: string) => {
    invalidateSocketCookie(req, token);
    res.setHeader(
      'Set-Cookie',
      buildSessionCookieHeader(req, token, Math.floor(SESSION_TTL_MS / 1000))
    );
  };

  const clearSessionCookie = (req: express.Request, res: express.Response) => {
    invalidateSocketCookie(req);
    res.setHeader('Set-Cookie', buildSessionCookieHeader(req, '', 0));
  };

  const roomManager = new MultiplayerRoomManager();
  const accountAdapter = createAccountPersistenceAdapterFromEnv();
  // Never serve authentication/payment traffic backed by ephemeral state.
  // This read verifies the selected durable database before listening.
  await accountAdapter.verifyStorageReady();
  const accountStore = new ServerAccountStore(accountAdapter);

  // Express 4 does not automatically forward async rejections. Storage outages
  // must never crash the server, disclose credentials or pretend a save succeeded.
  const accountApi = (
    handler: (req: express.Request, res: express.Response) => Promise<void>
  ): express.RequestHandler => (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    void handler(req, res).catch((error: unknown) => {
      if (res.headersSent) { next(error); return; }
      if (error instanceof AccountStorageConflictError) {
        res.status(409).json({ ok: false, error: 'Account changed. Please retry.' });
      } else {
        res.setHeader('Retry-After', '15');
        res.status(503).json({ ok: false, error: 'Account sync is temporarily unavailable. Local progress is kept.' });
      }
    });
  };

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      port: PORT,
      authStorage: accountStore.storageDriver,
      ...SERVER_BUILD_METADATA,
    });
  });

  app.get('/api/cat-town/status', (_req, res) => {
    res.json({
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.get('/api/multiplayer/rooms', (_req, res) => {
    res.json({
      rooms: roomManager.getRoomSummaries(),
    });
  });

  // No admin authority is accepted from email, nickname, request body or frontend.
  // The private SQL RPC rechecks a hashed, unexpired session and DB-managed role.
  app.get('/api/admin/qa-capability', accountApi(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!enforceIpRateLimit(ownerQaRateLimiter, req, res)) return;
    const { token } = extractSessionToken(req);
    if (!token) { res.status(401).json({ authorized: false }); return; }
    if (!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)) {
      res.status(503).json({ authorized: false }); return;
    }
    const authorized = await accountAdapter.readOwnerQaCapability(crypto.createHash('sha256').update(token).digest('hex'));
    res.status(authorized ? 200 : 403).json({ authorized });
  }));

  // Preferences are entirely separate from purchased items, balances, and progress sync.
  app.get('/api/admin/owner-fitting', accountApi(async (req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    if (!enforceIpRateLimit(ownerQaRateLimiter,req,res)) return;
    const {token}=extractSessionToken(req);
    if(!token){res.status(401).json({authorized:false});return;}
    if(!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)){res.status(503).json({authorized:false});return;}
    const result=await accountAdapter.readOwnerFitting(crypto.createHash('sha256').update(token).digest('hex')) as {authorized?:unknown;descriptor?:unknown};
    if(result?.authorized!==true){res.status(403).json({authorized:false});return;}
    res.json({authorized:true,descriptor:parseQaFittingDescriptor(result.descriptor)});
  }));
  app.put('/api/admin/owner-fitting',accountApi(async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    if(!enforceIpRateLimit(ownerQaRateLimiter,req,res))return;
    const {token,viaCookie}=extractSessionToken(req);
    if(!token){res.status(401).json({authorized:false});return;}
    if(viaCookie&&!verifyCookieCsrf(req,res))return;
    if(!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)){res.status(503).json({authorized:false});return;}
    if(!req.body||typeof req.body!=='object'||Array.isArray(req.body)||Object.keys(req.body).length!==1||!Object.hasOwn(req.body,'descriptor')){res.status(400).json({error:'Invalid fitting.'});return;}
    const descriptor=parseQaFittingDescriptor(req.body.descriptor);
    if(req.body.descriptor!==null&&!descriptor){res.status(400).json({error:'Unknown catalog item.'});return;}
    const result=await accountAdapter.writeOwnerFitting(crypto.createHash('sha256').update(token).digest('hex'),descriptor) as {authorized?:unknown;descriptor?:unknown;invalid?:unknown};
    if(result?.authorized!==true){res.status(403).json({authorized:false});return;}
    if(result.invalid===true){res.status(400).json({error:'Invalid fitting.'});return;}
    res.json({authorized:true,descriptor:parseQaFittingDescriptor(result.descriptor)});
  }));

  app.get('/api/admin/owner-loadout',accountApi(async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    if(!enforceIpRateLimit(ownerQaRateLimiter,req,res))return;
    const {token}=extractSessionToken(req);
    if(!token){res.status(401).json({authorized:false});return;}
    if(!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)){res.status(503).json({authorized:false});return;}
    const result=await accountAdapter.readOwnerLoadout(crypto.createHash('sha256').update(token).digest('hex')) as {authorized?:unknown;loadout?:unknown;legacy?:unknown};
    if(result?.authorized!==true){res.status(403).json({authorized:false});return;}
    const loadout=result.loadout===null?migrateOwnerFitting(result.legacy):parseOwnerLoadout(result.loadout);
    if(!loadout){res.status(503).json({error:'Invalid stored loadout.'});return;}
    res.json({authorized:true,loadout});
  }));
  app.put('/api/admin/owner-loadout',accountApi(async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    if(!enforceIpRateLimit(ownerQaRateLimiter,req,res))return;
    const {token,viaCookie}=extractSessionToken(req);
    if(!token){res.status(401).json({authorized:false});return;}
    if(viaCookie&&!verifyCookieCsrf(req,res))return;
    if(!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)){res.status(503).json({authorized:false});return;}
    const body=req.body;
    const loadout=body&&typeof body==='object'&&!Array.isArray(body)&&Object.keys(body).length===1?parseOwnerLoadout(body.loadout):null;
    if(!loadout){res.status(400).json({error:'Invalid loadout.'});return;}
    const result=await accountAdapter.writeOwnerLoadout(crypto.createHash('sha256').update(token).digest('hex'),loadout) as {authorized?:unknown;loadout?:unknown;invalid?:unknown};
    if(result?.authorized!==true){res.status(403).json({authorized:false});return;}
    if(result.invalid===true){res.status(400).json({error:'Invalid loadout.'});return;}
    const saved=parseOwnerLoadout(result.loadout);
    if(!saved){res.status(503).json({error:'Invalid stored loadout.'});return;}
    res.json({authorized:true,loadout:saved});
  }));

  app.get('/api/admin/studio', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(diagnosticsRateLimiter, req, res)) return;
    const { token } = extractSessionToken(req);
    if (!token) { res.status(401).json({ error: 'Sign in required.' }); return; }
    if (!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)) {
      res.status(503).json({ error: 'Studio requires the dedicated CatEnglish database.' });
      return;
    }
    const days = req.query.days === '7' ? 7 : req.query.days === '90' ? 90 : 30;
    const offset = Number(req.query.offset ?? 0);
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100000) {
      res.status(400).json({ error: 'Invalid page.' }); return;
    }
    const data = await accountAdapter.readStudio(crypto.createHash('sha256').update(token).digest('hex'), days, offset);
    if (!data || typeof data !== 'object' || !('authorized' in data)) {
      res.status(503).json({ error: 'Studio data unavailable.' }); return;
    }
    if (data.authorized !== true) { res.status(403).json({ error: 'Administrator access required.' }); return; }
    res.json(data);
  }));

  app.get('/api/auth/me', accountApi(async (req, res) => {
    const { token, viaCookie } = extractSessionToken(req);
    if (!token) {
      res.status(401).json({ authenticated: false, error: 'Not signed in.' });
      return;
    }
    const result = await accountStore.getSessionAccount(token);
    if (!result.ok) {
      if (viaCookie) clearSessionCookie(req, res);
      res.status(result.status).json({ authenticated: false, error: result.error });
      return;
    }
    res.json({
      authenticated: true,
      account: result.account,
      progress: result.progress,
      expiresAt: result.expiresAt,
      storageDriver: accountStore.storageDriver,
    });
  }));

  const handleRegisterRequest = async (req: express.Request, res: express.Response) => {
    if (!enforceIpRateLimit(authRegisterRateLimiter, req, res)) return;
    const clientIp = req.ip || 'unknown';
    if (!accountStore.checkAuthRateLimit(`link:${clientIp}`)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword =
      typeof req.body?.password === 'string'
        ? req.body.password
        : typeof req.body?.passcode === 'string'
          ? req.body.passcode
          : '';
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname : 'CatLearner';
    const referralCode =
      typeof req.body?.referralCode === 'string' ? req.body.referralCode : undefined;
    const progress = req.body?.progress as UserProgress | undefined;

    if (!isCloudProgressSnapshot(progress)) {
      res.status(400).json({ error: 'Valid learning progress snapshot is required.' });
      return;
    }

    const result = await accountStore.linkAccount({
      email,
      passcode: rawPassword,
      playerId,
      nickname,
      progress,
      referralCode,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    setSessionCookie(req, res, result.token);
    res.json({
      authenticated: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
      progress: result.progress,
      referralApplied: result.referralApplied,
      referralCoinsAwarded: result.referralCoinsAwarded,
    });
  };

  app.post('/api/auth/register', accountApi(handleRegisterRequest));
  app.post('/api/account/link', accountApi(handleRegisterRequest));

  const handleLoginRequest = async (req: express.Request, res: express.Response) => {
    if (!enforceIpRateLimit(authLoginRateLimiter, req, res)) return;
    const clientIp = req.ip || 'unknown';
    if (!accountStore.checkAuthRateLimit(`login:${clientIp}`)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword =
      typeof req.body?.password === 'string'
        ? req.body.password
        : typeof req.body?.passcode === 'string'
          ? req.body.passcode
          : '';
    const guestProgress = req.body?.guestProgress;
    if (guestProgress !== undefined && !isCloudProgressSnapshot(guestProgress)) {
      res.status(400).json({ error: 'Valid guest progress snapshot is required.' });
      return;
    }

    const result = await accountStore.loginAccount({
      email,
      passcode: rawPassword,
      guestProgress,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    setSessionCookie(req, res, result.token);
    res.json({
      authenticated: true,
      account: result.account,
      token: result.token,
      expiresAt: result.expiresAt,
      progress: result.progress,
      mergedGuestProgress: result.mergedGuestProgress,
    });
  };

  app.post('/api/auth/login', accountApi(handleLoginRequest));
  app.post('/api/account/login', accountApi(handleLoginRequest));

  const handleSyncRequest = async (req: express.Request, res: express.Response) => {
    if (!enforceIpRateLimit(authSyncRateLimiter, req, res)) return;
    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;

    const progress = req.body?.progress as UserProgress | undefined;
    const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname : undefined;
    const merge = Boolean(req.body?.merge);

    if (!isCloudProgressSnapshot(progress)) {
      res.status(400).json({ error: 'Valid progress payload is required.' });
      return;
    }

    const expected = req.body?.expectedAccount;
    if (expected !== undefined && (typeof expected?.email !== 'string' || typeof expected?.playerId !== 'string')) {
      res.status(400).json({ error: 'Invalid account scope.' }); return;
    }
    const result = await accountStore.syncProgress(token, progress, nickname, { merge, expectedAccount: expected });
    if (!result.ok) {
      if (result.status === 401 && viaCookie) clearSessionCookie(req, res);
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ account: result.account, progress: result.progress });
  };

  app.post('/api/auth/sync', accountApi(handleSyncRequest));
  app.post('/api/account/sync', accountApi(handleSyncRequest));

  const handleLogoutRequest = async (req: express.Request, res: express.Response) => {
    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;
    await accountStore.revokeToken(token);
    clearSessionCookie(req, res);
    res.json({ ok: true });
  };

  app.post('/api/auth/logout', accountApi(handleLogoutRequest));
  app.post('/api/account/logout', accountApi(handleLogoutRequest));

  app.get('/api/growth/status', accountApi(async (req, res) => {
    const { token } = extractSessionToken(req);
    const playerId = typeof req.query?.playerId === 'string' ? req.query.playerId : undefined;
    const status = await accountStore.getGrowthStatus({
      token,
      playerId,
      clientIp: req.ip || 'unknown',
    });
    res.json(status);
  }));

  app.post('/api/growth/activate-referral', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(growthRateLimiter, req, res)) return;

    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;

    const referralCode =
      typeof req.body?.referralCode === 'string' ? req.body.referralCode : '';

    const result = await accountStore.activateReferralForSession({
      token,
      referralCode,
    });

    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    res.json({
      ok: true,
      referredByCode: result.referredByCode,
      coinsAwarded: result.coinsAwarded,
      progress: result.progress,
    });
  }));

  app.post('/api/growth/claim-social-crate', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(growthRateLimiter, req, res)) return;

    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;

    const postUrl = typeof req.body?.postUrl === 'string' ? req.body.postUrl : '';
    const followedOfficialHandle = Boolean(req.body?.followedOfficialHandle);
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : undefined;
    const ownedOutfitIds: CatOutfitId[] = Array.isArray(req.body?.ownedOutfitIds)
      ? (req.body.ownedOutfitIds as unknown[]).filter(
          (id): id is CatOutfitId => typeof id === 'string' && isValidCatOutfitId(id)
        )
      : [];

    const outcome = await accountStore.claimSocialCrate({
      token,
      playerId,
      clientIp: req.ip || 'unknown',
      postUrl,
      followedOfficialHandle,
      ownedOutfitIds,
    });

    res.status(outcome.status).json(outcome.body);
  }));

  app.post('/api/growth/complete-referral-milestone', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(growthRateLimiter, req, res)) return;

    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;

    const hasActivityCompleted = Boolean(req.body?.hasActivityCompleted);
    const result = await accountStore.completeReferralMilestone({
      token,
      hasActivityCompleted,
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    res.json({
      ok: true,
      unlocked: result.unlocked,
      alreadyUnlocked: result.alreadyUnlocked,
      newcomerCoinsAwarded: result.newcomerCoinsAwarded,
      inviterCoinsAwarded: result.inviterCoinsAwarded,
      progress: result.progress,
    });
  }));

  app.post('/api/diagnostics/client-error', (req, res) => {
    if (!enforceIpRateLimit(diagnosticsRateLimiter, req, res)) return;
    const sanitized = sanitizeDiagnosticPayload(req.body);
    if (!sanitized) {
      res.status(400).json({ ok: false, error: 'Diagnostic message is required.' });
      return;
    }

    console.warn('[Catenglish Client Diagnostic]', JSON.stringify(sanitized));
    res.json({ ok: true, accepted: true, event: sanitized });
  });

  // For product telemetry only count allowlisted first-party event names.
  // No free-text metadata, IP, email, stable device ID or chat transcript is stored.
  const meowboundRunStore = new Map<string, MeowboundRunState>();
  app.post('/api/analytics/event', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(diagnosticsRateLimiter, req, res)) return;
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!/^[a-z0-9_]{1,48}$/.test(name)) {
      res.status(400).json({ ok: false, error: 'Valid event name is required.' }); return;
    }
    if (!(accountAdapter instanceof SupabaseAccountPersistenceAdapter)) {
      res.json({ ok: true, accepted: false, storage: 'disabled' }); return;
    }
    const accepted = await accountAdapter.recordProductEvent(name);
    res.json({ ok: true, accepted, storage: accepted ? 'daily-aggregate' : 'ignored' });
  }));

  app.post('/api/meowbound/spin', (req, res) => {
    if (!enforceIpRateLimit(economyRateLimiter, req, res)) return;
    const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim().slice(0, 48) : '';
    const dateIso =
      typeof req.body?.dateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateIso)
        ? req.body.dateIso
        : new Date().toISOString().slice(0, 10);
    const runIndex =
      typeof req.body?.runIndex === 'number' && Number.isFinite(req.body.runIndex)
        ? Math.max(0, Math.floor(req.body.runIndex))
        : 0;
    const requestId =
      typeof req.body?.requestId === 'string' ? req.body.requestId.trim().slice(0, 64) : '';
    const level =
      req.body?.level === 'A2' || req.body?.level === 'B1' ? req.body.level : 'A1';

    if (!userId || !requestId) {
      res.status(400).json({ ok: false, error: 'userId and requestId are required.' });
      return;
    }

    const runKey = `${userId}:${dateIso}:${runIndex}`;
    let runState = meowboundRunStore.get(runKey);
    if (!runState) {
      if (meowboundRunStore.size > 400) {
        const oldestKey = meowboundRunStore.keys().next().value;
        if (oldestKey) meowboundRunStore.delete(oldestKey);
      }
      runState = createInitialMeowboundRun({ userId, dateIso, runIndex, level });
    }
    const result = resolveMeowboundSpin(runState, requestId);
    if (result.error) {
      res.status(409).json({ ok: false, error: result.error, outcome: result.outcome });
      return;
    }
    meowboundRunStore.set(runKey, result.nextState);
    res.json({
      ok: true,
      replayed: result.replayed,
      spinId: result.outcome.spinId,
      outcome: result.outcome,
      pityGuaranteedNext: result.nextState.pityGuaranteedNext,
      consecutiveMisses: result.nextState.consecutiveMisses,
      spinsRemaining: result.nextState.spinsRemaining,
    });
  });

  app.post('/api/economy/claim-reward', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(economyRateLimiter, req, res)) return;

    const { token, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;

    const kind = typeof req.body?.kind === 'string' ? (req.body.kind as EconomyRewardKind) : '';
    const claimId = typeof req.body?.claimId === 'string' ? req.body.claimId : '';
    const todayIso =
      typeof req.body?.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.todayIso)
        ? req.body.todayIso
        : undefined;

    if (!kind || !claimId) {
      res.status(400).json({ ok: false, error: 'Reward kind and claimId are required.' });
      return;
    }

    const result = await accountStore.claimEconomyReward({
      token,
      kind: kind as EconomyRewardKind,
      claimId,
      todayIso,
    });
    if (!result.ok) {
      res.status(result.status).json({ ok: false, error: result.error });
      return;
    }

    res.json(result);
  }));

  app.post('/api/cat-town/interpret', async (req, res) => {
    if (!enforceIpRateLimit(interpretRateLimiter, req, res)) return;
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const nearbyLandmark =
      typeof req.body?.nearbyLandmark === 'string' ? req.body.nearbyLandmark.trim() : 'Central Fountain';
    const availableTargets = Array.isArray(req.body?.availableTargets)
      ? (req.body.availableTargets as unknown[])
          .filter((t): t is string => typeof t === 'string')
          .slice(0, 10)
      : [];

    if (!command) {
      res.status(400).json({ error: 'Command text is required.' });
      return;
    }

    try {
      const targetHint =
        availableTargets.length > 0
          ? `\nValid targetId values in this location: ${availableTargets.join(', ')}`
          : '';
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Learner command: "${command}"\nCat current location: "${nearbyLandmark}"${targetHint}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are the Cat Town English Physics Coach. Map the learner command to Cat Town verb(s), spatial preposition(s), and target landmark/prop(s). Populate steps (1-3 steps in order) for multi-step commands, plus top-level verb, preposition, targetId, optional "ball" objectItem, and a short 1-sentence encouraging coachMessage explaining the spatial grammar. Never include markdown.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verb: {
                type: Type.STRING,
                description: `One of: ${VALID_VERBS.join(', ')}`,
              },
              preposition: {
                type: Type.STRING,
                description: `One of: ${VALID_PREPOSITIONS.join(', ')}`,
              },
              targetId: {
                type: Type.STRING,
                description: `One of: ${VALID_TARGETS.join(', ')}`,
              },
              steps: {
                type: Type.ARRAY,
                description: 'Ordered sequence of 1-3 spatial movement steps.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    verb: { type: Type.STRING },
                    preposition: { type: Type.STRING },
                    targetId: { type: Type.STRING },
                  },
                },
              },
              objectItem: {
                type: Type.STRING,
                description: 'Either "ball" when moving/putting the coral ball, or empty string.',
              },
              coachMessage: {
                type: Type.STRING,
                description: 'Encouraging 1-sentence English coaching note under 24 words.',
              },
            },
            required: ['verb', 'preposition', 'targetId', 'coachMessage'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        verb?: string;
        preposition?: string;
        targetId?: string;
        steps?: { verb?: string; preposition?: string; targetId?: string }[];
        objectItem?: string;
        coachMessage?: string;
      };

      const verb = VALID_VERBS.includes(parsed.verb as (typeof VALID_VERBS)[number])
        ? parsed.verb
        : 'walk';
      const preposition = VALID_PREPOSITIONS.includes(
        parsed.preposition as (typeof VALID_PREPOSITIONS)[number]
      )
        ? parsed.preposition
        : 'to';
      const targetId = VALID_TARGETS.includes(
        parsed.targetId as (typeof VALID_TARGETS)[number]
      )
        ? parsed.targetId
        : 'fountain';

      const sanitizedSteps = Array.isArray(parsed.steps)
        ? parsed.steps
            .filter(
              (s) =>
                s &&
                typeof s.verb === 'string' &&
                typeof s.preposition === 'string' &&
                typeof s.targetId === 'string' &&
                VALID_TARGETS.includes(s.targetId as (typeof VALID_TARGETS)[number])
            )
            .slice(0, 3)
            .map((s) => ({
              verb: VALID_VERBS.includes(s.verb as (typeof VALID_VERBS)[number]) ? s.verb! : 'walk',
              preposition: VALID_PREPOSITIONS.includes(
                s.preposition as (typeof VALID_PREPOSITIONS)[number]
              )
                ? s.preposition!
                : 'to',
              targetId: s.targetId!,
            }))
        : undefined;

      res.json({
        verb,
        preposition,
        targetId,
        steps: sanitizedSteps && sanitizedSteps.length > 0 ? sanitizedSteps : undefined,
        objectItem: parsed.objectItem === 'ball' ? 'ball' : undefined,
        coachMessage:
          typeof parsed.coachMessage === 'string' && parsed.coachMessage.trim()
            ? parsed.coachMessage.trim().slice(0, 200)
            : 'Nice English phrasing! Watch your cat follow that exact 3D path.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to interpret command.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/talk-with-cat', async (req, res) => {
    if (!enforceIpRateLimit(talkRateLimiter, req, res)) return;
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 400) : '';
    const difficulty =
      req.body?.difficulty === 'kids' ||
      req.body?.difficulty === 'natural-b1' ||
      req.body?.difficulty === 'fluent-c1' ||
      req.body?.difficulty === 'easy-a2'
        ? req.body.difficulty
        : 'easy-a2';
    const topicTitle =
      typeof req.body?.topicTitle === 'string' ? req.body.topicTitle.trim().slice(0, 60) : 'Daily Routine';
    const persona = req.body?.persona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';
    const outfits = Array.isArray(req.body?.outfits)
      ? req.body.outfits
          .filter((o: unknown): o is string => typeof o === 'string')
          .slice(0, 6)
          .join(', ')
      : 'none';
    const sceneCaption =
      typeof req.body?.sceneCaption === 'string'
        ? req.body.sceneCaption.trim().slice(0, 120)
        : 'Happy studio pose';

    if (!message) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    const VALID_TALK_ACTIONS = [
      'none',
      'box-jump',
      'box-sit',
      'box-out',
      'tunnel-run',
      'fence-jump',
      'sofa-under',
      'sofa-behind',
      'sofa-sit',
      'table-brush',
      'fish-eat',
      'fish-hungry',
      'music-listen',
      'bird-watch',
      'stairs-climb',
      'door-wave',
      'rug-stretch',
      'toy-search',
      'calm-down',
      'sleep-nap',
      'classroom-teach',
      'happy-smile',
    ] as const;

    const focusMode =
      req.body?.focusMode === 'coach' || req.body?.focusMode === 'quiz'
        ? req.body.focusMode
        : 'friendly';

    const difficultyNote =
      difficulty === 'kids'
        ? 'Use very simple, playful 1-2 short sentences suitable for young kids (A1).'
        : difficulty === 'natural-b1'
          ? 'Use warm, natural everyday B1 English in 2 concise sentences.'
          : difficulty === 'fluent-c1'
            ? 'Use nuanced, expressive B2–C2 English with idiomatic phrasing and natural discourse markers in 2 concise sentences.'
            : 'Use clear, friendly Easy/A2 English in 1-2 short sentences.';

    const focusNote =
      focusMode === 'coach'
        ? 'Also provide a helpful writingUpgrade object with correctedText, naturalPhrasing, a 1-line tip, and a 2-4 word saveablePhrase.'
        : 'Also include a concise writingUpgrade object polishing or upgrading the learner sentence naturally.';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Learner said: "${message}"\nTopic: ${topicTitle}\nYour persona: ${persona}\nEquipped outfits: ${outfits || 'none'}\nCurrent 3D scene: ${sceneCaption}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are ${persona}, a friendly 3D matte-vinyl English-tutor cat sitting across the sofa in the Cozy Lounge. ${difficultyNote} ${focusNote} Respond warmly, include one simple follow-up prompt/question to keep the conversation flowing, and never output markdown.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Warm cat reply under 40 words.',
              },
              gentleCoach: {
                type: Type.STRING,
                description: 'Optional gentle phrasing suggestion or empty string.',
              },
              actionId: {
                type: Type.STRING,
                description: `One of: ${VALID_TALK_ACTIONS.join(', ')}`,
              },
              writingUpgrade: {
                type: Type.OBJECT,
                properties: {
                  grammarStatus: {
                    type: Type.STRING,
                    description: 'Either "clean" or "improved".',
                  },
                  correctedText: {
                    type: Type.STRING,
                    description: 'Clean corrected version of the learner sentence.',
                  },
                  naturalPhrasing: {
                    type: Type.STRING,
                    description: 'A smoother, natural way to express the same thought.',
                  },
                  tip: {
                    type: Type.STRING,
                    description: 'One concise, encouraging 1-line tip.',
                  },
                  saveablePhrase: {
                    type: Type.STRING,
                    description: 'Short 2-5 word useful English expression from the upgrade.',
                  },
                  saveableMeaning: {
                    type: Type.STRING,
                    description: 'Short plain English meaning of saveablePhrase.',
                  },
                },
              },
            },
            required: ['reply', 'actionId'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        gentleCoach?: string;
        actionId?: string;
        writingUpgrade?: {
          grammarStatus?: string;
          correctedText?: string;
          naturalPhrasing?: string;
          tip?: string;
          saveablePhrase?: string;
          saveableMeaning?: string;
        };
      };

      const actionId = VALID_TALK_ACTIONS.includes(
        parsed.actionId as (typeof VALID_TALK_ACTIONS)[number]
      )
        ? parsed.actionId
        : 'none';

      res.json({
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim().slice(0, 260)
            : 'Meow! That sounds lovely — tell me more!',
        gentleCoach:
          typeof parsed.gentleCoach === 'string' && parsed.gentleCoach.trim()
            ? parsed.gentleCoach.trim().slice(0, 180)
            : undefined,
        actionId: actionId === 'none' ? null : actionId,
        writingUpgrade: parsed.writingUpgrade ?? undefined,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate cat reply.';
      res.status(200).json({ fallback: true, reason: msg });
    }
  });

  async function generateMeowhubCoHostReply(params: {
    themeId: SpeakingClubThemeId;
    questionPrompt: string;
    questionIndex: number;
    turnCount: number;
    mode: 'reply' | 'nudge';
    userText?: string;
    speakerName?: string;
    recentChat?: { speaker: string; text: string; isAi?: boolean }[];
    quietParticipants?: string[];
  }): Promise<{
    host: AiCoHostPersona;
    reply: string;
    coachHint?: string;
    usedFallback: boolean;
  }> {
    const baseline = buildDeterministicCoHostTurn({
      themeId: params.themeId,
      questionIndex: params.questionIndex,
      turnIndex: params.turnCount,
      userText: params.userText,
      speakerName: params.speakerName,
      quietParticipants: params.quietParticipants,
      mode: params.mode,
    });

    const ai = getGeminiClient();
    if (!ai) {
      return { ...baseline, usedFallback: true };
    }

    const spec = getSpeakingClubRoomByTheme(params.themeId);
    const otherHost =
      spec.coHosts[0].id === baseline.host.id ? spec.coHosts[1] : spec.coHosts[0];
    const transcript = (params.recentChat ?? [])
      .slice(-5)
      .map((m) => `${m.speaker}: ${m.text}`)
      .join('\n');
    const quietHint =
      params.quietParticipants && params.quietParticipants.length > 0
        ? `Quiet learners you can gently invite: ${params.quietParticipants.join(', ')}.`
        : '';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          `Room: ${spec.title} (${spec.topicTitle}, CEFR ${spec.level})`,
          `Active Discussion Prompt: ${params.questionPrompt}`,
          `You are co-host cat "${baseline.host.name}" (${baseline.host.roleLabel} — ${baseline.host.stanceLabel}).`,
          `Contrasting co-host cat in room: "${otherHost.name}" (${otherHost.stanceLabel}).`,
          transcript ? `Recent chat:\n${transcript}` : '',
          params.userText
            ? `Latest learner message from ${params.speakerName || 'Learner'}: "${params.userText}"`
            : 'Task: Spark discussion with a contrasting take and ask a warm follow-up question.',
          quietHint,
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You co-host a live English Speaking Club inside 3D Meowhub at CEFR ${spec.level}. Keep your reply warm, natural, and concise (under 42 words). Maintain your distinct perspective vs. ${otherHost.name}, react specifically to what the learner wrote (or invite quiet learners if nudging), ask one open follow-up question, and never break character. Only fill coachHint if there is a clear grammar/wording slip (e.g., "a housing", "luggages", "listen music", "in abroad")—keep coachHint under 22 words and encouraging.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Concise, friendly speaking-club response ending with a natural follow-up question.',
              },
              coachHint: {
                type: Type.STRING,
                description: 'Optional brief grammar/phrasing tip or empty string if message is clean.',
              },
            },
            required: ['reply'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        reply?: string;
        coachHint?: string;
      };
      const reply =
        typeof parsed.reply === 'string' && parsed.reply.trim()
          ? parsed.reply.trim().slice(0, 300)
          : baseline.reply;
      const coachHint =
        typeof parsed.coachHint === 'string' && parsed.coachHint.trim()
          ? parsed.coachHint.trim().slice(0, 180)
          : baseline.coachHint ??
            (params.userText ? detectGentleCoachHint(params.userText, params.themeId) : undefined);

      return {
        host: baseline.host,
        reply,
        coachHint,
        usedFallback: false,
      };
    } catch {
      return { ...baseline, usedFallback: true };
    }
  }

  app.post('/api/meowhub/cohost', async (req, res) => {
    if (!enforceIpRateLimit(cohostRateLimiter, req, res)) return;
    const rawTheme = typeof req.body?.themeId === 'string' ? req.body.themeId : '';
    const spec = getSpeakingClubRoomByTheme(rawTheme as SpeakingClubThemeId);
    const questionIndex = Number.isFinite(Number(req.body?.questionIndex))
      ? Math.max(0, Math.floor(Number(req.body.questionIndex)))
      : 0;
    const turnCount = Number.isFinite(Number(req.body?.turnCount))
      ? Math.max(0, Math.floor(Number(req.body.turnCount)))
      : 0;
    const mode = req.body?.mode === 'nudge' ? 'nudge' : 'reply';
    const userText = typeof req.body?.userText === 'string' ? req.body.userText.trim().slice(0, 240) : '';
    const speakerName =
      typeof req.body?.speakerName === 'string' ? req.body.speakerName.trim().slice(0, 24) : 'Learner';
    const quietParticipants = Array.isArray(req.body?.quietParticipants)
      ? (req.body.quietParticipants as unknown[])
          .filter((q): q is string => typeof q === 'string')
          .slice(0, 6)
      : [];
    const recentChat = Array.isArray(req.body?.recentChat)
      ? (req.body.recentChat as { speaker?: unknown; text?: unknown }[])
          .filter((m) => typeof m?.speaker === 'string' && typeof m?.text === 'string')
          .slice(-6)
          .map((m) => ({ speaker: String(m.speaker), text: String(m.text) }))
      : [];

    const activeQ = spec.questions[questionIndex % spec.questions.length] ?? spec.questions[0];
    const result = await generateMeowhubCoHostReply({
      themeId: spec.themeId,
      questionPrompt: activeQ.prompt,
      questionIndex,
      turnCount,
      mode,
      userText,
      speakerName,
      recentChat,
      quietParticipants,
    });

    res.json({
      hostId: result.host.id,
      hostName: result.host.name,
      roleLabel: result.host.roleLabel,
      reply: result.reply,
      coachHint: result.coachHint,
      usedFallback: result.usedFallback,
    });
  });

  app.get('/api/crypto/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (isProd || process.env.TRON_STAGING_REDEMPTION_ENABLED !== 'true') {
      res.json({ checkoutAvailable: false });
      return;
    }
    try {
      const { token } = extractSessionToken(req);
      const authenticated = Boolean(token && (await accountStore.getSessionAccount(token)).ok);
      res.json({ checkoutAvailable: authenticated });
    } catch {
      res.status(503).json({ checkoutAvailable: false });
    }
  });

  app.post('/api/crypto/verify-tron', async (req, res) => {
    if (!enforceIpRateLimit(verifyTronRateLimiter, req, res)) return;

    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
    const rawTxid = typeof req.body?.txid === 'string' ? req.body.txid.trim() : '';

    const item = getCryptoDropById(itemId);
    if (!item) {
      res.status(400).json({
        verified: false,
        verificationStatus: 'unknown_item',
        error: 'Unknown Crypto Vault item.',
      });
      return;
    }

    if (!isValidTronTxid(rawTxid)) {
      res.status(400).json({
        verified: false,
        verificationStatus: 'invalid_txid',
        error: 'A valid 64-character hexadecimal TRON TXID is required.',
      });
      return;
    }

    const cleanTxid = rawTxid.toLowerCase();
    // The snapshot ledger is serialized inside one server instance only. On-chain
    // redemptions remain disabled unless a single-replica staging operator opts in.
    if (isProd || process.env.TRON_STAGING_REDEMPTION_ENABLED !== 'true') {
      res.status(503).json({ verified: false, verificationStatus: 'network_unavailable', error: 'Crypto redemption is unavailable. Do not send a payment.' });
      return;
    }
    const { token: sessionToken, viaCookie } = extractSessionToken(req);
    if (viaCookie && !verifyCookieCsrf(req, res)) return;
    try {
      if (!sessionToken || !(await accountStore.getSessionAccount(sessionToken)).ok) {
        res.status(401).json({ verified: false, error: 'Sign in before redeeming a verified payment.' });
        return;
      }
    } catch {
      res.status(503).json({ verified: false, error: 'Account verification is temporarily unavailable.' });
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      const tronApiKey = process.env.TRONGRID_API_KEY?.trim();
      if (tronApiKey) {
        headers['TRON-PRO-API-KEY'] = tronApiKey;
      }

      const [txRes, eventsRes] = await Promise.all([
        fetch(`https://api.trongrid.io/v1/transactions/${cleanTxid}`, {
          headers,
          signal: controller.signal,
        }),
        fetch(`https://api.trongrid.io/v1/transactions/${cleanTxid}/events`, {
          headers,
          signal: controller.signal,
        }),
      ]);

      if (!txRes.ok || !eventsRes.ok) {
        res.status(503).json({
          verified: false,
          verificationStatus: 'network_unavailable',
          error: 'Unable to reach TRON blockchain verification right now. Please try again.',
        });
        return;
      }

      const [txPayload, eventsPayload] = await Promise.all([txRes.json(), eventsRes.json()]);
      const verification = verifyTronTransactionPayloads(
        txPayload,
        eventsPayload,
        item,
        CRYPTO_WALLET_CONFIG.recipientAddress
      );

      if (!verification.verified) {
        res.status(422).json({
          verified: false,
          verificationStatus: 'unconfirmed_on_chain',
          error: verification.reason,
        });
        return;
      }

      const redemption = await accountStore.recordVerifiedCryptoUnlock({
        token: sessionToken,
        itemId: item.id,
        txid: cleanTxid,
      });
      if (!redemption.ok) {
        res.status(redemption.status).json({ verified: false, error: redemption.error });
        return;
      }

      res.json({
        verified: true,
        verificationStatus: 'confirmed',
        itemId: item.id,
        txid: cleanTxid,
        asset: verification.asset,
        reason: verification.reason,
      });
    } catch {
      res.status(503).json({
        verified: false,
        verificationStatus: 'network_unavailable',
        error: 'TRON verification timed out or is unreachable. Try again shortly.',
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  const plategaConfig = readPlategaConfig();
  const durablePlatega = accountAdapter instanceof SupabaseAccountPersistenceAdapter ? accountAdapter : null;
  const plategaGateway = plategaConfig ? new PlategaGateway(plategaConfig) : null;
  const canReconcilePlatega = async () => {
    if (!durablePlatega || !plategaGateway) return false;
    try { return await durablePlatega.plategaReady(); } catch { return false; }
  };

  const canAcceptPlatega = async () => process.env.PLATEGA_LIVE_ENABLED === 'true' && await canReconcilePlatega();

  app.get('/api/platega/status', accountApi(async (_req, res) => {
    const live = await canAcceptPlatega();
    const gateway = resolvePlategaGatewayStatus({
      liveFlag: process.env.PLATEGA_LIVE_ENABLED === 'true',
      merchantId: process.env.PLATEGA_MERCHANT_ID,
      secret: process.env.PLATEGA_SECRET,
      adapterActivated: live,
    });
    const moderationCode = resolvePlategaModerationCode(
      process.env.PLATEGA_MODERATION_CODE ?? process.env.VITE_PLATEGA_MODERATION_CODE
    );
    res.json({ok:true,mode:gateway.mode,status:gateway.gatewayStatus,
      livePaymentsAvailable:gateway.livePaymentsAvailable,maxAmountRub:PLATEGA_MAX_TRANSACTION_RUB,
      currency:'RUB',moderationCode,tariffs:getPublicPlategaTariffs()});
  }));

  app.post('/api/platega/create-payment', accountApi(async (req, res) => {
    if (!enforceIpRateLimit(plategaRateLimiter, req, res)) return;
    const tariffId=typeof req.body?.tariffId==='string'?req.body.tariffId.trim():'';
    const email=typeof req.body?.email==='string'?req.body.email:'';
    const requestedAmountRaw=req.body?.amountRub??req.body?.priceRub;
    const requestedAmountRub=requestedAmountRaw==null?null:Number(requestedAmountRaw);
    const validation=validatePlategaPurchaseRequest({tariffId,email,customAmountRub:requestedAmountRub});
    if(!validation.ok||!validation.tariff||!validation.email|| (requestedAmountRub!==null&&requestedAmountRub!==validation.tariff.priceRub)){
      res.status(400).json({ok:false,granted:false,error:validation.error??'Submitted amount does not match authoritative tariff price.'});return;
    }
    const moderationCode=resolvePlategaModerationCode(process.env.PLATEGA_MODERATION_CODE??process.env.VITE_PLATEGA_MODERATION_CODE);
    const stub=buildPreModerationStubResponse({tariff:validation.tariff,email:validation.email,
      originUrl:process.env.APP_URL||'https://cat-english.ai.studio',moderationCode});
    if(!await canAcceptPlatega()||!durablePlatega||!plategaGateway||!plategaConfig){
      if(process.env.PLATEGA_LIVE_ENABLED==='true'&&process.env.PLATEGA_MERCHANT_ID&&process.env.PLATEGA_SECRET){
        res.status(503).json({...stub,ok:false,status:'gateway_not_activated',gatewayStatus:'awaiting_activation',
          message:'Platega live redirect adapter awaits merchant approval and verified durable storage. No funds were charged.',
          messageRu:'Оплата недоступна до завершения подключения. Средства не списаны.',
          messageEs:'Pago no disponible. No se cobraron fondos.'});
      }else res.json(stub);
      return;
    }
    const {token,viaCookie}=extractSessionToken(req);
    if(viaCookie&&!verifyCookieCsrf(req,res))return;
    if(!token){res.status(401).json({error:'Sign in to purchase coins.'});return;}
    const account=await accountStore.getSessionAccount(token);
    if(!account.ok){res.status(401).json({error:'Sign in to purchase coins.'});return;}
    if(account.progress.track==='kids'||account.progress.learnerFor==='child'){res.status(403).json({error:'Purchases are unavailable in the child learning path.'});return;}
    if(account.account.email.toLowerCase()!==validation.email){res.status(400).json({error:'Use the email of your signed-in account.'});return;}
    if(!isPaymentUuid(req.body?.requestId)){res.status(400).json({error:'A checkout request ID is required.'});return;}
    let order=await durablePlatega.plategaStart(tokenHash(token),req.body.requestId,tariffId) as PaymentOrder;
    if(!order.authorized){res.status(401).json({error:'Sign in to purchase coins.'});return;}
    if(order.conflict||!isPaymentUuid(order.orderId)||order.tariffId!==tariffId||order.amountRub!==validation.tariff.priceRub||order.coins!==validation.tariff.coinsGranted){res.status(409).json({error:'Checkout conflict. Do not create another payment.'});return;}
    if(order.created){
      // On timeout/unknown write, the existing creating row remains: NEVER blindly retry a provider POST.
      if(order.payerEmail!==validation.email){res.status(409).json({error:'Account email changed. Contact support.'});return;}
      try {
        const created=await plategaGateway.create(order.orderId,validation.tariff,order.payerEmail);
        order=await durablePlatega.plategaBind(order.orderId,created.providerId,created.paymentUrl) as PaymentOrder;
      }catch{res.status(503).json({error:'Payment creation may be pending. Check status or contact support; do not pay twice.',orderId:order.orderId});return;}
    }
    if(!isPaymentUuid(order.orderId)||order.state!=='pending'||!order.paymentUrl){
      res.status(409).json({error:order.granted?'Payment already credited.':'Payment status needs review. Do not create a duplicate.',orderId:order.orderId});return;
    }
    res.json({ok:true,status:'ready_for_redirect',gatewayStatus:'live',livePaymentsAvailable:true,granted:false,
      moderationCode:null,orderId:order.orderId,paymentUrl:order.paymentUrl,
      transactionPayload:buildPlategaTransactionPayload({tariff:validation.tariff,email:validation.email,
        orderId:order.orderId,originUrl:plategaConfig.origin,mode:'live',moderationCode:null})});
  }));

  app.get('/api/platega/order/:id', accountApi(async (req,res)=>{
    if(!enforceIpRateLimit(plategaRateLimiter,req,res))return;
    const {token}=extractSessionToken(req);
    const id=req.params.id;
    if(!token||!isPaymentUuid(id)){res.status(401).json({error:'Sign in and select your order.'});return;}
    if(!durablePlatega||!plategaGateway||!await canReconcilePlatega()){res.status(503).json({error:'Payment status unavailable.'});return;}
    let order=await durablePlatega.plategaRead(tokenHash(token),id) as PaymentOrder;
    if(!order.authorized){res.status(404).json({error:'Order unavailable.'});return;}
    // The browser return URL never proves payment; reconcile through the trusted provider.
    if(isPaymentUuid(order.providerId)&&(order.state==='pending'||order.state==='disputed'||order.state==='creating')){
      try{order=await reconcilePlatega(durablePlatega,plategaGateway,order.providerId,id);}
      catch{res.status(503).json({error:'Payment status temporarily unavailable.'});return;}
    }
    res.json({orderId:id,state:order.state,granted:order.granted===true,coins:order.coins});
  }));

  app.post('/api/platega/webhook', accountApi(async (req,res)=>{
    // Merchant dashboard validates the HTTPS callback with an empty POST. It can never grant coins.
    if(req.body==null||(typeof req.body==='object'&&!Array.isArray(req.body)&&Object.keys(req.body).length===0)){
      res.status(200).json({ok:true});return;
    }
    if(!enforceIpRateLimit(plategaRateLimiter,req,res))return;
    if(!plategaConfig||!plategaGateway||!durablePlatega){res.status(503).json({error:'Gateway not activated.'});return;}
    if(!authenticCallback(req.headers,plategaConfig)){res.status(401).json({error:'Invalid webhook authentication.'});return;}
    if(!isPaymentUuid(req.body.id)||!isPaymentUuid(req.body.payload)){res.status(400).json({error:'Invalid payment callback.'});return;}
    if(!await canReconcilePlatega()){res.status(503).json({error:'Durable payment storage unavailable.'});return;}
    const refund=req.body.refundId;
    if(refund!==undefined&&!isPaymentUuid(refund)){res.status(400).json({error:'Invalid refund event.'});return;}
    try {
      await reconcilePlatega(durablePlatega,plategaGateway,req.body.id,req.body.payload,
        refund?'refund:'+refund+':'+String(req.body.refundStatus??'').slice(0,20):'notification');
      res.status(200).json({ok:true,received:true});
    }catch{
      // Retry is required if status verification or durable commit is uncertain.
      res.status(503).json({error:'Payment event not reconciled.'});
    }
  }));

  const candidateDistDirs = [
    path.resolve(__dirname, 'dist'),
    path.resolve(process.cwd(), 'dist'),
  ];
  const distDir =
    candidateDistDirs.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) ??
    candidateDistDirs[0];
  const hasDistBuild = fs.existsSync(path.join(distDir, 'index.html'));

  if (!hasDistBuild) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
        return next();
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/multiplayer',
    maxPayload: 32 * 1024,
  });

  interface SocketSessionMeta {
    ws: WebSocket;
    roomId: string | null;
    playerId: string | null;
    readonly presenceId: string;
    sessionHash: string | null;
    admin: boolean;
    accountId: string | null;
    busy: boolean;
    jailUntilMs: number;
    muteUntilMs: number;
    nextModerationAt: number;
    refreshPending: boolean;
  }

  const allSockets = new Set<SocketSessionMeta>();
  const socketsByRoom = new Map<string, Set<SocketSessionMeta>>();

  const sendToSocket = (ws: WebSocket, event: ServerToClientEvent) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  };

  const broadcastToRoom = (
    roomId: string,
    event: ServerToClientEvent,
    excludeWs?: WebSocket
  ) => {
    const peers = socketsByRoom.get(roomId);
    if (!peers) return;
    const payload = JSON.stringify(event);
    for (const peer of peers) {
      if (excludeWs && peer.ws === excludeWs) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(payload);
      }
    }
  };

  const detachFromCurrentRoom = (meta: SocketSessionMeta) => {
    if (!meta.roomId || !meta.playerId) return;
    const prevRoomId = meta.roomId;
    const prevPlayerId = meta.playerId;

    const roomSockets = socketsByRoom.get(prevRoomId);
    if (roomSockets) {
      roomSockets.delete(meta);
      if (roomSockets.size === 0) {
        socketsByRoom.delete(prevRoomId);
      }
    }

    // Only leave room in manager if no other active socket holds this playerId in the room
    const stillConnected = Array.from(socketsByRoom.get(prevRoomId) ?? []).some(
      (s) => s.playerId === prevPlayerId
    );
    if (!stillConnected) {
      const left = roomManager.leaveRoom(prevRoomId, prevPlayerId);
      if (left) {
        broadcastToRoom(prevRoomId, left.broadcastLeft);
        if (left.didEmitSystemMessage) {
          broadcastToRoom(prevRoomId, left.systemMessage);
        }
      }
    }

    meta.roomId = null;
    meta.playerId = null;
    meta.jailUntilMs = 0;
    meta.muteUntilMs = 0;
  };

  const updateAdmin = (meta: SocketSessionMeta, value: boolean) => {
    meta.admin = value;
    if (!meta.roomId || !meta.playerId) return;
    const ev = roomManager.setVerifiedAdmin(meta.roomId, meta.playerId, value);
    if (ev) broadcastToRoom(meta.roomId, ev);
  };
  const verifyAdmin = async (meta: SocketSessionMeta): Promise<boolean> => {
    const hash = meta.sessionHash;
    const verified = await verifyRoomAdmin(hash, (h) => accountAdapter.readOwnerQaCapability(h));
    return verified && hash === meta.sessionHash && meta.ws.readyState === WebSocket.OPEN;
  };

  const verifyArchitectFitting = async (meta:SocketSessionMeta):Promise<boolean> => {
    const hash=meta.sessionHash;
    if(!meta.admin||!hash)return false;
    try{
      const result=await accountAdapter.readOwnerFitting(hash) as {authorized?:unknown;descriptor?:unknown};
      const descriptor=parseQaFittingDescriptor(result?.descriptor);
      return result?.authorized===true&&descriptor?.kind==='outfit'&&descriptor.id===OWNER_ARCHITECT_ID&&hash===meta.sessionHash&&meta.admin&&meta.ws.readyState===WebSocket.OPEN;
    }catch{return false;}
  };
  invalidateMultiplayerSession = (hash) => {
    for (const meta of allSockets) {
      if (meta.sessionHash !== hash) continue;
      meta.sessionHash = null;
      meta.accountId = null;
      updateAdmin(meta, false);
      // Fresh authentication requires a fresh handshake, not a client role claim.
      meta.ws.close(4001, 'Session changed');
    }
  };
  const rejectBanned = (meta:SocketSessionMeta, ban:{reason:string;untilMs:number|null})=>{
    sendToSocket(meta.ws,{type:'ban:notice',...ban});
    detachFromCurrentRoom(meta);
    meta.ws.close(4004,'Multiplayer account restricted');
  };
  const refreshAccountStatus=async(meta:SocketSessionMeta)=>{
    const hash=meta.sessionHash;
    if(!hash) return true;
    const status=parseMultiplayerStatus(await accountAdapter.multiplayerStatus(hash));
    if(hash!==meta.sessionHash||meta.ws.readyState!==WebSocket.OPEN)return false;
    meta.accountId=status.accountId;
    if(meta.admin!==status.admin)updateAdmin(meta,status.admin);
    if(status.ban){rejectBanned(meta,status.ban);return false;}
    return true;
  };
  const roleTicker = setInterval(() => {
    for (const meta of allSockets) {
      if (!meta.sessionHash || !meta.roomId || meta.refreshPending) continue;
      meta.refreshPending = true;
      void refreshAccountStatus(meta).catch(()=>{
        // No false ban, but no continued authenticated room access when the
        // authoritative store can no longer confirm status.
        updateAdmin(meta,false);detachFromCurrentRoom(meta);
        meta.ws.close(1013,'Account status temporarily unavailable');
      }).finally(() => { meta.refreshPending = false; });
    }
  }, ADMIN_REFRESH_MS);
  roleTicker.unref();

  // Transient effects belong only to the active server-issued presence. They
  // never touch accounts, data, purchases or entitlements. A server restart or
  // reconnect ends them; account bans require separate durable design.
  const moderationAudit: Array<{ atMs: number; roomId: string; actorId: string; targetId: string; action: string; reason: string; durationSeconds?: number }> = [];
  const applyRoomModeration = async (meta: SocketSessionMeta, raw: unknown) => {
    const request = parseRoomModeration(raw);
    if (!request) { sendToSocket(meta.ws, { type: 'moderation:error', code: 'INVALID' }); return; }
    const roomId = meta.roomId;
    if (!roomId || !meta.playerId || Date.now() < meta.nextModerationAt) {
      sendToSocket(meta.ws, { type: 'moderation:error', code: 'FORBIDDEN' }); return;
    }
    meta.nextModerationAt = Date.now() + 1_000;
    // No cached authority can approve a privileged action.
    if (!(await verifyAdmin(meta))) {
      updateAdmin(meta, false);
      sendToSocket(meta.ws, { type: 'moderation:error', code: 'FORBIDDEN' }); return;
    }
    if (meta.roomId !== roomId || !meta.playerId) return;
    const target = Array.from(socketsByRoom.get(roomId) ?? []).find(p => p.playerId === request.targetPlayerId);
    if (!target || target === meta || target.admin || target.ws.readyState !== WebSocket.OPEN) {
      sendToSocket(meta.ws, { type: 'moderation:error', code: 'TARGET_UNAVAILABLE' }); return;
    }
    const now = Date.now();
    const untilMs = request.durationSeconds === undefined ? undefined : now + request.durationSeconds * 1000;
    moderationAudit.push({atMs: now, roomId, actorId: meta.playerId, targetId: request.targetPlayerId, action: request.action, reason: request.reason, durationSeconds: request.durationSeconds});
    if (moderationAudit.length > 256) moderationAudit.shift();
    if (request.action === 'jail' || request.action === 'unjail' || request.action === 'mute' || request.action === 'unmute') {
      const effect = request.action === 'jail' || request.action === 'unjail' ? 'jail' : 'mute';
      if (effect === 'jail') target.jailUntilMs = untilMs ?? 0;
      else target.muteUntilMs = untilMs ?? 0;
      const event = roomManager.setModerationEffect(roomId, request.targetPlayerId, effect, untilMs ?? null);
      if (event) broadcastToRoom(roomId, event);
      if (untilMs) {
        const expectedUntil = untilMs;
        const timer = setTimeout(() => {
          if (target.roomId !== roomId || target.playerId !== request.targetPlayerId ||
              (effect === 'jail' ? target.jailUntilMs : target.muteUntilMs) !== expectedUntil) return;
          if (effect === 'jail') target.jailUntilMs = 0; else target.muteUntilMs = 0;
          const ended = roomManager.setModerationEffect(roomId, request.targetPlayerId, effect, null);
          if (ended) broadcastToRoom(roomId, ended);
        }, Math.max(0, untilMs - Date.now()));
        timer.unref();
      }
    }
    sendToSocket(target.ws, { type: 'moderation:notice', action: request.action, reason: request.reason, untilMs });
    sendToSocket(meta.ws, { type: 'moderation:applied', action: request.action, targetPlayerId: request.targetPlayerId, reason: request.reason, atMs: now, untilMs });
    if (request.action === 'kick') {
      detachFromCurrentRoom(target);
      target.ws.close(4003, 'Removed from room');
    }
  };

  const sendBanList=async(meta:SocketSessionMeta)=>{
    const hash=meta.sessionHash;
    if(!hash)return;
    const result=await accountAdapter.multiplayerBans(hash) as {authorized?:unknown;items?:unknown};
    if(hash!==meta.sessionHash||meta.ws.readyState!==WebSocket.OPEN)return;
    if(result?.authorized!==true){updateAdmin(meta,false);sendToSocket(meta.ws,{type:'ban:error',code:'FORBIDDEN'});return;}
    if(!Array.isArray(result.items))throw new Error('Ban list unavailable');
    const items=result.items.slice(0,100).filter(x=>x&&isBanId(x.banId)&&typeof x.nickname==='string'&&typeof x.reason==='string'&&typeof x.atMs==='number'&&(x.untilMs===null||typeof x.untilMs==='number')).map(x=>({banId:x.banId,nickname:x.nickname.slice(0,48),reason:x.reason.slice(0,160),atMs:x.atMs,untilMs:x.untilMs}));
    sendToSocket(meta.ws,{type:'ban:list',items});
  };
  const applyAccountBan=async(meta:SocketSessionMeta,raw:unknown)=>{
    const request=parseAccountBan(raw),hash=meta.sessionHash,roomId=meta.roomId;
    if(!request){sendToSocket(meta.ws,{type:'ban:error',code:'INVALID'});return;}
    if(!hash||!roomId||!meta.playerId||Date.now()<meta.nextModerationAt){
      sendToSocket(meta.ws,{type:'ban:error',code:'FORBIDDEN'});return;
    }
    if(!await verifyAdmin(meta)){
      updateAdmin(meta,false);
      sendToSocket(meta.ws,{type:'ban:error',code:'FORBIDDEN'});return;
    }
    if(meta.roomId!==roomId||meta.sessionHash!==hash)return;
    meta.nextModerationAt=Date.now()+1000;
    if(request.type==='ban:list'){await sendBanList(meta);return;}
    const target=request.type==='ban:apply'?Array.from(socketsByRoom.get(roomId)??[]).find(p=>p.playerId===request.targetPlayerId):undefined;
    if(request.type==='ban:apply'&&(!target||target===meta||target.admin||!target.accountId||!target.sessionHash||target.ws.readyState!==WebSocket.OPEN)){
      sendToSocket(meta.ws,{type:'ban:error',code:'TARGET_UNAVAILABLE'});return;
    }
    const unban=request.type==='ban:revoke';
    const result=await accountAdapter.multiplayerBanWrite(hash,target?.sessionHash??null,unban?request.banId:null,request.reason,request.type==='ban:apply'?request.durationSeconds??null:null,request.type==='ban:apply'&&request.permanent,unban) as {authorized?:unknown;ok?:unknown;accountId?:unknown;banId?:unknown;untilMs?:unknown};
    if(result?.authorized!==true){updateAdmin(meta,false);sendToSocket(meta.ws,{type:'ban:error',code:'FORBIDDEN'});return;}
    if(result.ok!==true||!isBanId(result.accountId)||!isBanId(result.banId)||(result.untilMs!==null&&typeof result.untilMs!=='number')){
      sendToSocket(meta.ws,{type:'ban:error',code:'TARGET_UNAVAILABLE'});return;
    }
    if(!unban){
      // Evict every same-instance session identified by the DB transaction,
      // not just the selected socket. Other instances recheck on the ticker.
      for(const peer of allSockets)if(peer.accountId===result.accountId)rejectBanned(peer,{reason:request.reason,untilMs:result.untilMs as number|null});
    }
    if(meta.sessionHash!==hash||meta.ws.readyState!==WebSocket.OPEN)return;
    sendToSocket(meta.ws,{type:'ban:applied',action:unban?'unban':'ban',banId:result.banId,atMs:Date.now()});
    await sendBanList(meta);
  };

  wss.on('connection', (ws, req) => {
    const meta: SocketSessionMeta = {
      ws, roomId: null, playerId: null, presenceId: createSocketPlayerId(),
      sessionHash: hashSameOriginSession(req.headers, parseCookieValue,
        isProd && Boolean(process.env.K_SERVICE) || req.headers['x-forwarded-proto'] === 'https' ? 'https:' : 'http:'),
      admin: false, accountId:null, busy: false, jailUntilMs: 0, muteUntilMs: 0, nextModerationAt: 0, refreshPending: false,
    };
    allSockets.add(meta);

    ws.on('message', async (rawData) => {
      try {
      let msg: ClientToServerEvent | null = null;
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        msg = JSON.parse(text) as ClientToServerEvent;
      } catch {
        sendToSocket(ws, {
          type: 'room:error',
          code: 'INVALID_PAYLOAD',
          message: 'Malformed multiplayer message.',
        });
        return;
      }

      if (!msg || typeof msg.type !== 'string' || meta.busy) return;

      if (msg.type === 'room:join') {
        // Re-joins to the same room must not reset sanctions, roles or score.
        if (meta.roomId) return;
        meta.busy = true;
        try{
          if(!await refreshAccountStatus(meta))return;
        }catch{
          sendToSocket(ws,{type:'ban:error',code:'UNAVAILABLE'});
          ws.close(1013,'Account status temporarily unavailable');return;
        }finally{meta.busy=false;}
        if(ws.readyState!==WebSocket.OPEN)return;
        meta.busy=true;
        let architect=false;
        try{architect=Array.isArray(msg.equippedOutfits)&&msg.equippedOutfits.includes(OWNER_ARCHITECT_ID)&&await verifyArchitectFitting(meta);}finally{meta.busy=false;}
        if(ws.readyState!==WebSocket.OPEN)return;
        const joined = roomManager.joinRoom({
          ...msg, playerId: meta.presenceId, isAccountLinked: Boolean(meta.accountId),
        }, Date.now(), meta.admin, architect);
        if (!joined.ok) {
          sendToSocket(ws, joined.error);
          return;
        }

        meta.roomId = joined.roomId;
        meta.playerId = joined.welcome.selfPlayerId;
        let peers = socketsByRoom.get(joined.roomId);
        if (!peers) {
          peers = new Set();
          socketsByRoom.set(joined.roomId, peers);
        }
        peers.add(meta);

        sendToSocket(ws, joined.welcome);
        if (joined.didJoin) {
          broadcastToRoom(joined.roomId, joined.broadcastJoin, ws);
        }
        if (joined.didEmitSystemMessage) {
          broadcastToRoom(joined.roomId, joined.systemMessage, ws);
        }
        return;
      }

      if (msg.type === 'room:leave') {
        detachFromCurrentRoom(meta);
        return;
      }

      if (!meta.roomId || !meta.playerId) return;

      if (msg.type === 'ban:list'||msg.type==='ban:apply'||msg.type==='ban:revoke'){
        meta.busy=true;
        try{await applyAccountBan(meta,msg);}
        catch{sendToSocket(ws,{type:'ban:error',code:'UNAVAILABLE'});}
        finally{meta.busy=false;}
        return;
      }
      if (msg.type === 'moderation:apply') {
        meta.busy = true;
        try { await applyRoomModeration(meta, msg); }
        catch { sendToSocket(ws, { type: 'moderation:error', code: 'INVALID' }); }
        finally { meta.busy = false; }
        return;
      }
      if (meta.muteUntilMs > Date.now() && ['chat:send', 'player:emote', 'social:interact', 'topic:nudge_ai'].includes(msg.type)) return;
      if (meta.jailUntilMs > Date.now() && !['player:move', 'chat:send', 'chat:report', 'player:appearance'].includes(msg.type)) return;

      switch (msg.type) {
        case 'player:move': {
          const moved = roomManager.handleMove(meta.roomId, meta.playerId, msg);
          if (moved) {
            broadcastToRoom(meta.roomId, moved, ws);
            for (const coopEv of roomManager.consumeCoopQuestBroadcasts(meta.roomId)) {
              broadcastToRoom(meta.roomId, coopEv);
            }
          }
          break;
        }
        case 'player:appearance': {
          const roomId=meta.roomId,playerId=meta.playerId;
          let architect=false;
          if(Array.isArray(msg.equippedOutfits)&&msg.equippedOutfits.includes(OWNER_ARCHITECT_ID)&&meta.admin){
            meta.busy=true;
            try{architect=await verifyArchitectFitting(meta);}finally{meta.busy=false;}
          }
          if(meta.roomId!==roomId||meta.playerId!==playerId||ws.readyState!==WebSocket.OPEN)break;
          const updated = roomManager.handleUpdateAppearance(roomId, playerId, { ...msg, isAccountLinked: Boolean(meta.accountId) },architect);
          if (updated) {
            broadcastToRoom(meta.roomId, updated);
          }
          break;
        }
        case 'prop:place': {
          const placed = roomManager.handlePlaceProp(meta.roomId, meta.playerId, msg);
          if (placed) {
            broadcastToRoom(meta.roomId, placed);
            for (const coopEv of roomManager.consumeCoopQuestBroadcasts(meta.roomId)) {
              broadcastToRoom(meta.roomId, coopEv);
            }
          }
          break;
        }
        case 'prop:remove': {
          const removed = roomManager.handleRemoveProp(meta.roomId, meta.playerId, msg.propId);
          if (removed) {
            broadcastToRoom(meta.roomId, removed);
          }
          break;
        }
        case 'social:interact': {
          const socialRes = roomManager.handleSocialInteract(meta.roomId, meta.playerId, msg);
          if (socialRes) {
            broadcastToRoom(meta.roomId, socialRes.interactionEvent);
            broadcastToRoom(meta.roomId, socialRes.chatEvent);
            for (const coopEv of roomManager.consumeCoopQuestBroadcasts(meta.roomId)) {
              broadcastToRoom(meta.roomId, coopEv);
            }
          }
          break;
        }
        case 'quest:coop_action': {
          const coopEvents = roomManager.handleCoopQuestAction(
            meta.roomId,
            meta.playerId,
            msg.action
          );
          for (const coopEv of coopEvents) {
            broadcastToRoom(meta.roomId, coopEv);
          }
          break;
        }
        case 'player:emote': {
          const emoted = roomManager.handleEmote(meta.roomId, meta.playerId, msg);
          if (emoted) {
            broadcastToRoom(meta.roomId, emoted.emoteEvent);
            if (emoted.chatEvent) {
              broadcastToRoom(meta.roomId, emoted.chatEvent);
            }
          }
          break;
        }
        case 'chat:send': {
          const cleanInput = typeof msg.text === 'string' ? msg.text : '';
          const chatRes = roomManager.handleChat(meta.roomId, meta.playerId, cleanInput);
          if (!chatRes) break;
          if (!chatRes.ok) {
            sendToSocket(ws, chatRes.error);
          } else {
            broadcastToRoom(meta.roomId, chatRes.broadcast);
            if (chatRes.shouldTriggerAi) {
              const targetRoomId = meta.roomId;
              const aiCtx = roomManager.getRoomAiContext(targetRoomId);
              if (aiCtx) {
                void generateMeowhubCoHostReply({
                  themeId: aiCtx.themeId,
                  questionPrompt: aiCtx.question.prompt,
                  questionIndex: aiCtx.questionIndex,
                  turnCount: aiCtx.turnCount,
                  mode: 'reply',
                  userText: chatRes.broadcast.message.text,
                  speakerName: chatRes.speakerNickname,
                  recentChat: aiCtx.recentChat,
                  quietParticipants: aiCtx.quietParticipants,
                }).then((aiTurn) => {
                  const emitted = roomManager.recordAiCoHostMessage(
                    targetRoomId,
                    aiTurn.host,
                    aiTurn.reply,
                    aiTurn.coachHint
                  );
                  if (emitted) {
                    broadcastToRoom(targetRoomId, emitted.chatEvent);
                    broadcastToRoom(targetRoomId, emitted.topicEvent);
                  }
                });
              }
            }
          }
          break;
        }
        case 'chat:report': {
          const reportRes = roomManager.handleReport(meta.roomId, meta.playerId, msg);
          if (reportRes) {
            sendToSocket(ws, reportRes);
          }
          break;
        }
        case 'mode:start': {
          const actRes = roomManager.startMode(meta.roomId, msg.mode);
          if (actRes) {
            broadcastToRoom(meta.roomId, actRes);
          }
          break;
        }
        case 'mode:answer': {
          const ansRes = roomManager.submitQuizAnswer(
            meta.roomId,
            meta.playerId,
            msg.roundId,
            msg.option
          );
          if (ansRes) {
            broadcastToRoom(meta.roomId, ansRes.event);
          }
          break;
        }
        case 'mode:reach_target': {
          const gatherRes = roomManager.checkGatherTarget(
            meta.roomId,
            meta.playerId,
            msg.roundId
          );
          if (gatherRes) {
            broadcastToRoom(meta.roomId, gatherRes.event);
          }
          break;
        }
        case 'mode:collect_trinket': {
          const scavRes = roomManager.collectScavengerTarget(
            meta.roomId,
            meta.playerId,
            msg.roundId,
            msg.trinketId
          );
          if (scavRes) {
            broadcastToRoom(meta.roomId, scavRes.event);
          }
          break;
        }
        case 'topic:next': {
          const nextRes = roomManager.advanceTopic(meta.roomId);
          if (nextRes) {
            broadcastToRoom(meta.roomId, nextRes.topicEvent);
            if (nextRes.systemEvent) {
              broadcastToRoom(meta.roomId, nextRes.systemEvent);
            }
          }
          break;
        }
        case 'topic:shuffle': {
          const shufRes = roomManager.shuffleTopic(meta.roomId);
          if (shufRes) {
            broadcastToRoom(meta.roomId, shufRes);
          }
          break;
        }
        case 'topic:timer_toggle': {
          const timerRes = roomManager.toggleTopicTimer(meta.roomId, msg.action);
          if (timerRes) {
            broadcastToRoom(meta.roomId, timerRes);
          }
          break;
        }
        case 'topic:nudge_ai': {
          const targetRoomId = meta.roomId;
          const aiCtx = roomManager.getRoomAiContext(targetRoomId);
          if (aiCtx) {
            void generateMeowhubCoHostReply({
              themeId: aiCtx.themeId,
              questionPrompt: aiCtx.question.prompt,
              questionIndex: aiCtx.questionIndex,
              turnCount: aiCtx.turnCount,
              mode: 'nudge',
              recentChat: aiCtx.recentChat,
              quietParticipants: aiCtx.quietParticipants,
            }).then((aiTurn) => {
              const emitted = roomManager.recordAiCoHostMessage(
                targetRoomId,
                aiTurn.host,
                aiTurn.reply,
                aiTurn.coachHint
              );
              if (emitted) {
                broadcastToRoom(targetRoomId, emitted.chatEvent);
                broadcastToRoom(targetRoomId, emitted.topicEvent);
              }
            });
          }
          break;
        }
      }
      } catch {
        sendToSocket(ws, { type: 'room:error', code: 'INVALID_PAYLOAD', message: 'Invalid multiplayer message.' });
      }
    });

    ws.on('error', () => { /* connection errors are not process-fatal */ });
    ws.on('close', () => {
      meta.sessionHash = null;
      allSockets.delete(meta);
      detachFromCurrentRoom(meta);
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Catenglish server running at http://localhost:${PORT}`);
  });
}

startServer();
