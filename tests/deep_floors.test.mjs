// The rest of the Great Tomb (Stage 2: world/deep.js, the Fifth Floor's buildings in world/tomb.js, data/deep_folk.js,
// game/floor.js): every floor a guest can be taken to can be walked, its people stand, sit and sleep where they can,
// every way between their places is clear, the Pleiad and the Gates send a guest only where their standing allows,
// the arches of the stairs join each floor to the next, and coming and going leaves nothing behind.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const NZ = await import('../js/rpg/nazarick.js');
const { World } = await import('../js/world/world.js');
const { cityGenerator } = await import('../js/world/cities.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { SPOTS, TOMB, FIFTH_PLACES, DOME5, CRYSTALS5, HOUSE5, tombMapImage } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
const DEEP = await import('../js/world/deep.js');
const { DEEP_HOUSEHOLDS, OWN_RESIDENTS, deepWhereNow } = await import('../js/data/deep_folk.js');
const { outAt } = await import('../js/data/household.js');
const CH = await import('../js/rpg/character.js');
const { FLOOR_DEFS, FLOOR_ORDER, mayVisit } = await import('../js/game/floor.js');
const { FOLK } = await import('../js/data/nazarick_folk.js');
const { buildDialogue } = await import('../js/game/dialogue.js');

const HOUR = 3600, DAY = 86400, BASE = TOMB.base;
const tomb = new World({}, cityGenerator('nazarick', {}));
const at = (d, h) => d * DAY + h * HOUR;

// ------------------------------------------------------------------ the floors themselves
const clear = (x, z) => !tomb.isSolid(x, BASE + 1, z) && !tomb.isSolid(x, BASE + 2, z) && tomb.isSolid(x, BASE, z) && tomb.getBlock(x, BASE, z) !== B.WATER && tomb.getBlock(x, BASE, z) !== B.LAVA;
const standOK = (s) => (s.act === 'sit' ? tomb.getBlock(s.x, BASE + 1, s.z) === B.CHAIR && tomb.isSolid(s.x, BASE, s.z) : clear(s.x, s.z));
function lineClear(a, b) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 4));
  for (let j = 0; j <= n; j++) {
    const x = a.x + (b.x - a.x) * (j / n) + 0.5, z = a.z + (b.z - a.z) * (j / n) + 0.5;
    for (const [ox, oz] of [[0, 0], [0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]) {
      const bx = Math.floor(x + ox), bz = Math.floor(z + oz), blk = tomb.getBlock(bx, BASE + 1, bz);
      if (!(clear(bx, bz) || (blk === B.CHAIR && tomb.isSolid(bx, BASE, bz)))) return `${bx},${bz}`;
    }
  }
  return null;
}
// each floor with people on it: where a guest comes in, on the main way every place is reached from
const HUBS = { f1: { x: 32, z: 206 }, f2: { x: 95, z: 206 }, f3: { x: 159, z: 206 }, f5: { x: 46, z: 72 }, f7: { x: 46, z: 284 }, f10: { x: 96, z: 106 },
  f4: { x: 114, z: 73 }, f8: { x: 104, z: 282 }, treasury: { x: 177, z: 282 } };

test('the Tomb\'s map holds every floor, and the deeper floors keep to the level of the rest', () => {
  assert.equal(TOMB.base, 24, 'world/deep.js builds on the same floor level as world/tomb.js');
  assert.ok(TOMB.Z > DEEP.ZONES.treasury.z1 && TOMB.X > DEEP.ZONES.f3.x1);
  assert.equal(tombMapImage().length, TOMB.X * TOMB.Z * 4);
  const names = { 'Ossuary (First Floor)': [11, 232], 'Great Hall (Second Floor)': [79, 228], 'Black Capsule (Second Floor)': [111, 238], 'Bone Pit (Third Floor)': [140, 233],
    'Temple (Seventh Floor)': [46, 330], 'Lava (Seventh Floor)': [20, 290], 'Wilderness (Eighth Floor)': [110, 330], 'Sanctuary (Eighth Floor)': [147, 289], 'Treasury': [177, 300],
    'Great Library (Tenth Floor)': [80, 100], 'Snowball Earth, Cocytus\'s dome (Fifth Floor)': [24, 88], 'Frozen Prison (Fifth Floor)': [23, 44] };
  for (const [want, [x, z]] of Object.entries(names)) assert.ok(tomb.gen.regionName(x, z).includes(want), `${x},${z}: ${tomb.gen.regionName(x, z)}`);
  // the floors built before are where they were
  assert.match(tomb.gen.regionName(50, 159), /Amphitheatre/);
  assert.match(tomb.gen.regionName(96, 36), /Throne Room/);
  assert.match(tomb.gen.regionName(24, 62), /Ice Prison/);
});

test('every place and spot on every floor with people can be reached along its main way, and stood, sat or slept in', () => {
  for (const [fid, H] of Object.entries(DEEP_HOUSEHOLDS)) {
    const hub = HUBS[fid];
    for (const [id, P] of Object.entries(H.places)) {
      const first = P.via[0] ?? P.at;
      assert.equal(lineClear(hub, first), null, `${fid}: the main way from ${JSON.stringify(hub)} to ${id}`);
      for (const [i, s] of P.spots.entries()) {
        assert.ok(standOK(s), `${fid} ${id} spot ${i} (${s.x},${s.z}) is ${s.act === 'sit' ? 'a chair' : 'clear ground'}: ${tomb.getBlock(s.x, BASE + 1, s.z)}`);
        if (s.bed) assert.equal(tomb.getBlock(s.bed.x, BASE + 1, s.bed.z), B.BED, `${fid} ${id} spot ${i} has its bed`);
        const pts = [first, ...P.via, P.at, ...(s.via || []), s];
        for (let k = 1; k < pts.length; k++) assert.equal(lineClear(pts[k - 1], pts[k]), null, `${fid} ${id} spot ${i}: the way ${JSON.stringify(pts[k - 1])} to ${JSON.stringify(pts[k])}`);
      }
    }
  }
});

test('every floor a guest can come to: they come out on clear ground with room for the Gate, and every arch can be walked into', () => {
  for (const id of FLOOR_ORDER) {
    const d = FLOOR_DEFS[id];
    for (const k of ['in', 'fromUp', 'fromDown']) assert.ok(clear(d[k].x, d[k].z), `${id} ${k} (${d[k].x},${d[k].z})`);
    assert.ok(clear(d.gate.x, d.gate.z), `${id}: the Gate's ground`);
    for (const a of d.arches) {
      for (let dx = -2; dx <= 2; dx++) assert.ok(!tomb.isSolid(a.at.x + dx, BASE + 1, a.at.z) && !tomb.isSolid(a.at.x + dx, BASE + 2, a.at.z), `${id} arch ${a.id}: open at ${a.at.x + dx},${a.at.z}`);
      const inside = { x: a.at.x, z: a.at.z + (a.wall === 'N' ? 1 : -1) };
      assert.ok(clear(inside.x, inside.z), `${id} arch ${a.id}: you can walk up to it`);
      for (const to of [a.to].flat()) assert.ok(to === 'surface' || FLOOR_DEFS[to], `${id} arch ${a.id} leads to ${to}`);
    }
    if (d.bench) assert.ok(tomb.getBlock(d.bench.x, BASE + 1, d.bench.z) !== 0 || clear(d.bench.x, d.bench.z), `${id}: its bench`);
  }
  // the way from each floor's Gate to its arches and back is walkable (the catacombs' spines, the road over the lava)
  assert.equal(lineClear({ x: 32, z: 205 }, { x: 32, z: 265 }), null, 'down the First Floor');
  assert.equal(lineClear({ x: 95, z: 201 }, { x: 95, z: 265 }), null, 'down the Second Floor');
  assert.equal(lineClear({ x: 159, z: 201 }, { x: 159, z: 265 }), null, 'down the Third Floor');
  assert.equal(lineClear({ x: 46, z: 284 }, { x: 46, z: 341 }), null, 'across the lava and into the temple');
  assert.equal(lineClear({ x: 104, z: 279 }, { x: 128, z: 281 }), null, 'onto the Eighth Floor\'s road');
  assert.equal(lineClear({ x: 177, z: 281 }, { x: 177, z: 319 }), null, 'down the Treasury between its heaps');
  assert.equal(lineClear({ x: 96, z: 102 }, { x: 81, z: 102 }), null, 'from the Hall of Statues into the Great Library');
});

test('the floors are built as the story describes them, in this game\'s own way', () => {
  // the catacombs: bones in the gallery walls, the stair to the surface open under its arch, the Black Capsule's crawling floor behind bars
  assert.equal(tomb.getBlock(20, BASE + 2, 216), B.BONE);
  assert.ok(!tomb.isSolid(32, BASE + 1, 199) && !tomb.isSolid(32, BASE + 2, 199), 'the arch of the stair up to the surface');
  assert.equal(tomb.getBlock(110, BASE, 238), B.SWARM);
  assert.equal(tomb.getBlock(101, BASE + 2, 238), B.CELL_BARS);
  assert.equal(tomb.getBlock(79, BASE + 1, 213), B.CHAIR, 'the high seat of the Great Hall');
  // the Fifth Floor: the dome, its six crystals, the house frozen over with its door frozen shut
  assert.equal(CRYSTALS5.length, 6);
  for (const c of CRYSTALS5) assert.equal(tomb.getBlock(c.x, BASE + 6, c.z), B.CRYSTAL);
  assert.ok(tomb.isSolid(DOME5.x, BASE + DOME5.h, DOME5.z) && !tomb.isSolid(DOME5.x, BASE + 2, DOME5.z), 'the dome is a dome');
  assert.equal(tomb.getBlock(23, BASE + 1, HOUSE5.z1), B.ICE);
  // the Seventh Floor: lava, walled where it meets the floor, a bridge over it on the road
  let lava = 0, open = 0;
  for (let x = 6; x <= 90; x++) for (let z = 278; z <= 344; z++) {
    if (tomb.getBlock(x, BASE, z) !== B.LAVA) continue;
    lava++;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + a, Z = z + b;
      if (tomb.getBlock(X, BASE, Z) === B.LAVA || tomb.isSolid(X, BASE + 1, Z)) continue;
      if (X >= 45 && X <= 47) continue; // the road, which has the bridge's walls on either side
      open++;
    }
  }
  assert.ok(lava > 300, `a river of lava (${lava})`);
  assert.equal(open, 0, 'the lava is walled off from the floor everywhere but the bridge');
  assert.equal(tomb.getBlock(46, BASE, 301), B.STONEBRICK, 'the bridge');
  // the Eighth Floor is open to its sky; its great tree and its cherry blossom
  assert.ok(tomb.topY(104, 282) <= BASE + 1 && tomb.topY(110, 330) <= BASE + 6);
  assert.equal(tomb.getBlock(DEEP.TREE8.x, BASE + 10, DEEP.TREE8.z), B.LOG);
  let blossom = 0;
  for (let x = 136; x <= 158; x++) for (let z = 278; z <= 300; z++) for (let y = BASE + 2; y <= BASE + 8; y++) if (tomb.getBlock(x, y, z) === B.BLOSSOM) blossom++;
  assert.ok(blossom > 40, 'cherry trees in blossom');
  // the Treasury's gold, and the Great Library's shelves
  assert.equal(tomb.getBlock(171, BASE + 2, 294), B.COINS);
  assert.equal(tomb.getBlock(75, BASE + 3, 86), B.BOOKSHELF);
});

// ------------------------------------------------------------------ who keeps them
test('each of them has a record, a figure, something to say, and a day on its floor\'s places', () => {
  let n = 0;
  for (const [fid, H] of Object.entries(DEEP_HOUSEHOLDS)) {
    assert.ok(H.folk.length >= (['f4', 'f8', 'treasury'].includes(fid) ? 1 : 5), `${fid} has people`);
    for (const p of H.folk) {
      n++;
      assert.ok(p.drawn && p.duty && Array.isArray(p.record) && p.record.length, `${fid} ${p.id}`);
      assert.ok(p.mute || (p.lines.first && p.lines.again && p.lines.ring), `${fid} ${p.id} has lines`);
      assert.ok(p.lines.first && p.lines.ring, `${fid} ${p.id}: something happens when you look at it`);
      assert.ok(p.preset || p.look, `${fid} ${p.id} has a figure`);
      assert.ok(H.places[p.home], `${fid} ${p.id} home ${p.home}`);
      assert.ok(!p.folk || FOLK[p.folk], `${fid} ${p.id} folk ${p.folk}`);
      assert.ok(!/Shalltear|Demiurge|Cocytus|Victim|Rubedo|Nigredo|Kyouhukou|Pandora|Titus|Aureole|Gargantua|Mammon|Evil Lord/.test(p.name), `${p.id}: none of the story's named characters is drawn here`);
      for (const [a, b, place] of p.day) {
        assert.ok(a < b, p.id);
        for (const pl of [place].flat()) assert.ok(H.places[pl], `${fid} ${p.id}: ${pl}`);
      }
      // every hour of the day they are somewhere on the floor, or their day has taken them off it
      for (let h = 0; h < 24; h += 0.5) assert.ok(!H.planOf(p, 100, h) !== !outAt(p, h), `${fid} ${p.id} is somewhere at ${h}`);
    }
    // and nobody is ever put on someone else's spot
    for (let h = 0; h < 24; h += 0.25) {
      const L = H.layout(at(100, h)), used = new Set();
      for (const w of Object.values(L)) { const k = w.place + ':' + w.spot; assert.ok(!used.has(k), `${fid} ${k} at ${h}`); used.add(k); }
      assert.equal(Object.keys(L).length, H.folk.filter((p) => !outAt(p, h + 0.001)).length, `${fid}: all of them on the floor at ${h}, but those off it`);
    }
  }
  assert.ok(n >= 35, `${n} people`);
  assert.match(deepWhereNow('sexton', at(100, 7)), /First Floor, in the Ossuary/);
  assert.match(deepWhereNow('ink', at(100, 10)), /Second Floor.*resting/);
  assert.equal(deepWhereNow('nobody', 0), null);
});

// ------------------------------------------------------------------ a guest, taken there
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 700.5, y: 40, z: 700.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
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
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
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
const directory = (g) => { g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /another floor/); };
const go = (g, title) => { directory(g); pick(g, new RegExp(`^${title}$`)); pick(g, /Continue/); };
const ids = (g) => g.tomb.ents.map((e) => e.tid);
const walkInto = (g, a) => { const P = g.player.body.pos; P.x = a.at.x + 0.5; P.z = a.at.z + 0.5; g.tomb.check(); };

test('the Pleiad on watch opens a Gate only to the floors a guest\'s standing allows; the Ring opens them all', () => {
  const open = (rank, ring) => { const g = guest(rank, ring); directory(g); return Object.fromEntries(g.shown.opts.filter((o) => /Floor|Treasury/.test(o.label)).map((o) => [o.label.replace(/ \(not open to you\)/, ''), !o.off])); };
  const a = open(3);
  for (const f of ['The First Floor', 'The Second Floor', 'The Third Floor', 'The Fourth Floor', 'The Fifth Floor', 'The Sixth Floor']) assert.equal(a[f], true, `${f} for a ${NZ.RANKS[3].name}`);
  for (const f of ['The Seventh Floor', 'The Tenth Floor', 'The Eighth Floor', 'The Treasury']) assert.equal(a[f], false, f);
  const b = open(4);
  assert.equal(b['The Seventh Floor'], true); assert.equal(b['The Tenth Floor'], true);
  assert.equal(b['The Eighth Floor'], false); assert.equal(b['The Treasury'], false);
  const c = open(2, true);
  assert.ok(Object.values(c).every(Boolean), 'the Ring\'s bearer goes anywhere');
  const g = guest(2);
  directory(g);
  assert.match(g.shown.text, /Not open to you/);
  for (const id of FLOOR_ORDER) assert.equal(mayVisit(g.S, id), false, id);
});

test('on each floor: its people on their spots, a Gate back, and every one of them answers when spoken to', () => {
  for (const id of FLOOR_ORDER) {
    const g = guest(4, !!FLOOR_DEFS[id].ring), d = FLOOR_DEFS[id];
    go(g, d.title);
    assert.equal(g.tomb.stage, id);
    assert.deepEqual([g.player.body.pos.x, g.player.body.pos.z].map(Math.floor), [d.in.x, d.in.z], `${id}: where you come out`);
    assert.ok(g.tomb.find('gate'), `${id}: its Gate`);
    assert.ok(!g.tomb.find('n9_yuri'), `${id}: the Ninth Floor's people stay up there`);
    const L = d.H.layout(g.S.t);
    for (const pid of Object.keys(L)) {
      const e = g.tomb.find(`n${id}_${pid}`), s = d.H.places[L[pid].place].spots[L[pid].spot];
      assert.ok(e, `${id} ${pid} is on the floor`);
      if (L[pid].kind !== 'sleep') assert.deepEqual([e.body.pos.x, e.body.pos.z], [s.x + 0.5, s.z + 0.5], `${id} ${pid} on their spot`);
      g.tomb.use(e);
      assert.equal(g.shown.title, d.H.F[pid].name);
      pick(g, /Their record/);
      assert.match(g.shown.text, /this game's own|draws every/);
      pick(g, /Leave/);
    }
    assert.ok(g.S.journal.some((j) => (j.text || j) === d.seen), `${id}: in the journal`);
  }
});

test('the stairs: each arch takes you to the next floor, and back, only where you may go', () => {
  const g = guest(3);
  go(g, 'The First Floor');
  walkInto(g, FLOOR_DEFS.f1.arches.find((a) => a.id === 'down'));
  assert.equal(g.tomb.stage, 'f2');
  pick(g, /Continue/);
  assert.deepEqual([g.player.body.pos.x, g.player.body.pos.z].map(Math.floor), [FLOOR_DEFS.f2.fromUp.x, FLOOR_DEFS.f2.fromUp.z]);
  walkInto(g, FLOOR_DEFS.f2.arches[1]);
  assert.equal(g.tomb.stage, 'f3');
  pick(g, /Continue/);
  walkInto(g, FLOOR_DEFS.f3.arches[1]);
  assert.equal(g.tomb.stage, 'f4');
  pick(g, /Continue/);
  walkInto(g, FLOOR_DEFS.f4.arches[0]);
  pick(g, /Down to the Fifth Floor/);
  assert.equal(g.tomb.stage, 'f5');
  pick(g, /Continue/);
  assert.deepEqual([g.player.body.pos.x, g.player.body.pos.z].map(Math.floor), [SPOTS.fromLake.x, SPOTS.fromLake.z]);
  walkInto(g, FLOOR_DEFS.f5.arches[0]);
  assert.equal(g.tomb.stage, 'f4');
  walkInto(g, FLOOR_DEFS.f4.arches[0]);
  pick(g, /Up to the Third Floor/);
  assert.equal(g.tomb.stage, 'f3');
  assert.deepEqual([g.player.body.pos.x, g.player.body.pos.z].map(Math.floor), [FLOOR_DEFS.f3.fromDown.x, FLOOR_DEFS.f3.fromDown.z]);
  walkInto(g, FLOOR_DEFS.f3.arches[0]);
  assert.equal(g.tomb.stage, 'f2');
  walkInto(g, FLOOR_DEFS.f2.arches[0]);
  assert.equal(g.tomb.stage, 'f1');
  // nothing is left behind or doubled by all that coming and going
  assert.equal(new Set(ids(g)).size, ids(g).length);
  assert.equal(g.tomb.ents.filter((e) => e.floorFolk).length, Object.keys(FLOOR_DEFS.f1.H.layout(g.S.t)).length);
  // the Seventh Floor's arch will not let a guest without the Ring down to the Eighth
  const h = guest(4);
  go(h, 'The Seventh Floor');
  walkInto(h, FLOOR_DEFS.f7.arches[0]);
  assert.equal(h.tomb.stage, 'f7');
  assert.match(h.shown.text, /not open to you/);
  assert.ok(h.player.body.pos.z < FLOOR_DEFS.f7.arches[0].at.z - 1, 'you are put back out of the arch');
  pick(h, /Stay here/);
  h.tomb.check(); // a step out of the arch, as the next frame would see it
  h.S.player.equip.acc1 = 'ring_aog';
  walkInto(h, FLOOR_DEFS.f7.arches[0]);
  assert.equal(h.tomb.stage, 'f8');
  pick(h, /Continue/);
  walkInto(h, FLOOR_DEFS.f8.arches[0]);
  assert.equal(h.tomb.stage, 'f7');
});

test('the Gate on a floor goes back to the Ninth Floor, to another floor, or out; the Throne Room opens to a guest, but not its steps', () => {
  const g = guest(4);
  go(g, 'The Tenth Floor');
  const P = g.player.body.pos;
  P.x = 96.5; P.z = 65.5;
  g.tomb.check();
  assert.ok(P.z > 65, 'the doors let you through');
  P.z = 58.5;
  g.tomb.check();
  assert.equal(g.shown.title, 'The Throne Room');
  assert.ok(NZ.naz(g.S).throneSeen && g.S.journal.some((j) => /Throne Room/.test(j.text || j)), 'in the journal');
  pick(g, /Continue/);
  P.z = 40.5; g.tomb.check();
  assert.equal(g.shown, null, 'walk where you like below the steps');
  P.z = 25.5; g.tomb.check();
  assert.equal(g.shown.title, 'The steps');
  assert.ok(P.z > 30, 'you are put back down off the steps');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('gate'));
  pick(g, /To another floor/);
  pick(g, /^The Third Floor$/);
  pick(g, /Continue/);
  assert.equal(g.tomb.stage, 'f3');
  assert.ok(!g.tomb.ents.some((e) => e.tid.startsWith('nf10_')), 'the Tenth Floor\'s people stay there');
  g.tomb.use(g.tomb.find('gate'));
  pick(g, /Back up to the Ninth Floor/);
  assert.equal(g.tomb.stage, 'ninth');
  assert.ok(g.tomb.find('n9_yuri') || g.tomb.ents.some((e) => e.tid.startsWith('n9_')), 'the Ninth Floor is full again');
  assert.ok(!g.tomb.ents.some((e) => e.floorFolk), 'nobody from the Third Floor came up');
  assert.equal(new Set(ids(g)).size, ids(g).length);
});

// The owner was stranded on the Seventh Floor (#482): its Gate stood at no height at all, so it was never drawn, its arch would
// not open without the Ring, and the Sixth Floor was on nobody's list.
test('nobody is stranded: every floor\'s Gate stands on its ground where you come out, is on every list, and takes you out', async () => {
  const INV = await import('../js/rpg/invasion.js');
  const { GATE_FLOORS, floorOpen, floorTitle } = await import('../js/game/tomb.js');
  assert.deepEqual(GATE_FLOORS, ['f1', 'f2', 'f3', 'f4', 'f5', 'sixth', 'f7', 'f8', 'f10', 'treasury']);
  for (const id of GATE_FLOORS) {
    const g = guest(4, true), v = g.tomb;
    go(g, floorTitle(id));
    assert.equal(v.stage, id);
    const p = g.player.body.pos, G = v.gate.body.pos;
    assert.ok([G.x, G.y, G.z].every(Number.isFinite), `${id}: its Gate is somewhere (${G.x}, ${G.y}, ${G.z})`);
    assert.ok(Math.abs(G.y - p.y) < 1.5, `${id}: and at your height`);
    assert.ok(Math.hypot(G.x - p.x, G.z - p.z) < 9, `${id}: near where you come out`);
    // from the far side of the floor, the menu's way out stands you beside it and asks where to
    p.x += 30;
    assert.match(g.climbOut(), /beside this floor's Gate/);
    assert.ok(Math.hypot(G.x - p.x, G.z - p.z) < 3.4, `${id}: beside the Gate`);
    assert.ok(!tomb.isSolid(Math.floor(p.x), BASE + 1, Math.floor(p.z)), `${id}: not in a wall`);
    pick(g, /Out of the Tomb/);
    assert.equal(g.tomb, null, `${id}: out`);
  }
  // one who forced a way in, without the Ring, on the Seventh Floor: the arch says so, and offers the Gate; the Sixth is on its list
  const g = guest(0), S = g.S;
  INV.forceIn(S, S.t); g.tomb.forced = true;
  g.tomb.toFloor('f7'); pick(g, /Continue/);
  walkInto(g, FLOOR_DEFS.f7.arches[0]);
  assert.match(g.shown.text, /not open to you[\s\S]*The Gate on this floor still takes you/);
  pick(g, /Go back to the Gate/);
  assert.ok(Math.hypot(g.tomb.gate.body.pos.x - g.player.body.pos.x, g.tomb.gate.body.pos.z - g.player.body.pos.z) < 3.4);
  pick(g, /To another floor/);
  for (const id of GATE_FLOORS) if (id !== 'f7') assert.equal(!g.shown.opts.find((o) => o.label.startsWith(floorTitle(id))).off, floorOpen(S, id), id);
  pick(g, /^The Sixth Floor$/);
  assert.equal(g.tomb.stage, 'sixth');
  assert.equal(floorOpen({ flags: {}, factions: {}, player: { equip: {} } }, 'sixth'), false, 'a stranger is not taken there');
});

test('a teleport spell in the Tomb is offered, and says why it will not work and what will', () => {
  const g = guest(4), c = g.S.player, id = 'teleportation';
  c.classes = { mage: 15, archmage: 4 }; c.mp = 200;
  go(g, 'The Seventh Floor');
  assert.ok(g.fieldCastable(c, id), 'its Cast button is there');
  const mp = c.mp, said = g.castField(c, id, null, 'erantel');
  assert.match(said, /wards stop .*only the Ring of Ainz Ooal Gown[\s\S]*The Gate on this floor/);
  assert.equal(c.mp, mp, 'and nothing is spent');
  assert.equal(g.tomb.stage, 'f7');
});

test('the floors under rock are as light at midnight as at noon; the Sixth\'s and the Eighth\'s skies keep the hours', () => {
  const g = guest(4, true);
  for (const [f, lit] of [['The First Floor', true], ['The Fifth Floor', true], ['The Sixth Floor', false], ['The Seventh Floor', true], ['The Eighth Floor', false], ['The Tenth Floor', true]]) {
    if (g.tomb.stage === 'ninth') directory(g); else { g.tomb.use(g.tomb.find('gate')); pick(g, /another floor/); }
    pick(g, new RegExp(`^${f}$`)); pick(g, /Continue/);
    assert.equal(!!g.tombLight(), lit, f);
    assert.equal(!!g.tombLight()?.under, f === 'The Seventh Floor', `${f}: red from the lava`);
  }
});

test('they keep their days while you watch, the floor waits an hour with you, and it closes to guests at ten at night', () => {
  const g = guest(3), S = g.S;
  go(g, 'The First Floor');
  // the ghoul sexton goes from the chapel to the ossuary at six in the morning; wait on the chapel's bench
  S.t = at(dayOf(S.t), 5.5);
  g.tomb.floor.refresh(true);
  assert.equal(g.tomb.floor.lay.sexton.place, 'chapel');
  g.tomb.use(g.tomb.find('bench_f1'));
  pick(g, /Wait an hour/);
  assert.equal(g.tomb.floor.lay.sexton.place, 'ossuary');
  // the guards on their rounds walk from room to room
  const e = g.tomb.find('nf1_glaive'), before = e.at.place;
  for (let i = 0; i < 400 && e.at.place === before; i++) { S.t += 30; for (const x of [...g.entities.list]) x.update?.(x, 0.1); }
  assert.notEqual(e.at.place, before, 'the spear guard moved on');
  // ten at night: the maid on watch sends word, and a Gate takes you out
  S.t = at(dayOf(S.t), 21.99);
  g.tomb.floor.closing = false;
  S.t = at(dayOf(S.t), 22.01);
  g.tomb.check();
  assert.equal(g.shown.title, 'A Message');
  pick(g, /Step through the Gate/);
  assert.ok(!g.tomb && !g.city, 'out of the Tomb, back on the borderlands\' map');
  assert.ok(!g.entities.list.some((x) => x.floorFolk || x.arch), 'and nothing of the floor came out with you');
});
const dayOf = (t) => Math.floor(t / DAY);

// ------------------------------------------------------------------ the Tomb's own residents
const OWN_IDS = ['vorlund', 'husk', 'wick', 'halvard', 'orvhal', 'cinder', 'slag', 'ember', 'tegmen', 'sentinel', 'hollis', 'mehren', 'tallyman'];
test('the Tomb\'s own residents: a character of this game\'s own in each post the story gives a named keeper, each one distinct', () => {
  assert.deepEqual(OWN_RESIDENTS.map((p) => p.id).sort(), [...OWN_IDS].sort());
  const names = new Set(), looks = new Set();
  for (const p of OWN_RESIDENTS) {
    assert.ok(p.own && p.record.some((r) => /Made up for this game/.test(r)), `${p.id}: its record says it is this game's own`);
    assert.match(p.drawn, /this game's own character/, p.id);
    assert.ok(p.mute || (p.lines.first && p.lines.again && p.lines.ring), p.id);
    names.add(p.name); looks.add(JSON.stringify([p.figure, p.look]));
  }
  assert.equal(names.size, OWN_RESIDENTS.length, 'each has a name of its own');
  assert.equal(looks.size, OWN_RESIDENTS.length, 'and a look of its own');
  // every floor a guest can be taken to has at least one of them living there, or walking it every day
  for (const f of FLOOR_ORDER) assert.ok(FLOOR_DEFS[f].H.folk.some((p) => p.own), `${f} has one of them`);
});

test('Lord Vorlund walks the First Floor each morning and the Third each afternoon, by the arches of the stairs', () => {
  const H = DEEP_HOUSEHOLDS, d = 100;
  assert.equal(H.f2.planOf(H.f2.F.vorlund, d, 10.5), null, 'off the Second Floor at half past ten');
  assert.equal(H.f1.planOf(H.f1.F.vorlund, d, 10.5).doing, 'walking the galleries of the First Floor');
  assert.equal(H.f1.planOf(H.f1.F.vorlund, d, 12), null);
  assert.ok(H.f3.planOf(H.f3.F.vorlund, d, 15.5) && !H.f2.planOf(H.f2.F.vorlund, d, 15.5));
  assert.match(deepWhereNow('vorlund', at(d, 10.5)), /Now: on the First Floor/);
  assert.match(deepWhereNow('vorlund', at(d, 15.5)), /Now: on the Third Floor/);
  assert.match(deepWhereNow('vorlund', at(d, 12)), /Now: on the Second Floor, in the Great Hall, sitting in the high seat/);
  assert.match(H.f2.whereNow('vorlund', at(d, 10.5)), /Away: on the First Floor/);
  assert.match(H.f2.dayPlan(H.f2.F.vorlund, d).join('\n'), /10:00 am to 11:00 am: on the First Floor.*\n.*\n3:00 pm to 4:00 pm: on the Third Floor/);
  // on the First Floor: he comes in by the arch of the stair down at ten, walks the galleries, and leaves by it at eleven
  const g = guest(3), S = g.S, P = g.player.body.pos;
  go(g, 'The First Floor');
  const F = g.tomb.floor, day = dayOf(S.t), door = FLOOR_DEFS.f1.H.places.door_down.spots[0];
  S.t = at(day, 9.9); F.refresh(true);
  assert.ok(!g.tomb.find('nf1_vorlund'), 'not there before ten');
  S.t = at(day, 10.01); F.refresh(false);
  let e = g.tomb.find('nf1_vorlund');
  assert.ok(e, 'here at ten');
  assert.deepEqual([e.body.pos.x, e.body.pos.z], [door.x + 0.5, door.z + 0.5], 'he comes in at the arch');
  P.x = 32.5; P.z = 240.5; // stand where you can see him
  for (let i = 0; i < 600; i++) for (const x of [...g.entities.list]) x.update?.(x, 0.1);
  assert.ok(Math.hypot(e.body.pos.x - door.x, e.body.pos.z - door.z) > 3, 'and walks on to his round');
  S.t = at(day, 11.01); F.refresh(false);
  assert.ok(e.leaving, 'at eleven he makes for the arch');
  for (let i = 0; i < 3000 && g.tomb.find('nf1_vorlund'); i++) for (const x of [...g.entities.list]) x.update?.(x, 0.1);
  assert.ok(!g.tomb.find('nf1_vorlund'), 'and is gone through it');
  assert.equal(new Set(ids(g)).size, ids(g).length);
  // talking to him there: his whole day, his own floor's
  S.t = at(day, 10.5); F.refresh(true);
  e = g.tomb.find('nf1_vorlund');
  g.tomb.use(e);
  assert.equal(g.shown.title, 'Lord Vorlund, Warden of the Catacombs');
  pick(g, /Ask about their work/);
  assert.match(g.shown.text, /12:00 am to 8:00 am: sitting in the high seat/);
});

// talk to one of them at an hour of the day; what they say
function meet(g, floor, id, h) {
  const S = g.S;
  if (g.tomb.stage !== floor) { // by the Gate that stands on each floor
    g.tomb.use(g.tomb.find('gate')); pick(g, /To another floor/); pick(g, new RegExp(`^${FLOOR_DEFS[floor].title}$`)); pick(g, /Continue/);
  }
  S.t = at(dayOf(S.t), h); g.tomb.floor.refresh(true);
  const e = g.tomb.find(`n${floor}_${id}`);
  assert.ok(e, `${id} is on ${floor} at ${h}`);
  g.tomb.use(e);
  return e;
}
const offNow = (g, re) => g.shown.opts.find((o) => re.test(o.label)).off;
const count = (S, id) => S.inv.filter((s) => s.id === id).reduce((a, s) => a + s.n, 0);

test('what they do for a guest: the gifts and the hours with them come once a day; the tour, the accounts and the count any time', () => {
  const g = guest(4, true), S = g.S, party = () => g.partyChars();
  go(g, 'The Second Floor');
  // Mother Husk: an antidote, once a day
  meet(g, 'f2', 'husk', 12);
  let n = count(S, 'antidote');
  pick(g, /against poison/);
  assert.equal(count(S, 'antidote'), n + 1);
  meet(g, 'f2', 'husk', 12);
  assert.ok(offNow(g, /against poison/), 'not twice in a day');
  // Lord Vorlund shows you round the Second Floor; you follow him from stop to stop
  const v = meet(g, 'f2', 'vorlund', 12);
  pick(g, /show me the floor/);
  assert.ok(v.tour?.length === 6);
  const P = g.player.body.pos;
  for (let i = 0; i < 6000 && v.tour; i++) { P.x = v.body.pos.x + 1; P.z = v.body.pos.z + 1; for (const x of [...g.entities.list]) x.update?.(x, 0.1); }
  assert.ok(!v.tour, 'the tour comes to its end');
  assert.ok(S.journal.some((j) => /Lord Vorlund.*showed you round the Second Floor/.test(j.text || j)));
  // Old Wick: an hour by the water, and the party's SP back
  for (const c of party()) c.sp = 0;
  meet(g, 'f4', 'wick', 12);
  const t0 = S.t;
  pick(g, /Sit by the water/);
  assert.ok(S.t >= t0 + HOUR - 60, 'an hour goes by');
  assert.ok(party().every((c) => c.sp === CH.derived(c).maxSp && c.sp > 0), 'everyone\'s SP is back');
  // Old Halvard reads the frost for the nearest chest nobody has opened
  meet(g, 'f5', 'halvard', 9);
  pick(g, /read the frost/);
  assert.match(g.shown.text, /paces|right where you stand|Every box/);
  // Magister Orvhal: where you stand
  meet(g, 'f7', 'orvhal', 11);
  pick(g, /where you stand/);
  assert.match(g.shown.text, /You wear the Ring.*The floors open to you: First Floor, .*Treasury/);
  // Brother Tegmen's leaf, and Hollis's prayer
  meet(g, 'f8', 'tegmen', 12);
  n = count(S, 'great_tree_leaf');
  pick(g, /leaf of the Great Tree/);
  assert.equal(count(S, 'great_tree_leaf'), n + 1);
  for (const c of party()) c.mp = 0;
  meet(g, 'f8', 'hollis', 12);
  pick(g, /prayer/);
  assert.ok(party().every((c) => c.mp === CH.derived(c).maxMp), 'everyone\'s MP is back');
  // Archivist Mehren: an hour's reading, for experience
  const xp = S.player.xp;
  meet(g, 'f10', 'mehren', 12);
  pick(g, /Read with him/);
  assert.ok(S.player.xp > xp, 'the hour was worth something');
  // the Tallyman counts your pack
  meet(g, 'treasury', 'tallyman', 12);
  pick(g, /count your pack/);
  assert.match(g.shown.text, /Items: \d+\. Value, at the Treasury's prices: .*The best of it: /);
  // a day later the gifts come again
  S.t += 86400;
  meet(g, 'f8', 'tegmen', 12);
  assert.ok(!offNow(g, /leaf of the Great Tree/));
});

test('without the Ring, Orvhal tells a guest how far they are from the next standing', () => {
  const g = guest(4), N = NZ.naz(g.S);
  go(g, 'The Seventh Floor');
  N.rank = 3; N.favor = 250;
  meet(g, 'f7', 'orvhal', 11);
  pick(g, /where you stand/);
  assert.match(g.shown.text, /You are a Trusted Agent, with 250 in favour\. Honoured Servant is at 400: you are 150 short\. The floors open to you: First Floor, Second Floor, Third Floor, Fourth Floor, Fifth Floor\./);
});

// ------------------------------------------------------------------ Stage 3: the floors' business with each other
const { ERRANDS, ERRAND } = await import('../js/data/errands.js');
const ND = await import('../js/data/named_days.js');
const { GUARDIAN_DAYS, GUARDIANS, ABROAD, orderOn, orderFor, namedAt, namedNow, cocytusOnSnow, gargantuaInLake } = ND;
const { DEEP_HOUSEHOLDS: _DH } = await import('../js/data/deep_folk.js');

test('Wick goes up to the Glacier after noon, and Orvhal takes the Gate to the library in the evening', () => {
  const H = DEEP_HOUSEHOLDS, d = 90;
  assert.equal(H.f4.planOf(H.f4.F.wick, d, 13.5), null, 'off the lake at half past one');
  const w = H.f5.layout(at(d, 13.5));
  assert.equal(w.wick.meeting, 'frostlake5'); assert.equal(w.halvard.meeting, 'frostlake5');
  assert.equal(w.halvard.kind, 'sit'); assert.equal(w.wick.kind, 'stand', 'Halvard keeps his chair; Wick stands at the foot of the porch');
  assert.match(deepWhereNow('wick', at(d, 13.5)), /Now: on the Fifth Floor/);
  assert.match(deepWhereNow('wick', at(d, 15)), /Now: on the Fourth Floor/);
  assert.equal(H.f7.planOf(H.f7.F.orvhal, d, 20.5), null);
  assert.equal(H.f10.layout(at(d, 20.5)).orvhal.meeting, 'books10');
  assert.match(deepWhereNow('orvhal', at(d, 20.5)), /Now: on the Tenth Floor/);
  assert.match(H.f7.dayPlan(H.f7.F.orvhal, d).join('\n'), /8:00 pm to 9:00 pm: at the Great Library on the Tenth Floor/);
  // they come and go by the arch at the head of the lake, the arch on the snow, and the Gates
  assert.equal(H.f4.F.wick.out[0][3], 'arch4'); assert.equal(H.f5.F.wick.within[0][2], 'arch5');
  assert.equal(H.f7.F.orvhal.out[0][3], 'gate7'); assert.equal(H.f10.F.orvhal.within[0][2], 'gate10');
  assert.equal(OWN_RESIDENTS.filter((p) => p.id === 'wick' || p.id === 'orvhal').length, 2, 'each counted once');
});

test('errands between the floors: asked for, carried, handed over in person, and let lapse', () => {
  for (const x of ERRANDS) {
    for (const [who, fl] of [[x.from, x.fromFloor], [x.to, x.toFloor]]) assert.ok(DEEP_HOUSEHOLDS[fl].F[who], `${x.id}: ${who} lives on ${fl}`);
    assert.notEqual(x.fromFloor, x.toFloor, `${x.id} goes between floors`);
    for (const who of [x.from, x.to]) assert.ok(!FOLK[DEEP_HOUSEHOLDS[x.fromFloor].F[who]?.folk], `${x.id}: nobody from the story asks or is asked`);
  }
  const g = guest(4), S = g.S, N = NZ.naz(S);
  go(g, 'The Fourth Floor');
  meet(g, 'f4', 'wick', 10);
  pick(g, /anything I can carry/);
  assert.match(g.shown.text, /Old Halvard on the Glacier reads the frost/);
  pick(g, /I will take it/);
  const q = S.quests.find((x) => x.kind === 'errand');
  assert.ok(q && q.target.who === 'halvard' && q.target.floor === 'f5' && q.deadline > S.t, 'it goes in the quest log, due in three days');
  assert.equal(q.giverName, 'Old Wick');
  meet(g, 'f4', 'wick', 11);
  assert.ok(offNow(g, /anything I can carry/), 'one errand at a time');
  // up to the Glacier: Halvard on his porch takes it
  const f0 = N.favor;
  meet(g, 'f5', 'halvard', 15);
  pick(g, /Give Old Halvard a stoppered jar of lake water/);
  assert.match(g.shown.text, /Sound asleep/);
  assert.equal(N.favor, f0 + ERRAND.lakewater.favor);
  assert.ok(!S.quests.includes(q) && S.questsDone.includes(q.id));
  assert.ok(S.journal.some((j) => /Quest complete: An errand for Old Wick\. Reward: \+3 favour with the Tomb/.test(j.text || j)));
  // Halvard has one going the other way, but not twice in a day
  meet(g, 'f5', 'halvard', 15);
  pick(g, /anything I can carry/); pick(g, /Not today/);
  meet(g, 'f5', 'halvard', 16);
  assert.ok(offNow(g, /anything I can carry/), 'not again today');
  // one let lapse: Lord Vorlund's count, never taken to the sexton
  meet(g, 'f2', 'vorlund', 12);
  pick(g, /anything I can carry/); pick(g, /I will take it/);
  const f1 = N.favor;
  S.t += 4 * DAY; g.checkDeadlines();
  assert.ok(!S.quests.some((x) => x.kind === 'errand'));
  assert.equal(N.favor, f1 - ERRAND.count.favor, 'as much favour lost as it would have earned');
  assert.ok(S.journal.some((j) => /Quest failed: An errand for Lord Vorlund.*−3 favour with the Tomb/.test(j.text)), 'and told');
  // nobody asks a guest to go where they may not: Mother Husk's list goes to the Tenth Floor
  const h = guest(3);
  go(h, 'The Second Floor');
  meet(h, 'f2', 'husk', 12);
  assert.ok(!h.shown.opts.some((o) => /anything I can carry/.test(o.label)), 'not for a guest the Tenth Floor is shut to');
});

test('every Floor Guardian has an order every day, from Lord Ainz or the Overseer, and they vary', () => {
  assert.deepEqual(GUARDIANS, ['albedo', 'shalltear', 'gargantua', 'cocytus', 'aura', 'mare', 'demiurge', 'victim', 'pandora']);
  for (const id of [...GUARDIANS, ...ABROAD]) {
    assert.ok(FOLK[id], `${id} is one of the Tomb's people`);
    const G = GUARDIAN_DAYS[id], seen = new Set();
    for (let h = 0; h < 24; h += 0.5) assert.ok(G.day.some(([a, b]) => h >= a && h < b), `${id}: somewhere at ${h}`);
    for (let d = 0; d <= 400; d++) {
      const o = orderOn(id, d);
      assert.ok(o && o.start <= d && o.end >= d, `${id} has an order on day ${d}`);
      assert.ok((o.task.from ?? 0) <= o.start && (o.task.to ?? Infinity) >= o.end, `${id} ${o.task.id} on day ${d}: within its dates`);
      assert.ok(['Ainz', 'Albedo'].includes(o.task.by));
      if (d >= 60 && d < 120) seen.add(o.task.id);
      for (const h of [3, 8.5, 12, 22]) { const w = namedAt(id, at(d, h)); assert.ok(w[0] && w[1], `${id} day ${d} ${h}`); }
    }
    if (!['narberal', 'lupusregina'].includes(id)) assert.ok(seen.size >= 2, `${id}: more than one kind of work in two months (${[...seen]})`);
  }
  assert.equal(orderOn('albedo', 5).task, orderOn('albedo', 5).task, 'the same day gives the same order');
});

test('the story\'s orders on their days: the roads, the Royal Capital, the lizardmen, the ranch, the stronghold in Tob', () => {
  const on = (id, d) => orderOn(id, d).task.id;
  for (const d of [10, 11]) for (const id of ['shalltear', 'sebas', 'solution']) assert.match(on(id, d), /out_with_sebas|road/, `${id} on day ${d}: out on the roads together`);
  for (const d of [12, 13, 14]) assert.equal(on('shalltear', d), 'lost');
  assert.equal(on('shalltear', 15), 'forgiven');
  for (const d of [12, 30, 58]) for (const id of ['sebas', 'solution']) assert.equal(on(id, d), 'capital', `${id} in the Royal Capital on day ${d}`);
  for (let d = 0; d <= 7; d++) assert.equal(on('mare', d), 'hill');
  for (let d = 30; d <= 36; d++) assert.equal(on('cocytus', d), 'lake_army');
  for (let d = 40; d <= 59; d++) assert.equal(on('demiurge', d), 'capital');
  for (let d = 3; d <= 300; d += 7) assert.equal(on('narberal', d), 'nabe');
  for (let d = 9; d <= 300; d += 7) assert.equal(on('lupusregina', d), 'carne');
  const range = (id, a, b) => { const out = new Set(); for (let d = a; d <= b; d++) out.add(on(id, d)); return out; };
  assert.ok(range('demiurge', 60, 200).has('farm') && !range('demiurge', 0, 29).has('farm'), 'the ranch in the Abelion Hills from day 30');
  assert.ok(range('aura', 8, 40).has('second_base'), 'Aura builds the stronghold in Tob');
  assert.ok(range('albedo', 170, 260).has('erantel') && !range('albedo', 0, 169).has('erantel'), 'Albedo governs E-Rantel once it is the Sorcerer King\'s');
  // Cocytus trains the lizardmen only once they have submitted
  const lake = /lake_govern|lake_ranks/;
  assert.ok(!lake.test([...range('cocytus', 0, 36)].join(' ')), 'not before the lizardmen submit');
  assert.ok(range('cocytus', 37, 80).has('lake_ranks') && range('cocytus', 37, 80).has('lake_govern'));
  const d = [...Array(60).keys()].map((k) => 37 + k).find((k) => on('cocytus', k) === 'lake_ranks');
  assert.equal(orderFor('cocytus', d, {}).task.id === 'lake_ranks', false, 'if the lizardmen had not submitted, he would keep to his floor');
  assert.equal(orderFor('cocytus', d, { lizard_second: at(36, 10) }).task.id, 'lake_ranks');
  assert.match(namedNow('cocytus', at(d, 12), { lizard_second: 1 }), /training the lizardmen's warriors to fight in ranks/);
});

test('their orders take them off their floors, and their figures with them: the twins, Sebas and Solution, Cocytus, Gargantua', async () => {
  const { DEEP_HOUSEHOLDS: _x } = await import('../js/data/deep_folk.js');
  const S6 = await import('../js/data/sixth_folk.js'), S9 = await import('../js/data/ninth_folk.js');
  const aura = S6.SIXTH_FOLK.find((p) => p.id === 'aura'), sebas = S9.NINTH_FOLK.find((p) => p.id === 'sebas');
  for (let d = 0; d <= 200; d++) {
    const o = orderOn('aura', d);
    assert.equal(S6.present(aura, d), !o.task.away, `Aura on the Sixth Floor on day ${d} unless her orders take her off it (${o.task.id})`);
    assert.equal(S9.present(sebas, d), !orderOn('sebas', d).task.away, `Sebas on day ${d}`);
  }
  assert.match(S9.whereNow('sebas', at(30, 12)), /Royal Capital/);
  // Cocytus on the snow: at his drill at six, at the report at half past eight, and at nine as his task has it
  const day = [...Array(80).keys()].find((k) => orderOn('cocytus', k).task.id === 'spar');
  assert.ok(cocytusOnSnow(at(day, 6)) && !cocytusOnSnow(at(day, 8.5)) && !cocytusOnSnow(at(day, 12)), 'down in the arena that day');
  const watch = [...Array(80).keys()].find((k) => orderOn('cocytus', k).task.id === 'watch');
  assert.ok(cocytusOnSnow(at(watch, 12)));
  const c1 = makeGame(); c1.S.t = at(day, 12); c1.enterTomb('captive');
  assert.ok(!c1.tomb.find('cocytus5'), 'not on the snow while he spars below');
  const c2 = makeGame(); c2.S.t = at(watch, 12); c2.enterTomb('captive');
  assert.ok(c2.tomb.find('cocytus5'));
  // Gargantua: in the lake, unless it is out being tested
  const out = [...Array(200).keys()].find((k) => !gargantuaInLake(at(k, 12)));
  const inn = [...Array(200).keys()].find((k) => gargantuaInLake(at(k, 12)));
  for (const [k, want] of [[out, false], [inn, true]]) {
    const g = makeGame(); g.S.t = at(k, 12); g.enterTomb('captive'); pick(g, /Continue/);
    g.tomb.use(g.tomb.find('lupus')); pick(g, /Follow her/);
    g.tomb.toLake();
    assert.equal(!!g.tomb.find('gargantua_body'), want, `day ${k}`);
    assert.equal(/thirty metres tall/.test(g.shown.text), want);
  }
});

test('what the Tomb says of them: the floors\' residents, Lupusregina\'s page of the day\'s orders, and word of their work abroad', () => {
  const g = guest(4, true), S = g.S;
  go(g, 'The Fifth Floor');
  meet(g, 'f5', 'frostdome', 8.5);
  pick(g, /Where is the master of this floor/);
  const w = namedAt('cocytus', S.t, S.arcsDone);
  assert.ok(g.shown.text.includes(`Cocytus is ${w[0]} just now, ${w[1]}.`), g.shown.text);
  meet(g, 'treasury', 'tallyman', 10);
  pick(g, /Who keeps the Treasury/);
  const p = namedAt('pandora', S.t, S.arcsDone);
  assert.ok(g.shown.text.includes(`Pandora's Actor is ${p[0]} just now, ${p[1]}.`));
  meet(g, 'f4', 'wick', 10);
  pick(g, /Guardian of this floor/);
  assert.match(g.shown.text, /Not mine to talk about to guests/);
  // Lupusregina's page: every Guardian's order, and the four out in the world
  const h = makeGame(); NZ.naz(h.S).stance = 'servant';
  const node = buildDialogue(h, 'npc', { npc: h.S.npcs.lupusregina }).opts.find((o) => /Guardians doing today/.test(o.label)).fn();
  for (const id of [...GUARDIANS, ...ABROAD]) assert.ok(node.text.includes(`${GUARDIAN_DAYS[id].name}: `), id);
  assert.match(node.text, /(Lord Ainz's|The Overseer's) order/);
  const stranger = makeGame();
  assert.ok(!buildDialogue(stranger, 'npc', { npc: stranger.S.npcs.lupusregina }).opts.some((o) => /Guardians doing today/.test(o.label)), 'nothing for a stranger');
  // word gets about: the day an order with something to see starts, a rumour starts with it
  const r = makeGame(), R = r.S;
  for (let d = 1; d <= 120; d++) { R.t = at(d, 0.1); r.daily(d); }
  const heard = R.rumors.filter((x) => /^guardian_/.test(x.id)).map((x) => x.id);
  for (const id of ['guardian_cocytus_lake_govern', 'guardian_aura_second_base', 'guardian_shalltear_tob_hunt']) assert.ok(heard.includes(id), `${id} in ${heard}`);
});
