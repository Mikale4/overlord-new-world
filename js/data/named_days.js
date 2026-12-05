// The Floor Guardians' days and their orders. Every Guardian of the Tomb, and its Overseer, has something to do on
// every day of the game: a day shaped round their duties, and a task in it given by Lord Ainz or by Albedo. Some
// tasks last an hour or two, some the whole day, some several days away from the Tomb. They change from day to day.
//
// What is the story's and what is this game's own:
//  - The story's: who each of them is, what their floor and duties are, and the dated orders marked `canon` (Cocytus
//    against the lizardmen, Shalltear sent out with Sebas and then lost, Demiurge's work in the Royal Capital,
//    Albedo's work for the Sorcerer Kingdom). Their dates follow this game's timeline (sim/director.js).
//  - This game's own: the hours, and every other task. The story says what they do in the Tomb, not when, and gives
//    few of their errands; these are invented, in keeping with their duties.
//
// Nothing here puts anyone anywhere new. Their figures stand only where this game already drew them, and only when
// their day has them there: Cocytus on the Glacier's snow (game/tomb.js), Gargantua in the lake on the captive's
// walk, the twins on the Sixth Floor (data/sixth_folk.js, which takes the days they are away from here). For the rest
// it is what the Tomb's people tell a guest (game/floor.js), the Guardians' page in Lupusregina's list
// (game/dialogue.js), and the rumours some of their work starts in the world (Game.daily).
import { dayOf, hourOf } from '../sim/time.js';

const T = 'task'; // in a Guardian's day: the hours their task of the day fills
const REPORT = [8, 9, 'up in the Throne Room', 'giving the morning report to the Overseer'];

// task: { id, where, doing, by ('Ainz' or 'Albedo'), weight (how often it comes round), days (how long it lasts:
// 1 = the task hours of one day), from/to (the days of the game it can be given on), whole (it fills the whole day,
// not only the task hours), canon (a dated order the story gives), rumor (what people outside hear of it, the day
// it starts), onSnow / inLake (where the figure this game drew for them stands) }.
export const GUARDIAN_DAYS = {
  albedo: {
    name: 'Albedo', day: [[0, 7, 'in her rooms on the Ninth Floor', 'at the night\'s reports'], [7, 9, 'in the Throne Room', 'hearing the Guardians\' reports'], [9, 20, T], [20, 24, 'in the Throne Room', 'going over the day']],
    tasks: [
      { id: 'accounts', where: 'in her office on the Ninth Floor', doing: 'at the Tomb\'s accounts and stores', by: 'Ainz', weight: 3 },
      { id: 'inspect', where: 'going from floor to floor', doing: 'inspecting each floor and its guard', by: 'Ainz', weight: 2 },
      { id: 'one_by_one', where: 'in her office on the Ninth Floor', doing: 'seeing the Guardians one at a time about their work', by: 'Ainz', weight: 2 },
      { id: 'defences', where: 'in the Tomb\'s war room', doing: 'going over the Tomb\'s defences against an attack from outside', by: 'Ainz', weight: 2 },
      { id: 'maids', where: 'on the Ninth Floor', doing: 'reviewing the maids\' rota and the household with the head maid', by: 'Ainz', weight: 1 },
      { id: 'erantel', where: 'in E-Rantel, at the city hall', doing: 'governing the city for the Sorcerer King', by: 'Ainz', weight: 4, from: 170, canon: true,
        rumor: 'the Sorcerer King\'s chief minister holds court in E-Rantel\'s city hall: a beautiful woman in white, with black wings. The clerks are terrified of her, and the city has never been better run.' },
    ] },
  shalltear: {
    name: 'Shalltear Bloodfallen', day: [[0, 6, T], [6, 8, 'in her own rooms on the Second Floor', 'with her Vampire Brides'], REPORT, [9, 18, 'on her floors', 'going about the catacombs'], [18, 20, 'in her own rooms on the Second Floor', 'with her Vampire Brides'], [20, 24, T]],
    tasks: [
      { id: 'traps', where: 'on the First, Second and Third Floors', doing: 'testing the catacombs\' traps one by one', by: 'Albedo', weight: 3 },
      { id: 'brides', where: 'on the Second Floor', doing: 'drilling her Vampire Brides', by: 'Albedo', weight: 2 },
      { id: 'surface', where: 'at the surface, by the Tomb\'s great door', doing: 'keeping watch over the entrance by night', by: 'Ainz', weight: 2 },
      { id: 'tob_hunt', where: 'in the Great Forest of Tob', doing: 'hunting by night for anything strong enough to be worth the Tomb\'s notice', by: 'Ainz', weight: 1, days: 2, whole: true,
        rumor: 'woodcutters at the edge of the Great Forest of Tob saw something pale moving between the trees at night, faster than anything should. Nobody went to look.' },
      { id: 'gates', where: 'out in the world, through her Gates', doing: 'carrying the Tomb\'s goods and people where they are wanted', by: 'Ainz', weight: 2, from: 20 },
      { id: 'out_with_sebas', where: 'out on the roads with Sebas and Solution', doing: 'baiting bandits, to capture any who know the martial arts for the master to study', by: 'Ainz', days: 2, whole: true, from: 10, to: 11, canon: true },
      { id: 'lost', where: 'away', doing: 'and the Tomb will not speak of it', by: 'Ainz', days: 3, whole: true, from: 12, to: 14, canon: true },
      { id: 'forgiven', where: 'in the Throne Room', doing: 'waiting on the master\'s judgment, and forgiven', by: 'Ainz', whole: true, from: 15, to: 15, canon: true },
    ] },
  gargantua: {
    name: 'Gargantua', day: [[0, 24, T]],
    tasks: [
      { id: 'lake', where: 'in the Underground Lake', doing: 'standing where it has always stood', by: 'Ainz', weight: 14, inLake: true },
      { id: 'tested', where: 'out of the lake, in a cavern beyond it', doing: 'being tested against walls of stone built for it to break, at the master\'s order', by: 'Ainz', weight: 1 },
    ] },
  cocytus: {
    name: 'Cocytus', day: [[0, 5, 'in his dome on the Glacier', 'with his weapons'], [5, 8, 'on the snow south of his dome', 'at his drill', 'snow'], REPORT, [9, 20, T], [20, 21, 'on the snow south of his dome', 'standing over his floor', 'snow'], [21, 24, 'in his dome on the Glacier', 'with his weapons']],
    tasks: [
      { id: 'watch', where: 'on the snow south of his dome', doing: 'standing over his floor', by: 'Albedo', weight: 3, onSnow: true },
      { id: 'drill', where: 'on the snow of the Glacier', doing: 'drilling the insect warriors who serve on his floor', by: 'Albedo', weight: 2, onSnow: true },
      { id: 'spar', where: 'down in the Sixth Floor\'s arena', doing: 'sparring with Death Knights, three at a time, at the master\'s order', by: 'Ainz', weight: 2 },
      { id: 'prison', where: 'in the Frozen Prison', doing: 'inspecting the floor\'s cells and their guard', by: 'Albedo', weight: 1 },
      { id: 'lake_army', where: 'at the edge of the Great Lake', doing: 'commanding the army sent against the lizardmen', by: 'Ainz', days: 7, whole: true, from: 30, to: 36, canon: true },
      { id: 'lake_govern', where: 'at the Great Lake', doing: 'governing the lizardmen in the master\'s name', by: 'Ainz', weight: 5, from: 37, after: 'lizard_second', canon: true,
        rumor: 'the lizardmen of the Great Lake have a new master who comes among them: a giant of blue ice with four arms. They say he is fair, and they are terrified of him.' },
      { id: 'lake_ranks', where: 'at the Great Lake', doing: 'training the lizardmen\'s warriors to fight in ranks', by: 'Ainz', weight: 4, from: 37, after: 'lizard_second', canon: true },
    ] },
  aura: {
    name: 'Aura Bella Fiora', home: 'the Sixth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'beasts', where: 'on the Sixth Floor', doing: 'training and keeping its beasts', by: 'Albedo', weight: 14, home: true },
      { id: 'survey', where: 'in the Great Forest of Tob', doing: 'surveying it for beasts worth taking into the Tomb\'s service', by: 'Ainz', days: 2, whole: true, weight: 1, from: 8, away: true,
        rumor: 'a hunter in Carne swears he saw a dark-elf child riding a black wolf the size of a horse along the edge of the Great Forest of Tob.' },
      { id: 'second_base', where: 'in the Great Forest of Tob', doing: 'building a second, hidden stronghold for the Tomb, with dragonkin to do the heavy work', by: 'Ainz', days: 2, whole: true, weight: 5, from: 8, to: 40, canon: true, away: true,
        rumor: 'trappers say something is being built deep in the Great Forest of Tob: they hear stone being cut at night, and something big flying over the trees.' },
      { id: 'hide_base', where: 'in the Great Forest of Tob', doing: 'hiding the stronghold she built there, and strengthening it', by: 'Ainz', whole: true, weight: 1, from: 41, canon: true, away: true },
      { id: 'hills', where: 'in the hills to the north', doing: 'scouting the land, mapping where things live', by: 'Ainz', whole: true, weight: 1, from: 8, away: true },
    ] },
  mare: {
    name: 'Mare Bello Fiore', home: 'the Sixth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'forest', where: 'on the Sixth Floor', doing: 'tending its forest', by: 'Albedo', weight: 14, home: true },
      { id: 'hill', where: 'outside the Tomb', doing: 'raising a hill of earth and grass over its walls', by: 'Ainz', days: 8, whole: true, from: 0, to: 7, canon: true, away: true },
      { id: 'mend_hill', where: 'outside the Tomb', doing: 'mending the hill over its walls where the rain has worn it', by: 'Albedo', whole: true, weight: 1, from: 10, away: true },
      { id: 'fields', where: 'in the Sorcerer Kingdom\'s farmland', doing: 'working the soil of fields left empty by the war', by: 'Ainz', whole: true, weight: 1, from: 172, away: true,
        rumor: 'fields west of E-Rantel that lay fallow since the war were turned and sown in one night. Nobody saw a plough.' },
    ] },
  demiurge: {
    name: 'Demiurge', day: [[0, 24, T]],
    tasks: [
      { id: 'surroundings', where: 'out in the lands round the Tomb', doing: 'surveying them for the master, by night', by: 'Ainz', weight: 3, to: 29 },
      { id: 'farm', where: 'abroad, at his ranch in the Abelion Hills', doing: 'seeing to the parchment for the Tomb\'s scrolls', by: 'Ainz', weight: 4, days: 2, from: 30, canon: true },
      { id: 'study', where: 'in his study on the Seventh Floor', doing: 'planning, and writing it all down', by: 'Ainz', weight: 2 },
      { id: 'reports', where: 'in the Throne Room and with the Overseer', doing: 'giving his reports in person', by: 'Albedo', weight: 1 },
      { id: 'nobles', where: 'abroad, in the Kingdom', doing: 'watching its nobles, and learning which can be bought', by: 'Ainz', weight: 2, days: 2, from: 20 },
      { id: 'capital', where: 'abroad, in the Kingdom\'s Royal Capital', doing: 'on an operation for the master', by: 'Ainz', days: 20, from: 40, to: 59, canon: true },
      { id: 'kingdom_plans', where: 'in E-Rantel', doing: 'advising on the government of the new kingdom', by: 'Ainz', weight: 2, from: 170, canon: true },
    ] },
  victim: {
    name: 'Victim', day: [[0, 24, T]],
    tasks: [
      { id: 'deep', where: 'deep in the Eighth Floor', doing: 'where guests are not taken', by: 'Ainz', weight: 5 },
      { id: 'stair', where: 'on the Eighth Floor, by the way down from the Seventh', doing: 'keeping silent watch on the stair', by: 'Albedo', weight: 2 },
      { id: 'assembly', where: 'up in the Throne Room', doing: 'at the assembly of the Guardians', by: 'Albedo', weight: 1 },
    ] },
  pandora: {
    name: 'Pandora\'s Actor', day: [[0, 24, T]],
    tasks: [
      { id: 'keep', where: 'in the Treasury, beyond the black door', doing: 'keeping it', by: 'Ainz', weight: 4 },
      { id: 'catalogue', where: 'in the Treasury', doing: 'cataloguing its magic items, shelf by shelf', by: 'Ainz', weight: 2 },
      { id: 'rehearse', where: 'in the Treasury', doing: 'rehearsing the forms of the Forty-One, one after another', by: 'Ainz', weight: 1 },
      { id: 'abroad', where: 'away from the Tomb', doing: 'on the master\'s business, which the Tomb does not discuss', by: 'Ainz', weight: 1, from: 16, days: 2 },
    ] },
  neuronist: { name: 'Neuronist Painkill', day: [[0, 24, 'in the Frozen Prison', 'at her work']], tasks: [] },
  // Not Guardians, but out in the world on the master's business, as the story sends them.
  sebas: {
    name: 'Sebas Tian', home: 'on the Ninth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'household', where: 'on the Ninth Floor', doing: 'running the household of the Tomb', by: 'Ainz', weight: 10, home: true },
      { id: 'stores', where: 'on the Ninth Floor', doing: 'going through the Tomb\'s stores and cellars with the Head Chef', by: 'Albedo', weight: 3, home: true },
      { id: 'drill', where: 'on the Ninth Floor', doing: 'drilling the Pleiades in their duties, one at a time', by: 'Albedo', weight: 3, home: true },
      { id: 'road', where: 'out on the roads with Shalltear and Solution', doing: 'playing an old butler to a spoiled young lady, as bait for bandits', by: 'Ainz', days: 2, whole: true, from: 10, to: 11, canon: true, away: true },
      { id: 'capital', where: 'in the Royal Capital', doing: 'keeping a house there as a rich merchant\'s butler, and gathering what is known of the Kingdom for the master', by: 'Ainz', days: 47, whole: true, from: 12, to: 58, canon: true, away: true },
      { id: 'city_house', where: 'in E-Rantel', doing: 'seeing to the Sorcerer King\'s household in the city', by: 'Ainz', weight: 1, from: 171 },
    ] },
  solution: {
    name: 'Solution Epsilon', home: 'on the Ninth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'pleiades', where: 'on the Ninth Floor', doing: 'at her duties among the Pleiades', by: 'Albedo', weight: 10, home: true },
      { id: 'guestrooms', where: 'on the Ninth Floor', doing: 'keeping the guest rooms ready, and seeing who has been in them', by: 'Albedo', weight: 3, home: true },
      { id: 'watch', where: 'on the Ninth Floor', doing: 'keeping the watch on the stair down from the Eighth', by: 'Albedo', weight: 3, home: true },
      { id: 'road', where: 'out on the roads with Shalltear and Sebas', doing: 'playing a spoiled young lady with a full purse, as bait for bandits', by: 'Ainz', days: 2, whole: true, from: 10, to: 11, canon: true, away: true },
      { id: 'capital', where: 'in the Royal Capital', doing: 'playing a wealthy merchant\'s daughter beside Sebas, and listening for what the Kingdom lets slip', by: 'Ainz', days: 47, whole: true, from: 12, to: 58, canon: true, away: true },
    ] },
  narberal: {
    name: 'Narberal Gamma', home: 'on the Ninth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'pleiades', where: 'on the Ninth Floor', doing: 'at her duties among the Pleiades', by: 'Albedo', weight: 1, to: 2, home: true },
      { id: 'nabe', where: 'in E-Rantel and on the road', doing: 'travelling with Momon as the adventurer Nabe', by: 'Ainz', weight: 1, from: 3, canon: true },
    ] },
  lupusregina: {
    name: 'Lupusregina Beta', home: 'on the Ninth Floor', day: [[0, 24, T]],
    tasks: [
      { id: 'pleiades', where: 'on the Ninth Floor', doing: 'at her duties among the Pleiades', by: 'Albedo', weight: 1, to: 8, home: true },
      { id: 'carne', where: 'in Carne Village', doing: 'watching over it for the master, seen only when she wants to be', by: 'Ainz', weight: 1, from: 9, canon: true },
    ] },
};
// Kept for what reads it as the list of whose days these are.
export const NAMED_DAYS = GUARDIAN_DAYS;
// The Floor Guardians and their Overseer, in the order the Guardians' page lists them.
export const GUARDIANS = ['albedo', 'shalltear', 'gargantua', 'cocytus', 'aura', 'mare', 'demiurge', 'victim', 'pandora'];
// and those of the Tomb the story sends out into the world on the master's business
export const ABROAD = ['sebas', 'solution', 'narberal', 'lupusregina'];

// A small hash: the same Guardian on the same day always gets the same task.
const hash = (s, d) => { let h = 2166136261 ^ d; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const fits = (k, d) => (k.from == null || d >= k.from) && (k.to == null || d <= k.to);

// Each Guardian's orders from day 0 on, worked out as far as asked and kept: [{ task, start, end }].
const BOOK = {};
export function orderOn(id, day) {
  const G = GUARDIAN_DAYS[id];
  if (!G || !G.tasks.length || day < 0) return null;
  const book = (BOOK[id] ||= []);
  let next = book.length ? book[book.length - 1].end + 1 : 0;
  while (next <= day) {
    // a dated order of the story's comes first; otherwise the day's pick, by weight, among what can be given
    const fixed = G.tasks.find((k) => k.canon && !k.weight && fits(k, next));
    let task = fixed;
    if (!task) {
      const can = G.tasks.filter((k) => k.weight && fits(k, next));
      const total = can.reduce((a, k) => a + k.weight, 0);
      let r = hash(id, next) * total;
      task = can.find((k) => (r -= k.weight) < 0) || can[0];
    }
    let len = task.days || 1;
    // a task of several days stops short of the next dated order
    const stop = G.tasks.filter((k) => k.canon && !k.weight && k !== task && k.from > next).map((k) => k.from - 1);
    const end = Math.min(next + len - 1, ...stop, task.to ?? Infinity);
    book.push({ task, start: next, end });
    next = end + 1;
  }
  return book.find((o) => day >= o.start && day <= o.end);
}
// The order of a day, given what has happened (arcs: S.arcsDone): a task that follows an event of the timeline
// (after: its id; Cocytus trains the lizardmen only once they have submitted) is not given before that event, and the
// Guardian keeps to their own floor instead.
export function orderFor(id, day, arcs) {
  const o = orderOn(id, day);
  if (!o?.task.after || !arcs || arcs[o.task.after] != null) return o;
  const home = GUARDIAN_DAYS[id].tasks.find((k) => k.weight && !k.after && !k.canon && fits(k, day)) || GUARDIAN_DAYS[id].tasks[0];
  return { task: home, start: day, end: day };
}
// What a Guardian is doing at a moment: [where, doing, task (or null), order].
export function namedAt(id, t, arcs) {
  const G = GUARDIAN_DAYS[id];
  if (!G) return null;
  const day = dayOf(t), h = hourOf(t), o = orderFor(id, day, arcs), slot = G.day.find(([a, b]) => h >= a && h < b) || G.day[0];
  if (o && (o.task.whole || slot[2] === T)) return [o.task.where, o.task.doing, o.task, o];
  if (slot[2] === T) return [G.home || 'in the Tomb', 'about their duties', null, o];
  return [slot[2], slot[3], null, o];
}
// "Now, as the Tomb's people tell it: on the snow south of his dome, at his drill." (null: not one of these)
export function namedNow(id, t, arcs) {
  const w = namedAt(id, t, arcs);
  return w ? `Now, as the Tomb's people tell it: ${w[0]}, ${w[1]}.` : null;
}
// The order of the day, in words: "Lord Ainz's order: governing the lizardmen in the master's name, at the Great
// Lake (today and 2 more days)".
export function orderWords(id, t, arcs) {
  const o = orderFor(id, dayOf(t), arcs);
  if (!o) return null;
  const left = o.end - dayOf(t);
  return `${o.task.by === 'Ainz' ? 'Lord Ainz\'s order' : 'The Overseer\'s order'}${o.task.canon ? ' (as in the story)' : ''}: ${o.task.doing}, ${o.task.where}${left > 0 ? ` (today and ${left} more day${left > 1 ? 's' : ''})` : ' (today)'}.`;
}
// Where the figures this game drew stand: Cocytus on the Glacier's snow, Gargantua in the lake.
export function cocytusOnSnow(t, arcs) {
  const G = GUARDIAN_DAYS.cocytus, h = hourOf(t), slot = G.day.find(([a, b]) => h >= a && h < b), o = orderFor('cocytus', dayOf(t), arcs);
  if (o?.task.whole) return !!o.task.onSnow;
  return slot[2] === T ? !!o?.task.onSnow : slot[4] === 'snow';
}
export const gargantuaInLake = (t) => !!orderOn('gargantua', dayOf(t))?.task.inLake;
// The days a Guardian is away from their floor on an order (for data/sixth_folk.js): [[first, last, where], ...].
export function awayDays(id, last = 720) {
  const out = [];
  for (let d = 0; d <= last; d++) {
    const o = orderOn(id, d);
    if (o?.task.away && o.start === d) out.push([o.start, o.end, `${o.task.where}, ${o.task.doing}`]);
  }
  return out;
}
// The rumours their work starts in the world, on the day it starts (Game.daily): [{ id, text }].
export function ordersStarting(day, arcs) {
  const out = [];
  for (const id of [...GUARDIANS, ...ABROAD]) {
    const o = orderFor(id, day, arcs);
    if (o?.start === day && o.task.rumor) out.push({ id: `guardian_${id}_${o.task.id}`, text: o.task.rumor, who: id });
  }
  return out;
}
