// 100%: what a thorough player does in a whole game of the New World, and how far this save has come. Shown in the
// Journal (ui.js tab_journal).
//
// It is the user's list, made exact:
//   the story: every event of it you can be at (sim/director.js TIMELINE, those with a scene), and the story to its
//     end (the new Adventurers' Guild, day 180). An event counts once you were there to see it, or once it went a
//     way that had nothing to see. One that happened with you elsewhere is missed for good.
//   the story's recruits: everyone who can join you (data/story_recruits.js: Brain, Clementine, Hamsuke, Zaryusu, the
//     four of Foresight, Gondo), each by the story's own rule and time.
//   chests: every chest in the borderlands except those of ordinary people in their own homes and the inns' room
//     chests (storage, not loot): the chests left in the wild (data/treasure.js WORLD_CHESTS, some sealed until
//     something is done), the dungeon and camp hoards, the chests of the story's people, and those in empty houses;
//     and the chests left about in the other lands you can walk (data/landchests.js).
//     Opened once counts.
//   places: every place on the borderlands map you can stand in, and every foreign land with a city you can walk.
//   travel: the best horse there is (rpg/horses.js), a ride on the coach, and every coach stop known.
//   a house of your own: a guild or a lair, expanded (three rooms or more), that made a profit over its last week.
//   the Proving Ground (rpg/arena.js): a win of every kind (bout, beast hunt, single combat, team match), the
//     gauntlet run to the end, the Garrison Cup won, a wager won, the champion beaten, and the crowd's favourite.
// Levels are not part of it: you need what the things above need, and no more.
//
// completion(S, ctx) -> { pct, parts: [{ id, name, have, need, items: [{ id, name, done, missed, why }] }] }
// ctx: { plan } the borderlands' world plan (to find its chests; kept after the first call), optional: without it,
// the borderlands' plan is built.
import { TIMELINE, outcome } from '../sim/director.js';
import { PLACES } from '../world/geo.js';
import { CITY_MAPS } from '../rpg/travel.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { HORSES, TOP } from '../rpg/horses.js';
import * as CO from '../rpg/coach.js';
import { ARENAS, rankOf, RANKS } from '../rpg/arena.js';
import { WORLD_CHESTS } from '../data/treasure.js';
import { LAND_CHEST_LIST, LAND_IN, landChestKey } from '../data/landchests.js';
import { LAIRS } from '../rpg/lair.js';
import { buildPlan } from '../world/structures.js';
import { OVERHAUL } from '../data/overhaul.js';

const DAY = 86400;
// ------------------------------------------------------------------ the story
const SCENE_NAMES = { momon_registers: 'Momon at the inn' };
export const STORY_EVENTS = TIMELINE.filter((e) => (e.scene || e.cinematic) && !e.secret).map((e) => ({ id: e.id, name: e.label || SCENE_NAMES[e.id] || e.id, t: e.t, abroad: e.abroad || null }));
export const STORY_END = 'guild_reform';
// Was there for it: the outcome says so (kept since this was), or you took part when asked (older saves).
export const sawEvent = (S, id) => !!(S.cine?.vars?.[id]?.seen || S.outcomes?.[id]?.seen || S.eventJoin?.[id] != null);
function eventItem(S, e) {
  const how = outcome(S, e.id), ev = TIMELINE.find((x) => x.id === e.id);
  if (sawEvent(S, e.id)) return { id: e.id, name: e.name, done: true };
  if (how == null) return { id: e.id, name: e.name, done: false, why: `Day ${Math.floor(e.t / DAY) + 1}${e.abroad ? `, abroad (${e.abroad})` : ''}` };
  // it went a way with nothing to see (no scene for that way): nobody could have been there
  if (how !== 'story' && !ev.altScene?.[how]) return { id: e.id, name: e.name, done: true, why: 'It went another way, with nothing to see' };
  return { id: e.id, name: e.name, done: false, missed: true, why: 'It happened without you' };
}

// ------------------------------------------------------------------ recruits
export const RECRUITS = ['brain', 'clementine', 'hamsuke', 'zaryusu', 'peter', 'lukrut', 'ninya', 'dyne', 'hekkeran', 'imina', 'roberdyck', 'arche', 'gondo'];
const NAMES = { hekkeran: 'Hekkeran Termite', imina: 'Imina', roberdyck: 'Roberdyck Goltron', arche: 'Arche Eeb Rile Furt' };
const recruitName = (id) => STORY_RECRUITS[id]?.name || NAMES[id] || id;
// Too late: the story has gone past the chance to win them over (each one's own rule, data/story_recruits.js).
const FORESIGHT_IDS = ['hekkeran', 'imina', 'roberdyck', 'arche'];
// The Swords of Darkness ask to join only if you fought beside them at the Bareare shop (game/owed.js)
const SWORDS_IDS = ['peter', 'lukrut', 'ninya', 'dyne'];
const swordsLost = (S) => S.arcsDone?.clementine != null && !S.flags?.['swords.owe'];
// and Foresight only if you saved them from the master of the Tomb, or turned them back at its doors (the same)
const foresightLost = (S) => S.arcsDone?.workers_raid != null && !S.flags?.['foresight.owe'];
const LATE = {
  hamsuke: (S) => S.arcsDone?.hamsuke != null && 'Momon came for it first', // beaten before that, or not at all
  brain: (S) => !OVERHAUL && S.arcsDone?.massacre != null && // (with the class overhaul he teaches in Re-Estize, and can be won over until the city falls: game/mentortalk.js askBrain)
    'The Katze Plains have come and gone',
  clementine: (S) => !!S.flags?.['clementine.gone'] && 'Gone',
  zaryusu: (S) => !!S.flags?.['lizardmen.subjugated'] && 'The tribes have submitted to the Tomb',
  gondo: (S) => !!S.flags?.['gondo.sorcerer'] && 'Gone with the Sorcerer King\'s people',
  ...Object.fromEntries(SWORDS_IDS.map((id) => [id, (S) => swordsLost(S) && 'You were not beside them at the Bareare shop'])),
  ...Object.fromEntries(FORESIGHT_IDS.map((id) => [id, (S) => foresightLost(S) && (S.flags['foresight.hired'] || S.flags['foresight.stopped'] ? 'You kept them off the tomb job, and never had to save them' : 'You did not save them from the master of the Tomb')])),
};
function recruitItem(S, id) {
  const done = !!S.flags?.[`${id}.joined`];
  const dead = S.npcs?.[id]?.alive === false || S.flags?.[`${id}.dead`];
  const late = !done && !dead && (LATE[id]?.(S) || null);
  return { id, name: recruitName(id), done, missed: !done && !!(dead || late), why: done ? '' : dead ? 'Dead' : late || '' };
}

// ------------------------------------------------------------------ chests
// The borderlands' chests that count, from its world plan: { key, name, kind } (kind: wild, hoard, story, empty).
let CHESTS = null;
export function chestList(plan, npcs) {
  if (CHESTS) return CHESTS;
  plan ||= buildPlan(); // the borderlands' own (not a foreign city's)
  const out = [];
  for (const [key, v] of plan.interact) {
    if (v.type !== 'chest' || v.store) continue;
    if (v.undercroft) continue; // the guild's own, in the rooms dug under a house (only there once you build them)
    if (v.owner === 'inn') continue; // a room's chest at an inn: yours to keep things in while you rent it
    let kind = null, name = v.label || 'Chest';
    if (v.owner === 'none') kind = String(v.loot || '').startsWith('tc_') ? 'wild' : 'hoard';
    else if (v.owner) kind = 'hoard';
    else if (v.building) {
      const who = Object.values(npcs || {}).find((n) => n.home === v.building);
      if (who && !who.canon) continue; // an ordinary person's, in their home
      kind = who ? 'story' : 'empty';
      name = who ? `${who.name}'s chest` : `A chest in an empty house (${v.building.replace(/^er_|_/g, ' ').trim()})`;
    }
    if (!kind) continue;
    if (kind === 'wild') { const c = WORLD_CHESTS.find((w) => 'tc_' + w.id === v.loot); if (c?.seal) name += ' (sealed)'; }
    out.push({ key, name, kind, loot: v.loot || null });
  }
  CHESTS = out;
  return out;
}
// The chests left about in the other lands (data/landchests.js); not the one in the Wonder Garden, which only Trap Trick
// can take you to. Re-Estize's, and those of the road there, are gone with the Kingdom.
const ABROAD = LAND_CHEST_LIST.filter((c) => c.land !== 'tt_garden');
const abroadItem = (S, c) => {
  const key = landChestKey(c), done = !!S.chests?.[key], gone = !done && !!S.flags?.['kingdom.fallen'] && (c.land === 'capital' || c.land === 'road_capital');
  return { id: key, name: `${c.label} (${LAND_IN[c.land]})`, done, missed: gone, why: gone ? 'Gone with the Kingdom' : '', kind: 'abroad' };
};
const chestItem = (S, c) => ({ id: c.key, name: c.name, done: !!S.chests?.[c.key], kind: c.kind });

// ------------------------------------------------------------------ places
export const MAP_PLACES = Object.keys(PLACES).filter((k) => PLACES[k].kind !== 'edge');
export const LANDS = Object.keys(CITY_MAPS);
const LAND_NAMES = { arwintar: 'Arwintar, the Empire', capital: 'Re-Estize, the royal capital', theocracy: 'The Holy City of the Theocracy', argland: 'The Argland Council State', dwarves: 'Feo Jera, the dwarves\' city', holy: 'Elmsport, the Holy Kingdom' };

// ------------------------------------------------------------------ your own house
export const EXPANDED = 3;
// Its books for the last seven days ({ day, gain, cost } a day: rpg/guildbase.js and rpg/lair.js keep them).
export const weekProfit = (books) => (books || []).slice(-7).reduce((a, b) => a + (b.gain || 0) - (b.cost || 0), 0);
function houseItems(S) {
  const g = S.guild, L = S.lair && !S.lair.lost ? S.lair : null;
  const gRooms = Object.keys(g?.rooms || {}).length, lRooms = Object.values(L?.rooms || {}).reduce((a, n) => a + (n || 0), 0);
  const gWeek = (g?.books || []).length >= 7 ? weekProfit(g.books) : null, lWeek = (L?.books || []).length >= 7 ? weekProfit(L.books) : null;
  const lname = L ? LAIRS[L.id]?.name || 'your lair' : '';
  const which = g && L ? `${g.name} and ${lname}` : g ? g.name : lname;
  return [
    { id: 'house', name: 'A guild or a lair of your own', done: !!(g || L), why: which },
    { id: 'expanded', name: `Expanded: ${EXPANDED} rooms or more`, done: gRooms >= EXPANDED || lRooms >= EXPANDED, why: g || L ? `${Math.max(gRooms, lRooms)} built` : '' },
    { id: 'profit', name: 'A profit over its last week', done: (gWeek ?? -1) > 0 || (lWeek ?? -1) > 0,
      why: gWeek == null && lWeek == null ? 'Not a week of books yet' : [gWeek != null ? `the guild ${gWeek >= 0 ? '+' : ''}${gWeek}c` : null, lWeek != null ? `the lair ${lWeek >= 0 ? '+' : ''}${lWeek}c of goods` : null].filter(Boolean).join(', ') },
  ];
}

// ------------------------------------------------------------------ the Proving Ground
const KINDS = [['bout', 'a bout'], ['beasts', 'a beast hunt'], ['duel', 'single combat'], ['team', 'a team match']];
function arenaItems(S) {
  const r = S.arenas?.erantel || {}, A = ARENAS.erantel, top = RANKS.length - 1;
  return [
    ...KINDS.map(([k, n]) => ({ id: 'won_' + k, name: `Won ${n}`, done: (r.kinds?.[k] || 0) > 0 })),
    { id: 'gauntlet', name: 'Ran the gauntlet to the end', done: (r.runs || 0) > 0 },
    { id: 'cup', name: `Won ${A.cup.name}`, done: (r.cups || 0) > 0 },
    { id: 'wager', name: 'Won a wager', done: (r.hits || 0) > 0 },
    { id: 'champion', name: `Beat the champion, ${A.champion.name}`, done: (r.champ || 0) > 0 },
    { id: 'favourite', name: `The crowd's favourite (${RANKS[top].fame} fame)`, done: rankOf(r.fame || 0) >= top, why: `${r.fame || 0} fame` },
  ];
}

// ------------------------------------------------------------------ all of it
export function completion(S, ctx = {}) {
  const chests = chestList(ctx.plan, S.npcs);
  const stops = Object.keys(CO.STOPS);
  const parts = [
    { id: 'story', name: 'The story', items: [...STORY_EVENTS.map((e) => eventItem(S, e)),
      { id: 'end', name: 'The story to its end: the new Adventurers\' Guild', done: S.arcsDone?.[STORY_END] != null, why: 'Day 181' }] },
    { id: 'recruits', name: 'The story\'s recruits', items: RECRUITS.map((id) => recruitItem(S, id)) },
    { id: 'chests', name: 'Chests', items: [...chests.map((c) => chestItem(S, c)), ...ABROAD.map((c) => abroadItem(S, c))] },
    { id: 'places', name: 'Places', items: [...MAP_PLACES.map((k) => ({ id: k, name: PLACES[k].name, done: !!S.visited?.[k] })),
      ...LANDS.map((k) => ({ id: 'land_' + k, name: LAND_NAMES[k] || k, done: !!S.discovered?.['abroad_' + k] }))] },
    { id: 'travel', name: 'Travel', items: [
      { id: 'horse', name: `One of the great horses: a Sleipnir, or a ${HORSES[TOP].name}`, done: ['sleipnir', TOP].includes(S.horse?.kind) || !!S.flags?.['horse.best'] },
      { id: 'coach', name: 'A ride on the coach', done: (S.coachRides || 0) > 0 },
      { id: 'stops', name: 'Every coach stop known', done: stops.every((k) => S.coachKnown?.[k]), why: `${stops.filter((k) => S.coachKnown?.[k]).length} of ${stops.length}` }] },
    { id: 'house', name: 'A house of your own', items: houseItems(S) },
    { id: 'arena', name: 'The Proving Ground', items: arenaItems(S) },
  ];
  for (const p of parts) { p.need = p.items.length; p.have = p.items.filter((i) => i.done).length; }
  const pct = Math.floor((100 * parts.reduce((a, p) => a + (p.need ? p.have / p.need : 1), 0)) / parts.length);
  return { pct: parts.every((p) => p.have === p.need) ? 100 : Math.min(99, pct), parts };
}
// What is left, as a list of { part, item }.
export const missing = (C) => C.parts.flatMap((p) => p.items.filter((i) => !i.done && !i.missed).map((i) => ({ part: p.id, item: i })));
