import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ARCHIPELAGO_OFFSHORE_IDS,
  getArchipelagoIslandSpec,
  getArchipelagoIslandTerrainHeight,
  getArchipelagoShoreRadiusAtAngle,
} from '../engine/meowlandArchipelagoEngine.ts';
import {
  buildDownsampledIslandSilhouetteGeometry,
  buildSculptedRidgeArchetypeGeometry,
  computeStorybookTerrainVertexColor,
  storybookVisualTerrainY,
} from './archipelagoStorybookArt.ts';
import { createArchipelagoIslandManager } from './archipelagoIslandProps.ts';
import type { CatMaterialLibrary } from './catMaterials.ts';
import { generateOuterMountainRingSpecs } from '../engine/openSeaEngine.ts';
import { createOuterMountainRing } from './outerMountainRingProps.ts';
import { createCustomShip } from './customShipsBuilder.ts';

function assertTerrainGeometry(g: THREE.BufferGeometry, triangles: number) {
  const pos = g.getAttribute('position');
  const normals = g.getAttribute('normal');
  const colors = g.getAttribute('color');
  const index = g.getIndex()!;
  assert.equal(index.count / 3, triangles);
  assert.equal(pos.count, normals.count);
  assert.equal(pos.count, colors.count);
  for (const attr of [pos, normals, colors]) assert.ok([...attr.array].every(Number.isFinite));
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
    const dx = pos.getX(b)-pos.getX(a), dz = pos.getZ(b)-pos.getZ(a);
    const ex = pos.getX(c)-pos.getX(a), ez = pos.getZ(c)-pos.getZ(a);
    assert.ok(dz*ex - dx*ez > 0, 'clockwise/downward or degenerate triangle');
  }
  for (let i = 0; i < normals.count; i++) {
    assert.ok(normals.getY(i)>0);
    assert.ok(Math.abs(Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i))-1)<1e-5);
  }
}

test('Helium slope colors retain wet sand and express layered limestone on steep slopes', () => {
  const common = {height: 5, peakY:13.5, normalY:0.98, worldX:0, worldZ:0,
    sandHex:0xf6d39c, turfHex:0x62c478, stoneHex:0xd9cdb2};
  const flat=computeStorybookTerrainVertexColor(new THREE.Color(), common);
  const cliff=computeStorybookTerrainVertexColor(new THREE.Color(), {...common,normalY:0.25});
  const wet=computeStorybookTerrainVertexColor(new THREE.Color(), {...common,height:0.2});
  assert.ok(cliff.r>flat.r && cliff.g<flat.g);
  assert.ok(wet.equals(new THREE.Color(common.sandHex).multiplyScalar(0.84)));
  assert.ok([5.3,5.6,5.9,6.2].some(height=>!cliff.equals(computeStorybookTerrainVertexColor(new THREE.Color(), {...common,normalY:0.25,height}))));
});

test('eight low-poly shells use canonical height/shore, preserve hill samples and upward winding', () => {
  for (const id of ARCHIPELAGO_OFFSHORE_IDS) {
    const spec = getArchipelagoIslandSpec(id);
    const sampleHeight=(x:number,z:number)=>getArchipelagoIslandTerrainHeight(id,x,z);
    const sampleShoreRadius=(dx:number,dz:number)=>getArchipelagoShoreRadiusAtAngle(spec,dx,dz);
    const g = buildDownsampledIslandSilhouetteGeometry({
      islandId:id,centerX:spec.center.x,centerZ:spec.center.z,radius:spec.radius,peakY:spec.peakY,
      sandHex:spec.sandColorHex,turfHex:spec.turfColorHex,stoneHex:spec.stoneColorHex,
      silhouetteTintHex:spec.silhouetteColorHex,sampleHeight,sampleShoreRadius,
    });
    assertTerrainGeometry(g,408);
    const p=g.getAttribute('position');
    let max=-Infinity;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), z=p.getZ(i), radius=Math.hypot(x,z);
      max=Math.max(max,p.getY(i));
      const expected=storybookVisualTerrainY(
        sampleHeight(spec.center.x+x,spec.center.z+z),
        radius/sampleShoreRadius(x,z)*spec.radius,spec.radius
      );
      assert.ok(Math.abs(p.getY(i)-expected)<2e-3,id+' terrain parity');
      if(i>=p.count-24) assert.ok(p.getY(i)<-1.4,id+' submerged skirt');
    }
    const hillSample=sampleHeight(spec.hillCenter.x,spec.hillCenter.z);
    assert.ok(max<=spec.peakY+0.801, id+' inflated peak');
    assert.ok(max>=hillSample-0.015, id+' missing canonical hill');
    if(id==='compass-atoll') assert.ok(max>=12.8 && max<=14.3);
    g.dispose();
  }
});

test('both ridge archetypes have unique finite upward surfaces, 56 triangles and submerged edge', () => {
  const a=buildSculptedRidgeArchetypeGeometry('whaleback');
  const b=buildSculptedRidgeArchetypeGeometry('mesa-bluff');
  for(const g of [a,b]){
    assertTerrainGeometry(g,56);
    const p=g.getAttribute('position');
    for(let v=0;v<p.count;v++){
      assert.ok(p.getY(v)>=-0.081 && p.getY(v)<=1.0001);
      if(Math.abs(p.getX(v))>=0.999 || Math.abs(p.getZ(v))>=0.749)
        assert.ok(Math.abs(p.getY(v)+0.08)<1e-5);
    }
    g.dispose();
  }
  assert.notDeepEqual([...a.getAttribute('position').array],[...b.getAttribute('position').array]);
});

test('far islands use fogged vertex-color geometry; all tracked meshes and materials dispose', () => {
  const root=new THREE.Group();
  // Far shells are independent of the detailed island material library.
  const mats={} as CatMaterialLibrary;
  const manager=createArchipelagoIslandManager(root,mats);
  assert.equal(root.children.length,ARCHIPELAGO_OFFSHORE_IDS.length);
  assert.equal(manager.getMountedIslandId(),'lighthouse-port');
  const geos=new Set<THREE.BufferGeometry>();
  const materials=new Set<THREE.Material>();
  let disposedGeos=0,disposedMats=0,shells=0;
  root.traverse(obj=>{
    if(obj instanceof THREE.Mesh){
      geos.add(obj.geometry);
      for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
        materials.add(m);
        const foggable=m as THREE.MeshLambertMaterial;
        assert.notEqual(foggable.fog,false);
      }
      if(obj.geometry.index?.count===408*3){
        shells++;
        assert.equal((obj.material as THREE.MeshLambertMaterial).vertexColors,true);
      }
    }
  });
  assert.equal(shells,8);
  for(const g of geos)g.addEventListener('dispose',()=>disposedGeos++);
  for(const m of materials)m.addEventListener('dispose',()=>disposedMats++);
  manager.dispose();
  assert.equal(root.children.length,0);
  assert.equal(disposedGeos,geos.size);
  assert.equal(disposedMats,materials.size);

});

test('outer mountain nodes are retained once; ridge materials fog; widened ocean covers rendered bounds', () => {
  const scene=new THREE.Scene();
  const handle=createOuterMountainRing(scene);
  scene.updateMatrixWorld(true);
  const nodes=generateOuterMountainRingSpecs();
  assert.equal(handle.nodeCount,nodes.length);
  let ridgeCount=0;
  for(const child of handle.group.children){
    if(child instanceof THREE.InstancedMesh && child.geometry.index?.count===56*3 && child.geometry.hasAttribute('color')){
      ridgeCount+=child.count;
      const mat=child.material as THREE.MeshStandardMaterial;
      assert.ok(mat.vertexColors && mat.fog);
    }
  }
  assert.equal(ridgeCount,nodes.filter(n=>['cliff-wall','alpine-peak'].includes(n.layer)).length);
  const bounds=new THREE.Box3().setFromObject(handle.group);
  assert.ok(bounds.min.x>=-710 && bounds.max.x<=730,bounds.min.x+','+bounds.max.x);
  assert.ok(bounds.min.z>=-200 && bounds.max.z<=840,bounds.min.z+','+bounds.max.z);
  const geos=new Set<THREE.BufferGeometry>(), materials=new Set<THREE.Material>();
  let gd=0,md=0;
  handle.group.traverse(obj=>{if(obj instanceof THREE.Mesh){
    geos.add(obj.geometry);
    for(const m of Array.isArray(obj.material)?obj.material:[obj.material])materials.add(m);
  }});
  for(const g of geos)g.addEventListener('dispose',()=>gd++);
  for(const m of materials)m.addEventListener('dispose',()=>md++);
  handle.dispose();
  assert.equal(scene.children.length,0);assert.equal(gd,geos.size);assert.equal(md,materials.size);
});

test('ferry actual extruded top surfaces are noncoplanar while original deck stays 0.590m', () => {
  const ship=createCustomShip({archetype:'ferry',playerCockpit:true});
  const extruded=ship.group.children.filter((obj):obj is THREE.Mesh=>obj instanceof THREE.Mesh && obj.geometry instanceof THREE.ExtrudeGeometry);
  assert.equal(extruded.length,3);
  const tops=extruded.map(mesh=>{
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.max.y+mesh.position.y;
  });
  assert.ok(Math.abs(tops[0]-0.540)<1e-6);
  assert.ok(Math.abs(tops[1]-0.590)<1e-6);
  assert.ok(Math.abs(tops[2]-0.560)<1e-6);
  assert.ok(tops[2]-tops[0]>0.019 && tops[1]-tops[2]>0.029);
  ship.dispose();
});
