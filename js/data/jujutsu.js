// Personal techniques can have several parents. Their tier controls slots
// and level cap, while mastery of every named parent controls eligibility.
export const personal = {}, roads = {}, techniques = [];
for (const who of ['gojo','sukuna']) {
  const gojo = who === 'gojo', owner = gojo ? 'Gojo' : 'Sukuna';
  const own = {}, mastery = {};
  personal[who] = {own, mastery};
  const sorcerer = gojo ? 'gb_six_sorcerer' : 'gb_curse_sorcerer';
  function teach(code,n,requires,arts,profile=1) {
    const [s,g] = [
      [[6,6,2,.35],{int:.55,wis:.35}],
      [[5,7,2,.35],{int:.65,dex:.25}],
      [[8,4,4,.55],{dex:.4,int:.35,con:.2}]
    ][profile];
    const row = {n,s,g,cast:['arcane'],arm:'cloth',w:['knuckles','wraps','staff'],
      d:'Study '+arts.map(a=>a.split('|')[0]).join(', ')+'.',requires};
    if (!requires.length) own[code.slice(3)] = {...row,adv:{}};
    else mastery[code] = row;
    techniques.push({code,n,arts,owner});
    return code;
  }
  teach(sorcerer,'Sorcerer',[],[
    gojo?'Cursed Energy Control|b empower:2:.3':'Cursed Reinforcement|b atk_up:3 def_up:3 quick',
    'Rapid Approach|b blink4 quick','Point Blank Barrage|s r1 x.65 *3','Black Flash|s r1 x2.1 crit35'
  ],0);
  const reverse = teach('ga_'+who+'_reverse','Reverse Cursed Technique',[sorcerer],
    ['Reverse Cursed Technique|h x2 +35 r3','Soul Repair|h x2.6 r2','Rebuild the Vessel|p a2 regen:4 shield:2'],0);
  const amplification = teach('ga_'+who+'_amplification','Domain Amplification',[sorcerer],
    ['Domain Amplification|b mdef_up:3 mindward:2 quick','Disrupt Technique|s r1 x1.7 silence1:2','Counterpressure|s self a2 x2 silence.7:2']);
  const simple = teach('ga_'+who+'_simple','Simple Domain',[sorcerer],
    ['Simple Domain|b shield:2 mindward:2','Compressed Barrier|p a2 def_up:3 mdef_up:3','Falling Blossom Emotion|p a2 shield:3 mindward:3'],0);
  const domain = teach('gw_'+who+'_domain','Domain Expansion',[sorcerer],gojo?
    ['Unlimited Void|s self a5 x2.2 +60 stun1:1 silence1:2 sure','Boundless Void|s self a6 x2.6 +90 slow1:1 stun1:1 silence1:2 sure']:
    ['Malevolent Shrine|s self a5 x.95 *3 slash bleed1:3 sure','Unsealed Shrine|s self a6 x.9 *4 def_down.5:1 slash bleed1:3 sure']);
  const jobs = gojo?['jb_martial','jb_arcane','jb_seer']:['jb_martial','jb_black','jb_red'];
  const road = [[sorcerer,15],['rb_human',5],[jobs[0],5]];
  if (gojo) {
    const infinity = teach('gb_infinity','Infinity',[],
      ['Infinity|b shield:3 mdef_up:3 quick','Folded Step|b blink7 quick','Interval|s self a2 x1.4 push3','Infinite Distance|b shield:4 mindward:4']);
    const eyes = teach('gb_six_eyes','Six Eyes',[],
      ['Six Eyes|P thrift%22 acc+9 mpregen%2','Read the Flow|s sure r7 x1.4 mark1:2','Perfect Focus|b empower:2:.4','Perfect Efficiency|P thrift%10 mpregen%3'],0);
    const red = teach('gb_reversal_red','Red',[],
      ['Reversal Red|s r6 a1 x1.35 push3','Repulsion|s self a2 x1.4 push2','Maximum Red|s def_down.5:1 r6 a2 x1.7 push4','Reversal Burst|s sure self a4 x2.8 push5']);
    const blue = teach('gb_lapse_blue','Blue',[],
      ['Lapse Blue|s r7 a1 x1.12 pull2','Blue Lapse Strike|s r2 x1.4 pull1','Maximum Blue|s slow.6:1 r8 a2 x1.5 pull3','Gravitational Collapse|s r9 a3 x2.4 pull4 root1:1']);
    const purple = teach('gw_hollow_purple','Hollow Purple',[red,blue],
      ['Hollow Purple|s r9 l9 x2.6 ign.45 sure','Unrestricted Purple|s self a5 x3.3 ign.5 uses1']);
    road.push([infinity,8],[eyes,7],[red,15],[blue,15],[purple,5],[domain,5],[reverse,10],[amplification,10]);
  } else {
    const cleave = teach('gb_cleave','Cleave',[],
      ['Shrine · Cleave|s r1 x1.7 ign.4 slash','Close Cut|s r1 x.95 *2 slash','Cleave the Guard|s def_down.6:2 r2 x2 ign.55 slash','Spiderweb|s self a3 x2.4 ign.5 slash'],2);
    const dismantle = teach('gb_dismantle','Dismantle',[],
      ['Dismantle|s x1.2 r7 slash bleed.65:2','Crosscut|s r6 x.8 *2 slash','Divine Arrow|s r8 a2 x1.6 fire burn1:3','Furnace Unbound|s fear.4:1 r9 a4 x2.8 fire burn1:4']);
    const shadows = teach('gb_ten_shadows','Ten Shadows',[],
      ['Divine Dogs|u sum:wolf:2:5 r4','Nue Lightning|s r6 lightning stun.5:1 x1.2','Merged Beast Agito|u sum:jj_agito:1:5 r4','Chimera Thunder|s r7 a3 x2.6 lightning stun.6:1']);
    const mahoraga = teach('ga_mahoraga','Mahoraga',[shadows],
      ['Mahoraga|u sum:jj_general:1:8 r5 uses1','Wheel of Adaptation|b shield:3 mdef_up:4 def_up:4','Eight-Handled Sword|s r2 x2.5 ign.5 slash'],2);
    const world = teach('gw_world_cutting_slash','World Cutting Slash',[cleave,dismantle,shadows,mahoraga],
      ['World Cutting Slash|s r9 l9 x3.2 ign1 slash sure','Sever Space|s r10 l10 x3.6 ign1 slash sure uses1']);
    road.push([cleave,15],[dismantle,15],[shadows,15],[mahoraga,10],[world,5],[domain,5],[simple,10]);
  }
  roads[who]={jobs,race:'rb_human',road};
}
