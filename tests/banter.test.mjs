// What Gojo and Sukuna say to each other, walking and fighting (#455: data/banter.js, game/banter.js, game/battletalk.js).
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
await import('../js/game/game.js');
const { ALLIED, AGAINST, ROAD, duets, counted } = await import('../js/data/banter.js');
const { BattleTalk, pairId } = await import('../js/game/battletalk.js');
const { fitting, Banter } = await import('../js/game/banter.js');
const { buildSorcerer, easyShare } = await import('../js/sim/jujutsu.js');
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');

const flat = () => ({ w: 14, h: 14, blocked: new Uint8Array(196), height: new Float32Array(196), water: new Uint8Array(196), ox: 0, oz: 0, blockH: 1 });
const unit = (id, side, lvl = 70) => { const c = buildSorcerer(id, lvl); c.rolls ||= {}; CH.restore(c); return unitFromChar(c, side, { uid: id }); };
const talk = (units, o = {}) => new BattleTalk({ units: () => units, mode: () => o.mode || 'Everyone', mine: () => false, seed: o.seed || 5, bout: !!o.bout, mood: () => o.mood ?? 0 });

test('every exchange is between the two of them, short enough to read over a head, and none is there twice', () => {
  const all = [...Object.values(ALLIED), ...Object.values(AGAINST), [...ROAD]].flat(), seen = new Set();
  assert.ok(all.length > 190, `${all.length}`);
  for (const x of all) {
    const said = x.lines.map((l) => l[1]).join('|');
    assert.ok(!seen.has(said), said); seen.add(said);
    x.lines.forEach(([who, line], i) => {
      assert.ok(who === 'gojo' || who === 'sukuna'); assert.ok(line.length > 1 && line.length <= 95, line);
      if (i) assert.notEqual(who, x.lines[i - 1][0], said);
      assert.ok(!/\bhim\b.*\byou\b.*player/i.test(line)); assert.ok(!/[{}]/.test(counted(line, 3, 2)), line);
    });
  }
  assert.equal(counted('{G} to {s}.', 3, 1), 'Three to one.');
  for (const [name, B] of [['ALLIED', ALLIED], ['AGAINST', AGAINST]]) for (const k of Object.keys(B)) for (const mood of ['sharp', 'easy']) assert.ok(duets(B, k, mood).length || /^big|^back/.test(k), `${name}.${k} ${mood}`);
  assert.equal(new Set(ROAD.map((x) => x.id)).size, ROAD.length);
});

test('on the road: what fits the place, sharp or easy by trust, and nothing about you when they are not with you', () => {
  const c = { mood: 'sharp', party: false, night: false, rain: false, fog: false, forest: false, town: false, outside: true };
  for (let i = 0; i < 20; i++) for (const x of fitting(c)) { assert.notEqual(x.mood, 'easy'); assert.ok(!x.you); assert.ok(!['rain', 'woods', 'asleep'].includes(x.id)); }
  assert.ok(ROAD.filter((x) => x.when && !x.after).length > 5);
  const wet = new Set(); for (let i = 0; i < 40; i++) for (const x of fitting({ ...c, rain: true })) wet.add(x.id);
  assert.ok(wet.has('rain'));
  assert.ok(!fitting(c, ROAD.map((x) => x.id)).length, 'nothing left once all have been heard');
  const after = fitting({ ...c, after: true, g: 3, s: 1 });
  assert.ok(after.length >= 3 && after.every((x) => x.mood === 'sharp'));
  const S = { npcs: { gojo: { trust: 0 }, sukuna: { trust: 0 } }, player: {} };
  assert.equal(easyShare(S), 0);
  S.npcs.gojo.trust = 95; S.npcs.sukuna.trust = 60; assert.equal(easyShare(S), 0.25);
  S.npcs.sukuna.trust = 89; assert.equal(easyShare(S), 0.5);
  S.player.jj = { peace: true }; assert.equal(easyShare(S), 1);
});

test('in a battle on one side: who finished what, whose kill it was, who is hurt, and how many each has', () => {
  const g = unit('gojo', 'ally'), s = unit('sukuna', 'ally'), foes = [1, 2, 3].map((i) => unitFromMonster('ogre', 'enemy', { lvl: 30, uid: 'o' + i }));
  const us = [g, s, ...foes], snap = () => Object.fromEntries(us.map((u) => [u.uid, { alive: u.alive, hp: u.hp, maxHp: u.maxHp, statuses: u.statuses }]));
  assert.equal(pairId(g), 'gojo'); assert.equal(pairId(foes[0]), null);
  let steals = 0, kills = 0, lows = 0;
  for (let seed = 1; seed < 40; seed++) {
    const t = talk(us, { seed });
    const start = t.hear({ type: 'act', uid: 'gojo', ability: 'attack', snap: snap() });
    assert.ok(start.length >= 2 && start.every((x) => ['gojo', 'sukuna'].includes(x.uid)), 'they open it');
    assert.ok(start[1].delay > start[0].delay + 0.9);
    t.hear({ type: 'damage', uid: 'o1', src: 'sukuna', amount: 5, snap: snap() });
    const a = t.hear({ type: 'act', uid: 'gojo', ability: 'attack', snap: snap() }); assert.equal(a.length, 0);
    const k = t.hear({ type: 'damage', uid: 'o1', src: 'gojo', amount: 50, kill: true, snap: snap() });
    assert.equal(t.tally.gojo, 1);
    if (k.length && k[0].moment === 'duet') { steals++; assert.ok(ALLIED.stealG.some((x) => x.lines[0][1] === k[0].line), k[0].line); }
    for (let i = 0; i < 5; i++) t.hear({ type: 'act', uid: 'o2', ability: 'attack', snap: snap() });
    const k2 = t.hear({ type: 'damage', uid: 'o2', src: 'gojo', amount: 50, kill: true, snap: snap() });
    if (k2.length && k2[0].moment === 'duet') { kills++; assert.ok(!k2.some((x) => /[{}]/.test(x.line))); if (/^That's/.test(k2[0].line)) assert.match(k2[0].line, /two/); }
    t.hear({ type: 'act', uid: 'o3', ability: 'attack', snap: snap() });
    const w = snap(); w.sukuna.hp = Math.round(w.sukuna.maxHp * 0.3);
    const low = t.hear({ type: 'damage', uid: 'sukuna', src: 'o3', amount: Math.round(w.sukuna.maxHp * 0.4), snap: w });
    if (low.some((x) => x.moment === 'duet')) { lows++; assert.equal(low[0].uid, 'gojo'); }
  }
  assert.ok(steals > 25 && kills > 8 && lows > 25, `${steals} ${kills} ${lows}`);
  // easy once they have made it up
  const t = talk(us, { mood: 1 }), L = t.hear({ type: 'act', uid: 'gojo', ability: 'attack', snap: snap() });
  assert.ok(ALLIED.start.some((x) => x.mood === 'easy' && x.lines[0][1] === L[0].line));
  assert.deepEqual(talk(us, { mode: 'Off' }).hear({ type: 'act', uid: 'gojo', ability: 'attack', snap: snap() }), []);
});

test('against each other: a whole fight of it, the same on every screen, and it changes nothing in the fight', () => {
  const run = (mood, hear) => {
    const g = unit('gojo', 'ally'), s = unit('sukuna', 'enemy'), b = new Battle({ grid: flat(), seed: 11, allies: [g], enemies: [s], inv: [] });
    const t = hear ? new BattleTalk({ units: () => b.units, mode: () => 'Everyone', mine: () => false, seed: 7, bout: true, mood: () => mood }) : null, said = [];
    for (let i = 0; i < 80 && b.state === 'active'; i++) { const u = b.next(); if (!u) break; b.runAI(u); for (const e of b.events.splice(0)) if (t) said.push(...t.hear(e)); }
    return { said, end: [b.state, b.turn, g.hp, s.hp].join() };
  };
  const a = run(0, true), again = run(0, true), quiet = run(0, false);
  assert.equal(a.end, quiet.end); assert.deepEqual(a.said, again.said);
  const D = a.said.filter((x) => x.moment === 'duet');
  assert.ok(D.length >= 6, D.map((x) => x.line).join(' / '));
  assert.ok(D.some((x) => x.uid === 'gojo') && D.some((x) => x.uid === 'sukuna'));
  assert.equal(new Set(D.map((x) => x.line)).size, D.length, 'nothing twice');
  const books = Object.values(AGAINST).flat().flatMap((x) => x.lines.map((l) => l[1]));
  for (const x of D) assert.ok(books.includes(x.line), x.line);
});

test('walking with you they start after a while, and are quiet when one of them is not there', () => {
  const ent = () => ({ model: { visible: true }, body: { pos: { x: 100, y: 30, z: 100 } } });
  const S = { t: 40000, party: ['gojo', 'sukuna'], player: { metSorcerers: 1 }, npcs: { gojo: { alive: true, trust: 10 }, sukuna: { alive: true, trust: 10 } }, companions: { gojo: { hp: 1 }, sukuna: { hp: 1 } } };
  const heard = [], g = { S, mode: 'explore', player: { body: { pos: { x: 101, y: 30, z: 101 } } }, entities: { comp: new Map([['gojo', ent()], ['sukuna', ent()]]), npc: new Map() }, ui: { modalOpen: () => false, subtitle: (who, line) => heard.push([who, line]) } };
  const B = new Banter(g); B.at = () => null; // (out of the picture: named, low on the screen)
  for (let i = 0; i < 40 * 10; i++) B.update(0.1);
  assert.ok(heard.length >= 2, `${heard.length}`); assert.ok(S.player.jj.said.length === 1);
  const n = heard.length; g.mode = 'menu'; for (let i = 0; i < 3000; i++) B.update(0.1); assert.equal(heard.length, n);
  g.mode = 'explore'; S.companions.sukuna.injured = 2; for (let i = 0; i < 3000; i++) B.update(0.1); assert.equal(heard.length, n);
  S.companions.sukuna.injured = 0; g.duoTally = { g: 2, s: 5, at: performance.now() };
  for (let i = 0; i < 80; i++) B.update(0.1);
  assert.ok(heard.length > n && !g.duoTally); assert.match(heard.slice(n).map((x) => x[1]).join(' '), /[Ff]ive/);
});
