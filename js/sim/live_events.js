// What you see of the story's events when you are there (game/live.js plays these). Each is a function of the game
// and of why the event is going the way it is (sim/director.js needs()): it gives where the event is centred (at), how
// far from it you still count as there (r), what to call the place, the person it follows when it moves (focus), and
// its beats, in game minutes from the event's time. '@id' as a model is that person of the world as they look
// (sim/npcs.js). The lines are this game's, written to the story's events; none is quoted from the novels.
import { PLACES } from '../world/geo.js';
import { invCount } from '../rpg/character.js';
import { RANKS } from './society.js';

const P = (id) => ({ x: PLACES[id].x, z: PLACES[id].z });
const alive = (G, id) => !!G.S.npcs[id]?.alive;
const free = (G, id) => alive(G, id) && !G.S.npcs[id]?.inParty;
const SWORDS = ['peter', 'lukrut', 'ninya', 'dyne'];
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
const carries = (G, id) => invCount(G.S.inv || [], id) > 0 || (G.partyChars?.() || [G.S.player]).some((c) => Object.values(c?.equip || {}).includes(id));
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
  god_battle: (G) => rankAt(G, 'mithril') && 'the guild has called on its mithril and adamantite teams',
  lizard_first: (G) => or(yours(G, LAKE), G.S.origin === 'lake' && 'you have been living on the shore of the great lake', (G.S.factions?.lizardmen || 0) >= 20 && 'the Green Claw count you a friend'),
  lizard_second: (G) => or(yours(G, LAKE), G.S.origin === 'lake' && 'you have been living on the shore of the great lake', (G.S.factions?.lizardmen || 0) >= 20 && 'the Green Claw count you a friend'),
  six_arms: (G) => or(yours(G, ['brain']), G.flag('raid.joined') && 'you went into the Eight Fingers\' brothel with Sebas and Climb'),
  massacre: (G) => or(G.S.service?.army && `you serve in the ${G.S.service.army === 'empire' ? 'Empire\'s' : 'Kingdom\'s'} army`, yours(G, ['brain'])),
};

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
  six_arms: (G) => G.S.npcs.brain?.inParty ? 'Brain Unglaus comes back from the old butler\'s house white in the face. "The Eight Fingers took the girl he saved. Tuare. They left a letter: he is to come to a warehouse in the south, alone, tonight." He checks his katana. "He is not going alone. Neither am I."'
    : 'Word in the street: the Eight Fingers took a girl from a house in the capital to get at the old man who keeps it, and told him to come to a warehouse in the south, alone, tonight. He is going. He is not going alone.',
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
    return { at: { x: 122, z: 203 }, r: 40, view: 8, stand: { x: 122, z: 206 }, lead: 25, where: 'at a warehouse in the Warehouse District', beats: [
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
