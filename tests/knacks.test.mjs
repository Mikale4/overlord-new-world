// Knacks (data/knacks.js, rpg/knacks.js): what a passive does when something happens, and a skill if something is so.
// Every word of the language is set off here once in a battle, and says what it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WHEN, IF, EFFECTS, readKnack, knackText } from '../js/data/knacks.js';
import { readSkill, readPassive, passiveText, skillText, WORTH } from '../js/data/kitlang.js';
import { ABILITIES } from '../js/data/abilities.js';
import { Battle, unitFromMonster } from '../js/rpg/combat.js';
import { artsOf } from '../js/rpg/arts.js';

const grid = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
let n = 0;
// a field with 'me', a friend, and foes; each with the passives named
function field({ me = '', pal = '', foe = '', foes = 2, lvl = 20, seed = 5, ctx } = {}) {
  const make = (side, words, uid) => { const u = unitFromMonster('ogre', side, { lvl, uid, name: uid, controlled: false }); if (words) u.s.art = artsOf([readPassive(words.split(' '), 'Test')]); u.maxMp = u.mp = 100; u.maxSp = u.sp = 100; u.boss = false; return u; };
  const allies = [make('ally', me, 'me'), make('ally', pal, 'pal')], enemies = Array.from({ length: foes }, (_, i) => make('enemy', foe, 'foe' + i));
  const b = new Battle({ grid: grid(), seed, allies, enemies, inv: [], ctx: ctx || {} });
  const at = { me: [5, 5], pal: [4, 5], foe0: [6, 5], foe1: [6, 6], foe2: [9, 9] };
  for (const u of b.units) { [u.x, u.z] = at[u.uid] || [11, 9]; u.fx = u.side === 'ally' ? 1 : -1; u.fz = 0; u.s.acc = 300; u.s.eva = 0; u.s.crit = 0; u.s.counter = 0; u.hp = u.maxHp = 5000; }
  const U = Object.fromEntries(b.units.map((u) => [u.uid, u]));
  b.cur = U.me; b.events.length = 0;
  return { b, ...U };
}
const add = (line, o = { school: 'martial' }) => { const [id, A] = readSkill(`${line.replace(/^\w+ /, (k) => `Try ${++n}|${k}`)}|`, o); A.sp = 0; A.mp = 0; delete A.cd; delete A.requires; ABILITIES[id] = A; return id; };
const use = (b, u, line, t) => { const id = add(line); u.abilities.push(id); u.acted = false; b.act(u, id, t.x, t.z, { free: false }); return id; };

test('every word is read, and says in plain English what it does', () => {
  for (const [k, W] of Object.entries(WHEN)) { const w = `${k}${typeof W[0] === 'function' ? 3 : ''}>hp5`, t = knackText(readKnack(w, true, WORTH), true); assert.ok(t.length > 12 && !/undefined|NaN/.test(t), `${w}: ${t}`); }
  for (const k of Object.keys(IF)) { const t = knackText(readKnack(`${k}>hp5`, false, WORTH), false); assert.ok(t.length > 12 && !/undefined|NaN/.test(t), `${k}: ${t}`); }
  assert.equal(passiveText(readPassive(['kill>haste:2'])), 'When you fell a foe, you get Haste for 2 turns.');
  assert.match(passiveText(readPassive(['hurt.3>!root:1'])), /when a foe hurts you \(30% chance\), you Root the foe for 1 turn/i);
  assert.match(passiveText(readPassive(['kill>blast40:fire'])), /your highest power \(whichever is highest/);
  const [, A] = readSkill('Try|m x1.2 full>x1.4 kill>ready,haste:1|look');
  assert.match(skillText(A), /Against a foe at full health, it hits 40% harder\..*If it fells a foe, the skill with your longest cooldown left is ready again and you get Haste for 1 turn\./);
  assert.throws(() => readPassive(['kill>nonsense']), /no such thing/);
  assert.throws(() => readPassive(['never>hp5']), /no such time/);
});

const has = (u, id) => u.statuses.some((s) => s.id === id);
// Gojo's Infinity on me (rpg/infinity.js): only whoever has it can have what is about it
const inf = (F, burnt = 0) => { F.me.inf = { burnt }; F.b.infSync(F.me); F.b.events.length = 0; };
// each time, and how to bring it about
const HAPPEN = {
  turn: (F) => F.b.startTurn(F.me), every: (F) => { for (let i = 0; i < 3; i++) F.b.startTurn(F.me); }, at: (F) => { for (let i = 0; i < 3; i++) F.b.startTurn(F.me); },
  still: (F) => { F.me.moved = false; F.me.ran = 0; F.b.endTurn(F.me); }, moved: (F) => { F.me.moved = true; F.me.ran = 4; F.b.endTurn(F.me); },
  full: (F) => F.b.startTurn(F.me), half: (F) => { F.me.hp = 1000; F.b.startTurn(F.me); }, crowd: (F) => F.b.startTurn(F.me), alone: (F) => { F.pal.x = 0; F.pal.z = 0; F.b.startTurn(F.me); }, outnum: (F) => F.b.startTurn(F.me),
  kill: (F) => { F.foe0.hp = 1; use(F.b, F.me, 'm x1', F.foe0); }, crit: (F) => use(F.b, F.me, 'm x1 crit100', F.foe0), hit: (F) => use(F.b, F.me, 'm x1', F.foe0), blow: (F) => { for (let i = 0; i < 3; i++) use(F.b, F.me, 'm x1', F.foe0); },
  miss: (F) => { F.me.s.acc = -900; for (let i = 0; i < 30 && !F.b.events.some((e) => e.type === 'callout'); i++) use(F.b, F.me, 'm x1', F.foe0); },
  hurt: (F) => use(F.b, F.foe0, 'm x1', F.me), near: (F) => use(F.b, F.foe0, 'm x1', F.me), far: (F) => { F.foe0.x = 9; use(F.b, F.foe0, 's x1 r8 mp', F.me); }, spelled: (F) => use(F.b, F.foe0, 's x1 r8 mp', F.me), critted: (F) => use(F.b, F.foe0, 'm x1 crit100', F.me),
  dodge: (F) => { F.foe0.s.acc = -900; for (let i = 0; i < 30 && !F.b.events.some((e) => e.type === 'callout'); i++) use(F.b, F.foe0, 'm x1', F.me); },
  low: (F) => { F.me.hp = 2000; use(F.b, F.foe0, 'm x1', F.me); }, fall: (F) => { F.me.hp = 1; use(F.b, F.foe0, 'm x1', F.me); }, counter: (F) => { F.me.s.counter = 1; use(F.b, F.foe0, 'm x1', F.me); },
  mate: (F) => { F.foe0.x = 3; F.foe0.z = 5; use(F.b, F.foe0, 'm x1', F.pal); }, matelow: (F) => { F.foe0.x = 3; F.pal.hp = 1400; use(F.b, F.foe0, 'm x1', F.pal); }, matefall: (F) => { F.foe0.x = 3; F.pal.hp = 1; use(F.b, F.foe0, 'm x1', F.pal); },
  foefall: (F) => { F.pal.x = 6; F.pal.z = 4; F.foe0.hp = 1; use(F.b, F.pal, 'm x1', F.foe0); },
  mend: (F) => { F.pal.hp = 100; F.b.heal(F.pal, 50, F.me); }, mended: (F) => { F.me.hp = 100; F.b.heal(F.me, 50, F.pal); }, foemend: (F) => { F.foe0.hp = 100; F.b.heal(F.foe0, 50, F.foe1); },
  curse: (F) => use(F.b, F.me, 'd slow:2', F.foe0), cursed: (F) => use(F.b, F.foe0, 'd slow:2', F.me), bless: (F) => use(F.b, F.me, 'b haste:2', F.me), foebuff: (F) => use(F.b, F.foe0, 'b haste:2', F.foe0),
  cast: (F) => { for (let i = 0; i < 3; i++) use(F.b, F.me, 'm x1', F.foe0); }, foecast: (F) => use(F.b, F.foe0, 's x1 r8 mp', F.me), call: (F) => use(F.b, F.me, 'u r3 sum:wolf:1:3', { x: 5, z: 7 }),
  callfall: (F) => { use(F.b, F.me, 'u r3 sum:wolf:1:3', { x: 5, z: 7 }); const w = F.b.units.find((u) => u.summoner === 'me'); assert.ok(w, 'a wolf'); w.hp = 1; F.b.damage(w, 50, 'slash', F.foe0); },
  dry: (F) => { F.me.sp = 20; const id = add('m x1'); ABILITIES[id].sp = 5; F.me.abilities.push(id); F.b.act(F.me, id, F.foe0.x, F.foe0.z); },
  stopped: (F) => { inf(F); use(F.b, F.foe0, 'm x1', F.me); }, torn: (F) => { inf(F); use(F.b, F.foe0, 'm x1 hit>strip', F.me); }, infoff: (F) => { inf(F); F.b.infBurn(F.me); },
  step: (F) => { F.foe0.x = 9; F.foe0.z = 5; F.b.walk(F.foe0, [[9, 5], [8, 5], [7, 5], [6, 5]]); }, shove: (F) => use(F.b, F.me, 'm x1 push2', F.foe0),
};
test('every time comes', () => {
  for (const [k, W] of Object.entries(WHEN)) {
    const num = typeof W[0] === 'function' ? (k === 'cast' || k === 'blow' ? 3 : k === 'moved' ? 3 : 3) : '';
    const F = field({ me: `${k}${num}>ward_fire:9,&ward_fire:9`, foes: 3 }), came = () => F.b.units.some((u) => has(u, 'ward_fire'));
    if (k === 'start') { assert.ok(came(), 'start'); continue; }
    assert.ok(!came(), `${k}: too soon`);
    HAPPEN[k](F);
    assert.ok(came(), `${k}: nothing came of it`);
  }
});
test('nothing goes round for ever, and most come once a turn', () => {
  const F = field({ me: 'hurt>dmg20 hit>dmg20 curse>!slow:1 cursed>pass', pal: '', foe: 'hurt>dmg20 cursed>!slow:1 hit>dmg20' });
  use(F.b, F.me, 'm x1 slow:2', F.foe0);
  assert.ok(F.b.events.length < 60, String(F.b.events.length));
  const times = (F) => F.b.events.filter((e) => e.type === 'callout' && e.label === 'Test').length;
  const G = field({ me: 'hurt>coin1' });
  for (let i = 0; i < 4; i++) use(G.b, G.foe0, 'm x1', G.me);
  assert.equal(times(G), 1);
  const H = field({ me: 'kill/1>coin1', foes: 3 });
  for (const f of [H.foe0, H.foe1]) { f.hp = 1; use(H.b, H.me, 'm x1', f); }
  assert.equal(times(H), 1);
});

// each thing, and what it leaves behind
const D = 'hit>';
const DOES = {
  hp: ['hp10', (F) => { F.me.hp = 100; }, (F) => F.me.hp > 500], mp: ['mp10', (F) => { F.me.mp = 0; }, (F) => F.me.mp === 10], sp: ['sp10', (F) => { F.me.sp = 0; }, (F) => F.me.sp === 10],
  dmg: ['dmg100:fire', (F, m) => { m.was = F.foe0.hp; }, (F) => F.b.events.filter((e) => e.type === 'damage' && e.uid === 'foe0').length === 2], blast: ['blast50:fire', null, (F) => F.foe1.hp < 5000], nova: ['nova50:cold', null, (F) => F.foe1.hp < 5000], leap: ['leap50:lightning', null, (F) => F.foe1.hp < 5000],
  again: ['again', (F) => { F.me.ct = 0; }, (F) => F.me.ct >= 100], soon: ['soon30', (F) => { F.me.ct = 0; }, (F) => F.me.ct === 30], late: ['late30', (F) => { F.foe0.ct = 50; }, (F) => F.foe0.ct === 20],
  cool: ['cool1', (F) => { F.me.cds.x = 3; }, (F) => F.me.cds.x === 2], ready: ['ready', (F) => { F.me.cds.x = 3; F.me.cds.y = 1; }, (F) => F.me.cds.x === 0 && F.me.cds.y === 1], free: ['free', null, (F) => F.me.knFree === true], next: ['next50', null, (F) => F.me.knNext === 0.5], surecrit: ['surecrit', null, (F) => { let c = 0; for (let i = 0; i < 3; i++) { F.b.events.length = 0; F.me.turnsTaken = i + 5; use(F.b, F.me, 'm x1', F.foe0); c += F.b.events.some((e) => e.type === 'damage' && e.crit) ? 1 : 0; } return c >= 1; }],
  cleanse: ['cleanse', (F) => F.me.statuses.push({ id: 'poison', turns: 3, value: 1 }, { id: 'slow', turns: 3 }), (F) => F.me.statuses.length === 1], purge: ['purge', (F) => F.me.statuses.push({ id: 'poison', turns: 3, value: 1 }, { id: 'slow', turns: 3 }), (F) => !F.me.statuses.length], pass: ['pass', (F) => F.me.statuses.push({ id: 'poison', turns: 3, value: 1 }), (F) => has(F.foe0, 'poison') && !has(F.me, 'poison')],
  infsoon: ['infsoon1', (F) => inf(F, 2), (F) => F.me.inf.burnt === 1 && !has(F.me, 'infinity')], infon: ['infon', (F) => inf(F, 2), (F) => has(F.me, 'infinity')], infspend: ['infspend', (F) => inf(F, 0), (F) => F.me.inf.burnt > 0 && !has(F.me, 'infinity')],
  strip: ['strip', (F) => F.foe0.statuses.push({ id: 'haste', turns: 3 }), (F) => !has(F.foe0, 'haste')], rob: ['rob', (F) => F.foe0.statuses.push({ id: 'haste', turns: 3 }), (F) => !has(F.foe0, 'haste') && has(F.me, 'haste')], copy: ['copy', (F) => F.foe0.statuses.push({ id: 'haste', turns: 3 }), (F) => has(F.foe0, 'haste') && has(F.me, 'haste')], lend: ['lend', (F) => F.me.statuses.push({ id: 'haste', turns: 3 }), (F) => has(F.pal, 'haste')],
  spread: ['spread', (F) => F.foe0.statuses.push({ id: 'poison', turns: 3, value: 1 }), (F) => has(F.foe1, 'poison')], stretch: ['stretch2', (F) => F.foe0.statuses.push({ id: 'poison', turns: 3, value: 1 }), (F) => F.foe0.statuses[0].turns === 5], keep: ['keep2', (F) => F.me.statuses.push({ id: 'haste', turns: 3 }), (F) => F.me.statuses[0].turns === 5],
  rise: ['rise:zombie:3', (F) => { F.foe0.hp = 1; }, (F) => F.b.units.some((u) => u.mid === 'zombie' && u.side === 'ally')], sum: ['sum:wolf:3', null, (F) => F.b.units.some((u) => u.mid === 'wolf' && u.side === 'ally' && u.summonTurns === 3)],
  push: ['push3', null, /* (an ogre is a brute: a cell less) */ (F) => F.foe0.x === 8], pull: ['pull2', (F) => { F.foe0.x = 8; }, (F) => F.foe0.x === 6, 'r x1 r8'], slip: ['slip2', null, (F) => Math.max(Math.abs(F.me.x - F.foe0.x), Math.abs(F.me.z - F.foe0.z)) > 1], close: ['close', (F) => { F.foe0.x = 10; F.foe0.z = 5; }, (F) => Math.max(Math.abs(F.me.x - F.foe0.x), Math.abs(F.me.z - F.foe0.z)) === 1, 'r x1 r8'], swap: ['!swap', null, (F) => F.me.x === 6 && F.foe0.x === 5], stride: ['stride2', null, (F) => F.me.extraMove === 2],
  grow: ['grow5:def:3', (F, m) => { m.was = F.me.s.def; }, (F, m) => F.me.s.def > m.was], wither: ['wither5:def:3', (F, m) => { m.was = F.foe0.s.def = 40; }, (F, m) => F.foe0.s.def < m.was], ground: ['!ground:fire:2', null, (F) => F.b.groundAt(F.foe0.x, F.foe0.z)?.type === 'fire'],
  sip: ['sip10', (F) => { F.me.mp = 0; }, (F) => F.me.mp === 10 && F.foe0.mp === 90], leech: ['leech5', (F) => { F.me.hp = 1000; }, (F) => F.me.hp > 1200], coin: ['coin3', null, (F) => F.b.coinLoot === 60], steady: ['steady', (F) => F.me.statuses.push({ id: 'root', turns: 3 }), (F) => !has(F.me, 'root')],
};
test('one that counts by the round comes that often in every round (Second Sight: the owner, "it should be twice a round")', () => {
  const A = Object.values(ABILITIES).find((a) => a.name === 'Second Sight'), K = A.knacks?.[0] || A.passive?.knacks?.[0] || readKnack('foebuff/2r>copy', true, WORTH);
  assert.deepEqual([K.most, K.round], [2, true]); assert.match(knackText(K, true), /\(twice a round\)$/); assert.match(knackText(readKnack('foebuff/2>copy', true, WORTH), true), /\(twice a battle\)$/);
  assert.throws(() => readKnack('kill/2r>hp5', false, WORTH), /by the round/);
  const F = field({ me: 'foebuff/2r>copy' }), { b, me, foe0, foe1 } = F, came = () => b.events.filter((e) => e.type === 'callout').length;
  const buff = (t, id) => b.applyStatus(t, t, id, 1, 3, 0.2);
  b.round = 3; for (const [t, id] of [[foe0, 'atk_up'], [foe1, 'def_up'], [foe0, 'haste']]) buff(t, id);
  assert.equal(came(), 2, 'both in the same turn of theirs, and no third'); assert.ok(has(me, 'atk_up') && has(me, 'def_up') && !has(me, 'haste'));
  b.round = 4; buff(foe0, 'haste'); buff(foe1, 'regen'); buff(foe1, 'haste'); assert.equal(came(), 4, 'two more in the next round');
  const G = field({ me: 'foebuff/2>copy' }); for (const r of [1, 2, 3, 4]) { G.b.round = r; G.me.turnsTaken = r; G.b.applyStatus(G.foe0, G.foe0, ['atk_up', 'def_up', 'haste', 'regen'][r - 1], 1, 3, 0.2); }
  assert.equal(G.b.events.filter((e) => e.type === 'callout').length, 2, 'the others still count the whole battle');
});

test('everything it can do is done', () => {
  const bad = [], ok = (x, m) => { if (!x) bad.push(m); };
  for (const k of Object.keys(EFFECTS)) {
    if (k === 'x') continue;
    const [w, before, after, blow = 'm x1'] = DOES[k] || assert.fail(`${k} is not tried`), m = {};
    const F = field({ me: `${k === 'rise' ? 'kill>' : D}${w}`, foes: 3 });
    before?.(F, m);
    use(F.b, F.me, blow, F.foe0);
    ok(after(F, m), `${w} as a passive`);
    if (k === 'rise') continue;
    const G = field({ foes: 3 }), g = {};
    before?.(G, g);
    use(G.b, G.me, `${blow} hit>${w}`, G.foe0);
    ok(after(G, g), `${w} on a skill`);
  }
  assert.deepEqual(bad, []);
  for (const [w, who, id] of [['&haste:2', 'pal', 'haste'], ['haste:2', 'me', 'haste'], ['!slow:2', 'foe0', 'slow']]) { const F = field({ me: D + w }); use(F.b, F.me, 'm x1', F.foe0); assert.ok(has(F[who], id), w); }
});

const SO = {
  full: [(F) => {}, (F) => { F.foe0.hp = 4000; }], half: [(F) => { F.foe0.hp = 2000; }, () => {}], ill: [(F) => F.foe0.statuses.push({ id: 'slow', turns: 3 }), () => {}], clean: [() => {}, (F) => F.foe0.statuses.push({ id: 'slow', turns: 3 })], big: [(F) => { F.me.hp = 100; }, (F) => { F.foe0.hp = 100; }],
  lone: [(F) => { F.foe1.x = 11; F.foe1.z = 1; }, () => {}], pack: [(F) => { F.pal.x = 6; F.pal.z = 4; }, () => {}], mage: [(F) => { F.foe0.abilities.push(add('s x1 mp')); }, () => {}], steel: [(F) => F.foe0.statuses.push({ id: 'def_up', turns: 3, value: 0.1 }), () => {}], rear: [(F) => { F.foe0.fx = 1; }, () => {}],
  me: [(F) => { F.me.hp = 1000; }, () => {}], hale: [() => {}, (F) => { F.me.hp = 1000; }], alone: [(F) => { F.pal.x = 0; F.pal.z = 0; }, () => {}], crowd: [() => {}, (F) => { F.foe1.x = 11; F.foe1.z = 1; }], open: [() => {}, (F) => { F.me.turnsTaken = 3; }], late: [(F) => { F.me.turnsTaken = 6; }, () => {}], run: [(F) => { F.me.ran = 3; }, () => {}], still: [() => {}, (F) => { F.me.moved = true; F.me.ran = 2; }],
  hid: [(F) => F.me.statuses.push({ id: 'hidden', turns: 3 }), () => {}], night: [(F) => { F.b.ctx.night = true; }, () => {}], grave: [(F) => F.b.corpses.push({ uid: 'x', x: 0, z: 0 }), () => {}], dry: [(F) => { F.me.mp = 1; }, () => {}], bare: [() => {}, (F) => F.me.statuses.push({ id: 'haste', turns: 3 })], gilt: [(F) => F.me.statuses.push({ id: 'haste', turns: 3 }, { id: 'atk_up', turns: 3, value: 0.1 }), () => {}],
  inf: [(F) => inf(F), (F) => inf(F, 2)], noinf: [(F) => inf(F, 2), () => {}],
  hit: [() => {}, null], kill: [(F) => { F.foe0.hp = 1; }, () => {}], crit: [(F) => { F.me.s.crit = 100; }, () => {}], miss: [(F) => { F.me.s.acc = -9000; F.b.rng.float = () => 0.99; }, () => {}], live: [() => {}, (F) => { F.foe0.hp = 1; }], many: [() => {}, null], then: [() => {}, null],
};
for (const s of ['burn', 'bleed', 'poison', 'slow', 'root', 'wet', 'mark', 'blind', 'fear', 'silence', 'fester']) SO[s] = [(F) => F.foe0.statuses.push({ id: s, turns: 3, value: 1 }), () => {}];
test('every case is asked rightly, and a skill hits harder for it', () => {
  for (const k of Object.keys(IF)) {
    const [yes, no] = SO[k] || assert.fail(`${k} is not tried`);
    for (const [set, want] of [[yes, true], [no, false]]) {
      if (!set) continue;
      const F = field({ foes: 3 });
      set(F);
      use(F.b, F.me, `m x1${k === 'many' ? ' a1' : ''} ${k}>ward_fire:9`, F.foe0);
      assert.equal(has(F.me, 'ward_fire'), want, `${k}: ${want}`);
      if (IF[k][1]) continue;
      const calc = (w) => { const G = field({ foes: 3 }); set(G); const id = add(w); return G.b.attackCalc(G.me, G.foe0, ABILITIES[id], G.b.has(G.me, 'hidden')).mult; };
      const r = calc(`m x1 ${k}>x1.5`) - calc('m x1');
      assert.equal(r > 0.3, want, `${k}: x (${r})`);
    }
  }
});
test('the always-on ones answer to the moment', () => {
  const mult = (words, set) => { const F = field({ me: words, foes: 3 }); set?.(F); return F.b.attackCalc(F.me, F.foe0, ABILITIES.attack, false).mult; };
  const base = mult('def+1');
  for (const [w, set] of [['night%30', (F) => { F.b.ctx.night = true; }], ['crowd%10'], ['mana%30'], ['spent%30', (F) => { F.me.mp = 0; }], ['dressed%10', (F) => F.me.statuses.push({ id: 'haste', turns: 3 }, { id: 'regen', turns: 3 })], ['proud%20'], ['duel%30', (F) => { F.foe1.x = 11; }], ['rooted%30'], ['few%20'], ['small%30', (F) => { F.foe0.hp = 10; }], ['wade%30', (F) => F.foe0.statuses.push({ id: 'wet', turns: 3 })], ['grave%20', (F) => F.b.corpses.push({}, {})], ['wall%40', (F) => { F.me.s.def = 80; }], ['company%20', (F) => { F.pal.summoner = 'me'; }]]) assert.ok(mult(w, set) > base + 0.1, `${w}: ${mult(w, set)} over ${base}`);
});
test('Auto sees them: a kill-switch is used on the one it would kill', () => {
  const F = field({ foes: 2 }), id = add('m x1 kill>again');
  F.foe0.hp = 5;
  const C = F.b.aiCtx ? F.b.aiCtx(F.me) : null;
  if (C) assert.ok(F.b.knValue(F.me, F.foe0, ABILITIES[id], 50, C) > F.b.knValue(F.me, F.foe1, ABILITIES[id], 50, C));
});

test('whom "the foe" is: the nearest when nobody was struck, and each one an area struck', () => {
  let F = field({ foes: 3 });
  use(F.b, F.me, 'b def_up:2 then>!mark:2', F.me);
  assert.ok(has(F.foe0, 'mark') && !has(F.foe2, 'mark'), 'a skill on yourself: the nearest');
  F = field({ foes: 3 });
  use(F.b, F.me, 's x1 a1 r5 hit>!slow:2 then>!wither10:atk', F.foe0);
  assert.ok(has(F.foe0, 'slow') && has(F.foe1, 'slow') && !has(F.foe2, 'slow'), 'an area: each it struck');
  F = field({ foes: 3 }); F.b.applyStatus(F.me, F.foe1, 'poison', 1, 3, 5);
  use(F.b, F.me, 's x1 a1 r5 poison>!late30 poison>!root:1', F.foe0);
  assert.ok(has(F.foe1, 'root') && !has(F.foe0, 'root'), 'the case is asked of each of them');
  F = field({ me: 'kill>!fear:1', foes: 3 }); F.foe0.hp = 1;
  use(F.b, F.me, 'm x1', F.foe0);
  assert.ok(has(F.foe1, 'fear') && !has(F.foe2, 'fear'), 'one falls: the nearest left');
  const text = (l) => skillText(readSkill(`T|${l}|x`)[1]);
  assert.match(text('b def_up:2 then>!mark:2 then>!late20'), /You Mark the nearest foe for 2 turns\. The nearest foe's next turn comes 20% later/);
  assert.match(text('s x1 a1 hit>!slow:2 many>rob'), /If it lands, you Slow every foe hit for 2 turns\. If it hits two or more foes, you steal a buff one of them has/);
  assert.match(text('m x1 hit>!slow:2'), /If it lands, you Slow the foe for 2 turns/);
  assert.match(passiveText(readPassive(['every3>!slow:1,!mark:1'])), /you Slow the nearest foe for 1 turn and you Mark that foe for 1 turn/);
  assert.match(passiveText(readPassive(['near>!slow:1'])), /you Slow the foe for 1 turn/);
});

test('someone made steady is not thrown back until their next turn, a friend as well as you', () => {
  const F = field({ me: '', foes: 1 });
  F.pal.statuses.push({ id: 'fear', turns: 3 });
  F.b.knDo(F.me, readKnack('kill>&steady', true, WORTH), {});
  assert.ok(!has(F.pal, 'fear'));
  const at = [F.pal.x, F.pal.z];
  F.b.push(F.foe0, F.pal, 2);
  assert.deepEqual([F.pal.x, F.pal.z], at);
  F.b.startTurn(F.pal);
  F.pal.traits.delete('brute');
  F.b.push(F.foe0, F.pal, 2);
  assert.notDeepEqual([F.pal.x, F.pal.z], at);
  assert.match(knackText(readKnack('cast4>&next12', true, WORTH), true), /the next blow or attack skill of each friend within 3 cells deals 12% more damage/);
});

// ---------------- the words, and that they are true (#450)
const kitted = Object.entries(ABILITIES).filter(([, a]) => a.kit);
test('a skill card reads as plain sentences: who protects whom, who must attack whom, never a rule\'s own word', () => {
  const A = kitted.find(([, a]) => a.name === 'Nobody You Love')[1];
  assert.match(A.desc, /^You and every friend within 4 cells cannot be charmed, frightened or put to sleep for 3 turns\. You protect them for 1 turn: an attack aimed at just one of those friends hits you instead, as long as you are right next to that friend\. Friends within 3 cells regain 5% of health each turn for 3 turns\./);
  for (const [id, a] of kitted) {
    assert.doesNotMatch(a.desc, /gets? you take|\bgets? (taunt|slow|fear|root|stun|mark|guarded)\b|will be Taunted|up to 1 cells|Leave (one foe|them) .*with|undefined|NaN/, `${id}: ${a.desc}`);
    assert.doesNotMatch(a.desc, /(friends within 3 cells [^.;,]*) and friends within 3 cells (get|take|regain|are)/i, `${id}: ${a.desc}`);
  }
});
test('nothing a skill gives is a thing that does nothing: nobody guards themselves, no good thing is put on a foe, no 0% chance', () => {
  const GOOD = new Set(['atk_up', 'def_up', 'mdef_up', 'eva_up', 'acc_up', 'regen', 'empower', 'shield', 'haste', 'hidden', 'fortress', 'guarded', 'guard', 'bless', 'rage', 'mindward', 'flameblade', 'masked', 'decoy']);
  for (const [id, a] of kitted) {
    for (const [s, ch] of a.selfStatus || []) { assert.ok(ch > 0, id); assert.ok(s !== 'guarded' || a.allies, `${id} guards only its own user`); assert.ok(!(a.allies && ['fear', 'stun', 'slow', 'root', 'sleep', 'charm'].includes(s)), `${id} harms its own side`); }
    for (const [s, ch] of a.status || []) { assert.ok(ch > 0, id); if (a.target === 'enemy') assert.ok(!GOOD.has(s), `${id} puts ${s} on a foe`); }
    for (const K of [...(a.kn || []), ...(a.mods?.knacks || [])]) for (const D of K.do) if (D.st) assert.ok(!(D.w === '' && D.e === 'guarded'), `${id} guards only its own user`);
  }
});
test('a Taunt a skill puts about its user: every foe within 3 cells must attack them, one further off is left alone', () => {
  const [id] = kitted.find(([, a]) => a.name === 'Wall of a Man');
  const u = unitFromMonster('skeleton_warrior', 'ally', { lvl: 40, uid: 'u' }), near = unitFromMonster('goblin', 'enemy', { lvl: 5, uid: 'n' }), far = unitFromMonster('goblin', 'enemy', { lvl: 5, uid: 'f' });
  const b = new Battle({ grid: { w: 16, h: 16, blocked: new Uint8Array(256), height: new Float32Array(256), water: new Uint8Array(256), ox: 0, oz: 0, blockH: new Float32Array(256) }, seed: 4, allies: [u], enemies: [near, far], inv: [] });
  Object.assign(u, { x: 5, z: 5, sp: 99, maxSp: 99 }); Object.assign(near, { x: 7, z: 5 }); Object.assign(far, { x: 12, z: 5 });
  u.abilities.push(id); b.cur = u; u.acted = false;
  assert.ok(b.act(u, id, u.x, u.z));
  assert.equal(b.stat(near, 'taunt')?.src, 'u', 'the near one must come at them');
  assert.ok(!b.has(far, 'taunt') && !b.has(u, 'taunt'), 'the far one, and the one who called, are not Taunted');
});

// (the owner, of Kick It Till It Starts: "This is a buff, so how would it miss?")
test('no skill waits for something that can never happen to it: a skill that strikes nobody does not miss, land, crit or kill, and one that never misses has no "if it misses"', () => {
  let n = 0;
  for (const A of Object.values(ABILITIES)) for (const K of (A.kind !== 'passive' && A.kn) || []) {
    n++;
    if (!A.power) assert.ok(!['miss', 'hit', 'crit', 'kill'].includes(K.on), `${A.name}: ${A.desc}`);
    if (A.sure) assert.notEqual(K.on, 'miss', `${A.name}: ${A.desc}`);
  }
  assert.ok(n > 1000);
  const kick = Object.values(ABILITIES).find((A) => A.name === 'Kick It Till It Starts');
  assert.match(kick.desc, /There is a 33% chance that the skill with your longest cooldown left is ready again\./);
});
