// The Codex of Unmaking: every racial and job level goes back to be chosen again; the character level stays
// (rpg/character.unmakeLevels, Game.unmake).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OLD, OVERHAUL } from './when.mjs';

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
  assert.ok(OVERHAUL ? c.classes.jb_cleric > 0 && !c.classes.jb_thief : c.classes.cleric > 0 && !c.classes.thief);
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
  assert.equal(c.attrPoints, pts + 4, 'and the point spent on Strength comes back to be spent again');
  while (c.pendingLevels) assert.ok(CH.addClassLevel(c, 'fighter'));
  assert.equal(c.attrPoints, pts + 4);
  // an older save, paid as classes were chosen: its waiting levels pay theirs when it is loaded (game.js loadState)
  const old = { ...c, classes: { fighter: 2 }, pendingLevels: 3, peak: 2, attrPoints: 0 };
  delete old.paid;
  CH.payAttrPoints(old);
  assert.equal(old.attrPoints, 1, 'level 4');
  assert.equal(old.paid, 5);
  CH.payAttrPoints(old);
  assert.equal(old.attrPoints, 1, 'once only');
});

// The Codex gives back every attribute point spent: the attributes go back to what the character began with, and the
// points wait to be spent again. An older save kept no record of that: for the player it is worked out.
test('the Codex gives back spent attribute points, to be spent again', () => {
  const g = makeGame(), c = g.S.player, born = { ...c.born };
  assert.deepEqual(born, c.attrs, 'what it began with is kept');
  levelTo(c, 12, ['thief', 'fighter']);
  assert.equal(c.attrPoints, 3);
  CH.spendAttr(c, 'dex'); CH.spendAttr(c, 'dex'); CH.spendAttr(c, 'con');
  assert.equal(c.attrs.dex, born.dex + 2);
  CH.invAdd(g.S.inv, 'codex_unmaking', 1);
  assert.equal(g.unmake(c), null);
  assert.deepEqual(c.attrs, born, 'back to what it began with');
  assert.equal(c.attrPoints, 3, 'every point to spend again');
  assert.ok(g.S.journal.some((j) => /3 attribute points to spend again/.test(j.text)));
  // spent again and the levels chosen again: nothing is paid twice
  CH.spendAttr(c, 'str'); CH.spendAttr(c, 'str'); CH.spendAttr(c, 'str');
  while (c.pendingLevels) CH.addClassLevel(c, 'fighter');
  assert.equal(c.attrPoints, 0);
  assert.equal(c.attrs.str, born.str + 3);
  // a new race moves what it began with too: the points spent are still the points spent
  CH.changeRace(c, 'human');
  assert.equal(CH.refundAttrs(c), 3);
  assert.deepEqual(c.attrs, c.born);
  // an older save: the player's level 51, 12 points spent (11 in Wisdom, 1 in Constitution), nothing recorded
  const old = CH.newCharacter({ race: 'human', cls: 'cleric', isPlayer: true, attrs: { str: 8, dex: 10, con: 12, int: 8, wis: 16, cha: 12 } });
  const start = { ...old.attrs };
  delete old.born;
  old.attrs.wis += 11; old.attrs.con += 1; old.peak = 51; old.paid = 51; old.attrPoints = 0;
  assert.equal(CH.refundAttrs(old, true), 12);
  assert.equal(old.attrPoints, 12);
  // what creation could not have given (above 16) comes back first, all 11 from Wisdom; the last is a guess, from
  // whatever is highest then (Wisdom again), so all twelve come off and no more
  assert.equal(old.attrs.wis, start.wis - 1);
  assert.equal(old.attrs.con, start.con + 1);
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sum(old.attrs), sum(start));
  // without guess, nothing recorded means nothing back
  const f = CH.newCharacter({ race: 'human', cls: 'fighter' });
  delete f.born; f.attrs.str += 2;
  assert.equal(CH.refundAttrs(f, false), 0);
  assert.equal(f.attrs.str, CH.newCharacter({ race: 'human', cls: 'fighter' }).attrs.str + 2);
});

// Anyone who reads the Codex gets their points back, not only the player: a follower from an older save (Clementine,
// level 54, all 13 of her points in Dexterity) began at 10 in everything plus her race's own, so what is above that
// was spent.
test('the Codex gives followers their spent attribute points back too, even from an older save', () => {
  const g = makeGame(), S = g.S;
  const clem = CH.newCharacter({ id: 'clem', name: 'Clementine', race: 'human', sex: 'f', cls: 'thief' });
  const start = { ...clem.attrs };
  delete clem.born; // joined before what anyone began with was kept
  while (CH.totalLevel(clem) + clem.pendingLevels < 54) CH.gainXP(clem, CH.xpToNext(CH.totalLevel(clem) + clem.pendingLevels));
  while (clem.pendingLevels) CH.addClassLevel(clem, 'fighter');
  const pts = clem.attrPoints; // a point every fourth level: 13 or so (experience can carry a level past 54)
  assert.equal(pts, Math.floor((CH.totalLevel(clem)) / 4));
  while (clem.attrPoints) CH.spendAttr(clem, 'dex');
  assert.equal(clem.attrs.dex, start.dex + pts);
  S.companions.clem = clem; S.party.push('clem');
  CH.invAdd(S.inv, 'codex_unmaking', 1);
  assert.equal(g.unmake(clem), null);
  assert.deepEqual(clem.attrs, start, 'back to what she began with');
  assert.equal(clem.attrPoints, pts);
  assert.ok(S.journal.some((j) => new RegExp(`Clementine read the Codex.*${pts} attribute points to spend again`).test(j.text)));
  // a follower who never spent any gets none, and keeps what she has
  const f = CH.newCharacter({ race: 'elf', cls: 'ranger' });
  delete f.born; f.peak = f.paid = 12; f.attrPoints = 3;
  const was = { ...f.attrs };
  assert.equal(CH.refundAttrs(f, true), 0);
  assert.deepEqual(f.attrs, was);
  // one who read it before this (still choosing her levels again, her points still spent) gets them back on loading
  const old = CH.newCharacter({ id: 'old', name: 'Old Hand', race: 'human', sex: 'f', cls: 'fighter' });
  delete old.born;
  while (CH.totalLevel(old) + old.pendingLevels < 20) CH.gainXP(old, CH.xpToNext(CH.totalLevel(old) + old.pendingLevels));
  while (old.pendingLevels) CH.addClassLevel(old, 'fighter');
  const opts = old.attrPoints;
  assert.ok(opts >= 5);
  for (let i = 0; old.attrPoints; i++) CH.spendAttr(old, i % 2 ? 'con' : 'str');
  CH.unmakeLevels(old); // as the Codex was before: nothing back
  assert.equal(old.attrPoints, 0);
  delete old.born;
  S.companions.old = old;
  g.loadState(S);
  assert.equal(old.attrPoints, opts, 'given back once, on loading');
  assert.ok(S.journal.some((j) => new RegExp(`Old Hand read gives back the ${opts} attribute points`).test(j.text)));
  g.loadState(S);
  assert.equal(old.attrPoints, opts, 'and only once');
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

// The Codex of Rebirth (this game's own; Game.rebirth): the race unwritten with every level, born again as the race
// the reader chooses, everything chosen again.
test('the Codex of Rebirth: born again as another race, every level to choose again', OLD, async () => {
  const { RACES } = await import('../js/data/races.js');
  const g = makeGame(), S = g.S, c = S.player; // a goblin thief
  levelTo(c, 6, ['thief', 'goblin_kin', 'fighter']);
  CH.spendAttr(c, 'dex');
  const born = { ...c.born }, L = CH.totalLevel(c), t0 = S.t;
  assert.ok(c.classes.goblin_kin, 'a goblin\'s racial levels taken');
  assert.match(g.rebirth(c, 'vampire'), /no Codex of Rebirth/);
  CH.invAdd(S.inv, 'codex_rebirth', 1);
  assert.match(g.rebirth(c, 'goblin'), /already goblin/);
  assert.match(g.rebirth(c, 'nothing'), /Choose a race/);
  assert.equal(CH.invCount(S.inv, 'codex_rebirth'), 1, 'nothing used');
  assert.equal(g.readBook('codex_rebirth', c, 'vampire'), null);
  assert.equal(c.race, 'vampire');
  assert.equal(CH.totalLevel(c), 0);
  assert.equal(c.pendingLevels, L, 'every level, racial and job alike, to choose again');
  assert.deepEqual(c.classes, {});
  for (const a of Object.keys(born)) assert.equal(c.attrs[a], born[a] + (RACES.vampire.attr[a] || 0) - (RACES.goblin.attr[a] || 0), `${a}: the new race's own, the point spent given back`);
  assert.equal(c.attrPoints, 1, 'the point spent, to spend again');
  assert.equal(CH.invCount(S.inv, 'codex_rebirth'), 0, 'the Codex crumbles');
  assert.ok(S.t > t0);
  assert.ok(S.journal.some((j) => /Codex of Rebirth: once goblin, you are born again a vampire/.test(j.text)));
  assert.ok(CH.levelChoices(c, {}).some((x) => x.id === 'vampire'), 'a vampire\'s racial class to choose now');
  assert.ok(!CH.levelChoices(c, {}).some((x) => x.id === 'goblin_kin'), 'no more a goblin\'s');
  while (c.pendingLevels) CH.addClassLevel(c, c.pendingLevels % 2 ? 'vampire' : 'thief');
  assert.equal(CH.totalLevel(c), L);
  // those the story made as they are, and beasts, stay as they are
  const k = CH.newCharacter({ name: 'Nemu', race: 'human', cls: 'fighter' });
  k.canon = true; S.companions[k.id] = k; S.party.push(k.id);
  CH.invAdd(S.inv, 'codex_rebirth', 1);
  assert.match(g.rebirth(k, 'elf'), /as the story made them/);
  k.canon = false; k.monster = 'wolf';
  assert.match(g.rebirth(k, 'elf'), /not of a playable race/);
  // a follower in the party: born again, and the person in the world with them
  k.monster = undefined;
  S.npcs[k.id] = { id: k.id, name: k.name, race: 'human', alive: true, inParty: true };
  assert.equal(g.rebirth(k, 'elf'), null);
  assert.equal(k.race, 'elf');
  assert.equal(S.npcs[k.id].race, 'elf');
  // where it is found: sold beside the Codex of Unmaking at the Magician Guild
  assert.ok(SOC.SHOPS.magic.items.includes('codex_rebirth'));
  assert.ok(ITEMS.codex_rebirth.rebirth && ITEMS.codex_rebirth.type === 'book');
});

// ---------------- The Page of Unmaking (the owner's request): the latest level of one class ----------------
const choose = (id, options) => options[0];
function treeTo(c, plan) { for (const [k, n] of plan) { CH.teach?.(c, k); (c.taught ||= {})[k] = 1; for (let i = 0; i < n; i++) { c.pendingLevels = (c.pendingLevels || 0) + 1; assert.ok(CH.addClassLevel(c, k, false, choose), k); } } }

test('the Page of Unmaking: the latest level of one class goes back, with what it taught, and nothing else changes', { skip: !OVERHAUL }, () => {
  const c = makeGame({ cls: 'jb_ranger' }).S.player;
  treeTo(c, [['jb_ranger', 9 - (c.classes.jb_ranger || 0)], ['jb_thief', 4]]);
  const L = CH.totalLevel(c), seven = structuredClone(c), xp = c.xp, pts = c.attrPoints, attrs = { ...c.attrs };
  const r = CH.unmakeOne(c, 'jb_ranger');
  assert.equal(r.level, 9);
  assert.equal(c.classes.jb_ranger, 8);
  assert.equal(c.classes.jb_thief, 4, 'the other class is as it was');
  assert.equal(c.pendingLevels, 1);
  assert.equal(CH.totalLevel(c) + c.pendingLevels, L, 'the character level is the same');
  assert.ok(r.lost.length, 'level 9 taught something, and it is gone');
  for (const x of r.lost) assert.ok(!CH.knownAbilities(c).includes(x));
  assert.deepEqual([c.xp, c.attrPoints, c.attrs], [xp, pts, attrs]);
  // the same level taken again, chosen the same way, is the same character
  assert.ok(CH.addClassLevel(c, 'jb_ranger', false, choose));
  assert.deepEqual(CH.knownAbilities(c).sort(), CH.knownAbilities(seven).sort());
  for (const [a, g] of Object.entries(seven.grow)) assert.ok(Math.abs(g - c.grow[a]) < 1e-6, a);
  assert.equal(c.attrPoints, pts, 'no attribute point is paid twice');
  // or it goes into another class
  CH.unmakeOne(c, 'jb_ranger');
  assert.ok(CH.addClassLevel(c, 'jb_thief', false, choose));
  assert.equal(c.classes.jb_thief, 5);
});

test('the Page of Unmaking: every class level can be taken back one by one, whoever it is, until none is left', { skip: !OVERHAUL }, () => {
  const c = makeGame({ race: 'dragonoid', cls: 'jb_ranger' }).S.player;
  const adv = Object.keys(CLASSES).find((k) => CLASSES[k].tree?.up === 'jb_ranger'), wake = Object.keys(CLASSES).find((k) => CLASSES[k].tree?.up === adv);
  const rb = 'rb_dragonoid', ra = 'ra_wyrmling', rw = Object.keys(CLASSES).find((k) => CLASSES[k].tree?.up === ra);
  for (const k of [rb, ra, rw]) assert.ok(CLASSES[k], k);
  treeTo(c, [['jb_ranger', 15 - (c.classes.jb_ranger || 0)], [rb, 15 - (c.classes[rb] || 0)], [adv, 10], [wake, 5], [ra, 10], [rw, 5]]);
  const L = CH.totalLevel(c);
  // what another class is built on stays while that class is held
  for (const [low, high] of [['jb_ranger', adv], [adv, wake], [rb, ra], [ra, rw]]) {
    assert.match(CH.unmakeBar(c, low), new RegExp(CH.className(high, c)), `${low} holds up ${high}`);
    assert.equal(CH.unmakeOne(c, low), null);
  }
  assert.equal(CH.totalLevel(c), L, 'nothing taken');
  for (let i = 0; i < L; i++) {
    const k = Object.keys(c.classes).reverse().find((x) => !CH.unmakeBar(c, x));
    assert.ok(k, 'there is always one that can go');
    assert.ok(CH.unmakeOne(c, k));
  }
  assert.equal(CH.totalLevel(c), 0);
  assert.equal(c.pendingLevels, L);
  assert.deepEqual([c.classes, c.rolls, c.picked], [{}, {}, {}]);
  for (const a of CH.ATTRS) assert.ok(Math.abs(c.grow[a]) < 1e-4, `${a} ${c.grow[a]}`);
  assert.ok(CH.classStatus(c, adv).reqs.every((r) => !r.mentor || r.ok), 'no mentor is asked for a class twice');
});

test('the Page of Unmaking: sold by the Magicians\' Guild, one page a level, kept when it cannot be done', { skip: !OVERHAUL }, () => {
  assert.ok(ITEMS.page_unmaking?.unlevel && ITEMS.page_unmaking.type === 'book');
  assert.ok(SOC.SHOPS.magic.items.includes('page_unmaking'));
  assert.ok(ITEMS.page_unmaking.value < ITEMS.codex_unmaking.value);
  const g = makeGame({ cls: 'jb_ranger' }), S = g.S, c = S.player;
  treeTo(c, [['jb_ranger', 5]]);
  const n = c.classes.jb_ranger;
  assert.equal(g.readBook('page_unmaking', c, 'jb_ranger'), 'You have no Page of Unmaking.');
  CH.invAdd(S.inv, 'page_unmaking', 2);
  assert.ok(g.readBook('page_unmaking', c, 'jb_thief'), 'no level in it');
  assert.equal(CH.invCount(S.inv, 'page_unmaking'), 2, 'nothing used');
  assert.equal(g.readBook('page_unmaking', c, 'jb_ranger'), null);
  assert.equal(CH.invCount(S.inv, 'page_unmaking'), 1);
  assert.deepEqual([c.classes.jb_ranger, c.pendingLevels], [n - 1, 1]);
  assert.match(S.journal.at(-1).text, /Page of Unmaking/);
});
