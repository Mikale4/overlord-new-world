// The Ninth Floor with its people on it: a guest's visit (game/tomb.js 'guest'). Each of them is a figure on the
// floor keeping a day of their own (data/ninth_folk.js): they walk the gallery from room to room, stand their watch,
// work, sit down to eat, sleep, gather for the briefing, the rota and the meals, and stop to bow to their betters as
// they pass. You can speak to any of them, and they answer as who they are and what they are doing.
//
// Levels of detail: within sight (NEAR) they walk every step and collide with the floor; further off they go
// straight to where they are going; and while you are not on the floor nobody is simulated at all: where each of
// them is comes from their day when something asks (data/ninth_folk.js whereNow).
import * as MT from './mentortalk.js';
import { THREE } from '../render/renderer.js';
import { playAction, humanoid, randomLook, presetModel } from '../render/models.js';
import { penguinModel } from '../render/penguin.js';
import { NINTH_DOORS, NINTH_BENCH, TOMB, WING9 } from '../world/tomb.js';
import { NF, NINTH, maidOfDay, LIVERY } from '../data/ninth_folk.js';
import * as NZ from '../rpg/nazarick.js';
import * as INV from '../rpg/invasion.js';
import * as CH from '../rpg/character.js';
import { dayOf, HOUR, fmtClock } from '../sim/time.js';
import { fmtCoins } from '../core/math.js';
import { Household, NEAR, lookOf, Short } from './household.js';

export { NEAR, lookOf };
const BASE = TOMB.base;
export const DRINK = 20;  // a drink at the bar, in copper
export const SIXTH_RANK = 3; // the Nazarick rank (rpg/nazarick.js RANKS) a guest needs to be taken down to the Sixth Floor
export const GUEST_ROOM_RANK = 3; // and to be given the Guest Room for the night (or the Ring's bearer)
export const PHOTO_FEE = 200;     // a picture at Photo Studio Tabula, in copper
export const mayStay = (S) => NZ.ringBearer(S) || NZ.naz(S).rank >= GUEST_ROOM_RANK;

// The east wing of the floor (world/tomb.js WING9) and the household maid who keeps each room. The rooms' names are
// the fan wiki's list of the Ninth Floor's facilities, except the General Store and the Clothier, which are this
// game's own; who keeps them, and what they sell, is this game's own too.
const WING_MAID = { armor: 'priest', armorCol: LIVERY.ink, trim: LIVERY.plum, apron: LIVERY.ivory, helm: 'maid' };
export const WING_KEEP = {
  store: { talk: 'The General Store', shop: 'naz_store', hair: 0x2a1c14,
    hello: 'A maid of the household behind the counter curtseys. "Welcome. Everything here is the Tomb\'s own make, or was brought in for the household. Guests may buy."' },
  clothier: { talk: 'The Clothier', shop: 'naz_cloth', hair: 0xd8c27a,
    hello: 'A maid with pins in her apron looks up from a bolt of black silk. "Welcome. The household is dressed from this room. Guests may buy, if they like what they see."' },
  parlor: { talk: 'The Beauty Parlor', hair: 0x8a3a2a,
    hello: 'A maid stands behind the chairs with a comb in one hand. "Welcome to the Beauty Parlor. The Supreme Beings had it built for the household. Please sit."' },
  studio: { talk: 'Photo Studio Tabula', hair: 0x1a1a1e,
    hello: 'A maid by the lamps folds her hands. "Photo Studio Tabula. One of the Supreme Beings kept it, and it is kept still. Would you like a picture?"' },
  guest: { talk: 'The Guest Room', hair: 0x5a3a22,
    hello: 'A maid is turning down the bed. She straightens, and curtseys. "The Guest Room. Guests the Tomb trusts may stay the night."' },
};
// Sebas's round of the floor, if you ask him for one: each stop, and what he says there.
const TOUR = [
  ['dining', '"The dining hall. The maids eat here, and a great deal: they were made that way. The Head Chef has never let a plate go out cold."'],
  ['kitchen', '"The kitchen. Please keep your hands away from the ovens. The Head Chef does not allow hands near them, mine included."'],
  ['bar_seat', '"The bar. The Sous Chef keeps it in the evenings. If you want to know what the household is saying, sit here for an hour."'],
  ['spa', '"The great bath. It was built for the Supreme Beings, and it is made ready for them every day, whether anyone comes or not."'],
  ['maids', '"The maids\' hall: their beds, their table, and Pestonya\'s desk. Guests do not usually come this far. I am making an exception."'],
  ['station', '"And back to the Pleiades\' station. The way up is behind them, and it is not for guests." He bows. "I hope the floor was to your liking."'],
];
const TUARE = 'She looks down at her hands. "I was in the capital, in a bad house. Lord Sebas found me in the street, where they had thrown me out with the rubbish, and he carried me away and would not let them have me back. Then the master said I could stay." She looks up again. "So I stay. And I work. I am going to be good at it."';

export class NinthFloor extends Household {
  constructor(v) { super(v, NINTH, { prefix: 'n9_', tag: 'ninth' }); this.thrown = false; this.toured = false; }

  // ------------------------------------------------------------------ on the floor
  spawn() {
    this.refresh(true);
    // the doors down the gallery (knocked on, never opened), and the bench at the station
    for (const [i, d] of NINTH_DOORS.entries()) {
      const e = this.v.put(null, { x: d.x, y: BASE + 1, z: d.z, yaw: -Math.PI / 2 }, { model: new THREE.Group(), talk: d.kind === 'master' ? 'The master\'s door' : 'Knock at the door', id: 'door9_' + i, name: 'a door', reach: 1.7 });
      e.state = 'mark'; e.door9 = d; e.doorIdx = i;
    }
    const b = this.v.put(null, { x: NINTH_BENCH.x, y: BASE + 1, z: NINTH_BENCH.z }, { model: new THREE.Group(), talk: 'Sit on the bench and let an hour go by', id: 'bench9', name: 'the bench', reach: 1.8 });
    b.state = 'mark'; b.bench9 = true;
    this.wing();
  }
  // The east wing's rooms, each with a maid who keeps it, and the bed in the Guest Room.
  wing() {
    for (const [id, R] of Object.entries(WING9)) {
      const K = WING_KEEP[id], k = R.keeper;
      if (NZ.isFallen(this.S, 'wing9_' + id, this.S.t)) continue; // killed, and not yet raised (rpg/invasion.js)
      const model = humanoid(this.wingLook(id));
      const e = this.v.put(null, { x: k.x, y: BASE + 1, z: k.z, yaw: k.yaw }, { model, talk: K.talk, id: 'wing9_' + id, name: 'a maid of the household', reach: 2.8 });
      e.wing9 = id;
    }
    const bed = WING9.guest.bed;
    const e = this.v.put(null, { x: bed.x, y: BASE + 1, z: bed.z }, { model: new THREE.Group(), talk: 'The bed', id: 'bed9', name: 'the bed', reach: 2 });
    e.state = 'mark'; e.bed9 = true;
  }
  // how a maid of the east wing is drawn (and fights, game/tomb.js residentUnit)
  wingLook(id) { return randomLook('wing9_' + id, 'human', { ...WING_MAID, sex: 'f', hair: WING_KEEP[id].hair }); }
  model(p) {
    if (['yuri','cz','sebas','solution'].includes(p.id)) return presetModel(p.id);
    const model = super.model(p);
    if (p.carried) { const pg = penguinModel(); pg.position.set(0, 0.86, 0.34); model.add(pg); }
    return model;
  }
  // Eclair and a maid at work: he finds fault, she curtseys and goes over it again.
  aside(P, a, b, pa, pb, now) {
    const ec = pa.carried ? [a, b] : pb.carried ? [b, a] : null;
    if (!ec || !NF[ec[1].ninth].maid || !ec[1].work) return false;
    const key = 'eclair>' + ec[1].ninth;
    if (now - (this.bows.get(key) ?? -1e9) < 2 * HOUR) return true;
    this.bows.set(key, now);
    ec[1].pause = 1.4; playAction(ec[1].model, 'bow', 1.2);
    this.overheard(P, ec[0], ec[1], `"You missed a spot," Eclair tells ${NF[ec[1].ninth].name}, from his manservant's arms. She curtseys, and goes over it again.`);
    return true;
  }
  closingTime() {
    const g = this.g, who = this.lay.sebas ? 'Sebas Tian' : 'Pestonya', stay = mayStay(this.S);
    if (this.staying) return;
    this.v.say(who, `${who === 'Sebas Tian' ? 'Sebas' : 'Pestonya'} finds you. "${who === 'Sebas Tian' ? (stay ? 'Forgive me. The floor keeps its own hours at night. The Guest Room is made up, if you would stay; if not,' : 'Forgive me. The floor keeps its own hours at night, and guests do not stay for them.') : stay ? 'It is very late, and the maids are going to bed! The Guest Room is ready for you, if you want it. If not,' : 'It is very late, and the maids are going to bed. Guests too! Woof.'} Allow me to see you out."${stay ? '' : '\n\nThe Gate over the gold ring is waiting.'}`,
      [...(stay ? [{ label: 'Stay the night in the Guest Room', fn: () => this.sleep() }] : []), { label: 'Step through the Gate', fn: () => g.warp('gate', () => g.leaveTomb('back')) }]);
  }

  // ------------------------------------------------------------------ talking
  use(e) {
    if (e.bench9) return this.bench();
    if (e.wing9) return this.keeper(e.wing9, e);
    if (e.bed9) return this.bed();
    if (e.door9) return this.door(e);
    if (e.ninth) return this.talk(e.ninth, e);
  }
  // What only the Ninth Floor's people offer: the bar, Sebas's round of the floor, Tuare's story, the master's door.
  extras(id, e, w, opts, back) {
    const S = this.S, p = NF[id], day = dayOf(S.t);
    if (id === 'sous_chef' && w?.place === 'bar') opts.push({ label: `Buy a drink (${fmtCoins(DRINK)})`, off: S.coin < DRINK, fn: () => this.menu(id, e, this.drink()) });
    if (id === 'sebas' && !this.toured && w?.place !== 'master' && !w?.meeting) opts.push({ label: 'Would you show me the floor?', fn: () => this.startTour(e) });
    if (id === 'sebas' && !this.v.hostile && w?.place !== 'master' && !w?.meeting) { const o = MT.inTomb(this.g, () => this.menu(id, e, '"May I be of any further service?"')); if (o) opts.push(o); } // he teaches a class (sim/mentorhomes.js)
    if (id === 'tuare') opts.push({ label: 'How did you come to be here?', fn: back(TUARE) });
    if (['yuri', 'cz', 'solution', 'entoma'].includes(id) && w?.place === 'station') {
      opts.push({ label: 'Could I see the Sixth Floor?', fn: () => this.askSixth(id, e, back) });
      opts.push({ label: 'Could I see another floor?', fn: () => this.v.floorDirectory(NF[id].name, `${id === 'cz' ? '"...which one."' : '"Which floor?" She touches a finger to her temple, ready to open a Gate.'} Guests go only where their standing allows.`) });
    }
    if (p.maid && maidOfDay(day) === id && w?.place === 'master') opts.push({ label: 'Could I see the master?', fn: back('"No," she says, perfectly pleasantly, and does not move from in front of the door. "Today is my day to attend him. Nobody goes in that he has not sent for."') });
  }
  // The Pleiad on watch takes a guest of standing down to the Sixth Floor (game/sixth.js): one the Tomb trusts (a
  // Trusted Agent or higher), or one who wears the Ring of Ainz Ooal Gown.
  askSixth(id, e, back) {
    const S = this.S, N = NZ.naz(S), p = NF[id];
    if (!NZ.ringBearer(S) && N.rank < SIXTH_RANK && !INV.forcedIn(S)) return back(`"${id === 'cz' ? '...no.' : 'I am afraid not.'} Guests of your standing keep to this floor." ${p.name.split(' ')[0]} does not look sorry about it.\n\n(The Sixth Floor is for a ${NZ.RANKS[SIXTH_RANK].name} or higher, or one who wears the Ring of Ainz Ooal Gown.)`)();
    this.v.say(p.name, `${id === 'cz' ? '"...wait." She stands perfectly still for a moment, listening to something you cannot hear. "...Lady Aura says yes."' : `"One moment." She touches a finger to her temple and speaks to someone who is not there. Then: "Lady Aura will receive you."`} The air beside the station folds into an oval of perfect darkness.`,
      [{ label: 'Step into the Gate (down to the Sixth Floor)', fn: () => this.v.toSixth() }, { label: 'Not now', fn: () => null }]);
  }
  drink() {
    const S = this.S;
    if (S.coin < DRINK) return '"Ah. Next time, perhaps."';
    S.coin -= DRINK;
    for (const c of this.g.partyChars()) c.sp = CH.derived(c).maxSp;
    const pours = ['something the colour of a summer evening, which tastes of a fruit you have never eaten', 'something cold and green that fizzes on your tongue and leaves your head very clear', 'something dark and warm with spice in it, from a bottle with no label'];
    return `He pours you ${pours[dayOf(S.t) % pours.length]}. "From home," he says, as if that explains it.\n\n(Your party is rested: full SP.)`;
  }
  // Sebas shows you round: he walks ahead from room to room, waits for you at each, and says what it is.
  startTour(e) {
    this.toured = true;
    e.tour = TOUR.map((x) => [...x]);
    this.v.say('Sebas Tian', '"It would be a pleasure. This way, please." He sets off down the gallery at a pace that lets you keep up without hurrying.');
  }
  tourDone() { this.g.journal('Sebas Tian showed you round the Ninth Floor of the Great Tomb of Nazarick.'); }
  // The members' doors: shut, every one. As in the story, nobody behind them came to this world; only the master's
  // room is lived in.
  door(e) {
    if (e.door9.kind === 'master') return this.masterDoor();
    this.v.say('A member\'s door', 'A door of dark wood framed in gold, under a banner. You knock. Nobody answers. One of the Forty-One had this room. None of them has slept in it for a very long time, and the maids clean it every morning all the same.');
  }
  masterDoor() {
    const g = this.g, S = this.S, day = dayOf(S.t), mid = maidOfDay(day), maid = this.lay[mid]?.place === 'master' ? NF[mid] : null;
    const guard = maid || (this.lay.sebas?.place === 'master' ? NF.sebas : null);
    // to the Tomb's enemy the master's door is shut and warded, whoever stands at it (and whoever stands at it can
    // be dealt with, or fought, like anyone else on the floor)
    if (this.v.hostile) return this.v.say('The master\'s door', `The widest door on the floor, under the guild's banner. ${guard ? `${guard.name} stands in front of it. ` : ''}It is shut, and warded: it does not open to the Tomb's enemy, and nothing you do to it moves it.`);
    if (!guard) return this.v.say('The master\'s door', 'The widest door on the floor, under the guild\'s banner. It is shut, and nobody waits beside it at this hour. You do not knock.');
    if (NZ.ringBearer(S)) return this.v.say('The master\'s door', `${Short(guard)} bows to you before you reach it. "The master is not in his rooms just now. I will tell him you came by." The door stays shut.`);
    this.v.say('The master\'s door', `${Short(guard)} is in front of the door before you reach it. "The master is not receiving. Forgive me."`, [
      { label: 'Leave it', fn: () => null },
      { label: 'Push past', fn: () => this.pushPast(guard) },
    ]);
  }
  // Pushing past to the master's door: the visit is over, and it costs you with the Tomb.
  pushPast(guard) {
    const g = this.g, S = this.S, N = NZ.naz(S);
    NZ.addFavor(S, -15);
    N.visitBan = dayOf(S.t) + 7;
    this.thrown = true;
    g.journal(`You tried to push past ${guard.name} to the master's door on the Ninth Floor of Nazarick, and were shown out of the Tomb. Its favour has cooled (-15), and it will not have you back as a guest for a week.`, true);
    this.v.say('Shown out', `You take one step. ${guard.id === 'sebas' ? 'Sebas' : 'Sebas, who was not there a moment ago,'} has your arm, very gently, in a grip like a closed door. "I am afraid," he says, "that the visit is over."\n\nHe walks you to the gold ring, and the Gate.`, [
      { label: 'Step through the Gate', fn: () => g.warp('gate', () => g.leaveTomb('back')) },
    ]);
  }
  // The maid who keeps a room in the east wing: the shop, the chair, the camera, the bed.
  keeper(id, e) {
    const g = this.g, S = this.S, K = WING_KEEP[id], R = WING9[id];
    // the Tomb's enemy: she wants talking round or cowing first (game/tomb.js confront)
    if (this.v.hostile && !INV.wonOver(S, 'wing9_' + id, S.t) && e) return this.v.confront(this.v.personOf(e), () => this.keeper(id, e));
    const discount = !this.v.hostile && (NZ.ringBearer(S) || NZ.naz(S).rank >= 3) ? 0.1 : 0; // (not to the Tomb's enemy)
    const shopNpc = { id: 'wing9_' + id, name: R.name, place: 'nazarick', discount };
    const opts = [];
    if (K.shop) opts.push({ label: 'See what there is', fn: () => g.ui.openShop(shopNpc, K.shop) });
    if (id === 'parlor') opts.push({ label: 'Sit in a chair', fn: () => g.ui.openBarber(this.parlor()) });
    if (id === 'studio') opts.push({ label: `Have your picture taken (${fmtCoins(PHOTO_FEE)})`, fn: () => g.ui.openStudio(PHOTO_FEE) });
    if (id === 'guest') opts.push({ label: 'Could I stay the night?', fn: () => this.bed() });
    const who = e && this.v.personOf(e);
    if (who) opts.push(...this.v.mindOpts(who, () => this.keeper(id, e)), this.v.attackOpt(who));
    opts.push({ label: 'Goodbye', fn: () => null });
    this.v.say(R.name, `${K.hello}${discount && K.shop ? '\n\n(As one the Tomb trusts, you pay a tenth less here.)' : ''}`, opts);
  }
  // The Beauty Parlor, as a barber's chair (rpg/barber.js): open by day like any barber's, at the household's prices.
  parlor() { return { id: 'naz_parlor', name: 'The Beauty Parlor', title: 'Ninth Floor', alive: true, place: 'nazarick', back: () => this.keeper('parlor') }; }
  bed() {
    const S = this.S, h = (S.t % 86400) / HOUR;
    if (!mayStay(S) && !(this.v.hostile && INV.wonOver(S, 'wing9_guest', S.t))) return this.v.say('The Guest Room', `"Forgive me," the maid says. "The room is kept for guests the Tomb trusts."\n\n(Staying the night is for a ${NZ.RANKS[GUEST_ROOM_RANK].name} or higher, or one who wears the Ring of Ainz Ooal Gown.)`);
    if (h >= 6 && h < 20) return this.v.say('The Guest Room', `"The bed is turned down at eight in the evening," the maid says. "Come back then, if you would stay the night. It is ${fmtClock(S.t)} now."`);
    this.v.say('The Guest Room', 'A broad bed under a canopy, the sheets turned down, a lamp lit beside it. It is very quiet.', [
      { label: 'Sleep here until morning', fn: () => this.sleep() },
      { label: 'Not yet', fn: () => null },
    ]);
  }
  // A night in the Guest Room: to eight in the morning, everyone in your party rested and whole.
  sleep() {
    const g = this.g, S = this.S, bed = WING9.guest.bed;
    this.staying = true;
    g.placePlayer({ x: bed.x - 1, y: BASE + 1, z: bed.z }, Math.PI / 2);
    const h = (S.t % 86400) / HOUR, hours = (32 - h) % 24 || 24;
    for (let i = 0; i < Math.ceil(hours); i++) g.advanceTime(Math.min(1, hours - i) * HOUR, { sleeping: true });
    for (const c of g.partyChars()) { if (hours >= 8 && c.injured) c.injured = 0; CH.restore(c); } // eight hours mend a wound
    this.closing = false; this.staying = false;
    this.refresh(true);
    const N = NZ.naz(S), first = !N.guestNight;
    N.guestNight = dayOf(S.t);
    if (first) g.journal('You spent a night in the Guest Room on the Ninth Floor of the Great Tomb of Nazarick.');
    this.v.say('Morning', `You sleep better than you have in a long time. In the morning there is a maid at the door with hot water and a towel, and the floor outside is already at its work.\n\n(It is ${fmtClock(S.t)}. Your party is rested: full HP, MP and SP.)`);
  }
  bench() {
    const g = this.g, S = this.S;
    this.v.say('The station', 'You sit on the bench by the wall and watch the floor go about its day.', [
      // (a co-op world: the clock never jumps, so there is no waiting the hour away)
      ...(S.coop ? [] : [{ label: 'Wait an hour', fn: () => { g.advanceTime(HOUR); this.refresh(true); g.ui.toast(`An hour goes by. It is ${fmtClock(S.t)}.`, 3000); } }]),
      { label: 'Get up', fn: () => null },
    ]);
  }

  // ------------------------------------------------------------------ arriving, and leaving
  welcome() {
    const S = this.S, N = NZ.naz(S), ring = NZ.ringBearer(S), first = !N.ninthSeen;
    N.ninthSeen = true;
    if (first) this.g.journal('You were received as a guest on the Ninth Floor of the Great Tomb of Nazarick, the Royal Suite where its household lives.', true);
    // whoever of the Pleiades has the watch at the station just now (data/ninth_folk.js: there always is one by day)
    const w = ['yuri', 'cz', 'solution', 'entoma'].map((id) => NF[id]).find((p) => this.lay[p.id]?.place === 'station');
    if (this.v.hostile) return `The household goes up and down a floor of white marble in a hall of gold and dark wood, lit from above: the Ninth Floor, the Royal Suite, where the guild lived and its household lives still. To the south a long gallery runs away between doors under banners.${w ? `\n\n${w.name}, on watch at the station, turns to look at you, and does not say welcome.` : ''}\n\n${this.v.hostileNote()}`;
    const who = w ? `${w.name}, on watch at the station, turns to look at you.${ring ? ' When she sees the ring on your hand she goes very still, and then bows lower than you have ever seen anyone bow.' : ' "A guest," she says. "Welcome."'}` : '';
    return `The Gate lets you out onto a floor of white marble in a hall of gold and dark wood, lit from above: the Ninth Floor, the Royal Suite, where the guild lived and its household lives still. To the south a long gallery runs away between doors under banners; the household goes up and down it, and nobody runs.\n\n${who}\n\n(You may go anywhere on this floor except up, and through the doors. Speak to anyone. The Gate over the gold ring takes you back when you want to go; the floor closes to guests at ten at night. A guest the Tomb trusts can ask the Pleiad on watch to be taken down to the Sixth Floor.)`;
  }
  afterword() {
    if (this.thrown) return this.v.say('Shown out', 'The Gate sets you down where you stood. A little later a message arrives from Carne Village in Lupusregina\'s round hand: "You did WHAT? Don\'t come asking to visit for a week. Honestly."');
    return this.v.say('Back', 'The Gate lets you out where you stood. For a while everything outside seems very loud, and not quite clean.');
  }
}
