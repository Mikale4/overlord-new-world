// Children who grow up (game.js familyDaily / grownDaily, rpg/family.js): they come of age with a trade, someone
// catches their eye and they ask your blessing (given, refused or never answered), they go their own way or come home,
// and when you die a grown child can go on in your place (game.js inherit).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERHAUL } from './when.mjs';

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

test('a youth comes of age at 200 days: grown, with a trade and a grown person\'s hours, and can be heir', () => {
  const g = makeGame(), S = g.S;
  const k = kid(g, 'Lio', 'm', 199);
  assert.equal(k.stage, 'youth');
  assert.equal(g.heirsNow().length, 0, 'no grown child yet');
  S.t += DAY;
  withRandom(0.99, () => g.familyDaily(today(g)));
  assert.equal(k.stage, 'adult');
  assert.equal(k.role, 'villager');
  assert.equal(k.grown, today(g));
  assert.equal(k.trade, 'fighter', 'the trade of the parent who raised him');
  assert.equal(k.sched, 'villager');
  assert.ok(!k.look.teen && !k.look.scale, 'full grown');
  assert.equal(k.title, 'Your son');
  assert.deepEqual(k.recruit, { cls: 'fighter', lvl: 1 });
  assert.ok(S.journal.some((j) => /come of age/.test(j.text || j)), 'the journal says so');
  assert.deepEqual(g.heirsNow().map((h) => h.id), [k.id]);
  // not someone to court: your own child
  assert.equal(!!D.canRomance(g, k), false);
});

test('someone catches a grown child\'s eye; your blessing marries them, and they move into their spouse\'s house', () => {
  const g = makeGame(), S = g.S;
  const k = kid(g, 'Ana', 'f', 230);
  g.familyDaily(today(g));
  k.grown = today(g) - FAM.MATCH_AFTER;
  withRandom(0, () => g.grownDaily(k, today(g)));
  assert.ok(k.suitor, 'walking out with someone');
  const m = S.npcs[k.suitor];
  assert.ok(FAM.suitable(m, k));
  assert.equal(m.place, k.place, 'of her own town first');
  assert.equal(k.asked, today(g));
  assert.ok(S.journal.some((j) => /wants your blessing/.test(j.text || j)));
  // the menu asks it of you
  const menu = D.buildDialogue(g, 'npc', { npc: k, ent: null });
  const ask = menu.opts.find((o) => /days to answer/.test(o.label));
  assert.ok(ask, 'the question waits in her menu');
  const q = ask.fn();
  assert.ok(q.opts.some((o) => /blessing/i.test(o.label)) && q.opts.length >= 3, 'bless, refuse, or think on it');
  assert.ok(!menu.opts.some((o) => /new name/i.test(o.label)), 'too old to rename');
  const before = k.aff;
  g.wedChild(k, true);
  assert.equal(k.wed, m.id); assert.equal(m.wed, k.id);
  assert.equal(k.home, m.home); assert.equal(k.place, m.place); assert.equal(k.out, 'wed');
  assert.equal(k.suitor, null);
  assert.ok(k.aff > before, 'glad of it');
  assert.equal(scheduleFor(k, 23, today(g)).act, 'sleep');
  assert.ok(D.buildDialogue(g, 'npc', { npc: k, ent: null }).opts.some((o) => new RegExp(`How is ${m.name.split(' ')[0]}`).test(o.label)), 'you can ask after her husband');
  // married, nobody courts either of them, and nobody else matches with the spouse
  assert.equal(!!D.canRomance(g, m), false);
  assert.equal(FAM.suitable(m, kid(g, 'Teo', 'm', 230)), false);
  // and the married do not look again or leave for the inn
  withRandom(0, () => { for (let i = 0; i < 100; i++) g.grownDaily(k, today(g) + i); });
  assert.equal(k.wed, m.id); assert.equal(k.out, 'wed'); assert.notEqual(k.home, 'er_inn_copper');
});

test('refused, they are hurt and do not ask again for a month; left unanswered, they marry without you', () => {
  const g = makeGame(), S = g.S;
  const k = kid(g, 'Bren', 'm', 230);
  g.familyDaily(today(g));
  k.grown = today(g) - 40;
  withRandom(0, () => g.grownDaily(k, today(g)));
  const first = k.suitor;
  assert.ok(first);
  const aff = k.aff;
  g.refuseMatch(k);
  assert.equal(k.suitor, null);
  assert.equal(k.lookAgain, today(g) + FAM.MATCH_WAIT);
  assert.ok(k.aff < aff, 'he did not take it well');
  assert.ok(S.npcs[first].mem.some((x) => /would not have me/.test(x.text || x.t || JSON.stringify(x))));
  withRandom(0, () => g.grownDaily(k, today(g) + 5));
  assert.equal(k.suitor, null, 'not before the month is out');
  withRandom(0, () => g.grownDaily(k, today(g) + FAM.MATCH_WAIT));
  assert.ok(k.suitor, 'and then someone else, or the same again');
  const asked = k.asked;
  withRandom(0.99, () => g.grownDaily(k, asked + FAM.ANSWER_DAYS - 1));
  assert.ok(!k.wed, 'still waiting on your word');
  withRandom(0.99, () => g.grownDaily(k, asked + FAM.ANSWER_DAYS));
  assert.ok(k.wed, 'married without it');
  assert.ok(k.mem.some((x) => /without your blessing/.test(x.text || x.t || JSON.stringify(x))));
});

test('a grown child goes their own way: the copper inn and the guild; and can come home again', () => {
  const g = makeGame(), S = g.S;
  const k = kid(g, 'Cass', 'f', 300);
  g.familyDaily(today(g));
  // in time, by their own choice
  k.grown = today(g) - FAM.LEAVE_AFTER;
  k.lookAgain = today(g) + 999; // nobody catching her eye meanwhile
  withRandom(0, () => g.grownDaily(k, today(g)));
  assert.equal(k.out, 'guild');
  assert.equal(k.home, 'er_inn_copper'); assert.equal(k.role, 'adventurer'); assert.equal(k.plate, 'copper');
  assert.equal(k.sched, 'adventurer');
  assert.ok(S.journal.some((j) => /own way/.test(j.text || j)));
  assert.equal(g.childHome(k), null);
  assert.equal(k.out, null); assert.equal(k.home, S.house); assert.equal(k.role, 'villager'); assert.equal(k.plate, undefined);
  assert.equal(k.sched, 'villager');
  // or sent
  g.childLeaves(k, 'sent');
  assert.equal(k.home, 'er_inn_copper');
  assert.ok(S.journal.some((j) => /packed a bag/.test(j.text || j)));
});

test('dying with a grown child, you go on as them: what you left is theirs, what was only yours is gone', () => {
  const g = makeGame(), S = g.S;
  const old = S.player, sp = S.npcs[S.spouse];
  const eldest = kid(g, 'Dara', 'f', 260), younger = kid(g, 'Emil', 'm', 210), small = kid(g, 'Fen', 'f', 30);
  g.familyDaily(today(g));
  assert.deepEqual(g.heirsNow().map((h) => h.id), [eldest.id, younger.id], 'eldest first, and only the grown');
  eldest.lvl = 3; eldest.trade = 'fighter';
  S.coin = 1234; S.rank = 'iron'; S.rankPts = 50;
  S.quests.push({ id: 'qtest', state: 'active' }, { id: 'qdone', state: 'done' });
  S.bounty = { erantel: 100 };
  const worn = Object.values(old.equip).filter(Boolean);
  assert.ok(worn.length, 'the parent wore something');
  const had = Object.fromEntries(worn.map((it) => [it, CH.invCount ? CH.invCount(S.inv, it) : 0]));
  S.dead = true; g.mode = 'dead';
  assert.equal(g.inherit(small.id), 'There is no heir.', 'not a child');
  assert.equal(g.inherit(eldest.id), null);
  const P = S.player;
  assert.equal(P.name, 'Dara Vell'); assert.equal(P.race, 'human'); assert.equal(P.sex, 'f');
  assert.equal(CH.totalLevel(P) + P.pendingLevels, 3);
  if (OVERHAUL) assert.ok(P.classes.rb_human === 1 && P.taught?.jb_swordsman, 'begun as their people do, the trade they grew up in learned, the rest yours to choose'); else assert.ok(P.classes.fighter);
  assert.ok(P.isPlayer);
  for (const a of ['str', 'dex', 'con', 'int', 'wis', 'cha']) assert.ok(P.attrs[a] >= 8 && P.attrs[a] <= 18, a);
  if (CH.invCount) for (const it of worn) assert.ok(CH.invCount(S.inv, it) > had[it], `the parent's ${it} is in the pack`);
  assert.equal(S.coin, 1234, 'the purse');
  assert.equal(S.house && typeof S.house, 'string', 'the house');
  assert.equal(S.rank, 'none'); assert.equal(S.rankPts, 0);
  assert.deepEqual(S.quests.map((q) => q.id), ['qdone']);
  assert.deepEqual(S.bounty, {});
  assert.equal(S.dead, false); assert.equal(g.mode, 'explore');
  assert.equal(S.lineage.length, 1); assert.equal(S.lineage[0].name, 'Mira Vell'); assert.equal(S.lineage[0].heir, 'Dara Vell');
  // the family, one generation on
  assert.equal(S.npcs[eldest.id], undefined, 'she is you now');
  assert.deepEqual(S.family.children, []);
  assert.deepEqual(S.family.siblings.sort(), [younger.id, small.id].sort());
  assert.ok(younger.sibling); assert.equal(younger.title, 'Your brother'); assert.equal(small.title, 'Your sister');
  assert.equal(sp.romance, 0); assert.ok(sp.parentOf); assert.equal(sp.title, 'Your father');
  assert.equal(S.spouse, null);
  assert.equal(!!D.canRomance(g, sp), false, 'not your father');
  assert.equal(!!D.canRomance(g, younger), false, 'not your brother');
  // brothers and sisters keep growing up, and are not your heirs
  assert.equal(g.heirsNow().length, 0);
  const t = S.t;
  S.t = t + DAY * 200;
  withRandom(0.99, () => g.familyDaily(today(g)));
  assert.equal(small.stage, 'adult', 'Fen grew up too');
  assert.equal(small.title, 'Your sister');
});

test('a married heir brings their spouse home; a child on the way when you die is born a brother or sister', () => {
  const g = makeGame(), S = g.S;
  const k = kid(g, 'Gale', 'm', 240);
  g.familyDaily(today(g));
  k.grown = today(g) - 20;
  withRandom(0, () => g.grownDaily(k, today(g)));
  const m = S.npcs[k.suitor];
  g.wedChild(k, true);
  S.family.expecting = { since: today(g), due: today(g) + 20, carrier: S.spouse, race: 'human', other: S.spouse };
  const oldSpouse = S.npcs[S.spouse];
  assert.equal(g.inherit(k.id), null);
  assert.equal(S.spouse, m.id, 'his wife is your spouse now');
  assert.equal(m.wed, null); assert.equal(m.romance, 4);
  assert.ok(S.family.expecting.posthumous);
  S.t += DAY * 30;
  g.familyDaily(today(g));
  assert.equal(S.family.expecting, null);
  assert.equal(S.family.children.length, 0, 'not your child');
  const sib = S.npcs[S.family.siblings.at(-1)];
  assert.ok(sib.sibling, 'your brother or sister');
  assert.match(sib.title, /^Your (brother|sister)$/);
  assert.ok(S.journal.some((j) => /will never know Mira Vell/.test(j.text || j)));
  assert.ok(oldSpouse.parentOf);
});
