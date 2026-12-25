// unitFromMonster (rpg/combat.js), for a module combat.js itself brings in: filled when combat.js has loaded.
let make = null;
export const setMaker = (f) => { make = f; };
export const unitFromMonsterLate = (...a) => make(...a);
