// Attacking someone in their sleep (game/dialogue.js sleepAttack) is a fight like any other with a sneak attack's
// advantage: it opens as an ambush, and nobody dies of it before the fight. Momon and Nabe never go to bed
// (sim/npcs.js SLEEPLESS).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { scheduleFor, sleepsNot } = await import('../js/sim/npcs.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: false } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (ob, k) => (k in ob ? ob[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (_, f) => f() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'warrior', attrs: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.battles = [];
  g.startBattle = (o) => { g.battles.push(o); };
  return g;
}
const labels = (node) => node.opts.map((o) => o.label);
const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in ${JSON.stringify(labels(node))}`); return o; };

test('attacking someone in their sleep starts a fight with a sneak attack\'s advantage; nobody dies of it outright', () => {
  for (const id of ['momon', 'nabe', null]) {
    const g = makeGame(), S = g.S;
    const n = id ? S.npcs[id] : Object.values(S.npcs).find((x) => x.role === 'villager' && x.place === 'erantel' && x.alive);
    const ent = { state: 'sleep', lying: true, npcId: n.id, body: { pos: { x: 1001, y: 30, z: 20 } } };
    const root = buildDialogue(g, 'sleeping', { npc: n, ent });
    assert.ok(!labels(root).some((l) => /Kill/.test(l)), 'no killing a sleeper outright');
    const opt = pick(root, /Attack them in their sleep/);
    assert.ok(opt.threat?.danger, 'the danger is shown on the prompt');
    const ask = opt.fn();
    assert.match(ask.text, /first blows/);
    assert.match(ask.text, new RegExp(`${n.name}: `), 'their level is told');
    pick(ask, /^No$/).fn();
    assert.equal(g.battles.length, 0);
    assert.equal(pick(ask, /Yes, attack/).fn(), null);
    assert.equal(g.battles.length, 1, 'a fight');
    const b = g.battles[0];
    assert.equal(b.surprise, 'ally', 'it opens as an ambush: your side first, they off guard');
    assert.match(b.title, /caught asleep/);
    assert.ok(b.enemies.some((u) => u.npcId === n.id), `${n.name} is in it`);
    assert.ok(S.npcs[n.id].alive, 'and alive when it starts');
    assert.ok(!ent.lying && ent.state !== 'sleep', 'they are up');
    if (id) assert.ok(b.enemies.find((u) => u.npcId === n.id).lvl > 40, `${n.name} is no easier for being in bed`);
  }
});

test('Momon and Nabe never go to bed: at night they are in their room, awake', () => {
  const g = makeGame(), S = g.S;
  for (const id of ['momon', 'nabe']) {
    const n = { ...S.npcs[id], away: false };
    assert.ok(sleepsNot(n));
    for (const h of [0, 2, 5, 23.75]) {
      const s = scheduleFor(n, h, 3);
      assert.notEqual(s.act, 'sleep', `${id} at ${h}:00`);
      assert.equal(s.act, 'home'); assert.equal(s.anchor, 'bed', 'in their room, by the bed');
    }
    assert.deepEqual(scheduleFor(n, 12, 3), scheduleFor({ ...n, id: 'someone' }, 12, 3), 'their days as before');
  }
  // other adventurers still sleep
  const other = Object.values(S.npcs).find((x) => x.sched === 'adventurer' && !sleepsNot(x)) || { id: 'x', sched: 'adventurer' };
  assert.equal(scheduleFor({ ...other, away: false }, 2, 3).act, 'sleep');
});
