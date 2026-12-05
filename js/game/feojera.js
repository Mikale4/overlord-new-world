// The Sorcerer King at Feo Jera (sim/director.js dwarf_visit, feo_berkana; sim/live_events.js; game/scenes.js
// s_dwarf_visit). The story's (volume 11): the quagoa break into the fortress over the Great Rift, the Sorcerer King's
// Death Knights break them, and he bargains with the Regency Council for the runesmiths; Gondo Firebeard guides him to
// Feo Berkana and goes to the Sorcerer Kingdom with the runesmiths, feeling the Council gave its heritage away too
// easily. Where in the garrison it happens, who stands where, every line, that you can stand in the line or watch, and
// that Gondo asks you what you would do (and may listen), are this game's.
import { unitFromMonster } from '../rpg/combat.js';
import { remember } from '../sim/npcs.js';
import { dayOf } from '../sim/time.js';
import { MONSTERS } from '../data/monsters.js';

// the garrison's yard (world/dwarfcity.js: GARR, the wall's gate at z 80, the gate tunnel east of x 96)
export const YARD = { x: 88, z: 80 };
export const QUAGOA = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'qlord'];
export const DWARVES = ['feo_guard_0', 'd1', 'd2', 'd3'];
export const DK = ['dk1', 'dk2'];
export const quagoaLook = (k) => (k === 'qlord' ? ['hobgoblin', MONSTERS.quagoa_lord.look] : ['goblin', MONSTERS.quagoa.look]);

const tie = (L, keys, mk, side) => {
  const A = L?.run?.actors || {};
  return keys.filter((k) => !L || (A[k] && A[k].pose !== 'dead')).map((k) => {
    const u = mk(k);
    if (A[k]) u.ent = A[k];
    u.key = k;
    if (side === 'ally') u.controlled = false;
    return u;
  });
};
export const quagoaUnits = (L, side = 'enemy') => tie(L, QUAGOA, (k) => unitFromMonster(k === 'qlord' ? 'quagoa_lord' : 'quagoa', side, { uid: 'fj_' + k }), side);
export const garrisonUnits = (L, side = 'ally') => tie(L, DWARVES, (k) => unitFromMonster('dwarf_soldier', side, { uid: 'fj_' + k, name: k === 'feo_guard_0' ? 'Captain of the Garrison' : undefined }), side);
export const knightUnits = (L, side = 'ally') => tie(L, DK, (k) => unitFromMonster('death_knight', side, { uid: 'fj_' + k }), side);

// Gondo, free to ask you: alive, in Feo Jera (not of your guild, not with you), and someone you have met
export function gondoAsks(g) {
  const n = g.S.npcs.gondo;
  return !!(n?.alive && n.met && !n.guildNPC && !n.inParty && !n.away && !g.flag('gondo.asked'));
}
// After the bargain, Gondo comes out of the gate tunnel to find you: the Council has handed the runesmiths to the
// Sorcerer King, and he wants a guide to Feo Berkana. Go (as the story has it), come to your guild instead, or stay.
export function gondoChoice(g, L, quick) {
  if (quick || !gondoAsks(g)) return;
  const S = g.S, n = S.npcs.gondo;
  g.setFlag('gondo.asked', 1);
  const said = (text) => g.ui.choice(text, [{ label: 'Continue', fn: () => {} }]);
  const opts = [
    { label: '"Go with him. Nobody else will ever pay for runes."', fn: () => {
      remember(n, dayOf(S.t), 'Told me to go with the Sorcerer King, for the runes', { aff: 5, trust: 5 });
      said('"Ha! That\'s what I said to myself." He thumps your arm. "If I cut a rune worth the name over there, I\'ll send word."');
    } },
    ...(S.guild ? [{ label: '"Come to my guild instead. We will back your research."', fn: () => {
      const c = g.joinStory('gondo', true);
      said(c ? 'He stares at you for a long moment. "You were backing runes before any king was." He spits on the planks. "Let the Council sell the others. I\'m yours."' : '"...Not now." He shakes his head.');
    } }] : []),
    { label: '"Stay. Don\'t trust an undead king with your father\'s craft."', fn: () => {
      const aff = n.aff || 0;
      if (aff >= 25) {
        g.setFlag('gondo.stays', 1);
        remember(n, dayOf(S.t), 'Talked me out of going with the Sorcerer King', { aff: 3, trust: 10 });
        said('He looks at the tunnel, and back at you. "...My father wouldn\'t have gone." He sits down heavily on the stones. "Let them find another guide. I stay."');
      } else {
        remember(n, dayOf(S.t), 'Told me not to trust the Sorcerer King', { aff: -2 });
        said(`He shakes his head. "You didn't see what he did in that yard. Nobody has ever offered to pay for runes. Nobody." He goes back into the tunnel without looking round. (He would need to trust you more: ${aff}/25.)`);
      }
    } },
  ];
  g.ui.choice('Gondo Firebeard comes out of the gate tunnel at a run, red in the face, and finds you.\n\n"They\'ve sold them! Every runesmith under the mountain, handed to the Sorcerer King like a sack of ore, and the Council couldn\'t sign fast enough." He drags a hand down his beard. "And he wants a guide to Feo Berkana. I know the old roads. He says he\'ll pay for runes. For runes!"\n\nHe looks at you. "What would you do?"', opts);
}
