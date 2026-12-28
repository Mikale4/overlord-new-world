# Class and race overhaul: the plan (LIVE)

What the owner has settled in conversation. The owner said to start building ("You may begin on all work."). It was built behind a switch
(js/data/overhaul.js), which is on now.
Rows marked (draft) were heard or suggested. Rows marked (review) came out of the full review of the plan: gaps and clashes found, and how they are
filled. They are my picks unless the owner says otherwise.

## Rules
- **Character creation offers every race, 37 of them** (owner: "bring all of the races back to charactrer creation. ive changed my mind on ridding them from
  it"; before that, only the first fifteen below). Fifteen have a line of three ways in the tree: Human, Elf, Dark Elf, Dwarf, Goblin, Werewolf, Dragonkin (the
  new name for Dragonoid), Slime, Vampire, Skeleton, Zombie, Ghost, Angel, Fallen Angel, Automaton. (review) The other 22 keep the lines they always had:
  a short one that is in the blood and needs no mentor, with two more classes beside it for the right job (an Orc Raider), each of 5 levels; the lizardman and
  the magical beast their one longer road; the Half-Elf none, so a job from the start. In the 16 base classes they choose from the class's own three (a
  Half-Elf from an Elf's). (review) A body with no hands (Frost Dragon, Magical Beast) cannot take the Alchemist, the Gunner, the Sharpshooter, the Arcane
  Archer or the Dancer, nor what they lead to: half or more of what those teach needs hands (`handsBar` in js/rpg/character.js).
- **Always three to choose from** (owner: "skills/passives should still have 3 options"): when one of the three is known already from another class, or
  cannot be done with no hands, a spare stands in (js/data/kits/spare.js, `slotThree`).
- **A new character picks no class** at creation. Mentors around the world teach every base class and advancement, and each
  mentor *is* the class they teach (a Goblin Hexer teaches Hexer).
- **Three tiers:** base class (15 levels), advancement (10), true awakening (5). The level cap stays 100.
- **Every class teaches at every other level** (owner: "Every single class in the game should have something to learn at every other level"): a base
  at 1 to 15, an advancement at 1, 3, 5, 7 and 9, an awakening at 1, 3 and 5 (`SLOTS_AT` in js/data/tree.js); the old race classes too
  (js/data/oldraces.js).
- **Every race has its own choices in all 16 base classes** (owner: "different races have different skills and passives on classes, on generic
  classes"; "skills/passives should still have 3 options"): at levels 1, 3, one later passive (9; Knight 7, Arcane Mage 11) and 15, one of the three is the
  race's own. Still three to choose from. (review) Which of the three gives way changes with the race and class; the Thief's and Swordsman's second blade and
  the Cleric's Raise Dead never do, and a Cleric always has a healing art and a blow at level 1. A skill already chosen is kept; a change of race turns the
  old race's own into the new one's. Advancements and awakenings are the same for every race (js/data/racekits.js).
  36 races have lines written for them (js/data/kits/race/); a Half-Elf learns the Elf's, a Hobgoblin the Goblin's, Hamsuke the Magical Beast's. A Frost
  Dragon and a Magical Beast have none as an Alchemist, which a body with no hands cannot be (`NO_KIT`).
- **Races with no hands have their own form of every class skill** (owner: "different races have different skills and passives on classes, on generic
  classes"; "Your wording is just very strange for races who can't equip weapons"): Hamsuke, magical beasts, dragons and beasts in your service. Claws, teeth and
  tail for the weapon, hide for the armour, bulk for the shield; no card of theirs speaks of a weapon (js/data/paws.js). Knight stays among Hamsuke's
  classes (owner: "That's fine").
- **No skill repeats another** (owner: "There has to be something alongside with them. Something extra every time"): two skills never have the same
  effects with other numbers, evasion and critical-hit passives stay in the few classes they suit, and six in ten of a class's skills are its own at
  least (tests/every_level.test.mjs).
- **Jobs:** learn and max as many base classes as you like. Advancements come from ONE base only; all three of that base's can
  be maxed. ONE true awakening. A full line is 50 levels.
- **Race classes:** one line only. The race's base (maxed), then ONE advancement, then its own awakening: 30 levels.
- **Bodies:** every racial advancement and awakening has its own model, for all 15 races. Jobs do not change the body.
- **Names:** advancements and awakenings have a male and a female name where it makes sense (listed below). Names must be ones an average player understands at a glance, and an awakening should not repeat the
  advancement's word.
- **Guests have their own classes and their race's; Frieren, Trap Trick and Rudeus have generic ones as well, Rimuru none** (Frieren, Trap Trick, Rudeus, Rimuru: see "Guests and story companions"). "Vampire Hunter" is kept free for a future
  guest of the owner's.
- Existing saves must keep working; existing player characters keep their levels and choose them all again (see below).

## Jobs (16 bases)
| Base | Advancements > true awakenings |
|---|---|
| Martial Artist | Monk > Enlightened One; Brawler > Pit King/Queen; Grappler > Titan |
| Ranger | Gunner > Gunslinger; Beast Tamer (whip) > Beast King/Queen; Sharpshooter > Skypiercer |
| Knight | Paladin > Crusader; Dark Knight > Executioner; Defender > Aegis |
| Warrior | Berserker > Wrathbringer; Warlord > Conqueror; Weapon Master > Thousand Arms |
| Swordsman | Samurai > Sword Saint; Duelist > Maestro; Blade Dancer > Tempest |
| Lancer | Dragoon > Dragon Rider; Halberdier > Sentinel; Javelineer > Thunderspear |
| Thief | Assassin > Nightblade; Ninja > Shinobi Lord/Lady; Phantom Thief > King/Queen of Thieves |
| Arcane Mage | Elemental Mage > Archmage; Chronomancer > Lord/Lady of Time; Illusionist > Dreamweaver |
| Black Mage | Necromancer > Deathlord; Warlock > Archfiend; Voidcaller > Oblivion |
| Red Mage | Magic Swordsman > Runeblade; Sage > Archsage; Arcane Archer > Astral Shot |
| Cleric | Priest > Saint; Spiritualist > Spirit Sage; Exorcist > Inquisitor |
| Druid (Wisdom) | Shaman > Spiritwalker; Summoner (now Wisdom) > Worldcaller; Shapeshifter > Apex |
| Seer | Prophet > Oracle; Stargazer > Star Magician; Fortune Teller > Fateweaver |
| Bard (songs let an ally act again) | Dancer > Prima Ballerina/Principal Dancer; Minstrel > Virtuoso; War Drummer > Battle Herald |
| Alchemist | Apothecary > Brewmaster; Transmuter > Worldshaper; Philosopher > Grand Alchemist |
| Engineer | Machinist > Siege Master; Artificer > Forgemaster; Golemsmith > Colossus |

Fighter and Sword Master have no place of their own; their sword skills go to Swordsman. Philosopher works toward the
Philosopher's Stone (gold, money-scaling skills); the Grand Alchemist makes it and can raise a friend once a battle.
Golemsmith borrows the piloted-suit idea; Rudeus's own suits stay exactly as they are.

## Races
| Race | Advancements > true awakenings |
|---|---|
| Human | Champion (stronger as the fight worsens) > Hero; Gifted (stronger Born Talent) > Demigod (a second one); Survivor (adapts to what hits it) > Immortal |
| Elf | Wood Elf (archer) > Forest King/Queen; High Elf (mage) > Ancient Elf; Grove Keeper (healer) > World Tree Guardian |
| Dark Elf | Shadow Elf (assassin) > Night Lord/Lady; Wildheart (beasts) > Primal Lord/Lady; Thorn Mage (roots) > Wrath of the Forest |
| Dwarf | Stone Guard (wall) > Mountain King/Queen; Runesmith (runes on the party's gear) > Runelord/Runelady; Forge Warrior (burning hammers) > Living Volcano |
| Goblin | Hobgoblin (tough front) > Goblin King/Queen; Goblin Cutthroat (knife and bow) > Redcap; Goblin Hexer (curses) > Witch Doctor |
| Werewolf | Alpha (fury) > Wolf King/Queen; Moon Hunter (hunts one target; the vampires' rival) > Nightfang; Wolf Priest (healer) > Lunar Avatar |
| Dragonkin | Wyrmling (a dragon for a few turns) > True Dragon (at will, no limit, outside battle too); Dragon Fist (bare hands) > Dragon Emperor/Empress; Dragon Sage (magic) > Elder Wyrm |
| Slime | Predatory Slime (tank) > Devourer; Doppelganger (copies someone) > Faceless (a perfect copy; of a boss only looks and one skill); Acid Ooze (ranged acid) > Living Flood |
| Vampire | Blood Knight > True Vampire; Blood Mage > Crimson Lord/Lady; Night Stalker (the werewolves' rival) > Nosferatu. All three awakenings walk in the sun. True Immortality is the True Vampire's last level (review) |
| Skeleton | Skeleton Warrior > Death Knight; Skeleton Archer > Soul Hunter; Elder Lich > Overlord |
| Zombie | Ghoul (fast; paralysing stench) > Brain Eater; Grave Brute > Abomination; Plague Priest > Pestilence |
| Ghost | Wraith > Grim Reaper; Poltergeist > Nightmare; Phantom Mage > Specter |
| Angel | Angel Knight > Heaven's Blade; Archangel (ranged holy light) > Seraph; Guardian Angel (healer) > Heaven's Grace. No summoning |
| Fallen Angel | Fallen Archangel (commands the fallen host) > Lord/Lady of the Fall; Knight of Ruin (spends HP) > Harbinger; Apostate (heals by draining) > Morningstar |
| Automaton | War Automaton > Juggernaut; Gunner Frame > Walking Arsenal; Mage Frame > Arcane Core (extra turns cost MP, not HP) |

- **Wyrmling elements:** picked on becoming one, kept as a True Dragon: Fire, Frost, Lightning, Venom, Holy or Shadow. Skills,
  passives, growth and looks differ by element. No earth dragon (the game has no earth damage).
- **Moon Hunter and Night Stalker** mirror each other: far more damage to the other's kind, and wounds that stop a vampire
  feeding or a werewolf's flesh closing. Only those two classes carry the feud.
- **Wings of Ruin** (Fallen Angel) is recounted so that a full three-class line still opens a battle with six angels.
- Races taken out of creation can come back as a stage of another race (Doppelganger, Death Knight, Brain Eater).

## Weapons: what each one's damage uses
| Stat | Weapons |
|---|---|
| Strength | Shortsword (Strength only), longsword, greatsword, halberd, battle axe, greataxe, spear, club |
| Half Strength, half Dexterity | Katana, hand axe |
| Half Strength, half Wisdom | Mace |
| Dexterity | Dagger, whip, knuckles, hand wraps (Dexterity only), bows, guns, kunai, shuriken |
| Half Intelligence, half Wisdom | Staff, wand |
| Intelligence | The Alchemist's thrown brews |
| Charisma | Instruments |

**Staves, wands and scepters work up close or at range.** They count as both, and the damage is magic either way, never blunt:
holy for a scepter; arcane, or the weapon's own element (Winter's Breath: cold), for a staff or wand. (draft) A staff takes two
hands and reaches 6 cells; a wand or scepter takes one hand and reaches 4. The Monk's Flurry of Blows and Rising Dragon keep
working with a staff.

**Hand axes are thrown:** ranged weapons, still slashing, half Strength and half Dexterity. They reach 3 cells, and they still
count as a melee weapon up close, so a Warrior's melee skills keep working with them.

**Kunai count as both too:** a melee weapon up close, thrown up to 4 cells, still Dexterity. Shuriken are only thrown.

**Every instrument works up close or at range, and does sound damage either way** (today 12 of the 19 are swung for blunt
damage, and the other 7 are ranged).

**Eight new kinds**, each with the full range from common to three Legendaries and one World weapon:
| Weapon | Damage uses | Kind | For |
|---|---|---|---|
| Scepter (up close or ranged) | Wisdom | Holy | Cleric and Druid lines |
| Rapier | Dexterity | Piercing | Duelist |
| Scythe (melee, reach 2 like a halberd) | Half Strength, half Intelligence | Slashing | Grim Reaper, Black Mage |
| Javelin (thrown, and melee up close, like a hand axe) | Half Strength, half Dexterity | Piercing | Javelineer |
| Warhammer | Strength | Blunt | Engineer, Forge Warrior |
| Crystal Orb | Half Intelligence, half Wisdom | Arcane | Seer |
| Grimoire | Intelligence | Arcane | All the mages |
| War Fans | Half Dexterity, half Charisma | Slashing | Dancer |

(draft) Rapier, warhammer and war fans strike up close; the crystal orb and grimoire are ranged.

(draft) A Grappler's throws and slams use Strength; punches stay on Dexterity.

## Armour
| Kind | Jobs | Strong / weak against | Mastery (a full suit of your job's own kind) |
|---|---|---|---|
| Heavy | Knight, Lancer; also the Samurai and Warlord advancements | Piercing / blunt | More Defence |
| Medium | Warrior, Swordsman, Ranger, Red Mage, Cleric, Engineer | Slashing / piercing | More HP |
| Light | Thief, Bard, Druid, Alchemist | Blunt / slashing | More dodging and critical hits |
| Cloth | Arcane Mage, Black Mage, Seer, Martial Artist | Magic / nothing, but low Defence | More MP and stronger spells; for a Martial Artist, faster and harder bare-handed blows (they have no spells) |

- **Main job:** the armour you are trained in comes from the base you took your advancement in (before that, from your highest base).
  Heavier than that still costs accuracy, evasion and spellcasting, as today. Weapons stay open: every base learned teaches its own.
- **Sets:** each of the 16 jobs gets a matching set of its own look, with a bonus for two pieces and a bigger one for all of it.
  (review) The Samurai and the Warlord wear heavy armour while their base wears medium, so they get a heavy set each: 18 sets.
- (review) **Armour has to grow to level 100.** Today's best light body armour is level 23, cloth 40, medium 45, heavy 70, while weapons run to
  85 and 90. So every set comes in five grades (levels 10, 30, 50, 70 and 90), one look growing richer.
- (review) **Before any job** a character is trained in light armour and cloth.

## What each body wears
- Everyone keeps the full bonus of everything worn; only what is seen changes. Most bodies show it all.
- Huge or odd bodies (Devourer, Abomination, Living Volcano, Juggernaut and the like) show weapon, helmet and cloak.
- Ghosts wear no boots (no feet), as today; the rest is drawn solid on the see-through body.
- In dragon form the gear is put away but lends its strength: the weapon to the claws and breath, the armour to the scales.

## Weapons each job teaches
| Job | Weapons |
|---|---|
| Martial Artist | Knuckles, hand wraps, staff |
| Swordsman | Shortsword, longsword, greatsword, katana, rapier |
| Warrior | Hand axe, battle axe, greataxe, greatsword, club, warhammer |
| Knight | Longsword, greatsword, mace, spear; shields |
| Lancer | Spear, halberd, javelin |
| Ranger | Short bow, longbow, whip; every gun (pistol, revolver, musket, rifle, shotgun, repeater, assault rifle, hand cannon) |
| Thief | Dagger, shortsword, kunai, shuriken |
| Red Mage | Rapier, longsword, longbow, wand |
| Arcane Mage | Staff, wand, grimoire |
| Black Mage | Scythe, staff, grimoire |
| Seer | Crystal orb, wand, grimoire |
| Cleric | Scepter, mace, staff |
| Druid | Staff, scepter, club |
| Bard | Instruments, war fans |
| Alchemist | Thrown brews, dagger, wand |
| Engineer | Warhammer; every gun |

### Weapons each racial advancement teaches (review: this was missing)
The race's base teaches only simple weapons: dagger, shortsword, club, staff. Without this table a Skeleton Archer had no bow.
| Race | First | Second | Third |
|---|---|---|---|
| Human | Champion: longsword, greatsword, spear | Gifted: rapier, wand | Survivor: hand axe, club |
| Elf | Wood Elf: longbow, short bow | High Elf: staff, grimoire | Grove Keeper: staff, scepter |
| Dark Elf | Shadow Elf: dagger, short bow | Wildheart: whip, spear | Thorn Mage: staff, whip |
| Dwarf | Stone Guard: mace, shields | Runesmith: battle axe, warhammer | Forge Warrior: warhammer |
| Goblin | Hobgoblin: longsword, club, shields | Cutthroat: dagger, short bow | Hexer: staff, wand |
| Werewolf | Alpha: knuckles | Moon Hunter: knuckles, hand axe | Wolf Priest: staff, mace |
| Dragonkin | Wyrmling: spear, halberd | Dragon Fist: knuckles, hand wraps | Dragon Sage: staff, grimoire |
| Slime | Predatory Slime: club, shields | Doppelganger: dagger, and whatever the one it copies holds | Acid Ooze: wand |
| Vampire | Blood Knight: longsword, greatsword | Blood Mage: wand, grimoire | Night Stalker: dagger, rapier |
| Skeleton | Skeleton Warrior: longsword, greatsword, shields | Skeleton Archer: longbow, short bow | Elder Lich: staff, grimoire |
| Zombie | Ghoul: knuckles | Grave Brute: club, greataxe | Plague Priest: staff, scythe |
| Ghost | Wraith: scythe | Poltergeist: kunai, shuriken | Phantom Mage: wand, grimoire |
| Angel | Angel Knight: longsword, spear, shields | Archangel: scepter, longbow | Guardian Angel: scepter, staff |
| Fallen Angel | Fallen Archangel: greatsword, scepter | Knight of Ruin: greatsword, scythe | Apostate: mace, scepter |
| Automaton | War Automaton: greataxe, warhammer | Gunner Frame: every gun | Mage Frame: staff, wand |

### A weapon in the wrong hands (the owner agreed)
Three jobs teach a weapon that uses a stat they do not grow. The fix is Rimuru's rule again, while that job is the main job:
| Job | Weapon | Uses in their hands |
|---|---|---|
| Red Mage | Rapier, longsword, longbow | Intelligence |
| Martial Artist | Staff | Dexterity, like their fists |
| Thief | Shortsword | Dexterity |

- (review) **A Bard's gear.** Today one Bard level strips off everything that is not a Bard's. With many base jobs open to all, that rule holds only
  while Bard is the main job, and war fans count as a Bard's gear.

## Men and women
**Fully different, like two different classes:** a man and a woman of the same class have their own skills, passives and growth.
(draft) The base classes (16 jobs, 15 races) are shared and the split starts at the advancement: 186 classes, two kits each.
(review) The Draught of the Other Self changes someone's sex: their advancement and awakening kits change over with it, at the same levels.
(review) With three options each time, the plan needs several thousand options in all. The game has 1,993 skills today, and a large part of the kits is put
together from those that already exist and work.

### Names by sex
Male / female where it sounds natural; every other name is shared.
- **Jobs:** Swordsman / Swordswoman, Magic Swordsman / Magic Swordswoman, Priest / Priestess, Prophet / Prophetess, Warlock /
  Witch, Titan / Titaness, Pit King / Queen, Beast King / Queen, King / Queen of Thieves, Shinobi Lord / Lady, Lord / Lady of
  Time, Principal Dancer / Prima Ballerina.
- **Races:** Hero / Heroine, Demigod / Demigoddess, Forest King / Queen, Night Lord / Lady, Primal Lord / Lady, Mountain King /
  Queen, Runelord / Runelady, Goblin King / Queen, Wolf King / Queen, Wolf Priest / Priestess, Dragon Emperor / Empress, Crimson
  Lord / Lady, Plague Priest / Priestess, Angel Knight / Valkyrie, Lord / Lady of the Fall.

## How a new character starts
**(The owner, later: "On character creation, players should be able to pick a base class from the start and add more starting weapon types. Also, players
should only need 10 trust in order for a mentor to teach them a class.")** Level 1 is in one of the sixteen base classes, chosen on the creation screen with its
first skill and any kind of weapon it can use, or, with "No class yet", in the race's own base class with one of six plain weapons. The class begun with
needs no mentor (and counts as learned from nobody: `c.begun`); the race's own class stays open from the next level on.
Every level after goes into the race, into that class or into a job a mentor has taught.
- **Unspent levels stack, as today.** A level waits, and the screen says so, until the player puts it into a class. Nothing is chosen
  for them: whoever never finds a mentor stays with the base classes they have, and their levels wait for the mentor they find.

- (review) **Any race can learn any job.** That is so today for all 15 but for the Spiritualist (humans and angels only), and the Spiritualist
  is now one of the Cleric's three. No numbers to meet (karma, attributes) either: the mentor's opinion of you takes their place.
- **Every skill and passive is chosen, never rolled (the owner's rule), and still from three options.** Each time a class teaches something, the player
  sees three and takes one. The Die of Renewal and the Seal of Choice have no use any more: they leave the Magicians' Guild and are bought back.
- **People you create or hire** can learn every class you have been taught yourself (the owner agreed). Story companions and guests know their own
  classes from the start and need no mentor.
  - (review) Their own race's line needs no mentor of yours: no mentor would ever teach you another race's.
  - (review) A member you make can begin in any job you have been taught, or with "No job yet".
  - (review) Anyone who joins with levels already taken can have every class of theirs chosen again, once, free, from the character sheet.
- **What the creation screen asks (built):** name and sex, the race (all of them as pictures, with what each can become),
  the class, its first skill (one of three) and a weapon, attributes, looks, origin. (review) With a class: what it wears, and any kind of weapon it
  teaches or everyone can use, the plainest of its kind (a Bard only a Bard's; data/kits.js `startingArms`). With none yet: a dagger, a shortsword,
  a club, a staff, a shortbow or javelins (the owner: "there should be ranged starter weapons as well"; a class may begin with these too, and whoever does is
  trained in it for good), with a padded coat (a plain robe with the staff). The word on every screen is **race**, never "people" (the owner).
- (review) **Codexes.** What a mentor taught you stays taught: the Codex of Unmaking gives the levels back to spend again on any class you have been
  taught. The Codex of Rebirth offers every race; one of the fifteen's lines needs its own mentor.
- (review) **The Fall.** An angel who falls keeps its levels: Angel Knight to Knight of Ruin, Archangel to Fallen Archangel, Guardian Angel to Apostate,
  and their awakenings the same way.

## Mentors
**Each stands where such a person would naturally be** (the owner's rule), and is a model of the class. All are this game's own people.
Base jobs (draft, shown to the owner):
| Job | Who | Where |
|---|---|---|
| Warrior | A retired sellsword | The Proving Ground, outside E-Rantel |
| Knight | A garrison captain | E-Rantel's barracks |
| Thief | A quiet regular | The den in E-Rantel's poor quarter |
| Cleric | A temple elder | E-Rantel's temple |
| Arcane Mage | A guild tutor | E-Rantel's Magic Guild |
| Bard | A resident player | E-Rantel's better inn |
| Ranger | An old hunter | The forest's edge by Carne Village |
| Druid | A hermit | Deep in the Great Forest of Tob |
| Seer | A travelling seer with a wagon | The Roadside Waystation |
| Martial Artist | A mountain hermit | The Azerlisia Foothills |
| Black Mage | An outcast | By the Sunken Crypt, on the Katze Plains |
| Swordsman | A sword teacher | A training yard in E-Rantel (review: was Re-Estize, which is razed on day 252, and base mentors cannot be lost) |
| Alchemist | **Lizzie Bareare** | Her shop in E-Rantel; Carne Village from day 9 |
| Red Mage | An academy instructor | The Imperial Magic Academy, Arwintar |
| Lancer | An imperial veteran | The Imperial Armoury, Arwintar |
| Engineer | A dwarf inventor | The smiths' row, Feo Jera |

(review) Only three base jobs need a long journey (Red Mage and Lancer 7 days, Engineer 9). Six can be reached without entering a town, by a race
the guards would hunt: Warrior, Ranger, Druid, Seer, Martial Artist, Black Mage. The rest need a disguise or a good name.

Races (draft, shown to the owner): the race's base needs no mentor (a character starts with it). Each advancement has one, 45 in all,
living among or near their own kind; once one has taught you, the other two of your race will not. (new) = a small spot to build.
| Race | First | Second | Third |
|---|---|---|---|
| Human | Champion: Imperial Arena, Arwintar | Gifted: Holy City of the Slane Theocracy | Survivor: Hollin Hamlet |
| Elf | Wood Elf: Great Forest of Tob | High Elf: the arcanists' house, Council City | Grove Keeper: an ancient tree by the Great Lake (new) |
| Dark Elf | Shadow Elf: a dark ravine in the Great Forest (new) | Wildheart: near the Wise King's Hollow | Thorn Mage: a bramble hollow in the Great Forest (new) |
| Dwarf | Stone Guard: the bridge garrison, Feo Jera | Runesmith: **Gondo Firebeard**, Feo Jera | Forge Warrior: a forge over the lava, Feo Jera (new); home in Feo Berkana after day 179 |
| Goblin | Hobgoblin: Goblin Camp | Cutthroat: a hideout on the forest trail (new) | Hexer: Goblin Camp |
| Werewolf | Alpha: a pack's den in the Great Forest (new) | Moon Hunter: edge of the Katze Plains | Wolf Priest: standing stones in the Great Forest (new) |
| Dragonkin | Wyrmling: a peak in the Azerlisia Foothills (new) | Dragon Fist: **Sebas Tian**, Re-Estize | Dragon Sage: **Tsaindorcus Vaision**, Council City |
| Slime | Predatory Slime: the marsh by the Great Lake | Doppelganger: Re-Estize, posing as a townsperson | Acid Ooze: Old Iron Mine |
| Vampire | Blood Knight: Katze Plains | Blood Mage: **Evileye**, Re-Estize | Night Stalker: E-Rantel, only at night |
| Skeleton | Skeleton Warrior: Katze Plains | Skeleton Archer: Katze Plains | Elder Lich: Sunken Crypt |
| Zombie | Ghoul: E-Rantel's cemetery | Grave Brute: Katze Plains | Plague Priest: Sunken Crypt |
| Ghost | Wraith: Katze Plains | Poltergeist: a haunted house in E-Rantel | Phantom Mage: the Magic Academy, Arwintar, at night |
| Angel | Angel Knight: Elmsport, Roble Holy Kingdom | Archangel: a peak in the Azerlisia Foothills (new) | Guardian Angel: Carne Village |
| Fallen Angel | Fallen Archangel: a ruined chapel (new) | Knight of Ruin: an old battlefield, Katze Plains | Apostate: hiding among the pilgrims at E-Rantel's temple |
| Automaton | War Automaton: Feo Jera | Gunner Frame: Old Iron Mine | Mage Frame: the Magic Academy, Arwintar |

Job advancements (draft, shown to the owner; those in **bold** are story characters, see below; (new) = to build):
| Base | Mentors |
|---|---|
| Martial Artist | **Monk**; Brawler: a fist fighter's back-alley pit, E-Rantel's poor quarter (new); Grappler: a dock worker who wrestles, Elmsport |
| Ranger | Gunner: a dwarf gunsmith's firing range, Feo Jera; Beast Tamer: a camp full of beasts at the edge of the Great Forest (new); Sharpshooter: **Neia Baraja**, Holy Kingdom |
| Knight | **Paladin**; Dark Knight: a disgraced knight's ruined watchtower by the Katze Plains (new); Defender: the veteran who holds E-Rantel's gate |
| Warrior | **Berserker**; **Warlord**; Weapon Master: a champion gladiator, the Imperial Arena, Arwintar |
| Swordsman | **Samurai**; Duelist: a fencing teacher to nobles, Re-Estize; Blade Dancer: a travelling sword dancer, Council City |
| Lancer | Dragoon: a high ledge, Azerlisia Foothills (new); Halberdier: a palace guard, Arwintar; Javelineer: a lizardman spear-fisher, Razor Tail Village |
| Thief | **Ninja**; Assassin: a retired killer who keeps a quiet shop, Re-Estize; Phantom Thief: living as a noble, Arwintar |
| Arcane Mage | **Elemental Mage**; Chronomancer: a tower where time runs wrong, western grassland (new); Illusionist: a house you cannot always find, off the E-Rantel road (new) |
| Black Mage | **Necromancer**; Warlock/Witch: a hut deep in the Great Forest (new); Voidcaller: a black crater, Katze Plains (new) |
| Red Mage | Magic Swordsman: the arcanists' yard, Council City; Sage: the library of the Magic Academy, Arwintar; Arcane Archer: an elf's lookout in the treetops, Great Forest (new) |
| Cleric | Priest(ess): the Temple of the Four, Re-Estize; Spiritualist: a shrine to the dead of the raid, Hollin Hamlet (new); Exorcist: the harbour chapel, Elmsport |
| Druid | **Shaman**; Summoner: a hidden spring in the Great Forest (new); Shapeshifter: a den in the Great Forest, first met as an animal (new) |
| Seer | Prophet(ess): a hermit's cave above Elmsport (new); Stargazer: an observatory on a peak, Azerlisia Foothills (new); Fortune Teller: a tent in the market, Arwintar |
| Bard | Dancer: a small theatre, Arwintar (new); Minstrel: the Rock Dragon's Tail inn, Re-Estize; War Drummer: the lizardmen's war drums, Small Fang Village |
| Alchemist | **Apothecary**; Transmuter: a workshop in Council City; Philosopher: a rich scholar's house, inner E-Rantel |
| Engineer | Machinist: the siege yard, Arwintar (new); Artificer: a workshop in Council City; Golemsmith: a hall of half-built golems, Feo Jera (new) |

### Rules for every mentor (the owner's)
- **Hints.** People in the world drop hints about mentors. Once you have heard of one or met them, they are marked on your map.
- **Their own ground.** Each mentor gets a small area of their own to live and train in, built for them, so nothing is set down on top
  of something else. The places in the tables above say which part of the world that area is in. In a city it is a yard, hall or room.
- **Story characters can be mentors** where the class fits them (draft below, shown to the owner).

- **No separate awakening mentors.** One mentor teaches the whole line, but the awakening does not open by itself: once the advancement is
  maxed, you go back to the mentor who taught it and talk about the true awakening (the owner's rule). So a mentor who dies before then takes
  the awakening too.
- **Quests, as in DFO, and then the mentor's own test (the owner's rule).** Every mentor, base job and advancement, race ones too, has a
  quest line; when all of it is done, the last step is the mentor's test. Pass it and they teach you.
  **No quest may have you wait about for hours** (the owner: "i hate that. replace them with something else"). Built in their place: `find` (things to
  look at in a place), `follow` (something that goes on ahead) and `ask` (a question for people there); `js/game/signs.js`, `js/render/leads.js`.
  | Step | When | Quest line (lengths are a draft) | Ends with |
  |---|---|---|---|
  | Base job | trust 10 | one or two short quests that show what the job is | the mentor's test, made easy: you are new |
  | Advancement | base maxed (15) and trust 10 | about three quests | the mentor's test in full |
  | True awakening | advancement maxed (10), back to the same mentor | one long quest about the mentor's own story | a fight with the mentor, one-on-one, always (#456) |
- **Not every mentor wants a duel (the owner's rule).** Some test another trait of yours, or set a mini game. The tests (approved; every one must play well on a phone):
  | Test | What you do | Mentors |
  |---|---|---|
  | Duel | fight them, one against one | Martial Artist, Red Mage, Swordsman, Samurai, Warrior, Monk, Brawler, Grappler, Berserker, Weapon Master, Duelist, Magic Swordsman, Champion, Wyrmling, Blood Knight, Hobgoblin, Skeleton Warrior, Knight of Ruin |
  | Marksmanship | hit moving targets, far off, against the clock | Ranger, Gunner, Sharpshooter, Javelineer, Dragoon, Arcane Archer, Wood Elf, Acid Ooze, Skeleton Archer, Poltergeist, Archangel, Gunner Frame |
  | Stealth | get past them unseen, or take something off them | Thief, Ninja, Assassin, Phantom Thief, Shapeshifter, Shadow Elf, Goblin Cutthroat, Moon Hunter, Night Stalker, Ghoul, Wraith |
  | Rhythm | play, dance or drum in time | Bard, Minstrel, Dancer, War Drummer, Blade Dancer |
  | Keep them alive | save the wounded while the danger goes on | Cleric, Priest, Apothecary, Grove Keeper, Wolf Priest, Guardian Angel |
  | Hold the line | let nothing past you for a set time | Knight, Defender, Lancer, Halberdier, Survivor, Stone Guard, Thorn Mage, Predatory Slime, Grave Brute, Angel Knight, War Automaton |
  | Command | lead soldiers or a pack to a win without fighting yourself | Warlord, Necromancer, Alpha, Fallen Archangel |
  | Making | brew, forge or build it right from clues | Alchemist, Engineer, Machinist, Transmuter, Artificer, Golemsmith, Runesmith, Forge Warrior, Goblin Hexer, Plague Priest |
  | Riddles of magic | break a spell puzzle, or find the real one among copies | Arcane Mage, Elemental Mage, Sage, Illusionist, Chronomancer, Stargazer, Gifted, High Elf, Dragon Sage, Blood Mage, Elder Lich, Phantom Mage, Mage Frame |
  | Reading people | tell who is lying, or read a fortune rightly | Seer, Prophet, Fortune Teller, Exorcist, Doppelganger |
  | Trade | turn a small purse into a big one in a day | Philosopher |
  | Calm the beast | win a wild creature or a restless spirit over without hurting it | Druid, Beast Tamer, Summoner, Shaman, Spiritualist, Wildheart |
  | Temptation | a hard choice, with no right answer told to you | Paladin, Dark Knight, Black Mage, Warlock, Voidcaller, Dragon Fist (Sebas), Apostate |
  (review) More than 50 of the 109 mentors had no test; now each has exactly one. **For a true awakening these tests are not used (#456):** the owner: "All true awakening last tests are ... a one-on-one with the ... mentor". So it is a duel with every one of them, and the Poltergeist's stairs (#398) are gone.
- **You can lose and still be accepted (the owner's rule).** Each test has a mark to reach, and it need not be a win. A duel: last long enough,
  or take enough of the mentor's health. Other tests: a score. Below the mark, try again at once, as often as you like (the owner: "yes, let every mentor let you try again right away", #399; it was the next day).
- Duels are one against one, practice bouts (nobody dies or is injured), with the mentor at your level using the class's own skills.
- So 109 mentors in all: 16 for base jobs, 48 for job advancements, 45 for racial advancements.
- The 16 base job mentors cannot be lost; only advancement mentors can.

### Story characters as mentors (draft)
| Who | Teaches | Where | Today in the game |
|---|---|---|---|
| Brain Unglaus | Samurai | the hill above the Hillside Cave to day 11; Gazef's house in Re-Estize from day 14; your guild or lair once he has joined you | built (`sim/mentorhomes.js`): broken after the cave, until three errands or the night of the demons (day 58) mend him |
| Gazef Stronoff | Warlord | Re-Estize | lives there |
| Gagaran | Berserker | Re-Estize | already has Berserker levels |
| Tia and Tina | Ninja | Re-Estize | already have Ninja levels |
| Evileye | Blood Mage (Vampire) | Re-Estize | already a vampire Blood Magus |
| Remedios Custodio | Paladin | the Paladin Order's house, Elmsport (new), but for the war | built: a yard of her own at the Order's house; with the army in the north while the war lasts, and changed by it after |
| Neia Baraja | Sharpshooter | the same house, but for the war | built: the range at the Order's house; gone with the war, and in the north for good once the Sorcerer King has fallen there |
| Fluder Paradyne | Elemental Mage | Arwintar | in his study by the Imperial Palace (new); at the Emperor's court when you have an audience |
| Lizzie Bareare | Alchemist (base) | her shop, E-Rantel; Carne from day 9 | lives there |
| Nfirea Bareare | Apothecary | E-Rantel; Carne from day 9 | lives there |
| Zenberu Gugu | Monk | Dragon Tusk Village | already has Monk levels |
| Crusch Lulu | Shaman | Red Eye Village | lives there |
| Gondo Firebeard | Runesmith (Dwarf) | Feo Jera | lives there |
| Sebas Tian | Dragon Fist (Dragonkin) | a rented house in the noble quarter of Re-Estize, days 12 to 57; the Ninth Floor of the Tomb after | built; in the city nothing he says gives the Tomb away; on the Ninth Floor he teaches only when he is not on duty at a door or a meeting; never in dragon form |
| Rigrit Bers Caurau | Necromancer | edge of the Katze Plains | only fights in the arena today: needs a place |
| Tsaindorcus Vaision | Dragon Sage (Dragonkin) | Council City | only a foe today: needs a place |

**Two guests teach as well (the owner: "freiren should be a mentor for an appropriate class. so should rudeus.").** Each teaches one class, and its
true awakening, as every mentor does. They are a second teacher of a class that has one already: either will do, and what one has taught, the other
goes on from. A line is lost only when all of its teachers are.
| Who | Teaches | Beside | Why | Test |
|---|---|---|---|---|
| Frieren | Elemental Mage (Archmage) | Fluder Paradyne | the very road she took herself; and the line is not lost when Fluder goes | marks: she blows bubbles, you hit them (the last test: a fight with her) |
| Rudeus Greyrat | Sage (Archsage) | Osric Blum | he heals with one hand and throws stones with the other; he has taught before | heal: keep them alive |

- **Where:** wherever they are. On the road (your map follows them once you have heard of them), in your party, at your guild or your lair: "About what
  you could teach me…" is the first thing in their conversation. Trust, errands and test are those of every mentor.
- **Quick lessons (the owner's rule), in an online world only:** a guest goes with one player at a time. While they are with another player (party, guild
  or lair), the request board in E-Rantel sells you their lesson: the class at once, with no trust, no errands and no test, for **5 platinum**; its
  awakening for **20 platinum**. What the class stands on must still be there (the base job mastered, no other road taken).

**Challenged, never killed (the owner's rule).** "mentors cant be attacked and killed, but they can be challenged (this is like attacked except no kill rules. if player loses they end up injured)."
- Every mentor, of this game or of the story, base mentors, Frieren and Rudeus too, has **Challenge** where others have Attack. Nobody strikes one from behind or asleep. Your party may fight beside you; no guard joins in.
- Nobody dies of it. Lose and you are left injured. There is no loot, no kill counted, and only a bout's XP. Once a day each.
- In a place with guards it is a crime like any other: 6 silver on your head if someone sees it.
- "challenging mentors in that way lose trust with them. and if you lose enough trust with them, they may never want to mentor you at all": each challenge costs **20 trust**, won or lost. Below 0 they refuse until you win it back. At **−50** (from challenges, theft or crimes they see) they will **never** teach you, and what they had asked of you is dropped. Another teacher of the same class still can.
- What the story does to them (Gazef's duel, the fall of Re-Estize) stands.

**Death is final (the owner's rule).** Nobody takes a dead mentor's place. When a mentor dies, what they teach is lost forever from that
world. Some mentors are on a clock because the story will kill them or take them away. What they already taught you stays with you.
| Clock | When, as the game has it today | How to keep them |
|---|---|---|
| Gazef | dies on the Katze Plains, day 160 | nothing keeps him: learn from him before then |
| Gondo | goes with the Sorcerer King, days 176 to 179; still teaches, at the smithy in E-Rantel, after | nothing is lost |
| Sebas | in Re-Estize days 12 to 57 only; the Ninth Floor of the Tomb after | be welcome in the Tomb |
| Fluder | out of favour after day 140; still teaches, in his study in Arwintar | nothing is lost |
| Brain | killed by Cocytus when Re-Estize falls, day 252 | recruit him |
| Gagaran, Tia, Tina, Evileye | leave before Re-Estize falls, day 252 | in your party or guild |
| Everyone else in Re-Estize (Duelist, Assassin, Priest, Minstrel, Doppelganger) | the city is razed, day 252 | (review) at trust 60, ask them to leave: they go to E-Rantel the day war is declared (238). They can be asked from day 170, when the Sorcerer King takes E-Rantel |

How it is told (built, #372):
- **Signs, never a timer.** People you gossip with let slip that something is wrong (`js/data/mentors/signs.js`), each once, and only about someone you know of.
- **They change as it comes.** The five of Re-Estize worry from day 170, and talk differently in E-Rantel, before the city falls and after.
- **What the world lost is written in the Journal:** who, how, and whether anyone is left who teaches it. What they taught you stays yours. For somebody who may yet be raised from the dead, the Journal waits three days.
- **What can no longer be done is let go.** An errand in Re-Estize, or to somebody who is gone, is dropped once the roads close, and the mentor asks for something else, or for one thing less.

What they look like (built, #372): no two are dressed alike, and each is dressed for who they are: Emmeline Grau has a shawl and
a tray of coloured buttons, Vesna Crane a crow-feather collar and a skull on her staff, Rampart Nine the hat a child put on it.
`data/mentorlooks.js` says what each wears; `render/worn.js` and `render/stavetops.js` draw it. In a test they keep their own clothes, and
those who teach a race's line show the body that line gives.

### Mentors are people (the owner: "more than one-dimensional", "more alive")
Draft, shown to the owner:
- **A life of their own:** they sleep, eat, train, drink and travel. You have to catch them at the right time.
- **An opinion of you:** your race, your karma and your deeds matter. They can refuse you, and be won over.
- **Their own way of teaching:** no two ask for the same thing.
- **Trust, the same as every other NPC's (the owner's rule):** the number under their name, raised by talking, gifts and helping them, and
  lowered by what they hate. Approved: below 0 they turn you away; from 0 they talk and let slip what they care about; at 10 (the owner, later: it was 30)
  they set you their test, and passing it is how you are taught; at 60 they are a friend, with their own story to tell and help to ask.
  What raises it differs by person (beating Brain in a fair fight; medicine for the sick for a temple elder).
- **Memory:** they talk about your fights, and come to you for help when they need it.
- **Ties to each other:** training under one changes how another treats you (Brain and Gazef are old rivals).
- **The story changes them:** Brain is proud before Shalltear reaches his cave (day 11) and broken after it; then he will not teach until
  you help him find his nerve again. Built: three short errands of his own (hear what came to the cave, ask Gazef about the morning after,
  beat something stronger than you), or he mends by himself on the night of the demons. A mentor's `states` hold the words that change.
- **An ending:** rumours and signs warn that one is in danger, never a timer. If they die, you hear of it, and the journal says what the
  world has lost.

Brain has the Hillside Cave, so the Shadow Elf mentor gets a ravine of their own in the Great Forest instead.

## Player characters that already exist (the owner's rule)
- **Every existing player character keeps their levels and picks them all over again** (owner: "Characters that were reset to level 1 should still have their
  levels. They just have to pick them all over again." This took the place of going back to level 1). (review) Those levels need no mentor; levels gained
  afterwards do, for a new class.
- (suggested, not answered) Only classes and skills are reset. They keep their gear, money, guild, lair, land, companions, friends
  and everything the story has already done in their world.
- A character keeps the race it had, whichever it is.
- A world already far along may have lost some mentors for good before its players ever look for them.
- **Built** (`js/rpg/moveover.js`): once, when a save is loaded. A window says what has happened (a save that was still asking for
  another race gives the old one back); then the character sheet opens on the levels to choose. Whoever had already been put back to level 1 gets
  the levels back the next time their save loads. Everyone else in the save keeps their level in the new classes
  (their choices filled in, each to be chosen once from the sheet). Dice of Renewal and Seals of Choice are bought back at their whole price.

## Guests and story companions (the owner's rules)
- **Guests have classes of their own, and their race's lines.** Frieren, Trap Trick and Rudeus have generic classes as well; Rimuru has none. Each has far more than 100 levels to choose from. **A guest's summon (Trap Trick's cat, Rimuru's Tempest Dragon) has a base class and a true awakening of its own (the owner's rule).**
  | Guest | Own levels today | To do |
  |---|---|---|
  | Rimuru | 100, on one road | three bases of three branches, the Tempest Dragon as a summon with a line of its own, and the slime race's lines; no generic class: see below |
  | Trap Trick | 120 | gains generic classes too (the owner's rule), and her own become three bases of three branches: see below |
  | Frieren | 80 (the rest is Arcane Magic Caster 15, Archmage 5, Warrior 1, Alchemist 1) | keeps all nine, and gains generic classes and the elf's: see below |
  | Rudeus | 85 (the rest is Arcane Magic Caster 15) | gains generic classes too (the owner's rule), and his own become three bases of three branches: see below |
  **Frieren (the owner changed this; approved): her own classes, generic ones and the elf's, each all the way to the true awakening.** Far more
  than 100 levels to choose from, and the cap is still 100, so the player chooses her build, as with Trap Trick:
  - Generic: three bases, Arcane Mage, Alchemist and Seer, and **she may advance from whichever of them the player likes** (the owner's rule): she does not have to
    go into Arcane Mage, and a Codex of Unmaking lets the player choose again. The rules are everyone's: advancements from one base only, one true awakening.
    **She is already an Archmage when the player meets her** (the owner's rule: it is the road she took herself): Arcane Mage 15, Elemental Mage 10,
    Archmage 5, and the rest of her starting levels (73 today) in her own classes. After she is recruited, the player may rebuild her.
    (review) Every advancement of the three is open to her, Chronomancer and Illusionist too. No other generic base (no Cleric, Black Mage or weapon class).
  - Her own: three bases, each with three advancements and their awakenings, as every job has (the owner's rule). They must not ask for Arcane Mage or
    Archmage, or she would be bound to that road. "Elementalist" is called **Battle Mage** (approved; the id stays `elementalist`).
    | Base (15) | Advancement (10) → true awakening (5) |
    |---|---|
    | Battle Mage | Mana Specialist → Ancient Magus; Demonbane → The Slayer (new); Barrage Mage → Zoltraak Master (new) |
    | Scholar of Magic | Arcane Researcher → Grand Magus; Grimoire Collector → Living Library (new); Folk Mage → Flamme's Heir (new) |
    | Magical Theorist | Master of Dispelling → Transcendent Mage; Barrier Mage → Warden of Ages (new); Spell Architect → Origin Mage (new) |
    The names are approved. **Each must play differently (the owner asked):**
    | Line | How it plays |
    |---|---|
    | Battle Mage (base) | frost, lightning and fire against groups |
    | Mana Specialist | ambusher: hides her mana, strikes from cover and from far off |
    | Demonbane | one target at a time: hits harder the longer she studies one enemy |
    | Barrage Mage | rapid fire: many quick, cheap beams that never miss, faster as the fight goes on (Zoltraak, no element) |
    | Arcane Researcher | builds herself up, then one giant spell |
    | Grimoire Collector | adaptable: the right spell for whatever she faces |
    | Folk Mage | support: many small, cheap spells that help the team and hinder the enemy |
    | Master of Dispelling | against casters: breaks spells, then tenth-tier magic |
    | Barrier Mage → Warden of Ages | protector: walls the whole team in with barriers she worked out by studying Zoltraak, and answers with heavy Zoltraak through the wall |
    | Spell Architect | planner: sets magic circles that go off on later turns |
    **Barrier Mage and Warden of Ages must look like the barriers of her story, never a shield (the owner):** a wall of light in six-sided panels, and on the
    Warden Zoltraak fired out through it. The picture is `hexwall:blue` and `hexwall:zoltraak` (js/render/classprops.js); their spells in battle must show
    the same wall and beam when they are built.
    **No two of her classes may look alike (the owner).** Class pictures for data/classpics.js when these are built: Demonbane `up|horns:demon|ff7070`; The Slayer `trio|staff:gold,skull:dark,skull:dark|ff6a6a`; Barrage Mage `up|zoltraak:barrage|b0a0ff`; Zoltraak Master `up|zoltraak:master|b090ff`; Grimoire Collector `up|books:heap|d0a870`; Living Library `up|books:shelf|ffe0a0`; Folk Mage `cross|wand:iron,leaf:green|b0e090`; Flamme's Heir `up|flowers:blue|b0c8ff`; Barrier Mage `up|hexwall:blue|90c8ff`; Warden of Ages `up|hexwall:zoltraak|c0a8ff`; Spell Architect `up|circle:draft|70b0ff`; Origin Mage `up|circle:origin|ffe0a0`.
    (Stormfire Mage and Cataclysm Mage were dropped: Battle Mage, Elemental Mage and Archmage already do elemental storms.)
    (review) Magical Theorist goes from 10 levels to 15, and Master of Dispelling from 5 to 10. The usual rules
    hold among her own classes as they do among the generic ones: all three bases may be maxed, advancements from one of them, one true awakening. So she can
    have three true awakenings: one generic, one of her own, one of the elf's (30 + 30 + 30 levels, and 10 left over).
  - Race: she is an elf like any other, with no race of her own: Elf 15, then any one of the elf's three lines (Wood Elf, High Elf, Grove Keeper) and its
    awakening. (review) High Elf and Ancient Elf is what she takes unless the player chooses otherwise.
  - She keeps her own looks whatever elf line she takes (the evolved elf bodies are not used on her). The 10% HP her one Warrior level gave moves into her own classes.
  - Flamme's Apprentice and Demon Slayer are dropped: they were only there to bring her to 100.
  **Trap Trick (the owner's rule: she gets generic classes too). Everything below is approved, names and pictures too.** The same rules as Frieren's:
  - Generic: Thief, Seer and Bard, all their advancements and awakenings open, advancing from whichever the player likes. (Not Arcane Mage: its Illusionist is what her own
    Phantom Illusionist already is.) Bard's rule about Bard gear must not take her deck, umbrella and dress away.
  - Her own: three bases of three branches, and the cat's. **The cat is a base class of its own, hers alone, and no branch of any other (the owner's rule).** The six classes of the owner's sheet that had been folded into others come back
    as classes of their own (Paradox Magician, Black Card Sorceress, Court of Fools, Carnival Arcanist, Mistress of Illusions, Wonderland Witch). She keeps every
    skill she has: each goes to the class it belongs with.
    | Base (15) | Advancement (10) → true awakening (5) | How it plays |
    |---|---|---|
    | Magician | Fate Dealer → Queen of Spades | stacks her luck, then one huge card |
    | | Hex Dealer → Black Card Sorceress | curses that wear every foe down |
    | | Grand Prestidigitator → Paradox Magician | card traps, and undoing what went wrong (Paradox) |
    | Arcane Harlequin | Arcane Jester → Court of Fools | draws every blow and dodges it |
    | | Carnival Arcanist → Grand Trickster | the big show: cards over the whole field |
    | | Trapeze Artist → Star of the Big Top (new) | swings from foe to foe, hitting harder each time |
    | Phantom Illusionist | Masquerade Sorceress → Mistress of Illusions | masks that take blows meant for the team |
    | | Mad Hatter → Wonderland Witch | tea for friends, hats for foes, and Wonderland |
    | | Phantom Puppeteer → Wicked Wonder | strings: foes made to fight for her |
    | Cat's Paw (all of it about the cat) | Alley Hunter → Shadow Panther (new) | her cat grows huge and does the hunting |
    | | Lucky Cat → Keeper of Nine Lives (new) | her cat brings luck, and brings the fallen back |
    | | Moonlight Stray (new) → Cheshire Trickster | she and her cat vanish, swap places and pounce |
    **Her cat's line stands by itself (the owner's rule):** Cat's Paw is a summon's class, with a true awakening of its own that does not count against hers. So she may have
    four kinds of true awakening: one generic, one human, one of her own, one of the cat's. (Each whole line is 30 levels, so 100 levels hold any three of the four: approved.)
    The cat can advance as well as one of her own three bases. Among those three: all may be maxed, advancements from one, one true awakening.
    Left to herself she takes Phantom Illusionist → Mad Hatter → Wonderland Witch, and Wonderland at level 55 (#468).
    Class pictures, no two alike: Magician `cross|wand:iron,hat:black|ff90d0`; Fate Dealer `cross|dice:ivory,card:gold|ffe090`; Queen of Spades `cross|crown:gold,card:black|e04070`; Black Card Sorceress `trio|card:black,skull:dark,skull:dark|b060ff`; Paradox Magician `trio|hourglass:gold,card:violet,card:red|ffd0a0`; Arcane Harlequin `one|cap:blue|90b0ff`; Court of Fools `fan|cap:pink,cap:gold,cap:blue|ffd0f0`; Carnival Arcanist `up|tent:red|ffb060`; Phantom Illusionist `up|door:garden|ffb0e0`; Mistress of Illusions `up|mirror:eye|d0a0ff`; Masquerade Sorceress `pair|mask:gold,mask:white|ffc0e0`; Wonderland Witch `trio|mushroom:red,card:red,moon:gold|90ffb0`; Wicked Wonder `up|spiral:violet|ff70e0`; Trapeze Artist `up|trapeze:swing|80b0ff`; Star of the Big Top `up|bigtop:star|ffd070`; Alley Hunter `pair|slash:pink,paw:cat|ff80a0`; Shadow Panther `up|panther:night|b060ff`; Lucky Cat `up|bell:gold|ffd070`; Keeper of Nine Lives `up|lives:nine|ff90b8`; Moonlight Stray `cross|moon:silver,cat:sit|b0c0ff`. (Her other classes have theirs already.)
  - Race: a human like any other: Human 15, then one of Champion/Heroine, Gifted/Demigoddess, Survivor/Immortal. She keeps her own looks.
  **Rudeus (the owner's rule: he gets generic classes too, the ones of all sixteen that fit him most). Everything below is approved, names and pictures too.** The same rules as Frieren's:
  - Generic: Arcane Mage (a prodigy of magic), Red Mage (raised on the sword as well, and its blades use Intelligence) and Cleric (he studied healing magic, and nothing of
    his own heals). Left out for good reasons: Engineer (its Golemsmith climbs into a machine and its Machinist cranks a gatling: his own Magical Engineer again), Seer (his Demon
    Eyes again), Alchemist (its Transmuter's mud and stone are his Earth Mage again), Swordsman (Strength; Red Mage has the sword).
  - His own: three bases of three branches. As with the others, no two pictures look alike and each line plays differently.
    | Base (15) | Advancement (10) → true awakening (5) | How it plays |
    |---|---|---|
    | Silent Caster | Earth Mage → Quagmire | mud holds them still while the stone hits |
    | | Storm Mage → Storm Emperor | thunderstorms that stun the whole field |
    | | Water Mage → Lord of Winter | soaks them first, then freezes them solid |
    | Magical Engineer | Magic Armor Pilot → MK Zero Pilot | climbs into his armor and fights from inside it |
    | | Stone Gunner → One-Man Arsenal | sets up stone guns that keep on firing |
    | | Figurine Carver → Stone Legion | carves figures that guard him and fight for him |
    | Demon Eyes | Foresight Fighter → Untouchable | sees the blow coming, dodges it and hits back |
    | | Farsight Marksman → Horizon Breaker | one huge Stone Cannon shot from very far away |
    | | Magic Disruptor → Spell Eater | breaks enemy spells, then feeds on them for MP |
    He keeps every skill he has and all four suits: MK I, II and III come within Magic Armor Pilot's 10 levels, MK Zero with the awakening, and the hull ends no weaker than at rank 31 today.
    All three bases and one of them fully advanced make 80, so 20 are left over.
    Class pictures for the new ones: Quagmire `up|mud:mire|c09060`; Storm Emperor `up|cloud:emperor|a090ff`; Lord of Winter `up|snow:flake|a0d0ff`; MK Zero Pilot `up|mech:zero|a0f0ff`; Stone Gunner `up|gatling:steel|ffb060`; One-Man Arsenal `trio|gatling:gold,cannon:iron,cannon:iron|ffd070`; Figurine Carver `up|figurine:stone|d8c8a0`; Stone Legion `trio|figurine:gold,figurine:dark,figurine:stone|e8d0a0`; Demon Eyes `up|eye:demon|e060ff`; Foresight Fighter `pair|eye:demon,fist:leather|ff90d0`; Untouchable `up|echo:three|80e0ff`; Farsight Marksman `up|scope:glass|90c8f0`; Horizon Breaker `up|slug:stone|ffc080`; Magic Disruptor `up|absorb:stone|b080ff`; Spell Eater `up|maw:hydra|60e0c0`.
  - Race: a human like any other: Human 15, then one of Champion/Hero, Gifted/Demigod, Survivor/Immortal. He keeps his own looks.
  **Rimuru (the owner's rules): only his own classes, his dragon's and the slime race's. No generic class.** It replaces the one road of seven stages he has today.
  - His own: three bases of three branches, as the other guests have. All three bases may be maxed, advancements from one of them, one true awakening. (Names, pictures and how each plays: approved.)
    | Base (15) | Advancement (10) → true awakening (5) | How it plays |
    |---|---|---|
    | Tempest Slime | Demon Slime → Master Slime | his body evolves: tougher, and always healing |
    | | Mimic Slime → Thousand Shapes | turns into the beasts he has eaten |
    | | Split Slime → Slime Swarm | splits into copies that fight beside him |
    | Predator | Gluttony → Beelzebuth | devours foes whole and keeps their skills |
    | | Soul Taker → Harvest King | finishes weak foes, and each one makes him stronger |
    | | Thread Weaver → World Weaver | steel thread that ties foes up and cuts them |
    | Great Sage | Skill Fuser → Raphael | fuses two skills into one stronger skill |
    | | Covenant Keeper → Uriel | barriers for his team, prisons for the enemy |
    | | Lens Mage → Megiddo | sunlight bent through water into piercing beams |
  - **The Tempest Dragon (the owner's rule): a base class of its own, treated as Trap Trick's cat is.** The base unlocks the Storm Dragon as a summon; the branches are the ways *the dragon* evolves,
    and the dragon has a true awakening of its own, which does not count against Rimuru's. (It takes the place of Storm Dragon's Friend; the black lightning and black flame are the dragon's now.)
    | Base (15) | Advancement (10) → true awakening (5) | How it plays |
    |---|---|---|
    | Tempest Dragon | Thunder Dragon → Storm Dragon | black lightning over the whole field |
    | | Black Flame Dragon → Hellfire Dragon | black fire on one foe that never goes out |
    | | Armored Dragon → Colossal Dragon | grows huge and takes the blows for the team |
  - Race: the slime race's own lines (the owner's rule): Slime 15, then one of Predatory Slime/Devourer, Doppelganger/Faceless, Acid Ooze/Living Flood. Its Slime is a class apart from Tempest Slime.
  - So he may have three true awakenings: his own, the dragon's and the slime's (30 + 30 + 30, and 10 left over). Three branches of one base, his or the dragon's, with one awakening, are 50. Approved.
    He keeps every skill he has and still absorbs skills from monsters. While he wanders alone he grows by himself.
    Class pictures, no two alike: Tempest Slime `up|slime:blue|70b8ff`; Demon Slime `up|slime:demon|d060ff`; Master Slime `up|slime:master|ffe080`; Mimic Slime `up|gel:wolf|8098d0`; Thousand Shapes `up|gel:beasts|ffb060`; Split Slime `up|gel:split|80d0ff`; Slime Swarm `up|gel:swarm|ffe080`; Predator `up|swallow:horns|50a0ff`; Gluttony `up|glutton:black|a040ff`; Beelzebuth `up|flylord:crown|e04080`; Soul Taker `up|merciless:hand|60a0e0`; Harvest King `up|harvest:scythe|c080ff`; Thread Weaver `up|spider:web|a0b0d0`; World Weaver `up|weaver:world|90c0ff`; Great Sage `up|mind:sage|60d0ff`; Skill Fuser `up|fuse:two|d090ff`; Raphael `up|seraph:six|ffd890`; Covenant Keeper `up|covenant:lock|70c8ff`; Uriel `up|bastion:cube|ffd870`; Lens Mage `up|lens:drop|ffd070`; Megiddo `up|judgment:noon|ffb840`; Tempest Dragon `up|stormwyrm:head|80b0ff`; Thunder Dragon `up|blackstorm:eye|9060ff`; Storm Dragon `up|deathstorm:eyes|8080ff`; Black Flame Dragon `up|dragonclaw:flame|c060ff`; Hellfire Dragon `up|hellwyrm:fire|e060ff`; Armored Dragon `up|dragonmail:storm|ffd060`; Colossal Dragon `up|truedragon:storm|ffd060`; Slime (race) `up|gel:plain|50d0b8`.
  (review) His bodies follow his whole level, as today (human shape at 5, the last one at 75), whichever lines he grows: a slime cannot hold a sword.
  **Rimuru and swords (the owner's rule, in the game since #381).** Any sword in his hands uses Intelligence in place of whatever it used before.
  Whatever the old generic classes gave them (spells, and Frieren's +10% HP from Warrior) moves into the new ones, so nobody gets weaker.
- **Story companions follow the same rules as players and created characters** (the owner's rule): several maxed base classes, advancements
  from one base only (all three may be mastered), one true awakening, one race line. They get only classes that make sense for them, in a
  fixed set that comes to exactly 100. **The player still chooses which of those classes each level goes into** (the owner's rule).
  **Hellsing (the owner chose his six classes, his race and his generic ones; the advancements and true awakenings are my picks: review).**
  Generic: Ranger, Thief, Druid, Lancer, Alchemist and Black Mage. Race: Dhampir. The guests' rules hold: his own bases may all be maxed,
  advancements from one of them, one true awakening of his own, apart from the generic and the race's.
    | Base (15) | Advancement (10) → true awakening (5) |
    |---|---|
    | Vampire Hunter | Silver Executioner → Dawnbringer; Chainbearer → Warden of Penance; Nightshade Physician → Doctor of the Dead |
    | Revenant | Deathless → He Who Returns; Vengeful Shade → Wrath Returned; Iron Corpse → The Unkillable |
    | Purgatory Wanderer | Riftcaller → Keeper of the Black Gate; Stygian Oarsman → Ferryman of the Damned; Grim Confessor → Seven Sins |
    | Blood Manipulator | Blood Armorer → Crimson Arsenal; Haemomancer → Sovereign of Blood; Blood Drinker → Red Thirst |
    | Gravebound | Gravedigger → Lord of the Boneyard; Coffin Bearer → The Last Pallbearer; Bell Toller → The Final Toll |
    | Hellfire Specialist | Brimstone Duelist → Gunslinger of the Abyss; Infernal Bombardier → Mouth of Hell; Cinder Marksman → Eye of Judgment |
    | Dhampir (race) | Daywalker → Child of the Dawn; Half-Blood Noble → Scarlet Heir; Night Huntsman → Reaper of Endless Dusk |
  The road he takes by himself: Vampire Hunter 15, Dhampir 15, Hellfire Specialist 15, Purgatory Wanderer 15, Infernal Bombardier 10 (level 70,
  as he is met), then Mouth of Hell 5, Night Huntsman 10, Reaper of Endless Dusk 5, Revenant 10.
- Every build below is 100 (Hamsuke, with two roads to choose from, can take any 100 of 145): the race line 15 + 10 + 5, the job line 15 + 10 + 10 + 5, and two more bases of 15. (All approved.)
  Hamsuke's and Zenberu's race lines use the names their races' classes have today, at the new sizes; Imina, half elf, takes the Elf line.
  | Who | Race line | Job line | Other bases |
  |---|---|---|---|
  | Brain | Human, Survivor, Immortal | Swordsman; Samurai + Duelist; Sword Saint | Warrior, Thief |
  | Clementine | Human, Champion, Heroine | Thief; Assassin + Phantom Thief (she stole the Crown of Wisdom); Nightblade | Swordsman, Warrior, **Cleric** (the owner's choice: in *Mass for the Dead* another timeline's Clementine is a saint; 115 levels to choose from, so the player leaves 15 out) |
  | Hamsuke | Magical Beast, Warbeast, Elder Beast | Warrior; Warlord + Berserker; Conqueror (she ruled the south of the forest) | Knight, Martial Artist; or (the owner's word) Martial Artist in the Warrior's place, the whole of it: Monk, Brawler and Grappler, and one of their awakenings. She fights bare-pawed |
  | Zenberu | Lizardman Warrior, Lizardman Champion, Lizardman Elder | Martial Artist; Monk + Brawler; Enlightened One | Warrior, Ranger |
  | Zaryusu (review) | Lizardman Warrior, Lizardman Champion, Lizardman Elder | Swordsman; Duelist + Samurai; Maestro | Warrior, Ranger |
  | Hekkeran | Human, Survivor, Immortal | Warrior; Weapon Master + Warlord; Thousand Arms | Swordsman, Thief |
  | Imina | Elf, Wood Elf, Forest Queen | Ranger; Sharpshooter + Beast Tamer; Skypiercer | Thief, Druid |
  | Roberdyck | Human, Champion, Hero | Cleric; Priest + Exorcist; Saint | Knight, Alchemist |
  | Arche | Human, Gifted, Demigoddess | Arcane Mage; Elemental Mage + Illusionist; Archmage | Seer (her eyes see magic), Alchemist |
  | Ninya | Human, Gifted, Demigod | Arcane Mage; Elemental Mage + Chronomancer; Archmage | Red Mage, Alchemist |
  | Peter | Human, Champion, Hero | Knight; Defender + Paladin; Aegis | Swordsman, Warrior |
  | Lukrut | Human, Survivor, Immortal | Ranger; Sharpshooter + Beast Tamer; Skypiercer | Thief, Bard |
  | Dyne | Human, Survivor, Immortal | Druid; Shaman + Summoner; Spiritwalker | Cleric, Alchemist |
  | Gondo | Dwarf, Runesmith, Runelord | Engineer; Artificer + Machinist; Forgemaster | Warrior, Thief |
- Those already with a player change over at the same level, keeping their gear and what they learned. (review) Gondo's mace becomes a warhammer: none of
  his new classes teaches the mace. Everyone else's gear fits.

## Where today's classes go (review)
Nothing a class can do today is lost, and everyone in the world who holds an old class (soldiers, rival teams, hired fighters, the Tomb) changes over.
| Today | In the plan |
|---|---|
| Fighter, Sword Master | Swordsman |
| Warrior, Ranger, Thief, Cleric, Druid, Bard, Alchemist, Knight | the base of the same name (the Alchemist's brews also go on to the Apothecary) |
| Arcane Magic Caster | Arcane Mage |
| Monk | Martial Artist, and the Monk after it |
| Samurai, Sword Saint | Swordsman's Samurai, Sword Saint |
| Gunner, Beast Tamer | Ranger's |
| Shaman, Summoner | Druid's |
| Paladin, Dark Knight | Knight's |
| Berserker | Warrior's |
| Assassin, Ninja | Thief's |
| Priest | Cleric's |
| Spiritualist (60 levels, and nothing else beside it) | Cleric's Spiritualist and Spirit Sage; the "nothing else" rule goes |
| Necromancer | Black Mage's |
| Magic Swordsman | Red Mage's |
| Archmage | the Elemental Mage's awakening |
| Eclipse | Ainz only |
| Elder Dragonoid / Moon Priest / Slime Assassin / Alchemic Ooze | Wyrmling / Wolf Priest / Doppelganger / Acid Ooze |
| Dominion / Virtue, Principality / Spellforge Frame / Phantom Caster | Angel Knight / Guardian Angel / Mage Frame / Phantom Mage |
| Skeleton Mage, Bone Priest / Bone Archer / Ghast / Blood Magus | Elder Lich / Skeleton Archer / Ghoul / Blood Mage |
| The classes of races no longer in creation | stay as they are, for the world's people (Zenberu's and Hamsuke's grow, above) |

Human, Elf, Dark Elf and Dwarf have no race classes today: their four bases and twelve lines are new from the ground up.
Names to settle in the code: skills called Aegis, Sentinel, Runesmith and Predator exist already; the skills are renamed, not the classes.

## Eclipse (the owner's rule)
Eclipse is Ainz's class alone. No player, created character or companion can take it (today a player with Overlord 5, Necromancer 15 and
level 95 can: that is closed when the overhaul is built).

## How it goes live (review)
Because every player goes back to level 1 and needs mentors, a half-built version would leave people stuck. So it is built behind a switch, tested
there, and goes live in one go, when all 31 bases, all the advancements and awakenings, and all 109 mentors are in. Order: the new rules, weapon stats and armour; the
bases and their mentors; then the lines in batches, each with its mentor, quests and test.

## The level-up cards (the owner's own request)
Every class a level can go into is a picture tile, not a yellow button, like the pictures of the land's buildings and the lair's rooms.
- A job class shows the weapon it is known by, as the game's own model: the Ninja's kunai and throwing stars, the Samurai's katana, the Knight's longsword and shield. No two classes share a picture.
- A racial class shows the character themselves in the body that class gives them.

## Still to do
1. Build it, in the order above.
2. Items. **The Philosopher's Stone is built** (`data/newgear.js` `STONES`, `STONE_RECIPES`; numbers are (review)): a black stone
   (Philosopher, alchemy 45, 20 gold), a white one (alchemy 65, 1 platinum) and the red one (Grand Alchemist, 78, 5 platinum), each
   made from the last at an alchemy table. In a Grand Alchemist's hands it raises a friend once a battle at 60% of their HP; once
   a day it turns ten bars of iron into 20 gold. More items are on the back burner (owner: "Put that on
   the back burner for now"): don't build or bring them up unasked.

## Rare classes nobody teaches (put away by the owner: "ideas that we want to investigate further in the future, but for now, let's not add them")
What the story has, checked on the story's wiki: **World Champion** (a warrior's class held only by whoever won the official tournament of one of
the nine worlds; Touch Me's) and **Eclipse** (Overlord 5, necromancer's classes, level 95; The Goal of All Life Is Death, with a wait of 100 hours).
Eclipse stays Ainz's alone (the owner's rule). "Great Old One", "Apostle of Chaos" and "Anthropologist" are from fan fiction, not the story: do not
put them in as if they were canon. Suggested to the owner, for whenever they come back to it: World Champion as a rare class won in a great tournament, not taught by a mentor. Do not build any of the three unasked.
