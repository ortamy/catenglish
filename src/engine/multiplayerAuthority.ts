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
