import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { FileAccountPersistenceAdapter } from './accountPersistenceTestFixtures.ts';
import { createInitialProgress } from './progressEngine.ts';
import { mergeUserProgress } from './progressMergeEngine.ts';
import { createIpRateLimiter } from './rateLimiter.ts';
import {
  SESSION_TTL_MS,
  ServerAccountStore,
  normalizeEmailAddress,
  sanitizeAuthNickname,
} from './serverAccountStore.ts';

test('mergeUserProgress performs non-destructive union-merge across guest and cloud saves', () => {
  const local = createInitialProgress('teens');
  local.xp = 320;
  local.todayXp = 45;
  local.coins = 140;
  local.streakDays = 3;
  local.ownedOutfitIds = ['wizard-hat', 'mint-scarf'];
  local.equippedOutfitIds = ['mint-scarf'];
  local.ownedCryptoItemIds = ['neon-rooftop-night'];
  local.solvedDetectiveIds = ['case-prefix-un', 'case-root-port'];
  local.townCompletedChallengeIds = ['park-bench'];
  local.lessonRecords = {
    'lesson-1': {
      lessonId: 'lesson-1',
      completedCount: 1,
      bestAccuracy: 80,
      firstAttemptAccuracy: 75,
      xpAwarded: true,
      lastCompletedAt: '2026-06-01T10:00:00.000Z',
      tracksCompleted: ['teens'],
      needsReview: true,
    },
    'lesson-local-only': {
      lessonId: 'lesson-local-only',
      completedCount: 2,
      bestAccuracy: 95,
      firstAttemptAccuracy: 90,
      xpAwarded: true,
      lastCompletedAt: '2026-06-02T11:00:00.000Z',
      tracksCompleted: ['teens'],
      needsReview: false,
    },
  };
  local.vocabSrs = {
    'card-1': {
      cardId: 'card-1',
      dueDateIso: '2026-06-10',
      intervalDays: 4,
      easeFactor: 2.5,
      repetitions: 2,
      lapses: 0,
      lastReviewedAt: '2026-06-06T12:00:00.000Z',
      savedManually: true,
    },
  };

  const cloud = createInitialProgress('adults');
  cloud.xp = 210;
  cloud.todayXp = 60;
  cloud.coins = 290;
  cloud.streakDays = 7;
  cloud.ownedOutfitIds = ['star-crown', 'wizard-hat'];
  cloud.equippedOutfitIds = ['star-crown'];
  cloud.ownedCryptoItemIds = ['aurora-halo-ring'];
  cloud.solvedDetectiveIds = ['case-root-port', 'case-suffix-ful'];
  cloud.townCompletedChallengeIds = ['cafe-order', 'park-bench'];
  cloud.lessonRecords = {
    'lesson-1': {
      lessonId: 'lesson-1',
      completedCount: 3,
      bestAccuracy: 100,
      firstAttemptAccuracy: 100,
      xpAwarded: true,
      lastCompletedAt: '2026-06-03T14:00:00.000Z',
      tracksCompleted: ['adults'],
      needsReview: false,
    },
    'lesson-cloud-only': {
      lessonId: 'lesson-cloud-only',
      completedCount: 1,
      bestAccuracy: 70,
      firstAttemptAccuracy: 70,
      xpAwarded: true,
      lastCompletedAt: '2026-06-01T09:00:00.000Z',
      tracksCompleted: ['adults'],
      needsReview: true,
    },
  };
  cloud.vocabSrs = {
    'card-1': {
      cardId: 'card-1',
      dueDateIso: '2026-06-07',
      intervalDays: 1,
      easeFactor: 2.3,
      repetitions: 1,
      lapses: 1,
      lastReviewedAt: '2026-06-05T10:00:00.000Z',
      savedManually: false,
    },
    'card-2': {
      cardId: 'card-2',
      dueDateIso: '2026-06-08',
      intervalDays: 2,
      easeFactor: 2.5,
      repetitions: 1,
      lapses: 0,
      lastReviewedAt: '2026-06-06T09:00:00.000Z',
      savedManually: true,
    },
  };

  const merged = mergeUserProgress(local, cloud);

  assert.equal(merged.xp, 320);
  assert.equal(merged.todayXp, 60);
  assert.equal(merged.coins, 290);
  assert.equal(merged.streakDays, 7);

  // Union of outfits & crypto items
  assert.ok(merged.ownedOutfitIds?.includes('wizard-hat'));
  assert.ok(merged.ownedOutfitIds?.includes('mint-scarf'));
  assert.ok(merged.ownedOutfitIds?.includes('star-crown'));
  assert.deepEqual(
    new Set(merged.ownedCryptoItemIds),
    new Set(['neon-rooftop-night', 'aurora-halo-ring'])
  );

  // Union of detective & town completions
  assert.deepEqual(
    new Set(merged.solvedDetectiveIds),
    new Set(['case-prefix-un', 'case-root-port', 'case-suffix-ful'])
  );
  assert.deepEqual(
    new Set(merged.townCompletedChallengeIds),
    new Set(['park-bench', 'cafe-order'])
  );

  // Lesson records merged keeping highest accuracy/count and preserving unique lessons
  assert.equal(Object.keys(merged.lessonRecords).length, 3);
  assert.equal(merged.lessonRecords['lesson-1']?.bestAccuracy, 100);
  assert.equal(merged.lessonRecords['lesson-1']?.completedCount, 3);
  assert.equal(merged.lessonRecords['lesson-1']?.needsReview, false);
  assert.ok(merged.lessonRecords['lesson-local-only']);
  assert.ok(merged.lessonRecords['lesson-cloud-only']);

  // Vocab SRS keeps stronger repetitions/interval & union of saved cards
  assert.equal(merged.vocabSrs['card-1']?.repetitions, 2);
  assert.equal(merged.vocabSrs['card-1']?.intervalDays, 4);
  assert.equal(merged.vocabSrs['card-1']?.savedManually, true);
  assert.ok(merged.vocabSrs['card-2']);
});

test('ServerAccountStore persists hashed sessions across server restarts and enforces TTL expiration', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catenglish-auth-restart-'));
  try {
    const t0 = Date.now();
    const storeBeforeRestart = new ServerAccountStore(
      new FileAccountPersistenceAdapter(tmpDir)
    );

    const guestProg = createInitialProgress('adults');
    guestProg.xp = 450;
    guestProg.coins = 180;
    guestProg.ownedOutfitIds = ['wizard-hat'];

    const reg = await storeBeforeRestart.registerAccount({
      email: 'PersistCat@Example.com',
      password: 'strong-password-123',
      playerId: 'plyr_persist_1',
      nickname: '  Whiskers   Pro  ',
      progress: guestProg,
      nowMs: t0,
    });
    assert.equal(reg.ok, true);
    if (!reg.ok) return;
    assert.equal(reg.account.nickname, 'Whiskers Pro');

    // Simulate full Node.js / Cloud Run restart with a brand-new ServerAccountStore instance
    const storeAfterRestart = new ServerAccountStore(
      new FileAccountPersistenceAdapter(tmpDir)
    );
    const hydrated = await storeAfterRestart.getSessionAccount(reg.token, t0 + 60_000);
    assert.equal(hydrated.ok, true);
    if (!hydrated.ok) return;
    assert.equal(hydrated.account.email, 'PersistCat@Example.com');
    assert.equal(hydrated.progress.xp, 450);
    assert.equal(hydrated.progress.coins, 180);

    // Ensure session expires cleanly after SESSION_TTL_MS
    const expired = await storeAfterRestart.getSessionAccount(
      reg.token,
      t0 + SESSION_TTL_MS + 1_000
    );
    assert.equal(expired.ok, false);
    if (!expired.ok) {
      assert.equal(expired.status, 401);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ServerAccountStore login merges local guest progress into existing cloud save and validates inputs', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catenglish-auth-merge-'));
  try {
    const store = new ServerAccountStore(new FileAccountPersistenceAdapter(tmpDir));

    // Reject weak passwords & invalid emails
    const badEmail = await store.registerAccount({
      email: 'not-an-email',
      password: 'validpassword',
      playerId: 'p1',
      nickname: 'Cat',
      progress: createInitialProgress(),
    });
    assert.equal(badEmail.ok, false);
    if (!badEmail.ok) assert.equal(badEmail.status, 400);

    const shortPw = await store.registerAccount({
      email: 'cat@example.com',
      password: '123',
      playerId: 'p1',
      nickname: 'Cat',
      progress: createInitialProgress(),
    });
    assert.equal(shortPw.ok, false);
    if (!shortPw.ok) assert.equal(shortPw.status, 400);

    // Register cloud save with 200 XP & star-crown
    const cloudInitial = createInitialProgress();
    cloudInitial.xp = 200;
    cloudInitial.coins = 300;
    cloudInitial.ownedOutfitIds = ['star-crown'];

    const reg = await store.registerAccount({
      email: 'merge@example.com',
      password: 'password99',
      playerId: 'p-cloud',
      nickname: 'CloudCat',
      progress: cloudInitial,
    });
    assert.equal(reg.ok, true);

    // Sign in from a new device carrying guest XP=550 & mint-scarf
    const newDeviceGuest = createInitialProgress();
    newDeviceGuest.xp = 550;
    newDeviceGuest.coins = 110;
    newDeviceGuest.ownedOutfitIds = ['mint-scarf'];

    const loginRes = await store.loginAccount({
      email: 'MERGE@example.com',
      passcode: 'password99',
      guestProgress: newDeviceGuest,
    });
    assert.equal(loginRes.ok, true);
    if (!loginRes.ok) return;

    assert.equal(loginRes.mergedGuestProgress, true);
    assert.equal(loginRes.progress.xp, 550);
    assert.equal(loginRes.progress.coins, 300);
    assert.ok(loginRes.progress.ownedOutfitIds?.includes('star-crown'));
    assert.ok(loginRes.progress.ownedOutfitIds?.includes('mint-scarf'));

    assert.equal(normalizeEmailAddress('  Test@Cat.IO '), 'test@cat.io');
    assert.equal(sanitizeAuthNickname('a'), 'CatLearner');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Auth IP rate limiter and client/server security contracts hold', () => {
  const limiter = createIpRateLimiter({ windowMs: 60_000, maxRequests: 3 });
  assert.equal(limiter.consume('127.0.0.1', 1000).allowed, true);
  assert.equal(limiter.consume('127.0.0.1', 1100).allowed, true);
  assert.equal(limiter.consume('127.0.0.1', 1200).allowed, true);
  const blocked = limiter.consume('127.0.0.1', 1300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);

  const root = process.cwd();
  const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  const appSource = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const modalSource = fs.readFileSync(
    path.join(root, 'src/components/AccountSyncModal.tsx'),
    'utf8'
  );
  const topNavSource = fs.readFileSync(
    path.join(root, 'src/components/TopNav.tsx'),
    'utf8'
  );
  const profileSource = fs.readFileSync(
    path.join(root, 'src/components/ProfileView.tsx'),
    'utf8'
  );
  const dashboardSource = fs.readFileSync(
    path.join(root, 'src/components/DashboardView.tsx'),
    'utf8'
  );

  // Server auth routes & HttpOnly cookie + CSRF + rate limits
  assert.match(serverSource, /app\.get\('\/api\/auth\/me'/);
  assert.match(serverSource, /app\.post\('\/api\/auth\/register'/);
  assert.match(serverSource, /app\.post\('\/api\/auth\/login'/);
  assert.match(serverSource, /app\.post\('\/api\/auth\/sync'/);
  assert.match(serverSource, /app\.post\('\/api\/auth\/logout'/);
  assert.match(serverSource, /catenglish_session/);
  assert.match(serverSource, /HttpOnly/);
  assert.match(serverSource, /verifyCookieCsrf/);
  assert.match(serverSource, /authRegisterRateLimiter/);
  assert.match(serverSource, /authLoginRateLimiter/);

  // Client never stores auth tokens in localStorage or sessionStorage
  assert.doesNotMatch(appSource, /localStorage\.setItem\([^)]*token/i);
  assert.doesNotMatch(appSource, /sessionStorage\.setItem\([^)]*token/i);
  assert.doesNotMatch(modalSource, /localStorage\.setItem|sessionStorage\.setItem/);

  // Client hydrates /api/auth/me on startup and wires guest-first UX triggers
  assert.match(appSource, /\/api\/auth\/me/);
  assert.match(appSource, /mergeUserProgress/);
  assert.match(modalSource, /account-password-toggle/);
  assert.match(modalSource, /guest-migration-preview/);
  assert.match(modalSource, /account-nickname-input/);
  assert.match(topNavSource, /topnav-auth-btn/);
  assert.match(profileSource, /profile-account-card/);
  assert.match(dashboardSource, /dashboard-auth-prompt/);
});

test('server.ts transitive modules load under native Node.js TypeScript ESM execution', () => {
  const script = `
    for (const mod of [
      './src/config/cryptoWalletConfig.ts',
      './src/config/legalAndModerationConfig.ts',
      './src/engine/cryptoStoreEngine.ts',
      './src/engine/plategaEngine.ts',
      './src/engine/multiplayerRoomManager.ts',
      './src/engine/catOutfitShopEngine.ts',
      './src/engine/rateLimiter.ts',
      './src/engine/accountPersistenceAdapter.ts',
      './src/engine/progressMergeEngine.ts',
      './src/engine/serverAccountStore.ts',
      './src/engine/speakingClubCatalog.ts',
    ]) {
      await import(mod);
    }
  `;
  execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: process.cwd(),
    stdio: 'pipe',
  });
});

