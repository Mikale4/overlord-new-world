import { applyWhole, NPC_OWN, NPC_FRESH } from './coopsync.js';
// Two versions of one world, after its founder played it with no connection while someone else played it online
// (docs/ONLINE.md "Play offline"; worldsession.js claimWorld). Whichever is kept, the people who serve a player go on
// serving them: a recruit is never both in a party and out in the world, nor lost to both.
//
// S.coop.off, the mark of a copy that holds progress the server has not: { at, t, solo, mine }. mine: who served you
// when it began. Someone the other version has in service who is not on that list was taken on by another player since.

const held = (n) => !!n && n.alive !== false && !!(n.inParty || n.guildNPC || n.lairNPC);
export const servants = (S) => [...new Set([...(S.party || []), ...(S.guild?.members || []), ...Object.keys(S.lair?.m || {})])];

// The version someone else saved, laid over your copy by lay(). Your people come along as they are with you: those
// you took on offline too, and one you let go or lost stays so. Someone another player has taken on meanwhile is
// theirs. Returns the names of those you lost to another player.
export function takeWorld(S, lay) {
  const off = S.coop?.off;
  if (!off) { lay(); return []; }
  const was = structuredClone(S.npcs || {}), flags = { ...S.flags }, before = S.t;
  lay();
  const mine = new Set(off.mine || []), serve = new Set(servants(S)), gone = [];
  const yours = (id, n) => serve.has(id) || mine.has(id) || ((n.romance || 0) >= 3 && !((S.npcs[id]?.romance || 0) >= 3))
    || (!S.npcs[id] && !n.canon && (n.role === 'tenant' || n.role === 'child'));
  for (const [id, n] of Object.entries(was)) {
    if (!yours(id, n)) continue;
    const t = S.npcs[id];
    if (held(t) && !mine.has(id)) {
      if (serve.has(id)) { gone.push(S.companions?.[id]?.name || n.name || id); lose(S, id); }
      continue;
    }
    S.npcs[id] = n;
    if (n.story && flags[n.story + '.joined'] != null) S.flags[n.story + '.joined'] = flags[n.story + '.joined'];
  }
  // (the clock may stand earlier now: the events after it are still to come, and are asked about again)
  if (S.t < before) {
    for (const had of [S.eventAsked, S.eventSkip]) for (const [id, t] of Object.entries(had || {})) if (!(t < S.t)) delete had[id];
    for (const id of Object.keys(S.eventJoin || {})) delete S.eventJoin[id];
  }
  return gone;
}

// Your copy kept, in place of the version someone else saved (share): whoever they took on stays with them, unless
// you took the same one on yourself.
export function keepPeople(S, share, off) {
  const T = { npcs: {}, flags: {} }, mine = new Set(off?.mine || []), serve = new Set(servants(S));
  applyWhole(T, structuredClone(share));
  for (const [id, t] of Object.entries(T.npcs)) {
    if (!held(t) || mine.has(id) || serve.has(id)) continue;
    const own = { ...NPC_FRESH() };
    for (const k of NPC_OWN) if (S.npcs[id]?.[k] !== undefined) own[k] = S.npcs[id][k];
    S.npcs[id] = { ...t, ...own, id };
    if (t.story && T.flags[t.story + '.joined'] != null) S.flags[t.story + '.joined'] = T.flags[t.story + '.joined'];
  }
}

function lose(S, id) {
  S.party = (S.party || []).filter((x) => x !== id);
  if (S.guild?.members) S.guild.members = S.guild.members.filter((x) => x !== id);
  if (S.lair?.m) delete S.lair.m[id];
  if (S.lair?.ranks) delete S.lair.ranks[id];
  if (S.hires) delete S.hires[id];
  if (S.companions) delete S.companions[id];
}
