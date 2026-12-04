// The Borderland Post: a coach on the road between E-Rantel and Hollin Hamlet, stopping at the Roadside Waystation
// and Carne Village. It leaves each end of the line every two hours from 07:00 to 17:00 and calls at the stops between as it
// reaches them. Fares are by distance and per head; time passes on the road, and now and then robbers try it.
//
// The route follows the roads drawn on the map (world/geo.js ROADS): out of E-Rantel's north gate and along the
// Carne road, through Carne, then the cart track west to Hollin. The stops are signposts with a bench beside the road
// (world/structures.js coachStops).
import { ROADS } from '../world/geo.js';
import { HOUR, DAY } from '../sim/time.js';

const road = (id) => ROADS.find((r) => r.id === id).pts;
// E-Rantel → Hollin, as points along the roads
export const ROUTE = [[748, 598], ...road('carne_erantel').slice().reverse().slice(1), [470, 462], ...road('hollin_carne').slice().reverse(), [332, 447]];
export const STOPS = {
  erantel: { name: 'E-Rantel, north gate', x: 750, z: 597, sign: [752, 595], bench: [752, 597] },
  waystation: { name: 'the Roadside Waystation', x: 612, z: 577, sign: [609, 577], bench: [609, 579] },
  carne: { name: 'Carne Village', x: 471, z: 472, sign: [475, 471], bench: [475, 473] }, // inside the south gate
  hollin: { name: 'Hollin Hamlet', x: 336, z: 448, sign: [338, 450], bench: [338, 452] },
};
export const ORDER = ['erantel', 'waystation', 'carne', 'hollin'];
export const DEPARTS = [7, 9, 11, 13, 15, 17]; // from each end of the line
export const SPEED = 1100; // blocks an hour on the road, about a running pace: the coach never stops to rest
export const PER_BLOCK = 1 / 25; // copper a pace, a head
export const DRIVE_THROUGH = 0.45; // keep your head down: the chance the driver gets the coach through
export const ROB_TAKE = 0.25; // otherwise the robbers take this share of your purse
export const GUARD = 'guard', GUARD_LVL = 7; // the coach's guard, a hired man-at-arms on the bench beside the driver
export const HORSE_REACH = 40; // your horse comes along, tied behind, if you ride it to the stop or it is tied up this near

// Cumulative distance along the route at each point, and where each stop falls on it.
const CUM = [0];
for (let i = 1; i < ROUTE.length; i++) CUM.push(CUM[i - 1] + Math.hypot(ROUTE[i][0] - ROUTE[i - 1][0], ROUTE[i][1] - ROUTE[i - 1][1]));
export const LENGTH = CUM[CUM.length - 1];
function along(x, z) { // the distance along the route of the point nearest (x, z)
  let best = 0, bd = 1e9;
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bd) { bd = d; best = CUM[i - 1] + L * t; }
  }
  return best;
}
export const AT = Object.fromEntries(Object.entries(STOPS).map(([id, s]) => [id, along(s.x, s.z)]));
// A point on the route, a distance s along it.
export function pointAt(s) {
  s = Math.max(0, Math.min(LENGTH, s));
  for (let i = 1; i < ROUTE.length; i++) if (CUM[i] >= s) {
    const t = (s - CUM[i - 1]) / (CUM[i] - CUM[i - 1] || 1);
    return { x: ROUTE[i - 1][0] + (ROUTE[i][0] - ROUTE[i - 1][0]) * t, z: ROUTE[i - 1][1] + (ROUTE[i][1] - ROUTE[i - 1][1]) * t };
  }
  return { x: ROUTE[ROUTE.length - 1][0], z: ROUTE[ROUTE.length - 1][1] };
}
// Hours on the road between two stops.
export function hours(from, to) { return Math.abs(AT[to] - AT[from]) / SPEED; }
export function fare(from, to, heads = 1) { return Math.max(4, Math.round(Math.abs(AT[to] - AT[from]) * PER_BLOCK)) * heads; }

// The next coach from one stop toward another, at or after `now`: { depart, arrive, fare, risk, westward }.
// A coach heading west starts at E-Rantel; one heading east starts at Hollin. It calls at each stop the time it
// takes to get there from its end of the line.
export function nextCoach(from, to, now, heads = 1) {
  if (from === to || !STOPS[from] || !STOPS[to]) return null;
  const west = ORDER.indexOf(to) > ORDER.indexOf(from);
  const start = west ? 'erantel' : 'hollin';
  const offset = hours(start, from) * HOUR;
  const day0 = Math.floor(now / DAY) * DAY;
  let depart = null;
  for (let d = 0; d < 3 && depart == null; d++) for (const h of DEPARTS) {
    const t = day0 + d * DAY + h * HOUR + offset;
    if (t >= now - 60) { depart = Math.max(t, now); break; }
  }
  const dist = Math.abs(AT[to] - AT[from]);
  return { depart, arrive: depart + hours(from, to) * HOUR, fare: fare(from, to, heads), risk: Math.min(0.08, 0.02 + dist / 500 * 0.03), west, dist };
}
// The departures from a stop in each direction today: [{ to, at }] (clock hours, for the timetable).
export function timetable(stop) {
  const out = [];
  for (const west of [true, false]) {
    const start = west ? 'erantel' : 'hollin', end = west ? 'hollin' : 'erantel';
    if (stop === end) continue;
    const off = hours(start, stop);
    out.push({ toward: end, times: DEPARTS.map((h) => h + off) });
  }
  return out;
}
// The clock hours coaches call at a stop, both ways along the line, in order (an arrival at the end of the line is a call).
export function calls(stop) {
  return ['erantel', 'hollin'].flatMap((start) => DEPARTS.map((h) => h + hours(start, stop))).sort((a, b) => a - b);
}
// The Post keeps a coach standing at each stop through its day, from half an hour before the first call there until half
// an hour after the last: the one you came in on waits where it set you down, and you can board it to go on or back.
// After dark the coaches are put up for the night and the stops stand empty (the signpost still gives the times).
export const STAND_MARGIN = 0.5;
export function standing(stop, now) {
  const c = calls(stop), h = (((now % DAY) + DAY) % DAY) / HOUR;
  return h >= c[0] - STAND_MARGIN && h <= c[c.length - 1] + STAND_MARGIN;
}
// Where it stands: on the road a few paces short of the stop on the E-Rantel side, facing back toward E-Rantel (past
// the stop at E-Rantel itself, the end of the line), clear of the Waystation's and Carne's houses, so whoever it sets
// down stands just behind it.
export function standAt(stop) {
  const dir = stop === 'erantel' ? 1 : -1, s = AT[stop] + dir * 3.6, p = pointAt(s), q = pointAt(s + dir * 2);
  return { x: p.x, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
}
// Which stop is this, if you stand within reach of its signpost or bench?
export function stopAt(x, z, reach = 5) {
  for (const [id, s] of Object.entries(STOPS)) if (Math.hypot(s.x - x, s.z - z) <= reach || Math.hypot(s.sign[0] - x, s.sign[1] - z) <= reach) return id;
  return null;
}
