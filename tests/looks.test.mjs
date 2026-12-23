// Appearance options (data/looks.js): every choice the creation screens offer is drawn on the figure. A figure is built
// for each value of each row and the voxels must differ, so no option can be a name with nothing behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFolk, raceHair } from '../js/render/folk.js';
import { beastRaceData } from '../js/render/beasts.js';
import { RACE_LOOK, randomLook as modelLook, LOOK_EXTRAS, humanoid } from '../js/render/models.js';
import { RACE_ORDER } from '../js/data/races.js';
import * as LK from '../js/data/looks.js';

// a hash of every vertex and colour of the meshed figure (a ghost's in two halves: its body, and what it wears)
// (a dragon or a magical beast you play is drawn as a beast, not a figure: render/beasts.js beastRaceData)
const sig = (sp) => {
  const b = RACE_LOOK[sp.race]?.beast ? { data: beastRaceData(sp), scale: 1 } : buildFolk(sp, RACE_LOOK[sp.race] || RACE_LOOK.human);
  let h = 7;
  for (const P of [b.data.parts, b.data.worn || {}]) for (const n of Object.keys(P).sort()) for (const g of [P[n].lit, P[n].glow]) if (g) for (const k of ['position', 'color']) { const a = g.attributes[k]?.array || []; h = (h * 31 + a.length) >>> 0; for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 4096)) >>> 0; }
  return `${h}:${b.scale}`;
};
// a plain figure in a shirt, eyes in a colour no row offers, so every eye choice shows
const base = (race, sex) => modelLook('looktest', race, { sex, skin: (RACE_LOOK[race] || RACE_LOOK.human).skins[0], hair: 0x5a3a1a, hairStyle: 0, shirt: 0x7a5a3a, pants: 0x4a3a2a, eyes: 0x123456 });

function checkRows(race, sex, every) {
  const bad = [];
  for (const row of LK.lookOptions(race, sex)) {
    const vals = [...(row.none ? [null] : []), ...(row.kind === 'swatch' ? row.values : row.values.map((x) => x[0]))];
    const pick = every ? vals : [...new Set([vals[0], vals[vals.length - 1], vals[1]])];
    const seen = new Map();
    for (const v of pick) {
      // (a ghost's wisp is hidden under a gown to the floor, which a ghost woman wears in plain clothes: seen in leather)
      const sp = LK.setLook(row.key === 'wisp' ? { ...base(race, sex), armor: 'leather' } : base(race, sex), row.key, v);
      const s = sig(sp);
      if (seen.has(s)) bad.push(`${race} ${sex} ${row.key}: ${JSON.stringify(v)} draws the same as ${JSON.stringify(seen.get(s))}`);
      seen.set(s, v);
    }
  }
  return bad;
}

test('every appearance choice for a human man and woman changes the figure', () => {
  assert.deepEqual([...checkRows('human', 'm', true), ...checkRows('human', 'f', true)], []);
});

test('every race\'s appearance rows change its figure', () => {
  const bad = [];
  for (const race of RACE_ORDER) for (const sex of ['m', 'f']) bad.push(...checkRows(race, sex, false));
  assert.deepEqual(bad, []);
});

test('the rows suit the race: no hair rows for the hairless, no face marks where there is no face, the race\'s own features', () => {
  const keys = (r, s = 'm') => LK.lookOptions(r, s).map((x) => x.key);
  assert.ok(!keys('skeleton').includes('hair') && !keys('automaton').includes('beard') && !keys('insectoid').includes('scar'));
  assert.ok(keys('skeleton').includes('eyes'), 'a skeleton chooses the colour of its eye-lights');
  assert.ok(!keys('doppelganger').includes('eyes'), 'a doppelganger\'s face is holes');
  assert.ok(!keys('goblin').includes('height'), 'a goblin\'s height is its own');
  assert.ok(keys('demon').includes('noHorns') && keys('angel').includes('wings') && !keys('human').includes('wings'));
  assert.ok(!keys('human', 'f').includes('beard'));
  for (const race of RACE_ORDER) assert.ok(LK.lookOptions(race, 'f').length >= 4 && LK.lookOptions(race, 'f').reduce((n, r) => n + r.values.length, 0) >= 15, `${race}: a real choice of looks`);
});

test('a random look uses only the rows its race has, and spreads over them', () => {
  for (const race of RACE_ORDER) for (const sex of ['m', 'f']) {
    const ok = new Set(LK.lookOptions(race, sex).map((r) => r.key));
    for (let i = 0; i < 40; i++) for (const k of Object.keys(LK.randomLook(race, sex, i))) assert.ok(ok.has(k), `${race} ${sex}: ${k}`);
  }
  const many = Array.from({ length: 300 }, (_, i) => LK.randomLook('human', 'm', i));
  for (const k of ['height', 'build', 'beard', 'eyes', 'freckles', 'scar', 'earring']) assert.ok(many.some((l) => l[k] != null), `${k} comes up`);
  assert.ok(new Set(many.map((l) => l.hairStyle)).size >= 10, 'most hair styles come up');
});

test('the people you make keep every choice: a townsperson\'s model is built from all of it', () => {
  const base = new Set(['skin', 'hair', 'hairStyle', 'shirt', 'pants', 'beard', 'glasses', 'noHorns', 'tailCol']);
  for (const race of RACE_ORDER) for (const row of LK.lookOptions(race, 'm')) assert.ok(base.has(row.key) || LOOK_EXTRAS.includes(row.key), `${row.key} reaches an NPC's model`);
  const L = { sex: 'f', scar: 'cheek', height: 4, build: 'slim', eye2: 0x30c0a0, freckles: true, earring: 'silver' };
  const sp = modelLook('npc', 'human', L);
  for (const k of Object.keys(L)) assert.deepEqual(sp[k], L[k], k);
});

test('what the designer shows as chosen matches the figure: a dwarf man is drawn with a long beard until he chooses otherwise', () => {
  assert.equal(LK.lookValue({}, 'beard', 'dwarf', 'm'), 'long');
  assert.equal(LK.lookValue({}, 'beard', 'dwarf', 'f'), 'none');
  const plain = sig({ ...base('dwarf', 'm'), beard: undefined }), long = sig({ ...base('dwarf', 'm'), beard: 'long' }), none = sig({ ...base('dwarf', 'm'), beard: 'none' });
  assert.equal(plain, long); assert.notEqual(none, long);
  assert.equal(LK.lookValue({}, 'height', 'human', 'm'), 0);
  assert.equal(LK.lookValue({ height: 2 }, 'height', 'human', 'm'), 2);
});

test('appearances vary by race: each people has its own hair styles, colours, eyes, beards and features', () => {
  const rows = (race, sex = 'm') => Object.fromEntries(LK.lookOptions(race, sex).map((r) => [r.key, r]));
  const styles = (race, sex = 'm') => (rows(race, sex).hairStyle?.values || []).map((v) => v[1]);
  // no two races offer the same designer (for either sex)
  const sigs = new Map();
  for (const race of RACE_ORDER) for (const sex of ['m', 'f']) {
    const s = sex + JSON.stringify(LK.lookOptions(race, sex).map((r) => [r.key, r.label, r.values]));
    assert.ok(!sigs.has(s), `${race} ${sex} offers the same choices as ${sigs.get(s)}`);
    sigs.set(s, `${race} ${sex}`);
  }
  // hair: elves don't shave into a crest, goblins wear wisps, werewolves a mane; dwarves braid their beards; elves grow none
  assert.ok(styles('elf').includes('Elven braids') && !styles('elf').includes('Crest') && !styles('elf').includes('Balding'));
  assert.ok(styles('goblin').includes('Wisps') && !styles('goblin').includes('Ringlets'));
  assert.ok(styles('werewolf').includes('Mane') && styles('vampire').includes('Ringlets') && styles('demon').includes('Swept back'));
  assert.ok(!styles('human').includes('Elven braids') && !styles('human').includes('Mane'));
  assert.ok(!rows('elf').beard && !rows('goblin').beard && !rows('angel').beard);
  assert.deepEqual(rows('dwarf').beard.values.map((v) => v[0]).filter((b) => ['forked', 'braided', 'great'].includes(b)), ['forked', 'braided', 'great']);
  assert.ok(!rows('human').beard.values.some((v) => v[0] === 'great'));
  // colours: no blond goblins, no green-haired humans; red eyes for vampires, not for people
  assert.ok(!LK.hairsFor('goblin').includes(0xc8a050) && !LK.hairsFor('human').includes(0x9ab87a) && LK.hairsFor('elf').includes(0x9ab87a));
  assert.ok(LK.eyesFor('vampire').includes(0xd0102a) && !LK.eyesFor('human').includes(0xd0102a));
  // face marks: orcs paint for war, elves wear markings, skeletons and slimes have neither
  assert.equal(rows('orc').paint.label, 'War paint'); assert.equal(rows('elf').paint.label, 'Markings');
  assert.ok(!rows('slime', 'f').paint && !rows('slime', 'f').scar && !rows('vampire').freckles);
  // a race's own features
  for (const [race, key] of [['dullahan', 'head'], ['angel', 'wingPairs'], ['lizardman', 'crest'], ['insectoid', 'antennae'], ['orc', 'tusks'], ['goblin', 'ears'], ['slime', 'core'], ['skeleton', 'wear'], ['zombie', 'stitches'], ['minotaur', 'ring'], ['brain_eater', 'feelers'], ['automaton', 'joints'], ['doppelganger', 'face'], ['dragonoid', 'horns'], ['demon', 'horns'],
    ['troll', 'nose'], ['beastman', 'beast'], ['bafolk', 'tuft'], ['birdman', 'crest'], ['naga', 'pattern'], ['frost_giant', 'rime'], ['quagoa', 'ore'], ['zern', 'antennae']]) {
    assert.ok(rows(race)[key], `${race} has ${key}`);
    assert.ok(!rows('human')[key], `a human has no ${key}`);
  }
});

test('a dullahan\'s head: on the collar, carried in the crook of the left arm, or floating over the collar; a closed helm keeps it on', () => {
  const look = (o) => modelLook('dh', 'dullahan', { sex: 'f', hairStyle: 2, ...o });
  const on = buildFolk(look({}), RACE_LOOK.dullahan).data, arm = buildFolk(look({ head: 'arm' }), RACE_LOOK.dullahan).data, fl = buildFolk(look({ head: 'float' }), RACE_LOOK.dullahan).data;
  assert.equal(on.pivots.head[1], 'torso'); assert.ok(!on.parts.neck);
  // carried: the neck and collar stay on the shoulders, the head rides on the left arm, low and in front
  assert.ok(arm.parts.neck && arm.pivots.head[1] === 'uArmL' && arm.cradle);
  assert.ok(arm.pivots.head[0][1] < on.pivots.head[0][1] - 15 && arm.pivots.head[0][2] > 5);
  assert.ok(arm.r.top < on.r.top, 'the figure is no taller than its collar');
  // floating: a hand's breadth higher, with a light between
  assert.ok(fl.parts.neck && fl.pivots.head[1] === 'torso' && Math.abs(fl.pivots.head[0][1] - on.pivots.head[0][1] - 5) < 1e-9);
  assert.ok(fl.parts.neck.glow, 'a light rises from the cut');
  // the parts on the head go with it (a pigtail's tufts)
  const tails = buildFolk(look({ head: 'arm', sex: 'f', hairStyle: 9 }), RACE_LOOK.dullahan).data;
  assert.ok(tails.pivots.tuftL[0][1] < on.pivots.head[0][1]);
  // a closed helm holds it on
  const helm = buildFolk(look({ head: 'arm', helm: 'greathelm', armor: 'plate' }), RACE_LOOK.dullahan).data;
  assert.equal(helm.pivots.head[1], 'torso');
  // the model bends the arm that carries it
  const m = humanoid(look({ head: 'arm' }));
  assert.ok(m.userData.rig.cradle);
});

test('townsfolk of each race wear their own people\'s hair and now and then its features', () => {
  for (const race of RACE_ORDER) {
    const pool = new Set(raceHair(race, 'm')), poolF = new Set(raceHair(race, 'f'));
    for (let i = 0; i < 30; i++) { const l = modelLook('town' + i, race); assert.ok((l.sex === 'f' ? poolF : pool).has(l.hairStyle) || race === 'human', `${race}: ${l.hairStyle}`); }
  }
  const crests = new Set(Array.from({ length: 60 }, (_, i) => modelLook('lz' + i, 'lizardman').crest ?? 'ridge'));
  assert.ok(crests.size >= 3, 'lizardmen in town wear different crests');
  // a look's own choice wins over the town's variety
  assert.equal(modelLook('lz1', 'lizardman', { crest: 'spines' }).crest, 'spines');
});
