// The people of the Great Tomb of Nazarick (data/nazarick_folk.js): every one of them is in the game, you hear of
// them from Lupusregina as the Tomb trusts you more, you know the ones you have stood before, and some of them do
// the Tomb's servants a real favour once a day.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };

const { Game, DEFAULT_SETTINGS } = await import('../js/game/game.js');
const { World } = await import('../js/world/world.js');
const CH = await import('../js/rpg/character.js');
const NZ = await import('../js/rpg/nazarick.js');
const { NAZ_FOLK, FOLK, FOLK_GROUPS, FAVOURS } = await import('../js/data/nazarick_folk.js');
const { buildDialogue } = await import('../js/game/dialogue.js');
const { DAY } = await import('../js/sim/time.js');

function makeGame() {
  const g = Object.create(Game.prototype);
  g.settings = { ...DEFAULT_SETTINGS };
  g.world = new World({});
  g.camera = { yaw: 0, pitch: 0.3, dist: 5 };
  g.player = { body: { pos: { x: 1000, y: 30, z: 20 }, vel: { x: 0, y: 0, z: 0 } }, yaw: 0, model: null };
  g.toasts = [];
  g.ui = new Proxy({ toast: (t) => g.toasts.push(t), modalOpen: () => false }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  g.entities = { list: [], npc: new Map(), packs: [], clear() {}, remove() {}, witnesses: () => [], seesCrime: () => true, syncCompanions() {}, removePack() {} };
  g.scenes = { start: () => false, active: null, clearActors() {} };
  g.r = { clearChunks() {}, updateChunks() {}, scene: { add() {}, remove() {} } };
  g.input = { clearMove() {} };
  g.battleView = { start() {}, end() {} };
  g.simAcc = 0;
  g.refreshPlayerModel = () => {};
  g.newGame({ name: 'Mira', sex: 'f', race: 'human', cls: 'fighter', attrs: { str: 14, dex: 12, con: 14, int: 10, wis: 10, cha: 10 }, look: {}, origin: 'road' });
  g.mode = 'explore';
  return g;
}
const serve = (S, rank) => { const N = NZ.naz(S); N.stance = 'servant'; N.rank = rank; N.favor = NZ.RANKS[rank].favor; };

test('everyone in the Tomb is here, with who they are and something to say', () => {
  for (const name of ['Albedo', 'Shalltear Bloodfallen', 'Gargantua', 'Cocytus', 'Aura Bella Fiora', 'Mare Bello Fiore', 'Demiurge', 'Victim', 'Sebas Tian', 'Pandora\'s Actor',
    'Yuri Alpha', 'Lupusregina Beta', 'Narberal Gamma', 'CZ2128 Delta', 'Solution Epsilon', 'Entoma Vasilissa Zeta', 'Aureole Omega',
    'Pestonya Shortcake Wanko', 'The Head Chef', 'The Sous Chef', 'The Forty-One General Maids', 'Tuareninya Veyron',
    'Nigredo', 'Rubedo', 'Neuronist Painkill', 'Kyouhukou', 'Eclair Ecleir Eicler', 'Pulcinella', 'Gashokukochuuou',
    'Fenrir', 'Quadracile', 'The Evil Lords', 'Hanzo and the Eight Edge Assassins', 'The Vampire Brides',
    'Cixous', 'Foire', 'Increment', 'Lumière', 'Decrement', 'Fith', 'Foth', 'Etoile', 'Grant', 'Aura\'s other beasts']) {
    assert.ok(NAZ_FOLK.some((f) => f.name === name), name);
  }
  const groups = new Set(FOLK_GROUPS.map(([k]) => k));
  for (const f of NAZ_FOLK) {
    assert.ok(f.title && f.desc && f.line && groups.has(f.group), f.id);
    assert.ok(f.rank >= 0 && f.rank < NZ.RANKS.length, f.id);
    if (f.favour) assert.ok(FAVOURS[f.favour] && f.favourRank >= 0, f.id);
  }
  assert.equal(new Set(NAZ_FOLK.map((f) => f.id)).size, NAZ_FOLK.length, 'no one twice');
});

test('you hear of more of them as the Tomb trusts you more, and know whoever you have stood before', () => {
  const g = makeGame(), S = g.S;
  assert.equal(NZ.folkKnown(S).length, 0, 'a stranger to the Tomb knows nobody');
  NZ.meetFolk(S, ['neuronist', 'nobody']);
  assert.deepEqual(NZ.folkKnown(S).map((f) => f.id), ['neuronist'], 'the prison\'s interrogator, met in a cell');
  serve(S, 0);
  const r0 = NZ.folkKnown(S).length;
  assert.ok(NZ.folkKnown(S).some((f) => f.id === 'albedo') && !NZ.folkKnown(S).some((f) => f.id === 'rubedo'));
  serve(S, 4);
  assert.equal(NZ.folkKnown(S).length, NAZ_FOLK.length, 'an Honoured Servant has heard of everyone');
  assert.ok(r0 < NAZ_FOLK.length);
  // and Lupusregina tells you about them
  serve(S, 1);
  const lupus = S.npcs.lupusregina;
  let node = buildDialogue(g, 'npc', { npc: lupus });
  const ask = node.opts.find((o) => /Tomb's people/.test(o.label));
  assert.ok(ask, 'she will talk about them');
  node = ask.fn();
  const ninth = node.opts.find((o) => o.label === 'The Ninth Floor');
  node = ninth.fn();
  node = node.opts.find((o) => /Pestonya/.test(o.label)).fn();
  assert.equal(node.who, 'Pestonya Shortcake Wanko');
  assert.match(node.text, /head maid|head of the Tomb's maids/i);
});

test('their favours do what they say, once a day each, for the Tomb\'s servants of high enough rank', () => {
  const g = makeGame(), S = g.S, c = S.player;
  assert.match(g.nazFavour('pestonya').err, /serve/);
  serve(S, 1);
  // Pestonya: whole again, injuries and all
  c.hp = 1; c.injured = 3;
  const r = g.nazFavour('pestonya');
  assert.ok(r.text && !r.err);
  assert.equal(c.hp, CH.derived(c).maxHp);
  assert.equal(c.injured, 0);
  assert.match(g.nazFavour('pestonya').err, /today already/);
  S.t += DAY;
  c.injured = 2;
  assert.ok(g.nazFavour('pestonya').text);
  assert.equal(c.injured, 0);
  // the Head Chef needs a higher rank
  assert.match(g.nazFavour('head_chef').err, /Agent or higher/);
  serve(S, 2);
  c.sp = 0; c.mp = 0;
  assert.ok(g.nazFavour('head_chef').text);
  assert.equal(c.sp, CH.derived(c).maxSp);
  // the Sous Chef: what is coming, and when
  assert.match(g.nazFavour('sous_chef').text, /around .*(Day|day|\d)/);
  // Nigredo finds the nearest unopened chest
  serve(S, 3);
  assert.match(g.nazFavour('nigredo').text, /paces|right where you stand/);
  assert.ok(NZ.folkKnown(S).some((f) => f.id === 'nigredo'));
  // asked through Lupusregina
  S.t += DAY;
  let node = buildDialogue(g, 'npc', { npc: S.npcs.lupusregina });
  node = node.opts.find((o) => /favour/.test(o.label)).fn();
  const ask = node.opts.find((o) => o.label === 'Ask Pestonya Shortcake Wanko');
  assert.ok(ask && !ask.off);
  c.hp = 1;
  ask.fn();
  assert.equal(c.hp, CH.derived(c).maxHp);
  assert.ok(FOLK.pestonya);
});

test('the reference record: every one of the Tomb\'s people has one, facts filled or marked unknown, nothing else', async () => {
  const { CANON_DB, recordLines, madeBy } = await import('../js/data/canon_db.js');
  const { MEMBER } = await import('../js/data/guild_members.js');
  for (const f of NAZ_FOLK) {
    const e = CANON_DB[f.id];
    assert.ok(e, f.id);
    for (const k of ['race', 'level', 'where', 'duty', 'made']) assert.ok((e[k] != null) !== e.unknown.includes(k), `${f.id}.${k}`);
    for (const k of e.checked) assert.ok(e[k] != null, `${f.id}: checked ${k} is filled`);
    if (e.made && !['momonga', 'guild'].includes(e.made)) assert.ok(MEMBER[e.made], `${f.id} made by ${e.made}`);
    if (e.level != null) assert.ok(e.level >= 1 && e.level <= 100);
  }
  assert.equal(Object.keys(CANON_DB).length, NAZ_FOLK.length, 'no record without a person');
  assert.equal(madeBy('narberal'), 'Nishikienrai');
  assert.equal(madeBy('gargantua'), 'won by the guild, not made by any member');
  const lines = recordLines('aurora').join('\n');
  assert.match(lines, /Race: not established/);
  assert.match(lines, /Classes: not established/);
  assert.match(recordLines('albedo').join('\n'), /Carries: .*Ginnungagap/);
});

test('the General Maids by name, and the minor Area Guardians: records and talk only, nobody new drawn', async () => {
  const { CANON_DB, recordLines, madeBy } = await import('../js/data/canon_db.js');
  const { NINTH_FOLK } = await import('../js/data/ninth_folk.js');
  const { SIXTH_FOLK } = await import('../js/data/sixth_folk.js');
  const { recOf } = await import('../js/game/household.js');
  const maids = NAZ_FOLK.filter((f) => f.group === 'general_maids').map((f) => f.id);
  assert.deepEqual(maids, ['cixous', 'foire', 'increment', 'lumiere', 'decrement', 'fith', 'foth', 'etoile']);
  for (const id of maids) {
    const e = CANON_DB[id];
    assert.equal(e.race, 'Homunculus');
    assert.equal(e.duty, 'General Maid');
    assert.ok(e.checked.includes('race'));
  }
  // who made them, where a source says so; where sources disagree or say nothing, it is left unknown
  assert.deepEqual(['cixous', 'fith', 'foth', 'lumiere', 'etoile'].map(madeBy), ['Whitebrim', 'Whitebrim', 'Whitebrim', 'Coup de Grâce', 'Coup de Grâce']);
  for (const id of ['foire', 'increment', 'decrement']) assert.ok(CANON_DB[id].unknown.includes('made'), id);
  // only the four already drawn on the Ninth Floor are on it; the rest are only talked about
  const drawn = NINTH_FOLK.filter((p) => p.folk === 'maids');
  assert.deepEqual(drawn.map((p) => p.name), ['Cixous', 'Foire', 'Increment', 'Lumière']);
  assert.deepEqual(drawn.map(recOf), ['cixous', 'foire', 'increment', 'lumiere'], 'each drawn maid\'s page shows her own record');
  for (const id of ['decrement', 'fith', 'foth', 'etoile', 'grant']) {
    assert.ok(!NINTH_FOLK.some((p) => recOf(p) === id) && !SIXTH_FOLK.some((p) => recOf(p) === id), `${id} is not drawn`);
  }
  assert.match(recordLines('increment').join('\n'), /Race: Homunculus/);
  // Grant: an Area Guardian, nothing guessed; the Head Chef's name; what Kyouhukou and Eclair are
  assert.ok(CANON_DB.grant.unknown.includes('race') && CANON_DB.grant.unknown.includes('level'));
  assert.equal(FOLK.grant.group, 'area');
  assert.match(recordLines('head_chef')[0], /^Name: Shihoutu Tokitu$/);
  assert.equal(CANON_DB.kyouhukou.race, 'Insect');
  assert.match(CANON_DB.eclair.duty, /Assistant butler/);
});

test('class builds in the records: only where the story gives them, partial builds marked, never more levels than the level', async () => {
  const { CANON_DB, recordLines } = await import('../js/data/canon_db.js');
  const built = Object.entries(CANON_DB).filter(([, e]) => e.classes).map(([id]) => id).sort();
  assert.deepEqual(built, ['albedo', 'aura', 'cocytus', 'demiurge', 'lupusregina', 'mare', 'narberal', 'pandora', 'sebas', 'shalltear', 'yuri']);
  for (const id of built) {
    const e = CANON_DB[id], all = [...e.classes.racial, ...e.classes.job];
    const sum = all.reduce((a, [, l]) => a + (l || 0), 0);
    assert.ok(sum <= e.level, `${id}: ${sum} levels of classes in a level ${e.level}`);
    // a build with every level given and nothing hidden adds up to the level exactly
    if (!e.classes.open && all.every(([, l]) => l)) assert.equal(sum, e.level, id);
    assert.ok(!e.unknown.includes('classes'), id);
  }
  for (const id of ['cocytus', 'aura', 'demiurge', 'pandora']) assert.ok(!CANON_DB[id].classes.open, `${id}: the whole sheet is given`);
  const a = recordLines('albedo').join('\n');
  assert.match(a, /Racial classes: Imp 10, Succubus \(level not given\)/);
  assert.match(a, /Job classes: Guardian 10, Black Guard 5/);
  assert.match(a, /the rest of the build is not revealed/);
  assert.match(recordLines('cocytus').join('\n'), /50 levels in classes not named/);
  // and nobody without a build on record has one made up
  assert.match(recordLines('solution').join('\n'), /Classes: not established/);
  assert.ok(CANON_DB.solution.unknown.includes('classes'));
});
