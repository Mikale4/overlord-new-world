// What people on the street can tell you of the travellers the whole country talks about (#479): the guests
// (sim/asguest.js PLAYABLE), and whoever served you once and took to the road (sim/roamers.js). Anybody who will chat
// tells you where that one was last seen, which way they were walking and how far it is from here, and it goes on your
// map for a day. Only what is true: it is read from where they are and where they are bound (n.route, n.work, n.grave).
// The words are here and know nothing of the page: game/dialogue.js strangersMenu asks, ui/ui.js and ui/minimap.js mark.
import { PLAYABLE } from './asguest.js';
import { onTheRoad, stopsOf } from './roamers.js';
import { stops as frierenStops } from './frieren.js';
import { stops as rimuruStops, stopPlace as rimuruPlace } from './rimuru.js';
import { hsWhere } from './hellsing.js';
import { TT_ID, ttHauntNow, hauntOf, nightOf, TT_HAUNT_NAMES } from './traptrick.js';
import { WORLD_CHESTS } from '../data/treasure.js';
import { PLACES } from '../world/geo.js';
import { REGIONS } from '../data/regions.js';
import { whereIs } from './hunting.js';
import { DAY, HOUR, hourOf } from './time.js';

// How the street knows them: what anybody would notice first.
export const LOOKS = {
  rimuru: 'a talking blue slime, or a blue-haired youngster', trap_trick: 'a stage magician with a black cat', frieren: 'a small white-haired elf mage',
  rudeus: 'a young mage in a long robe', hellsing: 'a pale hunter with a great many guns', gojo: 'tall and white-haired, eyes covered', sukuna: 'black marks on his face, four eyes',
};
const HE = { m: { he: 'he', He: 'He', his: 'his', him: 'him' }, f: { he: 'she', He: 'She', his: 'her', him: 'her' } };
const pro = (n) => HE[n.sex] || HE.m;
const near = (x, z) => whereIs(x, z, null).replace(/^the wilds, /, '');
const nameOf = (k) => (PLACES[k]?.name || REGIONS[k]?.name || TT_HAUNT_NAMES[k] || k).replace(/^(?=(Sunken|Old|Goblin|Roadside|Proving|Hillside|Great) )/, 'the ');

// Those you can ask after: every guest in this world who is not with you or in your service, and those of the story who
// are out on the road. Guests first.
export function strangers(S) {
  const mine = (id) => !!S.companions?.[id] || !!S.party?.includes(id), guests = Object.keys(PLAYABLE).filter((id) => S.npcs?.[id] && !mine(id));
  return [...guests, ...Object.values(S.npcs || {}).filter((n) => !PLAYABLE[n.id] && n.story && onTheRoad(n) && !mine(n.id)).map((n) => n.id)];
}

// Where one of them is bound: { x, z, name } or null (staying where they are, or nobody could say).
function boundFor(S, n) {
  const r = n.route; if (!r) return null;
  if (n.id === 'frieren') {
    const c = r.queue?.length && WORLD_CHESTS.find((w) => w.id === r.queue[0]);
    if (c) return { x: c.x, z: c.z, chest: true };
    if (r.rest > 0) return null;
    const s = frierenStops[(r.stop + 1) % frierenStops.length]; return { x: s.x, z: s.z, name: nameOf(s.place) };
  }
  if (n.id === 'rimuru') { const s = rimuruStops[r.stop % rimuruStops.length]; return Math.hypot(s[0] - r.x, s[1] - r.z) < 20 ? null : { x: s[0], z: s[1], name: Math.hypot(s[0] - PLACES[rimuruPlace(r.stop)].x, s[1] - PLACES[rimuruPlace(r.stop)].z) < 60 ? nameOf(rimuruPlace(r.stop)) : `the forest ${near(s[0], s[1])}` }; }
  const lead = n.id === 'sukuna' && onTheRoad(S.npcs.gojo) ? S.npcs.gojo : n, q = lead.route || r; // (he keeps to Gojo's road)
  if (q.rest > 0) return null;
  const all = stopsOf(lead.id), s = all[(q.stop || 0) % all.length];
  return { x: s.x, z: s.z, name: nameOf(s.place) };
}

// What is known of one: { text, x, z, m } (m: the land that spot is on, 'world' the borderlands; no x: no spot to mark).
// companyOf(key): the name of the player somebody travels with, in a shared world.
export function lastSeen(S, id, companyOf = () => null) {
  const n = S.npcs?.[id]; if (!n) return null;
  const P = pro(n), hour = Math.floor(hourOf(S.t)), night = hour >= 20 || hour < 7;
  if (n.inParty) { const who = companyOf(n.fellow); return { text: `${P.He} was travelling with ${who || 'somebody'}, last I heard.` }; }
  if (n.guildNPC || n.lairNPC) return { text: `${P.He} has taken service with somebody, last I heard. You won't meet ${P.him} on the road.` };
  if (id === TT_ID) {
    if (n.alive === false || n.away) return { text: 'Nobody has seen her for days.' };
    const now = ttHauntNow(S, n), k = now || hauntOf(S, nightOf(S.t)), at = PLACES[k], spot = at ? { x: at.x, z: at.z, m: 'world' } : {};
    return now ? { text: `She was seen tonight at ${nameOf(k)}, up on the roofs. Look up, not along the street. She's gone by five in the morning.`, ...spot }
      : { text: `Nobody ever sees her by day. Tonight, from eight, try ${nameOf(k)}. Look up, not along the street: she likes a roof.`, ...spot };
  }
  if (n.grave) {
    const h = Math.max(1, Math.ceil((n.grave.back - S.t) / HOUR)), at = n.grave.x != null && !REGIONS[n.grave.place] ? { x: n.grave.x, z: n.grave.z, m: 'world' } : {};
    return { text: `${P.He}'s dead: killed ${REGIONS[n.grave.place] ? `in ${REGIONS[n.grave.place].name}` : near(n.grave.x, n.grave.z)}. It never keeps ${P.him} long, though. By the last times, ${P.he}'ll be on ${P.his} feet again in about ${h} hour${h === 1 ? '' : 's'}, right where ${P.he} fell.`, ...at };
  }
  if (n.alive === false) return { text: `${P.He}'s dead. I'm sorry, if ${P.he} was a friend of yours.` };
  const r = n.route;
  if (id === 'hellsing' && r) {
    const w = hsWhere(S, n, nameOf);
    if (!w || w === 'nobody knows') return { text: `Nobody has seen ${P.him} for days.` };
    return { text: `${P.He} was last seen ${w}.`, ...(n.away || REGIONS[n.place] ? {} : { x: r.x, z: r.z, m: 'world' }) };
  }
  if (n.away || !r) return { text: `Nobody has seen ${P.him} for days.` };
  const to = boundFor(S, n), spot = { x: r.x, z: r.z, m: 'world' }, here = near(r.x, r.z);
  const pair = id === 'gojo' && onTheRoad(S.npcs.sukuna) && Math.hypot(S.npcs.sukuna.route.x - r.x, S.npcs.sukuna.route.z - r.z) < 40 ? ' The one with the marks on his face was with him.'
    : id === 'sukuna' && onTheRoad(S.npcs.gojo) && Math.hypot(S.npcs.gojo.route.x - r.x, S.npcs.gojo.route.z - r.z) < 40 ? ' The tall one with his eyes covered was with him.' : '';
  if (!to) return { text: `${P.He} was last seen ${here}, and in no hurry to leave.${pair}`, ...spot };
  if (to.chest) return { text: `${P.He} was last seen ${here}, going after some old chest ${near(to.x, to.z)}.${pair}`, ...spot };
  const arriving = Math.hypot(to.x - r.x, to.z - r.z) < 20;
  return { text: night && id !== 'rimuru' ? arriving ? `${P.He} was last seen camped ${here}.${pair}` : `${P.He} was last seen camped ${here}, on the way to ${to.name}.${pair}` : arriving ? `${P.He} was last seen ${here}.${pair}` : `${P.He} was last seen on the road ${here}, walking to ${to.name}.${pair}`, ...spot };
}

// ---------------------------------------------------------------- the marks on your map
// S.player.spotted = { id: { x, z, m, t } }: where you were last told each of them was. A day old, it is no use to anyone.
export const SPOT_FRESH = DAY, SPOT_COL = '#ff9ad5';
export function markSpot(S, id, seen) {
  if (seen?.x == null) { if (S.player.spotted) delete S.player.spotted[id]; return false; }
  (S.player.spotted ||= {})[id] = { x: Math.round(seen.x), z: Math.round(seen.z), m: seen.m, t: S.t };
  return true;
}
export function spotsOn(S, map) {
  const all = S?.player?.spotted; if (!all) return [];
  return Object.entries(all).filter(([id, s]) => s.m === map && S.t - s.t < SPOT_FRESH && S.t >= s.t && S.npcs?.[id] && !S.companions?.[id] && !S.party?.includes(id)).map(([id, s]) => ({ id, name: S.npcs[id].name, x: s.x, z: s.z, t: s.t }));
}
