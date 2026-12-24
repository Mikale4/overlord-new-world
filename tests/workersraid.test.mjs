// The workers' raid on the Tomb (sim/director.js workers_leave, workers_raid, workers_back; sim/live_events.js; game/
// scenes.js s_workers_leave, s_workers_raid; game/raid.js): the morning they set out from Arwintar you can warn
// Foresight off, pay them, ride with them or let them go; the night they go in you can go down with them and stand
// with them before the master of the Tomb, who fights as a warrior and then as himself, or stand aside; serving the
// Tomb, you can tell them all to turn back at the doors, bargain with him for their lives, watch from the guild's box,
// or face them yourself. Saved, all four ask to join your guild, if you have one and land (game/owed.js).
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
const OW = await import('../js/game/owed.js');
const EST = await import('../js/rpg/estate.js');
const { HOUSE5, TOMB } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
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
// up to just before the raid, with everything before it as the story has it. The hundred days before it are lived
// through once, and every game that has not gone past them yet starts from there (keeping what the test gave it: how it
// stands with the Tomb, a guild, land).
let eve = null;
function toRaid(g) {
  const t = EVENT_BY_ID.workers_raid.t - 2 * HOUR, S = g.S;
  if (!eve) { const b = makeGame(); until(b, t); eve = JSON.stringify(b.S); }
  if (S.t < t) {
    const own = Object.fromEntries(['naz', 'guild', 'estate'].filter((k) => S[k]).map((k) => [k, S[k]]));
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, JSON.parse(eve), own);
  }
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

test('put to you wherever you are; asked there outside the Pavilion in Arwintar, and at the Tomb\'s doors; and told whom it concerns', () => {
  const g = makeGame(), S = g.S;
  until(g, EVENT_BY_ID.workers_leave.t - 30 * 60);
  g.mode = 'explore';
  assert.notEqual(dueSoon(g, S.t)?.ev.id, 'workers_leave', 'not before it begins');
  until(g, EVENT_BY_ID.workers_leave.t - 16 * 60);
  g.mode = 'explore';
  const far = dueSoon(g, S.t);
  assert.equal(far?.ev.id, 'workers_leave', 'in the borderlands: put to you all the same (the Chronicle opens on it)');
  assert.equal(far.near, false);
  S.abroad = { region: 'arwintar' }; g.city = { region: 'arwintar', gen: { placeAt: () => 'arwintar', regionName: () => 'Arwintar', flagged: () => [] } };
  g.player.body.pos.x = 150; g.player.body.pos.z = 130;
  assert.equal(dueSoon(g, S.t)?.ev.id, 'workers_leave', 'in the street by the Pavilion');
  assert.equal(dueSoon(g, S.t).near, true, 'asked there');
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
  assert.equal(dueSoon(h, EVENT_BY_ID.workers_raid.t - 28 * 60)?.ev.id, 'workers_raid', 'by the Tomb');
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

test('warned off outside the Pavilion: Foresight stay, the others go in without them; alive, and friends, but they never had to be saved', () => {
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
  S.estate = EST.newEstate('meadow', S.t);
  assert.equal(OW.owes(g, 'foresight'), null, 'they do not ask to join for it');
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

const down = (g) => { pick(g, /Follow the workers down|Go down with Foresight/); pick(g, /Stay with Foresight/); pick(g, /Step in after him/); };
const settle = (g) => { g.S.guild = { name: 'Red Test', members: [], rooms: {} }; g.S.estate = EST.newEstate('meadow', g.S.t); };
const servant = (g, favor) => { const N = NZ.naz(g.S); N.stance = 'servant'; N.favor = favor; N.rank = NZ.rankFor ? NZ.rankFor(favor) : 2; };

test('stand with Foresight: the master of the Tomb as a warrior, then as himself; beat both, and he spares all of you, and they ask to join', () => {
  const g = makeGame(), S = g.S;
  settle(g);
  toRaid(g);
  g.setFlag('workers.joined', 1);
  fire(g, 'workers_raid');
  assert.match(g.shown.text, /Hekkeran looks back at you/);
  assert.ok(!g.shown.opts.some((o) => /turn back/.test(o.label)), 'only the Tomb\'s servant would stand in its doors');
  pick(g, /Go down with Foresight/);
  assert.ok(g.tomb?.raid && g.city?.tomb);
  assert.equal(g.scenes.active.ev.id, 'workers_raid', 'the event waits on you in the Tomb');
  assert.equal(g.shown.title, 'The First Floor');
  assert.ok(F.every((id) => g.tomb.find('raid_' + id)), 'Foresight beside you');
  pick(g, /Stay with Foresight/);
  pick(g, /Step in after him/);
  assert.equal(g.tomb.stage, 'raid');
  assert.equal(g.shown.title, 'The Amphitheatre');
  assert.ok(g.tomb.find('raid_ainz') && g.tomb.find('raid_aura') && g.tomb.find('raid_mare'));
  const P = g.player.body.pos;
  assert.ok(Math.hypot(P.x - RAID.SAND.x, P.z - RAID.SAND.z) < 10, 'on the sand of the Amphitheatre');
  assert.equal(g.save('1'), false, 'nothing is saved inside the Tomb');
  // nothing else of the story while you are inside
  until(g, S.t + 10 * 60);
  assert.equal(outcome(S, 'workers_raid'), null);
  pick(g, /tell him the truth/);
  assert.match(g.shown.text, /The truth/);
  pick(g, /Stand with Foresight/);
  // first the sword and the shield
  assert.match(g.shown.text, /round shield/);
  assert.ok(g.shown.opts.find((o) => /^Fight/.test(o.label)).threat, 'the danger is shown');
  pick(g, /^Fight/);
  let foe = g.fought.enemies[0];
  assert.equal(foe.mid, 'ainz_warrior');
  assert.equal(foe.lvl, 100);
  assert.equal(foe.waits, 2, 'the first blows are yours, for the truth');
  assert.deepEqual(g.fought.allies.map((u) => u.name), ['Hekkeran Termite', 'Imina', 'Roberdyck Goltron', 'Arche Eeb Rile Furt']);
  assert.ok(g.fought.allies.every((u) => u.lvl >= 14 && !u.controlled), 'as themselves, on their own judgement');
  endFight(g, 'victory');
  // then he shows you what he is; he gives you a moment first, if you ask
  assert.match(g.shown.text, /I am a magic caster, and this is my house/);
  pick(g, /moment to see to your wounds/);
  assert.equal(g.mode, 'explore', 'free on the sand, to use what you carry');
  g.tomb.use(g.tomb.find('raid_arche'));
  assert.match(g.shown.text, /My sisters are asleep/);
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('raid_ainz'));
  assert.match(g.shown.text, /Take your time/);
  pick(g, /Face him as he is/);
  foe = g.fought.enemies[0];
  assert.equal(foe.mid, 'ainz');
  assert.ok(g.fought.allies.length === 4 && g.fought.meta.nazarick && g.fought.meta.lethal === false);
  endFight(g, 'victory');
  // his Guardians would have your head for it, and he holds them off
  assert.ok(['albedo', 'shalltear', 'cocytus', 'demiurge'].every((id) => g.tomb.find('raid_g_' + id)));
  assert.match(g.shown.text, /Give us the word/);
  pick(g, /Say nothing/);
  assert.match(g.shown.text, /an enemy of the Great Tomb of Nazarick/);
  assert.match(g.shown.text, /I will remember that/);
  const N = NZ.naz(S);
  assert.equal(N.stance, 'enemy');
  assert.ok(N.heat <= 20 && !N.huntDue, 'no hunters for this');
  assert.ok(!NZ.isFallen(S, 'ainz', S.t), 'beaten, not killed');
  pick(g, /Continue/);
  assert.ok(!g.tomb && !g.city, 'out, on the borderlands\' map');
  assert.equal(outcome(S, 'workers_raid'), 'spared');
  assert.deepEqual(alive(g), F);
  assert.equal(g.shown.title, 'Outside the Tomb');
  assert.ok(Math.hypot(P.x - T.x, P.z - T.z) < 40, 'by its doors');
  assert.ok(S.journal.some((j) => /first as the warrior he was playing at, and then as himself/.test(j.text || j)));
  pick(g, /Continue/);
  // and they ask, all four of them
  assert.match(g.shown.text, /You have a guild\. You have land/);
  pick(g, /Welcome all four of them/);
  assert.ok(F.every((id) => S.npcs[id].guildNPC));
  pick(g, /Continue/);
  assert.equal(g.mode, 'explore');
  assert.equal(OW.owes(g, 'foresight'), null, 'asked and answered');
  until(g, at(102));
  assert.ok(F.every((id) => S.npcs[id].alive && S.npcs[id].guildNPC));
  assert.ok(!S.journal.some((j) => /back at the Singing Apple/.test(j.text || j)), 'they went home with you, not to Arwintar');
  assert.ok(divergences(S).some((d) => d.id === 'workers_raid' && /You saved Foresight/.test(d.note)));
});

test('lose to him, as the warrior or as himself, and that is the end of it: they die, and you wake by Carne', () => {
  const g = makeGame(), S = g.S;
  settle(g);
  toRaid(g);
  fire(g, 'workers_raid');
  down(g);
  pick(g, /Let Hekkeran answer/);
  assert.match(g.shown.text, /your friends/);
  pick(g, /Stand with Foresight/);
  pick(g, /^Fight/);
  assert.equal(g.fought.enemies[0].waits, 0, 'no first blows after that lie');
  endFight(g, 'defeat');
  assert.ok(!S.dead, 'beaten, not killed');
  assert.match(g.shown.text, /You stood with them/);
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.match(g.shown.text, /Every bone in your body hurts/);
  assert.equal(Math.round((S.t % DAY) / HOUR), 7, 'you wake in the morning');
  const C = PLACES.carne, P = g.player.body.pos;
  assert.ok(Math.hypot(P.x - C.x, P.z - C.z) < 40, 'outside Carne');
  assert.ok(S.chronicle.some((c) => /Foresight among them/.test(c.text)));
  assert.ok(!S.flags['foresight.owe']);

  const h = makeGame();
  toRaid(h);
  fire(h, 'workers_raid');
  pick(h, /Follow the workers down/);
  pick(h, /Stay with Foresight/);
  pick(h, /Hold back/);
  pick(h, /Draw steel/);
  pick(h, /^Fight/);
  endFight(h, 'victory');
  pick(h, /Face him as he is/);
  endFight(h, 'defeat');
  pick(h, /Continue/);
  assert.equal(outcome(h.S, 'workers_raid'), 'story');
  assert.deepEqual(alive(h), []);
  assert.notEqual(NZ.naz(h.S).stance, 'enemy', 'and he bears you no grudge for it');
});

test('saved, but you have no guild and no land: they say what is missing, and ask again once you have both', () => {
  const g = makeGame(), S = g.S;
  toRaid(g);
  fire(g, 'workers_raid');
  down(g);
  pick(g, /Draw steel/);
  pick(g, /^Fight/); endFight(g, 'victory');
  pick(g, /Face him as he is/); endFight(g, 'victory');
  pick(g, /I came for them/);
  assert.match(g.shown.text, /That is the part that interests me/);
  pick(g, /Continue/); pick(g, /Continue/);
  assert.match(g.shown.text, /First|If you had a guild of your own, and land/);
  pick(g, /Continue/);
  assert.ok(F.every((id) => !S.npcs[id].guildNPC));
  until(g, at(102, 12));
  assert.ok(F.every((id) => !S.npcs[id].away && S.npcs[id].alive), 'home in Arwintar');
  assert.ok(S.journal.some((j) => /They have not forgotten what they owe you/.test(j.text || j)));
  OW.check(g);
  assert.equal(g.scenes.active, null, 'nothing to say while it is missing');
  settle(g);
  g.mode = 'explore';
  OW.check(g);
  assert.equal(g.scenes.active?.id, 'owed_foresight');
  pick(g, /Not now/); pick(g, /Continue/);
  assert.equal(OW.owes(g, 'foresight').length, 4, 'still theirs to give, if you ask them');
});

test('Foresight first met in Arwintar after it is all over: where each way left them', () => {
  const { settleForesight } = RAID_GAME;
  const meet = (flags) => Object.fromEntries(F.map((id) => { const n = { alive: true }; settleForesight({ flags }, id, n); return [id, n.alive ? (n.away ? 'away' : 'home') : 'dead']; }));
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 1 }), { hekkeran: 'dead', imina: 'dead', roberdyck: 'dead', arche: 'dead' }, 'as the story has it');
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 1, 'arche.spared': 1, 'foresight.saved': 1 }), { hekkeran: 'dead', imina: 'dead', roberdyck: 'dead', arche: 'home' }, 'the girl you asked for, in an old save');
  assert.deepEqual(meet({ 'foresight.gone': 1, 'foresight.lost': 0, 'workers.spared': 1, 'foresight.saved': 1 }), { hekkeran: 'home', imina: 'home', roberdyck: 'home', arche: 'home' }, 'all four let go');
  assert.deepEqual(meet({ 'foresight.gone': 1 }), { hekkeran: 'away', imina: 'away', roberdyck: 'away', arche: 'away' }, 'still on the job');
  assert.deepEqual(meet({ 'foresight.hired': 1 }).arche, 'away', 'on your job');
  assert.deepEqual(meet({ 'foresight.stopped': 1 }).arche, 'home', 'talked out of it');
});

test('step away from them: he kills them with the sword, and you see it or you do not; and remember nothing', () => {
  const g = makeGame(), S = g.S;
  toRaid(g);
  fire(g, 'workers_raid');
  down(g);
  pick(g, /tell him the truth/);
  pick(g, /Step away from them/);
  pick(g, /^Watch/);
  assert.equal(g.watched.units.a.length, 4);
  assert.equal(g.watched.units.b[0].mid, 'ainz_warrior');
  assert.equal(g.watched.bell, false, 'to the end');
  endWatch(g, 'b');
  assert.ok(g.tomb.find('raid_hekkeran').state === 'dead');
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.match(g.shown.text, /You remember a stair/);
  // the warrior beaten, and then you step away: there is no fight left to watch
  const h = makeGame();
  toRaid(h);
  fire(h, 'workers_raid');
  down(h);
  pick(h, /Draw steel/); pick(h, /^Fight/); endFight(h, 'victory');
  pick(h, /Step away from Foresight/);
  assert.ok(!h.shown.opts.some((o) => /^Watch/.test(o.label)));
  pick(h, /Look away/); pick(h, /Continue/);
  assert.deepEqual(alive(h), []);
});

test('a servant of the Tomb on the sand cannot fight him, only bargain: refused under 500 favour, granted at it', () => {
  const g = makeGame(), S = g.S;
  settle(g); servant(g, RAID.FREE_FAVOR - 1);
  toRaid(g);
  fire(g, 'workers_raid');
  down(g);
  assert.match(g.shown.text, /One of mine, standing with them/);
  assert.ok(!g.shown.opts.some((o) => o.fight || /Stand with|Draw steel/.test(o.label)), 'no hand raised against him');
  const r = Math.random; Math.random = () => 0; // (no luck in it)
  pick(g, /Bargain with him/);
  Math.random = r;
  assert.match(g.shown.text, /this is a great deal to ask of me/);
  assert.ok(!g.shown.opts.some((o) => o.fight));
  pick(g, /Look away/);
  pick(g, /Step into the Gate/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.equal(NZ.naz(S).stance, 'servant');
  assert.match(g.shown.text, /lets you out at the doors of the mausoleum/);
  assert.ok(S.journal.some((j) => /as one of his own/.test(j.text || j)));

  const h = makeGame();
  settle(h); servant(h, RAID.FREE_FAVOR);
  toRaid(h);
  fire(h, 'workers_raid');
  down(h);
  Math.random = () => 0.999;
  pick(h, /Bargain with him/);
  Math.random = r;
  assert.match(h.shown.text, /You will remember all of this/);
  pick(h, /Step into the Gate/);
  assert.equal(outcome(h.S, 'workers_raid'), 'spared');
  assert.deepEqual(alive(h), F);
  assert.equal(NZ.naz(h.S).stance, 'servant', 'and you serve him still');
  assert.equal(NZ.naz(h.S).favor, RAID.FREE_FAVOR, 'it costs you nothing');
  pick(h, /Continue/);
  pick(h, /Welcome all four of them/);
  assert.ok(F.every((id) => h.S.npcs[id].guildNPC));
});

test('the Tomb\'s servant in its doors: they hardly ever listen; when they do, some will fight you over it', () => {
  const r = Math.random;
  const start = (favor = 100) => { const g = makeGame(); settle(g); servant(g, favor); toRaid(g); fire(g, 'workers_raid'); return g; };
  const odds = (g) => g.shown.opts.map((o) => +(o.label.match(/(\d+)%/)?.[1] ?? NaN)).filter(Number.isFinite);
  // not listening: once, and they go in
  const g = start();
  pick(g, /tell them all to turn back/);
  assert.ok(odds(g).length === 2 && odds(g).every((p) => p >= 3 && p <= 5), `a slim chance: ${odds(g)}`);
  Math.random = () => 0.5;
  pick(g, /Warn them/);
  Math.random = r;
  assert.match(g.shown.text, /They will not listen/);
  assert.ok(!g.shown.opts.some((o) => /turn back/.test(o.label)), 'once');
  pick(g, /Follow the workers down/);
  assert.ok(g.tomb?.raid, 'still with them');
  // the strongest and best-spoken there is
  const m = start();
  m.S.player.attrs.cha = 100; m.S.player.attrs.str = 100; (m.S.player.skills ||= {}).persuasion = 100;
  pick(m, /tell them all to turn back/);
  assert.deepEqual(odds(m), [15, 12]);
  // listening, and beaten by the ones who were not
  const h = start();
  pick(h, /tell them all to turn back/);
  Math.random = () => 0;
  pick(h, /Frighten them off/);
  Math.random = r;
  assert.match(h.shown.text, /I have spent that advance/);
  pick(h, /Fight them/);
  assert.deepEqual(h.fought.enemies.map((u) => u.mid), ['gringham', 'erya', 'worker', 'worker']);
  endFight(h, 'defeat');
  assert.match(h.shown.text, /They are going in/);
  pick(h, /guild's box/);
  assert.equal(h.tomb.why, 'raidwatch');
  // listening, and the upset ones beaten: everybody goes home
  const k = start(), S = k.S;
  pick(k, /tell them all to turn back/);
  Math.random = () => 0;
  pick(k, /Warn them/);
  Math.random = r;
  pick(k, /Fight them/);
  endFight(k, 'victory');
  assert.match(k.shown.text, /It is only money/);
  pick(k, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'turned');
  assert.equal(k.scenes.active?.id, 'owed_foresight', 'and Foresight, who know what they were turned back from, ask to join');
  pick(k, /Not now/); pick(k, /Continue/);
  assert.equal(NZ.naz(S).favor, 100);
  until(k, at(104));
  assert.deepEqual(alive(k), F);
  assert.ok(S.journal.some((j) => /all of them alive and most of them poorer/.test(j.text || j)));
  assert.ok(S.chronicle.some((c) => /Nobody goes in, and all of them live/.test(c.text)));
  assert.ok(!S.flags['dragonhunt.lost']);
  assert.equal(OW.owes(k, 'foresight').length, 4);
});

test('serving the Tomb: watch from the guild\'s box, face them yourself, or bargain for them', () => {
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
  pick(g, /Watch Foresight face the master/);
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
  pick(h, /face Foresight yourself/);
  assert.equal(h.fought.enemies.length, 4);
  assert.ok(h.fought.meta.nazarick, 'no shadow demon of yours to help: this is for the master');
  const karma = h.S.player.karma;
  endFight(h, 'victory');
  assert.equal(NZ.naz(h.S).favor, 115);
  assert.ok(h.S.player.karma < karma);
  pick(h, /Go back up/);
  assert.equal(outcome(h.S, 'workers_raid'), 'story');
  assert.ok(h.S.journal.some((j) => /killed Foresight yourself/.test(j.text || j)));

  // bargain for them from the box: the same rule
  const k = makeGame();
  serve(k); NZ.naz(k.S).favor = RAID.FREE_FAVOR;
  toRaid(k);
  fire(k, 'workers_raid');
  pick(k, /guild's box/);
  pick(k, /Bargain with him/);
  assert.match(k.shown.text, /Lupusregina passes it on/);
  pick(k, /Step into the Gate/);
  assert.equal(outcome(k.S, 'workers_raid'), 'spared');
  assert.deepEqual(alive(k), F);
  assert.ok(k.S.flags['foresight.owe']);
  const m = makeGame();
  serve(m);
  toRaid(m);
  fire(m, 'workers_raid');
  pick(m, /guild's box/);
  pick(m, /Bargain with him/);
  assert.match(m.shown.text, /You have 100/);
  pick(m, /^Watch/);
  assert.equal(m.watched.units.a.length, 4);
  endWatch(m, 'b');
  pick(m, /Step into the Gate/);
  assert.deepEqual(alive(m), []);
});

test('every event of the raid is on the timeline in order, and its days are this game\'s', () => {
  const ids = TIMELINE.map((e) => e.id);
  assert.ok(ids.indexOf('workers_offer') < ids.indexOf('workers_leave') && ids.indexOf('workers_leave') < ids.indexOf('workers_raid') && ids.indexOf('workers_raid') < ids.indexOf('workers_back'));
  assert.equal(EVENT_BY_ID.workers_leave.abroad, 'arwintar');
  assert.ok(!EVENT_BY_ID.workers_raid.abroad, 'the raid is in the borderlands');
});

test('the master of the Tomb as a warrior: he lets them come, no magic at all, and Foresight alone are no match for him', async () => {
  const { Battle } = await import('../js/rpg/combat.js');
  const { ABILITIES } = await import('../js/data/abilities.js');
  for (const seed of [1, 2, 3]) {
    const W = 13, H = 11, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
    const a = F.map((id) => RAID.foresightUnit(null, id, 'ally')), z = RAID.ainzFighter('enemy', { waits: 2, toying: 4 });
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
        const used = bt.events.filter((e) => e.type === 'act' && e.uid === z.uid).map((e) => ABILITIES[e.ability]).filter(Boolean);
        assert.ok(!used.some((ab) => ab.kind === 'spell' || ab.tier || ab.superTier || ab.mp), `no magic: ${used.map((ab) => ab.name)}`);
      }
      bt.events.length = 0;
      if (deadAt == null && a.some((x) => !x.alive)) deadAt = turns;
    }
    assert.equal(bt.state, 'defeat', 'Foresight lose');
    assert.equal(waited, 2, 'two turns of letting them come');
    assert.ok(deadAt >= 3, 'nobody dies before he lifts a hand');
  }
});

// ------------------------------------------------------------------ the other teams (game/raid.js, game/dragonhunt.js)
const HMK = ['gringham', 'hm2', 'hm3', 'hm4'];
const inTomb = (g) => { toRaid(g); fire(g, 'workers_raid'); pick(g, /Follow the workers down/); };

test('with Heavy Masher into the Black Capsule: win beside Gringham and they wake by Carne with you; lose, or watch, and they do not', () => {
  const g = makeGame(), S = g.S;
  inTomb(g);
  assert.ok(g.tomb.find('raid_gringham') && g.tomb.find('raid_erya'), 'the other teams at the foot of the stair');
  pick(g, /Heavy Masher/);
  assert.equal(g.shown.title, 'The left-hand passage');
  pick(g, /Keep up with Gringham/);
  assert.equal(g.tomb.stage, 'raid_capsule');
  assert.equal(g.shown.title, 'The Black Capsule');
  const P = g.player.body.pos;
  assert.ok(P.x > 102 && P.x < 121 && P.z > 230 && P.z < 246, 'in the Black Capsule (world/deep.js)');
  assert.ok(HMK.every((k) => g.tomb.find('raid_' + k)) && !g.tomb.find('raid_hm5'), 'four of them: the fifth went somewhere else');
  assert.match(g.shown.text, /Dolf, who was at the back, is not here/);
  assert.ok(g.tomb.find('raid_kyou'));
  g.tomb.use(g.tomb.find('raid_kyou'));
  assert.match(g.shown.text, /A guest/);
  pick(g, /Continue/);
  g.tomb.raid.capsuleIn();
  pick(g, /Fight beside Gringham/);
  assert.equal(g.fought.enemies[0].mid, 'kyouhukou');
  assert.equal(g.fought.enemies.filter((u) => u.mid === 'roach').length, 6);
  assert.deepEqual(g.fought.allies.map((u) => u.mid), ['gringham', 'worker', 'worker', 'worker']);
  assert.ok(g.fought.meta.nazarick && g.fought.meta.lethal === false);
  assert.equal(g.fought.center, RAID.CAPSULE, 'fought in the Capsule, not round the door');
  endFight(g, 'victory');
  assert.ok(S.flags['heavymasher.saved']);
  assert.match(g.shown.text, /You, I would see again tonight/);
  assert.ok(g.shown.opts.some((o) => /Go through the Gate, to the Amphitheatre/.test(o.label)), 'on to the sand, to stand with Foresight');
  pick(g, /Go home, and forget/);
  assert.ok(!g.tomb);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), [], 'Foresight went on without you, and died');
  assert.match(g.shown.text, /Gringham's broad back/);
  assert.match(g.shown.text, /holding their heads: Gringham and three of his men/);
  assert.ok(S.chronicle.some((c) => /only Gringham and three of Heavy Masher come out/.test(c.text)), 'the chronicle says who came out');
  assert.ok(S.journal.some((j) => /Gringham and three of Heavy Masher woke beside you/.test(j.text || j)));

  // beaten down: the swarm has them
  const h = makeGame();
  inTomb(h);
  pick(h, /Heavy Masher/);
  pick(h, /Keep up with Gringham/);
  pick(h, /Fight beside Gringham/);
  endFight(h, 'defeat');
  assert.ok(!h.S.flags['heavymasher.saved']);
  assert.match(h.shown.text, /This one touched nothing/);
  assert.equal(h.tomb.find('raid_gringham').pose, 'dead');
  pick(h, /Continue/);
  assert.ok(!h.S.chronicle.some((c) => /Heavy Masher come out/.test(c.text)));
  assert.ok(h.S.chronicle.some((c) => /None of them come out/.test(c.text)));

  // watched from the wall: the same fight, without you
  const k = makeGame();
  inTomb(k);
  pick(k, /Heavy Masher/);
  pick(k, /Keep up with Gringham/);
  pick(k, /back to the wall/);
  assert.equal(k.watched.units.a.length, 4);
  assert.equal(k.watched.units.b.length, 7);
  assert.match(k.watched.from, /wall/);
  endWatch(k, 'b');
  assert.match(k.shown.text, /Not that one, Kyouhukou/);
  pick(k, /Continue/);
  assert.ok(!k.tomb && !k.S.flags['heavymasher.saved']);
});

// Dolf, the fifth man of Heavy Masher: the story sends him to Neuronist Painkill; hang back with him and you go too
const inRoom = (g) => { const P = g.player.body.pos; return P.x > HOUSE5.x0 && P.x < HOUSE5.x1 && P.z > HOUSE5.z0 && P.z < HOUSE5.z1; };
const TORT = ['t0', 't1', 't2', 't3'];
test('hang back with Dolf: the trap sets the two of you down in the Room of Truth, before Neuronist Painkill and her four Torturers', () => {
  const g = makeGame(), S = g.S;
  inTomb(g);
  pick(g, /Heavy Masher/);
  assert.match(g.shown.text, /Dolf, has stopped to work the point of his knife/);
  pick(g, /Hang back with Dolf/);
  assert.equal(g.tomb.stage, 'raid_truth');
  assert.equal(g.shown.title, 'The Room of Truth');
  assert.match(g.shown.text, /I am Neuronist Painkill/);
  assert.match(g.shown.text, /Four figures in hoods/);
  assert.ok(inRoom(g), 'inside the Frozen Prison on the Fifth Floor (world/tomb.js HOUSE5)');
  assert.match(g.placeName(), /Room of Truth, in the Frozen Prison \(Fifth Floor\)/);
  assert.equal(g.world.getBlock(23, TOMB.base + 1, 44), B.TABLE, 'the long table');
  assert.equal(g.world.getBlock(26, TOMB.base + 1, 44), B.CHAIR, 'her chair');
  assert.ok(g.tomb.find('raid_hm5') && g.tomb.find('raid_neuronist') && TORT.every((k) => g.tomb.find('raid_' + k)));
  assert.ok(!g.tomb.find('raid_gringham'), 'the other four are in the Black Capsule');
  assert.equal(g.tomb.find('raid_neuronist').state, 'sit');
  assert.ok(g.tomb.torch, 'her lamps light the room');
  assert.ok(NZ.naz(S).folkMet.includes('neuronist'), 'you have met her (data/nazarick_folk.js)');
  g.tomb.use(g.tomb.find('raid_neuronist'));
  assert.match(g.shown.text, /Room of Truth/);
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('raid_t2'));
  assert.match(g.shown.text, /choirboy/);
  pick(g, /Continue/);
  g.tomb.raid.truthIn();
  pick(g, /Fight beside Dolf/);
  assert.deepEqual(g.fought.enemies.map((u) => u.mid), ['neuronist', 'torturer', 'torturer', 'torturer', 'torturer']);
  assert.deepEqual(g.fought.allies.map((u) => u.mid), ['worker']);
  assert.equal(g.fought.allies[0].name, 'Dolf of Heavy Masher');
  assert.ok([...g.fought.enemies, ...g.fought.allies].every((u) => u.ent), 'they fight where they stand');
  assert.ok(g.fought.meta.nazarick && g.fought.meta.lethal === false);
  assert.equal(g.fought.center, RAID.TRUTH);
  assert.equal(g.fought.cut, RAID.TRUTH_CUT, 'seen from above, the house over head height cut away');
  endFight(g, 'victory');
  assert.ok(S.flags['heavymasher.fifth_saved'] && !S.flags['heavymasher.saved']);
  assert.match(g.shown.text, /how very rude/);
  assert.match(g.shown.text, /beat one of my guardians in her own room/);
  const b = makeGame(); // or go on, and stand with Foresight on the sand
  inTomb(b); pick(b, /Heavy Masher/); pick(b, /Hang back with Dolf/); pick(b, /Fight beside Dolf/); endFight(b, 'victory');
  pick(b, /Go through the Gate, to the Amphitheatre/);
  assert.equal(b.shown.title, 'The Amphitheatre');
  assert.ok(F.every((id) => b.tomb.find('raid_' + id)) && !b.tomb.torch);
  pick(b, /Draw steel/); pick(b, /^Fight/); endFight(b, 'victory'); pick(b, /Face him as he is/); endFight(b, 'victory');
  pick(b, /Say nothing/); pick(b, /Continue/);
  assert.equal(outcome(b.S, 'workers_raid'), 'spared');
  assert.match(b.shown.text, /Dolf of Heavy Masher was let go before you/);
  pick(g, /Go home, and forget/);
  assert.ok(!g.tomb);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.match(g.shown.text, /Dolf digging at the gilt/);
  assert.match(g.shown.text, /holding their heads: Dolf of Heavy Masher, the youngest of them/);
  assert.ok(S.chronicle.some((c) => /only Dolf of Heavy Masher comes out, and he does not remember how/.test(c.text)), 'the chronicle says who came out');
  assert.ok(S.journal.some((j) => /Dolf of Heavy Masher woke beside you/.test(j.text || j)));

  // beaten down: they strap him to the table, and the master takes the night from you
  const h = makeGame();
  inTomb(h);
  pick(h, /Heavy Masher/);
  pick(h, /Hang back with Dolf/);
  pick(h, /Fight beside Dolf/);
  endFight(h, 'defeat');
  assert.ok(!h.S.flags['heavymasher.fifth_saved']);
  assert.match(h.shown.text, /begin to sing, softly, in harmony/);
  assert.match(h.shown.text, /Not this one, Neuronist/);
  const d = h.tomb.find('raid_hm5');
  assert.equal(d.pose, 'dead');
  assert.ok(Math.abs(d.body.pos.x - 24) < 0.6 && Math.abs(d.body.pos.z - 44.5) < 0.6 && d.body.pos.y > TOMB.base + 1.5, 'laid on the long table');
  pick(h, /Continue/);
  assert.ok(!h.tomb);
  assert.ok(h.S.chronicle.some((c) => /None of them come out/.test(c.text)));
});

test('watch Dolf from the wall: only the Torturers fight him, and she stays in her chair where you can see her', () => {
  const g = makeGame(), S = g.S;
  inTomb(g);
  pick(g, /Heavy Masher/);
  pick(g, /Hang back with Dolf/);
  pick(g, /back to the wall/);
  const o = g.watched;
  assert.deepEqual(o.units.a.map((u) => u.name), ['Dolf of Heavy Masher']);
  assert.deepEqual(o.units.b.map((u) => u.mid), ['torturer', 'torturer', 'torturer', 'torturer']);
  assert.ok([...o.units.a, ...o.units.b].every((u) => u.ent), 'they start where they stand');
  assert.equal(o.mid, RAID.TRUTH);
  assert.equal(o.cut, RAID.TRUTH_CUT);
  assert.match(o.from, /wall/);
  assert.ok(g.tomb.find('raid_neuronist').scenery, 'she is not hidden with the floor while they fight');
  endWatch(g, 'b');
  assert.ok(!g.tomb.find('raid_neuronist').scenery);
  assert.match(g.shown.text, /screams for Gringham/);
  assert.match(g.shown.text, /Let's begin with your name/);
  assert.match(g.shown.text, /That one touched nothing/);
  assert.equal(g.tomb.find('raid_hm5').pose, 'dead');
  pick(g, /Continue/);
  assert.ok(!g.tomb && !S.flags['heavymasher.fifth_saved']);
  assert.match(g.shown.text, /Dolf digging at the gilt/);

  // and if, against all sense, he beats them: he goes home too
  const k = makeGame();
  inTomb(k);
  pick(k, /Heavy Masher/);
  pick(k, /Hang back with Dolf/);
  pick(k, /back to the wall/);
  endWatch(k, 'a');
  assert.ok(k.S.flags['heavymasher.fifth_saved']);
  assert.match(k.shown.text, /He beat your own in your own room/);
  pick(k, /Continue/);
  assert.match(k.shown.text, /Dolf of Heavy Masher, the youngest of them/);
});

test('alone against her four Torturers, Dolf almost never wins', async () => {
  const { Battle, unitFromMonster } = await import('../js/rpg/combat.js');
  let won = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const W = 11, H = 9, grid = { w: W, h: H, ox: 0, oz: 0, height: new Int16Array(W * H).fill(20), blocked: new Uint8Array(W * H), water: new Uint8Array(W * H), blockH: new Float32Array(W * H) };
    const dolf = unitFromMonster('worker', 'ally', { uid: 'dolf', name: 'Dolf of Heavy Masher' });
    dolf.controlled = false; dolf.hint = { x: 3, z: 4 };
    const b = RAID.truthFoes('enemy', false);
    b.forEach((u, i) => { u.hint = { x: 7, z: 2 + i }; });
    assert.equal(b.length, 4);
    const bt = new Battle({ grid, allies: [dolf], enemies: b, seed, inv: [], canFlee: false, title: 'x' });
    for (let n = 0; n < 3000 && bt.state === 'active' && bt.turn < 200; n++) { const u = bt.next(); bt.events.length = 0; if (!u) break; if (!u.alive || bt.cur !== u) continue; bt.runAI(u); bt.events.length = 0; }
    if (bt.state === 'victory') won++;
  }
  assert.ok(won <= 4, `Dolf won ${won} of 40`);
});

test('serving the Tomb: Lupusregina takes you by Gate into a corner of the Room of Truth to see where the fifth man went', () => {
  const g = makeGame(), S = g.S;
  const N = NZ.naz(S); N.stance = 'servant'; N.favor = 100; N.rank = 2;
  toRaid(g);
  fire(g, 'workers_raid');
  pick(g, /guild's box/);
  pick(g, /where the fifth man of Heavy Masher went/);
  assert.equal(g.shown.title, 'The Room of Truth');
  assert.match(g.shown.text, /one went to Neuronist/);
  assert.ok(inRoom(g));
  assert.match(g.placeName(), /Room of Truth/, 'in its corner, still inside its walls');
  assert.ok(g.tomb.find('raid_lupus2') && g.tomb.find('raid_hm5') && g.tomb.find('raid_neuronist'));
  pick(g, /Watch from the corner/);
  assert.match(g.watched.from, /corner/);
  assert.ok(g.tomb.find('raid_lupus2').scenery && g.tomb.find('raid_neuronist').scenery);
  endWatch(g, 'b');
  assert.equal(g.shown.title, 'The guild\'s box');
  assert.match(g.shown.text, /She'll be days with him/);
  const P = g.player.body.pos;
  assert.ok(Math.abs(P.x - RAID.BOX.x) < 2 && Math.abs(P.z - RAID.BOX.z) < 2, 'back in the box');
  assert.ok(!g.tomb.find('raid_neuronist') && !g.tomb.find('raid_hm5') && !g.tomb.find('raid_lupus2') && !g.tomb.torch, 'the room is cleared');
  assert.ok(!g.shown.opts.some((o) => /fifth man/.test(o.label)), 'seen once');
  pick(g, /Watch Foresight face the master/);
  endWatch(g, 'b');
  pick(g, /Step into the Gate/);
  const J = S.journal.map((j) => j.text || j).join('\n');
  assert.match(J, /watched Neuronist Painkill's Torturers take Dolf, the fifth man of Heavy Masher/);
});

test('with Erya Uzruth onto the sand: Hamsuke tests him; watch, and his elves laugh as he dies; then Foresight come down in front of you', () => {
  const g = makeGame(), S = g.S;
  inTomb(g);
  assert.ok(S.flags['hamsuke.gone'], 'Momon took Hamsuke, as the story has it');
  pick(g, /Erya Uzruth/);
  assert.equal(g.shown.title, 'The Amphitheatre');
  assert.match(g.shown.text, /de gozaru/);
  assert.ok(['erya', 'elf1', 'elf2', 'elf3'].every((k) => g.tomb.find('raid_' + k)) && g.tomb.find('raid_beast') && g.tomb.find('raid_aura'));
  pick(g, /watch/);
  assert.equal(g.watched.units.a[0].mid, 'erya');
  assert.equal(g.watched.units.b[0].mid, 'hamsuke_tomb');
  endWatch(g, 'b');
  assert.match(g.shown.text, /all three are laughing/);
  assert.equal(g.tomb.find('raid_erya').pose, 'dead');
  assert.ok(!S.flags['hamsuke.dead'], 'Hamsuke is not the forest\'s beast to be slain here');
  pick(g, /Continue/);
  assert.equal(g.shown.title, 'The Amphitheatre');
  assert.match(g.shown.text, /four more workers stumble out of nowhere/);
  assert.ok(F.every((id) => g.tomb.find('raid_' + id)) && g.tomb.find('raid_ainz') && g.tomb.find('raid_mare'));
  assert.equal(g.tomb.ents.filter((e) => e.tid === 'raid_aura').length, 1, 'one Aura');
  pick(g, /tell him the truth/);
  pick(g, /Stand with Foresight/); pick(g, /^Fight/); endFight(g, 'victory');
  pick(g, /Face him as he is/); endFight(g, 'victory');
  pick(g, /Say nothing/); pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'spared');
  assert.ok(!S.flags['tenmu.saved']);
  assert.match(g.shown.text, /And you hit him/);
});

test('with Erya Uzruth: no Hamsuke in the Tomb, so one of Aura\'s beasts; beat it beside him, and he goes home with the rest', () => {
  const g = makeGame(), S = g.S;
  inTomb(g);
  S.flags['hamsuke.player'] = 1; // she is yours in this game
  pick(g, /Erya Uzruth/);
  assert.match(g.shown.text, /Fen's asleep/);
  pick(g, /Stand with Erya/);
  assert.equal(g.fought.enemies[0].mid, 'aura_beast');
  assert.deepEqual(g.fought.allies.map((u) => u.mid), ['erya'], 'his elves do not fight for him');
  assert.equal(g.fought.center, RAID.SAND);
  endFight(g, 'victory');
  assert.ok(S.flags['tenmu.saved']);
  assert.match(g.shown.text, /anyone who beats one of us gets to go home/);
  pick(g, /Continue/);
  pick(g, /Let Hekkeran answer/);
  pick(g, /Step away from them/);
  pick(g, /Watch/);
  endWatch(g, 'b');
  pick(g, /Continue/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
  assert.match(g.shown.text, /Erya Uzruth, his sword across his knees/);
  assert.ok(S.chronicle.some((c) => /only Erya Uzruth of Tenmu comes out, and he does not remember how/.test(c.text)));
});

test('serving the Tomb: from the box, Erya\'s test and Heavy Masher through the bars of the Black Capsule, then Foresight', () => {
  const g = makeGame(), S = g.S;
  const N = NZ.naz(S); N.stance = 'servant'; N.favor = 100; N.rank = 2;
  toRaid(g);
  fire(g, 'workers_raid');
  pick(g, /guild's box/);
  assert.match(g.shown.text, /Erya Uzruth of Tenmu/);
  assert.ok(!F.some((id) => g.tomb.find('raid_' + id)), 'Foresight are not on the sand yet');
  pick(g, /Watch Erya Uzruth against Hamsuke/);
  assert.match(g.watched.from, /guild's box/);
  endWatch(g, 'b');
  assert.equal(g.shown.title, 'The guild\'s box');
  assert.match(g.shown.text, /laughing/);
  assert.ok(!g.tomb.find('raid_erya'), 'taken off the sand');
  assert.ok(!g.shown.opts.some((o) => /Watch Erya/.test(o.label)), 'seen once');
  pick(g, /Black Capsule/);
  const P = g.player.body.pos;
  assert.ok(Math.abs(P.x - RAID.CAPSULE_SEAT.x) < 2 && Math.abs(P.z - RAID.CAPSULE_SEAT.z) < 2, 'at the bars of its door');
  assert.ok(g.tomb.find('raid_kyou') && HMK.every((k) => g.tomb.find('raid_' + k)));
  pick(g, /Watch through the bars/);
  assert.equal(g.watched.seat, RAID.CAPSULE_SEAT);
  endWatch(g, 'a');
  assert.ok(S.flags['heavymasher.saved']);
  assert.match(g.shown.text, /sulk for a month/);
  assert.ok(Math.abs(P.x - RAID.BOX.x) < 2 && Math.abs(P.z - RAID.BOX.z) < 2, 'back in the box');
  assert.ok(!g.tomb.find('raid_kyou'));
  pick(g, /Watch Foresight face the master/);
  assert.ok(F.every((id) => g.tomb.find('raid_' + id)), 'Foresight brought down onto the sand');
  assert.equal(g.watched.units.a.length, 4);
  endWatch(g, 'b');
  pick(g, /Step into the Gate/);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  const J = S.journal.map((j) => j.text || j).join('\n');
  assert.match(J, /his own elves laughed at him/);
  assert.match(J, /beat Kyouhukou/);
  assert.match(J, /killed Foresight on the sand/);
  assert.ok(S.chronicle.some((c) => /only Gringham and three of Heavy Masher come out/.test(c.text)));
});

test('Foresight kept away: the night goes ahead without them, and you can still go down with the other teams', () => {
  const g = makeGame(), S = g.S;
  S.flags['foresight.stopped'] = 1;
  until(g, EVENT_BY_ID.workers_raid.t - 2 * HOUR);
  assert.equal(EVENT_BY_ID.workers_raid.needs(g), 'stopped');
  assert.equal(EVENT_BY_ID.workers_raid.altScene.stopped, 'workers_raid', 'still there to be seen');
  const def = LIVE.workers_raid(g, 'stopped');
  assert.ok(!F.some((id) => def.beats[0].put.some(([k]) => k === id)), 'no Foresight at the camp');
  g.placePlayer({ x: T.x + 6, z: T.z + 40 }, Math.PI);
  fire(g, 'workers_raid');
  assert.match(g.shown.text, /Foresight are not with them/);
  pick(g, /Follow the workers down/);
  assert.ok(!g.shown.opts.some((o) => /Foresight/.test(o.label)));
  assert.ok(!F.some((id) => g.tomb.find('raid_' + id)));
  pick(g, /Erya Uzruth/);
  pick(g, /Stand with Erya/);
  endFight(g, 'victory');
  pick(g, /Continue/);
  assert.match(g.shown.text, /Nobody else comes down onto the sand/);
  pick(g, /Continue/);
  assert.ok(!g.tomb);
  assert.deepEqual(alive(g), F, 'Foresight stayed at home');
  assert.ok(S.chronicle.some((c) => /only Erya Uzruth of Tenmu comes out.*Foresight were not with them/.test(c.text)));
  until(g, at(102));
  assert.ok(S.journal.some((j) => /Of the other teams, only Erya Uzruth of Tenmu came back/.test(j.text || j)));
});

test('Dragon Hunt on the grass: two of the Pleiades and eight Old Guarders; stand with them, watch, or keep out of it', async () => {
  const { Live } = await import('../js/game/live.js');
  const DHUNT = await import('../js/game/dragonhunt.js');
  // the night up to the ambush, with you keeping back on the grass
  const night = () => {
    const g = makeGame();
    toRaid(g);
    const ev = fire(g, 'workers_raid');
    pick(g, /Keep back/);
    pick(g, /Continue/);
    assert.equal(outcome(g.S, 'workers_raid'), 'story');
    const def = LIVE.workers_raid(g, null), L = new Live(g);
    g.live = L;
    L.run = { ev, why: null, def, t0: ev.t, i: 0, actors: {}, packs: [], watch: null };
    const i = def.beats.findIndex((b) => b.id === 'ambush');
    for (const b of def.beats.slice(0, i)) if (!b.scene) L.beat(b, true);
    return { g, def, L, i };
  };
  const { g, def, L, i } = night(), S = g.S, A = L.run.actors;
  assert.ok(DHUNT.DH.every((k) => A[k]) && DHUNT.OG.every((k) => A[k]) && A.yuri && A.entoma, 'five of Dragon Hunt, eight Old Guarders, Yuri and Entoma');
  assert.ok(!A.gringham && !A.erya, 'the others went down the stair');
  assert.equal(A.og1.preset, 'old_guarder');
  def.beats[i].do(g, L, false);
  assert.match(g.asked.text, /eight skeletons/);
  g.asked.opts.find((o) => /stand with Dragon Hunt/.test(o.label)).fn();
  assert.equal(g.fought.enemies.length, 8);
  assert.ok(g.fought.enemies.every((u) => u.mid === 'old_guarder' && u.ent), 'they fight where they stand');
  assert.deepEqual(g.fought.allies.map((u) => u.mid), ['parpatra', 'worker', 'worker', 'worker', 'worker']);
  assert.ok(g.fought.meta.lethal === false);
  endFight(g, 'victory');
  assert.ok(S.flags['dragonhunt.saved']);
  assert.match(g.asked.text, /I will report it/);
  for (const b of def.beats.slice(i + 1, -1)) if (b.do) b.do(g, L, false);
  assert.ok(DHUNT.DH.every((k) => A[k].pose !== 'dead'), 'nobody falls after');
  assert.ok(!A.og1, 'the skeletons gone back into the ground');
  until(g, at(100, 3));
  assert.ok(S.chronicle.some((c) => /Dragon Hunt.*come home to Arwintar/.test(c.text)));
  assert.ok(!S.flags['dragonhunt.lost']);

  // keep out of it: they die as the story has it
  const n = night();
  n.def.beats[n.i].do(n.g, n.L, false);
  n.g.asked.opts.find((o) => /Keep out/.test(o.label)).fn();
  for (const b of n.def.beats.slice(n.i + 1)) { if (b.m === 28) break; if (b.do) b.do(n.g, n.L, false); }
  assert.ok(DHUNT.DH.every((k) => n.L.run.actors[k].pose === 'dead'), 'all five of them');
  assert.ok(n.g.S.flags['dragonhunt.lost']);
  until(n.g, at(100, 3));
  assert.ok(n.g.S.chronicle.some((c) => /Dragon Hunt.*never seen again/.test(c.text) && c.seen));

  // watched: the same fight without you; and arriving after it, nothing is put to you
  const w = night();
  w.def.beats[w.i].do(w.g, w.L, false);
  w.g.asked.opts.find((o) => /Watch from the camp/.test(o.label)).fn();
  assert.equal(w.g.watched.units.a.length, 5);
  assert.equal(w.g.watched.units.b.length, 8);
  endWatch(w.g, 'a');
  assert.ok(w.g.S.flags['dragonhunt.saved']);
  const q = night();
  q.g.asked = null;
  q.def.beats[q.i].do(q.g, q.L, true);
  assert.equal(q.g.asked, null, 'come on it late: it went as it went');

  // serving the Tomb, you may stand with the Pleiades' summons
  const v = night();
  const N = NZ.naz(v.g.S); N.stance = 'servant'; N.favor = 50;
  v.def.beats[v.i].do(v.g, v.L, false);
  v.g.asked.opts.find((o) => /Pleiades/.test(o.label)).fn();
  assert.equal(v.g.fought.enemies[0].mid, 'parpatra');
  endFight(v.g, 'victory');
  assert.equal(N.favor, 60);
  assert.ok(v.g.S.flags['dragonhunt.lost'] && !v.g.S.flags['dragonhunt.saved']);
});

test('late to the doors: they wait open until half past one, and you can still follow the workers down', () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.workers_raid;
  g.placePlayer({ x: 1000, z: 20 }, 0);
  (S.eventSkip ||= {}); delete S.eventSkip.workers_raid;
  until(g, ev.t + HOUR);
  assert.equal(outcome(S, 'workers_raid'), null, 'not settled while the doors stand open');
  assert.equal(S.arcsDone.workers_raid, undefined);
  // walk up to the doors an hour late: the director puts the night to you
  g.placePlayer({ x: T.x + 6, z: T.z + 40 }, Math.PI);
  g.mode = 'explore';
  until(g, ev.t + HOUR + 60);
  assert.equal(g.shown?.title, 'The doors of the mausoleum');
  assert.match(g.shown.text, /You come up to the white tomb late/);
  assert.match(g.shown.text, /an hour ago/);
  pick(g, /Follow the workers down/);
  assert.equal(g.tomb?.why, 'raid');
  assert.ok(S.flags['workers.late']);
  assert.match(g.shown.text, /only now splitting up/);
  assert.ok(g.shown.opts.some((o) => /Stay with Foresight/.test(o.label)), 'Foresight are still there to go with');
});

test('never came: after half past one the night is settled as the story has it', () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.workers_raid;
  delete S.eventSkip.workers_raid;
  until(g, ev.t + 3 * HOUR);
  assert.equal(outcome(S, 'workers_raid'), null);
  until(g, ev.t + 3.6 * HOUR);
  assert.equal(outcome(S, 'workers_raid'), 'story');
  assert.deepEqual(alive(g), []);
});

test('the Tomb\'s guest that night: at closing time Lupusregina asks you down to the box instead of sending you home', () => {
  const g = makeGame(), S = g.S, ev = EVENT_BY_ID.workers_raid, N = NZ.naz(S);
  delete S.eventSkip.workers_raid;
  N.stance = 'servant'; N.rank = 3; N.favor = NZ.RANKS[3].favor;
  until(g, ev.t - 3 * HOUR);
  NZ.guestVisit(S, S.t);
  g.enterTomb('guest');
  pick(g, /Continue/);
  until(g, ev.t + 60);
  g.mode = 'explore';
  g.tomb.check();
  assert.equal(g.shown?.title, 'A Message');
  assert.match(g.shown.text, /More guests tonight|more guests tonight/i);
  pick(g, /Go down to the box/);
  assert.equal(g.tomb.why, 'raidwatch');
  assert.equal(g.tomb.ev?.id, 'workers_raid');
  assert.ok(S.eventPending?.workers_raid != null, 'the night waits for you to come out');
});
