import {useEffect,useRef,useState} from 'react';
import {RotateCcw,ShieldCheck} from 'lucide-react';
import * as THREE from 'three';
import {OWNER_ARCHITECT_ID} from '../engine/ownerArchitect';
import {buildCatRig} from '../three/catModel';
import {createCatMaterialLibrary} from '../three/catMaterials';
import {createManagedRenderLoop,createRoomEnvironmentTexture,createSafeWebGLRenderer,detectSoftwareWebGL} from '../three/webglLifecycle';
import type {CatPersonaId} from '../types/learning';
import {useI18n} from '../context/I18nContext';
/** Canonical rig; one managed context, visibility and reduced-motion safe. */
export default function OwnerArchitectPreview3D({persona='classic',ownerAuraId=null,reducedMotion=false,staticSceneMode=false}:{persona?:CatPersonaId;ownerAuraId?:import("../types/cryptoStore").CryptoItemId|null;reducedMotion?:boolean;staticSceneMode?:boolean}){
 const {locale}=useI18n();const tr=(en:string,ru:string,es:string)=>locale==='ru'?ru:locale==='es'?es:en;
 const container=useRef<HTMLDivElement|null>(null),redraw=useRef<(()=>void)|null>(null),facing=useRef(false);
 const [back,setBack]=useState(false),[unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  const host=container.current;if(!host)return;
  const software=detectSoftwareWebGL(),renderer=createSafeWebGLRenderer({antialias:!software,alpha:false,powerPreference:'default'});
  if(!renderer){setUnavailable(true);return;}setUnavailable(false);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),paused=()=>software||reducedMotion||staticSceneMode||media.matches;
  renderer.setPixelRatio(software?1:Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;renderer.setClearColor(0xe9f5f1,1);
  Object.assign(renderer.domElement.style,{width:'100%',height:'100%',display:'block'});renderer.domElement.dataset.testid='owner-architect-canvas';host.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),environment=createRoomEnvironmentTexture(renderer);scene.environment=environment;
  const hemi=new THREE.HemisphereLight(0xe6fff6,0xc1c9cf,1.25),key=new THREE.DirectionalLight(0xfff1d6,1.65),fill=new THREE.DirectionalLight(0xc9faea,.78);
  key.position.set(3,4.2,3.4);fill.position.set(-3,2,1.9);scene.add(hemi,key,fill);
  const pg=new THREE.CylinderGeometry(.94,.97,.05,48),pm=new THREE.MeshStandardMaterial({color:0xd0e5da,roughness:.94,metalness:0});
  const floor=new THREE.Mesh(pg,pm);floor.position.y=-.025;scene.add(floor);
  const mats=createCatMaterialLibrary(1),rig=buildCatRig(mats,'primary');rig.applyAppearance({persona,ownerAuraId,equippedOutfits:[OWNER_ARCHITECT_ID]});scene.add(rig.root);
  const camera=new THREE.PerspectiveCamera(34,1,.1,20);
  let visible=typeof IntersectionObserver==='undefined';
  const setSize=()=>{const w=Math.max(160,host.clientWidth),h=Math.max(160,host.clientHeight);camera.aspect=w/h;camera.position.set(.16,1.43,(ownerAuraId?4.55:4.12)*Math.max(1,1.05/camera.aspect));camera.lookAt(0,ownerAuraId?1.05:.96,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);};setSize();
  const target=()=>(facing.current?Math.PI:0)-.20;
  rig.root.rotation.y=target();
  const render=(dt:number,elapsed:number)=>{const stat=paused();rig.root.rotation.y=stat?target():THREE.MathUtils.damp(rig.root.rotation.y,target()+Math.sin(elapsed*.75)*.06,6,dt);rig.updateOwnerArchitectMotion(elapsed,dt,false,stat);renderer.render(scene,camera);};
  const loop=createManagedRenderLoop({renderer,isSoftwareGl:software,staticSceneMode:paused,reducedMotion:paused,isActive:()=>visible,onTick:render,onContextLost:()=>setUnavailable(true),onContextRestored:()=>setUnavailable(false)});
  redraw.current=()=>loop.renderOnce();
  const resize=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>{setSize();loop.renderOnce();});resize?.observe(host);
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(visible)loop.start();else loop.stop();});observer?.observe(host);
  const change=()=>{loop.stop();if(visible)loop.start();};media.addEventListener('change',change);if(visible)loop.start();else loop.renderOnce();
  return()=>{redraw.current=null;observer?.disconnect();resize?.disconnect();media.removeEventListener('change',change);loop.dispose();rig.dispose();mats.dispose();environment.dispose();pg.dispose();pm.dispose();renderer.dispose();renderer.domElement.remove();};
 },[persona,ownerAuraId,reducedMotion,staticSceneMode]);
 const rotate=()=>{facing.current=!facing.current;setBack(facing.current);redraw.current?.();};
 return <div className="relative h-full w-full min-h-0 overflow-hidden rounded-2xl bg-emerald-50"><div ref={container} role="img" aria-label={tr('Catenglish Architect: animated 3D outfit','Catenglish Architect: анимированный 3D-костюм','Catenglish Architect: traje 3D animado')} className="absolute inset-0"/>
 {unavailable&&<div role="status" className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-slate-700">{tr('3D preview unavailable on this device.','3D-превью недоступно на этом устройстве.','Vista 3D no disponible en este dispositivo.')}</div>}
 <div className="pointer-events-none absolute top-2 left-2 inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900 px-3 text-xs font-bold text-emerald-100 shadow-sm"><ShieldCheck size={14}/> ADMIN ∞</div>
 {!unavailable&&<button type="button" onClick={rotate} data-testid="owner-architect-rotate" aria-pressed={back} className="absolute right-2 bottom-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 shadow-sm focus-visible:outline-2 focus-visible:outline-emerald-600"><RotateCcw size={15}/>{back?tr('Front','Спереди','Frente'):tr('Back','Сзади','Atrás')}</button>}
 </div>;
}
