// Breaking into the Great Tomb of Nazarick (rpg/invasion.js): past its watch, through the mausoleum's doors by force,
// and among its people as its enemy. They talk to you if you talk them round (Charisma) or cow them (Strength); they
// can all be attacked; whoever dies is gone from the floor until the Tomb's master raises them.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
globalThis.window ??= { addEventListener() {} };
const NZ = await import('../js/rpg/nazarick.js');
const INV = await import('../js/rpg/invasion.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const CH = await import('../js/rpg/character.js');
const { FLOOR_DEFS, mayVisit } = await import('../js/game/floor.js');
const { DEEP_HOUSEHOLDS } = await import('../js/data/deep_folk.js');
const { NINTH_FOLK } = await import('../js/data/ninth_folk.js');
const { SIXTH_FOLK } = await import('../js/data/sixth_folk.js');
const { MONSTERS } = await import('../js/data/monsters.js');

const HOUR = 3600, DAY = 86400;
const at = (d, h) => d * DAY + h * HOUR;

// ------------------------------------------------------------------ a game (as tests/tomb_gaps)
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = []; g.opened = []; g.battles = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; },
    message: (title, text) => { g.msg = { title, text }; }, openShop: (n, id) => g.opened.push(['shop', n, id]), openBarber: (n) => g.opened.push(['barber', n]), openStudio: (fee) => g.opened.push(['studio', fee]) },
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
  g.S.t = at(90, 10);
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t;
  g.mode = 'explore';
  g.startBattle = (o) => { g.battles.push(o); return o; }; // (the fight itself is tests/combat's business)
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  assert.ok(!o.off, `${o.label} is open`);
  o.fn();
};
const roll = (v, fn) => { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } };
// Past the watch (the first of it, the shadows), and in through the doors by force
function forcedIn() {
  const g = makeGame();
  g.scenes.watchWon(0);
  assert.match(g.shown.text, /The way in is open/);
  pick(g, /Continue/);
  g.useBlock({ type: 'sealed' });
  pick(g, /Force your way in/);
  return g;
}
// someone of the floor you are on, awake and able to talk
const resident = (g, ok = () => true) => g.tomb.ents.find((e) => e.who && (e.floorFolk || e.ninth || e.sixth) && !e.lying && ok(g.tomb.household().H.F[e.who]));

// ------------------------------------------------------------------ the rules
test('the way in: open for two hours after the watch is beaten, and forcing it makes you the Tomb\'s enemy', () => {
  const S = { flags: {}, factions: {} };
  assert.ok(!INV.breachOpen(S, 1000));
  INV.breach(S, 1000);
  assert.ok(INV.breachOpen(S, 1000) && INV.breachOpen(S, 1000 + 2 * HOUR - 1));
  assert.ok(!INV.breachOpen(S, 1000 + 2 * HOUR), 'shut once the watch is back');
  assert.equal(INV.breachLeft(S, 1000 + HOUR), HOUR);
  assert.equal(INV.breachLeft(S, 1000 + 3 * HOUR), 0);
  NZ.naz(S).stance = 'neutral';
  assert.equal(INV.forceIn(S, 1000), 'neutral');
  assert.equal(NZ.naz(S).stance, 'enemy');
  assert.ok(INV.forcedIn(S) && INV.hostileVisit(S));
  assert.ok(S.factions.nazarick <= -60);
  assert.ok(!NZ.audienceOwed(S), 'no summons owed to one who broke in');
  INV.leftTomb(S);
  assert.ok(!INV.forcedIn(S));
});

test('forced in, every floor a guest could reach is open by stair and Gate, but the Eighth Floor and the Treasury still want the Ring', () => {
  const S = { flags: {}, factions: {}, player: { equip: {} } };
  INV.forceIn(S, 1);
  for (const [id, d] of Object.entries(FLOOR_DEFS)) assert.equal(mayVisit(S, id), !d.ring, `${id}`);
  assert.ok(!mayVisit(S, 'f8') && !mayVisit(S, 'treasury'));
  INV.leftTomb(S);
  assert.ok(!mayVisit(S, 'f1'), 'and not once you are out again');
});

test('talking them round rides on Charisma and persuasion, cowing on Strength, and both on your level against theirs', () => {
  const A = (cha, str) => ({ str, dex: 10, con: 10, int: 10, wis: 10, cha });
  const c = { skills: {} }, p = { skills: { persuasion: 60 } };
  const f = (how, a, L = 40, lvl = 40, rank = 1, who = c) => INV.forceChance(who, how, lvl, rank, a, L);
  assert.ok(f('cha', A(18, 10)) > f('cha', A(10, 10)));
  assert.ok(f('cha', A(10, 10), 40, 40, 1, p) > f('cha', A(10, 10)), 'persuasion helps');
  assert.equal(f('cha', A(10, 18)), f('cha', A(10, 10)), 'Strength does not talk');
  assert.ok(f('str', A(10, 18)) > f('str', A(10, 10)));
  assert.equal(f('str', A(18, 10)), f('str', A(10, 10)), 'Charisma does not cow');
  assert.ok(f('str', A(10, 10), 80, 40) > f('str', A(10, 10), 40, 40), 'cowing the weaker is easier');
  assert.ok(f('cha', A(10, 10), 40, 40, 5) < f('cha', A(10, 10), 40, 40, 0), 'the great are harder to move');
  for (const how of ['cha', 'str']) {
    assert.ok(f(how, A(30, 30), 100, 1, 0) <= 0.92 && f(how, A(1, 1), 1, 100, 5) >= 0.04, `${how} stays between sure failure and sure success`);
  }
});

test('every one of the Tomb\'s people fights as something real, at a level', () => {
  const ids = [...Object.values(DEEP_HOUSEHOLDS).flatMap((h) => h.folk), ...NINTH_FOLK, ...SIXTH_FOLK];
  assert.ok(ids.length > 60);
  for (const p of ids) {
    const f = INV.foeOf(p.id, p);
    assert.ok(MONSTERS[f.mid], `${p.id} fights as ${f.mid}`);
    assert.ok(f.lvl >= 1 && f.lvl <= 100, `${p.id} level ${f.lvl}`);
    if (p.beast) assert.ok(f.beast, `${p.id} is a beast`);
  }
  for (const id of ['cocytus', 'albedo', 'pandora', 'wingmaid']) assert.ok(MONSTERS[INV.FOES[id].mid], id);
  // the story's levels: Sebas 100, the Pleiades as the story gives them, the General Maids 1
  assert.equal(INV.FOES.sebas.lvl, 100);
  assert.equal(INV.FOES.solution.lvl, 57);
  assert.equal(INV.FOES.cixous.lvl, 1);
  assert.ok(INV.FOES.cixous.civ, 'a General Maid cannot fight');
});

test('the dead: the story\'s own count as the Tomb\'s fallen, its household go quietly; both are raised in a day or two', () => {
  const S = { flags: {}, factions: {} };
  const back = INV.slain(S, 'tegmen', 1000, () => 0);
  const N = NZ.naz(S);
  assert.ok(N.fallen.tegmen.minor);
  assert.equal(back, 1000 + 24 * HOUR);
  assert.ok(!N.revenge, 'no revenge for one of its household');
  assert.ok(NZ.isFallen(S, 'tegmen', 1000 + HOUR) && !NZ.isFallen(S, 'tegmen', back));
  INV.slain(S, 'sebas', 1000, () => 0);
  assert.ok(INV.storyPerson('sebas') && !INV.storyPerson('tegmen'));
  assert.ok(!N.fallen.sebas.minor && N.revenge, 'Sebas is the Tomb\'s fallen, and it wants revenge');
});

// ------------------------------------------------------------------ in the game
test('the doors of the mausoleum: shut to the Tomb\'s enemy until the watch is beaten, then forced, onto the First Floor', () => {
  const g = makeGame(), S = g.S;
  NZ.naz(S).stance = 'enemy';
  g.useBlock({ type: 'sealed' });
  assert.match(g.msg.text, /do not move/);
  assert.ok(!g.tomb);
  // the watch beaten: the doors give
  g.scenes.watchWon(1);
  assert.ok(INV.breachOpen(S, S.t));
  pick(g, /Continue/);
  g.useBlock({ type: 'sealed' });
  assert.match(g.shown.text, /You could force them/);
  assert.match(g.shown.text, /2 hours/);
  pick(g, /Force your way in/);
  assert.equal(g.tomb.stage, 'f1');
  assert.ok(g.tomb.forced && g.tomb.hostile);
  assert.match(g.shown.text, /give way before you/);
  assert.match(g.shown.text, /You are the Tomb's enemy/);
  assert.ok(S.journal.some((j) => /forced the doors/.test(j.text || j)));
  pick(g, /Continue/);
  // nobody comes for you just for being there
  assert.equal(g.battles.length, 0);
  // and two hours on, the doors are shut again
  const h = makeGame();
  h.scenes.watchWon(0);
  pick(h, /Continue/);
  h.S.t += 2 * HOUR;
  h.useBlock({ type: 'sealed' });
  assert.match(h.msg.text, /do not move/);
});

test('beating Shalltear opens the way too', () => {
  const g = makeGame();
  g.scenes.watchWon(2);
  assert.ok(INV.breachOpen(g.S, g.S.t));
  assert.match(g.shown.text, /killed a Guardian/);
  assert.match(g.shown.text, /The way in is open/);
});

test('its people: hostile, but not closed to you; talk them round or cow them and they deal with you for the day', () => {
  const g = forcedIn(), S = g.S, v = g.tomb;
  pick(g, /Continue/);
  const e = resident(g, (p) => !p.beast && !p.mute);
  assert.ok(e, 'someone on the First Floor to talk to');
  v.use(e);
  assert.match(g.shown.text, /knows you for the Tomb's enemy/);
  const labels = g.shown.opts.map((o) => o.label).join(' / ');
  assert.match(labels, /Talk them round \(Charisma, \d+%\)/);
  assert.match(labels, /Cow them into it \(Strength, \d+%\)/);
  assert.match(labels, /Attack/);
  // talked round: their own menu, with Attack in it
  roll(0, () => pick(g, /Talk them round/));
  assert.ok(INV.wonOver(S, e.who, S.t));
  assert.ok(g.toasts.some((t) => /talked round/.test(t)));
  assert.ok(g.shown.opts.some((o) => o.label === 'Attack'), 'their own menu, with Attack');
  // and the next time, straight to it
  g.shown = null;
  v.use(e);
  assert.doesNotMatch(g.shown.text, /knows you for the Tomb's enemy/);
  // tomorrow they want it again
  S.t += DAY;
  v.use(e);
  assert.match(g.shown.text, /knows you for the Tomb's enemy/);
});

test('failing: talk fails and they call the defenders; cowing fails and they fight you, with whoever is near', () => {
  const g = forcedIn(), v = g.tomb;
  pick(g, /Continue/);
  const e = resident(g, (p) => !p.beast && !p.mute && !INV.foeOf(p.id, p).civ);
  v.use(e);
  roll(0.999, () => pick(g, /Talk them round/));
  assert.equal(g.shown.title, 'The Tomb knows you');
  assert.match(g.shown.text, /called the Tomb's defenders/);
  pick(g, /^Fight$/);
  assert.equal(g.battles.at(-1).meta.tomb, 'intruder');
  v.use(e);
  roll(0.999, () => pick(g, /Cow them/));
  assert.match(g.shown.text, /will not be cowed/);
  pick(g, /^Fight$/);
  const o = g.battles.at(-1);
  assert.equal(o.meta.tomb, 'resident');
  assert.equal(o.enemies[0].resId, e.who);
  assert.ok(o.enemies.length >= 1 && o.enemies.length <= 4);
});

test('attacking one of them: they die, are missing from the floor, and are back in a day or two', () => {
  const g = forcedIn(), S = g.S, v = g.tomb;
  pick(g, /Continue/);
  const e = resident(g, (p) => !p.beast && !p.mute && !INV.foeOf(p.id, p).civ), id = e.who;
  roll(0, () => { v.use(e); pick(g, /Talk them round/); });
  pick(g, /^Attack$/);
  assert.match(g.shown.text, /raises again in a day or two/);
  pick(g, /Yes, attack/);
  const o = g.battles.at(-1);
  for (const u of o.enemies) u.alive = u.resId !== id;
  o.onEnd({ state: 'victory' }, { units: o.enemies });
  assert.match(g.shown.text, /is dead/);
  assert.ok(NZ.isFallen(S, id, S.t));
  assert.ok(!v.ents.includes(e), 'gone from the floor');
  v.floor.refresh(true);
  assert.ok(!v.floor.ent(id), 'and not put back while dead');
  // raised: back, and nobody makes a chronicle of one of its household
  S.t = NZ.naz(S).fallen[id].back;
  const chron = (S.chronicle || []).length;
  g.nazarickPeriodic();
  assert.equal((S.chronicle || []).length, chron);
  v.floor.refresh(true);
  if (v.floor.lay[id]) assert.ok(v.floor.ent(id), 'back at their post');
});

test('beaten by them: taken as the watch takes you, and out of the way you came in', () => {
  const g = forcedIn(), S = g.S, v = g.tomb;
  pick(g, /Continue/);
  const e = resident(g, (p) => !p.beast && !p.mute && !INV.foeOf(p.id, p).civ);
  v.use(e);
  roll(0.999, () => pick(g, /Cow them/));
  pick(g, /^Fight$/);
  g.battles.at(-1).onEnd({ state: 'defeat' }, { units: [] });
  assert.ok(!INV.forcedIn(S), 'no longer the one who forced the doors');
  assert.ok(['prison', 'captive'].includes(g.tomb?.why) || !g.tomb, `taken (${g.tomb?.why})`);
});

test('the Tomb does not close to its enemy at night, and the way out is the stair it came down', () => {
  const g = forcedIn(), S = g.S, v = g.tomb;
  pick(g, /Continue/);
  S.t = at(90, 23);
  v.floor.refresh(true);
  g.shown = null;
  v.floor.check();
  assert.ok(!g.shown || !/close/i.test(g.shown.text), 'not put out at ten');
  const up = FLOOR_DEFS.f1.arches.find((a) => a.id === 'up'), P = g.player.body.pos;
  P.x = up.at.x + 0.5; P.z = up.at.z + 0.5; v.check();
  pick(g, /Go up and out/);
  assert.equal(g.tomb, null);
  assert.ok(!INV.forcedIn(S));
  assert.equal(NZ.naz(S).stance, 'enemy', 'and still its enemy outside');
});

test('the Ninth Floor to the Tomb\'s enemy: no welcome, the master\'s door warded, the maids of the east wing want talking round', () => {
  const g = forcedIn(), v = g.tomb;
  pick(g, /Continue/);
  v.toNinth();
  assert.match(g.shown.text, /does not say welcome|Royal Suite/);
  assert.match(g.shown.text, /You are the Tomb's enemy/);
  pick(g, /Continue/);
  v.ninth.masterDoor();
  assert.match(g.shown.text, /warded/);
  pick(g, /Continue/);
  const maid = v.find('wing9_store');
  assert.ok(maid);
  v.use(maid);
  assert.match(g.shown.text, /knows you for the Tomb's enemy/);
  roll(0, () => pick(g, /Talk them round/));
  assert.ok(g.shown.opts.some((o) => /See what there is/.test(o.label)));
  pick(g, /See what there is/);
  assert.equal(g.opened.at(-1)[1].discount, 0, 'no discount for its enemy');
});

test('the Throne Room\'s doors: its Death Knights cannot be talked round, and let the Tomb\'s enemy through only dead', () => {
  const g = forcedIn(), S = g.S, v = g.tomb;
  pick(g, /Continue/);
  S.t = at(90, 11);
  v.toFloor('f10');
  pick(g, /Continue/);
  const P = g.player.body.pos;
  const knights = ['westknight', 'eastknight'].filter((id) => v.floor.ent(id));
  assert.equal(knights.length, 2, 'both at their doors by day');
  P.x = 96.5; P.z = 65.5; v.check();
  assert.equal(g.shown.title, 'The doors of the Throne Room');
  assert.match(g.shown.text, /Mindless/);
  assert.ok(P.z > 66.2, 'put back outside');
  pick(g, /Attack them/);
  pick(g, /Yes, attack/);
  const o = g.battles.at(-1);
  assert.ok(knights.every((id) => o.enemies.some((u) => u.resId === id)), 'both of them come at you');
  for (const u of o.enemies) u.alive = false;
  o.onEnd({ state: 'victory' }, { units: o.enemies });
  pick(g, /Continue/);
  assert.ok(v.floor.doorsClear());
  P.x = 96.5; P.z = 65.5; v.check();
  assert.ok(P.z < 66.2, 'through');
  P.z = 60; v.check();
  assert.equal(g.shown.title, 'The Throne Room');
  assert.match(g.shown.text, /Nothing bars the doorway now/);
});

test('the Sixth Floor to the Tomb\'s enemy: nobody waves', () => {
  const g = forcedIn(), v = g.tomb;
  pick(g, /Continue/);
  g.S.t = at(90, 11);
  v.toSixth();
  assert.doesNotMatch(g.shown.text, /and waves/);
  assert.match(g.shown.text, /You are the Tomb's enemy/);
  assert.ok(g.S.journal.some((j) => /You came down to the Sixth Floor/.test(j.text || j)));
});
