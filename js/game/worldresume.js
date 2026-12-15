import { whole, applyWhole } from './coopsync.js';

export const member = (w, key) => !!key && !!w?.founder &&
  (w.founder === key || !!w.members?.some(m => m.key === key));

// Compare game time within the same voted timeline. Saving a stale account
// recently must not cause Day 1 to replace Day 17.
export function resumeWorld(S, key, storage, read) {
  const w = S?.coop;
  if (!member(w, key) || w.persistent) return S;
  const suffix = '_coop_' + w.id + '_meta';
  let best;
  for (let i = 0; i < storage.length; i++) {
    const path = storage.key(i);
    if (!path?.startsWith('overlord_nw_') || !path.endsWith(suffix)) continue;
    const meta = read(path);
    if (meta?.coop?.id !== w.id) continue;
    const other = read(path.slice(0, -5));
    if (other?.coop?.founder !== w.founder || other.coop.id !== w.id || !Number.isFinite(other.t)) continue;
    const epoch = other.coopRewind || 0;
    if (!best || epoch > best.epoch || (epoch === best.epoch &&
        (other.t > best.other.t || (other.t === best.other.t && meta.real > best.real)))) {
      best = { other, epoch, real: meta.real };
    }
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
