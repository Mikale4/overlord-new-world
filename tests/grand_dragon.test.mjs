// The greater dragons (render/beasts.js grandDragon): Olasird'arc and the Platinum Dragon Lord are drawn in a body far
// grander than the other frost dragons', and so is a dragon you play once it has become a Dragon Lord (the Frost
// Dragon's second racial class), but only with Detailed models on: off, every dragon keeps the classic look.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

await import('../js/game/game.js');
const CH = await import('../js/rpg/character.js');
const { humanoid, presetModel, setDetailedPeople } = await import('../js/render/models.js');
const { lookForChar } = await import('../js/game/entities.js');

const dragon = (lord) => {
  const c = CH.newCharacter({ fixedKit: true, name: 'd', race: 'frost_dragon', cls: 'fighter', isPlayer: true });
  c.classes.young_dragon = 5; if (lord) c.classes.dragon_lord = 1;
  return c;
};

test('a dragon you play takes the greater body when it becomes a Dragon Lord', () => {
  const young = lookForChar(dragon(false)), lord = lookForChar(dragon(true));
  assert.ok(!young.grand, 'a young dragon is not grand');
  assert.equal(lord.grand, 1, 'a Dragon Lord is');
  setDetailedPeople(true);
  const hy = humanoid({ ...lord, grand: 0 }).userData.height, hl = humanoid(lord).userData.height;
  assert.ok(hl > hy * 1.25, `the Dragon Lord ${hl} stands well over the same dragon before ${hy}`);
  setDetailedPeople(false);
  assert.equal(humanoid(lord).userData.height, humanoid({ ...lord, grand: 0 }).userData.height, 'with Detailed models off, the classic young body');
  setDetailedPeople(true);
});

test('with Detailed models off the frost dragons still build (the blocky body), the lord as the others', () => {
  setDetailedPeople(false);
  try {
    for (const look of [{ variant: 0, scale: 1.6 }, { variant: 1, scale: 1.3 }, { variant: 2, scale: 1.2 }]) {
      const m = presetModel('frost_dragon', { look });
      assert.ok(m.userData.rig && m.children.length, 'frost dragon ' + JSON.stringify(look));
    }
    assert.ok(presetModel('platinum_dragon', {}).userData.rig);
  } finally { setDetailedPeople(true); }
});
