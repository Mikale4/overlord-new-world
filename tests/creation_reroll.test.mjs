import './old_classes.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../js/ui/ui.js';
import { newCharacter } from '../js/rpg/character.js';

test('creation can reroll repeatedly and Keep starts with the latest preview', (t) => {
  let n = 0;
  t.mock.method(Math, 'random', () => ++n / 1000);
  const st = { name: 'Test', race: 'human', cls: 'fighter', sex: 'm', look: {}, origin: 'carne' };
  const ui = Object.create(UI.prototype);
  let popup, started;
  ui.rollPop = (c, rolls, title, keep, reroll) => { popup = { c, keep, reroll }; };
  ui.beginGame = (_, cfg) => { started = cfg; };
  ui.rollStartingSkills(st);
  const first = popup.c.rollSeed;
  popup.reroll();
  popup.reroll();
  assert.equal(started, undefined);
  popup.keep();
  assert.notEqual(started.rollSeed, first);
  assert.equal(started.rollSeed, popup.c.rollSeed);
  assert.deepEqual(newCharacter({ ...started, isPlayer: true }).rolls, popup.c.rolls);
});
