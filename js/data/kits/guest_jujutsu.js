import { techniques } from '../jujutsu.js';

const choice=[
  ['s r6 x1.25 mark.7:2','b haste:2 quick'],
  ['P eva+5','P mdef+5'],
  ['s self a2 x1.1 push2','h x1.4 r3'],
  ['P mp%8','P def+5'],
  ['s r7 x1.6 ign.25','b blink5 quick'],
  ['P crit+6','P acc+7'],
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
    [first,named('Discipline','P matk%6'),early,named('Instinct','P eva+5'),mid,
      named('Flow','P thrift%8'),named('Surge','b haste:2'),late];
  return ['# '+code+' school:arcane',...training.flatMap((skill,j)=>[skill,...choice[j].map((spec,k)=>named(names[j*2+k],spec))])].join('\n');
}).join('\n');
