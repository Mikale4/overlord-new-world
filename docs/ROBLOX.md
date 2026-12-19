# OVERLORD — THE NEW WORLD on Roblox

**Dropped (December 2026): the game stays on the web, and the Roblox version will not be made.** What was built is kept under `tools/roblox` (the translator, the
runtime, the loading screen with Coin Rush, the web engine that draws the game's menus as Roblox GUI). The game itself
booted in a stand-in for Studio as far as character creation; walking around the world was not reached. The design
for playing online (worlds, co-op, fighting players, death, votes) now belongs to the web version: see ONLINE.md.

How the Roblox version was to be built:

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
- **Saves** live in Roblox's DataStore: a solo world under its player's Roblox account, a co-op world under the
  world itself, so they follow players to any device.
- **What is rebuilt for Roblox by hand:** drawing the world and the figures, the camera, controls, menus, the battle
  screen, cinematics, and sound (the soundtrack has to be uploaded from the owner's Roblox account through Studio's
  Asset Manager; Roblox only plays sounds uploaded there).
- **Delivered as** a place file (`.rbxlx`) opened in Roblox Studio. Publishing is the owner's step.

## Build order

1. Translate the rules into Luau; run the translated tests.
2. Solo worlds on Roblox, with the brain on the server from the start.
3. Co-op worlds (designed in ONLINE.md): the party before the game, joining, the player menu, guilds and lairs,
   commissions, offline activities, votes.
4. The Proving Ground expansion (option A: what players share across worlds).
