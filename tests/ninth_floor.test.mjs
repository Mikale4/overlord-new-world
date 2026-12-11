// The Ninth Floor of the Great Tomb (world/tomb.js paintNinth, data/ninth_folk.js, game/ninth.js): a floor you can
// walk, and its household on it keeping their days: everyone is somewhere they can stand, sit or sleep, every way
// between rooms is clear, they keep to their duties and their gatherings, they are away when the story sends them
// away, they walk where they are going, and you can be let in as a guest, talk to them, and pay for misbehaving.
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
const { NINTH_PLACES, NINTH_DOORS, SPOTS, TOMB } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
const NF9 = await import('../js/data/ninth_folk.js');
const { NINTH_FOLK, NF, MEETINGS, layout, planOf, maidOfDay, whereNow } = NF9;
const { CANON_DB } = await import('../js/data/canon_db.js');
const { FOLK } = await import('../js/data/nazarick_folk.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { NEAR, DRINK } = await import('../js/game/ninth.js');

const HOUR = 3600, DAY = 86400, BASE = TOMB.base, GX = 158;
const tomb = new World({}, cityGenerator('nazarick', {}));
const at = (d, h) => d * DAY + h * HOUR;

// ------------------------------------------------------------------ the floor
const clear = (x, z) => !tomb.isSolid(x, BASE + 1, z) && !tomb.isSolid(x, BASE + 2, z) && tomb.isSolid(x, BASE, z) && tomb.getBlock(x, BASE, z) !== B.WATER;
const standOK = (s) => (s.act === 'sit' ? tomb.getBlock(s.x, BASE + 1, s.z) === B.CHAIR && tomb.isSolid(s.x, BASE, s.z) : clear(s.x, s.z));
// every point along a straight walk from a to b (with a body's width either side) is clear floor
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

test('every place and spot on the Ninth Floor can be reached from the gallery, and stood, sat or slept in', () => {
  for (const [id, P] of Object.entries(NINTH_PLACES)) {
    for (const [i, s] of P.spots.entries()) {
      assert.ok(standOK(s), `${id} spot ${i} (${s.x},${s.z}) is ${s.act === 'sit' ? 'a chair' : 'clear floor'}`);
      if (s.act === 'sleep') assert.equal(tomb.getBlock(s.bed.x, BASE + 1, s.bed.z), B.BED, `${id} spot ${i} has a bed beside it`);
      const pts = [{ x: GX, z: P.via[0]?.z ?? P.at.z }, ...P.via, P.at, ...(s.via || []), s];
      for (let k = 1; k < pts.length; k++) assert.equal(lineClear(pts[k - 1], pts[k]), null, `${id} spot ${i}: the way ${JSON.stringify(pts[k - 1])} to ${JSON.stringify(pts[k])}`);
    }
  }
  for (let z = 13; z <= 120; z++) assert.ok(clear(GX, z), `the gallery at ${z}`);
  // the station opens onto the gallery: from it you can walk to every room
  for (const [id, P] of Object.entries(NINTH_PLACES)) assert.equal(lineClear(NINTH_PLACES.station.at, { x: GX, z: P.via[0]?.z ?? P.at.z }), null, `station to ${id}`);
  // the doors stay shut: solid wood in the wall, the gallery clear in front of each
  for (const d of NINTH_DOORS) { assert.ok(tomb.isSolid(d.x - 1, BASE + 1, d.z), `door at ${d.z}`); assert.ok(clear(d.x, d.z)); }
  // and the arch at the station is sealed: nobody walks up to the Tenth Floor from here
  assert.ok(tomb.isSolid(GX, BASE + 1, 4) && tomb.isSolid(GX, BASE + 2, 4));
  assert.ok(clear(SPOTS.ninthIn.x, SPOTS.ninthIn.z) && tomb.getBlock(SPOTS.ninthRing.x, BASE, SPOTS.ninthRing.z) === B.OBSIDIAN);
});

// ------------------------------------------------------------------ who they are
test('each of them has a record, a look of this game\'s own, and something to say', () => {
  for (const p of NINTH_FOLK) {
    assert.ok(FOLK[p.folk] && CANON_DB[p.folk], `${p.id} is one of the Tomb's people`);
    assert.ok(p.drawn && p.lines.first && p.lines.again && p.lines.ring && p.duty, p.id);
    assert.ok(Array.isArray(p.unknown), p.id);
    for (const [a, b, place] of p.day) for (const pl of [place].flat()) assert.ok(NINTH_PLACES[pl] && a < b, `${p.id}: ${pl}`);
  }
  // the races the figures are drawn with agree with the record where the record gives one
  const RACE = { Dragonoid: 'dragonoid', Dullahan: 'dullahan', Automaton: 'automaton', Slime: 'slime', Arachnoid: 'insectoid' };
  for (const p of NINTH_FOLK) { const r = CANON_DB[p.folk].race; if (RACE[r]) assert.equal(p.figure, RACE[r], p.id); }
  assert.ok(NF.pestonya.unknown.includes('race') && NF.pestonya.look.headShape === 'dog', 'Pestonya: a dog\'s head, race not established');
  assert.equal(CANON_DB.sous_chef.race, 'Myconid');
  assert.equal(NF.sous_chef.look.headShape, 'mushroom');
  assert.ok(NF.head_chef.unknown.includes('race') && NF.head_chef.look.helm === 'cowl', 'the Head Chef\'s face is kept hidden, its race unknown');
  // nobody looks like anybody else
  const looks = NINTH_FOLK.map((p) => JSON.stringify([p.figure, p.look]));
  assert.equal(new Set(looks).size, looks.length);
});

test('their days: every hour finds everyone present somewhere, two to a spot only when a room is full', () => {
  for (const d of [3, 20, 58, 60, 200]) for (let q = 0; q < 96; q++) {
    const L = layout(at(d, q / 4)), seen = new Map();
    for (const [id, w] of Object.entries(L)) {
      const s = NINTH_PLACES[w.place].spots[w.spot];
      assert.ok(s, `${id} at ${w.place}#${w.spot}`);
      assert.equal(w.kind === 'stand' ? !['sit', 'sleep'].includes(s.act) : s.act === w.kind, true, `${id}: ${w.kind} at a ${s.act || 'stand'} spot`);
      const k = w.place + ':' + w.spot;
      assert.ok(!seen.has(k), `day ${d} ${q / 4}h: ${id} and ${seen.get(k)} on one spot`);
      seen.set(k, id);
    }
  }
});

test('they are away when the story sends them away, and Tuare only comes after the capital', () => {
  assert.equal(planOf(NF.sebas, 20, 9), null, 'Sebas is in the Royal Capital');
  assert.equal(planOf(NF.solution, 30, 9), null, 'and Solution with him');
  assert.ok(planOf(NF.sebas, 60, 9) && planOf(NF.solution, 60, 9), 'both home after the riot');
  assert.equal(planOf(NF.entoma, 58, 9), null, 'Entoma is in the capital the night the demons come');
  assert.equal(planOf(NF.tuare, 40, 9), null);
  assert.ok(planOf(NF.tuare, 60, 9));
  assert.match(whereNow('sebas', at(20, 9)), /^Away: in the Royal Capital/);
  assert.match(whereNow('pestonya', at(20, 15)), /^Now: on the Ninth Floor, in the maids' hall, at her desk/);
  // the timeline agrees: the capital's night of demons is when they come back
  const riot = TIMELINE.find((e) => e.id === 'capital_riot');
  assert.equal(Math.floor(riot.t / DAY), NF.sebas.away.find((a) => /Royal Capital/.test(a[2]))[1]);
  assert.equal(planOf(NF.sebas, 10, 9), null, 'before the capital, two days on the roads with Shalltear and Solution');
  assert.match(whereNow('solution', at(11, 9)), /^Away: out on the roads with Shalltear and Sebas/);
});

test('duties: the watch at the station, the maid of the day at the master\'s door, the Head Chef in his kitchen', () => {
  for (let h = 8; h < 20; h += 0.5) {
    const L = layout(at(5, h));
    assert.ok(['yuri', 'cz', 'solution', 'entoma'].some((id) => L[id]?.place === 'station'), `one of the Pleiades on watch at ${h}h`);
    assert.equal(L[maidOfDay(5)].place, 'master', `today's maid at the master's door at ${h}h`);
  }
  assert.notEqual(maidOfDay(5), maidOfDay(6), 'the maids take turns');
  assert.equal(layout(at(5, 3)).head_chef.place, 'kitchen');
  assert.equal(layout(at(5, 3)).cixous.kind, 'sleep', 'the maids sleep at night');
  assert.equal(layout(at(5, 3)).pestonya.kind, 'sit');
});

test('gatherings: everyone in one is in the same place, and the lunch is eaten sitting down', () => {
  for (const m of MEETINGS) {
    const d = 60, L = layout(at(d, (m.from + m.to) / 2)), here = m.who.filter((id) => L[id]?.meeting === m.id);
    assert.ok(here.length >= 2, m.id);
    for (const id of here) assert.equal(L[id].place, m.place, `${id} at ${m.id}`);
  }
  const L = layout(at(60, 12.5));
  assert.equal(L.pestonya.kind, 'sit');
  assert.equal(L.sous_chef.kind, 'stand', 'the one serving stays on his feet');
});

// ------------------------------------------------------------------ being let in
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
  const S = g.S;
  S.t = at(60, 10);
  for (const ev of TIMELINE) S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  g.mode = 'explore';
  return g;
}
const serve = (S, rank) => { const N = NZ.naz(S); N.stance = 'servant'; N.rank = rank; N.favor = NZ.RANKS[rank].favor; };
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
const lupus = { id: 'lupusregina', name: 'Lupusregina Beta', role: 'maid' };
const askLupus = (g) => {
  const d = buildDialogue(g, 'npc', { npc: { ...lupus, ...g.S.npcs.lupusregina }, ent: null });
  return d;
};

test('who is let in as a guest: an Agent or higher who serves, or the Ring\'s bearer; by day; once a day', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  assert.match(NZ.guestWhy(S, S.t), /Agent or higher/);
  serve(S, 1);
  assert.match(NZ.guestWhy(S, S.t), /Agent or higher/, 'an Informant is not');
  serve(S, 2);
  assert.equal(NZ.guestWhy(S, S.t), null);
  assert.match(NZ.guestWhy(S, at(60, 21)), /by day/);
  NZ.guestVisit(S, S.t);
  assert.match(NZ.guestWhy(S, S.t), /once today/);
  assert.equal(NZ.guestWhy(S, at(61, 10)), null, 'the next day, again');
  N.visitBan = 66;
  assert.match(NZ.guestWhy(S, at(63, 10)), /master's door/);
  // the Ring of Ainz Ooal Gown opens the Tomb to anyone
  const h = makeGame();
  h.S.player.equip.acc1 = 'ring_aog';
  assert.equal(NZ.guestWhy(h.S, h.S.t), null);
});

function guest(rank = 2) {
  const g = makeGame();
  serve(g.S, rank);
  NZ.guestVisit(g.S, g.S.t);
  g.stoodAt = [Math.floor(g.player.body.pos.x), Math.floor(g.player.body.pos.z)];
  g.enterTomb('guest');
  return g;
}
const person = (g, id) => g.tomb.find('n9_' + id);
const tickAll = (g, sec, dt = 0.1) => { for (let t = 0; t < sec; t += dt) { for (const e of [...g.entities.list]) e.update?.(e, dt); g.S.t += dt * 20; } };

test('let in: the Ninth Floor with its household on it, and a Gate home over the gold ring', () => {
  const g = guest(), S = g.S;
  assert.equal(g.tomb.why, 'guest');
  assert.equal(g.tomb.stage, 'ninth');
  assert.equal(g.shown.title, 'The Ninth Floor');
  assert.match(g.shown.text, /on watch at the station/, 'one of the Pleiades on watch sees you come in');
  const L = layout(S.t);
  for (const id of Object.keys(L)) {
    const e = person(g, id), s = NINTH_PLACES[L[id].place].spots[L[id].spot];
    assert.ok(e, `${id} is on the floor`);
    if (L[id].kind !== 'sleep') assert.deepEqual([e.body.pos.x, e.body.pos.z], [s.x + 0.5, s.z + 0.5], `${id} on their spot`);
  }
  assert.ok(!person(g, 'narberal') && !person(g, 'lupusregina'), 'those posted elsewhere are not here');
  assert.ok(g.tomb.gate, 'the Gate home');
  assert.ok(S.journal.some((j) => /Ninth Floor/.test(j.text || j)), 'remembered in the journal');
  g.tomb.use(g.tomb.gate);
  assert.ok(!g.tomb && !g.city, 'and out again');
  assert.deepEqual([Math.floor(g.player.body.pos.x), Math.floor(g.player.body.pos.z)], g.stoodAt, 'back where you stood');
});

test('Lupusregina opens the Gate for those the Tomb trusts enough', () => {
  const g = makeGame();
  let d = askLupus(g);
  assert.ok(!d.opts?.some((o) => /see inside the Tomb/.test(o.label)), 'not asked by strangers');
  serve(g.S, 1);
  d = askLupus(g);
  const ask = d.opts.find((o) => /see inside the Tomb/.test(o.label));
  assert.ok(ask);
  assert.match(ask.fn().text, /Agent or higher/);
  serve(g.S, 2);
  const r = askLupus(g).opts.find((o) => /see inside the Tomb/.test(o.label)).fn();
  r.opts.find((o) => /Step through/.test(o.label)).fn();
  assert.equal(g.tomb?.why, 'guest');
});

test('they walk where their day takes them, every step, and are simply there when you are far away', () => {
  const g = guest(), S = g.S;
  S.t = at(60, 7.99); // just before eight: the maids are about to leave the rota for their rooms
  g.tomb.ninth.refresh(true);
  const e = person(g, 'foire');
  g.player.body.pos.x = e.body.pos.x + 2; g.player.body.pos.z = e.body.pos.z; // you are standing right by her
  const from = { x: e.body.pos.x, z: e.body.pos.z };
  tickAll(g, 2);
  assert.ok(e.path?.length || e.state === 'walk', 'she sets off');
  const want = () => g.tomb.ninth.lay.foire, spot = () => NINTH_PLACES[want().place].spots[want().spot];
  for (let i = 0; i < 400 && (e.path || Math.hypot(e.body.pos.x - spot().x - 0.5, e.body.pos.z - spot().z - 0.5) > 0.4); i++) {
    g.player.body.pos.x = e.body.pos.x + 2; g.player.body.pos.z = e.body.pos.z; // and you walk alongside her
    tickAll(g, 0.5);
  }
  assert.ok(Math.hypot(e.body.pos.x - from.x, e.body.pos.z - from.z) > 5, 'she has gone somewhere');
  assert.ok(!e.path, `she got where she was going (${want().place})`);
  assert.ok(e.body.pos.y >= BASE + 0.9 && e.body.pos.y < BASE + 1.7, 'on the floor, not through it');
  // far away, nobody walks: they are where they should be at once
  g.player.body.pos.x = 30; g.player.body.pos.z = 30;
  S.t = at(60, 12.2);
  tickAll(g, 0.3);
  const L = layout(S.t), s = NINTH_PLACES[L.pestonya.place].spots[L.pestonya.spot];
  assert.equal(L.pestonya.place, 'dining');
  assert.deepEqual([person(g, 'pestonya').body.pos.x, person(g, 'pestonya').body.pos.z], [s.x + 0.5, s.z + 0.5]);
  assert.equal(person(g, 'pestonya').state, 'sit', 'and sitting down to lunch');
  assert.ok(NEAR > 20);
});

test('they bow to their betters in passing, and you see their gatherings when you are there', () => {
  const g = guest(), S = g.S, n9 = g.tomb.ninth;
  // a maid and Sebas meet in the gallery
  const a = person(g, 'increa'), b = person(g, 'sebas');
  a.body.pos = { x: GX + 0.5, y: BASE + 1, z: 60.5 }; b.body.pos = { x: GX + 0.5, y: BASE + 1, z: 61.8 };
  a.path = [{ x: GX + 0.5, z: 80.5 }]; b.path = [{ x: GX + 0.5, z: 40.5 }]; a.state = b.state = 'walk';
  g.player.body.pos = { x: GX + 2.5, y: BASE + 1, z: 62.5 };
  n9.greetings(g.player.body.pos);
  assert.ok(a.pause > 0 && a.model.userData.act?.type === 'bow', 'the maid stops and bows');
  assert.ok(!(b.pause > 0), 'Sebas does not bow to her');
  assert.ok(g.toasts.some((t) => /Increment stops and bows to Sebas/.test(t)));
  // the briefing at the station, seen from close by
  S.t = at(61, 6.3); n9.refresh(true); g.toasts = [];
  g.placePlayer({ x: 158, y: BASE + 1, z: 12 });
  n9.check();
  assert.ok(g.toasts.some((t) => /goes through the day with the Pleiades/.test(t)));
});

test('talking to them: who they are and what they are doing, the favour of being received, their day and record', () => {
  const g = guest(), S = g.S, N = NZ.naz(S), f0 = N.favor;
  g.tomb.use(person(g, 'pestonya'));
  assert.equal(g.shown.title, 'Pestonya Shortcake Wanko');
  assert.match(g.shown.text, /Pestonya Shortcake Wanko is .*\n\n"Oh! A guest/);
  assert.equal(N.favor, f0 + 2, 'received by her: a little favour with the Tomb');
  assert.ok(person(g, 'pestonya').talking, 'she stops to talk');
  pick(g, /work/);
  assert.match(g.shown.text, /day on the floor:\n12:00 am to /);
  pick(g, /record/);
  assert.match(g.shown.text, /Race: not established/);
  assert.match(g.shown.text, /this game draws them/);
  pick(g, /Ask a favour/);
  assert.match(g.shown.text, /whole|healed/i);
  pick(g, /Leave/);
  assert.ok(!person(g, 'pestonya').talking);
  g.tomb.use(person(g, 'pestonya'));
  assert.equal(N.favor, f0 + 2, 'only the first time');
  assert.match(g.shown.text, /peaky/);
  assert.ok(N.folkMet.includes('pestonya'));
});

test('a drink at the bar, Sebas\'s round of the floor, and Tuare\'s story', () => {
  const g = guest(), S = g.S;
  S.t = at(60, 15); g.tomb.ninth.refresh(true);
  S.coin = 100; for (const c of g.partyChars()) c.sp = 0;
  g.tomb.use(person(g, 'sous_chef'));
  pick(g, /Buy a drink/);
  assert.equal(S.coin, 100 - DRINK);
  assert.ok(g.partyChars().every((c) => c.sp > 0));
  // Sebas, when he is not at the master's door
  S.t = at(60, 18.5); g.tomb.ninth.refresh(true);
  g.tomb.use(person(g, 'sebas'));
  pick(g, /show me the floor/);
  const sb = person(g, 'sebas');
  assert.equal(sb.tour[0][0], 'dining');
  g.player.body.pos = { ...sb.body.pos };
  for (let i = 0; i < 4000 && sb.tour; i++) { g.player.body.pos.x = sb.body.pos.x + 1; g.player.body.pos.z = sb.body.pos.z; for (const e of [...g.entities.list]) e.update?.(e, 0.1); }
  assert.equal(sb.tour, null, 'he takes you round every room and back');
  assert.ok(g.toasts.some((t) => /great bath/.test(t)) && g.toasts.some((t) => /maids' hall/.test(t)));
  g.tomb.use(person(g, 'tuare'));
  pick(g, /How did you come/);
  assert.match(g.shown.text, /Lord Sebas found me/);
});

test('the doors: the members\' rooms are shut and empty, every one, on any day; and pushing past to the master costs you', () => {
  const g = guest(), S = g.S, N = NZ.naz(S);
  const t0 = S.t;
  for (const t of [t0 + 200 * 86400, t0]) {
    S.t = t;
    for (const id of ['door9_0', 'door9_10', 'door9_20']) {
      g.tomb.use(g.tomb.find(id));
      assert.match(g.shown.text, /Nobody answers/);
      assert.doesNotMatch(g.shown.text, /light under|come home/);
    }
  }
  const f0 = N.favor;
  const master = g.tomb.ents.find((e) => e.door9?.kind === 'master');
  g.tomb.use(master);
  assert.match(g.shown.text, /not receiving/);
  pick(g, /Push past/);
  assert.equal(N.favor, Math.max(0, f0 - 15));
  assert.equal(N.visitBan, 60 + 7);
  assert.equal(g.shown.title, 'Shown out');
  pick(g, /Gate/);
  assert.ok(!g.tomb);
  assert.match(NZ.guestWhy(S, at(62, 10)), /master's door/);
});

test('the bench: an hour goes by, and the floor moves on; the floor closes to guests at night', () => {
  const g = guest(), S = g.S, t0 = S.t;
  g.tomb.use(g.tomb.find('bench9'));
  pick(g, /Wait an hour/);
  assert.ok(S.t >= t0 + HOUR);
  const L = layout(S.t);
  for (const id of Object.keys(L)) { const s = NINTH_PLACES[L[id].place].spots[L[id].spot]; if (L[id].kind !== 'sleep') assert.deepEqual([person(g, id).body.pos.x, person(g, id).body.pos.z], [s.x + 0.5, s.z + 0.5], id); }
  S.t = at(60, 22.1);
  g.tomb.check();
  assert.match(g.shown.text, /see you out/);
  pick(g, /Gate/);
  assert.ok(!g.tomb);
});
