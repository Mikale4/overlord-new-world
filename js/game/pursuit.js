// The person who spared her owns the rematches. Old worlds have no such key.
export function canPursue(S, key) {
  return !S.coop || !!key && key === (S.clem?.owner || S.coop.founder);
}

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
