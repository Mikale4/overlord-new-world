import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';

function flatGrid(w = 13, h = 11) {
  return { w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) };
}
import {spawnGreyrat,research,firstStop} from '../js/sim/greyrat.js';
import {available,hull,exit,upkeep} from '../js/rpg/frames.js';
function setup(){
  const n=spawnGreyrat({npcs:{},t:0});
  for(let i=0;i<7;i++)research(n);
  const u=unitFromChar(n.traveler,'ally'), foe=unitFromMonster('wolf','enemy');
  const b=new Battle({grid:flatGrid(),seed:7,allies:[u],enemies:[foe],inv:[]});
  const f=hull(b,u);
  if(u.s.art)u.s.art={}; // (no free casts and echoes by luck: the class tree's passives)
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
test('one selected suit deploys at endgame and MK ranks are private', OLD,()=>{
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
import {CoopBattle,packUnit,battleHash} from '../js/game/coopbattle.js';
import {TempestIntro} from '../js/game/cooptempest.js';
import {meetRudeus,quagmire} from '../js/cine/scenes/quagmire.js';
import {presetModel} from '../js/render/models.js';
import {board} from '../js/rpg/frames.js';

test('day one varies with world creation and stays stable after loading',()=>{
  const starts=new Set();
  for(let created=1;created<=50;created++)starts.add(firstStop({created,seed:42}));
  assert.equal(starts.size,5);
  const S={created:17,npcs:{},t:0};
  const n=spawnGreyrat(S);
  assert.equal(n.route.stop,firstStop(S));
  n.route.x++;
  assert.deepEqual(spawnGreyrat(structuredClone(S)).route,n.route);
});
test('legacy harness flags and other units cannot grant access',()=>{
  const {u,b,foe,f}=setup();
  exit(b,u);
  foe.ref={id:'player',fieldHarness:true};
  assert.deepEqual(available(foe.ref),[]);
  board(b,foe,f);
  assert.ok(f.alive && !foe.insideFrame);
});
test('four outfits and distinct frame meshes',()=>{
  const n=spawnGreyrat({npcs:{},t:0}), looks=new Set();
  for(let i=0;i<38;i++){
    looks.add(n.traveler.preset);
    research(n);
  }
  assert.equal(looks.size,4);
  for(const name of looks)assert.deepEqual(quagmire(n.route,0,name).problems,[]);
  for(const names of [looks,['one','two','three','zero'].map(k=>'magic_frame_'+k)]){
    const sizes=new Set();
    for(const name of names){
      let count=0;
      presetModel(name).traverse(m=>{if(m.isMesh)count+=m.geometry.attributes.position.count});
      sizes.add(count);
    }
    assert.equal(sizes.size,4);
  }
});
test('mid-fight reinforcement deploys once, reconnect keeps pilot and wreck state',async()=>{
  const {u,b}=setup();
  const r=structuredClone(u.ref);
  b.units=b.units.filter(t=>t.side==='enemy');
  b.coop={players:[]};b.invs={};
  const v={busy:false,play:async()=>{},renderUI(){}};
  const net=Object.assign(Object.create(CoopBattle.prototype),{C:{meKey:'p'},g:{battleView:v}});
  const pilot=unitFromChar(r,'ally',{uid:'p~rudeus'});
  net.applyJoin(b,{key:'p',units:[packUnit(pilot)],chars:{[pilot.uid]:r},bag:[]});
  const a=b.units.find(t=>t.uid===pilot.uid),f=hull(b,a);
  assert.equal(f.owner,'p');
  assert.equal(f.model,'magic_frame_one');
  assert.ok(b.move(a,f.x,f.z));
  b.damage(a,12,'true',null);
  const remote=net.unpack(JSON.parse(JSON.stringify(net.pack(b))));
  assert.equal(battleHash(remote),battleHash(b));
  const copy=remote.units.find(t=>t.uid===a.uid);
  assert.ok(copy.insideFrame);
  hull(remote,copy).occupied=false;
  assert.notEqual(battleHash(remote),battleHash(b));
  hull(remote,copy).occupied=true;
  for(const [world,p] of [[b,a],[remote,copy]]){
    upkeep(world,p);
    world.damage(p,999999,'true',null);
    assert.equal(hull(world,p).hp,0);
    assert.ok(!p.insideFrame);
  }
  assert.equal(battleHash(remote),battleHash(b));
});
test('two viewers share the host intro, advance and skip',()=>{
  const peers={};
  for(const key of ['host','guest']){
    const events={},model={visible:true},pos={x:0,y:0,z:0};
    const g={S:{player:{},npcs:{rudeus:{alive:true,route:pos,preset:'rudeus_road',traveler:{}}}},mode:'explore',ui:{modalOpen:()=>false},world:{raycast:()=>false},entities:{npc:new Map([['rudeus',{model,body:{pos}}]])},player:{body:{pos:{...pos,z:1}}},playCinema(scene,opts){
      return this.cinema={T:0,seek(t){this.T=t},skip(){opts.onEnd({skipped:true});g.cinema=null}};
    }};
    const C=g.coop={online:true,host:key==='host',guest:key==='guest',rudeus:{},listen(){},person:()=>true,hostKey:()=>'host',on:(k,f)=>events[k]=f,send:(to,m)=>peers[to==='*'?'guest':to].events[m.k](key,m)};
    peers[key]={g,events,model};
    C.greyratIntro=new TempestIntro(g,C,'rudeus',quagmire,meetRudeus,'metGreyrat');
  }
  meetRudeus(peers.guest.g);
  assert.equal(peers.host.g.cinema.tempestId,peers.guest.g.cinema.tempestId);
  peers.guest.g.cinema.onAdvance(3);
  assert.ok(peers.host.g.cinema.T>=3);
  peers.host.g.cinema.skip();
  for(const {g,model} of Object.values(peers))assert.ok(g.S.player.metGreyrat&&model.visible);
});
test('100 current MP boards even an expensive suit, 99 does not',()=>{
  const {b,u,f}=setup();
  exit(b,u); u.moved=false;
  u.mp=99;
  assert.equal(b.move(u,f.x,f.z),false);
  board(b,u,f);
  assert.ok(!u.insideFrame);
  u.mp=100;
  assert.ok(b.move(u,f.x,f.z));
  upkeep(b,u);
  assert.equal(u.mp,0);
  assert.ok(!u.insideFrame&&f.alive);
  assert.equal(Math.max(Math.abs(u.x-f.x),Math.abs(u.z-f.z)),1);
});
test('the last Gatling burst powers down immediately on both peers',()=>{
  const {b,u,foe}=setup();
  foe.x=u.x+3;foe.z=u.z;u.mp=18;
  const net=Object.assign(Object.create(CoopBattle.prototype),{C:{meKey:'p'},g:{}});
  const remote=net.unpack(net.pack(b));
  for(const world of [b,remote]){
    const p=world.units.find(v=>v.uid===u.uid),f=hull(world,p);
    assert.ok(world.act(p,'frame_fire',foe.x,foe.z));
    assert.ok(f.alive&&!p.insideFrame&&!f.occupied);
    assert.equal(p.mp,0);
    assert.equal(Math.max(Math.abs(p.x-f.x),Math.abs(p.z-f.z)),1);
    assert.equal(world.unitAt(f.x,f.z),f);
  }
  assert.equal(battleHash(b),battleHash(remote));
});
import {CoopFrieren} from '../js/game/coopfrieren.js';
import * as sync from '../js/game/coopsync.js';
import { OLD } from './when.mjs';
test('world sync restores the chosen model only to the recruiting account',()=>{
  const world=()=>({npcs:{},companions:{},party:[],player:{},t:25200,edits:[]});
  const S=world(),v=world(),n=spawnGreyrat(S);
  for(let i=0;i<12;i++)research(n);
  const make=(s,key)=>new CoopFrieren({S:s},{meKey:key,on(){},listen(){}},'rudeus');
  n.traveler.frame='two';
  S.companions.rudeus=n.traveler;delete n.traveler;n.inParty=true;
  make(S,'a').snapshot(S);
  sync.applyWhole(v,sync.whole(S));make(v,'b').reconcile(v);
  assert.deepEqual(v.party,[]);
  make(v,'a').reconcile(v);
  assert.equal(v.companions.rudeus.frame,'two');
  assert.equal(v.companions.rudeus.preset,'rudeus_academy');
});
test('blocked emergency exit keeps the powered-down suit on its square',()=>{
  const {b,u,f}=setup();
  const {x,z}=u;
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
    if((dx||dz)&&b.inside(x+dx,z+dz))b.grid.blocked[b.idx(x+dx,z+dz)]=1;
  u.mp=0;
  upkeep(b,u);
  assert.equal(b.unitAt(x,z),f);
  assert.equal(Math.max(Math.abs(u.x-x),Math.abs(u.z-z)),2);
  assert.ok(!u.insideFrame);
});
