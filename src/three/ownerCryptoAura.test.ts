import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {buildOwnerCryptoAura} from './ownerCryptoAura.ts';
test('canonical wearable auras attach clear of central body, animate, reset and dispose',()=>{
  const root=new THREE.Group();
  for(const id of ['aurora-halo-ring','cyber-prism-satellites'] as const){
    const aura=buildOwnerCryptoAura(id,root)!;assert.ok(aura);
    assert.equal(root.children.length,1);
    assert.ok(aura.group.children.length>=2);
    aura.update(2,false);assert.notEqual(aura.group.rotation.y,0);
    aura.update(3,true);assert.equal(aura.group.rotation.y,0);
    let disposed=0;
    aura.group.traverse(x=>{if(x instanceof THREE.Mesh)x.geometry.addEventListener('dispose',()=>disposed++);});
    const count=aura.group.children.length;aura.dispose();assert.equal(root.children.length,0);assert.equal(disposed,count);
  }
  assert.equal(buildOwnerCryptoAura('neon-rooftop-night',root),null);
});
