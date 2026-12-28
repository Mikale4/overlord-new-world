// Hellsing the Revenant in a fight (#429; js/data/hellsing.js, js/rpg/revenant.js): his eight arts, Eclipse Form and what
// it costs, Purgatory brought here, what he gets back up from, the half of him that death mends, and the gear that is his.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/world/world.js');
const { Battle, unitFromMonster, unitFromChar } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const { buildHellsing, pendantOn } = await import('../js/sim/hellsing.js');
const { buildTrapTrick } = await import('../js/sim/traptrick.js');
const H = await import('../js/data/hellsing.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { ITEMS } = await import('../js/data/items.js');
const { TREE_CLASSES } = await import('../js/data/tree.js');

const grid = (n = 16) => ({ w: n, h: n, ox: 0, oz: 0, height: new Int16Array(n * n), blocked: new Uint8Array(n * n), water: new Uint8Array(n * n), blockH: new Float32Array(n * n) });
const man = (lvl = 95, equip = null) => { const c = buildHellsing(lvl); if (equip) Object.assign(c.equip, equip); CH.restore(c); return c; };
// him at (4,8), the others where they are put
function fight(c, foes = [['ogre', 60, 9, 8]], o = {}) {
  const u = unitFromChar(c, 'ally', { uid: 'hs' });
  const enemies = foes.map(([id, lvl], i) => unitFromMonster(id, 'enemy', { lvl, uid: 'e' + i }));
  const b = new Battle({ grid: grid(), seed: o.seed || 5, allies: [u, ...(o.allies || [])], enemies, inv: [] });
  u.x = 4; u.z = 8; foes.forEach(([, , x, z], i) => { enemies[i].x = x; enemies[i].z = z; enemies[i].hp = enemies[i].maxHp = enemies[i].maxHp * (o.tough || 1); });
  return { b, u, e: enemies };
}
const cast = (b, u, id, x, z) => { b.cur = u; u.acted = false; u.cds = {}; u.mp = u.maxMp; u.sp = u.maxSp; const r = b.act(u, id, x, z); assert.ok(!r?.err, `${id}: ${r?.err}`); return r; };
const has = (u, id) => u.statuses.some((s) => s.id === id);

test('his eight arts come with his level, and each says in numbers what it does', () => {
  const at = { bloodsense: 1, crimson_step: 1, silver_judgment: 10, chains_of_absolution: 25, death_denied: 40, sanguine_dominion: 55, eclipse_form: 70, requiem_of_the_damned: 90 };
  for (const [id, lvl] of Object.entries(at)) {
    assert.ok(CH.knownAbilities(buildHellsing(lvl)).includes(id), `${id} at ${lvl}`);
    if (lvl > 1) assert.ok(!CH.knownAbilities(buildHellsing(lvl - 1)).includes(id), `${id} not before ${lvl}`);
    assert.match(ABILITIES[id].desc, /\d/, id);
  }
  const c = buildHellsing(100); assert.equal(CH.totalLevel(c), 100);
  assert.ok(CH.knownAbilities(c).includes('purgatory') && CH.knownAbilities(c).includes('into_purgatory') && CH.knownAbilities(c).includes('gate_of_wretches'));
  const own = Object.values(TREE_CLASSES).filter((t) => /^(gb|ga|gw)_/.test(t.id || '') && t.tree.who === 'hellsing');
  if (own.length) assert.equal(own.length, 42);
});

test('Bloodsense finds what hides; Crimson Step puts him at a foe\'s back, for blood', () => {
  const { b, u, e } = fight(man(), [['ogre', 60, 9, 8]], { tough: 9 });
  e[0].statuses.push({ id: 'hidden', turns: 9 }); b.hsStartTurn(u); assert.ok(!has(e[0], 'hidden'));
  e[0].fx = -1; e[0].fz = 0; const hp = u.hp; cast(b, u, 'crimson_step', 9, 8);
  assert.deepEqual([u.x, u.z], [10, 8], 'behind it'); assert.ok(u.hp < hp);
});

test('Chains hold, Silver Judgment sears, Sanguine Dominion bleeds a crowd and mends him', () => {
  const { b, u, e } = fight(man(), [['ogre', 60, 7, 8], ['ogre', 60, 7, 9], ['ogre', 60, 6, 6]], { tough: 9 });
  cast(b, u, 'chains_of_absolution', 7, 8); assert.ok(b.events.some((x) => x.type === 'act' && x.ability === 'chains_of_absolution'));
  const was = e.map((x) => x.hp); cast(b, u, 'silver_judgment', 7, 8); assert.ok(e[0].hp < was[0]);
  u.hp = Math.round(u.maxHp / 3); const low = u.hp; cast(b, u, 'sanguine_dominion', u.x, u.z);
  assert.ok(e.filter((x) => has(x, 'bleed')).length >= 2); assert.ok(has(u, 'shield')); const now = e.map((x) => x.hp);
  cast(b, u, 'sanguine_dominion', u.x, u.z); assert.ok(e.some((x, i) => x.hp < now[i]), 'their own blood tears at them'); assert.ok(u.hp > low);
});

test('Requiem of the Damned rings louder for every one who has fallen', () => {
  const hit = (dead) => { let sum = 0; for (let s = 1; s < 9; s++) { const { b, u, e } = fight(man(), [['ogre', 60, 7, 8], ...Array.from({ length: 4 }, (_, i) => ['ogre', 60, 12, i * 2])], { tough: 20, seed: s }); for (let i = 1; i <= dead; i++) e[i].alive = false; const hp = e[0].hp; cast(b, u, 'requiem_of_the_damned', u.x, u.z); sum += hp - e[0].hp; } return sum; };
  assert.ok(hit(4) > hit(0) * 1.3);
});

test('Eclipse Form: faster and crueller, three arts turn into others, it burns him, and holy things and heals go wrong', () => {
  const { b, u, e } = fight(man(95, { acc: null }), [['ogre', 60, 12, 14]], { tough: 9 });
  const S = { ...u.s }, abs = [...u.abilities], holy = u.resist.holy ?? 1;
  cast(b, u, 'eclipse_form', u.x, u.z);
  assert.ok(u.ecl && has(u, 'eclform')); assert.equal(u.s.move, S.move + H.ECLIPSE.move); assert.ok(Math.abs(u.resist.holy - holy * H.ECLIPSE.holy) < 1e-9);
  for (const [from, to] of Object.entries(H.ECLIPSE_SWAP)) assert.ok(u.abilities.includes(to) && !u.abilities.includes(from), to);
  assert.equal(b.canUse(u, 'eclipse_form')?.ok ?? false, false);
  u.hp = 100; b.heal(e[0], 50, u); assert.equal(u.hp, 100, 'a heal does not take');
  u.hp = 5; b.hsEndTurn(u); assert.ok(u.hp >= 1, 'it never kills him itself');
  u.hp = u.maxHp; b.hsEndTurn(u); assert.equal(u.hp, u.maxHp - Math.round(u.maxHp * H.ECLIPSE.loss));
  // the end of it
  u.statuses = u.statuses.filter((s) => s.id !== 'eclform'); b.hsEndTurn(u);
  assert.equal(u.ecl, null); assert.equal(u.s.move, S.move); assert.equal(u.s.crit, S.crit); assert.deepEqual(u.abilities, abs); assert.equal(u.resist.holy ?? 1, holy);
  assert.ok(has(u, 'slow') && has(u, 'atk_down') && u.thirst);
});

test('the Thirst afterwards takes the nearest, friend or foe, unless the pendant is on him', () => {
  for (const [acc, turned] of [[null, true], ['last_dawn', false]]) {
    const pal = unitFromMonster('ogre', 'ally', { lvl: 50, uid: 'pal' });
    const { b, u } = fight(man(95, { acc1: acc }), [['ogre', 60, 13, 14]], { allies: [pal] }); pal.x = 5; pal.z = 8;
    u.thirst = true; b.hsStartTurn(u);
    assert.equal(has(u, 'charm'), turned, String(acc)); assert.equal(u.thirst, false);
  }
});

test('Death Denied: once a battle he gets up again, with less of him; Purgatory spits him out before that', () => {
  const { b, u, e } = fight(man(), [['bandit', 60, 5, 8]], { tough: 9 });
  const full = u.maxHp; u.hp = 0; assert.ok(b.hsSave(u)); assert.equal(u.maxHp, Math.round(full * (1 - H.DENIED.cost))); assert.equal(u.hp, Math.round(full * H.DENIED.hp));
  assert.ok(e[0].x > 5, 'thrown back'); u.hp = 0; assert.ok(!b.hsSave(u), 'only once');
  const f = fight(man(), [['ogre', 60, 9, 8]]); cast(f.b, f.u, 'purgatory', f.u.x, f.u.z); assert.ok(f.b.hsDom);
  f.u.hp = 0; assert.ok(f.b.hsSave(f.u)); assert.equal(f.u.hp, Math.round(f.u.maxHp * H.PURGATORY.up)); assert.equal(f.b.hsDom, null, 'and it closes behind him'); assert.ok(!f.u.denied, 'his own refusal is still unspent');
});

test('Purgatory: the field changes for some rounds, things crawl out of it, and Wonderland gives way to it', () => {
  const { b, u, e } = fight(man(), [['ogre', 60, 11, 8], ['ogre', 60, 11, 10]], { tough: 40 });
  cast(b, u, 'purgatory', u.x, u.z);
  assert.ok(b.events.some((x) => x.type === 'phase' && x.dom === 'open' && x.world === 'purgatory'));
  assert.ok(has(u, 'purglord') && has(e[0], 'purgfoe')); assert.ok(b.units.some((v) => v.summoner === 'hs' && H.PURGATORY_MONSTERS[v.mid]));
  let i = 0; while (b.hsDom && b.state === 'active' && i++ < 400) { const x = b.next(); if (!x) break; b.runAI(x); }
  assert.equal(b.hsDom, null); assert.ok(b.round <= 1 + H.PURGATORY.rounds + 1); assert.ok(!b.units.some((v) => v.statuses.some((s) => s.pur)));
  const tt = unitFromChar(buildTrapTrick(95), 'enemy', { uid: 'tt' }), { b: B, u: h } = fight(man(), [['ogre', 60, 12, 8]]); B.add?.(tt); tt.x = 13; tt.z = 13;
  if (tt.abilities.includes('wonderland')) { cast(B, tt, 'wonderland', 13, 13); assert.ok(B.tkDom); assert.ok(B.clashWhy(h), 'she is the faster of the two: hers holds (tests/clash)');
    h.s.speed = 400; cast(B, h, 'purgatory', 4, 8); assert.ok(!B.tkDom && B.hsDom, 'one world at a time'); }
});

test('Into Purgatory: gone for a turn, up out of the ground with the fire; the Gate lets out no more than four', () => {
  const { b, u, e } = fight(man(), [['ogre', 60, 9, 8]], { tough: 30 });
  cast(b, u, 'into_purgatory', 8, 8); assert.ok(u.below && u.stowed); const hp = e[0].hp; b.hsStartTurn(u); assert.ok(!u.stowed && !u.below); assert.deepEqual([u.x, u.z], [8, 8]); assert.ok(e[0].hp < hp);
  for (let i = 0; i < 6; i++) if (b.canUse(u, 'gate_of_wretches') && !b.hsWhy(u, ABILITIES.gate_of_wretches)) cast(b, u, 'gate_of_wretches', 6, 6);
  const mine = b.units.filter((v) => v.alive && v.summoner === 'hs').length; assert.ok(mine >= 1 && mine <= H.WRETCHES.most);
});

test('Between Two Bloods: holy heals and dark ones both mend him, and a quarter of the death dealt him comes back', () => {
  const { b, u } = fight(man()); assert.ok(u.passives.includes('uq_dhampir'));
  u.hp = 100; b.heal(u, 200, u); assert.ok(u.hp >= 290, 'mends as the living do');
  u.hp = 200; u.otherHalf = 40; b.hsStartTurn(u); assert.ok(u.hp > 200); assert.equal(u.otherHalf, 0);
});

test('his gear is his alone, grows with him, and brings its own arts', () => {
  const c = man(70), arts = { betsy: ['goodnight'], mercy_and_judgment: ['mercy_round', 'judgment_round'], absolution: ['last_rites'], chains_of_penance: ['penance'] };
  for (const [id, L] of Object.entries(arts)) {
    c.equip.main = id; const u = unitFromChar(c, 'ally', { uid: 'x' }); for (const a of L) assert.ok(u.abilities.includes(a), `${id}: ${a}`);
    const low = man(5, { main: id }), high = man(95, { main: id }); assert.ok(CH.derived(high).dmg[0] > CH.derived(low).dmg[0] * 1.5, `${id} grows`);
    const other = CH.newCharacter({ name: 'x', sex: 'm', race: 'human', cls: 'jb_ranger', fixedKit: true }); assert.ok(CH.equipProblem(other, id, 'main'), `${id} is his`);
  }
  assert.ok(ITEMS.last_dawn.calms); assert.equal(ITEMS.betsy.vis.weapon, 'shotgun');
});

test('left to himself he fights with all of it, and wins what he should', () => {
  const used = new Set(); let won = 0;
  for (let s = 1; s <= 8; s++) {
    const { b } = fight(man(95), [['ogre', 82, 11, 7], ['elder_lich', 84, 13, 8], ['vampire_bride', 84, 11, 10], ['troll', 82, 12, 12]], { seed: s });
    let i = 0; while (b.state === 'active' && i++ < 900) { const x = b.next(); if (!x) break; b.runAI(x); }
    if (b.state === 'victory') won++; for (const e of b.events) if (e.type === 'act' && e.uid === 'hs') used.add(e.ability);
  }
  assert.ok(won >= 5, `won ${won} of 8`); assert.ok(used.size >= 8, [...used].join());
});

test('his body: with each of his weapons, and detailed or not, every way he stands, sits, walks, sleeps and fights holds together', async () => {
  const M = await import('../js/render/models.js');
  for (const detailed of [true, false]) {
    M.setDetailedPeople(detailed);
    try {
      for (const arms of [null, { weapon: 'pistol', metal: 'silver', sig: 'mercy_and_judgment', twin: true }, { weapon: 'longsword', metal: 'silver', sig: 'absolution' }, { weapon: 'whip', metal: 'silver', sig: 'chains_of_penance' }]) {
        const m = M.presetModel('hellsing', arms || undefined);
        for (const st of ['idle', 'walk', 'run', 'sit', 'doze', 'kneel', 'ready', 'swim', 'sleep', 'dead', 'idle']) { M.animate(m, 0.033, st); M.playAction(m, 'shoot', 0.4); for (let i = 0; i < 20; i++) M.animate(m, 0.033, st); }
        assert.ok(m.userData.height > 1.7);
      }
    } finally { M.setDetailedPeople(true); }
  }
});

test('Eclipse swaps the hat and glasses for the burning gaze and restores them after combat', async () => {
  const { presetModel, animate } = await import('../js/render/models.js');
  const { setEclipse } = await import('../js/render/eclipse.js');
  const model = presetModel('hellsing');
  const { hat, eclipse } = model.userData.rig;
  for (const active of [false, true, false]) {
    setEclipse(model, active);
    animate(model, .03, active ? 'ready' : 'idle');
    assert.equal(hat.visible, !active);
    assert.ok(eclipse.calm.every(m => m.visible === !active));
    assert.ok(eclipse.wild.every(m => m.visible === active));
    assert.ok(eclipse.stream.every(m => Number.isFinite(m.userData.rx0)));
  }
  // what falls down behind ends inside the collar (it came out through the back of it), and the crown he shows without the
  // hat is a whole head of hair, fringe and all
  const box = (m) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox; }, [down] = eclipse.calm, crest = eclipse.wild[2];
  assert.ok(box(down).min.y >= 0, 'nothing of it below his chin');
  assert.ok(box(crest).max.z > .2 && box(crest).min.z < -.35, 'a fringe before, and blown back behind');
});

test('the Pendant of the Last Dawn hangs in a real slot, and one from an older save is put there', () => {
  const c = buildHellsing(70), bare = structuredClone(c); bare.equip.acc1 = null;
  assert.equal(c.equip.acc1, 'last_dawn'); assert.ok(!('acc' in c.equip));
  assert.ok(CH.derived(c).mdef > CH.derived(bare).mdef && CH.derived(c).regen > CH.derived(bare).regen, 'what it gives him counts');
  const old = (acc1, acc2) => { const o = buildHellsing(70); Object.assign(o.equip, { acc: 'last_dawn', acc1, acc2 }); return o; };
  const a = old(null, null); assert.equal(pendantOn(a), null); assert.equal(a.equip.acc1, 'last_dawn'); assert.ok(!('acc' in a.equip));
  const b = old('ring_protection', null); assert.equal(pendantOn(b), null); assert.deepEqual([b.equip.acc1, b.equip.acc2], ['ring_protection', 'last_dawn']);
  const d = old('ring_protection', 'ring_health'); assert.equal(pendantOn(d), 'last_dawn', 'no room: it comes back'); assert.equal(pendantOn(d), null, 'once');
});

test('whatever takes a share of a defence says how much of it: no blow comes to no number at all', () => {
  const shares = new Set(['def_down', 'def_up', 'mdef_down', 'mdef_up']);
  for (const [id, A] of Object.entries(ABILITIES)) for (const [sid, , , v] of A.status || []) if (shares.has(sid)) assert.ok(v != null, `${id}: ${sid}`);
  const { b, u, e: [foe] } = fight(man(95, { main: 'mercy_and_judgment' }), [['ogre', 60, 8, 8]], { tough: 50 });
  b.applyStatus(u, foe, 'def_down', 9, 3, undefined, { superTier: true }); assert.equal(foe.statuses.find((s) => s.id === 'def_down').value, 0.2);
  const c = b.attackCalc(u, foe, ABILITIES.attack); assert.ok(Number.isFinite(c.lo) && Number.isFinite(c.hi));
});

test('Hellsing and Rudeus get the attribute points of the levels they come with, once, and an older save just what is missing', async () => {
  const { buildGreyrat } = await import('../js/sim/greyrat.js');
  const spend = (c, a, n) => { for (let i = 0; i < n; i++) assert.ok(CH.spendAttr(c, a)); };
  // someone who joins now
  for (const [c, L, n] of [[buildHellsing(70), 70, 17], [buildGreyrat(), 48, 12], [buildHellsing(83), 83, 20]]) {
    assert.equal(CH.totalLevel(c), L); assert.equal(CH.payAttrPoints(c), n, `${c.name} at ${L}`); assert.equal(c.attrPoints, n);
    assert.equal(CH.payAttrPoints(c), 0, 'once'); assert.equal(c.attrPoints, n);
  }
  // one who has walked with you since before: level 70 to 100 paid 8, of which 5 are spent
  const old = buildHellsing(70); Object.assign(old, { paid: 70, peak: 70, owed: 1 });
  old.pendingLevels = 30; CH.payAttrPoints(old); assert.equal(old.attrPoints, 8); spend(old, 'dex', 5); delete old.owed;
  const dex = old.attrs.dex;
  assert.equal(CH.payAttrPoints(old), 17); assert.equal(old.attrPoints, 20); assert.equal(old.attrs.dex, dex, 'what was spent stays spent');
  // the Codex of Unmaking gives back every one, and pays none twice
  spend(old, 'con', 20); CH.unmakeLevels(old, { guess: true }); assert.equal(old.attrPoints, 25); assert.equal(CH.payAttrPoints(old), 0);
  // a save with no record of what they began with
  const bare = buildGreyrat(); delete bare.born; Object.assign(bare, { paid: 48, attrPoints: 0 }); assert.equal(CH.payAttrPoints(bare), 12);
  // nobody else is given any
  const { spawnFrieren } = await import('../js/sim/frieren.js'), { buildTrapTrick } = await import('../js/sim/traptrick.js');
  for (const c of [spawnFrieren({ npcs: {}, t: 0 }).traveler, buildTrapTrick(20)]) { const was = c.attrPoints || 0; CH.payAttrPoints(c); assert.equal(c.attrPoints || 0, was, c.name); }
});

test('what crawls out of Purgatory goes for foes first, and for a friend only when it can reach no foe', () => {
  const pal = unitFromMonster('ogre', 'ally', { lvl: 50, uid: 'pal' });
  const { b, u, e } = fight(man(95), [['ogre', 60, 9, 8]], { allies: [pal], tough: 90 }); pal.x = 6; pal.z = 7;
  const z = b.hsLet({ uid: u.uid, side: u.side, lvl: 60 }, 'purgatory_wretch', [6, 8], { lvl: 50, treach: 1, turns: 50 }); b.cur = z;
  const at = (x, zz, fx) => { z.x = x; z.z = zz; e[0].x = fx; e[0].z = 8; z.statuses = []; b.events.length = 0; b.hsStartTurn(z); };
  // the friend stands beside it, the foe three cells off: the foe it is
  at(6, 8, 9); assert.ok(b.hsInReach(z)); assert.ok(!has(z, 'charm') && !b.events.some((x) => x.label === 'Treachery'));
  z.moved = z.acted = false; const hp = [pal.hp, u.hp, e[0].hp]; b.runAI(z); assert.deepEqual([pal.hp, u.hp], hp.slice(0, 2), 'no friend is touched'); assert.ok(b.events.some((x) => x.type === 'act' && x.uid === z.uid), 'it strikes');
  // no foe it could come to this turn: whoever is nearest
  z.alive = true; z.moved = z.acted = false; b.cur = z; at(6, 8, 15); assert.ok(has(z, 'charm') && b.events.some((x) => x.label === 'Treachery'));
  // and in whole fights with foes on every side of them, none of them ever turns on a friend with a foe in reach
  let turns = 0, turned = 0;
  for (let s = 1; s <= 6; s++) {
    const f = fight(man(95), [['ogre', 60, 9, 7], ['ogre', 60, 9, 9], ['troll', 60, 7, 12]], { seed: s, tough: 60 }), B = f.b, was = B.hsTurn;
    B.hsTurn = function (v, label, say) { if (label === 'Treachery') { turned++; assert.ok(!this.hsInReach(v)); } return was.call(this, v, label, say); };
    cast(B, f.u, 'purgatory', f.u.x, f.u.z); for (let i = 0; i < 160 && B.state === 'active'; i++) { const x = B.next(); if (!x) break; if (x.summoner) turns++; B.runAI(x); }
  }
  assert.ok(turns > 40, `${turns} turns of theirs, ${turned} turned`);
});

test('Eclipse Form and Purgatory last five rounds of the battle, however quick he is', () => {
  assert.equal(H.ECLIPSE.rounds, 5); assert.equal(H.ECLIPSE.dmg, 0.5); assert.equal(H.PURGATORY.rounds, 5);
  for (const quick of [false, true]) {
    const { b, u } = fight(man(95), [['ogre', 60, 14, 14]], { tough: 900 }); if (quick) { u.s.speed *= 2.2; }
    let x; while ((x = b.next()) && x !== u) b.endTurn(x);
    const from = b.round; cast(b, u, 'eclipse_form', u.x, u.z); let mine = 1, last = from; b.endTurn(u); const seen = [];
    for (let i = 0; i < 200; i++) { x = b.next(); if (!x) break; if (x === u) { if (!u.ecl) break; mine++; last = b.round; seen.push(u.statuses.find((s) => s.id === 'eclform').turns); } b.endTurn(x); }
    assert.equal(last, from + 4, 'its fifth round'); assert.equal(b.round, from + 5); assert.equal(seen.at(-1), 1); assert.ok(quick ? mine > 5 : mine >= 5, `${mine} turns of his`);
    assert.ok(has(u, 'slow') && has(u, 'atk_down'));
  }
});

test('fallen in Purgatory he gets up with half his HP and it ends, every time he brings it; fallen in Eclipse Form he stays down', () => {
  assert.equal(H.PURGATORY.up, 0.5);
  const kill = (b, u, foe) => { b.damage(u, 1e6, 'true', foe, {}); };
  { const { b, u, e } = fight(man(), [['ogre', 60, 9, 8]], { tough: 90 }); u.undying = 0; u.denied = true;
    for (let i = 0; i < 2; i++) { cast(b, u, 'purgatory', u.x, u.z); assert.ok(b.hsDom); u.hp = 9; kill(b, u, e[0]); assert.ok(u.alive); assert.equal(u.hp, Math.round(u.maxHp / 2)); assert.equal(b.hsDom, null); }
    kill(b, u, e[0]); assert.ok(!u.alive, 'with no Purgatory there is nothing to spit him out');
    const pal = unitFromMonster('ogre', 'ally', { lvl: 50, uid: 'pal' }); assert.ok(b.revive(Object.assign(pal, { x: 5, z: 8 }), { revive: 0.5 }, u.x, u.z), 'and a friend can raise him'); }
  // in Eclipse Form: Purgatory, Death Denied, Undying, an Intercession, all of them at once, by a blow or by death itself
  for (const how of ['blow', 'death']) {
    const pal = unitFromMonster('ogre', 'ally', { lvl: 50, uid: 'pal' });
    const { b, u, e } = fight(man(), [['ogre', 60, 9, 8]], { tough: 90, allies: [pal] }); pal.x = 5; pal.z = 9; u.undying = 1;
    cast(b, u, 'purgatory', u.x, u.z); cast(b, u, 'eclipse_form', u.x, u.z); u.statuses.push({ id: 'intercede', turns: 3 }); b.events.length = 0;
    if (how === 'blow') kill(b, u, e[0]); else b.endLife(u, e[0]);
    assert.ok(!u.alive && u.lost, how); assert.ok(b.events.some((x) => x.type === 'death' && x.uid === 'hs')); assert.ok(b.events.find((x) => x.type === 'damage' && x.uid === 'hs').kill);
    assert.ok(!b.hsDomLive()); assert.equal(b.fallenAt(pal, u.x, u.z), null); assert.equal(b.revive(pal, { revive: 1 }, u.x, u.z), false, 'nobody can raise him'); assert.ok(!u.alive);
  }
  // before it, or after it has passed, all of it works again
  const { b, u, e } = fight(man(), [['ogre', 60, 9, 8]], { tough: 90 }); u.undying = 0; cast(b, u, 'eclipse_form', u.x, u.z); b.hsWane(u); u.hp = 5; kill(b, u, e[0]); assert.ok(u.alive && u.denied);
});

test('Eclipse Form: every blow of his does half as much again', () => {
  const { b, u, e } = fight(man(95), [['ogre', 60, 9, 8]], { tough: 900 }), m = () => b.attackCalc(u, e[0], ABILITIES.attack).mult, was = m();
  cast(b, u, 'eclipse_form', u.x, u.z); u.moved = false; assert.ok(Math.abs(m() / was - 1.5) < 1e-6, String(m() / was));
});

test('a shared world made before him gets him when its founder opens it, unless they left him out', async () => {
  const { hellsingOnline, HS_OUT, HS_LEVEL } = await import('../js/sim/hellsing.js');
  const world = (more = {}) => ({ created: 5, npcs: {}, flags: {}, ...more });
  const old = world(); assert.equal(hellsingOnline(old, true), true); assert.equal(old.npcs.hellsing.lvl, HS_LEVEL);
  old.npcs.hellsing.trust = 30; assert.equal(hellsingOnline(old, true), false); assert.equal(old.npcs.hellsing.trust, 30, 'he is not made a second time');
  const guest = world(); assert.equal(hellsingOnline(guest, false), false, 'another member opening it does not know what its founder chose'); assert.equal(guest.npcs.hellsing, undefined);
  const out = world({ noHellsing: true }); assert.equal(hellsingOnline(out, true), false); assert.equal(out.flags[HS_OUT], true, 'the world itself remembers it');
  delete out.noHellsing; assert.equal(hellsingOnline(out, true), false, 'so it holds on another device'); assert.equal(out.npcs.hellsing, undefined);
});
