// One vote per world. A yes reserves that player until the host commits
// the elapsed time or cancels. No player moves to another player's bed.
import { esc } from '../ui/dom.js';
import { HOUR } from '../sim/time.js';
import { invCount } from '../rpg/character.js';

export class CoopSleep {
  constructor(g,C) {
    this.g=g;
    this.C=C;
    this.seq=0;
    C.on('sleep.request', from => this.begin(from));
    C.on('sleep.ask', (from,m) => {
      if (from===C.hostKey() && C.guest) this.ask(m);
    });
    C.on('sleep.answer', (from,m) => this.answer(from,m));
    C.on('sleep.stop', (from,m) => {
      if (from===C.hostKey() && this.offer?.id===m.id) this.release(m.reason);
    });
    C.on('sleep.commit', (from,m) => {
      if (!C.guest || from!==C.hostKey() || !this.offer?.yes || this.offer.id!==m.id) return;
      if (!Number.isFinite(m.until) || m.until<g.S.t || m.until>g.S.t+9*HOUR) return this.release('Sleep interrupted.');
      const full=this.offer.full;
      this.release();
      g.sleepTo(m.until,full,m.complete);
      C.clock(m.until,true);
    });
    C.listen('left',key=>{ if(this.vote?.members.includes(key)) this.cancel('A player disconnected.'); });
    C.listen('reset',()=>{ clearTimeout(this.vote?.timer); this.vote=null; this.release(); });
  }
  free() {
    const g=this.g;
    return g.S?.coop && !g.S.dead && !g.S.coopDown && !g.aboard && !g.riding &&
      !g.scenes?.active && !this.C.vote?.v && ['explore','menu'].includes(g.mode);
  }
  members() {
    return [this.C.meKey,...[...this.C.conns.values()].filter(p=>p.ok).map(p=>p.key)];
  }
  request(full) {
    const C=this.C;
    if (!this.free() || this.offer) return this.g.ui.toast('You cannot sleep right now.');
    this.requested={full,until:performance.now()+10000};
    if (C.host) this.begin(C.meKey);
    else if (!C.hostKey() || !C.send(C.hostKey(),{k:'sleep.request'})) this.g.ui.toast('Cannot reach the host.');
  }
  begin(by) {
    const C=this.C;
    if (!C.host) return;
    const members=this.members();
    if (!members.includes(by)) return;
    if (this.vote || !this.free()) {
      const why='The host is busy or a sleep vote is already open.';
      if (by===C.meKey) this.g.ui.toast(why);
      else C.send(by,{k:'b.no',why});
      return;
    }
    const id=++this.seq;
    const v=this.vote={id,members,waiting:new Set(members)};
    v.timer=setTimeout(()=>this.cancel('The sleep vote expired.'),22000);
    const msg={k:'sleep.ask',id,by};
    // Ask the initiator first. Everyone else still has an independent choice.
    for (const key of [by,...members.filter(k=>k!==by)]) {
      if (this.vote!==v) break;
      if (key===C.meKey) this.ask(msg);
      else if (!C.send(key,msg)) this.cancel('A player is unavailable.');
    }
  }
  ask({id,by}) {
    const {g,C}=this;
    const send=yes=>{
      const msg={k:'sleep.answer',id,yes};
      if (C.host) this.answer(C.meKey,msg);
      else C.send(C.hostKey(),msg);
    };
    if (!this.free() || this.offer) return send(false);
    const mine=by===C.meKey && this.requested?.until>=performance.now();
    const full=!!((mine && this.requested.full) || invCount(g.S.inv,'bedroll') || g.restAtLair?.() || g.nearRentedBed?.());
    this.requested=null;
    const o=this.offer={id,full};
    const reply=yes=>{
      if(this.offer!==o) return;
      if(!yes || !this.free()) return send(false);
      g.ui.close(true);
      g.input.clearMove();
      g.mode='sleepVote';
      o.yes=true;
      g.ui.toast('Waiting for everyone to sleep…');
      send(true);
    };
    if(mine) reply(true);
    else o.close=g.ui.coopPrompt(`${esc(C.nameOf(by))} wants to skip 8 hours. Sleep here too? ${full?'Full rest.':'Ground rest gives partial recovery.'}`, 'Sleep','Stay awake',reply,20000);
  }
  answer(from,m) {
    const v=this.vote;
    if(!v || v.id!==m.id || !v.waiting.delete(from)) return;
    if(m.yes!==true) return this.cancel('Someone stayed awake or was busy.');
    if(v.waiting.size) return;
    const {g,C}=this;
    if(g.mode!=='sleepVote' || this.members().some(k=>!v.members.includes(k))) return this.cancel('The world changed during the vote.');
    clearTimeout(v.timer);
    this.vote=null;
    const full=this.offer.full;
    this.release();
    const target=g.S.t+8*HOUR;
    g.sleepTo(target,full,true);
    C.send('*',{k:'sleep.commit',id:v.id,until:g.S.t,complete:g.S.t>=target});
    C.syncNow();
  }
  release(reason) {
    const o=this.offer;
    this.offer=null;
    o?.close?.();
    if(this.g.mode==='sleepVote') this.g.mode='explore';
    if(reason) this.g.ui.toast(reason);
  }
  cancel(reason) {
    if(!this.vote) return;
    clearTimeout(this.vote.timer);
    this.C.send('*',{k:'sleep.stop',id:this.vote.id,reason});
    this.vote=null;
    this.release(reason);
  }
}
