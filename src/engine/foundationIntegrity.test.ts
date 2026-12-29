import assert from 'node:assert/strict';
import test from 'node:test';
import { MemoryAccountPersistenceAdapter } from './accountPersistenceTestFixtures.ts';
import { ServerAccountStore } from './serverAccountStore.ts';
import { createInitialProgress } from './progressEngine.ts';
import { QUICK_SESSION_DAILY_COINS } from './economySecurity.ts';

async function newAccount(store: ServerAccountStore, name: string) {
  const result = await store.registerAccount({ email: `${name}@example.invalid`, password: 'local-fixture-only-123', playerId: name, nickname: `Cat ${name}`, progress: createInitialProgress('teens') });
  assert.ok(result.ok);
  return result;
}

test('server daily reward uses one UTC day; timezone alias cannot mint a second reward and far future dates fail', async () => {
  const store = new ServerAccountStore(new MemoryAccountPersistenceAdapter());
  const account = await newAccount(store, 'date-fixture');
  const nowMs = Date.now();
  const day = new Date(nowMs).toISOString().slice(0, 10);
  const tomorrow = new Date(nowMs + 86400000).toISOString().slice(0, 10);
  const future = await store.claimEconomyReward({ token: account.token, kind: 'quick-session-daily', claimId: 'quick-session:2099-01-01', todayIso: '2099-01-01', nowMs });
  assert.equal(future.ok, false);
  const claim = await store.claimEconomyReward({ token: account.token, kind: 'quick-session-daily', claimId: `quick-session:${day}`, todayIso: day, nowMs });
  assert.ok(claim.ok); if (!claim.ok) return;
  assert.equal(claim.coinsAwarded, QUICK_SESSION_DAILY_COINS);
  const alias = await store.claimEconomyReward({ token: account.token, kind: 'quick-session-daily', claimId: `quick-session:${tomorrow}`, todayIso: tomorrow, nowMs });
  assert.ok(alias.ok); if (!alias.ok) return;
  assert.equal(alias.claimId, `quick-session:${day}`);
  assert.equal(alias.coinsAwarded, 0);
  assert.equal(alias.alreadyClaimed, true);
});

test('verified crypto redemption is idempotent across restart; same TXID cannot unlock another account or item', async () => {
  const adapter = new MemoryAccountPersistenceAdapter();
  const store = new ServerAccountStore(adapter);
  const a = await newAccount(store, 'first-fixture');
  const b = await newAccount(store, 'second-fixture');
  const txid = 'b'.repeat(64);
  const noSession = await store.recordVerifiedCryptoUnlock({ token: '', itemId: 'aurora-halo-ring', txid });
  assert.equal(noSession.ok, false);
  const grant = await store.recordVerifiedCryptoUnlock({ token: a.token, itemId: 'aurora-halo-ring', txid });
  assert.deepEqual(grant, { ok: true, alreadyRedeemed: false });
  const restored = new ServerAccountStore(adapter);
  assert.deepEqual(await restored.recordVerifiedCryptoUnlock({ token: a.token, itemId: 'aurora-halo-ring', txid: txid.toUpperCase() }), { ok: true, alreadyRedeemed: true });
  const otherAccount = await restored.recordVerifiedCryptoUnlock({ token: b.token, itemId: 'aurora-halo-ring', txid });
  const otherItem = await restored.recordVerifiedCryptoUnlock({ token: a.token, itemId: 'neon-rooftop-night', txid });
  assert.equal(otherAccount.ok, false);
  assert.equal(otherItem.ok, false);
  const bSession = await restored.getSessionAccount(b.token);
  assert.ok(bSession.ok);
  if (bSession.ok) assert.deepEqual(bSession.progress.ownedCryptoItemIds, []);
});
