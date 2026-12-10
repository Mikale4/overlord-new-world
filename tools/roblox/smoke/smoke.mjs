// A quick check that the translated game runs where it is loaded: makes a character, fights a battle on Auto and
// generates a piece of the world, timing each. Runs in Node (node tools/roblox/smoke/smoke.mjs) and in Roblox, where
// the place's server script calls smoke() and prints each line to the Output window. It waits a frame between battle
// turns and between chunks, as the game must in Roblox, which stops a script that runs ten seconds without yielding.
import { Battle, unitFromChar, unitFromMonster } from '../../../js/rpg/combat.js';
import { newCharacter, addClassLevel, gainXP, derived } from '../../../js/rpg/character.js';
import { startingKit } from '../../../js/data/kits.js';
import { World } from '../../../js/world/world.js';

const flatGrid = (w = 13, h = 11, hgt = 20) => ({ w, h, ox: 0, oz: 0, height: new Int16Array(w * h).fill(hgt), blocked: new Uint8Array(w * h), water: new Uint8Array(w * h), blockH: new Float32Array(w * h) });
const KEY = { fighter: 'str', cleric: 'wis', mage: 'int', ranger: 'dex' };
function hero(cls, lvl) {
  const c = newCharacter({ name: cls, race: 'human', cls, equip: startingKit('human', cls).equip, attrs: { str: 13, dex: 13, con: 13, int: 13, wis: 13, cha: 10, [KEY[cls]]: 16 } });
  for (let i = 1; i < lvl; i++) { gainXP(c, 1e6); addClassLevel(c, cls); }
  c.pendingLevels = 0;
  return c;
}

const frame = () => new Promise((resolve) => setTimeout(resolve, 0));

export async function smoke(log) {
  let t = performance.now();
  const step = (what) => { const n = performance.now(); log(`${what} (${Math.round(n - t)} ms)`); t = n; };
  const party = ['fighter', 'cleric', 'mage', 'ranger'].map((c) => hero(c, 3));
  step(`made a party: ${party.map((c) => `${c.name} ${c.hp}/${derived(c).maxHp} HP`).join(', ')}`);
  const allies = party.map((c) => unitFromChar(c, 'ally', { controlled: false }));
  const enemies = ['goblin', 'goblin', 'goblin_archer', 'hobgoblin'].map((id) => unitFromMonster(id, 'enemy', { lvl: 4 }));
  const b = new Battle({ grid: flatGrid(), seed: 7, allies, enemies, inv: [{ id: 'potion_minor', n: 2 }] });
  let turns = 0;
  while (b.state === 'active' && turns++ < 400) { const u = b.next(); if (!u) break; b.runAI(u); b.events.length = 0; await frame(); }
  step(`a battle on Auto: ${b.state} after ${turns} turns, ${allies.filter((u) => u.alive).length} of 4 standing`);
  const w = new World({});
  let solid = 0;
  for (let cx = 9; cx < 11; cx++) for (let cz = 9; cz < 11; cz++) { const c = w.getChunk(cx, cz); for (let i = 0; i < c.data.length; i++) if (c.data[i]) solid++; await frame(); }
  step(`generated 4 chunks of the borderlands: ${solid} blocks`);
  return b.state === 'victory';
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('smoke.mjs')) smoke(console.log).then((won) => console.log(won ? 'passed' : 'the party lost'));
