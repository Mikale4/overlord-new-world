// What you see of the story's events when you are there (game/live.js plays these). Each is a function of the game
// and of why the event is going the way it is (sim/director.js needs()): it gives where the event is centred (at), how
// far from it you still count as there (r), what to call the place, the person it follows when it moves (focus), and
// its beats, in game minutes from the event's time. '@id' as a model is that person of the world as they look
// (sim/npcs.js). The lines are this game's, written to the story's events; none is quoted from the novels.
import { PLACES } from '../world/geo.js';

const P = (id) => ({ x: PLACES[id].x, z: PLACES[id].z });
const alive = (G, id) => !!G.S.npcs[id]?.alive;
const free = (G, id) => alive(G, id) && !G.S.npcs[id]?.inParty;
const SWORDS = ['peter', 'lukrut', 'ninya', 'dyne'];
// a row of people standing around a point, so nobody stands inside anybody else
const row = (keys, x, z, dx = 1.4, dz = 0.9) => keys.map((k, i) => [k, { x: x + (i % 4) * dx - 2, z: z + Math.floor(i / 4) * dz }]);

export const TEASE = {
  hollin_raid: () => 'Riders in Imperial armour were seen on the east road this morning, heading for the villages along the forest.',
  carne_raid: () => 'A man with a cut across his face staggers out of the trees: knights, he says, are burning the villages. Carne is next on their road.',
  sunlight: () => 'Warrior-Captain Gazef Stronoff is at Carne Village, and his scouts say strangers in white robes are closing in around it.',
  momon_registers: () => 'The adventurers\' inn in E-Rantel is full this morning: a pair of newcomers have been seen at the guild, and they are taking a room.',
  hamsuke: () => 'An escort from E-Rantel is taking a young apothecary into the Great Forest north of Carne for herbs: right into the territory of the Wise King of the Forest.',
  clementine: (G, why) => why === 'khajit' ? 'Robed men have been seen around the Bareare apothecary in E-Rantel since dusk. They do not look like customers.'
    : 'A cheerful blonde woman in a cloak has been asking all over E-Rantel where the Bareare boy lives. Tonight she found out.',
  dance_of_death: () => 'The cemetery guards in E-Rantel have seen lights among the graves every night this week. Tonight there are a great many of them.',
  hideout_massacre: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus wants to go back to the Death Contract\'s cave in the eastern hills tonight, to settle things with his old company. He asks you to come.'
    : 'A girl in a ball gown was seen walking the east road at dusk, alone, toward the hills where the mercenaries keep their cave.',
  god_battle: () => 'Something is going on in the northern forest tonight. Hunters have come out of it white-faced, and the birds have left.',
  lizard_first: () => 'An army of the dead is marching through the marshes on the lizardmen\'s villages by the great lake.',
  lizard_second: () => 'A second army has come to the great lake, and a giant in ice-blue armour walks at the head of it.',
  massacre: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus means to stand beside Gazef Stronoff on the Katze Plains. He asks you to come with him.'
    : 'The Kingdom\'s army and the Empire\'s are drawn up on the Katze Plains. The battle is expected at noon.',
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
    { m: -40, put: [...(alive(G, 'gazef') ? [['gazef', 'gazef', [-6, 0]]] : []), ['s1', 'soldier', [-7, 2]], ['s2', 'soldier', [-7, -2]]], say: ['A soldier', 'Captain! There are robed men on every side of the village!'] },
    { m: -30, put: [['w1', 'scripture', [-62, 12]], ['w2', 'scripture', [-64, -10]], ['w3', 'scripture', [-58, 24]], ['a1', 'angel', [-60, 4]], ['a2', 'angel', [-60, -4]]],
      go: [['w1', [-46, 10]], ['w2', [-47, -8]], ['w3', [-44, 20]], ['a1', [-42, 3]], ['a2', [-42, -3]]] },
    { m: -20, say: ['Gazef Stronoff', 'They are here for me, not for the village. We ride out and break their circle.'], go: [['gazef', [-30, 0], { run: true }], ['s1', [-29, 2], { run: true }], ['s2', [-29, -2], { run: true }]] },
    { m: -10, act: [['gazef', 'slash'], ['a1', 'cast']], say: ['Gazef Stronoff', 'Is that all the Theocracy has?'] },
    { m: 0, scene: true },
    { m: 15, drop: ['w1', 'w2', 'w3', 'a1', 'a2', 's1', 's2', 'gazef'] },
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
    return { at: den, r: 70, focus: 'momon', where: 'in the Great Forest north of Carne', stand: { x: 470, z: 418 }, beats: [
      { m: -180, put: row(keys, 466, 428).map(([k, p]) => [k, party.find((q) => q[0] === k)[1], p, { face: { x: den.x, z: den.z } }]),
        say: lines(said('nfirea', 'Nfirea Bareare', 'The herbs I need grow along the forest edge, inside the Wise King\'s territory. It hasn\'t come out in years. I hope.'), ['Momon', 'Then let us go. Stay close.']),
        watch: { who: 'momon', near: 6, secs: 12, warn: (g, L) => g.scenes.momonWarn(L), fight: (g, L) => g.scenes.momonFight(L) } },
      { m: -170, go: walk(460, 405), say: lines(said('peter', 'Peter Mork', 'Stay together. Lukrut, take the front.')) },
      { m: -150, say: lines(said('lukrut', 'Lukrut Volve', 'Nabe-chan! When we\'re back in town, one drink. Just one!'), ['Nabe', 'Be quiet, insect.']) },
      { m: -140, go: walk(452, 385) },
      { m: -120, act: [['nfirea', 'work']], say: lines(said('nfirea', 'Nfirea Bareare', 'Here! A whole stand of them. Give me a little while.')) },
      { m: -100, go: walk(446, 365), act: [['nfirea', 'work']] },
      { m: -80, say: lines(said('dyne', 'Dyne Woodwonder', 'The birds have gone quiet. We are being watched, I think.')) },
      { m: -60, put: [['aura', 'aura', { x: 452, z: 330 }, { face: { x: 440, z: 340 } }]] },
      { m: -50, go: walk(442, 345), say: ['Momon', 'Everyone, behind me.'] },
      { m: -15, say: lines(said('ninya', 'Ninya', 'Something big is coming through the trees!'), ['Momon', 'Nfirea. If it can be taken alive, I will try.']) },
      ...(why ? [
        { m: -5, say: ['Momon', '...Nothing. Its tracks are old, and there is blood on the ground. Someone has been here before us.'] },
      ] : [
        { m: -5, do: (g, L) => { L.run.hideLoc = 'wiseking'; }, put: [['hamsuke', 'hamster', den, { scale: 1.3, face: { x: 440, z: 340 } }]], go: [['hamsuke', { x: 439, z: 334 }, { run: true }]],
          say: ['The Wise King of the Forest', 'Who walks into my territory, de gozaru? Turn back now, or be eaten!'] },
      ]),
      { m: 0, scene: true, watch: null },
      { m: 5, say: why ? ['Momon', 'We have the herbs. Back to Carne.'] : ['Hamsuke', 'I am yours, my lord, my whole life, de gozaru!'], go: walk(465, 425).concat(why ? [] : [['hamsuke', { x: 469, z: 423 }]]), drop: ['aura'] },
      { m: 40, drop: [...keys, 'hamsuke'] },
    ] };
  },
  clementine: (G, why) => {
    const at = { x: 692, z: 705 }, khajit = why === 'khajit';
    return { at, r: 30, view: 9, where: 'at the Bareare apothecary in E-Rantel', beats: khajit ? [
      { m: -25, put: [['c1', 'cultist', [-16, -3]], ['c2', 'cultist', [-17, -1]], ['c3', 'cultist', [-15, -5]]], go: [['c1', [-1, 0]], ['c2', [-2, 1]], ['c3', [-4, -3]]] },
      { m: -18, drop: ['c1', 'c2'], put: [['khajit', 'khajit', [-18, -4]]], go: [['khajit', [-3, -2]]], say: ['A bald man in black robes', 'The boy. Only the boy. Quickly.'] },
      { m: -9, say: ['(From inside the shop)', 'Shouting, a crash, a scream, cut short.'] },
      { m: -2, put: [['c1', 'cultist', [-1, 0]], ['c2', 'cultist', [-2, 1]]] },
      { m: 0, scene: true },
      { m: 4, go: [['khajit', { x: 660, z: 680 }], ['c1', { x: 661, z: 682 }], ['c2', { x: 659, z: 682 }], ['c3', { x: 662, z: 679 }]] },
      { m: 12, drop: ['khajit', 'c1', 'c2', 'c3'] },
    ] : [
      { m: -25, put: [['clem', 'clementine', [-18, -2]]], go: [['clem', [-1, 0]]], say: ['A cheerful voice', 'Bareare, Bareare... here we are!'] },
      { m: -20, drop: ['clem'] },
      { m: -15, put: [['c1', 'cultist', [-8, 5]], ['c2', 'cultist', [-9, 6]]] },
      { m: -9, say: ['(From inside the shop)', 'Steel, a crash, someone shouting a name. Then laughter: light and delighted.'] },
      { m: -2, put: [['clem', 'clementine', [-1, 0]]] },
      { m: 0, scene: true },
      { m: 4, go: [['c1', { x: 660, z: 680 }], ['c2', { x: 661, z: 682 }]] },
      { m: 12, drop: ['c1', 'c2', 'clem'] },
    ] };
  },
  // The night of the Dance of Death: the dead come over the cemetery wall into the streets of E-Rantel. They are real
  // and will fight you; Momon and Nabe walk in through them at midnight (sim/director.js momon_ends ends it at 00:30).
  dance_of_death: (G, why) => {
    const at = { x: 660, z: 680 };
    const small = why === 'no_captive' || why === 'no_crown';
    return { at, r: 160, view: 40, where: 'in the west of E-Rantel, by the cemetery', beats: [
      { m: -20, say: ['A guard on the cemetery wall', 'Lights down by the mausoleum! More of them than last night!'] },
      { m: 0, scene: true },
      { m: 2, pack: [{ members: [['skeleton'], ['zombie'], ['skeleton']], place: [6, 18], aggro: 12 }, { members: [['zombie'], ['zombie'], ['ghoul']], place: [-14, 22], aggro: 12 },
        ...(small ? [] : [{ members: [['skeleton_warrior'], ['skeleton'], ['skeleton_archer']], place: [20, 30], aggro: 12 }, { members: [['ghoul'], ['ghoul'], ['zombie']], place: [-4, 36], aggro: 12 }])],
        say: ['A guard', 'They\'re over the wall! Into the streets! Bar the doors!'] },
      { m: 40, put: [['momon', 'momon', { x: 704, z: 668 }], ['nabe', 'nabe', { x: 705, z: 670 }]], go: [['momon', [10, 6]], ['nabe', [11, 8]]], say: ['Momon', 'Nabe. We are going in.'] },
      { m: 70, go: [['momon', [0, -12]], ['nabe', [1, -11]]] },
      { m: 90, drop: ['momon', 'nabe'] },
      { m: 200, say: ['(From the cemetery)', 'A flash of lightning, far in among the graves. Then silence.'] },
      { m: 215 },
    ] };
  },
  hideout_massacre: (G) => ({ at: P('hideout'), r: 60, where: 'at the cave in the eastern hills', beats: [
    { m: -20, put: [['sentry', 'mercenary', [-4, 6]], ['shalltear', 'shalltear', [-48, 14]]], go: [['shalltear', [-3, 3]]] },
    { m: -12, say: ['The sentry', 'Hey! Who goes there? Little girl, you\'re a long way from'], act: [['shalltear', 'attack']] },
    { m: -11, act: [['sentry', 'dead']] },
    { m: -10, drop: ['shalltear'], say: G.S.npcs.brain?.inParty ? ['Brain Unglaus', 'She walked straight past him and in. Into my company\'s cave.'] : ['(From the cave)', 'Shouting. Steel. Then screaming, a great deal of it.'] },
    { m: 0, scene: true },
    { m: 20, drop: ['sentry'] },
  ] }),
  god_battle: () => ({ at: { x: 600, z: 150 }, r: 220, view: 120, where: 'at the edge of the northern forest', beats: [{ m: 0, scene: true }] }),
  lizard_first: (G) => ({ at: P('greenclaw'), r: 80, view: 22, where: 'at the great lake, by Green Claw Village', beats: [
    { m: -30, put: [['l1', 'lizardman', [16, 2]], ['l2', 'lizardman', [17, -2]], ['l3', 'lizardman', [16, 6]], ...(free(G, 'zaryusu') ? [['zaryusu', '@zaryusu', [18, 0]]] : [])],
      say: free(G, 'zaryusu') ? ['Zaryusu Shasha', 'They come from the east. Hold the shallows, and let them come to us.'] : ['A Green Claw warrior', 'The drums! The dead are coming!'] },
    { m: -20, put: [['u1', 'skeleton', [60, 2]], ['u2', 'skeleton', [61, -3]], ['u3', 'zombie', [62, 6]], ['u4', 'skeleton_archer', [64, 0]], ['u5', 'zombie', [63, -6]]],
      go: [['u1', [28, 2]], ['u2', [29, -3]], ['u3', [30, 6]], ['u4', [34, 0]], ['u5', [31, -6]]] },
    { m: 0, scene: true },
    { m: 2, pack: [{ members: [['skeleton', 6], ['skeleton', 6], ['zombie', 6]], place: [30, 0], aggro: 14 }] },
    { m: 60, drop: ['u1', 'u2', 'u3', 'u4', 'u5'] },
    { m: 70, drop: ['l1', 'l2', 'l3', 'zaryusu'] },
  ] }),
  lizard_second: (G) => ({ at: P('greenclaw'), r: 80, view: 22, where: 'at the great lake, by Green Claw Village', beats: [
    { m: -20, put: [['cocytus', 'cocytus', [60, 0]], ['u1', 'skeleton', [64, 4]], ['u2', 'skeleton', [64, -4]], ['u3', 'skeleton', [66, 0]], ['l1', 'lizardman', [16, 2]], ['l2', 'lizardman', [16, -2]], ...(free(G, 'zaryusu') ? [['zaryusu', '@zaryusu', [17, 0]]] : [])],
      go: [['cocytus', [30, 0]]] },
    { m: -8, say: ['Cocytus', 'I Am Cocytus. Come, Warriors Of The Lake. Show Me Your Strength.'] },
    { m: 0, scene: true },
    { m: 30, drop: ['cocytus', 'u1', 'u2', 'u3', 'l1', 'l2', 'zaryusu'] },
  ] }),
  massacre: (G) => ({ at: { x: 790, z: 878 }, r: 200, view: 60, where: 'on the Katze Plains', beats: [
    { m: -40, put: [['k1', 'levy', [-40, 6]], ['k2', 'levy', [-41, 2]], ['k3', 'levy', [-40, -2]], ['k4', 'kingdom_standard', [-44, 0]], ...(alive(G, 'gazef') ? [['gazef', 'gazef', [-36, 0]]] : []),
      ...(G.S.npcs.brain?.inParty ? [] : [['brain', 'brain', [-37, 3]]])],
      say: ['A sergeant', 'Hold the line! The Empire will not cross this field today!'] },
    { m: -25, put: [['ainz', 'ainz', [40, 0]], ['dk1', 'death_knight', [42, 4]], ['dk2', 'death_knight', [42, -4]]], say: ['A soldier', 'What... what is that, out in front of the Imperial lines?'] },
    { m: -10, act: [['ainz', 'cast']], say: ['Ainz Ooal Gown', '[Iä Shub-Niggurath].'] },
    { m: 0, scene: true },
    { m: 20, drop: ['k1', 'k2', 'k3', 'k4', 'gazef', 'brain', 'ainz', 'dk1', 'dk2'] },
  ] }),
};
