// Playing as one of the guests (#466, the owner's rules): only for whoever makes the world, from level 1; the guest is
// nowhere else in that world; every base class of theirs open from the start and no mentor ever needed; the character
// never leaves the world it was made in; and Gojo and Sukuna come looking for whoever is the other one.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const A = await import('../js/sim/asguest.js');
const { GUEST_SETS } = await import('../js/data/guests.js');
const { followsOf, whoIs, isPlayed } = await import('../js/data/follows.js');
const { CLASSES } = await import('../js/data/classes.js');
const { ITEMS } = await import('../js/data/items.js');
const { guestArms, guestKit, armKind } = await import('../js/data/kits.js');
const J = await import('../js/sim/jujutsu.js');
const M = await import('../js/sim/mentors.js');
const NC = await import('../js/ui/newcreate.js');
const PH = await import('../js/game/pghouse.js');
const { arrival } = await import('../js/cine/scenes/sorcerers.js');
const world = new World({});
const IDS = Object.keys(A.PLAYABLE), ALL = { rimuru: true, frieren: true, traptrick: true, rudeus: true, hellsing: true, gojo: true, sukuna: true };

function makeGame(cfg = {}) {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = world;
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.ui = new Proxy({ toast: () => {}, modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], syncCompanions() {}, removePack() {}, respawnNPC() {}, nearestTalkable: () => null };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = function () { this.guestGrows(); };
  g.newGame({ look: {}, origin: 'road', ...ALL, ...cfg });
  g.mode = 'explore';
  return g;
}
// what the creation screen makes of a choice
function choose(id, cls = null) {
  const st = { name: '', sex: 'f', race: 'elf', cls: 'rb_elf', arm: 'shortsword', first: null, attrs: {}, look: {} };
  NC.setGuest(st, id);
  if (cls) NC.setClass(st, cls);
  st.first = NC.guestBases(st) && CH.slotOptions({ race: st.race, sex: st.sex, isPlayer: true, classes: {}, guest: id }, st.cls, CLASSES[st.cls].grants[1][0])[0];
  return { st, cfg: { ...A.asGuest(id), cls: st.cls, arm: st.arm, picks: NC.picksOf(st), attrs: st.attrs, [A.PLAYABLE[id].key]: false } };
}
const playAs = (id, cls) => makeGame(choose(id, cls).cfg);
function grow(c, to, want) { // up to level `to`, in the first of `want` that takes the level
  while (CH.totalLevel(c) < to) {
    const cls = want.find((k) => (c.classes[k] || 0) < CLASSES[k].max && CH.classStatus(c, k, {}).ok);
    if (!cls) return cls;
    c.pendingLevels = 1;
    CH.addClassLevel(c, cls, false, (s, from) => from[0]);
  }
  return true;
}

test('each of the seven: their own name, race and looks, level 1, and nobody else of that name in the world', () => {
  assert.equal(IDS.length, 7);
  for (const id of IDS) {
    const g = playAs(id), c = g.S.player, G = A.PLAYABLE[id];
    assert.equal(c.guest, id); assert.equal(whoIs(c), id); assert.equal(c.id, 'player');
    assert.deepEqual([c.name, c.race, c.sex, c.karma], [G.name, G.race, G.sex, G.karma]);
    assert.equal(CH.totalLevel(c), 1, id);
    assert.ok(!g.S.npcs[id], `${id} is not about as well`);
    assert.ok(isPlayed(g.S, id));
    for (const o of IDS) if (o !== id) assert.ok(g.S.npcs[o], `${o} is, in ${id}'s world`);
    for (const [slot, it] of Object.entries(c.equip)) if (it) assert.equal(CH.equipProblem(c, it, slot), null, `${id} wears ${it}`);
    // what every way of putting them into a world does then
    g.loadState(g.S);
    assert.ok(!g.S.npcs[id], `${id}: nor after loading`);
    g.enableRudeus(); g.enableHellsing(); g.enableSorcerer('gojo'); g.enableSorcerer('sukuna'); g.enableRimuru?.(); g.enableFrieren?.(); g.enableTrapTrick?.();
    assert.ok(!g.S.npcs[id], `${id}: nor from the settings`);
  }
});

test('a character of your own is as before: no guest is left out', () => {
  const g = makeGame({ name: 'Mihe', sex: 'f', race: 'human', cls: 'jb_cleric', attrs: { str: 10, dex: 10, con: 12, int: 10, wis: 16, cha: 10 } });
  assert.equal(g.S.player.guest, undefined);
  for (const id of IDS) { assert.ok(g.S.npcs[id], id); assert.equal(isPlayed(g.S, id), false); }
});

test('every base class of theirs is open at once, and can be the first, with a kit and a skill that go with it', () => {
  for (const id of IDS) {
    const { st } = choose(id), bases = NC.guestBases(st), set = followsOf({ guest: id, isPlayer: true });
    const all = set.filter((k) => !CLASSES[k].requires && !CLASSES[k].tree?.of && /^[gjrc]b_/.test(k));
    assert.deepEqual([...bases].sort(), [...all].sort(), id);
    for (const j of GUEST_SETS[id]?.jobs || []) assert.ok(bases.includes(j), `${id}: ${j}`);
    for (const cls of bases) {
      const { st: s, cfg } = choose(id, cls), c = CH.newCharacter({ id: 'player', isPlayer: true, look: {}, ...cfg });
      assert.equal(c.classes[cls], 1);
      const arms = guestArms(id, c.race, cls);
      assert.ok(arms.length && !arms.includes('brew') || CLASSES[cls].weapons?.includes('brew'), `${id}, ${cls}: ${arms}`);
      for (const a of arms) {
        const kit = guestKit(id, c.race, cls, a), d = JSON.parse(JSON.stringify(c)); d.firstArm = armKind(kit.equip.main); d.equip = {};
        for (const [slot, it] of Object.entries(kit.equip)) assert.equal(CH.equipProblem(d, it, slot), null, `${id}, ${cls}, ${a}: ${it}`);
      }
      assert.ok(NC.ready(s) , `${id}, ${cls}: a first skill`);
    }
  }
});

test('no mentor is needed for what lies beyond, and what a guest can never take together stays so', () => {
  const g = playAs('frieren'), c = g.S.player;
  assert.deepEqual(c.taught || {}, {});
  assert.equal(grow(c, 15, ['gb_battle_mage']), true);
  const adv = followsOf(c).filter((k) => /^ga_/.test(k) && CH.classStatus(c, k, {}).ok);
  assert.ok(adv.length, 'an advancement opens with the base class full, nobody asked');
  grow(c, 25, [adv[0]]);
  const wake = followsOf(c).filter((k) => /^gw_/.test(k) && CH.classStatus(c, k, {}).ok);
  assert.equal(wake.length, 1, 'and its true awakening with that');
  grow(c, 30, wake);
  grow(c, 45, ['gb_theorist']);
  assert.equal(c.classes.gb_theorist, 15);
  assert.deepEqual(followsOf(c).filter((k) => /^g[aw]_/.test(k) && !c.classes[k] && CH.classStatus(c, k, {}).ok && !adv.includes(k)), [], 'advancements of one of her own classes only');
  // Gojo and Sukuna have their own rule: several of each
  const s = playAs('gojo').S.player;
  grow(s, 100, ['gb_six_sorcerer', 'gb_reversal_red', 'gb_lapse_blue', 'gw_hollow_purple', 'gw_gojo_domain', 'ga_gojo_reverse', 'ga_gojo_simple', 'gb_infinity']);
  assert.ok(s.classes.gw_hollow_purple && s.classes.gw_gojo_domain, 'both of his true awakenings');
  assert.ok(s.classes.ga_gojo_reverse && s.classes.ga_gojo_simple, 'and more than one advancement');
});

test('nobody has anything to teach them', () => {
  const g = playAs('rudeus'), S = g.S, c = S.player;
  for (const id of Object.keys(M.MENTORS || (M.default || {})).slice(0, 12)) assert.equal(M.standing(S, c, id, 5).at, 'barred', id);
  assert.equal(M.hintFrom(S, c, { id: 'enri', name: 'Enri' }, new Set(), 1), null);
});

test('the character stays in the world they were made in', () => {
  const g = playAs('sukuna'), snap = { player: JSON.parse(JSON.stringify(g.S.player)), inv: [], coin: 10, companions: {} };
  g.coopPending = { visitor: snap, world: { name: 'Another' } };
  assert.throws(() => g.newGame({ origin: 'road', ...ALL }), /belongs to the world/);
});

test('Rimuru is a slime until level 5; towns take him for a monster until he looks like a person', () => {
  const g = playAs('rimuru'), c = g.S.player;
  assert.equal(c.preset, 'rimuru');
  assert.equal(CH.acceptanceOf(c), 'hostile');
  grow(c, 5, ['gb_tempest_slime']); g.refreshPlayerModel();
  assert.equal(c.preset, 'rimuru_human');
  assert.equal(CH.acceptanceOf(c), 'accepted');
  assert.equal(CH.disguiseLevel(c), 1);
  g.switchShape();
  assert.equal(c.preset, 'rimuru'); assert.equal(CH.acceptanceOf(c), 'hostile');
  g.switchShape();
  assert.equal(c.preset, 'rimuru_human');
  assert.ok(g.S.inv.some((i) => i.id === 'katana_steel') || c.equip.main === 'katana_steel', 'and a katana with the hands');
});

test('their own things come by themselves, once, and what only they can use nobody buys', () => {
  const g = playAs('frieren'), S = g.S, c = S.player;
  grow(c, 45, ['gb_battle_mage', 'gb_scholar', 'gb_theorist']); g.refreshPlayerModel(); g.refreshPlayerModel();
  for (const id of ['frieren_coat', 'frieren_staff']) {
    assert.equal(CH.invCount(S.inv, id), 1, id);
    assert.equal(CH.equipProblem(c, id, ITEMS[id].slot === 'weapon' ? 'main' : ITEMS[id].slot), null);
  }
  const t = playAs('trap_trick');
  assert.equal(t.mineAlone('tt_deck'), true); assert.equal(t.mineAlone('betsy'), false);
});

test('Gojo and Sukuna: the other one looks for you, alone, and will not travel with you for nothing', () => {
  for (const [me, him] of [['gojo', 'sukuna'], ['sukuna', 'gojo']]) {
    const S = playAs(me).S;
    assert.equal(J.seeking(S, him), me);
    assert.equal(J.arriving(S), him, 'he comes by himself');
    assert.match(J.rivalErr(S, him), /75 or more/);
    S.npcs[him].trust = 75;
    assert.equal(J.rivalErr(S, him), null);
  }
  assert.equal(J.seeking(playAs('frieren').S, 'gojo'), null);
});

test('his scene is as long for everybody who sees it, whatever he says in it', () => {
  const lens = new Set();
  for (const who of ['gojo', 'sukuna']) for (const seek of [{}, { me: true, small: true }, { me: true, you: [5, 5] }, { me: false, you: [4, -6] }]) {
    const C = arrival({ x: 0, z: 0 }, 0, {}, who, 0, seek);
    lens.add(Math.round(C.length * 100));
    assert.ok(!C.steps.some((s) => s.actor && s.actor === J.otherOf(who)), 'the other of the two is not in it');
  }
  assert.equal(lens.size, 1, [...lens].join(' '));
});

test('the arena has no team led by somebody you are', () => {
  const S = playAs('hellsing').S;
  assert.ok(PH.emptyFor(S).includes('hellsing_party'));
  assert.match(PH.whyEmpty(S, 'hellsing_party'), /you are/);
  assert.ok(!PH.emptyFor(S).includes('rimuru_party'));
});
