// The Legends and World weapons of the six new kinds of gun (data/gunlegends.js, #429), and the rules of the guardians
// who keep the World ones (rpg/gunrules.js), checked by hand; the games they play first are checked here as well. Their
// whole fights on Auto are in tests/bosses.test.mjs, and what every Legend has to pass is in tests/legends.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ||= { getItem: () => null, setItem() {}, removeItem() {} };
const { Battle, unitFromChar, unitFromMonster } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');
const { ITEMS } = await import('../js/data/items.js');
const { ABILITIES, STATUS_NAMES } = await import('../js/data/abilities.js');
const { BOSSES, BOSS_IDS } = await import('../js/data/bosses.js');
const { STORY_RECRUITS } = await import('../js/data/story_recruits.js');
const { RELIC_SITES, legendOf } = await import('../js/data/legends.js');
const { GUN_LEGEND_KINDS, GUN_SPECS, GUN_BOSSES } = await import('../js/data/gunlegends.js');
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

test('six kinds, three Legends and one World weapon of each, and each still fires the way its kind does', () => {
  assert.equal(GUN_LEGEND_KINDS.length, 6);
  assert.equal(GUN_SPECS.length, 24);
  for (const k of GUN_LEGEND_KINDS) {
    const w = ITEMS[legendOf(k, 'W')];
    for (const t of ['A', 'B', 'C', 'W']) assert.deepEqual(ITEMS[legendOf(k, t)].weapon.shot, ITEMS[k + '_adamantite'].weapon.shot, `${k} ${t}`);
    assert.equal(w.rarity, 'world');
    assert.equal(ABILITIES[w.grants[0]].item, w.id || legendOf(k, 'W'));
    const s = RELIC_SITES.find((x) => x.kind === k);
    assert.ok(s && GUN_BOSSES[s.boss], k);
    // well apart from every other guardian's ground
    for (const o of RELIC_SITES) if (o !== s) assert.ok(Math.hypot(o.x - s.x, o.z - s.z) > 60, `${s.name} and ${o.name}`);
  }
  for (const s of ['coin_heads', 'coin_tails', 'invited', 'sighted', 'selling', 'turning']) assert.ok(STATUS_NAMES[s], s);
});

test('the Man Who Broke Even: heads and he is hard to hurt, tails and he is easy; a critical hit knocks the coin over', () => {
  const { b, B, hero, turn, hit } = fight('turned_coin');
  B.hp = B.maxHp;
  const plain = hit(hero, B, 300);
  turn(B); assert.ok(['heads', 'tails'].includes(B.bqd.coin));
  B.bqd.coin = 'heads'; const h = hit(hero, B, 300);
  B.bqd.coin = 'tails'; const t = hit(hero, B, 300);
  assert.ok(Math.abs(h / plain - 0.67) < 0.02 && Math.abs(t / plain - 1.5) < 0.02, `${plain} ${h} ${t}`);
  B.bqd.coin = 'heads'; const c = hit(hero, B, 300, { crit: true });
  assert.equal(B.bqd.coin, 'tails'); assert.ok(Math.abs(c / plain - 1.5) < 0.02); assert.ok(b.has(B, 'coin_tails') && !b.has(B, 'coin_heads'));
  // never heads three times running
  let run = 0; for (let i = 0; i < 60; i++) { turn(B); run = B.bqd.coin === 'heads' ? run + 1 : 0; assert.ok(run <= 2); }
  // what the toss before the fight left
  const f = fight('turned_coin', { called: true }); for (let i = 0; i < 2; i++) { f.turn(f.B); assert.equal(f.B.bqd.coin, 'tails'); }
  const g = fight('turned_coin', { fleeced: true }); for (let i = 0; i < 2; i++) { g.turn(g.B); assert.equal(g.B.bqd.coin, 'heads'); }
});

test('the Doorkeeper: whoever he has not called is shown out of his three paces, and whoever he has hits him harder from inside', () => {
  const { b, B, us, turn, hit, place, said, over } = fight('the_threshold');
  const door = b.units.find((u) => u.mid === 'nowhere_door'); assert.ok(door);
  B.bqd.door = { x: door.x, z: door.z };
  turn(B); const g = us.find((u) => u.uid === B.bqd.guest); assert.ok(g && b.has(g, 'invited'));
  const other = us.find((u) => u !== g);
  place(other, door.x + 2, door.z + 2); place(g, door.x - 2, door.z - 2);
  const inG = hit(g, B, 300), inO = hit(other, B, 300); place(other, door.x + 6, door.z + 6); const out = hit(other, B, 300);
  assert.ok(Math.abs(inG / inO - 1.6) < 0.02 && Math.abs(out / inO - 0.67) < 0.02);
  assert.equal(hit(g, door, 500), 0, 'the door is a door');
  // his next turn: the one he did not call is thrown out, the guest walks free
  place(other, door.x + 2, door.z + 2);
  const h = other.hp, gh = g.hp; turn(B);
  assert.ok(h - other.hp > other.maxHp * 0.1); assert.ok(cheb(other, door) > 3); assert.equal(g.hp, gh); assert.ok(said('Shown out'));
  assert.notEqual(B.bqd.guest, g.uid, 'he calls someone else');
  // he goes back to his door
  place(B, 1, 18); over(B); assert.ok(cheb(B, door) <= 1);
  // on the list: all of you may stand there for his first two turns; barred: nobody is called
  const L = fight('the_threshold', { listed: true }), d2 = L.b.units.find((u) => u.mid === 'nowhere_door');
  L.us.forEach((u, i) => L.place(u, d2.x - 2 + i * 2, d2.z + 2)); const hp = L.us.map((u) => u.hp); L.turn(L.B); assert.deepEqual(L.us.map((u) => u.hp), hp);
  const X = fight('the_threshold', { barred: true }); X.turn(X.B); assert.equal(X.B.bqd.guest, null); X.turn(X.B); assert.equal(X.B.bqd.guest, null); X.turn(X.B); assert.ok(X.B.bqd.guest);
});

test('the Hart Royal: the shot goes from one to the next and is heavier each time; led to him, it takes him instead', () => {
  const { b, B, us, turn, place, said } = fight('ricochet');
  place(B, 10, 18); place(us[0], 4, 1); place(us[1], 7, 1); place(us[2], 10, 1); us.forEach((u) => { u.shield = 0; });
  assert.equal(turn(B), false); assert.ok(said('Sighted') && b.units.some((u) => b.has(u, 'sighted')));
  B.bqd.aim = us[0].uid; assert.ok(b.bqMarks().length >= 3);
  const hp = us.map((u) => u.hp); assert.equal(turn(B), true);
  const lost = us.map((u, i) => (hp[i] - u.hp) / u.maxHp); assert.ok(lost[0] > 0.1 && lost[1] > lost[0] && lost[2] > lost[1], lost.join(' '));
  // stand apart and it stops
  us.forEach((u) => { u.hp = u.maxHp; }); place(us[1], 14, 1); place(us[2], 19, 6); turn(B); B.bqd.aim = us[0].uid; turn(B);
  assert.ok(us[0].hp < us[0].maxHp && us[1].hp === us[1].maxHp && us[2].hp === us[2].maxHp);
  // and walk up to him: it goes on to him
  turn(B); B.bqd.aim = us[0].uid; place(us[0], 10, 15); const bh = B.hp; turn(B);
  assert.equal(bh - B.hp, Math.round(B.maxHp * 0.09)); assert.ok(b.has(B, 'def_down') && said('His own shot'));
  // downwind of him: the first two do not bounce
  const f = fight('ricochet', { downwind: true }); f.us.forEach((u, i) => f.place(u, 4 + i * 2, 1));
  for (let i = 0; i < 2; i++) { f.us.forEach((u) => { u.hp = u.maxHp; }); f.turn(f.B); f.turn(f.B); assert.equal(f.us.filter((u) => u.hp < u.maxHp).length, 1); }
  const s = fight('ricochet', { scented: true }); assert.ok(s.B.bqd.aim);
});

test('the Rapid Auctioneer: meet the reserve between one turn and the next and the lot is yours; miss it and it is hers', () => {
  const { b, B, us, hero, turn, hit, said } = fight('going_twice');
  turn(B); assert.ok(B.bqd.lot && b.has(B, 'selling'));
  const lot = (id) => { B.bqd.lot = id; B.bqd.sum = 0; B.bqd.bids = {}; };
  us.forEach((u) => { u.hp = Math.round(u.maxHp * 0.5); });
  lot('tonic'); while (B.bqd.sum < B.maxHp * 0.06) hit(hero, B, 400);
  const h = hero.hp; turn(B); assert.ok(said('Sold!') && hero.hp > h);
  lot('coat'); while (B.bqd.sum < B.maxHp * 0.06) hit(hero, B, 400); turn(B); assert.ok(b.has(B, 'def_down'));
  B.hp = Math.round(B.maxHp * 0.5); lot('tonic'); const bh = B.hp; turn(B); assert.ok(said('Reserve not met') && B.hp > bh);
  lot('powder'); turn(B); assert.ok(b.has(B, 'atk_up'));
  const f = fight('going_twice', { button: true }); f.turn(f.B); f.turn(f.B); assert.ok(f.said('Sold!')); f.turn(f.B); assert.ok(f.said('Sold!')); f.turn(f.B); assert.ok(f.said('Reserve not met'));
});

test('the Turning Sentry: out of the marked lane, or right beside her; an eighth to the right every turn; her back is tin', () => {
  const { b, B, us, hero, turn, hit, place } = fight('sweeping_fire');
  place(B, 10, 10); B.bqd.way = 2; // east
  turn(B); assert.equal(B.bqd.way, 2, 'her first turn only marks');
  place(us[0], 16, 10); place(us[1], 11, 10); place(us[2], 10, 4); us.forEach((u) => { u.hp = u.maxHp; });
  assert.ok(b.bqMarks().some((c) => c.x === 16 && c.z === 10)); turn(B);
  assert.equal(us[0].maxHp - us[0].hp, Math.round(us[0].maxHp * 0.23)); assert.equal(us[1].hp, us[1].maxHp, 'under the barrel'); assert.equal(us[2].hp, us[2].maxHp);
  assert.equal(B.bqd.way, 3, 'to the right: south-east');
  place(hero, 6, 6); const back = hit(hero, B, 300); place(hero, 14, 6); const side = hit(hero, B, 300); assert.ok(Math.abs(back / side - 1.35) < 0.02);
  const f = fight('sweeping_fire', { wound: true }); assert.equal(f.b.bqMarks().length, 0); f.turn(f.B); f.turn(f.B); assert.ok(f.b.bqMarks().length > 5);
  const o = fight('sweeping_fire', { overwound: true }), w = o.B.bqd.way; o.turn(o.B); o.turn(o.B); assert.equal(o.B.bqd.way, (w + 2) % 8);
});

test('Mother Ninepins: a ball rolls on over whoever is in its way; strike it and it rolls away from you, into her for choice', () => {
  const { b, B, us, hero, turn, hit, place, said } = fight('rolling_shot');
  place(B, 10, 10); us.forEach((u) => { u.hp = u.maxHp; }); turn(B);
  const ball = b.units.find((u) => u.mid === 'iron_bowl' && u.alive); assert.ok(ball && b.bqMarks().length > 0);
  place(ball, 10, 6); ball.way = 0; place(us[1], 10, 3); place(us[0], 2, 18); place(us[2], 18, 18); // north
  B.bqd.turns = 1; turn(B);
  assert.ok(us[1].maxHp - us[1].hp > us[1].maxHp * 0.1); assert.notEqual(us[1].x, 10, 'knocked to one side'); assert.ok(ball.z <= 1);
  // sent back
  for (const x of b.units) if (x.mid === 'iron_bowl' && x !== ball) x.alive = false;
  place(ball, 10, 6); ball.alive = true; place(hero, 10, 4); const bh = B.hp; assert.equal(hit(hero, ball, 200), 0);
  assert.equal(bh - B.hp, Math.round(B.maxHp * 0.07)); assert.ok(b.has(B, 'def_down') && !ball.alive && said('Strike!'));
  // never more than three on the green
  for (let i = 0; i < 12; i++) { turn(B); us.forEach((u) => { u.hp = u.maxHp; }); assert.ok(b.units.filter((u) => u.mid === 'iron_bowl' && u.alive).length <= 3); }
  const f = fight('rolling_shot', { start: true }); f.turn(f.B); f.turn(f.B); assert.ok(!f.b.units.some((u) => u.mid === 'iron_bowl')); f.turn(f.B); assert.ok(f.b.units.some((u) => u.mid === 'iron_bowl'));
  assert.ok(fight('rolling_shot', { gutter: true }).b.units.some((u) => u.mid === 'iron_bowl'));
});

// ---------------------------------------------------------------- the games
const play = (mid, seed, S = { coin: 0 }) => {
  const D = BOSSES[mid], out = {}, done = (mods, text) => { out.mods = mods; out.text = text; return { text }; };
  const node = GAMES[D.game].play({ g: {}, S, D, mid, name: 'It', rng: new RNG(seed), done, party: () => [], lead: () => ({ name: 'Wren' }), fight() {}, node() {} });
  return { node, out, pick: (re) => { const o = node.opts.find((x) => (re instanceof RegExp ? re.test(x.label) : x.label === re)); assert.ok(o, `${mid}: ${re} in ${node.opts.map((x) => x.label)}`); o.fn(); return out.mods; } };
};
test('the games the guardians play first can be won by looking, and lost by not', () => {
  for (let s = 1; s <= 12; s++) {
    const t = play('even_man', s), crooked = !/tails/.test(t.node.text.split('Shall I toss')[0].split('\n\n')[0]);
    if (crooked) { assert.ok(t.pick(/other side/).called); assert.ok(play('even_man', s).pick(/Toss it/).fleeced); } else assert.ok(!play('even_man', s).pick(/other side/).called);
    const d = play('nowhere_doorkeeper', s), names = d.node.opts.slice(0, 4).map((o) => o.label.replace(/["”“.]/g, '')), absent = names.find((n) => d.node.text.includes(n + '...'));
    assert.ok(absent); assert.ok(d.pick(`"${absent}."`).listed); assert.ok(play('nowhere_doorkeeper', s).pick(`"${names.find((n) => n !== absent)}."`).barred);
    const h = play('hart_royal', s), way = h.node.text.match(/(?:toward the|to the) (north|east|south|west)/)[1];
    assert.ok(h.pick(new RegExp(way + '$')).downwind); assert.ok(play('hart_royal', s).pick(new RegExp((way === 'north' ? 'south' : 'north') + '$')).scented);
    const n = play('mother_ninepins', s), fall = /left/.test(n.node.text) ? 'right' : /right/.test(n.node.text) ? 'left' : 'middle';
    assert.ok(n.pick(new RegExp(fall)).start, n.node.text); assert.ok(play('mother_ninepins', s).pick(new RegExp(fall === 'middle' ? 'left' : 'middle')).gutter);
  }
  const S = { coin: 60000 }; assert.ok(play('rapid_auctioneer', 1, S).pick(/platinum/).paid); assert.equal(S.coin, 10000);
  assert.ok(play('rapid_auctioneer', 1, S).node.opts.find((o) => /platinum/.test(o.label)).off, 'not enough left');
  assert.ok(play('rapid_auctioneer', 1).pick(/button/).button);
  assert.ok(play('turning_sentry', 1).pick('Twelve').wound); assert.ok(play('turning_sentry', 1).pick('Thirteen').overwound); assert.ok(!play('turning_sentry', 1).pick('Eleven').wound);
});

test('what stands at a guardian\'s site is clear of its stones, its chest and the guardian', async () => {
  const { SITE_PROPS, propSpot } = await import('../js/game/siteprops.js'), { RELIC_SITES, relicSpots } = await import('../js/data/legends.js');
  const { FIELD_PROPS } = await import('../js/render/models.js');
  assert.ok(SITE_PROPS.length >= 3);
  for (const P of SITE_PROPS) {
    const q = propSpot(P), s = RELIC_SITES.find((x) => x.kind === P.kind), a = relicSpots(s).anchor, face = Math.atan2(512 - s.z, 512 - s.x);
    assert.ok(s && q, P.kind); if (FIELD_PROPS) assert.ok(FIELD_PROPS[P.model], P.model);
    assert.ok(Math.hypot(q.x - a.x, q.z - a.z) > 3.5, P.kind + ': beside the guardian, not in it');
    assert.ok(Math.hypot(q.x - s.x, q.z - s.z) > 4.5, P.kind + ': off the paving round the chest');
    for (let i = 0; i < 8; i++) { const t = face + Math.PI / 8 + (i * Math.PI) / 4; assert.ok(Math.hypot(q.x - 0.5 - Math.round(s.x + Math.cos(t) * 6), q.z - 0.5 - Math.round(s.z + Math.sin(t) * 6)) > 1.2, P.kind + ': not in a stone'); }
  }
});
