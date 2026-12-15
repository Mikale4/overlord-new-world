import { meetRimuru, predator } from '../cine/scenes/predator.js';

// One host timeline even when the host is far away. Each viewer still checks
// local visibility and keeps a personal "seen" flag. Never transfer a camera.
export class TempestIntro {
  constructor(g,C){
    this.g=g;
    this.C=C;
    C.listen('reset',()=>{ this.session=null; this.retry=0; });
    C.on('rimuru.request',from=>{ if(C.host && C.person(from)) this.start(); });
    C.on('rimuru.clock',(from,m)=>{
      if(C.guest && from===C.hostKey()) this.receive(m);
    });
    C.on('rimuru.control',(from,m)=>{
      if(C.host && C.person(from)) this.control(m);
    });
    (C.ticks ||= []).push(()=>{
      if(C.host && this.session && performance.now()>=this.session.next) this.publish();
    });
  }
  request(){
    if(this.C.host) return this.start();
    if(performance.now()<(this.retry||0)) return;
    this.retry=performance.now()+800;
    this.C.send(this.C.hostKey(),{k:'rimuru.request'});
  }
  start(){
    const n=this.g.S?.npcs?.rimuru;
    if(!n?.alive || !n.traveler || this.C.rimuru.lock || this.g.talkingEnt?.npcId==='rimuru') return;
    if(!this.session){
      const length=predator(n.route,0,n.preset).length;
      this.session={id:crypto.randomUUID(),start:performance.now(),length,preset:n.preset};
    }
    this.publish();
  }
  command(id,skip,time){
    const m={k:'rimuru.control',id,skip,time};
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
    const m={k:'rimuru.clock',id:s.id,time,preset:s.preset,done:skip||time>=s.length,skip};
    s.next=now+300;
    if(m.done) this.session=null;
    this.C.send('*',m);
    this.receive(m);
  }
  receive(m){
    const g=this.g;
    if(!g.S?.player || g.S.player.metTempest) return;
    const P=g.cinema;
    if(!P && !m.done && m.time<6) return meetRimuru(g,m);
    if(!P || !m.id || P.tempestId!==m.id) return;
    if(m.done){
      P.tempestRemote=true;
      P.skip();
    } else if(m.time>P.T+.18) P.seek(m.time);
  }
}
