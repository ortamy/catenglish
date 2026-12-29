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
 if(!admin&&!notice&&!activeJail&&!activeMute&&!journal.banNotice)return null;
 return <div data-testid="room-moderation-ui" className="pointer-events-auto absolute right-2 top-14 z-40 max-w-[calc(100%-1rem)] text-slate-900">
   {admin&&<button data-testid="moderation-panel-open" type="button" className="inline-flex items-center gap-1 rounded-xl border border-amber-400 bg-amber-50 text-amber-900 px-3 h-9 font-bold text-xs shadow-lg" onClick={()=>setOpen(v=>!v)}><ShieldCheck size={15}/>ADMIN</button>}
   {open&&admin&&<section data-testid="moderation-panel" aria-label={tr('Room moderation','Модерация комнаты','Moderación')} className="mt-2 w-[330px] max-w-[calc(100vw-1rem)] max-h-[65vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl p-3 space-y-2">
      <div className="flex items-center justify-between"><h2 className="font-bold text-sm">{tr('Room moderation','Модерация комнаты','Moderación')}</h2><button type="button" aria-label="Close" onClick={()=>setOpen(false)} className="p-1"><X size={16}/></button></div>
      <p className="text-[11px] text-slate-600">{tr('Room actions affect only this connection. Account bans below apply to signed-in multiplayer only.','Действия комнаты касаются подключения. Блокировки ниже — только для сетевой игры аккаунта.','Acciones de sala para esta conexión. Los bloqueos solo afectan al multijugador de la cuenta.')}</p>
      <form className="space-y-2" onSubmit={submit}>
       <label className="block text-xs font-semibold">{tr('Participant','Участник','Participante')}<select data-testid="moderation-target" className="block w-full border rounded-lg px-2 py-1.5" value={target} onChange={e=>setTarget(e.target.value)}><option value="">{tr('Choose','Выбрать','Elegir')}</option>{targets.map(p=><option key={p.playerId} value={p.playerId}>{p.nickname} · {p.tagSuffix}{isJailed(p,clock)?' 🔒':''}{isRoomMuted(p,clock)?' 🔇':''}</option>)}</select></label>
       {selected&&<small className="text-slate-600">{isJailed(selected,clock)?`Jail ${seconds(selected.jailUntilMs)}s `:''}{isRoomMuted(selected,clock)?`Mute ${seconds(selected.muteUntilMs)}s`:''}</small>}
       <label className="block text-xs font-semibold">{tr('Action','Действие','Acción')}<select data-testid="moderation-action" className="block w-full border rounded-lg px-2 py-1.5" value={action} onChange={e=>setAction(e.target.value as RoomModerationAction)}>{(['warn','kick','mute','unmute','jail','unjail'] as const).map(a=><option value={a} key={a}>{label(a)}</option>)}</select></label>
       {(action==='jail'||action==='mute')&&<label className="block text-xs font-semibold">{tr('Seconds','Секунды','Segundos')}<input data-testid="moderation-duration" type="number" min={5} max={300} value={duration} onChange={e=>setDuration(Number(e.target.value))} className="block w-full border rounded-lg px-2 py-1.5"/></label>}
       <label className="block text-xs font-semibold">{tr('Reason (private)','Причина (приватно)','Motivo (privado)')}<textarea data-testid="moderation-reason" maxLength={160} minLength={3} value={reason} onChange={e=>setReason(e.target.value)} className="block w-full border rounded-lg px-2 py-1.5" rows={2} required/></label>
       <button data-testid="moderation-submit" disabled={!command||pending||clock-sentAt<1000} className="w-full h-9 rounded-lg bg-amber-600 text-white font-semibold text-xs disabled:opacity-40" type="submit">{pending?tr('Pending','Ожидание','Pendiente'):label(action)}</button>
      </form>
      <AccountBanControls targets={targets} journal={journal} send={send}/>
      {journal.error&&<p data-testid="moderation-error" role="alert" className="text-xs text-red-700">{tr('Server refused the action','Сервер отклонил действие','El servidor rechazó la acción')}: {journal.error}</p>}
      {timedOut&&<p role="status" className="text-xs text-amber-800">{tr('No receipt. Check current room state before retrying.','Нет подтверждения. Проверьте состояние перед повтором.','Sin confirmación. Verifica antes de repetir.')}</p>}
      {journal.receipts.length>0&&<div data-testid="moderation-receipts" className="border-t pt-2 space-y-1"><strong className="text-xs">{tr('Private session log','Приватный журнал сессии','Registro privado')}</strong>{journal.receipts.map((r,i)=><div key={r.atMs+':'+i} className="text-[11px] bg-slate-50 rounded-lg p-2"><span className="font-semibold">{label(r.action)} · {r.targetPlayerId.slice(-6)}</span><div>{r.reason}</div>{r.untilMs&&<span><Clock3 size={11} className="inline"/> {r.untilMs>clock?`${seconds(r.untilMs)}s`:tr('Expired','Истекло','Expirado')}</span>}</div>)}</div>}
   </section>}
   {journal.banNotice&&<div data-testid="account-ban-notice" role="alert" className="mt-2 w-[300px] max-w-[calc(100vw-1rem)] rounded-xl border border-red-300 bg-red-50 text-red-950 p-3 shadow-lg text-xs">
     <strong>{tr('Multiplayer account restricted','Доступ аккаунта к сетевой игре ограничен','Cuenta restringida en multijugador')}</strong>
     <p className="break-words my-1">{journal.banNotice.reason}</p><p>{journal.banNotice.untilMs===null?tr('Permanent until revoked','Бессрочно, до отмены','Permanente hasta revocación'):new Date(journal.banNotice.untilMs).toLocaleString(locale)}</p>
     <p>{tr('Learning remains available.','Обучение остаётся доступно.','Puedes seguir aprendiendo.')}</p>
   </div>}
   {(notice||activeJail||activeMute)&&<div data-testid="moderation-notice" role="status" className="mt-2 w-[300px] max-w-[calc(100vw-1rem)] rounded-xl border border-amber-300 bg-amber-50 text-amber-950 p-3 shadow-lg text-xs">
    <strong className="flex items-center gap-1"><LockKeyhole size={14}/>{notice?label(notice.action):tr('Room restriction','Ограничение комнаты','Restricción')}</strong>{notice&&<p className="mt-1 break-words">{notice.reason}</p>}
    {notice?.action==='kick'?<p>{tr('Removed from this room. Automatic reconnect stopped.','Вы исключены из комнаты. Автоподключение остановлено.','Expulsado. Reconexión automática detenida.')}</p>:null}
    {activeJail&&<p data-testid="moderation-jailed">{tr('Movement restricted','Движение ограничено','Movimiento restringido')} · {seconds(self?.jailUntilMs)}s</p>}
    {activeMute&&<p data-testid="moderation-muted">{tr('Chat muted','Чат отключен','Chat silenciado')} · {seconds(self?.muteUntilMs)}s</p>}
    {timedNotice&&!activeJail&&!activeMute&&<p>{tr('Expired','Истекло','Expirado')}</p>}
   </div>}
 </div>;
}

function AccountBanControls({targets,journal,send}:{targets:MultiplayerPlayerState[];journal:ModerationJournal;send:(event:ClientToServerEvent)=>void}){
 const {locale}=useI18n();
 const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
 const [expanded,setExpanded]=useState(false),[target,setTarget]=useState(''),[reason,setReason]=useState(''),[duration,setDuration]=useState('3600'),[confirm,setConfirm]=useState(false),[revoke,setRevoke]=useState(''),[pending,setPending]=useState(false),[timeout,setTimeoutState]=useState(false);
 const selected=targets.find(p=>p.playerId===target&&p.isAccountLinked===true);
 const activeBan=journal.banItems.find(p=>p.banId===revoke);
 const validReason=reason.trim().length>=3&&reason.length<=160&&!/[\x00-\x1f\x7f]/.test(reason);
 const permanent=duration==='permanent';
 useEffect(()=>{setPending(false);setTimeoutState(false);},[journal.banRevision]);
 useEffect(()=>{if(!pending)return;const id=window.setTimeout(()=>{setPending(false);setTimeoutState(true);},10000);return()=>window.clearTimeout(id);},[pending]);
 const dispatch=(event:ClientToServerEvent)=>{if(pending)return;setPending(true);setTimeoutState(false);send(event);};
 return <section className="border-t pt-2 space-y-2" data-testid="account-ban-controls">
  <button type="button" data-testid="account-ban-expand" className="font-bold text-xs text-red-800" onClick={()=>setExpanded(v=>!v)}>{tr('Account bans','Блокировки аккаунтов','Bloqueos de cuenta')} {expanded?'−':'+'}</button>
  {expanded&&<>
   <p className="text-[11px] text-slate-600">{tr('Signed-in players only, across multiplayer rooms. No guest tracking or learning restrictions.','Только зарегистрированные игроки во всех сетевых комнатах. Без отслеживания гостей и ограничения обучения.','Solo jugadores con cuenta, en todas las salas. Sin rastreo de invitados ni restricción de aprendizaje.')}</p>
   <label className="text-xs font-semibold block">{tr('Account player','Игрок с аккаунтом','Jugador con cuenta')}<select data-testid="account-ban-target" className="block w-full border rounded-lg p-1.5" value={target} onChange={e=>{setTarget(e.target.value);setRevoke('');setConfirm(false);}}><option value="">{tr('Choose','Выбрать','Elegir')}</option>{targets.filter(p=>p.isAccountLinked===true).map(p=><option key={p.playerId} value={p.playerId}>{p.nickname} · {p.tagSuffix}</option>)}</select></label>
   <label className="text-xs font-semibold block">{tr('Duration','Срок','Duración')}<select data-testid="account-ban-duration" value={duration} onChange={e=>{setDuration(e.target.value);setConfirm(false);}} className="block w-full border rounded-lg p-1.5"><option value="60">{tr('1 minute','1 минута','1 minuto')}</option><option value="3600">{tr('1 hour','1 час','1 hora')}</option><option value="86400">{tr('1 day','1 день','1 día')}</option><option value="604800">{tr('7 days','7 дней','7 días')}</option><option value="2592000">{tr('30 days','30 дней','30 días')}</option><option value="permanent">{tr('Permanent','Бессрочно','Permanente')}</option></select></label>
   {permanent&&<label className="flex items-center gap-1 text-xs text-red-800"><input data-testid="account-ban-confirm" type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/>{tr('Confirm permanent multiplayer ban','Подтверждаю бессрочную блокировку сетевой игры','Confirmar bloqueo permanente')}</label>}
   <label className="text-xs font-semibold block">{tr('Private reason','Приватная причина','Motivo privado')}<textarea data-testid="account-ban-reason" value={reason} onChange={e=>setReason(e.target.value)} maxLength={160} rows={2} className="block w-full border rounded-lg p-1.5"/></label>
   <button data-testid="account-ban-submit" type="button" disabled={!selected||!validReason||pending||(permanent&&!confirm)} onClick={()=>{if(!selected||!validReason||permanent&&!confirm)return;dispatch({type:'ban:apply',targetPlayerId:target,reason:reason.trim(),permanent,...(permanent?{}:{durationSeconds:Number(duration)})});setConfirm(false);}} className="w-full h-9 rounded-lg bg-red-700 text-white text-xs font-semibold disabled:opacity-40">{tr('Ban','Блокировать','Bloquear')}</button>
   <button data-testid="account-ban-refresh" type="button" disabled={pending} onClick={()=>dispatch({type:'ban:list'})} className="text-xs font-bold underline">{tr('Refresh active bans','Обновить блокировки','Actualizar bloqueos')}</button>
   <div data-testid="account-ban-list" className="space-y-1">{journal.banItems.map(b=><label key={b.banId} className="block text-[11px] bg-slate-50 rounded-lg p-2 break-words"><input name="ban-revoke" type="radio" checked={revoke===b.banId} onChange={()=>{setRevoke(b.banId);setTarget('');setReason('');}}/> <strong>{b.nickname} · {b.banId.slice(-6)}</strong><p>{b.reason}</p><p>{b.untilMs===null?tr('Permanent','Бессрочно','Permanente'):new Date(b.untilMs).toLocaleString(locale)}</p></label>)}</div>
   {activeBan&&<button data-testid="account-ban-revoke" type="button" disabled={!validReason||pending} onClick={()=>{if(activeBan&&validReason)dispatch({type:'ban:revoke',banId:activeBan.banId,reason:reason.trim()});}} className="w-full h-9 border border-red-300 rounded-lg text-red-800 text-xs font-semibold disabled:opacity-40">{tr('Unban','Разблокировать','Desbloquear')}</button>}
   {journal.banReceipt&&<p data-testid="account-ban-receipt" role="status" className="text-xs text-emerald-800">{journal.banReceipt.action==='ban'?tr('Ban confirmed','Блокировка подтверждена','Bloqueo confirmado'):tr('Unban confirmed','Разблокировка подтверждена','Desbloqueo confirmado')} · {journal.banReceipt.banId.slice(-6)}</p>}
   {journal.banError&&<p role="alert" data-testid="account-ban-error" className="text-xs text-red-800">{tr('Server refused or unavailable','Сервер отклонил запрос или недоступен','Servidor rechazó o no disponible')}: {journal.banError}</p>}
   {timeout&&<p role="status" className="text-xs text-amber-800">{tr('No receipt. Refresh before retrying.','Нет подтверждения. Сначала обновите список.','Sin confirmación. Actualiza antes de repetir.')}</p>}
  </>}
 </section>;
}
