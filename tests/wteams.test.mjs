// Teams of the road (sim/wteams.js): who they are, where they are, and how they deal with you.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../js/sim/wteams.js';
import { RACES } from '../js/data/races.js';
import { ITEMS } from '../js/data/items.js';
import { MONSTERS } from '../js/data/monsters.js';
import { MONSTER_CHARTER } from '../js/rpg/estate.js';
import { DAY, HOUR } from '../js/sim/time.js';

const ALL = W.WT_IDS.map(W.persona);
const monster = (r) => ['hostile', 'shunned'].includes(RACES[r]?.acceptance);

test('forty teams of four, each the same in every game, with tempers in the counts the rules give', () => {
  assert.equal(ALL.length, 40);
  for (const P of ALL) { assert.equal(P.members.length, 4, `${P.id} has ${P.members.length}`); assert.equal(W.persona(P.id), P); }
  const n = {};
  for (const P of ALL) n[P.temper] = (n[P.temper] || 0) + 1;
  for (const [k, T] of Object.entries(W.TEMPERS)) assert.equal(n[k], T.n, k);
  assert.equal(ALL.filter(W.isEvil).length, 5);
  assert.equal(new Set(ALL.map((P) => P.name)).size, 40, 'names are unique');
  for (const P of ALL) assert.ok(P.karma >= W.TEMPERS[P.temper].karma[0] && P.karma <= W.TEMPERS[P.temper].karma[1]);
});

test('ambitions differ: a lair only for a monster-led team (good ones too), land only with the karma a charter needs', () => {
  const by = {};
  for (const P of ALL) (by[P.ambition] ||= []).push(P);
  for (const k of ['land', 'guild', 'lair', 'faith', 'wealth', 'ladder', 'wander', 'infamy']) assert.ok(by[k]?.length, `nobody wants ${k}`);
  for (const P of by.lair) assert.ok(monster(P.members[0].race), `${P.id} wants a lair but is led by a ${P.members[0].race}`);
  assert.ok(by.lair.some((P) => !W.isEvil(P)), 'a lair team can be a decent one');
  for (const P of by.land) assert.ok(P.karma >= (monster(P.members[0].race) ? MONSTER_CHARTER.karma : 0), `${P.id} can't hold a charter`);
  for (const P of ALL.filter((P) => P.temper === 'bloodthirsty')) assert.equal(P.ambition, 'infamy');
  for (const P of ALL.filter((P) => P.ambition === 'faith')) assert.ok(!P.members.some((m) => RACES[m.race]?.undead), `${P.id}: undead at a shrine`);
});

test('holdings: got on the day, in their own nation or another, and built on as the days go by', () => {
  for (const P of ALL) {
    if (!W.AMBITIONS[P.ambition].holding) { assert.equal(P.doneDay, null); continue; }
    assert.equal(W.holdingDetail(P, P.doneDay - 1), null);
    const a = W.holdingDetail(P, P.doneDay), b = W.holdingDetail(P, P.doneDay + 60);
    assert.ok(a.built.length === 1 && b.built.length > a.built.length, P.id);
    assert.ok(W.NATION[P.nation], P.id);
  }
  assert.ok(new Set(ALL.filter((P) => P.doneDay != null).map((P) => P.nation)).size >= 3, 'holdings across several nations');
});

test('where a team is: always a known area of a region it can be in, camped at night, mending after a beating', () => {
  for (const P of ALL) for (let h = 0; h < 24 * 30; h += 5) {
    const w = W.where(P, h * HOUR, null);
    if (!w.seen) { assert.ok(['road', 'holding'].includes(w.act)); continue; }
    assert.ok(W.WT_REGIONS.includes(w.region), w.region);
    const A = w.region === 'borderlands' ? W.AREAS.borderlands : W.AREAS.city;
    assert.ok(Object.values(A).some((set) => set[w.area]), `${P.id} ${w.region}:${w.area}`);
    const hr = h % 24;
    if (hr < 6 || hr >= 22) assert.equal(w.act, 'camp');
    if (w.act === 'quest') assert.ok(w.region === 'borderlands' && (w.area !== 'crypt' || P.lvl >= 18));
  }
  const P = ALL[3], st = { laid: 5 };
  assert.equal(W.where(P, 4 * DAY + 12 * HOUR, st).act, 'mend');
  // in a city: market, arena or gate; the arena only where there is one
  for (const P2 of ALL) for (let h = 0; h < 24 * 20; h += 3) { const w = W.where(P2, h * HOUR); if (w.act === 'arena') assert.ok(w.region === 'borderlands' || ['arwintar', 'capital'].includes(w.region)); }
});

test('the wilds they fight in hold monsters of the game, for their levels', () => {
  for (const [area, L] of Object.entries(W.WILD_FOES)) for (const [mid] of L) assert.ok(MONSTERS[mid], `${area}: ${mid}`);
});

test('crime and bounties: only the evil, and only after a killing or three robberies; paying it off clears it', () => {
  for (const P of ALL.filter((P) => !W.isEvil(P))) { assert.equal(W.crimeOn(P, 3), null); assert.equal(W.bounty(P, null, 40), 0); }
  for (const P of ALL.filter(W.isEvil)) {
    const b = W.bounty(P, null, 60);
    assert.ok(b > 0, `${P.id} has no price on it after 60 days`);
    assert.equal(W.bounty(P, { claimed: 60 }, 60), 0);
  }
});

test('hiring: the bloodthirsty never, the wary and cutthroat only on trust, the proud only by the strong; two or four', () => {
  const you = (o = {}) => ({ lvl: 60, t: 10 * DAY, karma: 50, ...o });
  for (const P of ALL) {
    const T = W.hireTerms(P, { trust: 0 }, you({ lvl: P.lvl }));
    if (P.temper === 'bloodthirsty' || P.temper === 'cutthroat' || P.temper === 'wary') assert.equal(T.ok, false, P.id);
    else { assert.ok(T.ok, P.id); assert.ok(T.four > T.two && T.two === T.per * 3 && T.battles === 3); }
  }
  const proud = ALL.find((P) => P.temper === 'proud' && P.lvl > 30);
  assert.equal(W.hireTerms(proud, { trust: 0 }, you({ lvl: proud.lvl - 20 })).ok, false);
  const wary = ALL.find((P) => P.temper === 'wary');
  assert.ok(W.hireTerms(wary, { trust: 40 }, you()).ok);
  assert.equal(W.hireTerms(ALL[0], { trust: 0, laid: 11 }, you()).ok, false, 'not while laid up');
});

test('asked to join you: always no, in each temper\'s own words', () => {
  for (const P of ALL) assert.ok(W.joinRefusal(P)?.length > 10);
});

test('they come up to you: the evil attack only away from town, never twice in six hours; decent teams never attack unprovoked', () => {
  const evil = ALL.find((P) => P.temper === 'bloodthirsty');
  let n = 0;
  for (let i = 0; i < 200; i++) { const st = {}; if (W.approach(evil, st, { lvl: 10, coin: 100, town: true, t: 100 * DAY, rnd: Math.random }) === 'attack') n++; }
  assert.equal(n, 0, 'attacked in town');
  for (let i = 0; i < 200; i++) if (W.approach(evil, {}, { lvl: 10, coin: 100, town: false, t: 100 * DAY, rnd: Math.random }) === 'attack') n++;
  assert.ok(n > 20);
  assert.equal(W.approach(evil, { lastApproach: 100 * DAY - HOUR }, { lvl: 10, town: false, t: 100 * DAY, rnd: () => 0 }), null);
  for (const P of ALL.filter((P) => !W.isEvil(P))) for (let i = 0; i < 30; i++) assert.notEqual(W.approach(P, { trust: 0 }, { lvl: 10, town: false, t: 50 * DAY, rnd: Math.random }), 'attack');
  const decent = ALL.find((P) => P.temper === 'honourable');
  assert.equal(W.approach(decent, { trust: 0, grudge: 80 }, { lvl: 10, town: false, t: 50 * DAY, rnd: () => 0 }), 'attack', 'but one you wronged settles the score');
});

test('a fight in the world: beaten, they mend a day and hold a grudge if you started it; a bout hurts no one', () => {
  const P = ALL.find((x) => x.temper === 'jovial'), st = { trust: 20, grudge: 0, beaten: 0, lost: 0 };
  W.afterFight(P, st, true, 'you', 10 * DAY + HOUR);
  assert.equal(st.laid, 11); assert.ok(st.trust < 20 && st.grudge > 0);
  assert.equal(W.mood(P, st, 10 * DAY + 2 * HOUR), 'battered');
  assert.ok(W.karmaFor(P, 'you', true) < 0 && W.karmaFor(ALL.find(W.isEvil), 'you', true) > 0);
  const s2 = { trust: 0, beaten: 0, lost: 0 };
  W.afterFight(P, s2, true, 'spar', DAY);
  assert.equal(s2.laid, undefined); assert.equal(W.takeFor(P, 'spar'), 0);
  assert.equal(W.takeFor(ALL.find((x) => x.temper === 'cutthroat'), 'they'), 0.5);
});

test('gifts: what they like moves them more; their goods and gifts are real items', () => {
  for (const P of ALL) {
    for (const x of W.stockOf(P, 5 * DAY)) assert.ok(ITEMS[x.id] && x.price > 0, x.id);
    assert.ok(ITEMS[W.giftFor(P, 5 * DAY).id]);
  }
  const P = ALL.find((x) => x.likes.includes('potion')) || ALL[0];
  const liked = P.likes.includes('potion') ? 'potion_healing' : null;
  if (liked) assert.ok(W.giftTrust(P, liked) > W.giftTrust({ ...P, likes: [] }, liked));
});

test('what they say is filled in (no undefined or empty lines)', () => {
  for (const P of ALL) {
    const st = { trust: 0, met: true };
    for (const s of [W.greeting(P, st, 9 * DAY, 'Aisha'), W.aboutText(P), W.ambitionText(P, 3), W.ambitionText(P, 300), W.quirkLine(P, 5 * DAY), W.gossip(P, 20 * DAY, null, () => 0.3), W.doingText(P, W.where(P, 9 * DAY + 13 * HOUR))])
      assert.ok(s && !/undefined|NaN|\[object/.test(s), `${P.id}: ${s}`);
  }
});
