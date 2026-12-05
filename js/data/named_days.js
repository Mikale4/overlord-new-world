// The days of the story's people who stand somewhere in this game (game/tomb.js puts them in the Ice Prison, by the
// lake and in the Throne Room), as the Tomb's people tell a guest about them. The hours are this game's own: the
// story says what each of them does in the Tomb, not when. Nothing here puts anyone anywhere new. Their figures
// stand only where they stood before, and the routine only decides whether they are there (Cocytus on the snow) and
// what the Tomb's own residents say when a guest asks where they are (game/floor.js).
//
// days: [[from hour, to hour, where, doing], ...], covering the whole day.
export const NAMED_DAYS = {
  cocytus: [[0, 5, 'in his dome on the Glacier', 'with his weapons'], [5, 8, 'on the snow south of his dome', 'at his drill'],
    [8, 9, 'up in the Throne Room', 'giving his report to the Overseer'], [9, 21, 'on the snow south of his dome', 'standing over his floor'],
    [21, 24, 'in his dome on the Glacier', 'with his weapons']],
  neuronist: [[0, 24, 'in the Frozen Prison', 'at her work']],
  gargantua: [[0, 24, 'in the Underground Lake', 'standing where it has always stood']],
  albedo: [[0, 7, 'in her rooms on the Ninth Floor', 'at the night\'s reports'], [7, 9, 'in the Throne Room', 'hearing the Guardians\' reports'],
    [9, 20, 'in her office on the Ninth Floor', 'running the Tomb'], [20, 24, 'in the Throne Room', 'going over the day']],
  shalltear: [[0, 8, 'on her floors', 'going about the catacombs'], [8, 9, 'up in the Throne Room', 'giving her report to the Overseer'],
    [9, 24, 'in her own rooms on the Second Floor', 'where guests are not taken']],
  demiurge: [[0, 24, 'abroad', 'on the master\'s business; his floor keeps itself while he is away']],
  victim: [[0, 24, 'on the Eighth Floor', 'where guests are not taken']],
  pandora: [[0, 24, 'in the Treasury, beyond the black door', 'keeping it']],
};
export function namedAt(id, h) {
  const d = NAMED_DAYS[id];
  return d ? d.find(([a, b]) => h >= a && h < b) || d[0] : null;
}
// "Now, as the Tomb's people tell it: on the snow south of his dome, at his drill." (null: not one of these)
export function namedNow(id, h) {
  const w = namedAt(id, h);
  return w ? `Now, as the Tomb's people tell it: ${w[2]}, ${w[3]}.` : null;
}
// Whether Cocytus stands on the snow of the Glacier at an hour (game/tomb.js puts his figure there only then).
export const cocytusOnSnow = (h) => /on the snow/.test(namedAt('cocytus', h)[2]);
