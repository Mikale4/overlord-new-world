// Wonderland as a place the fight moves to (game/domain.js): the chessboard laid out from the battle's own field, and
// the garden grown to stand clear of it. The rules say when it opens and closes (rpg/trickery.js); nothing else changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boardOf, gardenScale, LIFT } from '../js/game/domain.js';
import { Battle, unitFromChar, unitFromMonster } from '../js/rpg/combat.js';
import { buildTrapTrick } from '../js/sim/traptrick.js';

const grid = (w, h) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('the board: a square to each open cell at the height of its ground, hedges where the way is blocked', () => {
  const G = grid(5, 4);
  G.height[7] = 22;                                        // (2,1): two up
  G.blocked[0] = 1;                                        // the corner
  const B = boardOf(G);
  assert.equal(B.cells.length, 19);
  assert.equal(B.cells.find((c) => c.x === 2 && c.z === 1).y, 22, 'high ground stays high ground');
  assert.equal(B.low, 20); assert.equal(B.high, 22);
  assert.equal(B.hedges.length, 1);
  assert.deepEqual([B.hedges[0].x, B.hedges[0].z, B.hedges[0].y], [0, 0, 20]);
  for (const c of B.cells) for (const d of B.cells) if (Math.abs(c.x - d.x) + Math.abs(c.z - d.z) === 1) assert.notEqual(c.dark, d.dark, 'a chessboard');
});

test('blocked all round, a cell gets nothing; a field with no open cell is still a board', () => {
  const G = grid(5, 5); G.blocked.fill(1); G.blocked[0] = 0;
  assert.equal(boardOf(G).hedges.length, 3, 'only the three beside the open corner');
  G.blocked[0] = 1;
  const B = boardOf(G);
  assert.equal(B.cells.length, 0); assert.ok(Number.isFinite(B.low));
});

test('her garden is grown until its fence stands clear of the field, and is never small', () => {
  assert.equal(gardenScale({ w: 5, h: 5 }), 1.7);
  for (const [w, h] of [[13, 11], [24, 20], [40, 34]]) assert.ok(gardenScale({ w, h }) * 9.6 > Math.hypot(w, h) / 2 + 1);
  assert.ok(LIFT > 1000, 'past where the world can be seen from (the camera sees 900)');
});

test('the rules tell the view when it opens and when it closes', () => {
  const T = unitFromChar(buildTrapTrick(57), 'ally', { controlled: false }), E = unitFromMonster('ogre', 'enemy', { lvl: 57 });
  const b = new Battle({ grid: grid(15, 13), seed: 3, allies: [T], enemies: [E], inv: [] });
  T.x = 3; T.z = 6; E.x = 9; E.z = 6;
  if (!T.abilities.includes('wonderland')) T.abilities.push('wonderland');
  T.mp = T.maxMp = 999; b.tkOf(T); b.cur = T; b.events = [];
  b.act(T, 'wonderland', T.x, T.z);
  const open = b.events.find((e) => e.dom === 'open');
  assert.equal(open?.type, 'phase'); assert.equal(open.uid, T.uid);
  assert.ok(b.tkDom);
  b.events = []; b.tkDomEnd('It fades.');
  assert.equal(b.events.filter((e) => e.dom === 'close').length, 1);
  assert.equal(b.tkDom, null);
});

test('both jujutsu domains lift and restore the board, including on resume',async()=>{
  const {Expansion}=await import('../js/game/jujutsuDomain.js');
  const {THREE:T}=await import('../js/render/renderer.js');
  for(const world of ['shrine','void']){
    const scene=new T.Scene(), caster=new T.Group(), G=grid(13,9);
    G.blocked[12]=1;
    const v={g:{settings:{}},r:{scene,camera:new T.PerspectiveCamera()},b:{grid:G},models:new Map([[1,caster]]),center:new T.Vector3(),
      camCenter:new T.Vector3(),vfx:{setGround(){},setDomain(){}},syncGround(){},skip:true};
    const d=new Expansion(v,world);
    await d.load();
    assert.ok(d.enter());
    assert.equal(caster.position.y,LIFT);
    assert.equal(scene.children.length,1);
    d.step(.2);
    await d.close();
    assert.equal(caster.position.y,0);
    assert.equal(v.lift,0);
    assert.equal(scene.children.length,0);
    assert.equal(v.r.away,false);
  }
});

// #481: the killing blow in Gojo's or Sukuna's domain, with a block beside the one who fell, stopped the fight for good:
// the shot's camera asked the domain what stands on its field, and theirs had never laid that out.
test('every domain can say what stands on its field, blocks and all, and a camera shot can be placed in it', async () => {
  const { WonderDomain } = await import('../js/game/domain.js'), { Expansion } = await import('../js/game/jujutsuDomain.js'), { PurgatoryDomain } = await import('../js/game/purgatory.js');
  const { BattleCine } = await import('../js/game/battlecine.js'), { THREE } = await import('../js/render/renderer.js');
  const G = grid(9, 9); for (const i of [30, 32, 48, 50]) G.blocked[i] = 1;
  for (const D of [WonderDomain, Expansion, PurgatoryDomain]) {
    const v = { b: { grid: G }, g: { world: null }, clock: 0 }, d = Object.create(D.prototype); Object.assign(d, { v, on: true, floor: 19.45 + LIFT }); v.domain = d;
    assert.equal(d.solid({ x: 3.5, y: 20.5 + LIFT, z: 3.5 }), true, `${D.name}: a block`);
    assert.equal(d.solid({ x: 3.5, y: 23 + LIFT, z: 3.5 }), false, `${D.name}: over it`);
    assert.equal(d.solid({ x: 4.5, y: 21 + LIFT, z: 4.5 }), false, `${D.name}: open ground`);
    const body = (x, z) => ({ position: new THREE.Vector3(x + 0.5, 20 + LIFT, z + 0.5), rotation: { y: 0 }, userData: { height: 1.8 } });
    for (const kind of ['finale', 'boss', 'kill', 'survive']) assert.doesNotThrow(() => new BattleCine(v).rigFor(kind, body(4, 7), body(4, 4)), `${D.name} ${kind}`);
  }
});

test('a fault in the drawing of a blow never holds up the fight: what it did is shown, and the next is drawn', async () => {
  const { BattleView } = await import('../js/game/battleview.js');
  const V = Object.create(BattleView.prototype), did = [], error = console.error; console.error = () => {};
  Object.assign(V, { b: { events: [], snap: () => ({}) }, lunged: [], playing: 0, skip: true, cine: { cut() {} }, showSnap: (s) => did.push(s.n), playOne: async (e) => { if (e.bad) throw new Error('no'); did.push(e.type); } });
  V.skip = false; V.renderUI = () => {};
  try { await V.play([{ type: 'act', bad: true, snap: { n: 'shown as done' } }, { type: 'damage' }, { type: 'death' }]); } finally { console.error = error; }
  assert.deepEqual(did, ['shown as done', 'damage', 'death']);
  assert.equal(V.playing, 0);
});
