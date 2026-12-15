// A co-op world's rest rules (docs/ONLINE.md Time) and premises another player owns: lying down to sleep with no bed
// of your own (Game.doze) recovers a little faster than awake; a full rest is still a full rest; what another player
// owns cannot be bought (Game.premisesOwner).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS, DOZE_RATE } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const { HOUR } = await import('../js/sim/time.js');

let world;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world ||= new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 745, y: 30, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const hurt = (g) => { const c = g.S.player, d = CH.derived(c); c.hp = 1; c.mp = 0; return d; };

test('asleep on the ground: a little better than awake, far short of a bed', () => {
  const g = makeGame(), c = g.S.player;
  let d = hurt(g);
  g.regen(HOUR, false);
  const awake = c.hp - 1;
  d = hurt(g);
  assert.equal(g.doze(), null);
  assert.ok(g.dozing);
  g.regen(HOUR, false);
  const dozed = c.hp - 1, mp = c.mp;
  assert.ok(Math.abs(dozed - d.maxHp * DOZE_RATE[0]) < 1e-6, `${dozed} HP an hour asleep on the ground`);
  assert.ok(Math.abs(mp - d.maxMp * DOZE_RATE[1]) < 1e-6);
  assert.ok(dozed > awake, 'more than awake');
  hurt(g);
  g.regen(HOUR, true);
  assert.ok(c.hp - 1 > dozed * 2, 'a bed is far better');
  g.wake();
  assert.ok(!g.dozing);
  // not while riding
  g.riding = true;
  assert.equal(typeof g.doze(), 'string');
  assert.ok(!g.dozing);
});

test('a full rest in a co-op world happens at once, and is not cut short by an event coming', () => {
  const g = makeGame(), S = g.S, c = S.player;
  S.coop = { id: 'w', name: 'W', members: [] };
  const t0 = S.t;
  hurt(g);
  g.placeAt = () => 'erantel';
  assert.equal(g.rest(8, true, 'bed'), true);
  assert.equal(S.t, t0, 'the clock does not move');
  assert.equal(c.hp, CH.derived(c).maxHp, 'rested');
});

test('what another player owns: theirs, online or not', () => {
  const g = makeGame(), S = g.S;
  assert.equal(g.premisesOwner('house.h1'), null, 'solo: nobody else');
  S.coop = { id: 'w', name: 'W', members: [] };
  g.coop = { me: () => ({ key: 'A' }), nameOf: (k) => ({ B: 'Ren' }[k] || 'Someone') };
  S.coopBuilt = { A: { 'house.h1': 1, 'shop.p1': 'w3' }, B: { 'house.h2': 1, 'shop.p2': '0' } };
  assert.equal(g.premisesOwner('house.h1'), null, 'your own');
  assert.equal(g.premisesOwner('house.h2'), 'Ren');
  assert.equal(g.premisesOwner('shop.p2'), 'Ren', 'an empty shop of theirs is still theirs');
  assert.equal(g.premisesOwner('shop.p9'), null);
});

const { CoopSleep } = await import('../js/game/coopsleep.js');
function sleepWorld(){
  const peers={};
  for(const key of ['host','guest','third']){
    const host=key==='host', handlers={};
    const g={S:{t:0,coop:true,inv:[]},mode:'explore',input:{clearMove(){}},
      ui:{toast(){},close(){},coopPrompt(q,y,n,reply){g.reply=reply;}},
      sleepTo(t){g.S.t=t;}};
    const C={host,guest:!host,meKey:key,hostKey:()=> 'host',nameOf:k=>k,
      on:(k,f)=>handlers[k]=f,listen:(k,f)=>handlers[k]=f,clock(){},syncNow(){},
      conns:new Map(['guest','third'].map(key=>[key,{key,ok:true}])),
      send(to,m){
        for(const k of to==='*'?['guest','third']:[to]) peers[k].handlers[m.k](key,m);
        return true;
      }};
    peers[key]={g,handlers,sleep:new CoopSleep(g,C)};
  }
  return peers;
}

test('guest sleep needs every connected player, even outside a party',()=>{
  const w=sleepWorld();
  w.guest.sleep.request(false);
  w.host.g.reply(true);
  assert.equal(w.host.g.S.t,0);
  w.third.g.reply(true);
  for(const {g} of Object.values(w)){
    assert.equal(g.S.t,8*HOUR);
    assert.equal(g.mode,'explore');
  }
});

test('decline, busy player and disconnect release sleepers without skipping',()=>{
  for(const reason of ['decline','busy','left']){
    const w=sleepWorld();
    if(reason==='busy') w.third.g.mode='battle';
    w.host.sleep.request(true);
    if(reason==='decline') w.guest.g.reply(false);
    if(reason==='left') w.host.handlers.left('third');
    w.guest.g.reply?.(true);
    for(const {g} of Object.values(w)){
      assert.equal(g.S.t,0);
      assert.notEqual(g.mode,'sleepVote');
    }
  }
});

test('shared sleep simulates the agreed hours and applies recovery at each sleeping place',()=>{
  for(const full of [true,false]){
    const g=makeGame(), d=hurt(g), target=g.S.t+8*HOUR;
    let ticks=0;
    g.S.coop=true;
    g.coop={guest:true};
    g.simTick=()=>ticks++;
    g.autosave=()=>{};
    g.sleepTo(target,full,true);
    assert.equal(g.S.t,target);
    assert.equal(ticks,480);
    assert.equal(g.dozing,false);
    if(full) assert.equal(g.S.player.hp,d.maxHp);
    else assert.ok(Math.abs(g.S.player.hp-(1+d.maxHp*8*DOZE_RATE[0]))<1e-5);
  }
});

test('paid inn beds grant full rest from either half, only for the current rental', async () => {
  const { B } = await import('../js/data/blocks.js');
  const g = makeGame(), S = g.S, plan = g.world.plan;
  S.coop = { id: 'inn' };
  let result;
  g.ui.openRest = (bed, options) => { result = bed && options.own; };
  g.ui.choice = message => { result = message; };
  for (const inn of Object.values(plan.buildings).filter(b => b.kind === 'inn')) {
    for (const [room, r] of inn.rooms.entries()) {
      S.room = { building: inn.id, room, until: S.t + HOUR };
      const { x, y, z } = r.bed;
      let halves = 0;
      for (const [dx, dz] of [[0,0], [0,1], [0,-1], [1,0], [-1,0]]) {
        const p = { x: x + dx, y, z: z + dz };
        if (g.world.getBlock(p.x,y,p.z) !== B.BED) continue;
        halves++;
        const info = plan.interact.get([p.x,y,p.z].join(','));
        assert.equal(info?.room, room);
        Object.assign(g.player.body.pos, p);
        assert.ok(g.nearRentedBed());
        result = null; g.useBed(p, info);
        assert.equal(result, true);
      }
      assert.equal(halves, 2);
      const own = inn.beds[0].bed;
      g.useBed(own, plan.interact.get([own.x,own.y,own.z].join(',')));
      assert.match(result, new RegExp('Room ' + (room + 1)));
      S.room.until = S.t;
      assert.equal(g.nearRentedBed(), false);
      g.useBed(r.bed, plan.interact.get([x,y,z].join(',')));
      assert.match(result, /Rent a room/);
    }
  }
});
