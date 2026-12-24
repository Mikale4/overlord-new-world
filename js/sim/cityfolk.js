// The people of Arwintar (world/arwintar.js): the Imperial Knights at the gates and the plaza, the merchants
// of the four plaza stalls, the Academy's staff and students, the armourer, the arena master and his crowds,
// the coachmaster, workers for hire at the inn, and a family or two in every house. They are created the first
// time you arrive and kept in the save like everyone else, with `place: 'arwintar'` and `city: 'arwintar'`, so
// they are only ever embodied while you are in the city (game/entities.js).
import { RNG, hashStr } from '../core/math.js';
import { ROLE_INFO } from './npcs.js';
import { mentorFolk } from './mentorfolk.js';
import { LET_HOUSE } from './mentorhomes.js';
import { OVERHAUL } from '../data/overhaul.js';
import { buildElmRoster } from './elmfolk.js';
import { applyTailors } from '../rpg/tailor.js';
import { applyBarbers } from '../rpg/barber.js';

const FIRST_M = ['Aldric', 'Bertolf', 'Corvin', 'Dietmar', 'Edvard', 'Falko', 'Gunnar', 'Helmut', 'Isidor', 'Jurgen', 'Konstantin', 'Leopold', 'Maximilian', 'Norbert', 'Ortwin', 'Reinald', 'Siegmund', 'Tobias', 'Ulrich', 'Valentin', 'Wenzel', 'Adelbert', 'Benedikt', 'Clemens', 'Emmerich'];
const FIRST_F = ['Adelheid', 'Brunhild', 'Cordula', 'Dorothea', 'Elisabeth', 'Friederike', 'Gertrud', 'Hedwig', 'Irene', 'Josefine', 'Kunigunde', 'Luise', 'Mechthild', 'Ottilie', 'Rosalind', 'Sabine', 'Theresia', 'Walburga', 'Amalia', 'Gisela', 'Henrike', 'Leonore', 'Viktoria'];
const FAMILY = ['Aschenbach', 'Brandt', 'Dornfeld', 'Eisenhart', 'Falkenrath', 'Grauwald', 'Hohenfels', 'Kettler', 'Lindqvist', 'Mauritz', 'Nordheim', 'Osterholt', 'Reinhardt', 'Silberstein', 'Tannenberg', 'Vossberg', 'Weissmann', 'Zollern', 'Rennecke', 'Stahl', 'Kronauer'];

export const CITY_TITLES = {
  knight: 'Imperial Knight', guardsman: 'Imperial Guard', registrar: 'Academy Registrar', student: 'Academy Student', armourer: 'Imperial Armourer',
  arena: 'Arena Master', secretary: 'Palace Secretary', coach: 'Coachmaster', worker: 'Worker', spectator: 'Arena-goer', citizen: 'Citizen', clerk: 'Imperial Clerk', craftsman: 'Craftsman',
};

const KNIGHT_LOOK = { armor: 'plate', armorCol: 0xb89a4a, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0x2a2f6a };
const GUARD_LOOK = { armor: 'chain', armorCol: 0x6a6f80, helm: 'helm', weapon: 'spear', metal: 'steel', cape: 0x2a2f6a };

// Build a city's people from its plan. Deterministic.
export function buildCityRoster(plan, region = 'arwintar', seed = 7713) {
  const out = cityRoster(plan, region, seed);
  for (const n of mentorFolk(region)) out[n.id] = { alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: 400, karma: 50, traits: [], ...n, look: { seed: n.id, ...(n.look || {}) } }; // who teaches here (sim/mentorfolk.js)
  return out;
}
function cityRoster(plan, region, seed) {
  if (region === 'capital') return buildCapitalRoster(plan, seed);
  if (region === 'theocracy') return buildHolyRoster(plan, seed);
  if (region === 'argland') return buildCouncilRoster(plan, seed);
  if (region === 'dwarves') return buildFeoRoster(plan, seed);
  if (region === 'holy_north') return buildNorthRoster(plan, seed);
  if (region === 'holy') { const E = buildElmRoster(plan, seed); applyTailors(E); applyBarbers(E); return E; }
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
  // the barber's chair on the plaza (rpg/barber.js): their own seed, so nobody else in the city changes name
  if (M.market?.barber) { const br = new RNG(seed ^ 0xba4be5), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'arw_barber', name: `${br.pick(sex === 'f' ? FIRST_F : FIRST_M)} ${br.pick(FAMILY)}`, sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, look: { apron: true, shirt: 0xe8e0d0 } }); }
  // the Palace Secretary at the garden gate, who keeps the list of those the Emperor will receive (rpg/court.js): their
  // own seed too. The post is this game's.
  if (M.palaceGate) { const sr = new RNG(seed ^ 0x5ec2e7), sex = sr.chance(0.5) ? 'm' : 'f'; add({ id: 'arw_secretary', name: `${sr.pick(sex === 'f' ? FIRST_F : FIRST_M)} ${sr.pick(FAMILY)}`, sex, role: 'clerk', title: CITY_TITLES.secretary, sched: 'official', home: houseFor(B, 9), bed: 0, workAt: M.palaceGate, venue: 'court',
    look: { armor: 'fine', armorCol: 0x26306e, hair: 0x3a3a3a }, lvl: 10, bio: 'Keeps the Emperor\'s list at the palace gate. Takes no gifts, forgets nothing, and has never once been wrong about who is worth an hour of His Majesty\'s time.' }); }
  // Foresight, the worker team, at the Singing Apple Pavilion between jobs (sim/director.js workers_offer). Their names,
  // Hekkeran's two blades, Roberdyck's priesthood and Arche's magic and debts are the story's; their levels, looks and
  // days are this game's. Kept out of the city's seed, so nobody else here changes name.
  if (B.arw_inn) for (const f of FORESIGHT_FOLK) add({ ...f, role: 'mercenary', title: 'Worker of Foresight', home: 'arw_inn', work: 'arw_inn:spot', canon: true });
  applyTailors(npcs); // the tailor among the stalls (rpg/tailor.js)
  applyBarbers(npcs);
  return npcs;
}
const FORESIGHT_FOLK = [
  { id: 'hekkeran', name: 'Hekkeran Termite', sex: 'm', preset: 'hekkeran', lvl: 16, bio: 'The leader of Foresight, a worker team: an easy-going swordsman who fights with a blade in each hand.' },
  { id: 'imina', name: 'Imina', sex: 'f', race: 'half_elf', preset: 'imina', lvl: 15, bio: 'Foresight\'s scout and archer, and Hekkeran\'s partner. Sharp-tongued with everyone else.' },
  { id: 'roberdyck', name: 'Roberdyck Goltron', sex: 'm', preset: 'roberdyck', lvl: 15, karma: 60, bio: 'Foresight\'s cleric. He was a priest of a temple once, and still talks like one.' },
  { id: 'arche', name: 'Arche Eeb Rile Furt', sex: 'f', preset: 'arche', lvl: 14, bio: 'Foresight\'s magic caster, a girl of a fallen noble house. Her parents\' debts are hers to pay, and she sends everything she earns to her two little sisters.' },
];

function houseFor(B, i) {
  const ids = Object.keys(B).filter((k) => k.startsWith('arw_house'));
  return ids.length ? ids[i % ids.length] : null;
}

// ------------------------------------------------------------------------------------------ Re-Estize
// The people of the royal capital (world/reestize.js): soldiers of the Royal Army at the gate, the plaza and the
// castle bridge, the Chamberlain who takes petitions for the court, the keepers of the inn, the stalls and the
// shops on the East Road, the priests of the Four, the coachmaster, the Eight Fingers' fence and his ruffians in
// the Warehouse District, beggars, sellswords for hire, and the families of every house, from the Noble
// Quarter's mansions to the sheds of the south. Kept in the save with `place: 'capital'` and `city: 'capital'`.
const CAP_M = ['Ansel', 'Bastian', 'Cedric', 'Dorian', 'Edwin', 'Florent', 'Gaspard', 'Hugo', 'Ivo', 'Jasper', 'Lucan', 'Marius', 'Nils', 'Oswin', 'Percival', 'Quentin', 'Roland', 'Silas', 'Tristan', 'Ulric', 'Victor', 'Willem', 'Bertram', 'Godric'];
const CAP_F = ['Adela', 'Beatrix', 'Celine', 'Delphine', 'Elise', 'Fleur', 'Giselle', 'Helene', 'Isolde', 'Juliette', 'Lisette', 'Margot', 'Nadine', 'Odile', 'Rosalie', 'Sophie', 'Valerie', 'Yvette', 'Agnes', 'Mathilde'];
const CAP_FAM = ['Ashworth', 'Belmont', 'Corbin', 'Delacour', 'Everard', 'Fairbanks', 'Grantham', 'Hollis', 'Ingram', 'Langley', 'Marlowe', 'Northcott', 'Pemberton', 'Rowe', 'Sterling', 'Thorne', 'Whitlock', 'Arden', 'Bramwell', 'Calloway', 'Dunmore'];
export const CAP_TITLES = {
  soldier: 'Royal Soldier', royal: 'Royal Guard', chamberlain: 'Royal Chamberlain', priest: 'Priest of the Four', acolyte: 'Acolyte of the Four', magic: 'Magic Guild Clerk',
  coach: 'Coachmaster', fence: 'Fence', ruffian: 'Eight Fingers Ruffian', noble: 'Noble', lady: 'Noblewoman', servant: 'Servant', citizen: 'Citizen', craftsman: 'Craftsman', dockhand: 'Warehouse Hand',
};
const SOLDIER_LOOK = { armor: 'chain', armorCol: 0x7a7a80, helm: 'helm', weapon: 'spear', metal: 'iron', cape: 0xa32b2b };
const ROYAL_LOOK = { armor: 'plate', armorCol: 0xd0d0d8, helm: 'greathelm', weapon: 'sword', metal: 'steel', shield: true, cape: 0xa32b2b };
const RUFFIAN_LOOK = { armor: 'leather', helm: 'hood', armorCol: 0x2a2a2a };

function buildCapitalRoster(plan, seed) {
  const region = 'capital', rng = new RNG(seed ^ hashStr(region));
  const B = plan.buildings, M = plan.meta;
  const npcs = {};
  const name = (sex, fam = rng.pick(CAP_FAM)) => `${rng.pick(sex === 'f' ? CAP_F : CAP_M)} ${fam}`;
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager;
    const r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(20 + lvl * lvl * 8 * r.float(0.5, 1.5)),
      karma: n.role === 'thug' ? -200 : 50, title: info.title, sched: info.sched, traits: [], place: region, city: region, ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const sexOf = (p = 0.5) => (rng.chance(p) ? 'f' : 'm');
  const homes = Object.keys(B).filter((k) => B[k].kind === 'home' && /^cap_(house|manor)_/.test(k));
  const homeFor = (i) => (homes.length ? homes[i % homes.length] : null);

  // The Rock Dragon's Tail, on the plaza
  if (B.cap_inn) {
    add({ id: 'cap_innkeeper', name: name('m'), sex: 'm', role: 'innkeeper', home: 'cap_inn', bed: 0, work: 'cap_inn:work', look: { shirt: 0xd8ccb0, apron: true, beard: true }, lvl: 5,
      bio: 'Keeps the Rock Dragon\'s Tail on the Central Plaza. He knows which nobles drink where, and says nothing about any of them.' });
    add({ id: 'cap_server', name: name('f'), sex: 'f', role: 'barmaid', home: 'cap_inn', bed: 0, work: 'cap_inn:customer', look: { shirt: 0x7a2a2a, hairStyle: 1 } });
    // sellswords between contracts, for hire
    [['fighter', 5, 45, { main: 'longsword_steel', body: 'chainmail_steel' }, 'chain'], ['ranger', 5, 40, { main: 'shortbow', body: 'leather_armor' }, 'leather']].forEach(([cls, lvl, wage, equip, armor], i) => {
      const sex = i ? 'f' : 'm';
      add({ id: `cap_sellsword_${i}`, name: name(sex), sex, role: 'mercenary', home: 'cap_inn', work: 'cap_inn:spot', look: { armor }, lvl: lvl + 1,
        recruit: { cls, lvl, aff: -100, wage, equip }, bio: 'A sellsword between contracts, drinking at the Rock Dragon\'s Tail until somebody pays for a sword.' });
    });
  }
  // the plaza stalls: what they sell is the city market (rpg/travel.js CITY_SHOPS.capital.market)
  const wares = ['wine from the south', 'salt and spices', 'cloth and silk', 'cloaks and hoods', 'wine and salt', 'cloth from the weavers\' lane'];
  (M.market?.stalls || []).forEach((s, i) => {
    const sex = sexOf();
    add({ id: `cap_stall_${i}`, name: name(sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 1, shirt: [0x7a3a2a, 0x3a4a6a, 0x5a6a3a, 0x6a3a5a, 0x8a6a3a, 0x3a5a5a][i % 6] },
      bio: `Sells ${wares[i % wares.length]} from a stall on the Central Plaza.` });
  });
  // the shops on the East Road
  if (B.cap_smith) add({ id: 'cap_smith', name: name('m'), sex: 'm', role: 'smith', home: 'cap_smith', bed: 0, work: 'cap_smith:work', venue: 'smith', look: { apron: true, beard: true, bulky: true }, lvl: 7,
    bio: 'Forges for the Royal Army when it pays, which is seldom, and for anyone else who does.' });
  if (B.cap_magic) add({ id: 'cap_magister', name: name('f'), sex: 'f', role: 'mage', title: CAP_TITLES.magic, home: 'cap_magic', bed: 0, work: 'cap_magic:work', venue: 'books', look: { armor: 'robe', armorCol: 0x3a2a5a, hair: 0x6a6a6a }, lvl: 11,
    bio: 'Keeps the Magic Guild\'s shop in the capital: spellbooks, scrolls and histories, sold and bought.' });
  if (B.cap_apothecary) add({ id: 'cap_apothecary', name: name('m'), sex: 'm', role: 'apothecary', home: 'cap_apothecary', bed: 0, work: 'cap_apothecary:work', venue: 'apothecary', look: { shirt: 0x3a5a3a, apron: true }, lvl: 8,
    bio: 'Brews potions and antidotes, and buys herbs from anyone who brings them up from the country.' });
  // the Temple of the Four
  if (B.cap_temple) {
    add({ id: 'cap_priest', name: name('m'), sex: 'm', role: 'priest', title: CAP_TITLES.priest, home: 'cap_temple', bed: 0, work: 'cap_temple:work', venue: 'chapel', look: { armor: 'robe', armorCol: 0xe0d8c0 }, lvl: 14,
      bio: 'A priest of the Four Great Gods. The temple heals those who ask, for an offering; the offering is not optional.' });
    add({ id: 'cap_acolyte', name: name('f'), sex: 'f', role: 'priest', title: CAP_TITLES.acolyte, home: 'cap_temple', bed: 0, work: 'cap_temple:customer', look: { armor: 'robe', armorCol: 0xc8c0a8 }, lvl: 5 });
  }
  // the court: petitions go through the Chamberlain, at the foot of the castle bridge by day
  if (M.castleGate) add({ id: 'cap_chamberlain', name: name('m', 'Ravencourt'), sex: 'm', role: 'clerk', title: CAP_TITLES.chamberlain, sched: 'official', home: homes.find((h) => h.startsWith('cap_manor')) || homeFor(0), bed: 0, workAt: M.castleGate, venue: 'court',
    look: { shirt: 0x5a1a2a, cape: 0x2a1a1a, beard: true }, lvl: 9, bio: 'Royal Chamberlain. Every petition to the court passes through his hands, and some of the gifts that come with them stay there.' });
  // the coach station outside the East Gate
  if (M.coach) add({ id: 'cap_coachmaster', name: name('m'), sex: 'm', role: 'clerk', title: CAP_TITLES.coach, sched: 'official', home: 'cap_coach', workAt: M.coach.work, venue: 'home',
    look: { shirt: 0x4a3a2a, hat: true }, lvl: 3, bio: 'Runs the Kingdom post coaches along the East Road to E-Rantel and back.' });
  // the Royal Army on its posts: the gate, the plaza, the castle bridge (the Royal Guard), the south, the East Road
  (M.posts || []).forEach((_, i) => {
    const royal = i === 4 || i === 5, sex = rng.chance(0.12) ? 'f' : 'm';
    add({ id: `cap_soldier_${i}`, name: name(sex), sex, role: 'guard', title: royal ? CAP_TITLES.royal : CAP_TITLES.soldier, home: 'cap_barracks', bed: i % Math.max(1, B.cap_barracks?.beds.length || 1),
      post: i, shift: i % 2, look: royal ? ROYAL_LOOK : SOLDIER_LOOK, lvl: royal ? 12 + (i % 2) : 6 + (i % 3) });
  });
  // the Eight Fingers, in the Warehouse District
  if (B.cap_den) {
    add({ id: 'cap_fence', name: name('m'), sex: 'm', role: 'thug', title: CAP_TITLES.fence, home: 'cap_den', bed: 0, work: 'cap_den:work', venue: 'blackmarket', look: { ...RUFFIAN_LOOK, helm: null, shirt: 0x3a1a3a, beard: true }, lvl: 10,
      bio: 'Keeps the back room of a brothel in the Warehouse District. What he sells, the law forbids; who he works for, nobody says aloud.' });
    for (let i = 0; i < 3; i++) add({ id: `cap_ruffian_${i}`, name: name('m'), sex: 'm', role: 'thug', title: CAP_TITLES.ruffian, home: 'cap_den', bed: i % 2, look: RUFFIAN_LOOK, lvl: 5 + i });
  }
  for (let i = 0; i < 3; i++) { const sex = sexOf(0.4); add({ id: `cap_beggar_${i}`, name: rng.pick(sex === 'f' ? CAP_F : CAP_M), sex, role: 'beggar', home: null, look: { shirt: 0x5a5040, armorCol: 0x4a4030 } }); }
  // the houses: noble families with a servant in the mansions, households everywhere else
  for (const id of homes) {
    const b = B[id], fam = rng.pick(CAP_FAM), beds = Math.max(1, b.beds.filter((x) => x.bed).length), zone = b.zone;
    if (OVERHAUL && id === LET_HOUSE) continue; // let to the merchant's daughter and her butler (sim/mentorhomes.js)
    if (id.startsWith('cap_manor')) {
      add({ id: `${id}_0`, name: name('m', fam), sex: 'm', role: 'villager', title: CAP_TITLES.noble, sched: 'official', home: id, bed: 0, look: { shirt: 0x2a3a6a, cape: 0x5a1a2a }, lvl: 3 });
      add({ id: `${id}_1`, name: name('f', fam), sex: 'f', role: 'villager', title: CAP_TITLES.lady, home: id, bed: 0, look: { shirt: 0x6a2a4a } });
      add({ id: `${id}_2`, name: name(sexOf()), sex: sexOf(), role: 'laborer', title: CAP_TITLES.servant, sched: 'villager', home: id, bed: Math.min(1, b.beds.length - 1), look: { apron: true } });
      continue;
    }
    const n = Math.min(3, beds + (rng.chance(0.35) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf();
      const child = i >= 2;
      const role = child ? 'child' : zone === 'south' ? (rng.chance(0.06) ? 'beggar' : rng.pick(['laborer', 'laborer', 'villager'])) : zone === 'merchant' ? rng.pick(['merchant', 'villager', 'clerk', 'laborer']) : rng.pick(['laborer', 'villager', 'villager', 'clerk', 'merchant']);
      const r = { id: `${id}_${i}`, name: name(sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {} };
      if (role === 'clerk') { // clerks of the crown at the castle bridge, of the guilds on the plaza
        const at = rng.chance(0.5) && M.castleGate ? M.castleGate : M.capital?.center;
        r.title = at === M.castleGate ? 'Royal Clerk' : 'Guild Clerk'; r.sched = 'official';
        if (at) r.workAt = { x: at.x + rng.int(-3, 3), y: null, z: at.z + rng.int(-3, 3), loose: true };
      }
      if (role === 'merchant') { r.title = CAP_TITLES.craftsman; r.sched = 'villager'; }
      if (role === 'laborer' && zone === 'south') r.title = CAP_TITLES.dockhand;
      if (role === 'beggar') r.home = null;
      add(r);
    }
  }
  // The Royal Lists (rpg/arena.js): the Herald who keeps the card at the north gate, and the crowd in the stands.
  // Their own seed, so nobody else in the city changes name.
  if (M.arena) {
    const ar = M.arena, rr = new RNG(seed ^ 0x115f5), nm = (sex) => `${rr.pick(sex === 'f' ? CAP_F : CAP_M)} ${rr.pick(CAP_FAM)}`;
    add({ id: 'cap_herald', name: nm('m'), sex: 'm', role: 'clerk', title: 'Herald of the Lists', sched: 'official', home: homeFor(41), bed: 0, workAt: ar.gate, venue: 'arena',
      look: { shirt: 0xa32b2b, cape: 0xd8c890, hat: true }, lvl: 9, bio: 'Herald of the Royal Lists. He keeps the card, cries the names of the fighters and the great houses who back them, and knows the rules of the King\'s Tournament by heart.' });
    for (let i = 0; i < 8; i++) {
      const sex = rr.chance(0.45) ? 'f' : 'm';
      add({ id: `cap_crowd_${i}`, name: nm(sex), sex, role: 'villager', title: 'Lists-goer', sched: 'arena', seat: (i * 5) % ar.seats.length, home: homeFor(50 + i), bed: i % 2 });
    }
  }
  // the barber's chair on the plaza (rpg/barber.js): their own seed, so nobody else in the city changes name
  if (M.market?.barber) { const br = new RNG(seed ^ 0xba4be6), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'cap_barber', name: `${br.pick(sex === 'f' ? CAP_F : CAP_M)} ${br.pick(CAP_FAM)}`, sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, look: { apron: true, shirt: 0xe8e0d0 } }); }
  addCapitalCanon(B, M, homes, add, npcs);
  applyTailors(npcs); // the tailor among the stalls (rpg/tailor.js)
  applyBarbers(npcs);
  return npcs;
}

// The capital's people from the books, who are not for hire and are nobody's but their own:
//   Gazef Stronoff, Warrior-Captain, who has a house in the capital (in the books Brain Unglaus rests there after the
//     vampire): here one of the Old Town houses nearest the castle bridge, kept for him by the family who live in it,
//     and he stands at the bridge by day. His record is the one that rode to Carne (sim/npcs.js): `moves` marks it, and
//     game.js settleCanon copies where he lives here onto it once he is home.
//   Climb, Princess Renner's guard, in the white full plate she gave him: at the bridge by day too, waiting on her
//     errands, and in the Royal Army's barracks at night (in the books he lives in the castle, which you cannot walk).
//   Blue Rose, the Kingdom's adamantite team (Lakyus, Gagaran, Tia, Tina, Evileye), at the Rock Dragon's Tail between
//     jobs: mornings and evenings at the inn, the day about the plaza. Which inn is this game's; the team is the books'.
// Their lines are game/dialogue.js capitalOptions; working a job with Blue Rose, sim/teamup.js.
export const BLUE_ROSE = ['lakyus', 'gagaran', 'tia', 'tina', 'evileye'];
function addCapitalCanon(B, M, homes, add, npcs) {
  const G0 = M.castleGate;
  if (!G0) return;
  const d = (h) => Math.hypot(B[h].door.x - G0.x, B[h].door.z - G0.z);
  const house = homes.filter((h) => B[h].zone === 'old' && B[h].beds.length >= 2).sort((a, b) => d(a) - d(b))[0] || homes[0];
  add({ id: 'gazef', name: 'Gazef Stronoff', sex: 'm', role: 'hero', title: 'Warrior-Captain', preset: 'gazef', sched: 'official', home: house, bed: 0, workAt: { x: G0.x - 3, y: null, z: G0.z + 4, loose: true },
    lvl: 32, canon: true, moves: true, bio: 'Warrior-Captain of the Re-Estize Kingdom, the strongest warrior in the surrounding nations. A commoner by birth, loyal to the King, and hated for both by half the nobles at court.' });
  for (const n of Object.values(npcs)) if (n.home === house && n.id !== 'gazef' && n.role !== 'child') n.title = 'Keeps the Warrior-Captain\'s house';
  if (B.cap_barracks) add({ id: 'climb', name: 'Climb', sex: 'm', role: 'hero', title: 'Princess Renner\'s guard', preset: 'climb', sched: 'official', home: 'cap_barracks', bed: 0, workAt: { x: G0.x + 3, y: null, z: G0.z + 4, loose: true },
    lvl: 14, canon: true, bio: 'Princess Renner\'s personal guard: a street foundling she took in as a child, in the white full plate she gave him. He has no gift for the sword at all, and trains every night regardless.' });
  if (!B.cap_inn) return;
  const BR = { role: 'adventurer', sched: 'tavern', home: 'cap_inn', work: 'cap_inn:spot', plate: 'adamantite', team: 'bluerose', canon: true };
  add({ ...BR, id: 'lakyus', name: 'Lakyus Alvein Dale Aindra', sex: 'f', title: 'Leader of Blue Rose', preset: 'lakyus', lvl: 31,
    bio: 'Leader of Blue Rose, the Kingdom\'s adamantite team: a noblewoman of the Aindra house who chose adventuring over a marriage, a cleric and a swordswoman both, and the bearer of the demon sword Kilineiram. Princess Renner has been her friend since they were girls.' });
  add({ ...BR, id: 'gagaran', name: 'Gagaran', sex: 'f', title: 'Warrior of Blue Rose', preset: 'gagaran', lvl: 30,
    bio: 'Blue Rose\'s warrior: huge, loud, crude, and a good deal sharper than she lets on. She fights with the war pick Fel Iron, in the armour Gaze Bane.' });
  add({ ...BR, id: 'tia', name: 'Tia', sex: 'f', title: 'Ninja of Blue Rose', preset: 'tia', lvl: 29,
    bio: 'One of Blue Rose\'s twin ninjas. She and her sister were assassins of the Ijaniya, sent to kill Lakyus; they failed, and stayed.' });
  add({ ...BR, id: 'tina', name: 'Tina', sex: 'f', title: 'Ninja of Blue Rose', preset: 'tina', lvl: 29,
    bio: 'The other of Blue Rose\'s twin ninjas, once of the Ijaniya. She talks less than her sister and watches more.' });
  add({ ...BR, id: 'evileye', name: 'Evileye', sex: 'f', title: 'Magic caster of Blue Rose', preset: 'evileye', lvl: 45,
    bio: 'Blue Rose\'s magic caster: child-sized, in a red robe, her face always behind a mask. She is far older than she sounds, and stronger than the rest of the team together. She does not say what she is.' });
}

// ------------------------------------------------------------------------------------------ the Holy City
// The people of the Holy City of the Slane Theocracy (world/holycity.js): the Temple Guard at the North Gate, the
// plaza, the cathedral doors and the market; the priests of the Six and the sacristan in the cathedral; pilgrims at
// prayer by day and asleep at the Pilgrim's Rest by night; the stall-keepers, the barber, the innkeeper, the
// coachmaster and the families of every house. Humans, all of them: the Theocracy suffers nothing else within its
// walls. Their names follow the books' Theocracy pattern of a given name, a second name and a family name; the
// names themselves, every post and every look are this game's. Kept with `place: 'theocracy'`.
const HOLY_M = ['Adrian', 'Benedek', 'Cassian', 'Dorian', 'Elric', 'Fabian', 'Gideon', 'Hadrian', 'Ignaz', 'Julian', 'Kasimir', 'Lucian', 'Matthias', 'Nikolai', 'Orrin', 'Raphael', 'Severin', 'Tiberius', 'Valerian', 'Anselm', 'Cyprian', 'Emeric', 'Florian', 'Laurent'];
const HOLY_F = ['Agathe', 'Benedikta', 'Cecilia', 'Dorothea', 'Elena', 'Felicia', 'Gabriela', 'Helena', 'Ines', 'Johanna', 'Klara', 'Lucia', 'Magdalena', 'Natalia', 'Ottilia', 'Regina', 'Serafina', 'Theodora', 'Ursula', 'Veronika', 'Aurelia', 'Celestine'];
const HOLY_MID = ['Aul', 'Ber', 'Cal', 'Dess', 'Eir', 'Fen', 'Gar', 'Hal', 'Ivo', 'Kel', 'Lor', 'Mer', 'Nal', 'Os', 'Ren', 'Sal', 'Tor', 'Vel'];
const HOLY_FAM = ['Arnaud', 'Belloc', 'Castellan', 'Delorme', 'Esterhaz', 'Faurel', 'Gallard', 'Haubrecht', 'Lascelles', 'Marchant', 'Noirel', 'Oudin', 'Parrain', 'Quillard', 'Rochefort', 'Sauvel', 'Tessier', 'Vauquelin'];
export const HOLY_TITLES = {
  guard: 'Temple Guard', captain: 'Captain of the Temple Guard', priest: 'Priest of the Six', acolyte: 'Acolyte of the Six', sacristan: 'Sacristan of the Cathedral',
  pilgrim: 'Pilgrim', coach: 'Coachmaster', citizen: 'Citizen of the Holy City', clerk: 'Clerk of the Temple', craftsman: 'Craftsman',
};
const TEMPLE_GUARD = { armor: 'plate', armorCol: 0xe4e2da, helm: 'greathelm', weapon: 'spear', metal: 'steel', shield: true, cape: 0xd8c070 };
const PRIEST_LOOK = { armor: 'priest', armorCol: 0xf0ece0, weapon: 'none' };
function buildHolyRoster(plan, seed) {
  const rng = new RNG(seed ^ hashStr('theocracy'));
  const B = plan.buildings, M = plan.meta, C = M.cathedral;
  const npcs = {};
  const name = (sex, fam = rng.pick(HOLY_FAM)) => `${rng.pick(sex === 'f' ? HOLY_F : HOLY_M)} ${rng.pick(HOLY_MID)} ${fam}`;
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager, r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(30 + lvl * lvl * 8 * r.float(0.5, 1.5)),
      karma: 60, title: info.title, sched: info.sched, traits: [], place: 'theocracy', city: 'theocracy', ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const houses = Object.keys(B).filter((k) => k.startsWith('holy_house'));
  const homeFor = (i) => (houses.length ? houses[i % houses.length] : null);
  const sexOf = (p = 0.5) => (rng.chance(p) ? 'f' : 'm');
  // The Pilgrim's Rest
  if (B.holy_inn) {
    add({ id: 'holy_innkeeper', name: name('f'), sex: 'f', role: 'innkeeper', home: 'holy_inn', bed: 0, work: 'holy_inn:work', look: { shirt: 0xe8e4d8, apron: true, hair: 0x5a3a20 }, lvl: 5,
      bio: 'Keeps the Pilgrim\'s Rest: plain beds, plain bread, grace before every meal, and no wine after the evening bell.' });
    add({ id: 'holy_server', name: name('m'), sex: 'm', role: 'barmaid', title: 'Server', home: 'holy_inn', bed: 0, work: 'holy_inn:customer', look: { shirt: 0xd8c070 } });
  }
  // The cathedral: the priests of the Six heal (the 'temple' venue), the sacristan sells (rpg/travel.js CITY_SHOPS)
  if (B.holy_cathedral) {
    add({ id: 'holy_priest', name: name('m'), sex: 'm', role: 'priest', title: HOLY_TITLES.priest, home: 'holy_cathedral', bed: 0, work: 'holy_cathedral:work', venue: 'temple', look: { ...PRIEST_LOOK, hair: 0x9a9a9a, beard: true }, lvl: 18,
      bio: 'A priest of the Six Great Gods at the Cathedral. He heals the faithful who bring the offering, and blesses them; he looks a long while at anyone whose deeds have gone before them.' });
    add({ id: 'holy_acolyte', name: name('f'), sex: 'f', role: 'priest', title: HOLY_TITLES.acolyte, home: 'holy_cathedral', bed: 0, work: 'holy_cathedral:customer', look: { ...PRIEST_LOOK, armorCol: 0xe0dccc }, lvl: 6 });
    add({ id: 'holy_sacristan', name: name('m'), sex: 'm', role: 'clerk', title: HOLY_TITLES.sacristan, sched: 'official', home: homeFor(1), bed: 0, workAt: C.sacristan, venue: 'relics', look: { armor: 'robe', armorCol: 0x8a7a5a, hair: 0x3a2a1a }, lvl: 9,
      bio: 'Keeps the Cathedral\'s sacristy: holy water, symbols of the Six, vestments, scrolls and the books of prayer, sold to the faithful at the door. He buys scrolls and books for the Cathedral\'s library.' });
    // pilgrims, at prayer by day among the pews, asleep at the inn
    for (let i = 0; i < 6; i++) {
      const sex = sexOf();
      add({ id: `holy_pilgrim_${i}`, name: name(sex), sex, role: 'traveler', title: HOLY_TITLES.pilgrim, sched: 'official', home: 'holy_inn', bed: i % 2, workAt: C.pews[i % C.pews.length], look: { armor: 'robe', armorCol: [0x8a7a5a, 0x6a6a5a, 0x7a6a4a][i % 3], hat: i % 3 === 0 },
        bio: 'Has walked a long way to pray in the Cathedral of the Six.' });
    }
  }
  // The four stalls on the market square
  const wares = ['spices from the south and incense for the altars', 'wine from the Theocracy\'s own vineyards', 'cloth, and vestments sewn to measure', 'potions and salves blessed at the Cathedral'];
  (M.market?.stalls || []).forEach((s, i) => {
    const sex = sexOf();
    add({ id: `holy_stall_${i}`, name: name(sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 0, shirt: [0x8a6a2a, 0x6a2a3a, 0xe0dcd0, 0x3a5a6a][i] },
      bio: `Sells ${wares[i % wares.length]} from a stall on the market square.` });
  });
  // The coach yard outside the North Gate
  if (M.coach) add({ id: 'holy_coachmaster', name: name('m'), sex: 'm', role: 'clerk', title: HOLY_TITLES.coach, sched: 'official', home: 'holy_coach', workAt: M.coach.work, venue: 'home',
    look: { shirt: 0x6a5a3a, hat: true }, lvl: 4, bio: 'Runs the pilgrim coaches from the North Gate up the long road to the Kingdom and back.' });
  // The Temple Guard on eight posts, two shifts; their captain at the gate
  const posts = M.posts || [];
  for (let i = 0; i < posts.length; i++) {
    const sex = rng.chance(0.2) ? 'f' : 'm', cap = i === 0;
    add({ id: `holy_guard_${i}`, name: name(sex), sex, role: 'guard', title: cap ? HOLY_TITLES.captain : HOLY_TITLES.guard, home: 'holy_barracks', bed: i % Math.max(1, B.holy_barracks?.beds.length || 1),
      post: i, shift: i % 2, look: TEMPLE_GUARD, lvl: cap ? 16 : 9 + (i % 3) });
  }
  // The houses
  for (const id of houses) {
    const b = B[id], fam = rng.pick(HOLY_FAM), beds = Math.max(1, b.beds.filter((x) => x.bed).length);
    const n = Math.min(3, beds + (rng.chance(0.4) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf(), child = i >= 2;
      const role = child ? 'child' : rng.pick(['laborer', 'villager', 'villager', 'clerk', 'merchant']);
      const r = { id: `${id}_${i}`, name: name(sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {} };
      if (role === 'clerk') { r.title = HOLY_TITLES.clerk; r.sched = 'official'; r.workAt = C?.door ? { x: C.door.x + 3, y: C.door.y, z: C.door.z - 2 } : M.theocracy?.center; }
      if (role === 'merchant') { r.title = HOLY_TITLES.craftsman; r.sched = 'villager'; }
      add(r);
    }
  }
  // the barber's chair by the market (rpg/barber.js): their own seed, so nobody else in the city changes name
  if (M.market?.barber) { const br = new RNG(seed ^ 0xba4be7), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'holy_barber', name: `${br.pick(sex === 'f' ? HOLY_F : HOLY_M)} ${br.pick(HOLY_MID)} ${br.pick(HOLY_FAM)}`, sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, look: { apron: true, shirt: 0xe8e0d0 } }); }
  applyTailors(npcs);
  applyBarbers(npcs);
  return npcs;
}

// ------------------------------------------------------------------------------------------ the Council City
// The people of the city of the Argland Council State (world/councilcity.js). The books make the Council State a
// nation of many races, humans fewer than one in ten; which peoples live in this city, in what numbers, every name,
// post and look are this game's. Each house is one family of one people. The Council's envoy hears travellers in the
// Council Hall, its clerks keep the doors, and by day representatives of the peoples sit between the rings of benches.
// The city guard is drawn from every people. Kept with `place: 'argland'`.
const CC_PEOPLES = {
  human: { w: 0.04, m: ['Aldo', 'Benno', 'Corin', 'Dario', 'Emil', 'Ferris', 'Gil', 'Hugo'], f: ['Ada', 'Brina', 'Cora', 'Della', 'Elsa', 'Fenna', 'Greta', 'Hanne'], fam: ['Marsh', 'Fennick', 'Holloway', 'Brack', 'Tilden', 'Wren'] },
  elf: { w: 0.13, m: ['Aelthir', 'Caerion', 'Elvarin', 'Faelor', 'Ithrandel', 'Laeroth', 'Saelir', 'Thalion'], f: ['Aerwyn', 'Celessa', 'Elowen', 'Faelith', 'Ilyra', 'Lirael', 'Seraphel', 'Thessaly'], fam: ['Moonwhisper', 'Leafsong', 'Starbrook', 'Dawnmere', 'Silverglade'] },
  half_elf: { w: 0.06, m: ['Arden', 'Kael', 'Loren', 'Rhys', 'Tavin', 'Corwen'], f: ['Aria', 'Lia', 'Mira', 'Sela', 'Nessa', 'Iriel'], fam: ['Brookfield', 'Ashdown', 'Fairwind', 'Holloway'] },
  dwarf: { w: 0.12, m: ['Borin', 'Dagnir', 'Gormli', 'Harbek', 'Kildrak', 'Morgran', 'Thorek', 'Ulfgar'], f: ['Brenna', 'Dagna', 'Hilda', 'Kathra', 'Mardred', 'Thora', 'Vistra'], fam: ['Stonehand', 'Ironfoot', 'Coppervein', 'Anvilborn', 'Deepdelver', 'Ashbeard'] },
  beastman: { w: 0.12, m: ['Rakhar', 'Vesh', 'Tarrak', 'Ghorra', 'Sarrin', 'Khaz'], f: ['Mhazri', 'Shira', 'Nala', 'Ressa', 'Tazhi', 'Ourra'], fam: ['Redmane', 'Duskpaw', 'Tallgrass', 'Sunstripe'] },
  lizardman: { w: 0.11, m: ['Zasha', 'Kururu', 'Shusu', 'Rokoro', 'Gagu', 'Zezu'], f: ['Rurii', 'Shisa', 'Kiki', 'Nunu', 'Sassa', 'Riru'], fam: ['Rara', 'Shasha', 'Kuku', 'Zuzu', 'Gaga'] },
  bafolk: { w: 0.12, m: ['Bram', 'Hesk', 'Molk', 'Taggra', 'Durn', 'Gerrek'], f: ['Vessa', 'Orla', 'Hetta', 'Brisa', 'Magga', 'Tilla'], fam: ['Crookhorn', 'Stonehoof', 'Highpasture', 'Greyfleece'] },
  birdman: { w: 0.1, m: ['Kree', 'Skarr', 'Hessk', 'Rhaa', 'Tirro', 'Ekrik'], f: ['Skarra', 'Tiriel', 'Aquila', 'Kessa', 'Rhiwa', 'Lirri'], fam: ['Highnest', 'Swiftwing', 'Stormcrest', 'Cliffcall'] },
  naga: { w: 0.09, m: ['Sesshar', 'Nahrith', 'Ossarin', 'Thessk', 'Vahss', 'Ishkar'], f: ['Ilssa', 'Veshka', 'Sythia', 'Nessira', 'Sashka', 'Ysshi'], fam: ['Coilborn', 'Deeppool', 'Greenscale', 'Stillwater'] },
  minotaur: { w: 0.11, m: ['Haurok', 'Brunn', 'Gorrum', 'Mokra', 'Durgha', 'Torvak'], f: ['Taurga', 'Hilda', 'Marru', 'Bessa', 'Ondra', 'Grenna'], fam: ['Hornbreaker', 'Ironhide', 'Bellowmane', 'Stonebrow'] },
};
const CC_LIST = Object.keys(CC_PEOPLES);
export const COUNCIL_TITLES = {
  envoy: 'Envoy of the Council', clerk: 'Clerk of the Council', delegate: 'Representative', guard: 'City Guard', captain: 'Captain of the City Guard',
  arcanist: 'Arcanist', coach: 'Coachmaster', craftsman: 'Craftsman',
};
// the peoples who send a representative to sit in the hall by day (this game's list)
const CC_DELEGATES = ['elf', 'dwarf', 'beastman', 'lizardman', 'bafolk', 'birdman', 'naga', 'minotaur'];
const PEOPLE_NAME = { human: 'humans', elf: 'elves', half_elf: 'half-elves', dwarf: 'dwarves', beastman: 'beastmen', lizardman: 'lizardmen', bafolk: 'bafolk', birdman: 'birdmen', naga: 'naga', minotaur: 'minotaurs' };
const CC_GUARD = { armor: 'chain', armorCol: 0x6a7068, weapon: 'spear', metal: 'steel', shield: true, cape: 0x2a5a4a };
const CC_ROBE = { armor: 'robe', armorCol: 0x2a5a4a, weapon: 'none' };

function buildCouncilRoster(plan, seed) {
  const rng = new RNG(seed ^ hashStr('argland'));
  const B = plan.buildings, M = plan.meta, C = M.council;
  const npcs = {};
  const peopleOf = () => { let r = rng.float(0, 1); for (const k of CC_LIST) { r -= CC_PEOPLES[k].w; if (r <= 0) return k; } return 'elf'; };
  const name = (race, sex, fam = rng.pick(CC_PEOPLES[race].fam)) => `${rng.pick(sex === 'f' ? CC_PEOPLES[race].f : CC_PEOPLES[race].m)} ${fam}`;
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager, r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(30 + lvl * lvl * 8 * r.float(0.5, 1.5)),
      karma: 30, title: info.title, sched: info.sched, traits: [], place: 'argland', city: 'argland', ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const houses = Object.keys(B).filter((k) => k.startsWith('cc_house'));
  const homeFor = (i) => (houses.length ? houses[i % houses.length] : null);
  const sexOf = (p = 0.5) => (rng.chance(p) ? 'f' : 'm');
  // The Council Inn: a dwarf keeps it, a beastman serves
  if (B.cc_inn) {
    add({ id: 'cc_innkeeper', race: 'dwarf', name: name('dwarf', 'f'), sex: 'f', role: 'innkeeper', home: 'cc_inn', bed: 0, work: 'cc_inn:work', look: { shirt: 0x8a5a3a, apron: true }, lvl: 6,
      bio: 'Keeps the Council Inn, with beds long and short and a cellar of every people\'s drink. She has heard every tongue in the Council State spoken at her tables.' });
    add({ id: 'cc_server', race: 'beastman', name: name('beastman', 'm'), sex: 'm', role: 'barmaid', title: 'Server', home: 'cc_inn', bed: 0, work: 'cc_inn:customer', look: { shirt: 0x6a4a2a } });
  }
  // The Council Hall: the envoy who hears travellers from the Kingdom (the 'council' venue), two clerks, and by day a
  // representative of each of the peoples between the benches
  if (C) {
    add({ id: 'cc_envoy', race: 'elf', name: name('elf', 'f'), sex: 'f', role: 'clerk', title: COUNCIL_TITLES.envoy, sched: 'official', home: homeFor(0), bed: 0, workAt: C.envoy, venue: 'council', look: { ...CC_ROBE, hair: 0xe8d8a0 }, lvl: 22,
      bio: 'Speaks for the Council to travellers from the west. Lately she asks them all the same questions: about a white tomb in the Kingdom\'s grasslands, a masked magic caster, and undead that do not rot.' });
    C.clerks.forEach((at, i) => {
      const race = ['dwarf', 'naga'][i], sex = sexOf();
      add({ id: `cc_clerk_${i}`, race, name: name(race, sex), sex, role: 'clerk', title: COUNCIL_TITLES.clerk, sched: 'official', home: homeFor(2 + i), bed: 0, workAt: at, look: { ...CC_ROBE, armorCol: 0x4a4a3a }, lvl: 8 });
    });
    CC_DELEGATES.forEach((race, i) => {
      const sex = sexOf(), at = C.seats[i % C.seats.length];
      add({ id: `cc_delegate_${race}`, race, name: name(race, sex), sex, role: 'clerk', title: COUNCIL_TITLES.delegate, sched: 'official', home: homeFor(5 + i * 3), bed: 0, workAt: at, look: { armor: 'robe', armorCol: [0x2a5a4a, 0x5a3a2a, 0x3a3a5a, 0x6a5a2a][i % 4] }, lvl: 14,
        bio: `Sits in the Council Hall for the ${PEOPLE_NAME[race]} of the Council State.` });
    });
  }
  // The arcanists' house (rpg/travel.js CITY_SHOPS.argland.arcana)
  if (B.cc_arcana) add({ id: 'cc_arcanist', race: 'naga', name: name('naga', 'f'), sex: 'f', role: 'clerk', title: COUNCIL_TITLES.arcanist, sched: 'official', home: 'cc_arcana', bed: 0, work: 'cc_arcana:work', venue: 'arcana', look: { armor: 'robe', armorCol: 0x3a2a5a }, lvl: 16,
    bio: 'Sells potions, rings and books of magic from the arcanists\' house by the bridge, and buys any magic or potion a traveller brings.' });
  // The four stalls on the market square
  const wares = ['silks and cloth from the east', 'spices, and wine from the river farms', 'cloth, and clothes cut for every shape of body', 'gems from the mountains'];
  const stallRace = ['lizardman', 'bafolk', 'elf', 'dwarf'];
  (M.market?.stalls || []).forEach((s, i) => {
    const race = stallRace[i], sex = sexOf();
    add({ id: `cc_stall_${i}`, race, name: name(race, sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 0, shirt: [0x3a6a5a, 0x8a6a2a, 0xe0dcd0, 0x6a3a2a][i] },
      bio: `Sells ${wares[i]} from a stall on the market square.` });
  });
  // The coach yard outside the West Gate
  if (M.coach) add({ id: 'cc_coachmaster', race: 'human', name: name('human', 'm'), sex: 'm', role: 'clerk', title: COUNCIL_TITLES.coach, sched: 'official', home: 'cc_coach', workAt: M.coach.work, venue: 'home',
    look: { shirt: 0x3a5a4a, hat: true }, lvl: 4, bio: 'Runs the coaches west from the Council City, by the long road through the Empire to the Kingdom and back.' });
  // The city guard on eight posts, two shifts, drawn from every people; their captain at the gate
  const posts = M.posts || [], guardRace = ['minotaur', 'beastman', 'lizardman', 'dwarf', 'elf', 'bafolk', 'naga', 'birdman'];
  for (let i = 0; i < posts.length; i++) {
    const race = guardRace[i % guardRace.length], sex = rng.chance(0.3) ? 'f' : 'm', cap = i === 0;
    add({ id: `cc_guard_${i}`, race, name: name(race, sex), sex, role: 'guard', title: cap ? COUNCIL_TITLES.captain : COUNCIL_TITLES.guard, home: 'cc_barracks', bed: i % Math.max(1, B.cc_barracks?.beds.length || 1),
      post: i, shift: i % 2, look: CC_GUARD, lvl: cap ? 18 : 10 + (i % 3) });
  }
  // The houses: one family of one people in each
  for (const id of houses) {
    const b = B[id], race = peopleOf(), P = CC_PEOPLES[race], fam = rng.pick(P.fam), beds = Math.max(1, b.beds.filter((x) => x.bed).length);
    const n = Math.min(3, beds + (rng.chance(0.4) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf(), child = i >= 2;
      const role = child ? 'child' : rng.pick(['laborer', 'villager', 'villager', 'merchant']);
      const r = { id: `${id}_${i}`, race, name: name(race, sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {} };
      if (role === 'merchant') { r.title = COUNCIL_TITLES.craftsman; r.sched = 'villager'; }
      add(r);
    }
  }
  // the barber's chair by the market (rpg/barber.js): their own seed, so nobody else in the city changes name
  if (M.market?.barber) { const br = new RNG(seed ^ 0xba4be7), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'cc_barber', race: 'half_elf', name: `${br.pick(CC_PEOPLES.half_elf[sex])} ${br.pick(CC_PEOPLES.half_elf.fam)}`, sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, look: { apron: true, shirt: 0x5a6a5a } }); }
  applyTailors(npcs);
  applyBarbers(npcs);
  return npcs;
}

// ------------------------------------------------------------------------------------------ Feo Jera
// The people of Feo Jera, the dwarves' capital (world/dwarfcity.js): dwarves all, named as the books name dwarves, a
// given name and a name for the family or a trade (Gondo Firebeard); every name here, every post and every look is
// this game's. The garrison holds the bridge, the gate and the barricade in the outer tunnels; the warden there pays
// the Council's bounty on the quagoa; the master smith works every metal; the farmers tend the mushrooms; a clerk
// keeps the Council Chamber. Kept with `place: 'dwarves'`.
const DWARF_M = ['Borin', 'Dagnir', 'Gormli', 'Harbek', 'Kildrak', 'Morgran', 'Thorek', 'Ulfgar', 'Bruni', 'Durgin', 'Falgrim', 'Grundi', 'Haldor', 'Korvin', 'Nordri', 'Orsik', 'Rurik', 'Torgga', 'Vondal', 'Baern'];
const DWARF_F = ['Brenna', 'Dagna', 'Hilda', 'Kathra', 'Mardred', 'Thora', 'Vistra', 'Amber', 'Bardryn', 'Eldeth', 'Finellen', 'Gunnloda', 'Helja', 'Ilde', 'Liftrasa', 'Riswynn', 'Sannl', 'Torbera'];
const DWARF_FAM = ['Stonehand', 'Ironfoot', 'Coppervein', 'Anvilborn', 'Deepdelver', 'Ashbeard', 'Goldvein', 'Hammerfall', 'Oakenshield', 'Rockseeker', 'Frostbeard', 'Emberforge', 'Granitebrow', 'Tunnelwright', 'Brewmaster', 'Flintlock', 'Strongarm', 'Silvertongue'];
export const FEO_TITLES = {
  guard: 'Soldier of the Garrison', captain: 'Captain of the Garrison', master: 'Master Smith', smith: 'Smith', clerk: 'Clerk of the Regency Council',
  warden: 'Warden of the Outer Tunnels', gate: 'Gatewarden', farmer: 'Mushroom Farmer', craftsman: 'Craftsman', miner: 'Miner',
};
const FEO_GUARD = { armor: 'chain', armorCol: 0x7a7e86, helm: 'helm', weapon: 'axe', metal: 'steel', shield: true, cape: 0x8a2a1a, beard: true };

function buildFeoRoster(plan, seed) {
  const rng = new RNG(seed ^ hashStr('dwarves'));
  const B = plan.buildings, M = plan.meta;
  const npcs = {};
  const name = (sex, fam = rng.pick(DWARF_FAM)) => `${rng.pick(sex === 'f' ? DWARF_F : DWARF_M)} ${fam}`;
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager, r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'dwarf', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(30 + lvl * lvl * 8 * r.float(0.5, 1.5)),
      karma: 30, title: info.title, sched: info.sched, traits: [], place: 'dwarves', city: 'dwarves', ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const houses = Object.keys(B).filter((k) => k.startsWith('feo_house'));
  const homeFor = (i) => (houses.length ? houses[i % houses.length] : null);
  const sexOf = (p = 0.45) => (rng.chance(p) ? 'f' : 'm');
  const beard = (sex) => (sex === 'm' ? { beard: true } : {});
  // The Hammer and Keg
  if (B.feo_inn) {
    add({ id: 'feo_innkeeper', name: name('m'), sex: 'm', role: 'innkeeper', home: 'feo_inn', bed: 0, work: 'feo_inn:work', look: { shirt: 0x6a4a2a, apron: true, beard: true }, lvl: 7,
      bio: 'Keeps the Hammer and Keg, the best ale under the mountain and the only beds for travellers. He has opinions about surface beer.' });
    add({ id: 'feo_server', name: name('f'), sex: 'f', role: 'barmaid', title: 'Server', home: 'feo_inn', bed: 0, work: 'feo_inn:customer', look: { shirt: 0x8a5a2a } });
  }
  // The smiths' row: the master smith sells and works every metal (rpg/smithing.js SMITH_TIER), the other two melt and rework
  SMITHS_IDS.forEach((id, i) => {
    if (!B[id]) return;
    const sex = i === 1 ? 'f' : 'm';
    add({ id, name: name(sex), sex, role: 'smith', title: i === 0 ? FEO_TITLES.master : FEO_TITLES.smith, home: id, bed: 0, work: id + ':work', ...(i === 0 ? { venue: 'smith' } : {}), look: { apron: true, bulky: true, ...beard(sex) }, lvl: i === 0 ? 24 : 12,
      bio: i === 0 ? 'The master smith of the smiths\' row. Sells mithril arms and armour, buys arms, armour and ore, and will rework anything, adamantite included, at the forge. There are no new runesmiths, and the master will tell you so.' : 'Works a forge on the smiths\' row: melting down, reworking and tempering, mithril at most.' });
  });
  // The Council Chamber's clerk, and the warden of the outer tunnels, who pays the Council's bounty
  if (M.chamber) add({ id: 'feo_clerk', name: name('f'), sex: 'f', role: 'clerk', title: FEO_TITLES.clerk, sched: 'official', home: homeFor(0), bed: 0, workAt: M.chamber.clerk, look: { armor: 'robe', armorCol: 0x5a3a2a }, lvl: 8,
    bio: 'Keeps the Council Chamber and its records. The Regency Council governs the kingdom here; she will not say when it next sits.' });
  if (M.tunnels) add({ id: 'feo_warden', name: name('m'), sex: 'm', role: 'clerk', title: FEO_TITLES.warden, sched: 'official', home: 'feo_barracks', bed: 0, workAt: M.tunnels.warden, venue: 'tunnels', look: { ...FEO_GUARD, cape: 0x3a3a3a }, lvl: 20,
    bio: 'Holds the barricade in the outer tunnels. The quagoa come up at night; he pays the Council\'s bounty to anyone who drives a band of them back down.' });
  // The four stalls of the market
  const wares = ['ale from the Hammer and Keg\'s own cellars', 'ore and ingots from the deep mines', 'cloth, furs and clothes cut for a dwarf or anyone else', 'picks, tools and lamp oil'];
  (M.market?.stalls || []).forEach((s, i) => {
    const sex = sexOf();
    add({ id: `feo_stall_${i}`, name: name(sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 0, shirt: [0x6a4a2a, 0x5a5a5a, 0x8a2a1a, 0x3a4a3a][i], ...beard(sex) },
      bio: `Sells ${wares[i]} from a stall in the market.` });
  });
  // The farmers in the mushroom farm
  for (let i = 0; i < 4; i++) {
    const sex = sexOf();
    add({ id: `feo_farmer_${i}`, name: name(sex), sex, role: 'laborer', title: FEO_TITLES.farmer, home: homeFor(3 + i * 4), bed: 0, workAt: { x: 152 + i * 8, y: 41, z: 117 + (i % 2) * 3 }, look: { shirt: 0x5a4a2a, ...beard(sex) },
      bio: 'Tends the mushroom beds. There is never enough food under the mountain.' });
  }
  // The gatewarden in the garrison's yard: no coach comes up the mountain, but the way home starts here
  if (M.coach) add({ id: 'feo_gatewarden', name: name('m'), sex: 'm', role: 'clerk', title: FEO_TITLES.gate, sched: 'official', home: 'feo_barracks', bed: 1, workAt: M.coach.work, venue: 'home',
    look: { ...FEO_GUARD, weapon: 'none', shield: false }, lvl: 10, bio: 'Keeps the gate of the garrison and sees travellers off down the mountain trail.' });
  // The garrison on its posts, two shifts; the captain at the bridgehead
  const posts = M.posts || [];
  for (let i = 0; i < posts.length; i++) {
    const sex = rng.chance(0.25) ? 'f' : 'm', cap = i === 0;
    add({ id: `feo_guard_${i}`, name: name(sex), sex, role: 'guard', title: cap ? FEO_TITLES.captain : FEO_TITLES.guard, home: 'feo_barracks', bed: i % Math.max(1, B.feo_barracks?.beds.length || 1),
      post: i, shift: i % 2, look: { ...FEO_GUARD, beard: sex === 'm' }, lvl: cap ? 18 : 10 + (i % 3) });
  }
  // The houses
  for (const id of houses) {
    const b = B[id], fam = rng.pick(DWARF_FAM), beds = Math.max(1, b.beds.filter((x) => x.bed).length);
    const n = Math.min(3, beds + (rng.chance(0.4) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf(), child = i >= 2;
      const role = child ? 'child' : rng.pick(['laborer', 'villager', 'villager', 'merchant']);
      const r = { id: `${id}_${i}`, name: name(sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.6 } : beard(sex) };
      if (role === 'merchant') { r.title = FEO_TITLES.craftsman; r.sched = 'villager'; }
      if (role === 'laborer') r.title = FEO_TITLES.miner;
      add(r);
    }
  }
  // Gondo Firebeard, who calls himself a rune developer: a smith of the story's volume 11 (data/story_recruits.js).
  // That he lodges at the Hammer and Keg and works a borrowed corner of the third forge is this game's. Kept out of the
  // city's seed.
  if (B.feo_inn) add({ id: 'gondo', name: 'Gondo Firebeard', sex: 'm', role: 'villager', title: 'Self-styled Rune Developer', preset: 'gondo', home: 'feo_inn', work: B[SMITHS_IDS[2]] ? SMITHS_IDS[2] + ':work' : 'feo_inn:customer', lvl: 11, canon: true,
    bio: 'The son of a master runesmith, who calls himself a "rune developer". His own runes are worse than an apprentice\'s, and he knows it. Nobody under the mountain thinks runecraft has a future, except him.' });
  // the barber's chair by the market (rpg/barber.js): their own seed, so nobody else in the city changes name
  if (M.market?.barber) { const br = new RNG(seed ^ 0xba4be7), sex = br.chance(0.5) ? 'm' : 'f'; add({ id: 'feo_barber', name: `${br.pick(sex === 'f' ? DWARF_F : DWARF_M)} ${br.pick(DWARF_FAM)}`, sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, look: { apron: true, shirt: 0x6a5a4a, ...beard(sex) } }); }
  applyTailors(npcs);
  applyBarbers(npcs);
  return npcs;
}
const SMITHS_IDS = ['feo_smith_0', 'feo_smith_1', 'feo_smith_2'];

// ------------------------------------------------------------------ the north of the Holy Kingdom (world/roble.js)
// From the books: the Holy Knight Commander Remedios Custodio, who leads the liberation army; her adjutant Gustav
// Montagnes; the squire Neia Baraja, who attended the Sorcerer King and, after, preaches that he is justice. Their
// levels, where they stand in the camp, and everyone else here (the Wall's garrison, the people of Varrow, the camp's
// quartermaster, priest and sergeant, its paladins and soldiers) are this game's. Who is here follows the war:
// northSettle, on every arrival and every change of the story's flags while you are here (game.js).
const RN_M = ['Ambrosio', 'Benedicto', 'Cesar', 'Dario', 'Esteban', 'Fabio', 'Gaspar', 'Hugo', 'Ignacio', 'Joaquin', 'Lucio', 'Marco', 'Nicanor', 'Octavio', 'Pascual', 'Rafael', 'Sergio', 'Tomas', 'Valerio'];
const RN_F = ['Alba', 'Beatriz', 'Celia', 'Dalia', 'Elena', 'Flora', 'Gracia', 'Ines', 'Julia', 'Lucia', 'Marta', 'Nieves', 'Olivia', 'Paloma', 'Rosa', 'Sofia', 'Teresa', 'Vera'];
const RN_FAM = ['Abrantes', 'Baeza', 'Carmona', 'Dorado', 'Escobar', 'Ferrer', 'Galvez', 'Herrera', 'Ibarra', 'Lozano', 'Medina', 'Navarro', 'Olmedo', 'Pardo', 'Quintero', 'Robles', 'Salcedo', 'Toledo', 'Varela'];
export const NORTH_TITLES = { wallcap: 'Captain of the Wall', wall: 'Soldier of the Wall', quarter: 'Quartermaster', priest: 'Field priest', sergeant: 'Sergeant of the liberation army', paladin: 'Paladin', soldier: 'Soldier of the liberation army', prisoner: 'Prisoner', refugee: 'Freed from the camp' };
const RN_PALADIN = { armor: 'plate', armorCol: 0xc8ccd4, trim: 0xd8c27a, cape: 0xf0f0ec, helm: 'helm', weapon: 'sword', metal: 'steel', shield: true };
const RN_SOLDIER = { armor: 'chain', armorCol: 0x8a8e98, cape: 0xe8e8e0, helm: 'helm', weapon: 'spear', metal: 'steel' };
const RN_WALL = { armor: 'chain', armorCol: 0x7a7e88, cape: 0x3a4a8a, helm: 'helm', weapon: 'spear', metal: 'steel' };
function buildNorthRoster(plan, seed) {
  const rng = new RNG(seed ^ hashStr('holy_north'));
  const B = plan.buildings, M = plan.meta, SP = M.spots, H = M.holy_north;
  const npcs = {};
  const name = (sex, fam = rng.pick(RN_FAM)) => `${rng.pick(sex === 'f' ? RN_F : RN_M)} ${fam}`;
  const at = (x, z, d = 0) => ({ x: x + rng.int(-d, d), y: null, z: z + rng.int(-d, d), loose: true });
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager, r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(20 + lvl * lvl * 6 * r.float(0.5, 1.5)),
      karma: 60, title: info.title, sched: info.sched, traits: [], place: 'holy_north', city: 'holy_north', ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  // the story's three
  add({ id: 'remedios', name: 'Remedios Custodio', sex: 'f', role: 'hero', title: 'Holy Knight Commander', preset: 'remedios', sched: 'camp', canon: true, lvl: 31,
    campAt: at(SP.hq.x - 2, SP.hq.z - 2), workAt: at(SP.hq.x, SP.hq.z + 6), north: 'command',
    bio: 'Holy Knight Commander of the Roble Holy Kingdom\'s paladins, and the strongest of them: she carries the holy sword Safarlink. She leads what is left of the north\'s army, and believes in justice the way other people believe in the ground under their feet.' });
  add({ id: 'gustav', name: 'Gustav Montagnes', sex: 'm', role: 'hero', title: 'Vice-Commander of the Paladin Order', preset: 'gustav', sched: 'camp', canon: true, lvl: 22,
    campAt: at(SP.hq.x + 2, SP.hq.z - 2), workAt: at(SP.hq.x - 1, SP.hq.z + 1), north: 'command',
    bio: 'Remedios Custodio\'s adjutant, and the one who does the thinking she leaves to others: the maps, the stores, the count of the living and the dead.' });
  add({ id: 'neia', name: 'Neia Baraja', sex: 'f', role: 'hero', title: 'Squire of the Paladin Order', preset: 'neia', sched: 'camp', canon: true, lvl: 12,
    campAt: at(SP.preach.x - 3, SP.preach.z), workAt: at(SP.preach.x, SP.preach.z), north: 'neia',
    bio: 'A squire of the paladins, with a glare she got from her father that makes strangers step back from her. She was set to attend the Sorcerer King while he was in the Holy Kingdom.' });
  // the Wall's garrison, before the war (and after it, in the camp, if you held the Wall with them)
  const bar = B.rn_barracks, posts = M.posts || [];
  add({ id: 'rn_wallcap', name: name('m'), sex: 'm', role: 'guard', title: NORTH_TITLES.wallcap, sched: 'official', home: 'rn_barracks', bed: 0, workAt: at(H.landmarks[0].x - 6, H.landmarks[0].z + 3), venue: 'front', north: 'wall', look: { ...RN_WALL, helm: null, armor: 'plate' }, lvl: 18,
    bio: 'Keeps this stretch of the Great Wall: its gate, its towers and the men on them. The hill tribes raid it every season, and every season he sends them back over it.' });
  for (let i = 0; i < 4; i++) {
    const sex = rng.chance(0.25) ? 'f' : 'm';
    add({ id: `rn_wall_${i}`, name: name(sex), sex, role: 'guard', title: NORTH_TITLES.wall, home: 'rn_barracks', bed: (i + 1) % Math.max(1, bar?.beds.length || 1), post: i, shift: i % 2, north: 'wall', look: RN_WALL, lvl: 8 + (i % 3) });
  }
  add({ id: 'rn_wallquarter', name: name('f'), sex: 'f', role: 'clerk', title: 'Keeper of the Wall\'s stores', sched: 'official', home: 'rn_barracks', bed: 0, work: 'rn_barracks:work', venue: 'quartermaster', north: 'wall', look: { shirt: 0x5a5a6a, apron: true }, lvl: 5,
    bio: 'Keeps the garrison\'s stores in the barracks behind the gate, and sells what can be spared to the volunteers who come up from Elmsport.' });
  // the people of Varrow: at home before the war; in the demi-humans' pens while the prison camp stands; in the
  // liberation army's camp once it is broken; home again when the village is rebuilt
  const houses = Object.keys(B).filter((k) => k.startsWith('rn_house'));
  houses.forEach((h, i) => {
    const fam = RN_FAM[(i * 5 + 3) % RN_FAM.length];
    for (let k = 0; k < 2; k++) {
      const sex = k ? 'f' : 'm', id = `rn_vil_${i * 2 + k}`;
      add({ id, name: name(sex, fam), sex, role: k ? 'villager' : 'farmer', home: h, bed: k, north: 'village', look: { shirt: [0x6a5a3a, 0x8a6a4a, 0x5a6a4a][(i + k) % 3] },
        pen: H.pens[(i * 2 + k) % H.pens.length], refuge: H.camp[(i * 2 + k) % H.camp.length],
        bio: `Farms outside Varrow, the last village before the Great Wall, as ${sex === 'f' ? 'her' : 'his'} family always has.` });
    }
  });
  // the liberation army's camp in the western hills
  add({ id: 'rn_quarter', name: name('m'), sex: 'm', role: 'clerk', title: NORTH_TITLES.quarter, sched: 'camp', campAt: at(SP.quarter.x + 3, SP.quarter.z + 5), workAt: at(SP.quarter.x, SP.quarter.z), venue: 'quartermaster', north: 'camp', look: { ...RN_SOLDIER, helm: null, apron: true }, lvl: 9,
    bio: 'Keeps the liberation army\'s stores: what was carried out of the burning towns, what was taken back from the war bands, and never enough of either.' });
  add({ id: 'rn_priest', name: name('f'), sex: 'f', role: 'priest', title: NORTH_TITLES.priest, sched: 'camp', campAt: at(SP.hospital.x, SP.hospital.z + 3), workAt: at(SP.hospital.x, SP.hospital.z), venue: 'chapel', north: 'camp', look: { armor: 'priest', armorCol: 0xe8e8e0, trim: 0xd8c27a }, lvl: 16,
    bio: 'A priest of the Holy Kingdom who runs the field hospital, healing anyone who comes in from the fighting for what they can give.' });
  add({ id: 'rn_sergeant', name: name('m'), sex: 'm', role: 'guard', title: NORTH_TITLES.sergeant, sched: 'camp', campAt: at(48, 60), workAt: at(74, 75), venue: 'front', north: 'camp', look: { ...RN_SOLDIER, armor: 'plate', helm: null }, lvl: 17,
    bio: 'Sends the volunteers out against the war bands, two or three days a week, and counts how many come back.' });
  for (let i = 0; i < 4; i++) {
    const sex = i % 2 ? 'f' : 'm', p = H.camp[i % H.camp.length];
    add({ id: `rn_pal_${i}`, name: name(sex), sex, role: 'guard', title: NORTH_TITLES.paladin, sched: i < 2 ? 'guard' : 'camp', post: 4 + (i % 2), shift: i % 2, campAt: at(p.x, p.z, 1), workAt: at(SP.hq.x + (i - 1.5) * 3, SP.hq.z + 8), north: 'camp', look: RN_PALADIN, lvl: 14 + i });
  }
  for (let i = 0; i < 6; i++) {
    const sex = rng.chance(0.35) ? 'f' : 'm', p = H.camp[(i + 3) % H.camp.length];
    add({ id: `rn_sol_${i}`, name: name(sex), sex, role: 'guard', title: NORTH_TITLES.soldier, sched: 'camp', campAt: at(p.x, p.z, 2), workAt: at(22 + (i % 3) * 2, 74 + (i >> 1) * 3), north: 'camp', look: RN_SOLDIER, lvl: 6 + (i % 4) });
  }
  return npcs;
}
// Who of the north is here now, and where they sleep and keep their day, by the story's flags and the day. A
// record of `north` kinds; only the people of this map (n.city 'holy_north').
export function northSettle(S) {
  const F = S.flags || {}, day = Math.floor((S.t || 0) / 86400);
  const war = !!F['holy.war'], freed = !!F['holy.freed'], rebuilt = !!F['holy.rebuilt'];
  const camp = war && !rebuilt; // the liberation army's camp stands
  const pens = war && !F['holy.camp_freed'] && !freed; // the prison camp stands
  for (const n of Object.values(S.npcs || {})) {
    if (n.city !== 'holy_north' || !n.north || n.inParty || n.guildNPC) continue;
    switch (n.north) {
      case 'command': // Remedios and Gustav, while the war lasts (Remedios south with the envoys, days 202 to 208)
        n.away = !war || freed || (n.id === 'remedios' && day >= 202 && day < 208);
        break;
      case 'neia': // with the Sorcerer King until he falls (sim/director.js holy_fall); in the camp after, preaching
        n.away = !F['sorcerer.fallen'] && !freed;
        if (rebuilt) { n.campAt = { x: 100, y: null, z: 133, loose: true }; n.workAt = { x: 103, y: null, z: 131, loose: true }; n.title = 'Preacher of the Sorcerer King\'s justice'; }
        else if (freed) n.title = 'Preacher of the Sorcerer King\'s justice';
        break;
      case 'wall': // the garrison: on the Wall before the war; lost with it, unless you held your stretch with them
        if (!war) { n.away = false; break; }
        if (!F['holy.wall_held']) { n.alive = false; break; }
        n.away = rebuilt; // (home to the south once the north is rebuilt)
        if (!n.walled) { n.walled = true; n.sched = 'camp'; n.home = null; n.post = null; n.campAt = { x: 30 + (hashStr(n.id) % 20), y: null, z: 58, loose: true }; n.workAt = { x: 66, y: null, z: 72 + (hashStr(n.id) % 8), loose: true }; }
        if (n.venue === 'front' || n.venue === 'quartermaster') n.venue = null; // (the camp's own keep the front and the stores now)
        break;
      case 'camp': n.away = !camp; break;
      case 'village': {
        if (!war || rebuilt) { n.away = false; n.sched = ROLE_INFO[n.role]?.sched || 'villager'; delete n.campAt; delete n.workAt; delete n.prisoner; n.title = ROLE_INFO[n.role]?.title || 'Villager'; break; }
        // those the raid could not save, when it was made without you (sim/director.js holy_camp)
        const k = +n.id.split('_').pop();
        if (F['holy.camp_freed'] && !F['holy.camp_you'] && k % 5 === 4) { n.alive = false; break; }
        n.away = false; n.sched = 'camp';
        if (pens) { n.campAt = n.workAt = { ...n.pen, loose: true }; n.prisoner = true; n.title = NORTH_TITLES.prisoner; }
        else { n.campAt = n.workAt = { ...n.refuge, loose: true }; delete n.prisoner; n.title = NORTH_TITLES.refugee; }
        break;
      }
    }
  }
}
