// The foreign cities you can walk (rpg/travel.js CITY_MAPS), each its own map with its own generator: Arwintar,
// the Empire's capital (world/arwintar.js), and Re-Estize, the Kingdom's (world/reestize.js). A generator gives
// its plan, its districts (regionName), the road out (exitAt, exitLabel) and the picture for the Map tab.
import { CityGenerator } from './arwintar.js';
import { CapitalGenerator } from './reestize.js';

export const CITY_GENERATORS = { arwintar: CityGenerator, capital: CapitalGenerator };
export function cityGenerator(region, flags = {}) {
  const G = CITY_GENERATORS[region];
  if (!G) throw new Error('No walkable map for ' + region);
  return new G(flags);
}
