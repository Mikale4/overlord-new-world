// Optional roaming scholar. Route, purse and build live in the save, not in the renderer.
import * as CH from '../rpg/character.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { WORLD_CHESTS, spellStock } from '../data/treasure.js';
import { SHOPS, rankIndex } from './society.js';
import { RNG, hashStr } from '../core/math.js';
import { restY } from '../world/geo.js';
import { dayOf } from './time.js';

const path = ['arcane_researcher','grand_magus','magical_theorist','spellbreaker','transcendent_mage'];
export { path as FRIEREN_PATH }; // the studies she grows into (game/pghouse.js builds her at other levels)
const stops = [
  {x:484,z:433,place:'carne'}, {x:346,z:429,place:'hollin'},
  {x:456,z:380,place:'carne'}, {x:622,z:691,place:'erantel'},
];
// Allow only reviewed wilderness caches. Newly added chests and all seals default to protected.
const free = new Set('carne_meadow hollin_brook road_ditch forest_edge tob_oak lake_shore east_hills goblin_ridge lizard_marsh tribe_hoard tomb_field katze_edge far_nw'.split(' '));
export const chestKey = c => `${c.x},${restY(c.x,c.z)},${c.z}`;
function safeItem(id) {
  const item = ITEMS[id];
  return item && !item.worldItem && !item.quest && item.type !== 'quest';
}
export function available(S, c) {
  if (!WORLD_CHESTS.includes(c) || !free.has(c.id) || c.seal || c.quest || c.story || !c.always.every(safeItem)) return false;
  // Inspecting a lock generates its contents. Only unlocking it wins the race.
  const saved = S.chests?.[chestKey(c)];
  return !saved || !!(c.lock && saved.lock && !saved.smashed && !saved.lootedBy &&
    saved.items?.every(item => safeItem(item.id)));
}
// Her Constitution: 16 (it was 12, which left her at 394 HP at level 73, 544 now). A build of hers from before gets
// the 4 once (c.fcon marks it), where she began too (c.born), so a Codex of Unmaking keeps it; she gains the HP it adds.
export const FRIEREN_CON = 16;
export function upgradeFrieren(c) {
  if (c?.preset !== 'frieren' || c.fcon || !c.attrs) return false;
  const was = CH.derived(c).maxHp;
  c.attrs.con += FRIEREN_CON - 12;
  if (c.born) c.born.con += FRIEREN_CON - 12;
  c.fcon = 1;
  c.hp = Math.min(CH.derived(c).maxHp, (c.hp || 0) + CH.derived(c).maxHp - was);
  return true;
}
export function spawnFrieren(S) {
  if (S.npcs.frieren) return S.npcs.frieren;
  const c=CH.newCharacter({id:'frieren',name:'Frieren',race:'elf',sex:'f',fixedKit:true,karma:150,rollSeed:1729});
  const levels={mage:15,magic_scholar:15,elementalist:15,mana_specialist:10,archmage:5,ancient_magus:5};
  for (const [id,max] of Object.entries(levels)) for(let i=0;i<max;i++) CH.addClassLevel(c,id,true);
  const goal={str:8,dex:18,con:FRIEREN_CON,int:52,wis:40,cha:14};
  const stats=CH.effAttrs(c);
  for(const a of CH.ATTRS) c.attrs[a]+=goal[a]-stats[a];
  c.born={...c.attrs};
  c.fcon=1; // built at her Constitution of 16 (upgradeFrieren)
  c.paid=65;
  c.preset='frieren';
  c.suppression=.9;
  c.learned='zoltraak fly clean locate_object focus_magic chain_dragon_lightning frost_dart blur shocking_grasp greater_teleportation magic_shield mana_sight flower_field deep_veil arcane_bulwark vermilion_nova greater_hardening flame_resistance stoneskin silence light'.split(' ').filter(id=>!CH.knownAbilities(c).includes(id));
  Object.assign(c.equip,{main:'frieren_staff',body:'frieren_coat',feet:'boots',acc1:'frieren_drops'});
  CH.restore(c);
  return S.npcs.frieren={id:c.id,name:c.name,role:'mage',title:'Wandering Mage',race:'elf',sex:'f',lvl:65,karma:150,
    sched:'wander',place:'carne',look:{seed:c.id},preset:c.id,unique:true,alive:true,aff:0,trust:0,fear:0,mem:[],traits:[],
    gold:38000,traveler:c,bag:[],route:{...stops[0],stop:0,rest:10,queue:[]},suppression:c.suppression};
}
export function study(c,id) {
  const spell=ITEMS[id]?.teaches, a=ABILITIES[spell];
  if (!a || a.superTier || a.school!=='arcane' || !CH.tierOk(c,spell) || CH.knownAbilities(c).includes(spell)) return false;
  c.learned.push(spell);
  return true;
}
function reward(n,xp) {
  const c=n.traveler;
  CH.gainXP(c,xp);
  while (c.pendingLevels) {
    const cls=path.find(k=>CH.classStatus(c,k).ok);
    if (!cls) break;
    CH.addClassLevel(c,cls);
  }
  n.lvl=CH.totalLevel(c);
}
export function collect(S,n,c) {
  if (!n.traveler || !n.alive || n.inParty || !available(S,c) || Math.hypot(n.route.x-c.x,n.route.z-c.z)>2) return false;
  const key = chestKey(c), saved = S.chests?.[key];
  const rng = new RNG(c.x*31+c.z*17+restY(c.x,c.z));
  rng.int(0,0); // same empty-pool draw as Game.openChest
  n.gold += saved?.coin ?? rng.int(...c.coin);
  const items = saved?.items ?? c.always.map(id => ({ id, n: 1 }));
  for (const { id, n: count, col } of items) {
    const remaining = count - (study(n.traveler, id) ? 1 : 0);
    if (remaining > 0) CH.invAdd(n.bag, id, remaining, col);
  }
  // A lock prompt can still hold a reference to this object as the hour turns.
  const chest = ((S.chests ||= {})[key] ||= {});
  Object.assign(chest, {items:[], coin:0, lock:0, lootedBy:n.id, lootedDay:dayOf(S.t || 0)+1});
  reward(n,950);
  return true;
}
export function expeditionOdds(remaining) {
  const f=remaining/free.size;
  return !remaining ? 0 : f>.75 ? .4 : f>.5 ? .3 : f>.25 ? .2 : f>.1 ? .1 : .05;
}
export function travelHour(g,hour) {
  const S=g.S,n=S.npcs?.frieren;
  upgradeFrieren(n?.traveler); // (a world loaded before her Constitution was raised)
  if(!n?.alive || n.away || n.guildNPC) return;
  if(n.inParty) {
    if(!n.until || S.t<n.until) return;
    if(S.companions?.frieren) {
      if(!g.city && (S.coop ? g.mode==='explore' : g.mode!=='battle')) g.dismiss(n.id);
    } else if(n.fellowBuild && !g.coop?.guest && !g.coop?.connOf?.(n.fellow)) {
      n.traveler=n.fellowBuild;
      n.traveler.waitAt=null;
      n.lvl=CH.totalLevel(n.traveler);
      n.suppression=n.traveler.suppression;
      n.inParty=false;
      n.until=0;
      delete n.fellowBuild;
      delete n.fellow;
    }
    return;
  }
  if(!n.traveler || g.coop?.frieren?.lock || g.talkingEnt?.npcId===n.id || g.cinema?.o?.eventId==='flowers') return;
  const r=n.route,day=dayOf(S.t),tick=day*24+hour;
  if(r.tick===tick) return;
  r.tick=tick;
  const rng=new RNG(hashStr('frieren:'+S.created+':'+day));
  if(hour===6) {
    n.suppression=n.traveler.suppression=.9;
    const choices=WORLD_CHESTS.filter(c=>available(S,c));
    if(!r.queue.length && rng.chance(expeditionOdds(choices.length))) {
      const roll=rng.next(), count=roll<.8?1:roll<.975?2:3;
      while(choices.length && r.queue.length<count) r.queue.push(choices.splice(rng.int(0,choices.length-1),1)[0].id);
    }
  }
  // Research a real book from the rotating guild catalogue, paying its listed value.
  if(hour===9 || hour===19) {
    const books=[...SHOPS.magic.items,...spellStock('magic',rankIndex('platinum'),rankIndex,day)].filter(id=>ITEMS[id]?.teaches);
    for(const id of books.sort((a,b)=>ITEMS[a].value-ITEMS[b].value)) {
      if(ITEMS[id].value>n.gold || !study(n.traveler,id)) continue;
      n.gold-=ITEMS[id].value;
      reward(n,420);
      break;
    }
  }
  if(hour<8 || hour>=21) return;
  while(r.queue.length && !WORLD_CHESTS.some(c=>c.id===r.queue[0] && available(S,c))) r.queue.shift();
  if(!r.queue.length && r.rest>0) {r.rest--;return;}
  const chest=WORLD_CHESTS.find(c=>c.id===r.queue[0]);
  const dest=chest || stops[(r.stop+1)%stops.length];
  const d=Math.hypot(dest.x-r.x,dest.z-r.z), step=Math.min(1,48/(d||1));
  r.x=Math.round(r.x+(dest.x-r.x)*step);
  r.z=Math.round(r.z+(dest.z-r.z)*step);
  if(d>48) return;
  if(chest) {
    const e=g.entities?.npc?.get(n.id);
    if(e && Math.hypot(e.body.pos.x-chest.x,e.body.pos.z-chest.z)>3) return;
    collect(S,n,chest);
    r.queue.shift();
  } else {
    r.stop=(r.stop+1)%stops.length;
    r.rest=12;
    n.place=dest.place;
    reward(n,780);
    n.gold+=1500;
  }
}
