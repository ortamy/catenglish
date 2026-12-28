// Owner-only maintenance tool. Never expose this through HTTP or commit a backup.
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

export const TARGET = 'https://mluwgjadsvbzxtwoisia.supabase.co';
const KEYS = ['accounts','sessions','referralCodes','claimedSocialPosts','socialCooldownByActor','claimedCryptoPayments'];
const LIMIT = 16 * 1024 * 1024;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const assert = (p, msg) => { if (!p) throw new Error(msg); };
export function counts(p) { return Object.fromEntries(KEYS.map(k=>[k,Object.keys(p[k]).length])); }
export function inspect(raw) {
  assert(raw.byteLength <= LIMIT, 'Snapshot exceeds the supported size. Stop and plan a larger migration.');
  let p;
  try { p = JSON.parse(raw.toString('utf8')); } catch { throw new Error('Invalid JSON snapshot.'); }
  assert(object(p) && p.version === 3 && KEYS.every(k => object(p[k])), 'Expected complete version-3 account snapshot. No conversion or repair has been attempted.');
  for(const [key,a] of Object.entries(p.accounts)){
    assert(object(a)&&a.emailNormalized===key&&typeof a.playerId==='string'&&a.playerId.length>0&&object(a.progress),'Malformed account identity or progress.');
    assert(typeof a.saltHex==='string'&&/^[a-f0-9]{32}$/i.test(a.saltHex)&&typeof a.passcodeHashHex==='string'&&/^[a-f0-9]{128}$/i.test(a.passcodeHashHex),'Invalid legacy password hash or salt.');
  }
  for(const [key,s] of Object.entries(p.sessions)){
    assert(/^[a-f0-9]{64}$/i.test(key)&&object(s)&&s.tokenHashHex===key&&Object.hasOwn(p.accounts,s.emailNormalized)&&s.playerId===p.accounts[s.emailNormalized].playerId&&Number.isSafeInteger(s.expiresAt),'Malformed session or missing account.');
  }
  const stack=[p];
  while(stack.length){
    const v=stack.pop();
    if(typeof v==='number')assert(Number.isFinite(v)&&(!Number.isInteger(v)||Number.isSafeInteger(v)),'Unsafe numeric value; exact round-trip is not proven.');
    else if(v&&typeof v==='object')stack.push(...Object.values(v));
  }
  return {payload:p,sha256:createHash('sha256').update(raw).digest('hex'),counts:counts(p)};
}
export function makeRpc({url, key, fetcher=fetch}) {
  assert(url===TARGET,'Refusing any project other than the verified dedicated CatEnglish project.');
  assert(typeof key==='string'&&key.length>0,'Missing server-only service key.');
  let legacy=false;
  if(!key.startsWith('sb_secret_')){
    try{legacy=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='service_role'}catch{}
    assert(legacy,'Expected server-only secret key, not anonymous or publishable key.');
  }
  return async (name,body={})=>{
    assert(['catenglish_account_store_read','catenglish_account_store_write'].includes(name),'Unexpected RPC.');
    const headers={apikey:key,'Content-Type':'application/json'};
    if(legacy)headers.Authorization='Bearer '+key;
    const r=await fetcher(url+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(30000),redirect:'error'});
    assert(r.ok,'RPC failed: HTTP '+r.status+'. No response body printed.');
    try{return await r.json()}catch{throw new Error('Invalid RPC response.')}
  }
}
export async function transfer(source,rpc,{apply=false,expectedHash,expectedAccounts}={}){
  const read=async()=>{
    const r=await rpc('catenglish_account_store_read');
    assert(object(r)&&Number.isSafeInteger(r.revision)&&r.revision>=0&&object(r.payload)&&r.payload.version===3&&KEYS.every(k=>object(r.payload[k])),'Invalid destination snapshot.');
    return r;
  };
  const before=await read();
  const same=isDeepStrictEqual(source.payload,before.payload);
  if(same&&before.revision>0)return {status:'already-exact',revision:before.revision,counts:source.counts};
  const pristine=before.revision===0&&Object.values(counts(before.payload)).every(n=>n===0)&&Object.keys(before.payload).every(k=>k==='version'||KEYS.includes(k));
  assert(pristine,'Destination is not pristine. Refusing overwrite or merge.');
  assert(source.counts.accounts>0,'Source has no accounts. Wrong/empty instance is possible; investigate before migration.');
  if(!apply)return {status:'dry-run-only',revision:before.revision,counts:source.counts};
  assert(expectedHash===source.sha256&&expectedAccounts===source.counts.accounts,'Explicitly confirm SHA-256 and independently checked source account count.');
  let outcome;
  try{outcome=await rpc('catenglish_account_store_write',{p_expected_revision:0,p_payload:source.payload})}
  catch{
    // Unknown commit: inspect once, never automatically replay a write.
    let after;
    try{after=await read()}catch{throw new Error('Unknown write outcome. Stop; verify database before retry.')}
    if(after.revision===1&&isDeepStrictEqual(source.payload,after.payload))return {status:'verified-after-uncertain-write',revision:1,counts:source.counts};
    throw new Error('Unknown write outcome; source backup retained. Stop and investigate.');
  }
  assert(outcome===true,'CAS write rejected. No automatic retry.');
  const after=await read();
  assert(after.revision===1&&isDeepStrictEqual(source.payload,after.payload),'Post-write verification failed. Do not switch production.');
  return {status:'verified-import',revision:after.revision,counts:source.counts};
}
async function main(){
  const [mode,file,sha,accountCount]=process.argv.slice(2);
  assert(['inspect','dry-run','apply'].includes(mode)&&file,'Usage: node scripts/import-legacy-accounts.mjs inspect|dry-run|apply <private accounts.json> [sha256 accountCount]');
  const st=statSync(file);
  assert(st.isFile()&&st.size<=LIMIT,'Expected bounded regular snapshot file.');
  if(process.platform!=='win32')assert((st.mode&0o077)===0,'Restrict snapshot permissions to owner (chmod 600).');
  const source=inspect(readFileSync(file));
  console.log(JSON.stringify({source:{sha256:source.sha256,counts:source.counts}},null,2));
  if(mode==='inspect')return;
  const rpc=makeRpc({url:process.env.CATENGLISH_SUPABASE_URL,key:process.env.CATENGLISH_SUPABASE_SERVICE_ROLE_KEY});
  const result=await transfer(source,rpc,{apply:mode==='apply',expectedHash:sha,expectedAccounts:Number(accountCount)});
  console.log(JSON.stringify(result,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(e=>{console.error('Migration stopped: '+(e instanceof Error?e.message:'Unknown failure'));process.exitCode=1});
}
