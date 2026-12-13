import test from 'node:test';
import assert from 'node:assert/strict';
import { CRYPTO_WALLET_CONFIG } from '../config/cryptoWalletConfig.ts';
import {
  CRYPTO_DROP_CATALOG,
  filterCryptoCatalog,
  isValidTronTxid,
  resolveEffectiveCryptoLoadout,
  toggleEquipCryptoItemInProgress,
  TRON_USDT_TRC20_CONTRACT_BASE58,
  TRON_USDT_TRC20_CONTRACT_HEX,
  tronBase58ToHex,
  unlockCryptoItemInProgress,
  verifyTronTransactionPayloads,
} from './cryptoStoreEngine.ts';
import { createInitialProgress } from './progressEngine.ts';
import { generateQrCodeMatrix } from '../utils/qrCodeMatrix.ts';

test('CRYPTO_WALLET_CONFIG defines exact TRON TRC-20 recipient address and warning', () => {
  assert.equal(CRYPTO_WALLET_CONFIG.network, 'TRON (TRC-20)');
  assert.equal(
    CRYPTO_WALLET_CONFIG.recipientAddress,
    'TKqRRVz7WGqX7yjckzj6kbjGC1Yuj5PWzV'
  );
  assert.deepEqual(CRYPTO_WALLET_CONFIG.acceptedAssets, ['USDT (TRC-20)', 'TRX']);
  assert.match(CRYPTO_WALLET_CONFIG.warningBanner, /TRON \(TRC-20\)/);
  assert.match(CRYPTO_WALLET_CONFIG.warningBanner, /permanent loss/i);
});

test('generateQrCodeMatrix generates deterministic 29x29 Version 3-M matrix for TRON address', () => {
  const qr = generateQrCodeMatrix(CRYPTO_WALLET_CONFIG.recipientAddress);
  assert.equal(qr.version, 3);
  assert.equal(qr.size, 29);
  assert.equal(qr.eccLevel, 'M');
  assert.equal(qr.modules.length, 29);
  assert.ok(qr.modules.every((row) => row.length === 29));

  // Verify top-left 7x7 finder pattern outer ring & 3x3 center core
  for (let i = 0; i < 7; i++) {
    assert.equal(qr.modules[0][i], true);
    assert.equal(qr.modules[6][i], true);
    assert.equal(qr.modules[i][0], true);
    assert.equal(qr.modules[i][6], true);
  }
  assert.equal(qr.modules[3][3], true);
  assert.equal(qr.modules[1][3], false);

  // Verify top-right & bottom-left finder centers
  assert.equal(qr.modules[3][29 - 4], true);
  assert.equal(qr.modules[29 - 4][3], true);

  // Deterministic across repeated invocations
  const qrRepeat = generateQrCodeMatrix(CRYPTO_WALLET_CONFIG.recipientAddress);
  assert.deepEqual(qrRepeat.modules, qr.modules);
});

test('cryptoStoreEngine filters drops and manages unlock/equip state without pay-to-win bonuses', () => {
  assert.equal(CRYPTO_DROP_CATALOG.length, 10);
  assert.equal(filterCryptoCatalog('all').length, 10);
  assert.equal(filterCryptoCatalog('location-bundles').length, 3);
  assert.equal(filterCryptoCatalog('trails-fx').length, 4);
  assert.equal(filterCryptoCatalog('cats-props').length, 3);

  const initial = createInitialProgress('teens', '2026-12-04');
  const unlockLoc = unlockCryptoItemInProgress(initial, 'neon-rooftop-night', true);
  assert.equal(unlockLoc.newlyUnlocked, true);
  assert.equal(unlockLoc.nextProgress.xp, initial.xp);
  assert.equal(unlockLoc.nextProgress.coins, initial.coins);
  assert.deepEqual(unlockLoc.nextProgress.ownedCryptoItemIds, ['neon-rooftop-night']);

  const loadoutAfterLoc = resolveEffectiveCryptoLoadout(unlockLoc.nextProgress);
  assert.equal(loadoutAfterLoc.locationId, 'neon-rooftop-night');

  // Unlocking a second Location Bundle replaces active location slot cleanly while keeping ownership
  const unlockLoc2 = unlockCryptoItemInProgress(
    unlockLoc.nextProgress,
    'astral-cat-lounge',
    true
  );
  assert.deepEqual(unlockLoc2.nextProgress.ownedCryptoItemIds, [
    'neon-rooftop-night',
    'astral-cat-lounge',
  ]);
  assert.equal(
    resolveEffectiveCryptoLoadout(unlockLoc2.nextProgress).locationId,
    'astral-cat-lounge'
  );

  // Unlocking a Trail FX populates trail slot independently from location slot
  const unlockTrail = unlockCryptoItemInProgress(
    unlockLoc2.nextProgress,
    'starlight-pawprints',
    true
  );
  const combinedLoadout = resolveEffectiveCryptoLoadout(unlockTrail.nextProgress);
  assert.equal(combinedLoadout.locationId, 'astral-cat-lounge');
  assert.equal(combinedLoadout.trailId, 'starlight-pawprints');

  // Toggling equipped trail turns it off cleanly
  const toggledOff = toggleEquipCryptoItemInProgress(
    unlockTrail.nextProgress,
    'starlight-pawprints'
  );
  assert.equal(resolveEffectiveCryptoLoadout(toggledOff).trailId, null);
  assert.equal(resolveEffectiveCryptoLoadout(toggledOff).locationId, 'astral-cat-lounge');
});

test('isValidTronTxid enforces strict 64-character hexadecimal TRON TXIDs', () => {
  assert.equal(isValidTronTxid(''), false);
  assert.equal(isValidTronTxid('9a4f8b21c6e0d123'), false);
  assert.equal(
    isValidTronTxid('9a4f8b21c6e0d123456789abcdef0123456789abcdef0123456789abcdef0123'),
    true
  );
  assert.equal(isValidTronTxid('not-a-hex-hash!'), false);
});

test('verifyTronTransactionPayloads verifies USDT TRC-20 and native TRX payments and rejects mismatches', () => {
  assert.equal(tronBase58ToHex(TRON_USDT_TRC20_CONTRACT_BASE58), TRON_USDT_TRC20_CONTRACT_HEX);
  const recipientHex = tronBase58ToHex(CRYPTO_WALLET_CONFIG.recipientAddress);
  assert.ok(recipientHex && recipientHex.startsWith('41') && recipientHex.length === 42);

  const item = CRYPTO_DROP_CATALOG.find((d) => d.id === 'neon-rooftop-night')!;

  const validUsdt = verifyTronTransactionPayloads(
    { data: [{ ret: [{ contractRet: 'SUCCESS' }] }] },
    {
      data: [
        {
          event_name: 'Transfer',
          contract_address: TRON_USDT_TRC20_CONTRACT_BASE58,
          result: {
            to: `0x${recipientHex!.slice(2)}`,
            value: String(item.priceUsdt * 1_000_000),
          },
        },
      ],
    },
    item
  );
  assert.equal(validUsdt.verified, true);
  assert.equal(validUsdt.asset, 'USDT-TRC20');

  const wrongAmount = verifyTronTransactionPayloads(
    { data: [{ ret: [{ contractRet: 'SUCCESS' }] }] },
    {
      data: [
        {
          event_name: 'Transfer',
          contract_address: TRON_USDT_TRC20_CONTRACT_BASE58,
          result: {
            to: CRYPTO_WALLET_CONFIG.recipientAddress,
            value: '1000000',
          },
        },
      ],
    },
    item
  );
  assert.equal(wrongAmount.verified, false);

  const failedContract = verifyTronTransactionPayloads(
    { data: [{ ret: [{ contractRet: 'REVERT' }] }] },
    { data: [] },
    item
  );
  assert.equal(failedContract.verified, false);

  const validTrx = verifyTronTransactionPayloads(
    {
      data: [
        {
          ret: [{ contractRet: 'SUCCESS' }],
          raw_data: {
            contract: [
              {
                type: 'TransferContract',
                parameter: {
                  value: {
                    to_address: recipientHex,
                    amount: 55_000_000,
                  },
                },
              },
            ],
          },
        },
      ],
    },
    { data: [] },
    item
  );
  assert.equal(validTrx.verified, true);
  assert.equal(validTrx.asset, 'TRX');
});
