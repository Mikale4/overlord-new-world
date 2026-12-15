import test from 'node:test';
import assert from 'node:assert/strict';
import * as CH from '../js/rpg/character.js';
import {spawnRimuru,rimuruHour,bond,requiredTrust,absorb,appearance} from '../js/sim/rimuru.js';
import {predator} from '../js/cine/scenes/predator.js';
import {presetModel,animate,disposeModel} from '../js/render/models.js';
import {CoopFrieren} from '../js/game/coopfrieren.js';
import * as sync from '../js/game/coopsync.js';
import {ABILITIES} from '../js/data/abilities.js';
const world=()=>({npcs:{},companions:{},party:[],player:{},t:25200,edits:[]});
test('level one, private classes and permanent personal early friendship',()=>{
  const S=world(),n=spawnRimuru(S),c=n.traveler;
  assert.equal(spawnRimuru(S),n);
  assert.equal(CH.totalLevel(c),1);
  assert.equal(c.preset,'rimuru');
  assert.ok(CH.knownAbilities(c).includes('tempest_predator'));
  const player=CH.newCharacter({id:'player',name:'Player',race:'slime',sex:'m'});
  assert.equal(CH.addClassLevel(player,'tempest_1',true),false);
  bond(player,5).trust+=8;
  assert.equal(bond(player,5).bonus,30);
  assert.equal(bond(player,80).bonus,30);
  assert.ok(requiredTrust(80)>requiredTrust(5));
});
test('Predator filters targets and repeated samples never stack copies',()=>{
  const c=spawnRimuru(world()).traveler;
  for(const id of ['ainz','unknown','bandit']) absorb(c,id,()=>0);
  assert.equal(c.predation.samples,0);
  absorb(c,'wolf',()=>.91);
  assert.equal(c.predation.samples,0);
  for(let i=0;i<10;i++) absorb(c,'wolf',()=>0);
  assert.ok(c.learned.includes('bite'));
  assert.equal(c.learned.length,new Set(c.learned).size);
});
test('hourly growth is idempotent, survives save and stops while recruited',()=>{
  let S=world();spawnRimuru(S);
  for(let h=7;h<24*130;h++){
    S.t=h*3600;rimuruHour({S},h%24);
    if(h===720){
      assert.ok(S.npcs.rimuru.lvl>=40 && S.npcs.rimuru.lvl<=55);
      S=JSON.parse(JSON.stringify(S));
    }
  }
  const n=S.npcs.rimuru,c=n.traveler;
  assert.equal(n.lvl,100);
  assert.ok(CH.knownAbilities(c).includes('tempest_raphael'));
  assert.ok(c.learned.every(k=>ABILITIES[k]&&!ABILITIES[k].superTier));
  appearance(n,c,true);assert.equal(c.preset,'rimuru_lord');
  const copy=structuredClone(n);
  rimuruHour({S},23);assert.deepEqual(n,copy);
  n.inParty=true;S.t+=3600;rimuruHour({S},0);assert.deepEqual(n.route,copy.route);
});
test('all forms animate and introductions compile',()=>{
  for(const id of ['rimuru','rimuru_human','rimuru_lord']){
    const m=presetModel(id);
    assert.ok(m.userData.height>0);
    for(const state of ['walk','idle','dead']) animate(m,.1,state);
    disposeModel(m);
    assert.deepEqual(predator({x:490,z:424},0,id).problems,[]);
  }
});
test('world snapshots carry one guest build and leave friendship private',()=>{
  const S=world(),v=world(),n=spawnRimuru(S);
  const make=(s,key)=>new CoopFrieren({S:s},{meKey:key,on(){},listen(){}},'rimuru');
  const owner=make(S,'a'),other=make(v,'b');
  S.companions.rimuru=n.traveler;delete n.traveler;n.inParty=true;
  bond(S.player,1).trust=15;owner.snapshot(S);
  sync.applyWhole(v,sync.whole(S));other.reconcile(v);
  assert.equal(v.npcs.rimuru.fellow,'a');assert.deepEqual(v.party,[]);
  assert.equal(v.player.rimuruBond,undefined);
  make(v,'a').reconcile(v);assert.deepEqual(v.party,['rimuru']);
});
