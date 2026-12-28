/** Server-only hosted checkout. Never import from browser components. */
import crypto from 'node:crypto';
import type { SupabaseAccountPersistenceAdapter } from './accountPersistenceAdapter.ts';
import type { PlategaTariff } from '../types/platega.ts';

export const PLATEGA_API = 'https://api.payplatform.cc';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = ['PENDING','CONFIRMED','CANCELED','DISPUTED','PARTIALLY_REFUNDED','CHARGEBACKED'] as const;
export type ProviderStatus = typeof STATUSES[number];
export const isPaymentUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);
const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string,unknown> : {};
export const tokenHash = (token:string) => crypto.createHash('sha256').update(token).digest('hex');

export function readPlategaConfig(env: NodeJS.ProcessEnv = process.env) {
  const merchantId=env.PLATEGA_MERCHANT_ID?.trim() ?? '', secret=env.PLATEGA_SECRET?.trim() ?? '';
  const origin=env.APP_URL?.trim() ?? '';
  let validOrigin=false;
  try { const u=new URL(origin); validOrigin=u.protocol==='https:' && ['cat-english.ai.studio','catenglish.app'].includes(u.hostname) && u.origin===origin.replace(/\/$/,'') && !u.username && !u.password && !u.port; } catch { /* fail closed */ }
  if (env.PLATEGA_MERCHANT_APPROVED !== 'true' ||
      !isPaymentUuid(merchantId) || !secret || !validOrigin) return null;
  return { merchantId,secret,origin:origin.replace(/\/$/,'') };
}
export type PlategaConfig = NonNullable<ReturnType<typeof readPlategaConfig>>;

function equalSecret(a:unknown,b:string) {
  if (typeof a!=='string' || a.length>4096) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(),crypto.createHash('sha256').update(b).digest());
}
export function authenticCallback(headers:Record<string,unknown>,config:PlategaConfig) {
  return equalSecret(headers['x-merchantid'],config.merchantId) && equalSecret(headers['x-secret'],config.secret);
}
export function safePaymentUrl(v:unknown): string {
  if(typeof v!=='string'||v.length>4096) throw new Error('Invalid provider redirect');
  const u=new URL(v);
  if(u.protocol!=='https:'||u.username||u.password||u.port||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/i.test(u.hostname)||/\.(localhost|local|internal|test|invalid)$/i.test(u.hostname)) throw new Error('Invalid provider redirect');
  return u.href;
}

export class PlategaGateway {
  private readonly config: PlategaConfig;
  private readonly fetcher: typeof fetch;

  constructor(config: PlategaConfig, fetcher: typeof fetch = fetch) {
    this.config = config;
    this.fetcher = fetcher;
  }
  private async request(path:string,body?:object):Promise<Record<string,unknown>> {
    const res=await this.fetcher(PLATEGA_API+path,{
      method:body?'POST':'GET',headers:{'X-MerchantId':this.config.merchantId,'X-Secret':this.config.secret,
        'Content-Type':'application/json',Accept:'application/json'},
      body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(9_000),
    });
    // Never log or return raw provider bodies/headers.
    if(!res.ok) throw new Error('Provider request unavailable');
    return record(await res.json());
  }
  async create(orderId:string,tariff:PlategaTariff,payerEmail:string) {
    if(!isPaymentUuid(orderId)) throw new Error('Invalid order');
    const result=await this.request('/v2/transaction/process',{
      paymentDetails:{amount:tariff.priceRub,currency:'RUB'},description:tariff.name,
      return:this.config.origin+'/?tariffs=1&payment=return&order='+orderId,
      failedUrl:this.config.origin+'/?tariffs=1&payment=failed&order='+orderId,
      payload:orderId,metadata:{user_email:payerEmail},
    });
    if(!isPaymentUuid(result.transactionId)||result.status!=='PENDING') throw new Error('Invalid provider create response');
    return {providerId:result.transactionId,paymentUrl:safePaymentUrl(result.url??result.redirect)};
  }
  async verify(providerId:string) {
    if(!isPaymentUuid(providerId)) throw new Error('Invalid provider transaction');
    const result=await this.request('/transaction/'+providerId);
    const details=record(result.paymentDetails);
    const merchant=result.merchantId??result.mechantId;
    if(result.id!==providerId||!isPaymentUuid(result.payload)||(merchant!==undefined&&merchant!==this.config.merchantId)||
      typeof details.amount!=='number'||!Number.isFinite(details.amount)||details.amount<=0||details.currency!=='RUB'||
      !STATUSES.includes(result.status as ProviderStatus)) throw new Error('Invalid provider verification');
    return {orderId:result.payload,providerId,amount:details.amount,currency:'RUB' as const,status:result.status as ProviderStatus};
  }
}
export type PaymentOrder = {authorized?:boolean;created?:boolean;conflict?:boolean;payerEmail?:string;orderId?:string;tariffId?:string;amountRub?:number;coins?:number;state?:string;providerId?:string|null;paymentUrl?:string|null;granted?:boolean};
export async function reconcilePlatega(adapter:SupabaseAccountPersistenceAdapter,gateway:PlategaGateway,providerId:string,expectedOrder?:string,eventIdentity='status') {
  const verified=await gateway.verify(providerId);
  if(expectedOrder&&verified.orderId!==expectedOrder) throw new Error('Wrong order');
  // Key includes authoritative current status. Refund events retain distinct refund identifiers.
  const eventKey=crypto.createHash('sha256').update(eventIdentity+':'+verified.status).digest('hex');
  return adapter.plategaApply(verified,eventKey) as Promise<PaymentOrder>;
}
