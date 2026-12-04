// The guild's members on their way to the Great Tomb (data/guild_members.js: the premise is invented). Where each
// one is camped on a given day, when they get home, and what you have done for them and they for you.
import { MEMBERS, MEMBER, UNNAMED_HOME, TOLD_DAYS, GUILD_SIZE, campSpot } from '../data/guild_members.js';

export function sup(S) {
  return (S.supreme ||= { met: {}, told: {}, helped: {}, home: {}, at: {}, unnamed: 0 });
}
// The day a member reaches the Tomb: their own day, or sooner if you showed them the way.
export function homeDay(S, m) {
  const told = sup(S).told[m.id];
  return told == null ? m.home : Math.min(m.home, told + TOLD_DAYS);
}
// Where a member is on this day: { home: true }, a camp { i, x, z } (the stop's real spot), or null (not yet
// anywhere anyone could find them).
export function whereIs(S, m, day) {
  if (day >= homeDay(S, m)) return { home: true };
  let i = -1;
  for (let k = 0; k < m.stops.length; k++) if (m.stops[k][2] <= day) i = k;
  if (i < 0) return null;
  const at = campSpot(m.stops[i][0], m.stops[i][1]);
  return at ? { i, x: at.x, z: at.z } : null;
}
// The camps standing on this day, each with its member.
export function camps(S, day) {
  const out = [];
  for (const m of MEMBERS) { const w = whereIs(S, m, day); if (w && !w.home) out.push({ m, ...w }); }
  return out;
}
// What changed today: members who moved to a new camp, and members who got home. Remembers what it has reported.
export function daily(S, day) {
  const G = sup(S), moved = [], arrived = [];
  for (const m of MEMBERS) {
    const w = whereIs(S, m, day);
    if (!w) continue;
    if (w.home) { if (G.home[m.id] == null) { G.home[m.id] = day; arrived.push(m); } continue; }
    if (G.at[m.id] !== w.i) { G.at[m.id] = w.i; moved.push({ m, ...w }); }
  }
  const n = UNNAMED_HOME.filter((d) => d <= day).length, unnamed = n - (G.unnamed || 0);
  G.unnamed = n;
  return { moved, arrived, unnamed };
}
// Everyone who has made it home so far (named members, and how many of the others).
export function homeSoFar(S, day) {
  return { named: MEMBERS.filter((m) => day >= homeDay(S, m)), unnamed: UNNAMED_HOME.filter((d) => d <= day).length, of: GUILD_SIZE - 1 };
}
// Showing a member the way: once, and only while they are still on the road.
export function tellWay(S, id, day) {
  const G = sup(S), m = MEMBER[id];
  if (!m || G.told[id] != null || day >= homeDay(S, m)) return false;
  G.told[id] = day;
  return true;
}
export const met = (S, id) => sup(S).met[id] != null;
export function meet(S, id, day) { const G = sup(S); if (G.met[id] == null) G.met[id] = day; }
export const helped = (S, id) => sup(S).helped[id] != null;
export function markHelped(S, id, day) { sup(S).helped[id] = day; }
