// Only this server-only module may derive a multiplayer privilege.
import crypto from 'node:crypto';

export const ADMIN_REFRESH_MS = 10_000;
export const ROOM_MODERATION_MAX_MS = 5 * 60_000;
export type RoomModerationAction = 'warn' | 'mute' | 'unmute' | 'jail' | 'unjail' | 'kick';
export type RoomModerationRequest = { type: 'moderation:apply'; action: RoomModerationAction; targetPlayerId: string; reason: string; durationSeconds?: number };

// Public player IDs are ephemeral presence IDs, not account IDs or caller-selected IDs.
export function createSocketPlayerId(): string {
  return 'mp_' + crypto.randomBytes(18).toString('hex');
}
export function hashSameOriginSession(headers: {origin?: string; host?: string; cookie?: string}, parseCookie: (cookie: string | undefined, name: string) => string, expectedProtocol: 'http:' | 'https:'): string | null {
  try {
    const origin = new URL(headers.origin ?? '');
    if (!headers.host || origin.protocol !== expectedProtocol ||
      origin.host.toLowerCase() !== headers.host.toLowerCase() || origin.origin !== headers.origin) return null;
    const token = parseCookie(headers.cookie, 'catenglish_session');
    if (typeof token !== 'string' || token.length < 16 || token.length > 512) return null;
    return crypto.createHash('sha256').update(token).digest('hex');
  } catch { return null; }
}
export async function verifyRoomAdmin(hash: string | null, verify: (hash: string) => Promise<boolean>): Promise<boolean> {
  if (!hash || !/^[a-f0-9]{64}$/.test(hash)) return false;
  try { return await verify(hash) === true; } catch { return false; }
}
export function parseRoomModeration(raw: unknown): RoomModerationRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const x = raw as Record<string, unknown>;
  if (x.type !== 'moderation:apply' || !['warn','mute','unmute','jail','unjail','kick'].includes(String(x.action)) ||
    typeof x.targetPlayerId !== 'string' || !/^mp_[a-f0-9]{36}$/.test(x.targetPlayerId) ||
    typeof x.reason !== 'string' || x.reason.trim().length < 3 || x.reason.length > 160 || /[\x00-\x1f\x7f]/.test(x.reason)) return null;
  const timed = x.action === 'mute' || x.action === 'jail';
  const duration = timed ? x.durationSeconds ?? 60 : undefined;
  if (timed && (typeof duration !== 'number' || !Number.isInteger(duration) || duration < 5 || duration * 1000 > ROOM_MODERATION_MAX_MS)) return null;
  return { type:'moderation:apply', action: x.action as RoomModerationAction, targetPlayerId: x.targetPlayerId, reason: x.reason.trim(), durationSeconds: duration as number | undefined };
}

export type AccountBanRequest =
 | {type:'ban:list'}
 | {type:'ban:apply';targetPlayerId:string;reason:string;durationSeconds?:number;permanent:boolean}
 | {type:'ban:revoke';banId:string;reason:string};
export const isBanId=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x);
export function parseAccountBan(raw:unknown):AccountBanRequest|null{
 if(!raw||typeof raw!=='object')return null;
 const x=raw as Record<string,unknown>;
 if(x.type==='ban:list')return {type:'ban:list'};
 if(typeof x.reason!=='string'||x.reason.trim().length<3||x.reason.length>160||/[\x00-\x1f\x7f]/.test(x.reason))return null;
 const reason=x.reason.trim();
 if(x.type==='ban:revoke')return isBanId(x.banId)?{type:'ban:revoke',banId:x.banId,reason}:null;
 if(x.type!=='ban:apply'||typeof x.targetPlayerId!=='string'||!/^mp_[a-f0-9]{36}$/.test(x.targetPlayerId)||typeof x.permanent!=='boolean')return null;
 if(x.permanent)return x.durationSeconds===undefined?{type:'ban:apply',targetPlayerId:x.targetPlayerId,reason,permanent:true}:null;
 if(typeof x.durationSeconds!=='number'||!Number.isInteger(x.durationSeconds)||x.durationSeconds<60||x.durationSeconds>2592000)return null;
 return {type:'ban:apply',targetPlayerId:x.targetPlayerId,reason,permanent:false,durationSeconds:x.durationSeconds};
}
export type AccountBanInfo={reason:string;untilMs:number|null};
export type AccountBanListItem=AccountBanInfo&{banId:string;nickname:string;atMs:number};
export function parseMultiplayerStatus(raw:unknown):{accountId:string|null;admin:boolean;ban:AccountBanInfo|null}{
 if(!raw||typeof raw!=='object')throw new Error('status unavailable');
 const x=raw as Record<string,unknown>;
 const isExpiry=(v:unknown)=>v===null||(typeof v==='number'&&Number.isFinite(v));
 if((x.accountId!==null&&!isBanId(x.accountId))||typeof x.admin!=='boolean'||(x.admin&&x.accountId===null))throw new Error('invalid identity status');
 let ban:AccountBanInfo|null=null;
 if(x.ban!==null){
   const b=x.ban as Partial<AccountBanInfo>|null;
   if(!x.accountId||x.admin||!b||typeof b.reason!=='string'||b.reason.length>160||!isExpiry(b.untilMs))throw new Error('invalid ban status');
   ban={reason:b.reason,untilMs:b.untilMs as number|null};
 }
 return {accountId:x.accountId as string|null,admin:x.admin,ban};
}
