// The skills and passives of someone with no hands: a magical beast, a dragon, a beast in your service (Hamsuke). They
// may learn any class, and what a class teaches a body with a sword, a shield and a coat of plate it teaches theirs in
// another form: claws, teeth and tail strike the blows, the hide is the armour and the bulk is the shield. So nothing in
// the form asks for something held or worn, and nothing it says speaks of a weapon. The numbers are the skill's own.
// A form is a skill like any other, `<id>__paw`, with pawOf = the skill it comes from (rpg/character.js raceSwap gives
// it to whoever has no hands). A skill that is the same for both has no form. What is done with a bow, a gun, a whip,
// throwing blades, war fans or a flask stays beyond them (rpg/character.js handsNeed says so).
export const PAWS = {};

// id: 'Name|how it looks', either side left empty to keep what it had; a third part is the whole text of an older skill.
const T = {
  // Warrior
  brutal_hack: 'Brutal Rake', running_cut: 'Running Rake',
  earthshaker: '||Come down on the ground with your whole weight: every enemy in the 8 cells around you takes 90% damage (blunt), each with a 30% chance to be Stunned for 1 turn.',
  k_hands_like_shovels: 'Paws Like Shovels|', k_axe_over_the_shoulder: 'Rock Over the Shoulder|Kicked up from behind. It lands in front',
  // Knight
  k_shield_first: 'Head First|A step, a shove, and then the teeth', k_oath_cut: 'Oath Bite|There is a promise behind every one of them',
  heavy_armor_training: 'Hardened Hide||Your hide has grown as hard as plate: +2 defence. If you wear barding, it costs you only half its usual evasion penalty.',
  shield_bash: 'Brow Bash||Put your head down and slam one adjacent enemy with your brow and all your bulk: 70% damage (blunt), and they are knocked back 1 cell. 45% chance to stun them, so they lose their next turn.',
  k_shield_arm: 'Shoulder Like a Door|Better things than you have run into it', k_lance_charge: 'Full Tilt|No horse, and no lance. It does not matter',
  k_break_the_guard: '|A whole paw, on the rim of the shield', k_raise_the_colours: '|Tied to the tail, where everybody can see them', k_hold_the_wall: '|Get in behind, all of you. It is a wide wall',
  k_plate_and_purpose: 'Hide and Purpose|', k_covering_shield: 'Covering Flank|', k_judgement_of_steel: 'Judgement of the Paw|', k_for_those_behind_me: '|Whatever is left goes in front of them',
  // Martial Artist
  palm_strike: 'Paw Strike', stunning_fist: 'Stunning Paw', unarmored: 'Bare-Hide Discipline', k_hard_knuckles: 'Hard Pads|', k_soft_hands: 'Soft Paws|Turn with the blow, and let it go by',
  k_coiled_snake: '|Two claws, three places', k_ten_thousand_strikes: '|The same swipe, every morning, for years', k_hundred_step_fist: 'Hundred-Step Paw|The paw stops. The blow does not', k_heart_stopper: '|One paw, flat, over the heart',
  // Monk, and what a Monk wakes to
  k_nothing_to_hit: '|The long grass moves. There is nobody in it', k_nine_open_palms: 'Nine Open Paws|', k_river_of_hands: 'River of Paws|', k_empty_sleeve: 'A Tuft of Fur|You had her. No, you had some of the fur',
  k_returning_palm: 'Returning Paw|', k_palm_of_the_empty_room: 'Paw of the Empty Room|',
  k_she_was_never_here: '|Two eyes, by a lantern, and then nobody', k_lotus_unfolding: '|Every petal is an open paw', k_turn_the_whole_river: '|She put one paw in it, and it thought again', k_palm_through_smoke: 'Paw Through Smoke|',
  k_buddhas_closed_fist: 'Buddha\'s Closed Paw|A paw that has not been closed in thirty years', k_one_finger: 'One Claw|',
  // Brawler
  k_heel_to_the_knee: 'Tail to the Knee|', k_elbow_knee_elbow: 'Paw, Tail, Paw|', k_the_whole_fist: 'The Whole Paw|', k_rings_on_every_finger: 'Claws on Every Toe|',
  k_bottle_and_boot: 'Brow and Barrel|', k_cartmans_hands: 'Carthorse Shoulders|He used to pull them', k_eat_dirt: '|A pawful of it, and then the paw', k_forearms_like_fence_posts: 'Legs Like Fence Posts|',
  k_lipstick_and_knuckles: 'Red Teeth, Red Claws|It was berries. She says that it was berries', k_knockout_kiss: 'Knockout Nuzzle|On the cheek, with her forehead', k_dust_in_her_hair: 'Dust in Her Fur|',
  // Grappler
  k_wrist_lock: 'Jaw Lock|', k_arm_bar: 'Arm in the Teeth|', k_scissor_fall: 'Barrel Roll|Her back, your front, the floor', k_choke_out: '|One paw. Shh', k_pinned: '|She looks up, and nods the others over',
  k_small_hands_long_reach: 'Short Legs, Long Tail|', k_knee_elbow_floor: 'Paw, Shoulder, Floor|', k_hammer_throw: 'Swung by the Collar|', k_come_here: '|By the collar, in his teeth', k_spine_against_the_knee: 'Spine Against the Floor|It is only a floor. He is on top of you',
  k_hands_that_hold_mountains: 'Paws That Hold Mountains|', k_room_for_all_of_you: '|There is more of him than you would think', k_hands_off: 'Paws Off|',
  // Berserker
  k_storm_of_hatchets: 'Storm of Claws|There were only two paws. It felt like more', k_axe_leads_he_follows: 'Nose Leads, He Follows|',
  // Warlord
  k_read_the_field: '|She had the wind of you an hour ago', k_won_beforehand: '|She walked all the way round them last night. Nobody woke', k_three_moves_ahead: '|You just did what she said that you would', k_now_all_of_you: '|A lifted ear',
  k_letters_from_everywhere: 'News From Everywhere|The crows tell her. So does your cook\'s cat', k_pins_and_ribbon: 'Pebbles in the Dirt|The red ones are you',
  k_hold_this_ground: '|He draws the line with a claw', k_old_campaigner: '|He has slept out in the rain for most of his life', k_on_my_mark: '|He brings his tail down', k_iron_discipline_of_the_line: '|Backs straight. Ears up. Breathe',
  k_empress_of_the_map: 'Empress of All of It|She has walked the whole way round the edge', k_total_victory: '|It was over last week. She could smell it', k_every_gate_at_once: '|She puts one ear down', k_terms_of_surrender: '|They are very reasonable. Lie down there',
  k_ink_before_blood: 'Names Before Blood|She has asked for all of yours. It is only polite', k_marry_him_or_burn_it: 'Come Along or Don\'t|You have till noon', k_pulls_the_banner_down: '|He wiped his paws on it',
  // Swordsman
  k_parry_and_answer: '|The claw is already where the blade will be', k_quarter_turn: '|The claw moved by the width of a coin, and it was enough', sword_sense: 'Claw Sense', weapon_mastery: 'Claw Mastery||Your claws, your teeth and your techniques (not spells) deal 10% more damage, and your critical-hit chance rises by 3%.', k_whetted_edge: 'Whetted Claws|An hour every evening, on the same tree', k_blade_and_breath: 'Claw and Breath|',
  // Lancer
  k_long_thrust: 'Long Reach|All leg and all claw', k_butt_and_point: 'Claw and Tail|', k_spear_drill: 'Pounce Drill|', k_hook_the_leg: '|Pull, and then the teeth', k_pike_wall: 'Wall of Claws|', k_weight_behind_it: '|Two steps are worth a year of practice',
  k_running_lance: 'Running Leap|The claws first, and everything else behind them', k_take_the_high_line: '|Straight at the eyes',
  // Thief
  quick_fingers: 'Quick Paws', poison_blade: 'Poisoned Claw', knife_work: 'Claw Work', k_never_there: '|A tuft on a thorn, that is all you saw',
  // Red Mage and the healers
  k_spell_and_steel: 'Spell and Claw|', k_firebolt: '|From between the ears', k_battle_casting: '|In the thick of it, and while running', k_haste_of_hands: 'Haste of Paws|', k_lunge_and_flare: '|The teeth, and behind them the fire', k_spellblade_drill: 'Spellclaw Drill|Neither paw waits for the other',
  enchant_weapon: 'Flame Claws', k_riposte_of_light: '|Parry with a paw. Answer with the other thing', k_double_cast: '|Both paws at once', k_steady_hands_of_mercy: 'Steady Paws of Mercy|',
  // Ranger: what needs no bow
  k_quick_draw_shot: 'Quick Stone|Kicked up before you saw the paw move', k_rain_on_the_plain: '|Every stone on the hillside, in one minute',
  // of the other advancements: a name that would come out wrong
  k_hammer_it_flat: 'Pound It Flat|', k_hammer_the_drum: '|', k_rain_on_steel: '|', k_chain_of_steel: 'Chain of Claws|', k_sword_that_cut_the_sky: 'Claw That Cut the Sky|',
};
// for the names nobody has written one for, if the skill is a blow or asked for something held or worn
const NAMES = [[/\b(?:great|long|short)?swords?\b|\bblades?\b|\bkatanas?\b|\brapiers?\b|\bspears?\b|\blances?\b|\bpikes?\b|\bhalberds?\b|\bkni(?:fe|ves)\b|\bdaggers?\b|\bsteel\b|\bfingers?\b|\bhatchets?\b/gi, 'Claw'], [/\baxes?\b|\bhammers?\b|\bmaces?\b|\bfists?\b|\bhands?\b|\bpalms?\b|\bknuckles?\b/gi, 'Paw'], [/\bshields?\b|\barmou?r\b|\bplate\b|\bmail\b/gi, 'Hide']];
const HELD = /\b(?:swords?|blades?|shields?|axes?|hatchets?|hammers?|armou?r|plate|mail|strap|steel|gloves?|gauntlets?|boots?|hands?|fists?|fingers?|knuckles?|elbows?|arms?|sleeves?|hilt|sheath|scabbard|katana|rapier|staff|spears?|lance|pike|halberd|hat|cloak|coat|skirt|robe|lipstick|wrist|palms?|thumb|knife|knives|dagger)\b/i;

// What an effect line says of someone with no hands. (rpg texts: data/raceclass.js modsText, data/kitlang.js, the older skills' own)
const SAY = [
  [/^(?:Magical Beast|Warbeast|Elder Beast)\. |^Needs [^.(]*(?:\([^)]*\)[^.]*)?\. | Struck from the sheath[^.]*\.| Needs a (?:melee weapon|blade or point)[^.]*\./g, ''],
  [/^(?:While you wear|In|With) (?:a |an )?(?:medium or heavy armour|sword|katana|shield|melee weapon|dagger or kunai|spear, halberd or javelin|two-handed weapon|bare fists)[^:,]*[:,] (.)/, (_, x) => x.toUpperCase()],
  [/(?:While your body slot holds nothing heavier than cloth[^:]*|Nothing heavier than cloth|In cloth or nothing|In light armour or none|While you wear light armour or none):/, 'With no heavy barding on:'],
  [/ \(trained footwork turns blows that armour would stop\)/, ''],
  [/\(With a shield, (\d)/, '($1'],
  [/([\d.]+%) weapon damage/g, '$1 damage'], [/% damage as (\w+) damage/g, '% $1 damage'], [/\+([\d.]+%) damage(?= and critical chance)/g, '+$1 claw and bite damage'],
  [/([Ww])eapon damage/g, (_, w) => (w === 'W' ? 'Claw and bite damage' : 'claw and bite damage')],
  [/([Ee])very weapon hit deals/g, '$1very hit of your claws and teeth deals'], [/weapon hits heal you/g, 'your claws and teeth heal you'], [/Weapon hits heal you/g, 'Your claws and teeth heal you'], [/weapon hits that/g, 'hits that'], [/weapon hits/g, 'your hits'], [/Weapon hits/g, 'Your hits'],
  [/within reach of your weapon/g, 'within your reach'], [/a normal hit with what you are holding/g, 'a normal hit of your claws'], [/, for the weapon you hold/g, ''], [/it grows with what your weapon asks for/g, 'it grows as you level up'],
  [/Weapon and spell at once/, 'Claw and spell at once'], [/makes your blade move before you do/, 'makes your claws move before you do'], [/Your weapon burns/, 'Your claws burn'], [/every weapon hit also/, 'every hit also'], [/Your blade is always/, 'Your claws are always'], [/Fast hands/, 'Fast paws'], [/then the blade/, 'then the claws'], [/Heavy armour slows you/, 'Heavy barding slows you'], [/heavy armour slows you/, 'heavy barding slows you'],
  [/open-palm strike/g, 'open-pawed strike'], [/open palm/g, 'open paw'], [/Two fingers into/g, 'Two claws into'], [/Chop into an adjacent enemy without finesse/, 'Rake an adjacent enemy without finesse'], [/and cut as you pass/, 'and rake as you pass'],
];
export const pawText = (s) => SAY.reduce((t, [a, b]) => t.replace(a, b), s);

// asks for what only hands can hold, whatever its claws are worth
const HANDS_ONLY = /^(?:bow|gun|pistol|whip|shuriken|kunai|fans|cards|instrument)$/;
const beyond = (A) => A.requires?.weapon && !A.requires.unarmed && A.requires.weapon.every((w) => HANDS_ONLY.test(w) || w === 'javelin') || ['ranged', 'bow', 'gun', 'thrown', 'whip', 'fans', 'dual', 'worship'].includes(A.mods?.when) || A.mods?.twoWeapon || A.tk || ['song', 'alchemy', 'worship', 'trick'].includes(A.school);
const BARDING = new Set(['unarmoured', 'light']); // the one thing some of them do wear

// The form of one skill, or null if it would be the same. lines: what a kit skill's card says (data/treekit.js kitLines).
export function pawForm(id, A, lines) {
  if (!A || beyond(A)) return null;
  const base = A.darkOf || id, [name, look, desc] = (T[id] || T[base] || '').split('|'), needs = !!A.requires, when = A.mods?.when, drop = when && !BARDING.has(when);
  const own = T[id] || T[base], held = !own && (needs || drop), shield = when === 'shield' || A.requires?.shield; // (a foe's shield is still a shield)
  const F = { ...A };
  if (needs) delete F.requires;
  if (A.mods && (drop || name)) { F.mods = { ...A.mods }; if (drop) delete F.mods.when; }
  if (name) F.name = name + (/ \(dark\)$/.test(A.name) ? ' (dark)' : '');
  else if (held) F.name = NAMES.reduce((n, [a, b]) => b === 'Hide' && !shield && when !== 'armoured' ? n : n.replace(a, (w) => (/s$/i.test(w) && b !== 'Hide' ? `${b}s` : b)), A.name).replace(/\b(\w+) \1\b/g, '$1');
  if (look) F.look = look; else if (held && A.look && HELD.test(A.look)) F.look = '';
  if (name && F.mods?.knacks) F.mods.knacks = F.mods.knacks.map((K) => (K.by ? { ...K, by: F.name } : K)); // (a passive says its name when it does something)
  F.paw = true; F.pawOf = id;
  F.desc = desc || pawText(A.kit ? lines(F).map(([t]) => t).join(' ') + (F.look ? ` ${F.look}.` : '') : (drop ? (A.desc || '').replace(/^While you hold [^:]*: (.)/, (m, c) => c.toUpperCase()) : A.desc || ''));
  const same = F.name === A.name && !needs && !drop && (F.look || '') === (A.look || '') && (A.kit ? lines(A).every(([t, h]) => pawText(t) === t && (!h || pawText(h) === h)) && !BARDING.has(when) : F.desc === A.desc);
  return same ? null : F;
}
// Every form there is, for the skills in ids; put with the rest (data/abilities.js).
export function readPaws(ABILITIES, ids, lines) {
  for (const id of ids) { const F = !PAWS[id] && pawForm(id, ABILITIES[id], lines); if (F) { ABILITIES[`${id}__paw`] = F; PAWS[id] = `${id}__paw`; } }
}
// The short lines only a body with no hands is born to (data/oldraces.js, data/roll_racial.js): their words are theirs already
export const PAW_LINES = ['young_dragon', 'dragon_lord', 'wyrm_ravager', 'frostwyrm_sorcerer', 'magical_beast', 'elder_beast'];
export const PAW_OWN = ['rime_breath', 'freezing_fang', 'rime_cloud', 'wing_buffet', 'dragons_tail', 'wyrm_rake', 'rending_bite', 'wyrm_thrash', 'pounce_and_pin', 'heavy_paw'];
export const PAW_TEXTS = T; // (tests/paws.test.mjs)
