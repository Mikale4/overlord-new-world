import * as CH from '../rpg/character.js';
import { MONSTERS } from '../data/monsters.js';
import { ABILITIES } from '../data/abilities.js';
import { RNG, hashStr } from '../core/math.js';
import { hunt } from './tempestHunt.js';
import { dayOf } from './time.js';

const stops=[[490,424],[456,380],[537,357],[484,433],[346,429]];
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
  const c=CH.newCharacter({id:'rimuru',name:'Rimuru Tempest',race:'slime',sex:'m',fixedKit:true,karma:120,rollSeed:171});
  c.predation={samples:0,wins:0,seen:{}};
  c.preset='rimuru';
  CH.addClassLevel(c,'tempest_1',true);
  CH.restore(c);
  return S.npcs.rimuru={id:c.id,name:c.name,race:c.race,sex:c.sex,role:'adventurer',title:'Wandering Slime',
    sched:'wander',place:'carne',lvl:1,karma:c.karma,unique:true,alive:true,aff:0,trust:0,fear:0,mem:[],traits:[],
    look:{seed:c.id},preset:c.preset,traveler:c,gold:0,route:{x:490,z:424,stop:0,queue:[]}};
}
export function bond(player,level) {
  const b=player.rimuruBond??={trust:0};
  if(b.bonus==null && b.trust>0) b.bonus=level<=5?30:level<=10?20:level<=20?10:0;
  return b;
}
export const requiredTrust=l=>l<=5?10:l<=15?25:l<=30?40:l<=49?55:l<=74?75:90;

// Copy combat techniques only. Never mutate a monster, its drops or quest state.
export function absorb(c,id,roll=Math.random) {
  const m=MONSTERS[id], p=c.predation, l=CH.totalLevel(c);
  if(!p || !m || m.carries || m.tags?.some(t=>['human','summon'].includes(t))) return;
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
  // Repeated analyses feed synthesis, never duplicate passive stacks.
  const advanced=l>=75?' reality_slash black_hole glacial_storm psychic_scream mirror_image greater_hardening lightning_feather mana_flare soul_siphon':
    l>=50?' frost_ray shock_wave dragon_lightning arcane_strike arc_discharge mana_sight clear_sight lesser_mind_protection':'';
  const synthesis=('caustic_spray blur stoneskin chain_dragon_lightning greater_hardening haste afterimage electrosphere thornhide thunderlance napalm explosion hellfire_wall thunderball flamewing earthquake blasphemy'+advanced).split(' ');
  const fused=synthesis.find(a=>ABILITIES[a] && !ABILITIES[a].superTier && !known.has(a));
  if(l>=30 && !skill && p.samples%2===0 && fused) {
    c.learned.push(fused);
    return fused;
  }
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
    }
  }
  appearance(n,c,hour>=7 && hour<19);
}
