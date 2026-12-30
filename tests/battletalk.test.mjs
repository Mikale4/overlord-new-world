// Who speaks up in a fight, and when (js/game/battletalk.js, js/data/battlelines.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOMENTS, DOMAIN_MOMENTS, COMMON, TRAIT_LINES, OWN, KIND, NOISE, SILENT, VOICE } from '../js/data/battlelines.js';
import { BattleTalk, isBout, voiceOf, linesFor, callName, TALK_MODES } from '../js/game/battletalk.js';
import { battleFxOptions } from '../js/game/battlecine.js';
import { MONSTERS } from '../js/data/monsters.js';
import { PERSONA } from '../js/data/personality.js';
import { Battle, unitFromMonster } from '../js/rpg/combat.js';

const U = (uid, side, o = {}) => ({ uid, side, name: o.name || uid, kind: 'char', ref: { id: uid, traits: o.traits || [], karma: 0 }, isPlayer: !!o.player, hp: 100, maxHp: 100, alive: true, statuses: [], tags: ['humanoid'], x: o.x || 0, z: 0, ...o.u });
const snap = (us, ch = {}) => Object.fromEntries(us.map((u) => [u.uid, { hp: u.hp, maxHp: u.maxHp, alive: u.alive, statuses: u.statuses, ...(ch[u.uid] || {}) }]));
const talk = (us, o = {}) => new BattleTalk({ units: () => us, mode: () => o.mode || 'Everyone', mine: () => true, seed: o.seed || 5 });
const every = (f) => { let n = 0; for (let s = 1; s <= 60; s++) n += f(s) ? 1 : 0; return n / 60; };

test('every person of the story and every guest has words for every moment; people at large have enough of them', () => {
  for (const m of MOMENTS) assert.ok(COMMON[m]?.length >= 4, `common ${m}`);
  for (const [id, V] of Object.entries(OWN)) for (const m of MOMENTS) assert.ok(V[m]?.length, `${id} has nothing to say at ${m}`);
  for (const T of [COMMON, ...Object.values(TRAIT_LINES), ...Object.values(OWN), ...Object.values(KIND), ...Object.values(NOISE)]) for (const [m, L] of Object.entries(T)) {
    assert.ok(MOMENTS.includes(m) || (DOMAIN_MOMENTS.includes(m) && ['trap_trick', 'hellsing', 'gojo', 'sukuna'].some((id) => OWN[id] === T)), m);
    for (const l of L) { assert.ok(l && l.length <= 90, l); assert.ok(!/[{}]/.test(l.replaceAll('{who}', '').replaceAll('{you}', '')), l); }
  }
  for (const t of Object.keys(TRAIT_LINES)) assert.ok(PERSONA[t], t);
});

test('every voice is of a real creature, and the Tomb\'s named people say nothing', () => {
  for (const [id, v] of Object.entries(VOICE)) { assert.ok(MONSTERS[id], id); assert.ok(KIND[v] || NOISE[v], v); assert.ok(!SILENT.has(id), id); }
  for (const id of SILENT) assert.ok(MONSTERS[id], id);
  for (const id of ['ainz', 'albedo', 'shalltear', 'aura', 'mare', 'cocytus', 'demiurge', 'rubedo', 'gargantua', 'sebas_dragon']) assert.equal(voiceOf(unitFromMonster(id, 'enemy')), null, id);
  assert.ok(linesFor(unitFromMonster('goblin', 'enemy'), 'hurt').length);
  assert.ok(linesFor(unitFromMonster('wolf', 'enemy'), 'hurt').every((l) => /[!*.]/.test(l)));
  assert.equal(voiceOf(unitFromMonster('goblin', 'ally', { summoner: 'x' })), null); // a summoned thing
});

test('the moments that matter are nearly always heard; ordinary wounds only now and then', () => {
  const run = (hp, amount) => every((seed) => { const a = U('a', 'ally'), e = U('e', 'enemy'), t = talk([a, e], { seed }); t.did.add('start'); t.hear({ type: 'act', uid: 'e', ability: 'attack', snap: snap([a, e]) }); return t.hear({ type: 'damage', uid: 'a', src: 'e', amount, snap: snap([a, e], { a: { hp } }) }).some((x) => x.uid === 'a'); });
  assert.equal(run(6, 30), 1); assert.ok(run(25, 20) > 0.6); const small = run(90, 5); assert.ok(small > 0.02 && small < 0.35, String(small));
});

test('a friend cut down is mourned by name, a comeback answered, the last one standing speaks', () => {
  const a = U('a', 'ally', { name: 'Anna Reed' }), b = U('b', 'ally', { name: 'Bo Hart', x: 1 }), c = U('c', 'ally', { name: 'Cid', x: 2 }), e = U('e', 'enemy');
  const heard = every((seed) => { const t = talk([a, b, c, e], { seed }); t.did.add('start'); t.hear({ type: 'act', uid: 'e', ability: 'attack', snap: snap([a, b, c, e]) }); const L = t.hear({ type: 'death', uid: 'a', snap: snap([a, b, c, e], { a: { alive: false, hp: 0 } }) }); for (const x of L) { assert.equal(x.moment, 'fallen'); assert.match(x.line, /Anna/); assert.doesNotMatch(x.line, /Reed/); } return L.length; });
  assert.ok(heard > 0.7);
  const t = talk([a, b, c, e]); t.hear({ type: 'act', uid: 'b', ability: 'attack', snap: snap([a, b, c, e]) });
  const L = t.hear({ type: 'revive', uid: 'a', src: 'b', snap: snap([a, b, c, e]) }); assert.equal(L[0].moment, 'back'); assert.equal(L[0].uid, 'a');
  const t2 = talk([a, b, c, e]); t2.did.add('start'); assert.equal(t2.hear({ type: 'death', uid: 'b', snap: snap([a, b, c, e], { a: { alive: false }, b: { alive: false } }) })[0].moment, 'last');
});

test('nobody speaks asleep, silenced or when told not to; the leader is named only by those who follow', () => {
  const a = U('a', 'ally', { player: true, name: 'Aisha' }), b = U('b', 'ally', { traits: ['devoted'], x: 1 }), e = U('e', 'enemy');
  const hit = (us, o, st) => { const t = talk(us, o); t.did.add('start'); t.hear({ type: 'act', uid: 'e', ability: 'attack', snap: snap(us) }); return t.hear({ type: 'damage', uid: o.uid, src: 'e', amount: 40, snap: snap(us, { [o.uid]: { hp: 5, statuses: st || [] } }) }).filter((x) => x.uid === o.uid); };
  assert.equal(hit([a, b, e], { uid: 'a' }).length, 1); assert.equal(hit([a, b, e], { uid: 'a', mode: 'Not my own character' }).length, 0); assert.equal(hit([a, b, e], { uid: 'b', mode: 'Off' }).length, 0);
  assert.equal(hit([a, b, e], { uid: 'b' }, [{ id: 'sleep' }]).length, 0);
  let named = 0; for (let seed = 1; seed < 80; seed++) for (const x of hit([a, b, e], { uid: 'b', seed })) { assert.doesNotMatch(x.line, /[{}]/); if (/Aisha/.test(x.line)) named++; }
  assert.ok(named > 5);
  const foe = U('f', 'enemy', { traits: ['devoted'] }); for (let seed = 1; seed < 40; seed++) for (const x of hit([a, foe, e], { uid: 'f', seed })) assert.doesNotMatch(x.line, /[{}]|Aisha/);
});

test('in a bout nobody has last words: they yield, and their friends carry on', () => {
  const a = U('rimuru', 'ally', { name: 'Rimuru Tempest' }), b = U('b', 'ally', { x: 1 }), c = U('c', 'ally', { x: 2 }), e = U('e', 'enemy'), us = [a, b, c, e];
  for (let seed = 1; seed < 30; seed++) { const t = new BattleTalk({ units: () => us, mode: () => 'Everyone', mine: () => true, seed, bout: true }); t.did.add('start'); t.hear({ type: 'act', uid: 'e', ability: 'attack', snap: snap(us) });
    const L = [...t.hear({ type: 'damage', uid: 'rimuru', src: 'e', amount: 50, kill: true, snap: snap(us, { rimuru: { hp: 0, alive: false } }) }), ...t.hear({ type: 'death', uid: 'rimuru', snap: snap(us, { rimuru: { hp: 0, alive: false } }) })];
    for (const x of L) assert.ok(['out', 'mate', 'kill'].includes(x.moment), x.moment); }
  assert.ok(isBout({ arena: 'x' }) && isBout({ duel: true }) && isBout({ spar: true })); assert.ok(!isBout({ duel: true, felon: true }) && !isBout({}) && !isBout(null) && !isBout({ war: 1 }));
});

test('names: first names for people, whole names where that is the name', () => {
  assert.equal(callName({ kind: 'char', name: 'Brain Unglaus' }), 'Brain'); assert.equal(callName({ kind: 'char', name: 'Trap Trick' }), 'Trap Trick'); assert.equal(callName({ kind: 'monster', name: 'Goblin Archer 2' }), 'Goblin Archer'); assert.equal(callName({ kind: 'monster', name: 'Go Gin, the Martial Lord' }), 'Go Gin');
});

test('a real fight: some lines, not a stream of them, and the fight itself is unchanged', () => {
  const fight = (withTalk) => {
    const w = 14, g = { w, h: w, ox: 0, oz: 0, height: new Int16Array(w * w), blocked: new Uint8Array(w * w), water: new Uint8Array(w * w) };
    const mk = (id, side, i) => unitFromMonster(id, side, { uid: `${side}${i}`, lvl: 12 });
    const b = new Battle({ grid: g, seed: 42, inv: [], canFlee: false, allies: ['soldier', 'guard', 'soldier', 'imperial'].map((id, i) => mk(id, 'ally', i)), enemies: ['goblin', 'ogre', 'hobgoblin', 'goblin'].map((id, i) => mk(id, 'enemy', i)) });
    let said = 0, acts = 0; const t = withTalk && new BattleTalk({ units: () => b.units, mode: () => 'Everyone', mine: () => false, seed: 3 });
    const drain = () => { for (const e of b.events.splice(0)) { if (e.type === 'act') acts++; if (t) said += t.hear(e).length; } };
    b.next(); for (let i = 0; i < 600 && b.state === 'active'; i++) { b.runAI(b.cur); drain(); if (b.state === 'active') b.next(); } drain();
    return { said, acts, end: b.units.map((u) => [u.uid, u.hp, u.alive]) };
  };
  const a = fight(true), b = fight(false);
  assert.deepEqual(a.end, b.end);
  assert.ok(a.acts > 10, `${a.acts} acts`); { assert.ok(a.said >= 2, `${a.said} lines in ${a.acts} acts`); assert.ok(a.said <= a.acts * 0.6, `${a.said} lines in ${a.acts} acts`); }
});

test('the setting', () => { const o = battleFxOptions.find((x) => x[0] === 'battleTalk'); assert.deepEqual(o[2], TALK_MODES); assert.equal(o[3], 'Everyone'); });

test('the four with a domain have words for every turn of a clash, and for every cheap trick in it (#485)', async () => {
  const { CLASH_MOMENTS, CLASH_LINES, TRICK_LINES } = await import('../js/data/clashlines.js'), { TRICKS } = await import('../js/game/clashtricks.js');
  const WHO = { gojo: 'void', sukuna: 'shrine', trap_trick: 'wonder', hellsing: 'purgatory' }; assert.deepEqual(Object.keys(CLASH_LINES), Object.keys(WHO));
  const all = [], len = (l, id) => { const t = l.replaceAll('{who}', 'Trap Trick'); assert.ok(t.length <= 100, `${id}: ${t}`); all.push(l); };
  for (const id of Object.keys(WHO)) for (const m of CLASH_MOMENTS) { assert.ok(CLASH_LINES[id][m]?.length >= 4, `${id} at ${m}`); assert.ok(CLASH_LINES[id][m].some((l) => !l.includes('{who}'))); CLASH_LINES[id][m].forEach((l) => len(l, `${id} ${m}`)); }
  const ids = Object.values(TRICKS).flat().map((t) => t.id); assert.equal(ids.length, 12); assert.equal(new Set(ids).size, 12); assert.deepEqual(Object.keys(TRICK_LINES).sort(), [...ids].sort());
  for (const [id, L] of Object.entries(TRICK_LINES)) { assert.ok(L.length >= 2, id); L.forEach((l) => len(l, id)); }
  assert.equal(new Set(all).size, all.length, 'no line twice');
  // one of them says it, by the name the other is called; nobody says anything with the setting off, or a line they have none for
  const a = U('x', 'ally', { u: { ref: { id: 'gojo', guest: 'gojo', traits: [], karma: 0 }, name: 'Satoru Gojo' } }), b = U('y', 'enemy', { u: { ref: { id: 'sukuna', guest: 'sukuna', traits: [], karma: 0 }, name: 'Ryomen Sukuna' } }), t = talk([a, b]), seen = new Set();
  for (let i = 0; i < 4; i++) { const l = t.clashLine(a, 'clashread', b); assert.equal(l.uid, 'x'); assert.ok(!l.line.includes('{who}')); seen.add(l.line); } assert.equal(seen.size, 4, 'not the same one again while there are others');
  assert.equal(talk([a, b], { mode: 'Off' }).clashLine(a, 'clashin', b), null); assert.ok(TRICK_LINES.blue.map((l) => l.replaceAll('{who}', 'Sukuna')).includes(t.clashLine(a, 'trick', b, TRICK_LINES.blue).line));
  assert.equal(new Set(t.clashOpening([a, b]).map((l) => l.uid)).size, 2);
});
