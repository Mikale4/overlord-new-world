import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';

function flatGrid(w = 13, h = 11) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
import {spawnGreyrat,research,commission} from '../js/sim/greyrat.js';
import {available,hull,exit,upkeep} from '../js/rpg/frames.js';
import {invAdd} from '../js/rpg/character.js';
function setup(){
  const n=spawnGreyrat({npcs:{},t:0});
  for(let i=0;i<7;i++)research(n);
  const u=unitFromChar(n.traveler,'ally'), foe=unitFromMonster('wolf','enemy');
  const b=new Battle({grid:flatGrid(),seed:7,allies:[u],enemies:[foe],inv:[]});
  const f=hull(b,u);
  assert.equal(b.unitAt(f.x,f.z),f);
  assert.ok(b.move(u,f.x,f.z));
  assert.ok(u.insideFrame);
  return {u,b,foe,f};
}
test('piloted hull takes hits and status, consumes mana and parks',()=>{
  const {u,b,foe,f}=setup();
  b.damage(u,10,'blunt',foe);
  assert.equal(f.hp,f.maxHp-10);
  assert.equal(u.hp,u.maxHp);
  b.applyStatus(foe,u,'burn',1,2,5,{});
  assert.equal(f.statuses[0].id,'burn');
  upkeep(b,u);
  assert.ok(u.mp<u.maxMp);
  assert.ok(exit(b,u));
  assert.equal(b.unitAt(f.x,f.z),f);
  b.damage(f,99999,'true',foe);
  assert.equal(f.alive,false);
  assert.equal(u.hp,u.maxHp);
});
test('occupied wreck shock is capped',()=>{
  const {u,b,foe,f}=setup();
  b.damage(u,99999,'true',foe);
  assert.equal(f.hp,0);
  assert.equal(u.insideFrame,false);
  assert.equal(u.hp,u.maxHp-Math.ceil(u.maxHp*.2));
});
test('commission checks trust and limits the buyer to the harness',()=>{
  const player=spawnGreyrat({npcs:{},t:0}).traveler;
  player.id='player';
  const S={player,inv:[]};
  invAdd(S.inv,'iron_ingot',8);
  commission(S);
  assert.deepEqual(available(player),[]);
  player.greyratTrust=60;
  commission(S);
  assert.deepEqual(available(player),['field']);
});
test('Gatling fires while boarded and exit removes the weapon',()=>{
  const {u,b,foe}=setup();
  foe.x=u.x+3;foe.z=u.z;
  const mp=u.mp;
  assert.ok(b.act(u,'frame_fire',foe.x,foe.z));
  assert.equal(u.mp,mp-18);
  assert.ok(b.act(u,'frame_exit',u.x,u.z));
  assert.ok(b.canUse(u,'frame_fire'));
});
test('control effects reach the pilot and an empty tank forces exit',()=>{
  for(const id of ['sleep','fear','stun','charm']){
    const {u,b,foe,f}=setup();
    b.applyStatus(foe,u,id,1,2,1,{irresistible:true});
    assert.ok(u.statuses.some(s=>s.id===id),id);
    assert.equal(f.statuses.length,0);
    u.mp=1;
    upkeep(b,u);
    assert.ok(!u.insideFrame && f.alive);
  }
});
test('one selected suit deploys at endgame and MK ranks are private',()=>{
  const n=spawnGreyrat({npcs:{},t:0});
  for(let i=0;i<37;i++)research(n);
  const c=n.traveler;
  assert.deepEqual(available(c),['one','two','three','zero']);
  c.frame='two';
  const u=unitFromChar(c,'ally');
  const b=new Battle({grid:flatGrid(),seed:3,allies:[u],enemies:[unitFromMonster('wolf','enemy')],inv:[]});
  assert.equal(b.units.filter(t=>t.pilot).length,1);
  assert.equal(hull(b,u).name,'MK II');
  c.id='player';delete c.classes.mk_pilot;
  assert.equal(addClassLevel(c,'mk_pilot',true),false);
});
