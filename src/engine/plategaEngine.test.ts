import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_PLATEGA_MODERATION_CODE,
  LEGAL_SUPPORT_CONFIG,
  PRIVACY_POLICY_SECTIONS,
  TERMS_OF_USE_SECTIONS,
  resolvePlategaModerationCode,
} from '../config/legalAndModerationConfig.ts';
import {
  PLATEGA_MAX_TRANSACTION_RUB,
  PLATEGA_TARIFFS,
  buildPlategaTransactionPayload,
  buildPreModerationStubResponse,
  formatRubAmount,
  getPlategaTariffById,
  getPublicPlategaTariffs,
  isValidPayerEmail,
  isValidPlategaAmountRub,
  normalizePayerEmail,
  resolveLocalizedPlategaStatusMessage,
  resolvePlategaGatewayStatus,
  validatePlategaPurchaseRequest,
} from './plategaEngine.ts';
import type { PlategaTariff } from '../types/platega.ts';

test('all Platega catalog tariffs are valid RUB packs strictly <= 10,000 RUB', () => {
  assert.equal(PLATEGA_MAX_TRANSACTION_RUB, 10_000);
  assert.ok(PLATEGA_TARIFFS.length >= 3);

  const seenIds = new Set<string>();
  for (const tariff of PLATEGA_TARIFFS) {
    assert.ok(!seenIds.has(tariff.id), `duplicate tariff id: ${tariff.id}`);
    seenIds.add(tariff.id);
    assert.equal(tariff.currency, 'RUB');
    assert.ok(tariff.priceRub > 0, `${tariff.id} must have positive price`);
    assert.ok(
      tariff.priceRub <= PLATEGA_MAX_TRANSACTION_RUB,
      `${tariff.id} exceeds 10,000 RUB cap (${tariff.priceRub})`
    );
    assert.ok(Number.isInteger(tariff.priceRub), `${tariff.id} price must be integer RUB`);
    assert.ok(tariff.coinsGranted > 0, `${tariff.id} must specify coinsGranted`);
    assert.ok(tariff.deliverables.length > 0);
  }

  assert.equal(getPublicPlategaTariffs().length, PLATEGA_TARIFFS.length);
  assert.equal(formatRubAmount(1990).includes('₽'), true);
});

test('enforces <= 10,000 RUB transaction cap and rejects out-of-bounds amounts', () => {
  assert.equal(isValidPlategaAmountRub(1), true);
  assert.equal(isValidPlategaAmountRub(4990), true);
  assert.equal(isValidPlategaAmountRub(10_000), true);

  assert.equal(isValidPlategaAmountRub(10_001), false);
  assert.equal(isValidPlategaAmountRub(50_000), false);
  assert.equal(isValidPlategaAmountRub(0), false);
  assert.equal(isValidPlategaAmountRub(-290), false);
  assert.equal(isValidPlategaAmountRub(290.5), false);
  assert.equal(isValidPlategaAmountRub(Number.NaN), false);

  const overLimitTariff: PlategaTariff = {
    ...PLATEGA_TARIFFS[0],
    priceRub: 10_001,
  };
  const rejectedCustom = validatePlategaPurchaseRequest({
    tariffId: PLATEGA_TARIFFS[0].id,
    email: 'learner@example.com',
    customAmountRub: 10_001,
  });
  assert.equal(rejectedCustom.ok, false);
  assert.match(rejectedCustom.error ?? '', /10,000 RUB/);

  const rejectedTariff = validatePlategaPurchaseRequest({
    overrideTariff: overLimitTariff,
    email: 'learner@example.com',
  });
  assert.equal(rejectedTariff.ok, false);
  assert.throws(() =>
    buildPlategaTransactionPayload({
      tariff: overLimitTariff,
      email: 'learner@example.com',
    })
  );
});

test('validates and normalizes customer email strictly before payload creation', () => {
  assert.equal(isValidPayerEmail('Learner@Example.COM'), true);
  assert.equal(normalizePayerEmail('  Student.Cat@Domain.ru '), 'student.cat@domain.ru');

  assert.equal(isValidPayerEmail(''), false);
  assert.equal(isValidPayerEmail('invalid-email'), false);
  assert.equal(isValidPayerEmail('missing-domain@'), false);
  assert.equal(isValidPayerEmail('no-tld@localhost'), false);

  const missingEmailRes = validatePlategaPurchaseRequest({
    tariffId: 'scholar-wardrobe-pass',
    email: '   ',
  });
  assert.equal(missingEmailRes.ok, false);

  const malformedEmailRes = validatePlategaPurchaseRequest({
    tariffId: 'scholar-wardrobe-pass',
    email: 'not-an-email',
  });
  assert.equal(malformedEmailRes.ok, false);

  const validRes = validatePlategaPurchaseRequest({
    tariffId: 'scholar-wardrobe-pass',
    email: '  Cat.Student@Example.com ',
  });
  assert.equal(validRes.ok, true);
  assert.equal(validRes.email, 'cat.student@example.com');
  assert.equal(validRes.tariff?.priceRub, 790);
});

test('builds future-ready Platega payload and fail-closed pre-moderation stub response', () => {
  const tariff = getPlategaTariffById('meowland-collector-pack');
  assert.ok(tariff);

  const stub = buildPreModerationStubResponse({
    tariff,
    email: 'Player@Catenglish.app',
    playerId: 'cat-player-123',
    originUrl: 'https://catenglish.app/',
    moderationCode: 'OPLAT',
  });

  assert.equal(stub.ok, true);
  assert.equal(stub.status, 'moderation_unavailable');
  assert.equal(stub.gatewayStatus, 'pre_moderation');
  assert.equal(stub.livePaymentsAvailable, false);
  assert.equal(stub.granted, false);
  assert.equal(stub.moderationCode, 'OPLAT');
  assert.match(stub.message, /moderation/i);
  assert.match(stub.messageRu, /модерац/i);
  assert.match(stub.messageEs ?? '', /moderaci/i);

  assert.equal(resolveLocalizedPlategaStatusMessage(stub, 'en'), stub.message);
  assert.equal(resolveLocalizedPlategaStatusMessage(stub, 'ru'), stub.messageRu);
  assert.equal(resolveLocalizedPlategaStatusMessage(stub, 'es'), stub.messageEs);

  assert.equal(stub.transactionPayload.tariffId, 'meowland-collector-pack');
  assert.equal(stub.transactionPayload.amountRub, 1990);
  assert.equal(stub.transactionPayload.amountMinorUnits, 199_000);
  assert.equal(stub.transactionPayload.currency, 'RUB');
  assert.equal(stub.transactionPayload.customerEmail, 'player@catenglish.app');
  assert.equal(stub.transactionPayload.mode, 'pre-moderation-stub');
  assert.equal(stub.transactionPayload.moderationCode, 'OPLAT');
  assert.equal(stub.transactionPayload.callbackUrl, 'https://catenglish.app/api/platega/webhook');
});

test('resolvePlategaGatewayStatus stays fail-closed without live creds or activated adapter', () => {
  assert.deepEqual(
    resolvePlategaGatewayStatus({ liveFlag: false, merchantId: 'm1', secret: 's1' }),
    { mode: 'pre-moderation-stub', gatewayStatus: 'pre_moderation', livePaymentsAvailable: false }
  );
  assert.deepEqual(
    resolvePlategaGatewayStatus({ liveFlag: true, merchantId: '', secret: 's1' }),
    { mode: 'pre-moderation-stub', gatewayStatus: 'pre_moderation', livePaymentsAvailable: false }
  );
  assert.deepEqual(
    resolvePlategaGatewayStatus({
      liveFlag: true,
      merchantId: 'm1',
      secret: 's1',
      adapterActivated: false,
    }),
    { mode: 'pre-moderation-stub', gatewayStatus: 'awaiting_activation', livePaymentsAvailable: false }
  );
  assert.deepEqual(
    resolvePlategaGatewayStatus({
      liveFlag: true,
      merchantId: 'm1',
      secret: 's1',
      adapterActivated: true,
    }),
    { mode: 'live', gatewayStatus: 'live', livePaymentsAvailable: true }
  );
});

test('moderation code configuration defaults to OPLAT and toggles off cleanly', () => {
  assert.equal(DEFAULT_PLATEGA_MODERATION_CODE, 'OPLAT');
  assert.equal(resolvePlategaModerationCode(undefined), 'OPLAT');
  assert.equal(resolvePlategaModerationCode('OPLAT'), 'OPLAT');
  assert.equal(resolvePlategaModerationCode(''), null);
  assert.equal(resolvePlategaModerationCode('off'), null);
  assert.equal(resolvePlategaModerationCode('false'), null);
  assert.equal(resolvePlategaModerationCode('none'), null);

  assert.equal(LEGAL_SUPPORT_CONFIG.supportEmail, 'support@catenglish.app');
  assert.equal(LEGAL_SUPPORT_CONFIG.maxTransactionRub, 10_000);
  assert.ok(PRIVACY_POLICY_SECTIONS.length >= 4);
  assert.ok(TERMS_OF_USE_SECTIONS.length >= 4);
});

test('server, UI components, and env config uphold Platega pre-moderation, status hydration & footer contracts', () => {
  const root = process.cwd();
  const serverSource = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
  const footerSource = fs.readFileSync(path.join(root, 'src/components/SiteFooter.tsx'), 'utf8');
  const tariffsSource = fs.readFileSync(
    path.join(root, 'src/components/PlategaTariffsSection.tsx'),
    'utf8'
  );
  const tronModalSource = fs.readFileSync(
    path.join(root, 'src/components/TronCheckoutModal.tsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf8');
  const envExampleSource = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

  // Server validation & fail-closed guarantees
  assert.match(serverSource, /app\.get\('\/api\/platega\/status'/);
  assert.match(serverSource, /app\.post\('\/api\/platega\/create-payment'/);
  assert.match(serverSource, /app\.post\('\/api\/platega\/webhook'/);
  assert.match(serverSource, /validatePlategaPurchaseRequest/);
  assert.match(serverSource, /resolvePlategaGatewayStatus/);
  assert.match(serverSource, /gateway_not_activated/);
  // Crypto HTTP handling now lives in a separately fail-closed route module.
  const cryptoRouteSource = fs.readFileSync(path.join(root, 'src/engine/cryptoCheckoutRoutes.ts'), 'utf8');
  assert.match(serverSource, /registerDisabledCryptoCheckoutRoutes\(app,/);
  assert.match(cryptoRouteSource, /verificationStatus/);
  assert.match(cryptoRouteSource, /checkoutAvailable:false/);
  assert.match(cryptoRouteSource, /Do not send a payment/);
  assert.match(serverSource, /plategaRateLimiter/);
  assert.match(serverSource, /authenticCallback/);
  assert.match(fs.readFileSync(path.join(root, 'src/engine/plategaGateway.ts'), 'utf8'), /timingSafeEqual/);

  // Footer persistent accessibility on mobile + desktop (localized with RU legal labels preserved)
  const ruTranslationsSource = fs.readFileSync(
    path.join(root, 'src/i18n/locales/ru.ts'),
    'utf8'
  );
  assert.match(footerSource, /footer-privacy-btn/);
  assert.match(footerSource, /t\('footer\.privacy'\)/);
  assert.match(footerSource, /footer-terms-btn/);
  assert.match(footerSource, /t\('footer\.terms'\)/);
  assert.match(ruTranslationsSource, /Политика конфиденциальности/);
  assert.match(ruTranslationsSource, /Пользовательское соглашение/);
  assert.match(footerSource, /footer-moderation-code/);
  assert.match(footerSource, /pb-20 md:pb-4/);
  assert.doesNotMatch(appSource, /<footer className="hidden md:block/);

  // Checkout pre-fill, live status pill, localization & TRON error status pill
  assert.match(tariffsSource, /linkedAccount\?\.email/);
  assert.match(tariffsSource, /platega-email-input/);
  assert.match(tariffsSource, /platega-pay-btn/);
  assert.match(tariffsSource, /platega-moderation-notice/);
  assert.match(tariffsSource, /platega-gateway-status-pill/);
  assert.match(tariffsSource, /\/api\/platega\/status/);
  assert.match(tariffsSource, /\/api\/platega\/create-payment/);
  assert.match(tronModalSource, /verificationStatus/);
  assert.match(tronModalSource, /tron-txid-error/);

  // Env example variables documented without live secrets
  assert.match(envExampleSource, /VITE_PLATEGA_MODERATION_CODE="OPLAT"/);
  assert.match(envExampleSource, /PLATEGA_MERCHANT_ID=""/);
  assert.match(envExampleSource, /PLATEGA_SECRET=""/);
  assert.match(envExampleSource, /PLATEGA_MERCHANT_APPROVED="false"/);
  assert.equal(getPlategaTariffById('mini-coin-pouch')?.priceRub, 149);
  assert.equal(getPlategaTariffById('mini-coin-pouch')?.coinsGranted, 100);
});
