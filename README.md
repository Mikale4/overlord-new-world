# Saves for OVERLORD — THE NEW WORLD

This branch is written by the game's save program (server/worker.js on the main branch), not by hand.

- accounts/<name>.json: an account and what is in each of its save slots
- data/<name>/<version>.txt: the saves themselves, gzipped and base64'd

Passwords are not kept here, only salted hashes of slow hashes of them.
