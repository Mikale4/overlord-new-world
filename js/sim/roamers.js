// Those of the story who served you and were let go (this game's own rule; the story has none of it). Released from
// your guild, or driven out of your lair, Hamsuke, Brain, Clementine, Zenberu, the four Swords of Darkness, Foresight's
// four and Gondo don't vanish:
// they take to the roads as Frieren and Rimuru do, with the build, gear and all they learned with you, and can be met
// there and asked back (game/dialogue.js roamerTalk). Frieren and Rimuru, let go from your guild or lair, go back to
// their own roads (sim/frieren.js, sim/rimuru.js). Route and build live in the save (n.traveler, n.route), as theirs do.
import * as CH from '../rpg/character.js';
import { drop } from '../rpg/lair.js';
import { STOPS } from '../rpg/coach.js';
import { RNG, hashStr } from '../core/math.js';
import { dayOf } from './time.js';

// Where each keeps to on the road: the coach stops (rpg/coach.js, all of them on open ground by a road) near the places
// the story gave them, or the borderlands' towns. Hamsuke stays by the forest's southern edge, north of Carne.
const FOREST = [[456, 380, 'tob'], [537, 357, 'tob']];
export const HAUNTS = {
  rudeus: ['waystation','mine','foothills','erantel','carne'],
  hamsuke: [FOREST[0], FOREST[1], 'carne', 'hollin'],
  brain: ['hideout', 'waystation', 'erantel', 'proving'],
  clementine: ['erantel', 'proving', 'waystation', 'crypt'],
  zenberu: ['lake', 'hollin', 'carne'],
  zaryusu: ['lake', 'carne', 'waystation', 'foothills', 'hollin'],
  gondo: ['foothills', 'mine', 'waystation'],
};
const TOWNS = ['erantel', 'waystation', 'carne', 'hollin', 'proving'];
const PLACE_OF = { foothills: 'mountains', lake: 'greenclaw' };
export function stopsOf(id) {
  return (HAUNTS[id] || TOWNS).map((s) => Array.isArray(s) ? { x: s[0], z: s[1], place: s[2] } : { x: STOPS[s].x, z: STOPS[s].z, place: PLACE_OF[s] || s });
}
// Frieren and Rimuru keep roads of their own: let go, they are what they were before they joined you.
export const GUESTS = { gojo: { role:'adventurer', title:'The Strongest Teacher', roamer:true }, sukuna: { role:'adventurer', title:'King of Curses', roamer:true }, frieren: { role: 'mage', title: 'Wandering Mage' }, rimuru: { role: 'adventurer', title: 'Wandering Slime' }, trap_trick: { role: 'performer', title: 'Stage Magician' }, hellsing: { role: 'adventurer', title: 'The Immortal Huntsman', roamer: true } };
const near = (stops, at) => stops.reduce((b, s, i) => (Math.hypot(s.x - at.x, s.z - at.z) < Math.hypot(stops[b].x - at.x, stops[b].z - at.z) ? i : b), 0);

// Can this one take to the road when let go? (someone of the story, with the build they served you with)
export const roams = (S, id) => !!(S.npcs?.[id]?.story && (S.companions?.[id] || S.npcs[id].traveler));

// Turn someone who served you into someone of the road. at: where they are let go ({ x, z }), or null; why: the
// memory they keep of it; sore: how much less they think of you for it.
// (keep: false for a save from before this, let go long ago.) What they were to you is kept (S.fallen, as for those who
// die or leave your lair): a co-op world turned back to a dawn before this puts them back where they served (backFromRoad).
const SERVED = ['guildNPC', 'lairNPC', 'lairAt', 'lairFrom', 'home', 'bed', 'place', 'sched', 'role', 'title', 'fellow'];
export function takeToRoad(S, id, { at = null, why = 'Left your service', sore = 5, keep = true } = {}) {
  const n = S.npcs?.[id], c = S.companions?.[id] || n?.traveler;
  if (!n || !c) return false;
  const m = S.made?.[id];
  if (keep && m) {
    const was = {};
    for (const k of SERVED) if (n[k] !== undefined) was[k] = n[k];
    (S.fallen ||= {})[id] = { t: S.t || 0, road: true, sore, made: { ...m }, npc: was, ...(S.lair?.m?.[id] ? { lair: { ...S.lair.m[id] }, rank: S.lair.ranks?.[id] || 'member' } : {}) };
  }
  n.leftAt = S.t || 0; // (a co-op world turned back keeps them as they are: game/coopvote.js keepPerson)
  S.party = (S.party || []).filter((x) => x !== id);
  if (S.hires) delete S.hires[id];
  if (S.guild?.members) S.guild.members = S.guild.members.filter((x) => x !== id);
  drop(S, id);
  if (S.made) delete S.made[id];
  for (const k of ['guildNPC', 'lairNPC', 'lairAt', 'lairFrom', 'home', 'bed', 'deathCause', 'deathT', 'inParty', 'until', 'fellowBuild', 'fellow', 'hunt']) delete n[k];
  c.waitAt = null;
  n.traveler = c;
  delete S.companions[id];
  n.alive = true;
  n.lvl = CH.totalLevel(c);
  if (c.suppression != null) n.suppression = c.suppression;
  n.sched = 'wander';
  n.aff = (n.aff || 0) - sore;
  (n.mem ||= []).push({ day: dayOf(S.t || 0), text: why });
  const G = GUESTS[id];
  if (G) {
    // back on their own road, from where they were let go (or where it last left off)
    delete n.roamer;
    Object.assign(n, G, { place: 'carne' });
    const r = n.route ||= { x: 484, z: 433, stop: 0, rest: 0, queue: [] };
    if (at) { r.x = Math.floor(at.x); r.z = Math.floor(at.z); }
    r.queue ||= [];
    return true;
  }
  const stops = stopsOf(id), i = at ? near(stops, at) : 0;
  n.roamer = true;
  n.role = 'adventurer';
  n.title = 'On the road';
  n.place = stops[i].place;
  n.route = { x: stops[i].x, z: stops[i].z, stop: i, rest: 3, queue: [] };
  return true;
}

// Saves from before this: whoever of the story you released, or who left your lair, was gone from the world. They are
// on the road now.
export function backOnRoad(S) {
  const back = [];
  for (const [id, m] of Object.entries(S.made || {})) {
    const n = S.npcs?.[id];
    if (!m?.story && !n?.story) continue;
    if ((m.gone !== 'released' && m.gone !== 'left') || !n || n.alive !== false || !S.companions?.[id]) continue;
    if (takeToRoad(S, id, { why: 'Took to the road', sore: 0, keep: false })) back.push(id);
  }
  return back;
}

// (each player's game, after a co-op world is turned back to the dawn at t) Whoever you let go since then, still on
// the road, is back where they served you, and thinks of you as they did then. Returns their ids (Game.reviveFallen
// puts them back in your guild's roll or your lair's ranks, and lets the record go).
export function backFromRoad(S, t) {
  const back = [];
  for (const [id, f] of Object.entries(S.fallen || {})) {
    const n = S.npcs?.[id];
    if (!f?.road || !(f.t >= t) || !n?.alive || !n.traveler || n.inParty || n.guildNPC || S.companions?.[id]) continue;
    S.companions[id] = n.traveler;
    delete n.traveler; delete n.roamer; delete n.leftAt;
    if (!GUESTS[id]) delete n.route;
    Object.assign(n, f.npc || {});
    n.aff = (n.aff || 0) + (f.sore || 0);
    n.lvl = CH.totalLevel(S.companions[id]);
    S.made ||= {};
    S.made[id] = { ...f.made };
    delete S.made[id].gone;
    back.push(id);
  }
  return back;
}

// Out on the road and with nobody
export const onTheRoad = (n) => !!(n?.alive && n.traveler && n.roamer && !n.inParty && !n.away && !n.guildNPC);
// Gojo and Sukuna, who came here together (sim/jujutsu.js): while both of them are on the road Sukuna keeps to Gojo's,
// this far from him, though neither would say that they are travelling together. Parted, he walks until he has caught up.
export const BESIDE = [3, 2];
function besideGojo(S, n, tick, hour, busy) {
  const a = S.npcs.gojo, r = n.route ||= { ...a.route, queue: [] };
  if (r.tick === tick || busy(n.id)) return;
  r.tick = tick;
  const x = a.route.x + BESIDE[0], z = a.route.z + BESIDE[1], d = Math.hypot(x - r.x, z - r.z);
  if (d > 60) { if (hour < 7 || hour >= 20) return; const k = 60 / d; r.x = Math.round(r.x + (x - r.x) * k); r.z = Math.round(r.z + (z - r.z) * k); return; } // (a long stride)
  Object.assign(r, { x, z, stop: a.route.stop, rest: a.route.rest });
  n.place = a.place;
}

// An hour on the road: by day they walk from one haunt to the next and stay a while at each; at night they camp.
// busy(id): talking to you, or held in a scene, this hour.
export function roamHour(S, hour, busy = () => false) {
  const tick = dayOf(S.t) * 24 + hour, pair = onTheRoad(S.npcs?.gojo) && onTheRoad(S.npcs?.sukuna) && !!S.npcs.gojo.route;
  for (const n of Object.values(S.npcs || {})) {
    if (pair && (n.id === 'sukuna' || (n.id === 'gojo' && busy('sukuna')))) continue; // (he waits, if you are talking to the other)
    if (!n.roamer || !n.traveler || !n.alive || n.inParty || n.away || n.guildNPC || busy(n.id)) continue;
    const stops = stopsOf(n.id), r = n.route ||= { x: stops[0].x, z: stops[0].z, stop: 0, rest: 0, queue: [] };
    if (r.tick === tick) continue;
    r.tick = tick;
    if (hour < 7 || hour >= 20) continue;
    if (r.rest > 0) { r.rest--; continue; }
    const dest = stops[r.stop % stops.length], d = Math.hypot(dest.x - r.x, dest.z - r.z), step = Math.min(1, 30 / (d || 1));
    r.x = Math.round(r.x + (dest.x - r.x) * step);
    r.z = Math.round(r.z + (dest.z - r.z) * step);
    if (d > 30) continue;
    n.place = dest.place;
    const rng = new RNG(hashStr(`${n.id}:${tick}`));
    r.rest = rng.int(4, 12);
    if (stops.length > 1) r.stop = (r.stop + rng.int(1, stops.length - 1)) % stops.length;
  }
  if (pair) besideGojo(S, S.npcs.sukuna, tick, hour, busy);
}
