// Tailors (rpg/tailor.js, and the game and dialogue hooks): clothes made to measure from what you carry, fittings
// that change what someone wears and its colours, for you, your party and your own people; clothes as gifts.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { lookForChar } = await import('../js/game/entities.js');
const TL = await import('../js/rpg/tailor.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { DAY, HOUR, dayOf } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.opened = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openDialogue: (node) => g.opened.push(node), openWardrobe: (n) => g.opened.push({ wardrobe: n.id }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, rebuildModels() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const atHour = (g, h) => { g.S.t = (dayOf(g.S.t) + 1) * DAY + h * HOUR; };
const have = (S) => (id) => CH.invCount(S.inv, id);

test('there is a tailor in the market squares of E-Rantel, Arwintar and the Royal Capital, and old saves gain theirs', () => {
  const g = makeGame(), S = g.S, t = S.npcs.stall_4;
  assert.ok(t, 'the clothier in E-Rantel\'s market square');
  assert.equal(t.shop, 'cloth', 'sells clothes off the peg');
  assert.equal(t.title, TL.TAILORS.stall_4.title);
  for (const [region, id] of [['arwintar', 'arw_stall_0'], ['capital', 'cap_stall_2']]) {
    const npcs = buildCityRoster(new World({}, cityGenerator(region, {})).plan, region);
    assert.ok(npcs[id], `${id} keeps a stall in ${region}`);
    assert.ok(TL.isTailor(id));
    assert.equal(npcs[id].title, TL.TAILORS[id].title);
  }
  // a roster from before: a plain market merchant
  const old = { stall_4: { ...t, title: 'Merchant', bio: undefined } };
  TL.applyTailors(old);
  assert.equal(old.stall_4.title, TL.TAILORS.stall_4.title);
  assert.ok(old.stall_4.bio);
});

test('every pattern makes clothing, for less than the shop price, and the new garments do what they say', () => {
  for (const [pid, P] of Object.entries(TL.PATTERNS)) {
    assert.ok(ITEMS[pid], pid);
    assert.ok(TL.isClothing(pid), `${pid} is clothing, not armour`);
    const mats = Object.entries(P.in).reduce((a, [m, k]) => a + ITEMS[m].value * k, 0);
    assert.ok(mats + P.labour < ITEMS[pid].value, `${pid}: ${mats} + ${P.labour} against ${ITEMS[pid].value}`);
  }
  assert.ok(!TL.isClothing('leather_armor') && !TL.isClothing('iron_helm') && !TL.isClothing('gauntlets'), 'armour is the armourer\'s');
  const c = CH.newCharacter({ name: 'Ruth', race: 'human', cls: 'monk', attrs: { str: 10, dex: 12, con: 10, int: 10, wis: 12, cha: 10 } });
  const cha = CH.effAttrs(c).cha;
  c.equip.body = 'silk_finery';
  assert.equal(CH.effAttrs(c).cha, cha + 2, 'silk finery: +2 Charisma');
  assert.equal(ITEMS.spidersilk_shirt.wc, 'cloth', 'spider silk still counts as cloth');
  assert.ok(ITEMS.spidersilk_shirt.def > ITEMS.clothes.def);
});

test('leather work tans the pelts you bring, and gives back what is left over', () => {
  const inv = []; CH.invAdd(inv, 'wolf_pelt', 1);
  const q = TL.makeQuote('boots', (id) => CH.invCount(inv, id));
  assert.ok(q.ok);
  assert.deepEqual(q.use, { wolf_pelt: 1 });
  assert.deepEqual(q.spare, { leather: 1 }, 'a pelt is two leather; boots take one');
  assert.equal(q.fee, TL.PATTERNS.boots.labour + TL.TAN_FEE);
  CH.invAdd(inv, 'leather', 1);
  assert.deepEqual(TL.makeQuote('boots', (id) => CH.invCount(inv, id)).use, { leather: 1 }, 'leather you carry is used first');
  assert.deepEqual(TL.makeQuote('robe', () => 0).short, { cloth: 4 });
});

test('the tailor makes a garment and you put it on; it takes the materials, the fee and the hours', () => {
  const g = makeGame(), S = g.S, n = S.npcs.stall_4;
  atHour(g, 10);
  CH.invAdd(S.inv, 'fine_silk', 2); CH.invAdd(S.inv, 'cloth', 1);
  S.coin = 500;
  const t0 = S.t, coin0 = S.coin, before = S.player.equip.body;
  const r = g.tailorMake(n, 'silk_finery', 'player');
  assert.equal(typeof r, 'object', String(r));
  assert.equal(S.player.equip.body, 'silk_finery', 'worn');
  assert.equal(have(S)('fine_silk'), 0); assert.equal(have(S)('cloth'), 0);
  assert.ok(S.coin < coin0 && coin0 - S.coin === r.q.fee);
  assert.equal(S.t - t0, TL.PATTERNS.silk_finery.hours * HOUR);
  if (before) assert.equal(have(S)(before), 1, 'what you wore before went into your pack');
  // not enough cloth
  assert.match(g.tailorMake(n, 'robe', null), /You need 4 more Cloth/);
  // at night the shop is shut
  atHour(g, 23);
  CH.invAdd(S.inv, 'cloth', 4);
  assert.match(g.tailorMake(n, 'robe', null), /not at work/);
  // anyone else tailors nothing
  assert.match(g.tailorMake(S.npcs.smith_er, 'robe', null), /do not tailor/);
});

test('a fitting changes colours for a fee and an hour, and dresses people from your pack for nothing', () => {
  const g = makeGame(), S = g.S, n = S.npcs.stall_4, P = S.player;
  atHour(g, 10);
  S.coin = 100;
  CH.invAdd(S.inv, 'robe', 1);
  // putting on a robe from the pack: free, no time
  const t0 = S.t;
  let r = g.tailorRedress(n, 'player', { wear: { body: 'robe' } });
  assert.equal(r.fee, 0); assert.equal(P.equip.body, 'robe'); assert.equal(S.t, t0);
  // dyeing it crimson: a fee, an hour; a new shirt under a robe would not show, so it is neither made nor charged
  const shirt = P.look.shirt;
  r = g.tailorRedress(n, 'player', { dye: 0x8a1a2a, shirt: 0xe8e0d0, wear: {} });
  assert.equal(r.changed, 1, 'only the dye');
  assert.ok(r.fee > 0); assert.equal(S.coin, 100 - r.fee); assert.equal(S.t - t0, HOUR);
  assert.equal(P.look.dye, 0x8a1a2a); assert.equal(P.look.shirt, shirt);
  assert.deepEqual(TL.colourParts(P), { shirt: false, pants: false, cape: false, dye: true }, 'a robe covers shirt and trousers');
  assert.equal(lookForChar(P).armorCol, 0x8a1a2a, 'the robe is crimson');
  // the dye is the cloth's: armour keeps its own colour
  CH.invAdd(S.inv, 'chainshirt_iron', 1);
  assert.equal(CH.equipItem(P, S.inv, 'chainshirt_iron'), null);
  assert.equal(lookForChar(P).armor, 'chain');
  assert.notEqual(lookForChar(P).armorCol, 0x8a1a2a, 'iron rings are not dyed');
  // nothing to dye without a dyeable garment, no cloak colour without a cloak
  const q = TL.fittingQuote({ look: P.look, equip: P.equip }, { dye: 0x2a3a7a, cape: 0x2a3a7a });
  assert.equal(q.changes.length, 0);
  // armour from the pack is the armourer's business
  CH.invAdd(S.inv, 'leather_armor', 1);
  assert.match(g.tailorRedress(n, 'player', { wear: { body: 'leather_armor' } }), /not worn there/);
  // too poor for the fitting: nothing changes at all
  S.coin = 0;
  CH.invAdd(S.inv, 'cloak', 1);
  assert.equal(g.tailorRedress(n, 'player', { wear: { cloak: 'cloak' }, cape: 0x8a1a2a }), 'Not enough money.');
  assert.equal(P.equip.cloak || null, null, 'the cloak was not put on either');
});

test('companions and your own people are fitted when they are here; their figures at home follow', () => {
  const g = makeGame(), S = g.S, n = S.npcs.stall_4;
  atHour(g, 10);
  S.coin = 200;
  const h = CH.newCharacter({ name: 'Ilse', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 14, cha: 10 } });
  S.companions[h.id] = h; S.party.push(h.id);
  assert.ok(g.tailorFolk().includes(h), 'in the party');
  CH.invAdd(S.inv, 'cloth', 3);
  const r = g.tailorMake(n, 'cloak', h.id);
  assert.equal(typeof r, 'object', String(r));
  assert.equal(h.equip.cloak, 'cloak', 'made for her, and she wears it');
  assert.equal(typeof g.tailorRedress(n, h.id, { cape: 0x2a4a2a, wear: {} }), 'object');
  assert.equal(h.look.capeCol, 0x2a4a2a);
  // one of your people, at home: not here to be measured
  const f = CH.newCharacter({ name: 'Bram', race: 'dwarf', cls: 'fighter', attrs: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 } });
  S.companions[f.id] = f; S.made[f.id] = { method: 'guild', types: [] };
  S.npcs[f.id] = { id: f.id, name: 'Bram', look: {}, alive: true };
  assert.match(g.tailorRedress(n, f.id, { shirt: 0x2a3a7a }), /need to be here/);
  CH.invAdd(S.inv, 'cloth', 2);
  assert.match(g.tailorMake(n, 'clothes', f.id), /need to be here/);
  // standing with you at the tailor's, he is
  g.entities.npc.set(f.id, { body: { pos: { ...g.player.body.pos, x: g.player.body.pos.x + 2 } } });
  assert.ok(g.tailorFolk().includes(f));
  assert.equal(typeof g.tailorRedress(n, f.id, { shirt: 0x2a3a7a, wear: {} }), 'object');
  assert.equal(f.look.shirt, 0x2a3a7a);
  assert.equal(S.npcs[f.id].look.shirt, 0x2a3a7a, 'his figure about the place wears it too');
  // a beast has nothing to wear
  const w = CH.newCharacter({ name: 'Grey', race: 'human', cls: 'fighter', attrs: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } }); w.beast = true;
  S.companions[w.id] = w; S.party.push(w.id);
  assert.ok(!g.tailorFolk().includes(w));
});

test('clothes given to someone are worn: townsfolk change their clothes, your people put them on, guards keep their uniform', () => {
  const g = makeGame(), S = g.S;
  atHour(g, 10);
  const towns = Object.values(S.npcs).find((x) => x.role === 'laborer' && !x.canon && !x.preset);
  CH.invAdd(S.inv, 'robe', 1);
  assert.equal(g.giftClothes(towns, 'robe'), 'worn');
  assert.equal(towns.look.armor, 'robe');
  assert.equal(have(S)('robe'), 0, 'given');
  const guard = Object.values(S.npcs).find((x) => x.role === 'guard');
  const was = guard.look.armor;
  CH.invAdd(S.inv, 'robe', 1);
  assert.equal(g.giftClothes(guard, 'robe'), null);
  assert.equal(guard.look.armor, was, 'the uniform stays');
  // the gift menu leads with clothes, and giving one says they put it on
  CH.invAdd(S.inv, 'cloak', 1); CH.invAdd(S.inv, 'bread', 3);
  const menu = g.dialogueFor('npc', { npc: towns, ent: null });
  const gift = menu.opts.find((o) => o.label === 'Offer a gift');
  assert.ok(gift, 'clothing alone is enough to offer a gift');
  const pick = gift.fn();
  assert.match(pick.opts[0].label, /Wool Cloak/, 'clothes first');
  assert.match(pick.opts[0].fn().text, /puts it on/);
  assert.ok(towns.look.cape, 'and is seen in a cloak');
});

test('the tailor offers clothes and fittings while at work, and says when that is otherwise', () => {
  const g = makeGame(), S = g.S, n = S.npcs.stall_4;
  atHour(g, 10);
  const opt = (node) => node.opts.find((o) => /clothes made, or a fitting/.test(o.label));
  let node = g.dialogueFor('npc', { npc: n, ent: null });
  assert.ok(opt(node), 'the tailor\'s option');
  assert.equal(opt(node).fn(), null); assert.deepEqual(g.opened.at(-1), { wardrobe: n.id });
  assert.ok(node.opts.some((o) => /Trade \(Clothier\)/.test(o.label)), 'and clothes off the peg');
  atHour(g, 2);
  node = g.dialogueFor('npc', { npc: n, ent: null });
  assert.match(opt(node).fn().text, /needles are put away/);
  assert.ok(!g.dialogueFor('npc', { npc: S.npcs.smith_er, ent: null }).opts.some((o) => /fitting/.test(o.label)), 'the smith does not sew');
});

test('a garment keeps its own colours: off and on again, between people, through a fitting and a gift', () => {
  const g = makeGame(), S = g.S, n = S.npcs.stall_4, P = S.player;
  atHour(g, 10);
  S.coin = 500;
  CH.invAdd(S.inv, 'robe', 2);
  // the first robe, put on new, then dyed crimson
  assert.equal(typeof g.tailorRedress(n, 'player', { wear: { body: 'robe' }, dye: 0x8a1a2a }), 'object');
  assert.equal(P.look.dye, 0x8a1a2a);
  // taken off, it carries its colours into the pack, named by them
  CH.unequip(P, S.inv, 'body');
  const red = S.inv.find((s) => s.id === 'robe' && s.col);
  assert.equal(red.col.dye, 0x8a1a2a);
  assert.equal(TL.garmentLabel('robe', red.col), `${ITEMS.robe.name}, crimson`);
  assert.equal(TL.garmentLabel('robe', null), `${ITEMS.robe.name}, new`);
  // the new one is put on (in the colours worn last) and dyed royal blue; off again, both robes keep their own
  assert.equal(CH.equipItem(P, S.inv, 'robe'), null, 'a plain one is taken first');
  assert.ok(S.inv.includes(red), 'the crimson robe stays in the pack');
  assert.equal(typeof g.tailorRedress(n, 'player', { dye: 0x2a3a7a, wear: {} }), 'object');
  CH.unequip(P, S.inv, 'body');
  const blue = S.inv.find((s) => s.id === 'robe' && s !== red);
  assert.equal(blue.col.dye, 0x2a3a7a);
  assert.equal(red.col.dye, 0x8a1a2a, 'the dye went into the one being worn, not the one in the pack');
  // put the crimson one on: crimson again
  assert.equal(CH.equipItem(P, S.inv, 'robe', null, red), null);
  assert.equal(P.look.dye, 0x8a1a2a);
  assert.equal(lookForChar(P).armorCol, 0x8a1a2a);
  // a fitting that swaps to the blue robe shows blue before you pay, and charges nothing for colours it brings
  const ix = S.inv.indexOf(blue), plan = g.fittingPlan(P, { wear: { body: `robe#${ix}` } });
  assert.equal(plan.look.dye, 0x2a3a7a);
  assert.equal(plan.q.fee, 0);
  const coin = S.coin;
  assert.equal(typeof g.tailorRedress(n, 'player', { wear: { body: `robe#${ix}` } }), 'object');
  assert.equal(P.look.dye, 0x2a3a7a); assert.equal(S.coin, coin);
  assert.equal(S.inv.find((s) => s.id === 'robe').col.dye, 0x8a1a2a, 'the crimson one came off into the pack');
  // a companion who puts the crimson robe on is seen in crimson
  const h = CH.newCharacter({ name: 'Ilse', race: 'human', cls: 'cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 14, cha: 10 } });
  S.companions[h.id] = h; S.party.push(h.id);
  assert.equal(CH.equipItem(h, S.inv, 'robe', null, S.inv.find((s) => s.id === 'robe')), null);
  assert.equal(h.look.dye, 0x8a1a2a);
  // a dyed cloak given to someone in town: they are seen in its colour
  CH.invAdd(S.inv, 'cloak', 1, { capeCol: 0x2a4a2a });
  const towns = Object.values(S.npcs).find((x) => x.role === 'laborer' && !x.canon && !x.preset);
  assert.equal(g.giftClothes(towns, 'cloak', S.inv.find((s) => s.id === 'cloak')), 'worn');
  assert.equal(towns.look.cape, 0x2a4a2a);
  // removing by kind (selling, giving away by name) takes plain ones before a dyed one
  CH.invAdd(S.inv, 'cloak', 1, { capeCol: 0x8a1a2a }); CH.invAdd(S.inv, 'cloak', 1);
  CH.invRemove(S.inv, 'cloak', 1);
  assert.deepEqual(S.inv.filter((s) => s.id === 'cloak').map((s) => s.col?.capeCol), [0x8a1a2a]);
  // moving between stores keeps them
  const box = [];
  assert.equal(CH.invMove(S.inv, box, 'cloak', 1), 1);
  assert.equal(box[0].col.capeCol, 0x8a1a2a);
});

test('the Draught of the Other Self changes sex and the Incense of Rebirth race; the look keeps only what the new body can have', async () => {
  const g = makeGame(), S = g.S, P = S.player;
  const BB = await import('../js/rpg/barber.js');
  const { RACES } = await import('../js/data/races.js');
  const SOC = await import('../js/sim/society.js');
  const NZ = await import('../js/rpg/nazarick.js');
  // where they come from: the Magician Guild sells the draught; the Tomb's buyer both, to those it trusts
  assert.ok(SOC.SHOPS.magic.items.includes('draught_other_self'));
  NZ.naz(S).traded = 20000;
  const stock = NZ.nazStock(S).map((x) => x.id);
  assert.ok(stock.includes('draught_other_self') && stock.includes('incense_rebirth'));
  // a man with a beard drinks it: a woman, beardless, the rest kept
  P.sex = 'm'; P.look = { ...P.look, beard: 'short', hair: P.look.hair, shirt: 0x8a1a2a };
  const lv = CH.totalLevel(P), name = P.name;
  CH.invAdd(S.inv, 'draught_other_self', 1);
  assert.equal(g.specialUse('draught_other_self', P), null);
  assert.equal(P.sex, 'f');
  assert.equal(P.look.beard, undefined, 'no beard on the new body');
  assert.equal(P.look.shirt, 0x8a1a2a, 'clothes and their colours stay');
  assert.equal(CH.totalLevel(P), lv); assert.equal(P.name, name);
  assert.match(g.lastUseMsg, /a woman/);
  assert.equal(CH.invCount(S.inv, 'draught_other_self'), 0, 'one draught');
  assert.match(g.specialUse('draught_other_self', P), /none/i);
  // the famous stay as the story made them
  const canon = CH.newCharacter({ name: 'Brain', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 14, con: 12, int: 10, wis: 10, cha: 10 } });
  canon.canon = true; S.companions[canon.id] = canon; S.party.push(canon.id);
  CH.invAdd(S.inv, 'draught_other_self', 1);
  assert.match(g.specialUse('draught_other_self', canon), /story/);
  assert.equal(CH.invCount(S.inv, 'draught_other_self'), 1, 'not used up');
  // the incense: a demon reborn as a dwarf loses the horns' setting, keeps job levels
  P.race = 'human';
  CH.invAdd(S.inv, 'incense_rebirth', 1);
  assert.match(g.specialUse('incense_rebirth', P), /Choose/);
  assert.equal(g.specialUse('incense_rebirth', P, 'demon'), null);
  assert.equal(P.race, 'demon');
  P.look = { ...P.look, noHorns: true, tailCol: P.look.tailCol };
  CH.invAdd(S.inv, 'incense_rebirth', 1);
  assert.equal(g.specialUse('incense_rebirth', P, 'dwarf'), null);
  assert.equal(P.race, 'dwarf');
  assert.equal(P.look.noHorns, undefined, 'a dwarf has no horns to hide');
  assert.ok(S.journal.some((j) => /Incense of Rebirth: once demon, now dwarf/.test(j.text)));
  // tidyLook on its own: a hair colour the new race does not grow is dropped
  const L = BB.tidyLook({ hair: 0x123456, shirt: 1 }, 'human', 'm', 'skeleton', 'm');
  assert.equal(L.hair, undefined); assert.equal(L.shirt, 1);
  assert.ok(RACES.dwarf);
});
