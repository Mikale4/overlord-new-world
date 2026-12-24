// The story's people who can join you, and the classes that are theirs under the class tree (docs/CLASS_PLAN.md "Story
// companions"; the owner's rules: they follow a player's rules, each one's whole set comes to exactly level 100, and the
// player chooses which of their classes each level goes into). Nobody has to teach them these; they can take no other.
// Written in the order they grow by themselves (a house team's, or the levels they already have when you meet them):
// the job they are known for and its advancement, their people, the awakening, their people's line, and the rest
// (Hamsuke is a great beast before she is a warlord).
// Clementine alone has more than fits (the owner's choice): in Overlord: Mass for the Dead, the mobile game, another
// timeline's Clementine is met at E-Rantel's gates as a saint, so Cleric is open to her too, and whoever plays her
// decides which 15 levels to leave out. By herself she leaves out that one.
export const FOLLOWS = {
  brain: ['jb_swordsman', 'ja_samurai', 'rb_human', 'jw_sword_saint', 'ra_survivor', 'rw_immortal', 'ja_duelist', 'jb_warrior', 'jb_thief'],
  clementine: ['jb_thief', 'ja_assassin', 'rb_human', 'jw_nightblade', 'ra_champion', 'rw_hero', 'ja_phantom_thief', 'jb_swordsman', 'jb_warrior', 'jb_cleric'],
  hamsuke: ['jb_warrior', 'rb_magical_beast', 'ra_warbeast', 'rw_elder_beast', 'ja_warlord', 'jw_conqueror', 'ja_berserker', 'jb_knight', 'jb_druid'],
  zenberu: ['jb_martial', 'ja_monk', 'rb_lizardman', 'jw_enlightened', 'ra_lizard_champion', 'rw_lizard_elder', 'ja_brawler', 'jb_warrior', 'jb_ranger'],
  hekkeran: ['jb_warrior', 'ja_weapon_master', 'rb_human', 'jw_thousand_arms', 'ra_survivor', 'rw_immortal', 'ja_warlord', 'jb_swordsman', 'jb_thief'],
  imina: ['jb_ranger', 'ja_sharpshooter', 'rb_elf', 'jw_skypiercer', 'ra_wood', 'rw_forest_king', 'ja_beast_tamer', 'jb_thief', 'jb_druid'],
  roberdyck: ['jb_cleric', 'ja_priest', 'rb_human', 'jw_saint', 'ra_champion', 'rw_hero', 'ja_exorcist', 'jb_knight', 'jb_alchemist'],
  arche: ['jb_arcane', 'ja_elemental', 'rb_human', 'jw_archmage', 'ra_gifted', 'rw_demigod', 'ja_illusionist', 'jb_seer', 'jb_alchemist'],
  ninya: ['jb_arcane', 'ja_elemental', 'rb_human', 'jw_archmage', 'ra_gifted', 'rw_demigod', 'ja_chronomancer', 'jb_red', 'jb_alchemist'],
  peter: ['jb_knight', 'ja_defender', 'rb_human', 'jw_aegis', 'ra_champion', 'rw_hero', 'ja_paladin', 'jb_swordsman', 'jb_warrior'],
  lukrut: ['jb_ranger', 'ja_sharpshooter', 'rb_human', 'jw_skypiercer', 'ra_survivor', 'rw_immortal', 'ja_beast_tamer', 'jb_thief', 'jb_bard'],
  dyne: ['jb_druid', 'ja_shaman', 'rb_human', 'jw_spiritwalker', 'ra_survivor', 'rw_immortal', 'ja_summoner', 'jb_cleric', 'jb_alchemist'],
  gondo: ['jb_engineer', 'ja_artificer', 'rb_dwarf', 'jw_forgemaster', 'ra_runesmith', 'rw_runelord', 'ja_machinist', 'jb_warrior', 'jb_thief'],
};
// The set c follows, by who they are: a companion by their story (or their own id), and the same person wherever else
// they fight (a house team's Brain is 'hc_brain').
export const followsOf = (c) => (c && (FOLLOWS[c.story] || FOLLOWS[String(c.id || '').replace(/^(hc|fs)_/, '')])) || null;

// People of the world whose own old classes say more than one line of the tree can hold, with a road written out for
// them (the same people wherever they fight): Blue Rose, the Four Imperial Knights, Rigrit and the rest of the houses'.
export const ROADS = {
  lakyus: ['jb_cleric', 'jb_swordsman', 'jb_knight', 'ja_paladin', 'rb_human', 'jw_crusader', 'ra_champion', 'rw_hero'],
  gagaran: ['jb_warrior', 'ja_berserker', 'rb_human', 'jw_wrathbringer', 'ra_champion', 'rw_hero', 'ja_weapon_master', 'jb_swordsman'],
  tia: ['jb_thief', 'ja_ninja', 'rb_human', 'jw_shinobi', 'ra_survivor', 'rw_immortal', 'ja_assassin', 'jb_swordsman'],
  tina: ['jb_thief', 'ja_ninja', 'rb_human', 'jw_shinobi', 'ra_survivor', 'rw_immortal', 'ja_assassin', 'jb_swordsman'],
  evileye: ['rb_vampire', 'jb_arcane', 'ja_elemental', 'jw_archmage', 'ra_blood_mage', 'rw_crimson', 'ja_chronomancer', 'jb_black'],
  rigrit: ['jb_black', 'ja_necromancer', 'jw_deathlord', 'rb_human', 'jb_arcane', 'ra_gifted', 'rw_demigod', 'jb_druid'],
  azuth: ['jb_ranger', 'ja_gunner', 'rb_human', 'jw_gunslinger', 'ra_survivor', 'rw_immortal', 'jb_engineer', 'jb_swordsman'],
  luisenberg: ['jb_swordsman', 'rb_human', 'jb_knight', 'ja_defender', 'jw_aegis', 'ra_champion', 'rw_hero', 'jb_warrior'],
};
export const roadFor = (c) => ROADS[String(c?.id || '').replace(/^(hc|fs)_/, '')] || null;
