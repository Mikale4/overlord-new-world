// The director settles god_battle at 22:00. This is the playable window of that same story event.
import { registerEvent, registerScene } from '../registry.js';
import { SCAR, DUEL_EVENT } from '../../sim/tobscar.js';

const twins = {
  aura: { model: 'aura', name: 'Aura Bella Fiora', at: [-6, 16], face: [0, 0] },
  mare: { model: 'mare', name: 'Mare Bello Fiore', at: [-2, 16], face: [0, 0] },
};
const both = ['ainz', 'shalltear'];

export const SHALLTEAR_DUEL = registerScene({
  id: 'shalltear_duel',
  title: 'Ainz versus Shalltear',
  env: { hour: 21, weather: 'clear' },
  actors: {
    ainz: { model: 'ainz_unmasked', name: 'Ainz Ooal Gown', at: [-6, 1], face: 'shalltear' },
    shalltear: { model: 'shalltear', name: 'Shalltear Bloodfallen', at: [7, 0], face: 'ainz' },
    ...twins,
  },
  sequences: [
    { id: 'arrival', title: 'The clearing', steps: [
      { do: 'light', level: 1.6, dur: 0 },
      { do: 'camera', shot: 'wide', on: ['aura', 'mare'], angle: 180, dist: 5, height: 2.8 },
      { do: 'say', who: 'aura', text: 'Stay behind us. Give them room.', dur: 2.5 },
      { do: 'camera', shot: 'wide', on: both, angle: 0, dist: 14, height: 7, blend: 0.5 },
      { do: 'say', who: 'ainz', text: 'Shalltear. I have come to bring you home.', dur: 3 },
      { do: 'camera', shot: 'close', on: 'shalltear', dist: 3.2, height: 0.7 },
      { do: 'say', who: 'shalltear', text: 'Then order me to lower my lance. See what happens.', dur: 3.5 },
      { do: 'camera', shot: 'close', on: 'ainz', dist: 3.4, height: 0.7 },
      { do: 'say', who: 'ainz', text: 'I already know you cannot. That is why I came myself.', dur: 3.7 },
    ] },
    { id: 'preparation', title: 'Preparation spells', steps: [
      { do: 'camera', shot: 'orbit', on: 'ainz', dist: 4, height: 2.1, speed: 11 },
      { do: 'chant', who: 'ainz', spells: ['magic_shield', 'haste', 'body_of_effulgent_beryl'], each: 2 },
      { do: 'camera', shot: 'close', on: 'shalltear', dist: 3.7, height: 1.1 },
      { do: 'transform', who: 'shalltear', into: 'shalltear_armor', color: '#ff375f' },
      { do: 'pose', who: 'shalltear', state: 'ready' },
      { do: 'camera', shot: 'wide', on: both, angle: 0, height: 8, dist: 14 },
      { do: 'cast', who: 'ainz', spell: 'fallen_down', show: 'pillar', target: 'shalltear', charge: 4, hit: 'hit' },
      { do: 'shake', amount: 1.0, dur: 1 },
      { do: 'wait', secs: 1 },
    ] },
    { id: 'duel', title: 'Lance and flight', steps: [
      { do: 'music', mood: 'battle' },
      { do: 'move', who: 'shalltear', path: [[5, 4], [0, 5]], to: [-4, 2], face: 'ainz', run: true },
      { do: 'camera', shot: 'wide', on: both, angle: 0, dist: 5.4, height: 3 },
      { do: 'melee', who: 'shalltear', target: 'ainz', anim: 'thrust', hit: 'block' },
      { do: 'say', who: 'shalltear', text: 'How many times can that ward save you?', dur: 2.7 },
      { do: 'say', who: 'ainz', text: 'One fewer, if you ever stop talking.', dur: 2.7 },
      { do: 'cast', who: 'ainz', spell: 'reality_slash', target: 'shalltear', hit: 'hit' },
      { do: 'camera', shot: 'wide', on: both, angle: 14, dist: 11, height: 5 },
      { do: 'together', steps: [
        { do: 'fly', who: 'shalltear', height: 7, dur: 2 },
        { do: 'fly', who: 'ainz', height: 4, dur: 1.7 },
      ] },
      { do: 'together', steps: [
        { do: 'move', who: 'shalltear', path: [[0, 8, 6]], to: [8, 5, 1], face: 'ainz', run: true },
        { do: 'move', who: 'ainz', to: [-5, 5, -3], face: 'shalltear', dur: 2 },
      ] },
      { do: 'cast', who: 'shalltear', spell: 'holy_smite', target: 'ainz', hit: 'hit' },
      { do: 'cast', who: 'ainz', spell: 'hellflame_spell', target: 'shalltear', hit: 'hit' },
      { do: 'together', steps: [
        { do: 'fly', who: 'shalltear', height: 0, dur: 1.5 },
        { do: 'fly', who: 'ainz', height: 0, dur: 1.8 },
      ] },
    ] },
    { id: 'warrior', title: 'Perfect Warrior', steps: [
      { do: 'camera', shot: 'close', on: 'ainz', dist: 3.5, height: 0.8 },
      { do: 'cast', who: 'ainz', spell: 'perfect_warrior', target: 'ainz' },
      { do: 'transform', who: 'ainz', into: 'ainz_unmasked', look: { armor: 'darkplate', weapon: 'sword', shield: true, metal: 'steel', regalia: false, cape: '#752942' }, color: '#ffe2a3' },
      { do: 'camera', shot: 'wide', on: both, angle: 0, dist: 9, height: 5 },
      { do: 'move', who: 'ainz', to: { near: 'shalltear', d: 1.9 }, run: true },
      { do: 'camera', shot: 'wide', on: both, angle: -10, dist: 4.9, height: 2.6 },
      { do: 'melee', who: 'ainz', target: 'shalltear', anim: 'slash', hit: 'block' },
      { do: 'melee', who: 'shalltear', target: 'ainz', anim: 'thrust', hit: 'block' },
      { do: 'melee', who: 'ainz', target: 'shalltear', anim: 'smash', hit: 'hit', knock: 1.5 },
      { do: 'transform', who: 'shalltear', into: 'shalltear_true', color: '#e51c41' },
      { do: 'melee', who: 'shalltear', target: 'ainz', anim: 'slash', hit: 'hit' },
      { do: 'teleport', who: 'ainz', to: [-5, 0], fx: 'smoke', face: 'shalltear' },
      { do: 'transform', who: 'ainz', into: 'ainz_unmasked', color: '#a17dff' },
    ] },
    { id: 'climax', title: 'Fallen Down', steps: [
      { do: 'camera', shot: 'wide', on: both, angle: 0, height: 7, dist: 13 },
      { do: 'together', steps: [
        { do: 'cast', who: 'ainz', spell: 'fallen_down', show: 'pillar', target: 'shalltear', charge: 4, hit: 'hit' },
        { do: 'fx', kind: 'ring', at: 'shalltear', size: 6, color: '#fceab2', life: 1.2, time: 3.65 },
        { do: 'fx', kind: 'pillar', at: 'shalltear', size: 3.2, height: 21, color: '#fff1c9', life: 1.35, time: 4 },
        { do: 'shake', amount: 1.1, dur: 1, time: 4 },
      ] },
      { do: 'camera', shot: 'wide', on: 'shalltear', angle: 0, dist: 5.5, height: 3.4 },
      { do: 'die', who: 'shalltear', fx: 'burst' },
      { do: 'aura', who: 'ainz', on: false },
      { do: 'music', mood: 'none' },
      { do: 'wait', secs: 2 },
    ] },
    { id: 'aftermath', title: 'Resurrection', steps: [
      { do: 'camera', shot: 'wide', on: 'shalltear', angle: 0, dist: 5.8, height: 3.3 },
      { do: 'move', who: 'ainz', to: { near: 'shalltear', d: 2.2 }, run: true },
      { do: 'say', who: 'ainz', text: 'Your vigil is over. Rise, Shalltear.', dur: 2.5 },
      { do: 'act', who: 'ainz', anim: 'raise', block: false },
      { do: 'transform', who: 'shalltear', into: 'shalltear', color: '#ffdc96' },
      { do: 'revive', who: 'shalltear', color: '#ffe8ae' },
      { do: 'pose', who: 'shalltear', state: 'kneel' },
      { do: 'say', who: 'shalltear', text: 'Ainz-sama? Why is the forest so quiet?', dur: 3 },
      { do: 'say', who: 'ainz', text: 'The fighting is over. Aura and Mare are waiting for you.', dur: 3.6 },
      { do: 'pose', who: 'shalltear', state: 'idle' },
      { do: 'wait', secs: 1.2 },
      { do: 'set', var: 'outcome', value: 'resurrected' },
    ] },
  ],
});

export const SHALLTEAR_EVENT = registerEvent({
  id: DUEL_EVENT,
  title: 'Ainz versus Shalltear',
  scene: 'shalltear_duel',
  when: { day: 15, hour: 21 },
  where: { x: SCAR.x, z: SCAR.z, label: 'the northern forest clearing' },
  requires: { all: [
    { path: 'arcsDone.world_item', gt: 0 },
    { not: { path: 'eventPending.world_item' } },
    { any: [{ path: 'outcomes.world_item.how', eq: 'story' }, { not: { path: 'outcomes.world_item.how' } }] },
    { not: { path: 'arcsDone.god_battle' } },
  ] },
  once: true,
  nowText: 'Aura and Mare have closed off the northern forest clearing (585, 128). What Ainz has been preparing for is beginning.',
  announceText: 'Aura and Mare are securing the northern forest clearing (585, 128). Be there on Day 15 before 9 PM to see what Ainz is preparing for.',
  radius: 12,
  observe: [{ at: [-4, 18], label: 'the south side of the clearing', r: 7 }],
  access: {
    minLevel: 40,
    rules: [
      { if: { stance: 'enemy' }, verdict: 'hostile' },
      { if: { all: [{ stance: 'servant' }, { path: 'naz.rank', gte: 3 }] }, verdict: 'watch' },
    ],
    default: 'blocked',
  },
  guards: {
    ring: 26,
    from: 0.5,
    barEntry: true,
    useActorModels: true,
    name: 'Aura and Mare',
    title: 'Aura and Mare defend the clearing',
    challengeLabel: 'Challenge Aura and Mare',
    actors: {
      aura: { ...twins.aura, at: [-4, 26], unit: { base: 'imperial_archer', lvl: 100 } },
      mare: { ...twins.mare, at: [4, 26], unit: { base: 'imperial_mage', lvl: 100, abilities: ['earth_surge', 'lightning', 'magic_shield'] } },
    },
    say: {
      denied: 'Aura bars the path. You must reach level 40 to enter the clearing.',
      blocked: 'Aura steps into your path as Mare raises his staff. “Trusted agents only.”',
      hostile: 'Aura draws her bow and Mare levels his staff at you.',
    },
    cost: { var: { 'god_battle.challenged': true }, journal: 'You drew weapons on Aura and Mare at the northern clearing.' },
  },
});
