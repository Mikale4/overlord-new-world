import test from 'node:test';
import assert from 'node:assert/strict';
import { CoopNPC } from '../js/game/coopnpc.js';
import { Entities, carneWell } from '../js/game/entities.js';
import { World } from '../js/world/world.js';
import { findPath } from '../js/game/physics.js';

function peer(key){
  const handlers={}, players=new Map(), npc=new Map();
  const g={S:{npcs:{ainz:{}}},mode:'explore',entities:{npc}};
  const C={players,meKey:key,host:key==='H',guest:key!=='H',hostKey:()=> 'H',mapId:()=> 'world',
    person:k=>players.get(k),on:(k,f)=>handlers[k]=f,listen:(k,f)=>handlers[k]=f,
    send:(k,m)=>players.get(k).handlers[m.k](key,m)};
  const e={npcId:'ainz',state:'walk',yaw:1.2,body:{pos:{x:474,y:27,z:441},vel:{}}};
  npc.set('ainz',e);
  return {key,handlers,C,e,av:{m:'world',x:475,z:440},motion:new CoopNPC(g,C)};
}
test('host wins over guest poses, leaving or changing maps releases local movement',()=>{
  const h=peer('H'), a=peer('A'), b=peer('B');
  for(const p of [h,a,b]) for(const q of [h,a,b]) if(p!==q) p.C.players.set(q.key,q);
  b.e.body.pos.x=470;
  a.e.body.pos.x=480;
  a.motion.tick();
  assert.ok(b.motion.follow(b.e,.1));
  assert.equal(b.e.body.pos.x,480);
  h.motion.tick();
  assert.ok(b.motion.follow(b.e,.1));
  assert.deepEqual(b.e.body.pos,h.e.body.pos);
  assert.equal(b.e.yaw,1.2);
  b.handlers.left('H');
  assert.equal(b.motion.follow(b.e,.1),false);
  assert.equal(b.e.needPath,true);
  b.C.mapId=()=> 'city:capital';
  h.motion.next=0;
  h.motion.tick();
  assert.equal(b.motion.follow(b.e,.1),false);
});
test('Carne Day 2 evening and subsequent schedules avoid the well, including paths across the village',()=>{
  const world=new World({});
  world.getChunk(14,13);
  const E=Object.create(Entities.prototype);
  E.g={world,S:{flags:{}}};
  for(let day=2;day<=60;day++){
    const t=E.npcTarget({id:'ainz',role:'hero',place:'carne'},20+40/60,day);
    assert.ok(!carneWell(t.x,t.z));
  }
  const path=findPath(world,467,27,440,473,27,440,600,carneWell);
  assert.ok(path.complete);
  assert.ok(path.every(p=>!carneWell(p.x,p.z)));
});
