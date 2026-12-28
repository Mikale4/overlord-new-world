// One copy of each independent traveler. Grant a guest exclusive access for the duration
// of dialogue. World deltas and grants/releases use the same ordered connection.
export class CoopFrieren {
  constructor(g, C, guest='frieren') {
    this.guest=guest;
    this.g = g;
    this.C = C;
    this.seq = 0;
    C.on(this.guest+'.ask', (key, {id}) => {
      if (!C.host) return;
      const ok = this.available(key) && !this.lock && g.talkingEnt?.npcId !== this.guest;
      if (ok) {
        C.syncNow();
        this.lock = {key, id};
      }
      if (!C.send(key, {k:this.guest+'.reply', id, ok}) && ok) this.lock = null;
    });
    C.on(this.guest+'.reply', (key, {id, ok}) => {
      if (!C.guest || key !== C.hostKey()) return;
      const p = this.pending;
      if (!p || p.id !== id) return;
      this.pending = null;
      clearTimeout(p.timer);
      if (!ok) return this.busy();
      this.active = id;
      if (p.S !== g.S || g.mode !== 'explore' || g.ui.modalOpen() ||
          !this.available(C.meKey) || g.entities.npc.get(this.guest) !== p.ent) {
        this.end();
        return;
      }
      p.open();
    });
    C.on(this.guest+'.done', (key, {id}) => {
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
    const n = S.npcs?.[this.guest];
    if (!n || n.guildNPC) return;
    if (n.inParty && n.fellow === this.C.meKey && n.fellowBuild) {
      S.companions[this.guest] = n.fellowBuild;
      if (!S.party.includes(this.guest)) S.party.push(this.guest);
    } else if (S.companions?.[this.guest] && (!n.inParty || (n.fellow && n.fellow !== this.C.meKey))) {
      delete S.companions[this.guest];
      S.party = S.party.filter(id => id !== this.guest);
    }
  }
  snapshot(S) {
    const n = S.npcs?.[this.guest];
    if (!n || !S.companions?.[this.guest] || (!n.inParty && !n.guildNPC)) return;
    n.fellow ||= this.C.meKey;
    if (!n.guildNPC && n.fellow === this.C.meKey) n.fellowBuild = S.companions[this.guest];
  }
  available(key) {
    if(this.guest==='rudeus' && this.C.greyratIntro?.session) return false;
    if(this.guest==='rimuru' && this.C.tempestIntro?.session) return false;
    if (this.guest === 'hellsing' && this.C.hunterIntro?.session) return false;
    if (['gojo', 'sukuna'].includes(this.guest) && this.C.pairIntro?.session) return false;
    const n = this.g.S?.npcs?.[this.guest];
    return n?.alive && !n.away && !n.inParty && (!n.guildNPC || n.fellow === key);
  }
  busy() { this.g.ui.toast(`${this.guest==='rudeus'?'Rudeus':this.guest==='rimuru'?'Rimuru':this.guest==='trap_trick'?'Trap Trick':this.guest==='hellsing'?'Hellsing':this.guest==='gojo'?'Gojo':this.guest==='sukuna'?'Sukuna':'Frieren'} is busy with another traveler.`); }
  talk(ent, open) {
    const {g,C} = this;
    if (!this.available(C.meKey) || this.lock || this.active || this.pending) return this.busy();
    if (C.host) return open();
    const id = ++this.seq;
    const host = C.hostKey();
    if (!host) return this.busy();
    const timer = setTimeout(() => {
      this.pending = null;
      C.send(host, {k:this.guest+'.done', id});
      g.ui.toast('The host did not respond. Try again.');
    }, 8000);
    this.pending = {id, timer, S:g.S, ent, open};
    if (!C.send(host, {k:this.guest+'.ask', id})) {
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
    this.C.send(this.C.hostKey(), {k:this.guest+'.done', id});
  }
}
