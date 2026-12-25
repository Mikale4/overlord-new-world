// The mentors' tests load a stylesheet of their own (css/trials.css) into the running game, and it stays: a rule in it
// for a bare name ('.slot') restyled the equipment slots of everyone who had sat a test. Every rule in it must keep to
// the tests' own screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('no rule in the mentors\' tests\' stylesheet reaches the rest of the game', () => {
  const s = readFileSync(new URL('../css/trials.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const bare = [];
  for (const m of s.matchAll(/([^{}]+)\{/g)) for (const sel of m[1].split(',').map((x) => x.trim())) if (sel && !sel.startsWith('@') && !/^(from|to|[\d.]+%)$/.test(sel) && !/(\.trial\b|\.trialon\b|\.tr-)/.test(sel)) bare.push(sel);
  assert.deepEqual(bare, []);
});
