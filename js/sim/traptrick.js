// Trap Trick (Maron), the third guest (this game's own; she is from the owner's own game, Trap Trick). A stage
// magician a long way from home. Nobody sees her by day. At night (20:00 to 5:00) she is somewhere high or empty in
// one of the nations: walking a roof ridge, pacing a city wall, sitting in a dark empty building, on the Academy's roofs
// or a desk in one of its classrooms in Thistlewick. She is fondest of the Academy and of E-Rantel. Look at her and
// she knows (game/ttnight.js). Like Frieren and Rimuru, her build and her purse live in the save (n.traveler); where
// she is on a given night follows from the world's seed and the night itself. Her card magic is rpg/trickery.js; her
// classes and abilities data/trick.js.
import * as CH from '../rpg/character.js';
import { TRICK_ID, TRICK_BUILD, TRICK_PATH, TRICK_CLASSES } from '../data/trick.js';
import { CLASSES } from '../data/classes.js';
import { RNG, hashStr } from '../core/math.js';
import { dayOf, hourOf } from './time.js';
import { onRoad, keepSkills, oldKnown } from '../rpg/guests.js';
import { guestNext } from '../rpg/tree.js';
import { isPlayed } from '../data/follows.js';

export const TT_ID = TRICK_ID;
// She is a different level in every world: 18 to 23 on the first day (from the world's own seed, so a co-op world's
// players all meet the same Trap Trick).
export const TT_LOW = 18, TT_HIGH = 23;
export const ttStartLevel = (S) => TT_LOW + hashStr('traptrick:' + (S.created ?? 0)) % (TT_HIGH - TT_LOW + 1);
// Night, for her: from eight in the evening to five in the morning.
export const NIGHT_FROM = 20, NIGHT_TO = 5;
export const ttNightHour = (hour) => hour >= NIGHT_FROM || hour < NIGHT_TO;
// the night an hour belongs to (the small hours are the evening before's): a day number
export const nightOf = (t) => dayOf(t) - (hourOf(t) < NIGHT_TO ? 1 : 0);
// Where she haunts, and how much she likes it there. E-Rantel and the Academy in Thistlewick most; the other nations'
// cities now and then (their walls and roofs). (Region keys: the borderlands' places, a foreign city's REGIONS key, or
// tt_<place> for Thistlewick, game/ttland.js.)
export const TT_HAUNTS = [['erantel', 6], ['tt_academy', 6], ['tt_town', 2], ['capital', 2], ['arwintar', 2], ['carne', 1], ['waystation', 1], ['hollin', 1], ['theocracy', 1], ['argland', 1], ['dwarves', 1]];
const HAUNT_SUM = TT_HAUNTS.reduce((a, [, w]) => a + w, 0);
export function hauntOf(S, night) {
  let r = new RNG(hashStr(`tthaunt:${S.created ?? 0}:${night}`)).next() * HAUNT_SUM;
  for (const [place, w] of TT_HAUNTS) if ((r -= w) < 0) return place;
  return TT_HAUNTS[0][0];
}
// Where she is, in words (the People screen): by night tonight's haunt; by day nobody sees her, so where she will be
// tonight. Thistlewick's places are maps of their own (the market town, and the Academy on its hill east of it), so
// they are named apart: the Academy is not the town. nameOf: a borderlands or foreign key to its name.
export const TT_HAUNT_NAMES = { tt_town: 'Thistlewick, the market town', tt_academy: 'the Mage Academy, east of Thistlewick' };
export function ttWhere(S, n, nameOf = (k) => k) {
  if (!n?.traveler || n.inParty || n.guildNPC || n.away || n.alive === false) return null;
  const name = (k) => TT_HAUNT_NAMES[k] || nameOf(k) || k, now = ttHauntNow(S, n);
  return now ? `${name(now)}, tonight till five` : `nobody sees her by day; tonight, from eight: ${name(hauntOf(S, nightOf(S.t)))}`;
}
export const TT_SEEK = 'By night she is somewhere high or empty: walking a roof\'s ridge, on top of a city wall, in a dark empty building, or on the Academy\'s roofs and classroom desks. Look up. Turn the camera until she is on your screen with nothing in the way, and she knows.';
// where she is right now (null by day, or when she is with someone)
export function ttHauntNow(S, n = S?.npcs?.[TT_ID]) {
  if (!n?.alive || n.away || n.guildNPC || n.inParty || !n.traveler) return null;
  return ttNightHour(Math.floor(hourOf(S.t))) ? hauntOf(S, nightOf(S.t)) : null;
}
// Her next level while she travels alone: the first step of her road not yet reached whose gate is open (data/trick.js
// TRICK_BUILD), or past it, her first open class.
export function trickNext(c) {
  if (onRoad(c)) return guestNext(c); // (under the class tree: her road through it, data/guests.js)
  for (const [id, to] of TRICK_BUILD) if ((c.classes[id] || 0) < to && CH.classStatus(c, id).ok) return id;
  return TRICK_PATH.find((k) => CH.classStatus(c, k).ok) || null;
}
// Her attribute points (one every fourth level), as she spends them: Intelligence and Dexterity (her Trick power counts
// the two the same), and every fifth into Constitution.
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
// her classes at level L as they were before the class tree (data/trick.js TRICK_BUILD, gates and all)
function trickClasses(L) {
  const k = {}, sum = () => Object.values(k).reduce((a, b) => a + b, 0);
  const open = (id) => (TRICK_CLASSES[id].req || []).every((r) => (r.level ? sum() >= r.level : r.cls ? (k[r.cls] || 0) >= r.lvl : true));
  while (sum() < L) { const id = TRICK_BUILD.find(([x, to]) => (k[x] || 0) < to && open(x))?.[0]; if (!id) break; k[id] = (k[id] || 0) + 1; }
  return k;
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
  if (onRoad(c)) keepSkills(c, oldKnown(c, trickClasses(L))); // all she would have known without the tree
  c.preset = TT_ID;
  Object.assign(c.equip, { main: 'tt_deck', off: 'tt_umbrella', body: 'tt_dress' });
  CH.restore(c);
  return c;
}
// Her black cat came with Cat's Paw (data/trick.js), a class her road takes from her second level. A Trap Trick from a
// save before it, still out on her own nights, is made again along the road as it is now: the same level and the same
// attributes, her classes taken again in the road's order. One who is with you, or has joined you for good, keeps the
// levels she has (the cat is there for the levels to come).
export function catTrapTrick(n) {
  const c = n?.traveler;
  if (!c?.classes || onRoad(c) || c.preset !== TT_ID || c.classes.cats_paw || n.inParty || n.fellowBuild || n.guildNPC) return false;
  const L = CH.totalLevel(c);
  if (L < 2) return false;
  const back = CH.unmakeLevels(c);
  if (!back) return false;
  if (c.attrPoints > 0) c.ttSpent = 0; // what she had spent comes back, and goes again in the same order
  while (c.pendingLevels > 0) {
    const id = trickNext(c);
    if (!id) break;
    CH.addClassLevel(c, id);
  }
  spendTrick(c);
  n.lvl = CH.totalLevel(c);
  return true;
}
// She takes only her own classes (#362; character.js classBar). A build of hers from before that rule with levels in
// the classes everyone else has gives those levels back, and only those, to be chosen again (the growth they gave goes
// with them; her own classes, her attributes and the rest stay as they are): out on her own nights she takes them again
// along her road at once; with you, or in your guild, you choose them, from her tree alone. Returns the names of the
// classes she gave up, or null.
export function ownTrapTrick(c, alone = false) {
  if (!c?.classes || onRoad(c) || c.id !== TT_ID) return null;
  const stray = Object.keys(c.classes).filter((k) => c.classes[k] > 0 && !TRICK_CLASSES[k]);
  if (!stray.length) return null;
  CH.payAttrPoints(c); // what her levels earned is paid before they move
  let n = 0;
  c.grow ||= {};
  for (const k of stray) {
    const l = c.classes[k];
    n += l;
    for (const [a, g] of Object.entries(CLASSES[k]?.growth || {})) c.grow[a] = (c.grow[a] || 0) - g * l;
    delete c.classes[k];
  }
  c.pendingLevels = (c.pendingLevels || 0) + n;
  if (alone) {
    while (c.pendingLevels > 0) { const id = trickNext(c); if (!id) break; CH.addClassLevel(c, id); }
    spendTrick(c);
  }
  CH.clampVitals(c);
  return stray;
}
export function spawnTrapTrick(S) {
  if (S.npcs[TT_ID]) return S.npcs[TT_ID];
  if (isPlayed(S, TT_ID)) return null; // (somebody plays as her here: sim/asguest.js)
  const c = buildTrapTrick(ttStartLevel(S));
  // (n.route: only where she stood when she left your party, as for the others who travel; her nights are her own)
  return S.npcs[TT_ID] = { id: TT_ID, name: 'Trap Trick', role: 'performer', title: 'Stage Magician', race: 'human', sex: 'f', lvl: CH.totalLevel(c), karma: 40,
    sched: 'wander', place: hauntOf(S, nightOf(S.t ?? 0)), look: { seed: TT_ID }, preset: TT_ID, unique: true, alive: true, aff: 0, trust: 0, fear: 0, mem: [], traits: [],
    gold: 400, traveler: c, bag: [], route: { x: 0, z: 0, queue: [] }, night: { paid: nightOf(S.t ?? 0) - 1 } };
}

// An hour of hers. With you: the three days run out (she goes back to her nights where you are). Alone: by night she
// is wherever she haunts (hauntOf: n.place follows it); each night she has had to herself teaches her something (the
// roofs, the locks, the guards' rounds), and she comes away from it with a little coin she will not explain. The
// hour may jump (a night's sleep): what she learned is counted for every night gone by since. busy: talking to
// someone, or held in a scene.
export function trickHour(g, hour, busy = false) {
  const S = g.S, n = S.npcs?.[TT_ID];
  if (!n?.alive || n.away || n.guildNPC) return;
  if (n.inParty) {
    if (!n.until || S.t < n.until) return;
    if (S.companions?.[TT_ID]) {
      if (!g.city && (S.coop ? g.mode === 'explore' : g.mode !== 'battle')) {
        g.dismiss(TT_ID);
        g.journal?.('Trap Trick\'s three days with you are up. She tips her hat, and there is nobody under it.');
      }
    } else if (n.fellowBuild && !g.coop?.guest && !g.coop?.connOf?.(n.fellow)) {
      // (in a co-op world, the one she travelled with is gone: the host sends her back to her nights)
      n.traveler = n.fellowBuild; n.traveler.waitAt = null; n.lvl = CH.totalLevel(n.traveler);
      n.inParty = false; n.until = 0; delete n.fellowBuild; delete n.fellow;
    }
    return;
  }
  if (!n.traveler) return;
  const N = n.night ||= {}, now = nightOf(S.t);
  // the night she is in (or the last one, by day): where she is
  n.place = hauntOf(S, now);
  if (busy) return;
  // the nights gone by since she was last counted (night k runs from eight on day k to five on day k + 1; by day,
  // nightOf is the night to come)
  const done = now - 1;
  if (N.paid == null) N.paid = done;
  for (let k = Math.max(N.paid + 1, done - 6); k <= done; k++) {
    const rng = new RNG(hashStr(`ttnight:${S.created ?? 0}:${k}`)), dare = rng.int(12, 40);
    n.gold += dare * rng.int(2, 6);
    n.nights = (n.nights || 0) + 1;
    grow(n, 160 + dare * 8);
  }
  N.paid = Math.max(N.paid, done);
}
