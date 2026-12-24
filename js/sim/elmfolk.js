// The people of Elmsport (world/elmsport.js): the harbour-master and his dockers and sailors, the innkeeper of the
// Lantern and Anchor, the keepers of the four market stalls, the Paladin Order's house and its recruiting sergeant,
// the port guard, and a family in every house. The Holy Kingdom and its paladins are the books'; every one of these
// people is this game's.
import { RNG, hashStr } from '../core/math.js';
import { ROLE_INFO } from './npcs.js';

const M_NAMES = ['Alonso', 'Baltasar', 'Cristobal', 'Diego', 'Efrain', 'Felipe', 'Gonzalo', 'Hernan', 'Isidro', 'Jacinto', 'Leandro', 'Mauricio', 'Nestor', 'Onofre', 'Placido', 'Ramiro', 'Salvador', 'Teodoro', 'Ulises', 'Vicente'];
const F_NAMES = ['Adela', 'Blanca', 'Carmela', 'Dolores', 'Estela', 'Fabiola', 'Graciela', 'Herminia', 'Isabel', 'Jimena', 'Leocadia', 'Milagros', 'Noelia', 'Odalys', 'Pilar', 'Rufina', 'Soledad', 'Trinidad', 'Ursula', 'Ximena'];
const FAMS = ['Anclares', 'Barquero', 'Costa', 'Del Puerto', 'Espinosa', 'Farol', 'Galera', 'Hidalgo', 'Iturbe', 'Jarcia', 'Lonja', 'Marinero', 'Navas', 'Olivar', 'Pescador', 'Quilla', 'Redondo', 'Salinas', 'Timon', 'Velero'];
export const ELM_TITLES = { harbour: 'Harbour-master', docker: 'Docker', sailor: 'Sailor', coach: 'Coachmaster', guard: 'Port guard', captain: 'Captain of the port guard', paladin: 'Paladin', quarter: 'Keeper of the Order\'s stores', recruiter: 'Recruiting sergeant', craftsman: 'Ropemaker', clerk: 'Harbour clerk' };
const PALADIN = { armor: 'plate', armorCol: 0xc8ccd4, trim: 0xd8c27a, cape: 0xf0f0ec, helm: 'helm', weapon: 'sword', metal: 'steel', shield: true };
const GUARD = { armor: 'chain', armorCol: 0x7a7e88, cape: 0x2a4a8a, helm: 'helm', weapon: 'spear', metal: 'steel' };

export function buildElmRoster(plan, seed) {
  const rng = new RNG(seed ^ hashStr('holy'));
  const B = plan.buildings, M = plan.meta, npcs = {};
  const used = new Set();
  const name = (sex, fam = rng.pick(FAMS)) => { let t; for (let k = 0; k < 40; k++) { t = `${rng.pick(sex === 'f' ? F_NAMES : M_NAMES)} ${fam}`; if (!used.has(t)) break; } used.add(t); return t; };
  const sexOf = (p = 0.5) => (rng.chance(p) ? 'f' : 'm');
  const add = (n) => {
    const info = ROLE_INFO[n.role] || ROLE_INFO.villager, r = new RNG(hashStr(n.id));
    const lvl = n.lvl || r.int(info.lvl[0], info.lvl[1]);
    npcs[n.id] = {
      race: 'human', alive: true, aff: 0, trust: 0, fear: 0, met: false, mem: [], gold: Math.round(25 + lvl * lvl * 7 * r.float(0.5, 1.5)),
      karma: 55, title: info.title, sched: info.sched, traits: [], place: 'holy', city: 'holy', ...n, lvl, look: { seed: n.id, ...(n.look || {}) },
    };
  };
  const houses = Object.keys(B).filter((k) => k.startsWith('elm_house'));
  const quay = M.quay || [];
  // the inn
  add({ id: 'elm_innkeeper', name: name('f'), sex: 'f', role: 'innkeeper', home: 'elm_inn', bed: 0, work: 'elm_inn:work', look: { shirt: 0x2a5a7a, apron: true, hair: 0x2a1a12 }, lvl: 6,
    bio: 'Keeps the Lantern and Anchor. She keeps a lamp in the front window for every ship that is late, and has never once let it go out.' });
  add({ id: 'elm_server', name: name('m'), sex: 'm', role: 'barmaid', title: 'Server', home: 'elm_inn', bed: 0, work: 'elm_inn:customer', look: { shirt: 0xc8b890 } });
  // the harbour
  add({ id: 'elm_harbourmaster', name: name('m'), sex: 'm', role: 'clerk', title: ELM_TITLES.harbour, sched: 'official', home: 'elm_harbour', bed: 0, workAt: quay[0], look: { shirt: 0x22324a, hat: true, beard: true, hair: 0x8a8a8a }, lvl: 9,
    bio: 'Knows every keel that ties up at Elmsport, what it carries, what it says it carries, and the difference between the two.' });
  for (let i = 1; i < quay.length; i++) {
    const sex = sexOf(0.25), sailor = i >= 5;
    add({ id: `elm_dock_${i}`, name: name(sex), sex, role: 'laborer', title: sailor ? ELM_TITLES.sailor : ELM_TITLES.docker, sched: 'official', home: sailor ? 'elm_inn' : houses[(i * 3) % Math.max(1, houses.length)] || 'elm_inn', bed: 1, workAt: quay[i],
      look: { shirt: [0x3a5a7a, 0x7a4a3a, 0xd8d0c0, 0x4a4a4a][i % 4], hair: [0x2a1a12, 0x5a3a20, 0x1a1a1a][i % 3] },
      bio: sailor ? 'Between ships, and in no hurry about it.' : 'Unloads whatever the tide brings, and can tell you its weight before it is off the ship.' });
  }
  // the market
  const wares = ['salt from the pans down the coast', 'cloth and rope', 'the morning\'s catch, smoked, salted or still moving', 'potions and salves out of the north'];
  (M.market?.stalls || []).forEach((s, i) => {
    const sex = sexOf(0.6);
    add({ id: `elm_stall_${i}`, name: name(sex), sex, role: 'merchant', stall: i, venue: 'market', home: null, look: { apron: i % 2 === 0, shirt: [0xd8d8d0, 0x2a4a7a, 0x4a6a6a, 0x7a3a4a][i] }, bio: `Sells ${wares[i % 4]} from a stall on the market square.` });
  });
  // the Paladin Order's house
  const beds = Math.max(1, B.elm_order?.beds.length || 1), door = B.elm_order.door;
  add({ id: 'elm_quarter', name: name('f'), sex: 'f', role: 'clerk', title: ELM_TITLES.quarter, sched: 'official', home: 'elm_order', bed: 0, workAt: { x: door.x - 3, y: door.y, z: door.z }, venue: 'order', look: { armor: 'chain', armorCol: 0xb8bcc4, cape: 0xf0f0ec, hair: 0x6a4a2a }, lvl: 14,
    bio: 'Keeps the Paladin Order\'s stores in Elmsport, and sells what the Order can spare to people it trusts not to pawn it.' });
  add({ id: 'elm_recruiter', name: name('m'), sex: 'm', role: 'guard', title: ELM_TITLES.recruiter, sched: 'official', home: 'elm_order', bed: 1 % beds, workAt: { x: door.x + 3, y: door.y, z: door.z }, venue: 'front', look: { ...PALADIN, helm: null, beard: true }, lvl: 18,
    bio: 'Signs up volunteers for the Great Wall. He lost two fingers there, and tells everyone a different story about how.' });
  for (let i = 0; i < 2; i++) { const sex = i ? 'f' : 'm'; add({ id: `elm_paladin_${i}`, name: name(sex), sex, role: 'guard', title: ELM_TITLES.paladin, home: 'elm_order', bed: (2 + i) % beds, post: 2 + i, shift: i, look: PALADIN, lvl: 16 + i }); }
  // the port guard, two shifts; and the coach yard outside the gate
  for (let i = 0; i < 6; i++) {
    const sex = rng.chance(0.25) ? 'f' : 'm', cap = i === 0;
    add({ id: `elm_guard_${i}`, name: name(sex), sex, role: 'guard', title: cap ? ELM_TITLES.captain : ELM_TITLES.guard, home: 'elm_order', bed: (4 + i) % beds, post: [0, 1, 4, 5, 0, 4][i], shift: i < 4 ? i % 2 : 1 - (i % 2), look: GUARD, lvl: cap ? 14 : 8 + (i % 3) });
  }
  add({ id: 'elm_coachmaster', name: name('m'), sex: 'm', role: 'clerk', title: ELM_TITLES.coach, sched: 'official', home: 'elm_coach', workAt: M.coach.work, venue: 'home', look: { shirt: 0x6a5a3a, hat: true }, lvl: 4,
    bio: 'Runs the road coaches from the East Gate through the Kingdom and back, fourteen days each way, and is always just about to retire.' });
  // the houses
  houses.forEach((id) => {
    const b = B[id], fam = rng.pick(FAMS), bn = Math.max(1, b.beds.filter((x) => x.bed).length), n = Math.min(3, bn + (rng.chance(0.4) ? 1 : 0));
    for (let i = 0; i < n; i++) {
      const sex = i === 0 ? 'm' : i === 1 ? 'f' : sexOf(), child = i >= 2, role = child ? 'child' : rng.pick(['laborer', 'villager', 'villager', 'merchant', 'clerk']);
      const r = { id: `${id}_${i}`, name: name(sex, fam), sex, role, home: id, bed: Math.min(i, b.beds.length - 1), look: child ? { scale: 0.68 } : {} };
      if (role === 'merchant') { r.title = ELM_TITLES.craftsman; r.sched = 'villager'; }
      if (role === 'clerk') { r.title = ELM_TITLES.clerk; r.sched = 'official'; r.workAt = { x: 66 + (hashStr(id) % 3), y: B.elm_harbour.door.y, z: 96 + (hashStr(id + 'z') % 3) }; }
      add(r);
    }
  });
  if (M.market?.barber) { const sex = sexOf(); add({ id: 'elm_barber', name: name(sex), sex, role: 'merchant', venue: 'market', home: null, workAt: M.market.barber.work, sched: 'official', title: 'Barber', look: { apron: true, shirt: 0xe0dcd0 } }); }
  return npcs;
}
