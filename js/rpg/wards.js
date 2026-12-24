// (owner's rule) The loyal subjects of the Great Tomb of Nazarick. Anyone who serves the Tomb or one of its people,
// killed by a player out in the world (an attack, a fight on the road: not a bout in an arena or on the Ranked Ladder,
// where nobody dies), is raised again by the Sorcerer King in a day or two, and whoever killed them has made an
// enemy of the Tomb (game/game.js wardKilled). The Tomb's own people (data/nazarick_folk.js, the Pleiades,
// Momon) go the way of any of its people you kill (game.js nazarickFallen); these are the others, each from the
// moment the story makes them his (this game's reading of the books):
//   Enri and Nemu Emmot, and Lizzie and Nfirea Bareare, always (owner's rule: from the first day);
//   Princess Renner, from the Night of the Demons (sim/director.js capital_riot), when she is already Demiurge's
//   ally (she has no record in the world anyone can fight: at court she is only spoken to, game/court.js);
//   Enri's goblins, once her horn has called them (goblins);
//   Hamsuke, once Momon has tamed her (hamsuke), and not if you got to her first;
//   the lizardmen of the five tribes, once Cocytus has made the lake his (lizard_second);
//   Gondo Firebeard, once he has gone to E-Rantel as the Sorcerer Kingdom's runesmith (feo_berkana);
//   the Death Knights who keep E-Rantel's streets for him.
// The days and the hours of the raising, and that the Tomb's shadows come for the killer at once, are this game's.
export const LAKE = ['greenclaw', 'smallfang', 'razortail', 'redeye', 'dragontusk'];
const done = (S, id) => S.arcsDone?.[id] != null && S.eventPending?.[id] == null;
export function loyal(S, id) {
  const n = S.npcs?.[id], f = S.flags || {};
  if (id === 'hamsuke') return !!f['hamsuke.gone'] && !f['hamsuke.player'];
  if (id === 'renner') return done(S, 'capital_riot');
  if (!n) return false;
  if (id === 'enri' || id === 'nemu' || id === 'lizzie' || id === 'nfirea') return true;
  if (/^carne_goblin_/.test(id)) return done(S, 'goblins');
  if (n.race === 'lizardman' && LAKE.includes(n.place)) return done(S, 'lizard_second');
  if (id === 'gondo') return !!f['gondo.sorcerer'];
  if (/^dk_patrol_/.test(id)) return true;
  return false;
}
// (owner's rule) Everyone else of Carne Village: the Tomb keeps the village, and whoever kills one of its people loses
// favour with the Tomb for each (game/game.js wardKilled). Nobody raises them again. Those only passing through (Gazef
// and his men, on the day of the raid) are not of the village.
export const carneFolk = (n) => !!n && n.place === 'carne' && !n.mentor && !/^gazef/.test(n.id);
export const CARNE_FAVOR = 40;
// One of them dead by a player's hand and not yet raised (game.js wardKilled keeps them in S.naz.wards): their death
// does not count, for a house team on the ladder either (game/pghouse.js).
export const raising = (S, id) => !!S?.naz?.wards?.[id] || (!!S?.naz?.fallen?.[id] && S.t < S.naz.fallen[id].back);
