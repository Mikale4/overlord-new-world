// The workers' night in the Great Tomb of Nazarick (sim/director.js workers_raid), as you live it inside the Tomb
// (game/tomb.js TombVisit with why 'raid' or 'raidwatch'). Two ways in:
//
//  - 'raid': you went down the mausoleum's stair with the workers (game/scenes.js s_workers_raid). On the First Floor
//    the teams split up to loot it (the story's); Foresight try a side room, and it is a teleport trap (the story has
//    traps of the kind; that it is theirs is this game's): it sets you down with them on the sand of the
//    Amphitheatre on the Sixth Floor, where Ainz Ooal Gown comes out to meet them (the story's). Hekkeran is about to
//    tell him that his friends sent them (the story's lie, and it enrages him). Let him, and Ainz will kill them all:
//    stand with them, or stand aside and watch. Speak first and tell him the truth (a noble of the Empire paid for
//    it), and he is calm enough to listen to you ask for their lives, or for the girl's: how likely he is to grant it
//    turns on how you put it and what the Tomb thinks of you. Fight him (level 100) beside them and lose, and he
//    takes the night out of your head and leaves you on the grass by Carne; win, and he lets you all go the same way.
//  - 'raidwatch': you serve the Tomb, and Lupusregina takes you down to watch from the guild's box over the north
//    stands. Watch (the fight is played out on the sand, and you see it), go down and face the four yourself, or ask
//    the master to spare the girl, which is a favour asked of him and costs you in his regard.
//
// Every line, the trap, the box, the checks and the outcomes are this game's; the story has Foresight killed there.
import { presetModel } from '../render/models.js';
import { TOMB } from '../world/tomb.js';
import { FLOOR_DEFS } from './floor.js';
import { modelForNPC } from './entities.js';
import { STORY_RECRUITS } from '../data/story_recruits.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { unitFromChar, unitFromMonster } from '../rpg/combat.js';
import * as CH from '../rpg/character.js';
import * as NZ from '../rpg/nazarick.js';
import { clamp } from '../core/math.js';

export const FORESIGHT_IDS = ['hekkeran', 'imina', 'roberdyck', 'arche'];
const BASE = TOMB.base;
const W = -Math.PI / 2, E = Math.PI / 2;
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

// One of Foresight as they fight (data/story_recruits.js: their classes, gear and martial arts), on either side.
// The master of the Tomb on the sand: he stands and lets them come at him for a turn or two, and then takes his time,
// one at a time, nothing that strikes many at once (rpg/battleai.js: waits, toying), unless they hurt him.
export function ainzOnTheSand() {
  const u = unitFromMonster('ainz', 'enemy', {});
  u.waits = 2; u.toying = 4;
  u.waitLine = 'The master of the Tomb does not raise a hand. He lets them come.';
  return u;
}
export function foresightUnit(g, id, side) {
  const R = STORY_RECRUITS[id];
  const c = CH.newCharacter({ id, name: R.name, race: R.race, sex: R.sex, look: { sex: R.sex }, karma: R.karma });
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

// How likely the master of the Tomb is to grant what you ask him for them: your bearing and your words, and above
// all what the Tomb thinks of you (its servants by their rank; the Ring's bearer is one of the guild to it).
export function pleaChance(S, base) {
  const c = S.player, A = CH.effAttrs(c), N = NZ.naz(S);
  let p = base + (A.cha - 10) * 0.025 + (c.skills?.persuasion || 0) / 250;
  if (N.stance === 'servant') p += 0.1 + 0.08 * N.rank;
  else if (N.stance === 'trader') p += 0.08;
  else if (N.stance === 'enemy') p -= 0.15;
  if (NZ.ringBearer(S)) p += 0.3;
  return clamp(p, 0.03, 0.95);
}

export class WorkersRaid {
  constructor(v) { this.v = v; this.g = v.g; this.out = { how: 'lost', fought: false, beaten: false, watched: false }; }
  get S() { return this.g.S; }
  // Foresight standing where you are: drawn as the people you met in Arwintar, if you did
  putFolk(id, at) {
    const n = this.S.npcs[id];
    const e = this.v.put(id, { ...at, y: at.y ?? BASE + 1 }, { model: n ? modelForNPC(n) : presetModel(id, { seed: 'tomb_' + id }), talk: `Speak to ${NAME[id]}`, id: 'raid_' + id, name: NAME[id] });
    e.raid = id;
    return e;
  }
  here() { return foresightHere(this.S); }

  // ------------------------------------------------------------------ in
  start() {
    const v = this.v;
    if (v.why === 'raidwatch') return this.watchStart();
    const g = this.g, I = FLOOR_DEFS.f1.fromUp;
    v.stage = 'raid_f1';
    g.placePlayer({ x: I.x, y: BASE + 1, z: I.z }, I.yaw ?? 0);
    g.camera.yaw = (I.yaw ?? 0) + Math.PI;
    this.here().forEach((id, i) => this.putFolk(id, { x: I.x - 1.5 + (i % 2) * 3, z: I.z + 1.5 + Math.floor(i / 2) * 1.6, yaw: Math.PI }));
    g.journal('You went down into the Great Tomb of Nazarick with the workers.', true);
    v.say('The First Floor', 'The stair goes down a long way. At the foot of it are catacombs of old grey stone, cold and dry, and much bigger than a tomb on the grassland has any right to be. The teams split up at the first crossing: Gringham\'s Heavy Masher one way, Erya\'s Tenmu another, each after the best of it before the others.\n\nImina finds a side room off a passage nobody else has taken, a small square room with a floor of polished stone and nothing in it at all. "Too clean," she says. Hekkeran grins and steps in anyway.',
      [{ label: 'Step in after him', fn: () => this.trap() }, { label: 'Hold back and call him out of there', fn: () => this.trap(true) }]);
  }
  // the room is a teleport trap: a circle of light on the floor, and somewhere else
  trap(held) {
    const g = this.g, v = this.v;
    v.clear();
    v.stage = 'raid';
    g.placePlayer({ x: SPOT.you.x, y: BASE + 1, z: SPOT.you.z }, SPOT.you.yaw);
    g.camera.yaw = SPOT.you.yaw + Math.PI;
    for (const id of this.here()) this.putFolk(id, SPOT[id]);
    this.ainz = v.put('ainz', { ...SPOT.ainz, y: BASE + 1 }, { talk: 'Look at Ainz Ooal Gown', id: 'raid_ainz', name: 'Ainz Ooal Gown', reach: 5 });
    v.put('aura', { ...SPOT.aura, y: BASE + 1 }, { talk: 'Look at Aura', id: 'raid_aura', name: 'Aura Bella Fiora' });
    v.put('mare', { ...SPOT.mare, y: BASE + 1 }, { talk: 'Look at Mare', id: 'raid_mare', name: 'Mare Bello Fiore' });
    NZ.meetFolk(this.S, ['ainz', 'aura', 'mare']);
    const first = held ? '"Come out of there," you say, and Hekkeran laughs and turns round to answer you, and the whole floor of the room lights up under his feet, and under yours, a long way outside it. ' : 'A circle of light opens on the floor under all of you at once. ';
    v.say('The Amphitheatre', `${first}Then there is sand under your boots, and air that smells of grass and summer, and a sky over you that cannot be a sky, a long way under the earth.\n\nYou are standing in an arena. Tiers of white seats go up all round it, full of figures that do not move: golems, row upon row, an audience of stone. Two dark-elf children stand on the sand in front of you, a girl with a whip at her belt and a boy clutching a staff, and between them a skeleton in a robe of black and gold, red lights in the holes of its eyes, comes walking across the sand toward you as if he has all the time in the world.\n\n"Thieves," he says, "in the tomb of my friends." He stops. "Before you die, I will hear who sent you."\n\nBeside you Hekkeran wets his lips. You can see him getting a story ready.`, [
      { label: 'Let Hekkeran answer', fn: () => this.lie() },
      { label: 'Speak first: tell him the truth (a noble of the Empire paid for this)', fn: () => this.truth() },
      { label: 'Draw steel beside Foresight', fight: true, threat: this.threat(), fn: () => this.fightAinz('drawn') },
    ]);
  }
  threat() { return this.g.threat([unitFromMonster('ainz', 'enemy', {})], this.here().map((id) => foresightUnit(this.g, id, 'ally'))); }
  // the story's lie: his friends sent them. It is the worst thing anyone could have said.
  lie() {
    this.v.say('Ainz Ooal Gown', '"We were sent," Hekkeran says, "by your friends. Your old companions, the ones who built this place. They asked us to come and see how you were getting on—"\n\nThe skeleton does not move. The red lights in its eyes flare up like coals in a wind, and the air goes cold, and every golem in the stands turns its head at once.\n\n"Do not," it says, very quietly, "put my friends in your mouth." Then not quietly at all: "DO NOT SPEAK OF THEM!"\n\nThen, just as suddenly, it is calm again, which is worse. "I had thought I might be merciful to one or two of you. No longer."', [
      { label: 'Stand with Foresight', fight: true, threat: this.threat(), fn: () => this.fightAinz('lie') },
      { label: 'Step away from them', fn: () => this.standAside('He does not look at you. He has eyes only for the four who lied to him about his friends.') },
    ]);
  }
  // You tell him the truth: he listens. He knew it already (the story has him arrange the whole thing).
  truth() {
    const S = this.S, all = pleaChance(S, 0.08), girl = pleaChance(S, 0.3);
    this.v.say('Ainz Ooal Gown', `"A noble of the Empire hired us," you say, before Hekkeran can open his mouth. "Several teams. He paid in advance, for a tomb nobody had explored. Nobody sent us here to steal from you on purpose. We came for the money."\n\nThe red lights rest on you for a long moment.\n\n"The truth," the skeleton says. "The first I have heard tonight." It sounds almost pleased. "I knew it already, of course. But you did not know that I knew it, and you said it anyway." Behind you Hekkeran lets his breath out very slowly.\n\n"You may ask me for something. One thing."`, [
      { label: `Ask him to let all of you go (${Math.round(all * 100)}%)`, fn: () => this.plead('all', all) },
      { label: `Ask him to let the girl go, at least (${Math.round(girl * 100)}%)`, fn: () => this.plead('arche', girl) },
      { label: 'Ask for nothing, and stand aside', fn: () => this.standAside('"Nothing?" He sounds faintly disappointed. "Then stand aside, and keep your honesty. You will not keep the memory of it."') },
    ]);
  }
  plead(what, p) {
    const g = this.g, S = this.S, ok = Math.random() < p;
    CH.raiseSkill(S.player, 'persuasion', 3);
    if (what === 'all' && ok) return this.spared('"All of them." He considers the four of them as if they were furniture. "Very well. Thieves who did not know whose house they were in, and one honest one among them. I will take tonight out of your heads, and you will wake somewhere far from here. Do not come back." He lifts a hand. "[Control Amnesia]."');
    if (what === 'arche' && ok) {
      if (this.here().includes('arche')) {
        g.setFlag('arche.spared', 1);
        this.out.how = 'arche';
        this.v.say('Ainz Ooal Gown', `"The girl." He looks at Arche, who is shaking, and not from cold. "Your sisters," he says to her, and she flinches as if he had struck her: he knows about her sisters. "Very well. She goes home, and remembers nothing." He turns the red lights back to the other three. "The rest of you came here to rob my friends. I will not be robbed."\n\nArche is gone between one breath and the next. Hekkeran looks at you, and almost smiles, and draws his swords.`, [
          { label: 'Stand with the three of them', fight: true, fn: () => this.fightAinz('three') },
          { label: 'Stand aside', fn: () => this.standAside('"Watch, then," he says. "You asked for one thing, and you have it."', ['hekkeran', 'imina', 'roberdyck']) },
        ]);
        this.dropFolk('arche');
        return;
      }
    }
    // no
    this.v.say('Ainz Ooal Gown', `"No." He does not even sound angry. "You were honest, and you may keep your life for it. Not theirs." ${what === 'all' ? 'Hekkeran draws his swords. Imina already has an arrow on the string.' : 'Arche makes a small sound, and Hekkeran steps in front of her with his swords out.'}`, [
      { label: 'Stand with Foresight after all', fight: true, threat: this.threat(), fn: () => this.fightAinz('refused') },
      { label: 'Stand aside', fn: () => this.standAside('"Stand aside," he says, and you do.') },
    ]);
  }
  dropFolk(id) { this.v.drop('raid_' + id); }
  // Let go, all of you, your memories taken (he granted it, or you beat him)
  spared(text) {
    const g = this.g;
    g.setFlag('workers.spared', 1);
    this.out.how = 'spared';
    this.v.say('Ainz Ooal Gown', text, [{ label: 'Continue', fn: () => this.leave() }]);
  }
  // ------------------------------------------------------------------ the fight
  // You and the four of them against the master of the Tomb (level 100). He does not want you dead: beaten, you are
  // put out of the Tomb with the night taken from you; beat him, and he lets you all go.
  fightAinz(why) {
    const g = this.g, ids = why === 'three' ? this.here().filter((id) => id !== 'arche') : this.here();
    this.out.fought = true;
    g.setFlag('workers.stood', 1);
    CH.addKarma(this.S.player, 5);
    const allies = ids.map((id) => foresightUnit(g, id, 'ally'));
    for (const u of allies) u.hint = null;
    g.ui.closeScene(); g.mode = 'explore';
    g.startBattle({ enemies: [ainzOnTheSand()], allies, title: 'Ainz Ooal Gown, in the Amphitheatre', canFlee: false, from: SPOT.ainz, meta: { workers: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') {
        NZ.addHeat(this.S, 20);
        return this.spared('The skeleton goes down on one knee on the sand. Then it stands up again, unhurried, and dusts off its robe, and looks at you for a long time.\n\n"Enough," it says. "That was... instructive. I have not been hurt like that since—" It stops. "No matter. You will not remember it, and neither will they. Go home, all of you, and do not come back." It lifts a hand. "[Control Amnesia]."');
      }
      this.out.beaten = true;
      for (const id of ids) this.dropFolk(id);
      if (why === 'three') this.out.how = 'arche';
      this.v.say('The sand', `The last thing you see clearly is Hekkeran going down with both his swords still in his hands. Then a bony hand rests on your forehead, almost gently.\n\n"You stood with them," says a voice from very far away. "Foolish, and not without merit. Forget." [Control Amnesia].`, [{ label: 'Continue', fn: () => this.leave() }]);
    } });
  }
  // You stand aside, and see it: the master of the Tomb against Foresight on the sand, fought out in front of you.
  standAside(said, ids = this.here()) {
    const g = this.g;
    this.v.say('Ainz Ooal Gown', `${said}\n\nYou step back to the wall of the arena. Hekkeran looks at you once, and nods, as if he understands. Then he turns back to the thing in the black robe and draws his swords.`, [
      { label: 'Watch', fn: () => this.watchFight(ids, 'aside') },
    ]);
    void g;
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
    g.spectateBout(null, null, null, { units: { a: folk, b: [ainzOnTheSand()] }, mid: SAND, seat, bell: false, title: 'Ainz Ooal Gown against Foresight', nameA: 'Foresight', nameB: 'Ainz Ooal Gown',
      note: how === 'box' ? 'from the guild\'s box' : 'from the wall of the arena', from: how === 'box' ? 'From the guild\'s box' : 'From the wall of the sand', onDone: (r) => {
        g.mode = 'scene';
        for (const id of ids) { const e = v.find('raid_' + id); if (e) { e.model.visible = true; e.state = 'dead'; e.pose = 'dead'; } }
        if (this.ainz) this.ainz.model.visible = true;
        if (r.winner === 'a') { // they beat him: he lets them go, the night taken from them
          NZ.addHeat(S, 10);
          for (const id of ids) { const e = v.find('raid_' + id); if (e) { e.state = 'idle'; e.pose = 'idle'; } }
          if (ids.length === 4) return this.spared('Against everything you have ever heard of him, the master of the Tomb stands back from the four of them with his robe smoking.\n\n"Enough," he says. "Well fought. You have bought your lives. Not your memories." He lifts a hand. "[Control Amnesia]."');
        }
        return how === 'box' ? this.watchAfter() : this.asideAfter(ids);
      } });
  }
  asideAfter(ids) {
    const arche = !ids.includes('arche') && this.here().includes('arche');
    this.v.say('The sand', `It does not take long. It was never going to.${arche ? ' At least the girl is not here to see it.' : ''}\n\nWhen it is over the skeleton turns and walks back across the sand to you, and the dark-elf girl yawns. "You told me the truth," he says, "or you had the sense to stand aside. Either way, you will not remember it." A bony hand on your forehead, almost gentle. "[Control Amnesia]."`, [{ label: 'Continue', fn: () => this.leave() }]);
  }
  // Out: woken on the grass outside Carne Village in the morning, the night gone from your head (game.js leaveTomb)
  leave() { this.g.leaveTomb('carne'); }
  // after leaving: what you remember (nothing), and what the journal knows
  afterword() {
    const g = this.g, o = this.out, S = this.S;
    if (this.v.why === 'raidwatch') {
      const t = { lost: 'You watched from the guild\'s box of the Amphitheatre as the master of the Tomb killed Foresight on the sand.', mine: 'You went down onto the sand of the Amphitheatre and killed Foresight yourself, while the master of the Tomb watched.', arche: 'You asked the master of the Tomb for the girl, Arche of Foresight, and he gave her to you: she went home with the night taken from her head. The other three died on the sand.', spared: 'Foresight beat the master of the Tomb on the sand of the Amphitheatre, and he let them go, their memories taken.' }[o.how];
      g.journal(t, true);
      return this.v.say('Back on the grass', `The Gate lets you out on the grass outside the Tomb's walls, under the stars. Somewhere behind you, Lupusregina is humming.\n\n${t}`);
    }
    if (o.beaten) for (const c of g.partyChars()) c.hp = Math.max(1, c.hp);
    const t = {
      spared: 'You went into the Great Tomb of Nazarick with the workers. You remember the stair going down, and nothing after it, until you woke on the grass outside Carne Village. Foresight woke beside you, all four of them, with no more idea how they got there than you have.',
      arche: 'You went into the Great Tomb of Nazarick with the workers. You remember the stair going down, and nothing after it, until you woke on the grass outside Carne Village, alone. Nobody else who went down that stair has been seen since but Arche of Foresight, who walked home to Arwintar knowing as little as you.',
      lost: 'You went into the Great Tomb of Nazarick with the workers. You remember the stair going down, and nothing after it, until you woke on the grass outside Carne Village. None of the others came out.',
    }[o.how];
    g.journal(t, true);
    return this.v.say('Outside Carne Village', `You wake in wet grass with the sun in your eyes, outside the fence of Carne Village. Your head aches. You remember a stair going down into the dark under a white tomb, and torches, and Hekkeran grinning over his shoulder at you. After that there is nothing at all.${o.beaten ? ' Every bone in your body hurts, and you do not know why.' : ''}${o.how === 'spared' ? '\n\nFour people are sitting up in the grass around you, holding their heads: Hekkeran, Imina, Roberdyck and Arche. None of them knows how they got here either.' : ''}`);
  }

  // ------------------------------------------------------------------ watching, as the Tomb's servant
  watchStart() {
    const g = this.g, v = this.v;
    v.stage = 'raidwatch';
    g.placePlayer(BOX, Math.PI);
    g.camera.yaw = 0; g.camera.pitch = 0.45;
    v.put('lupusregina', { ...SPOT.lupus, y: BOX.y }, { talk: 'Speak to Lupusregina Beta', id: 'raid_lupus', name: 'Lupusregina Beta' });
    for (const id of this.here()) this.putFolk(id, { ...SPOT[id], x: SPOT[id].x - 2 });
    this.ainz = v.put('ainz', { ...SPOT.ainz, y: BASE + 1 }, { talk: 'Look at Ainz Ooal Gown', id: 'raid_ainz', name: 'Ainz Ooal Gown', reach: 5 });
    v.put('aura', { ...SPOT.aura, y: BASE + 1 }, { talk: 'Look at Aura', id: 'raid_aura', name: 'Aura Bella Fiora' });
    v.put('mare', { ...SPOT.mare, y: BASE + 1 }, { talk: 'Look at Mare', id: 'raid_mare', name: 'Mare Bello Fiore' });
    NZ.meetFolk(this.S, ['lupusregina', 'ainz', 'aura', 'mare']);
    const S = this.S, N = NZ.naz(S), ask = N.rank >= 2 ? 1 : clamp(N.favor / 150, 0.05, 0.9);
    const folk = this.here();
    v.say('The guild\'s box', `The Gate lets you out under a canopy of gold, on red carpet, at the rail of a box high over the north stands of a great arena: the Amphitheatre of the Sixth Floor. Below you, on the sand, ${folk.length === 4 ? 'four workers' : 'the workers'} stand back to back with their weapons out, staring up at the golems in the stands: Foresight, from Arwintar. The trap in the First Floor brought them straight here.\n\nThe master of the Tomb walks out across the sand to meet them, unhurried, the dark-elf twins at his heels.\n\n"Best seats in the house!" Lupusregina leans on the rail beside you, chin in her hands. "He likes to see the brave ones himself. They never last long. Well. Want to watch? Or..." She grins at you sideways. "...you could go down and do it for him. He'd like that, I bet."`, [
      { label: 'Watch from the box', fn: () => this.watchFight(folk, 'box') },
      { label: 'Ask to go down and face them yourself', fight: true, threat: this.g.threat(folk.map((id) => foresightUnit(g, id, 'enemy'))), fn: () => this.faceThem() },
      ...(folk.includes('arche') ? [{ label: `Ask the master to spare the girl (${N.rank >= 2 ? 'an Agent may ask' : `${Math.round(ask * 100)}%`}; it costs you in his regard)`, fn: () => this.askForArche(ask) }] : []),
    ]);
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
  askForArche(p) {
    const S = this.S, ok = Math.random() < p, rest = this.here().filter((id) => id !== 'arche');
    if (!ok) {
      NZ.addFavor(S, -5);
      return this.v.say('Lupusregina Beta', '"You want to ask him for one of them?" Lupusregina stares at you. Then she laughs. "No! Oh, no, no. He\'s busy. Watch, and be good." She does not pass it on.\n\n(Favour with Nazarick: -5.)', [{ label: 'Watch', fn: () => this.watchFight(this.here(), 'box') }]);
    }
    NZ.addFavor(S, -20);
    this.S.flags['arche.spared'] = 1;
    this.out.how = 'arche';
    this.dropFolk('arche');
    this.v.say('Ainz Ooal Gown', 'Lupusregina passes it on with a [Message], pouting. On the sand the master of the Tomb stops, and lifts his skull toward the box, toward you, for a long moment.\n\nThen he points one bony finger at the girl with the staff, and she is gone, as if she had never been there. "She goes home," his voice says in your head, "and remembers nothing of tonight. You will remember that you asked."\n\n(Favour with Nazarick: -20.)', [{ label: 'Watch the rest', fn: () => this.watchFight(rest, 'box') }]);
  }
  watchAfter() {
    const S = this.S;
    if (this.out.how !== 'arche') { this.out.how = 'lost'; NZ.addFavor(S, 5); }
    this.v.say('The guild\'s box', `It does not take long. It was never going to.\n\n"And that's that." Lupusregina stretches. "Fun, wasn't it? He'll be pleased you came." She snaps her fingers, and a Gate opens on the carpet behind you.${this.out.how === 'arche' ? '' : '\n\n(Favour with Nazarick: +5.)'}`, [{ label: 'Step into the Gate', fn: () => this.watchOut() }]);
  }
  watchOut() { this.g.leaveTomb('back'); }

  // ------------------------------------------------------------------ talking, on the sand or in the box
  use(e) {
    const id = e.raid || e.tid;
    const lines = {
      hekkeran: ['Hekkeran Termite', '"Stay close," Hekkeran says, not taking his eyes off the skeleton. "And whatever happens, don\'t run. Things like that like it when you run."'],
      imina: ['Imina', 'Imina has an arrow on the string and is not breathing. "Level... I can\'t even see his level. Hekkeran. Hekkeran, I can\'t see it."'],
      roberdyck: ['Roberdyck Goltron', 'Roberdyck is praying under his breath, to every god he knows, one after another.'],
      arche: ['Arche Eeb Rile Furt', 'Arche is staring at the skeleton, and she is white to the lips. "I can see his mana," she whispers. "Tenth tier. More than tenth. There is no such thing." She is shaking. "Run. Everyone. We have to run."'],
      raid_ainz: ['Ainz Ooal Gown', 'The red lights in the skull rest on you, and you cannot look at them for long.'],
      raid_aura: ['Aura Bella Fiora', '"Don\'t look at me," the dark-elf girl says. "Look at him. He\'s the one deciding."'],
      raid_mare: ['Mare Bello Fiore', 'The dark-elf boy hugs his staff and will not look at you. "P-please don\'t make him angry. P-please."'],
      raid_lupus: ['Lupusregina Beta', '"Shh! It\'s about to start." She is grinning like a child at a puppet show.'],
    }[id];
    if (lines) return this.v.say(...lines);
  }
}
