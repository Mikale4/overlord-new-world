// Work done side by side with the Great Tomb of Nazarick's own people (game/tombmission.js runs it). The owner's rule:
// nobody of the Tomb is ever recruited for good; who trusts you, while the Tomb thinks well of you, will take you along
// on a piece of work instead, and goes home when it is done.
//
// All of it is this game's own: the story does not show any of these errands. Who these people are, and how they talk
// about their master and each other, keeps to the story.
//
// For each: p (he/she), favor (yours with the Tomb, that it takes), trust (theirs in you, that it takes), hour
// (an hour in their company, which is how that trust is won), and their work. A piece of work: title, ask (how they put
// it to you), log (your quest log), at (where, from SPOTS: one of them each time), foes (of POOLS), n (how many), go
// (as you set out), done (when it is over), hurt (over, but they went down in it).

export const SPOTS = {
  tob_edge: { x: 610, z: 300, name: 'the north-eastern Great Forest of Tob' },
  tob_deep: { x: 400, z: 270, name: 'the deep of the Great Forest of Tob' },
  lake_shore: { x: 270, z: 260, name: 'the woods south-east of the Great Lake' },
  foothills: { x: 640, z: 60, name: 'the Azerlisia foothills' },
  mine_woods: { x: 560, z: 150, name: 'the woods by the Old Iron Mine' },
  katze_north: { x: 930, z: 840, name: 'the north of the Katze Plains' },
  katze_west: { x: 820, z: 880, name: 'the west of the Katze Plains' },
  far_west: { x: 90, z: 560, name: 'the empty country west of the Tomb' },
  grass_north: { x: 290, z: 540, name: 'the grassland north-east of the Tomb' },
  grass_south: { x: 250, z: 680, name: 'the grassland south of the Tomb' },
  south_west: { x: 150, z: 860, name: 'the hills of the south-west' },
  south_mid: { x: 450, z: 900, name: 'the wilds south of the West Road' },
  hideout_hill: { x: 860, z: 360, name: 'the hills in the north-east' },
};

// Who is met, by how strong the work is: [the strongest it goes up to, the one who leads them, the rest by turns].
export const POOLS = {
  undead: [[22, 'wraith', ['skeleton_warrior', 'ghoul', 'skeleton_archer']], [55, 'elder_lich', ['wraith', 'skeleton_warrior', 'ghoul']], [999, 'grave_lich', ['chain_wraith', 'fog_knight']]],
  trolls: [[14, 'ogre', ['goblin_heavy', 'hobgoblin']], [40, 'troll', ['ogre', 'ogre', 'troll']], [999, 'troll', ['troll', 'troll', 'ogre']]],
  beasts: [[30, 'hell_hound', ['dire_wolf', 'dire_wolf', 'boar']], [999, 'soul_eater', ['hell_hound', 'dire_wolf']]],
  cult: [[30, 'cultist', ['skeleton_warrior', 'cultist', 'ghoul']], [999, 'skeletal_dragon', ['cultist', 'elder_lich', 'wraith']]],
  casters: [[20, 'scripture', ['soldier', 'scripture', 'knight_disguised']], [999, 'principality_observation', ['scripture', 'archangel_flame', 'scripture']]],
  demons: [[24, 'hell_hound', ['imp', 'imp', 'hell_hound']], [999, 'shadow_demon', ['hell_hound', 'imp', 'shadow_demon']]],
  dragons: [[20, 'quagoa_lord', ['quagoa']], [999, 'frost_dragon', ['frost_dragon', 'quagoa_lord', 'quagoa']]],
  stone: [[999, 'relic_golem', ['relic_golem', 'skeleton_warrior']]],
};

export const MISSIONS = {
  yuri: {
    name: 'Yuri Alpha', p: 'she', favor: 200, trust: 40,
    hour: 'She lets you help with the linen, which turns out to be an exact science. She corrects you four times and thanks you once, and means the once.',
    jobs: [
      { title: 'Cultists on the road', ask: '"There are cultists raising the dead within a day of the Tomb. It is careless, and it is unkind, and I dislike both." She straightens her glasses. "I have leave to deal with it. I would not mind a second pair of hands."',
        log: 'Yuri Alpha means to put a stop to the cultists raising the dead near the Tomb, and asked you to come.', at: ['grass_north', 'far_west'], foes: 'cult', n: 5,
        go: '"Then let us be prompt." She takes her gauntlets from their case and puts them on one finger at a time.',
        done: 'Yuri folds her gauntlets away. "Neatly done. They will rest properly now, all of them." A small, exact bow. "I would be glad to work with you again."',
        hurt: 'Yuri is already on her feet, holding her head on straight with both hands. "I beg your pardon. That was undignified." She will not look at you until it has settled. "Thank you for finishing it."' },
      { title: 'The trolls\' toll', ask: '"Trolls have been stopping carts, and taking people for the toll." She says it very evenly. "The Tomb has no interest in it. I have asked for the day off."',
        log: 'Yuri Alpha has asked for a day off, and means to spend it on the trolls who take people off the road.', at: ['mine_woods', 'south_mid'], foes: 'trolls', n: 5,
        go: '"This is not the Tomb\'s work. It is only mine." She looks at you a moment longer than usual. "Thank you for coming."',
        done: '"No more tolls," says Yuri. She looks down the empty road as if she would like to sweep it. "You need not mention to my sisters that I enjoyed that."',
        hurt: '"I am quite well," says Yuri, who is not. "The road is clear? Then it was worth the day."' },
    ],
  },
  cz: {
    name: 'CZ2128 Delta', p: 'she', favor: 200, trust: 40,
    hour: 'You sit side by side and say nothing for an hour. At the end of it she puts a small sticker on your sleeve, smooths it flat, and nods.',
    jobs: [
      { title: 'Not cute', ask: '"...wolves. Big ones." She thinks. "Not cute." She holds up her gun, and then one finger, and then two. "...two is better than one."',
        log: 'CZ wants the beasts prowling near the Tomb gone. She says they are not cute.', at: ['lake_shore', 'grass_south'], foes: 'beasts', n: 5,
        go: '"...stay behind me. Or in front. Not beside." She demonstrates why with the barrel.',
        done: 'CZ counts the beasts with her finger, and then puts a sticker on your other sleeve. "...a set," she says.',
        hurt: '"...dented," says CZ, and turns her arm over to look. "...you finished it. Good." A sticker, all the same.' },
      { title: 'Old machines', ask: '"...stone things. Walking. In the hills." Her one eye does not blink. "Somebody built them and left. That is rude."',
        log: 'Stone guardians somebody left behind are walking in the hills. CZ thinks that was rude of somebody, and means to switch them off.', at: ['south_west', 'foothills'], foes: 'stone', n: 4,
        go: '"...I will find the switch." She looks at your weapon. "...or that."',
        done: 'She closes the last one\'s eyes, or the holes where they would be. "...off duty," she says. Then, after some thought: "...you too. Rest."',
        hurt: '"...system check." A long pause. "...pass. Mostly." She pats the nearest stone. "...them too. Off duty."' },
    ],
  },
  solution: {
    name: 'Solution Epsilon', p: 'she', favor: 200, trust: 40,
    hour: 'She asks you about yourself for an hour, charmingly, and it is only afterwards that you notice how much you said and how little she did.',
    jobs: [
      { title: 'Uninvited guests', ask: '"Somebody has sent casters to look at our grassland." Solution smiles as if you had brought her cake. "I offered to see them off. Do say you will come: it is so dull, being the only one enjoying it."',
        log: 'Casters have come to spy on the Tomb. Solution Epsilon has offered to see them off, and wants company.', at: ['grass_north', 'grass_south'], foes: 'casters', n: 5,
        go: '"You may have first choice," she says generously. "I am not fussy."',
        done: 'Solution touches her lips with a handkerchief. "What a pleasant outing. You have lovely manners in a fight, did you know?"',
        hurt: 'Solution draws herself back together, quite literally. "How rude they were," she says. "And how kind of you to be ruder."' },
      { title: 'A tidy camp', ask: '"There is a camp of ogres and their friends in the hills, and nobody at all would miss them." She examines a perfect fingernail. "I have the afternoon. Have you?"',
        log: 'Solution Epsilon has the afternoon free and has found some ogres nobody would miss.', at: ['hideout_hill', 'mine_woods'], foes: 'trolls', n: 5,
        go: '"Do let one of them see me first," says Solution. "Their faces are the best part."',
        done: '"All gone," says Solution, looking about the camp with satisfaction. "I do like a place left tidy."',
        hurt: '"I am fine, thank you," says Solution, from several places at once. Then, from one: "You were the better guest today."' },
    ],
  },
  entoma: {
    name: 'Entoma Vasilissa Zeta', p: 'she', favor: 200, trust: 40,
    hour: 'She shows you her insects, one after another, and tells you each one\'s name. You are allowed to hold the small ones.',
    jobs: [
      { title: 'A picnic', ask: '"I\'m hungryyy," says Entoma, from behind the face that never moves. "There are trolls in the woods. Lots of them. They grow back!" She sways with pleasure at the thought. "Come toooo."',
        log: 'Entoma is hungry, and has heard that trolls grow back. She has asked you to come.', at: ['tob_edge', 'lake_shore'], foes: 'trolls', n: 5,
        go: '"You don\'t have to eat any," she says kindly.',
        done: 'You look at the view for a while. When you look back Entoma is folding a napkin. "That was niiice," she says. "You\'re niiice."',
        hurt: '"Owww," says Entoma, on her back, legs going. "They got me first. That\'s cheating." She rights herself. "You got them, though. Good."' },
      { title: 'Something in the ruins', ask: '"My little ones went out and didn\'t come baaack." She does not sound playful at all. "Dead things got them. I want to go and seeee the dead things."',
        log: 'Entoma\'s insects went out and did not come back: the dead got them. She wants to meet the dead.', at: ['katze_west', 'far_west'], foes: 'undead', n: 5,
        go: 'She says nothing the whole way there. Her sleeves rustle.',
        done: 'Entoma picks something very small out of the grass and puts it in her sleeve. "One came hooome," she says. She pats your hand, several times, with more hands than you were expecting.',
        hurt: '"Did we get them all?" says Entoma, muffled. "Allll of them?" You did. "Good," she says, and lies back down for a bit.' },
    ],
  },
  lupusregina: {
    name: 'Lupusregina Beta', p: 'she', favor: 200, trust: 40,
    hour: 'She walks you round the village the long way, telling you which roof creaks and who talks in their sleep. You laugh more than you meant to.',
    jobs: [
      { title: 'Wolf games', ask: '"There\'s a pack out there that thinks it owns the woods." Lupusregina\'s grin gets wider. "I do love it when they think that. Want to come and watch their faces?"',
        log: 'A pack in the woods thinks it owns them. Lupusregina wants to see its faces.', at: ['tob_edge', 'mine_woods'], foes: 'beasts', n: 5,
        go: '"Last one there has to tell Yuri where we\'ve been!" She is gone, and then waiting for you at the treeline, pretending she has been there for hours.',
        done: '"Aww, all done already?" She stretches, long and lazy. "You\'re fun, you know that? I don\'t say that to just anybody. I say it to lots of people. But not just anybody."',
        hurt: '"Ow, ow, ow. Okay. That one was good." She laughs at the sky, flat on her back. "Don\'t tell Yuri. Seriously. Don\'t tell Yuri."' },
      { title: 'Grave robbers', ask: '"So somebody\'s been digging up dead people near my village." For once Lupusregina is not smiling, and it is not an improvement. "My village. That I\'m looking after. So that\'s a pity for them."',
        log: 'Cultists have been digging up the dead near Carne, which Lupusregina is looking after. That is a pity for them.', at: ['grass_north', 'tob_edge'], foes: 'cult', n: 5,
        go: '"Quietly, now," she whispers. "No, I\'m joking. Loudly! Loudly\'s better!"',
        done: 'Lupusregina dusts off her hands and her smile comes back all at once, like a lamp. "There. Safe as houses. And nobody in the village ever has to know, right?" It is not entirely a question.',
        hurt: '"I had them right where I wanted them," says Lupusregina, from the ground. "You believe me. Say you believe me."' },
    ],
  },
  sebas: {
    name: 'Sebas Tian', p: 'he', favor: 200, trust: 40,
    hour: 'He pours the tea himself and asks after everyone you have ever mentioned to him, by name. The hour is gone before the pot is.',
    jobs: [
      { title: 'Someone in trouble', ask: '"Forgive me. This is not a matter of the Tomb\'s." Sebas folds his hands behind his back. "Travellers are being taken on the road by trolls. To save someone who is in trouble is only right. That was my maker\'s belief, and I find it is also mine."',
        log: 'Trolls are taking travellers off the road. Sebas believes in helping people who are in trouble, and asked for your help in it.', at: ['south_mid', 'mine_woods'], foes: 'trolls', n: 5,
        go: '"I shall try to leave some for you," says Sebas, quite seriously, and takes off his gloves.',
        done: 'Sebas puts his gloves back on, and there is not a mark on them. "Those travellers will never know your name," he says. "I shall. Thank you."',
        hurt: '"I am ashamed," says Sebas, rising, one hand pressed to his side. "No, please. You did what I set out to do. That is what matters."' },
      { title: 'The dead who walk', ask: '"There is a place on the plains where the dead gather, close to where people must pass." He considers how to put it. "I serve a master of the undead, and hold nothing against them. But these serve nobody, and will not listen."',
        log: 'The dead have gathered close to where people must pass. Sebas means to clear the way, and asked you to come with him.', at: ['katze_north', 'katze_west'], foes: 'undead', n: 5,
        go: '"After you," says Sebas, and holds the last gate on the road open for you.',
        done: '"The road is open." Sebas looks along it, and then at you, and there is something very like a smile above the white beard. "You did not hesitate. I noticed."',
        hurt: '"Please do not trouble yourself," says Sebas, getting up in good order. "I was careless. You were not. I shall remember it."' },
    ],
  },
  cocytus: {
    name: 'Cocytus', p: 'he', favor: 400, trust: 60,
    hour: 'He sets you to stand guard beside him, facing the snow. After most of an hour he clicks his mandibles once. "GOOD. YOU. DID. NOT. FIDGET."',
    jobs: [
      { title: 'Worthy enemies', ask: '"DRAGONS. OF. FROST. IN. THE. MOUNTAINS." Cocytus breathes out a long plume of white. "THEY. SAY. THE. COLD. IS. THEIRS. I. WOULD. HEAR. THEM. SAY. IT. TO. ME. YOU. WILL. WITNESS."',
        log: 'Something in the foothills claims the cold for its own. Cocytus would like to hear it said to his face, with you for a witness.', at: ['foothills'], foes: 'dragons', n: 5,
        go: '"DO. NOT. STAND. BEHIND. ME," says Cocytus. "IT. IS. WHERE. THE. TAIL. IS."',
        done: 'Cocytus plants his halberd in the ground among the fallen and stands over them a moment with his head bowed. "THEY. STOOD. TO. THE. END. SO. DID. YOU." Frost creeps out from his feet. "I. AM. GLAD. OF. TODAY."',
        hurt: '"I. FELL," says Cocytus, as if reporting it. "YOU. STOOD. THEN. THE. HONOUR. IS. YOURS." He takes his halberd up again, slowly. "I. WILL. TRAIN."' },
      { title: 'The army that will not rest', ask: '"THE. DEAD. ON. THE. PLAINS. STILL. DRILL. FOR. A. WAR. LONG. OVER." His mandibles work. "NOBODY. HAS. TOLD. THEM. IT. ENDED. A. SOLDIER. SHOULD. BE. TOLD."',
        log: 'The dead on the plains still drill for a war that is long over. Cocytus believes that somebody should tell them.', at: ['katze_north', 'katze_west'], foes: 'undead', n: 6,
        go: '"WE. WILL. TELL. THEM," says Cocytus, and draws.',
        done: '"DISMISSED," Cocytus says to the empty field. He salutes it. After a moment he turns and salutes you.',
        hurt: '"THE. MESSAGE. WAS. DELIVERED?" says Cocytus, on one knee. It was. "GOOD. THEN. I. AM. ONLY. LATE."' },
    ],
  },
  aura: {
    name: 'Aura Bella Fiora', p: 'she', favor: 400, trust: 60,
    hour: 'She puts you on the back of something enormous and laughs until she has to sit down. By the end of the hour you are staying on.',
    jobs: [
      { title: 'Bad manners', ask: '"There\'s a big one out in the forest that won\'t come when it\'s called." Aura spins her whip handle on one finger. "And it\'s been eating the small ones, which is just bad manners. Come on, I need somebody to stand where it can see them!"',
        log: 'A beast in the forest has bad manners, says Aura, and she means to teach it better. She needs somebody to stand where it can see them.', at: ['tob_deep', 'tob_edge'], foes: 'beasts', n: 6,
        go: '"You\'re the bait," says Aura cheerfully. "I\'m kidding! ...Mostly."',
        done: '"See? Easy!" Aura jumps down from a branch you never saw her climb. "You held still really well. Most people run. Then it\'s a whole thing."',
        hurt: '"I\'m fine! I\'m FINE." Aura scrubs at her face with her sleeve. "Don\'t tell Shalltear. If you tell Shalltear I\'ll know."' },
      { title: 'My forest', ask: '"Trolls have moved in right where I want to build." She unrolls a map that is mostly drawings of animals. "I asked nicely. Well, I asked. Want to help me ask again?"',
        log: 'Trolls have settled exactly where Aura wants to build. She has asked them once already.', at: ['tob_deep', 'lake_shore'], foes: 'trolls', n: 6,
        go: '"This is the asking again part," says Aura, and uncoils her whip.',
        done: 'Aura paces out the clearing, counting under her breath, and drives a stick into the middle. "Front door goes here," she says. "You can visit. I\'ll tell the beasts you\'re not food."',
        hurt: '"That wasn\'t supposed to happen," says Aura crossly, picking leaves out of her hair. "But they\'re gone, right? Then it counts. It counts!"' },
    ],
  },
  mare: {
    name: 'Mare Bello Fiore', p: 'he', favor: 400, trust: 60,
    hour: 'He reads, and after a while he reads a little of it out loud, very quietly, and looks up to see whether you minded.',
    jobs: [
      { title: 'Poor soil', ask: '"U-um. The ground is sick, out there. Where the dead have been walking on it." Mare holds his staff with both hands. "I could mend it. B-but they would have to stop walking on it first. Would you... would you help me ask them to stop?"',
        log: 'The ground is sick where the dead walk on it. Mare can mend it, once they stop. He asked, very politely, for your help in stopping them.', at: ['katze_west', 'far_west'], foes: 'undead', n: 6,
        go: '"I\'ll t-try not to drop you in anything," says Mare. He means the ground, when it opens.',
        done: 'Mare kneels and puts his hand flat on the earth. Where he takes it away there is one green blade of grass. "It w-will be all right now," he says. "Thank you. You were very, um. You were brave."',
        hurt: '"I\'m sorry, I\'m sorry," says Mare, sitting up. Then he sees that it is over, and that the ground is clear. "Oh," he says. "You d-did it all by yourself."' },
      { title: 'Loud neighbours', ask: '"There are d-demons. Little ones, and some not so little. Somebody called them and then d-didn\'t send them back." He looks at his shoes. "They\'re trampling everything. S-sister said I could go if somebody came with me."',
        log: 'Somebody called up demons and never sent them back. They are trampling everything, and Mare may go and see to it if somebody comes with him.', at: ['south_west', 'grass_south'], foes: 'demons', n: 6,
        go: '"I can do the big ones," says Mare. "If you d-don\'t mind doing the ones that shout."',
        done: '"It\'s quiet," says Mare, and listens to it, and smiles properly for the first time since you set out. "C-can we stay for a minute?"',
        hurt: '"Is it quiet?" asks Mare, with his eyes shut. It is. "G-good," he says, and keeps them shut a little longer.' },
    ],
  },
  shalltear: {
    name: 'Shalltear Bloodfallen', p: 'she', favor: 400, trust: 60,
    hour: 'You are given a chair, a cup of something you do not drink, and an hour of what is wrong with Albedo. You agree in the right places.',
    jobs: [
      { title: 'A stroll by night', ask: '"I am bored," Shalltear announces, "and there are casters in the grass who think that we cannot see them." The parasol goes round once on her shoulder. "You may escort me. It is an honour, de arinsu. You should look more honoured."',
        log: 'Shalltear is bored, and there are casters hiding in the grass. You have been given the honour of escorting her.', at: ['grass_north', 'grass_south'], foes: 'casters', n: 6,
        go: '"Do keep up," says Shalltear, and offers you her hand to be helped over a puddle that she could have crossed in no time at all.',
        done: 'Shalltear shakes out her skirts and finds not a drop on them. "Adequate," she says. Then, not looking at you: "More than adequate. You may tell people I said so. Not Albedo. Well. Albedo first."',
        hurt: '"I tripped," says Shalltear, in a voice that dares you to say anything else. "On the skirt. You saw nothing." A pause. "...You did do rather well."' },
      { title: 'Something with blood in it', ask: '"The master asked for a frost dragon\'s hide, and I said at once that I would see to it." She lowers her voice. "I said it before Albedo could. So it must be done quickly, and it must be done beautifully. Come along."',
        log: 'Shalltear promised the master a frost dragon\'s hide before Albedo could. It must be done quickly, and beautifully.', at: ['foothills'], foes: 'dragons', n: 5,
        go: '"If you see a large one, it is mine," says Shalltear. "If you see a small one, it is also mine. You may have what is left."',
        done: 'She walks round the largest of them twice. "He will be pleased," she says, quite softly, and for a moment she is only happy. Then the parasol goes up. "Naturally he will be pleased. I did it."',
        hurt: '"Is the hide marked?" is the first thing Shalltear says. It is not. She lets herself lie back down. "Then nothing went wrong," she says, "and we shall both remember it that way."' },
    ],
  },
  demiurge: {
    name: 'Demiurge', p: 'he', favor: 400, trust: 60,
    hour: 'He explains a problem to you as if you might solve it. You do not, but one of your questions makes him stop, and take the pen up again, and thank you.',
    jobs: [
      { title: 'An untidy summoning', ask: '"Someone has called up demons in the south-west, and lost hold of them." Demiurge takes his spectacles off and polishes them. "They are nothing of mine. That is rather the point: I do not care to have my name on another person\'s bad work. Would you accompany me?"',
        log: 'Somebody has called up demons and lost hold of them. They are not Demiurge\'s, and he does not care to have people think they are.', at: ['south_west', 'far_west'], foes: 'demons', n: 6,
        go: '"Do feel free to improvise," says Demiurge. "I have allowed for it."',
        done: 'Demiurge writes one line in a small book and closes it. "Four minutes sooner than I had put down," he says. "I do so enjoy being wrong in that direction."',
        hurt: '"Now that," says Demiurge, rising and dusting off his suit, "I had down as the ninth likeliest outcome. You were the reason it was not the tenth."' },
      { title: 'A test of a theory', ask: '"There are stone guardians in the hills which have outlived whoever built them. I should like to know what they do when they are attacked by two sensible people at once." A pleasant smile. "I shall take notes. You shall take the left."',
        log: 'Demiurge wishes to know what a certain sort of stone guardian does when two sensible people attack it at once.', at: ['south_west', 'foothills'], foes: 'stone', n: 5,
        go: '"On the count of three," says Demiurge. "I find that they are listening for it."',
        done: '"Fascinating. They protect one another. Nobody has told them to in centuries, and they still do." Demiurge looks at the last of them for a while before he puts his notes away. "I believe I approve of them. Well. Shall we?"',
        hurt: '"Make a note, would you?" says Demiurge, from the ground, with perfect composure. "\'They also hit rather hard.\'"' },
    ],
  },
  pandora: {
    name: 'Pandora\'s Actor', p: 'he', favor: 400, trust: 60,
    hour: 'He performs. There is a hat involved, and later a second hat. You applaud, and he keeps the Treasury\'s ledger open on that page for the rest of the day.',
    jobs: [
      { title: 'A hero\'s entrance', ask: '"At last! An adventure! Out of doors!" Pandora\'s Actor flings out an arm and holds it there. "Stone sentinels, older than memory! What do they guard? Nothing! They have FORGOTTEN! Is that not magnificent? Is that not SAD? We must go at once!"',
        log: 'Stone sentinels in the hills have forgotten what they were guarding. Pandora\'s Actor finds this magnificent, and sad, and wants to go at once.', at: ['foothills', 'hideout_hill'], foes: 'stone', n: 5,
        go: '"I shall enter from the left," he says, "and you from the right! No. No! You from the left. It suits you."',
        done: 'He sweeps off his cap to the fallen stones, and then to you. "What a SCENE!" Then, more quietly, winding a small gold gear between his fingers: "I do not get out as often as I might. Thank you."',
        hurt: '"And so he FELL," declares Pandora\'s Actor, not getting up, "but his companion fought ON!" One dark eye-hole turns to you. "You did fight on? Splendid. Then it is a happy ending."' },
      { title: 'Missing from the ledger', ask: '"One item!" He holds up a gloved finger, and it trembles. "One item is entered in my ledger and is not upon its shelf. The dead of the plains have it. I have not slept. I do not sleep! But I have not slept ESPECIALLY."',
        log: 'One item is in the Treasury\'s ledger and not on its shelf. The dead of the plains have it, and Pandora\'s Actor cannot bear it.', at: ['katze_west', 'katze_north'], foes: 'undead', n: 6,
        go: '"For the ledger!" cries Pandora\'s Actor, and salutes, and trips very slightly on his coat.',
        done: 'It is a bent copper spoon. He holds it up to the light in both hands. "Item four hundred thousand, two hundred and six," he breathes, and clicks his heels at you so hard that it echoes. "The set is COMPLETE."',
        hurt: '"The spoon," he whispers. "Tell me that you have the spoon." You do. "Then I regret nothing," says Pandora\'s Actor, and lets his head fall back with great feeling.' },
    ],
  },
  albedo: {
    name: 'Albedo', p: 'she', favor: 600, trust: 80,
    hour: 'She lets you carry the reports. For an hour you walk one pace behind her while she sets the Tomb to rights, and at the end she tells you that you kept step.',
    jobs: [
      { title: 'With her own hands', ask: '"There is a filth of dead things at the edge of my master\'s lands, and I find that I do not wish to send somebody." Albedo\'s smile is perfect. Her knuckles are white. "I wish to go myself. You may carry my helmet."',
        log: 'There are dead things at the edge of the master\'s lands, and Albedo does not wish to send somebody. She wishes to go herself.', at: ['far_west', 'katze_west'], foes: 'undead', n: 6,
        go: 'The black armour closes over her, plate by plate, until there is nothing of the lady left to see. "Try," says the helmet, "to leave me the large ones."',
        done: 'Albedo lifts the helmet off and shakes out her hair, and is a lady again. "I feel so much better," she says. "You were useful. I do not find that many people are." She considers. "I shall not tell him I enjoyed it. I shall tell him that you were useful."',
        hurt: '"Nobody saw that," says Albedo, on one knee, very softly. She looks at the field, and at you standing in it. "You did. And you finished it for me." She puts out a hand to be helped up, and that seems to surprise you both.' },
      { title: 'His name in their mouths', ask: '"There are casters who have come to say certain things about my master, in the open air, where people might hear." She folds one hand over the other. "I should like to listen to them say it. Once."',
        log: 'Casters from the south are saying certain things about Albedo\'s master. She would like to hear them say it, once.', at: ['grass_south', 'south_mid'], foes: 'casters', n: 6,
        go: '"You may have the ones who apologise," says Albedo.',
        done: '"Not one of them could say it to my face," says Albedo, almost sadly. She wipes her axe on the grass until there is nothing left on it, and goes on a little longer. "Come. He will want his evening reports."',
        hurt: '"Did any of them say it again?" asks Albedo, before she has even got up. None of them did. "Good," she says. "Then I may be a little hurt."' },
    ],
  },
};

// Work of the same kind with somebody who is not of the Tomb (the owner's rule: a chief does not leave his tribe to
// follow you, but he will go looking for a fight with you). No favour of anyone's is asked, only his trust in you, and
// that is won by fighting him (game/game.js zenberuDuel: BOUT). He goes home on foot. ask0: how you put it to him;
// free: the story's own days that need him at the lake: [its event, the day of it].
export const BOUT = { win: 15, loss: 8 }; // trust, for one bout a day, whoever wins it
export const FRIENDS = {
  zenberu: {
    name: 'Zenberu Gugu', p: 'he', trust: 60, place: 'dragontusk', home: 'the Dragon Tusk', rep: 'lizardmen', free: [['zaryusu_duel', 31], ['lizard_first', 33], ['lizard_second', 36]],
    ask0: '"Is there a bigger fight out there, for the two of us?"',
    jobs: [
      { title: 'Trolls at the fish traps', ask: '"Trolls!" Zenberu says it the way other people say dinner. "Big ones, out in the woods. They break our traps and eat whoever comes to mend them. My warriors want to go twenty at a time. Twenty!" He holds up his great right arm, looks at it, and then points it at you. "I say two."',
        log: 'Trolls are breaking the Dragon Tusk\'s fish traps and eating whoever comes to mend them. Their chief, Zenberu Gugu, says two of you will do.', at: ['lake_shore', 'tob_deep'], foes: 'trolls', n: 5,
        go: '"Ha! Come on, before somebody else has them!" He is already walking. The Dragon Tusk wave him off as if he were going for a swim.',
        done: 'Zenberu sits down on the biggest of them and looks round at the others with enormous satisfaction. "Good trolls! Good fight!" He thumps you on the back, which hurts more than the trolls did. "You would make a good Dragon Tusk."',
        hurt: 'Zenberu is flat on his back, and laughing. "Did you see? Did you see how it hit me?" Two of his warriors have come to carry him home, and he is already telling them about it. "Next time I finish it!"' },
      { title: 'Something with teeth', ask: '"My hunters came back early. No meat, and running." He leans in, delighted. "Something in the trees, they said. Something with teeth. Ha! Everything has teeth!" He shows you his. "I want to see whose are better."',
        log: 'Something with teeth chased the Dragon Tusk\'s hunters out of the forest. Zenberu Gugu wants to see whose teeth are better, and asked you along.', at: ['tob_edge', 'lake_shore'], foes: 'beasts', n: 5,
        go: 'He sniffs the wind, sneezes, and picks a direction. "That way! Probably!"',
        done: '"Mine are better," Zenberu decides, when he has looked in all their mouths. He pulls out one long tooth and puts it in your hand. "For you. So you can say you were there."',
        hurt: '"Theirs were not bad!" Zenberu admits, from the ground, holding his side. His warriors heave him up between them. "Do not tell anyone. No, tell everyone! It was a good fight!"' },
      { title: 'Diggers from the mountain', ask: '"There are things coming down off the mountain. Furry. They dig." Zenberu frowns, which does not suit him. "They take food out of the villages\' stores at night and go back into their holes. You cannot fight a hole." The grin comes back. "But I know which way they walk home."',
        log: 'Raiders from under the Azerlisia Mountains are robbing the lake villages\' stores at night. Zenberu Gugu knows which way they walk home.', at: ['foothills', 'mine_woods'], foes: 'dragons', n: 5,
        go: '"We get there first, and we wait. Quietly!" he says, at the top of his voice.',
        done: '"No more holes!" Zenberu shoulders a sack of dried fish as big as you are. "The old ones and the hatchlings eat first. That is why there is a chief." Then he laughs, as if he had said something embarrassing. "And because I hit the hardest!"',
        hurt: 'Zenberu has gone down across the sack of fish, and it takes three of his warriors to lift them both. "I was guarding it!" he tells them. He looks back at you over somebody\'s shoulder. "Good fight! Good fight!"' },
    ],
  },
};
