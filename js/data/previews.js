// The floating previews (render/previews.js): where you set out for a land beyond the borderlands, a see-through picture
// of it turns in the air, so nobody walks past the way there without knowing it is a place. Each stands on a view stone
// (world/props.js VIEW_STONE; game.js viewStone is what using it does), but for Thistlewick's, which stands over the
// trail's own signpost, and the two inside Thistlewick, over her own streets. This game's own invention.
//   map: the map it stands on (Game.mapKey)      x, z: where      size: how wide it is, in metres      up: how high its
//   middle floats      tint: its light (tone: how far its colours lean to it)      model: assets/views/<model>.bin.gz (tools/bake_views.mjs), if not its id
import { REGIONS } from './regions.js';
import { TT_TRAIL, TT_PLACES } from '../world/thistlewick.js';

const tt = (x, z) => ({ map: 'tt_town', x: TT_PLACES.town.O[0] + x, z: TT_PLACES.town.O[1] + z, bare: true });
export const PREVIEWS = {
  tt_town: { map: 'world', x: TT_TRAIL.sign[0] + 1, z: TT_TRAIL.sign[1] + 0.5, bare: true, size: 11, up: 7.2, tint: 0xc9a0ff, cards: true, title: 'Thistlewick', sub: `Trap Trick's own country · ${TT_TRAIL.hours} hours down this trail` },
  capital: { map: 'world', x: 18.5, z: 702.5, size: 10.5, up: 6.6, tint: 0xff9a8a, region: 'capital', title: 'Re-Estize', sub: 'the royal capital of the Kingdom' },
  holy: { map: 'world', x: 18.5, z: 723.5, size: 9.5, up: 6.2, tint: 0xfff0c0, region: 'holy', title: 'The Holy Kingdom', sub: 'the port of Elmsport' },
  arwintar: { map: 'world', x: 1003.5, z: 678.5, size: 10.5, up: 6.6, tint: 0x8fb8ff, region: 'arwintar', title: 'Arwintar', sub: 'the capital of the Baharuth Empire' },
  argland: { map: 'world', x: 1003.5, z: 703.5, size: 10, up: 6.4, tint: 0x9be0a0, region: 'argland', title: 'The Council State', sub: 'the Council City of Argland' },
  theocracy: { map: 'world', x: 602.5, z: 1008.5, size: 10, up: 6.6, tint: 0xffe48f, region: 'theocracy', title: 'The Slane Theocracy', sub: 'the Holy City of the Six' },
  dwarves: { map: 'world', x: 714.5, z: 80.5, size: 11, up: 6.6, tint: 0xffb870, tone: 0.4, region: 'dwarves', title: 'Feo Jera', sub: 'the dwarves\' city under the mountains' },
  land: { map: 'world', x: 752.5, z: 699.5, size: 7, up: 5.6, tint: 0xb8f0c0, title: 'Land of your own', sub: 'the clerk in the city hall sells the charters' },
  holy_north: { map: 'holy', x: 174.5, z: 94.5, size: 9, up: 6.2, tint: 0xbfe0ff, title: 'The north', sub: 'two days up the coast road' },
  tt_farm: { ...tt(0, 22), size: 6, up: 7, tint: 0xffd9a0, title: 'Reiner\'s farm', sub: 'down the lane from the south gate' },
  tt_academy: { ...tt(54, -6), size: 7, up: 5.8, tint: 0xa0c8ff, title: 'The Mage Academy', sub: 'up the road to the east' },
};
for (const [id, V] of Object.entries(PREVIEWS)) { V.id = id; V.model ||= id; }

const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'];
/** What a preview says under it now: { title, sub, shut }, or null when there is nothing left to show there.
 *  closed(region): why its gates are shut, if they are (rpg/careers.js regionClosed). */
export function previewWords(V, S, closed = () => null) {
  if (V.region) {
    if (V.region === 'capital' && S.flags?.['kingdom.fallen']) return null; // (the story burned it)
    const R = REGIONS[V.region], shut = !!closed(V.region);
    return { title: V.title, sub: shut ? 'its gates are shut for now' : `${V.sub} · ${NUM[R.days] || R.days} days by road`, shut };
  }
  if (V.id === 'land' && S.estate) return { title: S.estate.name || 'Your land', sub: 'use the stone to take the road there', shut: false };
  return { title: V.title, sub: V.sub, shut: false };
}
/** The previews on one map. */
export const previewsOn = (map) => Object.values(PREVIEWS).filter((V) => V.map === map);

/** The marks of the ways out for the borderlands' map: one to a spot, { x, z, tint, name }, those side by side as one. */
export function waysOut(S, closed) {
  const out = [];
  for (const V of previewsOn('world')) {
    const W = V.id !== 'land' && previewWords(V, S, closed);
    if (!W) continue;
    const by = out.find((o) => Math.hypot(o.x - V.x, o.z - V.z) < 40);
    if (by) { by.name += ' · ' + W.title; by.x = (by.x + V.x) / 2; by.z = (by.z + V.z) / 2; } else out.push({ x: V.x, z: V.z, tint: V.tint, name: W.title });
  }
  return out;
}
