// Knacks: what a passive does when something happens, and what a skill does if something is so. They are what makes one
// class unlike the next (the owner: "there needs to be some very unique ones ... I don't want to see the same thing
// over and over"). One word of the kit language each (data/kitlang.js):
//
//   a passive   kill>haste:2             when you fell a foe: Haste for 2 turns
//               hurt.3>!root:1           30% of the times a foe hurts you, that foe is rooted
//               every3>&hp5,&mp5         every third turn, friends within 3 cells get back 5% of health and MP
//   a skill     full>x1.4                against a foe at full health, 40% harder
//               kill>ready,haste:1       if it fells them, a skill is ready again, and Haste
//
//   WHEN[number][.chance][/times a battle, or /times and an r: a round]>what[,what...]
//   what: a status (haste:2, atk_up:3:.3, !stun.4:1) or a word of EFFECTS below. Before it: nothing, it is yours; ! the
//   foe's; & every friend within 3 cells; ~ the friend's it is about.
// The battle works them in rpg/knacks.js; the words a player reads are made here, from the same record.

// how far a Taunt carries that a skill puts about its own user: every foe within so many cells must attack them (rpg/combat.js applyStatus)
export const CALL_OUT = 3;
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
const pc = (v) => `${Math.round(v * 1000) / 10}%`;

// ---------------- When ----------------
// a passive's: [how it reads, about how often it comes in a battle (for the AI and for prices), who '!' or '~' is]
export const WHEN = {
  start: ['when a battle begins', 1], turn: ['at the start of each of your turns', 5], every: [(n) => `every ${ORD[n]} turn of yours`, 2], at: [(n) => `on your ${ORD[n]} turn of a battle`, 1],
  still: ['when you end a turn without having moved', 2], moved: [(n) => `when you end a turn having moved ${n} cells or more`, 2],
  full: ['if you start your turn at full health', 2], half: ['if you start your turn under half health', 1.5], crowd: ['if you start your turn with two or more foes beside you', 1.5], alone: ['if you start your turn with no friend within 3 cells', 1.5], outnum: ['if you start your turn outnumbered', 2],
  kill: ['when you fell a foe', 1.5, 'one'], crit: ['when you land a critical hit', 1.5, 'foe'], hit: ['when a blow or attack skill of yours lands', 4, 'foe'], blow: [(n) => `with every ${ORD[n]} blow or attack skill you land`, 2, 'foe'], miss: ['when you miss', 1, 'foe'],
  hurt: ['when a foe hurts you', 3, 'foe'], near: ['when a foe beside you hurts you', 2, 'foe'], far: ['when a foe hurts you from a distance', 1.5, 'foe'], spelled: ['when a spell hurts you', 1.5, 'foe'], critted: ['when a critical hit lands on you', 0.6, 'foe'], dodge: ['when a blow misses you', 1.5, 'foe'],
  low: ['the first time your health falls under 40%', 0.7, 'foe'], fall: ['when you fall', 0.3, 'foe'], counter: ['when you strike back', 1, 'foe'],
  mate: ['when a friend within 3 cells is hurt', 2.5, 'foe'], matelow: ['the first time each friend falls under 30% health', 1, 'foe'], matefall: ['when a friend falls', 0.6, 'foe'], foefall: ['when any foe falls, whoever felled it', 2, 'one'],
  mend: ['when you heal a friend', 2], mended: ['when someone else heals you', 1], foemend: ['when a foe is healed', 0.7, 'foe'],
  curse: ['when you land a debuff', 2.5, 'foe'], cursed: ['when a foe lands a debuff on you', 1.5, 'foe'], bless: ['when you use a buff skill', 1.5], foebuff: ['when a foe gets a buff', 1, 'foe'],
  cast: [(n) => (n ? `with every ${ORD[n]} skill or spell you use` : 'when you use a skill or spell'), 2.5], foecast: ['when a foe casts a spell', 1.2, 'foe'], call: ['when you summon', 1], callfall: ['when something you summoned falls', 0.8, 'foe'], dry: ['the first time your MP or SP runs under a quarter', 0.7],
  stopped: ['when Infinity stops an attack on you', 2.5, 'foe'], torn: ['when a foe takes Infinity off you', 0.6, 'foe'], infoff: ['when Infinity goes off', 0.8], // (Gojo's: rpg/infinity.js)
  step: ['when a foe walks up beside you', 1.5, 'foe'], shove: ['when you throw a foe back', 0.8, 'foe'],
};
// a skill's: [how it reads, when it is asked (0 before the blow, 1 after it), about how likely]
export const IF = {
  full: ['against a foe at full health', 0, 0.35], half: ['against a foe under half health', 0, 0.45], ill: ['against a foe with a debuff', 0, 0.5], clean: ['against a foe with no debuff', 0, 0.5], big: ['against a foe with more health than you', 0, 0.4], lone: ['against a foe with none of its side beside it', 0, 0.5], pack: ['against a foe with a friend of yours beside it', 0, 0.4], mage: ['against a foe that uses MP', 0, 0.4], steel: ['against a foe that is guarding, shielded or hardened', 0, 0.25], rear: ['from behind', 0, 0.3],
  burn: ['against a burning foe', 0, 0.3], bleed: ['against a bleeding foe', 0, 0.3], poison: ['against a poisoned foe', 0, 0.3], slow: ['against a slowed foe', 0, 0.35], root: ['against a rooted foe', 0, 0.3], wet: ['against a soaked foe', 0, 0.25], mark: ['against a marked foe', 0, 0.3], blind: ['against a blinded foe', 0, 0.25], fear: ['against a frightened foe', 0, 0.2], silence: ['against a silenced foe', 0, 0.2], fester: ['against a festering foe', 0, 0.2],
  me: ['if you are under half health', 0, 0.35], hale: ['if you are at full health', 0, 0.35], alone: ['if no friend is within 3 cells', 0, 0.35], crowd: ['if two or more foes are beside you', 0, 0.35], open: ['on your first turn of a battle', 0, 0.25], late: ['from your fifth turn on', 0, 0.35], run: ['if you moved 3 cells or more this turn', 0, 0.4], still: ['if you have not moved this turn', 0, 0.45], hid: ['if you were hidden', 0, 0.2], night: ['after dark', 0, 0.45], grave: ['if anyone has fallen in this battle', 0, 0.5], dry: ['if your MP or SP is under a quarter', 0, 0.25], bare: ['if you have no buff on you', 0, 0.35], gilt: ['if you have two or more buffs on you', 0, 0.35],
  inf: ['if your Infinity is on', 0, 0.8], noinf: ['if your Infinity is off', 0, 0.25],
  hit: ['if it lands', 1, 0.85], kill: ['if it fells a foe', 1, 0.35], crit: ['on a critical hit', 1, 0.25], miss: ['if it misses', 1, 0.15], live: ['if they are still standing', 1, 0.6], many: ['if it hits two or more foes', 1, 0.45], then: ['', 1, 1],
};
// ---------------- What ----------------
const WHO = { '': ['you', 'your', 'are'], '!': ['the foe', "the foe's", 'is'], '&': ['friends within 3 cells', 'the', 'are'], '~': ['that friend', "that friend's", 'is'] };
const HARM = { negative: 'negative-energy', slash: 'slashing', pierce: 'piercing', sonic: 'sound', weapon: '' };
// what a friend's next blow, skills or turn are called ('the' alone does not say whose)
const ofAll = (w, mine, theirs) => (w === '&' ? theirs : `${WHO[w][1]} ${mine}`);
const kind = (d) => { const k = HARM[d] ?? d; return k ? `${k} ` : ''; };
const GROW = { atk: 'damage', def: 'defence', mdef: 'magic defence', crit: 'critical-hit chance', acc: 'accuracy', eva: 'evasion', pow: 'Spell, Nature and Healing power', move: 'stride' };
const GROUND = { fire: 'fire', brambles: 'brambles', smoke: 'smoke', holy: 'holy ground', unholy: 'defiled ground' };
export const NAMED = { jj_general: 'Mahoraga', jj_agito: 'Agito', jj_dog: 'the two Divine Dogs, one white and one black,', jj_toad: 'two winged toads' }; // summons that go by a name of their own
export const CALLED_OF = { jj_general: 1 }; // how much of its caller's level a summon has, where it is not the usual share (kitlang.js readSkill). The owner's rule: Mahoraga's is all of Sukuna's
export const CALLED_TOO = { jj_general: 'He is the same level as you. He stays until he is killed, even after you fall, and your side has not lost while he stands. No spell can send him away. Every time a kind of damage hurts him, that kind does 10% less to him from then on, up to 60% less.' }; // and what is worth knowing of them
const name = (id) => NAMED[id] || (id.startsWith('purgatory_') ? 'treacherous ' : '') + id.replace(/_/g, ' '); // (data/hellsing.js: with no foe in reach it may turn on anyone)
// word: [how it reads (w: the letter before it, n: its number, a, b: what follows the colons), about what one is worth in turns of fighting]
export const EFFECTS = {
  hp: [(w, n) => (w ? `${WHO[w][0]} get${w === '~' ? 's' : ''} back ${n}% of ${w === '~' ? 'their' : 'their'} health` : `you get back ${n}% of your health`), 0.05],
  mp: [(w, n) => (w ? `${WHO[w][0]} get${w === '~' ? 's' : ''} back ${n}% of their MP` : `you get back ${n}% of your MP`), 0.03], sp: [(w, n) => (w ? `${WHO[w][0]} get${w === '~' ? 's' : ''} back ${n}% of their SP` : `you get back ${n}% of your SP`), 0.03],
  dmg: [(w, n, a) => `the foe takes ${kind(a || 'weapon')}damage: ${n}% of your highest power`, 0.007], blast: [(w, n, a) => `every foe within 1 cell of them takes ${kind(a || 'weapon')}damage: ${n}% of your highest power`, 0.011], nova: [(w, n, a) => `every foe within 2 cells of you takes ${kind(a || 'weapon')}damage: ${n}% of your highest power`, 0.012], leap: [(w, n, a) => `the nearest other foe takes ${kind(a || 'weapon')}damage: ${n}% of your highest power`, 0.007],
  again: [() => 'you take another turn at once', 0.9], soon: [(w, n) => `${ofAll(w, 'next turn comes', 'the next turn of each friend within 3 cells comes')} ${n >= 100 ? 'at once' : `${n}% sooner`}`, 0.01], late: [(w, n) => `the foe's next turn comes ${n}% later`, 0.009],
  cool: [(w, n) => `${ofAll(w, 'skills are', 'the skills of friends within 3 cells are')} ready ${n} turn${n > 1 ? 's' : ''} sooner`, 0.3], ready: [() => 'the skill with your longest cooldown left is ready again', 0.5], free: [() => 'your next skill costs nothing', 0.25], next: [(w, n) => `${ofAll(w, 'next blow or attack skill', 'the next blow or attack skill of each friend within 3 cells')} deals ${n}% more damage`, 0.006], surecrit: [() => 'your next blow is a critical hit', 0.35],
  cleanse: [(w) => `one debuff on ${w === '&' ? 'each friend within 3 cells' : WHO[w][0]} is lifted`, 0.25], purge: [(w) => `every debuff on ${w === '&' ? 'friends within 3 cells' : WHO[w][0]} is lifted`, 0.5], pass: [() => 'one debuff on you passes to the foe', 0.35],
  strip: [(w, n, a, b) => `the foe loses one buff${b ? ' before the damage is worked out' : ''}`, 0.3], rob: [(w, n, a, b) => `you steal one of the foe's buffs${b ? ' before the damage is worked out' : ''}`, 0.45], // (b: in a skill that does damage, data/kitlang.js)
  infsoon: [(w, n) => `Infinity comes back ${n} round${n > 1 ? 's' : ''} sooner`, 1.2], infon: [() => 'Infinity comes back on at once', 3], infspend: [() => 'all of Infinity goes with it, and it is off for the rest of this round and all of the next', -1.5],
  copy: [() => 'you get a copy of one of the foe\'s buffs', 0.3], lend: [() => 'friends within 3 cells get a copy of one of your buffs', 0.35],
  spread: [() => 'the debuffs on them spread to the nearest other foe', 0.45], stretch: [(w, n) => `the debuffs on them last ${n} turn${n > 1 ? 's' : ''} longer (not stuns, sleep, charm, fear or roots)`, 0.25], keep: [(w, n) => `${w === '&' ? 'the buffs on friends within 3 cells' : 'your buffs'} last ${n} turn${n > 1 ? 's' : ''} longer`, 0.25],
  rise: [(w, n, a, b) => `the fallen rises as a ${name(a)} and fights for you for ${b || 3} turns`, 0.8], sum: [(w, n, a, b) => `a ${name(a)} comes to fight for you for ${b || 3} turns`, 0.8],
  push: [(w, n) => `the foe is thrown back ${n} cell${n > 1 ? 's' : ''}`, 0.15], pull: [(w, n) => `the foe is dragged ${n} cell${n > 1 ? 's' : ''} toward you`, 0.12], slip: [(w, n) => `you slip away up to ${n} cell${n > 1 ? 's' : ''}`, 0.15], close: [() => 'you appear beside the foe', 0.15], swap: [(w) => (w === '!' ? 'you and the foe trade places' : 'you and that friend trade places'), 0.15], stride: [(w, n) => `you may move ${n} more cell${n > 1 ? 's' : ''} this turn`, 0.12],
  grow: [(w, n, a, b) => `${w === '&' ? 'friends within 3 cells' : 'you'} ${a === 'atk' ? 'deal' : 'get'} ${n}${['crit', 'acc', 'eva', 'move'].includes(a) ? '' : '%'} more ${GROW[a]} for the rest of the battle (up to ${b || 5} times)`, 0.05], wither: [(w, n, a, b) => `the foe ${a === 'atk' ? 'deals' : 'has'} ${n}% less ${GROW[a]} for the rest of the battle (up to ${b || 3} times)`, 0.05],
  ground: [(w, n, a, b) => `${GROUND[a]} ${a === 'brambles' ? 'are' : 'is'} left ${w === '!' ? 'under the foe' : 'round you'} for ${b || 2} turns`, 0.3], sip: [(w, n) => `you steal ${n}% of the foe's MP`, 0.03], leech: [(w, n) => `you drain health from the foe worth ${n}% of your own maximum`, 0.06], coin: [(w, n) => `you earn ${n} extra copper for each of your levels if you win the battle`, 0.02],
  steady: [(w) => (w === '&' ? 'friends within 3 cells cannot be thrown back until their next turn, and each shakes off one stun, fear or root' : `${WHO[w][0]} cannot be thrown back until ${w ? 'their' : 'your'} next turn, and shake${w ? 's' : ''} off one stun, fear or root`), 0.3], x: [(w, n) => `it hits ${Math.round((n - 1) * 100)}% harder`, 0.5],
};
// said of a status: made by data/kitlang.js (it owns those words)
export const STATUS_SAY = { get: null };
const RE = /^([a-z]+?)(\d+)?(\.\d+)?(?:\/(\d)(r)?)?>(\S+)$/, WHAT = /^([!&~]?)([a-z_]+?)(\d+(?:\.\d+)?|\.\d+)?(?::([a-z0-9_.]+))?(?::([\d.]+))?$/;
const ONCE = { again: 1, sum: 2, rise: 2 }; // never oftener than this in a battle, unless it says so
export const isKnack = (w) => w.includes('>');
// the word -> { on, n, ch, most, round (most is for each round, not the whole battle), do: [{ w, e, n, a, b }] }. passive: whether it belongs to a passive. statuses: which ids are statuses
export function readKnack(word, passive, statuses) {
  const t = word.match(RE);
  if (!t) throw new Error(`knack: "${word}"?`);
  const [, on, n, ch, most, round, rest] = t, T = passive ? WHEN : IF;
  if (!T[on]) throw new Error(`knack: no such ${passive ? 'time' : 'case'} "${on}" in ${word}`);
  const K = { on, do: [] };
  if (n) K.n = +n; if (ch) K.ch = +ch;
  for (const x of rest.split(',')) {
    const m = x.match(WHAT);
    if (!m) throw new Error(`knack: "${x}" in ${word}?`);
    const [, w, e, num, a, b] = m, D = { w, e };
    if (statuses[e] != null) { D.st = true; if (num) D.ch = +num; D.t = +a; if (!(D.t > 0)) throw new Error(`knack: how long is ${x} (${word})?`); if (b != null) D.v = +b; } else {
      if (!EFFECTS[e]) throw new Error(`knack: no such thing as "${e}" in ${word}`);
      if (e === 'x' && passive) throw new Error(`knack: ${word}: x is a skill's`);
      if (num) D.n = +num; if (a) D.a = a; if (b) D.b = +b;
      if (ONCE[e]) K.most = ONCE[e];
      if (e === 'grow' && !GROW[a]) throw new Error(`knack: grow what? ${word}`);
    }
    K.do.push(D);
  }
  if (most) K.most = +most;
  if (round) { if (!passive) throw new Error(`knack: ${word}: only a passive counts by the round`); K.round = true; }
  return K;
}
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const TIMES = ['', 'once', 'twice', 'three times', 'four times'];
export const whatText = (D) => {
  if (D.st) return STATUS_SAY.get(D);
  return EFFECTS[D.e][0](D.w, D.n, D.a, D.b);
};
// Who 'the foe' is, when the sentence has not said: a passive's time that no foe brings about (every third turn), what
// follows a foe's fall, and a skill used on your own side all mean the nearest one ('near'); a skill that strikes many
// means each it hit ('area'). 'on them' is the foe too, unless it is the one just felled.
const nearest = (t, fell) => { let n = 0; if (!fell) t = t.replace(/(within 1 cell of|the debuffs on) them/g, (_, a) => `${a} the foe`); return t.replace(/the foe\b/g, () => (n++ ? 'that foe' : 'the nearest foe')); };
const ONEOF = new Set(['rob', 'copy', 'sip', 'leech', 'pass', 'close', 'swap', 'spread', 'blast', 'leap']); // these take one of them; the rest are done to each
const each = (D) => { const t = whatText(D), one = !D.st && ONEOF.has(D.e); return t.replace("the foe's next turn", 'the next turn of every foe hit').replace("one of the foe's buffs", 'a buff one of them has').replace("the foe's MP", 'the MP of one of them').replace(/(within 1 cell of|the debuffs on) them/, one ? '$1 one of them' : '$1 them').replace(/the foe\b/g, one ? 'one of them' : 'every foe hit'); };
export const nearFoe = (K, passive) => (passive ? !WHEN[K.on][2] || WHEN[K.on][2] === 'one' : K.on === 'kill');
// one sentence for a passive ("when you fell a foe, Haste for 2 turns"), or a skill's ("If it fells a foe: ...")
// Two things for the same people are one sentence: 'friends within 3 cells get Haste for 1 turn and take half damage...',
// not 'friends within 3 cells get ... and friends within 3 cells take ...'.
const joined = (l) => { let was = ''; return list(l.map((t) => { const m = t.match(/^(friends within 3 cells|that friend|every foe within \d cells of you|you get back) /)?.[1] || ''; const same = m && m === was; was = m; return same ? t.slice(m.length + 1) : t; })); };
// a heal has no foe before it: what its cases say of whom it mends
const FRIEND = { full: 'if that friend is at full health', half: 'if that friend is under half health', ill: 'if that friend has a debuff', clean: 'if that friend has no debuff' };
export function knackText(K, passive, who = '', heals = false) {
  const T = (passive ? WHEN : IF)[K.on], w = (who === 'mend' && FRIEND[K.on]) || (typeof T[0] === 'function' ? T[0](K.n) : T[0]), odds = K.ch ? ` (${pc(K.ch)} chance)` : '';
  const list = joined, near = who === 'near' || who === 'mend' || nearFoe(K, passive), fell = ['kill', 'foefall'].includes(K.on);
  const what = near ? nearest(list(K.do.map(whatText)), fell) : list(K.do.map(who === 'area' ? each : whatText));
  const s = `${w ? `${w}${odds}, ` : K.ch ? `there is a ${pc(K.ch)} chance that ` : ''}${heals ? what.replace(/^it hits (\d+%) harder/, 'it heals $1 more') : what}${K.most ? ` (${TIMES[K.most] || `${K.most} times`} a ${K.round ? 'round' : 'battle'})` : ''}`;
  if (!passive) return `${s[0].toUpperCase()}${s.slice(1)}.`.replace('Infinity is off, Infinity comes', 'Infinity is off, it comes');
  return s;
}
// about what one is worth, in turns of fighting: the AI's guess, and what a skill costs for it
export const worthOf = (D, statusWorth) => (D.st ? (statusWorth[D.e] || 2) * (D.ch || 1) * Math.min(4, D.t) ** 0.8 * 0.05 * (D.w === '&' ? 1.6 : 1) : (EFFECTS[D.e][1] || 0.2) * (['hp', 'mp', 'sp', 'dmg', 'blast', 'nova', 'leap', 'soon', 'late', 'next', 'sip', 'leech', 'coin'].includes(D.e) ? D.n || 1 : 1) * (D.w === '&' ? 1.6 : 1));
export const knackWorth = (K, passive, statusWorth) => K.do.reduce((s, D) => s + (D.e === 'x' ? (D.n - 1) * 0.8 : worthOf(D, statusWorth)), 0) * (passive ? Math.min(3, WHEN[K.on][1] * (K.round ? 2 : 1)) : IF[K.on][2]) * (K.ch || 1);
