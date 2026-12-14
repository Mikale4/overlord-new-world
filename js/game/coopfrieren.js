// One traveling mage, one bag. Grant a guest exclusive access for the duration
// of dialogue. World deltas and grants/releases use the same ordered connection.
export class CoopFrieren {
  constructor(g, C) {
    this.g = g;
    this.C = C;
    this.seq = 0;
    C.on('frieren.ask', (key, {id}) => {
      if (!C.host) return;
      const ok = this.available(key) && !this.lock && g.talkingEnt?.npcId !== 'frieren';
      if (ok) {
        C.syncNow();
        this.lock = {key, id};
      }
      if (!C.send(key, {k:'frieren.reply', id, ok}) && ok) this.lock = null;
    });
    C.on('frieren.reply', (key, {id, ok}) => {
      if (!C.guest || key !== C.hostKey()) return;
      const p = this.pending;
      if (!p || p.id !== id) return;
      this.pending = null;
      clearTimeout(p.timer);
      if (!ok) return this.busy();
      this.active = id;
      if (p.S !== g.S || g.mode !== 'explore' || g.ui.modalOpen() ||
          !this.available(C.meKey) || g.entities.npc.get('frieren') !== p.ent) {
        this.end();
        return;
      }
      p.open();
    });
    C.on('frieren.done', (key, {id}) => {
      if (C.host && this.lock?.key === key && this.lock.id === id) {
        this.lock = null;
        C.syncNow();
      }
    });
    C.listen('left', key => { if (this.lock?.key === key) this.lock = null; });
    C.listen('reset', () => {
      clearTimeout(this.pending?.timer);
      this.lock = this.pending = this.active = null;
    });
  }
  // Shared NPC state wins over an old personal save. Only the recruiting
  // player carries the playable character. Keep its latest build for expiry
  // while that player is disconnected and for a return with an older roster.
  reconcile(S) {
    const n = S.npcs?.frieren;
    if (!n || n.guildNPC) return;
    if (n.inParty && n.fellow === this.C.meKey && n.fellowBuild) {
      S.companions.frieren = n.fellowBuild;
      if (!S.party.includes('frieren')) S.party.push('frieren');
    } else if (S.companions?.frieren && (!n.inParty || (n.fellow && n.fellow !== this.C.meKey))) {
      delete S.companions.frieren;
      S.party = S.party.filter(id => id !== 'frieren');
    }
  }
  snapshot(S) {
    const n = S.npcs?.frieren;
    if (!n || !S.companions?.frieren || (!n.inParty && !n.guildNPC)) return;
    n.fellow ||= this.C.meKey;
    if (!n.guildNPC && n.fellow === this.C.meKey) n.fellowBuild = S.companions.frieren;
  }
  available(key) {
    const n = this.g.S?.npcs?.frieren;
    return n?.alive && !n.away && !n.inParty && (!n.guildNPC || n.fellow === key);
  }
  busy() { this.g.ui.toast('Frieren is busy with another traveler.'); }
  talk(ent, open) {
    const {g,C} = this;
    if (!this.available(C.meKey) || this.lock || this.active || this.pending) return this.busy();
    if (C.host) return open();
    const id = ++this.seq;
    const host = C.hostKey();
    if (!host) return this.busy();
    const timer = setTimeout(() => {
      this.pending = null;
      C.send(host, {k:'frieren.done', id});
      g.ui.toast('The host did not respond. Try again.');
    }, 8000);
    this.pending = {id, timer, S:g.S, ent, open};
    if (!C.send(host, {k:'frieren.ask', id})) {
      clearTimeout(timer);
      this.pending = null;
      this.busy();
    }
  }
  end() {
    if (!this.active) return;
    const id = this.active;
    this.active = null;
    this.C.syncNow();
    this.C.send(this.C.hostKey(), {k:'frieren.done', id});
  }
}
