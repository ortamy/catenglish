import {OWNER_ARCHITECT_ID} from './ownerArchitect.ts';
import type { MultiplayerPlayerState, ServerToClientEvent, ClientToServerEvent } from '../types/multiplayer';
import type { RoomModerationAction } from './multiplayerAuthority.ts';
export type ModerationStateEvent = Extract<ServerToClientEvent,{type:'moderation:state'}>;
export type ModerationReceipt = Extract<ServerToClientEvent,{type:'moderation:applied'}>;
export type ModerationNotice = Extract<ServerToClientEvent,{type:'moderation:notice'}>;
export type ModerationError = Extract<ServerToClientEvent,{type:'moderation:error'}>['code'];

export function isJailed(player:MultiplayerPlayerState|undefined|null, now=Date.now()):boolean {
  return (player?.jailUntilMs??0)>now;
}
export function isRoomMuted(player:MultiplayerPlayerState|undefined|null, now=Date.now()):boolean {
  return (player?.muteUntilMs??0)>now;
}
export function isVerifiedRoomAdmin(player:MultiplayerPlayerState|undefined|null):boolean {
  return player?.isVerifiedAdmin===true && /^mp_[a-f0-9]{36}$/.test(player.playerId);
}
export function applyModerationState(players:MultiplayerPlayerState[],event:ModerationStateEvent):MultiplayerPlayerState[]{
  return players.map(p=>p.playerId!==event.playerId?p:event.effect==='jail'
    ? {...p,jailUntilMs:event.untilMs??undefined,...(event.untilMs!==null&&event.anchor?{pos:{...event.anchor},action:'idle' as const}: {})}
    : {...p,muteUntilMs:event.untilMs??undefined});
}
export function maySendRoomEvent(player:MultiplayerPlayerState|undefined|null,event:ClientToServerEvent,now=Date.now()):boolean{
  if(event.type==='moderation:apply'||event.type==='ban:list'||event.type==='ban:apply'||event.type==='ban:revoke')return isVerifiedRoomAdmin(player);
  if(event.type==='room:leave'||event.type==='room:join')return true;
  if(isRoomMuted(player,now)&&['chat:send','player:emote','social:interact','topic:nudge_ai'].includes(event.type))return false;
  if(isJailed(player,now)&&!['chat:send','chat:report','player:appearance'].includes(event.type))return false;
  return true;
}
export function buildModerationCommand(self:MultiplayerPlayerState|undefined,players:MultiplayerPlayerState[],targetId:string,action:RoomModerationAction,reason:string,durationSeconds:number):Extract<ClientToServerEvent,{type:'moderation:apply'}>|null{
  if(!isVerifiedRoomAdmin(self)||!self||targetId===self.playerId)return null;
  const target=players.find(p=>p.playerId===targetId);
  if(!target||isVerifiedRoomAdmin(target)||!/^mp_[a-f0-9]{36}$/.test(targetId))return null;
  const text=reason.trim();
  if(text.length<3||reason.length>160||/[\x00-\x1f\x7f]/.test(reason))return null;
  if(!['warn','kick','jail','unjail','mute','unmute'].includes(action))return null;
  const timed=action==='jail'||action==='mute';
  if(timed&&(!Number.isInteger(durationSeconds)||durationSeconds<5||durationSeconds>300))return null;
  return {type:'moderation:apply',targetPlayerId:targetId,action,reason:text,...(timed?{durationSeconds}:{})};
}

export function visibleRoomOutfits(player:MultiplayerPlayerState|undefined|null):MultiplayerPlayerState['equippedOutfits']{
  return player?.equippedOutfits.filter(id=>id!==OWNER_ARCHITECT_ID || isVerifiedRoomAdmin(player))??[];
}
