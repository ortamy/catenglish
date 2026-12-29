import * as THREE from 'three';
import type {MultiplayerPlayerState} from '../types/multiplayer';
import type {Vec3Town} from '../engine/catTownWorld';
import {isJailed} from '../engine/roomModerationClient';

/** Visual-only room restriction marker. The server position is the movement anchor. */
export function jailVisualHeight(elapsed:number,releasing:boolean,reducedMotion:boolean):number{
 if(reducedMotion)return releasing?2.3:0;
 const t=Math.max(0,Math.min(1,elapsed/(releasing?0.28:0.42)));
 if(releasing)return 2.3*t*t;
 return t<0.8?2.3*(1-t/0.8)**2:0.075*Math.sin((t-0.8)/0.2*Math.PI);
}
type Slot={group:THREE.Group;since:number;releaseAt:number|null;seen:number;anchor:Vec3Town};
export class RoomJailCages {
 private geometry=new THREE.BoxGeometry(1,1,1);
 private material=new THREE.MeshStandardMaterial({color:0xd4a854,roughness:0.7,metalness:0.15});
 private slots=new Map<string,Slot>();
 private frame=0;
 constructor(private scene:THREE.Scene){}
 private makeGroup(){
  const group=new THREE.Group();const half=0.93,height=1.9;
  const bar=(x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
   const mesh=new THREE.Mesh(this.geometry,this.material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);group.add(mesh);
  };
  for(const x of [-half,half])for(const z of [-half,half])bar(x,height/2,z,0.095,height,0.095);
  for(let i=-2;i<=2;i++){const v=i*0.3;for(const z of [-half,half])bar(v,height/2,z,0.045,height,0.045);for(const x of [-half,half])bar(x,height/2,v,0.045,height,0.045);}
  for(const y of [0.03,height]){for(const z of [-half,half])bar(0,y,z,half*2+0.09,0.085,0.085);for(const x of [-half,half])bar(x,y,0,0.085,0.085,half*2+0.09);}
  // Sparse roof, open floor: no facial obscuration from solid surfaces.
  for(let i=-2;i<=2;i++)bar(i*0.3,height,0,0.045,0.045,half*2);
  this.scene.add(group);return group;
 }
 sync(players:readonly MultiplayerPlayerState[],self:MultiplayerPlayerState|undefined|null,wallNow:number,animNow:number,reduced:boolean){
  this.frame++;
  const visit=(player:MultiplayerPlayerState)=>{
   if(!isJailed(player,wallNow))return;
   let slot=this.slots.get(player.playerId);
   if(!slot){slot={group:this.makeGroup(),since:animNow,releaseAt:null,seen:this.frame,anchor:{...player.pos}};this.slots.set(player.playerId,slot);}
   if(slot.releaseAt!==null){slot.releaseAt=null;slot.since=animNow;}
   slot.seen=this.frame;slot.anchor.x=player.pos.x;slot.anchor.y=player.pos.y;slot.anchor.z=player.pos.z;
  };
  for(const player of players)visit(player);
  if(self)visit(self);
  for(const [id,slot] of this.slots){
   if(slot.seen!==this.frame&&slot.releaseAt===null)slot.releaseAt=animNow;
   const releasing=slot.releaseAt!==null;
   const elapsed=(animNow-(slot.releaseAt??slot.since))/1000;
   if(releasing&&(reduced||elapsed>=0.28)){this.scene.remove(slot.group);this.slots.delete(id);continue;}
   slot.group.position.set(slot.anchor.x,slot.anchor.y+jailVisualHeight(elapsed,releasing,reduced),slot.anchor.z);
  }
 }
 dispose(){for(const slot of this.slots.values())this.scene.remove(slot.group);this.slots.clear();this.geometry.dispose();this.material.dispose();}
}
