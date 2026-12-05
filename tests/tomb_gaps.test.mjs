// The rest of the Tomb: the mausoleum's doors and the stair down to the First Floor, the old passages (mazes) of the
// catacombs and their traps, Snowball Earth and Cocytus, the Ninth Floor's east wing (shops, the Beauty Parlor,
// Photo Studio Tabula, the Guest Room), the Treasury beyond its black door, and the Throne Room for a guest.
import test from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
globalThis.window ??= { addEventListener() {} };
const NZ = await import('../js/rpg/nazarick.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { SPOTS, TOMB, WING9 } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
const DEEP = await import('../js/world/deep.js');
const CH = await import('../js/rpg/character.js');
const { FLOOR_DEFS, TREASURY_VERSE, trapEye } = await import('../js/game/floor.js');
const { PHOTO_FEE, GUEST_ROOM_RANK } = await import('../js/game/ninth.js');
const { SHOPS } = await import('../js/sim/society.js');
const { ITEMS } = await import('../js/data/items.js');
const BB = await import('../js/rpg/barber.js');
const { namedAt, cocytusOnSnow } = await import('../js/data/named_days.js');

const HOUR = 3600, DAY = 86400, BASE = TOMB.base;
const tomb = new World({}, cityGenerator('nazarick', {}));
const at = (d, h) => d * DAY + h * HOUR;
const clear = (x, z) => !tomb.isSolid(x, BASE + 1, z) && !tomb.isSolid(x, BASE + 2, z) && tomb.isSolid(x, BASE, z) && tomb.getBlock(x, BASE, z) !== B.WATER && tomb.getBlock(x, BASE, z) !== B.LAVA;
// every clear tile you can walk to from a start, inside a box
function reach(from, box) {
  const seen = new Set([`${from.x},${from.z}`]), q = [[from.x, from.z]];
  while (q.length) {
    const [x, z] = q.pop();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a, Z = z + b, k = `${X},${Z}`;
      if (seen.has(k) || X < box.x0 || X > box.x1 || Z < box.z0 || Z > box.z1 || !clear(X, Z)) continue;
      seen.add(k); q.push([X, Z]);
    }
  }
  return seen;
}

// ------------------------------------------------------------------ a game to be a guest in (as tests/deep_floors)
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = []; g.opened = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; },
    message: (title, text) => { g.msg = { title, text }; }, openShop: (n, id) => g.opened.push(['shop', n, id]), openBarber: (n) => g.opened.push(['barber', n]), openStudio: (fee) => g.opened.push(['studio', fee]) },
  { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() { this.list = []; }, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, state: 'idle', ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  g.S.t = at(90, 10);
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t;
  g.mode = 'explore';
  return g;
}
const serve = (S, rank) => { const N = NZ.naz(S); N.stance = 'servant'; N.rank = rank; N.favor = NZ.RANKS[rank].favor; };
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  assert.ok(!o.off, `${o.label} is open`);
  o.fn();
};
function guest(rank, ring = false) {
  const g = makeGame();
  serve(g.S, rank);
  if (ring) g.S.player.equip.acc1 = 'ring_aog';
  NZ.guestVisit(g.S, g.S.t);
  g.enterTomb('guest');
  pick(g, /Continue/);
  return g;
}
const go = (g, title) => { g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /another floor/); pick(g, new RegExp(`^${title}$`)); pick(g, /Continue/); };
const walkInto = (g, a) => { const P = g.player.body.pos; P.x = a.at.x + 0.5; P.z = a.at.z + 0.5; g.tomb.check(); };
const stand = (g, x, z) => { const P = g.player.body.pos; P.x = x + 0.5; P.z = z + 0.5; };

// ------------------------------------------------------------------ the mausoleum's doors and the stair
test('the mausoleum\'s black doors: a wall to most, the stair down to the First Floor for a guest, a maid and a Gate for one the catacombs are not open to', () => {
  const g = makeGame(), M = g.world.plan.meta.nazarick;
  // the doors are there to be tried: solid stone, marked as the way in
  const keys = [...g.world.plan.interact.entries()].filter(([, v]) => v.type === 'sealed').map(([k]) => k.split(',').map(Number));
  assert.ok(keys.length >= 5);
  for (const [x, y, z] of keys) assert.equal(g.world.getBlock(x, y, z), B.OBSIDIAN, `${x},${y},${z} is the door's stone`);
  // nobody to the Tomb: the doors do not move
  g.useBlock({ type: 'sealed' });
  assert.equal(g.msg.title, 'The doors of the mausoleum');
  assert.match(g.msg.text, /do not move/);
  assert.ok(!g.tomb);
  // a Trusted Agent: down the stair onto the First Floor
  serve(g.S, 3);
  g.useBlock({ type: 'sealed' });
  pick(g, /Go down the stair/);
  assert.equal(g.tomb.stage, 'f1');
  assert.equal(g.tomb.via, 'surface');
  assert.match(g.shown.text, /black doors of the mausoleum/);
  const F = FLOOR_DEFS.f1.fromUp, P = g.player.body.pos;
  assert.deepEqual([Math.floor(P.x), Math.floor(P.z)], [F.x, F.z], 'at the foot of the stair');
  pick(g, /Continue/);
  // and back up the same way: out onto the steps of the mausoleum
  walkInto(g, FLOOR_DEFS.f1.arches.find((a) => a.id === 'up'));
  assert.equal(g.shown.title, 'The stair up');
  pick(g, /Go up and out/);
  assert.equal(g.tomb, null);
  assert.ok(Math.abs(P.x - M.gate.x) < 2 && P.z > M.gate.z && P.z < M.gate.z + 4, `out on the steps (${P.x},${P.z})`);
  assert.equal(g.shown.title, 'Out');
  // once a day, like any guest
  pick(g, /Continue/);
  g.useBlock({ type: 'sealed' });
  assert.match(g.msg.text, /once today/);
  // an Agent is a guest, but not of the catacombs: a maid at the foot of the stair, and a Gate to the Ninth Floor
  const h = makeGame();
  serve(h.S, 2);
  h.useBlock({ type: 'sealed' });
  pick(h, /Go down the stair/);
  assert.equal(h.tomb.stage, 'ninth');
  assert.match(h.shown.text, /maid of the Tomb is waiting/);
  // and the stair in the First Floor's north wall is open stone, not bars
  assert.ok(!tomb.isSolid(DEEP.DEEP_SPOTS.f1.up.x, BASE + 1, DEEP.DEEP_SPOTS.f1.up.z));
});

// ------------------------------------------------------------------ the old passages and their traps
test('every maze in the catacombs is one connected warren, its doors open onto the floor, and the floor reaches it', () => {
  const hubs = { f1: { x: 32, z: 206 }, f2: { x: 95, z: 206 }, f3: { x: 159, z: 206 } };
  const floorReach = {};
  for (const f of ['f1', 'f2', 'f3']) floorReach[f] = reach(hubs[f], DEEP.ZONES[f]);
  assert.equal(DEEP.MAZES.length, 10);
  for (const [k, m] of DEEP.MAZES.entries()) {
    const start = DEEP.cellAt(m, 0, 0), inside = reach(start, { x0: m.x0, x1: m.x1, z0: m.z0, z1: m.z1 });
    for (let i = 0; i < m.nx; i++) for (let j = 0; j < m.nz; j++) {
      const c = DEEP.cellAt(m, i, j);
      assert.ok(clear(c.x, c.z) && clear(c.x + 1, c.z + 1), `maze ${k} cell ${i},${j} is open`);
      assert.ok(inside.has(`${c.x},${c.z}`), `maze ${k}: cell ${i},${j} can be reached from cell 0,0 inside the maze`);
    }
    // walls inside: it is a maze, not a room
    let walls = 0;
    for (let x = m.x0 + 1; x < m.x1; x++) for (let z = m.z0 + 1; z < m.z1; z++) if (tomb.isSolid(x, BASE + 1, z)) walls++;
    assert.ok(walls > m.nx * m.nz, `maze ${k} has walls inside (${walls})`);
    assert.match(tomb.gen.regionName(start.x, start.z), /old passages/, `maze ${k}: the map names it`);
    // a roof over the passages
    assert.ok(tomb.isSolid(start.x, BASE + 4, start.z), `maze ${k} has a ceiling`);
    // every door comes out on the floor's own ground, which the floor's hub reaches
    for (const d of m.doors) {
      const out = DEEP.mazeExit(k);
      assert.ok(clear(out.x, out.z), `maze ${k}: the way out (${out.x},${out.z}) is clear ground`);
      void d;
    }
    assert.ok(floorReach[m.floor].has(`${start.x},${start.z}`), `maze ${k} on ${m.floor} can be walked to from where a guest comes in`);
  }
});

test('the traps: on the passages\' floor, one of three kinds; seen in time you step round them, unseen they go off', () => {
  assert.equal(DEEP.TRAPS.length, 20);
  for (const t of DEEP.TRAPS) {
    assert.ok(clear(t.x, t.z), `${t.id} is set in a passage`);
    assert.ok(['blade', 'pit', 'alarm'].includes(t.kind));
    assert.equal(DEEP.trapAt(t.floor, t.x, t.z), t);
    assert.equal(DEEP.trapAt(t.floor, t.x + 1, t.z + 1), t, 'the plate covers the passage\'s width');
    if (t.kind === 'pit') { assert.notEqual(t.to.floor, t.floor); assert.ok(clear(t.to.x, t.to.z), `${t.id} lets you down onto clear ground`); }
  }
  const g = guest(3), S = g.S, P = g.player.body.pos;
  go(g, 'The First Floor');
  const f = g.tomb.floor, eye = trapEye(g);
  assert.ok(eye >= 0.15 && eye <= 0.85);
  // the blade: unseen, it cuts everyone by a quarter
  const blade = DEEP.TRAPS.find((t) => t.floor === 'f1' && t.kind === 'blade');
  f.rolled[blade.id] = true; // no chance to see it
  const hp = S.player.hp = CH.derived(S.player).maxHp;
  stand(g, blade.x, blade.z);
  g.tomb.check();
  assert.equal(g.shown.title, 'A trap');
  assert.equal(S.player.hp, hp - Math.round(hp * 0.25));
  pick(g, /Continue/);
  assert.ok(g.tomb.find('trapmark_' + blade.id), 'now you know where it is');
  // walking over it again, knowing: you step round
  stand(g, blade.x, blade.z - 3); g.tomb.check();
  stand(g, blade.x, blade.z); g.tomb.check();
  assert.equal(g.shown, null);
  assert.equal(S.player.hp, hp - Math.round(hp * 0.25));
  assert.match(g.toasts.at(-1), /step round/);
  // seen before you reach it: marked, and harmless
  const seen = DEEP.TRAPS.find((t) => t.floor === 'f1' && t !== blade);
  f.rolled[seen.id] = true; f.spotted[seen.id] = true; f.trapMark(seen);
  stand(g, seen.x, seen.z); g.tomb.check();
  assert.equal(g.shown, null);
  // the alarm: bells, a little favour lost once a day, and walked out of the passages
  const alarm = DEEP.TRAPS.find((t) => t.floor === 'f1' && t.kind === 'alarm');
  if (alarm) {
    const fav = NZ.naz(S).favor;
    f.spring(alarm);
    assert.equal(NZ.naz(S).favor, fav - 2);
    pick(g, /Go where it points/);
    const out = DEEP.mazeExit(alarm.maze);
    assert.deepEqual([Math.floor(P.x), Math.floor(P.z)], [out.x, out.z]);
    f.spring(alarm); pick(g, /Go where it points/);
    assert.equal(NZ.naz(S).favor, fav - 2, 'once a day');
  }
  // the pit: down through the dark into another floor's passages
  const pit = DEEP.TRAPS.find((t) => t.floor === 'f1' && t.kind === 'pit') || DEEP.TRAPS.find((t) => t.kind === 'pit');
  if (pit.floor !== 'f1') { g.tomb.toFloor(pit.floor, 'gate'); pick(g, /Continue/); }
  g.tomb.floor.spring(pit);
  pick(g, /Get up/);
  assert.equal(g.tomb.stage, pit.to.floor);
  assert.deepEqual([Math.floor(P.x), Math.floor(P.z)], [pit.to.x + 1, pit.to.z + 1]);
  assert.equal(new Set(g.tomb.ents.map((e) => e.tid)).size, g.tomb.ents.length, 'nothing doubled');
});

// ------------------------------------------------------------------ Snowball Earth and Cocytus
test('Snowball Earth: Cocytus is on his snow or at home in his dome by his day, and gives a lesson in arms once a day', () => {
  const g = guest(3), S = g.S;
  assert.match(tomb.gen.regionName(SPOTS.cocytusHome.x, SPOTS.cocytusHome.z), /Snowball Earth/);
  assert.ok(clear(SPOTS.cocytusHome.x, SPOTS.cocytusHome.z), 'room to stand inside the dome');
  go(g, 'The Fifth Floor');
  let found = 0;
  for (let h = 0; h < 48; h++) {
    S.t = at(90, 0) + h * HOUR;
    g.tomb.floor.things();
    const e = g.tomb.find('cocytus_f5'), w = namedAt('cocytus', S.t, S.arcsDone);
    if (cocytusOnSnow(S.t, S.arcsDone)) { assert.ok(e && !e.floorThing.home, `${h}: on the snow`); found++; }
    else if (/dome/.test(w[0])) { assert.ok(e && e.floorThing.home, `${h}: at home (${w[0]})`); found++; }
    else assert.ok(!e, `${h}: away (${w[0]})`);
  }
  assert.ok(found > 0, 'he is on the floor some of the time');
  S.t = at(90, 0);
  while (!g.tomb.find('cocytus_f5')) { S.t += HOUR; g.tomb.floor.things(); }
  const before = S.player.xp;
  g.tomb.use(g.tomb.find('cocytus_f5'));
  pick(g, /lesson in arms/);
  assert.ok(S.player.xp > before || S.player.pendingLevels > 0, 'the lesson taught you something');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('cocytus_f5'));
  assert.ok(g.shown.opts.find((o) => /lesson/.test(o.label)).off, 'not again today');
});

// ------------------------------------------------------------------ the Ninth Floor's east wing
test('the Ninth Floor\'s east wing: each room walkable from the gallery, kept by a maid, and each does what it says', () => {
  const ninth = { x0: 130, x1: 231, z0: 0, z1: 80 }, R = reach({ x: SPOTS.ninthIn.x, z: SPOTS.ninthIn.z }, ninth);
  for (const [id, W] of Object.entries(WING9)) {
    assert.ok(clear(W.keeper.x, W.keeper.z), `${id}: the keeper stands on clear ground`);
    assert.ok(R.has(`${W.keeper.x},${W.keeper.z}`), `${id}: you can walk from the Gate to ${W.name}`);
    assert.match(tomb.gen.regionName(W.keeper.x, W.keeper.z), new RegExp(W.name.replace(/^the /, '')), `${id}: the map names it`);
  }
  assert.equal(tomb.getBlock(WING9.guest.bed.x, BASE + 1, WING9.guest.bed.z), B.BED, 'the Guest Room has its bed');
  assert.ok(R.has(`${WING9.guest.bed.x - 1},${WING9.guest.bed.z}`), 'and room beside it');
  for (const s of ['naz_store', 'naz_cloth']) for (const id of SHOPS[s].items) assert.ok(ITEMS[id], `${s}: ${id}`);
  assert.ok(BB.isBarber('naz_parlor'));

  const g = guest(2), S = g.S;
  for (const id of Object.keys(WING9)) assert.ok(g.tomb.find('wing9_' + id), `a maid keeps ${id}`);
  g.tomb.use(g.tomb.find('wing9_store'));
  pick(g, /See what there is/);
  assert.equal(g.opened.at(-1)[2], 'naz_store');
  assert.equal(g.opened.at(-1)[1].discount, 0, 'an Agent pays full price');
  g.tomb.use(g.tomb.find('wing9_clothier'));
  pick(g, /See what there is/);
  assert.equal(g.opened.at(-1)[2], 'naz_cloth');
  g.tomb.use(g.tomb.find('wing9_parlor'));
  pick(g, /Sit in a chair/);
  const chair = g.opened.at(-1)[1];
  assert.equal(chair.id, 'naz_parlor');
  assert.ok(g.barberOpen(chair), 'the parlor is open by day');
  g.tomb.use(g.tomb.find('wing9_studio'));
  pick(g, /picture/);
  assert.deepEqual(g.opened.at(-1), ['studio', PHOTO_FEE]);
  // the Guest Room: not for an Agent
  g.tomb.use(g.tomb.find('bed9'));
  assert.match(g.shown.text, /kept for guests the Tomb trusts/);
  pick(g, /Continue/);

  // a Trusted Agent pays a tenth less, and may stay the night
  const h = guest(GUEST_ROOM_RANK), T = h.S;
  h.tomb.use(h.tomb.find('wing9_store'));
  pick(h, /See what there is/);
  assert.equal(h.opened.at(-1)[1].discount, 0.1);
  h.tomb.use(h.tomb.find('bed9'));
  assert.match(h.shown.text, /turned down at eight/);
  pick(h, /Continue/);
  T.t = at(90, 21);
  for (const c of h.partyChars()) c.hp = 1;
  h.tomb.use(h.tomb.find('bed9'));
  pick(h, /Sleep here until morning/);
  assert.equal(Math.round((T.t % DAY) / HOUR), 8, 'you wake at eight');
  assert.equal(Math.floor(T.t / DAY), 91);
  assert.equal(T.player.hp, CH.derived(T.player).maxHp);
  assert.equal(h.tomb.stage, 'ninth', 'still on the Ninth Floor');
  assert.ok(T.journal.some((j) => /Guest Room/.test(j.text || j)));
  pick(h, /Continue/);
  h.tomb.check();
  assert.equal(h.shown, null, 'the floor does not close on you in the morning');
  // at ten at night the floor closes: one the Tomb trusts is offered the room
  T.t = at(91, 22.5);
  h.tomb.check();
  assert.ok(h.shown.opts.some((o) => /Stay the night/.test(o.label)));
});

// ------------------------------------------------------------------ the Treasury beyond its black door
test('the Treasury: the black door opens only to the verse; Pandora\'s Actor holds the Ring; the Avatara strike at anyone who brings it among them', () => {
  // the way from the door to the far end of the Mausoleum is walkable, once the door is open
  for (let y = BASE + 1; y <= DEEP.TREASURY_DOOR.top; y++) for (let x = DEEP.TREASURY_DOOR.x0; x <= DEEP.TREASURY_DOOR.x1; x++) assert.ok(tomb.isSolid(x, y, DEEP.TREASURY_DOOR.z), 'the door is shut');
  const T = { x0: 160, x1: 196, z0: 270, z1: 397 };
  const opened = new World({}, cityGenerator('nazarick', {}));
  for (let y = BASE + 1; y <= DEEP.TREASURY_DOOR.top; y++) for (let x = DEEP.TREASURY_DOOR.x0; x <= DEEP.TREASURY_DOOR.x1; x++) opened.setBlock(x, y, DEEP.TREASURY_DOOR.z, 0);
  const seen = new Set(['177,282']), q = [[177, 282]];
  const ok = (x, z) => !opened.isSolid(x, BASE + 1, z) && !opened.isSolid(x, BASE + 2, z) && opened.isSolid(x, BASE, z);
  while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Z = z + b; if (X < T.x0 || X > T.x1 || Z < T.z0 || Z > T.z1 || seen.has(`${X},${Z}`) || !ok(X, Z)) continue; seen.add(`${X},${Z}`); q.push([X, Z]); } }
  for (const [n, p] of [['the Hall of Arms', DEEP.DEEP_SPOTS.treasury.arms], ['Pandora\'s place', DEEP.DEEP_SPOTS.treasury.pandora], ['the far end of the Mausoleum', { x: 177, z: 392 }]]) assert.ok(seen.has(`${p.x},${p.z}`), `${n} can be walked to`);
  assert.equal(DEEP.AVATARA.length, 37, 'an Avatara for each of the thirty-seven members who quit');
  assert.equal(DEEP.PEDESTALS.length, 10);

  // a wrong verse: the door will not hear you again today
  const g = guest(4, true), S = g.S, N = NZ.naz(S), P = g.player.body.pos;
  go(g, 'The Treasury');
  g.tomb.use(g.tomb.find('tdoor'));
  assert.equal(g.shown.opts.filter((o) => /^"/.test(o.label)).length, 4, 'four verses to choose from');
  pick(g, /Sic transit/);
  assert.equal(N.verseWrong, Math.floor(S.t / DAY));
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('tdoor'));
  assert.match(g.shown.text, /does not hear you again today/);
  pick(g, /Continue/);
  // the next day, knowing the verse from the Library
  S.t += DAY; N.verseKnown = true;
  g.tomb.use(g.tomb.find('tdoor'));
  const right = g.shown.opts.find((o) => o.label.includes(TREASURY_VERSE));
  assert.match(right.label, /the verse from the Library/);
  right.fn();
  assert.ok(N.treasuryDoor && g.tomb.floor.doorOpen);
  assert.equal(g.world.getBlock(177, BASE + 2, DEEP.TREASURY_DOOR.z), 0, 'the door is gone');
  pick(g, /Continue/);
  // into the Mausoleum wearing the Ring: the Avatara
  stand(g, 177, 336);
  g.tomb.check();
  assert.equal(g.shown.title, 'The Avatara');
  assert.equal(S.player.hp, Math.max(1, Math.round(CH.derived(S.player).maxHp * 0.05)));
  assert.ok(P.z < DEEP.DEEP_SPOTS.treasury.maus.z, 'thrown back into the Hall of Arms');
  pick(g, /Continue/);
  // leave the Ring with Pandora's Actor, and walk among them unharmed
  g.tomb.use(g.tomb.find('pandora_t'));
  pick(g, /Give him the Ring to hold/);
  assert.ok(!NZ.ringBearer(S));
  pick(g, /Continue/);
  S.player.hp = CH.derived(S.player).maxHp;
  stand(g, 177, 380);
  g.tomb.check();
  assert.equal(g.shown, null);
  g.tomb.use(g.tomb.find('ped0'));
  assert.match(g.shown.text, /Depiction of Nature and Society/);
  pick(g, /Continue/);
  // and he gives it back on your way out past the door
  stand(g, 177, DEEP.TREASURY_DOOR.z - 2);
  g.tomb.check();
  assert.ok(NZ.ringBearer(S), 'the Ring is back on your hand');
  // nor does he keep it if you leave the Tomb from inside the Mausoleum
  g.tomb.use(g.tomb.find('pandora_t'));
  pick(g, /Give him the Ring to hold/);
  pick(g, /Continue/);
  g.leaveTomb('back');
  assert.ok(NZ.ringBearer(S), 'given back when you go');
});

// ------------------------------------------------------------------ the people who say how to open the door
test('the Tallyman says where the verse is kept, and Archivist Mehren reads it to you', () => {
  const g = guest(4, true), N = NZ.naz(g.S);
  go(g, 'The Tenth Floor');
  const f = g.tomb.floor, opts = [];
  f.extras('mehren', g.tomb.find('nf10_mehren') || {}, f.lay.mehren, opts, (t) => () => t);
  const o = opts.find((x) => /Treasury's door/.test(x.label));
  assert.ok(o);
  f.menu = (id, e, text) => { g.said = text; };
  o.fn();
  assert.ok(N.verseKnown);
  assert.ok(g.said.includes(TREASURY_VERSE));
});
