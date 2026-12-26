// The Treasury of Nazarick beyond its black door, and the Eighth Floor's Guardian (game/floor.js): the World Items
// under the black silk in the Mausoleum, named and taken against the Avatara; the gold in the heaps; the pieces
// Pandora's Actor lends from the Hall of Arms; and Victim by the stair, whose death binds everyone round it
// (rpg/combat.js kill, data/monsters.js deathBind).
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
globalThis.window ??= { addEventListener() {} };
const NZ = await import('../js/rpg/nazarick.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const DEEP = await import('../js/world/deep.js');
const CH = await import('../js/rpg/character.js');
const FL = await import('../js/game/floor.js');
const { gearSources } = await import('../js/ui/ui.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { PRESETS } = await import('../js/render/models.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { namedAt } = await import('../js/data/named_days.js');
const TRE = await import('../js/data/treasure.js');

const HOUR = 3600, DAY = 86400;
const at = (d, h) => d * DAY + h * HOUR;

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, message: (title, text) => { g.msg = { title, text }; } },
    { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, state: 'idle', ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  g.S.t = at(90, 10);
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t;
  g.mode = 'explore';
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  assert.ok(!o.off, `${o.label} is open`);
  o.fn();
};
// a guest of the Tomb wearing the Ring, at the floor named
function guestAt(title, t = at(90, 10)) {
  const g = makeGame(), N = NZ.naz(g.S);
  g.S.t = t;
  N.stance = 'servant'; N.rank = 4; N.favor = NZ.RANKS[4].favor;
  g.S.player.equip.acc1 = 'ring_aog';
  NZ.guestVisit(g.S, g.S.t);
  g.enterTomb('guest');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /another floor/); pick(g, new RegExp(`^${title}$`)); pick(g, /Continue/);
  return g;
}
// through the black door, the Ring left with Pandora's Actor
function inMausoleum() {
  const g = guestAt('The Treasury'), N = NZ.naz(g.S);
  N.verseKnown = true;
  g.tomb.use(g.tomb.find('tdoor'));
  g.shown.opts.find((o) => o.label.includes(FL.TREASURY_VERSE)).fn();
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('pandora_t'));
  pick(g, /Give him the Ring to hold/);
  pick(g, /Continue/);
  return g;
}
const outside = (g) => assert.ok(!g.city?.tomb, 'out of the Tomb');

test('the Treasury\'s World Items, their powers, the Avatara and Victim are real things the game can use', () => {
  const ids = Object.values(FL.UNDER_SILK);
  assert.equal(ids.length, 7);
  for (const id of ids) {
    const it = ITEMS[id];
    assert.ok(it?.worldItem && it.rarity === 'world' && (it.slot || it.use), `${id} is a World Item you can wear, wield or use`);
    for (const a of it.grants || []) assert.ok(ABILITIES[a], `${id} grants ${a}`);
  }
  assert.ok(ITEMS.hygieia_chalice.grants.includes('hygieia_draught') && ITEMS.billion_blades.grants.includes('billion_blades_storm'));
  assert.equal(ITEMS.billion_blades.kind, 'longsword');
  assert.deepEqual(Object.values(TRE.UNDER_GLASS), ['depiction_nature_society']);
  for (const id of ['silk_mirror', 'silk_hourglass', 'silk_crown', 'silk_map', 'eighth_floor_item']) assert.match(ITEMS[id].desc, /never gives/, `${id} says the story does not name it`);
  assert.deepEqual(['silk_mirror', 'silk_hourglass', 'silk_crown', 'silk_map'].map((id) => ITEMS[id].name), ['Tezcatlipoca\'s Mirror', 'Kairos\' Hourglass', 'Sisyphus\' Crown', 'Daedalus\' Map']);
  assert.ok(!Object.values(ITEMS).some((it) => /unnamed/i.test(it.name)), 'nothing is called unnamed');
  // and each one's item card says where it lies and what taking it costs
  for (const id of ids) assert.ok(gearSources(id).some(([k, v]) => k === 'Under the black silk' && /Mausoleum/.test(v) && /Avatara/.test(v)), `${id}: the card names the pedestal`);
  for (const id of ['avatara', 'victim']) {
    const m = MONSTERS[id];
    assert.ok(m && PRESETS[m.model], `${id} has a body to draw`);
    for (const a of m.abilities) assert.ok(ABILITIES[a], `${id}: ${a}`);
  }
  assert.equal(MONSTERS.victim.lvl, 35, 'Victim\'s level is the story\'s');
  assert.ok(MONSTERS.victim.deathBind);
  // every piece the Hall of Arms can lend is a real piece of gear
  const g = makeGame();
  const can = FL.loanable(g.S);
  assert.ok(can.length >= 6);
  for (const id of can) assert.ok(ITEMS[id].slot && !ITEMS[id].worldItem, id);
});

test('Victim\'s death binds every enemy near it where they stand, and nobody further off', () => {
  const grid = { w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) };
  const hero = (name) => { const c = CH.newCharacter({ name, race: 'human', cls: 'fighter', isPlayer: true }); c.hp = 999; return unitFromChar(c, 'ally'); };
  const near = hero('Near'), far = hero('Far');
  const v = unitFromMonster('victim', 'enemy', { uid: 'victim' }), dk = unitFromMonster('death_knight', 'enemy', { uid: 'dk' });
  const b = new Battle({ grid, seed: 3, allies: [near, far], enemies: [v, dk], inv: [] });
  const u = (x) => b.units.find((y) => y.name === x.name && y.side === x.side);
  const V = b.units.find((x) => x.mid === 'victim'), N = u(near), F = u(far), D = b.units.find((x) => x.mid === 'death_knight');
  V.x = 1; V.z = 2; N.x = 2; N.z = 2; D.x = 0; D.z = 2; F.x = 12; F.z = 10; // the far one 11 cells off: more than its 10
  const said = [];
  b.emit = ((emit) => (e) => { said.push(e); return emit.call(b, e); })(b.emit);
  b.kill(V, N);
  assert.ok(N.statuses.some((s) => s.id === 'root'), 'the one beside it is held');
  assert.ok(!F.statuses.some((s) => s.id === 'root'), 'the one across the field is not');
  assert.ok(!D.statuses.some((s) => s.id === 'root'), 'its own side is not');
  assert.ok(said.some((e) => e.type === 'text' && /threads of pink light/.test(e.text) && /Near/.test(e.text)));
});

test('under the silk: lift it to see the World Item\'s name; take it, and the Avatara come down; win, and it is yours and the Tomb your enemy', () => {
  const g = inMausoleum(), S = g.S, N = NZ.naz(S);
  // what the Guardians were given stands empty, and says who has it
  const at = (k) => { g.tomb.use(g.tomb.find('ped' + k)); const t = g.shown.text; if (g.shown.opts.some((o) => /Leave it/.test(o.label))) pick(g, /Leave it/); else pick(g, /Continue/); return t; };
  for (const [k, who] of [[0, /Depiction of Nature and Society\. It is empty.* went to Aura Bella Fiora/s], [1, /Lady Albedo bears it/], [2, /Mare Bello Fiore/], [4, /Hygieia's Chalice\. It is empty.* went to Demiurge/s], [5, /Billion Blades\. It is empty.* went to Cocytus/s]]) assert.match(at(k), who);
  // before that day (this game's own days run on: the story's one for it is taken back) they were all still here
  delete S.arcsDone.god_battle; delete S.flags['guardians.armed'];
  assert.match(at(0), /Depiction of Nature and Society\./); assert.match(at(2), /The master has it by him/);
  g.tomb.use(g.tomb.find('ped4'));
  assert.match(g.shown.text, /wrapped in black silk/);
  assert.ok(!/Hygieia/.test(g.shown.text), 'not named until you look');
  pick(g, /Lift the silk/);
  assert.match(g.shown.text, /Hygieia's Chalice/);
  const take = g.shown.opts.find((o) => /Take Hygieia/.test(o.label));
  assert.ok(take.fight && take.threat, 'the Avatara are sized up before you choose');
  take.fn();
  assert.equal(g.fought.enemies.length, FL.AVATARA_GUARD);
  assert.ok(g.fought.enemies.every((x) => x.mid === 'avatara'));
  g.mode = 'explore';
  g.fought.onEnd({ state: 'victory' });
  assert.equal(CH.invCount(S.inv, 'hygieia_chalice'), 1, 'it is yours');
  assert.ok(S.canonGot?.hygieia_chalice);
  assert.equal(N.stance, 'enemy');
  assert.ok(N.huntDue && N.treasuryThief);
  assert.ok(!NZ.ringBearer(S) && !CH.invCount(S.inv, 'ring_aog') && !N.ringWithPandora, 'the Ring is gone, and Pandora\'s Actor keeps it');
  assert.match(g.shown.text, /forms of the Forty-One/);
  pick(g, /Step through the Gate/);
  outside(g);
  assert.match(g.shown.text, /nothing but grass/);
  pick(g, /Continue/);
  assert.ok(!NZ.ringBearer(S), 'leaving did not give it back');
  assert.ok(NZ.guestWhy(S, S.t), 'and the Tomb does not let you back in');
});

test('under the silk, beaten by the Avatara: put out with the Ring taken, and not let back for two weeks', () => {
  const g = inMausoleum(), S = g.S, N = NZ.naz(S), f0 = N.favor;
  delete S.arcsDone.god_battle; // (before the Guardians were armed: it still lies here)
  g.tomb.use(g.tomb.find('ped5'));
  pick(g, /Lift the silk/);
  assert.match(g.shown.text, /Billion Blades/);
  pick(g, /Take Billion Blades/);
  g.mode = 'explore';
  g.fought.onEnd({ state: 'defeat' });
  assert.ok(!CH.invCount(S.inv, 'billion_blades'));
  assert.equal(N.favor, f0 - 40);
  assert.equal(N.stance, 'servant', 'not its enemy: you took nothing');
  assert.ok(N.visitBan >= Math.floor(S.t / DAY) + 14);
  assert.ok(!NZ.ringBearer(S));
  pick(g, /Step through the Gate/);
  outside(g);
});

test('the gold: handfuls logged against your name, then theft', () => {
  const g = guestAt('The Treasury'), S = g.S, N = NZ.naz(S);
  N.favor = 500;
  const c0 = S.coin;
  for (let k = 1; k <= FL.GOLD_LIMIT; k++) {
    g.tomb.use(g.tomb.find('gold0'));
    pick(g, /Take a handful/);
    assert.equal(S.coin, c0 + k * FL.GOLD_HANDFUL);
    assert.equal(N.favor, 500 - k * FL.GOLD_FAVOR);
    assert.match(g.shown.text, /Logged against your name/);
    pick(g, /Continue/);
  }
  g.tomb.use(g.tomb.find('gold3'));
  assert.ok(g.shown.opts.some((o) => /it is theft/.test(o.label)), 'you are told the next is theft');
  pick(g, /Take a handful/);
  assert.equal(N.stance, 'enemy');
  assert.ok(!NZ.ringBearer(S));
  pick(g, /Step through the Gate/);
  outside(g);
});

test('the Hall of Arms: Pandora\'s Actor lends one piece at a time, takes it back, and comes for it when it is late', () => {
  const g = inMausoleum(), S = g.S, N = NZ.naz(S);
  g.tomb.use(g.tomb.find('rack0'));
  const ask = g.shown.opts.filter((o) => /Ask to borrow/.test(o.label));
  assert.ok(ask.length >= 3);
  const name = ask[0].label.replace('Ask to borrow ', ''), id = Object.keys(ITEMS).find((k) => ITEMS[k].name === name);
  ask[0].fn();
  assert.equal(CH.invCount(S.inv, id), 1);
  assert.equal(N.borrowed.id, id);
  assert.ok(!S.canonGot?.[id], 'lent, not given');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('rack2'));
  assert.match(g.shown.text, /One at a time/);
  pick(g, /Continue/);
  // back in time
  const f0 = N.favor;
  g.tomb.use(g.tomb.find('pandora_t'));
  pick(g, new RegExp(`Give back ${name.replace(/[()]/g, '.')}`));
  assert.equal(CH.invCount(S.inv, id), 0);
  assert.equal(N.borrowed, null);
  assert.equal(N.favor, f0 + 3);
  pick(g, /Continue/);
  // late: he comes for it, wherever you are
  g.tomb.use(g.tomb.find('rack1'));
  g.shown.opts.find((o) => /Ask to borrow/.test(o.label)).fn();
  const late = N.borrowed.id;
  S.player.equip.acc2 = null;
  const f1 = N.favor;
  S.t = N.borrowed.due - HOUR;
  assert.equal(FL.loanDue(g), null, 'not yet');
  S.t = N.borrowed.due + HOUR;
  assert.match(FL.loanDue(g), /Due back yesterday/);
  assert.equal(CH.invCount(S.inv, late), 0);
  assert.equal(N.favor, f1 - 20);
});

test('Victim by the stair on the days it keeps watch there: listen, or attack it, and its knights fight on when it dies', () => {
  let d = 60; while (namedAt('victim', at(d, 10), {})?.[2]?.id !== 'stair' && d < 400) d++;
  assert.ok(d < 400, 'it keeps watch by the stair some days');
  const g = guestAt('The Eighth Floor', at(d, 10)), S = g.S, N = NZ.naz(S);
  const v = g.tomb.find('victim_f8');
  assert.ok(v, 'Victim is there');
  g.tomb.use(v);
  assert.match(g.shown.text, /not yet born/);
  pick(g, /Listen/);
  assert.match(g.shown.text, /Enochian/);
  pick(g, /Continue/);
  g.tomb.use(v);
  const atk = g.shown.opts.find((o) => /Attack it/.test(o.label));
  assert.ok(atk.fight && atk.threat);
  atk.fn();
  assert.equal(N.stance, 'enemy', 'attacking a Guardian makes you the Tomb\'s enemy');
  assert.deepEqual(g.fought.enemies.map((x) => x.mid), ['victim', 'death_knight', 'death_knight']);
  g.mode = 'explore';
  g.fought.onEnd({ state: 'victory' });
  assert.ok(NZ.isFallen(S, 'victim', S.t), 'the master will raise it');
  assert.ok(!g.tomb.find('victim_f8'));
  assert.ok(!NZ.ringBearer(S));
  pick(g, /Step through the Gate/);
  outside(g);
  // on a day it is deep in its floor, it is not by the stair
  let e = 60; while (namedAt('victim', at(e, 10), {})?.[2]?.id === 'stair' && e < 400) e++;
  const h = guestAt('The Eighth Floor', at(e, 10));
  assert.ok(!h.tomb.find('victim_f8'));
});

test('beaten by Victim\'s floor: its watch takes you down to the prison', () => {
  let d = 60; while (namedAt('victim', at(d, 10), {})?.[2]?.id !== 'stair' && d < 400) d++;
  const g = guestAt('The Eighth Floor', at(d, 10)), S = g.S;
  g.tomb.use(g.tomb.find('victim_f8'));
  pick(g, /Attack it/);
  g.mode = 'explore';
  g.fought.onEnd({ state: 'defeat' });
  assert.ok(!NZ.isFallen(S, 'victim', S.t));
  pick(g, /Continue/);
  assert.equal(g.tomb?.why, 'prison', 'woken in a cell of the Ice Prison');
  assert.ok(NZ.naz(S).jailed);
});
