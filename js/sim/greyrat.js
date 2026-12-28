import {RNG,hashStr} from '../core/math.js';
export const firstStop=S=>new RNG(hashStr('greyrat:start:'+(S.created??S.seed??0))).int(0,stopsOf('rudeus').length-1);
import * as CH from '../rpg/character.js';
import {stopsOf} from './roamers.js';
import {dayOf} from './time.js';
import {onRoad,guestTo,keepSkills,oldKnown} from '../rpg/guests.js';
import {guestNext} from '../rpg/tree.js';
import {isPlayed} from '../data/follows.js';

// Rudeus as he starts (level 48), for the world and for the Ranked Ladder's house team (game/pghouse.js)
export function buildGreyrat(){
  const c=CH.newCharacter({id:'rudeus',name:'Rudeus Greyrat',race:'human',sex:'m',fixedKit:true,karma:180,rollSeed:329});
  c.preset='rudeus';
  const old={mage:15,silent_magic:15,earth_magic:10,storm_magic:5,engineering:3};
  if(onRoad(c))keepSkills(guestTo(c,48),oldKnown(c,old)); // (under the class tree: his own road, data/guests.js, and all he knew)
  else for(const [k,v] of Object.entries(old))
    for(let i=0;i<v;i++)CH.addClassLevel(c,k,true);
  c.equip.main='aqua_heartia';
  CH.restore(c);
  return c;
}
// what his studies take up next: engineering to 9, then the Magic Armor, then earth and storm magic
// (under the class tree, his road through it)
export const studyNext=c=>onRoad(c)?guestNext(c):(c.classes.engineering||0)<9?'engineering':(c.classes.mk_pilot||0)<31?'mk_pilot':(c.classes.earth_magic||0)<15?'earth_magic':'storm_magic';
export function spawnGreyrat(S){
  if(S.npcs.rudeus)return S.npcs.rudeus;
  if(isPlayed(S,'rudeus'))return null; // (somebody plays as him here: sim/asguest.js)
  const c=buildGreyrat();
  const stops=stopsOf(c.id),stop=firstStop(S);
  const {x,z,place}=stops[stop];
  return S.npcs.rudeus={id:c.id,name:c.name,race:c.race,sex:c.sex,role:'mage',title:'Quagmire',
    sched:'wander',roamer:true,place,lvl:48,karma:c.karma,unique:true,alive:true,aff:0,trust:0,fear:0,mem:[],traits:[],
    look:{seed:c.id},preset:c.preset,traveler:c,gold:0,route:{x,z,stop,queue:[],rest:2},studyDay:dayOf(S.t)};
}
export function research(n){
  const c=n.traveler;
  if(!c||n.inParty||!n.alive||n.guildNPC||CH.totalLevel(c)>=100)return;
  CH.addClassLevel(c,studyNext(c),true);
  n.lvl=CH.totalLevel(c); n.preset=c.preset;
  CH.restore(c);
}
