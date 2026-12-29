# OVERLORD — THE NEW WORLD online

The plan for playing the web game online with other people, and every design decision made so far. Decisions marked
**(suggested)** were proposed and stand unless changed; **(open)** ones still need an answer.

## How it is built

Built the way the online play in Blockade and Knockback is: **the players' browsers connect to each other
directly.** No server of the game's own, nothing to pay for. (An earlier plan, a server per world on Cloudflare,
was dropped for this.)

- **Connections.** WebRTC through PeerJS: the free PeerJS service only introduces the browsers to each other, then
  they talk directly. **Open worlds are listed** on two free public MQTT brokers: each host keeps a short note there
  (the world's name, its host's name, how many are in it, the day), which the broker deletes by itself when the
  host's browser goes away. Joining by code still works when the list cannot be reached. Both libraries come with
  the game (`vendor/peerjs`, `vendor/mqtt`).
- **The host's browser runs the world.** Any saved member can host it, and up to 9 others join with its
  5-character code. The host's game runs the world's clock and everything the world does on its own: the director
  and its story events, rival guilds and adventurer teams, markets, nations, the world's hourly and daily
  changes. Each player's own character, party, bag, money, quests, request board and relationships are worked out
  in their own browser, exactly as in solo.
- **What is shared** (`js/game/coopsync.js`) is the world, kept apart from each player's own things:
  - the people of the world: where they are, alive or dead, their work (how each one regards *you* stays yours);
  - the world's flags (your own ones stay yours: who you have met, your shops, your sparring wins);
  - chests, teams, nations, markets, relations, story outcomes, cleared places and their kills, shop stock,
    rumours and the chronicle;
  - the blocks changed in the borderlands, and the trees growing back.

  Changes go out as small differences once a second, both ways; the host passes on what a guest changed. What
  players own and have built (shops, guild houses, lairs) shows in everyone's world.
- **The guild's request board is each player's own** (Game.ownBoard), not shared: every player's game puts up a
  board every morning at six for that player's own plate, so a low plate in a world with a high one still finds
  work, and what one player takes is gone from their board only. Only the host's game lets the adventurer teams
  take work off a board, since it keeps the teams.
- **Everyone sees everyone**, ten times a second: walking, riding (on their own horse, which the others also see
  tied up where its rider left it), with their followers, a name over each head.
  Chat with Y, or in the co-op panel.
- **Saves.** A co-op world is saved on each member's device, in a slot of its own, apart from solo saves and from
  account sync. For local worlds, open the latest copy first. Shared worlds load the server checkpoint.
- **Who gets in.** A player is known by their account (signed in) or by a name they choose on that device. The
  first time someone joins, the host is asked to let them in; after that they are a member (up to 10) and come in
  without asking.
- **When the host goes.** If the host closes the world, the others are told at once; if the host's browser or
  connection just goes away, within about 30 seconds (a heartbeat on its own timer). Everyone keeps their character.
- **Trust.** As in Blockade and Knockback, the game trusts the players' browsers: a guest's browser could lie about
  its own character. It is meant for friends.
- **Weak spots.** Some networks (school or work Wi-Fi, some mobile data) block WebRTC; the free services can be down
  for a while. Players in a world can see each other's IP address, as in any game played this way.
- Files: `js/net/link.js` (connections; the list of open worlds), `js/game/coop.js` (hosting, joining, the clock,
  everyone's places, chat, the heartbeat), `js/game/coopsync.js` (what is shared), `js/ui/coopui.js` (the screens),
  `tests/coop.test.mjs`.
- For tests, `window.OVERLORD_NET` points the game at a local PeerJS server and MQTT broker, or `{ local: true }`
  links pages of one browser with no network.

## Build order, and where it stands

1. **Done:** co-op worlds on the web. Making one; hosting it; the list of open worlds; joining by code; letting a
   player in or refusing; each player's own character in one world; seeing each other; the shared world (people,
   flags, blocks, chests, story outcomes, what players own); chat; saving on every member's device; member hosting; the host leaving or vanishing.
   A guest follows the host clock. Travel and crafting are instant. Only unanimous sleep skips time.
   Full rest requirements and daily limits still apply.
2. **Done so far:** messages between players and the player menu (walk up to a player, press Use: say something to
   them alone, invite them, ask to join, join or watch their fight, look at them); parties between players
   (`js/game/coopparty.js`); battles together (`js/game/coopbattle.js`, see Battles); death in a co-op world
   (`js/game/coopdeath.js`, see Death); fighting players (`js/game/cooppvp.js`, see Fighting players); the wild's
   monsters shared (`js/game/coopmon.js`, see Inside the world); the story's events for whichever player is there
   (`js/game/coopstory.js`, see Inside the world); where a full rest is allowed and the once-a-day limits (see
   Time); premises another player owns (see Inside the world); votes (`js/game/coopvote.js`, see The host and
   votes); offline activities (`js/game/coopaway.js`, see Offline activities); commissions between players
   (`js/game/coophire.js`, see Inside the world); players' guilds and lairs (`js/game/coopguild.js`, see Inside the
   world); players on the wanted posters (`js/game/coopwanted.js`, see Fighting players).
3. **Done:** offline activities, commissions between players, players' guilds and lairs.
4. **Done:** the Proving Ground expansion (option A): each world's Ranked Ladder and the trading
   post (`js/game/pground.js`, `server/worker.js`; see The Proving Ground expansion). It needs the save program
   redeployed once, and says so in the game until it is.

## The main menu: worlds

- Like Terraria, the main menu lists your worlds and lets you make new ones.
- **Solo worlds are private.** Nobody can join them. They play exactly as the game does now.
- **Co-op worlds are separate.** They are made by a party of players (below), and only its members can enter them.

## Co-op worlds

### The party before the game
- A co-op world has up to **10** members. **As built:** its founder makes it from Online on the title screen, then
  gives friends its code (or they find it in the list of open worlds); the host lets each new player in once. A
  player is known by their account if signed in, otherwise by a name chosen on that device. (The first plan: a
  party formed before the game, invited by account name or link, every member with an account.)
- Hosts can start fresh or open a copy of a solo slot. A first-time guest creates a character or brings
  a copy of their solo build, equipment, inventory, coins and recipes. World state comes from the host.
  Repeat visits use the per-world save on that device. There is no automatic write-back to the solo source.
- **Your character on another device.** As built (`js/game/coopkeep.js`): the world keeps each member's latest
  character. A member's game sends its own part of the save (not the shared world) to the host after its co-op
  saves (`{t:'keep'}`), the host keeps it in its save (`S.coopKept`, members only) and hands it back in its welcome
  (`kept`). A member's record keeps up to four characters, one per `who` (`S.created`), each its newest: the last
  played on top, the others in `alts` (`ALTS_MAX` 3, the oldest dropped). Checkpoints carry everyone's top record
  before any alts (`keptOf`, `CHARS_MAX`). A device with no copy plays the kept one (asked which, with several); an
  older copy of the same character gives way to it; another character played since this device last saved the
  world (`coop_<id>_meta.real`), or one this device's save never knew the world keeps (`seenKept`, taken before the
  checkpoint is laid over it), asks which to play. A guest's save takes the welcome's `kept` too, so it is asked once.
  The account's world list (`worldindex.js`) names your characters per world (`chars`, merged across devices), so
  every device's card can offer them. The Online card's **Play as** (`want`) picks any kept one. The
  character a device had when another is picked is kept too (`left`, sent as `{t:'keep'}` or put in the restored
  save). A member who picked a save to bring (Join a world), or left it on **Make a new one** (`ui.fresh`, set by
  the Join-by-code card only, not by Play or resume), but already has a character in that world is asked once
  (not first which kept one): OK brings the picked one, or opens character creation, Cancel plays the one already
  there (`Coop.welcomed`, `ui.visitor`). The one set aside is never written over: it goes to the world's keeping
  (`{t:'keep'}` to the host) and into the new character's own save (`setAside`, put in `started`), so the Online card
  lists it with a Play button. The card lists kept characters for a world joined by its code too, not only shared
  ones (Play then joins by the code: `coopJoin(code, null, id, false, 0, who)`).
- **Play on another device.** As built (`js/game/worldindex.js`): each signed-in account keeps a list of its shared
  worlds (`{id, name, code, founder}`) in the world store, as a record of its own (id `ix` + 46 hex characters of
  SHA-256 of `onw-worlds:<member key>`, code `INDEX`, one member: the account), claimed and released like a world.
  Only that account can claim it. Online fetches it (adding the shared worlds saved on that device) and lists the
  worlds not on the device; Play (`resumeElsewhere`) claims the world: an active session is joined by code, an idle
  one is restored from its checkpoint onto the character kept in `chars` and hosted, and a member with nothing kept
  is offered a new character made in the checkpoint's world.
- **Portraits** (Online rows; `render/faces.js`, `coopkeep.js faceOf/cleanFace/keptFace`). A kept record and an
  index `chars` entry carry `face` ({ id, race, sex, look, eq: the five slots that show, form/monster/preset }, look
  at most 2000 characters); an older record's face is read out of its `data` once (cached). One WebGL renderer draws
  every row's bust into the row's own 2D canvas at 24 fps (on-screen rows only, none while hidden), one new figure a
  frame, framed from the head's bounding box; it disposes itself when its canvases leave the page.
- **Deleting a character** (Online, Manage; `worldindex.js deleteChars`, `coopkeep.js` `coopGone`). Delete claims
  the world (refused while it is active), lays `{[member]: {[who]: at}}` over it (`mergeGone`: each the later time,
  `GONE_MAX` 40 a member, members only), drops those characters from its kept records, and finishes with the
  checkpoint's `chars` and `gone` rewritten; the account's list entry loses them too (its `gone`, so another device's
  copy of the list doesn't add them back). A kept record is deleted while `real <= at` (`isGone`): `putKept` refuses
  it, `restoreCheckpoint` and a host's welcome (`gone`) apply the deletions before the kept characters, and every
  checkpoint carries `gone` on. A save of the character newer than the deletion (played again) is kept again. The
  device's own save of the world goes when its own character is deleted (`Coop.forgetSave`); another character's
  deletion is laid over the save (`Coop.goneFromSave`). With none of yours left, the world comes off the list
  (`forgetWorld`). The SharedWorld DO stores the snapshot as it is, so no server change was needed.
- The founder can close the session and save the current state into a chosen solo slot. This keeps the
  code and membership under privateWorld for reopening. Other members keep their own co-op copies.
  Reopen from the updated solo slot to include private progress. Coordinate before taking turns hosting.
- **The creator can be offline.** Visitors keep separate characters and reconnect by code.
  A player who spared Clementine owns the rematches. Legacy saves use the creator (see README for recovery).

### Inside the world
- Everything plays as it does in solo. Each player recruits NPCs and makes their own NPCs the normal way and can have
  a full team.
- **Recruiting story characters is first come, first served.**
- **Monsters, as built** (`js/game/coopmon.js`, `tests/coopmon.test.mjs`): the wild's groups appear around each
  player as in solo, on that player's game, which moves them. Each game puts its groups that another player on the
  same map is within 150 m of into its avatar (ten times a second, through the host), and the other games draw them
  there, moving as they move. A group goes for whichever player is nearest and free (noticing them by what their
  body is doing: running is loud), and when it runs a player down their game is handed the group and the fight
  starts there. Walking into another player's group, or choosing Attack on it, asks its game for it; the group is
  handed over and fought as your own. While a group is being fought the others see it standing still, marked as
  fighting: they can join that fight from the fighting player's menu, not start their own. What is left after a fight
  stays with whoever fought it. A group whose player walks more than 120 m from it is handed to another player
  within about 100 m of it, if there is one. Groups at places (a lair's guards, a camp) are made on every game where
  they always stand; one a player beats (shared) is gone from every game. A guild contract's groups, raiders on your
  land, the road's ambushes and the riot's demons stay with the player whose they are.
  If two players reach for the same group at once, the game it is on hands it to the first to ask and turns the
  other down.
- **The story's events, as built** (`js/game/coopstory.js`, `tests/coopstory.test.mjs`): the host's game runs the
  story (sim/director.js) and every player's game asks its player before an event near them or concerning them, as
  in solo, with two choices: Take part, or Carry on as usual ("Let the time pass" is gone, see Time). Taking part
  asks the host's game, which writes down whose it is (shared): the first to ask has it, and anyone asking after is
  told who does. From then on it plays out on that player's game, which runs the director for that event alone (its
  people, its fight, its choices); the host's director leaves it be, and nobody else is asked about it. An event that
  comes with nobody having taken it plays out on the host's game if the host is there; if not, and it has a scene,
  the host's game hands it to a player who is there (on the same map, within its distance, not down or fighting),
  whose game plays it. With nobody there it happens unseen, as in solo. What came of it (outcomes, flags, the people)
  reaches everyone with the shared world; what is a player's own (rewards, standing, journal) stays theirs. A player
  who leaves the world before their event is over gives it back: the host's game plays it again from its start, or
  resolves it unseen.
- **Premises another player owns, as built:** a shop (bought or rented) or a house that another player has shows
  as theirs, with their name, and cannot be bought or rented, even while they are offline (each player's game puts
  what it owns into the shared world: coop.js syncNow, Game.premisesOwner). Known gap: two players buying the same
  place within about a second of each other could both get it, as nothing holds it while the news travels.
- **Other players use the same menu as NPCs:** talk to them, attack them, ask to join their party, and so on.
- **Parties between players.** A player in your party takes one slot, the same as an NPC, under the party's normal
  capacity (you plus 3; plus 4 with a guild or lair; one more with barracks). If the party is full, the leader sends
  someone back to their guild or lair, or lets them go, to make room.
  - **(suggested)** The joining player's own NPCs come only if there is still room; the rest go to that player's guild
    or lair, or back to where they were recruited if they have neither.
  - **(suggested)** The leader decides where the party goes: coach rides, the guild ring's teleport and other trips
    move the whole party, with a notice to the other players. Anyone can leave the party at any time.
  - A player in another's guild or lair counts as having one (you plus 4).
  - Each party member gets full XP (no splitting), as now. In battle each player controls their own character and
    their own NPCs; the leader cannot control another player's character.
  - **What each player sees of it** (#475): the Party page is one list, "Your party (4 of 4)": you, your companions,
    then each other player (who leads, whose account) and those with them, with their looks, level and health; the top
    left of the screen has them under your own. Each game sends how its own are once a second at most, when it changed
    (`Coop.vitals`, on the avatars), and the leader's `p.state` says how many the party can hold.
  - **As built** (`js/game/coopparty.js`): invite or ask from the player menu (an ask goes to the party's leader);
    the answer is a bar at the top of the screen, and an invitation lapses after a minute. A player takes one place
    under the leader's room (Game.maxParty); their companions come while there is room, and the rest wait at their
    home if they have one, otherwise where they stand, until their player leaves the party. When the leader teleports
    or goes abroad or back, members within 40 m choose Follow or Stay (not into the Tomb, onto the long road or onto
    someone's land: they are told where the leader went). Anyone can leave; the leader can let a member go; if the
    leader leaves or drops out, the next member leads. A full party makes room the usual way: the leader sends a
    companion to wait (Party menu) or lets a player go. A member who hires or recruits someone while in the party
    takes one of the leader's free places for them, if the leader has one (the leader's game tells the members how
    many places are free; a member's game asks for one when their companions change).
  - The Party tab lists the online roster separately from your own companions. Gold marks the leader
    and turquoise marks other players on your map. The minimap points toward distant teammates.
    Teammates on other maps appear in the legend with their region instead of a pin.
- **Direct trades and gifts** (`js/game/cooptrade.js`). Open the player menu and choose Trade or send a gift.
  Offer copper or plain backpack items. You can request copper or another item. The recipient confirms the amounts.
  Payment waits in the recipient's save until the sender saves the exchange or declines it. A lost reply can be
  retried when both players are back in the world. Keep the same saves until the exchange finishes.
- **Shared hunts.** A helper with the same contract ID and stage receives credit for defeated groups.
  Watching gives no credit. Ordinary monster jobs place a wild group at the marker and share it with nearby players.
- **Guilds and lairs.** Players can join each other's guilds (guilds that players run; registering at the
  Adventurers' Guild does not count). A player is in at most one guild at a time, and a player in a guild cannot be
  part of anyone's lair: a guild and a lair are separate sides, never both.
  - **As built** (`js/game/coopguild.js`, `tests/coopguild.test.mjs`): a player who leads a guild or holds a lair can
    take other players into it. Walk up to them: "Invite <name> into <guild>", or, the other way, "Ask to join
    <guild> (<name>'s guild)"; the one asked answers with a bar at the top (a minute), and the host's game checks it
    and writes it down (shared, never turned back by a rewind). A player is in one at a time; whoever leads a guild or
    holds a lair joins nobody's; and while in one, a player cannot found a guild or take a lair. A member leaves, or
    the leader puts them out, from the player menu or the co-op panel (which lists them; so do the Guild and Lair
    tabs). It ends by itself when the leader no longer leads that guild or holds that lair, or when either of them is
    removed from the world.
    - In a guild: the beds and chests of its base (the house it was founded in) are the member's, as they are the
      leader's: a full rest there, and no trespass or theft. A guild seated on its leader's land has no base for
      anyone else (nobody else can reach that land).
    - The Lair tab shows members the leader, fellow players and known residents. When an eligible NPC yields,
      a member can propose recruitment. The online leader must approve and have a free bed. The leader manages the recruit.
    - In a lair: a full rest at the lair (as its lord now has too), and the "Guarding the lair" choice for while they
      are away (see Offline activities).
    - Either way, the party room of one with a guild or lair (you plus 4).
    - Also: a lair another player holds cannot be taken by anyone else, even standing empty.
    - Not built: guild members sharing the guild's treasury, rooms or NPCs (those stay the leader's), or members
      raising NPCs for it.
- **Quick lessons** (part of the class overhaul, so not live yet: `sim/mentors.js` quickOffers, `game/mentortalk.js`
  quickLearn): Frieren and Rudeus each teach a class, and each travels with one player at a time. While one of them is in
  another player's party, guild or lair, your own request board sells their lesson: the class at once for 5 platinum, its
  true awakening for 20, once you have what it stands on. Whoever has them learns by talking to them, as from any mentor.
- **Hiring a player** is a commission, never a recruit (players are not NPCs). It is posted on the Adventurers' Guild
  request board or asked of the player directly. **The player being hired sets the price, and it is paid up front.**
  - The Guild holds the payment and pays the hired player as the job is done. The hired player sets the length (a
    number of battles or days). If they quit or log off early, the unearned part goes back to the one who hired them.
  - **As built** (`js/game/coophire.js`, `tests/coophire.test.mjs`): each member sets their terms in the co-op panel
    (a price in gold for each battle or each day, and how many: up to 20 battles or 10 days) and ticks whether they
    are for hire while they are here; while they are away their character is for hire if its activity is "Available
    for hire". Whoever is for hire shows on the request board ("Players for hire") and in the menu you get by walking
    up to them. Anyone hires, with room in the party: a member of a party hires into one of its leader's free places
    (the characters they hire count among what they bring, game/coopparty.js), and a player a member hires joins the
    party through its leader (`p.bring`; the one hired takes the leader's word because the `h.ask` named the leader).
    - A player who is here is asked (a bar at the top, for a minute). If they take it, the hirer pays the whole price
      at once, the hired player joins the hirer's party and plays their own character in the fights the hirer starts
      (see Battles), and the Guild pays them their price after each fight they were in to its end (won or lost), or
      at each day's turn.
    - A character whose player is away comes with the hirer, a pace behind, with as many of its companions as there
      is room for, and they fight on Auto in the fights the hirer starts (not in the Tomb), rested for each. Its
      pay and half of what each fight would teach it go to its player, who finds them in the summary on return.
    - The host's game keeps the contract (shared, never turned back by a rewind). It ends when it is done, after 10
      days, when the one hired leaves the party or the world (or their player comes back, for a character), when the
      hirer lets them go or leaves the world, or when a hired character falls in a fight. The part not earned goes
      back to the hirer at once, or when they are next in the world.
    - A member's hires come into the party's fights: a player they hired is in the party and is asked like anyone in
      it; a character they hired is named in the member's kit (`stands`: the contracts), and the game whose fight it
      is makes its units from its own copy of those contracts (`CoopHire.memberStands`: theirs, on, for a character
      away), on Auto, under the member (not in the Tomb, not in a fight between players). The member's game reports
      the fight for the contract, as for one of their own.
    - Not built: posting a request for a player who is not for hire.

### Time
In solo the clock is yours: it stops for menus, conversations and battles, and jumps when you sleep, stand a watch,
pray, craft, wait for a coach or travel. In a shared world one player's jump would jump everyone.
Solo worlds keep their clock exactly as now. In co-op:
- **Shared clock.** Menus and combat leave the clock running. Travel and crafting happen immediately.
- **Sleep together** (Rest or a bed) proposes an eight-hour skip. The host polls every connected player,
  including non-party members. Busy players, a refusal, a timeout or a changed roster cancel the vote.
  The host simulates up to eight hours and sends everyone the wake time, stopping early for scheduled events.
  Players stay in place. Ground sleep gives partial recovery. Individual rest options remain available.
- **Sleeping.** A **full rest** (HP, MP and SP back, for you and your party) happens at once, but only:
  - in an inn room you paid for;
  - in one of your houses or anything else that belongs to you (**(suggested)** a guild's base counts for all its
    members, a lair for its members: built, see Guilds and lairs);
  - in your own bedroll, which has to be bought (sold at general stores and inns). **(suggested)** In the wild it
    keeps its risk: monsters may find you as you lie down.
  - Anywhere else (someone else's bed, the bare ground) you sleep in real time and get up whenever you like, with a
    slow recovery while you sleep: a little more than walking around. **(suggested)** 5% of HP and 7% of MP per game
    hour asleep there, against 3% and 5% awake (a game hour is 3 real minutes).
- Where time was the only price (praying for karma, working a paid shift, volunteering for reputation), the thing gets
  a once-a-day limit instead, so it cannot be repeated endlessly for free. Things already limited (the watch on the
  walls is once a day) stay as they are.
- **As built** (`ui.openRestCoop`, `Game.doze`, `tests/cooprest.test.mjs`): a bed, or Wait (T), offers
  "Sleep (a full rest)", at once, in a room you paid for, your house, your guild's base or the base of the guild you
  are in, your land, within 40 m of your lair or the lair you serve in, or in your bedroll anywhere (out in the wild
  it keeps its risk: you may be woken by monsters coming). Anywhere else, or with no bedroll, choose "Lie down and
  sleep here": you lie down (others see you lying there), the clock runs on, and you get back 5% of HP and 7% of MP
  per game hour until you move or jump. There is no waiting the hours away in a co-op
  world, and the Tomb's benches have no "Wait an hour". The once-a-day limits: praying at the Four's altar, and at
  the dark altar under the cemetery, once a game day each. The game has no paid shifts or volunteering; the watch,
  outings, time with your children, brewing with Lizzie and the Tomb's residents were already once a day.
- "Let time pass" on events is gone (built: game/live.js offers Take part or Carry on in a co-op world).
- Every player online is asked about each of the story's events when it is due, wherever they are, and decides for
  themselves, with no vote (built: game/live.js; far from it, the Chronicle opens on it, sim/chronicle.js). The
  first to take part has it, played out on their game (game/coopstory.js). The Chronicle's travel happens at once in
  a co-op world, like all travel there; it never moves the shared clock, so it offers no "go to the next event now".
  **(suggested)** A missed event can be seen again by a rewind vote (built: see The host and votes).

### Battles
- **(suggested)** A fight belongs to the party that started it; other parties nearby get a "join the fight" choice.
- **When several players' turns come back to back, they act at the same time** (built: see Turns taken together below).
- **If a player does nothing for 2 minutes on their turn, Auto takes over for them.** **(suggested)** It keeps playing
  for them until they touch the controls again.
- **(suggested)** Enemies grow with the number of players, the way the Tomb's defenders already size to the party.

**As built** (`js/game/coopbattle.js`, `tests/coopbattle.test.mjs`):
- When any party member starts a fight, every teammate receives an automatic invitation.
  Available players have 20 seconds to join or decline, including in the Proving Ground and NPC duels, but not in a mentor's one-on-one test.
  The fight starts after all replies or 22 seconds. Only players who accept travel to the fight.
  On roads, in estates or in the Tomb, they participate remotely. Live PvP invites teammates to watch.
  Busy or downed players stay out of combat. Each one who joins brings the companions with them, the team out on a
  job with them and the adventurers they commissioned (who stand aside from a foe too far above them, as in solo,
  and whose contract counts the fight on their own player's game). Any
  other player can ask from the player menu to join a fight already on (their people step onto the field at the edge
  nearest them) or to watch it. Duels, the arena, the war, the Tomb, the story's set pieces, raids and fights on
  someone's land stay closed to uninvited players.
- **Lockstep.** The battle engine is deterministic (its dice are a seeded generator), so the owner's game sends the
  whole battle once and every game plays it from there: the enemies' turns and the companions on Auto are worked out
  alike on each. What a player does on their turn goes to the owner's game, which numbers everyone's orders into one
  sequence and sends each to every game in the fight; each plays them in order. After every order each game compares
  a fingerprint of its battle with the owner's; a game that has drifted is sent the owner's battle as it stands. A
  player joining part way comes in at a turn every game reaches alike.
- While waiting for a player, the battle owner also sends a turn and state check every 1.5 seconds.
  This catches differences after enemy actions. A dropped End Turn gets one retry if the turn,
  actor, order number and battle state still match. A stale command cannot end a later turn.
- Each player commands their own character and companions and uses their own bag. The enemies get a quarter as much
  health again for each player after the first.
- Auto: 2 minutes idle on your turn and Auto plays it, and goes on playing your turns until you press Take over. A
  player who drops out of the world is played by Auto to the end.
- Fleeing takes only you and yours out; the fight goes on for the others. If the owner leaves, they hand the fight
  to the next player in it (or, if the owner drops out of the world, the next player takes it on).
- Rewards on each player's own game: full XP for every kill (no split), the coin split evenly between the players
  who stayed to the end, the items dealt out in turn (in the same order on every game). Each player's real character
  and bag take what the fight did to the copy it played with (charges, things used). A story foe's consequences count
  for the owner.
- **Turns taken together** (`rpg/combat.js` openTogether, `tests/coop_together.test.mjs`). When the turns next in line
  belong to different players (one each, on the same side, units they command themselves: not a companion on the
  AI, and not with a foe's turn between them), they all begin at once. Each player chooses for their own while the
  others choose for theirs; the battle bar says who else is choosing ("Choosing at the same time as Mira"), and every
  open turn is ringed. Orders still go to the fight's owner, who puts them in one sequence, and every game plays them
  in that order as they come, so the battle stays the same everywhere. An order made before another player's was
  played (they were quicker) is still played, after theirs; the engine checks it then, as for any order. A
  teammate's order that plays while you are choosing a target or have the bag open leaves your choice as it was.
  Each turn's 2-minute idle timer runs on its own. A player's units take their turns one at a time, as before.
- A player whose side loses goes down (see Death), as do the others in the fight who lost with them.

### Offline activities
- Each player sets what their character does while they are offline. Online players see the character in real time.
- **Offline characters are placed like story characters, not walked.** They are simply at the place their activity
  needs them, the way Momon is at the inn one hour and at Carne the next: no pathfinding through grass and buildings.
  A character hunting wolves stands where wolves are found; when the job is done it appears at the guild board,
  without walking back. **(suggested)** Its NPCs are shown with it; online players can walk up to it to talk, hire it
  or attack it.
- **Their fights can be seen.** Not a cutscene: a normal battle where the character stands, fought on Auto. Online
  players nearby can **spectate** it (as wagered arena bouts can already be watched) **but cannot join it**.
  **(suggested)** When nobody is near, the same fight is worked out the same way, just not drawn.
- **(suggested)** Choices: train (slow XP), work a job (money), take guild board missions (only ones the danger rating
  calls Easy or Fair for the party; fought on Auto, or unseen when nobody is near), guard your guild or lair,
  available for hire (other players can commission the character at the price its owner set, paid up front; it fights
  on Auto in their party), or away.
- **(suggested)** Offline gains run at about half the rate of playing, so playing is always better.
- An offline character that loses a fight is sent back to where it last slept and never dies, but it **forfeits a
  small fraction of its money**, and a pickpocket can only take a small fraction from it: 5% of the gold it carries
  when knocked out, to whoever beat it; up to 2% to a successful pickpocket. Each player can take
  money from a given offline character this way at most once a day, so nobody can farm someone who is away.
- **(suggested)** While active, the character lives normally: its NPCs stay with it, wages and upkeep are paid, it
  ages, and income comes in. On "away" it leaves the world with its party and recruits, and all of that pauses (raids
  on its lair or land too).
- It only happens while someone is playing the world; when nobody is on, the world is not running and nobody falls
  behind. On return the player gets a summary of what the character did.
- **(suggested)** If you leave the world's party for good, your recruits go back to where they were found.

**As built** (`js/game/coopaway.js`, `tests/coopaway.test.mjs`):
- In the co-op panel each member picks what their character does while they are offline: **Away** (the default: it
  leaves the world with them, and nobody can find it; unless they are on the wanted posters: then it lies low where
  they were last seen, and can be caught there), **Training**, **Working**, or **Guild board missions**. What it
  fights with is their character and the companions in their party as they last were, rested; the coin it carries is
  their purse. Their game keeps this up to date in the shared world while they play.
- While they are offline, the host's game runs it, hour by hour, from 6 am to 10 pm; at night it sleeps where its
  player last slept (if they never have, outside E-Rantel's common inn). Rates, about half of playing:
  - Training: 3% of the experience each of them needs for their next level, every waking hour, in the yard by the
    north barracks.
  - Working: the level plus 2 in copper every waking hour, hauling at the granary.
  - Guild board missions: every 4 waking hours, a group from the hunting grounds 150-300 m out of E-Rantel (open,
    level country; the wild's own tables, trimmed to the party as the wild's groups are), and only one the danger
    rating calls Fair or easier. It is fought on Auto by the battle engine, not drawn: half the experience and coin
    a win would bring, no loot. Beaten, it goes back to where it last slept, loses 5% of the coin it carries and
    rests 8 hours. Between fights it stands at the guild's door.
- **Placed, never walked:** it stands at its activity's spot (outside the barracks, the granary, the guild), at its
  fight for the game hour after it, or where it sleeps, with its companions a pace behind. Everyone in the world
  sees it there, named "(away)".
- **Its fight can be watched.** Walk up to it while it stands at its fight and press Use: Watch the fight. It is the
  very battle the host's game fought (the same seed and the same units on a level floor), played out on Auto where
  it stands, turn for turn, with the same result. Nobody can join it.
- **Attack it**, anywhere it is drawn (not during its fight, while it rests after a beating, while someone has hired
  it, or if it is in your party): its party fights on Auto and never dies. Beaten, it goes back to where it last
  slept and the winner gets 5% of the coin it carries. Losing to it is losing to its player (knocked out in a town,
  down elsewhere). In a town it is assault, as on the player.
- **Pick its pocket**: the same chance as an adventurer's pocket (Dexterity, Stealth, thief, assassin and ninja
  levels), up to 2% of what it carries. A failed try is a theft for the guards.
- Each player can take money from a given character this way once a game day (the host's game keeps count).
- **The summary.** Back in the world, the player is shown what happened (the hours trained or worked, the missions
  won and lost, the experience each got, coin earned and lost, and each fight and theft with its time), and their
  game adds it to their character and companions.
- **Available for hire** (see Inside the world: Hiring a player): the character waits outside the guild until someone
  hires it; while hired it goes with them, so it cannot be attacked or watched at its work.
- **Guarding the lair**, offered only to a player who serves in another player's lair (see Inside the world: Guilds
  and lairs): in its waking hours it stands in the lair, and when a raid comes while the lord is in the world it
  fights on Auto beside the lord's people, whether the lord fights it there or lets them meet it unseen. A raid held
  teaches it half what the raiders are worth (adventurers are worth no experience, as for the lord); beaten, it rests
  8 hours. Each raid is in the summary on return. It can be attacked and pickpocketed like any character away.
- **Wages, upkeep and income** (`Game.ownDaily`, `Game.ownCatchUp`, `tests/coop_ownaway.test.mjs`): on return, the
  player's own game runs every day turn the world went through without them (the last 30 at most), for what is
  theirs alone: the wages of those they hired, their horse's fodder, the people they made (work, earnings, upkeep),
  their fiefs, shops and army pay, the guild's rooms, their lair's work and food, and their land (tenants' wages, the
  fields and workshops, the market). Nothing that needs them there: no raids are set on their lair or land and no
  challenge comes in their lair for those days. What it came to is in the summary on return (with what their
  character did, if anything), and each day's lines under "What happened". (S.ownDay, their own: the last day turn
  their game ran.)
- Not done: guarding a guild (a guild's base is never raided). Ageing and raids on what a player owns do not happen
  while they are away.

### Fighting players
- PvP is part of the point. **PvP is always on, everywhere.** Players can attack each other whenever they want.
- **In the Proving Ground and in any town**, a player who loses is knocked out, not killed: sent to the inn.
- **Outside towns** (the forest, the roads, the wilds, anywhere with no inn or place to recover), a player who loses
  **dies** (see Death).
- **Offline characters** can be attacked anywhere (not while someone has hired them). They never die: they are sent
  back to the last place they slept and forfeit a small fraction of their money (see Offline activities).
- **(suggested)** In towns, guards treat an attack on a player as a crime, as on anyone else.
- **Players on the wanted posters.** Killing civilians, or very negative karma, puts a player on the wanted posters,
  and other players can take the poster, hunt them and attack them.
  - **(suggested)** Killing a player who did not attack you first is murder: karma falls, and enough of it puts you on
    the posters. Defending yourself costs nothing.
  - **(suggested)** The bounty is paid by the town, as for NPC felons. The poster comes down when a hunter brings the
    player in or kills them, or when they pay their fine at a guard post (as monster players already can).
  - **Going offline does not escape a poster.** A wanted player stays wanted and can be caught while offline.
  - **The hunt is cat and mouse, like a multi-stage quest.** For an offline player the poster marks where they were
    when they were last online. When a hunter reaches that spot, the marker moves to where the character is now (its
    offline activity may have taken it elsewhere), on the map too, and so on until the hunter catches up.
    **(suggested)** For a wanted player who is online, the marker shows where they were last seen and moves the same
    way each time a hunter reaches it.
  - **(suggested)** A wanted player who is caught pays their fine from their money, the poster comes down, and the
    town pays the hunter. A player caught while offline finds it in their summary on return.
- **As built** (`js/game/cooppvp.js`):
  - Walk up to a player who is not in your party, press Use: Attack. A prompt says what losing will cost here and
    whether it is a crime, and asks you to be sure. The one attacked cannot refuse (only a player in a fight, a scene
    or already down cannot be reached). Their game sends what they fight with (their character, the companions with
    them, their bag), and the fight starts on both games.
  - It is a fight together (see Battles): the same battle on both games, each player moving their own, the
    attacker's game putting the orders in sequence. The one attacked sees their side drawn as theirs (blue) and the
    attacker's as the foe (red). Other players can watch it but not join. Party members of either are not drawn in.
  - In a town (a settlement of the borderlands, or a city you walk; not your land or the roads) the loser is knocked
    out: they come to outside the nearest inn on the map (where you fell, if there is none), at a fifth of their
    health, Injured, with nothing taken.
  - Anywhere else the loser falls (see Death), and only the player who beat them gets the try at their gear.
  - Running from it (either side) ends it for both, with nobody beaten.
  - A fight between players gives no experience, coin or loot to anyone.
  - The law: an attack on a player in a town is assault (karma −15; a bounty in that town if anyone sees it, in E-Rantel and the foreign cities, where
    there are guards: `js/rpg/law.js`), unless
    they attacked you in the last half hour of real time. Beating a player outside a town who did not attack you
    first is murder (karma −60; a bounty if seen). The one attacked never commits a crime by fighting back.
  - Attacking a player's character while they are offline: see Offline activities.
  - Players on the wanted posters: see the next part. The Proving Ground's Ranked Ladder: see The Proving Ground
    expansion, at the end.
- **Players on the wanted posters, as built** (`js/game/coopwanted.js`, `tests/coopwanted.test.mjs`):
  - Who is on them: a player with a murder that people saw (of anyone: a villager, a guard, another player) while
    that town still holds its bounty, or a player whose karma has sunk to −500 (Extremely Evil). Each player's own
    game works this out from its own crimes, bounties and karma, and puts its poster in the world. The poster says
    why (the murders, or "deeds too dark to list"), the fine they owe (every town's bounty they owe, and for karma
    alone half the price as well), and the price the town pays for them: what it pays for a felon of their level on
    its own posters (sim/contracts.js), never less than the fine. They are told, in the journal and the co-op panel.
  - The Guild's board lists the other players' posters under "Wanted players". Take one and the hunt is on.
  - The hunt is a trail. Its marker is on the map and the mini-map with the quests, and in the Quests tab: where they
    were last seen (their game writes it again every minute while they are online). Reach it and it moves to where
    they are now, with a line in the journal: online, where they stand; offline, where their character is (at its
    work, asleep where they last slept, or, if they left it nothing to do, lying low where they were last seen). And
    so on until you catch up. A marker in a city or the Tomb says so, and points nowhere on a map they are not on.
  - Going offline does not escape it: a wanted player who chose Away still leaves their character in the world,
    lying low where they were last seen (where they last slept, if that was somewhere nobody else can go).
  - Bringing them in: beat them, the player or their character while they are away, as in any fight between players
    (in a town they are knocked out, anywhere else they die). Attacking someone whose poster you hold is no crime,
    and the prompt says so. The host takes the poster down for the first hunter to bring them in, and the town pays
    that hunter the price (and its guild points, if they are registered); a second hunter is told it was down
    already, and every other hunter's poster for them is void.
  - The one brought in pays the fine from their coin (as much as they have; the rest is let go), and every town's
    bounty on them is cleared. Caught while away, it comes out of what their character carries, and it is in their
    summary on return.
  - Paying the fine at any guard post ("Pay the price on your head") takes the posters down too, and so does paying
    (or serving in the cells for) the bounty of the town where they killed.
  - Once a poster is down, karma alone puts a player back on the posters only when it sinks another 100; a new
    murder seen does it at once.
  - Not built: being carried to the cells (one brought in in a town comes to at the inn, like any player knocked
    out).

### Death
In solo, dying ends the game and you load a save. A shared world cannot be loaded back, so death needs its own rule.
- You fall where you died and stay down until you choose to wake: there is no timer. While you lie there a party
  member or any other player can bring you back with a skill that raises the fallen (Raise Dead, Resurrection and the like, or the
  Philosopher's Stone in a Grand Alchemist's hands), with no other loss.
- When you choose to wake, you come to at the nearest temple, Injured, and pay the priests' fee.
- **A fraction of the gold you were carrying drops where you died**, in a pouch anyone can take: your killer, a
  passer-by, or you if you get back first. The rest stays with you, and gold kept in your chests or guild vault is
  safe. Half (50%) drops.
- **Dying never costs XP or levels.**
- The NPCs who fell with you wake with you.
- **Your equipment can be looted, by chance, and the better the piece the harder it is to take.** Fairness matters:
  nobody should be able to farm another player for their gear. How:
  - **One try per death.** While you are down, whoever dealt the killing blow (or, if a monster killed you, the first
    player to reach you) picks one piece you are wearing and gets one roll at it. Success, they take it; failure,
    nothing. No second roll.
  - Chance by grade: Common 60%, Fine 40%, Rare 20%, Legendary 8%, Divine 3%, World 1%.
  - Only what you are wearing is at risk; what is in your bag is safe. The NPCs who fell with you cannot be looted.
  - After a death, your gear cannot be rolled for again for one real hour, so being killed over and over does not
    strip you.
  - It happens while you are down, so friends who reach you first can guard you and revive you; or you can wake at
    once. Waking does not take the try away from a player who beat you (below).
- Not done: permadeath. With PvP always on, it would let anyone delete a weaker player's character.
- **As built** (`js/game/coopdeath.js`):
  - Lost a fight in a co-op world: you lie where you fell (you can look about, not move or open your menus), with a
    bar that says so and a "Wake at the temple now" button, there from the first moment. There is no timer (there
    was one of 3 minutes; it is gone). Your companions are down with you. Other players see you lying there, with
    "(down)" by your name.
  - Raising: walk up to the fallen player and press Use. Each of your party who knows Raise Dead (Cleric, level 15),
    Resurrection (a 7th-tier divine spell, from its tome) or any other skill of a class that brings back the fallen,
    and has the MP or SP for it, is offered. The fallen player and those who fell with them get up with 30% of their
    health (all of it from Resurrection), their wounds healed; the caster pays the cost.
  - Waking: you come to outside the nearest temple on the map you are on (in the borderlands,
    E-Rantel's), Injured, at a fifth of your health, and the priests take 40 copper for each of you, or what you have.
    In a city with no temple you wake by its gate; in the Tomb, you are carried out to Carne first. Time is not
    skipped.
  - A player who beat you keeps their one try at your gear for 2 minutes after you wake (`S.coopOwed`, in your save),
    so waking at once does not cheat them of it. Their game offers the try as soon as they are back from the fight,
    and the player menu offers it while it is owed. Nobody else can use it, and it is still one try.
  - The pouch: half your coin drops beside you as a small leather bag, drawn for everyone on that map. Anyone who
    walks up to it can pick it up with Use; the host's game decides who got it if two reach for it at once, and it is
    gone for everyone after.
  - The try for your gear: the first other player to come within 4 m of you (for a monster kill) gets it, from the
    player menu: a list of what you wear, each with its chance. Your game rolls, and keeps the hour-long wait between
    tries in your save. A player who wins the roll takes the piece into their bag.
  - Down when you close the game: you are still down when you come back, until you wake or someone raises you.
  - When a player beat you (see Fighting players), only they get the try, whoever reaches you first.

### The host and votes
- The host can ask for **world-level** changes only, and every one needs a **majority vote of the other players, who
  must be online and in the world to vote.**
- The host can never touch another player's character or anything that player owns.
- Example: **rewinding the world by a day or a few days.** A rewind turns back the date and the story (an event Ainz
  carries out on a given day has not happened yet), **not anyone's progress.**
- **(suggested)** Majority means a majority of *all* the other members, not only those online (10 members: 5 of the
  other 9 online, in the world and voting yes), so a host cannot wait until only one friend is on.
- **(suggested)** What a rewind keeps and what it turns back — *what you have stays; what the world remembers goes
  back*:
  - Kept: levels, XP, classes, skills, items, gold, your own NPCs, recruits, guild, lair, land, family.
  - Turned back: the date and time, story events, who is alive, how factions regard you, the land itself.
  - One-of-a-kind people and things a player already has stay with them, and the world does not make a second copy:
    a recruit who joined after the rewind point stays in your party and is simply not waiting at their old spot;
    a World Item you hold is not back in the Treasury.
  - One-time rewards pay once per player: first-kill and story XP, and a story foe's drops, are not paid again when
    an event is replayed. A one-of-a-kind item drops once per world.
- **(suggested, then widened by the owner)** The world keeps a snapshot at each dawn. The owner later asked for any
  dawn back to Day 1, and for the dead and the lost (Clementine among them) to come back: built, see below.
- **(suggested)** Other host requests, all by vote: the clock speed.
- **Removing a member from the world**, by vote. Their character leaves with them; it is not deleted.
- **As built** (`js/game/coopvote.js`, `tests/coopvote.test.mjs`): the co-op panel has a section, The world, with
  the clock's speed and, for the host, three asks: turn the world back, change the clock speed or
  remove a member. One vote at a time; the other members are asked with a bar at the top of the screen
  (Vote yes / Vote no) and have two minutes. It passes with a majority of *all* the world's other members voting yes
  (1 of 1, 2 of 2, 2 of 3, 3 of 4, 5 of 9), and fails as soon as the members still able to vote could not carry it.
  A rewind needs only two people, the host and one other player online in the world voting yes, however many
  members there are (the owner's ask: `neededFor`, REWIND_YES = 1).
  A member being removed has no vote on it. The chat says who asked,
  who voted which way and how it ended.
  - **Turning the world back.** Every player's game keeps the shared world as it was at every dawn (6 am) since they
    first played it, and that first time, on their own device (the latest whole, the ones before as what changed
    from each to the next), with that player's standing with the factions. Only a device with no room left lets the
    oldest go. The host picks one of the dawns its device kept, or **the world's first morning, Day 1**, which can
    always be picked: a device that never kept it builds it as a new game does (`Game.startingWorld`: the roster,
    factions, nations, relations, markets, teams, rivals and board as new; the land is left as it is now, for what
    players dug and built is theirs; each player's standing with the factions goes back to a newcomer's). Once it passes, and as soon as nobody is in a fight, a scene or down, the clock goes back to that dawn, and
    with it the story (what has happened and how it came out, the world's flags), the people, the teams, nations,
    markets, rumours and boards, and the blocks of the land. Kept as they are: chests (what came out of them is in
    someone's pack), the canon pieces and World Items taken, seals broken, what players own, the pouches where players
    fell, the clock's speed, and these people: anyone in a player's party, a player's guild or lair people, tenants and players'
    children, a fiancé(e) or spouse, and anyone who was not there at that dawn.
    **Whoever died or was lost after that dawn is back** (`rewound`, `reviveOwn`, `Game.reviveFallen`): the story's
    people as they were then; the players' own people alive again (their death, its cause and the story's
    `<id>.dead` flag let go), each player's record of them as dead or gone let go, and put back where they served:
    their place and rank in the lair (kept in `S.fallen` when they fell or left: killed defending it, killed by
    Shalltear at the Death Contract's cave, went hungry and left, driven out, scattered) or the guild, whole again.
    A recruit's `<id>.joined` flag stays, so a Clementine back in your lair is not also out on the roads to be met
    again. Someone already dead at that dawn stays dead. Each player's own character, pack,
    coin, companions, quests and how each person regards them stay; their standing with the factions goes back to
    what their own device kept for that dawn (if it kept it). The events after that dawn are to come again: everyone
    is asked about them again. The dawns after it are dropped. First-time rewards are each player's own and do not
    pay twice.
    **Day 1, a fresh start** (the vote `rewind` with `arg.fresh`, Day 1's dawn only): as Day 1 above, and then
    `Game.freshChests` over the chests the rewind kept: an empty chest is dropped (filled again, the same roll, when
    next opened; a player's own chest comes back empty, as it began); a cache in the wild (`TRE.WORLD_CHESTS`) is
    dropped too, unless it holds a one-of-a-kind piece (`canon`, or rarity `world`), which stays as it is; any other
    chest with something in it stays (it may be a house's, a guild's, a lair's or a room's store). A chest filled
    again never holds a piece of the story's gear someone already has (`canonGot`, kept by every rewind). A device
    that kept no dawn at all can still carry it out (the first morning built, and kept from then).
  - **The clock's speed** is the world's own (shared), not the host's setting: 20× (a game day in 72 real minutes)
    until the members vote otherwise. The Time flow setting is for solo worlds.
  - **Removing a member**: gone from the members' list on every game, sent out of the world if they are in it (told
    why), and what they owned is no longer held for them (others can buy their shop or house). They can come back in
    only if the host lets them in again, like anyone new.

## The Proving Ground expansion (option A)

The Proving Ground is where PvP happens inside a world: fights against other players' saved parties (played by Auto)
and rankings, on that world's own Ranked Ladder (every world has its own; until 21 December 2026 one ladder was
shared by all worlds). (It had a trading post between worlds too, on E-Rantel's
Other worlds tab; it was taken out at the owner's word, since players trade with each other in their own world.)

### How it is built

- **Where it is kept:** the save program (`server/worker.js`, the Cloudflare Worker that already keeps accounts and
  saves), on the repository's `saves` branch: for each world, `pg/w/<world>/ladder.json` (everyone's place on that
  world's ladder) and `pg/w/<world>/party/<name>.json` (the party each account entered there); `pg/worlds.json` (the
  worlds whose ladder is in use); and `pg/trade.json` (the trading post, and what waits for each player there). It is
  tied to accounts: one entry per account on each world's ladder. No co-op world is needed: it works from a
  single-player game too, as long as you are signed in (that world's ladder is you and its house teams).
- **Every change is one write of one file**, made only if nobody else wrote that file first (otherwise it is read
  again and tried again). So a listing can be bought once, a bout settled once, and two players buying the same thing
  at the same moment can't both get it.
- **Not available until the save program is redeployed.** A save program from before this answers the new requests
  with "Nothing here"; the game then says, on the tab: "The save program hasn't been updated for this yet. Whoever
  runs it has to deploy the latest server/worker.js once." It also needs an account on the save program (an account
  kept in the claude.ai page's own store can't use it).

### What the save program decides, and what it can't

- **It decides:** who you are matched with (one of the six nearest you by rating and level, at random, not the one
  you fought last if anyone else is there), the fight's seed, how many bouts a day (10), the ratings, and who gets
  what at the trading post.
- **It can't fight the bouts itself.** A fight between two parties takes from 0.2 to nearly a second of computing (it
  was measured); a Worker on Cloudflare's free plan gets 10 milliseconds a request. So the challenger's game fights
  the bout and reports who won. The seed comes from the save program and is the same until the bout is reported (no
  trying again for a better one), the bout is the same fight whoever fights it, and a bout found and never reported
  counts as a loss after 15 minutes. But someone who changes the game's own code could report a win they didn't win.
- **Parties and things for sale come from saves kept in players' own browsers.** Someone who edits their save could
  enter a party, or sell things, they never earned. Buying is paid by the buyer's game the same way.
- If the save program ever runs on Cloudflare's paid plan, it could fight the bouts itself and take the reporting out
  of players' hands. Not built.

### The Ranked Ladder, as built (`js/game/pground.js`, `js/game/pghouse.js`, `js/game/pgwork.js`, `js/ui/pgui.js`, `tests/pground.test.mjs`, `tests/pghouse.test.mjs`, `tests/pgworker.test.mjs`)

- Every arena (the Proving Ground, the Royal Lists, the Imperial Arena) has a **Ranked Ladder** tab, in place of the
  old Today tab. It is the same ladder from all three. (E-Rantel's Other worlds tab, with the trading post between
  worlds, is gone.)
- **Every world has its own ladder** (owner's rule), from the world's first day, and no one from any other world is
  on it. Every ladder request names the world (`?w=`, `ladderWorld` in `pground.js`): `c.<id>` for a co-op world, its
  `S.coop.id`, shared by everyone who plays it; `s.<id>` for a single-player world, from the save's `S.created` (in
  base 36, kept as `S.wid`), so it is the same on every device that loads the save. The save program keeps each
  world's ladder under `pg/w/<world>/` (`ladder.json` and `party/<account>.json`), where `<world>` is `c~<id>` for a
  co-op world and `s~<account>~<id>` for a single-player one, so no other account can reach a single-player world's
  ladder (`pgWorldDir` in `server/worker.js`). A ladder request without a world (a game older than this change) is
  refused with 409 and asks for a reload; the trading post's paths need no world. Ratings, tiers, the day's bouts,
  defences, the house teams and their growth are all per world. The one ladder shared before (`pg/ladder.json`,
  `pg/party/`) is no longer used; its standings stay in the saves branch's history, and every world's ladder started
  fresh on 21 December 2026. A world's ladder is made the first time it is asked for, in the season then running,
  with its hour set to the one before (so no hour before it existed is settled). When the game changes worlds, it
  forgets the last world's ladder (`ProvingWorlds.inWorld`) and sends the house list to the new one.
- **Your defence:** exactly four, chosen from you, the companions in your party, the people you made at the guild
  and your lair's members (alive, not away with a caravan), as they are now, at full health. Put it up again
  whenever you like (not in the middle of a bout); take it down, and no one is matched with it (your rating is kept
  for when you come back). This world's other players and its house teams can be matched with your defence while
  you are away.
- **Find opponent:** the save program picks a defence near your rating and level (the six nearest by rating and
  level, not the one you fought last if anyone else is there) and the seed. You see their four, with big moving
  portraits, then choose **your four** to attack with. The game remembers the last four you attacked with (your
  defence, the first time), and the picker stays on screen to change them.
- **Fight**: your four are yours, by hand or on Auto, as in any fight (the Auto switch, and Skip while Auto has
  it); the defence fights on Auto, as entered (on the sand of the arena you are at, with the crowd). Or **Just the
  result**: both sides on Auto, unseen. No items and no fleeing either way. A bout of high-level sides can take the
  engine 20 to 30 seconds or more; one fought unseen runs in a background thread (a Web Worker,
  `pgwork.js`), so the game doesn't freeze. Where a browser has no such thread, it is fought in short slices
  between frames.
- **Ratings** as in chess (the Elo reckoning): everyone starts at 1000, and a bout moves the two ratings by up to 32
  points, more for beating a side rated above you. What one gains, the other loses, whether or not they are online.
- **Tiers** by rating only (`PG_TIERS`, `pgTier` in `server/worker.js`; this game's own lines): Copper under 1,100,
  Iron 1,100, Silver 1,200, Gold 1,300, Platinum 1,400, Mithril 1,500, Orichalcum 1,600, Adamantite 1,700 and up.
  Everyone starts in Copper. Matching (`pgPick`) looks in the seeker's tier first and falls back to everyone. `GET /pg`
  gives `tier` (yours), `tiers` (each tier's lines, count and top thirty) and your rank within your tier; the tab has a
  button per tier.
- **Seasons** (`PG_SEASON`, `pgSeason` in `server/worker.js`; this game's own rule). Each world's ladder file carries
  `season` and `seasonAt`. When `PG_SEASON` is above the file's season, the next write of the ladder (any `pgChange`
  on it) and the next `GET /pg` start it again: every row's rating back to 1000, wins,
  losses and history cleared, any found bout (`open`) dropped, and the house chores cleared. Defences, the day's
  bout count (`n`) and the house teams' growth (`g`, `lvl`) are kept. `GET /pg` gives `season: {n, at}`, and the tab
  says a season began for a week after. The old standings stay in the saves branch's history. Season 2 (20 December
  2026) is the first reset; raise `PG_SEASON` for the next one. Season 3 (23 December 2026) started only the house's
  teams again (`houseAt`; from season 2, players' ratings and records stand), because their records had been settled by
  dice.
- **A win** pays the marks of an even bout (4) at the arena you fought it from. **Fame comes from the first 10 ranked
  fights of each game day** (`rankedFame` in `pground.js`, counted in the save as `S.pgFame`): each pays fame at
  that arena, 6 for a win and 2 for a loss. After the tenth, a win pays its marks only and a loss costs nothing.
  (This took the place of the Today tab's fame, where a new player earned it.)
- **Nothing is lost in a bout:** both sides are copies (`partyKit`), so what a bout does to gear, charges or health is
  not kept. Any effect added later that destroys or removes equipment must stay that way: only for that bout.
  Nothing can be stolen (`noSteal` on the battle: Pickpocket is refused, and a steal does nothing).
- **What is learned is kept** (`ProvingWorlds.learned`, from `arena.js boutTally`): practice built by an elf's
  Centuries of Practice, and Rimuru's Predator analysing the monsters that fell to your side when he stood at the
  end of a bout you won. Only for your attacking four: a defence is fought in another player's game. Anything added
  later that teaches a skill or spell in a fight goes in `learned` too.
- The tab shows your rating, your place, your bouts today (10 a day on each world's ladder, days in UTC), how many of today's fights still
  pay fame, your last twelve bouts (yours, and those others fought against your defence), and the top thirty, with
  house teams marked (and how many times each has been beaten). Outside the top thirty, your own row is shown under
  it.
- **A four of two players' characters** (#475; `js/game/pgmates.js`, `tests/ladder_together.test.mjs`). In a party of
  players, the picker (defence and attack) also lists the other players and the companions in their party, as their own
  games say they are (`pg.ask`, `pg.team`), and one button picks the whole party when it is four. Four is still the
  most. A friend's character is the key `@<player's key>~player` or `@<key>~<companion's id>`, kept in `S.pgDef` and
  `S.pgAtk` with the others; it drops out when that player is no longer in the party.
  - **Their player is asked each time** (`pg.call`, half a minute, by a bar on their screen) and their game answers
    with copies as they are now (`pg.yes`, or `pg.no` with why; `pg.off` lets them go when nothing comes of it). The
    house teams that hold someone from either player's service are left out of the match (`with`, both lists together).
  - **A defence** stands under both names ("Dada and Mihe"), on the row and rating of the one who put it up, and stays
    up while either is away. The friend can put up a defence of their own as well, with the same characters.
  - **Fought by hand**, the bout is shared as any party battle is (`CoopBattle.beginBout`; why `bout`): one engine on
    every game, each player moving their own, turns that come back to back taken together, two idle minutes or a
    dropped line played by Auto. The friend is brought to the arena's sand (from within 60 m, or from the Tomb, a road
    or an estate, they stay where they are) and is at the arena afterward. No Skip, as in any shared fight. An end at
    the bell is the finder's game's to call and goes to the others as the end of a battle does (`gotFinal`). *Just the
    result* goes to the friend as `pg.res`.
  - **Who gets what:** the bout is the finder's: their rating, one of their day's bouts. The friend's own game pays
    the friend the same fame and marks, as one of *their* day's fifteen paid fights; when those are used up, a
    friend's bout pays them nothing (`LadderMates.fought`, once a bout). Each game keeps what its own characters
    learned (`learned`).
- **Not signed in, or the save program can't be reached:** the tab says why, and the arena's own card of three bouts
  (easy, even, hard) is shown under it, so fame and marks can still be earned there.
- A defence holding something this version of the game doesn't know (it was entered from a newer version): the bout
  is called off, with no rating lost, and the game asks you to reload the page for the latest version.

#### House teams (this game's own)

- Teams the game puts on the ladder itself, rows keyed `h~<id>` with no party file. Every game knows the same list
  (`HOUSE_VER` in `pghouse.js`) and builds a house team from its id, so the save program keeps only names, levels
  and ratings.
- **Generated teams (40):** each of four fighters of mixed playable races and classes, built the way a player would
  be: a front-liner, a healer, a third and a fourth of any kind, at levels from 5 to 100 across the list (each
  fighter within two of the team's level). Each fighter takes levels in their race's line and in their class's
  family, reaches the advanced classes, spends attribute points as they go and wears gear for their level.
- **Curated teams** (chosen by the player who asked for them), people from the story:
  - **Darkness:** Momon, Nabe, Hamsuke and Nfirea Bareare (`{npc: 'nfirea'}`, his record in `sim/npcs.js`, built as an
    alchemist by `build`). `memberKey` counts `npc` members too, so he goes in `with`. Nfirea has
    `standFirst: [ENRI]`: with you, or dead before he is warded, Enri Emmot (`ward: 'enri'`, always warded) fights in
    his place. Hamsuke has `ward: 'hamsuke'` (warded once Momon tamed her: `hamsuke.gone` without `hamsuke.player`),
    `first: 'hamsuke'` (`GOT_FIRST`: you killed her before Momon, beat her and she fled, or took her into your guild,
    so she is `never` the team's) and `standFirst: [LUPUS]`: Lupusregina takes her place, and is then `lent`, on no
    other team (the Pleiades come as three; `standIns` does not pick her for Sebas's team; `withIds` leaves her out).
  - **Sebas Tian's company:** Sebas, Solution, Brain and Climb. Brain and Climb have stand-ins (`stand` in the
    member's record): a battle maid fights in the place of each who is gone, one of the Pleiades not in this team and
    not already standing in, picked in order from `pgstand:<id>:<g>` so every game picks the same, and again each
    time the team is beaten. Gone: with you, or dead in your world (`fate`, `FATES` in `pghouse.js`): Brain once the
    Kingdom has fallen (`kingdom.fallen`, sim/director.js `kingdom_falls`) unless `brain.joined` (ever recruited),
    or on `brain.dead`; Climb once it has fallen, or if he died. A defence carries both kinds in `with`
    (`withIds`), and a challenge to it is built with them as `houseGone` (game/pground.js `houseOf`).
  - **The King's blades:** Gazef (`lead`) with three knights of the Kingdom (`{gen, kind: 'kingdom_knight'}`: human
    men, built and named by `genFighter` with the kind's names and kit, heavy plate so they take the Knight class).
    Gazef dead (`gazef.dead`, which sim/director.js `katze` now sets, or his record): disbanded.
  - **Fluder Paradyne:** Fluder (`{own: 'fluder'}`, built in `OWN`), a Fog Knight (from 74, rising as the team
    is beaten) and two Empire soldiers (`kind: 'empire_soldier'`).
  - **The Four Imperial Knights:** Baziwood, Nimble, Leinas and Nazami Enec (`{own}`), with looks `leinas` and
    `nazami` in `render/models.js` (Nazami: a tower shield in each hand, `shieldR: 'tower'`, and no weapon; `off` is a
    tower shield). Nazami has `fate: 'nazami'` (`nazami.dead`, set by sim/director.js `palace_visit`, day 103).
  - **The Swords of Darkness:** Peter, Lukrut, Ninya and Dyne.
  - **Foresight:** Hekkeran, Imina, Roberdyck and Arche.
  - **The lizardmen of the lake:** Zaryusu (with Frost Pain), Crusch (a druid, in this team only), Zenberu and
    Shasryu (a warrior, in this team only).
  - **Enri's goblin troop:** Jugem, Kaijali, the archer and the warrior (`{npc: 'carne_goblin_0'}` to `_3`, built by
    `build`). The team has `since: 'goblins'` (`SINCE`, `notYet`): in a world without `carne.goblins` (sim/director.js
    `goblins`, day 8, never if Enri was dead or with you) it is disbanded, so it is in `skip`. With no `S` (the list
    the ladder keeps) it is there. The goblins are warded through `rpg/wards.js` (`raising`).
  - **The Pleiades:** Yuri Alpha, Lupusregina Beta (the shared `LUPUS` member, `ward: 'tomb'`), Shizu (CZ2128 Delta)
    and Entoma.
  - **The guests' parties** (`guestTeam` in `pghouse.js`): Frieren (73), Rimuru (65), Rudeus (48) and Trap Trick (20),
    each with three generated adventurers (front-liner, healer, any) within two of the guest's level, hired for the
    arena only: the parties are not world teams (`sim/wteams.js` has only the generated `g01`–`g40`), and in the world
    each guest still roams alone. Each guest is built and grows as they level up in the world (Frieren along her path of
    study, Rimuru through his Tempest stages and looks with Predator samples, Rudeus by `studyNext`, Trap Trick by
    `trickNext`). The guest is the party's leader (`lead`): with the guest in your service the whole party is disbanded
    (empty, so it is in `skip` and a challenge from it is void). The old Frieren and Rimuru duo (`wanderers`) was taken
    off with list version 8.
  - **The Tomb:** Ainz, Albedo, Aura and Mare.
  - **Jaldabaoth:** Demiurge as Jaldabaoth, with the Evil Lords Wrath, Envy and Greed (level 80; their levels, looks
    and stats are this game's own).
  - **Shalltear Bloodfallen:** Shalltear with three of her Vampire Brides.
  - **Six Arms:** four of them, Zero, Peshurian, Succulent and Davernoch (no house team is more than four; which four
    is this game's choice). Succulent is drawn as himself (`succulent_own`), not in the raid night's disguise. All
    four have `fate: 'sixarms'` (`sixarms.broken`, the Six Arms night): after it, no team.
  - **The Eight Fingers' leaders:** Zero (security), Hilma Cygnaeus (narcotics) and Cocco Doll (slave trade), the
    division heads the story names, and one underling (`{gen, kind: 'ef_underling'}`: a made-up human thief at 20,
    named from the kind's lists, women's first names from `firstF`; "Of the Eight Fingers" on the row). Hilma
    (alchemist 22) and Cocco Doll (thief 20) exist only here; their builds, levels and looks (`hilma`, `cocco_doll`)
    are this game's own. Zero has `fate: 'sixarms'`.
  - **Blue Rose:** Lakyus, Gagaran, Tia and Tina, without Evileye (their builds as in `sim/teamup.js`; their records
    are in the team, since they live at the capital's inn in `sim/cityfolk.js`).
  - A member who is with you in your world (recruited, or a guest travelling with you) is left out of their team
    when you meet it, or stood in for if the member has a stand-in. So is one dead in your world (`deadHere`: the
    record not alive, or `<id>.dead`) or by the story (`fate`), unless warded (`ward`, or `rpg/wards.js` `raising`:
    killed by a player and not yet raised by the Tomb). `away` is `withYou`, `fallen`, `never`, `lent` or `gone`; the
    card says which (`left`, `fell`, `never`, `lent`). A team whose `lead` member is away is disbanded. A team everyone in which is with you is empty
    for you: the game sends those teams' ids (`skip` on `POST /pg/bout`) and the save program doesn't pick them; if
    one comes up all the same (an older save program), the bout is called off. Your game also sends, when you put up
    a defence, which of the story's people are with you (`with` on `POST /pg/enter`), so a house team that challenges
    your defence is built as your world has it; one that would be empty is called off (`void` on
    `POST /pg/chore/result`), with no change to anyone.
- **They grow** (this game's own rule, like the arenas' champions): every time a house team loses, to a player or in a
  house challenge, the save program counts it (`g` on its row) and every game builds the team that much stronger
  (`houseTeam(id, S, g)`): defeat by defeat, a level, a round of better gear (tempered and affixed for every slot), a
  level, a week of drills (+2 to a main attribute), and round again. Monsters among them (the story's people fought
  as monsters) take a level up to 100 (past it, more toughness), then harder hitting and better armour by turns, and
  more toughness. The row's level shown on the ladder rises with them (`houseLvl` in `server/worker.js`).
- **The list:** a game that knows a newer list than the ladder sends it once (`POST /pg/house {ver, rows}`); teams
  left out of a newer list are taken off (their ratings kept). `GET /pg` returns the ladder's list version
  (`house`).
- **Their challenges, every one really fought** (the owner's rule: a match is judged by playing it out, never by
  rating, level or dice). Each house team challenges 1, 2 or 3 times an hour (`pgAppetite`, fixed by its id; `ph` on
  its row). The save program can't fight a battle (a free Worker has 10 ms of computing for a request; a bout takes
  seconds), so the games being played do (`ProvingWorlds.work` in `js/game/pground.js`): while you play, in a world
  whose ladder has been opened, your game asks for a few challenges at a time (`POST /pg/chores {n}`, `PG_CHORES` = 8
  at most), fights each to its end with the battle engine on a background thread, rests as long as each one took, and
  reports the batch (`POST /pg/chores/result {list: [{id, won, rounds, decision}]}`), one write for all of them. The
  save program picks the teams (`pgHand`: the most waiting first, one bout a team at a time), their opponents (as the
  ladder would) and the seeds. Only the game that was given a challenge can report it; one never reported is given out
  again after 15 minutes. `/pg/chore` and `/pg/chore/result` are the same for one bout, for games not yet reloaded.
  Challenges nobody was playing to fight are **owed** (`owe` on the row, `pgRounds`), up to 3 hours' worth a team
  (`PG_OWE_H`), and fought when somebody plays again; until then nothing on the ladder moves. A player's defence is
  challenged at most 3 times an hour (`PG_DEF_H`) and never by an owed challenge. `GET /pg` gives `round: {every, due}`
  (`due`: how many are waiting; `owed`: how many of them are owed). The hourly trigger in `wrangler.jsonc` does nothing any more.
- **Live matches** (`js/game/pglive.js`, tests/pglive.test.mjs; owner's ask: watch what is being fought now, as on
  Pokemon Showdown). This hour's challenges run on a clock, so they can be watched; owed ones are still fought at once.
  - *The save program:* `POST /pg/chores {n}` hands out matches that start one after another (`at`, `PG_STEP` 7 s
    apart) and in which no team is twice; `{owed: true}` hands out owed challenges only (`quick` on the chore, never
    listed). `{skip, with}` is how the story stands in the asking game's world: teams that are not there, and those of the story's people
    who are not in theirs (kept as `w`). The chore keeps both sides' growth (`ag`, `bg`) or the defence's date (`bt`),
    so every game builds the same two teams. `GET /pg` gives `now` and `live` (`pgLive`); `GET /pg/live?id=` gives
    a match's sides and seed to any game of the world (410 when it is over, 409 when the defence was changed since).
  - *The game that asked* keeps about ten going (`LIVE_ON`): it fights each one unseen at once, on the thread, keeping
    it packed every 48 turns (`rpg/battlepack.js`). The turn a match stands at is its clock's (`LIVE_LEAD` 15 s, then
    `LIVE_TURN` 1.1 s a turn), the result is reported when that runs out (or, while someone here is watching,
    when they have seen the end; 13.5 minutes at the latest), at most one write each 30 s. Loaded again, it takes its matches up where
    their clocks stand.
  - *Watching* (`LiveLadder.watch`): `boutSeat` takes the match from the last packed turn (another player's game:
    from the first) to the turn it stands at, on a thread of its own, `ARN.moveFloor` lays its floor on the arena's,
    and `spectateBout({battle, live})` shows it from there. Same sides, same seed: the end is the one fought unseen.
  - *Players:* presence carries `bn` (what they are fighting) and `br` (a Ranked bout of theirs). `b.join {watch}` is
    allowed for a Ranked bout; the watcher's game lays its floor where the watcher is (`seatAtBout`), with the bout's bell
    and judges.
  - A save program or a game from before this still works with the other: no `live` in `GET /pg`, no live page, and the
    house's challenges are fought as they were.
- **Growth stops:** level 100, the best gear round, and 12 weeks of drills (`DRILL_MAX` in `pghouse.js`) for
  characters; monsters stop at 24 gear steps and 12 of toughness. A team grows, but its tier comes from its rating
  alone.
- **Names:** every generated team's name is unique (`genName`: a name another team already has is drawn again from the
  team's id). `HOUSE_VER` 10 (Nazami Enec in place of Natel, and Enri's goblin troop, with 10; Nfirea and the
  underling were added with 9).
- **Beaten in the world** (the teams of the road, `js/game/wteams.js`): the 40 generated teams are also met in each
  player's own world. A team beaten there (not in a friendly bout) counts as a defeat on the ladder:
  - The game sends `POST /pg/world {id}`, and the save program adds one to `g` on that team's row.
  - Each account counts a given team at most once in six hours (`PG_WORLD_GAP`). A second try in that time gets
    `{ok:false, why}`.
  - A defeat that can't be sent (signed out, or the save program can't be reached) is kept in the save (`S.wtOwe`)
    and sent later, one an hour.
  - It changes no ratings: it is growth only.
  - `GET /pg` also returns `houses` (each house team's rating, wins, losses, growth, level and tier). The game uses it
    to build a team at its growth and for the team's talk about the ladder.
- An older save program (before `pgHouse: 1` in `GET /`) has no house teams; players still fight each other.

### The trading post, as it was (closed)

- **Closed at the owner's word** (players trade with each other in their own world). The tab is gone from the game,
  and the save program answers `POST /pg/trade/sell` and `/pg/trade/buy` with 410. `GET /pg/trade`, `/back` and
  `/done` stay so anything left can still be taken back or handed over; nothing was listed or owed when it closed
  (`pg/trade.json` was empty). The game asks the post only when a save has a sale or purchase still in the air
  (`S.pgPend`), and puts it right as before. What follows is how it worked.
- On the same tab: everything for sale (newest first, with a search box), and **Sell**: pick something from your
  pack, how many, and a price. Not quest papers, and not World Items: each world has its own.
- Something put up leaves your pack at once; anyone on any world can buy it; you can take it back while it is unsold.
  Up to 12 things each, 300 in all.
- **What waits for you:** what you bought, coin from what you sold, and what you took back wait at the post and are
  handed over the next time you look in, into whichever of your saves you have loaded. The post forgets each only
  after your game has saved it, so nothing is lost or handed over twice if the connection drops halfway.
- **If the connection drops:** a purchase whose answer never came is refunded after a minute unless it went through;
  something put up for sale whose answer never came is back in your pack after a minute unless it got there.
- Since items wait for the account, not the save, you can also move things between your own worlds: put it up from
  one, take it back from another.


### Shared fight recovery

The fight owner checks turn state and order numbers between commands. At the end of a shared enemy fight,
the owner sends the final snapshot before rewards. A peer can request it again for one minute, even after
the owner has returned to exploration. Both players need the same network version.


### Persistent co-op deployment (0.2.17)

Deploy from the repository root with an account authorized for the existing **overlord-saves** Worker.
Keep its existing GITHUB_TOKEN and SESSION_SECRET secrets. The Wrangler configuration adds one SQLite
Durable Object binding (WORLDS) and uses server/index.js as the entry point.

```sh
npx wrangler@4 login
npx wrangler@4 deploy --config wrangler.jsonc
```

Check that the Worker root returns `worlds: true`. Both players should refresh. Sign in with a save
service account. For an existing world, first open the intended creator save to seed the checkpoint.
Before that first migration, make sure the creator has the intended progress. Then each previously
admitted signed-in player can press Play on the device that holds their character. First-time visitors
still join by code while someone is there to approve them. Local-only accounts cannot own a cloud lease.

The active host writes shared simulation state every ten seconds and on normal exit. The first member
to claim an empty world resumes that clock without adding real elapsed time. Other players connect to
the active room. After a crash the last confirmed checkpoint becomes available once the 45-second
lease expires. A revision and a per-session secret reject late writes. Live battle turns are not server
checkpoints. Each member's latest character rides in the checkpoint as `chars` (packed, the newest first while
they fit in 2.5 MB; `js/game/coopkeep.js`), so it comes back on another device whoever hosts. Device-only worlds and installations without the binding
keep local co-op. A shared world opens with no connection only for its founder, with Play offline (below).

### Play offline (#396; `js/game/coopoff.js`, `js/game/worldsession.js`, `js/game/coop.js`, `tests/play_offline.test.mjs`)

Only for the founder, and only on a device that has a copy. No server change: the store keeps the checkpoint as sent.

- **What a checkpoint says.** `real` (when it was made) and `by: { key, name, dev }` (whose hand; `dev` is a random
  mark of this browser, local storage). Editing one without playing (deleting a character) keeps its old `by`.
- **What a copy says.** `S.coop.off = { at, t, solo, mine }`: this copy holds progress the server has not. `solo` =
  played with Play offline (without it: the connection was lost while hosting); `mine` = who served you when it
  began. Set by `markOff`; gone when a checkpoint goes up or the server's world is laid over it.
- **Which is newest** (`standing`): `ours` (this browser made the checkpoint and has played on since: the copy goes
  up), `ask` (someone else saved since, the copy has `off`, and you are the founder), else `theirs`. A checkpoint
  from before `by` counts as ours if its time is no later than `off.t` (a minute's grace).
- **`ask`**: `claimWorld` lets the lease go, changes nothing, and returns `{ ask, rev, time, real, by }`. The answer
  goes back as `choice: { rev, keep }` and counts only for that revision: saved again since, it is asked again.
- **The people** (`coopoff.js`). `takeWorld` lays the other version over the copy and brings your people along as they
  are with you (those recruited offline; one you let go stays gone), except someone another player took on
  meanwhile (`lost`, told to you). `keepPeople` puts those the others took on into your version, unless you took the
  same one. So nobody is in a party and out in the world at once.
- **Going online.** `tickOffline` tries every 45 s and about 3 s after the browser's `online` event, only while
  exploring with nothing open. `sendOffline` does the same from the title screen for worlds not being played, and
  leaves a world someone has played since alone until you press Play. The server may hold this device's own last
  lease for up to 45 s, so "someone is playing it" is said only after 50 s.
- **Joining a session with offline progress** asks first (`welcomed`): the session's world wins, the character stays.
