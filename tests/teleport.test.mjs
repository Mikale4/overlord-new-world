// Teleportation takes the party to places the player has stood in, or to their own house, and always
// lands them on open, dry ground they can stand on - never on a roof, in a wall or in the lake.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world/world.js';
import { PLACES, heightAt } from '../js/world/geo.js';
import { teleportPlaces, landingSpot, TELEPORT } from '../js/rpg/travel.js';
import { ABILITIES } from '../js/data/abilities.js';
import { newCharacter, knownAbilities, maxTier } from '../js/rpg/character.js';

const W = new World({});
const atCarne = { x: PLACES.carne.x, z: PLACES.carne.z };

test('the spell is finished and castable outside battle', () => {
  const A = ABILITIES.teleportation;
  assert.ok(A.teleport && A.field && !A.unfinished);
  assert.equal(A.mp, TELEPORT.mp);
});

test('an Archmage can cast the 5th-tier spells the class gives as soon as it gives them', () => {
  const c = newCharacter({ name: 'Fluder', race: 'human', cls: 'mage', attrs: { str: 8, dex: 10, con: 10, int: 18, wis: 12, cha: 10 } });
  c.classes = { mage: 15, fighter: 15 };
  assert.equal(maxTier(c, 'arcane'), 4, 'Mage 15 alone stops at 4th tier');
  c.classes.archmage = 1;
  assert.equal(maxTier(c, 'arcane'), 5);
  assert.ok(knownAbilities(c).includes('dragon_lightning'), 'Dragon Lightning at Archmage 1');
  assert.ok(!knownAbilities(c).includes('teleportation'));
  c.classes.archmage = 4;
  assert.ok(knownAbilities(c).includes('teleportation'), 'Teleportation at Archmage 4');
  assert.equal(maxTier(c, 'divine'), 0, 'only its own school');
});

test('only places you have stood in count; the Tomb, road exits and the lake never do', () => {
  const S = { visited: { carne: 1, erantel: 2, hollin: 3, nazarick: 4, edge_w: 5, lake: 6, crypt: 7 }, flags: {} };
  const ids = teleportPlaces(S, PLACES, atCarne).map((d) => d.id);
  assert.deepEqual(new Set(ids), new Set(['hollin', 'erantel', 'crypt']), 'Carne is where you are; the barred places are left out: ' + ids);
  const d = teleportPlaces(S, PLACES, atCarne).map((x) => x.dist);
  assert.deepEqual(d, [...d].sort((a, b) => a - b), 'nearest first');
  assert.equal(teleportPlaces({ visited: {}, flags: {} }, PLACES, atCarne).length, 0, 'nowhere yet');
});

test('your own house and guild base are always on the list', () => {
  const B = W.plan.buildings, bid = ['er_forsale_a', 'carne_h7'].find((k) => B[k]);
  assert.ok(bid, 'a property exists');
  const far = { x: 10, z: 10 };
  const S = { visited: {}, flags: {}, house: bid };
  assert.deepEqual(teleportPlaces(S, PLACES, far, B).map((d) => d.name), ['Your house']);
  S.guild = { name: 'Black Sun', base: bid };
  assert.deepEqual(teleportPlaces(S, PLACES, far, B).map((d) => d.name), ['Your house (guild base)']);
  const at = landingSpot(W, B[bid].door.x, B[bid].door.z, heightAt, B[bid].door.y);
  assert.ok(at && Math.abs(at.x - B[bid].door.x) + Math.abs(at.z - B[bid].door.z) <= 2, 'arrive on the doorstep');
  assert.ok(W.standable(at.x, at.y, at.z));
});

test('every place you can teleport to has open, dry ground to arrive on', () => {
  for (const [id, P] of Object.entries(PLACES)) {
    if (TELEPORT.barred[P.kind]) continue;
    const at = landingSpot(W, P.x, P.z, heightAt);
    assert.ok(at, `${id}: somewhere to stand`);
    assert.ok(W.standable(at.x, at.y, at.z), `${id}: standable`);
    assert.ok(!W.isWater(at.x, at.y, at.z) && !W.isWater(at.x, at.y - 1, at.z), `${id}: dry`);
    for (let k = 2; k < 14; k++) assert.ok(!W.isSolid(at.x, at.y + k, at.z), `${id}: open sky, not under a roof`);
    assert.ok(Math.hypot(at.x - P.x, at.z - P.z) <= 34, `${id}: near the place`);
  }
});
