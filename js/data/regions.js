// Lands beyond the edges of the map. Caravans trade with them; the player can travel there by the edge roads.
// wants: price multipliers for what they buy (by market category); sells: what is cheap there (item id -> price multiplier).
export const REGIONS = {
  capital: {
    name: 'Re-Estize', full: 'Re-Estize, the royal capital of the Kingdom', nation: 'kingdom', edge: 'edge_w', days: 6, danger: 0.18,
    wants: { magic: 1.35, potion: 1.3, hide: 1.2, ore: 1.15 }, sells: { salt: 0.5, wine: 0.65, cloth: 0.7 },
    desc: 'The old royal capital: crowded, rich and rotten. The royal faction and the Noble faction scheme against each other in its palaces.',
  },
  arwintar: {
    name: 'Arwintar', full: 'Arwintar, capital of the Baharuth Empire', nation: 'empire', edge: 'edge_e', days: 7, danger: 0.3,
    wants: { herb: 1.4, hide: 1.3, food: 1.15, potion: 1.2 }, sells: { fine_silk: 0.5, glassware: 0.5, steel_ingot: 0.7, wine: 0.75 },
    desc: 'The Bloody Emperor\'s capital: clean streets, a professional army, the Imperial Magic Academy and an arena where workers fight for gold.',
  },
  theocracy: {
    name: 'the Holy City', full: 'the Holy City of the Slane Theocracy', nation: 'theocracy', edge: 'edge_s', days: 11, danger: 0.22, humansOnly: true,
    wants: { magic: 1.25, weapon: 1.2, armor: 1.2 }, sells: { spices: 0.5, wine: 0.6 },
    desc: 'The heart of the faith of the Six Great Gods. Non-humans are not tolerated within its walls.',
  },
  dwarves: {
    name: 'Feo Jera', full: 'Feo Jera, the capital of the Dwarf Kingdom in the Azerlisia Mountains', nation: null, edge: 'mountains', days: 9, danger: 0.4,
    wants: { food: 1.7, herb: 1.5, hide: 1.2 }, sells: { iron_ingot: 0.55, steel_ingot: 0.55, dwarf_ale: 0.5, mithril_ore: 0.75 },
    desc: 'The dwarves\' capital, in a great cavern beyond the Great Rift, short of food and harried by the quagoa of the deep tunnels.',
  },
  argland: {
    name: 'the Council State', full: 'the Argland Council State', nation: 'argland', edge: 'edge_e', days: 16, danger: 0.35,
    wants: { magic: 1.5, potion: 1.3, food: 1.1 }, sells: { fine_silk: 0.6, spices: 0.65, gemstone: 0.8 },
    desc: 'A federation of many races ruled by a council, among them the Platinum Dragon Lord. Wary of beings from beyond the world.',
  },
  // The Roble Holy Kingdom (the books' land; see sim/society.js). The road there runs west through the Kingdom; the
  // town at its end, Elmsport, and everything in it are this game's.
  holy: {
    name: 'the Holy Kingdom', full: 'Elmsport, a walled port town in the south of the Roble Holy Kingdom', nation: 'holy', edge: 'edge_w', days: 14, danger: 0.28,
    wants: { weapon: 1.3, armor: 1.3, potion: 1.35, food: 1.2 }, sells: { holy_water: 0.6, holy_symbol: 0.7, salt: 0.6 },
    desc: 'A peninsula kingdom of paladins and priests, walled off from the demi-human tribes of the Abelion Hills by its Great Wall. Elmsport is a harbour town in its quieter south.',
  },
};
// Goods cheap at the settlements on this map (bought as return cargo).
export const LOCAL_GOODS = {
  erantel: { potion_minor: 0.85, iron_ingot: 0.85, cloth: 0.8 },
  carne: { wheat: 0.6, wood: 0.6, enfine_herb: 0.7 },
  hollin: { wheat: 0.55, raw_meat: 0.7, wolf_pelt: 0.8, boar_hide: 0.8 },
  waystation: { ale: 0.7, rations: 0.8 },
  greenclaw: { raw_meat: 0.6, bone: 0.6, silk: 0.8 },
};
export const TOWN_NAMES = { erantel: 'E-Rantel', carne: 'Carne Village', hollin: 'Hollin Hamlet', waystation: 'the Roadside Waystation', greenclaw: 'Green Claw Village' };
