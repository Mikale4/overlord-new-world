// A small set of line icons (24×24, drawn with currentColor) used across the interface.
const P = {
  sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>',
  dagger: '<path d="M12 2l2.2 10H9.8z"/><path d="M8 12h8"/><path d="M12 12v6"/><path d="M10 21h4"/>',
  axe: '<path d="M14 3l7 7-4 1.5-4.5-4.5z"/><path d="M14.5 7.5 3 19l2 2L16.5 9.5"/>',
  spear: '<path d="M20 4l-3 7-4-4z"/><path d="M15 9 4 20"/>',
  bow: '<path d="M5 20C15 20 20 15 20 5"/><path d="M5 20 20 5"/><path d="M16 5h4v4"/>',
  staff: '<path d="M6 21 15 9"/><circle cx="17" cy="6" r="3"/><path d="M17 1.5v1.2M21.5 6h-1.2M20.2 2.8l-.8.8"/>',
  fist: '<path d="M7 11V7.5a1.8 1.8 0 0 1 3.6 0V11"/><path d="M10.6 10V6a1.8 1.8 0 0 1 3.6 0v5"/><path d="M14.2 10.5a1.8 1.8 0 0 1 3.6 0V14a7 7 0 0 1-7 7h-1A5.5 5.5 0 0 1 4 15.5V13a2 2 0 0 1 3-1.7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  guard: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  star: '<path d="M12 2.5l2.8 6.4 6.9.6-5.2 4.6 1.6 6.8L12 17.3 5.9 20.9l1.6-6.8L2.3 9.5l6.9-.6z"/>',
  spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3.5 3.5M15.5 15.5 19 19M5 19l3.5-3.5M15.5 8.5 19 5"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7 15h10"/>',
  run: '<circle cx="14" cy="4" r="2"/><path d="M7 21l3-6 3 2v5"/><path d="M10 15l1.5-6 3.5 3h4"/><path d="M6 11l5.5-2"/>',
  eye: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  hourglass: '<path d="M6 2h12M6 22h12"/><path d="M7 2c0 6 10 6 10 10S7 16 7 22"/><path d="M17 2c0 6-10 6-10 10s10 4 10 10"/>',
  auto: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  fast: '<path d="M3 5l8 7-8 7z"/><path d="M12 5l8 7-8 7z"/>',
  next: '<path d="M4 5l9 7-9 7z"/><path d="M18 5v14"/>',
  skull: '<path d="M12 2.5a8 8 0 0 0-8 8c0 3 1.7 4.8 3 5.8V20h10v-3.7c1.3-1 3-2.8 3-5.8a8 8 0 0 0-8-8z"/><circle cx="9" cy="11" r="1.6"/><circle cx="15" cy="11" r="1.6"/><path d="M10 20v-2M14 20v-2"/>',
  heart: '<path d="M12 21s-8.5-5.2-8.5-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 15.8 12 21 12 21z"/>',
  cross: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  wing: '<path d="M3 19C3 10 9 4 21 3c-2 3-2 5-1 8-3-1-5 0-6 3-2-2-4-1-6 1-1 1-2 2-5 4z"/><path d="M3 19 20 4M8 15l5-9M14 14l-1-8" fill="none"/>',
  flame: '<path d="M12 22c4 0 7-2.8 7-7 0-4-3-6-4-9-1 2-2 3-3 3 0-2-1-4-3-6 0 4-4 7-4 12 0 4.2 3 7 7 7z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  snow: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10"/><path d="M9 3.5 12 6l3-2.5M9 20.5 12 18l3 2.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  moon: '<path d="M20 15A8.5 8.5 0 1 1 9 4a6.5 6.5 0 0 0 11 11z"/>',
  leaf: '<path d="M5 21c0-9 6-15.5 16-16-.5 10-7 16-16 16z"/><path d="M5 21l8.5-8.5"/>',
  drop: '<path d="M12 2.5s7 7.5 7 12.5a7 7 0 0 1-14 0c0-5 7-12.5 7-12.5z"/>',
  paw: '<circle cx="6" cy="10" r="2"/><circle cx="10" cy="6" r="2"/><circle cx="14" cy="6" r="2"/><circle cx="18" cy="10" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5a2.5 2.5 0 0 1-4 2 2.5 2.5 0 0 1-4-2z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  crown: '<path d="M3 18h18l-1.5-10-4.5 4-3-7-3 7-4.5-4z"/>',
  boot: '<path d="M7 3h5v8.5l6.5 3A2.5 2.5 0 0 1 20 17v2H5V3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  book: '<path d="M4 4.5h6.5A2.5 2.5 0 0 1 13 7v13a2 2 0 0 0-2-2H4z"/><path d="M20 4.5h-6.5A2.5 2.5 0 0 0 11 7v13a2 2 0 0 1 2-2h7z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  swords: '<path d="M4 4l11.5 11.5M20 4 8.5 15.5"/><path d="M13 18l5-5M11 18l-5-5"/><path d="M16.5 16.5 20 20M7.5 16.5 4 20"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  back: '<path d="M10 5l-7 7 7 7"/><path d="M3 12h18"/>',
  user: '<circle cx="12" cy="7.5" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.9 3.1-7 7-7s7 3.1 7 7"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.5 13.5c2 1 3.5 3.4 3.5 6.5"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  scroll: '<path d="M6 3h11a2 2 0 0 1 2 2v12"/><path d="M6 3a2 2 0 0 0-2 2v2h4"/><path d="M8 5v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-2H10"/><path d="M11 8h5M11 12h5"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  people: '<circle cx="7" cy="9" r="2.5"/><circle cx="17" cy="9" r="2.5"/><circle cx="12" cy="7" r="3"/><path d="M2.5 19c0-2.5 2-4.5 4.5-4.5M21.5 19c0-2.5-2-4.5-4.5-4.5M7 20c0-2.8 2.2-5 5-5s5 2.2 5 5"/>',
  castle: '<path d="M3 21V9h3V6h3v3h6V6h3v3h3v12z"/><path d="M10 21v-5h4v5"/><path d="M3 9V5h2v2h2V5h2v4M15 9V5h2v2h2V5h2v4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  infinity: '<path d="M12 12c-2.2-3.2-3.8-4.6-6-4.6a4.6 4.6 0 0 0 0 9.2c2.2 0 3.8-1.4 6-4.6s3.8-4.6 6-4.6a4.6 4.6 0 0 1 0 9.2c-2.2 0-3.8-1.4-6-4.6z"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  chat: '<path d="M4 4h16v12H9l-5 4z"/>',
  ring: '<circle cx="12" cy="14" r="6.5"/><path d="M9 4h6l-3 3.5z"/>',
  anvil: '<path d="M3 7h13a5 5 0 0 1-5 5h-1v3H6v-3"/><path d="M5 20h12l-2-5H7z"/>',
  wagon: '<path d="M2 14h17V8H5z"/><path d="M19 10h3"/><circle cx="7" cy="17" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  banner: '<path d="M6 21V3"/><path d="M6 4h12l-3 4 3 4H6"/>',
  note: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  hex: '<path d="M12 2.8l7.8 4.5v9.4L12 21.2l-7.8-4.5V7.3z"/><path d="M9 9l6 6M15 9l-6 6"/>',
  // statuses over a unit in battle (game/battleview.js STATUS_ICON)
  heartCrack: '<path d="M12 21s-8.5-5.2-8.5-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 15.8 12 21 12 21z"/><path d="M12 7l-1.8 4.2 3.4 2.1-1.6 4.2"/>',
  heartX: '<path d="M12 21s-8.5-5.2-8.5-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 15.8 12 21 12 21z"/><path d="M9.3 10.3l5.4 5.4M14.7 10.3l-5.4 5.4"/>',
  venom: '<path d="M12 2.5s7 7.5 7 12.5a7 7 0 0 1-14 0c0-5 7-12.5 7-12.5z"/><circle cx="10" cy="15.5" r="1.6"/><circle cx="14.2" cy="12" r="1"/>',
  eyeOff: '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><path d="M4 20 20 4"/>',
  mute: '<path d="M4 4h16v12H9l-5 4z"/><path d="M9 7.5l6 5M15 7.5l-6 5"/>',
  down: '<path d="M12 4v15"/><path d="M6 13l6 6 6-6"/>',
  up: '<path d="M12 20V5"/><path d="M6 11l6-6 6 6"/>',
  moonSmall: '<path d="M18 14.5A7 7 0 1 1 9.5 6a5.5 5.5 0 0 0 8.5 8.5z"/>',
};
export function icon(name, cls = '') {
  const p = P[name] || P.star;
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}
export const ICON_NAMES = Object.keys(P);

// Icon for an ability by what it does.
export function abilityIcon(ab) {
  if (!ab) return 'star';
  if (ab.kind === 'passive') return 'guard';
  const d = ab.dtype;
  if (ab.kind === 'heal') return 'heart';
  if (ab.worship === 'chant') return 'note'; // a Spiritualist's chant (data/spiritualist.js)
  if (ab.worship && ab.kind !== 'spell' && ab.kind !== 'melee') return 'sun'; // and a prayer that is not a blow
  if (ab.kind === 'summon') return ab.school === 'nature' ? 'paw' : 'spark';
  if (ab.charge) return 'run';
  if (ab.push) return 'fist';
  if (d === 'fire') return 'flame';
  if (d === 'lightning') return 'bolt';
  if (d === 'cold') return 'snow';
  if (d === 'holy') return 'sun';
  if (d === 'negative') return 'moon';
  if (d === 'acid' || d === 'poison') return 'drop';
  if (ab.school === 'nature') return 'leaf';
  if (ab.kind === 'ranged') return 'bow';
  if (ab.kind === 'buff' || ab.kind === 'debuff') return ab.school === 'divine' ? 'sun' : ab.school === 'nature' ? 'leaf' : 'spark';
  if (ab.kind === 'spell') return 'star';
  if (ab.kind === 'melee') return d === 'pierce' ? 'dagger' : d === 'blunt' ? 'fist' : 'sword';
  return 'star';
}
export function elemClass(dtype) { return dtype && dtype !== 'weapon' ? 'el-' + dtype : ''; }
