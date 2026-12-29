import { useEffect,useRef,useState } from 'react';
import { parseOwnerLoadout,toggleOwnerLoadout,type OwnerLoadout } from '../engine/ownerLoadout';
import type { ShopPreviewDescriptor } from '../three/shopInteractive3D';
type Status='loading'|'saved'|'saving'|'unavailable'|'denied';
type State={scope:string;loadout:OwnerLoadout|null;status:Status};
async function request(signal:AbortSignal,token:string|null,loadout?:OwnerLoadout){
  const r=await fetch('/api/admin/owner-loadout',{method:loadout?'PUT':'GET',credentials:'same-origin',cache:'no-store',signal,
    headers:{'X-Requested-With':'CatenglishApp',...(token?{Authorization:'Bearer '+token}:{}),...(loadout?{'Content-Type':'application/json'}:{})},
    ...(loadout?{body:JSON.stringify({loadout})}:{})});
  if(r.status===401||r.status===403)return null;
  if(!r.ok)throw new Error('Loadout unavailable');
  const data=await r.json();
  const parsed=data?.authorized===true?parseOwnerLoadout(data.loadout):null;
  if(!parsed)throw new Error('Invalid loadout');
  if(loadout&&JSON.stringify(parsed)!==JSON.stringify(loadout))throw new Error('Loadout mismatch');
  return parsed;
}
export function useOwnerLoadout(active:boolean,scope:string,token:string|null){
  const [state,setState]=useState<State>({scope:'',loadout:null,status:'loading'});
  const pending=useRef<AbortController|null>(null);
  const current=useRef({active,scope});current.current={active,scope};
  const busy=useRef(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    pending.current?.abort();busy.current=false;
    if(!active){setState({scope,loadout:null,status:'denied'});return;}
    const controller=new AbortController();pending.current=controller;
    setState({scope,loadout:null,status:'loading'});
    void request(controller.signal,token).then(v=>{
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)setState({scope,loadout:v,status:v?'saved':'denied'});
    }).catch(()=>{
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)setState({scope,loadout:null,status:'unavailable'});
    });
    return()=>{controller.abort();pending.current?.abort();};
  },[active,scope,token,revision]);
  const value=active&&state.scope===scope?state:{scope,loadout:null,status:active?'loading' as const:'denied' as const};
  function equip(d:ShopPreviewDescriptor){
    if(!active||value.status!=='saved'||!value.loadout||busy.current)return;
    const next=toggleOwnerLoadout(value.loadout,d);
    if(next===value.loadout||!parseOwnerLoadout(next))return;
    pending.current?.abort();const controller=new AbortController();pending.current=controller;busy.current=true;
    setState({...value,status:'saving'});
    void request(controller.signal,token,next).then(v=>{
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)setState({scope,loadout:v,status:v?'saved':'denied'});
    }).catch(()=>{
      // Uncertain write: no optimistic visual and no replay. Retry reads actual server state.
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)setState({scope,loadout:null,status:'unavailable'});
    }).finally(()=>{if(pending.current===controller)busy.current=false;});
  }
  return {...value,equip,retry:()=>setRevision(v=>v+1)};
}
