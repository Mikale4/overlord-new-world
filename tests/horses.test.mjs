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
const { ROADS, settlementAt } = await import('../js/world/geo.js');
const { STABLE } = await import('../js/world/structures.js');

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
  // the faster the horse, the dearer
  const ks = Object.keys(HR.HORSES);
  for (let i = 1; i < ks.length; i++) assert.ok(HR.HORSES[ks[i]].speed > HR.HORSES[ks[i - 1]].speed && HR.HORSES[ks[i]].price > HR.HORSES[ks[i - 1]].price);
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
  // carried off without it (a teleport, say): it waits at the last place you rode it
  horseEnt(g); g.mount(); g.updateRiding();
  const last = { ...g.lastRide };
  at(g, 300, 300); g.updateRiding();
  assert.equal(g.riding, false);
  assert.deepEqual(S.horse.wait, last);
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
    const p = CO.pointAt(CO.AT[id]);
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 6, `${id} is on the route`);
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
  const tt = CO.timetable('carne');
  assert.equal(tt.length, 2);
  assert.ok(Math.abs(tt[0].times[0] - (7 + CO.hours('erantel', 'carne'))) < 1e-9);
  assert.equal(CO.timetable('hollin').length, 1, 'only eastbound from the end of the line');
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
  // robbers: keep your head down, and either the driver gets through or they take a share of your purse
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
