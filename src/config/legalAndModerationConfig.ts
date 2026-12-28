export const DEFAULT_PLATEGA_MODERATION_CODE = 'OPLAT';

function readEnvValue(key: string): string | undefined {
  const metaEnv = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  )?.env;
  if (metaEnv && typeof metaEnv[key] === 'string') {
    return metaEnv[key];
  }
  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    return process.env[key];
  }
  return undefined;
}

/**
 * Resolves the temporary Platega moderation code (`OPLAT` by default while awaiting
 * Platega payment gateway approval). Setting `VITE_PLATEGA_MODERATION_CODE=""` or `"off"`
 * (or `PLATEGA_MODERATION_CODE=""` / `"off"` on server) cleanly removes it once live.
 */
export function resolvePlategaModerationCode(override?: string | null): string | null {
  const raw =
    override !== undefined
      ? override
      : readEnvValue('VITE_PLATEGA_MODERATION_CODE') ?? readEnvValue('PLATEGA_MODERATION_CODE');

  if (raw === undefined) {
    return DEFAULT_PLATEGA_MODERATION_CODE;
  }

  const normalized = String(raw).trim();
  if (
    normalized === '' ||
    normalized.toLowerCase() === 'off' ||
    normalized.toLowerCase() === 'false' ||
    normalized.toLowerCase() === 'none'
  ) {
    return null;
  }
  return normalized.slice(0, 32);
}

export const PLATEGA_MODERATION_CODE = resolvePlategaModerationCode();

export interface LegalDocumentSection {
  headingRu: string;
  headingEn: string;
  bodyRu: string;
  bodyEn: string;
}

export const OFFICIAL_TELEGRAM_CHANNEL_URL = 'https://t.me/catenglishtv';
export const OFFICIAL_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@catenglish_tv';
export const OFFICIAL_GITHUB_REPO_URL = 'https://github.com/ortamy/catenglish';

export const LEGAL_SUPPORT_CONFIG = {
  projectName: 'Catenglish',
  effectiveDate: '2026-12-13',
  effectiveDateRu: '13 декабря 2026 г.',
  supportEmail: 'support@catenglish.app',
  supportHours: 'Daily, 09:00–21:00 MSK (response within 24 hours)',
  supportHoursRu: 'Ежедневно, 09:00–21:00 МСК (ответ в течение 24 часов)',
  operatorNoticeRu:
    'Сервис Catenglish (самостоятельная образовательная веб-платформа и 3D-тренажёр английского языка). Реквизиты правообладателя и платёжного интегратора обновляются после завершения модерации Platega.',
  operatorNoticeEn:
    'Catenglish service (interactive 3D English learning web platform). Operator registration details and payment acquirer credentials are published upon completion of Platega gateway moderation.',
  maxTransactionRub: 10_000,
} as const;

export const PRIVACY_POLICY_SECTIONS: LegalDocumentSection[] = [
  {
    headingRu: '1. Общие положения и состав данных',
    headingEn: '1. Overview & Data Collected',
    bodyRu:
      'Catenglish бережно относится к персональным данным пользователей. Основные уроки A1–C2, словарный тренажёр и локальный прогресс хранятся в браузере пользователя (localStorage). При добровольной привязке аккаунта или оформлении заказа цифровых пакетов мы запрашиваем только адрес электронной почты (email) и выбранный игровой псевдоним (никнейм).',
    bodyEn:
      'Catenglish respects your privacy. Core A1–C2 lessons, flashcards, and learning progress are stored locally in your browser. When you optionally link an account for cloud sync or enter checkout for digital wardrobe packs, we collect only your email address and chosen nickname.',
  },
  {
    headingRu: '2. Цели обработки электронной почты (Email)',
    headingEn: '2. How Your Email Is Used',
    bodyRu:
      'Адрес электронной почты используется исключительно для: (а) синхронизации игрового прогресса и покупок между устройствами; (б) формирования платёжной заявки Platega и отправки чеков/квитанций; (в) ответов службы поддержки по вашим обращениям. Мы не рассылаем рекламный спам и не продаём базу контактов третьим лицам.',
    bodyEn:
      'Your email is used strictly to: (a) sync progress and unlocked cosmetics across devices; (b) prepare Platega payment payloads and send transaction receipts; and (c) respond to your direct support inquiries. We never send unsolicited marketing blasts or sell user contacts.',
  },
  {
    headingRu: '3. Платёжные данные и безопасность',
    headingEn: '3. Payment Security',
    bodyRu:
      'Catenglish не хранит номера банковских карт и платёжные реквизиты пользователей. При оплате через Platega ввод платёжных реквизитов осуществляется на защищённой стороне платёжного провайдера. Максимальная сумма одной операции в рублях строго ограничена 10 000 RUB. В период прохождения модерации реальное списание средств отключено.',
    bodyEn:
      'Catenglish never stores bank card numbers or sensitive financial credentials. Once live gateway processing is enabled, card/SBP details are handled on Platega’s secured checkout infrastructure. Single transactions are strictly capped at 10,000 RUB. During gateway moderation, live charges are disabled.',
  },
  {
    headingRu: '4. Удаление данных и контакты',
    headingEn: '4. Data Deletion & Contact',
    bodyRu:
      'Вы можете в любой момент сбросить локальный прогресс в настройках приложения или запросить удаление привязанного аккаунта и истории обращений, написав напрямую на support@catenglish.app.',
    bodyEn:
      'You can clear local progress at any time in Settings or request full deletion of your linked account email and sync data by contacting support@catenglish.app directly.',
  },
];

export const TERMS_OF_USE_SECTIONS: LegalDocumentSection[] = [
  {
    headingRu: '1. Предмет соглашения и бесплатный доступ',
    headingEn: '1. Scope & Free Educational Core',
    bodyRu:
      'Настоящее Пользовательское соглашение регулирует использование веб-платформы Catenglish. Весь учебный контент (уроки A1–C2, алфавит, словарь, Meowland, Meowchat, Meowsleuth и мини-игры) доступен бесплатно. Доступные в магазине пакеты монет (Coins) предназначены исключительно для добровольного приобретения цифровых косметических предметов для 3D-кота (костюмы, аксессуары и декор).',
    bodyEn:
      'These Terms govern your use of Catenglish. All educational content (A1–C2 lessons, vocabulary deck, Meowland, Meowchat, Meowsleuth, and mini-games) remains free. Optional Wardrobe Coin packs purchasable in RUB unlock purely cosmetic 3D outfits and decorative items.',
  },
  {
    headingRu: '2. Тарифы, лимит 10 000 RUB и порядок оплаты',
    headingEn: '2. Tariffs, 10,000 RUB Cap & Payment Rules',
    bodyRu:
      'Стоимость каждого тарифа указывается в российских рублях (RUB) до нажатия кнопки оплаты и не превышает 10 000 RUB за одну транзакцию. Для формирования заказа обязательно указание корректного email для чека. До завершения модерации платёжного шлюза Platega оформление оплаты работает в демонстрационном режиме предмодерации: деньги не списываются, а монеты без подтверждённого платежа не начисляются.',
    bodyEn:
      'Each tariff price is shown transparently in RUB before checkout and is strictly capped at 10,000 RUB per transaction. A valid receipt email is required to build the transaction payload. While Platega gateway moderation is pending, checkout runs in pre-moderation stub mode: no charges occur and no unverified items are granted.',
  },
  {
    headingRu: '3. Предоставление цифровых товаров и возвраты',
    headingEn: '3. Digital Delivery & Refund Policy',
    bodyRu:
      'После активации приёма платежей подтверждённые пакеты монет зачисляются на привязанный профиль после получения верифицированного уведомления (webhook) от Platega. По вопросам ошибочных списаний, чеков или возврата средств в соответствии с законодательством обращайтесь напрямую в службу поддержки: support@catenglish.app.',
    bodyEn:
      'Once live payments are activated, verified coin packs are credited to your synced profile after the server independently verifies payment with Platega and records the credit. For duplicate charges, receipt questions, or refund requests, contact direct support at support@catenglish.app.',
  },
  {
    headingRu: '4. Правила сообщества и ограничения',
    headingEn: '4. Fair Use & Community Rules',
    bodyRu:
      'Пользователям запрещается пытаться обходить серверные проверки, модифицировать платёжные запросы свыше лимита 10 000 RUB, рассылать оскорбления или спам в публичных комнатах Meowhub.',
    bodyEn:
      'Users may not attempt to tamper with payment amounts, bypass the 10,000 RUB per-transaction limit, exploit client state, or post abusive content or spam in Meowhub multiplayer rooms.',
  },
];
