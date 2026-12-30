# OVERLORD — THE NEW WORLD (fan prototype)

An unofficial, noncommercial fan-game prototype inspired by *Overlord*. You are **not** Ainz Ooal Gown and not part of
Nazarick: you are someone else who woke up in the New World around the same time as Momonga, at level 1, with basic
gear and no special treatment. The world, Nazarick and the canon timeline carry on whether you are there or not.

It is a browser game: voxel world rendered with three.js (vendored in `vendor/three`), plain ES modules, no build step.

**Play it in your browser:** https://mikale4.github.io/overlord-new-world/ (desktop or phone; nothing to install).

**Or install it as an app:** the **Install the game** button on the title screen (also under Menu → System) puts it
on your home screen or in your apps list (`js/ui/install.js`, `manifest.webmanifest`, `sw.js`, icons in `icons/`,
drawn by `tools/make-icons.cjs`).
- Where the browser has its own install dialog (Chrome and Edge, once they decide the page has been used enough),
  the button opens it. Elsewhere it says where that browser keeps "Install app" or "Add to Home Screen" (Safari:
  Share, then Add to Home Screen). Firefox on a computer cannot install sites as apps. On Android, Firefox's
  home-screen icons get a small Firefox badge (Android adds it to any shortcut Firefox makes); installed from
  Chrome, the icon has none.
- Installed, it opens full screen on a phone and in its own window on a computer. The button is not shown there.
- It keeps every file the game has loaded, so once it has loaded you can play with no connection. Other players, the
  Ranked Ladder and saving to your account still need one; online worlds you made open with **Play offline** (see
  The Online screen). While online it always loads the newest version.
- Saves: on Android and computers the app and the browser share them. On iPhone and iPad the home-screen app keeps
  its own, so sign in or export and import a save to bring a game over.
- The icon is this game's own: a voxel skull in a gold ring.

## Running it locally

ES modules need a web server (opening the file directly will not work). Serve the repository root and open it:

```sh
npm start           # Node 20+, no dependencies to install; serves http://localhost:8080/
# or: python3 -m http.server 8000, then open http://localhost:8000/
```

Any static server works (set `PORT` to change the port `npm start` uses). Saves live in the browser's `localStorage` (3 manual slots plus 3 rolling autosaves), and
any of them can be exported to a file and imported on another browser or device. A browser gives a site only about
5 MB there, so every save is kept packed: deflated with fflate (`vendor/fflate`, MIT) and stored as text at about a
tenth of its JSON size (`js/game/localsave.js`). Saves from before this are packed the first time the game starts.
If a save still finds no room, the game lets go of what it can get back elsewhere, and never of a save that exists
nowhere else. In order: the device's old saves that your account also holds, your account's slots whose online copy
is the same (they are fetched again when loaded), the rewind dawns of other co-op worlds, then all but the last two
dawns of the world you are in. (A friend's co-op world could not be saved at all: the storage was full of a long
campaign's slots kept as plain JSON, "exceeded the quota".) The game also has **accounts**
(below), which keep your saves online, in this repository's `saves` branch, so they are on every device you sign in
from.

Tests (Node 20+): `npm test` (or `node --test tests/*.test.mjs`)

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Move | WASD / arrows (hold Shift, or press Z, to walk quietly) | left-side joystick (footprints button to walk quietly) |
| Camera | drag with the mouse, wheel to zoom | drag on the right side |
| Jump | Space | ⤒ |
| Talk / use / gather; get on and off your horse | E or Enter | ✋ |
| Dialogue options | click or 1–9 | tap |
| Menu (a hub of five pictures: Character, Guild/Lair & Followers, Adventure, Records, System) | Tab or Esc | ☰ |
| Back (a pop-up, a page to the hub, a window shut, a conversation's way out) | Esc, Backspace or right-click | ← and ✕ |
| Character / Inventory / Quests / Map / Chronicle | C / I / J / M / N | from ☰ |
| Wait or rest | T | ◷ |
| Lantern | L | — |

## What is in the game

Everything listed here is playable and was exercised in a real browser (Playwright) and/or by the headless tests.

**World difficulty** (rpg/difficulty.js)
- Every new world is Easy, Normal, Hard or Insane, chosen at the last step of character creation, and on the form
  for founding an online world with a character you already have. A character joining someone's world plays it at
  the host's difficulty. Normal is the game as it was, and every save made before this counts as Normal.
- **Easy:** foes have 75% of their health and deal 75% of their harm, and fight plainly (no lookahead, no ganging
  up on the weakest). One fewer in each group (never none). Monsters notice you 30% slower; fewer road ambushes.
  Shops sell 10% cheaper and buy 10% higher. No wound from being robbed, and any hour's rest mends a wound.
  Beaten by monsters alone, you are left for dead: you wake in the nearest town, wounded, a quarter of your purse
  gone. Online, the temple asks nothing and monsters make you drop no coin (a player who beats you still does).
- **Hard:** foes have 125% health and deal 115% harm; one more in groups of two or more; monsters notice you 25%
  sooner; more road ambushes. 20% more XP and coin from fights. Shops sell 10% dearer. Only a night (6+ hours'
  sleep) in a real bed mends a wound: not the ground, not a bedroll, not the turn of the day. Online, the temple
  asks twice its fee.
- **Insane:** foes have 150% health and deal 135% harm; one more in every group, a second one about a third of the
  time; monsters notice you 50% sooner; many more ambushes. 40% more XP and coin, rare drops half again as likely.
  Shops sell 25% dearer and pay 25% less. A wound takes two nights in a real bed. **One life** (alone): beaten by
  monsters, or killed at the Tomb's doors, the life is over. The save that ends it is written at once, and from then
  on no save of that life loads; while it lives, only its latest save loads. Load game shows why and keeps a list of
  the lives that ended (name, level, classes, how and when). A grown heir starts a new life. An Insane solo world
  cannot be opened online; in an online Insane world there is no one life, and losing works as on Hard.
- What it touches: every fight in the world, story foes included (their levels stay as they are; the danger
  rating counts it). The arena, the Ranked Ladder, tournaments, wagers, practice bouts, Zenberu's challenge,
  fights between players and the Proving Ground are untouched. Bosses and story characters are never added to or
  taken out of a group.
- Changing it later: alone, from the System menu, to any level but Insane (leaving Insane gives up its one life).
  Online, the host asks the others to vote (Co-op, The world, Difficulty), never to Insane. The System menu, the
  save list, the online world panel and your worlds on the Online screen (when not Normal) show the difficulty.

**Money**
- Four coins: copper, silver, gold and platinum. 10 copper make a silver, 10 silver a gold, and 100 gold a platinum,
  so a fortune reads 60p 2s 7c instead of 6000g 2s 7c. Prices and purses are kept in copper underneath; only how
  amounts are written changed.

**World**
- 1024 × 1024 voxel map, built lazily in chunks: E-Rantel (walls, districts, guild, inns, temple, smiths, market,
  cemetery with a crypt), Carne Village, Hollin, a road waystation, the Great Forest of Tob, the Great Lake and the
  five lizardmen villages, the Katze Plains edge, the hills where the Great Tomb of Nazarick appeared, and dungeons
  (Old Iron Mine and Sunken Crypt underground; goblin camp, hillside bandit cave, Wise King's Hollow).
  Whatever holds a place stands inside it: its groups are spread along the way on foot from the mouth to the far room,
  every one of them on open floor you can walk to, with room for its body, and in a tunnel they come round the corners
  after you.
- E-Rantel's market square, round its fountain, keeps six stalls from seven in the morning to half past six in the
  evening: two food stalls and General Goods on the north row; the Clothier and the Herb Stall (Enfine Herb,
  mushrooms, antidote, minor potions) on the south row, the herbs at its south-east corner; and a third food stall
  out on the street east of the square, since the inner wall's gate tower takes the south row's west end.
- Day/night cycle with a sky and sun/moon lighting, weather that changes over the day (clear, cloud, rain, heavy rain,
  morning mist; the Katze Plains are always fogbound; rain does not fall indoors or underground), lanterns in town
  and your own lantern at night. Stairs are walked down as smoothly as up.
- Places change on the map when the story changes them (Carne burned then palisaded, E-Rantel under the Sorcerer
  King's banners, and so on).

**Time — not compressed**
- The clock runs at 20× real time by default (10× or 30× in Settings): one in-game day is about 72 real minutes.
  Sleeping, waiting and travelling advance time honestly; the world simulation runs for every skipped minute.
- Times are on the 12-hour clock with am and pm ("7:30 pm", "12:00 am" for midnight), on the HUD and everywhere
  else: shop hours, the coach board, war marches, the Tomb's daily rounds, the time an event will come. Under the
  clock the HUD shows the day you are on, counted from the day you arrived (**Day 1**, **Day 2**...), beside the
  calendar date; the journal dates every entry the same way (tests/clock.test.mjs). The dates in this README count
  the day you arrive as day 0, so "day 5" here is **Day 6** on the HUD.

**The menu, as pictures**
- Esc, Tab or ☰ opens a small hub of five picture tiles in place of a row of fourteen tabs. Each tile is alive:
  - **Character** (Character, Inventory, Party): your party standing together, drawn live, breathing and shifting
    their weight. A gold star on it when someone has a level or attribute points waiting.
  - **Guild & Followers** (or **Lair & Followers**; Guild, Followers, Land): your own people at home, drawn the same
    way, or the banner (the skull for a lair) when you have none yet.
  - **Adventure** (Map, Quests, Chronicle, Career): the borderlands around where you stand, with the roads, the
    villages and towns, and you as a pulsing marker; the number of active quests on it.
  - **Records** (Journal, People, World): the faces of the three people who think best of you.
  - **System**: saves and settings.
- A tile opens its group: chips along the top move between its pages, ← Menu goes back to the hub. A page asked for
  by name (C, I, J, M, N, a window going back to the menu, a link from one page to another) opens its group at it.
- **Back, everywhere.** Esc (or Backspace) and the right mouse button go back one step: a pop-up closes first,
  then a page goes back to the hub, and the hub or any other window closes. In a conversation they take its way out:
  Back to the last question, or Goodbye (also Leave, Never mind, Not now and the like) at the top; a conversation
  with no way out (a choice you must make) stays. A held finger is still a hold (it asks for more of a thing), not
  Back. In battle, right-clicking a skill tile still shows its card.

**The Character page, as bars**
- Along the top, the faces of everyone whose sheet you can see (you, your party, your own people at home), alive;
  a gold star on whoever has a level or points to spend.
- A card of the one chosen: their bust, name, race, level, build, karma, and XP, HP, MP and SP as bars.
- The six attributes and every battle stat (Damage, Defence, Magic defence, Accuracy, Evasion, Critical, Speed,
  Move, Technique, Fortitude, and Spell, Healing, Nature and Worship power, Presence, Regeneration, Counter and
  Bloodthirst for those who have them) are bars with no numbers on them. A bar is as long as the stat is strong
  against what a level-100 master of it has, and the stronger it is the more it shows: lit, then glowing, then a
  sheen running along it, then burning, with embers off its end. Each family of stat has its own colour (might,
  guard, arcane, holy, swift, fate). A green dot means passives add to it.
- **Tap a bar (or hold it) for the number**: a card with the value, what each passive adds, and what the stat does.
  The weapon, the off hand and the casting are small cards that open the same way; resistances and immunities are
  chips.
- The long lists are **boxes** that open one at a time below: Spells & skills (the shelf with its search, kinds and
  groups), Passives (searchable, each one's effect, the ones switched off and why), Classes (hold one for every
  level; all classes and requirements), Battle traits, Personality, and Deeds & crafts (the crafts as bars). The
  level-up choice, the Codexes, the Fall and the dice rows stay in the open.

**The other pages, trimmed**
- Every page keeps all it said before; what was a wall of text is now something to tap. Lists that run long are
  **boxes** that open one at a time, and a tile, bar or chip opens a small card with the whole of it.
- **World**: the nations as cards of bars (tap one for its ruler, numbers and story). Boxes: News, Going on now,
  Relations (chips coloured from At war to Allied), Your standing (a bar each way from the middle, red for bad, green
  for good; tap for the number), Teams of E-Rantel, Off the story, Rumours, and Coming events with spoilers on.
- **People**: everyone you have met as a tile with their face, attitude, romance, a pink bar for affection and a blue
  one for trust; tap for the numbers and what they remember of you. A search box once you know more than six.
- **Followers**: your creations against your limit as gems (tap the eye for the rules); the ways to create as tiles,
  lit when you can use one; tap one for who it is for, what it makes, the price or what you still need, and Create.
- **Chronicle**: the map with what you picked beside it on a wide screen; the story as a strip along its days, the
  event now (or next) in view; what the marks mean as a row of marks (tap the eye for the whole of it).
- **Land**: hands, wages, store and raid risk as tiles (tap for the whole of each); your people, each day's yield,
  the store, the guild and the works as boxes; on an empty lot every building is a tile, lit when you can build it,
  and a tap shows its price, materials, what it makes and Build here.
- **Journal**: how far the game has come as a ring, with a bar for each part of it (tap the ring for what 100% is, a
  part for what is done, left and missed); the journal itself a day at a time, the days as a strip (a star on a day
  with something important), newest first, and a search through every day.
- **Guild**: base, party size, NPC level budget, upkeep and treasury as tiles (tap for the whole of each); the rooms
  as tiles, lit when you can build one, gold once built, with a tap for what it does and Build; the members as faces;
  the quick commission form in a box of its own.
- **Party**: a card for each of you with their face and health; Character, Equipment, Auto-equip and who commands
  them in battle on the card, and the rest (Wait here, Follow me, Go home, Join your guild or lair, Dismiss) under
  More.
- **Career**: Rank and lands, Trade, Service (and the Tomb, once it knows you) as buttons along the top, one shown
  at a time; the page remembers which, and a counter that sends you to your shop opens Trade.
- **Lair**: party size, beds, food, how many are kept in line, how widely it is talked about and the level budget as
  tiles (tap for the whole of each; the eye by its name for how a lair is ruled); The ranks, Rooms, The hoard, Your rule
  and What happened as buttons along the top, one shown at a time. Each room is a tile (gold when dug to the full, blue
  while it is being dug); a tap shows what it does and takes, with Dig it out and Hire hands.
- **Quests**: each quest shows its title, who gave it, when it is due, how far along it is, where to go and any race
  against another team; tap the title to read the request itself. Abandon is a small button in the corner.
- **A quest that is late fails** (js/sim/dues.js). A quest with a due date can be done until the end of that day; you are
  told the day before and on the day itself, and the card and the panel under the clock show it in red. After that it
  leaves your log. A guild request costs 2 standing with the Adventurers' Guild; an errand for the Tomb costs as much
  favour as it would have earned (3 to 5); one of Lupusregina's orders costs 12 and counts among the three failures she
  allows; an army order costs 3 merit. Giving one up costs the same. **Work that is done and only has to be reported never
  fails.** Goods handed to you for a delivery go back. Requests from people you know have no due date. The days of a guild
  request start when you take it. In an online world, time that passed while you were away is not counted. Quests that were
  already late in an older save had their days given back once.
- One right-click does one thing: with a card open it closes the card, and the page stays.

**Menus keep your place**
- Every menu tab, window and page remembers where you were in it, and which sections you had unfolded. Spending a
  point, equipping, buying or picking a race no longer throws you back to the top; switching tabs and back, closing
  an item's window, pressing Back, or closing the menu and opening it again all return you to the same spot. A tab
  remembers each page in it on its own (each character's sheet, each creation form, each plot of land); a window is
  known by its heading (a shop, the Settings, a venue's room); each step of character creation keeps its own place.
  A new message always opens at its start.
- 42 canon events run on their own schedule, starting the day you arrive: the knights' raids on frontier villages,
  Carne and Gazef, the Sunlight Scripture, Momon and Nabe in E-Rantel, Hamsuke, Clementine and the Dance of Death,
  the Shalltear incident, the lizardmen war, the Re-Estize capital troubles, the Katze Plains massacre (around day 160),
  the founding of the Sorcerer Kingdom (around day 170) and the reformed Adventurers' Guild after it.
- Events happen off-screen if you are elsewhere (you hear about them later as rumours, and they appear in the
  chronicle). If you are present, several play out as scenes — Hollin and Carne raids, Ainz's arrival at Carne, the
  Sunlight Scripture, Momon at the inn, Hamsuke, the ambush of the Swords of Darkness, the cemetery outbreak,
  the bandit hideout, the god battle, the lizardmen defence, Cocytus, the Katze spectacle — some with battles you can win
  or lose. The people in a scene stand where you can see them. On a slope, by a ledge or near water, each one is placed
  on the nearest dry ground in your line of sight, and the camera turns to the first of them
  (`tests/scene_actors.test.mjs` checks this on rough ground across the map).
- **What you do changes what comes after** (`js/sim/director.js`). Each event checks what it needs before it
  happens as in the story: who must be alive, who must be there, and how the events before it went. When
  something is missing it goes another way, and the events that follow it go another way too.
  - **Clementine and the Dance of Death:**
    - **Where she is before it:** on days 0 to 5 she is out at one of the dead places each day (two spots at the
      edge of the Katze Plains, and E-Rantel's cemetery). She minds her own business and fights only if you start it.
    - **Beat her** (there, or at the Bareare shop on day 6 at about 7:30 pm) and you choose: **kill her** (what she
      carried is yours) or **let her live**. Spared, she gives up her part in the story to hunt you. She comes for you
      every day from the next one on, three times in all, never in a town, three levels stronger each time. Drive her off every time
      and she gives up: if you lead a guild she asks to join it, and comes with her own two stilettos (one in
      each hand, as in the anime, each striking on its own: see A weapon in each hand), armour, a morning star for the undead and her
      martial arts; if you do not, she leaves the borderlands. You can kill her at any of those times.
    - **With her out of the story, Khajit comes for Nfirea himself.** His men take the boy from the shop, and the
      Swords of Darkness die there all the same, at the hands of his undead, unless you are there. Without the Crown of
      Wisdom that only Clementine carried, the rite is the lesser one: hundreds of the dead rise, not thousands.
    - **The night at the Bareare shop** (day 6 at about 7:30 pm; the clock on screen calls it Day 7). *Take part* when
      the event comes up and you are in the street when the Swords of Darkness come out of the shop backwards, bleeding,
      with Clementine (or Khajit, two cultists and a zombie) after them. Fight, and the four of them fight beside you.
      **Win and they live.** Lose, run or walk away, and they die there. Beat Clementine and Khajit's men still take
      Nfirea out of the back while you fight; beat Khajit there and nobody is taken. With Nfirea in your party or dead
      they come all the same and find nobody.
    - **The Swords of Darkness join your guild, all four together** (`js/game/owed.js`), but only if you saved them that
      night. From the next morning they come up to you and ask. You need **a guild** and **land of your own** (the
      charter you buy from the Mayor of E-Rantel or the city's clerks). Without both they tell you what is missing and
      come back when you have it. Say *Not now* and any of them will still say yes when you ask. They go to the guild's
      house, or as many as your party has room for come with you: Peter (Fighter 9), Lukrut (Ranger 8), Ninya (Mage 8)
      and Dyne (Druid 8), looking as they do in the world.
    - **Hiring them away** also keeps them alive: talk to Peter Mork in E-Rantel before the herb trip leaves (day 4,
      8 am) and pay three times Nfirea's fee (45 gold). They take your job out of town and come back on day 7. But you
      did not save their lives, so they do not ask to join.
    - **Kill Khajit first** in the **Crypt under the Cemetery** (down the stairs in the old mausoleum in
      E-Rantel's cemetery; he and his cultists are there until the night of the rite, and a rumour of lights in
      the cemetery points there from day 2). There is no Dance of Death. Clementine still takes Nfirea, and Momon
      brings him back from her before dawn.
    - **Kill both:** a quiet night, and Momon is not promoted.
    - **Keep Nfirea with you in your party:** Clementine waits up to two days for him to come home. If he does
      not, she leaves without him, and the rite is the lesser one.
  - **Brain Unglaus:** he teaches the Samurai class, so he can be beaten but never killed by you. Beat him and he asks
    to join your guild or your lair. He can be fought where he teaches as well as in the cave:
    - **Up on the hill above the Hillside Cave**, 5:30 am to 12 pm and 4 pm to 10 pm, until the night of day 11.
    - **Down in the cave** with the Death Contract the rest of the day. Beaten there, the cave can be your lair as well.
    - **At Gazef Stronoff's house in Re-Estize** from day 14, until the city falls (day 252). At first he can't draw
      his sword, and won't fight or join anyone: help him find his nerve, or wait for day 58.
    - Ask him "Would you come and fight for me?", or challenge him. A fight with him costs none of his trust, is no
      crime, and can be tried once a day. Lose, and you are badly hurt.
    - Once you have beaten him, or helped him pick up his sword again, he comes whenever you ask him, without another
      fight. So with no guild or lair yet, beat him first and ask him when you have one.
    - What he remembers of you, his trust and anything he asked you to do come with him, and he still teaches.

    Refuse him and he goes back to where he was, and the story goes on as before. In your guild but not your party, his story plays out without you. In
    your party, he asks you to come with him to his events: back to the Death Contract's cave the night Shalltear
    comes, the raid on the Eight Fingers in the capital with Climb and Sebas, and the Katze Plains beside Gazef.
    He joins with his katana, mithril chain shirt, ring and amulet, and his martial arts.
  - **The cave:** if you kill Brain's company but not all of it, Shalltear kills the rest and nobody flees to tell
    of her. If you break the whole company, she finds the cave empty.
  - **The Wise King of the Forest:** beat it before Momon comes (day 5, 2 pm) and you choose. With a guild it
    begs to serve you as "Hamsuke" and joins it; you can also let it go (it flees into the deep forest) or kill it.
    Once Momon has tamed it, it no longer yields. Either way Momon finds an empty hollow, and with the forest edge
    left without a master its monsters come out stronger and in greater numbers (two more bands, three levels
    higher, one more in each).
  - **Hamsuke in your guild** is a magical beast, not one of the peoples, and fights as itself: Bite, Tail Lash
    and its Aura of Despair, with the Wise King's own stats at its level. Its sheet says so ("Magical Beast · Wise
    King of the Forest") and shows the stats it fights with. The attribute points it earns count in battle as they
    would for anyone of its level: Constitution its HP, SP, defence and fortitude; Strength (or Dexterity, the
    higher) its damage and technique; Dexterity its accuracy, evasion and speed; Wisdom its magic defence; Charisma
    the hold of its fear. Its personality counts too (Loyal to a fault's defence, a glutton's HP). It wears no
    person's gear (no weapon, armour or ring will go on it), and anything a beast had on from an older save goes back
    into your pack when you load. Every beast or undead you make for your guild works the same way, and its sheet
    names its kind (Beast, Undead, Demon...) (rpg/character.js attrGain, equipProblem; tests/monster_companion.test.mjs).
    Its class cards speak of its own kind too: they say "As a Magical Beast" (a wolf or other beast's say "as a
    beast"), never "As a Human", and the Magical Beast feature for each class family it has levels in counts in
    battle, as a race's does for a person (tests/magical_beast.test.mjs).
    **It learns its classes as anyone does** (game.js monsterAlly; tests/beast_classes.test.mjs). Every skill its
    classes teach is its to use in battle beside its own attacks: Cleave (from Warrior), Shield Bash (from Knight),
    Light Healing (from Cleric) and so on. Their passives count, and so do their battle
    traits. Its class cards show what is **Next** at the coming level, as anyone's do, with "(no hands for it)" by
    anything it could not do. **Whoever has no hands learns a form of their own of each skill** (js/data/paws.js;
    tests/paws.test.mjs): claws, teeth and tail strike the blows, the hide counts as the armour and the bulk as the shield. A
    Knight's Shield Bash is a Brow Bash, Heavy Armour Training a Hardened Hide, and "weapon damage" reads "claw and
    bite damage". The numbers are the same as anybody's. Only what is done with a bow, a gun, a whip, throwing blades, war fans, a
    flask, an instrument or two weapons at once is beyond them; in battle these are greyed out with the reason. The damage on its cards is
    counted with the body it fights in. **It can take the Magical
    Beast racial line:** Magical Beast (Tail Swipe), then Elder Beast at level 25 (Sovereign Roar), with the branches
    Warbeast (Savage Maul) and Sage Beast (Mana Flare), the same line a Magical Beast player has (character.classRace).
    Its sheet lists what it fights with: its own attacks, what its classes taught it, its passives and its traits.
  - **Momon's herb trip** is an event you can go and watch as it happens. Stay close to his party for too long and
    Momon warns you off; do it again and he and Nabe fight you (they knock you down, they do not kill you). If
    Nfirea or Momon thinks well of you, you can ask to come along instead.
  - **Shalltear:** beating her counts as killing her. Ainz Ooal Gown raises any of the Tomb's people who die, a day
    or two later. After he has raised her, and half a day of planning, the Tomb comes for you: Shalltear first, with
    two vampire brides; survive her and Albedo comes three days later with two Death Knights; then Cocytus.
  - **Carne's reward:** if you fought the knights beside the Emmots or rode with Gazef against the Sunlight
    Scripture, Ainz Ooal Gown gives you two of his red healing potions that night (in person if you are at Carne,
    otherwise he leaves them with the village chief).
  - **Shalltear at the cave:** if you could beat her there, she would go home hurt. Then there is no World Item, no
    vampire hunt (Igvarge lives) and no battle in the sky. Momon is made adamantite after the capital instead.
  - **The Wise King gone with Momon** (tamed as in the story): the forest's southern edge near Carne has one more
    band of monsters about.
  - **The Third Battle of Carne Village** (day 155, between the muster and Katze): Prince Barbro brings his army to
    Carne to take it from the Sorcerer King. You see his men come up the south road, his herald at the gate and his
    soldiers closing round the palisade, then choose: go out of the south gate and fight, watch from the palisade,
    or leave. The fight is a field battle like the war's (both lines under banners, morale, routs), with Carne's
    villagers with their bows and Enri's goblin troop beside you. Partway through, Enri blows the second Horn of the
    Goblin General and her goblin army comes up behind your line: Goblin Heavy Infantry, the Goblin Archer Corps,
    Goblin Mages, Goblin Clerics and Redcaps, stronger than any of the prince's men. Afterwards you can look for the
    prince and find Lupusregina Beta standing over him. The army camps east of the village from then on, and its
    Strategist, a Redcap and a heavy infantryman live at Carne. It goes another way if Enri is dead or travelling
    with you (nobody blows the horn), or if she never blew the first horn (this one calls only the troop she should
    have had). Then you have to hold the gate until the prince gives up. Hold it and Carne stands; lose, or stay out
    of it, and his men sack the village.
  - **Others:** Hollin saved; Enri's parents saved at Carne. If Gazef is dead, the Sunlight Scripture finds nobody
    to kill and nobody duels the Sorcerer King at Katze. If Enri is dead or away with you, nobody blows the goblin
    horn. If Zaryusu Shasha is dead or away with you, the lizard tribes fight the first army divided and lose more.
  - **People you take with you:** an event that needs someone travelling with you waits for them to come back,
    then goes ahead without them.
  - **What follows changes too:** the chronicle, rumours, what people say, Momon's rank and the Bareares' shop all
    follow what actually happened.
  - **Where you see it:** the World tab lists *Where your world has left the story*. With spoilers on, *Coming
    events* also says what each one turns on.
  - **What is this game's own:** every outcome that is not the story's (the lesser rite, the rescue, Momon made
    gold, the Bareares staying, the divided tribes, the hunt that never was), and the crypt's guards. Also all of
    these, which the story does not have: Clementine's days at the dead places, sparing her, her revenge and her
    joining; Khajit taking Nfirea himself; hiring the Swords of Darkness (and the fee), saving them at the shop, and
    their joining a guild (their classes and levels are this game's own); Brain, Hamsuke and
    Clementine joining a guild, and their class levels; Brain unkillable before Katze; Momon warning you off and
    fighting you (his level here, 45, is a guess); the stronger forest; the Tomb's revenge and its order
    (Shalltear, Albedo, Cocytus), the day or two before the dead are raised, and the half day of planning; and the
    two red potions as Ainz's reward. (Ainz raising Shalltear is the story's, volume 3; who else he raises, and
    when, is this game's.)
- **Events that last** (`js/sim/spans.js`; tests/spans.test.mjs). Nine of the story's events are spans, not moments.
  Each opens when the event it starts from has happened and closes at its end: another event, a condition of its
  own, or its time running out. While one is open it holds something in the world, people talk about it, and the
  World tab lists it under *Going on now* once you have heard of it (or with spoilers on).
  - **The hunt for the vampire** (from the guild sending its teams north to Momon's adamantite plate).
  - **War on the great lake** (from the first army to Cocytus): food and arms are dear at Green Claw.
  - **The burned streets of the capital** (from the night of the demons to the rebuilding on day 110).
  - **The levy for the Katze Plains** (from the muster on day 150 to the battle):
    - about half the ordinary men of E-Rantel, Hollin Hamlet and the Waystation (farmers, villagers and labourers)
      go with it;
    - nobody of yours goes: not your party, guild, lair, spouse or sweetheart, nor anyone keeping a shop, in an
      adventurer team or giving you work;
    - the army buys up grain and arms, and E-Rantel's prices climb;
    - at the battle about half of the men die. Six in ten die if Gazef Stronoff was already dead, four in ten if you
      stood in the Royal Army's line that day;
    - the rest walk home over two to seven days;
    - a lord who sent men from their lands loses some of their people's goodwill.
  - **The levy comes home** (ends when the last man who lived is home).
  - **E-Rantel under the Sorcerer King** (from the cession to the guild's reform, three weeks at most):
    - over the first five days some of the city's ordinary people leave: merchants, villagers, labourers, clerks,
      barmaids and adventurers not in a team;
    - how many turns on three things: whether Momon ended the Dance of Death as the story has it, whether he was
      made adamantite for the vampire, and whether you are one of the city's own (its people think well of you, 40
      or more) and were there when it was ceded. Four in ten leave if none of these hold, one in eight if all do;
    - at the close a quarter to seven in ten of them come back, and the rest are gone for good;
    - fewer come back if Guildmaster Ainzach is dead. In that case nobody takes up the Sorcerer King's plan, and the
      guild's reform does not happen.
  - **War in the Holy Kingdom** (from the Great Wall's fall to Jaldabaoth's end) and **the Sorcerer King in the
    Holy Kingdom** (from the day he goes to the day he comes back): see *The Holy Kingdom* below. That he fell
    there shows only once you have heard of it.
  - **War with the Re-Estize Kingdom** (from the Sorcerer Kingdom's declaration to the royal capital's fall): see
    *The Kingdom's fall* below. No wagons come from the west, and goods from the west run short in E-Rantel.
  - **What people say:** who went with the levy, who is walking home, who died at Katze and who left the city.
  - **What is the story's:** the levy, its losses at Katze, the cession, the city's fear and the guild's reform.
  - **What is this game's own:** who goes and who leaves, how many die or come back, the days it takes, what
    happens to prices, and the guild without Ainzach.
  - **An older save** loaded after a span has come and gone closes it quietly and changes nobody.
- **Seeing the story's events as they happen.** The clock runs as it always does, and the story's events come at
  their times. The moment one you could see begins, and not before, you are asked, wherever you are. It opens with its
  people coming on and talking, and comes to a head within half an hour of game time (a minute or so of play):
  - **Near it** (within two and a half times the distance that counts as being there, and never less than 150
    paces), the game stops and asks there, as below.
  - **Anywhere else**, the **Chronicle** opens on it (below): go, and it takes you there at once, with no time
    passing on the way; or let it happen without you; or decide later (it waits for you for an hour, then goes on
    without you).
  - **Busy when it comes** (in a fight, a scene, the Tomb, on the long road, riding with a wagon), you are asked
    once you are free, for up to 12 hours after its time; after that it has gone on without you. Whenever you say yes,
    it plays from its first moment as you get there. (One that goes on for hours, as the workers' raid does, is found
    as it stands.)
  - **Asleep**, you are woken the minute it begins (Sleep together in a shared world ends then too).
  - When it also concerns you, you are told why (sim/live_events.js INVOLVES):
    - you are part of it by the story (you started out at Carne's forest edge, or by the great lake; you serve in the
      army at Katze; Clementine knows your face), or
    - someone travelling with you or of your guild is part of it (Enri or another of Carne's people for the raid on
      Carne; Nfirea or the Swords of Darkness for the herb trip and the night at the shop; Brain for the cave, Six
      Arms and Katze; a lizardman of the lake for its two battles), or
    - you carry something it turns on (the Crown of Wisdom, for Clementine's night and the Dance of Death), or
    - you have done what lets you be part of it (you were at Carne when the knights came, for the Sunlight Scripture;
      you know Nfirea, for the herb trip; you heard about the lights in the cemetery; you crossed swords with the
      Death Contract; you went into the brothel with Sebas and Climb, for Six Arms; your guild rank, for Momon at the
      inn and the battle in the forest; the Green Claw count you a friend; you know Hekkeran or Arche of Foresight,
      or rode out of Arwintar with the workers, or serve the Tomb, for the workers' raid).

  Which reason counts for which event is this game's own. Asked near it, the choices are:
  - **Take part** (or **Stay and take part** if you are already there): you are there at once, looking at it, and it
    plays out around you on the game clock. Its people walk in and talk (their lines show as subtitles
    at the bottom of the screen), the fighting is real fighting you can join, and its choices come at its turning
    point. Walk away before that and it goes on without you, to the end it would have had. Once it is over, its
    people leave as the story has them: after the Sunlight Scripture, the angels, the casters, Gazef and his men are
    gone from the field the moment the scene closes, not left standing about.
  - **Finding them:** if whoever it follows is a way off, you are told how far and which way, a gold arrow on the
    mini-map points to them, and gold dots are its people.
  - **Put it off, said no, or walked away?** Come to where it happens while it is going on, and it is put to you again
    there.
  - **Carry on as usual:** it happens without you, and you hear of it later.
  - **Let the time pass until it is over:** the clock runs on until it has happened, and you are told what came of it.
    Unavailable in co-op. Use Sleep together to request a shared time skip.
  - Events you can watch this way: the raids on Hollin and Carne, the Sunlight Scripture, Momon at the inn, Momon
    and the Wise King of the Forest, the night at the Bareare shop, the Dance of Death, Shalltear at the Death
    Contract's cave, both lizardmen battles, the Six Arms night in the royal capital
    and the Katze Plains, and the workers setting out from Arwintar and going into the Tomb.
  - An event in a foreign city (the Six Arms night, the workers setting out from Arwintar, the Sorcerer King in Feo
    Jera) is put to you wherever you are too: the Chronicle takes you into that city. An event that comes after
    another is not put to you until that one is over.
- **The Chronicle** (menu tab, or N; sim/chronicle.js, this game's own). The story of Ainz Ooal Gown as a map of
  where and when its events happen, and a way to get there:
  - **The story's events** are marks on the borderlands map at their places (an event in another land is drawn at
    that land's road end): red is now, gold is next, brown has happened (brighter where you were there). Spoilers
    off (System), what is to come after the next one is not named. Under the map, the whole story in order.
  - **Go there now:** to an event that is due or going on, at once, with no time passing on the way (into a foreign
    city if it happens there).
  - **Go to the next one now** (by yourself only): the time until it passes, and you are there as it begins. In a shared world the clock is everyone's, so it comes at its time; you can travel to where it happens.
  - **Travel** to anything else on it: people whose door is still open (green diamonds: Brain at the Hillside Cave
    or on the hill above it until Shalltear comes there, the Wise King of the Forest until Momon comes for it, Zenberu at Dragon Tusk until
    the lizardmen are subjugated), your quests (numbered circles), places you have been (squares), and the lands
    beyond the map (blue triangles). There is no walk, but the time the walk would take passes (a hurried 700 paces
    an hour on foot, twice that riding your horse; a land beyond the map takes its days on the road, your rations,
    and maybe trouble on the way, as a journey always has). In a shared world travel happens at once, as all travel
    there does.
  - **Mentors** you have heard of or met are stars on it (blue: base jobs, gold: advancements, violet: racial lines; the
    larger ones have something for you now). Pick one for what they teach, where and when they are to be found, what
    comes next with them, and Travel. One in another land is a star beside that land's triangle, and named on its card.
    Nobody who is gone, or has nothing more to teach you, is marked.
  - Not from inside the Tomb, on the long road, in a fight or a scene, while riding with a wagon, or from your land.
  - The staging and every line spoken in them are this game's, written to the story's events; none is quoted.
- **Ainz versus Shalltear** starts at 9 PM on Day 15 in the northern Great Forest of Tob (585, 128).
  Travel there on foot or horseback. Level 40 is required. Aura and Mare admit Trusted Agents and
  Honoured Servants of Nazarick. Other visitors may turn back or challenge the twins, who attack
  enemies of Nazarick on approach. The story resolves at 10 PM and leaves a burnt clearing even if
  you missed the duel.
- **Music: the recorded score** (this game's own; made for it with ElevenLabs Music, `tools/music/gen.mjs`, from the
  descriptions in `js/audio/score.js`). 31 orchestral tracks in `music/`, chosen by what you are doing
  (`js/audio/score.js` pickCue, played by `js/audio/scoreplayer.js`):
  - **The title** has its own main theme.
  - **Places:** the borderlands by day and by night, the Great Forest of Tob, the Katze Plains, caves and crypts,
    Carne and Hollin, E-Rantel, the Royal Capital, and the Tomb's halls.
  - **Fights, by kind:** three field battle pieces that take turns (a new fight takes the next one), two boss pieces,
    a story-fight piece (a named foe, a duel, an event's battle), a fight in the Tomb, a fight with the dead, the arena,
    and the war.
  - **Characters' themes,** when you fight them or talk with them: the Sorcerer King (also the Throne Room), the
    Tomb's Guardians and servants, Gazef, Clementine (and Khajit), Brain, Jaldabaoth, Renner, Hamsuke.
  - **Stingers:** victory, defeat and a level gained, with the music dipping under them.
  - Each track is crossfaded into the next a few seconds before it ends (skipping its quiet lead-in and ringing
    close), loudness is evened out between tracks, and a place you leave picks up where it was when you come back.
  - Places and themes still to be recorded (the Empire, the Holy City, the dwarves, the Council State, the lizardmen's
    lake, the mountains, the long road, inns, E-Rantel at night, the Tomb's Ninth, Fifth and Sixth Floors, more
    battle, boss and story pieces, Six Arms, the lizardmen, the Blue Roses, the Theocracy) borrow the nearest
    recorded music until they are made (`FALLBACK` in score.js).
  - Settings → Sound → Music switches back to the simple tunes the game makes itself; your own tracks (below) always
    come first, and the game's tunes play wherever a recorded track will not load (offline).
- **Custom music** lives under Settings → Manage soundtrack. Import MP3, OGG or WAV and assign the
  tracks to a location, character, battle, cinematic or cinematic phase. Each assignment has its own
  loop, start time, volume and crossfade. Select **Publish to game** on an assignment to commit the
  track and its settings to the repository. Players receive shared tracks after GitHub Pages deploys.
  Local imports and unpublished edits stay in the current browser profile.
- **The Six Arms night** (the royal capital, day 57, from about 21:20; sim/director.js six_arms, game/scenes.js
  s_six_arms). In the capital that night, once the brothel raid is over, you hear that the Eight Fingers have taken
  a girl to get at the old man who keeps her, and told him to come to a warehouse in the Warehouse District alone.
  Go, and it plays out there: the four of Six Arms waiting inside the warehouse with Tuare tied to a chair; Zero and
  a girl in a maid's dress waiting in the lane outside; two guards at the door; Sebas Tian walking up with Climb,
  the thief Lockmeier and Brain Unglaus, putting the guards down and going in alone. At the turning point you choose
  one of three:
  - **Go for the girl with Climb and Lockmeier:** she is Succulent, wearing Tuare's face. A battle beside Climb and
    Lockmeier against him and two Eight Fingers men. Win and he lies in the mud with his thumbs tied; lose and they
    finish it without you.
  - **Stand with Brain against Zero** (alone, if Brain is dead): a battle against Zero (level 32 here), with Brain
    beside you if he is there. Win and Zero is on one knee when the warehouse door opens; lose and Brain steps in.
  - **Go into the warehouse behind Sebas,** and watch from just inside the door.
  - Whichever you choose, the night goes on around you: Sebas kills the four inside one after another, Climb and
    Lockmeier beat Succulent (if you did not), and Sebas walks Tuare out into the lane, where Zero comes at him with
    everything he has and dies of one kick. Then Sebas takes her away. Tuare remembers you afterwards on the Ninth
    Floor of the Tomb. Brain dead, or travelling with you outside the capital, and it goes the same without him.
  - **Canon** (the novels' volume 6; season 2 of the anime): Zero has Tuare abducted to bait Sebas; Sebas, Climb
    and Brain go to the Six Arms' compound; Sebas kills the four of Six Arms waiting for him at the warehouse
    (Peshurian, Malmvist, Edström and Davernoch); Succulent, disguised as Tuare, is beaten by Climb and Lockmeier;
    Zero faces Brain; Sebas comes in with the rescued Tuare and kills Zero with one blow (a kick) that Zero's full
    strength could not touch. The fan wikis disagree in places about who fought whom where, so the split here
    follows the [Overlord Wiki's Six Arms page](https://overlordmaruyama.fandom.com/wiki/Six_Arms); see also its
    [volume 6](https://overlordmaruyama.fandom.com/wiki/Overlord_Volume_06) and [Sebas
    Tian](https://overlordmaruyama.fandom.com/wiki/Sebas_Tian) pages and [Zero's
    entry](https://anibase.net/en/character/mzxOj/Zero).
  - **This game's:** that it is the same night as the brothel raid, an hour after it, and the hour; the warehouse
    and the lane, who stands where and every line; the guards at the door; your three ways in and their battles;
    Succulent's two men; the levels and builds of all six of Six Arms, Climb (14) and Lockmeier (20); their looks
    (Succulent in a maid's dress, as the story has him that night, Zero bare-armed with inked beasts, Davernoch as a
    robed lich); and Tuare remembering you. In the books Climb fights Succulent more than once in this arc; here it
    is the one fight in the lane.
- **Work with the Tomb's own people** (data/tomb_missions.js, game/tombmission.js; tests/tombmission.test.mjs). Nobody of
  the Tomb is ever recruited for good. Thirteen of them take you along on a piece of work once they trust you and the
  Tomb thinks well enough of you: Yuri, CZ, Solution, Entoma, Lupusregina and Sebas (200 favour with the Tomb, and
  40 of their own trust), Cocytus, Aura, Mare, Shalltear, Demiurge and Pandora's Actor (400, and 60), and Albedo (600,
  and 80). All of it is from their own menu: inside the Tomb, and for Lupusregina in Carne.
  - **An hour with them**, once a day each: an hour goes by, and they trust you 4 more. Each order of the Tomb's you
    carry out also wins 4 of Lupusregina's trust.
  - **"Is there any work we could do together?"** Two pieces of work each, by turns. They join your party (it needs a
    free place) and fight as themselves, with their own full powers and at your orders, and the place is marked on the
    map: go there through a Gate, or by your own way, within two days. The foes' level lies between your party's and
    theirs. Meanwhile they are off their floor, and whoever is asked for them says so.
  - **When it is done** they go home through a Gate: 15 or 20 favour, coin, and 8 more trust (3 if they went down on
    the way to the win). Beaten, out of time or sent home, the work fails for 5 trust. One at a time, once a day each,
    and not on days when the story has orders for them. They never fight in an arena or on the Ranked Ladder for you.
  - Narberal is left out: she is on the road as Nabe. The errands are this game's own, not the story's.
- **Mind Control: the Downfall of Castle and Country out of battle** (rpg/mind.js, game/mindcontrol.js;
  tests/mind.test.mjs). While you, or anyone in your party, wear the dress and its one use is unspent, everyone you
  talk to has one more option: **Mind Control**. Out in the world, in the cities and inside the Tomb.
  - **The roll** is shown before you try: 60%, plus 1% for each level the wearer is above them (minus 1% for each level
    below), plus 1% for each point of the wearer's Charisma over 10 (minus 1% under it), never under 10% or over 95%.
  - **It works once, ever,** and the try is spent whether it takes or not. In battle the dress keeps its own power.
  - **Taken, they join your party**: no trust, no guild and no lair, only room in the party. People with classes come
    as themselves, with their gear; those who fight with powers of their own (Gazef, Climb, the Tomb's people) keep
    exactly those: no experience, no points to spend, none of your gear.
  - **They never trust you while it lasts.** You can talk to them, but nothing you say moves them, and they cannot
    join your guild or lair, or be courted.
  - **It ends** when they go down in a real fight, when your side is beaten in one, or when you let them go. Practice
    bouts, arenas, tournaments, the Ranked Ladder and duels to the first to yield do not break it. They live, they
    remember all of it (trust −40), their gear goes with them and yours comes back.
  - **Never on** Ainz, Momon or Albedo, on anyone with a World Item equipped (the option says so; that is every Floor
    Guardian but Victim and Gargantua once Ainz has armed them, after Shalltear; the World weapons count
    as World Items, and one that was taken off them no longer shields them), on children, on your own people, or on people of or travelling with another player.
  - **On the Tomb's people:** trying it on one of them makes you the Tomb's enemy there and then, whether it takes
    or not and however well you stood with it (the option warns you first). Its shadows come for you at once and keep
    coming; inside the Tomb, its defenders come on the spot. Whoever of them was out on work with you goes home. If it was
    Shalltear, Ainz arms his other Guardians with World Items on the spot. The one
    you hold is missing from their floor, and still goes free when they fall. With Shalltear
    under control nobody goes to the Death Contract's cave and there is no World Item for her to meet; with Cocytus,
    the Tomb sends only its army and its terms to the lake.
  - **Canon:** the dress takes one mind, whatever their strength or wards, and it took Shalltear's. **This game's:**
    the roll, the single use, and that a fall in battle ends it.
  - To make this possible, **Shalltear** can now be met in the Great Hall of the Second Floor and **Demiurge** in his
    study on the Seventh when their day has them there, and the Tomb's people you attack inside it fight with their own full
    kits (several used stand-in bodies before).
- **Zenberu Gugu** (the Dragon Tusk, on the Great Lake; game/tombmission.js, data/tomb_missions.js FRIENDS;
  tests/tombmission.test.mjs). He is their chief, and nobody can recruit him: he does not leave his tribe behind (the
  owner's rule, #410).
  - **Sparring.** Talk to him and challenge him: single combat, you alone against him, to the first to yield. Nobody
    dies of it, and nobody is wounded by it (Injured, below). One bout a day, and win or lose he trusts you more for it:
    +15 trust if you win, +8 if you lose. It is the only challenge on his menu, though he teaches the Monk's
    advancement too: the teachers' own challenge, which costs trust, is not for him.
  - **Work together.** At 60 trust he goes out looking for a bigger fight with you, as the Tomb's people do (Work with
    the Tomb's people, above): trolls at the fish traps, something with teeth in the forest, raiders from under the
    mountain, by turns. He joins your party until it is done, fights as himself at your orders, and walks home to his
    tribe. It pays coin, a better name among the lizardmen and 8 more trust (3 if he went down in it, and then he is hurt
    for a day; 5 less if it fails). One piece of work a day, one at a time with the Tomb's, and it costs no favour of
    the Tomb's and earns none.
  - He keeps to the lake on the days the story needs him there (31, 33 and 36), and once the tribes are the Tomb's he
    will not go anywhere with its enemy.
  - On day 31 Zaryusu Shasha comes to the Dragon Tusk and fights him for the tribe (see *Zaryusu's single combat with
    Zenberu*, below); after that fight he is sore for a day.
  - Whoever recruited him before this keeps him.
  - **Canon:** chief of the Dragon Tusk, a bare-handed monk, epithet "Rampaging Giant Arm"; level 18 (lizardman 5;
    Fighter 1, Monk 10, Single Blow 1, Ki Master 1); Zaryusu beats him in single combat and so brings the Dragon Tusk
    into the alliance ([anibase](https://anibase.net/en/character/ly08b/Zenberu-Gugu),
    [MyAnimeList](https://myanimelist.net/character/132825/Zenberu_Gugu)).
  - **This game's:** that anyone can challenge him, one challenge a day, the trust and everything he goes out to do with
    you. His great right arm is drawn 1.4 times the size of his left; how big it really is, the sources found do not say.
- **More of the story's people who can join your guild** (data/story_recruits.js; tests/recruits.test.mjs). These
  already live somewhere in the world; joining moves them to your guild's house, and they keep what they
  remember of you.
  - **Zaryusu Shasha** (Green Claw, on the Great Lake; tests/zaryusu.test.mjs). A traveller before he was anything else.
    Ask him to travel with you: he comes once he trusts you (30 trust: talk with him, bring him gifts) and you lead a
    guild or a lair, but only while the tribes are still their own. Once the Tomb has taken the lake (day 37, or when
    you see it happen) he cannot be recruited any more. Whoever joined you before stays. He brings Frost Pain (or a steel longsword, if Frost Pain is yours already). Gone
    with you, nobody waits for him at the lake: the Dragon Tusk keep to themselves, the tribes meet the first army
    divided, and he is not among the champions who face Cocytus. The Chronicle marks him, and the day it will be too late.
    - **This game's:** that he leaves the lake at all, what he asks for it, and his 14 levels (Fighter 9, Lizardman
      Warrior 5).
  - **Foresight** (the Singing Apple Pavilion, Arwintar): Hekkeran Termite, Imina, Roberdyck Goltron and Arche Eeb
    Rile Furt. On day 88 a noble of the Empire hires several worker teams for a tomb nobody has explored in the
    Kingdom, and Foresight take the job; on day 95 the teams set out; on the night of day 99 they go into the Great
    Tomb of Nazarick and none of them come out. Left alone, that is what happens. Every way of changing it is played
    out in the world, with the teams there as people in the street, at the camp and on the sand:
    - **Hire them away** (days 88–95, while all four are in Arwintar): talk to Hekkeran and pay them more than the
      noble does (150 gold). They go off on your job and come back on day 101, when the other teams are known lost.
    - **The morning they set out** (day 95, 05:30–06:00, outside the Singing Apple Pavilion in Arwintar; put to you
      if you are near the Pavilion, or anywhere in the city if you know Hekkeran or Arche): Heavy Masher, Tenmu, Dragon Hunt and Foresight gather in
      the street with their horses. When they are about to leave you can *warn them off* (a chance from your Charisma,
      Persuasion, whether you have seen the Tomb yourself and how much Hekkeran likes you; a servant of the Tomb who
      talks them out of it loses 10 of its favour); *pay them* there and then; *ride out with them* (four days on the road to their
      camp on the grass south of the Tomb, where you arrive on the evening of the raid); or let them go.
    - **The night they go in** (day 99, 21:00–22:00, at the Tomb's doors; put to you if you rode with them, if you
      serve the Tomb, or if you know Foresight and are near). At the camp Dragon Hunt stay up top to look for another
      way in; the rest walk up to the mausoleum, three skeletons come out at them and Gringham breaks the first with
      one blow; then the doors. At the doors you can **follow them down** (with them if you rode out with them), or
      **keep back**. Down the stair, on the First Floor, the teams split up and Imina finds a bare room; step in after
      Hekkeran (or call him out, and the floor takes you all anyway) and the trap drops you all on the sand of the
      Sixth Floor's Amphitheatre in front of the master of the Tomb, with Aura and Mare. He asks who sent you.
      - *Let Hekkeran answer:* he lies that the master's old friends sent them, and the master flies into a rage. *Tell
        him the truth first* (a noble of the Empire paid for it), and he gives you the first blows. Or *draw steel* at
        once.
      - **Stand with Foresight** and he puts his staff away, takes up a sword and a round shield, and fights you as a
        warrior, with no magic at all (level 100). You and the four of them fight him together.
      - **Beat the warrior** and he shows you what he is. You may ask for a moment first, to heal and drink your
        potions on the sand; then you fight Ainz Ooal Gown as himself, with everything he has.
      - **Beat him again** and he is defeated, not killed. Albedo, Shalltear, Cocytus, Demiurge, Aura and Mare all want
        your head for it, and he holds them off. You are the Tomb's enemy from then on, but he takes an interest in
        you: he spares Foresight and sends all of you out by Gate, to the grass in front of the Tomb, with your
        memories. No hunters are sent after you for that night alone.
      - **Lose either fight** and it is over: Foresight die, and you wake the next morning outside Carne Village with
        the night gone from your head. *Step away from them* instead and the same happens, whether you watch or not.
    - **They join your guild, all four or none** (`js/game/owed.js`), but only if you saved them from Ainz. They ask as
      soon as you are out. You need **a guild** and **land of your own**, as for the Swords of Darkness; without both
      they tell you what is missing, and come and find you when you have it. *Not now* leaves it open. Each comes with
      their own gear (Hekkeran with a blade in each hand). Hiring them away or warning them off keeps them alive and
      friendly, but nobody had to save them, so they do not ask to join.
    - **If you serve the Tomb** you cannot fight him. You can go with the workers to be rid of them, or for Foresight:
      - *Stand in the doors and tell them all to turn back* (one try). They hardly ever listen: 3 to 15% if you warn
        them (Charisma and Persuasion), 3 to 12% if you frighten them (Strength). If they do, Gringham, Erya and two of
        Heavy Masher are angry enough about the money to fight you. Win, and every team goes home alive, and Foresight
        owe you as if you had saved them from the master himself. Lose or stand aside, and they go in.
      - *Go down with them*, and on the sand **bargain with him** for their lives. It takes **500 favour** with the
        Tomb, and there is no luck in it. It costs none of the favour, and you stay his servant. With less he refuses,
        and they die.
      - Foresight ask to join a servant of the Tomb who saved them all the same.
    - **Late:** the doors stand open until half past one. Come up to them after the workers have gone down and you
      find the broken skeletons on the steps and Dragon Hunt's lanterns lying on the grass with nobody beside them.
      You can still *follow them down*: they have spent the time arguing at the first crossing, so you catch them up
      there and every way on is open. Nobody near the Tomb by half past one, and the night goes as the story has it.
    - **The Tomb's guest that night:** if you are still inside as its guest when it closes at ten, Lupusregina asks
      you down to the box by Message instead of sending you home (or you can go home).
    - **Serving the Tomb** (or wearing the Ring), Lupusregina finds you at the doors and takes you down by Gate to the guild's box over the
      Amphitheatre's north stands. You can *watch from the box* (+5 favour), *ask to go down and face them yourself*
      (a fight against the four of them; win it for +15 favour), or *bargain for them* from there (500 favour, as
      above).
    - Every fight you watch here is fought out on the battle screen, seen from where you stand (the wall of the sand
      or the box), not decided off-screen. He fights Foresight with the sword and the shield, standing still for his
      first two turns to let them come at him. Alone they are no match for him.
    - **The other teams, below.** At the first crossing on the First Floor the teams split up, and you choose whom to
      go with: Foresight (above), **Gringham's Heavy Masher**, or **Erya Uzruth's Tenmu**.
      - *Heavy Masher:* down the left-hand passage the youngest of them, Dolf, stops to dig the gilt off a carving.
        **Keep up with Gringham**, and a circle of light under your feet puts you and four of them in the Black
        Capsule on the Second Floor (Dolf is gone). It is a low room whose walls, floor and ceiling crawl with
        cockroaches, lit only by the one torch Heavy Masher get going, and Kyouhukou, its Area Guardian, sets six of
        his kin on you. You can **fight beside Gringham** (a real fight in that room, with everyone starting where
        they stand) or **put your back to the wall and watch** it fought out. If they lose, the master of the Tomb
        takes the night out of your head ("this one touched nothing") and you wake outside Carne. If they win, with
        or without you, he lets all of you go with the same forgetting, and Gringham and three of his men wake
        beside you. If you fought and won, you can instead **go on through the Gate to the Amphitheatre**, where
        Foresight are, and stand with them (the same after the fight beside Dolf, below).
      - *Dolf, the fifth man:* **hang back with him**, and the light takes the two of you to the Room of Truth: the
        ground floor of the Frozen Prison on the Fifth Floor (the two-storey house frozen over on the Glacier), a
        low lamplit room of dark boards with a long table with straps in the middle, racks of instruments, and four
        Torturers in hoods, black leather aprons and white masks. Neuronist Painkill sits in her chair at the end of
        the table and welcomes you. You can **fight beside Dolf** (against her and all four, seen from above with
        the house cut away over head height) or **get your back to the wall and watch** (then only her Torturers
        fight him, and she watches from her chair). If he loses, they strap him to the table and begin to sing, and
        heal him whenever he is about to die; the master of the Tomb takes the night out of your head and you wake
        outside Carne. If you win, or he does, he goes home with you, his memory taken, and the chronicle names him
        among those who came out. Alone against four Torturers he almost never wins.
      - *Tenmu:* the floor puts you on the Amphitheatre's sand with Erya and his three elf slaves. Aura sets Hamsuke
        on him if Hamsuke went to the Tomb with Momon (and is not dead or in your guild); otherwise she sets one of
        her wolves on him. You can **stand with Erya** or **stand back by the wall with the elves and watch**. If he
        loses, he screams at the elves to heal him, they laugh, the beast finishes him, and Aura keeps the elves. If
        he wins, Aura sends him to sit by the wall to be sent home without his memory. Then, if Foresight came down,
        they drop onto the same sand and their part plays out as above; if not, nobody else comes.
      - *Serving the Tomb:* from the guild's box you can also watch Erya's fight, and Lupusregina will take you by
        Gate to the bars of the Capsule's door to watch Heavy Masher, or into a corner of the Room of Truth to see
        where the fifth man went, before it is Foresight's turn.
      - However it goes, you wake the next morning outside Carne. Whoever wakes beside you is named, and on day 101
        Arwintar hears which of the teams came home.
    - **Dragon Hunt, on the grass.** If you kept back at the doors (or stayed up top with Parpatra), you see what
      happens to the fifth team. Parpatra's five search the grass with lanterns for a second door. Then two of the
      Pleiades, Yuri Alpha and Entoma Vasilissa Zeta, come out of the doors, and eight Nazarick Old Guarders climb
      out of the ground, four in front of the old men and four behind. You can:
      - **run to them and fight beside them** (a real fight on the grass, with everyone starting where they stand);
      - **watch it from the camp** (fought out on the battle screen without you);
      - **keep out of it** (it plays out as the story has it);
      - or, if you serve the Tomb, **fight on the skeletons' side**.

      If Dragon Hunt win, the maids go back in and the old men go home; the chronicle has them in Arwintar on day
      100. Otherwise they die there and the maids carry them in.
    - **Without Foresight.** If you hire Foresight away or warn them off, the raid still happens without them. The
      other three teams go in, and you can still be there for all of it.

    - **Canon** (the novels' volume 7): Foresight is a worker team of the Empire, leader Hekkeran (who fights with
      two blades), Imina (his partner), the cleric Roberdyck and the magic caster Arche; they die in the Tomb with
      the other workers; Arche's family owes 300 gold coins and she meant to quit after that job and take her little
      sisters away ([anibase: Hekkeran](https://anibase.net/en/character/mOp5R/Hekkeran-Termite),
      [Overlord Wiki: Furt Family](https://overlordmaruyama.fandom.com/wiki/Furt_Family),
      [Overlord Wiki: Workers Invasion](https://overlordmaruyama.fandom.com/wiki/Workers_Invasion)).
    - **Canon, the raid:** the other teams are Heavy Masher, led by Gringham, who broke an undead with a single blow
      at the Tomb ([anibase: Gringham](https://anibase.net/de/character/mQdAe/Gringham)); Tenmu, led by Erya Uzruth;
      and Dragon Hunt, led by Parpatra Ogrion ("Green Leaf"), who stayed on the surface to look for a second way in
      ([Overlord Wiki: Dragon Hunt databook](https://overlordmaruyama.fandom.com/wiki/File:Dragon_Hunt_Databook.png),
      [Wikipedia: characters](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters)); inside, the
      teams split up, the Tomb's teleport traps carry them off, and Foresight end up in the Sixth Floor's arena in
      front of Ainz, where Hekkeran lies that Ainz's friends sent them and Ainz flies into a rage
      ([Overlord Wiki: Workers Invasion](https://overlordmaruyama.fandom.com/wiki/Workers_Invasion)). The noble's
      name is given differently by different sources, so the game leaves him unnamed.
    - **This game's own** (the owner's rules): that you can beat him, what he and his Guardians do about it, the bargain,
      turning the teams back at the doors, and Foresight joining you. In the story Ainz fights them to practise as a
      warrior, and all four die. The words are this game's own.
    - **Canon, the other teams' fates:**
      - Gringham and most of Heavy Masher were teleported into Kyouhukou's Black Capsule; one of them went to
        Neuronist Painkill's chamber instead, the Room of Truth in the Frozen Prison on the Fifth Floor, where she
        and her four Torturers question him, singing as they work and healing him so that it goes on
        ([anibase: Gringham](https://anibase.net/en/character/mQdAe/Gringham),
        [Overlord Wiki: Heavy Masher](https://overlordmaruyama.fandom.com/wiki/Heavy_Masher),
        [Workers Invasion](https://overlordmaruyama.fandom.com/wiki/Workers_Invasion),
        [Overlord Manga Chapter 63](https://overlordmaruyama.fandom.com/wiki/Overlord_Manga_Chapter_63),
        [Baidu Baike: Neuronist Painkill](https://baike.baidu.com/en/item/Neuronist%20Painkill/3442696)).
      - Neuronist Painkill is the Area Guardian of the Frozen Prison and the Tomb's interrogator: a huge grey
        bloated corpse-like body with tentacles and very long fingers with sharp nails, of a sexless race, who calls
        herself an "onee-san", a big sister
        ([MyAnimeList: Neuronist Painkill](https://myanimelist.net/character/132519/Neuronist_Painkill),
        [Wikipedia: characters](https://Www.Wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters)).
      - **This game's, of the fifth man:** his name (Dolf), that you can hang back with him or be taken to watch,
        the room's furniture and where it stands in the house, every line, the Torturers' look (the sources found
        give none), her and their levels and fighting, and that he can win and go home.
      - Kyouhukou is the Black Capsule's Area Guardian on the Second Floor: a cockroach about 30 cm tall that stands
        on two legs, with a small gold crown, a red cape edged with gold thread and a little sceptre with a white
        stone. The Black Capsule is a room packed with his kin
        ([anibase: Kyouhukou](https://anibase.net/en/character/ly0Zb/Kyouhukou),
        [Wikipedia: characters](https://Www.Wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters)).
      - Erya Uzruth was an arena swordsman whose team was himself and three elf slaves, set against Hamsuke as a
        test of her training. He begged the elves to heal him; they mocked him, Hamsuke crushed his face, and the
        elves kicked his corpse. The elves lived
        ([anibase: Erya Uzruth](https://anibase.net/en/character/mPoEz/Erya-Uzruth)).
      - Dragon Hunt were five. Parpatra Ogrion ("Green Leaf"), about 80, wore armour of green dragon scales. The
        Pleiades summoned eight Nazarick Old Guarders, caught the team front and rear and wiped it out, Parpatra
        holding off three at once, and the bodies were taken in and put to use
        ([anibase: Parpatra Ogrion](https://anibase.net/en/character/4nwEg/Parpatra-Ogrion),
        [Overlord Wiki: Dragon Hunt databook](https://overlordmaruyama.fandom.com/wiki/File:Dragon_Hunt_Databook.png)).
    - **This game's, for the other teams:**
      - which of the Pleiades come out (Yuri and Entoma), and that they go back in if the Old Guarders fall;
      - every level: Kyouhukou 32 and his kin, Gringham, Erya, the elves, Parpatra and his men, the Old Guarders,
        and Aura's wolf (the sources found give none);
      - the rule that anyone who beats one of the Tomb's own is sent home without their memory;
      - the teleport circle that puts Tenmu on the Amphitheatre's sand (where in the Tomb Erya died, the sources
        found do not say);
      - Aura's wolf when Hamsuke is not in the Tomb, and the elves staying with Aura;
      - the torch, the six roaches that fight, and the look of the other members of Heavy Masher, Tenmu and
        Dragon Hunt;
      - every line spoken.
    - **This game's:** the days and hours, the price, hiring them away, the morning in the street and everything
      said there, warning them off and its chances, riding out with them, the camp and where it is, the three
      skeletons and every line at the doors, the bare room on the First Floor, the guild's box and Lupusregina in
      it, telling the truth and asking for their lives (and its chances), standing with them or aside, the fight and
      how the master fights it, his letting anyone go and taking the night from them, waking outside Carne, a
      servant watching, fighting them or asking for the girl, the doors standing open until half past one for anyone
      late, the guest asked down to the box at closing time, and every favour and heat number. What happened to
      Arche in the story after the arena is not shown: the sources found did not settle it. Also this game's: their
      joining you and what they say, their classes, levels and looks (Imina drawn as a half-elf archer, which the
      sources found did not confirm), and Arche knowing Fly.
  - **Gondo Firebeard** (Feo Jera; he lodges at the Hammer and Keg and works a corner of the third forge on the
    smiths' row). Talk to him about runes; if you lead a guild, offer to back him and he joins it. At the guild,
    pay for his research (50 gold), and fourteen days later he can **cut a rune** into any weapon or armour you or
    your party carry or wear that a smith has tempered to +3: two ingots of the metal it was tempered in, the gold and
    silver for the inlay, and most of a day. A rune works as a fourth temper (+1 damage at the bottom and about 10%
    at the top of a weapon's range, or +1 Defence on armour), and it is the last: nothing goes past it. The story's
    own pieces and World Items take no rune, though they take a temper to +3 (see Combining gear).
    - **Canon** (the novels' volume 11, *The Dwarven Crafter*): a dwarf of Feo Jera, son of a master runesmith, who
      calls himself a "rune developer" though his own rune-cutting is below an apprentice's; runecraft is dying out;
      total level 11 (Weapon Smith 4, Armor Smith 3, Item Smith 3, Rune Smith 1)
      ([Grand Library of Nazarick](https://grand-library-of-nazarick.fandom.com/wiki/Gondo_Firebeard),
      [anibase](https://anibase.net/fr/character/1DZgk/Gondo-Firebeard)). In the story it is Ainz Ooal Gown who backs
      him and takes him to the Sorcerer Kingdom; that is in this game too (see *The Sorcerer King at Feo Jera*). Unless
      he is in your guild by then, or you talked him into staying, on day 179 he goes, and from then on he lodges at
      E-Rantel's fine inn and works at its smithy, the Sorcerer Kingdom's runesmith: he will talk runes with you, but
      no longer joins a guild.
    - **This game's:** where he lives and works in E-Rantel (the sources found do not say where the runesmiths
      went), his joining you, the research and its price and length, what a rune does and costs, and his
      classes (no smith classes here: Fighter 6 and Warrior 5, with a smithing skill of 40).
- **The Guardians as they look in canon** (render/guardians.js), each a model of its own, not a recoloured person:
  - **Demiurge:** a red pinstriped three-piece suit with peach lapels, white shirt and red tie, a pocket square,
    white cuffs and black gloves; black hair swept back, round spectacles over closed eyes, silver earrings, and a
    tail of lavender plates ending in a spiked tip. His **true form** has the same suit under a green frog's head
    (red slit eyes, a toothed grin, a pale throat, his tiny spectacles still on the snout, a black spiky crest and
    pointed ears), green clawed hands, and leathery bat wings on green bones with white claws at the wrists.
  - **Cocytus:** a towering insect warrior of pale blue ice: four arms (the lower pair holds a katana), a long
    plated tail with ice thorns, three blue eyes, mandibles, spiked shoulders, elbows and knees, frost on his
    shell, and the halberd Decapitation Fang.
  - **Shalltear,** in her three forms. Her **ball gown** is dark purple, with a white and pink petticoat, frills at
    the cuffs and capelet, a crimson sash with a bow at the hip, a bonnet with a great striped bow over a silver
    ponytail, and a black parasol, carried open over her shoulder: black and dark purple panels on black ribs,
    a crimson frill round the edge, gold tips and a crook handle. Her **Valkyrie armour** is crimson plate with round pauldrons,
    an owl-like helm with little white wings, clawed gauntlets, a long open-fronted pleated skirt, spiked greaves,
    great white feathered wings and the Spuit Lance (a violet orb in a cage, a long jagged blade). Her **True
    Vampire** form is gaunt and hunched in purple rags, with a lamprey's mouth (rings of teeth round a long red
    tongue), glowing red eyes, long lavender hair and tendrils floating round her, long claws, and blood-red
    flames.
  - **Albedo,** in two forms. In her **dress**: a white off-shoulder gown to the floor, long white opera gloves, a
    gold spider-web necklace over the collarbones, straight black hair to the hips, slit gold eyes, curled ivory
    goat's horns at the temples, and black feathered wings folded at her hips. In **Hermes Trismegistus**, her
    armour: layered jet-black plate with a line of violet light down the breastplate, a closed helm with her horns
    curling over it, tiers of tassets for a skirt, and her wings. Her weapon is a black bardiche with a crescent
    blade edged in violet (Ginnungagap, the World Item, in its battle shape).
  - **Aura Bella Fiora and Mare Bello Fiore,** the dark-elf twins: gold hair (hers short, his a bob), long ears, odd
    eyes (hers right green and left blue, his the other way about), a white vest edged in gold with the guild's sign
    over sleeves of dragon scale (red for her, blue for him). Aura wears white trousers, brown boots and a coiled
    whip, and carries a bow; Mare wears a short white pleated skirt, blue scaled stockings, a cloak of green leaves
    and an acorn on a chain, and carries the staff Shadow of Yggdrasil, black wood twisted round itself.
  - **Victim,** Guardian of the Eighth Floor: a pink, unborn-looking angel about a metre long, curled up with arms
    and legs folded, great dark eyes, a cord trailing below it, a ring of light over its head and two bare branches
    for wings. It floats.
  - **Pandora's Actor,** Guardian of the Treasury, made by Ainz himself: a face like a smooth pink egg with three
    black holes in it, a khaki-yellow officer's uniform with a high collar, silver buttons, a black belt and cross
    strap, breeches and tall black boots, and a peaked cap with the guild's sign.
  - **Gargantua,** Guardian of the Fourth Floor: a siege golem of grey stone thirty metres tall, a small head sunk
    between boulder shoulders, red eyes, and a red heart of light in its chest with red lines running out over the
    stone.
- **Gazef Stronoff** as the books describe him: a muscular man of about thirty, with a sun-darkened face lined with
  creases, short trimmed black hair and sharp black eyes. He wears plain plate armour and carries a sword, as he does
  when the nobles keep the Kingdom's treasures from him. His short black beard follows his anime design. His red cape,
  in the Kingdom's colour, is this game's choice.
- **Named people look the same wherever you meet them.** Before, the presets for Gazef, Momon, Nigun, Khajit,
  Brain, Sebas and Climb left sex and hair to chance. A battle or a scene could draw any of them as a woman, or with
  long curls, and nearly half did. Each now has a fixed sex and hair style; `tests/canon_looks.test.mjs` checks this.
  Brain's messy hair, Sebas's hair swept back and Climb's short hair are this game's choices, not checked against
  the books.
- **Blood Frenzy.** At the Death Contract hideout Shalltear walks out in her ball gown. Attack her, and when a
  blow takes her below 60% of her health she sees her own blood and loses herself: the gown tears, she becomes the
  True Vampire mid-fight (her model changes where she stands), and from then on she hits 35% harder, moves a step
  further, shakes off stun, sleep, charm, fear, slow and freezing, and every blow she lands heals her by a quarter
  of the damage. It happens once a fight. At the Tomb's watch she comes in her armour and stays in control.
- **Shalltear's own moves.** Wherever she fights (at the cave, leading the Tomb's watch, coming for you, or beside
  you at Feo Berkana) she has what she used against Ainz in the story: **Purification Javelin** (a javelin of holy
  light), the 9th-tier spell **Vermilion Nova**, and **Einherjar**, which calls up a double of herself as strong as she
  is but with none of her skills or spells. With those come her Vampire Charming Gaze, Blood Drain and Aura of Despair,
  and the True Vampire's Bloodlust. The names are the books'; the numbers are this game's: the javelin is 160% damage
  as holy damage at up to 6 cells, and the double comes once a battle and never
  fades: it fights on until it is destroyed, or until she falls.
- Approaching Nazarick is not free: a maid warns you off, and coming back brings out the Tomb's watch (see below).
- **Where people sleep.** Everyone who goes to bed lies down in a real bed, along it with their head on the pillow:
  their own if they have one (a couple, or a child with a parent, share one side by side, and never three to a bed).
  The smith, the priest, the guildmaster, the mayor and every innkeeper have a bed in the building they live in. The
  people who live at an inn take its guest rooms, two to a bed, an empty bed before a shared one, but never the room
  you have rented. Anyone left over (E-Rantel's copper-plate inn houses twenty-odd adventurers and mercenaries)
  sleeps sitting up, chin on chest: at a table first, then against the common room's walls, one to a place. Nobody
  sleeps stretched out on the floor. A sleeper is asleep either way: they don't see your crimes and you wake them to
  talk. The innkeeper's own bed is not one of the rooms you can rent.
- **Nobody stands inside anybody else.** The day's routines send many people to one spot: seven to one table of an
  inn in the evening, a yard's labourers to its work spot, a couple to their counter. Each of them now gets a cell of
  their own.
  - Whoever is already standing there keeps the spot.
  - Indoors, each of the others takes the nearest free cell within four paces, on the same side of every wall. Out
    in the open, they take one within two paces.
  - Nobody stands in a pot or a sack of grain; a chair is fine.
  - A sleeper keeps their bed or seat, and your clerk keeps the place behind your counter.

  Anyone who still ends up inside another person steps aside: two townsfolk share the step, and a companion at your
  heels gives way to them. Someone walking past, lying in bed, asleep in a chair, talking to you or minding your shop
  stays put, and nobody is pushed into a wall.

**Character**
- Creation in six steps: identity, race, first steps (a first skill of your race's and a weapon), point-buy attributes, appearance, origin.
  You can begin as any of the sixteen base classes, or with none yet (see *Classes* below).
- **Attributes** (each 8–16 at creation, 6 points to spend, more for lowering others; every 2 points is a modifier):
  Strength gives melee damage, forcing locks and facing people down. Dexterity gives bow and gun damage, accuracy,
  evasion, critical chance and turn speed. Constitution gives HP, stamina, a little defence and fortitude (stun,
  poison, bleeding, rooting, blinding and slowing land less often). Intelligence gives arcane magic and its MP,
  and the damage of a staff (and how well weapon techniques take hold with one in hand), whoever holds it: a staff no
  longer uses Strength, and Dexterity still aims it.
  Wisdom gives divine and nature magic and their MP, magic defence (spells hit for less, as damage × 22 ÷ (22 + magic
  defence), and fear, charm and sleep land less often), trap spotting and insight. Charisma gives prices, persuasion,
  and in battle the force of the fear, charm and taunts you put on foes, a bard's songs and the damage of a bard's
  instrument. Defence, fortitude and magic defence count only a positive modifier, so 8 gives the same as 10 there.
  The creation screen says the same.
  - **Points you spend later add damage too (#402).** You earn a point every fourth level. Each one spent on the attribute
    an attack or a spell uses makes that attack or spell deal 3% more damage (Dexterity 2%, since it already gives
    accuracy, evasion, speed and critical chance), on top of what the attribute itself gives: Strength or Dexterity for
    most weapons, Intelligence for arcane magic and staffs, Wisdom for divine and nature magic, Charisma for a bard's
    songs and instrument, either Intelligence or Dexterity for Trap Trick's cards, either Wisdom or Charisma for a
    Spiritualist's worship. Only spent points count, not what you began with, what classes grow or what gear adds. It is
    damage only: healing, HP and the odds of a debuff are as they were, and Constitution gives what it always gave. It
    holds for everyone who spends points: companions, hired people, the ladder's fighters, and a monster in your service.
    Touch an attribute on the character sheet to see how much your points give.
- **Appearance** is designed on a live 3D figure: drag it (mouse or finger, anywhere off the panel) to turn it. It
  is shown in what you begin with, and every colour row changes what you see on it: the Clothes colour shows
  on plain clothes, a robe, vestments, a gi or silk, as the shirt under a hide jerkin and as the padded sleeves under
  a samurai's mail; armour keeps its own colour (tests/creation_preview.test.mjs). There are five groups. Every
  choice is drawn, and a test builds a figure with and without each one and checks that it changes.
  - Body: skin (bone, plating, scales, hide or gel for the races that have them), five heights and four builds.
  - Hair: 14 colours and 13 styles; for men, six kinds of facial hair.
  - Face: 10 eye colours, an odd second eye, freckles, a scar over an eye or on the cheek, face paint, spectacles and
    earrings.
  - Race: a demon's horns and tail, an angel's wings and halo, a werewolf's tail, a dragonoid's scales, a dullahan's
    collar, a minotaur's horns, a beastman's mane and markings, a bafolk's horns, a birdman's beak and wings, a naga's
    scales, a quagoa's claws and a zern's wing cases.
  - Clothes: 15 colours for the shirt or dress and 8 for trousers or legwear.
  A race without hair or a face (skeletons, insectoids, automatons, minotaurs and the like) gets only the rows that
  fit it.
- **Women of every race** (this game's own designs; render/people.js, render/folk.js FEM_WEAR and FEM_HAIR;
  tests/fem_looks.test.mjs) look like women of their own people. Each has a softer face (lashes, a fuller mouth; an
  automaton's face plate gets painted lashes and lips), a narrower waist and a bust, and the broad peoples (dwarves,
  orcs, ogres, trolls, minotaurs, quagoa, brain eaters, death knights) have a woman's build of their own, broad but
  not a man's. Horns are smaller
  on a bull woman, and a goat woman has no chin tuft unless you give her one (a Beard row for bafolk women). An
  automaton, doppelganger or death knight woman may have hair (a Hair row with None first). Beasts keep their fur and
  manes: no human hair. What she wears out of armour suits her people: a dress for humans, elves, dwarves and most
  others; a gown for vampires, angels, fallen angels, ghosts, demons and brain eaters; a wrap of hide and cloth for
  the wild peoples (orcs, goblins, ogres, trolls, lizardmen, beastmen and the like); a bound top and hip cloth for a
  naga; and for a succubus a short laced bustier skirt with stockings and long gloves, the cut her silk finery takes
  too. The Clothes rows are named for what they colour (Dress and Legwear, Gown, Wraps, Outfit and Stockings and
  gloves, Top and Hip cloth).
- **Walking in a long skirt.** In a gown, robe or dress to the floor or to mid-calf, the stride is shorter and the
  knee bends less, and the skirt swells out front and back with each step, so the legs move inside it instead of
  coming out through it; only the feet show at the hem (render/models.js SKIRT_STEP; tests/skirt_walk.test.mjs
  measures every voxel of the legs through a whole walk and run). Short skirts and trousers keep the full stride. Picking a race rolls a random look that can use every option.
- **Looks follow the race.** Hair colours, eye colours, skins and face details are each race's own: elves get silver,
  gold and green-tinted hair and leaf-green or violet eyes, dark elves silver, white and lilac hair, dwarves copper
  and iron-grey beards, vampires red eyes and pale skin, demons gold or ember eyes and red, charcoal or mauve skin,
  and so on; a slime gets no freckles or face paint. 28 races also get a row of their own: a
  demon's horn shape, an angel's one to three pairs of wings, ear shapes for elves and goblins, tusks for orcs and
  ogres, a lizardman's crest, an insectoid's feelers, a dragonoid's horns, a slime's core, a skeleton's bones
  (clean, cracked, mossy or charred), a zombie's stitches, fangs, a minotaur's nose ring, an automaton's joints, a
  brain eater's feelers, a doppelganger's face, a troll's nose and warts, a beastman's kind (lion, tiger or leopard),
  a bafolk's horn shape and beard, a birdman's crest, a naga's scale pattern, a frost giant's rime, a quagoa's ore
  sheen and a zern's feelers. These rows are this game's own designs, not canon, except where a canon character
  shows the race's look.
- **The Dullahan's head.** In *Overlord* a dullahan is not headless the way the folk-tale rider is: Yuri Alpha, the
  dullahan battle maid, wears her head on her neck, held on by her choker, and can take it off. So a Dullahan's head
  sits on its collar by default, as hers does. The Race row also lets you carry it in your arm or have it float
  above the collar; those two are this game's own.
- 37 races, every one of them open at creation (see *Classes* below) (Human, Half-Elf, Elf, Dark Elf, Dwarf, Goblin, Orc, Ogre, Minotaur, Troll, Beastman, Bafolk, Quagoa,
  Frost Giant, Naga, Zern, Lizardman, Birdman, Werewolf, Dragonoid, Frost Dragon, Magical Beast, Vampire, Skeleton, Zombie,
  Dullahan, Death Knight, Ghost, Demon, Succubus, Angel, Fallen Angel, Insectoid, Slime, Brain Eater, Doppelganger, Automaton). Each
  has its own stats, resistances, immunities, weaknesses (e.g. undead and sunlight, holy damage, poison immunity)
  and how society treats it. Race traits are all real rules: elves get +10 evasion in battles fought in the forest,
  goblins are harder to notice and hit 15% harder from behind or from hiding, lizardmen swim 60% faster, and
  vampires drink 10% of the damage their weapon hits deal and regenerate 1% of max HP each turn in battle.
- **The sun on the HUD.** A vampire (Vampire race) standing in daylight under open sky is weakened: -15% damage and
  defence. While that is so, a sun icon shows under your coin: "Sunlight: −15% damage and defence". Go under a roof
  or into shade, wait for night, or wear a hood or helm that hides your face, and it goes. With the hood on, the icon
  turns grey and reads "Hooded from the sun". A vampire in your party who is weakened gets a small sun beside their
  name. A Daywalker (True Vampire class) never sees it. In battle the same thing is the Sunlight status.
- **True Vampire** is the vampire's last racial class: one level, opened only when Vampire, Blood Knight, Blood
  Magus and Night Stalker are all at 5 (the owner's rule). With it come two passives (Vampire race, True Vampire):
  **Daywalker**, the sun no longer weakens you (no more -15% damage and defence outdoors by day, and the Sunlight
  spell cannot leave you weakened; holy and fire still hurt as before), and **True Immortality**: once a battle, when
  you die you rise at once with full HP, but for the rest of that battle you have only your plain attack, moving,
  waiting and potions (no spells, scrolls or active skills; passives still work). Being erased (Longinus, a Black
  Hole) is not a death you rise from. An older save with True Vampire above 1 gets those levels back to choose again.
- The eight races added from the books and the battle maids:
  - **Half-Elf:** +1 attribute point at creation, +5% experience, +4 accuracy, mind effects 10% weaker.
  - **Werewolf** (like Lupusregina Beta): +1 move in battle, +5 accuracy, regenerates 2% of max HP each turn, and
    its weapon hits heal it for 5% of the damage they deal (gun shots and arrows too; nothing from the undead or
    constructs). Regeneration always gives back at least 1 HP while you are hurt, so it works from level 1.
    **Festering** (a debuff, below) stops regeneration of every kind while it lasts: the passive kind (a race's, a
    class passive's, gear's) and the Regenerating status a heal over turns puts on (Regrowth, Blessed Rest, Mending
    Prayer, Bolster, Song of Rest...). The battle log says so each turn, and every such skill says it in its text. A
    burn doesn't: it only burns.
  - **Dragonoid** (like Sebas Tian): +2 defence, +10% max HP, fire damage −25%.
  - **Slime** (like Solution Epsilon): piercing halved, slashing −25%, immune to acid, poison, bleeding and
    blindness, but cold hurts 50% more.
  - **Dullahan** (like Yuri Alpha): undead, +4 accuracy.
  - **Brain Eater** (like Neuronist Painkill): mind effects halved, blunt damage +25%.
  - **Ogre:** +15% max HP and +1 defence, but mind effects 25% stronger.
  - **Minotaur** (from the Great Minotaur Nation): critical hits +15% damage, +10% max HP, darkvision.

  Every one of them has its own racial class line (two levels of the race, then two job-gated branches), its own
  feature for each class family, its own model, and townsfolk who react to it. Ogres can call their kin near the
  mountains like goblins and orcs; half-elves can be trained as apprentices.
- **The mountain, hill and forest peoples**, eight more from the books. The peoples and where they live are canon; the
  numbers, the class lines and how they look are this game's (each look is drawn from the books' few words):
  - **Troll** (Gu the War Troll's people, who held the east of the Great Forest of Tob): regains 3% of max HP each
    turn in battle, +10% max HP, darkvision, but fire and acid hurt 50% more. (The regeneration and the weakness to
    fire and acid are the folklore troll's, used here; the books' war trolls are big, armed fighters, and nothing
    found says they regenerate.) Drawn tall and heavy, with a long,
    hooked or bulbous nose, ears swept back to a point, a heavy brow and a mottled hide.
  - **Beastman** (the beastmen whose nation raids the Dragon Kingdom): critical hits +15% damage, +1 move, +4
    accuracy, darkvision. A cat's head (a lion's mane, a tiger's stripes or a leopard's spots) and a long tail.
  - **Bafolk** (the goat-headed tribes of the Abelion Hills, whom Jaldabaoth gathered): critical hits +10% damage,
    +1 defence, cold −25%, +5 evasion. A goat's head with swept, curled or long horns and a beard.
  - **Birdman** (Peroroncino of Ainz Ooal Gown was one): ignores height when moving in battle (it flies), +8
    accuracy, but blunt damage +25%. A raptor's head and hooked beak, feathers, wings at the shoulders, talons.
  - **Naga** (Ryraryus, who held the west of the Forest of Tob): swims 60% faster and water costs no extra movement
    in battle, poison halved, mind effects 25% weaker, cold +25%. A person to the waist and a serpent below it, so it
    cannot wear boots; the rest of the tail lies in coils behind.
  - **Frost Giant** (the giants of the Azerlisia peaks): +20% max HP, cold −75%, fire +25%, −6 evasion. The
    biggest figure a player can be (1.4 times a man; the books' giants are bigger still), pale blue, with frost or
    icicles in the hair and beard. Its lord class, the Giant Jarl, is named with this game's word.
  - **Quagoa** (the mole-people of the tunnels under the Azerlisia Mountains, at war with the dwarves): +2 defence,
    mining +25%, darkvision. A mole's snout and digging claws; fur can take the sheen of the ore it was raised on,
    as the books say quagoa fur does.
  - **Zern** (the hive-folk of the Abelion Hills, few of them male): +2 defence, +4 accuracy, mind effects 25%
    weaker, fire +25%, darkvision. A chitin head with great faceted eyes, mandibles and feelers, a pale ruff, and
    wing cases folded down the back.

  Each has its racial class line (the race, then a lord: War Troll, Beast Lord, Bafolk Lord, Sky Lord, Naga Elder,
  Giant Jarl, Quagoa Clan Lord, Hive Prince) and two job-gated branches with their own signature skills (Troll
  Crusher or Troll Hexer, Beast Reaver or Fang Stalker, Hill Raider or Hill Shaman, Sky Archer or Storm Caller, Coil
  Warden or Naga Sorcerer, Frost Reaver or Rime Priest, Ore Fang or Tunnel Shaman, Hive Lancer or Hive Singer); its
  own racial skills, each in a form for every calling; a feature for each of the seven class families; and its own
  starting kit (a naga's has no boots, a quagoa's has a pickaxe). Trolls and naga can call their kin in the Forest of
  Tob, trolls, frost giants and quagoa in the Azerlisia Foothills; the other four peoples' homelands are off the map.
  A hood hides a troll, quagoa or zern less well than a human-shaped body, and a giant, a naga or a birdman hardly at
  all.
- **A dragon, two of the dead and a devil**, four more. What each is in the books is canon; the numbers, the class
  lines and the rules marked below are this game's:
  - **Frost Dragon** (the frost dragons of the Azerlisia Mountains: Olasird'arc and his son Hejinmal held the
    dwarves' old capital, Feo Berkana): you play a young one. +3 Strength and Constitution, +20% max HP, +3 defence,
    cold 75% weaker, fire +50%, flies, darkvision, but −4 evasion. It is drawn as the dragon it is, on four legs
    (scales, underside, eyes and horns are yours to choose), and grows as it gains levels, to half again its starting
    size by level 25. A dragon wears nothing but two rings or amulets and holds nothing: it fights with its own claws
    and teeth (slashing, growing with its level, and monk training adds to them as to a fist). No job is closed to a body without hands, but
    it learns the claws-and-teeth form of each skill (js/data/paws.js), and a few are beyond it (character.handsNeed): what needs a
    bow (Aimed Shot, from Ranger), a gun (from Gunner), a flask (Acid Flask, from Alchemist), two weapons, or a lockpick.
    Those show "(no hands for it)" on
    the class cards and are greyed out in battle with the reason. Horses will not carry it, no disguise hides it, and townsfolk are terrified of it. Its line: Young
    Dragon (Rime Breath, a line of frost; Wing Buffet), then Dragon Lord at level 40 (Dragon Fear; Fortress), with
    branches Wyrm Ravager (Wyrm Rake) and Frostwyrm Sorcerer (Glacial Storm). Once it has a level of Dragon Lord it is
    drawn in the greater dragons' body (see The greater dragons, under Sound and look), in the colours you chose: about 2.1 m
    tall at its full growth, where a young one of the same growth stands 1.5 m (Detailed models only). A frost dragon
    lives about 1,500 years in this game's reckoning.
  - **Death Knight** (the undead knight Ainz makes with Create Undead: a tower shield, a flamberge, red points of
    light for eyes): +3 Strength, +2 Constitution, +10% max HP, undead (holy +50%, negative energy heals it, immune to
    poison, sleep, fear and bleeding). Two rules are the books' own: once a battle it survives a killing blow at 1 HP,
    and anyone humanoid and living it kills rises as a squire zombie on its side. It is drawn a head taller than a man,
    bulky, grey-skinned, with glowing veins if you want them. Its kit has an iron helm and an iron shield. Its line:
    Death Knight (Taunt; Undead Fortitude), then Dread Knight at level 25 (Raise Squires; Dread), with branches
    Flamberge Knight (Flamberge Sweep) and Grave Chaplain (Funeral Rite).
  - **Ghost** (one of the books' kinds of undead; where they come from in this game, the restless dead, is this
    game's): +2 Dexterity, +1 Wisdom, slashing,
    piercing and blunt damage halved, holy +50%, undead, flies, sneaks 20% more quietly, darkvision. No feet (it can
    wear no boots); below the waist it trails away into a wisp (long, short, or bound in chains) and its body (skin,
    hair and wisp) is drawn half see-through. The wisp stays under its clothes: under a tunic, leather or a short
    dress it hangs straight down inside and trails behind only below the hem; under a robe or a gown to the floor none
    of it shows. What it wears and carries is not: clothes, armour, a cloak, a crown, the
    chains of its wisp, its weapon and shield are drawn solid over it. Its kit is clothes, not armour. Its line: Ghost
    (Chilling Touch; Evasion), then Wraith at level 22 (Wail of the Dead; Mist Form), with branches Poltergeist (Hurl)
    and Phantom Caster (Soul Siphon).
  - **Succubus** (Albedo, Overseer of the Floor Guardians, is one: black wings at her hips, horns at her temples):
    +3 Charisma, +1 Dexterity and Intelligence, mind effects halved, holy +50%, flies, darkvision, and the Charm and
    Sleep she casts on a foe last a turn longer and **do not break when the foe is hit**: they last every turn they
    were given (from any skill; at most 4 turns, as no charm or sleep in the game lasts longer than 3 before
    Beguiling's extra turn). A cure or cleansing still ends them. Drawn with wings at the hips (black or a colour of your own) and
    curled, straight or small horns. A devil does not age. Its line: Succubus (Enthralling Kiss; Charm Gaze), then
    Queen of the Night at level 30 (Dream Feast; Fear Aura), with branches Dusk Knight (Wing Strike) and Tempter
    (Honeyed Lies).

  Each of the four has its racial skills in a form for every calling, a feature for each of the seven class families,
  a starting kit of its own, and its own lines from townsfolk who see it. None of the four can call kin: the frost
  dragons of the mountains do not follow a hatchling, and the dead and the devils have no homeland on the map.
  Sources for what is canon: [Overlord Wiki: Frost Dragon](https://overlordmaruyama.fandom.com/wiki/Frost_Dragon),
  [Dragon](https://overlordmaruyama.fandom.com/wiki/Dragon),
  [Dragon Lords](https://overlordmaruyama.fandom.com/wiki/Dragon_Lords),
  [Wild Death Knight](https://overlordmaruyama.fandom.com/wiki/Wild_Death_Knight),
  [Ghost](https://overlordmaruyama.fandom.com/wiki/Ghost), [Demon](https://overlordmaruyama.fandom.com/wiki/Demon),
  [anibase: Albedo](https://anibase.net/en/character/1JQMD/Albedo) and the
  [Wikipedia list of characters](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters).
- **Magical Beast** (the kind the Wise King of the Forest is: an animal in which mana has pooled over a long life,
  grown big, long-lived and able to speak; Hamsuke is the only one of her shape, so you are not drawn as her):
  +2 Strength and Constitution, +1 Wisdom, −2 Intelligence, −1 Charisma; shunned in towns; +10% max HP, +1 defence,
  +1 move, +5 accuracy, −3 evasion; mind effects 25% weaker; darkvision. It always fights with claws and fangs,
  which hit harder as it grows. No hands: it wears armour made into barding, rings and an amulet. As for a
  frost dragon, no job is closed to it, and only the skills done with something held (a bow, a gun, a blade, a flask,
  two weapons, a lockpick) are beyond it. It cannot ride a horse (but a Council broadback carries it)
  or wear a disguise. A Knight's Shield
  Bash it makes with its armoured brow, as a frost dragon makes it with a wing. It lives some 300
  years. Its line: Magical Beast (Tail Swipe; Guard at 3), then Elder Beast at level 25 (Sovereign Roar; Fortress),
  with branches Warbeast (Savage Maul; Whirlwind) and Sage Beast (Mana Flare; Magic Shield). Like the races above it
  has a feature for each class family, racial skills in a form for every calling, a starting kit and townsfolk's
  lines of its own. **Its look** (this game's own): a four-legged body with a fur colour, glowing mana markings,
  horns, ear and mane shapes and a tail of your choosing; it grows bigger with level, and barding you put on is drawn
  on it (render/beasts.js; tests/magical_beast.test.mjs).
- **Every race has a Unique race passive** (this game's own; data/unique.js lists them, rpg/racial.js makes them
  work in battle; tests/race_unique.test.mjs). Each is known from level 1 and shows on the sheet under
  "Unique race passive", on the race card at creation, and in battle. Some are always on; the ones marked *(use)*
  are used from the battle menu like a skill. In short:
  - **Humanoids.** *Human*, **Born Talent**: one of eight talents settled at birth (Born Leader, Iron Will, Quick
    Study, Prodigy of Arms, Deep Wellspring, Lucky Star, Item Affinity, Mana Sight). Story characters have only the
    talent their story gives them (Nfirea's Item Affinity, Arche's Mana Sight; Climb has none). Mana Sight shows a
    foe's caster tier on its card in battle. *Elf*, **Centuries of Practice**: +0.5% per use of a skill or spell, up
    to +15%. *Half-elf*, **Parley** *(use)*: talk a beaten humanoid foe into yielding. *Dark elf*, **Call of the
    Wild**: a beast of the land you fight on (wolf in forest, boar in the open, giant roach underground) answers
    once a battle. *Dwarf*, **Mountain's Root**: can't be pushed, pulled or thrown; +30% Defence after a turn
    standing still.
  - **Demi-humans.** *Goblin*, **Gang Up**: +10% damage per other ally beside the foe. *Orc*, **Warpath**: +5% damage
    per kill, up to +25%. *Lizardman*, **Shed Tail**: the first heavy blow of a battle takes the tail instead.
    *Ogre*, **Body Toss** *(use)*: throw an adjacent unit 3 cells. *Minotaur*, **Gore Charge**: +10% per cell run
    before a melee blow (up to +50%) and a knock-back. *Troll*, **Bottomless Gut** *(use)*: eat a body to heal and
    regenerate twice as hard. *Beastman*, **Blood Scent**: hurt foes can't hide; more move and damage against them.
    *Bafolk*, **Sure-Footed**: free climbing, no fall damage, double high-ground bonus. *Naga*, **Coil** *(use)*: hold
    and crush an adjacent foe. *Frost giant*, **Winter's Wake**: the ground it walks freezes and slows foes. *Quagoa*,
    **Ore-Fed Fur**: eat iron, mithril, orichalcum and adamantite from the pack (the item card's Eat button) for up to
    +10 Defence for good. *Zern*, **Hive Mark**: allies get +15 accuracy against a foe it hit.
  - **Heteromorphs.** *Vampire*, **Blood Pool**: drained blood past full HP is kept and spent below 30% HP. *Werewolf*,
    **Moon-Change** *(use; on its own at night)*: the wolf for 3 turns. *Demon*, **Soul Harvest**: every death nearby
    restores HP and MP. *Angel*, **Sheltering Wings**: takes a single-target blow for a more hurt ally beside it.
    *Fallen Angel*, **Wings of Ruin**: the Fallen Host at its side in every battle, and its wings lash back at a foe
    that hits an ally beside it (see *The Fallen Angel* below).
    *Insectoid*, **Molt**: once, at low HP, sheds every debuff and heals. *Doppelganger*, **Copycat** *(use)*: borrows
    a touched unit's race passive and best skill. *Automaton*, **Overclocked Core**: each turn it ends, a 30%
    chance of another straight away (up to 3 a round), each costing 10% of max HP and leaving it Slowed to the
    end of its next turn. One that cannot pay the 10% burns out and dies. *Dragonoid*, **Bloodline Breath** *(use)*: a cone of its scales' element. *Slime*, **Swallow Whole**
    *(use)*: a foe swallowed dissolves inside. *Brain eater*, **Brain Feast**: eating a mind shows every foe's next move
    on its card. *Birdman*, **Stooping Dive**: +40% and no counter after flying or from above. *Succubus*, **Fatal
    Allure**: humanoid foes nearby may not bring themselves to target her. *Magical beast*, **Mount** *(use)*: an ally
    rides on its back.
  - **Undead.** *Skeleton*, **Reassemble**: rises once with 30% HP if left alone. *Zombie*, **Rotting Bite**: bare hands
    only. A blow at arm's length with no weapon in hand (wraps and knuckles count, as for a monk), a bare-handed
    counterattack or fist skill, or any skill done with the hand itself whatever it holds and at any range (Grasping
    Hands, Grave Grip, Blight Touch, Chill Touch and the other grabs and touches) stops that foe healing or
    regenerating for 3 turns. Not a weapon's blow, nor a construct. *Dullahan*, **Head Watch** *(use)*: sets its head down to see and aim from it; nobody gets
    behind it. *Ghost*, **Possession** *(use)*: takes a foe's next turn. *Death knight*, **Undying**: once a battle a
    killing blow leaves 1 HP.
  - **Dragon.** *Frost dragon*, **Dragon's Hoard**: HP, damage, magic, Presence and Defence rise with the party's gold
    (+5% at 50 gold up to +25% at 1,550).
  - Some of these share an idea with a racial class skill of the same race; the race passive has its own name so the
    two are never confused.

**Classes**
- **You begin with a race and a class.** Every race there is, 37 of them (owner: "bring all of the races back to charactrer creation. ive changed my mind on
  ridding them from it"). Fifteen have a racial line of three ways, taught by mentors: Human, Elf, Dark Elf, Dwarf, Goblin, Werewolf, Dragonkin, Slime,
  Vampire, Skeleton, Zombie, Ghost, Angel, Fallen Angel and Automaton. Twenty-one have a shorter line that is in the blood and needs no mentor: an Orc is Orc Blood, then
  Orc Warlord, and with the right job class an Orc Raider or an Orc Blood Shaman too. A Half-Elf has no racial class and begins with a job. Any race can begin as any of the sixteen base
  classes below (a body with no hands, a Frost Dragon's or a Magical Beast's, cannot be an Alchemist, or take the advancements that are all bow, gun or war fan), at level 1, with no mentor needed for that one; or with "No class yet", in the race's own class. You choose the class's first skill from three,
  and your first weapon: any kind the class can use, 30 kinds in all, near and far (with no class yet: a dagger, shortsword, club, staff, shortbow or javelins; every class can begin with these too, and you
  stay trained in the one you began with). Your race's own class stays open.
- **Three steps: base (15 levels), advancement (10), true awakening (5).** Level 100 is still the most anyone reaches.
  - **Jobs.** Sixteen bases: Martial Artist, Ranger, Knight, Warrior, Swordsman, Lancer, Thief, Arcane Mage, Black Mage, Red Mage, Cleric, Druid, Seer,
    Bard, Alchemist and Engineer. Learn as many as you like. Each has three advancements, and each advancement its own true awakening: 48 of each. Your
    advancements all come from one base (you may take all three), and you have one true awakening.
  - **Race.** One line: your race's base, one of its advancements (three; a Goblin's are Hobgoblin, Cutthroat and Hexer), and that one's true
    awakening. Your body changes with it. The race's base needs no teacher.
- **"Reaches farther" is for everything you aim** (#488; js/data/reach.js). A passive that makes you reach 1 cell farther does it for every weapon, attack skill and spell you can aim at a foe from two or more cells away, and the skills' own cards show the longer reach. Only a passive that asks for a bow, a gun or a thrown weapon, and "Range (bows, guns)" on an item, are for the weapon alone. **High Ground** counts in the same way: against a foe at least 2 blocks lower, weapon, skills and spells do 15% more damage and reach 1 cell farther for every 2 blocks.
- **Every class teaches something at every other level:** a base class at 1, 3, 5 and so on to 15, an advancement at 1, 3, 5, 7 and 9, a true
  awakening at 1, 3 and 5. So do the short lines of the orcs, ogres, nagas and the rest.
- **You choose every skill and passive** from three. Nothing is rolled. If you know one of the three already, or have no hands for it, the class offers something
  else in its place (js/data/kits/spare.js), so there are always three. No option in a choice does the same as
  another, or everything another does and better, and that counts what stands in and what a race has of its own (#490). From the advancement on, men and women learn different skills.
- **Each race has its own choices in every base class.** Owner: "different races have different skills and passives on classes, on generic classes". In each of
  the sixteen, a race's first skill, first passive, a later passive (level 9; 7 for a Knight, 11 for an Arcane Mage) and the great skill at 15 have one choice of
  the three that no other race is offered: 2,296 in all, marked "Elf only" and the like on the card. A Goblin Knight, a Vampire Knight and an Angel Knight do not
  choose from the same three. A change of race changes what was the old race's own to the new race's in its place; anything else you chose stays. All
  thirty-seven races have them: a Half-Elf learns what an Elf does and a Hobgoblin what a Goblin does, and Hamsuke is offered the Magical Beast's (js/data/racekits.js,
  js/data/kits/race/).
- **No two class skills do the same thing with other numbers**, in the same class or in two different ones, and a price in health or another kind of weapon does not count as a difference (#491; only a spell and its own higher tier may). A stronger version of a skill always does something more as well (evasion, then evasion
  and a step further, then evasion and Haste for a friend), and at least six in ten of what a class teaches is taught by no other class. Some act only
  in a certain case: on a wet foe, at night, when you stand alone, when the last blow missed.
  - Where a skill speaks of a foe and was not aimed at one (a buff, a heal, a kill), it means the **nearest** foe. An area skill does it to every foe it hit.
- **A character from before this** is given what those levels now teach when the game loads. A window says who has something new, and you choose yours from
  three there and then; your companions' are chosen on their own sheets.
- **Mentors teach.** 109 people around the world each teach one class; Frieren and Rudeus teach one of theirs as well. Many carry on lives of their own, and
  the story can take them away.
  - People drop hints about who teaches what and where. A mentor you have heard of or met is marked on the map, and on the Chronicle's map, which can
    take you to them.
  - They want your trust first: at 0 they talk, at 10 they set you quests, and then a test. The teachers of the base classes begin at 10 with most strangers. A base asks one or two quests and an easy test, an advancement about
    three and a full one. There are twelve kinds of test besides a fight, and every one can be done on a phone. In "Hit the marks" a shot lands the
    moment you tap.
  - **The last test, for a true awakening, is always the same: you against the mentor, alone.** They fight with the class they teach, two levels below
    you (never under 25), and start a few paces in front of you. You pass by beating them, by taking half their health, or by still standing after 8 rounds.
    Nobody is hurt by it. You can try any test again at once, as often as you like, and a mentor's bout leaves your HP, MP and SP as they were before it.
  - **No quest of theirs has you wait.** They send you to look round a place for a few things that shine until you have seen them (a print, a
    dropped glove, a name cut in a stone), to go after something that runs on ahead of you (a hare, a fox, a cat, a crow, a bear, a grey horse
    that is not all there, a star that came down, a patch of loose dark), to ask people a question and hear what each of them says, or to
    fetch, fight, visit or choose. The map by the compass points at the next thing. A quest from before that had you stand somewhere for
    hours has become one of these.
  - One mentor teaches a class's whole line. If they die before your awakening, you can no longer learn it from them. The teachers of the bases are never lost.
  - Below 0 trust they refuse you, and at −50 they never teach you again. You can challenge a mentor, once a day; it costs trust, nobody dies of it, and losing
    leaves you injured.
  - Online, if another player has Frieren or Rudeus with them, the quest board teaches their class at once for platinum: 5 for a class, 20 for a true awakening.
- **Weapons and armour.** What you can use is everything your classes have taught you. Your main job (the base your advancements come from, or your highest
  base) decides the armour.
- **Companions, hired people and guild members** follow the same rules. The story's people know their own classes. Someone you create or hire can learn any
  class a mentor has taught you.
- **Your own people know who you are** (sim/mine.js, data/ownlines.js; tests/ownfolk.test.mjs). What someone is to you is
  read off your own game: whose land they live on, who made them and how, whose guild or lair they belong to, whether
  they joined you, whether you are married. They speak to you by it, and never with a stranger's lines.
  - **On your land**, the tenants, the steward and the housekeeper greet you as the one who bought it and built it: my
    lord or my lady (your title, if you have one), the lots, the raids, unpaid wages, the next building, the first days.
  - **Those you made** (a commission of the guild, one raised in a lair, an apprentice, an undead, a golem, a homunculus,
    a summons by pact, a brood...) know you for their maker, each way of making with lines of its own, and more by their
    traits, their work, their level, their race beside yours, and what you wrote about them.
  - **Your guild's and lair's members** know the master they serve; story people who joined you say it in their own voice.
  - **"Tell me about yourself"** says it plainly: the day you bought the land they live on, or the day and the way you
    made them. The line under their name says it too (Steward · Your land; Red Wings · Made by you).
  - None of them is afraid of what you are: a monster who owns the land is not "a monster" to its people, and pays no
    monster's price to them. You cannot pick their pockets, and attacking one asks you first.
  - **An heir** is told whose land it was and who made them, until they buy or make their own. In an online world
    another player's people are that player's, not yours.
  - Someone in your party who is one of these can be asked how things are, and about themselves.
- **Practice fights** (game/practice.js, ui/practicepick.js, data/practicelines.js; tests/practice.test.mjs). "Practice fight
  (nobody gets hurt)" is in the talk with anyone of your own people and with everyone in your party, also those with you by
  mind control or for a piece of work. Children, the frail, and tenants who fear or hate you do not take part.
  - **Who is in it is your choice.** The one you asked stands on the other side. Put anyone else on yours or theirs: you or
    not you, any of your party, and any of your own people awake within 60 blocks. One against one, your whole party
    against one, or two of yours while you watch; up to four a side (more if your party is bigger). It shows how the
    fight looks for your side. It remembers the sides for the next time you ask the same one.
  - **It leaves nothing behind.** Everyone goes in as a fresh copy of themselves: no wounds, no mana or item spent, no
    XP, no loot, no trust won or lost, whoever wins. Give the orders yourself, or start on Auto; Skip works from the
    first round, and Stop ends it at once. After 80 rounds time is called and the side in better shape has it.
  - In a small room the fight moves to the nearest open ground outside. Afterwards the one you asked has something to say
    about it, and you can go again with the same sides or others.
- **An end goal for someone you commission or raise** (Followers → Commission a guild member, Lair → Raise a member, the
  guild's quick form). The class list shows every base class that you, or anyone in your party, guild or lair, has learned.
  Under it you pick two true awakenings: one of the class's three and one of the race's three. Hold one down (or tap its
  *i*) to see its game plan, the road to it, everything the road teaches and which skills it would take. The form shows
  what they will be at the level you chose, and nothing in it is chance: the class to its true awakening, then the race to
  its own, then the class's other two advancements, then the classes known to yours that serve the goal best. Skills,
  attribute points and a plain first weapon suit the goal too. You can go through the skills once afterwards and change
  any of them. They are trained in the whole line as part of the commission, so only the base class has to be known.
  Levels nobody has a class for wait for you, and "I'll choose every level myself" leaves all of them to you. A race with
  no true awakening (an Orc, a Half-Elf...) takes its own short line instead. Someone you made before can be given an
  end goal on their character sheet: free, once, with all of their levels chosen again; after that, with levels that wait.
- **Guests** (Frieren, Trap Trick, Rudeus, Rimuru, Hellsing) have classes only they can take, and now grow to level 100. Trap Trick's cat and Rimuru's Tempest Dragon
  have lines of their own.
- **Changing your mind.** The Codex of Unmaking gives back your levels and keeps what mentors taught you. The Codex of Rebirth and the Seeds of the World Tree
  change your race to any other.
- **A character from before the class tree** keeps every level and chooses them all again: any class, with no mentor for those levels (an advancement still
  needs its base mastered). What they take stays theirs to learn; levels gained afterwards need a mentor for a new class. Gear, money, guild, land and companions
  stay, and the companions keep their levels. A character the change had put back to level 1 gets the levels back when the save loads. Their race
  stays what it was. The Guild's Dice of Renewal and Seals of Choice are bought back at full price.
- **The Bard, its songs and its gear**:
  - **No lock on gear, either way** (the owner's, #473). A Bard holds any weapon and wears any armour, and it all counts;
    anyone may play an instrument, hold war fans and wear a Bard's gear. What is left is what every class has: a level a
    piece asks for, and the training a class gives in weapons and armour (a Bard is trained with instruments, war fans and light armour).
    A Dancer's fan skills need war fans in hand, as a swordsman's need a sword.
  - **A Bard's gear** (this game's own, all invented; data/gear.js, tests/bard_gear.test.mjs). Over thirty-five
    pieces from level 1 to the end, all raising Presence. A Bard is a support unit, so the gear is built for
    songs and Presence, not for fighting or standing in the line:
    - **Instruments are two-handed weapons**, so no shield and no second weapon beside one. They are **weak to
      strike with**: even the best, untempered, does less than a plain wooden club, and none gives defence,
      evasion, accuracy or critical hits. The smith tempers them (+1 to +5 damage) and works affixes into them like
      any weapon, and as they take both hands each affix counts twice. What an instrument is for is its Presence and its battle trait, which
      helps a Bard's songs. **Their damage comes from Charisma**, melee or ranged, whoever holds one, and so
      does how well weapon techniques take hold with one in hand; Dexterity still aims them:
      - **strings** (lute, tavern fiddle, fine lute, Wayfarer's Cittern, Moonwood Lute, Swansong Lute) bring
        **Encore**: a song with a cooldown of 2 or more comes back a turn sooner, except sleep, charm, stun and
        fear songs. Swung like a club, in melee.
      - **pipes and flutes** (shepherd's pipes, Silver Flute, Windsinger Flute) bring **Carrying Note**: an aimed
        song reaches one cell further. A flute is a stick in the hand: melee.
      - **drums** (tambourine, tabor, Thunderskin Drum) bring **Resonance**: a song's ill on a foe lasts a turn
        longer, never sleep, charm, stun or fear. The tambourine and tabor are beaten on one foe in melee; the
        Thunderskin war drum is too big to swing and strikes from range (3 cells) with a boom of sound.
      - **harps** (lyre, Travelling Harp, Starstrung Harp) bring **Harmony**: a song heals 30% more and its
        regeneration is 30% stronger. Too awkward to hit anyone with, a harp strikes from range (lyre 3 cells,
        the big harps 4) with a plucked note of sonic force.
      Instruments are drawn in the hands: lutes and fiddles, flutes, pipes, drums, lyres and harps each have
      their own shape, and the ranged ones loose a glowing note at their target.
    - **Clothes for every slot, light on protection:** doublet, slashed silks, troupe coat, court livery and the
      Maestro's Regalia for the body; feathered cap, plumed hat, Velvet Masque (cannot be charmed) and the Golden
      Voice Circlet for the head; motley cloak, Performer's Cape (cannot be silenced) and Peacock Mantle; kid and
      virtuoso gloves; dancing shoes and stage boots. None gives more than 4 defence or 3 magic defence, below
      the plain cloth and leather of the same level.
    - **Trinkets for both accessory slots:** Troubadour's Ring, Songbird Brooch, Chorus Locket, Muse Pendant,
      Tuning Charm (cannot be put to sleep) and the Virtuoso's Signet.
    - **Where:** the Golden Pavilion inn in E-Rantel sells the line, more of it at each guild rank (copper to
      adamantite); the Clothier sells the clothes by rank; the General store and Village Store sell pipes, a
      lute and a tambourine. Bandit caches, crypt hoards and burgled manors hide some, and the vampire bride
      sometimes drops the Velvet Masque. Auto-equip looks for Presence first when it dresses a Bard, fills
      what is left with whatever else helps, and knows a Bard wants the instrument whose trait helps its songs.
    - A dragon or a magical beast Bard has no hands for an instrument: it sings without one, and may still wear
      a Bard's rings and amulet.
  - **Songs cost no MP.** Every Bard skill (and each people's version of one) is free to use and has a cooldown
    instead: the five level-1 verses (Vicious Mockery, Cutting Verse, Dirge, Honeyed Word, Banshee Note) 1 turn,
    Lullaby 3 (longer than a succubus's 3-turn sleep, so it cannot be chained forever), the rest as before (2 to
    5). Silence still stops a song, and Widen and Silent Magic still work on one.
  - **No MP from the Bard: Dexterity instead.** Since its songs cost nothing, the Bard class gives no MP (it gave
    3 a level). Each Bard level grows Dexterity by half a point (was a quarter), so 15 Bard levels give 7
    Dexterity where they gave 3: better aim, dodging, light-blade damage and a quicker turn.
    MP for spells from another class or a tome comes from that class, as for anyone else. An older save's Bard
    levels get their extra Dexterity once when it loads, and MP the class no longer gives is let go.
  - **Presence drives the odds of every Bard skill** (every skill a Bard level can hold, its people's versions
    too: Honeyed Word, Seduce, Banshee Note...). Each point of Presence over one and a half times the foe's Magic
    Defence adds 2% of the listed chance, up to half as much again; each point short of it takes 2% off, down to
    a third. Never past 95%. A boss still takes only 40% of it, and a foe more than 10 levels above you half.
    Other magic keeps its own, flatter odds. The skill's card says so.
- **A guarded mind turns charm, fear and sleep aside.** Mind resistance below full (an Elf's 75%, a Dark Elf's 85%,
  a Half-Elf's 90%, a Naga's, Zern's or Magical Beast's 75%, a Doppelganger's, Brain Eater's or Succubus's 50%, the
  Spellward Amulet's 50%) multiplies the odds a foe's charm, fear or sleep lands on you by that much; an Ogre's dull
  wits (125%) make them land more often; 0 is immunity (combat.js landOdds; tests/mental_resist.test.mjs).
- **Passives stack.** Every passive adds to the others: stats, regeneration, life drain, resistances (multiplied), and
  last stands (a Death Knight with Shaman 9 has Undying and Ancestors' Watch, so it survives two killing blows a
  battle). A battle trait you get twice, from your class and from your race's feature (a Troll thief's Ambush, an Orc
  warrior's Fury, a Dwarf fighter's Guard Stance), counts twice: Block and Deflect roll again, Fury's ceiling rises
  another +40%, Zone of Control strikes once more a round, Guard Stance adds another +50% counter chance, and Wild Bond
  keeps summons 2 more turns. Each copy of Ambush past the first adds +25% to your sneak attacks, and with two you start
  hidden even beside an enemy (a Troll thief). Each copy of Slippery past the first is +1 movement, and with two you
  walk through enemies' squares, never stopping on one (a Werewolf thief). Opportunist (Thief, Berserker) restores movement
  on every kill during your turn. It restores one spent action per turn. When it does, two copies recover 2% of maximum SP and three recover 4%.
  You can attack, use a skill or use an item again. Normal costs and cooldowns apply. The battle AI takes the action back too. The same skill from two classes (Two-Weapon Fighting from Thief
  and Swordsman) is one skill.
- **The Fallen Angel** is a playable race, and it is **this game's own**. The story has angels (summoned by the
  Theocracy; Victim is one) but never establishes a race of fallen angels; what it has here is invented, written to
  sit beside the story's angels without changing them. Sources for the angels it falls from:
  [Overlord Wiki: Angel](https://overlordmaruyama.fandom.com/wiki/Angel); for the race list, where no fallen angel
  appears: [Talk: Race](https://overlordmaruyama.fandom.com/wiki/Talk:Race/@comment-58.108.203.65-20180818141705).
  (data/races.js fallen_angel; tests/fallen_angel.test.mjs, tests/fallen_angel_game.test.mjs.)
  - **The race.** Heteromorph, **shunned** (people step aside; it is not attacked on sight). Charisma +2, Wisdom +1,
    Dexterity +1, Constitution −1. Negative damage halved, holy damage +25%, **Holy Water burns it**. Winged (ignores
    height in battle), darkvision. Ageless, and has no children the way mortals do (it can adopt).
  - **Fallen light.** Its holy spells turn dark: Holy Smite becomes Unholy Smite, Consecrate becomes Desecrate, Smite
    Evil becomes Grave Smite, Turn Undead becomes Rebuke. Its healing still mends the living (it is not undead). It
    never rolls a holy-damage skill.
  - **Wings of Ruin** (its Unique race passive). *The Fallen Host*: every battle opens with **Lesser Fallen Angels** at
    its side, for the whole battle. How many and how strong grows only with its racial classes, never with job
    classes ("it embraces its own racial classes to make itself better"):

    | Racial classes taken to the full (5) | Angels | Their level | Their HP, damage, magic, defences |
    |---|---|---|---|
    | 0 | 1 | half the character level | ×1.0 |
    | 1 | 2 | 55% of the character level | ×1.1 |
    | 2 | 3 | 60% | ×1.2, and they know Wings of Night |
    | 3 | 4 | 65% | ×1.3 |
    | 4 | 5 | 70% | ×1.4, and they know Grasp of Ruin |
    | 5 | 6 | 75% | ×1.5 |

    A Lesser Fallen Angel (data/monsters.js lesser_fallen_angel) is a winged sword-bearer: Attack and Bolt of Ruin,
    negative damage halved, holy +25%, immune to fear and charm. *The lash*: once a round, when a foe hits an ally
    standing beside the fallen angel, its wings strike back for a quarter of that hit as negative damage (an undead
    attacker drinks negative energy, so it is spared).
  - **Fallen summons.** A fallen angel's Summon Angel calls a *fallen* one: the same angel, black-winged, named
    "Fallen ...", its holy weapon turned to negative damage, its holy spells to dark ones.
  - **Song of the Fall** (Fallen Angel **Bard** only, a passive on the sheet). Its charms on **angels and humans** land
    more easily: the chance is ×1.25, and the target resists with only **75% of its Magic Defence**. A Bard's 95%
    ceiling still holds. It does nothing to any other kind of foe or any other status.
  - **The Fall.** When an **Angel** player's karma sinks to **−150** or lower, the game asks once whether it falls (it
    never falls unasked). "Hold on to heaven" keeps it an angel; it is asked again only after its karma rises above
    −150 and sinks again, and the character sheet offers *Fall from heaven* while it can. Falling makes it a Fallen
    Angel: each of its angel classes becomes the fallen one in its place at the same level, growth and all. Job levels
    stay. Only the player falls this way (companions have no karma of their own); a Codex of Rebirth can also make
    anyone a fallen angel, or an angel again.
  - **Looks** (character creation, the barber and tailor, the people you make, lair recruits): ashen or pale skin;
    black, silver or white hair; red, violet or gold eyes; black, charcoal or ash-grey wings with plain, crimson or
    burnt tips; one, two or three pairs; a **cracked, dim halo** (broken in two places, one piece sagging) or none.
    This look is this game's own placeholder: the owner asked for the fallen angels of *Tactics Ogre: The Knight of
    Lodis*, and that design is not matched yet (see *Not finished yet*).
- **The Codex of Unmaking** (200 gold at the Magicians' Guild; sometimes in a crypt hoard) unwrites every racial and
  job level of whoever it is read to: you, anyone in your party, or a follower or guild member where they live (your
  home or guild base). They keep their character level: every level waits to be chosen again, one at a time, on the
  character sheet (which lists your followers and guild members as well as your party). Every attribute point spent on
  them comes back to be spent again: the attributes return to what they were at creation. Experience, crafts and
  spells studied from tomes stay. The attribute growth from the old classes goes, and the new classes give their own.
  Levels chosen again do not pay attribute points twice. This holds for anyone who reads it, not only you. Older saves
  never recorded where points went, so the game works it out, never giving back more than were earned and not saved:
  for your own character (or an heir), first the points above what character creation allows (16 before race), then
  from the highest attributes; for a follower, guild or lair member, everything above 10 plus their race's own (what
  every follower begins with), highest first. Anyone already partway through choosing levels again after a Codex (you
  or a follower) gets their points back once, when the save is loaded, with a line in the journal. No class has to be taught twice: what your mentors
  have taught you stays taught, so you can take the same jobs again or others you were taught. The
  book crumbles once read, and it asks first.
- **The Page of Unmaking** (this game's own; 10 gold at the Magicians' Guild) takes back **one level**: choose one class of
  whoever it is read to, and its latest level goes back to be chosen again, in any class open to them. What that level
  taught goes with it, and so does its growth; the character level, attribute points, experience, crafts and spells from
  tomes stay as they are, and a mentor who taught the class need not teach it again. Read it from the Character sheet
  ("Take back one class level") or from the pack: every class they have is a picture, and the one you tap shows what
  would be lost before you agree. With more pages in the pack you can go on taking levels back. A class that another is
  built on is locked until that one's levels are taken back (Gunner before Ranger, a true awakening before its
  advancement). The same reach as the Codex of Unmaking.
- **The Codex of Rebirth** (this game's own; 300 gold at the Magicians' Guild, beside the Codex of Unmaking; sometimes
  in a crypt hoard) does what the Codex of Unmaking does and unwrites the race with it. On the Character sheet ("Read
  the Codex of Rebirth"), or from the pack, choose the race they will be born again as (any playable race but their
  own), then confirm. They become that race, body and all (the look is tidied to what the new race can have; their
  figure in the world changes too), and every racial and job level goes back to be chosen again, as the new race can
  take them. Attribute points spent come back; experience, crafts and spells from tomes stay. The same reach as the
  Codex of Unmaking: you, your party anywhere, a follower or guild member where they live. Not for Rimuru, the story's
  own figures, or monsters and beasts. (The Seeds of the World Tree and the Incense of Rebirth change the race but keep
  the job levels.)
- Each skill says in plain words what it does, followed by its exact numbers (cost, cooldown, reach, area, formula,
  statuses with their chance and duration). Tap a skill in character creation or in battle for a popup.
- **Hold a class to see every level of it.** Hold a finger (or the mouse button) on a class for half a second: at
  character creation, on the level-up list, among the classes someone has, or under All classes
  and requirements. A list opens with each level of the class and the skills and passives it teaches there (in the
  form your race and calling give them, with your race's own skill from that family at level 1), the levels already
  taken ticked, the next one marked, skills already known ticked, and what every level adds (HP, MP, SP, combat,
  attribute growth, casting). Tap a skill in it to see what it does. A tap is still a tap: holding the Take button
  shows the list and takes no level, and a scroll that starts on a class opens nothing.
- The character sheet shows how much of each stat comes from passives, and lists what each passive is doing right
  now, including when a conditional one is switched off and why (e.g. Unarmoured Discipline while wearing body armour;
  cloth such as a monk's gi does not count as armour).
- Spells that work outside battle (the healing spells of every class, Continual Light, Fly, Raise Dead, Teleportation)
  can be cast from the character sheet. A heal mends as much there as it would in battle. Teleportation (Archmage) takes you and everyone following you to any named place you have stood in
  yourself, or to your own house or guild base, for 30 MP and 5 minutes; it does not work abroad, and the Great Tomb's
  wards turn it aside. An Archmage casts 5th-tier arcane spells whatever their caster level. Your horse comes through
  with you: ridden, you arrive in the saddle; tied up within 40 blocks of you, it arrives beside you. A horse left
  further off stays where it is (the Guild's ring of recall works the same way).
- **Teleports are seen, not cut.** Every teleport plays a vanish where you stood and an arrival where you land, in the
  world, in the Tomb, in battle and in scenes. The body thins to a thread and turns as it goes, a column of light and a
  ring mark the spot, and the same happens in reverse at the other end. Each kind has its own colour: violet-blue for
  Teleportation and Dimensional Move, deep purple through a Gate, gold for the Guild's ring, dark violet when a foe
  steps into someone's shadow (or a trap throws you to another floor), Trap Trick's swap tricks in a whirl of cards,
  her Wonder Garden in cards and petals, and her Vanishing Grin with a grin left hanging in the air. Companions close
  to you and your horse vanish and arrive with you. Trap Trick hopping between rooftops at night does the same.
- **Spells and skills in compartments** (Character tab, and a companion's or a beast's sheet). One list of everything
  they can do, with a row of kinds and how many of each: attacks, healing, support, hexes and control, summoning,
  utility, passives. All shows each kind folded shut with its count and the first few names. Inside a kind, the
  spells fall into groups that each fold away and stay as you left them: by the class that grants them, highest
  levels first (then tomes and manuals, your race, your gear and your personality), or by school and tier (Arcane,
  Divine, Nature, Spirit, Necromancy, Songs, Ki, Martial arts, weapon and body skills, a beast's own). Each is one
  short line (tier, MP, SP, cooldown, and the other classes that grant it too), with Cast on the ones that work
  outside battle; tap one for everything about it. A search box finds a spell by name, words of its text, class or
  school, and shows what it finds in every kind; sort by tier, by name or cheapest first; Full cards shows the old
  cards instead of lines.
- **Getting HP, MP and SP back.** What you spend in one battle stays spent into the next.
  - **Out of battle**, by the hour: awake, 3% of max HP, 5% of max MP and 60% of max SP an hour; asleep, 14% of HP
    and 16% of MP. An inn, a temple's healing and the like restore everything.
  - **When a battle ends**, won, lost or fled, everyone catches their breath: 15% of max MP back.
  - **In battle**, MP comes back only from:
    - the casters' first passives (Devotion, Arcane Well, Nature's Bond, Ancestors' Ward): 2% of max MP each turn;
    - a **Wellspring Ring** (3% each turn; level 6, the magic shop from Iron rank, the locked chests of magic shops, a
      mage's pocket);
    - a **Moonwell Amulet** (3% each turn, +10% max MP and +2 magic defence; level 18, the magic shop from Mithril
      rank, the crypt's hoard, the Elder Lich);
    - a Shaman's Spirit Circle and Mana Potions.
- **Counter-attacks.** When a foe attacks you, you may answer with a plain Attack of whatever weapon you hold, once
  the attack is over, whether it landed or you dodged it (a miss, Lucky Star, Deflect): evasion and counters work
  together.
  - **Any weapon, by its reach.** A sword or fists answer a foe beside you; a bow or a gun shoots back at a foe in
    its range with a clear line (a bow not at a foe beside you: it cannot shoot that close). A sword cannot answer an
    archer or a mage across the field; a musket can.
  - **Any attack that harms**: a blow, a shot, a skill or a spell (a prayer when it lands, too). One that
    only hinders (a mark, a charm, sleep) is not answered, nor burning or poison ticking, nor a free strike or an
    Overwatch shot, nor a counter.
  - **Once per attack.** Sixfold Slash's six cuts, Magic Arrow's five bolts or a twinned spell draw one chance, not
    one per hit. An area spell is answered by everyone it hurt whose weapon reaches the caster (never by the caster's
    own friends caught in it).
  - **Both sides.** Enemies answer your party's attacks the same way.
  - Not while you cannot act, and never a Birdman's Stooping Dive (its melee blow from the sky; a shot from the sky
    can be answered).
  - The chances add up, and past 100% every attack you can reach is answered:
  - **Race, by the kind of job** (data/raceclass.js):
    - Insectoid with a warrior's job, 15% (and Deflect Missiles); Insectoid monk, 15%.
    - Lizardman with a warrior's job, 15%; Lizardman monk, 10%.
    - Dark Elf with a warrior's job, 10%.
    - Slime with a warrior's job, 10%.
    - Skeleton on the Steel calling (Bone Spurs), 10%.
    - A character with levels in both a warrior's job and Monk gets both of their race's features.
  - **Jobs**, by the passives chosen in them: Swordsman (Blade and Breath, with a sword: 15%), Lancer (Reach, 20%, or
    Pike Wall, 15%, with a spear, halberd or javelin), Martial Artist (Soft Hands, bare-handed: 20%), Monk (Unmoved, in
    cloth or nothing: 20%), Halberdier (Length of the Pole 15%, Nothing Passes 12%), Shapeshifter (Smells You Coming,
    14%), Blade Dancer (Every Turn a Guard, 12%), Defender (Every Blow Costs, 12%), Duelist (Perfect Distance, with a
    sword: 10%) and Dancer (Slow on Purpose, 10%). Several true awakenings and racial classes have one too.
  - **Shields**: a Spiked Shield, 10%; a Tourney Shield, 8%.
  - **On Guard**, +50% until your next turn:
    - Guard Stance: a Knight, Swordsman, Monk, Warlord, Halberdier, Magic Swordsman or War Drummer who ends a turn
      without acting.
    - Mind's Eye: a Samurai's skill (level 4, one of the three offered to women).
    - Martial Art: Instant Counter, 2 turns. Its manual is sold at the Armoury from Silver rank, and anyone whose
      job teaches martial arts can learn it.
  - A Samurai's counter is drawn from the sheath when the blade is sheathed, with the Drawn Blade bonus.
  - A counter drains like your own blows: your life drain (passives, a draining weapon, the Vampiric affix) heals you
    by its share of the damage the counter deals. As with every drain, not from the undead or constructs.
  - A counter carries the weapon's riders like any other blow of it: its added damage (Flaming, Frost and the rest),
    Flame Blade's fire, and a roll for each status it leaves on a hit (Venomous, Serrated, Stunning, or a named
    weapon's own, such as Viper's Fang's poison).
- **On-hit effects.** A weapon can carry several: a pistol worked with Venomous and Serrated rolls its poison chance
  and its bleeding chance, each on its own, with every blow of it that lands. Searing does the same for burning (10%
  to 35% by grade, 3 turns, fire damage). Searing's essence comes
  from the Flamberge, from Alchemist's Fire (1 point a flask), or from a piece already worked with it. The blows that
  carry these effects: a plain Attack, each hit of a weapon technique (Snipe, Quick Draw's two shots, Piercing Round
  on everyone in its line), a counter-attack, a Zone of Control free strike and an Overwatch shot (these three also
  carry the weapon's added damage and Flame Blade). Spells don't. With a weapon in each hand, the follow-up blow of a
  plain Attack rolls the off-hand weapon's own effects, not the main hand's, and each hit of a weapon technique rolls
  both weapons'. A roll that comes to nothing is not shown as "Resisted", and a foe's immunity is said once. Poison, bleeding and burning tick for the weapon's number plus
  0.4 for each of the wielder's levels (Venomous V's or Searing V's "6 a turn" is about 36 a turn at level 75),
  before the target's resistances. At the anvil, pouring a second kind of on-hit essence into a weapon keeps the
  first, and welding two weapons keeps the on-hit affixes of both while there is room. Only the elements (Flaming,
  Frost, Shocking, Hallowed, Accursed) are one at a time. Tests: `tests/onhit.test.mjs`.
- **Festering, the anti-heal debuff.** A festering wound regains no HP from regeneration (a race's, a passive's,
  gear's, or the Regenerating status), and every heal on it restores half (potions, spells, a vampire's drain, all of
  them). It lasts 3 turns, is a harmful status (resisted like the others, and shown on the unit), and Auto weighs it:
  what it stops a foe regenerating, and more when the foe's side has healers.
  - **Where it comes from:** the **Festering** affix (weapons only; 15% to 35% by grade a blow, 3 turns). Its essence
    comes from Lich Dust (2 points) and Bone Dust (1). Three weapons carry it of their own: the **Gravethorn Dirk**
    (dagger, level 16, 30%; the fence at Gold rank, and dens), the **Carrion Hook** (hand axe, level 26, 25%, and 20%
    to bleed; the smith at Platinum) and the **Blightbarb Spear** (level 40, 35%, +4 accuracy; the smith at Mithril).
  - **What cures it:** the cleansings that cure poison: Cure Toxin and Purge (2nd tier), Restoration and Grave
    Restoration (3rd), Mass Cleansing, Herbal Poultice, Cure Disease, a Spirit Circle, the skills that say they
    cure festering, and the **Antidote**. Rotting Bite's rot is still the harder one: it stops heals entirely.
  Test: `tests/fester.test.mjs`.
- **How the auto battle plays these combinations** (your companions on Auto, and every enemy):
  - **Counters, on both sides.** On Guard and Mind's Eye are weighed by the counters they will draw: the foes in
    reach, and nearly all of those taunted to you. A sword master surrounded by foes he taunted closes his eyes. Taunt
    is worth more when Mind's Eye will be ready next turn. An attacker counts the counter it risks from each foe it
    attacks whose weapon reaches it (once per attack, a shot or a spell as well as a blow), so a foe with Sixfold
    Slash goes for the fighter who can't answer, not the one On Guard, and a mage thinks twice about a musketeer.
  - **Damage buffs** (Ability Boost, Rage, Bless, Flame Blade and the like) are weighed by the best strike they
    make bigger, weapon arts and every cut of a multi-hit art included.
  - **Flame Blade and a draining weapon** count on every blow that lands. Draining is worth nothing against the
    undead and constructs.
  - **A three-turn look ahead.** It compares a plain attack now with what each choice leaves for its next turns,
    counting cooldowns, SP and MP. A fighter whose Sixfold Slash is back next turn boosts himself first, then cuts.
    Against a foe one blow from death, it just strikes.
  - **Back into the fight.** One who is badly hurt gets clear and mends, then comes back: each turn spent out of it
    (nothing done to a foe, nobody mended who needed it) halves what the danger weighs, and they walk toward the foe
    after a buff instead of standing off. A buff, or a mend for a scratch, counts for half as much each turn in a row.
  - Tests: `tests/ai_combos.test.mjs`, `tests/ai_tree.test.mjs`.
- Every effect leans on the stat it should:
  - **Spells.** Arcane and necromantic spells (Spell power), plus an arcane caster's MP, come from Intelligence.
    Nature spells (Nature power), divine magic (Healing power), and a druid's or cleric's MP come from Wisdom.
    A wand is aimed with your casting stat, not Dexterity.
  - **Status effects.** A weapon technique's stun, bleed or knock-down is rolled with your weapon's attribute and
    training ("Technique"), against the target's Fortitude (Constitution and level). Taunts and other threats use
    Charisma against the will (magic defence). Spells use the power of their own school against magic defence.
  - **Monks.** Unarmoured Discipline adds Dexterity to defence.
  - **Passives.** Weapon Mastery boosts weapon attacks and techniques, not spells. Heavy Armour Training only works in
    medium or heavy armour, and Domain only with a sword in hand.
- Weapon techniques need the right thing in hand, and the battle menu says what is missing:
  - Ki Strike needs bare fists (wraps and knuckles count). Flurry needs fists or a staff.
  - Cleave, Charge and the other strikes need a melee weapon.
  - Backstab and Poison Blade need a blade or point.
  - Shield Bash needs a shield, and bow skills need a bow.
  - Iaijutsu (from Swordsman) needs a katana or another sword, and a Gunner's shots need a gun, of any kind.
- **What your classes teach you, you can use at once**, whatever the spell's tier: a Cleric who chooses Raise Dead at
  level 15 can raise the dead at level 15, and a Red Mage who chooses Haste at 13 can cast it. (Super-tier magic still
  waits for total level 70.) The tiers hold back what comes from tomes and scrolls: a spell learned from a book waits
  until your caster level reaches its tier. The sheet lists such spells as waiting, with the caster level they need, and
  a level-up names every spell it makes castable (character.knownAbilities, tests/tree.test.mjs).
- **Raise Dead** (Cleric level 15) and **Resurrection** (7th tier, from its tome) work in and out of battle:
  - **In battle:** an ally who has fallen in this fight and lies next to the caster gets back up, with 30% of their
    HP (Resurrection: all of it). Their debuffs and spells are gone and they go to the back of the turn order. They
    rise where they fell, or beside it if someone is standing there. Summoned creatures leave no body, and a body
    Animate Dead has taken can't be raised. One raised and alive when the fight ends is not injured.
  - A foe raised by its own priest and cut down again gives no experience or loot the second time.
  - **Outside battle**, from the character sheet: heals a companion's battle wound (Injured) and brings them up to
    at least 30% HP (Resurrection: full).
  - The auto battle raises a fallen friend when there is still fight left. It weighs the raise by what the friend
    will deal for the rest of the fight, and by less if foes would cut them down again where they lie.
  - Tests: `tests/revive.test.mjs`.
- **Battle wounds (Injured).** Anyone of yours who goes down in a fight, or is beaten in one that leaves you alive,
  gets up Injured: max HP 80% and accuracy -5. One sleep of eight hours or more mends it: in a bed or a bedroll, a full rest in a co-op world (alone
  or sleeping together), the Guest Room on the Ninth Floor, or eight hours lying down to sleep where you are in a
  co-op world. A shorter sleep still restores HP, MP and SP, but only up to the wounded max. Whatever you do, a wound
  is gone at midnight. The same goes for your companions and the people you lead, and for those of the story who
  walk their own road (Frieren, Rimuru, a recruit you let go), who camp every night. Tenants hurt defending your land
  are mending until the same time the next day.
  - A practice bout (Frieren's, Gazef's or Climb's, Jugem's, Brain's) or a challenge to Zenberu leaves nobody
    wounded, you or them. A duel with a wanted felon, a lair challenge or raid and a rival guild's bout still do.
  - **The arenas are apart from the world** (this game's rule): whatever state you walk in with, everyone starts an
    arena's fight fresh, with full HP, MP and SP and no wound. When it is over, won or lost, everyone has exactly the
    HP, MP, SP and wounds they had before it: nothing is lost on the sand and nothing is healed by it. That goes for
    every mode in every arena (the Ranked Ladder, the day's card, each fight of the gauntlet, the tournament and the
    champion). Nobody who fights beside you goes home hurt from one either, nor does your horse. What you do keep is
    what the fight pays and teaches; a potion drunk or an item's charge spent there is still spent.
  - Tests: `tests/injury.test.mjs`.
- Equipment slots with level requirements; class training decides which weapons and armour ranks you can use
  without penalty (others are allowed but cost accuracy, evasion and spellcasting). 231 items, materials from iron to
  adamantite. Hand wraps and knuckles add to bare-fist damage.
- **How a debuff lands.** Its listed chance is first weighed against what resists it (Magic Defence for spells and the
  mind, Fortitude for the body): from about a third of it on somebody far too tough, up to a tenth more on somebody
  weak; a boss takes only 40% of that. A passive that makes your debuffs likelier to land then multiplies what is left:
  with +20%, 50% becomes 60%, not 70%, and 30% becomes 36%.
- **"Your highest power".** The skills of the races and of the crafts work with whichever is highest of five numbers on your
  Character screen: Spell power, Nature power, Healing power, Presence or Technique. It is not an attribute itself, but
  each grows mostly from one: Intelligence, Wisdom (Nature and Healing), Charisma, and for Technique the attribute of the
  weapon in your hand. The skill's window, the cards you choose from when you level and the bar where you aim it in
  battle all say which one it is for that character right now, and how much.
- **How a skill is told** (`js/ui/abtext.js`). A card gives the kind, the cost and the cooldown; then a line for each thing the
  skill does, with the number it comes to for you ("About 15 lightning damage to one foe up to 4 cells away") and, small,
  how that number is made; what each debuff does to them; and last, in italics, the sentence that says how it looks.
- **The Philosopher's Stone** (the Alchemist's third road; every number here is this game's own). With an Alchemist of any
  kind along, the alchemy table shows **The Great Work**: three stones, each made from the last, by you or by whoever
  is with you and has the class.
  - **The Black Stone:** a Philosopher, Alchemy 45, 20 gold, 8 hours. Worn: +4 spell power, and +0.5% damage each time
    your purse doubles past 1 gold (10 times at most, as with all such powers).
  - **The White Stone:** a Philosopher, Alchemy 65, 1 platinum, 10 hours. Worn: +8 spell power, +15 MP, 2% of your MP
    back a turn, +1% damage a doubling.
  - **The Philosopher's Stone:** a Grand Alchemist, Alchemy 78, 5 platinum, 12 hours. Worn: +14 spell power, +10% HP, 4%
    of your HP back a turn, +1.5% damage a doubling. In a Grand Alchemist's hands, and nobody else's, it also grants
    **Elixir of Life**: once a battle, for 30 MP, a friend who has fallen within 3 cells gets back up with 60% of their HP.
    It mends a battle wound between fights and raises a fallen player in an online world. Auto uses it.
  - With the Stone worn or in the pack, a Grand Alchemist can turn ten bars of iron into 20 gold, once a day.
- **An Alchemist's brews** (the owner's idea; every number here is this game's own). An Alchemist can hold one of
  the flasks they already carry in the weapon hand and fight with it. Each attack throws a flask of it (range 1–4).
  Intelligence aims it and adds to its damage, as Dexterity does for a bow. The flask in hand is the one they brew
  from, so none is used up. Its dice grow with the thrower's Alchemist levels (+1 to the low die for every 3, +1 to
  the high die for every 2). Each brew does its own thing when it lands:
  - **Smoke Pellet**: 1–3 blunt; 35% chance to blind the foe for 2 turns.
  - **Alchemist's Fire**: 4–9 fire; 40% chance to set the foe alight.
  - **Unholy Water**: 3–7 negative energy.
  - **Grave Salve**: 2–6 negative energy; 30% chance of a festering wound.
  - **Antidote**: 1–4 acid; its spray lifts poison, festering or bleeding off one ally within 3 cells of you.
  - **Minor / Healing / Greater Healing Potion**: its spray heals the most hurt living ally within 3 cells (5 + 1,
    9 + 1.5 and 14 + 2 per Alchemist level; the Alchemist's Field Alchemy makes it half again more). Never the
    undead, whom a potion burns.
  - **Mana Potion / Stamina Draught**: the fumes give you back a little MP or SP each throw.
  - Holy Water is not one: it harms only the undead, demons and fallen angels, and stays a thing you throw once.
  - How: open the flask in the pack on an Alchemist; the button **Hold in the weapon hand (brew)** shows what the
    character sheet would become. Only an Alchemist can; it goes back to the pack if they stop being one. It is
    drawn as a stoppered flask of its colour in the hand, and in battle it arcs over and bursts in that colour.
  - Every other passive that needs "a ranged weapon in hand" works with it. Tests: `tests/alchemist_brews.test.mjs`.
- **Shuriken, kunai, more daggers and whips** (the owner's; every item and number here is this game's own). The
  Thief's and the Ranger's lines teach them:
  - **Shuriken and kunai** are throwing weapons, held in one hand. They are thrown at range (shuriken 5 cells, kunai
    4) with no point-blank penalty, and they hit with Dexterity like any ranged weapon. The item window says
    "Thrown". Each comes in iron, steel, mithril, orichalcum and adamantite (the Smithy sells iron, the Den steel;
    the smith upgrades them like any other weapon). A pair can be thrown, one from each hand, by anyone with
    Two-Weapon Fighting. In battle the figure throws: a shuriken spins flat as it flies, a kunai flies point first.
    Welding a shuriken and a dagger makes a kunai.
  - **Whips** reach two cells, like a spear, but take one hand. A nimble fighter uses one with finesse (Strength or
    Dexterity, the better). The plain Whip is sold at the General Goods and the Smithy.
  - **Named weapons** (16 new): daggers — Cutpurse's Knife (level 3), Parrying Dagger (9), Moonsilver Kris (24,
    Dex +2, bleeding), Nightshade Stiletto (34, poison and blinding), Kingsbane Dirk (48, Dex +3, criticals ×2.25);
    shuriken — Shadowpetal Stars (14, blinding), Windmill Shuriken (30, range 6, bleeding), Eclipse Stars (50, Dex +2,
    blinding and bleeding); kunai — Scout's Kunai (6), Serpent-tongue Kunai (22, poison), Black Lotus Kunai (42,
    Dex +2, bleeding and festering); whips — Braided Bullwhip (5), Barbed Lash (16, bleeding), Thornvine Whip (26,
    rooting and poison), Chain Whip (38, stunning), Dragon-sinew Whip (55, range 3, fire and burning). The Den sells
    the knives and throwing steel by guild rank (copper to adamantite), the Smithy the whips and the Parrying Dagger,
    the Armoury the Thornvine Whip, the General Goods the Cutpurse's Knife. Some also turn up in thieves' dens,
    pockets and bandits' loot, and an Eight Edge Assassin can drop the Nightshade Stiletto.
  - **Weapon arts** (passives that work only with that weapon in hand): **Shuriken Arts** (from Ninja: +1 range, +8
    Accuracy, +8% critical chance) with a shuriken or kunai, and **Knife Work** (from Thief: +10% critical chance, +5
    Accuracy) with a dagger or kunai.
  - Tests: `tests/thrown_whip.test.mjs`.
- **A weapon in each hand** (Two-Weapon Fighting; the rules are this game's own). The off-hand slot takes a shield,
  or for some classes a second weapon:
  - **Who can:** a Thief who chooses **Two-Weapon Fighting** at level 9, a Swordsman who chooses it at 13, and a Blade
    Dancer (Both Hands Full, or Twin Blades, One Breath). Three true awakenings, the Tempest, Thousand Arms and
    Gunslinger, go further: their off-hand blow lands as surely as the first.
  - **What pairs:** one-handed melee weapons go together (a sword and a dagger, two hand axes, two stilettos), a
    pistol goes with a pistol, and a throwing weapon (shuriken or kunai) goes with a throwing weapon. Two-handed weapons, bows, wands and hand wraps never go in the off hand. If the main
    hand changes to something the off-hand weapon cannot go with, or is emptied, the off-hand weapon goes back to the
    pack.
  - **How to equip:** a weapon's item window has an **Off hand** button beside Equip. When the weapon can't go there,
    the button is greyed out and the window says why. It also shows the off-hand blow before and after.
  - **In battle:** every plain Attack you choose strikes the same foe again with the off-hand weapon. That blow uses
    the off-hand weapon's own damage, damage type, critical chance and enchantment, half your damage bonus, and −10
    Accuracy. Techniques get no second blow, but each hit of one carries the off-hand weapon's added damage and on-hit
    effects beside the main hand's. Counter-attacks and free strikes are single blows of the main hand. The off hand
    swings from the left in the battle view. The auto-battle AI counts the second blow when it weighs a plain Attack.
  - **Two-Weapon Mastery** removes the Accuracy penalty and gives the full damage bonus. A Thief gets it at 12, an
    Assassin at 6 and a Ninja at 7.
  - The character sheet lists the off-hand blow under the weapon. Your figure, and any companion's, carries the second
    weapon in the left hand. Tests: `tests/dual_wield.test.mjs`.
  - **Clementine** joins with a stiletto in each hand, as in the anime. As a Thief and Assassin she has Mastery. If
    she is killed, both stilettos drop. A save where she had already joined gives her the second one when loaded.
- Item windows list every stat an item has: for weapons that includes critical chance and damage, accuracy, range,
  hands, training and which attribute drives damage. Beside each stat is the item worn in that slot, with ▲ where the new
  item is better and ▼ where it is worse. They also show what equipping it would change on the character's
  sheet (before → after), including the item it replaces, a shield a two-handed weapon puts away, and passives it
  switches on or off. Tapping a worn item shows the same window with Take off. A test fails if an item ever gets a
  stat these windows don't show. Potions, flasks and scrolls list what they do, how much, and where they can be used.
  Every item has a description (what it is, and for gear, what its kind and metal are like), and the window
  works out from the game's own tables where it comes from and what it is for: which monsters drop it, which ranks of
  guild contract can pay with it (those that pay in a tier of gear: a Champion's Belt comes from the arena or from an
  Adamantite contract), what it is
  made from and at which station and skill, what it goes into, and for a tome, what its spell does. Shop lists show
  the description for goods that have no stats.
- **Gear on a shop's shelf** (every shop: the shops at home, the markets and the Eight Fingers abroad, an arena's
  quartermaster and the Tomb's buyer; ui.js shelfHTML, autogear.js shelfGear,
  tests/shelf.test.mjs). Each piece of equipment shows:
  - the level it needs, in red if you are below it (in gold with Item Affinity, a human's Born Talent, which lets you
    wear it anyway);
  - who in the party can put it on: each name in green with ▲ and how much stronger it makes them than what they wear
    now, in red with ▼ if weaker, in blue if about the same, or "Nobody in your party can use it". Stronger and weaker
    is auto-equip's measure for that character's profile, in percent.
  - Clicking a piece no longer buys it. It opens a comparison with what is worn (a tab for each party member, with ◀ ▶
    arrows to step through them) and asks whether to buy. Once bought, it asks whether to put it on, and on whom (each
    with their gain), or to keep it in the bag. Anything that isn't gear still buys in one click. What the trading
    post sells is handed over later, so nothing is put on there.
  The battle preview gives each target's expected flask damage.
- Holy Water burns only undead and demons (×1.6 damage). Living enemies in the splash take nothing, and the party AI
  won't throw it at them.

**Living world**
- About 150 NPCs (27 of them canon characters) with daily routines (work, meals, inn, temple, patrols, sleep in their own beds: see *Where people sleep*), memory of what you
  did to or for them, and affection.
- **Ordinary people talk like people** (`js/data/lines.js`, about 500 hand-written lines, chosen by `js/sim/talk.js`).
  What someone says depends on who they are (farmer, guard, the silver inn's keeper, an Imperial Knight), where,
  the hour, the weather, the season, how they feel about you, and the story: Carne's farmers talk about the knights
  the week after the raid, the wall while it goes up, the harvest come autumn; E-Rantel's guards about the
  cemetery the night the dead rose, the army after the Katze Plains, and the Death Knights once the city is ceded.
  They notice you too: your plate, your title (a knight is "Sir" or "Dame", a baron "my lord"), your fief, a bounty
  on you here, your wounds, a full or empty purse, a thief's walk, and your race when it shows (an angel is knelt
  to; an orc may be told to keep its distance; a fellow lizardman is asked which tribe). "How are things?" gets up to
  three things a day on their mind, then they have work to get back to; the first chat of the day warms them a
  little, never past friendly. People who fear or hate you only say what that sounds like, and will not chat.
  Arwintar and the royal capital have their own lines; the borderlands' gossip stays in the borderlands. A
  greeting holds for four hours, so reopening a conversation does not reroll it.
- **Gossip by name** (`js/sim/gossip.js`). Ordinary people know the people they live with (a husband, a wife, their
  children, an inn's lodgers, the barracks), their neighbours, their workmates and the town's known faces, and talk
  about them by name. What they say is true at that moment: who died and how (and when), who fled after a raid and
  never came back, who went on the road with you, who is courting you, who speaks well or ill of you and the very
  thing they remember, who has a trouble you could help with (until you take it on), who has money put by, and
  what each one's days are like, read from that person's own routine. "Any gossip?" gets two people a day, each by
  the most telling thing about them; "Who are the people round here?" lists the people they know.
  - **Follow-up questions:** ask where someone would be at this hour (from their routine, with the way there
    from where you stand) and what they are like.
  - **Changing minds:** someone who dislikes you over something you did can be asked to clear the air: say sorry
    (a Persuade chance), pay to make it right (useless where you killed someone of theirs), explain yourself
    (Intelligence), or frighten them quiet (Intimidate, from your level and Strength over theirs). Each ends
    differently and is remembered, once every three days. Where your kind is not welcome, you can ask people
    what they make of you and argue you are people too: someone talked round no longer panics at the sight of you.
- **Looking for a traveller** (`js/sim/sightings.js`). Anyone who will chat, in any land, can tell you where one of the
  guests (Rimuru, Trap Trick, Frieren, Rudeus, Hellsing, Gojo, Sukuna) or a released companion was last seen, which way
  they were walking and how far that is. The spot goes on your map and minimap as a pink ring for a day.
- A temple altar is only as good as who is there. You can pray at it or leave an offering at any hour, but a
  wedding needs a priest of that temple standing near, awake; the altar says who is tending the candles, or that
  nobody is. The cemetery crypt's altar is no temple's: nothing answers a prayer there, unless you are undead.
- Six nations (Re-Estize, Baharuth, the Slane Theocracy, Argland, the Draconic Kingdom, later the Sorcerer Kingdom)
  with leaders, military, economy and stability that drift every few days; relations between them; 11 factions with
  reputation (towns, guild, crown, temple, underworld, lizardmen, Nazarick, the Theocracy…).
- Town markets with supply and demand: buying out a stock raises prices, events (war, the Sorcerer Kingdom) move them.
- Six other adventurer teams that go out on jobs and come back — or die where the story kills them. Blue Rose work
  out of the royal capital and take no jobs off E-Rantel's board.
- **Three rival teams** work the same guild board as you, each with its own temper: the Gravel Jackals (crooked
  copper plates who lean on newcomers), the Crimson Spur (an iron team in a hurry, who take what they want) and
  the Lantern Wardens (a gold team that competes hard and fairly). Their eleven members live in E-Rantel's inns,
  keep its hours and fight as real characters, with their own class, level and gear.
  - They take jobs off the board, are paid for them, gain a level every third job and earn the next plate.
  - When you take a guild contract, one of them may take the same one. The quest log and the clock show when they
    mean to report: if they get there first the guild pays them and your quest fails; if you do, you get 2 extra
    guild points and they resent it.
  - They remember. Every race won or lost, every threat faced down or bowed to, every fight, purse and life taken
    or spared moves how much they resent you, respect you and fear you. The World tab shows where each team stands.
  - Resent you enough and their leader stops you in the street: back down, stare them down, pay them off, or settle
    it in a bout to the first to yield (the Wardens' leader fights you one on one; the others come as a team).
  - The Jackals and the Spur, if they hate you and think they can win, go out and wait for you on open ground away
    from the towns (a rumour in E-Rantel gives them away). Pay, talk them down, run, or fight. Lose, and they take a
    third of your coin; win, and you choose: let them go, take their purses, or kill them where they lie.
  - Talk to them in town: the leader will hear an apology, a taunt, a challenge or a price, and agree a truce once
    they respect you (the Wardens) or fear you enough (the others). A truce ends their races and ambushes until you
    break it. A team that loses too many people breaks up.
- Rumours spread from place to place over days; NPCs tell you what has reached them.

**What you can do**
- Talk, ask about people and news, accept or ignore requests (8 personal quests plus a rotating guild board).
- Adventurers' Guild: register, take board jobs, earn promotion points, rank from Copper to Adamantite, with
  promotion exams at Silver, Platinum and Orichalcum.
  - **Done before you took it on.** Clear a place first (the goblin camp, the Old Iron Mine, the Hillside Cave, the
    Sunken Crypt) and take its contract afterwards, while its people are not back yet: the contract is done already,
    and you report it to be paid. A clearing is paid for once: after that the board offers no contract for the place
    until it fills up again (12 days for the camp, 20 for the mine, 30 for the crypt), and never while it is your
    lair. A half-cleared place says how many of its groups are still there ("2 of 3 groups left"), and a group whose
    leader is gone for good (Brain with you, say) is not waited for. An exam's beast killed before you sat the exam
    counts too (the mine's troll for Platinum, the crypt's Elder Lich for Orichalcum); a board bounty on wolves or
    bandits counts only the ones killed after you took it. Saves with such a contract stuck open count it on load
    (tests/clear_quests.test.mjs).
  - **The board's contracts** (sim/contracts.js). Each morning the board posts **seven requests and three wanted
    posters**. They lean to your plate: about half are your own rank, most of the rest one rank either side, and now
    and then something far below or above. You may take up to one rank above your own.
    - **The board window is sorted by rank** (ui.js openBoard): a section for each rank and seal with work on it,
      lowest first, each saying how many requests it holds and whether they are yours to take (your rank, one below
      or above you, below you, or above you and not yours yet). Your own rank's section is open; the rest open with a
      tap, and stay as you leave them. The wanted posters are sorted the same way.
    - **In a co-op world every player has a board of their own** (game/game.js ownBoard). The board is not part of
      the shared world: each player's game puts up its own every morning at six, made for that player's own plate,
      the same way a solo game's is. An Iron plate in a world with a Mithril gets Iron work, and a request one
      player takes is gone from their board only, so nobody can take the day's work away from the others. The
      adventurer teams take work off a board only in the host's game, which keeps the teams; the jobs a team pins up
      for anyone to share go on the host's board. The first time a player opens the board after this change, the
      old shared board left in their save comes down and their own goes up (tests/coop_board.test.mjs).
    - **54 contracts and 21 wanted posters**, from Copper to the sealed tiers, on top of the 20 older bounties and
      clearings. Copper has
      goblin scouts, a wolf den, mushrooms, timber and medicine for Hollin. Iron has a bandit camp, the risen dead of
      a farm and a boar brood. Silver has a lost patrol, deserters and a quagoa raid. Gold has a hobgoblin warband,
      hell hounds and grave-robbers. Platinum has the quagoa below, false knights burning villages and a barrow
      guard. Mithril has a frost dragon called Rimescale, a demon gate, shadow demons and a Theocracy team. Orichalcum
      has a Death Knight, Soul Eaters, a botched summoning and a renegade Imperial general. Adamantite has a Skeletal
      Dragon, the Black Procession, a shadow court and a mated pair of frost dragons.
    - **Hunts at real places.** A hunt sends you to a spot on the map, picked from ground where its quarry lives (the
      mountains for dragons, the Katze Plains for the dead) and away from the dungeons and camps that have guards of
      their own. The board says where ("the eastern hills, about 80 paces south-west of the Hillside Cave"). The map,
      the mini-map and the tracker point there. When you come near, its groups are on the ground, and a group beaten
      stays beaten.
    - **Chains.** Some contracts come in stages. You find a place first (a burned village, an opened barrow, a frozen
      hamlet), and a pop-up says what you found there and where the trail goes. Then you fight your way along it, up
      to the one in charge. The quest log shows "Stage 2 of 3" and how many groups are left.
    - **Scaling and fixed.** A scaling contract has a level band (the grave-robbers, level 14 to 20). When you take
      it, it is set to your party's average level within that band, for good. Its pay rises with the level (the board
      shows "about" what it would pay you now). A fixed contract is the same for everyone: the hell hounds are level 15
      whoever goes, and the Death Knight is 35.
    - **Who posts it.** Every contract names a patron: E-Rantel's citizens, Carne, Hollin, the temples, the Crown, the
      dwarves or the Theocracy. That patron's standing with you rises when it is done, more for higher work. Higher
      work also pays items: scrolls, and a piece of equipment of the right tier from Platinum up.
    - **Wanted posters.** Felons with a price on their head: a bandit, a deserter, a death-cultist, a renegade mage, a
      mercenary captain, an assassin, a rogue Scripture caster, and a necromancer above Adamantite. Each poster rolls a
      name ("Sigrun 'Red Hand' Dunkel"), a crime and where they were last seen. Some say dead or alive, and some want
      them alive for trial. Beaten, a felon is at your feet and you choose:
      - bring them in alive: half as much again, or the full bounty on an alive-only poster. This can go wrong. The
        choice shows the chance (from 12% up to 60%: lower the more levels you have over them, higher for quick
        hands like bandits and workers) that they work the rope loose. If they do, some 15 to 45 minutes later,
        while the others are looking the other way, they come at you: a fight you take alone and caught off guard,
        with them at 60% of their health. Win and you choose again: bind them tighter (the alive pay) or finish
        them (the dead pay). Lose or flee and they are gone, the contract fails, and the guild thinks less of you.
        Walking them up to the guild's counter before then does not save you: the clerk sees the rope hanging
        loose and you fight there (tests/felon_escape.test.mjs);
      - finish them: the full bounty, or half if the poster wanted them alive;
      - take their bribe and let them go: 60% of the bounty in coin. You lose karma and guild standing, the
        underworld thinks better of you, and the contract is gone.

      Beasts with names are posted too: Old Scar the dire wolf, Grey Mother the troll, Cinder the hell hound, the
      Lantern Lich, Whitewing the frost dragon, the Black Knight of the Katze, the Bone Wyrm.
    - **Sealed: above Adamantite.** The guildmaster seals three tiers of work beyond Adamantite. Only an Adamantite
      plate may take them, and each tier opens once you have done two of the one below.
      - **Calamity**, a threat to a city: two Skeletal Dragons together, an army of the dead.
      - **Cataclysm**, a threat to a nation: the Ice-Throne dragon and its brood, a fallen order of Death Knights.
      - **Legend**, out of the old stories: the Grave-King of the deep fog (level 78 to 92).

      An Orichalcum plate glimpses a Calamity request now and then, and an Adamantite plate sees the next tier up
      before it opens; the card says what it takes. Rival teams may race you for a contract, as for any other job
      (tests/contracts.test.mjs).
- Trade, haggle, sell loot; rent inn rooms, eat, rest. Both halves of your rented bed show your room number.
  In co-op, accepting a sleep vote within two paces of your rented bed gives a full rest.
- Buy property (two houses in E-Rantel; a farmhouse in Carne if the raid left it empty). It is marked on both maps
  with a blue house sign labelled "Your home", and the town map's legend lists it first, with its name and door.
  Beyond that, you can buy **land of your own** outside the borderlands and build a whole settlement on it (see
  "Your land" below).
- Two-storey buildings have a real staircase up an inside wall to the floor above (owner: "You need to make real stairs
  with the railings"; `js/world/stairs.js`): treads a quarter of a metre high, a boarded side, a banister with a
  handrail, posts and balusters along the open side, and a balustrade round the opening upstairs. In houses of wood
  they are wood, in houses with a stone floor they are stone with an iron rail. You and everyone else walk up and down
  them as on a slope, and nobody walks through or over a banister. Rimuru as a slime lies along the steps and squeezes
  in between the wall and the banister, as he does between beds, tables and doorposts. The lamp of the room below hangs under the ceiling.
  The other stairs of the world have the same treads: the way down to a guild's undercroft, the crypts and hideouts,
  the steps of the throne rooms, the aisles and gates of the arenas, the watchtower on your land, the rift in the
  dwarves' city, the great wall of the Holy Kingdom and the winding stair of the Academy's tower.
  Upstairs, a home has a bedroom (bed, chest, table, shelves) and other buildings a store room. The stair keeps clear of
  beds, counters and chests, and of the way down a guild's undercroft. Where no stair fits (the Magicians' Guilds, the
  smallest houses, the Silver inn), the room below goes up to the roof instead of a sealed floor nobody can reach.
- **Stone** (tests/quarry.test.mjs): pick up loose grey stones lying in the grass by hand (1 stone, 2 minutes), or
  quarry bare grey rock with a pickaxe (2 stone a block, a quarter of an hour; it trains Mining), as in the Azerlisia
  foothills and the stony hills. A pickaxe is sold at General Goods. Nothing is quarried in a town or city, from a
  building's walls, or inside the Tomb. Labourers bring it in too: at a lair that has stone round it, and hired
  labourers at your home.
- Gather herbs, mushrooms and wheat; mine ore with a pickaxe; chop wood with an axe; cook, brew, smith and craft
  (23 recipes at stations that exist in the world). Open chests (looting someone else's is theft).
- **Chopping a tree fells all of it**, from where you strike up. That includes a pine's whole height, and a giant oak's
  four trunk columns and roots. The leaves it bore come down with it. Where two crowns meet, each leaf goes with the
  nearer trunk, so the tree left standing keeps its own.
  - **Wood:** one for every six blocks of trunk, up to 12, and ten minutes for each. A small oak gives 1, a pine 2,
    a big oak 6 or 7 and a giant 10 to 12.
  - **What isn't a tree:** a building's posts, or wood with no leaves on it, loses only the column you strike, as
    before.
  - **Trees grow back** an in-game hour after you fell them (about three real minutes), block for block as they
    were, even if you have gone away or saved and loaded since. They wait while you or anyone else stands where they
    would grow, and leave alone anything you have built in their place.
  - **Old saves:** every tree chopped in an older save is standing again, whole, when you load it.
  - **Not on the treetops:** monsters, wanted felons, contract packs and Clementine are put on the ground, under the
    canopy, never on top of the leaves; so are you when you start deep in the Great Forest, even where tall grass
    or flowers grow under the trees.
  - Tests: `tests/felling.test.mjs`.
- A chest's screen sorts what is in it, and what is in your pack beside it when the chest is yours, into sections:
  weapons, armour and clothing, potions, food and drink (raw meat too), herbs, hides, ore and stone, magic and books,
  tools, other goods. Each stack takes or stores one at a time or the whole stack. One **Take all** at the top of the
  chest takes everything in it, coin included, in one go (one theft, if the chest is someone else's); a chest that
  isn't yours then shuts, and a toast says what you took. Your pack's side stores a whole section at once.
- **Pictures of what you wear** (Inventory tab). Each equipment slot shows a drawn picture of the piece in it, its name
  under it and its border in the colour of its rarity; an empty slot shows faintly what goes there. Weapons, shields and
  armour are the ones seen on people; every ring, amulet and other trinket has a picture of its own. Tap a slot for the
  piece's details, as before.
- **Pictures in the pack** (`js/render/goods.js`, `js/data/packpics.js`). Every line of the pack's list has its picture too,
  and so has the piece's own window: equipment as in the slots, and a painted model for each potion, meal, tool, material and
  letter. A tome or a scroll shows the sign of its spell in the spell's colour, its metal finer with the tier; an essence
  shard holds the sign of its affix. A picture is drawn once, when its line first comes on the screen, and kept.
- **Your pack in compartments** (Inventory tab). A row of kinds, each with how many pieces: weapons, armour, shields,
  headgear, gloves, boots, cloaks, trinkets, potions and food, scrolls, books, tools, materials, quest items. All
  shows every kind folded shut with its count and pictures of the first few; a kind opens split into groups that each fold
  away and stay as you left them: weapons by sort (daggers, swords, greatswords, katanas, axes, greataxes, maces and
  clubs, spears and halberds, bows, staves, wands, fist weapons, firearms), armour by weight (clothing and robes,
  light, medium, heavy), books into manuals and tomes by tier, potions and food apart, essence shards, materials and
  trade goods apart.
  - Pieces alike are one line (Iron Dagger ×6), set out in a grid that becomes one column on a phone.
  - Search by name; sort by rarity, value, level, name or newest; show only what the character on show can wear,
    only what is better for them, only locked or only unlocked pieces. Fold all and Open all.
  - Each piece of equipment says on its card what it gives (damage, defence, critical chance…), every figure marked ▲ or ▼
    against what is worn in that slot now, and what it would lose; then in one line whether it is better or worse for the
    character on show and by how much (by their profile, the same measure as Auto-equip), what it would cost them that the
    piece does not say (armour they are not trained in), and the piece it is compared with. ✕ says why they cannot put it
    on now; for one they only lack the levels for, what it will be worth then.
- Other people's chests are usually locked: shops, inns, halls, temples, smithies and the Den nearly always (a simple,
  fair or good lock), homes more often than not (simple or fair); bandit caches (fair) and crypt hoards (good) too.
  Your own never are. A locked chest asks before it opens. Pick the lock with a lockpick: a minute a try, a chance on
  your Lockpicking skill, Dexterity and the lock (Thieves, Assassins and Ninjas pick better, and snap fewer picks; a
  failed try snaps the pick half the time). Every try teaches you a little, an opened lock more, and it stays open.
  Or force it on your Strength: no picks, two minutes a try, and loud. Picking someone's lock is theft in the act,
  seen by whoever notices you at it; forcing it is heard by anyone near, like a fight. Lockpicks sell at the general
  store and the Den, and thieves start with three.
- Forcing a chest can split it instead (this game's own rule). Each try is one roll: the hasp tears free, or the
  chest splits, or the lock holds. The chance to split it starts at 8% on a simple lock, 12% on a fair one and 16% on
  a good one, and every try at that chest adds 8% more (up to 95%), so the lock screen shows both chances before each
  try and how many tries the chest has taken. A split chest takes everything inside with it; only a World Item comes
  through whole, and the coin spills out to be picked up. Once nothing is left in the wreck it is gone from the
  ground for good (in a foreign city's streets the splinters stay, empty). Picking a lock never splits a chest.
- **Teammates take a turn at a lock too.** The lock screen lists you and every companion with you, each with their own
  chance to pick it (their Lockpicking, Dexterity and thief's training) and to force it (their Strength). Whoever is
  at the lock learns from it, and the party's first lock of a grade gives its XP to whoever opened it. A companion
  gets three tries at a chest, picking and forcing together, and then gives up on that chest for good; the screen
  shows how many each has left. You never give up. The count is kept on the chest, so it holds across saves, and the
  next chest gives everyone three fresh tries. A beast, a monster or a made thing in the party has no hands for a
  pick, but can still put its weight to forcing it. Forcing strains the chest the same whoever does it, so the
  chance to split it climbs with every try, yours or theirs.
- Melt spare gear down and rework it into a better metal. Ask a smith while his forge is lit (Gerd Brenner in
  E-Rantel, 07:30–19:00) and he melts any plain metal weapon or armour into ingots for a small fee. He recovers about
  two thirds of the metal by weight; crude gear is half slag, and leather, wood, cloth and one-of-a-kind pieces have
  none. "Melt everything" asks you to confirm first. He also reworks a piece one metal up: crude, then iron, steel,
  mithril, orichalcum, adamantite. A Crude Longsword becomes an Iron Longsword, and gear you are wearing is changed
  where it sits. It takes ingots of the new metal (half the piece's weight). He uses yours first, sells you the rest
  and charges for his labour. Each smith has a limit. Gerd works iron and steel, the smith in the Royal Capital
  works mithril, and the Imperial Armoury in Arwintar works orichalcum. No smith in human lands works adamantite:
  the master smith on Feo Jera's smiths' row does, and the other two smiths there work mithril.
  You can also melt at a forge and rework at an anvil yourself, with no fee. You get back less metal until your
  smithing is good, each metal needs a skill level (steel 10, mithril 30, orichalcum 45, adamantite 60), and you
  must have every ingot. The prices are set so neither melting nor reworking turns a profit when you resell.
- **Combining gear** (this game's own rules: data/affixes.js, rpg/forge.js; tests/forge.test.mjs). Spare equipment is
  worth more than its sale price. "Combine gear…" at a smith (while the forge is lit) or at an anvil of your own opens
  six tabs:
  - **Infuse:** pour the essence of one thing into a piece, where it stays as an **affix**. Every weapon, armour and
    trinket has an essence of its own, read off what it does (a dagger is Keen, a greataxe Brutal, a mace Stunning,
    armour Guarding, a ring that raises Strength Mighty, a robe that raises spell power Arcane), and so do many
    materials (an Ember Core is Flaming, a Rime Shard Frost, Storm Glass Shocking or Grounded, Troll Hide Mending, a
    Dragon Scale Guarding or Emberward, Holy Water Hallowed, Lich Dust Accursed or Vampiric, Alchemist's Fire
    Flaming or Searing, History of the Kingdom Clever, The Six Great Gods Wise). Better and rarer gear gives more
    points. The same affix poured in again adds up: grade I at 1 point, II at 2, III at 4, IV at 8, V at 16. There are
    37 affixes: edge (Keen, Cruel, True, Brutal, Sundering), elements (Flaming, Frost, Shocking, Hallowed, Accursed:
    one at a time), effects on a hit (Venomous for poison, Serrated for bleeding, Searing for burning, Stunning: a
    weapon can carry all four, each rolled on its own), Vampiric, magic (Arcane, Blessed, Sage, Flowing, Commanding),
    body (Guarding, Warded, Nimble, Vital, Mending, Countering, Striding), four wards against an element, and six
    attributes. A piece has room for 2 affixes (common), 3 (fine, rare), 4 (Legendary and divine) or 5 (World); a
    full piece asks which one to burn away. **Every Legendary and World piece of equipment** takes affixes and a
    temper to +3 at a smith: the story's own (the Floor Guardians' arms and armour, the Kingdom's treasures, the Guild
    Ring), World Items and cursed pieces, and rings, amulets and cloaks as well as arms and armour (a ring or cloak tempered gains +1 Defence a level). It stays what it is: the Guild Ring still
    takes you to the Tomb, Ginnungagap still opens its rift, Longinus still counts its one charge. Its smith's labour
    is set by its level (most of them are beyond price). Below Legendary, the story's own gear and cursed pieces
    take no affixes, as before. One-of-a-kind pieces are never distilled, welded or folded away.
  - **On a two-handed weapon every affix and every resonance counts twice** (data/twohands.js `affixTimes`), at the same
    price and in the same number of places: it takes the slot a shield or a second weapon would have had, and that
    piece's affixes with it. Every two-handed weapon has this, muskets and rifles included.
  - **Resonances:** 22 sets of affixes (most of them pairs, two of them three) that ring together into something
    more, and name the piece: Flaming and Cruel make it Volcanic (more fire), Keen and Cruel Executioner's,
    Guarding, Warded and Vital Bulwark, all three elemental wards Prismatic, Vital and Mending Phoenix, and so on.
    The Codex tab lists them all, with what each affix does on a weapon, armour and a trinket.
  - **The work can fail.** Grades I–II always take; III, IV and V are harder (92%, 80%, 62%). A smith adds 15%, your
    own smithing up to 30%. What you pour in is spent either way. Catalysts: a Gemstone adds 20% to the chance,
    Ectoplasm gives the essence back if it fails, Lich Dust adds 15% to the chance of a flawless result (double
    points; 5% without it, 10% at a smith's). A smith's forge reaches grade III (Gerd), IV (the Royal Capital's and
    Feo Jera's mithril smiths) or V (Arwintar's Armoury, Feo Jera's master smith); by your
    own hand you need smithing 10, 25 and 40 for grades III, IV and V, and every piece of work trains it.
  - **Distil:** draw one essence out of a spare piece into an Essence Shard to keep, sell or pour in later (the piece
    is used up). **Purge:** draw an affix back out of a piece as a shard at half its points. **Weld:** two pieces into
    a greater kind (two daggers make a shortsword, a longsword and a dagger a katana, a spear and a battleaxe a
    halberd, two chain shirts a chainmail, two iron shields a tower shield; 26 recipes, in the better metal of the
    two, keeping the best of both pieces' affixes that fit). **Fold:** three alike into one of the next metal,
    keeping the host's affixes.
  - A combined piece is an ordinary item: it can be tempered, runed and reworked to a better metal (its affixes stay),
    and its window shows every affix, grade and resonance. **Lock** a piece in its window: combining will not use it
    up and auto-sell will not sell it.
- **Auto gear** (rpg/autogear.js; tests/autogear.test.mjs), three buttons with their own settings, kept in your save:
  - **Remove** and **Remove all** (in the pack, under the Auto-equip buttons): Remove takes off everything the selected
    character wears; Remove all takes off everything the whole party wears (those waiting somewhere too), after asking.
    The Guild tab (above its members) and the Lair tab (above the ranks) have a Remove all for all their members,
    wherever they are. Everything taken off goes into your pack, colours kept, so the pack gets heavier. A cursed piece
    that breaks when taken off (the Crown of Wisdom) is left on; take it off by hand if you mean to break it.
  - **Auto-equip** (in the pack: you, the selected companion, or the whole party; also at shops; and on the Party,
    Followers and Lair tabs, for each one or the whole group). Each character is
    rated on their own character sheet by a **profile**: Striker, Defender, Archer, Skirmisher, Arcane caster,
    Healer, Nature caster, Bard, Trickster (Trap Trick's: Trick power), Magic swordsman (Rimuru's: spell power, then the blade. A sword, which in his hands
    aims and strikes with Intelligence, is only changed for a better sword; with a staff, or nothing, he gets whatever is best) or Balanced, chosen from their classes and the
    skills those have taught them (what each skill draws its strength from, and what it needs in hand), picked by
    you, or your own weights on 19
    measures (weapon damage with accuracy and criticals, defence, magic defence, evasion, HP, MP, spell, nature,
    healing, Trick and Worship power, presence, fortitude, move, range, regeneration and drain, resistances, disguise, spell failure in
    armour). It tries every piece in the pack in every slot, pairs a one-handed weapon with the best shield or
    off-hand weapon, puts a shield away for a two-handed weapon, and goes round until nothing better is left. A
    preview lists every change before anything moves; untick anyone to leave them alone. Settings: the least gain
    worth a swap, untrained weapons and armour allowed or not, keep a disguise, never cursed pieces, locked slots and
    "leave alone" for each character, their order, and **sharing**: everything the party wears goes in one pool and
    is shared out again. Sharing is set apart for the party, your people and the lair.
  - **Gear in your own chests** (rpg/homegear.js) counts as if you had it with you, wherever you are: what lies in the
    chests of your house, of your guild's house and the rooms under it, of the buildings on your land, in the land's
    store, in the chests of the lair you hold and in its hoard, and in your people's store at your house. The pack page
    lists it with the place it lies ("In your chests" shows only that), says how it compares, and puts it on whoever's
    page you are on: you, a companion, one of your guild or lair. Every auto-equip counts it (party, guild, lair), and
    auto-buy does before it spends anything. A piece leaves its chest when it is put on; what comes off goes in your
    pack. Only gear, and only from what is yours: not a rented room, nor another player's guild house. In a co-op world
    each player's land has chests of its own. The hoard now takes anything (the Lair tab, "Open the hoard", when you are
    there); raiders carry off half the food and stuff, never the gear, and it comes with you if you give the lair up.
    Your people's store, where those who work for you at home put what they make, opens from any chest in the house.
  - **Which class are you looking for?** (ui/aimpick.js.) Auto-equip asks first. The base classes are pictures: press one
    and you see the best gear for it. Hold one, or press its arrow, and it opens into its advancements and their true
    awakenings, to press one of those instead: a Ranger's gear, a Gunner's, or a Gunslinger's. The classes of your race
    work the same way, and "As you are" goes by the classes you have now. For the whole party, everyone is on one screen
    with their own row of classes, and one button shows the gear for all of you. The gear is judged as if they had
    walked that road to its end: by what its skills draw on, and with its own weapons (a Gunner gets a gun, a Sharpshooter a
    bow, a Beast Tamer a whip) as long as there is one to be had. A class of a race is judged by what it makes them good at,
    with the weapons their jobs have taught them. Each one's choice is kept until it is changed, and counts wherever gear is
    compared for them. At the guild and in the lair nothing is asked: your people there get what suits the classes they have.
  - **Who gets a piece several could use:** whoever's classes and skills it suits best, not whoever is first in line:
    a staff goes to the one with the spells for it, a musket to the one whose skills need a gun, a tower shield to the
    one who holds the line. What someone already wears stays with them unless it suits another clearly better, and
    nobody is left with an empty place they had filled. The order only settles it when it suits two equally. The
    preview says who else could have used each piece.
  - **Your people and the lair** draw only on what is loose in your pack or in your own chests, and what the others in
    that group wear: nothing the party has on is ever taken for them. Golems and other made bodies, and beasts (Hamsuke, wolves),
    wear nothing, so they are left out, and the window names them. The settings' Characters page lists whichever
    group you opened it from.
  - **Monsters of a person's shape wear gear too** (character.js wearsGear, gearGain): goblins, hobgoblins, goblin
    archers and shamans, ogres, trolls, lizardmen and the walking dead in your lair or service. They still fight in
    their own bodies, and what the gear adds is what the same pieces add to anyone of their level against wearing
    nothing: harder blows, defence, evasion, health, resistances, and the weapon's reach and kind of blow (a goblin
    with a longbow shoots from range). Their gear is not drawn on them.
  - **Auto-sell** (at any shop, and the markets abroad). Lists what this shop buys that the rules say can go, each
    ticked, with the total; what is kept back is listed with the reason. Settings: which kinds (weapons, armour,
    trinkets, essence shards, materials, potions and food, scrolls, books, tools, trade goods), nothing rarer than a
    rarity you choose, keep upgrades for anyone in the party (and by how much), so many spares of each kind of gear,
    three of anything that can be folded, so many of each potion and scroll, crafting materials and shards, combined,
    tempered and the story's own pieces, and a lowest and highest value. Locked pieces are never sold.
  - **Auto-buy** (at any shop, and the markets abroad). Finds what in the shop beats what each character could put on
    from the pack by enough, within a budget, and tops up the stores you keep (potions, rations, antidotes: your
    list, your counts). Settings: the share of your money to spend, a reserve it never touches, the most for one
    piece, the least gain, biggest gain or best value first, so many pieces for each character, trained gear only,
    and whether what is bought goes straight on (the party's gear is then settled again).
- **Tailors.** The clothier's stall in E-Rantel's market square (Wilma Lind), the silk merchant's stall on Arwintar's
  plaza, the cloth-and-silk stall on Re-Estize's plaza, the vestment-maker's stall on the Holy City's market
  square, the tailor's stall on the Council City's market square and the cloth-and-furs stall in Feo Jera's market sell
  clothes and also tailor, in market hours (07:00–18:30).
  "I'd like some clothes made, or a fitting" opens their wardrobe:
  - **A fitting** for whoever is there: you, anyone in your party, or one of your own people (followers you made,
    guild members) standing with you. Wolves, golems and other bodies with nothing to wear are left out. Choose what
    they wear from the clothing in your pack (clothes, robes, a gi, a cloak, a hat or hood, gloves, footwear).
    Armour stays with Equipment. Then choose the colours that show on them: shirt (a dress, on a woman with nothing
    over it), trousers, cloak, and the dye of a robe, vestments, a gi or silk. A shirt under a robe or trousers
    under a gown is not offered, because nobody would see it. A figure you can turn shows the result before you pay.
    Putting clothes on is free and takes no time. New colours cost 2–12c each and take an hour. Colours belong to
    the garment (this game's own rule): the clothes carry the shirt, trousers and dye, a cloak its own colour, and
    armour keeps its own. Taken off, a garment keeps the colours it was worn in, and whoever puts it on next is seen
    in them, so two robes in your pack can be two colours. Your pack, chests, the land's store, this list and
    "Offer a gift" name each one by its colours ("Apprentice Robe, crimson"). A garment never worn ("new") is first
    worn in the wearer's present colours.
  - **Made to measure** while you wait, from what you carry: Traveller's Clothes, a Monk's Gi, an Apprentice Robe,
    a Wool Cloak, a Hood & Mask (cloth); a Leather Cap, Gloves and Boots (leather); and three garments only a tailor
    makes. The **Spider-silk Shirt** (8 spider silk) has defence 3, still counts as cloth for Unarmoured Discipline
    and needs level 3. The **Silk-lined Cloak** (a bolt of Imperial silk and 2 cloth) gives defence 1 and evasion +2.
    **Silk Finery** (2 bolts and 1 cloth) gives defence 1 and Charisma +2, which counts towards prices, persuasion
    and presence. It is a buttoned doublet over a linen shirt, or a gown to the floor. Materials and labour come to
    a little less than a shop's price. Leather work uses your leather first, then wolf pelts and boar hides, which
    the tailor has tanned at 2c a pelt (two leather each; any leather left over is yours). A garment made for
    someone who is there is put on them. One made for your pack is yours to give, or to put on one of your people
    at home through Equipment.
  - **Dresses** (this game's own; data/items.js DRESSES; tests/dresses.test.mjs): sixteen of them, worn by women
    only. A man can't put one on, and one comes off anyone who can no longer wear it (the Draught of the Other
    Self). Cloth ones are a tailor's, and take a dye over their own colour: the **Linen Sundress** (Charisma +1),
    **Townswoman's Dress** (with an apron), **Pinafore Dress** (+1 healing), **Travelling Dress** (evasion +2),
    **Dancer's Dress** (evasion +4, Charisma +1), **Velvet Ball Gown** (Charisma +3), **Temple Vestment Dress**
    (+3 healing, +6 MP), **Spellweave Dress** (spell power +3, MP +12), **Spider-silk Dress** (defence 4, evasion
    +3), **Moonlace Gown** (level 25) and **Starlight Gown** (level 40: spell power +8, MP +30, magic defence +8).
    Light and medium ones are an armourer's: the **Riding Habit**, **Battle Dress** (as good as leather armour),
    **Mail-skirted War Dress** (medium, defence 8), **Mithril-thread Dress** (level 22) and **Orichalcum War
    Dress** (level 45, defence 18). Where: general stores and village stores (the plain ones), clothiers and the
    Ninth Floor's Clothier, the Armoury, the Magician Guild and the Temple (the better ones by your guild rank), the
    Golden Pavilion (the Dancer's Dress), and noble manors' loot. A tailor makes eight of them to measure (sundress,
    day dress, pinafore, travelling, dancer's, temple, ball gown, spider-silk). Each is drawn as a dress: to the
    knee or to the floor, with its own bodice, hem trim, girdle, apron, mail sleeves, or a caster's long sleeves.
  - **Clothes as gifts.** "Offer a gift" lists clothes first. Your own people put the garment on. Anyone else is
    seen in it from then on, in the garment's own colours: a robe, a gi, silk finery, a cloak or a hood changes their
    figure. Guards and knights keep their uniform, and the famous keep their own look.
- **The barber's chair.** A barber keeps a chair and a barrel of water at the edge of each market: east of the
  fountain in E-Rantel's market square, south-west of the fountain on Arwintar's Central Plaza, at the east end
  of the north stalls on the Royal Capital's plaza, at the south edge of the Holy City's market square, at the south edge of the Council City's, and at the south
  edge of Feo Jera's market under the mountain. They work market hours (07:00–18:30) and are gone at night.
  "A haircut, a shave, or my ears ringed" opens the chair. It works for you, anyone in your party, or one of your own
  people standing with you. You can choose:
  - a new cut (any style your race and sex can wear, 3c);
  - the hair dyed (8c);
  - a beard trimmed, grown, shaved or changed (2c, men of races that grow one);
  - ears pierced and ringed in silver (12c) or gold (40c), or the rings taken out (1c).
  A figure you can turn shows the result before you pay. Prices follow who you are, as in shops. It takes an hour.
  Skin, eyes and the face itself are past any barber's skill.
- **The Mirror of Remaking** (this game's own invention, in the manner of YGGDRASIL's appearance items). The Magician
  Guild sells it for 6000c, and it can turn up in a crypt's hoard. "Look into it" from its item window, for you or
  anyone with you, opens the appearance designer from character creation without the clothes. You can change skin,
  height, build, eyes, an odd eye, freckles, a scar, face paint or markings, spectacles, earrings, hair and the
  race's own features (an elf's ears, an orc's tusks, a demon's horns and tail, an angel's wings, and so on). Race,
  sex and clothes stay. The glass clouds after one use.
- **Changing race or sex** (this game's own, in the manner of YGGDRASIL's items). The **Draught of the Other
  Self** (the Magician Guild, 2500c; the Tomb's buyer, once you have traded 4000c with it) remakes whoever drinks it
  as the other sex: race, levels, name and everything learned stay, and what the new body cannot have (a beard on
  a woman) is gone. The **Incense of Rebirth** (only from the Tomb's buyer, once you have traded 15000c with it)
  does what the Seeds of the World Tree do, as often as you can buy it: the race of your choice, job levels kept,
  racial levels the new race cannot hold unmade to be chosen again. After either, features the new race does not
  have (a demon's horns on a dwarf, a hair colour it does not grow) fall back to the new race's usual. Both are used
  from the item window, outside battle, on you or anyone with you.
- Neither the barber, the Mirror, the Draught nor the Incense touches the famous: Clementine, Brain and the other
  characters from the story keep the look and body the story gives them. Wolves, golems and other bodies with no
  hair or face are left out.
- Crime with consequences: theft, pickpocketing, trespass, assault, murder. Witnesses remember you, bounties are set
  per region, guards confront you; pay, talk, go to jail (time passes) or resist. A pickpocketing victim who
  catches you (awake, or woken by a fumble) is a witness, even when nobody else is around.
- **Wanted only where there is a watch** (the owner's rule; rpg/law.js, tests/law.test.mjs). A price goes on your head
  only in E-Rantel and the six foreign cities, where guards walk the streets to come for you and take the fine.
  Everywhere else a crime costs karma, and whoever saw it remembers, but there is no bounty, no cell and no loss of
  standing with the kingdom:
  - Hollin Hamlet, the Roadside Waystation and the lizardmen's villages: nothing more than that.
  - Carne Village is the Tomb's. Each of its people you kill costs you 40 favour with Nazarick (never below nothing),
    and Enri, Nemu, Nfirea, Lizzie or Lupusregina makes the Tomb your enemy (see The Sorcerer King's protection).
  - An older save that still has a price on your head in such a place has it struck off when it is loaded.
- **Caught with your hand in their purse** (sim/monsterview.js catchFightChance; tests/monsters.test.mjs), they may
  go for you there and then instead of only shouting: a farmer or a shopkeeper seldom (10-15%), a guard or a thug
  often (65-75%), more often if they are five levels above you and half as often if five below; a child never.
  The story's strongest nearly always do: the Sorcerer King every time, Narberal 90%, Lupusregina 85%, Momon 60%.
  Fight them, or try to twist free and run (your Dexterity and Stealth against how far above you they are: next to
  no chance against Narberal at a low level). Losing that fight doesn't kill you; they beat you, take back more than
  you tried to lift (60% of your coin), and where there are guards they drag you to the cells. Fighting back is no assault on your
  record, but killing them is still murder.
- **Witnesses have to see it.** Bystanders use the same senses as monsters and guards (below): out to 11 paces for
  quiet crimes (theft, pickpocketing, trespass), each one rolls whether they saw it, from where they face, the
  walls between you, the light, your stealth and whether you were running. A crime in front of someone is nearly
  always seen; one behind their back often isn't. A fight or a killing is loud: everyone within 20 paces knows.
- **Attacking someone in their sleep** is a fight like any other, with a sneak attack's advantage: it opens as an
  ambush (below), so your side gets a full round before they move and they wake off guard, every blow landing
  like a sneak attack until their own first turn. The prompt shows their level and the danger to you first.
  Someone stronger than you is not made weaker by being asleep, and guards close by join in. Momon and Nabe never
  go to bed: at night they are in their room at the inn, awake (Nabe keeps watch, and there is no one under
  Momon's armour who needs sleep).
- **Sneaking up on people.** Walk (don't run) up behind someone awake who hasn't noticed you and the prompt reads
  "Sneak up on … (unseen)". From there you can pick their pocket with a better chance (+25%), attack from behind
  (the fight opens as an ambush, below), speak to them, or leave them be. A failed pick makes them spin round.
- **Guards have to notice you.** While you are wanted somewhere (a bounty there, or a monster seen in town), each
  guard notices you the way a monster group does (below), out to 14 paces, with the same meter over their head;
  when one has, they and the guards near them confront you. A guard who sees the crime, or catches your hand in
  their own pocket, knows you at once. Any other guard who hears the cry turns to look and is already half way to
  noticing you. If you run or talk your way out, they leave you alone for a while.
- **Loading a save never throws you straight back into a fight** (game/entities.js updatePack; tests/loadgrace.test.mjs).
  Every fight autosaves first, so losing one puts you back beside the enemy. Loading then gives you what getting
  away from them would: groups close by go back to their places, a note says you have a few seconds, walking into
  them starts nothing for about ten seconds, and they only start looking for you again after twenty. Stay where
  you are and they come for you; groups you meet once the load is behind you get no such grace.
- **Any guard takes your fine** (game/dialogue.js fineOpt; tests/fines.test.mjs): when they stop you, when they
  square up to you or surround you for a monster, or when you simply walk up and talk to one. Paying clears that
  town's bounty. It does not make a monster welcome: the guard still stands in your way, and you still have to talk,
  show your plate, fight or walk away.
- Hire mercenaries for a daily wage, befriend NPCs into companions (a good-hearted one leaves if your karma falls
  below −300).
- Heteromorphic races are feared in human towns until you hide your face (or are shunned, and charged more), until
  E-Rantel becomes the Sorcerer Kingdom, after which they are tolerated. But **not everyone is afraid of a monster**
  (sim/monsterview.js; tests/monsters.test.mjs). Each person has a temper towards monsters, always the same for the
  same person: afraid; wary whatever you do; would rather fight one than run; kinder to monsters than to their own
  kind, because they have seen how monsters are treated (they charge 15% less and are easier to befriend and court);
  drawn to one (they would come with you: free if they like you, for a day's wage if not); or not bothered at all.
  Farmers and townsfolk are mostly afraid, guards and adventurers mostly spoiling for a fight, priests hunt the dead,
  merchants are mostly wary or only care about coin, and people who are not human themselves are seldom afraid.
  How strongly they feel it turns on three things:
  - **level:** someone twelve levels above you is not afraid of you at all, and someone below you is more afraid;
  - **karma:** a good name makes people less afraid (karma 300: the afraid hold their ground), an evil one more;
  - **standing** (0-100): what you are known for where you are: karma/10 (−50 to +40), your plate (4 a rank),
    quests (up to 15), kills (one per 8, up to 15), level/2 (up to 20), how this place's people stand towards you
    (/4), and a ruler's writ (+20). "What do folk here make of people like me?" shows yours, part by part.
  So the frightened panic and cry for the guards, someone strong enough who wants a fight squares up to you (talk
  them down, show your plate or a writ, fight, or walk away; they started it), the wary deal with you at 35% more,
  and the rest talk to you as anyone would. Only those who would run or fight build the stare (below; the wary half
  as fast); if only the wary saw you, they keep their distance and nobody shouts. The guards who stop a monster
  listen better to a name, and stand down for a guild plate (sometimes) or a ruler's writ (always). **Every
  Adventurers' Guild receptionist registers every race**: uneasy, perhaps, but the guild's people never run.
  The story's people take you as they would in the books: Enri, Nemu, Nfirea, Sebas, Tuare, Evileye, Dyne and
  Imina are kind; Ainz and Narberal and Lupusregina are kinder to a heteromorph than to humans; Renner, Fluder and
  Clementine are drawn; Gazef judges by deeds, and Climb, Ainzach and Panasolei stay wary; Lakyus will put an evil
  undead back in the ground; Igvarge would hang you on Kralgra's wall; Momon, Lizzie, the twins, Gondo and the
  lizardmen don't care; Brain goes white at a vampire.
- **A monster can prove its worth.** Standing opens the doors that were shut to monsters seen for what they are:
  the Emperor's audience at 35 and the King's at 50; the Empire's army at 25 and the Royal Army at 40; a trading
  licence at 15; ordination at 50; a title from the Crown at 60. Kneel before the King (karma 0 or better) or the Emperor seen for
  what you are and offer your service, and he gives you a writ under his seal: you are under his protection in his
  realm (standing +20 there; guards who stop you stand down). The adventurers for hire take a monster with a name:
  Belliba and Gagaran at standing 30, Moknach at 40, Ilse Morrow at 50, Lakyus only at 70 with karma 150 (she sees
  the dead through any disguise), Tia and Tina whatever you are; Igvarge never.
- **The temple does not sell the Priest class.** A mentor teaches it, as every class. A cleric who asks Father Anselm at
  E-Rantel's temple (or the chapel priest in the capital) how to become a priest of the Four is told who does, and
  she is marked on the map. Vows taken before the class tree came still stand, and he will speak of them. Father
  Anselm is wary of a monster, never violent, so the dead can ask him too.
- **Gifts at a temple's altar buy back a bad name, up to a point.** Give 50c, 5, 25, 50, 100 or 250 gold, each at the
  same rate: a point of karma for every 25c (5 gold is +20, 100 gold +400), and the temple's standing a point for
  every 50c. Each gift shows what it will buy before you give it, the altar shows your karma and your purse, and
  after a gift you can give again straight away. One more choice gives just what it takes to reach the next mark
  in one go: from Evil, enough to be counted Neutral (−149); from there, enough to reach 100. **No gold buys karma
  past 100.** A gift that would take you past it buys only up to 100; at 100 or more a gift buys none (the temple
  still thanks you, and its standing still rises) until your karma falls below 100 again. Karma earned past 100 by
  deeds is never taken back by giving. So a name the Four count Good (150) has to be earned. The undead can give, though the altar will not hear them pray.
- How well you are hidden shows as Disguise on the inventory
  screen: a Traveller's Hood & Mask 70%, a closed helm 80%, a cloak over either +10%, and heavy body armour with
  them +15% (95% at most). The hood alone is enough for shops, the Guild and hired swords to deal with you, but
  people who can see you slowly work out what you are, faster in a crowd and slower at night, and the stare fades
  when you step out of sight. A violet stare meter, drawn like the notice meter, shows it over the (up to three)
  people looking, "?" past halfway (with a warning) and "!" when they cry out; out of sight it shows over your own
  head, eye shut, while it drains. With three people looking by day: undisguised, under a
  second; the hood, about 15 seconds; hood or helm and a cloak, about two minutes (two people never see through
  that, nor anyone at night); 95%, never.
- Found your own guild (needs level 10, a property (a house, or the manor on your land), Iron rank or 5 quest deeds, 200c), then create custom guild NPCs
  Nazarick-style from a level budget that grows with your level: race, class, level, karma, looks, personality,
  setting, backstory.
- **Lairs** (rpg/lair.js; tests/lair.test.mjs): what the cities' hated and shunned peoples hold instead of a guild
  (never both). Nobody builds one: beat its master in it and you are asked whether to make it yours.
  - **The lairs:** the Goblin Camp (its new Goblin Chieftain), the Old Iron Mine (the troll), the Sunken Crypt (the
    elder lich), the Wise King's Hollow (beat Hamsuke there and it can be your second), the Hillside Cave (beat
    Brain Unglaus in the Death Contract's own cave and it can be yours, with him as your second), and, late, the
    three strongholds of World Savior's chains.
  - **Taking one:** the old master's followers still standing submit, as many as there are beds (the rest scatter),
    and are ranked by strength. The lair counts as cleared for quests, and you lead a party of four.
  - **The Hillside Cave and Shalltear:** if the cave is a lair on the night Shalltear comes for the Death Contract
    (day 11), she kills the company's men there and leaves the rest of the lair alone. Brain, if he is there,
    finds his sword cannot scratch her and runs; he comes back two days later, shaken.
  - **Ranks:** you are its lord; under you, one second, up to three lieutenants, members, and thralls (captives who
    work but never fight or rise). Everyone obeys whoever ranks above them, and each who commands keeps a few in line:
    you two, a second or lieutenant four. Raise or lower anyone. Pass over someone stronger and ambitious, or put
    someone down, and they resent it.
  - **Governing:** no city helps: no taxes, no watch. Members are fighters (with you), guards, hunters (meat and
    hides into the hoard) or labourers. Labourers dig the room you order, or else gather what the lair has round it
    (wood and mushrooms, ore and stone, bone…).
  - **Necessary** (rpg/needs.js; tests/needs.test.mjs): a member set to it does whatever the lair needs most that
    morning, and again when raiders are on the way; their card says what and why. In order: everyone guards when a
    raid is coming (the strongest first); hunters when food is short (enough to cover a day's eating, more when it is
    nearly gone); a guard when thralls are held and nobody watches them; everyone digs a room you ordered; gather
    what the rooms not yet dug to their max still want; one lays in food when there are under a week's
    stores; otherwise they keep watch. Thralls, and anyone with only one kind of work, cannot take it.
  - **Food:** members eat from the hoard, one share for every two mouths (the dead do not eat). After three hungry
    days the weakest leaves.
  - **Rooms, not buildings,** paid in materials and days of labour. Every room can be dug to its own max (dens 3,
    traps 2, walls 2, the rest 1: 12 in all), whatever else the lair has dug; they share no cap. The materials come out of
    the hoard first and then your pack, wherever you are: away from the lair the order goes through your second and
    what it needs from your pack is sent along ("Need 12 stone (1 in the hoard, 4 in your pack)"):
    - sleeping dens (4 more beds each);
    - a larder (more from hunting, full rest);
    - an armoury (+20% defence in raids);
    - a hoard chamber (holds three times as much);
    - traps and pits (raiders lose a tenth of their health per level);
    - walls (raids come a third less often per level);
    - holding cells (beaten adventurers become thralls);
    - a back tunnel (when a raid is lost, those at the lair escape instead of dying).

    Ordering a dig away from the lair needs a second to carry it out.

    **Hire hands** (the button beside Dig it out): for a steep price, a crew digs the room out at once. The price is
    the room's days of labour (or what is left of the one being dug) times the day's wage for the work (timbering
    for dens and larder, cutting rock for the hoard chamber, walls and back tunnel, iron work for the armoury, traps
    and cells), with danger money (half again in a bandits' cave, double among monsters, triple among the dead), times
    40 for doing it all at once and keeping quiet, and a quarter more for every room the lair already has. A back
    tunnel at a monster lair with nothing dug yet costs 320 gold. The materials are still the lair's to find, and
    ordering the dig from away needs a second, as for any dig.
  - **Raids:** you are warned two days ahead. They come from the old master's kind or, once the lair is talked about,
    from adventurers the Guild sends, a team fit for you and a rank higher after each team that fails. Be there and
    fight alongside the garrison, or let them meet it without you. A lost raid plunders half of everything in the
    hoard and kills those who fell. Raiders never take the lair itself, and those of the story come through hurt.
  - **Challenges:** rare (never in the first eight days, then at least twelve days apart), and only from your
    second and lieutenants who have not accepted their place. It is a one-on-one fight with no running.
    - Beat them and choose: keep them, lower them, drive them out, or kill them (not those of the story).
    - Kept, they go off and train and come back three levels stronger. After two to four tries most give up and
      accept their place for good; now and then the proudest never do.
    - Lose, or step down, and the challenger (or your second) rules. Your people are theirs until you come back
      and beat whoever holds it, or give up your claim for good.
  - **Moving to another lair.** One lair at a time, but you can change it. Beat another lair's master in its own
    lair and the offer to take it says what you give up ("Give up Old Iron Mine and make Sunken Crypt your lair").
    A lair that stands empty needs no fight: when its master is gone from it (dead, fled, or serving you, as Brain
    does once he joins your lair) and nobody of theirs is left in it, or the place was cleared and has not filled up
    again, walk in to its heart (the cave's hall, the camp's fire, the mine's deep end...) and the prompt is "Make
    Hillside Cave your lair" (game.js lairEmpty). Do not step down from your old lair first: that hands it and your
    people to your second.
    Take it and your people come with you, ranks and all, carrying the hoard. The old master's followers in the new lair
    stay only while there are beds left over. What you dug out of the old lair (dens, cells, traps...) stays behind,
    and word of the new place takes a while to get round (half the notoriety). If your old lair is held against you
    (you lost a challenge or stepped down), taking another lets it go for good: whoever holds it keeps it and those
    who answer to them, while those you raised yourself and those of the story leave it to follow you. The Lair tab
    also has "Abandon it" beside "Step down", and says how to move.
  - **Who serves in a lair:**
    - the old master's followers;
    - those of the story who yield to you (Hamsuke, Brain and Clementine join a lair as they would a
      guild; Gondo and Foresight only join guilds), and Rimuru and Frieren once they travel with you for good;
    - wild monsters you beat that submit (now and then, if there is a bed; the dead only to an undead lord);
    - captives from the cells;
    - kin who drift in to serve whoever holds it;
    - and those you raise yourself (below).
  - **Raising your own** (Lair tab → Raise a member, or Followers): narrower than a guild's commissions.
    - Only at the lair, and only your own people or a people already in it. A ghost holding the Sunken Crypt with
      Clementine can raise ghosts, skeletons (and zombies, if any are left) and humans. Anything of the beasts in the
      lair (Hamsuke, its wolves) stands for the beastmen.
    - Only the lair's jobs: with you, guard, hunt or dig. They take a rank (member) and a bed, and obey whoever ranks
      above them.
    - Paid in food (bone for the dead) and hours of your time breaking them in, never coin, out of a lair level
      budget of twice your level.
    - Their personality decides their ambition: none if in love with you or loyal to a fault, more if hot-headed,
      cruel, greedy or jealous.
  - **Their classes** (rpg/character.js classPlan, spreadLevels; tests/class_caps.test.mjs): a member who joins at a
    high level, or someone you make at one, has those levels spread over the classes they can follow, each only up to
    its cap (15 for a base class, 10 for an advancement, 5 for a true awakening): their own class first, then their
    race's line, then the same family's. No class ever holds more than its cap. Deeds are not asked
    at the making: a level-74 knight has fought its battles already.
    - **Fog Knights and the Hollow Marshal** follow only warrior and knight classes and the Death Knight's own line
      (owner's rule: a dead knight with no will but the fight). The first hundred levels, in the order they take them:
      Warrior, Death Knight, Knight, Dark Knight, Flamberge Knight, Dread Knight, Executioner, Swordsman, Defender and
      Lancer, so they reach level 100 like anyone. You may choose instead from the other advancements of a Warrior, a
      Swordsman or a Lancer that fit them (Berserker, Weapon Master, Warlord, Samurai, Halberdier) and their true
      awakenings. Every other class is greyed out for them, Paladin among them. Their karma is -200. A Death Knight you play yourself is not bound by this.
    - A save from before this, with a member over a cap (a Fog Knight with Warrior 74 of 15), is mended when it
      loads: the levels past the cap, and any in a class their kind cannot follow, come off and are spread again.
      Their level, and the levels still waiting to be chosen, stay the same.
  - **A home for what you make:** NPCs you make use the lair as a home (and +2 to how many you can keep). Their
    goods go into its hoard, but they stand outside its ranks.
- **Making NPCs of your own:** every race and class has its own costly way to make followers (necromancers raise the
  dead, vampires make thralls, dwarves and automatons build golems, mages grow homunculi, rangers and druids tame
  beasts, summoners bind demons, clerics bind angels, insectoids lay broods, veterans train apprentices…). Followers
  are not only fighters: guards, labourers, farmers, hunters, smiths, alchemists, cooks, healers, researchers,
  merchants, couriers, scouts, spies, mounts and familiars each do a real job that shows up in your stores, coin or news.
  - **Necessary:** anyone with two or more kinds of work can be set to it (Followers tab, and guild members). Each
    morning they take whatever your home and guild need most, and their card says what and why: everyone in the
    guild guards when raiders come for your land tonight; guards when the house chest holds goods and there is no
    vault (enough to keep it safe as the days go on); one guards the land when the guild is seated there; a healer
    when anyone is hurt; a smith, alchemist or cook when ore, herbs, or meat and wheat are waiting; a labourer,
    farmer or hunter when wood and stone, ore, herbs or food run low (only while the store has room); a merchant
    or courier when the purse is short of a week's upkeep; a scout while places are still unfound. With nothing
    pressing they train or take contracts at the guild, or else trade. Members away in your party are left alone.
- **Designing them:** when you commission someone (Followers → Commission…), you choose their looks the way you chose
  your own at the start (every appearance row above, with a Randomise button) on a live 3D figure you can turn. Golems, beasts,
  the risen dead and the like keep their kind's own body. You also give them up to two **personality** traits, and a
  *setting* in your own words (shown on their sheet and when you talk to them; it changes nothing by itself). Each trait
  does something: *In love with you* (never leaves; a guild member's affection and trust stay at 90 and 80 or more,
  and they can be courted and married, nearly always willingly; +5% HP), *Loyal to a fault* (never leaves over your
  deeds; +2 Defence), *Righteous* (leaves your party if your karma falls below −100; +15% weapon damage against undead
  and demons), *Cruel* (leaves if your karma rises above 300; heals 8% with each kill, +1 damage), *Fearless* (cannot
  be frightened; +5% damage), *Cautious* (+3 Defence, +4 Evasion, −5% damage), *Diligent* (25% more from their job,
  the training yard and guild contracts) and *Studious* (20% more experience). Twelve more, 20 in all:
  - *Hot-headed*: the Fury battle trait, but less accuracy.
  - *Vengeful*: 25% more damage for 3 turns whenever anyone on their side falls.
  - *Protective*: the Zone of Control battle trait.
  - *Greedy*: battles you win pay 15% more coin while they are in your party.
  - *Glutton*: food heals them 50% more; +5% HP.
  - *Night owl*: better accuracy and evasion in night battles, worse by day.
  - *Stoic*: cannot be charmed or put to sleep; +2 magic defence.
  - *Thrifty*: shops sell to you 5% cheaper and buy from you for more while they are with you.
  - *Charming*: everyone you meet warms to you 25% faster while they are with you.
  - *Lazy*: 25% less from their job; a gift goes further with them.
  - *Jealous*: loses affection whenever you court or marry someone else.
  - *Cowardly*: +6 evasion and +1 move, but less damage, and they may panic when badly hurt.
  The battle ones show among their passives. Later, **Looks & personality** on their Followers card rewrites any of it, name included, as Ainz rewrote
  Albedo's settings, as long as they are with you or you are at the home they live in; their figure in the world
  changes with them.
- **Companions** follow, wait where you leave them or go home on your order; romance (courting, lovers, engagement,
  marriage) with NPCs and companions who like you enough.
- **Children.** Married, sharing a home of your own and liked enough (affection 80), you and your spouse can decide
  to have a child: each night you sleep at home together there is a one-in-four chance, and the child is born 40
  days later (whichever of you is the woman carries it; your spouse tells you how it is coming along). A man and a
  woman of one people can have a child together, and so can humans and elves (a half-elf; an elf and a dark elf have
  a child of the mother's people). The undead, automata, slimes, angels and doppelgangers cannot, nor can two people
  of the same sex, nor peoples too far apart: anyone with a home can **adopt** instead. Every temple of the Four with
  a priest at the altar keeps two to four orphans a week; a donation of 3g and a home take one of them home.
  - A child takes one parent's skin, the other's hair and either's eyes, where their people can have them, and your
    family name. They live in your home (the house in town, or the manor on your land, wherever your spouse lives): a **baby** (up to 20 days old) stays home and sleeps half the day; a
    **child** plays in the streets by day; a **youth** (from 120 days) is about the town and home for supper. Each
    stage is drawn its own size.
  - Talk to them: hold the baby, play with the child or train with the youth once a day (affection, and your
    spouse's too); call them by another name; give them something. Every third session of training raises a
    youth's level (up to 10), and a youth who likes you enough (50) will come on the road with you as a companion.
  - Nights at home raise your children's affection; a long time away lowers it.
  - **They grow up.** At 200 days a youth **comes of age**: grown, drawn full size, with a trade (the base class of
    the parent who raised them) and a grown person's hours. You can still spend an evening with them, give them
    things, train them or take them on the road.
  - **Someone catches their eye.** From ten days after coming of age, an unmarried grown child at home may start
    walking out with someone: an ordinary grown man or woman of E-Rantel, Carne, the waystation or Hollin, of their
    own people or one close to it, and of their own town first. They are never one of the story's people, anyone
    already courting or married, or anyone who is yours. The journal tells you, and the question waits in their
    menu for 15 days. **Bless** it and they marry and move into their spouse's house, glad of you. **Refuse** and
    they take it badly (and so does the one you refused), and nobody catches their eye for a month. **Leave it** and
    after 15 days they marry anyway, without your blessing, and hold it against you. You can ask after the one they
    married.
  - **They go their own way.** Sixty days after coming of age, an unmarried grown child may pack a bag of their own
    accord: a room at the copper inn in E-Rantel and copper-plate work from the Adventurers' Guild. You can also tell
    one it is time they had a place of their own, and ask one who left to come home.
  - **They learn a trade.** From eight days after coming of age, a grown child who lives in a town or village (at
    home, or married into it) may be taken on as an apprentice by an ordinary master of that place whose work suits
    their class: a fighter with the guard, at the smithy or as a labourer, a ranger on a farm or at the stables, a
    thief with a merchant, a shopkeeper or a clerk, a bard at the inn, a cleric with the priest or the apothecary, a
    mage with a mage or a clerk, and so on. The journal names the master. After 25 days they are a journeyman of that
    trade, and they go to work there each day with the hours of it; their menu says what they do. A child who moves
    to another place (married away, or gone to the copper inn) leaves the trade behind and may take up another there.
  - **Grandchildren.** Twenty days after they wed, a married grown child may have children of their own (up to three),
    born 40 days later in their spouse's house with their spouse's surname. The journal tells you, and you can visit
    them as their grandmother or grandfather: they grow up the same way, and learn a trade as their parents do, but do
    not marry or have children of their own.
  - **They grow old.** Your children and grandchildren age a year for every 11 days (a child is grown at 18). Each
    people has its own span: a human about 70 years, a half-elf 140, a dwarf 200, an elf 400, a goblin 35; undead,
    automata, slimes, angels, demons and doppelgangers do not age. At three-quarters of the span their hair goes grey
    and they give up their trade; from 85% of it they may die of age, likelier each year. The journal and the rumours
    tell of it, and a husband or wife is widowed. You and your spouse do not age, nor does anyone else in the world.
  - **Your heir.** Killed outright with a grown child living, the death screen offers to **go on as** them, eldest
    first. They keep their people, look, trade and level, with something of your build in theirs, and start in their
    own clothes and gear. Everything you leave is theirs: the purse and the pack (with everything you wore), your
    houses and land, your guild and its people. What was only yours dies with you: your plate and its rank, your
    contracts, your bounties, and your standing with the Tomb. Your spouse becomes their mother or father; your other
    children become their brothers and sisters, still growing up; a child on the way is born their brother or
    sister. A married heir brings their spouse home with them. Your line is remembered in the save.
  - All of this is invented for the game: the story has no player families, and its time scales are not these.
- **Tactical combat:** turn-based squad battles on a grid cut from the real terrain under you (height, water, line of
  sight), with initiative, movement, attacks of all your classes' skills and spells, statuses, resistances, flanking,
  fleeing, and an auto-battle option. Each class and monster family has its own battle traits (a fighter holds the
  line and punishes anyone who walks past, a thief starts hidden and strikes from behind, a cleric's overhealing
  becomes a protective ward…),
  shown in character creation, on the sheet and in battle. Enemies use the same rules. Losing to monsters kills you
  (load a save); losing to people usually means being robbed and left alive. When the battle AI (enemies, and your
  side on auto) weighs whom to hit, it counts how far each foe is from being able to strike, not how far away it
  stands: an archer that has you in range is as pressing as a sword beside you, so a bowman who keeps the swords at
  bay with his shots kills the enemy's archer first instead of being shot at all fight.
  Everyone walks round fire and thorns on the ground when their move allows a way round (your own moves too), and
  the battle AI weighs the ground by what it really does: the damage on the way and at the start of its next turn if
  the fire will still be burning, more the more hurt it is. It never walks or charges into flames that would kill
  it. The undead keep off holy ground, the living off defiled ground, and the fire-proof ignore the fire.
  - **Flanking, near or far (#360).** A weapon's blow from a foe's side does +10%; from behind it, +25% with +15
    accuracy and +10% critical chance (and a back-stab art's own extra). Beside it, the three cells behind the way it
    faces are behind it. A bow, a gun, a thrown blade or a long reach counts the same way from further off, by the
    angle between the way the foe faces and the way the shot comes: a shot into its back is from behind however far
    off the shooter stands. So a gunner or an archer on Auto shoots a foe in the back from where they stand off, and
    does not walk up beside it to do it (Aisha, with two pistols, used to). Spells do not flank. A **sneak attack** is
    something else: the first blow from hiding, from any side and any distance.
- **Your commands in battle** (game/battleview.js panelHTML; ui/abroles.js). On your own turn the panel at the
  bottom has three parts:
  - **Kinds, on the left:** Pinned (only when you have pinned something), All, then whichever of Attacks, Healing,
    Support, Hexes, Summons and Utility this character has, each with a count. All is grouped under those headings
    when there are more than three kinds. **[** and **]** step through them, and the panel keeps each
    character's kind from one turn to the next.
  - **The skills, in the middle:** a grid of tiles that scrolls up and down, not sideways. Each tile shows the
    skill's icon in its element's colour, its name, its cost (MP, SP or free), its tier, and the turns left on a
    cooldown. A skill you can't use now is greyed and says why ("Not enough MP", "Ready in 2 turns"). A skill your
    gear or body rules out for the whole fight isn't shown at all, and doesn't count in the kinds or the search:
    bow shots with a gun or sword, melee-only arts with a bow or gun, shield skills with no shield, bare-fist arts
    with a weapon in hand, flasks with no hands, songs with no voice. Gear can't change mid-fight, so they come
    back as soon as you carry the right thing. **1 to 9**
    pick the first nine tiles shown. With more than ten skills a search box filters them by name (Enter picks the
    first match, Esc clears it).
  - **The star** on a tile pins it to Pinned. Pins are kept on that character in your save.
  - **The full card:** right-click a tile, or hold it for half a second on a touch screen. Hovering with a mouse
    shows the skill's line above the panel.
  - **Commands, on the right:** Defend first (Guard for a guard stance, End turn once you have moved or acted,
    Keep praying or Keep chanting while you worship), then Items, Overwatch, Stop praying or chanting, Auto and
    Flee, as each applies. Items and charged moves (how much to put in) open in the same grid, with Back or Cancel.
  - **Choosing a target** swaps the panel for the skill's card and a Cancel button.
  - **On a phone** the kinds become a strip across the top and the grid shows three tiles a row. In a landscape
    phone the unit card moves to the top left so the panel has the bottom of the screen.
- **The round and Skip** (game/battleview.js roundNow, canSkip, startSkip; rpg/combat.js countRound). The round
  stands at the head of the turn order in every fight. A round ends once everyone on the field has had a turn in it;
  someone quick enough to come round again first (hasted, a fast beast) takes that turn in the same round, and the
  fallen don't hold a round open. A bout with a bell shows "of 80". **Skip** appears in a fight of yours only once
  it is still going in **round 30**, when it is plainly dragging or neither side can kill the other. It hands your
  side to Auto and fights the rest out at once, the field racing on to the end, and the result says "Skipped to the
  end: over in round N". A fight that only drags is skipped to its end, however long it takes. A real stand-off is
  not: when 60 rounds go by with neither side losing ground (nobody falls, and neither side's health sets a new low
  by 1% or more, because both heal back what they take or nothing gets through), or 600 rounds in all, the skip gives
  up ("No end in sight") and the fight goes on before your eyes, still on Auto, so you can take over or flee. There is no Skip in a fight against monsters
  shared with other players, since every game there plays the same turns as they come. A fight between two players is
  the exception: Skip there goes by vote, from round 1 (see Fighting other players). A bout you only watch from the
  stands can be skipped at once, as before.
- **A long fight hits harder** (rpg/combat.js RAMP, rampAt; tests/longfight.test.mjs). Once a fight is past round 20,
  every fifth round (25, 30, 35 and on) adds 15% to all the damage on the field until it ends: +15% from round 25,
  +30% from round 30, +45% from round 35. It counts for everyone, your side and theirs, and for fire, poison and the
  ground as well. Healing does not grow with it, so a fight that only drags comes to an end. A banner tells you each
  time it rises, the round at the head of the turn order shows how much it is now, and the forecast and Auto count it.
- **Experience is not split.** Everyone in your party gets the whole of a battle's experience, as much as if they
  had fought it alone, however many of you there are. Each is paid by their **own** level against each foe's: a foe
  above you teaches more (up to ×2.5), one below you less (down to ×0.1). So a high-level friend beside you (Frieren,
  at 65) takes nothing from what a fight teaches you; she learns little from it herself. The victory line shows what
  each of you got (game.js battleXP; tests/xp_level.test.mjs). The same goes for co-op characters fighting while
  their player is away.
- **Experience for firsts.** Fighting is the main way up, but some things pay experience once a game, the first time
  only, so none of it can be farmed. Most are a share of the level each of you is working towards, so they matter as
  much at level 20 as at level 2, and none is worth a whole level by itself. The journal says what each paid.
  - **Turning points (25% to 50% of a level):** an outcome the story would not have had without you. Hollin still
    standing, Enri's parents alive, riding with Gazef's men against the angels, Nfirea kept from the cult, Clementine
    beaten (spared or killed), Khajit destroyed, Nigun brought down, the Wise King of the Forest beaten, Brain beaten,
    the Death Contract broken, Zenberu beaten, Gondo talked into staying, workers got out of the Tomb, Foresight and
    Dragon Hunt alive, Zero or Succulent beaten by you, Gagaran and Tia saved from Jaldabaoth's fire, Jaldabaoth
    beaten, Shalltear killed. Something that happens without you (Clementine killed by someone else) pays nothing.
  - **Places (4% to 12% of a level):** the first time you stand somewhere named. Inns and villages pay least, lairs,
    caves, dungeons and the Tomb most. Your first arrival in each foreign land pays as much as a dungeon. The roads off
    the map are not places.
  - **First kills:** the first time you kill each kind of monster, that kill is worth half as much again. Not in the
    arena or a sparring bout, and not the army's kills in a war battle.
  - **Crafts and locks (2% to 7% of a level):** the first time you make each recipe (more for the harder ones), and
    the first lock of each grade you pick.
- **You can see a fight in a wood.** Out of doors, the leaves over the battle field are not drawn while you fight:
  everything from a block above the field's lowest ground up, over the field and a margin round it, and between the
  field and the camera. The trunks stay where the trees are, and a trunk standing between the camera and the fight is
  drawn see-through. Indoors, the building above head height is cut away as before.
- **Hits show when they land.** Each attack roll is one blow. Its swing, arrow or missile plays first, then its
  number, bar change, block or miss appears. A six-cut art shows six swings, each with its own number. Each missile
  of Magic Arrow shows its number when it hits. A blocked blow is one swing, not two. Everyone caught in a fireball,
  whirlwind or thrown flask reacts together as the blast hits.
- **Sizing up a fight.** Anything that starts a fight shows who you would be fighting and how dangerous they are
  for you. This covers the Attack prompt over a monster group, Attack in a conversation and its confirmation, the
  guards' "Resist arrest", story choices that start a fight, and the arena and tunnel bouts. It shows their level
  (racial and job levels for people and monsters that have them; a human's levels are all job levels; a few beings
  hide theirs, "Lv ??") and a danger rating from Trivial to Hopeless. The confirmation also names any guards who
  would join in. The rating comes from fighting the battle out on paper with the real combat rules, for you and
  your companions as you are now: hit chances, damage and criticals, blocks and deflects, statuses, healing,
  potions, mana and stamina, when monsters flee, and the turns a fighter loses closing in on a foe that shoots and
  steps back. The bands were measured against about 1,000 real battles
  fought on auto-battle, some of them ambushes:
  - Trivial: you win every time.
  - Easy: about 19 times in 20.
  - Fair: about 9 times in 10.
  - Hard: a little over half the time.
  - Deadly: about 1 time in 3.
  - Hopeless: about 1 time in 10.

  Under the rating, a line says why: how many rounds the fight should last, how much of your health it should
  cost (potions drunk count as health spent), or how soon they would beat you; which of them is the biggest
  threat; and whether catching them unaware, or being caught, is counted. Hovering the chip gives the odds. Set
  "Before a fight, show…" to level only to hide both.

  Foes nothing of yours can hurt are Hopeless, and the text says so. It is an estimate of auto-battle: playing
  well yourself can beat it. "Before a fight, show…" in Settings picks level, danger or both.
- **Starting a fight.** Monster groups chase you once they notice you, and a fight starts when they reach you.
  Noticing takes a moment, and a **notice meter** over the group shows it:
  - a closed eye: you are near, but outside their senses;
  - an open eye with an empty bar: they could notice you here, and haven't yet;
  - a filling bar: they are noticing you. Past half way they stop and turn to look ("?").
  - a full bar and "!": they have seen you and come for you;
  - a grey "?": they lost you and are going back.

  How fast it fills depends on what they can see and hear of you:
  - Sight: full in front of them, about half to the side, very little behind. Only with nothing solid between
    you. Running catches the eye more than walking, and walking more than standing still. In the dark you are
    harder to see, unless you carry a light, or they are undead, demons or beasts.
  - Hearing: running is heard whichever way they face, walking barely, standing still not at all. Rain covers
    your footsteps, and beasts hear better.

  Running at a group that faces you, they see you in about half a second up close and 2.5 seconds at the edge of
  their senses. Walking up from behind, you can get within two or three paces before they turn. Hold Shift or
  press Z (the footprints button on touch) to walk. Stealth (thieves, assassins, ninjas, goblins and other sneaky
  races) shortens how far they sense and slows them further. Groups wander and stop for a few seconds between
  walks. Walking into a group or pressing Attack (✋ / E) also starts the fight. If they hadn't noticed you (bar
  under half way), they're caught unaware: your whole side acts before any of them, and each of them is **off
  guard** until their own first turn. Blows against someone off guard land like sneak attacks: harder to dodge,
  +25% damage, more criticals, and a thief's sneak damage. The danger rating counts this. Guards already looking
  at you are never off guard.
- **Fights are heard.** Other monster groups within earshot of a fight (18 paces from you in the open, 9 with a
  wall or hill in the way) react to it:
  - Kin come to it: wolves to wolves and dire wolves, goblins to goblins and the ogres that run with them,
    bandits to bandits and mercenaries, any undead to any undead. A group already inside the battle field fights
    from the start. One further off arrives at the edge of the field nearest where it was, after as many turns
    as it takes to run there at its own pace. The log warns you who is coming. Clearing the field before they
    arrive doesn't end the fight: they come anyway.
  - Everyone else keeps clear: they run from the noise and wander back home later.
  - Groups with a boss hold their ground and do neither.

  The danger rating on the Attack prompt counts who would join, and when, and the line under it names them. A group you just fled can't be restarted by bumping
  into it for 3 seconds, and it is never caught unaware.
- **Auto-battle and the enemies think the same way.** Each option (move, act, target) is valued in hit points:
  expected damage using the real attack rules, kills, statuses priced by what they stop the target doing, heals by
  how urgent they are, minus resource cost and the danger of the cell it ends on. Units also play their class.
  Rangers and casters shoot and then step back out of reach, and healers stay near whoever will need them.
  Defenders stand between the foe and the back line, and flankers slip away after striking. The party uses the
  shared pack: potions when hurt, mana and stamina when dry, antidotes, thrown flasks into crowds, scrolls, and
  smoke when a fight is lost. Area spells avoid allies. In 80 simulated fights against foes three levels up, auto
  parties won all 80 and lost one member in total.
- **Mini-map**, under the clock. It is drawn from the blocks around you, so streets, roofs, walls, water and fields
  show as they are. It marks you, your companions, people (rival adventurers in red), monsters (ringed in gold
  when a quest wants them dead), your wagon and your house. Each active quest is a numbered dot in its own colour,
  or an arrow at the rim when further off. Every place that trades or serves has a lettered box: S smithy, A armoury, $ general goods,
  P apothecary, M magic shop, D the fence, I inn, G guild, T temple, H city hall, B barracks. Your coordinates are
  under it, with zoom buttons; at the closest zoom the places are named. Tap it for the full map. In Settings it
  can turn with the camera (the default), keep north up, or be hidden.
- **Town maps.** In a town, the Map tab shows the town itself, drawn from its blocks, with every shop, inn, temple
  and hall named. Under it, each place has its door's coordinates, its keeper, the hours they are there, and what
  they buy. A button switches to the borderlands map. Where you stand is shown above either map.
- **Active quests on the map.** Every active quest has a number and a colour on the borderlands map, the
  mini-map, the town map and the quest log, pointing where to go next. That is the person to deliver to (where
  they are now), the place to clear or watch, or whoever to report to once the job is done. A job in a land
  beyond the map (carrying the sealed report to the Holy City or the Council State) points at the road off the
  map that leads there: the South Road, or the East Road for the Council State. A monster hunt pins a fixed spot and puts its target there.
  For a count or drop job that still needs more, step 18 paces away before returning for another group.
  A squad contract points to its next undefeated group. Defeated groups stay defeated through saving and
  rejoining. If two players hold the same posting and win together, both get credit for that group.
  Gathering jobs still shade suitable ground. Under the map, each
  quest says what to do and how far and in which direction it is, for example "Grey Wolves roam open country,
  about 30 paces west". Names that don't fit on a small screen are left to that list.
- Save, load and autosave. The game autosaves every three real minutes of play, right before and right after
  every battle, when you arrive somewhere, after you sleep, when you enter or leave a foreign city, and when the tab
  is hidden or closed (a small "Autosaved" fades in at the bottom). It keeps three autosaves: the latest, and two
  earlier ones at least five minutes apart, so a fight you can't win or a corner you can't get out of never leaves
  you only a save from inside it. When you die you can load the latest (from just before the fight) or an earlier
  one. If the storage is full, the older autosaves give way before a save you asked for fails.
- **Save files.** Any save (a slot, an autosave, or the game you are playing, from the System menu) can be exported:
  downloaded as a .json file, shared to Files or a cloud drive where the phone offers it, or copied as a block of
  text (the same save gzipped, about 14 KB, for pasting into a note or a message where downloads are blocked).
  Import a save on the Load screen, including from the title screen of a fresh browser: choose the file or paste
  the text, see whose save it is (name, level, race, day, place), pick the slot it goes into, and load it. A file
  that is not a save from this game, a damaged or cut-short one, or one from a newer version is refused with the
  reason, and nothing is overwritten.
- **Accounts** (`js/game/account.js`, `server/worker.js`). Sign in on the title screen with a name and a password,
  and your saves are kept online: make an account on your PC, sign in on your phone, and Continue picks up where the
  PC left off. It works from the GitHub Pages site, so anyone you send the link to can make an account and play on
  any device.
  - **Where they are kept:** in this repository, on its `saves` branch (the site is built from `main`, so saving
    never changes the game). `accounts/<name>.json` holds an account and what is in each of its slots;
    `data/<name>/<version>.txt` holds each save, gzipped (a fresh game is about 20 KB). Each save is a commit.
  - **The save program** (`server/worker.js`) is a small Cloudflare Worker that writes there for the game. The page
    can't hold a key to the repository, since anyone could read it out of the page and rewrite the game with it, so
    the Worker holds the key (a GitHub token that can change only this repository's files) and does only what
    accounts need: make one, sign in, and list, read, write, roll over and delete that account's saves (and the
    Proving Ground across worlds, below, kept under `pg/` on the same branch). Setting it up: deploy `server/worker.js` as a Worker, add the secrets `GITHUB_TOKEN` (a fine-grained token with Contents:
    read and write on this repository) and `SESSION_SECRET` (any long random text), and put the Worker's address in
    `RELAY_URL` at the top of `js/game/account.js`.
  - Each name belongs to one account. Names ignore case and extra spaces ("Mira", "mira" and " MIRA " are the same
    name). A new account's file can't be written over one that is already there, so if two people take a name at
    the same moment, only the first gets it.
  - Passwords are basic: 4 characters or more. The game sends a slow PBKDF2 hash of the password, never the
    password, and the Worker keeps only a salted SHA-256 of that. Signing in gives the device a session key (signed
    with `SESSION_SECRET`) that it keeps until you sign out.
  - A new account takes in the saves already on the device.
  - Every save is written on the device first and then uploaded, so nothing waits on the network and nothing is lost
    offline. A slot only points at its save file once the file is written, so a save cut off halfway never breaks
    the last good one.
  - The autosave goes up at most every three minutes, since each is a commit and GitHub limits how fast they come.
    It goes up at once when you leave or hide the page, and a save to a numbered slot is never held back.
  - The autosaves roll over online by pointing at the same save files, and files no slot points at are deleted.
  - Signing in, and any save made on another device (checked every 45 seconds while the game is open), brings the
    newer copy of each slot down. A save newer here, such as one made offline, goes up. A slot deleted on one device
    goes on the others.
  - The Load screen marks a save made on another device. If it hasn't been brought down yet, it is fetched when you
    load or export it.
  - If the save program can't be reached, signed-in devices keep saving locally and upload when it is back. On
    claude.ai, if the save program can't be reached when the page opens, the page's own online store (the `db`
    capability) is used instead, as before; those accounts are separate from the repository's.
  - The protection is basic, as asked: the repository is public, so anyone could read the saves and the hashes.
    Don't use a password you use anywhere else.
- **The Ranked Ladder, one for each world, and the Proving Ground** (`js/game/pground.js`, `js/game/pghouse.js`,
  `js/game/pglive.js`, `js/game/pgwork.js`, `js/ui/pgui.js`, the save program; the full rules in `docs/ONLINE.md`, The Ranked Ladder, as
  built). For anyone signed in to an account, in any world (a co-op world or not):
  - **Every world has a Ranked Ladder of its own** (owner's rule), from the world's first day: no one from any other
    world is on it. A co-op world's ladder is shared by everyone who plays that world. A single-player world's ladder
    is yours and that world's house teams' (it is kept under your account, so it is the same on every device you play
    the world on). Your rating, tier, bouts and defence on one world's ladder have nothing to do with another's. The
    one ladder all worlds shared before (until 21 December 2026) is retired: its standings stay in the saves branch's
    history, every world's ladder started fresh, and a defence has to be put up again on each world's ladder. A game
    older than this change is asked to reload the page.
  - **The Ranked Ladder** (every arena's first tab, in place of the old Today tab; one ladder for all three arenas of
    a world).
    Put up a **defence of four**, chosen from you, your party, the people you made at the guild and your lair's
    members (a defence put up before the ladder was four against four is faced as its strongest four, and a fifth is
    refused). The other players of this world (in a co-op world) and this world's house teams can be matched against it, even while you are
    away. **Find opponent:** the save program picks a defence near your rating and level and the fight's seed, and you
    see their four with big moving portraits. Then **choose your four** to attack with (the game remembers the last
    four, and the picker stays on screen). **Fight** it as any fight of yours: your four are yours to move by hand,
    or switch Auto on (and off again) whenever you like, and Skip to the end once the bout is still going in round 30; their defence fights
    on Auto. Or take **Just the result**, both sides on Auto. **In a party of players, a four can hold both players'
    characters** (#475; `js/game/pgmates.js`), for the defence and to attack with: the other players and the companions
    in their party are in the picker, their player is asked first, and a bout fought by hand is fought side by side,
    each moving their own. The rating is that of the one who found the bout; both are paid. No items and no fleeing either way, and the bell and the
    judges' decision as in any bout. Ratings work as in chess:
    everyone starts at 1000, and beating a side rated above you gains more. **Tiers by rating** (this game's own
    lines): Copper under 1,100, Iron 1,100, Silver 1,200, Gold 1,300, Platinum 1,400, Mithril 1,500, Orichalcum 1,600
    and Adamantite 1,700 and up. Everyone starts in Copper, a tier is earned only by winning, and the ladder finds you
    opponents in your own tier first (anyone, if your tier has no one else). The tab shows your tier, your place in
    it, and a button for each tier with its own table. A win pays 4 marks at the arena you
    fought from. **Fame from all 15 of a game day's ranked fights** (owner: "make all 15 fights pay fame"; the ladder took the place of the Today
    tab, where a new player earned fame): each of them pays fame at that arena, +6 for a win and +2 for a loss.
    **15 bouts a day**, by the day in the game
    (owner: "its been two days passed and i still cant fight"; "it should be 15 fights per day actually"): the save program keeps the count, per account on
    each world's ladder, and the game tells it what day it is there; a world gone back to an earlier day has its count back with the next real day. A bout found and not fought
    within 15 minutes counts as a loss. The tab shows your rating, your place, how many of today's fights still pay
    fame, your last bouts (and those others fought against your defence) and the top thirty.
  - **Live matches** (`js/game/pglive.js`; owner's ask, after Pokemon Showdown: "I can just click on who's fighting
    right now"). The tab has two pages: The ladder, and **Live matches**: what is being fought on this world's ladder
    at this moment, the house's teams against each other and against players' defences (yours first), each with both
    fours' faces, tiers, levels and the round it is in. **Watch** puts you in the stands at the turn the match has
    reached, and you see the rest of that very fight; **Stop watching** leaves it, and it goes on without you (it can
    be skipped to its end only once its own time has run out). In an online world everyone sees the same matches, and
    **Players fighting now** lists the players in a fight: a player's own Ranked bout can be watched from any arena,
    any other fight of theirs when you are near it. The board marks a team that is in a match **live**, and
    the last ten matches to end while you play are listed under Just finished. A match runs on a real clock (its teams walk out for
    15 seconds, then a turn every 1.1 seconds: a few minutes for most, twelve for the longest), about ten at once,
    and its result reaches the ladder only when it is over. A story team that is not there in your world (not made
    yet, disbanded, or all of them with you) sits out. A guest's party (Frieren's, Rimuru's, Rudeus's, Trap Trick's, Hellsing's) sits out while
    the guest is with you, or with another player of an online world; if they join you while it is in a match, the match is called off and rates
    nobody. The board greys such a team and says why.
  - **The board.** Each tier's top thirty are cards, twelve to a page (a button for each twelve; it opens on the
    page you are on): the team's place, name, rating, wins and losses and level, and the faces of its four, drawn
    from their own models. A house team's faces are drawn by the game; a player's come from the four they put up
    (asked of the save program for the teams on the page). Tap a card for its four bigger, with each one's name,
    what they are and their level. The faces are still pictures, drawn once each and kept while the game is open,
    so a full page costs a phone nothing after the first look. Below them, "How the ladder works" opens the rules.
  - **Seasons** (this game's own rule). The save program can start the ladder again: every rating back to 1,000 (so
    everyone is in Copper), every win, loss and past bout cleared, and any bout found and not yet fought dropped.
    Defences stay up, the day's count of bouts is kept, and the house teams keep the strength they have grown from
    their wins in the world. Season 2 began on 20 December 2026; the tab says so for a week after a season begins.
    A world's ladder made later starts in the season then running. On 23 December 2026 the house teams alone started
    again from 1,000, because most of their bouts until then had been settled by odds; players' ratings and records
    stand.
  - **Nothing is lost in a ranked bout** (this game's own rule). Both sides fight as copies of themselves, so anything
    a bout does to gear, charges or health is undone after it; any effect added later that destroys or removes
    equipment is only for that bout. Nothing can be stolen on the ladder (Pickpocket is refused there). **What is
    learned is kept:** an elf's Centuries of Practice (the elf race's unique passive) keeps the practice it built,
    and Rimuru's Predator (his Tempest line) analyses the monsters that fell to your side, when he is on his feet at
    the end of a bout you won, as after any battle of yours. That is when you attack with him; a defence is fought
    in other players' games.
  - **The house's teams** (this game's own) climb the ladder and challenge players' defences too. Every world has
    its own house teams on its ladder, with their own ratings, tiers and growth: a team beaten in one world is no
    stronger in another. **They play every hour**: each team challenges 1, 2 or 3 times an hour (some are keener than
    others, and each keeps its own pace). **Every one of those bouts is really fought**, four against four, with
    everyone's own skills, spells, gear and tactics, to its end: your game fights them unseen while you play, a few at a
    time on a background thread (at most half of one processor core; a browser without such threads fights one a
    minute), and reports who won. Nothing is ever settled by rating, level or dice. It starts once the ladder of the
    world you are in has been opened, and you must be signed in. While nobody plays, the challenges wait, up to three
    hours' worth, and are fought when somebody does; the ladder doesn't move until then. A player's defence is
    challenged at most three times an hour. So their ratings rise and fall as they win and lose, and they earn their
    tiers like anyone. Forty generated teams, a wild mix of every playable
    race and class but each with a front-liner and a healer, levels 5 to 100, built as a player's would be (advanced
    classes, attribute points, gear for their level). And teams of the story's people, chosen by this game's player:
    - **Darkness**: Momon, Nabe and Hamsuke, with Nfirea Bareare, the apothecary they once guarded. He fights as an
      alchemist (this game's build) at his level in the world, 6, and grows from there as the team is beaten. All four
      are the Sorcerer King's (see "The Sorcerer King's protection" below): killed by you outside the arena, they are
      raised and stay on the team. If Nfirea is with you, or died before Momon took his job (when the Sorcerer King
      did not yet know of him), Enri Emmot takes his place, always: she is under the same protection, so even dead she
      stands in. If you got to Hamsuke before Momon did (killed her, beat her and let her flee, or took her into your
      guild), Momon never tamed her, and Lupusregina Beta has her place. Lupusregina is then on no other team in your
      world: she is not one of the maids who stand in on Sebas's team, and the Pleiades are still four (see below).
    - **Sebas Tian's company**: Sebas, Solution, Brain and Climb, who worked together in the capital (Sebas 100,
      Solution 57, Brain 30, Climb 14). If Brain is with you in your world, a battle maid takes his place: one of the
      five Pleiades not already in this team, picked again each time the team is beaten (every Pleiad is in some
      team, so the pick is among those not in this one). Once the royal capital has fallen in your world (day 252),
      Brain is gone unless you ever recruited him (in the story Cocytus kills him there), and so is Climb (killed
      by Ainz): two different maids take their places, neither of them Solution. Either one is gone sooner if he died
      in your world. The team's card says who is with you and who is dead.
    - **The King's blades**: Gazef (32) and three knights of the Re-Estize Kingdom, men of the Kingdom with names of
      this game's own, at Gazef's level give or take two, in heavy plate, with the Knight class. Gazef leads them: once
      he is dead in your world (in the story he dies at the Katze Plains, day 160), the team is disbanded.
    - **Fluder Paradyne** (45), with a Fog Knight and two soldiers of the Baharuth Empire (43 to 47, in heavy plate).
      In the story Fluder studied a Death Knight the Empire had captured; here a Fog Knight (drawn on the Death
      Knight's body) stands for it, this game's own choice. The Fog Knight starts at 74 and only rises, as the team is
      beaten. Fluder's build (Arcane Mage, Elemental Mage and Archmage first) and his level are this game's own; he grows
      as a caster.
    - **The Four Imperial Knights**: Baziwood Peshmel (28), Nimble Arc Dale Anoch, Leinas Rockbruise and Nazami Enec
      (27 each), the Emperor's four great knights. Nazami, "the Unassailable", fights with a great shield in each hand
      and no weapon. Their builds and levels are this game's own, and so are the looks of Leinas and Nazami. After the
      Imperial Palace's day (day 103), when Mare kills Nazami, the Four come as three.
    - **The Swords of Darkness** and **Foresight**.
    - **The lizardmen of the lake**: Zaryusu with Frost Pain (his blows carry its cold and its chance to slow, and he
      has its Icy Burst, as wherever he is fought), Crusch, Zenberu and Shasryu. Crusch fights as a druid
      and Shasryu as a warrior in this team only (this game's own builds); the people in the world are unchanged.
    - **Enri's goblin troop**: Jugem, Kaijali and two more of the nineteen goblins Enri Emmot summoned with the Horn
      of the Goblin General, at their levels in the world (8 to 10). Jugem fights as a fighter with a hand axe and
      shield, Kaijali as a cleric, the archer as a ranger and the warrior as a fighter (this game's own builds). The
      team is there from the day Enri blows the horn (day 8); before that, or in a world where she never does, there is
      no troop. They are Enri's, and so the Sorcerer King's: one you kill is raised and stays on the team.
    - **The Pleiades**: Yuri Alpha, Lupusregina Beta, Shizu (CZ2128 Delta) and Entoma, always four of the battle
      maids. While Lupusregina stands in for Hamsuke on Darkness, Solution Epsilon takes her place, or Narberal Gamma
      if Solution is dead in your world (both then fight on two teams, as the maids who stand in on Sebas's do). With
      both gone too, the Pleiades come as three. Aureole Omega, the hidden seventh, never leaves the Tomb and never
      fights here.
    - **The guests' parties**, on the ladder only: in the world every guest still travels alone, and the three are
      adventurers they hired just for the arena (this game's own). Each guest leads three (generated, a front-liner,
      a healer and one of any kind, within two of the guest's level): **Frieren's party** (Frieren 73), **Rimuru's
      party** (65), **Rudeus's party** (48), **Hellsing's party** (70) and **Trap Trick's party** (20). The levels are this game's own. A beaten
      guest grows the way they do in the world (Frieren along her studies, Rimuru through his Tempest stages, Rudeus
      through Engineering and then his Magic Armor, Trap Trick along her own road). With the guest in your service the
      whole party is disbanded in your world: you never meet it, and it never challenges your defence.
    - **Ainz, Albedo, Aura and Mare**, all at 100.
    - **Jaldabaoth**: Demiurge as Jaldabaoth, with the Evil Lords Wrath, Envy and Greed at level 80 (the Evil Lords'
      levels, looks and stats are this game's own).
    - **Shalltear Bloodfallen** with three of her Vampire Brides (Shalltear 100, the Brides 40).
    - **Six Arms**, four of them, as no house team is more than four: Zero, Peshurian, Succulent and Davernoch (levels
      26 to 32). Which four is this game's choice: their leader, their armoured front line, their illusionist and their
      caster (Malmvist and Edström sit it out). Succulent appears as himself, a fencer in dark clothes (this game's own
      look), not in the maid's dress of the raid night. After the Six Arms night (day 57), when Sebas kills Zero,
      Peshurian and Davernoch and Succulent is taken, there is no team.
    - **The Eight Fingers' leaders**: Zero of the security division, Hilma Cygnaeus of narcotics and Cocco Doll of
      the slave trade, the three division heads the story names, with one of their underlings. Hilma and Cocco Doll
      don't fight in the story; here Hilma is a level 22 alchemist and Cocco Doll a level 20 thief, with looks of this
      game's own. The underling is made up (this game's own): a human thief of about 20 with a name of their own, on
      the ladder as "Of the Eight Fingers", who grows into the shadow classes (Assassin, Ninja) as the team is beaten.
      After the Six Arms night Zero is dead, and the other three come without him.
    - **Blue Rose** without Evileye: Lakyus, Gagaran, Tia and Tina, as they fight beside you (levels 29 to 31), with
      Kilineiram, Fel Iron and Gaze Bane.
    - **No Red Drop** (owner's rule): the story names only two of the Kingdom's other adamantite team, and shows no
      more of it, so it is not made up into a team of four. Its two, **Azuth Aindra** and **Luisenberg Alberion**, are
      in the tournaments instead (below, Arenas, Tournament), each alone. Azuth fights as the books have him, a fighter
      and a sniper (Fighter 15, Ranger 15 here), with a longbow, in plate, and in his **Powered Suit**. Luisenberg's
      kit (a greatsword fighter, then warrior and knight) and both their levels (30 and 32) are this game's own.
      - **The Powered Suit** works as Rudeus's Magic Armor does (it waits beside him at the start of the fight, he
        steps onto it to get in, it takes the blows meant for him, and when it breaks he is thrown clear and loses a
        fifth of his hit points) **but uses no MP at all** (owner's rule): none to get in, none each turn, none to
        fire, and it never shuts down for want of it. The trade-off (owner's rule) is that it is a little weaker than
        Rudeus's first suit, MK I: its hull is 1.15× his hit points (MK I: 1.25×) and its **Magic Machine Gun** fires 3
        rounds (MK I's Gatling: 4), range 8, piercing, partly through armour, every turn. It flies while he is inside.
        No Magic Armor ranks: Azuth is not a Magic Armor Pilot. Drawn in Red Drop's red (crimson plate, gold glow),
        on the same detailed voxel body as Rudeus's suits, carrying only its gun.

    Anyone recruited into your own world is left out of their team when you meet it, and so is anyone dead in your
    world, unless the Sorcerer King will raise them; a team everyone in which is with you or dead is never matched
    with you. A team whose leader is with you or dead (a guest, Gazef, Fluder, Sebas, Shalltear, Jaldabaoth) is
    disbanded. The card says who is with you, who fell, and who was never the team's. Which story people make up each team was the player's choice, and the teams'
    own levels are this game's. **A house team beaten comes back stronger** (this game's own rule, like the arenas'
    champions): every defeat, by a player or by another house team, is a step, in turn a level, better gear (a round
    of the tempering and affixes a player's would get, for every slot), a level, and a week of drills (+2 to a main
    attribute). Growing makes a team stronger, not higher: its tier still comes only from its rating, so a team you
    beat in Copper can be far tougher when you meet it again, and win its way up. Growth stops at level 100, at the
    best gear, and after 12 weeks of drills. The story's monsters among them (Sebas, the Pleiades, Ainz and the rest)
    grow the same way: a level (up to 100; past it, more toughness), harder hitting and better armour by turns, and
    more toughness. Their card says how many times they have been beaten, and how much stronger it made them.
    Every generated team has a name of its own (no two alike).
  - **Teams of the road** (`js/sim/wteams.js` for the rules, `js/game/wteams.js` in the world; this game's own). The
    forty generated house teams also live in the world. The story's teams are not among them.
    - **Who they are.** Four members, each with a name, race, class and a quirk of their own. Each team has:
      - A temper: honourable 6, jovial 7, mercenary 7, proud 6, wary 5, devout 4, cutthroat 3 and bloodthirsty 2. The
        last five teams are the evil ones.
      - Karma to match its temper and a mood for the day.
      - Two kinds of gift it likes, and a friend and a rival among the other teams.
      - An ambition. Not every team wants the same thing:
        - Land of its own (9 teams). A team led by someone of a race people fear or shun needs 150 karma for it, as
          you do.
        - A guild house (4) or a wayside shrine (4).
        - A lair (4). These are only teams with a monster leader, and none of them is evil: a lair is just a home.
        - A fortune (5), the top of the Ranked Ladder (5), the open road (6), or infamy (3).
    - **Holdings.** A team gets what it was after on a day of its own, sooner the stronger it is. The holding is in
      its own nation or another, including the Holy Kingdom and the other lands off this map. One more building goes
      up there every few days (for land, the same buildings you can build on yours). You hear of it as a rumour and in
      talk, and see it on the People tab. A holding is told about, not a place you can walk to.
    - **Where they are.** Each team has a home: most in the borderlands, the rest in Arwintar, the Royal Capital,
      the Council State or the dwarven city.
      - Over every nine days a team spends two away in another of those places and two on the road (unseen). Once it
        has a holding, it spends one more day there (unseen).
      - By day, in blocks of four hours, a team is on a job in the wilds, at the arena (the Proving Ground at home),
        or in town. At night it camps in a town. A team that was beaten spends a day laid up in its home town.
      - The three teams nearest you, within 110 paces, are drawn. They mill about in town, sit at camp, and on a job
        they fight the place's monsters. They are not drawn walking between places: when the next block of the day
        comes, they are simply somewhere else.
    - **Talk to them.** Walk up to any member. You can ask:
      - Who they are, what they are doing, what they are after (and how far they have got), and how the ladder goes.
      - For gossip: other teams' news, the evil teams' crimes, their friend and rival.
      - To sit and talk, once a day. It earns 2 trust.
      - To trade: a gift a day (the kinds they like move them twice as much), or their goods. They sell a few things
        of their level each day; the cutthroats' goods are stolen and cheap.
      - To hire them, or to join you. Asking to join you (party, guild or lair) always gets a no, each team in its own
        way.
      - For a friendly bout, or you can draw on them.
    - **Trust** runs from -100 to 100: Hostile, Cold, Strangers, Friendly (10), Trusting (30) and Sworn friends (60).
    - **They come to you.** For each team within 22 paces there is one roll an hour, and a team comes up to you at
      most once in six hours.
      - Away from town, an evil team that thinks it can take you attacks. So may a team that hates you.
      - An attack is a prompt: **fight**, **try to run** (the odds come from your level against theirs, your Dex and
        a horse under you), or, with cutthroats, **pay them off** (a quarter of your purse).
      - If someone in your party is under 60% HP on a job in the wilds, a decent team patches you up (half what you
        are missing).
      - A proud team may challenge you to a friendly bout. A team that is fond of you gives you something. Traders
        call you over, and teams you know say hello.
    - **Fighting beside you.** A decent team that trusts you (Friendly or better) and is within 26 paces joins your
      fights with monsters and robbers. It does not join a fight with another team, or in the Tomb.
    - **Hiring.** Two of them (their front-liner and their healer), or all four for 1.8 times the price. A hire lasts
      3 battles or 10 days, whichever comes first, and you can have one team at a time.
      - The price is based on a felon's bounty for their level and their temper, and it is less the more they trust
        you.
      - The bloodthirsty never hire out. Cutthroats need trust 10 and the wary trust 30. The proud refuse anyone more
        than 10 levels below them. The honourable and the devout refuse anyone under -100 karma. A team laid up, or
        one that hates you, refuses too.
      - A hired team is not drawn following you; it appears in your battles. If all of them go down, the contract ends
        and they go off to mend.
    - **Fights in the world** are against the team's full ladder build at its current growth.
      - **If you win**, the team is laid up for a day, and the defeat counts on the ladder: they come back stronger.
        The save program counts one such defeat per account per team every six hours.
      - **If you lose**, your party is left at 15% HP and injured, two hours pass, and you are robbed according to
        their temper: cutthroats take half your coin, the bloodthirsty 15%, and a decent team you wronged 10%.
        A decent team you attacked takes nothing.
      - **A friendly bout** hurts no one: the loser is left at a quarter of their HP with no injury. Bouts give less
        XP.
      - **Karma:** beating an evil team is +8. Attacking a decent team and winning is -15, loses 25 trust and leaves
        a grudge.
    - **Bounties.** The evil teams rob or kill on the days they are out, and you hear of it as rumours. After a
      killing or three robberies the guild puts a price on them that grows with what they do, up to four times a
      felon's bounty for their level. Beat them and the price is yours, along with the stolen coin they carry.
    - **The People tab** lists every team you have met: what it is doing, its trust, its holding, how often you have
      beaten each other, and any price on it.
    - **In co-op**, each player keeps their own trust and history with the teams.
  - **High-level bouts take the engine a while** (20 to 30 seconds or more for two level-75 sides); a bout taken as
    "just the result" is fought in a background thread, so the game never freezes while it is worked out.
  - **Not signed in, or the save program can't be reached:** the Ranked Ladder tab says why and shows the arena's own
    card of three bouts (easy, even, hard) under it, so fame and marks can still be earned.
  - **No trading post between worlds any more** (the owner's word: players trade with each other in their own world,
    so it was redundant). E-Rantel's **Other worlds** tab is gone. Nothing was for sale or waiting there when it
    closed; a save caught in the middle of a sale or purchase still has it put right (the coin or the thing back).
  - **Its limits, plainly:** the save program decides the matches, the seeds and the ratings, but it doesn't fight the bouts (a fight takes far more computing than a free Cloudflare Worker gets a
    request), so a player's game reports the result; and defences come from saves kept in players' browsers.
    Someone who changes the game's code or their save could cheat either.
  - **The save program updates itself:** Cloudflare redeploys `server/worker.js` from this repository within a minute
    of every push to main, so the house's teams, their growth and the skipping of teams that are all yours are live.
    A game talking to an older save program still works: players fight each other with no house teams, house teams
    don't grow, and a team that would be empty for you is called off instead of fought.
- **Online co-op** (`js/game/coop.js`, `js/game/coopsync.js`, `js/net/link.js`, `js/ui/coopui.js`; how it is built
  and the plan for the rest in `docs/ONLINE.md`). Online Co-op on the title screen: up to 10 friends in one New
  World at the same time, each with their own character. Built like the online play in Blockade and Knockback: the
  browsers connect to each other directly (WebRTC through the free PeerJS service, which only introduces them), and
  open worlds are listed on free public MQTT services. There is no game server and nothing to pay for.
  - **Making and joining.** Make a new co-op world, then make your character for it: the world is open, and its
    5-character code is in the bar at the top (the bottom-left corner on a phone). Friends join with the code, or
    from the list of open worlds. The first time someone joins, you are asked at the top of the screen to let them in
    or refuse (refused after 90 seconds unanswered). From then on they are a member and come in without asking.
    **Host a single-player save** opens a copy of a living character’s world. Its original save stays separate.
    On a first visit choose a new character or copy a solo character with their level, skills, gear, bag, money and
    recipes. Companions, quest progress and homes stay in the original world. Returning guests resume their local
    character for that world. Guest progress does not write back into the original solo save.
  - **Switch to single player** in System → Co-op lets the founder close the session and continue in a chosen
    manual slot. Confirm before replacing an occupied slot. To host again, select that solo slot under Host a
    single-player save to carry forward its progress, code and membership. Other members keep their local characters
    and can host their last co-op save. Everyone must reload for protocol 10. Hosting a solo copy of a persistent world creates a separate world.
    Your name is your
    account's if you are signed in, otherwise one you choose.
  - **One world.** The host's game runs the world: its clock, the story, the teams, markets, nations. What
    happens to the world reaches everyone within a second: who is alive and where, the world's flags and story
    outcomes, chests, cleared places, the blocks anyone digs or builds, trees felled and growing back, the shops,
    houses and lairs players own. How each person regards you, your quests and the guild's request board, your bag
    and money, and your party stay your own.
  - **Seeing each other.** Everyone walks, rides and leads their followers in everyone else's world, with a name over
    their head. Chat with Y, or in the co-op panel (click the bar, or System > co-op), which also shows who is here
    and the world's members.
  - **Meeting another player.** Walk up to them and press Use: the same menu as for anyone else. Say something to
    them alone (only they see it), invite them into your party or ask to join theirs, join or watch their fight if
    they are in one, or look at them (their race, classes and what they wear).
  - **Parties between players** (`js/game/coopparty.js`). Invite a player, or ask to join theirs (asked of its
    leader); they answer with a bar at the top of the screen, and an invitation lapses after a minute. A player takes
    one place in the party, as a companion does, under the leader's normal room (you plus 3, more with a guild, a lair
    or barracks). The companions a player brings come only while there is room; the rest wait at home, or where they
    stand, until that player leaves the party. When the leader teleports or goes
    abroad or back, members within 40 m can choose Follow or Stay, with a word in their journal (not into the
    Tomb, onto the long road or onto someone's land: they are told where the leader went instead). Anyone can leave
    whenever they like; the leader can let a member go. If the leader leaves or drops out of the world, the next member
    leads. The Party page shows the whole of it in one list, "Your party (4 of 4)": you and your companions, then each
    other player and those with them, with their looks, level, health and whose they are. The same people are under
    your own companions at the top left of the screen, with their health (#475).
  - **Fighting together** (`js/game/coopbattle.js`). When any party member starts a fight, every teammate receives an automatic invitation.
    Available players have 20 seconds to join or decline, including in the Proving Ground and NPC duels, but not in a mentor's one-on-one test.
    The fight starts after all replies or 22 seconds. Only players who accept travel to the fight.
    On roads, in estates or in the Tomb, they participate remotely. Live PvP invites teammates to watch.
    Busy or downed players stay out of combat.
    Every game in the fight plays the same battle: the engine is deterministic, the enemies'
    turns are worked out alike on each game, and what each player does on their turn goes through the game of the
    player who started the fight, which puts everyone's orders in one sequence. After every order each game checks
    its battle against that one, and a game that has drifted is sent the battle as it stands and goes on from there.
    - Each player commands only their own character and companions, and uses their own bag.
    - The enemies are tougher for each player after the first: a quarter as much health again for each.
    - A player who does nothing for 2 minutes on their turn has it played by Auto, which goes on playing their turns
      until they press Take over. One who drops out of the world is played by Auto to the end.
    - Another player can join a fight already under way from the player menu (their people step onto the field at
      the edge nearest them), or only watch it, and stop watching whenever they like. Duels, the arena, the war, the
      Tomb, the story's set pieces and fights on someone's own land are closed to uninvited players.
    - Fleeing takes only you and yours out; the fight goes on for the rest. If the player who started it leaves, the
      next player in it takes it on.
    - Afterwards each player's own game pays them: full XP for every kill (no split), the coin split evenly between the
      players who stayed to the end, and the items dealt out in turn. Your character and bag keep what the fight did
      to them. A story foe beaten in the fight counts for the player who started it.
    - When players' turns come back to back (one each, on your side, with no foe's turn between), they are taken
      together: all of them begin at once, and each of you chooses for your own while the others choose for theirs.
      The bar shows "Choosing at the same time as …", and every turn open now is ringed. Orders are played as they
      are given, in the one order the fight's owner puts them in, so every game still plays the same fight. If a
      teammate's order plays while you are picking a target, your choice is kept. Your own units still go one at a
      time.
  - **Falling in a co-op world** (`js/game/coopdeath.js`). A shared world cannot be loaded back, so a lost fight does
    not end the game: you go down where you fell, unable to move, and others see you lying there. There is no timer:
    "Wake at the temple now" is there at once, and you lie there only as long as you choose.
    - Another player can walk up and raise you with Raise Dead (Cleric, level 15), Resurrection (a 7th-tier divine
      spell, from its tome) or any other skill that brings back the fallen, used by someone in their party with the MP
      or SP for it. You and the companions who
      fell with you get up, healed of your wounds, with no other loss.
    - Wake when you choose: you come to outside the nearest temple (E-Rantel's, in the borderlands), Injured, and
      the priests take 40 copper a head, or what you have.
    - Half the coin you carried drops beside you in a pouch anyone can pick up, you too if you get back first.
    - The first other player to reach you gets one try at one piece you wear: 60% for common gear down to 1% for a
      World Item. Win or lose, nobody can try for your gear again for an hour. Your bag is safe, and so is what your
      companions wear. Dying never costs experience.
  - **Monsters shared between players** (`js/game/coopmon.js`). The groups that roam the wild turn up around each
    player as in solo, and every other player near one sees it too, where it is and what it is doing. A group goes
    for whichever player is nearest and free, and runs them down on their game. Walking into another player's group,
    or choosing Attack on it, has their game hand it to yours, and you fight it (while one player fights a group the
    others see it standing there, and can join that fight from the player's menu). What is left of a group after a
    fight stays with whoever fought it. A group whose player walks off while another player is near it goes to that
    player instead of vanishing. Groups at places (a camp, a lair's guards) stand where they always stand on every
    game, and a group one player beat there is gone for all. A guild contract's groups and raiders on your land stay
    yours alone.
  - **The story's events, for whichever player is there** (`js/game/coopstory.js`). Every player online is asked about
    each event, wherever they are, as in solo: near it, Take part or Carry on (there is no letting the time pass);
    anywhere else, the Chronicle opens on it, and Go there now takes them there at once. Each decides for themselves;
    there is no vote. The first to choose Take part (or Go) has it: it plays out on their game, its people and its choices, and the others are no longer asked about
    it. An event that comes with nobody having chosen it plays out for the host if the host is there, or else for
    another player who is there; with nobody there it happens unseen, as in solo. What came of it (who lived, what
    burned, how the story goes on) is the whole world's; what a player was given or how they are regarded is theirs.
    A player who leaves the world before their event is over hands it back to the host's game, which plays it to its
    end.
  - **Fighting other players** (`js/game/cooppvp.js`). Always on, everywhere: walk up to a player who is not in your
    party and press Use, then Attack. You are told first what it will cost (see below) and asked to be sure. They
    cannot refuse, unless they are in a fight, a scene or down already. The fight is a fight together like any other
    (the same battle on both games, each moving their own), with your party's companions on your side and theirs on
    theirs; the one attacked sees their side in blue and yours in red. Other players can watch, not join.
    - In a town (a settlement of the borderlands or a city you walk) the loser is knocked out, not killed: they come
      to outside the nearest inn at a fifth of their health, hurt, with nothing taken.
    - Anywhere else the loser falls (as above): down where they fell, half their coin in a pouch, and only the player
      who beat them gets the one try at their gear. The winner is offered it as soon as the fight is over, and keeps
      it for 2 minutes even if the loser wakes at once.
    - Running ends it for both. It gives no experience, no coin and no loot: nobody can farm a friend.
    - **Skip, by vote** (`js/game/cooppvp.js` skipPress, gotSkip). Either player can press Skip from round 1. The first
      press asks the other player ("Ann wants to skip to the end of this fight", Skip or Fight on, 20 seconds to
      answer; no answer is a no), and the button reads "Asking…" until they do. Both say yes and both games skip:
      Auto plays both sides out at once, the field racing to the end (with the stand-off rule above). The question
      is asked only once a fight. After a no, pressing Skip again asks nothing: the button pulses on both screens for
      15 seconds, and the battle log says who pressed it. Pressing it yourself while it pulses for the other player's
      press is your yes, and both games skip. Anyone watching the fight races on with them. An opponent who has left
      the world is not waited on.
    - The law: attacking a player in a town is assault (karma falls; a bounty if anyone sees and the place has guards). Beating a player outside
      a town who did not attack you first in the last half hour is murder (karma falls further; a bounty if seen).
      Fighting back costs nothing.
    - **Players on the wanted posters** (`js/game/coopwanted.js`). A murder people saw (of anyone, a player too),
      while that town still holds its bounty, or karma sunk to −500 (Extremely Evil), puts a player on the posters.
      The Guild's board lists them under "Wanted players", with why, their fine, and the price the town pays (as for a
      felon of their level). Take a poster and the hunt is a trail on your map and in the Quests tab: the marker is
      where they were last seen, and when you reach it, it moves to where they are now, until you catch up. Going
      offline does not escape it: their character stays in the world (lying low where they were last seen, if they
      left it nothing to do). Beat them, or their character, and you bring them in: no crime, and the town pays you.
      They pay their fine from their purse (while away, from what their character carries, in their summary) and
      their bounties are cleared. Paying the fine at any guard post takes the posters down too. Once down, karma
      alone puts them back only another 100 lower.
  - **Nearby NPCs.** Players on the same map follow the host’s NPC positions, facing and movement. When the host is away, nearby guests share movement among themselves. Villagers route around the Carne well.
  - **Shared battles.** The player who started the fight confirms the final combat state before rewards
    are saved. If health, actions, stamina or supplies drift apart, the other game can recover from a snapshot.
    Joining mid-fight works outside a party. Commands wait for the entrance animation to finish. If the owner’s
    controls stall for five seconds with no animation or decision pending, the battle resumes from its current turn.
  - **Time.** The host keeps time for everyone, including during menus and fights. Travel and crafting are instant.
    The world starts at 20× speed and members can vote to change it.
  - **Sleep together.** Open Rest (T) or use a bed to propose skipping eight hours. Everyone online gets a vote,
    including players outside your party. If anyone declines, is busy, disconnects or misses the prompt, time
    continues normally. You stay where you are. Ground sleep gives partial recovery. Events can wake everyone early.
  - **Sleeping in a co-op world.** A full rest happens at once, but only in a bed of yours (a room you paid for, your
    house, your guild's base or that of the guild you are in, your land), at your lair or the one you serve in, or in
    your own bedroll, which you can lay down anywhere (in the wild it keeps its risk of being woken by monsters).
    Anywhere else, "Lie down and sleep here": you lie there as the clock runs (the others see you lying down),
    getting back 5% of HP and 7% of MP an hour, a little more than awake, until you move. Prayer at the Four's altar and at the dark altar is once a game day.
  - **What another player owns.** A shop or house another player has is marked as theirs and cannot be bought or
    rented, even while they are offline. A lair another player holds cannot be taken.
  - **Trade or send a gift** (this game's own). Open another player's menu. Offer copper or a stack of plain
    backpack items. Request copper or another item in return, or leave the request at Nothing for a gift.
    The other player can accept or decline. Equipped, dyed, bound and quest items are excluded.
    If a connection drops during payment, reconnect to the same world with the other player to settle it.
  - **Players' guilds and lairs** (`js/game/coopguild.js`). If you lead a guild or hold a lair, walk up to another
    player to invite them in, or ask to join theirs; the one asked answers with a bar at the top. A player is in one
    at a time, never a guild and a lair both; leaders join nobody's, and members cannot found a guild or take a lair.
    A guild's members use the beds and chests of its base as their own (a full rest, no trespass or theft); a lair's
    get a full rest at the lair and can leave their character guarding it while they are away (it fights the raids
    on Auto beside the lord's people, for half the experience). Members also get the party room of one with a guild
    or lair. Lair members see the leader, players and known residents in the Lair tab. When Brain, Hamsuke,
    Clementine or an eligible wild creature yields, members can propose it to the online leader.
    Approval places the recruit in the leader's lair. Leave, or put a member out, from the player menu or the co-op panel. Not built: sharing the guild's
    treasury, rooms or NPCs.
  - **While you are offline** (`js/game/coopaway.js`). In the co-op panel, pick what your character does while you
    are away: Away (the default: it leaves with you, unless you are on the wanted posters), Training (3% of the next level's experience an hour, for you
    and your companions), Working (your level plus 2 copper an hour), Guild board missions (every 4 hours a group
    from the hunting grounds round E-Rantel that the danger rating calls Fair or easier, fought on Auto for half the
    experience and coin of a win, no loot), or, in another player's lair, Guarding the lair. It runs on the host's
    game while someone is playing, from 6 am to 10 pm, and sleeps where you last slept. The others see it standing where its work is (outside the barracks, the
    granary, the guild) with your companions. They can watch its fight (the very fight, turn for turn), attack it
    (it fights on Auto and never dies: beaten, it goes back to bed and the winner takes 5% of its coin), or pick its
    pocket (up to 2%), each once a day per player. Beaten by monsters, it loses 5% of its coin and rests 8 hours.
    Back in the world you see a summary of what happened, and its gains are yours. What you own also ran while you
    were gone: your game runs each day you missed (the last 30 at most) for the wages of those you hired, your
    horse's fodder, the people you made, your fiefs, shops and army pay, the guild's rooms, your lair and your land,
    and the summary says what that came to. No raids or lair challenges are set for those days.
  - **Hiring players** (`js/game/coophire.js`). Set your terms in the co-op panel (a price for each battle or day,
    and how many) and whether you are for hire while you are here; while you are away, choose "Available for hire".
    Others hire you from the request board's "Players for hire" or by walking up to you, paying the whole price up
    front. Here, you are asked, and if you take it you join their party and fight in their fights, paid after each
    one (or each day). Away, your character goes with them a pace behind and fights on Auto, and you come back to the
    pay and half of what it learned. It ends when done, after 10 days, or when either of you leaves the party or the
    world; whatever was not earned goes back to the hirer.
    A member of someone's party can hire too. Whoever they hire takes one of the leader's free places (no free place,
    no hire: a party is still the leader plus 4 at most, or 3 without a guild or lair). A player they hire joins the
    party through its leader. A character they hire fights on Auto in every fight the party fights together: the
    member's own, and the ones the others start (not in the Tomb, not in a fight between players).
  - **Votes** (`js/game/coopvote.js`). The host can ask, from the co-op panel, to turn the world back to any dawn
    since the world began (back to Day 1), to change the clock's speed (10×, 20× or 30×), or to remove a member. The others vote with a bar at the top of the screen; it passes with a
    majority of *all* the other members voting yes (2 of 3, 3 of 4), within two minutes; a rewind needs only two people,
    the host and one other player online in the world voting yes, however many members there are. A rewind turns back the date,
    the story, the people and the land, never anyone's levels, items, coin, companions or what they own; whoever
    died or was lost since comes back (your own lair and guild people too, Clementine included, back where they
    served); it waits until nobody is in a fight. A removed member's character leaves with them.
    **Day 1, a fresh start** is one more choice under Turn the world back: the world as it began, as above, and the
    chests opened since full again (shut, and filled as they were the first time). Bosses beaten and events played
    come back with the story; the people players recruited stay theirs (party, guild, lair). Not refilled: a chest
    that still holds anything and is not a cache in the wild (it may be someone's own store), and a cache that held a
    World Item, a World weapon or a piece of the story's own gear, so none is ever made twice.
  - **Saving and coming back.** A co-op world is saved on every member's device, apart from solo saves (and not sent
    to your account's online slots; the world keeps your character instead, see below). Any saved member can open the world without the creator.
    **Shared world** uses the save Worker after deployment (see docs/ONLINE.md). The first signed-in member
    to resume hosts the last checkpoint. The clock pauses when empty. When the host leaves, remaining
    signed-in members automatically reconnect.
  - **Your character on another device** (`js/game/coopkeep.js`). The world keeps every member's latest character:
    each co-op save sends your own part of it (your character, party, pack, your own flags and how people regard
    you, not the shared world) to the host, at most every half minute, at once for a save you ask for, when you come
    in and when you leave. The host's save keeps it, and a shared world's checkpoints carry it to whoever hosts
    next. Join from a device with no copy of the world (a phone after playing on a PC) and the host hands your
    character back, instead of asking you to make one. If this device's own copy is the same character but older,
    the newer one is played. **Play** with nobody hosting chooses the same way, from the world's last checkpoint,
    when this device has its own save of the world.
    **Several characters in one world.** A world keeps up to four characters per player, not only the last one
    played: play Aisha on the PC and Mihe on the phone in the same world, and the world keeps both. When the world
    keeps another character of yours that this device hasn't seen there yet, or one played since this device last
    saved the world, you are asked which to play. The world's card on the Online screen lists every character of
    yours it keeps, a row each with its level, day and when it was last played, and a **Play** button on each row to
    switch any time; the one this device had stays kept in the world. The card learns them from this device's save of the world and from your account's
    list of worlds, which names your characters in each world as your devices last saw them. A device that
    has never had the world asks which one, when it keeps more than one. Past four, the one played longest ago goes.
    Before, a world kept one character per player, so the device that played last pushed the other character out.
    Only characters saved after this update are kept, so play once (or save) on the device that has your character
    first.
  - **The Online screen** (`js/ui/coopui.js`). Your worlds come first, one card each, newest played on top: the
    world's name, a tag (Shared, Local, or Not on this device yet), its founder and its code, then a row for each of
    your characters in it, with a live portrait: the character as it looks (race, hair, face, the gear that shows),
    head and shoulders, breathing and looking about, now and then a nod (`js/render/faces.js`; still if the device
    asks for reduced motion, and its initial where the device can't draw 3D, or for a character last saved before
    this version until it is played again). Below them: New world, Join by code (with the character to bring on a first visit) and
    Open a solo save online, then the open worlds listed nearby.
    **Bringing a character you already have.** New world's **Play as** and Join's **Bring a character** list your solo
    saves and your characters made in online worlds (this device's own in each world it has, and your others that
    world keeps). The character arrives with its levels, gear, bag and coin, not its companions or its old world's
    story; where it came from, it stays as it is (a copy). A new world founded this way asks for its four guests
    (Rimuru, Frieren, Trap Trick, Rudeus, Hellsing) as character creation does. A character in a world this device has never
    opened can be brought once you have played it here.
    **A new character in a world where you already have one.** Join by code with **Make a new one** left chosen: if you
    already have a character in that world, the game asks once. OK opens character creation; Cancel plays the one you
    have, as you last played it on any device. The one you set aside is not written over: the world keeps it, and so does your new character's save, so
    it stays on the Online card with its own Play button, as it was (level, gear, bag, coin). The same goes for one
    set aside when you bring another character.
    **Deleting a character** (Manage, top right of Your worlds). Manage turns each row's Play into **Delete**. Deleting
    a character from a shared world removes it from that world for good, on all your devices: the world's checkpoint
    and your account's list lose it, and the world notes the deletion, so a device that still has an old copy can't
    bring it back by saving the world (the copy is dropped when that device opens the world, or joins whoever hosts
    it). The world, and the other players' characters in it, stay. A world with none of your characters left comes
    off your list (a world not on the device with nothing of yours in it has **Remove**). It can't be done while
    someone has the world open. A device that still has the deleted character as its own save of the world brings it
    back only if you play it there again, so delete it on each device that shows it. A local world's character is
    deleted from this device only (for the founder, the world goes with it, as it lives only on the devices that
    play it).
  - **Play on a device that has never had the world** (`js/game/worldindex.js`; shared worlds, signed in). Your
    account keeps a list of the shared worlds you are in, in the save program's world store: a world goes on it when
    you come into it or host it, and when Online opens on a device that has it saved. On any device you sign in on,
    Online shows those worlds ("not on this device yet") with **Play**. Play joins whoever is hosting it (their game
    hands your character back); with nobody hosting, it opens the world from its last checkpoint with the character
    the world kept for you and hosts it from there. With no character of yours kept in it yet, it offers to make a
    new one for that world. A local world (not shared) is only on its members' devices, so it can't be opened this
    way: join it by code while someone hosts it.
    **Local Day** means this browser holds a local copy. Other devices only sync while connected.
    Older campaigns need the creator to publish the intended local copy once. Separate histories cannot merge.
  - **Play offline.** With no connection, each online world you made has a **Play offline** button in Online. It opens
    the copy saved on that device, on your own: nobody can join, and the Ranked Ladder is closed until you are back.
    A bar says "Playing offline"; what you do is saved on the device. Once the connection is back the world goes
    online again by itself, with everything you did (or press the bar, then **Go online**; or, if you had stopped
    playing, it goes up from the title screen). If someone else played the world meanwhile, only one version can be
    kept and you are asked which: yours, theirs, or decide later. Nothing is replaced until you choose. Either way
    your character keeps the levels, gear and money on that device and the people who serve you, and other players'
    characters are kept too. Someone you recruited offline whom another player had taken on by then is theirs if you
    use their version. The device must have opened the game and that world online before. Worlds someone else made
    can't be played offline.
  - **Clementine** pursues the player who spared her. Older unassigned hunts follow the creator. In an old
    co-op save where she left after three rematches, a creator leading a guild or holding a lair can choose
    **System → Co-op → Restore final rematch**. Older saves did not distinguish a deliberate dismissal from
    losing membership. Recovery is optional, once per eligible timeline, and excludes dead or recruited characters.
  - **When someone goes.** A player who leaves is gone from everyone's world at once, their character saved on their
    device. If the host closes the world, the others are told at once; if the host's browser or connection just goes
    away, within about 30 seconds. Nobody loses their character.
  - **What it trusts.** Like Blockade and Knockback, it trusts each player's browser with their own character: it is
    for friends. Some networks (school or work Wi-Fi, some mobile data) block these connections; players in a world can
    see each other's IP address, as in any game played this way.
- **Stuck?** The System menu's "Climb out" takes you back to the last open ground you stood on (sky overhead, not
  in water), at the cost of an hour, for the day something leaves you somewhere you can't walk out of. Inside the Great
  Tomb it stands you beside the Gate of the floor you are on and asks where to: another floor, or out.
- **Climbing out of water.** Swimming up never lifts you over an edge as high as the water's surface, so pushing
  against a bank, a quay or a well's rim pulls you up onto it, when its top is no more than a block above the
  water. In a deep well you rise along the wall first. (Carne's well used to hold anyone who fell in.)
- **Walkability is tested.** A headless test floods every village, town, camp, lair and dungeon with the player's
  own moves (step up one block, fall any height, swim up, climb out of water) and runs the flood backwards: it
  fails on any spot you can get into but not out of, and on any door, bed, seat, counter or chest nobody can reach.
  It runs on the world as it starts and again with the story flags that rebuild it (Carne's palisade, burned
  Hollin, the Katze camp, a guild undercroft under each house it can be dug beneath), and over the whole of
  Arwintar and the Royal Capital (as it starts, burning, and rebuilt) from the gate you arrive by. It found, and
  these are now fixed: both of E-Rantel's inns had their own doorway walled shut by the guest-room partition, the
  palisade ran through Emmot's house and across the store's front, a den bed was blocked by crates, the old mine's
  stair stopped three blocks short, and a hay bale sat under the doorway of Arwintar's coach house.

**Gear and treasure**
- **Every piece of equipment has a tier** by the level it asks for. Of the 281 pieces, 96 are Beginner, 40 Early game,
  52 Mid game, 46 Late game and 47 End game. The item card shows the tier, and every place the piece comes from.
- **69 named pieces** with real enchantments, from a Hunter's Knife and a Rusty Shortsword to the Staff of the
  Wandering Sage: added fire, cold, lightning or negative-energy damage, statuses on hit (poison, bleeding, burning,
  roots, slows, stuns), regeneration, MP regeneration (the Wellspring Ring and the Moonwell Amulet), life drain, +1 Move, longer bow range, immunities (fear, blindness, poison,
  roots and slows), a blow that leaves you at 1 HP once a battle, endless stamina. Every effect works in battle and shows on the item card.
- **Tempering:** a smith (or your own anvil) works a weapon or armour up from +1 to +3, each step taking more
  ingots of its tier's metal (iron and steel early on, then mithril, orichalcum, adamantite) and more labour. A
  smith works only the metals he knows: Gerd in E-Rantel cannot work mithril. Past +3 only a rune goes, cut by Gondo
  Firebeard once your guild has paid for his research (see More of the story's people who can join your guild).
- **Where gear comes from, beyond the shops:**
  - Twenty-two more in the borderlands, from beside Carne to the far corners, and eighty in the other lands you can walk
    (js/data/landchests.js, the owner's: "sprinkle more treasure chests around the world, even in other nations and
    areas"): seven or eight each in Arwintar, Re-Estize, the Holy City, the Council City, Feo Jera, Elmsport and the
    north of the Holy Kingdom, three by each long road, and Trap Trick's town, farm, Academy and garden. Each has its
    own name and holds the same things every time; the better ones are locked. They belong to nobody, so opening one is
    no theft. The Journal counts them (not the one in the Wonder Garden, which only Trap Trick can take you to); an
    item's window says which chest holds it; Locate Object finds the nearest one in the land you are in. Whatever is
    opened is opened for everyone in an online world, as the borderlands' chests are. Where they lie is made up.
  - 77 treasure chests out in the wild, JRPG-style, each with a fixed prize. 32 are the reliquaries of this game's own Legends;
    of the other 45, 31 are locked (lockpicks and the Lockpicking skill open them) and 10 are sealed until you earn them:
    a guild plate of gold or orichalcum, a boss slain nearby
    (the Elder Lich of the Sunken Crypt, the Soul Eater on the Katze Plains), Shalltear Bloodfallen beaten, or a
    day in the story. Each stands on the ground as it is drawn round about (the part-height tops of ground counted),
    not sunk a block into it, and you are offered to open it from any side you stand on (tests/wild_chests.test.mjs);
  - hoards in dungeons and bandit and goblin caches;
  - boss drops (Brain Unglaus, Clementine, the Elder Lich, Death Knights, Soul Eaters and others);
  - stealing in battle: a thief can lift one piece from a boss once a battle;
  - pickpocketing townsfolk, and the locked chests in smithies, manors and temples;
  - quest and exam rewards;
  - shops bring out better stock as your guild rank rises (the magic shop's Sage's Diadem at Orichalcum, the
    Staff of the Wandering Sage at Adamantite);
  - forging and reworking at the smith, and the arenas' prizes and quartermasters (below);
  - Gazef Stronoff carries four of the Kingdom's treasures, **Guardian Armour**, the **Gauntlets of Endurance**,
    **Razor Edge** and the **Amulet of Immortality**, from the muster for the Katze Plains (day 150); beat him while
    he has them and they are yours. (At Carne the nobles had kept them from him, as in the story.)
  The named pieces in `js/data/gear.js` are this game's own, except the three marked as canon there. The story's
  equipment is below.

**The story's equipment**
- **Every piece of equipment the sources name with a known type is in the game: 50 pieces to wear and 2 to use**
  (`js/data/canon_gear.js`, plus Guardian Armour, the Gauntlets of Endurance, Crocdabal and Brain's katana). Each
  one does something real in battle or out of it. Its card says "From the story", its class (Divine, Relic,
  Legacy, World Item, Kingdom treasure and so on) and who has it in the story.
- **Holders carry their pieces into every fight you can have with them.**
  - A thief's Steal can take a carried piece; the holder then fights without it.
  - Whatever a holder carries drops when they fall.
  - Each piece exists once: when it is yours, its holder fights on without it.
  - Only people you can really fight hold anything. Khajit, Nigun and Cocytus are never fought in this game, so
    their pieces are placed elsewhere (below).
- **New rules the pieces bring:**
  - Powers granted by an item work whatever your classes and spell tier.
  - Shooting Star has three wishes, then it is spent.
  - Longinus works once.
  - Taking off the Crown of Wisdom breaks it, and while you wear it the battle plays you.
  - The White Dragon Bone takes 1 Intelligence for each victory and hardens as it does.
  - Avarice and Generosity stores the experience you earn and can pour it into anyone in your party.
  - The Great Wine Pot never empties.
  - The Ring of Ainz Ooal Gown teleports you into the Tomb (see *Into the Tomb on the Ring*), and its watch lets
    you be.
  - World Items (Downfall of Castle and Country, Longinus, Ginnungagap, Avarice and Generosity) cannot touch
    someone who bears a World Item. Ainz always does, whatever else is on him: the red orb in his ribs is one.
  - The story's pieces cannot be tempered.
- **Where each piece comes from:**
  - **Gazef Stronoff:** the four treasures above (from day 150), and Rigrit's Ring at any time (beat him for it,
    or steal it from him in a fight).
  - **Clementine:** the Crown of Wisdom.
  - **Brain Unglaus:** his katana.
  - **Zaryusu Shasha:** Frost Pain (beat him, or pick his pocket). Whoever holds it adds cold to every blow, with a
    chance to slow, and has **Icy Burst** three times a battle: cold to every enemy in the 8 cells around them, each
    one **frozen solid for 1 turn** (it loses that turn; a boss, or one far above you, shakes it off more often, as
    with any status) and possibly slowed. Friends beside them are spared. (The freeze is this game's own.)
  - **Momon:** Járngreipr, the Haste Boots, the Black Belt, the Crown of Mental Barriers and the Dark Warrior's
    Greatsword (beat him, or pick his pocket).
  - **Shalltear Bloodfallen** (at the bandits' cave, or leading the Tomb's watch): the Spuit Lance and her
    armour.
  - **Albedo** (the Tomb's last watch): Hermes Trismegistus, 3F, Ginnungagap and a Ring of Ainz Ooal Gown.
  - **Ainz Ooal Gown:** the Staff of Ainz Ooal Gown, Houyi's Bow, Amaterasu & Tsukuyomi, Shooting Star, the Mask
    of Envy, Avarice and Generosity, and the Orb of Death (he took it after Khajit's end, as in the story).
  - **The Dark Young on the Katze Plains:** Longinus.
  - **Chests:**
    - the lizardmen's hidden hoard: the White Dragon Bone and the Great Wine Pot;
    - the Chest of the Thirteen: Sfeiz;
    - the black reliquary: Crocdabal and Hyumilis;
    - a Theocracy casket that opens only after you have beaten Shalltear: Downfall of Castle and Country.
  - **Blue Rose, in the capital:** Lakyus carries Demon Sword Kilineiram, Gagaran Fel Iron and Gaze Bane. Pick
    their pockets, or fight them for it (see *The capital's own*).
  - **The capital's black market:** a Magic Sealing Crystal, one only. Break it in battle and a Dominion Authority
    fights for you for 6 turns.
  - **The Treasury of Nazarick:** as its Honoured Servant, every 100 favour more brings one piece from the
    Sorcerer King's hand, in a fixed order:
    - the Ghillie Cloak, the Sure Hit Glasses, the gold and silver acorn necklaces;
    - the Necroplasmic Mantle, Nemean Lion, the Black Widow Spider Clothes, the Christmas Costume and the beach
      swimsuit;
    - CZ's Scarf, Momon's four Relics, Earth Recover, Susanoo and the Shadow of Yggdrasil;
    - Takemikazuchi MK 8, the God Slaying Emperor Blade, and last the Mask of Envy.
- **What is canon and what is this game's:**
  - Canon: the names, the item classes, who holds each piece, and what the story says a piece does. That covers
    Razor Edge cutting through armour, the Amulet closing wounds, the Orb's undead and negative energy, the
    Crown's high-tier magic and lost will, the White Dragon Bone eating its wearer's mind and the Spuit Lance's
    healing. It also covers Houyi's Bow ignoring missile protection, Shooting Star's three free wishes, Avarice
    and Generosity storing experience, Downfall taking a mind, Longinus erasing its target and its user, and
    Ginnungagap's power over places.
  - This game's: every number. Where the story gives a name and an item class but no power, the power is
    invented, and that piece's card says so. That covers Sfeiz, Hyumilis, Fel Iron, Gaze Bane, Shalltear's
    armour, 3F, Susanoo, Momon's Relics, CZ's Scarf, the acorn necklaces, the Treasury's cloaks and clothes, and
    Earth Recover. What a wish does here (your whole side healed and cured) is invented too.
  - Invented placements, for pieces whose owners are not in the game or are never fought:
    - the Sealing Crystal on the black market (Nigun is never fought);
    - the lizardmen's hoard (the chiefs are in the game now, but they do not carry those treasures or fight you for
      them);
    - the Theocracy casket (Kaire is not in the game);
    - the lost Swords of Darkness in chests;
    - Longinus on the Dark Young (nobody in the story is said to hold it);
    - Cocytus's two blades in the Treasury (Cocytus is never fought);
    - all the Treasury gifts.
  - Brain's katana was called "Razor Edge" before. That was wrong: Razor Edge is the Kingdom's sword, and Brain
    holds it only later in the story. His own katana is now just Brain Unglaus's Katana.
- **Left out:**
  - Kal Kan (Premium) and Guardian Heroes: the sources give names but no type or power.
  - Ainz's own World Item: its name could not be confirmed.
  - The Throne of Kings and the Caloric Stone: not equipment.

**The story's magic**
- **121 spells the story names, from the 0th tier to super-tier, plus 6 kinds of metamagic and 11 martial arts**
  (`js/data/canon_magic.js`). This is on top of the spells the game already had (Magic Arrow, Fireball,
  Teleportation, Reality Slash and the rest).
  - The names are the story's. The story usually names a spell and shows it once, so the numbers, areas, durations
    and most of the effects are this game's own reading of the name.
  - Every one does something real. Their cards show the exact numbers, worked out from the same data the battle
    uses.
- **In battle:**
  - Damage and status spells of every tier.
  - Instant death: Death, True Death and Grasp Heart. A living foe that survives the blow may die anyway. Bosses,
    the undead and constructs are spared.
    - **The chance depends on levels (#357).** Each spell has a strength. Against a foe of the caster's own level
      the chance is 30% of that strength. Each level the caster has over the foe adds 3.5 points of that 30%; each
      level under takes 3.5 off. A strong will takes a little off, a weak one adds a little, and no chance goes past
      95%. For Grasp Heart (strength 50%): about 15% on an equal, 50% on a foe 20 levels down, 85% on one 40 down,
      and none at all on a foe 9 or more levels above the caster. The numbers are this game's own.
  - Wards against one kind of harm (Flame Resistance, Anti-Evil Protection, Temperature Change and others) halve
    that kind of damage.
  - Silence stops spells and reading scrolls. Lesser Mind Protection stops charm, fear and sleep.
  - Dimensional Move teleports you on the field.
  - Wall of Skeleton raises bones nobody can walk across.
  - Time Stop takes every foe's next turn.
  - Perfect Warrior makes you a warrior for the rest of the battle, but you cannot cast.
  - Summon Monster, Summon Undead and Summon Angel exist for every tier, each calling something stronger.
- **Out of battle** (from the Party screen):
  - Lifestyle Magic and Create Water restore stamina.
  - Compass points to the nearest settlement; Mass Compass points to everything your quests ask for.
  - Floating Board lets you carry 40 more before you slow down.
  - Odorless and Perfect Unknowable make you harder or impossible to notice.
  - Quick March makes you faster for an hour.
  - Message gives a report on every companion, wherever they are.
  - Hot Spring heals the party.
  - Control Weather clears the sky for six hours.
  - Locate Object points to the nearest unopened chest in the wild, or in the other land you are in.
  - Clairvoyance and Crystal Monitor show every band of monsters near you.
  - Create Fortress gives you a safe night's rest anywhere in the wild.
  - Resurrection mends a companion's battle wound and brings them back to full health. In battle it raises a fallen
    ally whole (see Raise Dead).
  - Greater Teleportation takes no time.
  - Gate also brings through companions you left waiting.
- **New rules:**
  - **Super-tier magic** needs total level 70 (any classes), costs no MP, works once a battle and goes through
    magic immunity. The story's daily limits are not modelled; four in a battle is the most anyone gets.
  - **Super-tier magic has a casting time, and enough damage breaks it (#426, `js/rpg/supercast.js`).** One rule for
    everyone: you, your party, Ainz.
    - The caster spends the turn on it and can do nothing else. It goes off at the start of the caster's next turn, and
      that turn is still theirs to use.
    - **To break it, take two fifths (40%) of the caster's full HP off them before then** (`SUPER_BREAK`), in one blow or
      in many. Less than that does nothing to it, and what a shield takes does not count. Stunned, asleep or frozen when
      it is due, the caster holds it until they can act. Broken, the spell is spent for nothing.
    - It follows the foe it was aimed at, and is laid to catch as many others beside that foe as it can. Aimed at empty
      ground, it stays there.
    - A dome of magic circles stands round the caster, and a bar under the name says how much more damage breaks it.
      Aiming at the caster says whether your blow would. The auto battle, and foes with their wits about them, go for a
      caster when they can stop the spell.
    - The **Cash-shop Hourglass** does away with the casting time for the next one, for whoever breaks it.
  - **Wish Upon a Star** costs experience, as in the story. The amount here (half of what your next level needs)
    is this game's.
  - **Metamagic** (Maximize, Widen, Penetrate, Silent, Twin, Triplet Maximize) is part of the casting: it has its
    own MP cost and cooldown, and you still cast your spell in the same turn. In the story it raises the spell's
    own cost instead.
  - The battle AI uses all of this, metamagic included. It weighs a summon by what it brings: for each creature
    called, the damage it will deal over the next few turns plus the blows it draws away from the party. So a
    necromancer on Auto raises its Death Knight before it starts throwing spells, and two skeletal dragons count
    for more than one skeleton. (It used to give every summon the same small score, so a caster with any damage
    spell never summoned at all.) A caster keeps at most three of its summons on the field. The damage counts only
    what lands on the foes actually there: a wraith's negative energy against the undead counts as nothing.
    **And only for as long as it lasts against them** (rpg/battleai.js summonWorth; tests/ai_summon.test.mjs): its HP
    against the hardest blow any one of the foes lands on it. One felled at a blow does next to nothing before it is
    gone, so it scores below a spell. (A level-64 caster on Auto used to raise level-24 skeletons that the World
    Savior's level-78 Grave Liches and Fog Knights cut down at a blow, turn after turn, instead of casting: each was
    weighed against a practice dummy and as if it lived four turns.) Against goblins the same skeleton is still worth
    raising.
  - **Raising the fallen on Auto** (Raise Dead, from Cleric, and Resurrection, from its tome): a fallen friend is worth what they
    will do to these foes for the rest of the fight, and the blows their body draws off the others. It is worth much
    less if one foe's blow would fell them again at once (Raise Dead brings them back with 30% of their health), and a
    little less if only all the foes round them together could. Auto never makes a zombie of a fallen friend with
    Animate Dead (from the Orb of Death); that would take the body nobody could then raise. (A caster with both used to
    animate a fallen teammate's body rather than raise them.)
  - **Charmed foes turn on their own side** (rpg/combat.js hostile and startTurn; rpg/battleai.js; tests/battleai.test.mjs).
    A charmed fighter takes its turns as usual, but the battle AI runs it whoever it belongs to, and it attacks its
    own friends: it does not mend, bless or summon for anyone, and does not use the party's things. It leaves alone
    those who charmed it, and walks past them without drawing free strikes or overwatch shots. Its friends still
    take it for one of their own, so they do not attack it on their turns, though a blow it aims at one of them can
    still be countered. Charm ends when it runs out or on the first blow that hurts the charmed one (a poison or
    burn ticking does not end it). A foe's charm works the same on your party: a charmed companion, or your own
    character, attacks the party for those turns, and you cannot move them. A friend's Lesser Mind Protection or
    Freedom ends it. (Downfall of Castle and Country is different: that foe changes sides for the rest of the battle.)
  - **Auto goes for the foes still fighting first** (rpg/battleai.js heldLoss). A foe that cannot act on its next
    turn (stunned, asleep, frozen or charmed; or afraid, when the battle AI runs it, since it only runs away) comes
    after the ones that can, since those are the ones hitting back this turn. A blow on it counts for half, a killing
    blow too. Sleep and charm also end on the first blow that hurts, so a blow that leaves a sleeping or charmed foe
    standing counts as a loss of every turn the hold had left. Each of those turns is worth the blow that foe would
    strike your side, and a charmed foe's blows on its own side as well. A spread that catches a held foe along with
    others is still used when it is worth more. With every foe held, Auto strikes the one that will act again
    soonest. (Auto used to go for the stunned and the charmed first, since they can neither dodge nor answer, and
    woke the charmed at once.) The same holds for the foes' side: they leave your charmed or sleeping people be.
  - **Healing on Auto waits for need.** A healer mends someone below half health, or someone the foes could knock
    under about a third before their next turn. Above two thirds a heal is worth little, and above 85% nobody is topped
    up at all unless they could be dropped under a quarter. A summon that fades in a turn or two is barely worth a
    heal. (A Ghost Cleric on Auto used to mend itself at 70-80% every turn against the Sunken Crypt's lich, until both
    ran out of MP.) And no unit on Auto strikes a foe with a kind of harm that foe drinks in.
  - **Dodging and armour only against what they stop.** On Auto, Evasion and the other dodging buffs are weighed
    against the blows coming in, not the spells (a spell's aim barely cares how quick you are, and a Magic Arrow never
    misses), armour against blows, and magic defence against spells. (Against two elder liches, thieves and rangers
    on Auto used to spend a turn in five raising their evasion while the liches' Magic Arrows and fireballs burned
    them down.)
  - **A buff is worth what its target can do to these foes** (rpg/battleai.js dpsVs), not to a soft practice
    target, for as many turns as the foes are likely to last (fightLeft: what they have left against what your side
    deals in a turn), and casting it again counts only the turns it adds to what is left. Haste is half again the speed, so two
    hasted turns give two thirds of a turn: never worth your own turn to cast on yourself, worth it on a heavy hitter
    when you have little better to do. (A Ghost Cleric on Auto with Rabbit Foot used to haste herself and her wraith
    turn after turn against skeletons and zombies, valuing it by her negative-energy spells, which mend the walking
    dead, and never struck a blow; and with Holy Light and Holy Ray learned she still stopped to haste herself with
    the last two zombies half dead, where one more ray finished them.)
  - **Momentum: wards only buy time** (rpg/battleai.js guardLike, u.aiGuardRun; tests/ai_momentum.test.mjs). A buff,
    ward or guard with no blow in it (Stoneskin, Magic Shield, Haste, Fortress, War Cry, Iron Skin...) protects you,
    but the fight is won only by striking. Each of a fighter's own turns in a row spent on them makes the next count for
    half as much. After two in a row, a third is not taken while there is a blow, a heal or a summon worth making from
    a cell no worse than standing still. A blow, a heal, a summon or an item ends the run.
    - **What went wrong:** against a foe that hits hard and shrugs off magic (a level-86 Elder Soul Eater's magic
      defence leaves Black Hole at about 56), every ward was worth more than any spell. Some ward was always off
      cooldown, so a level-86 Rimuru on Auto cast Magic Shield, Haste and Stoneskin hundreds of times and never struck.
      Fog Knights (Death Knights from a lair) spent more turns on Fortress and War Cry than on blows.
    - **Now:** the same caster strikes at least one turn in three. Aisha's online party (Aisha, Frieren and three
      level-74 Fog Knights) against level-75 foes: the Fog Knights' buff turns fall by about a third, and the fight
      takes 68-76 steps instead of 77-94. Fights where nobody chained wards play out exactly as before.
  - **Defence is weighed against what the foes will really do** (rpg/battleai.js aimOf, harmOn, foeOutput;
    tests/ai_defense.test.mjs). Each foe strikes one of you a turn, so what a friend can expect is each foe's blow on
    them by how likely they are the one it goes for. That is the way its own turn picks: what it can do to each of you
    and how much it wants you down. A taunted foe still strikes someone else at a third of the want, and nobody it
    cannot hurt is wanted at all.
    - **Before**, every buff, ward and guard was weighed as if the whole enemy line struck that one friend every turn.
      Every hold on a foe was weighed by what it would do to a practice dummy with no armour.
    - **What went wrong:** against the World Savior's level-74 Fog Knights and level-78 Grave Liches, whose armour leaves
      a swordsman's blows at a seventh of their weight, the party on Auto spent most turns on Guard, Fortress, Smoke
      Bomb, Taunt, Entangle and songs. Brain struck in about one turn in five.
    - **Now:** played out with a real level-64 party (a ghost cleric, Brain, Clementine and Hamsuke), the same fight
      takes about 28 rounds instead of 66, and the party takes about 4,400 damage instead of 10,500. Against a
      level-55-60 band it takes about 13 rounds instead of 17, with a third less damage taken.
    - **Dodging and armour by what they turn:** armour, magic defence and evasion count what they really take off,
      as combat.js works it out. +30 evasion (Martial Art: Evasion, from Fighter, Thief and others) is worth little
      against a foe whose accuracy is so far past yours that the blow still lands nine times in ten.
    - **Weighed by need:** blows turned from someone who would still be at three quarters after them count half,
      as a heal waits for need. Those turned from someone they would bring near falling count in full.
    - **Smoke and Hidden** (Smoke Bomb, from Thief) count only the attacks aimed at one person from further than the
      next cell. A lich's Negative Burst, which strikes everyone round it, is not stopped by smoke.
    - **Guard** (from Knight) is worth what is aimed at the friend less what it does to the guard. A ghost standing
      over a living friend takes a lich's negative energy for nothing. A guard who takes the same blows saves
      nothing, and keeps beside the friend after acting.
    - **Taunt** (from Knight) is worth the blows it draws to you instead, less what they do to you. It is worth
      nothing on a foe that hits you as hard as the friend it was going for.
    - **Where to stand:** a cell next to a foe is only as dangerous as that foe's share of blows on whoever stands
      there, so Auto steps up to strike instead of buffing at the back.
- **Where the books come from.** Every spell has a tome, every martial art has a manual, and every battle spell
  from the 1st to the 5th tier has a scroll anyone can read in battle.
  - **E-Rantel's Magician Guild:** the 0th to 5th tiers, opening up as your guild rank rises.
  - **The Armoury:** the martial-arts manuals.
  - **The Tomb's buyer:** the 4th to 10th tiers and super-tier, by your rank with Nazarick.
  - These three shops show a different selection each week (a dozen, or eight at the Tomb), so everything comes
    round in time.
  - **Abroad:** the Imperial Magic Academy sells some 3rd- and 4th-tier tomes, and the Theocracy's temple sells
    angel and holy-light magic.
  - **Brain Unglaus** drops the manual for his own art, Instantaneous Flash.
  - Who can read what:
    - a tome needs magic of the right school that reaches its tier;
    - a super-tier tome needs total level 70;
    - a manual needs a job that teaches martial arts.
  - Which shop sells what is this game's invention.
- **Differences from the story, and invented placements:**
  - Holy Smite stays a 1st-tier spell, as it was before this update. The story makes it 7th.
  - Some spells have no tier in the story, so this game gives them one by their power:
    - Wall of Skeleton and Clairvoyance: 4th;
    - Explode Mine: 6th;
    - Greater Hardening and Freedom: 8th;
    - Greater Full Potential and Perfect Unknowable: 9th;
    - Perfect Warrior: 10th.
  - Gate's tier is not confirmed in the sources; it is 9th here.
  - "Holy Light" and "Hellflame" were already the names of an angel's and a demon's racial attacks, so the
    spells sit beside them.
  - What each tier of Summon Monster, Undead and Angel calls is mostly invented. The story names some of the
    creatures: Archangel Flame, Principality Observation, Dominion Authority, Cherubim Gate Keeper, Death Knight,
    the Dark Young.
  - Every summoned creature uses a figure already in the game (angels, the undead, the Dark Young).
- **Left out:**
  - Repair: nothing in the game wears out.
  - The 0th-tier spell that makes coarse paper: the story never names it.
  - Boosted Magic and Delay Magic: there was not enough in the sources to go on.
  - Undeath Army still comes only with the Crown of Wisdom.

**The story's other items** (`js/data/canon_items.js`)
- **World Items.** With the four already in the game (Ginnungagap, Avarice and Generosity, Downfall of Castle and
  Country, Longinus), there are now:
  - **World Savior** (one of the Twenty), a feeble club:
    - every blow it lands, in any battle, makes it 4% stronger for good, up to 250 blows;
    - it works in either hand. In the off hand it swings on a plain Attack, as the off-hand follow-up, and grows
      the same way;
    - what it has grown into is the club's, kept on the save: hand it to someone else and they swing it with every
      blow it has ever landed. Its item window shows the count, and the numbers you aim by include it;
    - the numbers show the growth too. Its own Damage reads as grown (for example 8–16 blunt, grown ×2.64 from
      3–6). The character sheet's Damage and Off hand rows, and the "stats if equipped / taken off" previews, show
      the whole blow as it lands, since the growth multiplies all of it, attributes included;
    - once a battle, its Last Blow hits for 20% more per blow it has landed, and counts as one more. The club never
      breaks and loses nothing by it (#403). From the off hand it is struck with the club itself;
    - Auto uses the Last Blow too, and the danger rating counts on it. Auto weighs the club by what it has become:
      early on, a sword master keeps to his arts, and as the club grows he swings it more.
  - **Ouroboros** (one of the Twenty), a ring. In the story its user could ask for changes to the game itself, and
    it can copy another World Item's power. Here it does the copying:
    - once ever, it copies Downfall, Ginnungagap's rift or Longinus;
    - only while someone on your side wears that World Item, or it is in your pack;
    - the copy comes with the original's cost: copy Longinus and you fall too.
  - **Seeds of the World Tree:** become any race you like.
    - Job levels stay.
    - Racial levels the new race cannot hold are unmade and wait to be chosen again.
    - Attributes move by the difference between the two races.
  - **Depiction of Nature and Society** (an accessory; Aura's, or its pedestal's before that): once a battle, the whole
    field becomes a painted world, whichever of three your enemies can bear least. Every enemy, wherever they stand,
    takes 150 + 140% of your Spell power and nobody of theirs can flee or step through space for 5 rounds. Burning rock
    (fire) sets them burning for 3 turns; a land of ice (cold) slows them for 3; a sky of endless lightning has a 35%
    chance to stun each for a turn. Nobody resists it and it never misses; a World Item's bearer is not in it at all.
    In the story it is one of a hundred worlds that its user picks, sparing whom they please, with a way out to find;
    the numbers, the three worlds and the 5 rounds are this game's.
  - **Harpocrates' Bell** (Shalltear's), a World Item from the Eighth Floor that was Aureole Omega's. The story keeps its
    name, look and power to itself, so here (this game's own) it is a silver bell that makes no sound, named after a god
    of silence, with Magic Defence +6, Evasion +4 and 5% more health. What it is for is that no World Item can touch her
    again.
  - **Two-Worlds Mandala:** the story only says it protects against other World Items, so that is all it does.
  - **Caloric Stone:** used up to call rare materials. You choose:
    - adamantite, orichalcum and mithril ingots;
    - gems and dragon scales;
    - the stuff of magic.
  - **The Throne of Kings:** the crystal throne already in the Throne Room. It shuts the Tomb off from divination,
    so Locate Object, the scrying spells and the Mirror find nothing inside Nazarick.
- **YGGDRASIL tools Ainz carries:**
  - **Infinite Backpack:** carry 80 more. Only one counts.
  - **Exchange Box:** turns metal, stone, gems and glass into coin at 60% of their value, anywhere. Nothing that
    was ever alive, and no World Item.
  - **Mirror of Remote Viewing:** shows every monster band within 300 paces of you in the wild.
  - **Cash-shop Hourglass:** in battle, without using your turn, your next super-tier spell goes off at once, with no
    casting time (#426), and those you have already cast can be cast again.
  - **Horn of the Goblin General:** it was an item that did nothing before. Now, blown in battle, six goblins fight
    for you to the end. The auto battle blows it only in a long, hard fight, and leaves the Hourglass to you.
- **Potions:**
  - The red potion's card now says what the Slane Theocracy calls it: the Blood of God.
  - **Purple Healing Potion:** the Bareares' halfway step toward the red potion. It heals 40%.
- **Where they come from.** The story does not say where most of these are kept, so every placement here is
  invented:
  - **Sealed chests in the wild:**
    - Seeds of the World Tree: the Great Forest, opens for an adamantite plate;
    - World Savior: the heart of the Katze Plains, in the bone-chained coffer (below);
    - Ouroboros: the north, after Shalltear is beaten;
    - Two-Worlds Mandala: the east, opens for an orichalcum plate.
  - **The Treasury of Nazarick:** the Mirror and the Caloric Stone, as the last two gifts.
  - **The Tomb's buyer:** the Horn, the Backpack, the Exchange Box and the Hourglass, once you have traded enough.
  - **The Bareare Apothecary:** the purple potion from gold rank. The red potion at adamantite rank, by when
    Nfirea has managed to brew it.
  - Holders the story does not name are shown as "unknown" on the item card.
- **Left out:**
  - Atlas and Graeae: the story gives their names and nothing else.
  - A Dove Brings an Olive Branch: it is only in the web novel.
  - The unnamed devil-summoning World Item, and the red orb in Ainz's ribs: one has no name, and the other is
    part of Ainz.
  - The Ring of Sustenance: nobody in this game needs food or sleep, so it would do nothing.
  - World Savior and Ouroboros are named in the story, but most of what they do here is this game's own reading.
- **The bone-chained coffer** (`js/sim/savior.js`). The story names World Savior as one of the Twenty and says
  nothing of where it lies. Everything here is this game's invention: the coffer, its chains, the guardians, the
  last bearer and their pages. It was a chest that opened once one Soul Eater (level 34) was beaten, which put the
  strongest club in the game within reach of a low-level party. Now:
  1. Touch the coffer at the heart of the Plains and you see three chains of bone running out of it into the fog,
     west, south and east. A quest starts, and the three chain sites appear on the map.
  2. Each site is one fight: the chain's holder and all its guards stand together, and you fight them all at once
     (#365). Win and the chain breaks, and you find a page of the club's last bearer on the holder.
     - **Everyone in these fights is level 90** (the owner's rule), the escorts as well as the holders.
     - **The Drowned Muster** (west): **the Hollow Marshal** (flamberge and tower shield) with seven Fog Knights.
     - **The Bone Wallow** (south): **the Elder Soul Eater** with five Soul Eaters and a Chain Wraith.
     - **The Tally Stones** (east): **the Tallykeeper**, a lich with Blasphemy, Greater Word of Curse and Soul
       Siphon, with three Grave Liches, a Fog Knight and a Chain Wraith.
  3. When all three chains are broken, the ground under the coffer heaves and **the Chain-Warden** rises, with
     two Chain Wraiths and a Fog Knight. Beat it for the last page, and the seal is gone.
  4. The coffer's lock (grade 3) is still to be picked or forced. Once the club is out, the quest is done.
  - The sites hold their ground until you challenge them, and none comes back once beaten. There is no fleeing
    from a holder or the Warden, nor from the Soul Eaters; you can rest between fights.
  - What it took, in the game's own auto battles, for five people (three fighters and two clerics in the best
    gear the shops sell, four potions), from a few runs of each fight, when the holders were levels 80 to 87 and
    their escorts in the 70s (they are all 90 now, so each fight is harder than this):
    - level 70 loses every fight;
    - level 80 loses to the Hollow Marshal, the Tallykeeper and the Warden every time, and beats the Elder Soul
      Eater three times in four;
    - level 90 beats the Marshal and the Elder Soul Eater, but the Tallykeeper and the Warden each win five times
      in six;
    - level 100 beats the Tallykeeper every time and the Warden five times in six.
  - A save that opened the coffer before this change, with the club still inside, finds it chained.
  - The holders' stakes and chains are built in the world, and go when their chain breaks.

**The story's fighters and their kits** (`js/data/monsters.js`, `js/data/treasure.js`)
- **Ainz Ooal Gown** fights with the magic the story shows him using:
  - Grasp Heart (his favourite), Negative Burst, Hellflame and **Black Hole**, from the fight with the Sunlight
    Scripture;
  - Body of Effulgent Beryl, Explode Mine, Perfect Warrior and the super-tier **Fallen Down**, from the fight with
    Shalltear;
  - the super-tier **Iä Shub-Niggurath**, from the Katze Plains;
  - Reality Slash, Fly and Create Undead: Death Knight.

  Black Hole is new. It opens a sphere of darkness on one enemy. A summoned creature is pulled in whole, the way
  the Dominion Authority was; anything else only takes the damage. No tome teaches it, and its numbers are this
  game's.
- **Brain Unglaus** now also uses his own art, Instantaneous Flash.
- **Gear in use.** Whoever carries the story's gear into a fight also uses what it grants: Albedo has
  Ginnungagap's rift, and Ainz has the Staff's Primal Fire Elemental, the Orb of Death's skeletons and Shooting
  Star's wish.
  - Abilities that copy a World Item (Ouroboros) count a piece carried by anyone on that side.
  - A piece you have already taken from them, they fight without, and without what it grants.
- **Super-tier magic.** A monster keeps its super-tier magic back until it is below 60% HP or faces six or more
  foes. **The Tomb's own are the exception (#357):** see below.
- **The Tomb's fighters go all out (#357).** The owner asked that they "start every battle off with using all of
  best skills and spells".
  - Ainz, the Floor Guardians, Pandora's Actor, Sebas (both forms), Rubedo, Gargantua, Victim, the Pleiades,
    Neuronist, Kyouhukou, the Evil Lords, the Eight Edge Assassins and the Vampire Brides never keep anything back.
    This holds wherever they are met: in the Tomb, out in the world, or in the arena.
  - In their first three turns their super-tier spells, once-a-battle arts, spells of the seventh tier and up, and
    arts with a long cooldown are favoured. In a test against two level-97 fighters, Ainz opens with The Goal of
    All Life Is Death and begins to cast Fallen Down.
  - An art that would do nothing still is not used. Command Mantra is never spent on a foe of level 40 or more.
  - Only the workers' raid differs: there Ainz still toys with them, as in the story.
- **Metamagic and super-tier magic.** Twin and Triplet Magic no longer copy a super-tier spell, as in the story.
  The boost waits for the next tiered attack spell.
- **Added to their kits (#357)**, from what the story shows them using (and much more since, #378 below):
  - **Ainz:** Death and True Death, Despair Aura V and Time Stop (the fight with Shalltear), and Triplet Maximize
    Magic.
    - Despair Aura V is new. It strikes every enemy within 3 cells: each may be Afraid for 2 turns (60%), and a
      living one may die outright (instant death by levels, strength 15%).
  - **Shalltear:** Blood Frenzy.
  - **Cocytus:** his Frost Aura. It deals 80% weapon damage as cold to every enemy within 2 cells, and may Slow
    them (60%) or Freeze them (25%).
  - **Mare:** Earth Surge, from his staff.
  - **Demiurge** (and Jaldabaoth):
    - Command Mantra: each enemy within 3 cells below level 40 is Charmed for 2 turns (90%). Nobody of level 40 or
      more obeys it.
    - Hellfire Wall, which Jaldabaoth used against Evileye.
  - **This game's own choices:** Cocytus's Power Strike and Fortress, and Albedo's charm gaze. The story does not
    show what they use there. Every number above is this game's own too.
- **The Tomb at its full strength (#378)** (`js/data/tombkits.js`, `js/rpg/tombarts.js`). The owner: "Include all of
  their kit from the anime, manga, light novel, and video games that they've been in... All of the Tomb of Nazarick
  needs to be at its strongest. Period."
  - **Where each art comes from** is marked in the data (`tomb:`): **story** (the light novel, manga, anime and its
    films), **mftd** (*Overlord: Mass for the Dead*, the mobile game that has shut down) or **own** (this game's own,
    where neither gives anything). Collaborations with other games are left out, as the owner asked. No list of skills
    could be found for *Escape from Nazarick* or *Lord of Nazarick*, so nothing is claimed from them. The words, the
    looks and every number are this game's own.
  - **Stronger all round.** The Floor Guardians have 7 to 11 times the HP of an ordinary creature of their level (they
    had 5 to 8), and hit, cast and guard harder. Rubedo is still the strongest of all.
  - **Ainz:** The Goal of All Life Is Death (free, once a battle: his next instant death also takes the undead,
    constructs and bosses, and is twice as likely; a boss at its plain odds; never a World Item's bearer). **Whoever
    that death touches and does not kill at once has a clock over them, and dies when it runs out,** whatever their level
    and their shields: 2 rounds after True Death, 3 after Grasp Heart, 4 after Death, 8 after Cry
    of the Banshee, 10 after Despair Aura V, 15 after Iä Shub-Niggurath. Cry of the Banshee and Despair Aura V reach
    several at once, so each has half the chance to kill at once that it used to. Win before then, or raise them after.
    - **Instant death, his and anyone's, sets off the passives that beat dying,** and does not go past them: Undying
      and a Shaman's Ancestors' Watch (left at 1 HP), Paradox, the cat's Nine Lives, a vampire's True Immortality, and
      Intercession while it lasts. Each is spent as it would be by a blow. So do a clock running out, a finishing blow
      and a banishing prayer.
    - **Super-tier magic never comes twice in a row (#425).** After one of his super-tier spells (Fallen Down, Pantheon,
      Creation, Iä Shub-Niggurath) he can cast none of them until five rounds later, and four in a battle at most. In the
      story it is four in a day, and one cast shuts off the next for a long while. His card in battle says how many rounds
      are left. The cash-shop hourglass (free, once) lets him cast those he has spent once more, and the next one with no casting
      time; it does not shorten the wait. So he may open with Fallen Down, drawn out where you can break it (#426), and use
      it again late in a long fight, at once, as he does against Shalltear. The wait is counted from when a spell went off
      or was broken.
    - True Dark, Cry of the Banshee, Pantheon, Creation, Pale Riders and an Eternal Death that stay all battle,
      Dimensional Lock, and two arts of the mobile game.
  - **Albedo:** Hermes Trismegistus takes three heavy blows whole (a tenth of her HP or more), while she wears it.
    Counter Arrow and Parry Missile: 20% of the shots at her go back at whoever fired, 25% are knocked aside, bullets
    too. Parry: 25% of melee blows. Aegis, Walls of Jericho, her War Bicorn Lord, and seven arts of the mobile game.
  - **Shalltear:** Time Reverse (three heavy blows a battle never landed, and mend her instead); the Spuit Lance
    drinks 35% of what it does, until it is taken from her; her Einherjar's drinks too. Purification Javelin is now
    three a battle, 260%, and never misses. Mist Form, Force Explosion, Brilliant Radiance, Implosion, Negative Impact
    Shield, Greater Lethal, her household's wolves and bats, and four arts of the mobile game.
  - **Cocytus:** Acalanatha, the God-Slaying Emperor Blade, Smite Frost Burn, Rakshasa, Yakshanarata, Decapitation
    Fang, a freezing breath, Piercing Icicle and Ice Pillar.
  - **Aura:** Fen and two more of her beasts, Rain Arrow, Shadow-Piercing Arrow, her breaths of terror and courage,
    her whip, Targeting, Sky Eye. **Mare:** Petite Catastrophe, Dragon of the Earth, Rending Earth, Stream of Lava,
    Phoenix Flame, Power of Gaia, Nature's Shelter, Elemental Form.
  - **Demiurge** (and Jaldabaoth): Meteor Fall, Frost of Judecca, six Aspects of the Devil, Dimensional Lock, Sodom's
    Fire and Brimstone; Demiurge also calls the Evil Lord of Wrath.
  - **Pandora's Actor** borrows seven forms of the Forty-One, at less than their strength, as the story says he must:
    no super-tier magic, and neither Ulbert's nor the World Champion's greatest art. The story names whom he can
    become; what each form does here is this game's own.
  - **Sebas** gains Palm of the Puppeteer, Ki Mending, Heel Drop, Killing Intent and his mobile-game arts; his dragon
    form, a breath and a fall from the sky (this game's own). **Rubedo** and **Gargantua** are hardly seen fighting, so
    their arts are this game's own. **The Pleiades**, Neuronist, Kyouhukou, the Evil Lords, the Vampire Brides, the
    Eight Edge Assassins and Victim (his death holds everyone within 10 cells for 5 turns) are stronger too.
  - **How they use it.** They still open with everything (#357), and what there is only one of comes first. The free
    arts are called only when they would do something. What you point at one of them tells you beforehand how likely it
    is to be turned, parried or undone, and Auto weighs that too.
  - **It holds everywhere they are met**: the Tomb, its Treasury and its raids, the story's fights with them, the
    tournaments and the Ranked Ladder.
- **Left as they were:** the fighters outside the Tomb (Gazef, Clementine and the rest). I could not confirm more of
  what they use, so nothing is added on a guess.

**The Tomb's people** (`js/data/nazarick_folk.js`, records in `js/data/canon_db.js`)
- **Their records.** Each person's page shows what the story establishes about them:
  - race, level, where they are, their duty, who made them, and what they carry;
  - anything the sources I could check do not establish says "not established" rather than a guess.
  - **Class builds** where the story's character sheets give them: Albedo, Shalltear, Cocytus, Aura, Demiurge and
    Pandora's Actor (racial and job classes with levels), and Mare, Sebas, Narberal, Yuri and Lupusregina (job
    classes named, levels not given). They are as the [Overlord Wiki's](https://overlordmaruyama.fandom.com/wiki/Job_Class)
    build tables set them out (for example [Albedo](https://overlordmaruyama.fandom.com/wiki/Albedo/Abilities_and_Powers),
    [Shalltear](https://overlordmaruyama.fandom.com/wiki/Shalltear_Bloodfallen/Abilities_and_Powers),
    [Cocytus](https://overlordmaruyama.fandom.com/wiki/Cocytus/Abilities_and_Powers),
    [Aura](https://overlordmaruyama.fandom.com/wiki/Aura_Bella_Fiora/Abilities_and_Powers),
    [Demiurge](https://overlordmaruyama.fandom.com/wiki/Demiurge/Abilities_and_Powers),
    [Pandora's Actor](https://overlordmaruyama.fandom.com/wiki/Pandora's_Actor/Abilities_and_Powers),
    [Narberal](https://overlordmaruyama.fandom.com/wiki/Narberal_Gamma)), a fan source, not the books themselves.
    - Most are partial. A class whose level is not given shows "(level not given)"; the sheet's "etc." levels show
      as "N levels in classes not named"; a build with classes still hidden says so.
    - Everyone else's says "Classes: not established". None is filled in on a guess.
    - The records are reference only: the Tomb's people you fight or fight beside in this game keep the classes
      this game gives them.
  - A personal name the story gives someone listed by their post: the Head Chef's record names Shihoutu Tokitu.
- **No official designs.** The game does not recreate the official character designs. New figures are this game's
  own, built from what the story establishes about each person, and none is a stand-in for another. The plan for
  the rest of Nazarick and the timeline, and what is done so far, is in `EXPANSION.md`.
- **Everyone in Nazarick the story names is in the game**, 44 entries in all:
  - **the Floor Guardians and the Overseer:** Albedo, Shalltear, Gargantua, Cocytus, Aura, Mare, Demiurge, Victim,
    Sebas and Pandora's Actor;
  - **all seven Pleiades:** Yuri, Lupusregina, Narberal, CZ, Solution, Entoma and Aureole Omega;
  - Entoma wears a red-eyed mask and a pleated kimono. At half health or below in battle, her eight eyes and four jointed limbs show. This is a visual change only.
  - **the Ninth Floor:** Pestonya the head maid, the Head Chef, the Sous Chef at the bar, the Forty-One General
    Maids and Tuare;
  - **the General Maids by name:** Cixous, Foire, Increment, Lumière, Decrement, Fith, Foth and Etoile, each with a
    record of her own. Who made them is recorded where a source says: Whitebrim made Cixous, Fith and Foth, and Coup
    de Grâce made Lumière and Etoile ([Overlord Wiki: Homunculus
    Maids](https://overlordmaruyama.fandom.com/wiki/Homunculus_Maids)). Sources disagree about Foire's maker and give
    none for Increment or Decrement, so those stay unknown. The four already on the Ninth Floor (Cixous, Foire,
    Increment and Lumière) now show their own records there; the other four are only talked about, with no
    figures;
  - **Area Guardians and others:** Nigredo, Rubedo, Neuronist, Kyouhukou, Grant, Eclair, Pulcinella, Pinison and
    Gashokukochuuou. Grant is new: an Area Guardian whose charge covers areas of several floors, the Third and the
    Sixth among them ([Overlord Wiki: Grant](https://overlordmaruyama.fandom.com/wiki/Grant)); the story shows little
    more, so her race, level and look are left unknown and she has no figure. Kyouhukou's record now gives his race
    as an insect ([Kyouhukou](https://overlordmaruyama.fandom.com/wiki/Kyouhukou)), and Eclair's as a birdman (a
    penguin) and his duty as the Tomb's assistant butler, in charge of its cleaning
    ([Éclair](https://overlordmaruyama.fandom.com/wiki/%C3%89clair_%C3%89klair_%C3%89klare)). The Head Chef's name,
    Shihoutu Tokitu, is on the Head Chef's record ([Shihoutu
    Tokitu](https://overlordmaruyama.fandom.com/wiki/Shihoutu_Tokitu));
  - **beasts and servants:** Fenrir, Quadracile, Aura's other beasts (see *The Sixth Floor, as a guest*), the Evil
    Lords, Hanzo and the Eight Edge Assassins, and the Vampire Brides.
- **How you meet them.** The Ninth and Sixth Floors' people are there in person, at their duties (see *The Ninth
  Floor, as a guest* and *The Sixth Floor, as a guest*). The other floors are built and kept by figures of this
  game's own (see *The rest of the Tomb, as a guest*). The story's named characters who live on those floors have no
  figures there; you meet them in what they say and do.
  - Lupusregina in Carne Village tells you about them once you serve or supply the Tomb. She tells you about
    more of them as the Tomb ranks you higher; Rubedo and Aureole Omega only once you are an Honoured Servant.
  - Anyone you speak to inside the Tomb, and every Guardian at the audience, counts as met, whatever your stance.
  - Each has a short account of who they are and a line of their own.
- **Favours**, once a day each, for the Tomb's servants:
  - **Pestonya** (from Informant): your whole party healed in full, injuries included.
  - **The Sous Chef** (from Informant): the bar's talk about the next big event, and roughly when.
  - **The Head Chef** (from Agent): a meal that fills everyone's SP and MP.
  - **Nigredo** (from Trusted Agent): the nearest unopened chest in the wild, how far, which way, and what holds
    it shut.
  - You ask for them through Lupusregina.
- **What is invented:**
  - Who they are follows the story; every line they say, and every favour, is this game's.
  - Gashokukochuuou is only named in what was available to check, so its entry says so and guesses nothing.
  - What the named maids are like (Foire and her bath tiles, Increment always half a room ahead, Lumière's
    correctness) is this game's; the story gives them names and, for some, makers.
  - The Five Worst are not grouped as such: the sources could not confirm who all five are.

**The Forty-One: talked about, never met** (`js/data/guild_members.js`)
- **As in the story, Ainz is the only member of Ainz Ooal Gown in this world.** The other forty are not in the game:
  no camp, no figure, no homecoming. They live on in what the Tomb's people say about them, and in the records of
  who made whom.
- **Talking about them.** A friend of the Tomb (a servant or a supplier) can ask Lupusregina in Carne Village to
  *tell me about the Supreme Beings*. She says how they built the Tomb and went away one by one, and tells you about
  any of the twenty whose names this game could confirm:
  - Touch Me, Ulbert Alain Odle, Warrior Takemikazuchi, Tabula Smaragdina, Herohero and Nishikienrai;
  - Peroroncino, Bukubukuchagama, Amanomahitotsu, Blue Planet, Punitto Moe, Bellriver, Yamaiko and Ankoro Mochi
    Mochi;
  - Luci★Fer, Variable Talisman, Whitebrim, Garnet, Genjiro and Coup de Grâce.

  What each is known for, and which of the Tomb's people they made, comes from the story, and only where I could
  check it; the last five are confirmed as names and little else. The other twenty are counted, not named.
- **Their rooms** on the Ninth Floor stay shut, and nobody answers a knock. The maids clean them every morning all
  the same.
- **What is invented:** every word Lupusregina says about them.
- **Removed:** an earlier version of this game had the forty wake up scattered across the borderlands, camp on the
  roads and walk home to the Tomb. That premise was this game's own invention, not the story's, and it is gone.
  Old saves load without it.

**Arenas**
- **Three arenas, in the three great cities**, each a real place you walk into, with stands, a crowd in them by day
  and someone who keeps the card (bouts from eight in the morning to six at night):
  - **the Imperial Arena**, Arwintar (canon): the Empire's Grand Arena. Its champion is **Go Gin, the Martial Lord**,
    a war troll who has learned the martial arts, whom Ainz fought there. Fights are to submission.
  - **the Royal Lists**, Re-Estize: a tilt-yard in the Old Town with a royal box, banners and corner pavilions, where
    the **King's Tournament** is fought (in the story Gazef Stronoff won it as a commoner, beating Brain Unglaus in
    the final, and became Warrior Captain). Its champion, Sir Roland Ashworth, the King's Lance, is invented.
  - **the Proving Ground**, outside E-Rantel's West Gate: an old garrison amphitheatre (invented; there is no arena at
    E-Rantel in the story) for copper and iron plates. Its champion is Hilde Brandt, the Anvil.
    **It grows stronger over time** (this game's own; the other two arenas keep their bands). It starts at levels 1
    to 18 with Hilde at 18, and every one of its activities follows the band as it stands that day: bouts, beast
    hunts, single combat, team matches, the gauntlet, the Garrison Cup, the wager card and the champion. Three things
    raise it:
    - *By the day:* one level every 6 days, up to 60 levels.
    - *By the story:* each turn of the story adds levels: the night of the dead (+2), Momon's adamantite plate (+2),
      Momon's fight with the vampire (+2), Jaldabaoth's riot in the capital (+3), the Katze Plains (+4), E-Rantel
      becoming the Sorcerer King's (+4), the dwarves' visit (+1), Feo Berkana (+2) and the new Adventurers' Guild (+2).
      Some beasts only come once their part of the story has happened: quagoa after the dwarves' visit, frost dragons
      after Feo Berkana, and the Sorcerer King's undead (an elder lich, soul eaters, death knights, a skeletal dragon,
      and later the Tomb's fog knights, grave liches and elder soul eaters) once the city is his.
    - *By you:* the house always finds fighters up to two levels above you, and Hilde fights at least that strong.
      Each time you beat her (up to five) she trains harder and the band rises by 2.

    The weakest fights rise too, by a third of what has been added, so a ring that has grown is no place for a
    beginner. Hilde's gear is tempered to her level like a gladiator's. The arena's *Record* tab shows the band
    today, the champion's level and each thing that raised them.
- **Every fighter is real:** gladiators are characters with a race, a class, every level of it and gear worked up and
  tempered for their level; the beasts are the game's monsters. Each arena has its own level band, purse, races,
  classes and beasts. You fight on the arena's own sand, with the crowd in the stands round you.
- **How many come to watch** (owner: "more people fill up an arena as the rounds go by"; `js/rpg/crowd.js`
  attendance, `js/render/stands.js`). A full house is about 120 people at the Proving Ground, 150 at the Imperial Arena
  and 72 at the Royal Lists, sitting on the steps all round. In a **tournament** the stands fill round by round: 42% of
  the seats in the first round of sixteen, 60% in the quarter-finals, 80% in the semi-finals, every seat in the final.
  On the **Ranked Ladder** it goes by your tier: 36% in Copper, up to every seat in Adamantite. In the **gauntlet** by
  the fight: 36%, 50%, 66%, 83%, then every seat. A fight with the **champion** always fills every seat. The day's
  other fights draw a third to a half, more as the crowd comes to know you, and bouts you bet on a little under half.
  With no fight on, some people are always about, by day more than at night, and while a gauntlet or a tournament of
  yours is going on the crowd stays in its seats for the next one. They are people to look at, not to talk to: the
  regulars you can talk to sit among them. They jump up and cheer at what happens on the sand (The crowd, below).
- **The Ranked Ladder's own ladder** (owner: "some type of object or something the player can interact with"): a tall
  painted ladder of eight rungs, one for each tier, stands on the sand of all three arenas. Use it at any hour, night
  included, for the Ranked Ladder and nothing else. After a bout you called there you are back beside it. The arena's
  master still offers the Ranked Ladder too, with everything else.
- **Modes:**
  - *Ranked Ladder:* four of yours, by hand or on Auto, against another player's defence or a house team (above, The Ranked Ladder
    and the Proving Ground across worlds). It took the place of the day's card of three bouts (easy, even and hard,
    the hard one putting one more against you), which is still shown under it when you are not signed in.
  - *Beast hunt:* beasts from the hills and beyond, as many as your party's worth: one more wolf than there are
    of you, but fewer of the great ones (a troll counts as about two fighters, a frost dragon nearly three, and an
    elder lich or a soul eater half as much again).
  - *Single combat:* you alone; your companions watch.
  - *Team match:* your party against a team of the same size.
  - *Gauntlet:* five fights in a row, beasts and gladiators by turns, harder each time. You start each of them fresh.
    Take the pot after any fight, or lose it by falling. Walk off the sand too long and you are paid what you have.
    **Backing yourself through it:** before the first fight you can put a stake on winning through to the third
    fight or to the end. The house sizes you up against each fight on the way (the danger rating's reckoning, fight
    by fight) and multiplies the chances, so the price can run up to 25×. It pays the moment you win that fight;
    fall, or take the pot, before it and the house keeps the stake.
  - *Tournament:* **held every day at all three arenas** (this game's own; in the story the King's Tournament is a
    rare event): the Garrison Cup, the King's Tournament and the Emperor's Games. Eight fighters, single combat,
    three rounds, with healing between rounds. The other matches are fought out by the battle engine, not rolled,
    and the bracket and results are shown. Lose and the rest of it goes on without you; you can still watch it from
    the stands and bet on it.
    - **Choose the draw: eight or sixteen** (this game's own). Sixteen has a first round before the
      quarter-finals: one more match to win, and every match won pays its fame and marks; the purse is the same.
    - **Who you meet: everyone** (owner's rule). The rest of the draw is the story's people and the ladder's: every
      member of every curated team on the Ranked Ladder (above, The Ranked Ladder), every member of the forty
      generated house teams, and the story's fighters who have no team: **Evileye** (level 45, alone, as she has no
      team of her own), **Rigrit Bers Caurau** (45), **Tsaindorcus Vaision** (88), **Azuth Aindra** (30, in his Powered
      Suit) and **Luisenberg Alberion** (32) of Red Drop, Clementine, Khajit, Nigun, Go Gin,
      Lockmeier, Malmvist and Edström of Six Arms, the three worker leaders of the raid on the Tomb (Gringham, Erya,
      Parpatra), the three mithril team leaders of E-Rantel (Igvarge, Moknach, Belliba), Gondo Firebeard, the frost
      dragons of Feo Berkana (Olasird'arc, Hejinmal), the quagoa's lord Pe Riyuro, and the Tomb's Area Guardians
      Kyouhukou and Neuronist. Each fights alone, in their own kit (the same one they have on the ladder or
      anywhere else in the game). About 260 in all.
      - **Drawn for the fight's level:** only those within 4 levels of the level the draw is made for, and inside
        the arena's own band (as its gladiators are), so a Copper draw at E-Rantel is never Tsaindorcus. Who is
        drawn changes every day, at each arena. Where too few are close enough, the arena's own gladiators make up
        the eight or sixteen, as before.
      - **Your world's story counts**, as it does for the ladder's teams: no one who is with you, dead (unless the
        Sorcerer King raises them), or not yet on their team in your world; not the made-up members of a team that
        is no more; not Clementine once she has joined you, not the three worker leaders once the raid on the Tomb has
        killed them, not Six Arms' two after the Six Arms night, not Olasird'arc once Feo Berkana's lord is yours or
        dead.
      - **Beaten, they come back stronger** (owner's rule, the ladder's own growth): each match one of them loses in
        your world's tournaments, to you or to anyone else in the draw, is a step, by the ladder's steps in turn (a
        level, better gear, a level, a week of drills). The count is your world's own (a tournament defeat in one
        world is not one in another) and apart from their growth on the ladder. Their card in the bracket says how
        many times they have been beaten in tournaments.
      - **The gauntlet is not the tournament:** it is still the arena's own (beasts and gladiators of its city, by
        turns), with no one from the curated teams or the ladder in it.
      - **Tsaindorcus Vaision**, the Platinum Dragon Lord of the Argland Council State, fights as a dragon (flying,
        bite, tail, Dragon Fear) with **Wild Magic**, the dragons' own magic in the story (here: a blast of true
        damage over an area), and on his first turn calls up **Riku Aganeia**, the platinum armour he moves from
        afar in the story. It is a summon, not a suit (owner's rule): **a very strong one** (at 85% of his level, 75
        at 88: as tough as plate, a sword, Cleave, Power Strike and Fortress, flying, deaf to fear, charm and sleep)
        that **stays the whole battle**, but only while he does (owner's rule): he moves it, so when he falls, it falls
        with him, an empty suit of armour. Once a battle. His level, numbers and the armour's kit
        are this game's own. He is drawn as the greatest of the greater dragons (see Sound and look), about 6.4 m tall.
      - **Rigrit Bers Caurau**, of the Thirteen Heroes, once of Blue Rose, fights as a necromancer and summoner
        (Black Mage, Necromancer and Deathlord, then her race's line; this game's own build and level).
    - **Up to two of yours can enter** (this game's own). Choose who goes in on the Tournament tab: you, the
      companions in your party, the people you made at the guild and your lair's members, at a fee each. Every one of
      them is a fighter of their own in the draw, still one against one, so your own people can be drawn against each
      other.
    - Each match of yours has its own card. **Fight** it yourself (a companion's match: *Fight as* them, alone on the
      sand, and you play them), **watch** them fight it on their own from the stands, or take **just the result**.
      When two of yours meet, you pick which one you play and the other fights you as they would anyone (a copy of
      them, so nothing that happens to it is theirs). The rest of the round is fought once every match of yours in
      it is decided. You can play only someone who is in your party here; one at the guild or the lair can be watched
      or have the match fought, not played. One who is gone, dead or away with a caravan when their match comes does not come out, and the
      match goes to the other.
    - **If any of yours wins, the purse is yours.** The trophy (the Victor's Wreath, the King's Champion Sword, the
      Laurel Crown) comes with the first win at each arena; after that, the purse. You are out only when none of
      yours is left in it.
  - *Wagers:* the house takes bets on every fight it puts on. Choose a stake (20c to 10000c), then back a side. The
    house pays 0.9 over the chance it gives, between 1.1× and 9×.
    - **Watching from the stands:** a bout you bet on is fought in front of you. You take a seat in the stands and
      the bout is played out on the arena floor in the battle view, both sides moved by the same AI as your foes,
      with the turn order, the log and your stake on screen. What you see is the result: your bet is settled on it.
      You can speed it up or skip to the end (the rest is fought out at once and everyone is put where the fight
      left them). A bout still going at the bell (80 rounds) goes to the judges, on what each side has left. Turn
      "Just the result" on to have bouts fought out unseen instead.
    - **The day's exhibition card:** four bouts between other fighters (single combat, pairs, a fighter against a
      beast, and three against three), one bet on each. The house sets its odds from its own trials of the two
      sides, fought by the engine. Each bout is fought once a day, when you bet on it or sit down to watch it
      without a bet; a bout you have watched cannot be bet on after.
    - **Backing yourself:** on the Champion tab, the day's card (when it is shown) and each of your tournament matches. You can put a stake
      on your own fight before you go out. The house's odds on you come from sizing you up (the same reckoning as the
      danger rating), so an easy fight pays little and a hopeless one pays well. The stake is paid when you win and
      kept when you lose, and it is for one fight only. Your stake on yourself is kept apart from your stake on
      others, so neither is placed by mistake.
    - **The tournament's other matches:** each match of the round none of yours is in has its own odds (three trials by
      the engine). A bet on it is settled when the round is fought. While you are in the tournament, the matches
      you have bet on are fought before yours and you watch them; you can also watch any other match before yours.
      A match you watched stands as the round's result.
    - **The house's trials run in the background (#356):** the trial bouts for the odds, and the round's other
      matches, are fought by background workers, so putting your names down no longer freezes the game. A match or
      bout says "the house is still setting its odds" until its trials come back (usually a second or two), and
      can be bet on after that. Where the browser cannot run workers, they are fought at once, as before.
    - **From the stands:** any day you can watch the tournament instead of fighting in it. Eight fighters, none of them you,
      fight round by round when you choose, and you can bet on every match. Each round is watched match by match
      in the battle view (or, with "Just the results", fought out unseen). Watching means you are not in it that
      day.
  - *The champion:* **once a day**. The first win pays a purse and a prize piece (the Champion's Torc, the Champion's
    Spurs, the Champion's Belt); rematches pay a fifth of it, more as the champion grows.
    - **The champion comes back stronger from every bout with you, won or lost** (this game's own). Each bout is one
      step, and the steps come six at a time in an order of the champion's own: two levels, two pieces of better gear,
      a martial art taken up and a week of drills (+2 to an attribute). Better gear goes round the champion's slots: a
      piece for a slot that had none (Hilde: iron boots, a troll-blood ring, a wolfskin cloak, a Ring of Might; Sir
      Roland: iron boots, a Ring of Protection, the Royal Tabard, a spellward amulet), then a better metal, a temper,
      a dwarven rune, and grades of affixes worked in at the anvil (Hilde: cruel, brutal and keen blades, vital and
      guarding armour; Sir Roland: true, keen and sundering, guarding and warded). The martial arts are their class's
      kind (Instant Slash, Weapon Mastery, Flow Acceleration, Sixfold Slash, Field and others). Go Gin wears no gear:
      the house rivets iron plates over his hide (+10% Defence), gives him a heavier club (+8% damage) and has a priest
      ward his plates (+10% magic defence), and he takes up War Cry, Cleave, Charge, Flow Acceleration, Whirlwind and
      more; his drills are +6% hit points. The Champion tab shows the champion's gear, arts and drills as they fight
      today and what the last five bouts made of them, and the journal says it after every bout.
  - **The crowd** (this game's own) watches every fight on the sand, yours and the bouts you watch, and answers it.
    How roused it is rises with heavy blows, criticals, a fighter cut down and above all a turned fight (the losing
    side landing something real); it gasps at a block or a parry, and it groans at three misses in a row, boos a
    long heal or anyone running, and sinks as a fight drags. It takes the part of whoever is losing. In the battle
    view the people in the stands jump up and cheer or throw up their arms, one of them shouts something you can
    read over their head ("Blood on the sand!", "Get up! Get up!"), the roar is heard, and the log says when the
    crowd is roaring or on its feet and whom it is behind. Win a fight of yours that was a show and coins are
    thrown onto the sand (up to half the purse) with fame on top (+1, or +3 if the arena was on its feet); lose
    one it loved and it applauds you off (+1 fame).
- **Rank and marks:** fame at each arena makes you Unknown, Novice, Contender, Veteran and then Crowd Favourite.
  Single combat, team matches, the gauntlet and the tournaments need Novice (the King's Tournament and the Emperor's
  Games need Contender); the champion needs Veteran. Wins also pay **arena marks**, which the quartermaster takes for
  potions and gear you cannot buy elsewhere (the Proving-ground Gladius, the Pit-fighter's Wraps, the Jousting Helm,
  the Royal Tabard, the Imperial Gladius, the Net-fighter's Trident and others). The record tab lists all three.
- Arena fights are sport: no loot, no quest or bounty kills, and a loss leaves you hurt, not dead (in a tournament
  the one who lost is carried off and you stay, for the rest of it). After every one of your fights on the sand, won
  or lost, you are set back down in front of the arena's master at the gate, facing them, ready for the next. Beating a champion the first time is talked about (rumours) and earns the city's goodwill.
- Your record from the old five-bout ladder at the Imperial Arena carries over as fame.
- Invented here: the Proving Ground and its people, the Royal Lists' yard and champion, the modes, marks, ranks,
  prizes and the schedules of the tournaments, and Go Gin's level and skills.

**Careers**
- **Noble path:** be knighted for valour or buy a title (Knight → Baron → Viscount → Count), receive fiefs, set taxes
  and watch your people's mood, answer the war levy (send men, pay scutage or go in person), and choose a side when
  E-Rantel is ceded to the Sorcerer King.
- **Trade:** a merchant licence, shops you own and stock (they sell while you are away, and you empty the till),
  wagons and hired guards for caravans between towns, with prices that move with supply, demand and the war.
- **Horses.** Hedda Lutz keeps a stable just outside E-Rantel's north gate, in a yard cut into the rise east of
  the Carne road, with her horses loose in the paddock beside it. She takes your own horse in part-exchange, buys it
  back at forty in the hundred, treats a wound (3s) and has a horse you left far away fetched back to the yard
  (2s 5c, or 1g 5s from another land). The stable is open while Hedda is up, 06:00–19:00 and 21:00–22:30 (the map lists every keeper's hours). A new horse waits in the yard: walk up to it and use it to climb on.
  - **Thirty kinds (#427, #480)**, each with a figure of its own and, beside its pace, something it does. Speeds are over
    running in open country (100% faster is twice as fast); the stable's cards say how each compares with the horse you have. The stables sell what their land breeds: ask Hedda, or whoever keeps the coach yard
    outside a city abroad (at Feo Jera, the gatewarden), where they stand tethered.

    | Horse | Sold at | Price | Faster by | What else |
    |---|---|---|---|---|
    | Hill pony | E-Rantel | 1g 2s | 45% | eats 2c a day |
    | Old cob | E-Rantel | 2g 5s | 60% | |
    | Pilgrim's mule | the Holy City, Elmsport | 4g | 50% | needs no fodder |
    | Draught horse | E-Rantel | 7g | 55% | carries 35 weight, wades chest-deep |
    | Riding palfrey | E-Rantel, Arwintar, Re-Estize, the Council City, Elmsport | 9g | 90% | |
    | Black hunter | E-Rantel | 18g | 100% | monsters notice you no further off than on foot |
    | White of Re-Estize | Re-Estize | 24g | 100% | 90% faster in a town's streets too |
    | Imperial post horse | Arwintar | 26g | 110% | the days on the long road nearly halved |
    | Golden palfrey | Elmsport | 27g | 100% | you and your party get HP back half again as fast |
    | Courser | E-Rantel | 28g | 130% | |
    | Council broadback | the Council City | 34g | 90% | carries a Magical Beast, which no other horse will, and 50 weight |
    | Barded charger | E-Rantel | 42g | 100% | never wounded, and robbers can't lead it away |
    | Bone horse | E-Rantel, once it is the Sorcerer King's | 50g | 120% | eats nothing, wounds last a day, the undead notice you late |
    | Runestone horse | Feo Jera | 90g | 95% | eats nothing, never wounded, carries 60 weight |
    | Drover's piebald | E-Rantel | 14g | 100% | walks after you by itself when you get down, and waits outside a door |
    | Pit pony | Feo Jera | 32g | 110% | smells any unopened chest in the wild within 60 paces and marks it on the minimap (a gold square); carries 20 weight |
    | Steppe racer | E-Rantel | 48g | 220% | eats 12c a day |
    | Azerlisia ramhorn | Feo Jera | 65g | 180% | jumps three blocks high, takes a two-block ledge in its stride, no fall hurts you |
    | King's Cup racer | Re-Estize | 95g | 300% | starts at 140% and works up to it over nine seconds of galloping; stop and it starts again |
    | Nightmare | E-Rantel | 1p 60g | 230% | 340% at night (20:30 to 05:30) |
    | Water horse | the Council City | 1p 80g | 240% | gallops on top of water |
    | Sun steed | the Holy City | 2p | 280% | the undead never come at you while you ride it; 200% at night |
    | Thunderhoof | the Council City | 2p 40g | 260% | a fight met from its back starts with your whole side Hasted for 2 turns; carries a Magical Beast and 40 weight |
    | Mist mare | Re-Estize | 2p 60g | 290% | monsters notice you from less than half as far off as on foot |
    | Storm courser | E-Rantel | 3p | 320% | 400% in rain |
    | Sleipnir | Arwintar | 4p | 360% | eight legs; wounds last a day, wades deeper, the long road is much shorter |
    | Unicorn | Elmsport | 4p 50g | 300% | you and your party get HP back three times as fast, and an hour beside it closes any injury |
    | Runeforged charger | Feo Jera | 6p | 330% | never eats, never wounded or stolen, carries 80 weight; the quickest of all on the long road |
    | Winged horse | Arwintar | 7p 50g | 340% | jump in the air and it beats its wings, three times before it must land; hold jump to glide; no fall hurts you |
    | Falling Star | E-Rantel | 15p | 450% | the fastest there is; its whole pace counts on the long road; eats nothing |

    The Sleipnir, an eight-legged horse, is of the story; every other breed here is this game's own.
  - **You name it.** Buying a horse opens a box with its picture and a name already in it: type your own, or let it
    think of another. Any stable gives it a new name later.
  - **It comes with you to every other land:** the foreign cities, the long road, the north of the Holy Kingdom, your
    own land, Thistlewick and Reiner's farm. Set out in the saddle and you arrive in the saddle; leave with it tied up within 40 paces
    of you and it is tied up beside you there; go by wagon or coach and it is tied on behind. One left further off stays
    where it is, in whatever land that is, and any stable can have it fetched. In the saddle the days on the long road
    are fewer (the travel screen says how many). Only the Tomb, Feo Berkana, the Wonder Garden and the inside of a
    house are no place for one.
  You ride it at those speeds in open country and keep to a canter (40% faster than running) in a town's streets,
  sitting in the saddle with the reins in your hands while it trots or gallops under you. You get down when you press E (the same key that got you up; the prompt
  button on a phone), or Z (the footprints button), go through a door, ride into water too deep to wade or climb onto your wagon (getting down
  leaves you at your own running pace; Z again to walk quietly), and it stands tied up where you got down, a step to your side, on a spot where the whole horse fits (clear of signposts, fences and walls, so climbing back on never puts you inside one). If something carries you away without
  it (a beating, a cell), it waits at the last place you rode it. A
  brown diamond on the mini-map and the map shows where. Fodder is 4c a day, paid at dawn; a horse you can't feed
  slows a little more each day until it is fed. It stands by in a fight: monsters and beasts sometimes wound it
  (lame, at a walk, for three days, or until Hedda sees to it), and robbers who beat you lead it away. Riders are
  big and loud, so monsters notice them from a quarter further off. Battles are fought on foot; you are back in
  the saddle when one ends.
- **The Borderland Post.** A coach runs along the road from E-Rantel's north gate to Hollin Hamlet, calling at the
  Roadside Waystation and Carne Village. It leaves each end of the line every two hours from 7 am to 5 pm and
  takes about 26 minutes end to end. Each stop is a signpost with a lantern and a bench by the road, and through
  the day a coach stands waiting on the road beside it, its team in harness and the driver on the bench: from half
  an hour before the first call there until half an hour after the last (about 06:30 to 18:00). After that the
  coaches are put up for the night and the stops stand empty. So the coach that sets you down is still there when
  you want to go on or go back. Walk up to it (anywhere along it: the wagon or its team) and use it, read the
  signpost, or ask Hedda, for the timetable and a seat; you can't walk through it. Fares are by distance and per
  head (6c to the Waystation, 1s 2c to Carne, 1s 9c to Hollin). You wait for the next departure, then the game
  clock runs through the ride and sets you down behind the coach at your stop. Your horse comes along tied behind
  the coach if you rode it to the stop or it is tied up within 40 paces of it (the stable yard below E-Rantel's
  stop is), and the driver's boy hands you its reins where you get off; one left further off stays where it is,
  and the coach's booking screen says which. Between 3% and 5% of trips, depending on distance, robbers block the
  road. The coach pulls up beside you, as cover, your horse tied at its tail. Either fight them beside the coach's
  guard, or keep your head down. If you keep your head down, the guard fights them alone, out of your sight, and
  the battle engine plays that fight out turn by turn with the same rules and tactics as any battle (only you do
  not watch it): if he wins, the coach rolls on; if he falls, the robbers take a quarter of your purse, and
  perhaps the horse behind. If they beat you in the fight, they lead the horse off.
  - **Branch coaches, further as you explore.** The Post also runs branch coaches every three hours (8 am to 5
    pm, from each end) out along the trails: from E-Rantel to the Proving Ground (through the city and out by the
    West Gate), to the Sunken Crypt at the end of the Katze track (out by the South Gate), and up the Hillside
    trail to the mouth of the cave in the Eastern Hills; from Carne to the Old Iron Mine and to the Azerlisia
    Foothills; from Hollin to the Great Lake by Green Claw. Each end has its own signpost and bench, and a coach
    stands waiting there through the day as at the Post's own stops. A new game can book only the Post's own line:
    a branch stop is served once you have been to the place yourself (walked, ridden or teleported there) or stood
    at its signpost. The booking screen lists the stops you know, and says how many more there are. Where no one
    coach runs all the way, the screen plans the quickest journey and you change coaches where the lines meet (Hollin to
    the Proving Ground changes at E-Rantel; the mine to the crypt changes at Carne and then at E-Rantel). You pay all the fares at
    once, and your horse is led from one coach's tail to the next. Robbers are likelier on the wilder trails (the
    Katze track twice the Carne road's rate, the hills and the foothills half as much again), never inside
    E-Rantel's walls, and never on the short run outside the West Gate. Caves now count as places you have been
    when you stand near their mouths, so Teleportation can take you back to the Old Iron Mine and the Hillside Cave too.
- **Ride with your caravan, on every road.** To any town on the map and to every land beyond it, the
  trade screen offers "Ride with it" beside "Send the wagon", with its robbery risk (lower, since you and your
  companions count among its defenders). The wagon is then a real cart on the road: a covered wagon with spoked
  wheels that turn as it rolls, cargo you can see through the back, a driver and two horses, and your hired guards
  walking beside it. It keeps to the road at a horse's walking pace and stops to wait whenever you are more than 30
  paces off. Walk beside it, or press E to climb up and sit by the driver (jump or E to climb down). If robbers were
  rolled for the trip they step out onto the road ahead and the driver reins in; your guards fight beside you, the
  wagon stands on the battle field as cover, and the danger rating counts them. Win and it rolls on. Flee and they
  loot about a third of the goods (more if no guard is left standing); lose and they take three quarters. Walk
  off and leave it with them (more than 45 paces) and its guards fight them without you, blow by blow in the world,
  as a lone wagon's do (below): beat them and it rolls on when you come back; cut down, and the robbers take six
  goods in ten. With no guards they help themselves to half. A guard killed is gone for the rest of the trip. At the far end
  you sell in person, for a tenth more than a wagon gets alone, and are paid on the spot; then ride back with it,
  send it home on its own, or keep it there. "Send it on without you" on the trade screen lets it go on alone from
  wherever it stands. One wagon at a time can be ridden with, and it is still there after a save.
  The roads: a wagon crosses E-Rantel by its main streets (North Gate to the central square and out by the West,
  East or South Gate), a cart track runs from Hollin up the forest's edge to Green Claw's landing, and a trail
  climbs off the mine trail into the Azerlisia foothills. Bound for a land beyond the map, the wagon rolls to the
  stop where its road leaves the borderlands (West Road for Re-Estize, East Road for Arwintar and the Council
  State, South Road for the Holy City, the foothills for Feo Jera) and asks: ride on, send it on without you,
  or turn back home with the goods unsold (the buying money comes back). The road to the edge is as safe as any
  road here. Ride on, and you and the wagon are on the long road itself (below), its own map: the wagon drives it
  end to end at a horse's walk with its guards beside it, waiting for you as on the borderlands, and you can walk
  beside it or sit up by the driver. The clock follows your paces as when you walk it, so the whole road is the
  trip's days. The long road carries the land's own danger: whoever waits on it (robbers on the West Road, the dead
  of the Katze Plains, monsters in the eastern hills, quagoa on the mountain trail) steps out in front of the wagon
  somewhere between a quarter and four fifths of the way, and the driver reins in; your guards fight beside you
  with the wagon as cover, and if you run or lose they loot it. The journey ends when the wagon reaches the far end
  (going on ahead of it gets you nowhere, and it cannot turn round on the road). You sell in person where you
  arrive and are paid at once, and the wagon waits: in Re-Estize and Arwintar it stands on the coach road outside
  the gate with its guards (E on it to send it home alone instead), elsewhere outside the town. "With your wagon"
  is then a way home on the Journey home screen, beside the coach and walking: no fare, its own stores, and the
  same long road home with it, whoever waits on it rolled again (a little less likely). At the borderlands' end
  you come back onto the map beside it, and it rolls on to the town it set out from.
- **Walk the long road beyond the map.** On foot, the travel screen offers "Walk the road" beside "Let the days
  pass" for every land beyond the borderlands, and the Journey home screen offers "Walk the road home". The road is
  a map of its own, 448 paces from the edge of the borderlands to the gate of the land you are bound for, and the
  clock follows your paces: the whole of it, end to end, is the journey's days (on the nine-day mountain trail a
  pace is about half an hour). Each day's end has a camp by the road, a ring of stones round a campfire with benches,
  and milestones count the way. Where the road crosses a border two towers stand either side of an arch, each
  land's banner hung on the face toward it; the Theocracy's border is marked in white marble, with pillars and a
  statue. Along the way are a river with a stone bridge on the West Road, wheat fields with fences, a wayside
  shrine to the Four Great Gods (to the Six on the road to the Holy City) and a ruined watchtower, and the
  mountain trail climbs into snow. Whoever waits on the road (the same roll as for days passing) stands on it,
  somewhere between a quarter and four fifths of the way: fight them, or leave the road and try to get past
  unseen. You can save on the road and load there. At the far end you walk on into the city; at the near end you
  are back where you left the borderlands. Walking home, you start at the far end. Walking, the coach and riding
  with your own wagon all cross the road itself.
- **The coach drives the long road.** "Coach and escort" on the travel screen (and on the Journey home screen) no
  longer lets the days pass: you set out on the bench of a merchant company's coach, on the long road's own map,
  with two of its guards walking beside it. It goes at a trot (3.2 paces a second, against a loaded wagon's 2.4),
  and as on foot each pace it makes is so many minutes of the journey, which is four fifths of a walker's days.
  Jump or press E to climb down and walk beside it; it stops to wait if you fall 30 paces behind, and E climbs back
  up. It does not turn round on the road. Whoever waits on the road (the same roll as before, the guards making it
  less likely) steps out ahead of it and the driver reins in: you are set down, and the coach's guards fight beside
  you with the coach standing on the field as cover. Beat them and it rolls on. Run from the fight and they break
  open the strongbox on the roof and go, and the coach waits for you further on. Lose, or walk off and leave the
  guards to it (45 paces) and see them beaten, or leave it with no guards left, and the driver whips the team on
  without you: you walk the rest of the road. A guard killed is gone for the rest of the way. At the far end it
  sets you down outside the land's gate; coming home, at the edge of the borderlands where you set out. You can
  save on the coach and load there. (The coach company, its guards and all of this are the game's own.)
- **Wagons you send alone are on the road.** A wagon sent without you keeps a timetable worked out from its trip.
  It sets out at once at a horse's walking pace (2.4 paces a second at the usual clock), stands at the far town
  until the day its goods are sold, and sets out for home so as to pull in on the day it pays you. Bound for a land
  beyond the map, it rolls to the edge of the borderlands, and the long road there takes the rest of the days,
  out and back, but for a stay in the land itself: a fifth of that time, up to half a day each side of the day
  its goods are sold. You see it where the timetable puts it: on the roads of the borderlands, on the long road
  when you walk that road yourself, and during its stay in a city you can walk, on the coach road outside the gate
  across from where a wagon you rode with would stand ("standing in Arwintar, selling its goods", then "in
  Arwintar, ready to set out for home"). A wagon at home with nothing to do stands at the end of the road into its
  town, driver on the bench, in a line with your other wagons there. It has its driver and team, the guards you hired walking beside it and the
  companions you sent as its escort walking behind. It is marked on the mini-map, waits in a line with your other
  wagons at a town, and the Career screen says where it is now ("on the road to Carne Village, 56% of the way",
  "standing at Carne Village, selling its goods", "on the long road to Arwintar"). Whoever waits for it is rolled
  as it sets out, with the same odds as before, at a point on the dangerous stretch: the long road for a land
  beyond the map, the road itself here. If you are within about 90 paces when it gets there, they step out in
  front of it and its guards and escorts stand to fight. Robbers come on the borderlands; on the long roads it is
  that land's own danger (the dead of the Katze Plains, quagoa on the mountain trail and so on). Walk in, and the
  guards and escorts fight beside you, with the wagon as cover: win and it rolls on; run or lose, and they loot
  it as they would a wagon you ride with. Keep out of it, and after a few seconds' stand-off they fight it out in
  front of you, in real time and in the world, with no battle screen: each one runs at the nearest foe and swings
  (an archer keeps back and shoots), blows land or miss and take what they would in a battle (the same accuracy,
  evasion, weapon damage, armour and criticals), the damage rises off whoever was hit, a small bar over each head
  shows what is left of them (green for yours, red for theirs), and whoever runs out falls and lies in the road. It
  ends when the robbers are all down, or when two thirds of them are down and they are outnumbered and the rest
  run; or when nobody is left standing for the wagon, and they loot it (six goods in ten; three in four if nobody
  was with it at all; beasts and the dead spoil and scatter them instead) and make off. A guard who falls is dead;
  a companion who falls is cut down, left on 1 hit point and injured. Step in at any point (go near enough that the
  robbers notice you and they turn on you) and it becomes your battle, with everyone exactly as wounded as they
  are and the fallen gone from it. Walk out of sight before it ends and the rest is played out at once where they
  stand, with the same numbers. Nobody near when it happens, and the battle engine fights it out there and then,
  unseen: the guards and escorts against the robbers (a band of bandits sized by the guards and escorts, with an
  archer, and a captain once they are level 10 or more; the road's own beasts or dead on a foreign road), each
  side choosing its moves as in any battle. The guards who die are gone, the escorts who fall come home on 1 hit
  point and injured, and if the robbers win they take a third of the goods, or three quarters if nobody was left
  standing (beasts and the dead scatter rather than carry off, so less is lost to them); a wagon sent with nobody
  at all has nobody to fight for it, and loses three quarters. A wagon held up is due that much later. A guard killed in a fight is gone for the rest of the trip. Trips
  sent from an older save keep the old roll on arrival. How fast they swing (about every two and a half seconds
  for most) and when robbers break are this game's own.
  What is the books' on these roads: the faith in the Four Great Gods (the Kingdom has a
  [Temple of the Four Great Gods](https://overlordmaruyama.fandom.com/wiki/Priest)) and the Theocracy's Six, the
  realms' banners as used elsewhere in the game, and the Katze Plains lying between the Kingdom and the Empire
  (the [Massacre at Katze Plains](https://overlordmaruyama.fandom.com/wiki/Massacre_at_Katze_Plains) was fought there).
  Everything on the roads themselves is invented: the camps, milestones, bridges, shrines, ruins and the border
  arches.
- **Green Claw stands on the water.** The lizardmen's village had been built into the hillside above the lake,
  its stilt platforms and campfire buried under the bank. It now stands on its stilts over the lake shallows west
  of the old spot, with the plank walkway to the shore it was always meant to have.
- **The five tribes of the Great Lake.** Green Claw is no longer alone on the lake. Four more villages stand on
  stilts over the water, each with a plank causeway to its own shore:
  - **Small Fang** on the south shore: chief **Sukyu Juju**, fish pens staked out in the shallows beside it.
  - **Razor Tail** on the west shore: chief **Kyuku Zuzu**, a totem of logs and bones on the middle deck.
  - **Red Eye** to the north-west: its acting chief, the albino druid **Crusch Lulu** (white scales, red eyes), and a
    shrine with an altar and lanterns.
  - **Dragon Tusk** under the northern hills: chief **Zenberu Gugu**, who fights bare-handed with his oversized right
    arm, behind a ring of stakes standing in the water, hung with bones.
  - Each has its own people, who sleep in its huts, work at its shore and gather round its fire, and things of their
    own to say. When Cocytus beats the lizardmen's champions, Sukyu Juju dies with Shasryu, as in the story. Zenberu
    Gugu falls too and is raised again.
  - **From the story:** the five tribes, their chiefs' names, Crusch's white scales and her role as a druid and
    acting chief, Zenberu's great arm, the Small Fang's chief dying against Cocytus, and Zenberu alive afterwards
    (the story has him in later volumes). **This game's own:** where each village stands, its layout and what marks
    it out, the villagers and their names and sayings, the chiefs' levels, and Zenberu being raised right after the
    battle.
- **Zaryusu's single combat with Zenberu** (sim/director.js zaryusu_duel, game/lakeduel.js; tests/lakeduel.test.mjs).
  On day 31 at 3 pm, two days before the first army comes, Zaryusu Shasha walks out along the Dragon Tusk's
  causeway, with Crusch Lulu if she is free, to ask the tribe into the alliance against the dead. You are asked
  about it if it concerns you (you are of the lake, you stand well with the lizardmen, you have met Zaryusu, or one of
  the tribes is with you) or if you are within 60 blocks of the Dragon Tusk. On its deck Zenberu stands in a ring of
  five of his warriors and tells Zaryusu the Dragon Tusk follow nobody they have not fought. Then:
  - **Watch the fight.** It is fought out on the battle screen where the two of them stand, Zaryusu with Frost
    Pain's cold on every blow (+6 cold, and a chance to slow), Icy Burst and Regenerate, against Zenberu's fists.
    Zaryusu is the weaker of the two (level 14 against 18) and wins about three times in five.
  - **Keep back on the causeway.** It goes as the story has it, and you see it acted out on the deck: Zenberu goes
    down on one knee, yields, and gets up laughing.

  If Zaryusu wins, the Dragon Tusk join the alliance. If he loses, Zenberu hauls him up, the two of them walk back
  out along the causeway, and the Dragon Tusk keep to their own marsh: two days later they fight the first army
  alone, and the chronicle says so. If Zaryusu is dead or out with you, nobody comes to ask them, and they stay apart.
  - **An emptied lake** (this game's own). If three in four of the lake's lizardmen (the five tribes) are dead, or
    gone with you, to your guild or to your lair, before the story reaches them, there is nobody to make an alliance
    with: the duel at the Dragon Tusk does not happen, the first army marches in and finds the villages empty, and
    turns back. When Cocytus comes to take the lake, he finds an empty marsh, and the Great Tomb wants to know who
    got there first. If you killed lizardmen of the lake with your own hands, the Tomb's heat on you rises
    (by 30 of 100). The chronicle and the rumours say the villages are empty.
  - **Canon** (the novels' volume 4; *Overlord II* episodes 4 and 5): Zaryusu goes to the Dragon Tusk with Crusch to
    bring them into the alliance; Zenberu will have it only if Zaryusu beats him one on one; Zaryusu, the weaker,
    wins with Frost Pain's cold, Zenberu yields and becomes his friend, and the Dragon Tusk join
    ([anibase: Zenberu](https://anibase.net/en/character/ly08b/Zenberu-Gugu),
    [anibase: Zaryusu](https://anibase.net/en/character/4kL9X/Zaryusu-Shasha),
    [Overlord Wiki: Overlord II Episode 04](https://overlordmaruyama.fandom.com/wiki/Overlord_II_Episode_04),
    [Episode 05](https://overlordmaruyama.fandom.com/wiki/Overlord_II_Episode_05)).
  - **This game's:** the day and hour, the five warriors, every line, Zaryusu's numbers, that you can watch it as a
    real fight either of them can win, and what comes of his losing it.
- **Every lake hut can be walked into.** Green Claw's walkways ran straight at each hut's middle and missed its door,
  which opened over open water, too high to climb out onto. Each walkway now leads to the door. The banner the
  Sorcerer King's people put up after the lizardmen submit, and each village's other features, stand clear of the
  walkways. The walkability test now checks every hut, the middle and the shore of all five villages.
- **Your shops stand in the world.** The stall on E-Rantel's market square, the shopfront east of it, the corner of
  the Carne store and the stall in the waystation yard each have a sign while they are to let or for sale (read it to
  learn who to ask). Once they are yours they are fitted out: counters, a striped awning on the stalls, and the
  goods you stock on show by kind (weapons on racks, armour on stands, potions on shelves, food in barrels, herbs in
  sacks, ore in crates, books in a bookcase), more of them the more you stock, and bare shelves when you sell out.
  Use the counter to open that shop's card in the Career menu.
- **Whoever minds your shop stands behind its counter** (this game's own). Choose who minds it on the shop's card in
  the Career menu. Whoever you pick stands behind the counter from 7:30 am to 7:00 pm, facing the customers:
  - **A hired clerk** (15c a day) is a townsman or -woman with a name and a face of their own, the same person every
    day.
  - **A merchant you made** appears as themselves. They are not at the shop while they ride with you or are away with
    one of your wagons.

  Talk to whoever is there, or use the counter, to open the shop's card. Your shop is marked $ on the mini-map and
  the map, at its counter. The map's list gives who minds it and their hours, or warns that nobody minds it and so
  nothing sells. The clerk shows on the mini-map as a person.
- **War service:** enlist with the Royal Army, or sign a mercenary contract with the Empire before the Katze Plains
  war; report for duty, take orders and fight the battles you are sent to. Rank and pay grow with merit; stop
  reporting for two weeks and you are a deserter.
- **The war on the Katze Plains.** From the muster (day 150) the two armies camp on the plains: the Kingdom's tents
  to the west, the Empire's palisade to the east. When your orders come, the mini-map marks your own army's camp
  until you have reported there. Each camp has a command pavilion with a **battle-orders board**, which is marked
  on the map while orders are open. Read it to see the battles posted for your army:
  - The Royal Army (soldiers who have reported, and nobles who came with their men): a skirmish at the pickets
    (from day 1 of the muster), holding the stakes (day 3), and a night raid on an Imperial post (day 6).
  - The Empire (mercenaries under contract): clearing the Kingdom's outriders (day 1), breaking a noble's levy of
    farmers (day 3, which costs karma), and holding the Imperial left against a sortie of the Royal Guard (day 6).

  Each order shows its goal, when the company marches, how many fight on each side and how many more are coming,
  the pay, and a danger rating. You fight one battle a day, and each battle once. Marching waits until the
  company forms up (a night raid marches after dark), then the battle is fought on its own stretch of the plains.
  The grid is 25 × 19 cells, with two lines of 10 to 25 soldiers facing each other: banners behind, archers and
  casters in the back rank, and you and your companions in the middle of your own front rank.
  - **Morale.** Each side has a morale bar at the top of the battle screen. Every soldier of the line who falls
    lowers it, and a fallen banner lowers it a lot. Below 40 the line wavers. At 0 it breaks: everyone left on that
    side runs for their own edge of the field and leaves it, and the men still coming up behind them turn back.
  - **Winning.** You win when the enemy line breaks or every one of them is down. The other ways depend on the
    order: in a "hold" battle you win by lasting a set number of rounds (the goal at the top counts them down). In the night
    raid you win by cutting down their commander, and the whole post breaks the moment he falls.
  - **Reinforcements** arrive at set times, with a banner and a line in the log. The AI goes for banners and
    commanders.
  - **What you get.** A win pays merit, coin and standing with your army's faction, more for each enemy killed.
    Fleeing costs merit. Going down on the field is not death: you wake in camp badly hurt. Only what your party
    kills is yours to loot. The army's kills give your party about a third of their experience.
  - **After the battle** the company marches back to camp, and the battle goes into the chronicle.
- **The rout at Katze (day 160).** If you are on the plains as a soldier of the Royal Army who reported at the camp
  when the Sorcerer King's spell falls, one of your choices is to rally the men around you and lead them out. That is a battle you cannot win, only get out
  of. The men are strewn over the field, and the black shapes come out of the dust from the east, more of them as
  it goes on. A man with nobody to follow runs blind and slowly, the wrong way at times, and some throw themselves
  down among the dead. A man you come within two cells of falls in behind you and runs at your pace. Your edge of
  the field (west) is lit in gold, and the battle ends when you step off it, so anyone you have not got out by
  then stays behind. Running straight for it saves only the few already near the edge; staying to gather them up
  saves more, and can get you killed. The men you bring out earn merit, standing with the Crown and karma. If you
  are a Sergeant or better, hold no title yet and bring out six or more, the Crown, desperate for heroes, knights you.

**The Great Tomb of Nazarick**
- Ask the maid who warns you off (Lupusregina) for an audience. A few days later she opens a Gate for you, and you
  walk through into the Tomb. You can also attack her: a real fight against her, level 59.
- **Inside the Tomb you walk.** It is a real place built of blocks, with its own map, not a menu:
  - **The Hall of Statues (Tenth Floor):** white marble and gold, a red carpet, statues in alcoves down both walls,
    two Death Knights and two Elder Liches standing in theirs and turning their heads to follow you. Lupusregina
    walks ahead and waits for you if you fall behind.
  - **The Throne Room:** the 41 banners of the Supreme Beings, pillars, chandeliers, steps up to a dais and the
    crystal throne. Ainz sits on it, Albedo stands beside it, and the Guardians (Cocytus, Demiurge, Aura, Mare,
    Shalltear, Victim floating a little above the floor, and Pandora's Actor) stand at the foot of the dais.
    - **The first time you step through its doors, a cutscene plays** (between black bars, with music of its
      own): the doors and the length of the hall; the camera rising up the forty-one banners; a crane shot
      round you as you walk the carpet; each line of Guardians from the foot of the steps; Albedo ordering you
      to kneel; the Guardians going down on one knee as one while you alone stand; then Ainz rises from the
      throne and spreads his arms. A dark aura rolls out across the floor in violet rings, a pillar of it
      climbs round him, his eyes flare red, the camera shakes and the hall goes dark. He welcomes you to the
      Great Tomb of Nazarick, bids the Guardians raise their heads and sits back down. Space, Enter or a tap
      on the words moves on a shot; Esc or the Skip button ends it, with everything it does done. It plays
      once (not for saves that have had an audience already). If you were caught and brought up from the Ice
      Prison, Albedo calls you a thief, and Ainz says you wanted so very much to see the place. Guardians the
      Tomb has lost are not there, and the words do not name them. The audience follows straight after, without
      describing the hall again.
    - Walk up the carpet and the audience starts: serve the Tomb, trade with
    it, refuse, or defy it. That answer is a dialogue choice. Before and after it you can speak to each Guardian,
    to Ainz, to the knights and the liches, and each has their own lines. Defy him and Demiurge stops pretending:
    he stands there for the rest of the audience in his true form, a frog-headed demon with leathery wings. Try to climb the dais and Albedo stops
    you. When it is over a Gate opens on the carpet; walk into it to leave.
  - **The Ice Prison and the Glacier (Fifth Floor):** a row of five ice cells with iron bars, bones in some of them,
    and outside them a yard with the Neuronist's chair, tables and a rack, lanterns on ice posts, and a snowfield
    ringed by ice cliffs, where Cocytus stands. An arch of dark stone and gold at the east end leads up.
  - **The Underground Lake (Fourth Floor):** while Lupusregina is leading you across the Glacier, a second arch at
    its north end stands open. Step into its dark and you come out in a cavern of rock under a roof lost in the dark,
    at the end of a long black lake with lanterns on posts along its shore. Gargantua stands in the water. Look at
    him from the shore; he does not think, and has nothing to say. Fall in and you can swim, and pull yourself out
    onto the shore. The arch behind you takes you back to the Glacier, where Lupusregina is waiting, and you go on up
    as before.
  - You cannot save inside the Tomb (the last save is from before you went in), and the only field magic that works
    is light.
  - **Your party comes in with you**, on every floor and whatever brought you there (a guest, sent for, taken, with the
    workers, or by force). They keep behind you, follow the way you came round corners and over the lava's bridge, and
    are put down beside you if they lose you or when you take a Gate or an arch. They hold back from lava. You walk to
    the throne alone, and they are with you again once the audience begins. Tell someone to wait here and they do; when
    you leave the Tomb they come out too. Hired hands and teams out on a job with you still wait outside.
- **The Ninth Floor, as a guest.** Ask Lupusregina in Carne Village "Could I see inside the Tomb?" and she opens a
  Gate for you, if all of these hold:
  - you serve the Tomb as an Agent or higher, or wear a Ring of Ainz Ooal Gown;
  - it is between 8 in the morning and 8 at night;
  - you have not been in already today, and are not barred (below).

  The Ring's bearer is held to neither the hours nor the once a day, only to a ban.

  You come out at the Pleiades' station at the north end of the floor. Walk back into the Gate to leave, and you
  come out where you stood.
  - **Or walk in by the front door.** The black doors of the mausoleum at the heart of the Tomb's grounds (on the
    grassland, the steps on its south side) can be tried by anyone: **Try: the doors of the mausoleum**. To anyone
    who is not a guest of the Tomb (by the same rules as above) they are a wall of stone, and say why. To a guest
    they open on a broad stair down:
    - a Trusted Agent or higher (or the Ring's bearer) comes out at the foot of the stair on the First Floor, and
      can walk the catacombs from there (*The rest of the Tomb, as a guest*);
    - an Agent is met at the foot of the stair by a maid of the Tomb, who opens a Gate to the Ninth Floor, since
      the catacombs are not open to an Agent.
    - The arch at the foot of the stair takes you back up and out onto the mausoleum's steps.
  - **What is built:**
    - the Pleiades' station;
    - the long gallery of the guild members' rooms, with 24 of the 41 doors, all shut (see *The Forty-One:
      talked about, never met*);
    - the door to Ainz's own room at the gallery's end;
    - the dining hall, the kitchen, the bar, the spa, and the maids' hall with its beds and Pestonya's desk.
  - **Who lives there:** 14 people, each a figure of their own:
    - Sebas Tian;
    - four of the Pleiades: Yuri Alpha, CZ2128 Delta, Solution Epsilon and Entoma Vasilissa Zeta;
    - Pestonya, the Head Chef and the Sous Chef;
    - four General Maids by name: Cixous, Foire, Increment and Lumière (earlier versions of this game misspelled
      Increment as "Increa");
    - Tuare;
    - Eclair, carried in the arms of a manservant.
  - **Each keeps a day of their own**, hour by hour, and walks from one duty to the next:
    - the Pleiades take turns on watch at the station from 8 to 8;
    - Pestonya keeps her desk and walks the floor;
    - the Head Chef cooks;
    - the Sous Chef helps in the kitchen in the morning and keeps the bar later in the day;
    - the maids clean the gallery and the spa, set the dining hall, and sleep in their beds in the maids' hall;
    - Eclair goes about inspecting.
  - **They meet**, and each walks there from wherever they were:
    - the morning briefing at the station (6 to 7);
    - the maids' rota with Pestonya and Sebas (7 to 8);
    - Sebas going over the meals with the Head Chef (12 to 13);
    - lunch and supper together in the dining hall (12 to 13 and 19 to 20);
    - from day 59, Tuare's lessons with Yuri (14 to 15).
  - **They notice each other.** When two pass in the halls, the lower in rank bows to the higher. Eclair tells
    maids at work that they missed a spot.
  - **The maid of the day.** Each day one of the four named maids keeps Ainz's door from 8 to 8, in turn, and
    she will not let you in.
    - Wearing the ring, you get a polite refusal instead.
    - Push past her, and you are thrown out of the Tomb, lose 15 favour, and are barred for a week.
  - **Speak to anyone.** Each has their own lines: the first time, after that, if you wear the ring, and for some,
    if you are human.
    - They tell you what they are doing and what the rest of their day holds.
    - They give their record: what the story establishes about them, and what it does not.
    - A servant of the Tomb gains 2 favour the first time they speak to each of them.
    - Pestonya, the Head Chef and the Sous Chef grant their favours in person (see *The Tomb's people*).
    - The Sous Chef sells a drink at the bar for 20 copper, which fills your party's SP.
    - Sebas shows you round six places on the floor when he is free.
    - Tuare tells you how she came here.
  - **The east wing,** down a corridor of marble from the middle of the gallery to an arcade with five rooms off it,
    each kept by a maid of the household (an unnamed one: the story's 41 General Maids are not all drawn):
    - **the General Store:** healing and mana potions, antidotes, stamina draughts, holy water, smoke pellets,
      food, a lantern and a bedroll;
    - **the Clothier:** clothes, robes, a magician's robe, vestments, a gi, a cloak, boots, gloves, a hood, a
      wizard's hat, a spider-silk shirt and silk finery;
      - both at ordinary prices for an Agent, and a tenth less for a Trusted Agent or higher, or the Ring's bearer;
    - **the Beauty Parlor:** a barber's chair like the cities' (*Barbers and tailors*): hair cut and dyed, beards,
      ear rings, from 7 in the morning to half past 6 in the evening;
    - **Photo Studio Tabula:** choose who sits (you or anyone with you), choose a backdrop (ivory, plum, ink, gold,
      snow), turn the figure to the side you like, and have the picture taken for 2 gold. It is saved to your
      device as a PNG;
    - **the Guest Room:** a bed under a canopy. A Trusted Agent or higher, or the Ring's bearer, may stay the night
      from 8 in the evening: you sleep until 8 in the morning, everyone in your party wakes whole (HP, MP and SP),
      and the floor's people are about their morning when you come out. At 10 at night, when the floor closes,
      such a guest is offered the room instead of only the way out.
  - **A bench** at the station lets you wait an hour at a time and watch the floor change.
  - **At 10 at night** the floor closes to guests and you are shown out (or, if you may, offered the Guest Room).
  - **How closely they are run:**
    - within 48 blocks of you, people walk every step, around the furniture;
    - further away they arrive at once;
    - while you are not on the floor, where each one is comes from their schedule. Lupusregina's page on each of
      them says where they are right now.
  - **Away by this game's timeline:** Sebas and Solution are out on the roads on days 10 and 11 and in the Royal
    Capital from day 12 to day 58, and away on other days their orders send them (see *The Guardians' orders*); Entoma is
    there on day 58, the night of the riot, and Tuare is on the floor from day 59.
  - **What is this game's own:**
    - **The figures.** They are not the official artwork. Each is built from what the story establishes about the
      person (race, sex, features, role, what they carry). Their clothes are in a household livery made up for this
      game: plum, gold, ivory and ink.
    - **What the story does not establish, and the figure does not guess:**
      - Pestonya's race (her dog's head is from the story);
      - the Head Chef's race, sex and look, so the Head Chef is drawn in a white hood that hides the face;
      - the Sous Chef's sex (the Sous Chef being a myconid is from the story);
      - Eclair's race (that he is a penguin is from the story).
    - **The floor's life:** the rooms' layout, the schedules, the meetings, the bows, the bench, the closing hour,
      the guest visits, the drink, the tour and every line.
    - **The maid of the day:** the story has 41 General Maids, but only these four take the door here, in turn.
    - **The east wing:** that the Ninth Floor has a Beauty Parlor, Photo Studio Tabula and a Guest Room is from the
      fan wiki's list of its facilities ([Amphitheater](https://overlordmaruyama.fandom.com/wiki/Amphitheater),
      [Photo Studio Tabula](https://overlordmaruyama.fandom.com/wiki/Photo_Studio_Tabula),
      [Guest Room](https://overlordmaruyama.fandom.com/wiki/Guest_Room); the Guest Room's page is from the mobile
      game). The General Store and the Clothier are this game's own. Where the rooms are, how they look, who keeps
      them, what is sold and for how much, the photograph and the night's rest are all this game's.
    - **The mausoleum's doors:** that the way into the Tomb is a mausoleum at the centre of its surface grounds is
      from the story's reference pages ([Great Tomb of Nazarick](https://overlordmaruyama.fandom.com/wiki/Great_Tomb_of_Nazarick)).
      That a guest may walk in by it, the maid at the foot of the stair and the rules for who may are this game's.
    - **The away dates** follow this game's timeline, not exact dates from the story.
- **The Sixth Floor, as a guest.** On the Ninth Floor, ask whichever of the Pleiades has the watch at the station
  "Could I see the Sixth Floor?". She opens a Gate down for a Trusted Agent or higher, or for one who wears the Ring
  of Ainz Ooal Gown; anyone else is told the rank they need. You come out on the Amphitheatre's sand. The Gate there
  takes you back up to the Ninth Floor (whose people are back at their days when you return) or out of the Tomb.
  - **What is built:**
    - the Amphitheatre: an oval of white stone with sand on its floor, eight tiers of seats filled with golems for
      an audience, a box for the guild under a gold canopy, the guild's banners, and one gate, to the east;
    - a jungle under an open sky, with a lantern-lit path running east from the Amphitheatre's gate;
    - the Giant Tree, with the twins' room inside its trunk (two beds, a table and two chairs, books, a lantern);
    - a pool with reeds round it;
    - a fenced orchard of apple trees, with apples in their crowns.
  - **The sky** keeps the hours: day, dusk and stars, as outside.
  - **Who lives there:** 7, each a figure of their own:
    - Aura Bella Fiora and Mare Bello Fiore, drawn with the figures this game built for the Throne Room;
    - Fenrir, Aura's great black wolf;
    - three more of Aura's beasts, this game's own (see below): a horned beast, a tusked boar and a grey wolf;
    - Pinison Pol Perlia, the dryad who keeps the orchard, from day 75.
  - **Each keeps a day of their own:**
    - Aura feeds Fenrir, trains the beasts on the arena sand, walks the floor in the afternoon looking in on them,
      and puts them away for the night;
    - Mare reads in the tree, tends the forest, the pool and the orchard, and watches his sister train;
    - Fenrir goes wherever Aura goes, a step behind; he waits at the foot of the tree while the twins eat and
      sleeps there at night;
    - Pinison tends her trees, draws water at the pool and picks the day's apples;
    - the horned beast lives in the western jungle, the boar in the eastern, and the grey wolf sleeps near Fenrir at
      the foot of the tree. They come out onto the arena sand for drills (the horned beast and the wolf in the
      morning, the boar later), the boar wallows at the pool at midday, and the wolf keeps watch on the eastern
      paths;
    - the twins sleep in their beds in the tree.
  - **They meet:** lunch and supper in the tree (11 to 12 and 19 to 20), the evening show on the arena sand, Fenrir
    first and then the three other beasts, with Mare watching (17 to 18), and, once Pinison has come, Mare and Pinison working the orchard (14 to 16).
  - **They notice each other.** Aura and Mare say something to each other when they pass on the path; Fenrir
    sniffs at Pinison, who keeps very still. Pinison bows to the twins in passing.
  - **Speak to anyone,** as on the Ninth Floor: their lines, their day, their record, and:
    - Aura shows you round five places on the floor when she is free, and tells you about her beasts;
    - Mare tells you how he hid the Tomb's walls;
    - Pinison gives you one apple a day (heals 30 HP and restores 15 SP);
    - Fenrir and the other beasts can be looked at, not spoken to.
  - **A bench** on the arena sand lets you wait an hour at a time.
  - **At 10 at night** the floor closes to guests.
  - **Run** the same way as the Ninth Floor (within 48 blocks every step, further off at once, off the floor from
    their schedules, and Lupusregina's pages say where they are now).
  - **Away by this game's timeline:** Mare is outside the Tomb raising the hill over its walls until day 7. After
    that, Aura and Mare (and Fenrir with Aura) are off the floor on the days their orders send them out (see *The
    Guardians' orders*).
  - **What is this game's own:**
    - **Fenrir and Pinison's figures.** Fenrir is a great black wolf, as the story makes him, drawn with this game's
      dire-wolf body. Pinison is drawn from how fan sources describe her (wood-grained skin, hair of leaves); her
      race, sex and work in the orchard are checked against them, and her look is this game's.
    - **The floor:** its layout, much smaller than the story's (the Amphitheatre especially), the golems as still
      blocks in the seats, the pool, the orchard's place, the schedules, the meetings, the bench, the closing hour,
      the round, the apples' effect and every line.
    - **Pinison's arrival on day 75** is this game's date.
    - **The horned beast, the tusked boar and the grey wolf** are this game's own creatures altogether. The story
      says Aura keeps a great many beasts on the floor and names a few; these are none of the named ones, have no
      names here, and are not passed off as any of them. The horned beast is drawn with this game's magical-beast
      body (moss-green, antlered, maned, twin-tailed, with gold mana stripes), the boar with its boar body made the
      size of an ox, and the wolf with its wolf body. Their days, their place in the show and every line are this
      game's. Their record says they are this game's own, under the Tomb's record for "Aura's other beasts".
    - **Not on the floor:** Quadracile, whom the story names among Aura's beasts. What kind of creature it is and
      how it looks are not something this game could confirm, so it is not drawn; Aura mentions it when you ask
      about her beasts. The story's other named beasts are not drawn either, for the same reason.
- **Into the Tomb on the Ring.** Wear the Ring of Ainz Ooal Gown and tap it in your equipment (outside battle,
  not abroad, not in a city): **Teleport to the Tomb**.
  - **Where it takes you:** a list of the Ninth Floor, every floor the Ring opens, and the grass outside the
    mausoleum's doors. Pick one and an hour later you are there.
  - **When:** at any hour, and as often as you like. It is not held to a guest's 8-to-8 or once-a-day rules, but
    a ban from the Tomb still holds; while banned, only the grass outside is offered.
  - **Inside:** the same button reads **Use the ring (another floor, or out)**. It takes you to another floor, or
    out of the Tomb to where you were.
  - **As the Tomb's enemy** (you killed one of its own, or it hunts you), the Ring still works, but the Tomb
    knows whose hand it is on:
    - wherever you arrive its lamps gutter, a bell tolls, and its defenders come for you;
    - they come again whenever you touch anything or speak to anyone, and the Gate will not carry you;
    - the defenders are generic: Death Knights, Elder Liches, Vampire Brides, Soul Eaters, Shadow Demons and
      Eight Edge Assassins, by floor;
    - each alarm sends more of them (three, then four, up to six). Their level is set against the party you
      brought: a fair fight at least the first time, a hard one the second, a deadly one from the third. After
      three break-ins, every alarm is already hard;
    - you can fight, or use the Ring to get out before they reach you;
    - beaten, you are taken as the Tomb's watch takes you: down to the Ice Prison the first time, killed the
      second;
    - the Throne Room stays shut to you, Ring or no Ring.
- **The rest of the Tomb, as a guest.** The same Pleiad at the Ninth Floor's station also answers "Could I see
  another floor?" with a list of every floor, each open or not open to you:
  - **Who may go where:**
    - a Trusted Agent or higher: the First, Second, Third, Fourth and Fifth Floors;
    - an Honoured Servant: also the Seventh Floor and the Tenth (the Hall of Statues and the Great Library);
    - only one who wears the Ring of Ainz Ooal Gown: the Eighth Floor and the Treasury (the Ring opens every
      floor whatever your rank).
  - **Getting about:**
    - the Gate on each floor takes you back up to the Ninth Floor, to another floor, or out of the Tomb;
    - the stairs are real: walk into the dark arch at the end of a floor and it takes you to the next. You can
      walk from the First Floor down to the Fifth, and from the Seventh down to the Eighth and back;
    - an arch to a floor you may not enter puts you back out and says what you would need;
    - every floor closes to guests at 10 at night, as the Ninth and Sixth do: the Pleiad on watch sends word
      and opens a Gate out.
  - **The catacombs, the First, Second and Third Floors.** Each is a hall where you come in, a long gallery running
    south with the dead walled into its sides, rooms off the gallery, and a stair at the far end.
    - **First Floor:** the broad stair down from the surface, under an arch of black stone in the north wall of
      the hall; a crypt, a guard room with weapon racks, an ossuary, a chapel with an altar and a bench, a room of
      coffins, and a guard post.
    - **Second Floor:**
      - the Great Hall: candles, pale figures standing along its walls, a high seat at the north end, a red
        hanging and a coffin;
      - the Brides' Chamber, with three beds;
      - the Black Capsule, a sealed room whose whole floor crawls, behind iron bars.
    - **Third Floor:** a bone pit, a hall of black pillars, a charnel house, sealed vaults and crypts, a guard room.
    - **The old passages:** ten mazes off the galleries (four on the First Floor, two on the Second, four on the
      Third): narrow passages of stone brick with the dead walled into them, under a low ceiling, lit by a lantern
      here and there. Each is laid out once, the same in every game, as a true maze (one way between any two
      places, and one loop), with two or three ways in from the floor. The map names them.
    - **Traps:** two plates in the floor of each maze, twenty in all, of three kinds:
      - a **blade** trap cuts everyone in your party for a quarter of their health;
      - a **teleport** trap drops you through the dark into a maze on another of the three floors, and costs a
        little health;
      - an **alarm** brings the floor's skeleton guards, who walk you out of the passages (−2 favour with the Tomb,
        once a day).
      - **Seeing them:** as you come near a trap, whoever in your party has the best eye for it may see it first:
        15%, plus lockpicking, a thief's training and wisdom, up to 85%. A trap you have seen (or set off) is
        marked on the floor for the rest of the visit, and you step round it.
  - **The Fourth Floor** is the Underground Lake already built; its arch now leads up to the Third Floor as well as
    down to the Fifth.
  - **The Fifth Floor** now also has:
    - Snowball Earth, Cocytus's home: a dome of snow in layered bands, with a door, and racks of weapons and
      stands of armour round its wall inside. **Cocytus** is there by his day (*The Floor Guardians' days*): on the
      snow south of the dome when his day has him at his drill, inside it when his day has him at home, and
      elsewhere otherwise. Speak to him: about his weapons (the God Slaying Emperor Blade, given him by Warrior
      Takemikazuchi), about the way of the warrior, or ask for a lesson in arms (an hour, once a day: everyone in
      your party gains 8% of the way to their next level);
    - six tall crystals of ice in a ring round the dome;
    - the Frozen Prison: a house of two storeys, its boards and windows sheathed in ice and its door frozen shut.
      Its ground floor is the Room of Truth, Neuronist Painkill's, with its long table, her chair, racks and lamps;
      you are only ever brought into it, on the night of the workers' raid (see *The other teams, below*).
  - **The Seventh Floor:**
    - a cavern of black rock lit by rivers of lava, walled along their banks, with a bridge where the road crosses;
    - a landing with braziers where you come in;
    - a temple of red stone under a black roof, with columns, braziers, and a study at the back with a desk, a
      chair and shelves;
    - the arch to the Eighth Floor behind the temple.
  - **The Eighth Floor:**
    - a wilderness of bare earth, rock and dead trees under an open sky;
    - one great living tree in the middle of it;
    - a sanctuary of cherry trees in blossom round a small shrine with an altar under a red roof, a red gate and a
      stone path;
    - a bench under the cherry trees.
  - **The Treasury:** an anteroom of white marble, then a hall heaped with drifts of gold coin either side of a
    carpeted way, racks of weapons, stands of armour and closed chests, and a door of black and gold at the end.
    - **The black door** opens to a verse. It offers four; speak the wrong one and it will not hear you again that
      day. The Tallyman says the verse is kept in the Great Library, and Archivist Mehren there reads it to you;
      after that the door marks the right one. The verse is the one the story gives: *Ascendit a terra in coelum,
      iterumque descendit in terram, et recipit vim superiorum et inferiorum.* An opened door stays open for the
      rest of that visit.
    - **The Hall of Arms** beyond it: racks and stands down both walls, a table and benches, and **Pandora's
      Actor**, who keeps it. Speak to him about the hall and himself. If you wear the Ring he warns you, and will
      hold it for you while you go further.
    - **The Mausoleum** beyond that: a long hall of black stone with thirty-seven **Avatara** in alcoves down its
      walls, and ten pedestals under crystal made for the guild's World Items. Walk in wearing the Ring and the
      Avatara come down out of their alcoves: everyone in your party is left at 5% health, thrown back into the
      Hall of Arms. Leave the Ring with Pandora's Actor and they let you be. He gives it back as you pass the door
      on the way out, or when you leave the Tomb.
    - **The pedestals:** the first holds Depiction of Nature and Society, its name on a plate; Ginnungagap's is empty
      (Albedo has it), and so is Avarice and Generosity's (Ainz has it by him); the other seven hold something covered
      in black silk. **Once Ainz has armed his Guardians** (below) the first three, Hygieia's Chalice's and Billion
      Blades' are all empty, and say who has them; any you had taken before that stay yours, and that Guardian has none. **Lift the silk** to see what it is:
      - **Hygieia's Chalice** (an accessory): once a battle, you and everyone on your side within 6 cells heal 300 +
        300% of your Healing power;
      - **Billion Blades** (a longsword, 30 to 50): every fourth turn its copies strike every enemy within 3 cells
        of you for 160% weapon damage;
      - and four the story keeps there without a name. Their names, looks and powers are this game's:
        **Tezcatlipoca's Mirror**, a black glass hand mirror (Magic Defence +8, Evasion +6); **Kairos' Hourglass**, with
        no sand in it (one more move, Evasion +4); **Sisyphus' Crown**, of black iron (Defence +8, 10% more health);
        and **Daedalus' Map**, folded, never of the same place twice (Accuracy +10, 10% more damage).
      Like every World Item, each one shields its bearer from other World Items' powers. (The seventh is the Caloric
      Stone.)
    - **Ainz arms his Guardians** (#409). As in the story, when a World Item has taken Shalltear's mind Ainz puts the
      guild's own in his Floor Guardians' hands, so that it can never happen again. Here that is the night of day 14,
      when he has beaten and raised her; or at once, if it was your dress that took her. If she was killed before he
      could raise her, it never happens.
      - **Aura:** Depiction of Nature and Society. **Mare:** Avarice and Generosity, from Ainz's own hands.
        **Shalltear:** Harpocrates' Bell, from the Eighth Floor. **Cocytus:** Billion Blades. **Demiurge:** Hygieia's
        Chalice. **Albedo** has Ginnungagap all along.
      - From then on no World Item can touch them (Mind Control says so when you ask), they fight with the powers of
        what they bear, and it falls to you if you beat them, or to a thief in mid-fight. Aura, Mare and Shalltear talk
        about theirs.
      - **From the story:** that he armed them and why, Aura's, Mare's, and Shalltear's having been Aureole Omega's
        ([World Item](https://overlordmaruyama.fandom.com/wiki/World_Item),
        [Depiction of Nature and Society](https://overlordmaruyama.fandom.com/wiki/Depiction_of_Nature_and_Society),
        [Avarice and Generosity](https://overlordmaruyama.fandom.com/wiki/Avarice_and_Generosity)); that Cocytus and
        Demiurge have Billion Blades and Hygieia's Chalice between them. **This game's:** which of the two has which,
        because the wiki does not settle it.
    - **Taking one:** lay a hand on it and three **Avatara** (level 90 golems) come down out of their alcoves and
      fight you there, sized up before you choose.
      - Win, and it is yours. You are the Tomb's enemy from then on: Pandora's Actor takes the Ring off your hand
        and keeps it, a Gate puts you out on the grass, and the Tomb's watch comes looking for you.
      - Lose, and you wake in the Hall of Arms at 5% health. Pandora's Actor takes the Ring, you lose 40 favour, a
        Gate puts you out, and the Tomb will not have you as a guest for two weeks. You are not its enemy: you took
        nothing.
    - **The gold:** each heap by the way down the middle can be looked at. Take a handful (50 gold) and the Tallyman
      logs it against your name: −20 favour. It logs three handfuls. The fourth, or any handful taken once you have
      less than 20 favour left, is theft: the Tomb's enemy, the Ring taken, out by a Gate, as above.
    - **The racks of the Hall of Arms:** Pandora's Actor lends one piece of the guild's gear at a time, signed out in
      his ledger for 7 days. He offers up to six pieces a day from the Tomb's gifts (*The Treasury of Nazarick*,
      above), only ones worn or held, never a World Item, never one you have. Give it back to him in time: +3
      favour. If it is late he comes through a Gate for it wherever you are: −20 favour, or −40 if you no longer
      have it.
    - **The watch (#354):** four of the Tomb's own always stand it. Pandora's Actor is one, in his Hall of Arms; the
      other three stand across the vault a few paces in from where the Ring sets you down. Each day three are drawn
      from Shalltear, Cocytus, Aura, Mare, Demiurge, Albedo and Sebas. Anyone dead, or away on an order, is left out:
      Cocytus while he is out on his snow or in his dome, and Albedo while she is in the Throne Room. If too few are
      free, the Pleiades fill the places, so there are always four. A guest is told who is on the watch on arriving.
      Attacking the watch makes you the Tomb's enemy.
    - **Robbing it, as the Tomb's enemy:** arrive by the Ring and the watch comes for you at once. The heaps and racks
      turn to a grey image, because Pandora's Actor has taken the whole Treasury into himself: kill him and all of it
      dies with him. You can fight, or use the Ring to get out.
      - **Kill everyone else and leave him standing,** and the fight stops. He offers a piece of the Treasury once a
        day if you spare him. **Spare him** and the fight ends as a win. **Refuse** and it goes on, and he can be
        killed like anyone else.
      - While the others are alive, Auto will not strike him, and avoids any blow that could kill him. Your side does
        not counter him. Poison, fire and bleeding cannot take his last point of health. Only a blow aimed at him kills
        him.
      - **Spared:** he deals with you from then on, even as the Tomb's enemy. Once a day he gives you one piece of the
        Treasury (*The Treasury of Nazarick*, above), drawn at random from the pieces you do not have. Once you have
        them all, he gives a chest of 50,000 coin instead.
      - **Choosing the piece:** with Strength, Dexterity or Charisma at 40 or more (counted with gear), you can make
        him let you choose it instead: Strength cows him, Dexterity takes it before he can close up, Charisma talks
        him round.
      - **Later visits:** the rest of the watch still fights you. He stands aside, since the bargain is his alone.
        Beat them and he is waiting for you.
      - **Killed with the Treasury in him:** it is gone for good. The vault is bare stone, the racks are empty, there
        are no more gifts or loans, and there is no bargain. The World Items under the silk in the Mausoleum are not
        his, so they stay. His master raises him, but not what he carried.
    - **The Tomb's last answer:** once you are its enemy and have beaten Albedo in any of its fights, its master lets
      out Rubedo and Gargantua.
      - Twelve hours later they find you in the open, as the Tomb's revenge does: a fight to the death that you can
        flee. Live through them and they come again 3 days later; flee, and a day later.
      - In the same 12 hours **Sebas, in his true form**, starts looking for you, but only in the Tomb and the great
        cities: E-Rantel, Re-Estize, Arwintar, the Holy City, Feo Jera, the Council State and the Holy Kingdom. Each
        hour you spend in one of them he may find you (40%). He comes again 2 days after you beat him.
      - They stop once you are no longer its enemy. Killed, they are raised like the rest.
      - Rubedo is the strongest fighter in the game (11× health, 5.2× attack). Gargantua has 12× health, and Sebas's
        dragon form 9×.
      - **This game's own:** the story says only that Rubedo is Albedo's younger sister, the strongest being in the
        Tomb, stronger than its master, and kept apart. It never shows her, so the game draws her in white armour
        shut from head to foot, with a red cloak, and gives her no words. It also never shows Sebas's dragon form, so
        his is drawn as a steel-grey dragon with gold eyes. Pandora's Actor's and Demiurge's arts in a fight, the
        watch, the bargain and the hunters' timings are also this game's own.
  - **The Tenth Floor:**
    - the Hall of Statues, already built;
    - Ashurbanipal, the Great Library, now open off its west wall through a door framed in gold: rows of shelves,
      carpeted aisles, and reading desks with chairs;
    - **the Throne Room:** the Death Knights at its doors stand aside for a guest who may be on the Tenth Floor at
      all (an Honoured Servant, or one who wears the Ring). Walk the hall below the steps: the forty-one banners,
      the empty crystal throne. **Albedo** is there when her day has her there (*The Floor Guardians' days*:
      mornings and evenings, and on some of her orders): speak to her about the Throne Room or where you stand with
      the Tomb. The steps and the throne are not for guests: go up them and you are put back.
  - **Who keeps them:** 48 figures in all, each on its own spot and keeping its own day. All of them are this game's
    own (see below), and 13 of them are the Tomb's own residents (see *The Tomb's own residents*).

    | Floor | Who is there |
    | --- | --- |
    | First | 4 skeleton guards (one at the foot of the stair from the surface, one in the chapel, two walking rounds from room to room) and a ghoul sexton who tends the chapel, the ossuary and the coffins by the hour |
    | First | (and Lord Vorlund, walking the galleries from 10 to 11) |
    | Second | **Lord Vorlund** in the high seat and **Mother Husk** at the Black Capsule; 3 vampire brides (on duty in the Great Hall and the galleries, resting in their beds in the Brides' Chamber from 8 to 14), a guard at the Black Capsule and a guard on a round |
    | Third | 2 wraiths (the bone pit, the pillared hall), a guard at the stair down, a guard on a round, and a zombie gravedigger (and Lord Vorlund, from 15 to 16) |
    | Fourth | **Old Wick**, who keeps the lamps along the lake shore |
    | Fifth | **Old Halvard** on the porch of the Frozen Prison; 3 frost maidens (the dome and the two halves of the ring of crystals) and 2 wraiths at the Frozen Prison |
    | Seventh | **Magister Orvhal** at his desk, and the three Coal-Wardens **Cinder**, **Slag** and **Ember**; 2 demon guards on the temple steps, an imp who tends the braziers, an imp with a ledger who carries the reports, a demon scribe at the desk in the study, and a watcher on the bridge |
    | Eighth | **Brother Tegmen** at the roots of the great tree, **the White Sentinel** walking its three posts, and **Hollis** at the cherry shrine (and **Victim**, on the days its orders put it by the stair: see below) |
    | Tenth | **Archivist Mehren** at the reading tables; 2 Death Knights at the Throne Room's doors, 2 Elder Liches in the Hall of Statues' alcoves, 2 golems at the library door, and 3 lich librarians (shelving, copying at a desk, cataloguing) |
    | Treasury | **the Tallyman**, counting the gold |

  - **They meet:** Lord Vorlund and the brides light the Great Hall's candles together (20 to 21); the three frost
    maidens meet at the dome's door at dawn (6 to 7); the ledger imp reads the morning's reports to the scribe and
    Magister Orvhal in the study (9 to 10); the Coal-Wardens meet on the landing (14 to 15); Tegmen and Hollis talk
    under the cherry trees (16 to 17).
  - **Speak to anyone,** as on the Ninth Floor: their lines, their day, their record. The mindless ones (the
    skeleton guards, the wraiths, the zombie, the Death Knights, the golems) can only be looked at and watched a
    while; they do not talk, bow or do favours.
  - **Benches** in the First Floor's chapel and under the Eighth Floor's cherry trees let you wait an hour at a time.
  - **What is from the story,** as far as this game's sources go: which floors are catacombs, that the Second Floor
    has the Black Capsule (a room crawling with insects), the vampire brides, the Fifth Floor's glacier, its dome
    and its house of ice, the Seventh Floor's lava and temple, the Eighth Floor's wilderness, its great tree and its
    cherry-blossom sanctuary, the Treasury reached only by the Ring, the Great Library's name, its golems, and Elder
    Liches working there, and the Death Knights.
  - **What is from the story, added with the rest of the Tomb** (sources below):
    - that the first three floors are catacombs laid out as a labyrinth with traps in them, teleport traps among
      them ([Great Tomb of Nazarick](https://overlordmaruyama.fandom.com/wiki/Great_Tomb_of_Nazarick),
      [the floors explained](https://animehunch.com/overlord-the-floors-of-the-great-tomb-of-nazarick/));
    - Snowball Earth as Cocytus's home on the Fifth Floor, and his weapons: the God Slaying Emperor Blade, made for
      him by Warrior Takemikazuchi ([Cocytus](https://overlordmaruyama.fandom.com/wiki/Cocytus),
      [anibase](https://anibase.net/en/character/4n06R/Cocytus));
    - the Treasury: reached only through the Ring; its door that opens to the Emerald Tablet's verse; Pandora's
      Actor keeping it; the Mausoleum, where the World Items are kept, and the Avatara, golems of the members, which
      strike at anyone who brings the Ring among them; Depiction of Nature and Society as one of its World Items
      ([Treasury](https://overlordmaruyama.fandom.com/wiki/Treasury),
      [Depiction of Nature and Society](https://overlordmaruyama.fandom.com/wiki/Depiction_of_Nature_and_Society));
    - that 37 of the 41 members had quit the game by the end, which is where this game's count of 37 Avatara comes
      from ([character list](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters)). That the
      Mausoleum holds exactly one for each of them is this game's inference, not a number the sources give;
    - the Throne Room with its forty-one banners and crystal throne, and Albedo as the Overseer who keeps it;
    - Hygieia's Chalice and Billion Blades as two of the guild's eleven World Items, and other World Items kept in
      the Treasury whose names the story does not give
      ([Ainz Ooal Gown (Guild)](https://overlordmaruyama.fandom.com/wiki/Ainz_Ooal_Gown_(Guild)),
      [World Item](https://overlordmaruyama.fandom.com/wiki/World_Item)); the gold in the Treasury as YGGDRASIL gold,
      which the Tomb spends to keep itself and to raise its dead;
    - Victim as Guardian of the Eighth Floor: a winged angel like an unborn child, level 35, who speaks Enochian, is
      the weakest of the Guardians in a fight, and is worth most in its death, which holds its enemies where they
      stand ([anibase](https://anibase.net/en/character/46Nwx/Victim),
      [character list](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters)).
  - **What is this game's own:**
    - the mazes' layouts, the traps' places, kinds, damage and the chance to see them; the Hall of Arms; the number
      and order of the pedestals and which are empty; the verse's three wrong neighbours (other Latin); who tells
      you the verse; Pandora's Actor holding the Ring; the Avatara's blow (5% health, not death); Cocytus's lesson;
      that a guest may enter the Throne Room at all; and every line spoken;
    - which pedestal holds which World Item; everything Hygieia's Chalice and Billion Blades do here; the names,
      looks and powers of the four the story does not name; the Avatara's level, their number in a fight and that they come down for a
      hand on the silk; the handfuls of gold, the Tallyman's log and when it becomes theft; Pandora's Actor's
      lending; the Ring taken from a thief; how far and how long Victim's death holds (6 cells, 4 turns, its own
      side untouched), the two Death Knights beside it, and the days it keeps watch by the stair;
    - every layout: the rooms, their sizes and places, the stairs and arches, and the props in them;
    - every figure on these floors: none of them is a named character from the story, and their names, looks,
      days, meetings and lines are all this game's;
    - which rank opens which floor, the benches and the closing hour.
  - **Who of the story is on these floors:** four of them, each with the figure this game already gave them, and
    each only where and when their day has them: **Cocytus** on the Fifth Floor (on his snow, or at home in
    Snowball Earth), **Albedo** in the Throne Room, **Pandora's Actor** in the Treasury's Hall of Arms (always:
    his post is the Treasury), and **Victim** on the Eighth Floor a little way from the foot of the stair, on the
    days its orders say "keeping silent watch on the stair".
    - **Victim:** look at it, listen to it (Enochian, which nobody you know speaks), or attack it, sized up first.
      Attacking it makes you the Tomb's enemy. You fight Victim and two Death Knights. When Victim dies, threads of
      pink light hold everyone on your side within 6 cells: rooted and slowed for 4 turns, which nothing resists
      every time. The Death Knights fight on.
      - Win: Victim is dead, and the master raises it a day or two later (as with Shalltear). The Ring is taken,
        a Gate puts you out, and the Tomb comes for you.
      - Lose: you are carried out, and the Tomb's watch takes you down to its prison (or, if it has had you there
        before, kills you).
  - **Not on these floors:** the other named characters who live there in the story. This game does not draw new
    figures of the story's named characters, so they are not there:
    - Shalltear and Kyouhukou on the Second Floor;
    - Gargantua on the Fourth;
    - Nigredo in the Frozen Prison;
    - Demiurge and the Evil Lords on the Seventh;
    - Rubedo on the Eighth (Victim is there on its days by the stair: see above);
    - Titus Annaeus Secundus in the Great Library.

    All of them but Titus have an entry in Lupusregina's pages; Titus is not in the game at all.

    Their posts on these floors are held by characters of this game's own (below).
- **The Tomb's own residents** (`js/data/deep_folk.js`, marked `own`; what they do in `js/game/floor.js`). Where the
  story gives one of these floors a named keeper, this game puts a character of its own in the post: thirteen
  people made up for this game, each with a name, a look, a manner, a day and lines of their own. **None of them is
  the story's character renamed or redrawn**, and none stands in for one; the story's people are still not drawn.
  Their records say "Made up for this game".

  | Who | Where, and their day | What they do for you |
  | --- | --- | --- |
  | **Lord Vorlund, Warden of the Catacombs**: an old, broad vampire with a white beard, in moss-green plate, with a mace | The high seat of the Second Floor's Great Hall; walks his floor from 8 to 10, the First Floor from 10 to 11 and the Third from 15 to 16 (by the arches of the stairs), and leads the lighting of the hall at 20 | Shows you round the Second Floor, stop by stop (once a day) |
  | **Mother Husk, Keeper of the Black Capsule**: a stooped ghoul woman in brown, with a staff | At the bars of the Black Capsule, feeding what lives behind them; rests her back in the gallery from 13 to 14 | An antidote (once a day) |
  | **Old Wick, the Lamplighter of the Lake**: a tall, thin drowned man in oilskins, always dripping | The Fourth Floor's shore: trims the lamps 6 to 8, lights them 18 to 20, and watches the water between; goes up to the Glacier 13 to 14 (by the arch) to hear from Halvard what the frost says about the lake | An hour sitting by the water: your party's SP back (once a day) |
  | **Old Halvard, the Frost-Reader**: the oldest of the frost spirits, a white-bearded old man in white fur | A chair on the porch of the Frozen Prison, 6 to 22; reads the crystals 12 to 13; sleeps in the drifts behind the house | Reads the frost for the nearest unopened chest in the world, from where you came in (once a day) |
  | **Magister Orvhal of the Red Temple**: an ash-grey demon with ram's horns and a black beard, in an oxblood robe | His desk in the Seventh Floor's study; the temple hall 12 to 13; the landing 18 to 19; hears the morning's reports; takes a Gate to the Great Library 20 to 21 to return books to Mehren | Tells you where you stand with the Tomb: your favour, what the next standing needs, the floors open to you |
  | **Cinder, Slag and Ember, the Coal-Wardens**: a lean red demon in an iron mask with a spear; a huge black one in a leather apron; a small orange one with wings | The landing and the bridge; the braziers; the temple hall. They meet on the landing at 14 | Keep the floor (they talk, but do no favours) |
  | **Brother Tegmen, Keeper of the Great Tree**: a beetle-man the height of a child, green-shelled, in an apron | The roots of the Eighth Floor's great tree, all day | A Leaf of the Great Tree (restores 20 HP and 25 MP; once a day) |
  | **The White Sentinel**: a tall knight in bone-white plate and a closed helm, with a two-handed sword; it does not speak | Walks three posts at the edge of the wilderness, round the clock | Nothing: it keeps watch |
  | **Hollis, Keeper of the Cherry Shrine**: a grey-haired half-elf woman in white and moss green | Sweeps the shrine among the cherry trees; keeps a vigil there at night | A prayer: your party's MP back (once a day) |
  | **Archivist Mehren of the Great Library**: a mummy in a deep blue robe, with brass spectacles over his bandages | The library's reading tables; goes along the shelves 8 to 10 and 18 to 20 | An hour reading with him: some experience for your party (once a day) |
  | **The Tallyman of the Treasury**: a gilded automaton with green glass eyes | Walks the Treasury's hall from end to end, counting | Counts your pack: what it is worth, and the best thing in it |

  On the Eighth Floor and in the Treasury, where only the Ring's bearer comes, they greet you as one.
  - **What is this game's own:** all of it: the people, their names, looks, days, meetings, lines and favours.
- **Errands between the floors** (`js/data/errands.js`, offered and taken in `js/game/floor.js`). Nine of the
  Tomb's residents will ask a guest to carry something, or a message, to someone on another floor: lake water from
  Wick to Halvard, and the frost's answer back; Lord Vorlund's count of the dead to the Ghoul Sexton; the Black
  Capsule's feeding list from Mother Husk, and Orvhal's year of accounts, to Mehren's library; a book from Mehren
  to Orvhal; cherry blossom from Hollis to the frost maidens; a seed of the Great Tree from Tegmen, and the
  Tallyman's count to Orvhal.
  - **How it works:** ask "Is there anything I can carry for you?"; the errand goes in your quest log, due in three
    days. You hand it over in person, so the person has to be on their floor at that hour. One at a time; each
    asker at most once a day; nobody sends you to a floor you may not enter.
  - **What it earns:** 3 to 5 favour with the Tomb. One that is late, or given up, costs as much as it would have
    earned.
  - **What is this game's own:** all of it. Only the Tomb's own residents and its unnamed servants ask or are asked.
- **The Guardians' orders** (`js/data/named_days.js`). Every Floor Guardian (Albedo, Shalltear, Gargantua, Cocytus,
  Aura, Mare, Demiurge, Victim, Pandora's Actor), and the four servants the master sends out into the world (Sebas,
  Solution, Narberal, Lupusregina), has an order every day, from Lord Ainz or from Albedo as Overseer.
  - **How it works:** each day's order is drawn from that Guardian's list, the same every time for the same day.
    Some last several days. Each Guardian also has a day, hour by hour (the morning report in the Throne Room at
    eight, for those who give it), and the order fills the hours their day leaves for it.
  - **Orders from the story, on their days** (marked "as in the story" in the game):
    - Mare raises the hill over the Tomb's walls (days 0 to 7);
    - Sebas, Solution and Shalltear go out on the roads as bait for bandits (days 10 and 11), and Shalltear is lost
      to the World Item, then forgiven (days 12 to 15);
    - Sebas and Solution keep a house in the Royal Capital until the night of the demons (days 12 to 58);
    - Narberal travels as Nabe with Momon (from day 3); Lupusregina watches Carne Village (from day 9);
    - Aura builds the second stronghold in the Great Forest of Tob;
    - Cocytus leads the army against the lizardmen (days 30 to 36), and only after they submit (the timeline's
      second battle) governs the lake and trains their warriors in ranks;
    - Demiurge runs the ranch in the Abelion Hills (from day 30), and is in the Royal Capital before the night of
      the demons (days 40 to 59);
    - Albedo governs E-Rantel once it is the Sorcerer King's (from day 170); Mare sees to its fields.
  - **Orders that are this game's own:** the rest. Inspecting the floors, drilling, sparring, reports, the
    catalogue of the Treasury, surveys of the hills and forests, and so on. The story does not say what the Guardians
    do on most days, so these are invented to give them something to do every day.
  - **What it changes:**
    - Lupusregina, once you serve the Tomb, can tell you what the Guardians are doing today: each one's order and
      where they are at this hour.
    - The floor residents answer when you ask where their Guardian is.
    - Some orders start a rumour in the world on their first day (the lizardmen drilled in ranks, a new stronghold in
      Tob, a vampire hunting in the forest).
    - Orders that take Aura, Mare, Sebas and Solution off their floors take their figures off it on those days. In
      the Ice Prison, Cocytus's figure stands on the snow only when his day or his order puts him there. On the
      captive's walk, Gargantua is in the lake unless the master has it out being tested.
  - **What it does not do:** it puts nobody anywhere new. The story's people stand only where they already stood,
    on fewer days, and get no new figures. Their work abroad is told in words. As a guest on the Fourth Floor you
    do not see Gargantua; Wick will not talk about it.
- **The watch on the Tomb.** It comes up out of the grass when you come within 32 blocks of the Tomb:
  - after being warned off and coming back an hour or more later, unless you have been sent for;
  - after refusing Ainz in the throne room, or being dropped from his service;
  - every time, if you are the Tomb's enemy.

  You fight it or give yourself up, and it shows its danger rating like any other fight. It gets worse each time
  you beat it:
  1. Two Shadow Demons and an Eight Edge Assassin (level 48).
  2. Narberal Gamma of the Pleiades (level 63) leading Shadow Demons and an assassin.
  3. Shalltear Bloodfallen (level 100), in her crimson Valkyrie armour with the Spuit Lance, and two of her Vampire Brides.
  4. Albedo (level 100), the Overseer of the Floor Guardians, in Hermes Trismegistus with her bardiche, and two Death
     Knights. She is the hardest of them all to hurt, and the last: beat her and the Tomb sends her again.

  What happens next:
  - **Beat it,** and the Tomb's standing with you falls and its attention rises. The first time (unless you are its
    enemy, or have already had your audience) a voice in your head says you will be sent for, and the audience
    follows two days later.
  - **Flee the fight,** and it is easier than usual, because they would rather see you go than chase you. You end
    up outside its reach, and it leaves you alone for two hours.
  - **Lose or give yourself up,** and you are not killed. You wake on the floor of a cell in the Ice Prison with
    Lupusregina sitting outside the bars. Go up to the bars and speak to her, and she opens them and leads you
    across the Glacier to the arch, and up to the Throne Room for the audience. Afterwards the Gate puts you out on
    the grassland, away from the Tomb's walls. This includes former enemies who talked in the Ice Prison (below):
    they were judged there, never heard, so the watch says it will take them up to the Throne Room, and it does.
    If you have already had your audience and refused him, he has the visit taken out of your head instead: you
    wake outside Carne Village three days later, remembering nothing, so there is nothing to walk through.
  - **The Tomb's enemies** (you become one by agreeing to work against it for Father Anselm, by defying Ainz to his
    face, or by walking out of his service) get no audience and no easy escape: fleeing is no easier than usual.
    The watch says so when it comes. The first time it takes one of them, by beating them or because they give
    themselves up, it carries them down to a cell in the Ice Prison on the Fifth Floor. Neuronist Painkill sits on
    her chair outside the bars; go up to them and she asks who sent you. Tell her (Father Anselm, and the Holy
    City), and the Tomb has what it wanted: you are no longer its enemy (this is the only way to stop being one),
    the resistance's errands you were on are over, and Father Anselm never deals with you again. Say nothing, and
    you stay its enemy, watched more closely than before. Either way, whatever you carried for the Holy City (the
    sealed report) stays in the Tomb and that errand fails, days pass (two, or six for silence, and you come out
    badly hurt). Then she stands aside and Lupusregina opens the bars: you walk the same way up as any captive,
    across the Glacier, through the arch and up the Hall of Statues, to be judged at the foot of the throne. You
    get no say there. Ainz, Albedo and the Guardians talk over what to do with you (what they say depends on
    whether you talked), and he takes the visit out of your head; you wake outside Carne Village. It takes an
    enemy alive once: the second time, losing to the watch or laying down your weapons is death, and the watch
    tells you so.
- **Breaking into the Tomb** (this game's own rules; in the story intruders come in by the surface and die on its
  upper floors, and nothing like this happens):
  - **The way in.** Beat the watch (any of its four, or Lupusregina when she warns you off), and for the next two
    hours, until the watch is back, the black doors of the mausoleum on the Tomb's surface give to you. The win
    screen says so. Push on them and you are asked first: going down that way makes you the Tomb's enemy (and owes
    you no audience). After two hours they are a wall again until you beat the watch again.
  - **Inside.** You come down the stair onto the First Floor while a bell tolls somewhere below. Every floor a guest
    of the highest standing can reach is open to you, by its stairs and by the Gate on each floor: the catacombs,
    the lake, the Glacier, the lava, the wilderness, the Ninth and Sixth Floors, and the Tenth. The Eighth Floor and
    the Treasury still open only to the Ring of Ainz Ooal Gown, and the master's door on the Ninth Floor is shut and
    warded to you. The Tomb does not close to you at ten at night (you are not its guest). The way out is the stair
    you came down, or the Gate on any floor.
  - **Its people** are all hostile to you, and none of them refuses to deal with you for that alone. Speak to one
    and you choose: talk them round (Charisma and your Persuasion skill, against their level and standing), cow them
    (Strength and your level against theirs), attack them, or leave them be. The odds are shown on the buttons.
    Win and they deal with you for the rest of that day as with any guest: their talk, their errands, the shops of
    the east wing (at full price), the Guest Room's bed. Fail to talk them round and they call the Tomb's defenders
    down on you. Fail to cow them and they fight you, with up to three more of the floor's people within 22 paces
    (awake, able to fight, and not already won over that day). The ones who cannot fight (the General Maids, the
    cooks, the maids of the east wing, the ledger imp) run for the defenders instead. The mindless guards and the
    beasts have nothing to say, and need no roll.
  - **Attacking anyone.** Every one of them has an Attack option, a guest too (who is the Tomb's enemy from then
    on). Each fights as a body of the game's monsters at a level: the story's own levels for Sebas (100), the
    Pleiades (Yuri 51, CZ 46, Solution 57, Entoma 51), the General Maids (1) and the Guardians (100); this game's
    own levels for everyone else, by what they are and the post they keep. The Death Knights at the doors of the
    Throne Room cannot be talked round or cowed: they let you through only once both are dead.
  - **The dead.** Whoever you kill is missing from their floor until its master raises them, 24 to 48 hours later.
    The story's own people count as the Tomb's fallen, with its revenge after them, as when you kill one outside.
    Its household (everyone else) is raised quietly, with no word in your journal.
  - **Beaten inside** (by its defenders, or by the people you fought), you are taken as the watch takes you.

- **Serving:** Lupusregina in Carne gives orders (sound out a town by talking with three of its people there, two at
  the Roadside Waystation, each one once; bring goods; deliver sealed letters; and later remove people who saw too
  much). Sounding out a town took the place of standing in it for three hours; an order to watch a place in an
  older save becomes one to sound it out. Favour raises your rank from Curiosity to Honoured Servant, each with a perk (a shadow
  demon that guards you in battle, the Tomb's stock, a ring from the Sorcerer King). Three failed orders and you are
  discarded; trying to leave once you know too much is betrayal.
- **Trading:** sell what this week's requisitions ask for at a premium; the Tomb's stock opens up as trust grows.
- **Opposing:** Father Anselm in E-Rantel connects you with those who work against the Tomb (scouting it at night,
  carrying word abroad, breaking undead patrols). The Tomb's attention builds as "heat" and it sends shadow demons
  to hunt you; going abroad lets it cool.
- **The Sorcerer King's protection** (this game's own rule, the player's; rpg/wards.js, game/game.js wardKilled;
  tests/wards.test.mjs). Anyone of the Tomb, and any loyal subject of the Tomb, killed by you in a fight outside the
  arena is raised by Ainz 24 to 48 hours later, and the Tomb comes after
  you: its stance turns to enemy, its heat to the full, the shadow demons are sent at once, and your standing with it
  drops to -60 or lower. If you were serving the Tomb, that is over. A bout on the Ranked Ladder or in an arena
  never counts. Who is protected, and from when:
  - Enri Emmot, Nemu Emmot, and Lizzie and Nfirea Bareare, from the first day.
  - Hamsuke, once Momon has tamed her. If you got to her first, she was never his.
  - Enri's goblins, once she has blown the horn.
  - Princess Renner, from the Night of the Demons (her deal with Demiurge). Nothing in the game lets you fight her yet,
    so for now this only matters if a way is added.
  - The lizardmen of the five tribes, once Cocytus has taken the lake.
  - Gondo Firebeard, once he is the Sorcerer King's rune-smith.
  - The Death Knights on patrol.
  - Lupusregina and everyone else of the Tomb, always (as before, they count as the Tomb's fallen, with its revenge).
  Raised, they are back where they were, and the chronicle, the rumours and your journal say so.

**Beyond the map**
- **You can see where each road goes (#428).** Over every place you set out from, a **see-through picture of the land
  itself** turns in the air: a little floating island made from that land's own map, with its walls, streets and
  roofs, in a light of its own colour, and its name under it with how far it is. You can see one from more than a hundred
  metres off, by day and at night. Under each stands a **view stone**; use it and you get the journey there.
  - **Thistlewick**, Trap Trick's country: over the trail's signpost by the Roadside Waystation, with her cards going
    round it.
  - **Re-Estize** and the **Holy Kingdom** by the west road; **Arwintar** and the **Council State** by the east road;
    the **Slane Theocracy** by the south road; **Feo Jera** on the way up into the mountains.
  - **Land of your own**: in the street by E-Rantel's city hall, where the charters are sold. Once you hold land, its
    stone shows your land's name and takes you there.
  - In Elmsport, **the north of the Holy Kingdom**, by the coach yard; in Thistlewick, **Reiner's farm** over the south
    street and **the Mage Academy** over the road east.
  - A land whose gates are shut (the war, the closed border) is shown dim, and says so. When the Kingdom has fallen,
    Re-Estize's stone goes dark. The ways out are also marked on the borderlands' map with a lit diamond.
  - *Fast* graphics draws them at half the detail. The Tomb, Feo Berkana and the Wonder Garden have none: those are
    found, not signposted.
- Walk to where a road leaves the map (west to the Royal Capital and on to the Holy Kingdom, east to Arwintar and
  the Council State, south to the Holy City of the Theocracy) or into the mountain tunnels to the dwarves, and
  travel on. Choose coach or foot,
  pay fares and rations, risk an ambush on the way; the journey takes real in-game days. The coach and walking
  both cross the long road itself (above); on foot you can also let the days pass.
- **Road ambushes**, when you let the days pass on foot, stop you with a choice: who is waiting up ahead, the danger of standing to fight, and the
  danger if you try to slip away and they spot you. Slipping away rolls on your Dexterity, stealth, how many
  are with you (5% to 90%, shown on the button). It costs six hours and trains
  stealth; if they spot you, they strike first and your side starts off guard.
- Each city has its own market (cheap local goods, high prices for what it lacks), an inn, rumours that follow the
  timeline, and a speciality: the Imperial Arena (see *Arenas*), the Royal Capital's court and black market, the
  Holy City's temple, the Council State's council, the quagoa in the dwarven tunnels, the Holy Kingdom's front.
  Some lands close their borders or refuse non-humans.
- **The Holy Kingdom** (data/regions.js holy, rpg/travel.js frontFight, sim/director.js holy_*, sim/spans.js;
  tests/holy.test.mjs). Fourteen days down the West Road, through the Kingdom, to Elmsport, a walled port town in
  the Roble Holy Kingdom's quieter south. It is a city screen, not a city you walk: a market that pays well for
  weapons, armour, potions and food and sells holy water cheap, an inn, rumours that follow its war, and **the
  front**, once a day:
  - before the war, a sortie from the Great Wall against a war band of the Abelion Hills' bafolk;
  - while Jaldabaoth's army holds the north (from day 195), a march with the liberation army: a bigger band, with a
    hill shaman and a war chief, and a bigger bounty;
  - after it (from day 226), the last bands in the hills: smaller, for less.
  Wins raise your standing with the Holy Kingdom, a new faction. If you fought Jaldabaoth in the royal capital and
  he withdrew from you, the envoys who come to E-Rantel on day 204 ask for you by name, and the front pays you a
  quarter more. Win three fights with the liberation army before he falls, and the Holy Kingdom names you among
  the foreigners who fought for it. If you are in Elmsport when news of the war comes, you hear it there and then.
  - **The story's** (the books, volumes 10, 12 and 13): the Empire made the Sorcerer Kingdom's vassal at its
    Emperor's asking (day 183 here); Jaldabaoth leading the hill tribes, united under him, over the Great Wall, and
    the Holy Queen lost (day 195); its envoys, Holy Knight Commander Remedios Custodio among them, asking the
    Sorcerer Kingdom for help and hoping for Momon (day 204); the Sorcerer King going himself with the squire Neia
    Baraja, while Momon keeps E-Rantel (day 207); his fall fighting Jaldabaoth, believed dead (day 219); his return,
    Jaldabaoth destroyed and the north freed, and Neia preaching that he is justice (day 226). These are told in the
    chronicle, the rumours and the World tab, except what happens in the north you can ride up to (below).
  - **The north** (world/roble.js; tests/roble.test.mjs). From Elmsport's front, **Ride north (two days)** up the
    coast road to a stretch of the Great Wall, the village of Varrow below it and the hills behind, a map you walk;
    the road south at its bottom edge takes you back to Elmsport (two days). It changes with the war:
    - Before it: the Wall manned, its captain and garrison on the gate and the walkway; Varrow's farmers at work.
    - **The night the Wall falls** (day 195, 3 am), if you are up there: go down into the gate yard and hold it while
      the garrison gets off the Wall (a war battle you must last), or run west. Held, the garrison lives and joins the
      liberation army; otherwise they die on the Wall. After it the Wall has a breach, Varrow is burned and its people
      are in a prison camp's pens in the meadows north of the Wall.
    - **The liberation army's camp** in the western hills: Remedios Custodio (from day 202 to 207 she is away with the
      envoys) and Gustav Montagnes, paladins and soldiers, a quartermaster's stores, a field hospital whose priest
      heals your party for 2 silver a head, and a sergeant who sends you against the war bands (the front's fights,
      fought on the ground up there). Remedios, Gustav and Neia each have things to talk about as the war goes.
    - **The raid on the prison camp** (day 213, 11 pm), if you are up there: go with Remedios and Gustav (a battle to
      break the Keeper of the Camp's line), watch, or stay out. With you every prisoner walks out; without you some of
      Varrow's people die. The pens come down either way, and Varrow's people live in the camp until the north is
      freed.
    - Neia Baraja comes to the camp after the Sorcerer King falls; once the north is freed she preaches that he is
      justice. On day 242 Varrow is rebuilt, its people go home, the camp is struck and the breach is shored up.
  - **This game's own:** the days; Elmsport and everything in it (its inn, the Lantern and Anchor, and its
    people's talk); the north's map, Varrow, the garrison, the two camps and what happens to their people (see
    EXPANSION.md for which parts are the books'); the front and its fights, bounties and phases; the bafolk war bands (Warrior, Archer, Hill
    Shaman, War Chief), their levels, gear and looks; the road there through the Kingdom; the refugees in the south;
    the envoys asking for you; being named for fighting; and what E-Rantel's people say while their king is away.
- **The Kingdom's fall** (sim/director.js kingdom_war, kingdom_falls; rpg/careers.js regionClosed; sim/spans.js;
  tests/kingdom_fall.test.mjs). On day 238 the Sorcerer Kingdom declares war on the Re-Estize Kingdom, and on day
  252 its army takes the royal capital and destroys it.
  - While the war lasts the Kingdom is shut to anyone from E-Rantel. No coach goes to the royal capital and you
    cannot set out for it. If you are in the capital when war comes, you hear of it there, and you leave on foot
    along the road home before the city watch reaches you.
  - Already on your way? At the gate you are turned back: home with your wagon, or on the coach if you can pay
    the fare, otherwise on foot. Walking the road yourself, you find the gates shut and walk back.
  - A wagon you sent there alone turns for home at the gate, with its cargo unsold.
  - The road west to the Holy Kingdom stays open.
  - After the fall the Kingdom's land is closed for good. The Kingdom is gone from the World tab's nations, and on
    the road west its land flies the Sorcerer Kingdom's banners. A title of the Kingdom is kept, marked as of a
    kingdom that is no more.
  - Arwintar, the Holy City, the Council State, the dwarves and Elmsport hear of the war and the fall on their
    days, and E-Rantel, Carne and Hollin talk about both.
  - **The road to it** (sim/director.js), told in the chronicle on its day:
    - **Day 103, the Imperial Palace**: as Nazarick's answer to the workers' raid, Aura and Mare come to the palace
      in Arwintar on a dragon. Mare kills many soldiers and Nazami Enec, one of the Four Imperial Knights. The
      Empire's army and order fall a little.
    - **Day 234, the caravan**: a noble house's men fall on a caravan flying the Sorcerer Kingdom's flag. The
      Kingdom and the Sorcerer Kingdom fall out badly. **You can be there** (see *Battles of the war* below).
    - **Day 238**: the Sorcerer Kingdom declares war, and names the day its army will march.
    - **Day 239, the crossing**: days before that day its army crosses into the Kingdom by night and cuts the roads
      behind it, so no word reaches the royal capital. **You can be there** (below).
    - **Day 244, E-Naeurl**: the undead come against a port city on the Kingdom's northern coast. Azuth Aindra of Red
      Drop stands in its defence and it holds: the Kingdom's only victory of the war. Told, in the chronicle.
    - **Day 250, the Royal Army's end**: four hundred thousand of the Kingdom march against him. The nobles murder
      King Regent Zanac and offer his head; the Sorcerer King has them put to death and resolves to destroy every
      land that has not surrendered. The Royal Army is wiped out in under an hour.
    - **Day 252, the fall**: the gate is broken. Brain Unglaus dies fighting Cocytus, unless you ever had him in your
      guild (he was not there). Renner kills King Ramposa III and is taken into Nazarick. Climb duels the Sorcerer
      King and is killed, unless he is with you. The Blue Rose get out of the city, unless they are with you, and
      leave the Kingdom. The city is razed; only Ro-Lente Castle is left standing. Your journal marks Brain's death
      if you ever fought him or talked with him, and Climb's if you met him.
  - Gazef dies at the Katze Plains (day 160), as before; the game now marks him dead, so his team is disbanded.
  - **Battles of the war** (game/scenes.js s_caravan_attacked, s_border_crossing; rpg/war.js STORY; tests/
    kingdom_war.test.mjs). Both are put to you when you are near, like the other live events.
    - **The caravan** (day 234, 4 in the afternoon, on the West Road about 160 m west of E-Rantel's walls). Its two
      wagons stop to water the horses; riders in a noble house's colours come out of the trees to the north. Stand
      with its guards (the caravan master, three guards and two drivers, with the wagons as cover) against a knight,
      six men-at-arms and two bowmen, two of them coming late from the flank. Break them and the drivers live: karma,
      standing in E-Rantel, a turning point, and the chronicle and gossip say so. The war comes all the same. It is
      also put to you from anywhere if you are iron rank or better (the merchants asked the guild for guards) or
      serve the Tomb.
    - **The crossing** (day 239, 10 at night, where the West Road leaves this map). The Kingdom's border watch at its
      fire, and the dead coming down the road from the east. If you serve the Tomb, an Elder Lich offers you a place:
      march with a Death Knight, skeleton warriors and archers and break the watch before it can send word. Otherwise
      you can hold the road for 50 seconds of battle time while the watch gets away, against skeletons, then a Death
      Knight (level 35, whatever your level), then more skeletons from the fields. Either way the roads west are
      already cut, so no word reaches the capital. Each side is a turning point.
  - **The story's** (the books, volume 14): the Sorcerer Kingdom's war on the Re-Estize Kingdom; the caravan; the
    Royal Army's end; its army taking the royal capital and destroying it; the Kingdom's end; and what becomes of
    Brain, Climb, King Ramposa III, Zanac, Renner and the Blue Rose. Nazami Enec's death is the story's too. So are
    the false start date and the early crossing with word cut off, and E-Naeurl (a port on the northern coast, lesser
    undead with a Death Knight and a Death Warrior, Azuth Aindra saving it, the Kingdom's only victory). The days are
    this game's own. Except for the caravan and the crossing it is told, not played as a scene.
  - **This game's own:** the days; the gates shut, the watch putting people from E-Rantel out, travellers and
    wagons turned back; the war's span and its prices; the banners on the road after; the titles; and what people
    say, at home and abroad.
- **After the fall** (sim/director.js refugee_road, elf_war, elf_journey, elf_king_dies; tests/after_fall.test.mjs).
  - **Day 256, the refugees on the West Road** (this game's own; 11 in the morning, about 320 m west of E-Rantel's
    walls). A column of the fallen Kingdom's people with a cart, making for E-Rantel, is set on by the men of a noble
    house whose lord died with the Royal Army: a sergeant, three deserters and two bowmen out of the fields to the
    south, and three robbers late from the flanks. Stand with the column (an old soldier and three refugees with
    pitchforks) and break them: karma, standing in E-Rantel, a turning point, and the chronicle and gossip say the
    column came in. Keep out of it and they come in with nothing. Put to you when you are near, or from anywhere if
    you are silver rank or better (the guild posted for escorts) or serve the Tomb.
  - **Told in the chronicle** (the books, volumes 15 and 16): day 262, the Slane Theocracy throws its armies against
    the Elf Country; day 266, the Sorcerer King leaves on a journey there with Aura and Mare and stays in a village of
    dark elves (E-Rantel talks about him being away); day 281, in the elven capital he outmatches the Elf King, Decem
    Hougan, who flees to his throne room and is killed there by the Theocracy's Antilene. The Sorcerer Kingdom
    carries off the elven treasures, and the Theocracy's standing with it drops. None of these is a place you can go.
- **Arwintar is a city you walk.** Take the east road to the Empire and the coach sets you down in the yard outside
  the West Gate of a walled capital on its own map: avenues to a central plaza and its market stalls, the Imperial
  Palace behind its railings and barred gate (opened for an audience with the Emperor: see *Audiences at court*),
  the Imperial Magic Academy with a tower you can climb, the Imperial Arena with seats
  and a sand floor, the Imperial Armoury, the Singing Apple Pavilion, the knights' barracks and their cells, and
  streets of houses. About a hundred people live there on their own routines: Imperial Knights hold eight posts in
  two shifts, merchants keep the stalls by day, the arena crowd fills the stands, families go home at night. Talk
  to them for local news and for directions (compass bearing and distance) to any landmark. You buy and sell where
  the goods are: the plaza market, the Academy's spellbooks and scrolls (it buys only magic goods and potions),
  the Armoury's steel and mithril (it buys only arms, armour and ore). The Master of the Arena keeps its card: bouts,
  beasts, the gauntlet, the Emperor's Games, wagers and Go Gin (see *Arenas*), all fought on the arena sand. Rent a room at the Pavilion and sleep in its bed, hire one of
  the workers drinking there, open the map for a picture of the city with you on it. Crimes here put a bounty on
  you in Arwintar, the knights arrest you, and the cells are in their barracks. Companions told to wait stay in the
  city until you come back. Walk out of the West Gate to take the road home; your house and everything you changed
  in either place are as you left them.
- **The Royal Capital, Re-Estize, is a city you walk too**, on its own map. The post coach sets you down on the
  East Road outside the East Gate, where two towers fly the King's red banners. Inside the old walls: the Central
  Plaza with its roofed well and six striped stalls, the Merchant District along the East Road, the Noble Quarter's
  mansions and walled gardens to the north-east, the Old Town's crooked lanes, the Temple of the Four in the west,
  the mud lanes, sheds and warehouses of the south, and in the north-west Ro-Lente Castle: a moat, a bridge with a
  portcullis, a curtain wall with twelve towers, Valencia Palace and the keep. About 190 people live there:
  soldiers of the Royal Army on eight posts in two shifts (the Royal Guard in plate either side of the castle
  bridge), stall-keepers, the smith, the Magic Guild's clerk and the apothecary on the East Road, two priests,
  the Royal Chamberlain, the coachmaster, the Eight Fingers' fence and his ruffians in the Warehouse District,
  beggars, two sellswords for hire at the Rock Dragon's Tail, noble families with their servants, and households
  of craftsmen, clerks and warehouse hands. Each keeper sells their own goods and buys only what they deal in. The
  priests heal your whole party for an offering (not if your deeds are dark enough), the Chamberlain takes your
  petition for an audience with the King (see *Audiences at court*), the fence sells what the law forbids, and
  the coachmaster books the journey home.
  On the night of day 57 the demons come (see *The night of the demons*) and a block of the Merchant District burns
  to the shells. The families who lived there shelter in the temple until day 110, when the street is rebuilt. You
  see both, the map shows the burned houses, and it happens whether you are in the city or not.
- **The Holy City of the Slane Theocracy is a city you walk.** Take the south road and the coach sets you down in
  the yard outside the North Gate of a round white-walled city on its own map: an avenue south to the Plaza of the
  Six, where a statue of each of the Six Great Gods stands round a fountain on a plinth of the god's colour (Fire
  red, Water blue, Wind green, Earth sandstone, Light gold, Darkness black); the Cathedral of the Six beyond it,
  with two white spires either side of its doors, pews, an aisle, the altar, and the Six's colours in the wall
  behind it; the market square to the east with four stalls and a barber's chair; the Pilgrim's Rest to the west;
  the Temple Guard's barracks by the gate; gardens and streets of houses. About a hundred people live there, all of
  them human: the Temple Guard on eight posts in two shifts, a priest and an acolyte of the Six in the Cathedral, the
  sacristan at its door, pilgrims who pray among the pews by day and sleep at the inn, stall-keepers, the
  coachmaster and families in every house. Each has a given name, a second name and a family name, as the
  Theocracy's people do in the books. The priest heals and blesses your party for an offering (not if your deeds are
  dark enough; Theocracy standing +1); the sacristan sells holy water, symbols, vestments, a blessed mace, angel and
  holy-light scrolls and tomes and books of prayer, and buys only magic goods; the market sells spices, wine,
  cloth, potions and rations and takes anything; the stall-keeper of the third stall sews vestments to measure (see
  *Tailors*). Only humans may go: the border posts turn back anyone who is not, and any companion who is not. What
  is the books': the Holy City as the Theocracy's capital, the Six Great Gods and their six elements, a city of
  humans only, and the three-part names. Everything you see there is this game's: the walls, the layout, the
  statues and their colours, the Cathedral, every name, every post and every price.
- **The city of the Argland Council State is a city you walk.** Take the east road past the Empire and the coach
  sets you down outside the West Gate of a grey-walled city with rounded corners, on its own map. A river runs
  north to south through it between stone quays, crossed by three bridges, with steps up out of the water and an
  iron grille where it passes under the walls. West of the river: the Avenue of the Council, the market square
  with its fountain, four stalls and a barber's chair, the Council Inn, the city guard's house and the arcanists'
  house by the bridge. East of it: the Councillors' Court with two obelisks banded in gold, and the Council Hall, a
  round hall under a copper dome with tall windows. Inside are two rings of benches round a floor of sandstone, a
  speaker's stone, the clerks' desks inside the doors, and along the back five great seats kept for the dragon lords,
  each under a hanging of its own colour. About 130 people of ten peoples live there: elves, half-elves, dwarves,
  beastmen, lizardmen, bafolk, birdmen, naga, minotaurs, and a few humans (fewer than one in ten). Each house is one
  family of one people. The city guard on eight posts in two shifts is drawn from every people. By day a
  representative of each of eight peoples sits in the hall. The Council's envoy hears travellers from the Kingdom
  (she pays 600c for what you know of the Tomb, as the menu did; see *Beyond the map*), and two clerks keep the doors.
  The arcanists' house sells healing and mana potions, a ring of mana, an amulet of health and two spell tomes, and
  buys only magic goods and potions. The market sells silk, spices, gems, cloth, wine and rations and takes anything.
  The third stall's keeper tailors (see *Tailors*). Demi-humans and the other living races are welcome there, so a
  lizardman or a beastman walks openly; only the undead still make its people uneasy. What is the books': the
  Council State as a nation of many races ruled by a council of their representatives, five dragon lords among
  them as the Five Dragon Councillors, founded by the Platinum Dragon Lord, Tsaindorcus Vaision, with humans fewer
  than one in ten
  ([Overlord Wiki: Argland Council State](https://overlordmaruyama.fandom.com/wiki/Argland_Council_State),
  [Five Dragon Councillors](https://overlordmaruyama.fandom.com/wiki/Five_Dragon_Councillors),
  [Tsaindorcus Vaision](https://overlordmaruyama.fandom.com/wiki/Tsaindorcus_Vaision)). The books name no capital
  and draw no plan of one, so everything you see there is this game's: the city's name, the walls, the river, the
  Hall and its seats and their colours, which peoples live there and in what numbers, the welcome, every name,
  every post and every price.

- **Feo Jera, the dwarves' capital, is a city you walk.** Take the road to the dwarves and you are set down on a
  mountain trail between snowy slopes, on its own map. The trail ends at the Great Rift, a chasm cut north to south
  across the mountain, its floor far below with crystals glinting on it, and a stone parapet along both brinks. Anyone
  who falls in can climb out: the crystal-cutters' stairs run down the face of each wall, through a gap in the
  parapet, to the floor (tests/dwarfcity.test.mjs walks out from all along it). A
  plank bridge on ropes crosses it to the garrison: a wall with a gate and towers, a yard, a barracks, and the
  gatewarden, who sees you off down the trail again. Behind the garrison the mountain face opens between two carved
  statues into the gate tunnel, and the tunnel into the great cavern the city is built in. Its roof is rock, with
  crystals glimmering in it, held up by four pillars; no sky shows, so the far dark is dark and the city is lit only
  by its lamps, its crystals and its forges (the mini-map shows the cavern's plan, not the snow over it). The gate
  road runs past stone houses to the market, with a statue of a dwarf of old on a plinth, lamps hung on chains from
  the roof, four stalls and a barber's chair. The Hammer and Keg (the inn) stands on its north side. Beyond the
  market are the Council Chamber, with a long table, eight chairs, an empty throne and red hangings. South of the
  market is the smiths' row, three smithies and a great furnace with lava behind bars. Past it is a mushroom farm.
  North, a road leads to the outer tunnels, where the garrison keeps a barricade. About 38 people live there, all
  dwarves: the garrison on ten posts in two shifts, the innkeeper and server, three smiths, a clerk in the Council
  Chamber, four stall-keepers, mushroom farmers, miners and craftsmen and their families, and a barber. The master
  smith sells mithril arms and armour, buys arms, armour and ore, and melts and reworks anything up to adamantite
  (see *Smithing*). The market sells ale, ingots, mithril ore, picks and cloth, and takes anything. The warden of the
  outer tunnels pays the quagoa bounty, as the menu did. Going down into the tunnels with him is now a fight at the
  barricade itself, with the quagoa coming up the tunnel from the north. What is the books': Feo Jera as the
  capital of the Dwarf Kingdom in the Azerlisia Mountains, governed by a Regency Council. The Great Rift, the
  suspension bridge over it, the garrison between the rift and the city, and the quagoa attacking from the tunnels
  are the books' too. So are Feo Berkana, the old royal capital lost to the quagoa and the frost dragons, and Feo
  Raizo, an abandoned dwarf city; Feo Raizo you only hear of in rumours, and Feo Berkana you can walk only with the
  Sorcerer King's expedition (see *Feo Berkana taken back*)
  ([Overlord Wiki: Feo Jera's Garrison](https://overlordmaruyama.fandom.com/wiki/Feo_Jera%27s_Garrison),
  [Dwarven Army](https://overlordmaruyama.fandom.com/wiki/Dwarven_Army),
  [Feo Berkana](https://overlordmaruyama.fandom.com/wiki/Feo_Berkana),
  [Feo Raizo](https://overlordmaruyama.fandom.com/wiki/Feo_Raizo),
  [Recapture of Feo Berkana](https://overlordmaruyama.fandom.com/wiki/Recapture_of_Feo_Berkana)).
  The books draw no plan of the city, so the layout is this game's. In the books the garrison is in a cavern and a
  separate fortress guards the bridge, and the garrison's gates are of mithril alloyed with orichalcum. Here the
  rift and the garrison lie under the open sky, the bridge fortress and the garrison are one, and the gates are
  wood. Everything else you see is this game's too: the cavern, its streets and buildings, the inn's name, every
  name (made the way the books name dwarves, like Gondo Firebeard), every post and every price.
- **The Sorcerer King at Feo Jera** (sim/director.js dwarf_visit and feo_berkana, game/feojera.js;
  tests/feojera.test.mjs). On day 176, if you are in Feo Jera, the garrison bell rings at 10 am: the quagoa, six
  and their clan lord, have come over the bridge into the garrison's yard, and the captain and three soldiers fall
  back to the gate tunnel. Behind them a robed figure in a crown walks over the bridge with two girls, the dark elf
  Aura and the vampire Shalltear, raises a hand, and two Death Knights stand up in the wall's gateway. Then:
  - **Stand in the line with the garrison**: a real fight in the yard, you, the captain and his three soldiers and
    the two Death Knights against the seven quagoa, everyone starting where they stand. It can kill you.
  - **Watch from the mouth of the gate tunnel**: the same fight on the battle screen, without you.
  - **Keep back in the gate tunnel**: the Death Knights go through the quagoa in front of you.

  Then the Sorcerer King walks into the yard, names himself, tells the captain the fortress is his again and asks to
  be taken to whoever governs; they all go into the gate tunnel. If you have met Gondo Firebeard and he is not of your
  guild, he comes out of the tunnel a little later, furious: the Council has handed every runesmith to the Sorcerer
  King, and he has been asked to guide him to Feo Berkana. He asks you what you would do: **go with him** (as the
  story has it), **come to your guild instead** (if you lead one), or **stay** (he listens only if he likes you well
  enough: 25 or more). On day 179 the chronicle has Feo Berkana taken back, the quagoa's lord and the frost dragons
  sworn to the Sorcerer King, and the runesmiths gone to his kingdom, Gondo with them unless he stayed or is yours.
  - **Canon** (the novels' volume 11, *The Dwarven Crafter*; the anime's fourth season): Ainz goes to the Dwarf
    Kingdom with Aura and Shalltear for its runecraft; the quagoa have breached the fortress over the Great Rift, and
    his Death Knights slaughter them and take it back; he offers the Regency Council help against the quagoa and to
    take back Feo Berkana in return for the runesmiths, and the Council agrees; Gondo, who guides him, gathers the
    runesmiths and feels the Council traded them away too easily; Feo Berkana is taken back, the quagoa swear
    allegiance and the frost dragons become vassals
    ([Goodreads: volume 11](https://www.goodreads.com/book/show/44308711),
    [TheTVDB](https://thetvdb.com/series/overlord/episodes/9243554),
    [Overlord Wiki: Feo Jera's Garrison](https://overlordmaruyama.fandom.com/wiki/Feo_Jera%27s_Garrison),
    [Recapture of Feo Berkana](https://overlordmaruyama.fandom.com/wiki/Recapture_of_Feo_Berkana),
    [Sorcerer Kingdom](https://overlordmaruyama.fandom.com/wiki/Sorcerer_Kingdom),
    [Grand Library of Nazarick: Gondo Firebeard](https://grand-library-of-nazarick.fandom.com/wiki/Gondo_Firebeard),
    [The Cinemaholic: season 4 episode 6](https://thecinemaholic.com/overlord-season-4-episode-6-recap-and-ending-explained)).
  - **This game's:** the days and hours, how many quagoa there are and where everyone stands, every line, that
    you can stand in the line or watch, that the Council's bargain is made out of sight, that Gondo asks you and
    can be talked out of it, and where he lives afterwards.
- **Feo Berkana taken back** (sim/director.js feo_berkana, sim/live_events.js, game/scenes.js s_feo_berkana,
  game/berkana.js, world/berkana.js; tests/berkana.test.mjs). On day 179, if you are in Feo Jera, the expedition
  gathers at the barricade in the outer tunnels before dusk: the Sorcerer King, Aura and Shalltear come up the north
  road with their guide (Gondo, unless he stayed or is of your guild; then another dwarf of Feo Jera) and talk as they
  walk to the barricade. **Ask to go** and he takes you if you serve the Tomb, were at the garrison when the quagoa
  came, have Gondo's word for you (he likes you, 10 or more, or he came to you about the Council's bargain), or are strong enough to make him
  curious (level 20); an enemy of the Tomb Shalltear turns back at the point of a lance, and anyone else is told it is
  not an outing. Or **see them off**, and the chronicle has it.
  - **Feo Berkana is a map of its own**, like the Tomb: nothing there can be saved, your companions wait in Feo Jera,
    and the story waits until you come back. A road through the rock from Feo Jera ends at a broken gate with one
    carved king standing and one fallen; past it, under a roof of rock with crystals in it, is a dead city of ruined
    halls (broken walls, empty doorways, rubble, no roofs), a square with a broken statue on a plinth, an avenue
    north to the royal palace, and the quagoa's camp in the east quarter, with their fires, bones and heaps of ore.
    The palace hall has pillars banded with gold, frost and snow drifts under blue banners, a dais and an empty
    throne on a hoard of gold and coins, and a room of bookshelves beside it.
  - **Choose what you see.** At the gate you go **with Aura and Shalltear** or **with the Sorcerer King and the
    guide**, and walk with them (they wait for you if you fall behind).
    - *The quagoa*: hundreds in the camp, and a band of three to six (more as you grow stronger) with a clan lord
      comes at you. **Meet it**: a real fight where everyone stands; lose and Aura's beasts pull them off you. Or
      **watch** Shalltear and two of Aura's beasts go into the band and the clans behind it, on the battle screen,
      standing beside Aura. Then Pe Riyuro comes out alone and goes down before Aura: you may ask mercy for the
      ones who have thrown down their claws (+5 karma), say nothing, or tell them to finish it (−10). Then you go to
      the palace, and find the dragon lord dead on the frost, his three wives on their chins before the Sorcerer
      King and Hejinmal beside them.
    - *The palace*: Hejinmal comes waddling down the avenue in his spectacles, yields at the sight of the Sorcerer
      King, and carries him and the guide back up to the palace on his back while you walk behind. Go into the hall
      ahead of them and the dragons turn you back. In the hall Olasird'arc Haylilyal will not kneel. **Watch**, and the
      Sorcerer King closes his hand and the dragon lord falls dead. **Try to talk him onto his knees** (a Charisma
      roll, its chance shown): win, and he kneels and lives (+5 karma); fail, and the Sorcerer King kills him.
      **Fight him yourself**, with his danger rating shown: a real fight in the hall (level 36, frost breath, tail
      lash, a fearful presence); win and you take three gemstones from his hoard and Gondo's respect, lose and the
      Sorcerer King kills him over you. When he dies, Hejinmal begs for his mother and his father's other wives: ask
      for them, say nothing, or tell the Sorcerer King to finish them; he spares them whatever you say. Then Aura and
      Shalltear come in from the quagoa.
  - Go back with the expedition when you are ready: two days later you come up at Feo Jera's barricade, the
    chronicle says you went and what came of it (the dragon lord killed by the Sorcerer King, by you, or kneeling),
    and the runesmiths go to the Sorcerer Kingdom as before.
  - **Canon** (volume 11, *The Dwarven Crafter*; the anime's fourth season, episode 7, *Frost Dragon Lord*): Feo
    Berkana, the old royal capital, is held by the quagoa under their king Pe Riyuro and by the frost dragons, whom
    the quagoa ask for help; Shalltear and Aura exterminate the quagoa in the old capital and the survivors swear to
    the Sorcerer King; Olasird'arc Haylilyal, a frost dragon who calls himself a dragon lord but is no true one, rules
    the dragons from the palace; his eldest son Hejinmal, fat by his father's word and wearing glasses, a rare thing
    in a dragon, is sent because his mother thought him better at talking than fighting, is the first frost dragon
    the Sorcerer King meets, and submits at once; Olasird'arc tries to fight the Sorcerer King and is quickly killed,
    and the rest of the frost dragons are made to serve him
    ([Overlord Wiki: Frost Dragon](https://overlordmaruyama.fandom.com/wiki/Frost_Dragon),
    [Dragon Lords](https://overlordmaruyama.fandom.com/wiki/Dragon_Lords),
    [Recapture of Feo Berkana](https://overlordmaruyama.fandom.com/wiki/Recapture_of_Feo_Berkana),
    [AniBase: Olasird'arc Haylilyal](https://anibase.net/en/character/mjrVP/Olasirdarc-Haylilyal),
    [AniBase: Hejinmal](https://www.anibase.net/en/character/mEgMb/Hejinmal),
    [TheTVDB: Frost Dragon Lord](https://thetvdb.com/series/overlord/episodes/9243555),
    [The Cinemaholic: season 4 episode 7](https://thecinemaholic.com/overlord-season-4-episode-7-recap-and-ending-explained),
    [Leisurebyte: season 4 episode 7 review](https://leisurebyte.com/overlord-season-4-episode-7-review/)).
  - **This game's:** the city's layout and everything in it (the books draw no plan of it), the frost dragons' look
    (pale blue and white, glowing eyes, the lord's second pair of horns and crest, the shape of Hejinmal's
    spectacles), their levels and abilities and Frost Breath, Pe Riyuro's level, the band that comes at you and the
    two beasts of Aura's, Pe Riyuro yielding to Aura, Hejinmal carrying the Sorcerer King on his back, the dragon
    lord's three wives, every line, every choice you are given and what it changes, and that Olasird'arc may kneel or
    fall to you. A review of the anime says the Sorcerer King kills two dragons and Shalltear 70,000 quagoa; here
    only Olasird'arc can die, and the quagoa you see are a few hundred.

**Audiences at court**
- **The King and the Emperor receive you in their throne rooms, and you walk in.** Ask at the list: the Royal
  Chamberlain at the foot of Ro-Lente Castle's bridge in Re-Estize, or the Palace Secretary at the palace garden
  gate in Arwintar. If you are received, the gates open: in Re-Estize the portcullis goes up, the doors behind it
  and the palace doors swing open; in Arwintar the gilt garden gate and the pavilion doors. A Royal Guard or an
  Imperial Knight comes out for you and leads you through the grounds to the throne room's doors (he waits if you
  fall behind). Walk up the carpet: when you reach the foot of the dais, the ruler speaks to you. Climb toward the
  throne before then and a guard puts you back.
- **The throne rooms are built.** Re-Estize: the Valencia Palace's whole ground floor, two storeys high, marble with
  a border of gold, a red carpet from the doors, two rows of gilt pillars with lanterns, the Kingdom's red banners
  between the windows, chandeliers, a coffered ceiling, and at the north end, under the keep, a dais with King
  Ramposa III on a throne of gold and red velvet. Arwintar: a hall three storeys high in the middle of the palace,
  walled in marble, a blue carpet, gilt pillars, the Empire's blue banners, and Emperor Jircniv on a throne of gold
  and blue velvet.
- **Who is there follows the story.** At the King's court: Gazef Stronoff beside the throne until he dies (at the
  Katze Plains on day 160, or before if someone killed him), Princess Renner on the dais with Climb below it, the
  Royal Guard down the carpet and nobles along the walls. At the Emperor's: two of the Four Imperial Knights,
  Baziwood Peshmel and Nimble Arc Dale Anoch, at the foot of the dais, Fluder Paradyne beside the throne until the
  Emperor has been to the Tomb (the ultimatum, day 140), Imperial Knights down the carpet and officials. After the
  audience you can speak to them all; each has their own words.
- **Who is received.** Both rulers receive from the 9th hour to the 5th after noon, once a visit, and not the same
  person twice in seven days. The King receives nobles of the Kingdom, mithril-rank adventurers or better, and
  anyone with Crown standing of 30; the Chamberlain wants 300c in gifts. The Emperor receives level 20 or better,
  mithril rank or better, Empire standing of 30, or anyone who has seen the Sorcerer King's Tomb or its master, and
  his secretary takes no gifts. A title alone is nothing to him. Neither lets in an inhuman the realm knows for
  one, nor someone it counts an enemy (standing -20 or lower).
- **What you can ask for, and what comes of it.**
  - Offer your sword to the King (Crown +8), or your services to the Emperor (Empire +8).
  - Be made the next noble rank in person, if a merit petition for it would succeed (the same rules as the noble
    path: level, standing, a deed and the fee). The King knights you with Gazef's sword then and there, with no
    six days' wait for letters patent. If you have already petitioned for that rank, it is granted here and the
    fee is not paid twice. Only the King does this, and only while E-Rantel is still the Kingdom's.
  - Tell what you know of the Tomb, once at each court, if you have seen it or met its master. The King pays
    300c (Crown +6); before the ultimatum his nobles laugh, and Gazef tells them he has met Ainz Ooal Gown. The
    Emperor pays 1,200c (Empire +10), or 2,400c once he has been to the Tomb himself. If you serve or trade with the
    Tomb, it hears of it: favour -30, Nazarick standing -15.
  - Ask for a reward for your service, with standing of 40 or more, once in 30 days: 200c + 40c per level, more
    with more standing (standing -2 for asking).
  - Or ask for nothing (standing +2 with the Crown, +1 with the Empire).
- **Leaving.** Walk out of the grounds, or ask the guard by the doors to see you out; stay two hours after the
  audience and you are seen out. The gates shut behind you. Walk off before you are received and the gates shut
  too, and the gifts stay given. Nothing can be saved during an audience: the gates are opened only while it lasts,
  and no save ever holds them open.
- **What is the books' and what is this game's.** From the books: the King's court in the Valencia Palace inside
  Ro-Lente Castle, Ramposa III's age (about sixty), his thirty-nine years on the throne and how the war broke him;
  Renner, the Golden Princess, and her golden hair; Jircniv's blond hair and amethyst-purple eyes; Fluder's age
  (over two hundred) and his white beard nearly half his height; Baziwood as the only commoner of the Four Knights
  and their acting leader, Nimble as a baron's son the Emperor raised to count; Gazef's meeting with Ainz at Carne.
  This game's: both throne rooms and their layout, the Palace Secretary, every requirement, hour, price and amount,
  everything anyone says, the King's white hair and beard and both rulers' crowns and clothes, Renner's blue eyes
  and gown, how Baziwood and Nimble look, and when Fluder leaves the Emperor's side (in the books he goes over to
  Ainz; here he is simply gone from court after the ultimatum, which is this game's timing).

**The night of the demons**
- **The raid on the eight houses (ten at night, day 57).** If you are in the royal capital, Lakyus of Blue Rose
  stops you in the street with Gagaran, Tia and Tina: tonight the Crown strikes eight houses of the Eight Fingers
  at once, on Princess Renner's list. You choose where you go, and you are taken to the house's door:
  - **With Lakyus and Tina:** a fight with the house's guards (an Eight Fingers captain, two guards and a thug), with
    the two of them beside you as themselves. Win, and the strongroom is already empty, torn open from below. The
    Crown pays 150c (Crown standing +6, karma +10).
  - **With a noble's household men:** the guards are already dead and three imps are carrying the strongboxes out
    through the roof. Two men-at-arms fight beside you (Crown standing +4).
  - **With Gagaran and Tia:** something is in their house already: Entoma of the Pleiades, level 51, eating the
    guards. Evileye drops into the street as it starts, and the three of them fight beside you as themselves (or you
    can run). Win or lose, Jaldabaoth then stands in the doorway and casts **Hellfire Wall** at Gagaran and Tia.
    - **Pull them out of its path:** a chance by your Dexterity and level, shown on the button. Miss, and they die
      and you are burned (to 60% of your health).
    - **Throw yourself in front of them:** they live, always; your party is left at 8% of its health.
    - **Get clear yourself:** they die, as in the story.
    - Saving them: karma +30, Crown standing +10, and the two of them, Lakyus, Tina and Evileye remember it (the
      Tomb's favour -8 if you serve it). Then you can stand with Evileye against Jaldabaoth (level 100; with Gagaran
      and Tia too if they live), hold on, or, if the Tomb counts you as its own, step aside when he tells you to.
      Either way Momon drops into the street, Jaldabaoth withdraws over the rooftops with the maid, and Evileye
      meets the man she will not stop talking about.
  - **Stay out of it,** and the night goes on without you.
  - Wherever you are, the chronicle has the raid, and the house where Gagaran and Tia died. If they died, Lakyus
    raises them within the hour (they are 5 levels lower, once); if you saved them, nobody needs raising.
- **If you are in the royal capital at half past eleven at night on day 57, you see the rest.** A wall of fire rises in a ring
  round a block of the Merchant District, taller than the castle's towers, and you are asked what you do: go to
  the adventurers' line on the East Road below it (you are taken there), stay where you are, or shelter indoors.
  Come into the city while it is still burning (before 02:45 on day 58) and you are asked the same. Come later and
  it is over; you hear of it like everyone else.
- **The wall is only light.** It is a ring 60 blocks across and 46 high, and you can walk through it. Inside, the
  block burns to the shells (the same burned houses the city keeps afterwards), and none of the city's people are
  at home or at work there until it is over.
- **The line.** West of the wall on the East Road: Lakyus, Evileye and Tina of Blue Rose, four adventurers and three
  soldiers of the Royal Army. Gagaran and Tia stand with them if you got them out of the fire; if Lakyus raised
  them, they sit on crates behind the line, too weak to lift a weapon, and say so. Climb, and Brain Unglaus if he is alive, free and not travelling with you, stand with
  them for the first forty minutes, then go in. Each of them has something to say, and it changes as the night
  goes on.
- **The demons.** Ten packs of imps and hell hounds hold the streets inside the wall, worse further in: levels 8 to
  12 at the edge, 12 to 16 further in, 18 to 24 by the centre. They do not wander and do not leave; you go to them.
  Four groups of people the demons have taken (12 in all) sit bound in the road, each watched by a pack. Beat the
  pack, then speak to them, and they run for the line. A pack that beats you does not kill you: you are carried
  back behind the line, hurt.
- **Jaldabaoth** stands in the East Road with two masked maids. Walk up to him and he speaks to you; you can back
  away, ask what he wants, bow (if the Tomb counts you as one of its own: Nazarick standing +3) or attack him. He
  is level 100. Lose, and you wake behind the line with Lakyus healing you; walk up again and he remembers you.
  Beat him and the night ends there: he withdraws, his demons with him (Crown +30, karma +40, the Tomb's favour
  -40), and later the talk of the Kingdom says it was you and Momon.
- **Momon.** At half past one Momon and Nabe come up the East Road to the line; at two Momon goes in and fights
  Jaldabaoth in the road (you can watch it). At a quarter to three Jaldabaoth withdraws, his demons with him, taking
  whoever they still hold, and the flames die. The line stays until dawn.
- **Pay.** When he withdraws, the Crown pays 40c for each tier of every pack you beat and 60c for every person you
  brought out (Crown standing +2, +3 or +4 per pack by how far in it was, +2 per person; karma for both). Shelter and you are paid
  nothing. The journal says how many were saved and how many taken, and the chronicle and the talk of the Kingdom
  say what you did, if you did anything.
- **Saving.** You can save during the night. What you have done is kept, and the night is put back as it stands
  when you load.
- **What is the books' and what is this game's.** From the books (volume 6): on Princess Renner's plan the nobles'
  men and Blue Rose raid eight Eight Fingers houses in one night, and find most of them already emptied; at one,
  Gagaran and Tia fight Entoma of the Pleiades (a maid with insects, and an insect for a face and voice) and are
  losing until Evileye comes; Jaldabaoth then appears and kills Gagaran and Tia with one spell; Momon arrives and
  fights him; Evileye is smitten with Momon from then on; Lakyus raises the two. After that, a demon calling himself
  Jaldabaoth,
  masked, raises a wall of flame round part of the capital, his demons hold the streets inside it, and masked maids
  (the Pleiades, as his demon maids) serve him; the capital's adventurers, Blue Rose among them, hold a line; Momon fights him, and he withdraws; the
  demons carried off goods and people. Jaldabaoth is Demiurge in disguise; Evileye is a small masked spellcaster of
  Blue Rose in a red robe; Lakyus leads Blue Rose. This game's: the hour and every time in the night, which demons,
  how many and where, the people held in the road and freeing them, the Crown's pay and every amount, everything
  anyone says, where everyone stands, the look of both masks (Jaldabaoth's and the maids'), Evileye's mask and
  Lakyus's and Tina's looks, that Momon comes up the East Road, and being able to fight Jaldabaoth at all; for the
  raid: which houses, the fights at the other two, the empty strongroom and the imps, the pay, Entoma's insects and
  what they do, that the spell is called Hellfire Wall here as in the anime's telling, every way you can save
  Gagaran and Tia, and that the raised two sit behind the line (the books do not say where they were). Sources:
  [Wikipedia: List of Overlord (novel series) characters](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters),
  [MyAnimeList: Evileye](https://myanimelist.net/character/132931),
  [MyAnimeList: Lakyus](https://myanimelist.net/character/133400),
  [Overlord Wiki: Evil Lords](https://overlordmaruyama.fandom.com/wiki/Evil_Lords),
  [Bubbleblabber: Overlord "Jaldabaoth" review](https://www.bubbleblabber.com/?p=124559),
  [anibase: Gagaran](https://anibase.net/es/character/mPPW7/Gagaran).

**The capital's own, and working with other teams**
- **Who lives in Re-Estize now.** Gazef Stronoff, Climb, and all five of Blue Rose (Lakyus, Gagaran, Tia, Tina and
  Evileye) live in the capital and keep its hours. You can talk to each of them (see *Deeper conversations*).
  - **Gazef** goes home to the capital on day 4, after Carne. He lives in a house near the castle bridge; the
    household already there keeps it for him. By day he stands at the bridge below the palace gate. He leaves again
    for the muster at the Katze Plains. An old save moves him there when it loads.
  - **Climb** sleeps in the barracks and stands at the gate by day.
  - **Blue Rose** stay at the capital's inn. They spend the morning there, the day in the market and the evening at
    the inn again. Some mornings they go off on a job of their own for two to four days, and then nobody can find
    them in the city. They never do that in the days of the demons.
  - On the night of the demons none of them is also at home or at work. They are on the line, or (Gazef) in the
    palace. Likewise, nobody is drawn twice while they stand in an event or at court.
  - After the raid, unless you got them out of Jaldabaoth's fire, Gagaran and Tia have been raised from the dead
    and are 5 levels lower, once. They say so. If you saved them, they say that instead.
- **Sparring with Gazef or Climb.** Ask either of them by day (08:00–18:00) for a practice bout, once a day each,
  when you are not badly hurt. It is you alone, to the first to yield; nobody dies.
  - Win, and they remember it (and say so).
  - A bout teaches 30% of what the same fight would. It counts for no kills, no bounties and no slain count, and
    Gazef's treasures never drop from one.
- **Teams ask you along on their jobs.** The Swords of Darkness, Kralgra, Rainbow, Heavenly Wolf and Blue Rose may
  want another blade on a job; you cannot talk a team into one. (For your own fights you can commission one of them:
  see below.) There are two ways it happens:
  - **They ask you.** Some mornings a team that has met you asks you to its face. Your plate must be no more than one
    rank below theirs. Blue Rose also ask anyone who stood on their line the night of the demons. The journal tells
    you, and for three days any of them will put the job to you when you talk to them. Turn it down, and they think
    a little less of you.
  - **They pin it to the board.** Some mornings a team posts the job on the E-Rantel board for anyone to share. It is
    marked with the team's name and your half of the purse; press *Join them*. Blue Rose never post there.
  - Either way it is a real fight from the board's own kinds (a bounty or a place to clear), from the two highest
    ranks the team takes.
  - The Swords of Darkness ask nobody until the night at the Bareare shop is behind them. A team that is away, hurt
    or already out with you asks nobody.
- **Out on the job together.**
  - **Who comes:** every member of the team. They follow you as themselves, from city to city, and you can talk to
    them on the road. One of the things you can say sends them home, and they remember it.
  - **Fighting:** they stand beside you in every battle, under their own control. Each fights with their own build:
    Lakyus with Kilineiram, Gagaran with Fel Iron and Gaze Bane, and Evileye as a vampire spellcaster. A story piece
    that is already yours, they fight without.
  - **Experience:** they take their part of what a fight teaches.
  - **Falling:** a member who falls goes home to mend for two days, and the rest go on. If you go down, they carry
    their hurt home and the job is over.
  - **Reporting:** they take half the purse, and you keep 60% of the guild points. The team's fame grows, and they
    remember a job split fairly. A failed job sends them home thinking less of you.
  - **Racing:** no rival team races you for a job you are on with a team.
  - **One team at a time.** A joint job taken while you are out with another team is yours alone, with all of its
    pay.
- **Commissioning an adventurer.** The strongest of the guild will fight beside you for a number of battles you pick
  (1, 3, 5 or 8), paid up front: Igvarge of Kralgra (level 22), Moknach of Rainbow (21) and Belliba of Heavenly Wolf
  (21) in E-Rantel, Ilse Morrow of the Lantern Wardens (14), and in the royal capital Lakyus, Gagaran, Tia, Tina and
  Evileye of Blue Rose. Ask any of them *"Would you fight beside me for a while?"* They lay out their terms, each
  marked as met or not, and the price; you pay only if they take it.
  - **What they look at:**
    - **Your plate.** Igvarge wants gold, unless you have killed a troll, beaten Brain Unglaus or broken the Death
      Contract. Moknach wants silver, or charges half again. Ilse wants iron. Lakyus wants mithril, or a debt she owes
      you (her friends saved from Jaldabaoth, or you stood on the line the night of the demons). Gagaran wants gold, or
      strength (STR 16) or a drinking match won against her, which also takes 40% off.
    - **Your name.** Most will not work for someone with a dark name (karma) or a bounty. Lakyus wants a good name.
      Gagaran minds only a lot of blood, or a big bounty. Belliba minds a dark name and the E-Rantel guards being
      after you, but not a bounty elsewhere. Tia and Tina ask nothing about your name at all.
    - **What you are.** Nobody fights beside a monster they can see (more than 30% showing); a disguise works. For
      some races no disguise is ever enough: a ghost (you can see through it), a Death Knight or a succubus, a naga,
      birdman or frost giant, a dragon, and just barely an orc, lizardman, troll, quagoa or zern. Lakyus sees the dead
      through any disguise. Evileye, undead herself, charges the dead a third less.
    - **Who you are to them.** Anyone who dislikes you refuses; anyone who likes you takes 10% off. Belliba has to
      get on with you (talk to him, or Charisma 13). Ilse refuses while the Lantern Wardens hold a grudge, and takes a
      quarter off if they respect you. Evileye works only on Lakyus's word: commission Lakyus first, or save her
      friends. A sharp mind (INT 14) takes a fifth off her price.
    - **Your talk.** Charisma and Persuasion bring the price down, more with some than others. Igvarge is not moved
      by talk at all.
    - **The gap.** Hiring someone far above you (more than 10 levels) costs more, up to 40%: they will be carrying you.
  - **On their terms, after you pay:**
    - They follow you everywhere (not into the Tomb) and fight in every battle you are in, except a duel, under their
      own control, with their own build and gear.
    - A fight against a boss counts as two battles, except for Igvarge and Gagaran, who want the glory.
    - Moknach will not stand in a fight against anything 10 or more levels above his own. He stays out, and it is
      not counted.
    - Belliba takes a fifth of the coin from every fight he is in.
    - One who falls goes home to mend for two days, and the contract ends. What you get back for the battles not
      fought depends on who: everything (Ilse, Lakyus), 80% (Moknach), half (Belliba), or nothing (Igvarge, Gagaran,
      Tia, Tina, Evileye). Letting one go early on the road is the same.
    - A contract ends after its battles, or after 10 days, whichever is first. At most two at once.
    - **Experience:** they take their part of what a fight teaches, like a team out with you, so you get less.
    - While Ilse is with you, the Lantern Wardens race nobody for a job and lay no ambush.
- **What is the books' and what is this game's.**
  - **From the books:**
    - Blue Rose is the Kingdom's adamantite team, all women, led by Lakyus, who wields Demon Sword Kilineiram.
    - Evileye is a vampire who was once called "Landfall".
    - Tia and Tina are twins, once assassins of the Ijaniya.
    - Gagaran and Tia are killed by Jaldabaoth and raised by Lakyus, and lose strength by it.
    - Climb is Princess Renner's guard, in the white armour she gave him. He has no talent, and Gazef trains him.
    - Gazef keeps a house in the capital, where Brain Unglaus stays for a while.
  - **This game's:**
    - every level and class build, and every piece of gear the books do not name;
    - where each of them lives and stands, and their hours;
    - everything anyone says;
    - Tia's look and Gagaran's model;
    - Gazef's going home on day 4;
    - the 5 levels lost, and Blue Rose's jobs away;
    - sparring at all, and that it is once a day;
    - every rule of teams asking and sharing: who asks, how often, the half share, the 60% of points, the fame, two
      days to mend.
  - In the books Gazef dies in a duel with the Sorcerer King on the Katze Plains. Here he does too, if he lives that
    long.
  - Sources:
    [Wikipedia: List of Overlord (novel series) characters](https://en.wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters),
    [MyAnimeList: Lakyus](https://myanimelist.net/character/133400),
    [anibase: Lakyus](https://anibase.net/en/character/1qpqw/Lakyus-Alvein-Dale-Aindra),
    [MyAnimeList: Climb](https://myanimelist.net/character/133398),
    [anibase: Climb](https://anibase.net/de/character/lNPoR/Climb),
    [MyAnimeList: Gazef](https://myanimelist.net/character/116317),
    [anibase: Gazef](https://anibase.net/en/character/ma5Az/Gazef-Stronoff),
    [MyAnimeList: Brain](https://myanimelist.net/character/118347),
    [Overlord Wiki: Re-Estize Kingdom](https://overlordmaruyama.fandom.com/wiki/Re-Estize_Kingdom).

**Deeper conversations** (`js/data/convos.js`, `js/game/convo.js`)
- **"Let's talk."** Thirty-seven of the story's people have topics of their own: Enri, her sister Nemu, Nfirea and
  Lizzie Bareare, Brita, Pluton Ainzach, Momon and Nabe, Peter and Ninya of the Swords of Darkness, Gazef Stronoff,
  Climb, all five of Blue Rose, Lupusregina, Zaryusu and Crusch, and, once they are in your guild, Brain Unglaus,
  Clementine, Hamsuke and Zenberu; Foresight (Hekkeran, Imina, Roberdyck, Arche) and Gondo Firebeard talk both at
  home and in your guild. The option shows how many topics are new to you. Party members offer it on their own
  screen, and Blue Rose or the Swords of Darkness offer it on the road while you work a job with them.
- **The ones met only in their own places.** The Sorcerer King talks in the Throne Room once your audience is over
  (about the forty-one banners, what he wants with this world, and his servants), unless you defied him there; on the
  road to Feo Berkana he talks about runes and, afterwards, the dragon lord. Princess Renner talks at court once her
  father has spoken (Climb, the law against slavery and the Eight Fingers, Lakyus, and the night of the fires once it
  has happened). Sebas talks on the Ninth Floor (Touch Me and Demiurge, humans, and Tuare once she is in the Tomb);
  Aura and Mare on the Sixth (their maker, her beasts, Shalltear; his hills over the walls and the Ring, his sister);
  Cocytus on the Fifth, in the clipped way he speaks everywhere in this game (his sword and his maker, the lizardmen
  once they have submitted, and what makes a warrior); Albedo in the Throne Room (the master, Tabula Smaragdina, and,
  only to one who serves or whom she likes, the ones who left). Aura and Shalltear talk on the road to Feo Berkana
  (Shalltear about Peroroncino, about Albedo, and, only to one she likes or who serves, about her fight with the
  master once it has happened). Their talk comes in the same window as everything else said there, and a small
  record of each of them is kept in your save, so what was said stays said.
- **Several exchanges deep.** A topic is a small tree: they say something, you answer one of two or three ways, and
  they answer that. Every character has a topic at least three exchanges long; more than ten have one of four or
  more. You can change the subject at any point.
- **Topics open as the story goes.** Enri talks about her family only after the raid on Carne, and about her goblins
  only once she has blown the horn; Gazef asks about the knights at Carne and talks about the court in the capital;
  Brain talks about the cave only if he saw Shalltear there. Some topics wait until they like you well enough, and
  say so, greyed out ("you don't know each other well enough yet").
- **What you say matters, once.** Kind or blunt answers raise or lower how they feel about you and how far they trust
  you, and they remember it. Each answer counts once: asking again changes nothing. A persuasion or insight check
  (Brita and the cave, Climb and his princess, Evileye's mask, arm-wrestling Gagaran) is tried once and stays as it
  fell.
- **One conversation opens another.** Tease Enri about Nfirea and he has something to ask you; tell Lakyus you know
  the Swords of Darkness and Peter gets her message; tell Gazef that Brain is in your guild and Brain gets his. If
  you met Tuare in the capital, you can tell Ninya their sister is alive. Arche's Talent shows her what you are:
  nothing, a caster, or something that makes her step back. What was said goes with a person into your guild.
- **Talk that turns into doing.** A few answers close the conversation and start a scene right where you stand
  (`js/game/scenes.js` `s_talk_*`). These scenes are this game's own; none of them happens in the books.
  - **Enri's goblins at their drill.** At Carne in the daytime, Enri takes you to watch Jugem drill the troop, and
    Jugem offers you a bout with wooden blades, first to yield. It is a real spar against his level and leaves
    nobody dead. Beating him in front of the troop is remembered by both of them.
  - **Nfirea's workbench.** In the daytime, Nfirea lets you brew. The chance rests on your Alchemy and Intelligence
    and is shown on the option. Success gives you two minor healing potions, or one healing potion at Alchemy 15+.
    Failure burns your hand. Either way it takes an hour and teaches you some Alchemy. If you carry one of the red
    potions, he asks to keep it to study.
  - **A drinking match with Gagaran.** In the evening, mug for mug, for the price of the drinks or a stake of 5s or
    2g. Each round shows your chance to keep the mug down, which falls each round and rises with your Constitution.
    Gagaran's chance falls more slowly. Whoever goes under first pays. Going under costs you four hours on the floor.
    The undead cannot drink.
  - **A bout with Brain.** Once he is in your guild, Brain will cross swords with you: live blades stopped short,
    against his full level.

  Each scene happens at most once a day. A bout is not offered while you are below half health. If a scene cannot
  happen yet, its option is greyed out with the reason.
- **Canon** (what each of them knows and is; every line they say is this game's own):
  - Ninya's sister was taken by a noble while they were villagers, and the light novels give her as Tuare
    ([anibase: Ninya](https://anibase.net/en/character/46Mwa/Ninya),
    [MyAnimeList: Ninya](https://myanimelist.net/character/119081)).
  - The Swords of Darkness took their name from the four Swords of Darkness of the Black Knight of the Thirteen
    Heroes, one of which, Kilineiram, Lakyus carries
    ([Overlord Wiki: Black Knight](https://overlordmaruyama.fandom.com/wiki/Black_Knight),
    [Overlord Wiki: Kilineiram](https://overlordmaruyama.fandom.com/wiki/Kilineiram)).
  - Evileye is a vampire, Landfall, once of the Thirteen Heroes; she joined Blue Rose when Rigrit Bers Caurau, who
    wanted to retire, bet that Blue Rose would beat her, and they did
    ([anibase: Evileye](https://anibase.net/fr/character/1XOMQ/Evileye),
    [anibase: Rigrit](https://anibase.net/en/character/1bdXX/Rigrit-Bers-Caurau)). That the Thirteen Heroes
    gathered strong people of many races comes from a fan encyclopedia
    ([bilibili](https://www.bilibili.com/opus/660078349630046217)); that "the songs remember the humans" is this
    game's reading of it.
  - Tia and Tina were among the leaders of the assassins' guild Ijaniya, sent to kill Lakyus, and joined her; the
    Overlord Wiki makes them triplets with Tira, which MyAnimeList does not
    ([Overlord Wiki: Tia](https://overlordmaruyama.fandom.com/wiki/File:Tia_Twitter_B.png),
    [MyAnimeList: Tina](https://myanimelist.net/character/159249)).
  - Brain lost to Gazef in the final of the royal tournament
    ([anibase: Brain](https://anibase.net/fr/character/l9eAn/Brain-Unglaus),
    [Overlord Wiki: Realm of Heroes](https://overlordmaruyama.fandom.com/wiki/Realm_of_Heroes)).
  - Brita's scouting party met Shalltear instead of bandits; she threw Momon's red potion, it hurt Shalltear, and
    Shalltear let her live ([Overlord Wiki: Brita's Adventurer Team](https://overlordmaruyama.fandom.com/wiki/Brita%27s_Adventurer_Team),
    [anibase: Brita](https://anibase.net/en/character/mRWXM/Brita)).
  - Clementine was the Ninth Seat of the Black Scripture and stole the Crown of Wisdom
    ([MyAnimeList: Clementine](https://myanimelist.net/character/119087)); her brother Quaiesse Hazeia Quintia is
    in the Black Scripture, by fan sources that disagree on his seat
    ([Overlord Wiki: Miko Princess of Earth](https://overlordmaruyama.fandom.com/wiki/Miko_Princess_of_Earth)).
  - Hamsuke wants to find another of her kind, for the line to go on
    ([MyAnimeList: Hamsuke](https://myanimelist.net/character/128570)).
  - Zaryusu won the right to carry Frost Pain, one of the four treasures of the tribes, from the Sharp Edge's chief
    in the old war, and brought fish farming home from his travels; his brother Shasryu is the Green Claw's chief
    ([MyAnimeList: Zaryusu](https://myanimelist.net/character/132824),
    [anibase: Zaryusu](https://anibase.net/en/character/4kL9X/Zaryusu-Shasha)).
  - Arche's little sisters are the twins Ureirika and Kuuderika, and her Talent judges the magical strength of
    those she sees ([Overlord Wiki: Furt Family](https://overlordmaruyama.fandom.com/wiki/Furt_Family),
    [MyAnimeList: Arche](https://myanimelist.net/character/163987/Arche_Eeb_Rile_Furt)).
  - Nemu is Enri's younger sister; Ainz Ooal Gown saved the two of them from the Theocracy's knights at Carne, and
    their parents died in the raid (this game lets you save them); Nfirea loves Enri, who does not notice
    ([MyAnimeList: Nemu](https://myanimelist.net/character/116307/Nemu_Emmot),
    [anibase: Nemu](https://anibase.net/en/character/4kL9e/Nemu-Emmot),
    [TVmaze: Battle of Carne Village](https://www.tvmaze.com/episodes/280768/overlord-1x03-chapter-3-battle-of-carne-village)).
  - Ainz keeps the name of the guild so that any of his friends who came to this world might hear it; Demiurge reads
    a deep plan into everything he does; the frost dragons' lord called himself a Dragon Lord without being one, and
    Ainz wants the runecraft the dwarves have let decline (the canon cited under Feo Jera and Feo Berkana above).
  - Renner found Climb as a street child and keeps him by her; she proposed the end of slavery in the kingdom, is
    far cleverer than the court believes, and had made her bargain with Demiurge before the night of the fires
    ([MyAnimeList: Renner](https://myanimelist.net/character/132826),
    [Epicstream: Is Renner evil?](https://epicstream.com/article/is-princess-renner-evil-in-overlord),
    [The Outer Haven: Overlord vol. 8](https://www.theouterhaven.net/2018/11/overlord-vol-8-review)).
  - Sebas was made by Touch Me, the guild's strongest, whose rule was that helping someone in trouble is only natural;
    Demiurge was made by Ulbert Alain Odle, who did not get on with Touch Me, and the two servants carry that on; Sebas
    took in Tuare in the Royal Capital at the risk of the master's trust
    ([MyAnimeList: Sebas](https://myanimelist.net/character/116279),
    [anibase: Sebas Tian](https://anibase.net/en/character/4W3jA/Sebas-Tian),
    [MyAnimeList: Ulbert](https://myanimelist.net/character/128577/Ulbert_Alain_Odle)).
  - Albedo was written by Tabula Smaragdina, and Ainz changed the last line of her settings to make her love him; she
    resents the Supreme Beings who left him
    ([Wikipedia: List of Overlord characters](https://Www.Wikipedia.org/wiki/List_of_Overlord_(novel_series)_characters),
    [anibase: Albedo](https://anibase.net/en/character/1JQMD/Albedo)).
  - Cocytus was made by Warrior Takemikazuchi and carries his weapons; he fought Zaryusu at the lake, asked that the
    lizardmen be ruled rather than wiped out, and daydreams of training the master's heir
    ([Overlord Wiki: Cocytus](https://overlordmaruyama.fandom.com/wiki/Cocytus),
    [Overlord Wiki: Warrior Takemikazuchi](https://overlordmaruyama.fandom.com/wiki/Warrior_Takemikazuchi)).
  - Aura and Mare were made by Bukubukuchagama, Peroroncino's elder sister; Aura is a beast tamer and Fenrir (Fen)
    is hers; Mare hid the Tomb's walls under earth and was the first given a Ring of Ainz Ooal Gown for it
    ([Overlord Wiki: Great Tomb of Nazarick](https://overlordmaruyama.fandom.com/wiki/Great_Tomb_of_Nazarick),
    [Overlord Wiki: Episode 2](https://overlordmaruyama.fandom.com/wiki/Overlord_Episode_02),
    [anibase: Mare](https://anibase.net/de/character/l82bz/Mare-Bello-Fiore)).
  - Shalltear was made by Peroroncino, ends her sentences with "de arinsu", calls Albedo a gorilla (they are rivals
    for the master), and does not remember the fight with him after she was mind-controlled
    ([anibase: Shalltear](https://anibase.net/en/character/lVV83/Shalltear-Bloodfallen),
    [MyAnimeList: Albedo](https://myanimelist.net/character/116275)).
  - The rest (Enri's horns and goblins, Nfirea's Talent and the red potion, the Crown of Wisdom, Gazef at Carne,
    Climb and Renner, Sebas, Foresight, Gondo's runes) are the canon already cited in the sections above.
- **This game's:** every line; which topics there are and when they open; how much an answer moves someone; the
  checks; the cross-topics; Nfirea finding the courage to speak to Enri (a journal line and a flag, not a scene);
  what Arche sees at which level; Lizzie's "third-tier" (not checked against a source); Zaryusu and Crusch's
  marriage after the war; and every detail of a past that a source above does not give. Of the newer ones: Nemu's
  water-carrying and what she says of Enri at night; Ainz's half-admitting that he has not planned everything; Renner
  letting slip what she is (the story shows it to the reader, not to a stranger at court); Sebas and Tuare's singing;
  Albedo not saying what the last line was; Cocytus's clipped capitals (this game's way of writing his stiff speech);
  Bukubukuchagama sitting with the twins; Mare softening the ground under his sister's fights; and Shalltear meaning
  to be there when her mind's thief is found.

**Guild base**
- Build rooms in your guild's property: barracks (+1 companion in your party), workshops (+25% from members working
  at the base), infirmary, training yard (idle members gain experience), contract office (idle members earn coin and
  guild reputation) and vault (your chest cannot be robbed; the treasury earns interest). Rooms cost upkeep every day
  and stand empty if you cannot pay.
- **The rooms are dug out under the house.** A stair goes down from the floor of your guild's house to a carpeted
  hall with six arches; each room you build is opened up and furnished (bunks and lockers, cots and remedies, a forge
  and alchemy bench, a sanded yard with dummies and butts, a desk and contract board, strongboxes), and a room you
  cannot pay for goes dark. Arches still bricked up carry a sign with the cost. Members work in the room for their
  job by day and sleep in the barracks bunks; the strongbox opens the treasury and the desk the guild's ledger.
- **Or seat the guild on your land.** From the Guild tab or the Land tab you can move the guild's seat from your
  house in town to the manor house on your land, and back. On the land each room is a building of its own on a lot
  (see below), built with materials as well as coin. The rooms under the house stay there, empty, and are the
  guild's again if the seat comes back.
  - **The Base tile is the road there (#361).** With the seat on your land, the Guild tab's Base tile reads "tap to
    travel there · N hours", and a tap sets out for the land as the Land tab's Travel button does (the same hours on
    the road, and only from the borderlands). On the land, or where you cannot set out from, a tap shows the base
    and why.

**Your land**
- **A charter for land.** The Mayor of E-Rantel (Panasolei) and the city's clerks sell charters for tracts beyond
  the borderlands where nobody has built yet: "Is there land to be had beyond the borderlands?". There are three
  sites, one to a person: meadowland on the Kingdom's frontier (80 gold; wheat does half again as well, timber,
  stone and iron worse), a clearing on the edge of the Great Forest of Tob (70 gold; timber, herbs and mushrooms
  do far better, raids come more often), and hill country under the Azerlisia Mountains (100 gold; stone and iron
  do far better, farms poorly). Shunned races pay half again if the clerk has seen what you are.
  - **Monsters need a good name first.** A player of a feared or shunned race (a goblin, an orc, a lizardman, a
    vampire, a skeleton...) is sold no charter, disguised or not, since the charter names what you are. The office
    sells one only when the city will vouch for you: karma 150 or more, standing 40 or more in E-Rantel, a silver plate
    or better from the Adventurers' Guild, and no bounty on you there. The clerk lists what is still missing, and the
    charters stay greyed out until then. People and angels are sold one as before.
- **It is a map of its own, off the borderlands map.** The Land tab of the menu has "Take the road to your land"
  (six hours, or four with a horse of your own once stables stand there), and on the land, "Take the road back to
  the borderlands". You can also walk out along the road west. Time passes on
  the road. You come back to where you left the borderlands. Saves keep the land, everything on it, and where you
  stood on it. Your land is part of your save, not shared with anyone; the game is built so that, when it has more
  than one player, each would hold land of their own.
- **24 lots along two roads and two lanes, round a square** with a statue, lamps, benches and a signpost. Each empty
  lot has fence posts at its corners and a sign: read it, or open the Land tab, and pick a lot to build on.
- **Twenty buildings to choose from**, in four groups, plus a palisade:
  - Home and people: the **manor house** (40 gold plus 60 wood and 40 stone, 4 days; the first thing you must
    build; two storeys, beds and chests that are yours, the seat of the land; it counts as your home), **tenant
    cottages** (up to 8; each family is 4 more hands to work the land), a **chapel** (everything the land makes is
    a tenth more) and **stables** (the road takes 4 hours with your horse).
  - Work: **farmsteads** (24 wheat a day), **lumber camps** (14 wood), a **quarry and mine** (18 stone and 3 iron
    ore; a stepped cut into the rock you can climb down into), **herb gardens** (Enfine herb and mushrooms), a
    **smithy** (smelts 8 iron ore from the store into 4 ingots a day; its forge is yours to use), a **still-room**
    (brews 2 minor healing potions a day from the store's herbs; its alchemy bench is yours to use), a **mill and
    bakery** (24 wheat into 16 loaves), **storehouses** (600 more room in the land's store each) and a **market hall**
    (sells up to 4 gold of the store's surplus a day at four-fifths of its worth, keeping back what the land needs).
  - Defence: **watchtowers** (up to 4; a stone tower with a stair up its side to a lookout under a slate roof; each
    makes a raid 40% less likely) and the **palisade** (18 gold and 200 wood, 5 days: sharpened logs round the whole
    settlement with gates on the road; raids half as likely).
  - The guild: **barracks, infirmary, workshops, training yard, contract office and vault**, each the guild room of
    that name (same price, level and effect as under a house), built only while the guild's seat is on your land.
  Each building shows what it costs, what materials it takes, how many days it takes, the hands it needs and how
  many may stand. You pay when you order it. The builders take the materials from the land's store and buy in
  whatever it lacks at three times its worth. While it goes up you see foundations, log scaffolds at the corners
  and stacked materials on the lot; when it is done the finished building stands there and the journal says so.
  **Hire workers** (on the lot of a building going up, and on the palisade in Works), as the lair's Hire hands: a
  crew from outside finishes it at once, for three times the building's price for what is still to build (a manor
  just ordered: 1p 20g; half built, half that). The confirmation says when it would stand for nothing more.
  You can pull a building down (not the manor while the guild sits in it).
  **Pictures.** Every building you can order has a picture of it finished on its tile, the lot cards show a small one
  of what stands or is going up there, a lot being built shows the building as it will be when it is done, and the
  palisade has one in Works. They are the land's own blocks: the same building the land puts up on a lot. The lair's
  rooms and the guild's rooms have pictures too: small rooms cut open and furnished with what they hold (beds in the
  sleeping dens and the barracks, racks and armour stands in the armoury, chests and coin in the hoard, bars in the
  cells, a timbered passage for the back tunnel, dummies and targets in the training yard). Each is drawn once, as
  it is first needed, and kept on the device.
- **Hands and wages.** The manor's household is 2 hands and each cottage 4. Working buildings take their hands in
  lot order; one without enough stands idle, and the Land tab says which. Each hand at work costs 3 copper a day.
  If you cannot pay, nobody works until you can.
- **The land's people** *(invented for this game, as the land is)*. The hands are people, with names, who live
  there and walk about it:
  - the manor brings a **steward** and a **housekeeper**, who live in it and keep it;
  - each finished cottage brings a **family of four** with one surname: a husband and wife, their grown son or
    daughter, and the husband's brother or sister. They move in the day it is finished (the journal names them), and
    when you pull a cottage down its family leaves; a new cottage brings a new family;
  - each morning they go to the building that needs their hands (the farmhands into the fields, the woodcutters to
    the lumber camp, the quarrymen to the rim of the pit, the smith to the forge...), home at midday, out on the
    lanes and the square in the evening, and to bed. Anyone with no building to work stays round the cottage;
  - talk to them: how the work goes, their family (who knows the others as wife, son, sister-in-law, uncle...), and
    from the steward how the land stands: people, hands, wages, idle buildings, the store, the raids. They greet you
    as their lord or lady, and what they say follows their work, the season, unpaid wages and the raids;
  - unpaid wages cost their goodwill day by day; paid, it comes back slowly. The Land tab lists them all, with their
    work and how they feel about you.
  - **They live their lives.** Each has an age (a family's couple in their thirties or forties, their grown child
    about twenty, the youngest about eighteen; the steward about sixty). Everyone of sixteen and over works, until
    they grow old (a human at about 52: grey, and works no more; the household keep the house whatever their age).
    From 85% of their span they may die of age, and their husband or wife is widowed. An unmarried man and woman of two
    families may marry, and one moves into the other's cottage if it has room (six to a cottage). A married couple may
    have children (until the wife is 44), born in their cottage and growing up there (baby, child, youth) the way your
    own do; at sixteen they work, and once grown they are tenants of the land in their own right. When a cottage's
    family have all died or moved away, a new family comes to it. The journal tells you of each wedding, birth, death
    and new family, and the Land tab counts hands by who is of an age to work.
- **The land's store.** What the land makes goes into its store (300 goods, plus 600 for each storehouse); open it
  at the first chest in the manor or at a storehouse's chest. When it is full, the rest is wasted and the journal
  tells you once.
- **Raids** *(the bands are invented)*: 4% to 6% a night by site, less for each watchtower, the palisade and each
  guild guard living there; the Land tab shows the chance as it stands. Bandits come off the frontier road to the
  meadows, goblins (archers, a shaman, now and then an ogre) out of the forest, goblins, ogres and bandits down from
  the hills: three of them at first, up to seven, and tougher, as the land grows.
  - **While you are away** they carry off 30% of each stack in the store, unless the guild's vault stands on the
    land.
  - **While you are there** they come that night (or wake you), shouting from the road in, with their level and
    danger shown. **Go down to the road and meet them**: you stand on the road inside the gate, the guild's guards
    who live on the land and up to three of your people (spare hands first, never the household, nobody hurt or who
    dislikes you) come running to stand either side of you, and the band comes up the road from the west at a run.
    They fight as themselves in the battle. Beat them off and nothing is taken, and your people remember who stood
    with them; anyone of theirs who falls is hurt for three days, not killed. Lose, run, or keep clear of the band,
    and they get into the store. **Bar the doors** and they take their share, and your people think less of you.
    Leave for the borderlands before they come and they come anyway.
  - **Sieges.** Once ten buildings stand, half the raids are sieges: two bands, one up the road and another over the
    fields from the east, a little behind it. The warning says so. **Hold the square** and you stand by the statue
    with up to five of your people and the guild's guards; the first band comes in from the road at once and the
    second arrives over the fields a few turns later. The household, the old and the young (not babies) are in the
    square with you, and the raiders cut down anyone they reach: whoever falls is dead, their husband or wife widowed.
    Beat both bands off and nothing is taken. Lose, or bar the doors, or be away, and the store is looted and they set
    a workplace alight (a farm, the smithy, the market...): it stands burnt and is built again on its own, without
    cost, in half the days it took to build. The journal tells you when it is rebuilt.
- **Your people live there.** With the guild seated on your land, its members live in the barracks (the manor
  until it stands) and work in the building for their job by day; a guard with no vault to mind keeps watch at the
  foot of a watchtower, or by the road in. With no house in town, the manor is your home: you can train and
  commission workers, they work there, and what they make goes into the land's store. You sleep in the manor's
  beds (the well-rested bonus at home), and companions you send home while you are on your land wait at the
  manor's door.
- **Too big for a door (#364).** Hamsuke, and anyone else built on her scale (a horse, a Soul Eater, a dragon), never
  goes indoors. As a member of your guild on your land she sleeps, rests and works out on the open grass inside the
  palisade, north of the lots if her building stands in the north half and south if in the south half, clear of the
  lanes and of every door. She takes no bed in the barracks. Away from your land she waits in front of the building,
  four cells to the side of its door. With you in the party, she waits outside when you go into a building, three
  cells out from where you went in and four to the side, and follows you again when you come out.
- **Your spouse can live there.** Once the manor stands, ask your spouse to come and live with you at the manor on
  your land (or back to the house in town: they go where you ask, and your children with them). Married with no
  house in town, your spouse moves straight to the manor. A spouse at the manor keeps house there: out on the
  lanes in the morning, home by dark, a meal in the land's store each day, and a child can come of nights you sleep
  there together. You cannot pull the manor down over your family's heads.

**Sound and look**
- People are built the way Trap Trick's are (its townsfolk builder, `js/render/people.js` and `vox.js`, ported from
  Mikale4/trap-trick): 2.4 cm voxels with ambient occlusion, painted eyes with lashes and catch-lights, sculpted hair,
  clothes with seams, folds, trims, belts and pouches. `js/render/folk.js` extends it to every race and class here:
  pointed ears, tusks, lizard snouts and tails, horns, feathered wings and halos, skeletons, insect and construct heads,
  a werewolf's ears and brush, a dragonoid's scales, a slime's dripping gel, a dullahan's high collar, a brain eater's
  feelers, an ogre's brow, a minotaur's bull head, a troll's nose, a beastman's cat's head, a bafolk's goat's head, a
  birdman's beak and talons, a naga's serpent body, a frost giant's rime, a quagoa's snout and claws and a zern's
  chitin;
  mail, plate (pauldrons, couters, greaves, tassets), leather, furs, robes and a maid's uniform; closed helms, hoods,
  cowls, masks and crowns; capes; and weapons and shields at the same scale. They walk with knees and elbows. Weapons
  are held the way they are used: staffs and bows stay upright in the fist, spears and halberds stand upright at rest
  (out in front of the shoulder, the butt on the floor, the hand on the shaft) and are levelled at the foe in a fight, and greatswords and greataxes ride on the shoulder when walking. In a fight
  both hands go on a two-hander's grip or a pole's shaft, and a shield hand stays on its shield. Monks' fist weapons
  show as knuckle wraps. A katana has a silk-bound hilt, a round guard and a curved blade, and takes both hands
  without a shield. A musket (walnut stock, brass bands, lock and ramrod) is carried muzzle-up and shouldered to
  fire. A pistol is aimed at arm's length. Brain Unglaus carries a katana.
- Ainz is drawn from his official design: black hood with a gold rim, cracked skull with red pin-point eyes, gold
  gorget, robe open over his ribs and the red orb, violet stoles, white shoulder armour with horns, bell sleeves,
  ringed bone fingers and the Staff of Ainz Ooal Gown. Masked, he wears the Mask of Envy and gauntlets.
- The Dark Young on the Katze Plains is a detailed model (`js/render/horror.js`), about 6.7 m tall. It has a trunk of
  twisted tentacles, goat legs with cloven hooves, toothed mouths and a writhing crown. Its arms lash, its mouth
  gapes, its legs stamp and it topples when it dies.
- Animals are built at the same scale (`js/render/beasts.js`): grey, brown and dark wolves with pale bellies and
  amber eyes; shaggy dire wolves with raised hackles; bristle-backed boars with tusks; bay, chestnut, dapple-grey and
  black horses with blazes, socks, bridles and saddles; the soul eater's bones, tattered hide and caged soul; the
  Wise King of the Forest, silver-white with a serpent's scaled tail; and the skeletal dragon, a dragon's bare bones
  on four legs, with a long neck and tail of vertebrae, an open ribcage with violet negative energy burning in it,
  wing-bones half spread with rags of membrane, and a horned skull with cold lights in its sockets (the colours and
  proportions are this game's). They trot with knees and hocks that fold, open
  their jaws to bite, and fall onto their side when they die. "Detailed models" in Settings switches people and
  animals back to the old blocky models.
- **Bodies that change** (owner's request: racial classes should show the race's evolved model): a human, elf, dark elf,
  dwarf, goblin, werewolf, dragonoid, slime, vampire, skeleton, zombie, ghost, angel, fallen angel or automaton who takes
  a racial class above the race's first takes on its body: a Blood Knight's spiked, glowing arms and blood-red mantle, a
  True Vampire's wings and crown, a Wyrmling's horns, wings and tail. Your own colours, clothes and weapons stay on it. The
  tile of a racial class on the level-up screen shows you in that body before you choose. With several such classes you
  stand in the one furthest along. "Evolved bodies" in Settings keeps the body you made instead. (The shapes are this
  game's own.)
- **The greater dragons** (owner's request: the dragons who have risen above the rest get a grander, bigger body):
  Olasird'arc Haylilyal, lord of Feo Berkana's frost dragons, Tsaindorcus Vaision, the Platinum Dragon Lord, and a
  dragon you play once it is a Dragon Lord. A third bigger and heavier everywhere than a frost dragon, with its
  wings raised over its back and half spread (three long fingers, the membrane scalloped between them), a long
  arched neck, a heavy skull under three pairs of horns with a frill of spines at the jaw, armoured plates down the
  spine, thick legs with four claws to a foot, and a long tail ending in a spade. Olasird'arc in his hall stands
  about 5.3 m tall, three times a man and twice the height of his wives and of Hejinmal; Tsaindorcus about 6.4 m,
  his scales with a metal's shine. (Before, the Platinum Dragon Lord was drawn smaller than one of Olasird'arc's
  wives.) The shapes are this game's own. It is a Detailed model: with Detailed models off every dragon is the old
  blocky beast, and a Dragon Lord you play keeps a young dragon's body.
- **Colours: Vivid or Legacy colours** (Settings; Vivid unless you choose otherwise). It changes how people,
  monsters, animals and held things are shaded. The land and buildings look the same either way.
  - **Vivid** shades each face the way Trap Trick's own game does: the painted colour is darkened before the screen
    turns it into light. Folds, creases and the undersides of sleeves come out deep, and lit faces keep their full
    colour. The light that falls on characters is 1.5 times stronger to match.
  - **Legacy colours** is this game's earlier, flatter look, as it was before.
  - Switching rebuilds every model in view at once. Tests: `tests/colours.test.mjs`.
- **Interface: Nazarick or Classic** (Settings; Nazarick unless you choose otherwise; css/skin.css,
  assets/ui/circle-*.svg, game.applySkin).
  - **Nazarick** dresses every window, menu and screen in obsidian and gold:
    - panels with gilt corner brackets
    - cut-cornered rune buttons that catch a sweep of light when you point at them
    - tabs marked with a gem when chosen, and headings in gold
    - dialogue choices numbered on gold diamonds
    - bars that shimmer
    - violet orbs for the touch buttons
  - **On the title screen and the death screen** a magic circle turns slowly behind everything. Its runes are
    this game's own. A smaller circle opens behind the banner that ends a battle: gold for a victory, red for a
    defeat.
  - **In battle**, the unit whose turn it is pulses in the turn order, and the main command glows.
  - **Classic** is the earlier plain look, as it was before.
  - **Fast graphics or reduced motion:** with either one (your system's reduced-motion setting), the circles,
    sweeps, shimmer and pulses stand still and the glass blur is dropped.
- **The ground follows the land a quarter metre at a time.** Under the blocks the land's height runs smoothly; where
  it stands a quarter, a half or three quarters above the last whole block, a low block of the ground's own stuff
  (grass, sand, snow, stone, a road's gravel) sits on top only that high. Slopes and roadsides rise in quarter steps
  instead of 1 m ledges, in the borderlands, on the long road, in the country round Arwintar, Re-Estize and every
  walkable city, on your land outside the settlement, in the mounds of the Sixth Floor's jungle and the snowdrifts
  of the Fifth Floor's glacier (kept off the paths and the places where the Tomb's people stand, sit and sleep, and
  off where a guest comes out of the Gate). Grass grows and bushes stand on the low tops; you, everyone walking, wagons and the
  squares of a battle stand on them too, and walking up or down a quarter step is a step, not a hop. A low top under
  anything solid (a tree, a wall, a floor laid over it) is a whole block again, so what is built stands level.
- **Roofs are pitched.** A roof is still built as a stair of tile, slate, copper or thatch blocks, but each step is
  drawn as a slope down to the step below, and the eaves slope too, so a house's roof reads as a pitched roof, not a
  staircase. A ridge one block wide stays a flat ridge cap. Only the drawing changes: anyone who climbs onto a roof
  stands on its steps.
- Walls and floors are 1 m blocks, but each face is painted at 1/16 m: bricks, dressed stone, cobbles, boards with
  joints and nails, roof tiles, thatch, bark and growth rings, leaves, book spines, barrel staves, window frames,
  lantern frames, furrows. Grass, reeds, flowers and wheat are cut into blades, stems and ears. The paint fades out
  in the distance, where it would only shimmer.
- Furniture and clutter are real shapes built from 1/16 m voxels, meshed into the world: barrels, crates, chests,
  beds, bookshelves, tables, chairs, benches, lanterns, anvils, campfires, the alchemy table, notice boards, altars,
  signposts, tombstones, fences, weapon racks, sacks, pots, rocks, stumps and bushes. They fit their neighbours: a
  shelf turns its back to the wall (a window's glass counts as wall), a chair faces its table, fences join up. A
  board or shelf of several tiles faces one way as a whole, so the E-Rantel guild's quest board hangs flat on its
  wall even where a window is behind one tile (#359: that tile used to turn round and stand out in the room). A lantern stands on what is under it,
  hangs from a ceiling, or juts from a wall on a bracket. With none of these next to it, it hangs on a chain from
  the beam or roof further up, or stands on an iron post. No lantern floats. Far from the player props are drawn
  coarser.
- All sound is synthesised in the browser (no audio files): interface and combat effects, footsteps, ambience that
  follows weather, place and time of day, and generative music whose mood follows what you are doing.
- Filmic tone mapping, sun-tinted haze, water with reflections and sun glints, and a soft vignette ("Film look" in
  Settings turns these off). Notices dock inside open windows; the HUD shows your title, and the quest due soonest.
- **Graphics: Quality or Fast** (Settings; Quality unless you choose otherwise, and the game never switches it for
  you). Quality draws everything as it was made. Fast is for phones and slow graphics chips, where frames are lost
  to pixels and draw calls more than to the game's own work. Fast:
  - holds the render scale to 1× and the view to 3 chunks at most;
  - draws people and monsters past 30 m as one merged mesh each. A person becomes the classic blocky body in the
    same looks, about a quarter of the triangles. They still lie down in bed, and the full model comes back as you
    near. Their limbs stop moving at that distance;
  - past 35 m, draws everyone as a few plain blocks in their own colours. A person is seven blocks: head, trunk,
    hips, two arms and two legs, about 70 triangles. A horse, a wolf or the coach is a block for each part, with a
    big part cut into a few so a horse's neck still rises and the coach's canvas stays pale over its bed. In
    E-Rantel's market this takes the crowd and the coach at its stop from about 410,000 triangles to 70,000;
  - stops drawing land wholly lost in the fog, which in mist or rain is most of it;
  - draws fewer clouds;
  - redraws the mini-map 15 times a second rather than every frame;
  - leaves out the vignette and the blur behind panels. The browser redoes both over the whole screen, at full
    resolution, every frame.

  On a phone-sized screen in E-Rantel, Fast takes frame time down by about 40%. Draw calls fall from about 200 to
  under 50, and triangles by a third. Settings suggests Fast on a phone that is still on Quality. Both settings also
  skip the block patterns' work where a pattern is too small to see, keep hidden models' and the terrain's positions
  from being worked out again every frame, and let go of chunks half a chunk past the view, none of which changes
  the picture.
- **Show frame rate** (Settings; off unless you turn it on): a small box at the top of the screen, between the HUD
  panels, over everything, in every mode. Every half second it shows the frames a second (green at 50 and over,
  yellow from 30, red under 30), the game's own work per frame (the rest of a slow frame is the graphics chip's), the
  slowest frame in that half second (a stutter), and the graphics setting and render scale in use.

- **Cinematics and world events** (`js/cine/`, documented in full in [docs/CINEMATICS.md](docs/CINEMATICS.md)): a
  data-driven engine for scenes and world events, separate from any one encounter. A scene is plain data (JSON or a
  JavaScript object): actors loaded by model id, with looks and the units they fight as; sequences of steps (moves,
  teleports, melee, spells from the spell list with the battle view's looks, chanted preparation spells, projectiles,
  summons, transformations, equipment changes, deaths and revivals, words, titles, camera shots and blends, light,
  sound, music, fades, broken and raised ground); timing; conditions; and branches. A `fight` step is a real fight
  between the scene's actors, fought by the battle engine and its AI, and the scene can branch on who won. Buffs the
  actors chanted beforehand are on them when it starts. A world event puts a scene on the calendar at a place:
  - word of it goes round beforehand, and it is marked on the map;
  - its guards stand round it;
  - your standing, rank, level, karma, flags or bounty decide whether you may go in, must watch from a place further
    off, are attacked, or never hear of it;
  - near it you can watch it as a cinematic or from where you stand, and you can fight past its guards;
  - whether you watch or not, it comes out the same way. The ground it changed stays, and its consequences are
    kept in the save (old saves load as they were).

  **Settings → Developer → Open the cinematic stage** opens a test map with a scene player you can scrub, step,
  edit as JSON with a validator that names mistakes, free-camera, re-light, re-weather and re-roll the fights of.
  The demonstration uses original characters only: the Trial of Ash, held at the Standing Stones east of Carne on
  the 1st, 11th and 21st of each month at 8 pm, and a skirmish at a barrow.

## 100%

**100%** is defined in `js/game/completion.js` and shown in the Journal. It covers:

- **The story:** every event of it you can be at, and the story to its end (the new Adventurers' Guild, day 181). An
  event that happened while you were elsewhere is missed for good.
- **The story's recruits:** Brain, Clementine, Hamsuke, Zaryusu, the four Swords of Darkness, the four of Foresight and Gondo, each by the story's own
  rule and time. One the story has gone past (Brain once Re-Estize has fallen, Zaryusu after the tribes submit, Gondo once
  the Sorcerer King has taken him, Foresight not saved from Ainz) is shown as missed, not as still to do.
- **Chests:** every chest except an ordinary person's in their home, an inn room's, and the guild's own under its house.
- **Places:** every place on the borderlands map, and every foreign land with a city to walk.
- **Travel:** one of the great horses (a Sleipnir or a Falling Star), a ride on the Borderland Post, and every coach stop known.
- **A house of your own:** a guild or a lair, expanded to three rooms or more, that made a profit over its last week.
- **The Proving Ground:** a win of every kind (bout, beast hunt, single combat, team match), the gauntlet run to the
  end, the Garrison Cup, a wager won, the champion beaten, and the crowd's favourite.

Levels are not on the list: you need what the things above need, and no more.

## Playing as a guest

Whoever makes a world, offline or online, can begin in it as one of the seven guests instead of somebody of their own:
Rimuru, Trap Trick, Frieren, Rudeus, Hellsing, Gojo or Sukuna. The first page of character creation asks. You start at
level 1 with their name, race and looks, choose one of their base classes, your first skill and weapon, and spend your
attribute points as you like. People who join a world that somebody else made are not asked.

- Every base class of theirs is open from the start, and no mentor is needed for any of it, advancements and true
  awakenings included. What a guest can never take together stays that way. Mentors have nothing to teach them.
- The guest you are is nowhere else in that world, for anybody: no meeting scene, nobody of that name on the road, and
  their house team sits out of the arena.
- A guest played by somebody belongs to the world they were made in and cannot be taken to another. They can be played
  there again at any time, and a world of your own opened online is still the same world.
- Play as Gojo and Sukuna comes looking for you, and the other way round. He steps out of the cut alone, says what he has
  to say, and the two of you fight at once. He uses as much of himself as there is of you, and nobody dies of it. After
  that he is on the road, and joins you only from trust 75. Friends who are with you see him come, and are left out of it.
- Rimuru begins as a slime, and towns treat him as a monster. From level 5 he can walk as a human (the button is on the
  character sheet) and is welcome everywhere while he does.
- What a guest is known for turns up in the pack at the level they carry it at when you meet them. Sukuna begins at karma -100.

## Guest travelers and visible presence

**Rudeus Greyrat** is guest four, after Trap Trick. He starts at level 48. Like the other three guests he has a box
on the last page of character creation (**Guest · Rudeus Greyrat**, ticked to start with): untick it and he is not in
that world, and loading the save keeps him out. Settings has **Add Rudeus Greyrat permanently** for a world made without
him (solo, or as the co-op host). A world from before his box has him, as it always did.
Each new world picks his starting stop from the waystation, mine, foothills, E-Rantel and Carne.
The world saves his route. Nearby viewers share the introduction clock and skip controls in co-op.
His outfits change from a road cloak at 48 to academy whites at 55, the grey travelling coat at 65
and a dark mantle at 85. The outfit levels and armor variations are this game's own. Ask about research once per day
for 10 trust. While he travels independently, help test joints once a day for two iron ingots
and 20 trust. At 30 trust invite him along. Only Rudeus can pilot armor. He takes no commissions.

**Satoru Gojo and Ryomen Sukuna** (Jujutsu Kaisen) are optional level 70 Human guests. Enable either at creation or add them permanently through Settings. They come into the world together (below), at one of five stops: E-Rantel, the waystation, Carne, Hollin or the Proving Grounds, a different one in each new world, and walk the same road from town to town. Choose **Travel with me** to recruit them. A world made before them gets them the next time it is loaded (an online one: the next time its founder opens it online), unless their box was cleared when it was made. 

- **How they arrive** (js/cine/scenes/sorcerers.js, js/render/rift.js, js/cine/techniques.js). Until then nobody sees them. Come within 14 metres and the air breaks like glass. Behind it is their own city, at night. Gojo is thrown out through the break with a storm of cuts stopping dead in front of him, Sukuna comes out after him, and they go on fighting until a bird sings. There were no birds where they were. All that cutting has gone right through the world; the break shuts behind them; then they notice you. Each player sees it once. It looks for level ground with a clear view, up to 8 metres from them, and keeps off signposts and parked wagons. With friends near, all see the same moment in the same place, and anybody can skip it for everybody. Where a world has only one of them, the other is thrown back through before it shuts.
- **Rivals** (js/game/rivals.js, js/sim/jujutsu.js). While one is on your team (party, guild or lair) the other joins only at 75 trust. With both in your party they fall out every 2 to 4 days and want to fight it out: let them (+3 trust with each, and you can watch), or step between them, which works better the more they trust you (+3 with each if it does). At 90 trust with both they stop for good.
- **Sukuna follows nobody** (#463). In your party he wants to fight you once a day, alone, from the day after he joins, and he does not take no for an answer: fight him, or, if Gojo is with you, let Gojo do it. If his level is far above yours he holds himself to 6 levels over you. You start with full HP, MP and SP, nobody is hurt for long, and what you had before is given back to you after. Win and he trusts you 5 more. Lose and he leaves your team with what he is wearing; he is on the road again and can be asked back from the next day. At 100 trust he stops asking. If Gojo takes the fight nobody leaves, and Sukuna trusts you 2 more.
- **Banter** (js/data/banter.js, js/game/banter.js, js/game/battletalk.js). More than 190 exchanges between the two. On the road they start one every minute or two, and none comes back until you have heard them all; straight after a battle they compare how many each put down. In a battle they talk across the field about stolen kills, who got hurt, domains, Mahoraga, a missed shot, a friend down. How sharp it is depends on how far they both trust you. They needle each other across the arena as well, when they are on opposite sides.

Each greets a stranger once in his own way, has nine topics to talk about (js/data/convos_jujutsu.js) and lines of his own in battle and in practice. Their class paths, levels, words and arena teams are this game's own.

- Both have ten personal classes. They can take multiple personal advancements and both personal true awakenings. The ordinary job and race limits still apply. The character cap stays at 100, so each build has tradeoffs. Every class teaches skills and passives of its own (js/data/kits/guest_gojo.js, guest_sukuna.js: 347 between them); only what every sorcerer knows, twelve skills, is taught to both.
- Both start at Sorcerer 15, Human 5 and Martial Artist 5. Sorcerer 15 opens Reverse Cursed Technique, Domain Amplification and Simple Domain (10 levels each) and Domain Expansion (5). Each unlock still needs levels invested.
- Gojo starts with Infinity 15, Red 15 and Blue 15 (Six Eyes is there for whoever chooses it for him; a Gojo from before whose classes nobody had chosen changes over once). Maxing Red and Blue opens Hollow Purple (5). Automatic growth takes Hollow Purple, Domain Expansion, Reverse Cursed Technique and Domain Amplification. His generic options are Martial Artist, Arcane Mage and Seer.
- **Infinity** (js/data/infinity.js, js/rpg/infinity.js) is a passive, given with the first level of its class. It is a buff that is on from the start of every battle, in every round, until something takes it off him. While it is on, no attack, skill or spell does him any damage, kills him outright, or pushes or pulls him. Debuffs land on him all the same, also those that come with an attack it stopped, and Poison, Burning and Bleeding still hurt him. It costs nothing. Whatever removes buffs removes it: a dispel, and a skill or passive that strips or steals a buff; one that takes a single buff takes Infinity before any other. It is then off for the rest of that round and all of the next, and so it is when his own domain closes. Nobody comes by it any other way: a copy, a theft, a buff passed on to friends, a double of him and somebody wearing his shape are all without it. Straight through it go: every super-tier spell (World Cutting Slash, Sever Space, Hollow Purple and Unrestricted Purple too), Reality Slash, everything done to him inside a foe's domain, a foe right beside him who is using Domain Amplification, Mahoraga once it has stopped four of his attacks, an instant death called after The Goal of All Life Is Death, the powers of World Items, and seven attacks of the true awakenings, which say so on their own cards: One Drop, Very High Up (Rimuru), Heavy Zoltraak (Frieren), Less Horizon (Rudeus), Counts You, Then Subtracts (Hellsing), The End, Then the Middle (Trap Trick), End of Your Days (Lord of Time) and Cut the Mountain (Sword Saint). Auto knows all of this, for him and against him.
  - **What its class teaches** (js/data/kits/guest_gojo.js `gb_infinity`; numbers in js/data/infinity.js, rules in js/rpg/infinity.js): three choices at each of eight levels, and each one is something only Infinity can do. All of them count only while it is on, unless the card says otherwise.
    - *Level 1:* walk straight through foes, untouched, and leave their next turn 25% later (Strolls Right Up); put one foe out of everybody's reach for 2 turns, both ways (Slower and Slower); for 2 turns every debuff lands on whoever threw it, and Poison, Burning and Bleeding do nothing (Umbrella, Unnecessary).
    - *Level 3:* the first thing in a battle that would take Infinity off does not (Always On); a skill it stops is ready 2 turns later than usual (Half, and Half Again); the first debuff of each round does not land (Sorts the Pebbles From the Knives).
    - *Level 5:* step up to 7 cells and bring every friend beside him along (Folded Step); for 2 turns, attacks aimed only at one friend come to him and stop (Lends You the Gap); attacks it stops hang in the air and fly back at the start of his next turn with 60% of their damage (Holds It at Arm's Length).
    - *Level 7:* foes beside him are hurt and thrown 2 cells at the start of each of his turns (Personal Space); his own domain closing does not take it off (Leaves It Running Overnight); once a battle, a killing attack while it is off brings it back on instead (Once Was Enough).
    - *Level 9:* no foe can walk nearer than 3 cells for 2 turns (Interval); the first attack that would go straight through hurts the foe who is pinned instead (Pinned to the Air); foes on a line reach only half as far (Runs Out of Road).
    - *Level 11:* his turn comes at once when a foe takes it off (Now You Have His Attention); what goes straight through does half the damage, and his other buffs are taken first (Between One and Zero); it is off a round less (Limitless Inheritance).
    - *Level 13:* one blow that is stronger for every attack it has stopped (Squeezes the Gap Shut); nothing can take it off until the end of his next turn (Turns Up the Collar of It); throw all of it at one foe for double damage, and be without it for the rest of the round and the next (Gives You All of It).
    - *Level 15:* for 2 rounds nothing at all gets past, not even what goes straight through, no debuffs, no Poison, Burning or Bleeding (Infinite Distance). A dispel still takes Infinity off him, and ends this with it, but whoever does it takes damage equal to 250% of his highest power, and he is healed by as much. It is ready again 4 rounds after it ends, and nothing in the game shortens or resets that wait. On Auto he keeps it until something would really get to him: a foe's domain, a super-tier spell being cast, an attack that goes through. The other two choices: attacks it stops slide off into another foe near, or back into whoever made them (Asks You to Try Again); slow everybody and take another turn at once, once a battle (Lets the Whole World Catch Up).
- **A skill or spell that takes buffs off a foe does so before its damage is worked out**, whoever uses it and on whomever: a foe's Defence up, barrier or Infinity is gone before the blow lands, if the blow lands. The panel says so when you aim ("Takes Defence up off them first") and counts with it, and so does Auto. A card that has only a chance to take a buff tries it at the same point, but nobody counts on it beforehand. A passive that takes one when something happens (when you crit, when you are hit) still does so after the hit.
- **Everyone on Auto knows Infinity, your side and the foes alike** (js/rpg/infinity.js: `infWall`, `infPlan`, `infWorth`, `infPaths`, `infWear`). Whoever can take it off goes up to him and does that before anything else: a skill that removes or steals a buff, a dispel, a domain of their own (Malevolent Shrine, Wonderland, Purgatory), Domain Amplification. While somebody on their side can, the others keep their big attacks back until it is off, and then everybody strikes. When nobody can, they strike at his friends first, and wear him down with poison, burning and bleeding, which Infinity does not stop. Nobody makes ready for a blow it would stop (a burning blade, a damage buff), throws a flask at it, or fears for him while it is on. Mahoraga goes on striking, because every blow it stops brings him nearer to going through.
- Sukuna starts with Cleave, Dismantle and Ten Shadows at 15 each. Ten Shadows 15 opens Mahoraga (10). Mastering all four opens World Cutting Slash (5). Automatic growth takes Mahoraga, World Cutting Slash, Domain Expansion and Simple Domain. His generic options are Martial Artist, Black Mage and Red Mage.
- Hollow Purple and Unrestricted Purple (Hollow Purple) share one super-tier use per battle. World Cutting Slash and Sever Space (World Cutting Slash) share another. Like Fallen Down, each requires total level 70, costs no MP and charges until the next turn. Losing 40% of maximum HP during the charge breaks the cast and spends its use. The usual hourglass rules apply.
- World Cutting Slash and Sever Space from World Cutting Slash bypass physical and magical defense, wards, evasion, resistance, absorption and shields. Separate survival effects and scripted boss phases can still prevent death.
- Domain Expansion grants Unlimited Void (Gojo) or Malevolent Shrine (Sukuna). A second, stronger skill of each, called No Barrier, opens the same domain (#465). The world opens first and the initial area attack lands inside it. Then, for five rounds (as every domain does, #491) counted to the caster's own turn, Void slows and silences foes and Shrine slashes them at turn start, so every foe has five turns in it whoever is quicker. It ends at once if the caster falls. Mindward protects against the recurring effect. One domain stands at a time, Wonderland and Purgatory included, and a clash decides which (see Domain clashes). Full domain effects show the transition and scenery.
- What the two domains look like (#460, #461; `js/render/realms.js`): the **Malevolent Shrine** is a temple of bone and dark tile with a toothed mouth for a door, great horns out of its roof, skulls hung from its eaves and a heap of horned skulls before it, standing in shallow blood that mirrors it, in a pit under a black and red sky where cuts open and close. **Unlimited Void** is a black hole in a thin ring of gold and blue light, with bright mist streaming round it, stars, white ink splashed over the dark, and a floor of black glass that reflects it all; it opens in a white burst. A phone or Fast graphics gets a lighter shrine (fewer and coarser blocks, no mirror image) and a simpler sky.
- **Domain clashes** (#464; js/rpg/clash.js, js/game/clashview.js). Gojo's, Sukuna's, Trap Trick's and Hellsing's domains fight each other. When one is opened, every foe who has a domain ready (off cooldown, paid for in MP, not silenced or disabled, not casting) may join in with it at once, out of turn. Once a foe has, the opener's own friends may too. If you play them, a prompt asks you, names what it costs and your side's chance to win, and lets you choose who goes in if you have more than one. Auto and foes always answer a foe's domain with their own if they have one ready, whatever their chance; a further friend goes in only when it makes a real difference. With Auto on nobody is asked. Nobody joins: the domain simply opens. (They still do not open one of their own that has less than a 40% chance against those who could answer it.)
  - Everyone in it gets a second health bar, the **clash bar**, which starts at the HP they have at that moment. The worlds strike at each other beat after beat, every world at every foe's, as hard as its caster's highest power (magic, faith, nature or healing, presence, or weapon power; four fifths of Trap Trick's Trick power), times a bit of luck: one strike in five is a surge that hits 2.2 times as hard. Defence and speed count for nothing. Real HP is touched only by a last stand (below).
  - Whoever's clash bar is empty is out: that domain is spent, MP and cooldown and all, and fails. The last one left has the whole field. Friends do not strike each other; when only one side is left, the one with the most clash health has the field and the others give way. Joining in does not use up your next turn.
  - **Push, Brace or Feint** (#485). Once in a clash, after the third beat, everyone in it chooses how to meet the next strike. Brace beats Push, Feint beats Brace, Push beats Feint. Whoever read a foe right strikes that foe three times as hard as an average strike and takes nothing from them; two who chose the same trade an ordinary strike. A foe the game plays shows a sign of what they are about to do, true about 6 times in 10, and each world has habits of its own (`HABIT` in js/rpg/clash.js; the signs are `SIGNS` in js/data/domains.js). Two players get no sign and see both choices at the same time. One choice does for all of your fighters in it. Nobody can be put out before the choice: until then no bar is brought below a tenth.
  - **A last stand** (#485), once each in a clash, when their clash bar falls below a third: burn a quarter of your real HP, or a third of your full MP on top of what the domain costs, or hold on. 4 times in 10 the domain strikes every foe five times as hard as an average strike; otherwise it breaks and you are out. The prompt names your chance either way. Auto and foes choose by habit, and gamble only when they are losing it: with MP if they have it to spare, with HP only if that leaves them above half.
  - Opening a domain while a foe's stands is a clash with whoever holds it. They are in it at once, at no cost, and if they win their domain goes on standing. If the domain you are about to open would probably lose, you are told your chance and asked first.
  - On screen (#485; js/game/clashview.js, clashstage.js, clashduel.js, clashtricks.js) the clash is a scene of its own in 3D: both worlds stand whole around one field, and the line between them moves with the clash bars. The fighters fight along it, each in their own way (Gojo with his fists, Blue and Red; Sukuna with cuts; Trap Trick with cards; Hellsing with Betsy), while the camera circles them, climbs, and cuts to close-ups. Faces change with what happens (js/render/moods.js). Each side tries one of three cheap tricks of its own on the other, which may or may not work; they are for show and change no numbers. They speak at every turn of it (js/data/clashlines.js). A last stand that lands is that fighter's finishing move, a domain that breaks cracks and falls like glass, and the winner's stays. It takes about half a minute, less at a higher battle speed, and a tap makes the rest of it go by faster. If the scene cannot be drawn, or domain effects are on Simple, a flat page of strips is shown instead. Battle cinema Off, or skipping, leaves a line of text, but you are still asked. In co-op, whoever plays someone who can join or has to choose is asked, one player after another; the others see that they are choosing.
  - The pictures of the four domains (assets/domains) are taken in the game by tools/bake_domains.mjs and need taking again when a domain's scenery changes.
- In Equipment, switch Gojo’s uniform or toggle Megumi Sukuna’s cloak. At character level 71 Sukuna appears in his four-armed Heian form regardless of technique choices, with a ridged half-mask grown over the right side of his face and two wide, ringed red eyes in it (#462). Ten Shadows stays available. Once he has the Mahoraga class, the golden wheel stands behind him, in every outfit, and turns when he is hit.
- **Mahoraga** comes with the first level of his class; he is never one of three to choose from. He is always the same level as Sukuna. Sukuna calls him once a battle, and from the tenth level of the class on nobody has to (the passive Already Here, #487): he stands beside Sukuna when the battle begins, or comes with him into one that is going on, and it costs no turn and no MP. That is still his one time in that battle, so if he is killed he cannot be called again. Only where there is no free cell for him within three cells of Sukuna does the call stay unused. A Sukuna you fight has him in the same way. He stays until he is killed: no number of turns ends him, no banishing or Black Hole takes him, and if Sukuna and everyone else has fallen he fights on alone (you give him his orders, or Auto does), and the battle is not lost while he stands. Every time a kind of damage hurts him, that kind does 10% less to him from then on, up to 60% less, and the wheel over his head turns. On Auto Sukuna calls him first, if he is not there already. The passive Wheel Has Turned Once does the same for Sukuna himself, 10% less each time up to five times, and gives him back 1% of his HP each turn.
  - **His own passives** (#488; js/data/general.js, js/rpg/general.js). At levels 1, 3, 5, 7 and 9 of the class there are two choices: one of three for Sukuna, as before, and one of three for Mahoraga himself ("Choose 2 of 2: for Mahoraga"). They make him get used to things faster or be bigger or heal faster (1), cut deeper each time, hit whoever stands beside, or undo undead and demons (3), heal or grow stronger as his wheel turns, or never take the same debuff twice (5), share what he has got used to with Sukuna, cut through defence and Infinity sooner, or jump at whoever hurts him from afar (7), and live through the first thing that would kill him, take another turn every fourth time his wheel turns, or begin every battle already partly used to everything (9). Look at him in battle to see what he is used to. A Sukuna from before has the first of each three; each can be chosen once from his Character page.
- **The Ten Shadows** are drawn: the white and the black Divine Dog, Nue, the toad and its winged kin, the Great Serpent, Max Elephant, Rabbit Escape, Round Deer, Piercing Ox, Tiger Funeral, Agito and Mahoraga (js/render/tenshadows.js, shikigami.js). The dogs, the winged toads, Agito and Mahoraga stay and fight. The others come up out of a pool of shadow when their skill is used, do what it says, and sink again (js/game/shadowcalls.js; with Simple effects only the ordinary effect plays).

**Hellsing the Revenant** is guest five, and this game's own invention: a half-vampire (his race is Dhampir) who hunts
whatever preys on people. He is met at level 70, belongs to nobody, and has his own box at character creation and in the
online settings, like the other guests. A world made before him gets him the next time it is loaded
(an online one: the next time its founder opens it online), unless his box was cleared when it was made.

- **How you first meet him** (js/cine/scenes/hunter.js, js/render/hellgate.js). Until then nobody sees him: he is not drawn,
  not on the map and not in your fights. Come within 13 metres of him, in the borderlands or a city he is working in, and
  the air tears open. Through the tear you see Purgatory: its red moon, its cathedral, its queue of the dead. He walks out
  of it, and a brute with a bell for a head tries to climb out after him. One shot puts it back in the doorway, the second
  through it, and the tear snaps shut. He turns round and speaks to you. The gate stands wherever there is room for it and
  a clear view; in a cramped street it waits until you are somewhere better.
- **His life goes on whether or not you are there** (js/sim/hellsing.js, an hour at a time, all in the save). He walks from
  town to town, hears of something (24 cases: disappearances, contracts, old ruins, and five in other lands), asks about it,
  goes out and settles it. He earns money, finds things, becomes better known and gains levels. Sometimes he loses, and
  dies, and is back in a day or two. People gossip about what he has done. When he walks, you can meet him on the road, and
  in the market square of a foreign city while he works there.
- **People of the story.** He can run into Momon, Ainz, Shalltear, Evileye, Sebas, Lupusregina, Enri, Brain, Clementine,
  Remedios, Gazef and the other guests, wherever the story has them that day. How each meeting goes depends on when and
  how it happens (Shalltear kills him, or lets him walk away, or leaves him alone at dawn). Ask him about them, and ask most
  of them about him. **He never changes the story by himself**: with him or without him its events are the same
  (tests/hunter.test.mjs plays sixty days both ways). He can if you send him: at 40 trust, tell him of the cemetery crypt, the
  Sunken Crypt, the goblin camp or the old mine, and he goes there alone and clears it. A cult he has broken is not there on
  its night.
- **What he thinks of you** is about what you do, never what you are. Talk to him, do the day's job with him, or race him to
  it (14 hours, double pay, and he keeps the score), and trust grows. Travel together at 40 trust, your guild or lair at 60.
  He fights beside you when something attacks you near him. He sides with innocent people if you attack them in front of
  him, and leaves your party after the second murder.
- **His enemy.** At −50 trust, or after three murders with your karma at −300 or lower, he comes for you by night. The first
  time he asks you to stop. Give your word and he goes; break it and he does not ask again. Beaten, he can be killed (he
  comes back, and remembers) or pulled to his feet; do that twice and he lets the past go.
- **The Tally**, his five chapters: Empty Beds (level 5), What the Barrow Keeps (15), The Widow at Weir Cottage (30), The Last
  Dawn (45) and Requiem for the Living (60). It is about what each of his deaths has cost. The third asks you to judge
  somebody, the fourth is a night spent holding him back from himself, and the last ends in one of two ways and gives The
  Struck-Out Name (once a battle, a killing blow leaves its wearer at 1 HP).
- **In battle** he hunts the undead with Betsy (his shotgun), Mercy and Judgment, Absolution and the Chains of Penance, which
  only he can use and which grow with him. His signature abilities come with his whole level: Bloodsense and Crimson Step at
  1, Silver Judgment 10, Chains of Absolution 25, Death Denied 40, Sanguine Dominion 55, Eclipse Form 70, Requiem of the
  Damned 90. **Eclipse Form** lasts five rounds (the hat and the glasses go, his hair stands up and streams, his eyes burn
  and black and red fire goes up off his shoulders): he hits 50% harder, moves two further, drains what he hits, and three of his
  abilities become darker ones; meanwhile he loses 5% of his HP a turn and takes half again as much holy damage. If he falls in it he
  stays down for that battle: nothing he has gets him up again, and nobody can revive him. When it ends
  he is slow and weak for two turns, and for one turn goes for whoever is nearest, friend or foe, unless he is wearing the
  Pendant of the Last Dawn.
- **Purgatory** (his Purgatory Wanderer class) turns the field into another place for five rounds, much as Trap Trick's
  Wonderland does. What crawls out there goes for his foes while it can reach one; when it can reach none, it may turn on
  whoever is nearest, friend or foe. If he falls while it stands he gets up again with half his HP, and it closes there and
  then (not if he fell in Eclipse Form). Only one such place can stand at a time.
- His classes are in docs/CLASS_PLAN.md. His party is on the Ranked Ladder at level 70.

**Trust, under every name.** When you talk to anyone who keeps trust in you, the line under their name ends with
it, as Rudeus's always has: "Innkeeper · Trust 12", "Wandering Mage · Trust 20", Rimuru's with the bonus for having
met him young counted in. Your companions show it too. Frieren's and Trap Trick's invitations say what they need
("Travel together for three days · 15 trust", "Join my party · 32 trust"), as Rudeus's "Travel together · 30 trust"
and Rimuru's "Travel together · 18/25 trust" do. The People tab reads the same numbers (it used to show 0 for Rudeus
and Rimuru, whose trust is kept apart). The world teams' trust was already on their line.
Old harness flags no longer deploy a suit.

The following progression and balance are this game's own. Silent Caster grants Laplace Factor
(double MP) and Demon Eye of Foresight (+12 evasion). Earth Mage grants Stone Cannon and Quagmire.
Storm Mage grants Cumulonimbus. While roaming he studies each evening. Once recruited, advance
Magical Engineer to 9 and reach character level 54 to unlock his exclusive Magic Armor Pilot class.

| Pilot rank | Suit | MP per turn | Base Gatling rounds |
|---|---|---|---|
| 1 | MK I | 8% | 4 |
| 6 | MK II | 1% | 3 |
| 16 | MK III | 4% | 5 |
| 31 | MK Zero | 15% | 7 |

Pick one in conversation or let him bring the latest. The passive deploys a fresh suit next to
him when space allows. Move onto it with at least 100 current MP to board.
With MK Zero Pilot full (level 5; the passive **Never Got Out**, #489) he begins every battle already inside it, whichever
suit he brings, and also when he comes into a fight that is going on, with or without room beside him. It takes MP every
turn as ever. With less than 100 MP at the start it waits beside him instead.
Tap Exit to park it when an adjacent square is free. At zero MP the armor shuts down and ejects
Rudeus to an adjacent tile. If surrounded, he lands on the nearest free tile within one height step.
Each model has a different silhouette, from MK II’s buckler to MK Zero’s tower shield.
His four looks and four suits are drawn on the same detailed voxel body as everyone else. With Detailed models off
in Settings they use the plain blocky version. The Gatling is held level, aimed straight ahead.
Late arrivals deploy their suit too. Battle snapshots retain the model, pilot, hull and mana. The suit takes hits first, while sleep, fear, stun and charm can reach
the pilot. A wreck costs a seated pilot 20% maximum HP. Magic Armor Pilot improves hull capacity
each rank, adds plating at 11 and 21 and an extra Gatling round at 26. The Gatling is mounted only.


**Rimuru Tempest** starts as a level 1 slime at 7 am on day 1, at one of the five stops of his daily route, picked
at random for each new world: around Carne at **490, 424**, **456, 380**, **537, 357** or **484, 433**, or at
Hollin Hamlet (**346, 429**). He starts moving at 9 am. Keep him checked at creation or add him permanently
from Settings as the host or solo player. Older saves start him at level 1 when enabled.
Walk up slowly, talk or share food. Rushing and cornering a young slime can lead to a fight.
Friendship belongs to each player. His earliest friends keep a bonus even after he evolves.

![Rimuru in his blue coat, slime form and Demon Slime outfit](docs/rimuru.png)

These mechanics and racial classes are this game's own. At level 5 he can mimic a human.
He travels in human form by day and slime form by night. Talk to him in your party to
choose a form. His exclusive levels advance automatically. Predator is a passive: each melee hit
heals him for 15% of its damage, and it analyzes eligible foes after victories and during simulated hunts every three hours while roaming. Ask him about
absorption to see his discoveries. Levels 50, 75 and 100 require 12, 30 and 60 successful
analyses. Every three hours while roaming he fights a seeded Auto bout. For the next
game hour you can see the opponent nearby and choose **Watch Rimuru fight** in
dialogue. Watching replays the original matchup without giving another reward.
Rimuru's Auto favors draining health when hurt and exploiting weaknesses with learned
techniques. At low levels he is more cautious. Approaching at a run or choosing
**Draw your weapon** can alarm him. Carrying gear alone is safe. His level 75 Demon Slime class grants Raphael and Beelzebuth.
**Synthesis** (this game's own rule, sim/rimuru.js FUSE). Besides the skills he copies from prey, Great Sage (later
Raphael, both from his Tempest racial classes) makes spells of his own from everything he has analyzed. Each stage
opens a band and brings its first spell at once: Caustic Spray at 15, Dragon Lightning at 30, Chain Dragon Lightning
at 50 and **Black Hole** at 75 (with Explosion and Reality Slash in the same band). Every three analyses fuse one more,
the highest band first. It counts from what he already knows, so a Rimuru from an older save catches up the next
hour he roams, or after the next battle he wins in your party, and the journal names what he synthesized.
Co-op worlds share one Rimuru. The host resolves each hunt once. Nearby first-time
viewers share the opening scene clock, dialogue advances and skips. Watching an
independent hunt is optional for each viewer. Lair members can propose him to their leader.
Everyone must reload for the updated co-op protocol.

**Rimuru and Frieren in your guild or lair** (Game.guestJoin). Once either travels with you for good, the Party
tab has **Join your guild** and **Join your lair** (whichever you have; a lair needs a free bed). They join, and
you choose to keep them with you or send them there now; from then on they live there like Brain or Hamsuke and
stop wandering, with their build, gear and everything learned kept. A member in your party shows **Send to the
lair** (or guild) in place of Dismiss. Frieren on her three-day trip can't be sent: the button is greyed out with
the reason until she joins your party for good. Out in the world, ask them as before: Rimuru at the trust he needs
to travel with you, Frieren at 45 trust; both can now join a lair as well as a guild. In a lair neither ever
challenges you for it (this game's own call).

**Let go, they take to the road** (this game's own rule; sim/roamers.js). Someone of the story who served you
(Hamsuke, Brain, Clementine, Zenberu, any of the four Swords of Darkness or of Foresight's four, Gondo) doesn't vanish when you **Release** them from
your guild or **Drive them out** of your lair, or when they leave a lair hungry or slip out of its cells: they walk
the borderlands' roads with the build, gear and everything they learned with you. Each keeps to a few haunts near
where the story gave them (Hamsuke the forest's southern edge north of Carne, Carne and Hollin; Brain the Hillside
trail, the Roadside Waystation, E-Rantel and the Proving Ground; Clementine E-Rantel, the Proving Ground, the Waystation and
the Sunken Crypt's coach stop; Zenberu the Great Lake by Green Claw, Hollin and Carne; Gondo the Azerlisia
Foothills, the Old Iron Mine and the Waystation; Foresight and the Swords of Darkness the borderlands' towns), starting from the one nearest where you let them go. By day they
walk from one to the next (about 30 m an hour) and stay a few hours at each; at night they camp. Talk to one to
**Travel with me** (dismissed, they go back to the road), **Come back to my guild** or **Come back to my lair**, or
offer a gift. Released, they think a little less of you (5 affection); driven out, hungry or challenged, more
(15). Below zero they won't come back until a gift mends it. Frieren and Rimuru let go from a guild or lair go back
to their own roads. Killed, someone is still dead. Anyone of the story released before this update is on the road
again when the save loads. In a co-op world turned back to a dawn, whoever you let go after it is back where they
served (as the dead and the lost are).

**Frieren** travels alone. Leave her checked on the last page of character creation, or
use Settings in solo play or as the co-op host to add her permanently. On the first morning she is at one of the
four stops of her route, picked at random for each new world: the meadow at **484, 433** or **456, 380** near Carne,
Hollin Hamlet (**346, 429**) or E-Rantel (**622, 691**). She travels by day, so she may already have moved on if you
arrive late. (Trap Trick already keeps a random haunt each night.) Approach facing her within 11 blocks with a clear
line of sight. The flower scene plays once per player. Skip has the same outcome.
In solo worlds the flowers remain on open grass. In co-op the display is local.

**Her build** (the owner's choice; the levels and classes are this game's own): she starts at **level 73**, and
joins you as she is: Warrior 1 (Brawn: +10% HP), Alchemist 1, Arcane Magic Caster 15, Scholar of Magic 15,
Battle Mage 15, Mana Specialist 10, Archmage 5, Ancient Magus 5 and Arcane Researcher 6, with the attribute points of
levels 68 and 72 in Constitution. Her own kit is unchanged (her staff, her coat, boots and her drops). That is
**689 HP and 1,443 MP** at full health (she had 488 HP at level 65). Her levels after that go on along her studies.
A Frieren still on her road in a save from before is rebuilt this way once when the save loads: her total level is
kept if it is past 73 (the rest goes along her studies) and every spell she learned from chests is kept. One who has
walked with you, or whose classes you chose, is left as she is.

Her Constitution is 16 before those points (this game's own number: it was 12). A Frieren from before that change, in
your party, on her road, or carried for another player in a co-op world, gets the 4 once when the save loads or she
next travels, with the HP it adds. It counts as where she began, so a Codex of Unmaking keeps it. Tests:
`tests/frieren.test.mjs`.

With Detailed models enabled, Frieren uses the articulated 2.4 cm voxel rig.
Turning it off selects her original model.

Her level 65 elf build, 42 starting abilities, equipment, dialogue, routes and
balance are this game's interpretation. Her path of study is hers alone: Scholar of
Magic, Mana Specialist, Battle Mage, Arcane Researcher, Ancient Magus, Grand
Magus, Magical Theorist, Spellbreaker and Transcendent Mage are not offered to
anyone else (the Archmage stays open to any mage who earns it). A character who
took one of them on an older save has those levels handed back to choose again
when the save loads. Her prior companions appear in memories
only. Ask about her travels once a day for 5 trust, or offer an unfamiliar usable
arcane tome for 8. At 10, practice a duel or learn Flower Field if you can cast it.
At 15, ask to travel for three days. At 32 she can join without a time limit.
Guild or lair membership takes 45 trust and a guild or lair, or none of that once she is in your party for good
(see Rimuru and Frieren in your guild or lair, above). Recruitment also depends on karma
and party space. In co-op each player earns trust separately. Frieren takes one
conversation at a time. Gifts teach her spells for everyone, and purchases come
out of one shared bag. A practice duel invites your party. Only one player can
recruit her at a time. A three-day trip expires even if the recruiter disconnects.
A permanent companion stays with her recruiter until dismissed.

While independent, she earns experience from travel, caches and research. At 9 am
and 7 pm she can buy and study one affordable new spell from the guild catalogue
wherever she is. Arrivals at regular stops pay a travel stipend. Her saved route
advances hourly. At 6 am she has up to a 40% chance of planning a detour to one,
two or three caches (80%, 17.5%, 2.5%). The chance falls as supplies dwindle.
Inspecting a lock leaves the chest in play until you unlock it. If she gets there
first, the empty chest shows the day she opened it. While traveling together,
you can ask her to open an eligible wilderness lock for you without a pick or a
roll. You keep the contents. While she travels alone, you can trade for
unconsumed finds. Only 13 reviewed wilderness caches qualify. Seals, story,
quest, dungeon and player storage are excluded. New caches require review.

### Trap Trick (Maron)

**Trap Trick** is the third guest, a stage magician from the owner's own game, *Trap Trick*. Her classes,
abilities, numbers, lines and routes are this game's own. She is in a new world unless you untick **Guest · Trap
Trick** on the last page of character creation. On an older save, or as the co-op host, go to **Settings** and tick
**Add Trap Trick permanently**. Each world rolls her starting level, from **18 to 23**, out of the world's own seed,
so everyone in a co-op world meets the same Trap Trick. Tests: `tests/traptrick.test.mjs`.

![Trap Trick, front and back: top hat, pink curls, navy dress with a card-trimmed skirt](docs/traptrick.png)

**Where she is.** Only at **night**, from **8 pm to 5 am**. By day she is nowhere. Each night she haunts one place,
picked from the world's seed: E-Rantel or the Academy most often (about three nights in ten each), then
Thistlewick, the Royal Capital and Arwintar, then Carne, the Roadside Waystation, Hollin, the Holy City, the
Council State and the dwarves' tunnels. She is never in the streets. She is somewhere **high or hidden**:
- on a roof, walking its ridge (any building in the city or village),
- on the town walls, pacing the walkway or sitting on its edge (E-Rantel's three rings, and the walls of the
  Capital, Arwintar, the Holy City and the Council State),
- inside an empty building or one shut for the night (a warehouse, smithy, shop, apothecary, stable or an empty
  house),
- at the Academy, on the ridges of its roofs or sitting on a pupil's desk in an empty classroom, and in Thistlewick on
  its rooftops.
Her spot changes after midnight. There is no routine and no walking between towns: one place a night. On her perch
you cannot talk to her (she is out of reach).
- **Finding her (#358).** Thistlewick's market town and the Mage Academy are two maps of their own: the Academy is on
  its hill east of the town, and she is there three times as often as in the town. The **People** screen says which
  one in words ("the Mage Academy, east of Thistlewick, tonight till five"), not as a code; by day it says nobody sees
  her and where she will be tonight. Tap her tile for where to look. Standing at rest on a roof or a wall, she now and
  then fans her cards and a few flutter up from her hands: a little flicker up there to catch your eye from the street.

**Look up.** If you look at her (she is on your screen within about 48 m, with nothing in the way) for half a
second, a scene plays, every time: she notices you, turns her head to you and smirks, says a line (the first time,
and then by where you found her), tips her hat, spins up onto her toes and goes in a whirl of cards. The cards fly
to you, and she drops in beside you, out of the last of them. Now she is on the ground and you can talk to her as
normal. She goes back up (in a puff of cards) when you leave her (40 m), after two hours, or at dawn. The next
time she picks a new spot. Each night she spent alone gives her gold and experience, the same however the hours
passed (a long absence counts her last week only). She levels along her own road (data/trick.js TRICK_BUILD).

**Talking to her.** She introduces herself as Trap Trick. Her topics open as trust grows (at 0, 6, 8, 12, 14, 18, 20,
25, 30 and 40), and each one gives +5 trust once a day. From 8 she talks about her own game's people and places:
**Reiner** (8), **Thistlewick** (14, and that it is down the trail from the Roadside Waystation) and **the black
staff** (20). In her own country (below) she greets you with "Home", and **Where are we?** gets a line for each place. At **30** she tells you her real name, **Maron**, and from then on
the talk window calls her Trap Trick (Maron). **"Show me a trick."** (once a day) plays a trick as a scene, where she
stands. The day decides which: **the card** (pick one of three face-down cards; she flicks yours to you and names it,
and now and then it is a Joker she did not put there), **the rain** (umbrella up, a snap, and it rains diamonds on
you both), **the hat** (a card flicked into her hat comes out of it in a whirl, and the last one from behind your ear),
**behind you** (she goes in a whirl and is behind you) and **the ring** (a fan of cards, a fencer's stance, and
fifty-two cards fly round you both and back to her hand). Her talk is acted too: she waves, tips her hat, curtsies,
points, twirls her umbrella and so on as she speaks. These are the animations she had in her own game (wave,
point, curtsy, spin, peace sign, hat tip, hat bow, look around, hat fix, heel rock, lazy twirl, umbrella twirl, en
garde and card fan), plus this game's own (notice, vanish, appear, snap, offer, ta-da, parasol). When she is calm
she does them on her own, as idles. At 10 trust
you can practise a duel with her. At **15** she travels with you for three days. At **32** she joins your party with
no time limit. At **45**, with a guild or lair, she joins it. These follow the same rules as Frieren: karma
−100 or better, her affection not below zero, and room in the party. She is one more name for **Join your guild /
lair** in the Party tab once she travels with you for good.

**Her classes** are set apart from everyone else's.
- **She takes nothing else (#362).** Her level-up list shows only what is hers: her own bases and
  her cat's line, the three jobs she shares with everyone (Thief, Seer and Bard) and her race's line. Out on
  her own nights she grows along her road by herself.
- **Her skill tags say what battle does (#363).** Every number and target on her skills' tags is read from the battle
  code: a heal or a card names Trick power (Heart Mend and Tea Party said Healing power, her spades and clubs Spell
  power); plays that hit several targets say how (Fifty-Two Pickup's 8 cards at random foes within 3, Juggler's Volley,
  the Grand Finale, Wonderland's whole field, the cat's skills measured from the cat); ranges Long Throw lengthens say so
  ("Range 5 (7 with Long Throw)"); barriers, curses, hats and court-card effects have tags with their numbers; and her
  debuffs say their odds go by her Trick power against the target's Magic Defence. Her descriptions were put right where
  they said more than battle does: only her spades and clubs can strike critically, a heart in Deal Fate *may* charm,
  Hex Card and Hat Trick take 90% of the time, The Prestige moves no boss, Marionette Strings cannot pull a dwarf or a
  foe under an open umbrella, and a Joker juggled or thrown in the Grand Finale plays as a heart or a spade.
- **Magician** is her human racial class. Its four evolutions are racial too: the **Arcane Harlequin**, **Phantom
  Illusionist**, **Fate Dealer** and **Wicked Wonder**.
- **Her automatic levels lead to Wonderland** (`GUEST_SETS.trap_trick.road`, js/data/guests.js): Magician, Phantom Illusionist, Mad Hatter, then the Wonderland Witch. She has Wonderland from level 55, so she has her domain when you meet her. A Trap Trick who had already started down the Paradox Magician's road goes on with it. If you pick her levels yourself, every road of hers is open as before.
- Her ten job classes: **Grand Prestidigitator**, **Arcane Jester**, **Hex Dealer**, **Mad Hatter**, **Phantom
  Puppeteer**, **Masquerade Sorceress**, **Cheshire Trickster**, **Queen of Spades**, **Grand Trickster** and
  **Cat's Paw** (her black cat, below).
- The owner's class sheet had fifteen job classes that overlapped, so six were folded into others. The header of
  data/trick.js says which went where.
- Her jobs are arcane, so as a human she gets Academy Schooling: Max MP +15%.

**Trick power** drives her card magic. Her Intelligence and Dexterity count the same in it (each one's modifier ×0.75, so
only an even score adds), plus her trick levels and her gear. On top of that, **her act grows with her**: every card she throws in harm hits 0.8% harder for each level
she has (+40% at level 50).

**Her deck** (the Magician's Deck passive, from Magician 1) is a real deck: 52 cards and 2 Jokers, shuffled when a
fight begins.
- **Drawing.** She starts with 3 cards and draws 1 each turn, up to 5 in hand. Card Sharp (Arcane Harlequin 3) draws
  2, and Full Sleeve (Wicked Wonder 1) raises the cap to 7. When the deck runs out, her played cards are shuffled back
  in.
- **Suits.** Every card play uses the cards she holds. Spades cut, hearts mend, clubs knock and diamonds guard, and
  a higher card hits harder.
- **Poker hands.** **Show Hand** (Magician 4) lays down her whole hand as a poker hand, from a high card up to a
  royal flush at 4×.
- **Seeing the hand.** The battle card shows her hand face up to your side, and face down when she is against you.

**Some of what she does:**
- **Trap Card** (Grand Prestidigitator 3) is a free action: it doesn't use her turn. It lays her lowest card face
  down on the field, and the first foe to step on it springs it.
- **Hat Trick** (Mad Hatter 1) puts a top hat on a foe. Her cards never miss it, and it may fumble. If it falls, the hat
  comes home with two cards.
- **Phantom Double** (Phantom Illusionist 1) is a pair of doubles that take blows aimed at her.
- **Long Throw** (Grand Prestidigitator 10) is a passive: her thrown card plays reach 2 cells farther.
- **Grand Finale** (Grand Trickster 3) plays every card in her hand at once.

**The Wonder Garden is top tier.** Everything of hers that opens it sits at the top rank of its class:
- **Into the Wonder Garden** (Phantom Illusionist 5). She steps into the garden and nothing on the field can touch
  her; poison, bleeding, burning, festering, blindness, slowness and fear stay behind on the field. At the start of
  her next turn she steps out at a cell she chose within 8, with 30% of her HP back and 3 cards drawn. (Paradox's
  garden gives 50% and 2.)
- **Wonderland** (Wicked Wonder 5) is her domain. The whole battlefield becomes the Wonder Garden for 5 rounds, and she
  can open it again 5 rounds after it has ended, however it ended, as often as the fight lasts (#470). Both go by the
  battle's round counter, however many turns she takes in a round. The fight is taken there and fought on a chessboard among her roses (see
  Settings → Battle graphics → Domains).
  - **Foes** are all slowed. Nothing resists it and nothing removes it while it stands.
  - **Debuffs on her**: each time a foe tries to put a debuff on her, there is a 50% chance that it turns into the
    opposite buff, for as long as the debuff would have lasted, whether or not she would have resisted it. Defence,
    Magic Defence and Attack down turn into up, and Blinded into more Accuracy. Slowed and Rooted turn into Hasted.
    Poisoned, Burning and Bleeding turn into a resistance to the same (half as likely to take hold, and half the
    damage). Festering, rotting and wounds that will not close turn into regeneration. Stunned, Asleep and Frozen
    turn into Wide awake (none of the three lands on her). Charmed turns into a guarded mind, Frightened into Blessed,
    Silenced into Empowered, Marked into 20% less damage taken, and Taunted into Hidden.
  - **Her friends** (summons and her cat too, not her) each hold a random card from her deck, and get another at the start
    of each of their turns. It shows over their heads. The card goes with every attack they make with their weapon,
    once an attack for each foe it lands on: plain attacks, weapon skills, counter-attacks and free strikes. Spells, and
    skills that do not use the weapon, carry nothing. A card is worth 5 + 45% of Trap Trick's Trick power, by its rank. A
    spade cuts (court cards also leave Bleeding), a club strikes and knocks back a cell (court: may stun), a heart heals
    whoever attacks and never the foe (court: cures debuffs and leaves Regenerating), and a diamond puts a barrier round
    whoever attacks for 3 turns (court: Magic Defence up). A Joker is a heart for one below half HP and a spade for
    anybody else. The aim panel says what the card held will add.
  - **She** moves by stepping through the garden: her move becomes a teleport onto any open cell up to 9 steps away (counted like a walk, |dx| + |dz|), whatever stands between, with no
    path and no free strikes on the way.
  - **Her attacks**: whenever she attacks, with a skill or a plain attack, 60% of the time 1 to 3 cards off her deck
    fly after the foes she struck, each for 5 + 45% of Trick power by the card.
  - **Her defence**: her Evasion counts for nothing in it. Instead, once a round, the first attack that would hit
    her misses: an automatic dodge, spells included. A round runs from the start of her turn to the start of her
    next.
  - It ends at once if she falls or is stunned, asleep or frozen.
- **Paradox** (Grand Trickster 5) is a passive, once a battle: the blow that would fell her didn't happen,
  instant death too.
  - She is left at 1 HP, rid of poison, burning, bleeding and festering, and in the Wonder Garden for 2 turns: she
    sits out her next turn there and steps out at the start of the one after, with 50% of her HP back and 2 cards drawn.
  - It can't happen when she is the last of her side still alive. A summoned creature doesn't count.

On Auto she plays all of this herself. In tests she beat ogre packs at levels 20 to 50 and vampire brides at 73. A
pair of elder lich bosses at 73 still beats her: they outrange her and she can't heal through it.

**Her black cat (Cat's Paw).** The black cat from her own game, with its wine collar, its bell, four white feet and a
white tip to its tail. Cat's Paw is a job class of 10 levels (it needs Magician 1), and everything in it is the
cat's. She takes its first level at her second level, so every Trap Trick you meet already has it.
- **The Black Cat** (Cat's Paw 1) is a passive. When every fight begins, her cat is sitting at her feet (it rings
  its bell once), and it stays to the end: if she falls, it stays. It fights on her side and is led as she is, by
  you or on Auto. If it falls, it is gone for the rest of that fight. When only the cat is left on her side, the
  fight is lost.
- It is a cat of her level. It is 64% as strong as it could be with one Cat's Paw level, and 4% stronger for each
  level after (100% at the tenth): HP, blows, Defence and Magic Defence. It claws, and a claw may leave a foe
  Bleeding. It pounces with **Pounce**, a leap of 2 or 3 cells for 120% that may Blind the foe for a turn.
- **Two Herrings** (Cat's Paw 2) is a free action, 3 SP: wherever the cat is, it eats. It heals 25% of its HP, and
  its next blow that lands in its next 3 turns strikes 50% harder.
- **By Scent** (Cat's Paw 3) is a passive: +15 Accuracy for the cat, and at the start of each of its turns every
  Hidden foe within 3 cells of it is found.
- **Go On, Then** (Cat's Paw 4) is a free action, 4 SP: she points at a foe within 5 cells of the cat. The cat runs
  to a cell beside it (climbing as a cat climbs) and pounces, without spending its own turn.
- **Ring the Bell** (Cat's Paw 5), 5 MP: friends within 2 cells of the cat shake off Charm, Fear and Sleep, and foes
  within 2 cells of it may be Silenced for a turn.
- **Nine Lives** (Cat's Paw 6) is a passive, once a fight: the blow that would fell the cat doesn't. It lands on its
  feet with 40% of its HP, rid of poison, burning and bleeding. Instant death too.
- **I Sit by That Door** (Cat's Paw 7) is a passive. While the cat is beside her, a foe that strikes at her from
  beside her is struck back by the cat, once between the cat's turns.
- **...Three Herrings** (Cat's Paw 8) is a passive that makes Two Herrings better: it heals 40% (not 25%), and the
  cat's next two blows that land (not only the next one) strike 50% harder.
- **Black Cat Crossing** (Cat's Paw 9) is a passive: every blow the cat lands may leave the foe Marked for 2 turns
  (50%), and a Marked foe takes 20% more damage from everyone.
- **What's Your Name?** (Cat's Paw 10) is a passive. The cat is a quarter stronger in everything, has +10 Evasion and
  +1 move, and Nine Lives sets it on its feet with 60% of its HP. She asked its name, and it told her. It isn't
  telling you.
- The cat is its own model from her game, built from the same parts, and this game's beast animation moves it: it
  walks, runs, pounces and lies down, and its three-part tail sways and curls.
- **Older saves.** A Trap Trick met before Cat's Paw existed, and not yet in your party, is rebuilt on her road at
  the same level, so she has her cat too. One already travelling with you keeps her levels as they are. The journal
  says once that she has a new class: her next levels can go into it, or a Codex of Unmaking lets her choose them
  again now.

**Her things** are Legendary, only she can use them, and each can be tempered to +3 with 4 affixes.
- **Fifty-Two Wonders** is her deck, a weapon that runs on Trick power and grows with her.
- **Raincheck** is her umbrella, carried in the off hand. It grants **Open the Umbrella**, which cuts ranged blows and spells by 40%
  and stops knockback. While she simply holds it:
  - **No fall damage.** Knocked off a ledge in battle, or dropping a long way in the world, she lands unhurt.
  - **1 time in 5, what is sent at her goes back.** An arrow, a gunshot, a thrown weapon or a spell (harmful spells and
    curses alike) bounces off the umbrella. She takes nothing; whoever sent it is hit by it instead, with all its effects,
    resisted as that attacker would resist it. This covers shots fired as a counter and Overwatch shots too. Melee blows are never
    turned back, and World Item powers never are. From an area spell only her own share comes back. A reflected attack always
    lands and cannot be reflected again. If it kills its sender, the kill is hers. The roll comes first; if it fails and
    the umbrella is open, the 40% cut still applies. The attack forecast shows the odds, and the battle AI weighs them.
- **Curtain Call** is her signature dress.

No other card or umbrella weapon exists. The black staff from her own game stays in her own game.

**Model.** With **Detailed models** on (the default), she is her own model from her own game, *Trap Trick*. It is
the same build, voxel for voxel, ported unchanged: 53 parts and about 19,600 voxels. That covers her top hat with
its card, her curls and bow, the card-trimmed skirt in twelve panels, the cards hanging from her belt, and her
faces and hands. This game moves her:
- Her skirt flares out from her knees as she walks and runs.
- Her back hair and bow tails stream behind her when she moves. The cards at her belt swing.
- She blinks every few seconds.
- Her face changes with what she is doing: smug most of the time, a smile in a fight, a wink when she casts, happy
  when she cheers or waves, surprised when hit, eyes shut when down or asleep.
- Her hands grip her deck and umbrella and rest open when empty.

With Detailed models off, she is the classic blocky body in the same colours, with cards in one hand and the
umbrella in the other.

**Thistlewick, her own country** (the owner's ask: bring her town, the hills, the Academy and Reiner's farm over
from her game, *Trap Trick*, with all her models, but not her battle system or her story). These are her own scenes,
voxel for voxel, baked from her game (tools/bake_tt.mjs), walked the way her game walks them (her floors, walls and
doors, js/tt/walk.js). Each place is a map of its own, like your land.
- **Getting there.** A signpost stands just south of the **Roadside Waystation**: *Read: the trail to Thistlewick*.
  A see-through picture of the town turns in the air over it, so you can't miss it.
  The trail takes **3 hours** on foot. Your horse comes with you, and you can't set out from a wagon. You come back
  the same way, to the same post.
- **Thistlewick.** Her market town, with its **22 townsfolk** going about their day: the baker and the baker's boy,
  the smith, the fruit seller, fishmonger and flower seller crying their wares, the minstrel, the woodcutter, two
  guards on patrol, children running about. Walk up to one and **Talk to** them for one of their own lines, in a speech
  bubble over their head. From 9 PM to 6 AM everyone but the guards is indoors. Hens peck about the south street and
  scatter when you come close. A cat on a wall turns its head to watch you.
- **The ways out of town.** The **south road**: walk on to Reiner's farm, take the trail back to the borderlands, or
  stay. The **east road** goes up to the Mage Academy. Walking between her places takes 10 minutes.
- **Reiner's farm.** The yard, the barn, the well, the beehives and the old oak. Go in at the cottage door to the
  kitchen. **Sit by the hearth** to rest an hour. **Scatter grain** for the hens in their run, and they come running.
- **The Mage Academy.** The grounds inside the gate, the great hall and its floors and stairs, Owl House and Hare
  House. Its doors open as you walk up to them and shut behind you. Her signs work as in her game. The
  **timetable** gives the first years' day. The **library** gives one of her ten books to read. The house doors take
  you in and out of **Owl House** and **Hare House**. A dormitory **bed** lets you sleep until 7:00, from 6 PM to
  7 AM. A **locked door** tells you why it stays shut.
- **The Wonder Garden.** At the end of the alley off the market square there is a hatch in the ground. **With Trap
  Trick in your party** it opens, and you both go down into her garden: its summoning rings turn and its cards float.
  Step out of the circle in the middle, then back into it, to come up in the alley again. Without her, the hatch
  will not move.
- **The map.** The Map tab and the corner map show her own overhead picture of the place you are in, with its
  landmarks and you on it (indoors, the Map tab says which room you are in).
- **Saving.** Save anywhere there and you load back to the same spot. The borderlands keep your place by the
  signpost.
- **What is not there.** No monsters and no fights, no digging or building (her ground can't be broken), and no
  watch or crimes. The Chronicle won't send you anywhere from there; take the trail back first. Her own battle
  system and her story stay in her game.
- **The camera** comes in closer at walls, as hers does, and stays inside the room you are in.

**Settings → Aura graphics** controls quality, animation, density, distance, count,
target filter, battle effects, style and what it shows. On a slow phone use Minimal,
Still or Off. Visible strength begins at level 30 for martial and magical characters alike.

**What an aura looks like** (the owner's ask: a level 30 aura and a level 100 aura must look different, and
there must be karma, class and mastery auras; then: subtler, and burning like fire, as auras do in the *Frieren*
and *Overlord* anime; every look here is this game's own).

Style **Flame** (the default) is power burning off the body. Tongues of soft light cling to the figure's
outline and lick upward. Each is hot at its root, takes the colour of the class's kind, and fades at its tip.
A few dozen faint particles overlap into the glow, so it stays quiet around ordinary people and only towers at
the top:

- **30:** a low, faint flame about the legs.
- **45 and 60:** it climbs to the waist and then the chest, the tongues grow longer, and from 60 a wider glow
  breathes round it.
- **75:** it covers the whole body, and tall tongues rise off the shoulders past the head.
- **90:** the tall tongues reach higher, a few embers lift off the tips, and the ground under the feet glows.
- **100:** the flame towers over the head.
- **The kind sets the colours:**
  - warriors burn yellow, orange and red
  - arcane casters blue and violet; divine casters gold
  - the grave burns violet with green tips
  - and so on, as listed under "The class's kind" below
  - shadow, death and hellfire burn with black smoke in the flame (red-black for hellfire)
- **What it shows: Everything** adds these to the flame:
  - **Good:** gold tips and a thin golden ring over the head.
  - **Saint:** a white-gold flame and a brighter ring.
  - **Evil:** black smoke rising in the flame.
  - **Fiend:** a crimson flame in heavy smoke, with red eyes.
  - **Mastered classes:** a small star for each class at its last level, turning slowly overhead.
  - **World Item:** tips that shift slowly through every colour.
- **Saved settings:** a setting saved with Dynamic before Flame existed (Dynamic was the default) is moved to
  Flame once. Choose Dynamic again in Settings to keep it.

Style **Dynamic** builds the aura in layers that join as the level rises:

- **30:** a faint haze of colour around the body and a thin column of rising motes.
- **45:** a ring of light on the ground with a glow running round it, and the class's mark (below).
- **60:** strands of light winding up around the body.
- **75:** a second broken ring turning the other way, and a wave of power rolling out from the feet.
- **90:** three orbs with tails on tilted orbits around the chest, three strands, and two waves.
- **100:** a crown of light turning over the head, a pillar of light, and sparks thrown off the body.

Motes, rings and strands also grow thicker, taller and brighter with each level inside those steps.

**The class's kind** is the kind most of your class levels belong to. It sets the colours, how the motes move
and the mark: Flame (warriors and knights: flickering tongues), Shadow (thieves, assassins, ninja, dark knights:
dark smoke), Ki (monks: rings rising), Song (bards: notes), Wild (rangers, druids, beasts: leaves), Arcane
(arcane casters: runes), Divine (divine casters: rays), Spirit (Spiritualists: orbs), Death (necromancers and
undead lines: wisps sinking), Infernal (demon and devil lines: embers and red smoke), Frost (falling snow),
Storm and Spark (sky and storm lines; Gunners and automata: crackling arcs) and Dragon (dragon lines: embers).
A monster with no classes gets the kind of what it is.

**What it shows: Everything** adds these on top in Dynamic (Level and class leaves them off; Level only drops the
mark, and in Flame the black smoke of the dark kinds, too):

- **Karma.** Good (150 or more): a golden halo and light drifting up. Saint (500 or more): the halo, wings of
  light behind the back, and white feathers falling. Evil (−150 or less): a dark pool at the feet with wisps
  crawling up out of it. Fiend (−500 or less): a wider pool, black smoke pouring off the shoulders in two
  horns, crimson cinders, and eyes that glow red.
- **Mastered classes.** A star circles above the head for every class at its last level (up to 8), in that
  class's colour. Three or more are joined by a ring of light.
- **World Item.** Carrying one equipped turns two rings of every colour at the waist.

Style **Classic** keeps the old single swirl that only changes colour and strength. Animation **Flowing** is
now the default for new settings; a saved Still stays Still until you change it.

**Weapon graphics** (the owner's ask: Legend and World weapons need models of their own on the character who
holds them, and affinities show as particles that don't cover the weapon; every look here is this game's own).

- **Own models.** Every Legend, Divine and World weapon (120 now: the 24 below and the 96 under **Legends and
  World weapons**) is built as its own voxel model and drawn in the hand of whoever holds it: you, companions
  and the people you made. Knuckles and wraps of Legend or World grade are drawn on both fists. Crocdabal, Staff of the Wandering
  Sage, Swansong Lute (black, a white feather pattern on its back, a swan's neck below the fist), Star-strung
  Harp, Razor Edge, Frost Pain, Demon Sword Kilineiram, Sfeiz, Hyumilis, Fel Iron, Dark Warrior's Greatsword,
  God Slaying Emperor Blade, Takemikazuchi MK 8, Amaterasu & Tsukuyomi, Susanoo, Houyi's Bow, Ginnungagap,
  Longinus, World Savior and Billion Blades. Spuit Lance, 3F, Shadow of Yggdrasil and the Staff of Ainz Ooal
  Gown use the model their story owner carries. A forged copy keeps the model of the weapon it was forged
  from. Story characters keep the gear the story gives them.
- **Affinity particles.** Every weapon, ordinary ones too, shows its affinities as small particles around the
  working end: its damage element, an element added by forging, its on-hit effects (Burn, Slow or Freeze,
  Poison, Bleed, Festering, Fear, Blind, Root, Shock), life drain, and a flame, frost, storm or blood metal.
  Fire: rising embers and flame licking the edge. Cold: frost drifting down. Lightning: sparks and small
  forked arcs. Holy: rising light. Dark: smoke with violet sparks. Fear: pale wisps winding up. Poison and
  blood: drops gathering and falling. Festering: yellow smoke. Arcane: motes circling the blade. Sonic: rings
  spreading out. Nature: leaves. Water: spray. Several affinities interleave along the same blade. Each
  particle has a solid core under its light, so it still shows by day.
- **Legend glow.** Legend and Divine weapons also glow in their own colour along the blade with motes around
  it. World Items shimmer in every colour, with a ring of every colour turning at the tip.

**Settings → Battle graphics → Cinematic camera** (#366; `js/game/battlecine.js`): *Clutch moments* (the default),
*Every kill* or *Off*. In a clutch moment the battle camera leaves its place over the field for a close, moving shot
with black bars top and bottom, and the blow that decides it lands in slow motion:

- **The last of a side falls** (the blow that wins or loses the fight): low and close, sweeping round them.
- **One of yours falls**, or **a boss or someone of the story is killed**: over the striker's shoulder, or low beside them.
- **Someone comes back** (Raise Dead, Resurrection, a second life): the camera rises with them.
- **A blow survived on a sliver of life** (12% or less left): "Still standing".
- **A blow slipped on your last legs** (at 25% life or less): "Close call".
- **A great skill** (tier 8 magic and above, super-tier, a World power, a race's own once-a-fight art, Wonderland, or a
  skill with a six-turn wait or longer): the camera circles its user as it gathers, its name cut in across the screen.
- **Any other killing blow** that cuts someone down from over half life in one blow, or with a critical hit, but not
  within seven seconds of another shot. On *Every kill*, every killing blow, with the same wait between them.

At the faster battle speeds the shots are shorter, but not as short as the rest of the fight, so they can still be
seen at ×4. A shot is never put inside a wall or behind one: with no clear place for it, the camera stays where it
was. Skipping a fight skips them too.

**Settings → Battle graphics → Domains (Wonderland)** (#367; `js/game/domain.js`): *Full* (the default) or *Simple*.
In Full, when Trap Trick opens Wonderland the fight leaves the world for her Wonder Garden and is fought there until it
closes. Her cards go up round her, a heart closes over the screen, and it opens on her garden: the Heart Castle and the
moon, then down onto the field, then her. The field is a chessboard, a square to each cell, as high as the ground there
was; what blocked the way is a hedge, a toadstool or a standing card. When the domain ends the heart closes again and
everyone is back where they stood. Simple marks the open ground with a glow and petals instead. Only the drawing
changes: the rules of Wonderland are the same in both, and in a co-op fight each player's own setting is used.

**Settings → Battle graphics → Skill and spell effects** (#368): *Spectacular* (the default) or *Simple*.
In Spectacular every active skill, spell and art in the game has a look of its own, worked out from what it is
(`js/data/spellooks.js`): what its name says it does (about 80 kinds: a storm, a bell, a hand out of the ground, jaws,
a wall of fire, a drawn cut, a shell of plates...), its element's colours (or blood, bone, stone, shadow, stars), the
magic circle of its school, and how great it is. `js/game/spectacle.js` plays it out with the pieces in
`js/render/forms.js`.

- **Cast with what is in hand** (#440): a spell or a skill is called on through the weapon. Light climbs it and sparks fly from
  it in the manner of the element. A gun stays aimed, a circle turns at the end of its barrel and the spell goes out of it; the
  free hand runs down a blade and the cut throws the spell; axes and hammers come down with it, spears thrust it, a bow
  draws an arrow of light, staffs and wands point, instruments are played. On oneself the weapon is turned to the ground.
- **Every weapon sends out its own shot** (#441): only a bow shoots arrows. A scepter sends a bolt of light, a staff a ball of its
  magic, a wand a quick dart, an orb three lights winding round each other, a grimoire glowing pages, an instrument notes or
  the beat of a drum, a sword or a fan a cut that flies on. Axes, javelins, spears, daggers and hammers are really thrown and
  are back in the hand a moment later. The colour is the kind of damage. The same for monsters, guardians and story fights.
- **Magic circles.** Arcane, divine, nature, death, song, spirit and Trap Trick's own are different circles, turning
  under the caster. From tier 7 they stand one over another; a tier 10 or super-tier spell raises a dome of them.
  Round someone casting super-tier magic the dome stands until the spell goes off, and flies to pieces if it is broken.
- **The light goes out.** The greater the spell, the darker the field grows round it, and its own light falls on
  everyone near.
- **From the story**, drawn the way it describes them, in this game's own shapes: Fallen Down (a blinding column, and the
  ground split under it), Ia Shub-Niggurath (a black breath over the field, then a black sphere that gathers and comes down),
  Reality Slash (the space itself is cut and hangs open), Grasp Heart (a phantom heart, held up and crushed), Dragon
  Lightning (lightning in a dragon's shape), Negative Burst (a wave of black light), Hell Flame (a small black flame, then
  all of them burning), Sixfold Slash of Light (six cuts at once). Everything else is this game's own.
- **Arms and claws**: cuts leave a bright trail; a drawn sword is one line across them; heavy blows split the ground;
  thrusts, palms, tails, bites and claws each have their own. A plain attack stays quick and plain.
- **Hard blows**: a critical hit or a killing blow flashes a cross of light on whoever takes it.

An ordinary skill takes about as long as before; a great one takes up to about a second longer (at ×1; less at the
faster speeds). Simple keeps the small effects of before, and is the one to use on a slow phone. Only the drawing
changes; no rule or number does.

**Settings → Battle graphics → Characters speak in battle** (#369): *Everyone* (the default), *Not my own character*, or
*Off*. People say something now and then during a fight, in a bubble over their head and in the battle log.

- **When.** As the fight begins; on a heavy wound; when they are down to a third of their life, or to the last sliver of it;
  when a friend is close to falling, or falls (they call the friend's name); their own last words; coming back, and whoever
  brought them back; being healed; a great skill; felling a boss; being the last one standing; winning. Small wounds,
  kills, dodges and blocks only sometimes: never every hit, and nobody repeats a line in the same fight.
- **Who says what.** Rimuru, Rudeus, Frieren, Trap Trick, Brain, Clementine, Hamsuke, Zenberu, Foresight and Gondo each have
  words of their own. Everyone else speaks by their personality (Devoted, Cowardly, Cruel and so on), and your foes by
  what they are: soldiers, bandits, goblins, ogres, lizardmen, bafolk, demons, liches, dragons. Beasts and the mindless
  dead only growl, howl and rattle.
- **In a bout** (the arena, the Ranked Ladder, sparring, a duel) nobody has last words: they yield.
- All the lines are this game's own. The Tomb's named people say nothing here, and the keepers of the World Items keep the
  lines they had. The words are written, not voiced.

It is only for show: no roll or rule changes. (`js/data/battlelines.js` has the lines, `js/game/battletalk.js` decides who
speaks and when.)

**Settings → Weapon graphics**: Models (Own, or Plain for the ordinary model of the weapon's kind), Effects
(Everything, Legend and up, Off), Amount, Distance and How many weapons. On a slow phone use Light or Off.

**Two-handed weapons** (`js/data/twohands.js`, `js/rpg/twohands.js`, #446 and #447) take the slot a shield or a second
weapon would have had. Three things make up for it: affixes count twice on them (Combining gear, above), what your
attribute and your classes add to a blow counts twice with a two-handed melee weapon, and each kind has a perk of its own:

| Weapon | Its perk |
|---|---|
| Greatsword | A blow that lands carries on into one more foe beside you, for 60% of the damage |
| Greataxe | 40% more damage to a foe below half its HP; a kill brings your next turn a quarter sooner |
| Warhammer | Each blow that lands dents the foe's armour, up to five: every weapon that hits it does 5% more for each, until the battle ends |
| Halberd | Once a round, a foe that steps into its reach is struck for 70%, and stops there if the blow lands (a boss does not stop) |
| Spear | 25% more damage at two cells; a foe right behind the one you hit takes 70% too |
| Scythe | 12% of its damage comes back as HP; a foe falling within four cells, whoever killed it, gives back 12% of your HP and MP |
| War fans | A blow that lands is followed by one from the other fan, for 65% |
| Longbow | 10% more damage for every cell past the third, up to 50% |
| Shortbow | A turn spent shooting brings the next one a quarter sooner |
| Staff | 20% more spell power and healing power |

The two-handed guns each fire their own way already (next). tests/twohands.test.mjs.

**Shields worth a hand** (`js/data/shieldlegends.js`, models in `js/render/legend_shields.js`, #448). Three Legends and a World
shield, found the way every weapon kind's are. All four are this game's own, and all four block (25%, 40% while guarding):

| Shield | Level | Defence / magic | Also | Where |
|---|---|---|---|---|
| The Innkeeper's Table | 34 | 9 / 5 | Max HP +5%; friends within 2 cells take 10% less damage | The Golden Pavilion in E-Rantel, from Orichalcum rank |
| Keep Off the Roses | 48 | 11 / 6 | Whoever hits you up close takes 25% of the damage back; 1% HP a turn | Vampire Brides (6%) |
| A Piece of the Hill | 60 | 13 / 7 | Max HP +8%, up to 20% less damage as your health runs down; stuns, sleep, charm, fear and roots land 30% less often | Always from Grandfather Underhouse |
| **Hearthwall** (World) | 85 | 19 / 10 | Max HP +15%, slash, pierce and blunt damage -25%, 25% to counter, +10% damage; friends within 2 cells take 15% less. Grants **Room for Everybody**: you and every friend within 2 cells take half damage until your next turns, and for 3 turns have 25% more Defence and get 5% HP a turn | Grandfather Underhouse's casket |

- **Grandfather Underhouse** (The Hill with a Chimney, 414, 594, level 90) is a tortoise so big that the first house ever built was built on him.
  He puts up with three attacks between his turns. The fourth sends him into his shell until his next one: whoever is beside him
  is thrown back, and attacks do him 85% less. If nobody attacks him from one of his turns to the next, he puts his neck out to see
  what is the matter, and everything does him 60% more. Before the fight you can hear him out: watch the chimney, and do not
  answer while it is still puffing (`js/rpg/shieldrules.js`, `js/game/guardtalk.js`). Auto knows the rule.
- **Before and after** (level 95, everything +3 with five affixes at V): Skyrender with Hearthwall wins 28 of 32 against Kingsfall and
  Skyrender, 17 of 32 against Skyrender and The Last Thread, and 32 of 32 against a sword and the best shield there was before.
- Gear that resists a kind of damage no longer undoes a better resistance of the body that wears it: the better of the two counts.

**Guns** (`js/data/guns.js`, models in `js/render/guns.js`, #429). Beside the musket and the pistol there are six more kinds,
each made in every metal from iron to adamantite, and each firing its own way on a plain Attack:

| Gun | Hands | Reach | What it does |
|---|---|---|---|
| Revolver | one | 4 | A critical hit fires once more, once an attack. Goes in either hand, beside a pistol or another revolver |
| Shotgun | two | 3 | 40% of the damage to every foe next to the target; 30% more to a foe right beside you |
| Rifle | two | 8 | 15% more damage if you have not moved this turn; 20 less accuracy against a foe right beside you |
| Repeater | two | 5 | Two shots at 60% each, rolled apart |
| Assault rifle | two | 6 | Three shots at 42% each, rolled apart |
| Hand cannon | two | 4 | 50% to every foe next to the target, and a 35% chance to knock the target back a cell |

- Any skill that needs a gun takes any of the eight (`suits`). Rangers, Engineers and an Automaton's Gunner Frame are trained in all
  of them, and a new Ranger or Engineer may start with a revolver, a shotgun, a rifle or a repeater.
- Three named guns of each kind (`NAMED_GUNS`), on shelves by guild rank or on whoever picked them up. A plain smith keeps two
  kinds, the Den a few more; Feo Jera has the ones nobody else makes. Most can be made at an anvil, or combined out of two others.
- The burst, the spread, the knock and the extra shot are rules (`Battle.gunOf`, `burstOf`, `gunAfter`), and the battle AI, the
  forecast and auto-equip all count them (tests/guns.test.mjs). Each has its own flash, shot and report.
- CZ Delta carries an assault rifle, as the story has it: silvery white, grey at the front.
- **Three Legends and a World weapon of each of the six kinds** (`js/data/gunlegends.js`, models in `js/render/legend_guns.js`),
  found the way every other kind's are (**Legends and World weapons** below). The first of each is on a shelf from Orichalcum or
  Adamantite rank, the second is dropped by one kind of monster, the third is carried by the guardian of the World weapon:

  | Kind | Bought | Dropped | The guardian's own | World weapon, and its power |
  |---|---|---|---|---|
  | Revolver | Small Blind | The Cold Deck (Vampire Bride) | Table Stakes | The Seventh Chamber: Count Them |
  | Shotgun | Get Off My Land | Dragon's Cough (Hell Hound) | Wake the Neighbours | The Threshold: Nobody Comes In |
  | Rifle | Patience | Frostbite Mile (Frost Dragon) | Antler and Brass | Thousand-Yard Silence: Quiet, Please |
  | Repeater | A Word in Edgeways | Nettlebed (Shadow Demon) | Final Offer | And Another Thing: While We Are on the Subject |
  | Assault rifle | At Ease | Storm Drill (Death Knight) | Nobody's Orders | The Last Order: Hold Until Relieved |
  | Hand cannon | The Cook's Revenge | The Icebreaker (Frost Dragon) | Nine at Once | The Full Stop: And That Was That |

- **Their six guardians**, all level 90, all this game's own, each with a rule and a game nobody else has (`js/rpg/gunrules.js`,
  `js/game/guardtalk.js`):
  - **The Man Who Broke Even** (The Long Odds, 690, 348) tosses a coin every turn. Heads, he hits half as hard again and takes a
    third less; tails, the other way about. A critical hit on heads knocks the coin over, and it never falls heads three times running.
  - **The Doorkeeper of Nowhere** (The Door in the Field, 96, 420) keeps three paces round a door that nothing holds up. He calls one
    name a turn: that one may stand there, and hits him far harder for it. Anyone else is hurt and thrown out; blows from outside do a third less.
  - **The Hart Royal** (The Row of Hats, 156, 810) aims for a turn and fires the next. The shot hops on to whoever is nearest, a third
    heavier each time. If it comes round to him, it hurts him badly and opens his guard.
  - **The Rapid Auctioneer** (The Last Lot, 870, 486) puts something up every turn: a tonic, powder, or the coat off her own back. Hurt
    her enough before her next turn and it is yours; if not, she keeps it.
  - **The Turning Sentry** (The Unrelieved Post, 432, 798) fires along a marked line, then turns an eighth of a circle to the right.
    Right beside her is safe, and a blow from behind does a third more.
  - **Mother Ninepins** (The Ninepin Green, 990, 144) bowls iron balls that keep rolling and knock aside whoever is in the way. Strike
    one and it rolls away from you; one that rolls into her hurts her and knocks her guard open.
- What some of them talk about stands at their sites (`js/game/siteprops.js`): the green door, a ball, and eleven hats on twelve pegs.

**Legends and World weapons** (the owner's ask: three Legends and one World weapon for every weapon kind, every
World weapon behind a strong level-90 boss). All of them are this game's own: names, looks and powers. This part is about the first 24
kinds (96 weapons); the kinds that came with the class overhaul and the six guns above follow the same rules, 38 kinds in all. Code:
`js/data/legends.js` (records, powers, guardians, sites), `js/render/legend_models.js` (models).

- **24 kinds, 4 each:** dagger, shortsword, longsword, greatsword, hand axe, battleaxe, greataxe, mace, club,
  spear, halberd, shortbow, longbow, staff, wand, wraps, knuckles, katana, musket, pistol, shuriken, kunai, whip
  and instrument. Each kind has a tier A Legend (level 32 to 35), a tier B (46 to 49), a tier C (58 to 61) and a
  World weapon (level 85). Each one hits harder than the tier below it.
- **Where the Legends come from.**
  - Tier A: shops, once your guild rank is Orichalcum or Adamantite (the smith, the temple, the armourer, the
    magic shop, the fence, and the Golden Pavilion inn in E-Rantel for the flute).
  - Tier B: a 6% drop from one named kind of monster per weapon kind. For example, Vampire Brides drop the
    dagger, halberd and whip; Frost Dragons the shortsword, hand axe and spear; Eight Edge Assassins the wraps,
    katana and shuriken.
  - Tier C: a 2% drop from those same monsters, and always from the guardian of that kind's World weapon.
- **The World weapons.** Each lies in a sealed reliquary at a ring of standing stones out in the wilds (24 sites,
  each in a clearing). The guardian stands in front of its reliquary with all its escorts round it, one group that
  you fight all at once (#365): six or seven of them in all, every one level 90. The group does not attack until you
  challenge it, and once it is beaten it does not come back. The seal
  breaks when the guardian dies: the stones fall, the Journal says so, and the World weapon is in the chest. A
  World weapon cannot be tempered or runed, is never lost to a forced lock, and is never a contract reward.
- **Each World weapon's power.** Each grants a skill while it is equipped. For example:
  - The Last Thread (dagger): 260% damage, and anything but a boss left under 35% HP dies.
  - Skyrender (longsword): a line of 8 cells, allies included, ignoring half defence.
  - Farstar (longbow): a star falls on a foe up to 12 cells away and the ground burns with holy light.
  - Choir of the World (instrument): heals, more damage and regeneration for every ally within 5 cells.
  - Leash of Dominion (whip): a chance to Charm a foe into fighting for you.

  The skill's own text in the game gives its full numbers.

**The guardians: no two alike** (the owner's ask: "a plethora of very different and interesting bosses with
interesting gameplay… Not every boss should have the same personality… Maybe even mini games. Some type of mischief
boss that likes to play pranks on you"). All 43 level-90 guardians (one for each of the 38 kinds of World weapon, one for the World shield and the 4 World
Item keepers below) are this game's own; the list here is the first 28, the six with the new guns are under **Guns** above, and the one with the World shield under **Shields worth a hand**. Code: `js/data/bosses.js` (who they are and what they say),
`js/game/guardtalk.js` (the talk and the games), `js/rpg/bossrules.js` (each one's rule in the fight).

- **They talk first.** Walk up to a guardian's group and it speaks to you in its own voice. You can ask it something,
  play its game (once a day), fight, or leave. If it has not noticed you, you can strike first. Three will not play
  anything: the Star-Lancer will not come down to you, the Aeon-Keeper is counting the storm, and the Powder-Ghost
  holds its ditch.
- **The games are real.** Some test your stats (Str, Dex, Wis, Cha, Stealth, Persuasion, Herbalism; a Bard sings
  better). Some test your memory or your eye: ring back four bells in order, follow a star under three swapped
  cups, mirror a dance, answer riddles. Some are choices with a price: pay a tithe, take a punch, plead before a
  court, tend a wounded wolf. Winning or losing changes the fight (its defence, your first round, how many guards
  come, how strong its tricks are).
- **In the fight**, a banner names it, it says its first words, and a line under the log explains its rule. It speaks
  again at half health, near death and as it falls. Each has a rule of its own:
  - The Thread-Cutter ties a thread to one of you: what hurts it pulls on them, unless they strike it themselves.
  - The Noon Sentinel's day turns with its turns: a blinding flare at noon, a doze at night.
  - The Sky-Cleaver switches guard every turn: High Guard parries blades and cuts back; Sky Guard cuts shots and spells
    out of the air.
  - The Sundered King cannot fall while the Cinder Crown burns over him. Break it and he kneels. Promise him first
    and keep it, and he leaves you 20,000 and four gemstones.
  - The Moon-Hunter hunts the most hurt of you from the long grass; its prey can bite back.
  - The Horned Exarch's horn calls his warband; every warrior lost makes him angrier; a last stand when he is hurt.
  - The Red Harvester reaps whoever falls below a third of their health; its scarecrows feed it.
  - The Bell-Warden chimes one of three bells: strike that bell and it reels; strike a wrong one and it peals at you.
  - The Root-Giant never moves, but its roots spread, heal it and drag you in. Fire runs down the roots into it.
  - The Star-Lancer climbs out of reach, marks where it will fall, and falls there.
  - The Horizon Watch's beacons call knights of the fog until they are put out.
  - The Hundred Winds turns the wind every turn and pushes everyone a step; shots with the wind hit harder.
  - The Last Star-Watcher marks the ground under one of you and looses there next turn: step off the mark.
  - The Aeon-Keeper's storm rises every turn and strikes everyone outside its moving eye, then overflows.
  - The Last Scribe writes one of your names beside the Word of Ending: hurt, stun or silence it before it finishes.
  - The Hundred-Handed is blind: whoever kept still is hidden from it; five blows and it strikes all around it.
  - The Heaven-Shaker holds its peak and shrugs off blows there; knock it off, or stand on the peak yourself.
  - The Unreturning duels only the one you chose; anyone else's blow breaks the duel and its retainers rise. Keep
    the duel and it leaves the duelist 15,000 and four gemstones.
  - The Powder-Ghost's kegs blow at a touch (it too); it looses a volley every third turn, then has to reload.
  - The Last Magistrate sits in session every third turn (strike it then and pay half back) and finds someone guilty.
  - **Snickerglass, the mischief one,** splits into copies that look just like it and shuffles them; a copy pops
    with a prank on whoever struck it. Every turn it pulls another: swaps two of you, picks your pockets (a battle
    item), throws a stink-cloud, sticks a KICK ME sign on your back, tickles someone out of a turn. Once, it plays
    dead, then springs up shouting "TA-DA!" What it stole spills out when it really falls.
  - The Moonless blows a kiss a turn: three and she has you; strike her to spurn one.
  - The Beastwarden's beasts take half of every blow beside it; it whistles more out of the forest.
  - The Last Cantor's music builds to a Grand Chorus at five; every choir voice silenced drops it two.
  - The Marionette Abbess strings one of you a turn; her mannequins take her blows.
  - The Coil Without End grows back from its tail twice; cut the tail down first.
  - The Heartwood Warden sows seeds that sprout into Thornlings unless you stand on them.
  - The Echo-Sage sends out reflections of the strongest of you; each of you hits your own reflection harder.
- **Auto knows the rules.** On Auto your side steps out of marked ground and into the eye of the storm, answers the
  chimed bell and leaves the others, goes for the crown, the tail, the scarecrows and the beacons first, does not
  strike into a parry or at a guardian overhead or playing dead, and keeps out of a duel it was not chosen for.

**World Items behind level-90 guardians** (the owner's ask: "all world equipment, period, should be hidden behind
bosses… They all should be like level 90"):

- Four World Items each lie in a chest whose seal breaks only when its keeper dies: Downfall of Castle and Country
  (the Marionette Abbess), Ouroboros (the Coil Without End), the Seeds of the World Tree (the Heartwood Warden) and
  the Two Worlds Mandala (the Echo-Sage). Each keeper stands by its chest in one group with all its level-90 guards
  and escorts, fought all at once (#365).
- The Caloric Stone is no longer a Treasury gift: it lies under the black silk in the Mausoleum with the other World
  Items there, and the Avatara who come down for them are level 90.
- The World Savior chain is level 90 (see World Savior). Longinus is carried by the level-90 horror of the Katze
  Plains.
- Ginnungagap (Albedo), Avarice and Generosity (Ainz, then Mare) and the other Guardians' (Ainz arms his Guardians, under
  the Mausoleum) are on their holders, as in the story: level 100, all of them.
Suppression also changes pre-fight estimates and reduces how far ordinary wild
packs detect you in solo play. Mana Detection and Unclouded Sight last one hour.
Casting tier 6 or higher in combat drops suppression. Real combat stats are unchanged.
Frieren renews her veil at dawn while traveling independently.

Current limits include hourly off-screen travel, a fixed signature outfit even
after gear changes, and no separate aura for remote co-op player avatars. Use the same game version on all devices for co-op.

## Not finished yet

- Magic Armor needs an open adjacent tile to deploy. If the entire battlefield has no legal
  landing tile during an emergency exit, the suit leaves play and Rudeus stays on his tile.


- Shared co-op storage requires a separate Worker deployment with the WORLDS binding. GitHub Pages alone
  cannot activate it. Device-only hosts use local saves. Abrupt closure can lose changes since the last
  successful checkpoint on other devices (the founder's own device puts its newer copy up when it next opens the world). Reconnection reloads the world and cannot resume an in-flight battle turn.

- Rimuru’s overworld hunt animations indicate the matchup. Select Watch for the
  turn-by-turn fight. His Fast graphics fallback simplifies clothing and hair.
  Threatening him is a dialogue choice. There is no global weapon stance or winged model.

These are honestly missing or only partial. None of them has a button pretending otherwise.

- **The Fallen Angel's look does not yet follow *Tactics Ogre: The Knight of Lodis*.** The owner asked for it; the
  game's fallen angels use their own placeholder look (black wings, crimson tips, a cracked halo) until the design to
  follow is settled.

- **Online co-op is not finished** (see docs/ONLINE.md). Built: co-op worlds, the player menu, parties between
  players, fighting monsters together, falling in a co-op world, fighting other players, sharing the wild's monsters
  and the story's events for whichever player is there, where a full rest is allowed, the once-a-day limits, and
  premises another player owns, votes, what your character does while you are offline (guarding a lair, not a
  guild), hiring players, players' guilds and lairs, players on the wanted posters, and the Proving Ground across
  worlds (which needs the save program redeployed once). The save program can't fight ladder bouts itself, so the
  challenger's game reports them (see The Proving Ground across worlds).

- **The workers' raid happens on its one night.** You can come in late (until half past one), by the doors, or by
  Gate from inside the Tomb as its guest, but not on another night: the story fixes it. Dragon Hunt's second way in
  is never found, as in the story.
- **Guards out of sight.** With nobody near, a wagon's or the coach's guards fight the robbers in the battle
  engine without a picture: you hear the outcome, not each blow. On foot you can still let the days on the long
  road pass instead of walking it.
- **Every city beyond the borderlands is walkable: Arwintar, the Royal Capital, the Holy City, the Council City and
  Feo Jera.** In the Holy City you meet none of the Theocracy's canon people (its cardinals, the
  Scriptures), and the Cathedral is a single hall. In the Council City you meet none of the Council State's canon
  people: no Dragon Councillor comes to the hall, and the Platinum Dragon Lord's white armour is only a rumour. In Feo Jera the Dwarf Kingdom's canon
  people you meet are Gondo Firebeard and, on the day of his visit, the Sorcerer King with Aura and Shalltear (none of
  the Regency Council's members); the Regency Council never sits, and its bargain is made out of sight; Feo Raizo is
  only a rumour; and the quagoa come only as the warden's fight at the barricade, the one breach into the
  garrison's yard and the camp at Feo Berkana, never as a siege. Ambushes on the road are fought at the edge of the map where the road leaves it. The
  palaces open only for an audience: you see their throne rooms, not the rest of either palace, and the Emperor and
  the King do not hand out errands or commissions. On the night of the raids you can go to three of the eight houses; the
  other five are only told.
- **The war is not yours to win.** The battles on the Katze Plains are company-sized (10 to 25 a side, on a 25 × 19
  grid), not the clash of hundreds of thousands. Winning or losing them earns you merit and pay, but the war itself
  is still decided by the simulation and the canon timeline: the massacre on day 160 happens whatever you did.
- **Nazarick:** every floor from the First to the Tenth, and the Treasury, has something built that a guest can be
  taken to (see *The rest of the Tomb, as a guest*). What is still missing:
  - **You cannot walk in by the front door.** You go in only when the Tomb brings you (summoned, taken by its watch,
    or as a guest by Gate). The only fights inside are the workers' night, the Avatara over the silk in the
    Treasury, and Victim by the Eighth Floor's stair.
  - **The floors are much smaller than the story's,** and each is only part of what the story describes:
    - the First to Third Floors are one stretch of catacombs each with ten small mazes off them, not the great
      labyrinth the story's reference pages make of them, and their traps are three kinds only;
    - the Fourth Floor is only its lake shore;
    - the Seventh Floor is one cavern and one temple;
    - the Eighth Floor is a corner of its wilderness;
    - the Ninth Floor has only 24 of the 41 doors, and of the facilities the fan wiki lists for it, only the
      Beauty Parlor, Photo Studio Tabula and the Guest Room (with two shops of this game's own);
    - on the Tenth, the hall of the Evil Lords' statues (Lemegeton) is this game's Hall of Statues, not a room of
      its own;
    - in the Treasury, the Avatara are not drawn one by one in the likeness of each member (they are statues in
      their alcoves, and the three that come down for the silk are one golem figure); four of the six World Items
      under the silk have no names, because the story gives none.
  - **Missing people:**
    - The named characters who live on the floors built in Stage 2 have no figures there (listed under *The rest
      of the Tomb, as a guest*); characters of this game's own hold their posts.
    - On the Ninth Floor only 4 of the 41 General Maids are there (8 more have records only). On the Sixth, of
      Aura's beasts only Fenrir is the story's; the other three there are this game's own, and Quadracile is not
      there.
  - **The Guardians in the Throne Room** stand in place and have a few lines each, not conversations.
  - **The canon timeline** (the Sorcerer Kingdom and so on) still runs its course whatever side you take.
- **Only the ground's top and the look of roofs are finer than 1 m.** The ground's tops come in quarter metres and
  roofs are drawn as slopes and stairs have small treads, but walls and floors are still 1 m cubes with fine paint on their faces, a roof is a
  stair of whole blocks to stand on, and the ground beneath the top block is whole blocks, cliffs and banks
  included. Paved streets, the inside of town walls, your land's settlement and the Tomb's built floors are level
  and whole. Paths and battles still count heights in whole blocks; only where feet stand is lower.
- **Your land is yours alone, and its people stay on it.** There is no multiplayer yet: the land lives in your save.
  Its people marry only each other, and only a man and a woman of two families; nobody leaves the land, and nobody
  new comes but a new family for an empty or new cottage. Raiders burn workplaces, never homes or the manor, and
  bystanders in a siege only stand and run; they do not fight.
- **Children's lives are simple.** A grown child marries someone ordinary of the borderlands, goes to the copper
  inn or stays home, and learns an ordinary trade of the place they live; they do not become adventurers of rank of
  their own or found houses. Grandchildren do not marry or have children, and great-grandchildren are not born. You
  and your spouse do not age, nor does anyone outside your family and your land. An heir starts again at copper (or
  no) rank. A child is only born at home (nights on the road do not count), and the time scales are short so you
  can see them grow up, marry, grow old and die in one game.
- **The Holy Kingdom's war, the Kingdom's fall and what comes after are mostly told.** The timeline runs to the Elf King's death (day 281). Of the Holy Kingdom only one stretch of
  its north is a place (the Great Wall, Varrow, the liberation army's camp; see *The north*); Kalinsha, its other
  cities, its south and its capital are not, and the Sorcerer King's battle with Jaldabaoth is told. The Tomb does
  not notice its master away. Of the war on the Re-Estize Kingdom you can fight at the caravan and the crossing; the
  rest (E-Naeurl, the Royal Army's end, the fall) is told, and the royal capital is simply shut, then gone. After
  the fall, volumes 15 and 16 (the Theocracy's war on the elves, the Sorcerer King's journey, the Elf King's death)
  are told in the chronicle; the Elf Country is not a place. The timeline ends on day 281; anything after volume 16
  is not in the game.
- **Not every creature in the books is a playable race.** You can be a young frost dragon, a Death Knight, a ghost
  or a succubus, but not the other dragons (a Platinum Dragon Lord's kind, or a grown Dragon Lord's full size), the
  other undead as a race to start as (a Soul Eater, a vampire bride; an Elder Lich only as a skeleton's racial class
  at total level 20, never from creation), the other devils (an imp, an Evil Lord), or the books'
  monsters that are not peoples. A frost giant is drawn at 1.4 times a man's height, not the books' full size, so it
  fits through doors; a dragon you play is the size of a large horse at first and at most half again that, and the
  doors and rooms of the world were not made bigger for it. Where a person would sit, a dragon stands; it lies down
  to sleep in the same places a person would.
- **Some of what was added is this game's own invention, not canon:**
  - the new races' exact traits and their racial class lines;
  - how the troll, beastman, bafolk, birdman, naga, frost giant, quagoa and zern are drawn (a birdman's wings at the
    shoulders, a zern's wing cases, a naga's coils), the troll's regeneration and fear of fire, and the Giant Jarl;
  - a frost dragon you play: its claws as a weapon, wearing only rings and amulets, the classes it cannot take, its
    wing in a Shield Bash, how it grows, and its span of life; the ghost's halved weapon damage, see-through body and
    wisp; the succubus's longer charms and her horn and wing choices; the Death Knight's veins; every line and branch
    of the four, and their names (Dread Knight, Wraith, Queen of the Night and the branches);
  - everything about children: who can have them, how long it takes, how they grow, the temple's orphans, their
    trades and masters, and grandchildren;
  - every people's span of life and the age they go grey (the books say only that elves live very long: Aura and Mare
    are 76 and still children), and dying of age;
  - the land's families' lives (ages, weddings, births, old age, new families) and sieges of the land, with the
    burning and rebuilding of its buildings;
  - the Samurai's sheath rules and skill names;
  - where guns come from (a YGGDRASIL design copied by a few southern and dwarven smiths);
  - the Alchemist's flasks and its counting as Alchemy skill;
  - **Bard and Shaman** as base classes: the sources used could not confirm them as base classes in the books, so
    both, with their skills and kits, are this game's own;
  - **the Spiritualist** (an archetype class), with all its prayers, chants, passives, names and numbers, and the way
    prayers gather, break and leave marks: all this game's own;
  - the race-specific look rows and colour sets (see *Character*), and the Dullahan's carried and floating heads;
  - the twelve newer personality traits;
  - every named piece of gear not marked as from the story, and every gear number (the story's own pieces, and
    what about them is invented, are listed under *The story's equipment*);
  - the arenas, except as noted under *Arenas*;
  - garments keeping their own colours, the Draught of the Other Self and the Incense of Rebirth;
  - the arena crowd's behaviour and the gauntlet bet;
  - the scenes a conversation can open (Enri's goblin drill, Nfirea's workbench, Gagaran's drinking match, Brain's
    bout).
- **Clothes and colours.** A townsperson you give clothes to has no equipment of their own: the gift changes how
  they look, not how they fight. Hats, gloves and footwear have no colours of their own to choose.
- **Arenas:** there is no mounted jousting at the Royal Lists (everyone fights on foot). Nobody else runs the
  gauntlet, so the only bet on it is on yourself. The crowd is drawn in the
  stands of the arenas you can walk into: an arena abroad with no city to walk has nobody in its stands to see.
- **Conversations:** only the story's people in *Deeper conversations* have topics of their own; everyone else has
  small talk, gossip, asking after people, clearing the air and arguing about your kind. Demiurge, Gargantua, Victim
  and Pandora's Actor have no topics (none of them is ever met by a guest except Pandora's Actor, whose lines are
  fixed), nor do the Pleiades other than Lupusregina; Shalltear talks only on the road to Feo Berkana, since a guest
  never meets her on her own floors. What is said opens other talk, a flag or a journal line, or one of the four scenes above (the drill, the workbench, the drinking match, Brain's bout); no other talk leads to one. Gossip is about people's lives and how they see you, not about each other's quarrels or love affairs
  (nobody in town is courting anybody but you).
- Balance is rough. A level 1 character should not expect to beat the knights raiding the villages.

## Code layout

```
index.html, css/game.css
js/main.js               entry point
js/world/                terrain generation, structures, chunked voxel storage, meshing, small-voxel props,
                         the city of Arwintar (arwintar.js), the Royal Capital (reestize.js), the walkable-city
                         registry (cities.js), the map of your land (estate.js), the Tomb's floors (tomb.js;
                         the catacombs, the Seventh and Eighth Floors, the Treasury and the Great Library in
                         deep.js)
js/render/               three.js renderer (sky, light, weather, tone mapping, block paint), people (vox.js,
                         people.js, folk.js, ainz.js), animals (beasts.js, the horses' coats and wings steeds.js), the Dark Young (horror.js), the old
                         blocky models and how everyone moves and holds things (models.js), Eclair (penguin.js),
                         effects, the Graphics setting (quality.js) and the far stand-ins it draws (lod.js)
js/audio/                synthesised sound and music
js/game/                 Game (modes, exploration, interaction, saves), entities, physics, input,
                         dialogue, story scenes, battle view, the notice meter (noticeview.js), save files
                         (saveio.js), accounts (account.js), inside the Tomb (tomb.js), a floor's people at their days
                         (household.js), the Ninth and Sixth Floors' life (ninth.js, sixth.js), the other
                         floors a guest is taken to, their arches and who may enter (floor.js), co-op worlds
                         (coop.js), what they share (coopsync.js), parties between players (coopparty.js),
                         fighting together (coopbattle.js), falling (coopdeath.js), fighting players
                         (cooppvp.js), the wild's monsters shared (coopmon.js), the story's events for
                         whichever player is there (coopstory.js) and the members' votes (coopvote.js)
js/rpg/                  characters, levelling and prerequisites, the combat engine and battle traits,
                         careers, NPC creation, Nazarick relations, travel abroad, the guild base, sizing up
                         a fight (threat.js), the rival teams (rivals.js), the war on the Katze Plains (war.js),
                         melting and reworking gear (smithing.js), combining gear: infuse, distil, purge, weld,
                         fold (forge.js), auto-equip, auto-sell and auto-buy (autogear.js), the Necessary job (needs.js), tailors (tailor.js), the barber and
                         the Mirror (barber.js), children (family.js), horses (horses.js), the coach (coach.js), your land's rules (estate.js), the arenas (arena.js)
js/sim/                  time and weather, the canon timeline director, its events that last (spans.js), NPC schedules and memory, where
                         monsters and herbs are found (hunting.js),
                         nations/markets/factions/rumours/teams, quests, the people of Arwintar and Re-Estize (cityfolk.js),
                         teams that ask you along on a job (teamup.js), commissioning an adventurer (commission.js),
                         how fast someone notices you (senses.js), what people say to you (talk.js), gossip by name (gossip.js),
                         how people take a monster, your standing, and thieves caught in the act (monsterview.js)
js/data/                 races, classes, abilities, items, monsters, blocks, the affixes and resonances that combined gear carries (affixes.js), ordinary people's lines (lines.js),
                         the appearance designer's options (looks.js), named gear (gear.js), where gear is found
                         (treasure.js), personality traits (personality.js), the Tomb's people
                         (nazarick_folk.js, their records in canon_db.js), how a floor's days are kept
                         (household.js), the Ninth and Sixth Floors' people and days (ninth_folk.js,
                         sixth_folk.js), the keepers of the other floors (deep_folk.js)
js/ui/                   all menus and screens, the mini-map and town maps (minimap.js), the co-op screens
                         (coopui.js: the co-op panel, the player menu, prompts between players; menuhub.js: the menu's hub of pictures, its
                         groups of pages and Back; charsheet.js: the Character page as bars and boxes), the arenas'
                         Ranked Ladder tab (pgui.js; its game side is
                         js/game/pground.js, the house's teams js/game/pghouse.js, live matches js/game/pglive.js, unseen bouts
                         js/game/pgwork.js)
js/net/link.js           online co-op's connections (PeerJS) and the list of open worlds (MQTT)
js/cine/                 the cinematic and world-event engine: scene format and validator (format.js), compiler
                         (compile.js), player (player.js), ground changes (terrain.js), registry (registry.js), world
                         events (world.js), the developer stage (stage.js), demonstration scenes (scenes/)
docs/CINEMATICS.md       the scene-definition format and the engine's API
docs/ONLINE.md           online co-op and the Proving Ground across worlds: how they are built and what is done
vendor/                  three.js, PeerJS, MQTT.js and fflate (packs saves in the browser), served with the game
server/worker.js         the save program: a Cloudflare Worker that keeps accounts and saves on the `saves` branch,
                         and the Proving Ground's ladder (under pg/ there)
tests/                   headless tests (node --test)
```

*Overlord* belongs to Kugane Maruyama, so-bin, KADOKAWA and their licensors. This prototype is a non-commercial fan
work and is not affiliated with or endorsed by them.
