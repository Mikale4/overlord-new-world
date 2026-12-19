// The Ring of Ainz Ooal Gown (data/canon_gear.js, Game.ringChoose / guildRingTeleport, game/tomb.js guest via 'ring'):
// it takes its wearer into the Tomb, onto the floor asked for, at any hour, and out again from inside; or to the grass
// at the doors, as before. The Tomb's enemy gets in on it too, and is met by the Tomb's defenders wherever it arrives
// and whenever it lays a hand on anything (TombVisit.alarm); beaten, it goes where the watch would take it (NZ.caught).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const NZ = await import('../js/rpg/nazarick.js');
const CH = await import('../js/rpg/character.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { FLOOR_DEFS, FLOOR_ORDER, mayEnterThrone } = await import('../js/game/floor.js');
const { ITEMS } = await import('../js/data/items.js');

const HOUR = 3600, DAY = 86400;
const at = (d, h) => d * DAY + h * HOUR;

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, choice: (text, opts) => { g.choiceShown = { text, opts }; } },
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
  g.S.t = at(90, 22); // night: the hour a guest is turned away
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  g.mode = 'explore';
  g.battles = [];
  g.startBattle = (o) => { g.battles.push(o); };
  g.S.player.equip.acc1 = 'ring_aog';
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
const choose = (g, re) => {
  const o = g.choiceShown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `a choice ${re}: ${g.choiceShown?.opts.map((x) => x.label).join(' / ')}`);
  g.choiceShown = null;
  o.fn();
};

test('the ring opens the Tomb at any hour, as often as you like; a ban still holds', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  assert.equal(NZ.guestWhy(S, S.t), null, 'at night');
  NZ.guestVisit(S, S.t);
  assert.equal(NZ.guestWhy(S, S.t), null, 'a second time the same day');
  N.visitBan = 92;
  assert.match(NZ.guestWhy(S, S.t), /master's door/);
  S.player.equip.acc1 = null;
  N.visitBan = null; N.visited = null; N.stance = 'servant'; N.rank = 2;
  assert.match(NZ.guestWhy(S, S.t), /by day/, 'without it, a guest still keeps the hours');
});

test('the ring offers every floor it opens, the Ninth, and the grass outside; and takes you onto the one you choose', () => {
  const g = makeGame(), S = g.S;
  g.ringChoose();
  const labels = g.choiceShown.opts.map((o) => o.label);
  assert.ok(labels.some((l) => /Ninth Floor/.test(l)));
  for (const id of FLOOR_ORDER) assert.ok(labels.includes(FLOOR_DEFS[id].title), `${id} offered`);
  assert.ok(labels.some((l) => /outside the mausoleum/.test(l)));
  choose(g, /^The Third Floor$/);
  assert.ok(g.tomb, 'inside the Tomb');
  assert.equal(g.tomb.why, 'guest');
  assert.equal(g.tomb.stage, 'f3');
  assert.match(g.shown.text, /ring's magic lets go of you on the Third Floor/);
  assert.ok(S.journal.some((j) => /carries you through the Tomb's wards to the Third Floor/.test(j.text)));
  // inside: to another floor, and out
  g.ringChoose();
  const inside = g.choiceShown.opts.map((o) => o.label);
  assert.ok(inside.some((l) => /Out of the Tomb/.test(l)));
  assert.ok(!inside.includes('The Third Floor'), 'not the floor you are on');
  assert.ok(!inside.some((l) => /outside the mausoleum/.test(l)));
  choose(g, /Ninth Floor/);
  assert.equal(g.tomb.stage, 'ninth');
  g.ringChoose();
  choose(g, /Out of the Tomb/);
  assert.equal(g.tomb, null, 'out again');
  assert.match(g.shown?.text || '', /ring's magic takes hold/);
});

test('onto the Ninth Floor by default, and to the doors outside as before', () => {
  const g = makeGame();
  assert.equal(g.guildRingTeleport(), null);
  assert.equal(g.tomb.stage, 'ninth');
  assert.match(g.shown.text, /Ninth Floor/);
  g.guildRingTeleport(undefined, 'out');
  const h = makeGame();
  assert.equal(h.guildRingTeleport(undefined, 'outside'), null);
  assert.equal(h.tomb, null, 'not inside');
  assert.ok(h.S.journal.some((j) => /to its doors/.test(j.text)));
});

test('not without the ring, not abroad, not in a battle, not from a city', () => {
  const g = makeGame();
  g.S.player.equip.acc1 = null;
  assert.match(g.ringCheck(), /must wear/);
  const h = makeGame(); h.S.abroad = { region: 'empire' };
  assert.match(h.ringCheck(), /far from here/);
  const b = makeGame(); b.mode = 'battle';
  assert.match(b.ringCheck(), /Not now/);
  const c = makeGame(); c.city = { region: 'capital' };
  assert.match(c.ringCheck(), /Leave the city/);
});

test('its description says what it does', () => {
  const d = ITEMS.ring_aog.desc;
  assert.match(d, /any hour/);
  assert.match(d, /any other floor/);
  assert.match(d, /back out/);
  assert.match(d, /enemy is met by its defenders/);
});

test('the Tomb\'s enemy gets in on the ring, and its defenders meet it wherever it arrives, more of them each time', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  N.stance = 'enemy';
  assert.ok(NZ.intruder(S));
  assert.equal(mayEnterThrone(S), false, 'the Throne Room stays shut to it, ring or no ring');
  g.ringChoose();
  assert.match(g.choiceShown.text, /You are the Tomb's enemy/);
  choose(g, /^The First Floor$/);
  assert.equal(g.tomb.stage, 'f1');
  assert.ok(g.tomb.hostile);
  assert.equal(N.intrusions, 1);
  assert.equal(g.shown.title, 'The Tomb knows you');
  assert.ok(g.shown.opts.some((o) => /Fight/.test(o.label)));
  assert.ok(g.shown.opts.some((o) => /Use the ring and get out/.test(o.label)));
  pick(g, /^Fight$/);
  const first = g.battles.at(-1);
  assert.ok(first, 'a battle');
  const kinds = new Set(['death_knight', 'elder_lich', 'vampire_bride', 'soul_eater', 'shadow_demon', 'eight_edge']);
  for (const u of first.enemies) assert.ok(kinds.has(u.mid), `${u.mid} is one of the Tomb's defenders`);
  assert.equal(first.enemies.length, 3);
  first.onEnd({ state: 'victory' });
  assert.equal(g.shown.title, 'For now');
  // its people do not refuse it for that alone (rpg/invasion.js): talk them round or cow them; fail to talk them
  // round, and the alarm goes up again: more of them
  const folk = g.entities.list.find((e) => e.floorFolk && !e.lying && !g.tomb.floor.H.F[e.who].mute && !g.tomb.floor.H.F[e.who].beast);
  assert.ok(folk, 'someone on the floor');
  g.tomb.use(folk);
  assert.match(g.shown.text, /knows you for the Tomb's enemy/);
  const r = Math.random; Math.random = () => 0.999;
  try { pick(g, /Talk them round/); } finally { Math.random = r; }
  assert.equal(g.shown.title, 'The Tomb knows you');
  pick(g, /^Fight$/);
  assert.equal(g.battles.at(-1).enemies.length, 4, 'more of them');
  g.battles.at(-1).onEnd({ state: 'victory' });
  pick(g, /Continue/);
  // and the ring takes it out when the defenders come
  g.tomb.use(folk);
  Math.random = () => 0.999;
  try { pick(g, /Talk them round/); } finally { Math.random = r; }
  pick(g, /Use the ring and get out/);
  assert.equal(g.tomb, null);
});

test('beaten inside, the Tomb\'s enemy is taken down to its prison; the second time, killed', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  N.stance = 'enemy';
  g.guildRingTeleport(undefined, 'f2');
  pick(g, /^Fight$/);
  g.battles.at(-1).onEnd({ state: 'defeat' });
  assert.ok(g.tomb, 'still in the Tomb');
  assert.equal(g.tomb.why, 'prison', 'down in the Ice Prison');
  assert.ok(N.jailed);
  const h = makeGame();
  NZ.naz(h.S).stance = 'enemy'; NZ.naz(h.S).jailed = h.S.t - DAY;
  h.guildRingTeleport(undefined, 'ninth');
  pick(h, /^Fight$/);
  h.battles.at(-1).onEnd({ state: 'defeat' });
  pick(h, /\.\.\./);
  assert.equal(h.mode, 'dead');
});

test('the defenders are sized against the party that came: fair at first, then hard, then deadly', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  N.stance = 'enemy';
  // a stand-in rating: the party's edge falls as the defenders' level rises (0.9 at level 30, 0.1 at level 70)
  const top = (us) => Math.max(...us.map((u) => u.lvl));
  g.threat = (us) => ({ edge: 1.5 - top(us) / 50, lvl: `Lv ${top(us)}`, danger: { name: '?' } });
  g.guildRingTeleport(undefined, 'f1');
  const t = g.tomb, base = Math.max(30, CH.totalLevel(S.player) - 3);
  const lv1 = top(t.defenders());
  assert.ok(1.5 - lv1 / 50 < 0.6, 'the first wave is at least a fair fight');
  assert.ok(lv1 === base || 1.5 - (lv1 - 1) / 50 >= 0.6, 'and no stronger than it needs to be');
  t.alarms = 2;
  assert.ok(1.5 - top(t.defenders()) / 50 < 0.1, 'the second a hard one');
  t.alarms = 3;
  const third = t.defenders();
  assert.ok(1.5 - top(third) / 50 < -0.25, 'the third a deadly one');
  assert.equal(third.length, 5);
  // a party no number of them at level 100 can trouble: as many as the Tomb can send, at level 100
  g.threat = () => ({ edge: 2, lvl: 'Lv 100', danger: { name: 'Trivial' } });
  const most = t.defenders();
  assert.equal(most.length, 6);
  assert.equal(top(most), 100);
});

test('a friend of the Tomb is not met by its defenders', () => {
  const g = makeGame();
  NZ.naz(g.S).stance = 'servant';
  g.guildRingTeleport(undefined, 'f5');
  assert.equal(g.tomb.hostile, false);
  assert.notEqual(g.shown.title, 'The Tomb knows you');
  assert.equal(g.battles.length, 0);
});
