// What you see of the story's events when you are there (game/live.js plays these). Each is a function of the game
// and of why the event is going the way it is (sim/director.js needs()): it gives where the event is centred (at), how
// far from it you still count as there (r), what to call the place, the person it follows when it moves (focus), and
// its beats, in game minutes from the event's time. The first of them (before its time: its opening) is when the event
// begins, and when you are asked: so an opening is short, and leads straight up to the turning point (game/live.js
// OPENING), with nothing to wait for. '@id' as a model is that person of the world as they look
// (sim/npcs.js). The lines are this game's, written to the story's events; none is quoted from the novels.
import { PLACES } from '../world/geo.js';
import { rootOf } from '../data/items.js';
import { RANKS } from './society.js';
import * as DHUNT from '../game/dragonhunt.js';
import * as FJ from '../game/feojera.js';

const P = (id) => ({ x: PLACES[id].x, z: PLACES[id].z });
const alive = (G, id) => !!G.S.npcs[id]?.alive;
const free = (G, id) => alive(G, id) && !G.S.npcs[id]?.inParty;
const SWORDS = ['peter', 'lukrut', 'ninya', 'dyne'];
// Clementine is out of the story (sim/director.js clemInStory): Khajit comes in her place
const clemOut = (G) => ['dead', 'spared', 'joined', 'gone'].some((k) => G.flag('clementine.' + k));
// where the four of them stand in the street before the Bareare shop, from its middle (game/scenes.js)
export const SHOP_LINE = [[3, 1], [5, 0], [5, 3], [3, 4]];
// a row of people standing around a point, so nobody stands inside anybody else
const row = (keys, x, z, dx = 1.4, dz = 0.9) => keys.map((k, i) => [k, { x: x + (i % 4) * dx - 2, z: z + Math.floor(i / 4) * dz }]);

// Why an event is put to you when you are not near where it happens (sim/director.js dueSoon): you are part of it
// by the story; someone travelling with you or of your guild is part of it; you carry something it turns on; or you
// have done what lets you be part of it. Each gives the reason in a few words, or null. Near enough to see it (its
// vicinity) is always reason enough, and needs nothing here.
const CARNE = ['enri', 'nemu', 'emmot_father', 'emmot_mother', 'carne_chief', 'carne_chief_wife', 'carne_store'];
const LAKE = ['zaryusu', 'shasryu', 'sukyu', 'kyuku', 'crusch', 'zenberu'];
const ERANTEL = ['nfirea', 'lizzie', ...SWORDS];
// the first of these people who travels with you or is of your guild
function yours(G, ids) {
  for (const id of ids) {
    const n = G.S.npcs[id];
    if (n?.alive && (n.inParty || n.guildNPC)) return `${n.name}, ${n.inParty ? 'who travels with you' : 'of your guild'}, is part of it`;
  }
  return null;
}
const carries = (G, id) => (G.S.inv || []).some((s) => s.n > 0 && rootOf(s.id) === id) || (G.partyChars?.() || [G.S.player]).some((c) => Object.values(c?.equip || {}).some((e) => rootOf(e) === id));
const met = (G, id) => !!G.S.npcs[id]?.met;
const rankAt = (G, id) => RANKS.findIndex((r) => r.id === G.S.rank) >= RANKS.findIndex((r) => r.id === id);
const or = (...r) => r.find(Boolean) || null;

export const INVOLVES = {
  hollin_raid: (G) => yours(G, ['hollin_elder', 'hollin_trader']),
  carne_raid: (G) => or(yours(G, CARNE), G.S.origin === 'carne' && 'you have been living at the forest\'s edge by Carne'),
  sunlight: (G) => or(yours(G, CARNE), (G.S.scenesSeen?.raid_carne || G.flag('carne.emmots')) && 'you were at Carne when the knights came', G.flag('gazef.friend') && 'Gazef Stronoff counts you a friend'),
  momon_registers: (G) => rankAt(G, 'copper') && 'you are an adventurer of the guild in E-Rantel',
  hamsuke: (G) => or(yours(G, ['nfirea', ...SWORDS]), met(G, 'nfirea') && 'you know Nfirea Bareare, and he told you about the trip'),
  clementine: (G) => or(yours(G, ERANTEL), G.flag('clementine.spared') && 'Clementine knows your face', carries(G, 'crown_wisdom') && 'you carry the Crown of Wisdom',
    (met(G, 'nfirea') || met(G, 'lizzie')) && 'you know the Bareares'),
  dance_of_death: (G) => or(yours(G, ['nfirea', 'lizzie']), carries(G, 'crown_wisdom') && 'you carry the Crown of Wisdom', G.S.heard?.cemetery_lights && 'you heard about the lights in the cemetery',
    G.flag('nfirea.taken') && met(G, 'nfirea') && 'Nfirea Bareare, whom you know, was taken toward the cemetery'),
  hideout_massacre: (G) => or(yours(G, ['brain']), G.flag('brain.beaten') && 'you have crossed swords with the Death Contract'),
  zaryusu_duel: (G) => or(yours(G, LAKE), G.S.origin === 'lake' && 'you have been living on the shore of the great lake', (G.S.factions?.lizardmen || 0) >= 20 && 'the Green Claw count you a friend', met(G, 'zaryusu') && 'you know Zaryusu Shasha'),
  lizard_first: (G) => or(yours(G, LAKE), G.S.origin === 'lake' && 'you have been living on the shore of the great lake', (G.S.factions?.lizardmen || 0) >= 20 && 'the Green Claw count you a friend'),
  lizard_second: (G) => or(yours(G, LAKE), G.S.origin === 'lake' && 'you have been living on the shore of the great lake', (G.S.factions?.lizardmen || 0) >= 20 && 'the Green Claw count you a friend'),
  six_arms: (G) => or(yours(G, ['brain']), G.flag('raid.joined') && 'you went into the Eight Fingers\' brothel with Sebas and Climb'),
  caravan_attacked: (G) => or(servant(G) && 'the Tomb you serve keeps watch over the Sorcerer Kingdom\'s trade', rankAt(G, 'iron') && 'the merchants\' guild asked the adventurers\' guild in E-Rantel for guards on it'),
  border_crossing: (G) => servant(G) && 'the Tomb you serve is sending the Sorcerer King\'s army over the border tonight',
  refugee_road: (G) => or(servant(G) && 'the Tomb you serve wants the Sorcerer King\'s roads kept safe', rankAt(G, 'silver') && 'the adventurers\' guild in E-Rantel put up a notice for escorts on the West Road'),
  carne_third: (G) => or(yours(G, [...CARNE, 'nfirea', 'lizzie']), G.S.origin === 'carne' && 'you have been living at the forest\'s edge by Carne',
    met(G, 'enri') && 'you know Enri Emmot', G.flag('carne.emmots') && 'you fought for Carne when the knights came'),
  massacre: (G) => or(G.S.service?.army && `you serve in the ${G.S.service.army === 'empire' ? 'Empire\'s' : 'Kingdom\'s'} army`, yours(G, ['brain'])),
  workers_leave: (G) => or(met(G, 'hekkeran') && 'you know Hekkeran of Foresight, who took the job', met(G, 'arche') && 'you know Arche of Foresight, who said this job would be her last'),
  dwarf_visit: (G) => or(yours(G, ['gondo']), met(G, 'gondo') && 'you know Gondo Firebeard, of Feo Jera'),
  feo_berkana: (G) => or(yours(G, ['gondo']), met(G, 'gondo') && 'you know Gondo Firebeard, who is to guide them', (G.flag('feojera.fought') || G.flag('feojera.watched')) && 'you were at the garrison when the Sorcerer King came',
    servant(G) && 'the Tomb you serve is sending its master to Feo Berkana'),
  workers_raid: (G) => or(G.flag('workers.joined') && 'you rode out of Arwintar with the workers', servant(G) && 'the Tomb you serve is expecting guests tonight',
    met(G, 'hekkeran') && 'you know Foresight, who took the job'),
};
const servant = (G) => G.S.naz?.stance === 'servant';
const FORESIGHT = ['hekkeran', 'imina', 'roberdyck', 'arche'];
// Foresight as the actors of an event: as the people of Arwintar they are (and kept off the city's streets while
// they stand here: game.js offStage), or as themselves if you never met them there
const FNAME = { hekkeran: 'Hekkeran Termite', imina: 'Imina', roberdyck: 'Roberdyck Goltron', arche: 'Arche Eeb Rile Furt' };
const foresight = (G) => FORESIGHT.filter((id) => !G.S.npcs[id] || (G.S.npcs[id].alive && !G.S.npcs[id].inParty && !G.S.npcs[id].guildNPC)).map((id) => [id, G.S.npcs[id] ? '@' + id : id, FNAME[id]]);
// Foresight at the Tomb: not if you hired them away or talked them out of it
const offJob = (G) => !!G.flag('foresight.hired') || !!G.flag('foresight.stopped');
// The other teams (the story's: Gringham's Heavy Masher, five of whom go into the Tomb; Erya Uzruth's Tenmu, himself
// and three elf slaves; Parpatra Ogrion's Dragon Hunt, the "Green Leaf", five of them). Who of Heavy Masher and
// Dragon Hunt stand here, and every line, are this game's.
const TEAMS = [['gringham', 'gringham', 'Gringham of Heavy Masher'], ['hm2', 'mercenary', 'A worker of Heavy Masher'], ['hm3', 'mercenary', 'A worker of Heavy Masher'], ['hm4', 'soldier', 'A worker of Heavy Masher'], ['hm5', 'mercenary', 'A worker of Heavy Masher'],
  ['erya', 'erya', 'Erya Uzruth of Tenmu'], ['elf1', 'elf_slave', 'One of Erya\'s elves'], ['elf2', 'elf_slave', 'One of Erya\'s elves'], ['elf3', 'elf_slave', 'One of Erya\'s elves'],
  ['parpatra', 'parpatra', 'Parpatra Ogrion of Dragon Hunt'], ['dh2', 'mercenary', 'A worker of Dragon Hunt'], ['dh3', 'kingdom_archer', 'A worker of Dragon Hunt'], ['dh4', 'mercenary', 'A worker of Dragon Hunt'], ['dh5', 'scripture', 'A worker of Dragon Hunt']];
// everyone of the expedition, in a crowd round a point: Foresight first, then the other teams
const crowd = (G, x, z, face, fs = foresight(G)) => [...fs, ...TEAMS].map(([k, p, name], i) => [k, p, { x: x + (i % 5) * 1.6 - 3, z: z + Math.floor(i / 5) * 1.5 }, { name, seed: 'workers', face }]);
// people standing in a ring round a point
const ring = (keys, x, z, r) => keys.map((k, i) => [k, { x: Math.round(x + Math.sin(i * 2 * Math.PI / keys.length) * r), z: Math.round(z + Math.cos(i * 2 * Math.PI / keys.length) * r) }]);
// a walking column two abreast behind its head at (x, z), going the way (dx, dz) points
const column = (keys, x, z, dx, dz) => keys.map((k, i) => [k, { x: Math.round(x - dx * Math.floor(i / 2) * 1.6 + (i % 2) * 1.4 * dz), z: Math.round(z - dz * Math.floor(i / 2) * 1.6 + (i % 2) * 1.4 * dx) }]);
const fkeys = (G) => foresight(G).map(([k]) => k);
const HM = ['gringham', 'hm2', 'hm3', 'hm4', 'hm5'], TENMU = ['erya', 'elf1', 'elf2', 'elf3'], DH = DHUNT.DH;
const said = (G, id, line) => (fkeys(G).includes(id) ? [FNAME[id], line] : null);
const lines = (...l) => l.filter(Boolean);
// the Tomb's mausoleum (world/structures.js meta.nazarick): its doors face south, onto the grass
const TOMB = () => ({ x: PLACES.nazarick.x, z: PLACES.nazarick.z });

// What the prompt says of it as it begins
export const TEASE = {
  hollin_raid: () => 'Riders in Imperial armour have been on the east road since morning, along the villages by the forest. Now they have turned for Hollin Hamlet.',
  carne_raid: () => 'A man with a cut across his face staggers out of the trees: knights, he says, are burning the villages, and they have reached Carne.',
  sunlight: () => 'Warrior-Captain Gazef Stronoff is at Carne Village, and his scouts say strangers in white robes are closing in around it.',
  momon_registers: () => 'The adventurers\' inn in E-Rantel is full this morning: a pair of newcomers were seen at the guild, and they have just come in to take a room.',
  hamsuke: () => 'An escort from E-Rantel has taken a young apothecary into the Great Forest north of Carne for herbs. They are at the Wise King of the Forest\'s own hollow, and it is awake.',
  clementine: (G, why) => why === 'khajit' || (why === 'no_nfirea' && clemOut(G)) ? 'Robed men have been seen around the Bareare apothecary in E-Rantel since dusk. Now they are at its door.'
    : 'A cheerful blonde woman in a cloak has been asking all over E-Rantel where the Bareare boy lives. She has found out, and she is on her way there.',
  dance_of_death: () => 'The cemetery guards in E-Rantel have seen lights among the graves every night this week. Tonight there are a great many of them, and they are coming nearer.',
  hideout_massacre: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus wants to go back to the Death Contract\'s cave in the eastern hills tonight, to settle things with his old company. He asks you to come.'
    : 'A girl in a ball gown was seen walking the east road at dusk, alone. She is coming up through the hills now, to the mercenaries\' cave.',
  zaryusu_duel: () => 'Zaryusu Shasha of the Green Claw is walking in among the Dragon Tusk, to ask their chief Zenberu Gugu to stand with the other tribes against the dead. The Dragon Tusk are said to answer such asks with their fists.',
  dwarf_visit: () => 'The garrison bell is ringing over the Great Rift: the quagoa have come over the bridge in the night, more of them than anyone has seen. And on the trail behind them, the gatewarden swears, a robed figure in a crown is walking up the mountain with two girls and no escort at all.',
  feo_berkana: () => 'At the barricade in the outer tunnels, the Sorcerer King has gathered an expedition for Feo Berkana, the dwarves\' capital lost these two hundred years, beyond the quagoa\'s tunnels. It is setting out.',
  lizard_first: () => 'An army of the dead has come out of the marshes at the lizardmen\'s villages by the great lake.',
  lizard_second: () => 'A second army has come to the great lake, and a giant in ice-blue armour walks at the head of it.',
  six_arms: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus comes back from the old butler\'s house white in the face. "The Eight Fingers took the girl he saved. Tuare. They left a letter: he is to come to a warehouse in the south, alone, tonight." He checks his katana. "He is not going alone. Neither am I."'
    : 'Word in the street: the Eight Fingers took a girl from a house in the capital to get at the old man who keeps it, and told him to come to a warehouse in the south, alone, tonight. He is going. He is not going alone.',
  carne_third: () => 'Soldiers under a prince\'s banner have come up the road from E-Rantel to Carne Village. Thousands of them, and not going to the Katze Plains.',
  refugee_road: () => 'A column of people from the fallen Kingdom is coming east down the West Road toward E-Rantel, with everything they own on their backs. There are armed men in the fields beside them, a carter says, and not the Sorcerer King\'s.',
  caravan_attacked: () => 'A merchant caravan flying the Sorcerer Kingdom\'s flag has stopped to water its horses on the West Road out of E-Rantel. Riders in a Kingdom lord\'s colours were seen in the trees along the road this morning.',
  border_crossing: (G) => (servant(G) ? 'The Sorcerer King\'s army is crossing into the Kingdom by the West Road, days before the day he named. Whoever serves the Tomb may walk with it.'
    : 'There is a fire on the West Road where it leaves the Sorcerer Kingdom tonight: the Kingdom\'s border watch. And something is coming down the road toward it from the east, very quietly.'),
  massacre: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus means to stand beside Gazef Stronoff on the Katze Plains. He asks you to come with him.'
    : 'The Kingdom\'s army and the Empire\'s are drawn up on the Katze Plains. The battle is beginning.',
  workers_leave: () => 'The worker teams the noble hired are gathering outside the Singing Apple Pavilion this morning with their packs and their horses, to ride for the tomb in the Kingdom. Foresight are among them.',
  workers_raid: (G) => G.flag('workers.joined') ? 'The workers\' camp south of the white tomb is stirring: the teams are going in. Hekkeran says Foresight will wait for you.'
    : G.S.naz?.stance === 'servant' ? 'Lupusregina\'s voice, in your ear and delighted: "Guests tonight! A whole crowd of workers is walking up to the front door. The master is going to see some of them himself. Want to come and watch?"'
      : 'Torches on the grassland west of Carne after dark: armed men camped south of the white tomb, packing up to go in.',
};

export const LIVE = {
  hollin_raid: () => ({ at: P('hollin'), r: 70, where: 'at Hollin Hamlet', beats: [
    { m: -15, put: [['k1', 'knight_disguised', [44, 8]], ['k2', 'knight_disguised', [46, 11]], ['k3', 'knight_disguised', [47, 5]]], go: [['k1', [8, 2], { run: true }], ['k2', [9, 5], { run: true }], ['k3', [10, -1], { run: true }]],
      say: ['A villager', 'Riders! Riders on the east road!'] },
    { m: -6, act: [['k1', 'attack'], ['k2', 'attack']], say: ['A woman', 'They\'re burning the houses! Run, run!'] },
    { m: 0, scene: true },
    { m: 10, go: [['k1', [60, 0], { run: true }], ['k2', [62, 4], { run: true }], ['k3', [61, -4], { run: true }]] },
    { m: 20, drop: ['k1', 'k2', 'k3'] },
  ] }),
  carne_raid: () => ({ at: P('carne'), r: 80, where: 'at Carne Village', beats: [
    { m: -12, put: [['k1', 'knight_disguised', [46, 6]], ['k2', 'knight_disguised', [48, 9]], ['k3', 'knight_disguised', [47, 2]], ['k4', 'knight_disguised', [50, 5]]],
      go: [['k1', [9, 2], { run: true }], ['k2', [11, 6], { run: true }], ['k3', [10, -3], { run: true }], ['k4', [14, 3], { run: true }]], say: ['A villager', 'Knights! Knights in the fields!'] },
    { m: -6, act: [['k1', 'attack'], ['k3', 'attack']], say: [['Enri Emmot', 'Nemu! Run for the forest, don\'t look back!'], ['A knight', 'Leave none of them. Orders.']] },
    { m: 0, scene: true },
  ] }),
  sunlight: (G) => ({ at: P('carne'), r: 90, where: 'at Carne Village', beats: [
    { m: -16, put: [...(alive(G, 'gazef') ? [['gazef', 'gazef', [-6, 0]]] : []), ['s1', 'soldier', [-7, 2]], ['s2', 'soldier', [-7, -2]]], say: ['A soldier', 'Captain! There are robed men on every side of the village!'] },
    { m: -13, put: [['w1', 'scripture', [-62, 12]], ['w2', 'scripture', [-64, -10]], ['w3', 'scripture', [-58, 24]], ['a1', 'angel', [-60, 4]], ['a2', 'angel', [-60, -4]]],
      go: [['w1', [-46, 10]], ['w2', [-47, -8]], ['w3', [-44, 20]], ['a1', [-42, 3]], ['a2', [-42, -3]]] },
    { m: -9, say: ['Gazef Stronoff', 'They are here for me, not for the village. We ride out and break their circle.'], go: [['gazef', [-30, 0], { run: true }], ['s1', [-29, 2], { run: true }], ['s2', [-29, -2], { run: true }]] },
    { m: -4, act: [['gazef', 'slash'], ['a1', 'cast']], say: ['Gazef Stronoff', 'Is that all the Theocracy has?'] },
    { m: 0, scene: true },
    // over as soon as the fight is: the angels erased, the casters taken, Gazef carried off (sunlightEnd tells it)
    { m: 0, drop: ['w1', 'w2', 'w3', 'a1', 'a2', 's1', 's2', 'gazef'] },
  ] }),
  momon_registers: () => ({ at: { x: 706, z: 664 }, r: 14, view: 5, where: 'at the adventurers\' inn in E-Rantel', beats: [
    { m: -4, put: [['momon', 'momon', [-10, 0]], ['nabe', 'nabe', [-11, 1]]], go: [['momon', [-2, 0]], ['nabe', [-3, 1]]], say: ['Someone at a table', 'Look at that armour. Copper plate, though.'] },
    { m: 0, scene: true },
  ] }),
  // The herb trip into the Great Forest: Momon, Nabe and the Swords of Darkness take Nfirea from Carne to the Wise
  // King's hollow; Aura watches from the trees (she is in the story at the hollow; where she stands is this game's).
  hamsuke: (G, why) => {
    const party = [['momon', 'momon'], ['nabe', 'nabe'], ...(free(G, 'nfirea') ? [['nfirea', '@nfirea']] : []), ...SWORDS.filter((id) => free(G, id) && !G.flag('swords.hired')).map((id) => [id, '@' + id])];
    const keys = party.map(([k]) => k);
    const walk = (x, z) => row(keys, x, z).map(([k, p]) => [k, p]);
    const said = (k, who, line) => (keys.includes(k) ? [who, line] : null);
    const lines = (...l) => l.filter(Boolean);
    const den = P('wiseking');
    return { at: den, r: 70, focus: 'momon', where: 'in the Great Forest north of Carne', stand: { x: 453, z: 384 }, beats: [
      { m: -20, put: row(keys, 449, 372).map(([k, p]) => [k, party.find((q) => q[0] === k)[1], p, { face: { x: den.x, z: den.z } }]), act: [['nfirea', 'work']],
        say: lines(said('nfirea', 'Nfirea Bareare', 'Here! A whole stand of them. We are well inside the Wise King\'s territory, but it hasn\'t come out in years. I hope.'), ['Momon', 'Take what you need. Stay close.']),
        watch: { who: 'momon', near: 6, secs: 12, warn: (g, L) => g.scenes.momonWarn(L), fight: (g, L) => g.scenes.momonFight(L) } },
      { m: -17, act: [['nfirea', 'work']], say: lines(said('peter', 'Peter Mork', 'Stay together. Lukrut, eyes on the trees.')) },
      { m: -14, act: [['nfirea', 'work']], say: lines(said('lukrut', 'Lukrut Volve', 'Nabe-chan! When we\'re back in town, one drink. Just one!'), ['Nabe', 'Be quiet, insect.']) },
      { m: -11, put: [['aura', 'aura', { x: 452, z: 330 }, { face: { x: 440, z: 340 } }]], say: lines(said('dyne', 'Dyne Woodwonder', 'The birds have gone quiet. We are being watched, I think.')) },
      { m: -9, go: walk(442, 345), say: ['Momon', 'Everyone, behind me.'] },
      { m: -5, say: lines(said('ninya', 'Ninya', 'Something big is coming through the trees!'), ['Momon', 'Nfirea. If it can be taken alive, I will try.']) },
      ...(why ? [
        { m: -2, say: ['Momon', '...Nothing. Its tracks are old, and there is blood on the ground. Someone has been here before us.'] },
      ] : [
        { m: -3, do: (g, L) => { L.run.hideLoc = 'wiseking'; }, put: [['hamsuke', 'hamster', den, { scale: 1.3, face: { x: 440, z: 340 } }]], go: [['hamsuke', { x: 439, z: 334 }, { run: true }]],
          say: ['The Wise King of the Forest', 'Who walks into my territory, de gozaru? Turn back now, or be eaten!'] },
      ]),
      { m: 0, scene: true, watch: null },
      { m: 5, say: why ? ['Momon', 'We have the herbs. Back to Carne.'] : ['Hamsuke', 'I am yours, my lord, my whole life, de gozaru!'], go: walk(465, 425).concat(why ? [] : [['hamsuke', { x: 469, z: 423 }]]), drop: ['aura'] },
      { m: 40, drop: [...keys, 'hamsuke'] },
    ] };
  },
  // The Swords of Darkness, who brought Nfirea home from the forest, are at the shop when whoever it is comes for him.
  // They are alive, and losing, when it comes out into the street: that is where you find them (game/scenes.js). What
  // you do there decides how it ends for them; the words and the places are this game's.
  clementine: (G, why) => {
    const at = { x: 692, z: 705 }, clem = why !== 'khajit' && !clemOut(G);
    const boy = why !== 'no_nfirea';
    const errand = boy ? 'Nfirea said to come by for our pay. And supper, if his grandmother is in a good mood.' : alive(G, 'nfirea') ? 'The old lady will know where Nfirea has got to. Come on.' : 'We should look in on the old lady. She has nobody now.';
    const sw = G.flag('swords.hired') ? [] : SWORDS.filter((id) => free(G, id) && !G.S.npcs[id].away && !G.S.npcs[id].guildNPC);
    // in by the front, and out of it again backwards, with their weapons up
    const came = sw.map((id, i) => [id, '@' + id, [9 + i * 1.4, 5 + (i % 2)]]), into = row(sw, at.x + 2, at.z), out = sw.map((id, i) => [id, '@' + id, SHOP_LINE[i]]);
    const first = sw[0] && G.S.npcs[sw[0]]?.name;
    // after the scene: those you stood with go home to their inn; otherwise they lie where they stood
    const after = { m: 1, do: (g, L, quick) => {
      if (!sw.length) return;
      if (g.flag('swords.saved')) L.beat({ go: row(sw, at.x + 14, at.z + 12) }, quick);
      else L.beat({ act: sw.map((id) => [id, 'dead']) }, quick);
    } };
    return { at, r: 30, view: 9, where: 'at the Bareare apothecary in E-Rantel', beats: !clem ? [
      ...(sw.length ? [{ m: -17, put: came, go: into, say: [first, errand] }] : []),
      { m: -14, put: [['c1', 'cultist', [-16, -3]], ['c2', 'cultist', [-17, -1]], ['c3', 'cultist', [-15, -5]]], go: [['c1', [-1, 0]], ['c2', [-2, 1]], ['c3', [-4, -3]]] },
      ...(sw.length ? [{ m: -11, drop: sw }] : []),
      { m: -10, drop: ['c1', 'c2'], put: [['khajit', 'khajit', [-18, -4]]], go: [['khajit', [-3, -2]]], say: ['A bald man in black robes', 'The boy. Only the boy. Quickly.'] },
      { m: -6, say: ['(From inside the shop)', sw.length ? 'A crash, breaking glass, and someone bellowing: "Behind me! All of you, behind me!"' : 'Breaking glass, and an old woman shouting.'] },
      { m: -2, put: [['c1', 'cultist', [-1, 0]], ['c2', 'cultist', [-2, 1]], ...out], act: sw.map((id) => [id, 'block']) },
      { m: 0, scene: true },
      after,
      { m: 4, go: [['khajit', { x: 660, z: 680 }], ['c1', { x: 661, z: 682 }], ['c2', { x: 659, z: 682 }], ['c3', { x: 662, z: 679 }]] },
      { m: 12, drop: ['khajit', 'c1', 'c2', 'c3', ...sw] },
    ] : [
      ...(sw.length ? [{ m: -17, put: came, go: into, say: [first, errand] }] : []),
      { m: -14, put: [['clem', 'clementine', [-18, -2]]], go: [['clem', [-1, 0]]], say: ['A cheerful voice', 'Bareare, Bareare... here we are!'] },
      { m: -11, drop: ['clem', ...sw] },
      ...(boy ? [{ m: -9, put: [['c1', 'cultist', [-8, 5]], ['c2', 'cultist', [-9, 6]]] }] : []),
      { m: -6, say: ['(From inside the shop)', sw.length ? 'Steel, a crash, someone shouting a name. Then laughter: light and delighted. The steel does not stop.' : 'A crash. Then laughter: light and delighted.'] },
      { m: -2, put: [['clem', 'clementine', [-1, 0]], ...out], act: sw.map((id) => [id, 'block']) },
      { m: 0, scene: true },
      after,
      ...(boy ? [{ m: 4, go: [['c1', { x: 660, z: 680 }], ['c2', { x: 661, z: 682 }]] }] : []),
      { m: 12, drop: [...(boy ? ['c1', 'c2'] : []), 'clem', ...sw] },
    ] };
  },
  // The night of the Dance of Death: the dead come over the cemetery wall into the streets of E-Rantel. They are real
  // and will fight you; Momon and Nabe walk in through them at midnight (sim/director.js momon_ends ends it at 00:30).
  dance_of_death: (G, why) => {
    const at = { x: 660, z: 680 };
    const small = why === 'no_captive' || why === 'no_crown';
    const before = (b) => ({ do: (g, L, quick) => { if (!g.S.outcomes?.momon_ends) L.beat(b, quick); } });
    return { at, r: 160, view: 40, where: 'in the west of E-Rantel, by the cemetery', beats: [
      { m: -5, say: ['A guard on the cemetery wall', 'Lights down by the mausoleum! More of them than last night!'] },
      { m: 0, scene: true },
      { m: 2, pack: [{ members: [['skeleton'], ['zombie'], ['skeleton']], place: [6, 18], aggro: 12 }, { members: [['zombie'], ['zombie'], ['ghoul']], place: [-14, 22], aggro: 12 },
        ...(small ? [] : [{ members: [['skeleton_warrior'], ['skeleton'], ['skeleton_archer']], place: [20, 30], aggro: 12 }, { members: [['ghoul'], ['ghoul'], ['zombie']], place: [-4, 36], aggro: 12 }])],
        say: ['A guard', 'They\'re over the wall! Into the streets! Bar the doors!'] },
      // (Momon ends the night at half past midnight, sim/director.js momon_ends: come late to it, and he may have already)
      { m: 40, ...before({ put: [['momon', 'momon', { x: 704, z: 668 }], ['nabe', 'nabe', { x: 705, z: 670 }]], go: [['momon', [10, 6]], ['nabe', [11, 8]]], say: ['Momon', 'Nabe. We are going in.'] }) },
      { m: 70, go: [['momon', [0, -12]], ['nabe', [1, -11]]] },
      { m: 90, drop: ['momon', 'nabe'] },
      { m: 200, ...before({ say: ['(From the cemetery)', 'A flash of lightning, far in among the graves. Then silence.'] }) },
      { m: 215 },
    ] };
  },
  hideout_massacre: (G) => ({ at: P('hideout'), r: 60, where: 'at the cave in the eastern hills', beats: [
    { m: -14, put: [['sentry', 'mercenary', [-4, 6]], ['shalltear', 'shalltear', [-48, 14]]], go: [['shalltear', [-3, 3]]] },
    { m: -5, say: ['The sentry', 'Hey! Who goes there? Little girl, you\'re a long way from'], act: [['shalltear', 'attack']] },
    { m: -4, act: [['sentry', 'dead']] },
    { m: -3, drop: ['shalltear'], say: G.S.npcs.brain?.inParty ? ['Brain Unglaus', 'She walked straight past him and in. Into my company\'s cave.'] : ['(From the cave)', 'Shouting. Steel. Then screaming, a great deal of it.'] },
    { m: 0, scene: true },
    { m: 20, drop: ['sentry'] },
  ] }),
  // Zaryusu at the Dragon Tusk (sim/director.js zaryusu_duel, game/lakeduel.js): he comes in along the causeway from the
  // north, with Crusch if she can, to the deck round the fire where Zenberu waits with his warriors; the challenge; the
  // fight (the scene: watch it as a real one, or keep back and see it go as the story has it). Who stands where, and
  // every line, are this game's.
  zaryusu_duel: (G) => {
    const crusch = free(G, 'crusch'), watched = () => !!G.flag('zaryusu.duel_watched'), won = () => !G.flag('zaryusu.duel_lost');
    const DT = ['dt1', 'dt2', 'dt3', 'dt4', 'dt5'], dt = { name: 'A Dragon Tusk warrior', scale: 1.1 };
    const told = (b) => ({ do: (g, L, quick) => { if (!watched()) L.beat(b, quick); } });
    return { at: P('dragontusk'), r: 60, view: 6, stand: { x: P('dragontusk').x + 1, z: P('dragontusk').z - 6 }, where: 'at the Dragon Tusk, on the lake', beats: [
      { m: -16, put: [['zenberu', '@zenberu', [2, 0], { face: [-2, 0] }], ...[[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 3]].map(([x, z], i) => [DT[i], 'lizardman', [x, z], { ...dt, look: { weapon: ['axe', 'club', 'greatsword', 'axe', 'club'][i] }, face: [0, 0] }]),
        ['zaryusu', '@zaryusu', [1, -16]], ...(crusch ? [['crusch', '@crusch', [1, -17]]] : [])],
        go: [['zaryusu', [-2, -1]], ...(crusch ? [['crusch', [-1, -3]]] : [])] },
      { m: -12, near: ['zaryusu', 'zenberu', 6, 8], say: ['Zaryusu Shasha', 'Zenberu Gugu, chief of the Dragon Tusk. I am Zaryusu Shasha of the Green Claw. The dead are coming for every tribe on the lake, yours too. I have come to ask you to stand with us.'] },
      { m: -10, say: ['Zenberu Gugu', 'The traveller with the cold sword. I have heard of you.' ], act: [['zenberu', 'block']] },
      { m: -9, say: ['Zenberu Gugu', 'The Dragon Tusk do not follow words. Fight me, here, one on one, until one of us yields. Win, and we are yours.'] },
      { m: -7, say: [crusch && ['Crusch Lulu', 'Zaryusu. He is the strongest warrior on the lake.'], ['Zaryusu Shasha', 'I know. That is why it has to be me.']].filter(Boolean) },
      { m: -5, go: [['zaryusu', [-2, 0]]], say: ['(The deck)', 'The Dragon Tusk close in round the deck, stamping on the planks.'] },
      { m: 0, scene: true },
      // kept back: it goes as the story has it, in front of you
      { m: 1, ...told({ act: [['zaryusu', 'attack']], say: ['(The deck)', 'Frost Pain hisses. Where it touches Zenberu\'s scales they go white with frost.'] }) },
      { m: 2, ...told({ act: [['zenberu', 'attack']], say: ['(The deck)', 'Zenberu\'s great fist comes down like a falling tree. Zaryusu is not there when it lands.'] }) },
      { m: 3, ...told({ act: [['zaryusu', 'attack'], ['zenberu', 'block']] }) },
      { m: 4, ...told({ act: [['zenberu', 'attack']], say: ['(The deck)', 'The blow catches Zaryusu on the shoulder and spins him round. He comes back with the blade low.'] }) },
      { m: 5, ...told({ act: [['zaryusu', 'attack']], say: ['Zenberu Gugu', 'Hrrh. My arm... it will not close.'] }) },
      { m: 6, do: (g, L, quick) => L.beat(!watched() ? { act: [['zenberu', 'sit']], say: ['Zenberu Gugu', 'Enough! I yield! Cold, that sword is cold. Fine, Zaryusu Shasha. The Dragon Tusk stand with you.'] }
        : { act: [[won() ? 'zenberu' : 'zaryusu', 'sit']] }, quick) },
      // either way, what comes after: a roar for the winner, and the two of them walk out again if he lost
      { m: 8, do: (g, L, quick) => L.beat(won() ? { act: [['zenberu', 'idle']], say: ['A Dragon Tusk warrior', 'He yielded! The chief yielded to a Green Claw!'] }
        : { act: [['zaryusu', 'idle']], go: [['zaryusu', [1, -18]], ...(crusch ? [['crusch', [1, -19]]] : [])] }, quick) },
      { m: 16, drop: ['zaryusu', 'crusch', 'zenberu', ...DT] },
    ] };
  },
  // The Sorcerer King at Feo Jera (sim/director.js dwarf_visit, game/feojera.js): the quagoa come over the bridge into
  // the garrison's yard and the garrison falls back to the gate tunnel; the Sorcerer King comes up the trail with Aura
  // and Shalltear and raises two Death Knights at the wall's gate behind them (the scene: stand in the line, watch, or
  // keep back); the knights break the quagoa; he walks in and asks for the Council; and Gondo, if you know him, comes
  // to ask you what you would do. Who stands where, and every line, are this game's.
  dwarf_visit: (G) => {
    const Y = FJ.YARD, fought = () => !!(G.flag('feojera.fought') || G.flag('feojera.watched')), at = (dx, dz) => ({ x: Y.x + dx, z: Y.z + dz });
    const gondo = () => { const n = G.S.npcs.gondo; return !!(n?.alive && !n.guildNPC && !n.inParty && !n.away); };
    const q = (k, i) => { const [m, look] = FJ.quagoaLook(k); return [k, m, at(-20 + (i % 3), -1 + (i % 3)), { name: k === 'qlord' ? 'A quagoa clan lord' : 'A quagoa', look, face: at(8, 0) }]; };
    const yard = [[-2, -3], [-1, 3], [0, -1], [1, 2], [-3, 1], [2, -3], [0, 1]], cap = G.S.npcs.feo_guard_0 ? '@feo_guard_0' : 'dwarf_soldier';
    const slay = (i) => ({ do: (g, L, quick) => { if (!fought()) L.beat({ act: [[i % 2 ? 'dk2' : 'dk1', 'attack'], ...FJ.QUAGOA.slice(i * 2, i * 2 + 2).map((k) => [k, 'dead'])] }, quick); } });
    return { at: at(0, 0), r: 50, view: 14, stand: at(12, 1), where: 'at the garrison over the Great Rift', beats: [
      { m: -20, put: [...FJ.QUAGOA.map(q), ['feo_guard_0', cap, at(2, 0), { name: 'Captain of the Garrison', face: at(-6, 0) }], ...['d1', 'd2', 'd3'].map((k, i) => [k, 'dwarf_soldier', at(1 + (i % 2), -2 + i * 2), { name: 'A soldier of the garrison', face: at(-6, 0) }])],
        go: FJ.QUAGOA.map((k, i) => [k, at(...yard[i]), { run: true }]), say: ['Captain of the Garrison', 'They\'re over the bridge! Fall back! Fall back to the gate and hold the tunnel!'] },
      { m: -16, go: [['feo_guard_0', at(6, 0)], ['d1', at(5, -2)], ['d2', at(6, 2)], ['d3', at(5, 1)]], act: [['q1', 'attack'], ['d1', 'block']] },
      { m: -10, put: [['ainz', 'ainz', at(-46, 0), { name: 'Ainz Ooal Gown' }], ['aura', 'aura', at(-47, -1), { name: 'Aura Bella Fiora' }], ['shalltear', 'shalltear', at(-47, 1), { name: 'Shalltear Bloodfallen' }]],
        go: [['ainz', at(-24, 0)], ['aura', at(-26, -1)], ['shalltear', at(-26, 1)]] }, // on the deck, not its railings (world/dwarfcity.js BRIDGE)
      { m: -4, say: ['A soldier of the garrison', 'Captain! On the bridge, behind them! Someone is coming over the bridge!'] },
      { m: -2, act: [['ainz', 'cast']], put: FJ.DK.map((k, i) => [k, 'death_knight', at(-7, i ? 2 : -2), { name: 'Death Knight', face: at(0, 0) }]), say: ['(The gate in the wall)', 'Two black knights taller than any man rise out of the ground in the gateway, as if climbing out of a grave.'] },
      { m: 0, scene: true },
      // kept back: the knights cut through them in front of you (fought or watched, they are down already)
      { m: 1, do: (g, L, quick) => L.beat(fought() ? { act: FJ.QUAGOA.map((k) => [k, 'dead']), go: [['dk1', at(-1, -1)], ['dk2', at(0, 2)]] } : { go: [['dk1', at(-2, -2)], ['dk2', at(-1, 2)]], act: [['dk1', 'attack']] }, quick) },
      { m: 2, ...slay(0) }, { m: 3, ...slay(1) }, { m: 4, ...slay(2) }, { m: 5, ...slay(3) },
      { m: 7, go: [['ainz', at(-4, 0)], ['aura', at(-5, -2)], ['shalltear', at(-5, 2)]] },
      { m: 10, say: ['Ainz Ooal Gown', 'I am Ainz Ooal Gown, the Sorcerer King. Your fortress is yours again, captain. Now take me to whoever governs here. I have come to trade.'] },
      { m: 12, say: [['Captain of the Garrison', 'T-to the Regency Council, then. This way, Your... Majesty.'], ['Aura Bella Fiora', 'They\'re so short! And all beard!']] },
      { m: 13, say: ['Shalltear Bloodfallen', 'Mind your manners. The master is here to buy, not to frighten the shopkeepers.'] },
      { m: 14, go: [['feo_guard_0', at(26, 0)], ['ainz', at(24, 0)], ['aura', at(23, -1)], ['shalltear', at(23, 1)], ['dk1', at(9, -1)], ['dk2', at(9, 1)]] },
      { m: 22, drop: ['ainz', 'aura', 'shalltear', 'feo_guard_0'] },
      // a little later Gondo comes out to find you, if you know him and he is free to go
      { m: 30, do: (g, L, quick) => { if (gondo() && FJ.gondoAsks(g)) L.beat({ put: [['gondo', '@gondo', at(24, 0)]], go: [['gondo', at(10, 0), { run: true }]] }, quick); } },
      { m: 34, do: (g, L, quick) => FJ.gondoChoice(g, L, quick) },
      { m: 40, go: [['gondo', at(24, 0)]] },
      { m: 50, drop: ['gondo', 'd1', 'd2', 'd3', ...FJ.DK, ...FJ.QUAGOA] },
    ] };
  },
  // The expedition to Feo Berkana sets out (sim/director.js feo_berkana, game/scenes.js s_feo_berkana, game/berkana.js):
  // the Sorcerer King, Aura and Shalltear and their guide (Gondo, if he goes) come up the north road to the barricade
  // in the outer tunnels, and go out through it into the dark. Who stands where, and every line, are this game's.
  feo_berkana: (G) => {
    const n = G.S.npcs.gondo, gondo = !G.flag('gondo.stays') && (n ? !!(n.alive && !n.guildNPC && !n.inParty) : true); // as game/berkana.js gondoGuides
    const at = (dx, dz) => ({ x: 165 + dx, z: 22 + dz }), out = at(0, -16);
    return { at: at(0, 0), r: 40, view: 12, stand: at(3, 6), where: 'at the barricade in Feo Jera\'s outer tunnels', beats: [
      { m: -16, put: [['ainz', 'ainz', at(0, 26), { name: 'Ainz Ooal Gown', face: out }], ['aura', 'aura', at(-2, 27), { name: 'Aura Bella Fiora', face: out }], ['shalltear', 'shalltear', at(2, 27), { name: 'Shalltear Bloodfallen', face: out }],
        gondo ? ['guide', n ? '@gondo' : 'gondo', at(-1, 29), { name: 'Gondo Firebeard', face: out }] : ['guide', 'dwarf_soldier', at(-1, 29), { name: 'A dwarf of Feo Jera, the guide', face: out }]],
        go: [['ainz', at(0, 0)], ['aura', at(-2, 1)], ['shalltear', at(2, 1)], ['guide', at(-1, 3)]] },
      { m: -11, say: gondo ? ['Gondo Firebeard', 'Feo Berkana. My grandfather\'s grandfather was born there. Nobody\'s walked that road in two hundred years and come back.'] : ['A dwarf of Feo Jera, the guide', 'Two hundred years nobody\'s walked that road. Two hundred years.'] },
      { m: -7, say: [['Aura Bella Fiora', 'Is it far? Ainz-sama, is it far?'], ['Ainz Ooal Gown', 'Far enough. You will have the quagoa to amuse you when we get there.']] },
      { m: -3, say: ['Shalltear Bloodfallen', 'And the dragons, Ainz-sama? Do say I may have a dragon.'] },
      { m: 0, scene: true },
      { m: 2, go: [['ainz', out], ['aura', at(-1, -15)], ['shalltear', at(1, -15)], ['guide', at(0, -14)]] },
      { m: 9, drop: ['ainz', 'aura', 'shalltear', 'guide'] },
    ] };
  },
  lizard_first: (G) => ({ at: P('greenclaw'), r: 80, view: 22, where: 'at the great lake, by Green Claw Village', beats: [
    { m: -13, put: [['l1', 'lizardman', [16, 2]], ['l2', 'lizardman', [17, -2]], ['l3', 'lizardman', [16, 6]], ...(free(G, 'zaryusu') ? [['zaryusu', '@zaryusu', [18, 0]]] : [])],
      say: free(G, 'zaryusu') ? ['Zaryusu Shasha', 'They come from the east. Hold the shallows, and let them come to us.'] : ['A Green Claw warrior', 'The drums! The dead are coming!'] },
    { m: -10, put: [['u1', 'skeleton', [60, 2]], ['u2', 'skeleton', [61, -3]], ['u3', 'zombie', [62, 6]], ['u4', 'skeleton_archer', [64, 0]], ['u5', 'zombie', [63, -6]]],
      go: [['u1', [28, 2]], ['u2', [29, -3]], ['u3', [30, 6]], ['u4', [34, 0]], ['u5', [31, -6]]] },
    { m: 0, scene: true },
    { m: 2, pack: [{ members: [['skeleton', 6], ['skeleton', 6], ['zombie', 6]], place: [30, 0], aggro: 14 }] },
    { m: 60, drop: ['u1', 'u2', 'u3', 'u4', 'u5'] },
    { m: 70, drop: ['l1', 'l2', 'l3', 'zaryusu'] },
  ] }),
  lizard_second: (G) => ({ at: P('greenclaw'), r: 80, view: 22, where: 'at the great lake, by Green Claw Village', beats: [
    { m: -12, put: [['cocytus', 'cocytus', [60, 0]], ['u1', 'skeleton', [64, 4]], ['u2', 'skeleton', [64, -4]], ['u3', 'skeleton', [66, 0]], ['l1', 'lizardman', [16, 2]], ['l2', 'lizardman', [16, -2]], ...(free(G, 'zaryusu') ? [['zaryusu', '@zaryusu', [17, 0]]] : [])],
      go: [['cocytus', [30, 0]]] },
    { m: -5, say: ['Cocytus', 'I Am Cocytus. Come, Warriors Of The Lake. Show Me Your Strength.'] },
    { m: 0, scene: true },
    { m: 30, drop: ['cocytus', 'u1', 'u2', 'u3', 'l1', 'l2', 'zaryusu'] },
  ] }),
  // The Six Arms night in the royal capital (sim/director.js six_arms): a warehouse in the Warehouse District, its
  // door at (130, 202). Inside, four of Six Arms wait for Sebas with Tuare; out in the lane to the west, Zero waits with
  // Succulent, who wears her face. Sebas goes in; Brain, Climb and Lockmeier take the lane. After the turning point
  // (the scene, whatever you chose), Sebas kills the four inside, Climb and Lockmeier beat Succulent (unless you did),
  // and Sebas walks out with Tuare and kills Zero with one blow. Who stands where, and every line, are this game's.
  six_arms: (G) => {
    // Brain Unglaus is there as in the story (he has no record of his own until he joins you), or with you
    const B = G.S.npcs.brain, brainHere = !G.flag('brain.dead') && (B ? B.alive && !B.inParty : true);
    const brain = brainHere || (!!B?.inParty && G.S.abroad?.region === 'capital');
    const unless = (flag, b) => ({ do: (g, L, quick) => { if (!g.flag(flag)) L.beat(b, quick); } });
    return { at: { x: 122, z: 203 }, r: 40, view: 8, stand: { x: 122, z: 206 }, where: 'at a warehouse in the Warehouse District', beats: [
      { m: -20, put: [
        ['peshurian', 'peshurian', { x: 128, z: 196 }, { name: 'Peshurian', face: { x: 130, z: 202 } }], ['malmvist', 'malmvist', { x: 132, z: 196 }, { name: 'Malmvist', face: { x: 130, z: 202 } }],
        ['edstrom', 'edstrom', { x: 129, z: 195 }, { name: 'Edström', face: { x: 130, z: 202 } }], ['davernoch', 'davernoch', { x: 131, z: 195 }, { name: 'Davernoch', face: { x: 130, z: 202 } }],
        ['tuare', 'tuare', { x: 130, z: 194 }, { name: 'Tuare', state: 'sit', face: { x: 130, z: 202 } }],
        ['g1', 'mercenary', { x: 128, z: 204 }, { name: 'Eight Fingers Guard' }], ['g2', 'mercenary', { x: 132, z: 204 }, { name: 'Eight Fingers Guard' }],
        ['zero', 'zero', { x: 111, z: 197 }, { name: 'Zero', face: { x: 122, z: 203 } }], ['succulent', 'succulent', { x: 115, z: 199 }, { name: 'A girl in a maid\'s dress', face: { x: 122, z: 203 } }]],
        say: ['An Eight Fingers guard', 'Eyes on the lane. The letter said he comes alone.'] },
      { m: -14, put: [['sebas', 'sebas', { x: 140, z: 206 }, { name: 'Sebas Tian' }], ['climb', 'climb', { x: 141, z: 208 }, { name: 'Climb' }], ['lockmeier', 'lockmeier', { x: 142, z: 205 }, { name: 'Lockmeier' }],
        ...(brainHere ? [['brain', 'brain', { x: 142, z: 207 }, { name: 'Brain Unglaus' }]] : [])],
        go: [['sebas', { x: 130, z: 206 }], ['climb', { x: 127, z: 207 }], ['lockmeier', { x: 126, z: 205 }], ['brain', { x: 128, z: 208 }]] },
      { m: -10, say: [['An Eight Fingers guard', 'That\'s him. And he\'s brought friends.'], ['Sebas Tian', 'I was asked to come alone. I am sorry to disappoint you.']] },
      { m: -8, go: [['sebas', { x: 130, z: 203 }]], act: [['g1', 'attack']] },
      { m: -7, act: [['sebas', 'smash'], ['g1', 'dead'], ['g2', 'dead']] },
      { m: -6, go: [['sebas', { x: 130, z: 198 }], ['climb', { x: 117, z: 202 }], ['lockmeier', { x: 118, z: 200 }], ['brain', { x: 113, z: 200 }]],
        say: brain ? ['Brain Unglaus', 'Go and get her, old man. We\'ll take whatever is waiting out here.'] : ['Climb', 'Go, Sebas-sama. We will watch the lane!'] },
      { m: -3, say: [['(From inside the warehouse)', 'A man\'s voice, amused: "The butler, at last. Four of us, old man. Did they tell you?"'], ['A girl in a maid\'s dress', 'Climb! Climb, help me, please!']] },
      { m: 0, scene: true },
      // inside: the four go at him together, and do not last
      { m: 1, act: [['peshurian', 'attack'], ['malmvist', 'attack']], say: ['(From inside the warehouse)', 'Steel, a great deal of it, all at once.'] },
      { m: 2, act: [['sebas', 'smash'], ['peshurian', 'dead']] },
      { m: 3, act: [['sebas', 'smash'], ['malmvist', 'dead'], ['edstrom', 'attack']] },
      { m: 4, act: [['sebas', 'smash'], ['edstrom', 'dead'], ['davernoch', 'cast']], say: ['Davernoch', 'I am Davernoch! Death has no hold on m'] },
      { m: 5, act: [['sebas', 'smash'], ['davernoch', 'dead']] },
      // out in the lane: Climb and Lockmeier, and Succulent (unless you beat him already)
      { m: 5, ...unless('sixarms.succulent', { act: [['climb', 'attack'], ['lockmeier', 'attack'], ['succulent', 'attack']], say: ['Lockmeier', 'That isn\'t her, boy! Look at the feet!'] }) },
      { m: 6, ...unless('sixarms.succulent', { act: [['lockmeier', 'attack'], ['climb', 'slash'], ['succulent', 'dead']], say: ['Climb', 'Got him!'] }) },
      // he brings her out, and Zero comes to meet him (on his feet again, if you put him down)
      { m: 6.5, act: [['tuare', 'idle']], go: [['sebas', { x: 130, z: 195 }]] },
      { m: 7.5, go: [['sebas', { x: 130, z: 204 }], ['tuare', { x: 131, z: 203 }]], say: ['Sebas Tian', 'Come, Tuare. It is over. Do not look.'] },
      { m: 9, act: [['zero', 'idle']], go: [['sebas', { x: 117, z: 201 }], ['tuare', { x: 123, z: 204 }], ['zero', { x: 114, z: 199 }]] },
      { m: 11, near: ['sebas', 'zero', 3.5], act: [['zero', 'attack']], say: ['Zero', 'Old man! Everything I have, then!'] },
      { m: 11.5, act: [['sebas', 'smash'], ['zero', 'dead']] },
      { m: 12.5, say: brain ? ['Brain Unglaus', 'One kick. I stood in front of that man and could not find a way in.'] : ['Climb', 'One blow...'] },
      { m: 14, go: [['sebas', { x: 141, z: 206 }], ['tuare', { x: 142, z: 207 }]], say: ['Sebas Tian', 'Thank you, all of you. Now I must take her somewhere safe.'] },
      { m: 18, drop: ['sebas', 'tuare'] },
      { m: 22, drop: ['peshurian', 'malmvist', 'edstrom', 'davernoch', 'g1', 'g2', 'zero', 'succulent', 'climb', 'lockmeier', 'brain'] },
    ] };
  },
  // The morning the workers set out (sim/director.js workers_leave): the teams gather in the street outside the
  // Singing Apple Pavilion in Arwintar and walk to the West Gate. Talk Foresight out of it (game/scenes.js
  // s_workers_leave) and the four go back inside instead.
  workers_leave: (G) => {
    const at = { x: 152, z: 128 }, inn = { x: 152, z: 121 };
    const others = [...HM, ...TENMU, ...DH];
    return { at, r: 40, view: 9, where: 'outside the Singing Apple Pavilion in Arwintar', beats: [
      { m: -16, put: crowd(G, at.x, at.z + 2, inn), say: ['Gringham', 'Is this everyone? His lordship paid for an early start, and I mean to give him one.'] },
      { m: -12, say: lines(said(G, 'hekkeran', 'Last check. Imina, rope and spikes. Roberdyck, the potions.'), said(G, 'roberdyck', 'Counted twice. May the gods count them a third time.')) },
      { m: -8, say: ['Parpatra Ogrion', 'A tomb nobody has heard of, in the Kingdom, and a noble paying in advance. I have done this fifty years, children. Keep your eyes open.'] },
      { m: -3, say: lines(said(G, 'arche', '...This is the last one.'), said(G, 'imina', 'You keep saying that. Good. Mean it.')) },
      { m: 0, scene: true },
      // to the West Gate, without Foresight if they listened to you (and back inside, the four of them)
      { m: 2, do: (g, L, quick) => {
        const stay = !!g.flag('foresight.stopped') || !!g.flag('foresight.hired'), keys = stay ? others : [...fkeys(G), ...others];
        L.beat({ go: column(keys, 66, 128, -1, 0), say: stay ? ['Gringham', 'Suit yourselves. More for us.'] : ['Gringham', 'Move out!'] }, quick);
        if (stay) L.beat({ go: fkeys(G).map((k, i) => [k, { x: inn.x - 1 + i, z: inn.z + 1 }]) }, quick);
      } },
      { m: 8, do: (g, L, quick) => { if (g.flag('foresight.stopped') || g.flag('foresight.hired')) L.beat({ drop: fkeys(G) }, quick); } },
      { m: 22, drop: [...fkeys(G), ...others] },
    ] };
  },
  // The night they go in (sim/director.js workers_raid). Their camp is on the grass south of the Tomb's walls;
  // Parpatra's Dragon Hunt stay up top to look for a second way in (the story's), the rest walk up to the
  // mausoleum's doors. Low undead come out at them and Gringham breaks the first with one blow (the story's); the
  // doors stand open, and they go down. Then two of the Pleiades come out to Dragon Hunt, eight Old Guarders climb
  // out of the grass round them, and the old men die there (the story's; game/dragonhunt.js lets you stand with them
  // or watch). The camp, the times, which of the Pleiades and every line are this game's.
  workers_raid: (G) => {
    const T = TOMB(), door = { x: T.x, z: T.z + 14 }, camp = { x: T.x + 4, z: T.z + 76 }, dhAt = { x: camp.x - 6, z: camp.z - 22 };
    const fs = offJob(G) ? [] : foresight(G), fk = fs.map(([k]) => k);
    const goers = [...HM, ...TENMU, ...fk];
    const fsaid = (id, line) => (fk.includes(id) ? [FNAME[id], line] : null);
    const OG = DHUNT.OG, saved = () => !!G.flag('dragonhunt.saved');
    // four skeletons in front of the old men and four behind
    const guards = OG.map((k, i) => [k, 'old_guarder', { x: dhAt.x - 3 + (i % 4) * 2, z: dhAt.z + (i < 4 ? -4 : 4) }, { name: 'Nazarick Old Guarder', face: dhAt }]);
    return { at: { x: T.x, z: T.z + 40 }, r: 60, view: 24, stand: { x: camp.x + 6, z: camp.z + 4 }, door, where: 'at the white tomb on the grassland', beats: [
      { m: -28, put: crowd(G, camp.x, camp.z, door, fs), say: ['Parpatra Ogrion', 'Dragon Hunt stays up here and looks for a second way in, as we agreed. A fair share of what you find, mind.'] },
      { m: -25, say: lines(fsaid('hekkeran', 'Torches. Foresight goes in behind Heavy Masher.'), fsaid('imina', 'No birds. No insects. Nothing. I don\'t like it.'), fk.length ? null : ['Erya Uzruth', 'Elves! My cloak. And stop shivering; it is unbecoming.']) },
      { m: -21, go: column(goers, door.x, door.z + 12, 0, -1), say: ['Gringham', 'Heavy Masher, with me!'] },
      { m: -12, put: [['sk1', 'skeleton', { x: door.x - 1, z: door.z + 1 }, { name: 'Skeleton', face: camp }], ['sk2', 'skeleton', { x: door.x + 1, z: door.z + 1 }, { name: 'Skeleton', face: camp }], ['sk3', 'skeleton', { x: door.x, z: door.z + 2 }, { name: 'Skeleton', face: camp }]],
        // and the front of the column steps up to meet them: Gringham to the first, his men to the others
        go: [['sk1', { x: door.x - 1, z: door.z + 9 }], ['sk2', { x: door.x + 1, z: door.z + 9 }], ['sk3', { x: door.x, z: door.z + 8 }],
          ['gringham', { x: door.x - 1, z: door.z + 10 }], ['hm2', { x: door.x + 1, z: door.z + 10 }], ['hm3', { x: door.x, z: door.z + 9 }]], say: ['Erya Uzruth', 'Skeletons. The dead keep the door. How very traditional.'] },
      { m: -10, near: ['gringham', 'sk1', 2.5], act: [['gringham', 'smash'], ['sk1', 'dead']], say: ['Gringham', 'Ha! One blow. Is this all the dead have for us?'] },
      { m: -9.5, act: [['hm2', 'attack'], ['sk2', 'dead'], ['hm3', 'attack'], ['sk3', 'dead']] },
      { m: -8, say: lines(fsaid('roberdyck', 'Low undead, and fresh. Something keeps them here.'), ['Gringham', 'Then it keeps gold here too. Doors!']) },
      { m: -6, drop: ['sk1', 'sk2', 'sk3'], go: column(goers, door.x, door.z + 3, 0, -1) },
      { m: -3, say: lines(fsaid('hekkeran', 'The doors are open. Nobody touches anything shiny until Imina has looked at it.'), fsaid('arche', '...There is a lot of magic down there. A lot.'), fk.length ? null : ['Gringham', 'Torches! Erya, try to keep up.']) },
      { m: 0, scene: true },
      { m: 4, drop: goers, go: ring(DH, dhAt.x, dhAt.z, 2), say: ['Parpatra Ogrion', 'And down they go. Spread out, Dragon Hunt. Look for a well, a crack, anything.'] },
      { m: 10, say: ['Parpatra Ogrion', 'Nothing. Not a crack, not a well. Whoever built this did not want a second door.'] },
      // two maids come out of the doors that nobody came back up through
      { m: 12, put: [['yuri', 'yuri', { x: door.x - 1, z: door.z + 1 }, { name: 'Yuri Alpha', face: dhAt }], ['entoma', 'entoma', { x: door.x + 1, z: door.z + 1 }, { name: 'Entoma Vasilissa Zeta', face: dhAt }]],
        go: [['yuri', { x: dhAt.x - 1, z: dhAt.z - 6 }], ['entoma', { x: dhAt.x + 1, z: dhAt.z - 6 }]], say: ['A worker of Dragon Hunt', 'Someone is coming out. Maids? Out of a tomb?'] },
      { m: 15, near: ['yuri', 'parpatra', 12, 8], say: [['Yuri Alpha', 'Good evening. You must be the ones who stayed outside.'], ['Entoma Vasilissa Zeta', 'Eight should be enough.']] },
      // the Old Guarders climb out of the grass round them, front and rear
      { m: 16, put: guards, act: DH.map((k) => [k, 'block']) },
      { m: 17, id: 'ambush', do: (g, L, quick) => DHUNT.ambush(g, L, quick) },
      // the end the story gives them, unless they won
      // (fought out already, with you in it or watching: they lie where they fell, and only the maid's line is left)
      { m: 19, do: (g, L, quick) => {
        if (!saved() && !g.flag('dragonhunt.lost')) L.beat({ act: [['og1', 'attack'], ['og5', 'attack'], ['dh2', 'dead'], ['dh4', 'dead']], say: ['Parpatra Ogrion', 'Three of you? Come on, then! I killed a dragon!'] }, quick);
      } },
      { m: 21, do: (g, L, quick) => { if (!saved() && !g.flag('dragonhunt.lost')) L.beat({ act: [['og2', 'attack'], ['og6', 'attack'], ['og7', 'attack'], ['dh3', 'dead'], ['dh5', 'dead']] }, quick); } },
      { m: 23, do: (g, L, quick) => {
        if (saved()) return;
        const fought = !!g.flag('dragonhunt.lost');
        if (!fought) g.setFlag('dragonhunt.lost', 1);
        L.beat({ act: fought ? [] : [['og3', 'attack'], ['og4', 'attack'], ['og8', 'attack'], ['parpatra', 'dead']], say: ['Yuri Alpha', 'That is all of them. Entoma, help me carry them in. The master has a use for them.'] }, quick);
      } },
      // the skeletons sink back into the ground; the maids go back in, and Dragon Hunt go too, one way or the other
      { m: 28, do: (g, L, quick) => {
        L.beat({ drop: OG }, quick);
        if (saved()) L.beat({ go: DH.map((k, i) => [k, { x: camp.x - 2 + i, z: camp.z + 26 }]) }, quick);
        else L.beat({ go: [['yuri', { x: door.x - 1, z: door.z + 2 }], ['entoma', { x: door.x + 1, z: door.z + 2 }]] }, quick);
      } },
      { m: 36, do: (g, L, quick) => { if (!saved()) L.beat({ drop: DH }, quick); } },
      { m: 40, drop: [...DH, ...OG, 'yuri', 'entoma'] },
    ] };
  },
  // The Third Battle of Carne Village (volume 9): Prince Barbro's army on the south road, his herald at the gate, his
  // men closing round the palisade, and Enri Emmot with the horn. The lines and where everyone stands are this game's.
  carne_third: (G, why) => {
    const enri = free(G, 'enri'), jugem = free(G, 'carne_goblin_0') && !!G.flag('carne.goblins');
    const men = [[-8, 96], [-4, 98], [0, 97], [4, 98], [8, 96], [-6, 102], [2, 103], [6, 102]], keys = men.map((_, i) => 's' + i);
    return { at: P('carne'), r: 90, where: 'at Carne Village', beats: [
      { m: -18, put: [...men.map(([dx, dz], i) => [keys[i], i < 5 ? 'soldier' : 'levy', [dx, dz]]), ['flag', 'kingdom_standard', [0, 106]]],
        go: men.map(([dx, dz], i) => [keys[i], [dx, dz - 30]]), say: ['A villager on the watchtower', 'Soldiers on the south road! Hundreds of them, under a royal banner!'] },
      { m: -14, put: [...(enri ? [['enri', '@enri', [0, 32], { face: [0, 60] }]] : []), ...(jugem ? [['jugem', '@carne_goblin_0', [3, 33], { face: [0, 60] }]] : []), ['herald', 'knight_kingdom', [0, 78]]],
        go: [['herald', [0, 46]], ['flag', [0, 80]]],
        say: [['A herald', 'In the name of Prince Barbro of the Re-Estize Kingdom: open your gate! This village shelters servants of the Crown\'s enemy.'],
          ...(enri ? [['Enri Emmot', 'Carne is nobody\'s enemy. We won\'t open the gate to men who come with their swords out.']] : [['A villager', 'Don\'t open it! Whatever they say, don\'t open it!']])] },
      { m: -8, put: [['f1', 'soldier', [-60, 40]], ['f2', 'soldier', [60, 40]], ['f3', 'levy', [-62, 10]], ['f4', 'levy', [62, 10]]],
        go: [['f1', [-44, 28], { run: true }], ['f2', [44, 28], { run: true }], ['f3', [-46, 4], { run: true }], ['f4', [46, 4], { run: true }], ['herald', [0, 70]]],
        say: jugem ? ['Jugem', 'General! They\'re coming round both sides of the wall. There are far too many of them for us.'] : ['A villager', 'They\'re all round us! There\'s no way out to the forest!'] },
      { m: -3, act: keys.slice(0, 3).map((k) => [k, 'attack']),
        ...(enri ? { say: ['Enri Emmot', why ? 'Then I\'ll blow the horn. It\'s all we have.' : 'Then I\'ll blow the other horn.'] } : {}) },
      { m: 0, scene: true },
      { m: 0, drop: [...keys, 'flag', 'herald', 'f1', 'f2', 'f3', 'f4', 'enri', 'jugem'] },
    ] };
  },
  // The caravan on the West Road (volume 14's cause of the war): its wagons watering at the roadside, a noble house's
  // riders out of the trees to the north. The lines and the staging are this game's.
  caravan_attacked: () => {
    const riders = [[-10, -40], [-4, -42], [4, -42], [10, -40]], rk = riders.map((_, i) => 'r' + i);
    return { at: { x: 462, z: 698 }, r: 90, where: 'on the West Road out of E-Rantel', beats: [
      { m: -12, put: [['w1', 'wagon', [-7, 0], { yaw: -Math.PI / 2 }], ['w2', 'wagon', [6, 0], { yaw: -Math.PI / 2 }], ['master', 'guard', [-1, 3], { name: 'The caravan master' }], ['g1', 'guard', [-8, -3]], ['g2', 'guard', [7, -3]]],
        say: ['The caravan master', 'Water the horses and be quick about it. I want us well down the road before dark.'] },
      { m: -8, put: [...riders.map(([dx, dz], i) => [rk[i], 'soldier', [dx, dz]]), ['knight', 'knight_kingdom', [0, -45]]],
        go: [...riders.map(([dx], i) => [rk[i], [dx, -14], { run: true }]), ['knight', [0, -17], { run: true }]], say: ['A caravan guard', 'Riders! Out of the trees, north side!'] },
      { m: -4, go: [...riders.map(([dx], i) => [rk[i], [dx, -6], { run: true }]), ['knight', [0, -8]]], act: [['r1', 'attack'], ['r2', 'attack']],
        say: [['A knight in a noble house\'s colours', 'That flag is an insult to the Kingdom. Take the wagons. Leave nobody to tell of it.'], ['The caravan master', 'Close up! Close up round the wagons!']] },
      { m: 0, scene: true },
      { m: 0, drop: [...rk, 'knight', 'master', 'g1', 'g2'] },
      { m: 90, drop: ['w1', 'w2'] },
    ] };
  },
  // The refugees on the West Road (this game's own): a column of the fallen Kingdom's people with a cart, coming east;
  // the deserters out of the fields to the south.
  refugee_road: () => {
    const folk = [[-16, 0, 'refugee'], [-13, 1, 'refugee_f'], [-11, -1, 'refugee'], [-8, 1, 'refugee_f'], [-6, 0, 'refugee'], [-3, -1, 'refugee_f']], fk = folk.map((_, i) => 'f' + i);
    const men = [[-8, 40], [-2, 42], [4, 40], [9, 42]], mk = men.map((_, i) => 'm' + i);
    return { at: { x: 300, z: 703 }, r: 90, where: 'on the West Road out of the Kingdom that was', beats: [
      { m: -14, put: [['cart', 'wagon', [-24, 0], { yaw: Math.PI / 2, name: 'A refugee cart' }], ...folk.map(([dx, dz, p], i) => [fk[i], p, [dx - 20, dz]])],
        go: folk.map(([dx, dz], i) => [fk[i], [dx, dz]]), say: ['A woman in the column', 'Two more days to E-Rantel. They say nobody starves there. They say the dead dig the fields.'] },
      { m: -9, put: [...men.map(([dx, dz], i) => [mk[i], 'mercenary', [dx, dz]]), ['sgt', 'merc_captain', [0, 46]]],
        go: [...men.map(([dx], i) => [mk[i], [dx, 12], { run: true }]), ['sgt', [0, 15]]], say: ['An old man in the column', 'Men in the field. Armed. Those are Lord... those were his men.'] },
      { m: -4, go: [...men.map(([dx], i) => [mk[i], [dx, 5], { run: true }]), ['sgt', [0, 7]]],
        say: [['A sergeant in a dead lord\'s colours', 'Everything on the cart, and anything else you\'ve got. There\'s no King to hang us now.'], ['An old soldier in the column', 'Get behind me. All of you, behind me.']] },
      { m: 0, scene: true },
      { m: 0, drop: [...fk, ...mk, 'sgt'] },
      { m: 60, drop: ['cart'] },
    ] };
  },
  // The crossing (volume 14: the Sorcerer Kingdom's army crosses before the day it named): the Kingdom's border watch
  // at its fire where the West Road leaves this map, and the dead coming down the road from the east. This game's own.
  border_crossing: () => {
    const dead = [[40, -2], [40, 2], [43, -2], [43, 2], [46, -2], [46, 2]], dk = dead.map((_, i) => 'd' + i);
    const watch = [['sgt', [-5, 1]], ['w1', [-8, 3]], ['w2', [-7, -2]], ['w3', [-10, 0]]];
    return { at: { x: 40, z: 712 }, r: 80, where: 'where the West Road leaves the Sorcerer Kingdom', beats: [
      { m: -15, put: [['fire', 'prop_beacon', [-6, 4]], ...watch.map(([k, p]) => [k, 'soldier', p, { face: [-6, 4] }])],
        say: ['A watchman of the Kingdom', 'Quiet night. They say the war won\'t start for days yet.'] },
      { m: -11, put: [...dead.map(([dx, dz], i) => [dk[i], 'skeleton', [dx, dz]]), ['dknight', 'death_knight', [36, 0]], ['lich', 'elder_lich', [50, 0]]],
        go: [...dead.map(([dx, dz], i) => [dk[i], [dx - 28, dz]]), ['dknight', [7, 0]], ['lich', [20, 0]]], say: ['A watchman of the Kingdom', 'Sergeant... there\'s something on the road.'] },
      { m: -4, act: [['w1', 'idle']], say: ['The sergeant of the watch', 'Who goes there? In the King\'s name, who goes there?'] },
      { m: 0, scene: true },
      { m: 0, drop: [...dk, 'dknight', 'lich', 'fire', ...watch.map(([k]) => k)] },
    ] };
  },
  massacre: (G) => ({ at: { x: 790, z: 878 }, r: 200, view: 60, where: 'on the Katze Plains', beats: [
    { m: -14, put: [['k1', 'levy', [-40, 6]], ['k2', 'levy', [-41, 2]], ['k3', 'levy', [-40, -2]], ['k4', 'kingdom_standard', [-44, 0]], ...(alive(G, 'gazef') ? [['gazef', 'gazef', [-36, 0]]] : []),
      ...(G.S.npcs.brain?.inParty ? [] : [['brain', 'brain', [-37, 3]]])],
      say: ['A sergeant', 'Hold the line! The Empire will not cross this field today!'] },
    { m: -9, put: [['ainz', 'ainz', [40, 0]], ['dk1', 'death_knight', [42, 4]], ['dk2', 'death_knight', [42, -4]]], say: ['A soldier', 'What... what is that, out in front of the Imperial lines?'] },
    { m: -4, act: [['ainz', 'cast']], say: ['Ainz Ooal Gown', '[Iä Shub-Niggurath].'] },
    { m: 0, scene: true },
    { m: 20, drop: ['k1', 'k2', 'k3', 'k4', 'gazef', 'brain', 'ainz', 'dk1', 'dk2'] },
  ] }),
};
