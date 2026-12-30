// Inside the Great Tomb of Nazarick (world/tomb.js): what happens to you there, in the place itself. You are only
// ever brought in, three ways:
//
//  - 'prison': the Tomb's enemy, taken alive by its watch (rpg/nazarick.js caught). You wake in a cell of the Ice
//    Prison on the Fifth Floor. Neuronist Painkill sits on her stool outside the bars and asks who sent you: talk,
//    or say nothing. Days pass. Then Lupusregina opens the bars and takes you the same way up as a captive, to be
//    judged at the foot of the throne; the master takes the visit out of your head there ([Control Amnesia]), and
//    you wake outside Carne Village.
//  - 'captive': taken alive by the watch when the master wants to see you. You wake in the same cell, Lupusregina
//    outside it; she opens the bars and you follow her across the Glacier to the way up, then up the Hall of Statues
//    to the Throne Room, and walk the carpet to the throne yourself.
//  - 'summons': sent for (NZ.summonsDue). Lupusregina opens a Gate where you stand, and it brings you out in the Hall
//    of Statues near the Throne Room's doors.
//  - 'raid' and 'raidwatch': the night the workers go in (sim/director.js workers_raid): down the stair with them, or
//    into the guild's box over the Amphitheatre to watch, as the Tomb's servant (game/raid.js).
//  - 'guest': let in by day as the Tomb's guest (asked of Lupusregina by an Agent or higher, or by one who wears the
//    Ring of Ainz Ooal Gown: rpg/nazarick.js guestWhy). A Gate brings you out on the Ninth Floor, where the household
//    keeps its day around you (game/ninth.js), and the Gate over the gold ring takes you back. A guest the Tomb trusts
//    can be taken down from there to the Sixth Floor (game/sixth.js), and come back up the same way; and to the
//    Tomb's other floors (game/floor.js), as far as their standing allows: the Gate that stands on each takes them
//    back, and the arches at the ends of its stairs take them on to the next floor.
//
// While Lupusregina leads you across the Glacier, a second arch at its north end is open too: step into it and you
// come out on the Fourth Floor, by the Underground Lake, where Gargantua stands in the water. The arch behind you
// there brings you back to her.
//
// The audience is held where you stand at the foot of the dais, in front of the Guardians: what you say is
// rpg/nazarick.js answerAudience. Then a Gate opens on the carpet behind you, and it takes you out: back where you
// were if you were sent for, outside the Tomb's grass if you were carried in. Nothing of the Tomb is saved: a game
// is never saved inside it (Game.save refuses), so leaving the game there takes you back to before it.
import { THREE } from '../render/renderer.js';
import { presetModel } from '../render/models.js';
import { SPOTS, TOMB } from '../world/tomb.js';
import { throneScene, FOOT } from './thronescene.js';
import { PLACES } from '../world/geo.js';
import { RACES } from '../data/races.js';
import { ITEMS } from '../data/items.js';
import { HOUR } from '../sim/time.js';
import { cocytusOnSnow, gargantuaInLake } from '../data/named_days.js';
import * as NZ from '../rpg/nazarick.js';
import * as CH from '../rpg/character.js';
import { moveBody } from './physics.js';
import { NinthFloor, SIXTH_RANK } from './ninth.js';
import { SixthFloor } from './sixth.js';
import { TombFloor, FLOOR_DEFS, FLOOR_ORDER, TRAP_FLOORS, mayVisit, needs, mayEnterThrone, THRONE_RANK } from './floor.js';
import { WorkersRaid } from './raid.js';
import { unitFromMonster } from '../rpg/combat.js';
import * as CV from './convo.js';
import { EVENT_BY_ID } from '../sim/director.js';
import * as INV from '../rpg/invasion.js';
import * as MIND from './mindcontrol.js';
import * as MIS from './tombmission.js';
import { lookOf } from './household.js';

const C = (v) => (Number.isInteger(v) ? v + 0.5 : v); // a spot on a block stands in its middle
const BASE = TOMB.base;

// A Gate: an oval of perfect darkness standing on its end, a faint violet edge round it. oneSided: seen only from in
// front (the dark standing in an arch, which the camera can come round behind when you step out of it).
export function gateModel(oneSided = false) {
  const root = new THREE.Group(), body = new THREE.Group(), side = oneSided ? THREE.FrontSide : THREE.DoubleSide;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({ color: 0x050308, side }));
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.08, 40), new THREE.MeshBasicMaterial({ color: 0x6a3aa8, side, transparent: true, opacity: 0.85 }));
  body.add(disc, rim);
  body.scale.set(0.95, 1.45, 1);
  body.position.y = 1.5;
  root.add(body);
  root.userData.gate = body;
  return root;
}

// The floors a Gate, the Pleiad on watch or the Ring can send you to, the Sixth among them (game/sixth.js, a floor of its own
// kind): in order, what each is called, whether it is open to you, and who it is for if not.
export const GATE_FLOORS = FLOOR_ORDER.flatMap((id) => (id === 'f7' ? ['sixth', id] : [id]));
export const floorTitle = (id) => (id === 'sixth' ? 'The Sixth Floor' : FLOOR_DEFS[id].title);
export const floorOpen = (S, id) => (id === 'sixth' ? NZ.ringBearer(S) || INV.forcedIn(S) || NZ.naz(S).rank >= SIXTH_RANK : mayVisit(S, id));
const floorFor = (id) => (id === 'sixth' ? `a ${NZ.RANKS[SIXTH_RANK].name} or higher, or one who wears the Ring of Ainz Ooal Gown` : needs(id));

// What the Guardians and the others say to you after the audience, if you go up and speak to them.
const LINES = {
  cocytus: ['Cocytus', 'Frost spreads across the marble from the feet of the insect warrior. His mandibles click. "THE MASTER. HAS SPOKEN. YOU. WILL. GO."'],
  demiurge: ['Demiurge', 'Demiurge adjusts his spectacles and smiles very pleasantly. "Do enjoy the rest of your stay in this world. I am quite sure Ainz-sama has already foreseen everything you will do next." Behind him, his tail of silver plates sways once.'],
  aura: ['Aura Bella Fiora', 'The dark-elf girl looks you up and down, hands on her hips. "Huh. You don\'t look like much. Don\'t do anything stupid out there, okay? I\'d have to come and find you, and I\'m really good at finding things."'],
  mare: ['Mare Bello Fiore', 'The other dark-elf child clutches a staff taller than he is and will not look at you. "U-um... p-please don\'t make Ainz-sama angry. P-please."'],
  shalltear: ['Shalltear Bloodfallen', 'Shalltear smiles at you over her parasol. "If Ainz-sama should ever tire of you, de arinsu, do remember my name. I would so like to have you to myself for an evening."'],
  albedo: ['Albedo', 'Albedo\'s smile does not reach her eyes. "The audience is over. The Gate is behind you. Use it."'],
  lupus: ['Lupusregina Beta', '"Bye-bye! Try not to die out there, okay? It\'d be a waste of a perfectly good audience."'],
  ainz: ['Ainz Ooal Gown', 'The red lights in the skull turn to you, and away again. He is already thinking about something else.'],
  knight: ['Death Knight', 'The thing in the alcove is a knight of black iron, taller than any man, a flamberge as long as you are in its fist. It turns its head to follow you, and does nothing else.'],
  lich: ['Elder Lich', 'A robed skeleton with an old staff, standing in the alcove. Its eyes follow you. Its jaw opens a little, as if to say something, and closes again.'],
  cocytus5: ['Cocytus', 'The insect warrior does not look at you. Frost spreads across the snow from his feet. "...GO. WITH. THE MAID."'],
  victim: ['Victim', 'Victim drifts a hand\'s breadth above the marble: a pink thing like an unborn child, a halo of light over its head, little wings folded at its back and a long cord trailing from its belly to a branching tangle behind it. It speaks to you in a language like nothing you have heard. "Ol sonf vorsg..."\n\n"Victim, Guardian of the Eighth Floor, bids you welcome," says Demiurge without turning his head, "and hopes you will be of use to Ainz-sama. It is very sincere."'],
  pandora: ['Pandora\'s Actor', 'The figure in the uniform of dull yellow-brown clicks his heels together and throws you a salute that ends in a flourish of the gloved hand. His face is smooth and round as an egg, with three dark holes in it for eyes and a mouth. "Pandora\'s Actor, Guardian of the Treasury, at your service! Created by the Supreme One himself!" He sweeps his cap across his chest. "Wenn es meines Gottes Wille!"\n\nOn the throne, very quietly, the skeleton puts one bony hand over its face.'],
  gargantua: ['Gargantua', 'Gargantua stands in the lake with the dark water about its knees: a golem of grey stone thirty metres tall, its head lost in the shadows under the roof of the cavern. It is the Guardian of the Fourth Floor, and the only Guardian that does not think. It has no will of its own and nothing to say to you. It is a weapon for breaking walls, kept here until the Tomb has walls it wants broken.\n\nThe lanterns along the shore make little lights on the water. Nothing else moves.'],
};
const BEFORE = { // and before it, while the master has not spoken
  cocytus: 'Cocytus does not move. The cold coming off him makes your eyes water.', demiurge: 'Demiurge looks at you, smiling, with eyes like cut jewels, and says nothing at all.',
  aura: 'Aura puts a finger to her lips and points at the throne.', mare: 'Mare shrinks away from you behind his staff.', shalltear: 'Shalltear hides a smile behind her parasol.',
  albedo: 'Albedo watches you come up the carpet. Her hand rests on the haft of an axe you did not see her holding.',
  victim: 'Victim hangs in the air without a sound, a little above the floor. Its eyes, if they are eyes, never leave you.',
  pandora: 'The one in the uniform bows to you, very deep, with a flourish of his cap, and says nothing at all. On the throne, someone sighs.',
};

export class TombVisit {
  constructor(g, why) {
    this.g = g; this.why = why; this.ents = []; this.stage = null; this.heard = false; this.gate = null; this.out = null;
    this.party = true; // your companions go with you (entities.js syncCompanions, followUnder)
  }
  get S() { return this.g.S; }
  // One of the Tomb's own who is in your party (on a piece of work, or with their mind taken), when a scene has them
  // standing there already: there are not two of them.
  standsFor(id, c) { const who = c.mission?.id || c.thrall?.tomb || id; return this.ents.some((e) => e.figure === who); }

  // ------------------------------------------------------------------ people and things in the Tomb
  put(preset, at, o = {}) {
    const g = this.g, model = o.model || presetModel(preset, { seed: 'tomb_' + preset });
    // (a spot that names no height is on the floor: the Gates of the deep floors were once put at no height at all, and never drawn)
    const e = g.entities.makeEnt('scene', model, C(at.x), (at.y ?? BASE + 1) + (o.dy || 0), C(at.z), {
      yaw: at.yaw ?? 0, name: o.name || preset, talkable: !!o.talk, reach: o.reach || 3.2,
      tomb: o.talk ? { id: o.id || preset, label: o.talk } : null, update: (e, dt) => this.tick(e, dt),
    });
    e.figure = preset; e.state = o.state || 'idle'; e.tid = o.id || preset; e.watch = !!o.watch; e.baseYaw = at.yaw ?? 0;
    this.ents.push(e);
    return e;
  }
  find(id) { return this.ents.find((e) => e.tid === id); }
  drop(id) { const e = this.find(id); if (e) { this.g.entities.remove(e); this.ents = this.ents.filter((x) => x !== e); } }
  clear() {
    for (const f of Object.values(this.floors || {})) f.giveRingBack?.(true); // Pandora's Actor never keeps the Ring once you have gone
    for (const e of this.ents) this.g.entities.remove(e); this.ents = []; this.gate = null;
  }
  // the people of the Tomb on each floor, as you come to it
  fifthFloor(withNeuronist) {
    if (withNeuronist) this.put('neuronist', SPOTS.neuronist, { talk: 'Speak to Neuronist Painkill', id: 'neuronist', name: 'Neuronist Painkill', state: 'sit', reach: 4.4 });
    else this.put('lupusregina', SPOTS.outside, { talk: 'Speak to Lupusregina Beta', id: 'lupus', name: 'Lupusregina Beta', reach: 4.4 });
    // the Guardian of the floor stands on the snow when his day has him there (data/named_days.js), and not otherwise
    if (cocytusOnSnow(this.S.t, this.S.arcsDone)) this.put('cocytus', SPOTS.cocytus, { talk: 'Look at Cocytus', id: 'cocytus5', name: 'Cocytus' });
  }
  tenthFloor() {
    for (const [i, s] of SPOTS.knights.entries()) this.put('death_knight', s, { talk: 'Look at the Death Knight', id: 'knight' + i, name: 'Death Knight', watch: true });
    for (const [i, s] of SPOTS.liches.entries()) this.put('elder_lich', s, { talk: 'Look at the Elder Lich', id: 'lich' + i, name: 'Elder Lich', watch: true });
    this.put('ainz', SPOTS.ainz, { talk: 'Speak to Ainz Ooal Gown', id: 'ainz', name: 'Ainz Ooal Gown', state: 'sit', dy: 1.47, reach: 5 });
    this.put('albedo', SPOTS.albedo, { talk: 'Speak to Albedo', id: 'albedo', name: 'Albedo', reach: 3.6 });
    // a Guardian you killed is not at the throne until the master has raised them (rpg/nazarick.js fallen)
    for (const s of SPOTS.guardians) if (!NZ.isFallen(this.S, s.who, this.S.t)) this.put(s.who, s, { talk: `Speak to ${LINES[s.who][0]}`, id: s.who, name: LINES[s.who][0] });
    NZ.meetFolk(this.S, ['albedo', ...SPOTS.guardians.map((s) => s.who)]); // you have stood before them all (data/nazarick_folk.js)
  }
  openGate(at, label, yaw = 0) {
    if (this.gate) this.drop('gate');
    this.gate = this.put(null, { ...at, yaw }, { model: gateModel(), talk: label, id: 'gate', name: 'the Gate', reach: 3.4 });
    this.gate.state = 'gate';
    this.g.sfx?.('cast');
    return this.gate;
  }

  // ------------------------------------------------------------------ talk, standing where you are
  // A conversation in the Tomb: the game stops while it is on screen, and goes on in the Tomb when it closes
  // (unless one of the choices takes you somewhere else).
  say(title, text, opts = [{ label: 'Continue' }]) {
    const g = this.g;
    g.mode = 'scene';
    g.input?.clearMove?.();
    g.ui.openScene({ title, text, opts: opts.map((o) => ({ ...o, fn: () => {
      g.ui.closeScene(); if (g.mode === 'scene') g.mode = 'explore';
      if (this.hint) { g.ui.toast(this.hint, 5000); this.hint = null; }
      o.fn?.();
    } })) });
  }

  // ------------------------------------------------------------------ arriving
  start() {
    const g = this.g, S = this.S, first = this.why === 'summons' ? null : (this.firstWords || '');
    if (this.why === 'guest') return this.guest();
    if (this.why === 'raid' || this.why === 'raidwatch') { this.raid = new WorkersRaid(this); return this.raid.start(); }
    if (this.why === 'summons') {
      this.tenthFloor();
      this.put('lupusregina', { x: SPOTS.summoned.x - 1.6, y: BASE + 1, z: SPOTS.summoned.z - 1.2, yaw: Math.PI }, { talk: 'Speak to Lupusregina Beta', id: 'lupus', name: 'Lupusregina Beta' });
      this.stage = 'hall';
      this.lead([{ x: 95.2, z: 66.2 }]);
      return this.say('The Great Tomb of Nazarick', 'You come out of the dark into light, onto a red carpet in a hall of white marble and gold. Statues stand in alcoves down both walls; nearer the end, two knights of black iron taller than any man stand in theirs, and their heads turn to watch you.\n\nAt the end of the hall stand doors taller than a house, open.\n\n"This way!" Lupusregina skips ahead up the carpet. "Don\'t touch anything. Some of it bites."');
    }
    this.fifthFloor(this.why === 'prison');
    this.stage = 'cell';
    if (this.why === 'prison') {
      this.hint = 'Go up to the bars to speak to her.';
      return this.say('The Ice Prison', `${first ? first + '\n\n' : ''}You wake on a floor of ice, in a cell of ice, behind iron bars furred with frost. The cold is so deep it has stopped hurting. Through the bars you can see a white plain under a white sky, somehow, a long way underground${this.find('cocytus5') ? ', and far off a great insect shape of pale blue ice standing perfectly still' : ''}.\n\nSomething is sitting on a stool outside your cell: a swollen, rubbery shape squeezed into black leather, with the pale head of an octopus. It holds a little notebook and a pencil. It is waiting for you to come to the bars.`);
    }
    this.hint = 'Go up to the bars to speak to her.';
    return this.say('Taken', `${first ? first + '\n\n' : ''}You wake on cold ice, in a cell of ice, behind iron bars. Somewhere a long way off, someone is screaming, and someone else is humming a tune. Through the bars: a white plain under a white sky, a long way underground.\n\nA maid with red braids is crouching outside the bars, chin in her hands, watching you.`);
  }

  // The Ninth Floor, as a guest: its people about their day, and a Gate over the gold ring to go home by. Come in by
  // the mausoleum's doors on the grassland instead (via 'surface', Game.tombDoor), and you walk down the stair onto
  // the First Floor, if that floor is open to you; if not, a maid at the foot of the stair takes you up by Gate.
  // By the Ring of Ainz Ooal Gown (via 'ring', Game.guildRingTeleport): onto the floor it was asked for (this.dest).
  // The Tomb's enemy (NZ.intruder) gets in by either way, and is met by its defenders wherever it arrives (alarm).
  guest() {
    this.stage = 'ninth';
    this.ninth = new NinthFloor(this);
    // forced in, down the stair from the mausoleum (Game.tombDoor, rpg/invasion.js): the Tomb's enemy from the top step
    this.forced = this.via === 'force';
    this.hostile = this.forced || NZ.intruder(this.S);
    if (this.hostile) { const N = NZ.naz(this.S); N.intrusions = (N.intrusions || 0) + 1; N.heat = Math.min(100, (N.heat || 0) + 10); }
    if (this.forced) return this.toFloor('f1', 'surface');
    if (this.via === 'surface' && mayVisit(this.S, 'f1')) return this.toFloor('f1', 'surface');
    if (this.via === 'ring' && this.dest === 'sixth') return this.toSixth('ring');
    if (this.via === 'ring' && this.dest && this.dest !== 'ninth' && FLOOR_DEFS[this.dest]) return this.toFloor(this.dest, 'ring');
    this.ninth.spawn();
    this.openGate(SPOTS.ninthRing, 'Step into the Gate (leave the Tomb)', 0);
    if (this.hostile) return this.alarm(this.via === 'ring' ? 'The ring sets you down on the Ninth Floor, on a carpet of red and gold between walls of white marble.' : 'You come down the stair into a hall of grey stone, and through a Gate that opens for the ring onto the Ninth Floor.');
    if (this.via === 'ring') return this.say('The Ninth Floor', `The ring's magic lets go of you on the Ninth Floor, among the gold and the marble.\n\n${this.ninth.welcome()}`);
    const pre = this.via === 'surface' ? `You go down a broad stair from the mausoleum, a long way, into a hall of grey stone. At the foot of it a maid of the Tomb is waiting for you, hands folded. "Guests of your standing are received on the Ninth Floor," she says, and the air beside her folds into a Gate.\n\n(The catacombs are for ${needs('f1')}.)\n\n` : '';
    return this.say('The Ninth Floor', pre + this.ninth.welcome());
  }
  // Down to the Sixth Floor, and back up: the people of the floor you leave go back to their days (nobody is simulated
  // there while you are away), and the floor you come to fills with whoever its day puts there.
  toSixth(how = 'maid') {
    const g = this.g, I = SPOTS.sixthIn;
    this.ninth?.despawn(); this.floor?.despawn(); this.floor = null;
    this.clear();
    this.stage = 'sixth';
    this.sixth ||= new SixthFloor(this);
    g.placePlayer({ x: I.x, y: I.y, z: I.z }, I.yaw);
    g.camera.yaw = -I.yaw;
    this.sixth.spawn();
    this.openGate(SPOTS.sixthGate, 'Step into the Gate', Math.PI / 2);
    if (this.hostile && !this.forced && how !== 'maid') return this.alarm(`${how === 'ring' ? 'The ring sets you down' : 'You come out'} on the Sixth Floor, on the sand of a great Amphitheatre.`);
    return this.say('The Sixth Floor', this.sixth.welcome());
  }
  toNinth(how = 'gate') {
    const g = this.g, I = SPOTS.ninthIn;
    this.sixth?.despawn(); this.floor?.despawn(); this.floor = null;
    this.clear();
    this.stage = 'ninth';
    g.placePlayer({ x: I.x, y: I.y, z: I.z }, I.yaw);
    this.ninth.spawn();
    this.openGate(SPOTS.ninthRing, 'Step into the Gate (leave the Tomb)', 0);
    if (this.hostile && !this.forced) return this.alarm('The ring sets you down on the Ninth Floor, among the gold and the marble.');
    if (this.forced && !this.ninthSeenNow) { this.ninthSeenNow = true; return this.say('The Ninth Floor', this.ninth.welcome()); }
    g.ui.toast(how === 'ring' ? 'The ring sets you down on the Ninth Floor, among the gold and the marble.' : 'The Gate lets you out on the Ninth Floor again, among the gold and the marble.', 4000);
  }
  // The ring, used inside: on to another floor (Game.guildRingTeleport). Returns why not, or null.
  ringTo(dest) {
    if (dest === this.stage) return 'You are there already.';
    if (dest === 'ninth') { this.ninth ||= new NinthFloor(this); this.toNinth('ring'); return null; }
    if (dest === 'sixth' && floorOpen(this.S, dest)) { this.toSixth('ring'); return null; }
    if (!FLOOR_DEFS[dest] || !mayVisit(this.S, dest)) return `${FLOOR_DEFS[dest]?.name || 'That place'} is not open to you.`;
    this.toFloor(dest, 'ring');
    return null;
  }

  // To one of the Tomb's other floors (game/floor.js): by the Gate (how 'gate'), or by its stair from the floor
  // above ('up': you come out at the top of this floor's stair) or below ('down').
  // how may also be 'surface' (down the stair from the mausoleum: the First Floor's stair hall), or a spot
  // { x, z, yaw, drop } (a teleport trap's: no welcome, the trap has said what happened).
  toFloor(id, how = 'gate') {
    const g = this.g, d = FLOOR_DEFS[id], I = typeof how === 'object' ? how : how === 'up' || how === 'surface' ? d.fromUp : how === 'down' ? d.fromDown : d.in;
    this.ninth?.despawn(); this.sixth?.despawn(); this.floor?.despawn();
    this.clear();
    this.stage = id;
    this.floors ||= {};
    this.floor = this.floors[id] ||= new TombFloor(this, d);
    g.placePlayer({ x: I.x, y: BASE + 1, z: I.z }, I.yaw ?? 0);
    g.camera.yaw = (I.yaw ?? 0) + Math.PI;
    this.floor.spawn();
    this.openGate(d.gate, 'Step into the Gate', Math.PI / 2);
    for (const a of d.arches) this.floorArch(a);
    this.archNear = null;
    const N = NZ.naz(this.S);
    if (this.forced && how === 'surface') return this.say(d.title, `The black doors of the mausoleum give way before you, and stay open behind you. A broad stair goes down from them into the dark, a long way, and at the foot of it, out of the dark of an arch of black stone, you come into the catacombs. Somewhere far below, a bell begins to toll.\n\n${this.floor.welcome()}`);
    if (this.forced) return typeof how === 'object' ? g.ui.toast(`Somewhere in the old passages of ${d.name}.`, 3500) : (how === 'gate' || !N.floorsSeen?.[id]) ? this.say(d.title, this.floor.welcome()) : g.ui.toast(`You come out on ${d.name}.`, 3500);
    if (this.hostile && id === 'treasury') return this.floor.watchMeets(how === 'ring' ? `The ring sets you down in ${d.name}.` : `You come out in ${d.name}.`); // its watch, not the bell (game/treasury.js)
    if (this.hostile) return this.alarm(how === 'surface' ? 'The black doors of the mausoleum open for the ring, and shut behind you. A broad stair goes down from them into the dark, a long way, and at the foot of it you come out into the catacombs of the First Floor.'
      : how === 'ring' ? `The ring sets you down on ${d.name}.` : `You come out on ${d.name}.`);
    if (how === 'ring') return this.say(d.title, `The ring's magic lets go of you on ${d.name}.\n\n${this.floor.welcome()}`);
    if (how === 'surface') return this.say(d.title, `The black doors of the mausoleum open at your touch, and shut behind you. A broad stair goes down from them into the dark, a long way, and at the foot of it, out of the dark of an arch of black stone, you come into the catacombs.\n\n${this.floor.welcome()}`);
    if (typeof how === 'object') { if (!N.floorsSeen?.[id]) this.floor.welcome(); return g.ui.toast(`Somewhere in the old passages of ${d.name}.`, 3500); }
    if (how === 'gate' || !N.floorsSeen?.[id]) return this.say(d.title, this.floor.welcome());
    g.ui.toast(`The dark lets you out on ${d.name}.`, 3500);
  }
  // the dark standing in an arch at the end of a stair: it fills the arch, facing out into the room
  floorArch(a) {
    const north = a.wall === 'N', e = this.put(null, { x: a.at.x, y: BASE + 1, z: a.at.z + (north ? 0.55 : 0.45), yaw: north ? 0 : Math.PI },
      { model: gateModel(true), talk: `Walk into the arch (${this.archWhere(a)})`, id: `arch_${a.id}`, name: 'the arch', reach: 3.4 });
    e.state = 'arch'; e.arch = a;
  }
  archWhere(a) {
    if (a.to === 'surface') return 'up the stair to the surface';
    if (Array.isArray(a.to)) return a.to.map((t) => FLOOR_DEFS[t].name).join(' or ');
    return `${FLOOR_DEFS[a.to].n < FLOOR_DEFS[this.stage].n ? 'up' : 'down'} to ${FLOOR_DEFS[a.to].name}`;
  }
  // Walking into an arch: on to the next floor if it is open to you; the Fourth Floor's goes both ways.
  useArch(a) {
    const S = this.S, here = FLOOR_DEFS[this.stage];
    if (a.to === 'surface') return this.say('The stair up', 'The dark in the arch gives way to a broad stair climbing north, a long way, to a pair of black doors. They open as you come up to them, onto the inside of the mausoleum and the grassland beyond.', [
      { label: 'Go up and out of the Tomb', fn: () => { this.outBy = 'surface'; this.g.leaveTomb('surface'); } },
      { label: 'Stay in the catacombs', fn: () => this.stepBack(a) },
    ]);
    const go = (to) => (mayVisit(S, to) ? this.toFloor(to, FLOOR_DEFS[to].n > here.n ? 'up' : 'down') : this.refuseArch(a, to));
    if (Array.isArray(a.to)) return this.say('The arch', 'The stair behind the arch goes both ways.', [...a.to.map((t) => ({ label: `${FLOOR_DEFS[t].n < here.n ? 'Up' : 'Down'} to ${FLOOR_DEFS[t].name}`, fn: () => go(t) })), { label: 'Stay here', fn: () => this.stepBack(a) }]);
    return go(a.to);
  }
  refuseArch(a, to) {
    this.stepBack(a);
    this.say('The arch', `The dark in the arch is as hard as stone to you: ${FLOOR_DEFS[to].name} is not open to you.\n\n(It is for ${needs(to)}. The Gate on this floor still takes you back up, to another floor, or out of the Tomb.)`, [
      { label: 'Go back to the Gate', fn: () => this.toGate() },
      { label: 'Stay here', fn: () => null },
    ]);
  }
  // Beside the Gate of the floor you are on, and asked where to: from an arch that will not open, or by the menu's "Climb out"
  // (Game.climbOut). False where there is no Gate to go to (a prisoner, the raid, the audience).
  toGate() {
    if (this.why !== 'guest' || this.raid || !this.gate) return false;
    const P = this.gate.body.pos, x = Math.floor(P.x), z = Math.floor(P.z), W = this.g.world;
    const [dx, dz] = [[-2, 0], [0, 2], [2, 0], [0, -2], [-1, 1], [1, 1], [-1, -1], [1, -1]].find(([a, b]) => [0, 1].every((h) => !W.isSolid(x + a, BASE + 1 + h, z + b)) && W.isSolid(x + a, BASE, z + b)) || [0, 0];
    this.g.placePlayer({ x: x + dx, y: BASE + 1, z: z + dz }, Math.atan2(-dx, -dz));
    this.gateUsed();
    return true;
  }
  stepBack(a) {
    const g = this.g, north = a.wall === 'N';
    g.placePlayer({ x: a.at.x, y: BASE + 1, z: a.at.z + (north ? 3 : -2) }, north ? 0 : Math.PI);
  }
  // The floors the Pleiad on watch (or the Gate) can send you to, and which of them are open to you.
  floorDirectory(title, pre = '') {
    const S = this.S, opts = GATE_FLOORS.filter((id) => id !== this.stage).map((id) => ({ label: `${floorTitle(id)}${floorOpen(S, id) ? '' : ' (not open to you)'}`, off: !floorOpen(S, id), fn: () => this.g.warp('gate', () => (id === 'sixth' ? this.toSixth('gate') : this.toFloor(id))) }));
    const shut = GATE_FLOORS.filter((id) => !floorOpen(S, id));
    this.say(title, `${pre}${shut.length ? `\n\n(Not open to you: ${shut.map((id) => `${floorTitle(id).replace(/^The/, 'the')}, for ${floorFor(id)}`).join('; ')}.)` : ''}`, [...opts, { label: 'Not now', fn: () => null }]);
  }
  // Each half second or so on one of those floors: its people, its arches, and on the Tenth Floor, the doors.
  floorCheck(P) {
    const g = this.g;
    for (const a of this.floor.D.arches) {
      const inside = Math.abs(P.x - (a.at.x + 0.5)) < 2.4 && (a.wall === 'N' ? P.z < a.at.z + 0.95 : P.z > a.at.z + 0.05);
      if (inside && this.archNear !== a.id) { this.archNear = a.id; return this.useArch(a); }
      if (!inside && this.archNear === a.id) this.archNear = null;
    }
    if (TRAP_FLOORS.includes(this.stage) && this.floor.traps(P)) return;
    if (this.stage === 'treasury' && this.floor.treasuryCheck(P)) return;
    if (this.stage === 'f10' && P.z < 66.2 && P.x > 93 && P.x < 100 && !mayEnterThrone(this.S) && !(this.hostile && this.floor.doorsClear())) {
      g.placePlayer({ x: 96, y: BASE + 1, z: 69 }, 0);
      // the Tomb's enemy gets past the Death Knights at the doors only by talking them round, cowing them, or killing them
      if (this.hostile) return this.floor.doorKnights();
      return this.say('The doors of the Throne Room', `The Death Knights' swords come down across the doorway together, and stop a hand's breadth from you. The doors of the Throne Room are not opened to guests of your standing.\n\n(They open to one who wears the Ring of Ainz Ooal Gown, or to the Tomb's ${NZ.RANKS[THRONE_RANK].name}.)`);
    }
    if (this.stage === 'f10' && this.floor.throneCheck(P)) return;
    return this.floor.check();
  }

  // ------------------------------------------------------------------ a frame
  tick(e, dt) {
    const g = this.g, P = g.player.body.pos;
    if (e.state === 'arch') { const b = e.model.userData.gate; if (b) { const t = performance.now() / 1000; b.scale.set(1.25 + Math.sin(t * 2.1) * 0.03, 1.6 + Math.sin(t * 1.7) * 0.04, 1); } return; }
    if (e.state === 'gate') { const b = e.model.userData.gate; if (b) { const t = performance.now() / 1000; b.scale.set(0.95 + Math.sin(t * 2.1) * 0.03, 1.45 + Math.sin(t * 1.7) * 0.04, 1); } e.yaw = Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z); return; }
    // the undead in the alcoves turn to watch you go by
    if (e.watch) {
      const d = Math.hypot(P.x - e.body.pos.x, P.z - e.body.pos.z), want = d < 9 ? Math.atan2(P.x - e.body.pos.x, P.z - e.body.pos.z) : e.baseYaw;
      let dy = want - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      e.yaw += dy * Math.min(1, dt * 2.5);
    }
    if (e.path) this.walk(e, dt);
  }
  // Lupusregina leads the way: along her points, waiting whenever you fall behind.
  lead(path) { const e = this.find('lupus'); if (e) { e.path = path.map((q) => ({ ...q })); e.state = 'walk'; } }
  walk(e, dt) {
    const g = this.g, P = g.player.body.pos, q = e.path[0], p = e.body.pos;
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d < 0.35) { e.path.shift(); if (!e.path.length) { e.path = null; e.state = 'idle'; e.yaw = Math.atan2(P.x - p.x, P.z - p.z); this.arrived(e); } return; }
    if (Math.hypot(P.x - p.x, P.z - p.z) > 7) { e.state = 'idle'; e.yaw = Math.atan2(P.x - p.x, P.z - p.z); moveBody(g.world, e.body, { x: 0, z: 0 }, dt, {}); return; } // she waits for you
    e.state = 'walk'; e.yaw = Math.atan2(dx, dz);
    moveBody(g.world, e.body, { x: (dx / d) * 2.6, z: (dz / d) * 2.6 }, dt, {});
  }
  arrived(e) {
    if (e.tid !== 'lupus') return;
    if (this.stage === 'escort') this.g.ui.toast('"Through the arch you go! Don\'t be shy."', 4500);
    if (this.stage === 'hall') this.g.ui.toast('Lupusregina stops at the doors. "In you go. Straighten up! Walk up the carpet, and don\'t speak until you\'re spoken to."', 7000);
  }
  // Each half second or so (Game.tombPeriodic): what you have walked into.
  check() {
    const g = this.g, P = g.player.body.pos;
    if (g.mode !== 'explore' || this.raid) return;
    if (this.stage === 'ninth') return this.ninth.check();
    if (this.stage === 'sixth') return this.sixth.check();
    if (this.floor && this.stage === this.floor.D.id) return this.floorCheck(P);
    // the arch on the Fifth Floor: walking into its gate takes you up
    if (this.stage === 'escort' && Math.hypot(P.x - C(SPOTS.gateUp.x), P.z - C(SPOTS.gateUp.z)) < 1.1) return this.up();
    // the arch at the north end of the Glacier: down to the Fourth Floor; and the one there that brings you back
    if (this.stage === 'escort' && Math.abs(P.x - C(SPOTS.gateLake.x)) < 1.6 && P.z < SPOTS.gateLake.z + 0.9) return this.toLake();
    if (this.stage === 'lake' && Math.abs(P.x - C(SPOTS.lakeGate.x)) < 1.6 && P.z < SPOTS.lakeGate.z + 0.9) return this.fromLake();
    // through the doors of the Throne Room the first time: the hall, the Guardians, and its master (game/thronescene.js)
    if (this.stage === 'hall' && !this.heard && P.x < 112 && P.z < 61.6 && this.firstSight()) return this.throneCutscene();
    // up the carpet to the foot of the dais: the master speaks
    if (this.stage === 'hall' && P.x < 112 && P.z <= SPOTS.footOfDais.z + 1) return this.atThrone();
    // after it, up the steps toward the throne: Albedo
    if (this.stage === 'after' && P.x < 112 && P.z < 26.5) {
      g.placePlayer({ x: 96, y: BASE + 1, z: 31 }, Math.PI);
      this.say('Albedo', 'Albedo is in front of you before you see her move, the blade of a black axe resting against your throat. "That is close enough."\n\nYou step back down.');
    }
  }

  // ------------------------------------------------------------------ talking to someone
  use(e) {
    const id = e.tid, S = this.S;
    if (this.raid) return this.raid.use(e);
    // (the Tomb's enemy is not refused for that alone: its people want talking round or cowing first, in their own
    // menus (game/household.js talk, and the confront below); its Gates, benches and stairs serve anyone)
    if (this.ninth && (e.ninth || e.door9 || e.bench9 || e.wing9 || e.bed9)) return this.ninth.use(e);
    if (this.sixth && (e.sixth || e.bench6)) return this.sixth.use(e);
    if (this.floor && (e.floorFolk || e.floorBench || e.floorThing)) return this.floor.use(e);
    if (e.arch && this.floor) return this.useArch(e.arch);
    // whoever you speak to here, you know of now (data/nazarick_folk.js, asked about through Lupusregina later)
    const folk = { lupus: 'lupusregina', cocytus5: 'cocytus', gargantua: 'gargantua' }[id] || id;
    NZ.meetFolk(S, [folk]);
    if (id === 'gate') return this.gateUsed();
    if (id === 'gate_lake') return this.stage === 'escort' ? this.toLake() : null;
    if (id === 'gate_back') return this.stage === 'lake' ? this.fromLake() : null;
    if (id === 'neuronist') return this.question();
    if (id === 'lupus') {
      if (this.stage === 'cell') return this.say('Lupusregina Beta', '"Awake? Good! You\'re wanted upstairs. Lucky you." She stands, stretches, and the bars of your cell swing open at a touch, as if they had never been locked. "People who come down here don\'t usually go back up. Come on, then. Keep up!"',
        [{ label: 'Follow her', fn: () => this.release() }]);
      if (this.stage === 'escort') return this.say('Lupusregina Beta', '"The arch, silly. The one that\'s all black." She points. "Walk into the dark bit."');
      if (this.stage === 'hall') return this.say('Lupusregina Beta', '"Through the doors and up the carpet. Go on! He doesn\'t like waiting. Well, he says he doesn\'t mind. Everyone else minds."');
      return this.say(...LINES.lupus);
    }
    if (id === 'ainz') {
      if (this.stage === 'hall') return this.atThrone();
      // after the audience (not for one who defied him): a few words with him before you go
      const t = this.stage === 'after' && !['enemy', 'hunted'].includes(NZ.naz(S).stance)
        && CV.talkOption(this.g, CV.talkRec(S, 'ainz', 'Ainz Ooal Gown'), (a, b, c) => this.say(a, b, c), { label: 'Leave him to his thoughts', fn: () => null });
      return this.say(...LINES.ainz, t ? [t, { label: 'Leave him to his thoughts' }] : undefined);
    }
    if (/^knight/.test(id)) return this.say(...LINES.knight);
    if (/^lich/.test(id)) return this.say(...LINES.lich);
    if (id === 'cocytus5') return this.say(...LINES.cocytus5);
    if (this.stage === 'hall' && BEFORE[id]) return this.say(LINES[id][0], BEFORE[id]);
    if (LINES[id]) return this.say(...LINES[id]);
    void S;
  }

  // ------------------------------------------------------------------ the captive: out of the cell, and up
  release() {
    const g = this.g;
    for (const b of SPOTS.bars) g.world.setBlock(b.x, b.y, b.z, 0);
    this.stage = 'escort';
    this.lead([{ x: 24.5, z: 67.2 }, { x: 37, z: 66.5 }, { x: 51.6, z: 66.5 }]);
    this.openGate({ x: SPOTS.gateUp.x + 0.15, y: BASE + 1, z: SPOTS.gateUp.z }, 'Step into the arch', -Math.PI / 2);
    this.archDark(SPOTS.gateLake, 'gate_lake', 'Step into the arch (down to the Fourth Floor)');
    g.ui.toast('Follow Lupusregina.', 4000);
  }
  // the dark standing in an arch you can walk into (the way to the lake, and back): it fills the arch, facing out of
  // it (south), and cannot be seen from behind
  archDark(at, id, label) {
    if (this.find(id)) return;
    const e = this.put(null, { ...at, yaw: 0 }, { model: gateModel(true), talk: label, id, name: 'the arch', reach: 3.4 });
    e.state = 'arch';
  }
  // ------------------------------------------------------------------ the Fourth Floor, and back
  toLake() {
    const g = this.g, I = SPOTS.lakeIn;
    this.stage = 'lake';
    g.placePlayer({ x: I.x, y: I.y, z: I.z }, I.yaw);
    g.camera.yaw = Math.PI;
    const first = !this.find('gate_back'), there = gargantuaInLake(this.S.t); // the golem stands in the lake when its orders keep it there (data/named_days.js)
    if (first) {
      if (there) {
        this.put('gargantua', SPOTS.gargantua, { id: 'gargantua_body', name: 'Gargantua' });
        // he is far out in the water: you speak to him (or look at him) from the shore
        const sh = SPOTS.lakeShore, mark = this.put(null, { x: sh.x, y: sh.y, z: sh.z + 2.5, yaw: Math.PI }, { model: new THREE.Group(), talk: 'Look at Gargantua', id: 'gargantua', name: 'Gargantua', reach: 6 });
        mark.state = 'mark';
      }
      this.archDark({ ...SPOTS.lakeGate, z: SPOTS.lakeGate.z - 0.45 }, 'gate_back', 'Step into the arch (back up to the Glacier)');
    }
    if (!first) return g.ui.toast(there ? 'The Fourth Floor: the Underground Lake. Gargantua has not moved.' : 'The Fourth Floor: the Underground Lake, empty and still.', 4000);
    g.journal(`You went down through an arch on the Glacier to the Fourth Floor of Nazarick, the Underground Lake${there ? ', and saw Gargantua' : ''}.`);
    this.say('The Fourth Floor', `The dark in the arch lets you out somewhere else entirely: in a cavern whose roof is lost in the dark overhead, at the end of a long black lake. Lanterns stand on posts along the shore, and their lights lie on the water.\n\n${there ? 'In the middle of the lake something is standing. At first you take it for a pillar holding up the roof. Then you see the knees, and the hands, each bigger than a house. A golem of grey stone, thirty metres tall, the water about its legs, perfectly still.' : 'The water is still. Out in the middle of the lake the bed has been trodden into two great hollows, as if something enormous usually stands there.'}\n\nBehind you, Lupusregina\'s voice comes faintly through the arch: ${there ? '"Not that way! ...Oh, fine, have a look. Don\'t fall in. He won\'t fish you out."' : '"Not that way! ...Oh, fine, have a look. The big one\'s out today. Lord Ainz wanted something knocked down."'}`);
  }
  fromLake() {
    const g = this.g, F = SPOTS.fromLake;
    this.stage = 'escort';
    g.placePlayer({ x: F.x, y: F.y, z: F.z }, F.yaw);
    g.camera.yaw = Math.PI;
    g.ui.toast('Lupusregina is waiting, tapping her foot. "Seen enough? He\'s sweet, isn\'t he? Doesn\'t do much. This way!"', 6000);
  }
  up() {
    const g = this.g;
    this.clear();
    this.tenthFloor();
    const H = SPOTS.hallIn;
    g.placePlayer({ x: H.x, y: H.y, z: H.z }, Math.PI);
    g.camera.yaw = 0;
    this.put('lupusregina', { x: 95, y: BASE + 1, z: H.z - 2.2, yaw: Math.PI }, { talk: 'Speak to Lupusregina Beta', id: 'lupus', name: 'Lupusregina Beta' });
    this.stage = 'hall';
    this.lead([{ x: 95.2, z: 66.2 }]);
    this.say('Up out of the dark', 'The dark in the arch is not dark when you are in it. You come out of it on the Tenth Floor: a hall of white marble and gold, a red carpet running away up it, statues standing in alcoves down both walls. Nearer the far end, two knights of black iron taller than any man stand in theirs, and their heads turn to watch you.\n\nAt the end of the hall stand doors taller than a house, open. Lupusregina is already walking.');
  }

  // ------------------------------------------------------------------ the audience
  // the first time you are brought before him (not if you have stood here before, in this save or before it had this)
  firstSight() { return !this.S.flags['naz.throneScene'] && !NZ.naz(this.S).met; }
  throneCutscene() {
    const g = this.g;
    this.S.flags['naz.throneScene'] = this.S.t || 1;
    g.input?.clearMove?.();
    g.ui.hideHUD();
    g.mode = 'cutscene';
    g.cine = throneScene(this, () => {
      g.cine = null;
      if (g.mode === 'cutscene') g.mode = 'explore';
      g.ui.showHUD();
      g.placePlayer({ x: FOOT.x - 0.5, y: TOMB.base + 1, z: FOOT.z - 0.5 }, Math.PI);
      g.camera.yaw = 0; g.camera.pitch = 0.3;
      this.sawScene = true;
      this.atThrone();
    });
  }
  // At the foot of the dais: an audience, or for the Tomb's enemy, judgment.
  atThrone() { return this.why === 'prison' ? this.judgment() : this.audience(); }
  throneRoom() {
    return 'Forty-one banners hang down the walls of the hall, one for each of the Supreme Beings. The Guardians stand either side of the carpet at the foot of the dais: an insect warrior of pale blue ice with four arms and a halberd, a man in a red pinstriped suit with a tail of silver plates, two dark-elf children, a small girl in a dark purple ball gown and a bonnet with a great bow, a pink thing like an unborn child with a halo over it, floating a little above the floor, and a figure in a military uniform of dull yellow-brown whose face is a smooth egg with three dark holes in it. None of them is human. All of them are looking at you.\n\nOn the throne of crystal at the top of the steps sits a skeleton in a robe of black and gold, red lights burning in its empty eyes. Beside it stands a woman in white with black wings folded at her hips.';
  }
  audience() {
    if (this.heard) return;
    this.heard = true;
    const g = this.g, S = this.S, hetero = RACES[S.player.race].cat.startsWith('Heteromorph');
    g.player.yaw = Math.PI; g.camera.yaw = 0;
    const done = (choice, text) => {
      NZ.answerAudience(S, choice);
      g.journal({ serve: 'You knelt before the Sorcerer King in the Throne Room of Nazarick and swore to serve the Tomb. Lupusregina in Carne Village will bring you its orders.', trade: 'In the Throne Room of Nazarick the Tomb agreed to buy the goods of this world from you. Lupusregina in Carne Village is its buyer.', decline: 'You told the master of the Tomb, in his own Throne Room, that you wanted nothing from him. He let you go.', defy: 'You defied the master of the Great Tomb of Nazarick to his face, in his own Throne Room. He let you walk out. That was not mercy.' }[choice], true);
      g.sfx(choice === 'defy' ? 'error' : 'levelup');
      this.stage = 'after';
      this.openGate(SPOTS.leaveGate, 'Step through the Gate', 0);
      this.say('The Throne Room', `${text}\n\nBehind you, on the carpet, the air folds into an oval of perfect darkness: a Gate. It is open for you.`);
    };
    this.say('The Throne Room',
      `${this.sawScene ? '' : this.throneRoom() + '\n\n'}"${hetero ? 'One of the heteromorphic races, alone among humans. Curious.' : 'You are the one who wished to see me.'} I am Ainz Ooal Gown," the skeleton says. "Speak. What do you want from Nazarick?"`,
      [
        { label: '"I want to serve you."', fn: () => done('serve', '"Good." A long pause, as if he is thinking of something else entirely. "Albedo."\n\nThe woman in white smiles without warmth. "You will receive orders through Lupusregina, in Carne Village. Carry them out. Do not fail more than you must. Do not ever lie to us."') },
        { label: '"I want to trade. You need things from this world."', fn: () => done('trade', '"Hm." The skeleton taps one finger on the arm of the throne. "Nazarick does have an interest in the goods and knowledge of this world. Very well. Lupusregina will buy from you in Carne Village. Do not cheat us."\n\nAlbedo\'s smile says that she would very much like you to try.') },
        { label: '"Nothing. I only wanted to see who you were."', fn: () => done('decline', '"Then you have seen." The red lights dim slightly. "Curiosity is forgiven. Once. Do not come to the Tomb uninvited again."') },
        { label: '"I came to see what kind of monster rules this place."', fn: () => { this.demonForm(); done('defy', 'The woman in white has moved. You did not see it: her black axe is at your throat. The Guardians have not even turned their heads, except one. Where the smiling man in the red suit stood there is a demon now: the head of a great green frog with burning red eyes and a grin full of teeth, his little spectacles still perched on its snout, leathery wings half open behind him.\n\n"Albedo. Let it go." She steps back instantly.\n\n"Interesting," says Ainz Ooal Gown. "Go. I want to see what you do."\n\nDemiurge does not put his true face away. It watches you all the way to the door.'); } },
      ]);
  }
  // Defy the master of the Tomb and Demiurge shows you what he really is: the frog-headed, winged demon under the suit.
  demonForm() {
    const spot = SPOTS.guardians.find((s) => s.who === 'demiurge');
    if (!spot || !this.find('demiurge')) return;
    this.drop('demiurge');
    this.put('demiurge_demon', spot, { talk: 'Speak to Demiurge', id: 'demiurge', name: 'Demiurge' });
    this.g.sfx?.('summon');
  }
  gateUsed() {
    const g = this.g;
    if (this.stage === 'escort') return this.up();
    if (this.stage === 'ninth') return g.warp('gate', () => g.leaveTomb('back'));
    if (this.stage === 'sixth' || (this.floor && this.stage === this.floor.D.id)) return this.say('The Gate', `The Gate stands ${this.stage === 'sixth' ? 'on the sand' : 'beside you'}, waiting. Where to?`, [
      { label: 'Back up to the Ninth Floor', fn: () => g.warp('gate', () => this.toNinth()) },
      { label: 'To another floor', fn: () => this.floorDirectory('The Gate', 'Where should the Gate take you?') },
      { label: 'Out of the Tomb', fn: () => g.warp('gate', () => g.leaveTomb('back')) },
      { label: 'Stay a while', fn: () => null },
    ]);
    if (this.stage === 'after') return g.leaveTomb(this.why === 'captive' ? 'push' : 'back');
  }

  // ------------------------------------------------------------------ the enemy inside, on the ring
  // Wherever the Tomb's enemy arrives, and whenever it lays a hand on anything or speaks to anyone, the Tomb's
  // defenders come: more of them each time, and stronger, the more often it has broken in (NZ.naz intrusions). The
  // ring can take it out before they reach it. Beaten, it is taken as the Tomb's watch takes it (NZ.caught): down to
  // the Ice Prison the first time, killed the second.
  defenders() {
    const S = this.S, N = NZ.naz(S), n = this.alarms || 1, L = CH.totalLevel(S.player);
    const deep = FLOOR_DEFS[this.stage]?.n || (this.stage === 'ninth' ? 9 : 10);
    const kinds = deep <= 3 ? ['death_knight', 'elder_lich', 'vampire_bride', 'soul_eater', 'death_knight', 'elder_lich']
      : deep <= 5 ? ['death_knight', 'soul_eater', 'elder_lich', 'death_knight', 'soul_eater', 'shadow_demon']
        : ['eight_edge', 'shadow_demon', 'death_knight', 'eight_edge', 'shadow_demon', 'soul_eater'];
    const base = Math.max(30, Math.min(100, L - 3 + 3 * Math.min(6, n - 1) + 2 * Math.min(5, (N.intrusions || 1) - 1)));
    let count = Math.min(6, 2 + n);
    const make = (lvl) => kinds.slice(0, count).map((m, i) => unitFromMonster(m, 'enemy', { lvl: Math.max(1, lvl - (i % 2) * 2) }));
    // Sized against the party that actually came, not the bearer's level alone: a party that has killed Floor
    // Guardians walks through monsters of its own level. The first time they are a fair fight at least, the second
    // a hard one, and from the third (or on any alarm, once it has broken in three times) a deadly one: the lowest
    // level that does it, found by halving the range; at level 100 and still short of it, more of them, up to six.
    const tier = Math.min(2, n - 1 + ((N.intrusions || 1) >= 3 ? 1 : 0)), cap = [0.6, 0.1, -0.25][tier];
    const edge = (lvl) => this.g.threat?.(make(lvl))?.edge;
    const e0 = edge(base);
    if (e0 == null || e0 < cap) return make(base);
    while (count < 6 && edge(100) >= cap) count++;
    let lo = base, hi = 100;
    if (edge(hi) < cap) while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (edge(mid) < cap) hi = mid; else lo = mid; }
    return make(hi);
  }
  // called: raised by one of its people (a failed attempt to talk them round, or one who cannot fight), not by the ring
  alarm(text, called = false) {
    const g = this.g, n = this.alarms = (this.alarms || 0) + 1, foes = this.defenders();
    const come = n === 1 ? (called ? 'Somewhere far off a bell begins to toll. Before it has rung three times the Tomb\'s defenders are coming down the passage for you.'
      : 'Every lamp around you gutters at once, and somewhere far off a bell begins to toll. The Tomb knows whose hand the ring is on: its enemy\'s. Before the bell has rung three times its defenders are coming down the passage for you.')
      : 'The bell takes up its tolling again, and more of the Tomb\'s defenders come for you, more of them than last time.';
    const ring = NZ.ringBearer(this.S) ? [{ label: 'Use the ring and get out before they reach you', fn: () => { this.outBy = 'ring'; g.journal('You broke into the Great Tomb of Nazarick on its own ring, and got out again before its defenders reached you.'); g.warp('ring', () => g.leaveTomb('back')); } }] : [];
    this.say('The Tomb knows you', `${text ? text + '\n\n' : ''}${come}\n\n(${foes.length} of them: ${[...new Set(foes.map((u) => u.name))].join(', ')}, level ${Math.max(...foes.map((u) => u.lvl || 0))}.)`, [
      { label: 'Fight', fight: true, threat: g.threat?.(foes), fn: () => this.defend(foes) },
      ...ring,
    ]);
  }
  defend(foes) {
    const g = this.g;
    g.startBattle({ enemies: foes, allies: [], title: 'The Tomb\'s defenders', canFlee: false, meta: { deep: true, nazarick: true, lethal: false, tomb: 'intruder' }, onEnd: (res) => {
      if (res.state === 'victory') { g.journal('You fought off the Great Tomb of Nazarick\'s defenders inside its own walls.', true); return this.say('For now', `The last of them goes down, and nothing else comes, not yet. The bell is still tolling somewhere.\n\n(Everyone here is as hostile to you as before. They will still deal with you if you can talk them round or cow them, and anyone you fail with will call the defenders again, or fight you.${NZ.ringBearer(this.S) ? ' The ring will take you out whenever you want.' : ''})`); }
      return this.taken();
    } });
  }
  taken() {
    const g = this.g, S = this.S, out = NZ.caught(S, S.t);
    for (const c of g.partyChars()) c.hp = Math.max(c.hp, Math.round(CH.derived(c).maxHp * 0.4));
    if (out === 'death') return g.scenes.nazarickDeath('The Tomb took you alive once. It does not do it twice.');
    this.ninth?.despawn(); this.sixth?.despawn(); this.floor?.despawn();
    this.clear();
    INV.leftTomb(S); // (out of the way you came in: whatever happens next happens to a prisoner)
    if (out === 'prison') { g.journal('The Tomb\'s defenders took you alive inside its own walls, and carried you down into its prison.', true); return g.enterTomb('prison', 'The last thing you see is the floor coming up to meet you.'); }
    if (out === 'audience') { S.flags['nazarick.audience'] = S.t; return g.enterTomb('captive', 'The last thing you see is the floor coming up to meet you.'); }
    this.outBy = 'thrown';
    g.journal('The Tomb\'s defenders took you inside its own walls, and put you out of it.', true);
    return g.leaveTomb('push');
  }

  // ------------------------------------------------------------------ the Tomb's enemy among its people (rpg/invasion.js)
  // What an enemy of the Tomb is told on each floor it comes to, in place of a guest's welcome.
  hostileNote() {
    const ring = NZ.ringBearer(this.S);
    return `(You are the Tomb's enemy, and everyone here is hostile to you. Nobody refuses you for that alone: talk them round (Charisma) or cow them (Strength), and they deal with you for the rest of the day. Fail to talk them round and they call the Tomb's defenders; fail to cow them and they fight you, with anyone near enough to join in. You can attack anyone here. ${this.forced ? 'The arches of the stairs and the Gate on each floor take you to the others, all but the Eighth Floor and the Treasury, which open only to the Ring. The way out is the stair you came down, or the Gate on any floor.' : ring ? 'The ring takes you on, or out, whenever you want.' : ''} The Tomb does not close to you at night: you are not its guest.)`;
  }
  // Who an entity of the Tomb is, as someone you can deal with or fight: { id (their own, for rpg/invasion.js),
  // foe (who they fight as, if not id), name, p (their household record), e, look | model, dumb (nothing to say) }.
  personOf(e) {
    const H = this.floor && e.floorFolk ? this.floor : this.ninth && e.ninth ? this.ninth : this.sixth && e.sixth ? this.sixth : null;
    if (H) {
      const p = H.H.F[e.who], dumb = !!(p.beast || p.mute);
      return { id: p.id, name: p.name, p, e, H, dumb, preset: p.preset, look: p.beast ? null : lookOf(p), doing: H.lay[p.id]?.doing };
    }
    if (e.wing9) return { id: 'wing9_' + e.wing9, foe: 'wingmaid', name: 'the maid of the household', p: { rank: 1, figure: 'human', sex: 'f' }, e, look: this.ninth.wingLook(e.wing9) };
    const k = e.floorThing?.kind;
    const own = { cocytus: 'Cocytus', albedo: 'Albedo', pandora: 'Pandora\'s Actor', shalltear: 'Shalltear Bloodfallen', demiurge: 'Demiurge', victim: 'Victim' }[k];
    if (own) return { id: k, name: own, p: { rank: 5 }, e, model: k };
    return null;
  }
  // The Tomb's enemy speaks to one of its people: talk them round, cow them, or fight them. then(): their own menu,
  // once they will deal with you.
  confront(who, then) {
    const g = this.g, S = this.S, c = S.player, A = CH.effAttrs(c), L = CH.totalLevel(c), f = INV.foeOf(who.foe || who.id, who.p), rank = who.p.rank ?? 2;
    const pc = INV.forceChance(c, 'cha', f.lvl, rank, A, L), ps = INV.forceChance(c, 'str', f.lvl, rank, A, L), pct = (x) => `${Math.round(x * 100)}%`;
    const fails = f.civ ? 'Fail either way and they run for the defenders.' : 'Fail to talk them round and they call the defenders; fail to cow them and they fight you, with anyone near enough to join in.';
    this.say(who.name, `${who.doing ? `${who.name} is ${who.doing}. ` : ''}${who.name} knows you for the Tomb's enemy, and is hostile to you.\n\n(To have them deal with you today, talk them round or cow them. ${fails})`, [
      { label: `Talk them round (Charisma, ${pct(pc)})`, fn: () => this.forceRoll(who, 'cha', pc, f, then) },
      { label: `Cow them into it (Strength, ${pct(ps)})`, fn: () => this.forceRoll(who, 'str', ps, f, then) },
      ...this.mindOpts(who, () => this.confront(who, then)),
      this.attackOpt(who),
      { label: 'Leave them be', fn: () => null },
    ]);
    void g;
  }
  forceRoll(who, how, p, f, then) {
    const S = this.S;
    if (how === 'cha') CH.raiseSkill(S.player, 'persuasion', 1);
    if (Math.random() < p) {
      INV.winOver(S, who.id, S.t, how);
      this.g.ui.toast(how === 'cha' ? `You talk, and you are listened to. (${who.name} is talked round: they will deal with you until the day is out.)` : `You make it plain what happens otherwise, and nobody stops you. (${who.name} is cowed: they will deal with you until the day is out.)`, 6000);
      return then();
    }
    if (how === 'cha' || f.civ) return this.alarm(`It does not work. (${who.name} has called the Tomb's defenders${how === 'str' ? ', and run' : ''}.)`, true);
    return this.fightResidents(who, `It does not work. (${who.name} will not be cowed, and comes at you.)`);
  }
  // Mind Control (game/mindcontrol.js), from their menu: a list of one option, or none. back: their menu again.
  mindOpts(who, back = () => null) {
    const o = MIND.mindOption(this.g, MIND.tombWho(this.g, who), { back: () => { back(); return null; } });
    return o ? [{ label: o.label, off: o.off, fn: () => CV.sayConvo((a, b, c) => this.say(a, b, c), o.fn()) }] : [];
  }
  // An hour in their company, and work done together (game/tombmission.js), from their menu. busy: asleep, or at a meeting.
  workOpts(who, back = () => null, busy = false) {
    if (!who) return [];
    const W = { ...MIND.tombWho(this.g, who) }, id = W.tomb;
    return MIS.options(this.g, { id, name: W.name, n: W.n, who }, { back: () => { back(); return null; }, busy })
      .map((o) => ({ label: o.label, off: o.off, fn: () => CV.sayConvo((a, b, c) => this.say(a, b, c), o.fn()) }));
  }
  // Attacking one of them, from their menu (anyone in the Tomb: a guest too, who is its enemy from then on).
  attackOpt(who) {
    const foes = this.residentFoes(who);
    return { label: 'Attack', fight: true, threat: this.g.threat?.(foes), fn: () => this.attackPrompt(who, foes) };
  }
  attackPrompt(who, foes = this.residentFoes(who)) {
    const g = this.g, more = foes.length - 1, guest = !this.hostile;
    const lvls = foes.map((u) => `${u.name} (level ${u.lvl})`).join(', ');
    this.say('Attack', `Attack ${who.name}?${guest ? ' You came in as the Tomb\'s guest: this makes you its enemy, here and outside, from now on.' : ''}${more ? ` ${more === 1 ? 'One more of the floor is' : `${more} more of the floor are`} near enough to join in.` : ''}\n\n(${lvls}.) Whoever dies here, the Tomb's master raises again in a day or two; until then they are missing from their floor.`, [
      { label: 'Yes, attack', fight: true, threat: g.threat?.(foes), fn: () => this.fightResidents(who, null, foes) },
      { label: 'No', fn: () => null },
    ]);
  }
  // How one of them fights (rpg/invasion.js FOES): drawn as themselves where they have a look of their own.
  residentUnit(who) {
    const f = INV.foeOf(who.foe || who.id, who.p);
    const u = unitFromMonster(f.mid, 'enemy', { lvl: f.lvl, name: who.name.replace(/^the /, 'The '), model: who.model });
    if (f.mid !== who.id) u.carries = []; // (a body to fight with, not that monster's belongings)
    if (who.preset) u.npcRec = { id: 'tomb_' + who.id, name: u.name, preset: who.preset };
    else if (who.look) u.npcRec = { id: 'tomb_' + who.id, name: u.name, race: who.p.figure || 'human', sex: who.look.sex || who.p.sex, look: who.look };
    u.resId = who.id; u.resEnt = who.e;
    return u;
  }
  // The one you went for, and up to three more of the floor's people within 22 paces who can fight and are awake.
  residentFoes(who) {
    const out = [this.residentUnit(who)], P = this.g.player.body.pos, H = who.H || this.household();
    if (!H) return out;
    const near = this.ents.filter((e) => e !== who.e && e.who && H.H.F[e.who] && e[H.tag] && !e.lying && Math.hypot(e.body.pos.x - P.x, e.body.pos.z - P.z) < 22)
      .map((e) => this.personOf(e)).filter((w) => w && !INV.foeOf(w.id, w.p).civ && !INV.wonOver(this.S, w.id, this.S.t))
      .sort((a, b) => Math.hypot(a.e.body.pos.x - P.x, a.e.body.pos.z - P.z) - Math.hypot(b.e.body.pos.x - P.x, b.e.body.pos.z - P.z));
    for (const w of near.slice(0, 3)) out.push(this.residentUnit(w));
    return out;
  }
  // the household of the floor you are on (game/household.js)
  household() { return this.floor && this.stage === this.floor.D.id ? this.floor : this.stage === 'ninth' ? this.ninth : this.stage === 'sixth' ? this.sixth : null; }
  fightResidents(who, text, foes = this.residentFoes(who)) {
    const g = this.g, S = this.S;
    if (!this.hostile) { // a guest no longer
      const N = NZ.naz(S);
      N.stance = 'enemy'; N.heat = Math.max(N.heat || 0, 60); S.factions.nazarick = Math.min(S.factions.nazarick || 0, -60);
      this.hostile = true;
      g.journal(`You attacked ${who.name} inside the Great Tomb of Nazarick, where you were its guest. The Tomb counts you its enemy now.`, true);
    }
    const go = () => g.startBattle({ enemies: foes, allies: [], title: foes.length > 1 ? `${foes[0].name} and others` : foes[0].name, canFlee: false,
      meta: { deep: true, nazarick: true, lethal: false, tomb: 'resident' }, onEnd: (res, battle) => {
        g.mode = 'scene';
        const dead = (battle?.units || foes).filter((u) => u.side === 'enemy' && u.resId && !u.alive);
        for (const u of dead) this.killed(u);
        if (res.state === 'victory') return this.say('Still standing', `${dead.length ? `${dead.map((u) => u.name).join(', ')} ${dead.length > 1 ? 'are' : 'is'} dead.` : 'It is over.'} The Tomb's master can raise the dead, and will.\n\n(Its people are as hostile to you as before.)`);
        return this.taken();
      } });
    if (text) return this.say(who.name, text, [{ label: 'Fight', fight: true, threat: g.threat?.(foes), fn: go }]);
    return go();
  }
  // One of them dead by your hand: gone from the floor until the master raises them (rpg/invasion.js slain).
  killed(u) {
    const g = this.g, S = this.S, id = u.resId;
    if (INV.storyPerson(id)) g.nazarickFallen(id); // (its chronicle, and the Tomb's revenge)
    else { INV.slain(S, id, S.t); g.chronicle(`${u.name} of the Great Tomb of Nazarick was killed inside it by ${S.player.name}.`, 'nazarick', { spoiler: true }); }
    if (u.resEnt) { const e = u.resEnt; if (this.ents.includes(e)) { this.g.entities.remove(e); this.ents = this.ents.filter((x) => x !== e); } }
    for (const H of [this.floor, this.ninth, this.sixth]) if (H?.lay) delete H.lay[id];
  }

  // ------------------------------------------------------------------ the enemy: questioned, and let go
  question() {
    const S = this.S;
    if (this.stage !== 'cell') return this.say('Neuronist Painkill', 'She is writing in her little notebook, and does not look up.');
    this.say('Neuronist Painkill', '"Good morning," she says, in the warm voice of somebody\'s favourite aunt, and wets her pencil on something under her tentacles. "I am Neuronist Painkill. We are going to talk about who sent you to the Tomb, and what you were carrying for them." The tentacles curl. "I do so hope you will be difficult."', [
      { label: 'Tell her who sent you (Father Anselm, and the Holy City)', fn: () => this.questioned(true) },
      { label: 'Say nothing', fn: () => this.questioned(false) },
    ]);
    void S;
  }
  questioned(talked) {
    const g = this.g, S = this.S, days = NZ.PRISON_DAYS[talked ? 'talked' : 'silent'];
    this.stage = 'questioned';
    g.advanceTime(days * 24 * HOUR); // in the cell
    NZ.questioned(S, S.t, talked);
    // the sealed report and the like stay in the Tomb, and the work they were for is over; talk, and so is the rest
    const lost = [];
    for (const q of [...S.quests]) {
      if (q.naz !== 'enemy' || q.state !== 'active') continue;
      const it = q.target?.item, had = it ? CH.invCount(S.inv, it) : 0;
      if (had) { CH.invRemove(S.inv, it, had); lost.push(ITEMS[it]?.name || it); }
      if (had || talked) g.failQuest(q, had ? `The Tomb took the ${ITEMS[it]?.name || 'thing you carried'} from you.` : 'You gave up the people it was for.');
    }
    for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * (talked ? 0.5 : 0.2)));
    this.out = { talked, days, lost };
    // she gets up off her stool and stands aside: the master wants to see you himself, upstairs
    const n = this.find('neuronist');
    if (n) { n.state = 'idle'; n.body.pos.x += 2.2; n.body.pos.z += 0.4; n.yaw = -Math.PI / 2 - 0.4; n.talkable = false; n.tomb = null; }
    this.put('lupusregina', SPOTS.outside, { talk: 'Speak to Lupusregina Beta', id: 'lupus', name: 'Lupusregina Beta', reach: 4.4 });
    g.player.yaw = 0;
    const said = talked
      ? 'You tell her everything: Father Anselm at the temple in E-Rantel, the people in the Holy City who pay for anything true about the Tomb, where you were taking what you carried. Neuronist Painkill writes it all down in her little notebook, and looks a little disappointed.'
      : 'You say nothing. Neuronist Painkill claps her rubbery hands in delight.\n\nThe days go by in the cold, and you stop counting them. She never raises her voice. She is very patient, and very thorough, and you still say nothing. At last she sighs and closes her notebook. "Such a stubborn little thing. The master says I may not keep you."';
    this.say(talked ? 'Wrung dry' : 'Let go', `${said}\n\nLater, how much later you cannot tell, she gets up off her stool and stands aside. A maid with red braids is outside the bars, swinging a ring of keys she does not need, and the bars swing open at a touch.\n\n"${talked ? 'All done? Good!' : 'Still breathing? Good!'} The master wants to look at you himself. Up you get, and keep up." She grins. "People who come down here don't usually go back up. Lucky you."`, [
      { label: 'Follow her', fn: () => this.release() },
    ]);
  }
  // ------------------------------------------------------------------ the enemy: judged at the foot of the throne
  judgment() {
    if (this.heard) return;
    this.heard = true;
    const g = this.g, o = this.out || { talked: false, days: NZ.PRISON_DAYS.silent };
    g.player.yaw = Math.PI; g.camera.yaw = 0;
    this.stage = 'judged';
    const days = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][o.days] || String(o.days);
    const spoken = o.talked
      ? `"So this is the spy." The skeleton's voice is quiet, and fills the whole hall. "Neuronist tells me you gave her everything. A priest in E-Rantel. Friends in the Holy City."\n\n"The temple in E-Rantel will be attended to, Ainz-sama," says the man in the red suit, smiling pleasantly, "and the Theocracy will learn only what we wish it to learn. As for this one, it has nothing left that is of any use to us."\n\n"Shall I kill it?" asks the woman in white, as if asking whether to open a window.\n\n"No." The red lights rest on you a moment longer. "Killing it would be a waste, and it will not trouble us again. But it does not need to remember this place." The skeleton rises from the throne, and lifts one bony hand toward you.`
      : `"So this is the spy who would not speak." The skeleton's voice is quiet, and fills the whole hall. "${days[0].toUpperCase() + days.slice(1)} days, Neuronist tells me. Not one word."\n\n"Ainz-sama," says the girl in the purple gown, "if it is of no use to you, may I have it, de arinsu?"\n\n"If I may," says the man in the red suit, adjusting his spectacles. "A mouse that says nothing will still run home, and it will show us which hole it lives in. Let it run, and watch where it goes. Surely that is what Ainz-sama intended from the start."\n\nThe skeleton is silent for a moment. "...Exactly. Just as I intended. Well seen, Demiurge." It rises from the throne, and lifts one bony hand toward you. "Run, then. You will not remember why."`;
    this.say('Judged', `${this.sawScene ? '' : this.throneRoom() + '\n\n'}${spoken}`, [
      { label: '"[Control Amnesia]."', fn: () => g.leaveTomb('carne') },
    ]);
  }
  // after the Tomb has let you go: where you wake, what you remember
  // The night the workers come (sim/director.js workers_raid): a guest still in the Tomb when it closes to guests is
  // asked down to the box to watch, instead of being sent out. The event while it is still waiting for you, or null.
  raidTonight() {
    const S = this.S, ev = EVENT_BY_ID.workers_raid;
    if (this.why !== 'guest' || !ev || S.arcsDone?.[ev.id] != null || S.eventSkip?.[ev.id] != null || S.t < ev.t || S.t >= ev.t + (ev.late || 0) * HOUR) return null;
    return ev;
  }
  raidInvite(ev) {
    const g = this.g, S = this.S;
    this.say('A Message', 'A voice speaks inside your head, bright and much too pleased with itself: Lupusregina Beta. "The Tomb has more guests tonight! Workers, come to rob it, the silly things. The master is going to see the brave ones himself, down in the Amphitheatre. You can watch from the guild\'s box, if you like. Or go home, I suppose."\n\nThe dark of a Gate is standing beside you.', [
      { label: 'Go down to the box', fn: () => {
        S.arcsDone[ev.id] = S.t; (S.eventPending ||= {})[ev.id] = S.t; // the night is yours to see now (game.js leaveTomb settles it)
        this.clear();
        g.enterTomb('raidwatch', '', null, ev);
      } },
      { label: 'Step through the Gate, and go home', fn: () => g.leaveTomb('back') },
    ]);
  }
  afterword() {
    const g = this.g, o = this.out;
    if (this.raid) return this.raid.afterword();
    if (this.why === 'guest' && this.outBy === 'ring') return this.say('Out', this.hostile ? 'The ring\'s magic takes hold, and the Tomb lets go of you, its bell still tolling somewhere far below. You are back where you were.' : 'The ring\'s magic takes hold, and the Tomb lets go of you. You are back where you were.');
    if (this.why === 'guest' && this.outBy === 'surface') return this.say('Out', 'You come up out of the dark into the mausoleum, and out through its doors onto the steps. The doors of black stone shut behind you without a sound, and are only a wall again.');
    if (this.why === 'guest') return (this.floor && this.stage === this.floor.D.id ? this.floor : this.stage === 'sixth' ? this.sixth : this.ninth).afterword();
    if (this.why === 'prison' && o) {
      const gone = o.lost.length ? ` The ${o.lost.join(' and the ')} you were carrying ${o.lost.length > 1 ? 'are' : 'is'} gone.` : '';
      g.journal(o.talked ? `You woke in the grass outside Carne Village, ${o.days} days later, remembering nothing after the tomb. In its prison you gave up Father Anselm and his friends in the Holy City. The Tomb counts you its enemy no longer.${gone}`
        : `You woke in the grass outside Carne Village, ${o.days} days later, remembering nothing after the tomb. You told its prison nothing. You are still its enemy, and it is watching where you go: it will not take you alive again.${gone}`, true);
      return this.say(o.talked ? 'Wrung dry' : 'Let go', o.talked
        ? `You wake in the grass outside Carne Village. ${o.days} days are gone. You remember walking west toward a white tomb, and nothing after that.${gone}\n\n(The Tomb has what it wanted from you: you are no longer its enemy. Father Anselm's friends in the Holy City are another matter. You were judged, not heard: if its watch takes you again, you will be taken up to answer its master for yourself.)`
        : `You wake in the grass outside Carne Village, weak and shaking with a cold that will not leave your bones. ${o.days} days are gone, and you cannot find a single moment of them.${gone}\n\n(You are still the Tomb's enemy, and now it is watching where you go. It took you alive once. If its watch takes you again, it will not.)`);
    }
    if (this.why === 'captive') return this.say('Out', 'The dark lets go of you on the grassland, well away from the tomb\'s walls, with the wind in your face. Behind you there is nothing but grass.');
    return this.say('Back', 'The dark lets go of you where it found you. It is as if you had never left, except for the cold in your bones, and the memory of forty-one banners.');
  }
}
export const TOMB_LINES = LINES;
