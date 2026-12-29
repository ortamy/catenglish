import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import type {CatMaterialLibrary} from './catMaterials';import {buildCatRig} from './catModel';import {buildOwnerArchitectParts,updateOwnerArchitectAnimation} from './ownerArchitectRig';import {OWNER_ARCHITECT_ID} from '../engine/ownerArchitect';
const mats=()=>new Proxy({}, {get:()=>new THREE.MeshStandardMaterial()}) as CatMaterialLibrary;
test('lazy role regalia on primary only; conflicting wear hidden, removal and disposal',()=>{
 const rig=buildCatRig(mats(),'primary');assert.equal(rig.root.getObjectByName('OwnerArchitectCrown'),undefined);
 rig.applyAppearance({equippedOutfits:[OWNER_ARCHITECT_ID,'wizard-hat','superhero-cape'],sceneProfessorMode:true});const c=rig.root.getObjectByName('OwnerArchitectCrown');assert.ok(c?.visible);assert.ok(rig.root.getObjectByName('OwnerArchitectMantle')?.visible);assert.equal(rig.wizardHatGroup.visible,false);assert.equal(rig.capeGroup.visible,false);assert.equal(rig.professorGroup.visible,false);
 rig.applyAppearance({equippedOutfits:['wizard-hat']});assert.equal(c.visible,false);assert.equal(rig.wizardHatGroup.visible,true);rig.applyAppearance({equippedOutfits:[OWNER_ARCHITECT_ID]});assert.equal(rig.root.getObjectByName('OwnerArchitectCrown'),c);rig.dispose();assert.equal(c.parent,null);
 const npc=buildCatRig(mats(),'companionA');npc.applyAppearance({equippedOutfits:[OWNER_ARCHITECT_ID]});assert.equal(npc.root.getObjectByName('OwnerArchitectCrown'),undefined);npc.dispose();
});
test('real bounded animation, reduced static reset and disposal of resources',()=>{
 const h=new THREE.Group(),b=new THREE.Group(),r=new THREE.Group();r.add(h,b);const p=buildOwnerArchitectParts(h,b,r);p.setVisible(true);updateOwnerArchitectAnimation(p,1,1/60,false,false);const before=p.leftPanel.rotation.x;for(let i=0;i<30;i++)updateOwnerArchitectAnimation(p,1+i/60,1/60,true,false);
 assert.ok(p.orbit.rotation.y>0);assert.notEqual(p.glyph.rotation.y,0);assert.notEqual(p.auraMaterial.opacity,.24);assert.notEqual(p.leftPanel.rotation.x,before);assert.ok(Math.abs(p.leftPanel.rotation.x)<.085&&Math.abs(p.rightPanel.rotation.x)<.085);assert.equal(p.leftPanel.position.y,.82);
 updateOwnerArchitectAnimation(p,3,.05,true,true);assert.equal(p.orbit.rotation.y,0);assert.equal(p.glyph.rotation.y,0);assert.equal(p.auraMaterial.opacity,.24);assert.equal(p.leftPanel.rotation.x,0);assert.equal(p.rightPanel.rotation.x,0);
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();for(const g of [p.crown,p.mantle,p.aura])g.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});
 let dg=0,dm=0;for(const g of gs)g.addEventListener('dispose',()=>dg++);for(const m of ms)m.addEventListener('dispose',()=>dm++);p.dispose();assert.equal(dg,gs.size);assert.equal(dm,ms.size);
});
test('animated split cape clears torso and tail gap over 100 moving states',()=>{
 const h=new THREE.Group(),b=new THREE.Group(),r=new THREE.Group();r.add(h,b);const p=buildOwnerArchitectParts(h,b,r);p.setVisible(true);
 const profile=[[.14,.46],[.34,.49],[.58,.45],[.78,.38],[.92,.27]] as const;
 const radius=(y:number)=>{for(let i=0;i<profile.length-1;i++){const a=profile[i],z=profile[i+1];if(y>=a[0]&&y<=z[0])return THREE.MathUtils.lerp(a[1],z[1],(y-a[0])/(z[0]-a[0]));}return .4;};
 for(let i=0;i<100;i++){updateOwnerArchitectAnimation(p,i/15,1/15,true,false);r.updateMatrixWorld(true);for(const panel of [p.leftPanel,p.rightPanel]){const cloth=panel.children[0] as THREE.Mesh,pos=cloth.geometry.getAttribute('position');for(let j=0;j<pos.count;j++){const v=new THREE.Vector3().fromBufferAttribute(pos,j);cloth.localToWorld(v);const rad=radius(v.y);assert.ok(Math.hypot(v.x/(rad*1.02),v.z/(rad*.92))>.99);assert.ok(Math.abs(v.x)>.10&&v.y>.22&&v.z<-.13);}}}p.dispose();
});
