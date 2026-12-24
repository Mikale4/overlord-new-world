import { study, spawnFrieren, available, collect, chestKey, travelHour, upgradeFrieren, rebuildFrieren, FRIEREN_BUILD, FRIEREN_LVL } from '../js/sim/frieren.js';
import { estimate } from '../js/rpg/presence.js';
import { Entities } from '../js/game/entities.js';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { heightAt, restY } = await import('../js/world/geo.js');
const { WORLD_CHESTS } = await import('../js/data/treasure.js');
const { BLOCKS, B } = await import('../js/data/blocks.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
import { HOUR } from '../js/sim/time.js';
import * as CH from '../js/rpg/character.js';
import { npcEnemy, buildDialogue } from '../js/game/dialogue.js';
import { Auras } from '../js/render/auras.js';
import { bloom } from '../js/game/game.js';
import { meetGuest } from '../js/cine/scenes/flowers.js';
import * as T from '../vendor/three/three.module.min.js';

test('existing solo world opts in once, trusts once per day, keeps the same build after travel', OLD,()=>{
  const g=makeGame(), S=g.S;
  assert.equal(S.npcs.frieren,undefined);
  g.enableFrieren();
  const n=S.npcs.frieren, c=n.traveler;
  g.enableFrieren();
  assert.equal(S.npcs.frieren,n);
  assert.equal(CH.totalLevel(c),73);
  assert.equal(CH.knownAbilities(c).filter((id)=>!id.startsWith('uq_')).length,49);
  assert.ok(CH.knownAbilities(c).includes('uq_elf')); // and her Unique race passive, Centuries of Practice (data/unique.js)
  assert.equal(CH.effAttrs(c).int,52);
  const menu=()=>buildDialogue(g,'npc',{npc:n,ent:{}});
  for(let i=0;i<3;i++){
    menu().opts[0].fn();
    menu().opts[0].fn();
    assert.equal(n.trust,(i+1)*5);
    S.t+=24*HOUR;
  }
  menu().opts.find(o=>o.label.startsWith('Travel together')).fn();
  assert.equal(S.companions.frieren,c);
  S.t+=72*HOUR;
  travelHour(g,7);
  assert.equal(n.traveler,c);
  assert.ok(!S.party.includes(n.id));
});
test('expeditions claim only reviewed caches on arrival, including ordinary locks, once across reload',()=>{
  const S={npcs:{}}, n=spawnFrieren(S);
  const eligible=WORLD_CHESTS.filter(c=>available(S,c));
  assert.equal(eligible.length,13);
  assert.ok(WORLD_CHESTS.filter(c=>c.seal).every(c=>!available(S,c)));
  const chest=eligible.find(c=>c.lock);
  assert.ok(chest);
  n.route.x=chest.x+5;
  assert.equal(collect(S,n,chest),false);
  Object.assign(n.route,{x:chest.x,z:chest.z});
  assert.ok(collect(S,n,chest));
  const loaded=JSON.parse(JSON.stringify(S));
  assert.equal(loaded.chests[chestKey(chest)].lootedBy,'frieren');
  assert.equal(collect(loaded,loaded.npcs.frieren,chest),false);
  assert.equal(available(S,{...chest,id:'quest'}),false);
});
test('a month of independent travel grows level and spellbook without replaying hours',()=>{
  const S={created:1,npcs:{}}, n=spawnFrieren(S);
  for(let t=7;t<720;t++){
    S.t=t*HOUR;
    travelHour({S},t%24);
    travelHour({S},t%24);
  }
  assert.ok(n.lvl>65);
  assert.ok(CH.knownAbilities(n.traveler).length>=52);
  assert.ok(Object.keys(S.chests).length>0);
});
test('suppression filters danger and high spells, sight reveals them, combat stats stay intact',()=>{
  const n=spawnFrieren({npcs:{}}), u=npcEnemy(n);
  const masked=estimate(u,{},5);
  assert.equal(masked.lvl,7);
  assert.ok(masked.abilities.length<u.abilities.length);
  assert.ok(masked.hp<u.hp);
  assert.equal(estimate(u,{sightUntil:10,sight:1},5),u);
  assert.equal(estimate(u,{sightUntil:5,sight:1},5).lvl,7);
  assert.equal(u.lvl,73);
});
test('graphics obey level threshold, cap, suppression and Off for nearby martial NPCs',()=>{
  const a=new Auras(), scene=new T.Scene();
  const g={S:{npcs:{},companions:{},player:{classes:{}}},settings:{...DEFAULT_SETTINGS,auraLimit:1},mode:'explore',
    r:{scene,camera:new T.PerspectiveCamera()},player:{},entities:{list:[]}};
  for(const lvl of [29,30,70]){
    const model=new T.Group(); scene.add(model);
    model.position.x=lvl/10;
    g.S.npcs[lvl]={lvl};
    g.entities.list.push({model,npcId:lvl});
  }
  a.update(g,1);
  assert.deepEqual(a.rows.map(r=>r.model.position.x),[3]);
  g.S.npcs[30].suppression=.5;
  a.update(g,1);
  assert.equal(a.rows[0].model.position.x,7);
  g.settings.auraQuality='Off';
  a.update(g,1);
  assert.equal(a.points.visible,false);
});
test('flower introduction only on sight, cleanup and persistent flowers once on skip',()=>{
  const g=makeGame();g.enableFrieren();
  const pos={x:0,y:1,z:0}, e={body:{pos},model:{visible:true}};
  g.entities.npc.set('frieren',e);
  g.player.body.pos={x:0,y:1,z:5};
  const edits=[];
  g.world={raycast:()=>false,getBlock:(x,y,z)=>y===0?B.GRASS:x===1?B.STONE:B.AIR,setMany:ps=>edits.push(...ps)};
  let end, count=0;
  g.playCinema=(scene,opts)=>{count++;end=opts.onEnd;};
  g.camera.yaw=Math.PI;
  meetGuest(g,bloom);assert.equal(count,0);
  g.camera.yaw=0;
  meetGuest(g,bloom);assert.equal(e.model.visible,false);
  end();meetGuest(g,bloom);
  assert.equal(count,1);
  assert.equal(e.model.visible,true);
  assert.ok(edits.length && edits.every(([x,y])=>x!==1 && y===1));
});

test('a veil reduces wild detection range without changing scripted or shared encounters',()=>{
  const player=spawnFrieren({npcs:{}}).traveler;
  const S={player,t:0};
  const range=pack=>Entities.prototype.aggroOf.call({g:{S}},{aggro:10,...pack},1);
  assert.ok(range({wild:true})<10);
  assert.equal(range({story:true}),10);
  S.coop=true;
  assert.equal(range({wild:true}),10);
});

test('the game save and load path retains route, spellbook, claims and the personal introduction',()=>{
  const g=makeGame();
  g.enableFrieren();
  const n=g.S.npcs.frieren;
  const chest=WORLD_CHESTS.find(c=>available(g.S,c));
  Object.assign(n.route,{x:chest.x,z:chest.z});
  assert.ok(collect(g.S,n,chest));
  g.S.player.metFlowers=true;
  n.trust=12;
  assert.ok(g.save('1'));
  assert.ok(g.load('1'));
  const saved=g.S.npcs.frieren;
  assert.equal(saved.trust,12);
  assert.equal(saved.route.x,chest.x);
  assert.equal(g.S.player.metFlowers,true);
  assert.equal(available(g.S,chest),false);
  assert.deepEqual(CH.knownAbilities(saved.traveler),CH.knownAbilities(n.traveler));
});

function inspectCache(g, id = 'tob_oak') {
  const cache = WORLD_CHESTS.find(c => c.id === id);
  const [x,y,z] = chestKey(cache).split(',').map(Number);
  let prompt;
  g.sfx = () => {};
  g.ui.openLock = (chest, o) => { prompt = {chest, o, cache}; };
  g.openChest({x,y,z}, {loot:'tc_'+id});
  assert.ok(prompt);
  return prompt;
}

test('inspecting a locked cache leaves the race open and transfers the saved contents exactly once', () => {
  const g = makeGame(), n = spawnFrieren(g.S);
  const {chest, o, cache} = inspectCache(g);
  const gold = n.gold, coin = chest.coin, items = structuredClone(chest.items);
  Object.assign(n.route, {x:cache.x, z:cache.z});
  g.advanceTime = () => assert.ok(collect(g.S, n, cache));
  const result = g.forceLock(chest, o);
  assert.ok(result.open);
  assert.equal(chest.lootedDay, 1);
  assert.equal(chest, g.S.chests[o.key]);
  assert.equal(chest.coin, 0);
  assert.equal(chest.items.length, 0);
  assert.equal(n.gold, gold + coin);
  assert.deepEqual(n.bag, items);
  assert.equal(collect(g.S, n, cache), false);
});

test('party help keeps the loot for the player and cannot bypass a seal or open private storage', () => {
  const g = makeGame(), n = spawnFrieren(g.S), c = n.traveler;
  assert.equal(g.recruit(n), null);
  const {chest, o, cache} = inspectCache(g);
  const before = JSON.stringify([g.S.inv, g.S.t, chest.items, chest.coin]);
  assert.equal(g.frierenCanOpen(chest, {...o, owned:true}, c), false);
  assert.equal(g.frierenCanOpen(chest, {...o, mine:true}, c), false);
  assert.equal(g.frierenCanOpen(chest, {...o, cache:WORLD_CHESTS.find(a=>a.seal)}, c), false);
  c.waitAt = {x:1,z:2};
  assert.equal(g.frierenCanOpen(chest, o, c), false);
  c.waitAt = null;
  assert.ok(g.pickLock(chest, o, c).open);
  assert.equal(chest.lock, 0);
  assert.equal(available(g.S, cache), false);
  assert.equal(JSON.stringify([g.S.inv, g.S.t, chest.items, chest.coin]), before);
});

import * as CS from '../js/game/coopsync.js';
import { CoopFrieren } from '../js/game/coopfrieren.js';
import { ITEMS } from '../js/data/items.js';
import { OLD } from './when.mjs';

test('the host serializes dialogue, rejects stale releases and frees Frieren on disconnect',()=>{
  const g=makeGame();
  const n=spawnFrieren(g.S), events={}, sent=[];
  const C={host:true,on:(k,f)=>events[k]=f,listen:(k,f)=>events[k]=f,
    send:(key,m)=>{sent.push(m);return true;},syncNow(){}};
  g.coop={frieren:new CoopFrieren(g,C)};
  events['frieren.ask']('A',{id:1});
  events['frieren.ask']('B',{id:2});
  events['frieren.done']('A',{id:0});
  events['frieren.done']('B',{id:1});
  assert.equal(g.coop.frieren.lock.key,'A');
  travelHour(g,9);
  assert.equal(n.route.tick,undefined);
  events.left('A');
  events['frieren.ask']('B',{id:3});
  events['frieren.done']('B',{id:3});
  assert.deepEqual(sent.map(m=>m.ok),[true,false,true]);
  assert.equal(g.coop.frieren.lock,null);
});

test('co-op trade, study, sparring and timed recruitment preserve personal and shared state',()=>{
  const g=makeGame(), S=g.S, n=spawnFrieren(S);
  S.coop={}; g.coop={meKey:'guest',guest:true};
  n.trust=20;
  const host={npcs:{}};
  const sync=()=>CS.applyWhole(host,CS.whole({npcs:S.npcs}));
  const menu=()=>buildDialogue(g,'npc',{npc:n,ent:{}});
  const select=(label)=>menu().opts.find(o=>o.label.startsWith(label)).fn();
  menu().opts[0].fn();
  n.bag=[{id:'potion_minor',n:1}];
  S.coin=50000;
  const coins=S.coin;
  select('Trade for finds').opts[0].fn();
  assert.equal(n.bag.length,0);
  assert.equal(S.coin,coins-ITEMS.potion_minor.value);
  const book=Object.keys(ITEMS).find(id=>ITEMS[id].teaches && study(structuredClone(n.traveler),id));
  S.inv=[{id:book,n:1}];
  select('Offer a tome').opts[0].fn();
  assert.equal(CH.invCount(S.inv,book),0);
  let fight;
  g.startBattle=o=>{fight=o;};
  select('Practice a duel');
  assert.ok(fight.meta.spar && !fight.meta.lethal);
  fight.onEnd();
  sync();
  const h=host.npcs.frieren;
  assert.equal(h.trust,0);
  assert.equal(h.chatDay,undefined);
  assert.equal(h.sparred,undefined);
  assert.ok(h.traveler.learned.includes(ITEMS[book].teaches));
  n.trust=20;
  select('Travel together');
  sync();
  assert.ok(h.inParty && !h.traveler);
  assert.equal(h.fellow,'guest');
  S.t+=72*HOUR;
  travelHour({S:{...host,t:S.t,companions:{}},mode:'explore'},7);
  assert.ok(h.inParty);
  travelHour(g,7);
  sync();
  assert.ok(h.traveler && !h.inParty && !h.fellow);
  assert.ok(h.traveler.learned.includes(ITEMS[book].teaches));
});

test('an offline three-day hire expires once and an old personal save cannot duplicate her',()=>{
  const g=makeGame(), S=g.S, n=spawnFrieren(S);
  S.coop={};
  const C=g.coop={meKey:'guest',on(){},listen(){}};
  const manager=new CoopFrieren(g,C);
  assert.equal(g.recruit(n),null);
  n.until=S.t+72*HOUR;
  manager.snapshot(S);
  const remote={npcs:{},companions:{},party:[],t:n.until};
  CS.applyWhole(remote,CS.whole({npcs:S.npcs}));
  const old=structuredClone(remote);
  manager.reconcile(old);
  assert.deepEqual(old.party,['frieren']);
  assert.equal(CH.totalLevel(old.companions.frieren),73);
  travelHour({S:remote,coop:{connOf:()=>true}},7);
  assert.ok(remote.npcs.frieren.inParty);
  travelHour({S:remote,coop:{connOf:()=>null}},8);
  assert.ok(remote.npcs.frieren.traveler);
  CS.applyWhole(old,CS.whole(remote));
  manager.reconcile(old);
  assert.deepEqual(old.party,[]);
  assert.equal(old.companions.frieren,undefined);
});

test('guild and permanent party invitations work for an online guest',()=>{
  for(const guild of [true,false]){
    const g=makeGame(), S=g.S, n=spawnFrieren(S);
    S.coop={}; g.coop={meKey:'guest'};
    n.trust=50;
    if(guild) {
      S.guild={members:[]};
      g.guildHome=()=>({place:'carne'});
      g.assignGuildRooms=()=>{};
    }
    const label=guild?'Join my guild':'Join my party';
    buildDialogue(g,'npc',{npc:n,ent:{}}).opts.find(o=>o.label.startsWith(label)).fn();
    assert.equal(n.fellow,'guest');
    assert.ok(S.companions.frieren && !n.traveler);
    assert.ok(guild ? S.guild.members.includes(n.id) : S.party.includes(n.id) && n.until===0);
  }
});

test('Frieren\'s Constitution is 16 (18 with the points of her levels), and a build of hers from before gets the 4 once, wherever it is', OLD,()=>{
  const g=makeGame(), S=g.S;
  g.enableFrieren();
  const c=S.npcs.frieren.traveler;
  assert.equal(CH.effAttrs(c).con,18);
  assert.equal(c.fcon,1);
  assert.equal(upgradeFrieren(c),false,'a new build is not raised again');
  // as a world from before the change kept her: Constitution 12, no mark
  const old=(x)=>{ x.attrs.con-=4; x.born.con-=4; delete x.fcon; x.hp=CH.derived(x).maxHp; return x; };
  old(c);
  const was=CH.derived(c).maxHp, bornWas=c.born.con;
  g.loadState(S);
  assert.equal(CH.effAttrs(c).con,18,'the world\'s traveller');
  assert.equal(c.born.con,bornWas+4,'where she began, too: a Codex of Unmaking keeps it');
  assert.ok(CH.derived(c).maxHp>was && c.hp===CH.derived(c).maxHp,'and the HP it adds');
  g.loadState(S);
  assert.equal(CH.effAttrs(c).con,18,'once');
  // in a party (yours, or carried for another player in a co-op world)
  const p=structuredClone(c); old(p); S.companions.frieren=p;
  const f=structuredClone(c); old(f); S.npcs.frieren.fellowBuild=f;
  g.loadState(S);
  assert.equal(CH.effAttrs(p).con,18);
  assert.equal(CH.effAttrs(f).con,18);
  // the world's traveller, met on her road in a world loaded some other way
  const t=old(structuredClone(c)); S.npcs.frieren.traveler=t; delete S.companions.frieren; delete S.npcs.frieren.fellowBuild;
  travelHour(g,9);
  assert.equal(CH.effAttrs(t).con,18);
  // as she starts now, at level 73: 689 HP (at 65 she had 488)
  const L=spawnFrieren({npcs:{}}).traveler;
  assert.equal(CH.totalLevel(L),73);
  assert.equal(CH.derived(L).maxHp,689);
  assert.equal(L.hp,689,'at full health');
});

test('Frieren starts at level 73 with the build the owner chose, her own kit, and one still on her road from before is rebuilt once', OLD,()=>{
  const L=spawnFrieren({npcs:{}}).traveler;
  assert.deepEqual(L.classes,Object.fromEntries(FRIEREN_BUILD));
  assert.equal(FRIEREN_LVL,73);
  assert.deepEqual({main:L.equip.main,body:L.equip.body,feet:L.equip.feet,acc1:L.equip.acc1},{main:'frieren_staff',body:'frieren_coat',feet:'boots',acc1:'frieren_drops'});
  assert.equal(L.attrPoints||0,0,'her points are spent');
  // a world from before: built at 65, and a chest's study since took her to 67 on her path, with a spell learned
  const g=makeGame(), S=g.S;
  g.enableFrieren();
  const n=S.npcs.frieren, c=n.traveler;
  const levels={mage:15,magic_scholar:15,elementalist:15,mana_specialist:10,archmage:5,ancient_magus:5,arcane_researcher:2};
  c.classes={...levels}; delete c.fbuild; c.learned.push('test_spell_x'); n.lvl=67;
  assert.ok(rebuildFrieren(n));
  assert.deepEqual(c.classes,Object.fromEntries(FRIEREN_BUILD));
  assert.equal(n.lvl,73);
  assert.ok(c.learned.includes('test_spell_x'),'what she learned is kept');
  assert.equal(c.hp,CH.derived(c).maxHp);
  assert.equal(rebuildFrieren(n),false,'once');
  // past 73 her levels go on along her studies
  delete c.fbuild; c.classes={...levels,arcane_researcher:10,grand_magus:2};
  rebuildFrieren(n);
  assert.equal(CH.totalLevel(c),77);
  assert.equal(c.classes.warrior,1);
  // one the player has led (a class off her road) is left alone
  delete c.fbuild; c.classes={...levels,fighter:3};
  assert.equal(rebuildFrieren(n),false);
});
