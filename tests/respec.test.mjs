// The Codex of Unmaking: every racial and job level goes back to be chosen again; the character level stays
// (rpg/character.unmakeLevels, Game.unmake).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { CLASSES } = await import('../js/data/classes.js');
const SOC = await import('../js/sim/society.js');

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'goblin', cls: 'thief', attrs: { str: 10, dex: 14, con: 12, int: 12, wis: 10, cha: 10 }, look: {}, origin: 'road', ...cfg });
  g.mode = 'explore';
  return g;
}
// Level a character up to n by experience, choosing classes in turn from the list.
function levelTo(c, n, picks) {
  let i = 0;
  while (CH.totalLevel(c) < n) {
    CH.gainXP(c, CH.xpToNext(CH.totalLevel(c) + c.pendingLevels));
    const id = picks[i++ % picks.length];
    if (!CH.addClassLevel(c, id)) throw new Error(`could not take ${id}`);
  }
}

test('unmaking: every class level goes, the character level waits to be chosen again, and nothing else is lost', () => {
  const g = makeGame();
  const c = g.S.player;
  levelTo(c, 9, ['thief', 'fighter']);
  const racial = Object.keys(CLASSES).find((k) => CLASSES[k].racial && CH.classStatus(c, k).ok);
  if (racial) { CH.gainXP(c, CH.xpToNext(9)); CH.addClassLevel(c, racial); }
  const L = CH.totalLevel(c), pts = c.attrPoints, attrs = { ...c.attrs }, xp = c.xp;
  c.learned = ['magic_arrow']; c.skills.lockpicking = 30;
  assert.ok(L >= 9);
  assert.ok(Object.values(c.grow).some((v) => v > 0), 'the classes grew some attributes');
  const n = CH.unmakeLevels(c);
  assert.equal(n, L);
  assert.equal(CH.totalLevel(c), 0);
  assert.deepEqual(c.classes, {});
  assert.equal(c.pendingLevels, L, 'every level waits to be chosen');
  assert.equal(CH.totalLevel(c) + c.pendingLevels, L, 'the character level is unchanged');
  assert.ok(Object.values(c.grow).every((v) => v === 0), 'the growth the classes gave is gone');
  assert.deepEqual(c.attrs, attrs); assert.equal(c.attrPoints, pts); assert.equal(c.xp, xp);
  assert.deepEqual(c.learned, ['magic_arrow']); assert.equal(c.skills.lockpicking, 30);
  assert.ok(c.hp >= 1 && c.hp <= CH.derived(c).maxHp);
  // choose them all again, differently: no attribute points paid twice
  for (let i = 0; i < L; i++) assert.ok(CH.addClassLevel(c, i % 2 ? 'fighter' : 'cleric'));
  assert.equal(CH.totalLevel(c), L);
  assert.equal(c.pendingLevels, 0);
  assert.equal(c.attrPoints, pts, 'levels chosen again do not pay attribute points twice');
  assert.ok(c.classes.cleric > 0 && !c.classes.thief);
  // a new level past the old peak pays as usual
  while (CH.totalLevel(c) % 4 !== 3) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, 'fighter'); }
  const before = c.attrPoints;
  CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, 'fighter');
  assert.equal(c.attrPoints, before + 1);
});

// Attribute points come with the level when it is earned, not when its class is chosen: they can be spent while
// levels still wait (after a long fight, or the Codex of Unmaking), and choosing the classes later pays nothing more.
test('attribute points come with the level: spend them while levels still wait to be chosen', () => {
  const g = makeGame(), c = g.S.player;
  assert.equal(CH.totalLevel(c), 1);
  const pts = c.attrPoints;
  while (CH.totalLevel(c) + c.pendingLevels < 12) CH.gainXP(c, CH.xpToNext(CH.totalLevel(c) + c.pendingLevels));
  assert.equal(c.pendingLevels, 11, 'no class chosen yet');
  assert.equal(c.attrPoints, pts + 3, 'levels 4, 8 and 12 have paid already');
  const str = c.attrs.str;
  assert.ok(CH.spendAttr(c, 'str'));
  assert.equal(c.attrs.str, str + 1);
  while (c.pendingLevels) assert.ok(CH.addClassLevel(c, 'fighter'));
  assert.equal(c.attrPoints, pts + 2, 'choosing the classes pays nothing more');
  // the Codex: levels earned and not yet chosen when it was read are paid for, and choosing them all again pays nothing
  CH.gainXP(c, CH.xpToNext(12) + CH.xpToNext(13) + CH.xpToNext(14) + CH.xpToNext(15));
  assert.equal(c.attrPoints, pts + 3, 'level 16, still waiting to be chosen');
  CH.unmakeLevels(c);
  assert.equal(c.pendingLevels, 16);
  while (c.pendingLevels) assert.ok(CH.addClassLevel(c, 'fighter'));
  assert.equal(c.attrPoints, pts + 3);
  // an older save, paid as classes were chosen: its waiting levels pay theirs when it is loaded (game.js loadState)
  const old = { ...c, classes: { fighter: 2 }, pendingLevels: 3, peak: 2, attrPoints: 0 };
  delete old.paid;
  CH.payAttrPoints(old);
  assert.equal(old.attrPoints, 1, 'level 4');
  assert.equal(old.paid, 5);
  CH.payAttrPoints(old);
  assert.equal(old.attrPoints, 1, 'once only');
});

test('the Codex of Unmaking: sold by the Magicians\' Guild, read to yourself or your party, used up', () => {
  assert.ok(ITEMS.codex_unmaking?.respec && ITEMS.codex_unmaking.type === 'book');
  assert.ok(SOC.SHOPS.magic.items.includes('codex_unmaking'));
  const g = makeGame();
  const S = g.S, c = S.player;
  levelTo(c, 5, ['thief']);
  assert.match(g.unmake(c), /no Codex/);
  CH.invAdd(S.inv, 'codex_unmaking', 2);
  const t0 = S.t;
  assert.equal(g.readBook('codex_unmaking', c), null);
  assert.equal(CH.totalLevel(c), 0); assert.equal(c.pendingLevels, 5);
  assert.equal(CH.invCount(S.inv, 'codex_unmaking'), 1, 'the Codex crumbles');
  assert.ok(S.t > t0);
  assert.match(g.unmake(c), /no levels/, 'nothing left to unmake');
  assert.equal(CH.invCount(S.inv, 'codex_unmaking'), 1);
});

test('a follower away from you cannot be read to; one in your party or at your home can', () => {
  const g = makeGame();
  const S = g.S;
  const f = CH.newCharacter({ name: 'Ruth', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 10, con: 12, int: 10, wis: 10, cha: 10 } });
  levelTo(f, 4, ['fighter']);
  S.companions[f.id] = f; (S.made ||= {})[f.id] = { method: 'guild', types: [] };
  CH.invAdd(S.inv, 'codex_unmaking', 2);
  assert.match(g.unmake(f), /not with you/);
  assert.equal(CH.invCount(S.inv, 'codex_unmaking'), 2, 'nothing used');
  // at your own house
  const bid = Object.keys(g.world.plan.buildings).find((id) => g.world.plan.buildings[id].kind === 'home');
  S.house = bid;
  const b = g.world.plan.buildings[bid];
  g.buildingAt = () => bid;
  assert.equal(g.unmake(f), null);
  assert.equal(CH.totalLevel(f), 0); assert.equal(f.pendingLevels, 4);
  // in the party, anywhere
  g.buildingAt = () => null;
  const h = CH.newCharacter({ name: 'Ilse', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 14, cha: 10 } });
  S.companions[h.id] = h; S.party.push(h.id);
  assert.equal(g.unmake(h), null);
  assert.equal(CH.invCount(S.inv, 'codex_unmaking'), 0);
});
