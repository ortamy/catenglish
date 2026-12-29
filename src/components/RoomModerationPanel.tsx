import { useEffect,useState } from 'react';
import { LockKeyhole, ShieldCheck, X, Clock3 } from 'lucide-react';
import type { MultiplayerPlayerState, ClientToServerEvent } from '../types/multiplayer';
import type { RoomModerationAction } from '../engine/multiplayerAuthority.ts';
import { buildModerationCommand,isJailed,isRoomMuted,isVerifiedRoomAdmin } from '../engine/roomModerationClient';
import type {ModerationJournal} from '../engine/useModerationJournal';
import { useI18n } from '../context/I18nContext';

export function VerifiedAdminBadge({player}:{player:MultiplayerPlayerState|undefined|null}){
 if(!isVerifiedRoomAdmin(player))return null;
 return <span data-testid="verified-admin-badge" title="Server verified administrator" className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-400 text-[10px] font-bold"><ShieldCheck size={12}/>ADMIN</span>;
}
export function RoomModerationPanel({players,selfId,connected,journal,send}:{players:MultiplayerPlayerState[];selfId:string;connected:boolean;journal:ModerationJournal;send:(event:ClientToServerEvent)=>void}){
 const {locale}=useI18n();
 const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
 const [open,setOpen]=useState(false),[target,setTarget]=useState(''),[action,setAction]=useState<RoomModerationAction>('warn'),[reason,setReason]=useState(''),[duration,setDuration]=useState(60);
 const [clock,setClock]=useState(Date.now),[pending,setPending]=useState(false),[timedOut,setTimedOut]=useState(false),[sentAt,setSentAt]=useState(0);
 const self=connected?players.find(p=>p.playerId===selfId):undefined;
 const admin=isVerifiedRoomAdmin(self);
 const targets=players.filter(p=>p.playerId!==selfId&&!isVerifiedRoomAdmin(p)&&/^mp_[a-f0-9]{36}$/.test(p.playerId));
 const selected=targets.find(p=>p.playerId===target);
 const command=buildModerationCommand(self,players,target,action,reason,duration);
 const activeJail=isJailed(self,clock),activeMute=isRoomMuted(self,clock);
 const notice=journal.notice;
 const timedNotice=notice?.untilMs!==undefined&&notice.untilMs<=clock;
 const label=(a:RoomModerationAction)=>({warn:tr('Warn','Предупредить','Avisar'),kick:tr('Kick','Исключить','Expulsar'),mute:tr('Mute','Заглушить','Silenciar'),unmute:tr('Unmute','Разрешить чат','Restaurar chat'),jail:tr('Jail','Ограничить движение','Encerrar'),unjail:tr('Release','Освободить','Liberar')}[a]);
 const seconds=(until?:number)=>Math.max(0,Math.ceil(((until??0)-clock)/1000));
 useEffect(()=>{const id=window.setInterval(()=>setClock(Date.now()),250);return()=>window.clearInterval(id);},[]);
 useEffect(()=>{if(!admin){setOpen(false);setTarget('');setReason('');setPending(false);setTimedOut(false);journal.clearPrivate();}},[admin,journal.clearPrivate]);
 useEffect(()=>{setPending(false);setTimedOut(false);},[journal.revision]);
 useEffect(()=>{if(!pending)return;const id=window.setTimeout(()=>{setPending(false);setTimedOut(true);},10000);return()=>window.clearTimeout(id);},[pending]);
 function submit(e:React.FormEvent){e.preventDefault();if(!admin||!command||pending||Date.now()-sentAt<1000)return;setPending(true);setTimedOut(false);setSentAt(Date.now());send(command);}
 if(!admin&&!notice&&!activeJail&&!activeMute)return null;
 return <div data-testid="room-moderation-ui" className="pointer-events-auto absolute right-2 top-14 z-40 max-w-[calc(100%-1rem)] text-slate-900">
   {admin&&<button data-testid="moderation-panel-open" type="button" className="inline-flex items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 text-amber-900 px-3 h-9 font-bold text-xs shadow-lg" onClick={()=>setOpen(v=>!v)}><ShieldCheck size={15}/>ADMIN</button>}
   {open&&admin&&<section data-testid="moderation-panel" aria-label={tr('Room moderation','Модерация комнаты','Moderación')} className="mt-2 w-[330px] max-w-[calc(100vw-1rem)] max-h-[65vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl p-3 space-y-2">
      <div className="flex items-center justify-between"><h2 className="font-bold text-sm">{tr('Room moderation','Модерация комнаты','Moderación')}</h2><button type="button" aria-label="Close" onClick={()=>setOpen(false)} className="p-1"><X size={16}/></button></div>
      <p className="text-[11px] text-slate-600">{tr('This room / current connection. Temporary actions only; no account bans.','Только эта комната и текущее подключение. Не блокировка аккаунта.','Esta sala/conexión. Sin bloqueos de cuenta.')}</p>
      <form className="space-y-2" onSubmit={submit}>
       <label className="block text-xs font-semibold">{tr('Participant','Участник','Participante')}<select data-testid="moderation-target" className="block w-full border rounded-lg px-2 py-1.5" value={target} onChange={e=>setTarget(e.target.value)}><option value="">{tr('Choose','Выбрать','Elegir')}</option>{targets.map(p=><option key={p.playerId} value={p.playerId}>{p.nickname} · {p.tagSuffix}{isJailed(p,clock)?' 🔒':''}{isRoomMuted(p,clock)?' 🔇':''}</option>)}</select></label>
       {selected&&<small className="text-slate-600">{isJailed(selected,clock)?`Jail ${seconds(selected.jailUntilMs)}s `:''}{isRoomMuted(selected,clock)?`Mute ${seconds(selected.muteUntilMs)}s`:''}</small>}
       <label className="block text-xs font-semibold">{tr('Action','Действие','Acción')}<select data-testid="moderation-action" className="block w-full border rounded-lg px-2 py-1.5" value={action} onChange={e=>setAction(e.target.value as RoomModerationAction)}>{(['warn','kick','mute','unmute','jail','unjail'] as const).map(a=><option value={a} key={a}>{label(a)}</option>)}</select></label>
       {(action==='jail'||action==='mute')&&<label className="block text-xs font-semibold">{tr('Seconds','Секунды','Segundos')}<input data-testid="moderation-duration" type="number" min={5} max={300} value={duration} onChange={e=>setDuration(Number(e.target.value))} className="block w-full border rounded-lg px-2 py-1.5"/></label>}
       <label className="block text-xs font-semibold">{tr('Reason (private)','Причина (приватно)','Motivo (privado)')}<textarea data-testid="moderation-reason" maxLength={160} minLength={3} value={reason} onChange={e=>setReason(e.target.value)} className="block w-full border rounded-lg px-2 py-1.5" rows={2} required/></label>
       <button data-testid="moderation-submit" disabled={!command||pending||clock-sentAt<1000} className="w-full h-9 rounded-lg bg-amber-600 text-white font-semibold text-xs disabled:opacity-40" type="submit">{pending?tr('Pending','Ожидание','Pendiente'):label(action)}</button>
      </form>
      {journal.error&&<p data-testid="moderation-error" role="alert" className="text-xs text-red-700">{tr('Server refused the action','Сервер отклонил действие','El servidor rechazó la acción')}: {journal.error}</p>}
      {timedOut&&<p role="status" className="text-xs text-amber-800">{tr('No receipt. Check current room state before retrying.','Нет подтверждения. Проверьте состояние перед повтором.','Sin confirmación. Verifica antes de repetir.')}</p>}
      {journal.receipts.length>0&&<div data-testid="moderation-receipts" className="border-t pt-2 space-y-1"><strong className="text-xs">{tr('Private session log','Приватный журнал сессии','Registro privado')}</strong>{journal.receipts.map((r,i)=><div key={r.atMs+':'+i} className="text-[11px] bg-slate-50 rounded-lg p-2"><span className="font-semibold">{label(r.action)} · {r.targetPlayerId.slice(-6)}</span><div>{r.reason}</div>{r.untilMs&&<span><Clock3 size={11} className="inline"/> {r.untilMs>clock?`${seconds(r.untilMs)}s`:tr('Expired','Истекло','Expirado')}</span>}</div>)}</div>}
   </section>}
   {(notice||activeJail||activeMute)&&<div data-testid="moderation-notice" role="status" className="mt-2 w-[300px] max-w-[calc(100vw-1rem)] rounded-xl border border-amber-300 bg-amber-50 text-amber-950 p-3 shadow-lg text-xs">
    <strong className="flex items-center gap-1"><LockKeyhole size={14}/>{notice?label(notice.action):tr('Room restriction','Ограничение комнаты','Restricción')}</strong>{notice&&<p className="mt-1 break-words">{notice.reason}</p>}
    {notice?.action==='kick'?<p>{tr('Removed from this room. Automatic reconnect stopped.','Вы исключены из комнаты. Автоподключение остановлено.','Expulsado. Reconexión automática detenida.')}</p>:null}
    {activeJail&&<p data-testid="moderation-jailed">{tr('Movement restricted','Движение ограничено','Movimiento restringido')} · {seconds(self?.jailUntilMs)}s</p>}
    {activeMute&&<p data-testid="moderation-muted">{tr('Chat muted','Чат отключен','Chat silenciado')} · {seconds(self?.muteUntilMs)}s</p>}
    {timedNotice&&!activeJail&&!activeMute&&<p>{tr('Expired','Истекло','Expirado')}</p>}
   </div>}
 </div>;
}
