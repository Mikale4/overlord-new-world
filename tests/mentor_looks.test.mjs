// What the mentors wear (data/mentorlooks.js, drawn by render/worn.js and render/stavetops.js; #372): everyone who is
// this game's own has a look of their own, made of pieces that exist, and no two of them could be taken for each other;
// and they come to a test in it.
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';

const { MENTORS } = await import('../js/data/mentors.js');
const { LOOKS } = await import('../js/data/mentorlooks.js');
const { WORN_PIECES, HANG_KINDS, HOLD_KINDS } = await import('../js/render/worn.js');
const { STAFF_TOPS } = await import('../js/render/stavetops.js');
const { modelForNPC, lookForChar } = await import('../js/game/entities.js');
const { mentorFolk } = await import('../js/sim/mentorfolk.js');
const { duelist } = await import('../js/game/mentortalk.js');
const { ITEMS } = await import('../js/data/items.js');
const own = Object.values(MENTORS).filter((m) => !m.story);

test('every mentor of this game\'s own has a look, and every look somebody to wear it', () => {
  assert.equal(own.length, 93);
  assert.deepEqual(own.filter((m) => !m.look).map((m) => m.id), []);
  assert.deepEqual(Object.keys(LOOKS).filter((id) => !MENTORS[id] || MENTORS[id].story), []);
});

test('the pieces, the things on a belt and in a hand, and the staffs all exist', () => {
  for (const m of own) {
    for (const [p, kind] of m.look.worn || []) {
      assert.ok(WORN_PIECES.includes(p), `${m.id}: ${p}`);
      if (p === 'hang') assert.ok(HANG_KINDS.includes(kind), `${m.id}: on the belt, ${kind}`);
      if (p === 'hold') assert.ok(HOLD_KINDS.includes(kind), `${m.id}: in the hand, ${kind}`);
    }
    if (String(m.look.metal).startsWith('top:')) assert.ok(STAFF_TOPS.includes(m.look.metal.split(':')[1]), `${m.id}: ${m.look.metal}`);
    assert.notEqual(m.look.scar, true, `${m.id}: a scar is on the eye or the cheek`);
    assert.deepEqual(JSON.parse(JSON.stringify(m.look)), m.look, `${m.id}: a look can be saved`);
  }
});

test('no two are dressed alike', () => {
  const seen = new Map(), cut = (m) => [m.race, m.look.armor, m.look.armorCol ?? m.look.shirt].join('|');
  for (const m of own) { assert.ok(!seen.has(cut(m)), `${m.id} and ${seen.get(cut(m))}`); seen.set(cut(m), m.id); }
  // Everard Plain goes unnoticed for a living; everybody else has three things at least that are theirs alone
  for (const m of own) if (m.id !== 'ra_doppelganger') assert.ok(m.look.worn.length >= 3, m.id);
});

test('all of them can be drawn', () => {
  const folk = [...new Set(own.map((m) => m.map))].flatMap((map) => mentorFolk(map)).filter((n) => LOOKS[n.mentor]);
  assert.equal(folk.length, 93);
  for (const n of folk) { const m = modelForNPC(n); let meshes = 0; m.traverse((o) => { if (o.isMesh) meshes++; }); assert.ok(meshes > 6, `${n.mentor}: ${meshes}`); }
});

test('in a test they come as themselves, with the weapon they are always seen with if their class fights with it', () => {
  const L = (id, tier, lvl) => { const c = duelist(id, tier, lvl); return [c, lookForChar(c)]; };
  const [hedda, h] = L('jb_warrior', 0, 5);
  assert.equal(ITEMS[hedda.equip.main].kind, 'greatsword');
  assert.equal(h.armorCol, LOOKS.jb_warrior.armorCol);
  assert.deepEqual(h.worn, LOOKS.jb_warrior.worn);
  const [aldous] = L('ja_dark_knight', 1, 30);
  assert.ok(ITEMS[aldous.equip.main].weapon.two && !aldous.equip.off, 'a greatsword in both hands leaves none for a shield');
  const [ilyra, i] = L('ja_blade_dancer', 1, 20);
  assert.ok(ITEMS[ilyra.equip.off]?.type === 'weapon' && i.offWeapon === 'sword', 'two swords');
  const [, j] = L('jb_cleric', 0, 5);
  assert.ok(!j.worn.some((p) => p[0] === 'hold' && p[2] < 0), 'the lantern is put down for a weapon');
});
