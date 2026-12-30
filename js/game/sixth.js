// The Sixth Floor with its people on it: the Jungle, the Amphitheatre, the Giant Tree, the pool and the orchard, under
// the floor's made sky. A guest who stands high enough with the Tomb (or wears the Ring of Ainz Ooal Gown) is taken
// down to it from the Ninth Floor by the Pleiad on watch at the station (game/tomb.js toSixth). Its people keep days
// of their own (data/sixth_folk.js) as the Ninth Floor's do (game/household.js): Aura trains her beasts on the arena
// sand and walks the floor with Fenrir at her heels, Mare tends the forest, the pool and the orchard, Pinison raises
// her apple trees, and the twins eat together in the tree they live in.
import { THREE } from '../render/renderer.js';
import { presetModel, quadruped, dragonModel, playAction } from '../render/models.js';
import { SIXTH_BENCH, TOMB } from '../world/tomb.js';
import { SF, SIXTH, PINISON_DAY } from '../data/sixth_folk.js';
import { ITEMS } from '../data/items.js';
import * as NZ from '../rpg/nazarick.js';
import * as CH from '../rpg/character.js';
import { dayOf, hourOf, isDaylight, isNight, HOUR, fmtClock } from '../sim/time.js';
import { Household } from './household.js';

const BASE = TOMB.base;
export const APPLE = 'nazarick_apple';

// Aura's round of the floor, if you ask her for one: each stop, and what she says there.
const ROUND = [
  ['arena', '"The Amphitheatre! It\'s where the beasts train, and where anyone who gets this far down gets to find out how good they are. Nobody\'s been that good yet." The golems in the seats do not move. "They\'re the audience. They\'re great. They never boo."'],
  ['jungle_w', '"The jungle. Mare looks after it. Don\'t go off the paths; half of what lives in here is mine and the other half is worse."'],
  ['pond', '"The pool. Everything comes here to drink, so it\'s the best place to watch from. Sit still long enough and you\'ll see something you\'ve never seen before."'],
  ['tree_out', '"And that\'s home: the Giant Tree. We live in it, Mare and me." She points up into the leaves. "Our room\'s in the trunk. Guests don\'t go in. Sorry."'],
  ['orchard', '"The orchard! It\'s new." She grins. "Well. It\'s new to me. Ask the tree girl for an apple; she\'ll give you one if you\'re nice."'],
];
const HILL = '"At the start, when we came here, the Tomb was standing out in the open where anyone could see it. Ainz-sama wanted it hidden." He looks at his staff. "So I made the earth come up round the walls, all the way round, and grass on top, so it looks like a hill. Nobody would know. It took a long time." A pause. "I-I think it looks nice."';
const BEASTS = 'Aura counts on her fingers, runs out of fingers, and starts again. "Loads! Fenrir\'s the best one, obviously. But there\'s Quadracile, and..." She goes on for some time. "And you\'ve seen the horned one, and the boar, and the grey. They\'re all doing really well."\n\n(The story names some of Aura\'s beasts, Quadracile among them. Of those, this game puts only Fenrir on the floor: what the others are and how they look is not something it could confirm, so it does not draw them. The horned beast, the tusked boar and the grey wolf are this game\'s own beasts, unnamed, and none of the story\'s.)';

export class SixthFloor extends Household {
  constructor(v) { super(v, SIXTH, { prefix: 'n6_', tag: 'sixth' }); this.toured = false; }

  // ------------------------------------------------------------------ on the floor
  spawn() {
    this.refresh(true);
    if (this.v.find('bench6')) return;
    const b = this.v.put(null, { x: SIXTH_BENCH.x, y: BASE + 1, z: SIXTH_BENCH.z }, { model: new THREE.Group(), talk: 'Sit on the bench and let an hour go by', id: 'bench6', name: 'the bench', reach: 1.8 });
    b.state = 'mark'; b.bench6 = true;
  }
  // The twins as the Throne Room draws them; Fenrir a great black wolf; Aura's other beasts in this game's own bodies;
  // Pinison the figure of her look.
  model(p) {
    if (p.preset) return presetModel(p.preset, { seed: 'tomb_' + p.preset });
    if (p.beast?.look) return dragonModel(p.beast.look, { scale: p.beast.scale });
    if (p.beast) return quadruped(p.beast.type, { variant: p.beast.variant, scale: p.beast.scale });
    return super.model(p);
  }
  // The twins passing each other on the floor, and Fenrir meeting the dryad.
  aside(P, a, b, pa, pb, now) {
    const key = [pa.id, pb.id].sort().join('+');
    if (key !== 'aura+mare' && key !== 'fenrir+pinison') return false;
    if (!a.path && !b.path) return false;
    if (now - (this.bows.get(key) ?? -1e9) < 2 * HOUR) return true;
    this.bows.set(key, now);
    const [x, y] = key === 'aura+mare' ? [this.ent('aura'), this.ent('mare')] : [this.ent('fenrir'), this.ent('pinison')];
    if (key === 'fenrir+pinison') {
      y.pause = 2; playAction(y.model, 'bow', 1.2);
      this.overheard(P, x, y, 'Fenrir puts his nose into Pinison\'s leaves and breathes in. She goes perfectly still, like a tree, until he loses interest.');
      return true;
    }
    const said = ['"Mare! Stand up straight. You\'re a Guardian." "S-sorry, sister."', '"Have you fed the trees?" "You don\'t feed trees, sister." "Then what do you do all day?"', '"Race you to the tree!" Aura is gone before Mare can say no.'];
    y.pause = 1.2;
    this.overheard(P, x, y, `Aura and Mare pass on the path. ${said[dayOf(now) % said.length]}`);
    return true;
  }
  closingTime() {
    const g = this.g, aura = !!this.lay.aura;
    this.v.say(aura ? 'Aura Bella Fiora' : 'Mare Bello Fiore', `${aura ? 'Aura drops onto the path in front of you. "Bedtime! For the floor, I mean. Even the beasts. Out you go, guest."' : 'Mare finds you, holding his staff in both hands. "U-um. It\'s night now. Guests have to go. S-sorry."'}\n\nThe Gate on the arena sand is waiting.`,
      [{ label: 'Step through the Gate', fn: () => g.warp('gate', () => g.leaveTomb('back')) }]);
  }

  // ------------------------------------------------------------------ talking
  use(e) {
    if (e.bench6) return this.bench();
    if (e.sixth) return this.talk(e.sixth, e);
  }
  // What only the Sixth Floor's people offer: Aura's round of the floor and her beasts, Mare's hill, Pinison's apples.
  extras(id, e, w, opts, back) {
    const S = this.S, N = NZ.naz(S), day = dayOf(S.t);
    if (id === 'aura' && !this.toured && !w?.meeting && w?.kind !== 'sleep') opts.push({ label: 'Would you show me the floor?', fn: () => this.startRound(e) });
    if (id === 'aura') opts.push({ label: 'Ask about her beasts', fn: back(BEASTS) });
    if (id === 'mare') opts.push({ label: 'Ask how the Tomb was hidden', fn: back(HILL) });
    if (id === 'pinison') opts.push({ label: 'Ask for an apple', off: N.apple6 === day, fn: () => this.menu(id, e, this.apple()) });
  }
  // Pinison gives you one apple a day.
  apple() {
    const S = this.S, N = NZ.naz(S), day = dayOf(S.t);
    if (day < PINISON_DAY) return '';
    if (N.apple6 === day) return '"Only one a day," she says, apologetically. "Or the trees notice."';
    N.apple6 = day;
    CH.invAdd(S.inv, APPLE, 1);
    return `She looks along the nearest branch, and then the next, and picks one with great care. "This one. It\'s ready." She puts it in your hands as if it might break.\n\n(You received: ${ITEMS[APPLE].name}.)`;
  }
  // Aura shows you round: she walks ahead from place to place, waits for you at each, and says what it is.
  startRound(e) {
    this.toured = true;
    e.tour = ROUND.map((x) => [...x]);
    this.v.say('Aura Bella Fiora', '"Sure! Keep up, okay? And stay on the path." She sets off at a trot, and keeps looking back to see if you are still there.');
  }
  tourDone() { this.g.journal('Aura Bella Fiora showed you round the Sixth Floor of the Great Tomb of Nazarick.'); }
  bench() {
    const g = this.g, S = this.S;
    this.v.say('The Amphitheatre', 'You sit on the bench at the edge of the sand. Thousands of golems look down at you from the stands, and none of them moves.', [
      // (a co-op world: the clock never jumps, so there is no waiting the hour away)
      ...(S.coop ? [] : [{ label: 'Wait an hour', fn: () => { g.advanceTime(HOUR); this.refresh(true); g.ui.toast(`An hour goes by. It is ${fmtClock(S.t)}.`, 3000); } }]),
      { label: 'Get up', fn: () => null },
    ]);
  }

  // ------------------------------------------------------------------ arriving, and leaving
  welcome() {
    const S = this.S, N = NZ.naz(S), first = !N.sixthSeen;
    N.sixthSeen = true;
    if (first) this.g.journal(`You ${this.v.forced ? 'came' : 'were taken'} down to the Sixth Floor of the Great Tomb of Nazarick: a jungle under a sky, with an Amphitheatre in it and a tree the size of a tower.`, true);
    const aura = this.lay.aura, hostile = this.v.hostile;
    const who = aura ? (aura.place === 'arena' ? `On the far side of the sand a dark-elf girl looks round from the beast she is training${hostile ? '' : ', and waves'}.` : 'Somewhere out in the jungle, a wolf howls once, and stops.') : '';
    if (hostile) return `The Gate lets you out onto sand, in the middle of a great Amphitheatre of marble: tier upon tier of seats rising round you, nearly every one of them filled by a golem that does not move. Above it all there is a sky, ${isDaylight(hourOf(this.g.S.t)) ? 'blue' : isNight(hourOf(this.g.S.t)) ? 'black, full of stars' : 'half dark'} and enormous, somehow, under the earth. Beyond the gate in the east wall a path runs into a jungle, and far off above the trees stands one tree taller than all of them.\n\n${who}\n\n${this.v.hostileNote()}`;
    return `The Gate lets you out onto sand, in the middle of a great Amphitheatre of marble: tier upon tier of seats rising round you, nearly every one of them filled by a golem that does not move. Above it all there is a sky, ${isDaylight(hourOf(this.g.S.t)) ? 'blue' : isNight(hourOf(this.g.S.t)) ? 'black, full of stars' : 'half dark'} and enormous, somehow, under the earth. Beyond the gate in the east wall a path runs into a jungle, and far off above the trees stands one tree taller than all of them.\n\n${who}\n\n(You may go anywhere on this floor. Speak to anyone. The Gate on the sand takes you back to the Ninth Floor or out of the Tomb; the floor closes to guests at ten at night.)`;
  }
  afterword() {
    return this.v.say('Back', 'The Gate lets you out where you stood. For a while the sky outside looks wrong to you: too small, somehow.');
  }
}
export { SF };
