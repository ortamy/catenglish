import {test} from 'node:test';
import assert from 'node:assert/strict';
import {KIDS_ADVENTURES, kidsChoices, mergeKidsAdventureIds, recordKidsAdventure, getKidsNext} from './kidsAdventures.ts';
import {createInitialProgress} from '../engine/progressEngine.ts';
import {mergeUserProgress} from '../engine/progressMergeEngine.ts';
import {reconcileSyncedProgressWithServer} from '../engine/economySecurity.ts';

test('10 original mini-adventures, exactly three concise English words each',()=>{
  assert.equal(KIDS_ADVENTURES.length,10);
  const all=KIDS_ADVENTURES.flatMap(a=>a.words);
  assert.equal(new Set(all.map(w=>w.id)).size,30);
  for(const a of KIDS_ADVENTURES){assert.equal(a.words.length,3);assert.equal(new Set(a.words.map(w=>w.word)).size,3);for(const w of a.words){assert.ok(w.word.split(' ').length<=2); assert.equal(w.scene.caption,w.word);}}
});
test('Three answer options, correct position varies, no answer duplicated',()=>{
  for(const a of KIDS_ADVENTURES){
    const positions=[0,1,2].map(i=>{const {target,choices}=kidsChoices(a,i);assert.equal(new Set(choices.map(w=>w.id)).size,3);return choices.findIndex(w=>w.id===target.id);});
    assert.equal(new Set(positions).size,3);
  }
});
test('Stars are idempotent, allowlisted, cannot award XP or coins or change adult records',()=>{
  const old=createInitialProgress('kids');const p=recordKidsAdventure(old,'actions');
  assert.deepEqual(p.kidsAdventureCompletedIds,['actions']);
  assert.equal(p.coins,old.coins);assert.equal(p.xp,old.xp);assert.equal(p.lessonRecords,old.lessonRecords);
  assert.equal(recordKidsAdventure(p,'actions'),p);assert.equal(recordKidsAdventure(p,'not-real'),p);
  assert.deepEqual(mergeKidsAdventureIds(['review','bad',4,'actions'],['actions','places'],null),['actions','places','review']);
  assert.equal(getKidsNext(p.kidsAdventureCompletedIds!).id,'places');
});
test('Account merge and server reconciliation preserve child progress without crediting coins',()=>{
  const base=createInitialProgress('kids');
  const left=recordKidsAdventure(base,'actions');const right=recordKidsAdventure(base,'places');
  assert.deepEqual(mergeUserProgress(left,right).kidsAdventureCompletedIds,['actions','places']);
  const result=reconcileSyncedProgressWithServer({serverProgress:left,clientProgress:right,serverReferralCode:'CAT-TEST01',serverReferredByCode:null,serverReferralCount:0,serverReferralCoinsEarned:0,unseenReferralCoins:0});
  assert.deepEqual(result.kidsAdventureCompletedIds,['actions','places']);
  assert.equal(result.coins,base.coins);
});

test('All 30 fallback frames are lightweight local WebP assets',async()=>{
  const {readFile} = await import('node:fs/promises');
  for(const w of KIDS_ADVENTURES.flatMap(a=>a.words)){
    const bytes=await readFile(new URL('../../public/kids-frames/'+w.id+'.webp',import.meta.url));
    assert.equal(bytes.toString('ascii',0,4),'RIFF');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.ok(bytes.length>1000&&bytes.length<80000);
  }
});
