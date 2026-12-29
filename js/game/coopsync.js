// What players in a co-op world share, and how it is kept the same in every player's game (game/coop.js).
//
// Every player's game holds a whole save (S), as in solo. Part of it is the world, shared by everyone in it: the
// people of the New World (where they are, who is alive, who joined whom), the story's flags and outcomes, the blocks
// changed, the chests, the markets, the teams. The rest is each player's own: their character, their party and
// followers, their pack and coin, their quests and journal, the guild's request board (each player's game puts up a
// board of its own for its own plate: Game.ownBoard), what they own, and how each person of the world regards *them*
// (a villager can like one player and fear another).
//
// The shared part is compared, piece by piece, with how it was last time it was sent; only the pieces that changed
// travel. The host's copy decides: the host sends what changed in its world to everyone, a guest sends what its
// player changed (a chest emptied, a man killed, a door broken) to the host, who takes it into its world and passes
// it on with its next changes.

// The parts of a save that are the world, and how finely each is compared: 0 as a whole, 1 piece by piece (one
// flag, one chest, one team), 2 field by field (one person's place, another's life).
export const SHARED = {
  npcs: 2, flags: 1, chests: 1, teams: 1, nations: 1, markets: 1, relations: 1, arcsDone: 1, outcomes: 1, cleared: 1,
  locKilled: 1, canonGot: 1, sealedDone: 1, shopStock: 1, cine: 1, rumors: 0, chronicle: 0, clem: 0,
  // what each player owns and has built, as world flags (shops, guild houses, lairs): everyone's world shows them
  coopBuilt: 1,
  // the pouches of coin dropped where players fell (game/coopdeath.js)
  coopPouches: 1,
  // whose game each story event plays out on (game/coopstory.js)
  coopEvents: 1,
  // the clock's speed, as the members voted (game/coopvote.js)
  coopScale: 0, coopRewind: 0,
  // the world's difficulty, chosen when it was made and changed only by a vote (rpg/difficulty.js, game/coopvote.js)
  difficulty: 0,
  // what each member's character does while they are offline, and what it did (game/coopaway.js)
  coopAway: 1,
  coopJobs: 1,
  // who is in which player's guild or lair (game/coopguild.js)
  coopBands: 1,
  // players on the wanted posters, and who has been brought in (game/coopwanted.js)
  coopWanted: 1,
  coopCaught: 1,
};
// How one person of the world regards one player: kept by each player for themself.
export const NPC_OWN = new Set(['aff', 'trust', 'fear', 'met', 'mem', 'haggled', 'discount', 'argued', 'toldRumors', 'sparred', 'chatDay', 'chat', 'gossip', 'views', 'plateShown', 'talk', 'robbed', 'toldMentor']);
export const NPC_FRESH = () => ({ aff: 0, trust: 0, fear: 0, met: false, mem: [] });
// Flags that are a player's own: what they own and have built (the world is built from everyone's: coop.js
// worldFlags), what they have seen and been told, their standing with someone.
const OWN_FLAG = /^(ainz\.|horse\.|awe\.|exposed\.|guild\.|houses\.|lair_|naz\.|nazarick\.(audience|seen|warned)|shop\.|shunned\.|writ\.|katze\.player|hamsuke\.player|kingdom\.deserter|empire\.deserter)|\.(spar_won|seen|watched|decided|stood|met|drink_won|drink_lost|told|asked)$|^(swords|foresight)\.owe$|^(gazef\.(friend|debt)|raid\.joined|workers\.(joined|offer|stood)|sixarms\.joined|berkana\.argued|foresight\.(hired|stopped))$/;
export const ownFlag = (k) => OWN_FLAG.test(k);
// Flags that change how the world is built (rpg/owned.js ownedFlags): everyone's together make the shared world.
export const BUILT_FLAG = /^(shop\.|guild\.|houses\.|lair_[^.]+\.(held|larder|armoury|traps)$)/;

// (between the parts of a path: a character no key in a save has; '|' is in the relations' keys, 'kingdom|empire')
export const SEP = '\u001f';
const js = (v) => (v === undefined ? undefined : JSON.stringify(v));

// The shared part of a save as a flat index: path -> the piece as JSON. edits: the changed blocks of the borderlands
// as [[index, block], ...] (with any 'regrow' entry), given apart because while you walk the borderlands they live in
// the world (world.js edits), not in the save.
export function index(S, edits = S.edits) {
  const out = new Map();
  for (const [k, depth] of Object.entries(SHARED)) {
    const v = S[k];
    if (v == null) continue;
    if (depth === 0 || typeof v !== 'object' || Array.isArray(v)) { out.set(k, js(v)); continue; }
    for (const [sub, w] of Object.entries(v)) {
      if (k === 'flags' && ownFlag(sub)) continue;
      if (depth === 1 || w == null || typeof w !== 'object' || Array.isArray(w)) { out.set(k + SEP + sub, js(w)); continue; }
      out.set(k + SEP + sub, '{}'); // the person is there at all
      for (const [f, x] of Object.entries(w)) if (!NPC_OWN.has(f) && x !== undefined) out.set(k + SEP + sub + SEP + f, js(x));
    }
  }
  for (const e of edits || []) {
    if (e[0] === 'regrow') out.set('regrow', js(e[1]));
    else out.set('edit' + SEP + e[0], js(e[1]));
  }
  return out;
}

// What changed from one index to the next: { set: {path: value}, del: [path] }, or null when nothing did.
export function diff(prev, next) {
  const set = {}, del = [];
  let n = 0;
  for (const [p, s] of next) if (prev.get(p) !== s) { set[p] = JSON.parse(s); n++; }
  for (const p of prev.keys()) if (!next.has(p)) { del.push(p); n++; }
  return n ? { set, del } : null;
}

// Keep an index up to date with changes taken in (so they are not sent back as if they were new).
export function patch(idx, d) {
  for (const [p, v] of Object.entries(d.set || {})) idx.set(p, js(v));
  for (const p of d.del || []) idx.delete(p);
}

// Take changes into a save. edit(gi, block|null) and regrow(list) are told of the blocks (the caller puts them in
// the world it shows, or into S.edits while it shows another map). Returns what kinds of things changed
// ({ npcs: Set of ids, flags: bool, edits: n }), so the caller can redraw what needs it.
export function apply(S, d, o = {}) {
  const got = { npcs: new Set(), flags: false, edits: 0, keys: new Set() };
  const put = (p, v, del) => {
    const a = p.split(SEP), k = a[0];
    if (k === 'edit') { o.edit?.(+a[1], del ? null : v); got.edits++; return; }
    if (k === 'regrow') { o.regrow?.(del ? [] : v); got.edits++; return; }
    const depth = SHARED[k];
    if (depth == null) return;
    got.keys.add(k);
    if (a.length === 1) { if (del) delete S[k]; else S[k] = v; return; }
    if (k === 'flags') { if (ownFlag(a[1])) return; got.flags = true; }
    const box = (S[k] && typeof S[k] === 'object' && !Array.isArray(S[k])) ? S[k] : (S[k] = {});
    if (a.length === 2) {
      if (k === 'npcs') {
        got.npcs.add(a[1]);
        if (del) delete box[a[1]];
        else if (!box[a[1]] || typeof box[a[1]] !== 'object') box[a[1]] = { ...NPC_FRESH(), id: a[1] };
        return;
      }
      if (del) delete box[a[1]]; else box[a[1]] = v;
      return;
    }
    // a person's field
    if (NPC_OWN.has(a[2])) return;
    got.npcs.add(a[1]);
    const n = (box[a[1]] && typeof box[a[1]] === 'object') ? box[a[1]] : (box[a[1]] = { ...NPC_FRESH(), id: a[1] });
    if (del) delete n[a[2]]; else n[a[2]] = v;
  };
  // people first come into being, then get their fields; and leave after
  const sets = Object.entries(d.set || {}).sort(([a], [b]) => a.split(SEP).length - b.split(SEP).length);
  for (const [p, v] of sets) put(p, v, false);
  const dels = [...(d.del || [])].sort((a, b) => b.split(SEP).length - a.split(SEP).length);
  for (const p of dels) put(p, null, true);
  return got;
}

// The whole shared part, to hand to someone who has just come in (as a diff from nothing).
export function whole(S, edits) { return diff(new Map(), index(S, edits)) || { set: {}, del: [] }; }

// Take a whole world (whole() of another's save) in place of the shared part of this one: what this save has that
// the other does not is gone (a person who died and was buried, a flag undone); what is your own stays (your flags,
// how people regard you). The blocks go into S.edits.
export function applyWhole(S, d) {
  const set = d.set || {}, has = new Set(), people = new Set();
  for (const p of Object.keys(set)) { const a = p.split(SEP); has.add(a[0]); if (a[0] === 'npcs') people.add(a[1]); }
  for (const [k, depth] of Object.entries(SHARED)) {
    if (depth === 0) { if (!has.has(k)) delete S[k]; continue; }
    if (k === 'npcs') { for (const id of Object.keys(S.npcs || {})) if (!people.has(id)) delete S.npcs[id]; continue; }
    if (k === 'flags') { for (const f of Object.keys(S.flags || {})) if (!ownFlag(f)) delete S.flags[f]; continue; }
    S[k] = {};
  }
  // a person's shared fields are taken whole: what the other's copy no longer has goes
  for (const id of people) {
    const n = S.npcs?.[id];
    if (!n) continue;
    for (const f of Object.keys(n)) if (!NPC_OWN.has(f) && !(`npcs${SEP}${id}${SEP}${f}` in set)) delete n[f];
  }
  S.flags ||= {}; S.npcs ||= {};
  const E = [];
  let regrow = null;
  const got = apply(S, { set, del: [] }, { edit: (gi, b) => { if (b != null) E.push([gi, b]); }, regrow: (l) => { regrow = l; } });
  S.edits = regrow?.length ? [...E, ['regrow', regrow]] : E;
  return got;
}

// A new player's copy of the world: everything shared taken from the host's, how people regard them started fresh.
export function freshFor(S) {
  for (const n of Object.values(S.npcs || {})) Object.assign(n, NPC_FRESH());
  for (const k of Object.keys(S.flags || {})) if (ownFlag(k)) delete S.flags[k];
  return S;
}
