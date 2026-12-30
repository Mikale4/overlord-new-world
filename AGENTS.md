# Handoff for the next AI assistant

Read this first. It says what this project is, how the owner wants work done, how to run and test it, where things
are, and what was being worked on when the last assistant stopped. Then read `README.md` (what the game does, and
what is not finished yet) and `EXPANSION.md` (the rules for the story's characters and the Tomb).

## What this is

**OVERLORD — THE NEW WORLD**: an unofficial, noncommercial fan game set in the world of the Overlord light novels. It
is a browser voxel RPG in plain JavaScript ES modules, with no build step and no framework. three.js is in `vendor/`.
It has a living world, turn-based tactical battles, races and classes in the Overlord style, story events,
Nazarick, lairs, a guild, accounts and online co-op.

- Repo: `Mikale4/overlord-new-world`. Work goes on `main`.
- It deploys itself: GitHub Pages builds from `main`. Check the "pages build and deployment" run after each push.
- The save Worker (`server/`, `overlord-saves` on Cloudflare) deploys itself too: Cloudflare redeploys it from `main`
  within a minute of each push, so a change to `server/worker.js` is live as soon as it is pushed.
- The owner plays mostly on a phone (a Galaxy A17), so phone layout and frame rate matter.

## How the owner wants work done

- **It must be a real game.** No fake features, no buttons that pretend, no placeholder data presented as done.
- **The README must not claim anything that isn't built.** Update it with every change. Partial or missing work goes
  under "Not finished yet". Anything this game invented, as opposed to what the story establishes, is marked as
  "this game's own".
- **Test, fix bugs, then report.** Give short, plain progress updates often.
- **Graphics changes must be optional settings.**
- When you mention a skill or passive to the owner, say which class grants it.
- **Don't commit user save data to `main`.** The `saves` branch is the save store: a Cloudflare Worker in `server/`
  writes accounts and saves there. Leave that branch alone.
- No pull requests unless asked. Commit straight to `main` and push.
- The question about gold in the Tomb events is settled. Don't raise it again.
- There is no Roblox version: the game stays on the web. The owner dropped it and had every file of it deleted, so don't
  work on it, suggest it or bring it back.

### Story and canon rules (strict; full text in EXPANSION.md)

- No official character designs. Don't push any figure closer to the official artwork.
- For character redesigns, follow the approved articulated models in js/render/tailor.js. Match the folk rig’s slender proportions, elbow and knee pivots, hand grips and voxel detail. Preserve distinctive faces, clothing and equipment from supplied references. Check movement and compare original and revised models at the same scale from front, three-quarter, side and back.
- New figures are this game's own. A look the story doesn't establish is not guessed.
- Facts come only from the story, and only where it establishes them. Anything else is marked unknown or invented.
- Everything is written in this game's own words. Nothing is quoted from the novels or the anime.
- The Forty-One (Ainz's guildmates) are only talked about. They never appear.
- No authored scenes with these canon characters on screen: Ainz, Shalltear, Aura, Mare, Albedo, the other Floor
  Guardians, Gargantua, Rubedo, or Sebas in dragon form. Events with them happen off screen or are reported.

## Run it

```
node tools/serve.mjs                 # or: PORT=8765 node tools/serve.mjs, then open http://localhost:8765/
```

Node 20 or newer. No npm install is needed: there are no dependencies.

In the browser console, `window.__game` is the game (`g`):
- `g.S` is the whole save state; `g.S.player` is the player character.
- `g.ui` is the UI:
  - `g.ui.showCreate()` opens character creation; set `g.ui.cs` and call `g.ui.renderCreate()` to jump to a step.
  - `g.ui.openMenu('char')` opens the menu at a tab; `g.ui.renderTab()` redraws it.

Playwright and headless Chromium work well for checking screens. Launch with
`--use-gl=swiftshader --enable-webgl --ignore-gpu-blocklist`.

## Test it

```
node --test tests/*.test.mjs                        # everything: 166 files, ~1215 tests, about 20 minutes
node --test tests/rolls.test.mjs tests/branches.test.mjs   # run the files you touched while working
```

- At the last handoff, everything passed: 1215/1215, counting the fix made right after the full run.
- Run the whole suite before you push anything large.
- Each test file says at its top what it checks.

## Where things are

| Path | What |
| --- | --- |
| `js/main.js` | entry point |
| `js/game/game.js` | the game object: state, save/load (`loadState`), world events, most systems' glue (large) |
| `js/ui/ui.js` | all menus and screens (large): creation, Character tab, level-up, roll pop-up, shops |
| `js/rpg/character.js` | characters: classes, levels, known abilities, derived stats, rolls, callings |
| `js/rpg/combat.js`, `js/rpg/battleai.js` | turn-based battle rules and the Auto / enemy AI |
| `js/data/spiritualist.js`, `js/rpg/worship.js` | the Spiritualist archetype class: its data, and its gathering prayers and chants in battle (a Battle mixin) |
| `js/data/` | all game data: `races.js`, `classes.js`, `abilities.js`, `items.js`, `monsters.js`, story recruits, Nazarick's people |
| `js/data/rolls.js` + `roll_skills.js`, `roll_kin.js`, `roll_racial.js` | rolled skills (see below) |
| `js/data/callings.js`, `js/data/raceclass.js` | racial skill forms per calling; race × class features and energy swaps |
| `js/sim/` | the living world: time, NPCs, nations, teams |
| `js/world/`, `js/render/` | voxel terrain, buildings, models (three.js) |
| `js/cine/` | the cinematic engine for scenes; documented in `docs/CINEMATICS.md` |
| `js/net/`, `js/game/coop*.js` | accounts and online co-op; documented in `docs/ONLINE.md` |
| `server/` | the Cloudflare Worker for accounts and saves |
| `sw.js`, `manifest.webmanifest`, `js/ui/install.js` | installable app and offline play (network-first, no file list) |
| `tools/serve.mjs` | the local server |
| `tests/` | node:test files |
| `dev/` | developer pages for models and terrain |

## Key systems you will touch most

- **Levels.** A character's total level is split between racial classes (`racial: true` in `classes.js`) and job
  classes. `addClassLevel(c, cls)` in `character.js` takes one level. `knownAbilities(c)` is the source of truth for
  what someone can use.
- **Callings.** Your calling is the kind of job you have the most levels in. Racial classes' own skills change form
  with it, through `callingSwap` and `FORM_OF` in `callings.js`. For example, a vampire mage's Blood Drain becomes
  Blood Bolt.
- **Race energy.** Undead and infernal races swap holy and life spells for dark ones, through `raceSwap` and
  `energyOf`.
- **Rolled skills** (finished most recently):
  - Every skill and passive a class teaches, job or racial, is a roll among three, a third each, kept in `c.rolls`
    (`'class:skill' -> choice`).
  - `poolFor` in `rolls.js` builds the options in this order: racial pool, then race layer, then kin layer, then
    the class pool. `slotOptions` filters what the race can't use (`unfitFor`: no hands, holy power for the dead,
    and so on).
  - The dice come from `c.rollSeed`, so a reload never rerolls.
  - `slotPick` and `slotForm` give what was learned. A racial class's own power keeps its calling form; the
    alternatives have one form.
  - Story characters (`fixedKit`, `story`, `canon`) never roll. `rollsOn(c)` checks this.
  - Old saves: `unrolledSlots` and `rollOld`. `c.rolledOld` is `true` when only the job levels were rolled
    (phase 1), and `2` when everything was. The Character screen offers the roll once.
  - Some classes are closed to bodies without hands (frost dragon, magical beast); see `classStatus` and `handsNeed`.
  - Tests: `tests/rolls.test.mjs`, `tests/branches.test.mjs`, `tests/callings.test.mjs`, `tests/raceclass.test.mjs`.
- **Ability format.** See the fields used throughout `abilities.js`: kind, school, mp/sp, cd, range, power, dtype,
  target, aoe, status tuples `[id, chance, turns, value]`, summon, tier, and so on.
  - A new skill's `desc` must state the numbers in its data; tests check this.
  - Display names must be unique; a test checks this too.

## Where we left off

Done, and deployed:
- **No two skills alike, anywhere; every domain stands five rounds (#491).** The owner, of the pairs in different classes that
  did the same with other numbers: "yes, make those unique too." Every one now does something the other does not. Left out of the
  comparison: the order the effects are written in, all numbers, what it costs (health too), how often, and the weapon it asks
  for (`does` in tests/atoms.mjs). That was about 300 lines: the 118 told, some 170 more that only differed by a price in
  health or by the weapon, and those in abilities.js and roll_skills.js from before the classes' own lines. Names, ids and
  flavour are as they were (**saved picks refer to ids made from names: a line that does not parse drops its id silently from the
  game, so run tools/kitcheck.mjs, which must say 10426**). What a card gained, it mostly paid for elsewhere; Throne of Ribs keeps
  its +50% for what he raises. Meant to be alike, and listed in tests/every_level.test.mjs: a spell and its higher tier
  (Lightning, Dragon Lightning). Also the owner: "sukunas domain should last 5 rounds, as all domains should last":
  `DOMAIN_ROUNDS` in js/data/domains.js, read by Unlimited Void, Malevolent Shrine, Wonderland and Purgatory. Their waits were
  not touched: Gojo's and Sukuna's is still 6 of their own turns from the cast. Online version 'onw-coop-40'.
- **No choice with a copy in it (#490).** The owner, of a Warrior's level 13: "dig in and shurg it off are the exact same thing
  but dig in is clearly better." Digs In stands in for Fortress when someone has that already, and nobody had compared what
  stands in with the two beside it; the old check also compared effects in the order they were written. Digs In is now a stand
  (+35% defence for 3 turns, On Guard, cannot be thrown back), Shrug It Off stays the one that heals and cures. Every choice was
  gone through (men, women, the races' own lines, what stands in, the old race lines) and the rest rewritten so that each does
  something of its own: Stare Them Down, Eats When There Is Food, Skips the Fourth Stair (stand-ins), Butts In, Cuffs It Across the Cave,
  Cat Burglar Large, Drum in the Hollow Log (races), Falling Petal Step, Left Right, Spell and Steel, Healing Word and Dark Word (an
  ally's next turn 15% sooner), Pickpocket (85% instead of 55%; Mug keeps 55%). Names and ids stay, so saved picks do too.
  `tests/atoms.mjs` takes a skill apart whatever its order (`does`, `covers`); tests/every_level.test.mjs holds every choice to it.
  (The pairs in different classes: #491.) Online version 'onw-coop-39'.
- **Rudeus begins the battle inside his armor (#489).** The owner: "When this class is maxed, Rudius will already start the
  battle inside of his mech armor." (MK Zero Pilot, so its level 5.)
  - `gw_zero_pilot` gives the passive `k_never_got_out` at level 5 (js/data/guests.js `gives`; its line and its card's
    sentences, `INSIDE_TEXT`, in js/data/kits/guest_rudeus.js). js/rpg/frames.js `deploy` boards at once (no parking cell
    needed; the 100 MP rule stays, else it is parked as before), `tellInside` says so once the field is up. Whichever suit
    `c.frame` names. An occupied suit is never told of as arriving (combat.js `reinforce`, game/coopbattle.js `applyJoin`).
  - Found on the way: whoever joined a friend's fight late came without what fights beside them. `applyJoin` now calls
    `catArrives` and `generalStands` as combat.js does (her cat, his dragon, Mahoraga).
- **Mahoraga's own passives, and "Range +1" (#488).** The owner: "i also noticed that in the mahoraga class, mahoraga itself
  doesnt get any personal passives, like how rimuru's or trap trick's summons do." and "keep whats already established and
  simply add on to whats already there (dont make additional levels, just use the ones already there)". And of Dismantle's
  Reach of a Look: "What is range +1 in this context?"
  - Five more slots on the same levels: `mastery[ga_mahoraga].more` (js/data/jujutsu.js) makes js/data/tree.js give s6..s10
    beside s1..s5, and `tree.slots` says how many there are (treekit.js, tools/kitcheck.mjs). The 15 lines are in
    js/data/kits/guest_sukuna.js; the words and numbers in js/data/general.js; what they do in js/rpg/general.js
    (`generalTaught` when he is called up, the mixin `General` in a fight). All of his state is plain data on units.
    He never takes less than 40% of a blow however fast he learns: at 25% two of them never finished each other.
  - js/ui/ui.js `forWhom`: a choice whose three options all belong to somebody called up says for whom.
  - `range+` used to lengthen bows and guns only, so on some 35 passives of people who use neither it did nothing. js/data/reach.js
    is the one place that says what reaches farther (`fartherBy`, `atReach`), used by combat, the AI, the cards and the field.
    High Ground (js/rpg/traits.js) counts for the same skills and spells now, not for bows alone.
  - "Again, it is unclear what this range means." (Rudeus's Right Eye): no card may say "range +1" any more. It says what
    reaches farther (`reachText`; tests/general.test.mjs keeps it so).
  - "This is a buff, so how would it miss?" (Rudeus's Kick It Till It Starts): five skills waited for something that could
    not happen to them (a buff that misses or kills, a sure hit that misses), and four debuffs said "if it lands" of what
    always does. Each has a condition that can come true now;
    tests/knacks.test.mjs keeps it so. A skill's "then" may have odds (`then.33>ready`: "There is a 33% chance that ...").
  - The AI and what he is used to: `genFresh` (js/rpg/general.js) only settles which kind of damage to strike with. Weighed
    by the whole share he shrugs off (the first version, live for an hour), no blow seemed worth its while, and an
    automatic Gojo spent half his turns on Warm-Up Is Over: automatic Sukuna beat him 10 times of 12, in 90 rounds. Now
    it is 2 of 12 in about 38, as it was before his passives.
  - Wire version onw-coop-38 for all of this.
- **Mahoraga is there from the start, at Sukuna's level (#487).** The owner: "Maharaga should automatically start on the
  field once that class is maxed." and "Maharaja's level should be 100% of Sukanas."
  - `ga_mahoraga` gives the passive `k_already_here` at level 10 (js/data/jujutsu.js `gives`; its line and its card's
    sentences, `STANDS_TEXT`, in js/data/kits/guest_sukuna.js). js/rpg/combat.js `generalStands` puts him beside his
    Sukuna before a battle opens, and in `arrive`; it spends `uses.k_mahoraga`. The button then says "Already on the
    field". With no room for him the call is left. `cellBeside` (js/rpg/trickery.js) is shared with the Black Cat.
  - `summoned(u, sm, i)` makes what a summon calls up; `likeCaller` hands on the owner and the world's difficulty.
  - `CALLED_OF` (js/data/knacks.js): a summon's share of its caller's level where it is not the usual one. His is 1.
  - Auto (js/rpg/infinity.js): nobody dispels Infinite Distance if it would kill him, whoever stands beside him; Gojo does
    not spend it on a Mahoraga whom Infinity still stops.
  - Co-op version `onw-coop-36`. Tests: tests/jujutsu.test.mjs.
- **Brain Unglaus can be recruited again (#486).** Owner: "becayse brain is also a mentor, it seems i cant recruit him anymore". True: since the
  mentors, he was only the cave's boss from noon to four and after ten at night, and up on his hill (or at Gazef's house) nothing led to his joining.
  - game/mentortalk.js: "Would you come and fight for me?" (`askBrain`, his words in data/mentors/fighters.js `join`: [asked, willing, beaten, he
    beat you], by state). The bout is the ordinary `challenge`, but for him it costs no trust and is no crime; a win (that way or by plain Challenge)
    sets `brain.beaten` and opens game/scenes.js `yield_brain` with `{ bout }`. Once `brain.beaten` or `brain.mended`, he comes when asked (`{ asked }`),
    no second fight. While `broken` he neither fights nor joins. No guild or lair: he says yes, and the player is told what is missing.
  - He can be won over until he dies at the fall of Re-Estize (game/completion.js LATE; before: until Katze). The Chronicle map marked him by a
    record that no longer exists before he joins, so his green diamond had gone: it is back (sim/chronicle.js).
  - An NPC whose record is deleted now leaves the map (game/entities.js syncNPCs): he used to stay standing on the hill after joining.
  - Of the other story recruits only Gondo teaches, and his own talk still has his offer. Tests: tests/brain_join.test.mjs.
- **Two ways to swing a domain clash, and the clash as a real fight in 3D (#485).** Owner: "is there any way or mechanic to swing a losing
  domain clash at some kind of odds?", and of a last stand and a push-or-brace choice: "build both". Then: "domain clashes need to look more
  dynamic and dramatic and cinematic. Like a real struggle between sides. Voice lines and everything too" (words on the screen, no audio),
  "close-ups on face expressions (yes, they should get varying face expressions based on whats happening during any stage of the clash).
  Close-ups on possible cheap tricks each side is trying to do to throw the other side off, with their weapons or abilities. Dramatic 3D 360
  degree view of the clash, with camera moving dynamically".
  - *Rules* (js/rpg/clash.js, README "Domain clashes"): the choice (`READ_AT`, `READ_X`, `BEATS`, `HABIT`, `TELL`) and the last stand (`STAND_*`,
    `clashStake`). All the numbers are ours, picked by playing it out thousands of times, and so is the third option, Feint: with push and
    brace alone, brace was always right and there was nothing to read. Chances at level 100, before → Auto → a player who answers the signs:
    Gojo against Hellsing 13 → 33 → about 45%, Gojo against Sukuna 18 → 37 → 50, Hellsing against Gojo 84 → 66 → 75. Nobody is put out before
    the choice (`KEEP`): a badly hurt one was, in up to 14 clashes of 100, and that is who needs it most.
  - A clash is now settled in parts, `b.clash.F` being the plain data of one that waits for an answer; every part is a `clash` event (`more`,
    `on`). Co-op uses the same `clash` order for all the questions. onw-coop-35.
  - *The page*: clashview.js (the timeline), clashstage.js (both worlds whole in a scene of their own, the line between them, the camera),
    clashduel.js (how each of the four fights, and their finishing moves), clashtricks.js (three cheap tricks each, ours), data/clashlines.js,
    render/moods.js (faces: Gojo, Sukuna, Hellsing, Trap Trick; "i like the face expressions you did for hellsing. put them in").
  - The owner turned down two beams pushing at each other: "They're shooting a beam at each other. It just looks weird." No beams between
    fighters. Nor may they fly at each other lying flat ("gonna headbutt each other or something [...] That looks bad").
  - Methods of `duel` are mixed into the stage: never give one the name of a field of the stage (a test looks for it).
- **Heian Sukuna's four arms are arms (#485).** Owner: "why do Heian era Sukuna's arms just look like stubs? Shouldn't like his arms be like
  everyone else's, have joints to them?" All four have a shoulder, upper arm, elbow, forearm and hand, and the lower pair joins in when he
  strikes (sorcererClothes.js `kingArm`, `second`; tailor.js `reach`; models.js `lowerPair`).
- **Auto always answers a domain with a domain (#484).** Owner, of a practice fight between two of the party: "the auto AI did not do
  a domain clash [...] my Hellsing did Purgatory, and then my Gojo did not do his domain". `clashJoins` (js/rpg/clash.js) kept anyone out
  who had less than a 40% chance (a pick of ours, not the owner's), and Gojo at level 100 has about 10 to 15% against Hellsing (725 HP
  against 1953: a clash bar is a copy of the HP). Now the first of a side always goes in; a friend beside them still only if it helps. In
  120 fights of each kind (four pairs, 1 against 1) the wins stayed the same and there were nearly three times as many clashes. `JOIN_AT` is
  only for opening one (`clashLoses`) and for the red odds. The prompt was sound: it is asked when Auto is off and one of your side can
  answer (seen in a practice fight). `onw-coop-34`.
- **Your party comes into the Tomb with you (#483).** Owner: "my party doesn't seem to follow with me. It only seems to be me in
  the tomb. I would like that changed". They had always fought there and were never drawn: `Entities.syncCompanions` took
  everybody away while `g.tomb` was set. Now `TombVisit.party` is true for every kind of visit; `BerkanaVisit` has none, so with
  the expedition they still wait in Feo Jera. Only `S.party`: mounts and familiars stay out, and so do hired hands and teams
  out on a job, who have no part in its fights either (`battleAllies`). **Following under the ground is its own thing** (js/game/heels.js, pure functions over
  the blocks; `Entities.followUnder`): walk straight to your place behind the player if a body fits all along the way
  (`stepsClear`, the whole square, not a line), else along the `Trail` the player walked, else be put down beside them
  (`besideYou`) after 1.5 s lost or 22 blocks away. Lava and water are no footing. They walk two and two, left and right and
  never straight behind, stand at the sides when the player has a wall at their back, and go in file in a passage, so that the
  player can be seen; whoever the camera is pressed against is not drawn
  (`underLens`), nor is anyone in the walk to the throne ("you alone are standing"). `standsFor`: one of the Tomb's own in your
  party is not there twice when a scene has them. `leaveTomb` brings out whoever was told to wait inside. `canSendHome`: "Go home"
  is offered only on the map your home is on. Outside the Tomb following is unchanged. Tests in tests/tomb_party.test.mjs.
- **Stranded on the Tomb's Seventh Floor (#482).** Owner, forced in at Day 5, past Cocytus and Demiurge: "it said I need the
  Ring [...] and there's no other way back to the 5th floor, so I'm pretty much soft locked"; "It didn't list the 6th floor"; "I
  have greater teleportation on [Rimuru] [...] but I can't seem to use it in the tomb"; and at the Gate, "I don't see a graphic
  for it. Where's the visual portal?" Four faults. **The Gate:** `DEEP_SPOTS` (js/world/deep.js) names no `y` for the Gates of the
  First, Second, Third, Seventh and Eighth Floors and the Treasury, so `TombVisit.put` stood them at NaN: they worked and were never drawn. A
  spot without a height is on the floor now; the First, Second, Third and Seventh have theirs in view of where you come out, and
  the minimap marks the floor's Gate (a violet ring, or an arrow at the rim). An arch that will not open offers "Go back to the
  Gate" (`toGate`), the menu's Climb out does the same in the Tomb, and the intruder's note no longer says only the Ninth's Gate leads out.
  **The Sixth Floor** is on every list (`GATE_FLOORS`, `floorOpen`, `floorTitle` in js/game/tomb.js; game/floor.js FLOOR_ORDER holds only
  the TombFloor kind): for a rank of SIXTH_RANK, the Ring, or one who forced a way in. **The dark:** the floors under rock took the hour of
  the world outside and went black at night; `Game.tombLight` gives them noon's light at any hour, and the Seventh a red light of its own
  (`LAVA_LIGHT`, renderer.js `opts.under`); the Sixth and the Eighth keep the hours. **Teleport spells** keep their Cast
  button in the Tomb and say why they fail (`wardedWord`): the wards themselves are unchanged. Tests in tests/deep_floors.test.mjs.
- **The fight stood still at the killing blow in Gojo's or Sukuna's domain (#481).** Owner, three times in one evening: "The
  fight isn't advancing. Nothing's happening. Must be some type of bug." The camera of a clutch shot (battlecine.js `rigFor`)
  asks the domain what stands on its field (`WonderDomain.solid`); `Expansion.enter` (jujutsuDomain.js) had never set `this.B`
  (nor `this.floor`), so with a blocked square beside the one who fell, `this.B.hedges` threw inside `play()`, and the view
  stayed busy for good. Both are set now, and `solid` lays the board out itself if a domain has not. **And no fault in the
  drawing can stop a fight any more:** `BattleView.showOne` wraps each event's `playOne`; on an error it goes to the console,
  the shot is cut, the event's `snap` is shown as done, and the next event is drawn. View only: no protocol change. Tests in
  tests/domain.test.mjs (all three domains; a fault mid-play).
- **Much faster horses, and fifteen new kinds (#480).** Owner: "make more horses with more various effects plus horses that are
  much faster. it seems you last batch of newly made horses- none of them were faster than the original horse. so lock in and
  make faster ones." The Courser (2.3 times running) was the top of everything E-Rantel sold. Now thirty kinds: fourteen run
  faster than it, up to the Falling Star's 5.5 (34 blocks a second); the Sleipnir went from 2.7 to 4.6. js/rpg/horses.js has the table
  and what every trait word means (its head comment); `paceNow`/`rideSpeed(h, inTown, now, { rain, gallop })` is the only place a
  pace is worked out, `paceText` and `against(kind, h)` what the stable's cards say. Riding goes through `stride()` in
  js/game/physics.js (pieces of at most 0.45 blocks, so nothing is ridden through at any speed); `body.rise`, `body.spring` and
  `body.onWater` are the ramhorn's ledges, its jump and the water horse; `horseGifts` in game.js sets them and beats the wings.
  Figures: js/render/steeds.js (variants 16 to 30: coats, manes, tails, wings, horns) hooked into beasts.js; the gallop and the
  wing beat are `gallop()`/`flap()` in models.js; what a horse leaves behind it is js/game/horsefx.js (fewer pieces on Fast).
  Another player's horse gallops, flies and leaves its trail too (coop.js `drawHorse`). `horse.` flags are each player's own.
  A new horse needs: a line in HORSES, a coat in steeds.js, a price that fits its pace, and a line in the README table.
- **Townspeople say where the guests were last seen (#479).** Owner: "yes, let townspeople tell you where guests were last
  seen" (instead of console codes). New js/sim/sightings.js: `strangers(S)` (every guest not with you, and the story's own out
  on the road), `lastSeen(S, id)` (place, which way they walk, with whom; Hellsing's grave with the hours left; Trap Trick's
  haunt tonight; another player's company), `markSpot`/`spotsOn` (`S.player.spotted`, a pink ring on the Map tab and minimap for
  a day). Asked in dialogue.js `strangersMenu` ("I'm looking for a traveller."), of anybody who will chat, abroad too. Everything
  is read from `n.route`/`n.work`/`n.grave`: a guest with a new way of moving needs a line in `boundFor`. tests/roamers.
- **Cards that drain MP say who gets it (#478).** The owner, about Frieren's Nothing Wasted: "Just how much mp is it taking away?" The card said "Takes MP from them, 50% of the damage" and never that the MP comes to you. js/data/kitlang.js: "Drains MP from them equal to 50% of the damage dealt, and you get that MP." (all 47 skills with `mpsteal`). Rules unchanged (rpg/arts.js arAfterHit): that share of the damage really dealt, never more than they have left; every foe has some MP, beasts too, but only those with a spell to cast count as "a foe that uses MP".
- **Hellsing gets up in the hour he is due (#476).** The owner, asking a console line when he would be back: "it said he gets up in 0 hours but then when i use the other code it says he gets up in a couple days". The second line was fixed text of the console code; but his grave's time was compared to the second, and the world's hour comes round up to a minute early or late, so about half the time he lay there a whole hour more. js/sim/hellsing.js now lets him up in the hour his time falls in (ten minutes' leeway). Checked with two players: he is up, at the same place, in both games, and the one who joined can meet him. tests/hunter.
- **A Ranked Ladder four of two players' characters; the whole party on the Party page and top left (#475).** The owner, in a friend's party: "so then why cant he make an ranked ladder team with us in it? for defense and offense? its a way for us to fight in the arena together"; "also it doesnt show that im in my friend's party either".
  **The ladder:** new `js/game/pgmates.js` (`LadderMates`, `g.pg.mates`). The picker for the defence and for the attack also lists the other players of your co-op party and the companions in theirs (keys `@<player's key>~player|<id>`; `ownerOf`, `liveKeys`, `charsOf`), with "Pick your whole party" when that makes four. Their player is asked every time (`pg.call` → `pg.yes` with copies marked `own`, or `pg.no`). `kitUnits` puts the owner in the uid, so two players' own characters don't collide. A bout by hand goes through `CoopBattle.beginBout` (why `bout`), is watched over by `gotFinal`/`settlement` at the bell too, and `onEnd` is kept through a resync and the final. Rating and the bout of the day: the finder's only. Fame and marks: both, each as one of their own fifteen (`payFor`, `mates.fought`). `rosterOf` is unchanged (the tournament uses it).
  **The party:** `CoopParty.told` (free, cap, the leader's companions), `size`, `mates`; `Coop.vitals` on the avatars (`a.v`, `a.vc`); `tab_party` and `hudMates` in `js/ui/ui.js`. VERSION `onw-coop-33`. Tests: `tests/ladder_together.test.mjs`.
- **Affixes on every instrument; Rimuru as a slime on the stairs (#474).** The owner: "yes, let the smith put affixes on all instruments. also my friend said that there might be a bug with walking up the stairs when playing as rimuru".
  **Instruments:** `forgeableBase` no longer turns an instrument away, so all 19 take every weapon affix, by rarity as other pieces (2, 3, 4 or 5 places), each counted twice (they are two-handed). Auto-equip counts them. A plain instrument stays weak to
  strike with (the owner's rule); an affix may change that. VERSION is onw-coop-32.
  **Stairs:** walking was never different for him (js/game/physics.js moves one same narrow box for everybody). His slime body is a metre across and was drawn upright on that box, so on a stair half of it stood inside the steps and the banister went
  through his side, and against a wall or in a doorway his side was in the wood. js/game/gelfit.js `fitGel(world, model, pos, dt, off)` runs after `animate` wherever a model walks the world (game.js, entities.js, coop.js): on a stair he
  lies along the steps, and he slides over and squeezes into whatever room there is beside him (walls, banisters, furniture). Only the drawing changes. His cubes were also 4 cm off his own middle (js/render/models.js `tempestGel`).
  tests/stairs.test.mjs measures his drawn body all the way up and down a flight. Long beasts (Hamsuke, dragons) still stand level on a stair.
- **No Bard locks; a succubus's cards say what her Sleep and Charm do (#473).** The owner: "yes, fix those succubus cards. also remove all bard locks. anyone can wear bard equipment. and any character with bard class can wear any other
  equipment. no more bard locks from anything". Gone from js/rpg/character.js: `bardRefuses`, `BARD_ONLY`, `bardMisfits`, `bardStrip`, `bardFree` (and `bardGear`, `raisesPresence` from js/data/items.js), with the question and the stripping
  at a first Bard level (ui.js `takeLevel`), the stripping of house teams' Bards (pghouse.js), the gear a race's kit lost (kits.js `startingKit`), and the item window's "Bard's gear" rows. `startingArms` offers a Bard the six plain weapons
  too; the lute stays the one picked for them. `isBard`/`bardLevels` stay (Presence, talk, auto-gear). `upgradeBard` still hands back a very old save's Bard levels once. What still applies to a Bard as to every class: item levels, weapon and
  armour training, and skills that need a certain weapon (a Dancer's fans). Don't bring any of it back.
  **Cards:** `beguiled(text, n)` in js/data/kitlang.js turns a card's Sleep and Charm into what a succubus's really do (a turn longer, "and damage does not end it / wake them"). It is applied in `abilityLines(id, s, fits, bare, hold)` and
  `abilityFacts(id, s, hold)`; `hold` comes from `holdOf(c)` (js/ui/abtext.js, RACES[race].beguile) or a unit's `beguile`. A skill only a succubus has (`raceOf: 'succubus'`, or `holds: 1` on the older ones) says so whoever reads it. The
  numbers in the data stay as they were: combat.js adds the turn. tests/beguile.test.mjs reads every card against what lands. VERSION is onw-coop-31.
- **Gojo's own build takes Infinity to 15 (#472).** The owner: "make his automatic build go to 15 in Infinity". His road (js/data/jujutsu.js) is Sorcerer 15, Human 5, Martial Artist 5, Infinity 15, Red 15, Blue 15, then as
  before (Hollow Purple, Domain Expansion, Reverse Cursed Technique, Domain Amplification). Six Eyes is off it and still open to whoever chooses it for him.
  - A Gojo from before: `infinityRoad(c)` (js/rpg/guests.js, called on loading) moves the seven levels of Six Eyes into Infinity, once, only if his classes are exactly what the first road gave and nobody chose for him (not
    after "Choose Gojo's classes yourself", not with a Six Eyes skill picked, not a player who plays as him). With you, the journal says so. `CH.dropClass` takes a whole class out with its growth and choices.
  - He now has Infinite Distance and Now You Have His Attention on Auto. One-on-one on Auto, no gear, who beat him: at 70, Sukuna 3 of 24 (12 of 12 with the old road on the same seeds), Hellsing 8 of 8, Trap Trick 8 of 8,
    Rimuru 8 of 8, Frieren 4 of 8; at 100, Sukuna 6 of 20 (8 of 10), Hellsing 10 of 10, Trap Trick 8 of 8, Rimuru 4 of 8, Frieren 0 of 8. Told to the owner; no number was changed.
  - Tests: tests/guestroads.test.mjs. Co-op VERSION onw-coop-30.
- **Infinite Distance: two rounds, a hard wait of four, and a price for dispelling it (#471).** The owner: "Infinite distance lasts 2 rounds, and then it's on cooldown for 4 rounds. Its cooldown cannot be
  manipulated ... It's a hard cooldown." / "Even with infinite distance up, it can still be dispelled, by effects that would dispel it." / "If someone does dispel it, they'll take heavy damage, and Gojo
  will heal that amount."
  - Kit word `hard` (js/data/kitlang.js): `cdRounds` + `cdAfter` + `hard`. It lasts and is waited for in rounds, the wait starts when it is over (`infAllOver`), and every place that shortens or resets a
    cooldown must leave it alone: knacks `cool`/`ready` skip `cdRounds`, arts.js "Ready again" skips `hard`. **A new effect that touches cooldowns has to skip `ab.hard`.**
  - The status keeps `over`, the round it ends in (as `eclform` does). `infTorn` no longer stops for it: Infinity goes, `infall` with it, and `infSting` hits whoever did it for `INF.sting` = 250% of his highest
    power (my number for "heavy": about a third of an equal's health) and heals him by what was done. If that kills the attacker, the attack ends there. Always On and Turns Up the Collar of It still
    keep Infinity on, and then nobody is stung. His own domain closing ends it too, and stings nobody.
  - Auto: `infWorth(t, C, u)` takes the price off for whoever would dispel it; `infComing` is what would get to him now, so he does not waste it at the start; the plan after a quick Infinite Distance is made
    as if it were not on (battleai.js), or he stopped opening his domain and lost every fight with Sukuna. With Infinity 15 at level 100 he beat Sukuna 7 of 8 (8 of 8 before this change).
  - Co-op VERSION onw-coop-29.
- **The Infinity class: 24 choices that only Infinity can do (#469).** The owner: "you didn't really give unique, like, skills or passives to the Infinity buff ... like maybe for 1 or 2 rounds, um, nothing you get
  past Infinity, like, no, that includes status effects too ... Or maybe, for 1 round, Infinity becomes at its strongest, and no damage at all can bypass her." Those two are Umbrella, Unnecessary (level 1)
  and Infinite Distance (level 15). The whole list is in README ("What its class teaches"). Everything of #467 stands: a buff, always on, dispelled before damage, never copied.
  - Ids are unchanged, so a Gojo who has chosen keeps his picks and they do the new thing. Three were renamed: `k_by_invitation_only` is Now You Have His Attention, `k_never_the_same_distance` is Once Was
    Enough, `k_two_places_one_stride` is Gives You All of It.
  - Numbers in `INF` (js/data/infinity.js) with the statuses' names and the line each puts on a card (`INF_SAY`): `infghost infdry infhang infwide inflock infall infturn` on himself, `inflent` on a friend,
    `infaway infpin infroad` on a foe. Kit words: `infsift+ infstuck+ infpress% infsave+` beside the old `infhold+ infpast% infdomain+ infothers+ infsoon+`; the effect `infspend`; `brings` on a blink.
    Those on himself work only while Infinity is on (`canUse` says "Infinity is off"). **A new debuff in `BAD` needs its opposite in `TURNED` (js/data/trick.js).**
  - Rules: js/rpg/infinity.js (`infCaught` when it stops something: hang, slide, late, MP; `infTurn` at the start of his turn; `infShuts`/`infSifts` for debuffs; `infFar`; `infLender`; `infPinOf`; `infSaves`;
    `infLocked`), hooked into combat.js. All it keeps is plain data on `u.inf` and `b.infOut`, because a co-op battle packs it.
  - Auto: `infWorthOf` says what each is worth. The automatic Gojo had Infinity only to level 8 then (to 15 since #472); he takes the first choice at each level.
    Auto never opens with a blink that is no attack (`bestPlan` passes over `utility`), so it does not use Folded Step; it is for a player.
  - Seen: `flung` in js/cine/techniques.js (what hung in the air goes off somewhere else, or back). Still nothing round him, never a dome or a barrier.
  - Measured on Auto, one-on-one, no gear, who beat Gojo: at 70, Sukuna 19 of 24 (21 of 24 before), Hellsing 10 of 10, Trap Trick 10 of 10, Frieren 10 of 10, Rimuru 8 of 8, Rudeus 0 of 8; at 100, Sukuna
    9 of 10, Hellsing 10 of 10, Trap Trick 10 of 10, Rimuru 2 of 8, Frieren 0 of 8, Rudeus 0 of 8. A Gojo with Infinity 15 and the first choices beat Sukuna 11 times out of 12 at 100. tests/infinity.test.mjs. Co-op VERSION is onw-coop-28.
- **Wonderland has new rules, and the Infinity cards no longer say what Infinity is (#470).** The owner: "forget those effects of Wonderland. These are the new effects. First off, she can cast Wonderland again 5 rounds after it's
  been used up instead of 10 rounds. Inside Wonderland, whenever someone tries to put a debuff onto Trap Trick has a 50% chance to turn that debuff into a buff instead ... All enemies are slowed while Wonderland is up. The part
  about her allies healing and gaining evasion, actually, let's remove that ... Her allies gain a card from her deck, a random card from her deck, and that card is applied to their attacks. And the card changes every turn ... to any
  skill or spell or whatever that uses their weapon ... it won't heal the enemy when they attack them. It'll heal the user." Then, of the line on each of the Infinity class's cards: "You don't need to add this part to all of the
  level ups. Like the player knows what Infinity does." (`INF_IS` is gone.)
  - Her wait: `cd: 5, cdRounds: true, cdAfter: true`. `tkDomEnd` starts it (whatever ended it), and `tkDomTurn` holds it back while the domain stands.
  - Debuffs: data/trick.js `TURNED` (each debuff's opposite), rpg/trickery.js `tkTurned(src, t, id, turns, value, odds)`. applyStatus asks before any resistance: a debuff with a 40% chance is turned 20% of the time and lands
    half as often as it would have. What puts a debuff on without applyStatus must ask `tkTurned` itself (rot, feudwound, dented, frozen when soaked, bossrules `bqForce`, the knack `wither`). New statuses `res_poison`, `res_burn`,
    `res_bleed`, `wideawake`, `elude`. **A new debuff needs its line in `TURNED`** (tests/traptrick goes through them all).
  - Friends' cards: `tkDom.cards[uid]` (plain data, packed with the battle), dealt by `tkDomDeal`, played by `tkAllyCard(u, t)` from resolveOn, counterBlow, freeStrike and the cat's door; `ctrQ.cards` keeps it to once an attack. Auto counts
    it (`tkHeldHarm`, `tkHeldGood`); the aim panel says it (`tkHeldNote`). Event `{type: 'wcard', uid, tuid, card, suit, deal}`, battleview `onHeldCard`.
  - Trap Trick at 70 beats the other guests 30 times of 32 on Auto (27 before). No other number was touched.
- **Auto knows how to deal with Infinity, and Trap Trick's automatic levels lead to Wonderland (#468).** The owner: "doesnt sukuna have the tools and kit to remove infinity?", "make sure auto/ai in
  general knows how to deal with infinity", "how come her automatic build doesnt take the wonderland route?". No number was changed, only how Auto plays (both sides) and one road.
  - The basic guess of what a does to t (`expectedHit`, js/rpg/battleai.js) did not know Infinity at all: foes thought they could hurt him, his friends feared for him, and nothing said that taking it off
    is worth a turn. Now `infWall(a, t)` is part of it, `infPlan` weighs every action aimed at him, `infWorth` is nearly the whole of what everybody would do to him in a round and a half (at 60% of that
    Sukuna won 8 of 12 fights he otherwise wins 12 of), `infPaths` draws whoever can open him near, `infWear` makes poison, burning and bleeding count for more when nobody can.
  - `lookahead` (buffs weighed by the blows after them) leaves out blows Infinity would stop. Without that Frieren made ready for Napalm for ninety rounds. `posValue` weighs a free strike as the plain
    blow it is, not as the foe's best skill, for everybody: a caster with a fighter beside them now steps away to cast.
  - Sukuna alone against Gojo on Auto, without gear: level 70 from 1 win in 10 to 22 in 24, level 100 from none to every one (his domain wins the clash about four times in five). Whether that is how the
    owner wants it is theirs to say: do not rebalance unasked.
  - Everybody alone against Gojo on Auto, without gear, with the final code (their wins): level 70 Frieren 9 of 10 (a standstill of 97 rounds before), Trap Trick 10, Hellsing 10, Rimuru 8 of 8, Rudeus 0 of 8;
    level 100 Sukuna 10, Hellsing 10, Trap Trick 8 of 8, Rimuru 5 of 8, Frieren 0 of 10, Rudeus 0 of 8 (those two have nothing that opens him).
  - Trap Trick's road is Phantom Illusionist, Mad Hatter, Wonderland Witch (`GUEST_SETS.trap_trick.road`). A step marked `'old'` is only for one who had started on another road before; tests/guestroads
    leaves it out of what a new one must come to. At level 70 she wins 27 of 32 against the other guests (17 before), at level 100 as many as before in all: more against Rudeus and Rimuru, fewer
    against Hellsing and Sukuna, whose own domains answer hers.
  - A crash fixed on the way: a skill that Taunts all round, turned back on its user in Wonderland, called itself for ever (`calledOut` leaves out the one who calls).
  - Co-op version onw-coop-26. Tests: tests/infinity.test.mjs (the last seven), tests/guestroads.test.mjs.
- **Infinity is a buff, on in every round, and buffs come off before the damage (#467).** The owner: "It is always on, no matter the round. However, It operates as a buff now. So it is able to be
  dispelled. This buff cannot be copied by skills/passives/spells. If Gojo is cloned, the clones do not have the buff. All other rules about Infinity still apply"; how long it is off: "Use the same rule
  as after his domain" (the rest of that round and all of the next); of skills and spells that remove buffs: "it shouuld happen before damage calculation"; and "gojo's infinity class, its level up
  skills/passives should now find ways to improve the buff in various ways". From before, still true (#457, #458): "you made his infinity look like a barrier or shield. No, that's not how it works", "Gojo can
  still take status effects and debuffs", "normal attacks will never get through it", and "other like high tier spells or skills" do.
  - js/data/infinity.js has every word of it and `INF_PAST`, the attacks of the true awakenings that go through (treekit.js sets `through` on them and the sentence on their cards). js/rpg/infinity.js is
    the mixin: `u.inf = { burnt, held, kept }` (the last round it is off for; Always On used; attacks stored), `infSync` from `countRound`, `infTorn(t, by)` when something takes it, `infBurn` after his own
    domain, `infKeeps`/`infStop`/`infPast`. **Anything new that harms goes through `damage()` / `push()` and is stopped by itself; debuffs land; anything new that ought to pass gets `superTier` or
    `through`. Anything new that takes a buff off somebody must go through `infTorn` for this one, and may never give it to anybody.** `forecast` gives `stopped: [min, max]` beside min 0, max 0 (rpg/threat.js).
    Nothing is drawn round him: what was coming slows down and hangs in the air (`held` in js/cine/techniques.js, `e.stop`, `stopBy`). Never a dome or a shield again.
  - A dispel, strip or theft of a skill or spell: js/rpg/knacks.js `knFirst` from combat.js `strikeRoll`, once the blow has landed; `r.again()` works the damage out anew with the same dice. `knBared` lets
    the forecast and Auto see the foe without what is certain to come off. `steel>` cases still count what was there before (`knSteeled`). Passives that strip on a trigger act after the hit, as they did.
  - The class `gb_infinity` (js/data/kits/guest_gojo.js): 24 choices, ids unchanged, each about Infinity in its own way. New words of the kit language: passives `infhold+ infpast% infdomain+
    infothers+ infsoon+`; times `stopped torn infoff`; cases `inf noinf`; effects `infsoonN infon`; `gathers` on a skill. (The choices themselves were rebuilt in #469, above.)
  - Chosen here: something that takes one buff takes Infinity first. No monster removes buffs; people with classes do. Measured on Auto, Gojo against each, 10 fights: at 100, Sukuna 9, Hellsing 0,
    Rudeus 10, Frieren 10, Rimuru 5; at 70, Sukuna 9, Hellsing 0, Rimuru 0. tests/infinity.test.mjs, tests/knacks.test.mjs. Co-op VERSION is onw-coop-25.
- **Play as a guest character (#466).** The owner: "You can now choose to play as a guest character as your starting character ... You start at level 1. Only world creators can do this on world creation.
    People who are joining the world as a new character that didnt create the world, dont get this option"; "that guest character doesn't spawn in the world as an npc anymore"; "If another player sees you
    (and youre a guest character), the introduction cutscene doesn't play"; "If you play as Sukuna, Gojo will have his own cutscene and will want to fight you soon as the cutscene is over. Same goes for if
    you play as Gojo and meet Sukuna"; "they cannot bring that guest character to another world"; guests need no mentor for anything. js/sim/asguest.js has the seven and the rules (`PLAYABLE`, `playsAs`,
    `markPlayed`, `stays`, `shapeOf`, `comesBy`). `c.guest` on the player says which one they are; their id stays 'player', so ask `whoIs(c)` / `nameOf(c)` (js/data/follows.js) whenever a rule goes by the
    guest, never `c.id`. The world's flag `guest.<id>.played` (shared by every player) keeps the NPC out: `isPlayed(S, id)`. Screen: js/ui/newcreate.js (`setGuest`, `guestBases`, `whoHTML`), first gear
    js/data/kits.js `guestKit`. The rival: `seeking(S, id)` (js/sim/jujutsu.js), `arrival(..., seek)` (js/cine/scenes/sorcerers.js), `rivalFight` and `soughtAt` (js/game/rivals.js); online the host says
    where the sought one stands (`preset.sought` on the scene's clock, js/game/cooptempest.js), so that everybody sees and hears the same scene. Chosen here: Sukuna begins at karma -100, not -500 (nobody
    good would ever travel with him), first weapons, own gear by level, suggested attributes, the rival held to your level in the first fight, +15 / +8 trust, trust 75 before he joins, the guest's house
    team sits out. The creation screen on a phone held sideways also shows the figure beside the panel now (game.js updateTitle). Tests: asguest.
- **Sukuna's four eyes (#462).** The owner sent nine pictures of his four-armed form: "I sent over reference pics for you for sukunas eyes". One smooth bump with one round
    eye became `mask(g)` in js/render/sorcererHeads.js: a layer laid over the right half of the head from up in the hair to the cheek and round to the
    temple (`EDGE` its outline, `FURROWS` its grooves, `EYES` the two eyes: middle, tilt, length, opening, where they look; `u` runs on round the side of
    the head). The other half has two narrow eyes, the lower one smaller and further out, a broken brow, and no marks on the forehead or nose; rings in
    both ears. In a clash he faces the camera (js/game/clashview.js), or his own arm of the picture hides it. Only `sukuna_heian`; his other bodies are untouched.
- **The Malevolent Shrine and Unlimited Void rebuilt after the owner's pictures (#460, #461).** Five pictures of the shrine and eleven of the void, sent without
    a word. js/render/realms.js draws both worlds (`REALMS`: sky, field, what lies round it, light, and `shot`, the camera's path as it opens); js/game/jujutsuDomain.js
    opens and closes them. The shrine's parts are painted in js/render/shrinePaint.js and packed by `node tools/bake_shrine.mjs` into assets/domains/shrine.bin.gz
    (run it again after changing the painter; parts ending in `~` are the coarse ones); js/render/malevolentShrine.js loads and stands them. It is fetched when a fight begins
    with someone in it who can open it, and without it the domain is drawn with no shrine. Skies are painted per pixel: `noise` is one look-up in a small random
    texture, and anything that goes round the sky is taken round a circle, never by the bare angle (that leaves a line where it closes). `lean` (a phone, or Fast graphics) =
    coarse parts, fewer skulls, no mirror image, simpler sky. After changing how a domain looks, take the clash pictures again: tools/bake_domains.mjs. Tests: tests/realms.test.mjs.
- **True domain clashes (#464; #459's rule, the faster one wins, is gone).** The owner: "that's not really a domain clash if one just takes over, right? ... No more of the who's
    faster. The prompt will still happen. And then anyone who has a domain can join in ... it's gonna be your health bar, but as a second bar, used as like a domain clash health bar. So
    whoever's health reaches zero, they're out of that clash." Rules js/rpg/clash.js: `clashFight(L, rng)` works the whole of it out at once (bars, beats, winner) from the battle's own dice;
    the `clash` event carries every beat (`who`, `beats: [{hp, hit, surge}]`, `win`, `stood`) and js/game/clashview.js plays them. `b.clash` (who is in, who is still to be asked) is plain data;
    the order is `{op:'clash', uid, by:[uids]}` ([] = stay out, null = judged for them). `clashOdds` plays it 160 times with dice of its own, seeded by the state, so that every game of a shared
    fight thinks the same. Words js/data/domains.js, pictures tools/bake_domains.mjs -> assets/domains (take them again when scenery changes).
    Chosen here, not by the owner: a clash bar starts at the HP one has then; a strike is as hard as the caster's highest power, with luck; the opener's friends may join once a foe has; friends do
    not strike each other; whose domain stands already is in it at no cost; joining costs no turn (Auto going in only from a 40% chance is gone: #484). Tests: tests/clash. `onw-coop-23`.
- **Malevolent Shrine is the name (#465).** The owner: "Sukuna's domain is called Unsealed Shrine, which is kind of weird. It should be called Malevolent Shrine." Display names must be unique, so the
    stronger skill of the two is "Malevolent Shrine: No Barrier" (Gojo's: "Unlimited Void: No Barrier") and everything that names the domain itself asks `domainName(ab)` in js/rpg/clash.js. Ids
    never change: a kit line may keep its old one, `k_old_id=New Name|...` (`readSkill` in js/data/kitlang.js).
- **Sukuna's challenge, every day (#463).** The owner: "He doesn't like being a follower ... If you lose, he leaves your team"; "There should be no not today option"; "he should want to fight you every
    day. Once a day." js/game/rivals.js (`duelDue`, `challenge`, `duel`, `walkOut`), and `rivalErr` in js/sim/jujutsu.js, which keeps him away until the next day (`S.player.jj.leftDay`). Chosen here: 5 trust
    for a win (it was 10, every 3 to 5 days), you start fresh and are put back as you were, he takes what he wears, and Gojo can still take the fight for you.
- **Gojo and Sukuna come as a pair, as rivals, and never stop talking (#455).** The owner: "They're going to come as a pair ... their cutscene will be them
  fighting each other, like a dimension will open up", "if you have one of them on your team, the other one won't join unless the trust is very high",
  "every now and then they're gonna want to fight each other, and then every now and then Sukuna is gonna want to fight you because he is not a follower",
  and "make sure that they have a bunch of banter between each other". The idea of the two forming their own team was withdrawn by the owner: do not build it.
  Scene js/cine/scenes/sorcerers.js; numbers and state js/sim/jujutsu.js (RIVAL_TRUST 75, PEACE_TRUST 90, SATED_TRUST 100; `S.player.jj`,
  `S.player.metSorcerers`) and js/game/rivals.js (`rivalTick`, `sukunaFor`: he holds himself to `ABOVE` = 6 levels over you). Banter: js/data/banter.js
  (`G: ... | S: ...`, `!` sharp, `~` easy), spoken by js/game/battletalk.js in a fight and js/game/banter.js on the road.
  **Where a scene stands** is chosen by `gateWay` (js/cine/scenes/hunter.js): level ground, clear views, clear of coaches (`cartsNear`: they are not
  blocks); online the first to see it sends the place along (`spot`), so everybody has the same one. tests/pair.test.mjs, tests/banter.test.mjs.
- **Every true awakening's last test is a fight with the mentor; a shot lands when you tap (#456).** The owner: "all of these target practice
  minigames for the true awakenings are too ... hard", "It's a hit scan. Boom. The moment I click on the target, boom", and "All true awakening last
  tests are not ... stupid ... like this. It's a one-on-one with the ... mentor."
  - `testOf(id, 2)` (sim/mentors.js) is always 'duel': all 111, story people and guests included. There is no `last:` in data/mentors.js any more, and
    the Poltergeist's stairs (#398) are gone, code and props. Every mentor's `wake.test` lines speak of fighting them: keep new ones so.
  - `MARKS` (game/mentortalk.js) says what passes, by tier: a win, `hurt` of their health, or `rounds`; `lvl` is how far below you they stand. The
    last test is 50%, 8 rounds, two levels below, never under 25. Measured with plain gear on Auto: 91-96% pass at levels 25, 35 and 60.
  - `faceOff` puts the mentor a few paces off, in sight, on the far side from the camera. `roofOver` lifts the roof off a mentor's own ground for
    the fight (a `battleCut` with `open: true`: the camera and the leaves behave as out of doors).
  - "Hit the marks" (sim/trials.js `Marks`, ui/trials/field.js) has no flying shot: `shoot(x, y, slack)` hits or misses in the same call. Bigger and
    slower targets, more time, lower scores. **Never give a shooting test bullet travel again.**
- **Gojo, Sukuna and the Ten Shadows after the owner's pictures; Mahoraga's rules (#454).** The owner, of #452, with fourteen
  reference pictures: "the faces look better, but honestly, I think you messed up on the hair … I need you to lock in". And
  of Mahoraga: "Shouldn't be a choice to add Maharaga … Maharaga stays on the field until Maharaga is dead", "10% less up
  until 60%", "You don't get MP back, you get HP back. And it hurts you 10% less, up to 5 times", and the wheel behind Sukuna.
  - **The references win over older habits:** Gojo in his blindfold has no lock over the band, Sukuna has no fringe, and
    Sukuna's eyes are dark except in his Heian form. js/render/locks.js grows hair as locks in half-size blocks out of a
    point inside the skull (`HEART`), over a cap that leaves no scalp; the skull under it is hair-coloured too.
    sorcererHeads.js has the five heads, sorcererClothes.js the five outfits, shikigami.js Mahoraga, Agito and the wheel
    (`halo`, on `R.wheel`: an eighth of a turn for each blow). `sukunaModel` and `hasWheel` (js/game/entities.js) decide who
    wears it: Sukuna, once he has a level of ga_mahoraga.
  - **The other eight shadows** have bodies (js/render/tenshadows.js: four-legged ones in beasts.js, the rest in
    called_models.js) and come up when their skill is used (js/game/shadowcalls.js, from `Spectacle.magic`). Drawing only:
    no rule knows of it, so online games agree. Divine Dogs and Bottomless Well call creatures of their own now, `jj_dog`,
    `jj_dog_black` and `jj_toad` (js/data/called.js), with the wolf's and the hawk's numbers; `pair` on a monster names who
    comes every other time (js/rpg/combat.js doSummon).
  - **Rules:** `GIVEN` (js/data/kits/guest_sukuna.js) is what a class teaches outright beside its three; `stays: true` on a
    monster means no turn limit, no banishing, and its side has not lost while it stands (`checkEnd`, `warEnd`);
    `art.adaptMost` is its own ceiling. A save that had him as a pick keeps him and may pick again (`sorcererSkills`).
    Seen on screen: he fights on alone after Sukuna, and wins or loses the battle. Online version `onw-coop-19`.
- **Affixes count double on muskets and rifles too (#453).** The owner, of the exception made in #446: "make sure they count
  double on rifle and musket as well". `affixTimes` (js/data/twohands.js) is now 2 for every two-handed weapon. A musket or a
  rifle already combined gains it at once, since a combined piece is worked out from its id. Online version `onw-coop-18`.
- **Audit of Astra's Gojo and Sukuna (#452).** The owner's "Astra pushed Gojo and Sukuna from JJK to main. You know the
  drill. Do audits on them. Make sure everything works and looks good." Astra's design stands: the twenty classes, their
  ids, what opens what, two personal true awakenings, the two domains, the two super-tier pairs. What changed:
  - **Skills.** All twenty classes shared sixteen filler skills under different names. Each has a kit of its own now
    (js/data/kits/guest_gojo.js, guest_sukuna.js, in the kit language), and a description that says what it does.
    `sorcererSkills` (js/rpg/guests.js) turns a filler id in a save into what stands in the same place of the same three.
    Checked one-on-one at 100 against the other guests: neither is weaker than he was.
  - **An engine fault found on the way:** a heal that promised more in some case never gave it (Hellsing's Up Off the
    Slab and Drinks the Bad Night too). `knHealMult`, js/rpg/knacks.js.
  - **Looks** (js/render/jujutsu.js): faces, hair and cloak redrawn; Mahoraga and Agito are bodies of their own, and
    Mahoraga adapts (`art.adapt`, js/data/monsters.js) with a wheel that turns. Lapse, reversal, hollow, void and curse are
    elements of their own (js/data/spellooks.js), `slash` a form of its own (js/game/spectacle.js).
  - **Domains.** `BattleView.openWorld` plays the opening before the blow of the skill that opened it. The close look
    finds a side nobody stands on (`openSide`), and leaves out whoever is still in the way until the curtain falls
    (`Expansion.aside`). The three rounds are counted to the caster's turn (`jjTurn`).
  - **The world.** Greetings, topics, battle and practice lines, joining a guild or lair, Mind Control, online locks and
    snapshots, creation boxes for online worlds, and coming into saves and online worlds made before them
    (`sorcerersOnline`, js/sim/jujutsu.js; `noSorcerer` and `guest.<id>.out` hold a no).
  - The battle rules changed, so the online version is `onw-coop-17`. tests/jujutsu.test.mjs.
- **Three Legendary shields and a World shield (#448).** The last part of the owner's "yes, build all three plus the new
  shields" (#446, #447): the best shield was a Rare one, so a hand given to it lost 99 fights in 100. js/data/shieldlegends.js
  holds the four (The Innkeeper's Table, Keep Off the Roses, A Piece of the Hill, Hearthwall), their power, shops, drops, the
  guardian and his site (js/data/legends.js takes them in); models js/render/legend_shields.js, drawn by signature.js, folk.js
  and models.js on every body. **Grandfather Underhouse** (414, 594) is a tortoise with a house on him, js/render/beasts.js
  `house_tortoise`, rule `into_the_shell` (js/rpg/shieldrules.js), game `hear_him_out`. Hearthwall wards against slash, pierce and
  blunt only: a cut to all damage made any mage with a one-handed focus and this shield beat every staff. Measured at level 95, +3,
  affixes V: with Skyrender 28 of 32 against two World swords, 17 of 32 against the strongest pair; two-handers against it 42%.
  His fight is about as long as the other guardians' (5 to 12 rounds on Auto): his shell is worth more than HP, so he has
  less of it. Gear with `resist` now keeps the better of its own and the body's (js/rpg/character.js `derived`): it used to
  overwrite a Ghost's. The item card names thorns, shelter, holding out and steadiness in words. tests/shieldlegends.test.mjs.
- **The map and the minimap came back (#451).** The owner: "wheres the map? and wheres the minimap?" (the map page said
  "n.work.split is not a function"). Hellsing keeps the case he is on in `n.work` (an object, js/sim/hellsing.js); for everyone
  else that field is where they work ('building:key'). While he was out on a case, everything that read it as a place broke:
  the minimap everywhere, and the map page in a town. Read it only through `workOf(n)` (js/sim/npcs.js). Test: hunter.
- **Skill cards in plain sentences, and Taunts that work (#450).** The owner, of the Seer's Nobody You Love ("You and every
  friend within 4 cells get you take the blows meant for them for 1 turn"): "This is worded weirdly. It's not explained very
  clearly. Please fix it." The words are made in js/data/kitlang.js (`skillLines`, `doing`, `GUARDED`, `GUARDS`, `called`) and
  js/data/knacks.js (`knackText`, `joined`), so every card made there changed: what is something you do or are has a verb of its own
  ("take half damage", "are Hidden", "cannot be charmed, frightened or put to sleep"); a guard says who is hit and when; an
  area is "a foe up to 5 cells away and every other foe within 2 cells of it"; a line says that it hits friends too; two
  things for the same people are one sentence; summons have an article and a right plural. **Rules that were found to do
  nothing or the wrong thing, and were put right:** a Taunt that a skill puts about its own user (54 skills) used to land on the
  user; now every foe within `CALL_OUT` (3) cells must attack them (js/rpg/combat.js `applyStatus`, `calledOut`; the AI weighs
  it). Three skills guarded only their own user (Lid as a Shield, Has Been Worse, It Was Empty): now a barrier, and half damage
  for a turn when health runs low. The cat's Fur up Like a Brush frightened its own friends: now the nearest foe. A 0% Slow
  is gone. tests/knacks.test.mjs reads every card for a rule's own word and every kit for a thing that does nothing.
- **Second Sight copies a buff twice a round (#449).** The owner, of the Seer's passive: it should be twice a round, not twice
  a battle. The knack language (js/data/knacks.js) says it with an r after the number: `foebuff/2r>copy`. `K.round` starts the
  count again when the battle's round changes, and lets both come within one turn of the bearer's. Only passives may use it.
  The Slime's Copy the Trick (js/data/kit_races.js) still counts the whole battle.
- **Two-handed weapons are worth the slot they take (#446), and each kind has a perk (#447).** The owner: "Two-handed
  weapons take up 2 slots ... How can we make wearing a two-handed weapon worth it?" and "yes, build all three". Before,
  they beat a pair of World weapons 4 times in 320. js/data/twohands.js holds every number: `affixTimes` (affixes and
  resonances count twice; on a musket and a rifle too since #453), `bothArms` (a two-handed melee weapon's attribute and class bonus
  counts twice; not a staff's), `HEFT` (greatsword sweep, greataxe finisher, warhammer dents that help everybody, halberd
  ward, spear reach and run-through, scythe harvest, war fans' second fan, longbow full draw, shortbow quick string, staff
  channelling). Rules in js/rpg/twohands.js, mixed into Battle: `heftMul` (attackCalc), `heftAfter` (resolveOn), `wardens`
  and `wardStrike` (walkOn, pathThreats), `heftFall` (kill), `heftShot` (actNow). The AI and auto-equip count them. Level 95
  fighters, +3 World weapons, five affixes at V: against Kingsfall and Skyrender 85%, against Skyrender and The Last Thread
  (the strongest pair) 42%, against Kingsfall and a shield 99%. Dual wielding is untouched. tests/twohands.test.mjs.
- **Clementine's head redrawn from the owner's pictures (#445).** The owner sent references: "Its not just the smile thats
  off, but also the hairstyle." js/render/erantel.js `felineHead` (hers alone; `portrait` is the other four's): a rounded
  chin-length bob, full at the jaw, in 15 broad locks that each end in a point, the fringe coming down to a point between
  the eyes, a pointed chin. `felineFace` is a second mesh in blocks HALF the size, a hair's breadth proud of the skin: eyes
  half shut and slanting, and one long crescent of clenched teeth with a thin line. At whole blocks a mouth line is too
  thick and any toothy grin turns into a clown's; draw fine features this way. Judge a face at the character page's size,
  not only close up. It replaces the grins of #443 and #444.
- **Portraits lit from below (#444).** js/render/faces.js: a dark ground light made every downward edge near black, specks in
  fair hair and stripes like stubble along a jaw tipped up.
- **Clementine's smile (#443).** The owner, of her portrait: "what's the white thing in her lips or mouth? it makes her look
  like she's lost some teeth lol". It was one white voxel meant as a tooth showing in a crooked grin. Now a closed crooked
  smirk (js/render/erantel.js portrait). For any face this size: no single white block in a mouth. Also from the same
  picture: "While you were away" came up twice with a menu open, once from the journal and once from the summary; the
  journal keeps it, still marked important, and only the summary shows it (coopaway.js `note`).
- **Hellsing in online worlds made before him (#442).** The owner: "Does Hellsing appear in already made worlds? Like Aisha for
  instance?" Solo saves had him on loading (game.js loadState), but a shared world did not: at that moment nobody hosts it yet,
  so the line that puts him in was skipped every time. Now `hellsingOnline` (js/sim/hellsing.js) puts him in as the founder
  opens it (coop.js openHost) or turns it back to a dawn before him (coopvote.js). A founder who cleared his box said no, and
  the world carries that as the shared flag `guest.hellsing.out`; ticking "Add Hellsing" in Settings takes it off. Only the
  founder's opening does it, never another member's, and not the offline copy. Rudeus has the same old gap for worlds made
  before HIM (his Settings box works); he is left as he was, since such a world may have left him out without a shared flag.
- **Every weapon sends out its own shot (#441).** The owner: "Check the projectiles for weapons that have range on them. I
  think my character's Scepter shot an arrow which makes no sense to be the projectile for a scepter." It was not only the
  scepter: `battleview.loose` fell back on an arrow for everything but guns, stars, flasks and harps, and the cinema's fights
  shot nothing else, gunners included. js/render/shots.js now says what leaves each weapon: `shotOf(m, u, id, ab)` → what kind,
  in the colour of the damage it does; `take` the pose, `mouth` where it leaves from, `fire` the flight. Bow an arrow, gun its
  ball, star/kunai itself, flask its brew; scepter a bolt of light; staff a ball of its magic; wand a dart (lightning: a bolt);
  orb three motes; grimoire pages; strings and pipes notes; drums rings in the air; fans, swords and claws a cut that flies on;
  axe, javelin, spear, dagger, hammer THEMSELVES, overarm, and back in the hand 0.3 s after they strike (`userData.flung` puts
  them back whatever ends the flight; hidden by layers too, since Momon's and the Swords' blades are shown again every frame).
  Skills with a missile of their own are in `OWN` (stones, icicles, bones, bugs, the smith's bad sword), those that throw what is
  held match `THROWN`. Rain skills rain what was sent up. Pure looks: no rule changed. A new ranged weapon needs a line in
  `HELD`; tests/missiles.test.mjs fails for one that would shoot arrows without being a bow, monsters included.
- **Casting with what is in hand (#440).** The owner: "it doesn't seem to line up with ... the weapon that's in their hand",
  "you think a person with a gun in their hand wants to just aim directly in the sky?", "sparkle effects or whatever on the
  fucking sword", "for a gun ... something close to the barrel". So a spell or a skill is called on THROUGH the weapon.
  - Poses: `js/render/models.js` `chantPose(kind, act, p, wpn, free)`, kinds from `chantOf`: gun, pistol, blade, head (axe,
    mace, whip), two, axe2, pole (spear, staff), wand, pair (twin blades, twin pistols, fans), bow, play (instruments), bare.
    `playAction(m, 'cast', dur, { to: 'at' | 'self', rel, hold })`: at somebody (levelled, cut, thrust, drawn) or on oneself
    (point or muzzle down at the ground); `rel` = the second at which it is let go (`chantP`); `hold` = only gathered in this
    act. `raise`, `cheer` and `wave` with no `to` have no magic in them; a gun is held across the body then. **No act may
    point a gun at the sky** (tests/chant). `chantKind(m)` is null for beasts and Trap Trick, who keep their own ways.
  - The light: `js/render/kindle.js` `kindle(F, m, E, { sec, rank, el, seed, kind, to, plain })` -> `{ tip(i), loose(dir,
    quiet) }`. It climbs the weapon's own shape (`shells`: an additive copy of its meshes, removed after), throws sparks in
    the manner of its element (`WAY`), draws a circle at a muzzle, a wand's or staff's head and an arrow, and puts an arrow of
    light on a bowstring; `loose` = the trail of the swing, the blast and smoke at the muzzle, or the ground struck.
  - Battle: `battleview.castAct` / `castTime` set both off; `spectacle.magic` lets the spell out at `K.tip()`; `gather` lights
    it and `this.kin` carries it over to the act that lets it go. Simple effects get the plain one (`light1`). Scenes: the
    cinema's `cast` step (js/cine/player.js). Hellsing opens Purgatory by firing into the ground. Drinking is its own act now.
- **Astra's way into Purgatory and the basalt field, audited (#439).** Astra's choreography and battlefield are kept: the
  portal opens, breaks wider and the whole field goes into it. Put right in `js/render/purgatoryPull.js`: the pieces are the
  terrain's own faces in their own paint (`PAINT`, exported by renderer.js) instead of plain cubes, the far land, the sky and the
  clouds go too, colours no longer jump as it starts, nothing stands between the eye and the portal (`clearest`), and it
  works with no sky above (the Tomb, dwarven roads) and among walls. Bystanders and the arena's crowd leave with the ground
  (`lookers`, `stands` in js/game/purgatory.js). Nobody's speech bubbles lie over it (`v.hush`). Skipping, cinematics off
  and an error on the way all end in Purgatory. `stoneField` is baked once and kept. Pictures were taken in the field,
  forest, E-Rantel, Tomb, arena, capital, dwarven road and on a phone; light, fog and terrain are as before afterwards.
- **Hellsing's Purgatory and Eclipse Form (#438).** The owner: "they can hit friend or foe, but um if there is a foe nearby,
  they're gonna hit the foe first", and "It should last 5 rounds" of both, and "He should hit 50% harder, not 35".
  What crawls out of Purgatory (and a Wretch that gets up from the fallen) only turns on whoever is nearest on a turn when it can
  strike no foe (`hsInReach`, js/rpg/revenant.js: from some cell it can walk to, with a blow of its own). Purgatory stands 5
  rounds (it was 4). Eclipse Form is counted in rounds of the battle (`over` on its status, which the turn's end leaves
  alone: js/rpg/combat.js endTurn), 5 of them, where it was 4 of his own turns, and makes every blow do ×1.5 (it was +35% added
  to the other bonuses). "If he dies in his eclipse form ... any skill or passive that brings him back to life is negated. Also,
  he cannot be revived": `holdsOn`, `endLife` and an Intercession let him fall, and `fallenAt` never finds him (`lost`), for that
  battle. "If he dies while Purgatory World is up [not in Eclipse Form], he gets revived at 50% HP, and Purgatory ends
  immediately": every time he brings it (it was 25%, once a battle). All the numbers are in
  `PURGATORY` and `ECLIPSE` (js/data/hellsing.js), and every text reads them from there.
- **Attribute points for the levels Rudeus and Hellsing come with (#437).** They join at 48 and 70, and `c.paid` began
  there, so 12 and 17 attribute points were never paid. The owner, asked whether to give them: "Yes". `payOwed`
  (js/rpg/character.js, called by `payAttrPoints`) gives what their levels earn less what they already have, spent or
  waiting, once (`c.owed`): on joining (`recruit`, `guestJoin`) and on loading, with a line in the journal, so those
  already in a save get them too, whatever level they have reached. They wait to be spent. House teams' Rudeus and
  Hellsing (`guestChar`, js/game/pghouse.js) spend theirs on their main attribute like everyone else there. Every other
  recruit already had all of theirs. Also: game plans for the three Dhampir awakenings (js/data/goals.js), which
  tests/goals had missed since #429. Tests in tests/hellsing.
- **Hellsing's pendant and his Judgment Round (#436).** Found while testing his builds ("what's the best build for
  hellsing?"). The Pendant of the Last Dawn was worn under `equip.acc`, which is no slot: it kept the Thirst off him, but
  its magic defence and regeneration never counted and it could not be seen or taken off. It is in `acc1` now, and older
  saves are mended on loading (`pendantOn`, js/sim/hellsing.js; back in the pack if both trinket slots are taken). The
  pistols' Judgment Round lowered Defense by no number at all, and every blow on that foe afterwards came to NaN: it is
  25% now, and `applyStatus` never lets a share of a defence go by without a number (`SHARES`, js/rpg/combat.js).
- **Hellsing after ChatGPT Astra's touches: the audit (#435).** The owner: "I let Astra do some touches on Helsing's model. So I want you to do the
  same audit that you've always done for Astra's model redesigns on Helsing." Kept: the shorter chin, the closed collar, no hat or
  glasses in Eclipse Form, fire off his shoulders. Mended in js/render/hellsing.js: the flat box his head was without the hat (`crest`
  is now the top of the same hair, `tresses`, with its fringe, and locks blown back off it); eyes that read as a mask; flames that
  were black from behind, with bits hanging in the air by them (`tongue`: the same from both sides, and they flicker, render/
  eclipse.js); white hair coming out through the back of the collar; the glasses' lenses round. His picture (the owner's reference)
  has the collar open and the hat on in Eclipse Form; the owner looked at both side by side and settled it: the closed collar and the
  bare head stay ("they look fine").
- **First meeting with Hellsing: out of a portal from Purgatory (#434).** The owner: "When the player first meets Hellsing, the cutscene
  should be Helling stepping out of a portal from Purgatory and a monster tries to escape Purgatory, but he shoots that monster back
  into the portal and then the portal disappears." js/render/hellgate.js is the gate (model `prop_hellgate`; the picture through it is
  one ray-marched shader, `gateHalf` is the same edge in JS and GLSL; `throughGate` clips whoever is half way in and adds a dark twin
  seen only through the hole, `leaveGate` gives the materials back). New scene step `gate` (js/cine/format.js, player.js). The scene and
  `gateWay` (where it can be played: room for the gate and clear sight for the cameras, up to 4 m from him) in js/cine/scenes/hunter.js.
  `e.unseen` hides him everywhere until then. Same length wherever it is played: co-op relies on that. Also mended: a guest working in
  Feo Jera stood on the mountain over the cavern (entities.js npcTarget), and the demo duel in demo.js could only end one way.
- **Late quests fail (#433).** The owner: "They should fail. You lose favor with the tomb when you fail their errands." All the rules and
  numbers in js/sim/dues.js; `Game.checkDeadlines` runs hourly; `S.dues` marks a save whose old quests had their days given back.
- **Seven class names (#432).** Nightshade Physician, Brimstone Duelist, Infernal Bombardier, Reaper of Endless Dusk, Riftcaller, Stygian
  Oarsman, Grim Confessor (ids unchanged). **Rule: no two names within one class may share a word.**
- **Three Legends and a World weapon for each of the six new kinds of gun (#429, #272).** The owner's rule: "3 legendary weapons for
  every type of weapon, and 1 world weapon of every type of weapon", the World ones "hidden behind bosses", level 90. Records,
  powers, guardians, sites, shelves and drops in js/data/gunlegends.js (joined onto data/legends.js, bosses.js and abilities.js only
  while OVERHAUL is on: the kinds do not exist under the old rules); models at half a voxel in js/render/legend_guns.js; the six
  rules in js/rpg/gunrules.js (state on `B.bqd`, helpers `bq*` in bossrules.js); the six games at the end of js/game/guardtalk.js;
  what stands at their sites in js/game/siteprops.js (looked at only, put away in a fight, which draws its own). New for models:
  `horns: 'antlers'` (folk.js), `worn: [['windkey']]` (worn.js), `rig.roll` for a thing that rolls when it is pushed
  (battleview.js `rollAnim`). README's "Guns" lists them all. Tests: tests/gunlegends.test.mjs, bosses.
- **Hellsing the Revenant, out in the world (#429, the last part).** The owner: "Hellsing should exist as an independent roaming guest
  character with his own objectives, relationships, inventory, equipment, progression, reputation and autonomous behavior... His
  presence must not automatically overwrite established Overlord canon events." He is this game's own invention, as are his classes,
  gear and Purgatory. js/sim/hellsing.js is his life by the hour (cases, travel, deaths, `ties` with the story's people, all on
  `S.npcs.hellsing`); js/game/hunter.js is what is between him and you (`S.player.hs`, each player's own: the Tally, a day's job,
  races, tips, enmity); js/data/hunter.js the cases, meetings, chapters and lines; js/data/convos_hunter.js the longer talk, his and
  about him; js/cine/scenes/hunter.js the first meeting. `stepOut` brings him in front of you for a confrontation and `slipOff`
  (also at the next quiet tick, so a save made in the middle is fine) puts him back. He never touches the story unless you send him
  somewhere (`tip`). Ainz and Shalltear are met only in the simulation and in talk, never in a scene.
  Quest deadlines were never looked at by the running game; `hourly()` now does so for his races and the Tomb's missions only. Other
  quests still never run out (their due date is only shown): the owner has been asked. HOUSE_VER 13 adds his party to the ladder. An item
  with `gift: true` is one person's to give and is never a contract's pay. `openSide` (js/game/domain.js) turns a close-up so that nobody
  stands between the camera and whoever it is about. Tests: hunter, hellsing, guest_toggle, guestroads.
- **Hellsing's classes, arts, Purgatory, body and gear (#429).** js/data/hellsing.js (numbers), js/data/kits/guest_hellsing.js and guests.js (his classes and
  kits; docs/CLASS_PLAN.md has the diagram), js/rpg/revenant.js (the battle rules, mixed into Battle), js/game/purgatory.js (a second
  `WonderDomain`), js/render/hellsing.js and hellsing_arms.js, js/render/eclipse.js. `R.low` on his rig: he carries a long gun low, clear of
  the brim. The race Dhampir is not in RACE_ORDER: nobody else can be one yet (offered to the owner).
- **More treasure chests, in every land (#431).** The owner: "sprinkle more treasure chests around the world, even in other nations
  and areas." js/data/landchests.js: `WILD_MORE` (borderlands, joined onto WORLD_CHESTS) and `LAND_CHESTS` (x, y, z on each land's own
  map; `landOf(gen)` names the land, roads as 'road_<where>'). World's constructor puts them in the plan's `interact` and `setChests`
  sets the block as a chunk is made, so a city's generator need not know of them. tests/land_chests.test.mjs walks to every one: if a
  city's plan changes and it fails, move the chest. None in the Tomb, Feo Berkana (you are a guest there) or your own land.
- **Six new kinds of gun (#429, first part).** The owner: "There should be many more new gun types in the game too, because Delta's
  signature gun in the anime/light novel definitely isn't a pistol nor is it a musket." Data, named guns, shelves, recipes and finds
  in js/data/guns.js; shapes in js/render/guns.js; the rules are `gunOf`/`burstOf`/`gunAfter` in js/rpg/combat.js. The README's
  "Guns" table says what each does. A skill that needs `gun` takes any of them (`suits`). CZ Delta's row has `gun: 'assault_rifle'`.
  Tests: tests/guns.test.mjs. Their Legends and World weapons: the entry at the top of this list.
- **Foresight's redrawn figures, checked and mended (#430).** The owner: "Chatgpt Astra finished up making new redesigns for the
  Foresight group so do the same audit for them as youve done with all the other redesigns Astra has done." js/render/foresight.js:
  `rightHanded(R)` last (they fought left-handed, the bow in the wrong hand); Arche's staff through `holdPole` (it hung in the air
  beside the hand); Roberdyck's robe through `inSkirt` (legs came through it walking and sitting); the hair redone with `crop` and
  the shared `combed`/`brow`: full, a real fringe, nothing bare at the temples (it was a cap set back from a bare face), eyes with
  pupils, brows apart from the lash line; Imina's tails thicker. `R.trail` (js/render/models.js sitTrail/trailOf): a long cloak hung
  from the shoulders lies along the floor behind someone sitting instead of going through it (Arche, Ninya; set it for any new
  one). Found with it: a house team's own copies carry `hc_` ids, so the Swords of Darkness came to the ladder as strangers;
  modelForChar knows them now. Tests: grips (CAST, the cloak), foresightModels.
- **See-through previews of other lands where you set out for them (#428).** Owner: "make the trap trick nation country more
  noticeable ... there needs to be like a hologram of the city, like a floating preview semi transparent hologram of the city where
  the sign post is. this also goes for all other nations and areas that are non-borderland." js/data/previews.js says where each
  stands (`PREVIEWS`: map as `Game.mapKey()`, x, z, size, up, tint, `bare` = no stone of its own), what it says now
  (`previewWords`) and the marks on the map (`waysOut`). tools/bake_views.mjs makes the models from the game's own city maps and
  Trap Trick's baked places into assets/views/*.bin.gz (5-40 KB each): **run it again when a city's plan changes**, and add a line to
  its `VIEWS` and to `PREVIEWS` for a new land (tests/previews.test.mjs asks for one for every id in `REGIONS`). Drawn by
  js/render/previews.js: one depth-only pass, then the colours half see-through over it, so only near faces show; it leans toward the
  camera; `halfView` for Fast. js/game/viewstones.js picks the ones near you once a second, hides them in fights, cutscenes and the
  Tomb, and is what using a `VIEW_STONE` block (id 111) does. Not for the Tomb, Feo Berkana or the Wonder Garden, on purpose.
- **More kinds of horses, that come with you to every land, and names of your own (#427).** Owner: "add a variety of more
  horses to the game and allow horses to come along into other nations and other non-borderlands areas in the game. Allow the
  player to be able to rename their horse when purchased." js/rpg/horses.js has fifteen kinds, each with a `variant` (its figure,
  render/beasts.js) and most with a `trait` that is a field the code reads (fodder, deep, carry, quiet, unseen, wound, lameDays,
  keeps, road, town, mends, beasts). Variants 0-3 are the old ones, and only those are drawn from a seed (`HORSE_SEEDED`), so
  teams and strangers' horses are as they were. `STABLES`/`stockAt(region, flags)` say what is sold where; `Game.cityStable()`
  finds open ground by the coach yard for the ones tethered abroad. **Every way onto another map** calls `horseLeaves()` on the
  old map and `horseLands(came)` on the new; `horse.wait` has `m`, the map it stands on (`Game.mapKey()`; none = the borderlands).
  A new kind of map needs both calls. Tied behind the coach or a wagon: `wait.tow`. In co-op others see it on the same map only
  (`hw.m`). Pace on the long road: `HR.roadPace`.
- **Super-tier magic has a casting time, and enough damage breaks it (#426).** Owner: "yes, add the casting time and let
  damage interrupt it, but it has to be a certain about of damage, like a threshold to be met before interupting it". New
  js/rpg/supercast.js (`SuperCast`, mixed into Battle): `u.casting = { id, tx, tz, tuid, need, took, began }`; begun in actNow
  (`beginSuper`, an `act` event with `gather: true`), counted in `damage` (`superHurt`), gone off in startTurn (`superTick`), and
  the turn is still theirs. The threshold is `SUPER_BREAK` = 40% of full HP (data/canon_magic.js), the same for players. At 25%
  a level-100 party on Auto broke it every time; at 40% Ainz alone was broken in 6 of 9 fights, in his ladder team his first
  cast went off in 3 of 14 and his team won 9 of 14. `u.hurry` (the hourglass: his art and the item, which may now be used
  before a first cast) = the next one at once. The five-round wait counts from going off or breaking. AI: `superBreakWorth` (a
  blow at a caster), `superOdds` (whether to begin). View: battleview `.ucast` bar, `superBeginAct`, `castbreak`; spectacle
  `castDome`/`castBroken`. A battle speaks and films it when it goes off, not when it is begun. Also mended: `next()` went on
  for up to 200 rounds when a fight ended at the start of a turn. tests/supercast.test.mjs.
- **Ainz can't cast Fallen Down turn after turn (#425).** Owner: "I dont like how ainz can spam fallen down every single
  turn. is he able to do that in the anime/light novel?" He could not cast it more than twice, but the hourglass made it
  ready at once, so it came in rounds 1 and 2 of fights that last three or four. rpg/tombarts.js `SUPER_REST` (5 rounds from
  one super-tier spell to the next, any of them, for a monster; `taSuperWait`, `u.superAt`), asked in combat.js canUse; the AI
  keeps the hourglass until the wait is over; the foe card shows the rounds left. The players' own super-tier magic and
  hourglass item are as they were. Test: tests/tomb_full.test.mjs.
- **Practice fights (#424).** Owner: "I should be able to practice with my NPCs in their interaction options. Practice
  doesn't leave the loser injured; its not a real bout. I should be able to do this with party members as well. And after
  clicking on practice, there should be a choice of who exactly is included in the practice fight. it doesnt have to be
  me, the player." js/game/practice.js (`practiceOption` puts it in every talk of theirs through dialogue.js `practised`;
  `around` = who can take part; `sidesOf` = fresh copies as units; `startPractice` = `spectateBout` with `play` and
  `practice`), js/ui/practicepick.js (the chooser, `ui.openPractice(id)`), js/data/practicelines.js (a line that takes you
  for the opponent starts with "@"). battleview.js: Stop, and Skip from round 1, when `meta.spectate.practice`. Nothing is
  written back, and no trust is won. tests/practice.test.mjs.
- **Your own people know you own the land and made them (#423).** Owner: "in my own land, the npcs there don't really
  recognize me as the owner of the land ... Im the one who bought the land and built everything, so they should know that.
  NPCs I created should know that I am their creator." js/sim/mine.js `bondOf(S, n)` reads it off the player's own save
  (tenant, made and how, guild, lair and rank, joined, spouse; `by`/`owner` name a dead predecessor for an heir). A line in
  data/lines.js with `own` is said only by such people, and they say no others but `r: 'tenant'` (sim/talk.js `applies`).
  js/data/ownlines.js holds the lines. `Game.monsterReaction` is calm for them. tests/ownfolk.test.mjs sweeps every line.
- **Gear in your own chests can be used from the menus (#422).** Owner: "They can still use that equipment from their
  menus. So it no longer has to be in their inventory. It can still be from the chest ... That goes for the characters,
  that goes for auto equips, that goes for guild layer, auto equips". js/rpg/homegear.js: `stores(S, plan)` says which
  chests are yours (house, guild house and undercroft, land, land's store, lair's chests and hoard, `S.houseChest`),
  `gear` lists the pieces with `where`, `take` brings one into the pack to be put on. Game: `homeGear()`, `gearPool()`,
  `takeHome(id, one)`, `borderPlan()` (the borderlands' plan, also from a city). A plan's `changes[].home` says a piece
  comes from a chest; `AG.applyEquip(plan, inv, fetch)` fetches it. Anything new that puts gear on from `S.inv` should
  use these too. Chests on the land: key `HG.landKey(S)` + ':x,y,z', 'estate' alone in solo, with the player's own mark in a co-op
  world (before, all players' land shared the same chests); `claimLand` moves the old ones over when they set foot
  there. `S.houseChest` (where people at the house put their work) had no way to be opened: now "Your people's store" in
  any chest of the house. Tests: tests/homegear.test.mjs. Fixed on the way in `planEquip`: when gear is shared, two who
  would do far better with each other's piece now change (`barter`); a mage could be left in a knight's iron, about one
  time in four, depending on the skills they had chosen.
- **Auto-equip asks which class you are looking for (#421).** Owner: "Once you click on the button, there's more buttons
  to press, like it asks you, what class are you looking for? ... it shows the base classes, but they can open up ... by
  hold clicking ... Or you can go all the way to a true awakening ... This goes for racial classes too." For the party:
  "same thing ... now it has 4 or 5 people on the screen, and you're doing it for all of them." Lair and guild: "it'll just
  throw whatever's good on them ... keep what it has now." The window is ui/aimpick.js `openAim`, before
  `openAutoEquip`'s plan (kind 'party' only). js/rpg/autogear.js: the choice is `S.auto.chars[key].aim`, a class id
  (`setAim`, `aimOf`); `weightsFor` puts it beside their classes object (`aims`), and `buildOf`, `autoProfile`, `holdOf`
  then read `classesOf(c)`, the road to that class at full levels (`roadTo`), instead of what they have. `aimArms`: the
  class's own weapons, narrowed when most of the advancement's blows need one kind; `armAim` switches them on only while
  there is one to put on, and anything else then counts for WRONG. A race's class: `raceProfile`, by what it makes them grow
  in. `withoutAims(A)` is what the guild and the lair use. Tests: tests/autogear.test.mjs "a class chosen".
- **Auto-equip gives each piece to whoever it suits best (#420).** Owner: "It should go to whoever it fits the best on,
  according to their current classes build". js/rpg/autogear.js: `buildOf(c)` reads the skills their classes taught
  (what each draws on, what it needs in hand), `holdOf` how much of that works with what they hold, `autoProfile` and
  `bent` turn it into weights (new profile Trickster, new measures Trick and Worship power). `planEquip` dresses
  everyone as if alone, then gives what is wanted twice to the best `fitOf` (TIE 10%, WORN 25% for who has it on; then
  biggest gain, then order) and the others look again. Nobody is left bare; Rimuru's `spellsword` is as it was. Rows'
  `changes[].over`: who else wanted it (shown in the window). Tests: tests/autogear.test.mjs "best fit".
- **The redrawn story figures, checked and mended, Blue Rose with them (#419).** The owner: "Check models for all battle maids, momon, ainz,
  sebas, brain, climb, gazef, clementine, khajiit, swords of darkness group. make sure they visually look correct and
  function correctly (visually) in battle and so on." The designs stay as they are; what was wrong was how they are worn
  and moved. `render/tailor.js` now has the shared parts, and every figure drawn with `tailor` must use them:
  `rightHanded(R)` LAST (they are drawn with the weapon at +x; this makes them right-handed like the folk rig and stands
  them on their own soles), `holdPole` for a staff, `inSkirt(R, mesh, 'long'|'dress')` for a skirt or robe (short steps,
  the cloth swells, no legs through it), `brow` for the front of the skull and `combed` for hair. Hair is a full head of it,
  standing proud of the brow, with a fringe: the owner on a version combed back from the face: "Now you can see their
  scalps ... That looks horrible." In `models.js`: `plantFeet` bends the knees in every stance and blow so the feet stay on
  the floor (for the detailed people too), the weapon of someone fallen or asleep lies along the ground, and a long skirt
  is bent over the lap of anyone sitting (`lapOf`, `sitSkirt`). A model's
  `userData.holdAs` names the stance it fights in and `userData.strike` its plain attack (Nabe casts; her sword stays at
  the belt); `userData.swords { travel, combat }` and `userData.brain` say what is worn and what is drawn.
  Tests: the last ones of `tests/grips.test.mjs`.
- **Swords and shields held right (#418).** The owner: "Take a look at Ainz' sword in his bare bones model ... Doesnt it
  look very clonky and meaty? And held wrongly? Check Brain as well, as how he holds his sword." Ainz's sword
  (`render/kingForms.js`) is slim, dark and bright-edged, this game's own look (no source describes one). Weapons lie along
  the fist's +z on every figure. For everyone, in `models.js`: a thrust goes in point first (`STABS`), a parry lays the
  weapon across the front with both hands on a two-hander (`PARRY`, `parryTurn`, `armTurn`; `gripWithBoth(..., aim, aimW)`),
  a shield hangs at the side and is turned to the foe in a fight (`faceShield`), and a shield bash is struck with the shield
  arm. Momon's blades are crossed on his back and Brain's katana is in its scabbard at the hip until there is a fight.
  A katana's blade is curved as a mesh (`folk.js curveKatana`), no longer in steps. `shield: 'tower'` in a preset was lost
  on the way (`randomLook` made it `true`), so Death Knights carried round shields; they have their tower shields now.
- **Your team is out of the picture while you watch a bout (#417).** The owner, with a picture of a live Ranked Ladder
  match: "There's a visual bug that shows my team while I'm spectating two teams fight in arena." placePlayer moved the
  bodies of you and your companions to the seats, but the world is not drawn afresh in a battle, so their figures stayed
  on the sand where you had stood, and the clearing of the floor (by where the bodies are) passed them over. Now
  placePlayer moves the figures with the bodies, and Game.clearFloor (spectateBout and coopEnterBattle both) hides your
  companions and your horse for the length of any bout you watch or play from the ladder, wherever they are. Story scenes
  with a place of their own (o.mid) keep them beside you. You are drawn sitting in your seat (spectate.you 'sit'), and
  not at all when the bout is fought where you stand. Test: tests/arena.test.mjs, the last one.
- **End goals for who you make (#414).** The owner, of the commission form: "it kind of like puts him at 100, and then
  like auto clicks all the classes. Listen, it doesn't need to be doing that ... It should show all of the base classes
  that me and any other NPC in my guild or party has unlocked ... well, what's your end goal ... you got to pick each true
  awakening that you want, for your class and for your racial class, and it'll try its best to pick appropriate level ups
  ... if you hold the button, it'll show you what each true awakening does, like its game plan". The rules are
  rpg/goals.js (no dice anywhere in it: knownJobs, settle, planFor, chooserFor, firstGear, follow, raise), the game plans
  data/goals.js (his and hers for each awakening: rewrite the line when a kit changes), the picker ui/goalpick.js (used by
  ui.js makeForm and the guild's quick form, and as a window of its own from the character sheet: openGoal,
  game.js setGoal). Creation methods with `goals: true` (guild, lair) go through it; the others keep classPlan. fitsHand
  (character.js) now knows every weapon a passive can ask for, so nobody is given a whip's passive for a pistol.
  tests/goals.test.mjs.
- **Nobody stands in the rock (#415).** The owner: "People can't finish the clear the old mine guild quest because most of
  the trolls are inside of the mines. They're like stuck inside of it ... make sure they're inside the actual place
  instead of being stuck inside of the walls." The groups of a place (sim/quests.js LOCATIONS) stood on a straight line
  from its mouth to its heart, which in the mine runs through rock. game/ways.js: openFloor (cells joined on foot),
  floorAt (nearest floor with room to walk about), takeSpots (each member an open cell that fits its body, apart from
  the others), wayThrough (the way on foot; past the stair down, underground). entities.js locHome spreads a place's
  groups along that way (round the heart where there is no mouth, the Goblin Camp); addPack puts every group in the game
  on open floor; pack.tight (walls round about): they amble on pack.floor and chase by findPath (roundWalls); a lair's
  members keep to its floor (lairFloor). The mine's two side tunnels are 4 high now. tests/placed.test.mjs checks
  every place.
- **Shalltear's World Item has a name.** The owner: "Give it a real name." `eighth_floor_item` is Harpocrates' Bell (this game's name;
  the story gives none). Then, asked about the four `silk_` ones in the Treasury: "yes, give all four of them real names":
  Tezcatlipoca's Mirror, Kairos' Hourglass, Sisyphus' Crown and Daedalus' Map (data/canon_items.js). Each one's text still
  says that the story never gives its name.
- **Real stairs (#413).** The owner: "Why do all house stairs look so blocky like this? ... You need to make real stairs
  with the railings." world/stairs.js: a stair is one solid block (data/blocks.js STAIR0..3 wood, STONE_STAIR0..3
  stone, the number = the way up, DIRS) that everything counting whole cells treats as any other, but props.js draws it as
  four treads and game/physics.js walks it as a slope under the body's middle (stairRise; onStair, ahead). STAIR_RAIL
  in the cell above a stair = a banister on its open sides (railed); BANISTER = a balustrade on the edges of its cell
  over an opening (overEdge); findPath refuses to cross either (throughRail). structures.js addStairs lays house flights
  (foot first; side entry only as a fallback); builders elsewhere use step() and guard(). To add a flight: every cell's top
  block a stair the same way, the last one level with the floor it comes to. Check: tests/stairs.test.mjs. Also: ground-floor
  lamps of two-storey houses hang at 3, no longer in a hole in the floor above.
- **A Ranked Ladder object in every arena (#412).** The owner: "Can play ranked ladder. Not anything else though". Block
  LADDER_POST (three high) at plan.meta.arena.ladder, interact type 'ladder' -> ui.openArena(id, null, 'ranked',
  { only: true }) (ui.arOnly: no tabs, no opening hours); game.arenaSpot puts you back beside it while arOnly.
- **Arena crowds (#411).** The owner: "more people fill up an arena as the rounds go by", "It doesn't need to be
  hundreds", "when you battle the champion, it should always be a full crowd". rpg/crowd.js attendance(kind, o) = share
  of a full house, seatPlan = who sits where; battle.meta.attend carries it; render/stands.js draws them (InstancedMesh,
  14 looks in two poses, 8 on Fast). plan.meta.arena { stands, full, ladder }. tests/stands.test.mjs.
- **The Land page is in Guild & Followers** (ui/menuhub.js), and Aura's painted world holds everyone for 5 rounds
  (tombarts.js PAINTED_ROUNDS), both as the owner asked.
- **Ainz arms his Floor Guardians with World Items (#409).** The owner: "Yes, after Shalltear gets controlled, Ainz should
  do that." and "They should get the same world items they receive in the anime/manga/light novel. If they dont exist,
  make them exist." data/treasure.js GUARDIAN_ARMS (Aura, Mare, Shalltear, Cocytus, Demiurge) is static in CANON_HOLDERS;
  **who has what today is rpg/nazarick.js `holdsNow(S, mid, id)`** (`armed(S)`: flag `guardians.armed`, or god_battle gone
  as the story has it): use it wherever a holder's `carries` meet the world. New items `depiction_nature_society` (grants
  `painted_world`, tombarts.js taPaint) and `eighth_floor_item`; Ainz's bodies have `worldItem: true` (the red orb).
- **Zenberu stays with his tribe (#410).** The owner: "He shouldnt leave his tribe behind for the player because then they
  would lose their chief. So remove that option from him. However, you should also keep that sparring option… It increases
  his trust in your. If you have enough trust with him, he'll do missions with you just like the tomb." No recruiting
  anywhere (joinStory still knows him, for saves that already have him and for tests); a bout a day is +15/+8 trust
  (BOUT); at 60, work with him through game/tombmission.js (FRIENDS: no favour, no Gate, home on foot).
- **Working with the Tomb's people takes more (#408).** Owner, of the table of favour and trust: "Increase all of these numbers." Now `favor`/`trust` on each entry of
  data/tomb_missions.js: 200/40 (the maids, Sebas), 400/60 (Guardians, Pandora's Actor), 600/80 (Albedo); before 90/15, 200/25, 400/40. The favour you have now counts,
  not the rank once reached.
- **The lake's lizardmen join only before the Tomb has them (#408).** Owner: "with the lizard men, um, you cannot recruit them after Ainz takes them in. You'd have to
  be able to recruit them before Ainz gets to them. So yeah, that's [Zaryusu] and the other lizard men." The line is the flag `lizardmen.subjugated`, as it was for
  Zenberu. Zaryusu's 90 favour is gone (it made no sense before the Tomb comes): `ZARYUSU_TRUST` 30 with him instead (my number), and his talks give trust
  (data/convos.js). Also in completion.js LATE, coopguild.js `recruitRequest`, chronicle.js `sideNodes`. No other lizardman of the lake can be recruited at all.
- **Mind Control never reaches a World Item's bearer (#407).** Owner: "It also cant touch anyone with a world item equipped to them." `bodyOf` (game/mindcontrol.js)
  now also gives `gear()`, what they have on; `bearsWorldItem(g, W)`; `barred(..., { shielded })`. In battle the Downfall already kept to this (combat.js `bearsWorldItem`).
- **Mind Control on any of the Tomb's people makes you its enemy at once (#407).** Owner: "If you mind control any tomb NPC, you immediately become an enemy of the tomb."
  `defy(g)` (game/mindcontrol.js): stance 'enemy', heat 100, a hunt due, missions failed; on a failed try too (my reading of it). Inside the Tomb, `alarm` follows. The 50 favour is gone.
- **Missions with the Tomb's people (#406).** Owner: "if you have enough trust with them individually, and if you have enough favor with [Ainz], with the tomb, perhaps
  you can do missions with them ... I don't think they should be a permanent recruit option for them." data/tomb_missions.js (13 people, two jobs each, `SPOTS`, `POOLS`),
  game/tombmission.js: `options(g, W, o)` gives the two menu lines (an hour in their company; the work), called by `TombVisit.workOpts` (floors, household) and by
  `nazOptions` for Lupusregina. `begin` puts `asIs` bodies (rpg/mind.js, `bodyOf`) in the party with `c.mission = { q, id }`; the quest is `kind: 'mission'`; the flag
  `mission.<id>` holds the time till which they are away (`NZ.onMission`, part of `isFallen`). `settle` runs after every real fight and in `careersPeriodic`;
  `failQuest` hands to `failed`. `c.mission` is kept out of arenas, `rosterOf` and the karma leavers. Narberal is out (Nabe). In the Tomb `g.city` is set too:
  test `g.tomb` first. Tests: tests/tombmission.test.mjs.
- **Zaryusu can be recruited (#405).** Owner: "the lizard man with the frost pain weapon ... I think we should let him become recruitable. He's a traveler anyway ... If
  you have enough favor with [Ainz]". `zaryusuOptions` (game/dialogue.js): a guild or lair, and (since #408) his trust, before the tribes submit; record in
  data/story_recruits.js (`spare`: what they carry instead when their treasure is already yours); the lake's events use `joined()` so nobody waits for him.
- **Mind Control: the Downfall dress out of battle (#404).** Owner: "a new interaction option pops up when interacting with any npc that doesnt belong to another player:
  Mind Control. This has a roll ... You just need enough room in your party ... if the NPC dies, then the mind control wears off ... You can't gain any trust ...
  Does this work on Tomb of Nazar[ick] NPCs? Yes. This cannot work on [Ainz, Momon, Albedo] ... Once after that, it becomes permanently disabled." Rules in
  rpg/mind.js, the world side in game/mindcontrol.js. `c.thrall` = held by the dress (`own`: what they wore, by slot); `c.asIs = { lvl }` + `c.monster` = someone who
  fights exactly as their data/monsters.js entry (no classes, XP, points or gear): reuse `MC.asIs` for anyone else who walks with you as themselves. `n.thrall`
  stops `remember` from raising trust. Flags: `downfall.mind` (spent), `mind.<tombId>` (missing from the Tomb; `NZ.isFallen` honours it). The Tomb's people attacked
  inside it now fight as their own entries (rpg/invasion.js FOES). Tomb people are never recruited for good (the owner agrees).
- **World Savior's Last Blow is once a battle, and it never breaks (#403).** Owner: "Instead of it breaking when you use its special ability, you can use its
  special ability once per battle, and then that's it." `savior_last_blow` has `uses: 1` (no `itemCharges`), `world_savior` no `charges`; the club keeps its blows
  and Last Blow counts as one of them; Auto may use it, and the danger rating counts on it. Also Trap Trick's passives that change another skill (...Three
  Herrings, Hat Stand, Mad as a Hatter, Masked Ball, Encore, Black Card) say in their own text which skill, what it does and what changes (owner: "what does this
  passive mean? its not described well enough"): write any new passive of that kind the same way.
- **Points spent on the main stat add damage (#402).** Owner: "it feels like con points is better for everyone, no?" and, asked, "yes, make main stats give more
  damage". On Auto at level 88-100, all points in Constitution beat all points in the main stat in most fights. character.js `TRAIN` (3% a point, Dexterity 2%),
  `pointsIn(c)` (attrs less `born`/`baseAttrs`/`guessBorn`), `derived().train` by power (`hit`, `matk`, `natk`, `heal`, `pres`, `worship`, `tatk`; the off hand has its
  own); `u.s.train` in battle, read by combat.js `trainOf(u, ab)` in `attackCalc`, in healing that harms, and in `knPower`. battleai.js counts it. `attrGain().train`
  carries it to monsters in service, whose own bodies strike by the better of Strength and Dexterity again (since the overhaul bare hands meant Dexterity alone,
  so Strength points on Hamsuke did nothing). Harm only: HP, healing amounts and `landOdds` untouched. Monsters, the Tomb's among them, get nothing for it: a strong party can now
  sometimes beat Ainz's ladder team, and the owner said that is fine ("i never said to make them unbeatable, only to make them at their strongest").
  Tests: train.test.mjs.
- **A weapon skill carries the off-hand weapon's effects too (#401).** Owner: "do off-hand weapons not trigger their on-hit affixes effects? ive been playing with
  aisha for a while and it feels like none of her off hand weapon affixes trigger at all". They rolled only on the second blow of a plain Attack, and Auto (and any
  level-100 player) hardly ever makes one: 8 of about 1,000 landed shots. combat.js `offhandRiders`: each hit of a weapon skill also carries the off hand's added damage and
  on-hit statuses, beside the main hand's. Counters, free strikes and Overwatch shots stay the main hand's; no second blow for skills. The AI and auto-equip
  count it. A weapon's roll that comes to nothing no longer says "Resisted", and immunity to one is said once a battle (`WEAPON_BLOW.quiet`). The odds themselves
  (`landOdds`: Technique against Fortitude, bosses x0.4, foes more than 10 levels above x0.5) are as they were. Tests: onhit.test.mjs.
- **Auto-equip no longer makes anyone weaker (#400).** Owner, with a picture of it swapping Rimuru's Aeonwell for The Unreturning Edge (rating 3102 → 2939):
  "why does the auto equip suggest this". The sword-only rule of #381 drew a sword "whatever the numbers say", from before he had a class that uses staves;
  the Aeonwell then went to Rudeus and Rudeus's Atlas to Frieren. js/rpg/autogear.js `keepsSword`: swords only while a sword is in hand, else the best by
  rating. Sharing (the Followers and Lair tabs) began each from bare, so a piece worth less than the least gain was taken off and not put back: each now
  starts from their own pieces nobody took. Tests: rimuru.test.mjs, autogear.test.mjs.
- **Every mentor's test can be tried again at once (#399).** Asked whether all should be as Crispin's; owner: "yes, let every mentor let you try again right
  away". The state 'tomorrow' is gone from sim/mentors.js `standing`; 191 of their lines on failing said to wait and were rewritten (a test in
  tests/mentors.test.mjs keeps it so). A duel test puts HP, MP and SP back as they were before it (mentortalk.js `duel`), or a second try would begin at 1 HP.
  Trying still pays its 1 trust once a day. Challenges (attacking a mentor) are another thing and stay once a day.
- **The Poltergeist's last test is a different game (#398; gone since #456, which made every last test a fight).** Owner: "the final test for the poltergeist true awakening is very annoying...", then "maybe
  the minigame should be different". It was the shooting test at its last level (a careful player passed 48%, one who tapped right on the plates 0%). Now
  `stairs` (sim/puzzles.js `Stairs`, ui/trials/stairs.js): his tray of eleven glasses down the back stairs of his dream, by memory, no clock. A row of
  data/mentors.js may name another test for the awakening (`last`); `testOf(id, tier)` is the one place that answers. (Since #399 no test
  makes you wait.) His first test is still the shooting: its marks are red-rimmed plates and what must be
  spared blue-rimmed ones, as he says (`SPARE` in ui/trials/field.js); and a shot that covers a mark and a bird takes the mark, for every mentor.
- **Mentors on the Chronicle's map (#397).** Owner: "mentors should appear on the chronicle map too once discovered". ui/mentorpage.js `mentorsToFind` (here:
  with a spot on the borderlands; far: by the land whose road leads there), `mentorStar`, `mentorAbout`; drawn and picked in ui.js `tab_chronicle` (keys
  `m:<id>`). The same people as the Map marks (heard of or met, until they have no more to teach). A land somebody told you of a mentor in is on it too.
- **"Play offline" for online worlds you made (#396).** Owner: "if im offline (no internet), am i still able to play my online world while offline?", then
  "yes" to a button that opens the device's copy and uploads it later, with only one version kept if a friend played meanwhile. Design and rules:
  docs/ONLINE.md "Play offline". New: js/game/coopoff.js (`takeWorld`, `keepPeople`), `standing`/`claimWorld` answers in worldsession.js, `playOffline`,
  `goOnline`, `tickOffline`, `sendOffline` in coop.js, the button, bar and "Two versions" window in coopui.js. Never replace someone else's checkpoint
  without the player's choice for that very revision. No change to server/worker.js. Checked in the browser with the connection really cut.
- **What a round of checks in the running game found (#395).** Owner: "continue your work". 29 mentors whose ground is a house's lot in a town (Old Pim,
  Fluder, Tsaindorcus...) had no star on the map and "at NaN, 2" in the list: `MENTOR_LOTS` (data/mentorspots.js, written by tools/mentorspots.mjs) and
  `groundAt(id)` (data/mentors.js; use it, never `MENTOR_SPOTS[id]`, for a place). Those of the story with no ground (Zenberu, Nfirea, Blue Rose...) are
  marked where they live (game/mentortalk.js `livesAt`). Gondo works at the smithy in E-Rantel by day (he kept a villager's hours at the market; settled in
  older saves by `settleMovers`). A challenged mentor fights in their own look with their weapon in hand (battleview.js `modelOf`; a pedlar's tray stays
  behind). A player's ordinary fight watched from the Live page goes back to that page (`coopWatchEnd` calls `onEnd`). "Autosaved" is clear of a battle's
  buttons.
- **Fifteen ranked bouts a day, by the day in the game (#394).** Owner: "its been two days passed and i still cant fight"; "it should be 15 fights per day
  actually". `PG_BOUTS` 15 (server/worker.js); every ladder request says the world's day (`d=`, game/pground.js inWorld) and `pgRowDay(R, now, gd)` starts a
  new count on a later game day (it went by UTC days; a game that sends no `d` still does). A world gone back to an earlier day has its count back with the
  next real day. The tab asks afresh when the day turns (`stale`). All fifteen pay fame (`RANKED_FAME_BOUTS` 15; owner: "make all 15 fights pay fame").
- **A guest's party stays home while the guest is with you, in live matches too (#393).** Owner: "how does rudeus have his own party when i have him on my
  team right now?" The live matches asked the ladder for challenges without `storyNow()` (game/pglive.js tick), so disbanded teams were sent out. Now they ask
  with it; a match whose team is disbanded while it is on leaves the list and is called off (void: nobody's rating moves; `notHere`). A guest travelling with
  another player of an online world counts too (`taken`, game/pghouse.js: npc `fellow`), in ranked bouts and the tournament as well. The leaderboard greys such
  a team and says why (`whyEmpty`). tests/pglive.
- **The other twenty-one races have their own choices too (#392).** Owner, to the offer of writing them: "ok continue your wor". 1,336 new skills and
  passives in `js/data/kits/race/` (brutes, wild, cold, shells, infernal), added at the END of `KIT_RACES` (js/data/racekits.js: the order decides which of the
  three gives way, so never insert in the middle). `NO_KIT`: Frost Dragon and Magical Beast cannot be Alchemists. Both are always read in the no-hands
  form (data/paws.js). Every active one was used in a battle and each race and class fought three on Auto. Text and rules put right on the way, for older skills
  too: "+10% fire damage taken" was printed "−-10%"; an area charge now says it has an area; "the next blow" of friends says whose; `steady` ("cannot be
  thrown back until your next turn") really stops a throw now and works on friends (`knSteady`, rpg/combat.js push); a Poison Ward counts as a buff.
- **Checked with two players, and on a slow phone (#391).** Owner: "do these too". The Page of Unmaking on a companion and in an online world, a mentor's
  quests and tests taken by two players at once (each has their own quests, trust, finds and result), live ladder matches on a phone slowed to a quarter.
  Fixed: a mentor's one-on-one test asked the whole party in (`rally`, game/coopbattle.js; every other duel still asks them, as documented). A fight ran
  slower than it should whenever the screen drew under 20 frames a second: its clock now takes the frame's true length (`frameDt`, game/battleview.js).
- **All races back in character creation (#390).** Owner: "bring all of the races back to charactrer creation. ive changed my mind on ridding them from it".
  `NEW_RACES` (rpg/moveover.js) is every race, `TREE_RACES` the fifteen with a line of three ways; `raceClass(race)` is the class of their own a race
  begins with (null for a Half-Elf). The rest use the short lines of data/classes.js and data/oldraces.js, which need no mentor. A save that was still asking for
  another race gives the old one back. Always three to choose from: `slotThree` (rpg/character.js) puts a spare from `data/kits/spare.js` in the place of one known
  already or that a body with no hands cannot do; `any` and `all` there do for the short lines and for whoever runs out. `handsBar` keeps a Frost Dragon or a
  Magical Beast out of the jobs that are mostly flask, gun, bow or fan. The steps of a short line are told apart in pictures by what they wear
  (`dressFor`, game/entities.js). tests/newpeople, tests/moveover. The 21 have no choices of their own in the base classes (64 lines each if the owner wants them).
- **Each race has its own choices in the sixteen base classes (#389).** Owner: "different races have different skills and passives on classes, on generic
  classes"; "yes, start on the race choices". 36 races (15 in #389, 21 in #392) × 16 classes × 4 lines (s1, s2, a later passive, s8) in `js/data/kits/race/*.js`, read by
  `js/data/racekits.js` (which slots, which of the three gives way) and `treekit.js` (`RACE_OWN`, `treeOptions(cls, slot, sex, race)`, `ownInstead`);
  `swapRaceKits` in rpg/tree.js when a race changes. A race's own skill has `raceOf`, and its card a gold tag (`raceTag`, ui/abtext.js). Write new lines for
  him and her alike, and keep them apart from every other skill (tests/race_choices, tools/kitcheck). Also: Rimuru's Tempest Dragon was only waist-high in
  battle; it is as big as its text says now (render/models.js), and its name matches its class.
- **Page of Unmaking: take back one class level (#388).** Owner: "add a level decreaser item in the magician's guild that
  refunds the latest level of a selected class." `page_unmaking` (10 gold, `unlevel`), `CH.unmakeBar` / `CH.unmakeOne`
  (rpg/character.js), `Game.unmakeOne`, the picker `UI.openUnmakeOne`. A class another held one is built on is refused
  until that one's levels are gone. Tests: respec.
- **Ranked Ladder: live matches, to watch (#387).** Owner: "You know in Pokemon Showdown where you can watch live
  matches ... I can just click on who's fighting right now. ... I can look at NPC teams fighting other NPC teams. ... Or
  it can be that a player is also fighting another team. ... I want battles that are happening." A second page in the
  Ranked Ladder tab (`js/ui/pgui.js` liveHTML; `js/game/pglive.js` LiveLadder): the house's challenges run on a real
  clock now, each fought unseen once by the engine (packed every 48 turns) and shown from the turn it stands at; the result is
  reported when its time is up. Same fight on every game of the world (sides, growth and seed kept on the chore).
  Players' own Ranked bouts can be watched too (`br` in presence, `seatAtBout`). Rules and calls: docs/ONLINE.md "Live
  matches". Found on the way: a house team sent out with a `with` list counted Enri's goblin troop as not made yet, so it
  went out with nobody in it and lost every match (`S.sent` in pghouse.js notYet). Tests: pglive.
- **Online: shared fights lost what sets off the new class passives.** Found while building the Ranked Ladder's live
  matches: a battle packed for another player's game (`js/game/coopbattle.js` pack) turned `b.kn`, a Set, into an empty
  object, and the first passive that asked for it threw. Packing is its own module now, `js/rpg/battlepack.js`: sets,
  maps and Infinity survive at any depth. `battleHash` no longer minds the order a status's fields were written in
  (false drifts, needless resyncs). `VERSION` is `onw-coop-16`: both players need the new version. Tests: battlepack.
- **Characters from before the class tree keep their levels** (owner: "Characters that were reset to level 1 should still have their levels. They just
  have to pick them all over again."). rpg/moveover.js: `movePlayer` leaves no class and every level pending; `giveBack` (from `moveSave`) does the same, once,
  for a save the change had already put back to level 1, out of `S.before` (its level, plus the experience earned since; classes taken since stay; `c.back` marks
  it done; an heir is owed nothing). `c.regain` counts the levels that need no mentor: treeStatus lets them into any class, `takeBack` (rpg/tree.js) spends one
  a level and teaches that class for good (`c.kept`: no mentor taught it, sim/mentors.js learnedFrom). Attribute points come with the levels, gear stays on.
  A character brought to another online world takes what it is owed along (`onlineSnapshot`, `before`). tests/moveover.test.mjs.
- **Whoever has no hands learns their own form of each class skill** (owner: "Why does Magical Beast have weapon damage even though Hamsky can't equip
  weapons?", "different races have different skills and passives on classes", "Your wording is just very strange for races who can't equip weapons").
  js/data/paws.js makes `<id>__paw` (pawOf: the skill it comes from) for every skill of the tree that asks for a melee weapon, a shield or armour, or
  speaks of one; `raceSwap` (rpg/character.js) gives it to anyone with `noHands`. Same numbers; names and looks for the classes Hamsuke can take and the
  base classes are written by hand (`T`), the rest are turned by `NAMES`. Effect lines go through `pawText`. The skill cards of a monster in your
  service now count with the body it fights in (`numbersOf`, ui/abtext.js), not a person's: they showed far less than she really does. A new skill with
  "need:" or "when:" gets its form by itself; give it a name in `T` if the one it gets reads badly. Grappler's Small Hands, Long Reach had +1 range, which
  bare fists never used: it now turns 12% of close damage back. Co-op VERSION 15.
- **Every class teaches at every other level, and skills stop repeating** (owner: "Every single class in the game should have something to learn at every
  other level", "I don't want to see the same thing over and over like in every freaking class", "it's okay to have some redundant skills and passives,
  but they can't be completely redundant. There has to be something alongside with them. Something extra every time"). `SLOTS_AT` (data/tree.js) is
  1 to 15 odd for a base, 1/3/5/7/9 for an advancement, 1/3/5 for an awakening. The position in that list is the slot's number, and new slots were added
  at its END so that saved choices (`rolls['cls:s4']`) keep their meaning: do the same if another is ever added. The short race lines
  have theirs in the new data/oldraces.js. About 1,700 new skills; nearly every line that repeated another got something of its own, with knacks (data/knacks.js).
  Knacks that say "the foe" with no foe aimed at (a buff, a heal, after a kill) mean the nearest one, and an area skill's do it to every foe hit:
  `knAfter` in rpg/knacks.js, `skillLines` in data/kitlang.js; the words and the behaviour must stay the same. `fillSlots` (rpg/character.js) and
  `fillSave` (rpg/moveover.js) give characters from before what their levels teach now, and `openFilled` (ui/newcreate.js) lets the player choose. Never take
  an ability's id away: characters may have it. Tests: every_level (levels, no two the same, each class's own share, filling), knacks. Co-op version 14.
- **A pistol is fired, not swung; Clementine every day; pack cards say what gear does** (owner: "It looks like she's swinging the pistol", "she should
  come back and attack them. Um, every day, not every other day", "There should be details for the equipment here and whether it improves the user's
  current equipment or is like lower"). The `act` event's `anim` now follows `isWeaponShot` (combat.js), so a plain Attack with a gun, a bow, a wand
  or anything thrown is a shot (it was always sent as a blow, since `attack` is of kind melee); a pistol is held out steady and its muzzle jumps
  (`kick` in models.js); a skill struck up close with a gun or bow in hand uses the free hand (`jab`). `nextHunt`/`huntDue` in `game/pursuit.js`.
  `CH.cardStats` and `gearFor`'s `slot`, `why` and `would` feed the cards (`packList` in ui.js). Tests: shots, pursuit, pack_cards.
- **Knacks** (`js/data/knacks.js`, `js/rpg/knacks.js`): small "when this happens, that happens" words for the class tree's skills and passives
  (`kill>haste:2`, `burn>x1.4`), the ground for giving each class abilities of its own; the kit texts do not use them yet. Monster companions
  (Hamsuke, beasts, lair members) now get the battle passives their classes teach (`monsterally.js`). Hamsuke may also take Martial Artist, all
  three of its advancements and any one of their awakenings (owner: "Yeah, add the martial artist class", "That means that they get the full base class"):
  when the owner gives someone a base class, they get its whole tree. Druid is no longer hers (nothing in the story makes her one).
- **What every level of a class teaches is shown for everyone** (owner, of Frieren's classes: "all blank. All blank except for level 1").
  The skills were there and worked; the list showed the class tree's empty slot names (`s1`…) for anyone with `fixedKit` (guests and story
  recruits), since `slotHTML` in `ui.js` took them for people whose classes teach only their own skills. The tree gives everyone a choice.
  Skills nobody chose for them say "filled in", and the tile says whether the next level brings a skill, a passive or either. `tests/classlist.test.mjs`.
- **No mentor's quest has you wait for hours** (owner: "remove the mentor quests that deal with waiting hours. i hate that. replace them
  with something else"). All 73 `watch:place:hours[:night]` quests were rewritten, each for its mentor. Three kinds in their place
  (specs at the top of `js/sim/mentors.js`): `find:place:n` (n glints in a place, each something to look at; told in the order you come to
  them), `follow:place:n:what` (an animal, a light, a shade or prints that go on ahead, spot by spot) and `ask:place:n` (a question
  for people there; `askScared` lets those answer who run from a feared player). `js/game/signs.js` lays the spots by a flood from where you
  stand, so all can be walked to, and draws them; `js/render/leads.js` has the models (no lamps: a new lamp has every material
  made again); the minimap points at the next one. `renew(S)` turns a waiting quest in a save into the new one, or a done one if its hours
  were done. Never add a kind that waits: `tests/signs.test.mjs` checks the words of every mentor in every state of the story, and walks to every place.
- **The equipment slots show pictures** (owner: "my inventory is messed up. it should be showing pictures of the weapons and
  their names... im talking about the equipment slots there"). Two things. (1) The fault: a mentor's test loads css/trials.css
  into the running game and it stays, and its bare `.slot` rule restyled the inventory from then on; every rule there now
  begins with `.trial`, `.trialon` or `.tr-` (tests/trialcss.test.mjs guards it). (2) Each slot (`.wslot`, ui.js `tab_inv`)
  has a picture, `data-pic="item:<id>"`, drawn by render/thumbs.js like the others: render/gearpic.js lays out a weapon,
  shield or trinket (`gearParts`) or puts a worn piece on a dark stand with the game's own dressing code; data/gearpics.js
  has the look of the pieces people are not drawn with (`WORN_PICS`, `TRINKET_PICS`, `SHIELD_PICS`; shapes in
  render/trinkets.js). **A new accessory, hat, pair of gloves or boots, or cloak needs a line there**
  (tests/gearpics.test.mjs says which). Raise `PIC_V` in thumbs.js if a published picture changes.
  Then (owner: "yes, add pictures to the pack list too") every line of the pack and each piece's window: potions, food, scrolls,
  books, tools, materials and letters are painted in render/goods.js and chosen in data/packpics.js (`PACK_PICS`; a tome or a
  scroll by its spell's sign, `SPELL_SIGN`). **A new item that is not worn needs a line in `PACK_PICS`** (the same test says so).
  `watchPictures` draws a line's picture only once it is on the screen.
- **A base class from the start, more first weapons, mentors at trust 10** (owner: "On character creation, players should be
  able to pick a base class from the start and add more starting weapon types. Also, players should only need 10 trust in order
  for a mentor to teach them a class."). The creation step "Class" (ui/newcreate.js): one of the sixteen base classes or "No
  class yet" (the race's own class, as before), its first skill of three, and any kind of weapon the class can use (data/kits.js
  `startingArms`, `startingKit(race, cls, arm)`), or one of six anyone can begin with, a shortbow and javelins among them ("there should be ranged
  starter weapons as well"; `c.firstArm`: trained in it from then on); level 1 is in the class chosen, it counts as taught, and `c.begun` says nobody
  taught it (sim/mentors.js `learnedFrom`). `TALK_AT` is 10 for every class a mentor teaches; base mentors begin at 10 with most
  strangers (`firstView`), so they set their errands at once. Characters changed over from before the tree still begin with no
  class. Found and fixed on the way: a Bard's instrument, an Alchemist's brew and Trap Trick's cards counted as weapons they were
  not trained in (-15 accuracy; character.js `armKindOf`), and a kept still of a big face was drawn cropped the second time
  (render/faces.js). Test: tests/newpeople.test.mjs.
- **An online world through the change to the class tree, tested with two players** (owner: "go ahead with the two-player
  test and story tests"): two browsers on the version before, then the host moved on, then the guest, on a new device and
  on the old one. Found and fixed: a lizardman's or a magical beast's player was not asked for one of the fifteen races
  (their lines are in the tree for the world's own: rpg/moveover.js `offered`); those already changed over are asked when
  the save next loads and keep the job levels taken since (`askLeft`, `chooseRace`); a Crown of Wisdom worn at the change
  went to pieces, and goes to the pack whole now. tests/moveover.test.mjs (12). Two older faults of
  playing on two devices came out too. (1) A guest who left lost the character just sent to the world's keeping, since the
  link was closed at once with it still on its way (1 in 32 arrived, over PeerJS): a guest now leaves with `Conn.finish`
  (net/link.js), which says 'bye' after all the rest and waits for the host to close it, 6 seconds at the most (32 in 32).
  tests/coop.test.mjs. (2) Joining by code with "Make a new one" left chosen, as it is by default, or with a character to
  bring, never looked whether the world kept a newer save of the character this device has: Cancel played the old copy and
  OK set it aside as the newest, and either wrote over what was played since on another device. The newest is taken first
  now (game/coopkeep.js `newerKept`). tests/coopkeep.test.mjs (25).
  A party's fight in the new classes was played to the end on both, won and lost, with no difference between the two games.
  The question boxes of online play (`.coopask`) were never wider than half the screen, and cut "Decline" off.
- **Everything of the Roblox port deleted** (owner: "Yes, delete all the Roblox stuff"): tools/roblox, docs/ROBLOX.md, its
  tests, js/render/boxes.js, and its hooks in the game (render/vox.js kept every figure's voxel grid in memory for it;
  world/props.js propVoxels). It is in the git history if ever wanted.
- **Auto comes back into the fight, and thinks faster; the older failing tests (#374).** Owner: "what was with that other
  bug … the classes were just using basic attacks and heals and spamming, supporting, buffing themselves over and over? Did
  you resolve that?" Measured again with all sixteen jobs at 15, 40 and 70: plain attacks and buff-spam were gone, two
  faults were left. A fighter who had fled badly hurt stood ten cells off buffing itself back to full health while its
  friend died; and a low-level Cleric with nothing to throw topped up scratches. `rpg/battleai.js`: `u.aiHold` counts the
  turns spent out of the fight (`idlePlan`), `posValue` lets the danger weigh half as much for each (`keptOut`), and
  `aiReposition` steps toward the foe (`aiCloseIn`). Party wins were the same before and after. tests/ai_tree.test.mjs.
  Auto also looks only at cells that can matter (`targetCells` in combat.js, its `want`): a quarter to a third less
  thinking for the same moves, checked on 46 fights.
  The tests: `worldsession` (its stand-in database now hands back bytes as Cloudflare's does), `pgworker` 14 (fixed dice),
  `berkana` (the 178 days before the expedition are lived once, not once a scene), `combat` (only slow). The game was
  right in all four.
- **"Debuffs", never "ills" (owner: "When you say things like the ills you land happen 20% more often … do you mean
  debuffs?").** On screen the word is debuff/debuffs everywhere (skills, passives, item powers, the damage breakdown). A passive that
  makes them likelier to land multiplies what is left after resistance (`arts.js arOdds`), and its text says so with an
  example (owner: "the debuff has a 50% chance. Does that mean it's now 70%": no, 60% with +20%).
- **"Highest power" (owner: "what do you mean by best power? Do you mean your highest attribute stat?").** 500 race and
  craftsman's skills work with the highest of five numbers on the sheet: Spell power, Nature power, Healing power,
  Presence, Technique (`combat.js arBest`). Their text now says "your highest power", and the skill's window, the cards you
  choose from and the battle's aim bar name which one that is and its number (`abilities.js highestPower`).
  The level-up cards did not, till the owner asked again ("what does highest power mean? these descriptions should be
  better"): every card is now told by `ui/abtext.js abBody` from `abilities.js abilityLines` (`kitlang.js skillLines`): a line for
  each effect with your own number worked out, how it is made under it, what each debuff does, the look last and apart.
- **The temple no longer sells the Priest class (#374).** Under the class tree a mentor teaches it, but Father Anselm still
  took 1,000 copper to "open" it. Asked now, he names the mentor and marks her on the map (`mentortalk.js askFor`,
  tests/vows.test.mjs). The Tome of Negative Energy opened the old Necromancer; it is now a gift Vesna Crane likes, and
  a mentor's `like` can have a fourth part: a line for one gift by itself.
- **The Philosopher's Stone (#374).** From the approved class table: "Philosopher works toward the Philosopher's Stone; the
  Grand Alchemist makes it and can raise a friend once a battle". `data/newgear.js` `STONES` and `STONE_RECIPES`; a recipe can
  now have `cls` (whose work it is: you or anyone with you, `game.js craftMaker`), `coin`, `keep`, `pays` and `daily`
  (`craftProblem`). `grantsFor` on an item: its power is only for that class (`CH.itemGrants`). The screen is `ui.js
  greatWork`. tests/greatwork.test.mjs. The other items for the new classes were never listed: ask before making any.
- **Whole test set run on the live class tree (#374).** Real faults found and fixed: 30 skills were offered at a level
  where their spell tier could not be cast yet (Raise Dead from Cleric 15, Haste from Red Mage 13, several of the
  guests'), so what a class of the tree teaches can now be used from the level it is taught (rpg/character.js
  treeTaught; super-tier still waits for level 70, tomes still wait for the tier); and a class skill usable once a
  battle now gets the great-skill camera shot (game/battlecine.js bigSkill). Auto was measured with all sixteen jobs
  at levels 15, 40 and 70 (tests/ai_tree.test.mjs). The rest were tests written for the old classes.
  Also: the healing spells of the tree's classes could not be cast between fights (`field` in data/kitlang.js now marks
  every MP heal that reaches a friend; `CH.healPower` gives it the power it has in battle), and in an online world only
  Raise Dead and Resurrection could raise a fallen player (game/coopdeath.js `raises`: now any skill that brings back
  the fallen). tests/fieldheal.test.mjs.
- **The class tree is LIVE (#374).** The owner: "Push it through into the live. After you're done pushing all of this through, then run your tests." `data/overhaul.js` LIVE is true and the online worlds' version is `onw-coop-12`. Old saves change over once when loaded (`rpg/moveover.js`); a copy from before is kept in the browser (`game.js keepOld`). `OVERHAUL=0` in node gives the old classes, for the tests built on them. README.md "Classes" is the chapter. Entries below that say "behind the switch" were written before this and are live now too.
- **The race table's gifts, and every test in the class tree, behind the switch (#374).** Still nothing of it live.
  - `data/linegifts.js` `LINE_GIFTS`: what CLASS_PLAN.md's race table promises, taught outright beside the three to choose from. The Gifted's stronger talent and the Demigod's second (`data/unique.js` `talentsOf`, `CH.needsTalent`/`pickTalent`, the picker in `ui.js takeLevel`), the Survivor learning from each hit, the werewolves' and vampires' feud, slimes wearing another's shape (`rpg/racial.js wearShape`, drawn by `battleview.js wearing`). True Immortality stays with the True Vampire. `tests/line_gifts.test.mjs`.
  - Undead healers: each living heal has a `<id>__tend` twin for the living (`data/abilities.js`, `combat.js healEffect`), 85% strength either way.
  - `CH.changeRace` gives back the old race's own levels to choose again; jobs stay. `tests/newpeople.test.mjs`.
  - `data/spellooks.js` `BY_CLASS`: spells of the tree that would all be the same blue orb take a look of their class.
  - `rpg/tree.js armsTaughtBy` (the sheet's "Taught by"), guests' auras (`render/auras.js`), a new home for the family whose house Sebas's household rents (`sim/mentorhomes.js NEXT_DOOR`), `game.js keepOld` (one copy of the save from before the change-over, in the browser).
  - **Running the tests with the tree on:** `OVERHAUL=1 node --test tests/x.test.mjs` (`OVERHAUL=0` forces it off). A file made only of old classes starts with `import './old_classes.mjs'` (always the old rules); in a mixed one `tests/when.mjs` gives `OLD` (skip this test with the tree on), `job('fighter')` (the tree's id for an old one) and `teachJobs(c)`. Skills are chosen, so a character built without a `rollSeed` differs from run to run.
- **New characters, old saves, everyone's levels, behind the switch (#374).** Still nothing of it live (`data/overhaul.js` LIVE). `?overhaul=1` is a preview with **saves of its own** (`PREVIEW`: another key prefix, no account, no online worlds), so trying it cannot touch a real save.
  - `ui/newcreate.js`: the creation screen's steps while the tree is on (Race, First steps) and the two windows of a changed save. The word on screen is **race**: the owner, "why did you change the term races to people?". Class, not trade.
  - `rpg/moveover.js` `moveSave`: a save from before, changed over once (`tv`): the player to level 1, everyone else the same level along a road of the tree. `tests/moveover.test.mjs`.
  - `rpg/guests.js`: the four guests grow to 100 along their own road (`guestLevels`, `guestTo`) and are changed over at their level (`guestMove`); nobody weaker. `rpg/tree.js` `roadOf`: the world's people, the ladder's and the arenas' teams take the tree's classes from what their record says they are.
  - `rpg/creation.js`: hired and created people learn what the player's mentors taught (`jobsTaught`), or begin with `NO_JOB`; `CH.canChooseAnew`: once free. `tests/hired.test.mjs`.
  - Every slot is chosen (`CH.choosesFree`): the Die of Renewal and Seal of Choice are `GONE` (`data/items.js`), out of the shops and hoards, bought back whole.
  - Old classes carry the name of the class in their place (`data/classes.js`), and `CH.className(id, c)` gives his or hers (Swordsman, Swordswoman): use it wherever a class is named beside a person.
  - The Fallen Host counts one for every six levels of the fallen line (five at its end, as before): the line has three steps now, not five.
- **Death's Clock (#387).** The owner, on The Goal of All Life Is Death: "if they fail the instant kill, the person being targeted will die after a certain amount of rounds. Straight up, just die", and "suggest for each instant death skill the amount of rounds that the goal of all life is death adds". `CLOCK` in `data/tombkits.js` has the rounds: True Death 2, Grasp Heart 3, Death 4, Cry of the Banshee 8, Despair Aura V 10, Iä Shub-Niggurath 15 (the owner's own numbers; "it's fine if he opens with it"). "Because Cry of the Banshee and Despair Aura can hit multiple people, the effect chance should be lowered": their `slay` was halved, to 0.25 and 0.15. Change them there and in the ability's facts, which a test compares. The instant death the Goal is spent on leaves the status `deathclock` on every foe it touches and does not kill (`trySlay` → `taClockOn`); it is counted by the marked one's own turns and struck in `endTurn` (`taClockDue`). It goes past level, shields and Rudeus's suit; no cleanse, wish or dispel removes it. A World Item's bearer never gets one. **Instant death never goes past the passives that beat dying** (the owner: "Instant death skills and spells will not cancel those passives"): instant death, the clock and a banishing prayer all go through `combat.js endLife`, which asks Intercession, a guardian's rules, Paradox, Nine Lives and Undying (`holdsOn`) and then True Immortality (`kill`); a finishing blow (`execute`) asks them too. Only Longinus (a World Item, which erases) and Black Hole on a summoned creature do not. `taQuick` calls the Goal when one cast would reach half of those worth taking, which in practice is his first turn or two, nearly always with Cry of the Banshee. The event `toll` draws the clock (`battleview.js`). Tests in `tests/tomb_full.test.mjs`.
- **The guests' own class trees, behind the switch (#382).** All 98 classes of Frieren, Rudeus, Trap Trick and Rimuru (the cat's and the dragon's lines too) have their skills (`data/kits/guest_*.js`), rules (`data/guests.js`) and pictures. Frieren's walls (`fx:hexwall`) are six-sided panels of light that go up one by one, and Zoltraak goes out through an opened panel (`fx:hexbeam`): `forms.js hexwall`, `spectacle.js f_hexwall`, `f_hexbeam`. Their growth and changing over are in (see above).
- **Staffs, wands and axes held properly (#386).** The owner: "I think you need to fix the way staffs and wands are held. I've noticed this throughout the game. So it's not just these models here, but all models in the game", and "axes seem to be held wrong... in the right position, but the [axe] seems to be pointing upward instead of downward". All in `render/models.js`, so it covers everyone. A staff is still built upright (along y), but it is mounted lying through the closed fist (`gripStaff`), so the fingers go round it like any other pole. At rest its butt is on the floor in front of the shoulder and on a walk it is lifted and set down (`poleHand`, `restPole`); in a fight both hands are on it with its head leaning at the foe, more as a spell leaves it; a blow (`attackAnim` gives 'smash') brings the head down in front, the hands sliding near the butt. Anyone holding something in the left hand (`busyL`) keeps it. Two-handed blows with any weapon now go up over the right shoulder, not through the head (`over`). A wand points at the foe. Axes are drawn with the edge on -y, below the haft, as a katana's is: the plain ones in `folk.js`, and the ten one-sided legends through `edgeDown` in `legend_models.js`; any new axe must be too (`tests/grips.test.mjs` checks them all). Shalltear's parasol is unchanged.
- **Darkness on the Ranked Ladder:** Nfirea Bareare, lost to the story before Momon's job, is stood in for by Enri again (#385 had him count as protected from day one).
- **Wanted only where there are guards; Carne is the Tomb's (#385).** The owner: "not every area has guards or a system where wanted matters... instead, a player loses favor with the tomb if killing any carne people. and if they kill story people like nfearia or the girl or her little sister or the boys grandma or lupus, that will make you the tomb's enemy", and of Hollin, "killing people from there shouldnt have any consequences outside of karma". `rpg/law.js` (`lawful(place)`: E-Rantel and the six foreign cities, exactly the places with guards; tests/law.test.mjs checks that against the rosters, so a new town with guards must be added there). `Game.crime` elsewhere: karma and the witnesses' memory only; `addBounty`, `wantedHere` and the cells need a lawful place; `LAW.tidy` strikes off old saves' prices. `rpg/wards.js` carneFolk, `Game.carneKilled` (40 favour each); Nfirea is loyal from the first day.
- **Mentors are challenged, never attacked (#385, behind the overhaul switch).** The owner: "mentors cant be attacked and killed, but they can be challenged... if player loses they end up injured", "challenging mentors in that way lose trust with them. and if you lose enough trust with them, they may never want to mentor you at all". `game/mentortalk.js` challenge, challenged, soured; `startNPCFight` sends anyone who `teaches()` there, whatever started it; battle meta `challenge` (no kills, no loot, a bout's XP); `sim/mentors.js` CHALLENGE −20, NEVER_AT −50, `sour()`, `r.never`, standing `never`.
- **Item cards name every effect in words (part of #382).** Soaked, Corroded, Defence down, Magic defence down, Attack down, Accuracy down, Silenced and Frozen were shown by their raw ids on item cards (`STATUS_SHOWN` in `rpg/character.js`).
- **Racial classes change the body (#383).** The owner: "for the racial classes, it should show their evolved models, the characters' evolved models". 90 bodies, one for each advancement and awakening of the 15 races of the class tree: `data/bodies.js` (a line each: how much bigger, changes to their own colours, what grows on them), drawn onto a finished person by `render/evolve.js` (horns, crowns, halos, wings, mantles, hides, lights, whole wolf and dragon heads, things that float round them). `rpg/bodies.js` evolvedBody(c) says which one a character stands in: an awakening first, then the class furthest along its line, the higher, the one taken last; today's racial classes give the body of the tree class that takes their place (`data/tree.js` WAS), four have one of their own. Drawn everywhere the character is (world, battle, portraits, tiles, co-op, the ladder's board); a tile shows its own class's body (`bodyAs`). Settings → Evolved bodies (`BODY_OPTS`) turns it off. All of it is this game's own design, the Overlord's least of all a likeness of Ainz. Races the tree leaves out keep the body they have. tests/bodies.test.mjs.
- **Class level-ups are picture tiles (#383).** The owner: "the class level ups. They look so plain. It's just a yellow button that you click... We want visual representation of the classes and the races", then "for the classes, it should show a weapon. The specialized weapon that the class would mainly use... Every one of the classes should be different. Now, for the racial classes, it should show their evolved models", and "the box should still visually show like what level of the class the player would be going into if they clicked on it... but it shouldn't take up so much of the box". `ui/ui.js` classCard/classGroups/classTiles: a tile per class, the race's own first, then the jobs; the badge is the level a tap takes, the line at the foot how far along the class is; hold it or tap its i for every level. A job's picture is `data/classpics.js` (a line each: layout, things, light), drawn once by `render/classpic.js` through `render/thumbs.js` and kept on the device (raise PIC_V there if one changes); a racial tile is the character's own model, live (`render/faces.js`, `big` and `body`), as `entities.bodyWith(c, class)` makes it. The eight weapon kinds the class tree will bring (`render/newarms.js`) have their models already; no item uses them yet. tests/classpics.test.mjs.
- **Guardians hold their Legends; fire spirits are fire (live).** Found while drawing the new guardians: a preset model dropped its `sig` (the Legend a level-90 guardian carries, `data/legends.js`), so all of them were drawn with a plain weapon, and dropped its `race`, so a Fallen Angel's called angels were white-winged. `render/models.js` presetModel/randomLook keep both now (and `sets`, pieces of an armour set). The Fire Spirit and the Primal Fire Elemental, drawn until now as winged people in orange, have a body of flame (`render/called_models.js` flame_spirit).
- **The class overhaul is being built behind a switch (#382, NOT live).** `docs/CLASS_PLAN.md` is the whole plan; `data/overhaul.js` the switch (off for players; `OVERHAUL=1` in node, `?overhaul=1` in a browser, for trying it only). So far: the tree (`data/tree.js`), the skills of the 31 base classes (`data/kit_jobs.js`, `data/kit_races.js`, in the short language of `data/kitlang.js`; check with `OVERHAUL=1 node tools/kitcheck.mjs`), what those skills do in battle (`rpg/arts.js`), the rules of mentors, advancements and awakenings (`rpg/tree.js`). Written since: the his-and-hers kits of every advancement and awakening, job and race alike, so all 217 classes have their three options at every slot (`data/kits/*.js`, format at the top of `data/kitlang.js`); the eight new weapon kinds; the 17 creatures those skills call up (`data/called.js`, `render/called_models.js`). Rules round them: holy skills have a dark twin for the undead and the fallen (`treekit.js` darken, `character.js` raceSwap), the Fall and a change of sex move each chosen skill to the same place in the other kit, Echo, and what Auto makes of all of it (`arts.js` arWorth, arBuffWorth). tests/tree.test.mjs. The 18 armour sets of five grades: records `data/sets.js`; kinds, masteries and bonuses `rpg/sets.js`; looks `render/setgear.js`; the panel and "where from" text `ui/suit.js`; where they are sold in turn, kept in chests and given for arena marks `data/setplace.js`; what beaten foes carry `rpg/sets.js` setDrop; raising a piece a grade at a smith `rpg/smithing.js` raisePlan (tests/sets.test.mjs). **The eight new weapon kinds have their Legends** (`data/newlegends.js`, taken in by `data/legends.js` while the switch is on): 24 Legends (A in shops, B and C from monsters and guardians), 8 World weapons each with a power of its own, 8 level-90 guardians with their own talk, game (`game/guardtalk.js`) and rule (`rpg/newrules.js`; new hook `use(B, u, id, ab)`), 8 reliquaries, 32 models (`render/legend_new.js`). `tests/newlegends.test.mjs` runs with the switch on; run `OVERHAUL=1 node --test tests/bosses.test.mjs` too. 24 named mid-tier weapons of the new kinds, with shop stock, monster drops and forge recipes (`data/newgear.js`, taken in by gear.js, items.js, society.js, travel.js, treasure.js); war fans count as Bard gear. **The Wyrmling's elements** (`data/wyrm.js`): `c.element` (fire, frost, lightning, venom, holy, shadow), asked for as the first level of `ra_wyrmling` is taken (ui.js takeLevel → `CH.needsElement`, `CH.pickElement`), kept by a True Dragon; the line's fire skills are written in the kits and their five other forms in `FORMS` (swapped in `character.js raceSwap` by `WYRM_FORMS`; rolls keep the fire id); a fifth of the growth moves to the element's attribute (`growthOf`); bodies in its colours (`data/bodies.js bodyFor`, `dragonLook`). **Dragon Form**: status `dragon` (combat.js, battleai.js; numbers in `FORM`), `dragon_form` for 4 turns, `true_dragon_form` at will and outside battle (`rpg/wyrmform.js`, game.js `tuckDragons`: `c.dragonOut` wanted, `c.dragonTuck` folded away indoors and in settlements); the battle view swaps the body (`battleview.js swapForm`), and co-op sends it (coop.js charSig). `tests/wyrm.test.mjs`. **Mentors, the machinery**: 109 records in `js/data/mentors.js` (who, where, routine, which test), their grounds in `js/world/grounds.js`, their words in `js/data/mentors/*.js` spread into `js/data/mentorwords.js` (written so far: the 16 base mentors, `base.js`; the format is at the top of `mentorwords.js`), the people in `js/sim/mentorfolk.js`, quests, trust and passing in `js/sim/mentors.js`, the talk in `js/game/mentortalk.js`, the Mentors page in `js/ui/mentorpage.js`. **Their tests**: the rules without a screen in `js/sim/trials.js` (hold, stealth, heal, rhythm, marks, calm) and `js/sim/puzzles.js` (riddle, read, tempt, make, command, trade; words in `js/data/trialwords.js`); the screens in `js/ui/trials/` (`frame.js` the frame and its cards, `screen.js` the base, `field.js`, `quiet.js`, `mind.js`, `table.js`), drawn on `js/render/trialstage.js` with `js/render/trialprops.js`, styled in `css/trials.css`; mode `trial` in game.js; a duel is an ordinary battle. A mentor's record's `asked` keeps riddles from coming twice. Every one must play well on a phone, upright and sideways. **Guests' own trees** (Frieren, Trap Trick, Rudeus, Rimuru) are settled in the plan: up to three true awakenings each, a summon (her cat, his Tempest Dragon) having a line and an awakening of its own. All 16 base mentors and all 48 of the advancements have their words now (`data/mentors/{base,fighters,schemers,listeners,makers}.js`). **Frieren and Rudeus teach too** (the owner: "freiren should be a mentor for an appropriate class. so should rudeus."; `data/mentors/guests.js`): Elemental Mage beside Fluder, Sage beside Osric Blum, ids `gu_*` with `cls` in `data/mentors.js` (use `classOf(id)`, never the mentor's id as a class id; `mentorsOf(cls)` for all who teach one). **Quick lessons** (the owner: "youll pay a hefty fee in order to quick-learn the class"): in an online world, while a guest is with another player, the request board sells their class for 5 platinum and its awakening for 20 (`sim/mentors.js` quickOffers, `ui/coopui.js` lessonBoardHTML). The 45 race mentors have theirs in `data/mentors/kindred1.js` to `kindred3.js`, so all 111 speak. **Brain, Sebas, Remedios and Neia have their places** (`sim/mentorhomes.js`: `homeOf(S,id)` says where the story has them now and in what state, `settleMovers` keeps their records in step; `m_brain` is Brain before or without joining you, `S.npcs.brain` still means the companion): Brain on the hill above the cave till day 11, broken at Gazef's house from day 14 until three errands or day 58 mend him; Sebas a butler in Re-Estize days 12 to 57, then on the Ninth Floor; Remedios and Neia at the Order's house in Elmsport, in the north with the war. What changes in their words is under `states` in their word files (`wordsIn(id, state)`). The city tests pass with the switch on as well as off. **The story's clocks on the others are in** (`homeOf` covers everyone; `LEAVERS`, `capitalShut`): the five of this game's own in Re-Estize worry from day 170 (`states.worry`), can be asked to leave at trust 60 (`n.leaves`, on the shared record), and are in E-Rantel from day 238 (`states.road`, then `states.exile` once the city has fallen) or die with it on day 252; Blue Rose's three are gone at the fall unless one is with you; Gazef dies; Gondo (`runes`) and Fluder (`shut`) teach on elsewhere. `M.newDay` / `MT.newDay` find once a day who is lost, write in the Journal what the world lost, and drop errands that cannot be done (`cutOff`, `questCut`, `wake.instead`); `data/mentors/signs.js` holds what people let slip beforehand. What each mentor looks like is `data/mentorlooks.js` (93 of them, this game's own; those of the story keep their likeness): a build, clothes in this game's armour kinds, and `worn`, a list of pieces drawn on the finished person by `render/worn.js` (hats, scarves, shawls, aprons, medals, a tray of buttons, things on a belt or in a hand; `op` borrows any of `evolve.js`'s, and the set pieces come from `setgear.js` `KIT`). A staff of somebody's own is a look's metal `top:<kind>:<colour>:<wood>` (`render/stavetops.js`). They come to a test in their own clothes, their body showing what the class made of them, with the weapon they are always seen with (`look.own` in `entities.js` lookForChar; `dress` in mentortalk.js). `tests/mentor_looks.test.mjs`. Companions' sets (`data/follows.js`; Clementine also has Cleric, from her saint in Mass for the Dead) and the world's old classes on their new road (`roadOf`, `takeClasses`) are in, with battle traits, AI roles and auras for the new classes; with the switch on `tests/pghouse.test.mjs` still fails. Still to do: guests, player-made people, saves, creation, and the changeover.
- **Rimuru's swords use Intelligence (#381).** Owner: "Sword weapons, when equipped with Rimuru, use the intelligence stat
  instead of any other stat that they were using before", after auto-equip kept giving him Strength weapons. `swordMind(c)`
  (js/rpg/character.js; anyone with `tempest` levels) makes a weapon with `sword: true` (shortsword, longsword, greatsword,
  katana, main or off hand) take both its accuracy and its damage from Intelligence, and counts him as trained with it.
  Auto-equip read his classes as a Fighter's and rated him a Defender; he now gets the `spellsword` profile (js/rpg/autogear.js:
  spell power, then the blow), whose `sword: true` keeps to swords while one is in hand (since #400; it used to draw one whatever he held). Another profile picked by hand lifts that. The item card says "Damage uses Intelligence (Rimuru)" for him.
  Test: rimuru.test.mjs.
- **A staff strikes with Intelligence (#380).** Owner: "staff weapon damage should be based on int". `derived`
  (js/rpg/character.js): `w.kind === 'staff'` makes `statMod` the Intelligence modifier (so `atkFlat` and `patk`; accuracy
  stays Dexterity), whoever holds it, a cleric or a monk too. `itemStats` says "Damage uses Intelligence". Wands are as they
  were (Int or Wis, your casting). Maces use Strength: Wisdom was tried for a few minutes and taken back at the
  owner's word ("if maces arent only for healing then revert that change"). No weapon type is a healer's own. tests/itemstats.test.mjs.
- **Asked as it happens, never before (#379).** Owner: "from now on, when an event is scheduled to happen and the player gets
  a pop up about it and teleported to it, it should be when the event happens, not an hour beforehand or anything." A rule for
  every event, now and to come:
  - `dueSoon` (js/sim/director.js) gives an event only from its opening (the first beat of its `LIVE` entry in
    js/sim/live_events.js, `m` minutes before the turning point `ev.t`). There is no lead any more (no `lead:` in a def).
  - An opening is at most `OPENING` = 30 game minutes (js/game/live.js), and somebody is on stage in its first beat, at the
    place the player is set down (`stand`). tests/events.test.mjs checks every event for it.
  - `Live.go` is instant and turns the camera to the event. `Live.timeOf`: come late, and the turning point moves with you, so
    it plays from its first moment (one with `ev.late` that is past its turning point is found as it stands).
  - Decide later: it waits `DECIDE` = 60 minutes from when it was asked (`undecided`, `heldFor`). In a shared world the host
    holds it as long for the others (`heldForOthers`, js/game/coopstory.js `others`).
  - A rest (`rest`, sharedSleep) is broken off the minute something begins (`storyDue`, advanceTime's `storyWakes`).
    `chronicleNext` waits until the opening itself.
  - God battle and other cine events: asked only while playing; brought by the Chronicle, the scene plays from its start
    (`cineWorld.brought`).
  - hamsuke was rewritten for it: the party is at the herbs by the hollow when you come, not walking in for three hours.
- **The Tomb at full strength (#378).** Owner: "Include all of their kit from the anime, manga, light novel, and video
  games that they've been in... All of the Tomb of Nazarick needs to be at its strongest. Period." `js/data/tombkits.js`
  (data only): `TOMB_ABILITIES` (each marked `tomb: 'story' | 'mftd' | 'own'`; mftd = *Mass for the Dead*),
  `TOMB_KITS` (stats, add, drop; laid over monsters.js records), `TOMB_SUMMONS`, `TOMB_LOOKS`. `js/rpg/tombarts.js`
  (Battle mixin): `taSave` (Time Reverse, Hermes layers; `u.uses`), `taReturns`/`taParries` (Counter Arrow, Parry),
  `refitCarried` (the lance's drain; call it whenever `u.carries` changes), `taQuick` (AI's free arts), `SUPER_CAP`.
  Statuses `eclipse` (read by `slayOdds`), `mist`, `mdef_down`, `dimlock`. No collab games; nothing found for *Escape
  from Nazarick* or *Lord of Nazarick*. The Noon Sentinel has its own `noon_javelin` now. tests/tomb_full.test.mjs.
- **Ranked Ladder: every house bout is really fought (#377).** Owner: "How you judge a match is playing the match out
  ... they have to be simulated. But definitely not based on level". The odds are gone (`pgOdds`, the hourly cron's
  round, `pg/worlds.json`). `server/worker.js`: `pgRounds` only counts what is owed (`owe` on a house row, at most
  `PG_OWE_H` hours' worth); `pgHand` picks a batch; `POST /pg/chores` and `/pg/chores/result` (batches; the single
  `/pg/chore` pair stays for games not reloaded); `pgDue`. `js/game/pground.js work()`: a background loop while the
  game is open (every 5 s it looks; 5 bouts a batch; rests as long as each took; one a minute without threads).
  `PG_SEASON` 3 resets only house rows (from season 2; `houseAt`). The Tomb's four had 62-40 from dice; in the real
  battles tried they won every one. Never bring odds back. Tests: pgworker, pground.
- **Foresight can be saved from Ainz, and join your guild as a group (#373).** Owner: "The foresight can only be the
  whole, the entire group of foresight ... only after you save them from Ainz ... If you defeat him [as a fighter],
  then Ainz will reveal his true self, and then you must fight him again. And if you beat him ... Ainz won't be killed.
  He'll just be defeated, and his guardians ... all going to want to attack you, but he will hold them off, and he will
  take interest in you ... he will spare the foresight, and he will teleport all of you outside of the tomb." A servant
  of the Tomb: "tell them to back away ... a very low percentage", "some people upset that want to fight you", "You must
  have a tremendous amount of favor to bargain with Ainz", "you cannot challenge Ainz if you have this."
  - **The owner's own exception to the canon-scenes rule:** these scenes with Ainz and the Guardians on screen were asked
    for. The words are this game's own. It is not leave for more of them.
  - `game/raid.js`: `ainzFighter` (MONSTERS.ainz_warrior) then `ainzHimself`; `againOpts`/`breather` between them;
    `won`, `interest`, `bargain` (`FREE_FAVOR` 500, no chance in it), `asideAfter`; `afterword` asks through `game/owed.js`.
  - `game/scenes.js`: `workersTurn`, `workersUpset`, `workersTurned` (flag `workers.turned`, outcome 'turned').
  - Flag `foresight.owe` is what makes them ask. Hired away or warned off in Arwintar: alive, no `owe`. The old "ask for the
    girl" and the odds of a plea are gone; `arche.spared` is still read for old saves.
  - Tests: workersraid (the hundred days before the raid are lived once and copied), recruits, completion.
- **Shalltear's Einherjar stays until it is killed, or she is (#376).** Owner: "Shalltear's clone skill ... should
  stay on the field for as long as it's alive", and "If Shalltear dies, then the clone dies as well."
  data/abilities.js einherjar: `summon.turns` 5 -> 99 and `bound: true`. 90 turns or more is the whole battle: those
  are no longer counted down (they were, so after ten turns any of them vanished with its summoner), and they outlive
  whoever called them unless `bound` (rpg/combat.js). Test: canon_kits.
- **The Swords of Darkness can join your guild (#372).** Owner: "Swords of Darkness will only want to join you if you
  have not only a guild, but you must also have property ... they will only join if you catch them ... fighting
  Clementine or Khajiit ... you can kill Khajiit there. The Swords of Darkness will thank you, and after this whole
  event passes over ... they'll ask to join you."
  - `game/owed.js`: `TEAMS`, `owes`, `lack` (guild, and `EST.has` land), `ask`, `welcome`, `join`, `check` (from
    game.js, by day, in the open). Foresight is in the same table for #373. Flags: `swords.saved`, `swords.owe`,
    `swords.told` (something was missing), `swords.asked`. In co-op `swords.owe` is each player's own (coopsync OWN_FLAG).
  - scenes.js `s_ambush_bareare`, `s_khajit_bareare`, `s_empty_bareare` (Nfirea dead or with you): `putSwords`,
    `swordsUnits` (RAID.foresightUnit: no npcRec, so they take no share of the XP), `swordsThanks`. The live event's
    beats (live_events.js `clementine`) put them in the street two minutes before.
  - data/story_recruits.js: peter, lukrut, ninya, dyne with `world: true` (people already in the world: they keep that
    look, entities.js `worldLook`) and `join` (what they remember). Hired away = alive, but not recruitable.
  - A held event is put to you from when it stopped waiting (director.js `dueAt`, `S.eventHeld`).
  - tests/swords.test.mjs. Completion counts the four; missed if you were not beside them.
- **Wonderland lasts 5 rounds, and not once a battle (#375).** Owner: "Wonderland skills should last 5 rounds. And the
  one that, makes all opponents slowed ... is not once per battle. Only ... instead of dying, she goes to her Wonderland
  world ... just keep that once per battle. ... I'll let you determine what the cooldown should be". `WONDERLAND.rounds`
  5, the skill's `cd` 10 counted from the opening (5 rounds up, 5 away), `uses` gone. Both go by `battle.round`
  and not by her turns (she takes several to a round): `tkDom.from` is the round it opened in, and an ability with
  `cdRounds: true` waits by rounds (`u.cdFrom`, combat.js act and startTurn). Paradox is as it was. Into
  the Wonder Garden (she alone steps out for a turn, cd 5) is not the domain and is as it was.
- **A long fight hits harder (#374).** Owner: "New rule in battle: after 40 rounds, every 5 rounds damage will be
  increased by 15%. This goes for everyone on the battlefield." Then: "the damage
  increase should be after round 20 ... it should still be 15. Um, at round 30, the skip button will be available
  instead of round 40." (`SKIP_AFTER`, game/battleview.js.) `RAMP`/`rampAt(round)` (rpg/combat.js): 1 up to round
  24, then +0.15 at 25, 30, 35... (added, not compounded), read live as `battle.ramp`. Applied once, at the top of
  `damage()`; a share of a blow already dealt (arc, Wings of Ruin, guardians' pull/contempt/redirect) passes
  `grown: true` so it is not grown twice, and `execute` skips it. The forecast (note "Long fight +N%"), battleai's
  sums and the danger rating's paper fight (threat.js) multiply by it. `countRound` emits `{type:'ramp', pct}` → battleview banner; `.bt-round .grow` shows it.
  tests/longfight.test.mjs.
- **The arenas are apart from the world (#371).** The owner: "In the arena, all arena modes, everyone is on a fresh plate.
  They're all healthy ... that shouldn't stick to them in the real world." Replaces "Arenas heal everyone after a fight".
  A fight with `meta.arena`: `Game.startBattle` builds your side inside `CH.whileFresh` (character.js: every one of the
  party fresh while the units are made, then put back as they were), so the characters themselves are never touched;
  `endBattle` copies no HP/MP/SP or wound back (`sport`), pays back experience spent on spells (`meta.xpWas`), and keeps
  the horse, a team out with you, commissions and hired teams from being hurt by it. `threat(..., { arena: true })` sizes
  you up fresh. Co-op: the others' kits are freshened as they come in (startBattle, `coopbattle.js gotJoin`). The ladder:
  `pground.js partyKit` and `sideUnits` use `CH.freshen` (a wounded entrant used to fight at 80% HP). Items and charges
  used on the sand are still used. Tests: `tests/arenaapart.test.mjs`.
- **Momon's trip, seen from the hollow (#370).** The owner took "Go there now", rode on to the hollow and found nobody at 11:10:
  "Where's the Momon event?" The Chronicle had put them down at Carne an hour early without a word, and the party was 90
  blocks behind them in the trees. Now (`js/game/live.js`): (nobody is put anywhere early any more, #379) `pointOut` says where the one it follows is, with a gold arrow and dots on the mini-map (`js/ui/minimap.js`); an event
  put off, turned down or left is put to you again when you come to its place while it lasts (`came`, director.js `cameTo`).
  A rewind (`coopvote.js`) also forgets what you turned down after that dawn, and keeps `hamsuke.player` while Hamsuke serves
  a player (Momon still comes, and finds an empty hollow: he does not know).
- **Characters speak up in battle (#369).** The owner: "During battle, I want characters to feel more alive as well. When they
  take damage, they can, this doesn't have to be every time they take damage, but over the course of the battle, they can
  spatter some lines." `js/data/battlelines.js` has the lines by moment (start, hurt, hard, low, close, dying, fallen, back,
  last, win..., and out/mate for bouts): COMMON, TRAIT_LINES (data/personality.js traits), OWN (story recruits and guests; each
  must have every moment, the test checks), KIND (foes), NOISE (beasts, mindless dead), SILENT (the Tomb's named people: no
  words of ours in their mouths). `js/game/battletalk.js` (BattleTalk, `v.talk`) hears each event as playOne shows it and
  returns who says what; it emits no event and uses no roll of the battle, so co-op and results are untouched. The view shows
  it with `speak` (a bubble that lasts by its length in real seconds, not battle time). Setting `battleTalk`. Text only: voiced
  lines would cost ElevenLabs credits, and need the owner's OK first (#249).
- **Every skill and spell has a look of its own (#368).** The owner: "we need an upgrade in how skills visually look,
  skills, spells, and everything. A lot of them share this very placeholderish, genericish, small animation", "Just like how
  they are in the anime. Or in a light novel", and for the rest "you can come up with appropriate renditions of your own...
  in theme with Overlord." Three files: `js/data/spellooks.js` chooses (lookOf(id, ability) → form, el, circle, rank, seed; SIGN
  is the hand-made list, the story's ones marked), `js/render/forms.js` has the pieces (class Forms over VFX: circle, dome,
  column, shell, ball, spikes, fall, meteor, dragon, clock, heart...; textures and shapes are made once and shared, only
  materials are thrown away), `js/game/spectacle.js` (class Spectacle, `v.spec`, one per battle) plays them: `f_<form>` for
  magic, `m_<form>` for blows, `shot` for bows and guns. Each returns when the blow lands, so the numbers come with it;
  what lives longer is left running in vfx. `ab.hits === 'missiles'` keeps one missile per blow (actCtx.lands). A new form
  needs its method: tests/spellooks.test.mjs checks that every active skill's form has one. `renderer.dusk` (0..1) darkens
  the world at the end of updateEnv; `spec.lamp` is one point light, there (dark) for the whole fight so that no material is
  built again. Setting `spellFx` (Spectacular/Simple); Simple is the old code paths, untouched.
- **Wonderland is a place the fight moves to (#367).** The owner: "i wanted it to be like a domain expansion, literally we
  are teleported to her wonderland and fight there. there should be a cinematic cutscene and everything." `js/game/domain.js`
  (WonderDomain, owned by the battle view). trickery.js tells the view with `dom: 'open'` on its phase event and `dom: 'close'`
  on its ground event; the rules are untouched. The garden is Trap Trick's own (assets/tt/garden, TTStage), grown by
  `gardenScale` and stood LIFT (1500) metres over the world. `v.lift` is added in `wpos`, so models, effects, shots and
  clicks all go with it; `shift()` moves what was already placed. renderer: `away` (the world's chunks not drawn) and
  `scenery` (a function run last in updateEnv: the twilight). `boardOf(grid)` is the chessboard, pure and tested. In land.js a
  piece's `fine` caps its level of detail. battlecine.js: `scene()` and `cut()` for a scene's own shots. A setting,
  Settings → Battle graphics → Domains: Full or Simple. Another domain can be made the same way.
- **Clutch-moment camera in battle (#366).** The owner: "impressive camera angles, dynamic, cinematic. It's got to be in
  clutch moments where it could be anything... when a character is just gonna die, or when a character is gonna die,
  but they end up dodging, or they end up surviving, or they end up coming back... but not all the time because then
  fights would just take too long." New js/game/battlecine.js: `clutchOf(e, out, unit, {mode, cool})` reads an act's
  events ahead of drawing them (pure, tested) and names the moment (finale, fall, boss, revive, survive, dodge, big,
  kill); `BattleCine` (battleview.js `this.cine`) shoots it. playAct calls `plan` (a great skill first gets `gatherFx`
  and its name cut in, then `release` hands over to the moment it makes); onDamage/onMiss/deflect/onDeath/onRevive call
  `land` (slow motion, then a short hold); update() calls `apply` after placing its own camera and blends to the rig.
  `rigFor` tries both sides and higher up and refuses a place in or behind a block. Shots are on the battle clock ×
  `sc()` = √speed, so ×4 still shows them. CSS .bt-cinebars/.bt-cutin, body.bt-cine hides the bars and names. Setting:
  `battleFxOptions` (Settings → Battle graphics). tests/battlecine.test.mjs. This is stage 1 of the owner's "spectacular"
  request; next are Wonderland as a place the fight moves to (#367) and the look of every skill (#368).
- **One group at every level-90 site (#365).** The owner: "There's like you have two separate groups. You have the
  lesser group, and then you have where the boss is. That's not what I want. All of these, there should just be one
  big group. So combine both groups into one and do not remove any of their teammates." sim/quests.js marks every
  place whose members are all level 90 and that has more than one group `together` (the 24 reliquaries, the 4
  keepers' chests, the coffer's 3 chains; savior_warden was one already). game/entities.js syncLocations builds one
  pack from all its groups still standing (each still sized by the world's difficulty as before), guardian first,
  at the guardian's ground, `show` = all of them (packSlot: three abreast past four), with `gis` = the group
  indices; game.js marks all of them beaten in S.locKilled on a win. The data keep their two groups, so a save with
  one beaten before keeps it beaten. Tests: tests/onegroup.test.mjs, tests/savior.test.mjs; checked in the browser
  at the Sundered Throne (6 at once, plus the king's Cinder Crown in the fight).
- **Hamsuke stays outdoors (#364).** The owner: "hamsuke is blocking the way of my other guild mates and they cant get
  out. hamsuke is too big for buildings. she should always be outside". sim/npcs.js `tooBig(n)` (NO_DOOR models:
  hamster, horse, soul_eater and the dragons; or look.scale 1.6 and up): resolveAnchor sends her bed, home, work,
  tavern, guild and labour anchors outdoors (`outdoorsBy`: on your land the yard strips in world/estate.js
  meta.estate.yard, north or south by the building's side of the main road, spread by id; elsewhere 3 out from the
  door and 4 to the side), and sleepPlaces gives her no bed. game/entities.js updateCompanion: in the party, while
  you are indoors she waits 3 out from where you last stood outdoors (entities.outP) and 4 to the side. Tests:
  tests/toobig.test.mjs; checked in the browser with a barracks and a workshop on the land.
- **Trap Trick's skill tags and descriptions match battle (#363).** The owner: "fix all of her skill descriptions/tag
  descriptions so that they are accurate" (Heart Mend's tag said Healing power, its text Trick power). data/abilities.js
  powerName now follows combat.js spellPower (school trick first: Trick; song: Presence), and the heal tag uses it; a
  test in tests/traptrick.test.mjs checks every ability's power tag against spellPower. Her abilities (data/trick.js)
  take `aim` (replaces the reach tag where the usual words would be wrong), `facts` (extra tags) and `odds` (adds the
  Trick power vs Magic Defence note); `longThrows(ab)` in data/trick.js is the one Long Throw rule, used by combat.js
  abilityRange and the "(7 with Long Throw)" range tag. Descriptions corrected: Magician's Deck (crits: spades and clubs
  only), Deal Fate, Hex Card, Hat Trick, The Prestige, Marionette Strings, Juggler's Volley, Grand Finale.
- **Trap Trick takes only her own classes (#362).** The owner, on her Character screen, which offered Shaman, the
  Spiritualist and the rest beside her Magician: "remember when i told you that trap trick uses her own classes, not
  the generic ones for all races? you still gave her the generic classes too,in addition to her own classes".
  character.js classBar: for c.id 'trap_trick', any class whose `only` is not 'trap_trick' is barred ("Trap Trick
  follows her own tree"), so levelChoices drops it; classPlan already skipped barred ones. sim/traptrick.js
  ownTrapTrick(c, alone): a build with levels outside TRICK_CLASSES loses just those (their growth subtracted) and
  gets them back as pendingLevels; alone, she retakes them by trickNext. game.js load runs it on S.npcs.trap_trick
  (travelling, host only) and S.companions.trap_trick (Journal note). Tests: traptrick.test.mjs (two new).
- **The guild's Base tile travels to your land (#361).** The owner, on the Guild tab with the seat on the land: "i
  should be able to travel to my base from here. you dont even need to make a new button. you can use that button
  "your base"". ui.js tab_guild: when the seat is 'estate' and g.landTripProblem() is null, the Base tile's sub-line
  reads "tap to travel there · N hours" and a tap calls g.goToLand(); otherwise it opens the base's pop as before,
  with the reason (not on the land itself). Checked in the browser: the tile read "tap to travel there · 6 hours",
  and a tap put the player on the land 6 hours later, with no page errors.
- **Shots in the back from afar (#360).** The owner: "does the battle ai know that ranged weapons can still do sneak
  attacks without having to walk up behind the target to do it? because i see my aisha walk up behind the target so
  that shes adjacent to them and then do her sneak attack, even ehough shes holding two ranged weapons?" and "like
  aishas whole thing is that she wants to attack them from behind which she is doing, but shes walking right up to
  them instead of keeping her distance". The from-behind bonus (combat.js attackCalc, flank 2) counted only next to
  the target, so Auto walked a gunner up beside its back for it. Now combat.js sideOf counts a weapon's blow from
  afar by the angle from the way the target faces (eight 45° slices, as the eight cells round it), and Auto shoots
  from behind at range; battleview approach prefers the cell further off for a ranged weapon. Reproduced with a
  level 20 to 90 gunner with two pistols against ogres facing away: before, she ended beside them; now she stays 4
  cells off and her shots land "From behind". Tests: tests/battleai.test.mjs.
- **The guild's quest board flat on its wall (#359).** The owner: "this request board is floating in the air and
  facing the wrong way" (E-Rantel's Adventurers' Guild, by the wall at 781,664). The board is 2 x 2 tiles on the
  wall at z 666; behind its lower tile at 782,28,665 is a window, and world/props.js propShape counted only opaque
  blocks as a wall, so that one tile turned to face the glass: its back to the room, standing out 0.85 m from the
  wall. Now glass counts as wall, and a prop of several tiles (stack) scores its facing with the tiles beside and
  above or below it, so the whole board faces one way. Seen in the browser before and after. Test:
  tests/props.test.mjs.
- **Finding Trap Trick in Thistlewick (#358).** The owner: "i noticed that if trap trick is roaming around in
  thistlewick, theres no way for the player to see her". Checked in the browser in her town and at the Academy by
  night: every roof and desk perch can be seen from the streets or rooms (a 2 m grid of standing spots against
  ttnight.js clear()), looking at her starts her scene, and she lands beside you. What was broken: the People screen
  printed her haunt as a raw key ("tt_academy", "tt_town"), so "Thistlewick" read as the town while she was mostly
  at the Academy, a separate map east of it (6 of her 8 Thistlewick nights). Now sim/traptrick.js ttWhere names the
  place in words, by night and by day (TT_HAUNT_NAMES), and her tile's pop-up says where to look (TT_SEEK).
  game/ttnight.js own(): at rest on a ridge or wall she fans her cards every 9 to 15 s and a few flutter up (a cue
  from the street). Test: tests/traptrick.test.mjs (ttWhere).
- **The Tomb's fighters: their kits, all out, and instant death by levels (#357).** The owner: "make sure all tomb
  combatants have their real kits from the anime/light novel and that the AI knows how to use them. they should
  start every battle off with using all of best skills and spells and everything else. ... the higher level ainz
  is from the target, the more successful the instead death spells are (they have a % to to be successful)".
  - Kits are in data/monsters.js. Three new records are in data/abilities.js:
    - despair_aura_v (slay 0.3);
    - frost_aura;
    - command_mantra (`below: 40`, checked in combat.js applyStatus and battleai.js landChance).
  - Albedo carries no shield, so she has no shield_bash.
  - **allOut:**
    - Set on the Tomb's own by TOMB_OWN in data/monsters.js, and by game.js startBattle for every monster in a
      meta.nazarick fight.
    - battleai.js bestPlan skips holdBack for them. In their first 3 turns (u.aiTurns, counted in runAI), super-tier,
      `uses`, tier 7+ and cd 3+ arts count ×1.35, except anything that silences its user (Perfect Warrior).
  - **Instant death:**
    - combat.js slayOdds = slay[0] × clamp(SLAY.even + SLAY.per × (caster level − foe level), 0, SLAY.top) × will
      (0.7–1.1), capped at SLAY.max.
    - trySlay and the AI's planValue both use it.
  - **Metamagic:** Twin and Triplet no longer copy super-tier spells, and the AI's metamagic value ignores them.
  - The workers' raid still toys with the workers (u.toying).
  - Tests: tests/tomb_kits.test.mjs.
- **Tournament freeze fixed (#356).** The owner: "i tried doing this tournament and clicked on put your name down and
  then the game froze for about 15 seconds". Cause: cupMatches fought 3 trial bouts (simulate) for every other
  match of a 16 draw at once, 21 battles, 3.5 s on the server and much longer on a phone; wagerCard did the same.
  - **Fix:** rpg/arena.js setTrialRunner takes a runner (game/trialpool.js: 2 module workers running
    rpg/trialworker.js). oddsFor returns null while trials are out; the UI shows "still setting its odds", and
    cupBet and wagerOpen refuse a bet until the odds are back. preFight also fights each non-own match ahead with its
    cupSeed into c.pre, and cupRound takes it from there.
  - **Wiring:** game.js setUI installs the runner, and ui.js refreshArena redraws the window quietly (ui.quiet skips
    the page sound) when results come back. With no runner (node tests) everything is synchronous, as before.
- **The Treasury raid (#354).** The owner: "If the player has the ring of ainz ooal gown then they should be able to
  teleport to the treasurey. The treasury should be guarded by a team of 4 of ainz' guardians, one of them being
  pandora's actor ... when they fight them, they need to leave pandora's actor alive and kill everyone else in the
  battle ... you can decline and continue the battle or you can spare him and end the battle ... if you have high str,
  high dex, and high cha, you can force him to let you pick out the one you want".
  - **Data:** rpg/treasury.js has the watch (treasuryWatch, always 4), the bargain (spare, pactGive,
    treasurePool, PICK_AT 40), and the Treasury lost (lose). It also has the hunters: albedoBeaten, releaseCheck and
    releaseDue for Rubedo and Gargantua; sebasHour and sebasDue for Sebas.
  - **The floor:** game/treasury.js is mixed into TombFloor. It spawns the watch, runs watchMeets (tomb.js toFloor
    calls it in place of the alarm for a hostile arriving in the Treasury), watchFight, pactMenu and bareVault.
  - **The battle:** meta.spare makes the fight stop for battleview.js spareAsk when the last foe still standing is
    the one to spare. u.spare is the side that would keep him alive: battleai.js gives no value for striking him and
    heavily penalises a blow that could kill him; combat.js stops counters against him and stops lingering damage
    from killing him.
  - **Albedo beaten:** game.js endBattle checks for it in any victory with meta.nazarick.
  - **Hunts:** nazarickPeriodic starts scenes.nazarickRelease and sebasHunt; nazarickHourly rolls Sebas's search.
    game.js sebasHere decides where he looks.
  - **New monsters:** pandora, demiurge, rubedo, gargantua (model gargantua_b) and sebas_dragon. invasion.js FOES
    pandora now fights as himself, not as Momon. New models: models.js rubedo and gargantua_b, and beasts.js
    sebas_dragon (SEBAS palette).
  - **Tests:** tests/treasury_watch.test.mjs.
- **Battle: an icon over the unit for every harm (#355).** The owner: "does festering/rot also have a debuff sign over
  the targets? because i havent seen it". game/battleview.js STATUS_ICON had none for Festering, Rot, Charmed, Blinded,
  Silenced, Taunted or the stat ups and downs, so they never showed; and Poison and Bleeding shared one drop. Now:
  Festering a cracked heart, Rot a crossed heart, Poison a bubbling drop; each tick-or-spoil harm has its own colour
  (poison green, bleeding red, burning orange, festering olive, rot brown, css/game.css .ust span.s-*). Harmful ones
  come first, up to six over a unit. New icons in ui/icons.js.
- **Ghost: the wisp no longer comes out through the clothes (#353).** The owner (screenshots of Aisha in the Robe of
  the Archmage): "ghost's "tail" sticking out of the clothes". render/folk.js ghostWisp drew the wisp as its own
  swinging 'tail' part from the hips, trailing 12 voxels back, so it went through the back of any robe, gown or
  tunic. Now people.js keeps `cover` in M.raw (a tunic's or a dress skirt's hem and its inner radii by height) and
  ghostWisp draws the part above the hem straight down on the hips (only where the hips are empty, narrower than the
  skirt), and only what is below the hem as the 'tail' part, trailing from there; the chains likewise. Under a robe or
  a gown to the floor there is no 'tail' part at all (extras gets 'tail' only when there is one). The looks row is
  now "Below the waist (hidden under a long robe or gown)". Tests: ghost_look (new: robe and gown hide it, leather
  and a man's tunic trail it, no tail to swing under the robe), races4 and looks now check the wisp in leather.
- **Ranked Ladder board: team portraits, twelve to a page (#352).** The owner: the leaderboard "just shows their
  names", "I should not be scrolling so much", "changed into portraits of the teams", "more compact". ui/pgui.js
  topHTML: the <table> became .pglb cards (rank, name, rating, W–L, lv, four 30 px faces), PAGE = 12 with page
  buttons (ui.pgPage; opens on your page), tap a card (ui.pgOpen) for the four bigger with names. Faces:
  your own row from S.pgDef's chars; a house row from houseTeam(id, S, g) via houseFaces (HOUSE_FACES cache, per S);
  a player's row from the new GET /pg/faces?k=a,b (server/worker.js; up to 12 player keys, reads each party file and
  returns pgFace of each of the four: id, name, race, sex, look, equip main/off/body/head/cloak, classes,
  preset/form/monster only), cached in FACES by the row's own `at`, so asked again only once it is put up anew;
  pground.js faces() never marks the tab old or busy (a save program without the route: initials stay).
  render/faces.js addFace(cv, make, seed, { still: name }): drawn once when on screen, kept by name (STILLS, up to
  400), so the board costs nothing after the first look. The rules paragraph is a <details>. tests/pgworker.test.mjs.
- **Pictures for build options (#351).** The owner: "not drawings, I mean actual voxel models. In game models", a bed
  for the dens, "a picture of a fully built manor. Even if the player hasn't fully built it yet." render/thumbs.js:
  picture(key) / fillPictures(root) for keys land:<building|palisade>, lair:<room>, guild:<room>. A PicWorld of a
  few chunks is painted (land: world/estate.js lotPicture(7, kind), the same finished() the land stands on a lot;
  rooms: 7x5 cutaways furnished with block props, LAIR and GUILD tables), meshed with world/mesher.js meshChunk and
  drawn with renderer.js's TERRAIN_VS/FS (now exported) by one offscreen WebGLRenderer, one picture per tick, freed
  8 s after the last. Images go to the Cache Storage 'pics-<PIC_V>' (raise PIC_V when a building or room changes).
  ui.js renderTab and menuhub.js boxShelf call fillPictures on what they draw; markup is <i class="bpic"
  data-pic="..."> (css/menu.css). About 0.25 s a picture on this machine's software GL. tests/thumbs.test.mjs.
- **Land: Hire workers; lair rooms share no cap (#350).** The owner asked for the lair's instant build on their land
  ("you hire workers and it's pretty expensive"). rpg/estate.js rushPrice/rushCheck/rush(S, at, now): `at` is a lot
  number or a work id ('palisade'); price RUSH (3) × the building's cost × the share still to build (min 100c);
  rush sets the job's `done` to now, and game.js landRush runs estateHourly so finishBuilds marks it standing with the
  usual journal, folk sync and redraw. ui.js landRushAsk: a choice() with the price and the date it would stand
  anyway; buttons "Hire workers: <price>, finished now" on a lot being built and on the palisade card. The owner also
  asked that every upgradable thing get its own upgrades instead of sharing a total: lair rooms were capped by the
  lair's `size` (3-6) against 12 room levels; digCheck and the Necessary gather check no longer use `size` (the field
  stays in LAIRS, unused), LR.ROOMS_MAX (12) is the Lair tab's "n/12 dug". Guild rooms already had no shared cap.
  Land: 24 lots for 48 building slots (sum of BUILDINGS max) is still a shared limit; asked the owner before
  enlarging world/estate.js. tests/estate_rush.test.mjs (3); lair.test and needs.test changed to the new rule.
- **Remove / Remove all (#349).** The owner asked for a Remove button per character in the Inventory tab, Remove all
  for the party beside it, and Remove all in the guild/lair section. game.js stripGear(chars) unequips every slot into
  S.inv (CH.unequip, so garment colours stay), skips `cursed` pieces (they break), redresses with redressed(c, true)
  and rebuilds the models once; gearWorn(chars) counts what it would take. ui.js: tab_inv row [data-strip] one (at
  once) / all (g.autoMembers('party'), asks via stripAll → choice, then backToMenu); tab_guild Members [data-stripall=
  guild] (S.guild.members); tab_lair [data-stripall=lair] (LR.members, wherever they are). tests/strip_gear.test.mjs (3).
  Also answered: releasing a member never returns gear (story characters keep it on the road; others take it with them).
- **World difficulty (#348).** The owner asked for Easy/Normal/Hard/Insane at world creation (solo and online),
  approved the plan, "one life on Insane", better rewards for the higher levels. rpg/difficulty.js holds the table
  (DIFFICULTY: foeHp/foeDmg, pack, easyAI, notice, ambush, xp/coin/rare, buy/sell, heal 'any'/'rest'/'bed'/'bed2',
  lose 'left'/'dead'/'oneLife', robbedHurt, fee, pouch, the `lines` the UI shows). S.difficulty (shared: coopsync
  SHARED depth 0); no field = Normal. Hooks: game.js startBattle toughens enemies and their summons (combat.js add)
  unless DF.friendly(meta) (arena, spar, unhurt, coopPvp, coopAway, sport); combat.js damage multiplies by src.foeK;
  battleai plainHit/expectedHit/threat and threat.js evOf count foeK, `easyAI` turns off smart(); a foe's wound is
  remembered as base HP (hpLeft / foeHpK in coachride, convoy, lonewagon); Game.threat toughens copies (arena,
  wager, gauntlet, spar and Zenberu callers pass sport). Group sizes: entities.js rollGroup and the location groups
  (seeded by place and group, same in every co-op game) and travel.js ambushParty(…, S) through DF.packSize (never a
  unique or boss). noticeRate × noticeK; journeyQuote and careers wagon risk × ambushK. XP/coin × xpK/coinK, loot
  rollLoot(rng, id, k) raises only chances under a third. Prices buyPrice/sellPrice. Wounds: daily heals only on
  Easy/Normal; fullRest(hours, bed) and wake() use DF.restMends; openRestCoop sets g.sleepBed / doze(bed). defeat:
  Easy alone = left for dead (25% coin, town); Insane alone = endLife (S.ended, saved at once, this device's
  LIVES_KEY registry). Saves carry life/lifeN/ended/diff in their meta; Game.loadBlock / load / loadState /
  soloSnapshot refuse an ended life or an older save of a live one; hostSnapshot refuses an Insane world with a life;
  inherit starts a new life. coopdeath: fee × diff fee, no pouch on Easy unless o.by. UI: creation step 5 picker
  (DF.pickerHTML), coopFoundWith picker, joiner sees the host's (DF.sharedDiff), System menu shows it and
  openDifficulty (never to Insane), coopvote kind 'difficulty' (never Insane), death screen "Your life is over",
  save rows with difficulty + reason + "Lives ended on Insane". tests/difficulty.test.mjs (12). Not escape-proof:
  closing the game in the middle of a fight on Insane goes back to the last save before it, as on any level.
- **Long skirts walk (#347).** The owner: legs came out through long dresses when walking. render/models.js
  SKIRT_STEP by people.js `raw.skirtK` ('long' = L.long; 'dress' = mid-calf; 'knee'/'mini' and trousers keep the full
  stride): long walk/run thigh 0.25/0.3 rad, knee 0.45 of it; dress 0.35/0.4, knee 0.8; the skirt joint scales out
  (sx, sz) by |sin| of the stride so the forward thigh stays inside. folkHumanoid rig exposes `skirt` (J.skirt) and
  `skirtK` (finish r.skirt). Split panels were rejected (seams gape, more draw calls). tests/skirt_walk.test.mjs
  rotates every leg voxel through 32 phases against the skirt's shell per height (32 bearings): worst ≤ 1.6 voxels
  above the hem for woman, man, bigwoman, big man in robes and a mid-calf dress (the old stride: > 8).
- **Clothes colours in creation (#346).** Dead rows (dye.mjs in SP listed them): hide (warrior, druid, shaman) is now
  a jerkin over a shirt in the Clothes colour with trousers in Trousers; chain (samurai) has padded sleeves in the
  Clothes colour below the mail (people.js L.padded); gi trousers take Trousers; silk 'fine' (bard): a woman's gown
  has sleeves/slippers in her colours, a succubus's silk is her revealing cut (stockings in Trousers). entities.js
  lookForChar: cloth robe/gi/silk takes look.dye, else look.shirt (the Clothes colour); a cloth dress takes the dye
  only if one is set; armour keeps armorCol. tests/creation_preview.test.mjs checks Clothes and Trousers change the
  preview for 7 race/sex pairs × every base class.
- **Turning the creation figure (#345).** `#ui > *` (pointer-events auto) outranked `.screen.create`'s none, so drags
  never reached canvas#game; css/game.css `#ui > .screen.create { pointer-events: none }` (the panel keeps auto).
  On touch the left 42% was the walking joystick: game.js moveEnabled is false in 'create' too. Playwright
  (SP/create_drag.cjs): desktop drag yaw 0 → 1.2; Pixel 7 touch centre and left both turn it; panel stays at the bottom.
- **Women of every race (#344).** The owner: women should look like women of their race without breaking it;
  succubi dress provocatively; beasts need no human hair. people.js `bigwoman` build (Sh must be x.5); folk.js
  FEM_WEAR (dress / gown / wrap / top / revealing / none) cuts a cloth woman's outfit by race, FEM_HAIR (automaton,
  doppelganger, death knight) may have hair; constructFace gives lashes and lips; bull women smaller horns, goat women
  no tuft by default (bafolk "Beard" row, None first). looks.js CLOTHES_ROWS names the rows per wear; randomLook picks
  her people's colours 75% of the time. tests/fem_looks.test.mjs (3). Designs are this game's own.
- **Day 1, a fresh start (#343).** coopvote: `rewind` vote with `arg.fresh` (honoured for Day 1's dawn only: carryOut
  sets `this.fresh`); tryRewind runs `g.freshChests(S.chests)` after applyWhole (the rewind's KEEP set keeps chests;
  this prunes them) and says so. Game.freshChests: drop empty chests and wild caches (WORLD_CHESTS by wildChestKey),
  except caches with a unique piece (canon or rarity 'world'); keep any other non-empty chest (could be storage).
  Chest fill skips canon items in `canonGot`. Fixed: tryRewind crashed (`store(null)`) on a device with no kept dawn.
  coopui coopAskVote('rewind') lists "Day 1, a fresh start: ..." after the dawns. tests/coop_fresh.test.mjs (3).
  Browser (SP/coopnet/fresh.cjs): host asks, friend votes yes → both Day 1 7 am; chests, cleared, arcsDone empty;
  Hamsuke (joinStory, guild + party) and a hired villager still recruited; no errors. For world K9F24 the user runs it.
- **Join by code: "Make a new one" (#342).** The card's join passes `fresh` (select present, value "") to coopJoin →
  `ui.fresh`. coop.js welcomed: with `bring` or `fresh`, no chooseKept questions (local, else the newest kept); if a
  character exists, one confirm (OK: new one / bring; Cancel: play it). On OK the old one goes `{t:'keep'}` to the
  host and is held in `this.setAside`; `started(m)` puts it (and m.kept, m.gone) into the new save before its first
  save, so nothing writes over it. coopui othersIn/playAs: kept characters show for worlds joined by code too
  (playAs joins by `S.coop.code`). Browser check (SP/coopnet/newchar.cjs): Cancel → Mira; OK → creation → Kael; host
  keeps [Kael, Mira]; Online card lists both; Play Mira → same who, coin 777, fighter 5; no errors.
- **Trust under every name (#341).** sim/npcs.js `trustOf(S, n)` (Rudeus: player.greyratTrust; Rimuru: rimuruBond
  trust+bonus, read without calling bond(); else n.trust; null when none) and `withTrust(S, n, line)`. Used for the
  talk header (`sub`) of ordinary people (npcMenu), Frieren, Trap Trick, Rimuru, roamers, children, commissioned,
  team-up, companions, and convo.js topicMenu. Frieren's/Trap Trick's recruit labels carry "· 15 trust"/"· 32
  trust" (tests match with startsWith). ui.js People tab uses trustOf. tests/requirements fails before and after.
- **Co-op: turns taken together (#339).** combat.js: `openTogether(u)` (called from next() in a shared fight) opens the
  turns next in line (readyNow: CT 100+, same sort) while each is a different player's, on u's side, controlled, not
  charmed; begins each (ct-100, turn++, countRound, startTurn) and keeps them in `b.open`. next() hands back the
  first open unit left before any new turn; endTurn drops the unit; `isOpen(u)`, `openUnits()`, `turnKey` (per-unit
  key for AI caches: battleai dps/dpsVs/summonWorth, bossrules bqPeal) and status `fresh: this.isOpen(t)` (combat,
  bossrules, racial, worship). battleHash includes open. battleview.js: in a shared fight advance()/afterAction play
  the player's own open unit (`ownOpen`, `playOwn`); `inFlight` stops a second order while one is on its way; an
  order applied for another unit sets b.cur to it, and a target/charge/items choice of mine is kept (`kept`,
  restoreChoice). UI: "Choosing at the same time as …" (.bt-together, css), open turns ringed and chipped ' now'.
  coopbattle.js: `together(b, uid, from)` lets the owner take a request for an open turn made before other orders
  (stale n) and pump play an open unit's order while that player chooses; idle Auto is per open turn (`cb.waits`
  Map keyed uid:turn). VERSION onw-coop-11 (lockstep changed: older games are told to reload).
  tests/coop_together.test.mjs (7); coopbattle 26/26. Two-player browser run (SP/coopnet/together.cjs): both
  opened together, B moved and ended while A had an item targeted, A's choice kept and used, hashes equal, no drift.
- **Co-op: wages, upkeep and income for players who were offline (#338).** game.js: the own parts of daily() are now
  `ownDaily(day, away)` (wages, HR.daily, creationsDaily with healer, careersDaily, GB.guildDaily, lairDaily(day,
  away), EST.estateDaily(..., {raids: !away})), setting `S.ownDay` (own, not in coopsync SHARED). `ownCatchUp()`
  (co-op only; null ownDay → set to today; ownDay >= today → nothing, e.g. after a rewind) runs the missed days
  (last OWN_CATCHUP_MAX = 30) with S.t set to each midnight and the journal captured, restores S.t, and returns
  `{lines, log}`. coopaway.js tick → `returned(g.ownCatchUp())`, which merges it into the "While you were away"
  summary. lair.js LR.daily ctx.away: no challenge, no raid. estate.js estateDaily o.raids === false: no raiders.
  Daily order change: CM.daily and injuries now come before the wages (no effect). tests/coop_ownaway.test.mjs (6).
- **Co-op: a party member's hires join the leader's fights (#337).** coophire.js: problem() no longer refuses a
  member ("Only the leader..."), only when the party has no room (`P.room()`, which for a member is its leader's free
  places); hire() sends `lead` in h.ask, gotAsk sets `P.asked` for that leader too; gotOpened calls
  `C.party.bring`. `unitsOf(j, ctx)` (standUnits uses it) and `memberStands(key, ids, ctx)` (on, stand, by===key, id
  in the kit's list; owner = key). coopparty.js: `hired()` = C.hire.placesTaken(); update() sends p.comps =
  active + hired; changed() allows room + free - hired; `bring`/`gotBring` (p.bring: the leader adds a player a
  member hired). coopbattle.js: kit() adds `stands` (contract ids, none in the Tomb); unitsFor (side 'ally', not in
  the Tomb) adds `memberStands` with the member's hint. Tests: coophire (3 new), coopparty (1), coopbattle (1); all
  coop*.test 157 pass. Docs: ONLINE.md (Hiring a player), README (Hiring players; not-finished bullet).
- **Sun icon on the HUD (#340, owner said "Yes, do that").** ui.js `sunState(c)`: 'weak' when a sunWeak race (Vampire)
  gets `CH.derived(c, {sun}).sunWeak` from `g.battleCtx().sun` (daylight, open sky over the player); 'hooded' when a
  head item with `disguise` > 0 is all that stops it; null otherwise (Daywalker/sunproof, shade, night, in battle).
  renderHUD shows `.sunchip` under the coin and `.sunmini` beside a weakened party member's name (SUN_SVG, an inline
  svg). CSS in game.css after `.lvlup`. Checked in the browser: noon → chip, helm → grey "Hooded", night → none,
  vampire companion → mini sun; no page errors.
- **After the fall (#336), the last piece of "work on the rest of the story".** director.js: `refugee_road` (day 256
  11:00, `{300,703}`, this game's own; scene s_refugee_road → refugeeFight/refugeeEnd, STORY.refugees, objective
  break; win → `refugees.safe`, karma +15, erantel +6; LIVE with a cart and six refugees (new presets `refugee`,
  `refugee_f` in models.js), robbers from the south; INVOLVES silver+ or servant; TURNS refugees). Told (vols 15-16):
  `elf_war` (262), `elf_journey` (266, sets `ainz.journey`), `elf_king_dies` (281: Decem Hougan outmatched by Ainz,
  killed by Antilene in his throne room, elven treasures taken; `elfking.dead`, clears `ainz.journey`,
  theocracy|sorcerer -10). LV bandit/mercenary/merc_captain. tests/after_fall.test.mjs (3; base save at day 255).
  The timeline now ends on day 281. `ainz.journey` is only a flag: nothing in the Tomb or E-Rantel reads it yet.
- **The Kingdom's war as battles (#335), the third piece of "work on the rest of the story".** Two fights on the
  borderlands map (the Kingdom itself is shut to E-Rantel's people during the war, so nothing is played inside it):
  `caravan_attacked` (day 234 16:00) now has `where {462,698}`, a scene (scenes.js s_caravan_attacked →
  caravanFight/caravanEnd, STORY.caravan in war.js, objective break) and a LIVE staging with two wagons (live.js `put`
  takes preset 'wagon' → `g.coachOnRoad(x,z,yaw,null,name)`, which gained a `name` param); win → `caravan.saved`,
  karma +10, erantel +8, and the chronicle/rumour say the drivers lived. New `border_crossing` (day 239 22:00, after
  kingdom_war, `{40,712}`): servant of the Tomb → STORY.crossing_tomb (march with a Death Knight and skeletons, break
  the watch, `border.marched`, nazarick +8); anyone else → STORY.crossing_watch (hold 50, skeletons then a Death
  Knight at 16 and a flank at 32, `border.watch_saved`, karma +15, crown +6). Sets `kingdom.crossed`. New `enaeurl`
  (day 244, told; `enaeurl.held`). kingdom_war's chronicle now says it names the day. LV gained skeleton_warrior,
  skeleton_archer, death_knight [35,35]. INVOLVES: caravan for iron+ or servant; crossing for servant only. TURNS
  caravan, border_watch, border_marched. Fixed the Carne herald's preset ('kingdom_knight' → 'knight_kingdom'; the
  old name drew a bandit) and its test list. tests/kingdom_war.test.mjs (4; runs the world to day 233 once and loads
  that save for each case, because three full runs to day 245 timed out). Browser-checked all three ways in.
  Canon (vol 14): the false start date and early crossing with word cut off; E-Naeurl. The watch, the lich, the
  places, the days and all the words are this game's own. Next: piece D (#336), the story after the fall.
- **The north of the Holy Kingdom as a place (#334), the second piece of "work on the rest of the story".** New
  `world/roble.js` (NorthGenerator, region `holy_north`, 224x224, seed 23): the Great Wall (`rn_wall`, gate always
  open, breach rubble after `holy.war`, shored with timber after `holy.freed`), Varrow (rn_house_0..7, rn_barracks,
  burn `holy.war`, rebuilt `holy.rebuilt`/`holy.freed`), the prison camp (`rn_prison`, during the war until
  `holy.camp_freed`/`holy.freed`) and the liberation army's camp (`rn_libcamp`, from `holy.war` to `holy.rebuilt`).
  `FIELDS` are the fights' grounds (wall, camp, front.watch/war/after), all flattened (0 blocked cells). Registered
  first in cities.js CITY_GENERATORS. Reached only from Elmsport: ui.js front tab "Ride north (two days)" ->
  game.js `enterNorth()` (2 days, `S.abroad.north = true`, borderlands S.pos/S.edits kept); the south edge exit ->
  `leaveNorth()` back to the Elmsport screen. Load: `S.abroad.north` -> `enterCity('holy_north', S.abroad.pos)`.
  People: cityfolk.js `buildNorthRoster` (remedios, gustav, neia; rn_wallcap + rn_wall_0..3 + rn_wallquarter;
  rn_vil_0..15; rn_quarter, rn_priest, rn_sergeant, rn_pal_0..3, rn_sol_0..5) and `northSettle(S)` (who is away,
  dead, a prisoner or a refugee, from the flags and the day), run on enterCity, on holy.*/sorcerer.* flag changes and
  daily. New npcs.js sched/anchor `camp` (n.campAt). Events: director.js `holy_wall` at(195,3) and `holy_camp`
  at(213,23) with a new `map` field (presentAt needs `G.city.region === ev.map`), `holy_rebuilt` at(242,9); no LIVE
  entries (the scene is the prompt, only on the map). scenes.js `s_holy_wall` (hold the gate yard ->
  `holy.wall_held`, garrison lives) and `s_holy_camp` (with Remedios and Gustav -> `holy.camp_you`; without you
  every 5th villager dies). war.js STORY `holy_wall` (hold 60) and `holy_camp` (break). Monsters/models: remedios 31,
  gustav 22, neia 12, holy_paladin, holy_soldier, holy_archer, holy_priest, wall_soldier. Venues: `front` (captain,
  sergeant; fights placed at FIELDS.front[phase]), `quartermaster` (travel.js CITY_SHOPS.holy), `chapel` (priest;
  TEMPLE_HEAL.holy, 20c, with its own title/text). convos.js remedios, gustav, neia. Milestones holy_wall,
  holy_camp. tests/roble.test.mjs (7). Canon vs own in EXPANSION.md. Next: #335 the Kingdom's war as battles, then
  #336 the later story.
- **The Third Battle of Carne Village (volume 9), the first piece of "work on the rest of the story".** director.js
  `carne_third` at(155, 10), `who: ['enri']`, wait 72. `needs`: `no_enri` / `with_you` / `no_troop` (no `carne.goblins`).
  The story run sets `carne.third`, `carne.goblin_army` and `barbro.dead`, and brings in the new NPCs carne_goblin_4..6
  (Goblin Strategist, canon; Redcap and Heavy Infantry, `late`). Alt: `carne.held` (set by the scene when you hold)
  means Carne stands, otherwise `carne.sacked`; `no_troop` also sets `carne.goblins` and brings in the troop.
  live_events.js LIVE/TEASE/INVOLVES. scenes.js `s_carne_third`, then `carneThirdFight` (`startWarBattle('carne_third',
  { horn, onEnd })`; it drops the live actors first), `carneThirdEnd`, and `carneBarbro` (Lupusregina; a servant variant).
  war.js `STORY.carne_third(S, o)` + `fieldDef(id, S, o)`. Waves take `side: 'ally'` (they come up behind our line)
  and `flank: true` (they come in from both sides). The objective is 'break' with the army and 'hold' 70 without it.
  LV rows were added for the goblins and militia. game.js `warForces`/`warThreat`/`startWarBattle` take `o`;
  `def.march` is the journal line; `o.onEnd` overrides warDone. monsters.js: goblin_heavy, goblin_bowman, goblin_mage,
  goblin_cleric, redcap, carne_militia (models.js presets of the same names). milestones `carne_gate` turns on
  `carne.held`. structures.js: the army's 10 tents east of the village with `carne.goblin_army`. Also fixed: Carne's
  goblin tents and campfire used to be drawn at the village's level, so the campfire was buried under the grass;
  they now stand on the local ground. Tests: carne_third 7/7, war 13, events, chronicle, milestones, models, monsters,
  coopstory all pass; completion fails as it did before (pre-existing).
- **Character sheet shows a vampire's sunlight weakness.** charsheet.js tab_char passed no ctx to `derived`, so
  `sunWeak` was never true there and its chip never showed. It now passes `{ sun: g.battleCtx().sun }` for you and your
  party (mode explore or menu): the chip reads "weakened in sunlight: −15% damage and defence" and the Damage/Defence
  numbers show the cut. Browser-checked at noon (shown) and 11 pm (gone).
- **Online characters can join other worlds and found new ones.** game.js `onlineChars()` (each on-device co-op
  save's own character + `othersKept`, dead left out) and `onlineSnapshot(id, who)` (a detached {player, inv, coin,
  learnedRecipes, t}; kept alts via `openKept`). coopui.js: one `brought` option list (solo optgroup + online
  `@i` values) feeds Join's `data-visitor` and New world's new `data-founder`; `read()` picks onlineSnapshot for `@`.
  `coopFoundWith(W, visitor)` asks the four guest boxes, then `coopNewWorld(cfg, W, visitor)`; newGame now takes
  `CP.visitor` without `CP.share`. Far (never-on-device) worlds' characters are not listed. tests/online_bring.test.mjs (4).
- **Vampire capstone: True Vampire, Daywalker, True Immortality.** (Owner's rule.) `true_vampire` is now `max: 1`, req
  vampire/blood_knight/blood_magus/night_stalker all 5, grants both old skills at 1. character.js `racialLine`/
  `lineMastered` (every racial class whose root is the race, at max) → knownAbilities adds `daywalker` (mods
  `sunproof` + immune `sunweak`; derived skips the sun penalty) and `true_immortality` (`immortal`). combat.js
  `riseImmortal` from `kill()`: death + revive events, full HP, statuses cleared to `risen`; `canUse` refuses all but
  `attack` while `u.risen`, scrolls too. Erase/Black Hole zero `immortal`. `trimTrueVampire` on load refunds levels
  over 1 as pendingLevels (with growth). Evileye's teamup kit swapped true_vampire 5 → blood_magus 5.
  tests/vampire_mastery.test.mjs (7).
- **Guest toggles back, and a fourth for Rudeus.** (The owner tried "no toggles" (4b6585cd9) and reverted it.)
  Creation step 5 has `data-greyrat` → `st.rudeus` → `cfg.rudeus` beside the other three boxes. newGame spawns him
  unless `cfg.rudeus === false`, and then sets `S.noGreyrat`, which loadState checks before its spawnGreyrat (a world
  without the flag still gets him on load, as before). Settings "Add Rudeus Greyrat permanently" calls
  Game.enableRudeus (clears the flag, spawns him). Tests: tests/guest_toggle.test.mjs.
- **Overclocked Core (Automaton's Unique race passive) reworked (owner's buff).** No longer a once-a-battle use with
  a shutdown: rpg/racial.js uqEndTurn, after a turn the automaton took (not `forced`, a lost one), OC_ODDS 30% of
  another straight after (`ct += 100`, `ocNow`: combat.js next takes it before anyone), up to OC_MAX 3 a round
  (`ocRound`/`ocN` against `this.round`). Each costs OC_COST 10% of max HP, and one that cannot pay it burns out and
  dies (owner's rule; `kill(u, null)`, Undying holds it at 1 HP); and Slowed (2 turns: the extra one and the next). The `uqAct: 'overclock'` case and its AI value are gone ('shutdown' kept in DISABLING
  for old saves). The Automaton racial class's own Overclock skill is untouched. tests/race_unique.test.mjs rewritten.
- **Rotting Bite (Zombie's Unique race passive): bare hands only (owner's nerf), counters count.** rpg/racial.js
  uqRot (split out of uqOnHit; also called from combat.js counterBlow and resolveOn's harmful laid-on hand): a physical
  blow at arm's length while `u.unarmed` (no weapon; wraps and knuckles count, as for monk skills), or any id in
  HAND_SKILLS (grabs, touches, palms, a pointed finger: Grasping Hands, Grave Grip, Gut Punch, Blight Touch at 4 cells,
  Chill Touch...), whatever is held and at any range. A weapon's blow and other spells leave none. data/unique.js text
  and README say so. tests/race_unique.test.mjs: sword no, fists yes, counters both ways, hand skills with a sword and
  at range, Magic Arrow no; every HAND_SKILLS id is a real ability.
- **The Pleiades arena team is always four battle maids (owner's rule).** game/pghouse.js: the Pleiades' Lupusregina
  slot has `standFirst: [solution, narberal]`, so while she is lent to Darkness (standing in for Hamsuke) Solution
  Epsilon takes her place, or Narberal Gamma if Solution is dead in that world; only with both gone too are they
  three. Both then fight on two teams, as the maids who stand in on Sebas's do. Aureole Omega stays out (no monster
  record; she never leaves the Tomb). tests/pghouse.test.mjs updated (four with Solution; Narberal; three).
- **itemstats.test test 1 fixed (it had failed since Raincheck was added).** Not a broken test: Trap Trick's umbrella
  (data/items.js tt_umbrella) has `reflect: 0.2` and `noFall: true`, both real (rpg/trickery.js tkReflectOdds,
  combat.js and game.js falls), but rpg/character.js itemStats showed neither, so its item window hid them.
  itemStats now has rows "Turns it back" and "Falls"; the test's SHOWN set has both, and a new test checks the rows.
  itemstats 9/9, traptrick 31/31.
- **The greater dragons (owner's request: a grander, bigger model for the evolved dragons).** render/beasts.js
  `grandDragon(M, P)` (P.body ×1.2/1.15/1.15, raised half-spread wings built with `tri` membranes, three pairs of
  horns, spine plates, spade tail; `P.metal` shines). Used by SPECIES frost_dragon variant 0 (Olasird'arc), by
  platinum_dragon (k 3.1, PLATINUM.metal), and by a played dragon's look with `grand` (game/entities.js lookForChar:
  race frost_dragon with `dragon_lord` > 0; beasts.js dragonPalette/dragonData). models.js dragonModel drops `grand`
  when Detailed models is off. The spine plates read every `topY` before placing any (measured as they went, each
  plate stood on the last and made a pole). About 60k triangles each (merged), against 26k for a frost dragon:
  tests/models.test.mjs allows the greater ones 65k and 3–7.5 m at scale 1, and checks they tower over the rest.
  Also fixed: the classic (Detailed off) quadruped table had no `frost_dragon`, so every frost dragon threw
  (`def.head` undefined) with Detailed models off. tests/grand_dragon.test.mjs. Checked in renders: Olasird'arc 5.3 m
  tall in his hall's look, Tsaindorcus 6.4 m, a played Dragon Lord 2.1 m at full growth (a young one 1.5 m).
- **Red Drop disbanded (owner's rule: no source shows its other members), `HOUSE_VER` 12.** CURATED `red_drop` and
  KINDS.red_drop are gone; `own: 'azuth'` (30) and `own: 'luisenberg'` (32) are SOLOS in the tournament pool. The save
  program marks a house row missing from a newer list `out`, so the ladder drops h~red_drop. tests/reddrop_cup.test.mjs
  test 1 checks it.
- **Red Drop, Azuth's Powered Suit, Tsaindorcus and Riku Aganeia, Rigrit, and a tournament that draws everyone
  (owner's rules), `HOUSE_VER` 11.** tests/reddrop_cup.test.mjs 8/8.
  - data/greyrat.js `SUITS.powered_suit` (×1.15 hull, 3 rounds, `noMp`, `fly`, `fire: 'frame_gun'`) and the art
    `frame_gun`. rpg/frames.js `suitOf`/`spec` (SUITS before the MK frames), `FIRE`, `drains`; a noMp suit boards at 0
    MP, has no upkeep, never ejects for MP. `c.suit` on a char deploys it (combat.js deploy). Flying while boarded
    (`wasFlying`). worship.js, battleai.js (boards a noMp suit at any MP), battleview.js, coopbattle.js checksum.
  - data/monsters.js `tsaindorcus` (88, `platinum_dragon` body, render/beasts.js PLATINUM) and `riku_aganeia` (75,
    preset). abilities.js `wild_magic`, `summon_riku` (uses 1, `summon.of: .85`, turns 80: a whole battle, and under 90 so it falls with
    Tsaindorcus, owner's rule; monsters.js `hollow` gives the falling line; combat.js `summonLevel` reads `of`).
  - pghouse.js: OWN `azuth` (fighter 15 + ranger 15, `suit`), `luisenberg`, `rigrit` (Red Drop as a team: removed, see
    above). Tournament pool: `SOLOS`, `poolDefs` (curated members, solos,
    generated teams' members; one key per person), `cupOut` (the world's story), `cupPool`, `cupSlot`, `cupFighter`
    (grown by `growChar`/`growMon` by the slot's g), `cupUnit`. rpg/arena.js `cupField` draws the pool within the
    band and ±`CUP_NEAR` (4) of the level, gladiators fill the rest; `cupBeat` counts `S.cupBeaten[key]` for every
    loser (your matches in `cupFought`, the rest in `cupRound`). The gauntlet is untouched (a test checks it).
    ui.js shows a house slot's `what` and its beaten count.
  - render/models.js presets `azuth`, `luisenberg`, `rigrit`, `riku_aganeia`; `magic_frame_azuth` (greyvox `MK.azuth`,
    no shield).
  - (itemstats.test test 1, `tt_umbrella.reflect`, failed before this work; fixed since, see above.)
- **The Kingdom's war as events, the Sorcerer King's protection, story deaths on the ladder, Enri's goblin troop
  (owner's rules), `HOUSE_VER` 10.**
  - sim/director.js: new `palace_visit` (day 103: `nazami.dead`), `caravan_attacked` (day 234), `royal_army` (day 250:
    `zanac.dead`); `kingdom_falls` now kills Brain (unless `brain.joined` or `S.npcs.brain`) and Climb (unless in
    your party), sets `ramposa.dead`, `renner.taken`, sends the Blue Rose away (`bluerose.fled`); `katze` sets
    `gazef.dead`. Chronicle text in each; journal lines for Brain/Climb if you knew them.
  - rpg/wards.js (new): `loyal(S, id)` (Enri, Nemu, Lizzie, and since #385 Nfirea, always; Renner after `capital_riot`; goblins after
    `goblins`; Hamsuke tamed; lake lizardmen after `lizard_second`; Gondo `gondo.sorcerer`;
    `dk_patrol_*`) and `raising(S, id)`. game.js `wardKilled(id)` (called by dialogue.js NPC/road fights, raid.js
    Tenmu, `uniqueKilled` for Hamsuke): Tomb folk → `nazarickFallen`; loyal → stance enemy, heat 100, huntDue,
    faction ≤ -60, `naz.wards[id] = {t, back}`; `nazarickPeriodic` raises them 24-48 h later. tests/wards.test.mjs 3/3.
  - pghouse.js: member `ward` (WARDS) and `first` (GOT_FIRST), `deadHere` for any member, `lent` (Lupusregina on
    Darkness is on no other team), team `since` (SINCE/notYet). Darkness: Nfirea `standFirst: [ENRI]`, Hamsuke
    `standFirst: [LUPUS]`. Gazef, Fluder, Sebas, Shalltear, Jaldabaoth `lead`. Six Arms and Zero `fate: 'sixarms'`.
    Four Knights: Nazami Enec (`OWN.nazami`, two tower shields, preset `nazami` in models.js/folk.js; not yet looked
    at in a browser) in place of Natel, who was wrongly there (a general, not one of the Four). New `goblin_troop`
    (carne_goblin_0..3, `since: 'goblins'`). pgui.js away text "not theirs" / "on another team".
  - Tests: pghouse 6/6, wards 3/3, kingdom_fall 10/10, events 23, war 13, clock 4, pground, pgworker, wteams,
    coopguild 9, milestones 6, nazarick_folk 6.
  - Open: the owner said an armour should work like Rudeus's Magic Armor, but not which (not the goblins'); ask.
    Offered: Pleiades as three while Lupusregina is on Darkness; the lead rule for Fluder/Sebas/Shalltear/Jaldabaoth;
    the Third Battle of Carne Village (the goblin army of the second horn) as an event (since built: `carne_third`).
- **Darkness and the Eight Fingers' leaders filled to four (owner's choice), `HOUSE_VER` 9.** pghouse.js: Darkness gets
  Nfirea Bareare (`{npc: 'nfirea', fate: 'nfirea', build: alchemist}`, level 6 from his sim/npcs.js record; `FATES.nfirea`
  = `nfirea.dead` or his record not alive; no stand-in, so a world where he died meets Darkness as three).
  `memberKey` now counts `npc` members, so he travels in `with`/`houseGone`. The Eight Fingers get one underling
  (`fill('eight_fingers', 20, ['skirm'], 'ef_underling')`: new `KINDS.ef_underling`, a human thief leaning to the
  shadow family, names of this game's own; `genPlan` now takes `firstF` for women's first names where a kind has
  them); row label "Of the Eight Fingers" (`genWork`). Tests: pghouse 5/5, pground 10/10, pgworker 18/18,
  wteams 12/12, coopguild 9/9. Told the owner: the Kingdom's fall IS in the timeline (director.js `kingdom_war`
  day 238, `kingdom_falls` day 252, background chronicle events), so the Brain/Climb rule fires there; offered to
  change it. Still unanswered: should Gazef (dies at Katze, day 160) leave the King's blades the same way?
- **Sebas's company after the fall of the royal capital (owner's rule).** pghouse.js `FATES`: once `kingdom.fallen`
  (director.js `kingdom_falls`, day 252), Brain is gone unless `brain.joined` (ever recruited; Cocytus kills him
  there in the story) and Climb is gone (Ainz kills him); either is gone on his own death too (`brain.dead`,
  `npcs.<id>.alive === false`, `climb.dead`). `away` = with you, fallen, or in `S.houseGone` (a challenge built from a
  defence's `with` list: pground.js `houseOf` now sets `houseGone`, not `gone`, which is a checkpoint key).
  `standIns` picks in order, no two the same, none in the team (Brain and Climb gone: two different maids, never
  Solution). `curatedTeam` returns `left` (with you) and `fell` (dead); pgui.js `awayText` says which. `withIds`
  now sends the fallen too (`brain`, `climb`), so the server needs no change. pghouse 5/5, pground 10/10.
- **A guest's party is disbanded when the guest is with you (owner's rule: "the whole team is disbanded", not three
  adventurers without them).** pghouse.js: the guest member has `lead: true`; `disbanded(S, T)` (a leader with you,
  or everyone) makes `curatedTeam` empty and puts the team in `emptyFor` (so `skip`, and a challenge from it is void).
  Brain's stand-in and plain members never disband a team. No HOUSE_VER bump (rows unchanged). pghouse 5/5.
  Owner: the parties are arena-only "headcanon fluff" (adventurers hired for the arena); in the world each guest still
  roams alone. Their cards say so; they are not world teams (wteams has only g01–g40). Keep it that way.
- **Curated house teams filled to four (owner's picks), HOUSE_VER 8.** js/game/pghouse.js. New member kinds:
  `{gen, kind, lvl}` (a house fighter by `genFighter(seed, lvl, role, kind)`, `KINDS.kingdom_knight` /
  `empire_soldier` force race, class, sex, names, kit and a class preference; seeds `${T.id}:${index}`), `{own, lvl}`
  (a story person built here from `OWN`: forced class levels with `c.paid = 0` then `payAttrPoints`, so attribute points
  are paid), and `stand: [...]` on a member (a stand-in pool used when that member is with you; `standIn` picks one
  not in the team from `pgstand:<id>:<g>`). Heavy armour comes from `bestOf(HEAVY, lvl)` (adamantite/steel/iron
  fullplate, tempered by level), never workUp, which turns fullplate into mithril/orichalcum (wc medium: no Knight
  class). Teams: `capital_raid` Sebas, Solution, Brain (stand-in: one of the five Pleiades not in this team; the owner
  said "a random battle maid that isn't already on a team", but all six are on teams, so it is the five not on this
  one, as told), Climb; `kings_blades` Gazef + 3 kingdom knights (~32); `fluder` Fluder 45 (mage/necromancer/
  summoner/archmage, this game's own) + Fog Knight (74 up) + 2 Empire soldiers; NEW `four_knights` Baziwood 28,
  Nimble, Leinas, Natel 27 (`leinas`, `natel` presets new in render/models.js, looks this game's own); `wanderers`
  removed; NEW `frieren_party` 73, `rimuru_party` 65, `rudeus_party` 48, `trap_trick_party` 20 (`guestTeam`: guest +
  front/heal/any adventurers ±2). Guests grow by their own paths in `levelUp` (c.id swapped to the real id while
  choosing, as class `only` checks c.id; the house Rudeus keeps id `rudeus` because MK frames check it): Frieren
  FRIEREN_PATH, Rudeus `studyNext` (now exported from sim/greyrat.js with `buildGreyrat`), Trap Trick `trickNext` +
  `spendTrick`. The generic fallback now prefers classes of the same FAMILY as the main class (Fluder stays a caster
  until the arcane classes run out). pgui.js card: "Y takes the place". Darkness and The Eight Fingers' leaders are
  still three each (asked the owner). Tests: pghouse 5/5, pground 10/10, pgworker 18/18, wteams 12/12, coopguild 9/9.
- **Every world has its own Ranked Ladder (owner's rule: "every world created day one, it's the world's ranked ladder").**
  Client: `ladderWorld(S)` in pground.js (`c.<S.coop.id>` for a co-op world, `s.<S.wid>` for a single-player one, `S.wid`
  = `S.created` in base 36, set lazily, the same on every device); `ProvingWorlds.inWorld(path)` adds `?w=` to every
  /pg request but /pg/trade, and on a world change drops st/bout/houseSent/asked. pgui.js text says "this world's
  ladder". Server (server/worker.js): `pgWorldDir(key, w)` → `c~<id>` or `s~<account>~<id>` (no/bad w: 409
  `PG_NO_WORLD`, "reload"); each world's files at `pg/w/<dir>/ladder.json` and `party/<key>.json`; `ladderInit` starts
  a new ladder in the current season with `hour = pgHour()-1` (no hours before it settled); `pgTouch` notes the world
  in `pg/worlds.json` at most every 6 h per isolate (`PG_TOUCH`; `pgTouchReset` for tests), worlds idle 30 days drop
  off (`PG_IDLE`); the hourly cron settles `PG_CRON_LADDERS` (12) worlds an hour in turn (`pgCronPick`), skipping
  ones with no house team; GET /pg settles the backlog when the ladder is behind; `/` gives `pgWorlds: 1`. The old
  shared `pg/ladder.json` and `pg/party/` are no longer read (kept in the saves branch's history); every world
  started fresh, defences must be put up again. Tests: pgworker 18/18 (two new: separate worlds, cron rotation),
  pground 10/10 (one new: worlds kept apart), pghouse, wteams, coopguild pass. README and docs/ONLINE.md updated.
- **Raincheck (`tt_umbrella`): reflect and no fall damage, to the owner's spec.** Item fields `reflect: 0.2, noFall: true`
  (data/items.js). trickery.js: `tkBrolly(t)` (the held off-hand item when it has either field), `tkReflectOdds(u, t, ab, id)`
  (0 for melee, heals/buffs/summons, World Item powers, friends, self, or while a reflection is already playing; else 0.2
  for shots: `kind 'ranged'`, `range 'weapon'` or plain Attack with `u.s.ranged`; and for any non-physical spell with power,
  statuses, slay or dispel), `tkReflects` (one `rng.chance` roll), `tkReflect(u, t, fn)` (emits `reflect`, sets
  `this.mirror = u` / `this.mirrorBy = t` around `fn`). combat.js: `resolveOn` rolls it per target after uqWings and
  re-runs the ability `resolveOn(u, u, …)`; `counterBlow` and `freeStrike` roll it for counters and Overwatch;
  `hostile(a, a)` is true only while `mirror === a` (so statuses roll resistance, debuffs go down the offensive path);
  `attackCalc` gives the mirrored blow 100% to hit and no flank; `kill` credits `mirrorBy`; lifesteal, execute, offhandBlow,
  uqOnHit and push skip `t === u`; `push` skips fall damage under `noFall`; forecast notes the odds. battleai
  `expectedDamage` scales by `1 - odds` and adds the reflected share to `out.risk`. battleview: `reflect` event (callout,
  spark, orb back to the sender). game.js: no world fall damage for the player holding it. Tests: 3 new in traptrick.test.
  Also: raceclass.js `FAMILY` now lists `cats_paw` (nature) and Rudeus's five job classes (arcane), which had no family
  (raceclass.test was failing). Still failing, left as found: requirements.test, where Rudeus's `silent_magic` 3/5,
  `earth_magic` 1/5 and `storm_magic` 1/5 grant spells above the tier their own caster levels allow.
- **Rudeus rebuilt in the game's voxel style.** His looks and suits were built on `classicHumanoid` (the old blocky body,
  big voxels); everyone else uses `folkHumanoid` (people.js, 2.4 cm voxels). New `js/render/greyvox.js` rebuilds all eight
  over the detailed body as CANON entries (`GREY_CANON`, merged into guardians.js `CANON`), keeping the contributor's
  colours and design. Looks: road cloak (hood, chest flap, satchel), academy whites (red stripe, badge, collar),
  grey coat, dark master mantle with a long cape; each has the ahoge, the gloved left hand, and the Aqua Heartia staff
  (`greyWeapon('aqua_heartia')`, through `CANON_METALS`). Suits (`magic_frame_one/two/three/zero`): plated bodies with
  bands, helms (MK I antenna, MK II rounded with fins, MK III crest, Zero horns), lit visors, thrusters on III/Zero,
  the gatling (`greyWeapon('mk_*')`) and own shields (`GREY_SHIELDS` in folk.js heldGeos). models.js `greyPreset`
  builds them when Detailed models is on and falls back to the old `greyModel` when it is off or on an error;
  `userData.spec` gives lod.js a classic far stand-in. holdWeapon now levels a 'gatling' straight ahead when ready
  or firing (before, it pointed up, on both bodies). His kit and mechanics are unchanged. Checked: pictures of all
  eight beside Frieren, Climb, Momon and the Death Knight; animations; a two-player fight with boarding, firing and
  leaving MK II (same battle hash on both screens, no errors).
- **Rudeus in two-player co-op, tested; one crash fixed.** Two browsers (host and guest, each with their own storage)
  through the local PeerJS/MQTT servers. These matched on both screens: his start spot, level and route, the intro (host-timed,
  `metGreyrat` per player), the talk lock ("busy" for the other player), Help with testing from the guest raising his level on
  the host, the host's study changing his look, recruiting by either player (the other gets "traveling with someone else"),
  the MK choice in `fellowBuild`, dismissal (back on his road, suit kept). In a shared fight, both when his owner starts it and
  when his owner joins someone else's: the suit unit, boarding, Stone Gatling, leaving, hull damage, the hull breaking with the
  20% shock, with `battleHash` equal after every order and no drift. Fixed: coop.js `myAvatar` threw on the first full avatar
  send that carried a follower (`withChar ||` skipped the `this.folSig ||= {}`), which stopped that frame's sync for the guest who
  had just recruited him. Not covered: a player leaving and coming back with him (the test's rejoin step did not reach the world).
- **Career and Lair in sections; quests fold.** menuhub.js `segmentize(box, key)`: each top-level `<h3>` in `box` starts a
  section, wrapped in `section.seg[data-seg]`, with a `.segbar` of `.segb` buttons on top; all sections are drawn
  (their body-level bindings keep working), only hidden. The open one is `ui.segOpen[key]`; a `menuFocus` target
  (`data-focus`) opens the section that holds it. tab_career calls it on `.career`. Quests: `.qcard.qfold`, the title
  `b[data-qfold]` toggles `.open` (kept in `ui.qOpen[id]`), which shows `.qdesc`; Abandon is `.qab` in the corner.
  `segmentize(box, key, tag)` takes another heading tag (tab_lair uses 'H4'); what comes before the first heading
  stays on top, above the buttons. Lair: `.ltiles` of `button.ltile[data-lrt]` (pops from `LRT`), rooms as
  `button.btile.(built|dig|ok|no)[data-lroom]` whose pop holds `[data-ldig]`/`[data-lhire]` (bound on the pop).
- **The other menu pages trimmed (World, People, Followers, Chronicle, Land, Journal, Guild, Party).** menuhub.js `boxShelf(body, key,
  boxes, def)`: a row of `.cbox` buttons and one `.cpanel`; a box is {id, ic, n, count, html, bind(panel), hide};
  the open one is kept in `ui.boxOpen[key]`. Bindings for what a box holds go in its `bind`, since the panel is drawn
  when it opens. Tap cards use charsheet.js `statPop(anchor, html, fam)` (returns the pop: bind buttons inside it, and
  remove it before renderTab). Followers' Create and Land's Build here now live in those pops. css/menu.css has the
  styles (ncard/relchip/dbar, ptile/pdb, mtile/pips, ctl/ctn/clegend, ltile/btile, jring/jpart/jday, pmem). The
  Guild's quick-commission form and Party's Wait/Home/Join/Dismiss are bound inside their box or pop. statPop's
  outside-pointerdown ignores the right button, so a right-click closes a card by goBack alone (one step).
- **The menu as pictures; the Character page as bars; Back on Esc and the right button.** js/ui/menuhub.js
  (installMenuHub: openMenu → showHub / showGroup, GROUPS, drawHead, markTab redraws the header when a link goes to
  another group, renderTab wraps the old one; goBack + installBack), js/ui/charsheet.js (installCharSheet: selector
  as faces, tab_char as bars and boxes, statPop, STATS/ATTR_INFO caps from a level 1/30/60/100 calibration), js/render/
  group.js (addGroup: one shared renderer, live full-length groups in 2D canvases, aspect per picture), css/menu.css
  (loaded after both skins). ui.js: TABS, the old openMenu/markTab/selector/tab_char removed; hold() no longer fires on
  right-click (right-click is Back); Esc calls goBack. Pages keep `.tab[data-tab]` chips inside `.tabs.mhead`, so the
  old cross-page links (menuTab=…; renderTab; markTab) still work. Playwright: tiles and chips pulse/animate, click
  with {force:true}.
- **Skip by vote in a fight between two players.** The owner: "if there is a fight between 2 players (like a
  real-time fight, not the arena), pressing the skip button should prompt both players with a choice. if both players
  agree to skip then it happens. both players can skip as early as round 1. ... to prevent prompt spamming, the prompt
  only appears the first time. if players deny to skip, but then hit the skip button again, instead of a prompt, the
  skip button will now pulsate, alerting both players visually that it has been pressed again." game/cooppvp.js: the
  pure vote (`newVote`, `skipPress` → ask|wait|go|ping, `skipHeard` → prompt|pulse|go, `skipPulsing`; SKIP_ASK_MS
  20 s, SKIP_PULSE_MS 15 s) and CoopPvp.skipPress/gotSkip/skipGo over one message, `v.sk` {bid, a: ask|yes|no|ping|go}.
  A press while the other's press still pulses is the second yes (that is how a later agreement happens without a
  second prompt). skipGo sets the vote done and calls BattleView.startSkip(true) on each game; the owner's game sends
  `go` to the watchers. The skip itself is view-only (instant waits, `this.auto` on), so the shared battle stays in
  step through the usual orders: checked in a two-page browser run (scratch harness relaying `C.send` between two
  games): same round, turn and HP on both at every sample, to the end, no errors. battleview.js: `pvpSkip()`,
  canSkip from round 1 for the fight's two players (not watchers, not shared monster fights), `skipPulse()`, the
  button's `asking`/`pulse` classes (the pulse keeps its beat across redraws with a negative animation-delay), and
  `fresh` so the slide-in plays once instead of on every redraw. tests/pvp_skip.test.mjs. Note for test tools:
  Playwright waits for a pulsing button to stop moving before it clicks; click it with `force: true`.
- **Guests start day 1 at a random stop of their route.** The owner: "on day 1, have rimuru always start in a random
  place on the map instead of always starting in carne village. actually, that goes for all guest characters. they have
  their routines, so on day 1, they should start on one of their routine locations randomly". sim/rimuru.js and
  sim/frieren.js export `firstStop(S)`: a stop index from an RNG seeded by `S.created` (else `S.seed`), so a world
  keeps its start on reload and each new world differs; spawnRimuru/spawnFrieren place the traveller there with
  `route.stop` set to it, so the route goes on from that stop. Trap Trick needed nothing: `hauntOf` already picks a
  random weighted haunt each night. tests/guest_start.test.mjs.
- **Round counter and Skip for long fights.** The owner: "if the fight is taking way too long, even some several
  rounds there should eventually appear a skip button. also there should be a round counter on screen", then "dont
  let skip be usable early on. skip should only be used after scores of rounds". `Battle.countRound` (rpg/combat.js;
  `round` and `roundIn`, a plain uid list so coopbattle.js pack keeps it) ends a round once every live non-prop unit
  has had a turn. battleview.js: `.bt-round` chip at the head of `.bt-order` (sticky on a phone), `canSkip` (a
  bout watched from the stands at once, as before; any fight of yours, the Ranked Ladder included, from SKIP_AFTER =
  30 (40 until #374); never `b.shared` or `skipStuck`), `startSkip` (your side to Auto, flush waits/tweens, Auto takes your turn if
  it was yours), `advance` yields every ~30 ms while skipping and `skipTick` snaps the models; it gives up on a
  stand-off: `skipProgress` (no side's HP share, the fallen as 0 and summons left out, set a new low by 1% for
  STANDOFF = 60 rounds) or SKIP_CAP = 600 rounds. (A flat 150-round cap cut off a fight that was only dragging.) `afterAction` now hands the rest of a turn to Auto whenever Auto is on (it only did in
  co-op, so turning Auto on mid-blow could leave a solo fight waiting). tests/rounds.test.mjs. README "The round and Skip".
- **Battle panel hides skills your gear can't use.** The owner: "if i cant use the skill because im wearing wrong
  equipment then it shouldnt even be visible here. its just taking up space". `Battle.outOfReach(u, id)`
  (rpg/combat.js) gives the whole-fight reasons canUse gives (wrong weapon kind, melee/edged needs, shield, bare
  fists, noHands + alchemy, noVoice + song); `BattleView.skillList` (game/battleview.js) drops those, so the grid,
  the kinds rail counts, 1-9 and the search all skip them. MP/SP, cooldown and once-per-battle still show greyed.
  tests/skill_reach.test.mjs. README "Your commands in battle".
- **Flame auras (#314).** The owner: "tone down on the aura animations. Make them a bit more subtle. And they
  should be a bit more fiery-like animation, like how they are in Frieren (the anime) and Overlord (the anime)."
  README "What an aura looks like".
  - New default Style 'Flame': `drawFlame` in render/auras.js. Tongues of particles rooted along the body up to
    `flameShape(lvl).reach`, rising `len`; radius follows `bodyR(f)`, the outline at height fraction f.
  - What each step adds: tall tongues off the shoulders from 75; a wider haze from 60; embers and a ground glow
    from 90.
  - Colours: `AURA_KINDS[k].fire` = [root, body, tip] for flame, infernal and dragon; other kinds whiten their
    first colour for the root and tip in their second.
  - Black smoke in the smoke batch for shadow, death and infernal (only when What it shows is not Level only) and
    for evil or fiend karma.
  - Extras: Saint and Good get a halo ring, Fiend gets red eyes; stars are small and slow; a World Item gives
    hue-cycling tips. No wings, orbs, rings or waves: those stay in 'Dynamic' (drawAura, unchanged), and Classic
    is unchanged too.
  - Saved settings: game.js moves a saved auraStyle 'Dynamic' to 'Flame' once (`settings.auraFlame` flag).
  - Tests: tests/auras.test.mjs (options, flameShape steps, kind colours).
  - Checked in a preview page at levels 30 to 100, every kind and karma, day and night, and in the game (no
    errors).
- **Battle command panel and the Nazarick interface (#315, #316).** The owner: "once a character has so many
  skills, scrolling through all of them horizontally like that is not very optimal... Please modernize and
  compartmentalize and just make a better UI for manual play during battle", and "all UIs across the game... look
  very bland and boring... I shouldn't be seeing these very bland brown boxes, brown borders... dynamic looking UIs
  ... in theme with the game." README "Your commands in battle" and "Interface: Nazarick or Classic".
  - Panel: `battleview.panelHTML(u)` builds the bar for each mode (idle deck, items, charge, target `.bt-aim`);
    `bindPanel`/`bindTiles` wire it. Deck = `.bt-cats` rail (Pinned, All, the kinds from `abRole`, search when more
    than 10 skills) + `.bt-grid` vertical tile grid + `.bt-cmds`. `skillView(u)` picks the kind (`catMem[uid]`) and
    query (`skQ`); `this.shown` is what 1-9 index; `[`/`]` call `stepCat`. Pins live in `u.ref.favSkills` (saved
    with the character; `favMem` by name for refless units). Right-click or a 480 ms touch hold opens
    `ui.skillPop`; mouse hover fills `.bt-peek` above the bar. `--barh` on `.bt-main` keeps `.bt-card` above the
    bar; landscape phones (max-height 520) put the card at the top.
  - `AB_ROLES`/`abRole` moved from ui.js to new `js/ui/abroles.js` (ui.js and battleview import them).
  - Skin: new `css/skin.css` (`<link id="skin">` after game.css) on top of the base game.css. Setting `uiSkin`
    'nazarick' (default) / 'classic'; `game.applySkin()` disables the link for Classic. Tokens on `:root`
    (`--gold`, `--violet`, `--corners` bracket layers, `--gilt`, `--obsidian`). Buttons are clip-path chamfers:
    the gold edge is the background, `::before` is the inset fill, `::after` the sweep; glows must be box-shadow,
    since clip-path cuts filter shadows. Animations use the `scale`/`translate` properties, not `transform`.
    `body.lowfx` and prefers-reduced-motion stop them. Dialogue numbers are `.opt > span:first-child` only: the
    level and danger chips (`.threat`, ui.threatChip) are spans in the same button, and a wider `.opt span` cut
    them into the gold diamond, unreadable (the owner caught it). Magic circles: `assets/ui/circle-outer.svg` and
    `circle-inner.svg` (runes made up), behind `.screen.title`, `.screen.death` and `.bt-banner`.
  - Checked in the browser at 1100x700, 390x844 and 844x390 touch, Classic too: no page errors.
- **Teleports are seen everywhere (#313).** The owner: "teleporting should have proper animation and effects. It
  shouldn't just be an instant cut off. This applies to all teleporting situations." New `js/render/warp.js`: styles
  (`WARP`), `warpShape(k, out)` for the body (thin, stretch, one full turn), `warpOutFx`/`warpStreakFx`/`warpInFx`.
  Battle: `battleview.blink(m, x, z, style)` = warpOut + streak + warpIn; the `teleport` event carries `fx` (combat
  teleportBehind 'shadow'; trickery flip/Prestige 'cards', tkBlink 'garden', Vanishing Grin 'grin'); the Wonder
  Garden `stow`/`unstow` on oneself plays garden out/in. The update loop's yaw lerp is spin-aware (`ud.spin`/`ud.spun`).
  World: `game.warp(style, move)` delays `move()` by WARP_OUT while the player, companions within 8 m and the horse
  shrink, flashes, moves, then grows them back (`warpFrame` in updateExplore; `warpEnd` if the mode changes). Without
  `r.gl` (node tests) `move()` runs at once, so tests stay synchronous. Used by Teleportation (castField), the Guild
  ring, every Gate in and out of the Tomb, the floor directory and the teleport trap. Scenes: `teleport` in
  `cine/player.js` shapes the body over the tween for warp styles ('flash' maps to arcane). Trap Trick's roof hops in
  `ttnight.js` vanish/arrive when seen within 40 m. Not changed: the co-op battle "Teleport to…" rally (network timing).
- **Trap Trick's black cat: the Cat's Paw class (#311).** The owner: "Bring over her cat too. Her cat is a summon that
  appears at the start of every battle, for the rest of the battle... You can make one of the classes decided to just
  that cat, with skills and further passives. Level 1 of that class should obviously be unlocking the summon passive."
  README "Her black cat (Cat's Paw)". The cat's name is never given (in her game it is never revealed).
  - data/trick.js: cats_paw (advanced, max 10, req magician 1) granting the_black_cat, two_herrings, by_scent,
    go_on_then, ring_the_bell, nine_lives, by_that_door, three_herrings, black_cat_crossing, whats_your_name; the
    cat's own cat_pounce. BLACK_CAT numbers and catMul(catLv, named) = (0.6 + 0.04 lv) x 1.25 if named. TRICK_BUILD
    puts cats_paw 1 at her level 2 (then 3, 5, 7, 10); Grand Trickster 5 by level 88. herring status name/help.
  - data/monsters.js tt_cat (beast, summon). rpg/trickery.js: catArrives(u) from tkOpening and combat.js arrive();
    mkMonster tt_cat at her level, summonTurns 999, scaled by catMul, onHits bleed (+ mark with Crossing); u.cat /
    c.catOf. catTurn (By Scent, door reset) from tkStartTurn; catSave (Nine Lives) beside tkSave in damage();
    catDoor in withCounters; catFed at the end of weaponRiders; herring +50% in tkMult (physical). Her cat skills
    have ab.cat: tkWhy (needs the cat), tkTargets catgo, tkAct -> catAct, tkValue -> catValue (Auto uses them).
    catReach is a 4-way BFS of free cells (8 steps, up 3 / down 5) for Go On, Then.
  - render/models.js ttCat: CAST.beasts.cat() from tt/cast.js (cached per colour setting), rigged as a 'quad' with
    R.tails (3 parts) swaying in animate; falls back to a small black wolf body if the build throws.
  - sim/traptrick.js catTrapTrick(n), called in game.js loadState (host or solo): an unrecruited Trap Trick without
    cats_paw is unmade and rebuilt on TRICK_BUILD at the same level. One in your party is left alone; S.ttCatTold
    puts one journal line about the new class.
  - tests/traptrick.test.mjs: 9 new tests (28 in all). Checked in the browser: the cat at her feet in a fight, in the
    turn order, her cat skills on her bar, Go On, Then run and pounce (42 damage, Bleeding). Still to do: teleport
    effects elsewhere (#313), auras subtler and flame-like (#314).
- **Trap Trick only at night, high up; caught looking; her tricks as scenes (#308-#310).** The owner: "only be found
  roaming at night... standing or walking on buildings, inside empty buildings... fortress walls... if the player looks
  at her... a cutscene will play every time where she notices shes being watched by you and teleports to you", "she
  likes to favor the academy and e-rantel slightly more", "Make sure that the tricks she does are visual", "port over
  all of her interactions with herself from her game", teleports need "proper animation and effects", and "there
  shouldnt be an option to see her emote", her gestures go into her talk, scenes and idles. README "Where she is" /
  "Look up" / "Show me a trick.".
  - sim/traptrick.js: night = 20:00-05:00 (ttNightHour, nightOf: the small hours belong to the night before).
    TT_HAUNTS weights (erantel 6, tt_academy 6, tt_town/capital/arwintar 2, the rest 1); hauntOf(S, night) by
    `tthaunt:${created}:${night}`; ttHauntNow(S, n) is null by day, in a party, away or in a guild. trickHour pays
    each night she had alone (gold, nights, grow), from N.paid up to the night before, the last 7 at most, so the
    same however the hours were skipped. The tour, the stops, showing() and "Watch the show" are gone.
  - game/ttnight.js TTNight (g.ttNight): entities.js npcTarget asks target(n) for her. perch(haunt): seed
    `ttperch:${created}:${night}:${half}:${hop}` picks a kind (wall 4, roof 4, ridge 5, room 2, desk 3) then a place;
    candidates come from plan.buildings (roof, and room for EMPTY_KINDS), city walls (ER.walls with ellSD, the four
    foreign wallSD) and in TT land TT_RIDGES and three desks per classroom. resolve() returns 'pending' until the
    chunks are loaded (entities skips pending targets), else a polyline she walks (own(e, dt): 1 m/s, rests, sits
    on walls 45% of the time, sits on desks with fidgets; not talkable up there). frame(dt, free) (game.js
    updateExplore): watched() = on screen within 48 m, no blocks (world.raycast / TTPlace.solid) and not behind your
    own body (behindYou), for 0.5 s -> drop(e): 5 shots (caught: notice with lookYaw, checked to turn toward the
    camera; line; go: vanish spin + cardWhirl + cardFlight; flight; here: framing() side shot, cardPuff, appear) and
    then gnd = she is beside you, talkable, until you go 40 m off, 2 h pass, dawn or a region change (puff, hop++).
    Nothing of this is saved: co-op safe.
  - render/ttacts.js: her 14 own actions from her game plus notice/vanish/appear/snap/offer/tada/parasol;
    render/ttprops.js ttFx (cardPuff/cardWhirl/cardFlight/flick), stepped in game.js every frame.
  - game/tttricks.js ttTrick(g, e, kind): cards, rain, hat, behind, ring, each a Cutscene with framing() (exported).
    dialogue.js trickTalk: "Show me a trick." once a day (kind by `tttrick:${created}:${day}`; cards first asks for a
    pick), then reopens her talk with the trick's last line; her replies, hello and goodbye play gestures (ttDo).
  - Checked in the browser: E-Rantel walls/roofs/rooms and the Academy ridges/desks; the drop scene end to end; all
    five tricks; the trick from her talk and back. The cat came next (#311, above).
- **Thistlewick: Trap Trick's own country, walkable (#302-#305).** The owner: "we're just gonna combine these games
  together", her town, the hills, the Academy and Reiner's farm with all her models, "her dimension as well... only if
  they have her in the party", no TT battle mechanics or storyline. README "Thistlewick, her own country".
  - Getting there: world/structures.js ttTrail paints a signpost at TT_TRAIL.sign (603,588), south of the Roadside
    Waystation, with a PATH south. Game.lookAhead gives "Read: the trail to Thistlewick" there (ttTrail) and
    Game.ttTrailMenu/goToTT/enterTT/leaveTT/ttClose (game.js, after leaveEstate) do the trip: 3 hours each way,
    S.pos/S.edits keep the borderlands spot, S.tt = {here, place, pos}. loadState re-enters TT land when S.tt.here.
  - Each place is its own World on world/thistlewick.js TTGenerator: TT_GROUND (block 98, unseen, unbreakable) under
    y 24, her scene (tt/land.js TTStage, baked in 5aed4d097) drawn at offset TT_PLACES[place].O. city = {region:
    'tt_'+place, tt:true}; coop's mapId is then 'city:tt_<place>', so others see you only in the same place.
  - game/ttland.js TTLand: physics.js moveBody calls world.after, which runs tt/walk.js TTPlace.step (her stage.gd
    collide: colliders, blocks, shut doors, walk rects, floors and ramps). camLimit samples every 0.2 m (her 14 steps
    jumped her thin walls at this camera's distance) and keeps the camera in the farm kitchen (walled()). Doors,
    the alley hatch, the cat, the garden's rings and floating cards, TTFolk (22 townsfolk, tt/ttfolk.js
    TTFolkView bubbles; hidden 21-6 but the patrols), TTHens (town street; farm run, feed). lookAhead/use: talk,
    roads (10 minutes between places), farm kitchen in/out, hearth (rest 1 h), hens, Academy signs (campus.gd:
    timetable, BOOKS, Owl/Hare House in/out, bed sleep to 7:00 from 18 to 7, locked doors), the hatch (only with
    'trap_trick' in S.party) and the garden's circle back.
  - Maps: tools/tt_map.mjs renders assets/tt/<place>_map.jpg (TT_MAP rects, 6 px/m); ui.js ttMap and the corner map
    (gen.mapImage) use them.
  - Her talk (game/dialogue.js TRICK_TALK): Reiner (8), Thistlewick (14), the black staff (20, Reiner's in her game;
    she keeps to cards); TRICK_HERE "Where are we?" and a "Home" greeting in her country. Her Wonder Garden line now
    says the alley hatch opens for her and whoever is with her.
  - Tests: tests/ttwalk.test.mjs (7: trail, maps, walking, folk and hens, camera, what E does, her talk).
    Browser-checked with Playwright: trail, town, talk bubble, farm and kitchen, Academy and Owl House, garden with
    her in the party, save/load, leaving. Not checked: a phone-size screen in her places.
- **Her garden is top tier (Trap Trick).** The owner: "any skill or passive that mentions the garden has to be at the
  max level of the class", Wonderland is "her domain expansion", and Paradox puts her "in the garden for 2 turns. And
  if she is the only person alive, that passive cannot trigger." README "The Wonder Garden is top tier".
  - data/trick.js grants: Phantom Illusionist 1 phantom_double, 3 smoke_and_mirrors, 5 into_the_garden; Wicked Wonder
    1 full_sleeve, 3 jokers_wild, 5 wonderland; Grand Trickster 1 the_prestige, 3 grand_finale, 5 paradox. A test
    checks that every ability whose text names the Wonder Garden or Wonderland sits at its class's `max`.
  - Into the Wonder Garden, made top tier ("bigger healing, more cards, whatever you think is good"): range 8 (was 6);
    stepping in strips HEART_CLEANSE (poison, bleed, burn, fester, blind, slow, fear); she steps out with 30% HP and 3
    cards (was 15% and 2). trickery.js `GARDEN_OUT` { step, paradox }: tkGarden stores heal/draw on `u.garden`;
    Paradox keeps 2 cards, and gives 50% (15% until the owner's "she returns with 50% hp instead of 15%"), and clears festering too, so nothing halves it. Wonderland's teleport was cut to 9 steps (|dx|+|dz|) at the owner's word.
  - (Its wait, her friends' share of it and what debuffs do to her have changed since: #470.)
  - Wonderland, rebuilt to the owner's own rules (a second pass the same day; the first pass's shrink/grow, cards at
    the foes' turn start, sure blows, +1 draw and burnout are gone). `cd: 10` (`uses: 1` until #375), target self, mp 20. Numbers in
    data/trick.js `WONDERLAND` (rounds 5, 3 until #375, blink 9, regen 0.06, eva 20, cardChance 0.6, cardsMax 3, cardPower 0.45,
    cardBase 5). rpg/trickery.js `this.tkDom = { uid, side, from, dodge }` (packed with the battle by coopbattle
    pack). `tkDomLive()` ends it when she is dead or has stun/sleep/frozen/shutdown (not charm). Marks `wslow`,
    `wgarden`, `wland` (`dom: true`, re-added at each turn start, stripped by tkDomEnd) are only for the battle card;
    the rules are worked out live:
    - combat.js `slowed(u)` (Slow or `tkDomSlowed`) in speedOf and moveRange.
    - attackCalc eva: 0 for her (`tkDomOwn`), +20 for her side (`tkDomEva`).
    - strikeRoll: `tkDomDodge` after tkDecoy (a double still takes a blow first); `dodge` resets at her turn start.
    - reachable/move: `tkBlinks` → `tkBlinkCells` (open cells up to 9 steps away, |dx|+|dz|) / `tkBlink` ('teleport' event, tkLand).
    - withCounters: after her action, `tkDomCards(u, struck)` from the ctrQ list.
    - tkDomTurn at the top of tkStartTurn: her turns reset the dodge and end it when its rounds are over; her side regenerates (fester
      stops it).
    - battleai bestPlan weighs only 56 of her ~180 blink cells (top by posValue, plus top within 5 of a foe): her
      domain turn went from ~180 ms to ~57 ms in node.
  - Look: `tkDomCells()` (open cells with no other ground) → battleview syncGround → vfx `setDomain` (one
    InstancedMesh of glow quads, petals at a fixed 33/s). The opening is a 'phase' event (banner).
  - Paradox: `tkGarden(u, x, z, text, turns)`; `u.garden.turns` 2 from tkSave. tkStartTurn decrements and skips her
    turn while turns remain. tkSave returns false when no other living, non-summoned, non-prop unit of her side
    exists. Old saves with no `turns` step out as before.
  - tests/rolls.test.mjs now leaves her tree out of the pool checks: her classes never roll (rolls.js falls back to
    the class's own skill). Those 5 checks had failed since her tree was added.
  - Tests: traptrick 18 pass; rolls 18 pass; the ai_* and battleai files pass.
- **Vivid colours (the default) and Legacy colours.** The owner asked for the Trap Trick look on everyone: "let this
  be the default moving forward. And then the Overlord colors can be called legacy colors". Settings `colours`
  ('vivid' | 'legacy', DEFAULT_SETTINGS 'vivid'). README "Colours: Vivid or Legacy colours".
  - render/vox.js `LOOK.vivid` and `toLin` (a 4097-entry sRGB→linear LUT). In meshGrid, Vivid multiplies the
    painted sRGB colour by the shade k (face × AO × jitter) and then converts it to linear, as Trap Trick's r128
    legacy pipeline effectively does. Legacy converts first and then multiplies (flatter). models.js Grid.geometry
    does the same for classic bodies.
  - renderer.js updateEnv: the character lights (sun, hemi) get ×1.5 under Vivid. Terrain and props use their own
    shaders and are untouched.
  - models.js `setVividColours(on)` flips LOOK, clears geoCache and folk.js CACHE (`clearFolkCache`). It returns
    true on a change; game.js applySettings then calls rebuildModels/refreshPlayerModel.
  - Why (measured): with equal light (×π for the newer three.js), the colour pipeline alone is only 5–9% darker.
    The flat, dull look came from dimmer character lights, the Film look, shade and AO applied in linear space,
    and muted villager palettes.
  - Tests: tests/colours.test.mjs (3).
- **Trap Trick's own model.** render/traptrick.js is her game's js/trap-trick.js (Mikale4/trap-trick) as an ES
  module, unchanged but for the wrapper. `TRAPTRICK.build()` gives {model, meta:{S,J,C,panels,chains,dangles,
  sockets}}.
  - folk.js trapTrickGeo (cached 'tt:own') meshes it and its head/hand variants. rigTrapTrick(sp, mat) assembles it,
    hides 'crown', and puts grip groups at the gripL/gripR sockets. heldGeos(sp) (split out of buildFolk) gives the
    weapon, twin, umbrella shield and knuckles.
  - models.js trapTrickOwn(sp) maps her joints onto the humanoid rig contract (hips, spine, head, uArm/fArm,
    thigh/shin, handL/R). `rig.splay` 0.36 opens her arms like her own idle. `rig.tt` drives ttMotion: skirt panel
    flare from knee/foot (ported from her anim.js) plus pace, hair, bow tails, belt cards, blinks, a face by state
    or action, and grip/relax hands.
  - presetModel('trap_trick') uses it under DETAILED, with humanoid(sp) as the fallback and for Detailed off.
  - docs/traptrick.png was redrawn from it. Tests: tests/traptrick.test.mjs (15).
- **Trap Trick (Maron), the third guest.** She is the owner's own character, from their game Trap Trick. The owner
  asked: "get real creative and unique... make develop new mechanics." README "Trap Trick (Maron)" has the player's
  view. Code:
  - **Classes and abilities.** data/trick.js has TRICK_CLASSES (`only: 'trap_trick'`; classPlan skips `cl.only`),
    TRICK_ABILITIES (school 'trick', `stat: 'tatk'`), POKER, TRICK_BUILD/TRICK_PATH and cardName.
    - Magician is her human racial class, and its 4 evolutions are racial too.
    - The sheet's 15 job classes became 9. The file header says which were folded into which.
    - All 9 jobs are in the arcane FAMILY (data/raceclass.js).
  - **Trick power.** rpg/character.js derives tatk: (Int mod + Dex mod) ×0.75, the two the same, plus trick levels and gear.
  - **Battle.** rpg/trickery.js is the Trickery mixin on Battle. Her deck lives in `u.tk = {deck, hand, disc, hats}`.
    - Deck functions: tkDraw, tkStartTurn, tkPoker, tkLand/tkSpring (Trap Card ground), tkDecoy, tkSave (Paradox),
      tkKill (a hat comes home with 2 cards), tkSure (a hatted foe is never missed), tkQuick (the AI plays a free
      Trap Card before its plan).
    - rpg/combat.js: tatk damage uses armour = the mean of def and mdef. ×(1 + 0.008×level) is "her act grows with
      her". abilityRange adds +2 for `long_throw` (Grand Prestidigitator 10) on thrown cards with range 5 or more,
      except those in TK_NEAR.
    - battleai's reach and danger maps now use abilityRange, not ab.range.
  - **World.** sim/traptrick.js:
    - Start level 18-23 from the world seed (ttStartLevel).
    - She tours 5 towns by their coach stops (TT_STOPS), with a show from 14:00 to 17:00 (`showing`). The crowd
      bonus is at E-Rantel.
    - She levels along TRICK_BUILD (trickNext).
  - **Talk.** game/dialogue.js trickTalk:
    - Topics by trust. At trust 30 she reveals 'Maron' (`n.maron`).
    - Show, tip, "Show me a trick", duel at 10, three days at 15, party at 32, guild/lair at 45.
    - Game.talkTo routes trap_trick through coop like rimuru and frieren.
  - **Enabling her.** Game.enableTrapTrick, the new-game checkbox (`traptrick`), or Settings "Add Trap Trick
    permanently" (solo or host).
  - **Items.** tt_deck 'Fifty-Two Wonders' (kind 'cards', tatk, grow), tt_umbrella 'Raincheck' (off hand, grants
    open_umbrella, status 'brolly'), tt_dress 'Curtain Call'. All are `only: 'trap_trick'`, rarity 'legend'.
  - **Models.** presetModel('trap_trick') with DETAILED is her own model (see "Trap Trick's own model" above); a
    classic weaponGrid 'cards' case and a classic umbrella shield serve Detailed off. render/signature.js
    SIGNATURE has tt_deck. vfx.js has 'trapcard' and 'wonder' grounds. battleview.js tkHand shows her hand face up
    to her side and face down to foes.
  - **Tests.** tests/traptrick.test.mjs (15). The itemstats SHOWN set gained tatk and grow.
  - **Balance, from SP sims.** Ogre packs: L20 5/6, L35 6/6, L50 4/6. Vampire brides at L73: 3/3. A pair of elder
    lich bosses at L73: 0/3. They outrange her; this is left as a matchup.
  - **Owner choices not yet confirmed:** the level 18-23 start, Maron at trust 30, Int+Dex, Magician as racial, the 15→9
    merge, Trap Card as a free action, the 5-town tour and 2-5 pm shows, and the 15/32/45 trust gates.
- **Dresses, for any woman** (the owner, verbatim: "Women can wear dresses. Okay, male characters cannot wear
  dresses... that can be open for any female" and "you can build plenty of um, dress equipment. Not just the
  one."). data/items.js DRESSES (16): `dress: true`, vis `{ armor: 'dress', armorCol, gown: { long, sleeve,
  bodice, trim, band, apron, mail } }`. rpg/character.js ownerProblem (used by equipProblem and settleGear):
  `it.only` (someone's signature gear, OWNER_NAME) and `it.dress` (women only); the Draught of the Other Self now
  calls settleGear. itemStats shows "Worn by: women only" and "Signature". entities lookForChar passes `gown`,
  and a cloth dress takes the wearer's dye over its own colour. render/folk.js describe 'dress' (a man would be
  drawn in a doublet); models.js classic skirt to the knee or floor. tailor.js: 8 PATTERNS, DYED/DYE_NAME 'dress',
  colourParts hides trousers under one. Stock: society SHOPS (general, village, cloth, naz_cloth, armor) and
  treasure SHOP_RANKS (cloth, armor, magic, temple, inn_fine) and BUILDING_LOOT.manor.
- **Every Legendary and World piece of equipment tempers to +3 and takes affixes: 4 Legendary, 5 World** (the
  owner's rule, verbatim: "All legendary and world item equipments can be upgraded to +3. And they can have
  affixes." and "Their legendary items have what they have today, which is 4 affixes... World level items can have
  5 affixes."). data/items.js HIGH_RARITY (legend, divine, world): canTemper and forgeableBase let any of them in,
  canon, worldItem, cursed and instrument alike, and rings/amulets/cloaks too (temperable(); +1 def a level);
  below that rarity the old rules stand. canRune is unchanged (no rune on canon or World pieces). FORGE_SLOTS.world
  = 5. smithing temperPlan prices a HIGH piece's labour by max(30, lvl)^2*120, not its value (World Items are worth
  1 or 5M). forge.js oneOfAKind (canon, worldItem, cursed, `only`) keeps them out of weld and fold; essencesOf
  already keeps them from being distilled or fed. **By-id checks now use rootOf(id)** (data/items.js, the plain id
  under any '~affixes' and '+N'): character wears, nazarick ringBearer, travel's Tomb ring, floor.js Pandora's Actor
  holding the ring (keeps its worked id in naz.ringHeldId) and forfeitRing, combat sideHolds and spendItemCharge,
  ui's ring button, live_events carries. Charges stay keyed by the plain id (c.spent[plain]). Tests: forge.test
  (the new case), gear.test and legends.test updated to the new rule.
- **Ranked Ladder bouts are fought by you, by hand or on Auto** (the owner's ask, verbatim: "Ranked Ladder should not
  be auto by the way. Players should be able to play manual or auto, like normal battles."). pgui's buttons are
  Fight and Just the result (on Auto). pground fight(play) passes `play: true` to Game.spectateBout, which sets
  side a `controlled` and `meta.spectate.play`; battleview treats a watch with `.play` as a fight of yours (your
  turns, the Auto switch, Skip only while Auto is on; the bell, judges and watchEnd as any bout; a lost bout shows
  defeat). keepWorldHidden hides your own model in a played bout (your four are on the field). The defence and the
  house teams still fight on Auto; Just the result still fights both sides unseen in pgwork.js.
- **The guardians, each its own; World Items behind level-90 keepers** (the owner's asks, verbatim: "Mix up these
  bosses too. Don't have the same boring bosses for every role… Not every boss should have the same personality…
  Maybe even mini games. Some type of mischief boss that likes to play pranks on you"; and "all world equipment,
  period, should be hidden behind bosses… They all should be like level 90"). All this game's own.
  - js/data/bosses.js: `BOSSES[mid]` for the 24 World weapon guardians (data/legends.js) and 4 new World Item keepers:
    `{title, voice, greet, ask: [[q, a]], game (GAMES key or null: star_lancer, aeon_keeper, powder_ghost will not
    play), rule (BOSS_RULES key), tell, lines: {start, half, low, death}}`. `BOSS_MONSTERS` (the keepers, the rules'
    creatures and props: relic_bell, powder_keg, signal_beacon, scarecrow are `prop: true`) merged into MONSTERS.
    `KEEPER_SITES` / `KEEPER_LOCATIONS` (keeper_downfall/ouroboros/seeds/mandala, merged into quests.js LOCATIONS);
    the four World Item chests in treasure.js now have `seal: {slain: keeper}`.
  - js/game/guardtalk.js `guardianTalk(g, pack, {unaware})` (game.js interact, before engagePack): ask, play the game
    once a day (`S.bossTalk[mid] = {day, mods, note}`), Fight (`engagePack(pack, {surprise, bossMods})`), Leave.
    `GAMES` (exported for tests): what each leaves in mods.
  - js/rpg/bossrules.js `BossRules` mixin (combat.js mixes it in with mkMonster/mkChar, no import loop): bqSetup
    (constructor), bqStartTurn/bqEndTurn, bqDamage (before shields; 0 swallows a blow), bqSave (before undying),
    bqHurt/bqKill/bqPush, bqMarks (battleview syncGround: bmark, wmark(s), seed, peak). `battle.bq` and `u.bqd` are
    plain data (co-op packs them as JSON); bosses are found by `u.rule`, spawns get uid `${mid}_q${seq}`, only
    this.rng. Props never take turns, are not foes still standing (checkEnd), and are not Auto targets unless
    `aiTarget`. Auto: `bqAiBlow` (battleai actionValue) and `bqAiCell` (posValue) per rule.
  - The Sundered King's own Undying is switched off by his rule (the crown is what keeps him up). A bell peals once
    per blow (`t.bqPeal === this.turn`), and the bells are placed at least 4 cells from your side. The Root-Giant's
    thicket is capped at 18 cells within 4, and its roots drag the nearest foe out of reach 2 steps in.
  - battleview onSummon reuses a model that already exists: props laid in bqSetup are in battle.units when the view
    draws everyone, and their opening 'summon' event used to add a second model (two name tags; the first was
    never removed, so bells stayed on the field into the next fight).
  - Treasury: caloric_stone moved from TREASURY_GIFTS to `UNDER_SILK[3]`; the Avatara fight at level 90
    (floor.js avatara()). Ginnungagap and Avarice and Generosity stay with Albedo and Ainz (canon holders).
  - tests/bosses.test.mjs (23): every guardian's fight played on Auto with each of its game's outcomes, and the key
    rules by hand (copies and fake death, bells, crown, coil, kegs, duel, peak, reflections, the Word, the drag,
    Auto's reading of the rules), the talks and games for all 28.
- **Legends and World weapons** (the owner's ask, verbatim: "there should be 3 legendary weapons for every type of
  weapon, and there should be 1 world weapon of every type of weapon"; "all world equipment, period, should be
  hidden behind bosses… They all should be like level 90"). js/data/legends.js (no imports) holds `SPECS` (96:
  `[kind, tier A|B|C|W, id, name, {metal, look?, w?, …}, desc]`), `defineLegends(add, WEAPONS)` (called in items.js
  after defineCanonItems; levels LEGEND_TIERS A32/B46/C58 + kind index % 4, W 85; crit folded into weapon.crit),
  `LEGEND_ABILITIES` (24 World powers, merged into ABILITIES), `RELIC_MONSTERS` (relic_golem, sun_herald, 24
  level-90 guardians, merged into MONSTERS; each guardian always drops its kind's tier C), `RELIC_SITES` (24
  sites), `RELIC_LOCATIONS` (merged into quests.js LOCATIONS: escorts then guardian + two, all level 90,
  respawn 0, hostile false, `relic: weaponId`), `RELIC_CHESTS` (appended to treasure.js WORLD_CHESTS, `seal: {slain:
  boss}`), `LEGEND_SHOPS` (tier A into SHOP_RANKS at orichalcum/adamantite), `LEGEND_DROPS` (tier B 6%, C 2% on
  named monsters, added after BOSS_GEAR). game.js locationCleared sets flag `relic.<kind>` and journals it;
  structures.js `relicPlan` draws the stone ring (posts fall once the flag is set); gen.js trees() leaves a glade
  within 12 of every site. canTemper/canRune refuse worldItem; contracts.js GEAR pool skips `relic`. Models:
  js/render/legend_models.js `LEGEND_MODELS` (96 distinct build functions in folk.js weaponGrid's hand frames,
  fx/col/world), spread into signature.js SIGNATURE; sigOf also checks a tempered copy's `base`. Fists:
  folk.js buildFolk uses sigGeo for 'fist'/'none' with a sig, rigFolk tags both fists (wfx main/off,
  userData.fist), models.js does the same; weaponfx.js bladeBox treats `fist` as the hand from knuckles to
  wrist. Tests: tests/legends.test.mjs (new), tests/signature_weapons.test.mjs, tests/itemstats.test.mjs
  (NOT_STATS gains relic, legendTier). Still to do from the same asks: the other existing World Items behind
  level-90 bosses (#273: seeds_world_tree and two_worlds_mandala are rank-sealed; the Treasury's and canon
  holders' are not), and three Legends plus one World piece for every equipment (armour) type. Also fixed here:
  rpg/smithing.js metalOf counts a weightless weapon (shuriken, weight 0) as one unit of metal, so shuriken melt
  and rework up the chain (tests/smithing.test.mjs had failed on it since the shuriken were added).
- **Weapon models and affinity particles** (the owner's ask: Legend and World weapons get "their own personal
  models… seen on the equipped character", and affinities show "as particles… not covering the weapons too
  much"). js/render/signature.js: `SIGNATURE` maps every legend/divine/world weapon id (24) to `{build, fx, col,
  world?}`; 20 are new voxel grids (this game's own looks), spuit_lance/bardiche_3f/shadow_yggdrasil reuse
  `canonWeapon` and staff_aog reuses ainz.js `guildStaff`. `signatureGrid(id)` (cached), `sigOf(it)` (id or the
  forged item's `plain`), `weaponAffinities(it)` (dtype, forged `extra`, on-hit statuses, drain, metal, the
  signature's own fx), `weaponTier(it)`, `SIG_OPTS.own`. tests/signature_weapons.test.mjs fails if a new
  legend/divine/world weapon has no SIGNATURE entry, so #272's new weapons each need one. entities.js
  lookForChar adds `sig/offSig` and `fx/fxTier/offFx/offFxTier`; folk.js builds the weapon from `sigGeo`
  (cache key `'w:sig:'+id`) and tags hand meshes `userData.wfx = 'main'|'off'`; models.js classicHumanoid uses
  a `wmesh` helper and now sets `root.userData.spec`. js/render/weaponfx.js: `WeaponFx` (game.weaponFx, run
  after auras) picks tagged hand meshes from the player model and entities (battleView.models in battle), and
  draws `drawWeapon`: a legend glow, a World Item's prismatic motes and a turning ring at the tip, an edge sheen
  per affinity, and particles per `WEAPON_FX` style (rise, fall, crackle with forked arcs, smoke, spiral, drip,
  orbit, pulse, spray, glint, star). Each particle puts a normal-blend core in the smoke batch under its
  additive light so it reads on bright daylight ground. auras.js `Batch` is now exported. Settings → Weapon
  graphics (`weaponFxOptions`, merged into DEFAULT_SETTINGS and the ui.js select loop); Models Own/Plain
  rebuilds models via applySettings. Story characters (presetModel) and world NPCs and teamed-up NPCs
  (modelForNPC, a random look) show none; companions, the people you made and battle units (modelForChar) do.
- **Auras rework** (the owner's ask: "a level 30 aura looks exactly… the same as a level 100 aura"; karma, class and
  mastery auras): js/render/auras.js rewritten, keeping `auraOptions` and the `Auras` API (update/select/rows/
  points) that game.js, ui.js and tests/frieren.test.mjs use. Two `Batch` ShaderMaterial point clouds (additive
  glow GLOW_MAX, normal-blend smoke SMOKE_MAX for dark smoke) with sizes in world units (uScale from fov and
  drawing-buffer height). Exports `AURA_KINDS` (14 kinds: col, rise, flick/hop/sway, mark), `kindOfClass`
  (CLASS_KIND, then KIND_BY_NAME regexes, then caster type), `auraKind`, `karmaAura` (saint ≥500, good ≥150,
  evil ≤−150, fiend ≤−500), `masteredClasses`, `auraTier` (45/60/75/90/100 → 1..5). drawAura layers by tier,
  drawMark per kind, drawExtras (karma halo/wings/pool/horns/red eyes using `model.rotation.y` for facing,
  mastery stars + ring at 3+, World Item rings via `holdsWorldItem`). New settings auraStyle (Dynamic/Classic,
  Classic = old swirl in `classic()`), auraLayers (Everything/Level and class/Level only); auraMotion default now
  Flowing. tests/auras.test.mjs. Visual checks were rendered with a throwaway page (not committed).
- **Alchemist's brews** (the owner's ask: "existing usable items" as an Alchemist's weapon): data/items.js `BREWS`
  (smoke_pellet, alchemist_fire, unholy_water, dark_salve, antidote, potion_minor/healing/greater, mana_potion,
  stamina_draught; never holy_water) set `ITEMS[id].brew`; `BREW_W` the weapon template (range 4, ranged, `brew`).
  character.js `isBrewer`, `brewWeapon` (dice + floor(L/3)/floor(L/2) of Alchemist levels, `brewFx` mend/mana/
  vigor/cleanse), weaponOf returns it first; slotFor/equipProblem allow main only for an Alchemist; settleGear ejects
  it otherwise; derived uses Int for statMod and acc when `W.brew`, returns `brew`. combat.js unit `s.brew`,
  offStats `brew: null`, weaponRiders → `brewSplash(u)` (mend the most hurt living non-undead ally within 3, ×1.5
  with the 'brew' trait; cleanse poison/fester/bleed off one; mana/vigor to the thrower). itemStats "Brew …" rows.
  ui.js itemDetail button `equipbrew` + preview. Render: folk/models weaponGrid 'flask' (BREW_COL in folk.js,
  re-exported by models.js), held upright (holdWeapon), attackAnim 'shoot'; root.userData.metal; entities.js look
  weapon 'flask'/metal col; battleview loose() 'flask' → orb + shatter + burst. Tests: tests/alchemist_brews.test.mjs.
- **Shuriken, kunai, more daggers and whips** for the Ninja, Assassin and Beast Tamer (the owner's ask): new kinds
  shuriken/kunai (`thrown: true`, ranged, Dex, iron–adamantite, pair in two hands: character.js handKind 'thrown')
  and whip (reach 2, one hand, finesse, noMetal); 16 named weapons (data/gear.js "knives, throwing steel and
  whips"); shops and loot (treasure.js SHOP_RANKS fence/smith/armor/general, den pool, POCKETS, bandit, eight_edge;
  society.js base stock); weapon-art passives at level 2 with roll pools (abilities.js shuriken_arts/knife_work/
  whip_crack and their two alternatives; rolls.js POOLS; PASSIVE_WHEN thrown/knife/whip); models (models.js and
  folk.js weaponGrid), thrown missile (vfx.thrown, spin now applied in update), battleview loose(); forge essence
  and the shuriken+dagger weld; ui.js pack groups. Tests: tests/thrown_whip.test.mjs.
- **Frieren starts at level 73** with the build the owner approved (the console build's classes, her own kit).
  `sim/frieren.js`: `FRIEREN_BUILD`, `FRIEREN_LVL`, `buildFrieren` (goal attrs as before, `paid` 65, the two points
  of 66-73 into Con, `fbuild` mark), `rebuildFrieren(n)` for a traveller from an older save (only if every class is
  on her road and she is not in a party; keeps levels past 73 along `path` and her chest-learned spells), called at
  load in `game.js`. 689 HP / 1,443 MP. pghouse `wanderers` has her at 73. Tests: frieren (16), pghouse.
- **Fog Knights reach 100** (owner: "enough classes that it could reach level 100"). `character.js`
  `KIND_CLASSES.fog_knight` gains `samurai` (105 levels, `levelCap` 100). `KIND_KARMA` (-200) via `kindKarma(c)`:
  at making (`game.js makeLairMember`, `creation.js makeChar`) and on load (`fixClassCaps`), so Dark Knight's
  karma rule is reachable. tests/class_caps.test.mjs levels one 1→100 through `levelChoices` with real requirements.
- **Festering, an anti-heal ailment; a burn no longer stops regeneration** (the owner's call).
  - `combat.js`: `FESTER_HEAL = 0.5`, 'fester' in BAD. `startTurn` stops passive and status regen while festering
    (log line "wounds are festering"); `heal()` halves after the rot check. Spirit Circle cleanses it.
  - `abilities.js`: STATUS_NAMES/HELP; the auto line on regen skills now reads " Regeneration stops while
    festering."; race traits, roll skills and the item row say "not while festering". Cleanse lists: Cure Toxin,
    Purge, Restoration, Mass Cleansing, Herbal Poultice, Grave Restoration, Cure Disease, worship CLEANSE, Antidote.
  - `affixes.js` `festering` (onhit, weapons); essences from lich_dust (2) and bone_dust (1) in `forge.js`.
    Weapons `gravethorn_dirk`, `carrion_hook` (first base item with `onHits`), `blightbarb_spear`; sold via
    `treasure.js` SHOP_RANKS (fence gold, smith platinum/mithril) and the den pool.
  - `battleai.js`: statusValue('fester') on a foe; regen worth only after the fester turns.
  - Test: `tests/fester.test.mjs` (replaces burn_regen). itemstats now knows `onHits` is shown.
- **The trading post between worlds is gone** (the owner: players trade in their own world, so it was redundant).
  - E-Rantel's Other worlds tab, `worldsHTML`/`bindWorlds` (pgui.js) and `sell`/`buy`/`takeBack` (pground.js) are
    removed. `refresh` asks `/pg/trade` only when `S.pgPend` has something in the air, then `settle()` as before.
  - Server: `POST /pg/trade/sell` and `/buy` answer 410; GET, `/back`, `/done` stay. `pg/trade.json` was empty.
- **World Savior's chain: everyone level 90** (the owner's rule, "All of them level 90").
  - `js/sim/quests.js` LOCATIONS savior_west/south/east/warden: every member carries level 90 (`[id, n, 90]`),
    escorts too. Base levels in `monsters.js` are unchanged (the arena and lairs use them).
  - Text in savior.js, ui.js (Guarded by), treasure.js and README updated. The README's old win-rate list is kept,
    marked as measured at the old levels. `tests/savior.test.mjs` checks every member is 90.
  - Still to do from the same request (#273): put every other world item behind bosses this strong.
- **The Ranked Ladder starts again: season 2** (the user asked for everyone to be on even ground).
  - `server/worker.js`: `PG_SEASON = 2` and `pgSeason(L)`. `pgChange` on the ladder file and `GET /pg` reset a
    ladder of an older season once: ratings to 1000, w/l/hist cleared, `open` bouts dropped, chores cleared. Kept:
    defences, the day's bout count `n`, house growth `g`/`lvl`. `GET /pg` returns `season: {n, at}`.
  - `js/ui/pgui.js`: a note on the tab for 7 days after `season.at`.
  - Test in `tests/pgworker.test.mjs` (16/16). Old standings are in the saves branch history.
  - For another reset, raise `PG_SEASON`. If the user wants the house teams' growth reset too, add `R.g = 0` and
    recompute `R.lvl` for `h~` rows in `pgSeason` (needs a new season number).
- **Teams of the road: the 40 generated ladder teams live in the world.** The story's teams are not among them. All
  of it is this game's own.
  - **Rules:** `js/sim/wteams.js` holds what is the same in every game:
    - `persona(id)` gives temper (5 evil), karma, ambition (lair only for a monster leader; land needs
      MONSTER_CHARTER karma for one), home, quirks and likes.
    - `where(P, t, st)` is a 9-day cycle of home, trip, road and holding, in 4-hour blocks of quest, arena and town,
      with camp at night and a day of mending when beaten.
    - `holdingDetail` grows one building every few days; holdings can be in nations off the map.
    - Also there: trust tiers, `approach`, hire terms, gifts and goods, crimes and bounties, `afterFight`.
  - **In the world:** `js/game/wteams.js` (class WorldTeams):
    - Draws the 3 nearest teams within 110 m as 'scene' ents built from `pghouse.js genShell`. The members mill
      about, sit or doze, and fight a `wildFoes` monster on a job.
    - Talk options: about, doing, ambition, ladder, gossip, chat, give, trade, hire, join (always refused), bout,
      draw.
    - Approaches: an attack prompt (fight, run, pay), gift, help, challenge, trade or greet.
    - Battles use `houseTeam(id, S, g)` via `kitUnits`.
    - A real win sends `POST /pg/world` (server: growth only, once per 6 h per account, `PG_WORLD_GAP`). Unsent
      wins are kept in `S.wtOwe` and retried hourly.
    - A loss goes through `Game.defeat` to `lost`.
    - A hired team is `S.wtHire`, shown via `battleAllies`; a trusting team nearby can also join a fight.
  - **Hooks in game.js:** update, hourly, battleAllies, endBattle (afterBattle), defeat, lookAhead and interact.
    Every hook is null-safe, because test Games are built without the constructor.
  - `S.wt[id]` is each player's own record; it is not in coopsync SHARED.
  - The People tab section comes from `peopleHtml`.
  - `genMembers` and `genShell` are new in `pghouse.js`; they don't change `HOUSE_VER`.
  - Test: `tests/wteams.test.mjs`. Checked in the browser: Carne, E-Rantel market, forest jobs and Arwintar.
  - **Known:** the ladder's name generator can repeat a first name within a team; fixing it would rename the house
    teams.
- **(Superseded by Festering, above.)** A burn once stopped every kind of regeneration; that rule is gone.
- **Ranked Ladder: old defences of five faced as four.** Defences put up before `PG_TEAM = 4` (ade444fa3) were
  whole parties on file (wawa's had five). `server/worker.js`: `PG_TEAM`, `pgFour` (strongest four by level, in
  order), `pgFourParty` (party files as read in `/pg/bout` and `/pg/chore`), `pgFourRows` (rows' `sum` and `lvl`,
  in `pgRounds` and `/pg/bout`); `/pg/enter` refuses more than four. The game: `pground.js fourOf` in `sideUnits`
  and the opponent card. Also `POST /pg/world` (a made-up team beaten in the world grows, once per account per 6 h)
  and GET /pg `houses`, for the world teams (not yet built). Tests: pgworker 15/15.
- **(Superseded by #371, above.)** Arenas once healed everyone after a fight; now they leave everyone as they were.
- **Ranked Ladder: tiers by rating, house teams play every hour, unique names.** (The odds below are gone: #377.) `server/worker.js`: `PG_TIERS`
  (Copper <1100, Iron, Silver, Gold, Platinum, Mithril, Orichalcum, Adamantite 1700+), `pgTier`, `pgPick` looks in the
  seeker's tier first. `pgAppetite(key)` = 1-3 challenges an hour; `/pg/chore` hands out teams with challenges left this
  hour (`hh`/`hc` on the row); `pgRounds` settles the rest of each ended hour on the odds (`pgOdds`, `pgSettle`), from
  the cron `scheduled` export (`wrangler.jsonc triggers.crons "2 * * * *"`, additive) and before each chore. Any loss
  grows a house team (`houseBeaten`); `DRILL_MAX` 12 in `pghouse.js` stops drills. `genName` makes generated names
  unique; `HOUSE_VER` 7. `pgui.js` has tier buttons (`data-pgtier`). tests/pgworker, pground, pghouse.
- **Class caps for lair members and made NPCs; Fog Knights follow knight classes only.** `makeLairMember` and
  `creation.js makeChar` used to put every level in one class past its cap (a Fog Knight with Warrior 74 of 15). Now
  `CH.spreadLevels(c, n, CH.classPlan(c, first))` spreads them, each class to its cap. `CH.KIND_CLASSES` (fog_knight,
  hollow_marshal) limits a monster kind's classes through `classBar`, and `CH.levelCap(c)` (90 for them) stops
  `gainXP`. On load, `CH.fixClassCaps(c)` mends every companion over a cap, keeping total and pending levels.
  tests/class_caps.test.mjs.
- **A ghost's clothes are solid; hair stays under a cloak.** `render/folk.js` builds a ghost twice with its skin and
  hair in other colours (`ghostVoxels`): voxels that changed are its own body, the rest is worn. `meshModel(M, own)`
  meshes the two apart (`data.worn`, shading from both), `rigFolk(built, mat, worn)` gives what is worn, the weapon,
  shield and knuckles a solid material; `models.js` keeps both in `userData.mats` (`setGlow`, the hit flash, the new
  `setFaded` for hidden units in battle, and `disposeModel` use both). `tuckHair` (from `longCape`): long hair at or
  behind a cape, or a robe's standing collar, is left out, so it no longer pokes out behind them (Dame Aisha's
  Robe of the Archmage and Ranger's Cloak). Test: `tests/ghost_look.test.mjs`; `tests/looks.test.mjs` hashes both halves.
- **The save Worker deploys itself.** Checked 2026-12-20 with the environment's Cloudflare token (a network secret for
  api.cloudflare.com; send `Authorization: Bearer dummy`, the proxy puts in the real one): `overlord-saves` gets a
  wrangler deployment within a minute of every push to main (Cloudflare's GitHub connection), and the live script
  held every change to `server/worker.js`. So server changes go live on push: test them before pushing, and keep
  Lemony Dime's parts additive as before. Nothing waits on a manual redeploy.
- **Eight Fingers' leaders house team** (owner's ask): `eight_fingers` = zero (monster) + Hilma Cygnaeus (narcotics)
  and Cocco Doll (slave trade) as `{npc, rec, build, preset}` members (alchemist 22, thief 20; presets `hilma`,
  `cocco_doll`; all this game's own, they don't fight in the story and exist nowhere else in the game). Only these
  three heads are named in the story, so it is a team of three. HOUSE_VER 6.
- **Six Arms house team** (owner's ask): `six_arms`, four of the existing monsters: zero, peshurian, succulent,
  davernoch. Owner's rule: no house team is more than four (the owner left which four to me; Malmvist and Edström
  sit out; pghouse test checks every CURATED team <= 4). Succulent uses the new `succulent_own` preset (a plain
  fencer; his `succulent` model is the raid night's maid disguise). HOUSE_VER 5.
- **Shalltear's and Blue Rose's house teams; Icy Burst freezes** (owner's asks). CURATED gains `shalltear` (Shalltear
  + 3 vampire_bride; a member's `key` makes mon ids unique, `hm_<key>`) and `blue_rose` (Lakyus, Gagaran, Tia, Tina
  as `{npc, rec}`: they are not in NAMED_NPCS, so `npcRec` falls back to the member's own record; builds from
  teamup.js BUILDS). HOUSE_VER 3. Icy Burst (Frost Pain's skill, abilities.js) now applies frozen (chance 1, 1 turn,
  through landOdds: bosses and far-higher foes resist) before its 50% slow. Tests: pghouse, frost_pain.
- **Ranked round 2: house teams grow, fame from the first 10, cup of 2, nothing lost, learning kept, new teams**
  (owner's rules). Fame: `rankedFame(S, won)` (pground.js; S.pgFame {d, n} by game day): the first RANKED_FAME_BOUTS
  (10 then; 15 since #394, every one of a day's) ranked fights of a day pay +6 (win) / +2 (loss, `lostFame` in arena.js `lost`), then 0. House growth: the
  server counts defeats on the row (`g`; `houseBeaten` in /pg/result and /pg/chore/result; `houseLvl` raises the shown
  level), every game builds `houseTeam(id, S, g)` stronger (pghouse.js GROW_STEPS level/gear/level/train; `growChar`,
  `growMon` -> x.boost hp/dmg/def). `with` on /pg/enter (story people in your service, `withIds`) builds house
  challengers as the defender's world has them; `skip` on /pg/bout (`emptyFor`) avoids teams empty for you; `void` on
  /pg/chore/result. noSteal on ranked battles (combat.js `steal`/`canUse`). **Rule for later work:** anything that
  destroys or removes gear stays bout-only (the bout fights partyKit copies); anything that teaches a skill or spell
  in a fight must be added to pground.js `learned` (it already keeps elf practice and Rimuru's Predator from
  arena.js `boutTally`). Teams: capital_raid is now Sebas and Solution only; new lizardmen (Crusch druid / Shasryu
  warrior via member `build`, house-only), pleiades (new monsters yuri, cz), wanderers (Frieren + Rimuru at 65, guest
  members, hidden while either is with you), nazarick (new aura, mare), jaldabaoth (new evil_lord_wrath/envy/greed,
  lv 80, this game's own). Frost Pain: monsters now get their `wields` weapon's extra/onHit (combat.js
  unitFromMonster; zaryusu wields frost_pain) so Zaryusu's blows carry cold and slow everywhere, not only in the lake
  duel. CUP_MINE 2. Growth, with, skip and void are live (the Worker deploys itself on push). Tests: frost_pain,
  pghouse, pgworker, pground, arena.
- **Ranked Ladder in every arena, house teams, tournament draw of 8 or 16** (owner's design, Summoners War-style arena
  defence). The 'ranked' tab replaces Today ('card' maps to it) in all three arenas; the Other worlds tab (the
  trading post between worlds) is gone, at the owner's word. Defence of exactly 4 (pground.js `rosterOf`: player, S.party, S.made, lair members if held; PG_TEAM),
  Find opponent, then pick 4 attackers (S.pgAtk remembered; S.pgDef the defence). Win: RANKED_WIN 6 fame / 4 marks at
  the arena fought from. Unseen bouts run in a module Worker (pgwork.js; fallback arena.js `fightOutSliced`), same
  result for the same seed. House teams in pghouse.js (HOUSE_VER; 40 generated, VETERAN deeds so builds reach
  advanced classes; CURATED: darkness, capital_raid, kings_blades, swords_of_darkness, foresight; members recruited in
  your world are left out). Server: /pg/house, /pg/chore, /pg/chore/result, `pgHouse: 1` in GET / — deployed with the Worker (it deploys itself on push); old server = no house teams, still works. New monsters sebas (lv 100), solution (lv
  57); 'solution' model preset. rpg/monsterally.js holds Game.monsterAlly's body (used by the worker). Cup: CUP_SIZES
  [8,16], CUP_MINE 4, only those in your party can be played (`cupWithYou`). Not signed in: today's card under the
  ranked tab. Tests: pground, pghouse, pgworker, arena.
- **Where gear comes from names guild contracts** (owner: "we can find a second champions belt from the guild
  quests"). Contracts with `gear: tier` pay one piece of that tier (sim/contracts.js gearOf); the item window never
  said so, and the Champion's Belt said "Only the arena gives it". contracts.js `gearContractRanks(id)`, ui.js
  gearSources "Paid by" row; the belt's text no longer says arena-only. tests/arena.test.mjs.
- **Frieren's Constitution 12 → 16** (owner: "She needs her stats fixed… go ahead and do that"; 394 → 544 HP at
  level 73). sim/frieren.js `FRIEREN_CON` in spawnFrieren's goal; `upgradeFrieren(c)` adds 4 once (c.fcon marks it)
  to attrs and born (so refundAttrs/Codex keeps it) and the HP gained; run in game.js loadState over S.companions,
  npcs.frieren.traveler and .fellowBuild, and at the top of travelHour. Rimuru untouched (owner: he's fine).
  Tests: tests/frieren.test.mjs (15).
- **Injuries: one eight-hour sleep mends them, midnight in any case; none from practice** (owner: "practice duels…
  challenging the Lizard Man recruit guy… should not count for injuries", "the NPCs shouldn't be getting injured",
  "They should be healed from 1 8 hours of rest"). game.js `daily()` clears every wound (player, all companions, and,
  where this game runs the world, `n.traveler` of Frieren, Rimuru and released roamers); `fullRest(hours)` clears on
  8 h or more before restoring (rest() passes its hours; co-op sleepTo and rest(8) count); `doze()`/`wake()` clear
  after 8 h lying down; ninth.js Guest Room the same. Battle copy-back and defeat()'s duel branch skip wounds when
  `meta.spar || meta.unhurt` (all four spars already had spar; startZenberuDuel now has unhurt, and his victory sets
  `beatenDay` (one challenge a day) instead of hurtUntil +2 days; the story's Zaryusu fight still sets hurtUntil).
  Land militia injuredTill 3 → 1 day. Removed guildbase `healBonus` (infirmary/healer "heal faster" text gone; the
  daily full restore stays). Tests: tests/injury.test.mjs (6); tests/recruits.test.mjs updated.
- **Searing: an on-hit burning affix** (owner asked for burning on ranged weapons, "like Venomous"). affixes.js
  `searing` (x 'onhit', st 'burn'; 10+5g%, 1+g a turn, 3 turns, exactly Venomous's numbers); ONHIT_OF.burn is now
  searing, so the Flamberge's own burn gives a Searing essence (its fire still gives Flaming); MATERIAL_ESSENCE
  alchemist_fire adds searing 1. README affix count corrected to 37. Tests: tests/onhit.test.mjs (7).
- **Several on-hit effects per weapon; skills and counters roll them** (owner: "a main weapon pistol with poison and
  bleed on-hit effects means its able to apply both... while using a skill. Counterattacks... should also work with
  all on-hit effects"). affixes.js `onHitsOf(x)` (x.onHits, else [x.onHit]) and setOnHit; a forged piece keeps
  every on-hit affix (`onHits`, `onHit` = the first); forge.js no longer refuses or replaces a second on-hit kind
  (only elements are one of a kind; mergeAffixes too). combat.js `weaponRiders(u, t)`: Flame Blade, added damage and
  each on-hit status; used by weapon-art hits, the off-hand blow (its own weapon's), and now counterBlow when the
  counter lands, and freeStrike (Zone of Control, Overwatch) when it lands. Codex/card text: poison and bleed say
  "+ 0.4 × your level a turn" (applyStatus adds lvl×0.4). Tests: tests/onhit.test.mjs (5).
- **Online: live portraits of your characters** (owner: "instead of a boring letter... a portrait of the character
  and they're animated and move their head around"). render/faces.js (one shared renderer, per-row 2D canvases,
  head look-around/nod/tilt over the idle), coopkeep.js `face` on kept records (faceOf/cleanFace/keptFace), worldindex
  chars carry `face`. Tests: coopkeep (24), worldindex (10).
- **Online screen redesign, and deleting characters from worlds** (owner: "I want to be able to delete characters
  from those worlds so they don't have to pop up"; "make the online world cards better"). coopui.js openCoop rebuilt:
  Your worlds as cards (`.coop-world.kind-*`, a row per character of yours with Play), Start or join panels, Open
  worlds; Manage toggle turns rows into Delete (`data-delown`/`data-delc`/`data-delfar`, Remove for empty
  far/invite worlds). Deletion: worldindex.js `deleteChars` (claims, refused while active), coopkeep.js tombstones
  `S.coopGone` / checkpoint `gone` (`isGone`: `real <= at`; `mergeGone`, `cleanGone`, `goneOf`; putKept refuses
  gone), carried by checkpoint/restoreCheckpoint/welcome; index entries carry `gone`. Coop.forgetSave/goneFromSave.
  CSS at the end of css/game.css. Tests: coopkeep (23), worldindex (9).
- **Co-op: the phone is offered characters it never saw** (owner's report: PC chose Mihe, leaving Aisha, whose last
  save was older than the phone's, so the phone neither asked nor listed her). chooseKept `seen` (coopkeep.js
  seenKept), worldindex.js `chars` per world entry (charsOf/mergeChars), coopui.js `[data-also]` filled again after
  syncIndex. Tests: coopkeep (21), worldindex (6).
- **Co-op: a world keeps all your characters** (`js/game/coopkeep.js` putKept/keptAll/keptOf/chooseKept/pickKept/othersKept,
  `coop.js` mineOf/welcomed, `ui/coopui.js` openCoop "Play as"/resumeSharedWorld, `worldindex.js` resumeElsewhere).
  Up to 4 characters per member per world (top + `alts`). The owner played Aisha (PC) and Mihe (phone) in wawaa's
  world; the old single slot let the phone push Aisha out. `chooseKept` returns `{S, left}` now. Tests:
  tests/coopkeep.test.mjs (19).
- **Resume a shared world with the character it kept** (owner's report: phone, signed in as mihe, had a level 1
  "Mihe" in wawaa's world and never the level 75 Aisha played there on the PC). ui/coopui.js resumeSharedWorld (the
  device has its own save, nobody hosts) loaded the device's save and only merged the checkpoint's `chars` into
  `coopKept`; the kept character was offered only when joining a host (coop.js mineOf). Now both use
  coopkeep.js chooseKept (kept from `session.snapshot.chars[me]`; same character newer, or a different one by
  window.confirm), then restoreCheckpoint over it. Tests 12-13 in tests/coopkeep.test.mjs drive the real
  resumeSharedWorld with a fake world store; both fail on the old code. A kept Aisha-sized character packs to
  about 32K characters (KEEP_MAX 600K), so size was not the cause.
- **Auto momentum: no endless buff loops** (owner's report: Rimuru, and some of the owner's own characters, kept
  renewing buffs instead of attacking). rpg/battleai.js:
  - guardLike(ab): no power, and a buff, or a non-heal non-summon single-target self/ally ability.
  - u.aiGuardRun: counted in runAI. A guard-like plan adds one; any other plan, or an item, resets it.
  - bestPlan: a guard-like plan's value is scaled by 0.5 ** aiGuardRun. From a run of 2, bestDo (the best plan that
    is not guard-like) is taken instead, if worth > 0.5 and no worse than holding still.
  - tests/ai_momentum.test.mjs: the old AI gives 0 strikes in 30 acts against a high-mdef soul eater; now at least 1
    in 3, with no buff runs longer than 3.
  - Checked against real saves: mihe slot 1 and mihee (no change or slightly shorter fights), and Aisha's online
    party from pg/party/mihe.json (Fog Knights' buff turns down by about a third; fights 68-76 steps vs 77-94).
  - Clementine hanging back in the mihee save is her low saved HP (116/289) and level, not this loop.
  - A level-86 Rimuru alone against a level-86 Elder Soul Eater still struggles: its magic defence and drains against
    his damage are balance, left as they are.
- **Rimuru and Shalltear use strong abilities** (owner's report: both only used basic attacks and skills). The battle
  AI was not at fault: given the spells, it casts them by expected value. The kits were the problem.
  - sim/rimuru.js FUSE / synthesize(c): per-stage bands (15/30/50/75; Black Hole first at 75). Each band reached gives
    its first spell; every 3 analyses (predation.samples) fuse one more, the highest band first. It counts from what
    he knows, so it is idempotent and old saves catch up. Called from absorb, from rimuruHour (start, and after the
    hunt's XP), and in game.js after battle XP for a party Rimuru (journal "synthesized"). The old rule (fuse only
    when a prey gave nothing new, at even samples, level 30+) almost never fired: the mihee save's level 34 Rimuru had
    137 analyses and no synthesized spell.
  - data/monsters.js shalltear: + purification_javelin, vermilion_nova, einherjar, charm_gaze, bloodlust. New
    abilities purification_javelin / einherjar (data/abilities.js) and MONSTERS.einherjar (her double: her stats,
    attack only, once a battle, until it is destroyed: #376). Names are the story's (volume 3); numbers this game's. Blood Frenzy stays
    at the cave only (README: at the watch she stays in control).
  - Tests: rimuru.test.mjs "synthesis", canon_kits.test.mjs "Shalltear fights with her own".
- **Breaking into the Tomb** (owner's request; README "Breaking into the Tomb"; this game's own rules).
  - rpg/invasion.js:
    - The way in: breach/breachOpen/breachLeft, a 2-hour window from scenes.js watchWon (every win, Shalltear too).
    - forceIn: stance enemy, heat, faction −60 or lower; no audience owed after it. leftTomb runs on leaveTomb, on
      load, and when taken by the defenders.
    - FOES / foeOf: who each resident fights as, and at what level (the story's levels where it gives them).
      civ: cannot fight, so they run for the defenders. beast: no roll.
    - forceChance: 'cha' (Charisma + persuasion) or 'str' (Strength + level), minus rank.
    - wonOver / winOver: per resident id, for the rest of that day.
    - slain: a story person goes through NZ.fallen (revenge); anyone else is `minor` (no revenge, and
      nazarickPeriodic does not announce the raising).
  - game/tomb.js:
    - guest() with via 'force' lands on f1 with `forced` and `hostile` set. A forced visitor gets no alarm on
      arrival; a ring-borne enemy still does.
    - personOf / confront / forceRoll / attackOpt / attackPrompt / residentUnit / residentFoes / fightResidents /
      killed. The blanket "nobody deals with the enemy" refusal in use() is gone; Gates serve anyone.
  - game/household.js:
    - talk() confronts a hostile visitor first (beasts and mute residents excepted).
    - Every menu has Attack. refresh drops the fallen. No ten o'clock closing for a hostile visitor.
  - game/floor.js:
    - mayVisit lets a forced visitor onto every floor that is not `ring`.
    - Cocytus, Albedo and Pandora confront like the rest.
    - The Throne Room's Death Knights (mute) let the enemy past only while neither stands there (doorsClear /
      doorKnights).
  - game/ninth.js: the east-wing maids confront too (wingLook gives them a look in battle). No discount for the
    enemy. The master's door is warded. The Guest Room is open to one who has talked round its maid. askSixth works
    for the forced.
  - tests/invasion.test.mjs (15). tests/guild_ring.test.mjs test 6 now follows the new rule (talk first; a failed
    talk raises the alarm).
- **Nobody stands inside anybody else** (owner's report, anywhere in the game; README "Nobody stands inside anybody
  else").
  - sim/npcs.js spreadOut(targets, solid, taken, room):
    - Whoever already stands at the spot keeps it, then the first by id.
    - The others take the nearest free cell: indoors within 4 paces, reached around walls (nothing at head height);
      loose targets (out in the open) within 2 paces.
    - Sleep targets and taken cells (clerks) are held first.
  - game/entities.js syncNPCs collects every target first, spreads those within NPC_DROP + 4, then applies. The
    result is cached until a target changes (spreadSig). About 1 ms in node in the worst evening.
  - Entities.separate(dt, P) runs every frame for npc/comp/clerk within 40 of you, pushing apart anyone closer than
    SEP_R (0.7). Fixed and never pushed: clerk, lying, talking, remotePose (a co-op guest's copy), sleeping, or an
    NPC walking a path. A companion gives way 2:1. A push never goes into a solid block. e.sepT lets a companion
    stop within 1.6 instead of 0.7 for a moment, so it doesn't walk straight back in.
  - Measured on E-Rantel's roster at 7:36 pm: 88 people sharing a cell before, 2 after (the full adventurers' inn;
    separate() parts those two).
  - tests/crowding.test.mjs (8).
- **Whoever minds your shop stands behind its counter** (owner's, this game's own; README "Whoever minds your shop").
  - rpg/careers.js: clerkOnDuty(S, pid, hour) for 7:30 to 19:00 (CLERK_HOURS, a shopkeeper's 'shop' hours).
    - hiredClerk(pid, sh) gives a seed from pid and since, so it is the same stranger every day. sim/npcs.js
      clerkName names them.
    - Your merchant (S.made job 'merchant') is not on duty while in S.party or c.caravan.
  - world/structures.js ownedPlan: plan.meta.clerks[pid] = {x,y,z,yaw}, behind each counter and facing it.
  - game/entities.js syncClerks: entities of kind 'clerk' (shopId, who). They are not in S.npcs. game.js lookTarget
    and interact open the career shop card.
  - ui/minimap.js services: an 'own_'+pid entry at the counter, with keeper, hours and note. The mini-map draws the
    clerk as a person.
  - tests/shopclerk.test.mjs (5).
- **The Fallen Angel race; Angel and Fallen Angel Spiritualists** (owner's, this game's own; README "The Fallen
  Angel"). data/races.js fallen_angel (shunned), five racial classes in data/classes.js (fallen_angel,
  fallen_archangel, lord_of_the_fall, knight_of_ruin, apostate), their rolls (data/roll_racial.js, roll_kin.js kin
  'fallen', callings.js forms), ENERGY.fallen in data/raceclass.js (holy spells turn dark; unfitFor bars holy skills).
  Unique passive Wings of Ruin (data/unique.js fallenHost; combat.js fallenHostArrives, called from racial.js
  uqOpening; racial.js uqRuinOf/uqRuin for the lash). combat.js fallSummon makes Summon Angel's angels fallen.
  Spiritualist req opens to angel/fallen_angel with their own racial classes (classes.js req pure.own;
  character.js checkReq/classStatus); data/spiritualist.js FALLEN_PRAYERS (18 arcane versions, harm every foe;
  worship.js lightOf). Fallen Angel Bard: passive fallen_muse (abilities.js; combat.js fallenMuse/FALLEN_MUSE ×1.25
  chance, ×0.75 resist on charm vs angel/human) and character.js bardFree (no gear rule; kits.js too). Holy Water
  only: adds 'fallen'. The Fall: character.js canFall/fall/FALL_OF at karma ≤ −150; game.js fallCheck (hourly),
  offerFall, doFall; ui.js sheet button. Looks: models.js RACE_LOOK (halo 'cracked'), folk.js wings tip/halo,
  looks.js FALLEN_WINGS/FALLEN_TIPS/wingTips. tests/fallen_angel*.test.mjs. **Open:** the owner wants the look to
  follow Tactics Ogre: The Knight of Lodis's fallen angels; not matched yet (waiting on a picture or description).
- **Released story recruits vanished from the world** (owner: "They shouldn't disappear from the world... They
  become roaming characters like freiren and rimuru"). New sim/roamers.js: takeToRoad turns a story recruit let go
  (Game.releaseMade, Game.lairGone when not dead) into a road traveller (n.traveler = their build, n.roamer,
  n.route at the haunt nearest where they were let go, aff -5 or -15, S.made/guild/lair entries removed; Frieren and
  Rimuru go back to their own sims instead, role/title restored). roamHour (Game.worldHourly) walks them between
  HAUNTS by day, ≤30 m an hour, rests 4–12 h at each, camps at night. backOnRoad (loadState, host or solo) migrates
  old saves' released/left story recruits. dialogue.js roamerTalk: Travel with me (Game.recruit; dismiss sends them
  back to the road), Come back to my guild/lair (Game.guestJoin, now open to n.roamer), gift, news; below 0 aff only
  the gift. joinStory refuses a roamer (no doubled levels). Co-op rewind: takeToRoad keeps S.fallen[id] {road, made,
  npc, lair, rank}; coopvote.js keepPerson keeps n.leftAt people as they are, reviveOwn adds backFromRoad. New
  tests/roamers.test.mjs (6); lair, recruits, frieren, rimuru, coopguild, coopvote, coopstory, story_talk pass.
- **The edge roads' labels named only one land each** (owner stood at the East Road and saw no Council State): the
  travel menu always listed both lands, but the prompt read "East Road (to the Baharuth Empire)". world/geo.js:
  edge_e is now "East Road (to the Baharuth Empire and the Council State)", edge_w "West Road (to the Royal Capital
  and the Holy Kingdom)". questmap and longroad tests pass.
- **Grounded (stormward) had no source** (owner asked where to find it): no item had a lightning resist and no
  material held it, so Grounded and the Prismatic resonance could not be made. rpg/forge.js MATERIAL_ESSENCE:
  storm_glass is now [['shocking', 4], ['stormward', 4]] (like Dragon Scale, you choose which to pour); its desc in
  data/gear.js and README's forge list say so. tests/forge.test.mjs: Storm Glass gives Grounded III on armour, not on
  a weapon, and every ward Prismatic needs has a source.
- **Clever and Wise had no source either** (owner: "fix clever and wise too"): MATERIAL_ESSENCE book_history (History
  of the Kingdom, 60 gold) = Clever 2, book_gods (The Six Great Gods, 60 gold) = Wise 2; their descs say so.
  tests/forge.test.mjs: every affix in AFFIXES has a source (a piece's own make or a material), so a new affix with
  none fails the suite.
- **E-Rantel herb stall was walled in** (owner could find no herbs for sale): the south row's west stall slot
  (mk.x - 8, mk.z + 6) lay inside the inner wall's east gate tower (ER.towers {786, 694, r 2}), so its keeper,
  stall_3 Liesel Graf (Herb Stall), stood sealed in stone. world/structures.js: the stall offsets are now
  [[-8,-6],[0,-6],[8,-6],[8,6],[0,6],[20,6]]: the herb stall has the square's south-east corner and stall_5's food
  stall stands on the street east of the square (x mk.x + 20, before the middle wall's tower); the market painter's
  bbox runs to mk.x + 23. Positions come from the plan, so old saves and co-op worlds move with no migration.
  tests/erantel_market.test.mjs (2): every keeper's and customer's spot is standable, walkable from the fountain and
  out of every wall tower; one herb stall, on the square. (tests/sim.test.mjs "resting restores…" fails before this
  change too: not looked at.)
- **Co-op request board: each player's own** (owner: an Iron plate, Aisha, in a world whose host is a higher plate
  could take nothing; then "the quest board will no longer be a shared quest board"). The first try (a shared board
  with a share for every member's plate, `coopRanks`) is gone. Now:
  - `board` is out of coopsync.js SHARED, so the board is neither sent nor taken (nor in the checkpoint);
  - game.js `ownBoard()`, run each hour for every co-op player (`hourly`) and when the board window opens: once per
    board day (6am to 6am) it runs `Q.refreshBoard` for the player's own S.rank, seeded by day and member key; the
    first time (`S.boardOwn` unset) it takes down the old shared board left in the save and drops `coopRanks` and
    `boardFor`. `{ teams: this.runsWorld() }`: a guest's board does not touch the shared S.teams;
  - game.js worldHourly(6) refreshes the board only when not in co-op; TU.daily team posts still go on the host's;
  - sim/quests.js refreshBoard(S, t, seed, o): `o.teams === false` skips the teams-take-work pass; solo unchanged;
  - ui.js openBoard keeps the rank sections (`details.bsec`, css/game.css; open/shut kept in `ui.boardOpen`).
  - tests/coop_board.test.mjs (8).
- **Roblox port dropped** (owner: "we are not doing them at all"): the four paused tasks are gone, and AGENTS.md,
  README and docs/ONLINE.md said dropped. Later deleted altogether (see above).
- **Battle ground: walking round fire** (owner: "make the AI smarter by avoiding walking into fire or other field
  effects"). combat.js:
  - `groundHarm(u, g, entering)`: what the ground does to u in HP, as hazard() does it (fire and thorns on stepping
    in and at a turn's start; holy, defiled, spirit ground at a turn's start; resist, wards, Fortress, wet count;
    below 0 is good for u). `groundLasts(g)`: still there at u's next turn (g.until > turn + alive count).
  - `reachable(u)` keeps Pareto labels of (cost, harm) per cell; each cell gets its least-harm way within the move,
    then the shortest, so everyone (the player's clicks too) walks round fire and thorns when the move allows. Nodes
    carry `harm`.
  - `chargePath(u, tx, tz)` (act uses it) and `pathHarm(u, path)`.
  - battleai.js `posValue`: the flat fire −18 / thorns −4 / holy ±12 replaced by harm (n.harm plus the end cell at
    the next turn if it lasts) weighed ×1 to ×2.2 by HP left, −60 if it would kill; good ground counts. A charge is
    valued with the fire on its run. Fear, rout, lead-out and civilian moves subtract `groundCost(u, n)`. Laying
    fire or thorns under a friend costs 4 more. Test: ai_ground.test.mjs (7/7).
- **Window notices float** (owner: notices pushed the window's buttons down, then back up, so people spent attribute
  points they did not mean to). game.css `.mtoasts`: sticky, height 0, pointer-events none.
- **Counters reworked** (owner: any weapon, by range, any damage; once per attack, area spells yes, enemies too). See
  the "Counters: any weapon, by reach" note below. Not asked, left alone: Instant Counter still needs a melee weapon.
- Owner's small asks: Seal of Choice value 1500 (15 gold), Die of Renewal 1000 (10 gold); a rewind vote needs two people,
  the host and one other online player voting yes (coopvote.js REWIND_YES = 1, neededFor; other votes keep the
  majority); after any of your own arena fights, won
  or lost, Game.arenaReturn puts you in front of the arena's master (arenaSpot: the master's entity at M.gate, or the
  gate, two steps toward M.out, facing them; Game.defeat no longer sends you to M.out). Tests: arena 25/25,
  coopvote 14/14.
- **Codex of Rebirth** (owner: "make a codex item that changes race too"; this game's own). items.js codex_rebirth
  (book, `rebirth: true`, 30000c), sold at the Magician Guild (society.js SHOPS.magic) and in the crypt_hoard pool.
  game.js `rebirthErr(who, race)` and `rebirth(who, race)`: CH.changeRace then CH.unmakeLevels({ guess: true }),
  BB.tidyLook, S.npcs[id].race, redressed. readBook(id, who, pick) routes to it. ui.js confirmRebirth(c): race list
  then confirm; buttons on the Character sheet and the book's detail. The Seeds/Incense path now sets S.npcs[id].race
  too. Test: respec.test.mjs (7/7).
- **Co-op rewind to Day 1, and the dead back** (owner: "go back as far as day 1. and rewinding should also bring back
  any dead npcs, including npcs that were lost, like clem"). coopvote.js:
  - SNAP_DAYS = Infinity: every dawn is kept (CoopVote.store drops the oldest only when the device is full).
  - `dawns()` adds the first morning ({ day: 0, t: START_TIME, first: true }) when the device never kept it and
    `g.startingWorld` exists; `pastAt(st, day)` builds it from Game.startingWorld() (game.js, after coopQuit: a new
    game's shared parts) with the current edits (the land is not turned back to Day 1).
  - `rewound(cur, past, people, t)`: kept people (party, lair, guild...) with alive false and deathT >= t are alive
    again (deathT, deathCause and the `<story>.dead` flag dropped); a kept recruit's `<story>.joined` flag stays.
  - `settle()` calls `reviveOwn(S)` (S.made[id].gone let go when the world has them alive) then
    `g.reviveFallen(ids)` (game.js): restores the companion, puts them back in the lair from `S.fallen[id]` (written
    by lairGone for anyone leaving the lair, dead or not) or LR.addMember, or back in S.guild.members.
  - coopui: the Day 1 entry is labelled "the world as it began". Tests: coopvote 13/13, lair 24/24 (Clementine
    killed in the lair, world turned back to Day 1, back at her rank).
- **The Chronicle** (owner's design: "the clock keeps running and events pop up for you to join or skip"). There is
  no separate story clock: events come at their canon times.
  - director.js:
    - askable(G, ev) is the old dueSoon filter, minus nearness.
    - dueSoon now returns due events wherever you are: { ev, why, start, def, how, near }. `how` is the INVOLVES
      reason when you are not near. (From the opening on, never before it: #379.)
    - HOLD = 12: runDirector holds an untouched, askable event for up to 12 h past its time while G.asks() (a game
      with a ui and live), so a player who is busy (fight, Tomb, road) is still asked once free.
    - Headless tests have no `live`, so nothing is held there. The feojera test now runs to day 181 for that reason.
  - live.js check(): near → the old ask(); far → ui.openChronicle(id, how). askCine() does the same for cine world
    events (god_battle now carries `cine: DUEL_EVENT`).
  - sim/chronicle.js:
    - storyNodes(G): state done/now/next/later, open, barred (from cineWorld.verdictOf).
    - sideNodes(G): Wise King, Brain, Zenberu while their door is open.
    - travelSecs: 700 blocks/h on foot, 1400 riding, minimum 5 min. aboutTime, landAt.
  - game.js:
    - chronicleBusy, chronicleGo (instant, into a foreign city via chronicleMove), chronicleCine.
    - chronicleNext (solo: waitUntil its opening, then go).
    - chronicleTravel (waitUntil the walk's time; co-op instant), chronicleAbroad (edge walk, then journey),
      chronicleHome.
    - waitUntil(t, label, done) advances the clock in 2-hour steps.
    - Rest wakes you when an event is due; the sharedSleep check skips while the Chronicle is busy.
  - ui.js tab_chronicle (key N, after Map): ask card (Go there now / Let it happen without me / Decide later, plus
    "You hear of it because …"), map, selection card, story list. The World tab's old "Chronicle" heading is now
    "News".
  - Co-op: everyone online is asked, no vote, the first to go has it (coopstory).
  - Tests: tests/chronicle.test.mjs. events.test.mjs and feojera.test.mjs were updated to the asked-anywhere rule.
- **Emptied lake** (this game's own): director.js lakeEmpty(G) is true when ≤25% of the five tribes' lizardmen (6+
  known) are alive and free. zaryusu_duel, lizard_first and lizard_second then take the 'lake_empty' branch
  (emptyLake: flag lake.emptied, chronicle, rumour). lizard_second sets nazarick.lake_asked, and adds +30 heat if
  flag lake.killer is set (dialogue.js startNPCFight sets it when you kill a lake lizardman).
- **Rimuru and Frieren into your guild or lair** (owner: "they can be in my party but I can't send them to my guild or
  lair"; Frieren's three-day trip must not count). game.js guestJoinErr(id, where) / guestJoin(id, where, stay):
  from the party or the wild, guild or lair (lair needs a bed); Frieren with n.until set is refused. Sets guildNPC
  (+lairNPC), S.made, LR.addMember kind 'story' (STORY_AMBITION rimuru/frieren 0: never challenge), guild.members.
  ui.js tab_party "Join your guild/lair" buttons + choice (keep with me / send now); Dismiss reads "Send to the
  lair/guild" for members. dialogue.js scholarTalk/tempestTalk now call guestJoin (both homes).
- **One Take all in a chest** (owner: "only one take all button, and it takes all of the contents"). ui.js openChest:
  the per-section "Take all" buttons are gone; one `data-takeall` beside "In the chest" takes coin and every stack,
  one steal() for the total, a toast of what was taken, and shuts a chest that isn't yours (o.mine keeps it open).
  Stack buttons read "Take 1" / "Take N" (and "Store 1" / "Store N"); the pack side keeps "Store all" per section.
- **XP by each member's own level** (owner: level 4 with Rimuru and Frieren, killed the mine's troll, no level). The
  level factor (1 + 0.12 × (foe lvl − L), 0.1..2.5) used the party's AVERAGE level, so Frieren (65) cut everyone to
  ~25%. game.js battleXP(kills, L, o) now pays each by their own L (totalLevel + pendingLevels); xpEach() for the
  victory line. coopaway.js fightGains(kit, foes, who) / fightGainsBy / xpEachOf / xpByOf; coopguild g.guard and
  coophire h.fought send xpBy beside the old xp (older hosts read xp). tests/xp_level.test.mjs.
- **Shop shelves** (owner asked: kept buying gear they couldn't wear). Every shop's equipment shows the level needed
  and who in the party can wear it, green ▲ / red ▼ / blue = by auto-equip's gain % (autogear.js shelfGear over
  partyChars filtered by dressable). Clicking gear goes ui.js shopBuy → shopCompare (tabs per member with ◀ ▶ arrows,
  itemCompareHTML + equipPreviewHTML, "Buy for …") → shopEquipAsk (equip on whom, or keep). Non-gear still buys at
  once. Wired in openShop, openAbroad (market, city shops, Eight Fingers), openArena prizes (marks), openNazTrade,
  pgui.js trading post (o.later: no equip prompt). tests/shelf.test.mjs.
- **Counters: any weapon, by reach, any harmful attack, once per attack** (owner asked; also: drain, dodged blows):
  combat.js act() = withCounters(actNow): damage() (not dot/env) and a miss in resolveOn mark each one struck at
  (ctrMark, ctrQ); once the action is over each marked unit gets ONE counterBlow (Sixfold Slash, Magic Arrow's bolts,
  Twin Magic: one chance; an area spell: everyone it hurt). counterBlow needs hostile(t, u) (a friend caught in an
  area spell never answers), t not disabled, answers(t, u) = u in targetCells(t, 'attack') (weapon reach, a bow's
  minRange 2, LOS for shots, smoke, hidden). Guns and bows shoot back (anim 'shoot', "fires back"). Enemies too.
  Spiritualist prayers landing (worship.js landWorship) are wrapped the same way; Hallowed Ground/Choir ticks are not.
  Birdman Stooping Dive (racial.js noCounter) blocks counters to melee dives only. battleai: counterChance (no ranged
  bar), reachesCell, attackReach/answersNext (guardValue, Taunt), expectedDamage out.risk = cc × plainHit once per
  attack; threat.js ctr by reach. Counter drains (never from undead or constructs). Passive texts say "attacks you
  within reach of your weapon, hit or dodged". Instant Counter still needs a melee weapon (unchanged; owner not asked).
  tests/counter.test.mjs, ai_combos.
- **Recorded score** (owner's priority: "too simple, too AI"; wants anime-OST quality, many tracks, battle variety,
  character themes). js/audio/score.js: TRACKS (id, cue, sec, wave, prompt), FALLBACK (a cue with no track borrows a
  neighbour's), THEMES (monster ids / npc ids / names → theme cue), pickCue(ctx), areaCue(). js/audio/scoreplayer.js
  plays it on the music bus: rotation per cue, crossfade at index.json loopEnd, resume a place's track, stingers
  (sound.js victory/defeat/levelup call score.sting first). sound.js update order: custom soundtrack > score > MOODS.
  game.js soundCtx adds battleKind() (arena/war/tomb/story/undead/field), foeIds, areaCue. Setting
  `musicStyle: 'generative'` turns it off. Files: music/<id>.mp3 + music/index.json (tools/music/index.mjs: ffprobe
  duration, EBU R128 gain to -16 LUFS, loop window). **Making tracks:** `node tools/music/gen.mjs --wave 2` (or
  `--only a,b`) calls api.elevenlabs.io/v1/music through curl; the key is a network secret on the cloud environment
  (header xi-api-key), never in the repo. Then `node tools/music/index.mjs`. Owner's plan is ElevenLabs Starter:
  30,000 credits a month, about 750 credits a minute of music (10 s = 125). Wave 1 (31 tracks, 33 min) used this
  month's credits; credits reset 2026-12-20: make wave 2 then (in TRACKS, wave: 2, ~40 min). Owner also has Suno,
  which has no API: their own tracks go in through Settings → Manage soundtrack. Tests: tests/score.test.mjs.
- **Tournaments every day in every arena, with the party entering; champions fight daily and grow** (owner's
  request; this game's own). rpg/arena.js: `cupDay` is always true. `cupEnter(S, id, L, you, others)` puts down
  one slot per entrant (`{you, ours, char:'player'}` / `{ours, char, id:'own_'+char}`), fee each, a 16-slot draw
  with a first round when more than 4 (`cupRounds`, `cupRoundName`). `cupMine` lists the undecided own matches of
  the round (own-vs-own included); `cupFought` records one, and when all are in, `cupRound` fights the rest out and
  pays the purse if any own slot is champion (trophy item only on `r.cups === 1`). game.js `arenaCup(id, stake,
  watch, {who, key, as, how})`: 'fight' plays `as` alone (`startBattle({as})` keeps only that ally, controlled;
  `soloChars(meta)` for endBattle/defeat), 'watch' spectates, 'result' uses `boutUnseen`; an entrant not with you
  (`cupHere`) forfeits. Own-vs-own: the other is a JSON clone (`cupUnit`). Champion: once a day (`CHAMP_DAYS = 1`),
  `champKit(S, id, n)` grows one step per bout fought (`champBouts`), seeded shuffle of blocks of 6
  (`CHAMP_STEPS`: 2 level, 2 gear, skill, train); gear goes added piece → metal (`reworkPlan`) → temper → rune →
  affix grades (`gearUp`); beasts get `boost` (def/dmg/mdef/hp) instead. ui.js Tournament tab (who goes in, a card
  per own match) and Champion tab ("as they fight today"). Tests: tests/arena.test.mjs (24).
- **Shared co-op worlds no longer throw the host out when one save fails** (owner kept being kicked every few
  seconds). `Coop.publishWorld` (js/game/coop.js) used to `coopQuit` on any rejected checkpoint save. Now: a save
  with no answer / 5xx is retried next tick (its time kept in `landed`, since it may have landed); a 409 (the 45 s
  lease ran out: tab in the background, phone asleep, or a stale rev) sets `lapsed`, and the next tick calls the new
  `session.renew(landed)` (js/game/worldsession.js, added code only): a claim without loading the checkpoint,
  accepted when the server's rev is ours, or ours+1 with a snapshot time in `landed`; otherwise it releases and
  returns 'taken'. Only 'taken', 401/403, or a hold busy for 3+ min close the world. Failing saves are toasted
  after 25 s, then every 2 min (`troubled`), with the reason; a 400 names the broken rule (`badCheckpoint`).
  `stopPublishing` clears the 10 s timer and visibility listener on every exit (they leaked on each kick). `leave()`
  renews first when the lease may have lapsed. Tests: tests/worldsave_retry.test.mjs. Checked live against the
  Worker with a throwaway account (zz-test-675): 500 KB to 5 MB checkpoints save fine; renew after a lapse is 'ok',
  after another device wrote it is 'taken'. **For Lemony Dime (server, not deployed by me):** server/worker.js
  `/worlds/` route does `return stub.fetch(...)` inside try without `await`, so a Durable Object exception skips the
  catch and Cloudflare answers with a bare 1101 page (no CORS header: the browser shows a CORS error).
  `return await stub.fetch(...)` would give a readable 500 instead.
- **Lupusregina's "Watch <place>" orders are gone** (owner hates standing somewhere 3 hours). In their place,
  "Sound out <place>" (rpg/nazarick.js `soundOrder`): talk with 3 different people in E-Rantel, Hollin Hamlet or
  Green Claw Village, 2 at the Roadside Waystation (Katze Plains dropped: nobody lives there). `Game.nazSoundTalk`
  (called from `openNpcTalk`) counts a conversation begun inside the place's area, each NPC once, never Lupusregina,
  the Tomb's own (NZ_FOLK_IDS) or companions. Old active watch orders become sound orders on load (`soundOrders`).
  Tests: tests/naz_sound.test.mjs, tests/nazarick_travel.test.mjs.
- **Unique race passives** (owner's request; this game's own): one per race, 36 in all. Data `js/data/unique.js`
  (`UNIQUE`, abilities `uq_<race>`, merged into ABILITIES), battle hooks in the `Racial` mixin `js/rpg/racial.js`
  (called from combat.js at the right moments; the AI values the usable ones in `uqValue`), sheet line
  `uniqueState`, battle view support in `battleview.js` (stow/unstow for Swallow Whole and Possession, mount/dismount,
  cone breath, frost and head ground cells; the foe card's `foeSightHTML` shows Brain Feast's intents via
  `Battle.intentOf` and Mana Sight's `casterTier`). README has the full list.
  - **Born Talent rolls only in the browser game**: `main.js` calls `rollTalents(true)`. Headless runs leave it off, so
    test humans have no talent unless given one (`newCharacter({ talent })`) and numbers stay repeatable. Story
    characters (`fixedKit`) get only `CANON_TALENT`. A respec keeps the talent.
  - Several passives were renamed so no two abilities share a name (Warpath, Body Toss, Bottomless Gut, Sheltering
    Wings, Overclocked Core, Bloodline Breath, Swallow Whole, Brain Feast, Stooping Dive, Fatal Allure).
    `tests/rolls.test.mjs` checks names stay unique.
  - Tests: `tests/race_unique.test.mjs`.
- **Gear perks shown everywhere** (item card rows for every bonus, compare/preview perk lists, auto-equip's
  "why" breakdown via `autogear.js explainGain`). Tests: `tests/gear_perks.test.mjs`, `tests/itemstats.test.mjs`.
- Rolls for racial class lines (commit `7347f03c`, "Racial class levels are rolled too").
- The Ranger's two dual-wield slots now suit a bow, since every bow is two-handed:
  - Level 1 was Two-Weapon Fighting, rolled against Off-Hand Parry and Weapon Finesse. It is now **Steady Draw**,
    rolled against **Stave Guard** and Weapon Finesse.
  - Level 9 was Two-Weapon Mastery. It is now **Bow Mastery**, rolled against Deadly Precision and Swift Hunter.
  - The three new passives are in `js/data/roll_skills.js`, are this game's own, and work only with a ranged weapon in
    hand.
  - `game.js loadState` moves old `rolls['ranger:two_weapon']` and `rolls['ranger:two_weapon_mastery']` to the new
    keys, keeping what was rolled.
  - Story ranger Imina now has the bow passives.
  - The dual-wield tests use a thief, and check that no Ranger slot teaches anything for two weapons.
- Co-op fixes (the owner plays with a friend; they reported these):
  - Other players now see your horse: under you while you ride (you sit in the saddle on their screen, not crouched
    on nothing), and tied up where you left it. `coop.js` myAvatar sends `ride`/`rg` or `hw`; `drawHorse` draws it.
  - A party member who hires or recruits someone while in the party is no longer told "your party is full": the
    leader's game sends its free places (`p.free`), and a member's game asks for one (`p.comps`, `gotComps`).
  - A party member's commissioned adventurers and team-up come into fights the other player starts
    (`coopbattle.js` kit `helpers`, `unitsFor`), and the fight counts against their own contract. The kit is the one
    sent with the "Join" answer to the battle invitation (Lemony Dime's 0.2.x invite flow, merged with this).
  - Browser test scripts for two players live outside the repo; the node tests are `tests/coopparty.test.mjs` and
    `tests/coopbattle.test.mjs`.
  - The owner's message about a bug "with 3 of us" (two players and a hired NPC) was cut off. In testing, a two-player
    fight with a hired companion played the same on both games with no desync. Ask the owner what they saw.
- Charm and held foes (owner's request):
  - A charmed unit now acts and attacks its own side (`combat.js hostile`: a charmed unit counts its own side as
    foes and nobody else; others still see it by its side; `startTurn` skips only stun, sleep and frozen).
  - The battle AI runs a charmed unit even if it is player-controlled (`battleview.js advance`). It only strikes:
    no heals, buffs, summons or items (`battleai.js bestPlan`).
  - Free strikes and overwatch need hostility both ways, so a charmed unit walks past its charmer's side unharmed.
  - Auto deprioritizes any foe that can't act next turn (stun, sleep, frozen, charm, and fear on AI-run units). A
    blow that wakes a charmed or sleeping foe counts as a loss of its remaining turns (`battleai.js heldBy`,
    `heldLoss`, `turnedBlow`; Charm's `statusValue` counts the blows it turns on its own side).
- Saves in the browser are packed (owner's friend: "Save failed ... exceeded the quota" in a co-op world). Every
  value of 4 KB or more in localStorage is deflated with fflate (`vendor/fflate`, MIT) and stored as text behind a
  mark (`js/game/localsave.js`), about a tenth of the JSON. `packAll` packs old saves when the game starts.
  `Game.makeRoom` frees space when a save still doesn't fit, and only drops things that can be had again.
  **Read and write saves only through `localsave.js` (get/json/set), never `localStorage.getItem`**: a raw read now
  gets packed text. `game.js` store, `coop.js` store, `coopvote.js` and `account.js` already do.
- Gun forms (owner's request: "swap volley for a gun skill"). Racial hunter lines rolled bow-only skills a Gunner
  can't fire: Gunner Frame and Sky Archer level 3 (Volley's roll), Sky Archer level 1 and Skeleton Archer levels 1
  and 3. `data/callings.js GUN_FORMS` gives each a gun form; `character.js callingSwap` uses it when `huntsWithGun`
  (more Gunner than Ranger levels, a tie to the one taken first). `knownAbilities` no longer drops a job class's
  own skill when a racial copy takes a form (a Ranger's Volley stays). Tests in `tests/callings.test.mjs`. A new
  bow-only racial hunter roll needs a gun form, or that test fails.
- Co-op death has no timer now (owner's request). Down, you lie there until raised or until you press "Wake at the
  temple now", shown at once. A player who beat you keeps their one gear try for `OWED_MS` (2 minutes) after you
  wake (`S.coopOwed`, tag `dowe`), and their game offers it as soon as they're back from the fight
  (`CoopDeath.offerTry`, from `cooppvp.js`).

- Co-op character on another device (owner's bug: played a friend's world on the PC, signed in on the phone, and had
  to make a new character). Co-op saves lived only on the device. Now the world keeps each member's character
  (`js/game/coopkeep.js`): `Game.save` of a co-op world calls `coop.keep.mine(data, now)`; a guest sends its own
  part of the save (`ownPart`: no shared world, no edits, no `coopKept`) packed as `{t:'keep', r}` straight on the
  link; the host's `hostGot` stores it in `S.coopKept[key]` (newest `real` wins, members only, `KEEP_MAX`);
  `welcome` sends `kept`; `welcomed` → `mineOf` picks it (no local copy, or an older copy of the same character by
  `whoOf` = `S.created`; a different character asks with `window.confirm`). `worldsession.js checkpoint` carries
  `chars` and `restoreCheckpoint` merges them (an additive change to Lemony Dime's file). Not built: Play on a
  device that has never had the world when nobody hosts (built next, below). Tests in `tests/coopkeep.test.mjs`.
  The account's own slots still don't hold co-op worlds: that would need the Worker's `/slot/` rule changed and
  redeployed.
- Play on a device that never had the world (owner's request). No Worker change: `js/game/worldindex.js` keeps the
  account's list of shared worlds in the existing world store, as a record of its own (`/worlds/ix<hash>`, code
  `INDEX`, the account its only member), using the same claim/release/finish lease as a world. `Coop.noteWorld`
  adds a world on `started` and on `openHost` with a session; `openCoop` calls `syncIndex` with the device's
  shared worlds and lists the rest (`[data-far]`); `resumeRemoteWorld` → `resumeElsewhere`: active → `coopJoin`,
  idle → kept character + `restoreCheckpoint` → `coopHost(true, session)`, nothing kept → `coopRemoteNew` (create,
  save, then the normal `resumeSharedWorld`). `claimWorld` now returns `snapshot` too. Local (unshared) worlds
  can't be reached this way. Tests in `tests/worldindex.test.mjs` run the real `SharedWorld` over an in-memory
  table. If the Worker is ever changed, keep the `ix…` records working (or move the list to an endpoint).

- **The Spiritualist** (owner's design, built to it; README → *The Spiritualist*; all this game's own). A human-only
  archetype class: `CLASSES.spiritualist` (tier `'archetype'`, max 60, `casterMult: 0.5`). Its requirements are
  human, Cleric 15, Bard 15 and Priest 10, and the new requirement kind `{pure: [...]}`: no levels in any class
  not listed (`character.js checkReq`). Once it has a level, `classStatus` locks every other class.
  - Data: `js/data/spiritualist.js`. It has 66 abilities (school `'worship'`, `worship: 'prayer'|'chant'`),
    `SPIRIT_POOLS` (22 slots, each rolling 3), `SPIRIT_GRANTS`, `CHARGE` (×1/×2.2/×3.6, MP ×1/×1.6/×2.2, lasts
    2/3/4), `chargeCost` and `BREAKS`. It is merged into `ABILITIES` and `POOLS`.
  - Stats: `derived().worship` (0.6 × Healing power + 0.6 × Presence) and `derived().wor` (passives with
    `mods.when: 'worship'`, which work only while gathering).
  - Battle: `js/rpg/worship.js`, mixed into `Battle`. `act` sends worship abilities to `beginWorship(u, id, x, z,
    {charge})`. `startTurn` calls `worshipTick`, which kneels or dances on, or `landWorship`. `this.wl`
    (`worshipLanding`) holds the landing's strength while it resolves, and `attackCalc`, `spellPower` and `forecast`
    read it. Breaks come through `worshipShaken`: `applyStatus` with `BREAKS`, `push` and freezing.
    `stopWorship` gives a sustain turn back. `worshipMarks()` lists the marks on the ground.
  - AI: `battleai.js bestPlan` adds `worshipPlans`, valued per turn spent, with the risk of a break per turn
    (`worshipRisk`). Foes value breaking one (`worshipStake` in `statusValue` and `actionValue`) and step out of marks
    (`posValue` with `C.marks`). `aiChantStep` moves a dancer.
  - View: `battleview.js choose` opens a charge picker (mode `'charge'`; keys 1-3). Orders carry `charge`, and there
    is a new op `'break'`. `keepsKneeling` keeps a kneeling player's turn open for *Keep praying / Stop praying*.
    Marks are drawn in `syncGround` (vfx types `wmark`, `wmarks`, `sanctuary`). A unit at prayer is drawn kneeling.
  - Five names in the owner's design clashed with existing skills (display names must be unique), so the
    Spiritualist's versions are named differently: Mending Prayer → Prayer for the Wounded, Clear Mind → Untroubled
    Mind, War Hymn → Hymn of the Host, Wrath of Heaven → Wrath from on High, Judgement → Last Judgement. The
    existing skills keep their names.
  - Also fixed: a battle could hang after using a targeted skill that ended the turn (renderUI drew target mode with
    `sel` already cleared). `applyOrder` now goes back to idle mode first.
  - Human-only everywhere: `classAllowed(race, id)` also refuses a class whose own `req` has a top-level
    `{race: [...]}` that leaves the race out (`raceOnly` in `character.js`), and `classBarText` says why (Human
    only). Its family in `data/raceclass.js FAMILY` is `'divine'`.
  - Tests: `tests/spiritualist.test.mjs`. The undead-heal test in `raceclass.test.mjs` counts only classes an
    undead race can take.

- **Bard: chooses its levels; Presence drives its odds** (owner's request, after a hard Bard Succubus run).
  - `CLASSES.bard.choose: true`. `character.js choosesFree(cls)`: `pickLevel` needs no Seal of Choice for such a
    class and spends none (`ui.js takeLevel` says "no dice, no seal"). `rollSlot` lets a `choose` callback return
    `undefined` to leave a slot to the dice, and marks a choosing class's chosen slots in `c.picked[key]`.
  - Creation: `ui.js rollStartingSkills` sends a Bard to `chooseStartingSkills` (cards via `choicePop`), and the picks
    go into the game as `cfg.picks` → `newCharacter({ picks })`.
  - Older saves / made NPCs: `unchosenSlots(c)`, `slotChoices`, `chooseSlot` (each dice-picked slot once); the
    Character page shows *Choose the N Bard skills the dice picked* (`chooseDiceSlots`).
  - Odds: `character.js BARD_SKILLS` (every song a Bard slot can hold, for any race, energy forms included) marks
    `ABILITIES[id].bardic`. `combat.js landOdds` (shared with `battleai.js landChance`): for `bardic`, chance ×
    clamp(1 + (Presence − 1.5 × mdef) / 50, 0.35, 1.5), capped at 0.95 (`BARD_ODDS`); else the old curve.
    `abilityFacts` adds a line on the card.
- **Bard songs cost no MP** (owner's request): every active in `BARD_SKILLS` has no `mp` and a `cd` (verses 1,
  Lullaby 3, the rest unchanged). `isSpellAb` counts any active of school `'song'` as a spell, so Silence, Widen
  and Silent Magic still apply. `rolls.test.mjs` allows a cost-free song with a cooldown.
- **Bard MP became Dexterity** (owner's request): `CLASSES.bard` has `mp: 0` and `growth.dex` 0.5 (was 0.25; its
  growth sum, 1.15, is the highest of the base classes because it replaced a 3-MP-a-level pool). Class growth is
  baked into `c.grow` as levels are taken, so `character.js GROWTH_FIXES` / `upgradeGrowth(c)` credit old levels
  with the difference once (`c.gv` < the fix's `v`); `newCharacter` sets `gv: GROWTH_V`, `game.js loadState` runs
  it for the player and companions (and clamps MP), and `addClassLevel` runs it before a level. To change another
  class's growth later, add a fix with the next `v`. Test: `bard_choice.test.mjs`.
- **Bard gear line and the Bard's rule** (**the rule is gone since #473: a Bard wears and holds anything, anyone a Bard's gear; only the gear line below still stands**). The last section of `gear.js defineGear`; every piece has `bard: true`.
  - Instruments (`instr()`, `instrument: true`) are `type 'weapon'`, `slot 'main'`, `weapon.two` (no shield, no
    off-hand), `dtype 'blunt'`, melee range 1, weak on purpose (owner's only balance request: every instrument's
    average damage stays below a wooden club's 3-6; no def/eva/acc/crit). Ranged ones, `SONG = { ranged, range 3,
    dtype 'sonic' }`: lyre (3), travelling_harp and starstrung_harp (4), thunderskin_drum (3). Everything else is
    swung or beaten. Tempering works (`lute+N`); since #474 affixes go into instruments as into any weapon (`items.js forgeableBase`), twice over (`affixTimes`). Clothes
    and trinkets are light on purpose: def ≤ 4, mdef ≤ 3, eva ≤ 2, no acc/crit; the test pins this.
  - Owner: "bard weapon damage should be based on cha". `derived`: `w.instrument` makes `statMod` the Charisma modifier
    (so `atkFlat` and `patk`; accuracy stays Dexterity), `itemStats` says "Damage uses Charisma". It goes by the
    instrument, not the class: a Fallen Angel Bard's sword is still Strength.
  - The rule, `character.js`: `isBard(c)`, `bardRefuses(c, it)` (a Bard and a non-Bard item), `BARD_ONLY` (the
    refusal text, checked in `equipProblem` before the two-hand/shield check). `derived` and `weaponOf` ignore a
    refused item, so stale gear on a Bard counts for nothing (a sword is Unarmed). `bardMisfits` / `bardStrip(c,
    inv)` move non-Bard gear to the pack. `ui.js takeLevel` asks in a popup before a character's first Bard level
    and strips on accepting; `newCharacter` and `kits.js startingKit` give a Bard only Bard gear (a lute in hand,
    unless the body has no hands: dragon, magical beast).
  - **Presence gear counts** (owner's fix: "any other equipment that increases presence, a bard can wear").
    `items.js raisesPresence(it)` (pres > 0, attr.cha > 0 or mods.presPct > 0) and `bardGear(it)` (`it.bard`, or
    raises Presence and is not a weapon or shield) are the one test; `bardRefuses`, `bardMisfits` and `kits.js`
    use `bardGear`, never `it.bard` directly. `itemStats` shows "Bard's gear: a Bard can wear it" on such pieces.
    The def/mdef caps the test pins are for the `bard: true` line only (a Laurel Crown has mdef 5 and is allowed).
  - The one-time refund, `upgradeBard(c)` (`c.bv` < `BARD_V`): hands back every Bard level, and any `only` class
    held by someone it isn't for, as `pendingLevels` (subtracting class growth, clearing that class's `cls:` rolls
    and picks), returns `{bard, other, codex}` (codex: Bard plus another non-racial job class). `game.js loadState`
    runs it for the player and `S.companions` (lair members and followers live there too), adds a
    `codex_unmaking` for each codex, journals each refund, then `settleGear` (drops unknown ids, moves a non-acc
    item out of acc1/acc2, strips a Bard). A Spiritualist gets `c.bardOwed`: `classStatus` lets Bard past the
    Spiritualist lock while it is > 0, `addClassLevel` counts it down. To refund again later, raise `BARD_V`.
  - Family traits in `traits.js`: `encore` (strings; `encoreCut` takes 1 off a song's cooldown ≥ 2, never a
    `SONG_LOCKS` song; used in `combat.js act` and the `battleai.js` lookahead), `carry` (pipes; `abilityRange` +1
    for a numeric-range song), `resonance` (drums; `applyStatus` +1 turn to a song's ill on a hostile, never
    `SONG_LOCKS`), `harmony` (harps; `HARMONY` ×1.3 on song heals in `spellPower` and song regen in
    `applyStatus`). `autogear.js SONG_GEAR` scores those traits as Presence for a unit with Bard levels.
  - Looks: `folk.js weaponGrid` (detailed) and `models.js weaponGrid` (classic) draw lute/fiddle, flute, pipes,
    tambourine/drum/wardrum, lyre, harp; `INSTR_TONE` colours them by `vis.metal`. `battleview.js shotAct/loose`:
    lyre, harp and wardrum play the 'channel' action and loose a note (`vfx.orb`) instead of an arrow.
  - Sources: `treasure.js SHOP_RANKS.inn_fine` (the Golden Pavilion) and `.cloth`, `society.js` General/Village
    stores, CACHE_GEAR, BOSS_GEAR `vampire_bride`, BUILDING_LOOT `manor`. Tests: `bard_gear.test.mjs`,
    `bardshaman.test.mjs`, `kits.test.mjs`.
  - Mind resistance: `combat.js landOdds` multiplies the odds of charm, fear and sleep from a hostile source by
    `t.resist.mental` (clamped 0-2); `mental: 0` is immunity (character.js derived). Test: `mental_resist.test.mjs`.
- **Frieren-only study classes** (owner's request): `classes.js` `only: 'frieren'` on magic_scholar,
  mana_specialist, elementalist, arcane_researcher, ancient_magus, grand_magus, magical_theorist, spellbreaker,
  transcendent_mage (Lemony Dime's Frieren commit add6fc10 added them). `classBar` refuses them unless `c.id ===
  'frieren'`; `upgradeBard` hands them back from anyone else on load. Archmage (original) stays open.
- **Succubus holds** (owner's request): a charm or sleep a Beguiling unit (`u.beguile`, the Succubus race) puts on a
  foe is marked `held` (if it lasts ≤ `HELD_MAX` = 6 turns), and `damage` no longer strips a held one; it ends by
  its turns or a cure. The AI knows (`statusValue` counts every turn; `heldLoss` sees no break). Test: every
  charm/sleep in the game is finite and ≤ 3 turns (World Items' "charm" is `worldPower`, a side change, not a status).
  - Tests: `tests/bard_choice.test.mjs`.

Not started yet, in rough order of what the owner asked about:
1. The Kingdom's war (the Katze Plains battle) as scenes. Respect the rule about which canon characters can be on
   screen.
2. The Holy Kingdom as walkable places.
3. Great events that change depending on what the player did.
4. More of the story's events as playable or watchable scenes (use the cinematic engine in `js/cine/`).
5. The later story.
6. More of the Tomb.

Before starting any of these, read `README.md` → "Not finished yet" and `EXPANSION.md` for what exists and what the
rules are. Big features usually need data in `js/data/`, logic in `js/game/` or `js/rpg/`, UI in `js/ui/ui.js`,
tests in `tests/`, and a README section.

## Checklist for every change

1. Make the change, keeping to the style of the surrounding code (short comments that say why).
2. Add or adjust tests and run the affected files; run the full suite for big changes.
3. Check it in the browser if it touches the screen. Phone width (about 400px) matters.
4. Update `README.md`: what now works, what is this game's own, and what is still missing.
5. Commit to `main` with a clear message saying what changed and why. Push, then check the Pages deploy run:
   `gh api "repos/Mikale4/overlord-new-world/actions/runs?head_sha=<sha>"`.
6. Tell the owner in a few plain sentences what changed and whether it is live.
