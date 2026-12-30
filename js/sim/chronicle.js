// The Chronicle (ui.js tab_chronicle, key N): the story of Ainz Ooal Gown as a map of the places and times where it
// happens, and a way to get there. The world's clock runs as it always did, and the story's events come at their
// times (sim/director.js); the Chronicle takes you to them:
//   - Each of the story's events you can be at (one with a live version, sim/live_events.js, or a world event of the
//     story, cine/world.js) is a node on the map, at its place. When one is due, it is put to you wherever you are
//     as it begins, never before (game/live.js): near it, there; anywhere else, the Chronicle opens on it. Go, and it
//     takes you there at once, with no time passing on the way (Game.chronicleGo); or let it happen without you. Busy when
//     it comes (a fight, the Tomb, the long road), you are asked once you are free, up to HOLD hours after its time.
//   - In a world by yourself you can also go to the next one ahead of its time: the hours or days until it pass, and
//     you are there as it begins (Game.chronicleNext). In a shared world the clock is everyone's, so it
//     comes at its time; you can travel to its place now.
//   - The other marks on it (people whose door is still open, your quests, places you have been, the lands beyond the
//     map) are places to travel to: no walking, but the time the walk would take passes (Game.chronicleTravel). In a
//     shared world, travel happens at once, as it always has there (docs/ONLINE.md Time).
// Nothing here is saved: it is all read from the story as it stands (S.arcsDone, S.outcomes, S.eventAsked...).
import { MIN, HOUR, DAY, fmtClock, fmtDay } from './time.js';
import { TIMELINE, outcome, askable, hamsukeBeaten, HOLD } from './director.js';
import { PLACES } from '../world/geo.js';
import { REGIONS } from '../data/regions.js';
import { roadPace } from '../rpg/horses.js';
import { FRIENDS } from '../data/tomb_missions.js';
import { occurrences } from '../cine/format.js';
import { OVERHAUL } from '../data/overhaul.js';
import { BRAIN } from './mentorhomes.js';
import { hoursHome } from './mentorfolk.js';

export const PACE = 700; // blocks an hour, on foot and in a hurry
export const RIDE = 1400; // on horseback, at the least

// Where a land beyond the map is drawn: at the end of its road, just inside the map's edge
const LAND_AT = { capital: { x: 16, z: 690 }, holy: { x: 16, z: 748 }, arwintar: { x: 1008, z: 668 }, argland: { x: 1008, z: 724 }, theocracy: { x: 612, z: 1008 }, dwarves: { x: 700, z: 16 } };
export const landAt = (region) => LAND_AT[region] || { x: 512, z: 512 };

// The story's events that have no name of their own in the World tab
const NAMES = { momon_registers: 'Momon at the Adventurers\' Guild' };
export const nodeName = (ev) => ev.label || NAMES[ev.id] || ev.id;

// Where an event happens on the borderlands map (its land's mark, for one abroad), and what to call the place.
function placeOf(G, ev, def) {
  if (ev.abroad) return { at: landAt(ev.abroad), where: def?.where || REGIONS[ev.abroad]?.full || ev.abroad };
  const at = def?.at || ev.where;
  const cine = ev.cine && G.cineWorld?.whereOf?.(ev.cine);
  return { at: at ? { x: at.x, z: at.z } : null, where: def?.where || (cine ? `at ${cine}` : nearestPlace(at)) };
}
function nearestPlace(at) {
  if (!at) return 'somewhere in the borderlands';
  let best = null, bd = 1e9;
  for (const P of Object.values(PLACES)) {
    if (P.kind === 'edge') continue;
    const d = Math.hypot(P.x - at.x, P.z - at.z);
    if (d < bd) { bd = d; best = P; }
  }
  return best ? (bd < 60 ? `at ${best.name}` : `near ${best.name}`) : 'somewhere in the borderlands';
}

// The story's nodes, in order of time: [{ id, ev, name, t, start, at, where, abroad, state, why, def, how, note,
// seen, open }]. state: 'done' (it has happened), 'now' (it is due, or going on: you can go), 'next' (the first one
// still to come), 'later'. open: you can still go to it.
export function storyNodes(G) {
  const S = G.S, t = S.t, out = [];
  for (const ev of TIMELINE) {
    if (!(ev.live || ev.cine) || ev.secret) continue;
    let why = null, def = null;
    try { why = ev.needs?.(G) || null; def = ev.live?.(G, why) || null; } catch { def = null; }
    const a = ev.live ? (() => { try { return askable(G, ev); } catch { return null; } })() : null;
    const start = ev.cine ? cineStart(G, ev) : a?.start ?? (def ? ev.t + Math.min(0, def.beats[0]?.m || 0) * MIN : ev.t);
    const o = outcome(S, ev.id), rec = S.outcomes?.[ev.id];
    const cine = ev.cine ? cineState(G, ev) : null;
    // a world event you would not be let near (cine/world.js access: too low a level, say)
    let barred = null;
    if (ev.cine) { try { const v = cine ? { v: cine.verdict, why: null } : G.cineWorld?.verdictOf?.(ev.cine); if (v?.v === 'denied') barred = v.why || 'You would not be let near it.'; } catch { barred = null; } }
    let state = o != null ? 'done' : 'later';
    if (state !== 'done') {
      if (cine) state = cine.phase === 'over' ? 'done' : cine.phase === 'playing' ? 'now' : 'later';
      else if (t >= start && t <= ev.t + ((ev.late || 0) + HOLD) * HOUR && S.arcsDone?.[ev.id] == null) state = 'now';
      else if (S.arcsDone?.[ev.id] != null) state = 'now'; // going on: its scene is playing
    }
    const P = placeOf(G, ev, def);
    out.push({
      id: ev.id, ev, name: nodeName(ev), t: ev.t, start, at: P.at, where: P.where, abroad: ev.abroad || null, state, why, def,
      how: o, note: rec?.note || null, seen: !!rec?.seen,
      // you can go: it is due or going on, there is something to see, and (a world event) you would be let near it
      open: state === 'now' && !barred && (cine ? true : !!a || S.eventJoin?.[ev.id] != null || G.live?.run?.ev.id === ev.id),
      cine: cine || null, barred,
    });
  }
  out.sort((a, b) => a.t - b.t);
  const nx = out.find((n) => n.state === 'later' && n.t > t && !n.barred);
  if (nx) nx.state = 'next';
  return out;
}
// When a world event of the story begins: the scene, not the hour its outcome is settled at (ev.t)
function cineStart(G, ev) {
  const w = G.cineWorld?.whenOf?.(ev.cine);
  return w ? occurrences(w, 0, ev.t + DAY).filter((t) => t <= ev.t).at(-1) ?? ev.t : ev.t;
}
// A world event of the story (cine/world.js) as it stands: { phase, verdict, start, spot } or null
function cineState(G, ev) {
  const cw = G.cineWorld;
  if (!cw) return null;
  try {
    const o = cw.status().find((x) => x.ev.id === ev.cine);
    return o ? { phase: o.phase, verdict: o.verdict.v, start: o.start, ev: o.ev } : null;
  } catch { return null; }
}
export function nextNode(G) { const all = storyNodes(G); return all.find((n) => n.state === 'now' && n.open) || all.find((n) => n.state === 'next') || null; }

// People of the story whose door is still open, at their places: beat them first, recruit them, before the story
// takes them where it takes them. [{ id, name, at, what }]
export function sideNodes(G) {
  const S = G.S, out = [], n = (id) => S.npcs?.[id];
  const free = (id) => n(id) && n(id).alive !== false && !n(id).inParty && !n(id).guildNPC && !n(id).lairNPC;
  const by = (id) => `${fmtDay(TIMELINE.find((e) => e.id === id).t)} at ${fmtClock(TIMELINE.find((e) => e.id === id).t)}`;
  if (!hamsukeBeaten(G) && outcome(S, 'hamsuke') == null)
    out.push({ id: 'p:hamsuke', name: 'The Wise King of the Forest', at: PLACES.wiseking, what: `Its den in the southern Great Forest. Beaten before Momon comes for it (${by('hamsuke')}), it may swear itself to you.` });
  if (OVERHAUL) { // he teaches up on the hill (sim/mentorhomes.js), and is down in the cave the rest of the day
    if (n(BRAIN) && n(BRAIN).alive !== false && !n('brain') && outcome(S, 'hideout_massacre') == null)
      out.push({ id: 'p:brain', name: 'Brain Unglaus', at: PLACES.hideout, what: `Up on the hill above the Hillside Cave, ${hoursHome(n(BRAIN))}; down in the cave with the Death Contract mercenaries the rest of the day, until Shalltear comes there (${by('hideout_massacre')}). Beat him, in either place, and he will join your guild or your lair. After that night he is to be found in Re-Estize.` });
  } else if (free('brain') && outcome(S, 'hideout_massacre') == null)
    out.push({ id: 'p:brain', name: 'Brain Unglaus', at: PLACES.hideout, what: `With the Death Contract mercenaries in the Hillside Cave, until Shalltear comes there (${by('hideout_massacre')}). Beat him and he may join your guild.` });
  if (free('zenberu') && !S.flags?.['lizardmen.subjugated'] && (n('zenberu').trust || 0) < FRIENDS.zenberu.trust)
    out.push({ id: 'p:zenberu', name: 'Zenberu Gugu', at: PLACES.dragontusk, what: `Chief of the Dragon Tusk. He takes on anyone in single combat (talk to him: attacking him is not a duel). Every bout, won or lost, makes him trust you more, and at ${FRIENDS.zenberu.trust} he will go out looking for bigger fights with you. He never leaves his tribe for good.` });
  if (free('zaryusu') && !S.flags?.['lizardmen.subjugated'])
    out.push({ id: 'p:zaryusu', name: 'Zaryusu Shasha', at: PLACES.greenclaw, what: `The traveller of the Green Claw, who carries Frost Pain. He never could stay in one village: win his trust (30) and lead a guild or a lair, and he will come with you if you ask, until the undead take the lake (${by('lizard_second')}).` });
  // the Swords of Darkness and the night at the Bareare shop (game/owed.js: beside them there, and they will join you)
  if (['peter', 'lukrut', 'ninya', 'dyne'].every(free) && outcome(S, 'clementine') == null && !S.flags?.['swords.hired'] && !S.flags?.['swords.saved'])
    out.push({ id: 'p:swords', name: 'The Swords of Darkness', at: { x: 692, z: 705 }, what: `Four silver-plate adventurers of E-Rantel. They will be at the Bareare shop (${by('clementine')}) when somebody comes there for Nfirea. Fight beside them and win, and with a guild and land of your own they will ask to join you.` });
  return out.filter((x) => x.at);
}

// How long the way from `from` to `to` (borderlands blocks) takes: on foot, or riding your horse if it is with you.
export function travelSecs(G, from, to) {
  const d = Math.hypot(to.x - from.x, to.z - from.z), ride = !!G.S.horse && !!G.horseWithYou?.(from);
  return Math.max(5 * MIN, Math.round(d / (ride ? Math.max(RIDE, PACE * (0.5 + roadPace(G.S.horse, G.S.t))) : PACE) * HOUR)); // (a faster horse gets you there sooner: rpg/horses.js)
}
// "about 40 minutes", "about 3 hours", "about 2 days"
export function aboutTime(sec) {
  if (sec < 90 * MIN) return `about ${Math.max(5, Math.round(sec / MIN / 5) * 5)} minutes`;
  if (sec < 36 * HOUR) { const h = Math.round(sec / HOUR); return `about ${h} hour${h === 1 ? '' : 's'}`; }
  const d = Math.round(sec / DAY); return `about ${d} day${d === 1 ? '' : 's'}`;
}
// How long until t, in words
export const untilWords = (now, t) => (t <= now ? 'now' : `in ${aboutTime(t - now)}`);
