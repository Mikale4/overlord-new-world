import * as CH from '../rpg/character.js';
import { MONSTERS } from '../data/monsters.js';
import { ABILITIES } from '../data/abilities.js';
import { GUARDIAN_ARMS } from '../data/treasure.js';
import { RNG, hashStr } from '../core/math.js';
import { hunt } from './tempestHunt.js';
import { dayOf } from './time.js';
import { onRoad, guestTo, guestLevels } from '../rpg/guests.js';
import { isPlayed } from '../data/follows.js';

export const stops=[[490,424],[456,380],[537,357],[484,433],[346,429]];
export const stopPlace=i=>i===4?'hollin':'carne';
// Day 1: he starts at one of his route's stops, picked at random for each new world (the owner: "on day 1, have rimuru
// always start in a random place ... they should start on one of their routine locations randomly"), not always in Carne.
export const firstStop=S=>new RNG(hashStr('tempest:start:'+(S?.created??S?.seed??0))).int(0,stops.length-1);
const prey='wolf boar goblin goblin_archer goblin_shaman hobgoblin dire_wolf quagoa ogre troll skeleton skeleton_archer skeleton_warrior zombie ghoul wraith imp hell_hound chain_wraith grave_lich frost_dragon'.split(' ');
// Game-specific traits distilled from each prey type after its direct techniques.
const echoes={
  wolf:'pounce hunting_roar nimble',dire_wolf:'hamstring bloodlust hunting_arrow',
  boar:'ram gore thick_skinned',goblin:'distract dirty_strike vanish',
  goblin_archer:'snipe volley twin_arrows',goblin_shaman:'magic_arrow acid_arrow hex',
  hobgoblin:'cleave guard charge',quagoa:'chitin burrow_strike crag_strike',
  ogre:'brawn rage ogre_roar',troll:'regenerate iron_skin earthshaker',
  skeleton:'shove pommel_strike',skeleton_archer:'piercing_arrow barrage',
  skeleton_warrior:'whirlwind fortress',zombie:'constrict venom_bolt',ghoul:'stinger dread',
  wraith:'wail shadow_step invisibility',imp:'fireball sleep grease',hell_hound:'flame_resistance hellflame',
  chain_wraith:'slow silence',grave_lich:'lightning iceball',frost_dragon:'frostbite wing_strike hailstorm'
};
export function spawnRimuru(S) {
  if(S.npcs.rimuru) return S.npcs.rimuru;
  if(isPlayed(S,'rimuru')) return null; // (somebody plays as him here: sim/asguest.js)
  const c=CH.newCharacter({id:'rimuru',name:'Rimuru Tempest',race:'slime',sex:'m',fixedKit:true,karma:120,rollSeed:171});
  c.predation={samples:0,wins:0,seen:{}};
  c.preset='rimuru';
  if(onRoad(c)) guestTo(c,1); else CH.addClassLevel(c,'tempest_1',true);
  CH.restore(c);
  const i=firstStop(S),[x,z]=stops[i];
  return S.npcs.rimuru={id:c.id,name:c.name,race:c.race,sex:c.sex,role:'adventurer',title:'Wandering Slime',
    sched:'wander',place:stopPlace(i),lvl:1,karma:c.karma,unique:true,alive:true,aff:0,trust:0,fear:0,mem:[],traits:[],
    look:{seed:c.id},preset:c.preset,traveler:c,gold:0,route:{x,z,stop:i,queue:[]}};
}
export function bond(player,level) {
  const b=player.rimuruBond??={trust:0};
  if(b.bonus==null && b.trust>0) b.bonus=level<=5?30:level<=10?20:level<=20?10:0;
  return b;
}
export const requiredTrust=l=>l<=5?10:l<=15?25:l<=30?40:l<=49?55:l<=74?75:90;

// Synthesis (this game's own rule for him): what Great Sage, and later Raphael, makes of everything he has analyzed.
// Each stage of his growth opens a band of spells and brings its first (Black Hole with the Demon Slime at 75), and
// every three analyses fuse one more, the strongest band first. Counted from what he has, so a Rimuru from an
// older save catches up at once, and calling it twice changes nothing.
export const FUSE=[
  [75,'black_hole explosion reality_slash'],
  [50,'chain_dragon_lightning napalm flamewing hellfire_wall blasphemy afterimage greater_hardening clear_sight'],
  [30,'dragon_lightning thunderball electrosphere haste stoneskin earthquake'],
  [15,'caustic_spray thunderlance blur thornhide frost_ray shock_wave soul_siphon mirror_image'],
].map(([lvl,list])=>[lvl,list.split(' ').filter(a=>ABILITIES[a] && !ABILITIES[a].superTier)]);
export function synthesize(c) {
  const p=c?.predation;
  if(!p) return [];
  const l=CH.totalLevel(c),bands=FUSE.filter(([lvl])=>l>=lvl),known=new Set([...c.learned,...CH.knownAbilities(c)]),got=[];
  const order=[...bands.map(([,list])=>list[0]),...bands.flatMap(([,list])=>list.slice(1))];
  const due=bands.length+Math.floor(p.samples/3)-order.filter(a=>known.has(a)).length;
  for(const a of order) {
    if(got.length>=due) break;
    if(!known.has(a)) { c.learned.push(a); known.add(a); got.push(a); }
  }
  return got;
}
// Copy combat techniques only. Never mutate a monster, its drops or quest state.
export function absorb(c,id,roll=Math.random) {
  const m=MONSTERS[id], p=c.predation, l=CH.totalLevel(c);
  if(!p || !m || (m.carries && !GUARDIAN_ARMS[id]) || id==='shalltear' || m.tags?.some(t=>['human','summon'].includes(t))) return;
  const boss=m.tags?.includes('boss');
  if(!prey.includes(id) && !boss) return;
  const chance=boss ? .2 : m.lvl>=30 ? .35 : m.lvl>=15 ? .5 : m.lvl>=6 ? .75 : .9;
  p.wins++;
  if(roll()>=chance+(l>=75 ? .1 : 0)) return;
  const techniques=(echoes[id]||'').split(' ');
  const pool=[...(m.abilities||[]),...techniques].filter(a=>a!=='attack' && ABILITIES[a] && !ABILITIES[a].superTier &&
    !ABILITIES[a].summon && !ABILITIES[a].canon && (ABILITIES[a].tier||0)<=Math.ceil(l/7));
  const known=new Set([...c.learned,...CH.knownAbilities(c)]);
  const fresh=pool.filter(a=>!known.has(a));
  const skill=fresh.length ? fresh[Math.floor(roll()*fresh.length)] : null;
  p.samples++;
  p.seen[id]=(p.seen[id]||0)+1;
  if(skill) c.learned.push(skill);
  synthesize(c);
  return skill;
}
export function appearance(n,c,human) {
  const l=n.lvl=CH.totalLevel(c);
  n.preset=c.preset=l<5||!human?'rimuru':l>=75?'rimuru_lord':'rimuru_human';
  n.suppression=c.suppression=l<5 ? 0 : human ? .6 : .94;
}
export function rimuruHour(g,hour) {
  const S=g.S,n=S.npcs.rimuru,c=n?.traveler;
  if(!c || !n.alive || n.inParty || n.away || n.guildNPC || g.coop?.rimuru?.lock || g.coop?.tempestIntro?.session ||
     g.talkingEnt?.npcId===n.id || g.cinema?.o?.eventId==='predator') return;
  const r=n.route,tick=dayOf(S.t)*24+hour;
  synthesize(c);
  if(r.tick>=tick) return;
  r.tick=tick;
  const rng=new RNG(hashStr('tempest:'+tick+':'+(S.seed||S.player?.rollSeed||0)));
  if(hour===9 || hour===17) r.stop=(r.stop+1)%stops.length;
  const [x,z]=stops[r.stop],step=Math.min(1,26/Math.max(1,Math.hypot(x-r.x,z-r.z)));
  r.x=Math.round(r.x+(x-r.x)*step);
  r.z=Math.round(r.z+(z-r.z)*step);
  delete n.hunt;
  appearance(n,c,hour>=7 && hour<19);
  if(hour%3===0){
    const l=CH.totalLevel(c),mid=rng.pick(prey.filter(k=>MONSTERS[k].lvl<=l+3));
    const level=Math.min(l,MONSTERS[mid].lvl);
    if(hunt(n,mid,level,rng.int(1,2147483646),S.t,hour)){
      absorb(c,mid,()=>rng.next());
      const rate=l<15 ? .42 : l<45 ? .29 : l<75 ? .16 : .075;
      if(l<100) CH.gainXP(c,Math.ceil(CH.xpToNext(l)*rate*.75*rng.float(.8,1.2)));
      if(onRoad(c)) guestLevels(c); // (under the class tree: along his own road)
      synthesize(c);
    }
  }
  appearance(n,c,hour>=7 && hour<19);
}
