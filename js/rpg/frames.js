import {frames,gatling} from '../data/greyrat.js';
export function available(c){
  if(c?.id!=='rudeus') return c?.fieldHarness?['field']:[];
  return ['one','two','three','zero'].filter((_,i)=>c.classes.mk_pilot>=[1,6,16,31][i]);
}
function space(b,u){
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const x=u.x+dx,z=u.z+dz;
    if(b.inside(x,z)&&!b.grid.blocked[b.idx(x,z)]&&!b.unitAt(x,z)&&Math.abs(b.h(x,z)-b.h(u.x,u.z))<=1)return {x,z};
  }
}
export function deploy(b,u,make){
  const list=available(u.ref), k=list.includes(u.ref?.frame)?u.ref.frame:list.at(-1);
  if(!k||u.frameId)return;
  const pos=space(b,u);
  if(!pos)return;
  const [name,mult,drain,hits]=frames[k];
  const f=make(name,{uid:'frame:'+u.uid,model:'magic_frame',lvl:u.lvl,hp:Math.ceil(u.maxHp*mult*(1+.04*(u.ref.classes.mk_pilot||0)))});
  Object.assign(f,pos,{side:u.side,prop:true,aiTarget:true,pilot:u.uid,tags:['construct','prop'],drain,hits,immune:['sleep','fear','stun','charm','poison','bleed']});
  const rank=u.ref.id==='rudeus'?u.ref.classes.mk_pilot:0;
  f.s.def=u.s.def; f.s.mdef=u.s.mdef;
  f.plating=rank>=21?.15:rank>=11?.08:0;
  if(rank>=26) f.hits++;
  u.frameId=f.uid;
  b.add(f);
}
export const hull=(b,u)=>u.frameId&&b.units.find(v=>v.uid===u.frameId);
export function board(b,u,f){
  if(!f?.alive||f.pilot!==u.uid||u.insideFrame||!u.alive||u.mp<Math.ceil(u.maxMp*f.drain)||!u.maxMp)return;
  u.insideFrame=true;
  f.alive=false; f.occupied=true;
  u.oldWeapon=u.weaponKind; u.weaponKind=gatling.kind;
  u.abilities=[...u.abilities,'frame_exit','frame_fire'];
  b.emit({type:'callout',uid:u.uid,label:f.name,text:u.name+' boards '+f.name+'.'});
}
export function exit(b,u,forced=false){
  if(!u.insideFrame)return false;
  const f=hull(b,u),pos=space(b,u);
  if(!pos&&!forced)return false;
  u.insideFrame=f.occupied=false;
  u.weaponKind=u.oldWeapon;
  u.abilities=u.abilities.filter(id=>!id.startsWith('frame_'));
  if(f.hp>0&&pos){
    Object.assign(f,{alive:true,x:u.x,z:u.z,side:u.side});
    Object.assign(u,pos);
  }
  b.emit({type:'text',text:u.name+' leaves '+f.name+'.'});
  return true;
}
export function intercept(b,u,n){
  const f=hull(b,u);
  n=Math.max(1,Math.round(n*(1-f.plating)));
  f.hp=Math.max(0,f.hp-n);
  b.emit({type:'callout',uid:u.uid,label:f.name+' '+f.hp+' HP',text:f.name+' absorbs '+n+' damage.'});
  if(f.hp)return 0;
  exit(b,u,true);
  return Math.ceil(u.maxHp*.2);
}
export function upkeep(b,u){
  const f=hull(b,u);
  if(!f||!f.hp)return;
  for(const s of f.statuses){
    if(['burn','bleed','poison'].includes(s.id)){
      const n=Math.round(s.value||3);
      if(u.insideFrame){
        const shock=intercept(b,u,n);
        if(shock)b.damage(u,shock,'true',null,{env:true});
      }else b.damage(f,n,'fire',null,{dot:true});
    }
    s.turns--;
    if(!f.hp)break;
  }
  f.statuses=f.statuses.filter(s=>s.turns>0);
  if(u.insideFrame){
    u.mp=Math.max(0,u.mp-Math.ceil(u.maxMp*f.drain));
    if(!u.mp)exit(b,u,true);
  }
}
