// Mind Control: what the Downfall of Castle and Country does out of battle (rpg/mind.js, game/mindcontrol.js). Once
// ever, by a roll, anyone but Ainz, Momon and Albedo joins your party, until they fall in a real fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import './when.mjs';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { buildCityRoster } = await import('../js/sim/cityfolk.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { FOLK } = await import('../js/data/nazarick_folk.js');
const { DAY, HOUR } = await import('../js/sim/time.js');
const { resolveEvent, outcome } = await import('../js/sim/director.js');
const { trustOf } = await import('../js/sim/npcs.js');
const CH = await import('../js/rpg/character.js');
const C = await import('../js/rpg/combat.js');
const TRE = await import('../js/data/treasure.js');
const { ITEMS } = await import('../js/data/items.js');
const MC = await import('../js/rpg/mind.js');
const MIND = await import('../js/game/mindcontrol.js');
const NZ = await import('../js/rpg/nazarick.js');
const CV = await import('../js/game/convo.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

function makeGame(o = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {} };
  g.scenes = { start: () => false, active: null, clearActors() {}, yielded: (a, b) => b() };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0; g.refreshPlayerModel = () => {}; g.autosave = () => {};
  g.newGame({ name: 'Test', sex: 'f', race: 'human', cls: 'jb_ranger', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 12 }, look: {}, origin: 'road', frieren: true, rudeus: true, rimuru: true, traptrick: true, ...o });
  g.player.body.pos.x = 1000; g.player.body.pos.z = 20;
  return g;
}
const wear = (g) => { g.S.player.equip.body = 'downfall_castle'; return g; };
const clean = (g) => { delete g.S.flags[MC.SPENT]; delete g.S.player.mindSpent; };
const luck = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } };
const optOf = (g, n) => buildDialogue(g, 'npc', { npc: n, ent: null }).opts.find((o) => /^Mind Control/.test(o.label));
const takeN = (g, W, v = 0) => { const o = MIND.mindOption(g, W); assert.ok(o && !o.off, `${W.name}: ${o?.label}`); return luck(v, () => o.fn().opts[0].fn()); };
const visit = (g, region) => { for (const [id, n] of Object.entries(buildCityRoster(cityGenerator(region, {}).plan, region))) if (!g.S.npcs[id]) g.S.npcs[id] = n; };
// a fight that ends as said, for real unless meta says otherwise
function fight(g, { down = [], state = 'victory', meta = {} } = {}) {
  const S = g.S, units = [C.unitFromChar(S.player, 'ally', { uid: 'player' })];
  for (const id of S.party) { const c = S.companions[id]; units.push(c.monster ? g.monsterAlly(c) : C.unitFromChar(c, 'ally', { uid: id })); }
  for (const u of units) if (down.includes(u.uid)) { u.alive = false; u.hp = 0; }
  const foe = C.unitFromMonster('troll', 'enemy', { lvl: 30 }); if (state === 'victory') { foe.alive = false; foe.hp = 0; }
  const b = { units: [...units, foe], state, meta, results: () => ({ state, coin: 0, items: [], xp: 0, kills: [] }), log: [] };
  g.battle = b; g.battleView = { end() {} }; g.hidden = []; g.defeat = () => {}; g.mode = 'battle';
  g.endBattle(b);
}

test('the option: only with the dress on, only while it is unspent, and gone for good after one try', () => {
  const g = makeGame(), n = g.S.npcs.brita;
  assert.equal(optOf(g, n), undefined);
  wear(g);
  assert.equal(optOf(g, n).label, 'Mind Control');
  const text = optOf(g, n).fn().text;
  assert.match(text, /once, ever/);
  assert.match(text, /Chance: \d+%/);
  takeN(g, MIND.whoOf(n), 0.99); // it does not take
  assert.ok(!g.S.party.includes('brita'));
  assert.ok(MC.spent(g.S));
  assert.equal(optOf(g, n), undefined);
  assert.equal(optOf(g, g.S.npcs.enri), undefined);
  assert.ok(n.trust <= -30);
  // worn by one of your party, it is theirs to use
  const h = makeGame(); h.recruit(h.S.npcs.brita); h.S.companions.brita.equip.body = 'downfall_castle';
  assert.equal(optOf(h, h.S.npcs.lizzie).label, 'Mind Control');
});

test('the roll: 60%, your level over theirs, your Charisma; never sure, never hopeless', () => {
  const g = makeGame(), c = g.S.player, cha = CH.effAttrs(c).cha;
  const at = (lvl) => MC.oddsOf(c, lvl).p;
  assert.ok(Math.abs(at(1) - (0.6 + (cha - 10) / 100)) < 0.011);
  assert.ok(at(100) < at(30) && at(30) < at(1));
  assert.ok(at(100) >= MC.LEAST);
  c.asIs = { lvl: 100 }; assert.equal(at(1), MC.MOST); delete c.asIs;
});

test('never on Ainz, Momon or Albedo, nor on a child, your own people, or anyone travelling with someone', () => {
  const g = wear(makeGame()), S = g.S;
  for (const id of ['ainz', 'momon']) { const o = MIND.mindOption(g, MIND.whoOf(S.npcs[id])); assert.ok(o.off && /no hold/.test(o.label), id); }
  const al = MIND.mindOption(g, MIND.tombWho(g, { id: 'albedo', name: 'Albedo', p: { rank: 5 } })); assert.ok(al.off);
  assert.equal(MIND.mindOption(g, MIND.whoOf(S.npcs.nemu)), null);
  assert.equal(MIND.mindOption(g, MIND.whoOf({ ...S.npcs.brita, guildNPC: true })), null);
  assert.equal(MIND.mindOption(g, MIND.whoOf({ ...S.npcs.brita, romance: 4 })), null);
  assert.equal(MIND.mindOption(g, MIND.whoOf({ ...S.npcs.brita, inParty: true })), null);
  assert.equal(MIND.mindOption(g, MIND.whoOf({ ...S.npcs.frieren, fellow: 'someone' })), null);
  g.maxParty = () => 0;
  assert.ok(/no room/.test(MIND.mindOption(g, MIND.whoOf(S.npcs.brita)).label));
});

test('everyone else in the world can be taken: they join, fight, and are let go as they were', () => {
  const g = wear(makeGame()), S = g.S;
  for (const r of ['capital', 'dwarves', 'holy', 'arwintar', 'argland', 'theocracy']) visit(g, r);
  let n = 0; const kinds = new Set();
  // everyone with a name of their own in the story, a mentor or a guest, and one of every job
  const seen = new Set(), list = Object.values(S.npcs).filter((x) => { if (!x.alive) return false; const k = x.canon || x.traveler || x.mentor || x.rival ? x.id : x.role; if (seen.has(k)) return false; seen.add(k); return true; });
  for (const x of list) {
    clean(g); g.S.player.equip.body = 'downfall_castle';
    const W = MIND.whoOf(x), o = MIND.mindOption(g, W); if (!o || o.off) continue;
    luck(0, () => o.fn().opts[0].fn());
    assert.ok(S.party.includes(x.id), `${x.id} joined`);
    const c = S.companions[x.id];
    assert.ok(c.thrall && x.thrall && x.inParty, x.id);
    assert.ok(CH.totalLevel(c) >= 1 && CH.totalLevel(c) <= 100, `${x.id} level ${CH.totalLevel(c)}`);
    const u = c.monster ? g.monsterAlly(c) : C.unitFromChar(c, 'ally', { uid: x.id });
    assert.ok(u.maxHp > 0 && u.abilities.length, `${x.id} fights`);
    if (c.asIs) { kinds.add(x.id); assert.equal(CH.derived(c).maxHp, u.maxHp, `${x.id} shows the health they fight with`); }
    assert.ok(buildDialogue(g, 'companion', { id: x.id }).opts.some((y) => y.label === 'Let them go'));
    const inv = JSON.stringify(S.inv);
    g.dismiss(x.id);
    assert.ok(!S.party.includes(x.id) && !x.inParty && !x.thrall, x.id);
    assert.ok(x.traveler || !S.companions[x.id], `${x.id} is nobody's`);
    assert.equal(JSON.stringify(S.inv), inv, `${x.id}: nothing gained or lost`);
    n++;
  }
  assert.ok(n > 80, `${n} people`);
  assert.ok(kinds.has('gazef') && kinds.has('lupusregina'));
});

test('the Tomb\'s own: with everything they have, missing from their floor while you hold them, and it makes you the Tomb\'s enemy at once', () => {
  const g = wear(makeGame()), S = g.S;
  for (const id of ['cocytus', 'aura', 'mare', 'demiurge', 'sebas', 'pandora', 'yuri', 'cz', 'solution', 'entoma', 'narberal', 'victim', 'pestonya', 'shalltear']) {
    assert.ok(!NZ.armed(S), 'before Shalltear, the Guardians have no World Items');
    clean(g); S.player.equip.body = 'downfall_castle';
    Object.assign(NZ.naz(S), { stance: 'servant', heat: 0, huntDue: false }); NZ.addFavor(S, 300); S.factions.nazarick = 80;
    const W = MIND.tombWho(g, { id, name: FOLK[id]?.name || id, p: { rank: 4 } });
    assert.match(MIND.mindOption(g, W).fn().text, /enemy from that moment, whether it takes or not/);
    assert.ok(NZ.friendly(S), 'asking is nothing yet');
    takeN(g, W);
    const c = S.companions[W.id];
    assert.ok(S.party.includes(W.id), id);
    if (MONSTERS[id]) { assert.equal(CH.totalLevel(c), MONSTERS[id].lvl, id); assert.equal(c.monster, id); const u = g.monsterAlly(c); assert.equal(u.side, 'ally'); assert.deepEqual([...u.abilities].sort(), [...C.unitFromMonster(id, 'enemy', {}).abilities].sort(), `${id} fights with their whole kit`); }
    assert.ok(NZ.isFallen(S, id, S.t), `${id} is gone from their floor`);
    const foe = () => { assert.equal(NZ.naz(S).stance, 'enemy', id); assert.ok(NZ.intruder(S) && !NZ.friendly(S) && NZ.naz(S).heat >= 60 && S.factions.nazarick <= -60); };
    foe(); assert.ok(NZ.naz(S).huntDue);
    assert.ok(!CH.wearsGear(c) && !CH.canChooseAnew(c));
    assert.deepEqual(CH.gainXP(c, 5000), { xp: 0, levels: 0 });
    if (id === 'demiurge') { fight(g, { down: [W.id] }); } else g.dismiss(W.id);
    assert.ok(!S.party.includes(W.id) && !S.companions[W.id], `${id} is gone`);
    assert.ok(!NZ.isFallen(S, id, S.t));
    foe();
  }
  // a try that does not take, out in the world: the same
  clean(g); Object.assign(NZ.naz(S), { stance: 'servant', heat: 0, huntDue: false });
  takeN(g, MIND.whoOf(S.npcs.lupusregina), 0.99);
  assert.ok(!S.party.includes('lupusregina') && NZ.naz(S).stance === 'enemy');
  // someone who is not the Tomb's: nothing to do with it
  clean(g); NZ.naz(S).stance = 'servant'; takeN(g, MIND.whoOf(S.npcs.brita)); assert.equal(NZ.naz(S).stance, 'servant');
  // inside the Tomb its defenders come at once
  g.dismiss('brita'); clean(g); assert.ok(NZ.armed(S), 'and after Shalltear they had them'); delete S.flags['guardians.armed']; let bell = 0; g.tomb = { hostile: false, ents: [], alarm: () => { bell++; } };
  const end = takeN(g, MIND.tombWho(g, { id: 'aura', name: 'Aura Bella Fiora', p: { rank: 5 } }), 0.99);
  assert.ok(g.tomb.hostile); assert.equal(bell, 0); end.opts[0].fn(); assert.equal(bell, 1); g.tomb = null;
});

test('no trust while it lasts: nothing said or done moves them, and they join nothing for good', () => {
  const g = wear(makeGame()), S = g.S, n = S.npcs.gazef;
  const was = { trust: n.trust, aff: n.aff };
  takeN(g, MIND.whoOf(n));
  const talk = CV.topicMenu(g, n, { label: 'Back', fn: () => null });
  let said = 0;
  const walk = (node, d = 0) => { for (const o of node?.opts || []) if (o.label !== 'Back' && !o.off && d < 4 && said < 60) { said++; walk(o.fn(), d + 1); } };
  walk(talk);
  assert.ok(said > 5);
  assert.ok(n.trust <= was.trust && n.aff <= was.aff, `${n.trust} ${n.aff}`);
  assert.match(buildDialogue(g, 'companion', { id: 'gazef' }).sub, /Under your control/);
  S.guild = { name: 'G', base: 'er_forsale_a', founded: 0, members: [], npcBudgetUsed: 0 };
  assert.ok(!buildDialogue(g, 'companion', { id: 'gazef' }).opts.some((o) => /guild|lair|love|marry/i.test(o.label)));
  // the guests too: Frieren stays past three days, and learns no trust
  clean(g); const f = S.npcs.frieren, tr = trustOf(S, f); takeN(g, MIND.whoOf(f));
  assert.match(g.guestJoinErr('frieren', 'guild'), /under your control/);
  g.advanceTime(4 * DAY);
  assert.ok(S.party.includes('frieren'));
  assert.ok(trustOf(S, f) <= tr);
});

test('it breaks when they fall in a real fight, or your side is beaten in one; never in practice or an arena', () => {
  const g = wear(makeGame()), S = g.S, n = S.npcs.gazef;
  takeN(g, MIND.whoOf(n));
  fight(g, { down: ['gazef'], meta: { spar: true } }); assert.ok(S.party.includes('gazef'), 'practice');
  fight(g, { down: ['gazef'], meta: { arena: true }, state: 'defeat' }); assert.ok(S.party.includes('gazef'), 'arena');
  fight(g, { down: ['gazef'], meta: { unhurt: true } }); assert.ok(S.party.includes('gazef'), 'first to yield');
  fight(g, {}); assert.ok(S.party.includes('gazef'), 'a fight won on their feet');
  fight(g, { down: ['gazef'] });
  assert.ok(!S.party.includes('gazef') && n.alive && !n.thrall, 'down in a real one');
  assert.ok(n.hurtUntil > S.t && n.trust < 0);
  clean(g); takeN(g, MIND.whoOf(S.npcs.brita));
  fight(g, { state: 'defeat' });
  assert.ok(!S.party.includes('brita'), 'your side beaten');
});

test('their things go with them, and yours come back to you', () => {
  const g = wear(makeGame()), S = g.S;
  takeN(g, MIND.whoOf(S.npcs.brita));
  const c = S.companions.brita, own = Object.entries(c.equip).filter(([, x]) => x);
  assert.ok(own.length);
  const [slot, it] = own.find(([k]) => k === 'main') || own[0];
  // you take their weapon, and give them one of yours
  c.equip[slot] = null; CH.invAdd(S.inv, it, 1);
  c.equip.acc1 = 'frieren_drops';
  g.dismiss('brita');
  assert.equal(CH.invCount(S.inv, it), 0, 'theirs went back with them');
  assert.equal(CH.invCount(S.inv, 'frieren_drops'), 1, 'yours came back');
});

test('the story goes round someone you hold: Shalltear at the cave, and Cocytus at the lake', () => {
  const g = wear(makeGame()), S = g.S;
  takeN(g, MIND.tombWho(g, { id: 'shalltear', name: 'Shalltear Bloodfallen', p: { rank: 5 } }));
  g.advanceTime(13 * DAY - S.t);
  assert.equal(outcome(S, 'hideout_massacre'), 'controlled');
  assert.equal(outcome(S, 'world_item'), 'controlled');
  assert.ok(!S.flags['hideout.massacre'] && !S.flags['tob.clearing']);
  g.advanceTime(3 * DAY);
  assert.notEqual(outcome(S, 'shalltear_duel'), 'story');
  void resolveEvent; void HOUR;
});

test('it is all in the save', () => {
  const g = wear(makeGame()), S = g.S;
  takeN(g, MIND.tombWho(g, { id: 'cocytus', name: 'Cocytus', p: { rank: 5 } }));
  S.pos = { ...g.player.body.pos };
  const T = JSON.parse(JSON.stringify(S)), h = makeGame(); h.loadState(T);
  assert.ok(h.S.party.includes('cocytus') && MC.spent(h.S));
  assert.equal(CH.totalLevel(h.S.companions.cocytus), 100);
  assert.equal(CH.derived(h.S.companions.cocytus).maxHp, h.monsterAlly(h.S.companions.cocytus).maxHp);
  assert.ok(NZ.isFallen(h.S, 'cocytus', h.S.t));
});

test('nobody with a World Item equipped can be taken, until it is off them', () => {
  const g = wear(makeGame()), S = g.S, no = /World Item .* turns it aside/;
  // someone on their own road, with a World weapon you once gave them; it does not matter which slot
  const rim = S.npcs.rimuru, W = () => MIND.whoOf(rim);
  assert.equal(MIND.mindOption(g, W()).label, 'Mind Control');
  const was = rim.traveler.equip.weapon;
  rim.traveler.equip.weapon = 'aeonwell';
  const o = MIND.mindOption(g, W()); assert.ok(o.off && no.test(o.label), o.label);
  rim.traveler.equip.weapon = was; rim.traveler.equip.acc1 = 'ouroboros';
  assert.ok(MIND.mindOption(g, W()).off);
  // put on after you had begun to ask: the try is not spent, and nothing happens
  delete rim.traveler.equip.acc1;
  const ask = MIND.mindOption(g, W()).fn(); rim.traveler.equip.weapon = 'aeonwell';
  assert.equal(luck(0, () => ask.opts[0].fn()), null);
  assert.ok(!S.party.includes('rimuru') && !MC.spent(S));
  rim.traveler.equip.weapon = was;
  assert.equal(MIND.mindOption(g, W()).label, 'Mind Control');
  // one of the Tomb's, by what they carry into a fight; and no more once it was taken from them
  const T = MIND.tombWho(g, { id: 'cocytus', name: 'Cocytus', p: { rank: 5 } });
  assert.equal(MIND.mindOption(g, T).label, 'Mind Control', 'before Ainz has armed them');
  S.flags['guardians.armed'] = 1;
  for (const id of ['cocytus', 'demiurge', 'aura', 'mare', 'shalltear']) assert.ok(no.test(MIND.mindOption(g, MIND.tombWho(g, { id, name: id, p: { rank: 5 } })).label), id);
  assert.equal(MIND.mindOption(g, MIND.tombWho(g, { id: 'sebas', name: 'Sebas', p: {} })).label, 'Mind Control', 'he was given none');
  (S.canonGot ||= {}).billion_blades = true;
  assert.equal(MIND.mindOption(g, T).label, 'Mind Control');
  // looking at who can be taken takes nothing from the world
  const got = JSON.stringify(S.canonGot); for (const n of Object.values(S.npcs)) if (n.alive) MIND.mindOption(g, MIND.whoOf(n));
  assert.equal(JSON.stringify(S.canonGot), got);
});

test('Ainz arms his Floor Guardians with the guild\'s own World Items once Shalltear\'s mind has been taken by one', () => {
  const { GUARDIAN_ARMS } = TRE, has = (g, id) => (MONSTERS[id].carries || []).filter((x) => ITEMS[x].worldItem && NZ.holdsNow(g.S, id, x));
  assert.deepEqual(GUARDIAN_ARMS, { aura: 'depiction_nature_society', mare: 'avarice_generosity', shalltear: 'eighth_floor_item', cocytus: 'billion_blades', demiurge: 'hygieia_chalice' });
  for (const [id, it] of Object.entries(GUARDIAN_ARMS)) { assert.ok(MONSTERS[id].carries.includes(it), id); assert.ok(ITEMS[it].worldItem && ITEMS[it].rarity === 'world', it); assert.equal(NZ.armsBearer(it), id); }
  // what they bring into a fight, before and after the story's day for it
  const inFight = (g, id) => { const u = C.unitFromMonster(id, 'enemy', { uid: id }); u.carries = u.carries.filter((x) => NZ.holdsNow(g.S, id, x)); return u.carries; };
  const g = makeGame(), S = g.S;
  for (const id of Object.keys(GUARDIAN_ARMS)) assert.deepEqual(has(g, id), [], `${id} before`);
  assert.deepEqual(inFight(g, 'shalltear').sort(), ['shalltear_plate', 'spuit_lance']);
  assert.ok(has(g, 'ainz').includes('avarice_generosity') && has(g, 'albedo').includes('ginnungagap'), 'Ainz has the gauntlets until then');
  g.advanceTime(15 * DAY - S.t);
  assert.equal(outcome(S, 'god_battle'), 'story');
  assert.ok(NZ.armed(S) && S.flags['guardians.armed'] && S.chronicle.some((c) => /World Items in his Floor Guardians' hands/.test(c.text)));
  for (const [id, it] of Object.entries(GUARDIAN_ARMS)) assert.deepEqual(has(g, id), [it], id);
  assert.ok(!has(g, 'ainz').includes('avarice_generosity') && has(g, 'albedo').includes('ginnungagap'));
  delete S.flags['guardians.armed']; assert.ok(NZ.armed(S), 'a save from before this, past that day');
  // one you have is not theirs
  S.canonGot = { depiction_nature_society: 1 }; assert.deepEqual(has(g, 'aura'), []);
  // Shalltear killed before he could raise her: he never does it; taken by your own hand: at once
  const k = makeGame(); k.S.outcomes = { god_battle: { how: 'no_shalltear' } }; k.S.arcsDone.god_battle = 1; assert.ok(!NZ.armed(k.S));
  const h = wear(makeGame()); takeN(h, MIND.tombWho(h, { id: 'shalltear', name: 'Shalltear Bloodfallen', p: { rank: 4 } }));
  assert.ok(NZ.armed(h.S)); assert.deepEqual(has(h, 'aura'), ['depiction_nature_society']);
  assert.ok(!Object.values(h.S.companions.shalltear.equip || {}).some(Boolean) && !(h.monsterAlly(h.S.companions.shalltear).carries || []).length, 'she has nothing of it herself');
  // Ainz is never without one: the orb in his ribs
  for (const id of ['ainz', 'ainz_warrior', 'momon']) assert.equal(C.unitFromMonster(id, 'enemy', {}).worldItem, true, id);
});

test('Depiction of Nature and Society: the field becomes the painted world they bear least, nobody leaves it, and a World Item keeps its bearer out', () => {
  const grid = () => ({ w: 13, h: 11, ox: 0, oz: 0, height: new Int16Array(143).fill(20), blocked: new Uint8Array(143), water: new Uint8Array(143), blockH: new Float32Array(143) });
  const field = (side = 'ally') => {
    const me = C.unitFromChar(makeGame().S.player, 'ally', { uid: 'me' }), pal = C.unitFromMonster('ogre', 'ally', { uid: 'pal' }), foes = [C.unitFromMonster('troll', 'enemy', { uid: 'a' }), C.unitFromMonster('troll', 'enemy', { uid: 'b' })];
    me.abilities.push('painted_world'); for (const u of [me, ...foes]) { u.maxHp = u.hp = 9000; }
    const b = new C.Battle({ grid: grid(), seed: 5, allies: [me, pal], enemies: foes, inv: [] });
    b.log = []; const em = b.emit; b.emit = (e) => { b.log.push(e); return em.call(b, e); };
    return { b, me, pal, foes };
  };
  for (const [bad, id] of [['fire', 'burn'], ['cold', 'slow'], ['lightning', null]]) {
    const { b, me, pal, foes } = field();
    for (const f of foes) { f.resist = { fire: 1, cold: 1, lightning: 1, [bad]: 1.5 }; f.immune = []; }
    foes[1].worldItem = true;
    b.cur = me; me.acted = false;
    assert.ok(b.act(me, 'painted_world', me.x, me.z), 'cast');
    assert.ok(foes[0].hp < 9000 && foes[1].hp === 9000 && pal.hp === pal.maxHp, `${bad}: the foe with no World Item, and only him`);
    if (id) assert.ok(foes[0].statuses.some((s) => s.id === id), id);
    assert.ok(foes[0].statuses.some((s) => s.id === 'dimlock'));
    assert.ok(b.log.some((e) => e.label === 'Depiction of Nature and Society') && b.canUse(me, 'painted_world'), 'once a battle');
    assert.ok(b.taShutIn(foes[0]) && !b.taShutIn(me), 'they are shut in; you are not');
    b.canFlee = true; const side = me.side; me.side = 'enemy'; b.painted.side = 'ally'; me.acted = false;
    b.tryFlee(me); assert.ok(b.state === 'active' && !me.acted && b.log.some((e) => /only more of the painting/.test(e.text || '')), 'running gets you nowhere, and costs nothing');
    me.side = side; b.round += 4; assert.ok(b.taShutIn(foes[0]), 'it holds for five rounds'); b.round += 1; assert.ok(!b.taShutIn(foes[0]), 'and then it lets go');
  }
});
