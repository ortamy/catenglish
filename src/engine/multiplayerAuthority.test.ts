import test from 'node:test';
import assert from 'node:assert/strict';
import { createSocketPlayerId, hashSameOriginSession, parseRoomModeration, verifyRoomAdmin } from './multiplayerAuthority.ts';
import { MultiplayerRoomManager } from './multiplayerRoomManager.ts';
import type { ClientToServerEvent } from '../types/multiplayer.ts';

const fakeCookie = () => 'only-a-local-test-cookie';
test('same-origin role proof never trusts origin-less, cross-origin or cross-scheme cookies', async () => {
  const h = { host:'cat.example.invalid', origin:'https://cat.example.invalid', cookie:'fixture' };
  const hash = hashSameOriginSession(h, fakeCookie, 'https:');
  assert.match(hash!, /^[a-f0-9]{64}$/);
  assert.ok(hash !== fakeCookie());
  for (const origin of ['https://other.invalid','http://cat.example.invalid','null','','https://cat.example.invalid/path']) {
    assert.equal(hashSameOriginSession({...h, origin}, fakeCookie, 'https:'), null);
  }
  assert.equal(await verifyRoomAdmin(null, async () => { throw Error('unexpected'); }), false);
  assert.equal(await verifyRoomAdmin(hash, async () => true), true);
  assert.equal(await verifyRoomAdmin(hash, async () => false), false);
  assert.equal(await verifyRoomAdmin(hash, async () => { throw Error('offline'); }), false);
});
test('server-issued presence IDs are independent, no forged moderation role from payload', () => {
  const ids = new Set(Array.from({length:1000}, createSocketPlayerId));
  assert.equal(ids.size, 1000);
  const manager = new MultiplayerRoomManager();
  const base = { type:'room:join', roomId:'security-room', nickname:'Fixture', catPersona:'classic', equippedOutfits:[], professorAccessories:false } as const;
  const id = createSocketPlayerId();
  const joined = manager.joinRoom({...base, equippedOutfits:[], playerId:id, isVerifiedAdmin:true } as unknown as Extract<ClientToServerEvent,{type:'room:join'}>);
  assert.ok(joined.ok);
  assert.equal(joined.welcome.players.find(x=>x.playerId===id)?.isVerifiedAdmin, false);
  const adminId = createSocketPlayerId();
  const admin = manager.joinRoom({...base, equippedOutfits:[], playerId:adminId}, Date.now(), true);
  assert.ok(admin.ok);
  assert.equal(admin.welcome.players.find(x=>x.playerId===adminId)?.isVerifiedAdmin, true);
  const changed = manager.handleUpdateAppearance('security-room',id,{type:'player:appearance',nickname:'ForgedAdmin',equippedOutfits:[],catPersona:'classic',professorAccessories:false,isVerifiedAdmin:true} as Extract<ClientToServerEvent,{type:'player:appearance'}>);
  assert.equal(changed?.player.isVerifiedAdmin, false);
  assert.equal(manager.setVerifiedAdmin('security-room',adminId,false)?.player.isVerifiedAdmin,false);
});
test('moderation payload rejects account IDs, arbitrary actions, invalid durations and empty reasons', () => {
  const targetPlayerId = createSocketPlayerId();
  const request = {type:'moderation:apply',action:'jail',targetPlayerId,reason:'Fixture reason'};
  assert.equal(parseRoomModeration(request)?.durationSeconds,60);
  assert.equal(parseRoomModeration({...request,durationSeconds:300})?.durationSeconds,300);
  for (const durationSeconds of [0,4,Infinity,301,-1,2.5,'60']) assert.equal(parseRoomModeration({...request,durationSeconds}),null);
  for (const candidate of [{...request,action:'ban'}, {...request,reason:' '}, {...request,targetPlayerId:'account@example.invalid'}, {...request,reason:'\u0000demo'}]) assert.equal(parseRoomModeration(candidate),null);
});
test('jail movement remains server anchored; expiry and explicit release restore motion', () => {
  const rm = new MultiplayerRoomManager();
  const playerId = createSocketPlayerId();
  const joined = rm.joinRoom({type:'room:join',roomId:'jail-room',playerId,nickname:'Cat',catPersona:'classic',equippedOutfits:[],professorAccessories:false}, 100);
  assert.ok(joined.ok);
  const start=joined.welcome.players.find(p=>p.playerId===playerId)!.pos;
  rm.setModerationEffect('jail-room',playerId,'jail',10000);
  const moved=rm.handleMove('jail-room',playerId,{type:'player:move',pos:{x:start.x+0.5,y:start.y,z:start.z+0.5},yaw:1,action:'walk'},1000);
  assert.deepEqual(moved?.pos,start);
  rm.setModerationEffect('jail-room',playerId,'jail',null);
  assert.notDeepEqual(rm.handleMove('jail-room',playerId,{type:'player:move',pos:{x:start.x+0.5,y:start.y,z:start.z+0.5},yaw:1,action:'walk'},2000)?.pos,start);
});

test('exclusive architect appearance requires server role AND verified saved fitting, stripped on revocation',()=>{
 const manager=new MultiplayerRoomManager(),id=createSocketPlayerId(),guestId=createSocketPlayerId();
 const payload={type:'room:join',roomId:'architect-fixture',playerId:id,nickname:'Cat',catPersona:'classic',equippedOutfits:['owner-architect'],professorAccessories:false} as Extract<ClientToServerEvent,{type:'room:join'}>;
 const owner=manager.joinRoom(payload,Date.now(),true,true);assert.ok(owner.ok);assert.deepEqual(owner.welcome.players.find(p=>p.playerId===id)?.equippedOutfits,['owner-architect']);
 const guest=manager.joinRoom({...payload,playerId:guestId},Date.now(),false,true);assert.ok(guest.ok);assert.deepEqual(guest.welcome.players.find(p=>p.playerId===guestId)?.equippedOutfits,[]);
 assert.deepEqual(manager.handleUpdateAppearance('architect-fixture',id,{...payload,type:'player:appearance'},false)?.player.equippedOutfits,[]);
 manager.handleUpdateAppearance('architect-fixture',id,{...payload,type:'player:appearance'},true);
 assert.deepEqual(manager.setVerifiedAdmin('architect-fixture',id,false)?.player.equippedOutfits,[]);
});

test('account ban request requires exact server presence and explicit finite or permanent choice',async()=>{
 const {parseAccountBan,parseMultiplayerStatus}=await import('./multiplayerAuthority.ts');
 const input={type:'ban:apply',targetPlayerId:'mp_'+'a'.repeat(36),reason:'Synthetic reason',permanent:true};
 assert.deepEqual(parseAccountBan(input),input);
 assert.equal(parseAccountBan({...input,permanent:undefined}),null);
 assert.equal(parseAccountBan({...input,durationSeconds:60}),null);
 assert.equal(parseAccountBan({...input,targetPlayerId:'caller-selected-account'}),null);
 assert.equal(parseAccountBan({...input,reason:'\u0000bad'}),null);
 assert.equal(parseAccountBan({...input,permanent:false,durationSeconds:59}),null);
 assert.equal(parseAccountBan({...input,permanent:false,durationSeconds:2592001}),null);
 assert.deepEqual(parseAccountBan({...input,permanent:false,durationSeconds:60}),{...input,permanent:false,durationSeconds:60});
 assert.equal(parseAccountBan({type:'ban:revoke',banId:'fake',reason:'Release'}),null);
 assert.throws(()=>parseMultiplayerStatus({accountId:null,admin:true,ban:null}));
 assert.throws(()=>parseMultiplayerStatus({accountId:'fake',admin:false,ban:null}));
 assert.throws(()=>parseMultiplayerStatus({accountId:null,admin:false,ban:{reason:'fake',untilMs:null}}));
 assert.deepEqual(parseMultiplayerStatus({accountId:null,admin:false,ban:null}),{accountId:null,admin:false,ban:null});
});
