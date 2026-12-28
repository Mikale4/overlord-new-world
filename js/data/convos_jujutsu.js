// Gojo's and Sukuna's longer conversations. Same shape as data/convos.js, which takes these in. Who they are is their
// own story's; what they say of it here, and all they make of this world, is this game's own invention and nothing quoted.
const T = (c) => c.n.trust || 0;
const knows = (c, t, why) => (T(c) < t ? why : null);
const about = (c, id) => c.S.npcs?.[id];
// The two of them on the road together, with nobody (sim/roamers.js): the other one is standing a few metres off.
const paired = (c) => ['gojo', 'sukuna'].every((id) => { const n = about(c, id); return n?.alive && n.traveler && !n.inParty && !n.guildNPC && !n.away; });
const night = (c) => ((c.S.t / 3600) % 24 >= 20 || (c.S.t / 3600) % 24 < 5);

export const GOJO = {
  open: (c) => (night(c) ? 'Gojo pats the ground next to him. "Couldn\'t sleep either? Come on. Ask me something good."' : '"Office hours," says Gojo, and folds himself onto the nearest wall. "Go ahead."'),
  topics: [
    { id: 'blind', label: '"Can you see through that thing?"', to: 'b1' },
    { id: 'infinity', label: '"Why does nothing touch you?"', to: 'i1' },
    { id: 'teach', label: '"What do you teach?"', to: 't1' },
    { id: 'sweets', label: '"Is that cake?"', to: 'c1' },
    { id: 'strongest', label: '"What is it like, being the strongest?"', to: 's1', need: (c) => knows(c, 15, 'he isn\'t going to give you a straight answer yet') },
    { id: 'friend', label: '"Who was he, the friend?"', to: 'f1', locked: true, need: (c) => knows(c, 35, 'he changes the subject, very cheerfully') },
    { id: 'sukuna', label: '"About Sukuna."', to: 'k1', when: (c) => !!about(c, 'sukuna') },
    { id: 'ainz', label: '"What do you make of the Sorcerer King?"', to: 'a1', when: (c) => c.arc('sorcerer_kingdom') },
    { id: 'road', label: '"You could be anywhere. Why with me?"', to: 'r1', when: (c) => c.party },
  ],
  nodes: {
    b1: { text: '"Better than you can without one." He turns his head to a hedge, forty paces off. "Two rabbits. One\'s pregnant. There\'s a man behind the barn who thinks he\'s hiding, and he had onions for lunch." The blindfold turns back to you. "It\'s not there so I can see. It\'s there so I can stop."', opts: [
      { label: '"What happens when you take it off?"', to: 'b2' },
      { label: '"That sounds exhausting."', aff: 3, trust: 1, reply: '"...Huh," says Gojo. "People usually say \'cool\'." He seems to be deciding something. "It is, a bit. It\'s also cool."' },
      { label: '"What did I have for lunch?"', reply: '"Nothing, and you\'re cross about it." He holds out half of whatever he is eating.' },
    ] },
    b2: { text: '"I get everything. Every leaf. How the magic goes in and out of people. Yours has a little hitch in it, by the way, on the left." He grins. "And then whoever\'s in front of me usually has a really bad afternoon."', opts: [
      { label: '"A hitch?"', trust: 2, reply: '"You brace before you let go. Everyone does. Don\'t. It already knows where it\'s going."' },
      { label: '"Then I\'ll hope you keep it on."', aff: 2, reply: '"See? You\'re one of the clever ones."' },
    ] },
    i1: { text: '"Try." He holds up a hand, flat. You push yours at it. It slows, and goes on slowing, and never arrives. There is no wall. There is just always a little further to go.\n\n"Half of what\'s left," says Gojo. "Then half of that. Then half of that. You\'ll get here. You just have to be really, really patient."', opts: [
      { label: 'Keep pushing', aff: 2, to: 'i2' },
      { label: '"So you can never be hurt."', to: 'i3' },
      { label: '"So you can never be touched."', trust: 4, open: 'friend', to: 'i4' },
    ] },
    i2: { text: 'You push until your arm shakes. He has started to hum. "I had a student who did this for an hour and ten minutes," he says. "She got a cramp. I was so proud."', opts: [
      { label: '"What did she learn?"', reply: '"That I\'m annoying," says Gojo, with great satisfaction. "And to go round. Second lesson\'s always go round."' },
      { label: 'Go round', trust: 3, aff: 3, reply: 'You step past the hand and flick at his ear. It never lands, of course. But he laughs so hard that he has to sit down.' },
    ] },
    i3: { text: '"I didn\'t say that." Lightly. "There are ways. There was a man who did it with no magic in him at all, and a very long knife. I was seventeen. I learned more that afternoon than in all of school." He taps his forehead. "Best teacher I ever had. Awful person."', opts: [
      { label: '"What did you do to him?"', reply: '"I passed," says Gojo.' },
      { label: '"I\'m glad you lived."', aff: 3, reply: '"So\'s everybody. It\'s practically a public holiday."' },
    ] },
    i4: { text: 'The hand stays where it is a moment longer than the joke needs.\n\n"I can let it down," he says. "I do, for people. You\'d be surprised how few of them notice." It drops, and he flicks you on the forehead. It lands. "There. Now you\'re one of about six."', opts: [
      { label: '"Ow."', aff: 4, reply: '"You\'re welcome!"' },
      { label: '"Who are the others?"', reply: '"Students, mostly." He looks at his hand. "One friend. That\'s a different story. Ask me when you\'ve got a while."' },
    ] },
    t1: { text: '"How not to die. After that, how to be better at it than me." He counts on his fingers. "Then history, but only the funny parts. Then we go for something to eat. I\'m told that there\'s a syllabus."', opts: [
      { label: '"Better than you? Is that possible?"', to: 't2' },
      { label: '"Do they listen to you?"', aff: 2, reply: '"Not once! They\'re wonderful." You have never heard anyone say it with so much pride.' },
      { label: '"Teach me something."', trust: 2, reply: '"You look at the hand," says Gojo. "Everybody looks at the hand. Look at the feet. The hand can lie." He lets you think about it, and then steals your hat.' },
    ] },
    t2: { text: '"It has to be." For once he isn\'t playing. "One person holding everything up is a bad design. One day somebody finds out how to put him in a box, and then where are you? So you make more. You make them kind, and you make them stubborn, and you get out of the way before you\'re old and start liking the view."', opts: [
      { label: '"That\'s a good reason to teach."', trust: 4, aff: 2, open: 'friend', reply: '"I had a good reason given to me," he says, and then, brightly, "So! Cake?"' },
      { label: '"Are you close?"', reply: '"One of them could be. Don\'t tell him. He\'ll apologise for it."' },
    ] },
    c1: { text: 'It is. It is about a third of a cake, and he is eating it with a spoon he has clearly stolen from an inn.\n\n"The brain runs on sugar," says Gojo. "Mine\'s always on. So it\'s medicine." He takes another spoonful of the medicine. "The one in E-Rantel does a thing with chestnuts. I\'ve been back four times."', opts: [
      { label: '"Could I have some medicine?"', aff: 3, reply: 'He considers it as if you had asked for a kidney. Then he cuts the piece exactly in two, down to the crumb, without looking.' },
      { label: '"I\'ve a flask, if you\'d like something stronger."', reply: '"No, no. One sip and I\'m asleep under a table." He shudders. "Six eyes, and all of them spinning. You don\'t want it. The table didn\'t want it."' },
    ] },
    s1: { text: '"Oh, it\'s great. You never wait for a table." He waits to see if that will do. It doesn\'t.\n\n"It\'s quiet," says Gojo. "You\'re up there, and the air is lovely, and you can see everyone. And you shout something funny down, and by the time it gets to them you\'ve had to explain it."', opts: [
      { label: '"Then come down more often."', aff: 4, trust: 3, open: 'friend', reply: '"I\'m sitting on a wall with you, aren\'t I?" But he moves up, so that there\'s room on it.' },
      { label: '"I\'ll come up."', trust: 4, reply: 'He doesn\'t laugh. "Good," he says. "Hurry up. I\'m saving you a place, and people keep putting their coats on it."' },
      { label: '"Lonely, then."', reply: '"I didn\'t say that," says Gojo. "You said that." He goes back to his spoon.' },
    ] },
    f1: { text: '"We were going to do it together. Be the strongest." His voice is perfectly ordinary. "We were insufferable. We\'d fight about lunch and knock the end off a building. And then one summer he started to be tired. And I didn\'t ask. I was busy. I was getting so good at it."', opts: [
      { label: '"You couldn\'t have known."', to: 'f2' },
      { label: '"What would you have asked?"', trust: 4, to: 'f3' },
      { label: 'Say nothing', trust: 5, to: 'f3' },
    ] },
    f2: { text: '"I can see through walls," says Gojo. It isn\'t angry. "I can count the money in your purse. He was right next to me."', opts: [
      { label: '"I\'m sorry."', aff: 3, reply: '"Me too." He knocks his shoulder against yours, once. "That\'s why I\'m so annoying now. I ask everybody everything. It\'s a policy."' },
    ] },
    f3: { text: 'He tips his head back. Whatever he can see up there, he looks at it for some time.\n\n"\'Are you eating?\'" he says at last. "Something like that. Something really stupid." Then he turns to you. "So. Are you eating?"', opts: [
      { label: '"Yes. I\'m all right."', aff: 3, reply: '"You\'d say if you weren\'t." It isn\'t a question, and he waits until you nod.' },
      { label: '"Not very well, lately."', aff: 5, trust: 3, reply: '"Right," says Gojo, and gets up. "Chestnut cake. Now. It\'s a medical emergency."' },
    ] },
    k1: { text: (c) => (about(c, 'sukuna')?.inParty ? 'Gojo doesn\'t look round. "The one standing over there with his arms folded, hating us? Yes, I\'d noticed." He waves. "Hi!"'
      : paired(c) ? '"The one over there, pretending that he isn\'t with me? He isn\'t with me. We just happen to be going the same way. Every day." He waves. "Hi!"'
      : '"Oh, I know where he is." He holds up one finger, thinks, and points it a little east of south. "That way. He\'s walking slowly. He wants everyone to see."'), opts: [
      { label: '"Would you win?"', to: 'k2' },
      { label: '"Shouldn\'t you do something about him?"', to: 'k3' },
    ] },
    k2: { text: 'It is the first time you have seen him take a question seriously straight away. "I think about it a lot," says Gojo. "I go through it in the bath. He\'s really good. He\'s the only one I ever met who\'d make me finish the sentence."', opts: [
      { label: '"That isn\'t a yes."', trust: 3, reply: '"No," he agrees. "Isn\'t it fun?" And the awful thing is that he means it.' },
      { label: '"I\'d put my money on you."', aff: 3, reply: '"How much? No, really. How much? We could get another cake."' },
    ] },
    k3: { text: '"Today? He\'s in a world full of dragons and talking skeletons, and he can\'t find anyone to be rude to who\'s read about him. He\'s having a terrible time." Gojo stretches. "If he starts on people, I\'ll be there before he\'s got to the second one. He knows that. It\'s most of what we have in common."', opts: [
      { label: '"And if he travels with me?"', reply: '"Then you\'ve got a tiger on a bit of string," says Gojo. "Which is a very funny thing to have. Hold on to the string."' },
      { label: '"I\'ll hold you to it."', trust: 2, reply: '"Please do."' },
    ] },
    a1: { text: '"The skeleton? He\'s nervous," says Gojo at once.\n\nYou say that he has conquered a country.\n\n"Nervously! Look at his hands. He\'s got the whole of that huge face and nothing on it, so he\'s doing it all with his hands." He wiggles his own. "I like him. I wouldn\'t leave my kids with him. But I like him."', opts: [
      { label: '"Could you beat him?"', reply: '"I\'d want to see what he does when his first plan goes wrong. I bet nobody in that tomb has ever seen it, and I bet it keeps him up at night."' },
      { label: '"The people he killed wouldn\'t call it funny."', trust: 3, reply: 'The smile goes out like a lamp. "No," says Gojo. "They wouldn\'t. I\'m not joking about them." And then, after a bit, "I joke so I don\'t go over there. It\'d be a very big hole."' },
    ] },
    r1: { text: '"You\'re the first one who asked." He waits just long enough for that to be touching. "Also you know where all the inns are."', opts: [
      { label: '"Is that all?"', to: 'r2' },
      { label: '"There\'s a good one at the next crossroads."', aff: 3, reply: '"See?" he says, to nobody. "I can pick them."' },
    ] },
    r2: { text: '"No." He walks with his hands in his pockets for a while. "I can\'t do much about home from here. But somebody around here\'s going to be really good one day, and it\'d be a shame if they had to do it by themselves." He glances sideways, blindfold and all. "Could be you. Could be the horse. I\'m keeping an open mind."', opts: [
      { label: '"It\'s me."', trust: 4, reply: '"Then stand up straight," says Gojo. "And stop bracing."' },
      { label: '"It\'s the horse."', aff: 4, reply: '"I KNEW it," says Gojo, and goes to tell the horse.' },
    ] },
  },
};

export const SUKUNA = {
  open: (c) => (night(c) ? 'The two lower marks on his face have opened. All four of them are looking at you. "Speak."' : 'Sukuna doesn\'t turn his head. "You have until I am bored."'),
  topics: [
    { id: 'who', label: '"What are you king of?"', to: 'w1' },
    { id: 'marks', label: '"What are the marks?"', to: 'm1' },
    { id: 'food', label: '"What do you like?"', to: 'e1' },
    { id: 'weak', label: '"What do you have against the weak?"', to: 'v1' },
    { id: 'arts', label: '"Which came first, the cut or the fire?"', to: 'c1', need: (c) => knows(c, 15, 'he doesn\'t discuss it with ants') },
    { id: 'cook', label: '"You had a cook?"', to: 'u1', locked: true, need: (c) => knows(c, 25, 'you haven\'t earned that one') },
    { id: 'gojo', label: '"About the man in the blindfold."', to: 'g1', when: (c) => !!about(c, 'gojo') },
    { id: 'ainz', label: '"There\'s another king about."', to: 'k1', when: (c) => c.arc('sorcerer_kingdom') },
    { id: 'road', label: '"Why do you follow me?"', to: 'r1', when: (c) => c.party },
  ],
  nodes: {
    w1: { text: '"Curses," says Sukuna. "It was not a post I applied for. Some frightened men wrote it down, a thousand years ago, because they had to call me something while they ran." He seems to find it not a bad likeness. "What do they call you?"', opts: [
      { label: 'Tell him your name', reply: (c) => `"${c.name}," he says, slowly, as if he were tasting it for salt. "No. Nobody has been afraid of that yet."` },
      { label: '"Nothing, yet."', trust: 3, reply: '"\'Yet\'," says Sukuna. One corner of his mouth moves. "Good. You may ask me another."' },
      { label: '"Something much worse than that."', aff: 2, to: 'w2' },
    ] },
    w2: { text: '"Do they." He looks at you properly, from the boots up, for the first time. It is like being looked at by weather. "Then why are you talking and not eating?"', opts: [
      { label: '"I wanted to see what you\'d say."', trust: 3, reply: '"Hm." He goes back to looking at the horizon. But you notice that he hasn\'t told you to go.' },
      { label: '"I\'ve already eaten."', aff: 4, reply: 'There is a silence. Then he laughs, a short ugly bark of it, and two birds fall out of a tree.' },
    ] },
    m1: { text: '"Mine," says Sukuna. "They come wherever I am. This face was somebody else\'s. He took very good care of it." He runs a thumb along the jaw. "Look how surprised it is."', opts: [
      { label: '"What happened to him?"', to: 'm2' },
      { label: '"They suit you."', aff: 2, reply: '"Everything suits me."' },
      { label: '"Give it back."', trust: 2, aff: -2, reply: '"No," says Sukuna, quite pleasantly. "But that is what a person with a spine would say. I shall remember who said it."' },
    ] },
    m2: { text: '"He\'s further in. He made a habit of thinking that other people\'s lives were worth more than his, and so did I, and there we were, agreed." You wait for the rest, and there isn\'t any. "Don\'t pull that face. He\'d only apologise to you for it."', opts: [
      { label: '"That\'s monstrous."', trust: 1, reply: '"Yes," says Sukuna, patiently, as you might to a child who has pointed out the sea.' },
      { label: 'Let it lie', reply: '"Sensible," he says. "Dull. But sensible."' },
    ] },
    e1: { text: '"Eating. Killing. A hot bath." He thinks about it with real care. "Snow, from indoors. Children who have not yet learned to be afraid of me; they are quite rude. A blade that somebody meant. A song, if it\'s short." A pause. "You thought that I would say blood."', opts: [
      { label: '"I thought you\'d say nothing."', trust: 3, reply: '"I am a thousand years old," says Sukuna. "You had better like things. You had better like them a great deal."' },
      { label: '"What\'s the food like here?"', open: 'cook', to: 'e2' },
    ] },
    e2: { text: '"Barbarous. They boil it." You had not known that a voice could curl its lip. "I had somebody, once, who could make a dish of cold fish and one leaf, and I put off burning a town until I had finished it. Here I was handed a turnip."', opts: [
      { label: '"What did you do?"', aff: 2, reply: '"I ate it," says Sukuna, with dreadful dignity. "I was hungry."' },
      { label: '"I could cook for you."', trust: 3, aff: 3, reply: '"You could try," he says. "If it\'s bad I shall say so, and you will do it again, and you\'ll thank me. That is how one gets a cook."' },
    ] },
    v1: { text: '"Nothing. What have you got against grass?" He sounds honestly puzzled. "They live a little and are frightened and stop. It isn\'t their fault. What I can\'t stomach is the ones who have it in them, and spend the whole of it asking the grass for permission."', opts: [
      { label: '"Someone has to look after the grass."', trust: 2, to: 'v2' },
      { label: '"And which am I?"', to: 'v3' },
      { label: '"You\'re wrong."', trust: 3, reply: '"Very likely," says Sukuna. "Come and be right at me, some time. Bring everything."' },
    ] },
    v2: { text: '"Why?" It\'s a real question. He even waits. "Say it as if you wanted it, and not as if somebody were marking it."', opts: [
      { label: '"Because I want to."', trust: 5, aff: 3, reply: '"There," says Sukuna. He looks, briefly, almost satisfied. "That is the only reason there has ever been for anything. You see how much shorter it is?"' },
      { label: '"Because it\'s right."', reply: 'He yawns. All of him yawns; there is a second mouth in the palm of his hand, and it yawns too.' },
    ] },
    v3: { text: '"I haven\'t decided." He leans down until you can see yourself in all of his eyes. "You are still standing there. That\'s to your credit. Your knees would like a word with you about it."', opts: [
      { label: '"They\'ll get over it."', trust: 4, reply: '"Ha," says Sukuna.' },
      { label: 'Step back', reply: '"Grass," he says, without any malice, and straightens up again.' },
    ] },
    c1: { text: '"The cut." He turns one hand over, and a groove runs up the stone beside you as if somebody had drawn it there. "One kind is for things in general. One kind measures what it\'s cutting and is exactly as sharp as that needs. Any cook knows both." The hand closes. "The fire is for afterwards."', opts: [
      { label: '"You think of it as cooking."', open: 'cook', aff: 3, to: 'c2' },
      { label: '"And if the cut doesn\'t work?"', to: 'c3' },
    ] },
    c2: { text: '"What else is it? You have a thing, and it is the wrong size, and it is raw." He seems surprised that it needs saying. "People will go on about hatred. I don\'t hate a radish."', opts: [
      { label: '"I\'ll try to stay off the board."', trust: 2, reply: '"Do," says Sukuna. "You\'d want a long time on the heat."' },
    ] },
    c3: { text: '"Then somebody has stood behind something they were very proud of." He draws one finger across the air in front of him, slowly, and for a moment you could swear that the air has two sides. "So one cuts where they are, instead of them. It took me a while to see it. It was shown to me by a dog with a wheel on its head." He almost smiles. "I am never too proud to learn from a dog."', opts: [
      { label: '"What did the dog get?"', aff: 2, reply: '"Fed," says Sukuna.' },
      { label: '"Could anyone learn that?"', reply: '"Anyone could be told it."' },
    ] },
    u1: { text: '"One who came to the door, as a child, freezing everything they touched and ashamed of it. I ate what was in the bowl. It was very good. I said so." He is silent. "A thousand years, on that. I have had whole armies desert me for less than the weather."', opts: [
      { label: '"You miss them."', to: 'u2' },
      { label: '"One kind word."', trust: 4, reply: '"It wasn\'t kind," says Sukuna, sharply. "It was accurate. I should not like you to get the two confused."' },
    ] },
    u2: { text: 'You are quite sure, for the space of one breath, that you are about to die.\n\n"I miss the fish," says Sukuna.', opts: [
      { label: '"Of course. The fish."', trust: 5, aff: 4, reply: '"Yes," he says. And, some way further down the road, to nobody, "The knife was theirs as well. I\'ve still got the knife."' },
    ] },
    g1: { text: (c) => (about(c, 'gojo')?.inParty ? '"I can hear him," says Sukuna. "Everybody can hear him. They can hear him in the next kingdom."'
      : paired(c) ? '"I am keeping him where I can see him," says Sukuna. "It is not the same as company." Some way off, somebody is waving.'
      : '"Has he been asking after me." He says it with no expression at all, and every blade of grass for ten paces leans away from him.'), opts: [
      { label: '"Is he as strong as they say?"', to: 'g2' },
      { label: '"He waved."', aff: 3, reply: '"I SAW," says the king of curses.' },
    ] },
    g2: { text: '"He was born with it," says Sukuna, "and then he did the work regardless. You don\'t know how rare that is. I\'d have to go back four hundred years for another." He flexes his hand. "I shall take him to pieces, and I\'ll be sorry when there are no more pieces. That\'s as near as I come to a compliment. You\'re not to tell him."', opts: [
      { label: '"I won\'t."', trust: 3, reply: '"No," he agrees, looking at your throat. "You won\'t."' },
      { label: '"He says you\'re walking slowly on purpose."', aff: 3, reply: '"I am," says Sukuna. "They ought to have time to look."' },
    ] },
    k1: { text: '"The bones, with the rings on." He considers it. "He keeps his household well. They would die for him, and he knows all their names; that\'s good manners, in a king. And he goes about in terror that one of them will notice that he\'s only a man." The mouth in his palm giggles. "I give him two hundred years. Then he\'ll have forgotten it, and he\'ll be worth the walk."', opts: [
      { label: '"You would fight him?"', reply: '"I\'d want him to have a good dinner first. I should like him at his best."' },
      { label: '"How can you tell that he\'s a man?"', trust: 2, reply: '"He says thank you to the maids," says Sukuna. "Nobody taught him not to."' },
    ] },
    r1: { text: '"Follow." He lets the word lie there until it has gone cold. "I am walking. You happen to be in front of me."', opts: [
      { label: '"You could walk somewhere else."', to: 'r2' },
      { label: '"My mistake."', reply: '"Yes."' },
    ] },
    r2: { text: '"I could." He steps over something in the road, and you see that it was a snake, and that it is now two snakes. "Things come at you. All day long. I\'ve never known anybody attract such a quantity of idiots. In a town I should have to go and look for them." He glances at you. "It\'s restful."', opts: [
      { label: '"Glad to be of use."', aff: 3, reply: '"Don\'t get used to it," says Sukuna. "If you grow dull I\'ll turn left."' },
      { label: '"One day it\'ll be you coming at me."', trust: 5, reply: '"Yes," he says, and it is the warmest that you have ever heard him. "Be ready for it. I would so hate to be disappointed."' },
    ] },
  },
};

export function joinSorcerers(CONVOS) { CONVOS.gojo = GOJO; CONVOS.sukuna = SUKUNA; }
