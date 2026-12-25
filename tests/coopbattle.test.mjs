// Battles together (game/coopbattle.js): a fight packed on one game and unpacked on another plays out the same on
// both, turn for turn, so every game in a co-op fight shows the same battle; and what it pays is shared out alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP } from '../js/rpg/character.js';
import { startingKit } from '../js/data/kits.js';
import { CoopBattle, battleHash, packUnit, unpackUnit } from '../js/game/coopbattle.js';

const flatGrid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const hero = (cls, lvl, name) => {
  const c = newCharacter({ name, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 10 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
};
// a stand-in for the co-op link: enough for CoopBattle to be made and to pack and unpack
const link = (me) => ({ meKey: me, on: () => {}, listen: () => {}, send: () => {}, party: { others: () => [] }, ticks: [], tags: [], menu: [] });
const game = (me, S = {}) => ({ S: { inv: [], npcs: {}, companions: {}, player: null, ...S }, coop: null, battleView: {}, ui: { toast() {} }, journal() {}, mode: 'explore' });

function fight(seed = 77) {
  const a = unitFromChar(hero('fighter', 4, 'Ava'), 'ally', { controlled: true, uid: 'player' });
  const m = unitFromChar(hero('mage', 4, 'Mir'), 'ally', { controlled: false, uid: 'mir' });
  const b2 = unitFromChar(hero('cleric', 4, 'Bo'), 'ally', { controlled: true, uid: 'B~player' });
  a.owner = 'A'; m.owner = 'A'; b2.owner = 'B';
  const foes = [0, 1, 2, 3].map((i) => unitFromMonster(i % 2 ? 'goblin' : 'wolf', 'enemy', { lvl: 4, uid: 'foe' + i }));
  const b = new Battle({ grid: flatGrid(), seed, allies: [a, m, b2], enemies: foes, inv: [{ id: 'potion_minor', n: 2 }], placement: { anchor: { x: 6, z: 2 }, dir: { x: 0, z: 1 } } });
  b.shared = true; b.invs = { A: b.inv, B: [{ id: 'potion_minor', n: 1 }] };
  b.coop = { bid: 'A:1', owner: 'A', players: ['A', 'B'], n: 0, taken: new Set(), auto: new Set(), watchers: [] };
  b.meta = {};
  return b;
}
// Everyone plays on Auto: one whole turn of the fight
function step(b) {
  const u = b.next();
  if (!u) return false;
  b.runAI(u);
  b.events.length = 0;
  return true;
}

test('a fight sent to another game plays out the same there, turn for turn', () => {
  const own = fight(), cb = new CoopBattle(game('B'), link('B'));
  own.events.length = 0;
  const copy = cb.unpack(new CoopBattle(game('A'), link('A')).pack(own));
  assert.equal(battleHash(copy), battleHash(own), 'the same at the start');
  let turns = 0;
  while (own.state === 'active' && turns < 400) {
    step(own); step(copy); turns++;
    assert.equal(battleHash(copy), battleHash(own), `the same after turn ${turns}`);
  }
  assert.notEqual(own.state, 'active', 'the fight ended');
  assert.equal(copy.state, own.state);
  assert.deepEqual(copy.units.map((u) => [u.uid, u.hp, u.alive]), own.units.map((u) => [u.uid, u.hp, u.alive]));
});

test('taken up part way through (joining, or put right after drifting), it goes on the same', () => {
  const own = fight(91);
  own.events.length = 0;
  for (let i = 0; i < 12 && own.state === 'active'; i++) step(own);
  const copy = new CoopBattle(game('B'), link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  for (let i = 0; i < 300 && own.state === 'active'; i++) { step(own); step(copy); assert.equal(battleHash(copy), battleHash(own), 'turn ' + i); }
  assert.equal(copy.state, own.state);
});

test('those called up in the fight are named alike on every game', () => {
  const own = fight(5);
  own.events.length = 0;
  const copy = new CoopBattle(game('B'), link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  const mk = () => unitFromMonster('skeleton', 'ally', { lvl: 3, summoner: 'mir', summonTurns: 3 });
  const s1 = mk(), s2 = mk();
  assert.notEqual(s1.uid, s2.uid, 'made with different random names');
  s1.x = 1; s1.z = 1; s2.x = 1; s2.z = 1;
  own.add(s1); copy.add(s2);
  assert.equal(s1.uid, s2.uid);
  assert.equal(s1.owner, 'A', 'and it is its summoner\'s player\'s');
});

test('each player uses their own bag in a fight together', () => {
  const b = fight();
  const a = b.units.find((u) => u.uid === 'player'), bo = b.units.find((u) => u.uid === 'B~player');
  assert.equal(b.bag(a), b.invs.A);
  assert.equal(b.bag(bo), b.invs.B);
});

test('a unit as plain data and back: its sets, and what points into the world left out', () => {
  const u = unitFromMonster('goblin', 'enemy', { lvl: 3, uid: 'g1' });
  u.ent = { body: {} }; u.npcRec = { id: 'n1', name: 'X' };
  const p = packUnit(u);
  assert.ok(!('ent' in p) && p.$npc === 'n1');
  const back = unpackUnit(p, {}, { S: { npcs: { n1: { id: 'n1', name: 'Real' } } } });
  assert.ok(back.traits instanceof Set);
  assert.deepEqual([...back.traits], [...u.traits]);
  assert.equal(back.npcRec.name, 'Real');
});

test('the purse is split evenly, the finds dealt out in turn, and one who broke away gets none', () => {
  const b = fight();
  const res = { coin: 101, items: [['a', 1], ['b', 1], ['c', 2]], state: 'victory' };
  const A = new CoopBattle(game('A'), link('A')).share2(b, res), B = new CoopBattle(game('B'), link('B')).share2(b, res);
  assert.equal(A.coin + B.coin, 101);
  assert.equal(A.coin, 51); assert.equal(B.coin, 50);
  assert.deepEqual(A.items.map((x) => x[0]), ['a', 'c']);
  assert.deepEqual(B.items.map((x) => x[0]), ['b']);
  b.gone = ['B'];
  assert.equal(new CoopBattle(game('A'), link('A')).share2(b, res).coin, 101, 'B broke away: A takes it all');
});

test('breaking away from a fight together takes only your own people out of it', () => {
  const b = fight();
  const bo = b.units.find((u) => u.uid === 'B~player');
  b.fleeOne(bo);
  assert.ok(b.gone.includes('B'));
  assert.ok(!bo.alive && bo.left);
  assert.equal(b.state, 'active', 'the fight goes on for A');
  assert.ok(b.units.filter((u) => u.owner === 'A').every((u) => u.alive));
});

test('afterwards your real character takes what the fight did to the copy it played with', () => {
  const real = hero('cleric', 4, 'Bo');
  real.id = 'player';
  const inv = [{ id: 'potion_minor', n: 3 }, { id: 'rope', n: 1 }];
  const g = game('B', { player: real, inv });
  const own = fight();
  own.invs.B = [{ id: 'potion_minor', n: 3 }];
  const b = new CoopBattle(g, link('B')).unpack(new CoopBattle(game('A'), link('A')).pack(own));
  const u = b.units.find((x) => x.uid === 'B~player');
  b.invs.B[0].n = 1; // two potions drunk
  new CoopBattle(g, link('B')).settle(b);
  assert.equal(inv.find((s) => s.id === 'potion_minor').n, 1);
  assert.equal(inv.find((s) => s.id === 'rope').n, 1, 'what the fight could not use is untouched');
  assert.equal(u.ref, real, 'the unit now points at the real character');
});

test('a party member brings their commissioned adventurers into a fight together, unless the foe is too much for them', () => {
  const cb = new CoopBattle(game('A', { npcs: { hireling: { id: 'hireling', name: 'Hal' } } }), link('A'));
  const me = hero('fighter', 3, 'Bo'); me.isPlayer = true;
  const sword = unitFromChar(hero('warrior', 6, 'Hal'), 'ally', { controlled: false }).ref;
  const J = { key: 'B', av: { x: 3, z: 4, f: [{ id: 'hireling', x: 5, z: 6 }] }, kit: { chars: [me], bag: [], helpers: [{ id: 'hireling', ref: sword, hired: 1, caution: 4, lvl: 6 }] } };
  const at = (x, z) => ({ x, z });
  const weak = cb.unitsFor(J, {}, at, 'ally', [{ lvl: 3 }]);
  assert.deepEqual(weak.map((u) => u.uid), ['B~player', 'B~hireling']);
  const h = weak[1];
  assert.equal(h.owner, 'B'); assert.equal(h.hired, true); assert.equal(h.controlled, false, 'they fight on their own judgement');
  assert.equal(h.npcRec.id, 'hireling'); assert.deepEqual(h.hint, { x: 5, z: 6 }, 'from where they stood');
  assert.deepEqual(cb.unitsFor(J, {}, at, 'ally', [{ lvl: 12 }]).map((u) => u.uid), ['B~player'], 'too much for them: they stand aside');
  assert.deepEqual(cb.unitsFor(J, {}, at, 'enemy').map((u) => u.uid), ['B~player'], 'never in a fight between players');
});

function invitationFixture() {
  const g = game('A', { player:{isPlayer:true, name:'A'} });
  const C = link('A'), sent = [], prompts = [], handlers = {};
  Object.assign(C, { online:true, mapId:()=> 'world', nameOf:k=>k, person:key=>({name:key,av:{m:'city:capital',x:500,z:450,mode:'explore'}}),
    party:{others:()=>[{key:'B'}], inParty:k=>k==='B'}, on:(k,f)=>{handlers[k]=f;},
    send:(to,m)=>{ sent.push({...m,to}); return true; } });
  Object.assign(g,{player:{body:{pos:{x:2,y:3,z:4}},yaw:0},input:{clearMove(){}},placeName:()=> 'Carne',partyChars:()=>[g.S.player]});
  g.ui.coopPrompt=(msg,yes,no,cb)=>prompts.push(cb);
  const b = new CoopBattle(g,C);
  return {b,g,C,sent,prompts,handlers};
}

test('a party member brings the characters they hired (players away) into a fight together; never into the Tomb or a fight between players', () => {
  const g = game('A'), C = link('A');
  const stand = unitFromChar(hero('warrior', 5, 'Ren'), 'ally', { controlled: false, uid: 'R~player' });
  C.hire = { memberStands: (key, ids) => (key === 'B' && ids?.includes('B>R:1') ? [Object.assign(stand, { owner: key, standIn: 'B>R:1' })] : []) };
  const cb = new CoopBattle(g, C);
  const me = hero('fighter', 3, 'Bo'); me.isPlayer = true;
  const J = { key: 'B', av: { x: 3, z: 4 }, kit: { chars: [me], bag: [], helpers: [], stands: ['B>R:1'] } };
  const at = (x, z) => ({ x, z });
  const us = cb.unitsFor(J, {}, at, 'ally', []);
  assert.deepEqual(us.map((u) => u.uid), ['B~player', 'R~player']);
  assert.equal(us[1].owner, 'B'); assert.equal(us[1].standIn, 'B>R:1'); assert.deepEqual(us[1].hint, { x: 3, z: 4 }, 'beside the one who hired them');
  assert.deepEqual(cb.unitsFor(J, {}, at, 'enemy').map((u) => u.uid), ['B~player'], 'not in a fight between players');
  g.tomb = {};
  assert.deepEqual(cb.unitsFor(J, {}, at, 'ally', []).map((u) => u.uid), ['B~player'], 'not in the Tomb');
});

test('Proving Ground and other encounters automatically ask every teammate regardless of avatar cache',()=>{
  for (const o of [{solo:true,meta:{arena:'erantel',solo:true}}, {meta:{duel:true}}, {war:true}, {meta:{raid:true}}, {meta:{tomb:true}}, {meta:{cine:true}}]) {
    const {b,C,g,sent,handlers,prompts}=invitationFixture();
    C.party.others=()=>[{key:'B'},{key:'C'}];
    C.party.inParty=k=>['B','C'].includes(k);
    C.person=k=>k==='C'?null:{av:{mode:'battle'}};
    let joined;
    assert.ok(b.rally(o,js=>{joined=js;return true;}));
    assert.deepEqual(sent.map(m=>m.to),['B','C']);
    assert.equal(prompts.length,0);
    handlers['b.answer']('B',{id:sent[0].id});
    assert.equal(g.mode,'rally');
    handlers['b.answer']('C',{id:sent[1].id,kit:b.kit()});
    assert.deepEqual(joined.map(j=>j.key),['C']);
    assert.equal(b.shareable(o),false);
  }
});

test('battle invitations require individual consent across maps',()=>{
  const {b,g,sent,handlers}=invitationFixture();
  const results=[];
  const resume=js=>{results.push(js);return true;};
  assert.ok(b.rally({},resume));
  handlers['b.answer']('B',{id:'unrelated'});
  assert.equal(g.mode,'rally');
  handlers['b.answer']('B',{id:sent[0].id});
  assert.deepEqual(results,[[]]);
  assert.ok(b.rally({},resume));
  handlers['b.answer']('B',{id:sent[1].id,kit:b.kit()});
  assert.equal(results[1][0].key,'B');
  assert.equal(results[1][0].av.x,2);
});

test('decline, cancellation and unrequested snapshots never move a teammate',()=>{
  const {b,g,C,sent,prompts,handlers}=invitationFixture();
  const msg={id:'offer',at:{m:'world',x:33,y:42,z:20,r:0}};
  let moved=0;
  C.party.follow=()=>{moved++;};
  b.invite('B',msg);
  prompts.shift()(false);
  assert.equal(sent[0].kit,undefined);
  b.invite('B',msg);
  prompts.shift()(true);
  assert.equal(g.mode,'rally');
  handlers['b.cancel']('B',msg);
  assert.equal(g.mode,'explore');
  b.gotStart('B',{snap:{},owner:'B',why:'party',invite:msg.id});
  assert.equal(moved,0);
  assert.equal(sent.at(-1).k,'b.bye');
});

test('unanswered invitations expire and late acceptance cannot start another fight', t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {b,g,prompts,sent,handlers}=invitationFixture(), results=[];
  b.rally({},js=>{ results.push(js); return true; });
  t.mock.timers.tick(22001);
  assert.equal(g.mode,'explore');
  handlers['b.answer']('B',{id:sent[0].id,kit:b.kit()});
  assert.deepEqual(results,[[]]);
});

test('a mentor\'s duel test is taken alone: nobody in the party is asked into it', () => {
  const { g, b, sent } = invitationFixture();
  assert.equal(b.rally({ solo: true, meta: { duel: true, spar: true, solo: true, mentor: 'jb_warrior' } }, () => {}), false);
  assert.deepEqual([sent.length, g.mode === 'rally'], [0, false]);
});

test('both sides of live PvP can invite spectators without interrupting the duel',()=>{
  const {b,sent,prompts,handlers}=invitationFixture();
  assert.equal(b.rally({meta:{coopPvp:true}},()=>{}),false);
  b.inviteWatchers({players:['D','A'],owner:'D',bid:'fight'});
  assert.deepEqual(sent[0],{k:'b.partyWatch',owner:'D',bid:'fight',to:'B'});
  handlers['b.partyWatch']('B',sent[0]);
  prompts.shift()(true);
  assert.deepEqual(sent[1],{k:'b.join',bid:'fight',watch:true,to:'D'});
});

test('a private map lets teammates accept remotely and cancellation releases the guest',()=>{
  const {b,g,handlers,sent,prompts}=invitationFixture();
  g.mode='menu';
  b.invite('B',{id:'t',at:{m:'tomb',x:0,y:1,z:2,r:0}});
  prompts.shift()(true);
  assert.equal(b.trip.remote,true);
  assert.ok(sent[0].kit);
  handlers['b.cancel']('B',{id:'t'});
  assert.equal(g.mode,'explore');
});

function waitingBattle(key) {
  const g=game(key), C=link(key), b=fight(), sent=[];
  C.send=(to,m)=>sent.push(m);
  const net=new CoopBattle(g,C);
  net.reset(b);
  g.mode='battle';
  g.battle=b;
  b.cur=b.units.find(u=>u.uid==='B~player');
  b.turn=4;
  Object.assign(g.battleView,{b,mode:key==='A'?'wait':'idle',mine:u=>u.owner===key,
    waitingOrder:key==='A',busy:false,playing:0,applyOrder:c=>{b.endTurn(b.cur);}});
  return {g,b,net,sent};
}

test('after an enemy acts, an HP mismatch or a stuck earlier turn requests the battle owner’s snapshot',()=>{
  const owner=waitingBattle('A');
  owner.net.tick();
  const check=owner.sent.find(m=>m.k==='b.turn');
  for (const change of ['hp','turn','order']) {
    const {g,net,sent}=waitingBattle('B');
    const b=net.unpack(owner.net.pack(owner.b));
    b.coop=g.battle.coop;
    g.battle=g.battleView.b=b;
    net.gotTurn('A',check);
    assert.equal(sent.length,0);
    if(change==='hp') b.cur.hp-=23;
    if(change==='turn') b.turn--;
    if(change==='order') check.n++;
    net.gotTurn('C',check);
    assert.equal(sent.length,0);
    net.gotTurn('A',check);
    assert.equal(sent[0].k,'b.need');
    net.gotTurn('A',check);
    assert.equal(sent.length,1);
  }
});

test('a faster client can end its turn once, stale commands never block the next turn',()=>{
  const {g,b,net,sent}=waitingBattle('A');
  const m={bid:b.coop.bid,t:b.turn,n:0,h:battleHash(b),c:{op:'end',uid:b.cur.uid}};
  g.battleView.playing=1;
  net.gotReq('B',m);
  net.tick();
  assert.equal(sent.length,0);
  g.battleView.playing=0;
  net.tick();
  assert.equal(net.applied,1);
  assert.equal(b.cur,null);
  net.gotReq('B',m);
  assert.equal(sent.filter(x=>x.k==='b.o').length,1);
  assert.equal(net.q.length,0);
});

test('orders based on different HP are corrected before execution',()=>{
  const {b,net,sent}=waitingBattle('A');
  net.gotReq('B',{bid:b.coop.bid,t:b.turn,n:0,h:battleHash(b)^1,c:{op:'end',uid:b.cur.uid}});
  net.tick();
  assert.equal(net.applied,0);
  assert.equal(sent[0].why,'sync');
});

test('a dropped End Turn retries only once and only at the identical decision',()=>{
  const {b,g,net,sent}=waitingBattle('B');
  g.battleView.busy=true;
  net.order(b,{op:'end',uid:b.cur.uid});
  const {bid,n,t,h}=sent[0], pulse={bid,n,t,h,uid:b.cur.uid};
  net.sentAt=-10000;
  net.gotTurn('A',pulse);
  assert.deepEqual(sent[1],sent[0]);
  net.sentAt=-10000;
  net.gotTurn('A',pulse);
  assert.equal(sent[2].k,'b.need');
  net.order(b,{op:'end',uid:b.cur.uid});
  net.sentAt=-10000;
  net.asking=0;
  net.gotTurn('A',{...pulse,t:t+1});
  assert.equal(sent.at(-1).k,'b.need');
});

test('same turn and HP but different SP, actions or item use require resync',()=>{
  const b=fight(), h=battleHash(b);
  for(const change of [x=>x.units[0].sp=123,x=>x.units[0].acted=true,x=>x.invs.B[0].n--]){
    const x=fight();
    change(x);
    assert.notEqual(battleHash(x),h);
  }
});

test('only the fight owner can finalize a peer’s rewards and correct stale HP',()=>{
  const a=waitingBattle('A'), peer=waitingBattle('B');
  a.b.state='victory';
  a.b.cur.hp=3;
  a.net.confirmEnd(a.b);
  const msg=a.sent.find(m=>m.k==='b.final');
  const v=peer.g.battleView;
  v.end=()=>{};
  v.start=b=>{v.b=b;};
  peer.net.gotFinal('other',msg);
  assert.ok(!peer.net.final);
  peer.net.gotFinal('A',msg);
  assert.equal(peer.net.confirmEnd(peer.b),false);
  assert.equal(v.b.cur.hp,3);
  assert.equal(v.b.state,'victory');
  assert.equal(peer.net.confirmEnd(v.b),true);
  assert.equal(peer.net.settlement(v.b),v.b);
});

test('faster peer waits for victory and uses the owner’s reward snapshot',()=>{
  const a=waitingBattle('A'), p=waitingBattle('B');
  p.b=p.g.battle=p.g.battleView.b=Object.assign(p.net.unpack(a.net.pack(a.b)),{coop:p.b.coop});
  a.b.state=p.b.state='victory';
  a.b.reward=17;
  assert.equal(p.net.confirmEnd(p.b),false);
  a.net.confirmEnd(a.b);
  let finishes=0;
  p.g.battleView.finish=()=>{ finishes++; assert.ok(p.net.confirmEnd(p.b)); };
  for(let i=0;i<2;i++) p.net.gotFinal('A',a.sent.find(m=>m.k==='b.final'));
  assert.equal(finishes,1);
  assert.equal(p.net.settlement(p.b).reward,17);
});

test('a stalled peer without a current actor can recover from repeated owner checkpoints',()=>{
  const {b,net,sent}=waitingBattle('B');
  const msg={bid:b.coop.bid,n:0,t:b.turn,uid:b.cur.uid,h:battleHash(b)};
  b.cur=null;
  net.gotTurn('A',msg);
  assert.equal(sent.length,0);
  net.blockedTurn.since-=13000;
  net.gotTurn('A',msg);
  assert.equal(sent.at(-1).k,'b.need');
});

test('a non-party join flushed by a goblin order finishes its entrance before the order runs',async()=>{
  const {g,b,net}=waitingBattle('A'), v=g.battleView;
  b.coop.players=['A'];
  b.units=b.units.filter(u=>u.owner!=='B');
  for (const [uid,mid] of [['Muk','goblin'],['Ziggit','goblin_shaman']]) {
    const u=unitFromMonster(mid,'ally',{uid,controlled:true});
    u.owner='A';
    b.add(u);
    b.cur=u;
  }
  const guest=unitFromChar(hero('mage',3,'Mihe'),'ally',{uid:'B~player',controlled:true});
  net.joinWait.push({op:'join',key:'B',units:[packUnit(guest)],chars:{[guest.uid]:guest.ref},bag:[]});
  let release,played=0;
  Object.assign(v,{mode:'idle',cur:b.cur,busy:true,waitingOrder:false,
    play:()=>new Promise(resolve=>{release=resolve;}),renderUI(){},
    applyOrder(c){assert.equal(c.uid,'Ziggit');played++;v.busy=false;b.endTurn(b.cur);}});
  net.order(b,{op:'end',uid:b.cur.uid});
  assert.equal(played,0);
  assert.equal(b.coop.players.length,2);
  assert.equal(net.applied,1);
  release();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(played,1);
  assert.equal(net.applied,2);
  assert.equal(v.busy,false);
  assert.equal(b.cur,null);
});

test('a stranded owner recovers the current turn without replaying damage or interrupting a choice',()=>{
  const {g,b,net,sent}=waitingBattle('A'), v=g.battleView;
  b.cur=b.units[0];
  b.cur.hp=3;
  let starts=0;
  Object.assign(v,{cur:b.cur,mode:'idle',waitingOrder:false,end(){},start(snapshot,opt){
    assert.equal(snapshot,b);
    assert.ok(opt.resume);
    starts++;
  }});
  net.recoverOwner(b,0);
  net.recoverOwner(b,60000);
  assert.equal(starts,0);
  v.busy=true;
  v.waits=[{}];
  net.recoverOwner(b,61000);
  net.recoverOwner(b,68000);
  v.waits=[];
  net.recoverOwner(b,69000);
  assert.equal(starts,0);
  assert.ok(net.recoverOwner(b,75000));
  assert.equal(starts,1);
  assert.equal(sent.at(-1).snap.units[0].hp,3);
  assert.equal(sent.at(-1).snap.cur,b.cur.uid);
  assert.equal(net.applied,0);
});
