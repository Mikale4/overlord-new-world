// Where there is a law to break (the owner's rule: "not every area has guards or a system where wanted matters").
// A price on your head (S.bounty, the "Wanted" line on screen) is kept only where a watch walks the streets to come
// for you and take the fine: E-Rantel, and the six foreign cities. Anywhere else a crime is on your conscience (karma)
// and in the memory of whoever saw it, and nothing more: Hollin Hamlet, the waystation, the lizardmen's villages. In
// Carne Village it is the Tomb that minds (rpg/wards.js, game/game.js wardKilled).
export const LAWFUL = new Set(['erantel', 'capital', 'arwintar', 'argland', 'dwarves', 'theocracy', 'holy']);
export const lawful = (place) => LAWFUL.has(place);
// What an older save still has against you in places with nobody to pay it to: struck off.
export function tidy(S) { for (const p of Object.keys(S.bounty || {})) if (!lawful(p)) delete S.bounty[p]; }
// What you are told before you start on someone here.
export const warning = (place) => (lawful(place) ? 'This is a crime, and people will remember it.' : 'Nobody keeps a watch here, but it will weigh on you, and people will remember it.');
