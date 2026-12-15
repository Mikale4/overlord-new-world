import { whole, applyWhole } from './coopsync.js';

export const member = (w, key) => !!key && !!w?.founder &&
  (w.founder === key || !!w.members?.some(m => m.key === key));

// Only compare slots for this exact world. Legacy slots could be stale forks
// saved recently. After migration use save order so voted rewinds survive.
export function resumeWorld(S, key, storage, read) {
  const w = S?.coop;
  if (!member(w, key)) return S;
  const suffix = '_coop_' + w.id + '_meta';
  let best;
  for (let i = 0; i < storage.length; i++) {
    const path = storage.key(i);
    if (!path?.startsWith('overlord_nw_') || !path.endsWith(suffix)) continue;
    const meta = read(path);
    if (meta?.coop?.id !== w.id) continue;
    const rank = meta.coop.shared ? meta.real : meta.t;
    if (best && (best.shared && !meta.coop.shared ||
        best.shared === !!meta.coop.shared && best.rank >= rank)) continue;
    const other = read(path.slice(0, -5));
    if (other?.coop?.founder !== w.founder || other.coop.id !== w.id || !Number.isFinite(other.t)) continue;
    best = { other, shared: !!meta.coop.shared, rank };
  }
  if (!best) return S;
  const {other} = best;
  if (!member(other.coop, key)) return null;
  applyWhole(S, whole(other, other.edits));
  S.coop.members = other.coop.members;
  S.coop.code = other.coop.code || w.code;
  S.t = other.t;
  S.lastDay = Math.floor(S.t / 86400);
  S.lastHour = Math.floor(S.t / 3600) % 24;
  if (S.coopBands?.[key]) S.coopMember = { ...S.coopBands[key] };
  else delete S.coopMember;
  return S;
}
