import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLostCompassState, resolveLostCompassSpatialEvent,
  startLostCompassFollow, stepLostCompassFollowStone, triggerLostCompassPushPlate,
  triggerLostCompassChestOpen, finishLostCompassRewardReveal, LOST_COMPASS_FOLLOW_TRAIL_OFFSETS,
  COMPASS_ATOLL_SETPIECE, computeCompassAtollBridgeDeckY
} from './lostCompassQuestEngine.ts';
import { getArchipelagoIslandPhysicsLayout,getArchipelagoIslandSpec,getArchipelagoIslandTerrainHeight } from './meowlandArchipelagoEngine.ts';
const center=getArchipelagoIslandSpec('compass-atoll').center;
const terrain=(x:number,z:number)=>getArchipelagoIslandTerrainHeight('compass-atoll',x,z);
function at(offset:{dx:number;dz:number},onBridge=false){
 const x=center.x+offset.dx,z=center.z+offset.dz;
 return {x,z,y:onBridge?computeCompassAtollBridgeDeckY(center,terrain).deckY:terrain(x,z)};
}
test('real world coordinates advance only the current Lost Compass step, sequentially',()=>{
 let s=createInitialLostCompassState();
 const pedestal=at(COMPASS_ATOLL_SETPIECE.pedestal), push=at(COMPASS_ATOLL_SETPIECE.pressurePlate), chest=at(COMPASS_ATOLL_SETPIECE.chest);
 const action=(p:typeof pedestal, requested?:'follow'|'push'|'open')=>resolveLostCompassSpatialEvent(s,p,center,terrain,requested);
 assert.equal(action(push),null); assert.equal(action(chest,'open'),null); assert.equal(action({...pedestal,y:pedestal.y-4}),null);
 assert.deepEqual(action(pedestal,'follow'),{type:'enter-follow'});
 s=startLostCompassFollow(s).nextState;
 assert.equal(action(chest),null); assert.equal(action(push,'push'),null);
 for(let i=0;i<LOST_COMPASS_FOLLOW_TRAIL_OFFSETS.length;i++){
   const stone=LOST_COMPASS_FOLLOW_TRAIL_OFFSETS[i];
   assert.deepEqual(action(at(stone,stone.onBridge)),{type:'light-stone',stoneIndex:i});
   s=stepLostCompassFollowStone(s,i).nextState;
 }
 assert.equal(s.phase,'PUSH_ACTIVE'); assert.equal(action(chest,'open'),null);
 assert.deepEqual(action(push,'push'),{type:'activate-push'});s=triggerLostCompassPushPlate(s).nextState;
 assert.equal(action(push),null);assert.deepEqual(action(chest,'open'),{type:'activate-open'});s=triggerLostCompassChestOpen(s).nextState;
 assert.equal(action(chest),null);assert.equal(s.phase,'REWARD_REVEAL');
 const result=finishLostCompassRewardReveal(s);assert.ok(result.newlyCompleted);
 assert.equal(finishLostCompassRewardReveal(result.nextState).newlyCompleted,false);
});
test('only the existing Compass gate collider changes when push is complete, closed cache remains intact',()=>{
 const closed=getArchipelagoIslandPhysicsLayout('compass-atoll'), open=getArchipelagoIslandPhysicsLayout('compass-atoll',{lostCompassGateOpen:true});
 assert.ok(closed.boxes.some(b=>b.id==='lc-temple-gate-door'));
 assert.ok(!open.boxes.some(b=>b.id==='lc-temple-gate-door'));
 assert.deepEqual(open.boxes,closed.boxes.filter(b=>b.id!=='lc-temple-gate-door'));
 assert.deepEqual(open.cylinders,closed.cylinders);assert.deepEqual(open.bounds,closed.bounds);
 assert.equal(getArchipelagoIslandPhysicsLayout('compass-atoll'),closed);
 assert.equal(getArchipelagoIslandPhysicsLayout('coral-lagoon'),getArchipelagoIslandPhysicsLayout('coral-lagoon',{lostCompassGateOpen:true}));
});
