// The Borderland Post: a coach on the road between E-Rantel and Hollin Hamlet, stopping at the Roadside Waystation
// and Carne Village. It leaves each end of the line every two hours from 07:00 to 17:00 and calls at the stops between as it
// reaches them. Fares are by distance and per head; time passes on the road, and now and then robbers try it.
//
// The route follows the roads drawn on the map (world/geo.js ROADS): out of E-Rantel's north gate and along the
// Carne road, through Carne, then the cart track west to Hollin. The stops are signposts with a bench beside the road
// (world/structures.js coachStops).
//
// The Post also runs branch coaches from its stops out along the trails: from E-Rantel to the Proving Ground, the
// Sunken Crypt on the Katze track and the Hillside trail; from Carne to the Old Iron Mine and the Azerlisia Foothills;
// from Hollin to the Great Lake. You can book a seat to one of those once you have been there yourself (served): the
// more of the borderlands you know, the further the coach takes you. Where no one coach runs all the way you change at
// the stop where two lines meet (nextCoach).
import { ROADS } from '../world/geo.js';
import { HOUR, DAY } from '../sim/time.js';

const road = (id) => ROADS.find((r) => r.id === id).pts;
// E-Rantel → Hollin, as points along the roads
export const ROUTE = [[748, 598], ...road('carne_erantel').slice().reverse().slice(1), [470, 462], ...road('hollin_carne').slice().reverse(), [332, 447]];
// The stops. Those with `places` are the ends of the Post's branch lines (LINES below), served for you once you have been
// to one of those places or stood at the stop's signpost (served): nobody sells you a seat to somewhere you cannot name.
export const STOPS = {
  erantel: { name: 'E-Rantel, north gate', x: 750, z: 597, sign: [752, 595], bench: [752, 597] },
  waystation: { name: 'the Roadside Waystation', x: 612, z: 577, sign: [609, 577], bench: [609, 579] },
  carne: { name: 'Carne Village', x: 471, z: 472, sign: [475, 471], bench: [475, 473] }, // inside the south gate
  hollin: { name: 'Hollin Hamlet', x: 336, z: 448, sign: [338, 450], bench: [338, 452] },
  // the ends of the branch lines
  proving: { name: 'the Proving Ground', x: 611, z: 701, sign: [611, 704], bench: [612, 706], places: ['proving'] }, // on the West Road, a few paces from the arena's lane
  crypt: { name: 'the Sunken Crypt', x: 901, z: 892, sign: [903, 890], bench: [899, 889], places: ['crypt', 'katze'] }, // the end of the Katze track, by the crypt's north gate
  mine: { name: 'the Old Iron Mine', x: 540, z: 114, sign: [543, 111], bench: [543, 113], places: ['mine'] },
  foothills: { name: 'the Azerlisia Foothills', x: 685, z: 68, sign: [688, 69], bench: [686, 71], places: ['mountains'] }, // the end of the mountain trail
  lake: { name: 'the Great Lake, by Green Claw', x: 263, z: 205, sign: [267, 204], bench: [267, 206], places: ['greenclaw', 'lake', 'smallfang', 'razortail', 'redeye', 'dragontusk'] },
  hideout: { name: 'the Hillside trail', x: 867, z: 346, sign: [869, 345], bench: [865, 345], places: ['hideout'] }, // in the Eastern Hills, at the mouth of the cave
};
export const ORDER = ['erantel', 'waystation', 'carne', 'hollin'];
export const DEPARTS = [7, 9, 11, 13, 15, 17]; // from each end of the line
export const BRANCH_DEPARTS = [8, 11, 14, 17]; // the branch coaches: from each end, every three hours
export const SPEED = 1100; // blocks an hour on the road, about a running pace: the coach never stops to rest
export const PER_BLOCK = 1 / 25; // copper a pace, a head
export const ROB_TAKE = 0.25; // otherwise the robbers take this share of your purse
export const GUARD = 'guard', GUARD_LVL = 7; // the coach's guard, a hired man-at-arms on the bench beside the driver
export const HORSE_REACH = 40; // your horse comes along, tied behind, if you ride it to the stop or it is tied up this near

// Through E-Rantel: in at the north gate and down the avenue (world/structures.js ER: the cross of avenues through the
// gates of all three walls), out by the west or the south gate. No robbers inside the walls (game.js coachRide).
const N_GATE = [[748, 598], [745, 606]], CENTRE = [745, 700];
// The lines. Each runs both ways between its two ends, calling at the stops between; you change coaches where two meet.
// risk scales the robbers (the Katze track has the dead as well, and the hills worse than robbers).
const LINE_DEFS = {
  post: { name: 'the Borderland Post', stops: ORDER, route: ROUTE, departs: DEPARTS, risk: 1 },
  west: { name: 'the West Gate coach', stops: ['erantel', 'proving'], route: [...N_GATE, CENTRE, [627, 700], [623, 700], [611, 701]], departs: BRANCH_DEPARTS, risk: 0 }, // in sight of the West Gate's towers all the way
  south: { name: 'the Katze coach', stops: ['erantel', 'crypt'], route: [...N_GATE, CENTRE, [745, 794], ...road('south').slice(0, 2), [716, 872], [800, 890], [890, 892], [901, 892]], departs: BRANCH_DEPARTS, risk: 2 },
  hills: { name: 'the Hill coach', stops: ['erantel', 'hideout'], route: [[750, 597], ...road('hideout_trail').slice(0, -1), [867, 346]], departs: BRANCH_DEPARTS, risk: 1.5 },
  mine: { name: 'the Mine coach', stops: ['carne', 'mine'], route: [[471, 472], [470, 476], ...road('mine_trail').slice(0, -1), [540, 114]], departs: BRANCH_DEPARTS, risk: 1 },
  foothills: { name: 'the Mountain coach', stops: ['carne', 'foothills'], route: [[471, 472], [470, 476], ...road('mine_trail').slice(0, 4), ...road('mountain_trail').slice(1, -1), [685, 68]], departs: BRANCH_DEPARTS, risk: 1.5 },
  lake: { name: 'the Lake coach', stops: ['hollin', 'lake'], route: [[336, 448], ...road('greenclaw_trail').slice(0, -1), [263, 205]], departs: BRANCH_DEPARTS, risk: 1 },
};
function cumOf(route) {
  const c = [0];
  for (let i = 1; i < route.length; i++) c.push(c[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  return c;
}
function alongOn(L, x, z) { // the distance along a line of the point nearest (x, z)
  let best = 0, bd = 1e9;
  for (let i = 1; i < L.route.length; i++) {
    const [ax, az] = L.route[i - 1], [bx, bz] = L.route[i], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len)));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bd) { bd = d; best = L.cum[i - 1] + len * t; }
  }
  return best;
}
// A point on a line, a distance s along it.
export function linePoint(L, s) {
  const R = L.route, C = L.cum;
  s = Math.max(0, Math.min(L.length, s));
  for (let i = 1; i < R.length; i++) if (C[i] >= s) {
    const t = (s - C[i - 1]) / (C[i] - C[i - 1] || 1);
    return { x: R[i - 1][0] + (R[i][0] - R[i - 1][0]) * t, z: R[i - 1][1] + (R[i][1] - R[i - 1][1]) * t };
  }
  return { x: R[R.length - 1][0], z: R[R.length - 1][1] };
}
export const LINES = {};
for (const [id, d] of Object.entries(LINE_DEFS)) {
  const L = LINES[id] = { id, ...d, cum: cumOf(d.route) };
  L.length = L.cum[L.cum.length - 1];
  L.at = Object.fromEntries(d.stops.map((s) => [s, alongOn(L, STOPS[s].x, STOPS[s].z)]));
}
// The line a stop belongs to (its coach stands there on that line): the Post's for its own stops, the branch's for its end.
export const homeLine = (stop) => Object.values(LINES).find((L) => L.stops.includes(stop));
export const linesAt = (stop) => Object.values(LINES).filter((L) => L.stops.includes(stop));
const lineOf = (a, b) => Object.values(LINES).find((L) => L.stops.includes(a) && L.stops.includes(b));
// Can you book a seat to this stop? The Post's own always; a branch's end once you know the place.
export function served(S, id) {
  const s = STOPS[id];
  if (!s) return false;
  if (!s.places) return true;
  return s.places.some((p) => S?.visited?.[p]) || !!S?.coachKnown?.[id];
}

// The Post's own line (E-Rantel → Hollin): the distance along it, and a point on it.
export const LENGTH = LINES.post.length;
export const AT = LINES.post.at;
export function pointAt(s) { return linePoint(LINES.post, s); }
// Hours on the road and the fare between two stops on one line.
export function hours(from, to) { const L = lineOf(from, to); return L ? Math.abs(L.at[to] - L.at[from]) / SPEED : 0; }
export function fare(from, to, heads = 1) { const L = lineOf(from, to); return L ? Math.max(4, Math.round(Math.abs(L.at[to] - L.at[from]) * PER_BLOCK)) * heads : 0; }
function legRisk(L, dist) { return Math.min(0.08, 0.02 + dist / 500 * 0.03) * L.risk; }

// The next coach on one line from one of its stops to another, at or after `now`. A coach leaves each end of the line at
// each of its hours and calls at each stop the time it takes to get there.
export function nextOnLine(L, from, to, now) {
  const i = L.stops.indexOf(from), j = L.stops.indexOf(to);
  if (i < 0 || j < 0 || i === j) return null;
  const fwd = j > i, start = fwd ? L.stops[0] : L.stops[L.stops.length - 1];
  const offset = Math.abs(L.at[from] - L.at[start]) / SPEED * HOUR;
  const day0 = Math.floor(now / DAY) * DAY;
  let depart = null;
  for (let d = 0; d < 3 && depart == null; d++) for (const h of L.departs) {
    const t = day0 + d * DAY + h * HOUR + offset;
    if (t >= now - 60) { depart = Math.max(t, now); break; }
  }
  const dist = Math.abs(L.at[to] - L.at[from]);
  return { line: L.id, from, to, fwd, depart, arrive: depart + dist / SPEED * HOUR, dist, fare: Math.max(4, Math.round(dist * PER_BLOCK)), risk: legRisk(L, dist) };
}
// The quickest way by coach from one stop to another, at or after `now`: { depart, arrive, fare, risk, west, dist, legs,
// change }. Where no one coach runs all the way you change at the stop where two lines meet (E-Rantel, Carne, Hollin):
// `legs` are the rides in turn, `change` the stops you change at. fare is for `heads` people.
export function nextCoach(from, to, now, heads = 1) {
  if (from === to || !STOPS[from] || !STOPS[to]) return null;
  // earliest arrival at each stop (a coach that leaves later never arrives sooner, so the first found is the best)
  const best = { [from]: { t: now, legs: [] } }, done = new Set();
  for (;;) {
    let cur = null;
    for (const [id, b] of Object.entries(best)) if (!done.has(id) && (cur == null || b.t < best[cur].t)) cur = id;
    if (cur == null || cur === to) break;
    done.add(cur);
    const here = best[cur], prev = here.legs[here.legs.length - 1];
    for (const L of linesAt(cur)) {
      if (prev && prev.line === L.id) continue; // staying aboard is the same ride, found from where you got on
      for (const nx of L.stops) {
        if (nx === cur || done.has(nx)) continue;
        const leg = nextOnLine(L, cur, nx, here.t), b = best[nx];
        if (!b || leg.arrive < b.t - 30 || (leg.arrive <= b.t + 30 && here.legs.length + 1 < b.legs.length)) best[nx] = { t: leg.arrive, legs: [...here.legs, leg] };
      }
    }
  }
  const B = best[to];
  if (!B) return null;
  const legs = B.legs, first = legs[0];
  return {
    depart: first.depart, arrive: B.t, legs, change: legs.slice(1).map((l) => l.from),
    fare: legs.reduce((a, l) => a + l.fare, 0) * heads,
    risk: 1 - legs.reduce((a, l) => a * (1 - l.risk), 1),
    dist: legs.reduce((a, l) => a + l.dist, 0),
    west: first.line === 'post' ? first.fwd : undefined,
  };
}
// The departures from a stop each way along each line through it: [{ line, toward, times }] (clock hours).
export function timetable(stop) {
  const out = [];
  for (const L of linesAt(stop)) for (const fwd of [true, false]) {
    const start = fwd ? L.stops[0] : L.stops[L.stops.length - 1], end = fwd ? L.stops[L.stops.length - 1] : L.stops[0];
    if (stop === end) continue;
    const off = Math.abs(L.at[stop] - L.at[start]) / SPEED;
    out.push({ line: L.id, toward: end, times: L.departs.map((h) => h + off) });
  }
  return out;
}
// The clock hours coaches call at a stop, both ways along every line through it, in order (an arrival at the end of a
// line is a call).
export function calls(stop) {
  return linesAt(stop).flatMap((L) => [L.stops[0], L.stops[L.stops.length - 1]].flatMap((start) => L.departs.map((h) => h + Math.abs(L.at[stop] - L.at[start]) / SPEED))).sort((a, b) => a - b);
}
// The Post keeps a coach standing at each stop through its day, from half an hour before the first call there until half
// an hour after the last: the one you came in on waits where it set you down, and you can board it to go on or back.
// After dark the coaches are put up for the night and the stops stand empty (the signpost still gives the times).
export const STAND_MARGIN = 0.5;
export function standing(stop, now) {
  const c = calls(stop), h = (((now % DAY) + DAY) % DAY) / HOUR;
  return h >= c[0] - STAND_MARGIN && h <= c[c.length - 1] + STAND_MARGIN;
}
// Where it stands: on the road a few paces short of the stop, facing back the way it came (at E-Rantel, the start of the
// lines, a few paces past it), clear of the Waystation's and Carne's houses, so whoever it sets down stands just behind it.
export function standAt(stop) {
  const L = homeLine(stop), dir = L.stops[0] === stop ? 1 : -1, s = L.at[stop] + dir * 3.6, p = linePoint(L, s), q = linePoint(L, s + dir * 2);
  return { x: p.x, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
}
// A point a fraction of the way along one ride, and the way the coach faces there: { x, z, yaw }.
export function legPoint(leg, frac) {
  const L = LINES[leg.line], a = L.at[leg.from], b = L.at[leg.to], dir = Math.sign(b - a), s = a + (b - a) * frac;
  const p = linePoint(L, s), q = linePoint(L, s + dir * 4);
  return { x: p.x, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
}
// Which stop is this, if you stand within reach of its signpost or bench?
export function stopAt(x, z, reach = 5) {
  for (const [id, s] of Object.entries(STOPS)) if (Math.hypot(s.x - x, s.z - z) <= reach || Math.hypot(s.sign[0] - x, s.sign[1] - z) <= reach) return id;
  return null;
}
