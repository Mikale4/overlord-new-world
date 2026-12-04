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
import { DEEP_SPOTS } from '../world/deep.js';
import { DEEP_HOUSEHOLDS } from '../data/deep_folk.js';
import { household } from '../data/household.js';
import * as NZ from '../rpg/nazarick.js';
import { HOUR, fmtClock } from '../sim/time.js';
import { Household } from './household.js';

const BASE = TOMB.base;
const FN = Math.PI, FS = 0;
const empty = (floor) => household({ folk: [], places: {}, meetings: [], floor });
const D = DEEP_SPOTS;
const lake = { x: SPOTS.lakeIn.x, z: SPOTS.lakeIn.z, yaw: FS };
const fromLake = { x: SPOTS.fromLake.x, z: SPOTS.fromLake.z, yaw: FS };

// Each floor a guest can be taken to: its name, the standing it needs, its people, where you come out (by the
// Gate, from the stair above, from the stair below), where its Gate stands, its arches, and what you see.
// arches: { at (the arch's middle, in its wall), wall ('N' or 'S': which wall of the room it is in), to (a floor,
// or several to choose from) }.
export const FLOOR_ORDER = ['f1', 'f2', 'f3', 'f4', 'f5', 'f7', 'f8', 'f10', 'treasury'];
export const FLOOR_DEFS = {
  f1: { name: 'the First Floor', title: 'The First Floor', n: 1, rank: 3, H: DEEP_HOUSEHOLDS.f1, in: D.f1.in, gate: D.f1.gate, fromDown: { x: 32, z: 263, yaw: FN },
    arches: [{ id: 'down', at: D.f1.down, wall: 'S', to: 'f2' }],
    bench: { x: 52, z: 229, label: 'Sit on a bench in the chapel and let an hour go by', name: 'a bench in the chapel' },
    seen: 'You were taken to the First Floor of the Great Tomb of Nazarick: the catacombs, where the stair from the surface comes down.',
    welcome: 'The Gate lets you out at the foot of a broad stair, in a hall of grey stone lit by lamps that give no smoke. The stair climbs away north into the dark behind a grille of iron: the way down from the surface, shut. A passage runs south from the hall into the catacombs, galleries with the dead walled into their sides, and rooms opening off them: a crypt, an ossuary, a chapel.\n\nSomething in a breastplate stands at the foot of the stair. It turns its skull to look at you, and does nothing else.' },
  f2: { name: 'the Second Floor', title: 'The Second Floor', n: 2, rank: 3, H: DEEP_HOUSEHOLDS.f2, in: D.f2.in, gate: D.f2.gate, fromUp: D.f2.fromUp, fromDown: D.f2.fromDown,
    arches: [{ id: 'up', at: D.f2.up, wall: 'N', to: 'f1' }, { id: 'down', at: D.f2.down, wall: 'S', to: 'f3' }],
    seen: 'You walked the Second Floor of the Great Tomb of Nazarick: its Great Hall of candles and pale figures, and the barred door of the Black Capsule.',
    welcome: 'You come out on a landing of grey stone, the arch of the stair from the First Floor at your back. A passage runs south between walls of bone. Off it to the west, through a tall door, candlelight moves on marble: a great hall. Off it to the east, a short passage ends in iron bars, and behind the bars, in the dark, the floor is moving.' },
  f3: { name: 'the Third Floor', title: 'The Third Floor', n: 3, rank: 3, H: DEEP_HOUSEHOLDS.f3, in: D.f3.in, gate: D.f3.gate, fromUp: D.f3.fromUp, fromDown: D.f3.fromDown,
    arches: [{ id: 'up', at: D.f3.up, wall: 'N', to: 'f2' }, { id: 'down', at: D.f3.down, wall: 'S', to: 'f4' }],
    seen: 'You walked the Third Floor of the Great Tomb of Nazarick, the deepest of its catacombs, where its stair goes down to the Underground Lake.',
    welcome: 'The Third Floor is colder than the two above it. The passage south from the landing is the same grey stone between the same walls of bone, but the rooms off it are larger: a pit heaped with the bones of a multitude, a hall of black pillars, vaults with their coffins sealed. Something in grey rags drifts across the end of a gallery and is gone.\n\nAt the far end of the floor, the stair goes down to the Fourth Floor.' },
  f4: { name: 'the Fourth Floor', title: 'The Fourth Floor', n: 4, rank: 3, H: empty('Fourth Floor'), in: lake, gate: SPOTS.lakeGuestGate, fromUp: lake, fromDown: lake,
    arches: [{ id: 'arch', at: { x: 114, z: 70 }, wall: 'N', to: ['f3', 'f5'] }],
    seen: 'You stood on the shore of the Underground Lake on the Fourth Floor of the Great Tomb of Nazarick.',
    welcome: 'The dark lets you out at the end of a long black lake, in a cavern whose roof is lost overhead. Lanterns stand on posts along the shore, and their lights lie on the water without moving. Nothing breaks the surface. Whatever keeps this floor does not show itself to a guest.\n\nThe arch behind you leads both ways: up the stair to the Third Floor, or down to the Fifth.' },
  f5: { name: 'the Fifth Floor', title: 'The Fifth Floor', n: 5, rank: 3, H: DEEP_HOUSEHOLDS.f5, in: { ...SPOTS.fifthIn, yaw: FN }, gate: SPOTS.fifthGate, fromUp: fromLake, fromDown: fromLake,
    arches: [{ id: 'lake', at: { x: SPOTS.gateLake.x, z: SPOTS.gateLake.z }, wall: 'N', to: 'f4' }],
    seen: 'You walked the Glacier, the Fifth Floor of the Great Tomb of Nazarick: its dome and crystals, and the house of ice called the Frozen Prison.',
    welcome: 'Snow, under a white sky, a long way underground; the cold takes your breath. West across the snow stands the row of ice cells you may remember. South, a dome of white snow in layered bands, ringed by six tall crystals with women in white moving between them. North, a house of two storeys, all its boards and windows sheathed in ice, its door frozen shut, and a ragged shape hanging in the air before it.\n\nThe arch at the north end of the snow leads down to the Fourth Floor.' },
  f7: { name: 'the Seventh Floor', title: 'The Seventh Floor', n: 7, rank: 4, H: DEEP_HOUSEHOLDS.f7, in: D.f7.in, gate: D.f7.gate, fromDown: D.f7.fromDown,
    arches: [{ id: 'down', at: D.f7.down, wall: 'S', to: 'f8' }],
    seen: 'You crossed the lava of the Seventh Floor of the Great Tomb of Nazarick to the steps of its temple.',
    welcome: 'Heat, like opening an oven. You stand on a landing of stone in a cavern of black rock, lit red from below: a river of lava crosses it, slow and bright, between low walls, with a bridge over it. Beyond the river, at the far end of the cavern, a temple of red stone stands under a black roof, braziers burning between its columns.\n\n(The lava here is hot, not deadly. Keep off it all the same.)' },
  f8: { name: 'the Eighth Floor', title: 'The Eighth Floor', n: 8, ring: true, H: empty('Eighth Floor'), in: D.f8.in, gate: D.f8.gate, fromUp: D.f8.fromUp,
    arches: [{ id: 'up', at: D.f8.up, wall: 'N', to: 'f7' }],
    bench: { x: 147, z: 289, label: 'Sit under the cherry trees and let an hour go by', name: 'the cherry trees' },
    seen: 'You walked the Eighth Floor of the Great Tomb of Nazarick, the floor almost nobody is allowed onto.',
    welcome: 'Open sky, of all things, and wind. The Eighth Floor is a wilderness: bare earth and grit, broken rock, dead trees, as far as the walls of rock round it. In the middle of it stands one tree, alive, enormous, green. In the far corner there is pink: cherry trees in blossom round a little shrine.\n\nIt is very quiet. Nobody comes to meet you.' },
  f10: { name: 'the Tenth Floor', title: 'The Tenth Floor', n: 10, rank: 4, H: DEEP_HOUSEHOLDS.f10, in: SPOTS.hallIn, gate: SPOTS.hallGate, arches: [],
    seen: 'You were let into the Hall of Statues on the Tenth Floor of the Great Tomb of Nazarick, and the Great Library beside it.',
    welcome: 'White marble and gold: the Hall of Statues, with a red carpet running away up it to the great doors of the Throne Room, shut, with a Death Knight standing either side of them. In the alcoves down both walls stand statues; two of them are not statues, and turn their heads.\n\nHalfway down the west wall a passage leads to a door framed in gold, and two golems of stone stand at it: Ashurbanipal, the Great Library.' },
  treasury: { name: 'the Treasury', title: 'The Treasury', n: 11, ring: true, H: empty('Treasury'), in: D.treasury.in, gate: D.treasury.gate, arches: [],
    seen: 'The Ring of Ainz Ooal Gown took you into the Treasury of the Great Tomb of Nazarick.',
    welcome: 'Gold. The Ring brings you into an anteroom of white marble, and beyond it lies a hall heaped with gold coin, in drifts and dunes higher than your head, either side of a way kept clear down the middle. Racks of weapons and stands of armour line the way, and chests, closed. At the far end a door of black and gold stands shut.' },
};
for (const [id, d] of Object.entries(FLOOR_DEFS)) { d.id = id; d.fromUp ||= d.in; d.fromDown ||= d.in; }

// Whether a guest may go to a floor: a standing high enough, or the Ring (the Eighth Floor and the Treasury: only
// the Ring).
export function mayVisit(S, id) {
  const d = FLOOR_DEFS[id];
  if (!d) return false;
  if (NZ.ringBearer(S)) return true;
  return !d.ring && NZ.naz(S).rank >= d.rank;
}
export const needs = (id) => (FLOOR_DEFS[id].ring ? 'one who wears the Ring of Ainz Ooal Gown' : `a ${NZ.RANKS[FLOOR_DEFS[id].rank].name} or higher, or one who wears the Ring of Ainz Ooal Gown`);

export class TombFloor extends Household {
  constructor(v, d) { super(v, d.H, { prefix: `n${d.id}_`, tag: 'floorFolk' }); this.D = d; }

  spawn() {
    this.closing = false;
    this.refresh(true);
    const b = this.D.bench, id = `bench_${this.D.id}`;
    if (!b || this.v.find(id)) return;
    const e = this.v.put(null, { x: b.x, y: BASE + 1, z: b.z }, { model: new THREE.Group(), talk: b.label, id, name: b.name, reach: 1.8 });
    e.state = 'mark'; e.floorBench = true;
  }
  // Death Knights and elder liches as the Tomb draws every one of them; everyone else from their own look.
  model(p) { return p.preset ? presetModel(p.preset, { seed: `tomb_${p.id}` }) : super.model(p); }
  // At ten at night the Pleiad on watch sends word through a Message, and a Gate opens to take you out.
  closingTime() {
    const g = this.g;
    this.v.say('A Message', 'A voice speaks inside your head, calm and clear: the maid on watch at the Ninth Floor\'s station. "The Tomb closes to guests for the night. A Gate is open for you."\n\nThe dark of a Gate is standing beside you.',
      [{ label: 'Step through the Gate', fn: () => g.leaveTomb('back') }]);
  }
  use(e) {
    if (e.floorBench) return this.bench();
    if (e.floorFolk) return this.talk(e.floorFolk, e);
  }
  bench() {
    const g = this.g, S = this.S, b = this.D.bench;
    this.v.say(this.D.title, `You sit down at ${b.name}, and nothing on the floor takes any notice of you.`, [
      { label: 'Wait an hour', fn: () => { g.advanceTime(HOUR); this.refresh(true); g.ui.toast(`An hour goes by. It is ${fmtClock(S.t)}.`, 3000); } },
      { label: 'Get up', fn: () => null },
    ]);
  }
  // What you see as you come out on the floor (the first time it goes in your journal).
  welcome() {
    const N = NZ.naz(this.S), seen = (N.floorsSeen ||= {});
    if (!seen[this.D.id]) { seen[this.D.id] = true; this.g.journal(this.D.seen, true); }
    return `${this.D.welcome}\n\n(You may go anywhere on this floor that is open, and look at anyone on it. ${this.D.arches.length ? 'The arches of its stairs take you to the next floor, if that floor is open to you. ' : ''}The Gate beside you takes you back to the Ninth Floor, to another floor, or out of the Tomb; the Tomb closes to guests at ten at night.)`;
  }
  afterword() {
    return this.v.say('Back', `The Gate lets you out where you stood. For a while afterwards you can still feel ${{ f5: 'the cold of the Glacier', f7: 'the heat of the lava', f8: 'that wind', treasury: 'the weight of all that gold' }[this.D.id] || 'the dark of the catacombs'} on your skin.`);
  }
}
