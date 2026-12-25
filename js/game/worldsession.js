import { whole, applyWhole } from './coopsync.js';
import { keptOf, mergeKept, goneOf, mergeGone } from './coopkeep.js';
import * as LS from './localsave.js';
import { takeWorld, keepPeople } from './coopoff.js';

// This browser's own mark, made once: a checkpoint carries the mark of the browser that wrote it (by), so a device
// coming back can tell whether anyone else has saved the world since it did (standing).
const DEV_KEY = 'overlord_nw_coop_dev';
export function deviceMark() {
  try {
    let d = LS.get(DEV_KEY);
    if (!d) LS.set(DEV_KEY, d = Date.now().toString(36) + Math.floor(Math.random() * 1e9).toString(36));
    return LS.get(DEV_KEY) === d ? d : '';
  } catch { return ''; }
}

// Only the fields shared over the multiplayer link travel to the world store.
export function checkpoint(S, edits = S.edits) {
  const { founder, members, code } = S.coop;
  // (and the members' kept characters, for whichever device they come back on: game/coopkeep.js)
  const chars = keptOf(S), gone = goneOf(S);
  return { founder, members: structuredClone(members), code, time: S.t, real: Date.now(), share: whole(S, edits), ...(chars ? { chars } : {}), ...(gone ? { gone } : {}) };
}

export function restoreCheckpoint(S, data) {
  if (S.coop.founder !== data.founder) throw new Error('World creator mismatch.');
  applyWhole(S, data.share);
  Object.assign(S.coop, { code: data.code, members: data.members, persistent: true });
  mergeGone(S, data.gone); // (characters deleted from the world: game/coopkeep.js)
  mergeKept(S, data.chars);
  delete S.coop.off; // (whatever this copy had that the server had not is gone with it)
  S.t = data.time;
  S.lastHour = Math.floor(S.t / 3600) % 24;
  S.lastDay = Math.floor(S.t / 86400);
}
// The other way about: this device's copy stays as it is, to go up in place of the checkpoint. Taken from the
// checkpoint: the other members' characters it keeps (each the newer of the two) and the deletions; and, when someone
// else wrote it (theirs), who the members are now.
export function keepCopy(S, data, theirs = false) {
  if (S.coop.founder !== data.founder) throw new Error('World creator mismatch.');
  Object.assign(S.coop, { code: data.code, persistent: true, ...(theirs ? { members: data.members } : {}) });
  mergeGone(S, data.gone);
  mergeKept(S, data.chars);
}

// This device's copy of a world (S, last saved here at `real`; Infinity: it is being played) against the server's
// checkpoint (docs/ONLINE.md "Play offline"):
//   'ours'    this browser wrote that checkpoint, and has played on since: the copy goes up, nothing is laid over it;
//   'ask'     someone else has saved the world since this copy was last on the server, and it holds progress the
//             server has not (S.coop.off: played with no connection): its founder chooses which of the two to keep;
//   'theirs'  the checkpoint is the newest there is.
// (A checkpoint from before they were marked: this copy's, when the clock has not moved past where offline play began.)
export function standing(S, data, me, real = 0) {
  const off = S.coop.off, by = data.by;
  const own = !!me.dev && (by ? by.key === me.key && by.dev === me.dev : !!off && data.time <= off.t + 60);
  if (own) return !by || real > (data.real || 0) ? 'ours' : 'theirs';
  return off && S.coop.founder === me.key ? 'ask' : 'theirs';
}

// real, live: when this device last saved S, or that it is the game being played. choice: { rev, keep }: the answer to
// an 'ask' about the checkpoint of that revision. Resolves with:
//   null                       no server keeps this world (a local one);
//   { active, code }           someone has it open;
//   { ask, rev, time, real, by } the founder must choose (standing); nothing is held or changed;
//   a session                  the world is this game's to play. `ours`: S was left as it was.
export async function claimWorld(g, S, edits, { real = 0, live = false, choice = null } = {}) {
  const backend = g.cloud?.backend, w = S.coop;
  if (backend?.kind !== 'relay' || !g.cloud.account || !w.founder.startsWith('a:')) {
    if (w.persistent) throw new Error('Sign in to the save service to resume this shared world.');
    return null;
  }
  const send = command => backend.req('POST', '/worlds/' + w.id, command, { timeout: 12000 });
  const who = g.coop?.me?.(), me = { key: who?.key, name: who?.name, dev: deviceMark() };
  // (whose hand a checkpoint is in: one only edited, game/worldindex.js deleteChars, keeps the hand it had)
  const signed = cp => cp && (cp.by ? cp : { ...cp, by: me });
  let result;
  try {
    result = await send({ op:'claim', snapshot: w.persistent ? undefined : signed(checkpoint(S, edits)) });
  } catch (e) {
    // Older installations lack the shared-world endpoint. Never downgrade a migrated save.
    if (e.status === 404 && !w.persistent) return null;
    throw e;
  }
  if (result.active) return result;
  const data = result.snapshot || null;
  let ours = false, lost = [];
  if (data) {
    const st = standing(S, data, me, live ? Infinity : real), said = st === 'ask' && choice?.rev === result.rev;
    if ((st === 'ask' && !said) || (live && st === 'theirs')) {
      await send({ op: 'release', lease: result.lease, rev: result.rev }).catch(() => {});
      return { ask: true, rev: result.rev, time: data.time, real: data.real || 0, by: data.by || null };
    }
    ours = st === 'ours' || (said && choice.keep);
    if (ours) { if (st === 'ask') keepPeople(S, data.share, S.coop.off); keepCopy(S, data, st === 'ask'); }
    else lost = takeWorld(S, () => restoreCheckpoint(S, data));
  }
  w.persistent = true;
  let rev = result.rev, queue = Promise.resolve(), closing = false;
  const write = (op, snapshot) => {
    if (closing) return queue;
    closing = op !== 'save';
    queue = queue.catch(() => {}).then(async () => {
      const r = await send({ op, lease: result.lease, rev, snapshot: signed(snapshot) });
      rev = r.rev;
    });
    return queue;
  };
  return {
    snapshot: data, // (the checkpoint it resumed from: game/worldindex.js resumeElsewhere)
    ours,
    lost, // (names of people of yours another player took on while you were offline: game/coopoff.js)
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
