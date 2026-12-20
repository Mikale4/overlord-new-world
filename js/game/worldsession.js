import { whole, applyWhole } from './coopsync.js';
import { keptOf, mergeKept, goneOf, mergeGone } from './coopkeep.js';

// Only the fields shared over the multiplayer link travel to the world store.
export function checkpoint(S, edits = S.edits) {
  const { founder, members, code } = S.coop;
  // (and the members' kept characters, for whichever device they come back on: game/coopkeep.js)
  const chars = keptOf(S), gone = goneOf(S);
  return { founder, members: structuredClone(members), code, time: S.t, share: whole(S, edits), ...(chars ? { chars } : {}), ...(gone ? { gone } : {}) };
}

export function restoreCheckpoint(S, data) {
  if (S.coop.founder !== data.founder) throw new Error('World creator mismatch.');
  applyWhole(S, data.share);
  Object.assign(S.coop, { code: data.code, members: data.members, persistent: true });
  mergeGone(S, data.gone); // (characters deleted from the world: game/coopkeep.js)
  mergeKept(S, data.chars);
  S.t = data.time;
  S.lastHour = Math.floor(S.t / 3600) % 24;
  S.lastDay = Math.floor(S.t / 86400);
}

export async function claimWorld(g, S, edits) {
  const backend = g.cloud?.backend, w = S.coop;
  if (backend?.kind !== 'relay' || !g.cloud.account || !w.founder.startsWith('a:')) {
    if (w.persistent) throw new Error('Sign in to the save service to resume this shared world.');
    return null;
  }
  const send = command => backend.req('POST', '/worlds/' + w.id, command, { timeout: 12000 });
  let result;
  try {
    result = await send({ op:'claim', snapshot: w.persistent ? undefined : checkpoint(S, edits) });
  } catch (e) {
    // Older installations lack the shared-world endpoint. Never downgrade a migrated save.
    if (e.status === 404 && !w.persistent) return null;
    throw e;
  }
  if (result.active) return result;
  if (result.snapshot) restoreCheckpoint(S, result.snapshot);
  w.persistent = true;
  let rev = result.rev, queue = Promise.resolve(), closing = false;
  const write = (op, snapshot) => {
    if (closing) return queue;
    closing = op !== 'save';
    queue = queue.catch(() => {}).then(async () => {
      const r = await send({ op, lease: result.lease, rev, snapshot });
      rev = r.rev;
    });
    return queue;
  };
  return {
    snapshot: result.snapshot || null, // (the checkpoint it resumed from: game/worldindex.js resumeElsewhere)
    save: snapshot => write('save', snapshot),
    finish: snapshot => write('finish', snapshot),
    release: () => write('release'),
    // (game/coop.js keepSaving) After a save the server turned down (the hold on the world ran out: a tab in the
    // background, a phone asleep) or whose answer never came: hold the world again without loading its checkpoint,
    // when that checkpoint is still this session's own. `landed` holds the times of the saves that may have reached
    // it though no answer came back. 'ok': saving goes on; 'busy': a hold still runs (this session's own lapses within
    // 45 seconds); 'taken': someone else saved the world since, and this session must not write over it.
    renew: landed => {
      if (closing) return Promise.resolve('closed');
      queue = queue.catch(() => {}).then(async () => {
        const r = await send({ op: 'claim' });
        if (r.active) return 'busy';
        if (r.rev !== rev && !(r.rev === rev + 1 && landed?.has(r.snapshot?.time))) {
          await send({ op: 'release', lease: r.lease, rev: r.rev }).catch(() => {});
          return 'taken';
        }
        result.lease = r.lease;
        rev = r.rev;
        return 'ok';
      });
      return queue;
    },
  };
}
