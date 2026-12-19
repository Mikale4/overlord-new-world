// The Spiritualist: this game's own archetype class (an archetype is a tier above the advanced classes). Only a human
// who is a Bard 15, a Cleric 15 and a Priest 10 and nothing else may take it, and then every level left to 100 goes to it.
// It casts no spells of its own. It prays and it chants: an effect that takes 1, 2 or 3 turns to gather and lands at
// the start of the Spiritualist's turn when it is ready, stronger the longer it was gathered. A prayer is made
// kneeling, and you cannot move while it gathers; a chant is sung and danced, and you can move but not act. Being stunned,
// put to sleep, frozen, charmed, frightened or silenced breaks either, and a prayer is broken if you are knocked off your
// knees; damage alone does not. A broken prayer or chant is lost, and its MP with it. They work with Worship power: 60% of
// Healing power (Wisdom) plus 60% of Presence (Charisma), part of each and the whole of neither. The engine is
// rpg/worship.js.
//
// Fields the engine reads (on top of the usual ones in data/abilities.js):
//   worship 'prayer'|'chant'; stat 'matk' with school 'worship' means damage by Worship power
//   target 'enemy'|'ally' follows that one; 'cell' is a spot marked on the ground; 'self' with aoe is around you when it
//   lands (a chant: wherever you danced to); everyone: all allies (or foes) on the field
//   status [[id, chance, turns, value]]: turns 'c' are 2/3/4 by charge; a value 'W0.1' is 10% of Worship power
//   chargeStatus {n: [...]}: statuses added from that charge up
//   grace {base, power, turns}: mending each turn; shield {base, power}; cleanseN [by charge]; drain (MP and SP, a share)
//   revive [by charge]; intercede [turns by charge]; banish [HP share by charge]; lowHp {under, mul}; ignoreMdef
//   both {heal, harm, harmTags}: a chant that mends friends and hurts foes; sanctuary {dr}; fixed: always 3 turns
//   Passives: mods.when 'worship' and mods.wor {...}: only while a prayer or chant is gathering.

// Charge: what 1, 2 or 3 turns of gathering make of an effect, what it costs, and how long what it leaves lasts.
export const CHARGE = {
  1: { mul: 1, mp: 1, turns: 2, buff: 1 },
  2: { mul: 2.2, mp: 1.6, turns: 3, buff: 1.25 },
  3: { mul: 3.6, mp: 2.2, turns: 4, buff: 1.5 },
};
export const chargeCost = (ab, n) => (ab?.fixed ? ab.mp || 0 : Math.round((ab?.mp || 0) * (CHARGE[n] || CHARGE[1]).mp));
// Worship power from the two it is made of (character.js derived, combat.js unitFromChar)
export const worshipOf = (heal, pres) => 0.6 * (heal || 0) + 0.6 * (pres || 0);
// What breaks a prayer or chant that is gathering.
export const BREAKS = new Set(['stun', 'sleep', 'frozen', 'charm', 'fear', 'silence']);

const P = (o) => ({ kind: 'spell', school: 'worship', worship: 'prayer', ...o });
const C = (o) => ({ kind: 'spell', school: 'worship', worship: 'chant', target: 'self', ...o });
const W = (wor, desc, name, when = 'worship') => ({ name, kind: 'passive', school: 'worship', mods: { when, wor }, desc });
const dmg = (base, power, dtype = 'holy') => ({ base, power, stat: 'matk', dtype, sure: true });

export const SPIRIT_SKILLS = {
  // Spiritualist 1: a prayer against one foe
  sp_smite: P({ name: 'Smite of Heaven', mp: 10, range: 6, target: 'enemy', ...dmg(8, 0.55), vs: { undead: 1.5, demon: 1.5 },
    desc: 'Prayer. Heaven strikes one foe within 6 cells for 8 + 55% of your Worship power (holy), ×1.5 against undead and demons. It follows them wherever they go.' }),
  sp_lance: P({ name: 'Lance of Dawn', mp: 10, range: 6, target: 'enemy', ...dmg(6, 0.5), ignoreMdef: 0.3,
    desc: 'Prayer. A lance of morning light through one foe within 6 cells: 6 + 50% of your Worship power (holy), and it ignores 30% of their magic defence.' }),
  sp_searing: P({ name: 'Searing Psalm', mp: 10, range: 6, target: 'enemy', ...dmg(6, 0.45), chargeStatus: { 2: [['burn', 0.8, 3, 'W0.06']] },
    desc: 'Prayer. One foe within 6 cells takes 6 + 45% of your Worship power (holy). Gathered 2 turns or more, it also sets them burning (80% chance, 3 turns).' }),
  // Spiritualist 1: a chant for those around you
  sp_courage: C({ name: 'Chant of Courage', kind: 'buff', mp: 10, aoe: 3, allies: true, status: [['atk_up', 1, 'c', 0.15]],
    desc: 'Chant. You and every ally within 3 cells deal 15% more damage.' }),
  sp_steadfast: C({ name: 'Chant of the Steadfast', kind: 'buff', mp: 10, aoe: 3, allies: true, status: [['def_up', 1, 'c', 0.25], ['mindward', 1, 'c']],
    desc: 'Chant. You and every ally within 3 cells get 25% more defence, and no foe can frighten, charm or put them to sleep.' }),
  sp_quicken: C({ name: 'Chant of Quickening', kind: 'buff', mp: 12, aoe: 3, allies: true, status: [['haste', 1, 'c']],
    desc: 'Chant. You and every ally within 3 cells are Hasted.' }),

  // Spiritualist 3: while you pray
  sp_kneeling_ward: W({ kneel: 0.25 }, 'While you pray, you take 25% less damage.', 'Kneeling Ward'),
  sp_patient_faith: W({ patient: 0.15 }, 'Each turn you keep a prayer going gives you back 15% of the MP it cost.', 'Patient Faith'),
  sp_hallowed_ground: W({ hallowGround: 0.1 }, 'While you pray, every foe next to you takes 3 + 10% of your Worship power (holy) at the start of each of your turns.', 'Hallowed Ground'),

  // Spiritualist 6: a prayer for one ally
  sp_mending: P({ name: 'Prayer for the Wounded', kind: 'heal', mp: 12, range: 5, target: 'ally', base: 12, power: 0.8,
    desc: 'Prayer. One ally within 5 cells (or you) is healed for 12 + 80% of your Worship power.' }),
  sp_renewal: P({ name: 'Prayer of Renewal', kind: 'heal', mp: 12, range: 5, target: 'ally', grace: { base: 5, power: 0.35, turns: 3 },
    desc: 'Prayer. Grace settles on one ally within 5 cells (or you): they heal 5 + 35% of your Worship power at the start of each of their turns, for 3 turns.' }),
  sp_cleansing: P({ name: 'Prayer of Cleansing', kind: 'heal', mp: 12, range: 5, target: 'ally', base: 6, power: 0.5, cleanseN: [1, 2, 99],
    desc: 'Prayer. One ally within 5 cells (or you) is healed for 6 + 50% of your Worship power and freed of one ailment; two if gathered 2 turns, all of them if 3.' }),

  // Spiritualist 9: while you chant
  sp_ecstatic_dance: W({ danceEva: 25, danceMove: 1 }, 'While you chant: +25 Evasion and +1 Move.', 'Ecstatic Dance'),
  sp_rhythm: W({ rhythm: 10 }, 'While you chant, every ally within 3 cells of you has +10 Accuracy.', 'Rhythm of the Spheres'),
  sp_joyful_noise: W({ noise: 10 }, 'While you chant, every foe within 2 cells of you has −10 Accuracy.', 'Joyful Noise'),

  // Spiritualist 12: a chant against the foes around you
  sp_rebuke: C({ name: 'Hymn of Rebuke', mp: 16, aoe: 3, ...dmg(6, 0.4, 'sonic'),
    desc: 'Chant. Every foe within 3 cells of you takes 6 + 40% of your Worship power (sonic).' }),
  sp_thunder: C({ name: 'Thunder Psalm', mp: 16, aoe: 3, ...dmg(4, 0.3, 'sonic'), chargeStatus: { 3: [['stun', 0.5, 1]] },
    desc: 'Chant. Every foe within 3 cells of you takes 4 + 30% of your Worship power (sonic). Gathered 3 turns, it may stun them (50% chance each).' }),
  sp_dirge: C({ name: 'Dirge for the Dead', mp: 16, aoe: 3, ...dmg(5, 0.35), vs: { undead: 1.75, demon: 1.75 },
    desc: 'Chant. Every foe within 3 cells of you takes 5 + 35% of your Worship power (holy), ×1.75 against undead and demons.' }),

  // Spiritualist 15: a prayer on a marked spot
  sp_pillar: P({ name: 'Pillar of Judgement', mp: 20, cd: 2, range: 7, target: 'cell', aoe: 2, ...dmg(10, 0.6),
    desc: 'Prayer. Marks a spot within 7 cells: when it lands, every foe still within 2 cells of it takes 10 + 60% of your Worship power (holy). Your friends are untouched; foes can see the mark and step out.' }),
  sp_rain: P({ name: 'Rain of Lights', mp: 20, cd: 2, range: 7, target: 'cell', aoe: 3, ...dmg(6, 0.45),
    desc: 'Prayer. Marks a spot within 7 cells: every foe still within 3 cells of it when it lands takes 6 + 45% of your Worship power (holy). Your friends are untouched.' }),
  sp_sun_verdict: P({ name: 'Sun\'s Verdict', mp: 20, cd: 2, range: 7, target: 'cell', aoe: 1, ...dmg(12, 0.75), status: [['burn', 0.8, 3, 'W0.06']],
    desc: 'Prayer. Marks a spot within 7 cells: every foe still within 1 cell of it when it lands takes 12 + 75% of your Worship power (holy) and may burn (80% chance, 3 turns). Your friends are untouched.' }),

  // Spiritualist 18: while you pray or chant
  sp_communion: W({ communion: 0.03 }, 'While you pray or chant, you regain 3% of your maximum MP at the start of each of your turns.', 'Communion'),
  sp_fervour: W({ fervour: 0.05 }, 'Every turn a prayer or chant gathers makes it 5% stronger still (10% at 2 turns, 15% at 3).', 'Fervour'),
  sp_devout: W({ devout: 0.03 }, 'While you pray or chant, you regain 3% of your maximum HP at the start of each of your turns.', 'Devout Endurance'),

  // Spiritualist 21: a chant that mends
  sp_rest: C({ name: 'Chant of Rest', kind: 'heal', mp: 20, aoe: 3, allies: true, base: 8, power: 0.5,
    desc: 'Chant. You and every ally within 3 cells are healed for 8 + 50% of your Worship power.' }),
  sp_anthem: C({ name: 'Anthem of Life', kind: 'heal', mp: 20, aoe: 3, allies: true, grace: { base: 4, power: 0.2, turns: 3 },
    desc: 'Chant. You and every ally within 3 cells heal 4 + 20% of your Worship power at the start of each of their turns, for 3 turns.' }),
  sp_choral_shelter: C({ name: 'Choral Shelter', kind: 'buff', mp: 20, aoe: 3, allies: true, shield: { base: 10, power: 0.6 },
    desc: 'Chant. You and every ally within 3 cells are wrapped in a barrier that soaks 10 + 60% of your Worship power of damage.' }),

  // Spiritualist 24: a prayer that binds one foe
  sp_binding: P({ name: 'Binding Prayer', kind: 'debuff', mp: 18, range: 6, target: 'enemy', status: [['root', 0.85, 'c']], chargeStatus: { 3: [['stun', 0.75, 1]] },
    desc: 'Prayer. One foe within 6 cells is Rooted (85% chance). Gathered 3 turns, it may stun them too (75% chance).' }),
  sp_silencing: P({ name: 'Silencing Litany', kind: 'debuff', mp: 18, range: 6, target: 'enemy', status: [['silence', 0.8, 'c']],
    desc: 'Prayer. One foe within 6 cells is Silenced (80% chance): no spells.' }),
  sp_awe: P({ name: 'Prayer of Awe', kind: 'debuff', mp: 18, range: 6, target: 'enemy', status: [['fear', 0.8, 'c']],
    desc: 'Prayer. One foe within 6 cells is struck with awe and made Afraid (80% chance).' }),

  // Spiritualist 27: holding on
  sp_unbroken: W({ unbroken: 1 }, 'The first thing in a battle that would break your prayer or chant does not.', 'Unbroken Faith'),
  sp_unshaken: W({ unshaken: 1 }, 'Being Silenced no longer breaks your chants (it still breaks prayers).', 'Unshaken Voice'),
  sp_untroubled: W({ untroubled: 1 }, 'Being made Afraid or Charmed no longer breaks your prayers or chants.', 'Untroubled Mind'),

  // Spiritualist 30: a prayer for everyone
  sp_benediction: P({ name: 'Benediction', kind: 'heal', mp: 30, cd: 3, target: 'self', everyone: true, base: 8, power: 0.5, chargeCleanse: 3,
    desc: 'Prayer. Every ally on the field (and you) is healed for 8 + 50% of your Worship power. Gathered 3 turns, it also frees them of every ailment.' }),
  sp_grace: P({ name: 'Grace of Heaven', kind: 'buff', mp: 30, cd: 3, target: 'self', everyone: true, status: [['def_up', 1, 'c', 0.2], ['mdef_up', 1, 'c', 0.2]], shield: { base: 6, power: 0.3 },
    desc: 'Prayer. Every ally on the field (and you) gets 20% more defence and magic defence and a barrier that soaks 6 + 30% of your Worship power of damage.' }),
  sp_sanctuary: P({ name: 'Sanctuary', kind: 'buff', mp: 30, cd: 3, range: 6, target: 'cell', aoe: 2, sanctuary: { dr: 0.3 },
    desc: 'Prayer. Marks a spot within 6 cells: when it lands, the ground within 2 cells of it is sanctuary, and your side takes 30% less damage while standing on it.' }),

  // Spiritualist 33: a chant that weakens the foes around you
  sp_discord: C({ name: 'Discord of the Spheres', kind: 'debuff', mp: 22, aoe: 3, status: [['atk_down', 0.8, 'c', 0.15], ['def_down', 0.8, 'c', 0.2]],
    desc: 'Chant. Every foe within 3 cells of you deals 15% less damage and has 20% less defence (80% chance each).' }),
  sp_lament: C({ name: 'Lament', kind: 'debuff', mp: 22, aoe: 3, status: [['slow', 0.8, 'c']],
    desc: 'Chant. Every foe within 3 cells of you is Slowed (80% chance).' }),
  sp_shame: C({ name: 'Hymn of Shame', kind: 'debuff', mp: 22, aoe: 3, drain: 0.08,
    desc: 'Chant. Every foe within 3 cells of you loses 8% of their maximum MP and SP.' }),

  // Spiritualist 36: support while you worship
  sp_shelter: W({ shelter: 0.15 }, 'While you pray, every ally next to you takes 15% less damage.', 'Shelter of the Kneeling'),
  sp_chorus: W({ chorus: 0.1 }, 'While you chant, every ally within 3 cells of you deals 10% more damage.', 'Chorus'),
  sp_rapture: W({ rapture: 0.1 }, 'Your prayers and chants land with 10% more Worship power.', 'Rapture'),

  // Spiritualist 39: for the fallen
  sp_return: P({ name: 'Prayer of Return', kind: 'heal', mp: 30, range: 4, target: 'ally', revive: [0.2, 0.45, 0.7],
    desc: 'Prayer. An ally who fell in this fight, lying within 4 cells, gets back up with 20% of their HP; 45% if gathered 2 turns, 70% if 3.' }),
  sp_intercession: P({ name: 'Intercession', kind: 'buff', mp: 30, range: 5, target: 'ally', intercede: [1, 2, 3],
    desc: 'Prayer. One ally within 5 cells (or you) cannot drop below 1 HP for 1 turn; 2 if gathered 2 turns, 3 if 3.' }),
  sp_requiem: P({ name: 'Requiem', kind: 'heal', mp: 30, range: 4, target: 'ally', revive: [0.15, 0.3, 0.45], grace: { base: 3, power: 0.15, turns: 3 }, cleanseN: [99, 99, 99],
    desc: 'Prayer. An ally who fell in this fight, lying within 4 cells, rises with 15% of their HP (30% at 2 turns, 45% at 3), freed of every ailment, and heals 3 + 15% of your Worship power each turn for 3 turns.' }),

  // Spiritualist 42: a chant for the fight
  sp_exaltation: C({ name: 'Exaltation', kind: 'buff', mp: 24, aoe: 3, allies: true, status: [['empower', 1, 'c', 0.2]],
    desc: 'Chant. You and every ally within 3 cells are Empowered: 20% more Spell, Nature, Healing and Worship power.' }),
  sp_host_hymn: C({ name: 'Hymn of the Host', kind: 'buff', mp: 24, aoe: 3, allies: true, status: [['haste', 1, 'c'], ['atk_up', 1, 'c', 0.15]],
    desc: 'Chant. You and every ally within 3 cells are Hasted and deal 15% more damage.' }),
  sp_battle_psalm: C({ name: 'Battle Psalm', kind: 'buff', mp: 24, aoe: 3, allies: true, status: [['atk_up', 1, 'c', 0.15], ['acc_up', 1, 'c', 10]],
    desc: 'Chant. You and every ally within 3 cells deal 15% more damage and have +10 Accuracy.' }),

  // Spiritualist 45: heaven's fire on a marked spot
  sp_wrath: P({ name: 'Wrath from on High', mp: 40, cd: 3, range: 8, target: 'cell', aoe: 3, ...dmg(14, 0.9),
    desc: 'Prayer. Marks a spot within 8 cells: every foe still within 3 cells of it when it lands takes 14 + 90% of your Worship power (holy). Your friends are untouched.' }),
  sp_starfall: P({ name: 'Starfall Prayer', mp: 40, cd: 3, range: 8, target: 'cell', aoe: 4, ...dmg(10, 0.7), status: [['blind', 0.7, 'c']],
    desc: 'Prayer. Marks a spot within 8 cells: every foe still within 4 cells of it when it lands takes 10 + 70% of your Worship power (holy) and may be Blinded (70% chance). Your friends are untouched.' }),
  sp_last_judgement: P({ name: 'Last Judgement', mp: 40, cd: 3, range: 8, target: 'cell', aoe: 2, ...dmg(18, 1.1), vs: { undead: 1.5, demon: 1.5 },
    desc: 'Prayer. Marks a spot within 8 cells: every foe still within 2 cells of it when it lands takes 18 + 110% of your Worship power (holy), ×1.5 against undead and demons. Your friends are untouched.' }),

  // Spiritualist 48: when it lands
  sp_echo: W({ echo: 0.25 }, 'After a prayer or chant of yours lands, the next one you begin costs 25% less MP.', 'Devotion\'s Echo'),
  sp_fulfilment: W({ fulfil: 0.1 }, 'A prayer or chant gathered for 3 turns gives you back 10% of your maximum MP when it lands.', 'Fulfilment'),
  sp_overflow: W({ overflow: 1 }, 'Healing from your prayers and chants that spills past full health becomes a barrier (half of it, up to 30% of their maximum HP).', 'Overflowing Grace'),

  // Spiritualist 51: a chant for both sides
  sp_two_edges: C({ name: 'Psalm of Two Edges', kind: 'heal', mp: 32, aoe: 3, both: { heal: { base: 6, power: 0.4 }, harm: { base: 6, power: 0.4, dtype: 'holy' } },
    desc: 'Chant. Within 3 cells of you, your allies (and you) are healed for 6 + 40% of your Worship power and your foes take as much holy damage.' }),
  sp_dawn: C({ name: 'Hymn of Dawn', kind: 'heal', mp: 32, aoe: 3, both: { cleanse: true, harm: { base: 10, power: 0.6, dtype: 'holy' }, harmTags: ['undead', 'demon'] },
    desc: 'Chant. Within 3 cells of you, your allies (and you) are freed of every ailment, and undead and demon foes take 10 + 60% of your Worship power (holy).' }),
  sp_exultation: C({ name: 'Exultation', kind: 'heal', mp: 32, aoe: 3, both: { grace: { base: 4, power: 0.2, turns: 3 }, foeStatus: [['slow', 0.8, 'c']] },
    desc: 'Chant. Within 3 cells of you, your allies (and you) heal 4 + 20% of your Worship power each turn for 3 turns, and your foes are Slowed (80% chance).' }),

  // Spiritualist 54: reach
  sp_swelling: W({ swell: 1 }, 'Your chants reach 1 cell further.', 'Swelling Voice'),
  sp_far_prayer: W({ far: 2 }, 'Your prayers reach 2 cells further.', 'Far Prayer'),
  sp_hallowed: W({ hallowed: 1 }, 'While you pray or chant, no blow against you is a critical hit.', 'Hallowed'),

  // Spiritualist 57: a prayer that ends one foe
  sp_verdict: P({ name: 'Final Verdict', mp: 36, range: 7, target: 'enemy', ...dmg(16, 1.0), lowHp: { under: 0.3, mul: 2 },
    desc: 'Prayer. One foe within 7 cells takes 16 + 100% of your Worship power (holy); double if they are under 30% of their HP when it lands.' }),
  sp_banish: P({ name: 'Banishment', mp: 36, range: 7, target: 'enemy', ...dmg(8, 0.6), banish: [0.25, 0.35, 0.5],
    desc: 'Prayer. An undead, demon or summoned foe within 7 cells under 25% of their HP is destroyed outright (35% if gathered 2 turns, 50% if 3; never a boss). Anyone else takes 8 + 60% of your Worship power (holy).' }),
  sp_unmaking: P({ name: 'Unmaking Light', mp: 36, range: 7, target: 'enemy', ...dmg(12, 0.85), ignoreMdef: 1,
    desc: 'Prayer. One foe within 7 cells takes 12 + 85% of your Worship power (holy), and no magic defence softens it.' }),

  // Spiritualist 60: once a battle, always gathered for 3 turns
  sp_miracle: P({ name: 'Miracle', kind: 'heal', mp: 60, uses: 1, fixed: 3, target: 'self', everyone: true, miracle: true,
    desc: 'Prayer, once a battle, always gathered for 3 turns. Every ally on the field (and you) is healed to full and freed of every ailment, and every ally who fell in this fight gets back up with half their HP.' }),
  sp_choir: C({ name: 'Choir of Heaven', kind: 'buff', mp: 60, uses: 1, fixed: 3, aoe: 4, allies: true, choir: { turns: 4, base: 8, power: 0.5 },
    grace: { base: 5, power: 0.25, turns: 4 }, status: [['atk_up', 1, 4, 0.2], ['def_up', 1, 4, 0.2]],
    desc: 'Chant, once a battle, always gathered for 3 turns. For 4 turns you and every ally within 4 cells deal 20% more damage, have 20% more defence and heal 5 + 25% of your Worship power each turn; and at the start of each of your turns, every foe within 4 cells of you takes 8 + 50% of your Worship power (holy).' }),
  sp_descent: P({ name: 'Descent of Light', mp: 60, uses: 1, fixed: 3, target: 'self', everyone: true, ...dmg(24, 1.8), vs: { undead: 2, demon: 2 },
    desc: 'Prayer, once a battle, always gathered for 3 turns. Light falls on every foe on the field: 24 + 180% of your Worship power (holy), ×2 against undead and demons.' }),
};

// A Fallen Angel's prayers and chants (this game's own; data/races.js fallen_angel): the light it calls down fell with
// it. Each that would deal holy damage has a fallen form (data/raceclass.js ENERGY.fallen swaps them in), the same in
// every number but that its harm is fallen light, dealt as arcane damage: no foe resists it and none is healed by it,
// and a chant of it strikes every foe round you, not only the undead and demons. Hallowed Ground and the Choir of
// Heaven change the same way (rpg/worship.js lightOf).
const FALLEN_NAMES = {
  sp_smite: 'Smite of the Fallen', sp_lance: 'Lance of Dusk', sp_searing: 'Smouldering Psalm', sp_dirge: 'Dirge of the Fallen',
  sp_pillar: 'Pillar of Ruin', sp_rain: 'Rain of Ash', sp_sun_verdict: 'Eclipse\'s Verdict', sp_wrath: 'Wrath of the Fallen',
  sp_starfall: 'Fallen Star Prayer', sp_last_judgement: 'Last Rebellion', sp_two_edges: 'Black-Edged Psalm', sp_dawn: 'Hymn of Dusk',
  sp_verdict: 'Fallen Verdict', sp_banish: 'Casting Down', sp_unmaking: 'Unmaking Shadow', sp_descent: 'Descent of the Fallen',
  sp_hallowed_ground: 'Ashen Ground', sp_choir: 'Choir of the Fallen',
};
const FALLEN_TEXT = {
  sp_smite: 'Prayer. Your fallen light strikes one foe within 6 cells for 8 + 55% of your Worship power (fallen light: arcane), ×1.5 against undead and demons. It follows them wherever they go.',
  sp_two_edges: 'Chant. Within 3 cells of you, your allies (and you) are healed for 6 + 40% of your Worship power and every foe takes as much fallen-light damage (arcane: none resists it, none is healed by it).',
  sp_dawn: 'Chant. Within 3 cells of you, your allies (and you) are freed of every ailment, and every foe takes 10 + 60% of your Worship power (fallen light: arcane; none resists it, none is healed by it).',
  sp_descent: 'Prayer, once a battle, always gathered for 3 turns. Fallen light pours over every foe on the field: 24 + 180% of your Worship power (arcane), ×2 against undead and demons.',
  sp_hallowed_ground: 'While you pray, every foe next to you takes 3 + 10% of your Worship power (fallen light: arcane) at the start of each of your turns.',
};
export const FALLEN_PRAYERS = {};
for (const id of Object.keys(FALLEN_NAMES)) {
  const a = SPIRIT_SKILLS[id], f = { ...a, name: FALLEN_NAMES[id], fallenOf: id };
  if (a.dtype === 'holy') f.dtype = 'arcane';
  if (a.both) { f.both = { ...a.both, harm: { ...a.both.harm, dtype: 'arcane' } }; delete f.both.harmTags; }
  f.desc = FALLEN_TEXT[id] || a.desc.replace(/\(holy\)/g, '(fallen light: arcane)').replace(/holy damage/g, 'fallen-light damage (arcane)').replace(/Choir of Heaven/g, 'Choir of the Fallen');
  FALLEN_PRAYERS[id + '_fallen'] = f;
}

// Each Spiritualist level's slot and the three it rolls among (data/rolls.js POOLS), in the order of the class's table.
export const SPIRIT_POOLS = {
  sp_smite: ['sp_smite', 'sp_lance', 'sp_searing'],
  sp_courage: ['sp_courage', 'sp_steadfast', 'sp_quicken'],
  sp_kneeling_ward: ['sp_kneeling_ward', 'sp_patient_faith', 'sp_hallowed_ground'],
  sp_mending: ['sp_mending', 'sp_renewal', 'sp_cleansing'],
  sp_ecstatic_dance: ['sp_ecstatic_dance', 'sp_rhythm', 'sp_joyful_noise'],
  sp_rebuke: ['sp_rebuke', 'sp_thunder', 'sp_dirge'],
  sp_pillar: ['sp_pillar', 'sp_rain', 'sp_sun_verdict'],
  sp_communion: ['sp_communion', 'sp_fervour', 'sp_devout'],
  sp_rest: ['sp_rest', 'sp_anthem', 'sp_choral_shelter'],
  sp_binding: ['sp_binding', 'sp_silencing', 'sp_awe'],
  sp_unbroken: ['sp_unbroken', 'sp_unshaken', 'sp_untroubled'],
  sp_benediction: ['sp_benediction', 'sp_grace', 'sp_sanctuary'],
  sp_discord: ['sp_discord', 'sp_lament', 'sp_shame'],
  sp_shelter: ['sp_shelter', 'sp_chorus', 'sp_rapture'],
  sp_return: ['sp_return', 'sp_intercession', 'sp_requiem'],
  sp_exaltation: ['sp_exaltation', 'sp_host_hymn', 'sp_battle_psalm'],
  sp_wrath: ['sp_wrath', 'sp_starfall', 'sp_last_judgement'],
  sp_echo: ['sp_echo', 'sp_fulfilment', 'sp_overflow'],
  sp_two_edges: ['sp_two_edges', 'sp_dawn', 'sp_exultation'],
  sp_swelling: ['sp_swelling', 'sp_far_prayer', 'sp_hallowed'],
  sp_verdict: ['sp_verdict', 'sp_banish', 'sp_unmaking'],
  sp_miracle: ['sp_miracle', 'sp_choir', 'sp_descent'],
};
// The class's table (data/classes.js spiritualist.grants): Spiritualist level -> slots.
export const SPIRIT_GRANTS = {
  1: ['sp_smite', 'sp_courage'], 3: ['sp_kneeling_ward'], 6: ['sp_mending'], 9: ['sp_ecstatic_dance'], 12: ['sp_rebuke'], 15: ['sp_pillar'],
  18: ['sp_communion'], 21: ['sp_rest'], 24: ['sp_binding'], 27: ['sp_unbroken'], 30: ['sp_benediction'], 33: ['sp_discord'], 36: ['sp_shelter'],
  39: ['sp_return'], 42: ['sp_exaltation'], 45: ['sp_wrath'], 48: ['sp_echo'], 51: ['sp_two_edges'], 54: ['sp_swelling'], 57: ['sp_verdict'], 60: ['sp_miracle'],
};
