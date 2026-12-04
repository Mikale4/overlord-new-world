// The war on the Katze Plains (rpg/war.js): the battle orders posted in the two camps, field battles between two
// lines of soldiers with the party in among them (combat.js warSetup: morale, banners, routs, holding out, the
// commander), the rout at Katze on the day of the spell, and the game's side of it: marching from the board,
// fighting it out, and what it is worth afterwards.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const WAR = await import('../js/rpg/war.js');
const { Battle, unitFromMonster, gridFromWorld, connectGrid } = await import('../js/rpg/combat.js');
const { World } = await import('../js/world/world.js');
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const CAR = await import('../js/rpg/careers.js');
const { BLOCKS } = await import('../js/data/blocks.js');
const { TIMELINE } = await import('../js/sim/director.js');

const DAY = 86400, HOUR = 3600;
const world = new World({ 'katze.camp': 1 });
const soldierS = (army = 'kingdom', d = 151, h = 8) => ({ flags: { 'katze.camp': 1 }, service: { army, rank: 1, merit: 10, orders: { camp: 'katze', reported: 1 } }, coin: 0, player: null, factions: {}, t: d * DAY + h * HOUR });

test('the camps stand with the muster, each with its battle-orders board where war.js says', () => {
  for (const [k, side] of [['katzeCamp', 'kingdom'], ['imperialCamp', 'empire']]) {
    const b = world.plan.meta[k].board, C = WAR.CAMPS[side];
    assert.deepEqual([b.x, b.z], C.board, `${side} board`);
    assert.equal(BLOCKS[world.getBlock(b.x, b.y, b.z)].interact, 'board');
    assert.equal(world.plan.interact.get(`${b.x},${b.y},${b.z}`).war, side);
    const [x, z] = C.back, y = world.surfaceY(x, z);
    assert.ok(!world.isSolid(x, y, z) && !world.isSolid(x, y + 1, z), `${side}: where the company falls out is open`);
  }
  const none = new World({});
  const b = world.plan.meta.katzeCamp.board;
  assert.notEqual(BLOCKS[none.getBlock(b.x, b.y, b.z)]?.interact, 'board', 'no camp before the muster');
});

test('orders: only for your own army once you have reported, one battle a day, each once', () => {
  const S = soldierS();
  const o = (id, side = 'kingdom') => WAR.orders(S, side, S.t).find((x) => x.id === id);
  assert.equal(o('pickets').why, null);
  assert.equal(o('pickets').march, S.t, 'within its hours it marches now');
  assert.match(o('stakes').why, /day 3 of the muster/);
  assert.match(o('outriders', 'empire').why, /Imperial contract/);
  // a contract with the Empire: the other way round
  const E = soldierS('empire');
  assert.equal(WAR.orders(E, 'empire', E.t).find((x) => x.id === 'outriders').why, null);
  assert.match(WAR.orders(E, 'kingdom', E.t).find((x) => x.id === 'pickets').why, /Royal Army/);
  // not reported yet: nothing
  const N = soldierS(); N.service.orders.reported = 0;
  assert.ok(WAR.orders(N, 'kingdom', N.t).every((x) => x.why));
  // a noble who came in person with their men takes the Kingdom's orders
  const L = { ...soldierS(), service: null, title: { levy: { choice: 'serve', reported: 1 } } };
  assert.equal(WAR.warSide(L), 'kingdom');
  // fought: done, and no more today
  WAR.settle(S, 'pickets', { state: 'victory', war: { killed: 6, lost: 1 } }, S.t);
  assert.match(o('pickets').why, /Done/);
  S.t = 153 * DAY + 9 * HOUR;
  assert.equal(o('stakes').why, null);
  WAR.settle(S, 'stakes', { state: 'defeat', war: {} }, S.t);
  assert.match(o('stakes').why, /lost/);
  S.t += 2 * HOUR;
  assert.equal(WAR.orders(S, 'kingdom', S.t).find((x) => x.id === 'raid').why.startsWith('Posted'), true);
  // the armies leave the field when the Sorcerer King's spell falls
  S.t = WAR.MASSACRE * DAY + HOUR;
  assert.match(o('raid').why, /not in the field/);
});

test('march times: now within the hours, later today, tomorrow, and the small hours of a night raid', () => {
  const b = WAR.BATTLES.pickets, R = WAR.BATTLES.raid; // 05–11, 21–03
  const d = 152 * DAY;
  assert.equal(WAR.marchTime(b, d + 7 * HOUR), d + 7 * HOUR);
  assert.equal(WAR.marchTime(b, d + 2 * HOUR), d + 5 * HOUR);
  assert.equal(WAR.marchTime(b, d + 14 * HOUR), d + DAY + 5 * HOUR);
  assert.equal(WAR.marchTime(R, d + 2 * HOUR), d + 2 * HOUR, 'two in the morning is still the night of the raid');
  assert.equal(WAR.marchTime(R, d + 12 * HOUR), d + 21 * HOUR);
});

test('forces: sized to the party, banners and the commander marked, farmers stay farmers', () => {
  const make = (mid, side, o) => unitFromMonster(mid, side, o);
  for (const P of [3, 12, 30]) {
    const F = WAR.forces(WAR.BATTLES.levy, P, make);
    const levies = F.enemy.filter((u) => u.mid === 'levy');
    assert.equal(levies.length, 12);
    assert.ok(levies.every((u) => u.lvl <= 8 && u.lvl >= 1), 'a levy is a farmer with a spear');
    assert.equal(F.enemy.filter((u) => u.standard).length, 1);
    assert.ok([...F.ally, ...F.enemy].every((u) => u.line));
    assert.equal(F.waves[0].units.length, 6);
  }
  const R = WAR.forces(WAR.BATTLES.raid, 14, make);
  const cap = R.enemy.find((u) => u.head);
  assert.equal(cap.mid, 'imperial_captain');
  assert.ok(cap.standard);
  const E = WAR.forces(WAR.ESCAPE, 14, make);
  assert.ok(E.enemy.every((u) => !u.line && u.lvl >= 90), 'the black shapes are not a line that breaks');
});

test('formation: two lines facing each other across each field, the party in the front of its own', () => {
  const make = (mid, side, o) => unitFromMonster(mid, side, o);
  for (const [id, def] of [...Object.entries(WAR.BATTLES), ['escape', WAR.ESCAPE]]) {
    const F = WAR.forces(def, 10, make), at = WAR.formation(def, F, 2), d = def.field.dir;
    const along = (p) => (p.x - def.field.x) * d.x + (p.z - def.field.z) * d.z;
    const across = (p) => (p.x - def.field.x) * -d.z + (p.z - def.field.z) * d.x;
    assert.ok(F.ally.every((u) => along(u.whint) < 0), `${id}: ours on our side`);
    assert.ok(F.enemy.every((u) => along(u.whint) > 0), `${id}: theirs on theirs`);
    assert.ok([...F.ally, ...F.enemy].every((u) => Math.abs(along(u.whint)) <= 12 && Math.abs(across(u.whint)) <= 12), `${id}: on the field`);
    assert.ok(along(at.you) < 0 && Math.abs(across(at.you)) < 1, `${id}: you in the middle of our side`);
    for (const w of F.waves) assert.ok(w.units.every((u) => along(u.wp) > 12), `${id}: reinforcements come from beyond the far edge`);
    const std = F.ally.find((u) => u.standard);
    if (std) assert.ok(along(std.whint) < Math.min(...F.ally.filter((u) => !u.standard).map((u) => along(u.whint))) + 0.01, `${id}: our banner behind our line`);
  }
});

// A battle of the war fought out to the end by the AI on its own field in the real world, the "party" one soldier
// of ours under the player's control (fought by the AI too).
function fieldBattle(id, P = 10, o = {}) {
  const def = id === 'escape' ? WAR.ESCAPE : WAR.BATTLES[id];
  const F = WAR.forces(def, P, (mid, side, x) => unitFromMonster(mid, side, x));
  const at = WAR.formation(def, F, 1);
  const grid = gridFromWorld(world, def.field.x, def.field.z, 27, 25, 19);
  const hint = (p) => ({ x: Math.floor(p.x) - grid.ox, z: Math.floor(p.z) - grid.oz });
  const you = unitFromMonster(o.you || 'kingdom_knight', 'ally', { lvl: o.youLvl || P + 2, name: 'You', uid: 'player' });
  you.controlled = true; you.isPlayer = true; you.hint = hint(at.you);
  const anchor = you.hint;
  connectGrid(grid, anchor.x, anchor.z);
  for (const u of [...F.ally, ...F.enemy]) u.hint = hint(u.whint);
  const coming = F.waves.flatMap((w) => w.units.map((u, i) => { u.at = w.at; u.hint = hint(u.wp); if (!i) u.waveText = w.text; return u; }));
  const b = new Battle({ grid, allies: [you, ...F.ally], enemies: F.enemy, coming, seed: o.seed || 7, title: def.title, placement: { anchor, dir: def.field.dir },
    war: { dir: def.field.dir, objective: def.objective, hold: def.hold || 0, escape: id === 'escape' }, surprise: def.surprise ? 'ally' : null });
  const events = [];
  for (let i = 0; i < 4000 && b.state === 'active'; i++) {
    const u = b.next();
    events.push(...b.events.splice(0));
    if (!u || b.state !== 'active') break;
    if (!u.alive || b.cur !== u) continue;
    if (o.turn?.(b, u)) { events.push(...b.events.splice(0)); continue; }
    b.runAI(u);
    events.push(...b.events.splice(0));
  }
  return { b, events, res: b.results() };
}

test('a field battle is fought to an end: lines waver, banners fall, a line breaks and runs', () => {
  const seen = { rout: 0, banner: 0, wave: 0, ran: 0 }, states = {};
  for (const id of ['pickets', 'levy', 'outriders']) for (const seed of [1, 2, 3]) {
    const { b, events, res } = fieldBattle(id, 10, { seed });
    assert.notEqual(b.state, 'active', `${id}/${seed} ended`);
    states[b.state] = (states[b.state] || 0) + 1;
    for (const e of events) {
      if (e.type === 'rout') seen.rout++;
      if (e.type === 'callout' && e.label === 'Banner down!') seen.banner++;
      if (e.type === 'wave') seen.wave++;
    }
    assert.ok(res.war && res.war.morale.ally <= 100 && res.war.morale.enemy <= 100);
    // a broken line runs: every one of them still standing is routing (or already off the field), and none of
    // those was killed, so none of them is counted among the dead
    if (res.war.broken.enemy) {
      const up = b.units.filter((u) => u.side === 'enemy' && (u.alive || u.left) && u.line);
      assert.ok(up.every((u) => u.left || u.statuses.some((s) => s.id === 'rout')), `${id}/${seed}: the whole line runs`);
      seen.ran += up.length;
      assert.ok(res.war.killed <= b.units.filter((u) => u.side === 'enemy' && !u.alive && !u.left).length);
    }
    if (b.state === 'victory') assert.ok(res.war.broken.enemy || b.units.every((u) => u.side !== 'enemy' || !u.alive), `${id}/${seed}: won by breaking them or killing them all`);
  }
  assert.ok(seen.rout > 0, 'some line broke');
  assert.ok(seen.banner > 0, 'some banner fell');
  assert.ok(seen.ran > 0, 'a broken line ran');
  assert.ok(seen.wave > 0, 'reinforcements arrived');
  assert.ok(states.victory, 'battles can be won');
});

test('the army\'s kills teach the party a little; only what the party kills is theirs to strip', () => {
  let armyKill = false;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { b, res } = fieldBattle('levy', 12, { seed });
    const dead = b.units.filter((u) => u.side === 'enemy' && !u.alive && !u.left);
    assert.ok(dead.length, 'someone fell');
    assert.ok(dead.every((u) => typeof u.ours === 'boolean'), 'every death is marked as the party\'s or not');
    assert.ok(res.xp > 0);
    armyKill ||= dead.some((u) => !u.ours);
  }
  assert.ok(armyKill, 'the soldiers of our line kill some of them too');
});

test('hold the stakes: the line wins by lasting until the reserve comes up', () => {
  // everyone of ours just stands and guards: if they last, the clock wins it
  const { b, res } = fieldBattle('stakes', 30, { seed: 5, you: 'guard', youLvl: 40 });
  assert.notEqual(b.state, 'active');
  if (b.state === 'victory' && !res.war.broken.enemy && b.units.some((u) => u.side === 'enemy' && u.alive && !u.left)) assert.ok(res.war.held);
  // the clock alone: a battle whose hold time has run out is won
  const t = fieldBattle('stakes', 10, { seed: 6, turn: (bb) => { bb.clock = Math.max(bb.clock, bb.war.hold); return false; } });
  assert.equal(t.b.state, 'victory');
  assert.ok(t.res.war.held);
});

test('the night raid: cut down their commander and the whole post breaks', () => {
  let ended = null;
  const { b, events } = fieldBattle('raid', 14, { seed: 8, turn: (bb, u) => {
    if (u.uid !== 'player' || ended) return false;
    const cap = bb.units.find((x) => x.head && x.alive);
    if (!cap) return false;
    bb.kill(cap, u); bb.checkEnd(); ended = true; return true;
  } });
  assert.ok(ended, 'you reached a turn');
  assert.ok(events.some((e) => e.type === 'callout' && e.label === 'Commander down!'));
  assert.ok(events.some((e) => e.type === 'rout' && e.side === 'enemy'));
  assert.equal(b.state, 'victory');
  assert.equal(b.coming.filter((u) => u.side === 'enemy').length, 0, 'the men coming up turn back');
});

test('the rout at Katze: the men run blind, follow you when you are beside them, and you lead them out west', () => {
  const cheb = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
  // you run straight for your own edge and leave the men to it
  const runOut = (bb, u) => {
    if (u.uid !== 'player') return false;
    let best = null, bd = 1e9;
    for (const n of bb.reachable(u).values()) { if (bb.unitAt(n.x, n.z) && !(n.x === u.x && n.z === u.z)) continue; const d = bb.edgeDist('ally', n.x, n.z); if (d < bd) { bd = d; best = n; } }
    if (best && (best.x !== u.x || best.z !== u.z)) bb.move(u, best.x, best.z);
    if (bb.cur === u) bb.endTurn(u);
    return true;
  };
  // you stay among them, and do not step off the field while any of them is still near enough to follow
  const lead = (bb, u) => {
    if (u.uid !== 'player') return false;
    const men = bb.units.filter((v) => v.alive && v.side === 'ally' && !v.controlled);
    let best = null, bs = 1e9;
    for (const n of bb.reachable(u).values()) {
      if (bb.unitAt(n.x, n.z) && !(n.x === u.x && n.z === u.z)) continue;
      const e = bb.edgeDist('ally', n.x, n.z);
      if (!e && men.some((v) => cheb(v.x, v.z, n.x, n.z) <= 5)) continue;
      const s = e - Math.min(3, men.filter((v) => cheb(v.x, v.z, n.x, n.z) <= 2).length) * 2;
      if (s < bs) { bs = s; best = n; }
    }
    if (best && (best.x !== u.x || best.z !== u.z)) bb.move(u, best.x, best.z);
    if (bb.cur === u) bb.endTurn(u);
    return true;
  };
  const alone = fieldBattle('escape', 14, { seed: 9, you: 'soldier', turn: runOut });
  assert.equal(alone.b.state, 'fled', 'running for it gets you out');
  assert.ok(alone.events.some((e) => e.type === 'flee' && e.run && e.uid === 'player'));
  const { b, events, res } = fieldBattle('escape', 14, { seed: 9, you: 'soldier', turn: lead });
  assert.equal(b.state, 'fled', 'you got out');
  assert.ok(events.some((e) => e.type === 'callout' && e.label === 'Follows you'), 'men fell in behind you');
  assert.ok(res.war.saved > alone.res.war.saved, `leading them brings out more (${res.war.saved}) than running alone (${alone.res.war.saved})`);
  assert.ok(b.units.some((u) => u.side === 'ally' && !u.alive && !u.left), 'and the black shapes still take some');
  assert.ok(b.units.filter((u) => u.side === 'enemy').length > 3, 'more of them come out of the dust');
  const out = WAR.settleEscape({ war: null }, res);
  assert.equal(out.out, true);
  assert.equal(out.saved, res.war.saved);
  assert.ok(out.merit > 10 && out.karma > 0);
  // nobody follows a dead man
  const down = WAR.settleEscape({}, { state: 'defeat', war: { saved: 2 } });
  assert.equal(down.out, false); assert.equal(down.merit, 0);
});

test('settling a battle: merit, pay and standing for a win, a mark against you for leaving the line', () => {
  const S = soldierS();
  const won = WAR.settle(S, 'pickets', { state: 'victory', war: { killed: 10, lost: 2 } }, S.t);
  assert.ok(won.merit >= WAR.BATTLES.pickets.reward.merit && won.coin >= WAR.BATTLES.pickets.reward.coin);
  assert.equal(S.service.merit, 10 + won.merit);
  assert.equal(S.coin, won.coin);
  assert.equal(WAR.record(S).won, 1);
  const T = soldierS(); T.t = 153 * DAY + 10 * HOUR;
  const fled = WAR.settle(T, 'stakes', { state: 'fled', war: {} }, T.t);
  assert.equal(fled.merit, -5); assert.equal(fled.coin, 0);
  assert.equal(T.service.merit, 5);
  // breaking a Kingdom noble's levy is paid for in more than coin
  const E = soldierS('empire', 153, 10); E.player = { karma: 0, deeds: {} };
  const lv = WAR.settle(E, 'levy', { state: 'victory', war: { killed: 12 } }, E.t);
  assert.ok(lv.karma < 0);
});

// --------------------------------------------------------------------------------- the game's side
function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 790, y: 27, z: 878 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: { visible: true } };
  g.choices = [];
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), comp: new Map(), packs: [], clear() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, groundY: () => null, nearestTalkable: () => null,
    makeEnt(kind, model, x, y, z, o = {}) { const e = { kind, model, body: { pos: { x, y, z } }, ...o }; this.list.push(e); return e; },
    remove(e) { const i = this.list.indexOf(e); if (i >= 0) this.list.splice(i, 1); } };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start(b) { g.shown = b; }, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.autosave = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  return g;
}

test('in the game: read the orders, march with the company, fight it out, march back to camp', () => {
  const g = makeGame(), S = g.S;
  S.flags['katze.camp'] = 1;
  S.t = 152 * DAY + 3 * HOUR; // before first light: the company forms up at five
  for (const ev of TIMELINE) if (ev.t <= S.t) S.arcsDone[ev.id] = ev.t; // the story so far (the muster among it) has happened
  CAR.enlist(S, 'kingdom', S.t);
  S.service.orders = { camp: 'katze', by: S.t + DAY, reported: S.t };
  const P = g.player.body.pos; P.x = 790.5; P.z = 878.5;
  // the board in the command pavilion
  const B0 = world.plan.meta.katzeCamp.board;
  P.x = B0.x + 0.5; P.z = B0.z - 0.5; P.y = B0.y; g.player.yaw = 0; // on the pavilion floor (not its roof), between the map table and the board
  assert.ok(!world.isSolid(B0.x, B0.y, B0.z - 1) && !world.isSolid(B0.x, B0.y + 1, B0.z - 1), 'room to stand before the board');
  const t = g.lookTarget();
  assert.equal(t?.block?.info?.war, 'kingdom', 'facing the board');
  assert.equal(t.label, 'Read: Battle orders of the Royal Army');
  // marching: the hours pass until the company forms up, then the battle starts on its own field
  const err = g.marchToWar('pickets');
  assert.equal(err, null);
  assert.equal(Math.floor((S.t % DAY) / HOUR), 5);
  const b = g.battle;
  assert.ok(b?.war, 'a battle of the war');
  assert.equal(b.grid.w, 25); assert.equal(b.grid.h, 19);
  assert.ok(Math.abs(b.grid.ox + 12 - WAR.BATTLES.pickets.field.x) <= 1, 'fought over its own field');
  const ours = b.units.filter((u) => u.side === 'ally'), theirs = b.units.filter((u) => u.side === 'enemy');
  assert.ok(ours.length >= 10 && theirs.length >= 7, `${ours.length} of ours, ${theirs.length} of theirs`);
  assert.equal(b.coming.length, 2, 'riders on the way');
  // fight it out (the AI for everyone)
  for (let i = 0; i < 4000 && b.state === 'active'; i++) { const u = b.next(); b.events.length = 0; if (!u || b.state !== 'active') break; if (u.alive && b.cur === u) b.runAI(u); b.events.length = 0; }
  assert.notEqual(b.state, 'active');
  const merit0 = S.service.merit, coin0 = S.coin;
  g.endBattle(b);
  const rec = WAR.record(S).fought.pickets;
  assert.ok(rec, 'the battle is on your record');
  if (b.state === 'victory') { assert.ok(S.service.merit > merit0); assert.ok(S.coin > coin0); }
  // back in camp, by the command pavilion, and not fighting again today
  assert.ok(Math.hypot(P.x - WAR.CAMPS.kingdom.back[0], P.z - WAR.CAMPS.kingdom.back[1]) < 2, 'marched back to camp');
  assert.ok(S.chronicle?.some?.((c) => c.text === WAR.BATTLES.pickets.won || c.text === WAR.BATTLES.pickets.lost) ?? true);
  S.t = 153 * DAY + 10 * HOUR - 1;
  WAR.record(S).last = 153;
  assert.match(g.marchToWar('stakes'), /fought today/);
  // a defeat on the field is not death: the company carries you back
  assert.notEqual(g.mode, 'dead');
  assert.ok(!S.dead);
});

test('in the game: going down on the field wakes you in the surgeons\' tent, not a grave', () => {
  const g = makeGame(), S = g.S;
  S.flags['katze.camp'] = 1;
  S.t = 151 * DAY + 7 * HOUR;
  for (const ev of TIMELINE) if (ev.t <= S.t) S.arcsDone[ev.id] = ev.t;
  CAR.enlist(S, 'kingdom', S.t);
  S.service.orders = { camp: 'katze', by: S.t + DAY, reported: S.t };
  g.startWarBattle('pickets');
  const b = g.battle;
  for (const u of b.units) if (u.side === 'ally' && u.controlled) b.kill(u, null);
  b.checkEnd();
  assert.equal(b.state, 'defeat');
  g.endBattle(b);
  assert.ok(!S.dead);
  assert.notEqual(g.mode, 'dead');
  assert.ok(S.player.hp >= 1 && S.player.injured >= 3);
  assert.equal(WAR.record(S).fought.pickets.won, false);
  assert.ok(S.journal.some((j) => /carried you back to camp/.test(j.text)));
});
