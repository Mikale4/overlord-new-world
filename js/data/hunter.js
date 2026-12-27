// Hellsing the Revenant out in the world (#429; this game's own invention, like everything about him): the cases he
// takes when nobody is with him (CASES), who he runs into and what comes of it (MEETS), the work he shares with you
// (CHAPTERS: "The Tally"; JOBS), and what he says about all of it. How it runs: sim/hellsing.js; what he says to your
// face: game/hunter.js and data/convos_hunter.js. His classes, arts and gear: data/hellsing.js.
import { HELL } from './hellsing.js';

export const HS_ID = 'hellsing';
export const HS_NAME = 'Hellsing the Revenant';
const PLAINS = 'plains_day', HILLS = 'hills', EDGE = 'forest_edge', DEEP = 'forest_deep', MTN = 'mountains', KATZE = 'katze', MARSH = 'marsh';

// ------------------------------------------------------------------------------------------------ his own cases
// from: the settlement he hears of it in (rpg/coach.js STOPS); at: the ground it takes him to (sim/hunting.js pickSite),
// or lid: a place of the borderlands' own (sim/quests.js LOCATIONS), or abroad: a foreign city; foe: [what, level];
// arm: what he takes in hand for it; when(F): only then (F: sim/hellsing.js caseCtx).
export const KIND_NAME = { missing: 'a disappearance', contract: 'a contract', ruin: 'a ruin nobody comes back from', quarry: 'something that should not be walking' };
export const CASES = [
  { k: 'barred_door', kind: 'missing', from: 'hollin', at: [PLAINS], foe: ['a nest of ghouls', 46], arm: 'betsy',
    on: 'A man and his wife outside Hollin. The door was barred from the inside, and nobody in the house.',
    won: 'Ghouls, under the floor. I got there two days late. I buried what there was.',
    rumor: 'a man in a black hat walked into Hollin with a sack over his shoulder, asked for a bucket of water and a spade, and was gone before anyone had thought to thank him.' },
  { k: 'mill_race', kind: 'missing', from: 'carne', at: [EDGE], foe: ['a barghest', 58], arm: 'mercy_and_judgment',
    on: 'Children say something calls them down to the water at night, in their mother\'s voice. Two went.',
    won: 'One of the two walked home. Ask me about the other when I\'ve had a drink.',
    rumor: 'a child who had been missing three days was found asleep on her own doorstep, wrapped in a long black coat. Somebody came back for the coat in the morning.' },
  { k: 'ferry_lights', kind: 'missing', from: 'waystation', at: [MARSH, PLAINS], foe: ['three wraiths', 62], arm: 'absolution',
    on: 'Four carters in a month, off the same stretch of road. The mules come in by themselves.',
    won: 'Lights in the fog. You follow them, and then you\'re one of them. I put them all out.',
    rumor: 'the lights on the marsh road have stopped. A carter saw a man sitting on a milestone out there at dawn, cleaning a silver sword.' },
  { k: 'lodgers', kind: 'missing', from: 'erantel', at: [PLAINS], foe: ['a vampire and its thralls', 74], arm: 'betsy',
    on: 'Three lodging houses in E-Rantel, and in each of them one room that was paid for and never slept in.',
    won: 'It had been at it for eleven years, a lodger at a time, and it kept accounts. Neat hand.',
    rumor: 'a landlady in E-Rantel found her cellar door off its hinges, a heap of ash on the floor, and a silver coin on top of it for the door.' },
  { k: 'temple_paper', kind: 'contract', from: 'erantel', at: [KATZE], foe: ['a bone vulture and its riders', 60], arm: 'betsy',
    on: 'The temple wants something off the edge of the Katze Plains. It wants it cheap.',
    won: 'The temple paid in full. The priest counted it twice, in case I was the sort who argues.',
    rumor: 'the temple of E-Rantel paid a man in a black hat for a night\'s work on the Katze Plains, and the priest washed his hands after shaking his.' },
  { k: 'wedding', kind: 'contract', from: 'hollin', at: [HILLS], foe: ['a wight', 66], arm: 'absolution',
    on: 'A dead man\'s been turning up at his widow\'s wedding, and there hasn\'t been a wedding yet.',
    won: 'He only wanted to know if she was all right. I told him she was. He went down by himself.',
    rumor: 'there was a wedding at Hollin with an empty chair at it, and a stranger in a black hat stood outside the whole time with his back to the door.' },
  { k: 'ogre_priest', kind: 'contract', from: 'carne', at: [DEEP], foe: ['an ogre shaman', 55], arm: 'betsy',
    on: 'Something in the forest is teaching ogres to dig up graves. Ogres don\'t come up with that alone.',
    won: 'It had a school. Had.',
    rumor: 'woodcutters found a clearing in the deep forest with a great many ogres in it, all facing the same way, all shot once.' },
  { k: 'miners_bell', kind: 'contract', from: 'foothills', at: [MTN], foe: ['a mountain troll, dead three weeks', 70], arm: 'absolution',
    on: 'The miners killed a troll three weeks ago. It still comes by for its supper.',
    won: 'It takes a while, if you do it properly. I did it properly.',
    rumor: 'the miners in the foothills burned a troll in nine separate fires. A man in a black hat stood by with a sword till the last one was cold.' },
  { k: 'crypt', kind: 'ruin', from: 'waystation', lid: 'crypt', foe: ['the Elder Lich of the Sunken Crypt', 68], arm: 'absolution',
    on: 'The Sunken Crypt. Everybody knows what\'s down there, and everybody walks round it.',
    won: 'I went down and asked it to leave. It said no. That\'s the whole story.',
    rumor: 'the Sunken Crypt is quiet. Somebody went down with a lantern and came up without one, and there is not a bone standing in the place.' },
  { k: 'barrow_choir', kind: 'ruin', from: 'waystation', at: [KATZE], foe: ['a choir of banshees', 76], arm: 'chains_of_penance',
    on: 'A barrow that sings. The shepherds like it. That\'s what worries me.',
    won: 'They\'d been singing the same verse for two hundred years. I knew the rest of it, so I finished it for them.',
    rumor: 'the singing barrow has stopped singing. A shepherd swears he heard a man\'s voice in it on the last night, very bad, and very patient.' },
  { k: 'drowned_chapel', kind: 'ruin', from: 'greenclaw', at: [MARSH, EDGE], foe: ['a drowned thing with a crown on', 72], arm: 'chains_of_penance',
    on: 'The lizardmen lose nets on a chapel roof under the lake\'s edge. Lately the nets come up mended.',
    won: 'She thought she was still abbess. I let her finish the service first.',
    rumor: 'the lizardmen have stopped fishing by the drowned chapel, out of respect, they say. They won\'t say for whom.' },
  { k: 'old_fort', kind: 'ruin', from: 'foothills', at: [HILLS, MTN], foe: ['a garrison that never stood down', 64], arm: 'betsy',
    on: 'A fort in the hills nobody\'s manned since anybody\'s grandfather. The watch fires get lit anyway.',
    won: 'I gave them the order to stand down. You need the right hat for it.',
    rumor: 'the watch fires in the old hill fort have gone out. Somebody has buried forty men in a row behind it and put a helmet on each.' },
  { k: 'red_lady', kind: 'quarry', from: 'erantel', at: [HILLS, PLAINS], foe: ['an old vampire', 84], arm: 'betsy',
    on: 'She\'s older than the Kingdom, and she\'s been polite about it so far. She stopped being polite on Tuesday.',
    won: 'She asked me if I ever got thirsty. I said every day. She didn\'t like that. It\'s the "every day" they don\'t like.',
    rumor: 'there was gunfire in the hills all night, and a red moon, and in the morning a man in a black hat asking the way to a laundry.' },
  { k: 'grey_rider', kind: 'quarry', from: 'waystation', at: [KATZE], foe: ['a death knight nobody made', 78], arm: 'chains_of_penance',
    on: 'A death knight on the Plains, and nobody holding its leash. Somebody dropped it.',
    won: 'You chain the shield arm first. Then you\'ve got all day.',
    rumor: 'they found a tower shield as big as a door out on the Katze Plains, with a hole through the middle of it you could put your head in.' },
  { k: 'collector', kind: 'quarry', from: 'hollin', at: [EDGE, DEEP], foe: ['a skin-taker', 80], arm: 'mercy_and_judgment',
    on: 'It wears whoever it had last. It bought me a drink in Hollin, as the miller.',
    won: 'I shot the miller. It was a bad half-minute till he stopped being the miller.',
    rumor: 'the miller at Hollin was shot dead in the street by a stranger, and an hour later the miller walked into the inn and asked what the noise was.' },
  { k: 'cemetery_dregs', kind: 'quarry', from: 'erantel', at: [PLAINS], foe: ['what Zurrernorn left walking', 58], arm: 'betsy', when: (F) => F.out('dance_of_death') != null && F.day <= 12,
    on: 'They cleaned up the cemetery the way you clean a room when guests are at the door. I\'m doing under the bed.',
    won: 'Fourteen. The watch had it down as none.',
    rumor: 'the watch says every one of the cemetery\'s dead was put down that night. A man in a black hat handed in fourteen more heads and did not say a word.' },
  { k: 'katze_harvest', kind: 'quarry', from: 'erantel', at: [KATZE], foe: ['the dead of the Plains', 86], arm: 'betsy', when: (F) => F.out('massacre') != null,
    on: 'You can\'t leave that many in the ground in that place. They don\'t stay in it.',
    won: 'I stopped counting at three hundred. I\'ll go back tomorrow. I\'ll be going back for years.',
    rumor: 'somebody goes out on the Katze Plains every night with a gun and a lantern, laying the levy\'s dead down again. He knows a prayer for it. He says it badly.' },
  { k: 'refugee_road', kind: 'missing', from: 'waystation', at: [PLAINS], foe: ['slavers with a hungry thing in a cage', 82], arm: 'mercy_and_judgment', when: (F) => F.out('kingdom_falls') != null,
    on: 'People are walking out of the Kingdom with nothing, and some of them never get to the next milestone.',
    won: 'I let the thing out of the cage first. It had a longer account with them than I did.',
    rumor: 'the slavers who worked the refugee road have not been seen since a man in a black hat bought a place at their fire.' },
  { k: 'dry_men', kind: 'missing', from: 'hideout', at: [HILLS], foe: ['whatever emptied the Hillside Cave', 92], arm: 'betsy', first: true, when: (F) => F.out('hideout_massacre') === 'story' && F.day <= 14,
    on: 'A cave full of bandits in the eastern hills, and not a drop left in any of them. I can smell it from the road.',
    won: 'It had gone. There was only a comb, on a rock. A very expensive comb.',
    rumor: 'somebody buried the bandits of the Hillside Cave, every one, in separate graves. They were not men anybody would have expected it for.' },
  // abroad: gone for days, and to be met in that city's square while he is there
  { k: 'cap_women', kind: 'missing', abroad: 'capital', foe: ['a house with no windows', 72], arm: 'mercy_and_judgment', when: (F) => F.day >= 10 && F.day < 57,
    on: 'Girls who come to Re-Estize for work and never write home. Somebody\'s keeping them somewhere.',
    won: 'I found a door. Somebody else was already walking out of it with a girl in his arms. I held it for him.',
    rumor: 'in the royal capital, a man in a black hat has been asking after girls from the villages, by name, out of a little book.' },
  { k: 'cap_embers', kind: 'quarry', abroad: 'capital', foe: ['demons left behind by the night of the fire', 80], arm: 'betsy', when: (F) => F.out('capital_riot') != null && F.day < 150,
    on: 'The great demon left Re-Estize. Nobody\'s asked whether all the small ones went with him.',
    won: 'They hadn\'t. They have now.',
    rumor: 'the burned quarter of Re-Estize has a night watchman nobody hired. He has a black hat, and the looters have stopped coming.' },
  { k: 'arw_stage', kind: 'contract', abroad: 'arwintar', foe: ['a duellist who drinks', 76], arm: 'absolution', when: (F) => F.day < 230,
    on: 'Somebody in Arwintar has won nineteen duels and gained nineteen years. Backwards.',
    won: 'Twentieth duel. He was very fast. I was only very annoying.',
    rumor: 'the best duellist in Arwintar lost to a stranger who got up three times after he should have stayed down.' },
  { k: 'elm_tide', kind: 'missing', abroad: 'holy', foe: ['something under the quay', 74], arm: 'chains_of_penance', when: (F) => F.day >= 5 && F.day < 190,
    on: 'Sailors at Elmsport, taken off moored boats. The paladins say it\'s drink.',
    won: 'It wasn\'t drink. The paladins said thank you, and then they asked to see my teeth.',
    rumor: 'whatever was taking the sailors at Elmsport is nailed to the harbour gate with a silver chain round it. The paladins are arguing about whether it counts as a relic.' },
  { k: 'feo_deep', kind: 'ruin', abroad: 'dwarves', foe: ['a smith who did not notice dying', 70], arm: 'betsy', when: (F) => F.day >= 5,
    on: 'The dwarves have a sealed gallery with hammering in it. They\'d like the hammering to stop. They\'d also like the hammer.',
    won: 'He wanted to finish a hinge. It was a good hinge. I sat with him till it was done.',
    rumor: 'the dwarves have opened a gallery that was sealed for ninety years. There is a new hinge on the door, and nobody will say who made it.' },
];
export const CASE = Object.fromEntries(CASES.map((c) => [c.k, c]));
// When a case kills him: what is said of it. He is gone a day or two, and then he is not.
export const DIED = [
  'they buried a man in a black hat outside {where}. In the morning the grave was open, and the spade had been cleaned and put back.',
  'a carter found the man in the black hat dead by the road near {where}, and rode for help. When he came back there was only the hat, and then that was gone too.',
  'the man in the black hat was killed near {where}. Four people saw it. Two of them saw him at breakfast the day after next.',
];
export const LOST_SAY = ['It got me. {foe}. I\'ll have it next time, now I know where it keeps its teeth.', '{foe}. I came second. It\'s all right. I\'ve come second to better.'];

// ------------------------------------------------------------------------------------------------ who he runs into
// Each happens at most once, when he is really there (where: the place he is in) and things stand so that it could
// (when); how(F) is which way it went, by who they are, what has happened, what he has seen and how he stands with
// you. say: what he tells you of it; rumor: what the world says. Nothing here changes the story's own events.
// F: { S, n, day, night, place, near(id), out(event), flag(key), alive(id), fame, lvl, karma, trust }
export const MEETS = [
  { id: 'momon', name: 'Momon', where: 'erantel', when: (F) => F.day >= 3 && F.night && !F.flag('erantel.sorcerer') && F.alive('momon') && !F.gone('momon'),
    how: (F) => (F.out('momon_ends') === 'story' ? 'saved' : 'stood'),
    say: {
      saved: '"The hero in the black armour." He takes his time. "I stood across the street from him the night after the cemetery. There\'s no breath in that helmet. There\'s no heartbeat in that chest. And there\'s a city full of people asleep behind him who\'d be walking about with their eyes open if he\'d stayed in bed." He turns his glass round. "I put the gun away. I\'ll be keeping an eye on him. I think he\'s keeping one on me."',
      stood: '"There\'s an adventurer in black plate in E-Rantel, and nothing in the plate is breathing. He looked at me. I looked at him. We both had somewhere else to be." A shrug. "He hasn\'t done anything. When he does something, I\'ll have an opinion."',
    } },
  { id: 'ainz', name: 'the Sorcerer King', where: 'erantel', when: (F) => F.flag('erantel.sorcerer') && F.day >= 171,
    how: (F) => (F.out('kingdom_falls') === 'story' ? 'sworn' : F.fame >= 60 ? 'offer' : 'streets'),
    say: {
      streets: '"I went to look at a dead man\'s kingdom. I wanted to hate it." He sounds annoyed. "Children playing round a death knight\'s feet. Bread at last year\'s price. Nobody locks a door, because who\'d dare. I\'ve known living kings I\'d shoot first." Then, lower: "I also know what he did on the Plains. I\'m carrying both. It\'s heavy."',
      offer: '"He sent for me. Very civil. He wanted to know what I am. Wanted a bottle of my blood, for his collection, and offered me a price you could buy Hollin with." The corner of his mouth moves. "I said it isn\'t for sale. He said, very politely, that he understood. I walked out of that room backwards, and I don\'t do that. If that one ever decides you\'re in the way, don\'t be brave. Be elsewhere."',
      sworn: '"I used to say I judge them one at a time. That one I\'ve judged." There is no heat in it at all. "Millions. I can\'t kill him. I\'ve worked it out nine ways. So I walk the roads out of what he did, and I get people off them, and I wait. I\'m very good at waiting. I\'ve had more practice than he has."',
    },
    rumor: { offer: 'the Sorcerer King received a hunter in a black hat, alone, for an hour. Nobody knows what was said. The guards say the hunter was the one who left first.' } },
  { id: 'shalltear', name: 'the vampire in the woods', where: 'hideout', when: (F) => F.out('hideout_massacre') === 'story' && F.day >= 11 && F.day <= 14,
    how: (F) => (F.day >= 13 && F.out('world_item') === 'story' ? 'doll' : F.lvl >= 90 ? 'dawn' : 'killed'),
    say: {
      killed: '"I found a cave full of dry men, and I followed the smell." He touches his collarbone. "A girl in a ball gown, with a parasol. I got one shot off. She caught it. In her fingers. Then she took my heart out to look at it, and she said it was a \'curious little mongrel thing\', and she put it down and lost interest." He buttons his collar again. "That\'s the only reason you\'re talking to me. She lost interest."',
      dawn: '"I found the one who did it. We went at it till the sky turned. I\'ve never been so outclassed by anyone who was so bored." He flexes his hand. "She left at first light, laughing. I didn\'t win that. I was still there at the end of it. With her, that\'s a kind of winning."',
      doll: '"There was a girl standing in a clearing. Red armour. Not moving. Not blinking. Like a doll somebody\'d put down and forgotten." He is quiet for a while. "I had the shot. I had it for an hour. And she was the worst thing I\'ve ever stood near, and somebody had reached into her head and turned her off, and I couldn\'t do it. I still don\'t know if that was mercy, or if I was just afraid she\'d wake up."',
    },
    dies: ['killed'],
    rumor: { dawn: 'there was a light in the woods by the Hillside Cave all one night, red and silver, and the trees there are down in a ring a hundred paces wide.' } },
  { id: 'evileye', name: 'Evileye', where: 'capital', when: (F) => F.alive('evileye') && F.day >= 8 && F.day < 252,
    how: (F) => (F.out('capital_riot') != null ? 'roof' : F.fame >= 40 ? 'truce' : 'drawn'),
    say: {
      drawn: '"A very small vampire in a mask. We knew each other for what we were at forty paces, and we both had something pointed at the other by thirty." A pause. "Then that swordswoman of theirs stepped into the middle and asked us if we\'d finished. We had. She\'s got a voice like a school bell."',
      truce: '"She\'d heard of me. She said I was shorter in the stories. I said the same." Something almost like a smile. "She\'s older than I am, and she spends it on people. I told her that if she ever slips, I\'ll come. She said that was the kindest thing anyone had offered her in a century. I think she meant it."',
      roof: '"We were both on the roofs over the burned quarter. Same reason: whatever was left. She had the north side, I took the south. About four in the morning she came and sat down. We didn\'t say anything. It\'s restful, sitting next to somebody you don\'t have to breathe for."',
    } },
  { id: 'sebas', name: 'the old butler', where: 'capital', when: (F) => F.day >= 12 && F.day < 57 && F.alive('sebas'),
    how: (F) => (F.day >= 40 ? 'door' : 'alley'),
    say: {
      alley: '"There\'s an old gentleman in Re-Estize who walks about in the evenings, in a butler\'s coat, being kind to people. He\'s about the most dangerous thing in that city." He says it with real respect. "Four men tried to rob a flower girl. He asked them to stop. They did. I don\'t think they\'ll ever hold a spoon again. He bowed to me on his way past. I bowed back. You do."',
      door: '"I\'d found the house where they kept the girls. I had my hand on the door, and it opened from the inside, and there was an old butler with a girl in his arms who weighed about as much as his coat." His jaw works. "He looked at me. He smells like thunder; he\'s no more a man than I am. And he was being so careful with her. I held the door. I don\'t need to know who he works for. I know what he did."',
    } },
  { id: 'lupusregina', name: 'the maid in Carne', where: 'carne', when: (F) => F.out('bareare_move') === 'story' && F.alive('lupusregina') && F.alive('enri'),
    how: (F) => (F.night ? 'roof' : 'bucket'),
    say: {
      bucket: '"There\'s a red-headed maid in Carne with a smile like a drawn knife. She smells of wet dog and other people\'s blood. She carried two buckets for an old woman while I was looking at her, to see what I\'d do." He considers it. "I didn\'t do anything. As long as it\'s buckets."',
      roof: '"Your red-headed maid was sitting on the longhouse roof at two in the morning, swinging her feet, watching the village sleep, the way a cat watches a pond. I sat down on the next roof along. We had a lovely night. Neither of us blinked." He rubs his neck. "She waved when I left."',
    } },
  { id: 'enri', name: 'Carne\'s goblins', where: 'carne', when: (F) => F.out('goblins') === 'story' && F.alive('enri'),
    how: () => 'soup',
    say: { soup: '"I went to Carne to see about goblins in the village. The goblins sat me down and gave me soup. Then the girl told them off for not washing the bowl first." He shakes his head. "Forty years I\'ve been telling people it\'s not what you\'re born. It\'s nice to see somebody who got there by herself, and at her age."' } },
  { id: 'brain', name: 'Brain Unglaus', where: 'waystation', when: (F) => F.day < 11 && F.alive('brain') && !F.joined('brain'),
    how: () => 'cut',
    say: { cut: '"A swordsman with blue hair stopped me on the road and asked if I was any good. I said it depends how long you\'ve got. He took my head half off. First cut. Beautiful." He puts two fingers to the side of his neck. "When I sat up again, he went the colour of milk. Then he laughed, and wanted to do it again. I like him. He\'s going to run into something one of these days, and it\'ll break his heart."' } },
  { id: 'clementine', name: 'Clementine', where: 'erantel', when: (F) => F.day < 6 && F.night && F.alive('clementine') && !F.flag('clementine.dead') && !F.joined('clementine'),
    how: () => 'pins',
    say: { pins: '"A girl in a cloak, with a purr on her, asked me for a light and put a spike in my eye." He taps the lens. "It grows back. She thought that was the best thing she\'d ever seen. She did it twice more, to watch." His voice has gone flat. "I\'d have finished it there. There were people in the street, and she knew I\'d mind about that. She\'s the kind I came here for, and she\'s still breathing by herself."' } },
  { id: 'remedios', name: 'the paladins', where: 'holy', when: (F) => F.day >= 5 && F.day < 194 && F.alive('remedios'),
    how: (F) => (F.fame >= 50 ? 'half' : 'cell'),
    say: {
      cell: '"The Holy Kingdom put me in a cell for having teeth. Their captain came down to see me: big sword, no patience. She asked me whether I was a monster or a man. I said I was hoping she\'d tell me. She thought about it for so long that I let myself out."',
      half: '"Their captain wanted to arrest half of me. She couldn\'t decide which half. There was a girl with her, a squire, terrible eyes, looks as if she wants to murder you; and she said, very quietly, that I\'d brought eleven people home, and should they arrest that half as well." He tips his hat to nobody. "Somebody ought to be kind to that girl."',
    } },
  { id: 'gazef', name: 'Gazef Stronoff', where: 'capital', when: (F) => F.day >= 4 && F.day < 140 && F.alive('gazef'),
    how: () => 'table',
    say: { table: '"The King\'s Warrior-Captain bought me a drink. He knew what I was; he\'d had it from the gate. He said, \'You\'ve done my job for me on six roads this year. I can\'t pay you. I can stand you a beer.\'" He looks at his gloves. "I\'ve had medals from kings that weighed less than that beer."' } },
  // the others who walk these roads, if he comes within sight of them
  { id: 'frieren', name: 'Frieren', road: true, when: (F) => F.near('frieren'),
    how: () => 'half',
    say: { half: '"An elf with a suitcase looked at me for about ten minutes and said, \'You\'re half of something I kill.\' I said, \'I\'m half of something I kill, too.\' She thought that over. Then she asked if I knew any spells for getting blood out of white cloth." A beat. "I know four. We swapped."' } },
  { id: 'trap_trick', name: 'Trap Trick', road: true, when: (F) => F.night && F.place === 'erantel' && F.day % 3 === 1,
    how: () => 'hat',
    say: { hat: '"Somebody put a second hat on me while I was standing up. On top of the first one. I was awake. I had a gun in my hand." He sounds as if it is still going on. "It was a nice hat. There was a card in it that said, \'Improved.\'"' } },
  { id: 'rudeus', name: 'Rudeus Greyrat', road: true, when: (F) => F.near('rudeus'),
    how: () => 'mud',
    say: { mud: '"I walked into a bog on a dry road. In the middle of it was a young man, apologising. He\'d thought I was a bandit. Then he\'d thought I was a vampire. Then he said, \'Sorry, which would you prefer?\'" The corner of his mouth goes up. "He dug me out. He fixed my boot, too. He\'s got good hands, and somebody frightened him badly once."' } },
  { id: 'rimuru', name: 'Rimuru Tempest', road: true, when: (F) => F.near('rimuru'),
    how: () => 'lunch',
    say: { lunch: '"There\'s a slime on the Carne road that says good morning. I said good morning. It asked if I\'d eaten. I had not." He shakes his head slowly. "Three hundred years of this, and the best lunch of my life was cooked by something I could have stepped in."' } },
];
export const MEET = Object.fromEntries(MEETS.map((m) => [m.id, m]));

// ------------------------------------------------------------------------------------------------ The Tally
// Five pieces of work he shares with you. The story: farms found empty, each with one short line cut in the doorpost.
// Every time he has died and come back, something has gone up into the world and taken a stranger in his place. He is
// the last to find out. trust, lvl: what it takes before he brings it up. stages as in sim/contracts.js (visit/fight);
// he goes ahead and is there with you, and fights beside you.
const NEAR = 'near';
export const CHAPTERS = [
  { k: 'ch1', n: 1, title: 'Empty Beds', trust: 0, lvl: 5, lo: 8, hi: 40, coin: 300, gain: 15,
    offer: '"Three farms off the east road. Nobody in any of them. The doors were barred from the inside." He folds a map along a line it has been folded on too often. "I can do this by myself. I\'ve been doing it by myself for a while, and I\'ve started missing things. You\'ve got two eyes I haven\'t used up. Coming?"',
    desc: 'Three farms off the east road have been found empty, their doors barred from the inside. Hellsing wants a second pair of eyes on one of them.',
    stages: [
      { visit: [PLAINS], note: 'Look over the empty farm with Hellsing', found: 'The bar is still across the door. He lifts the whole door off its hinges to get in. Two bowls on the table. Two beds, slept in, and the blankets lying flat, as if whoever was under them had been lifted straight up.\n\nOn the doorpost, at the height of a tall man\'s eye, somebody has cut one short line.\n\n"That\'s no claw," Hellsing says. He puts his thumb on it. "That\'s a knife, and a steady hand. Somebody\'s keeping count."' },
      { fight: [[['ghoul', 2, 0]], [['ghoul', 2, 0], ['zombie', 2, -2]]], at: NEAR, note: 'Deal with what has moved in since' },
    ],
    done: 'Hellsing turns the last of them over with his boot.\n\n"Ghouls. They came in after, for the bread." He looks back at the farm. "They don\'t bar a door behind them. They don\'t make a bed." He gets out a stub of pencil and a little book, and draws one short line in it, and looks at it as if it might say something.\n\n"I\'ve seen that mark before. I can\'t think where. That doesn\'t happen to me."' },
  { k: 'ch2', n: 2, title: 'What the Barrow Keeps', trust: 15, lvl: 15, lo: 16, hi: 55, coin: 700, gain: 15,
    offer: '"I remembered where." He doesn\'t look pleased about it. "There\'s a barrow on the edge of the Katze Plains. I woke up in it once. I had a splinter under my nail and I didn\'t know what from." He holds up the hand, as if it might still be there. "I want to look at the inside of the lid."',
    desc: 'Hellsing has remembered where he saw the mark on the doorpost: inside the lid of a barrow on the edge of the Katze Plains, where he once woke up.',
    stages: [
      { visit: [KATZE], note: 'Open the barrow', found: 'It takes both of you to shift the stone. The inside of it is covered in short, neat lines, in rows of five. Hellsing counts them with his finger, all the way along, and then he counts them again.\n\n"{Tally}," he says. The last one is still pale.\n\nUnder the stone, wrapped in oilcloth, is a parish book that no parish ever kept. Names. Beside each name, a date. "Bring that," he says. He has not touched it.' },
      { fight: [[['skeleton_warrior', 2, 0], ['wraith', 1, 0]], [['wraith', 2, 1]]], at: NEAR, note: 'Get the book away from what guards the barrow' },
    ],
    done: 'You read him the dates, because he asks you to. He knows every one. He says what happened on each before you can turn the page: a bridge; a rope; a girl with a parasol, or a wolf, or a cold morning and a firing party.\n\n"Those are the days I died," says Hellsing.\n\n"And the names?"\n\nHe takes the book from you, gently, and closes it.\n\n"I don\'t know any of the names," he says.' },
  { k: 'ch3', n: 3, title: 'The Widow at Weir Cottage', trust: 30, lvl: 30, lo: 28, hi: 70, coin: 1500, gain: 15,
    offer: '"The newest name in the book had a neighbour. She lives by the water, and she only opens the shutters after dark." He is checking the load in the gun, and then he stops, and puts it back on his shoulder. "The village says she\'s a saint. The village also has two small scars apiece on the wrist. I\'d like to hear her side before I have an opinion. You can have yours whenever you like."',
    desc: 'The last name in the barrow\'s book lived beside a widow who only opens her shutters after dark. The village calls her a saint. Everyone in it has two small scars on the wrist.',
    stages: [
      { visit: [MARSH, EDGE], note: 'Call on the widow at Weir Cottage', choose: 'marte', found: 'Marte is small and grey and has not breathed for sixty years. She gives you the good chair. She takes a cup from whoever offers, she says, and nobody has gone without a midwife or a watchman in all that time.\n\n"I saw what came for the Hallam boy," she says. "Tall as the door. A ring of keys on it. It had a list, and it ran its finger down, and it said, \'In his stead.\' And it cut my neighbour\'s doorpost, so neat, and it took him up like a coat off a hook." She looks at Hellsing for the first time. "It said a name before that. It said yours."\n\nHellsing says nothing at all. Outside, something begins to howl.' },
      { fight: [[['vampire_bride', 1, 2, 'Marte, the widow']]], at: NEAR, note: 'Marte will not go quietly', mercy: 'marte' },
      { fight: [[['purgatory_hound', 2, 0]], [['purgatory_hound', 1, 2, 'the one that has the scent'], ['purgatory_wretch', 2, -2]]], at: NEAR, note: 'Hold off the hounds that followed the name' },
    ],
    done: 'The last hound goes out like a lamp, and there is nothing on the grass but a ring of frost.\n\nHellsing sits down on the step. He takes off his hat, which you have never seen him do, and holds it.\n\n"In my stead," he says. "I thought it was a gift. I thought, there\'s a joke in it somewhere, but it\'s a gift: he falls down, he gets up, he gets on with it." He turns the hat round by the brim. "{Tally}. I\'ve been careless. I\'ve been brave. Do you know how brave you can be, when it doesn\'t cost you anything?"' },
  { k: 'ch4', n: 4, title: 'The Last Dawn', trust: 45, lvl: 40, coin: 0, gain: 20, vigil: true,
    offer: 'The red stone in his pendant has a crack across it. He has both hands flat on his knees, where he can see them.\n\n"I\'m not going to die any more," says Hellsing. "Not till I\'ve settled this. So I\'ve been careful. And it turns out that if I don\'t bleed, and I don\'t burn it off, it builds up." He swallows. "I\'ve had this thing in a box for three hundred years. Tonight it\'s going to try the lid. There\'s a village over that hill."\n\nHe holds something out to you. It is his gun, the wrong way round.\n\n"Sit up with me. If I get past you, use her. She won\'t mind."',
    desc: 'Hellsing\'s pendant is cracked, and the thing he has held down for three hundred years is coming up. Sit with him till dawn, and keep him from the village.',
    done: 'Grey light. Then gold, along the top of the hill. He is lying on his back in the grass with your weight on his arm, and his eyes are only red, which is ordinary for him.\n\n"You\'re still here," he says.\n\nA cock crows in the village. Somebody opens a door over there, and somebody laughs.\n\n"Every other time," says Hellsing, "whoever stopped me, I had to bury." He looks at the pendant. The crack has closed: there is a line of silver in it now, thin as a hair. "Well. That\'s new." He gets up in stages. "I know where the list is kept. I\'ve been past the desk {tally} times. I\'m going to go down and take it off him, and I\'d like company."' },
  { k: 'ch5', n: 5, title: 'Requiem for the Living', trust: 60, lvl: 55, lo: 58, hi: 90, coin: 6000, gain: 25,
    offer: '"There\'s a hill with a gallows on it. Somebody hanged me there, the first time. They had a point." He straightens his collar. "It\'s thin, that place. If I stand under the beam and don\'t die, he\'ll come up to see what\'s keeping me. The Gaoler. He\'s got a ring of keys, and a list, and no sense of humour. Bring everything you own."',
    desc: 'Every time Hellsing dies, the Gaoler of Purgatory takes a stranger in his place. At the gallows where he died the first time, the two of you are going to take the list away from it.',
    stages: [
      { visit: [HILLS], note: 'Climb the gallows hill', found: 'There is not much left of it: an upright, half a beam, a hook. The grass will not grow under the beam. Hellsing goes and stands there, with his hands in his pockets.\n\n"Well," he says, to the ground. "I\'m not coming down. You\'ll have to come up."\n\nFor a while there is only wind. Then, from a long way below your feet, keys.' },
      { fight: [[['purgatory_hound', 2, -3], ['purgatory_wretch', 2, -6]], [['purgatory_brute', 1, -2], ['purgatory_hound', 1, -3]]], at: NEAR, note: 'Meet what it sends up first' },
      { fight: [[['toll_gaoler', 1, 4], ['purgatory_brute', 1, -4], ['purgatory_wretch', 2, -8]]], at: NEAR, note: 'Take the list from the Gaoler' },
    ],
    done: 'The keys go on falling for a long time after it does.\n\nThe list is on a roll as thick as your arm. Hellsing finds his name in the middle of it. It has been crossed out and written in again so often that the paper is worn through, and beside it, very small, in rows of five, are all the others.\n\nHe reads them. He reads every one of them out loud. It takes until it is light.\n\nThen he holds the thing out to you, and a match.' },
];
export const CHAPTER = Object.fromEntries(CHAPTERS.map((c) => [c.k, c]));
// How the last of it ends, by what you do with the list.
export const ENDINGS = {
  burn: { label: 'Strike the match and burn the list', trust: 15, karma: 25,
    text: 'It burns blue, and then white, and it does not leave any ash. All round the hill, for as long as it takes, there is a sound like a great many people breathing out.\n\n"That\'s that," says Hellsing. His voice is not quite steady. "Next time I go down there, I go on my own account. No, I\'ll still come back. He never could find anywhere to put me." He finds a scrap that the fire did not want, and turns it over. It is his name, with a line through it. He folds it into a square of silver and puts it in your hand.\n\n"You keep that. I know who I am."' },
  keep: { label: 'Keep it. "Think how many you save, for every one it takes."', trust: -20, karma: -20,
    text: 'Hellsing looks at you for a long moment. He does not look angry. He looks like a man who has had that exact thought, at night, more than once.\n\n"I know," he says. "I did that sum too." And he takes the match out of your fingers, and strikes it on the gallows, and burns the list himself.\n\nA scrap of it blows against your boot: his name, with a line through it. He folds it into a square of silver and gives it to you. "So you remember I said no."' },
};
export const MARTE = {
  ask: 'Marte has folded her hands. "I\'m not going to run," she says. "I\'m a good age." Hellsing has not touched his gun. He is watching you.',
  spare: { label: 'Leave her be. She has harmed nobody.', trust: 10, karma: 15,
    text: '"No," Hellsing agrees. "She hasn\'t." He tips his hat to the old woman, and there is something in his face that you have not seen there before. "Bar the shutters, mother. We\'ll see to the dogs."' },
  kill: { label: 'She is a vampire. End it.', trust: -15, karma: -15,
    text: '"You asked her in for tea," says Hellsing, not to you, "and then you did your sums." He steps back from the door, out of your way. He does not help you. He does not stop you either. "It\'s your opinion. I said you could have one."' },
};

// ------------------------------------------------------------------------------------------------ smaller work
// He will always have something you can do together, one a day, set to your party's level. In the shape of the guild's
// contracts (sim/contracts.js).
export const JOBS = [
  { k: 'barn', say: '"There\'s a tithe barn with something sleeping in it by day," says Hellsing, "and it doesn\'t snore. I\'d like to be there when it wakes up. I\'d like not to be there by myself."', title: 'What sleeps in the tithe barn', scale: [5, 60], coin: 130, desc: 'Something has been sleeping in a tithe barn by day, and it does not snore. Hellsing would like to be there when it wakes.',
    stages: [{ fight: [[['ghoul', 2, 0]], [['ghoul', 1, 2, 'the one that eats first'], ['zombie', 2, -1]]], at: [PLAINS, EDGE], note: 'Wait at the tithe barn' }] },
  { k: 'candles', say: '"Somebody\'s buying black candles by the crate," says Hellsing, "and paying in grave silver. I\'ve got an address, more or less. Do you know any hymns? No? Then we\'ll shoot them."', title: 'Black candles', scale: [8, 70], coin: 170, desc: 'Somebody is buying black candles by the crate and paying in grave silver. Hellsing has an address, more or less.',
    stages: [{ visit: [PLAINS, HILLS], note: 'Find where the candles went', found: 'A hollow in the ground with the grass burned off in a ring, and a crate of candles, all lit at both ends. "Amateurs," says Hellsing. "They\'ve left the door open. Let\'s go and shut it before something comes in."' },
      { fight: [[['cultist', 2, 0], ['skeleton', 2, 0]], [['cultist', 1, 2, 'the one with the book'], ['imp', 2, 0]]], at: NEAR, note: 'Break up the service' }] },
  { k: 'column', say: '"There\'s a column of the dead on the edge of the Plains, going round and round. In step." He sounds sorry for them. "The war was two hundred years ago. Somebody ought to tell them it\'s over."', title: 'The ones who keep marching', scale: [12, 80], coin: 220, desc: 'A column of the dead goes round and round on the edge of the Katze Plains, in step. Somebody should tell them it is over.',
    stages: [{ fight: [[['skeleton_warrior', 2, 0]], [['skeleton_warrior', 2, 0], ['skeleton_archer', 1, 0]], [['skeleton_warrior', 1, 3, 'the one who calls the step'], ['wraith', 1, 0]]], at: [KATZE], note: 'Tell them it is over' }] },
  { k: 'hounds', say: '"Somebody\'s called up hounds and didn\'t know the word for \'down\'," says Hellsing. "I know several. You take the big one\'s attention, and I\'ll have a word with it."', title: 'Smoke on the hill', scale: [18, 85], coin: 260, desc: 'Somebody called up hounds and did not know the word for "down". Hellsing knows several.',
    stages: [{ fight: [[['hell_hound', 2, 0]], [['hell_hound', 1, 2, 'the bitch with the burned ear'], ['imp', 2, -2]]], at: [HILLS, PLAINS], note: 'Send the hounds back down' }] },
  { k: 'strays', say: 'Hellsing looks at his boots. "When I open that door of mine, now and then something slips out round my ankles. Not often." He looks at the sky. "Fairly often. I\'d rather it didn\'t get about. Will you give me a hand?"', title: 'Strays', scale: [30, 90], coin: 330, desc: 'When Hellsing opens the door to Purgatory, now and then something slips out round his ankles. He would rather not talk about how often.',
    stages: [{ fight: [[['purgatory_wretch', 3, 0]], [['purgatory_hound', 1, 1], ['purgatory_wretch', 1, 0]]], at: [EDGE, HILLS, PLAINS], note: 'Round up what got out' }] },
  { k: 'toll_road', say: '"Bandits, on a side road, taking tolls." He says it pleasantly, and it is not pleasant at all. "One of the tolls was eight years old. There\'s nothing dead about any of them. I want this one anyway."', title: 'The toll road', scale: [6, 60], coin: 150, desc: 'Bandits on a side road, taking tolls. One of their tolls was eight years old. This one is not about the dead. Hellsing wants it anyway.',
    stages: [{ fight: [[['bandit', 2, 0]], [['bandit', 1, 3, 'the toll-taker'], ['bandit_archer', 2, 0]]], at: [PLAINS, HILLS], note: 'Settle up with the toll-takers' }] },
];

// The Gaoler of the Tally (chapter five): Purgatory's own, and a good deal more of it.
export const HUNTER_MONSTERS = {
  toll_gaoler: { ...HELL, name: 'The Gaoler of the Tally', lvl: 80, model: 'purgatory_fiend', scale: 1.3, tags: ['demon', 'boss'], hp: 3.6, atk: 1.55, def: 1.5, eva: 8, mag: 1.7, move: 5, abilities: ['attack', 'hellfire_cleave', 'hellfire_bolt', 'fear_aura', 'whirlwind'], dtype: 'fire',
    desc: 'It has never once let anyone off. It has only ever taken somebody else.' },
};

// What comes out of a case and into his bag, by his level (items he will sell you, or give you once he trusts you).
export const LOOT = ['holy_water', 'potion_minor', 'potion_healing', 'potion_greater', 'mana_potion', 'ectoplasm', 'antidote', 'holy_symbol'];
