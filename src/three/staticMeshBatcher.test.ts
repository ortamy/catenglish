import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batchStaticMeshesByMaterial } from './staticMeshBatcher.ts';

function mesh(mat: THREE.Material, x: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1,2,3),mat);
  m.position.x=x; m.rotation.y=.4; m.scale.set(.75, 1.2, 1.4);
  m.castShadow=true; m.receiveShadow=true;
  return m;
}
test('indexed transforms, normals, UVs, triangle count, position and disposal preserved',()=>{
  const scene=new THREE.Group(), root=new THREE.Group(), g=new THREE.Group();
  scene.position.set(10,2,3); root.rotation.y=.7; scene.add(root); root.add(g);
  g.position.set(3,2,4); g.rotation.x=.2;
  const mat=new THREE.MeshStandardMaterial(), a=mesh(mat,1), b=mesh(mat,3);
  g.add(a,b); scene.updateMatrixWorld(true);
  const pos: number[][]=[], nrm:number[][]=[], uv:number[][]=[];
  for(const m of [a,b]) {
    const p=m.geometry.getAttribute('position'), n=m.geometry.getAttribute('normal'), u=m.geometry.getAttribute('uv');
    const nm=new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for(let i=0;i<p.count;i++){
      pos.push(new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld).toArray());
      nrm.push(new THREE.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(nm).toArray());
      uv.push([u.getX(i),u.getY(i)]);
    }
  }
  let oldDisposed=0, newDisposed=0;
  a.geometry.addEventListener('dispose',()=>oldDisposed++);
  const result=batchStaticMeshesByMaterial(root);
  assert.equal(result.mergedSourceCount,2); assert.equal(result.batchCount,1);
  const m=result.createdMeshes[0]; assert.equal(m.material,mat); assert.ok(m.castShadow&&m.receiveShadow);
  const p=m.geometry.getAttribute('position'), n=m.geometry.getAttribute('normal'), u=m.geometry.getAttribute('uv');
  assert.equal(p.count,48); assert.equal(m.geometry.index?.count,72); assert.equal(g.children.length,0);
  scene.updateMatrixWorld(true);
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
    assert.ok(v.distanceTo(new THREE.Vector3(...pos[i]))<1e-5);
    const nv=new THREE.Vector3().fromBufferAttribute(n,i).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(m.matrixWorld));
    assert.ok(nv.distanceTo(new THREE.Vector3(...nrm[i]))<1e-5);
    assert.deepEqual([u.getX(i),u.getY(i)],uv[i]);
  }
  m.geometry.addEventListener('dispose',()=>newDisposed++);
  result.dispose(); result.dispose(); assert.equal(newDisposed,1); assert.equal(oldDisposed,0);
  assert.equal(result.group.parent,null); a.geometry.dispose(); assert.equal(oldDisposed,1);
});
test('skip unsupported entire subtrees and inherited state rather than stripping child state',()=>{
  const root=new THREE.Group(), mat=new THREE.MeshStandardMaterial();
  const cases=[
    (m:THREE.Mesh)=>{m.userData.trialId='trial';},
    (m:THREE.Mesh)=>{m.visible=false;},
    (m:THREE.Mesh)=>{m.renderOrder=3;},
    (m:THREE.Mesh)=>{m.layers.set(3);},
    (m:THREE.Mesh)=>{m.scale.x=-1;},
    (m:THREE.Mesh)=>{m.geometry.setAttribute('uv2',m.geometry.getAttribute('uv').clone());},
    (m:THREE.Mesh)=>{m.material=new THREE.MeshStandardMaterial({transparent:true});},
    (m:THREE.Mesh)=>{m.material=[mat,mat];},
    (m:THREE.Mesh)=>{m.onBeforeRender=()=>{};},
    (m:THREE.Mesh)=>{m.geometry.morphAttributes.position=[m.geometry.getAttribute('position').clone()];},
  ];
  const groups=cases.map(set=>{const g=new THREE.Group(), a=mesh(mat,1), b=mesh(mat,2);set(a);g.add(a,b);root.add(g);return g;});
  const skip=new THREE.Group(); skip.add(mesh(mat,1),mesh(mat,2));root.add(skip);
  const result=batchStaticMeshesByMaterial(root,{skipObjects:new Set([skip])});
  assert.equal(result.batchCount,0); assert.ok(groups.every(g=>g.children.length===2));assert.equal(skip.children.length,2);
});
test('spatial cells and vertex cap preserve singletons and incompatible layouts',()=>{
  const root=new THREE.Group(), mat=new THREE.MeshStandardMaterial();
  const a=mesh(mat,1), b=mesh(mat,2), c=mesh(mat,3), far=mesh(mat,50);
  root.add(a,b,c,far);
  const r=batchStaticMeshesByMaterial(root,{maxVertices:48});
  assert.equal(r.mergedSourceCount,2);assert.equal(r.createdGeos[0].getAttribute('position').count,48);
  assert.equal(c.parent,root);assert.equal(far.parent,root);r.dispose();
});

import {createArchipelagoIslandManager} from './archipelagoIslandProps.ts';
import {createCatMaterialLibrary} from './catMaterials.ts';
function withMockCanvasDocument<T>(fn: () => T): T {
  const prevDoc = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = {
    createElement() {
      return {
        width: 256,
        height: 256,
        style: {},
        getContext() {
          return {
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            font: '',
            textAlign: '',
            textBaseline: '',
            globalAlpha: 1,
            shadowColor: '',
            shadowBlur: 0,
            fillRect() {},
            clearRect() {},
            strokeRect() {},
            beginPath() {},
            closePath() {},
            moveTo() {},
            lineTo() {},
            roundRect() {},
            rect() {},
            clip() {},
            arc() {},
            ellipse() {},
            quadraticCurveTo() {},
            bezierCurveTo() {},
            fill() {},
            stroke() {},
            save() {},
            restore() {},
            translate() {},
            rotate() {},
            scale() {},
            fillText() {},
            strokeText() {},
            setLineDash() {},
            createLinearGradient() {
              return { addColorStop() {} };
            },
            createRadialGradient() {
              return { addColorStop() {} };
            },
            createPattern() {
              return {};
            },
            getImageData() {
              return { data: new Uint8ClampedArray(256 * 256 * 4) };
            },
            putImageData() {},
            drawImage() {},
            measureText() {
              return { width: 10 };
            },
          };
        },
      };
    },
  };
  try {
    return fn();
  } finally {
    if (prevDoc === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      (globalThis as { document?: unknown }).document = prevDoc;
    }
  }
}

test('actual Compass island repeated LOD mounts preserve quest hit references and dispose merged assets once',()=>{
  withMockCanvasDocument(()=>{
    const scene = new THREE.Group(), mats=createCatMaterialLibrary(1);
    const manager=createArchipelagoIslandManager(scene,mats);
    for(let i=0;i<3;i++){
      manager.syncLod('lighthouse-port','compass-atoll',.65);
      assert.equal(manager.getMountedIslandId(),'compass-atoll');
      const hits=manager.getActiveLostCompassHitMeshes();
      assert.ok(hits.length>0);
      scene.updateMatrixWorld(true);
      for(const hit of hits){
        assert.ok(hit.userData.lostCompassStep);assert.ok(hit.parent);
        const pos=hit.getWorldPosition(new THREE.Vector3());
        const ray=new THREE.Raycaster(pos.clone().add(new THREE.Vector3(0,5,0)),new THREE.Vector3(0,-1,0));
        assert.ok(ray.intersectObject(hit).length>0, 'real quest target remains raycastable');
      }
      const geos=new Set<THREE.BufferGeometry>();
      scene.traverse(o=>{if(o.name==='StaticBatchedMeshes')o.traverse(m=>{if(m instanceof THREE.Mesh) geos.add(m.geometry);});});
      assert.ok(geos.size>0,'actual Compass static dressing must create batches');
      let disposed=0;geos.forEach(g=>g.addEventListener('dispose',()=>disposed++));
      manager.updateIdle(1,false);manager.syncLod('compass-atoll','lighthouse-port',1);
      assert.equal(manager.getActiveLostCompassHitMeshes().length,0);assert.equal(disposed,geos.size);
    }
    manager.dispose();mats.dispose();
  });
});
