export const greyratLook = level => level >= 85 ? 'rudeus_master' : level >= 65 ? 'rudeus' : level >= 55 ? 'rudeus_academy' : 'rudeus_road';
export const frames = {
  one:['MK I',1.25,.08,4],
  two:['MK II',.75,.01,3], three:['MK III',1.55,.04,5], zero:['MK Zero',2.2,.15,7]
};
const passive=(name,desc,mods={})=>({name,kind:'passive',school:'martial',desc,mods});
const earth={kind:'spell',school:'arcane',tier:3,stat:'matk',range:9,dtype:'blunt',target:'enemy'};
export const gatling = {kind:'gatling',range:8,dtype:'pierce',power:.48,stat:'matk'};
// Other suits worked like Rudeus's (rpg/frames.js), each answering to one pilot (c.suit names it). Azuth Aindra's
// Powered Suit (Overlord: the leader of Red Drop, Lakyus's uncle): a crimson suit of YGGDRASIL make, about three metres
// tall, that flies and carries a heavy magic machine gun (the books and the anime). Owner's rule: it costs no MP to
// board, to keep or to fire, and for that it is a little weaker than Rudeus's MK I: a smaller hull (mult) and a shorter
// burst (hits). Its numbers are this game's own.
export const SUITS = {
  powered_suit:{name:'Powered Suit',model:'magic_frame_azuth',mult:1.15,drain:0,hits:3,fire:'frame_gun',noMp:true,fly:true},
};
export const arts={
  laplace_reserve:passive('Laplace Factor','Silent Caster. Laplace\'s factor: maximum MP doubled (+100%).',{mpPct:1}),
  foresight_eye:passive('Demon Eye of Foresight','Read movement for +12 evasion.',{eva:12}),
  stone_round:{...earth,name:'Stone Cannon',mp:6,power:1.15,desc:'Compress and fire a stone at a distant foe.'},
  stone_slug:{...earth,name:'Overcharged Stone Cannon',mp:35,power:2.35,cd:3,desc:'Fire a high-density stone slug.'},
  mud_sink:{...earth,name:'Quagmire',mp:16,cd:3,target:'cell',aoe:1,power:.35,status:[['root',1,2]],desc:'Trap targets in mud for two turns.'},
  rain_front:{...earth,name:'Cumulonimbus',mp:32,cd:4,target:'cell',aoe:2,power:1.25,dtype:'lightning',status:[['stun',.25,1]],desc:'Call down a thunderstorm that can stun.'},
  frame_exit:{name:'Exit armor',kind:'support',target:'self',range:0,quick:true,desc:'Step out and leave the armor parked. Free action.'},
  frame_fire:{...gatling,name:'Stone Gatling',kind:'ranged',target:'enemy',mp:18,cd:1,hits:4,desc:'Fire a burst of mana-driven stone rounds.'},
  frame_gun:{kind:'ranged',school:'martial',name:'Magic Machine Gun',target:'enemy',range:8,dtype:'pierce',power:.55,ignoreDef:.25,cd:1,hits:3,desc:'Powered Suit. A burst of three rounds from the suit\'s heavy magic machine gun at one enemy within 8 cells: 55% weapon damage each, through a quarter of their armour. Costs nothing.'},
};
const caster={only:'rudeus',tier:'advanced',hp:4,mp:6,sp:1,bab:.25,growth:{int:.6,wis:.25},armor:'cloth',weapons:'simple',caster:'arcane'};
export const studies={
  silent_magic:{...caster,name:'Silent Caster',max:15,grants:{1:['laplace_reserve','foresight_eye'],3:['fireball'],5:['lightning'],10:['iceball'],13:['magic_shield']},desc:'Elemental magic shaped directly by mana.'},
  earth_magic:{...caster,name:'Earth Mage',max:15,grants:{1:['stone_round'],5:['mud_sink'],10:['stone_slug']},desc:'Manipulate soil and compress stone.'},
  storm_magic:{...caster,name:'Storm Mage',max:15,grants:{1:['rain_front'],5:['dragon_lightning']},desc:'Harness thunder and rain.'},
  engineering:{...caster,name:'Magical Engineer',max:9,grants:{},desc:'Develop the control circuits for Magic Armor.'},
  mk_pilot:{...caster,name:'Magic Armor Pilot',max:31,req:[{level:54},{cls:'engineering',lvl:9}],grants:{},desc:'Park one chosen suit beside you. Move onto it with at least 100 MP to board. At 0 MP you eject. Each rank adds 4% hull capacity.'}
};
for(let i=1;i<=31;i++){
  const key=({1:'one',6:'two',16:'three',31:'zero'})[i], id='mk_rank_'+i;
  const f=frames[key];
  arts[id]=passive(f?f[0]:'Hull reinforcement '+i,f?'Unlock '+f[0]+'. Costs '+Math.round(f[2]*100)+'% maximum MP per turn. '+(f[3]+(i>=26?1:0))+' Gatling rounds.':'Increase hull capacity by 4%.');
  if(i===11||i===21) arts[id]=passive('Layered plating '+(i===11?'I':'II'),'While piloted, reduce hull damage by '+(i===11?8:15)+'%.');
  if(i===26) arts[id]=passive('Rotary feed','Add one round to every Gatling burst.');
  studies.mk_pilot.grants[i]=[id];
}
