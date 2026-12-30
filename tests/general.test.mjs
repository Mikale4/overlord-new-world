// Mahoraga's own passives (js/data/general.js, js/rpg/general.js). The owner: "in the mahoraga class, mahoraga itself doesnt
// get any personal passives, like how rimuru's or trap trick's summons do", and "keep whats already established and simply
// add on to whats already there (dont make additional levels, just use the ones already there)".
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/rpg/arena.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const { ABILITIES, abilityFacts } = await import('../js/data/abilities.js');
const { CLASSES } = await import('../js/data/classes.js');
const { OPTIONS } = await import('../js/data/treekit.js');
const { INF } = await import('../js/data/infinity.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { buildSorcerer } = await import('../js/sim/jujutsu.js');
const { buildHellsing } = await import('../js/sim/hellsing.js');
const { guestTo } = await import('../js/rpg/guests.js');
const { fillSave } = await import('../js/rpg/moveover.js');
const CH = await import('../js/rpg/character.js');

const CLS = 'ga_mahoraga', O = OPTIONS[CLS].m;
const id = (name) => Object.values(O).flat().find((x) => ABILITIES[x].name === name) || assert.fail(name);
const OWN = ['s6', 's7', 's8', 's9', 's10'];
// a Sukuna with his class full, and of Mahoraga's own only those named (none: bare as he was)
const sukuna = (...names) => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100); c.classes[CLS] = 10; CH.fillSlots(c);
  for (const s of OWN) { const n = names.find((x) => O[s].includes(id(x))); if (n) c.rolls[`${CLS}:${s}`] = id(n); else delete c.rolls[`${CLS}:${s}`]; }
  CH.restore(c); return c;
};
const flat = (w = 15, h = 13) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const fight = (names = [], o = {}) => {
  const u = unitFromChar(sukuna(...names), o.side || 'ally', { uid: 'u', controlled: true }), foes = (o.foes || ['ogre']).map((k, i) => (typeof k === 'string' ? unitFromMonster(k, o.side === 'enemy' ? 'ally' : 'enemy', { lvl: 60, uid: `e${i}` }) : k));
  for (const f of foes) { f.maxHp = f.hp = 1e7; f.s.eva = -500; f.s.def = 0; f.s.mdef = 0; f.resist = {}; }
  const b = new Battle({ grid: flat(), seed: 3, allies: o.side === 'enemy' ? foes : [u], enemies: o.side === 'enemy' ? [u] : foes, inv: [] });
  const m = b.units.find((q) => q.mid === 'jj_general');
  m.s.eva = -500; m.s.def = 0; m.s.mdef = 0; u.s.eva = -500;
  foes.forEach((f, i) => { f.x = 10 + (i % 2); f.z = 5 + Math.floor(i / 2); }); m.x = 9; m.z = 5; u.x = 0; u.z = 0;
  b.events = []; b.cur = m;
  return { b, u, m, e: foes[0], foes };
};
const hurt = (b, t, d, src, n = 100, o = {}) => { const h = t.hp; b.damage(t, n, d, src, { ab: 'attack', ...o }); return h - t.hp; };
const about = (a, b, why, by = 1.01) => assert.ok(Math.abs(a - b) <= Math.abs(b) * (by - 1) + 1, `${why}: ${a}, not ${b}`);

test('nothing that was there has changed, and there is no level more: five second choices, at the five levels it has', () => {
  assert.deepEqual(['s1', 's2', 's3', 's4', 's5'].map((s) => O[s].map((x) => ABILITIES[x].name)), [
    ['Rite of Subjugation', 'Blade of the General', 'Stands Where He Points'], ['Wheel Has Turned Once', 'Waits for the Click', 'Takes Notes From It'], ['Wheel of Adaptation', 'Ate That Yesterday', 'Turns It on You'],
    ['Eight-Handled Sword', 'Rolls Up Its Sleeve', 'Throws You Through the Station'], ['Wheel Keeps Turning', 'Four Wings, No Eyes', 'Loyal to Nobody']]);
  assert.deepEqual(CLASSES[CLS].grants, { 1: ['s1', 's6', 'k_mahoraga'], 3: ['s2', 's7'], 5: ['s5', 's8'], 7: ['s3', 's9'], 9: ['s4', 's10'], 10: ['k_already_here'] }); assert.equal(CLASSES[CLS].max, 10);
  for (const s of OWN) for (const x of O[s]) { const A = ABILITIES[x]; assert.equal(A.kind, 'passive'); assert.match(A.desc, /^Mahoraga's own: /); assert.doesNotMatch(A.desc, /\b(your|you)\b.*%/); assert.deepEqual(A.mods, {}, 'nothing in it is for Sukuna'); }
  assert.equal(OWN.flatMap((s) => O[s]).length, 15);
});

test('a Sukuna from before them is given the first of each, and may choose every one again, once', () => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100); for (const s of OWN) { delete c.rolls[`${CLS}:${s}`]; delete c.picked?.[`${CLS}:${s}`]; }
  const was = Object.fromEntries(['s1', 's2', 's3', 's4', 's5'].map((s) => [s, c.rolls[`${CLS}:${s}`]]));
  fillSave({ player: buildSorcerer('gojo'), companions: { sukuna: c }, npcs: {} });
  for (const s of OWN) assert.equal(c.rolls[`${CLS}:${s}`], O[s][0], s);
  for (const s in was) assert.equal(c.rolls[`${CLS}:${s}`], was[s], 'his own are left as they were');
  const open = CH.unchosenSlots(c).map((x) => JSON.stringify(x)).join(' '); for (const s of OWN) assert.match(open, new RegExp(`"${s}"`), s);
});

test('a level of it is two choices, one after the other', () => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100); c.classes[CLS] = 2; for (const k of Object.keys(c.rolls)) if (k.startsWith(CLS) && !/:s[16]$/.test(k)) delete c.rolls[k];
  c.pendingLevels = 1; c.classes.rb_human = 0;
  const p = CH.pickLevel(c, CLS, [], {}); assert.equal(p.rows.length, 2); assert.deepEqual(p.rows.map((r) => r.options), [O.s2, O.s7]);
});

test('the same for one who is called, for a foe\'s, and in what Auto expects of a call; and his card says what he has', () => {
  const T = 'Taller Than the Gatehouse', bare = fight(), { b, u, m } = fight([T]);
  about(m.maxHp, bare.m.maxHp * 1.2, 'a fifth more'); assert.equal(m.hp, m.maxHp); assert.ok(m.passives.includes(id(T))); assert.equal(m.look.scale, 1.12);
  about(b.summonPreview(u, ABILITIES.k_mahoraga)[0].maxHp, bare.b.summonPreview(bare.u, ABILITIES.k_mahoraga)[0].maxHp * 1.2, 'what Auto expects'); assert.equal(fight([T], { side: 'enemy' }).m.maxHp, m.maxHp);
  m.alive = false; u.uses = {}; b.cur = u; u.acted = false; u.mp = u.maxMp; u.x = 5; u.z = 5; assert.ok(b.act(u, 'k_mahoraga', 6, 5) !== false);
  assert.equal(b.units.filter((q) => q.mid === 'jj_general').at(-1).maxHp, m.maxHp);
  assert.equal(m.s.art.adapt, 0.1); assert.equal(m.s.art.adaptMost, 6, 'and what he always had');
  assert.deepEqual(MONSTERS.jj_general.art, { adapt: 0.1, adaptMost: 6 });
});

test('Quick on the Uptake: 15% a time, up to 75%', () => {
  const { b, m, e } = fight(['Quick on the Uptake']), got = []; m.maxHp = m.hp = 1e6;
  for (let i = 0; i < 7; i++) got.push(hurt(b, m, 'slash', e, 1000));
  assert.deepEqual(got, [1000, 850, 700, 550, 400, 400, 400]); assert.deepEqual(b.genKnows(m), [['slash', 0.6]]);
  const o = fight(); o.m.maxHp = o.m.hp = 1e6; const was = []; for (let i = 0; i < 8; i++) was.push(hurt(o.b, o.m, 'slash', o.e, 1000)); assert.deepEqual(was, [1000, 900, 800, 700, 600, 500, 400, 400]);
});

test('Taller Than the Gatehouse: nothing throws him back or drags him', () => {
  for (const [names, moves] of [[[], true], [['Taller Than the Gatehouse'], false]]) {
    const { b, m, e } = fight(names); m.boss = false; m.x = 7; b.push(e, m, 2); assert.equal(m.x !== 7, moves, 'thrown'); m.x = 6; m.z = 5; b.arPull(e, m, 2); assert.equal(m.x !== 6, moves, 'dragged');
  }
});

test('Closes Up While You Look: 10% a turn instead of 6%, festering or not', () => {
  for (const [names, k, fester] of [[[], 0.06, 0], [['Closes Up While You Look'], 0.1, 0.1]]) {
    const { b, m } = fight(names); m.hp = 1; b.startTurn(m); about(m.hp - 1, m.maxHp * k, 'a turn');
    m.statuses.push({ id: 'fester', turns: 9 }); m.hp = 1; b.startTurn(m); about(m.hp - 1, m.maxHp * fester, 'festering');
  }
});

test('Cuts You to Measure: 8% more to the same foe each time, up to 40%, and he does not forget', () => {
  const { b, m, foes: [e, f] } = fight(['Cuts You to Measure'], { foes: ['ogre', 'ogre'] }), at = (t) => b.attackCalc(m, t, ABILITIES.attack).mult, one = at(e), two = at(f);
  hurt(b, e, 'slash', m); assert.ok(Math.abs(at(e) - one - 0.08) < 1e-9, 'once'); assert.equal(at(f), two, 'only to that one');
  hurt(b, f, 'slash', m); for (let i = 0; i < 9; i++) hurt(b, e, 'slash', m); assert.ok(Math.abs(at(e) - one - 0.4) < 1e-9); assert.ok(Math.abs(at(f) - two - 0.08) < 1e-9);
});

test('Whoever Was Beside You: half of it to every other foe within 1 cell of the one he hurts', () => {
  const { b, m, u, foes } = fight(['Whoever Was Beside You'], { foes: ['ogre', 'ogre', 'ogre', 'ogre'] }), [e, f, g, far] = foes; far.x = 13; far.z = 11; u.x = 11; u.z = 4; const hp = u.hp;
  assert.equal(hurt(b, e, 'slash', m, 400), 400); assert.equal(1e7 - f.hp, 200); assert.equal(1e7 - g.hp, 200); assert.equal(far.hp, 1e7); assert.equal(u.hp, hp, 'never his own side');
});

test('Made for Unmaking Devils: 40% more to the undead and to demons, and one buff off a turn', () => {
  const { b, m, e } = fight(['Made for Unmaking Devils']), at = () => b.attackCalc(m, e, ABILITIES.attack).mult, one = at();
  for (const k of ['undead', 'demon']) { e.tags = [k]; assert.ok(Math.abs(at() - one - 0.4) < 1e-9, k); } e.tags = [];
  const buffs = () => e.statuses.filter((s) => ['atk_up', 'def_up', 'haste'].includes(s.id)).length, blow = () => { m.acted = false; b.cur = m; b.act(m, 'attack', e.x, e.z, { free: true }); };
  for (const s of ['atk_up', 'def_up', 'haste']) e.statuses.push({ id: s, turns: 5, value: 0.1 });
  m.turnsTaken = 1; m.s.acc = 900; blow(); assert.equal(buffs(), 2); blow(); assert.equal(buffs(), 2, 'one a turn'); m.turnsTaken = 2; blow(); assert.equal(buffs(), 1);
});

test('Better for the Beating and Every Lesson Is Paid Back: 6% health, or 5% damage, every time the wheel turns', () => {
  const a = fight(['Better for the Beating']); a.m.hp = 500; const got = hurt(a.b, a.m, 'fire', a.e, 100); about(100 - got, a.m.maxHp * 0.06, 'healed');
  a.m.learnt.fire = 6; a.m.hp = 500; assert.equal(hurt(a.b, a.m, 'fire', a.e, 100), 40, 'fully used to it: no turn of the wheel');
  const { b, m, e } = fight(['Every Lesson Is Paid Back']), at = () => b.attackCalc(m, e, ABILITIES.attack).mult, one = at(); m.maxHp = m.hp = 1e6;
  hurt(b, m, 'fire', e); assert.ok(Math.abs(at() - one - 0.05) < 1e-9, 'once'); for (const d of ['fire', 'cold', 'slash']) for (let i = 0; i < 6; i++) hurt(b, m, d, e); assert.ok(Math.abs(at() - one - 0.5) < 1e-9, 'ten times at most');
});

test('Never Catches the Same Cold: each debuff once a battle', () => {
  const { b, m, e } = fight(['Never Catches the Same Cold']); const put = (s) => b.applyStatus(e, m, s, 99, 2, 0.2, { irresistible: true });
  assert.ok(put('slow')); assert.ok(!put('slow'), 'not even while it is on him'); m.statuses = []; assert.ok(!put('slow')); assert.ok(put('stun'), 'another one, once'); assert.ok(!put('stun')); assert.equal(b.landChance(e, m, 1, 'slow'), 0, 'and Auto knows');
  assert.ok(b.applyStatus(m, m, 'haste', 1, 2)); m.statuses = []; assert.ok(b.applyStatus(m, m, 'haste', 1, 2), 'a buff as often as you like');
});

test('Shares the Answer: half of what he is used to is off what Sukuna takes, while he stands', () => {
  const { b, m, u, e } = fight(['Shares the Answer']); u.maxHp = u.hp = 1e6; u.s.def = u.s.mdef = 0; u.s.art = {}; m.maxHp = m.hp = 1e6; const plain = hurt(b, u, 'fire', e, 1000);
  for (let i = 0; i < 6; i++) hurt(b, m, 'fire', e, 10); about(hurt(b, u, 'fire', e, 1000), plain * 0.7, '30% less'); assert.equal(hurt(b, u, 'cold', e, 1000), plain, 'only what he knows');
  m.alive = false; assert.equal(hurt(b, u, 'fire', e, 1000), plain, 'not once he is down');
});

test('Finds a Gap: 30% of their defence ignored, and Infinity stops two of his attacks, not four', () => {
  assert.equal(fight(['Finds a Gap']).m.s.ignoreDef - (fight().m.s.ignoreDef || 0), 0.3);
  for (const [names, n] of [[[], INF.wheel], [['Finds a Gap'], 2]]) {
    const c = buildSorcerer('gojo'); guestTo(c, 100); const g = unitFromChar(c, 'enemy', { uid: 'g' }), { b, m } = fight(names, { foes: [g] }); g.s.eva = -500;
    for (let i = 0; i < n; i++) assert.equal(hurt(b, g, 'slash', m), 0, `${names} ${i}`); assert.ok(hurt(b, g, 'slash', m) > 0, `${names}`);
  }
});

test('Distance Is No Help: hurt from further off, he is beside them and hits back, once a round', () => {
  const { b, m, e } = fight(['Distance Is No Help']); e.x = 13; e.z = 9; m.x = 3; m.z = 3; m.s.acc = 900; const shoot = () => { b.cur = e; b.withCounters(e, ABILITIES.fireball, () => b.damage(m, 50, 'fire', e, { ab: 'fireball', spell: true })); };
  shoot(); assert.ok(Math.max(Math.abs(m.x - e.x), Math.abs(m.z - e.z)) <= 1, 'beside them'); const hp = e.hp; assert.ok(hp < 1e7, 'and hits back');
  m.x = 3; m.z = 3; shoot(); assert.equal(m.x, 3, 'once a round'); b.round = (b.round || 1) + 1; shoot(); assert.notEqual(m.x, 3);
  const n = fight(['Distance Is No Help']); n.b.cur = n.e; n.e.x = 10; n.b.withCounters(n.e, ABILITIES.attack, () => n.b.damage(n.m, 50, 'slash', n.e, { ab: 'attack' })); assert.equal(n.e.hp, 1e7, 'not from beside him');
});

test('Dies Badly: once, he is left with 35% and fully used to what would have done it; from instant death as well', () => {
  const { b, m, e } = fight(['Dies Badly']); b.damage(m, 1e6, 'holy', e, {}); assert.ok(m.alive); about(m.hp, m.maxHp * 0.35, 'left with'); assert.equal(b.genSteps(m, 'holy'), 6);
  b.damage(m, 1e7, 'holy', e, {}); assert.ok(!m.alive, 'once');
  const d = fight(['Dies Badly']); assert.ok(!d.b.endLife(d.m, d.e)); assert.ok(d.m.alive); assert.ok(d.b.endLife(d.m, d.e));
});

test('Skips Three Handles: another turn at once for every fourth turn of the wheel, three times a battle', () => {
  const { b, m, e } = fight(['Skips Three Handles']); m.maxHp = m.hp = 1e6; m.ct = 0; let n = 0;
  for (const d of ['fire', 'cold', 'slash', 'acid']) for (let i = 0; i < 6; i++) { hurt(b, m, d, e, 10); n++; assert.equal(m.ct, Math.min(3, Math.floor(n / 4)) * 100, `${n}`); }
});

test('Seen Most of This Before: 20% less of everything from the first blow, and on from there', () => {
  const { b, m, e } = fight(['Seen Most of This Before']); m.maxHp = m.hp = 1e6; const got = []; for (let i = 0; i < 6; i++) got.push(hurt(b, m, 'sonic', e, 1000)); assert.deepEqual(got, [800, 700, 600, 500, 400, 400]);
  assert.ok(b.expectedDamage(e, m, ABILITIES.attack, 'attack', false) < fight().b.expectedDamage(e, fight().m, ABILITIES.attack, 'attack', false) + 1, 'and Auto counts it');
});

test('a battle with all of the first ones, and all of the last ones, played out by Auto', () => {
  // (another Sukuna: two of him, each as used to the other as he can be, wear each other down slowly; the growing damage of a long fight ends it)
  for (const [i, foe] of [[0, 'gojo'], [0, 'hellsing'], [0, 'sukuna'], [1, 'gojo'], [1, 'hellsing'], [2, 'gojo'], [2, 'hellsing']]) {
    const c = foe === 'hellsing' ? buildHellsing() : buildSorcerer(foe); guestTo(c, 100);
    const u = unitFromChar(sukuna(...OWN.map((s) => ABILITIES[O[s][i]].name)), 'ally', { uid: 'u' }), e = unitFromChar(c, 'enemy', { uid: 'e' });
    const b = new Battle({ grid: flat(), seed: 11 + i, allies: [u], enemies: [e], inv: [] }); let n = 0;
    while (b.state === 'active' && n++ < 900) { const q = b.next(); if (!q) break; b.runAI(q); b.events.length = 0; }
    assert.notEqual(b.state, 'active', `${i} ${foe}`); for (const q of b.units) assert.ok(Number.isFinite(q.hp) && Number.isFinite(q.ct), q.name); JSON.stringify(b.units.map((q) => [q.learnt, q.whets, q.hadOnce]));
  }
});

test('"reaches farther" works for whatever its owner aims from two cells off or more, and the card says so (the owner: "What is range +1 in this context?")', () => {
  const c = buildSorcerer('sukuna'); guestTo(c, 100); c.classes.gb_dismantle = 15; CH.fillSlots(c);
  const slots = OPTIONS.gb_dismantle.m, slot = Object.keys(slots).find((s) => slots[s].some((x) => ABILITIES[x].name === 'Reach of a Look')), id = slots[slot].find((x) => ABILITIES[x].name === 'Reach of a Look');
  const as = (x) => { c.rolls[`gb_dismantle:${slot}`] = x; CH.restore(c); const u = unitFromChar(c, 'ally', { uid: 'u' }), foe = unitFromMonster('ogre', 'enemy', { lvl: 100, uid: 'e' }); const b = new Battle({ grid: flat(), seed: 3, allies: [u], enemies: [foe], inv: [] }); u.x = 1; u.z = 6; foe.x = 9; foe.z = 6; return { b, u, foe }; };
  const without = as(slots[slot].find((x) => x !== id)), and = as(id);
  assert.equal(without.u.s.range, 1); assert.equal(and.u.s.range, 1, 'fists stay fists');
  const cut = Object.keys(ABILITIES).find((k) => ABILITIES[k].name === 'Dismantle' && and.u.abilities.includes(k));
  assert.deepEqual([without, and].map(({ b, u }) => b.abilityRange(u, ABILITIES[cut])[1]), [7, 8]);
  assert.deepEqual([without, and].map(({ b, u }) => b.targetCells(u, cut).length), [0, 1], 'a foe 8 cells off');
  assert.ok(abilityFacts(cut, and.u.s).includes('Range 8')); assert.ok(abilityFacts(cut, without.u.s).includes('Range 7'));
  for (const k of and.u.abilities) { const A = ABILITIES[k], d = and.b.abilityRange(and.u, A)[1] - without.b.abilityRange(without.u, A)[1]; assert.equal(d, A.kind !== 'heal' && A.kind !== 'buff' && A.kind !== 'summon' && A.kind !== 'utility' && A.range >= 2 && !A.charge && !A.blink && !A.uqAct && A.target !== 'self' && A.target !== 'ally' ? 1 : 0, A.name); }
  // a cut along a line goes on a cell more, and so does its card
  const line = and.u.abilities.find((k) => ABILITIES[k].line);
  if (line) { const at = (o) => o.b.area(o.u, line, 9, 6).length; assert.equal(at(and), Math.min(at(without) + 1, 13)); }
  assert.match(ABILITIES[id].desc, /everything you can aim at a foe 2 or more cells away \(weapon, skill or spell\) reaches 1 cell farther/i);
  // nobody's card says a bare "Range +1" any more; a card that asks for a bow speaks of the weapon
  const said = Object.values(ABILITIES).filter((A) => A.kit && A.kind === 'passive' && A.mods?.range); assert.ok(said.length > 20);
  for (const A of said) { assert.doesNotMatch(A.desc, /\brange [+−]/i, A.name); assert.match(A.desc, /farther/, A.name); }
  assert.match(said.find((A) => A.mods.when === 'ranged').desc, /your weapon reaches 1 cell farther/);
});

// (the owner, of Rudeus's Right Eye: "Again, it is unclear what this range means.")
test('no card says "range +1": each says what reaches farther; and High Ground works for skills and spells too', async () => {
  const { TRAITS } = await import('../js/rpg/traits.js'), { ITEMS } = await import('../js/data/items.js');
  let n = 0;
  for (const A of Object.values(ABILITIES)) { n++; assert.ok(!/[+][0-9]+ range|range [+][0-9]/i.test(A.desc || ''), `${A.name}: ${A.desc}`); }
  for (const I of Object.values(ITEMS)) assert.ok(!/[+][0-9]+ range|range [+][0-9]/i.test(I.desc || ''), `${I.name}: ${I.desc}`);
  assert.ok(n > 9000);
  assert.match(Object.values(ABILITIES).find((A) => A.name === 'Right Eye').desc, /everything you can aim at a foe 2 or more cells away \(weapon, skill or spell\) reaches 1 cell farther/);
  assert.match(TRAITS.highground.desc, /weapon, skill or spell/);
  const c = buildSorcerer('sukuna'); guestTo(c, 100); CH.restore(c);
  const at = (hill, trait) => {
    const w = 20, h = 5, height = new Int16Array(w * h).fill(20); height[2 * w + 2] = 20 + hill;
    const u = unitFromChar(c, 'ally', { uid: 'u' }), e = unitFromMonster('ogre', 'enemy', { lvl: 90, uid: 'e' });
    const b = new Battle({ grid: { w, h, ox: 0, oz: 0, height, blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) }, seed: 3, allies: [u], enemies: [e], inv: [] });
    Object.assign(u, { x: 2, z: 2 }); if (trait) u.traits.add('highground'); else u.traits.delete('highground');
    const far = (d) => { Object.assign(e, { x: 2 + d, z: 2 }); return b.targetCells(u, 'k_dismantle', 2, 2).some(([x]) => x === 2 + d); };
    let d = 2; while (far(d + 1)) d++;
    return { d };
  };
  const flat = at(0, true), hill = at(4, true), none = at(4, false);
  assert.equal(hill.d, flat.d + 2); assert.equal(none.d, flat.d);
});

test('Auto against a Mahoraga who is used to its blows: it strikes with what he knows least, and keeps striking', () => {
  const { b, m, e } = fight([], { foes: [unitFromChar((() => { const c = buildSorcerer('gojo'); guestTo(c, 100); CH.suitSkills(c); CH.restore(c); return c; })(), 'enemy', { uid: 'e0' })] });
  const worth = (d) => b.genFresh(m, e, d);
  assert.equal(worth('arcane'), 1, 'nothing learnt yet');
  m.learnt = { arcane: 6 };
  assert.equal(worth('blunt'), 1); assert.ok(worth('arcane') < 1 && worth('arcane') >= 0.6, `${worth('arcane')}`);
  for (const d of ['arcane', 'blunt', 'slash', 'pierce', 'fire', 'cold', 'lightning', 'force']) m.learnt[d] = 6;
  assert.equal(worth('blunt'), worth('arcane'));
  // Sukuna gone, his Mahoraga used to everything: ten turns of Gojo's, and more of them blows at him than not
  let c = buildSorcerer('gojo'); guestTo(c, 100); CH.suitSkills(c); CH.restore(c);
  let hits = 0, n = 0;
  for (const seed of [1, 2, 3]) {
    const g = unitFromChar(c, 'enemy', { uid: 'g' }), B = new Battle({ grid: flat(), seed, allies: [unitFromChar(sukuna(), 'ally', { uid: 'u' })], enemies: [g], inv: [] });
    const M = B.units.find((q) => q.mid === 'jj_general'); M.maxHp = M.hp = 1e6; M.learnt = Object.fromEntries(['arcane', 'blunt', 'slash', 'pierce', 'fire', 'cold', 'lightning', 'force'].map((d) => [d, 6]));
    Object.assign(M, { x: 7, z: 6 }); Object.assign(g, { x: 9, z: 6 }); B.units.find((q) => q.uid === 'u').hp = 1;
    for (let i = 0; i < 60 && B.state === 'active' && n < 10 * seed; i++) {
      const q = B.next(); if (!q) break; if (q !== g) { B.endTurn(q); B.events = []; continue; }
      const had = M.hp; g.hp = g.maxHp; B.runAI(q); n++; if (M.hp < had) hits++; B.events = [];
    }
  }
  assert.ok(n >= 25 && hits > n * 0.6, `${hits} of ${n}`);
});
