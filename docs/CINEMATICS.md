# Cinematics and world events

A data-driven engine for scenes and world events. You write a scene as plain data (JSON or a JavaScript object). The engine then:

- validates it and compiles it to a timeline;
- plays it in the voxel world with the game's own character models, animations, battle effects, sounds and blocks;
- runs any fight in it with the game's real battle rules and AI.

A **world event** puts a scene on the world's calendar at a place in the borderlands. Who may watch is decided by your reputation, guards hold a line around it, you can watch from places set for that, and what it does stays in your save. The engine itself never needs editing for a new scene or event.

Contents

1. [Quick start](#1-quick-start)
2. [How it fits together](#2-how-it-fits-together)
3. [The scene format](#3-the-scene-format)
4. [Timing](#4-timing)
5. [Places](#5-places)
6. [Step reference](#6-step-reference)
7. [Spells, buffs and casting](#7-spells-buffs-and-casting)
8. [Fights between actors](#8-fights-between-actors)
9. [The camera](#9-the-camera)
10. [Conditions, variables and branches](#10-conditions-variables-and-branches)
11. [Breaking and raising the ground](#11-breaking-and-raising-the-ground)
12. [World events](#12-world-events)
13. [Saves](#13-saves)
14. [The cinematic stage (developer preview)](#14-the-cinematic-stage-developer-preview)
15. [The JavaScript API](#15-the-javascript-api)
16. [Extending the engine: new step types](#16-extending-the-engine-new-step-types)
17. [Where it hooks into the game](#17-where-it-hooks-into-the-game)
18. [Scale, performance and limits](#18-scale-performance-and-limits)
19. [The demonstration scenes](#19-the-demonstration-scenes)

---

## 1. Quick start

A complete scene:

```js
{
  "id": "rooftop_duel",
  "title": "A Duel on the Hill",
  "env": { "hour": 18, "weather": "clear" },
  "actors": {
    "hero": { "model": "adventurer", "name": "Tamsin Vale", "at": [-5, 0], "face": "foe",
              "unit": { "base": "worker", "lvl": 20 } },
    "foe":  { "model": "death_knight", "name": "The Grey Rider", "at": [5, 0], "face": "hero",
              "unit": { "base": "death_knight", "lvl": 22 } }
  },
  "sequences": [
    { "id": "talk", "steps": [
      { "do": "camera", "shot": "wide", "on": ["hero", "foe"] },
      { "do": "say", "who": "hero", "text": "You should not have come back." },
      { "do": "chant", "who": "hero", "spells": ["haste", "bless"] }
    ] },
    { "id": "fight", "steps": [
      { "do": "fight", "a": ["hero"], "b": ["foe"], "result": "duel" },
      { "do": "goto", "seq": "won", "if": { "var": "duel.winner", "eq": "a" } },
      { "do": "narrate", "text": "The rider rides on." },
      { "do": "end" }
    ] },
    { "id": "won", "steps": [ { "do": "title", "text": "The Rider Falls" } ] }
  ]
}
```

To try it:

1. In the game, open **Settings**. Under **Developer**, choose **Open the cinematic stage**.
2. Click **Edit JSON** and paste the scene in.
3. Click **Apply**. Problems are listed with where they are and what was probably meant.
4. Press Space to play. Use ←/→ to step, drag the timeline to scrub, and change the **Fight seed** to see the fight go another way.
5. Click **Register as a scene** to keep it for this session.

To ship a scene, add it to a module under `js/cine/scenes/` that calls `registerScene(def)`, and import that module once (see `js/cine/scenes/demo.js`, which `game.js` imports). To put it on the world's calendar, also call `registerEvent({...})` ([§12](#12-world-events)). `tests/cine.test.mjs` validates every registered scene and event.

---

## 2. How it fits together

```
 scene definition (data)        js/cine/format.js     catalogue of steps, places, conditions, calendar, validator
        │
        ▼
 compileScene(def, {origin, seed, ctx, vars})          js/cine/compile.js
        │   every place resolved, every length known, together/chant/if/goto unrolled,
        │   every `fight` fought by rpg/combat.js Battle + its AI and turned into steps
        ▼
 compiled timeline { steps[{do, t0, dur, ...}], seqs, length, vars, actors, origin }
        │
        ├──► CinemaPlayer (js/cine/player.js)   plays it: models, animation, VFX, sound, captions, camera, blocks;
        │                                       seek(t) to any moment (the stage scrubs with it)
        ├──► Stage (js/cine/stage.js)           the developer preview, on a test map of its own
        └──► CineWorld (js/cine/world.js)       world events: calendar, guards, access, watching, outcomes, saves
                    ▲
 registry (js/cine/registry.js)  SCENES, EVENTS, registerScene, registerEvent, gameRegistry (models, abilities,
                                 monsters, blocks for the validator), checkAll
 terrain (js/cine/terrain.js)    destroy/build shapes on any World; undo journal; persistent world edits
```

The compiler is **deterministic**: the same scene with the same seed always gives the same timeline. Three things depend on this:

- the stage can scrub backwards and forwards;
- a world event that nobody watched comes out exactly as it would have if someone had;
- an event watched live, then walked away from, still ends the same way.

`format.js`, `compile.js`, `registry.js`, `terrain.js` and `world.js` have no DOM dependencies, so they run in node (the tests do).

---

## 3. The scene format

### Top level

| field | | |
|---|---|---|
| `id` | **required** | A unique string. Scenes and events refer to a scene by it. |
| `title` | | Shown on the stage and in world-event prompts. |
| `desc`, `author`, `tags` | | Notes for people. |
| `version` | | The format version it was written for (currently `1`). The validator warns if it is newer than the engine. |
| `env` | | `{ hour, weather }`. Applied on the stage only; in the world, the world keeps its own time and weather. |
| `actors` | | `{ key: Actor }`, everyone on stage at the start (some may be hidden until they `spawn`). |
| `vars` | | Starting values of the scene's variables ([§10](#10-conditions-variables-and-branches)). |
| `sequences` | **or `steps`** | `[{ id, title, transition, steps }]`. A scene with just `steps` is one sequence called `main`. |

### Actors

```js
"corvin": {
  "model": "knight_kingdom",          // a model id (see the stage's model list / OverlordCine.models())
  "name": "Warden Corvin Ashgrave",   // the name shown over their words
  "at": [-5, -2],                     // a place (§5); the scene's origin is [0, 0]
  "face": [6, -1],                    // an actor, a place, or degrees (0 = toward +z, 90 = toward +x)
  "look": { "weapon": "sword", "shield": true, "helm": "helm", "armorCol": "#5a6a5a" },
  "unit": { "base": "imperial_captain", "lvl": 30, "hp": 1.3,
            "abilities": ["power_strike", "charge", "cleave", "fortress"] },
  "hidden": true,                     // off stage until a `spawn` step brings them on
  "state": "kneel",                   // a starting posture: idle ready kneel sit dead sleep doze
  "scale": 1.2, "fly": 3,             // size; height above the ground
  "seed": "corvin", "color": "#ff8800"
}
```

**Models.** Models are loaded by asset id from the game's model registry (`render/models.js` `PRESETS`, plus the beasts and monsters):

- `adventurer`, `knight_kingdom`, `imperial_mage`, `cultist`, `death_knight`, `elder_lich`, `skeleton`, `hell_hound`, `wolf`, `soul_eater`, `frost_dragon`, `skeletal_dragon`, and so on;
- `'@<npc id>'` uses a person of the save (`entities.js` `modelForNPC`).

The stage lists every model id, and the validator rejects unknown ids with a suggestion.

**Looks.** `look` dresses a humanoid model:

| field | values |
|---|---|
| `sex` | `'m'` or `'f'` |
| `skin`, `hair`, `eyes`, `armorCol`, `trim`, `cape`, `tailCol` | colours |
| `hairStyle`, `beard` | style indices |
| `weapon` | `sword`, `greatsword`, `halberd`, `spear`, `mace`, `staff`, `wand`, `bow`, `axe`, `katana`, `club`, `dagger`, or `null` for none |
| `shield` | `true` / `false` |
| `armor` | `chain`, `cloth`, `darkplate`, `hide`, `leather`, `plate`, `priest`, `robe` |
| `helm` | `cowl`, `crown`, `greathelm`, `helm`, `hood`, `horned`, `mask` |
| `metal` | `steel`, `dark`, `gold`, … |
| others | `gloves`, `pants`, `shirt`, `apron`, `glasses`, `regalia`, `scale` |

Beasts (wolves, hounds, dragons…) have no humanoid look, and the validator warns if you give them one.

**Units.** `unit` is what the actor fights as in a `fight` step:

| field | |
|---|---|
| `base` | A monster id from `data/monsters.js`. The actor fights with its stats, kind, tags and resistances. |
| `lvl` | Its level. |
| `name` | The name it fights under. |
| `abilities` | A list of ability ids from `data/abilities.js` (passives are dropped). |
| `hp` | A multiplier on its hit points. |
| `ai` | The battle AI's profile. |

Without a `unit`, an actor fights as its model's own monster when one exists.

### Sequences

```js
{ "id": "duel", "title": "The duel", "transition": "fade", "steps": [ ... ] }
```

- Sequences play one after another, each starting where the last ended.
- `transition: 'fade'` fades to black and back between this sequence and the one before it.
- `goto` jumps to another sequence (with `if`, a branch). `end` stops the scene.

### Steps

Every step is `{ "do": "<type>", ...its parameters, ...the common fields }`.

**Common fields** (any step):

| field | |
|---|---|
| `time` | Start this many seconds after its sequence (or `together`) began, instead of after the step before. A step placed with `time` holds up nothing unless it also has `block: true`. |
| `delay` | Wait this long after the step before. |
| `block` | `false`: the next step starts with this one, not after it. `true` with `time`: the next step waits for it. |
| `if` | A condition ([§10](#10-conditions-variables-and-branches)). The step happens only if it holds. |
| `dur` | Its length, for steps that have one. |
| `note`, `label` | For people. |

---

## 4. Timing

The compiler gives every step a start `t0` and a length `dur` in seconds.

- By default a step starts when the one before it **ends** (it "blocks").
- Some steps don't block, so the next step starts with them: `spawn`, `remove`, `face`, `pose`, `scale`, `glow`, `aura`, `hit`, `heal`, `fx`, `destroy`, `build`, `light`, `shake`, `sound`, `music`, `env`, `camera`, `set`, `goto`, `end`.
- `together: { steps }` starts a group at the same moment. The next step waits for the longest of them.
- `time: n` places a step at an exact moment of its sequence.
- Lengths come from the step itself:
  - words stay up about 3.2 words a second plus a breath;
  - a `move` is its distance over the walking (2.6 m/s) or running (5.5 m/s) speed;
  - a `cast` is its charge plus the flight of its projectile;
  - a `fight` lasts as long as its turns do;
  - you can override most with `dur`.

```js
{ "do": "together", "steps": [
  { "do": "move", "who": "w1", "to": [3, 2], "run": true },
  { "do": "move", "who": "w2", "to": [-3, 2], "run": true },
  { "do": "say", "who": "cap", "text": "Spread out!" }
] }
```

```js
{ "do": "together", "steps": [0, 0.35, 0.7].map((d) => (
  { "do": "projectile", "from": "ilse", "to": "corvin", "kind": "orb", "time": d })) }
```

---

## 5. Places

Wherever a step takes a place (`at`, `to`, `target`, `from`, `eye`, `look`…), it can be any of:

| form | meaning |
|---|---|
| `[x, z]` | metres from the scene's origin (x east, z south), on the ground |
| `[x, dy, z]` | the same, `dy` metres above the ground |
| `"key"` | where that actor is at that moment |
| `{ "actor": "a", "off": [f, r], "dy": 1 }` | `f` metres in front of and `r` to the right of actor `a`, as it faces |
| `{ "near": "b", "from": "a", "d": 1.4 }` | `d` metres from `b`, toward `a` (where `a` stands to strike `b`) |
| `{ "between": ["a", "b"], "k": 0.5 }` | part of the way from one place to another |
| `{ "at": <place>, "off": [dx, dz], "dy": 0 }` | a place moved |
| `{ "abs": [x, z] }` | a point of the world itself (the borderlands' own coordinates) |

Places are worked out at compile time, in order: `"key"` means where that actor is **at that step**, after all the moves before it. A scene's places are relative to its origin, so the same scene plays anywhere:

- on the stage, the origin is the stage's centre;
- in a world event, it is `where`;
- from the console, it is next to you.

---

## 6. Step reference

Parameter types:

- `actor`: an actor key;
- `place` / `target`: see [§5](#5-places);
- `ability`: an id in `data/abilities.js`;
- `model`: a model id;
- `color`: `0xff8800` or `"#ff8800"`;
- a trailing `?` means optional.

The validator knows all of these, so a typo is reported with a suggestion.

### Actors

**`spawn`**: brings an actor on stage, either one declared `hidden: true` or a new key with a `model`.

`who`, `model?`, `look?`, `name?`, `at?`, `face?`, `fx?` (`none summon portal smoke fade rise flash`), `scale?`, `state?`, `unit?`, `color?`

```js
{ "do": "spawn", "who": "ilse", "fx": "portal", "color": "#ff6a2a" }
{ "do": "spawn", "who": "wolf1", "model": "wolf", "at": [2, 3], "fx": "smoke" }
```

**`remove`**: takes an actor off stage. `who`, `fx?`, `color?`

```js
{ "do": "remove", "who": "hound1", "fx": "smoke" }
```

**`move`**: walks or runs to a place, or along a path of places. `who`, `to`, `path?` (places before `to`), `run?`, `speed?`, `face?`, `slide?` (thrown or dragged there, still facing the way it faced), `hop?` (how high it jumps on the way, in metres)

```js
{ "do": "move", "who": "corvin", "to": { "near": "ilse", "d": 1.6 }, "run": true }
{ "do": "move", "who": "w1", "path": [[0, 4], [4, 4]], "to": [4, 0], "face": "hesk" }
```

**`teleport`**: vanishes and appears elsewhere at once. `who`, `to`, `fx?`, `face?`, `color?`

```js
{ "do": "teleport", "who": "ilse", "to": [8, 2], "fx": "smoke", "face": "corvin" }
```

**`face`**: turns to face an actor or a place. `who`, `to`

```js
{ "do": "face", "who": "hesk", "to": "corvin" }
```

**`pose`**: takes and keeps a posture: `idle ready kneel sit dead sleep doze`. `who`, `state`

```js
{ "do": "pose", "who": "w1", "state": "kneel" }
```

**`act`**: a one-shot animation. `who`, `anim`, `left?` (with the off hand). The animations are `attack slash thrust smash punch draw shoot cast channel raise sweep block dodge stagger cheer wave bow work`.

```js
{ "do": "act", "who": "hesk", "anim": "raise" }
```

**`fly`**: rises to a height above the ground, or lands at height 0. `who`, `height`

```js
{ "do": "fly", "who": "ilse", "height": 3, "dur": 1.5 }
```

**`transform`**: becomes another model where they stand. `who`, `into`, `look?`, `name?`, `scale?`, `fx?`, `color?`

```js
{ "do": "transform", "who": "corvin", "into": "death_knight", "name": "The Oathbound Warden", "fx": "flash", "color": "#6a2aff" }
```

**`equip`**: changes equipment or clothes. Only the fields given change. `who`, `look`

```js
{ "do": "equip", "who": "corvin", "look": { "weapon": "greatsword", "shield": false } }
```

**`scale`**: grows or shrinks. `who`, `to`

```js
{ "do": "scale", "who": "hound2", "to": 1.6, "dur": 2 }
```

**`glow`**: glows a colour (`null` for none). `who`, `color?`, `strength?`

```js
{ "do": "glow", "who": "ilse", "color": "#ff6a2a", "strength": 0.8 }
```

**`aura`**: a lasting aura round an actor (`on: false` ends it). `who`, `color?`, `size?`, `on?`

```js
{ "do": "aura", "who": "corvin", "color": "#7a2aff", "size": 1.4 }
```

### Fighting

**`melee`**: a lunge, the swing and the other's reaction. `who`, `target` (actor), `anim?` (`attack slash thrust smash punch`), `hit?` (`hit block dodge miss none`), `damage?` (a number shown over them), `crit?`, `dtype?`, `knock?` (metres knocked back), `color?`, `lunge?`

```js
{ "do": "melee", "who": "corvin", "target": "ilse", "anim": "slash", "hit": "dodge" }
{ "do": "melee", "who": "hound1", "target": "corvin", "hit": "hit", "damage": 18, "dtype": "pierce", "knock": 0.5 }
```

**`cast`**: a spell or skill from the game's ability list. Its look (projectile, beam, bolt, pillar, nova, buff, heal, summon) follows the spell ([§7](#7-spells-buffs-and-casting)). `who`, `spell?`, `target?`, `color?`, `show?`, `name?`, `banner?` (show its name), `charge?` (seconds), `hit?`, `damage?`, `keepAura?`, `carry?`

```js
{ "do": "cast", "who": "ilse", "spell": "lightning", "target": "corvin", "hit": "hit", "damage": 64 }
{ "do": "cast", "who": "ilse", "spell": "explosion", "target": { "at": "corvin", "off": [0, 2] } }
{ "do": "cast", "who": "hesk", "show": "pillar", "name": "The Stones Answer", "color": "#ffe0a0", "target": [0, 0] }
```

**`chant`**: a run of preparation spells, one after another, each named as it is spoken. `who`, `spells`, `each?` (seconds each), `words?` (a line for each spell), `keepAura?`

```js
{ "do": "chant", "who": "ilse", "spells": ["magic_shield", "haste", "flame_resistance"],
  "words": ["Ward of ember.", "Quicken.", "Let the fire know its mistress."], "each": 1.5 }
```

**`projectile`**: something flies from one place or actor to another. `from`, `to`, `kind` (`orb arrow bolt beam bullet`), `color?`, `size?`, `hit?`, `dtype?`

```js
{ "do": "projectile", "from": "w2", "to": "s3", "kind": "arrow", "hit": "hit" }
```

**`hit`**: a reaction to a blow, with a number if given. `who`, `react?` (`stagger block dodge fall none`), `damage?`, `crit?`, `dtype?`, `knock?`, `from?`, `wordless?` (no "Blocked" over the head)

```js
{ "do": "hit", "who": "corvin", "react": "stagger", "damage": 120, "crit": true, "from": "ilse" }
```

**`die`**, **`revive`**, **`heal`**:

- `die`: `who`, `fx?` (`none smoke fade burst`)
- `revive`: `who`, `color?`
- `heal`: `who`, `amount?`, `color?`

```js
{ "do": "die", "who": "hound1", "fx": "smoke" }
{ "do": "revive", "who": "corvin", "color": "#ffe0a0" }
{ "do": "heal", "who": "corvin", "amount": 140 }
```

**`summon`**: calls new actors into being, each key appearing with the model given. They stand at the places in `at`, or in a circle round the summoner or round `at`. A `unit` lets them fight in a later `fight`.

`who?`, `model`, `keys` (a key or a list), `at?` (a place, or a list of places one per key), `name?`, `look?`, `fx?`, `color?`, `unit?`, `face?`

```js
{ "do": "summon", "who": "ilse", "model": "hell_hound", "keys": ["hound1", "hound2"],
  "at": [[7, -3], [7, 5]], "name": "Hound of the Cinder Road", "fx": "portal",
  "unit": { "base": "hell_hound", "lvl": 14 }, "face": "corvin" }
```

**`fight`**: a real fight. See [§8](#8-fights-between-actors).

### Magic and the world

**`fx`**: a raw visual effect. `kind` is one of `burst glow ring disc pillar explode bolt beam orb charge summon heal buff notes dust hit freeze steam`. Other parameters: `at?`, `from?`, `to?`, `color?`, `size?`, `height?`, `life?`, `count?`, `dtype?`, `y?`

```js
{ "do": "fx", "kind": "pillar", "at": [0, 0], "color": "#ff7a2a", "height": 12, "life": 2 }
```

**`destroy`** and **`build`**: see [§11](#11-breaking-and-raising-the-ground).

**`light`** adjusts model lighting. `dim` runs from 0 (ordinary lighting) to 1 (dark). Use `level` for a direct multiplier, such as 1.6 to bring out faces in a night scene. `flash` and `color` add a flash.

```js
{ "do": "light", "dim": 0.35, "dur": 2 }
{ "do": "light", "dim": 1, "flash": 0.9, "color": "#ffffff", "dur": 0.4 }
```

**`gate`**: a gate that stands in the scene (an actor whose model is `prop_hellgate`: a tear in the air, with Purgatory seen through it) opens or shuts. `who`, `open` (0 shut to 1 wide), `through?` (the actors who go through it: they are cut off where it stands, and what is still past it is seen only through the hole, dark at first and clearer as it comes nearer). The gate faces the way its actor does. When it is shut, whoever is still past it is gone. An `origin` may carry a `y`: then the scene is played on the floor at about that height (inside a cavern, say), not on the highest ground.
Its model may also be `prop_rift` (js/render/rift.js): a break in the air like broken glass, with a city at night behind it.

**`technique`**: one of Gojo's or Sukuna's techniques outside a fight (js/cine/techniques.js). `kind` (`flurry`: many cuts, with `stop` they get no further than his Infinity; `infinity`; `gash`: a cut in the ground `from` one place `to` another; `cleave`; `blue`; `red`; `hold`: `what` (red, blue or cut) ready in the hand of `who`; `break`: the air breaking), `who?`, `target?`, `from?`, `to?`, `count?`, `size?`, `stop?`, `life?`

```js
{ "do": "gate", "who": "gate", "open": 1, "through": ["him", "beast"], "dur": 1.6 }
{ "do": "gate", "who": "gate", "open": 0, "dur": 0.6 }
```

**`shake`**: `amount?`. **`sound`**: `name` (the game's sound names: `explode slam aura cast release summon thunder …`), `at?`, `dtype?`. **`music`**: `mood` (`title day night town battle boss nazarick throne none`; `none` gives back the world's own).

```js
{ "do": "shake", "amount": 0.6, "dur": 1 }
{ "do": "sound", "name": "thunder" }
{ "do": "music", "mood": "battle" }
```

**`fade`**: `to` is `black` or `clear`. **`env`**: `hour?`, `weather?` (`clear cloudy rain storm fog mist`). The `env` step acts on the stage only; in the world, the world keeps its own.

```js
{ "do": "fade", "to": "black", "dur": 1.2 }
```

### Words

**`say`**: `who`, `text`, `aside?` (thought, shown in italics), `anim?` (a gesture as they speak). **`narrate`**: `text`, `aside?`. **`title`**: `text`, `sub?`.

```js
{ "do": "say", "who": "ilse", "text": "I keep the only time that matters, Warden.", "anim": "wave" }
{ "do": "narrate", "text": "The stones drink the last of the light." }
{ "do": "title", "text": "The Trial of Ash", "sub": "at the Standing Stones", "dur": 3.5 }
```

During a cinematic, clicking the words or pressing Space/Enter moves to the next line. Esc or the Skip button skips the rest.

### The camera

**`camera`**: see [§9](#9-the-camera).

### Flow

| step | |
|---|---|
| **`wait`** `secs` | nothing new happens for a while |
| **`together`** `steps` | start a group at once ([§4](#4-timing)) |
| **`set`** `var`, `value` | set a scene variable |
| **`goto`** `seq` | go on with another sequence (with `if`, a branch) |
| **`end`** | the scene ends here |

```js
{ "do": "set", "var": "outcome", "value": "warden" }
{ "do": "goto", "seq": "corvin_wins", "if": { "var": "trial.winner", "eq": "a" } }
```

---

## 7. Spells, buffs and casting

`cast` and `chant` take spell and skill ids from the game's spell database (`data/abilities.js`, more than a thousand of them). How a cast looks comes from the ability, the same way the battle view decides:

| the ability | shown as |
|---|---|
| `kind: 'summon'` | summoning circle |
| `kind: 'heal'` | heal (green, or spirit colour) |
| `kind: 'buff'`, or a self/ally ability with no power | buff (rising light round the caster) |
| `kind: 'melee'` | none: the swing is the show |
| a `line` ability | beam |
| lightning | bolt |
| holy with power | pillar from the sky |
| self-centred area | nova |
| anything else | a projectile flying to the target |

- The colour follows the ability's harm type (`fire`, `cold`, `holy`, `negative`…) or its school.
- The caster plays a casting animation that suits the school: martial cheer, divine raise, nature/negative sweep, arcane channel.
- `show`, `color` and `name` override the look. `banner: true` shows the spell's name across the screen; chanted spells always do.

**Sequential preparation.** `chant` casts its spells one after another, each with its line if `words` gives one.

**Buffs carry into the fight.** Every buff cast with `cast` or `chant` before a `fight` is **really applied** by the battle engine to that actor (or to the actor it was cast on) when the fight starts. A warden who chants Fortress fights with Fortress on. Use `carry: false` on a cast that is only for show.

---

## 8. Fights between actors

```js
{ "do": "fight", "a": ["corvin"], "b": ["ilse", "hound2"], "result": "trial", "rounds": 24, "captions": true }
```

| param | |
|---|---|
| `a`, `b` | the two sides (actor keys; each needs a `unit`, or a model that is a monster) |
| `result` | the variable the outcome is kept in (default `fight`) |
| `rounds` | at most this many rounds (default 10); a fight still going after that is undecided |
| `seed` | fix the fight's dice (otherwise it is derived from the scene's seed and the step's place in the scene) |
| `spacing` | metres per battle-grid cell (default 1.6) |
| `pace` | how fast it is shown: 2 is twice as fast, 0.5 half (default 1) |
| `captions` | show the names of the skills and spells used (default true) |

What happens:

- A 15×11 battle grid is laid over where the fighters stand. Every unit is built from its `unit` spec by the game's own `unitFromMonster` and placed on the grid.
- Buffs cast before the fight are applied ([§7](#7-spells-buffs-and-casting)).
- Every unit is then played by the **battle AI**, under the **game's battle rules** (`rpg/combat.js`): movement, abilities, statuses, ground effects, summons, counters, deaths and revivals.
- Everything the battle engine says happened (moves, blows, spells, misses, falls, the risen, summons) becomes steps on the timeline, with the right animations, projectiles, numbers and deaths.

When it ends, the result variable holds:

```js
{ winner: 'a' | 'b' | 'none', decided: true, turns: 23,
  alive: { corvin: true, ilse: false, hound2: false }, hp: { corvin: 0.34, ilse: 0, hound2: 0 } }
```

The scene can branch on it: `{ "var": "trial.winner", "eq": "a" }`, `{ "var": "trial.alive.ilse" }`, `{ "var": "trial.hp.corvin", "lt": 0.25 }`.

Fighters that die stay down (`revive` raises them). Units summoned inside the fight become actors of the scene from then on.

**This is NPC-versus-NPC combat with the real rules.** Balancing a fight is a matter of `unit` levels, `hp` multipliers and abilities. The stage's **Fight seed** selector shows how it goes with other dice.

---

## 9. The camera

A `camera` step takes a shot and holds it until the next `camera` step. `blend: seconds` moves smoothly from the last shot; without it, it cuts.

| shot | needs | what it is |
|---|---|---|
| `wide` | `on?` | the actors (or those in `on`) from the side; `angle`, `dist`, `height` |
| `high` | `on?` | the same, from high above |
| `close` | `on` | a face close up; `angle` (degrees from their front), `dist`, `height` |
| `low` | `on` | from near the ground, looking up at them |
| `over` | `from`, `on` | over `from`'s shoulder, at `on` |
| `track` | `on` | behind them as they go; `angle`, `dist`, `height` |
| `orbit` | `on?` | circling them; `speed` (degrees a second), `angle` (start), `dist`, `height` |
| `top` | `on?` | straight down from `height` |
| `fixed` | `eye`, `look?` | from a place, at a place; `to: { eye, look }` dollies there over the shot's `dur` |
| `observer` | | from where the player watches from (a world event's watching place) |

All shots take `lookY` (aim higher or lower), `fov`, and `shake`.

```js
{ "do": "camera", "shot": "close", "on": "corvin", "angle": 25, "blend": 1 }
{ "do": "camera", "shot": "over", "from": "corvin", "on": "ilse" }
{ "do": "camera", "shot": "orbit", "on": "ilse", "dist": 7, "height": 2, "speed": 30, "angle": 90, "blend": 0.6 }
{ "do": "camera", "shot": "fixed", "eye": [0, 6, -18], "look": [0, 0], "to": { "eye": [0, 3, -9] }, "dur": 6 }
```

- Sequences with `transition: 'fade'` fade between them.
- On the stage, a **Free** camera (drag, wheel, WASD/QE) can be used at any moment.
- A live world event keeps the player's own camera. A cinematic uses the scene's shots.

---

## 10. Conditions, variables and branches

A condition is an object (or a list, meaning *all of*) tested against who you are and what happened. Steps take it as `if`, world-event access rules as `if`, and consequences as `if`.

| condition | true when |
|---|---|
| `{ "level": 40 }`, `{ "level": { "gte": 40, "lt": 60 } }` | your total level (a bare number means at least) |
| `{ "faction": "guild", "gte": 50 }` | your standing with a faction (`S.factions`: `guild`, `erantel`, …); bare: above 0 |
| `{ "rank": "gold" }`, `{ "rank": { "lte": "mithril" } }` | your guild rank, at least this (`copper iron silver gold platinum mithril orichalcum adamantite`) |
| `{ "karma": { "lt": 0 } }` | your karma |
| `{ "stance": "servant" }`, `{ "stance": ["servant", "trader"] }` | where you stand with the Tomb |
| `{ "flag": "name" }`, `{ "flag": "name", "eq": 2 }` | a story flag (set, or compared) |
| `{ "var": "duel.winner", "eq": "a" }` | a scene variable (dotted paths reach inside) |
| `{ "bounty": { "gt": 0 } }` | the most any town has on your head |
| `{ "day": { "gte": 30 } }`, `{ "hour": [20, 21, 22] }` | the calendar (Day 1 is the first) |
| `{ "path": "player.race", "in": ["elf", "dark_elf"] }` | anything in the save, by path |
| `{ "all": [...] }`, `{ "any": [...] }`, `{ "not": {...} }` | and, or, not |

The comparisons are `eq ne gt gte lt lte in nin`. A bare number means *at least*, and anything else means *equals*.

**Variables** come from:

- the scene's `vars`;
- `set` steps;
- each fight's `result`;
- in a world event, `occurrence` (its start time) and `day`.

**Branching**: `{ "do": "goto", "seq": "x", "if": ... }`. The other branches are left out of the compiled timeline.

**In a world event**, the finished scene's variables are kept in the save under the event's id, so later scenes and events can test them: `{ "var": "trial_of_ash.outcome", "eq": "witch" }`. The event's consequences also see `seen` (you watched it) and `how` (`cinematic`, `live`, `missed`).

---

## 11. Breaking and raising the ground

**`destroy`** blasts blocks away and leaves `ash`, `charred`, `rubble`, `scorch`, `ice`, `glass` or `none` where the ground was laid bare. `debris: true` throws chips of what was there.

| shape | parameters |
|---|---|
| `crater` | `r` (radius, default 4), `depth`, `clear` (air cleared above) |
| `sphere` | `r`; with `at.dy` it can be in the air or underground |
| `column` | `r`, `height`, `depth` |
| `line` | from `at` `to`, `width`, `depth` (a trench) |
| `ring` | `r`, `width`, `depth` |
| `box` | `size: [w, h, d]` |

**`build`** raises blocks out of the ground, of a `material` (a block name from `data/blocks.js`: `STONE`, `STONEBRICK`, `COBBLE`, `OBSIDIAN`, `ICE`, …; `STONE` by default).

| shape | parameters |
|---|---|
| `wall` | from `at` `to` (default 6 m east), `height`, `width` |
| `pillar` | `r`, `height` |
| `spikes` | `count`, `r`, `height` (spikes around `at`) |
| `dome` | `r` |
| `ring` | `r`, `height`, `width` (a continuous ring wall) |

```js
{ "do": "destroy", "at": "corvin", "shape": "crater", "r": 3, "leave": "ash", "debris": true }
{ "do": "destroy", "at": [-4, 0], "shape": "line", "to": [6, 0], "width": 2, "depth": 2 }
{ "do": "build", "at": [0, 16], "shape": "pillar", "material": "STONEBRICK", "r": 1, "height": 5 }
{ "do": "build", "at": [0, 0], "shape": "ring", "r": 9, "height": 2, "material": "COBBLE" }
```

The blocks are real voxels of the world the scene plays in:

- **On the stage**, every change is journalled and mended when the scene restarts or the stage closes.
- **In a world event**, every change is kept in the world's edits (the same store as blocks you dig or place) and saved with the game. That happens whether you watched or not.
- A step with `persist: false` is for show only.

Water and lava are left as they are, and nothing outside the world's bounds is touched.

---

## 12. World events

A world event puts a scene on the calendar at a place:

```js
registerEvent({
  id: 'trial_of_ash',
  title: 'The Trial of Ash',
  scene: 'trial_of_ash',                              // a scene id, or the scene itself
  when: { dom: [1, 11, 21], hour: 20 },               // the calendar (below)
  where: { x: 672, z: 480, label: 'the Standing Stones east of Carne' },
  announce: 30,                                       // hours ahead that word goes round (default 24)
  announceText: 'At the guild they say ... {when}.',  // {when} and {where} are filled in
  important: false,                                   // journal entries marked important
  rumorAt: 'carne',                                   // the town its rumours start in
  radius: 12, near: 160,                              // its size; how near you must be to be woken / to watch live
  requires: { day: { gte: 3 } },                      // a condition: it happens only while this holds
  once: false,                                        // true: it happens once, at its first occurrence
  disabled: false,
  access: { ... },  guards: { ... },  observe: [ ... ],  consequences: [ ... ],
});
```

### The calendar (`when`)

| form | |
|---|---|
| `{ "day": 20, "hour": 21, "minute": 30 }` | once, on that day (Day 1 is the first) |
| `{ "every": 10, "from": 3, "until": 90, "hour": 21 }` | every 10 days from Day 3 |
| `{ "dom": 1, "hour": 21 }`, `{ "dom": [1, 16] }` | on those days of every month (months are 30 days) |
| `{ "month": 4, "dom": 10, "hour": 20 }` | once a year (`month` is 0–11 of `sim/time.js` `MONTHS`, or its name) |
| `{ "at": 1800000 }` | an exact moment in game seconds |

It uses the game's own clock (`S.t`; a day is 86 400 game seconds and the game starts on Day 1 at 7 am). An event plays for as long as its scene runs, in game time: its length in seconds × the game's time scale (Settings, 20 by default).

### Its life

Each occurrence is keyed `id@start`.

1. **Announced.** `announce` hours before, word reaches your journal and it is marked on the map and mini-map (unless you would be `denied` it).
2. **Guarded.** From `guards.from` hours before (default 1), its guards stand at their posts.
3. **Playing.** From its start, it plays out in real time.
   - If you are within `near` as it begins, you are woken from a rest and told.
   - At a place you may watch from, you are asked whether to **watch it as a cinematic** (its own cameras; the clock moves on by what you watched), **watch from where you stand** (you keep your camera and your feet), or **not now**.
   - Arrive late and you are told how much is left; you see the rest.
   - Walk away from a live watch and it goes on without you.
4. **Over.** It comes out as its timeline says: the same seed, the same fight, the same outcome, watched or not.
   - What it did to the ground stays.
   - Its consequences are applied.
   - It is recorded as done.

### Who may watch (`access`)

```js
access: {
  minLevel: 8, belowLevel: 'denied', levelWhy: 'It is no place for a novice.',
  rules: [                                            // the first that holds decides
    { if: { any: [{ bounty: { gt: 0 } }, { karma: { lt: -150 } }] }, verdict: 'hostile', why: '...' },
    { if: { any: [{ faction: 'guild', gte: 40 }, { rank: 'gold' }, { flag: 'trial_of_ash.invited' }] }, verdict: 'watch', why: 'The Guild vouches for you.' },
  ],
  default: 'blocked', defaultWhy: 'Only those the Guild vouches for are let near the Stones.',
}
```

The verdicts:

- **`watch`**: you may go in and watch from anywhere near it.
- **`blocked`**: the guards bar the way in. You may watch from a far place that allows it, or fight your way past.
- **`hostile`**: the guards attack you if you come in.
- **`denied`**: you are turned aside and never hear of it.

Beating the guards changes your verdict to `watch` for that occurrence.

### Guards

```js
guards: {
  ring: 26,                                  // the radius of their line (default 24)
  from: 2,                                   // hours before the start that they stand (default 1)
  facing: 0,                                 // where the first stands round the ring (degrees)
  name: 'The Wardens',
  actors: {                                  // each: a model, a look, a name, a unit to fight with, an optional post `at`
    g1: { model: 'knight_kingdom', name: 'A Warden', look: { ... }, unit: { base: 'kingdom_knight', lvl: 22 } },
  },
  say: { blocked: '...', hostile: '...', denied: '...' },
  fight: true,                               // false: they cannot be fought past
  cost: { faction: { guild: -8 }, karma: -10, journal: '...' },   // what drawing steel on them costs (a consequence)
  title: 'The Wardens of the Stones',        // the battle's title
  beatenText: '...', lostText: '...',
}
```

- Guards are real models at their posts. They turn to face you when you come near.
- Crossing their line with a `blocked` verdict asks you whether to **turn back** or **force your way past**. Forcing your way is a real battle, using the game's battle system with each guard's `unit`.
- Win, and you may watch. Lose, and you wake outside their line, hurt but alive.

### Places to watch from (`observe`)

```js
observe: [
  { at: [0, -20], label: 'the inner ring', need: ['watch'] },
  { at: [40, 28], label: 'the knoll to the north-east', need: ['watch', 'blocked'], r: 8 },
]
```

- `at` is relative to `where`, and `r` is how close counts (default 6).
- `need` lists the verdicts that may watch from there.
- A `watch` verdict may also watch from anywhere inside the ring.
- Watching as a cinematic from a spot puts the `observer` shot there.

### Consequences

Consequences are applied when an occurrence is over, in order, each if its `if` holds. The `if` can test the scene's variables, `seen`, and `how`.

```js
consequences: [
  { flag: 'trial_of_ash.held' },                                   // or { flag: { name: value } }
  { if: { var: 'outcome', eq: 'warden' }, journal: 'The Trial of Ash: ...', rumor: 'They say ...' },
  { if: { var: 'outcome', eq: 'witch' }, var: { 'carne.stones': 'burnt' }, faction: { erantel: -2 } },
  { if: { var: 'seen' }, faction: { guild: 2 }, journal: 'You saw the Trial of Ash ...' },
  { if: { not: { var: 'seen' } }, coin: 0 },
  { item: ['potion_healing', 2] }, { karma: 5 }, { bounty: { erantel: 50 } },
]
```

| key | effect |
|---|---|
| `flag` | set a story flag (or several) |
| `journal` | a journal entry (`{path}` fills in a variable; `important: true` marks it) |
| `rumor` | a rumour that starts in `rumorAt` |
| `faction` | change standing |
| `karma` | change karma |
| `var` | a lasting variable (for other events and scenes) |
| `coin` | add or take coin |
| `item` | give an item: `id` or `[id, n]` |
| `bounty` | add to a town's price on your head |

---

### Ainz versus Shalltear

The playable `god_battle` uses the existing director event's forest site at (585, 128).
Arrive before 21:00 on Day 15. Aura and Mare guard the line from 20:30, and the
duel runs from 21:00 through its final phase at the current clock speed. The
director resolves the story and paints the burnt clearing at 22:00.

At level 40, Nazarick's Trusted Agents and Honoured Servants can watch.
The twins challenge neutral entrants and attack enemies. A neutral player
who wins the guard battle can enter during the remaining window.

### Custom soundtrack

Open **Settings → Manage soundtrack**. Select a target from the suggestions,
or enter the exact in-game name for a location, character or battle title.
For cinematics, use the event or scene ID. For phases, use `scene_id/sequence_id`,
such as `shalltear_duel/preparation`.

Playback checks the phase, event, cinematic, named battle, character, general
battle category and location in that order. The regular music resumes when the
assignment ends or the context changes. The start offset is used on entry and
loops repeat the full track. Imports are stored in IndexedDB. On an assignment, **Publish to game** commits its audio
and settings to the repository's `main` branch. Use a fine-grained GitHub token for
`Mikale4/overlord-new-world` with Contents write permission. The form uses your token
for that operation. GitHub Pages serves the new shared soundtrack on deployment.
If you have a local assignment for the same target, it overrides the shared assignment.
Publishing another assignment for the same target updates what all players hear there.

## 13. Saves

Everything is kept in the save as plain data, `S.cine`:

```js
S.cine = {
  since: 1234567,        // when this save first met the engine (occurrences before it are never played back)
  scan: 1800000,         // the clock when it last looked
  ann: { 'trial_of_ash@1800000': 1 },             // word has gone round
  done: { 'trial_of_ash@1800000': { t, how: 'cinematic' | 'live' | 'missed', won: { trial: 'a' } } },
  vars: { trial_of_ash: { outcome: 'warden', trial: {...}, seen: true, how: 'cinematic' }, 'carne.stones': 'burnt' },
  beaten: { 'trial_of_ash@1800000': 1 },          // guards fought past
}
```

- `S.cine` is made the first time it is needed, so **saves from before the engine load unchanged**. Missing parts of an older `S.cine` are filled in.
- `done` keeps the last 400 occurrences.
- The ground an event changed is in the world's edits (`S.edits`), like any block dug or placed.
- Nothing is saved while the stage is open: the game refuses to save there. Autosaves wait until a cinematic has ended.
- Loading a game clears any event being watched and any guards standing.

---

## 14. The cinematic stage (developer preview)

Open it from **Settings → Developer → Open the cinematic stage**, or from the browser console with `OverlordCine.stage('scene_id')`.

The stage swaps the world for a test map of its own (160×160 blocks). The map has:

- a cobbled plaza at the centre (the scene's origin);
- stone pillars round it;
- a ruined wall to the north;
- a marble dais;
- a hill;
- trees beyond.

Your game, your position and your camera are put back as they were when you leave (Esc or **Exit**).

The panel:

| | |
|---|---|
| **Scene** | any registered scene |
| **Edit JSON / Apply** | edit the scene in place; Apply keeps your place in the timeline |
| **Register as a scene** | adds it to the registry for this session (and to the Scene list) |
| **Copy JSON** | copies the scene's JSON |
| **New** | starts from a template |
| **Reference** | every step type with its parameters, from the live catalogue (it includes registered extensions) |
| problems | the validator's errors and warnings, each with where it is and "did you mean" |
| ⏮ ◀︎ ▶︎ ▶︎\| , speed | restart, step back, play/pause, step on, at 0.1×–4× |
| timeline | scrub to any moment; sequences are marked on it |
| **Camera: Scene / Free** | the scene's own cameras, or a free camera (drag to turn, wheel to zoom, WASD/QE to move, Shift for speed) |
| **Watch from** | where the `observer` shot stands (hill, ruined wall, plaza edge, dais) |
| **Hour / Weather** | try the scene at another time of day or in rain, fog or storm |
| **Fight seed** | the dice of the scene's fights: see every way a fight can go |
| **World events** | every registered event: when it next happens, your verdict and why, its watching places, whether it is valid, what recently happened |
| step list | every compiled step with its start time; click to jump there |

The keys are Space (play/pause), ←/→ (step), Home (restart) and Esc (leave).

Steps that change the ground are undone each time the scene restarts, so a scene can be scrubbed and replayed as often as you like.

---

## 15. The JavaScript API

```js
import { registerScene, registerEvent, SCENES, EVENTS, sceneOf, checkScene, checkEvent, checkAll,
         gameRegistry, modelList, abilityList, monsterList } from './js/cine/registry.js';
import { validateScene, validateEvent, test, occurrences, resolvePlace, registerStep, STEPS, FORMAT_VERSION } from './js/cine/format.js';
import { compileScene, fightSteps, unitFromSpec, spellLook, monsterFor, hashStr } from './js/cine/compile.js';
import { CinemaPlayer, RUNTIME, registerRuntime } from './js/cine/player.js';
import { CineWorld, cineState, verdict, condCtx, spotsOf, postsOf, cineTargets } from './js/cine/world.js';
import { destroyCells, buildCells, applyCells, undoCells } from './js/cine/terrain.js';
```

**Registry**

| call | |
|---|---|
| `registerScene(def, { replace })` | add a scene; throws if the id is taken unless `replace` |
| `registerEvent(ev, { replace })` | add a world event (an inline `scene` object is registered too) |
| `checkScene(def)` / `checkEvent(ev)` / `checkAll()` | the validator, against the game's real models, abilities, monsters and blocks: `{ ok, errors[], warnings[] }` |

**Compiling**

`compileScene(def, { origin, seed, ctx, vars })` returns:

```js
{ id, title, origin, env, actors, steps, seqs, length, vars, problems }
```

The inputs:

- `origin`: where in the world `[0, 0]` is;
- `seed`: the fights' dice;
- `ctx`: what `if` conditions are tested against (`condCtx(S)` for a save);
- `vars`: starting variables.

**Playing**

- `g.playCinema(compiled, { live, persist, observer, seek, onEnd })` plays a compiled scene in the game (mode `cinema`, or live alongside the world). It returns the `CinemaPlayer`, which has:
  - `seek(t)`, `skip()`, `advance()`, `finish()`, `dispose(keepBlocks)`;
  - `T` (the time), `speed`, `paused`;
  - `onEnd({ skipped, vars })` is called when it ends.
- `g.openStage(scene)` opens the developer stage.
- `g.cineWorld` is the world-event scheduler:
  - `status(t)` gives every occurrence near `t` with its phase and your verdict;
  - `tick()` is called each game minute;
  - `frame(dt)` is called each frame while exploring;
  - `resolve(ev, start)` and `finish(...)` settle an occurrence.

**In the browser console**, `window.OverlordCine` gives you:

```js
OverlordCine.scenes()                   // registered scene ids
OverlordCine.events()                   // registered event ids
OverlordCine.models()                   // every model id
OverlordCine.abilities('buff')          // ability ids by kind
OverlordCine.monsters()                 // monster ids for units
OverlordCine.validate(def)              // { ok, errors, warnings }
OverlordCine.compile('trial_of_ash', { seed: 3 })
OverlordCine.play('trial_of_ash', { seed: 2 })   // play it here, beside you (nothing kept)
OverlordCine.stage('bridge_skirmish')    // open the stage on a scene
OverlordCine.worldEvents()               // what is coming, playing, over; your verdicts
OverlordCine.skipTo('trial_of_ash', 90)  // move the clock to 90 game seconds before its next occurrence not yet over (up to 60 days ahead)
OverlordCine.registerScene(def); OverlordCine.registerEvent(ev);
OverlordCine.registerStep(type, spec); OverlordCine.registerRuntime(type, impl);
```

---

## 16. Extending the engine: new step types

A new step type is two registrations. Neither touches the engine.

```js
import { registerStep } from './js/cine/format.js';
import { registerRuntime } from './js/cine/player.js';

// 1. its parameters (checked by the validator), whether the next step waits for it, and its length
registerStep('bells', {
  doc: 'Bells ring out from a place.',
  params: { at: 'place', times: 'number?', color: 'color?' },
  block: false,
  dur: (s) => (s.times ?? 3) * 0.8,
});

// 2. what it does on screen. start/tick/end are called as the playhead enters, moves through and leaves it.
//    quick is true while seeking or skipping: set the end state, show nothing in passing.
registerRuntime('bells', {
  start(P, s, quick) { if (!quick) P.sfx('bell'); },
  tick(P, s, k, quick) { /* k: 0..1 through the step */ },
  end(P, s, quick) { },
});
```

Parameter types are `actor actors place target number bool text string ability abilities model look color cond steps block any`, or `enum:a|b|c`. Add a trailing `?` for an optional one. Places in an extension's parameters are resolved by the compiler like any other.

The `CinemaPlayer` (`P`) gives a runtime:

- `P.actors[key]` (`model`, `yaw`, `hidden`…);
- `P.wp(place)` (a world position);
- `P.vfx` (the battle VFX);
- `P.sfx(name)`;
- `P.caption(...)`;
- `P.world`.

---

## 17. Where it hooks into the game

| place | what |
|---|---|
| `game.js` constructor | `cineWorld = new CineWorld(this)`, the stage, and `installDevAPI` |
| `game.js` `simTick` (each game minute) | `cineWorld.tick()`: announcements, wake-ups, unseen occurrences settled |
| `game.js` `updateExplore` | `cineWorld.frame(dt)`: guards, the line, the watch prompts, a live watch |
| `game.js` `update` | mode `cinema` → `updateCinema`; mode `stage` → `stage.update` |
| `game.js` `playCinema` / `updateCinema` | a cinematic takes the camera; the world goes on round it; the clock moves on afterwards |
| `game.js` `defeat` | a lost fight with an event's guards (`meta.cine`) leaves you hurt and outside their line |
| `game.js` `save` / autosave | refused on the stage; held during a cinematic |
| `game.js` `loadState` | `cineWorld.reset()` |
| `ui/ui.js` settings | Developer → Open the cinematic stage |
| `ui/minimap.js` | announced and playing events on the mini-map and the map |
| `rpg/combat.js` | the fights (`Battle`, its AI, `unitFromMonster`) and the guards' battles (`g.startBattle`) |
| `render/models.js`, `render/vfx.js` | every actor's model and animation; every spell and blow's effect |

---

## 18. Scale, performance and limits

**Hundreds of events.** Nothing about one event is written into the engine.

- The scheduler looks only at occurrences near the clock: from 8 hours back to `announce` ahead.
- While exploring it looks at most four times a second.
- Compiled scenes are cached per occurrence (24 at most).
- Guards are drawn only within 170 m.
- `done` keeps the last 400 occurrences.

**Compile cost.** A scene compiles in milliseconds; a fight adds its turns (the demo's duel takes about 0.1 s). A world event's scene is compiled once per occurrence.

**Limits** (honest ones):

- Scenes play in the open world. Fights are laid out on a flat 15×11 grid over where the fighters stand; the ground under them is not consulted.
- Actors are the scene's own models, not the world's people. `'@id'` borrows a person's look, but the person does not leave their routine.
- The player does not take part in an event's scene. You watch, or fight its guards in an ordinary battle.
- `env` (time and weather) acts on the stage only; in the world, the world's own clock and weather hold.
- Scenes registered from the stage last for the session; ship them in a module under `js/cine/scenes/`.

---

## 19. The demonstration scenes

`js/cine/scenes/demo.js` uses **original test characters only**: Old Mother Hesk, Warden Corvin Ashgrave, Ilse Marrow (the Cinder Witch), the Wardens of the Stones, and Warden-Captain Sabe.

**`trial_of_ash`** (about 2½ minutes, six sequences) shows nearly every feature:

- stones raised out of the ground (`build`);
- a portal arrival;
- over-the-shoulder dialogue;
- an equipment change (greatsword, shield set aside);
- sequential preparation spells on both sides (`chant`), which then carry into the fight;
- projectiles, a blocked blow, a dodge and a lightning bolt;
- a teleport;
- summoned hounds that fight and die;
- an Explosion that blows a standing stone apart (`destroy`);
- a **real fight** (Corvin against Ilse and a hound), then **branches** on its winner:
  - Ilse is beaten, then rises transformed into a lich and vanishes; or
  - Corvin falls, then rises transformed into a death knight bound to the stones;
- a fade into a dolly shot and the title.

**`bridge_skirmish`**: three wardens against four risen skeletons. It has a top-down shot, a real three-against-four fight, and a wall raised only if the wardens win.

**The world event `trial_of_ash`** is held at the Standing Stones east of Carne on the 1st, 11th and 21st of every month at 8 pm. Who may watch:

- level 8 or more;
- a bounty or very low karma makes its wardens hostile;
- Guild standing 40+, Gold rank or an invitation lets you in;
- anyone else is kept back, and can watch from the knoll or fight their way past.

The stones it raises and the stone it breaks stay in your world afterwards. The outcome is kept for later events to test (`trial_of_ash.outcome`).
