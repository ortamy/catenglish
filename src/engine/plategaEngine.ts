import { resolvePlategaModerationCode } from '../config/legalAndModerationConfig.ts';
import type {
  PlategaCreatePaymentResponse,
  PlategaGatewayStatus,
  PlategaTariff,
  PlategaTariffId,
  PlategaTransactionPayload,
} from '../types/platega.ts';

export const PLATEGA_MAX_TRANSACTION_RUB = 10_000;
export const PLATEGA_CURRENCY = 'RUB' as const;

export const PLATEGA_TARIFFS: PlategaTariff[] = [
  {
    id: 'mini-coin-pouch', name: 'Mini Coin Pouch', ruName: 'Мини-мешочек монет',
    priceRub: 149, currency: 'RUB', coinsGranted: 100, badgeText: '100 Coins',
    description: 'A small first pack for cosmetic items.',
    ruDescription: 'Небольшой первый пакет для косметических предметов.',
    deliverables: ['100 Wardrobe Coins', 'Synced to your account'],
    ruDeliverables: ['100 монет гардероба', 'Привязка к аккаунту'],
  },
  {
    id: 'starter-coin-pouch',
    name: 'Starter Coin Pouch',
    ruName: 'Стартовый мешочек монет',
    priceRub: 290,
    currency: 'RUB',
    coinsGranted: 250,
    badgeText: '250 Coins',
    description: 'Adds 250 Wardrobe Coins for individual blazers, hats, scarves, and Meowland props.',
    ruDescription: '250 монет для покупки отдельных шляп, пиджаков, шарфов и декора Meowland.',
    deliverables: ['250 Wardrobe Coins', 'Unlocks 5–10 cosmetic wardrobe pieces', 'Synced to email account'],
    ruDeliverables: ['250 монет гардероба', 'Хватит на 5–10 отдельных аксессуаров', 'Привязка к вашему email'],
  },
  {
    id: 'scholar-wardrobe-pass',
    name: 'Scholar Wardrobe Bundle',
    ruName: 'Набор «Учёный гардероб»',
    priceRub: 790,
    currency: 'RUB',
    coinsGranted: 800,
    badgeText: '800 Coins',
    popular: true,
    description: 'Credits 800 Wardrobe Coins — enough for 5 curated full outfit sets plus room props.',
    ruDescription: '800 монет гардероба — хватит на несколько полных костюмов и предметы декора.',
    deliverables: ['800 Wardrobe Coins', 'Covers multiple 20%-off full outfit sets', 'Receipt delivered by email'],
    ruDeliverables: ['800 монет гардероба', 'Достаточно для полных тематических сетов', 'Квитанция на ваш email'],
  },
  {
    id: 'meowland-collector-pack',
    name: 'Meowland Collector Pack',
    ruName: 'Коллекционный набор Meowland',
    priceRub: 1990,
    currency: 'RUB',
    coinsGranted: 2400,
    badgeText: '2,400 Coins',
    description: 'Credits 2,400 Wardrobe Coins to unlock nearly the entire 3D cosmetic wardrobe.',
    ruDescription: '2 400 монет для разблокировки практически всей коллекции 3D-нарядов и декора.',
    deliverables: ['2,400 Wardrobe Coins', 'Priority support via support@catenglish.app', 'All A1–C2 lessons stay free'],
    ruDeliverables: ['2 400 монет гардероба', 'Приоритетная поддержка по email', 'Уроки A1–C2 всегда бесплатны'],
  },
  {
    id: 'academy-supporter-pack',
    name: 'Academy Supporter Pack',
    ruName: 'Пакет поддержки Академии',
    priceRub: 4990,
    currency: 'RUB',
    coinsGranted: 6500,
    badgeText: '6,500 Coins',
    description: 'Credits 6,500 Wardrobe Coins and directly supports ongoing 3D lessons and Catenglish hosting.',
    ruDescription: '6 500 монет гардероба и вклад в развитие бесплатных 3D-уроков и миров Catenglish.',
    deliverables: ['6,500 Wardrobe Coins', 'Unlocks every current & upcoming coin item', 'Strictly within 10,000 RUB cap'],
    ruDeliverables: ['6 500 монет гардероба', 'Покрывает все текущие и будущие наборы', 'Строго в пределах лимита 10 000 RUB'],
  },
];

const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

export function normalizePayerEmail(email: string): string {
  return String(email ?? '').trim().toLowerCase();
}

export function isValidPayerEmail(email: string): boolean {
  const normalized = normalizePayerEmail(email);
  if (!normalized || normalized.length > 254) return false;
  return EMAIL_PATTERN.test(normalized);
}

export function formatRubAmount(amountRub: number): string {
  const rounded = Math.round(amountRub);
  return `${rounded.toLocaleString('ru-RU')} ₽`;
}

export function getPlategaTariffById(tariffId: string): PlategaTariff | null {
  return PLATEGA_TARIFFS.find((t) => t.id === tariffId) ?? null;
}

export function getPublicPlategaTariffs(): PlategaTariff[] {
  return PLATEGA_TARIFFS.filter(
    (t) => Number.isFinite(t.priceRub) && t.priceRub > 0 && t.priceRub <= PLATEGA_MAX_TRANSACTION_RUB
  );
}

export function isValidPlategaAmountRub(amountRub: number): boolean {
  return (
    typeof amountRub === 'number' &&
    Number.isFinite(amountRub) &&
    Number.isInteger(amountRub) &&
    amountRub >= 1 &&
    amountRub <= PLATEGA_MAX_TRANSACTION_RUB
  );
}

export interface PlategaPurchaseValidationResult {
  ok: boolean;
  error?: string;
  tariff?: PlategaTariff;
  email?: string;
}

export function validatePlategaPurchaseRequest(input: {
  tariffId?: string | null;
  email?: string | null;
  customAmountRub?: number | null;
  overrideTariff?: PlategaTariff | null;
}): PlategaPurchaseValidationResult {
  const tariff = input.overrideTariff ?? (input.tariffId ? getPlategaTariffById(input.tariffId) : null);
  if (!tariff) {
    return {
      ok: false,
      error: 'Selected tariff was not found. Choose one of the available RUB packages.',
    };
  }

  const effectiveAmount = input.customAmountRub !== undefined && input.customAmountRub !== null
    ? input.customAmountRub
    : tariff.priceRub;

  if (!isValidPlategaAmountRub(effectiveAmount) || !isValidPlategaAmountRub(tariff.priceRub)) {
    return {
      ok: false,
      error: `Single transaction amount must be between 1 and ${PLATEGA_MAX_TRANSACTION_RUB.toLocaleString('en-US')} RUB.`,
    };
  }

  const email = normalizePayerEmail(input.email ?? '');
  if (!email) {
    return {
      ok: false,
      error: 'Enter a valid email address for the receipt and Platega transaction payload.',
    };
  }
  if (!isValidPayerEmail(email)) {
    return {
      ok: false,
      error: 'Please enter a valid email address (for example, learner@example.com).',
    };
  }

  return {
    ok: true,
    tariff,
    email,
  };
}

export function generatePlategaOrderId(tariffId: PlategaTariffId, now = Date.now()): string {
  const shortId = tariffId.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase();
  const suffix = Math.floor(Math.random() * 9000 + 1000);
  return `CAT-${shortId}-${now}-${suffix}`;
}

export function buildPlategaTransactionPayload(params: {
  tariff: PlategaTariff;
  email: string;
  playerId?: string;
  merchantId?: string;
  originUrl?: string;
  mode?: 'pre-moderation-stub' | 'live';
  moderationCode?: string | null;
  orderId?: string;
}): PlategaTransactionPayload {
  if (!isValidPlategaAmountRub(params.tariff.priceRub)) {
    throw new Error(
      `Platega amount ${params.tariff.priceRub} RUB violates the ${PLATEGA_MAX_TRANSACTION_RUB} RUB cap.`
    );
  }
  const email = normalizePayerEmail(params.email);
  if (!isValidPayerEmail(email)) {
    throw new Error('Valid customer email is required to build a Platega transaction payload.');
  }

  const baseOrigin = (params.originUrl || 'https://catenglish.app').replace(/\/+$/, '');
  const moderationCode =
    params.moderationCode !== undefined
      ? params.moderationCode
      : resolvePlategaModerationCode();

  return {
    merchantId: params.merchantId?.trim() || 'platega-premoderation-pending',
    orderId: params.orderId || generatePlategaOrderId(params.tariff.id),
    tariffId: params.tariff.id,
    tariffName: params.tariff.name,
    amountRub: params.tariff.priceRub,
    amountMinorUnits: params.tariff.priceRub * 100,
    currency: 'RUB',
    customerEmail: email,
    playerId: params.playerId?.trim() ? params.playerId.trim().slice(0, 48) : undefined,
    description: `${params.tariff.name} (${params.tariff.coinsGranted} Wardrobe Coins)`,
    returnUrl: `${baseOrigin}/?tab=shop&payment=return`,
    callbackUrl: `${baseOrigin}/api/platega/webhook`,
    moderationCode,
    mode: params.mode ?? 'pre-moderation-stub',
    createdAt: new Date().toISOString(),
  };
}

export function resolvePlategaGatewayStatus(params: {
  liveFlag: boolean;
  merchantId?: string | null;
  secret?: string | null;
  adapterActivated?: boolean;
}): {
  mode: 'pre-moderation-stub' | 'live';
  gatewayStatus: PlategaGatewayStatus;
  livePaymentsAvailable: boolean;
} {
  const hasCreds = Boolean(params.merchantId?.trim()) && Boolean(params.secret?.trim());
  if (!params.liveFlag || !hasCreds) {
    return {
      mode: 'pre-moderation-stub',
      gatewayStatus: 'pre_moderation',
      livePaymentsAvailable: false,
    };
  }
  if (!params.adapterActivated) {
    return {
      mode: 'pre-moderation-stub',
      gatewayStatus: 'awaiting_activation',
      livePaymentsAvailable: false,
    };
  }
  return {
    mode: 'live',
    gatewayStatus: 'live',
    livePaymentsAvailable: true,
  };
}

export function buildPreModerationStubResponse(params: {
  tariff: PlategaTariff;
  email: string;
  playerId?: string;
  originUrl?: string;
  merchantId?: string;
  moderationCode?: string | null;
}): PlategaCreatePaymentResponse {
  const moderationCode =
    params.moderationCode !== undefined
      ? params.moderationCode
      : resolvePlategaModerationCode();
  const transactionPayload = buildPlategaTransactionPayload({
    tariff: params.tariff,
    email: params.email,
    playerId: params.playerId,
    merchantId: params.merchantId,
    originUrl: params.originUrl,
    mode: 'pre-moderation-stub',
    moderationCode,
  });

  return {
    ok: true,
    status: 'moderation_unavailable',
    gatewayStatus: 'pre_moderation',
    livePaymentsAvailable: false,
    granted: false,
    moderationCode,
    message:
      'Live payment processing is temporarily unavailable while Platega payment provider moderation is in progress. No funds were charged and no test coins were granted.',
    messageRu:
      'Оплата временно недоступна: платёжный шлюз Platega проходит модерацию. Средства не списаны, тестовая выдача монет не производится.',
    messageEs:
      'El pago en vivo no está disponible temporalmente mientras Platega completa su moderación. No se cobraron fondos ni se entregaron monedas de prueba.',
    transactionPayload,
  };
}

export function resolveLocalizedPlategaStatusMessage(
  response: Pick<PlategaCreatePaymentResponse, 'message' | 'messageRu' | 'messageEs'>,
  locale: 'en' | 'ru' | 'es' | string
): string {
  if (locale === 'ru') return response.messageRu || response.message;
  if (locale === 'es') return response.messageEs || response.message;
  return response.message;
}
