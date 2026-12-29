/** Server-only, pure TRON USDT proof validation. Never trusts browser receipt data.
 * A production provider MUST attest the network and fetch the exact tx from a
 * SolidityNode (solidified receipt); no provider is wired by this commit.
 */
export const TRON_USDT_NETWORK = 'tron-mainnet' as const;
export const TRON_USDT_CONTRACT_HEX = '41a614f803b6fd780986a42c78ec9c7f77e6ded13c' as const;
const TRANSFER_TOPIC = 'ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const TXID = /^[0-9a-f]{64}$/;
const ADDRESS = /^41[0-9a-f]{40}$/;
const WORD = /^[0-9a-f]{64}$/;
const ZERO_ADDRESS = '41' + '0'.repeat(40);
type Obj = Record<string, unknown>;
const object = (v: unknown): Obj | null => v !== null && typeof v === 'object' && !Array.isArray(v) ? v as Obj : null;
const hex = (v: unknown): string => typeof v === 'string' ? v.toLowerCase() : '';
const addr = (v: unknown): string => {
  const h = hex(v);
  return /^[0-9a-f]{40}$/.test(h) ? '41' + h : ADDRESS.test(h) ? h : '';
};
const indexedAddr = (v: unknown): string => {
  const h = hex(v);
  return /^0{24}[0-9a-f]{40}$/.test(h) ? '41' + h.slice(24) : '';
};
const validMs = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
export type CheckoutIntent = Readonly<{
  orderId: string; accountId: string; itemId: string; network: typeof TRON_USDT_NETWORK;
  tokenContractHex: typeof TRON_USDT_CONTRACT_HEX; recipientHex: string; amountUnits: bigint;
  createdAtMs: number; expiresAtMs: number;
}>;
/** Evidence only a trusted, server-side provider adapter can build. Browser input
 * is restricted to an order ID + txid; never accept this object from HTTP bodies.
 * A shared deposit address is forbidden: recipient must be allocated uniquely to this intent.
 */
export type SolidifiedReceipt = Readonly<{
  network: string; source: 'solidity-node' | 'full-node'; payload: unknown;
}>;
export type VerifiedProof = Readonly<{
  orderId: string; accountId: string; itemId: string; txid: string; network: typeof TRON_USDT_NETWORK;
  tokenContractHex: typeof TRON_USDT_CONTRACT_HEX; recipientHex: string; amountUnits: bigint;
  blockTimestampMs: number; blockNumber: number;
}>;
export type Verification =
  | { ok: true; proof: VerifiedProof }
  | { ok: false; reason: 'invalid_intent' | 'wrong_account' | 'wrong_network' | 'pending' | 'wrong_txid' | 'execution_failed' | 'outside_window' | 'wrong_transfer' | 'ambiguous_transfer' | 'amount_mismatch' };
const deny = (reason: Extract<Verification, {ok:false}>['reason']): Verification => ({ ok: false, reason });
export function verifySolidifiedUsdt(
  intent: CheckoutIntent, authenticatedAccountId: string, submittedTxid: string, evidence: SolidifiedReceipt
): Verification {
  if (!intent.orderId || !intent.accountId || !intent.itemId || intent.network !== TRON_USDT_NETWORK ||
    intent.tokenContractHex !== TRON_USDT_CONTRACT_HEX || !ADDRESS.test(intent.recipientHex) || intent.recipientHex === ZERO_ADDRESS || intent.recipientHex === intent.tokenContractHex ||
    typeof intent.amountUnits !== 'bigint' || intent.amountUnits <= 0n || !validMs(intent.createdAtMs) ||
    !validMs(intent.expiresAtMs) || intent.expiresAtMs <= intent.createdAtMs) return deny('invalid_intent');
  if (authenticatedAccountId !== intent.accountId) return deny('wrong_account');
  if (evidence.network !== intent.network) return deny('wrong_network');
  if (evidence.source !== 'solidity-node') return deny('pending');
  const txid = hex(submittedTxid);
  const tx = object(evidence.payload);
  if (!TXID.test(txid)) return deny('wrong_txid');
  if (!tx || !Object.keys(tx).length || tx.Error !== undefined) return deny('pending');
  if (hex(tx.id) !== txid) return deny('wrong_txid');
  // Successful smart-contract receipt required. An absent top-level result is
  // permitted by TRON's JSON success encoding, not an absent receipt.result.
  if ((tx.result !== undefined && tx.result !== 'SUCCESS') || object(tx.receipt)?.result !== 'SUCCESS') return deny('execution_failed');
  if (!validMs(tx.blockTimeStamp) || !validMs(tx.blockNumber) ||
    tx.blockTimeStamp < intent.createdAtMs || tx.blockTimeStamp > intent.expiresAtMs) return deny('outside_window');
  const logs = Array.isArray(tx.log) ? tx.log : [];
  const candidates: bigint[] = [];
  for (const raw of logs) {
    const log = object(raw);
    if (!log || addr(log.address) !== intent.tokenContractHex || !Array.isArray(log.topics) ||
      log.topics.length !== 3 || hex(log.topics[0]) !== TRANSFER_TOPIC ||
      !indexedAddr(log.topics[1]) || indexedAddr(log.topics[1]) === ZERO_ADDRESS || indexedAddr(log.topics[2]) !== intent.recipientHex) continue;
    const data = hex(log.data);
    if (!WORD.test(data)) return deny('wrong_transfer');
    candidates.push(BigInt('0x' + data));
  }
  if (candidates.length === 0) return deny('wrong_transfer');
  if (candidates.length !== 1) return deny('ambiguous_transfer');
  if (candidates[0] !== intent.amountUnits) return deny('amount_mismatch');
  return {ok:true, proof:{orderId:intent.orderId,accountId:intent.accountId,itemId:intent.itemId,
    txid,network:intent.network,tokenContractHex:intent.tokenContractHex,recipientHex:intent.recipientHex,
    amountUnits:intent.amountUnits,blockTimestampMs:tx.blockTimeStamp,blockNumber:tx.blockNumber}};
}
export interface CryptoIntentStore {
  /** Read a pending/confirmed order by session-derived account + order; do not leak other accounts. */
  readForAccount(accountId: string, orderId: string): Promise<CheckoutIntent | null>;
  /** Production requirement: atomically lock order, recheck account/intent fields, enforce global
   * normalized transaction uniqueness and grant the server-owned item once, with idempotent
   * same-order retry. The old snapshot in-memory lock alone does not implement this contract. */
  commitVerified(proof: VerifiedProof): Promise<'granted' | 'already_granted' | 'conflict' | 'review_required'>;
}
export interface CryptoSolidifiedProvider {
  /** Query only the configured (pinned) network and solidified execution endpoint. No browser input aside from txid. */
  getSolidifiedReceipt(txid: string): Promise<SolidifiedReceipt>;
}
export async function reconcileCryptoCheckout(
  accountId: string, orderId: string, txid: string, provider: CryptoSolidifiedProvider, store: CryptoIntentStore
): Promise<{state:'granted'|'already_granted'|'conflict'|'review_required'|'unavailable'|'not_found'|'not_verified'; reason?: string}> {
  if (!accountId || !orderId || !TXID.test(hex(txid))) return {state:'not_verified', reason:'invalid_request'};
  try {
    const intent = await store.readForAccount(accountId,orderId);
    if (!intent || intent.accountId !== accountId || intent.orderId !== orderId) return {state:'not_found'};
    const result = verifySolidifiedUsdt(intent,accountId,txid,await provider.getSolidifiedReceipt(hex(txid)));
    if (!result.ok) return {state:'not_verified',reason:result.reason};
    return {state:await store.commitVerified(result.proof)};
  } catch {
    // A possible commit must be reconciled via the same order; never initiate
    // another payment or grant ownership from a timeout.
    return {state:'unavailable'};
  }
}
