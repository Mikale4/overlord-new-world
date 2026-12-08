// The watch on the Great Tomb of Nazarick (rpg/nazarick.js WATCH, game/scenes.js nazarickWatch): coming close again
// after being warned off is met by the Tomb's guards in a fight, not by a sudden death. Losing gets you taken inside
// and brought before its master (or, once you have refused him, your memory of it taken); winning makes him curious,
// and the next watch worse; running gets you away. Only the Tomb's enemies are killed.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const NZ = await import('../js/rpg/nazarick.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { Scenes } = await import('../js/game/scenes.js');
const { PLACES } = await import('../js/world/geo.js');
const { TIMELINE } = await import('../js/sim/director.js');
const { MONSTERS } = await import('../js/data/monsters.js');
const { PRESETS } = await import('../js/render/models.js');
const CH = await import('../js/rpg/character.js');
const { SPOTS, BANNER_COUNT } = await import('../js/world/tomb.js');
const { B } = await import('../js/data/blocks.js');
const { Entities } = await import('../js/game/entities.js');
const { cocytusOnSnow } = await import('../js/data/named_days.js');
const { hourOf } = await import('../js/sim/time.js');

const HOUR = 3600, DAY = 86400;
const world = new World({});
const T = PLACES.nazarick;

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: T.x + 20.5, y: 40, z: T.z + 0.5 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false, openScene: (s) => { g.shown = s; }, closeScene: () => { g.shown = null; }, showDeath: (w) => { g.deathBy = w; } }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.scenes = new Scenes(g);
  // the fight itself is fought elsewhere (combat tests): here, note what was started and end it by hand
  g.startBattle = (o) => { g.fought = o; g.mode = 'battle'; };
  const S = g.S;
  S.t = 40 * DAY + 2 * HOUR;
  for (const ev of TIMELINE) S.arcsDone[ev.id] = ev.t; // nothing of the story fires while we test
  S.flags['nazarick.seen'] = S.t - DAY; // you have seen the tomb from afar before
  g.mode = 'explore';
  g.placePlayer({ x: T.x + 20, z: T.z }, 0);
  return g;
}
const pick = (g, re) => {
  const o = g.shown?.opts.find((x) => re.test(x.label));
  assert.ok(o, `an option ${re} in "${g.shown?.title}": ${g.shown?.opts.map((x) => x.label).join(' / ')}`);
  o.fn();
};
// the battle ends as given: what game.endBattle does with it (onEnd, then defeat() on a loss)
function endFight(g, state) {
  const o = g.fought; g.fought = null; g.mode = 'explore';
  const battle = { state, meta: o.meta, units: o.enemies.map((u) => ({ ...u, alive: true })) };
  if (state === 'defeat') for (const c of g.partyChars()) c.hp = 1;
  o.onEnd({ state }, battle);
  if (state === 'defeat') g.defeat(battle);
}
const fromTomb = (g) => Math.hypot(g.player.body.pos.x - T.x, g.player.body.pos.z - T.z);
const warned = (g) => { g.S.flags['nazarick.warned'] = g.S.t - 2 * HOUR; };
// Can you walk from a to b on this map, a block at a time, stepping up or down one block at most?
function walkable(w, a, b) {
  const start = [Math.floor(a.x), a.y, Math.floor(a.z)], gx = Math.floor(b.x), gz = Math.floor(b.z);
  const seen = new Set([start.join()]), q = [start];
  while (q.length) {
    const [x, y, z] = q.shift();
    if (x === gx && z === gz) return true;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) {
      const nx = x + dx, ny = y + dy, nz = z + dz;
      if (!w.standable(nx, ny, nz) || (dy === 1 && w.isSolid(x, y + 2, z))) continue;
      const k = [nx, ny, nz].join();
      if (!seen.has(k)) { seen.add(k); q.push([nx, ny, nz]); }
      break;
    }
  }
  return false;
}
// walk somewhere in the Tomb (the walk itself is checked with walkable), and see what happens there
// (through the doors of the Throne Room the first time, the cutscene (game/thronescene.js) plays to its end first)
const walkTo = (g, at) => { g.placePlayer(at); g.tombPeriodic(); g.lastCine = g.cine || g.lastCine; for (let n = 0; g.cine && n < 2000; n++) g.cine.update(0.25); };

test('the Tomb\'s guards are real units with their own looks, at their canon levels', () => {
  assert.ok(PRESETS[MONSTERS.death_knight.model], 'Albedo\'s Death Knights have bodies of their own');
  for (const mid of ['eight_edge', 'narberal', 'lupusregina', 'vampire_bride', 'albedo']) {
    assert.ok(MONSTERS[mid]?.unique, mid);
    assert.ok(PRESETS[MONSTERS[mid].model], `${mid} has a body of its own`);
  }
  assert.deepEqual(NZ.WATCH.map((w) => w.units[0][0]), ['eight_edge', 'narberal', 'shalltear', 'albedo']);
  assert.equal(MONSTERS.albedo.lvl, 100);
  assert.equal(MONSTERS.albedo.model, 'albedo_armor', 'in Hermes Trismegistus, her black armour');
  assert.equal(MONSTERS.narberal.lvl, 63);
  assert.equal(MONSTERS.eight_edge.lvl, 48);
});

test('warned off and back again: the watch comes up out of the grass, and it is a fight, not a sudden death', () => {
  const g = makeGame(), S = g.S;
  warned(g);
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown?.title, 'The watch on the Tomb');
  assert.match(g.shown.text, /eight of them/);
  assert.ok(!S.dead && g.mode !== 'dead');
  const fight = g.shown.opts.find((o) => o.label === 'Fight');
  assert.ok(fight.threat, 'how dangerous they are is shown');
  pick(g, /^Fight$/);
  const o = g.fought;
  assert.deepEqual(o.enemies.map((u) => u.mid), ['eight_edge', 'shadow_demon', 'shadow_demon']);
  assert.equal(o.canFlee, true);
  assert.ok(o.fleeBonus > 0, 'they would rather see you go than chase you');
  assert.equal(o.meta.lethal, false);
  // not before an hour has passed since the warning
  const h = makeGame(); h.S.flags['nazarick.warned'] = h.S.t - 10 * 60;
  h.scenes.nazarickApproach(20);
  assert.equal(h.shown, undefined);
});

test('beaten by the watch: taken inside alive, and brought before Ainz Ooal Gown', () => {
  const g = makeGame(), S = g.S;
  warned(g);
  g.scenes.nazarickApproach(20);
  pick(g, /^Fight$/);
  endFight(g, 'defeat');
  assert.ok(!S.dead && g.mode !== 'dead', 'not killed');
  assert.equal(g.shown.title, 'Taken');
  assert.ok(S.player.hp >= Math.round(CH.derived(S.player).maxHp * 0.4) - 1, 'patched up enough to stand');
  // inside the Tomb, on its own map: a cell of the Ice Prison, Lupusregina outside the bars
  assert.ok(g.city?.tomb && g.tomb?.why === 'captive', 'carried inside, onto the Tomb\'s own map');
  assert.match(g.placeName(), /Ice Prison/);
  assert.ok(g.tomb.find('lupus'), 'Lupusregina at the bars');
  assert.equal(!!g.tomb.find('cocytus5'), cocytusOnSnow(S.t, S.arcsDone), 'Cocytus out on the snow, if his day has him there (data/named_days.js)');
  assert.ok(!walkable(g.world, SPOTS.cell, SPOTS.outside), 'locked in');
  pick(g, /Continue/);
  assert.equal(g.mode, 'explore', 'on your feet in the cell');
  assert.equal(g.save('1'), false, 'nothing is saved inside the Tomb');
  g.tomb.use(g.tomb.find('lupus'));
  pick(g, /Follow her/);
  for (const b of SPOTS.bars) assert.equal(g.world.getBlock(b.x, b.y, b.z), 0, 'the bars swing open');
  assert.ok(walkable(g.world, SPOTS.cell, SPOTS.gateUp), 'out of the cell and across the Glacier to the arch, on foot');
  assert.ok(g.tomb.find('lupus').path?.length, 'she leads the way');
  walkTo(g, SPOTS.gateUp); // into the dark of the arch
  assert.equal(g.shown.title, 'Up out of the dark');
  assert.match(g.placeName(), /Hall of Statues/);
  pick(g, /Continue/);
  assert.ok(walkable(g.world, SPOTS.hallIn, SPOTS.footOfDais), 'up the hall, through the doors and up the carpet, on foot');
  for (const id of ['ainz', 'albedo', 'cocytus', 'demiurge', 'aura', 'mare', 'shalltear']) assert.ok(g.tomb.find(id), `${id} is in the Throne Room`);
  walkTo(g, { x: 96, y: SPOTS.footOfDais.y, z: 66 });
  assert.equal(g.shown, null, 'nothing yet outside the doors');
  walkTo(g, SPOTS.footOfDais);
  assert.equal(g.shown.title, 'The Throne Room');
  assert.match(g.placeName(), /Throne Room/);
  pick(g, /Nothing/);
  assert.equal(NZ.naz(S).stance, 'neutral');
  assert.ok(g.tomb.gate, 'a Gate opens behind you');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('demiurge'));
  assert.match(g.shown.text, /spectacles/, 'the Guardians will speak to you now');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.gate);
  assert.ok(!g.tomb && !g.city, 'out of the Tomb, back on the borderlands\' map');
  assert.equal(g.shown.title, 'Out');
  assert.ok(fromTomb(g) > 40, 'sent out of the Tomb\'s reach');
  pick(g, /Continue/);
  assert.equal(g.mode, 'explore');
  assert.ok(g.save('1'), 'and the game can be saved again');
});

test('the Fourth Floor: an arch at the north end of the Glacier, the Underground Lake, Gargantua in the water, and back', () => {
  const g = makeGame(), S = g.S;
  g.enterTomb('captive');
  pick(g, /Continue/);
  assert.equal(g.tomb.find('gate_lake'), undefined, 'not while you are locked in');
  g.tomb.use(g.tomb.find('lupus'));
  pick(g, /Follow her/);
  assert.ok(g.tomb.find('gate_lake'), 'with the bars open, the dark stands in the other arch too');
  assert.ok(walkable(g.world, SPOTS.cell, SPOTS.gateLake), 'out of the cell and across the snow to it, on foot');
  walkTo(g, SPOTS.gateLake);
  assert.equal(g.tomb.stage, 'lake');
  assert.equal(g.shown.title, 'The Fourth Floor');
  assert.match(g.placeName(), /Underground Lake \(Fourth Floor\)/);
  assert.match(S.journal.at(-1).text || S.journal.at(-1), /Gargantua/);
  pick(g, /Continue/);
  assert.ok(g.tomb.find('gargantua_body'), 'Gargantua stands in the lake');
  assert.ok(g.world.getBlock(Math.floor(SPOTS.gargantua.x), SPOTS.gargantua.y, Math.floor(SPOTS.gargantua.z)) === 0 || g.world.getBlock(Math.floor(SPOTS.gargantua.x), SPOTS.gargantua.y, Math.floor(SPOTS.gargantua.z)) === B.WATER, 'on the lake bed, in the water');
  assert.ok(walkable(g.world, SPOTS.lakeIn, SPOTS.lakeShore), 'from the arch down to the shore');
  g.placePlayer(SPOTS.lakeShore, 0);
  const t = Entities.prototype.nearestTalkable.call({ list: g.entities.list }, g.player.body.pos, 0); // facing south, over the water
  assert.equal(t?.tomb?.label, 'Look at Gargantua', 'he is spoken to from the shore');
  g.tomb.use(t);
  assert.match(g.shown.text, /thirty metres/);
  assert.match(g.shown.text, /does not think/);
  pick(g, /Continue/);
  assert.equal(g.save('1'), false, 'still nothing is saved inside the Tomb');
  // and back up through the arch behind you, to Lupusregina, who is still waiting
  walkTo(g, SPOTS.lakeGate);
  assert.equal(g.tomb.stage, 'escort');
  assert.match(g.placeName(), /Glacier/);
  assert.ok(g.tomb.find('lupus'), 'she waited');
  walkTo(g, SPOTS.gateLake);
  assert.equal(g.tomb.stage, 'lake', 'you can go down again');
  assert.equal(g.shown, null, 'without the whole speech the second time');
  walkTo(g, SPOTS.lakeGate);
  walkTo(g, SPOTS.gateUp);
  assert.equal(g.shown.title, 'Up out of the dark', 'and on up to the Throne Room as before');
});

test('the Throne Room: Victim and Pandora\'s Actor stand with the other Guardians', () => {
  const g = makeGame();
  g.enterTomb('summons');
  pick(g, /Continue/);
  for (const id of ['victim', 'pandora']) assert.ok(g.tomb.find(id), `${id} is there`);
  assert.ok(PRESETS.victim && PRESETS.pandora && PRESETS.gargantua, 'each in a body of its own');
  g.tomb.use(g.tomb.find('pandora'));
  assert.match(g.shown.text, /bows/, 'before the master has spoken, they keep quiet');
  pick(g, /Continue/);
  walkTo(g, SPOTS.footOfDais);
  // seen as you come up the carpet the first time (the cutscene), and told in words after it
  assert.match(g.lastCine.shots.find((s) => s.name === 'left').text, /unborn child/);
  assert.match(g.lastCine.shots.find((s) => s.name === 'right').text, /smooth egg/);
  assert.match(g.tomb.throneRoom(), /unborn child/);
  assert.match(g.tomb.throneRoom(), /smooth egg/);
  pick(g, /Nothing/);
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('victim'));
  assert.match(g.shown.text, /Eighth Floor/);
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('pandora'));
  assert.match(g.shown.text, /Guardian of the Treasury/);
  assert.match(g.shown.text, /Wenn es meines Gottes Wille/);
});

test('sent for: a Gate opens where you stand, and brings you out in the hall before the Throne Room', () => {
  const g = makeGame(), S = g.S;
  S.flags['nazarick.audience'] = S.t - DAY; S.flags['nazarick.warned'] = S.t - DAY;
  const C = PLACES.carne;
  g.placePlayer({ x: C.x + 40, z: C.z + 10 }, 0);
  const was = { ...g.player.body.pos };
  g.scenes.nazarickSummons();
  assert.equal(g.shown.title, 'A Gate opens');
  pick(g, /Go with her/);
  assert.ok(g.tomb?.why === 'summons' && g.city?.tomb);
  assert.match(g.placeName(), /Hall of Statues/);
  assert.ok(g.tomb.find('lupus').path?.length, 'Lupusregina leads you to the doors');
  assert.ok(walkable(g.world, SPOTS.summoned, SPOTS.footOfDais));
  pick(g, /Continue/);
  walkTo(g, SPOTS.footOfDais);
  assert.equal(g.shown.title, 'The Throne Room');
  pick(g, /serve you/);
  assert.equal(NZ.naz(S).stance, 'servant');
  pick(g, /Continue/);
  walkTo(g, { x: 96, y: 28, z: 24 }); // up the steps toward the throne, after it
  assert.equal(g.shown.title, 'Albedo', 'Albedo stops you');
  assert.ok(g.player.body.pos.z > 30, 'and you step back down');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.gate);
  assert.ok(!g.tomb && !g.city);
  assert.ok(Math.hypot(g.player.body.pos.x - was.x, g.player.body.pos.z - was.z) < 2, 'back where you were');
  assert.equal(g.shown.title, 'Back');
});

// sent for, out of the Gate in the hall, to the doors of the Throne Room (not yet through them)
function toTheDoors(before) {
  const g = makeGame(), S = g.S;
  S.flags['nazarick.audience'] = S.t - DAY; S.flags['nazarick.warned'] = S.t - DAY;
  g.placePlayer({ x: PLACES.carne.x + 40, z: PLACES.carne.z + 10 }, 0);
  g.scenes.nazarickSummons();
  pick(g, /Go with her/);
  before?.(g);
  pick(g, /Continue/);
  walkTo(g, { x: 96, y: SPOTS.footOfDais.y, z: 64 });
  assert.equal(g.shown, null); assert.ok(!g.cine);
  return g;
}
const through = (g) => { g.placePlayer({ x: 96, y: SPOTS.footOfDais.y, z: 60 }); g.tombPeriodic(); return g.cine; };
const until = (cs, name, t = 0) => { for (let n = 0; n < 4000 && !cs.done && !(cs.shots[cs.i].name === name && cs.t >= t); n++) cs.update(0.05); assert.equal(cs.shots[cs.i]?.name, name); };

test('through the doors of the Throne Room the first time: the hall, the Guardians kneeling, its master rising; then the audience', () => {
  const g = toTheDoors(), S = g.S, v = g.tomb;
  const cs = through(g);
  assert.ok(cs && g.mode === 'cutscene', 'a cutscene, as you step through the doors');
  assert.ok(S.flags['naz.throneScene'], 'and it is noted, so it is played once');
  assert.deepEqual(cs.shots.map((s) => s.name), ['doors', 'banners', 'hall', 'left', 'right', 'albedo', 'kneel', 'rise', 'welcome', 'heads', 'aside']);
  for (const s of cs.shots) if (s.text) assert.ok(s.dur >= s.text.split(/\s+/).length / 4, `${s.name}: long enough to read`);
  assert.match(cs.shots.find((s) => s.name === 'left').text, /Cocytus/);
  assert.match(cs.shots.find((s) => s.name === 'right').text, /Shalltear/);
  g.tombPeriodic(); assert.equal(g.shown, null, 'nothing else starts while it plays');
  // you walk up the carpet while the camera looks about, and are at the foot of the dais when Albedo speaks
  until(cs, 'hall', 1);
  const mid = g.player.body.pos.z;
  assert.ok(mid < 59 && mid > 32, `walking up the carpet (${mid.toFixed(1)})`);
  until(cs, 'albedo', 0.1);
  assert.ok(Math.abs(g.player.body.pos.z - 30.5) < 0.6 && Math.abs(g.player.body.pos.x - 96) < 0.2, 'at the foot of the dais');
  assert.match(cs.shots[cs.i].who, /Albedo/); assert.match(cs.shots[cs.i].text, /Kneel/);
  until(cs, 'kneel', 0.1);
  for (const id of ['cocytus', 'demiurge', 'aura', 'mare', 'shalltear', 'pandora']) assert.equal(v.find(id).state, 'kneel', `${id} on one knee`);
  assert.ok(Math.abs(v.find('cocytus').yaw - Math.PI) < 1e-6, 'toward the throne');
  const ainz = v.find('ainz');
  assert.equal(ainz.state, 'sit');
  until(cs, 'rise', 3);
  assert.equal(ainz.state, 'idle', 'Ainz on his feet');
  assert.ok(ainz.body.pos.z > SPOTS.ainz.z + 1, 'in front of the throne');
  assert.equal(ainz.model.userData.act?.type, 'raise', 'arms raised');
  assert.ok(cs.lightWant < 0.5, 'the hall goes dark');
  until(cs, 'welcome');
  assert.match(cs.shots[cs.i].text, /Welcome to the Great Tomb of Nazarick/);
  for (let n = 0; n < 4000 && g.cine; n++) g.cine.update(0.05);
  assert.ok(!g.cine && g.mode === 'scene', 'over');
  assert.equal(ainz.state, 'sit', 'back on the throne');
  for (const s of SPOTS.guardians.filter((q) => q.who !== 'victim')) assert.equal(v.find(s.who).state, 'idle', `${s.who} back on their feet`);
  assert.equal(g.shown.title, 'The Throne Room');
  assert.match(g.shown.text, /I am Ainz Ooal Gown/);
  assert.doesNotMatch(g.shown.text, /Forty-one banners/, 'the hall is not described again: you have just seen it');
  pick(g, /serve you/);
  assert.equal(NZ.naz(S).stance, 'servant');
});

test('the Throne Room cutscene: Space moves on, Esc skips it all; once seen it is not played again', () => {
  let g = toTheDoors(), v = g.tomb;
  let cs = through(g);
  until(cs, 'banners', 0.8);
  cs.advance();
  assert.equal(cs.shots[cs.i].name, 'hall', 'on to the next shot');
  until(cs, 'albedo', 0.8);
  cs.advance();
  assert.equal(v.find('demiurge').state, 'kneel', 'what the shot it moved on to does at its start is done');
  cs.skip();
  assert.ok(!g.cine && g.shown?.title === 'The Throne Room', 'skipped: straight to the audience');
  assert.equal(v.find('ainz').state, 'sit');
  assert.equal(v.find('demiurge').state, 'idle');
  assert.ok(Math.abs(g.player.body.pos.z - 30.5) < 0.6, 'at the foot of the dais');
  // seen once (or an audience had before there was a cutscene): straight to the audience at the foot of the dais
  g = toTheDoors((g) => { g.S.flags['naz.throneScene'] = 1; });
  assert.ok(!through(g) && g.mode === 'explore', 'not again');
  walkTo(g, SPOTS.footOfDais);
  assert.equal(g.shown.title, 'The Throne Room');
  assert.match(g.shown.text, /Forty-one banners/, 'the hall described in words, as before');
  g = toTheDoors((g) => { NZ.naz(g.S).met = g.S.t - DAY; });
  assert.ok(!through(g), 'an audience had before');
});

test('the Throne Room cutscene names only the Guardians who are there', () => {
  const g = toTheDoors((g) => g.tomb.drop('shalltear'));
  const cs = through(g);
  assert.ok(cs);
  assert.doesNotMatch(cs.shots.find((s) => s.name === 'right').text, /Shalltear/);
  assert.doesNotMatch(cs.shots.find((s) => s.name === 'kneel').text, /Shalltear/);
  cs.skip();
  assert.equal(g.shown.title, 'The Throne Room');
});

test('the Tomb inside: forty-one banners, and the Guardians and its torturer in bodies of their own', () => {
  assert.equal(BANNER_COUNT, 41);
  for (const p of ['aura', 'mare', 'demiurge', 'neuronist', 'albedo', 'cocytus', 'shalltear', 'death_knight', 'elder_lich']) assert.ok(PRESETS[p], p);
  assert.equal(PRESETS.neuronist.race, 'brain_eater');
  // built to canon (render/guardians.js), each in every form the story shows
  for (const [p, canon] of [['demiurge', 'demiurge'], ['demiurge_demon', 'demiurge_demon'], ['cocytus', 'cocytus'], ['shalltear', 'shalltear'], ['shalltear_armor', 'shalltear_armor'], ['shalltear_true', 'shalltear_true']]) assert.equal(PRESETS[p]?.canon, canon, p);
});

test('defy Ainz to his face, and Demiurge shows you his true form', () => {
  const g = makeGame(), S = g.S;
  warned(g);
  g.scenes.nazarickApproach(20);
  pick(g, /^Fight$/);
  endFight(g, 'defeat');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('lupus'));
  pick(g, /Follow her/);
  walkTo(g, SPOTS.gateUp);
  pick(g, /Continue/);
  walkTo(g, SPOTS.footOfDais);
  const suit = g.tomb.find('demiurge');
  assert.ok(suit && !suit.model.userData.wings, 'in his suit');
  pick(g, /monster rules/);
  const demon = g.tomb.find('demiurge');
  assert.ok(demon && demon !== suit && demon.model.userData.wings, 'wings out: the frog-headed demon');
  assert.match(g.shown.text, /frog/);
  assert.equal(NZ.naz(S).stance, 'enemy');
  pick(g, /Continue/);
  g.tomb.use(demon);
  assert.ok(g.shown, 'and he can still be spoken to');
});

test('beating the watch: its master wants to see you, and the next watch is worse', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  warned(g);
  g.scenes.nazarickApproach(20);
  pick(g, /^Fight$/);
  endFight(g, 'victory');
  assert.equal(g.shown.title, 'Still standing');
  assert.match(g.shown.text, /You will be sent for/);
  assert.equal(N.watchBeaten, 1);
  assert.ok(N.summonAt > S.t, 'the summons is coming');
  assert.ok(N.heat >= 20 && S.factions.nazarick < 0);
  pick(g, /Continue/);
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown, null, 'left alone: you will be sent for');
  // without the summons pending (you refused him), the next watch is Narberal Gamma's, and then Shalltear's
  N.stance = 'neutral'; S.t += 3 * HOUR;
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown.title, 'Narberal Gamma');
  pick(g, /^Fight$/);
  assert.equal(g.fought.enemies[0].mid, 'narberal');
  endFight(g, 'victory');
  assert.match(g.shown.text, /Greater Teleportation/);
  pick(g, /Continue/);
  S.t += 3 * HOUR;
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown.title, 'Shalltear Bloodfallen');
  pick(g, /^Fight$/);
  endFight(g, 'victory');
  assert.match(g.shown.text, /de arinsu/);
  pick(g, /Continue/);
  // and after Shalltear, Albedo, with two Death Knights; and she is the last: beat her, and she comes again
  S.t += 3 * HOUR;
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown.title, 'Albedo');
  assert.match(g.shown.text, /Overseer of the Floor Guardians/);
  pick(g, /^Fight$/);
  assert.deepEqual(g.fought.enemies.map((u) => u.mid), ['albedo', 'death_knight', 'death_knight']);
  endFight(g, 'victory');
  assert.match(g.shown.text, /Hermes Trismegistus/);
  assert.match(g.shown.text, /send her again/);
  pick(g, /Continue/);
  S.t += 3 * HOUR;
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown.title, 'Albedo', 'nothing worse than her');
});

test('running from the watch gets you away, out of its reach, and it does not come again at once', () => {
  const g = makeGame(), S = g.S;
  warned(g);
  g.scenes.nazarickApproach(20);
  pick(g, /^Fight$/);
  endFight(g, 'fled');
  assert.equal(g.shown.title, 'Away');
  assert.ok(fromTomb(g) > 40);
  pick(g, /Continue/);
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown, null);
  assert.ok(!S.dead);
});

test('caught again after refusing him: the visit is taken out of your head, and three days with it', () => {
  const g = makeGame(), S = g.S;
  warned(g); NZ.naz(S).stance = 'neutral'; S.flags['nazarick.audience'] = S.t - DAY;
  g.scenes.nazarickApproach(20);
  assert.match(g.shown.text, /uninvited/);
  const t0 = S.t;
  pick(g, /Give yourself up/);
  assert.equal(g.shown.title, 'Three days gone');
  assert.ok(S.t >= t0 + 3 * DAY - 60);
  assert.ok(Math.hypot(g.player.body.pos.x - PLACES.carne.x, g.player.body.pos.z - PLACES.carne.z) < 40, 'outside Carne');
  assert.ok(!S.dead);
});

// an enemy of the Tomb (you said yes to Father Anselm), carrying his sealed report abroad
function enemyWithReport(g) {
  const S = g.S;
  NZ.joinResistance(S);
  NZ.naz(S).jobs = 1; // the eyes-on-the-tomb job done: next, the sealed report
  const q = NZ.jobFor(S, S.t, 10, false);
  assert.equal(q.title, 'Carry word to the Council State');
  S.quests.push(q);
  for (const [id, n] of q.give || []) CH.invAdd(S.inv, id, n);
  return q;
}

test('the Tomb\'s enemy, caught the first time: down to the Ice Prison, not killed; say nothing and stay its enemy', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  const q = enemyWithReport(g);
  assert.equal(N.stance, 'enemy');
  assert.equal(CH.invCount(S.inv, 'sealed_report'), 1);
  g.scenes.nazarickApproach(20);
  assert.match(g.shown.text, /does not warn its enemies twice/);
  assert.match(g.shown.text, /Father Anselm/, 'it says why you are its enemy');
  pick(g, /^Fight$/);
  assert.equal(g.fought.meta.lethal, false, 'the first time, losing is not death');
  assert.equal(g.fought.fleeBonus, 0, 'but they do not let their enemies go easily');
  endFight(g, 'defeat');
  assert.ok(!S.dead && g.mode !== 'dead');
  assert.equal(g.shown.title, 'The Ice Prison');
  assert.ok(g.city?.tomb && g.tomb?.why === 'prison', 'in a cell of the Ice Prison, inside the Tomb');
  assert.ok(g.tomb.find('neuronist'), 'Neuronist Painkill on her stool outside');
  assert.ok(!walkable(g.world, SPOTS.cell, SPOTS.outside), 'locked in');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('neuronist'));
  assert.equal(g.shown.title, 'Neuronist Painkill');
  const t0 = S.t;
  pick(g, /Say nothing/);
  assert.equal(g.shown.title, 'Let go');
  assert.ok(S.t >= t0 + NZ.PRISON_DAYS.silent * DAY - 60, 'days in the cold');
  // then up through the Tomb on foot, to be judged at the foot of the throne
  assert.ok(g.tomb.find('lupus'), 'Lupusregina comes for you');
  pick(g, /Follow her/);
  for (const b of SPOTS.bars) assert.equal(g.world.getBlock(b.x, b.y, b.z), 0, 'the bars swing open');
  assert.ok(walkable(g.world, SPOTS.cell, SPOTS.gateUp), 'out of the cell and across the Glacier, on foot');
  walkTo(g, SPOTS.gateUp);
  assert.equal(g.shown.title, 'Up out of the dark');
  pick(g, /Continue/);
  assert.ok(walkable(g.world, SPOTS.hallIn, SPOTS.footOfDais), 'up the hall and the carpet, on foot');
  walkTo(g, SPOTS.footOfDais);
  assert.match(g.lastCine?.shots.find((s) => s.name === 'albedo').text, /thief/, 'brought before him through the doors, as a thief');
  assert.equal(g.shown.title, 'Judged');
  assert.match(g.shown.text, /Six days/);
  assert.match(g.shown.text, /would not speak/);
  assert.equal(N.stance, 'enemy', 'judged, not heard: no audience, no choice');
  pick(g, /Control Amnesia/);
  assert.ok(!g.tomb && !g.city, 'and wakes you outside');
  assert.equal(g.shown.title, 'Let go');
  assert.ok(Math.hypot(g.player.body.pos.x - PLACES.carne.x, g.player.body.pos.z - PLACES.carne.z) < 40, 'outside Carne');
  assert.equal(N.stance, 'enemy', 'still its enemy');
  assert.ok(N.heat >= 45, 'and watched');
  assert.equal(CH.invCount(S.inv, 'sealed_report'), 0, 'the report stays in the Tomb');
  assert.ok(!S.quests.includes(q), 'so the errand is over');
  assert.ok(S.player.hp >= 1 && S.player.hp <= Math.round(CH.derived(S.player).maxHp * 0.2) + 1);
  pick(g, /Continue/);
  assert.equal(g.mode, 'explore');
  // the second time: the warning says so, and this time it is death
  S.t += 3 * HOUR; g.placePlayer({ x: T.x + 20, z: T.z }, 0);
  g.scenes.nazarickApproach(20);
  assert.match(g.shown.text, /will not do it twice/);
  assert.ok(g.shown.opts.some((o) => /this time they kill you/.test(o.label)));
  pick(g, /^Fight$/);
  assert.equal(g.fought.meta.lethal, true);
  endFight(g, 'defeat');
  assert.ok(S.dead);
  assert.equal(g.mode, 'dead');
});

test('in the Ice Prison, talking ends your war with the Tomb, and Father Anselm will not deal with you again', () => {
  const g = makeGame(), S = g.S, N = NZ.naz(S);
  enemyWithReport(g);
  g.scenes.nazarickApproach(20);
  assert.ok(g.shown.opts.some((o) => /taken below and questioned/.test(o.label)), 'giving yourself up says where it leads');
  pick(g, /Give yourself up/);
  assert.equal(g.shown.title, 'The Ice Prison');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('neuronist'));
  const t0 = S.t;
  pick(g, /Tell her who sent you/);
  assert.equal(g.shown.title, 'Wrung dry');
  pick(g, /Follow her/);
  walkTo(g, SPOTS.gateUp);
  pick(g, /Continue/);
  walkTo(g, SPOTS.footOfDais);
  assert.equal(g.shown.title, 'Judged');
  assert.match(g.shown.text, /gave her everything/);
  pick(g, /Control Amnesia/);
  assert.equal(g.shown.title, 'Wrung dry');
  assert.ok(S.t >= t0 + NZ.PRISON_DAYS.talked * DAY - 60);
  assert.equal(N.stance, 'neutral', 'no longer its enemy');
  assert.ok(N.informer && !NZ.canResist(S), 'the resistance is done with you');
  assert.ok(!S.quests.some((x) => x.naz === 'enemy'), 'and its errands with it');
  assert.equal(CH.invCount(S.inv, 'sealed_report'), 0);
  assert.ok(!S.dead);
  // caught by the watch again now: no longer an enemy, and never heard by its master, so up to the Throne Room
  S.t += 3 * HOUR; g.placePlayer({ x: T.x + 20, z: T.z }, 0);
  pick(g, /Continue/);
  assert.ok(NZ.audienceOwed(S), 'an informer is still owed an audience');
  g.scenes.nazarickApproach(20);
  assert.match(g.shown.text, /up to the Throne Room/, 'the watch says where it will take you');
  pick(g, /Give yourself up/);
  assert.ok(!S.dead);
  assert.equal(g.shown.title, 'Taken');
  assert.ok(g.tomb?.why === 'captive', 'in the cell again, but to be taken up to the throne');
  pick(g, /Continue/);
  g.tomb.use(g.tomb.find('lupus'));
  pick(g, /Follow her/);
  walkTo(g, SPOTS.gateUp);
  pick(g, /Continue/);
  walkTo(g, SPOTS.footOfDais);
  assert.equal(g.shown.title, 'The Throne Room');
  pick(g, /trade/);
  assert.equal(N.stance, 'trader', 'and this time you answer him yourself');
  assert.ok(!NZ.audienceOwed(S));
  pick(g, /Continue/);
  g.tomb.use(g.tomb.gate);
  assert.ok(!g.tomb && !g.city);
  // a second informer, who beats the watch instead: sent for
  const h = makeGame(), HN = NZ.naz(h.S);
  HN.stance = 'neutral'; HN.informer = h.S.t - DAY;
  assert.equal(NZ.watchBeaten(h.S, h.S.t).summoned, true, 'beating the watch as an informer gets you sent for');
  // and anyone who has had their audience is not owed another
  HN.met = h.S.t; HN.summonAt = 0;
  assert.equal(NZ.scheduleSummons(h.S, h.S.t, 1), false);
  assert.equal(NZ.caught(h.S, h.S.t), 'amnesia');
});

test('Lupusregina: going for her is a fight with her, in her own body, and beating her gets you noticed', () => {
  const g = makeGame(), S = g.S;
  g.scenes.nazarickApproach(20);
  assert.equal(g.shown.title, 'A maid in the grass');
  pick(g, /Attack her/);
  assert.equal(g.fought.enemies[0].mid, 'lupusregina');
  assert.equal(g.fought.enemies[0].model, 'lupusregina');
  endFight(g, 'victory');
  assert.match(g.shown.text, /You actually hit me/);
  assert.ok(NZ.naz(S).summonAt > S.t);
});
