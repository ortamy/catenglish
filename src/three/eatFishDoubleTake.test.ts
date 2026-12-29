import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import type { CatMaterialLibrary } from './catMaterials';
import { buildCatRig } from './catModel';
import { LESSONS_12 } from '../data/lessons12';
import { CURRICULUM_LESSONS } from '../data/curriculum';
import { getActionMotion } from './sceneMotion';
import { createEatFishSample, createEatFishPoseRenderer, sampleEatFishDoubleTake, isFirstLessonFishDoubleTake, FISH_REST_POS, FISH_REST_ROT_Y, EAT_FISH_DURATION } from './eatFishDoubleTake';

test('only explicitly opted-in first positive fish shots have the gag duration', () => {
  const first = LESSONS_12[0];
  const yes = first.defaultScene;
  assert.ok(isFirstLessonFishDoubleTake(yes));
  assert.ok(isFirstLessonFishDoubleTake(first.exploreOptions[0].scene));
  assert.equal(getActionMotion(yes).duration, EAT_FISH_DURATION);
  for(const negative of [
    {...yes,gagEffect:undefined},
    {...yes,propItem:'milk' as const},
    {...yes,propItem:'treat' as const},
    {...yes,action:'lookHungry' as const},
    {...yes,showToyItem:false},
    {...yes,showToyItem:undefined},
    {...yes,accessibleText:'The bowl is empty.'},
    {...yes,caption:'No fish.'},
    ...first.exploreOptions.slice(1).map(o=>o.scene),
  ]) assert.equal(isFirstLessonFishDoubleTake(negative),false);
  assert.equal(getActionMotion({...yes,gagEffect:undefined}).duration,.9);
  // Every nested curricular scene, including contrasts/exercises: only the
  // two expressly marked first-lesson scenes are allowed to opt in.
  const matches: string[] = [];
  function visit(value: unknown, path: string) {
    if (!value || typeof value !== 'object') return;
    if ('sceneId' in value && 'action' in value && isFirstLessonFishDoubleTake(value as typeof yes)) matches.push(path);
    for (const [k,v] of Object.entries(value)) visit(v, `${path}.${k}`);
  }
  CURRICULUM_LESSONS.forEach(lesson=>visit(lesson,lesson.id));
  assert.deepEqual(matches.sort(), ['build-a-sentence.defaultScene','build-a-sentence.exploreOptions.0.scene']);

});

test('five phases continuous, replay restores fish; reduced motion retains static fish', () => {
  const sample=createEatFishSample();
  for(const boundary of [.14,.36,.56,.72]) {
    const a={...sampleEatFishDoubleTake(boundary-1e-6,false,sample)};
    const b={...sampleEatFishDoubleTake(boundary,false,sample)};
    for(const key of Object.keys(a) as (keyof typeof a)[]) if(typeof a[key]==='number') {
      assert.ok(Math.abs(Number(a[key])-Number(b[key]))<.001, `${boundary}: ${key}`);
    }
  }
  assert.equal(sampleEatFishDoubleTake(.25,false,sample).phase,'doubleTake');
  assert.ok(sample.eyeScaleY>1.2);
  assert.equal(sampleEatFishDoubleTake(.56,false,sample).fishScale,1);
  assert.ok(sampleEatFishDoubleTake(.64,false,sample).fishScale<1);
  assert.equal(sampleEatFishDoubleTake(1,false,sample).fishVisible,false);
  assert.equal(sampleEatFishDoubleTake(0,false,sample).fishVisible,true);
  assert.equal(sample.fishScale,1);
  assert.equal(sampleEatFishDoubleTake(1,true,sample).fishVisible,true);
  assert.deepEqual({...sampleEatFishDoubleTake(0,true,sample)}, {...sampleEatFishDoubleTake(1,true,sample)});
});

test('real classic cat geometry stays above floor, clear of bowl, and contacts fish at lip', () => {
  // Materials are inert test stand-ins: the actual production rig geometry
  // and world transforms are unchanged, and no browser or texture is needed.
  const mat=new THREE.MeshStandardMaterial();
  const rig=buildCatRig(new Proxy({}, {get:()=>mat}) as CatMaterialLibrary);
  rig.applyAppearance({persona:'classic'});
  const scene=new THREE.Scene(), fish=new THREE.Group();
  scene.add(rig.root,fish);
  const motion=getActionMotion(LESSONS_12[0].defaultScene);
  const rootPosition=new THREE.Vector3();
  const pose=motion.catAtProgress(0,rootPosition);
  rig.root.position.copy(rootPosition);rig.root.scale.setScalar(pose.scale);
  const sample=createEatFishSample(), apply=createEatFishPoseRenderer();
  const v=new THREE.Vector3(), yAxis=new THREE.Vector3(0,1,0);
  try {
    for(let frame=0;frame<=100;frame++) {
      const p=frame/100;
      fish.visible=true;rig.applyAppearance({persona:'classic'});
      apply(rig,fish,sampleEatFishDoubleTake(p,false,sample));
      rig.root.updateMatrixWorld(true);
      if(p<=.56) assert.ok(fish.position.distanceTo(FISH_REST_POS)<1e-8);
      rig.root.traverseVisible(o=>{
        if(!(o instanceof THREE.Mesh))return;
        const a=o.geometry.getAttribute('position');
        // The lip/nose contact meshes are allowed to touch the fish. Other
        // solid rig surfaces must not penetrate even the inset fish body.
        const isMouth=o.parent===rig.headGroup &&
          ((o.geometry instanceof THREE.TubeGeometry && o.geometry.parameters.radius===.009) ||
            (o.geometry instanceof THREE.SphereGeometry && o.geometry.parameters.radius===.036));
        for(let i=0;i<a.count;i++) {
          v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);
          assert.ok(v.y>=-.001, `floor at ${p}`);
          assert.ok(!(v.y>0 && v.y<.24 && Math.hypot(v.x-.68,v.z-.45)<.31),`bowl at ${p}`);
          if(fish.visible&&!isMouth){
            v.sub(fish.position).applyAxisAngle(yAxis,-FISH_REST_ROT_Y);
            const s=sample.fishScale;
            assert.ok((v.x/(.266*s))**2+(v.y/(.1615*s))**2+(v.z/(.1235*s))**2>=.90,`fish/body at ${p}`);
          }
        }
      });
      if(frame===56) {
        // Real mouth curve (0,-.072,.442), transformed from actual rig.
        const lip=rig.headGroup.localToWorld(new THREE.Vector3(0,-.072,.442));
        const nearTop=FISH_REST_POS.clone().add(new THREE.Vector3(0,.1615,0));
        assert.ok(lip.distanceTo(nearTop)<.035);
      }
    }
  } finally {rig.dispose();mat.dispose();}
});
