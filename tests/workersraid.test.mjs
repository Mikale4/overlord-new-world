// The workers' raid on the Tomb (sim/director.js workers_leave, workers_raid, workers_back; sim/live_events.js; game/
// scenes.js s_workers_leave, s_workers_raid; game/raid.js): the morning they set out from Arwintar you can warn
// Foresight off, pay them, ride with them or let them go; the night they go in you can go down with them and stand
// with them before the master of the Tomb, tell him the truth and ask for their lives, or stand aside; serving the
// Tomb, you can watch from the guild's box, face them yourself, or ask for the girl. Each way ends differently.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { World } = await import('../js/world/world.js');
const RAID_GAME = await import('../js/game/game.js');
const { Game, DEFAULT_SETTINGS } = RAID_GAME;
const { Scenes } = await import('../js/game/scenes.js');
const { PLACES } = await import('../js/world/geo.js');
const { TIMELINE, EVENT_BY_ID, outcome, dueSoon, divergences } = await import('../js/sim/director.js');
const { LIVE, INVOLVES } = await import('../js/sim/live_events.js');
const NZ = await import('../js/rpg/nazarick.js');
const RAID = await import('../js/game/raid.js');
const { DAY, HOUR } = await import('../js/sim/time.js');

const at = (d, h = 0) => d * DAY + h * HOUR;
const F = ['hekkeran', 'imina', 'roberdyck', 'arche'];
const T = PLACES.nazarick;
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
  for (const ev of TIMELINE) if (!ev.id.startsWith('workers')) (S.eventSkip ||= {})[ev.id] = 0;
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
const endWatch = (g, winner) => { const o = g.watched; g.watched = null; g.mode = 'explore'; o.onDone({ winner }); };
const alive = (g) => F.filter((id) => g.S.npcs[id].alive);
// the event fired with you there, its scene open (as sim/director.js runDirector does)
function fire(g, id) {
  const ev = EVENT_BY_ID[id];
  if (g.S.t < ev.t) until(g, ev.t - 60);
  g.S.arcsDone[id] = g.S.t;
  (g.S.eventPending ||= {})[id] = g.S.t;
  assert.ok(g.scenes.start(ev.scene, ev));
  return ev;
}
// up to just before the raid, with everything before it as the story has it
function toRaid(g) {
  until(g, EVENT_BY_ID.workers_raid.t - 2 * HOUR);
  assert.equal(outcome(g.S, 'workers_leave'), 'story');
  g.placePlayer({ x: T.x + 6, z: T.z + 40 }, Math.PI);
}

test('left alone: Foresight ride out of Arwintar, go into the Tomb, and do not come out', () => {
  const g = makeGame();
  until(g, at(102));
  assert.equal(outcome(g.S, 'workers_leave'), 'story');
  assert.equal(outcome(g.S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.ok(g.S.flags['foresight.lost']);
  assert.ok(!g.S.flags['foresight.saved']);
  assert.ok(!divergences(g.S).some((d) => d.id.startsWith('workers')), 'nothing listed as changed');
});

test('put to you where you can see it: outside the Pavilion in Arwintar, and at the Tomb\'s doors; and to whoever it concerns', () => {
  const g = makeGame(), S = g.S;
  until(g, EVENT_BY_ID.workers_leave.t - 50 * 60);
  g.mode = 'explore';
  assert.notEqual(dueSoon(g, S.t)?.ev.id, 'workers_leave', 'not in the borderlands');
  S.abroad = { region: 'arwintar' }; g.city = { region: 'arwintar', gen: { placeAt: () => 'arwintar', regionName: () => 'Arwintar', flagged: () => [] } };
  g.player.body.pos.x = 150; g.player.body.pos.z = 130;
  assert.equal(dueSoon(g, S.t)?.ev.id, 'workers_leave', 'in the street by the Pavilion');
  assert.match(EVENT_BY_ID.workers_leave.tease(g, null), /Singing Apple/);
  S.npcs.hekkeran.met = false; S.npcs.arche.met = false;
  assert.equal(INVOLVES.workers_leave(g), null);
  S.npcs.hekkeran.met = true;
  assert.match(INVOLVES.workers_leave(g), /Hekkeran/);
  // hired away, there is nothing to see
  g.setFlag('foresight.hired', S.t);
  assert.equal(EVENT_BY_ID.workers_leave.needs(g), 'hired');
  assert.notEqual(dueSoon(g, S.t)?.ev.id, 'workers_leave');
  g.setFlag('foresight.hired', 0);
  // the raid: at the Tomb, or because you rode with them, or because you serve it
  const h = makeGame();
  toRaid(h);
  assert.equal(dueSoon(h, h.S.t + 20 * 60)?.ev.id, 'workers_raid', 'by the Tomb');
  assert.equal(INVOLVES.workers_raid(h), 'you know Foresight, who took the job');
  for (const id of F) h.S.npcs[id].met = false;
  assert.equal(INVOLVES.workers_raid(h), null);
  h.setFlag('workers.joined', 1);
  assert.match(INVOLVES.workers_raid(h), /rode out/);
  h.setFlag('workers.joined', 0); NZ.naz(h.S).stance = 'servant';
  assert.match(INVOLVES.workers_raid(h), /Tomb you serve/);
  assert.match(EVENT_BY_ID.workers_raid.tease(h, null), /Lupusregina/);
  // their beats: all timed, one turning point each; Foresight walk with them (or go back inside, warned off)
  for (const id of ['workers_leave', 'workers_raid']) {
    const def = LIVE[id](h, null);
    assert.ok(def.beats.every((b) => Number.isFinite(b.m)) && def.beats.filter((b) => b.scene).length === 1, id);
    assert.ok(def.beats[0].put.some((p) => p[0] === 'hekkeran' && p[1] === '@hekkeran'), `${id}: as the people of Arwintar they are`);
  }
  const shown = [], L = { beat: (b) => shown.push(b) }, go = LIVE.workers_leave(h, null).beats.find((b) => b.m === 2);
  go.do(h, L, false);
  assert.ok(shown[0].go.some((q) => q[0] === 'arche'), 'with the rest, to the gate');
  h.setFlag('foresight.stopped', 1); shown.length = 0;
  go.do(h, L, false);
  assert.ok(!shown[0].go.some((q) => q[0] === 'arche') && shown[1].go.some((q) => q[0] === 'arche'), 'warned off: back inside');
});

test('warned off outside the Pavilion: Foresight stay, the others go in without them, and the four can join your guild', () => {
  const g = makeGame(), S = g.S;
  S.abroad = { region: 'arwintar' };
  NZ.naz(S).met = true; // you have stood in the Tomb: you know what is down there
  fire(g, 'workers_leave');
  assert.equal(g.shown.title, 'Outside the Singing Apple Pavilion');
  const r = Math.random; Math.random = () => 0;
  pick(g, /Warn them/);
  Math.random = r;
  assert.match(g.shown.text, /You do not have to make any of it up/);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_leave'), 'stopped');
  assert.ok(F.every((id) => !S.npcs[id].away), 'still in Arwintar');
  S.guild = { name: 'Test', members: [] };
  until(g, at(102));
  assert.equal(outcome(S, 'workers_raid'), 'stopped');
  assert.deepEqual(alive(g), F);
  assert.ok(S.flags['foresight.saved']);
  assert.ok(S.journal.some((j) => /turned down/.test(j.text || j)));
  assert.ok(g.foresightJoins('arche'));
  assert.ok(divergences(S).some((d) => d.id === 'workers_leave' && /talked Foresight out/.test(d.note)));
});

test('a servant of the Tomb who warns them off pays for it; turned down, you can still ride with them, to their camp by the Tomb', () => {
  const g = makeGame(), S = g.S;
  S.abroad = { region: 'arwintar' };
  const N = NZ.naz(S); N.stance = 'servant'; N.favor = 50; N.rank = 1;
  fire(g, 'workers_leave');
  const r = Math.random; Math.random = () => 0;
  pick(g, /Warn them/);
  Math.random = r;
  assert.equal(N.favor, 40);
  assert.match(g.shown.text, /Favour with Nazarick: -10/);

  const h = makeGame(), H = h.S;
  H.abroad = { region: 'arwintar' };
  fire(h, 'workers_leave');
  Math.random = () => 0.999;
  pick(h, /Warn them/);
  Math.random = r;
  assert.match(h.shown.text, /some of us need this one more/);
  pick(h, /Ride out with them/);
  assert.equal(outcome(H, 'workers_leave'), 'story');
  assert.ok(H.flags['workers.joined']);
  assert.equal(H.abroad, null, 'back in the Kingdom');
  assert.equal(H.t, EVENT_BY_ID.workers_raid.t - 2 * HOUR, 'the evening they go in');
  const p = h.player.body.pos;
  assert.ok(Math.hypot(p.x - T.x, p.z - T.z) > 60 && Math.hypot(p.x - T.x, p.z - T.z) < 100, 'at their camp, outside the Tomb\'s reach');
  assert.ok(H.chronicle.some((c) => /and you with them/.test(c.text)));
  assert.match(INVOLVES.workers_raid(h), /rode out/);
});

test('with the workers into the Tomb: tell its master the truth and ask for all of them, and all of you wake by Carne', () => {
  const g = makeGame(), S = g.S;
  toRaid(g);
  g.setFlag('workers.joined', 1);
  fire(g, 'workers_raid');
  assert.match(g.shown.text, /Hekkeran looks back at you/);
  pick(g, /Go down with Foresight/);
  assert.ok(g.tomb?.raid && g.city?.tomb);
  assert.equal(g.scenes.active.ev.id, 'workers_raid', 'the event waits on you in the Tomb');
  assert.equal(g.shown.title, 'The First Floor');
  assert.ok(F.every((id) => g.tomb.find('raid_' + id)), 'Foresight beside you');
  pick(g, /Step in after him/);
  assert.equal(g.tomb.stage, 'raid');
  assert.equal(g.shown.title, 'The Amphitheatre');
  assert.ok(g.tomb.find('raid_ainz') && g.tomb.find('raid_aura') && g.tomb.find('raid_mare'));
  const P = g.player.body.pos;
  assert.ok(Math.hypot(P.x - RAID.SAND.x, P.z - RAID.SAND.z) < 10, 'on the sand of the Amphitheatre');
  assert.equal(g.save('1'), false, 'nothing is saved inside the Tomb');
  g.tomb.use(g.tomb.find('raid_arche'));
  assert.match(g.shown.text, /Tenth tier/);
  pick(g, /Continue/);
  // nothing else of the story while you are inside
  until(g, S.t + 10 * 60);
  assert.equal(outcome(S, 'workers_raid'), null);
  g.tomb.say('again', 'again', [{ label: 'Back', fn: () => g.tomb.raid.trap() }]);
  pick(g, /Back/);
  pick(g, /tell him the truth/);
  assert.match(g.shown.text, /The truth/);
  const r = Math.random; Math.random = () => 0;
  pick(g, /let all of you go/);
  Math.random = r;
  assert.match(g.shown.text, /Control Amnesia/);
  pick(g, /Continue/);
  assert.ok(!g.tomb && !g.city, 'out, on the borderlands\' map');
  assert.equal(outcome(S, 'workers_raid'), 'spared');
  assert.deepEqual(alive(g), F);
  assert.equal(Math.round((S.t % DAY) / HOUR), 7, 'you wake in the morning');
  const C = PLACES.carne;
  assert.ok(Math.hypot(P.x - C.x, P.z - C.z) < 40, 'outside Carne');
  assert.equal(g.shown.title, 'Outside Carne Village');
  assert.match(g.shown.text, /Four people are sitting up/);
  pick(g, /Continue/);
  until(g, at(102));
  assert.ok(S.flags['foresight.saved']);
  assert.ok(F.every((id) => !S.npcs[id].away && S.npcs[id].alive));
  assert.ok(S.journal.some((j) => /nothing in their heads/.test(j.text || j)));
  assert.ok(divergences(S).some((d) => d.id === 'workers_raid' && /memories taken/.test(d.note)));
});

test('Hekkeran\'s lie: stand with them against the master of the Tomb and lose, and only you wake; beat him, and he lets all of you go', () => {
  const g = makeGame(), S = g.S;
  toRaid(g);
  fire(g, 'workers_raid');
  pick(g, /Follow the workers down/);
  pick(g, /Step in after him/);
  pick(g, /Let Hekkeran answer/);
  assert.match(g.shown.text, /your friends/);
  assert.ok(g.shown.opts.find((o) => /Stand with/.test(o.label)).threat, 'the danger is shown');
  pick(g, /Stand with Foresight/);
  assert.equal(g.fought.enemies[0].mid, 'ainz');
  assert.equal(g.fought.enemies[0].lvl, 100);
  assert.deepEqual(g.fought.allies.map((u) => u.name), ['Hekkeran Termite', 'Imina', 'Roberdyck Goltron', 'Arche Eeb Rile Furt']);
  assert.ok(g.fought.allies.every((u) => u.lvl >= 14 && !u.controlled), 'as themselves, on their own judgement');
  endFight(g, 'defeat');
  assert.ok(!S.dead, 'beaten, not killed');
  assert.match(g.shown.text, /You stood with them/);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.match(g.shown.text, /Every bone in your body hurts/);
  assert.ok(S.chronicle.some((c) => /Foresight among them/.test(c.text)));

  const h = makeGame();
  toRaid(h);
  fire(h, 'workers_raid');
  pick(h, /Follow the workers down/);
  pick(h, /Hold back/);
  pick(h, /Draw steel/);
  endFight(h, 'victory');
  assert.match(h.shown.text, /instructive/);
  pick(h, /Continue/);
  assert.equal(outcome(h.S, 'workers_raid'), 'spared');
  assert.deepEqual(alive(h), F);
  assert.ok(NZ.naz(h.S).heat >= 15, 'the Tomb will remember you (20, less a night\'s cooling: rpg/nazarick.js)');
});

test('Foresight first met in Arwintar after it is all over: where each way left them', () => {
  const { settleForesight } = RAID_GAME;
  const meet = (flags) => Object.fromEntries(F.map((id) => { const n = { alive: true }; settleForesight({ flags }, id, n); return [id, n.alive ? (n.away ? 'away' : 'home') : 'dead']; }));
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 1 }), { hekkeran: 'dead', imina: 'dead', roberdyck: 'dead', arche: 'dead' }, 'as the story has it');
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 1, 'arche.spared': 1, 'foresight.saved': 1 }), { hekkeran: 'dead', imina: 'dead', roberdyck: 'dead', arche: 'home' }, 'the girl you asked for');
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 0, 'workers.spared': 1, 'foresight.saved': 1 }), { hekkeran: 'home', imina: 'home', roberdyck: 'home', arche: 'home' }, 'all four let go');
  assert.deepEqual(meet({ 'foresight.gone': 1 }), { hekkeran: 'away', imina: 'away', roberdyck: 'away', arche: 'away' }, 'still on the job');
  assert.deepEqual(meet({ 'foresight.hired': 1 }).arche, 'away', 'on your job');
  assert.deepEqual(meet({ 'foresight.stopped': 1 }).arche, 'home', 'talked out of it');
});

test('truth told, the girl asked for: Arche goes home alone; stand aside and see the rest of it', () => {
  const g = makeGame(), S = g.S;
  toRaid(g);
  fire(g, 'workers_raid');
  pick(g, /Follow the workers down/);
  pick(g, /Step in after him/);
  pick(g, /tell him the truth/);
  const r = Math.random; Math.random = () => 0;
  pick(g, /the girl go/);
  Math.random = r;
  assert.match(g.shown.text, /Your sisters/);
  assert.ok(!g.tomb.find('raid_arche'), 'she is gone');
  pick(g, /Stand aside/);
  pick(g, /Watch/);
  assert.equal(g.watched.units.a.length, 3, 'the three of them');
  assert.equal(g.watched.units.b[0].mid, 'ainz');
  assert.equal(g.watched.bell, false, 'to the end');
  endWatch(g, 'b');
  assert.ok(g.tomb.find('raid_hekkeran').state === 'dead');
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'arche');
  assert.deepEqual(alive(g), ['arche']);
  assert.match(g.shown.text, /You remember a stair/);
  until(g, at(102));
  assert.ok(!S.npcs.arche.away);
  assert.ok(S.journal.some((j) => /back at the Singing Apple Pavilion in Arwintar, alone/.test(j.text || j)));

  // asked and refused: they die, and you live
  const h = makeGame();
  toRaid(h);
  fire(h, 'workers_raid');
  pick(h, /Follow the workers down/);
  pick(h, /Step in after him/);
  pick(h, /tell him the truth/);
  Math.random = () => 0.999;
  pick(h, /let all of you go/);
  Math.random = r;
  assert.match(h.shown.text, /Not theirs/);
  pick(h, /Stand aside/);
  pick(h, /Watch/);
  endWatch(h, 'b');
  pick(h, /Continue/);
  assert.equal(outcome(h.S, 'workers_raid'), 'story');
  assert.deepEqual(alive(h), []);
});

test('how likely the master is to listen: your words, and what the Tomb thinks of you', () => {
  const g = makeGame(), S = g.S;
  const base = RAID.pleaChance(S, 0.08);
  NZ.naz(S).stance = 'enemy';
  assert.ok(RAID.pleaChance(S, 0.08) < base);
  NZ.naz(S).stance = 'servant'; NZ.naz(S).rank = 3;
  assert.ok(RAID.pleaChance(S, 0.08) > base + 0.3);
  NZ.naz(S).stance = null; NZ.naz(S).rank = 0;
  S.player.equip.acc1 = 'ring_aog';
  assert.ok(RAID.pleaChance(S, 0.08) >= base + 0.3, 'the Ring\'s bearer is one of the guild to him');
});

test('serving the Tomb: watch from the guild\'s box, face them yourself, or ask the master for the girl', () => {
  const serve = (g) => { const N = NZ.naz(g.S); N.stance = 'servant'; N.favor = 100; N.rank = 2; };
  const g = makeGame(), S = g.S;
  serve(g);
  toRaid(g);
  fire(g, 'workers_raid');
  assert.match(g.shown.text, /Lupusregina is sitting/);
  pick(g, /guild's box/);
  assert.equal(g.tomb.why, 'raidwatch');
  assert.equal(g.shown.title, 'The guild\'s box');
  const P = g.player.body.pos;
  assert.ok(Math.abs(P.x - RAID.BOX.x) < 2 && Math.abs(P.z - RAID.BOX.z) < 2 && P.y > RAID.SAND.y + 6, 'up in the box, over the sand');
  pick(g, /Watch from the box/);
  assert.equal(g.watched.units.a.length, 4);
  assert.match(g.watched.from, /guild's box/);
  endWatch(g, 'b');
  assert.equal(NZ.naz(S).favor, 105);
  pick(g, /Step into the Gate/);
  assert.ok(!g.tomb);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.ok(S.journal.some((j) => /watched from the guild's box/.test(j.text || j)));
  assert.ok(S.chronicle.some((c) => /Foresight among them/.test(c.text) && c.seen), 'you saw it');

  // face them yourself
  const h = makeGame();
  serve(h);
  toRaid(h);
  fire(h, 'workers_raid');
  pick(h, /guild's box/);
  pick(h, /face them yourself/);
  assert.equal(h.fought.enemies.length, 4);
  assert.ok(h.fought.meta.nazarick, 'no shadow demon of yours to help: this is for the master');
  const karma = h.S.player.karma;
  endFight(h, 'victory');
  assert.equal(NZ.naz(h.S).favor, 115);
  assert.ok(h.S.player.karma < karma);
  pick(h, /Go back up/);
  assert.equal(outcome(h.S, 'workers_raid'), 'story');
  assert.ok(h.S.journal.some((j) => /killed Foresight yourself/.test(j.text || j)));

  // ask for the girl: an Agent may
  const k = makeGame();
  serve(k);
  toRaid(k);
  fire(k, 'workers_raid');
  pick(k, /guild's box/);
  pick(k, /spare the girl/);
  assert.equal(NZ.naz(k.S).favor, 80);
  assert.match(k.shown.text, /You will remember that you asked/);
  pick(k, /Watch the rest/);
  assert.equal(k.watched.units.a.length, 3);
  endWatch(k, 'b');
  pick(k, /Step into the Gate/);
  assert.equal(outcome(k.S, 'workers_raid'), 'arche');
  assert.deepEqual(alive(k), ['arche']);

  // a Curiosity who asks is laughed at
  const m = makeGame();
  serve(m); NZ.naz(m.S).rank = 0; NZ.naz(m.S).favor = 0;
  toRaid(m);
  fire(m, 'workers_raid');
  pick(m, /guild's box/);
  const r = Math.random; Math.random = () => 0.5;
  pick(m, /spare the girl/);
  Math.random = r;
  assert.match(m.shown.text, /He's busy/);
});

test('every event of the raid is on the timeline in order, and its days are this game\'s', () => {
  const ids = TIMELINE.map((e) => e.id);
  assert.ok(ids.indexOf('workers_offer') < ids.indexOf('workers_leave') && ids.indexOf('workers_leave') < ids.indexOf('workers_raid') && ids.indexOf('workers_raid') < ids.indexOf('workers_back'));
  assert.equal(EVENT_BY_ID.workers_leave.abroad, 'arwintar');
  assert.ok(!EVENT_BY_ID.workers_raid.abroad, 'the raid is in the borderlands');
});

test('the master of the Tomb on the sand: he lets them come, then takes them one at a time, and nothing of theirs reaches him', async () => {
  const { Battle } = await import('../js/rpg/combat.js');
  const { ABILITIES } = await import('../js/data/abilities.js');
  for (const seed of [1, 2, 3]) {
    const W = 13, H = 11, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
    const a = F.map((id) => RAID.foresightUnit(null, id, 'ally')), z = RAID.ainzOnTheSand();
    a.forEach((u, i) => { u.hint = { x: 3, z: 3 + i }; }); z.hint = { x: 9, z: 5 };
    const bt = new Battle({ grid, allies: a, enemies: [z], seed, inv: [], canFlee: false, title: 'test' });
    let turns = 0, deadAt = null, waited = 0;
    for (let i = 0; i < 3000 && bt.state === 'active'; i++) {
      const u = bt.next(); bt.events.length = 0;
      if (!u || !u.alive || bt.cur !== u) continue;
      if (u === z) turns++;
      bt.runAI(u);
      if (u === z) {
        waited += bt.events.some((e) => /lets them come/.test(e.text || '')) ? 1 : 0;
        const used = bt.events.map((e) => ABILITIES[e.ability]).filter(Boolean);
        if (turns <= 6 && z.hp > z.maxHp * 0.75) assert.ok(!used.some((ab) => ab.aoe || ab.line || ab.superTier || (ab.kind === 'spell' && (ab.tier ?? 99) > 3)), `nothing that strikes many, or past the third tier, while he toys: ${used.map((ab) => ab.name)}`);
      }
      bt.events.length = 0;
      if (deadAt == null && a.some((x) => !x.alive)) deadAt = turns;
    }
    assert.equal(bt.state, 'defeat', 'Foresight lose');
    assert.equal(waited, 2, 'two turns of letting them come');
    assert.ok(deadAt >= 3, 'nobody dies before he lifts a hand');
    assert.ok(turns >= 5, `a fight worth watching (${turns} of his turns)`);
    assert.equal(z.hp, z.maxHp, 'nothing of theirs reaches him (his immunities)');
  }
});
