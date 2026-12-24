// Import this first in a test whose people are built in the classes from before the class tree (data/overhaul.js): what it
// tests (how battles, gear and the AI work) is the same code, and those builds are only its props. Nobody in the game has
// them any more: how the tree itself works has tests of its own (tests/tree.test.mjs and those that set OVERHAUL=1).
process.env.OVERHAUL = '0';
