import assert from 'node:assert/strict';
import {test} from 'node:test';
import {verifySolidifiedUsdt,reconcileCryptoCheckout,TRON_USDT_NETWORK,TRON_USDT_CONTRACT_HEX} from './tronCheckoutVerification.ts';
import type {CheckoutIntent,SolidifiedReceipt,VerifiedProof,CryptoIntentStore} from './tronCheckoutVerification.ts';
import {registerDisabledCryptoCheckoutRoutes} from './cryptoCheckoutRoutes.ts';
import type {Request,Response,Express} from 'express';
const txid='a'.repeat(64), recipient='41'+'b'.repeat(40), sender='c'.repeat(40);
const intent:CheckoutIntent={orderId:'order-1',accountId:'account-1',itemId:'ember-step',network:TRON_USDT_NETWORK,
  tokenContractHex:TRON_USDT_CONTRACT_HEX,recipientHex:recipient,amountUnits:5_000_000n,createdAtMs:1000,expiresAtMs:2000};
const tokenLog=(amount=5_000_000n,address:string=TRON_USDT_CONTRACT_HEX.slice(2),to:string=recipient.slice(2))=>({
  address,topics:['ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef','0'.repeat(24)+sender,'0'.repeat(24)+to],
  data:amount.toString(16).padStart(64,'0')});
const receipt=(body:Record<string,unknown>={}, network:string=TRON_USDT_NETWORK, source:SolidifiedReceipt['source']='solidity-node'):SolidifiedReceipt=>({
  network,source,payload:{id:txid,blockNumber:100,blockTimeStamp:1500,receipt:{result:'SUCCESS'},log:[tokenLog()],...body}});
const verify=(e:SolidifiedReceipt)=>verifySolidifiedUsdt(intent,intent.accountId,txid,e);
test('only the expected successful solidified exact USDT receipt verifies',()=>{
  const r=verify(receipt()); assert.equal(r.ok,true); if(r.ok) assert.equal(r.proof.amountUnits,5_000_000n);
  assert.equal(verify(receipt({},'tron-nile')).ok,false);
  assert.equal(verify(receipt({},TRON_USDT_NETWORK,'full-node')).ok,false);
  assert.equal(verify(receipt({id:'d'.repeat(64)})).ok,false);
  assert.equal(verify(receipt({receipt:{}})).ok,false);
  assert.equal(verify(receipt({result:'FAILED'})).ok,false);
  assert.equal(verify(receipt({Error:'bad request'})).ok,false);
  assert.equal(verify({...receipt(),payload:{}}).ok,false);
});
test('reject wrong token, network, recipient, native TRX, under/over, ambiguous and malformed transfers',()=>{
  for(const log of [[tokenLog(5_000_000n,'e'.repeat(40))],[tokenLog(5_000_000n,TRON_USDT_CONTRACT_HEX.slice(2),'f'.repeat(40))],
    [],[tokenLog(4_999_999n)],[tokenLog(5_000_001n)],[tokenLog(),tokenLog()],
    [{...tokenLog(),data:'bad'}],[{...tokenLog(),topics:[tokenLog().topics[0],'0'.repeat(64),tokenLog().topics[2]]}],[{...tokenLog(),topics:['0'.repeat(64),...tokenLog().topics.slice(1)]}]])
    assert.equal(verify(receipt({log})).ok,false);
});
test('public TXID cannot claim another account order or pre/late payment',()=>{
  assert.equal(verifySolidifiedUsdt(intent,'account-2',txid,receipt()).ok,false);
  assert.equal(verify(receipt({blockTimeStamp:999})).ok,false);
  assert.equal(verify(receipt({blockTimeStamp:2001})).ok,false);
});
/** Deterministic fixture ledger only (no credentials/funds/network). Simulates
 * atomic commit/unique txid; not a production persistence implementation. */
class FixtureLedger implements CryptoIntentStore {
  orders=new Map<string,CheckoutIntent>([[intent.orderId,intent]]);
  txids=new Map<string,VerifiedProof>(); owned=new Set<string>();
  async readForAccount(accountId:string,orderId:string){const o=this.orders.get(orderId); return o?.accountId===accountId?o:null;}
  async commitVerified(p:VerifiedProof):Promise<'granted'|'already_granted'|'conflict'|'review_required'>{
    const order=this.orders.get(p.orderId), prior=this.txids.get(p.txid);
    if(!order || order.accountId!==p.accountId || order.itemId!==p.itemId || order.amountUnits!==p.amountUnits ||
      order.recipientHex!==p.recipientHex || order.network!==p.network || order.tokenContractHex!==p.tokenContractHex) return 'conflict';
    if(prior) return prior.orderId===p.orderId&&prior.accountId===p.accountId?'already_granted':'conflict';
    if(this.owned.has(p.accountId+':'+p.itemId) || [...this.txids.values()].some(v=>v.orderId===p.orderId)) return 'review_required';
    this.txids.set(p.txid,p);this.owned.add(p.accountId+':'+p.itemId);return 'granted';
  }
}
test('fixture provider/ledger: repeated and concurrent requests grant exactly one, cross-account denied, global replay rejected',async()=>{
  const store=new FixtureLedger();let calls=0;const provider={async getSolidifiedReceipt(){calls++;return receipt();}};
  assert.deepEqual(await reconcileCryptoCheckout('account-2',intent.orderId,txid,provider,store),{state:'not_found'});assert.equal(calls,0);
  const both=await Promise.all([reconcileCryptoCheckout(intent.accountId,intent.orderId,txid.toUpperCase(),provider,store),
    reconcileCryptoCheckout(intent.accountId,intent.orderId,txid,provider,store)]);
  assert.deepEqual(both.map(v=>v.state).sort(),['already_granted','granted']);assert.equal(store.owned.size,1);
  // Intent allocator must never reuse an address; even a deliberately broken fixture cannot redeem same tx twice.
  const order2={...intent,orderId:'order-2',accountId:'account-2'};store.orders.set(order2.orderId,order2);
  assert.equal((await reconcileCryptoCheckout(order2.accountId,order2.orderId,txid,provider,store)).state,'conflict');
  assert.equal(store.owned.size,1);
  const badProvider={async getSolidifiedReceipt(){throw new Error('timeout');}};
  assert.deepEqual(await reconcileCryptoCheckout(intent.accountId,intent.orderId,txid,badProvider,store),{state:'unavailable'});
});
test('registered HTTP handlers always fail closed, never display address or verify a paid order',()=>{
  type Handler=(req:Request,res:Response)=>unknown;
  const handlers=new Map<string,Handler>(); const app={get:(p:string,h:Handler)=>handlers.set('GET '+p,h),post:(p:string,h:Handler)=>handlers.set('POST '+p,h)} as unknown as Pick<Express,'get'|'post'>;
  let status=200, body:unknown, cache='';const res={setHeader:(_k:string,v:string)=>{cache=v;},json:(v:unknown)=>{body=v;return res;},status:(v:number)=>{status=v;return res;}} as unknown as Response;
  registerDisabledCryptoCheckoutRoutes(app,()=>true);
  handlers.get('GET /api/crypto/status')!({} as Request,res);
  assert.deepEqual(body,{checkoutAvailable:false});assert.equal(cache,'no-store');
  handlers.get('POST /api/crypto/verify-tron')!({body:{txid,itemId:'ember-step',orderId:'forged'}} as unknown as Request,res);
  assert.equal(status,503);assert.equal((body as unknown as {verified:boolean}).verified,false);assert.match((body as unknown as {error:string}).error,/Do not send/);
  handlers.get('POST /api/crypto/verify-tron')!({body:{txid:'bad'}} as unknown as Request,res);assert.equal(status,400);
});
