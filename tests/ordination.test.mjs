// Ordination (rpg/careers.js ordinationCheck): the Priest class asks to be ordained by a temple of the Four, and Father
// Anselm in E-Rantel (or the capital's chapel priest) does it for a cleric who has served, whom the temple knows, whose
// heart is not dark and who brings the gift. The rite's holy water shows an undead for what it is, so a ghost cleric is
// ordained only with a good heart and a name the town will vouch for.
import './old_classes.mjs'; // (under the class tree a mentor teaches it: tests/vows.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const MV = await import('../js/sim/monsterview.js');
const CAR = await import('../js/rpg/careers.js');
const CH = await import('../js/rpg/character.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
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
  g.newGame({ name: 'Test', sex: 'f', race: o.race || 'human', cls: 'cleric', attrs: { str: 8, dex: 12, con: 13, int: 8, wis: 17, cha: 10 }, look: {}, origin: 'road' });
  g.autosave = () => {};
  g.exposed = () => (o.exposed ?? 0);
  if (o.standing != null) g.standing = () => o.standing;
  return g;
}
const clericTo = (g, L) => { const P = g.S.player; while ((P.classes.cleric || 0) < L) { CH.gainXP(P, CH.xpToNext(CH.totalLevel(P))); CH.addClassLevel(P, 'cleric'); } };
// everything the temple asks of a living cleric
const ready = (g, o = {}) => { clericTo(g, 5); g.S.factions.temple = 10; g.S.player.karma = o.karma ?? 60; g.S.coin = 5000; };
const reqCtx = (g) => ({ flags: g.S.flags, hasItem: () => false });
const labels = (node) => node.opts.map((o) => o.label);
const pick = (node, re) => { const o = node.opts.find((x) => re.test(x.label)); assert.ok(o, `no option ${re} in ${JSON.stringify(labels(node))}`); return o; };

test('the Priest class asks for ordination, and nothing else grants it', () => {
  const g = makeGame();
  clericTo(g, 5); g.S.player.deeds.healed = 400;
  const st = CH.classStatus(g.S.player, 'priest', reqCtx(g));
  assert.equal(st.ok, false);
  const ord = st.reqs.find((r) => /ordained/i.test(r.text));
  assert.ok(ord && !ord.ok, 'the ordination condition is the one not met');
  assert.match(ord.text, /Anselm/, 'and it says where to go');
});

test('the temple lists what you lack: Cleric 5, its own standing, a clean heart, the gift', () => {
  const g = makeGame();
  g.S.coin = 0; g.S.player.karma = -10; g.S.factions.temple = 0;
  const q = CAR.ordinationCheck(g.S, g.careerCtx());
  const all = q.problems.join('\n');
  assert.match(all, /Cleric level 5/);
  assert.match(all, /standing with the temple 10/);
  assert.match(all, /karma 50/);
  assert.match(all, /gift to the temple/);
  assert.ok(!/monster/.test(all), 'a human is not asked for a monster\'s standing');
  ready(g);
  assert.deepEqual(CAR.ordinationCheck(g.S, g.careerCtx()).problems, []);
});

test('ordained: the gift is paid, the flag is set, and the Priest class opens', () => {
  const g = makeGame();
  ready(g); g.S.player.deeds.healed = 400;
  const q = CAR.ordinationCheck(g.S, g.careerCtx());
  assert.equal(CAR.ordain(g.S, q), true);
  assert.equal(g.S.coin, 5000 - CAR.ORDAIN_FEE);
  assert.equal(g.S.flags.temple_ordained, true);
  assert.equal(CH.classStatus(g.S.player, 'priest', reqCtx(g)).ok, true);
  // only once
  assert.match(CAR.ordinationCheck(g.S, g.careerCtx()).problems.join(' '), /already a priest/);
  assert.equal(CAR.ordain(g.S, CAR.ordinationCheck(g.S, g.careerCtx())), false);
});

test('Father Anselm ordains a cleric at the temple: an hour, the vows, and he remembers it', () => {
  const g = makeGame();
  const S = g.S, n = S.npcs.priest_er;
  assert.ok(n, 'Father Anselm is in E-Rantel');
  // someone with no cleric levels is not offered it
  const cls = g.S.player.classes;
  g.S.player.classes = { fighter: 1 };
  assert.ok(!labels(buildDialogue(g, 'npc', { npc: n, ent: null })).some((l) => /ordained/.test(l)));
  g.S.player.classes = cls;
  ready(g);
  const root = buildDialogue(g, 'npc', { npc: n, ent: null });
  const ask = pick(root, /ordained a priest/);
  const menu = ask.fn();
  assert.match(menu.text, /keep the lamps lit/);
  const vows = pick(menu, /Take the vows/);
  assert.equal(vows.off, false);
  const t0 = S.t, rep0 = S.factions.temple, aff0 = n.aff || 0;
  const done = vows.fn();
  assert.match(done.text, /Go and heal people/);
  assert.equal(S.flags.temple_ordained, true);
  assert.ok(S.t >= t0 + 3600, 'the rite takes an hour');
  assert.ok(S.factions.temple > rep0, 'the temple thinks better of you');
  assert.ok((n.aff || 0) > aff0, 'he remembers ordaining you');
  // afterwards he speaks of your vows instead
  const again = buildDialogue(g, 'npc', { npc: n, ent: null });
  assert.match(pick(again, /my vows/).fn().text, /You took the vows/);
});

test('the option is closed, with the reasons shown, until you are ready', () => {
  const g = makeGame();
  const n = g.S.npcs.priest_er;
  g.S.coin = 0;
  const menu = pick(buildDialogue(g, 'npc', { npc: n, ent: null }), /ordained a priest/).fn();
  assert.equal(pick(menu, /Take the vows/).off, true);
  assert.match(menu.text, /✕ .*Cleric level 5/);
  assert.equal(g.S.flags.temple_ordained, undefined);
});

test('a ghost cleric: the holy water shows what it is, so it needs karma 150 and standing 50, disguised or not', () => {
  for (const exposed of [0, 1]) {
    const g = makeGame({ race: 'ghost', exposed, standing: 20 });
    ready(g, { karma: 60 });
    const q = CAR.ordinationCheck(g.S, g.careerCtx());
    assert.equal(q.undead, true);
    const all = q.problems.join('\n');
    assert.match(all, /karma 150/, `undead (exposed ${exposed}) need the better heart`);
    assert.match(all, /standing 50/, `undead (exposed ${exposed}) need the name`);
    assert.match(all, /holy water/);
  }
  const g = makeGame({ race: 'ghost', exposed: 0, standing: 55 });
  ready(g, { karma: 160 });
  assert.deepEqual(CAR.ordinationCheck(g.S, g.careerCtx()).problems, []);
});

test('a living monster seen for one needs the standing; one passing for human does not', () => {
  const seen = makeGame({ race: 'goblin', exposed: 1, standing: 10 });
  ready(seen);
  if (seen.acceptance() === 'accepted') return; // nothing to test if goblins were ever accepted
  assert.match(CAR.ordinationCheck(seen.S, seen.careerCtx()).problems.join(' '), /standing 50/);
  const hidden = makeGame({ race: 'goblin', exposed: 0, standing: 10 });
  ready(hidden);
  assert.deepEqual(CAR.ordinationCheck(hidden.S, hidden.careerCtx()).problems, []);
});

test('Father Anselm hears out a ghost instead of fighting it or running', () => {
  assert.equal(MV.temperOf({ id: 'priest_er', role: 'priest' }), 'wary');
  const g = makeGame({ race: 'ghost', exposed: 1, standing: 55 });
  ready(g, { karma: 160 });
  const n = g.S.npcs.priest_er;
  const r = g.monsterReaction(n);
  assert.ok(!['fight', 'panic'].includes(r.react), `he does not ${r.react}`);
  const root = buildDialogue(g, 'npc', { npc: n, ent: null });
  const menu = pick(root, /ordained a priest/).fn();
  assert.match(menu.text, /Holy water on the brow/);
  const done = pick(menu, /Take the vows/).fn();
  assert.match(done.text, /The Four have not refused you/);
  assert.equal(g.S.flags.temple_ordained, true);
});
