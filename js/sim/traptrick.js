// Trap Trick (Maron), the third guest (this game's own; she is from the owner's own game, Trap Trick). A stage
// magician a long way from home, who tours the borderlands' towns with her deck and her umbrella and gives a show in
// the afternoon wherever she has stopped. Like Frieren and Rimuru, her build, her route and her purse live in the save
// (n.traveler, n.route), not in the renderer. Her card magic is rpg/trickery.js; her classes and abilities data/trick.js.
import * as CH from '../rpg/character.js';
import { STOPS } from '../rpg/coach.js';
import { TRICK_ID, TRICK_BUILD, TRICK_PATH } from '../data/trick.js';
import { RNG, hashStr } from '../core/math.js';
import { dayOf } from './time.js';

export const TT_ID = TRICK_ID;
// She is a different level in every world: 18 to 23 on the first day (from the world's own seed, so a co-op world's
// players all meet the same Trap Trick).
export const TT_LOW = 18, TT_HIGH = 23;
export const ttStartLevel = (S) => TT_LOW + hashStr('traptrick:' + (S.created ?? 0)) % (TT_HIGH - TT_LOW + 1);
// The towns she plays: by their coach stops (rpg/coach.js), on open ground by the road, where a crowd can gather.
const TOWNS = ['erantel', 'waystation', 'carne', 'hollin', 'proving'];
export const TT_STOPS = TOWNS.map((s) => ({ x: STOPS[s].x, z: STOPS[s].z + 3, place: s }));
// the hours of her show, where she has stopped
export const SHOW_FROM = 14, SHOW_TO = 17;
export const showing = (n, hour) => !!(n?.traveler && n.route && !n.inParty && !n.guildNPC && n.route.rest > 0 && hour >= SHOW_FROM && hour < SHOW_TO);

// Her next level while she travels alone: the first step of her road not yet reached whose gate is open (data/trick.js
// TRICK_BUILD), or past it, her first open class.
export function trickNext(c) {
  for (const [id, to] of TRICK_BUILD) if ((c.classes[id] || 0) < to && CH.classStatus(c, id).ok) return id;
  return TRICK_PATH.find((k) => CH.classStatus(c, k).ok) || null;
}
// Her attribute points (one every fourth level), as she spends them: Intelligence and Dexterity (her Trick power is the
// mean of the two), and every fifth into Constitution.
const SPEND = ['int', 'dex', 'int', 'dex', 'con'];
export function spendTrick(c) {
  CH.payAttrPoints(c);
  let i = c.ttSpent || 0;
  while (c.attrPoints > 0 && CH.spendAttr(c, SPEND[i % SPEND.length])) i++;
  c.ttSpent = i;
}
function grow(n, xp) {
  const c = n.traveler;
  CH.gainXP(c, xp);
  while (c.pendingLevels) {
    const id = trickNext(c);
    if (!id) break;
    CH.addClassLevel(c, id);
  }
  spendTrick(c);
  n.lvl = CH.totalLevel(c);
}
// Trap Trick at level L, as the game makes her (also for a house team or a test: game/pghouse.js)
export function buildTrapTrick(L) {
  const c = CH.newCharacter({ id: TT_ID, name: 'Trap Trick', race: 'human', sex: 'f', fixedKit: true, karma: 40, rollSeed: 52276,
    attrs: { str: 9, dex: 15, con: 12, int: 15, wis: 11, cha: 14 } });
  c.paid = 0;
  while (CH.totalLevel(c) < L) {
    const id = trickNext(c);
    if (!id) break;
    CH.addClassLevel(c, id, true);
  }
  spendTrick(c);
  c.preset = TT_ID;
  Object.assign(c.equip, { main: 'tt_deck', off: 'tt_umbrella', body: 'tt_dress' });
  CH.restore(c);
  return c;
}
export function spawnTrapTrick(S) {
  if (S.npcs[TT_ID]) return S.npcs[TT_ID];
  const c = buildTrapTrick(ttStartLevel(S)), i = hashStr('ttstop:' + (S.created ?? 0)) % TT_STOPS.length, at = TT_STOPS[i];
  return S.npcs[TT_ID] = { id: TT_ID, name: 'Trap Trick', role: 'performer', title: 'Stage Magician', race: 'human', sex: 'f', lvl: CH.totalLevel(c), karma: 40,
    sched: 'wander', place: at.place, look: { seed: TT_ID }, preset: TT_ID, unique: true, alive: true, aff: 0, trust: 0, fear: 0, mem: [], traits: [],
    gold: 400, traveler: c, bag: [], route: { x: at.x, z: at.z, stop: i, rest: 6, queue: [] } };
}

// An hour of hers. With you: the three days run out (she goes back to her road where you are). Alone: by day she walks
// from one town to the next and stays most of a day at each; in the afternoon she gives her show there, for the
// crowd's coins and what a show teaches a performer. busy: talking to someone, or held in a scene.
export function trickHour(g, hour, busy = false) {
  const S = g.S, n = S.npcs?.[TT_ID];
  if (!n?.alive || n.away || n.guildNPC) return;
  if (n.inParty) {
    if (!n.until || S.t < n.until) return;
    if (S.companions?.[TT_ID]) {
      if (!g.city && (S.coop ? g.mode === 'explore' : g.mode !== 'battle')) {
        g.dismiss(TT_ID);
        g.journal?.('Trap Trick\'s three days with you are up. She tips her hat and goes back to her road.');
      }
    } else if (n.fellowBuild && !g.coop?.guest && !g.coop?.connOf?.(n.fellow)) {
      // (in a co-op world, the one she travelled with is gone: the host sends her back to her road)
      n.traveler = n.fellowBuild; n.traveler.waitAt = null; n.lvl = CH.totalLevel(n.traveler);
      n.inParty = false; n.until = 0; delete n.fellowBuild; delete n.fellow;
    }
    return;
  }
  if (!n.traveler || busy) return;
  const r = n.route ||= { x: TT_STOPS[0].x, z: TT_STOPS[0].z, stop: 0, rest: 0, queue: [] }, day = dayOf(S.t), tick = day * 24 + hour;
  if (r.tick === tick) return;
  r.tick = tick;
  if (hour === SHOW_TO && r.rest > 0) {
    // the show: a crowd's coins, and what a night on the boards teaches her
    const rng = new RNG(hashStr(`ttshow:${S.created}:${day}`)), crowd = rng.int(12, 40) + (n.place === TT_STOPS[0].place ? 25 : 0);
    n.gold += crowd * rng.int(2, 6);
    n.shows = (n.shows || 0) + 1;
    grow(n, 160 + crowd * 8);
  }
  if (hour < 8 || hour >= 20) return;
  if (r.rest > 0) { r.rest--; return; }
  const dest = TT_STOPS[r.stop % TT_STOPS.length], d = Math.hypot(dest.x - r.x, dest.z - r.z), step = Math.min(1, 36 / (d || 1));
  r.x = Math.round(r.x + (dest.x - r.x) * step);
  r.z = Math.round(r.z + (dest.z - r.z) * step);
  if (d > 36) return;
  n.place = dest.place;
  // a day or so at each, and on to another town (never the same one twice running)
  const rng = new RNG(hashStr(`tt:${S.created}:${tick}`));
  r.rest = rng.int(10, 16);
  r.stop = (r.stop + rng.int(1, TT_STOPS.length - 1)) % TT_STOPS.length;
}
