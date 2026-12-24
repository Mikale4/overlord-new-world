# Going live with the class tree (NOT LIVE YET)

What is left to do on the day the switch in `js/data/overhaul.js` is turned on, and the chapter that goes into README.md with it. Until then README.md
describes the classes as they are for players today.

**Ask the owner first.** Turning it on starts every existing player character again at level 1 (companions keep their levels, gear and money stay), the
owner's own among them. One copy of the save from before is kept in the browser (`game.js keepOld`).

## The day itself
1. `js/data/overhaul.js`: `LIVE = true`. `?overhaul=1` then no longer has saves of its own (`PREVIEW` is off by itself).
2. `js/net/link.js`: raise `VERSION`, so that a player on an old page cannot join a world on the new one.
3. README.md: put the chapter below in place of the parts named here, and keep what is still true (Bard's gear and Presence, the wyrms' elements, what each status does):
   - "Creation in six steps" and its class step.
   - "The same class plays differently for every race", "Undead and demons pray to other powers", "Rolled skills", "Samurai, Gunner and Alchemist",
     "Bard and Shaman" (the class parts), "The Fallen Angel" (its five racial classes and its host's table), "The Spiritualist", "The Codex of Unmaking",
     "The Codex of Rebirth", "Racial classes change with your jobs", and the line that counts races ("36 races": creation offers 15, the world keeps all).
4. Run the tests with no `OVERHAUL` in the environment, then once with `OVERHAUL=0` for the old rules' files.
5. Push, watch the deploy, and look at a changed-over save in the browser.
6. Then the items made for the new classes (the Philosopher's Stone and the rest).

## The chapter for README.md

**Classes**
- **You begin with a race and no class.** Fifteen races: Human, Elf, Dark Elf, Dwarf, Goblin, Werewolf, Dragonkin, Slime, Vampire, Skeleton, Zombie,
  Ghost, Angel, Fallen Angel and Automaton. The other races are still in the world. You choose a first skill of your race's, and a dagger, shortsword,
  club or staff to begin with. Every race can learn every job.
- **Three steps: base (15 levels), advancement (10), true awakening (5).** Level 100 is still the most anyone reaches.
  - **Jobs.** Sixteen bases: Martial Artist, Ranger, Knight, Warrior, Swordsman, Lancer, Thief, Arcane Mage, Black Mage, Red Mage, Cleric, Druid, Seer,
    Bard, Alchemist and Engineer. Learn as many as you like. Each has three advancements, and each advancement its own true awakening: 48 of each. Your
    advancements all come from one base (you may take all three), and you have one true awakening.
  - **Race.** One line: your race's base, one of its advancements (three; a Goblin's are Hobgoblin, Cutthroat and Hexer), and that one's true
    awakening. Your body changes with it. The race's base needs no teacher.
- **You choose every skill and passive** from three. Nothing is rolled. From the advancement on, men and women learn different skills.
- **Mentors teach.** 109 people around the world each teach one class; Frieren and Rudeus teach one of theirs as well. Many carry on lives of their own, and
  the story can take them away.
  - People drop hints about who teaches what and where. A mentor you have heard of or met is marked on the map.
  - They want your trust first: at 0 they talk, at 30 they set you quests, and then a test. A base asks one or two quests and an easy test, an advancement about
    three and a full one, a true awakening one long quest and the hardest. A fight is one of thirteen kinds of test; every one can be done on a phone.
  - One mentor teaches a class's whole line. If they die before your awakening, you can no longer learn it from them. The teachers of the bases are never lost.
  - Below 0 trust they refuse you, and at −50 they never teach you again. You can challenge a mentor, once a day; it costs trust, nobody dies of it, and losing
    leaves you injured.
  - Online, if another player has Frieren or Rudeus with them, the quest board teaches their class at once for platinum: 5 for a class, 20 for a true awakening.
- **Weapons and armour.** What you can use is everything your classes have taught you. Your main job (the base your advancements come from, or your highest
  base) decides the armour.
- **Companions, hired people and guild members** follow the same rules. The story's people know their own classes. Someone you create or hire can learn any
  class a mentor has taught you.
- **Guests** (Frieren, Trap Trick, Rudeus, Rimuru) have classes only they can take, and now grow to level 100. Trap Trick's cat and Rimuru's Tempest Dragon
  have lines of their own.
- **Changing your mind.** The Codex of Unmaking gives back your levels and keeps what mentors taught you. The Codex of Rebirth and the Seeds of the World Tree
  change your race to one of the fifteen.
- **A character from before the class tree** begins again at level 1, and keeps gear, money, guild, land and companions, who keep their levels. One whose race
  is no longer offered chooses one of the fifteen. The Guild's Dies of Renewal and Seals of Choice are bought back at full price.
