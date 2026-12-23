// Build pictures (render/thumbs.js): every building on the land stands on a lot as the land draws it, and every
// lair room and guild room has a furnished room drawn for it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lotPicture } from '../js/world/estate.js';
import { Painter } from '../js/world/structures.js';
import { WORLD } from '../js/world/geo.js';
import { BUILDINGS } from '../js/rpg/estate.js';
import { ROOM_ORDER } from '../js/rpg/lair.js';
import { ORDER } from '../js/rpg/guildbase.js';

const { CS, H } = WORLD;
const chunk = (cx, cz) => ({ cx, cz, data: new Uint8Array(CS * CS * H), biome: new Uint8Array(CS * CS), heights: new Int16Array(CS * CS), part: new Uint16Array(CS * CS), top: new Int16Array(CS * CS), version: 0 });

test('every building on the land has its finished look to draw, inside its picture chunk', () => {
  for (const k of Object.keys(BUILDINGS)) {
    const s = lotPicture(7, k);
    assert.ok(s && typeof s.paint === 'function', k);
    const c = chunk(1, 2);
    s.paint(new Painter(c), {});
    assert.ok(c.data.some((b) => b), `${k} paints something`);
  }
});

test('every lair room and guild room has a picture', () => {
  const src = readFileSync(new URL('../js/render/thumbs.js', import.meta.url), 'utf8');
  const block = (name) => src.slice(src.indexOf(`const ${name} = {`), src.indexOf('};', src.indexOf(`const ${name} = {`)));
  for (const id of ROOM_ORDER) assert.match(block('LAIR'), new RegExp(`\\n  ${id}: `), `lair ${id}`);
  for (const id of ORDER) assert.match(block('GUILD'), new RegExp(`\\n  ${id}: `), `guild ${id}`);
});
