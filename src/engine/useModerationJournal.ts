import {useState,useCallback} from 'react';
import type {ServerToClientEvent} from '../types/multiplayer';
import type {ModerationNotice,ModerationReceipt,ModerationError} from './roomModerationClient';
export function useModerationJournal(){
 const [notice,setNotice]=useState<ModerationNotice|null>(null);
 const [receipts,setReceipts]=useState<ModerationReceipt[]>([]);
 const [error,setError]=useState<ModerationError|null>(null);
 const [revision,setRevision]=useState(0);
 const receive=useCallback((event:ServerToClientEvent)=>{
   if(event.type==='moderation:notice')setNotice(event);
   else if(event.type==='moderation:applied'){setReceipts(p=>[event,...p].slice(0,30));setError(null);setRevision(n=>n+1);}
   else if(event.type==='moderation:error'){setError(event.code);setRevision(n=>n+1);}
 },[]);
 const reset=useCallback(()=>{setNotice(null);setReceipts([]);setError(null);setRevision(n=>n+1);},[]);
 const clearPrivate=useCallback(()=>{setReceipts([]);setError(null);},[]);
 return {notice,receipts,error,revision,receive,reset,clearPrivate};
}
export type ModerationJournal=ReturnType<typeof useModerationJournal>;
