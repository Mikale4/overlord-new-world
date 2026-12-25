// The Wyrmling's elements (the Dragonkin's dragon line, data/tree.js ra_wyrmling, rw_true_dragon): which dragon one is,
// picked on becoming a Wyrmling and kept for good (c.element). It decides what the breath does, what the scales turn,
// which attribute grows, and the colours of the body, the wings and the dragon itself. And the Dragon Form both have:
// a few turns at a time for a Wyrmling, for as long as they like for a True Dragon. All of it this game's own.
import { readSkill } from './kitlang.js';

export const WYRM = { ra_wyrmling: 1, rw_true_dragon: 1 };
// d: the energy of it (rpg/combat.js) · g: the attribute that grows · base, belly, ridge, wing, horn, eye: its colours
export const ELEMENTS = {
  fire: { n: 'Fire', d: 'fire', g: 'str', base: 0xa82a1e, belly: 0xd88a3a, ridge: 0x5a1a14, wing: 0xb83424, horn: 0x3a3030, eye: 0xffd030, text: 'Breath that burns, and goes on burning.' },
  frost: { n: 'Frost', d: 'cold', g: 'con', base: 0xa8cce0, belly: 0xeef6fa, ridge: 0x4a86b0, wing: 0x7ab4d8, horn: 0xe8f4fa, eye: 0x60e0ff, text: 'Breath that slows, and sometimes freezes them where they stand.' },
  lightning: { n: 'Lightning', d: 'lightning', g: 'dex', base: 0x3a5ac0, belly: 0xc8b060, ridge: 0x1e2c6a, wing: 0x4a6ae0, horn: 0xe8c850, eye: 0xfff080, text: 'Breath that can stun.' },
  venom: { n: 'Venom', d: 'acid', g: 'int', base: 0x3e7a34, belly: 0xc8d068, ridge: 0x1e4420, wing: 0x5a9a3a, horn: 0x2a3420, eye: 0xd8ff40, text: 'Breath of acid, and poison that stays after it.' },
  holy: { n: 'Holy', d: 'holy', g: 'wis', base: 0xe8d8a0, belly: 0xfffaf0, ridge: 0xc89a30, wing: 0xf4e4b0, horn: 0xffffff, eye: 0xffe060, text: 'Breath that blinds, and does half as much again to the undead.' },
  shadow: { n: 'Shadow', d: 'negative', g: 'cha', base: 0x2a2436, belly: 0x5a4a78, ridge: 0x120e1c, wing: 0x3a2c56, horn: 0x8a70b8, eye: 0xc060ff, text: 'Breath that takes the strength out of their arms.' },
};
export const elementOf = (c) => (ELEMENTS[c?.element] ? c.element : (c?.classes?.ra_wyrmling | 0) > 0 ? 'fire' : null);
// A share of each level's growth goes to the element's own attribute.
const SHARE = 0.2;
export function elementGrowth(g, el) {
  const E = ELEMENTS[el];
  if (!E) return g;
  const sum = Object.values(g).reduce((a, b) => a + b, 0), out = Object.fromEntries(Object.entries(g).map(([a, v]) => [a, Math.round(v * (1 - SHARE) * 100) / 100]));
  out[E.g] = Math.round(((out[E.g] || 0) + sum * SHARE) * 100) / 100;
  return out;
}

// What the line's fire is in the other five. [the fire skill's name, his or hers class, { element: 'a line of data/kitlang.js' }]
const A = 'ra_wyrmling', W = 'rw_true_dragon';
export const FORMS = [
  ['Proper Breath', A, {
    frost: 'First Frost|s x1.3 cone3 cold slow.5:2 many>!frozen.2:1|He breathed on the window, and there were ferns. Then he breathed on you',
    lightning: 'A Bit of a Shock|s x1.3 cone3 lightning stun.15:1 many>!mark:2|His hair stood up as well. He was as surprised as you were',
    venom: 'Bad Breath|s x1.3 cone3 acid poison.7:4 many>!ground:brambles:2|He has been told about it. He has been told from a long way off',
    holy: 'Yawn at Cockcrow|s x1.3 cone3 holy vs:undead:1.5 blind.35:2 many>!ground:holy:2|He only opened his mouth, and it was morning in there',
    shadow: 'Breath of the Cellar|s x1.3 cone3 negative atk_down.5:3 many>!ground:unholy:2|It smells of potatoes, and of something behind the potatoes',
  }],
  ['Thicker Scales', A, {
    frost: 'Rime on the Scales|P def+4 resist:cold:35 hurt.2>!slow:1|He does not feel it. He would lend you his coat, if he had one',
    lightning: 'Copper Scales|P def+4 resist:lightning:35 hurt.2>!mark:1|They stand him on the church roof in bad weather. He rather likes it',
    venom: 'Scales Like Bottles|P def+4 resist:acid:35 hurt.2>!poison:2|Nothing that he eats agrees with him, and he does not mind',
    holy: 'Gilt Scales|P def+4 resist:holy:35 hurt.2>!blind:1|The priest has asked him, twice, to come and stand in the window',
    shadow: 'Scales Like Slate|P def+4 resist:negative:35 hurt.2>!atk_down:1|He stood against the wall, and after a while there was only the wall',
  }],
  ['Out It Comes', A, {
    frost: 'Out Comes the Winter|s x2 cone4 cold slow.7:2 frozen.2:1 slow>x1.25 many>def_up:2|The puddles went first. You were standing in one',
    lightning: 'Out It Cracks|s x2 cone4 lightning stun.25:1 wet>x1.25 many>def_up:2|You saw it, and then you heard it, and by then it was not news',
    venom: 'Out Comes the Green|s x2 cone4 acid poison.9:4 poison>x1.25 many>def_up:2|The grass went brown, and then it went black, and then it went',
    holy: 'Out Comes the Sun|s x2 cone4 holy vs:undead:1.5 blind.5:2 blind>x1.25 many>def_up:2|It was half past two in the morning',
    shadow: 'Out Goes the Light|s x2 cone4 negative atk_down.7:3 ill>x1.25 many>def_up:2|All the lamps leaned over to look at him, and went out',
  }],
  ['Down the Red Lane', A, {
    frost: 'Cold Supper|m x2.6 cold steal.3 need:none|He likes them chilled',
    lightning: 'Swallowed a Storm|m x2.6 lightning steal.3 need:none|It tasted of pennies',
    venom: 'Never Chews|m x2.6 acid steal.3 need:none|It does itself, in there',
    holy: 'Says Grace|m x2.6 holy steal.3 need:none|He did. It was a short one',
    shadow: 'Dark Down There|m x2.6 negative steal.3 need:none|There was somebody else in there already. He had not got a match either',
  }],
  ['Little Hot Breath', A, {
    frost: 'Her Name in the Frost|s x1.2 r5 cold slow.5:2 hit>!def_down:1|She wrote it on you with one finger',
    lightning: 'Spark off the Tongue|s x1.2 r5 lightning stun.15:1 hit>!def_down:1|She only said the one word',
    venom: 'Green Kiss|s x1.2 r5 acid poison.7:4 hit>!def_down:1|She blew it to you, off her hand, and it got there',
    holy: 'Small Bright Breath|s x1.2 r5 holy vs:undead:1.5 blind.35:2 hit>!def_down:1|It went off across the dark like somebody carrying a lamp',
    shadow: 'Whisper of Soot|s x1.2 r5 negative atk_down.5:3 hit>!def_down:1|You did not hear what she said. Your knees did',
  }],
  ['Ember-Throated', A, {
    frost: 'Winter in Her Throat|P matk%7 dtype:cold:8 cast3>!slow:1|She said good morning, and it snowed a little',
    lightning: 'Thunder in Her Throat|P matk%7 dtype:lightning:8 cast3>!mark:1|When she clears it, people bring in the washing',
    venom: 'Nightshade in Her Throat|P matk%7 dtype:acid:8 cast3>!poison:2|She sang to a vase of roses, once',
    holy: 'Dawn in Her Throat|P matk%7 dtype:holy:8 cast3>!blind:1|She hums, and the candles burn straighter',
    shadow: 'Midnight in Her Throat|P matk%7 dtype:negative:8 cast3>!atk_down:1|The dog will not stay in while she is singing',
  }],
  ['Smoke Ring', A, {
    frost: 'Frost Ring|d a1 r5 blind.6:2 slow.4:2 then>haste:1|It hung there, and you walked into it, and your eyelashes stuck',
    lightning: 'Ring of Sparks|d a1 r5 blind.6:2 slow.4:2 then>haste:1|You go on seeing it for a good while afterwards, whichever way you look',
    venom: 'Ring of Fumes|d a1 r5 blind.6:2 slow.4:2 then>haste:1|It makes your eyes run, and then it makes you walk into things',
    holy: 'Ring of Light|d a1 r5 blind.6:2 slow.4:2 then>haste:1|It would have fitted a saint. It was rather tight on you',
    shadow: 'Ring of Dusk|d a1 r5 blind.6:2 slow.4:2 then>haste:1|It was quite round, and there was nothing at all in the middle',
  }],
  ['Shine', A, {
    frost: 'Snow Light|p a2 mdef_up:3 atk_up:3:.25 ward_cold:3|Everything looks cleaner in it',
    lightning: 'Storm Light|p a2 mdef_up:3 atk_up:3:.25 ward_lightning:3|Everybody\'s hair went up. You felt that you could do anything',
    venom: 'Green Shade|p a2 mdef_up:3 atk_up:3:.25 ward_acid:3|It is quite safe for as long as she says so',
    holy: 'Church-Window Light|p a2 mdef_up:3 atk_up:3:.25 ward_holy:3|You were red, and he was blue, and you all felt a good deal better',
    shadow: 'Good Dark|p a2 mdef_up:3 atk_up:3:.25 ward_negative:3|Not the bad sort. The sort that you pull up round your ears',
  }],
  ['Down Out of the Sun', A, {
    frost: 'Down Out of the Snow|m x2.4 c8 cold crit15 need:none|You cannot see a white dragon in it. That is rather the point of one',
    lightning: 'Down with the Thunder|m x2.4 c8 lightning crit15 need:none|You were counting, to see how far off she was. You had got to one',
    venom: 'Up Out of the Marsh|m x2.4 c8 acid crit15 need:none|You had thought that it was a log',
    holy: 'Down with the Daylight|m x2.4 c8 holy crit15 need:none|There was a break in the clouds, and she was in it',
    shadow: 'Down Without the Moon|m x2.4 c8 negative crit15 need:none|There was a piece of the sky with no stars in it. It got bigger',
  }],
  ['Sky Breath', A, {
    frost: 'Snow from Where She Is|s x1.8 a2 r7 cold slow.7:2 many>!frozen.2:1 hit>!def_down:1|Every flake is different. There were a great many',
    lightning: 'Forked, Twice|s x1.8 a2 r7 lightning stun.25:1 many>!mark:2 hit>!def_down:1|It could not make up its mind, and so you both had it',
    venom: 'Soft Green Rain|s x1.8 a2 r7 acid poison.9:4 many>!ground:brambles:2 hit>!def_down:1|It was lovely, for about as long as it took to get through your hat',
    holy: 'Sky Opens|s x1.8 a2 r7 holy vs:undead:1.5 blind.5:2 many>!ground:holy:2 hit>!def_down:1|Only a little way. It was quite enough',
    shadow: 'Night, Falling|s x1.8 a2 r7 negative atk_down.7:3 many>!ground:unholy:2 hit>!def_down:1|People say that it does. They do not expect it to land',
  }],
  ['Fire That Does Not Go Out', W, {
    frost: 'Snow That Does Not Melt|P dtype:cold:18 regen%2 matk%10|There is a valley that he slept in, one summer. The sheep still go round it',
    lightning: 'Weather Goes Where He Goes|P dtype:lightning:18 regen%2 matk%10|It has been raining on the same village since he was born there',
    venom: 'Nothing Grows There Now|P dtype:acid:18 regen%2 matk%10|He lay down beside a pond for an afternoon. It used to be a pond',
    holy: 'Sun Does Not Set on Him|P dtype:holy:18 regen%2 matk%10|He has a field of barley that has come up four times this year',
    shadow: 'Shadow with No Edges|P dtype:negative:18 regen%2 matk%10|You cannot find where he stops. It is worse at teatime',
  }],
  ['Breath of the Old Kings', W, {
    frost: 'Breath of the First Winter|s x3 cone5 cold slow1:2 frozen.25:1 def_down.6:3|The river stopped where it was. So did the ducks',
    lightning: 'Breath of the Old Thunder|s x3 cone5 lightning stun.4:1 def_down.6:3|Every bell in the valley rang, and nobody was near them',
    venom: 'Breath of the Deep Marsh|s x3 cone5 acid poison1:4 def_down.6:3|There was some armour left. It was mostly buckles',
    holy: 'Breath of the First Dawn|s x3 cone5 holy vs:undead:1.5 blind.7:2 def_down.6:3|Everything had a shadow, and then nothing did',
    shadow: 'Breath of the Old Dark|s x3 cone5 negative atk_down1:3 def_down.6:3|It had been waiting there since before there were candles',
  }],
  ['Burn the Sky Blue', W, {
    frost: 'Night of the Long Ice|s x2.3 a3 r9 cold slow1:2 frozen.25:1 many>mp10 slow>x1.2|In the morning there were such a lot of statues',
    lightning: 'Every Bolt She Has|s x2.3 a3 r9 lightning stun.35:1 many>mp10 wet>x1.2|You could have read a book by it',
    venom: 'Let It All Go Green|s x2.3 a3 r9 acid poison1:4 many>mp10 poison>x1.2|The crows sat in the trees, and then they fell out of them',
    holy: 'All the Stars Came Down|s x2.3 a3 r9 holy vs:undead:1.5 blind.7:2 many>mp10 blind>x1.2|They had been told to look up. They cannot stop seeing it',
    shadow: 'Put the Sky Out|s x2.3 a3 r9 negative atk_down1:3 many>mp10 ill>x1.2|There was a small noise, like somebody pinching a wick',
  }],
];

// The form itself: a skill everyone of the line has from the first level, over and above the three they choose from.
export const FORM_TURNS = 4;
export const FORM = { atk: 0.25, def: 0.25, move: 1, eva: -5 }; // rpg/combat.js, while the status 'dragon' lasts
export const formHit = (lvl) => Math.round(3 + lvl * 0.45); // the element in every blow that lands
const formText = (long) => `You are the dragon: +25% damage, +25% defence and magic defence, one cell further each turn, no fear, −5 evasion, and every blow you land carries your element. Your gear is put away and lends its strength: the weapon to the claws, the armour to the scales.${long ? ' It lasts until you put it away. Outside battle too: you go half as fast again over open country, monsters notice you from further off, and it folds itself away indoors and in settlements.' : ''}`;
export const FORM_ABILITIES = {
  dragon_form: { name: 'Dragon Form', kind: 'buff', school: 'racial', sp: 8, cd: 7, target: 'self', selfStatus: [['dragon', 1, FORM_TURNS]], desc: formText(false) },
  true_dragon_form: { name: 'Dragon Form (at will)', kind: 'buff', school: 'racial', sp: 0, cd: 1, quick: true, field: true, wyrmForm: true, target: 'self', selfStatus: [['dragon', 1, 99]], desc: formText(true) },
};
export const formOf = (c) => ((c?.classes?.rw_true_dragon | 0) > 0 ? 'true_dragon_form' : (c?.classes?.ra_wyrmling | 0) > 0 ? 'dragon_form' : null);

// Read by data/treekit.js: the skills of the five other elements, and WYRM_FORMS[element][fire skill's id] = their id.
export const WYRM_FORMS = { frost: {}, lightning: {}, venom: {}, holy: {}, shadow: {} };
export function readForms(add, slug, o) {
  for (const [name, cls, L] of FORMS) for (const [el, line] of Object.entries(L)) {
    const [id, S] = readSkill(line, o);
    WYRM_FORMS[el][slug(name)] = add(id, Object.assign(S, { by: cls, element: el, formOf: slug(name) }));
  }
}
