// A floor's household and its days: given who lives on a floor, its places and its gatherings, where each of them
// is at every hour (data/ninth_folk.js and data/sixth_folk.js are each one of these; game/household.js puts them
// on the floor while you are there).
//
// Person: { id, name, home, day: [[from hour, to hour, place (or places walked between, a new one every 20 minutes),
// what they are doing, act], ...], away: [[first day, last day, where]], from (the first day they are on the floor),
// follows (someone whose place they keep, a step behind: in their own day, a place of null means "with them") }. act: 'sit', 'sleep', 'work' (busy with their hands),
// 'watch' (standing guard); nothing: standing about. Hours their day does not cover find them at `home`.
//
// Gathering: { id, from, to, place, who (the first one there leads), doing, act, stand (who stays on their feet),
// fromDay, text }.
//
// Place: { name, at, via, spots: [{ x, z, yaw, act, via, bed }] }.
//
// rounds: how a day spent going between places is put ("going from room to room").
//
// override(p, day, h): a duty that comes before gatherings and the day (the maid of the day at the master's door).
//
// Off the floor for part of a day: out: [[from hour, to hour, where, door]] (the hours someone who lives here is
// elsewhere in the Tomb, and the door they leave and come back by); within: [[from hour, to hour, door]] (someone who
// lives on another floor and is only here for those hours, coming and going by that door), with elsewhere: where
// they are the rest of the time. A door is a place of the floor's (game/household.js walks them to and from it).
import { dayOf, hourOf } from '../sim/time.js';

const KIND = (act) => (act === 'sit' || act === 'sleep' ? act : 'stand');

export function present(p, day) {
  if (p.from != null && day < p.from) return false;
  return !(p.away || []).some(([a, b]) => day >= a && day <= b);
}
export const awayWhere = (p, day) => (p.from != null && day < p.from ? 'not yet in the Tomb' : (p.away || []).find(([a, b]) => day >= a && day <= b)?.[2] || null);
// Where someone is at an hour when it is not on this floor (null: they are here, by the hour).
export function outAt(p, h) {
  const o = (p.out || []).find(([a, b]) => h >= a && h < b);
  if (o) return o[2];
  if (p.within && !p.within.some(([a, b]) => h >= a && h < b)) return p.elsewhere || 'elsewhere in the Tomb';
  return null;
}

export function household({ folk, places, meetings, floor, rounds = 'going from place to place', override = () => null }) {
  const F = Object.fromEntries(folk.map((p) => [p.id, p]));
  const meetingFor = (id, day, h) => meetings.find((m) => m.who.includes(id) && h >= m.from && h < m.to && (m.fromDay == null || day >= m.fromDay));
  // What someone is doing at an hour of a day: { place, doing, act, meeting } (or null: not on the floor).
  function planOf(p, day, h) {
    if (!present(p, day) || outAt(p, h)) return null;
    // a follower keeps their leader's place, except at the hours their own day names a place of its own
    const own = p.follows && p.day.find(([a, b]) => h >= a && h < b);
    if (p.follows && !own?.[2]) {
      const lead = F[p.follows], pl = lead && planOf(lead, day, h);
      if (pl) {
        return { place: pl.place, doing: own?.[3] || `with ${lead.name.split(' ')[0]}`, act: own?.[4] ?? (pl.act === 'sleep' ? 'sleep' : null), meeting: pl.meeting && meetings.find((m) => m.id === pl.meeting)?.who.includes(p.id) ? pl.meeting : undefined };
      }
    }
    const o = override(p, day, h);
    if (o) return o;
    const m = meetingFor(p.id, day, h);
    if (m) return { place: m.place, doing: m.doing, act: m.stand?.includes(p.id) ? null : m.act || null, meeting: m.id };
    const s = p.day.find(([a, b]) => h >= a && h < b);
    if (!s) return { place: p.home, doing: 'about the floor', act: null };
    const place = Array.isArray(s[2]) ? s[2][Math.floor(h * 3) % s[2].length] : s[2];
    return { place, doing: s[3], act: s[4] || null };
  }
  const spotsOf = (place, kind) => places[place].spots.map((s, i) => [s, i]).filter(([s]) => KIND(s.act) === kind);
  // Everyone on the floor at a moment, each given a spot in their place: { [id]: { place, spot (index into the
  // place's spots), kind, doing, act, meeting } }. Sitters get chairs and sleepers beds; each person has a spot of
  // their own in every place (by their order in the list), and only moves along when it is already taken, so
  // people do not shuffle about whenever somebody else walks in.
  function layout(t) {
    const day = dayOf(t), h = hourOf(t), out = {}, taken = new Set();
    for (const [i, p] of folk.entries()) {
      const pl = planOf(p, day, h);
      if (!pl) continue;
      let kind = KIND(pl.act), list = spotsOf(pl.place, kind);
      if (!list.length) { kind = 'stand'; list = spotsOf(pl.place, 'stand'); }
      let k = i % list.length;
      for (let n = 0; n < list.length && taken.has(pl.place + ':' + list[k][1]); n++) k = (k + 1) % list.length;
      taken.add(pl.place + ':' + list[k][1]);
      out[p.id] = { ...pl, spot: list[k][1], kind };
    }
    return out;
  }
  const placeName = (id) => places[id]?.name || 'the floor';
  // For someone off the floor (and the folk pages): where they are now, in words.
  function whereNow(id, t) {
    const p = F[id];
    if (!p) return null;
    const day = dayOf(t), pl = planOf(p, day, hourOf(t));
    if (!pl) return `Away: ${(present(p, day) && outAt(p, hourOf(t))) || awayWhere(p, day)}.`;
    return `Now: on the ${floor}, ${placeName(pl.place).startsWith('the ') ? 'in ' : 'at '}${placeName(pl.place)}, ${pl.doing}.`;
  }
  // The day as a list, for asking someone about their work: "06:00 to 07:00: at the morning briefing, at the station".
  function dayPlan(p, day) {
    const out = [];
    let cur = null;
    for (let q = 0; q < 24 * 4; q++) {
      const h = q / 4, pl = planOf(p, day, h + 0.01), where = pl ? null : (present(p, day) && outAt(p, h + 0.01)) || 'away';
      const key = pl ? `${pl.doing}|${!p.follows && Array.isArray(p.day.find(([a, b]) => h >= a && h < b)?.[2]) ? 'round' : pl.place}` : `away|${where}`;
      if (!cur || cur.key !== key) { cur = { key, from: h, to: h + 0.25, pl, where }; out.push(cur); } else cur.to = h + 0.25;
    }
    const hh = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
    return out.map((c) => `${hh(c.from)} to ${hh(c.to % 24)}: ${!c.pl ? c.where : c.key.endsWith('|round') ? `${c.pl.doing}, ${rounds}` : c.pl.doing.includes(placeName(c.pl.place)) ? c.pl.doing : `${c.pl.doing}, ${placeName(c.pl.place)}`}`);
  }
  return { folk, F, places, meetings, floor, planOf, spotsOf, layout, placeName, whereNow, dayPlan };
}
