// What the mini-map and the town map say about places: every shop that buys weapons is found with its door, what
// it buys and when its keeper is there; quest targets point at real places and people.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const { partyMarkers, services, hoursAt, questTargets, townAt } = await import('../js/ui/minimap.js');
const { PLACES } = await import('../js/world/geo.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mihe', sex: 'f', race: 'goblin', cls: 'fighter', attrs: { str: 14, dex: 14, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  return g;
}

test('the places that buy weapons are on the map, with their doors, what they buy and their hours', () => {
  const g = makeGame(), svc = services(g), by = (n) => svc.find((s) => s.name === n);
  const smith = by('Smithy'), arm = by('Armoury'), den = by('The Den (fence)');
  assert.ok(smith && arm && den);
  assert.deepEqual([smith.x, smith.z], [797, 705]);
  assert.deepEqual([arm.x, arm.z], [692, 680]);
  assert.deepEqual([den.x, den.z], [825, 733]);
  for (const s of [smith, arm, den]) assert.ok(s.buys.includes('Weapons'), s.name);
  assert.equal(smith.keeper, 'Gerd Brenner');
  assert.equal(smith.hours, '6:00 am–7:00 pm, 9:00 pm–10:30 pm');
  assert.equal(den.hours, '12:00 pm–10:00 pm');
  // every door is a real door, inside the town it belongs to
  for (const s of svc) {
    const b = g.world.plan.buildings[s.id];
    assert.ok(b && b.door.x === s.x && b.door.z === s.z, s.name);
    if (b.place === 'erantel' && !b.outside) assert.equal(townAt(s.x, s.z), 'erantel', s.name);
  }
  // the stable stands just outside the north gate
  const stable = by('Stable & coach');
  assert.ok(stable && g.world.plan.buildings[stable.id].outside && stable.keeper === 'Hedda Lutz' && stable.hours, 'the stable');
  // the guild, inns and temple are there too, and the village store in Carne
  for (const n of ['Adventurers\' Guild', 'Temple', 'City Hall']) assert.ok(by(n), n);
  assert.ok(svc.some((s) => s.place === 'carne' && s.cat === 'trade'));
});

test('hours follow each person\'s day', () => {
  const g = makeGame();
  assert.equal(hoursAt(g.S.npcs.smith_er, 'er_smithy'), '6:00 am–7:00 pm, 9:00 pm–10:30 pm');
  assert.equal(hoursAt({ ...g.S.npcs.smith_er, home: 'elsewhere' }, 'er_smithy'), '7:30 am–7:00 pm');
});

test('quest targets point at the person or place the quest needs', () => {
  const g = makeGame(), S = g.S;
  S.quests.push({ id: 'qd', kind: 'deliver', state: 'active', giver: 'smith_er', title: 'A parcel', target: { npc: 'enri', item: 'bread' }, progress: 0, reward: {} });
  S.quests.push({ id: 'qc', kind: 'clear', state: 'active', giver: 'guild', title: 'Clear it', target: { loc: 'goblincamp' }, progress: 0, reward: {} });
  const t = questTargets(g);
  const P = PLACES[S.npcs.enri.place];
  assert.ok(t.some((x) => x.title === 'A parcel' && x.x === P.x && x.z === P.z));
  assert.ok(t.some((x) => x.title === 'Clear it' && x.x === PLACES.goblincamp.x));
  // cleared: back to the guild
  S.quests[1].progress = 1;
  const d = g.world.plan.buildings.er_guild.door;
  assert.ok(questTargets(g).some((x) => x.title === 'Clear it' && x.x === d.x && x.z === d.z));
});

test('party markers follow remote coordinates and separate maps, strangers and disconnected players',()=>{
  const players={B:{av:{m:'world',x:4,z:9},char:{name:'Bee'}},C:{av:{m:'city:capital',x:1,z:2}},D:{av:{m:'world',x:5,z:8}}};
  const coop={online:true,mapId:()=> 'world',person:k=>players[k],party:{
    p:{leader:'B'},others:()=>[{key:'B',name:'B'},{key:'C',name:'C'}]}};
  const marks=partyMarkers({coop});
  assert.equal(marks.length,2);
  assert.ok(marks[0].leader && marks[0].local);
  assert.equal(marks[0].name,'Bee');
  assert.equal(marks[1].local,false);
  players.B.av.x=19;
  assert.equal(partyMarkers({coop})[0].x,19);
  delete players.B;
  assert.equal(partyMarkers({coop})[0].local,false);
  coop.party.p=null;
  assert.deepEqual(partyMarkers({coop}),[]);
});
