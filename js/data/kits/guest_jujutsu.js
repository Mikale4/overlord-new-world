import { techniques } from '../jujutsu.js';
// Each technique pairs a defensive affinity with a small recovery on use.
// Training passives inherit the affinity and the corresponding resource pool.
const affinity = {
  gb_six_sorcerer:'arcane', ga_gojo_reverse:'negative', ga_gojo_amplification:'lightning',
  ga_gojo_simple:'pierce', gw_gojo_domain:'cold', gb_infinity:'blunt',
  gb_six_eyes:'holy', gb_reversal_red:'fire', gb_lapse_blue:'sonic', gw_hollow_purple:'slash',
  gb_curse_sorcerer:'arcane', ga_sukuna_reverse:'negative', ga_sukuna_amplification:'blunt',
  ga_sukuna_simple:'pierce', gw_sukuna_domain:'fire', gb_cleave:'slash',
  gb_dismantle:'sonic', gb_ten_shadows:'lightning', ga_mahoraga:'holy', gw_world_cutting_slash:'cold'
};

const choice=[
  ['s r6 x1.25 mark.7:2','b haste:2 quick'],
  ['P dex+2 acc+2','P mdef+5 mp%2'],
  ['s self a2 x1.1 push2 slow.3:1','h x1.4 r3 cleanse'],
  ['P mp%8','P def+5'],
  ['s r7 x1.6 ign.25 mark.4:1','b blink5 quick acc_up:1'],
  ['P opener%6','P acc+7'],
  ['s r6 a2 x1.4 slow.6:2','p regen:2'],
  ['s r8 x2.35 sure','p shield:3']
];
const names=['Trace','Rush','Footwork','Veil','Shock','Mend','Reserve','Guard','Pierce','Shift','Timing','Focus','Snare','Renewal','Execution','Shelter'];
export default techniques.map(({code,n,arts,owner})=>{
  const named=(title,spec)=>owner+' · '+n+' · '+title+'|'+spec;
  const shared=['Sorcerer','Reverse Cursed Technique','Domain Amplification','Simple Domain'].includes(n);
  const [first,early,mid,late]=arts.map(a=>shared?owner+' · '+a:a);
  const training=code.startsWith('gw_') ? [first,early,named('Mastery','P matk%8')] :
    code.startsWith('ga_') ? [first,named('Discipline','P mpregen%1'),early,mid,named('Focus Training','P mdef+5')] :
    [first,named('Discipline','P matk%6'),early,named('Instinct','P wis+2'),mid,
      named('Flow','P thrift%8'),named('Surge','b haste:2'),late];
  const element=affinity[code], gojo=owner==='Gojo';
  function specialize(skill){
    if(code.startsWith('gw_') && !skill.includes(' · ')) return skill;
    if(skill.includes('|P ')) return skill+' resist:'+element+':2 '+(gojo?'mp+2':'hp+2');
    return skill+' then>'+(element==='sonic'?'next4':'ward_'+element+':1')+','+(gojo?'mp1':'sp1');
  }
  return ['# '+code+' school:arcane',...training.flatMap((skill,j)=>[skill,...choice[j].map((spec,k)=>named(names[j*2+k],spec))]).map(specialize)].join('\n');
}).join('\n');
