// Both the hourly simulation and spectator mode start from this exact pre-hunt build.
import { unitFromChar, unitFromMonster } from '../rpg/combat.js';
import { boutUnseen } from '../rpg/arena.js';
import { ABILITIES } from '../data/abilities.js';
import { OVERHAUL } from '../data/overhaul.js';
import { HOUR } from './time.js';

export function currentHunt(S) {
  const n=S.npcs?.rimuru, f=n?.hunt;
  return f && n.alive && n.traveler && !n.inParty && S.t>=f.t && S.t<f.t+HOUR ? f : null;
}
export function huntUnits(f) {
  const hunter=unitFromChar(structuredClone(f.build),'ally',{controlled:false,ctx:{sun:f.sun}});
  const foe=unitFromMonster(f.mid,'enemy',{uid:'quarry',lvl:f.level});
  // A compact hunting kit keeps hourly Auto inexpensive even after 100 acquisitions.
  // (under the class tree what his own classes teach counts with what he took; one quarry is no work for a wide blast,
  // and weighing where to put one costs the most thought)
  const learned=hunter.abilities.filter(id=>(f.build.learned.includes(id) || (OVERHAUL && id.startsWith('k_') && ['melee','ranged','spell'].includes(ABILITIES[id]?.kind))) && ABILITIES[id]?.power)
    .sort((a,b)=>(OVERHAUL ? !!ABILITIES[a].aoe-!!ABILITIES[b].aoe : 0) || strength(b)-strength(a));
  function strength(id) {
    const a=ABILITIES[id];
    return a.power*(foe.resist[a.dtype]??1)*(a.hits||1);
  }
  hunter.abilities=['attack','tempest_beelzebuth',...learned.slice(0,3)]
    .filter(id=>hunter.abilities.includes(id));
  hunter.smallKit=true; // (his dragon hunts with a small kit too: rpg/trickery.js catArrives)
  return {a:[hunter],b:[foe]};
}
export function hunt(n,mid,level,seed,t,hour) {
  const f={mid,level,seed,t,sun:hour>=7 && hour<19,x:n.route.x,z:n.route.z,build:structuredClone(n.traveler)};
  const {a,b}=huntUnits(f);
  const result=boutUnseen({x:f.x,y:0,z:f.z},a,b,f);
  f.won=result.winner==='a' && !result.decision;
  n.hunt=f;
  return f.won;
}
