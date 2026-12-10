# OVERLORD — THE NEW WORLD on Roblox

The plan for bringing the game to Roblox, and every design decision made so far. Decisions marked **(suggested)**
were proposed and stand unless changed; **(open)** ones still need an answer.

## How it is built

- **One set of rules.** The game's rules (everything under `js/` except drawing, sound and menus) are translated
  automatically from JavaScript into Luau, Roblox's language, by a translator kept in this repo. The web game stays
  the source: a change to the rules here reaches the Roblox version on the next translation, so the two never drift.
  The game's own tests are translated too and run in Luau, which proves the translation behaves like the original.
- **The brain runs on Roblox's server, the picture on the player's device.** The server holds the rules and the save
  and decides every outcome; the device draws the world, the characters and the menus, and sends what the player
  pressed. A cheater can only press buttons, not change results. Walking stays on the device so it stays smooth.
  This is required for co-op (devices on Roblox can only reach each other through the server) and for anything
  shared (trading, the Proving Ground).
- **Saves** live in Roblox's DataStore under the player's Roblox account (solo worlds) or the company (co-op worlds),
  so they follow the player to any device.
- **What is rebuilt for Roblox by hand:** drawing the world and the figures, the camera, controls, menus, the battle
  screen, cinematics, and sound (the soundtrack has to be uploaded from the owner's Roblox account through Studio's
  Asset Manager; Roblox only plays sounds uploaded there).
- **Delivered as** a place file (`.rbxlx`) opened in Roblox Studio. Publishing is the owner's step.

## Build order

1. Translate the rules into Luau; run the translated tests.
2. Solo worlds on Roblox, with the brain on the server from the start.
3. Co-op worlds: companies, joining, the player menu, guilds and lairs, commissions, votes.
4. The Proving Ground expansion (option A: what players share across worlds).

## The main menu: worlds

- Like Terraria, the main menu lists your worlds and lets you make new ones.
- **Solo worlds are private.** Nobody can join them. They play exactly as the game does now.
- **Co-op worlds are separate.** They are made by a company (below) and only its members can enter them.

## Co-op worlds

### The company
- On the Roblox side, players first form a **company** of up to **10** people ("company", so it is not confused with
  the adventuring party inside the world).
- The host creates the world. Everyone then makes a **new starting character for that world**; characters from solo
  worlds do not come in.
- **Any member can open the world**, with or without the host. If two members open it at the same time they land in
  the same server: a world never runs twice.
- A member playing while the others are away moves the world on for everyone. That is accepted.

### Inside the world
- Everything plays as it does in solo. Each player recruits NPCs and makes their own NPCs the normal way and can have
  a full team.
- **Recruiting story characters is first come, first served.**
- **Other players use the same menu as NPCs:** talk to them, attack them, ask to join their party, and so on.
- **Parties between players.** A player in your party takes one slot, the same as an NPC, under the party's normal
  capacity (you plus 3; plus 4 with a guild or lair; one more with barracks). If the party is full, the leader sends
  someone back to their guild or lair, or lets them go, to make room.
  - **(suggested)** The joining player's own NPCs come only if there is still room; the rest go to that player's guild
    or lair, or back to where they were recruited if they have neither.
  - **(suggested)** The leader decides where the party goes: coach rides, the guild ring's teleport and other trips
    move the whole party, with a notice to the other players. Anyone can leave the party at any time.
  - Each party member gets full XP (no splitting), as now. In battle each player controls their own character and
    their own NPCs; the leader cannot control another player's character.
- **Guilds and lairs.** Players can join each other's guilds. A player is in at most one guild at a time, and a player
  in a guild cannot be part of anyone's lair: a guild and a lair are separate sides, never both.
  - **(open)** Assumed: this means guilds players run; registering at the Adventurers' Guild does not count, since
    everyone needs it for the request board.
- **Hiring a player** is a commission, never a recruit (players are not NPCs). It is posted on the Adventurers' Guild
  request board or asked of the player directly. **The player being hired sets the price, and it is paid up front.**
  - **(suggested)** The Guild holds the payment and pays the hired player as the job is done; the hired player sets
    the length (a number of battles or days); if they quit or log off early, the unearned part goes back.

### Time and battles
- **(suggested)** One clock for everyone; nobody skips time alone. Night skips when at least half the players online
  are in bed. Long trips are ridden in real time, as the coach ride already is. "Let time pass" on events is gone.
  Battles do not stop the clock.
- **(suggested)** A fight belongs to the party that started it; other parties nearby get a "join the fight" choice.
  Back-to-back player turns happen at the same time; a 60-second turn timer, then Auto plays the turn. Enemies grow
  with the number of players, the way the Tomb's defenders already size to the party.

### Players who are away
- **(suggested)** Your character, party and recruits leave the world with you. Your guild, lair and land stay.
- **(suggested)** Whatever costs you or happens to you pauses while you are away: NPC wages, upkeep, aging, children
  growing up, raids on your lair or land. Income from them pauses too.
- **(suggested)** If you leave the company for good, your recruits go back to where they were found.

### Attacking players
- **(suggested)** A world setting, changed only by vote: no attacking players, duels only (both agree), or open.
  When open, attacking a player is a crime like attacking an NPC (guards, wanted posters). The loser is knocked out,
  wakes at the nearest inn or temple, and loses some gold, not items.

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
- **(suggested)** The world keeps a snapshot at each dawn for the last 7 days, so a rewind can go back up to 7 days.
- **(suggested)** Other host requests, all by vote: the attacking-players setting; handing the host role to another
  member. **(open)** Removing a member from the company (their character leaves with them, it is not deleted).

## The Proving Ground expansion (option A)

What players share across worlds goes through the Proving Ground: fights against other players' saved parties
(played by Auto), rankings, and a trading post. To be designed in detail when the build reaches it.
