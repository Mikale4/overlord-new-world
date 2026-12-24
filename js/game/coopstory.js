// The story's events in a co-op world (docs/ONLINE.md, Inside the world). The host's game runs the story (the
// director, sim/director.js): an event comes at its time and plays out for whoever is there. Now that can be any
// player, not only the host:
//   - Each player is asked when an event opens (game/live.js), as in solo, and the host's game holds it for them for
//     as long as anyone may take to decide (sim/director.js DECIDE). The first to choose to take
//     part has it: the host's game writes down whose it is (S.coopEvents, shared), and from then on it plays out on
//     that player's game, which runs the director for that event alone; the host's director leaves it be. Anyone
//     else is no longer asked about it, and hears what came of it, as the world goes on from there.
//   - An event coming with nobody having chosen it, and the host not there: a guest who is there gets it, the same
//     way (its scene plays for them).
//   - A player who has it and leaves the world before it is over: it goes back to the host's game, and resolves as
//     it would have.
// What an event does when it is over (its consequences) is worked out on the game it played on: the world's part of
// it (people, flags, story outcomes) reaches everyone with the rest of the shared world; what is a player's own (their
// standing, their journal, what they were given) is that player's.
export class CoopStory {
  constructor(g, C) {
    this.g = g; this.C = C;
    this.wait = null; // { id, go } while the host is asked whether you may take an event
    C.on('e.claim', (from, m) => this.gotClaim(from, m));
    C.on('e.ok', (from, m) => { if (this.wait?.id === m.id) { const go = this.wait.go; this.wait = null; (this.S.coopEvents ||= {})[m.id] = this.C.meKey; go(); } });
    C.on('e.no', (from, m) => { if (this.wait?.id === m.id) { this.wait = null; this.g.ui.toast?.(String(m.why || 'Someone else has it.').slice(0, 160), 5000); } });
    C.on('e.yours', (from, m) => { if (this.S && m.id) (this.S.coopEvents ||= {})[m.id] = this.C.meKey; });
  }
  get S() { return this.g.S; }
  on() { return !!(this.S?.coop && this.C.role); }
  // whose an event is: a player's key, or null (nobody has taken it)
  owner(id) { return this.S?.coopEvents?.[id] || null; }
  online(key) { return key === this.C.meKey || [...this.C.players.values()].some((R) => R.key === key); }
  // (game/live.js, sim/director.js dueSoon) someone else has this event: you are not asked about it
  theirs(id) { const k = this.owner(id); return !!k && k !== this.C.meKey && this.online(k); }

  // ------------------------------------------------------------------ taking part
  // (Live.ask, "Take part") the host's game says whether it is yours: go() once it is
  takePart(ev, go) {
    if (!this.on()) { go(); return; }
    const S = this.S, k = this.owner(ev.id);
    if (k && k !== this.C.meKey && this.online(k)) { this.g.ui.toast?.(`${this.C.nameOf(k)} is taking part in it: it plays out on their game, and you will hear what came of it.`, 5000); return; }
    if (this.C.host) { (S.coopEvents ||= {})[ev.id] = this.C.meKey; this.C.syncSoon?.(); go(); return; }
    this.wait = { id: ev.id, go };
    if (!this.C.send(this.C.hostKey(), { k: 'e.claim', id: ev.id })) { this.wait = null; go(); }
  }
  // (the host) a guest asks to take part in an event
  gotClaim(from, m) {
    if (!this.C.host) return;
    const S = this.S, id = String(m.id || ''), k = this.owner(id);
    if (!id || S.outcomes?.[id]) { this.C.send(from, { k: 'e.no', id, why: 'It is over already.' }); return; }
    if (k && k !== from && this.online(k)) { this.C.send(from, { k: 'e.no', id, why: `${this.C.nameOf(k)} is taking part in it: it plays out on their game, and you will hear what came of it.` }); return; }
    (S.coopEvents ||= {})[id] = from;
    this.C.syncSoon?.();
    this.C.send(from, { k: 'e.ok', id });
  }

  // ------------------------------------------------------------------ the director
  // (Game.simTick) what this game's director runs: the host everything but the events other players have; a guest
  // only those it has. null: as in solo.
  directorOpts() {
    if (!this.on()) return null;
    const S = this.S, own = S.coopEvents || {};
    if (this.C.host) {
      const skip = new Set();
      for (const [id, k] of Object.entries(own)) {
        if (S.outcomes?.[id]) { delete own[id]; continue; } // over: nobody's any more
        if (k === this.C.meKey) continue;
        // they left: it comes back to the host's game (begun on theirs and left unfinished: it fires again here)
        if (!this.online(k)) { delete own[id]; if (S.arcsDone) delete S.arcsDone[id]; continue; }
        skip.add(id);
      }
      // (each player is asked when an event opens: the host's turning it down does not close it to the others)
      const others = (ev) => !this.owner(ev.id) && [...this.C.players.values()].some((R) => R.key && R.key !== this.C.meKey);
      return { skip, handOff: (ev) => this.handOff(ev), others };
    }
    const only = new Set(Object.entries(own).filter(([, k]) => k === this.C.meKey).map(([id]) => id));
    return { only };
  }
  // (the host's director: an event due now that the host is not there for) a guest who is there has it
  handOff(ev) {
    const g = this.g, why = ev.needs?.(g) || null;
    if (!(why ? ev.altScene?.[why] : ev.scene)) return false; // nothing to see
    if (!ev.where && !ev.abroad) return false;
    for (const R of this.C.players.values()) {
      const a = R.av;
      if (!a || !R.key || a.dn || a.mode === 'battle') continue;
      if (ev.abroad ? a.m !== 'city:' + ev.abroad : a.m !== 'world') continue;
      if (ev.where && Math.hypot(a.x - ev.where.x, a.z - ev.where.z) > ev.where.r) continue;
      (this.S.coopEvents ||= {})[ev.id] = R.key;
      this.C.syncSoon?.();
      this.C.send(R.key, { k: 'e.yours', id: ev.id });
      return true;
    }
    return false;
  }
}
