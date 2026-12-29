import * as THREE from 'three';
import { CRYPTO_DROP_CATALOG } from '../engine/cryptoStoreEngine';
import type { CryptoItemId } from '../types/cryptoStore';

/** Existing catalog halo/satellite art language, mounted outside the canonical cat silhouette.
 * Only caller-authorized local auraId enters this renderer; no purchase/role inference here. */
export function buildOwnerCryptoAura(id:CryptoItemId,root:THREE.Group) {
  const entry=CRYPTO_DROP_CATALOG.find(x=>x.id===id&&x.category==='accessories-auras');
  if(!entry?.auraFx)return null;
  const {style,primaryHex,secondaryHex}=entry.auraFx;
  const group=new THREE.Group();group.name='OwnerCryptoAura:'+id;group.position.y=1.67;
  const materials=[new THREE.MeshStandardMaterial({color:primaryHex,emissive:primaryHex,emissiveIntensity:.6,roughness:.38,metalness:.2}),new THREE.MeshStandardMaterial({color:secondaryHex,emissive:secondaryHex,emissiveIntensity:.45,roughness:.42,metalness:.16})];
  const geometries:THREE.BufferGeometry[]=[];
  const mesh=(g:THREE.BufferGeometry,i:number)=>{geometries.push(g);const m=new THREE.Mesh(g,materials[i]);group.add(m);return m;};
  const outer=mesh(new THREE.TorusGeometry(.80,.022,8,36),0);outer.rotation.x=Math.PI/2;
  if(style==='halo'){
    const ring=mesh(new THREE.TorusGeometry(.73,.017,8,36),1);ring.rotation.x=Math.PI/2;ring.position.y=.13;
  } else {
    const orbit=mesh(new THREE.TorusGeometry(.86,.012,8,36),1);orbit.rotation.x=Math.PI/2;
    for(let i=0;i<3;i++){const satellite=mesh(new THREE.OctahedronGeometry(.085,0),i%2);const a=i*Math.PI*2/3;satellite.position.set(Math.cos(a)*.87,.13,Math.sin(a)*.87);}
  }
  root.add(group);
  return {group, update(elapsed:number,reduced:boolean){group.rotation.y=reduced?0:elapsed*.44;},
    dispose(){group.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}
