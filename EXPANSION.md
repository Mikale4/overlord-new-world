# Nazarick and the living timeline: progress

This tracks the expansion requested on top of the existing game: a full Nazarick, the story's characters with real
data, and the story's events played out in the world. Each stage says what actually works now, what is partial, and
what has not been started. Nothing is listed as done if it only exists as placeholder data.

## Standing rules

- **No official character designs.** The game does not reproduce the official artwork or designs of the 41 Supreme
  Beings, Nazarick's people or any other character from the story, including in voxel form. Figures already in the
  game stay as they are and will not be pushed closer to the official artwork. New characters are met through
  places, props, dialogue and events, not through recreated likenesses.
- **Facts only from the story, and only where established.** Names, races, levels, roles and who made whom follow
  the story where a source confirms them. Anything the sources do not establish is marked unknown and left unknown.
- **My own words.** Every description, line of dialogue and scene is written for this game. Nothing is quoted from
  the novels or the anime.
- **Invented things are marked** in the README.

## Stage 1: the Tomb's people, as data (partial)

Done:
- `js/data/canon_db.js`: a record for each of the 34 entries in `js/data/nazarick_folk.js`, covering race, level,
  where they are, their duty, who made them, and what they carry.
  - Every field is either filled or listed as unknown.
  - Fields confirmed against a source during this work are marked as checked.
- The records are shown in the game: each person's page through Lupusregina lists their record, with
  "not established" where the story does not say.
- The seventh Pleiades is now spelled Aureole Omega.

Not done:
- Job and racial class builds, attributes, HP and MP, resistances and immunities. Almost none of this is revealed
  in what I could check, so most of it will stay unknown rather than be made up.
- More of the Tomb's people beyond these 34 (for example individually named General Maids and minor Area
  Guardians). Each needs a confirmed source first.

## Stage 2: the ten floors (partial)

Built and walkable (`js/world/tomb.js`), entered only when the Tomb brings you in:
- Fourth Floor: the underground lake, with Gargantua.
- Fifth Floor: the Glacier and the Ice Prison, with Cocytus and Neuronist.
- Tenth Floor: the hall before the Throne Room, and the Throne Room.

Not built: the First to Third Floors, the Sixth to Ninth Floors, the Treasury, the Great Library and the rest. They
will be built from the story's descriptions of each place, in this game's own architecture.

## Stage 3: routines and duties (not started)

The Tomb's people do not yet move about or keep routines. The only ones placed in the world are those in the built
floors above, plus Lupusregina in Carne Village and Narberal and Momon in E-Rantel, who keep routines like any
townsperson.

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
