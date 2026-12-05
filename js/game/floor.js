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
import * as NZ from '../rpg/nazarick.js';
import * as CH from '../rpg/character.js';
import { ITEMS } from '../data/items.js';
import { fmtCoins } from '../core/math.js';
import { HOUR, DAY, fmtClock, dayOf } from '../sim/time.js';
import { ERRANDS, ERRAND_DAYS } from '../data/errands.js';
import { namedAt } from '../data/named_days.js';
import { FOLK } from '../data/nazarick_folk.js';
import { Household } from './household.js';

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
  f4: { name: 'the Fourth Floor', title: 'The Fourth Floor', n: 4, rank: 3, H: DEEP_HOUSEHOLDS.f4, in: lake, gate: SPOTS.lakeGuestGate, fromUp: lake, fromDown: lake,
    arches: [{ id: 'arch', at: { x: 114, z: 70 }, wall: 'N', to: ['f3', 'f5'] }],
    seen: 'You stood on the shore of the Underground Lake on the Fourth Floor of the Great Tomb of Nazarick.',
    welcome: 'The dark lets you out at the end of a long black lake, in a cavern whose roof is lost overhead. Lanterns stand on posts along the shore, and their lights lie on the water without moving. Nothing breaks the surface. A thin figure in a dripping coat goes along the shore with a long pole, seeing to the lamps, and stops now and then to look at the water.\n\nThe arch behind you leads both ways: up the stair to the Third Floor, or down to the Fifth.' },
  f5: { name: 'the Fifth Floor', title: 'The Fifth Floor', n: 5, rank: 3, H: DEEP_HOUSEHOLDS.f5, in: { ...SPOTS.fifthIn, yaw: FN }, gate: SPOTS.fifthGate, fromUp: fromLake, fromDown: fromLake,
    arches: [{ id: 'lake', at: { x: SPOTS.gateLake.x, z: SPOTS.gateLake.z }, wall: 'N', to: 'f4' }],
    seen: 'You walked the Glacier, the Fifth Floor of the Great Tomb of Nazarick: its dome and crystals, and the house of ice called the Frozen Prison.',
    welcome: 'Snow, under a white sky, a long way underground; the cold takes your breath. West across the snow stands the row of ice cells you may remember. South, a dome of white snow in layered bands, ringed by six tall crystals with women in white moving between them. North, a house of two storeys, all its boards and windows sheathed in ice, its door frozen shut, and a ragged shape hanging in the air before it; most hours an old man in white fur sits in a chair on its porch.\n\nThe arch at the north end of the snow leads down to the Fourth Floor.' },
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
    welcome: 'White marble and gold: the Hall of Statues, with a red carpet running away up it to the great doors of the Throne Room, shut, with a Death Knight standing either side of them. In the alcoves down both walls stand statues; two of them are not statues, and turn their heads.\n\nHalfway down the west wall a passage leads to a door framed in gold, and two golems of stone stand at it: Ashurbanipal, the Great Library.' },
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
    this.errands(id, e, busy, opts);
    const m = ASK_AFTER[id];
    if (m) opts.push({ label: m[0], fn: back(this.whereIs(id, m[1])) });
  }
  // Where the story's people are now (data/named_days.js), as the floor's own residents tell a guest. Only in words:
  // nobody from the story is put on these floors.
  whereIs(id, who) {
    const w = namedAt(who, this.S.t, this.S.arcsDone), name = FOLK[who]?.name || who, p = this.H.F[id];
    if (NZ.isFallen(this.S, who, this.S.t)) return `${p.name.split(',')[0]} does not answer at once. "${name} is dead," they say at last, very quietly. "Killed, out in the world. The master will raise ${name} again; he has said so. Until then the floor waits."`;
    if (who === 'gargantua') return '"The Guardian of this floor?" Wick looks out at the dark water a long time. "It stands where it stands. Its business is breaking walls, and there are no walls to break. Not mine to talk about to guests. I keep the lamps."';
    const tail = { cocytus: 'He is not at home to visitors.', demiurge: 'If you need him, you are already in more trouble than I can help you with.', victim: 'You will not meet it. Be glad of that, in the nicest way.', pandora: 'The door stays shut. Logged.' }[who] || '';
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
    this.refresh(true);
    return text ?? r;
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
