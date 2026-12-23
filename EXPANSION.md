# Nazarick and the living timeline: progress

This tracks the expansion requested on top of the existing game: a full Nazarick, the story's characters with real
data, and the story's events played out in the world. Each stage says what actually works now, what is partial, and
what has not been started. Nothing is listed as done if it only exists as placeholder data.

## Standing rules

- **No official character designs.** The game does not reproduce the official artwork or designs of the 41 Supreme
  Beings, Nazarick's people or any other character from the story, including in voxel form. Figures already in the
  game stay as they are and will not be pushed closer to the official artwork.
- **New figures are this game's own, and each is distinct.**
  - Each is built from what the story establishes about the person: race, sex, features, role, and what they
    carry.
  - Nazarick's household wears a livery made up for this game: plum, gold, ivory and ink.
  - Where the story does not establish someone's look, the figure does not guess at it. It is drawn so that the
    gap shows (the Head Chef is hooded), and the README says so.
  - No one is left out because their look is unknown, and no figure stands in for anyone else.
- **Facts only from the story, and only where established.** Names, races, levels, roles and who made whom follow
  the story where a source confirms them. Anything the sources do not establish is marked unknown and left unknown.
- **My own words.** Every description, line of dialogue and scene is written for this game. Nothing is quoted from
  the novels or the anime.
- **Invented things are marked** in the README.

- **The Forty-One are only talked about.** As in the story, Ainz is the only member of the guild in this world. The
  other forty appear nowhere in the game: no figure, no camp, no homecoming. The Tomb's people speak of them, and
  the records of who made whom name them. (An earlier version had them walking home to the Tomb across the
  borderlands; that invented premise is gone.)

## Stage 1: the Tomb's people, as data (partial)

Done:
- `js/data/canon_db.js`: a record for each of the 44 entries in `js/data/nazarick_folk.js`, covering race, level,
  where they are, their duty, who made them, what they carry, and their class build where one is known.
  - Every field is either filled or listed as unknown.
  - Fields confirmed against a source during this work are marked as checked.
- The records are shown in the game: each person's page through Lupusregina lists their record, with
  "not established" where the story does not say.
- The seventh Pleiades is now spelled Aureole Omega.
- The Sous Chef's race (a myconid) is now confirmed. Pestonya's dog's head is confirmed, but her race is not named,
  so it stays unknown.
- The Ninth Floor's people have fuller records in `js/data/ninth_folk.js`: rank in the household, their day, what
  is unknown, and how this game draws them. The Sixth Floor's have the same in `js/data/sixth_folk.js`.
- Pinison Pol Perlia, the dryad of the Sixth Floor's orchard, is added (race, where she is and her work checked
  against fan sources).
- Quadracile's description no longer claims a look and a kind of creature: neither could be confirmed, so both
  are left unknown.
- Class builds from the fan wiki's tables of the story's character sheets: Albedo, Shalltear, Cocytus, Aura,
  Demiurge and Pandora's Actor with levels, Mare, Sebas, Narberal, Yuri and Lupusregina by class name only. Partial
  builds are marked as partial; everyone else's stays "not established".
- The General Maids the story names, each as a record and in Lupusregina's talk, with no new figures: Cixous,
  Foire, Increment, Lumière, Decrement, Fith, Foth and Etoile, with their makers where a source gives one. The maid
  this game had called "Increa" is Increment.
- Grant, an Area Guardian, as a record and in talk only. Kyouhukou's race, Eclair's race and post (assistant
  butler), and the Head Chef's name (Shihoutu Tokitu) are added to their records.
- Three more of Aura's beasts on the Sixth Floor, this game's own and unnamed (a horned beast, a tusked boar, a grey
  wolf), drawn with bodies the game already has.

Not done:
- Attributes, HP and MP, resistances and immunities, and the rest of the class builds (the Pleiades' levels by
  class, everyone not listed above). Almost none of this is revealed in what I could check, so it stays unknown
  rather than be made up.
- The rest of the forty-one General Maids: the story does not name them all, and the unnamed are not invented.

## Stage 2: the ten floors (built and tested; partial in scale)

Every floor from the First to the Tenth, and the Treasury, now has something built that a guest can reach.

Built in Stage 2 (`js/world/deep.js`, the Fifth Floor's additions in `js/world/tomb.js`, the floors' keepers in
`js/data/deep_folk.js`, getting about in `js/game/floor.js`). README, *The rest of the Tomb, as a guest*, has the
full account.
- **First, Second and Third Floors:** the catacombs.
  - First: the barred stair from the surface, a crypt, a guard room, an ossuary, a chapel, a room of coffins and a
    guard post.
  - Second: the Great Hall, the Brides' Chamber and the Black Capsule.
  - Third: a bone pit, a pillared hall, a charnel house, vaults and crypts.
- **Fifth Floor:** the dome, its six crystals, and the Frozen Prison (a two-storey house frozen over).
- **Seventh Floor:** the lava cavern with its bridge, and the temple with a study at its back.
- **Eighth Floor:** the wilderness under an open sky, the great tree, and the cherry-blossom sanctuary with its
  shrine.
- **The Treasury:** the hall of gold, as far as its sealed door.
  - **Its watch and the raid (#354, this game's own):** four always stand it, Pandora's Actor one of them. The Tomb's
    enemy meets them on arriving. Pandora's Actor carries the Treasury inside himself, so killing him loses it for
    good; spared, he gives one piece a day. Once the Tomb's enemy has beaten Albedo, Rubedo and Gargantua hunt them in
    the open, and Sebas in his dragon form hunts them in the Tomb and the great cities. From the story: Rubedo is
    Albedo's sister and the Tomb's strongest, and is never shown; Sebas has a dragon form that is never shown. The
    looks and the rules are this game's own.
- **Tenth Floor:** Ashurbanipal, the Great Library, off the Hall of Statues.
- **Getting about:** stairs that end in arches join the First to the Fifth, and the Seventh to the Eighth. The
  Pleiad's directory and each floor's Gate go to any floor your rank or the Ring opens: the First to the Fifth for a
  Trusted Agent, the Seventh and the Tenth for an Honoured Servant, the Eighth and the Treasury for the Ring alone.
- **Keepers:** 48 of this game's own figures on every floor a guest can reach. Each keeps a day on its floor, and
  there are five meetings.
- **The Tomb's own residents:** 13 of those keepers are characters made up for this game, one in each post the
  story gives a named keeper on these floors (README, *The Tomb's own residents*): Lord Vorlund and Mother Husk
  (Second Floor), Old Wick (Fourth), Old Halvard (Fifth), Magister Orvhal and the three Coal-Wardens (Seventh),
  Brother Tegmen, the White Sentinel and Hollis (Eighth), Archivist Mehren (Tenth) and the Tallyman (Treasury).
  - Each has their own name, look, day, lines and something they do for a guest.
  - None is a renamed or redrawn copy of the story's character, and none stands in for one.
  - Lord Vorlund walks the First and Third Floors for an hour a day each, coming and going by the arches of the
    stairs: the first of the Tomb's people whose day crosses floors.
- **Tested** (`tests/deep_floors.test.mjs`):
  - every place, spot, chair and bed, and every way between them, is clear;
  - every arrival and Gate spot is clear, and every arch can be walked into;
  - who may go where;
  - every keeper is placed and answers;
  - the arches go both ways, and the Throne Room's doors stay shut;
  - closing time;
  - nothing is left behind or doubled by coming and going.

  The floors were also looked at in the browser.

Not built in Stage 2:
- **Named characters:** the story's named residents of these floors have no figures there (Shalltear, Kyouhukou,
  Nigredo, Demiurge and the Evil Lords, Victim, Rubedo, Titus, Pandora's Actor). This game does not draw new figures
  of the story's named characters; its own residents hold those posts.
- **Rooms:** built since (README, *The rest of the Tomb, as a guest*): the surface mausoleum and its doors, the
  catacombs' mazes and traps (ten small mazes a floor and three kinds of trap, not the story's great labyrinth),
  Snowball Earth, the Ninth Floor's Beauty Parlor, Photo Studio Tabula and Guest Room, the Treasury beyond its
  door, and the Throne Room for a guest. Still not built:
  - Lemegeton as a room of its own (the Tenth Floor's Hall of Statues stands for it);
  - the Ninth Floor's other facilities, and 17 of the 41 members' doors.

Built before Stage 2 (`js/world/tomb.js`):
- **Fourth Floor:** the underground lake, with Gargantua.
- **Fifth Floor:** the Glacier and the Ice Prison, with Cocytus and Neuronist.
- **Sixth Floor**, which a trusted guest can be taken down to from the Ninth (Trusted Agent or higher, or the
  ring): the Amphitheatre with golems in its seats, a jungle under an open sky that keeps the hours, the Giant Tree
  with the twins' room in it, a pool, and Pinison's orchard. All of it is much smaller than the story's.
- **Ninth Floor**, which a guest can visit (Agent or higher, or the ring):
  - the Pleiades' station;
  - the gallery of the members' rooms, with 24 of the 41 doors, all shut;
  - Ainz's door;
  - the dining hall, the kitchen, the bar, the spa, and the maids' hall with its beds.
- **Tenth Floor:** the hall before the Throne Room, and the Throne Room.

The Fourth, Fifth and Tenth Floors can now also be reached as a guest, through the directory above.

## Stage 3: routines and duties (done, at this game's scale)

Done, for the Ninth Floor (`js/data/ninth_folk.js`, `js/game/ninth.js`):
- **Fourteen people, each with their own day.** Their schedules, hour by hour, say where they are and what they
  are doing. They walk between places, around the furniture.
- **Duties:**
  - a Pleiad on watch at the station from 8 to 8;
  - the maid of the day keeping Ainz's door, in turn;
  - cooking, keeping the bar, cleaning, inspecting, and sleeping in their beds at night.
- **Meetings:** the briefing, the maids' rota, lunch, supper, the menu, and Tuare's lessons from day 59.
- **They react to each other:** the lower in rank bows to the higher in passing, and Eclair finds fault with the
  maids at work.
- **Away on story business,** by this game's timeline:
  - Sebas and Solution on the roads, days 10 and 11, then in the Royal Capital, days 12 to 58, and away when their
    orders send them;
  - Entoma there on day 58;
  - Tuare arrives on day 59.
- **Levels of detail:**
  - full walking within 48 blocks of you;
  - arriving at once further off;
  - worked out from the schedule while you are elsewhere. Their pages through Lupusregina say where each is now.

Done, for the Sixth Floor (`js/data/sixth_folk.js`, `js/game/sixth.js`), on the same engine
(`js/data/household.js`, `js/game/household.js`):
- **Four people, each with their own day:** Aura trains the beasts and walks the floor; Mare tends the forest, the
  pool and the orchard; Fenrir keeps at Aura's heels and waits for her outside at meals; Pinison keeps her orchard
  from day 75 (this game's date).
- **Meetings:** lunch and supper in the Giant Tree, the evening show on the arena sand, and Mare and Pinison in
  the orchard.
- **They react to each other:** the twins pass words on the path, Fenrir sniffs at Pinison, and Pinison bows to
  the twins.
- **Away on story business:** Mare is outside raising the hill over the Tomb's walls until day 7; after that, Aura
  and Mare are away on the days their orders send them out.
- **Levels of detail:** as on the Ninth Floor.

Done, for the other floors (`js/data/deep_folk.js`, `js/data/errands.js`, `js/data/named_days.js`):
- **The floors' own residents keep days** on the same engine (Stage 2 added them).
- **Duties across floors:**
  - Lord Vorlund walks the First and Third Floors;
  - Old Wick goes up to the Glacier to hear the frost from Halvard (13 to 14);
  - Magister Orvhal takes a Gate to the Great Library to return books to Mehren (20 to 21).

  Each comes and goes by an arch or a Gate.
- **Errands for a guest:** nine of them, carried between floors for favour.
- **Every Floor Guardian has an order every day**, and so do the four servants sent out into the world
  (`js/data/named_days.js`):
  - the story's own orders on their days (the lizardmen, the ranch, the Royal Capital, the stronghold in Tob,
    Nabe and Momon, Carne Village, E-Rantel), and invented ones on the other days;
  - Cocytus trains the lizardmen only after they submit;
  - Lupusregina tells a servant of the Tomb what each one is doing today, and the floor residents say where they are;
  - orders that take them away take their existing figures away; Cocytus stands on the Glacier's snow only in his
    hours, and Gargantua is in the lake unless it is out being tested.

  None of them is put anywhere new.

Not done:
- **The story's people as walking figures on the other floors.** That would mean new appearances of the story's
  characters, which this game does not add (see the standing rules).

## Stage 4: the timeline (partial)

`js/sim/director.js` has 67 dated events, from the arrival on day 0 through the Katze Plains massacre, the Sorcerer
Kingdom, the dwarves, the guild's reform, the Empire made a vassal, the Holy Kingdom's war with Jaldabaoth and the
Re-Estize Kingdom's fall. They happen on their days whether or not you are there, and change the world (flags,
factions, people alive or dead, rumours and the chronicle).

Done:
- **Prerequisites:** each event can say what its story version needs (`needs`). Twenty-eight events do, from the
  raids on Hollin and Carne to Feo Berkana and the guild's reform.
- **Participants:** the people an event needs where it happens (`who`). It waits while one of them travels with
  you, up to a set time, then goes ahead without them.
- **Start conditions:** an event waits behind the events it follows (`after`). Events run in time order.
- **Outcomes that diverge:** what happens instead (`alt`), kept per event (`S.outcomes`). The events after it read
  it, so a change carries down the chain.
- **Events that last** (`js/sim/spans.js`): nine spans, each opened by an event and closed by another event, a
  condition of its own, or its time running out. While open, each holds something in the world, and the World tab
  lists it under "Going on now" once you have heard of it:
  - the guild's hunt for the vampire (from the hunt to Momon's adamantite plate);
  - the war on the great lake (from the first army to Cocytus: food and arms dear at Green Claw);
  - the burned streets of the royal capital (from the night of the demons to the rebuilding);
  - the levy for the Katze Plains (from the muster to the battle). Men of E-Rantel, Hollin Hamlet and the
    Waystation go with it, and E-Rantel's grain and arms prices climb. At the battle many of them die;
  - the levy coming home (it ends when the last man who lived is home, two to seven days after the battle);
  - E-Rantel under the Sorcerer King (from the cession to the guild's reform, three weeks at most). People leave
    the city over the first days, and some of them come back at the end;
  - the war in the Holy Kingdom (from the Great Wall's fall to Jaldabaoth's end), and the Sorcerer King away there
    (from the day he goes to the day he comes back; his fall shows once you have heard of it);
  - the war with the Re-Estize Kingdom (from the declaration to the royal capital's fall: goods from the west short
    in E-Rantel).
  People talk about each span while it lasts, and about who went and who did not come back (`js/data/lines.js`,
  `js/sim/gossip.js`).
- **Branches past the first arcs:** how the later spans close turns on what happened before.
  - More of the levy die at Katze if Gazef Stronoff was already dead, and fewer if you stood in the Royal Army's
    line that day.
  - How many leave E-Rantel after the cession, and how many come back, turns on three things:
    - whether Momon ended the Dance of Death as the story has it;
    - whether he was made adamantite for the vampire;
    - whether you are one of the city's own and were there when it was ceded.
  - Fewer come back if Guildmaster Ainzach is dead, and with him dead the guild's reform does not happen at all.
  - A lord who sent men from their lands to Katze loses their people's goodwill when the men do not all come home.
  - The Holy Kingdom's envoys ask for you by name if Jaldabaoth withdrew from you in the royal capital, and its
    front pays you more; fight three times with its liberation army and it names you when the north is freed.
- **The Holy Kingdom** (`data/regions.js`, `rpg/travel.js`; tests/holy.test.mjs): a land fourteen days down the West
  Road, its town Elmsport (this game's) a city screen with a market, inn, rumours and a front whose fights follow
  the war: wall raids before it, the liberation army during it, the last bands after. Its war is told (chronicle,
  rumours, the World tab, what E-Rantel's people say); its north you can ride up to and walk (see *The north of the
  Holy Kingdom* below).
- **The Kingdom's fall** (`sim/director.js` kingdom_war, kingdom_falls; tests/kingdom_fall.test.mjs): the Sorcerer
  Kingdom's war on the Re-Estize Kingdom (day 238) and the royal capital's fall (day 252). While the war lasts the
  Kingdom is shut to anyone from E-Rantel: you are put out of the capital if you are there, turned back at its gate
  if you are on your way, and wagons sent there come home unsold. After it the Kingdom is no more: its land is
  closed, it leaves the nations, and the road west flies the Sorcerer Kingdom's banners. Mostly told; the caravan
  and the crossing can be fought (below).
  - **The war's story** (the books, volume 14; the days are this game's own), each told in the chronicle on its day:
    the Imperial Palace (`palace_visit`, day 103: Aura and Mare come on a dragon as Nazarick's answer to the workers'
    raid, and Mare kills many soldiers and Nazami Enec of the Four Imperial Knights); the caravan (`caravan_attacked`,
    day 234: a noble house's men fall on a caravan under the Sorcerer Kingdom's flag); the declaration (day 238), in
    which the Sorcerer Kingdom names a day for the war to start; the crossing (`border_crossing`, day 239: its armies
    cross the border before the day it named and cut off word from the lands they enter, so that the Kingdom's rulers
    do not know the war has begun); E-Naeurl (`enaeurl`, day 244: the war's first great battle, at a port city on the
    Kingdom's northern coast that the Sorcerer Kingdom wants to close its ring; lesser undead for the most part, with a
    Death Knight and a Death Warrior among them; Azuth Aindra of Red Drop saves the city, the Kingdom's only victory of
    the war, and the Sorcerer King turns his forces away from it); the Royal Army's end
    (`royal_army`, day 250: 400,000 men; the nobles murder King Regent Zanac and offer his head; the Sorcerer King has
    them put to death and resolves to destroy every land that has not surrendered; the army is gone in under an
    hour); and the fall (`kingdom_falls`, day 252: the gate broken; Brain dies fighting Cocytus, unless he was ever in
    your guild; Renner kills King Ramposa III and is taken into Nazarick; Climb duels the Sorcerer King and is killed,
    unless he is with you; Blue Rose get out and leave the Kingdom, unless they are with you; the city razed and only
    Ro-Lente Castle left). Flags: `nazami.dead`, `zanac.dead`, `ramposa.dead`, `renner.taken`, `brain.dead`,
    `climb.dead`, `bluerose.fled`, `kingdom.crossed`, `enaeurl.held`; `gazef.dead` is now set at Katze. The Ranked
    Ladder's story teams follow them (game/pghouse.js).
  - **Battles you can be in** (this game's own, on the books' events; game/scenes.js s_caravan_attacked,
    s_border_crossing; rpg/war.js STORY caravan, crossing_watch, crossing_tomb; sim/live_events.js;
    tests/kingdom_war.test.mjs). The caravan: on the West Road west of E-Rantel, against the noble house's
    knight, men-at-arms and bowmen; win and its drivers live (`caravan.saved`), but the attack was made and the war
    comes. The crossing: where the West Road leaves this map, by night. Serving the Tomb, you may march with the dead
    (a Death Knight, skeleton warriors and archers) against the Kingdom's border watch (`border.marched`); anyone
    else may hold the road while the watch gets away (`border.watch_saved`), against skeletons and then a Death Knight.
    Either way no word reaches the royal capital: the roads behind the army are cut. The border watch, its sergeant,
    the place, the night, the Elder Lich officer, every word said and both fights are this game's own; no Floor
    Guardian or Ainz is on either field. E-Naeurl is told, not played (the Kingdom is shut to you, and it is far off
    this map).
- **After the Kingdom's fall** (`sim/director.js` refugee_road, elf_war, elf_journey, elf_king_dies;
  tests/after_fall.test.mjs).
  - **The story's** (the books, volumes 15 and 16, *The Half-Elf Demigod*), told in the chronicle: the Slane
    Theocracy throws its armies against the Elf Country to be rid of the Elf King before it must face the Sorcerer
    Kingdom (`elf_war`, day 262); the Sorcerer King goes on a journey to the Elf Country with Aura and Mare, and they
    stay in a village of dark elves (`elf_journey`, day 266); in the elven capital he outmatches the Elf King, Decem
    Hougan, who flees to his throne room and is killed there by the Theocracy's Antilene; the Sorcerer Kingdom
    carries off the elven treasures, and the Theocracy has its kill but not a true victory (`elf_king_dies`, day
    281). Flags `elf.war`, `ainz.journey` (while he is away), `elfking.dead`. The days, the rumours, and the
    Theocracy's standing with the Sorcerer Kingdom falling by 10 are this game's own. No Floor Guardian or Ainz is put
    on screen; none of it is a place you can go.
  - **This game's own:** the refugees on the West Road (`refugee_road`, day 256, game/scenes.js s_refugee_road,
    rpg/war.js STORY.refugees): a column of the fallen Kingdom's people making for E-Rantel, set on by the men of a
    noble house whose lord died with the Royal Army. Stand with them and break the robbers (`refugees.safe`), or keep
    out of it and they come in with nothing.
- **The Sorcerer King's protection** (this game's own rule, the player's; `rpg/wards.js`, game/game.js `wardKilled`):
  a loyal subject of the Tomb killed by the player outside the arena is raised by Ainz 24 to 48 hours later, and the
  Tomb turns on the player (enemy, heat 100, the hunt sent at once, standing -60 or lower). Enri, Nemu and Lizzie from
  the first day; Nfirea from `herb_trip`; Hamsuke once Momon tamed her; Enri's goblins after `goblins`; Renner after
  `capital_riot`; the lake's lizardmen after `lizard_second`; Gondo once he is the Sorcerer King's rune-smith; the
  Death Knights on patrol. The Tomb's own (Lupusregina and the rest) count as its fallen, as before.
- **What you see:** the World tab lists what is going on now and where your world has left the story; with
  spoilers on, coming events say what they turn on.
- **Lasting effects:** flags, people alive, dead or gone, Momon's rank, where the Bareares live, prices, rumours
  and what people say.
- **A place to act first:** Khajit's crypt under E-Rantel's cemetery, until the night of the rite.

The Third Battle of Carne Village (volume 9; sim/director.js `carne_third`, game/scenes.js `s_carne_third`,
rpg/war.js `STORY.carne_third`):
- **The story's:** while the Kingdom gathers its army, Prince Barbro takes about five thousand men to Carne to seize
  it from the Sorcerer King. His men close round the village so that its people have nowhere to run. Enri Emmot
  blows the second Horn of the Goblin General, and because she has gained levels in a commander class, it calls an
  army of about five thousand goblins under a goblin strategist: heavy infantry, beast riders, archers, mages,
  clerics, an assassin squad and Redcaps. The army routs the prince. The Redcaps cut down his fleeing men, and
  Lupusregina Beta takes Barbro.
- **This game's own:** the day and hour (day 155, 10:00); the field south of the village; the herald's and
  villagers' lines; Lupusregina's words; that you can fight at the gate beside the villagers and Enri's troop; the
  looks, kits and levels of the army's corps (only some of them are on the field; the beast riders are told, not
  fought); that the army camps east of the village afterwards, with its Strategist, a Redcap and a heavy
  infantryman living there; and the other ways it can go. With no Enri, nobody blows the horn. If she never blew
  the first horn, this one calls only a troop. Either way Carne stands only if you hold the gate, and is sacked
  otherwise.

The north of the Holy Kingdom (volumes 12 and 13; world/roble.js, sim/cityfolk.js `buildNorthRoster`/`northSettle`,
sim/director.js `holy_wall`, `holy_camp`, `holy_rebuilt`, game/scenes.js `s_holy_wall`, `s_holy_camp`, rpg/war.js
`STORY.holy_wall`, `STORY.holy_camp`; tests/roble.test.mjs):
- **The story's:** the Great Wall of the Roble Holy Kingdom against the demi-human tribes of the Abelion Hills;
  Jaldabaoth leading the tribes over it, the north overrun and the Holy Queen Calca Bessarez lost; the people of the
  north kept in prison camps by his army; the liberation army of what was left of the north's soldiers and paladins,
  led by Holy Knight Commander Remedios Custodio (the holy sword Safarlink; bobbed brown hair, silver plate under a
  white surcoat; no use for the undead) with Gustav Montagnes, vice-captain of the Paladin Order, at her side; the
  liberation army breaking a prison camp and freeing the people in it; Neia Baraja, a squire with her father's
  glaring eyes and his bow, who believes the Sorcerer King is alive after his fall and, after the war, preaches that
  he is justice.
- **This game's own:** the map (a stretch of the Wall with its towers and gate and a breach the war leaves in it, the
  hills behind, the meadows north of the Wall); the village of Varrow and its sixteen people; the Wall's garrison and
  its captain; the night the Wall falls as a fight in the gate yard (day 195, 3 am: hold it and the garrison lives to
  join the liberation army; run, or be elsewhere, and they die on the Wall); where the prison camp and the liberation
  army's camp stand, and what is in them (pens, watchtowers, a field hospital and its priest, a quartermaster, a
  sergeant who sends you at the war bands); the raid on the camp (day 213, 11 pm) as a fight beside Remedios and
  Gustav, the Keeper of the Camp, and that when the army goes without you some of Varrow's people die in it; Gustav's
  looks (the books do not describe him); everyone's levels and kits; every word they say (the facts are the books');
  Remedios being with the envoys from day 202 to 207; that the Sorcerer King is not seen here; and Varrow rebuilt on
  day 242.

Not done:
- **Stopping the great events:** the Katze Plains, the cession and the Sorcerer King's visit to the dwarves happen
  whatever you did. What changes is who lives, who stays and how the world takes it.
- **The rest of the Holy Kingdom:** only one stretch of its north is a place (the Wall, Varrow, the camps). Kalinsha
  and its other cities, its south and its capital are not; the Sorcerer King's battle with Jaldabaoth is told, not
  shown. The Tomb does not notice its master away.
- **The rest of the Kingdom's war:** the caravan and the crossing can be fought; E-Naeurl, the Royal Army's end and
  the fall are told, not played, and there are no scenes in the royal capital (it is shut, then gone).
- **The later story:** volumes 15 and 16 are told, not played (the Elf Country is not a place); the timeline ends
  with the Elf King's death (day 281). Anything after volume 16 is not in the game.

## Stage 5: events as in-world scenes (partial)

Nineteen events have a scene in the world: the raids on Hollin and Carne, the Sunlight Scripture at Carne, Momon
at the inn, Hamsuke, the Bareare shop, the Dance of Death, the hillside cave, Zaryusu's duel, both battles at the
lake, Brain's raid, Six Arms, the eight houses, the workers leaving Arwintar and inside the Tomb, the Katze Plains,
Feo Jera and Feo Berkana. Seventeen of them are put to you before they start, when you are near or part of one. The
forest fight on day 14 is a cinematic, and the capital's night of the demons is played out in its streets
(`js/game/riot.js`). The rest of the events, and the spans, come as rumours, journal entries, the chronicle and
what people say.

## Stage 6: taking part, and consequences (partial)

You can take part where an event has a scene or a battle (the list in Stage 5, the war battles and the Tomb's
watch). What you do there changes how the events after it go (Stage 4), through the Katze Plains and the cession:
who is alive, who comes home from the levy, and who stays in E-Rantel.

## Outside the Tomb: the arena's story people (partial)

Added for the tournament and the Ranked Ladder (`js/game/pghouse.js`, `js/data/monsters.js`; tests/reddrop_cup.test.mjs).
None of them has a scene or a place in the world yet.

From the story:
- **Red Drop** is the Re-Estize Kingdom's other adamantite team. **Azuth Aindra** leads it; he is Lakyus's uncle,
  and he fights as a fighter and sniper in a **Powered Suit** that flies and carries a machine gun. **Luisenberg
  Alberion** is a member. No source found names or shows the rest, so Red Drop is not a team on the ladder (owner's
  rule: no made-up members for it). The two fight alone in the tournament.
- **Tsaindorcus Vaision** is the Platinum Dragon Lord, one of the councillors of the Argland Council State. He uses
  wild magic, and he moves an empty suit of platinum armour from afar. In it he goes by **Riku Aganeia**.
- **Riku Aganeia did not fight the mind-controlled Shalltear.** A claim heard while this was being planned said it
  did; that is wrong. In the anime, Overlord IV episode 11, the armour fights Pandora's Actor, who is disguised as
  Ainz, and it leaves when Albedo arrives. Shalltear was mind-controlled by Kaire of the Black Scripture with the
  World Item **Downfall of Castle and Country**. Sources: the episode's recaps (The Cinemaholic, Anime News
  Network's review), Epicstream's "Is Riku Aganeia stronger than Ainz", and the fan wiki's pages for Kaire and
  Downfall of Castle and Country.
- **Rigrit Bers Caurau** was one of the Thirteen Heroes, and was in Blue Rose before Evileye. She is a necromancer.
- **Evileye** is of Blue Rose. The ladder's Blue Rose fights without her, and in the tournament she fights alone
  (owner's rule).

This game's own:
- Every level: Azuth 30, Luisenberg 32, Evileye and Rigrit 45, Tsaindorcus 88, the armour 85% of his.
- Their numbers (hit points, attack and the rest), and how Wild Magic works in battle (a blast of true damage over
  an area).
- Luisenberg's kit, and Rigrit's mix of classes beyond Necromancer.
- The Powered Suit's numbers (owner's rule: no MP, a little weaker than Rudeus's MK I).
- Riku Aganeia as a summon that stays the whole battle, and falls when Tsaindorcus does, since he moves it (owner's
  rules).
- Their looks. They use the game's own presets and dragon body: Azuth's crimson suit, the platinum armour, Rigrit's
  dark robe.
- **The greater dragons' body** (owner's request: the evolved and superior dragons get a grander, bigger model).
  Tsaindorcus, Olasird'arc and a dragon you play once it is a Dragon Lord are drawn in it. Their shape and their size
  (Olasird'arc about 5.3 m, Tsaindorcus about 6.4 m) are this game's own; no figure is taken from the books.

Not done:
- **No scenes** for Tsaindorcus, Riku Aganeia, Rigrit or Red Drop, and no place for them in the world.
- **No curated team** for Tsaindorcus, Rigrit or Red Drop (owner's rule).

## Stage 7: testing across systems (ongoing)

Each change is covered by the node tests (`tests/`), plus a browser check of the built game.
