import {useState,useCallback} from 'react';
import type {ServerToClientEvent} from '../types/multiplayer';
import type {ModerationNotice,ModerationReceipt,ModerationError} from './roomModerationClient';
export function useModerationJournal(){
 const [notice,setNotice]=useState<ModerationNotice|null>(null);
 const [receipts,setReceipts]=useState<ModerationReceipt[]>([]);
 const [error,setError]=useState<ModerationError|null>(null);
 const [revision,setRevision]=useState(0);
 const [banNotice,setBanNotice]=useState<Extract<ServerToClientEvent,{type:'ban:notice'}>|null>(null);
 const [banItems,setBanItems]=useState<import('./multiplayerAuthority').AccountBanListItem[]>([]);
 const [banError,setBanError]=useState<string|null>(null);
 const [banRevision,setBanRevision]=useState(0);
 const [banReceipt,setBanReceipt]=useState<Extract<ServerToClientEvent,{type:'ban:applied'}>|null>(null);
 const receive=useCallback((event:ServerToClientEvent)=>{
   if(event.type==='ban:notice')setBanNotice(event);
   else if(event.type==='ban:list'){setBanItems(event.items);setBanError(null);setBanRevision(n=>n+1);}
   else if(event.type==='ban:error'){setBanError(event.code);setBanRevision(n=>n+1);}
   else if(event.type==='ban:applied'){setBanReceipt(event);setBanError(null);setBanRevision(n=>n+1);}
   else if(event.type==='moderation:notice')setNotice(event);
   else if(event.type==='moderation:applied'){setReceipts(p=>[event,...p].slice(0,30));setError(null);setRevision(n=>n+1);}
   else if(event.type==='moderation:error'){setError(event.code);setRevision(n=>n+1);}
 },[]);
 const reset=useCallback(()=>{setNotice(null);setReceipts([]);setError(null);setRevision(n=>n+1);setBanNotice(null);setBanItems([]);setBanError(null);setBanReceipt(null);setBanRevision(n=>n+1);},[]);
 const clearPrivate=useCallback(()=>{setReceipts([]);setError(null);setBanItems([]);setBanError(null);setBanReceipt(null);},[]);
 return {notice,receipts,error,revision,receive,reset,clearPrivate,banNotice,banItems,banError,banRevision,banReceipt};
}
export type ModerationJournal=ReturnType<typeof useModerationJournal>;
