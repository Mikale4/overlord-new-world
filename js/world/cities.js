// The foreign cities you can walk (rpg/travel.js CITY_MAPS), each its own map with its own generator: Arwintar,
// the Empire's capital (world/arwintar.js), and Re-Estize, the Kingdom's (world/reestize.js). A generator gives
// its plan, its districts (regionName), the road out (exitAt, exitLabel) and the picture for the Map tab. The Holy
// City of the Theocracy (world/holycity.js) and the city of the Argland Council State (world/councilcity.js) are built
// on what they share (world/citymap.js), and so is Feo Jera, the dwarves' city in a cavern (world/dwarfcity.js).
import { CityGenerator } from './arwintar.js';
import { CapitalGenerator } from './reestize.js';
import { TombGenerator } from './tomb.js';
import { HolyCityGenerator } from './holycity.js';
import { CouncilCityGenerator } from './councilcity.js';
import { FeoJeraGenerator } from './dwarfcity.js';
import { FeoBerkanaGenerator } from './berkana.js';
import { NorthGenerator } from './roble.js';
import { ElmsportGenerator } from './elmsport.js';

// (and the north of the Holy Kingdom, world/roble.js, ridden to from Elmsport, world/elmsport.js: walked once the
// class overhaul is on, a town on the menu until then;
// and the inside of the Great Tomb of Nazarick, world/tomb.js, and Feo Berkana, the dwarves' lost capital,
// world/berkana.js: maps of their own you are only ever brought into)
export const CITY_GENERATORS = { holy_north: NorthGenerator, holy: ElmsportGenerator, arwintar: CityGenerator, capital: CapitalGenerator, theocracy: HolyCityGenerator, argland: CouncilCityGenerator, dwarves: FeoJeraGenerator, nazarick: TombGenerator, berkana: FeoBerkanaGenerator };
export function cityGenerator(region, flags = {}) {
  const G = CITY_GENERATORS[region];
  if (!G) throw new Error('No walkable map for ' + region);
  return new G(flags);
}
