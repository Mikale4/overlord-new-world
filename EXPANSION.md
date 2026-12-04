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

## Stage 1: the Tomb's people, as data (partial)

Done:
- `js/data/canon_db.js`: a record for each of the 35 entries in `js/data/nazarick_folk.js`, covering race, level,
  where they are, their duty, who made them, and what they carry.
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

Not done:
- Job and racial class builds, attributes, HP and MP, resistances and immunities. Almost none of this is revealed
  in what I could check, so most of it will stay unknown rather than be made up.
- More of the Tomb's people beyond these 35. Four General Maids are now in by name (Cixous, Foire, Increa and
  Lumière); the other named maids and the minor Area Guardians each need a confirmed source first.

## Stage 2: the ten floors (partial)

Built and walkable (`js/world/tomb.js`):
- **Fourth Floor:** the underground lake, with Gargantua.
- **Fifth Floor:** the Glacier and the Ice Prison, with Cocytus and Neuronist.
- **Sixth Floor**, which a trusted guest can be taken down to from the Ninth (Trusted Agent or higher, or the
  ring): the Amphitheatre with golems in its seats, a jungle under an open sky that keeps the hours, the Giant Tree
  with the twins' room in it, a pool, and Pinison's orchard. All of it is much smaller than the story's.
- **Ninth Floor**, which a guest can visit (Agent or higher, or the ring):
  - the Pleiades' station;
  - the gallery of the members' rooms, with 24 of the 41 doors, lit as members come home;
  - Ainz's door;
  - the dining hall, the kitchen, the bar, the spa, and the maids' hall with its beds.
- **Tenth Floor:** the hall before the Throne Room, and the Throne Room.

Except for the Ninth and Sixth Floors, these are entered only when the Tomb brings you in.

Not built: the First to Third Floors, the Seventh and Eighth Floors, the Treasury, the Great Library and the rest. They
will be built from the story's descriptions of each place, in this game's own architecture.

## Stage 3: routines and duties (partial: the Ninth and Sixth Floors)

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
  - Sebas and Solution in the Royal Capital, days 10 to 58;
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
- **Away on story business:** Mare is outside raising the hill over the Tomb's walls until day 7.
- **Levels of detail:** as on the Ninth Floor.

Not done:
- **Routines on the other built floors.** Cocytus, Neuronist, Gargantua and the Throne Room's people still stand
  in place.
- **The Tomb's people outside the Ninth and Sixth Floors.** They have no routines yet. Lupusregina in Carne Village, and
  Narberal and Momon in E-Rantel, keep routines like any townsperson.

## Stage 4: the timeline (partial)

`js/sim/director.js` has 41 dated events, from the arrival on day 0 through the Katze Plains massacre and the
Sorcerer Kingdom. They happen on their days whether or not you are there, and change the world (flags, factions,
people alive or dead, rumours and the chronicle).

Not done:
- Prerequisites, participants, start and end conditions, and outcomes that can diverge.
- The Holy Kingdom arc and the later story.

## Stage 5: events as in-world scenes (partial)

Some events play out in the world with figures, movement and battles: meeting Ainz at Carne Village, the end of the
fight with the Sunlight Scripture, the Tomb's watch and its summons, and the war battles. Most other events still
arrive as rumours, journal entries and the chronicle.

## Stage 6: taking part, and consequences (partial)

You can take part where an event has a scene or a battle (the war, the Tomb's watch, Carne Village). Elsewhere you
only hear of events. Outcomes do not yet branch from what you do.

## Stage 7: testing across systems (ongoing)

Each change is covered by the node tests (`tests/`), plus a browser check of the built game.
