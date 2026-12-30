// Satoru Gojo's and Ryomen Sukuna's own classes, and the order each takes them in. What the classes teach is in
// data/kits/guest_gojo.js and data/kits/guest_sukuna.js; data/guests.js puts them in the class tree.
// A personal technique can have several parents. Its tier (gb_ ga_ gw_) says how many levels it has and how often it
// teaches; every class in its `requires` must be full before it can be taken.
export const personal = {}, roads = {};
for (const who of ['gojo','sukuna']) {
  const gojo = who === 'gojo';
  const own = {}, mastery = {};
  personal[who] = {own, mastery};
  const sorcerer = gojo ? 'gb_six_sorcerer' : 'gb_curse_sorcerer';
  function teach(code,n,requires,d,profile=1) {
    const [s,g] = [
      [[6,6,2,.35],{int:.55,wis:.35}],
      [[5,7,2,.35],{int:.65,dex:.25}],
      [[8,4,4,.55],{dex:.4,int:.35,con:.2}]
    ][profile];
    const row = {n,s,g,cast:['arcane'],arm:'cloth',w:['knuckles','wraps','staff'],d,requires};
    if (!requires.length) own[code.slice(3)] = {...row,adv:{}};
    else mastery[code] = row;
    return code;
  }
  teach(sorcerer,'Sorcerer',[],gojo?
    'The cursed energy that everything else he does is made of. He strikes with it up close and wastes almost none.':
    'A thousand years of fighting with cursed energy. He is stronger, faster and harder to hurt, and he frightens whoever stands near him.',0);
  const reverse = teach('ga_'+who+'_reverse','Reverse Cursed Technique',[sorcerer],gojo?
    'Cursed energy multiplied by itself until it heals. He mends himself and his friends, and burns curses and the undead with what is left over.':
    'Cursed energy turned to healing, and nearly all of it for himself. Whatever you cut off, he grows again, and he fights on while he does it.',0);
  const amplification = teach('ga_'+who+'_amplification','Domain Amplification',[sorcerer],gojo?
    'A barrier worn like a second skin. The spells that touch it come apart, and he puts out other people\'s techniques with his hands.':
    'An empty barrier wrapped round his fists. He reaches through shields and buffs, and shuts the mouths of those who cast.');
  const simple = teach('ga_'+who+'_simple','Simple Domain',[sorcerer],gojo?
    'A small circle with rules of its own. It keeps him and his friends safe from domains, from spells that take the mind, and from the first blow.':
    'The old defences against a domain. He guards with one pair of hands, strikes with the other, and hurts whoever leans on him.',0);
  const domain = teach('gw_'+who+'_domain','Domain Expansion',[sorcerer],gojo?
    'Unlimited Void: he opens a place where everybody but him understands everything at once and can do nothing about it.':
    'Malevolent Shrine: he sets his shrine down on the open field, and everything within reach of it is cut, turn after turn.');
  const jobs = gojo?['jb_martial','jb_arcane','jb_seer']:['jb_martial','jb_black','jb_red'];
  const road = [[sorcerer,15],['rb_human',5],[jobs[0],5]];
  if (gojo) {
    const infinity = teach('gb_infinity','Infinity',[],
      'The space between him and you, cut in half for ever. Blows slow down and stop before they reach him, and he steps across a street in one stride.');
    own.infinity.gives = { 1: ['k_infinity'] };
    teach('gb_six_eyes','Six Eyes',[],
      'Eyes that see cursed energy down to the last grain. He finds every weakness, hardly ever misses, and spends next to nothing.',0);
    const red = teach('gb_reversal_red','Red',[],
      'His technique turned inside out. It throws everything away from him: people, walls and the street they stood in.');
    const blue = teach('gb_lapse_blue','Blue',[],
      'His technique at its strongest pull. It drags foes together, holds them there and crushes them.');
    const purple = teach('gw_hollow_purple','Hollow Purple',[red,blue],
      'Red and Blue pushed into each other. What comes out weighs more than anything ought to, and leaves nothing behind it.');
    // (the owner: Infinity to 15 and not Six Eyes; one who came along the road before that: rpg/guests.js infinityRoad)
    road.push([infinity,15],[red,15],[blue,15],[purple,5],[domain,5],[reverse,10],[amplification,10]);
  } else {
    const cleave = teach('gb_cleave','Cleave',[],
      'The cut for whatever he can touch. It measures how tough you are and makes itself sharp enough.',2);
    const dismantle = teach('gb_dismantle','Dismantle',[],
      'The cut that flies. Nobody sees it, only what it did, and behind it comes the fire he keeps for afterwards.');
    const shadows = teach('gb_ten_shadows','Ten Shadows',[],
      'Beasts called up out of his own shadow: the dogs, the owl, the serpent, the elephant and the rest of the ten.');
    const mahoraga = teach('ga_mahoraga','Mahoraga',[shadows],
      'The last of the ten shadows, whom nobody had ever tamed. He comes when he is called, from the first level on, and he stays until somebody kills him. From the tenth level on nobody has to call him: he is there when the battle begins. The wheel over his head turns, and what hurt him once hurts him less.',2);
    mastery[mahoraga].gives = { 1: ['k_mahoraga'], 10: ['k_already_here'] };
    mastery[mahoraga].more = [1, 3, 5, 7, 9]; // at each of them, one of three for Mahoraga himself (data/general.js)
    const world = teach('gw_world_cutting_slash','World Cutting Slash',[cleave,dismantle,shadows,mahoraga],
      'A cut aimed at the space you stand in and not at you. No armour, shield or distance makes any difference to it.');
    road.push([cleave,15],[dismantle,15],[shadows,15],[mahoraga,10],[world,5],[domain,5],[simple,10]);
  }
  roads[who]={jobs,race:'rb_human',road};
}
