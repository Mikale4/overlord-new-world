// Errands between the Tomb's floors: one of its people asks a guest to carry something, or a word, to someone who
// lives on another floor (game/floor.js offers them and takes them in). All of it is this game's own: the people
// who ask and are asked are the Tomb's own residents (data/deep_folk.js) and its unnamed servants, never anyone
// from the story.
//
// Errand: { id, from (who asks), fromFloor, to (who it goes to), toFloor, what (what you carry, as a noun),
// word (true: a message, nothing to carry), ask (what they say when they ask), give (what happens when you hand it
// over), favor (what the Tomb thinks of it when it is done), coin (copper, if they pay) }.
//
// A guest carries one at a time, for three days. Nobody asks you to go where you may not (game/floor.js mayVisit),
// and nobody asks twice in a day. An errand let lapse costs a little favour.
export const ERRAND_DAYS = 3;

export const ERRANDS = [
  { id: 'lakewater', from: 'wick', fromFloor: 'f4', to: 'halvard', toFloor: 'f5', what: 'a stoppered jar of lake water', favor: 3,
    ask: '"Old Halvard on the Glacier reads the frost," says Wick. "He says the frost on a jar of my water tells him how the lake is sleeping. I would take it myself, but the lamps." He holds out a stoppered jar, dripping, though the jar is dry. "He sits on his porch most of the day."',
    give: 'Halvard holds the jar up to the white sky and watches the frost climb the glass, his lips moving. "Sound asleep," he says at last, satisfied. "Deeper than last time. Tell Wick, if you see him. Or don\'t: he will know from the lamps."' },
  { id: 'frostword', from: 'halvard', fromFloor: 'f5', to: 'wick', toFloor: 'f4', word: true, what: 'word of what the frost says about the lake', favor: 3,
    ask: '"If you are going down to the lake," says Halvard, "tell Wick the frost says the water will lie still all month. He worries. He has been dead a long time and he still worries."',
    give: 'Wick listens with his head on one side, water running out of his hood. "All month," he says. "All month." He goes and stands at the edge of the water for a while, and when he comes back he looks easier, as far as a drowned man can.' },
  { id: 'count', from: 'vorlund', fromFloor: 'f2', to: 'sexton', toFloor: 'f1', what: 'a slate with the night\'s count of the dead chalked on it', favor: 3,
    ask: '"The count." Vorlund hands you a slate, chalked close in a fine old hand. "The sexton on the First Floor keeps his own. They should agree. Take it to him, and do not smudge it."',
    give: 'The ghoul takes the slate in both hands and holds it next to a column of scratches on the chapel wall, counting under its breath, a long time. "Same," it says finally, and looks relieved. "Same as mine. Good. Tell Lord Vorlund. Same."' },
  { id: 'capsulelist', from: 'husk', fromFloor: 'f2', to: 'mehren', toFloor: 'f10', what: 'a list of what the Black Capsule ate this month', favor: 4,
    ask: '"The library keeps a copy of everything," says Mother Husk, "even this." She gives you a sheet of paper, rather greasy. "What the little ones ate this month. The archivist on the Tenth Floor will want it. He always does. Heaven knows why."',
    give: 'Mehren reads the whole list through, carefully, over his spectacles, and you wish he would not do it aloud. Then he files it with great care in a drawer already full of lists like it. "Splendid. The series is unbroken. Do thank her for me."' },
  { id: 'ledger', from: 'orvhal', fromFloor: 'f7', to: 'mehren', toFloor: 'f10', what: 'a ledger bound in red leather: the floor\'s accounts for the year', favor: 4,
    ask: '"The year\'s accounts." Orvhal closes a ledger bound in red leather and gives it to you; it is warm to the touch. "They go to the Great Library on the Tenth Floor, to the archivist, to be shelved. Do not open it. It will not like that."',
    give: 'Mehren receives the red ledger as if it were a sleeping animal, sets it on the table, and waits. When nothing happens he relaxes. "Orvhal\'s. Always warm." He shelves it high up, apart from the other books.' },
  { id: 'firetongue', from: 'mehren', fromFloor: 'f10', to: 'orvhal', toFloor: 'f7', what: 'an old book on the tongues of fire', favor: 4,
    ask: '"Magister Orvhal of the Seventh Floor asked for this." Mehren gives you a small, heavy book with a scorched cover. "On the tongues of fire: what the flames say, and how to answer them. He may keep it a month. Remind him: a month."',
    give: 'Orvhal opens the scorched book at once, turns three pages, and smiles in a way that is not entirely pleasant. "A month," he says, before you can tell him. "Yes. Tell Mehren I know." He marks your name in his ledger, in the column for those the floor owes.' },
  { id: 'blossom', from: 'hollis', fromFloor: 'f8', to: 'frostnorth', toFloor: 'f5', what: 'a sprig of cherry blossom', favor: 4,
    ask: '"The frost maidens on the Glacier have never seen a flower," says Hollis. "Not one. Nothing grows on their floor." She cuts a sprig from the nearest tree. "Would you take them this? It won\'t last long in the cold. That is all right. Nothing lasts long."',
    give: 'The frost maiden takes the sprig as if it might break, and holds it up against the white sky. The blossom frosts over in her hand, every petal, and does not fall. "Oh," she says, and for a moment does not seem to know what else to say. "Thank her. Tell her it is the most beautiful thing on the Glacier."' },
  { id: 'seed', from: 'tegmen', fromFloor: 'f8', to: 'tallyman', toFloor: 'treasury', what: 'a seed of the Great Tree, wrapped in a leaf', favor: 5,
    ask: '"The Tree dropped a seed." Tegmen holds it out in both hands, wrapped in a leaf: a hard brown thing the size of an egg. "It does that once in a long while. Everything the Tomb has goes in the Tallyman\'s count. Will you take it to the Treasury and have it counted? Then bring it back. No, wait: they keep it there. They keep everything there."',
    give: 'The Tallyman turns the seed over in its gilded fingers, its eyes ticking. "Seed. Great Tree. One." Click. "Not previously logged. Logged." It sets the seed on a shelf by itself, with a little card. "Total changed. Again."' },
  { id: 'count_t', from: 'tallyman', fromFloor: 'treasury', to: 'orvhal', toFloor: 'f7', what: 'a paper tape with the Treasury\'s latest count punched in it', favor: 5,
    ask: '"Count four hundred and seven." The Tallyman pulls a long paper tape out of a slot in its chest and tears it off. "For the Magister of the Seventh Floor. He compares. It never agrees. Deliver."',
    give: 'Orvhal runs the paper tape through his claws, and runs a claw down a page of his ledger beside it, and sighs smoke. "It never agrees," he says. "It never will. Thank you." He seems almost fond of it.' },
];
export const ERRAND = Object.fromEntries(ERRANDS.map((x) => [x.id, x]));
