// Combining gear (data/affixes.js, rpg/forge.js, game/game.js forge*): affixes live in the item id, so a combined
// piece is an ordinary item the items table makes on demand; essence poured in adds up by grade; one element at a
// time (on-hit effects: tests/onhit.test.mjs); resonances ring when two affixes meet; distil, purge, weld and fold do what they say,
// cost what they say, and never touch a locked piece.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const FG = await import('../js/rpg/forge.js');
const AF = await import('../js/data/affixes.js');
const SM = await import('../js/rpg/smithing.js');
const { ITEMS } = await import('../js/data/items.js');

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
  return g;
}
const smith = { id: 'test_smith', name: 'Test Smith', place: 'erantel' };
const always = () => 0, never = () => 0.999;

test('an affix code is one canonical spelling, and the items table makes the piece from it', () => {
  const id = AF.forgeId('longsword_steel', { keen: 4, flaming: 2 });
  assert.equal(id, 'longsword_steel~flaming2.keen4', 'affixes sorted by name');
  const it = ITEMS[id];
  assert.ok(it && it.forged && it.plain === 'longsword_steel');
  assert.deepEqual(it.affixes, { flaming: 2, keen: 4 });
  assert.ok(it.value > ITEMS.longsword_steel.value, 'worth more than the plain sword');
  assert.ok(it.weapon.crit > (ITEMS.longsword_steel.weapon.crit || 0), 'Keen raises critical chance');
  assert.equal(it.extra?.[0], 'fire', 'Flaming adds fire damage');
  assert.equal(ITEMS['longsword_steel~keen4.flaming2'], undefined, 'another spelling is no item');
  assert.equal(ITEMS['longsword_steel~keen99'], undefined, 'past the cap is no item');
  assert.equal(AF.forgeId('longsword_steel', { keen: 40 }), 'longsword_steel~keen16', 'points stop at the cap');
  const t = ITEMS[`${id}+2`];
  assert.ok(t && t.temper === 2 && t.affixes.keen === 4, 'a combined piece can be tempered and keeps its affixes');
  const sh = ITEMS.essence_keen_4;
  assert.ok(sh && sh.essence.k === 'keen' && sh.essence.p === 4 && sh.type === 'material');
  assert.equal(ITEMS.essence_nonsense_4, undefined);
  const plain = (v) => v == null || ['string', 'number', 'boolean'].includes(typeof v) || (Array.isArray(v) ? v.every(plain) : Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(plain));
  assert.ok(plain({ inv: [{ id, n: 1 }] }), 'the save holds only the id');
});

test('pouring in adds points by grade; one element at a time; full slots offer a choice', () => {
  let p = FG.infusePlan('longsword_steel', 'ember_core', 'flaming');
  assert.ok(!p.why && p.to && p.after > 0, 'ember core gives fire');
  const once = p.to;
  p = FG.infusePlan(once, 'ember_core', 'flaming');
  assert.ok(p.after > p.before, 'the same essence again adds up');
  p = FG.infusePlan(once, 'rime_shard', 'frost');
  assert.ok(p.to && p.replaced.includes('flaming'), 'frost burns away flaming: one element');
  // fill a common piece (2 slots) and try a third affix
  const two = AF.forgeId('longsword_iron', { keen: 1, true: 1 });
  p = FG.infusePlan(two, 'ember_core', 'flaming');
  assert.ok(p.full && p.choices.includes('keen'), 'no room: choose one to burn away');
  p = FG.infusePlan(two, 'ember_core', 'flaming', { drop: 'keen' });
  assert.ok(p.to && !ITEMS[p.to].affixes.keen && ITEMS[p.to].affixes.flaming, 'dropping keen makes room');
  assert.ok(FG.infusePlan('ember_blade', 'rime_shard', 'frost').why || !FG.forgeable('ember_blade'), 'the story\'s own pieces are as they are');
});

test('a resonance rings when its two affixes meet', () => {
  const R = AF.RESONANCES.find((r) => r.id === 'volcanic');
  const id = AF.forgeId('longsword_steel', Object.fromEntries(R.needs.map((k) => [k, 4])));
  const it = ITEMS[id];
  assert.ok(it.resonances.some((r) => r.id === 'volcanic'), 'Volcanic rings');
  assert.ok(it.name.includes('Volcanic'), 'and names the piece: ' + it.name);
  const rows = CH.itemStats(it).map((r) => r.label);
  assert.ok(rows.some((l) => l.startsWith('Affix:')) && rows.some((l) => l.startsWith('Resonance')), 'the item window lists both: ' + rows.join(', '));
});

test('infuse at the game: fee, roll, the piece changes where it is (pack or worn), and ectoplasm keeps the feeder', () => {
  const g = makeGame(), S = g.S, c = S.player;
  while (CH.totalLevel(c) < 6) { c.pendingLevels++; CH.addClassLevel(c, 'fighter'); } // steel is level 5 gear
  S.coin = 50000;
  CH.invAdd(S.inv, 'longsword_steel', 1); CH.invAdd(S.inv, 'ember_core', 3); CH.invAdd(S.inv, 'ectoplasm', 1);
  let r = g.forgeInfuse({ id: 'longsword_steel', who: null, slot: null }, 'ember_core', 'flaming', {}, smith, always);
  assert.ok(r.ok && r.to && r.fee > 0, JSON.stringify(r));
  assert.equal(CH.invCount(S.inv, 'longsword_steel'), 0);
  assert.equal(CH.invCount(S.inv, r.to), 1, 'the combined sword is in the pack');
  assert.equal(CH.invCount(S.inv, 'ember_core'), 2, 'the feeder is used up');
  // worn, and by your own hand: a grade IV pour can fail (a smith's steel forge stops at grade III, where nothing does)
  const fire = 'longsword_steel~flaming4';
  CH.invAdd(S.inv, fire, 1); CH.invAdd(S.inv, 'essence_flaming_4', 1);
  c.skills.smithing = 40;
  assert.equal(CH.equipItem(c, S.inv, fire, 'main'), null);
  assert.match(String(g.forgeInfuse({ id: fire, who: 'player', slot: 'main' }, 'essence_flaming_4', 'flaming', {}, smith, always)), /grade III/, 'beyond the smith\'s forge');
  r = g.forgeInfuse({ id: fire, who: 'player', slot: 'main' }, 'essence_flaming_4', 'flaming', { cats: { ectoplasm: true } }, null, never);
  assert.ok(!r.ok && r.kept && r.chance < 1, 'failed, but the ectoplasm held it: ' + JSON.stringify(r));
  assert.equal(CH.invCount(S.inv, 'essence_flaming_4'), 1, 'feeder back');
  assert.equal(CH.invCount(S.inv, 'ectoplasm'), 0, 'catalyst used up either way');
  assert.equal(c.equip.main, fire, 'unchanged on a failure');
  r = g.forgeInfuse({ id: fire, who: 'player', slot: 'main' }, 'essence_flaming_4', 'flaming', {}, null, always);
  assert.ok(r.ok && c.equip.main === r.to && ITEMS[r.to].affixes.flaming >= 8 && r.fee === 0, 'the worn sword changed in hand, grade IV, no fee by your own hand');
  assert.ok(c.skills.smithing > 40, 'and you learned from it');
  // locked feeder
  g.toggleLock('ember_core');
  assert.match(String(g.forgeInfuse({ id: r.to, who: 'player', slot: 'main' }, 'ember_core', 'flaming', {}, smith, always)), /locked/);
  g.toggleLock('ember_core');
  S.coin = 0;
  CH.invAdd(S.inv, 'longsword_iron', 1);
  assert.equal(g.forgeInfuse({ id: 'longsword_iron', who: null, slot: null }, 'ember_core', 'flaming', {}, smith, always), 'Not enough money.');
});

test('distil, purge, weld and fold', () => {
  const g = makeGame(), S = g.S;
  S.coin = 50000;
  CH.invAdd(S.inv, 'longsword_iron', 4);
  let r = g.forgeDistil('longsword_iron', FG.essencesOf('longsword_iron')[0].k, smith);
  assert.ok(r.to && ITEMS[r.to].essence, 'a shard: ' + JSON.stringify(r));
  assert.equal(CH.invCount(S.inv, 'longsword_iron'), 3);
  const keen = AF.forgeId('longsword_iron', { keen: 4 });
  CH.invAdd(S.inv, keen, 1);
  r = g.forgePurge({ id: keen, who: null, slot: null }, 'keen', smith);
  assert.ok(r.to === 'longsword_iron' && r.shard === 'essence_keen_2', JSON.stringify(r));
  const w = FG.weldPlan('longsword_steel~keen2', 'longsword_iron~flaming1');
  assert.ok(w.to && ITEMS[w.to], 'two swords weld into a greater kind: ' + JSON.stringify(w));
  CH.invAdd(S.inv, 'longsword_steel~keen2', 1); CH.invAdd(S.inv, 'longsword_iron~flaming1', 1);
  r = g.forgeWeld('longsword_steel~keen2', 'longsword_iron~flaming1', smith);
  assert.equal(r.to, w.to);
  assert.equal(CH.invCount(S.inv, w.to), 1);
  const fp = FG.foldPlan('longsword_iron', S.inv);
  assert.ok(!fp.why && !fp.short && fp.to, 'three iron swords fold: ' + JSON.stringify(fp));
  const before = CH.invCount(S.inv, 'longsword_iron');
  r = g.forgeFold('longsword_iron', smith);
  assert.equal(r.to, fp.to);
  assert.equal(CH.invCount(S.inv, 'longsword_iron'), before - 3);
  g.toggleLock(w.to);
  assert.match(String(g.forgeDistil(w.to, FG.essencesOf(w.to)[0].k, smith)), /locked/);
});

test('reworking a combined piece at the smith keeps its affixes', () => {
  assert.equal(SM.reworkPlan('longsword_steel~keen2')?.to, 'longsword_mithril~keen2');
});

test('Storm Glass holds Grounded as well as Shocking, so every ward (and Prismatic) can be made', () => {
  const kinds = (id) => FG.essencesOf(id).map((e) => e.k);
  assert.deepEqual(kinds('storm_glass').sort(), ['shocking', 'stormward']);
  const p = FG.infusePlan('leather_armor', 'storm_glass', 'stormward');
  assert.ok(!p.why && p.after === 4 && ITEMS[p.to].affixes.stormward === 4, 'Grounded III on armour from one glass');
  assert.ok(FG.infusePlan('longsword_steel', 'storm_glass', 'stormward').why, 'a ward does not go on a weapon');
  const R = AF.RESONANCES.find((r) => r.id === 'prismatic');
  for (const k of R.needs) {
    const from = Object.keys(ITEMS).filter((id) => !ITEMS[id].essence && FG.essencesOf(id).some((e) => e.k === k && e.from !== 'affix'));
    assert.ok(from.length, `${AF.AFFIXES[k].name} has a source`);
  }
});

test('every affix has somewhere to come from: a piece whose own make holds it, or a material', () => {
  const src = new Map();
  for (const id of Object.keys(ITEMS)) {
    if (ITEMS[id].essence) continue; // a shard only holds what was drawn out of something else
    for (const e of FG.essencesOf(id)) if (e.from !== 'affix' && !src.has(e.k)) src.set(e.k, id);
  }
  for (const k of Object.keys(AF.AFFIXES)) assert.ok(src.has(k), `${AF.AFFIXES[k].name} has a source`);
  assert.deepEqual(FG.essencesOf('book_history').map((e) => [e.k, e.p]), [['clever', 2]]);
  assert.deepEqual(FG.essencesOf('book_gods').map((e) => [e.k, e.p]), [['wise', 2]]);
  const p = FG.infusePlan('ring_protection', 'book_gods', 'wise');
  assert.ok(!p.why && ITEMS[p.to].affixes.wise === 2, 'Wise II on a trinket from one book');
  assert.ok(FG.infusePlan('dagger_iron', 'book_history', 'clever').why, 'not on a weapon');
});

test('every Legendary and World piece takes affixes (4 and 5) and a temper to +3, and stays what it is', async () => {
  const NZ = await import('../js/rpg/nazarick.js');
  const { canTemper, rootOf } = await import('../js/data/items.js');
  // a Floor Guardian's own weapon, a story treasure and a World Item: room for 4, 4 and 5
  assert.equal(FG.forgeable('spuit_lance'), true);
  assert.equal(FG.slotsOf('spuit_lance'), 4);
  assert.equal(FG.slotsOf('razor_edge'), 4);
  assert.equal(FG.forgeable('ginnungagap'), true);
  assert.equal(FG.slotsOf('ginnungagap'), 5);
  assert.equal(FG.slotsOf('crown_wisdom'), 4, 'cursed, but Legendary');
  assert.equal(FG.forgeable('longsword_steel~keen2'), true, 'ordinary gear as before');
  // a World Item with five affixes worked in and tempered to +3 keeps its power
  const five = AF.forgeId('ginnungagap', { arcane: 4, sage: 4, keen: 2, true: 2, clever: 2 });
  assert.equal(Object.keys(AF.forgeParts(five).aff).length, 5);
  const it = ITEMS[five + '+3'];
  assert.ok(it && it.worldItem && it.grants.includes('ginnungagap_rift') && it.matk > ITEMS.ginnungagap.matk, 'worked and tempered, it is still Ginnungagap');
  assert.equal(canTemper(five + '+3'), false, '+3 at most');
  assert.equal(rootOf(five + '+3'), 'ginnungagap');
  // a worked Guild Ring is still the Guild Ring
  const g = makeGame(), S = g.S;
  S.player.equip.acc1 = 'ring_aog~warded2+1';
  assert.ok(ITEMS['ring_aog~warded2+1'], 'the ring takes an affix and a temper');
  assert.equal(NZ.ringBearer(S), true);
  assert.equal(CH.wears(S.player, 'ring_aog'), true);
  // never welded or folded away
  assert.ok(FG.weldPlan('razor_edge', 'frost_pain').why);
  assert.ok(FG.foldPlan('spuit_lance', [{ id: 'spuit_lance', n: 3 }]).why);
  // what a piece of the story's own cannot be: distilled into a shard (it is one of a kind)
  assert.deepEqual(FG.essencesOf('spuit_lance'), []);
});
