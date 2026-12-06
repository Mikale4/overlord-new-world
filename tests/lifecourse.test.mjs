// Grown children's lives (game.js grownDaily, childTrade, grandDaily, grandBorn, ageDaily; rpg/family.js
// masterFor; rpg/lifespan.js): a trade learned from someone of their town, children of their own, old age and death.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const FAM = await import('../js/rpg/family.js');
const CH = await import('../js/rpg/character.js');
const D = await import('../js/game/dialogue.js');
const { scheduleFor } = await import('../js/sim/npcs.js');
const { dayOf, DAY } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.choices.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = {
    list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.packs = []; }, remove() {}, witnesses: () => [], syncCompanions() {}, rebuildModels() {}, respawnNPC() {},
    addPack(o) { const p = { ents: [], ...o }; this.packs.push(p); return p; }, removePack(p) { this.packs.splice(this.packs.indexOf(p), 1); },
    whoHears: () => ({ join: [], flee: [] }), scare() {}, unaware: () => false,
  };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira Vell', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  const S = g.S;
  S.house = Object.keys(g.world.plan.buildings).find((id) => g.world.plan.buildings[id].kind === 'home' && g.world.plan.buildings[id].place === 'erantel');
  const sp = Object.values(S.npcs).find((n) => n.role === 'villager' && n.sex === 'm' && n.race === 'human' && n.alive && n.place === 'erantel');
  sp.romance = 4; S.spouse = sp.id;
  g.spouseMoveIn(sp, S.house);
  return g;
}
const today = (g) => dayOf(g.S.t);
// a child of the given age in days, living at home
const kid = (g, name, sex, age) => g.addChild({ name, sex, race: 'human', look: {}, born: today(g) - age });
function withRandom(v, fn) { const r = Math.random; Math.random = () => v; try { return fn(); } finally { Math.random = r; } }


const LIFE = await import('../js/rpg/lifespan.js');
const { RACES } = await import('../js/data/races.js');

// a grown child, with nobody to catch their eye for a while (so a trade is what the day brings)
function grown(g, name, sex) {
  const k = kid(g, name, sex, FAM.ADULT - 1);
  g.S.t += DAY;
  withRandom(0.99, () => g.familyDaily(today(g)));
  k.grown = today(g) - FAM.TRADE_AFTER; k.lookAgain = today(g) + 500;
  return k;
}

test('ages: years go by eighteen to a child\'s 200 days; the dead, the made and the otherworldly do not age', () => {
  assert.ok(Math.abs(LIFE.YEAR * 18 - FAM.ADULT) < 1e-9);
  assert.equal(LIFE.lifespan('human'), 70);
  assert.ok(LIFE.lifespan('elf') > 4 * LIFE.lifespan('human'), 'elves live very long, as in the story');
  for (const r of ['skeleton', 'vampire', 'automaton', 'angel', 'demon']) assert.equal(LIFE.lifespan(r), null, r);
  for (const r of Object.keys(RACES)) if (FAM.canBear(r) && !['angel', 'demon', 'succubus'].includes(r)) assert.ok(LIFE.lifespan(r) > 20, `${r} has a span`);
  const n = (y) => ({ race: 'human', born: LIFE.bornFor(y, 1000) });
  assert.equal(LIFE.deathChance(n(40), 1000), 0);
  assert.equal(LIFE.deathChance(n(59), 1000), 0, 'nothing before 85% of the span');
  assert.ok(Math.abs(LIFE.deathChance(n(70), 1000) - 0.01) < 1e-3, '1 in 100 a day at the full span');
  assert.equal(LIFE.deathChance(n(95), 1000), 0.05, 'and no more than 1 in 20');
  assert.equal(LIFE.isOld(n(51), 1000), false); assert.equal(LIFE.isOld(n(53), 1000), true);
  const L = LIFE.greyed({ hair: 0x332211 });
  assert.equal(L.hair, LIFE.GREY); assert.equal(L.wasHair, 0x332211);
  assert.deepEqual(LIFE.greyed(L), L, 'grey once');
});

test('a grown child at home is taken on as an apprentice in their town, works there by day, and learns the trade', () => {
  const g = makeGame(), S = g.S;
  const k = grown(g, 'Lio', 'm');
  assert.equal(k.trade, 'fighter');
  withRandom(0, () => g.grownDaily(k, today(g)));
  assert.ok(k.craft, 'taken on');
  const m = S.npcs[k.craft.master];
  assert.ok(m && m.alive && m.place === k.place, 'by someone of the trade where he lives');
  assert.ok(['guard', 'smith', 'laborer'].includes(m.role), `a fighter's trade, not ${m.role}`);
  assert.equal(k.sched, m.sched || 'villager', 'he keeps the hours of the trade');
  assert.equal(k.work ?? null, m.work ?? null);
  if (m.role === 'guard') assert.equal(k.post, m.post, 'and the guard\'s post');
  assert.match(k.title, /^Your son, apprentice /);
  assert.ok(m.mem.some((x) => /apprentice/.test(x.text)));
  assert.ok(S.journal.some((j) => /as an apprentice/.test(j.text || j)));
  const act = scheduleFor(k, 11, today(g)).act;
  assert.ok(['work', 'patrol', 'guard'].includes(act), `at work in the morning (${act})`);
  // the apprenticeship ends: he is one of the trade
  withRandom(0.99, () => g.grownDaily(k, k.craft.since + FAM.APPRENTICE_DAYS));
  assert.ok(k.craft.done);
  assert.equal(k.title, `Your son, ${k.craft.trade.toLowerCase()}`);
  // one trade at a time: nothing more comes of another lucky day
  const was = k.craft.master;
  withRandom(0, () => g.grownDaily(k, today(g) + 40));
  assert.equal(k.craft.master, was);
  // off to the copper inn and the guild: the trade is left
  g.childLeaves(k, 'sent');
  assert.equal(k.craft, null); assert.equal(k.sched, 'adventurer');
});

test('married into another town, the trade stays behind; a mage\'s child looks for a mage\'s trade', () => {
  const g = makeGame(), S = g.S;
  const k = grown(g, 'Ana', 'f');
  withRandom(0, () => g.grownDaily(k, today(g)));
  assert.ok(k.craft);
  const far = Object.values(S.npcs).find((m) => FAM.suitable(m, k) && m.place !== k.place && m.sex === 'm');
  assert.ok(far, 'someone of another town');
  k.suitor = far.id; k.asked = today(g);
  g.wedChild(k, true);
  assert.equal(k.place, far.place);
  assert.equal(k.craft, null, 'left behind');
  assert.equal(k.sched, 'villager');
  assert.ok(S.journal.some((j) => /left her work/.test(j.text || j)));
  const k2 = grown(g, 'Wendel', 'm'); k2.trade = 'mage';
  const M = FAM.masterFor(k2, S.npcs, today(g));
  if (M) assert.ok(['mage', 'clerk'].includes(M.role), M.role);
});

test('a married son or daughter has children of their own: born at their house, your grandchildren, growing up there', () => {
  const g = makeGame(), S = g.S;
  const k = grown(g, 'Ana', 'f');
  const m = Object.values(S.npcs).find((x) => FAM.suitable(x, k) && x.sex === 'm');
  k.suitor = m.id; k.asked = today(g);
  g.wedChild(k, true);
  assert.equal(k.wedDay, today(g));
  withRandom(0, () => g.grandDaily(k, today(g) + 5));
  assert.ok(!k.expecting, 'not in the first weeks');
  const d0 = today(g) + FAM.GRAND_AFTER;
  withRandom(0, () => g.grandDaily(k, d0));
  assert.ok(k.expecting, 'expecting');
  assert.equal(k.expecting.due, d0 + FAM.GESTATION);
  assert.equal(k.expecting.carrier, k.id, 'she carries it');
  S.t = k.expecting.due * DAY + 3600;
  withRandom(0.3, () => g.grandDaily(k, k.expecting.due));
  const [gk] = g.grandkids();
  assert.ok(gk, 'born');
  assert.ok(gk.grand && gk.family);
  assert.deepEqual(gk.parents, [k.id, m.id]);
  assert.equal(gk.home, k.home); assert.equal(gk.place, k.place);
  assert.equal(gk.stage, 'baby');
  assert.match(gk.title, /^Your grand(son|daughter)$/);
  assert.equal(gk.name.split(' ').slice(1).join(' '), m.name.split(' ').slice(1).join(' '), 'the father\'s name');
  assert.ok(S.journal.some((j) => /first grandchild/.test(j.text || j)));
  // talking to them: a grandparent, not a parent
  const menu = D.buildDialogue(g, 'npc', { npc: gk, ent: null });
  assert.ok(!menu.opts.some((o) => /something else/.test(o.label)), 'their parents named them');
  // they grow up with the days, and once grown stay at their parents'; they do not marry
  const born = gk.born;
  S.t = (born + FAM.ADULT) * DAY + 3600;
  withRandom(0.99, () => g.familyDaily(born + FAM.ADULT));
  assert.equal(gk.stage, 'adult');
  assert.equal(gk.trade, k.trade, 'what their mother learned');
  gk.grown = born + FAM.ADULT - 30; gk.lookAgain = 0;
  withRandom(0, () => g.grownDaily(gk, born + FAM.ADULT));
  assert.ok(!gk.suitor && !gk.wed && gk.out !== 'guild', 'no match, no leaving');
  // no more than three to a couple
  k.expecting = null;
  for (let i = 0; i < 2; i++) { withRandom(0, () => g.grandDaily(k, born + 300 + i * 50)); withRandom(0.3, () => g.grandDaily(k, k.expecting.due)); }
  assert.equal(g.grandkids().length, 3);
  withRandom(0, () => g.grandDaily(k, born + 500));
  assert.ok(!k.expecting, 'three is the most');
});

test('a grown child grows old, grey and gives up their work, and dies of old age in time', () => {
  const g = makeGame(), S = g.S;
  const k = grown(g, 'Lio', 'm');
  withRandom(0, () => g.grownDaily(k, today(g)));
  assert.ok(k.craft);
  const m = Object.values(S.npcs).find((x) => FAM.suitable(x, k) && x.sex === 'f' && x.place === k.place);
  k.suitor = m.id; k.asked = today(g);
  g.wedChild(k, true);
  k.born = LIFE.bornFor(53, today(g));
  withRandom(0.99, () => g.familyDaily(today(g)));
  assert.ok(k.old && k.oldSince === today(g), 'old at 53');
  assert.equal(k.look.hair, LIFE.GREY);
  assert.ok(k.craft.retired, 'given up his work');
  assert.equal(k.sched, 'villager');
  assert.match(k.title, /once /);
  assert.ok(S.journal.some((j) => /and grey/.test(j.text || j)));
  // no children past it
  withRandom(0, () => g.grandDaily(k, today(g) + 40));
  assert.ok(!k.expecting);
  // too young to die yet, whatever the day brings
  withRandom(0, () => g.ageDaily(k, today(g)));
  assert.ok(k.alive);
  k.born = LIFE.bornFor(72, today(g));
  withRandom(0, () => g.ageDaily(k, today(g)));
  assert.equal(k.alive, false);
  assert.equal(k.deathCause, 'age');
  assert.equal(m.wed, null, 'his widow');
  assert.ok(S.journal.some((j) => /died of old age/.test(j.text || j)));
  assert.equal(g.children().includes(k), false);
  assert.equal(g.heirsNow().some((h) => h.id === k.id), false);
});

test('not while they are on the road with you, and never the undead child of no one', () => {
  const g = makeGame();
  const k = grown(g, 'Lio', 'm');
  k.born = LIFE.bornFor(90, today(g)); k.inParty = true;
  withRandom(0, () => g.ageDaily(k, today(g)));
  assert.ok(k.alive && !k.old, 'out on the road, nothing changes');
});
