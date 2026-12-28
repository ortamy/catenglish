export type PlategaTariffId =
  | 'mini-coin-pouch'
  | 'starter-coin-pouch'
  | 'scholar-wardrobe-pass'
  | 'meowland-collector-pack'
  | 'academy-supporter-pack';

export type PlategaCurrency = 'RUB';

export interface PlategaTariff {
  id: PlategaTariffId;
  name: string;
  ruName: string;
  priceRub: number;
  currency: PlategaCurrency;
  coinsGranted: number;
  badgeText: string;
  description: string;
  ruDescription: string;
  deliverables: string[];
  ruDeliverables: string[];
  popular?: boolean;
}

export type PlategaGatewayStatus =
  | 'pre_moderation'
  | 'awaiting_activation'
  | 'live';

export type PlategaPaymentStatus =
  | 'moderation_unavailable'
  | 'gateway_not_activated'
  | 'ready_for_redirect';

export interface PlategaTransactionPayload {
  merchantId: string;
  orderId: string;
  tariffId: PlategaTariffId;
  tariffName: string;
  amountRub: number;
  amountMinorUnits: number;
  currency: PlategaCurrency;
  customerEmail: string;
  playerId?: string;
  description: string;
  returnUrl: string;
  callbackUrl: string;
  moderationCode: string | null;
  mode: 'pre-moderation-stub' | 'live';
  createdAt: string;
}

export interface PlategaCreatePaymentRequest {
  tariffId: PlategaTariffId;
  email: string;
  playerId?: string;
  returnUrl?: string;
}

export interface PlategaCreatePaymentResponse {
  ok: boolean;
  status: PlategaPaymentStatus;
  gatewayStatus?: PlategaGatewayStatus;
  livePaymentsAvailable: boolean;
  granted: false;
  moderationCode: string | null;
  message: string;
  messageRu: string;
  messageEs?: string;
  transactionPayload: PlategaTransactionPayload;
  paymentUrl?: string;
}

export interface PlategaStatusResponse {
  ok: boolean;
  mode: 'pre-moderation-stub' | 'live';
  status?: PlategaGatewayStatus;
  livePaymentsAvailable: boolean;
  maxAmountRub: number;
  currency: PlategaCurrency;
  moderationCode: string | null;
  tariffs: PlategaTariff[];
}

export interface PlategaWebhookPayload {
  orderId: string;
  paymentId?: string;
  tariffId?: string;
  amountRub?: number;
  currency?: string;
  status: 'pending' | 'confirmed' | 'failed' | 'canceled';
  customerEmail?: string;
  paidAt?: string;
}

export type LegalDocTab = 'privacy' | 'terms' | 'support';
