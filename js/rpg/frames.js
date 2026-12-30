import {frames,gatling,SUITS} from '../data/greyrat.js';
import {whoIs} from '../data/follows.js';
import {OVERHAUL} from '../data/overhaul.js';
// Rudeus's Magic Armor (data/greyrat.js frames) and the other suits worked the same way (SUITS: Azuth Aindra's Powered
// Suit), each answering to its own pilot: parked beside them as a unit of its own, boarded by moving onto it, a hull
// that takes the blows while they are in it, and its gun. Rudeus's cost MP (100 to board, a share of it every turn, and
// the gatling's); a suit with noMp costs none, and never throws its pilot out for want of it.
const suitOf=(c)=>c?.suit&&SUITS[c.suit]?c.suit:null;
const spec=(k)=>SUITS[k]?{...SUITS[k],k}:frames[k]&&{name:frames[k][0],mult:frames[k][1],drain:frames[k][2],hits:frames[k][3],model:'magic_frame_'+k,fire:'frame_fire',k};
export const FIRE=new Set(['frame_fire','frame_gun']);
// whether being in this unit's suit costs MP (Rudeus's), so that running dry throws them out
export const drains=(b,u)=>{const f=hull(b,u);return !!f&&!f.noMp;};
const boardMp=(u,f)=>(f?.noMp?0:100);
// Under the class tree (data/guests.js) his suits are Magic Armor Pilot's: MK I at its first level, II at 3, III at 7, and
// MK Zero with the awakening. As ranks of the class of before (31 of them), so that what each rank gave is still given:
// the plating at 5 and 9, the gatling's faster barrels with Zero's third level.
export function rankOf(c){
  const p=c?.classes||{},a=p.ga_armor_pilot||0,z=p.gw_zero_pilot||0;
  const n=OVERHAUL&&a?z?(z>=3?31:25):[0,1,1,6,6,11,11,16,16,21,21][Math.min(10,a)]:p.mk_pilot||0;
  return {rank:n,zero:OVERHAUL&&a?z>0:n>=31,hull:OVERHAUL&&a?.08*a+.1*z:.04*n};
}
export function available(c){
  if(suitOf(c)) return [suitOf(c)];
  if(whoIs(c)!=='rudeus') return [];
  const {rank,zero}=rankOf(c);
  return ['one','two','three','zero'].filter((_,i)=>i===3?zero:rank>=[1,6,16][i]);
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
  const S=spec(k),{name,mult,drain,hits}=S;
  // Never Got Out (MK Zero Pilot 5): he is in it when the battle begins, or when he comes into one that is going on
  const inside=u.passives?.includes('k_never_got_out')&&u.mp>=boardMp(u,S);
  const pos=space(b,u)||(inside&&{x:u.x,z:u.z}); // (nobody needs room beside him for a suit he is wearing)
  if(!pos)return;
  const f=make(name,{uid:'frame:'+u.uid,model:S.model,lvl:u.lvl,hp:Math.ceil(u.maxHp*mult*(1+rankOf(u.ref).hull))});
  Object.assign(f,pos,{owner:u.owner,side:u.side,prop:true,aiTarget:true,pilot:u.uid,tags:['construct','prop'],drain,hits,immune:['sleep','fear','stun','charm','poison','bleed'],fire:S.fire,noMp:!!S.noMp,fly:!!S.fly});
  const {rank}=whoIs(u.ref)==='rudeus'?rankOf(u.ref):{rank:0};
  f.s.def=u.s.def; f.s.mdef=u.s.mdef;
  f.plating=rank>=21?.15:rank>=11?.08:0;
  if(rank>=26) f.hits++;
  u.frameId=f.uid;
  b.add(f);
  if(inside)board(b,u,f,true);
  return f;
}
export const hull=(b,u)=>u.frameId&&b.units.find(v=>v.uid===u.frameId);
export function canBoard(u,f){
  return available(u.ref).length>0 && u.alive && !u.insideFrame && u.mp>=boardMp(u,f) &&
    f?.alive && f.pilot===u.uid && u.frameId===f.uid;
}
// (told once the field is there to see it: rpg/combat.js, game/coopbattle.js)
export const tellInside=(b,u)=>{const f=hull(b,u);if(u.insideFrame&&f)b.emit({type:'callout',uid:u.uid,label:f.name,text:`${u.name} is already inside ${f.name}. (Never Got Out)`});};
export function board(b,u,f,quiet=false){
  if(!canBoard(u,f))return;
  u.insideFrame=true;
  f.alive=false; f.occupied=true;
  u.oldWeapon=u.weaponKind; u.weaponKind=gatling.kind;
  u.abilities=[...u.abilities,'frame_exit',f.fire||'frame_fire'];
  if(f.fly){u.wasFlying=!!u.flying;u.flying=true;}
  if(!quiet)b.emit({type:'callout',uid:u.uid,label:f.name,text:u.name+' boards '+f.name+'.'});
}
// (say: what is told of it, if not the usual)
export function exit(b,u,forced=false,say=null){
  if(!u.insideFrame)return false;
  const f=hull(b,u);
  let pos=space(b,u);
  // Emergency ejection in a surrounded square. Leave the suit where it stopped.
  if(!pos && forced && f.hp>0){
    let best=Infinity;
    for(let z=0;z<b.grid.h;z++)for(let x=0;x<b.grid.w;x++){
      const d=Math.max(Math.abs(u.x-x),Math.abs(u.z-z));
      if(d<best && b.free(x,z) && Math.abs(b.h(x,z)-b.h(u.x,u.z))<=1){
        best=d;pos={x,z};
      }
    }
  }
  if(!pos&&!forced)return false;
  u.insideFrame=f.occupied=false;
  u.weaponKind=u.oldWeapon;
  if(f.fly)u.flying=!!u.wasFlying;
  u.abilities=u.abilities.filter(id=>!id.startsWith('frame_'));
  if(f.hp>0&&pos){
    Object.assign(f,{alive:true,x:u.x,z:u.z,side:u.side});
    Object.assign(u,pos);
  }
  b.emit({type:'text',text:say ? say : forced && f.hp>0 ? f.name+' powers down at 0 MP and ejects '+u.name+'.' : forced ? f.name+' breaks apart and '+u.name+' is thrown clear.' : u.name+' leaves '+f.name+'.'});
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
        const shock=intercept(b,u,Math.round(n*(b.ramp||1)));
        if(shock)b.damage(u,shock,'true',null,{env:true,grown:true});
      }else b.damage(f,n,'fire',null,{dot:true});
    }
    s.turns--;
    if(!f.hp)break;
  }
  f.statuses=f.statuses.filter(s=>s.turns>0);
  if(u.insideFrame&&!f.noMp){
    u.mp=Math.max(0,u.mp-Math.ceil(u.maxMp*f.drain));
    if(!u.mp)exit(b,u,true);
  }
}
