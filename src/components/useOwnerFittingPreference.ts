import { useEffect, useRef, useState } from 'react';
import type { ShopPreviewDescriptor } from '../three/shopInteractive3D';
import { parseQaFittingDescriptor } from '../engine/ownerQaCatalog';

type Status='loading'|'saved'|'saving'|'local'|'denied';
interface State { scope:string; descriptor:ShopPreviewDescriptor|null; status:Status }
async function request(signal:AbortSignal,authToken:string|null,descriptor?:ShopPreviewDescriptor|null) {
  const res=await fetch('/api/admin/owner-fitting',{
    method:descriptor===undefined?'GET':'PUT',credentials:'same-origin',cache:'no-store',signal,
    headers:{'X-Requested-With':'CatenglishApp',...(authToken?{Authorization:`Bearer ${authToken}`}:{}),...(descriptor!==undefined?{'Content-Type':'application/json'}:{})},
    ...(descriptor!==undefined?{body:JSON.stringify({descriptor})}:{})
  });
  if(res.status===401||res.status===403)return {authorized:false as const,descriptor:null};
  if(!res.ok)throw Error('Preference unavailable');
  const data=await res.json();
  if(data?.authorized!==true)throw Error('Preference response not authorized');
  if(data.descriptor!==null&&!parseQaFittingDescriptor(data.descriptor))throw Error('Invalid preference');
  return {authorized:true as const,descriptor:parseQaFittingDescriptor(data.descriptor)};
}

/** Separate role-scoped preference: no UserProgress writes, URL or browser storage. */
export function useOwnerFittingPreference(active:boolean,scope:string,authToken:string|null) {
  const [state,setState]=useState<State>({scope:'',descriptor:null,status:'loading'});
  const pending=useRef<AbortController|null>(null);
  const current=useRef({active,scope});
  current.current={active,scope};
  useEffect(()=>{
    pending.current?.abort();
    if(!active){setState({scope,descriptor:null,status:'denied'});return;}
    const controller=new AbortController();
    pending.current=controller;
    setState({scope,descriptor:null,status:'loading'});
    void request(controller.signal,authToken).then(result=>{
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)
        setState({scope,descriptor:result.descriptor,status:result.authorized?'saved':'denied'});
    }).catch(()=>{
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)setState({scope,descriptor:null,status:'local'});
    });
    return()=>controller.abort();
  },[active,scope,authToken]);
  const value=active&&state.scope===scope?state:{scope,descriptor:null,status:active?'loading' as const:'denied' as const};

  function save(descriptor:ShopPreviewDescriptor|null) {
    if(!active||value.status==='denied'||value.status==='loading'||value.status==='saving')return;
    const validated=descriptor===null?null:parseQaFittingDescriptor(descriptor);
    if(descriptor!==null&&!validated)return;
    pending.current?.abort();
    const controller=new AbortController();pending.current=controller;
    setState({scope,descriptor:value.descriptor,status:'saving'});
    void request(controller.signal,authToken,validated).then(result=>{
      if(controller.signal.aborted||!current.current.active||current.current.scope!==scope)return;
      if(!result.authorized){setState({scope,descriptor:null,status:'denied'});return;}
      if(JSON.stringify(result.descriptor)!==JSON.stringify(validated))throw Error('Mismatch');
      setState({scope,descriptor:result.descriptor,status:'saved'});
    }).catch(()=>{
      // No automatic replay on uncertain write. The visual preference is truthful as
      // session-only until a new explicit save or fresh read confirms it.
      if(!controller.signal.aborted&&current.current.active&&current.current.scope===scope)
        setState({scope,descriptor:validated,status:'local'});
    });
  }
  useEffect(()=>()=>pending.current?.abort(),[]);
  return {...value,save};
}
