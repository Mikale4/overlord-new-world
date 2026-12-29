// Hellsing the Revenant, the fifth guest (#429; this game's own invention), out in the world on business of his own.
// A half-vampire who hunts what hunts people. Nobody sends him: he hears of something in a town, asks about, goes out
// and finds it, and comes back paid, or not at all; and then he comes back anyway. All of it is in the save, on his own
// record (S.npcs.hellsing), and is worked out an hour at a time whether or not anyone is looking:
//   traveler  his build and gear, as for the other guests      route    where he stands ({ x, z, rest })
//   work      the case he is on (data/hunter.js CASES): { k, stage, x, z, place, left, since, told }
//   log       his last cases [{ k, day, won }]                 fame     what people say he is worth (0 to 100)
//   gold, bag what he has earned and what he carries           ties     who he has run into { id: { how, day } }
//   deaths    how often he has died since you came             grave    he is dead: { back, x, z, place, why }
//   trust, aff, mem  what he thinks of you, as with anybody
// What he and you do together (the Tally, small work, trust, enmity): game/hunter.js. Data and lines: data/hunter.js.
// Nothing here changes the story's own events. What he does changes the world by the ways anyone's deeds do: a crypt he
// has cleared is empty, and a cult he has broken (sent there by you) is not there on its night (sim/director.js).
import * as CH from '../rpg/character.js';
import { onRoad, guestTo, guestLevel } from '../rpg/guests.js';
import { isPlayed } from '../data/follows.js';
import { HELLSING_KIT, HELLSING_SPARE } from '../data/hellsing.js';
import { HS_ID, HS_NAME, CASES, CASE, KIND_NAME, DIED, MEETS, LOOT } from '../data/hunter.js';
import { ITEMS } from '../data/items.js';
import { REGIONS } from '../data/regions.js';
import { STOPS } from '../rpg/coach.js';
import { PLACES } from '../world/geo.js';
import { LOCATIONS, locGroupsLeft } from './quests.js';
import { pickSite, whereIs } from './hunting.js';
import { outcome } from './director.js';
import { RNG, hashStr } from '../core/math.js';
import { DAY, HOUR, dayOf, hourOf } from './time.js';

export { HS_ID, HS_NAME };
export const HS_LEVEL = 70, WALK = 34; // the level he is met at; paces an hour on foot (he walks at night too)
export const TALLY = 41; // how often he had died before you met him (data/hunter.js: the lines in the barrow's lid)
const PLACE_OF = { foothills: 'mountains', lake: 'greenclaw', greenclaw: 'greenclaw' };
const stopOf = (k) => STOPS[k === 'greenclaw' ? 'lake' : k];
const HOME_STOPS = ['erantel', 'waystation', 'hollin', 'carne'];
// Where he stands about in a foreign city: open ground on its market square.
// (a place of the borderlands he goes to clear: where he stands outside it)
const lidAt = (lid) => (lid === 'cemetery' ? { x: 660, z: 696 } : { x: PLACES[lid].x, z: PLACES[lid].z + 6 });
export const CITY_SPOTS = { capital: [128, 147], arwintar: [122, 146], holy: [79, 110], dwarves: [139, 90], argland: [74, 122] };
export const recOf = (S) => S?.npcs?.[HS_ID] || null;
// On his own: not with you, nor in anyone's guild or lair, nor in his grave.
export const onHisOwn = (n) => !!(n && n.alive !== false && n.traveler && !n.inParty && !n.guildNPC && !n.lairNPC && !n.away);
export const tallyOf = (n) => TALLY + (n?.deaths || 0);

// ---------------------------------------------------------------- who he is
export function buildHellsing(L = HS_LEVEL) {
  const c = CH.newCharacter({ id: HS_ID, name: HS_NAME, race: 'dhampir', sex: 'm', fixedKit: true, karma: 120, rollSeed: 1897 });
  c.preset = HS_ID;
  if (onRoad(c)) guestTo(c, L);
  Object.assign(c.equip, HELLSING_KIT);
  CH.restore(c);
  return c;
}
// He used to come with the Pendant of the Last Dawn under "acc", which is no slot of anybody's (character.js SLOTS): it
// kept the Thirst off him, but its defence and its regeneration never counted, and nobody could see it on him or take it
// off. It goes round his neck; if both of his trinket slots are taken by now, it comes back to be put away.
export function pendantOn(c) {
  const id = c?.equip?.acc;
  if (!c?.equip || !('acc' in c.equip)) return null;
  delete c.equip.acc;
  if (!id) return null;
  const slot = ['acc1', 'acc2'].find((s) => !c.equip[s]);
  if (!slot) return id;
  c.equip[slot] = id;
  return null;
}
export const firstStop = (S) => HOME_STOPS[new RNG(hashStr('hellsing:start:' + (S.created ?? S.seed ?? 0))).int(0, HOME_STOPS.length - 1)];
export function spawnHellsing(S) {
  if (S.npcs[HS_ID]) return S.npcs[HS_ID];
  if (isPlayed(S, HS_ID)) return null; // (somebody plays as him here: sim/asguest.js)
  const c = buildHellsing(), s = firstStop(S), at = stopOf(s);
  return S.npcs[HS_ID] = { id: HS_ID, name: HS_NAME, race: c.race, sex: c.sex, role: 'adventurer', title: 'The Immortal Huntsman',
    sched: 'wander', roamer: true, place: PLACE_OF[s] || s, lvl: CH.totalLevel(c), karma: c.karma, unique: true, alive: true, aff: 0, trust: 0, fear: 0, mem: [], traits: [],
    look: { seed: HS_ID }, preset: HS_ID, traveler: c, gold: 240, bag: [...HELLSING_SPARE.map((id) => ({ id, n: 1 })), { id: 'holy_water', n: 3 }],
    fame: 10, deaths: 0, log: [], ties: {}, route: { x: at.x, z: at.z, stop: 0, rest: 3, queue: [] } };
}
// A shared world made before him (#442): loading a save cannot put him in it, since nobody hosts it yet at that moment
// (game.js loadState) and the server's copy, which has no such person, is what counts. So he comes in when its founder
// opens it (game/coop.js openHost), or turns it back to a dawn before him (game/coopvote.js). A founder who left his box
// clear at the world's making has said no: that goes along as a flag of the world, so that it holds on any device.
export const HS_OUT = 'guest.hellsing.out';
export function hellsingOnline(S, founder) {
  if (!S?.npcs || S.npcs[HS_ID]) return false;
  if (S.noHellsing) (S.flags ||= {})[HS_OUT] = true;
  if (!founder || S.flags?.[HS_OUT]) return false;
  return !!spawnHellsing(S);
}
// What he takes in hand (one of his own four), the others in his bag.
export function takeArm(n, arm) {
  const c = n.traveler; if (!c || !ITEMS[arm] || c.equip.main === arm) return false;
  const i = (n.bag ||= []).findIndex((s) => s.id === arm); if (i < 0) return false;
  const was = c.equip.main;
  if (n.bag[i].n > 1) n.bag[i].n--; else n.bag.splice(i, 1);
  c.equip.main = arm;
  if (was) n.bag.push({ id: was, n: 1 });
  return true;
}
function grow(n) {
  const c = n.traveler;
  if (!c || CH.totalLevel(c) >= CH.MAX_LEVEL || !guestLevel(c, true)) return false;
  n.lvl = CH.totalLevel(c); CH.restore(c);
  return true;
}
const MOST = 5; // (of a thing: he sells the rest)
const put = (n, id, k = 1) => { const s = (n.bag ||= []).find((x) => x.id === id); if (s && s.n >= MOST) n.gold = (n.gold || 0) + Math.round((ITEMS[id]?.value || 0) / 2); else if (s) s.n += k; else n.bag.push({ id, n: k }); };

// ---------------------------------------------------------------- how the world stands, as his cases and meetings ask
export function ctxOf(S, n = recOf(S)) {
  const h = Math.floor(hourOf(S.t)), at = n.route || { x: 0, z: 0 };
  return {
    S, n, day: dayOf(S.t), night: h >= 20 || h < 5, place: n.place, fame: n.fame || 0, lvl: n.lvl, trust: n.trust || 0, karma: S.player?.karma || 0,
    out: (id) => outcome(S, id), flag: (k) => S.flags?.[k], alive: (id) => !!S.npcs[id] && S.npcs[id].alive !== false,
    joined: (id) => !!(S.npcs[id]?.inParty || S.npcs[id]?.guildNPC || S.companions?.[id]),
    gone: (id) => !!(S.npcs[id]?.away || S.npcs[id]?.hiddenFromWorld),
    // another of those who walk the borderlands' roads, within sight of him
    near: (id) => { const o = S.npcs[id]; return !!(o?.alive && o.route && o.traveler && !o.inParty && !o.guildNPC && !o.away && !REGIONS[n.place] && Math.hypot(o.route.x - at.x, o.route.z - at.z) < 70); },
  };
}

// ---------------------------------------------------------------- his cases
const lidFree = (S, lid) => {
  const L = LOCATIONS[lid];
  if (!L || locGroupsLeft(S, lid) !== L.groups.length || (S.locKilled?.[lid] || []).length) return false; // cleared already, or somebody has begun on it
  return !(S.quests || []).some((q) => q.state === 'active' && q.kind === 'clear' && q.target?.loc === lid) && S.lair?.id !== lid;
};
export function openCases(S, F = ctxOf(S)) {
  const done = new Set((F.n.log || []).slice(-9).map((e) => e.k));
  return CASES.filter((c) => !done.has(c.k) && (!c.when || c.when(F)) && (!c.lid || lidFree(S, c.lid)) && c.foe[1] <= F.lvl + 22 && !(c.abroad && (F.day < 3 || (F.day >= 8 && F.day <= 14)))); // (no long road in his first days here, nor while the eastern hills are going quiet)
}
function begin(S, n, F, rng) {
  const list = openCases(S, F); if (!list.length) return false;
  const C = list.find((c) => c.first) || rng.pick(list);
  const site = C.abroad ? { x: PLACES[REGIONS[C.abroad].edge].x, z: PLACES[REGIONS[C.abroad].edge].z } : C.lid ? lidAt(C.lid) : pickSite(rng, C.at, stopOf(C.from), [70, 260]);
  if (!site) return false;
  n.work = { k: C.k, stage: C.abroad ? 'leave' : 'go', x: site.x, z: site.z, since: S.t, left: 0 };
  return true;
}
const toward = (n, x, z, by = WALK) => {
  const r = n.route, d = Math.hypot(x - r.x, z - r.z);
  if (d <= by) { r.x = Math.round(x); r.z = Math.round(z); return true; }
  r.x = Math.round(r.x + (x - r.x) * by / d); r.z = Math.round(r.z + (z - r.z) * by / d);
  return false;
};
// How a case of his goes: near his level he mostly wins; far above it he mostly does not.
export const oddsOf = (n, C) => Math.max(0.2, Math.min(0.93, 0.76 + (n.lvl - C.foe[1]) * 0.015));
function settle(G, n, C, won, rng) {
  const S = G.S, W = n.work;
  (n.log ||= []).push({ k: C.k, day: dayOf(S.t), won }); if (n.log.length > 12) n.log.shift();
  n.work = null; n.route.rest = rng.int(5, 10);
  if (won) {
    n.gold = (n.gold || 0) + Math.round((60 + C.foe[1] * 6) * (C.kind === 'contract' ? 1.5 : 1)); n.fame = Math.min(100, (n.fame || 0) + 3 + (C.foe[1] >= 80 ? 2 : 0));
    n.hunts = (n.hunts || 0) + 1;
    put(n, rng.pick(LOOT)); if (n.hunts % 2 === 0) grow(n);
    if (C.lid && lidFree(S, C.lid)) G.locationCleared(C.lid, true);
    if (C.rumor) G.rumor(`hs_${C.k}_${dayOf(S.t)}`, C.rumor, C.abroad ? 'erantel' : n.place in STOPS || PLACES[n.place] ? n.place : 'erantel', C.abroad ? { offmap: true } : {});
  }
  return W;
}
// He is killed. In a day and a half to three he is back, where he fell; and until the Tally is settled (data/hunter.js
// CHAPTERS) something has been taken in his place, though he does not know it yet.
export function dieFor(G, n, why, rng = new RNG(hashStr(`hsdie:${G.S.created ?? 0}:${G.S.t}`))) {
  const S = G.S, W = n.work;
  n.deaths = (n.deaths || 0) + 1; n.away = true; n.work = null;
  n.grave = { back: S.t + Math.round(rng.next() * 36 + 36) * HOUR, x: n.route.x, z: n.route.z, place: n.place, why };
  const where = REGIONS[n.place]?.name || PLACES[n.place]?.name || 'the road';
  G.rumor(`hs_died_${n.deaths}`, rng.pick(DIED).replace('{where}', where), PLACES[n.place] ? n.place : 'erantel', REGIONS[n.place] ? { offmap: true } : {});
  return W;
}
function rise(G, n) {
  const S = G.S, g = n.grave || {};
  delete n.grave; delete n.away; delete n.deathCause; delete n.deathT;
  n.alive = true; n.sched = 'wander'; n.roamer = true;
  if (S.flags) delete S.flags['dead.' + HS_ID];
  if (!n.traveler && S.companions?.[HS_ID]) { n.traveler = S.companions[HS_ID]; delete S.companions[HS_ID]; }
  if (n.traveler) { CH.restore(n.traveler); n.traveler.injured = 0; }
  n.route.rest = 2;
  if (g.x != null) { n.route.x = g.x; n.route.z = g.z; }
  n.risen = dayOf(S.t);
}
// Before he goes out: powder, silver, a bed, and something for the road out of the town's shops.
function provision(n, rng) {
  n.gold = Math.max(0, (n.gold || 0) - rng.int(60, 180));
  const id = rng.pick(['holy_water', 'potion_healing', 'antidote']), price = ITEMS[id]?.value || 0;
  if (price && n.gold > price * 3 && ((n.bag || []).find((s) => s.id === id)?.n || 0) < 4) { n.gold -= price; put(n, id); }
}
// Meetings: what could come of where he is now (each at most once in a world).
function meet(G, n, F, rng) {
  for (const M of MEETS) {
    if ((n.ties ||= {})[M.id] || (M.where && M.where !== n.place) || !M.when(F)) continue;
    if (M.id !== 'shalltear' && !rng.chance(0.4)) continue;
    const how = M.how(F);
    n.ties[M.id] = { how, day: F.day };
    if (M.rumor?.[how]) G.rumor(`hs_met_${M.id}`, M.rumor[how], PLACES[n.place] ? n.place : 'erantel', REGIONS[n.place] ? { offmap: true } : {});
    if (M.dies?.includes(how)) { dieFor(G, n, 'shalltear', rng); return true; }
    return false;
  }
  return false;
}

// ---------------------------------------------------------------- an hour of it
// G: the game (S, rumor, locationCleared, journal, nearPlayer?). busy: he is talking to somebody, or held in a scene.
export function hellsingHour(G, hour, busy = false) {
  const S = G.S, n = recOf(S); if (!n) return;
  const tick = dayOf(S.t) * 24 + hour;
  if (n.hsTick === tick) return;
  n.hsTick = tick;
  const rng = new RNG(hashStr(`hs:${S.created ?? S.seed ?? 0}:${tick}`));
  // killed by you or by anyone else in a real fight: nothing keeps him either
  if (n.alive === false && !n.grave) { n.deaths = (n.deaths || 0) + 1; n.work = null; n.grave = { back: (n.deathT ?? S.t) + Math.round(rng.next() * 24 + 48) * HOUR, x: n.route.x, z: n.route.z, place: n.place, why: 'killed' }; }
  // (his hour comes round a few seconds early or late: not a whole hour more in the ground for that, #476)
  if (n.grave) { if (S.t >= n.grave.back - HOUR / 6) rise(G, n); return; }
  if (n.lies && S.t >= n.lies) delete n.lies;
  if (n.away && !n.work) delete n.away; // (nothing should leave him nowhere)
  if (n.inParty || n.guildNPC || n.lairNPC) { n.work = null; return; }
  if (!n.traveler || busy || (n.wait && S.t < n.wait)) return;
  n.route ||= { x: STOPS.erantel.x, z: STOPS.erantel.z, rest: 0, queue: [] };
  const F = ctxOf(S, n);
  // something that will not wait: he drops what he had only just set out for
  if (n.work && ['go', 'ask'].includes(n.work.stage) && !CASE[n.work.k]?.first && openCases(S, F).some((c) => c.first)) { n.work = null; n.route.rest = 0; }
  const W = n.work, C = W && CASE[W.k];
  if (!n.away && meet(G, n, F, rng)) return;
  if (!W || (!C && !W.tip)) {
    n.work = null;
    if (n.tip) { const lid = n.tip; delete n.tip; if (lidFree(S, lid)) { n.work = { k: 'tip', tip: lid, stage: 'hunt', ...lidAt(lid), since: S.t, left: 0 }; return; } }
    if (n.route.rest > 0) { n.route.rest--; return; }
    if (!begin(S, n, F, rng)) n.route.rest = 6;
    return;
  }
  // a place you pointed him at (game/hunter.js): he goes, and it is done
  if (W.tip) {
    if (!toward(n, W.x, W.z)) return;
    if (W.stage === 'hunt') { W.stage = 'track'; W.left = 2; return; }
    if (--W.left > 0) return;
    n.work = null; n.route.rest = 6; n.fame = Math.min(100, (n.fame || 0) + 4); (n.log ||= []).push({ k: 'tip', lid: W.tip, day: F.day, won: true }); grow(n);
    if (lidFree(S, W.tip)) G.locationCleared(W.tip, true);
    return;
  }
  switch (W.stage) {
    case 'go': { const at = stopOf(C.from); if (toward(n, at.x, at.z)) { n.place = PLACE_OF[C.from] || C.from; W.stage = 'ask'; W.left = rng.int(4, 8); } return; }
    case 'ask': if (--W.left <= 0) { W.stage = 'hunt'; takeArm(n, C.arm); provision(n, rng); } return;
    case 'hunt': if (toward(n, W.x, W.z)) { W.stage = 'track'; W.left = rng.int(3, 7); } return;
    case 'track': {
      if (--W.left > 0) return;
      const won = rng.chance(oddsOf(n, C)); settle(G, n, C, won, rng);
      if (!won) { if (n.careful || rng.chance(0.25)) { n.route.rest = 14; n.lies = S.t + 12 * HOUR; } else dieFor(G, n, C.k, rng); }
      return;
    }
    // abroad: by the road out of the borderlands, days on it, a while in the city, and home the same way
    case 'leave': if (toward(n, W.x, W.z)) { n.away = true; W.stage = 'road'; W.until = S.t + Math.min(3, REGIONS[C.abroad].days / 4) * DAY; } return;
    case 'road': if (S.t >= W.until) { const [x, z] = CITY_SPOTS[C.abroad]; delete n.away; n.place = C.abroad; W.edge = [W.x, W.z]; n.route.x = x; n.route.z = z; W.stage = 'city'; W.left = rng.int(40, 80); takeArm(n, C.arm); } return;
    case 'city': {
      if (--W.left > 0) return;
      const won = rng.chance(oddsOf(n, C)), edge = W.edge; settle(G, n, C, won, rng);
      if (!won && !n.careful) return void dieFor(G, n, C.k, rng);
      n.away = true; n.work = { k: C.k, stage: 'home', x: edge[0], z: edge[1], since: S.t, until: S.t + Math.min(3, REGIONS[C.abroad].days / 4) * DAY };
      return;
    }
    case 'home': if (S.t >= W.until) { delete n.away; n.work = null; n.place = 'erantel'; n.route.x = W.x; n.route.z = W.z; n.route.rest = 1; } return;
    default: n.work = null;
  }
}

// Where he is, in words (the People screen, and anyone asked after him). null: he is with somebody, or nobody knows.
export function hsWhere(S, n = recOf(S), nameOf = (k) => k) {
  if (!n || n.inParty || n.guildNPC || n.lairNPC || (!n.traveler && !n.grave && n.alive !== false)) return null;
  if (n.grave) { const h = Math.max(1, Math.ceil((n.grave.back - S.t) / HOUR)); return `dead for now, and back on his feet in about ${h} hour${h === 1 ? '' : 's'}`; }
  if (n.alive === false) return 'dead, they say. He never stays that way for more than three days';
  const W = n.work, C = W && CASE[W.k];
  if (n.away) return W?.stage === 'home' ? 'on the long road home' : C?.abroad ? `on the road to ${REGIONS[C.abroad].name}` : 'nobody knows';
  if (REGIONS[n.place]) return `in ${REGIONS[n.place].name}, on ${KIND_NAME[C?.kind] || 'business'}`;
  if (!W || W.stage === 'go') { const near = whereIs(n.route.x, n.route.z, null); return `on the road, ${near.replace(/^the wilds, /, '')}`; }
  if (W.stage === 'ask') return `at ${nameOf(n.place)}, asking questions`;
  if (W.stage === 'leave') return `on his way out of the borderlands, to ${REGIONS[C.abroad].name}`;
  return `out after ${W.tip ? 'something you told him of' : C.foe[0]}, ${whereIs(W.x, W.z, null).replace(/^the wilds, /, '')}`;
}
