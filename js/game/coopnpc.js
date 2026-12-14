// Transient poses only. The shared NPC record still decides who exists.
// Host wins wherever loaded. Away from the host, the lowest connected
// guest key in view leads, so guests travelling together also agree.
export class CoopNPC {
  constructor(g,C) {
    this.g=g;
    this.C=C;
    this.poses=new Map();
    this.next=0;
    this.refresh=0;
    C.on('npc.pose',(from,msg)=>this.receive(from,msg));
    C.listen('reset',()=>this.poses.clear());
    C.listen('left',key=>{
      for(const [id,p] of this.poses) if(p.from===key) this.poses.delete(id);
    });
    (C.ticks ||= []).push(()=>this.tick());
  }
  tick() {
    const {C,g}=this, now=performance.now();
    if(now<this.next) return;
    this.next=now+160;
    const map=C.mapId();
    for(const [id,p] of this.poses) if(p.map!==map || p.until<now) this.poses.delete(id);
    if(!g.entities?.npc || !['explore','menu','dialogue'].includes(g.mode)) return;
    // Idle crowds need only a periodic refresh. Send moving actors every tick.
    const refresh=now>=this.refresh;
    if(refresh) this.refresh=now+600;
    for(const {key,av} of C.players.values()) {
      if(av?.m!==map || (!C.host && (key===C.hostKey() || key<=C.meKey))) continue;
      const rows=[];
      for(const [id,e] of g.entities.npc) {
        if(e.sceneHidden || e.battleHidden || this.poses.has(id)) continue;
        if(!refresh && e.state!=='walk' && e.state!=='run') continue;
        const {x,y,z}=e.body.pos;
        if((av.x-x)**2+(av.z-z)**2>90**2) continue;
        rows.push([id,Math.round(x*100),Math.round(y*100),Math.round(z*100),Math.round(e.yaw*100),e.state,!!e.lying,!!e.doze]);
      }
      if(rows.length) C.send(key,{k:'npc.pose',map,rows});
    }
  }
  receive(from,{map,rows}) {
    const {C,g}=this, host=C.hostKey(), now=performance.now();
    if(!C.guest || !host || map!==C.mapId() || !Array.isArray(rows)) return;
    const sender=C.person(from)?.av;
    if(from!==host && (!sender || sender.m!==map || from>=C.meKey)) return;
    for(const row of rows) {
      if(!Array.isArray(row)) continue;
      const [id,X,Y,Z,r,state,lying,doze]=row;
      if(!g.S?.npcs?.[id] || ![X,Y,Z,r].every(Number.isFinite) || typeof state!=='string') continue;
      const x=X/100,y=Y/100,z=Z/100;
      if(from!==host && Math.hypot(sender.x-x,sender.z-z)>100) continue;
      const old=this.poses.get(id);
      if(from!==host && old?.until>now && (old.from===host || old.from<from)) continue;
      this.poses.set(id,{from,map,x,y,z,yaw:r/100,state,lying:!!lying,doze:!!doze,until:now+1200});
    }
  }
  follow(e,dt) {
    const p=this.poses.get(e.npcId);
    if(!p || p.map!==this.C.mapId() || p.until<performance.now()) {
      if(e.remotePose) {
        e.remotePose=false;
        e.needPath=true;
        e.arrived=false;
      }
      return false;
    }
    const pos=e.body.pos;
    const t=!e.remotePose || Math.hypot(pos.x-p.x,pos.y-p.y,pos.z-p.z)>2 ? 1 : Math.min(1,dt*16);
    for(const axis of ['x','y','z']) {
      pos[axis]+=(p[axis]-pos[axis])*t;
      e.body.vel[axis]=0;
    }
    e.yaw=p.yaw;
    e.state=p.state;
    e.lying=p.lying;
    e.doze=p.doze;
    e.path=null;
    e.remotePose=true;
    return true;
  }
}
