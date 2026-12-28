import * as CH from '../rpg/character.js';
import { guestTo } from '../rpg/guests.js';
import { stopsOf } from './roamers.js';

export const sorcerers = {
  gojo: { name:'Satoru Gojo', title:'The Strongest Teacher', stop:0, karma:140 },
  sukuna: { name:'Ryomen Sukuna', title:'King of Curses', stop:4, karma:-500 }
};
export function buildSorcerer(id) {
  const {name,karma}=sorcerers[id];
  const c=CH.newCharacter({id,name,karma,race:'human',sex:'m',fixedKit:true,rollSeed:id==='gojo'?1989:794});
  c.preset=id;
  guestTo(c,70);
  c.equip.main=id==="gojo"?"windwalker_wraps":"tigerstripe_wraps";
  c.equip.body="archmage_robe";
  CH.suitSkills(c);
  CH.restore(c);
  return c;
}
export function spawnSorcerer(S,id) {
  if (S.npcs[id]) return S.npcs[id];
  const {name,title,stop,karma}=sorcerers[id], {x,z,place}=stopsOf(id)[stop];
  return S.npcs[id]={id,name,title,karma,place,role:'adventurer',race:'human',sex:'m',preset:id,
    look:{seed:id},sched:'wander',roamer:true,unique:true,alive:true,lvl:70,aff:0,trust:0,fear:0,
    mem:[],traits:[],traveler:buildSorcerer(id),gold:180,bag:[],fame:15,deaths:0,log:[],ties:{},
    route:{x,z,stop,rest:6,queue:[]}};
}

export function swapGuestOutfit(S,c) {
  const alternate = c.id === 'gojo' ? 'gojo_shinjuku' :
    c.id === 'sukuna' && !CH.heianForm(c) ? 'sukuna_battle' : null;
  if (!alternate) return;
  c.preset = c.preset === alternate ? c.id : alternate;
  if (S.npcs[c.id]) S.npcs[c.id].preset = c.preset;
}
