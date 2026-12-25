// The person who spared her owns the rematches. Old worlds have no such key.
export function canPursue(S, key) {
  return !S.coop || !!key && key === (S.clem?.owner || S.coop.founder);
}

// (owner's rule) She comes back every day: at some hour of the morning or the afternoon of the day after she was last
// beaten or got away from (she waits outside the walls if you are in a town: game/game.js clementineCheck).
export const nextHunt = (t, r = Math.random()) => (Math.floor(t / 86400) + 1) * 86400 + (6 + Math.floor(r * 12)) * 3600;
// a hunt set by the older, slower rule (up to a day and a quarter between two) is brought forward
export const huntDue = (S) => { if (S.clem.next > nextHunt(S.t, 0.999)) S.clem.next = nextHunt(S.t); return S.t >= S.clem.next; };

export function canRecall(S, key) {
  const f = S?.flags;
  return !!(key && S?.coop?.founder === key && S.clem && !S.clem.owner &&
    S.clem.n >= 3 && f?.['clementine.spared'] && f['clementine.gone'] &&
    !f['clementine.dead'] && !f['clementine.joined'] &&
    (S.guild || (S.lair && !S.lair.lost)));
}

export function recall(S, key) {
  if (!canRecall(S, key)) return false;
  delete S.flags['clementine.gone'];
  S.clem = { owner: key, n: 2, next: S.t + 3600 };
  return true;
}
