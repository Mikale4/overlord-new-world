// World Savior's bone-chained coffer (sim/savior.js): three chain sites of level-90 guardians on the Katze Plains,
// then the level-90 Chain-Warden (the owner's rule: everyone there is 90), before the coffer that holds the club will open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OLD } from './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { Entities } = await import('../js/game/entities.js');
const { LOCATIONS } = await import('../js/sim/quests.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { WORLD_CHESTS, sealState } = await import('../js/data/treasure.js');
const { heightAt, restY } = await import('../js/world/geo.js');
const { B } = await import('../js/data/blocks.js');
const { questTargets } = await import('../js/ui/minimap.js');
const SAV = await import('../js/sim/savior.js');
const CH = await import('../js/rpg/character.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { CLASSES } = await import('../js/data/classes.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = []; g.choices = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), choice: (t) => g.choices.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road' });
  return g;
}
const C = SAV.COFFER, Y = restY(C.x, C.z), KEY = `${C.x},${Y},${C.z}`; // where the coffer stands (world/geo.js restY)
const coffer = WORLD_CHESTS.find((c) => c.id === 'katze_coffer');
const touch = (g) => g.openChest({ x: C.x, y: Y, z: C.z }, { loot: 'tc_katze_coffer' });

test('the coffer is sealed until the Chain-Warden falls; Soul Eaters no longer open it', () => {
  assert.ok(coffer.always.includes('world_savior') && coffer.x === C.x && coffer.z === C.z);
  assert.deepEqual(coffer.seal.flag, 'savior.free');
  assert.equal(coffer.lock, 3, 'and once the seal is gone, it is still a hard lock');
  assert.equal(sealState({ flags: {}, slain: { soul_eater: 9 } }, coffer.seal).open, false);
  assert.equal(sealState({ flags: { 'savior.chains': 1 } }, coffer.seal).open, false);
  assert.equal(sealState({ flags: { 'savior.free': 1 } }, coffer.seal).open, true);
});

test('the guardians are all level 90, hold their ground, and never come back', () => {
  const sites = Object.keys(LOCATIONS).filter((l) => l.startsWith('savior_'));
  assert.deepEqual(sites.sort(), ['savior_east', 'savior_south', 'savior_warden', 'savior_west']);
  for (const lid of sites) {
    const L = LOCATIONS[lid];
    assert.equal(L.respawn, 0, lid); assert.equal(L.hostile, false, lid);
    assert.equal(L.flagNeed, lid === 'savior_warden' ? 'savior.chains' : 'savior.found', lid);
    assert.ok(MONSTERS[L.boss].lvl >= 80 && MONSTERS[L.boss].tags.includes('boss'), lid);
    for (const g of L.groups) for (const [mid, , lv] of g) assert.equal(lv || MONSTERS[mid].lvl, 90, `${lid}: ${mid}`);
  }
  assert.equal(MONSTERS[LOCATIONS.savior_warden.boss].lvl, 90);
  for (const lid of SAV.CHAINS) assert.ok(LOCATIONS[lid].groups.length === 2, `${lid}: a guard, then its holder`);
});

test('breaking the chains, in any order, raises the warden; the warden frees the coffer; a page comes with each', () => {
  const S = { flags: { 'savior.found': 1 } };
  const apply = (lid) => { const r = SAV.onCleared(S, lid); for (const f of r.flags) S.flags[f] = 1; return r; };
  assert.equal(SAV.stage(S), 'chains');
  assert.match(SAV.progressText(S), /^0\/3 chains broken/);
  const far = SAV.targets(S, SAV.SITES.savior_east.x, SAV.SITES.savior_east.z);
  assert.equal(far.length, 3); assert.match(far[0].what, /Tallykeeper/, 'nearest first');
  let r = apply('savior_east');
  assert.match(r.lines[0], /east chain shatters/); assert.match(r.lines[1], /Two chains still hold/);
  r = apply('savior_west');
  assert.match(r.lines[1], /One chain still holds: the Elder Soul Eater/);
  assert.equal(SAV.stage(S), 'chains');
  r = apply('savior_south');
  assert.ok(r.flags.includes('savior.chains')); assert.equal(SAV.stage(S), 'warden');
  assert.deepEqual(SAV.targets(S).map((t) => [t.x, t.z]), [[SAV.WARDEN.x, SAV.WARDEN.z]]);
  assert.deepEqual(SAV.pagesFound(S), [0, 1, 2]);
  r = apply('savior_warden');
  assert.deepEqual(r.flags, ['savior.free']); assert.equal(SAV.stage(S), 'free');
  assert.deepEqual(SAV.pagesFound(S), [0, 1, 2, 3]);
  for (const p of SAV.PAGES) assert.ok(SAV.questDesc(S).includes(p));
  assert.equal(SAV.progressText(S), 'Open the coffer');
});

test('the chain sites stand on the Plains, and their chains and stakes are drawn while they hold', () => {
  const plan = new World({}).plan;
  for (const s of Object.values(SAV.SITES)) {
    const a = plan.meta.savior[s.key], gate = plan.meta.savior[s.key + 'Gate'];
    assert.deepEqual([a.x, a.z], [s.x, s.z]); assert.ok(gate, s.key);
    const st = plan.find((x) => x.id === 'savior_' + s.key);
    const draw = (flags) => { const m = new Map(); st.paint({ set: (x, y, z, v) => m.set(`${x},${y},${z}`, v), get: () => 0 }, flags); return m; };
    const holding = draw({}), broken = draw({ ['savior.' + s.key]: 1 });
    const has = (m, b) => [...m.values()].includes(b);
    assert.ok(has(holding, B.IRON_BARS) && !has(broken, B.IRON_BARS), `${s.key}: the stake's shackle goes with its chain`);
    assert.ok(has(broken, B.ASH), s.key);
    assert.ok([...holding.values()].filter((v) => v === B.BONE).length > [...broken.values()].filter((v) => v === B.BONE).length + 20, `${s.key}: the bone chain runs to the coffer`);
  }
  assert.ok(plan.meta.savior.warden);
});

test('the sites appear only once the coffer is found, and hold their ground until challenged', () => {
  const g = makeGame();
  const P = g.player.body.pos; P.x = SAV.SITES.savior_west.x; P.z = SAV.SITES.savior_west.z;
  const E = Object.create(Entities.prototype);
  Object.assign(E, { g, packs: [], addPack(o) { this.packs.push(o); }, removePack(p) { this.packs.splice(this.packs.indexOf(p), 1); } });
  const mine = () => E.packs.filter((p) => p.loc?.startsWith('savior_'));
  E.syncLocations();
  assert.equal(mine().length, 0, 'nothing out there before you have seen the chains');
  g.S.flags['savior.found'] = 1;
  E.syncLocations();
  const west = mine().filter((p) => p.loc === 'savior_west');
  // one group, the Hollow Marshal and all seven fog knights (#365: the level-90 sites are fought as one)
  assert.equal(west.length, 1);
  assert.equal(west[0].members.length, 8);
  assert.equal(west[0].members[0][0], 'hollow_marshal');
  assert.ok(west.every((p) => p.hostile === false));
  assert.ok(west.some((p) => p.members.some(([mid, lv]) => mid === 'hollow_marshal' && lv === 90)));
  assert.ok(west.every((p) => p.members.every(([, lv]) => lv === 90)), 'the escorts too');
  assert.ok(!mine().some((p) => p.loc === 'savior_warden'), 'the warden waits for the chains');
  g.S.flags['savior.chains'] = 1;
  P.x = SAV.WARDEN.x; P.z = SAV.WARDEN.z;
  E.syncLocations();
  assert.ok(mine().some((p) => p.loc === 'savior_warden' && p.members.some(([mid]) => mid === 'chain_warden')));
  g.S.cleared.savior_warden = g.S.t;
  E.syncLocations();
  assert.ok(!mine().some((p) => p.loc === 'savior_warden'), 'beaten for good');
});

test('in the game: the coffer starts the quest, each site breaks a chain, and the club is yours once it is out', () => {
  const g = makeGame();
  touch(g);
  assert.equal(g.S.flags['savior.found'], 1);
  assert.ok(!g.S.chests?.[KEY], 'still shut');
  assert.match(g.choices[0], /three chains of bone|Three chains of bone/i);
  const q = g.S.quests.find((x) => x.saga === 'savior');
  assert.ok(q, 'the quest is in your book');
  assert.match(q.note, /0\/3 chains broken/);
  assert.match(questTargets(g).find((t) => t.q === q || /chain/i.test(t.what || ''))?.what || '', /chain/i, 'and on the map');
  touch(g);
  assert.match(g.choices[1], /still held shut/);
  for (const lid of SAV.CHAINS) g.locationCleared(lid);
  assert.equal(g.S.flags['savior.chains'], 1);
  touch(g);
  assert.ok(!g.S.chests?.[KEY], 'the warden keeps it');
  assert.match(g.choices[2], /stands between you and the lid/);
  g.locationCleared('savior_warden');
  assert.equal(g.S.flags['savior.free'], 1);
  assert.ok(g.S.journal.some((j) => /Chain-Warden comes apart/.test(j.text || j)));
  touch(g);
  const ch = g.S.chests[KEY];
  assert.ok(ch && ch.items.some((it) => it.id === 'world_savior'));
  assert.equal(ch.lock, 3, 'its lock is still to be picked or forced');
  g.syncSavior();
  assert.ok(!g.S.flags['savior.taken'], 'not yours while it is still locked inside');
  delete ch.lock; ch.items = [];
  g.syncSavior();
  assert.equal(g.S.flags['savior.taken'], 1);
  assert.ok(!g.S.quests.some((x) => x.saga === 'savior') && g.S.questsDone.includes('savior'));
});

test('a save that opened the coffer under the old rules, with the club still in it, finds it chained', () => {
  const g = makeGame();
  g.S.chests = { [KEY]: { items: [{ id: 'world_savior', n: 1 }], coin: 0 } };
  touch(g);
  assert.equal(g.S.flags['savior.found'], 1, 'it starts the chains, not the chest screen');
  assert.equal(g.choices.length, 1);
});

test('a level-60 party of five cannot take the first site; a level-90 one can', OLD, () => {
  const flat = () => ({ w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) });
  const tier = (l) => (l < 50 ? 'orichalcum' : 'adamantite');
  const ORDER = {
    fighter: ['fighter', 'warrior', 'knight', 'berserker', 'swordmaster', 'dark_knight', 'samurai', 'monk', 'thief', 'ninja', 'sword_saint'],
    cleric: ['cleric', 'priest', 'paladin', 'fighter', 'warrior', 'knight', 'monk', 'berserker', 'swordmaster', 'samurai'],
  };
  function member(kind, L) {
    const cleric = kind === 'cleric';
    const c = CH.newCharacter({ name: kind, race: 'human', cls: kind, attrs: cleric ? { str: 12, dex: 10, con: 14, int: 10, wis: 16, cha: 10 } : { str: 16, dex: 12, con: 14, int: 10, wis: 10, cha: 8 } });
    let left = L - 1;
    for (const k of ORDER[kind]) { let n = Math.min((CLASSES[k].max || 15) - (c.classes[k] || 0), left); while (n-- > 0) { c.pendingLevels = 1; CH.addClassLevel(c, k); left--; } if (!left) break; }
    c.attrs[cleric ? 'wis' : 'str'] += c.attrPoints; c.attrPoints = 0;
    for (const k of Object.keys(c.equip)) c.equip[k] = null;
    Object.assign(c.equip, cleric ? { main: 'mace_' + tier(L), body: 'chainmail_' + tier(L), off: 'mithril_shield', acc1: 'holy_symbol' } : { main: 'longsword_' + tier(L), body: 'fullplate_' + tier(L), off: 'mithril_shield' });
    return c;
  }
  // the party the guardians were tuned against: three fighters and two clerics in the best shop gear, four potions
  const fight = (L, seed) => {
    const allies = ['fighter', 'cleric', 'fighter', 'fighter', 'cleric'].map((k, i) => { const u = unitFromChar(member(k, L), 'ally'); u.x = 2; u.z = 1 + i * 2; return u; });
    const enemies = LOCATIONS.savior_west.groups[0].flatMap(([mid, n]) => Array.from({ length: n }, () => unitFromMonster(mid, 'enemy')));
    enemies.forEach((e, i) => { e.x = 10; e.z = 2 + i * 2; });
    const b = new Battle({ grid: flat(), seed, allies, enemies, inv: [{ id: 'potion_greater', n: 4 }] });
    let n = 0; while (b.state === 'active' && n++ < 900) { const u = b.next(); if (!u) break; b.runAI(u); b.events.length = 0; }
    return b.state === 'won' || enemies.every((e) => !e.alive);
  };
  for (const seed of [1, 2]) assert.equal(fight(60, seed), false, `level 60, seed ${seed}`);
  assert.ok([1, 2].some((seed) => fight(90, seed)), 'level 90 wins at least sometimes');
});
