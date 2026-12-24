// The mentors as people of the world (docs/CLASS_PLAN.md "Mentors"; who they are: data/mentors.js; what they teach and
// what they ask: sim/mentors.js). Here: their records among the NPCs, and how they spend their days. Nothing at all
// while the class overhaul is off.
import { MENTORS } from '../data/mentors.js';
import { MENTOR_SPOTS } from '../data/mentorspots.js';
import { PLACES } from '../world/geo.js';
import { OVERHAUL } from '../data/overhaul.js';
import { hashStr } from '../core/math.js';

export const npcIdOf = (id) => MENTORS[id]?.npc || 'm_' + id;
// Which classes someone teaches: { npc id: [class id] } (Tia and Tina teach the same one between them).
export const TEACHES = {};
for (const m of Object.values(MENTORS)) (TEACHES[npcIdOf(m.id)] ||= []).push(m.id);
TEACHES.tia ||= ['ja_ninja'];
export const teaches = (n) => (OVERHAUL && n && !n.guildNPC?.made ? (n.mentor ? [n.mentor] : TEACHES[n.id]) || null : null);

// Where a ground in the borderlands belongs: the town or the wild it lies in.
function placeOfSpot(x, z) {
  const E = PLACES.erantel;
  if (Math.hypot((x - E.x) / 1.15, z - E.z) < 118) return 'erantel';
  let best = 'erantel', d = Infinity;
  for (const [k, p] of Object.entries(PLACES)) if (p.kind !== 'edge' && k !== 'nazarick' && k !== 'erantel') { const e = Math.hypot(p.x - x, p.z - z) - (p.r || 0); if (e < d) { d = e; best = k; } }
  return best;
}
export function mentorPlace(id) {
  const m = MENTORS[id], at = MENTOR_SPOTS[id];
  if (m.map !== 'land') return m.map;
  return at ? placeOfSpot(at[0], at[1]) : 'erantel';
}
// Their records, for the map they live on (sim/npcs.js buildRoster, sim/cityfolk.js buildCityRoster). Someone of the
// story is there already and only teaches; three of them have a record of their own from here (mine).
const STORY = {
  fluder: { sex: 'm', race: 'human', preset: 'fluder', title: 'Court Wizard of the Empire', lvl: 45, canon: true, unique: true, day: 'scholar',
    bio: 'The Empire\'s greatest mage, more than two hundred years old, with a beard to match and a study full of books he has read. (At court he stands beside the Emperor\'s throne.)' },
  rigrit: { sex: 'f', race: 'human', preset: 'rigrit', title: 'Necromancer', lvl: 68, canon: true, unique: true, day: 'odd',
    bio: 'An old woman with a staff and a bad knee, camped among graves nobody else visits. She was one of the Thirteen Heroes, two hundred years ago, and does not see why that should stop her having breakfast.' },
  platinum: { sex: 'm', race: 'automaton', preset: 'riku_aganeia', title: 'Platinum Dragon Lord', lvl: 88, canon: true, unique: true, day: 'odd',
    bio: 'A suit of platinum armour with nobody inside. The Platinum Dragon Lord moves it from far away, and is as polite in it as he would be in person, and a good deal smaller.' },
};
export function mentorFolk(map) {
  if (!OVERHAUL) return [];
  const out = [];
  for (const m of Object.values(MENTORS)) {
    if (m.map !== map || (m.npc && !m.mine)) continue; // (Brain, Sebas, Remedios and Neia: sim/mentorhomes.js)
    const s = STORY[m.npc] || {}, place = mentorPlace(m.id);
    out.push({
      id: npcIdOf(m.id), name: m.name, sex: s.sex || m.sex, race: s.race || m.race, role: 'mentor', title: s.title || m.title, place, ...(map !== 'land' ? { city: map } : {}), home: null,
      sched: 'mentor', mday: s.day || m.day, mentor: m.id, town: place === 'erantel' || map !== 'land', look: m.look || {}, lvl: s.lvl || m.lvl || 30, late: true,
      ...(s.preset ? { preset: s.preset, canon: true, unique: true, bio: s.bio } : {}),
    });
  }
  return out;
}

// ---------------- Their days ----------------
// Each: [until this hour, act, where]. Where: stand, sit, train or bed on their own ground; inn, market or out (gone
// about their own business, and not to be found).
const DAYS = {
  early: [[5, 'sleep', 'bed'], [6, 'home', 'sit'], [9.5, 'train', 'train'], [12.5, 'work', 'stand'], [13.5, 'home', 'sit'], [18, 'train', 'train'], [20.5, 'tavern', 'inn'], [21.5, 'home', 'sit'], [24, 'sleep', 'bed']],
  drill: [[5.5, 'sleep', 'bed'], [6.5, 'home', 'sit'], [12, 'train', 'train'], [13, 'home', 'sit'], [18.5, 'work', 'stand'], [21, 'tavern', 'inn'], [22, 'home', 'sit'], [24, 'sleep', 'bed']],
  late: [[1.5, 'work', 'stand'], [9.5, 'sleep', 'bed'], [11, 'home', 'sit'], [14, 'wander', 'market'], [18, 'work', 'stand'], [21, 'tavern', 'inn'], [24, 'work', 'stand']],
  temple: [[4.5, 'sleep', 'bed'], [7, 'pray', 'train'], [12, 'work', 'stand'], [13, 'home', 'sit'], [18, 'work', 'stand'], [20, 'pray', 'train'], [21, 'home', 'sit'], [24, 'sleep', 'bed']],
  scholar: [[7.5, 'sleep', 'bed'], [12, 'home', 'sit'], [15, 'work', 'stand'], [17, 'train', 'train'], [23, 'home', 'sit'], [24, 'sleep', 'bed']],
  evening: [[3, 'tavern', 'inn'], [10.5, 'sleep', 'bed'], [12, 'home', 'sit'], [15, 'wander', 'market'], [18, 'train', 'train'], [22.5, 'work', 'stand'], [24, 'tavern', 'inn']],
  hunter: [[4, 'sleep', 'bed'], [8.5, 'away', 'out'], [12, 'work', 'stand'], [13, 'home', 'sit'], [17, 'train', 'train'], [19, 'away', 'out'], [21, 'home', 'sit'], [24, 'sleep', 'bed']],
  hermit: [[5.5, 'sleep', 'bed'], [8, 'home', 'sit'], [11, 'away', 'out'], [17, 'work', 'stand'], [19, 'train', 'train'], [21, 'home', 'sit'], [24, 'sleep', 'bed']],
  night: [[4.5, 'work', 'stand'], [6, 'home', 'sit'], [13.5, 'sleep', 'bed'], [16, 'home', 'sit'], [19, 'train', 'train'], [24, 'work', 'stand']],
  nightonly: [[4.5, 'work', 'stand'], [19.5, 'away', 'out'], [21, 'home', 'sit'], [24, 'work', 'stand']],
  smith: [[5, 'sleep', 'bed'], [6, 'home', 'sit'], [12, 'work', 'train'], [13, 'home', 'sit'], [18, 'work', 'stand'], [20.5, 'tavern', 'inn'], [21.5, 'home', 'sit'], [24, 'sleep', 'bed']],
  dock: [[4.5, 'sleep', 'bed'], [5.5, 'home', 'sit'], [12, 'work', 'stand'], [13, 'home', 'sit'], [16, 'work', 'stand'], [18.5, 'train', 'train'], [22, 'tavern', 'inn'], [24, 'sleep', 'bed']],
  shop: [[6.5, 'sleep', 'bed'], [8, 'home', 'sit'], [18, 'work', 'stand'], [20, 'home', 'sit'], [22, 'train', 'train'], [24, 'sleep', 'bed']],
  // up on his hill, and down in the cave with the company that hires him (sim/mentorhomes.js: Brain Unglaus)
  hill: [[5.5, 'away', 'out'], [7, 'home', 'sit'], [12, 'train', 'train'], [16, 'away', 'out'], [18, 'work', 'stand'], [21, 'train', 'train'], [22, 'home', 'sit'], [24, 'away', 'out']],
  odd: [[3, 'home', 'sit'], [7, 'work', 'stand'], [10, 'train', 'train'], [15, 'home', 'sit'], [19, 'work', 'stand'], [22, 'train', 'train'], [24, 'home', 'sit']],
};
// Days kept in somebody's house (n.house), by the places of the house itself: a guest who does not go out, the same man
// once he does, and a butler who has never been seen to sleep.
const HOUSE = {
  broken: [[3, 'home', 'home'], [9, 'sleep', 'bed'], [17, 'home', 'home'], [18.5, 'work', 'work'], [24, 'home', 'home']],
  lodger: [[4, 'sleep', 'bed'], [8, 'train', 'work'], [9, 'home', 'home'], [12, 'work', 'work'], [14, 'wander', 'market'], [18, 'train', 'work'], [20.5, 'home', 'home'], [22, 'tavern', 'tavern'], [24, 'sleep', 'bed']],
  butler: [[6, 'home', 'home'], [9, 'work', 'work'], [11.5, 'wander', 'market'], [16, 'home', 'home'], [18, 'work', 'work'], [20, 'wander', 'market'], [24, 'home', 'home']],
};
export const DAY_NAMES = Object.keys(DAYS);
// Once in a while the day goes otherwise: a market, a friend, a walk to clear the head. From mid morning to four.
const OFF = [9.5, 16];
export const dayOff = (n, day) => (hashStr(n.id) + day) % 9 === 4 && !['nightonly', 'night', 'odd'].includes(n.mday);
export function mentorRoutine(n, h, day) {
  if (n.lodging) return h < 7 || h >= 22.5 ? { act: 'sleep', anchor: 'bed' } : h < 12 ? { act: 'home', anchor: 'home' } : h < 18 ? { act: 'wander', anchor: 'market' } : { act: 'tavern', anchor: 'home' }; // driven out of their city, at an inn
  if (n.house) { const [, act, anchor] = HOUSE[n.mday].find(([u]) => h < u); return { act: act === 'train' ? 'work' : act, anchor, train: act === 'train' }; }
  if (dayOff(n, day) && h >= OFF[0] && h < OFF[1]) return n.town ? { act: 'wander', anchor: 'market' } : { act: 'away', anchor: null };
  const [, act, where] = (DAYS[n.mday] || DAYS.early).find(([u]) => h < u) || DAYS.early[0];
  if (where === 'out') return { act: 'away', anchor: null };
  if (where === 'inn') return n.town ? { act: 'tavern', anchor: 'tavern' } : { act: 'home', anchor: 'g_sit' };
  if (where === 'market') return n.town ? { act: 'wander', anchor: 'market' } : { act: 'home', anchor: 'g_sit' };
  return { act: act === 'train' ? 'work' : act, anchor: 'g_' + where, train: act === 'train' };
}
// When they are at home on their own ground and awake, in words: "from half past five until six in the evening".
export function hoursHome(n) {
  const on = [];
  for (let k = 0; k < 48; k++) { const r = mentorRoutine({ ...n, id: n.id }, k / 2, 4 - (hashStr(n.id) % 9) + 1); on.push((n.house ? r.anchor === 'home' || r.anchor === 'work' : !!r.anchor?.startsWith('g_')) && r.act !== 'sleep'); }
  if (on.every(Boolean)) return 'at any hour';
  const spans = [];
  for (let k = 0; k < 48; k++) if (on[k] && !on[(k + 47) % 48]) { let e = k; while (on[e % 48]) e++; spans.push([k / 2, (e % 48) / 2, e - k]); }
  const f = (h) => `${Math.floor(h) % 12 || 12}${h % 1 ? ':30' : ''} ${h % 24 < 12 ? 'am' : 'pm'}`;
  return spans.sort((a, b) => b[2] - a[2]).slice(0, 2).sort((a, b) => a[0] - b[0]).map(([a, b]) => `${f(a)} to ${f(b)}`).join(' and ');
}
