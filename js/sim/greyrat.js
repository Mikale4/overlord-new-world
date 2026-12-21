import * as CH from '../rpg/character.js';
import {stopsOf} from './roamers.js';
import {dayOf} from './time.js';

export function spawnGreyrat(S){
  if(S.npcs.rudeus)return S.npcs.rudeus;
  const c=CH.newCharacter({id:'rudeus',name:'Rudeus Greyrat',race:'human',sex:'m',fixedKit:true,karma:180,rollSeed:329});
  c.preset='rudeus';
  for(const [k,v] of Object.entries({mage:15,silent_magic:15,earth_magic:10,storm_magic:5,engineering:3}))
    for(let i=0;i<v;i++)CH.addClassLevel(c,k,true);
  c.equip.main='aqua_heartia';
  CH.restore(c);
  const stops=stopsOf(c.id),stop=Math.floor(Math.abs(Number(S.seed)||0))%stops.length;
  const {x,z,place}=stops[stop];
  return S.npcs.rudeus={id:c.id,name:c.name,race:c.race,sex:c.sex,role:'mage',title:'Quagmire',
    sched:'wander',roamer:true,place,lvl:48,karma:c.karma,unique:true,alive:true,aff:0,trust:0,fear:0,mem:[],traits:[],
    look:{seed:c.id},preset:c.preset,traveler:c,gold:0,route:{x,z,stop,queue:[],rest:2},studyDay:dayOf(S.t)};
}
export function research(n){
  const c=n.traveler;
  if(!c||n.inParty||!n.alive||n.guildNPC||CH.totalLevel(c)>=100)return;
  const k=c.classes.engineering<9?'engineering':(c.classes.mk_pilot||0)<31?'mk_pilot':c.classes.earth_magic<15?'earth_magic':'storm_magic';
  CH.addClassLevel(c,k,true);
  n.lvl=CH.totalLevel(c);
  CH.restore(c);
}
export function commission(S){
  const p=S.player;
  if(p.fieldHarness)return 'You already own a harness.';
  if((p.greyratTrust||0)<60||CH.derived(p).maxMp<120)return 'You need 60 trust and 120 maximum MP.';
  if(CH.invCount(S.inv,'iron_ingot')<8)return 'Bring eight iron ingots.';
  CH.invRemove(S.inv,'iron_ingot',8);
  p.fieldHarness=true;
  return 'Fitted. Step onto the harness in battle to board it. It needs 10% of your maximum mana each turn.';
}
