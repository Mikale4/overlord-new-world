// The people of Arwintar (world/arwintar.js): the Imperial Knights at the gates and the plaza, the merchants
// of the four plaza stalls, the Academy's staff and students, the armourer, the arena master and his crowds,
// the coachmaster, workers for hire at the inn, and a family or two in every house. They are created the first
// time you arrive and kept in the save like everyone else, with `place: 'arwintar'` and `city: 'arwintar'`, so
// they are only ever embodied while you are in the city (game/entities.js).
import { RNG, hashStr } from '../core/math.js';
import { ROLE_INFO } from './npcs.js';

const FIRST_M = ['Aldric', 'Bertolf', 'Corvin', 'Dietmar', 'Edvard', 'Falko', 'Gunnar', 'Helmut', 'Isidor', 'Jurgen', 'Konstantin', 'Leopold', 'Maximilian', 'Norbert', 'Ortwin', 'Reinald', 'Siegmund', 'Tobias', 'Ulrich', 'Valentin', 'Wenzel', 'Adelbert', 'Benedikt', 'Clemens', 'Emmerich'];
const FIRST_F = ['Adelheid', 'Brunhild', 'Cordula', 'Dorothea', 'Elisabeth', 'Friederike', 'Gertrud', 'Hedwig', 'Irene', 'Josefine', 'Kunigunde', 'Luise', 'Mechthild', 'Ottilie', 'Rosalind', 'Sabine', 'Theresia', 'Walburga', 'Amalia', 'Gisela', 'Henrike', 'Leonore', 'Viktoria'];
const FAMILY = ['Aschenbach', 'Brandt', 'Dornfeld', 'Eisenhart', 'Falkenrath', 'Grauwald', 'Hohenfels', 'Kettler', 'Lindqvist', 'Mauritz', 'Nordheim', 'Osterholt', 'Reinhardt', 'Silberstein', 'Tannenberg', 'Vossberg', 'Weissmann', 'Zollern', 'Rennecke', 'Stahl', 'Kronauer'];

export const CITY_TITLES = {
  knight: 'Imperial Knight', guardsman: 'Imperial Guard', registrar: 'Academy Registrar', student: 'Academy Student', armourer: 'Imperial Armourer',
  arena: 'Arena Master', coach: 'Coachmaster', worker: 'Worker', spectator: 'Arena-goer', citizen: 'Citizen', clerk: 'Imperial Clerk', craftsman: 'Craftsman',
};

const KNIGHT_LOOK = { armor: 'plate', armorCol: 0xb89a4a, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0x2a2f6a };
const GUARD_LOOK = { armor: 'chain', armorCol: 0x6a6f80, helm: 'helm', weapon: 'spear', metal: 'steel', cape: 0x2a2f6a };

// Build Arwintar's people from its plan. Deterministic.
export function buildCityRoster(plan, region = 'arwintar', seed = 7713) {
  const rng = new RNG(seed ^ hashStr(region));
  const B = plan.buildings, M = plan.meta;
  const npcs = {};
  const name = (sex, fam = rng.pick(FAMILY)) => `${rng.pick(sex === 'f' ? FIRST_F : FIRST_M)} ${fam}`;
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager;
    const r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(30 + lvl * lvl * 8 * r.float(0.5, 1.5)),
      karma: 50, title: info.title, sched: info.sched, traits: [], place: region, city: region, ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const sexOf = (p = 0.5) => (rng.chance(p) ? 'f' : 'm');

  // The Singing Apple Pavilion
  if (B.arw_inn) {
    add({ id: 'arw_innkeeper', name: name('m'), sex: 'm', role: 'innkeeper', home: 'arw_inn', bed: 0, work: 'arw_inn:work', look: { shirt: 0xe8e0d0, apron: true, hair: 0x3a2a1a }, lvl: 6,
      bio: 'Keeps the Singing Apple Pavilion by the plaza: clean rooms, Imperial wine, and no brawling under his roof.' });
    add({ id: 'arw_server', name: name('f'), sex: 'f', role: 'barmaid', home: 'arw_inn', bed: 0, work: 'arw_inn:customer', look: { shirt: 0x8a2a3a, hairStyle: 2 } });
  }
  // The four plaza stalls: what they sell is the city market (rpg/travel.js CITY_SHOPS.arwintar.market)
  const wares = ['silks and glass from the south', 'Imperial wine and southern spices', 'steel from the Imperial foundries', 'potions from the Academy\'s alchemists'];
  (M.market?.stalls || []).forEach((s, i) => {
    const sex = sexOf();
    add({ id: `arw_stall_${i}`, name: name(sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 0, shirt: [0x6a4a8a, 0x8a5a2a, 0x4a5a6a, 0x3a6a4a][i] },
      bio: `Sells ${wares[i % wares.length]} from a stall on the Central Plaza.` });
  });
  // The Imperial Magic Academy
  if (B.arw_academy) {
    add({ id: 'arw_registrar', name: name('f'), sex: 'f', role: 'mage', title: CITY_TITLES.registrar, home: 'arw_academy', bed: 0, work: 'arw_academy:work', venue: 'academy',
      look: { armor: 'robe', armorCol: 0x2a3a6a, hair: 0x8a8a8a, hairStyle: 0 }, lvl: 16,
      bio: 'Registrar of the Imperial Magic Academy. She sells the Academy\'s spellbooks and scrolls to anyone who can pay, and buys magic goods for its collections.' });
    for (let i = 0; i < 2; i++) {
      const sex = i ? 'f' : 'm';
      add({ id: `arw_student_${i}`, name: name(sex), sex, role: 'mage', title: CITY_TITLES.student, sched: 'villager', home: houseFor(B, i), bed: 0, look: { armor: 'robe', armorCol: 0x3a4a7a, scale: 0.95 }, lvl: 4 + i,
        bio: 'A student of the Imperial Magic Academy, a first-tier caster with ambitions.' });
    }
  }
  // The Imperial Armoury
  if (B.arw_armoury) add({ id: 'arw_armourer', name: name('m'), sex: 'm', role: 'smith', title: CITY_TITLES.armourer, home: 'arw_armoury', bed: 0, work: 'arw_armoury:work', venue: 'armoury',
    look: { apron: true, beard: true, bulky: true }, lvl: 9, bio: 'Forges for the Imperial Knights, and sells what the Knights do not need to anyone with the coin.' });
  // The arena
  if (M.arena) {
    add({ id: 'arw_arenamaster', name: name('m'), sex: 'm', role: 'clerk', title: CITY_TITLES.arena, sched: 'official', home: houseFor(B, 3), bed: 0, workAt: M.arena.gate, venue: 'arena',
      look: { shirt: 0x7a1a1a, cape: 0x3a1a1a, beard: true }, lvl: 12, bio: 'Matches fighters for the Imperial Arena. He has an eye for who will win, and for who the crowd will pay to see lose.' });
    for (let i = 0; i < 10; i++) {
      const sex = sexOf();
      add({ id: `arw_crowd_${i}`, name: name(sex), sex, role: 'villager', title: CITY_TITLES.spectator, sched: 'arena', seat: (i * 11) % M.arena.seats.length, home: houseFor(B, 6 + i), bed: i % 2 });
    }
  }
  // The coach station
  if (M.coach) add({ id: 'arw_coachmaster', name: name('m'), sex: 'm', role: 'clerk', title: CITY_TITLES.coach, sched: 'official', home: 'arw_coach', workAt: M.coach.work, venue: 'home',
    look: { shirt: 0x4a3a2a, hat: true }, lvl: 4, bio: 'Runs the Imperial post coaches from the West Gate to the Kingdom border and back.' });
  // The Imperial Knights: two at the West Gate, two on the plaza, two at the palace, one at the arena, one at the Academy
  const posts = M.posts || [];
  for (let i = 0; i < posts.length; i++) {
    const knight = i % 3 !== 2, sex = rng.chance(0.15) ? 'f' : 'm';
    add({ id: `arw_knight_${i}`, name: name(sex), sex, role: 'guard', title: knight ? CITY_TITLES.knight : CITY_TITLES.guardsman, home: 'arw_barracks', bed: i % Math.max(1, B.arw_barracks?.beds.length || 1),
      post: i, shift: i % 2, look: knight ? KNIGHT_LOOK : GUARD_LOOK, lvl: knight ? 10 + (i % 3) : 7 + (i % 3) });
  }
  // Workers between jobs at the Pavilion: adventurers without a guild, for hire
  const workers = [['fighter', 7, 70, { main: 'longsword_steel', body: 'chainmail_steel' }, 'chain'], ['ranger', 6, 60, { main: 'shortbow', body: 'leather_armor' }, 'leather'], ['mage', 8, 90, { main: 'staff_oak', body: 'robe' }, 'robe']];
  workers.forEach(([cls, lvl, wage, equip, armor], i) => {
    const sex = i === 1 ? 'f' : sexOf(0.3);
    add({ id: `arw_worker_${i}`, name: name(sex), sex, role: 'mercenary', title: CITY_TITLES.worker, home: 'arw_inn', work: 'arw_inn:spot', look: { armor }, lvl: lvl + 1,
      recruit: { cls, lvl, aff: -100, wage, equip }, bio: 'A worker: an adventurer with no guild behind them, who takes the jobs the guild will not touch. Between jobs, they drink at the Pavilion and fight in the arena.' });
  });
  // The houses
  for (const [id, b] of Object.entries(B)) {
    if (b.kind !== 'home' || !id.startsWith('arw_house')) continue;
    const fam = rng.pick(FAMILY), beds = Math.max(1, b.beds.filter((x) => x.bed).length);
    const n = Math.min(3, beds + (rng.chance(0.4) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf();
      const child = i >= 2;
      const role = child ? 'child' : rng.pick(['laborer', 'villager', 'villager', 'clerk', 'merchant']);
      const r = { id: `${id}_${i}`, name: name(sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {} };
      if (role === 'clerk') { r.title = CITY_TITLES.clerk; r.sched = 'official'; r.workAt = M.arwintar?.center; }
      if (role === 'merchant') { r.title = CITY_TITLES.craftsman; r.sched = 'villager'; }
      add(r);
    }
  }
  return npcs;
}

function houseFor(B, i) {
  const ids = Object.keys(B).filter((k) => k.startsWith('arw_house'));
  return ids.length ? ids[i % ids.length] : null;
}
