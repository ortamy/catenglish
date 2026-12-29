import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyModerationState,buildModerationCommand,isJailed,isRoomMuted,isVerifiedRoomAdmin,maySendRoomEvent,visibleRoomOutfits} from './roomModerationClient.ts';
import type {MultiplayerPlayerState} from '../types/multiplayer';
const ownerId='mp_'+'a'.repeat(36),guestId='mp_'+'b'.repeat(36),otherId='mp_'+'c'.repeat(36);
const player=(playerId:string,isVerifiedAdmin=false):MultiplayerPlayerState=>({playerId,isVerifiedAdmin,nickname:'Fixture',tagSuffix:'TEST',catPersona:'classic',equippedOutfits:[],professorAccessories:false,pos:{x:1,y:0,z:2},yaw:0,action:'walk',emoteUntilMs:0,score:0,joinedAt:1});
test('only fresh server presence admin may construct scoped actions; no guest, self, admin, bot, invalid duration/reason',()=>{
 const admin=player(ownerId,true),guest=player(guestId),otherAdmin=player(otherId,true),bot=player('local-ai-bot',true),players=[admin,guest,otherAdmin,bot];
 assert.equal(isVerifiedRoomAdmin(bot),false);
 assert.equal(buildModerationCommand(guest,players,ownerId,'warn','Please pause',60),null);
 assert.equal(buildModerationCommand(admin,players,ownerId,'warn','Please pause',60),null);
 assert.equal(buildModerationCommand(admin,players,otherId,'warn','Please pause',60),null);
 assert.equal(buildModerationCommand(admin,players,bot.playerId,'warn','Please pause',60),null);
 assert.equal(buildModerationCommand(admin,players,guestId,'jail','x',60),null);
 assert.equal(buildModerationCommand(admin,players,guestId,'jail','Please pause',301),null);
 assert.deepEqual(buildModerationCommand(admin,players,guestId,'jail','Please pause',5),{type:'moderation:apply',targetPlayerId:guestId,action:'jail',reason:'Please pause',durationSeconds:5});
});
test('server jail anchor replaces player position; expiry and explicit release allow movement, chat stays distinct',()=>{
 const guest=player(guestId),admin=player(ownerId,true);
 const jailed=applyModerationState([guest,admin],{type:'moderation:state',playerId:guestId,effect:'jail',untilMs:5000,anchor:{x:12,y:2,z:8}})[0];
 assert.deepEqual(jailed.pos,{x:12,y:2,z:8});assert.equal(jailed.action,'idle');assert.equal(isJailed(jailed,4999),true);
 assert.equal(maySendRoomEvent(jailed,{type:'player:move',pos:guest.pos,yaw:0,action:'walk'},4999),false);
 assert.equal(maySendRoomEvent(jailed,{type:'chat:send',text:'Hello'},4999),true);
 assert.equal(maySendRoomEvent(jailed,{type:'room:leave'},4999),true);
 assert.equal(isJailed(jailed,5000),false);
 const muted=applyModerationState([jailed],{type:'moderation:state',playerId:guestId,effect:'mute',untilMs:6000})[0];
 assert.equal(isRoomMuted(muted,5000),true);assert.equal(maySendRoomEvent(muted,{type:'chat:send',text:'Hello'},5000),false);
 const released=applyModerationState([muted],{type:'moderation:state',playerId:guestId,effect:'jail',untilMs:null})[0];
 assert.equal(isJailed(released,100),false);assert.deepEqual(guest.pos,{x:1,y:0,z:2});assert.equal(isRoomMuted(released,100),true);
});

test('exclusive outfit only renders from verified server owner, never forged guest or local demo',()=>{
 const admin={...player(ownerId,true),equippedOutfits:['owner-architect' as const]};
 assert.deepEqual(visibleRoomOutfits(admin),['owner-architect']);
 assert.deepEqual(visibleRoomOutfits({...admin,isVerifiedAdmin:false}),[]);
 assert.deepEqual(visibleRoomOutfits({...admin,playerId:'local-bot'}),[]);
});
