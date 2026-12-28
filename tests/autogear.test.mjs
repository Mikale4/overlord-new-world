// Auto-equip, auto-sell and auto-buy (rpg/autogear.js, game/game.js auto*): each character is rated on their own
// sheet by a profile; auto-equip puts on what raises it, never using one piece twice, leaves locked slots and skipped
// characters alone, and settles (a second run changes nothing); auto-sell keeps what the rules say to keep and never
// sells a locked piece; auto-buy stays inside the budget, buys only what beats the pack, and tops up the stores.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const AG = await import('../js/rpg/autogear.js');
const { ITEMS } = await import('../js/data/items.js');
const { RACES } = await import('../js/data/races.js');

const world = new World({});
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: () => {} }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 16, dex: 12, con: 14, int: 8, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  const c = g.S.player;
  while (CH.totalLevel(c) < 6) { c.pendingLevels++; CH.addClassLevel(c, 'fighter'); }
  return g;
}
// a companion in the party, of the class and attributes given
function addMate(g, id, cls, attrs, equip = {}) {
  const c = CH.newCharacter({ id, name: id[0].toUpperCase() + id.slice(1), race: 'human', sex: 'm', cls });
  while (CH.totalLevel(c) < 6) { CH.gainXP(c, CH.xpToNext(CH.totalLevel(c))); CH.addClassLevel(c, cls); }
  c.attrs = { ...c.attrs, ...attrs };
  for (const [s, it] of Object.entries(equip)) c.equip[s] = it;
  CH.restore(c);
  g.S.companions[id] = c;
  g.S.party.push(id);
  return c;
}
const countAll = (g, id) => CH.invCount(g.S.inv, id) + g.partyChars().reduce((s, c) => s + Object.values(c.equip).filter((x) => x === id).length, 0);
const GEAR = ['longsword_steel', 'greatsword_iron', 'chainmail_iron', 'iron_shield', 'longsword_steel~flaming2.keen4', 'banded_iron', 'ring_protection', 'studded_armor', 'gambeson'];

test('profiles: from classes, presets and your own weights', () => {
  const g = makeGame(), A = g.autoCfg();
  const mage = addMate(g, 'mage', 'mage', { int: 17 });
  const ranger = addMate(g, 'ranger', 'ranger', { dex: 17 }, { main: 'shortbow' });
  assert.equal(AG.autoProfile(mage), 'arcanist');
  assert.equal(AG.autoProfile(ranger), 'archer');
  for (const [k, P] of Object.entries(AG.PROFILES)) for (const sk of Object.keys(P.w)) assert.ok(AG.STATS[sk], `${k}: ${sk} is a measure`);
  AG.charCfg(A, mage).profile = 'tank';
  assert.equal(AG.weightsFor(A, mage).id, 'tank');
  AG.charCfg(A, mage).profile = 'custom';
  AG.charCfg(A, mage).w = { def: 5 };
  assert.equal(AG.weightsFor(A, mage).w.def, 5);
  assert.equal(AG.weightsFor(A, mage).w.atk, 0, 'unset weights are 0');
  const v = AG.statVector(g.S.player, CH.derived(g.S.player));
  for (const k of Object.keys(AG.STATS)) assert.ok(Number.isFinite(v[k]), `${k} is a number`);
});

test('auto-equip: upgrades from the pack, one piece in one place, and a second run changes nothing', () => {
  // whose cuts are a sword's (Iaijutsu, Tsuki): what a new character learns is rolled, so it is set here
  const arts = (c, a, b) => { c.rolls['jb_swordsman:s1'] = a; c.rolls['jb_swordsman:s3'] = b; };
  const g = makeGame(), S = g.S, c = S.player;
  arts(c, 'iaijutsu', 'tsuki');
  addMate(g, 'ranger', 'ranger', { str: 10, dex: 17 }, { main: 'shortbow', body: 'leather_armor' });
  for (const id of GEAR) { assert.ok(ITEMS[id], id); CH.invAdd(S.inv, id, 1); }
  // one whose cuts any blade can make takes the greatsword: both arms are behind it (#446)
  const h = makeGame(); arts(h.S.player, 'power_strike', 'kesa_giri');
  for (const id of GEAR) CH.invAdd(h.S.inv, id, 1);
  assert.equal(h.autoEquipPlan().rows.find((r) => r.c === h.S.player).to.main, 'greatsword_iron');
  const before = Object.fromEntries(GEAR.map((id) => [id, countAll(g, id)]));
  const plan = g.autoEquipPlan();
  const me = plan.rows.find((r) => r.c === c);
  assert.ok(me.after > me.before && me.changes.length, 'the fighter finds better');
  assert.equal(me.to.main, 'longsword_steel~flaming2.keen4', 'the combined sword is the best blade');
  const used = {};
  for (const r of plan.rows) for (const s of CH.SLOTS) if (r.to[s]) used[r.to[s]] = (used[r.to[s]] || 0) + 1;
  for (const [id, n] of Object.entries(used)) assert.ok(n <= countAll(g, id), `${id} used ${n} times, owned ${countAll(g, id)}`);
  const res = g.autoEquipApply(plan);
  assert.deepEqual(res.errs, []);
  for (const id of GEAR) assert.equal(countAll(g, id), before[id], `${id}: nothing lost or made`);
  assert.equal(S.companions.ranger.equip.main, 'shortbow', 'a dexterous ranger keeps the bow');
  const again = g.autoEquipPlan();
  assert.deepEqual(again.rows.map((r) => r.changes.length), again.rows.map(() => 0), 'settled');
});

test('auto-equip: locked slots, skipped characters, untrained gear, and sharing', () => {
  const g = makeGame(), S = g.S, c = S.player, A = g.autoCfg();
  const mate = addMate(g, 'brute', 'fighter', { str: 16 }, { main: 'longsword_crude' });
  CH.invAdd(S.inv, 'longsword_steel', 1); CH.invAdd(S.inv, 'banded_iron', 1);
  AG.charCfg(A, c).locked.main = true;
  let p = g.autoEquipPlan();
  assert.ok(!p.rows.find((r) => r.c === c).changes.some((x) => x.slot === 'main'), 'a locked slot is left alone');
  assert.equal(p.rows.find((r) => r.c === mate).to.main, 'longsword_steel', 'so the sword goes to the next in line');
  AG.charCfg(A, mate).skip = true;
  p = g.autoEquipPlan();
  assert.ok(!p.rows.some((r) => r.c === mate), 'a skipped character is not in the plan');
  AG.charCfg(A, mate).skip = false;
  AG.charCfg(A, c).locked = {};
  // a mage is not trained in banded mail: it is never offered unless allowed
  const mage = addMate(g, 'mage', 'mage', { int: 17 });
  p = AG.planEquip([mage], S.inv, A);
  assert.ok(!p.rows[0].changes.some((x) => x.to === 'banded_iron'), 'no untrained armour');
  // sharing: the sword one of them holds stays with them unless it suits someone else clearly better, whatever the order
  g.autoEquipApply(g.autoEquipPlan());
  A.equip.share = true;
  const has = [c, mate].find((x) => x.equip.main === 'longsword_steel');
  assert.ok(has, 'one of the two fighters has the sword');
  for (const order of [['brute', 'player'], ['player', 'brute']]) {
    A.order = order;
    p = g.autoEquipPlan();
    assert.equal(p.rows[0].c, order[0] === 'brute' ? mate : c, 'the order is kept');
    assert.equal(p.rows.find((r) => r.c === has).to.main, 'longsword_steel', 'being first in line takes nobody\'s sword');
  }
  assert.equal(countAll(g, 'longsword_steel'), 1);
});

test('sharing never takes a piece off someone and leaves the slot bare', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg(), a = addMate(g, 'first', 'fighter', { str: 16 }, { main: 'longsword_steel', body: 'banded_iron', cloak: 'feather_cloak', acc1: 'ring_protection' });
  const b = addMate(g, 'second', 'mage', { int: 17 }, { cloak: 'feather_cloak' });
  A.equip.minGain = 50; // (nothing is worth so much: all stay as they are)
  for (const r of AG.planEquip([a, b], S.inv, A, true).rows) { assert.deepEqual(r.changes, [], r.c.id); assert.equal(r.after, r.before); }
});

// ---- #420: a piece several could use goes to whoever's classes and skills it suits best ----
const TRADES = {
  knight: [['jb_knight', 'ja_defender', 'jw_aegis'], { con: 17, str: 16 }], duel: [['jb_swordsman', 'ja_duelist', 'jw_maestro'], { dex: 18, str: 15 }],
  gun: [['jb_ranger', 'ja_gunner', 'jw_gunslinger'], { dex: 18 }], thief: [['jb_thief', 'ja_assassin', 'jw_nightblade'], { dex: 18 }], axe: [['jb_warrior', 'ja_berserker', 'jw_wrathbringer'], { str: 18 }],
  mage: [['jb_arcane', 'ja_elemental', 'jw_archmage'], { int: 18 }], seer: [['jb_seer', 'ja_stargazer', 'jw_star_magician'], { int: 17 }], priest: [['jb_cleric', 'ja_priest', 'jw_saint'], { wis: 18 }],
  bard: [['jb_bard', 'ja_minstrel', 'jw_virtuoso'], { cha: 18 }], druid: [['jb_druid', 'ja_summoner', 'jw_worldcaller'], { wis: 18 }], red: [['jb_red', 'ja_magic_sword', 'jw_runeblade'], { int: 16, dex: 15 }],
};
function trade(id, equip = {}) {
  const [line, attrs] = TRADES[id];
  const c = CH.newCharacter({ fixedKit: true, id, name: id, sex: 'f', race: 'human', cls: line[0], attrs: { str: 12, dex: 12, con: 12, int: 12, wis: 12, cha: 12, ...attrs } });
  line.forEach((k, i) => { for (let n = 0; n < 40 && (c.classes[k] || 0) < [15, 10, 5][i]; n++) { c.pendingLevels = 1; CH.addClassLevel(c, k); } assert.equal(c.classes[k], [15, 10, 5][i], k); });
  c.equip = { ...equip };
  return c;
}
const orders = (l) => l.flatMap((x, i) => (l.length > 1 ? orders([...l.slice(0, i), ...l.slice(i + 1)]).map((r) => [x, ...r]) : [[x]]));
const kindOf = (id) => ITEMS[id]?.weapon?.kind || ITEMS[id]?.weapon?.vis;

test('best fit: each trade reads as what its skills are, whatever they chose along the way', () => {
  const want = { knight: 'tank', duel: 'striker', gun: 'archer', thief: 'rogue', axe: 'striker', mage: 'arcanist', seer: 'arcanist', priest: 'healer', bard: 'bard', druid: 'druid', red: 'striker' };
  for (let i = 0; i < 5; i++) for (const k of Object.keys(TRADES)) {
    const c = trade(k), p = AG.autoProfile(c);
    if (k === 'druid' && p === 'healer') { const { share } = AG.buildOf(c); assert.ok(share.heal > share.natk, 'a Druid who chose mostly healing is a healer'); continue; }
    if (k === 'red' && p === 'arcanist') { const { share } = AG.buildOf(c); assert.ok(share.matk > 2 * (share.atk || 0), 'a Magic Swordsman who chose nearly all spells is a caster'); continue; }
    assert.equal(p, want[k], k);
  }
});

test('best fit: one staff, one musket and one tower shield go to the mage, the gunner and the knight, in any order', () => {
  const A = AG.autoCfg({}), inv = ['archmage_staff', 'musket_orichalcum', 'aegis_dawn'].map((id) => ({ id, n: 1 }));
  for (const { id } of inv) assert.ok(ITEMS[id], id);
  for (const l of orders(['knight', 'gun', 'mage'])) {
    const p = AG.planEquip(l.map((k) => trade(k, k === 'knight' ? { main: 'longsword_steel' } : {})), inv, A, false), at = Object.fromEntries(p.rows.map((r) => [r.c.id, r.to]));
    assert.equal(at.mage.main, 'archmage_staff', l.join());
    assert.equal(at.gun.main, 'musket_orichalcum', l.join());
    assert.equal(at.knight.off, 'aegis_dawn', l.join());
  }
});

test('best fit: nobody is handed a weapon their own skills cannot use while there is one they can', () => {
  const inv = ['moonsilver_kris', 'imperial_gladius', 'musket_orichalcum', 'archmage_staff', 'lute_moonwood', 'greataxe_orichalcum', 'wasp'].map((id) => ({ id, n: 1 }));
  for (const { id } of inv) assert.ok(ITEMS[id], id);
  const only = (k) => { const e = AG.planEquip([trade(k)], inv, AG.autoCfg({}), false).rows[0].to; return kindOf(e.main); };
  assert.equal(only('gun'), 'musket', 'a gunslinger is not given a dagger and a rapier');
  assert.equal(only('bard'), 'lute');
  assert.equal(only('axe'), 'greataxe');
  assert.equal(only('mage'), 'staff');
});

test('best fit: the plan says who else wanted a piece, and what someone wears stays with them over a trifle', () => {
  const A = AG.autoCfg({}), two = [trade('mage'), trade('seer')], p = AG.planEquip(two, [{ id: 'white_stone', n: 1 }], A, false);
  const got = p.rows.find((r) => r.to.acc1 === 'white_stone'), ch = got.changes.find((x) => x.to === 'white_stone');
  assert.deepEqual(ch.over, two.filter((c) => c !== got.c));
  // both alike: whoever wears it keeps it, first or last
  for (const l of [[0, 1], [1, 0]]) {
    const pair = [trade('mage'), trade('mage', { acc1: 'white_stone' })]; pair[0].id = 'other';
    const q = AG.planEquip(l.map((i) => pair[i]), [], AG.autoCfg({}), true);
    assert.ok(q.rows.every((r) => !r.changes.length), 'nothing moves');
  }
});

test('best fit: sharing passes a staff from the knight\'s hands to the mage, and settles', () => {
  const A = AG.autoCfg({}), list = [trade('knight', { main: 'archmage_staff', body: 'archmage_robe' }), trade('mage', { main: 'longsword_steel', body: 'banded_iron' })];
  const p = AG.planEquip(list, [], A, true), at = Object.fromEntries(p.rows.map((r) => [r.c.id, r.to]));
  assert.equal(at.mage.main, 'archmage_staff');
  assert.equal(at.mage.body, 'archmage_robe');
  assert.equal(at.knight.main, 'longsword_steel');
  assert.equal(at.knight.body, 'banded_iron');
  assert.deepEqual(AG.applyEquip(p, []), []);
  assert.ok(AG.planEquip(list, [], A, true).rows.every((r) => !r.changes.length), 'a second run changes nothing');
});

test('best fit: two who would each rather have the other\'s armour change, whatever skills they chose', () => {
  const A = AG.autoCfg({});
  for (let i = 0; i < 25; i++) { // (the skills are chosen by chance: about one time in four the knight was left in the robe)
    const list = [trade('knight', { main: 'archmage_staff', body: 'archmage_robe' }), trade('mage', { main: 'longsword_steel', body: 'banded_iron' })];
    const at = Object.fromEntries(AG.planEquip(list, [], A, true).rows.map((r) => [r.c.id, r.to]));
    assert.equal(at.mage.body, 'archmage_robe');
    assert.equal(at.knight.body, 'banded_iron');
  }
  // a locked place is never part of it
  const k = trade('knight', { main: 'archmage_staff', body: 'archmage_robe' }), m = trade('mage', { main: 'longsword_steel', body: 'banded_iron' });
  AG.charCfg(A, k).locked.body = true;
  const cfg = AG.planEquip([k, m], [], A, true).rows.find((r) => r.c === k);
  assert.equal(cfg.to.body, 'archmage_robe');
});

test('best fit: a big group sharing loses nothing, doubles nothing, leaves no place bare, and is quick', () => {
  const ids = ['longsword_steel', 'greatsword_iron', 'chainmail_iron', 'iron_shield', 'banded_iron', 'ring_protection', 'studded_armor', 'gambeson', 'archmage_staff', 'musket_orichalcum', 'lute_moonwood', 'wasp', 'archmage_robe', 'white_stone', 'quicksilver_ring', 'feather_cloak'];
  const wear = [{ main: 'longsword_steel', off: 'iron_shield', body: 'gambeson' }, { main: 'archmage_staff', body: 'archmage_robe' }, { body: 'studded_armor', cloak: 'feather_cloak' }, { main: 'musket_orichalcum', acc1: 'ring_protection' }, {}];
  const list = Object.keys(TRADES).concat(Object.keys(TRADES)).map((k, i) => Object.assign(trade(k, wear[i % wear.length]), { id: `${k}${i}` }));
  const inv = ids.map((id) => ({ id, n: 1 })), count = () => { const n = {}; for (const x of inv) n[x.id] = (n[x.id] || 0) + x.n; for (const c of list) for (const s of CH.SLOTS) if (c.equip[s]) n[c.equip[s]] = (n[c.equip[s]] || 0) + 1; return Object.fromEntries(Object.entries(n).filter(([, k]) => k).sort()); };
  const before = count(), had = list.map((c) => ({ ...c.equip })), A = AG.autoCfg({}), t = performance.now(), p = AG.planEquip(list, inv, A, true);
  assert.ok(performance.now() - t < 8000, 'in a moment');
  assert.deepEqual(AG.applyEquip(p, inv), []);
  assert.deepEqual(count(), before);
  list.forEach((c, i) => { for (const s of ['body', 'cloak', 'acc1']) if (had[i][s]) assert.ok(c.equip[s], `${c.id}: ${s}`); });
  assert.ok(p.rows.reduce((s, r) => s + r.gain, 0) > 0);
});

test('best fit: Trap Trick is judged by her Trick power and keeps her cards', async () => {
  const TT = await import('../js/sim/traptrick.js'), c = TT.buildTrapTrick(60);
  assert.equal(AG.autoProfile(c), 'trickster');
  assert.ok(AG.weightsFor(AG.autoCfg({}), c).w.tatk > 0);
  const main = c.equip.main, p = AG.planEquip([c], [{ id: 'moonsilver_kris', n: 1 }, { id: 'archmage_staff', n: 1 }], AG.autoCfg({}), false);
  assert.equal(p.rows[0].to.main, main);
});

// ---- #421: which class are you looking for? ----
const PACK = ['moonsilver_kris', 'longsword_steel', 'musket_orichalcum', 'pistol_iron', 'elven_longbow', 'braided_bullwhip', 'archmage_staff', 'greataxe_orichalcum', 'iron_shield', 'banded_iron', 'archmage_robe'];
const pack = (l = PACK) => l.map((id) => { assert.ok(ITEMS[id], id); return { id, n: 1 }; });
const dressed = (A, c, inv = pack()) => AG.planEquip([c], inv, A, false).rows[0].to;

test('a class chosen: a Ranger dressed as a Gunner takes a gun, as a Sharpshooter a bow, as a Beast Tamer a whip', () => {
  const A = AG.autoCfg({}), c = trade('gun', { main: 'musket_orichalcum' });
  const gets = (id) => { AG.setAim(A, c, id); assert.equal(AG.aimOf(A, c), id); return kindOf(dressed(A, c).main); };
  for (const [id, k] of [['ja_gunner', 'musket'], ['jw_gunslinger', 'musket'], ['ja_sharpshooter', 'longbow'], ['jw_skypiercer', 'longbow'], ['ja_beast_tamer', 'whip'], ['jw_beast_king', 'whip'], ['jb_warrior', 'greataxe'], ['jb_arcane', 'staff'], ['jb_knight', 'longsword'], ['ja_assassin', 'dagger']]) assert.equal(gets(id), k, id);
  // (one they have never learned: its weapon all the same, but no armour they are not trained to move in)
  AG.setAim(A, c, 'jb_knight'); assert.equal(dressed(A, c).off, 'iron_shield'); assert.notEqual(dressed(A, c).body, 'banded_iron');
  // none of its weapons to be had: the best of the rest, never bare hands
  AG.setAim(A, c, 'ja_beast_tamer'); assert.ok(dressed(A, c, pack(['longsword_steel'])).main);
  assert.equal(dressed(A, { ...c, equip: {} }, pack(['longsword_steel', 'elven_longbow'])).main, 'elven_longbow');
});

test('a class chosen: kept with them until it is changed, and gone without a trace', () => {
  const g = makeGame(), A = g.autoCfg(), c = trade('gun', { main: 'musket_orichalcum' }), was = JSON.stringify([AG.weightsFor(A, c), dressed(A, c)]);
  AG.setAim(A, c, 'jw_archmage');
  const B = AG.autoCfg(JSON.parse(JSON.stringify(g.S)));
  assert.equal(AG.aimOf(B, c), 'jw_archmage', 'saved');
  assert.equal(AG.weightsFor(B, c).id, 'arcanist');
  AG.charCfg(A, c).profile = 'tank'; assert.equal(AG.aimOf(A, c), null, 'a profile set by hand comes first'); assert.equal(AG.weightsFor(A, c).id, 'tank');
  AG.setAim(A, c, 'jw_archmage'); assert.equal(AG.charCfg(A, c).profile, 'auto', 'and a class chosen after it takes its place');
  AG.setAim(A, c, null);
  assert.equal(JSON.stringify([AG.weightsFor(A, c), dressed(A, c)]), was);
});

test('a class chosen counts for the party only: the guild and the lair dress people for the classes they have', () => {
  const g = makeGame(), A = g.autoCfg(), c = trade('gun'), inv = pack();
  AG.setAim(A, c, 'jb_arcane');
  g.S.inv = inv;
  assert.equal(kindOf(g.autoEquipPlan([c], 'party').rows[0].to.main), 'staff');
  for (const kind of ['followers', 'lair']) assert.equal(kindOf(g.autoEquipPlan([c], kind).rows[0].to.main), 'musket', kind);
  assert.equal(AG.aimOf(A, c), 'jb_arcane', 'and it is still their choice in the party');
});

test('a class of their race: judged by what it makes them, with the weapons their jobs have trained them with', () => {
  const A = AG.autoCfg({}), as = (race, id, job = 'gun') => { const c = trade(job); c.race = race; AG.setAim(A, c, id); assert.equal(AG.aimOf(A, c), id, `${race}: ${id}`); return [AG.weightsFor(A, c).id, kindOf(dressed(A, c).main)]; };
  assert.deepEqual(as('ghost', 'rw_specter', 'mage'), ['arcanist', 'staff']);
  assert.deepEqual(as('ghost', 'rw_nightmare'), ['archer', 'musket']);
  assert.deepEqual(as('skeleton', 'ra_skeleton_archer'), ['archer', 'longbow']);
  assert.equal(as('skeleton', 'rw_overlord')[0], 'arcanist');
  assert.equal(as('human', 'rw_immortal', 'knight')[0], 'tank');
  assert.equal(as('ogre', 'ogre_chieftain', 'axe')[0], 'striker');
});

test('a class chosen: every race has its classes to choose from, every one of them can be judged, and none shut to them is offered', () => {
  for (const race of Object.keys(RACES)) {
    const c = CH.newCharacter({ fixedKit: true, id: race, name: race, sex: 'm', race, cls: 'jb_warrior', attrs: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 } }), A = AG.autoCfg({}), { jobs, race: own } = AG.aimBases(c);
    assert.equal(jobs[0], 'jb_warrior', 'what they have learned comes first');
    for (const b of [...jobs, ...own]) for (const id of [b, ...AG.aimTree(c, b).flat()]) {
      assert.ok(!CH.classBar(c, id), `${race}: ${id}`);
      AG.setAim(A, c, id);
      const w = AG.weightsFor(A, c);
      assert.equal(w.aim, id, `${race}: ${id}`);
      assert.ok(AG.PROFILES[w.id] && Object.values(w.w).every(Number.isFinite), id);
      assert.ok(AG.score(c, w.w) > 0, `${race}: ${id}`);
    }
  }
});

test('a class chosen: the guests have their own to choose from, and Rimuru is as he was without one', async () => {
  const g = makeGame(); g.S.npcs.rimuru && g.recruit?.(g.S.npcs.rimuru);
  const TT = await import('../js/sim/traptrick.js'), c = TT.buildTrapTrick(60), A = AG.autoCfg({}), { jobs } = AG.aimBases(c);
  for (const k of ['gb_magician', 'gb_arcane_harlequin', 'gb_phantom_illusionist', 'jb_thief', 'jb_seer', 'jb_bard']) assert.ok(jobs.includes(k), k);
  assert.ok(!jobs.includes('jb_knight') && !jobs.includes('gb_great_sage'));
  AG.setAim(A, c, 'gw_big_top'); assert.equal(AG.weightsFor(A, c).id, 'trickster'); assert.equal(dressed(A, c).main, c.equip.main);
  AG.setAim(A, c, 'jb_thief'); assert.equal(AG.weightsFor(A, c).id, 'rogue');
  AG.setAim(A, c, null); assert.equal(AG.weightsFor(A, c).id, 'trickster');
});

test('auto-sell: the rules decide, a locked piece is never sold, and the coin is right', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg();
  const market = { name: 'Test', stock: [], sellPrice: (id) => (ITEMS[id].type === 'quest' ? 0 : Math.floor(ITEMS[id].value * 0.4)), sell: (id, n) => { if (!CH.invRemove(S.inv, id, n)) return 'no'; S.coin += Math.floor(ITEMS[id].value * 0.4) * n; return null; } };
  for (const id of ['greatsword_iron', 'chainmail_iron', 'ring_protection', 'longsword_steel~keen2', 'studded_armor']) CH.invAdd(S.inv, id, 1);
  CH.invAdd(S.inv, 'potion_minor', 10 - CH.invCount(S.inv, 'potion_minor'));
  CH.invAdd(S.inv, 'leather_armor', 2);
  g.toggleLock('studded_armor');
  A.sell.cats.consumable = true;
  A.sell.keepConsumables = 4;
  const plan = g.autoSellPlan(market);
  const ids = plan.rows.map((r) => r.id), kept = Object.fromEntries(plan.kept.map((r) => [r.id, r.why]));
  assert.ok(!ids.includes('studded_armor') && kept.studded_armor === 'locked', 'locked kept');
  assert.ok(!ids.includes('longsword_steel~keen2') && kept['longsword_steel~keen2'], 'combined kept');
  assert.ok(!ids.includes('ring_protection'), 'an upgrade (or too rare) is kept: ' + kept.ring_protection);
  assert.equal(plan.rows.find((r) => r.id === 'potion_minor')?.n, 6, 'of 10 potions, keeps 4');
  A.sell.keepSpares = 1;
  const p2 = g.autoSellPlan(market);
  const sold = (pl, id) => pl.rows.find((r) => r.id === id)?.n || 0;
  assert.ok(sold(p2, 'leather_armor') + sold(p2, 'chainmail_iron') + sold(p2, 'studded_armor') < sold(plan, 'leather_armor') + sold(plan, 'chainmail_iron') + sold(plan, 'studded_armor'), 'a spare body armour is kept back');
  A.sell.keepSpares = 0;
  const coin = S.coin, want = plan.rows.reduce((s, r) => s + r.price * r.n, 0);
  const res = g.autoSellApply(market, plan.rows);
  assert.equal(S.coin - coin, want);
  assert.equal(res.got, want);
  assert.equal(CH.invCount(S.inv, 'studded_armor'), 1);
  assert.equal(CH.invCount(S.inv, 'potion_minor'), 4);
  // the shop that won't buy it
  const none = { ...market, sellPrice: () => 0 };
  CH.invAdd(S.inv, 'greatsword_iron', 1);
  assert.ok(!g.autoSellPlan(none).rows.length, 'nothing a shop won\'t buy');
});

test('auto-buy: inside the budget, better than the pack, at most so many each, stores topped up', () => {
  const g = makeGame(), S = g.S, A = g.autoCfg();
  addMate(g, 'brute', 'fighter', { str: 16 }, { main: 'longsword_crude' });
  const stock = ['longsword_steel', 'chainmail_iron', 'iron_shield', 'banded_iron', 'potion_minor', 'potion_healing', 'ring_protection'].map((id) => ({ id, price: ITEMS[id].value }));
  const market = { name: 'Test', stock, sellPrice: () => 0, buy: (id, n) => { const x = stock.find((y) => y.id === id); if (S.coin < x.price * n) return 'Not enough money.'; S.coin -= x.price * n; CH.invAdd(S.inv, id, n); return null; } };
  S.coin = 6000;
  A.buy.reserve = 1000;
  A.buy.budgetPct = 60;
  A.buy.maxPerChar = 2;
  const plan = g.autoBuyPlan(market);
  assert.equal(plan.budget, 3600);
  assert.ok(plan.spent <= plan.budget, 'within budget');
  const per = {};
  for (const r of plan.rows) if (r.kind === 'equip') { per[r.who.name] = (per[r.who.name] || 0) + 1; assert.ok(r.gain >= A.buy.minGain); }
  for (const n of Object.values(per)) assert.ok(n <= 2, 'at most two a character');
  assert.ok(plan.rows.some((r) => r.kind === 'equip'), 'some upgrade is found');
  // an upgrade already in the pack is not bought again
  CH.invAdd(S.inv, 'longsword_steel', 2);
  const p2 = g.autoBuyPlan(market);
  assert.ok(!p2.rows.some((r) => r.id === 'longsword_steel'), 'the pack already holds it');
  const coin = S.coin;
  const res = g.autoBuyApply(market, p2.rows);
  assert.equal(coin - S.coin, res.spent);
  assert.ok(S.coin >= 1000, 'the reserve is kept');
  const pots = CH.invCount(S.inv, 'potion_minor');
  assert.ok(pots <= A.buy.stock.potion_minor, 'stores topped up, not past the count');
  // no money to spare: nothing
  S.coin = 900;
  assert.equal(g.autoBuyPlan(market).rows.length, 0);
});

test('the settings are plain data in the save and fill in with defaults', () => {
  const g = makeGame(), A = g.autoCfg();
  A.sell.cats.trade = true;
  AG.charCfg(A, g.S.player).profile = 'striker';
  AG.charCfg(A, g.S.player).locked.head = true;
  assert.ok(!AG.charCfg(A, { id: 'other', equip: {} }).locked.head, 'a lock is one character\'s own');
  const S2 = JSON.parse(JSON.stringify(g.S));
  const B = AG.autoCfg(S2);
  assert.equal(B.sell.cats.trade, true);
  assert.equal(B.sell.cats.weapon, true);
  assert.equal(B.chars.player.profile, 'striker');
  assert.equal(B.buy.reserve, AG.BUY_DEFAULTS.reserve);
});
