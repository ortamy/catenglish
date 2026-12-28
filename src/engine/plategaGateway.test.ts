import test from 'node:test';
import assert from 'node:assert/strict';
import { authenticCallback, PlategaGateway, readPlategaConfig, reconcilePlatega, safePaymentUrl } from './plategaGateway.ts';
import { PLATEGA_TARIFFS } from './plategaEngine.ts';
import type { SupabaseAccountPersistenceAdapter } from './accountPersistenceAdapter.ts';

const merchantId='12345678-1234-4123-8123-123456789012';
const orderId='22345678-1234-4123-8123-123456789012';
const providerId='32345678-1234-4123-8123-123456789012';
const env={PLATEGA_MERCHANT_APPROVED:'true',PLATEGA_MERCHANT_ID:merchantId,PLATEGA_SECRET:'mock-only',APP_URL:'https://cat-english.ai.studio'};
const cfg=readPlategaConfig(env)!;
const confirmed={id:providerId,payload:orderId,merchantId,paymentDetails:{amount:149,currency:'RUB'},status:'CONFIRMED'};
const respond=(body:unknown)=>new Response(JSON.stringify(body),{headers:{'Content-Type':'application/json'}});
test('credentials never activate checkout without merchant approval; reconciliation config remains usable while sales paused',()=>{
  assert.equal(readPlategaConfig({}),null);
  assert.equal(readPlategaConfig({...env,PLATEGA_MERCHANT_APPROVED:'false'}),null);
  assert.equal(readPlategaConfig({...env,APP_URL:'https://localhost'}),null);
  assert.equal(readPlategaConfig({...env,APP_URL:'https://unrelated.example.com'}),null);
  assert.ok(cfg);
  assert.equal(authenticCallback({'x-merchantid':merchantId,'x-secret':'mock-only'},cfg),true);
  assert.equal(authenticCallback({'x-merchantid':merchantId,'x-secret':'wrong'},cfg),false);
  assert.equal(authenticCallback({'x-secret':'mock-only'},cfg),false);
});
test('hosted payment request contains authoritative amount and buyer email, redirects only to HTTPS',async()=>{
  const gateway=new PlategaGateway(cfg,async(url,options)=>{
    assert.equal(url,'https://api.payplatform.cc/v2/transaction/process');
    assert.equal(options?.method,'POST');
    assert.equal(options?.redirect,'error');
    const headers=new Headers(options?.headers);
    assert.equal(headers.get('X-MerchantId'),merchantId);
    assert.equal(headers.get('X-Secret'),'mock-only');
    const body=JSON.parse(String(options?.body));
    assert.deepEqual(body.paymentDetails,{amount:149,currency:'RUB'});
    assert.equal(body.metadata.user_email,'learner@example.com');
    assert.equal(body.payload,orderId);
    assert.match(body.return,/tariffs=1.*order=/);
    return respond({transactionId:providerId,status:'PENDING',url:'https://checkout.example.com/pay'});
  });
  assert.deepEqual(await gateway.create(orderId,PLATEGA_TARIFFS[0],'learner@example.com'),{providerId,paymentUrl:'https://checkout.example.com/pay'});
  for(const value of ['http://checkout.example.com','https://127.0.0.1','https://user:pw@checkout.example.com','https://host.internal','javascript:alert(1)']) assert.throws(()=>safePaymentUrl(value));
});
test('GET verification rejects wrong provider, currency, merchant and unrecognized statuses',async()=>{
  for(const bad of [{id:orderId},{payload:'bad'},{merchantId:orderId},{paymentDetails:{amount:149,currency:'USD'}},{status:'UNKNOWN'}]){
    const gateway=new PlategaGateway(cfg,async()=>respond({...confirmed,...bad}));
    await assert.rejects(gateway.verify(providerId));
  }
});
test('reconciliation verifies before durable commit and rejects cross-order callbacks',async()=>{
  const applied:unknown[]=[];
  const adapter={plategaApply:async(...args:unknown[])=>{applied.push(args);return {granted:true}}} as unknown as SupabaseAccountPersistenceAdapter;
  const gateway=new PlategaGateway(cfg,async(url)=>{
    assert.equal(url,'https://api.payplatform.cc/transaction/'+providerId);
    return respond(confirmed);
  });
  await assert.rejects(reconcilePlatega(adapter,gateway,providerId,merchantId));
  assert.equal(applied.length,0);
  assert.deepEqual(await reconcilePlatega(adapter,gateway,providerId,orderId,'refund:first'),{granted:true});
  await reconcilePlatega(adapter,gateway,providerId,orderId,'refund:second');
  assert.notDeepEqual(applied[0],applied[1]);
});
