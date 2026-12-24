// The Sorcerer King at Feo Jera (sim/director.js dwarf_visit, feo_berkana; sim/live_events.js; game/scenes.js
// s_dwarf_visit; game/feojera.js): the quagoa in the garrison's yard, the Death Knights, the bargain, and Gondo
// Firebeard, who goes to the Sorcerer Kingdom unless you talk him out of it or take him into your guild.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { Live } = await import('../js/game/live.js');
const { PLACES } = await import('../js/world/geo.js');
const { TIMELINE, EVENT_BY_ID, outcome, dueSoon, divergences } = await import('../js/sim/director.js');
const { LIVE, INVOLVES } = await import('../js/sim/live_events.js');
const FJ = await import('../js/game/feojera.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const Y = FJ.YARD;
const world = new World({});

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 40, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.asked = { text, opts }; } }, { get: (o, k) => o[k] || (() => {}) });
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
  // every other event goes as the story has it, unseen, so none opens a scene
  for (const ev of TIMELINE) if (ev.id !== 'dwarf_visit' && ev.id !== 'feo_berkana') (g.S.eventSkip ||= {})[ev.id] = 0;
  g.mode = 'explore';
  return g;
}
const until = (g, t) => g.advanceTime(Math.max(0, t - g.S.t));
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
const choose = (g, re) => { const o = g.asked?.opts.find((x) => re.test(x.label)); assert.ok(o, `${re} in ${g.asked?.opts.map((x) => x.label).join(' / ')}`); g.asked = null; o.fn(); };
// Gondo as Feo Jera's roster has him (sim/cityfolk.js), met
const gondo = (g, aff = 0) => { g.S.npcs.gondo = { id: 'gondo', name: 'Gondo Firebeard', sex: 'm', race: 'dwarf', role: 'villager', preset: 'gondo', place: 'dwarves', city: 'dwarves', home: 'feo_inn', alive: true, met: true, aff, trust: 0, mem: [], lvl: 11 }; return g.S.npcs.gondo; };
// in Feo Jera, in the garrison's yard as the quagoa come in: the beats up to the turning point played, the scene open
function inFeo(g) { g.S.abroad = { region: 'dwarves' }; g.city = { region: 'dwarves', gen: { placeAt: () => 'dwarves', regionName: () => 'Feo Jera', flagged: () => [] } }; }
function yard(g) {
  const ev = EVENT_BY_ID.dwarf_visit;
  until(g, ev.t - 60);
  inFeo(g);
  g.placePlayer({ x: Y.x + 12, z: Y.z + 1 }, 0);
  const def = LIVE.dwarf_visit(g, null), L = new Live(g);
  g.live = L;
  L.run = { ev, why: null, def, t0: ev.t, i: 0, actors: {}, packs: [], watch: null };
  const i = def.beats.findIndex((b) => b.scene);
  for (const b of def.beats.slice(0, i)) L.beat(b, true);
  g.S.arcsDone.dwarf_visit = g.S.t;
  (g.S.eventPending ||= {}).dwarf_visit = g.S.t;
  assert.ok(g.scenes.start(ev.scene, ev));
  return { ev, def, L, i };
}
const after = (g, r, upTo = 999) => { for (const b of r.def.beats.slice(r.i + 1, -1)) if (b.m <= upTo) r.L.beat(b, false); };

test('left alone: the Sorcerer King takes the runesmiths, and Gondo goes to E-Rantel', () => {
  const g = makeGame(), S = g.S;
  assert.ok(EVENT_BY_ID.dwarf_visit.t > EVENT_BY_ID.sorcerer_kingdom.t, 'after the Sorcerer Kingdom is founded');
  until(g, at(181)); // past the time it waits for you to be asked (director.js HOLD)
  assert.equal(outcome(S, 'dwarf_visit'), 'story');
  assert.equal(outcome(S, 'feo_berkana'), 'story');
  assert.ok(S.chronicle.some((c) => /Death Knights break them and take it back/.test(c.text)));
  assert.ok(S.chronicle.some((c) => /takes back Feo Berkana.*Gondo among them/.test(c.text)));
  const n = S.npcs.gondo;
  assert.ok(n && n.alive, 'his record, made though you never went to Feo Jera');
  assert.equal(n.place, 'erantel');
  assert.equal(n.home, 'er_inn_silver');
  assert.equal(n.work, 'er_smithy:spot');
  assert.ok(!('city' in n));
  assert.ok(world.plan.buildings.er_inn_silver && world.plan.buildings.er_smithy.inside, 'somewhere to stand there (sim/npcs.js: inside the smithy)');
  assert.ok(S.flags['gondo.sorcerer']);
  assert.ok(!divergences(S).some((d) => d.id === 'feo_berkana'));
});

test('put to you wherever you are: near it in Feo Jera, and told why if you know Gondo', () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.dwarf_visit;
  assert.equal(ev.abroad, 'dwarves');
  assert.equal(INVOLVES.dwarf_visit(g), null);
  gondo(g);
  assert.match(INVOLVES.dwarf_visit(g), /Gondo/);
  assert.match(ev.tease(g, null), /quagoa/);
  until(g, ev.t - 30 * 60);
  assert.notEqual(dueSoon(g, S.t)?.ev.id, 'dwarf_visit', 'not before it begins');
  until(g, ev.t - 20 * 60);
  const far = dueSoon(g, S.t);
  assert.equal(far?.ev.id, 'dwarf_visit', 'in the borderlands: put to you all the same (the Chronicle opens on it)');
  assert.equal(far.near, false);
  assert.match(far.how, /Gondo/);
  inFeo(g);
  g.player.body.pos.x = Y.x + 20; g.player.body.pos.z = Y.z;
  assert.equal(dueSoon(g, S.t)?.ev.id, 'dwarf_visit');
  assert.equal(dueSoon(g, S.t).near, true, 'by the yard: asked there');
});

test('stand in the line: a real fight, the garrison and two Death Knights against the quagoa where they stand', () => {
  const g = makeGame(), S = g.S, r = yard(g), A = r.L.run.actors;
  assert.ok(FJ.QUAGOA.every((k) => A[k]) && A.ainz && A.aura && A.shalltear && A.dk1 && A.dk2 && A.feo_guard_0, 'everyone is there');
  assert.match(g.shown.text, /black knights/);
  pick(g, /Stand in the line/);
  const o = g.fought;
  assert.equal(o.enemies.length, 7);
  assert.deepEqual(o.enemies.map((u) => u.mid).sort(), ['quagoa', 'quagoa', 'quagoa', 'quagoa', 'quagoa', 'quagoa', 'quagoa_lord']);
  assert.ok(o.enemies.every((u) => u.ent) && o.allies.every((u) => u.ent), 'they fight where they stand');
  assert.deepEqual(o.allies.map((u) => u.mid), ['dwarf_soldier', 'dwarf_soldier', 'dwarf_soldier', 'dwarf_soldier', 'death_knight', 'death_knight']);
  assert.ok(o.allies.every((u) => u.controlled === false), 'you give them no orders');
  assert.equal(o.meta.lethal, true);
  g.fought = null; g.mode = 'scene';
  o.onEnd({ state: 'victory' }, { state: 'victory' });
  assert.match(g.shown.text, /scythes through wheat/);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'dwarf_visit'), 'story');
  after(g, r, 5);
  assert.ok(FJ.QUAGOA.every((k) => A[k].pose === 'dead'));
});

test('watch it, or keep back: the knights break them all the same', () => {
  const g = makeGame(), r = yard(g);
  pick(g, /Watch from the mouth/);
  const o = g.watched;
  assert.equal(o.units.a.length, 6);
  assert.equal(o.units.b.length, 7);
  g.watched = null; g.mode = 'explore';
  o.onDone({ winner: 'a' });
  pick(g, /Continue/);
  assert.equal(outcome(g.S, 'dwarf_visit'), 'story');
  const k = makeGame(), q = yard(k);
  pick(k, /Keep back/);
  after(k, q, 5);
  assert.ok(FJ.QUAGOA.every((x) => q.L.run.actors[x].pose === 'dead'), 'cut down in front of you');
});

test('Gondo asks you what you would do: go, come to your guild, or stay if he trusts you', () => {
  // go: as the story has it
  const g = makeGame(), n = gondo(g, 10), r = yard(g);
  pick(g, /Keep back/);
  after(g, r);
  assert.ok(r.L.run.actors.gondo, 'he comes out of the tunnel');
  assert.match(g.asked.text, /What would you do/);
  assert.equal(g.asked.opts.length, 2, 'no guild of yours to offer');
  choose(g, /Go with him/);
  until(g, at(181)); // past the time it waits for you to be asked (director.js HOLD)
  assert.equal(outcome(g.S, 'feo_berkana'), 'story');
  assert.equal(g.S.npcs.gondo.place, 'erantel');
  assert.equal(g.S.npcs.gondo, n, 'the same Gondo, moved');
  // stay, not trusted enough: he goes anyway
  const h = makeGame(); gondo(h, 10); const s = yard(h);
  pick(h, /Keep back/); after(h, s);
  choose(h, /Stay/);
  assert.match(h.asked.text, /10\/25/);
  until(h, at(181)); // past the time it waits for you to be asked (director.js HOLD)
  assert.equal(outcome(h.S, 'feo_berkana'), 'story');
  // stay, trusted: he stays in Feo Jera, and the runesmiths go without him
  const k = makeGame(); gondo(k, 30); const t = yard(k);
  pick(k, /Keep back/); after(k, t);
  choose(k, /Stay/);
  until(k, at(181)); // past the time it waits for you to be asked (director.js HOLD)
  assert.equal(outcome(k.S, 'feo_berkana'), 'stayed');
  assert.equal(k.S.npcs.gondo.place, 'dwarves');
  assert.ok(k.S.chronicle.some((c) => /Guided by a dwarf of Feo Jera/.test(c.text)));
  assert.ok(divergences(k.S).some((d) => d.id === 'feo_berkana' && /talked Gondo Firebeard out of going/.test(d.note)));
  // your guild: he joins it, and is not taken
  const m = makeGame(); gondo(m, 0); m.S.guild = { name: 'Test', members: [] }; m.guildHome = () => ({ place: 'erantel', home: null }); m.assignGuildRooms = () => {};
  const u = yard(m);
  pick(m, /Keep back/); after(m, u);
  choose(m, /Come to my guild/);
  assert.ok(m.S.npcs.gondo.guildNPC);
  until(m, at(181)); // past the time it waits for you to be asked (director.js HOLD)
  assert.equal(outcome(m.S, 'feo_berkana'), 'gondo_yours');
  assert.ok(m.S.npcs.gondo.guildNPC && !m.S.flags['gondo.sorcerer'], 'still of your guild, not the Sorcerer King\'s');
});

test('not asked if you never met him', () => {
  const g = makeGame(); const n = gondo(g); n.met = false;
  const r = yard(g);
  pick(g, /Keep back/); after(g, r);
  assert.ok(!r.L.run.actors.gondo);
  assert.equal(g.asked, undefined);
});
