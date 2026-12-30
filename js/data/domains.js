// How long every domain stands, in rounds of the battle (#491, the owner: "sukunas domain should last 5 rounds, as all domains
// should last"): Unlimited Void and Malevolent Shrine (rpg/combat.js jjTurn), Wonderland, Purgatory. Counted from the round it
// opened, and over on its caster's own turn, so that every foe has had that many of theirs in it.
export const DOMAIN_ROUNDS = 5;

// What a domain's own card says of other domains (#464). The rules are in rpg/clash.js.
export const CLASH_TEXT = 'When it opens, every foe who has a domain ready can answer with their own, and then your friends can join in too: a domain clash. Each fighter in it gets a second health bar, the clash bar, which starts at the HP they have at that moment. The worlds strike at each other until only one side is left, each as hard as its caster\'s highest power (magic, faith, nature, presence or weapon power, whichever is greatest). Whoever\'s clash bar is empty is out, and their domain is spent and fails. After the third strike everyone chooses to push, brace or feint, and whoever reads a foe right strikes three times as hard and takes nothing. Once, when a clash bar is below a third, its owner may burn real HP or MP for a last stand: 4 times in 10 their domain strikes five times as hard, and otherwise it breaks. The last one left takes the whole field. Nothing else in a clash touches real HP. Opening this while a foe\'s domain stands starts the same clash with them.';

// What a foe who is judged for lets show before the choice in a clash (rpg/clash.js TELL: it is what they mean to do six
// times in ten). By world, then by what it looks like; {n} is the foe's name.
export const SIGNS = {
  void: {
    push: ['{n} lifts one finger, and every star in the void leans your way.', '{n} takes a step forward and the whole sky comes along.'],
    brace: ['{n} stands very still. So does everything in the void.', 'The void folds in close around {n}, layer on layer.'],
    feint: ['{n} is smiling, and looking just past you.', 'One corner of the void has gone dark, and {n} is not looking at it.'],
  },
  shrine: {
    push: ['{n} bares his teeth, and every skull on the shrine turns to face you.', 'The cuts are coming closer together. {n} raises a hand.'],
    brace: ['{n} sits back on the bones and waits for you to come.', 'The shrine\'s jaws close, one after another, with {n} behind them.'],
    feint: ['The cutting stops. {n} yawns, a little too slowly.', '{n} opens a way right up to the shrine\'s steps.'],
  },
  wonder: {
    push: ['{n} stacks the whole deck on one palm and takes a deep breath.', 'Every card in the garden turns its edge toward you, and {n} counts to three.'],
    brace: ['{n} builds a house of cards around herself, and it does not wobble.', 'The hedges grow shut in front of {n}.'],
    feint: ['{n} shows you both of her hands. They are empty, and that is the worrying part.', '{n} tips her hat to somebody behind you.'],
  },
  purgatory: {
    push: ['The fires draw back behind {n}, ready to leap.', '{n} thumbs back the hammer, and the chains pull tight.'],
    brace: ['{n} plants both boots, and the gates swing shut behind him.', 'The chains wind themselves around {n}, link over link.'],
    feint: ['{n} lets the barrel drop, just for a moment.', 'The smoke thickens, and the shape in it is not quite where {n} was.'],
  },
};
