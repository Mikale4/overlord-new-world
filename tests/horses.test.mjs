// Faster travel: horses from the stable outside E-Rantel's north gate (rpg/horses.js), ridden in the open, and the
// Borderland Post coach between E-Rantel, the Roadside Waystation, Carne and Hollin (rpg/coach.js).
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const HR = await import('../js/rpg/horses.js');
const CO = await import('../js/rpg/coach.js');
const { B } = await import('../js/data/blocks.js');
const { buildRoster, resolveAnchor } = await import('../js/sim/npcs.js');
const { DAY, HOUR, hourOf } = await import('../js/sim/time.js');
const { ROADS, settlementAt, heightAt } = await import('../js/world/geo.js');
const { STABLE } = await import('../js/world/structures.js');
const EST = await import('../js/rpg/estate.js');
const { TTGenerator, TT_PLACES, TT_Y } = await import('../js/world/thistlewick.js');
const { roadConf: roadConfOf, fromUV } = await import('../js/world/longroad.js');

let world = null;
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world ||= new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 745, y: 30, z: 700 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, choice: (text, opts) => g.choices.push({ text, opts }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  return g;
}
const at = (g, x, z, y) => { const p = g.player.body.pos; p.x = x + 0.5; p.z = z + 0.5; p.y = y ?? g.world.surfaceY(x, z); g.intKey = null; };
// a horse standing where the game's entity would be
const horseEnt = (g) => { const w = g.S.horse.wait; g.entities.horse = { body: { pos: { ...w } }, yaw: 0.5 }; };

test('horses: faster than running in the open, a trot in town; hunger and wounds slow them; part-exchange', () => {
  const S = { coin: 1000, horse: null };
  assert.equal(HR.rideSpeed(null, false), 1);
  assert.equal(HR.buy(S, 'palfrey', 900, 0, 3), null);
  assert.equal(S.coin, 100);
  const h = S.horse;
  assert.ok(h.name && h.variant === HR.HORSES.palfrey.variant && h.wait === null);
  assert.equal(HR.rideSpeed(h, false), 1.9);
  assert.equal(HR.rideSpeed(h, true), HR.TOWN_PACE, 'a canter in the streets');
  // the faster the horse, the dearer; a horse that is not quicker than a cheaper one does something else beside its pace
  const ks = Object.keys(HR.HORSES), H = HR.HORSES;
  for (let i = 1; i < ks.length; i++) {
    assert.ok(H[ks[i]].price > H[ks[i - 1]].price, 'listed cheapest first');
    if (ks.slice(0, i).some((k) => H[k].speed >= H[ks[i]].speed)) assert.ok(H[ks[i]].trait, `${ks[i]} is slower than a cheaper horse, so it has a trait`);
  }
  assert.equal(new Set(ks.map((k) => H[k].variant)).size, ks.length, 'each kind has its own look');
  // fodder at dawn; none paid, it goes hungry and slows, and recovers when fed
  S.coin = 2;
  assert.match(HR.daily(S), /could not pay/);
  assert.ok(HR.rideSpeed(h, false) < 1.9 && h.hungry === 1);
  S.coin = 10;
  assert.match(HR.daily(S), /pace back/);
  assert.equal(S.coin, 10 - HR.FODDER);
  assert.equal(HR.rideSpeed(h, false), 1.9);
  // lame: a walk until it heals
  h.lame = 5 * DAY;
  assert.equal(HR.rideSpeed(h, false, DAY), HR.LAME);
  assert.equal(HR.rideSpeed(h, false, 6 * DAY), 1.9);
  assert.equal(HR.condition(h, DAY), 'lame');
  // trading the palfrey in for a courser: it counts toward the price
  S.coin = 2800 - HR.sellPrice(h, 6 * DAY) - 1;
  assert.match(HR.buy(S, 'courser', 2800, 6 * DAY, 1), /need 1 more copper, even with your own horse counted/);
  S.coin += 1;
  assert.equal(HR.buy(S, 'courser', 2800, 6 * DAY, 1), null);
  assert.equal(S.coin, 0);
  assert.equal(S.horse.kind, 'courser');
});

test('the stable stands outside the north gate, with its stablemaster, a paddock and a lane to the road', () => {
  const W = world ||= new World({});
  const b = W.plan.buildings.er_stable;
  assert.ok(b && b.kind === 'stable' && b.place === 'erantel' && b.outside);
  assert.ok(b.door.z < 606 && Math.abs(b.door.x - 763) < 3, 'north of the wall, by the gate');
  assert.ok(W.standable(HR.YARD.x, HR.YARD.y, HR.YARD.z), 'the yard where a horse waits is open ground');
  // the paddock is fenced, with a gate toward the stable
  const [x0, z0, x1, z1] = STABLE.paddock, y = 27;
  assert.equal(W.getBlock(x1, y, (z0 + z1) >> 1), B.FENCE);
  assert.equal(W.getBlock(x0, y, STABLE.gate), 0, 'the paddock gate is open');
  // Hedda keeps it, and a save from before she existed gains her
  const roster = buildRoster(W.plan), n = roster.stable_er;
  assert.ok(n && n.role === 'stablemaster' && n.late && n.home === 'er_stable');
  const w = resolveAnchor(W.plan, n, 'work', 0);
  assert.ok(w && Math.abs(w.x - b.door.x) < 6 && Math.abs(w.z - b.door.z) < 6);
});

test('riding: you mount at the yard, ride in the open, and get down indoors, to walk, or when carried off', () => {
  const g = makeGame(), S = g.S;
  S.coin = 300;
  assert.match(g.buyHorse('palfrey'), /need/);
  assert.equal(g.buyHorse('cob'), null);
  assert.equal(S.coin, 50);
  assert.deepEqual(S.horse.wait, HR.YARD, 'it waits in the stable yard');
  at(g, 740, 560); g.updateRiding();
  assert.equal(g.riding, false, 'not until you get on');
  horseEnt(g); g.mount();
  assert.equal(S.horse.wait, null);
  assert.ok(Math.hypot(g.player.body.pos.x - HR.YARD.x, g.player.body.pos.z - HR.YARD.z) < 0.01, 'you climb on where it stands');
  g.updateRiding();
  assert.equal(g.riding, true);
  // speed: 60% faster than running in open country (the cob), a canter in the streets
  const p = g.player.body.pos;
  Object.assign(p, { x: 700.5, z: 540.5 });
  assert.ok(!settlementAt(700, 540, 0));
  assert.equal(g.moveMul(), 1.6);
  Object.assign(p, { x: 745.5, z: 700.5 });
  assert.equal(g.moveMul(), HR.TOWN_PACE);
  // Z (or the footprints button): you get down, it waits where you were, and you go on at a run, not a walk
  at(g, HR.YARD.x, HR.YARD.z); g.lastRide = null; g.updateRiding();
  g.toggleWalk(); g.updateRiding();
  assert.equal(g.riding, false);
  assert.equal(!!g.walkMode, false, 'getting down does not leave you creeping along');
  assert.equal(g.moveMul(), 1, 'your own running pace again');
  g.toggleWalk();
  assert.equal(g.walkMode, true, 'on foot, Z walks quietly as before');
  g.toggleWalk();
  const d = Math.hypot(S.horse.wait.x - HR.YARD.x - 0.5, S.horse.wait.z - HR.YARD.z - 0.5);
  assert.ok(d > 1 && d < 1.5, 'it stands a step to your side, not on top of you');
  horseEnt(g); g.mount();
  assert.equal(g.walkMode, false, 'getting back on ends walking');
  g.updateRiding();
  // into the stable: you get down at the door and it waits outside
  const st = g.world.plan.buildings.er_stable, outside = { ...g.player.body.pos };
  at(g, st.work.x, st.work.z, st.work.y);
  assert.ok(g.interior(), 'the stable has a roof');
  g.lastRide = outside; g.updateRiding();
  assert.equal(g.riding, false);
  assert.deepEqual(S.horse.wait, outside);
  // carried off without it (dragged off to jail, say): it waits at the last place you rode it
  horseEnt(g); g.mount(); g.updateRiding();
  const last = { ...g.lastRide };
  at(g, 300, 300); g.updateRiding();
  assert.equal(g.riding, false);
  assert.deepEqual(S.horse.wait, last);
});

test('E gets you down from your horse as it got you up; talk, chests and the rest wait until you are on your feet', () => {
  const g = makeGame(), S = g.S;
  S.coin = 300; g.buyHorse('cob');
  at(g, 700, 540);
  S.horse.wait = g.besideYou(g.player.body.pos); horseEnt(g); g.mount(); g.updateRiding();
  assert.equal(g.riding, true);
  const id = Object.keys(S.npcs)[0], n = S.npcs[id];
  let ahead = null;
  g.entities.nearestTalkable = () => ahead;
  g.entities.unseenBy = () => false;
  // nothing in front of you: the prompt (and E, or the prompt button on a phone) is to get down
  let t = g.lookTarget();
  assert.equal(t?.label, `Get down from ${S.horse.name}`);
  // someone in front of you: still get down first; you talk to them on foot
  ahead = { kind: 'npc', npcId: id, body: { pos: { ...g.player.body.pos } } };
  t = g.lookTarget();
  assert.equal(t?.label, `Get down from ${S.horse.name}`);
  g.interact();
  assert.equal(g.riding, false);
  const w = S.horse.wait, p = g.player.body.pos;
  assert.ok(w && Math.hypot(w.x - p.x, w.z - p.z) > 1 && Math.hypot(w.x - p.x, w.z - p.z) < 2.5, 'it is tied up a step to your side');
  g.updateRiding();
  assert.equal(g.riding, false, 'and stays down');
  assert.equal(g.lookTarget()?.label, `Talk to ${n.name}`, 'on foot, E talks to them');
  // the edge of the map you can ride off from in the saddle
  ahead = null;
  horseEnt(g); g.mount(); g.updateRiding();
  g.lookAhead = () => ({ label: 'Travel: somewhere', travel: 'erantel' });
  assert.equal(g.lookTarget()?.label, 'Travel: somewhere');
});

test('your horse goes where the game takes you (an event you hurry to, a scene), except when you are carried off', () => {
  const g = makeGame(), S = g.S;
  S.coin = 300; g.buyHorse('cob');
  horseEnt(g); g.mount(); g.updateRiding();
  at(g, 700, 540); g.lastRide = { ...g.player.body.pos }; g.updateRiding();
  assert.equal(g.riding, true);
  // "Take part (go there)": the event's prompt puts you where it happens (game/live.js go): still in the saddle
  g.placePlayer({ x: 650, z: 520 }); g.updateRiding();
  assert.equal(g.riding, true, 'riding when you get there');
  assert.equal(S.horse.wait, null);
  assert.ok(Math.hypot(g.player.body.pos.x - 650.5, g.player.body.pos.z - 520.5) < 0.01);
  // tied up where you stood: led along, and tied up a step from you
  g.toggleWalk(); g.updateRiding();
  assert.ok(S.horse.wait);
  g.placePlayer({ x: 610, z: 500 }); g.updateRiding();
  assert.ok(Math.hypot(S.horse.wait.x - g.player.body.pos.x, S.horse.wait.z - g.player.body.pos.z) < 3, 'beside you where you were put');
  // put indoors (into the stable): it waits outside its walls, not in the stalls with you
  horseEnt(g); g.mount(); g.updateRiding();
  const st = g.world.plan.buildings.er_stable;
  g.placePlayer({ x: Math.floor(st.work.x), y: st.work.y, z: Math.floor(st.work.z) }); g.updateRiding();
  assert.ok(g.interior(), 'you are inside');
  assert.ok(S.horse.wait && !g.riding);
  const w = S.horse.wait, bb = st.bbox;
  assert.ok(!(w.x > bb[0] && w.x < bb[3] + 1 && w.z > bb[2] && w.z < bb[5] + 1), 'it waits outside the stable');
  assert.ok(Math.hypot(w.x - g.player.body.pos.x, w.z - g.player.body.pos.z) < 12, 'just outside');
  // a horse left in another place altogether stays there
  S.horse.wait = { x: 300, y: 30, z: 300 };
  g.placePlayer({ x: 700, z: 540 });
  assert.deepEqual(S.horse.wait, { x: 300, y: 30, z: 300 });
  // carried off without it: a move that says so, or onto another map
  at(g, 700, 540); S.horse.wait = g.besideYou(g.player.body.pos); horseEnt(g); g.mount(); g.updateRiding();
  const last = { ...g.lastRide };
  g.placePlayer({ x: 650, z: 520 }, 0, { leaveHorse: true }); g.updateRiding();
  assert.equal(g.riding, false); assert.deepEqual(S.horse.wait, last, 'left where you last rode it');
  horseEnt(g); g.mount(); g.updateRiding();
  const last2 = { ...g.lastRide };
  g.mapSwap = true; g.placePlayer({ x: 610, z: 500 }); g.updateRiding();
  assert.deepEqual(S.horse.wait, last2, 'nor onto another map it did not come to');
});

test('robbers who beat you take your horse; the stable treats a wound and fetches a horse left far away', () => {
  const g = makeGame(), S = g.S;
  S.coin = 1000; g.buyHorse('cob');
  const name = S.horse.name;
  // the stable: fetched back from where you left it, and a wound treated
  S.horse.wait = { x: 300, y: 30, z: 300 };
  assert.equal(g.fetchHorse(), null);
  assert.deepEqual(S.horse.wait, HR.YARD);
  assert.match(g.vetHorse(), /not lame/);
  S.horse.lame = S.t + 2 * DAY;
  assert.equal(g.vetHorse(), null);
  assert.equal(S.horse.lame, 0);
  // you rode into a fight with bandits and lost
  g.horseInFight = true;
  g.defeat({ meta: {}, units: [{ side: 'enemy', tags: ['humanoid', 'human'], alive: true, name: 'Bandit' }] });
  assert.equal(S.horse, null);
  assert.ok(S.journal.some((j) => j.text.includes(name) && /beaten/.test(j.text)));
  // selling: forty in the hundred back
  S.coin = 1000;
  assert.equal(g.buyHorse('palfrey'), null);
  const c0 = S.coin;
  assert.equal(g.sellHorse(), null);
  assert.equal(S.coin - c0, Math.round(900 * HR.RESALE));
});

test('the coach: its stops are on the road in order, each with a signpost; timetable, fares and the ride itself', () => {
  const W = world ||= new World({});
  // the stops are in order along the line, each by the road, with a signpost and a bench on the ground
  assert.ok(CO.AT.erantel < CO.AT.waystation && CO.AT.waystation < CO.AT.carne && CO.AT.carne < CO.AT.hollin);
  const roadPts = ROADS.filter((r) => ['carne_erantel', 'hollin_carne'].includes(r.id)).flatMap((r) => r.pts);
  for (const [id, s] of Object.entries(CO.STOPS)) {
    const L = CO.homeLine(id), p = CO.linePoint(L, L.at[id]);
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 6, `${id} is on its line's route`);
    let sign = null;
    for (let y = 60; y > 5 && !sign; y--) if (W.getBlock(s.sign[0], y, s.sign[1]) === B.SIGN) sign = y;
    assert.ok(sign, `${id} has its signpost`);
    assert.ok(!W.isSolid(s.sign[0], sign - 1, s.sign[1]) || W.getBlock(s.sign[0], sign - 1, s.sign[1]) === B.LOG, `${id}'s sign is on its post`);
    assert.ok(roadPts.length);
    assert.equal(CO.stopAt(s.sign[0] + 1, s.sign[1]), id);
  }
  // the next coach: west from E-Rantel at 06:00 waits for the 07:00; eastbound from Carne comes from Hollin
  const day0 = 10 * DAY;
  const w = CO.nextCoach('erantel', 'carne', day0 + 6 * HOUR);
  assert.equal(w.depart, day0 + 7 * HOUR);
  assert.ok(Math.abs(w.arrive - w.depart - CO.hours('erantel', 'carne') * HOUR) < 1);
  assert.equal(w.fare, Math.max(4, Math.round((CO.AT.carne - CO.AT.erantel) * CO.PER_BLOCK)));
  assert.equal(CO.nextCoach('erantel', 'carne', day0 + 6 * HOUR, 3).fare, w.fare * 3, 'per head');
  const e = CO.nextCoach('carne', 'erantel', day0 + 8 * HOUR);
  assert.ok(Math.abs(hourOf(e.depart) - (9 + CO.hours('hollin', 'carne'))) < 0.01, 'the 09:00 from Hollin, as it calls at Carne');
  // after the last coach of the day: the first tomorrow
  const late = CO.nextCoach('erantel', 'hollin', day0 + 20 * HOUR);
  assert.equal(late.depart, day0 + DAY + 7 * HOUR);
  // the timetable at Carne agrees
  const tt = CO.timetable('carne').filter((t) => t.line === 'post');
  assert.equal(tt.length, 2);
  assert.ok(Math.abs(tt[0].times[0] - (7 + CO.hours('erantel', 'carne'))) < 1e-9);
  assert.equal(CO.timetable('hollin').filter((t) => t.line === 'post').length, 1, 'only eastbound from the end of the line');
});

test('riding the coach: you wait for it, pay, and are set down at the stop; robbers can stop it', () => {
  const g = makeGame(), S = g.S;
  S.t = 10 * DAY + 6 * HOUR; S.coin = 100; S.party = [];
  at(g, CO.STOPS.erantel.x, CO.STOPS.erantel.z);
  const c = CO.nextCoach('erantel', 'carne', S.t);
  assert.equal(g.coachRide('erantel', 'carne', false), null);
  assert.equal(S.coin, 100 - c.fare);
  assert.ok(S.t >= c.arrive - 1);
  const p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - CO.STOPS.carne.x, p.z - CO.STOPS.carne.z) < 2, 'set down at Carne');
  // too poor
  S.coin = 1;
  assert.match(g.coachRide('carne', 'hollin', false), /fare/);
  // robbers: keep your head down, and the guard fights them out of sight (fightUnseen): he wins, or they take a share of your purse
  S.coin = 400;
  g.choices = [];
  assert.equal(g.coachRide('carne', 'erantel', true), null);
  assert.equal(g.choices.length, 1);
  const ch = g.choices[0];
  assert.match(ch.text, /Robbers block the road/);
  const coach = g.entities.list.find((e) => e.name === 'The Borderland Post');
  assert.ok(coach && coach.scenery && coach.blockGrid, 'the coach stands on the road, cover in a fight');
  assert.ok(Math.hypot(coach.body.pos.x - p.x, coach.body.pos.z - p.z) < 3);
  assert.ok(ch.opts[0].threat, 'the fight shows its danger');
  const coin = S.coin;
  ch.opts[1].fn();
  assert.ok(S.coin === coin || S.coin === coin - Math.floor(coin * CO.ROB_TAKE));
  assert.ok(Math.hypot(p.x - CO.STOPS.erantel.x, p.z - CO.STOPS.erantel.z) < 2, 'the coach still gets you there');
  assert.ok(!g.entities.list.includes(coach), 'and drives on');
  assert.ok(S.journal.some((j) => /sets you down at E-Rantel/.test(j.text)));
});

test('a coach stands waiting at each stop through the day, clear of the houses, and you get on it there', async () => {
  const W = world ||= new World({});
  const { pushOutOf } = await import('../js/game/convoy.js');
  const { Entities } = await import('../js/game/entities.js');
  const day0 = 10 * DAY;
  for (const id of Object.keys(CO.STOPS)) {
    const c = CO.calls(id);
    assert.equal(c.length, CO.linesAt(id).reduce((a, L) => a + L.departs.length * 2, 0), `${id}: a call each way for every departure on every line through it (an arrival at an end counts)`);
    assert.equal(CO.standing(id, day0 + (c[0] - 0.6) * HOUR), false, `${id}: nothing there before dawn`);
    assert.equal(CO.standing(id, day0 + c[0] * HOUR), true);
    assert.equal(CO.standing(id, day0 + (c[c.length - 1] + 0.4) * HOUR), true, `${id}: the last coach in still waits there`);
    assert.equal(CO.standing(id, day0 + 22 * HOUR), false, `${id}: put up for the night`);
    // it stands on open ground on the road, and whoever it sets down at the stop is not inside it
    const a = CO.standAt(id), s = CO.STOPS[id], e = { yaw: a.yaw, body: { pos: { x: a.x, y: 0, z: a.z } } };
    const gy = W.surfaceY(Math.floor(a.x), Math.floor(a.z), Math.floor(heightAt(a.x, a.z)) + 1, 3, 6);
    e.body.pos.y = gy;
    const cs = Math.cos(a.yaw), sn = Math.sin(a.yaw);
    for (let lz = -1.6; lz <= 3.8; lz += 0.4) for (let lx = -1.1; lx <= 1.1; lx += 0.4) {
      const x = Math.floor(a.x + lz * sn + lx * cs), z = Math.floor(a.z + lz * cs - lx * sn);
      for (let dy = 0; dy < 3; dy++) assert.ok(!W.isSolid(x, gy + dy, z), `${id}: nothing solid under the coach at ${x},${gy + dy},${z}`);
    }
    assert.equal(pushOutOf({ x: s.x + 0.5, y: gy, z: s.z + 0.5 }, e), false, `${id}: the stop itself is clear of it`);
    assert.ok(Math.hypot(a.x - s.x, a.z - s.z) < 8, `${id}: right by the stop`);
    // walking into it pushes you out to its side
    const P = { x: a.x + sn * 1, y: gy, z: a.z + cs * 1 };
    assert.equal(pushOutOf(P, e), true);
    assert.ok(Math.abs((P.x - a.x) * cs - (P.z - a.z) * sn) >= 0.94);
  }
  // in the game: the coach at the stop is something to use, and using it opens the timetable and fares for that stop
  const g = makeGame(), S = g.S;
  S.t = day0 + 9 * HOUR;
  g.entities.nearestTalkable = Entities.prototype.nearestTalkable;
  g.lookTarget = g.lookTarget.bind(g);
  let opened = null;
  g.ui.openCoach = (o) => { opened = o; };
  const a = CO.standAt('carne');
  const coach = g.coachOnRoad(a.x, a.z, a.yaw, 'carne');
  assert.ok(coach.talkable && coach.coachStop === 'carne' && coach.blockGrid);
  // stand beside its team, facing it: far from its back end, but in reach of it
  const sn = Math.sin(a.yaw), cs = Math.cos(a.yaw), p = g.player.body.pos;
  p.x = a.x + sn * 3.2 + cs * 1.6; p.z = a.z + cs * 3.2 - sn * 1.6; p.y = coach.body.pos.y;
  g.player.yaw = Math.atan2(a.x + sn * 3.2 - p.x, a.z + cs * 3.2 - p.z);
  const t = g.lookTarget();
  assert.equal(t?.label, 'Board: The Borderland Post');
  g.interact();
  assert.deepEqual(opened, { stop: 'carne' });
});

test('your horse comes with you on the coach, tied behind, and is handed back to you where you get off', () => {
  const g = makeGame(), S = g.S;
  S.t = 10 * DAY + 6 * HOUR; S.coin = 500; S.party = [];
  // ridden to the stop
  assert.equal(g.buyHorse('cob'), null);
  const h = S.horse;
  at(g, CO.STOPS.erantel.x, CO.STOPS.erantel.z);
  h.wait = null; g.riding = true;
  assert.equal(g.horseComes('erantel'), true);
  assert.equal(g.coachRide('erantel', 'carne', false), null);
  const p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - CO.STOPS.carne.x, p.z - CO.STOPS.carne.z) < 2);
  assert.ok(h.wait && Math.hypot(h.wait.x - p.x, h.wait.z - p.z) < 2.5, 'standing beside you at Carne, ready to ride');
  assert.equal(g.riding, false);
  assert.ok(CO.standing('carne', S.t), 'and the coach waits at Carne to take you on or back');
  assert.ok(S.journal.some((j) => new RegExp(`unties ${h.name}`).test(j.text)));
  // tied up near the stop (the stable yard is): it comes too
  S.t = 10 * DAY + 6 * HOUR + DAY; h.wait = { ...HR.YARD };
  at(g, CO.STOPS.erantel.x, CO.STOPS.erantel.z);
  assert.equal(g.horseComes('erantel'), true, 'the yard is a few paces from the stop');
  assert.equal(g.coachRide('erantel', 'hollin', false), null);
  assert.ok(Math.hypot(h.wait.x - CO.STOPS.hollin.x, h.wait.z - CO.STOPS.hollin.z) < 4, 'at Hollin with you');
  // left far off: it stays where it is
  const far = { x: CO.STOPS.carne.x, y: 30, z: CO.STOPS.carne.z };
  h.wait = { ...far };
  assert.equal(g.horseComes('hollin'), false);
  assert.equal(g.coachRide('hollin', 'erantel', false), null);
  assert.deepEqual(h.wait, far, 'still tied up at Carne');
  // robbers who beat you lead off the horse tied behind the coach
  h.wait = null;
  at(g, CO.STOPS.erantel.x, CO.STOPS.erantel.z);
  g.choices = [];
  let started = null;
  g.startBattle = (o) => { started = o; g.horseInFight = false; };
  assert.equal(g.coachRide('erantel', 'carne', true), null);
  const coach = g.entities.list.find((e) => e.name === 'The Borderland Post' && !e.coachStop);
  assert.ok(Math.hypot(h.wait.x - coach.body.pos.x, h.wait.z - coach.body.pos.z) < 3.5, 'tied at the tail of the stopped coach');
  g.choices[0].opts[0].fn();
  assert.ok(started && g.horseInFight, 'it is there to be taken');
});

test('the coach goes further as you know more of the borderlands: branch lines to places you have been, changing where lines meet', () => {
  const g = makeGame(), S = g.S;
  S.t = 10 * DAY + 6 * HOUR; S.coin = 1000; S.party = [];
  const branch = Object.keys(CO.STOPS).filter((id) => CO.STOPS[id].places);
  assert.deepEqual(branch.sort(), ['crypt', 'foothills', 'hideout', 'lake', 'mine', 'proving']);
  // a new game knows the Post's own line and nothing beyond it
  for (const id of CO.ORDER) assert.ok(CO.served(S, id));
  for (const id of branch) assert.equal(CO.served(S, id), false, `${id} is not served yet`);
  at(g, CO.STOPS.hollin.x, CO.STOPS.hollin.z);
  assert.match(g.coachRide('hollin', 'proving', false), /never been/);
  assert.equal(S.coin, 1000, 'no fare taken');
  // once you have been to the Proving Ground, the coach takes you there, changing at E-Rantel
  S.visited.proving = S.t;
  assert.ok(CO.served(S, 'proving'));
  const c = CO.nextCoach('hollin', 'proving', S.t);
  assert.deepEqual(c.change, ['erantel']);
  assert.deepEqual(c.legs.map((l) => l.line), ['post', 'west']);
  assert.equal(c.fare, c.legs.reduce((a, l) => a + l.fare, 0));
  assert.ok(c.legs[1].depart >= c.legs[0].arrive - 60, 'the second coach leaves after the first gets in');
  assert.ok(c.legs[1].risk === 0 && Math.abs(c.risk - c.legs[0].risk) < 1e-12, 'nobody robs the West Gate coach in sight of the towers');
  assert.equal(g.coachRide('hollin', 'proving', false), null);
  assert.equal(S.coin, 1000 - c.fare);
  assert.ok(S.t >= c.arrive - 1);
  const p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - CO.STOPS.proving.x, p.z - CO.STOPS.proving.z) < 2, 'set down at the Proving Ground');
  assert.ok(S.journal.some((j) => /change coaches at E-Rantel/.test(j.text) && /the Proving Ground/.test(j.text)));
  // standing at a stop's sign is knowing it, too (the timetable there marks it)
  const S2 = { visited: {}, coachKnown: { lake: 1 } };
  assert.ok(CO.served(S2, 'lake') && !CO.served(S2, 'mine'));
  // the mine to the crypt: three coaches, changing at Carne and at E-Rantel
  S.visited.mine = S.t; S.visited.crypt = S.t;
  assert.deepEqual(CO.nextCoach('mine', 'crypt', S.t).change, ['carne', 'erantel']);
  // the Katze track is riskier than the Carne road; one coach all the way never means a change
  assert.ok(CO.nextCoach('erantel', 'crypt', S.t).risk > CO.nextCoach('erantel', 'carne', S.t).risk);
  assert.equal(CO.nextCoach('erantel', 'hollin', S.t).legs.length, 1);
  // the timetable at Carne has its branch coaches to the mine and the foothills
  assert.deepEqual(CO.timetable('carne').map((t) => t.toward).sort(), ['erantel', 'foothills', 'hollin', 'mine']);
  // caves are not regions: standing near the mine's mouth is having been there (game.js periodic)
  const g2 = makeGame();
  g2.periodic = Game.prototype.periodic;
  assert.ok(!g2.S.visited.mine);
  at(g2, CO.STOPS.mine.x, CO.STOPS.mine.z);
  try { g2.periodic(); } catch { /* the rest of the checks need more of the game than this test builds */ }
  assert.ok(g2.S.visited.mine, 'the mine is known');
});

test('robbers on a branch line stop the coach on the open road, never inside E-Rantel\'s walls', async () => {
  const { erZone } = await import('../js/world/structures.js');
  for (const day of [10, 11, 12]) {
    const g = makeGame(), S = g.S;
    S.t = day * DAY + 7 * HOUR + day * 977; S.coin = 400; S.party = [];
    S.visited.crypt = S.t;
    at(g, CO.STOPS.erantel.x, CO.STOPS.erantel.z);
    g.choices = [];
    assert.equal(g.coachRide('erantel', 'crypt', true), null);
    assert.equal(g.choices.length, 1);
    const p = g.player.body.pos;
    assert.ok(erZone(p.x, p.z) < 0, `outside the walls (${p.x.toFixed(0)}, ${p.z.toFixed(0)})`);
    g.choices[0].opts[1].fn(); // keep your head down
    assert.ok(Math.hypot(p.x - CO.STOPS.crypt.x, p.z - CO.STOPS.crypt.z) < 2, 'the coach still gets you to the crypt');
  }
});

test('Teleportation takes your horse along: ridden you arrive in the saddle, tied beside you it arrives beside you, left far away it stays', () => {
  const g = makeGame(), S = g.S, c = S.player;
  S.coin = 2000; g.buyHorse('cob');
  c.classes = { mage: 15, archmage: 4 }; c.mp = 999;
  S.visited = { ...(S.visited || {}), carne: 1, hollin: 1, erantel: 1 };
  g.mode = 'explore';
  const cast = () => {
    const dest = g.teleportDestinations()[0];
    assert.ok(dest, 'somewhere to go');
    c.mp = 999;
    const msg = g.castField(c, 'teleportation', c, { dest: dest.id });
    assert.ok(!/cannot|Choose|Not now/.test(msg), msg);
    return { dest, msg };
  };
  // ridden
  at(g, 700, 540); S.horse.wait = g.besideYou(g.player.body.pos); horseEnt(g); g.mount(); g.updateRiding();
  assert.ok(g.riding);
  const r1 = cast();
  assert.match(r1.msg, new RegExp(`${S.horse.name} comes through with you`));
  g.updateRiding();
  assert.ok(g.riding && !S.horse.wait, 'still in the saddle at ' + r1.dest.name);
  // tied up beside you
  g.dismount(); g.updateRiding();
  assert.ok(S.horse.wait);
  const before = { ...g.player.body.pos };
  cast();
  const p = g.player.body.pos;
  assert.ok(Math.hypot(p.x - before.x, p.z - before.z) > 40, 'you went somewhere');
  assert.ok(S.horse.wait && Math.hypot(S.horse.wait.x - p.x, S.horse.wait.z - p.z) < 12, 'it waits beside you where you landed');
  // left in another place altogether: it stays there
  S.horse.wait = { x: 300, y: 30, z: 300 };
  const r3 = cast();
  assert.deepEqual(S.horse.wait, { x: 300, y: 30, z: 300 });
  assert.doesNotMatch(r3.msg, /comes through/);
});

// ------------------------------------------------------------------ more kinds, in every land, named by you (#427)
const pos = (g) => g.player.body.pos;
const beside = (g, d = 4) => { const w = g.S.horse.wait, p = pos(g); return !!w && Math.hypot(w.x - p.x, w.z - p.z) < d; };
function rider(kind = 'cob') {
  const g = makeGame(), S = g.S;
  g.mode = 'explore'; g.endCourt = () => {}; g.autosave = () => {};
  S.coin = 100000; assert.equal(g.buyHorse(kind, 'Biscuit'), null);
  at(g, 700, 540); S.horse.wait = g.besideYou(pos(g)); horseEnt(g); g.mount(); g.updateRiding();
  assert.ok(g.riding);
  return g;
}

test('you name your horse as you buy it, and can give it another name later', () => {
  const g = makeGame(), S = g.S;
  S.coin = 5000;
  assert.equal(g.buyHorse('cob', '  Lady   Marmalade <b>  '), null);
  assert.equal(S.horse.name, 'Lady Marmalade b');
  assert.ok(S.journal.some((j) => j.text.includes('You buy Lady Marmalade b, an old cob.')));
  assert.equal(g.renameHorse('Thunder'), null);
  assert.equal(S.horse.name, 'Thunder');
  assert.ok(S.journal.some((j) => /Lady Marmalade b answers to Thunder now/.test(j.text)));
  assert.match(g.renameHorse('   '), /needs a name/);
  assert.equal(S.horse.name, 'Thunder');
  g.renameHorse('A name that is far too long for a horse');
  assert.ok([...S.horse.name].length <= HR.NAME_MAX);
  // no name given: one of the stable's own
  assert.equal(g.buyHorse('palfrey', ''), null);
  assert.ok(S.horse.name.length > 1 && S.horse.kind === 'palfrey');
});

test('what each kind does beside its pace', () => {
  const of = (kind, o = {}) => ({ ...HR.horseFor(kind, 1, 0), ...o });
  const g = makeGame(), S = g.S;
  // fodder: the pony eats half, the mule nothing (and never goes hungry)
  for (const [kind, cost] of [['pony', 2], ['cob', 4], ['mule', 0], ['bone', 0], ['stone', 0]]) { const T = { coin: 10, horse: of(kind) }; HR.daily(T); assert.equal(T.coin, 10 - cost, kind); }
  const poor = { coin: 0, horse: of('mule') }; HR.daily(poor); assert.equal(poor.horse.hungry, 0);
  // the White of Re-Estize keeps its pace in the streets; the hunter is quiet; the draught horse carries
  assert.equal(HR.rideSpeed(of('royal'), true), 1.9);
  assert.equal(HR.rideSpeed(of('cob'), true), HR.TOWN_PACE);
  S.horse = of('cob'); g.riding = true; const loud = g.stealthMul();
  S.horse = of('hunter'); assert.ok(g.stealthMul() < loud);
  g.updateRiding(); S.horse = of('cob'); g.riding = false; at(g, 700, 540); S.horse.wait = g.besideYou(pos(g)); const light = g.weightLimit();
  S.horse = of('draught', { wait: S.horse.wait }); assert.equal(g.weightLimit(), light + 35, 'while it is with you');
  S.horse.wait = { x: 300, y: 30, z: 300 }; assert.equal(g.weightLimit(), light, 'not when it is far off');
  assert.ok(HR.deepOf(of('draught')) > HR.DEEP);
  // wounds: the charger never, the Sleipnir a day
  assert.equal(HR.woundChance(of('charger')), 0); assert.equal(HR.lameFor(of('sleipnir')), 1); assert.equal(HR.lameFor(of('cob')), HR.LAME_DAYS);
  // the long road: the days are fewer in the saddle, fewer still on the Empire's post horses
  assert.ok(HR.roadPace(null) === 1 && HR.roadPace(of('cob')) > 1 && HR.roadPace(of('post')) > HR.roadPace(of('courser')));
  assert.equal(HR.roadPace(of('courser', { lame: 100 }), 50), 1 + (HR.LAME - 1) * 0.5, 'a lame horse hardly helps');
  // robbers cannot lead the charger off
  S.coin = 50; S.horse = of('charger', { name: 'Anvil' }); g.horseInFight = true;
  g.defeat({ meta: {}, units: [{ side: 'enemy', tags: ['humanoid', 'human'], alive: true, name: 'Bandit' }] });
  assert.equal(S.horse?.name, 'Anvil');
  assert.ok(beside(g), 'standing over you');
  assert.ok(S.journal.some((j) => /Anvil would not be led away/.test(j.text)));
});

test('each land sells its own horses: outside E-Rantel, and in the coach yard outside every city abroad', () => {
  const at0 = HR.stockAt('world', {});
  assert.ok(at0.length >= 6 && !at0.includes('bone') && HR.stockAt('world', { 'erantel.sorcerer': 1 }).includes('bone'), 'the dead ones only once E-Rantel is the Sorcerer King\'s');
  const everywhere = new Set(Object.keys(HR.STABLES).flatMap((r) => HR.stockAt(r, { 'erantel.sorcerer': 1 })));
  assert.equal(everywhere.size, Object.keys(HR.HORSES).length, 'every kind is sold somewhere');
  assert.ok(HR.stockAt('arwintar').includes('sleipnir'));
  const g = rider();
  for (const region of Object.keys(HR.STABLES).filter((r) => r !== 'world')) {
    g.enterCity(region, null);
    const st = g.cityStable(), W = g.world, M = W.plan.meta[region];
    assert.ok(M && st, region);
    assert.deepEqual(st.stock.map((q) => q.kind), HR.stockAt(region, g.S.flags), `${region}: one of each for sale`);
    for (const q of [...st.stock, st.yard]) {
      assert.ok(W.standable(Math.floor(q.x), q.y, Math.floor(q.z)), `${region}: ${q.kind || 'the yard'} stands on open ground`);
      assert.ok(Math.hypot(q.x - W.plan.meta.coach.work.x, q.z - W.plan.meta.coach.work.z) < 18, `${region}: near whoever sells it`);
    }
    for (let i = 0; i < st.stock.length; i++) for (let j = i + 1; j < st.stock.length; j++) assert.ok(Math.hypot(st.stock[i].x - st.stock[j].x, st.stock[i].z - st.stock[j].z) > 3, `${region}: room between them`);
    // whoever keeps it is a person of the city
    assert.ok(Object.values(g.S.npcs).some((n) => n.city === region && n.venue === 'home') || region === 'holy', region);
    g.leaveCity();
  }
  // bought abroad: it waits in that yard, on that land
  g.enterCity('arwintar', null);
  g.S.coin = 100000;
  assert.equal(g.buyHorse('sleipnir', 'Eight'), null);
  assert.equal(HR.waitMap(g.S.horse), 'arwintar');
  assert.ok(Math.hypot(g.S.horse.wait.x - g.cityStable().yard.x, g.S.horse.wait.z - g.cityStable().yard.z) < 0.01);
});

test('your horse comes with you to every land outside the borderlands, ridden or tied up near you, and home again', () => {
  const g = rider(), S = g.S;
  // in the saddle into each foreign city, about its streets, and home
  for (const region of ['arwintar', 'capital', 'theocracy', 'argland', 'dwarves', 'holy', 'holy_north']) {
    g.enterCity(region, null); g.updateRiding();
    assert.equal(g.mapKey(), region);
    assert.ok(g.riding && !S.horse.wait, `riding outside ${region}`);
    g.leaveCity(); g.updateRiding();
    assert.ok(g.mapKey() === 'world' && g.riding, `and home from ${region}`);
  }
  // tied up beside you: led along, and tied up beside you there
  g.dismount(); g.updateRiding();
  g.enterCity('arwintar', null); g.updateRiding();
  assert.ok(!g.riding && beside(g) && S.horse.wait.m === 'arwintar');
  assert.equal(g.horseWithYou(), true);
  // left in the city: it stays there, and is there when you are back
  const p = pos(g), left = { ...S.horse.wait };
  p.x += 80; g.leaveCity(); g.updateRiding();
  assert.deepEqual(S.horse.wait, left);
  assert.equal(g.horseWithYou(), false, 'it is not here, whatever its coordinates');
  assert.equal(HR.waitMap(S.horse), 'arwintar');
  // fetched home from abroad: dearer than from down the road
  S.coin = 1000;
  assert.equal(g.fetchHorse(), null);
  assert.equal(S.coin, 1000 - HR.FETCH_ABROAD);
  assert.deepEqual(S.horse.wait, HR.YARD);
  // your own land
  S.estate = EST.newEstate('forest', S.t);
  at(g, 700, 540); S.horse.wait = g.besideYou(pos(g)); horseEnt(g); g.mount(); g.updateRiding();
  g.enterEstate(); g.updateRiding();
  assert.ok(g.riding && g.mapKey() === 'estate', 'riding on your land');
  const spot = { ...pos(g) };
  g.enterEstate({ ...spot, yaw: 0 }); g.updateRiding(); // (built on: the land drawn again)
  assert.ok(g.riding, 'still in the saddle when the land is drawn again');
  g.leaveEstate(); g.updateRiding();
  assert.ok(g.riding && g.mapKey() === 'world', 'and home');
  // Trap Trick's country, by the trail (its scene is only drawn in a browser: here, the way in as game.js enterTT takes it)
  const tt = (place, stays = false) => {
    g.horseStays = stays; const came = g.horseLeaves(); g.horseStays = false;
    g.world = new World({}, new TTGenerator(place, {})); g.city = { region: 'tt_' + place, gen: g.world.gen, tt: true };
    const [x, z] = TT_PLACES[place].arrive[Object.keys(TT_PLACES[place].arrive)[0]], [ox, oz] = TT_PLACES[place].O, p = pos(g);
    p.x = ox + x; p.z = oz + z; p.y = TT_Y; g.horseLands(came); g.updateRiding();
  };
  tt('town'); assert.ok(g.riding && g.mapKey() === 'tt_town', 'riding into Thistlewick');
  tt('farm'); assert.ok(g.riding, 'and on to the farm');
  tt('town');
  const hatch = { ...g.lastRide };
  tt('garden', true); assert.ok(!g.riding, 'not down the hatch into her garden');
  assert.deepEqual(S.horse.wait, hatch);
  assert.equal(g.horseWithYou(), false, 'it is not down there with you');
  tt('town', true); assert.deepEqual(S.horse.wait, hatch, 'where you got down');
  const w = S.horse.wait; Object.assign(pos(g), { x: w.x + 1, y: w.y, z: w.z }); g.updateRiding(); horseEnt(g); g.mount(); g.updateRiding();
  assert.ok(g.riding, 'there when you climb out');
  g.leaveTT(); g.updateRiding();
  assert.ok(g.riding && g.mapKey() === 'world', 'and back down the trail');
  // carried off (jail, or the Tomb): it waits where you last rode it
  g.enterCity('capital', null); g.updateRiding();
  const last = { ...g.lastRide };
  assert.equal(last.m, 'capital');
  g.placePlayer(g.world.plan.meta.capital.jail, undefined, { leaveHorse: true }); g.updateRiding();
  assert.ok(!g.riding);
  assert.deepEqual(S.horse.wait, last);
});

test('the long road in the saddle: your horse walks it with you, and the days are fewer', () => {
  const g = rider(), S = g.S;
  S.road = { region: 'arwintar', home: false, days: 5, since: S.t, risk: 0, danger: 0 };
  g.enterRoad(); g.updateRiding();
  assert.equal(g.mapKey(), 'road_arwintar');
  assert.ok(g.riding, 'riding down the road');
  const walk = (ride) => {
    const M = g.world.plan.meta.road, T = S.road;
    T.u = 40;
    const C = roadConfOf(T.region), q = fromUV(C, 40, 48), r = fromUV(C, 44, 48);
    if (ride !== g.riding) { if (g.riding) { g.dismount(); g.updateRiding(); } }
    const p = pos(g); p.x = q.x; p.z = q.z; g.lastRide = g.riding ? g.horseSpot(p) : null; g.roadTick();
    const t0 = S.t; p.x = r.x; p.z = r.z; if (g.riding) g.lastRide = g.horseSpot(p); g.roadTick();
    void M;
    return S.t - t0;
  };
  const rode = walk(true), onFoot = walk(false);
  assert.ok(rode > 0 && Math.abs(onFoot / rode - HR.roadPace(S.horse)) < 0.01, `${onFoot} against ${rode}`);
  assert.equal(g.roadTook({ days: 5, since: S.t - 3.2 * DAY }), '3 days');
  // tied up on the road and left there: it waits on that road, and nowhere else
  assert.equal(S.horse.wait.m, 'road_arwintar');
});

test('on a wagon or the coach between lands your horse is tied on behind, goes where it goes, and is loose at the end', () => {
  const g = rider(), S = g.S;
  const cv = { ent: { body: { pos: { x: 690, y: 30, z: 540 } }, yaw: 0 }, w: { name: 'the coach' }, spawned: () => true, ground: () => 30, local(x, z) { const p = this.ent.body.pos; return { x: p.x + x, z: p.z + z }; } };
  g.convoy = cv; g.aboard = cv; g.updateRiding();
  assert.equal(g.riding, false);
  assert.equal(S.horse.wait.tow, true, 'tied on behind');
  cv.ent.body.pos.x = 740; g.updateRiding();
  assert.ok(Math.abs(S.horse.wait.x - 740) < 0.01 && Math.abs(S.horse.wait.z - 536.5) < 0.01, 'it goes where the wagon goes');
  // from there onto another land aboard it: still tied on
  g.aboard = null; g.convoy = null;
  for (let i = 0; i < 125; i++) g.updateRiding();
  assert.ok(!S.horse.wait.tow, 'loose once the wagon is gone');
  assert.ok(Math.abs(S.horse.wait.x - 740) < 0.01, 'where it was untied');
});

test('every kind has its own figure: the first four as they were, a team or a stranger\'s horse one of those, and eight legs on a Sleipnir', async () => {
  const { presetModel, animate } = await import('../js/render/models.js');
  const { buildBeast } = await import('../js/render/beasts.js');
  for (const [k, H] of Object.entries(HR.HORSES)) {
    const m = presetModel('horse', { variant: H.variant, scale: H.scale || 1 }), R = m.userData.rig;
    assert.ok(R.legs.length === 4 && R.legs.every(Boolean) && R.head && R.tail, k);
    assert.equal(!!R.legs2, k === 'sleipnir', `${k}: legs`);
    for (const st of ['walk', 'run', 'idle', 'sleep']) animate(m, 0.1, st);
    // the saddle is under the rider: the top of its back is where they sit
    assert.ok(HR.seatOf({ kind: k }) > 0.8 && HR.seatOf({ kind: k }) < 1.45, k);
  }
  const mat = new (await import('../vendor/three/three.module.min.js')).MeshLambertMaterial();
  const geo = (o) => { let id = null; buildBeast('horse', o, mat).body.traverse((q) => { id ||= q.geometry?.uuid; }); return id; };
  const plain = new Set([0, 1, 2, 3].map((v) => geo({ variant: v })));
  for (let s = 0; s < 40; s++) assert.ok(plain.has(geo({ seed: 'team' + s })), 'a horse nobody chose is an ordinary one');
});

// ---- #480: the great horses
const kindOf = (kind, o = {}) => ({ ...HR.horseFor(kind, 1, 0), ...o });

test('ten kinds and more outrun the courser, the Falling Star by far the most', () => {
  const H = HR.HORSES, quick = Object.keys(H).filter((k) => H[k].speed > H.courser.speed);
  assert.ok(quick.length >= 14, quick.join(' '));
  assert.equal(HR.TOP, 'star');
  assert.ok(Object.values(H).every((q) => Math.max(q.speed, q.night || 0, q.rain || 0) <= H.star.speed) && H.star.speed >= 5.5 && H.sleipnir.speed >= 2 * H.courser.speed);
  // the stable outside E-Rantel, where everyone starts, sells faster ones too
  assert.ok(HR.stockAt('world', {}).filter((k) => H[k].speed > H.courser.speed).length >= 3);
  for (const k of quick) assert.ok(H[k].trait && H[k].desc, k);
  assert.match(HR.paceText('nightmare'), /230% faster than running, 340% at night/);
  assert.match(HR.against('star', kindOf('courser', { name: 'Bracken' })), /139% faster than Bracken/);
  assert.equal(HR.against('star', null), '');
});

test('a pace that changes: by night, in the rain, and the longer a racer is let run; hunger and wounds still slow them', () => {
  const noon = 12 * HOUR, midnight = 0;
  const v = (k, now, o) => HR.rideSpeed(kindOf(k), false, now, o);
  assert.equal(v('nightmare', noon), 3.3); assert.equal(v('nightmare', midnight), 4.4);
  assert.ok(v('sun', midnight) < v('sun', noon));
  assert.equal(v('storm', noon), 4.2); assert.equal(v('storm', noon, { rain: 1 }), 5);
  const C = HR.HORSES.cup;
  assert.equal(v('cup', noon, { gallop: 0 }), C.builds.from);
  assert.ok(v('cup', noon, { gallop: C.builds.secs / 2 }) > C.builds.from);
  assert.equal(v('cup', noon, { gallop: 60 }), C.speed);
  assert.equal(HR.rideSpeed(kindOf('star', { lame: 10 * DAY }), false, noon), HR.LAME);
  assert.ok(HR.rideSpeed(kindOf('sleipnir', { hungry: 1 }), false, noon) < 4.6);
  assert.equal(HR.rideSpeed(kindOf('star'), true, noon), HR.TOWN_PACE, 'a canter in the streets, whatever it is');
});

test('at full gallop nothing is ridden through; a ramhorn climbs; a water horse stays on top of the water', async () => {
  const { stride, moveBody, waterTop } = await import('../js/game/physics.js');
  // flat ground at y 10, a wall one block thick at x 40, a two-block ledge from z 60 on, water (surface 9.9) for x < 0
  const W = (wall = 3) => { const w = { getBlock: (x, y, z) => (x < 0 ? (y < 5 ? B.STONE : y < 10 ? B.WATER : 0) : y < 10 ? B.STONE : x === 40 && y < 10 + wall ? B.STONE : z >= 60 && y < 12 ? B.STONE : 0) }; w.isSolid = (x, y, z) => { const b = w.getBlock(x, y, z); return !!b && b !== B.WATER; }; w.isWater = (x, y, z) => w.getBlock(x, y, z) === B.WATER; return new Proxy(w, { get: (o, k) => (k in o ? o[k] : undefined) }); };
  const run = (w, body, wish, secs, dt = 0.05, o = {}) => { for (let t = 0; t < secs; t += dt) stride(w, body, wish, dt, o); return body; };
  const body = (x, y, z) => ({ pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 }, onGround: true });
  for (const v of [12, 20, 34.1]) { const b = run(W(), body(10.5, 10, 10.5), { x: v, z: 0 }, 3); assert.ok(b.pos.x < 40 && b.pos.x > 39, `${v}: stopped at the wall (${b.pos.x})`); }
  // two blocks up in its stride; an ordinary horse stops
  const goat = body(20.5, 10, 50.5); goat.rise = HR.HORSES.ibex.leap.step; run(W(), goat, { x: 0, z: 14 }, 2);
  assert.ok(goat.pos.z > 62 && goat.pos.y === 12, JSON.stringify(goat.pos));
  assert.ok(run(W(), body(20.5, 10, 50.5), { x: 0, z: 14 }, 2).pos.z < 60);
  // and three blocks high when it jumps
  const high = (spring) => { const b = body(20.5, 10, 20.5); b.spring = spring; let top = 10; for (let t = 0; t < 1.4; t += 0.02) { stride(W(), b, { x: 0, z: 0 }, 0.02, { jump: t === 0 }); top = Math.max(top, b.pos.y); } return top - 10; };
  assert.ok(high(HR.HORSES.ibex.leap.up) > 3 && high(undefined) < 1.6, `${high(HR.HORSES.ibex.leap.up)}`);
  // the water
  const kelpie = body(3.5, 10, 10.5); kelpie.onWater = true; run(W(), kelpie, { x: -20, z: 0 }, 2);
  assert.ok(kelpie.pos.x < -25 && Math.abs(kelpie.pos.y - 9.9) < 0.12 && !kelpie.inWater, JSON.stringify(kelpie));
  const cob = body(3.5, 10, 10.5); run(W(), cob, { x: -20, z: 0 }, 2); assert.ok(cob.pos.y < 9.5 && cob.inWater);
  // it jumps off the water, comes down on it again, and walks up the bank
  stride(W(), kelpie, { x: 0, z: 0 }, 0.05, { jump: true }); assert.ok(kelpie.pos.y > 10); run(W(), kelpie, { x: 0, z: 0 }, 1.5); assert.ok(Math.abs(kelpie.pos.y - 9.9) < 0.12);
  run(W(), kelpie, { x: 12, z: 0 }, 4); assert.ok(kelpie.pos.x > 0 && kelpie.pos.y === 10);
  assert.equal(waterTop(W(), -5.5, 9, 3.5), 9.9); assert.equal(waterTop(W(), 5.5, 10, 3.5), null);
  assert.ok(moveBody);
});

test('wings: three beats in the air, then it must land; held, it glides; no fall hurts', () => {
  const g = makeGame(), b = { vel: { x: 0, y: -9, z: 0 }, onGround: false, inWater: false }, H = HR.HORSES.winged;
  for (let i = 0; i < 3; i++) { b.vel.y = -9; g.horseGifts(b, H, true, false); assert.ok(b.vel.y > 7, `beat ${i + 1}`); }
  b.vel.y = -9; g.horseGifts(b, H, true, false); assert.equal(b.vel.y, -9, 'no fourth');
  g.horseGifts(b, H, false, true); assert.ok(b.vel.y > -2.5, 'gliding');
  b.onGround = true; g.horseGifts(b, H, false, false); b.onGround = false; b.vel.y = -9; g.horseGifts(b, H, true, false); assert.ok(b.vel.y > 7, 'after it has landed');
  // on foot, or on another horse, nothing of the last one is left
  g.horseGifts(b, HR.HORSES.ibex, false, false); assert.ok(b.rise > 2 && b.spring > 12 && !b.onWater);
  g.horseGifts(b, HR.HORSES.kelpie, false, false); assert.ok(b.onWater && b.rise == null);
  g.horseGifts(b, null, false, false); assert.ok(!b.onWater && b.rise == null && b.spring == null);
});

test('a pit pony smells the chests nobody has opened; a unicorn closes injuries; a thunderhoof meets a fight at the charge', async () => {
  const { WORLD_CHESTS } = await import('../js/data/treasure.js');
  const g = makeGame(), S = g.S, c = WORLD_CHESTS[0];
  S.horse = kindOf('pit', { name: 'Soot' }); g.riding = true; at(g, c.x + 12, c.z, 30);
  const near = g.scentedChests();
  assert.ok(near.length && near[0].x === c.x && near[0].z === c.z);
  const toasts = []; g.ui = new Proxy({ toast: (t) => toasts.push(t) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.horseSniffs(0.6); g.horseSniffs(0.6);
  assert.equal(toasts.filter((t) => /Soot pricks up its ears: a chest, about 10 paces west/.test(t)).length, 1, toasts.join(' | '));
  S.chests = { ...S.chests, [near[0].key]: { opened: true } }; assert.ok(!g.scentedChests().some((q) => q.key === near[0].key), 'opened: nothing to smell');
  g.riding = false; assert.equal(g.scentedChests().length, 0);
  // the unicorn
  g.mapSwap = false;
  S.horse = kindOf('unicorn', { name: 'Pearl' }); at(g, 700, 540); S.horse.wait = g.besideYou(pos(g)); S.player.injured = 2; g.horseHeals();
  assert.equal(S.player.injured, 0); assert.ok(S.journal.some((j) => /Pearl lowers its horn to your wound, and it closes\./.test(j.text)));
  S.player.injured = 2; S.horse.wait = { x: 300, y: 30, z: 300 }; g.horseHeals(); assert.equal(S.player.injured, 2, 'not from far off');
  // the thunderhoof: your whole side is Hasted two turns, but not in a practice fight, nor when it was left behind
  const C = await import('../js/rpg/combat.js');
  const fight = (kind, o = {}, away = false) => {
    const q = rider(kind); q.entities.packs = []; q.player.model = { visible: true }; if (away) q.S.horse.wait = { x: 300, y: 30, z: 300 };
    q.startBattle({ enemies: [C.unitFromMonster('goblin', 'enemy', { lvl: 3, uid: 'gob' })], title: 'Goblins', ...o });
    const u = q.battle.units.find((v) => v.side === 'ally'), foe = q.battle.units.find((v) => v.side === 'enemy');
    return [u.statuses, foe.statuses].map((l) => (l || []).filter((s) => s.id === 'haste').map((s) => s.turns).join());
  };
  assert.deepEqual(fight('thunder'), ['2', '']);
  assert.deepEqual(fight('courser'), ['', '']);
  assert.deepEqual(fight('thunder', {}, true), ['', ''], 'left behind');
});

test('a drover\'s horse walks after you, and waits where you go indoors', async () => {
  const { Entities } = await import('../js/game/entities.js');
  const g = rider('drover'), S = g.S, E = Object.create(Entities.prototype); E.g = g; E.list = [];
  g.dismount(); assert.ok(S.horse.wait);
  const w = S.horse.wait, p = pos(g), e = { kind: 'horse', own: true, body: { pos: { x: w.x, y: w.y, z: w.z }, vel: { x: 0, y: 0, z: 0 }, onGround: true }, yaw: 0, model: { userData: {} } };
  E.horse = e; g.entities.horse = e;
  const walk = (secs) => { for (let t = 0; t < secs; t += 0.05) E.updateHorse(e, 0.05, p); };
  const far = () => Math.hypot(e.body.pos.x - p.x, e.body.pos.z - p.z);
  walk(1); const stood = far(); assert.ok(stood < 6, `${stood}`);
  at(g, 716, 540); assert.ok(far() > 10); walk(6); assert.ok(far() < 6, `it came (${far()})`);
  assert.ok(Math.hypot(S.horse.wait.x - e.body.pos.x, S.horse.wait.z - e.body.pos.z) < 0.01, 'and is waiting there now');
  g.interior = () => ({ bid: 'x' }); at(g, 700, 540); walk(3); assert.ok(far() > 8, 'not into a house');
  // an ordinary horse stays where you left it
  delete g.interior; S.horse.kind = 'cob'; walk(3); assert.ok(far() > 8);
});
