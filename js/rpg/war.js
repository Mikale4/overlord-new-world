// The war on the Katze Plains. Between the Kingdom's muster (day 150) and the Sorcerer King's spell (day 160) the
// two armies face each other across the plain, and the camps' battle orders send companies out to fight: field
// battles between two lines of soldiers under their banners, with the party in among them (combat.js warSetup:
// morale, routs, holding out, getting away). On the day itself a soldier of the Royal Army caught in the rout can
// try to lead the men around them out of it (ESCAPE). Pure rules on the save state S; game.js runs the battles.
import { MONSTERS } from '../data/monsters.js';
import * as CH from './character.js';

const DAY = 86400, HOUR = 3600;
const day = (t) => Math.floor(t / DAY);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const MUSTER = 150, MASSACRE = 160;
// The camps: the Kingdom's on the west of the plain, the Empire's on the east. Battle orders are posted on the
// board at the back of each command pavilion (world/structures.js katzeCampPlan); back: where the company falls
// out on the lane beside the pavilion when it marches home.
export const CAMPS = {
  kingdom: { name: 'the Royal Army\'s camp', x: 790, z: 878, board: [790, 881], back: [797, 878] },
  empire: { name: 'the Imperial camp', x: 968, z: 846, board: [968, 849], back: [975, 846] },
};
// How strong each kind of soldier can be, whoever they face: a levy is a farmer with a spear, a knight captain is not.
export const LV = {
  levy: [1, 8], soldier: [3, 16], guard: [5, 20], kingdom_archer: [3, 16], kingdom_knight: [6, 24], kingdom_standard: [4, 18],
  imperial: [5, 26], imperial_archer: [5, 24], imperial_mage: [6, 26], imperial_standard: [6, 26], imperial_captain: [9, 30], horror: [90, 90],
  // Carne (STORY below): the villagers stay villagers, Enri's goblins stay her goblins, and the army of the Goblin
  // General's horn is stronger than any of Prince Barbro's men (the Redcaps most of all)
  carne_militia: [2, 8], hobgoblin: [5, 14], goblin_archer: [4, 12], goblin_shaman: [5, 14],
  goblin_heavy: [10, 30], goblin_bowman: [8, 28], goblin_mage: [9, 30], goblin_cleric: [9, 30], redcap: [20, 45],
  // the Holy Kingdom (STORY below): its people are as strong as they are, whoever fights beside them
  remedios: [31, 31], gustav: [22, 22], neia: [12, 12], holy_paladin: [12, 24], holy_soldier: [5, 14], holy_archer: [5, 14], holy_priest: [9, 20], wall_soldier: [7, 18],
  // the Kingdom's war (STORY below): a noble house's men, the Kingdom's border watch, and the Sorcerer Kingdom's dead
  // (a Death Knight is a Death Knight, whoever it walks with)
  skeleton_warrior: [4, 22], skeleton_archer: [4, 20], death_knight: [35, 35],
  // after the fall (STORY.refugees): men of a broken noble house turned robber, and the people they rob
  bandit: [3, 18], mercenary: [4, 24], merc_captain: [6, 30],
};
// rows of soldiers: [monster, level relative to the party's, how many, extra] (extra: name, standard, head, line: false)
const R = (mid, rel, n = 1, o = {}) => ({ mid, rel, n, ...o });

// The battles. side: whose army sends you. from: the first day the order is posted. hours: when the company marches.
// field: the middle of the field and the way the enemy lies from it. objective: 'break' (break their line), 'hold'
// (hold out for hold ticks, about 10 to a turn), 'head' (cut down their commander, and they break at once).
export const BATTLES = {
  pickets: {
    side: 'kingdom', from: 151, hours: [5, 11], title: 'Skirmish at the pickets', objective: 'break',
    field: { x: 885, z: 870, dir: { x: 1, z: 0 } },
    brief: 'Imperial scouts ride up to our pickets every morning and count our tents. The Marshal wants them taught a lesson. Your company goes out at first light, under the royal banner.',
    ally: [R('kingdom_standard', -2), R('soldier', -2, 4), R('kingdom_archer', -3, 2), R('levy', -6, 3)],
    enemy: [R('imperial_standard', -3), R('imperial', -4, 4), R('imperial_archer', -4, 2)],
    waves: [{ at: 32, from: 'far', units: [R('imperial', -4, 2)], text: 'Imperial riders gallop in from the east.' }],
    reward: { merit: 12, coin: 120, rep: 3 },
    won: 'The Imperial scouts broke and rode for their lines.', lost: 'The scouts drove the company back to the pickets.',
  },
  stakes: {
    side: 'kingdom', from: 153, hours: [7, 15], title: 'Hold the stakes', objective: 'hold', hold: 70,
    field: { x: 838, z: 878, dir: { x: 1, z: 0 } }, // the stake line itself (structures.js: x 838) between the two
    brief: 'The Imperial knights are testing the stake line east of the camp, a few lances at a time. Hold it until the reserve comes up. That is all that is asked of you: hold.',
    ally: [R('kingdom_standard', -2), R('soldier', -2, 4), R('kingdom_archer', -3, 3), R('levy', -6, 4)],
    enemy: [R('imperial', -4, 3), R('imperial_mage', -5)],
    waves: [
      { at: 25, from: 'far', units: [R('imperial', -4, 2), R('imperial_archer', -5)], text: 'A second troop of Imperial knights comes up at a trot.' },
      { at: 50, from: 'far', units: [R('imperial_standard', -4), R('imperial', -4, 2)], text: 'The Empire brings up a banner and more knights behind it.' },
    ],
    reward: { merit: 15, coin: 150, rep: 4 },
    won: 'The stake line held until the knights withdrew.', lost: 'The Imperial knights broke through the stakes before the reserve came up.',
  },
  raid: {
    side: 'kingdom', from: 156, hours: [21, 27], title: 'The night raid', objective: 'head', surprise: true, night: true,
    field: { x: 928, z: 847, dir: { x: 1, z: 0 } }, // among the tents of the forward post, west of the palisade
    brief: 'A knight captain of the Imperial Fourth Legion sleeps at the forward post with his standard. Take a few good men across in the dark, cut him down, and come back. The alarm will be up the moment the first sword is drawn.',
    ally: [R('soldier', -1, 4), R('kingdom_knight', 0)],
    enemy: [R('imperial_captain', 1, 1, { head: true, standard: true }), R('imperial', -4, 3)],
    waves: [
      { at: 20, from: 'far', units: [R('imperial', -4, 2)], text: 'Shouts across the post: the alarm is up.' },
      { at: 40, from: 'far', units: [R('imperial', -4, 2), R('imperial_archer', -4)], text: 'More knights come running, half armed.' },
      { at: 62, from: 'far', units: [R('imperial', -3, 3)], text: 'A whole troop is coming now, in good order.' },
    ],
    reward: { merit: 25, coin: 250, rep: 6 },
    won: 'Raiders from the Royal Army cut down an Imperial knight captain in his own camp.', lost: 'A night raid on the Imperial forward post was beaten off.',
  },
  outriders: {
    side: 'empire', from: 151, hours: [6, 12], title: 'Clear the outriders', objective: 'break',
    field: { x: 900, z: 862, dir: { x: -1, z: 0 } },
    brief: 'Kingdom outriders are watching our lines from the dry stream to the west. The legion commander wants them gone before the army moves. You are paid to be useful: be useful.',
    ally: [R('imperial_standard', -2), R('imperial', -2, 5), R('imperial_archer', -3)],
    enemy: [R('kingdom_standard', -3), R('soldier', -3, 4), R('kingdom_archer', -4, 3), R('kingdom_knight', -1)],
    waves: [],
    reward: { merit: 10, coin: 300, rep: 3 },
    won: 'Imperial knights and their hired blades scattered the Kingdom\'s outriders.', lost: 'The Kingdom\'s outriders beat off an Imperial patrol.',
  },
  levy: {
    side: 'empire', from: 153, hours: [8, 15], title: 'Break the levy', objective: 'break', karma: -3,
    field: { x: 885, z: 870, dir: { x: -1, z: 0 } },
    brief: 'A noble of the Kingdom has pushed his levies forward to prove something to his king: three hundred farmers with spears, and one man on a horse who thinks he is a general. Cut down the banner and they will run.',
    ally: [R('imperial_standard', -3), R('imperial', -4, 4), R('imperial_archer', -4, 2), R('imperial_mage', -4)],
    enemy: [R('kingdom_standard', -2), R('kingdom_knight', -1, 2), R('levy', -6, 12)],
    waves: [{ at: 28, from: 'far', units: [R('levy', -6, 6)], text: 'More levies are driven forward behind them.' }],
    reward: { merit: 14, coin: 360, rep: 4 },
    won: 'A Kingdom noble\'s levies broke and ran from the Imperial line.', lost: 'A mass of Kingdom levies overran an Imperial company.',
  },
  sortie: {
    side: 'empire', from: 156, hours: [10, 17], title: 'Hold against the sortie', objective: 'hold', hold: 80,
    field: { x: 915, z: 858, dir: { x: -1, z: 0 } },
    brief: 'The Kingdom is sending a sortie against our left, the Royal Guard at the front of it. Imperial knights do not give ground. Neither will you, for what we are paying you. Hold until the cavalry comes round their flank.',
    ally: [R('imperial_standard', -2), R('imperial', -2, 5), R('imperial_archer', -3, 2)],
    enemy: [R('kingdom_standard', -3), R('guard', -3, 3, { name: 'Royal Guard' }), R('kingdom_knight', -2, 2)],
    waves: [
      { at: 26, from: 'far', units: [R('soldier', -3, 4), R('kingdom_archer', -4, 2)], text: 'Kingdom foot come up behind the Guard.' },
      { at: 52, from: 'far', units: [R('kingdom_knight', -2, 2), R('soldier', -3, 2)], text: 'Mounted knights of the Kingdom join the push.' },
    ],
    reward: { merit: 18, coin: 450, rep: 5 },
    won: 'The Imperial left held against a sortie of the Royal Guard.', lost: 'A sortie of the Royal Guard drove in the Imperial left.',
  },
};
// The rout at Katze (day 160): the Dark Young come from the east, you lead the men around you out to the west.
// They are the size of houses and kill whatever they reach, but they wade through the dead slowly (pace): faster
// than a man stumbling blind on his own, slower than one who has somebody to follow. What matters is staying out of
// their way, and how many of the men strewn over the field you can gather up and keep with you while you do.
const DARK = { line: false, pace: { speed: 11, move: 3 } };
export const ESCAPE = {
  side: 'kingdom', title: 'Out of the slaughter', objective: 'escape',
  field: { x: 862, z: 872, dir: { x: 1, z: 0 } },
  ally: [R('soldier', -2, 4), R('levy', -6, 9)],
  enemy: [R('horror', 0, 3, DARK)],
  waves: [
    { at: 30, from: 'far', units: [R('horror', 0, 2, DARK)], text: 'Two more of the black shapes come up out of the dust behind the first.' },
    { at: 60, from: 'far', units: [R('horror', 0, 2, DARK)], text: 'And more. There is no end to them.' },
  ],
};

// Field battles of the story, outside the war on the plain (game/scenes.js starts them, and says what they are worth).
// Each is made for the save S and for how the event is going (o).
//
// The Third Battle of Carne Village (sim/director.js carne_third; the story's volume 9): Prince Barbro brings his
// army to Carne to take it from the Sorcerer King, and when his men close round the village Enri Emmot blows the
// second Horn of the Goblin General. Because she has led her goblins for months, it calls an army, not a troop. You
// fight at the south gate with the villagers (and her troop, if she has one) until it comes. o.horn: 'army' (the
// story), 'troop' (she never blew the first horn: this one calls the troop she should have had) or none (no Enri,
// no horn), and with nobody coming you need only hold until the prince gives it up. The field is the open ground
// south of the village fields, across the road from E-Rantel. Who stands where, and the order of things on the field,
// are this game's.
const TROOP = (S) => (S.flags?.['carne.goblins'] && S.npcs?.carne_goblin_0?.alive !== false
  ? [R('hobgoblin', -1, 1, { name: 'Jugem' }), R('goblin_shaman', -2, 1, { name: 'Kaijali' }), R('hobgoblin', -2, 2, { name: 'Goblin of Carne' }), R('goblin_archer', -2, 2, { name: 'Goblin Archer of Carne' })]
  : []);
export const STORY = {
  carne_third: (S, o = {}) => ({
    // with the army coming, break the prince's line; with nobody coming, hold the gate until he gives it up
    side: 'carne', title: 'The Third Battle of Carne Village', objective: o.horn === 'army' ? 'break' : 'hold', hold: o.horn === 'army' ? 0 : 70,
    field: { x: 470, z: 515, dir: { x: 0, z: 1 } },
    march: 'Prince Barbro\'s men come up the road from the south. You go out of the gate to meet them.',
    ally: [...TROOP(S), R('carne_militia', -6, 4)],
    enemy: [R('kingdom_standard', -3, 1, { name: 'Prince Barbro\'s Standard' }), R('kingdom_knight', -2, 2, { name: 'Knight of the Prince' }), R('soldier', -3, 5), R('kingdom_archer', -4, 2), R('levy', -6, 6)],
    waves: [
      { at: 22, flank: true, units: [R('soldier', -3, 2), R('levy', -6, 4)], text: 'More of the prince\'s men come round both sides of the palisade. Nobody in the village has anywhere left to run.' },
      ...(o.horn === 'army' ? [{ at: 34, side: 'ally', units: [R('goblin_heavy', 0, 4), R('redcap', 0, 2), R('goblin_bowman', -1, 3), R('goblin_mage', -1, 2), R('goblin_cleric', -1, 1)],
        text: 'A horn sounds from inside the village, long and low. Then the ground behind you is full of goblins: rank after rank of them, in armour, under banners, more than you can count. The Goblin General\'s army has come.' }] : []),
      ...(o.horn === 'troop' ? [{ at: 34, side: 'ally', units: [R('hobgoblin', -1, 2), R('goblin_archer', -2, 2), R('goblin_shaman', -2, 1)],
        text: 'A horn sounds from inside the village. A troop of goblins steps out of nowhere behind you, and their leader shouts for orders.' }] : []),
    ],
  }),
  // The night the Great Wall falls (sim/director.js holy_wall): the hill tribes are over this stretch of it and
  // through its gate, and you stand in the gate yard behind it with its garrison while the men on the Wall get down.
  // Hold six rounds and they are away west. Who comes, in what order, and the yard itself (world/roble.js) are this
  // game's; Jaldabaoth's own demons come in at the end, as they did at the Wall's main gate.
  holy_wall: () => ({
    side: 'holy', title: 'The fall of the Great Wall', objective: 'hold', hold: 60,
    field: { x: 166, z: 100, dir: { x: 1, z: 0 } },
    march: 'Horns all along the Wall. The hill tribes are on it, and the gate is open: you run down into the yard behind it with the garrison.',
    ally: [R('wall_soldier', 0, 1, { name: 'Captain of the Wall' }), R('wall_soldier', -2, 3), R('holy_archer', -3, 2)],
    enemy: [R('bafolk_warrior', -1, 3), R('bafolk_archer', -2, 2), R('ogre', -1, 1)],
    waves: [
      { at: 18, units: [R('bafolk_chief', 0, 1), R('bafolk_warrior', -2, 2)], text: 'More of them come through the gate under a war chief\'s standard of skulls and horns.' },
      { at: 36, flank: true, units: [R('bafolk_warrior', -2, 2), R('bafolk_shaman', -2, 1)], text: 'Ladders on the Wall to either side of you: they are coming down off it into the yard.' },
      { at: 48, units: [R('hell_hound', -2, 2), R('imp', -3, 2)], text: 'Far up the Wall to the north the sky is red: the main gate is burning, and something there is laughing. Demons come down the Wall walk toward you out of the smoke.' },
    ],
  }),
  // The caravan on the West Road (sim/director.js caravan_attacked; the books, volume 14): a noble house's men come
  // out of the trees at a merchant caravan flying the Sorcerer Kingdom's flag. Drive them off and its drivers live.
  // The men, the road and the fight are this game's.
  caravan: () => ({
    side: 'erantel', title: 'The caravan on the West Road', objective: 'break',
    field: { x: 462, z: 698, dir: { x: 0, z: -1 } },
    march: 'Riders come out of the trees north of the road under a Kingdom lord\'s colours, and the caravan closes up round its wagons.',
    ally: [R('guard', -1, 1, { name: 'Caravan Master' }), R('guard', -2, 3, { name: 'Caravan Guard' }), R('levy', -5, 2, { name: 'Wagon Driver' })],
    enemy: [R('kingdom_knight', 0, 1, { name: 'Knight of the Noble House' }), R('soldier', -1, 4, { name: 'Man-at-arms' }), R('kingdom_archer', -2, 2, { name: 'Bowman of the House' })],
    waves: [
      { at: 22, flank: true, units: [R('soldier', -1, 2, { name: 'Man-at-arms' })], text: 'More riders come out of the trees on both sides of the last wagon. They mean to leave nobody to tell of it.' },
    ],
  }),
  // The crossing (sim/director.js border_crossing): where the West Road leaves this map, on the night the Sorcerer
  // Kingdom's army crosses into the Kingdom before the day it named. Hold the road while the Kingdom's border watch gets
  // away (watch), or, serving the Tomb, march with the dead and overrun it (tomb). This game's own.
  crossing_watch: () => ({
    side: 'kingdom', title: 'The crossing', objective: 'hold', hold: 50,
    field: { x: 40, z: 712, dir: { x: 1, z: 0 } },
    march: 'The watchmen run for their horses. You turn to face the road east, and what is walking down it.',
    ally: [R('soldier', 0, 1, { name: 'Sergeant of the Watch' }), R('soldier', -2, 3, { name: 'Watchman' }), R('kingdom_archer', -3, 2, { name: 'Watch Bowman' })],
    enemy: [R('skeleton_warrior', -1, 4), R('skeleton_archer', -2, 2)],
    waves: [
      { at: 16, units: [R('death_knight', 0, 1)], text: 'Out of the dark on the road a Death Knight comes walking, a head taller than any man, its flamberge over its shoulder. The watchmen still in the saddle make a sound you will remember.' },
      { at: 32, flank: true, units: [R('skeleton_warrior', -1, 3)], text: 'More of the dead come out of the fields on either side of the road, in step, without a sound.' },
    ],
  }),
  crossing_tomb: () => ({
    side: 'sorcerer', title: 'The crossing', objective: 'break',
    field: { x: 40, z: 712, dir: { x: -1, z: 0 } },
    march: 'The dead go down the road toward the watch\'s fire without a sound, and you go with them.',
    ally: [R('death_knight', 0, 1), R('skeleton_warrior', -1, 4), R('skeleton_archer', -2, 2)],
    enemy: [R('soldier', 0, 1, { name: 'Sergeant of the Watch' }), R('soldier', -1, 3, { name: 'Watchman' }), R('kingdom_archer', -2, 2, { name: 'Watch Bowman' })],
    waves: [
      { at: 20, units: [R('soldier', -1, 2, { name: 'Rider of the Watch' })], text: 'Riders come galloping up the road from the west, from the watch\'s camp, to see what the shouting is.' },
    ],
  }),
  // The refugees on the West Road (sim/director.js refugee_road; this game's own, after the fall of volume 14): a column
  // of the fallen Kingdom's people making for E-Rantel, and the men of a noble house whose lord died with the Royal
  // Army, turned robber, out of the south. Break them and the column gets through.
  refugees: () => ({
    side: 'erantel', title: 'The refugees on the West Road', objective: 'break',
    field: { x: 300, z: 703, dir: { x: 0, z: 1 } },
    march: 'Armed men come up out of the fields south of the road. The people of the column drop their bundles and run for the cart.',
    ally: [R('soldier', -1, 1, { name: 'Old Soldier of the Kingdom' }), R('levy', -3, 3, { name: 'Refugee with a Pitchfork' })],
    enemy: [R('merc_captain', -2, 1, { name: 'Sergeant of the Broken House' }), R('mercenary', -3, 3, { name: 'Deserter' }), R('kingdom_archer', -2, 2, { name: 'Deserter with a Bow' })],
    waves: [
      { at: 20, flank: true, units: [R('bandit', -1, 3, { name: 'Robber' })], text: 'More of them come running along the road from both ends, robbers who have joined in for what they can get.' },
    ],
  }),
  // The raid on the prison camp north of Varrow (sim/director.js holy_camp): the liberation army under Remedios
  // Custodio and Gustav Montagnes comes out of the dark at the camp's south gate. Break the war bands keeping it and the
  // prisoners walk out. The camp, its keepers and the order of things are this game's.
  holy_camp: () => ({
    side: 'holy', title: 'The raid on the prison camp', objective: 'break',
    field: { x: 114, z: 70, dir: { x: 0, z: -1 } },
    march: 'Remedios Custodio draws her sword, and the liberation army goes up the meadow toward the camp\'s gate at a run.',
    ally: [R('remedios', 0, 1, { name: 'Remedios Custodio' }), R('gustav', 0, 1, { name: 'Gustav Montagnes' }), R('holy_paladin', -1, 2), R('holy_soldier', -2, 3), R('holy_priest', -2, 1)],
    enemy: [R('bafolk_chief', 1, 1, { name: 'Keeper of the Camp' }), R('bafolk_warrior', -1, 4), R('bafolk_archer', -2, 2), R('bafolk_shaman', -1, 1)],
    waves: [
      { at: 20, flank: true, units: [R('bafolk_warrior', -1, 2), R('ogre', 0, 1)], text: 'The war bands sleeping in the camp\'s tents come out round both sides of the palisade.' },
      { at: 42, units: [R('bafolk_warrior', 0, 3), R('bafolk_archer', -1, 2)], text: 'Torches on the hill: a war band out hunting has seen the fire and is coming back.' },
    ],
  }),
};
// The battle with this id: one of the war's (orders and the rout at Katze) or one of the story's.
export function fieldDef(id, S, o = {}) {
  if (id === 'escape') return ESCAPE;
  if (BATTLES[id]) return BATTLES[id];
  return STORY[id]?.(S || {}, o) || null;
}

// ------------------------------------------------------------------------------------------- who fights
// Which army's orders you take: you serve in it and have reported at the camp (or, as a noble of the Kingdom who
// answered the levy in person, you came with your retinue).
export function warSide(S) {
  const s = S.service;
  if (s?.army === 'kingdom' && s.orders?.reported) return 'kingdom';
  if (s?.army === 'empire' && s.orders?.reported) return 'empire';
  if (S.title?.levy?.choice === 'serve' && S.title.levy.reported) return 'kingdom';
  return null;
}
export function warOn(S, now) { return !!S.flags['katze.camp'] && day(now) < MASSACRE; }
export const record = (S) => (S.war ||= { fought: {}, won: 0, lost: 0, last: -1 });

// The orders posted on a camp's board, each with why you cannot march on it yet (or null).
export function orders(S, side, now) {
  const W = record(S), d = day(now), mine = warSide(S), out = [];
  for (const [id, b] of Object.entries(BATTLES)) {
    if (b.side !== side) continue;
    let why = null;
    if (mine !== side) why = side === 'kingdom' ? 'Only soldiers of the Royal Army who have reported here, and nobles who came with their men, are given orders.' : 'Only those under Imperial contract who have reported here are given orders.';
    else if (!warOn(S, now)) why = 'The armies are not in the field.';
    else if (W.fought[id]) why = W.fought[id].won ? 'Done. You were there.' : 'Fought, and lost. Another company has the job now.';
    else if (d < b.from) why = `Posted on day ${b.from - MUSTER} of the muster.`;
    else if (W.last === d) why = 'You have fought today. The officer sends you to rest.';
    out.push({ id, b, why, march: why ? null : marchTime(b, now) });
  }
  return out;
}
// When the company marches: now, if it is within the order's hours, or the next time it is. hours may run past
// midnight (21–27 is 21:00 to 03:00).
export function marchTime(b, now) {
  const d = day(now), h = (now - d * DAY) / HOUR, [a, z] = b.hours;
  if (h >= a && h < z) return now;
  if (z > 24 && h < z - 24) return now; // the small hours of a night march
  return h < a ? d * DAY + a * HOUR : (d + 1) * DAY + a * HOUR;
}

// The soldiers of each side at the party's level P: units built by make(mid, side, {lvl, name}) (combat.js
// unitFromMonster), each marked line (it can break) and standard (its fall shakes the line badly).
export function forces(def, P, make) {
  const one = (r, side) => {
    const [lo, hi] = LV[r.mid] || [1, 99];
    const u = make(r.mid, side, { lvl: clamp(Math.round(P + r.rel), lo, hi), name: r.name });
    u.line = r.line !== false && !MONSTERS[r.mid]?.tags.includes('boss');
    if (r.standard || /standard/.test(r.mid)) u.standard = true;
    if (r.pace) Object.assign(u.s, r.pace);
    if (r.head) u.head = true;
    return u;
  };
  const list = (rows, side) => rows.flatMap((r) => Array.from({ length: r.n }, () => one(r, side)));
  return {
    ally: list(def.ally, 'ally'), enemy: list(def.enemy, 'enemy'),
    waves: (def.waves || []).map((w) => ({ ...w, units: list(w.units, w.side || 'enemy') })),
  };
}
// Where each starts, in world blocks: two lines facing each other across the field, the front ranks 7 apart, the
// banner behind the middle of its line, archers and casters in the back rank, the party in the middle of the front.
// Waves come in at the far edge, beyond the field.
export function formation(def, F, partyN = 1) {
  const f = def.field, d = f.dir, px = -d.z, pz = d.x; // across the field
  const at = (along, across) => ({ x: Math.round(f.x + d.x * along + px * across), z: Math.round(f.z + d.z * along + pz * across) });
  const rank = (u) => (u.standard ? 2 : u.s?.ranged || u.mid === 'imperial_mage' ? 1 : 0);
  const place = (units, side) => {
    // the rout: there is no line any more, the men are strewn over our half of the field, each running his own way
    if (def.objective === 'escape' && side === 'ally') { units.forEach((u, i) => { u.whint = at(-1 - ((i * 3) % 7), ((i * 7) % 17) - 8); }); return; }
    const sgn = side === 'ally' ? -1 : 1, rows = [[], [], []];
    for (const u of units) rows[rank(u)].push(u);
    const front = def.objective === 'escape' ? 5 : 3; // in the rout the black shapes are already among us
    rows.forEach((row, r) => {
      // the party stands in the middle of the front rank: leave room there
      const gap = side === 'ally' && r === 0 ? partyN : 0, n = row.length + gap;
      row.forEach((u, i) => {
        let k = i;
        if (gap) k = i < Math.floor(row.length / 2) ? i : i + gap;
        const across = (k - (n - 1) / 2) * (n > 9 ? 1.6 : 2);
        u.whint = at(sgn * (front + r * 2), across);
      });
    });
  };
  place(F.ally, 'ally'); place(F.enemy, 'enemy');
  // (help for our side comes up behind our line; a flanking wave comes in on both sides of the field)
  for (const w of F.waves) w.units.forEach((u, i) => {
    const sgn = w.side === 'ally' ? -1 : 1;
    u.wp = w.flank ? at(sgn * (1 + (i >> 1) % 3), (i % 2 ? 1 : -1) * 14) : at(sgn * (15 + (i % 2)), (i - (w.units.length - 1) / 2) * 2);
  });
  return { you: at(def.objective === 'escape' ? -2 : -3, 0), facing: Math.atan2(d.x, d.z) };
}

// ------------------------------------------------------------------------------------------- after the battle
// What a battle of the war is worth: merit with the army (or the Crown's notice for a noble), pay, standing.
export function settle(S, id, res, now) {
  const b = BATTLES[id], W = record(S), won = res.state === 'victory';
  W.fought[id] = { day: day(now), won, state: res.state, killed: res.war?.killed || 0, lost: res.war?.lost || 0 };
  W.last = day(now);
  const out = { merit: 0, coin: 0, rep: 0, karma: 0 };
  if (won) {
    W.won++;
    const k = 1 + Math.min(0.5, (res.war?.killed || 0) * 0.02);
    out.merit = Math.round(b.reward.merit * k); out.coin = Math.round(b.reward.coin * k); out.rep = b.reward.rep; out.karma = b.karma || 0;
  } else {
    W.lost++;
    if (res.state === 'fled') out.merit = -5; // you left the line
  }
  if (S.service?.army) S.service.merit = Math.max(0, S.service.merit + out.merit);
  S.coin += out.coin;
  if (S.player && out.karma) CH.addKarma(S.player, out.karma);
  return out;
}
// The rout at Katze: what it means to have brought men out of it.
export function settleEscape(S, res) {
  const W = record(S), saved = res.war?.saved || 0, out = res.state === 'fled';
  W.escape = { saved, out };
  return { saved, out, merit: out ? 10 + saved * 3 : 0, rep: out ? Math.min(15, 3 + saved * 1.5) : 0, karma: out ? Math.min(25, saved * 2) : 0 };
}
