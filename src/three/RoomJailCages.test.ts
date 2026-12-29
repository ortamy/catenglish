import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {RoomJailCages,jailVisualHeight} from './RoomJailCages';
import type {MultiplayerPlayerState} from '../types/multiplayer';
test('cage derives exact server anchor, settles, lifts on release, reduced motion and disposal',()=>{
 const scene=new THREE.Scene(),pool=new RoomJailCages(scene);
 const player={playerId:'mp_'+'a'.repeat(36),jailUntilMs:5000,pos:{x:4,y:1,z:9}} as MultiplayerPlayerState;
 pool.sync([player],null,1000,1000,false);assert.equal(scene.children.length,1);assert.ok(scene.children[0].position.y>1);
 pool.sync([player],null,1200,1600,false);assert.deepEqual(scene.children[0].position.toArray(),[4,1,9]);
 pool.sync([{...player,jailUntilMs:undefined}],null,1300,1700,false);assert.equal(scene.children.length,1);
 pool.sync([],null,1900,2000,false);assert.equal(scene.children.length,0);
 pool.sync([player],null,1000,2100,true);assert.deepEqual(scene.children[0].position.toArray(),[4,1,9]);
 pool.sync([],null,1000,2200,true);assert.equal(scene.children.length,0);
 pool.sync([player],null,1000,2300,true);pool.dispose();assert.equal(scene.children.length,0);
 assert.equal(jailVisualHeight(0,false,true),0);
});
