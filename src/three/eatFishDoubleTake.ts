import * as THREE from 'three';
import type { SceneSpec } from '../types/learning';
import type { CatRig } from './catModel';

export const EAT_FISH_DURATION = 2.6;
export const EAT_FISH_CAT_BASE_POS = { x: -0.22, y: 0, z: 0.15 };
export const EAT_FISH_CAT_SCALE = .98;
export const FISH_BOWL_CENTER = { x: .68, y: 0, z: .45 };
export const FISH_REST_POS = new THREE.Vector3(FISH_BOWL_CENTER.x, .3925, FISH_BOWL_CENTER.z);
export const EAT_FISH_YAW = Math.atan2(.9, .3);
export const FISH_REST_ROT_Y = EAT_FISH_YAW - Math.PI / 2;
const LIP = new THREE.Vector3(0, -.072, .442);

export function isFirstLessonFishDoubleTake(spec: SceneSpec): boolean {
  return spec.sceneId === 'fish-meal' && spec.action === 'eatFish' &&
    spec.showToyItem === true && !spec.propItem && spec.gagEffect === 'doubleTake' &&
    !/\b(empty|missing|no fish|finished|clean .* plate)\b/i.test(`${spec.accessibleText} ${spec.caption}`);
}
export interface EatFishSample {
  catRotY: number; bodyY: number; bodyPitchX: number; bodyScaleY: number;
  headPitchX: number; headRollZ: number; eyeScaleY: number; earAngle: number;
  tailAngle: number; armX: number; armZ: number; cheekBlush: number;
  fishScale: number; fishVisible: boolean;
  phase: 'rest'|'doubleTake'|'lean'|'bite'|'satisfied';
}
const smooth = (t: number) => { t=THREE.MathUtils.clamp(t,0,1); return t*t*(3-2*t); };
const lerp = THREE.MathUtils.lerp;
export function createEatFishSample(): EatFishSample {
  return {catRotY:.92,bodyY:0,bodyPitchX:0,bodyScaleY:1,headPitchX:.12,headRollZ:0,eyeScaleY:1,earAngle:.28,tailAngle:0,armX:-.1,armZ:.1,cheekBlush:0,fishScale:1,fishVisible:true,phase:'rest'};
}
// Endpoint-preserving variant of Helium's five-act sampler. The fish remains
// seated on the bowl until the cat's lips arrive, rather than flying upward.
export function sampleEatFishDoubleTake(p: number, reduced: boolean, o: EatFishSample): EatFishSample {
  p=THREE.MathUtils.clamp(p,0,1);
  o.catRotY=EAT_FISH_YAW; o.bodyY=0; o.bodyPitchX=.04; o.bodyScaleY=1;
  o.headPitchX=.24; o.headRollZ=0; o.eyeScaleY=1; o.earAngle=.2;
  o.tailAngle=0; o.armX=-.18; o.armZ=.12; o.cheekBlush=0; o.fishScale=1;
  o.fishVisible=true; o.phase='rest';
  if (reduced) {o.catRotY=.92;o.bodyPitchX=.02;o.headPitchX=.14;o.eyeScaleY=.65;return o;}
  if (p<.14) {
    const u=smooth(p/.14);
    o.catRotY=lerp(.92,EAT_FISH_YAW,u);
    o.bodyPitchX=lerp(.02,.04,u);o.headPitchX=lerp(.12,.24,u);
    o.earAngle=lerp(.28,.2,u);o.armX=lerp(-.1,-.18,u);
    o.armZ=lerp(.1,.12,u);o.tailAngle=Math.sin(u*Math.PI*2)*.14;
  } else if(p<.36) {
    const u=(p-.14)/.22, env=Math.sin(u*Math.PI);
    o.phase='doubleTake';o.catRotY=EAT_FISH_YAW-env*.38;o.bodyY=env*.07;o.bodyPitchX=.04-env*.06;o.bodyScaleY=1+env*.04;
    o.headPitchX=lerp(.24,-.14,env);o.headRollZ=Math.sin(u*Math.PI*2)*.18;
    o.eyeScaleY=lerp(1,1.32,env);o.earAngle=lerp(.2,.12,env);
    o.armX=-.18-env*.16;o.armZ=.12+env*.06;o.tailAngle=env*Math.sin(u*Math.PI*3)*.24;
  } else if(p<.56) {
    const u=smooth((p-.36)/.2);
    o.phase='lean';o.bodyY=lerp(0,.20,u);o.bodyPitchX=lerp(.04,.75,u);o.bodyScaleY=lerp(1,.92,u);
    o.headPitchX=lerp(.24,.275,u);o.eyeScaleY=lerp(1,.85,u);o.earAngle=lerp(.2,.24,u);
    o.armX=lerp(-.18,-.28,u);o.tailAngle=Math.sin(u*Math.PI*2)*.2;
  } else if(p<.72) {
    const u=(p-.56)/.16, chomp=Math.sin(u*Math.PI*4);
    o.phase='bite';o.bodyY=.20;o.bodyPitchX=.75;o.bodyScaleY=.92;
    o.headPitchX=.275+chomp*.012;o.headRollZ=chomp*.006;
    o.eyeScaleY=lerp(.85,.24,smooth(u));o.earAngle=.24+Math.abs(chomp)*.05;
    o.armX=-.28;o.cheekBlush=smooth(u)*.75;
    o.fishScale=1-smooth(u);o.fishVisible=o.fishScale>.015;
    o.tailAngle=Math.sin(u*Math.PI*4)*.24;
  } else {
    const u=smooth((p-.72)/.28);
    o.phase='satisfied';o.catRotY=lerp(EAT_FISH_YAW,.96,u);
    o.bodyY=lerp(.20,0,u);o.bodyPitchX=lerp(.75,.02,u);o.bodyScaleY=lerp(.92,1,u);
    o.headPitchX=lerp(.275,-.04,u);o.headRollZ=lerp(0,.12,u);
    o.eyeScaleY=lerp(.24,.38,u);o.earAngle=lerp(.24,.28,u)+Math.sin(u*Math.PI*4)*.06*(1-u);
    o.armX=lerp(-.28,-.08,u);o.cheekBlush=lerp(.75,.45,u);
    o.fishScale=0;o.fishVisible=false;o.tailAngle=Math.sin(u*Math.PI*4)*.26*(1-u);
  }
  return o;
}

export function createEatFishPoseRenderer() {
  const muzzle = new THREE.Vector3();
  return (rig: CatRig, fish: THREE.Group, sample: EatFishSample) => {
    rig.root.rotation.y=sample.catRotY;
    rig.bodyPivot.position.y=sample.bodyY;
    rig.bodyPivot.rotation.set(sample.bodyPitchX,0,0);
    rig.bodyPivot.scale.set(1,sample.bodyScaleY,1);
    rig.headGroup.rotation.set(sample.headPitchX,0,sample.headRollZ);
    rig.leftEye.scale.y=rig.rightEye.scale.y=sample.eyeScaleY;
    rig.leftEar.rotation.z=sample.earAngle;rig.rightEar.rotation.z=-sample.earAngle;
    rig.tailPivot.rotation.set(0,sample.tailAngle,0);
    rig.leftArm.rotation.set(sample.armX,0,-sample.armZ);
    rig.rightArm.rotation.set(sample.armX,0,sample.armZ);
    rig.pinkBlushGroup.visible=rig.pinkBlushGroup.visible||sample.cheekBlush>.15;
    fish.position.copy(FISH_REST_POS);fish.rotation.set(0,FISH_REST_ROT_Y,0);
    // The top of the seated fish contacts the real lip. During the bite,
    // shrink toward that contact point, keeping the fish outside the face.
    if((sample.phase==='bite' || sample.phase==='satisfied') && fish.parent) {
      muzzle.copy(LIP);rig.headGroup.localToWorld(muzzle);fish.parent.worldToLocal(muzzle);
      fish.position.lerpVectors(muzzle,FISH_REST_POS,sample.fishScale);
    }
    fish.scale.setScalar(sample.fishScale);
    fish.visible=fish.visible&&sample.fishVisible;
  };
}
