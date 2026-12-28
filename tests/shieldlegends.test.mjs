// The three Legendary shields and the World one (data/shieldlegends.js, #448), and the rule of the guardian who keeps it
// (rpg/shieldrules.js), checked by hand. His whole fights on Auto are in tests/bosses.test.mjs, and what every Legend has
// to pass is in tests/legends.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES, STATUS_NAMES } = await import('../js/data/abilities.js');
const { BOSSES, BOSS_IDS } = await import('../js/data/bosses.js');
const { STORY_RECRUITS } = await import('../js/data/story_recruits.js');
const { RELIC_SITES, LEGEND_KINDS, LEGEND_SHOPS, legendOf } = await import('../js/data/legends.js');
const { SHIELD_SPECS, SHIELD_LEGEND_DROPS } = await import('../js/data/shieldlegends.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { SHOP_RANKS } = await import('../js/data/treasure.js');
const { KNOCKS, SHELL, NECK } = await import('../js/rpg/shieldrules.js');
const { SIGNATURE, signatureGrid } = await import('../js/render/signature.js');
const { lookForChar } = await import('../js/game/entities.js');
const { humanoid } = await import('../js/render/models.js');
const { GAMES } = await import('../js/game/guardtalk.js');
const { RNG } = await import('../js/core/math.js');

const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const flatGrid = (w = 20, h = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
function recruit(id, lv) {
  const R = STORY_RECRUITS[id], c = CH.newCharacter({ id, fixedKit: true, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex } });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) { if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true); else { c.pendingLevels++; CH.addClassLevel(c, cls); } }
  Object.assign(c.equip, R.equip || {});
  const k = Object.keys(c.classes);
  for (let i = 0; i < 200 && CH.totalLevel(c) < lv; i++) { c.pendingLevels++; CH.addClassLevel(c, k[CH.totalLevel(c) % k.length]); }
  CH.restore(c);
  return c;
}
const ofRule = (r) => BOSS_IDS.find((id) => BOSSES[id].rule === r);
// a fight with a rule's guardian: him in the middle of an open field, you well apart along the near edge
function fight(rule, mods = {}) {
  const p = recruit('brain', 85); p.isPlayer = true;
  const allies = [unitFromChar(p, 'ally', { uid: 'player', controlled: false }), unitFromChar(recruit('clementine', 85), 'ally', { controlled: false }), unitFromChar(recruit('hamsuke', 85), 'ally', { controlled: false })];
  const b = new Battle({ grid: flatGrid(), seed: 7, allies, enemies: [unitFromMonster(ofRule(rule), 'enemy', { uid: 'boss' })], inv: [], bossMods: mods });
  const B = b.units.find((u) => u.uid === 'boss'), us = b.units.filter((u) => u.side === 'ally');
  const said = (label) => b.events.some((e) => e.label === label || e.title === label);
  const turn = (u) => { b.events.length = 0; b.skipTurn = false; b.turn = (b.turn || 0) + 1; b.cur = u; b.bqStartTurn(u); return b.skipTurn; };
  const hit = (v, t, n, o = {}) => { const h = t.hp; b.damage(t, n, 'slash', v, o); return h - t.hp; };
  const place = (u, x, z) => { u.x = x; u.z = z; };
  place(B, 10, 10); us.forEach((u, i) => place(u, 3 + i * 7, 1));
  b.events.length = 0;
  return { b, B, us, hero: us[0], said, turn, hit, place, over: (u) => b.bqEndTurn(u) };
}

const IDS = SHIELD_SPECS.map((x) => x[2]);
test('three Legendary shields and a World one: each stronger than the last, and than any plain shield', () => {
  assert.deepEqual(IDS, ['A', 'B', 'C', 'W'].map((t) => legendOf('shield', t))); assert.ok(LEGEND_KINDS.includes('shield'));
  const plain = Object.values(ITEMS).filter((i) => i.type === 'shield' && !i.legendTier);
  let last = Math.max(...plain.map((i) => i.def)), low = Math.max(...plain.map((i) => i.mdef || 0));
  for (const id of IDS) {
    const it = ITEMS[id]; assert.equal(it.slot, 'off'); assert.ok(it.def > last && it.mdef > low, id); last = it.def; low = it.mdef;
    assert.ok(it.mods.traits.includes('block'), id + ' teaches blocking'); assert.equal(it.rarity, id === 'hearthwall' ? 'world' : 'legend');
    // the card says what each does, and never a bare number
    for (const r of CH.itemStats(it)) assert.ok(!/undefined|NaN|^\+?0\.\d+$/.test(r.value), `${id}: ${r.label} ${r.value}`);
  }
  const card = (id) => CH.itemStats(ITEMS[id]).map((r) => `${r.label}: ${r.value}`).join('\n');
  assert.match(card('innkeepers_table'), /Friends within 2 cells take 10% less/); assert.match(card('keep_off_the_roses'), /takes 25% of the damage back/); assert.match(card('piece_of_the_hill'), /30% less often/);
  // where they are: one sold, one dropped, one the guardian's own, one in his chest
  assert.ok(LEGEND_SHOPS.some((s) => s.includes('innkeepers_table') || s[2]?.includes?.('innkeepers_table')) && SHOP_RANKS.inn_fine);
  for (const m of Object.keys(SHIELD_LEGEND_DROPS)) assert.ok(MONSTERS[m].loot.some(([i]) => i === 'keep_off_the_roses'), m);
  const s = RELIC_SITES.find((x) => x.kind === 'shield'); assert.equal(s.weapon, 'hearthwall');
  for (const o of RELIC_SITES) if (o !== s) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) > 60, o.name);
});

test('worn, they do what they say: blocking for someone who never learned it, thorns, and friends sheltered', () => {
  const at = (off, seed = 3) => {
    const c = recruit('clementine', 90); c.equip.main = 'dagger_steel'; c.equip.off = off; CH.restore(c);
    const u = unitFromChar(c, 'ally', { uid: 'me', controlled: false }), foe = unitFromMonster('ogre', 'enemy', { uid: 'foe', lvl: 85 }), pal = unitFromMonster('ogre', 'ally', { uid: 'pal', lvl: 60 });
    const b = new Battle({ grid: flatGrid(), seed, allies: [u, pal], enemies: [foe], inv: [] }); const [U, F, P] = ['me', 'foe', 'pal'].map((i) => b.units.find((x) => x.uid === i));
    Object.assign(U, { x: 5, z: 5, fx: 1, fz: 0 }); Object.assign(F, { x: 6, z: 5, fx: -1, fz: 0 }); Object.assign(P, { x: 5, z: 6 }); return { b, U, F, P, c };
  };
  const rate = (off) => { const { b, U, F } = at(off); let n = 0; for (let i = 0; i < 600; i++) if (b.blocks(F, U)) n++; return n / 600; };
  assert.equal(rate(null), 0); assert.ok(Math.abs(rate('hearthwall') - 0.25) < 0.06);
  const { b, U, F, P, c } = at('hearthwall'); assert.ok(U.abilities.includes('room_for_everybody'));
  // (the same person without it: another Clementine would have other passives)
  const bare = unitFromChar({ ...c, equip: { ...c.equip, off: null } }, 'ally', { uid: 'bare' }); assert.ok(U.maxHp > bare.maxHp * 1.1 && U.s.def > bare.s.def + 15 && U.resist.slash < 0.8);
  const A = ABILITIES.room_for_everybody; U.sp = U.maxSp = 99; b.cur = U; U.acted = false; b.act(U, 'room_for_everybody', U.x, U.z);
  for (const x of [U, P]) for (const id of ['fortress', 'def_up', 'regen']) assert.ok(b.has(x, id), `${x.uid} ${id}`);
  assert.ok(!b.has(F, 'fortress')); assert.match(A.desc, /half damage.*25% more Defence.*5% HP/);
  const r = at('keep_off_the_roses'), h = r.F.hp; r.b.cur = r.F; r.F.acted = false; r.F.s.acc = 400; r.U.s.counter = 0; for (let i = 0; i < 4; i++) { r.F.acted = false; r.b.act(r.F, 'attack', r.U.x, r.U.z); } assert.ok(r.F.hp < h, 'the roses bite');
});

test('every one of them can be drawn, in the hand of a detailed figure and of a plain one', () => {
  for (const id of IDS) {
    assert.ok(SIGNATURE[id]?.shield, id); assert.equal(!!SIGNATURE[id].world, id === 'hearthwall'); assert.ok(signatureGrid(id).size > 60, id);
    const c = recruit('climb' in STORY_RECRUITS ? 'climb' : 'brain', 90); c.equip.main = 'longsword_steel'; c.equip.off = id; const look = lookForChar(c); assert.equal(look.shield, id);
    assert.ok(humanoid({ ...look, seed: 3 }).isObject3D, id);
  }
});

test('Grandfather Underhouse: three knocks between his turns, and the fourth sends him in; nobody knocks and his neck comes out', () => {
  assert.equal(new Set(BOSS_IDS.map((id) => BOSSES[id].rule)).size, BOSS_IDS.length);
  for (const s of ['in_shell', 'neck_out']) assert.ok(STATUS_NAMES[s], s);
  const { b, B, us, hero, said, turn, hit, place } = fight('into_the_shell');
  turn(B); const knock = (v, n = 300) => { b.turn++; b.cur = v; return hit(v, B, n); };
  B.hp = B.maxHp; const plain = knock(hero); hit(hero, B, 300); assert.equal(B.bqd.knocks, 1, 'the second blow of the same attack is not another knock');
  knock(us[1]); knock(us[2]); assert.equal(B.bqd.knocks, KNOCKS); assert.ok(b.bqMarks().length === 8 && !b.has(B, 'in_shell'));
  place(hero, 11, 10); const in1 = knock(us[1]); b.bqFlush?.(); assert.ok(Math.abs(in1 / plain - SHELL) < 0.02, `${in1} ${plain}`); assert.ok(b.has(B, 'in_shell') && said('Into the shell'));
  assert.ok(cheb(hero, B) > 1, 'whoever stood beside him is pushed back');
  // damage over time is not a knock, and he is out again on his turn
  turn(B); assert.ok(!b.has(B, 'in_shell') && said('Out again')); b.turn++; b.damage(B, 50, 'poison', hero, { dot: true }); assert.equal(B.bqd.knocks, 0);
  // a turn with no knock at all
  turn(B); assert.ok(b.has(B, 'neck_out') && said('Neck out')); const out = knock(hero); assert.ok(Math.abs(out / plain - NECK) < 0.02);
  turn(B); assert.ok(!b.has(B, 'neck_out'));
  const p = fight('into_the_shell', { patient: true }); assert.ok(p.b.has(p.B, 'neck_out')); p.turn(p.B); assert.ok(p.b.has(p.B, 'neck_out'), 'through his first turn'); p.b.turn++; p.hit(p.hero, p.B, 100); p.turn(p.B); assert.ok(!p.b.has(p.B, 'neck_out'));
  const s = fight('into_the_shell', { startled: true }); assert.ok(s.b.has(s.B, 'in_shell')); s.turn(s.B); assert.ok(!s.b.has(s.B, 'in_shell'));
});

test('hearing him out: the chimney says whether he has finished', () => {
  const run = (seed, right) => {
    const mid = 'grandfather_underhouse', D = BOSSES[mid], out = {}, done = (mods, text) => { out.mods = mods; out.text = text; return { text }; };
    let node = GAMES[D.game].play({ g: {}, S: {}, D, mid, name: 'Grandfather Underhouse', rng: new RNG(seed), done, party: () => [], lead: () => ({ name: 'Wren' }), fight() {}, node() {} }), n = 0;
    while (!out.mods && n++ < 5) { const puff = /puff of smoke/.test(node.text.split('\n\n').at(-1)); node = node.opts.find((o) => (o.label === 'Wait') === (right ? puff : !puff)).fn(); }
    return { ...out, n };
  };
  for (let s = 1; s <= 12; s++) { const w = run(s, true); assert.ok(w.mods.patient && w.n === 3, `${s}`); const l = run(s, false); assert.ok(l.mods.startled && l.n === 1); }
});

test('a ward on a piece of gear never undoes a better one that its bearer had already', () => {
  const make = (race, off) => { const c = CH.newCharacter({ fixedKit: true, name: 'A', sex: 'm', race, cls: 'jb_warrior', isPlayer: true, attrs: { str: 14, dex: 10, con: 14, int: 10, wis: 10, cha: 10 } }); while (CH.totalLevel(c) < 85) { c.pendingLevels = 1; const k = Object.keys(c.classes); CH.addClassLevel(c, k[CH.totalLevel(c) % k.length], true); if (c.pendingLevels) break; } c.equip.off = off; return CH.derived(c).resist; };
  for (const [race, dt] of [['ghost', 'slash'], ['ghost', 'blunt'], ['slime', 'pierce'], ['skeleton', 'pierce']]) { const own = make(race, null)[dt]; assert.ok(own <= 0.5, race); assert.equal(make(race, 'hearthwall')[dt], own, `${race} ${dt}`); }
  assert.equal(make('human', 'hearthwall').pierce, 0.75);
});

test('the tortoise has his hill to himself: well away from every place where people live', async () => {
  const { PLACES } = await import('../js/world/geo.js'), s = RELIC_SITES.find((x) => x.kind === 'shield');
  for (const [k, p] of Object.entries(PLACES)) if (Number.isFinite(p.x)) assert.ok(Math.hypot(p.x - s.x, p.z - s.z) > 90, k);
});
