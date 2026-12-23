// The workers' night in the Great Tomb of Nazarick (sim/director.js workers_raid), as you live it inside the Tomb
// (game/tomb.js TombVisit with why 'raid' or 'raidwatch'). Two ways in:
//
//  - 'raid': you went down the mausoleum's stair with the workers (game/scenes.js s_workers_raid). On the First Floor
//    the teams split up to loot it (the story's), and you choose whom to go with:
//      Heavy Masher: a trap sets Gringham and his men down in the Black Capsule on the Second Floor, Kyouhukou's room
//        of cockroaches, and one of them somewhere else, in Neuronist Painkill's chamber; they die there (the
//        story's). Keep up with Gringham, or hang back with that one, Dolf (his name, and that you can be with him,
//        are this game's), and come down with him in the Room of Truth in the Frozen Prison on the Fifth Floor, before
//        Neuronist and her four Torturers. Either way, fight beside them, or put your back to the wall and watch.
//      Tenmu: Erya Uzruth and his three elves are set down on the sand of the Amphitheatre, where Aura tests Hamsuke's
//        training on him; he shrieks at his elves to heal him, they mock him, and Hamsuke crushes his face (the
//        story's; Hamsuke is Momon's beast by then, and if she is not in the Tomb in your game one of Aura's beasts,
//        this game's, stands in for her). Stand with him, or watch; then Foresight come down on the same sand.
//      Foresight: they try a side room, and it is a teleport trap (the story has traps of the kind; that it is
//        theirs is this game's): it sets you down with them on the sand of the Amphitheatre on the Sixth Floor, where
//        Ainz Ooal Gown comes out to meet them (the story's). Win beside Heavy Masher or Dolf and he sends you there too,
//        if you will go (this game's).
//    On the sand (the owner's rules). Serve the Tomb, and you cannot raise a hand against him: you can only bargain for
//    their lives, and he grants it to one who stands as high with him as FREE_FAVOR and to nobody else; refused, he
//    kills them. Anyone else can stand with Foresight, or step away and watch them die. Stand with them and he fights you
//    as a warrior first, with a sword and a shield and no magic (the story has him try his hand at it on them). Lose, and
//    that is the end of it: they die, and you wake by Carne with the night gone from your head. Beat him, and he puts the
//    sword away and fights you again as what he is. Beat him then (he is beaten, not killed) and his Guardians would have
//    your head, but he holds them off: he has taken an interest in you. You are the Tomb's enemy, and he sets you and the
//    four of them down outside it, remembering everything.
//  - 'raidwatch': you serve the Tomb, and Lupusregina takes you down to watch from the guild's box over the north
//    stands. Watch Hamsuke's test of Erya first, or have her take you to the bars of the Black Capsule to see Heavy
//    Masher's end, or by Gate into a corner of the Room of Truth to see the fifth man's; then Foresight: watch (the
//    fight is played out on the sand, and you see it), go down and face the four yourself, or bargain for them, as above.
//
// Saved from him either way, Foresight owe you their lives: they ask to join your guild, all four together, as soon as
// you are out (game/owed.js). The other teams, if they beat what the Tomb set on them, are let go with the night taken
// out of their heads. Every line, the traps, the box, the checks and the outcomes are this game's own; that any of them
// can live is too. The story has all of them killed there.
import { dayOf } from '../sim/time.js';
import { remember } from '../sim/npcs.js';
import { presetModel } from '../render/models.js';
import { TOMB, HOUSE5 } from '../world/tomb.js';
import { FLOOR_DEFS } from './floor.js';
import { modelForNPC, worldLook } from './entities.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { unitFromChar, unitFromMonster } from '../rpg/combat.js';
import * as CH from '../rpg/character.js';
import * as NZ from '../rpg/nazarick.js';
import * as OW from './owed.js';

export const FORESIGHT_IDS = ['hekkeran', 'imina', 'roberdyck', 'arche'];
const BASE = TOMB.base;
const W = -Math.PI / 2, E = Math.PI / 2;
const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// the Amphitheatre's sand (world/tomb.js AMPH: centred on 46, 159), and the guild's box over the north stands
export const SAND = { x: 46, y: BASE + 1, z: 159 };
export const BOX = { x: 46, y: BASE + 11, z: 141 };
const SPOT = {
  you: { x: 52, z: 159, yaw: W },
  hekkeran: { x: 51, z: 157, yaw: W }, imina: { x: 51, z: 161, yaw: W }, roberdyck: { x: 53, z: 157, yaw: W }, arche: { x: 53, z: 161, yaw: W },
  ainz: { x: 39, z: 159, yaw: E }, aura: { x: 40, z: 155, yaw: E }, mare: { x: 40, z: 163, yaw: E },
  lupus: { x: 44, z: 141, yaw: 0 },
};
const NAME = { hekkeran: 'Hekkeran Termite', imina: 'Imina', roberdyck: 'Roberdyck Goltron', arche: 'Arche Eeb Rile Furt' };
// The Black Capsule on the Second Floor (world/deep.js: x 102-120, z 230-246), and the bars of its door you can look
// in through; Heavy Masher come down at its east end, Kyouhukou is at the west
export const CAPSULE = { x: 111, y: BASE + 1, z: 238 };
export const CAPSULE_SEAT = { x: 99, y: BASE + 1, z: 238 };
const CSPOT = {
  you: { x: 117, z: 238, yaw: W }, wall: { x: 119, z: 238, yaw: W },
  gringham: { x: 115, z: 237, yaw: W }, hm2: { x: 115, z: 239, yaw: W }, hm3: { x: 116, z: 236, yaw: W }, hm4: { x: 116, z: 240, yaw: W },
  kyouhukou: { x: 105, z: 238, yaw: E },
};
// four of Heavy Masher come down in the Capsule (the fifth, Dolf, in Neuronist's chamber), and the three elves of Tenmu
const HMK = ['gringham', 'hm2', 'hm3', 'hm4'], ELVES = ['elf1', 'elf2', 'elf3'];
const PRESET = { gringham: 'gringham', hm2: 'mercenary', hm3: 'mercenary', hm4: 'soldier', hm5: 'mercenary', erya: 'erya', elf1: 'elf_slave', elf2: 'elf_slave', elf3: 'elf_slave' };
const TNAME = { gringham: 'Gringham', hm2: 'A worker of Heavy Masher', hm3: 'A worker of Heavy Masher', hm4: 'A worker of Heavy Masher', hm5: 'Dolf of Heavy Masher', erya: 'Erya Uzruth', elf1: 'One of Erya\'s elves', elf2: 'One of Erya\'s elves', elf3: 'One of Erya\'s elves' };
// The Room of Truth, on the ground floor of the Frozen Prison on the Fifth Floor (world/tomb.js HOUSE5: inside it x
// 19-27, z 41-47): the long table in the middle, Neuronist Painkill's chair at its east end, her four Torturers about
// it. Dolf, and you if you hung back with him, come down at its west end; Lupusregina's Gate opens in its south-west
// corner. That it is there (the story puts her in the Frozen Prison), and how it is laid out, are this game's.
export const TRUTH = { x: 22, y: BASE + 1, z: 44 }; // the open boards beside the table, where a fight there is centred
// a fight or a bout there is seen from above, with the house over head height (its upper storey, its roof and eaves)
// cut away, as in a room of a building (game.js startBattle, spectateBout o.cut)
export const TRUTH_CUT = { box: { x0: HOUSE5.x0 - 1, z0: HOUSE5.z0 - 1, x1: HOUSE5.x1 + 2, z1: HOUSE5.z1 + 2 }, y: BASE + 3.9 };
const RSPOT = {
  you: { x: 20, z: 43, yaw: E }, hm5: { x: 20, z: 45, yaw: E }, wall: { x: 19, z: 42, yaw: E }, corner: { x: 19, z: 47, yaw: E }, lupus: { x: 20, z: 47, yaw: E },
  neuronist: { x: 26, z: 44, yaw: W }, t0: { x: 24, z: 42, yaw: W }, t1: { x: 24, z: 46, yaw: W }, t2: { x: 26, z: 42, yaw: W }, t3: { x: 26, z: 46, yaw: W },
  table: { x: 24, z: 44, yaw: E },
};
const TORT = ['t0', 't1', 't2', 't3'];
const TORT_IDS = TORT.map((k) => 'raid_' + k);
// Neuronist Painkill and her four Torturers; when only Dolf stands against them, she stays in her chair and watches
export function truthFoes(side = 'enemy', withHer = true) {
  const her = unitFromMonster('neuronist', side, { uid: 'neuronist' });
  her.key = 'neuronist';
  return [...(withHer ? [her] : []), ...TORT.map((k, i) => Object.assign(unitFromMonster('torturer', side, { uid: 'torturer' + i, name: 'Torturer' }), { key: k }))];
}
// Tenmu on the sand, where Foresight will come down after them; and where they are when it is over
const TSPOT = {
  you: { x: 54, z: 163, yaw: W }, erya: { x: 51, z: 159, yaw: W }, elf1: { x: 54, z: 157, yaw: W }, elf2: { x: 55, z: 159, yaw: W }, elf3: { x: 54, z: 161, yaw: W },
  beast: { x: 40, z: 159, yaw: E }, after: { x: 51, z: 168, yaw: W },
};
// A worker of the other teams as a battle unit (data/monsters.js: gringham, erya, worker)
export function teamUnit(k, side) {
  const id = k === 'gringham' || k === 'erya' ? k : 'worker';
  const u = unitFromMonster(id, side, { uid: 'tm_' + k, name: TNAME[k], model: PRESET[k] });
  u.key = k;
  if (side === 'ally') u.controlled = false;
  return u;
}
// Hamsuke is in the Tomb if Momon took her (sim/director.js hamsuke); otherwise one of Aura's beasts tests Erya
const hamsukeIn = (S) => !!S.flags['hamsuke.gone'] && !S.flags['hamsuke.dead'] && !S.flags['hamsuke.player'];
export function beastUnit(S, side = 'enemy') { return unitFromMonster(hamsukeIn(S) ? 'hamsuke_tomb' : 'aura_beast', side, { uid: 'tomb_beast' }); }
// tie each unit to the actor standing for it in the room, so the fight starts where they stand (game.js)
function standing(v, units, ids) { units.forEach((u, i) => { const e = ids[i] && v.find(ids[i]); if (e) u.ent = e; }); return units; }
const CAPSULE_IDS = ['raid_kyou', ...[0, 1, 2, 3, 4, 5].map((i) => 'raid_roach' + i)];
// Kyouhukou and as many of his kin as can get at you
export function capsuleFoes(side = 'enemy') { return [unitFromMonster('kyouhukou', side, { uid: 'kyouhukou' }), ...[1, 2, 3, 4, 5, 6].map((i) => unitFromMonster('roach', side, { uid: 'roach' + i }))]; }

// The master of the Tomb on the sand, as the warrior he is trying to be: a sword, a round shield, and none of his magic
// (data/monsters.js ainz_warrior). o.waits: how many of his own turns he stands and lets them come at him first; then he
// takes his time for o.toying more, nothing that strikes many at once, unless they hurt him (rpg/battleai.js).
export function ainzFighter(side = 'enemy', o = {}) {
  const u = unitFromMonster('ainz_warrior', side, {});
  u.waits = o.waits || 0; u.toying = o.toying || 0;
  u.waitLine = 'Ainz Ooal Gown settles the shield on his arm, and lets them come.';
  return u;
}
// and as himself: everything he has, from the first turn (rpg/battleai.js u.allOut)
export const ainzHimself = () => unitFromMonster('ainz', 'enemy', { model: 'ainz_unmasked' });

// One of Foresight as they fight (data/story_recruits.js: their classes, gear and martial arts), on either side; or one
// of the Swords of Darkness (game/scenes.js swordsUnits), who look as they do in the world.
export function foresightUnit(g, id, side) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id, name: R.name, race: R.race, sex: R.sex, look: { ...(!R.preset && g.S.npcs[id] ? worldLook(g.S.npcs[id]) : {}), sex: R.sex }, karma: R.karma, fixedKit: true });
  for (const [cls, n] of R.classes) for (let i = 0; i < n; i++) {
    if (!Object.keys(c.classes).length) CH.addClassLevel(c, cls, true);
    else { c.pendingLevels++; CH.addClassLevel(c, cls); }
  }
  for (const [slot, it] of Object.entries(R.equip || {})) if (ITEMS[it]) c.equip[slot] = it;
  for (const a of R.learned || []) if (ABILITIES[a] && !c.learned.includes(a)) c.learned.push(a);
  c.preset = R.preset; c.tactic = 'balanced';
  CH.restore(c);
  return unitFromChar(c, side, { uid: 'fs_' + id, controlled: false });
}
// Foresight who are here: alive, and not yours already
export const foresightHere = (S) => FORESIGHT_IDS.filter((id) => !S.npcs[id] || (S.npcs[id].alive && !S.npcs[id].guildNPC && !S.npcs[id].inParty));
// and of those, the ones at the Tomb that night: none, if you hired them away or talked them out of it
export const foresightGoing = (S) => (S.flags['foresight.hired'] || S.flags['foresight.stopped'] ? [] : foresightHere(S));

// Whether you are the Tomb's servant to him tonight, who may bargain and may not fight; and how high you must stand with
// him (favour: rpg/nazarick.js) for him to let four thieves walk out of his house because you asked. Past the
// highest rank there is (Honoured Servant, 400).
export const FREE_FAVOR = 500;
export const serves = (S) => NZ.naz(S).stance === 'servant';
export const canFree = (S) => (NZ.naz(S).favor || 0) >= FREE_FAVOR;
const askLabel = (S) => `Bargain with him: spare them, and set them free (${FREE_FAVOR} favour with the Tomb; you have ${Math.floor(NZ.naz(S).favor || 0)})`;
// The Guardians who come running when he goes down, and where they pull up
const GUARD = { albedo: { x: 42, z: 158, yaw: E }, shalltear: { x: 42, z: 161, yaw: E }, cocytus: { x: 41, z: 153, yaw: E }, demiurge: { x: 41, z: 166, yaw: E } };
const GNAME = { albedo: 'Albedo', shalltear: 'Shalltear Bloodfallen', cocytus: 'Cocytus', demiurge: 'Demiurge' };

export class WorkersRaid {
  // out.how: what came of Foresight ('lost', 'won' or 'freed' if you saved them, 'mine' if you killed them); out.team: whom you went with ('fs', 'hm',
  // 'tenmu', or 'hm5' with Dolf); out.hm, out.hm5 and out.tenmu: what came of those, if you saw it ('saved' or 'lost');
  // out.aside: you serve him, and stood by on the sand while he killed Foresight, and remember it
  constructor(v) { this.v = v; this.g = v.g; this.out = { how: 'lost', fought: false, beaten: false, watched: false, team: 'fs', hm: null, hm5: null, tenmu: null }; }
  get S() { return this.g.S; }
  // Foresight standing where you are: drawn as the people you met in Arwintar, if you did
  putFolk(id, at) {
    const n = this.S.npcs[id];
    const e = this.v.put(id, { ...at, y: at.y ?? BASE + 1 }, { model: n ? modelForNPC(n) : presetModel(id, { seed: 'tomb_' + id }), talk: `Speak to ${NAME[id]}`, id: 'raid_' + id, name: NAME[id] });
    e.raid = id;
    return e;
  }
  here() { return foresightGoing(this.S); }
  // one of the other teams standing where you are
  putWorker(k, at) {
    const e = this.v.put(PRESET[k], { ...at, y: at.y ?? BASE + 1 }, { model: presetModel(PRESET[k], { seed: 'workers' + k }), talk: `Speak to ${TNAME[k]}`, id: 'raid_' + k, name: TNAME[k] });
    e.raid = k;
    return e;
  }

  // ------------------------------------------------------------------ in
  start() {
    const v = this.v;
    if (v.why === 'raidwatch') return this.watchStart();
    const g = this.g, S = this.S, I = FLOOR_DEFS.f1.fromUp, folk = this.here();
    v.stage = 'raid_f1';
    g.placePlayer({ x: I.x, y: BASE + 1, z: I.z }, I.yaw ?? 0);
    g.camera.yaw = (I.yaw ?? 0) + Math.PI;
    folk.forEach((id, i) => this.putFolk(id, { x: I.x - 1.5 + (i % 2) * 3, z: I.z + 1.5 + Math.floor(i / 2) * 1.6, yaw: Math.PI }));
    // the other two teams at the foot of the stair with you
    this.putWorker('gringham', { x: I.x - 3, z: I.z + 4, yaw: Math.PI });
    this.putWorker('erya', { x: I.x + 3, z: I.z + 4, yaw: Math.PI });
    const late = S.flags['workers.late'] != null;
    g.journal(late ? 'You followed the workers down into the Great Tomb of Nazarick, late.' : 'You went down into the Great Tomb of Nazarick with the workers.', true);
    const opts = [];
    if (folk.length) opts.push({ label: 'Stay with Foresight', fn: () => this.foresightRoom() });
    opts.push({ label: 'Go with Gringham and Heavy Masher', fn: () => this.hmIn() }, { label: 'Go with Erya Uzruth and his elves', fn: () => this.tenmuIn() });
    v.say('The First Floor', late ? `The stair goes down a long way, past torch stubs burnt down to nothing. At the foot of it are catacombs of old grey stone, cold and dry, and much bigger than a tomb on the grassland has any right to be; and at the first crossing, to your surprise, the workers. They have been arguing over who goes where all this time, and are only now splitting up: Gringham's Heavy Masher down the left-hand passage, Erya Uzruth and his three elves down the right${folk.length ? ', Foresight straight on' : ''}. ${folk.length ? 'Hekkeran sees you and grins. "Late! Never mind."' : 'Gringham sees you and laughs. "Another one! Keep up."'}\n\nWhom do you go with?` : `The stair goes down a long way. At the foot of it are catacombs of old grey stone, cold and dry, and much bigger than a tomb on the grassland has any right to be. The teams split up at the first crossing, each after the best of it before the others: Gringham's Heavy Masher down the left-hand passage, Erya Uzruth and his three elves down the right${folk.length ? ', Foresight straight on' : ''}.\n\nWhom do you go with?`, opts);
  }
  // with Foresight: Imina finds a side room
  foresightRoom() {
    this.out.team = 'fs';
    this.v.say('The First Floor', 'Imina finds a side room off a passage nobody else has taken, a small square room with a floor of polished stone and nothing in it at all. "Too clean," she says. Hekkeran grins and steps in anyway.',
      [{ label: 'Step in after him', fn: () => this.trap() }, { label: 'Hold back and call him out of there', fn: () => this.trap(true) }]);
  }

  // ------------------------------------------------------------------ Heavy Masher, in the Black Capsule
  // down the left-hand passage with them: keep up with Gringham, or hang back with Dolf, who stops to dig at the gilt
  hmIn() {
    this.v.say('The left-hand passage', 'Heavy Masher go down the left-hand passage at a trot, Gringham in front with his mace on his shoulder and his men strung out behind him, torches up. The carvings on the walls are picked out in real gold.\n\nAt the back, the youngest of them, Dolf, has stopped to work the point of his knife under the gilt of a carving. "Dolf!" Gringham bellows, without looking round. "Keep up!"\n\n"Coming," Dolf says, not coming.', [
      { label: 'Keep up with Gringham', fn: () => this.capsuleIn() },
      { label: 'Hang back with Dolf', fn: () => this.truthIn() },
    ]);
  }
  capsuleIn() {
    const g = this.g, v = this.v, S = this.S;
    v.clear();
    v.stage = 'raid_capsule';
    this.out.team = 'hm';
    g.placePlayer({ x: CSPOT.you.x, y: BASE + 1, z: CSPOT.you.z }, CSPOT.you.yaw);
    g.camera.yaw = CSPOT.you.yaw + Math.PI;
    for (const k of HMK) this.putWorker(k, CSPOT[k]);
    this.putCapsule();
    NZ.meetFolk(S, ['kyouhukou']);
    const foes = capsuleFoes(), friends = HMK.map((k) => teamUnit(k, 'ally'));
    v.say('The Black Capsule', 'Gringham leads his men down a passage that goes on longer than it should. At the end of it the floor lights up under all of you at once, a circle of white light, and then you are somewhere else: somewhere close and dark and loud with a dry, endless rustling.\n\nSomebody gets a torch going. The walls are moving. The floor is moving. The low ceiling is moving: cockroaches, thousands upon thousands of them, as long as your hand, as long as your arm, pouring over each other. Only four of Heavy Masher came down with you. Dolf, who was at the back, is not here, and nobody saw where he went.\n\nAt the far end of the room something stands up on its hind legs: a cockroach no taller than your knee, with a tiny gold crown, a red cape edged in gold thread and a little sceptre with a white stone. "Welcome," it says, in a voice like dry leaves, "to the Black Capsule. I am Kyouhukou, its lord. My children are so very hungry."\n\n"Formation!" Gringham roars. "Back to back, you dogs!"', [
      { label: 'Fight beside Gringham', threat: g.threat(foes, friends), fn: () => this.capsuleFight() },
      { label: 'Get your back to the wall and watch', fn: () => this.capsuleWatch('wall') },
    ]);
  }
  // Kyouhukou and a few of his kin where you can see them (the rest are the walls)
  putCapsule() {
    // the one torch Heavy Masher get going is the only light in the room (game.js envUpdate)
    this.v.torch = { x: CAPSULE.x + 0.5, y: CAPSULE.y, z: CAPSULE.z + 0.5, r: 12 };
    const v = this.v;
    this.kyou = v.put('roach_king', { ...CSPOT.kyouhukou, y: BASE + 1 }, { talk: 'Look at Kyouhukou', id: 'raid_kyou', name: 'Kyouhukou', reach: 5 });
    [[104, 235], [104, 241], [107, 233], [107, 243], [108, 237], [108, 239]].forEach(([x, z], i) => v.put('roach', { x, y: BASE + 1, z, yaw: E }, { id: 'raid_roach' + i, name: 'A roach' }));
  }
  capsuleFight() {
    const g = this.g, S = this.S;
    this.out.fought = true;
    g.setFlag('heavymasher.seen', 1);
    CH.addKarma(S.player, 3);
    const allies = standing(this.v, HMK.map((k) => teamUnit(k, 'ally')), HMK.map((k) => 'raid_' + k)), enemies = standing(this.v, capsuleFoes(), CAPSULE_IDS);
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies, allies, center: CAPSULE, title: 'Kyouhukou, in the Black Capsule', canFlee: false, from: CSPOT.kyouhukou, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      this.fallen(allies);
      if (res.state === 'victory') return this.capsuleWon('fought');
      this.out.beaten = true;
      this.out.hm = 'lost';
      for (const k of HMK) this.down('raid_' + k);
      this.v.say('The Black Capsule', 'The swarm comes over you like a black tide, over your boots, your knees, your face. The last thing you hear clearly is Gringham bellowing for his men, and then not bellowing.\n\nThen the rustling stops all at once, as if a door had been shut on it, and a bony hand rests on your forehead. "Not this one," says a voice from very far away. "This one touched nothing. Forget." [Control Amnesia].', [{ label: 'Continue', fn: () => this.leave() }]);
    } });
  }
  // watched: from the wall of the Capsule (you came down with them), or from the bars of its door (Lupusregina's Gate)
  capsuleWatch(how) {
    const g = this.g, S = this.S;
    this.out.watched = true;
    g.setFlag('heavymasher.seen', 1);
    const a = standing(this.v, HMK.map((k) => teamUnit(k, 'ally')), HMK.map((k) => 'raid_' + k)), b = standing(this.v, capsuleFoes(), CAPSULE_IDS);
    for (const k of HMK) { const e = this.v.find('raid_' + k); if (e) e.model.visible = false; }
    if (this.kyou) this.kyou.model.visible = false;
    g.spectateBout(null, null, null, { units: { a, b }, mid: CAPSULE, seat: how === 'bars' ? CAPSULE_SEAT : { ...CSPOT.wall, y: BASE + 1 }, bell: false, title: 'Heavy Masher against Kyouhukou', nameA: 'Heavy Masher', nameB: 'Kyouhukou and his kin',
      note: how === 'bars' ? 'through the bars of the door' : 'from the wall of the Capsule', from: how === 'bars' ? 'Through the bars' : 'From the wall', onDone: (r) => {
        g.mode = 'scene';
        for (const k of HMK) { const e = this.v.find('raid_' + k); if (e) e.model.visible = true; }
        if (this.kyou) this.kyou.model.visible = true;
        this.fallen(a);
        if (r.winner === 'a') return this.capsuleWon(how);
        this.out.hm = 'lost';
        for (const k of HMK) this.down('raid_' + k);
        if (how === 'bars') return this.boxBack('The roaches cover them. It takes a long time, and none of it is quiet, and then the floor of the Capsule is only moving again.\n\n"Kyouhukou likes to keep them a while, after," Lupusregina says comfortably. "In the walls. Seen enough? Back to the box!"');
        this.v.say('The Black Capsule', 'The roaches cover them. It takes a long time, and none of it is quiet. Then the floor is only moving again, and the thing in the crown turns its feelers toward you, where you stand with your back to the crawling wall.\n\nA Gate opens in the dark beside you, and a skeleton in a black robe looks out of it. "Not that one, Kyouhukou," he says. "That one touched nothing." A bony hand rests on your forehead. "Forget." [Control Amnesia].', [{ label: 'Continue', fn: () => this.leave() }]);
      } });
  }
  // Heavy Masher beat him: the master lets them go, with the night taken out of their heads
  capsuleWon(how) {
    const g = this.g, S = this.S;
    this.out.hm = 'saved';
    g.setFlag('heavymasher.saved', 1);
    NZ.addHeat(S, how === 'fought' ? 10 : 5);
    if (this.kyou) { this.kyou.state = 'dead'; this.kyou.pose = 'dead'; }
    const by = how === 'fought' ? 'you and Gringham and his men' : 'Gringham and his men';
    if (how === 'bars') return this.boxBack(`Against everything Lupusregina expected, Kyouhukou goes down, his crown rolling away across the floor, and the swarm drags him into the walls.\n\n"Oh no," Lupusregina says, delighted. "He'll sulk for a month." She listens to something only she can hear. "The master says the ones who beat a guardian go home. Without tonight in their heads. Back to the box!"`);
    this.v.say('The Black Capsule', `Kyouhukou goes down, his little crown rolling away across the floor, and the swarm drags him back into the walls with it. For a moment there is nothing in the Capsule but ${by}, breathing hard in the torchlight.\n\nThen a Gate opens in the dark, and a skeleton in a black robe steps out of it and looks at the four of them, and at you, and at the crown on the floor. "Kyouhukou will be unbearable about this for a month," he says. "You beat one of my guardians in his own room. ${this.onward(how) ? `Go home, the four of you. You will not remember the way." He lifts a hand, "[Control Amnesia]," and they are gone.\n\nThe red lights turn to you. ${this.more()}` : 'Go home, all of you. You will not remember the way." He lifts a hand. "[Control Amnesia]."'}`, this.goOn(how));
  }

  // ------------------------------------------------------------------ Dolf, in the Room of Truth
  // You hung back with him, and the trap takes the two of you to Neuronist Painkill (the story sends the fifth man of
  // Heavy Masher to her; that you are with him is this game's)
  truthIn() {
    const g = this.g, v = this.v, S = this.S;
    v.clear();
    v.stage = 'raid_truth';
    this.out.team = 'hm5';
    g.placePlayer({ x: RSPOT.you.x, y: BASE + 1, z: RSPOT.you.z }, RSPOT.you.yaw);
    g.camera.yaw = RSPOT.you.yaw + Math.PI;
    this.putWorker('hm5', RSPOT.hm5);
    this.putTruth();
    NZ.meetFolk(S, ['neuronist']);
    const foes = truthFoes(), friends = [teamUnit('hm5', 'ally')];
    v.say('The Room of Truth', 'You are telling Dolf to hurry when the floor lights up under the two of you, a circle of white light, and then you are somewhere else.\n\nSomewhere warm, after the cold of the catacombs: a low room of dark boards, lit by lamps. A long table stands in the middle of it, with straps. Along the walls are racks of instruments laid out as neatly as a surgeon\'s knives, and some of them are a surgeon\'s knives. Four figures in hoods and black leather aprons stand about the table, quite still, their faces behind plain white masks.\n\nAt the far end, in a chair too small for it, sits something huge and grey and swollen, like a body a long time in the water, with tentacles where a mouth should be and long fingers ending in long nails. It is writing in a little notebook. It looks up.\n\n"Oh!" it says, in a voice as warm as somebody\'s favourite aunt. "Two of you! Welcome to the Room of Truth. I am Neuronist Painkill, and I am going to be a big sister to you both." The tentacles stir. "Boys. Gently, now. I want them able to talk."\n\nDolf draws his sword with a hand that shakes.', [
      { label: 'Fight beside Dolf', threat: g.threat(foes, friends), fn: () => this.truthFight() },
      { label: 'Get your back to the wall and watch', fn: () => this.truthWatch('wall') },
    ]);
  }
  // Neuronist in her chair and her Torturers about the table, and the lamps hung over it
  putTruth() {
    const v = this.v;
    v.torch = { x: RSPOT.table.x, y: TRUTH.y + 1, z: RSPOT.table.z + 0.5, r: 10 };
    this.neuronist = v.put('neuronist', { ...RSPOT.neuronist, y: BASE + 1 }, { talk: 'Look at Neuronist Painkill', id: 'raid_neuronist', name: 'Neuronist Painkill', state: 'sit', reach: 4.4 });
    TORT.forEach((k) => v.put('torturer', { ...RSPOT[k], y: BASE + 1 }, { talk: 'Look at the Torturer', id: 'raid_' + k, name: 'A Torturer' }));
  }
  clearTruth() { this.v.torch = null; for (const id of ['raid_hm5', 'raid_neuronist', 'raid_lupus2', ...TORT_IDS]) this.v.drop(id); this.neuronist = null; }
  // lost: Dolf on the long table, and her Torturers about him
  onTable() {
    const e = this.v.find('raid_hm5');
    // laid along the two blocks of the table (x 23-24), on its top (15/16 of a block up: world/props.js table)
    if (e) { e.body.pos.x = RSPOT.table.x; e.body.pos.z = RSPOT.table.z + 0.5; e.body.pos.y = BASE + 1 + 15 / 16; e.yaw = RSPOT.table.yaw; e.state = 'dead'; e.pose = 'dead'; }
    // and the Torturers who are still standing about it, two to a side, facing in
    TORT.forEach((k, i) => {
      const t = this.v.find('raid_' + k);
      if (!t || t.state === 'dead') return;
      t.body.pos.x = RSPOT.table.x - 0.5 + (i % 2); t.body.pos.z = RSPOT.table.z + 0.5 + (i < 2 ? -1 : 1); t.yaw = i < 2 ? 0 : Math.PI; t.state = 'idle'; t.pose = 'idle';
    });
    if (this.neuronist) { this.neuronist.state = 'idle'; this.neuronist.pose = 'idle'; }
  }
  truthFight() {
    const g = this.g, S = this.S;
    this.out.fought = true;
    g.setFlag('heavymasher.fifth_seen', 1);
    CH.addKarma(S.player, 3);
    const allies = standing(this.v, [teamUnit('hm5', 'ally')], ['raid_hm5']), enemies = standing(this.v, truthFoes(), ['raid_neuronist', ...TORT_IDS]);
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies, allies, center: TRUTH, cut: TRUTH_CUT, title: 'Neuronist Painkill, in the Room of Truth', canFlee: false, from: RSPOT.neuronist, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      this.fallen(allies);
      this.fallen(enemies);
      if (res.state === 'victory') return this.truthWon('fought');
      this.out.beaten = true;
      this.out.hm5 = 'lost';
      this.onTable();
      this.v.say('The Room of Truth', 'They are very good at it. A hand closes on your wrist and something in it goes, and then you are face down on the boards with a knee in your back, and someone is humming. You see Dolf lifted onto the long table, still fighting, and the straps go over him.\n\nThen the four of them begin to sing, softly, in harmony, while they work. Whenever he is about to die, one of them lays a hand on him, and he does not die.\n\n"And this one?" The great grey head bends over you, and the tentacles touch your hair. "Ainz-sama, may I-"\n\n"No." A Gate has opened in the corner, and a skeleton in a black robe stands in it. "Not this one, Neuronist. This one touched nothing." A bony hand rests on your forehead. "Forget." [Control Amnesia].', [{ label: 'Continue', fn: () => this.leave() }]);
    } });
  }
  // watched: from the wall (you came down with him), or from the corner Lupusregina's Gate opens in. Only her
  // Torturers fight him; she stays in her chair, and does not go out of sight while they do it (game.js spectateBout)
  truthWatch(how) {
    const g = this.g;
    this.out.watched = true;
    g.setFlag('heavymasher.fifth_seen', 1);
    const a = standing(this.v, [teamUnit('hm5', 'ally')], ['raid_hm5']), b = standing(this.v, truthFoes('enemy', false), TORT_IDS);
    const still = [this.neuronist, this.v.find('raid_lupus2')].filter(Boolean);
    for (const e of still) e.scenery = true;
    g.spectateBout(null, null, null, { units: { a, b }, mid: TRUTH, cut: TRUTH_CUT, seat: { ...RSPOT[how === 'corner' ? 'corner' : 'wall'], y: BASE + 1 }, bell: false, title: 'Dolf of Heavy Masher against the Torturers', nameA: 'Dolf of Heavy Masher', nameB: 'Neuronist\'s Torturers',
      note: how === 'corner' ? 'from the corner, by Lupusregina\'s Gate' : 'from the wall of the Room of Truth', from: how === 'corner' ? 'From the corner' : 'From the wall', onDone: (r) => {
        g.mode = 'scene';
        for (const e of still) e.scenery = false;
        this.fallen(a);
        this.fallen(b);
        if (r.winner === 'a') return this.truthWon(how);
        this.out.hm5 = 'lost';
        this.onTable();
        const on = 'It does not take long. Dolf gets one cut in, and then they have his sword, and his arms, and him, and they lift him onto the long table and buckle the straps over him while he screams for Gringham.\n\nNeuronist gets up out of her chair at last, comes and bends over him, and wets the tip of her pencil. "Now then. Let\'s begin with your name." And the four Torturers begin to sing, softly, in harmony, while they work. Whenever he is about to die, one of them lays a hand on him, and he does not die.';
        if (how === 'corner') return this.boxBack(`${on}\n\n"She'll be days with him," Lupusregina says happily. "Weeks, if he's interesting. Seen enough? Back to the box!"`);
        this.v.say('The Room of Truth', `${on}\n\nYou are still standing against the wall when a Gate opens beside you, and a skeleton in a black robe looks out of it. "Not that one, Neuronist," he says. "That one touched nothing." A bony hand rests on your forehead. "Forget." [Control Amnesia].`, [{ label: 'Continue', fn: () => this.leave() }]);
      } });
  }
  // Dolf beat them (with you, or alone): the master lets him go, with the night taken out of his head
  truthWon(how) {
    const g = this.g, S = this.S;
    this.out.hm5 = 'saved';
    g.setFlag('heavymasher.fifth_saved', 1);
    NZ.addHeat(S, how === 'fought' ? 10 : 5);
    if (how === 'fought' && this.neuronist) { this.neuronist.state = 'sit'; this.neuronist.pose = 'sit'; }
    if (how === 'corner') return this.boxBack('Against everything Lupusregina expected, the last of the Torturers goes down against the racks, and Dolf is still standing, bleeding, in the middle of the room with his sword up.\n\nNeuronist claps her long hands together. "Oh, bravo! Bravo!"\n\n"Oh no," Lupusregina says, delighted. "She\'ll want to keep him now." She listens to something only she can hear, and pouts. "The master says he goes home. Without tonight in his head. Back to the box!"');
    const t = how === 'fought'
      ? 'The last of the Torturers goes down against the racks, and Neuronist Painkill sits down heavily on the boards, her tentacles limp. "Oh," she says faintly. "Oh, how very rude."\n\nA Gate opens in the corner, and a skeleton in a black robe steps out of it, and looks at her, and at the two of you. "You beat one of my guardians in her own room," he says. ' + (this.onward(how) ? `"Go home," he tells Dolf. "You will not remember the way." He lifts a hand, "[Control Amnesia]," and Dolf is gone.\n\nThe red lights turn to you. ${this.more()}` : '"Go home, both of you. You will not remember the way." He lifts a hand. "[Control Amnesia]."')
      : 'Against all sense, the last of the Torturers goes down, and Dolf is still standing, bleeding, in the middle of the room with his sword up. Neuronist claps her long hands together. "Oh, bravo! Bravo! Ainz-sama, may I keep him?"\n\n"No." A Gate has opened in the corner, and a skeleton in a black robe stands in it. "He beat your own in your own room. Let him go." He looks at Dolf, and at you against the wall. "Both of them. You will not remember the way." He lifts a hand. "[Control Amnesia]."';
    this.v.say('The Room of Truth', t, this.goOn(how));
  }
  // You fought beside one of the other teams and won, and Foresight are still to come: the master asks you onto the sand
  onward(how) { return how === 'fought' && this.here().length > 0; }
  more() { return '"You, I would see again tonight," he says. "Four more of you are on their way to my Amphitheatre. Go and stand on the sand with them, if you are brave. Or go home with the others, and forget."'; }
  goOn(how) {
    if (!this.onward(how)) return [{ label: 'Continue', fn: () => this.leave() }];
    return [{ label: 'Go through the Gate, to the Amphitheatre', fn: () => { this.v.torch = null; this.trap(false, 'gate'); } }, { label: 'Go home, and forget', fn: () => this.leave() }];
  }

  // ------------------------------------------------------------------ Tenmu, on the sand of the Amphitheatre
  tenmuIn() {
    const g = this.g, v = this.v, S = this.S, ham = hamsukeIn(S);
    v.clear();
    v.stage = 'raid';
    this.out.team = 'tenmu';
    g.placePlayer({ x: TSPOT.you.x, y: BASE + 1, z: TSPOT.you.z }, TSPOT.you.yaw);
    g.camera.yaw = TSPOT.you.yaw + Math.PI;
    for (const k of ['erya', ...ELVES]) this.putWorker(k, TSPOT[k]);
    this.putBeast();
    v.put('aura', { ...SPOT.aura, y: BASE + 1 }, { talk: 'Look at Aura', id: 'raid_aura', name: 'Aura Bella Fiora' });
    NZ.meetFolk(S, ['aura']);
    const beast = ham ? '"Hamsuke! These ones are yours. The master wants to see what all that training\'s worth." A great silver-furred beast the size of a cart gets up off the sand, its tail swinging like a chain. "At last, de gozaru!" it says. "This one shall show the fruits of her training!"' : '"Fen\'s asleep, so you get this one." She whistles, and a wolf the size of a horse pads out onto the sand, grey and scarred.';
    v.say('The Amphitheatre', `Erya's passage ends in a plain stone room, and the floor of it lights up under all of you, and then there is sand under your boots and a sky over you that cannot be a sky, a long way under the earth. Tiers of white seats go up all round, full of figures that do not move: golems, row on row.\n\nA dark-elf girl with a whip at her belt hops down off the wall of the arena. "Oh, good, you're here." She looks Erya up and down. "You're the one with the sword." She looks over her shoulder. ${beast}\n\nErya laughs. "They set an animal on me. On me." He draws his sword. "Elves! Bless me, and keep out of my way."`, [
      { label: 'Stand with Erya', threat: g.threat([beastUnit(S)], [teamUnit('erya', 'ally')]), fn: () => this.tenmuFight() },
      { label: 'Stand back by the wall with the elves, and watch', fn: () => this.tenmuWatch('wall') },
    ]);
  }
  putBeast() {
    const ham = hamsukeIn(this.S);
    this.beast = this.v.put(ham ? 'hamster' : 'dire_wolf', { ...TSPOT.beast, y: BASE + 1 }, { model: presetModel(ham ? 'hamster' : 'dire_wolf', { seed: 'tomb_beast', scale: ham ? 1 : 1.6 }), talk: ham ? 'Look at Hamsuke' : 'Look at the wolf', id: 'raid_beast', name: ham ? 'Hamsuke' : 'One of Aura\'s beasts', reach: 5 });
  }
  tenmuFight() {
    const g = this.g, S = this.S;
    this.out.fought = true;
    g.setFlag('tenmu.seen', 1);
    CH.addKarma(S.player, 2);
    const allies = standing(this.v, [teamUnit('erya', 'ally')], ['raid_erya']);
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies: standing(this.v, [beastUnit(S)], ['raid_beast']), allies, center: SAND, title: hamsukeIn(S) ? 'Hamsuke, on the sand of the Amphitheatre' : 'Aura\'s wolf, on the sand of the Amphitheatre', canFlee: false, from: TSPOT.beast, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        if (hamsukeIn(S)) { g.setFlag('hamsuke.dead', 1); g.wardKilled?.('hamsuke'); } // Momon's beast, killed: raised again (game.js wardKilled)
        return this.tenmuWon('fought');
      }
      this.out.beaten = true;
      this.out.tenmu = 'lost';
      this.down('raid_erya');
      this.v.say('The sand', `You go down on the sand and cannot get up. From there you see the rest of it: Erya on one knee, his sword gone, screaming at his elves. "Heal me! Heal me, you animals, that is what I paid for!" The three elves look at each other. Then one of them laughs, and then all three are laughing.\n\nThen ${hamsukeIn(S) ? 'Hamsuke\'s paw' : 'the wolf'} comes down on his face.\n\nA small dark hand pats your cheek. "You're not one of the thieves, the master says," Aura tells you. "Lie still." Then a bony hand on your forehead, and a voice from very far away: "Forget." [Control Amnesia].`, [{ label: 'Continue', fn: () => this.leave() }]);
    } });
  }
  tenmuWatch(how) {
    const g = this.g, S = this.S, ham = hamsukeIn(S);
    this.out.watched = true;
    g.setFlag('tenmu.seen', 1);
    const e = this.v.find('raid_erya');
    if (e) e.model.visible = false;
    if (this.beast) this.beast.model.visible = false;
    const seat = how === 'box' ? BOX : { x: 58, y: BASE + 1, z: 159 };
    g.spectateBout(null, null, null, { units: { a: standing(this.v, [teamUnit('erya', 'ally')], ['raid_erya']), b: standing(this.v, [beastUnit(S)], ['raid_beast']) }, mid: SAND, seat, bell: false, title: `Erya Uzruth against ${ham ? 'Hamsuke' : 'Aura\'s wolf'}`, nameA: 'Erya Uzruth', nameB: ham ? 'Hamsuke' : 'Aura\'s wolf',
      note: how === 'box' ? 'from the guild\'s box' : 'from the wall of the arena', from: how === 'box' ? 'From the guild\'s box' : 'From the wall of the sand', onDone: (r) => {
        g.mode = 'scene';
        if (e) e.model.visible = true;
        if (this.beast) this.beast.model.visible = true;
        if (r.winner === 'a') return this.tenmuWon(how);
        this.out.tenmu = 'lost';
        this.down('raid_erya');
        const end = `Erya goes down on one knee, his sword gone. "Heal me!" he screams at the elves. "Heal me, you animals, that is what I paid for!" The three of them look at each other. Then one of them laughs, and then all three are laughing.\n\nThen ${ham ? 'Hamsuke\'s paw' : 'the wolf'} comes down on his face. When it is over, the elves walk over to what is left of him, and one of them kicks it.\n\n"Huh," says Aura. "They really didn't like him." She waves the three of them over to her. "You three, come here. I'll find you something to do."`;
        if (how === 'box') return this.boxBack(`${end}\n\n"Hamsuke's coming along nicely!" says Lupusregina.`, true);
        this.v.say('The sand', end, [{ label: 'Continue', fn: () => this.foresightArrive() }]);
      } });
  }
  // Erya's side beat the beast: Aura is not pleased, and the master's rule holds
  tenmuWon(how) {
    const g = this.g, S = this.S;
    this.out.tenmu = 'saved';
    g.setFlag('tenmu.saved', 1);
    NZ.addHeat(S, how === 'fought' ? 10 : 5);
    if (this.beast) { this.beast.state = 'sleep'; this.beast.pose = 'sleep'; }
    const t = `${hamsukeIn(S) ? 'Hamsuke rolls over on the sand with all four paws in the air. "This one yields, de gozaru!"' : 'The wolf backs off across the sand with its ears flat.'}\n\nAura stares. "Huh." She does not sound angry, exactly. "The master says anyone who beats one of us gets to go home. Without remembering any of it." She points at the wall. "Sit there and don't move." Erya sits, very straight, with his sword across his knees. The three elves do not go and sit with him. They go and stand by Aura instead, and after a moment she lets them.`;
    if (how === 'box') return this.boxBack(`${t}\n\n"Oooh, Hamsuke's going to be sulking," says Lupusregina.`, true);
    this.v.say('The sand', t, [{ label: 'Continue', fn: () => this.foresightArrive() }]);
  }
  // after Tenmu's test, Foresight come down on the same sand (or, without them, the night is over for you)
  foresightArrive() {
    const g = this.g, v = this.v;
    this.moveTenmu();
    if (!this.here().length) return v.say('The sand', 'Nobody else comes down onto the sand. After a while a skeleton in a black robe walks out across it to where you are, unhurried, and looks at you for a long moment. "You touched nothing," he says. "Forget." [Control Amnesia].', [{ label: 'Continue', fn: () => this.leave() }]);
    g.placePlayer({ x: SPOT.you.x, y: BASE + 1, z: SPOT.you.z }, SPOT.you.yaw);
    this.trap(false, 'tenmu');
  }
  // Erya, his elves and the beast off the middle of the sand, where they are out of the way of what comes next
  moveTenmu() {
    for (const [i, k] of ['erya', ...ELVES].entries()) {
      const e = this.v.find('raid_' + k);
      if (!e) continue;
      const at = k === 'erya' ? TSPOT.after : { x: SPOT.aura.x - 2 + i, z: SPOT.aura.z - 3 };
      e.body.pos.x = at.x + 0.5; e.body.pos.z = at.z + 0.5;
    }
    if (this.beast) { this.beast.body.pos.x = 36.5; this.beast.body.pos.z = 152.5; }
  }
  // someone of the other teams who is dead now: lying where they stand
  down(id) { const e = this.v.find(id); if (e) { e.state = 'dead'; e.pose = 'dead'; } }
  // those of a team who went down in a fight they won anyway
  fallen(units) { for (const u of units) if (!u.alive && u.key) this.down('raid_' + u.key); }
  // the room is a teleport trap: a circle of light on the floor, and somewhere else
  // already: you are on the sand before them ('tenmu': you came down with Erya; 'gate': the master sent you), and
  // Foresight come down in front of you
  trap(held, already = null) {
    const g = this.g, v = this.v, S = this.S, own = serves(S);
    if (already !== 'tenmu') {
      v.clear();
      v.stage = 'raid';
      g.placePlayer({ x: SPOT.you.x, y: BASE + 1, z: SPOT.you.z }, SPOT.you.yaw);
    }
    g.camera.yaw = SPOT.you.yaw + Math.PI;
    for (const id of this.here()) this.putFolk(id, SPOT[id]);
    this.putAinz('ainz_unmasked');
    const aura = v.find('raid_aura');
    if (aura) { aura.body.pos.x = SPOT.aura.x + 0.5; aura.body.pos.z = SPOT.aura.z + 0.5; } else v.put('aura', { ...SPOT.aura, y: BASE + 1 }, { talk: 'Look at Aura', id: 'raid_aura', name: 'Aura Bella Fiora' });
    v.put('mare', { ...SPOT.mare, y: BASE + 1 }, { talk: 'Look at Mare', id: 'raid_mare', name: 'Mare Bello Fiore' });
    NZ.meetFolk(S, ['ainz', 'aura', 'mare']);
    const come = 'the middle of the sand lights up, and four more workers stumble out of nowhere with their weapons out: Foresight, from Arwintar. Hekkeran sees you and his mouth falls open.';
    const first = already === 'tenmu' ? `Then ${come} Aura goes back across the sand to stand by her brother, who has come out clutching a staff. `
      : already === 'gate' ? `The Gate lets you out on sand, in an arena, under a sky that cannot be a sky, a long way under the earth. Tiers of white seats go up all round it, full of golems that do not move. Two dark-elf children are waiting there, a girl with a whip at her belt and a boy clutching a staff. Then ${come} `
        : `${held ? '"Come out of there," you say, and Hekkeran laughs and turns round to answer you, and the whole floor of the room lights up under his feet, and under yours, a long way outside it. ' : 'A circle of light opens on the floor under all of you at once. '}Then there is sand under your boots, and air that smells of grass and summer, and a sky over you that cannot be a sky, a long way under the earth.\n\nYou are standing in an arena. Tiers of white seats go up all round it, full of figures that do not move: golems, row upon row, an audience of stone. Two dark-elf children stand on the sand in front of you, a girl with a whip at her belt and a boy clutching a staff. `;
    const walks = `${first}Between them a skeleton in a robe of black and gold, red lights in the holes of its eyes, comes walking across the sand toward you as if he has all the time in the world.\n\n"Thieves," he says, "in the tomb of my friends."`;
    if (own) return v.say('The Amphitheatre', `${walks} Then the red lights find you, and he stops.\n\n"And you," says Ainz Ooal Gown. "One of mine, standing with them."\n\nFour heads turn. "One of his?" Imina says, very softly. Hekkeran does not say anything. He is looking at you as if you were a bridge, and he had just heard it crack.\n\n"I am listening," says the master of the Tomb. "Be quick."\n\n(You serve him. You cannot raise a hand against him here; you can only ask.)`, this.askOpts());
    v.say('The Amphitheatre', `${walks} He stops. "Before you die, I will hear who sent you."\n\nBeside you Hekkeran wets his lips. You can see him getting a story ready.`, [
      { label: 'Let Hekkeran answer', fn: () => this.lie() },
      { label: 'Speak first: tell him the truth (a noble of the Empire paid for this)', fn: () => this.truth() },
      { label: 'Draw steel beside Foresight', fight: true, threat: this.threat(), fn: () => this.challenge('drawn') },
    ]);
  }
  // the master of the Tomb where he stands on the sand, as he is now: with his staff, or with a sword and a shield
  putAinz(preset) {
    this.v.drop('raid_ainz');
    this.ainz = this.v.put(preset, { ...SPOT.ainz, y: BASE + 1 }, { talk: 'Look at Ainz Ooal Gown', id: 'raid_ainz', name: 'Ainz Ooal Gown', reach: 5 });
    return this.ainz;
  }
  friends() { return this.here().map((id) => foresightUnit(this.g, id, 'ally')); }
  threat(u = ainzFighter()) { return this.g.threat([u], this.friends()); }
  // the story's lie: his friends sent them. It is the worst thing anyone could have said.
  lie() {
    this.v.say('Ainz Ooal Gown', '"We were sent," Hekkeran says, "by your friends. Your old companions, the ones who built this place. They asked us to come and see how you were getting on—"\n\nThe skeleton does not move. The red lights in its eyes flare up like coals in a wind, and the air goes cold, and every golem in the stands turns its head at once.\n\n"Do not," it says, very quietly, "put my friends in your mouth." Then not quietly at all: "DO NOT SPEAK OF THEM!"\n\nThen, just as suddenly, it is calm again, which is worse. "I had thought I might be merciful to one or two of you. No longer."', [
      { label: 'Stand with Foresight', fight: true, threat: this.threat(), fn: () => this.challenge('lie') },
      { label: 'Step away from them', fn: () => this.standAside('He does not look at you. He has eyes only for the four who lied to him about his friends.') },
    ]);
  }
  // You tell him the truth: he listens. He knew it already (the story has him arrange the whole thing). It buys you
  // his patience, and the first blows of the fight.
  truth() {
    this.v.say('Ainz Ooal Gown', '"A noble of the Empire hired us," you say, before Hekkeran can open his mouth. "Several teams. He paid in advance, for a tomb nobody had explored. We came for the money. Nobody told us whose house it was."\n\nThe red lights rest on you for a long moment.\n\n"The truth," the skeleton says. "The first I have heard tonight." It sounds almost pleased. "I knew it already, of course. But you did not know that I knew it, and you said it anyway." Behind you Hekkeran lets his breath out very slowly.\n\n"It does not change what they came here to do. But I will give you what I would not give the others: a fair chance at it. Step away from them now, and live. Or stand with them, and you may have the first blows."', [
      { label: 'Stand with Foresight', fight: true, threat: this.threat(), fn: () => this.challenge('truth') },
      { label: 'Step away from them', fn: () => this.standAside('"Then stand aside," he says, "and keep your honesty. You will not keep the memory of it."') },
    ]);
  }
  // ------------------------------------------------------------------ the two fights
  // He means to fight them as a warrior would, to see what he has learnt. (The story has him try his sword on them.)
  challenge(why) {
    const first = why === 'truth' ? '"Good," he says, and sounds as if he means it.' : why === 'lie' ? 'The red lights move from Hekkeran to you. "You too, then."' : 'You draw, and beside you four people who have fought together for years draw with you, without a word.';
    this.putAinz('ainz_warrior');
    this.v.say('Ainz Ooal Gown', `${first}\n\nHe holds his staff out to one side without looking, and lets go of it, and it is not there any more. Then he puts his bony hand into the air as if into a cupboard and draws out a long black sword, and then a round shield, and settles it on his arm with great care, like someone who has been taught how and is trying to remember.\n\n"I have been learning to use these," says the master of the Tomb. "My own people are too polite to tell me how badly it goes. You will not be. No magic. Only this." He raises the shield. "Come. Teach me something."\n\n"He's a caster," Arche whispers. "He must be a caster. Why is he holding a sword?"`, [
      { label: 'Fight', fight: true, threat: this.threat(), fn: () => this.fightFighter(why) },
      { label: 'Step away from them after all', fn: () => this.standAside('"No?" He lowers the sword a little. "Sensible."') },
    ]);
  }
  // Beaten here, or in the fight after it, you are not killed: it is over for them, and the night is taken from you.
  fight(foe, title, then) {
    const g = this.g, allies = this.friends();
    for (const u of allies) u.hint = null;
    this.out.fought = true;
    g.setFlag('workers.stood', 1);
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies: [foe], allies, title, canFlee: false, from: SPOT.ainz, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') return then();
      this.out.beaten = true;
      this.out.how = 'lost';
      for (const id of this.here()) this.down('raid_' + id);
      this.v.say('The sand', `The last thing you see clearly is Hekkeran going down with both his swords still in his hands, and Imina screaming his name, and then not screaming.\n\nThen a bony hand rests on your forehead, almost gently.\n\n"You stood with them," says a voice from very far away. "Foolish, and not without merit. Forget." [Control Amnesia].`, [{ label: 'Continue', fn: () => this.leave() }]);
    } });
  }
  fightFighter(why) {
    CH.addKarma(this.S.player, 5);
    this.fight(ainzFighter('enemy', { truth: { waits: 2, toying: 2 }, drawn: { waits: 1, toying: 2 } }[why] || {}), 'Ainz Ooal Gown, with a sword and a shield', () => this.revealed());
  }
  // the warrior beaten: he puts the sword away, and shows them what he is
  revealed() {
    const g = this.g, v = this.v;
    this.beatFighter = true;
    g.placePlayer({ x: SPOT.you.x, y: BASE + 1, z: SPOT.you.z }, SPOT.you.yaw);
    this.putAinz('ainz_unmasked');
    v.say('Ainz Ooal Gown', `The black sword goes spinning across the sand, and the shield after it, in two pieces. Hekkeran is laughing, high and breathless. "We did it. We did it! Did you see—"\n\n"So that is how far it takes me," says the master of the Tomb. He is looking at his empty hand with real interest. He does not sound like someone who has lost. "Thank you. That was very useful."\n\nHe puts out the hand, and a golden staff is in it, seven serpents with a jewel in the mouth of each. With the other he slides a ring off one finger.\n\nArche makes a noise you have never heard a person make, and folds up on the sand with both hands over her mouth. "Tenth tier," she says between her fingers. "It's more than tenth tier. There's no end to it. There's no end—"\n\n"I am not a warrior," says Ainz Ooal Gown. "I am a magic caster, and this is my house. Let us begin again."`, this.againOpts(true));
  }
  againOpts(rest) {
    return [
      { label: 'Face him as he is', fight: true, threat: this.threat(ainzHimself()), fn: () => this.fightHimself() },
      ...(rest ? [{ label: 'Ask for a moment to see to your wounds', fn: () => this.breather() }] : [{ label: 'Not yet', fn: () => {} }]),
      { label: 'Step away from Foresight', fn: () => this.standAside('"You have done more than enough," he says. "Stand aside."', true) },
    ];
  }
  // He lets you have it: you are free on the sand to use what you carry, and he waits until you speak to him.
  breather() {
    this.resting = true;
    this.g.ui.toast('He waits, leaning on his staff. Use your potions and your healing, then speak to Ainz Ooal Gown when you are ready.', 8000);
  }
  fightHimself() {
    this.resting = false;
    this.fight(ainzHimself(), 'Ainz Ooal Gown, master of the Great Tomb', () => this.won());
  }
  // Beaten, and not killed: his Guardians would have your head for it, and he holds them off.
  won() {
    const g = this.g, v = this.v, S = this.S, N = NZ.naz(S);
    this.out.how = 'won';
    g.setFlag('workers.spared', 1);
    g.setFlag('foresight.owe', S.t);
    CH.addKarma(S.player, 15);
    CH.addDeed?.(S.player, 'protected', 4);
    N.stance = 'enemy'; N.met ||= S.t || 1; N.summonAt = 0;
    N.heat = Math.min(N.heat || 0, 20); N.huntDue = false; // he has called them off: only something new sends hunters after you
    S.factions.nazarick = Math.min(S.factions.nazarick || 0, -40);
    g.placePlayer({ x: SPOT.you.x, y: BASE + 1, z: SPOT.you.z }, SPOT.you.yaw);
    const there = Object.keys(GUARD).filter((id) => !NZ.isFallen(S, id, S.t));
    for (const id of there) v.put(id, { ...GUARD[id], y: BASE + 1 }, { talk: `Look at ${GNAME[id]}`, id: 'raid_g_' + id, name: GNAME[id] });
    NZ.meetFolk(S, there);
    const has = (id) => there.includes(id), rush = [
      has('albedo') ? 'A woman in white with black wings is between you and him before he has finished falling, and the look on her lovely face is not a human one.' : null,
      has('shalltear') ? 'A pale girl in a black dress has hold of the air beside your throat.' : null,
      has('cocytus') ? 'Something huge and blue has come down off the wall with frost pouring from its jaws and a weapon in every hand.' : null,
      has('demiurge') ? 'A man in a red suit is smiling, and there are flames under his skin.' : null,
    ].filter(Boolean).join(' ');
    v.say('Ainz Ooal Gown', `The staff goes down into the sand, and he goes down after it, onto one knee. The golems in the stands are on their feet. All of them.\n\n${rush} Aura's whip is off her belt. Even the boy with the staff has stopped looking frightened.\n\n"Ainz-sama." It might be any of them. "Give us the word. Please. Give us the word."\n\n"Enough."\n\nHe says it quite softly, and nobody on the sand moves.\n\n"I set the rules, and they kept to them, and I lost." He gets up, a little at a time, and leans on the staff. "Twice. I will not have it said that Nazarick answered that with a crowd." He looks at them, one after another, and one after another they step back. ${has('albedo') ? 'The one in white is last.' : 'It takes a while.'}`, [
      { label: 'Say nothing', fn: () => this.interest() },
      { label: `"I came for them. Not for you."`, fn: () => this.interest(true) },
    ]);
  }
  interest(spoke = false) {
    const S = this.S;
    this.v.say('Ainz Ooal Gown', `${spoke ? '"I know," he says. "That is the part that interests me."\n\n' : ''}He walks across the sand to you, and stands there, a head taller than you are, looking down.\n\n"${S.player.name}," he says, as if he were putting it away somewhere safe. "I will remember that. You broke into my house and struck me down in it, so you are an enemy of the Great Tomb of Nazarick, from tonight, and I will not pretend otherwise. But I have been here a long time, and I had begun to think there was nobody in this world worth the trouble of remembering." The red lights go to Foresight, who are holding each other up. "Take them. You have paid for them. I will not even take the night out of your heads. I would like you to remember it."\n\nHe lifts a hand, and the dark opens under all of you.\n\n"Get stronger," says Ainz Ooal Gown. "And then come back."\n\n(You are the Tomb's enemy now. Its master has called his people off for tonight: they send hunters after you only if you give them new cause.)`, [{ label: 'Continue', fn: () => this.g.leaveTomb('surface') }]);
  }
  // ------------------------------------------------------------------ the bargain
  // You serve him: ask, on the sand or from the box, and he grants it to one he values highly enough (FREE_FAVOR), and
  // to nobody else. No luck in it, and nothing lost by asking.
  askOpts() {
    const S = this.S;
    return [
      { label: askLabel(S), fn: () => this.bargain() },
      { label: 'Say nothing, and step away from them', fn: () => this.standAside('"Nothing?" says the master of the Tomb. "Then stand aside."') },
    ];
  }
  bargain(box = false) {
    const g = this.g, S = this.S;
    CH.raiseSkill(S.player, 'persuasion', 3);
    if (!canFree(S)) {
      this.v.say('Ainz Ooal Gown', `${box ? 'Lupusregina passes it on with a [Message], pouting. On the sand the master of the Tomb stops, and lifts his skull toward the box, toward you.' : 'You ask him for all four of them. You ask him well. He hears you out to the end, which is more than the others got.'}\n\n"You have been useful to me," ${box ? 'his voice says in your head' : 'he says'}, "and you may go on being useful. But this is a great deal to ask of me, and you have not yet done a great deal." There is no anger in it at all. "No."\n\n(He would grant it to one with ${FREE_FAVOR} favour. You have ${Math.floor(NZ.naz(S).favor || 0)}.)`, [
        { label: 'Watch', fn: () => this.watchFight(this.here(), box ? 'box' : 'aside') },
        { label: 'Look away', fn: () => (box ? this.watchAfter() : this.asideAfter()) },
      ]);
      return;
    }
    this.out.how = 'freed';
    g.setFlag('workers.spared', 1);
    g.setFlag('foresight.owe', S.t);
    CH.addKarma(S.player, 10);
    this.v.say('Ainz Ooal Gown', `${box ? 'Lupusregina passes it on with a [Message], and her eyebrows go up and stay up. On the sand the master of the Tomb stops, and lifts his skull toward the box, toward you.' : 'You ask him for all four of them: their lives, and the door, and their heads left as they are. Behind you nobody is breathing.'}\n\nHe says nothing for a long time.\n\n"I had plans for these," ${box ? 'his voice says in your head' : 'he says'} at last. "I dislike changing my plans. But I look at what you have done for this house, and I find that I dislike refusing you more." He turns the red lights on the four of them, and Arche's knees give, and Roberdyck catches her. "You came here to rob my friends. You are alive because of the one ${box ? 'up there' : 'standing next to you'}, and for no other reason. You will remember all of this, so that you do not forget that either. Go."\n\n"Everybody out, then," says ${box ? 'Lupusregina, and sighs, and snaps her fingers' : 'the dark-elf girl, sounding disappointed'}, and a Gate opens on the ${box ? 'carpet beside you, and another on the sand below' : 'sand'}.`, [{ label: 'Step into the Gate', fn: () => g.leaveTomb('surface') }]);
  }
  dropFolk(id) { this.v.drop('raid_' + id); }
  // You stand aside, and see it: the master of the Tomb against Foresight on the sand, fought out in front of you.
  // spent: he has put the sword away already, and there is no fight left to see
  standAside(said, spent = false) {
    this.v.say('Ainz Ooal Gown', `${said}\n\nYou step back to the wall of the arena. Hekkeran looks at you once, and nods, as if he understands. Then he turns back to the thing in the black robe and lifts his swords.`, [
      ...(spent ? [] : [{ label: 'Watch', fn: () => this.watchFight(this.here(), 'aside') }]),
      { label: 'Look away', fn: () => this.asideAfter() },
    ]);
  }
  // the bout, from where you stand (the guild's box, or by the wall of the sand)
  watchFight(ids, how) {
    const g = this.g, v = this.v, S = this.S;
    this.out.watched = true;
    g.setFlag('workers.seen', 1);
    const folk = ids.map((id) => foresightUnit(g, id, 'ally'));
    const seat = how === 'box' ? BOX : { x: 58, y: BASE + 1, z: 159 };
    for (const id of ids) { const e = v.find('raid_' + id); if (e) e.model.visible = false; }
    if (this.ainz) this.ainz.model.visible = false;
    this.putAinz('ainz_warrior');
    this.ainz.model.visible = false;
    g.spectateBout(null, null, null, { units: { a: folk, b: [ainzFighter('enemy', { waits: 2, toying: 4 })] }, mid: SAND, seat, bell: false, title: 'Ainz Ooal Gown against Foresight', nameA: 'Foresight', nameB: 'Ainz Ooal Gown',
      note: how === 'box' ? 'from the guild\'s box' : 'from the wall of the arena', from: how === 'box' ? 'From the guild\'s box' : 'From the wall of the sand', onDone: (r) => {
        g.mode = 'scene';
        for (const id of ids) { const e = v.find('raid_' + id); if (e) { e.model.visible = true; e.state = 'dead'; e.pose = 'dead'; } }
        if (this.ainz) this.ainz.model.visible = true;
        return how === 'box' ? this.watchAfter(r) : this.asideAfter(r);
      } });
  }
  // (should the four of them put the warrior down by themselves, he only puts the sword away and does it as himself)
  asideAfter(r = null) {
    const S = this.S, own = serves(S);
    for (const id of this.here()) this.down('raid_' + id);
    const t = r?.winner === 'a' ? 'Against all sense, the four of them put him down. The black sword goes spinning away across the sand, and Hekkeran is laughing. Then the master of the Tomb gets up, and takes a ring off one finger, and says one word you do not know. All four of them lie down on the sand at once, quite gently, and do not get up.' : 'It does not take long. It was never going to.';
    if (own) return this.v.say('The sand', `${t}\n\nWhen it is over the skeleton stands there a while with the sword hanging from his hand. "Too slow on the left," he says, to himself. Then, to you: "You may go. Come by the front door next time." A Gate opens on the sand.`, [{ label: 'Step into the Gate', fn: () => { this.out.aside = true; this.g.leaveTomb('surface'); } }]);
    this.v.say('The sand', `${t}\n\nWhen it is over the skeleton turns and walks back across the sand to you, and the dark-elf girl yawns. "You had the sense to stand aside," he says. "You will not remember it." A bony hand on your forehead, almost gentle. "[Control Amnesia]."`, [{ label: 'Continue', fn: () => this.leave() }]);
  }
  // Out: woken on the grass outside Carne Village in the morning, the night gone from your head (game.js leaveTomb)
  leave() { this.g.leaveTomb('carne'); }
  // after leaving: what you remember (nothing), and what the journal knows
  afterword() {
    const g = this.g, o = this.out, S = this.S;
    if (o.how === 'won' || o.how === 'freed') return this.outside();
    if (o.aside) {
      g.journal('You went down into the Great Tomb of Nazarick with the workers, and stood by while its master killed Foresight on the sand of the Amphitheatre. He let you go, as one of his own.', true);
      return this.v.say('Outside the Tomb', 'The Gate lets you out at the doors of the mausoleum, in the dark. They are shut. The grass is trampled where the workers stood, and there is nobody on it but you.');
    }
    if (this.v.why === 'raidwatch') {
      // you remember all of it: Foresight's end (if they were there), and whatever else Lupusregina showed you
      const beast = hamsukeIn(S) ? 'Hamsuke' : 'one of Aura\'s beasts';
      const seen = [
        this.hadForesight ? ({ lost: 'You watched from the guild\'s box of the Amphitheatre as the master of the Tomb killed Foresight on the sand.', mine: 'You went down onto the sand of the Amphitheatre and killed Foresight yourself, while the master of the Tomb watched.' })[o.how] : null,
        o.tenmu === 'lost' ? `You watched ${beast} kill Erya Uzruth of Tenmu on the sand; his own elves laughed at him.` : o.tenmu === 'saved' ? `You watched Erya Uzruth of Tenmu beat ${beast} on the sand; the master let him go, his memory taken.` : null,
        o.hm === 'lost' ? 'Through the bars of the Black Capsule you watched Kyouhukou\'s swarm take Gringham and Heavy Masher.' : o.hm === 'saved' ? 'Through the bars of the Black Capsule you watched Gringham and Heavy Masher beat Kyouhukou; the master let them go, their memories taken.' : null,
        o.hm5 === 'lost' ? 'In the Room of Truth on the Fifth Floor you watched Neuronist Painkill\'s Torturers take Dolf, the fifth man of Heavy Masher, and strap him to her table.' : o.hm5 === 'saved' ? 'In the Room of Truth on the Fifth Floor you watched Dolf of Heavy Masher beat Neuronist Painkill\'s Torturers; the master let him go, his memory taken.' : null,
      ].filter(Boolean);
      const t = seen.join(' ') || 'You watched from the guild\'s box of the Amphitheatre the night the workers came into the Tomb.';
      g.journal(t, true);
      return this.v.say('Back on the grass', `The Gate lets you out on the grass outside the Tomb's walls, under the stars. Somewhere behind you, Lupusregina is humming.\n\n${t}`);
    }
    if (o.beaten) for (const c of g.partyChars()) c.hp = Math.max(1, c.hp);
    // who woke beside you outside Carne: whoever came out of it alive with you
    const woke = [o.hm === 'saved' ? 'Gringham and three of Heavy Masher' : null, o.hm5 === 'saved' ? 'Dolf of Heavy Masher' : null, o.tenmu === 'saved' ? 'Erya Uzruth' : null].filter(Boolean);
    let t = 'You went into the Great Tomb of Nazarick with the workers. You remember the stair going down, and nothing after it, until you woke on the grass outside Carne Village.';
    t += woke.length ? ` ${andList(woke)} woke beside you, with no more idea how they got there than you have.` : '';
    t += ' None of the others came out.';
    g.journal(t.replace(/^./, (c) => c.toUpperCase()), true);
    const last = o.team === 'hm' ? 'Gringham\'s broad back going down ahead of you' : o.team === 'hm5' ? 'Dolf digging at the gilt on a carving with his knife' : o.team === 'tenmu' ? 'Erya Uzruth complaining about the damp' : 'Hekkeran grinning over his shoulder at you';
    const who = [o.hm === 'saved' ? 'Gringham and three of his men' : null, o.hm5 === 'saved' ? 'Dolf of Heavy Masher, the youngest of them' : null, o.tenmu === 'saved' ? 'Erya Uzruth, his sword across his knees' : null].filter(Boolean);
    return this.v.say('Outside Carne Village', `You wake in wet grass with the sun in your eyes, outside the fence of Carne Village. Your head aches. You remember a stair going down into the dark under a white tomb, and torches, and ${last}. After that there is nothing at all.${o.beaten ? ' Every bone in your body hurts, and you do not know why.' : ''}${who.length ? `\n\nOthers are sitting up in the grass around you, holding their heads: ${andList(who)}. None of them knows how they got here either.` : ''}`);
  }

  // Out of the Tomb with Foresight, all of you remembering it; and then they ask to join you (game/owed.js)
  outside() {
    const g = this.g, o = this.out, won = o.how === 'won', here = this.here();
    for (const id of here) if (this.S.npcs[id]) remember(this.S.npcs[id], dayOf(this.S.t), won ? 'Stood with us against the master of the Tomb, and beat him, and got us out alive' : 'Asked the master of the Tomb for our lives, and got them', { aff: 40, trust: 40 });
    const others = [o.hm === 'saved' ? 'Gringham and three of his men' : null, o.hm5 === 'saved' ? 'Dolf of Heavy Masher' : null, o.tenmu === 'saved' ? 'Erya Uzruth' : null].filter(Boolean);
    const rest = others.length ? ` ${andList(others)} ${others.length > 1 || o.hm === 'saved' ? 'were' : 'was'} let go before you, with the night taken out of ${others.length > 1 || o.hm === 'saved' ? 'their heads' : 'his head'}.` : '';
    g.journal(won ? `You stood with Foresight on the sand of the Amphitheatre under the Great Tomb of Nazarick, and beat its master, Ainz Ooal Gown: first as the warrior he was playing at, and then as himself. He held his Guardians off you, said he would remember your name, and set you and Foresight down outside, alive. You are the Tomb's enemy now.${rest}`
      : `You bargained with the master of the Great Tomb of Nazarick for the lives of Foresight, and because of all you have done for him he gave them to you. They remember everything.${rest}`, true);
    this.v.say('Outside the Tomb', won ? `Grass. Stars, real ones. The doors of the mausoleum are shut behind you as if they had never been open.\n\nImina sits down where she is and starts to laugh, and then it is not laughing, and Hekkeran sits down next to her and puts his arms round her and does not make a joke. Roberdyck is thanking the gods by name, one after another. Arche is looking at you. "I saw what he was," she says. "I saw all of it. And you hit him."${rest}`
      : `Grass. Stars, real ones. The doors of the mausoleum are shut behind you as if they had never been open.\n\nNobody says anything for a while. Roberdyck is thanking the gods by name, one after another. Imina has hold of Hekkeran's sleeve. "That thing down there," Hekkeran says at last. "It could have done it with one finger. It was going to. And it stopped because you asked." He looks at ${here.length > 1 ? 'the others' : 'the doors'}. "I don't know what you are to it. I'm not going to ask. But I know what we'd be without you."${rest}`,
      [{ label: 'Continue', fn: () => OW.ask(g, 'foresight', { here: true }) }]);
  }

  // ------------------------------------------------------------------ watching, as the Tomb's servant
  watchStart() {
    const g = this.g, v = this.v, S = this.S, ham = hamsukeIn(S);
    v.stage = 'raidwatch';
    this.hadForesight = this.here().length > 0;
    this.seen = { tenmu: false, hm: false, hm5: false };
    g.placePlayer(BOX, Math.PI);
    g.camera.yaw = 0; g.camera.pitch = 0.45;
    v.put('lupusregina', { ...SPOT.lupus, y: BOX.y }, { talk: 'Speak to Lupusregina Beta', id: 'raid_lupus', name: 'Lupusregina Beta' });
    // Tenmu are on the sand first, with the beast that will test them; Foresight are brought down after
    for (const k of ['erya', ...ELVES]) this.putWorker(k, TSPOT[k]);
    this.putBeast();
    this.ainz = v.put('ainz_unmasked', { ...SPOT.ainz, y: BASE + 1 }, { talk: 'Look at Ainz Ooal Gown', id: 'raid_ainz', name: 'Ainz Ooal Gown', reach: 5 });
    v.put('aura', { ...SPOT.aura, y: BASE + 1 }, { talk: 'Look at Aura', id: 'raid_aura', name: 'Aura Bella Fiora' });
    v.put('mare', { ...SPOT.mare, y: BASE + 1 }, { talk: 'Look at Mare', id: 'raid_mare', name: 'Mare Bello Fiore' });
    NZ.meetFolk(S, ['lupusregina', 'ainz', 'aura', 'mare']);
    v.say('The guild\'s box', `The Gate lets you out under a canopy of gold, on red carpet, at the rail of a box high over the north stands of a great arena: the Amphitheatre of the Sixth Floor. Below you on the sand a swordsman in a fine blue coat stands with three elves behind him, staring up at the golems in the stands: Erya Uzruth of Tenmu. Across the sand from them ${ham ? 'a great silver-furred beast is getting up and stretching: Hamsuke, Momon\'s mount' : 'a wolf the size of a horse is pacing'}.\n\n"Best seats in the house!" Lupusregina leans on the rail beside you, chin in her hands. "That one's ${ham ? 'Hamsuke\'s' : 'Aura\'s'} test. The big loud ones went to Kyouhukou, on the Second Floor; I can take you to see that too, if you like." She grins at you sideways. ${this.hadForesight ? '"And then the brave ones. Foresight. The master wants those himself."' : '"That\'s all of them this time. The best ones didn\'t come."'}`, this.boxOpts());
  }
  // what there is left to see from the box
  boxOpts() {
    const S = this.S, ham = hamsukeIn(S), opts = [];
    if (!this.seen.tenmu) opts.push({ label: `Watch Erya Uzruth against ${ham ? 'Hamsuke' : 'the wolf'}`, fn: () => { this.seen.tenmu = true; this.tenmuWatch('box'); } });
    if (!this.seen.hm) opts.push({ label: 'Ask Lupusregina to take you to the Black Capsule, to see Heavy Masher', fn: () => this.boxCapsule() });
    if (!this.seen.hm5) opts.push({ label: 'Ask Lupusregina where the fifth man of Heavy Masher went', fn: () => this.boxTruth() });
    if (this.hadForesight) opts.push(...this.foresightOpts());
    else opts.push({ label: 'Step into the Gate: you have seen enough', fn: () => this.watchOut() });
    return opts;
  }
  // back up in the box after something you watched, and the next thing to see
  boxBack(text, onSand = false) {
    const g = this.g;
    if (!onSand) { this.clearCapsule(); this.clearTruth(); g.placePlayer(BOX, Math.PI); g.camera.yaw = 0; g.camera.pitch = 0.45; }
    else this.clearTenmu();
    this.v.say('The guild\'s box', text, this.boxOpts());
  }
  // through Lupusregina's Gate to the bars of the Black Capsule's door, to watch Heavy Masher there
  boxCapsule() {
    const g = this.g, v = this.v;
    this.seen.hm = true;
    for (const k of HMK) this.putWorker(k, CSPOT[k]);
    this.putCapsule();
    NZ.meetFolk(this.S, ['kyouhukou']);
    g.placePlayer(CAPSULE_SEAT, E);
    g.camera.yaw = E + Math.PI;
    v.say('The Black Capsule', 'Lupusregina snaps her fingers, and a Gate opens on the carpet. On the other side of it is a dark stone passage on the Second Floor, and a door of iron bars, and beyond the bars a room where everything moves: walls, floor and ceiling, crawling with cockroaches.\n\nFour men of Heavy Masher stand back to back in the middle of it with one torch between them, Gringham roaring at the dark. At the far end of the room a cockroach no taller than a man\'s knee stands on its hind legs, with a tiny gold crown, a red cape and a little sceptre: Kyouhukou.\n\n"There were five of them," Lupusregina says. "One went to Neuronist instead. Lucky him! Or not."', [{ label: 'Watch through the bars', fn: () => this.capsuleWatch('bars') }]);
  }
  // through her Gate into a corner of the Room of Truth in the Frozen Prison, to see the fifth man's end
  boxTruth() {
    const g = this.g, v = this.v;
    this.seen.hm5 = true;
    this.putWorker('hm5', RSPOT.you); // his back to the west wall
    this.putTruth();
    v.put('lupusregina', { ...RSPOT.lupus, y: BASE + 1 }, { talk: 'Speak to Lupusregina Beta', id: 'raid_lupus2', name: 'Lupusregina Beta' });
    NZ.meetFolk(this.S, ['neuronist']);
    g.placePlayer({ ...RSPOT.corner, y: BASE + 1 }, RSPOT.corner.yaw);
    g.camera.yaw = RSPOT.corner.yaw + Math.PI;
    v.say('The Room of Truth', 'Lupusregina snaps her fingers, and a Gate opens on the carpet. "There were five of them," she says, "and one went to Neuronist. Come on, then!"\n\nThe Gate lets you out in the corner of a low, warm room of dark boards, lit by lamps: a long table with straps in the middle of it, racks of instruments along the walls. A young worker with his sword out has his back to the other wall, and four figures in hoods, black leather aprons and plain white masks are walking toward him round both sides of the table, unhurried.\n\nIn a chair at the far end sits something huge and grey and swollen, with tentacles where a mouth should be, writing in a little notebook. It looks up. "Lupusregina! And a guest! Do sit. We were only getting acquainted." The tentacles stir. "Boys. Gently. I want him able to talk."', [{ label: 'Watch from the corner', fn: () => this.truthWatch('corner') }]);
  }
  clearCapsule() { this.v.torch = null; for (const id of [...HMK.map((k) => 'raid_' + k), 'raid_kyou', ...[0, 1, 2, 3, 4, 5].map((i) => 'raid_roach' + i)]) this.v.drop(id); this.kyou = null; }
  // Tenmu off the sand once their test is over, so Foresight can be brought down onto it
  clearTenmu() { for (const k of ['erya', ...ELVES]) this.v.drop('raid_' + k); if (this.beast) { this.v.drop('raid_beast'); this.beast = null; } }
  // Foresight, for the master: watch them, go down and face them, or bargain for them
  foresightOpts() {
    const g = this.g, S = this.S;
    const folk = this.here(), show = (fn) => () => { this.foresightOnSand(); fn(); };
    return [
      { label: 'Watch Foresight face the master, from the box', fn: show(() => this.watchFight(folk, 'box')) },
      { label: 'Ask to go down and face Foresight yourself', fight: true, threat: g.threat(folk.map((id) => foresightUnit(g, id, 'enemy'))), fn: show(() => this.faceThem()) },
      { label: askLabel(S), fn: show(() => this.bargain(true)) },
    ];
  }
  // Foresight brought down onto the sand (Tenmu, if they are still there, are taken off it; their test went as the
  // story has it, out of your sight)
  foresightOnSand() {
    if (!this.seen.tenmu) { this.seen.tenmu = true; this.out.tenmu = null; }
    this.clearTenmu();
    for (const id of this.here()) if (!this.v.find('raid_' + id)) this.putFolk(id, { ...SPOT[id], x: SPOT[id].x - 2 });
  }
  // you go down onto the sand and fight the four of them, for the master
  faceThem() {
    const g = this.g, S = this.S, folk = this.here();
    g.placePlayer({ x: SAND.x - 4, y: BASE + 1, z: SAND.z }, E);
    g.ui.closeScene(); g.mode = 'explore';
    for (const id of folk) { const e = this.v.find('raid_' + id); if (e) e.model.visible = false; }
    g.startBattle({ enemies: folk.map((id) => foresightUnit(g, id, 'enemy')), title: 'Foresight, on the sand of the Amphitheatre', canFlee: false, from: SAND, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      for (const id of folk) { const e = this.v.find('raid_' + id); if (e) { e.model.visible = true; e.state = 'dead'; e.pose = 'dead'; } }
      g.setFlag('workers.seen', 1);
      if (res.state === 'victory') {
        this.out.how = 'mine';
        NZ.addFavor(S, 15); CH.addKarma(S.player, -15);
        return this.v.say('The sand', `The last of them goes down. Up in the box Lupusregina is clapping. On the sand, the master of the Tomb inclines his skull to you, very slightly. "Well done," he says. "The Tomb will remember it."\n\n(Favour with Nazarick: +15.)`, [{ label: 'Go back up to the Gate', fn: () => this.watchOut() }]);
      }
      this.out.how = 'lost';
      NZ.addFavor(S, -5);
      this.v.say('The sand', 'They beat you down onto the sand, the four of them together, and Hekkeran stands over you with his swords and does not use them. Then a shadow falls over all of you, and the master of the Tomb steps past you as if you were not there. "Lie still," he says. "I will finish what you started."\n\nIt does not take long.\n\n(Favour with Nazarick: -5.)', [{ label: 'Go back up to the Gate', fn: () => this.watchOut() }]);
    } });
  }
  watchAfter(r = null) {
    const S = this.S;
    this.out.how = 'lost';
    NZ.addFavor(S, 5);
    const t = r?.winner === 'a' ? 'Against all sense, the four of them put him down, and Lupusregina stops swinging her heels. Then the master of the Tomb gets up off the sand, and takes a ring off one finger, and says one word. All four of them lie down at once, quite gently, and do not get up.' : 'It does not take long. It was never going to.';
    this.v.say('The guild\'s box', `${t}\n\n"And that's that." Lupusregina stretches. "Fun, wasn't it? He'll be pleased you came." She snaps her fingers, and a Gate opens on the carpet behind you.\n\n(Favour with Nazarick: +5.)`, [{ label: 'Step into the Gate', fn: () => this.watchOut() }]);
  }
  watchOut() { this.g.leaveTomb('back'); }

  // ------------------------------------------------------------------ talking, on the sand or in the box
  use(e) {
    const id = e.raid || e.tid;
    if (this.resting && id === 'raid_ainz') return this.v.say('Ainz Ooal Gown', '"Take your time," says the master of the Tomb. He is leaning on the staff, and he has the air of someone who would be tapping a foot, if he had anything on it to tap. "I would not have it said that I beat the wounded."', this.againOpts(false));
    if (this.resting && FORESIGHT_IDS.includes(id)) return this.v.say(...{
      hekkeran: ['Hekkeran Termite', '"One more," Hekkeran says. His hands are shaking, and he looks at them until they stop. "Just one more. What\'s one more?"'],
      imina: ['Imina', 'Imina is counting the arrows she has left, and then counting them again. "If we get out of here," she says, "I am never going underground again. Not even for a cellar."'],
      roberdyck: ['Roberdyck Goltron', 'Roberdyck goes from one of them to the next with both hands full of light. "Stand still," he tells Hekkeran, and, to you, "I have a little left. I will keep it for you."'],
      arche: ['Arche Eeb Rile Furt', 'Arche has got up. She is grey, and she is holding her staff in both hands. "My sisters are asleep," she says. "They don\'t know where I am. I have to be there when they wake up." She looks at the skeleton. "So."'],
    }[id]);
    const lines = {
      hekkeran: ['Hekkeran Termite', '"Stay close," Hekkeran says, not taking his eyes off the skeleton. "And whatever happens, don\'t run. Things like that like it when you run."'],
      imina: ['Imina', 'Imina has an arrow on the string and is not breathing. "Level... I can\'t even see his level. Hekkeran. Hekkeran, I can\'t see it."'],
      roberdyck: ['Roberdyck Goltron', 'Roberdyck is praying under his breath, to every god he knows, one after another.'],
      arche: ['Arche Eeb Rile Furt', 'Arche is staring at the skeleton, and she is white to the lips. "I can see his mana," she whispers. "Tenth tier. More than tenth. There is no such thing." She is shaking. "Run. Everyone. We have to run."'],
      raid_ainz: ['Ainz Ooal Gown', 'The red lights in the skull rest on you, and you cannot look at them for long.'],
      raid_aura: ['Aura Bella Fiora', '"Don\'t look at me," the dark-elf girl says. "Look at him. He\'s the one deciding."'],
      raid_mare: ['Mare Bello Fiore', 'The dark-elf boy hugs his staff and will not look at you. "P-please don\'t make him angry. P-please."'],
      raid_lupus: ['Lupusregina Beta', '"Shh! It\'s about to start." She is grinning like a child at a puppet show.'],
      gringham: ['Gringham', this.v.stage === 'raid_capsule' ? '"Keep your back to mine," Gringham says, not looking round. "If one of those things gets in your mouth, bite it."' : '"Left-hand passage," Gringham says. "Whatever is down there, Heavy Masher gets it first."'],
      hm2: ['A worker of Heavy Masher', 'He is counting under his breath, over and over, and has lost count every time.'],
      hm3: ['A worker of Heavy Masher', '"Where\'s Dolf?" he keeps saying. "He was right behind me. Where\'s Dolf?"'],
      hm4: ['A worker of Heavy Masher', 'He holds the torch higher, as if that would help.'],
      hm5: ['Dolf of Heavy Masher', this.v.stage === 'raid_truth' ? '"It\'s a trap room. It\'s just a trap room," Dolf whispers. "Gringham will come. Gringham always comes."' : 'He is pale and sweating, and he keeps wiping his sword hand on his breeches.'],
      raid_neuronist: ['Neuronist Painkill', '"Patience, dear." The tentacles curl. "Everybody gets a turn at the table. Everybody tells me everything, in the end. It is the Room of Truth."'],
      raid_t0: ['A Torturer', 'The white mask turns toward you, and away. Under its breath it is humming.'],
      raid_t1: ['A Torturer', 'It is laying out its instruments in a row on the table, and straightening each one.'],
      raid_t2: ['A Torturer', 'It does not move at all. Its hands are folded on its apron, like a choirboy\'s.'],
      raid_t3: ['A Torturer', 'It is humming the same few notes as the others, a little behind them.'],
      raid_lupus2: ['Lupusregina Beta', '"Shh! I love this part." She is grinning like a child at a puppet show.'],
      erya: ['Erya Uzruth', '"Undefeated," Erya says, to nobody in particular. "Never once, in the arena of Arwintar. Remember that."'],
      elf1: ['One of Erya\'s elves', 'She does not look at you. She does not look at him either.'],
      elf2: ['One of Erya\'s elves', 'She stands as far from Erya as he lets her, and flinches when he moves.'],
      elf3: ['One of Erya\'s elves', 'She is watching the dark-elf girl on the sand, and not with fear.'],
      raid_kyou: ['Kyouhukou', 'The feelers turn your way, slowly. The little crown glints. "A guest," it says. "How rare."'],
      raid_beast: hamsukeIn(this.S) ? ['Hamsuke', '"This one has trained very hard, de gozaru," the beast tells you seriously. "Every morning, with Lady Aura."'] : ['One of Aura\'s beasts', 'The wolf looks at you, and through you, and yawns.'],
    }[id];
    if (lines) return this.v.say(...lines);
  }
}
