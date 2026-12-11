// The Sixth Floor of the Great Tomb (world/tomb.js paintSixth, data/sixth_folk.js, game/sixth.js): a floor you can
// walk, and its people on it keeping their days: everyone is somewhere they can stand, sit or sleep, every way
// between places is clear, Fenrir keeps at Aura's heels, they are away when the story sends them away, they walk
// where they are going, and a guest the Tomb trusts can be taken down to them from the Ninth Floor and back.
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
const { SIXTH_PLACES, SIXTH_BENCH, SPOTS, TOMB } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
const { SIXTH_FOLK, SF, MEETINGS6, layout, planOf, whereNow, PINISON_DAY } = await import('../js/data/sixth_folk.js');
const { CANON_DB } = await import('../js/data/canon_db.js');
const { FOLK } = await import('../js/data/nazarick_folk.js');
const { ITEMS } = await import('../js/data/items.js');
const CH = await import('../js/rpg/character.js');
const { SIXTH_RANK } = await import('../js/game/ninth.js');
const { APPLE } = await import('../js/game/sixth.js');

const HOUR = 3600, DAY = 86400, BASE = TOMB.base, WAY = 159;
const tomb = new World({}, cityGenerator('nazarick', {}));
const at = (d, h) => d * DAY + h * HOUR;

// ------------------------------------------------------------------ the floor
const clear = (x, z) => !tomb.isSolid(x, BASE + 1, z) && !tomb.isSolid(x, BASE + 2, z) && tomb.isSolid(x, BASE, z) && tomb.getBlock(x, BASE, z) !== B.WATER;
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

test('every place and spot on the Sixth Floor can be reached along the main way, and stood, sat or slept in', () => {
  const arena = SIXTH_PLACES.arena.at;
  for (const [id, P] of Object.entries(SIXTH_PLACES)) {
    for (const [i, s] of P.spots.entries()) {
      assert.ok(standOK(s), `${id} spot ${i} (${s.x},${s.z}) is ${s.act === 'sit' ? 'a chair' : 'clear ground'}`);
      if (s.bed) assert.equal(tomb.getBlock(s.bed.x, BASE + 1, s.bed.z), B.BED, `${id} spot ${i} has its bed`);
      const pts = [{ x: P.via[0]?.x ?? P.at.x, z: WAY }, ...P.via, P.at, ...(s.via || []), s];
      for (let k = 1; k < pts.length; k++) assert.equal(lineClear(pts[k - 1], pts[k]), null, `${id} spot ${i}: the way ${JSON.stringify(pts[k - 1])} to ${JSON.stringify(pts[k])}`);
    }
    // and the main way runs from the arena's sand out through its gate to every place
    assert.equal(lineClear(arena, { x: P.via[0]?.x ?? P.at.x, z: WAY }), null, `arena to ${id}`);
  }
  // you come out on the sand, and the bench to wait on is there too
  assert.ok(clear(SPOTS.sixthIn.x, SPOTS.sixthIn.z) && clear(SPOTS.sixthGate.x, SPOTS.sixthGate.z));
  assert.equal(tomb.getBlock(SIXTH_BENCH.x, BASE + 1, SIXTH_BENCH.z), B.BENCH);
  // the floor is open to its sky over the arena and the paths, and the twins' room is roofed
  assert.ok(tomb.topY(50, 159) <= BASE + 1 && tomb.topY(100, WAY) < BASE + 6);
  assert.ok(tomb.topY(124, 147) > BASE + 10, 'the Giant Tree over the room in it');
  assert.match(tomb.gen.regionName(50, 159), /Amphitheatre \(Sixth Floor\)/);
  assert.match(tomb.gen.regionName(124, 146), /Giant Tree/);
  assert.match(tomb.gen.regionName(160, 172), /Orchard/);
});

// ------------------------------------------------------------------ who they are
test('each of them has a record, a figure, something to say, and a day on the floor\'s places', () => {
  for (const p of SIXTH_FOLK) {
    assert.ok(FOLK[p.folk] && CANON_DB[p.folk], `${p.id} is one of the Tomb's people`);
    assert.ok(p.drawn && p.lines.first && p.lines.again && p.lines.ring && p.duty, p.id);
    assert.ok(Array.isArray(p.unknown), p.id);
    assert.ok(p.preset || p.beast || p.look, `${p.id} has a figure`);
    for (const [a, b, place] of p.day) {
      assert.ok(a < b, p.id);
      for (const pl of [place].flat()) assert.ok(SIXTH_PLACES[pl] || (pl == null && p.follows), `${p.id}: ${pl}`);
    }
  }
  assert.equal(CANON_DB.pinison.race, 'Dryad');
  assert.ok(!SIXTH_FOLK.some((p) => p.folk === 'quadracile'), 'Quadracile is not drawn: its looks are not established');
  assert.match(FOLK.quadracile.desc, /could not confirm|does not guess/);
});

test('their days: every hour finds everyone present somewhere, nobody on another\'s spot', () => {
  for (const d of [3, 20, 60, PINISON_DAY + 5, 200]) for (let q = 0; q < 96; q++) {
    const L = layout(at(d, q / 4)), seen = new Map();
    for (const [id, w] of Object.entries(L)) {
      const s = SIXTH_PLACES[w.place].spots[w.spot];
      assert.ok(s, `${id} at ${w.place}#${w.spot}`);
      assert.equal(w.kind === 'stand' ? !['sit', 'sleep'].includes(s.act) : s.act === w.kind, true, `${id}: ${w.kind} at a ${s.act || 'stand'} spot`);
      const k = w.place + ':' + w.spot;
      assert.ok(!seen.has(k), `day ${d} ${q / 4}h: ${id} and ${seen.get(k)} on one spot`);
      seen.set(k, id);
    }
  }
});

test('Mare is out raising the hill at first, and Pinison comes to the orchard later', () => {
  assert.equal(planOf(SF.mare, 3, 9), null);
  assert.match(whereNow('mare', at(3, 9)), /^Away: outside the Tomb, raising a hill/);
  assert.ok(planOf(SF.mare, 8, 9));
  const hill = TIMELINE.find((e) => e.id === 'hill3');
  assert.equal(Math.floor(hill.t / DAY), SF.mare.away[0][1], 'the timeline agrees on when the hill is done');
  assert.equal(planOf(SF.pinison, PINISON_DAY - 1, 9), null);
  assert.match(whereNow('pinison', at(PINISON_DAY - 1, 9)), /not yet in the Tomb/);
  assert.equal(planOf(SF.pinison, PINISON_DAY, 9).place, 'orchard');
  assert.match(whereNow('aura', at(60, 9)), /^Now: on the Sixth Floor, in the Amphitheatre, training/);
});

test('Fenrir keeps at Aura\'s heels by day and sleeps at the foot of the tree; the twins sleep and eat in it', () => {
  for (const h of [7.5, 9, 12.5, 13.5, 15, 16.5, 17.5]) {
    const L = layout(at(60, h));
    assert.equal(L.fenrir.place, L.aura.place, `with her at ${h}h`);
  }
  const night = layout(at(60, 2));
  assert.equal(night.fenrir.place, 'tree_out');
  assert.equal(night.fenrir.kind, 'sleep');
  for (const id of ['aura', 'mare']) {
    assert.equal(night[id].place, 'tree');
    assert.equal(night[id].kind, 'sleep');
    assert.ok(SIXTH_PLACES.tree.spots[night[id].spot].bed, `${id} in a bed`);
  }
  const lunch = layout(at(60, 11.5));
  assert.equal(lunch.aura.meeting, 'lunch6');
  assert.equal(lunch.aura.kind, 'sit');
  assert.equal(lunch.mare.kind, 'sit');
  assert.equal(lunch.fenrir.place, 'tree_out', 'Fenrir waits outside while they eat');
  // the evening show: Aura and Fenrir at work on the sand, Mare watching
  const show = layout(at(60, 17.5));
  assert.equal(show.aura.place, 'arena');
  assert.equal(show.mare.meeting, 'show');
  assert.equal(show.mare.act, null, 'Mare stands and watches');
  // Mare and Pinison in the orchard together, once she has come
  assert.equal(layout(at(PINISON_DAY + 1, 15)).mare.meeting, 'orchard6');
  assert.notEqual(layout(at(60, 15)).mare.meeting, 'orchard6');
  for (const m of MEETINGS6) assert.ok(m.text && m.who.length >= 2, m.id);
});

test('three more of Aura\'s beasts, this game\'s own: unnamed, drawn in bodies of their own, keeping days of their own', () => {
  const own = SIXTH_FOLK.filter((p) => p.folk === 'aura_beasts');
  assert.deepEqual(own.map((p) => p.id), ['b6_horned', 'b6_boar', 'b6_wolf']);
  for (const p of own) {
    assert.ok(p.beast && !p.follows, p.id);
    assert.match(p.drawn, /this game's own/i);
    assert.match(p.drawn, /not one of the beasts the story names/);
    assert.match(p.record.join(' '), /this game's own/);
    assert.ok(p.unknown.includes('name'));
    assert.ok(!/Quadracile/.test(p.name + p.drawn), 'none of them is passed off as one the story names');
  }
  // the group they belong to is on record, with nothing filled in on a guess
  assert.ok(FOLK.aura_beasts && CANON_DB.aura_beasts.unknown.includes('race'));
  // the horned one in the magical beast's body, the others in the boar's and the wolf's
  assert.equal(SF.b6_horned.beast.look.race, 'magical_beast');
  assert.deepEqual([SF.b6_boar.beast.type, SF.b6_wolf.beast.type], ['boar', 'wolf']);
  // they sleep where they live (the boar and the horned beast in the jungle, the wolf by Fenrir), train on the sand,
  // and are all in the evening show
  const night = layout(at(60, 2));
  assert.deepEqual(['b6_horned', 'b6_boar', 'b6_wolf'].map((id) => [night[id].place, night[id].kind]),
    [['jungle_w', 'sleep'], ['jungle_e', 'sleep'], ['tree_out', 'sleep']]);
  const morning = layout(at(60, 8));
  assert.equal(morning.b6_horned.place, 'arena');
  assert.equal(morning.b6_wolf.place, 'arena');
  const show = layout(at(60, 17.5));
  for (const id of ['b6_horned', 'b6_boar', 'b6_wolf']) assert.equal(show[id].meeting, 'show', id);
  assert.match(whereNow('b6_boar', at(60, 12)), /pool/);
});

// ------------------------------------------------------------------ being taken down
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
  g.S.t = at(PINISON_DAY + 5, 10);
  for (const ev of TIMELINE) g.S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  g.mode = 'explore';
  return g;
}
const serve = (S, rank) => { const N = NZ.naz(S); N.stance = 'servant'; N.rank = rank; N.favor = NZ.RANKS[rank].favor; };
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
function guest(rank) {
  const g = makeGame();
  serve(g.S, rank);
  NZ.guestVisit(g.S, g.S.t);
  g.stoodAt = [Math.floor(g.player.body.pos.x), Math.floor(g.player.body.pos.z)];
  g.enterTomb('guest');
  pick(g, /Continue/);
  return g;
}
const ask = (g) => { g.tomb.use(g.tomb.find('n9_yuri')); pick(g, /Sixth Floor/); };
const person = (g, id) => g.tomb.find('n6_' + id);
const tickAll = (g, sec, dt = 0.1) => { for (let t = 0; t < sec; t += dt) { for (const e of [...g.entities.list]) e.update?.(e, dt); g.S.t += dt * 20; } };

test('the Pleiad on watch takes only a guest the Tomb trusts down to the Sixth Floor', () => {
  const g = guest(SIXTH_RANK - 1);
  ask(g);
  assert.match(g.shown.text, new RegExp(NZ.RANKS[SIXTH_RANK].name));
  assert.ok(!g.shown.opts.some((o) => /down to the Sixth/.test(o.label)));
  const h = guest(SIXTH_RANK);
  ask(h);
  pick(h, /down to the Sixth Floor/);
  assert.equal(h.tomb.stage, 'sixth');
  assert.equal(h.shown.title, 'The Sixth Floor');
  assert.ok(!h.tomb.find('n9_sebas') && !h.tomb.find('door9_0'), 'the Ninth Floor\'s people stay up there');
  assert.ok(h.S.journal.some((j) => /Sixth Floor/.test(j.text || j)));
  // the ring's bearer is taken down whatever their rank
  const r = guest(SIXTH_RANK - 1);
  r.S.player.equip.acc1 = 'ring_aog';
  ask(r);
  pick(r, /down to the Sixth Floor/);
  assert.equal(r.tomb.stage, 'sixth');
});

test('down there: everyone on their spot, a Gate back up or out, and the Ninth Floor as it should be on return', () => {
  const g = guest(SIXTH_RANK), S = g.S;
  ask(g); pick(g, /down to the Sixth Floor/); pick(g, /Continue/);
  assert.deepEqual([g.player.body.pos.x, g.player.body.pos.z].map(Math.floor), [SPOTS.sixthIn.x, SPOTS.sixthIn.z]);
  const L = layout(S.t);
  assert.deepEqual(Object.keys(L).sort(), ['aura', 'b6_boar', 'b6_horned', 'b6_wolf', 'fenrir', 'mare', 'pinison']);
  for (const id of Object.keys(L)) {
    const e = person(g, id), s = SIXTH_PLACES[L[id].place].spots[L[id].spot];
    assert.ok(e, `${id} is on the floor`);
    if (L[id].kind !== 'sleep') assert.deepEqual([e.body.pos.x, e.body.pos.z], [s.x + 0.5, s.z + 0.5], `${id} on their spot`);
  }
  assert.equal(person(g, 'fenrir').tomb.label, 'Look at Fenrir');
  assert.equal(person(g, 'b6_boar').tomb.label, 'Look at The tusked boar');
  // up again, and the household is back on the Ninth Floor
  g.tomb.use(g.tomb.gate);
  pick(g, /Ninth Floor/);
  assert.equal(g.tomb.stage, 'ninth');
  assert.ok(g.tomb.find('n9_yuri') && g.tomb.find('door9_0') && g.tomb.find('bench9'), 'the Ninth Floor\'s people and doors');
  assert.ok(!person(g, 'aura'), 'and the Sixth Floor\'s down there');
  assert.equal(g.tomb.ents.filter((e) => e.tid === 'door9_0').length, 1, 'nothing twice');
  // down once more, and out of the Tomb from the sand
  ask(g); pick(g, /down to the Sixth Floor/); pick(g, /Continue/);
  g.tomb.use(g.tomb.gate);
  pick(g, /Out of the Tomb/);
  assert.ok(!g.tomb, 'out');
  assert.deepEqual([Math.floor(g.player.body.pos.x), Math.floor(g.player.body.pos.z)], g.stoodAt, 'back where you stood');
});

function down() { const g = guest(SIXTH_RANK); ask(g); pick(g, /down to the Sixth Floor/); pick(g, /Continue/); return g; }

test('talking to them: Pinison\'s apple once a day, Mare\'s hill, Aura\'s beasts, Fenrir looked at', () => {
  const g = down(), S = g.S;
  g.tomb.use(person(g, 'pinison'));
  assert.equal(g.shown.title, 'Pinison Pol Perlia');
  pick(g, /apple/);
  assert.equal(CH.invCount(S.inv, APPLE), 1);
  assert.match(g.shown.text, new RegExp(ITEMS[APPLE].name));
  assert.ok(g.shown.opts.find((o) => /apple/.test(o.label)).off, 'one a day');
  pick(g, /Leave/);
  S.t += DAY;
  g.tomb.use(person(g, 'pinison')); pick(g, /apple/);
  assert.equal(CH.invCount(S.inv, APPLE), 2, 'and another tomorrow');
  pick(g, /Leave/);
  // an apple is food
  const hp = S.player.hp = 5;
  g.useItem(APPLE);
  assert.ok(S.player.hp > hp);
  g.tomb.use(person(g, 'mare')); pick(g, /hidden/);
  assert.match(g.shown.text, /hill/); pick(g, /Leave/);
  g.tomb.use(person(g, 'aura')); pick(g, /beasts/);
  assert.match(g.shown.text, /Quadracile/); pick(g, /Leave/);
  const N = NZ.naz(S), f = N.favor;
  g.tomb.use(person(g, 'fenrir'));
  assert.equal(g.shown.title, 'Fenrir');
  assert.ok(g.shown.opts.some((o) => /Watch it/.test(o.label)) && g.shown.opts.some((o) => /Leave it be/.test(o.label)));
  assert.equal(N.favor, f, 'a wolf does not count as being received');
  pick(g, /Leave/);
});

test('Aura shows you round, waiting for you at each stop', () => {
  const g = down(), S = g.S, a = person(g, 'aura');
  S.t = at(PINISON_DAY + 5, 9); g.tomb.sixth.refresh(true);
  g.tomb.use(a); pick(g, /show me the floor/); pick(g, /Continue/);
  assert.ok(a.tour?.length);
  const stops = [];
  for (let i = 0; i < 4000 && a.tour; i++) {
    g.player.body.pos.x = a.body.pos.x + 1.5; g.player.body.pos.z = a.body.pos.z; // you follow her
    const before = a.tour.length;
    tickAll(g, 0.5);
    if (a.tour?.length !== before) stops.push(before);
  }
  assert.ok(!a.tour, 'the round is done');
  assert.equal(stops.length, 5, 'every stop');
  assert.ok(S.journal.some((j) => /Aura Bella Fiora showed you round/.test(j.text || j)));
  assert.ok(a.body.pos.y >= BASE + 0.9 && a.body.pos.y < BASE + 1.7, 'on the ground, not through it');
});

test('they walk to their places, and the floor closes to guests at ten', () => {
  const g = down(), S = g.S;
  S.t = at(PINISON_DAY + 5, 10.99); g.tomb.sixth.refresh(true); // just before lunch in the tree
  const m = person(g, 'mare');
  const from = { x: m.body.pos.x, z: m.body.pos.z };
  for (let i = 0; i < 800 && (S.t < at(PINISON_DAY + 5, 11.01) || m.path); i++) {
    g.player.body.pos.x = m.body.pos.x + 2; g.player.body.pos.z = m.body.pos.z;
    tickAll(g, 0.5);
  }
  assert.ok(Math.hypot(m.body.pos.x - from.x, m.body.pos.z - from.z) > 5, 'Mare has gone somewhere');
  assert.equal(m.at.place, 'tree', 'home to the tree');
  assert.equal(m.state, 'sit', 'and sat down to lunch');
  S.t = at(PINISON_DAY + 5, 22.1); g.tomb.check();
  assert.match(g.shown.title, /Aura|Mare/);
  pick(g, /Gate/);
  assert.ok(!g.tomb);
});
