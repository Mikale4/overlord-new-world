import { meetRimuru, predator } from '../cine/scenes/predator.js';
import { arrival } from '../cine/scenes/sorcerers.js';
import { arriving, seeking } from '../sim/jujutsu.js';
import { soughtAt } from './rivals.js';

// One host timeline even when the host is far away. Each viewer still checks
// local visibility and keeps a personal "seen" flag. Never transfer a camera.
export class TempestIntro {
  constructor(g,C,guest='rimuru',scene=predator,meet=meetRimuru,seen='metTempest'){
    Object.assign(this,{guest,scene,meet,seen});
    this.g=g;
    this.C=C;
    C.listen('reset',()=>{ this.session=null; this.retry=0; });
    C.on(guest+'.request',(from,m)=>{ if(C.host && C.person(from)) this.start(m?.spot); });
    C.on(guest+'.clock',(from,m)=>{
      if(C.guest && from===C.hostKey()) this.receive(m);
    });
    C.on(guest+'.control',(from,m)=>{
      if(C.host && C.person(from)) this.control(m);
    });
    (C.ticks ||= []).push(()=>{
      if(C.host && this.session && performance.now()>=this.session.next) this.publish();
    });
  }
  // spot: where the first to see it has found room for it, so that it stands in the same place for everybody
  request(spot){
    if(this.C.host) return this.start(spot);
    if(performance.now()<(this.retry||0)) return;
    this.retry=performance.now()+800;
    this.C.send(this.C.hostKey(),{k:this.guest+'.request',spot});
  }
  start(spot){
    const n=this.g.S?.npcs?.[this.guest];
    if(!n?.alive || !n.traveler || this.C[this.guest].lock || this.g.talkingEnt?.npcId===this.guest) return;
    if(!this.session){
      const length=this.scene(n.route,0,n.preset).length;
      this.session={id:crypto.randomUUID(),start:performance.now(),length,preset:n.preset,spot};
    }
    this.publish();
  }
  command(id,skip,time){
    const m={k:this.guest+'.control',id,skip,time};
    if(this.C.host) this.control(m);
    else this.C.send(this.C.hostKey(),m);
  }
  control(m){
    const s=this.session;
    if(!s || s.id!==m.id) return;
    if(m.skip) return this.publish(true);
    if(Number.isFinite(m.time)) s.start=Math.min(s.start,performance.now()-1000*Math.min(s.length,m.time));
    this.publish();
  }
  publish(skip=false){
    const s=this.session,now=performance.now(),time=(now-s.start)/1000;
    const m={k:this.guest+'.clock',id:s.id,time,preset:s.preset,spot:s.spot,done:skip||time>=s.length,skip};
    s.next=now+300;
    if(m.done) this.session=null;
    this.C.send('*',m);
    this.receive(m);
  }
  receive(m){
    const g=this.g;
    if(!g.S?.player || g.S.player[this.seen]) return;
    const P=g.cinema;
    if(!P && !m.done && m.time<6) return this.meet(g,m);
    if(!P || !m.id || P.tempestId!==m.id) return;
    if(m.done){
      P.tempestRemote=true;
      P.skip();
    } else if(m.time>P.T+.18) P.seek(m.time);
  }
}

// Gojo and Sukuna, who come out of one cut together (game/rivals.js meetSorcerers): one scene, two people held for it.
export class PairIntro extends TempestIntro {
  constructor(g, C, meet) { super(g, C, 'sorcerers', null, meet, 'metSorcerers'); }
  start(spot) {
    const S = this.g.S, who = S?.npcs && arriving(S), C = this.C, N = S?.npcs || {};
    if (!who || C.gojo.lock || C.sukuna.lock || ['gojo', 'sukuna'].includes(this.g.talkingEnt?.npcId)) return;
    if (!this.session) {
      const after = seeking(S, who), preset = { who, gojo: N.gojo?.preset, sukuna: N.sukuna?.preset, ...(after ? { sought: soughtAt(this.g, after, spot || N[who].route) } : {}) }; // (sought: the same for everybody who sees it)
      this.session = { id: crypto.randomUUID(), start: performance.now(), length: arrival({ x: 0, z: 0 }, 0, preset, who, 0, after && {}).length, preset, spot };
    }
    this.publish();
  }
}
