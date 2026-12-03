# OVERLORD — THE NEW WORLD (fan prototype)

An unofficial, noncommercial fan-game prototype inspired by *Overlord*. You are **not** Ainz Ooal Gown and not part of
Nazarick: you are someone else who woke up in the New World around the same time as Momonga, at level 1, with basic
gear and no special treatment. The world, Nazarick and the canon timeline carry on whether you are there or not.

It is a browser game: voxel world rendered with three.js (vendored in `../vendor/three`), plain ES modules, no build step.

## Running it

ES modules need a web server (opening the file directly will not work). Serve the **repository root** (the game imports
`../vendor/three`) and open `/overlord/`:

```sh
cd phone            # repository root
python3 -m http.server 8000
# then open http://localhost:8000/overlord/
```

Any static server works. Saves live in the browser's `localStorage` (3 manual slots plus an autosave).

Tests (Node 20+): `cd overlord && node --test tests/*.test.mjs`

## Controls

| Action | Keyboard / mouse | Touch |
| --- | --- | --- |
| Move | WASD / arrows (hold Shift to walk) | left-side joystick |
| Camera | drag with the mouse, wheel to zoom | drag on the right side |
| Jump | Space | ⤒ |
| Talk / use / gather | E or Enter | ✋ |
| Dialogue options | click or 1–9 | tap |
| Menu (character, inventory, party, quests, journal, map, world, people, guild, system) | Tab or Esc | ☰ |
| Character / Inventory / Quests / Map | C / I / J / M | from ☰ |
| Wait or rest | T | ◷ |
| Lantern | L | — |

## What is in the game

Everything listed here is playable and was exercised in a real browser (Playwright) and/or by the headless tests.

**World**
- 1024 × 1024 voxel map, built lazily in chunks: E-Rantel (walls, districts, guild, inns, temple, smiths, market,
  cemetery with a crypt), Carne Village, Hollin, a road waystation, the Great Forest of Tob, the Great Lake and the
  lizardmen villages, the Katze Plains edge, the hills where the Great Tomb of Nazarick appeared, and dungeons
  (Old Iron Mine and Sunken Crypt underground; goblin camp, hillside bandit cave, Wise King's Hollow).
- Day/night cycle with a sky and sun/moon lighting, weather that changes over the day (clear, cloud, rain, heavy rain,
  morning mist; the Katze Plains are always fogbound), lanterns in town and your own lantern at night.
- Places change on the map when the story changes them (Carne burned then palisaded, E-Rantel under the Sorcerer
  King's banners, and so on).

**Time — not compressed**
- The clock runs at 20× real time by default (10× or 30× in Settings): one in-game day is about 72 real minutes.
  Sleeping, waiting and travelling advance time honestly; the world simulation runs for every skipped minute.
- 40 canon events run on their own schedule, starting the day you arrive: the knights' raids on frontier villages,
  Carne and Gazef, the Sunlight Scripture, Momon and Nabe in E-Rantel, Hamsuke, Clementine and the Dance of Death,
  the Shalltear incident, the lizardmen war, the Re-Estize capital troubles, the Katze Plains massacre (around day 160),
  the founding of the Sorcerer Kingdom (around day 170) and the reformed Adventurers' Guild after it.
- Events happen off-screen if you are elsewhere (you hear about them later as rumours, and they appear in the
  chronicle). If you are present, several play out as scenes — Hollin and Carne raids, Ainz's arrival at Carne, the
  Sunlight Scripture, Momon at the inn, Hamsuke, the ambush of the Swords of Darkness, the cemetery outbreak,
  the bandit hideout, the god battle, the lizardmen defence, Cocytus, the Katze spectacle — some with battles you can win
  or lose. Outcomes change canon: e.g. save the Swords of Darkness or Enri's parents and they stay alive afterwards.
- Approaching Nazarick is not free: a maid warns you off, and ignoring the warning is fatal.

**Character**
- Creation in six steps: identity, race, class, point-buy attributes, appearance, origin.
- 15 races (Human, Elf, Dark Elf, Dwarf, Goblin, Orc, Lizardman, Vampire, Skeleton, Zombie, Demon, Angel, Insectoid,
  Doppelganger, Automaton) with their own stats, resistances, immunities, weaknesses (e.g. undead and sunlight,
  holy damage, poison immunity) and how society treats them.
- Overlord-style levels: a total level split between **racial** classes (28, e.g. Skeleton → Skeleton Mage → Elder Lich
  → Overlord) and **job** classes (23: 8 base, 12 advanced, 3 rare). Advanced classes need real prerequisites
  (levels in other classes, attributes, karma, deeds such as killing undead or finishing guild work). Hybrid builds are
  normal: every level up you choose which class gets the level.
- 109 abilities: active skills, passives, and spells of tiers 1–7 and 10, gated by caster level.
- Equipment slots with level/attribute requirements and armour ranks; 199 items, materials from iron to adamantite.

**Living world**
- About 150 NPCs (27 of them canon characters) with daily routines (work, meals, inn, temple, patrols, sleep in their own beds), memory of what you
  did to or for them, and affection.
- Six nations (Re-Estize, Baharuth, the Slane Theocracy, Argland, the Draconic Kingdom, later the Sorcerer Kingdom)
  with leaders, military, economy and stability that drift every few days; relations between them; 11 factions with
  reputation (towns, guild, crown, temple, underworld, lizardmen, Nazarick, the Theocracy…).
- Town markets with supply and demand: buying out a stock raises prices, events (war, the Sorcerer Kingdom) move them.
- Five other adventurer teams that go out on jobs and come back — or die where the story kills them.
- Rumours spread from place to place over days; NPCs tell you what has reached them.

**What you can do**
- Talk, ask about people and news, accept or ignore requests (8 personal quests plus a rotating guild board).
- Adventurers' Guild: register, take board jobs, earn promotion points, rank from Copper to Adamantite, with
  promotion exams at Silver, Platinum and Orichalcum.
- Trade, haggle, sell loot; rent inn rooms (and sleep in the bed you paid for), eat, rest.
- Buy property (two houses in E-Rantel; a farmhouse in Carne if the raid left it empty).
- Gather herbs, mushrooms and wheat; mine ore with a pickaxe; chop wood with an axe; cook, brew, smith and craft
  (23 recipes at stations that exist in the world). Open chests (looting someone else's is theft).
- Crime with consequences: theft, pickpocketing, trespass, assault, murder. Witnesses remember you, bounties are set
  per region, guards confront you; pay, talk, go to jail (time passes) or resist.
- Hire mercenaries for a daily wage, befriend NPCs into companions (they can leave if your karma offends them).
- Heteromorphic races are feared or attacked in human towns until you hide your face — or until E-Rantel becomes
  the Sorcerer Kingdom, after which they are tolerated.
- Found your own guild (needs level 10, a property, Iron rank or 5 quest deeds, 200c), then create custom guild NPCs
  Nazarick-style from a level budget that grows with your level: race, class, level, karma, personality, backstory.
  They live at your base and can join your party.
- **Tactical combat:** turn-based squad battles on a grid cut from the real terrain under you (height, water, line of
  sight), with initiative, movement, attacks of all your classes' skills and spells, statuses, resistances, flanking,
  fleeing, and an auto-battle option. Enemies use the same rules. Losing to monsters kills you (load a save); losing to
  people usually means being robbed and left alive.
- Save, load and autosave (at the start, once per in-game day, and when the tab is hidden or closed).

## Not finished yet

These are honestly missing or only partial. None of them has a button pretending otherwise.

- **Noble path:** no titles, land grants or court politics for the player.
- **Merchant path:** buying and selling with moving prices works; caravans, merchant licences, owning a shop and
  trade contracts do not exist.
- **Mercenary work for the player:** you can hire mercenaries but cannot sign on with an army; the wars resolve
  through the simulation and scenes, not as battles you enlist in.
- **Nazarick as ally, employer or trade partner:** Nazarick acts independently and remembers you (reputation, the Carne
  meeting, the Nazarick warning), but there is no path yet to serve, trade with or openly fight Nazarick beyond those
  scenes.
- **Off-map nations** (Empire, Theocracy, Argland, Draconic Kingdom) are simulated abstractly — they affect news, prices
  and the timeline but you cannot travel there; the map is the E-Rantel frontier.
- **Guild base:** guild NPCs stay at your house; no base building, NPC jobs (guards, shopkeepers) or rivalry with
  other guilds.
- **Companions:** no "wait here" command; only a tactics toggle and dismiss.
- **Romance, marriage and children:** not implemented.
- **Audio:** none.
- **Camera indoors** is cramped in small rooms (it pulls in close and can look grey against walls).
- Content depth: dialogue is mostly built from systems (roles, memory, news, quests) rather than hand-written lines
  for every NPC; only the canon characters have their own greetings.
- Balance is rough. A level 1 character should not expect to beat the knights raiding the villages.

## Code layout

```
index.html, css/game.css
js/main.js               entry point
js/world/                terrain generation, structures, chunked voxel storage, meshing
js/render/               three.js renderer (sky, light, weather), voxel character models
js/game/                 Game (modes, exploration, interaction, saves), entities, physics, input,
                         dialogue, story scenes, battle view
js/rpg/                  characters, levelling and prerequisites, the combat engine
js/sim/                  time and weather, the canon timeline director, NPC schedules and memory,
                         nations/markets/factions/rumours/teams, quests
js/data/                 races, classes, abilities, items, monsters, blocks
js/ui/                   all menus and screens
tests/                   headless tests (node --test)
```

*Overlord* belongs to Kugane Maruyama, so-bin, KADOKAWA and their licensors. This prototype is a non-commercial fan
work and is not affiliated with or endorsed by them.
