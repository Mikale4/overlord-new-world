// Gojo and Sukuna: skills of their own in every class, saves from before those skills, the summons' own gift, how long a
// domain stands, and the ways they come into a world that was made before them (js/sim/jujutsu.js).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const { treeOptions } = await import('../js/data/treekit.js');
const { buildSorcerer, sorcerersOnline, outFlag } = await import('../js/sim/jujutsu.js');
const { guestMove } = await import('../js/rpg/guests.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const world = new World({});
const WHO = ['gojo', 'sukuna'];

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS }; g.world = world; g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} }; g.simAcc = 0; g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
const flat = (w = 13, h = 11) => ({ w, h, blocked: new Uint8Array(w * h), height: new Int16Array(w * h), water: new Uint8Array(w * h), ox: 0, oz: 0 });

test('every class of theirs teaches skills of its own; only what every sorcerer knows is known to both', () => {
  const all = new Map();
  for (const who of WHO) {
    const seen = new Map();
    for (const [cls, c] of Object.entries(CLASSES)) {
      if (c.only !== who) continue;
      assert.ok(c.desc?.length > 60, `${cls} says what it is`);
      for (let s = 1; s <= 15; s++) for (const id of treeOptions(cls, `s${s}`, 'm', 'human') || []) {
        assert.ok(ABILITIES[id], `${cls} s${s}: ${id}`);
        assert.ok(!seen.has(id), `${id} is taught by ${seen.get(id)} and by ${cls}`);
        seen.set(id, cls); all.set(id, [...(all.get(id) || []), cls]);
      }
    }
  }
  const both = [...all].filter(([, c]) => c.length > 1);
  assert.equal(both.length, 12, both.join(' '));
  for (const [id, [a, b]] of both) assert.match(`${a} ${b}`, /^gb_six_sorcerer gb_curse_sorcerer$|^ga_gojo_(\w+) ga_sukuna_\1$/, id);
});

test('a save that holds the first kits\' skills gets what stands in the same place now', () => {
  const c = buildSorcerer('gojo'), keys = Object.keys(c.rolls).filter((k) => CLASSES[k.split(':')[0]]?.only).slice(0, 3);
  ['discipline', 'trace', 'veil'].forEach((tail, i) => { c.rolls[keys[i]] = `k_old_${tail}`; });
  guestMove(c);
  keys.forEach((k, i) => { const [cls, slot] = k.split(':'); assert.equal(treeOptions(cls, slot, c.sex, c.race).indexOf(c.rolls[k]), i); });
  assert.ok(Object.values(c.rolls).every((id) => ABILITIES[id]));
});

test('Mahoraga takes less from every kind of damage that has hurt it', () => {
  const m = unitFromMonster('jj_general', 'enemy', { lvl: 65, uid: 'm', x: 3, z: 3 }), a = unitFromMonster('ogre', 'ally', { lvl: 65, uid: 'a', x: 4, z: 3 });
  const b = new Battle({ grid: flat(), seed: 5, allies: [a], enemies: [m], inv: [] });
  m.maxHp = m.hp = 1e6;
  const hurt = (type) => { const was = m.hp; b.damage(m, 1000, type, a, {}); return was - m.hp; };
  const first = hurt('fire'); for (let i = 0; i < 8; i++) hurt('fire');
  const last = hurt('fire');
  assert.ok(Math.abs(last / first - 0.6) < 0.02, `${first} at first, ${last} once it has adapted all it can`);
  assert.equal(hurt('cold'), first, 'and another kind is new to it');
  assert.match(ABILITIES.k_mahoraga.desc, /8% less/);
});

test('a domain stands for the caster\'s own three rounds, falls with them, and says its name', () => {
  const c = buildSorcerer('sukuna'), u = unitFromChar(c, 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 60, uid: 'e' });
  const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [e], inv: [] });
  e.maxHp = e.hp = 1e6;
  const open = () => { b.jjOpen(u, ABILITIES.k_malevolent_shrine); return b.round; };
  let from = open();
  assert.equal(b.jjDom.name, 'Malevolent Shrine');
  const hp = e.hp; b.jjTurn(e); assert.ok(e.hp < hp, 'cut at the start of its turn');
  b.round = from + 3; b.jjTurn(e); assert.ok(b.jjDom, 'a foe who moves before him has its third turn in it too');
  b.jjTurn(u); assert.equal(b.jjDom, null);
  assert.ok(b.events.some((x) => x.type === 'text' && /Malevolent Shrine ends/.test(x.text)));
  open(); u.alive = false; b.jjTurn(e); assert.equal(b.jjDom, null, 'nobody holds it up');
});

test('a save made before them has them on loading, unless that world said no', () => {
  const g = makeGame({ gojo: true, sukuna: false });
  for (const id of WHO) delete g.S.npcs[id];
  g.loadState(g.S);
  assert.ok(g.S.npcs.gojo); assert.equal(g.S.npcs.sukuna, undefined);
  g.enableSorcerer('sukuna'); delete g.S.npcs.sukuna; g.loadState(g.S);
  assert.ok(g.S.npcs.sukuna, 'added from Settings: no longer left out');
});

test('an online world made before them gets them from its founder, once', () => {
  const S = makeGame({ gojo: true, sukuna: true }).S;
  for (const id of WHO) delete S.npcs[id];
  assert.equal(sorcerersOnline(S, false), 0, 'another player opening it brings nobody');
  assert.equal(sorcerersOnline(S, true), 2);
  assert.equal(sorcerersOnline(S, true), 0);
  delete S.npcs.sukuna; S.noSorcerer = ['sukuna'];
  assert.equal(sorcerersOnline(S, true), 0);
  assert.ok(S.flags[outFlag('sukuna')], 'and every player of that world knows it');
});

test('each has a first greeting of his own, things to talk about and a way to join', () => {
  const g = makeGame({ gojo: true, sukuna: true }), hello = new Set();
  for (const id of WHO) {
    const npc = g.S.npcs[id], one = buildDialogue(g, 'npc', { npc, ent: null }), two = buildDialogue(g, 'npc', { npc, ent: null });
    assert.notEqual(one.text, two.text, `${id} greets a stranger only once`);
    hello.add(one.text); hello.add(two.text);
    const join = two.opts.find((o) => /travel with me/i.test(o.label));
    assert.ok(join, two.opts.map((o) => o.label).join(' | '));
  }
  assert.equal(hello.size, 4);
});
