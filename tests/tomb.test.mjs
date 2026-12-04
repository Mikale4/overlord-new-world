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

test('the Tomb\'s guards are real units with their own looks, at their canon levels', () => {
  for (const mid of ['eight_edge', 'narberal', 'lupusregina', 'vampire_bride']) {
    assert.ok(MONSTERS[mid]?.unique, mid);
    assert.ok(PRESETS[MONSTERS[mid].model], `${mid} has a body of its own`);
  }
  assert.deepEqual(NZ.WATCH.map((w) => w.units[0][0]), ['eight_edge', 'narberal', 'shalltear']);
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
  pick(g, /Get up/);
  assert.equal(g.shown.title, 'Up out of the dark');
  pick(g, /Go in/);
  assert.equal(g.shown.title, 'The Throne Room');
  pick(g, /Nothing/);
  assert.equal(NZ.naz(S).stance, 'neutral');
  pick(g, /Step back/);
  assert.ok(fromTomb(g) > 40, 'sent out of the Tomb\'s reach');
  assert.equal(g.mode, 'explore');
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
  assert.match(g.shown.text, /Neuronist Painkill/);
  const t0 = S.t;
  pick(g, /Say nothing/);
  assert.equal(g.shown.title, 'Let go');
  assert.ok(S.t >= t0 + NZ.PRISON_DAYS.silent * DAY - 60, 'days in the cold');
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
  const t0 = S.t;
  pick(g, /Tell her who sent you/);
  assert.equal(g.shown.title, 'Wrung dry');
  assert.ok(S.t >= t0 + NZ.PRISON_DAYS.talked * DAY - 60);
  assert.equal(N.stance, 'neutral', 'no longer its enemy');
  assert.ok(N.informer && !NZ.canResist(S), 'the resistance is done with you');
  assert.ok(!S.quests.some((x) => x.naz === 'enemy'), 'and its errands with it');
  assert.equal(CH.invCount(S.inv, 'sealed_report'), 0);
  assert.ok(!S.dead);
  // caught by the watch again now: no longer an enemy, so it is the memory taken, not death
  S.t += 3 * HOUR; g.placePlayer({ x: T.x + 20, z: T.z }, 0);
  pick(g, /Continue/);
  g.scenes.nazarickApproach(20);
  pick(g, /Give yourself up/);
  assert.equal(g.shown.title, 'Three days gone');
  assert.ok(!S.dead);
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
