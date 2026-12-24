// What the tree's healers can do between fights: every healing spell of a class mends from the character sheet too
// (game.js castField), with the power it has in battle, and any skill that brings back the fallen raises a fallen player
// in an online world (game/coopdeath.js).
process.env.OVERHAUL = '1';
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.document ||= {}; globalThis.window ||= { addEventListener() {} };
const { Game } = await import('../js/game/game.js');
const { ABILITIES } = await import('../js/data/abilities.js');
const { raisers } = await import('../js/game/coopdeath.js');
const { unitFromChar, Battle } = await import('../js/rpg/combat.js');
const CH = await import('../js/rpg/character.js');

const person = (o = {}) => { const c = CH.newCharacter({ id: o.name, name: 'Ada', race: 'human', sex: 'f', attrs: { str: 12, dex: 12, con: 14, int: 16, wis: 18, cha: 14 }, rollSeed: 7, ...o }); CH.restore(c); return c; };
const taught = (c, id) => { (c.learned ||= []).push(id); return c; };
const game = (...party) => {
  const g = Object.create(Game.prototype);
  Object.assign(g, { S: { player: party[0], party: [] }, mode: 'explore', sfx() {}, partyChars: () => party });
  return g;
};
const flat = (w = 13, h = 11) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(20), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });

test('every healing spell the classes teach mends between fights as well; what is done with muscle does not', () => {
  const kit = Object.entries(ABILITIES).filter(([, a]) => a.kit && a.kind === 'heal' && !a.revive);
  assert.ok(kit.length > 200);
  for (const [id, a] of kit) assert.equal(!!a.field, !!(a.mp && (a.target === 'ally' || a.aoe)), id);
  for (const cls of ['jb_red', 'jb_cleric', 'jb_druid', 'ja_priest', 'ja_shaman']) assert.ok(kit.some(([, a]) => a.by === cls && a.field), cls);
});

test('a spell mends as much outside a fight as in one, costs its MP, and an area one reaches everyone with you', () => {
  for (const id of ['k_mend', 'k_lift_the_curse', 'k_sap_and_honey', 'k_white_page', 'k_breath_of_the_first_mother', 'k_popcorn']) {
    const A = ABILITIES[id], a = taught(person({ name: 'A' }), id), b = person({ name: 'B' }), d = CH.derived(a);
    a.mp = 500;
    const u = unitFromChar(a, 'ally'), fight = new Battle({ grid: flat(), seed: 1, allies: [u], enemies: [], inv: [] });
    assert.equal(CH.healPower(d, A), fight.spellPower(u, A), `${id}: the same power as in battle`);
    const g = game(a, b), wide = A.allies || A.target === 'self';
    assert.ok(CH.knownAbilities(a).includes(id), id);
    a.hp = 1; b.hp = 1;
    const msg = g.castField(a, id, b), want = Math.round((A.base || 0) + A.power * CH.healPower(d, A));
    if (want < 1) continue; // (Popcorn: she has no tricks)
    assert.equal(b.hp, Math.min(CH.derived(b).maxHp, 1 + want), `${id}: ${msg}`);
    assert.equal(a.hp > 1, wide, `${id}: ${wide ? 'both' : 'one'}`);
    assert.equal(a.mp, 500 - A.mp);
  }
});

test('any skill that brings back the fallen raises another player, in MP or in SP', () => {
  const ids = Object.entries(ABILITIES).filter(([, a]) => a.kit && a.revive && !a.darkOf).map(([id]) => id);
  const mp = ids.find((i) => ABILITIES[i].mp), sp = ids.find((i) => ABILITIES[i].sp);
  for (const [id, pool] of [[mp, 'mp'], [sp, 'sp']]) {
    const c = taught(person({ name: 'R' }), id);
    c[pool] = ABILITIES[id][pool];
    assert.deepEqual(raisers([c]).map((r) => r.id), [id]);
    c[pool] = ABILITIES[id][pool] - 1;
    assert.equal(raisers([c]).length, 0, 'not without the strength for it');
  }
});
