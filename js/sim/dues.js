// The day a quest is due, and what happens when that day goes by (#433). Everything with a due date fails when it is
// late: the guild's requests, the Tomb's errands and orders, an army's orders, work against the Tomb. The owner's
// rule: "They should fail. You lose favor with the tomb when you fail their errands."
//
// - A quest is good to the END of the day it is due on; only a race with Hellsing (game/hunter.js) and the days one of
//   the story gives you their time for (game/tombmission.js) are counted to the minute.
// - What is done in time is done: it waits for you to report it, however late you come.
// - A request's days are counted from when you take it, not from when it was pinned up.
// - In a shared world the clock runs on without you: the time you were away is given back.
import { DAY, HOUR, dayOf, fmtDate } from './time.js';

export const toTheMinute = (q) => !!q.hsRace || q.kind === 'mission'; // counted to the minute
export const AWAY = 2 * HOUR; // more of a shared world's time than this between two looks at the log: you were not there
export const ORDER_COST = 12, GUILD_COST = 2, MERIT_COST = 3;

// The moment it runs out (Infinity: it never does)
export const dueEnd = (q) => (!q.deadline ? Infinity : toTheMinute(q) ? q.deadline : (dayOf(q.deadline) + 1) * DAY);
export const daysLeft = (q, t) => dayOf(q.deadline) - dayOf(t); // 0 on the day itself
export const late = (q, t) => t >= dueEnd(q);
// How long there is for it, once it is taken: what the board and the people who offer it say
export const daysFor = (q) => q.days || Math.max(1, Math.round((q.deadline - (q.posted ?? q.accepted ?? q.deadline - 6 * DAY)) / DAY));
export const forText = (q) => { const n = daysFor(q); return `${n} day${n === 1 ? '' : 's'} to do it`; };

// When it is due, in words; ready: it is done, and only has to be reported
export function dueText(q, t, ready = false) {
  if (!q.deadline) return '';
  if (ready && !toTheMinute(q)) return 'done in time';
  const n = daysLeft(q, t);
  if (late(q, t)) return 'late';
  return n <= 0 ? 'due today' : n === 1 ? 'due tomorrow' : `due ${fmtDate(q.deadline)} (${n} days left)`;
}
// What it costs you to let it go by, or to give it up
export function failCost(S, q) {
  if (q.hs || q.kind === 'mission') return ''; // (their own say what they think of it)
  if (q.kind === 'errand') return `−${q.reward?.favor || 2} favour with the Tomb`;
  if (q.naz === 'servant') { const n = (S.naz?.failed || 0) + 1; return `−${ORDER_COST} favour with the Tomb, and the ${['', 'first', 'second', 'last'][Math.min(3, n)]} of the three failed orders you are allowed`; }
  if (q.naz === 'enemy') return '';
  if (q.military) return `−${MERIT_COST} merit`;
  return q.giver === 'guild' ? `−${GUILD_COST} standing with the Adventurers' Guild` : '';
}

// A request taken: its days start now.
export function start(q, t) { if (q.deadline && q.giver === 'guild') q.deadline = t + daysFor(q) * DAY; }

// A save from before anything ran out: whatever is in the log has its days again, from today. Once. Returns those that
// got more time.
export function begin(S) {
  if (S.dues) return [];
  S.dues = 1;
  const out = [];
  for (const q of S.quests || []) if (q.state === 'active' && q.deadline && !toTheMinute(q)) {
    const d = S.t + Math.max(3, daysFor(q)) * DAY;
    if (d > q.deadline) { q.deadline = d; out.push(q); }
  }
  return out;
}
// In a shared world, the time that went by while you were not in it is not counted. Returns the seconds given back.
export function giveBack(S) {
  const gap = S.coop && S.dueSeen != null ? S.t - S.dueSeen : 0;
  S.dueSeen = S.t;
  if (gap <= AWAY) return 0;
  for (const q of S.quests || []) if (q.state === 'active' && q.deadline) {
    q.deadline += gap;
    if (q.kind === 'mission' && S.flags?.['mission.' + q.with]) S.flags['mission.' + q.with] = q.deadline; // (theirs with you: rpg/nazarick.js onMission)
  }
  return gap;
}
// A word the day before, and one on the day: what to say, or null
export function warning(S, q) {
  if (!q.deadline || toTheMinute(q) || late(q, S.t)) return null;
  const n = daysLeft(q, S.t);
  if (n > 1 || (q.dueTold ?? 9) <= n) return null;
  q.dueTold = n;
  const cost = failCost(S, q);
  return `${n ? 'Due tomorrow' : 'Due today'}: "${q.title}". ${n ? 'You have until the end of tomorrow.' : 'It fails at midnight.'}${cost ? ` (${cost} if it fails.)` : ''}`;
}
