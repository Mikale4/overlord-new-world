// The engine's demonstration: original characters only, written as data in the scene format (docs/CINEMATICS.md),
// with nothing in the engine that knows about them.
//
//   trial_of_ash      "The Trial of Ash": a duel of oaths at a ring of standing stones. Warden Corvin Ashgrave
//                     against Ilse Marrow, the Cinder Witch, judged by Old Mother Hesk. Every kind of step: actors
//                     arriving by portal, dialogue, camera shots and moves, buffs chanted one after another, a change
//                     of weapons, spells and projectiles, summoned hounds, a stone blasted apart, a real fight decided
//                     by the battle rules, a branch on who won, a transformation either way, a finale.
//   bridge_skirmish   "Skirmish at the Old Wall": the Wardens of the Stones against risen dead, a bigger real fight
//                     seen from above (NPC against NPC, several on each side), and a wall raised to end it.
//   trial_of_ash (world event)   the trial held on the calendar east of Carne (1st, 11th and 21st of every month,
//                     8 pm): guarded, watched from two places, with access by your standing, and consequences that
//                     last.
// Places are in metres from the scene's origin: the middle of the stone circle (on the stage, its centre; in the
// world, the event's `where`). +z is north on the map.
import { registerScene, registerEvent } from '../registry.js';

const WARDEN_LOOK = { armorCol: 0x5a6a5a, cape: 0x2a4a3a, helm: 'helm', weapon: 'halberd', shield: false, metal: 'steel' };
const ring = (r, n, off = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * Math.PI * 2; return [Math.round(Math.sin(a) * r * 10) / 10, Math.round(Math.cos(a) * r * 10) / 10]; });
const STONES = ring(16, 8);

export const TRIAL_OF_ASH = {
  id: 'trial_of_ash',
  title: 'The Trial of Ash',
  desc: 'Two oaths, one ring of stones: a warden and a witch settle who keeps the Stones.',
  version: 1,
  author: 'demo',
  tags: ['demo', 'duel', 'world-event'],
  env: { hour: 19.5, weather: 'clear' },
  actors: {
    hesk: { model: 'cultist', name: 'Old Mother Hesk', at: [0, 9], face: [0, 0], look: { sex: 'f', hair: 0xd8d8d0, armorCol: 0x4a5a3a, helm: 'hood', weapon: 'staff', metal: 'iron' } },
    corvin: { model: 'knight_kingdom', name: 'Warden Corvin Ashgrave', at: [-5, -2], face: [6, -1], look: { sex: 'm', hair: 0x3a2a1a, armorCol: 0x5a6a5a, cape: 0x2a4a3a, helm: 'helm', weapon: 'sword', shield: true, metal: 'steel' },
      unit: { base: 'imperial_captain', lvl: 30, hp: 1.3, name: 'Corvin Ashgrave', abilities: ['power_strike', 'charge', 'cleave', 'fortress'] } },
    ilse: { model: 'imperial_mage', name: 'Ilse Marrow', hidden: true, at: [6, -1], face: 'corvin', look: { sex: 'f', hair: 0xb8401a, armorCol: 0x3a1a1a, trim: 0xe07a2a, cape: 0x1a1010, metal: 'dark' },
      unit: { base: 'imperial_mage', lvl: 24, name: 'Ilse Marrow', abilities: ['fireball', 'lightning', 'magic_shield', 'haste'] } },
    w1: { model: 'knight_kingdom', name: 'Warden of the Stones', at: [-11, 8], face: [0, 0], look: WARDEN_LOOK },
    w2: { model: 'knight_kingdom', name: 'Warden of the Stones', at: [11, 8], face: [0, 0], look: WARDEN_LOOK },
  },
  vars: { outcome: 'undecided' },
  sequences: [
    {
      id: 'stones', title: 'The stones rise',
      steps: [
        { do: 'title', text: 'The Trial of Ash', sub: 'at the Standing Stones', dur: 3.2, block: false },
        { do: 'camera', shot: 'orbit', on: 'hesk', dist: 26, height: 9, speed: 10, angle: 200 },
        { do: 'act', who: 'hesk', anim: 'raise' },
        { do: 'together', steps: STONES.map((p, i) => ({ do: 'build', at: p, shape: 'pillar', r: 0.9, height: i % 3 === 1 ? 3 : 5, material: 'STONEBRICK', dur: 1.6 })) },
        { do: 'shake', amount: 0.5, dur: 1.2 },
        { do: 'say', who: 'hesk', text: 'The stones remember every oath sworn inside them. Tonight they will remember one more.' },
      ],
    },
    {
      id: 'arrival', title: 'The challenger',
      steps: [
        { do: 'camera', shot: 'close', on: 'corvin', angle: 25, blend: 1 },
        { do: 'say', who: 'corvin', text: 'She is late. The Cinder Road was never one for keeping time.' },
        { do: 'camera', shot: 'wide', on: ['corvin', 'ilse'], blend: 0.8 },
        { do: 'spawn', who: 'ilse', fx: 'portal', color: 0xff6a2a },
        { do: 'sound', name: 'summon' },
        { do: 'wait', secs: 0.6 },
        { do: 'camera', shot: 'over', from: 'corvin', on: 'ilse' },
        { do: 'say', who: 'ilse', text: 'I keep the only time that matters, Warden. Yours is running out.', anim: 'wave' },
        { do: 'camera', shot: 'over', from: 'ilse', on: 'corvin' },
        { do: 'say', who: 'corvin', text: 'The Stones are not yours to burn. Swear it on the ring, or leave the way you came.' },
        { do: 'camera', shot: 'low', on: 'hesk' },
        { do: 'say', who: 'hesk', text: 'Two oaths, one ring. Prepare yourselves. When the stones are lit, it begins.' },
      ],
    },
    {
      id: 'preparation', title: 'Preparation',
      steps: [
        { do: 'camera', shot: 'close', on: 'corvin', angle: -30 },
        { do: 'equip', who: 'corvin', look: { weapon: 'greatsword', shield: false } },
        { do: 'say', who: 'corvin', text: 'No shield tonight.', dur: 1.8 },
        { do: 'chant', who: 'corvin', spells: ['war_cry', 'fortress'], words: ['Stand!', 'Stone does not yield.'], each: 1.6 },
        { do: 'camera', shot: 'orbit', on: 'ilse', dist: 7, height: 2, speed: 30, angle: 90, blend: 0.6 },
        { do: 'chant', who: 'ilse', spells: ['magic_shield', 'haste', 'flame_resistance'], words: ['Ward of ember.', 'Quicken.', 'Let the fire know its mistress.'], each: 1.5 },
        { do: 'aura', who: 'ilse', color: 0xff6a2a, size: 1.2 },
        { do: 'camera', shot: 'wide', angle: 160, blend: 0.8 },
        { do: 'together', steps: STONES.map((p) => ({ do: 'fx', kind: 'glow', at: [p[0], 5, p[1]], color: 0x9ad0ff, size: 1.4, life: 6 })) },
        { do: 'sound', name: 'aura' },
        { do: 'music', mood: 'battle' },
        { do: 'say', who: 'hesk', text: 'Begin.', dur: 1.4 },
      ],
    },
    {
      id: 'duel', title: 'The duel',
      steps: [
        { do: 'camera', shot: 'track', on: 'ilse', dist: 5, height: 2.4 },
        { do: 'together', steps: [0, 0.35, 0.7].map((d, i) => ({ do: 'projectile', from: 'ilse', to: { at: 'corvin', off: [0, i - 1] }, kind: 'orb', color: 0xff7a2a, size: 0.35, hit: i === 1 ? 'block' : 'none', dtype: 'fire', time: d })) },
        { do: 'hit', who: 'corvin', react: 'block', damage: 0 },
        { do: 'camera', shot: 'track', on: 'corvin', blend: 0.4 },
        { do: 'move', who: 'corvin', to: { near: 'ilse', d: 1.6 }, run: true },
        { do: 'melee', who: 'corvin', target: 'ilse', anim: 'slash', hit: 'dodge' },
        { do: 'cast', who: 'ilse', spell: 'lightning', target: 'corvin', hit: 'hit', damage: 64 },
        { do: 'camera', shot: 'wide', on: ['ilse', 'corvin'], blend: 0.5 },
        { do: 'teleport', who: 'ilse', to: [8, 2], fx: 'smoke', face: 'corvin' },
        { do: 'summon', who: 'ilse', model: 'hell_hound', keys: ['hound1', 'hound2'], at: [[7, -3], [7, 5]], name: 'Hound of the Cinder Road', fx: 'portal', color: 0xff5a1a, unit: { base: 'hell_hound', lvl: 14 }, face: 'corvin' },
        { do: 'say', who: 'ilse', text: 'Run him down.' },
        { do: 'together', steps: [
          { do: 'move', who: 'hound1', to: { near: 'corvin', d: 1.4 }, run: true },
          { do: 'move', who: 'hound2', to: { near: 'corvin', d: 2.2 }, run: true },
        ] },
        { do: 'melee', who: 'corvin', target: 'hound1', anim: 'smash', hit: 'hit', damage: 210, crit: true, knock: 2 },
        { do: 'die', who: 'hound1', fx: 'smoke' },
        { do: 'remove', who: 'hound1', fx: 'smoke' },
        { do: 'camera', shot: 'low', on: 'ilse', blend: 0.4 },
        { do: 'cast', who: 'ilse', spell: 'explosion', target: { at: 'corvin', off: [0, 3] }, charge: 1.4, hit: 'none' },
        { do: 'together', steps: [
          { do: 'destroy', at: STONES[1], shape: 'sphere', r: 2.6, height: 2 },
          { do: 'destroy', at: { at: 'corvin', off: [0, 3] }, shape: 'crater', r: 3.5, leave: 'charred' },
          { do: 'hit', who: 'corvin', react: 'stagger', damage: 120, dtype: 'fire', knock: 2 },
          { do: 'camera', shot: 'wide', on: ['corvin', 'ilse'], height: 6, shake: 1, blend: 0.2 },
        ] },
        { do: 'wait', secs: 1 },
        { do: 'camera', shot: 'close', on: 'hesk', angle: 20, blend: 0.5 },
        { do: 'say', who: 'hesk', text: 'You broke a stone. Then let the stones judge the rest. No more tricks: fight.' },
        { do: 'camera', shot: 'high', on: ['corvin', 'ilse', 'hound2'], blend: 1 },
        { do: 'fight', a: ['corvin'], b: ['ilse', 'hound2'], result: 'trial', rounds: 24, captions: true },
        { do: 'music', mood: 'none' },
        { do: 'goto', seq: 'corvin_wins', if: { var: 'trial.winner', eq: 'a' } },
        { do: 'goto', seq: 'ilse_wins' },
      ],
    },
    {
      id: 'corvin_wins', title: 'The warden stands',
      steps: [
        { do: 'set', var: 'outcome', value: 'warden' },
        { do: 'camera', shot: 'close', on: 'ilse', angle: 40 },
        { do: 'revive', who: 'ilse', color: 0xff6a2a },
        { do: 'say', who: 'ilse', text: 'Not like this. Not as ash.', aside: true },
        { do: 'transform', who: 'ilse', into: 'elder_lich', name: 'Ilse, Cinder-Bound', fx: 'flash', color: 0xff5a1a },
        { do: 'glow', who: 'ilse', color: 0xff5a1a, strength: 0.6 },
        { do: 'camera', shot: 'wide', on: ['ilse', 'corvin'], blend: 0.5 },
        { do: 'say', who: 'ilse', text: 'Keep your stones, Warden. I will come back for the ground under them.' },
        { do: 'teleport', who: 'ilse', to: [30, 30], fx: 'smoke' },
        { do: 'remove', who: 'ilse' },
        { do: 'goto', seq: 'finale' },
      ],
    },
    {
      id: 'ilse_wins', title: 'The oath that would not die',
      steps: [
        { do: 'set', var: 'outcome', value: 'oathbound' },
        { do: 'camera', shot: 'low', on: 'corvin', angle: -20 },
        { do: 'light', dim: 0.55, dur: 1.5 },
        { do: 'say', who: 'hesk', text: 'An oath sworn in the ring outlives the one who swore it.' },
        { do: 'revive', who: 'corvin', color: 0x6aff9a },
        { do: 'transform', who: 'corvin', into: 'death_knight', name: 'The Oathbound Warden', fx: 'summon', color: 0x6aff9a },
        { do: 'aura', who: 'corvin', color: 0x6aff9a, size: 1.4 },
        { do: 'camera', shot: 'over', from: 'corvin', on: 'ilse', blend: 0.5 },
        { do: 'say', who: 'corvin', text: 'Leave.' },
        { do: 'say', who: 'ilse', text: 'What did you make of him, old woman?', aside: true },
        { do: 'teleport', who: 'ilse', to: [30, 30], fx: 'smoke' },
        { do: 'remove', who: 'ilse' },
        { do: 'light', dim: 0, dur: 2, block: false },
        { do: 'goto', seq: 'finale' },
      ],
    },
    {
      id: 'finale', title: 'What the stones remember', transition: 'fade',
      steps: [
        { do: 'camera', shot: 'fixed', eye: [0, 3, -24], look: [0, 0], to: { eye: [0, 10, -34] }, dur: 7 },
        { do: 'say', who: 'hesk', text: 'It is decided. Go and tell it as you saw it: the Stones keep their warden.', if: { var: 'outcome', eq: 'warden' } },
        { do: 'say', who: 'hesk', text: 'It is decided, after a fashion. The Stones keep a warden who cannot leave them now.', if: { var: 'outcome', eq: 'oathbound' } },
        { do: 'title', text: 'The stones remember.', dur: 3 },
        { do: 'fade', to: 'black', dur: 1.2 },
      ],
    },
  ],
};

export const BRIDGE_SKIRMISH = {
  id: 'bridge_skirmish',
  title: 'Skirmish at the Old Wall',
  desc: 'A bigger fight, NPC against NPC: three Wardens hold the old wall against the risen dead.',
  version: 1,
  author: 'demo',
  tags: ['demo', 'battle'],
  env: { hour: 6.5, weather: 'mist' },
  actors: {
    cap: { model: 'knight_kingdom', name: 'Warden-Captain Sabe', at: [-3, -24], face: [0, -40], look: { ...WARDEN_LOOK, sex: 'f', hair: 0x2a1a10, weapon: 'spear', shield: true },
      unit: { base: 'kingdom_knight', lvl: 20, name: 'Sabe', abilities: ['shield_bash', 'charge', 'guard'] } },
    w1: { model: 'knight_kingdom', name: 'Warden Orrin', at: [0, -25], face: [0, -40], look: WARDEN_LOOK, unit: { base: 'kingdom_knight', lvl: 16, name: 'Orrin' } },
    w2: { model: 'knight_kingdom', name: 'Warden Pell', at: [3, -24], face: [0, -40], look: { ...WARDEN_LOOK, weapon: 'bow' }, unit: { base: 'kingdom_archer', lvl: 16, name: 'Pell' } },
  },
  sequences: [
    {
      id: 'dawn', title: 'Dawn at the wall',
      steps: [
        { do: 'camera', shot: 'fixed', eye: [14, 4, -14], look: [0, -26], dur: 4 },
        { do: 'narrate', text: 'Every few nights the dead walk up out of the old barrow and try the wall.' },
        { do: 'summon', model: 'skeleton', keys: ['s1', 's2', 's3', 's4'], at: [[-6, -38], [-2, -40], [2, -39], [6, -38]], name: 'Risen Dead', fx: 'rise', unit: { base: 'skeleton_warrior', lvl: 10 }, face: 'w1' },
        { do: 'say', who: 'cap', text: 'Here they come. Hold the line, and nobody chases them into the barrow.' },
      ],
    },
    {
      id: 'battle', title: 'The skirmish',
      steps: [
        { do: 'camera', shot: 'top', on: ['cap', 'w1', 'w2', 's1', 's2', 's3', 's4'], height: 22, blend: 1 },
        { do: 'music', mood: 'battle' },
        { do: 'fight', a: ['cap', 'w1', 'w2'], b: ['s1', 's2', 's3', 's4'], result: 'skirmish', rounds: 30, pace: 1.25 },
        { do: 'music', mood: 'none' },
      ],
    },
    {
      id: 'after', title: 'After',
      steps: [
        { do: 'camera', shot: 'wide', on: ['cap'], blend: 1 },
        { do: 'say', who: 'cap', text: 'Close the gap before they try again.', if: { var: 'skirmish.winner', eq: 'a' } },
        { do: 'build', at: [-8, -32], to: [8, -32], shape: 'wall', material: 'COBBLE', height: 3, dur: 2, if: { var: 'skirmish.winner', eq: 'a' } },
        { do: 'narrate', text: 'The wall did not hold that morning.', if: { var: 'skirmish.winner', ne: 'a' } },
        { do: 'wait', secs: 1.5 },
      ],
    },
  ],
};

registerScene(TRIAL_OF_ASH);
registerScene(BRIDGE_SKIRMISH);

// The trial on the calendar: a world event at a flat, open spot east of Carne (away from every place of the map)
export const TRIAL_EVENT = {
  id: 'trial_of_ash',
  title: 'The Trial of Ash',
  scene: 'trial_of_ash',
  when: { dom: [1, 11, 21], hour: 20 },
  where: { x: 672, z: 480, label: 'the Standing Stones east of Carne' },
  announce: 30,
  radius: 12,
  near: 160,
  rumorAt: 'carne',
  announceText: 'At the guild they say Warden Corvin Ashgrave will meet the Cinder Witch at the Standing Stones east of Carne, {when}. The Wardens of the Stones let in only those the Guild vouches for.',
  access: {
    minLevel: 8, levelWhy: 'The Wardens send off anyone so green with a laugh.',
    rules: [
      { if: { any: [{ bounty: { gt: 0 } }, { karma: { lt: -150 } }] }, verdict: 'hostile', why: 'The Wardens know your face from the bounty boards.' },
      { if: { any: [{ faction: 'guild', gte: 40 }, { rank: 'gold' }, { flag: 'trial_of_ash.invited' }] }, verdict: 'watch', why: 'The Guild vouches for you.' },
    ],
    default: 'blocked', defaultWhy: 'Only folk the Adventurers\' Guild vouches for (good standing with it, or gold rank) may stand inside the ring.',
  },
  guards: {
    name: 'The Wardens of the Stones', ring: 26, from: 2,
    actors: {
      g1: { model: 'knight_kingdom', name: 'Warden of the Stones', look: WARDEN_LOOK, unit: { base: 'kingdom_knight', lvl: 22, name: 'Warden' } },
      g2: { model: 'knight_kingdom', name: 'Warden of the Stones', look: WARDEN_LOOK, unit: { base: 'kingdom_knight', lvl: 22, name: 'Warden' } },
      g3: { model: 'knight_kingdom', name: 'Warden of the Stones', look: { ...WARDEN_LOOK, weapon: 'bow' }, unit: { base: 'kingdom_archer', lvl: 20, name: 'Warden Archer' } },
      g4: { model: 'knight_kingdom', name: 'Warden of the Stones', look: WARDEN_LOOK, unit: { base: 'kingdom_knight', lvl: 22, name: 'Warden' } },
    },
    say: { blocked: 'A Warden lowers her halberd across your path. "The ring is closed tonight. Watch from the knoll if you must."', hostile: '"That is the one from the bounty boards. Take them!"', denied: 'A Warden waves you off. "Go home, little one."' },
    cost: { faction: { guild: -8 }, karma: -10, journal: 'You raised a hand against the Wardens of the Stones. The Guild will hear of it.' },
    beatenText: 'The Wardens of the Stones lie groaning in the grass. Nobody will stop you watching now.',
  },
  observe: [
    { at: [0, -20], label: 'the inner ring', need: ['watch'] },
    { at: [40, 28], label: 'the knoll to the north-east', need: ['watch', 'blocked'], r: 8 },
  ],
  consequences: [
    { flag: 'trial_of_ash.held' },
    { if: { var: 'outcome', eq: 'warden' }, var: { 'stones.keeper': 'warden' }, journal: 'The Trial of Ash: Warden Corvin Ashgrave beat the Cinder Witch, and the Standing Stones keep their warden.', rumor: 'Ashgrave held the Standing Stones against the Cinder Witch. She swore she would come back for the ground.' },
    { if: { var: 'outcome', eq: 'oathbound' }, var: { 'stones.keeper': 'oathbound' }, journal: 'The Trial of Ash: the Cinder Witch struck Warden Corvin Ashgrave down, and he rose from the ring as something that cannot leave it.', rumor: 'They say Corvin Ashgrave died at the Standing Stones and got up again. The Witch ran.' },
    { if: { var: 'seen' }, faction: { guild: 2 }, journal: 'You saw the Trial of Ash with your own eyes. At the Guild, your account of it is worth a round of drinks.' },
  ],
};
registerEvent(TRIAL_EVENT);
