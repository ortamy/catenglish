import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialProgress } from './progressEngine';
import { accountProgressScope, consumeGuestProgress, hasAccountProgress, loadProgress, saveProgress } from './storage';

test('guest and authenticated account caches remain independent on a shared browser', () => {
  const entries = new Map<string,string>();
  const old = Object.getOwnPropertyDescriptor(globalThis,'window');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{
    getItem:(key:string)=>entries.get(key)??null,
    setItem:(key:string,value:string)=>entries.set(key,value),
    removeItem:(key:string)=>entries.delete(key),
  }}});
  try {
    const accountA = accountProgressScope({email:'A@example.test',playerId:'same-player'});
    const accountB = accountProgressScope({email:'B@example.test',playerId:'same-player'});
    assert.notEqual(accountA,accountB);
    assert.equal(accountA,accountProgressScope({email:'a@example.test',playerId:'same-player'}));
    assert.equal(hasAccountProgress(accountA),false);
    const guest = {...createInitialProgress('teens'),xp:12};
    const a = {...createInitialProgress('adults'),xp:98};
    const b = {...createInitialProgress('kids'),xp:3};
    saveProgress(guest); saveProgress(a,accountA); saveProgress(b,accountB);
    assert.equal(loadProgress().xp,12);
    assert.equal(loadProgress(accountA).xp,98);
    assert.equal(loadProgress(accountB).xp,3);
    assert.equal(hasAccountProgress(accountA),true);
    consumeGuestProgress();
    assert.equal(loadProgress().xp,0);
    assert.equal(loadProgress(accountA).xp,98);
    assert.equal(loadProgress(accountB).xp,3);
  } finally {
    if(old) Object.defineProperty(globalThis,'window',old); else Reflect.deleteProperty(globalThis,'window');
  }
});
