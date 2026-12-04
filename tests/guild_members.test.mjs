// The guild's members on the road to the Tomb (data/guild_members.js, rpg/supreme.js; the premise is invented):
// every one of them has camps on dry open ground and a day they get home, their camps stand in the world, you can
// sit at their fire, show them the way and take their help once, and the Tomb tells its friends who has come home.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const NZ = await import('../js/rpg/nazarick.js');
const SUP = await import('../js/rpg/supreme.js');
const { MEMBERS, MEMBER, UNNAMED_HOME, GUILD_SIZE, TOLD_DAYS, campSpot } = await import('../js/data/guild_members.js');
const { ITEMS } = await import('../js/data/items.js');
const { heightAt, settlementAt, WORLD } = await import('../js/world/geo.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { DAY } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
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

test('forty members besides Momonga, each named one with camps on open dry land, in order, and a day home after the last', () => {
  assert.equal(MEMBERS.length + UNNAMED_HOME.length, GUILD_SIZE - 1);
  for (const name of ['Touch Me', 'Ulbert Alain Odle', 'Warrior Takemikazuchi', 'Tabula Smaragdina', 'Herohero', 'Nishikienrai', 'Peroroncino', 'Bukubukuchagama',
    'Amanomahitotsu', 'Blue Planet', 'Punitto Moe', 'Bellriver', 'Yamaiko', 'Ankoro Mochi Mochi', 'Luci★Fer']) assert.ok(MEMBERS.some((m) => m.name === name), name);
  assert.equal(new Set(MEMBERS.map((m) => m.id)).size, MEMBERS.length);
  for (const m of MEMBERS) {
    assert.ok(m.title && m.desc && m.line && m.help?.text, m.id);
    for (const [it] of m.help.items || []) assert.ok(ITEMS[it], `${m.id} gives ${it}`);
    let last = -1;
    for (const [x, z, d] of m.stops) {
      assert.ok(d > last, `${m.id}: stops in order`); last = d;
      const at = campSpot(x, z);
      assert.ok(at, `${m.id} has somewhere to camp near ${x},${z}`);
      assert.ok(heightAt(at.x, at.z) > WORLD.SEA + 1 && !settlementAt(at.x, at.z, 30), `${m.id}: dry, outside any settlement`);
    }
    assert.ok(m.home > last, `${m.id} gets home after their last camp`);
  }
});

test('they move from camp to camp, get home on their day, and the news travels', () => {
  const g = makeGame(), S = g.S, tm = MEMBER.touch_me;
  assert.equal(SUP.whereIs(S, tm, 0), null, 'nowhere yet on the first day');
  const w = SUP.whereIs(S, tm, tm.stops[0][2]);
  assert.equal(w.i, 0);
  assert.equal(SUP.whereIs(S, tm, tm.stops[1][2]).i, 1);
  assert.deepEqual(SUP.whereIs(S, tm, tm.home), { home: true });
  // the daily check reports each move once, and each homecoming once
  const r1 = SUP.daily(S, tm.stops[0][2]);
  assert.ok(r1.moved.some((c) => c.m.id === 'touch_me'));
  assert.ok(!SUP.daily(S, tm.stops[0][2]).moved.some((c) => c.m.id === 'touch_me'));
  // through the game's day: a rumour of the camp, and a servant of the Tomb hears who came home
  const N = NZ.naz(S); N.stance = 'servant';
  for (let d = 1; d <= tm.home; d++) g.supremeDaily(d);
  assert.ok(S.rumors.some((r) => r.id === 'supreme_touch_me_1' && /hood/.test(r.text)));
  assert.ok(S.journal.some((j) => /Touch Me has reached the Great Tomb/.test(j.text)));
  assert.ok(S.journal.some((j) => /Forty-One ha(s|ve) come home/.test(j.text)), 'the others too');
  const h = SUP.homeSoFar(S, tm.home);
  assert.ok(h.named.includes(tm) && h.unnamed === UNNAMED_HOME.filter((d) => d <= tm.home).length);
  // Lupusregina tells you
  S.t = tm.home * DAY + 10 * 3600;
  const node = buildDialogue(g, 'npc', { npc: S.npcs.lupusregina }).opts.find((o) => /Supreme Beings/.test(o.label)).fn();
  assert.match(node.text, /Touch Me/);
});

test('at their fire: meet them, show them the way, and take their help once', () => {
  const g = makeGame(), S = g.S, c = S.player, id = 'yamaiko', m = MEMBER[id];
  S.t = m.stops[0][2] * DAY + 10 * 3600;
  let node = buildDialogue(g, 'guild_camp', { id });
  assert.equal(node.who, 'Yamaiko');
  assert.ok(SUP.met(S, id), 'met');
  assert.ok(S.journal.some((j) => /You met Yamaiko/.test(j.text)));
  // you cannot show the way to a place you do not know
  const tell = () => node.opts.find((o) => /way to the Great Tomb/.test(o.label));
  assert.ok(tell().off);
  S.discovered.nazarick = S.t;
  NZ.naz(S).stance = 'servant';
  node = buildDialogue(g, 'guild_camp', { id });
  assert.ok(!tell().off);
  const f0 = NZ.naz(S).favor;
  tell().fn();
  assert.equal(SUP.homeDay(S, m), m.stops[0][2] + TOLD_DAYS, 'home in a few days now');
  assert.equal(NZ.naz(S).favor, f0 + 20, 'the Tomb is grateful');
  assert.ok(g.campTell(id).err, 'once');
  // her help: training for you and everyone with you
  const xp0 = c.xp, lv0 = c.pendingLevels;
  node = buildDialogue(g, 'guild_camp', { id });
  node.opts.find((o) => o.label === 'Ask them to train you').fn();
  assert.ok(c.xp > xp0 || c.pendingLevels > lv0);
  node = buildDialogue(g, 'guild_camp', { id });
  assert.ok(node.opts.find((o) => /train you/.test(o.label)).off, 'once');
  // other kinds of help do what they say
  const inv0 = CH.invCount(S.inv, 'mithril_ingot');
  assert.ok(g.campHelp('amanomahitotsu').text);
  assert.equal(CH.invCount(S.inv, 'mithril_ingot'), inv0 + 3);
  c.hp = 1; c.injured = 2;
  g.campHelp('bukubukuchagama');
  assert.equal(c.injured, 0);
  assert.equal(c.hp, CH.derived(c).maxHp);
  assert.match(g.campHelp('tabula').text, /paces|already empty/);
  assert.match(g.campHelp('punitto_moe').text, /Around|Nothing big/);
});

test('their camps stand in the world near you, and the prompt leads to the fire', () => {
  const g = makeGame(), S = g.S, m = MEMBER.herohero;
  S.t = m.stops[0][2] * DAY + 10 * 3600;
  const c = SUP.camps(S, m.stops[0][2]).find((k) => k.m.id === 'herohero');
  assert.ok(c);
  const made = [];
  g.entities = { list: [], packs: [], makeEnt(kind, model, x, y, z, o) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; made.push(e); return e; } };
  const e = g.guildCamp(c);
  assert.equal(e.guildCamp, 'herohero');
  assert.ok(e.talkable && e.model.userData.fire, 'a fire you can walk up to');
  g.entities.nearestTalkable = () => e;
  assert.deepEqual(g.lookTarget(), { label: 'Approach the camp', camp: 'herohero' });
  SUP.meet(S, 'herohero', 1);
  assert.equal(g.lookTarget().label, 'Sit at Herohero\'s fire');
});
