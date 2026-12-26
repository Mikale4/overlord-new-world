// The Tomb's other floors with their people on them, while a guest is there (Stage 2 of the Nazarick expansion):
// the catacombs of the First, Second and Third Floors, the Underground Lake, the Glacier, the Seventh Floor's lava
// and its temple, the Eighth Floor's wilderness, the Tenth Floor's Hall of Statues and Great Library, and the
// Treasury. Each is a Household (game/household.js): its people keep the days data/deep_folk.js gives them.
//
// How a guest gets to them (game/tomb.js): the Pleiad on watch at the Ninth Floor's station opens a Gate to any floor
// your standing allows (FLOOR_DEFS rank; the Eighth Floor and the Treasury only for one who wears the Ring of Ainz
// Ooal Gown), and the Gate that stands on each floor takes you back. Between neighbouring floors you can also walk:
// the stair at the end of each floor ends in an arch of black stone, and the dark in it lets you out at the top or
// the foot of the next floor's stair, if that floor is open to you.
import { THREE } from '../render/renderer.js';
import { presetModel } from '../render/models.js';
import { SPOTS, TOMB } from '../world/tomb.js';
import { DEEP_SPOTS, TRAPS, trapAt, mazeExit, TREASURY_DOOR, AVATARA, PEDESTALS, MOUNDS } from '../world/deep.js';
import { hash2 } from '../core/math.js';
import { DEEP_HOUSEHOLDS } from '../data/deep_folk.js';
import * as NZ from '../rpg/nazarick.js';
import * as INV from '../rpg/invasion.js';
import * as CH from '../rpg/character.js';
import { ITEMS, rootOf } from '../data/items.js';
import { fmtCoins } from '../core/math.js';
import { HOUR, DAY, fmtClock, dayOf } from '../sim/time.js';
import { ERRANDS, ERRAND_DAYS } from '../data/errands.js';
import { namedAt, cocytusOnSnow } from '../data/named_days.js';
import { FOLK } from '../data/nazarick_folk.js';
import { Household } from './household.js';
import * as CV from './convo.js';
import { unitFromMonster } from '../rpg/combat.js';
import { TREASURY_GIFTS, UNDER_SILK, UNDER_GLASS } from '../data/treasure.js';
import { MONSTERS } from '../data/monsters.js';
import * as TR from '../rpg/treasury.js';
import { TreasuryWatch } from './treasury.js';

const BASE = TOMB.base;
const FN = Math.PI, FS = 0;
const D = DEEP_SPOTS;
const lake = { x: SPOTS.lakeIn.x, z: SPOTS.lakeIn.z, yaw: FS };
const fromLake = { x: SPOTS.fromLake.x, z: SPOTS.fromLake.z, yaw: FS };

// Lord Vorlund's round of the Second Floor: where he stops, and what he says there.
const VORLUND_TOUR = [
  ['greathall', 'Vorlund, in the Great Hall: "My hall. The figures along the walls are older than the brides. Nobody touches them, and the brides keep them so that nobody needs to."'],
  ['gal2w', 'Vorlund, in the western gallery: "The dead in these walls are counted every night. The count has not changed in a very long time. If it does, I will know why before morning."'],
  ['capsule', 'Vorlund, at the bars: "The Black Capsule. What is behind the bars is alive, and there is a great deal of it. Mother Husk feeds it. Nobody else goes in, and nothing comes out."'],
  ['gal2e', 'Vorlund, in the eastern gallery: "The guards walk this way and back, all night and all day. If one of them stops, something has stopped it, and that has not happened either."'],
  ['stair2', 'Vorlund, at the stair down: "The Third Floor is colder, and its dead are older. I walk it every afternoon. The First I walk every morning."'],
  ['hall2', 'Vorlund, back on the landing: "That is my floor. Now you have seen it." He nods to you, once, and goes back to his hall.'],
];

// Each floor a guest can be taken to: its name, the standing it needs, its people, where you come out (by the
// Gate, from the stair above, from the stair below), where its Gate stands, its arches, and what you see.
// arches: { at (the arch's middle, in its wall), wall ('N' or 'S': which wall of the room it is in), to (a floor,
// or several to choose from) }.
export const FLOOR_ORDER = ['f1', 'f2', 'f3', 'f4', 'f5', 'f7', 'f8', 'f10', 'treasury'];
export const FLOOR_DEFS = {
  f1: { name: 'the First Floor', title: 'The First Floor', n: 1, rank: 3, H: DEEP_HOUSEHOLDS.f1, in: D.f1.in, gate: D.f1.gate, fromUp: D.f1.fromUp, fromDown: { x: 32, z: 263, yaw: FN },
    arches: [{ id: 'up', at: D.f1.up, wall: 'N', to: 'surface' }, { id: 'down', at: D.f1.down, wall: 'S', to: 'f2' }],
    bench: { x: 52, z: 229, label: 'Sit on a bench in the chapel and let an hour go by', name: 'a bench in the chapel' },
    seen: 'You were taken to the First Floor of the Great Tomb of Nazarick: the catacombs, where the stair from the surface comes down.',
    welcome: 'A hall of grey stone lit by lamps that give no smoke. In its north wall an arch of black stone stands at the foot of the stair from the surface, the dark standing in it: the way up to the mausoleum\'s doors on the grassland. A passage runs south from the hall into the catacombs, galleries with the dead walled into their sides, and rooms opening off them: a crypt, an ossuary, a chapel. Narrower ways open off the galleries here and there, into the old passages between them.\n\nSomething in a breastplate stands at the foot of the stair. It turns its skull to look at you, and does nothing else.' },
  f2: { name: 'the Second Floor', title: 'The Second Floor', n: 2, rank: 3, H: DEEP_HOUSEHOLDS.f2, in: D.f2.in, gate: D.f2.gate, fromUp: D.f2.fromUp, fromDown: D.f2.fromDown,
    arches: [{ id: 'up', at: D.f2.up, wall: 'N', to: 'f1' }, { id: 'down', at: D.f2.down, wall: 'S', to: 'f3' }],
    seen: 'You walked the Second Floor of the Great Tomb of Nazarick: its Great Hall of candles and pale figures, and the barred door of the Black Capsule.',
    welcome: 'You come out on a landing of grey stone, the arch of the stair from the First Floor at your back. A passage runs south between walls of bone. Off it to the west, through a tall door, candlelight moves on marble: a great hall. Off it to the east, a short passage ends in iron bars, and behind the bars, in the dark, the floor is moving. Either side of the stair down at the far end, narrow ways open off the last gallery into the old passages.' },
  f3: { name: 'the Third Floor', title: 'The Third Floor', n: 3, rank: 3, H: DEEP_HOUSEHOLDS.f3, in: D.f3.in, gate: D.f3.gate, fromUp: D.f3.fromUp, fromDown: D.f3.fromDown,
    arches: [{ id: 'up', at: D.f3.up, wall: 'N', to: 'f2' }, { id: 'down', at: D.f3.down, wall: 'S', to: 'f4' }],
    seen: 'You walked the Third Floor of the Great Tomb of Nazarick, the deepest of its catacombs, where its stair goes down to the Underground Lake.',
    welcome: 'The Third Floor is colder than the two above it. The passage south from the landing is the same grey stone between the same walls of bone, but the rooms off it are larger: a pit heaped with the bones of a multitude, a hall of black pillars, vaults with their coffins sealed. Something in grey rags drifts across the end of a gallery and is gone.\n\nAt the far end of the floor, the stair goes down to the Fourth Floor.' },
  f4: { name: 'the Fourth Floor', title: 'The Fourth Floor', n: 4, rank: 3, H: DEEP_HOUSEHOLDS.f4, in: lake, gate: SPOTS.lakeGuestGate, fromUp: lake, fromDown: lake,
    arches: [{ id: 'arch', at: { x: 114, z: 70 }, wall: 'N', to: ['f3', 'f5'] }],
    seen: 'You stood on the shore of the Underground Lake on the Fourth Floor of the Great Tomb of Nazarick.',
    welcome: 'The dark lets you out at the end of a long black lake, in a cavern whose roof is lost overhead. Lanterns stand on posts along the shore, and their lights lie on the water without moving. Nothing breaks the surface. A thin figure in a dripping coat goes along the shore with a long pole, seeing to the lamps, and stops now and then to look at the water.\n\nThe arch behind you leads both ways: up the stair to the Third Floor, or down to the Fifth.' },
  f5: { name: 'the Fifth Floor', title: 'The Fifth Floor', n: 5, rank: 3, H: DEEP_HOUSEHOLDS.f5, in: { ...SPOTS.fifthIn, yaw: FN }, gate: SPOTS.fifthGate, fromUp: fromLake, fromDown: fromLake,
    arches: [{ id: 'lake', at: { x: SPOTS.gateLake.x, z: SPOTS.gateLake.z }, wall: 'N', to: 'f4' }],
    seen: 'You walked the Glacier, the Fifth Floor of the Great Tomb of Nazarick: its dome and crystals, and the house of ice called the Frozen Prison.',
    welcome: 'Snow, under a white sky, a long way underground; the cold takes your breath. West across the snow stands the row of ice cells you may remember. South, a dome of white snow in layered bands like a wasp\'s nest turned over, ringed by six tall crystals with women in white moving between them: Snowball Earth, where the floor\'s Guardian lives. North, a house of two storeys, all its boards and windows sheathed in ice, its door frozen shut, and a ragged shape hanging in the air before it; most hours an old man in white fur sits in a chair on its porch.\n\nThe arch at the north end of the snow leads down to the Fourth Floor.' },
  f7: { name: 'the Seventh Floor', title: 'The Seventh Floor', n: 7, rank: 4, H: DEEP_HOUSEHOLDS.f7, in: D.f7.in, gate: D.f7.gate, fromDown: D.f7.fromDown,
    arches: [{ id: 'down', at: D.f7.down, wall: 'S', to: 'f8' }],
    seen: 'You crossed the lava of the Seventh Floor of the Great Tomb of Nazarick to the steps of its temple.',
    welcome: 'Heat, like opening an oven. You stand on a landing of stone in a cavern of black rock, lit red from below: a river of lava crosses it, slow and bright, between low walls, with a bridge over it. Beyond the river, at the far end of the cavern, a temple of red stone stands under a black roof, braziers burning between its columns.\n\n(The lava here is hot, not deadly. Keep off it all the same.)' },
  f8: { name: 'the Eighth Floor', title: 'The Eighth Floor', n: 8, ring: true, H: DEEP_HOUSEHOLDS.f8, in: D.f8.in, gate: D.f8.gate, fromUp: D.f8.fromUp,
    arches: [{ id: 'up', at: D.f8.up, wall: 'N', to: 'f7' }],
    bench: { x: 147, z: 289, label: 'Sit under the cherry trees and let an hour go by', name: 'the cherry trees' },
    seen: 'You walked the Eighth Floor of the Great Tomb of Nazarick, the floor almost nobody is allowed onto.',
    welcome: 'Open sky, of all things, and wind. The Eighth Floor is a wilderness: bare earth and grit, broken rock, dead trees, as far as the walls of rock round it. In the middle of it stands one tree, alive, enormous, green. In the far corner there is pink: cherry trees in blossom round a little shrine.\n\nIt is very quiet. Far off, a knight in white walks the edge of the wilderness and does not come to meet you. Under the great tree, something small and green is busy at the roots, and someone is sweeping the shrine.' },
  f10: { name: 'the Tenth Floor', title: 'The Tenth Floor', n: 10, rank: 4, H: DEEP_HOUSEHOLDS.f10, in: SPOTS.hallIn, gate: SPOTS.hallGate, arches: [],
    seen: 'You were let into the Hall of Statues on the Tenth Floor of the Great Tomb of Nazarick, and the Great Library beside it.',
    welcome: 'White marble and gold: the Hall of Statues, with a red carpet running away up it to the great doors of the Throne Room, with a Death Knight standing either side of them. In the alcoves down both walls stand statues; two of them are not statues, and turn their heads.\n\nHalfway down the west wall a passage leads to a door framed in gold, and two golems of stone stand at it: Ashurbanipal, the Great Library.' },
  treasury: { name: 'the Treasury', title: 'The Treasury', n: 11, ring: true, H: DEEP_HOUSEHOLDS.treasury, in: D.treasury.in, gate: D.treasury.gate, arches: [],
    seen: 'The Ring of Ainz Ooal Gown took you into the Treasury of the Great Tomb of Nazarick.',
    welcome: 'Gold. The Ring brings you into an anteroom of white marble, and beyond it lies a hall heaped with gold coin, in drifts and dunes higher than your head, either side of a way kept clear down the middle. Racks of weapons and stands of armour line the way, and chests, closed. At the far end a door of black and gold stands shut.\n\nSomewhere among the heaps something is clicking, steadily, like beads on an abacus.' },
};
for (const [id, d] of Object.entries(FLOOR_DEFS)) { d.id = id; d.fromUp ||= d.in; d.fromDown ||= d.in; }

// Whether a guest may go to a floor: a standing high enough, or the Ring (the Eighth Floor and the Treasury: only
// the Ring).
export function mayVisit(S, id) {
  const d = FLOOR_DEFS[id];
  if (!d) return false;
  if (NZ.ringBearer(S)) return true;
  if (INV.forcedIn(S)) return !d.ring; // forced in past the watch (rpg/invasion.js): every floor but the Ring's
  return !d.ring && NZ.naz(S).rank >= d.rank;
}
export const needs = (id) => (FLOOR_DEFS[id].ring ? 'one who wears the Ring of Ainz Ooal Gown' : `a ${NZ.RANKS[FLOOR_DEFS[id].rank].name} or higher, or one who wears the Ring of Ainz Ooal Gown`);

// Who on each floor will tell a guest where its Guardian (or its keeper) is, and what they are asked.
const ASK_AFTER = {
  frostdome: ['Where is the master of this floor?', 'cocytus'], frostnorth: ['Where is the master of this floor?', 'cocytus'], frostsouth: ['Where is the master of this floor?', 'cocytus'],
  halvard: ['Who works inside the Frozen Prison?', 'neuronist'], wick: ['And the Guardian of this floor?', 'gargantua'], vorlund: ['Where is the Guardian of these floors?', 'shalltear'],
  orvhal: ['Where is the master of this floor?', 'demiurge'], tegmen: ['Where is the Guardian of this floor?', 'victim'], hollis: ['Where is the Guardian of this floor?', 'victim'],
  tallyman: ['Who keeps the Treasury beyond the door?', 'pandora'], mehren: ['Where is the Overseer?', 'albedo'],
};
// What an errand is called, and the quest it goes in your log as (sim/quests.js kind 'errand').
const errandName = (p) => { const n = p.name.split(',')[0]; return n.startsWith('The ') ? 't' + n.slice(1) : n; };
function errandQuest(S, x, from, to) {
  const tn = errandName(to), floorName = FLOOR_DEFS[x.toFloor].name, fn = errandName(from);
  return { id: `errand_${x.id}_${dayOf(S.t)}`, kind: 'errand', errand: x.id, title: `An errand for ${fn.replace(/^the /, 'The ')}`, giver: 'tomb', giverName: fn,
    desc: `${fn.replace(/^the /, 'The ')} asked you to ${x.word ? 'take' : 'carry'} ${x.what} to ${tn}, on ${floorName} of the Tomb.`,
    target: { who: x.to, floor: x.toFloor, name: tn, floorName }, deadline: S.t + ERRAND_DAYS * DAY, reward: { favor: x.favor, coin: x.coin || 0 }, progress: 0, state: 'offered' };
}

// The verse the Treasury's black door opens to (the story's reference pages: a Latin verse of the Emerald Tablet),
// and the ones a guest might try instead (this game's own: other Latin, none of it from the Tablet).
export const TREASURY_VERSE = 'Ascendit a terra in coelum, iterumque descendit in terram, et recipit vim superiorum et inferiorum.';
const WRONG_VERSES = ['Per aspera ad astra, et per tenebras ad lucem.', 'Sic transit gloria mundi.', 'Fiat lux, et facta est lux.'];
// The floors with the old passages and their traps (world/deep.js MAZES, TRAPS).
// ------------------------------------------------------------------ the Treasury: under the silk, the gold, the racks
// Which of the guild's World Items lies under the black silk on which pedestal of the Mausoleum: data/treasure.js
// UNDER_SILK, where the item cards can read it too.
export { UNDER_SILK };
const onPedestal = (k) => UNDER_SILK[k] || UNDER_GLASS[k] || null;
export const AVATARA_GUARD = 3; // how many come down out of their alcoves for a hand on the silk (this game's)
// A handful of the gold, which the Tallyman logs against your name: the first few cost favour; one more than that,
// or one taken by a guest the Tomb has no favour left for, is theft. (All this game's.)
export const GOLD_HANDFUL = 5000, GOLD_FAVOR = 20, GOLD_LIMIT = 3;
// Pandora's Actor signs out one piece of the guild's gear at a time from the Hall of Arms, for a week (this game's).
export const LOAN_DAYS = 7;
const VICTIM_AT = { x: 108, z: 286, yaw: Math.PI }; // on the Eighth Floor, a little way from the foot of the stair
// The guild's gear on the racks that a guest might be lent: the pieces of the Tomb's gifts (data/treasure.js) that
// are worn or held, and not already yours.
export function loanable(S) {
  return TREASURY_GIFTS.filter((id) => ITEMS[id]?.slot && !ITEMS[id].worldItem && !S.canonGot?.[id] && !CH.invCount(S.inv, id) && !Object.values(S.player.equip || {}).includes(id));
}
// Take a piece back from whoever of your party has it (worn or carried); true if it was found.
export function takeBack(g, id) {
  if (CH.invRemove(g.S.inv, id, 1)) return true;
  for (const c of g.partyChars()) for (const [k, v] of Object.entries(c.equip || {})) if (v === id) { c.equip[k] = null; g.refreshPlayerModel?.(); return true; }
  return false;
}
// A loan not brought back: Pandora's Actor comes through a Gate for it (game.js nazarickDaily). Returns what was said.
export function loanDue(g) {
  const S = g.S, N = NZ.naz(S), L = N.borrowed;
  if (!L || S.t < L.due) return null;
  const name = ITEMS[L.id]?.name || L.id, had = takeBack(g, L.id);
  N.borrowed = null;
  NZ.addFavor(S, had ? -20 : -40);
  if (!had) N.loanLost = (N.loanLost || 0) + 1;
  const text = had
    ? `A Gate opens beside you, and Pandora's Actor steps out of it with his ledger under one arm. "${name}. Signed out ${LOAN_DAYS} days ago. Due back yesterday." He takes it, bows, and is gone. (−20 favour with the Tomb.)`
    : `A Gate opens beside you, and Pandora's Actor steps out of it with his ledger under one arm. "${name}," he says, and waits. You do not have it. He writes something in the ledger for a long time, and steps back into the Gate without a bow. (−40 favour with the Tomb.)`;
  g.journal(text, true);
  return text;
}

export const TRAP_FLOORS = ['f1', 'f2', 'f3'];
// Who may go into the Throne Room as a guest: one who wears the Ring, or the Tomb's Honoured Servant.
export const THRONE_RANK = 4;
export const mayEnterThrone = (S) => !NZ.intruder(S) && (NZ.ringBearer(S) || NZ.naz(S).rank >= THRONE_RANK);
// A guest's chance to see a trap before stepping on it: whoever in the party has the best eye for it (lockpicking,
// a thief's training, wisdom).
export function trapEye(g) {
  return Math.min(0.85, Math.max(...g.partyChars().map((c) => 0.15 + (c.skills?.lockpicking || 0) * 0.005 + (c.classes && g.thiefish(c) ? 0.3 : 0) + Math.max(0, CH.effAttrs(c).wis - 10) * 0.02)));
}

export class TombFloor extends Household {
  constructor(v, d) { super(v, d.H, { prefix: `n${d.id}_`, tag: 'floorFolk' }); this.D = d; this.rolled = {}; this.spotted = {}; this.onTrap = null; }

  spawn() {
    this.closing = false;
    this.refresh(true);
    const b = this.D.bench, id = `bench_${this.D.id}`;
    if (b && !this.v.find(id)) {
      const e = this.v.put(null, { x: b.x, y: BASE + 1, z: b.z }, { model: new THREE.Group(), talk: b.label, id, name: b.name, reach: 1.8 });
      e.state = 'mark'; e.floorBench = true;
    }
    for (const t of TRAPS) if (t.floor === this.D.id && this.spotted[t.id]) this.trapMark(t);
    if (this.D.id === 'treasury') this.spawnTreasury();
    this.things();
  }
  // Who of the story stands on this floor just now, by their day (data/named_days.js): Cocytus on the Glacier's snow
  // or at home in Snowball Earth; on the Tenth Floor, Albedo in the Throne Room. Put again whenever time goes by.
  things() {
    const S = this.S, id = this.D.id;
    if (id === 'f5') {
      this.v.drop('cocytus_f5');
      const w = namedAt('cocytus', S.t, S.arcsDone), at = NZ.isFallen(S, 'cocytus', S.t) ? null : cocytusOnSnow(S.t, S.arcsDone) ? SPOTS.cocytus : /dome/.test(w?.[0] || '') ? SPOTS.cocytusHome : null;
      if (at) { const e = this.v.put('cocytus', at, { talk: 'Speak to Cocytus', id: 'cocytus_f5', name: 'Cocytus' }); e.floorThing = { kind: 'cocytus', home: at === SPOTS.cocytusHome }; }
    }
    // Shalltear in the Great Hall of her Second Floor while her day has her on her floors; Demiurge in his temple when
    // he is in his study (where on the floor each stands is this game's own)
    if (id === 'f2') {
      this.v.drop('shalltear_f2');
      const w = namedAt('shalltear', S.t, S.arcsDone), here = /^on her floors|on the Second Floor|First, Second and Third/.test(w?.[0] || '');
      if (here && !NZ.isFallen(S, 'shalltear', S.t)) { const e = this.v.put('shalltear', { x: 86, y: BASE + 1, z: 233, yaw: -Math.PI / 2 }, { talk: 'Speak to Shalltear Bloodfallen', id: 'shalltear_f2', name: 'Shalltear Bloodfallen' }); e.floorThing = { kind: 'shalltear' }; }
    }
    if (id === 'f7') {
      this.v.drop('demiurge_f7');
      const w = namedAt('demiurge', S.t, S.arcsDone);
      if (/study on the Seventh/.test(w?.[0] || '') && !NZ.isFallen(S, 'demiurge', S.t)) { const e = this.v.put('demiurge', { x: 41, y: BASE + 1, z: 338, yaw: Math.PI / 2 }, { talk: 'Speak to Demiurge', id: 'demiurge_f7', name: 'Demiurge' }); e.floorThing = { kind: 'demiurge' }; }
    }
    if (id === 'f8') {
      this.v.drop('victim_f8');
      const w = namedAt('victim', S.t, S.arcsDone);
      if (w?.[2]?.id === 'stair' && !NZ.isFallen(S, 'victim', S.t)) { const e = this.v.put('victim', { ...VICTIM_AT, y: BASE + 1 }, { talk: 'Look at Victim', id: 'victim_f8', name: 'Victim', reach: 3.6, dy: 1 }); e.floorThing = { kind: 'victim' }; }
    }
    if (id === 'f10') {
      this.v.drop('albedo_f10');
      const w = namedAt('albedo', S.t, S.arcsDone);
      if (/Throne Room/.test(w?.[0] || '') && !NZ.isFallen(S, 'albedo', S.t)) { const e = this.v.put('albedo', SPOTS.albedo, { talk: 'Speak to Albedo', id: 'albedo_f10', name: 'Albedo', reach: 4 }); e.floorThing = { kind: 'albedo' }; }
    }
  }
  // a marker you can talk to (a door, a pedestal, a trap you found)
  mark(at, label, id, thing, o = {}) {
    if (this.v.find(id)) return this.v.find(id);
    const e = this.v.put(null, { x: at.x, y: BASE + 1, z: at.z, yaw: at.yaw ?? 0 }, { model: o.model || new THREE.Group(), talk: label, id, name: o.name || label, reach: o.reach || 2 });
    e.state = 'mark'; e.floorThing = thing;
    return e;
  }
  // Death Knights and elder liches as the Tomb draws every one of them; everyone else from their own look.
  model(p) { return p.preset ? presetModel(p.preset, { seed: `tomb_${p.id}` }) : super.model(p); }
  // At ten at night the Pleiad on watch sends word through a Message, and a Gate opens to take you out.
  closingTime() {
    const g = this.g;
    this.v.say('A Message', 'A voice speaks inside your head, calm and clear: the maid on watch at the Ninth Floor\'s station. "The Tomb closes to guests for the night. A Gate is open for you."\n\nThe dark of a Gate is standing beside you.',
      [{ label: 'Step through the Gate', fn: () => g.warp('gate', () => g.leaveTomb('back')) }]);
  }
  use(e) {
    if (e.floorBench) return this.bench();
    if (e.floorFolk) return this.talk(e.floorFolk, e);
    const t = e.floorThing;
    if (!t) return;
    // the story's people here, to the Tomb's enemy: hostile, and not refused for that alone (game/tomb.js confront)
    if (t.kind === 'watch') return this.watchTalk(t.who, e);
    // Pandora's Actor, to the Tomb's enemy: his bargain if it stands; the watch's fight if he still carries the Treasury
    if (t.kind === 'pandora' && this.v.hostile && TR.hasPact(this.S)) return this.pactMenu();
    if (t.kind === 'pandora' && this.v.hostile && !TR.treasuryLost(this.S)) return this.watchMeets();
    if (['cocytus', 'albedo', 'pandora', 'shalltear', 'demiurge'].includes(t.kind) && this.v.hostile && !INV.wonOver(this.S, t.kind, this.S.t)) return this.v.confront(this.v.personOf(e), () => this.use(e));
    if (t.kind === 'cocytus') return this.cocytus(e);
    if (t.kind === 'albedo') return this.albedo(e);
    if (t.kind === 'shalltear') return this.shalltear(e);
    if (t.kind === 'demiurge') return this.demiurge(e);
    if (t.kind === 'trap') return this.v.say('A trap', `${t.trap.kind === 'pit' ? 'A plate in the floor, set a little lower than the stones round it, with a faint ring of runes cut in its edge: step on it and the floor goes out from under you.' : t.trap.kind === 'blade' ? 'A plate in the floor, and a line of slits in the walls either side of it at the height of your ribs. You can see the edges of the blades in the dark of them.' : 'A plate in the floor with a wire running from it into the wall. Somewhere behind the stones there are bells.'}\n\nNow you know it is there, you can step round it.`);
    if (t.kind === 'door') return this.blackDoor();
    if (t.kind === 'pandora') return this.pandora(e);
    if (t.kind === 'pedestal') return this.pedestal(t.k);
    if (t.kind === 'gold') return this.gold();
    if (t.kind === 'rack') return this.rack();
    if (t.kind === 'victim') return this.victim();
    if (t.kind === 'avatara') return this.v.say('An Avatara', `A golem standing in its alcove in the likeness of one of the Supreme Beings, holding that one's old weapon, and very still. There are thirty-seven of them down the walls of the Mausoleum. The master made them himself, for his friends who left.${NZ.ringBearer(this.S) ? '\n\nIts head has turned. It is looking at your hand: at the Ring.' : ''}\n\n(What the Avatara are, and that they strike at anyone who wears the Ring here, is from the story's reference pages; how each one looks is not drawn in this game.)`);
  }
  // What the Tomb's own residents (data/deep_folk.js) do for a guest. The gifts and the hours they spend with you are
  // once a day each; the tour, Orvhal's accounts and the Tallyman's count are any time.
  extras(id, e, w, opts, back) {
    const S = this.S, N = NZ.naz(S), day = dayOf(S.t), done = (N.deepHelp ||= {}), busy = !!(w?.meeting || w?.kind === 'sleep');
    const once = (label, fn) => opts.push({ label, off: done[id] === day, fn: () => { if (done[id] === day) return this.menu(id, e, '"Tomorrow," they say.'); done[id] = day; this.menu(id, e, fn()); } });
    const party = this.g.partyChars();
    if (id === 'vorlund' && this.D.id === 'f2') opts.push({ label: 'Would you show me the floor?', off: N.vorlundTour === day || busy, fn: () => this.tour(e) });
    if (id === 'husk') once('Ask for something against poison', () => { CH.invAdd(S.inv, 'antidote', 1); return `Mother Husk rummages in her apron and brings out a little stoppered bottle. "The little ones bite. This is for when they do. Or when anything else does."\n\n(You received: ${ITEMS.antidote.name}.)`; });
    if (id === 'wick') once('Sit by the water with him for an hour', () => this.hour(() => party.forEach((c) => { c.sp = CH.derived(c).maxSp; }),
      'You sit on the shore beside Wick and watch the lamps lie on the black water. Neither of you says anything. It is the most restful hour you can remember.\n\n(An hour goes by. Everyone in your party has their SP back.)'));
    if (id === 'halvard') once('Ask him to read the frost for you', () => {
      const c = this.g.chestHint();
      return c ? `Halvard breathes on the nearest pane of ice and watches the frost creep back over it, his lips moving. "The frost has been in a box that nobody has opened," he says at last. "${c}"` : 'Halvard reads the frost a long time. "Every box the frost knows of has been opened," he says. "Well done, or bad luck. It does not say which."';
    });
    if (id === 'orvhal') opts.push({ label: 'Ask where you stand with the Tomb', fn: back(this.standing()) });
    if (id === 'tegmen') once('Ask for a leaf of the Great Tree', () => { CH.invAdd(S.inv, 'great_tree_leaf', 1); return `Tegmen chooses a leaf low on the Tree with great care, thanks the Tree, and picks it. "One a day. It doesn\'t mind one a day." He gives it to you in both hands.\n\n(You received: ${ITEMS.great_tree_leaf.name}.)`; });
    if (id === 'hollis') once('Ask her to say a prayer over you', () => { party.forEach((c) => { c.mp = CH.derived(c).maxMp; }); return 'Hollis lays down her broom, and puts her hand on each of your heads in turn, and says a few quiet words under the falling blossom. Nobody you know prays to whatever she prays to, but you feel it.\n\n(Everyone in your party has their MP back.)'; });
    if (id === 'mehren' && !busy) once('Read with him for an hour', () => {
      const got = this.hour(() => party.map((c) => { const r = CH.gainXP(c, Math.round(CH.xpToNext(CH.totalLevel(c) + c.pendingLevels) * 0.06)); return `${c.name} +${r.xp} XP${r.levels ? ' (a level to spend)' : ''}`; }));
      return `Mehren finds you something you can read without anything coming out of it, and sits across the table, and every so often leans over to explain a line. The hour goes quickly.\n\n(${got.join('; ')}.)`;
    });
    if (id === 'tallyman') opts.push({ label: 'Ask it to count your pack', fn: back(this.appraise()) });
    if (id === 'tallyman') opts.push({ label: 'Ask about the black door', fn: back(N.treasuryDoor ? '"Opened by you. Logged." It turns a page of its ledger. "Mind the room beyond the far door. Rings are not welcome in it. Logged in advance."' : '"The door opens to a verse," it says, in a voice like coins being counted. "Not to me. I count; I do not recite. The verse is kept in the Great Library on the Tenth Floor, with everything else that is kept. Archivist Mehren will know it. Logged: you asked."') });
    if (id === 'mehren' && !busy) opts.push({ label: 'Ask about the Treasury\'s door', fn: () => { N.verseKnown = true; this.menu(id, e, `Mehren does not need to look it up. He takes a pen and writes it out for you on a slip, in a fine old hand, and reads it aloud as he goes:\n\n"${TREASURY_VERSE}"\n\n"As above, so below," he says. "The door was made by one who liked the old books. Say it to the door, and say it properly. It does not like being guessed at."\n\n(You know the verse to the Treasury's black door.)`); } });
    if (!this.v.hostile) this.errands(id, e, busy, opts); // (the Tomb's work is for its guests)
    const m = ASK_AFTER[id];
    if (m) opts.push({ label: m[0], fn: back(this.whereIs(id, m[1])) });
  }
  // Where the story's people are now (data/named_days.js), as the floor's own residents tell a guest. Mostly in words:
  // the only people from the story put on these floors are Shalltear in the Great Hall of the Second, Demiurge in his
  // study on the Seventh, Cocytus on his snow, Albedo in the Throne Room and
  // Pandora's Actor in the Treasury, each where and when their day has them there (things, below).
  whereIs(id, who) {
    const w = namedAt(who, this.S.t, this.S.arcsDone), name = FOLK[who]?.name || who, p = this.H.F[id];
    if (NZ.isMinded(this.S, who)) return `${p.name.split(',')[0]} does not answer at once. "You know where ${name} is," they say at last, very quietly. "You have them. So does the master know it."`;
    if (NZ.onMission(this.S, who, this.S.t)) return `"${name} is out," says ${p.name.split(',')[0]}, "on a piece of work, and expected back when it is done."`;
    if (NZ.isFallen(this.S, who, this.S.t)) return `${p.name.split(',')[0]} does not answer at once. "${name} is dead," they say at last, very quietly. "Killed, out in the world. The master will raise ${name} again; he has said so. Until then the floor waits."`;
    if (who === 'gargantua') return '"The Guardian of this floor?" Wick looks out at the dark water a long time. "It stands where it stands. Its business is breaking walls, and there are no walls to break. Not mine to talk about to guests. I keep the lamps."';
    const tail = { cocytus: 'He is not at home to visitors.', demiurge: 'If you need him, you are already in more trouble than I can help you with.', victim: w?.[2]?.id === 'stair' ? 'It is not to be disturbed. It is not strong; that is not why.' : 'You will not meet it. Be glad of that, in the nicest way.', pandora: 'The door stays shut. Logged.' }[who] || '';
    return `${p.name.split(',')[0]} answers without having to think about it. "${name} is ${w[0]} just now, ${w[1]}.${tail ? ' ' + tail : ''}"\n\n(${name}'s days and orders are this game's own account, built on what the story says they do in the Tomb.)`;
  }

  // Errands between the floors (data/errands.js): what someone here would have you carry to another floor, and what
  // you have brought them from one.
  errands(id, e, busy, opts) {
    const g = this.g, S = this.S, N = NZ.naz(S), day = dayOf(S.t), p = this.H.F[id];
    for (const q of S.quests.filter((x) => x.state === 'active' && x.kind === 'errand' && x.target.who === id && x.target.floor === this.D.id)) {
      const x = ERRANDS.find((r) => r.id === q.errand);
      opts.unshift({ label: x.word ? `Give ${errandName(p)} the word from ${q.giverName}` : `Give ${errandName(p)} ${x.what}`, fn: () => {
        g.completeQuest(q);
        this.menu(id, e, `${x.give}\n\n(The errand is done: +${x.favor} favour with the Tomb.)`);
      } });
    }
    const carrying = S.quests.some((x) => x.state === 'active' && x.kind === 'errand'), asked = (N.errandAsked ||= {});
    for (const x of ERRANDS.filter((r) => r.from === id && r.fromFloor === this.D.id && mayVisit(S, r.toFloor))) {
      const to = FLOOR_DEFS[x.toFloor].H.F[x.to], why = carrying ? 'you are carrying something for someone already' : asked[x.id] === day ? 'not again today' : busy ? 'they are busy' : null;
      opts.push({ label: `Is there anything I can carry for you?${why ? ` (${why})` : ''}`, off: !!why, fn: () => {
        if (why) return this.menu(id, e, '"Not now."');
        asked[x.id] = day;
        this.chat(e, p.name, x.ask, [
          { label: x.word ? 'I will tell them.' : 'I will take it.', fn: () => { g.acceptQuest(errandQuest(S, x, p, to)); this.menu(id, e, `"Good." (${x.word ? 'Carry the word' : `Carry ${x.what}`} to ${errandName(to)}, on ${FLOOR_DEFS[x.toFloor].name}, within ${ERRAND_DAYS} days.)`); } },
          { label: 'Not today.', fn: () => this.menu(id, e, '"Another time, then."') },
        ]);
      } });
    }
  }
  // An hour spent with one of them: time goes by, then what it did, then the floor as it now is.
  hour(fn, text) {
    this.g.advanceTime(HOUR);
    const r = fn();
    this.refresh(true); this.things();
    return text ?? r;
  }

  // ------------------------------------------------------------------ the old passages and their traps
  // Each half second on the catacombs: whether you have seen a trap you have come near (once each, per visit), and
  // whether you have stepped on one you have not seen. Returns true when something happened.
  traps(P) {
    const S = this.S, id = this.D.id;
    for (const [n, t] of TRAPS.entries()) {
      if (t.floor !== id || this.rolled[t.id] || Math.abs(P.x - (t.x + 1)) > 3.2 || Math.abs(P.z - (t.z + 1)) > 3.2) continue;
      this.rolled[t.id] = true;
      if (hash2(n, dayOf(S.t), 4261) < trapEye(this.g)) { this.spotted[t.id] = true; this.trapMark(t); this.g.ui.toast('You stop. There is a plate set into the floor ahead, not quite like the stones round it: a trap.', 4500); }
    }
    const t = trapAt(id, Math.floor(P.x), Math.floor(P.z));
    if (!t) { this.onTrap = null; return false; }
    if (this.onTrap === t.id) return false;
    this.onTrap = t.id;
    if (this.spotted[t.id]) { this.g.ui.toast('You step round the plate you found.', 2500); return false; }
    this.spring(t);
    return true;
  }
  trapMark(t) {
    const m = new THREE.Group(), plate = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ color: 0x8a1c1c, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }));
    plate.rotation.x = -Math.PI / 2; plate.position.y = 0.03; m.add(plate);
    this.mark({ x: t.x + 1.0001, z: t.z + 1.0001 }, 'Look at the trap you found', 'trapmark_' + t.id, { kind: 'trap', trap: t }, { model: m, reach: 2.4 });
  }
  // A trap goes off under you.
  spring(t) {
    const g = this.g, S = this.S, N = NZ.naz(S), party = g.partyChars();
    this.spotted[t.id] = true; this.trapMark(t); // you know where it is now
    if (t.kind === 'blade') {
      for (const c of party) c.hp = Math.max(1, c.hp - Math.round(CH.derived(c).maxHp * 0.25));
      g.sfx?.('hit');
      return this.v.say('A trap', 'Something clicks under your foot. Blades come out of the walls on both sides at the height of your ribs, and go back in.\n\n(Everyone with you loses a quarter of their health.)');
    }
    if (t.kind === 'pit') {
      for (const c of party) c.hp = Math.max(1, c.hp - Math.round(CH.derived(c).maxHp * 0.1));
      const to = t.to;
      return this.v.say('A trap', `The floor goes out from under you. You fall, and keep falling, through a dark with no sides to it, and come down hard on stone somewhere else: a narrow passage much like the one you left, in a part of the catacombs you do not know.\n\n(A teleport trap: it has put you down in the old passages of ${FLOOR_DEFS[to.floor].name}. The fall cost everyone a little health.)`,
        [{ label: 'Get up', fn: () => g.warp('shadow', () => this.v.toFloor(to.floor, { x: to.x + 1.0001, z: to.z + 1.0001, yaw: 0, drop: true })) }]);
    }
    // the alarm: the floor's watch comes, and walks the guest back out of the passages
    const cost = N.alarmDay !== dayOf(S.t);
    if (cost) { N.alarmDay = dayOf(S.t); NZ.addFavor(S, -2); }
    const out = mazeExit(t.maze);
    g.sfx?.('error');
    return this.v.say('A trap', `A wire under your foot, and bells: behind the walls, in the walls, everywhere at once. Before the noise has died away there are skeletons in breastplates at both ends of the passage. They look at you, and at the guest's token you carry, and one of them points the way out with a finger of bone, and walks behind you until you are back in the gallery.${cost ? '\n\n(The floor\'s keepers will hear of this: −2 favour with the Tomb.)' : ''}`,
      [{ label: 'Go where it points', fn: () => g.placePlayer({ x: out.x, y: BASE + 1, z: out.z }, null) }]);
  }

  // ------------------------------------------------------------------ the Fifth Floor: Cocytus
  cocytus(e) {
    const S = this.S, N = NZ.naz(S), day = dayOf(S.t), home = e.floorThing.home, ring = NZ.ringBearer(S);
    NZ.meetFolk(S, ['cocytus']);
    const lesson = () => {
      N.cocytusLesson = day;
      const got = this.hour(() => this.g.partyChars().map((c) => { const r = CH.gainXP(c, Math.round(CH.xpToNext(CH.totalLevel(c) + c.pendingLevels) * 0.08)); return `${c.name} +${r.xp} XP${r.levels ? ' (a level to spend)' : ''}`; }));
      return this.v.say('Cocytus', `He takes a practice blade of ice from the rack and gives it to you, and takes nothing for himself. For an hour he shows you, with two of his four hands behind his back, every way your guard is open; and then, slowly, how to close each of them. He never strikes hard. He never needs to.\n\n"...ENOUGH. YOU. LISTEN. THAT. IS. RARE."\n\n(${got.join('; ')}.)`);
    };
    const opts = [
      { label: 'Ask about his weapons', fn: () => this.v.say('Cocytus', `${home ? 'He turns to the racks round the wall' : 'He lifts one of the four weapons he carries'}, and something in the clicking of his mandibles is almost warm. "EACH. WAS. GIVEN. BY. THE. SUPREME. BEING. WHO. MADE. ME. WARRIOR. TAKEMIKAZUCHI." He touches the hilt of a great blade. "THIS. ONE. IS. CALLED. GOD. SLAYING. EMPEROR. BLADE. I. HAVE. NOT. YET. FOUND. A. GOD. TO. TRY. IT. ON."` ) },
      { label: 'Ask about the way of the warrior', fn: () => this.v.say('Cocytus', '"A. WARRIOR. FIGHTS. FOR. HIS. MASTER. NOT. FOR. HIMSELF." A long pause; frost creeps out across the snow from his feet. "...AND. HE. DOES. NOT. KILL. A. BRAVE. ENEMY. WHEN. THE. MASTER. HAS. NO. NEED. OF. IT. THAT. I. LEARNED. AT. THE. LAKE."') },
      { label: `Ask him for a lesson in arms (an hour)${N.cocytusLesson === day ? ' (not again today)' : ''}`, off: N.cocytusLesson === day, fn: () => (N.cocytusLesson === day ? this.v.say('Cocytus', '"TOMORROW."') : lesson()) },
    ];
    this.talkTo(opts, 'cocytus', 'Cocytus', () => this.cocytus(e));
    opts.push(...this.v.workOpts(this.v.personOf(e), () => this.cocytus(e)), ...this.v.mindOpts(this.v.personOf(e), () => this.cocytus(e)), this.v.attackOpt(this.v.personOf(e)));
    opts.push({ label: 'Leave him be', fn: () => null });
    this.v.say('Cocytus', home
      ? `Snowball Earth is colder inside than out. The light comes down white through the layers of the dome, onto racks of weapons round its wall and armour on stands, and in the middle of it all the insect warrior stands perfectly still, in pale blue armour of his own shell, four arms folded. ${ring ? 'When he sees the Ring he goes down on one knee in the snow, all four hands to the floor.' : 'He turns his head to you.'}\n\n"${ring ? 'ONE. WHO. BEARS. THE. RING. IN. MY. HOUSE. WHAT. IS. YOUR. WILL."' : 'A. GUEST. IN. MY. HOUSE." The cold coming off him makes your eyes water. "SPEAK."'}`
      : `The insect warrior stands on the snow south of his dome, ${ring ? 'and kneels when he sees the Ring on your hand.' : 'and turns his head to you. Frost spreads across the snow from his feet.'}\n\n"${ring ? 'YOUR. WILL."' : 'GUEST. SPEAK."'}`, opts);
  }

  // ------------------------------------------------------------------ the Second Floor: Shalltear, and the Seventh: Demiurge
  shalltear(e) {
    const S = this.S, ring = NZ.ringBearer(S);
    NZ.meetFolk(S, ['shalltear']);
    const opts = [
      { label: 'Ask about these floors', fn: () => this.v.say('Shalltear', '"The First, the Second and the Third. All mine." She turns the parasol on her shoulder. "Whoever comes uninvited comes to me first, de arinsu. Hardly any of them get as far as being interesting."') },
      { label: 'Ask about her Vampire Brides', fn: () => this.v.say('Shalltear', '"My girls? They do as they are told, and they do it prettily." One of them, across the hall, finds something to dust. "You may look. You may not borrow."') },
    ];
    this.talkTo(opts, 'shalltear', 'Shalltear Bloodfallen', () => this.shalltear(e));
    const who = this.v.personOf(e);
    opts.push(...this.v.workOpts(who, () => this.shalltear(e)), ...this.v.mindOpts(who, () => this.shalltear(e)), this.v.attackOpt(who), { label: 'Take your leave', fn: () => null });
    this.v.say('Shalltear', `Shalltear Bloodfallen is coming down the Great Hall between the tombs with her parasol up, under a roof, as if she were out for the air. ${ring ? 'She sees the Ring on your hand, stops, and sinks into a curtsey. "My. Do forgive me, de arinsu. What may I do for you?"' : 'She looks you over from your boots up, and smiles with her mouth shut. "A guest. On my floors. How brave of you, de arinsu."'}`, opts);
  }
  demiurge(e) {
    const S = this.S, N = NZ.naz(S), ring = NZ.ringBearer(S);
    NZ.meetFolk(S, ['demiurge']);
    const opts = [
      { label: 'Ask what he is working on', fn: () => this.v.say('Demiurge', '"Contingencies." He squares a stack of papers that was already square. "Our master sees ten thousand years ahead. The least I can do is see to next month."') },
      { label: 'Ask what he thinks of you', fn: () => this.v.say('Demiurge', `"You?" He considers it honestly, which is worse. "${N.rank >= 3 ? 'You have been useful, more than once. That is rarer than you would think, and I do not say it to be kind.' : N.rank >= 1 ? 'Promising. I have a drawer for the promising. Some of them come out of it again.' : 'I have not yet needed to. Do let us keep it so.'}"`) },
    ];
    const who = this.v.personOf(e);
    opts.push(...this.v.workOpts(who, () => this.demiurge(e)), ...this.v.mindOpts(who, () => this.demiurge(e)), this.v.attackOpt(who), { label: 'Leave him to his papers', fn: () => null });
    this.v.say('Demiurge', `Demiurge is standing at his desk with a pen in his hand, his silver tail moving slowly behind him. ${ring ? 'He sees the Ring, puts the pen down, and bows with one hand to his chest. "How may I be of service?"' : '"Ah. A visitor." He does not put down the pen. "Do sit. Not there."'}`, opts);
  }

  // ------------------------------------------------------------------ the Treasury: the black door, and beyond
  spawnTreasury() {
    const T = DEEP_SPOTS.treasury;
    this.mark(T.door, 'The black door', 'tdoor', { kind: 'door' }, { reach: 2.6 });
    if (!NZ.isFallen(this.S, 'pandora', this.S.t)) {
      const pa = this.v.put('pandora', { ...T.pandora, y: BASE + 1 }, { talk: 'Speak to Pandora\'s Actor', id: 'pandora_t', name: 'Pandora\'s Actor' });
      pa.floorThing = { kind: 'pandora' };
    }
    for (const [k, q] of PEDESTALS.entries()) this.mark({ x: q.x + (q.x < 177 ? 1 : -1), z: q.z }, 'Look at the pedestal', 'ped' + k, { kind: 'pedestal', k }, { reach: 2.2 });
    for (const [k, a] of AVATARA.entries()) this.mark({ x: a.side === 'W' ? 171 : 183, z: a.z + 0.5, yaw: a.side === 'W' ? Math.PI / 2 : -Math.PI / 2 }, 'Look at the Avatara', 'ava' + k, { kind: 'avatara' }, { reach: 1.8 });
    // the heaps of gold, by the way down the middle; and the racks down the walls of the Hall of Arms
    if (!TR.treasuryLost(this.S)) for (const [k, [mx, mz]] of MOUNDS.entries()) this.mark({ x: mx < 177 ? 176 : 178, z: mz }, 'Look at the gold', 'gold' + k, { kind: 'gold' }, { reach: 2.4 });
    for (const [k, at] of [{ x: 169, z: 324 }, { x: 169, z: 329 }, { x: 185, z: 324 }, { x: 185, z: 328 }].entries()) this.mark(at, 'Look at the racks', 'rack' + k, { kind: 'rack' }, { reach: 2.2 });
    this.spawnWatch(); // the watch of four (game/treasury.js)
  }
  blackDoor() {
    const g = this.g, S = this.S, N = NZ.naz(S), day = dayOf(S.t);
    if (this.doorOpen) return this.v.say('The black door', 'It stands open, as if it had never been anything but an opening in the wall.');
    if (N.verseWrong === day) return this.v.say('The black door', 'You spoke a verse to it today, and it was the wrong one. It does not hear you again today.');
    const verses = [TREASURY_VERSE, ...WRONG_VERSES].sort((a, b) => hash2(day, a.length, 4263) - hash2(day, b.length, 4263));
    const open = () => {
      for (let y = BASE + 1; y <= TREASURY_DOOR.top; y++) for (let x = TREASURY_DOOR.x0; x <= TREASURY_DOOR.x1; x++) g.world.setBlock(x, y, TREASURY_DOOR.z, 0);
      this.doorOpen = true; g.sfx?.('cast');
      if (!N.treasuryDoor) { N.treasuryDoor = true; g.journal('You spoke the verse of the Emerald Tablet to the black door at the end of the Treasury of Nazarick, and it opened.', true); }
      this.v.say('The black door', 'The black of the door goes thin, like smoke, and then it is not there at all. Beyond it, lamps come up one by one down a hall of arms and armour; and in the middle of the hall someone in a uniform of dull yellow-brown springs to attention, heels together, and throws you a salute that ends in a flourish of the glove.');
    };
    const say = (v) => {
      if (v === TREASURY_VERSE) return open();
      N.verseWrong = day; g.sfx?.('error');
      this.v.say('The black door', 'You say it. Nothing happens. Somewhere back among the gold, the clicking stops for a moment, and then starts again.\n\n(The door does not hear you again today.)');
    };
    this.v.say('The black door', `A door of black stone in a frame of gold, taller than two men, without a handle or a hinge or a keyhole. It is perfectly smooth, and it is waiting to be told something.${N.verseKnown ? '\n\n(You know the verse: Mehren read it to you in the Great Library.)' : '\n\n(It opens to a verse. Speak the wrong one and it will not hear you again today. The Tallyman, or the Great Library, may know which.)'}`,
      [...verses.map((v) => ({ label: `"${v}"${N.verseKnown && v === TREASURY_VERSE ? ' (the verse from the Library)' : ''}`, fn: () => say(v) })), { label: 'Leave it', fn: () => null }]);
  }
  pandora(e) {
    const g = this.g, S = this.S, ring = NZ.ringBearer(S), held = !!this.ringHeld;
    NZ.meetFolk(S, ['pandora']);
    const opts = [
      { label: 'What is this place?', fn: () => this.v.say('Pandora\'s Actor', '"The Hall of Arms!" He spreads his arms to take in the racks. "The arms and armour of the Supreme Beings\' collection, kept in perfect order by yours truly. And through there," a gloved finger, very solemn now, toward the doorway in the far wall, "the Mausoleum. Where the Avatara stand. Where the Supreme Beings who left us are remembered." He clicks his heels. "Wenn es meines Gottes Wille!"') },
      { label: 'Who are you?', fn: () => this.v.say('Pandora\'s Actor', '"Pandora\'s Actor, Area Guardian of the Treasury, created by the Supreme One himself, Lord Ainz Ooal Gown!" A salute. "I keep the Treasury\'s accounts, and its door, and its dead. And I can take the form of any of the Forty-One, and use what they could use, a little less well." He sweeps off his cap. "But only when Lord Ainz wishes it."\n\n(What he is and what he can do is from the story\'s reference pages; his lines are written for this game.)') },
    ];
    if (ring) opts.push({ label: 'Give him the Ring to hold', fn: () => this.holdRing() });
    if (held) opts.push({ label: 'Ask for the Ring back', fn: () => { this.giveRingBack(); this.v.say('Pandora\'s Actor', '"Of course!" He returns it on the palm of his glove, with a bow. "Mind you take it off again before you go in there."'); } });
    const L = NZ.naz(S).borrowed;
    if (L) opts.push({ label: `Give back ${ITEMS[L.id].name}`, fn: () => this.giveBack() });
    if (TR.hasPact(S)) opts.push({ label: TR.pactReady(S, S.t) ? 'Today\'s piece of the Treasury (your bargain)' : 'Your bargain (today\'s piece had)', fn: () => this.pactMenu() });
    opts.push(...this.v.workOpts(this.v.personOf(e), () => this.pandora(e)), ...this.v.mindOpts(this.v.personOf(e), () => this.pandora(e)));
    opts.push(this.v.hostile ? { label: 'Attack', fight: true, fn: () => this.watchMeets() } : { label: 'Attack', fight: true, fn: () => this.watchAttack() });
    opts.push({ label: 'Leave him to his accounts', fn: () => null });
    this.v.say('Pandora\'s Actor', `The figure in the uniform of dull yellow-brown bows very deep, with a flourish of his cap. His face is a smooth egg with three dark holes in it.${ring ? ' "One who wears the Ring! Welcome, welcome, to the Hall of Arms." Then, quite seriously: "A word, if I may. The Avatara in there strike at anyone who walks among them wearing the Ring. Anyone at all. Leave it with me, and take it back on the way out."' : held ? ' "Your Ring is quite safe with me," he says, patting his breast pocket.' : ' "A guest! How wonderful. Do look round."'}`, opts);
  }
  // Pandora's Actor keeps the Ring while you go among the Avatara, and gives it back when you come out (or leave).
  holdRing() {
    const g = this.g, S = this.S, slot = ['acc1', 'acc2'].find((k) => rootOf(S.player.equip[k]) === 'ring_aog');
    if (!slot) return null;
    NZ.naz(S).ringHeldId = S.player.equip[slot]; // (as tempered and worked, to be given back the same)
    S.player.equip[slot] = null; this.ringHeld = slot; NZ.naz(S).ringWithPandora = slot;
    g.refreshPlayerModel?.();
    return this.v.say('Pandora\'s Actor', 'You draw it off and put it in his glove. He holds it up to the lamps for a moment, as if it were the most beautiful thing he has ever seen, and then tucks it into his breast pocket and pats it. "Quite safe. Go on, then. They will not look at you twice."');
  }
  giveRingBack(quiet = true) {
    const g = this.g, S = this.S, slot = this.ringHeld || NZ.naz(S).ringWithPandora;
    if (!slot) return;
    const ring = NZ.naz(S).ringHeldId || 'ring_aog';
    if (!S.player.equip[slot]) S.player.equip[slot] = ring; else CH.invAdd(S.inv, ring, 1);
    this.ringHeld = null; NZ.naz(S).ringWithPandora = null; NZ.naz(S).ringHeldId = null;
    g.refreshPlayerModel?.();
    if (!quiet) g.ui.toast('Pandora\'s Actor gives you back the Ring at the door, with a bow.', 4000);
  }
  // In the Mausoleum wearing the Ring: the Avatara come down out of their alcoves.
  avataraStrike() {
    const g = this.g, S = this.S, T = DEEP_SPOTS.treasury;
    for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.05));
    g.placePlayer({ x: T.mausBack.x, y: BASE + 1, z: T.mausBack.z }, T.mausBack.yaw);
    g.sfx?.('hit');
    g.journal('You walked into the Mausoleum of the Treasury of Nazarick wearing the Ring of Ainz Ooal Gown, and the Avatara came down out of their alcoves.', true);
    this.v.say('The Avatara', 'Thirty-seven heads turn at once. The golems step down out of their alcoves, all of them, without a sound, holding the weapons of the Supreme Beings in their likeness; and then you are on the floor of the Hall of Arms with no memory of how you got there, and every part of you hurts.\n\nPandora\'s Actor is standing over you, wringing his gloves. "I did say! I did say. The Ring. They strike at anyone who wears it in there. Anyone at all!"\n\n(Everyone with you is close to death.)');
  }
  pedestal(k) {
    const S = this.S, id = onPedestal(k), who = id && NZ.armsBearer(id);
    // gone to a Guardian, or on its way to one from your own hands: its place says so
    if (who && NZ.armed(S) && !NZ.naz(S).silkTaken?.[k]) return this.v.say('A pedestal', `A pedestal of black stone under a dome of crystal, a plate of gold on its front: ${ITEMS[id].name}. It is empty. When Shalltear Bloodfallen's mind was taken by a World Item, the master armed his Floor Guardians with the guild's own, so that it could never happen again. This one went to ${MONSTERS[who].name}.${S.canonGot?.[id] ? '\n\nYou know where it went after that.' : ''}`);
    if (id) return this.silk(k);
    const text = k === 1 ? `Ginnungagap. It is empty. ${S.canonGot?.ginnungagap ? 'You know who has it.' : 'Lady Albedo bears it.'}` : `Avarice and Generosity. It is empty. ${S.canonGot?.avarice_generosity ? 'You know who has it.' : NZ.armed(S) ? 'It went to Mare Bello Fiore, when the master armed his Floor Guardians with the guild\'s World Items.' : 'The master has it by him.'}`;
    this.v.say('A pedestal', `A pedestal of black stone under a dome of crystal, a plate of gold on its front: ${text}`);
  }
  // One of the seven under the black silk: lift it and see what it is; lay a hand on it and the Avatara come down.
  silk(k) {
    const g = this.g, S = this.S, N = NZ.naz(S), it = ITEMS[onPedestal(k)], bare = !!UNDER_GLASS[k], seen = bare ? { [k]: true } : (N.silkSeen ||= {});
    if (N.silkTaken?.[k]) return this.v.say('A pedestal', `A pedestal of black stone under a dome of crystal, and nothing under the dome${bare ? '' : ' but a fold of black silk'}. You took what ${bare ? 'hung there' : 'lay in it'}.`);
    const opts = [];
    if (!seen[k]) opts.push({ label: 'Lift the silk', fn: () => { seen[k] = true; this.silk(k); } });
    opts.push({ label: `Take ${seen[k] ? it.name : 'what is under the silk'}`, fight: true, threat: g.threat(this.avatara()), fn: () => this.silkFight(k) });
    opts.push({ label: 'Leave it', fn: () => null });
    const named = /^Unnamed/.test(it.name) ? `${it.name.replace(/^Unnamed World Item \((.*)\)$/, (m, l) => l[0].toUpperCase() + l.slice(1))}. Nothing in the Tomb's books gives it a name.` : `${it.name}.`;
    this.v.say('A pedestal', `A pedestal of black stone under a dome of crystal. ${bare ? `A plate of gold on its front: ${named}` : seen[k] ? `You lift the black silk, a little, and look. ${named}\n\n${it.desc}` : 'Inside it, something lies wrapped in black silk.'} When you lean closer, the nearest Avatara turns its head.\n\n(It is one of the guild's World Items, and it is not yours. Lay a hand on it and the Avatara come down for you: ${AVATARA_GUARD} of them, golems in the likeness of the Supreme Beings who left. Win, and it is yours, and the Tomb is your enemy from then on.)`, opts);
  }
  // at level 90, like every World Item's keeper (the owner's rule; data/bosses.js)
  avatara() { return Array.from({ length: AVATARA_GUARD }, (_, i) => unitFromMonster('avatara', 'enemy', { uid: 'avatara' + i, lvl: 90 })); }
  silkFight(k) {
    const g = this.g, q = PEDESTALS[k];
    g.startBattle({ enemies: this.avatara(), allies: [], center: { x: 177, z: q.z }, title: 'The Avatara, in the Mausoleum', canFlee: false, from: { x: q.x < 177 ? 171 : 183, z: q.z }, meta: { deep: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') return this.silkWon(k);
      this.silkLost();
    } });
  }
  silkWon(k) {
    const g = this.g, S = this.S, id = onPedestal(k), it = ITEMS[id], bare = !!UNDER_GLASS[k];
    CH.invAdd(S.inv, id, 1); g.gotCanon?.(id);
    (NZ.naz(S).silkTaken ||= {})[k] = S.t;
    g.sfx?.('levelup');
    g.chronicle?.(`${S.player.name} robs the Treasury of the Great Tomb of Nazarick of ${it.name}.`, 'nazarick', { spoiler: true });
    this.thief(`The last of the Avatara goes down across the pedestal's step, and does not get up. You ${bare ? 'lift' : 'take the black silk off'} ${it.name}${bare ? ' down' : ''}, and it is yours. (You received: ${it.name}.)`, `You took ${it.name} from ${bare ? 'its pedestal' : 'under the black silk'} in the Mausoleum of the Treasury of Nazarick.`);
  }
  // Beaten by the Avatara with your hand on the silk: put out of the Tomb with the Ring taken, and not let back in for
  // two weeks, but not yet its enemy.
  silkLost() {
    const g = this.g, S = this.S, N = NZ.naz(S);
    for (const c of g.partyChars()) c.hp = Math.max(1, Math.round(CH.derived(c).maxHp * 0.05));
    NZ.addFavor(S, -40);
    N.visitBan = dayOf(S.t) + 14;
    this.forfeitRing();
    g.journal('You laid a hand on what lies under the black silk in the Mausoleum of the Treasury of Nazarick, and the Avatara came down for you. Pandora\'s Actor took the Ring from you, and the Tomb put you out (−40 favour; no visits for two weeks).', true);
    this.thrown = 'The Gate puts you down on the grassland, a long way from the white walls, aching in every bone. Your hand is bare.';
    this.v.say('The Avatara', 'They are terrible. You come to on the floor of the Hall of Arms, every part of you hurting, and Pandora\'s Actor standing over you. He does not salute. He does not say "I did say". He holds out his glove, and waits, and you put the Ring of Ainz Ooal Gown in it.\n\n"The master has been told," he says. A Gate opens behind you.\n\n(Everyone with you is close to death. −40 favour with the Tomb; it will not have you as a guest for two weeks. The Ring is gone.)', [{ label: 'Step through the Gate', fn: () => g.leaveTomb('push') }]);
  }
  // The Ring off your hand, for good (or out of Pandora's Actor's pocket, where it stays).
  forfeitRing() {
    const g = this.g, S = this.S, N = NZ.naz(S);
    for (const k of ['acc1', 'acc2']) if (rootOf(S.player.equip[k]) === 'ring_aog') S.player.equip[k] = null;
    for (const s of [...S.inv]) if (rootOf(s.id) === 'ring_aog') while (CH.invRemove(S.inv, s.id, 1));
    this.ringHeld = null; N.ringWithPandora = null; N.ringHeldId = null; N.ringTaken = S.t;
    g.refreshPlayerModel?.();
  }
  // Taken what the Tomb did not give you: its enemy from now on, the Ring taken off your hand, and out of the Tomb by
  // a Gate onto the grass. Its watch comes looking for you after (game.js nazarickPeriodic).
  thief(lead, log) {
    const g = this.g, S = this.S, N = NZ.naz(S);
    this.forfeitRing();
    N.stance = 'enemy'; N.heat = 100; N.huntDue = true; N.treasuryThief = S.t;
    S.factions.nazarick = -100;
    g.journal(`${log} The Tomb of Nazarick counts you its enemy now, and the Ring is gone from your hand.`, true);
    this.thrown = 'The Gate puts you down on the grassland, a long way from the white walls, with the wind in your face. Behind you there is nothing but grass. For now.';
    this.v.say('A thief in the Treasury', `${lead}\n\nThe clicking in the heaps has stopped. Pandora's Actor is standing at the doorway of the Hall of Arms, quite still, his cap under his arm. Then he is not Pandora's Actor any more: for a moment he is a tall figure in robes you have never seen, and then another, and another, the forms of the Forty-One going over him one after another, as if he cannot choose which of them should see this.\n\nHe settles back into himself. "The Ring," he says, and you give it to him, because there is no question of not giving it to him. "The master will want to speak to you himself. Not today." A Gate opens behind you.\n\n(The Tomb of Nazarick is your enemy from now on: its watch will come looking for you. The Ring of Ainz Ooal Gown is gone.)`, [{ label: 'Step through the Gate', fn: () => g.leaveTomb('push') }]);
  }
  // A heap of the Treasury's gold: a handful logged against your name, then a frown, then theft.
  gold() {
    if (this.treasureNote('The gold')) return;
    const g = this.g, S = this.S, N = NZ.naz(S), took = N.goldTaken || 0, last = took >= GOLD_LIMIT || N.favor < GOLD_FAVOR;
    const take = () => {
      N.goldTaken = took + 1;
      S.coin += GOLD_HANDFUL;
      g.sfx?.('coin');
      if (last) return this.thief(`You fill your hands with gold. Somewhere in the heaps the clicking stops, and does not start again. (+${fmtCoins(GOLD_HANDFUL)}.)`, 'You took gold from the heaps of the Treasury of Nazarick after the Tallyman had stopped logging it.');
      NZ.addFavor(S, -GOLD_FAVOR);
      const left = GOLD_LIMIT - N.goldTaken;
      g.journal(`You took a handful of gold from the heaps of the Treasury of Nazarick, and the Tallyman logged it against your name (−${GOLD_FAVOR} favour).`);
      this.v.say('The gold', `You fill your hands. The coins are heavier than they look, and warm. Somewhere in the heaps the clicking stops, and the Tallyman says, without looking up: "One handful. ${fmtCoins(GOLD_HANDFUL)}. Logged against your name." The clicking starts again.\n\n(+${fmtCoins(GOLD_HANDFUL)}. −${GOLD_FAVOR} favour with the Tomb. ${left > 0 ? `It will log ${left === 1 ? 'one more handful' : `${left} more handfuls`}; after that, it is theft.` : 'It will not log another: the next handful is theft.'})`);
    };
    this.v.say('The gold', `A heap of gold coin higher than your head, sliding a little at its edges. Every coin of it is YGGDRASIL gold: the gold the Tomb spends to keep itself as it is, and its master spends to raise its dead.${took ? `\n\n(The Tallyman has logged ${took} handful${took === 1 ? '' : 's'} against your name.)` : ''}`, [
      { label: last ? `Take a handful (${fmtCoins(GOLD_HANDFUL)}): it will not be logged now; it is theft` : `Take a handful (${fmtCoins(GOLD_HANDFUL)}; the Tallyman logs it: −${GOLD_FAVOR} favour)`, fn: take },
      { label: 'Leave it', fn: () => null },
    ]);
  }
  // The racks of the Hall of Arms: Pandora's Actor lends one piece at a time, for a week, and writes it in his ledger.
  rack() {
    if (this.treasureNote('The racks')) return;
    const S = this.S, N = NZ.naz(S), L = N.borrowed, day = dayOf(S.t);
    if (L) {
      const left = Math.max(0, Math.ceil((L.due - S.t) / DAY));
      return this.v.say('The racks', `The arms and armour of the Supreme Beings, every piece polished. Pandora's Actor is at your elbow at once. "One at a time! You have ${ITEMS[L.id].name} out already: back in ${left} day${left === 1 ? '' : 's'}, if you please."`);
    }
    const can = loanable(S).sort((a, b) => hash2(day, a.length + a.charCodeAt(0), 4271) - hash2(day, b.length + b.charCodeAt(0), 4271)).slice(0, 6);
    const opts = can.map((id) => ({ label: `Ask to borrow ${ITEMS[id].name}`, fn: () => this.lend(id) }));
    opts.push({ label: 'Just look', fn: () => null });
    this.v.say('The racks', `The arms and armour of the Supreme Beings' collection, on racks and stands all down the wall, every piece polished. ${can.length ? 'Pandora\'s Actor is at your elbow at once, ledger open. "One may borrow, of course! One piece at a time, signed out, back within the week."' : 'Pandora\'s Actor is at your elbow at once. "Everything here that I may lend you, you have already! How wonderful."'}\n\n(A piece borrowed is yours to use for ${LOAN_DAYS} days. Bring it back to him in time; if you do not, he will come for it, and the Tomb will remember.)`, opts);
  }
  lend(id) {
    const g = this.g, S = this.S, it = ITEMS[id];
    CH.invAdd(S.inv, id, 1);
    NZ.naz(S).borrowed = { id, due: S.t + LOAN_DAYS * DAY };
    g.journal(`Pandora's Actor lent you ${it.name} from the Hall of Arms of the Treasury of Nazarick, to be brought back within ${LOAN_DAYS} days.`, true);
    this.v.say('Pandora\'s Actor', `He lifts ${it.name} down himself, turns it once in the lamplight as if to say goodbye to it, and puts it in your hands. Then he writes in his ledger with a great flourish. "Signed out. ${LOAN_DAYS} days!"\n\n(You received: ${it.name}, on loan.)`);
  }
  giveBack() {
    const g = this.g, S = this.S, N = NZ.naz(S), L = N.borrowed, it = ITEMS[L.id];
    if (!takeBack(g, L.id)) return this.v.say('Pandora\'s Actor', `"${it.name}?" He looks at your empty hands, and then at you. "I shall wait, then. Until the day it is due."`);
    N.borrowed = null;
    NZ.addFavor(S, 3);
    g.journal(`You gave ${it.name} back to Pandora's Actor in the Treasury of Nazarick, in time.`);
    this.v.say('Pandora\'s Actor', `He takes ${it.name} back with both gloves, polishes it on his sleeve though it does not need it, and hangs it in its place. "Returned! In good order, and in good time." A line through the ledger. "You may borrow again."\n\n(+3 favour with the Tomb.)`);
  }
  // Each half second in the Treasury: the Mausoleum, with or without the Ring; and the Ring back from Pandora on the
  // way out.
  treasuryCheck(P) {
    const T = DEEP_SPOTS.treasury;
    if (P.z >= T.maus.z && NZ.ringBearer(this.S)) { this.avataraStrike(); return true; }
    if (P.z >= T.maus.z - 3 && P.z < T.maus.z && NZ.ringBearer(this.S) && !this.warned) { this.warned = true; this.g.ui.toast('"The Ring!" Pandora\'s Actor calls after you. "Not in there with the Ring on!"', 5000); }
    if (P.z < TREASURY_DOOR.z && this.ringHeld) this.giveRingBack(false);
    return false;
  }

  // ------------------------------------------------------------------ the Eighth Floor: Victim
  // Victim keeps its watch by the foot of the stair on the days its orders put it there (data/named_days.js). It is
  // the weakest of the Guardians, and made to be: when it dies, it binds everyone round it where they stand (rpg/
  // combat.js kill, monsters.js deathBind), and its floor's other defenders do the rest.
  victimUnits() {
    const dk = (i) => unitFromMonster('death_knight', 'enemy', { uid: 'victim_dk' + i });
    return [unitFromMonster('victim', 'enemy', { uid: 'victim' }), dk(0), dk(1)];
  }
  victim() {
    const g = this.g, S = this.S;
    NZ.meetFolk(S, ['victim']);
    this.v.say('Victim', `Something hangs in the air a little way from the foot of the stair, a head higher than you: small, pink, curled up like a child not yet born, with a ring of pale light over its head and two bare branches for wings, a cord trailing below it. It does not need the branches to stay where it is. It turns slowly in the wind, and looks at you with great dark eyes.\n\nIt speaks. The words are not in any language you know, but they are beautiful, and they are certainly words.${NZ.ringBearer(S) ? ' It dips in the air when it sees the Ring, like a bow.' : ''}\n\n(Victim, Guardian of the Eighth Floor. The story makes it the weakest of the Guardians in a fight, and says its worth is in its death: dying, it holds every enemy round it where they stand. How long, and how far, are this game's.)`, [
      { label: 'Listen to it', fn: () => this.v.say('Victim', 'You stand and listen. It goes on for a long time, rising and falling, patient, like someone explaining something important to a child. You understand none of it. The Tomb\'s people say it speaks the tongue of angels, Enochian, and that the master understands it, a little.\n\nWhen it stops, it waits, as if for an answer. Then it turns back to the stair.') },
      ...this.v.mindOpts({ id: 'victim', name: 'Victim', p: { rank: 5 }, e: this.v.find('victim_f8') }, () => this.victim()),
      { label: 'Attack it', fight: true, threat: g.threat(this.victimUnits()), fn: () => this.victimFight() },
      { label: 'Leave it to its watch', fn: () => null },
    ]);
  }
  victimFight() {
    const g = this.g, S = this.S, N = NZ.naz(S);
    N.stance = 'enemy'; N.heat = 100;
    S.factions.nazarick = Math.min(S.factions.nazarick || 0, -60);
    g.journal('You attacked Victim, Guardian of the Eighth Floor of the Great Tomb of Nazarick. The Tomb counts you its enemy now.', true);
    g.startBattle({ enemies: this.victimUnits(), allies: [], center: { x: VICTIM_AT.x, z: VICTIM_AT.z }, title: 'Victim, on the Eighth Floor', canFlee: false, from: VICTIM_AT, meta: { deep: true, nazarick: true, lethal: false }, onEnd: (res) => {
      g.mode = 'scene';
      if (res.state === 'victory') return this.victimWon();
      this.victimLost();
    } });
  }
  victimWon() {
    const g = this.g, S = this.S;
    this.v.drop('victim_f8');
    g.nazarickFallen('victim');
    this.forfeitRing();
    NZ.naz(S).huntDue = true;
    this.thrown = 'The Gate puts you down on the grassland, a long way from the white walls. The pink light is still in your eyes when you shut them.';
    this.v.say('The Eighth Floor', 'Victim is dead, and the last of its knights is down, and the wind goes on blowing across the wilderness as if nothing had happened.\n\nThen the whole floor is looking at you. The knight in white at the edge of the wilderness has stopped walking. Something under the great tree has stopped being busy. A Gate opens at your back, and a voice inside your head, deep and calm and very cold, says: "Out." The Ring is gone from your hand before you have stepped through.\n\n(You have killed a Guardian of the Great Tomb of Nazarick. Its master can raise the dead: he will raise Victim, and then the Tomb will come for you. The Ring of Ainz Ooal Gown is gone.)', [{ label: 'Step through the Gate', fn: () => g.leaveTomb('push') }]);
  }
  // Beaten on its floor: carried out, and its watch takes you (scenes.js watchTaken: its prison, or worse).
  victimLost() {
    const g = this.g;
    this.forfeitRing();
    this.silent = true; // no word on the way out: its watch has you (scenes.js watchTaken)
    this.v.say('The Eighth Floor', 'The pink light holds you where you stand, and the knights in black come on, and there is nothing you can do about any of it.\n\n(The Ring of Ainz Ooal Gown is gone.)', [{ label: 'Continue', fn: () => { g.leaveTomb('push'); g.scenes.watchTaken(true); } }]);
  }

  // ------------------------------------------------------------------ the Tenth Floor: the Throne Room
  albedo(e) {
    const S = this.S, N = NZ.naz(S), ring = NZ.ringBearer(S);
    NZ.meetFolk(S, ['albedo']);
    const opts = [
      { label: 'Ask about the Throne Room', fn: () => this.v.say('Albedo', '"The Throne Room of the Great Tomb of Nazarick." She says it the way other people say a prayer. "Forty-one banners, one for each of the Supreme Beings who made us. The throne is the master\'s. Nobody else sits on it. Nobody else goes up the steps." A smile. "That includes you."') },
      { label: 'Ask where you stand with the Tomb', fn: () => this.v.say('Albedo', `"Let me see." She does not need to look anything up. "${NZ.RANKS[N.rank].name}, with ${N.favor} in favour.${N.rank >= NZ.RANKS.length - 1 ? ' There is no higher standing for one who is not of Nazarick.' : ` ${NZ.RANKS[N.rank + 1].name} is at ${NZ.RANKS[N.rank + 1].favor}.`}" A pause. "Do not let it go to your head."`) },
    ];
    this.talkTo(opts, 'albedo', 'Albedo', () => this.albedo(e));
    opts.push(...this.v.workOpts(this.v.personOf(e), () => this.albedo(e)), ...this.v.mindOpts(this.v.personOf(e), () => this.albedo(e)), this.v.attackOpt(this.v.personOf(e)));
    opts.push({ label: 'Bow, and leave her to her work', fn: () => null });
    this.v.say('Albedo', `${ring ? 'Albedo comes down the steps to meet you and curtseys, deeply; her eyes go to the Ring on your hand and stay there a moment too long.' : 'Albedo watches you come up the carpet from the top of the steps. She does not come down.'} "${ring ? 'You honour the Throne Room. ' : ''}Lord Ainz is not here. He is out in the world on his own business, as he so often is now. What do you want?"`, opts);
  }
  // "Let's talk." with one of the Guardians (data/convos.js), when they have anything to talk about; back: their menu
  talkTo(opts, id, name, back) {
    const t = CV.talkOption(this.g, CV.talkRec(this.S, id, name), (a, b, c) => this.v.say(a, b, c), { label: 'Back', fn: back });
    if (t) opts.push(t);
  }
  // Walking in through the doors of the Throne Room (for a guest it opens to).
  enterThrone() {
    const g = this.g, S = this.S;
    const al = this.v.find('albedo_f10');
    if (this.v.hostile) {
      if (!NZ.naz(S).throneForced) { NZ.naz(S).throneForced = true; g.journal('You got past the Death Knights at its doors into the Throne Room of the Great Tomb of Nazarick, as its enemy.', true); }
      return this.v.say('The Throne Room', `Nothing bars the doorway now. Inside, the hall goes up and up, white and gold, crystal lights hanging from a roof you can hardly see. Forty-one banners hang down the walls, one for each of the Supreme Beings; at the far end a red carpet climbs the steps to a throne of crystal, the guild's great banner behind it. The throne is empty.${al ? ' On the steps below it stands a woman in white with black wings folded at her hips: Albedo, the Overseer.' : ' There is nobody here at all, and it is very quiet.'}\n\n(The steps and the throne are not for you either.)`);
    }
    if (!NZ.naz(S).throneSeen) { NZ.naz(S).throneSeen = true; g.journal('You were let into the Throne Room of the Great Tomb of Nazarick as its guest.', true); }
    this.v.say('The Throne Room', `The Death Knights at the doors lift their swords out of your way. Inside, the hall goes up and up, white and gold, crystal lights hanging from a roof you can hardly see. Forty-one banners hang down the walls, one for each of the Supreme Beings; at the far end a red carpet climbs the steps to a throne of crystal, the guild's great banner behind it. The throne is empty.${al ? ' On the steps below it stands a woman in white with black wings folded at her hips: Albedo, the Overseer.' : ' There is nobody here at all, and it is very quiet.'}\n\n(Walk where you like below the steps. The steps and the throne are not for guests.)`);
  }
  // The Death Knights at the doors of the Throne Room, to the Tomb's enemy: mindless, so there is no talking them round
  // or cowing them; past them only while neither stands at the doors (killed, and not yet raised: rpg/invasion.js).
  doorsClear() {
    const S = this.S;
    return ['westknight', 'eastknight'].every((id) => !this.ent(id) || NZ.isFallen(S, id, S.t));
  }
  doorKnights() {
    const up = ['westknight', 'eastknight'].map((id) => this.ent(id)).filter(Boolean);
    if (!up.length) return null;
    const who = this.v.personOf(up[0]);
    return this.v.say('The doors of the Throne Room', `The Death Knights' swords come down across the doorway together, and stop a hand's breadth from you. They do not move, and they will not.\n\n(Mindless: there is no talking them round or cowing them. They let the Tomb's enemy through only dead.)`, [
      ...this.v.mindOpts(who, () => this.doorKnights()),
      { ...this.v.attackOpt(who), label: 'Attack them' },
      { label: 'Step back', fn: () => null },
    ]);
  }
  throneCheck(P) {
    if (P.z < 61 && P.x > 82 && P.x < 110 && !this.inThrone) { this.inThrone = true; this.enterThrone(); return true; }
    if (P.z > 63) this.inThrone = false;
    if (this.inThrone && P.z < 26.5 && P.x > 86 && P.x < 106) {
      this.g.placePlayer({ x: 96, y: BASE + 1, z: 31 }, Math.PI);
      this.v.say('The steps', this.v.find('albedo_f10') ? 'Albedo is in front of you before you see her move, the blade of a black axe resting against your throat. "That is close enough."\n\nYou step back down.' : 'At the foot of the steps something stops you: not a wall, not a hand. You simply find that you do not want to go any further, and step back down.');
      return true;
    }
    return false;
  }
  // Lord Vorlund shows you round the Second Floor (once a day): he walks ahead, and waits for you at each stop.
  tour(e) {
    NZ.naz(this.S).vorlundTour = dayOf(this.S.t);
    e.tour = VORLUND_TOUR.map((x) => [...x]);
    this.v.say('Lord Vorlund', '"Very well." He gets up from the high seat, slowly, and looks down at you. "Keep up, and keep your hands to yourself."');
  }
  tourDone(e) { if (e.who === 'vorlund') this.g.journal('Lord Vorlund, Warden of the Catacombs, showed you round the Second Floor of the Great Tomb of Nazarick.'); }
  // Magister Orvhal's account of you: favour, standing, what the next standing needs, and the floors open to you.
  standing() {
    const S = this.S, N = NZ.naz(S), next = NZ.RANKS[N.rank + 1];
    const open = FLOOR_ORDER.filter((f) => mayVisit(S, f)).map((f) => FLOOR_DEFS[f].title.replace(/^The /, ''));
    const where = NZ.ringBearer(S) ? 'You wear the Ring. Every door a guest may pass is open to you, and my accounts are yours to read.' : next ? `You are a${/^[AEIOU]/.test(NZ.RANKS[N.rank].name) ? 'n' : ''} ${NZ.RANKS[N.rank].name}, with ${N.favor} in favour. ${next.name} is at ${next.favor}: you are ${next.favor - N.favor} short.` : `You are an ${NZ.RANKS[N.rank].name}, with ${N.favor} in favour. There is no higher standing for a guest.`;
    return `Orvhal turns back through his ledger to your line, and runs a claw down it. "${where} The floors open to you: ${open.join(', ') || 'none below the Ninth'}."`;
  }
  // The Tallyman counts what you carry, at the prices the Tomb's books keep.
  appraise() {
    const inv = this.S.inv.filter((s) => ITEMS[s.id]);
    if (!inv.length) return '"Pack: empty. Logged." Click.';
    const total = inv.reduce((a, s) => a + ITEMS[s.id].value * s.n, 0), best = inv.reduce((a, b) => (ITEMS[b.id].value > ITEMS[a.id].value ? b : a));
    return `The Tallyman looks into your pack for a long moment, its eyes ticking from one thing to the next. "Items: ${inv.reduce((a, s) => a + s.n, 0)}. Value, at the Treasury's prices: ${fmtCoins(total)}. A merchant will give you less." Click. "The best of it: ${ITEMS[best.id].name}, ${fmtCoins(ITEMS[best.id].value)}. Logged."`;
  }
  bench() {
    const g = this.g, S = this.S, b = this.D.bench;
    this.v.say(this.D.title, `You sit down at ${b.name}, and nothing on the floor takes any notice of you.`, [
      // (a co-op world: the clock never jumps, so there is no waiting the hour away)
      ...(S.coop ? [] : [{ label: 'Wait an hour', fn: () => { g.advanceTime(HOUR); this.refresh(true); this.things(); g.ui.toast(`An hour goes by. It is ${fmtClock(S.t)}.`, 3000); } }]),
      { label: 'Get up', fn: () => null },
    ]);
  }
  // What you see as you come out on the floor (the first time it goes in your journal).
  welcome() {
    const N = NZ.naz(this.S), seen = (N.floorsSeen ||= {});
    if (!seen[this.D.id]) { seen[this.D.id] = true; this.g.journal(this.D.seen, true); }
    if (this.v.hostile) return `${this.D.welcome}\n\n${this.v.hostileNote()}`;
    return `${this.D.welcome}\n\n(You may go anywhere on this floor that is open, and look at anyone on it. ${this.D.arches.length ? 'The arches of its stairs take you to the next floor, if that floor is open to you. ' : ''}The Gate beside you takes you back to the Ninth Floor, to another floor, or out of the Tomb; the Tomb closes to guests at ten at night.)`;
  }
  despawn() { this.giveRingBack(false); super.despawn(); }
  afterword() {
    if (this.silent) { this.silent = false; return null; }
    if (this.thrown) { const t = this.thrown; this.thrown = null; return this.v.say('Out', t); }
    return this.v.say('Back', `The Gate lets you out where you stood. For a while afterwards you can still feel ${{ f5: 'the cold of the Glacier', f7: 'the heat of the lava', f8: 'that wind', treasury: 'the weight of all that gold' }[this.D.id] || 'the dark of the catacombs'} on your skin.`);
  }
}
Object.assign(TombFloor.prototype, TreasuryWatch); // the Treasury's watch and Pandora's Actor's bargain (game/treasury.js)
