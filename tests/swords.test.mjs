// The Swords of Darkness (the owner's rule, game/owed.js): they are alive in the street before the Bareare shop when
// Clementine, or Khajit in her place, comes for Nfirea. Fight beside them and win and they live; once the night is
// over they ask to join your guild, all four, if you have a guild and land of your own. Any other way they do not.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE, EVENT_BY_ID, outcome, askable } = await import('../js/sim/director.js');
const { LIVE } = await import('../js/sim/live_events.js');
const EST = await import('../js/rpg/estate.js');
const OW = await import('../js/game/owed.js');
const CMP = await import('../js/game/completion.js');
const CHR = await import('../js/sim/chronicle.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const SW = ['peter', 'lukrut', 'ninya', 'dyne'];
const at = (d, h = 0) => d * DAY + h * HOUR;
const F = ['hekkeran', 'imina', 'roberdyck', 'arche'];
const world = new World({});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 40, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.asked = { text, opts }; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, respawnNPC() {}, lerpYaw: (a, b) => b,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model: model || { visible: true }, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  g.spectateBout = (id, A, B, o) => { g.watched = o; g.mode = 'battle'; };
  const S = g.S;
  // every other event goes as the story has it, unseen (turned down when asked: game/live.js), so none opens a scene
  for (const ev of TIMELINE) if (ev.id !== 'clementine') (S.eventSkip ||= {})[ev.id] = 0;
  // Foresight, as Arwintar's people (sim/cityfolk.js)
  for (const id of F) S.npcs[id] = { id, name: id, alive: true, met: true, place: 'arwintar', aff: 20, mem: [] };
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
function endFight(g, state) {
  const o = g.fought; g.fought = null; g.mode = 'explore';
  const battle = { state, meta: o.meta, units: o.enemies.map((u) => ({ ...u, alive: state !== 'victory' })) };
  if (state === 'defeat') for (const c of g.partyChars()) c.hp = 1;
  o.onEnd({ state }, battle);
  if (state === 'defeat') g.defeat(battle);
}

const living = (g) => SW.filter((id) => g.S.npcs[id].alive);
// a guild, and land: what they need of you
const guild = (g) => { g.S.guild = { name: 'Red Test', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 }; g.guildHome = () => ({ place: 'erantel', home: 'er_forsale_a' }); g.assignGuildRooms = () => {}; };
const land = (g) => { g.S.estate = EST.newEstate('meadow', g.S.t); };
// the night at the shop, with you there: its scene open
function shop(g, out = null) {
  const ev = EVENT_BY_ID.clementine;
  until(g, ev.t - 60);
  if (out) g.setFlag('clementine.dead', 1);
  g.placePlayer({ x: 692, z: 712 }, Math.PI);
  const why = ev.needs(g);
  g.S.arcsDone.clementine = g.S.t; (g.S.eventPending ||= {}).clementine = g.S.t;
  assert.ok(g.scenes.start(why ? ev.altScene[why] : ev.scene, ev));
  return ev;
}
const finish = (g) => { for (let i = 0; i < 8 && g.shown?.opts.length === 1; i++) pick(g, /Continue/); };

for (const who of ['clementine', 'khajit']) test(`${who} at the shop: fight beside the Swords and win, and they live, owe you, and ask to join once the night is over`, () => {
  const g = makeGame(), S = g.S;
  shop(g, who === 'khajit');
  assert.match(g.shown.text, /Swords of Darkness/);
  assert.deepEqual(living(g), SW, 'alive when you find them');
  assert.equal(g.entities.list.filter((e) => e.kind === 'scene').length, who === 'khajit' ? 7 : 5);
  pick(g, /beside the Swords/);
  assert.deepEqual(g.fought.allies.map((u) => u.name), ['Peter Mork', 'Lukrut Volve', 'Ninya', 'Dyne Woodwonder']);
  assert.ok(g.fought.allies.every((u) => u.side === 'ally' && !u.controlled && u.hp > 0));
  assert.equal(g.fought.enemies[0].mid, who);
  if (who === 'clementine') g.setFlag('clementine.spared', S.t); // (she yields: game/scenes.js yield_clementine)
  else g.setFlag('khajit.dead', S.t);
  endFight(g, 'victory');
  assert.match(g.shown.text, /We were dead/);
  finish(g);
  assert.equal(g.mode, 'explore');
  assert.ok(S.flags['swords.saved'] && S.flags['swords.owe']);
  assert.ok(outcome(S, 'clementine') != null);
  assert.deepEqual(living(g), SW);
  assert.ok(S.npcs.peter.aff >= 45 && S.npcs.peter.mem.some((m) => /Stood beside us/.test(m.text)));
  // not before the night is over, whatever you own
  guild(g); land(g);
  assert.equal(OW.owes(g, 'swords'), null);
  until(g, at(7, 9));
  assert.deepEqual(OW.owes(g, 'swords'), SW);
  assert.deepEqual(living(g), SW, 'and nothing else that night kills them');
  g.mode = 'explore'; g.city = null;
  OW.check(g);
  assert.match(g.shown.text, /You lead a guild\. You have land/);
  pick(g, /Welcome all four/);
  assert.match(g.shown.text, /waiting at the guild's house, "Red Test"/);
  finish(g);
  for (const id of SW) {
    assert.ok(S.guild.members.includes(id) && S.npcs[id].guildNPC && S.companions[id], id);
    assert.ok(S.flags[`${id}.joined`]);
    assert.ok(S.companions[id].look.hair != null, 'as they look in the world');
    assert.ok(S.npcs[id].mem.some((m) => /Bareare shop, and took us into the guild/.test(m.text)));
  }
  assert.equal(S.teams.swords.status, 'guild');
  assert.equal(OW.owes(g, 'swords'), null, 'asked and answered');
});

test('without a guild, or without land, they tell you what is missing once, and come back when you have both', () => {
  const g = makeGame(), S = g.S;
  shop(g); pick(g, /beside the Swords/); g.setFlag('clementine.spared', S.t); endFight(g, 'victory'); finish(g);
  until(g, at(7, 9));
  g.shown = null; OW.check(g);
  assert.match(g.shown.text, /a guild of your own, and land of your own/);
  finish(g);
  assert.equal(g.shown, null);
  OW.check(g); assert.equal(g.shown, null, 'told once');
  guild(g);
  assert.deepEqual(OW.lack(S), { guild: false, land: true });
  OW.check(g); assert.equal(g.shown, null, 'a town house for the guild is not land');
  assert.equal(OW.join(g, 'swords'), null);
  land(g);
  S.party = S.party.slice(0, 1);
  OW.check(g);
  pick(g, /take them all with you|and take/);
  finish(g);
  assert.ok(S.party.length > 1 && S.party.length <= g.maxParty(), 'as many as there is room for');
  assert.deepEqual(SW.filter((id) => S.npcs[id].guildNPC), SW);
});

test('"Not now": they do not ask again, but any of them can be asked', () => {
  const g = makeGame(), S = g.S;
  shop(g); pick(g, /beside the Swords/); g.setFlag('clementine.spared', S.t); endFight(g, 'victory'); finish(g);
  guild(g); land(g); until(g, at(7, 9));
  g.shown = null; OW.check(g); pick(g, /Not now/); finish(g);
  g.shown = null; OW.check(g); assert.equal(g.shown, null);
  assert.deepEqual(OW.owes(g, 'swords'), SW);
  assert.equal(OW.welcome(g, 'swords', (t) => t)[0].fn().includes('Red Test'), true);
  assert.ok(S.npcs.dyne.guildNPC);
});

test('lose, run or walk away and they die there; pay them to be elsewhere and they live, but owe you nothing', () => {
  let g = makeGame();
  shop(g); pick(g, /Back away/); finish(g); until(g, at(6, 21));
  assert.deepEqual(living(g), [], 'walked away');
  g = makeGame(); shop(g); pick(g, /beside the Swords/); endFight(g, 'fled'); finish(g); until(g, at(6, 21));
  assert.deepEqual(living(g), [], 'ran');
  g = makeGame(); shop(g, true); pick(g, /Stay out/); finish(g); until(g, at(6, 21));
  assert.deepEqual(living(g), [], 'let Khajit go by');
  const rec = (id) => CMP.completion(g.S).parts.find((p) => p.id === 'recruits').items.find((i) => i.id === id);
  assert.ok(rec('peter').missed);
  g = makeGame(); g.S.coin = 1e6;
  assert.equal(g.hireSwords(), null);
  guild(g); land(g);
  shop(g); assert.doesNotMatch(g.shown.text, /Swords of Darkness/);
  pick(g, /Fight her$/); assert.equal(g.fought.allies.length, 0);
  g.setFlag('clementine.spared', g.S.t); endFight(g, 'victory'); finish(g);
  until(g, at(8));
  assert.deepEqual(living(g), SW);
  assert.equal(OW.owes(g, 'swords'), null);
});

test('Nfirea dead or away: they come for him all the same, and the Swords can still be saved there', () => {
  const g = makeGame(), S = g.S;
  S.npcs.nfirea.alive = false;
  shop(g);
  assert.match(g.shown.text, /Swords of Darkness/);
  pick(g, /beside the Swords/); g.setFlag('clementine.dead', S.t); endFight(g, 'victory'); finish(g);
  assert.equal(outcome(S, 'clementine'), 'no_nfirea');
  assert.ok(!S.flags['nfirea.taken']);
  until(g, at(8));
  assert.deepEqual(living(g), SW);
  assert.deepEqual(OW.owes(g, 'swords'), SW);
});

test('the night is put to you, its beats run in order, and the Chronicle tells you where the Swords will be', () => {
  const g = makeGame();
  until(g, at(6, 18));
  assert.ok(CHR.sideNodes(g).some((p) => p.id === 'p:swords'));
  const a = askable(g, EVENT_BY_ID.clementine);
  assert.ok(a && !a.why);
  for (const why of [null, 'khajit', 'no_nfirea']) {
    const L = LIVE.clementine(g, why), seen = new Set();
    let m = -1e9;
    for (const b of L.beats) {
      assert.ok(b.m >= m, `${why}: in order at ${b.m}`); m = b.m;
      for (const [k] of b.put || []) seen.add(k);
      for (const [k] of [...(b.go || []), ...(b.act || [])]) assert.ok(seen.has(k), `${why}: ${k} is there at ${b.m}`);
      for (const k of b.drop || []) if (!seen.has(k)) assert.fail(`${why}: ${k} dropped before put`);
    }
    for (const id of SW) assert.ok(seen.has(id));
  }
});
