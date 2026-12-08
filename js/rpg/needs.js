// Necessary: a job that is no one job. Someone set to it does whatever their lair, or your home and guild, needs most
// that day (rpg/lair.js assignNeeds, rpg/creation.js assignNeeds choose it each morning, and again when raiders are
// on the way). Everything that asks what someone is doing asks jobNow, so the work they switched to is real work.
// m: their record in S.made { job, types, now, why }.

// The work they do today: their job, or under Necessary what was chosen for them (null: nothing pressing, so they
// rest, train or take contracts like anyone without a job).
export const jobNow = (m) => (m?.job === 'need' ? m.now || null : m?.job || null);
// Who can be set to it: anyone with two or more kinds of work they can switch between (going with you, and being a
// mount or familiar, are not work of that kind).
export const SWITCHES = (t) => !['fighter', 'mount', 'familiar'].includes(t);
export const canNeed = (m) => (m?.types || []).filter(SWITCHES).length >= 2;
export const NEED_NAME = 'Necessary';
export const NEED_DESC = 'Does whatever is needed most that day: guards when raiders are coming, hunts or farms when food runs short, digs or gathers what the building wants, and so on.';

// Hand out the people set to Necessary among the needs, most pressing first. needs: [{ job, want (how many more:
// Infinity for all who can), why, pick?: (ids) => ids in the order to take them }]; flex: their ids; can(id, job):
// whether they can do it. Returns { id: { now, why } } (anyone left over gets the fallback).
export function share(needs, flex, can, fallback) {
  const left = new Set(flex), got = {};
  for (const n of needs) {
    let want = n.want;
    if (!(want > 0)) continue;
    const ids = [...left].filter((id) => can(id, n.job));
    for (const id of n.pick ? n.pick(ids) : ids) {
      if (want <= 0) break;
      got[id] = { now: n.job, why: n.why };
      left.delete(id);
      want -= n.each ? n.each(id) : 1;
    }
  }
  for (const id of left) got[id] = fallback(id);
  return got;
}
