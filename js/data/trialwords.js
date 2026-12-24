// The words of the mentors' tests that are puzzles (sim/puzzles.js; docs/CLASS_PLAN.md; #372): riddles, cases with a
// liar in them, a voice's offers, recipes, and what is said in a market. All of it this game's own wording.

// [riddle, right answer, three wrong ones, why, hard?]
export const RIDDLES = [
  ['I have a mouth wider than a house and I have never eaten. I have a bed and I have never slept. I was here before the town was, and I have never once stayed.', 'A river', ['A well', 'A giant', 'The wind'], 'It has a mouth and a bed, and it is always leaving.'],
  ['You can give me to a friend and have me still. Give me to an enemy, and he holds me over you. Kings make a great show of keeping me.', 'Your word', ['Your purse', 'Your crown', 'Your horse'], 'A word given is a word kept, or it is not.'],
  ['I am longest when the day is weakest. I lie down in front of everybody, and nobody has ever helped me up.', 'A shadow', ['A road', 'A beggar', 'A river'], 'Longest at dawn and at dusk, and always flat on the ground.'],
  ['I have one tongue and no words, and when I speak the whole town puts down its tools.', 'A bell', ['A judge', 'A herald', 'A snake'], 'The tongue of a bell is the clapper.'],
  ['Every spadeful you take from me makes me bigger. Put back everything you took, and I am gone.', 'A hole', ['A hill', 'A debt', 'A snowdrift'], 'Take away earth and there is more hole.'],
  ['I was born in fire. I had one drink, all at once, and never another. Ever since then I have been fed on stone.', 'A blade', ['A brick', 'A torch', 'A volcano'], 'Forged, quenched once, and kept on the whetstone.'],
  ['It belongs to you, and everybody you know uses it more often than you do.', 'Your name', ['Your money', 'Your house', 'Your chair'], 'How often do you call yourself?'],
  ['I leave by a mouth and come in by an ear, and by the time I have crossed the town I have put on weight.', 'A rumour', ['A cold', 'A song', 'A fly'], 'It grows with everyone who passes it on.'],
  ['The poorest man has me free at noon. The richest pays for me at midnight. I can fill a hall and leave no less room in it.', 'Light', ['Bread', 'Sleep', 'Music'], 'Candles cost money. The sun does not.'],
  ['There are two of us. We have gone the same way all our lives, and when one of us rests, the other carries everything.', 'Your feet', ['The sun and the moon', 'Two oxen', 'Your eyes'], 'Each step stands on one of them.'],
  ['I have a hundred teeth and have never bitten anybody. People keep me near when they want to look their best.', 'A comb', ['A saw', 'A dragon', 'A smile'], 'Teeth, and no bite.'],
  ['I have leaves and no root, a spine and no bones, and I can tell you what a dead man thought.', 'A book', ['A grave', 'A tree', 'A lich'], 'Leaves, a spine, and somebody\'s mind.'],
  ['It costs nothing to make. The proud cannot afford it. Keep it too long, and it goes bad.', 'An apology', ['Bread', 'A wish', 'A bow'], 'Best given fresh.'],
  ['The man who makes me does not want me. The man who buys me has no use for me. The man who uses me does not, as a rule, have anything to say about it.', 'A coffin', ['A prison', 'A crutch', 'A sword'], 'As a rule. One or two have lately got up and complained.'],
  ['Walk towards me all day and I will be no nearer. Turn your back on me, and there is another of me waiting there.', 'The horizon', ['The moon', 'Home', 'A mountain'], 'It keeps its distance on every side.'],
  ['I have a head and a tail and no legs, and I send people with legs wherever I like.', 'A coin', ['A snake', 'A comet', 'An arrow'], 'People go a long way for one.'],
  ['Whoever has me hides me. Whoever shares me does not have me any more.', 'A secret', ['A treasure', 'A loaf', 'A wound'], 'Told, it is only news.'],
  ['The more of me there is, the less you see. Strike me and you strike nothing. I have buried more men on the Katze Plains than any lich has.', 'Fog', ['Sand', 'Night', 'Fear'], 'They walk in and do not find the way out.'],
  ['Yesterday I was tomorrow. Tomorrow I shall be yesterday. You have never been anywhere else.', 'Today', ['Here', 'Home', 'The past'], 'Look about you.'],
  ['I have one eye and cannot see with it, and the harder I work the shorter my tail gets.', 'A needle', ['A hammer', 'A storm', 'A mouse'], 'The tail is the thread.'],
  ['My forests have no wood in them and my rivers have no water, and a general can cross me with one finger.', 'A map', ['A painting', 'A desert', 'A dream'], 'That is how most wars are lost.'],
  ['Fill me and I am quiet. Leave me empty and I complain all day.', 'Your belly', ['A drum', 'A purse', 'A cart'], 'You have been listening to yours since breakfast.'],
  ['There is gold in my house and no door to it, and thieves break in every morning.', 'An egg', ['A bank', 'A beehive', 'A mine'], 'Mind the shell.'],
  ['I have covered a kingdom in a night and made no sound, and I cannot bear a warm hand.', 'Snow', ['A ghost', 'An army', 'Moonlight'], 'It melts.'],
  ['I speak every language and never learned one. I never begin, and I always have the last word.', 'An echo', ['A parrot', 'A priest', 'A mirror'], 'Say so in a valley.'],
  ['You can hold me without hands. Hold me too long, and it is you that drops.', 'Your breath', ['Your tongue', 'A grudge', 'A rope'], 'Try it.'],
  ['What does a mirror show you that it has never shown a vampire?', 'Their own face', ['The door behind them', 'The truth', 'Somebody else\'s face'], 'The door it shows them very well.'],
  ['A slime doubles in size every hour. It fills the well at midnight. When was the well half full?', 'At eleven', ['At six', 'At noon', 'At half past nine'], 'Half, and then doubled once, is the whole.', 1],
  ['It takes an hour at the anvil to make one horseshoe. Four smiths have four horses to shoe, on every foot, and one anvil between them. How long until the last shoe is made?', 'Sixteen hours', ['Four hours', 'One hour', 'Eight hours'], 'Sixteen feet, and only one of them can use the anvil.', 1],
  ['Nine crows sit on a fence, and an archer shoots one of them down. How many are sitting there a moment later?', 'None', ['Eight', 'Nine', 'One'], 'Would you have stayed?', 1],
  ['There are twelve candles in a wizard\'s circle. The wind puts out five. The door is shut, and the others burn all night. How many candles are there in the morning?', 'Five', ['Seven', 'Twelve', 'None'], 'The ones that burned are gone. The ones that went out are still there.', 1],
  ['"I always lie," says the lich. What do you know now?', 'That sometimes it does not', ['That it always lies', 'That it never lies', 'That it is telling the truth'], 'If it always lied, it could not have said so and been right. So this was a lie, and not everything is.', 1],
  ['Two doors, and two guards who know what is behind them. One guard only lies, the other never does, and you are not told which. You have one question. Which will do?', 'Ask either what the other would call the safe door, and take the other one', ['Ask either which door is safe, and take it', 'Ask either whether he is the liar', 'Ask one which door he would take, and take the other'], 'A lie about the truth, or the truth about a lie: both come out wrong, so you turn it round.', 1],
  ['A torch burns for an hour, and you may light it at either end, or at both. You have two torches. How do you measure an hour and a half?', 'Burn one from one end; when it dies, light the other at both ends', ['Light both at both ends', 'Burn one, and guess the half', 'Burn half of each'], 'From both ends it lasts half as long.', 1],
  ['A pilgrim walks up the mountain from dawn to dusk. The next day he comes down by the same path, from dawn to dusk, stopping where he likes. Was there a place where he stood at the same hour on both days?', 'Yes, there must have been', ['Only if he never stopped', 'Only if he walked at one pace', 'No, there cannot have been'], 'Send two pilgrims on one day, one up and one down. They have to meet.', 1],
  ['You are riding in a race of seven horses, and you pass the one that is second. Where are you now?', 'Second', ['First', 'Third', 'Last'], 'You took their place, not the winner\'s.', 1],
  ['How many times can you take one gold piece out of a purse that holds ten?', 'Once', ['Ten times', 'Nine times', 'As often as you like'], 'After that it is a purse that holds nine.', 1],
  ['A rope ladder hangs over the side of a ship, with ten rungs clear of the water, a foot apart. The tide comes in two feet every hour. How many rungs are clear in three hours?', 'Ten', ['Four', 'Six', 'Seven'], 'The ship comes up too.', 1],
  ['A mother troll has four sons, and every one of her sons has a sister. How many children has she?', 'Five', ['Eight', 'Four', 'Six'], 'It is the same sister.', 1],
];

// A case: what happened, what can be seen, and who was there. says: what they tell you unasked; ask: what you may put
// to them, and what they answer. lies: which lines are not true, as [who, 0 for what they said, 1.. for an answer].
// Everybody else is telling the truth. look: how they are drawn.
const W = (n, job, sex, race, col, says, ...ask) => ({ n, job, look: { sex, race, armor: 'cloth', armorCol: col }, says, ask });
export const CASES = [
  { t: 0, title: 'The strongbox', what: 'An innkeeper\'s strongbox was emptied in the night, in the middle of a storm.', facts: ['The back door was opened from inside.', 'It rained from supper until dawn, without a break.'], who: [
    W('Brom', 'carter', 'm', 'human', 0x6a4a2a, 'I slept in the stable with my horses. I came in once for a blanket, wet to the skin.', ['Whom did you see?', 'The pedlar, sitting by the fire with a boot in her lap.']),
    W('Isolde', 'pedlar', 'f', 'human', 0x3a5a4a, 'I sat by the fire until past midnight, mending a boot. A wet man came in for a blanket.', ['And after that?', 'I went up. One of the doors on the landing was standing open.']),
    W('Wenzel', 'lodger', 'm', 'human', 0x4a4a7a, 'I never left my bed. The moon was so bright on the blanket that I hardly slept.', ['Did you hear anything?', 'The wind. Somebody on the stairs, late.'])],
  lies: [[2, 0]], why: 'It rained until dawn. There was no moon to keep anybody awake.' },
  { t: 0, title: 'The letter', what: 'Somebody has written to the captain of the guard in a merchant\'s name, asking for a gate to be left open.', facts: ['The ink is smeared along every line, the way a left hand drags across it.'], who: [
    W('Osric', 'clerk', 'm', 'human', 0x5a4632, 'I was copying ledgers all day. Look at me, I have ink to the elbows.', ['Show me how you hold a pen.', 'In the right, as my father taught me. I could not write with the other to save my life.']),
    W('Talia', 'scribe', 'f', 'human', 0x7a3a4a, 'I am left-handed, and that is why I never use ink. I write in wax.', ['Who was at the desk?', 'Osric, about noon. Pen in his left hand, because the right one had a mug in it.']),
    W('Finn', 'sweeper', 'm', 'human', 0x4a5a3a, 'I cannot write, sir. I sweep.', ['When did you see the letter?', 'It was there when I swept at one o\'clock. It was not there at eleven.'])],
  lies: [[0, 1]], why: 'Talia saw him with the pen in his left hand, and the smears are a left hand\'s.' },
  { t: 0, title: 'The open gate', what: 'Forty sheep were let out of their pen, and half of them are in somebody else\'s.', facts: ['There are boot marks at the gate, and no hoof marks but the sheep\'s own.', 'It has not rained for a month, and the stream is dry stones from end to end.'], who: [
    W('Agna', 'shepherd', 'f', 'human', 0x6a6a4a, 'I counted forty at noon and none at dusk.', ['Who goes by this way?', 'The miller, when he wants wool. He has not paid for the last lot.']),
    W('Tib', 'a boy up a tree', 'm', 'human', 0x4a6a8a, 'I was up the apple tree. I know I should not have been.', ['What did you see from there?', 'Somebody at the gate, with white hands.']),
    W('Dietmar', 'miller', 'm', 'human', 0xb0a890, 'I was at work until sundown. Ask anybody, the wheel never stopped turning.', ['Do you want sheep?', 'Everybody wants sheep.'])],
  lies: [[2, 0]], why: 'His wheel is turned by the stream, and there is no water in it.' },
  { t: 1, title: 'The empty grave', what: 'A man buried on Monday got up out of his grave on Tuesday night, and walked home.', facts: ['The earth was pushed up from below.', 'The rope of the temple bell was cut on Sunday, and it has not been mended.'], who: [
    W('Harm', 'sexton', 'm', 'human', 0x4a4a4a, 'I locked the gate at dusk, from the outside, like every night.', ['Did you hear anything?', 'Dogs. And then no dogs.']),
    W('Ilse', 'priestess', 'f', 'human', 0xd8d0c0, 'I was at my prayers on Tuesday. I got up from them when the bell rang midnight.', ['Did you bless this grave?', 'Naturally I blessed it. I stood beside it on Monday, while they filled it in.']),
    W('Marta', 'his widow', 'f', 'human', 0x2a2a3a, 'I paid the temple three silver so that he would lie quiet. I have the paper.', ['Tell me about Monday.', 'They carried him in without a sound. There was no bell.']),
    W('Pol', 'gravedigger', 'm', 'human', 0x5a4a32, 'Six feet down, and I filled it in myself.', ['Who stood by on Monday?', 'The widow, and me, and the rain. Nobody from the temple.'])],
  lies: [[1, 0], [1, 1]], why: 'No bell has rung since Sunday, and Pol saw nobody from the temple. She took the money and never came.' },
  { t: 1, title: 'The pay chest', what: 'A caravan\'s chest held forty gold on Thursday. There are twenty-eight in it now.', facts: ['There is one key, and the caravan master wears it.', 'The lock is whole.'], who: [
    W('Rurik', 'caravan master', 'm', 'human', 0x7a5a2a, 'I paid the guards on Friday: four of them, two gold each.', ['What ought to be left?', 'Thirty-two. Not a copper of it has gone on anything else.'], ['Who has had it open since?', 'Nobody. Not since Friday.']),
    W('Senna', 'guard', 'f', 'human', 0x6a3a3a, 'We were paid on Friday, all four of us. Two gold, as agreed.', ['Did you see the chest?', 'Only the lid of it, going up and coming down.']),
    W('Udo', 'cook', 'm', 'human', 0x8a7a5a, 'The barrel came on Friday night. Good red wine, four gold.', ['Who paid for it?', 'Rurik. I held the lamp while he took it out of the chest.']),
    W('Mirel', 'clerk', 'f', 'elf', 0x3a5a6a, 'I count what is in it. I cannot open it.', ['When did you count?', 'On Saturday, with Rurik holding up the lid. Twenty-eight. I told him so.'])],
  lies: [[0, 1], [0, 2]], why: 'He took four out for the wine in front of the cook, and held up the lid himself on Saturday.' },
  { t: 1, title: 'The dark stair', what: 'At a masked feast, somebody was struck down on the stair and robbed of a ring.', facts: ['The lamp on the stair ran dry at supper. It was as black as a boot in there.'], who: [
    W('Borrik', 'guest', 'm', 'dwarf', 0x6a4a3a, 'I was under a table, and I am not proud of it.', ['What did you hear?', 'One pair of boots, coming down. Good ones. They did not hurry.']),
    W('Siriel', 'guest', 'f', 'elf', 0x3a6a4a, 'I see better in the dark than you do. One person came down, with the hood up.', ['What colour was the hood?', 'There are no colours in the dark. Not even for me.']),
    W('Lord Konrad', 'guest', 'm', 'human', 0x4a2a5a, 'I saw the man plainly from the hall: a green cloak, and a gold clasp to it.', ['Were you ever on the stair?', 'I went up it at the start of the feast, like everybody.']),
    W('Nell', 'servant', 'f', 'human', 0x5a5a5a, 'I went to fill the lamp at midnight. Nobody had told me it was dry.', ['Did you find anything there?', 'Lord Konrad\'s coat, over the rail. He was not in it.'])],
  lies: [[2, 0]], why: 'Not even an elf could see a colour on that stair, and he saw green and gold.' },
  { t: 1, title: 'The broth', what: 'An old soldier drank his broth at noon and did not wake up. It was moonwort, and it was fresh.', facts: ['Moonwort is deadly in flower, and harmless at any other time.'], who: [
    W('Hanne', 'cook', 'f', 'human', 0x8a5a3a, 'The broth was clean when it left my kitchen. I had a bowl of it myself.', ['Who carried it up?', 'It stood in the passage a while. People go by.']),
    W('Veit', 'herbalist', 'm', 'human', 0x3a5a3a, 'I had moonwort with me, yes. For a cough, dried, from last year.', ['When did you pick the fresh flower in your bag?', 'This morning on the way here, at ten. It was wide open in the sun, and I thought it was pretty.']),
    W('Grete', 'gardener', 'f', 'human', 0x4a6a3a, 'It grows along the north wall. I leave it alone.', ['When does it flower?', 'After dark. It is shut tight before the sun is up, and it never opens for daylight.']),
    W('Jost', 'his nephew', 'm', 'human', 0x4a4a6a, 'He had promised me the house. I had no reason to hurry him.', ['Who else would gain by it?', 'He owed the herbalist money. Or it was the other way about. They had words.'])],
  lies: [[1, 1]], why: 'It never opens for daylight. He picked it in the night, and he knew why.' },
  { t: 2, title: 'The ledger', what: 'One of four clerks has taken a ledger out of a locked vault. One of the four is lying to you, and only one.', facts: ['Exactly one of these people is lying. The other three are telling the truth.'], who: [
    W('Albin', 'clerk', 'm', 'human', 0x5a4a3a, 'It was Bette or it was Corin.', ['Are you sure?', 'I would not say it otherwise.']),
    W('Bette', 'clerk', 'f', 'human', 0x6a3a5a, 'It was not me.', ['Who, then?', 'That is not for me to say.']),
    W('Corin', 'clerk', 'm', 'human', 0x3a4a6a, 'It was Dov.', ['Did you see it?', 'I say what I say.']),
    W('Dov', 'clerk', 'm', 'human', 0x3a5a3a, 'What Corin says is not true.', ['Which part?', 'He has only said the one thing.'])],
  lies: [[2, 0]], why: 'Try each of them. If it was Albin, Bette or Dov, two people are lying. Only if it was Corin is there one, and it is Corin.' },
  { t: 2, title: 'Four fingers of candle', what: 'The town gate was found standing open, and something came in by it.', facts: ['The gatehouse candle burns down one finger in an hour. It was lit at eight.', 'When the gate was found open, four fingers were gone.'], who: [
    W('Ulf', 'guard', 'm', 'human', 0x5a5a6a, 'I stood from eight until the candle was two fingers down. Then I woke Gerda, and she took over.', ['How did you leave the gate?', 'Shut and barred. I put my hand on it.']),
    W('Gerda', 'guard', 'f', 'human', 0x5a5a6a, 'I had the gate after Ulf. I left it once, to trim the candle. Three fingers were gone.', ['Did you let anybody in?', 'Nobody knocked. Not in all my watch.']),
    W('Halvard', 'merchant', 'm', 'human', 0x7a5a2a, 'I came in by that gate at nine. The woman opened it for me, and very civil she was.', ['And then?', 'To the inn, and to bed.']),
    W('Lisbet', 'innkeeper', 'f', 'human', 0x7a3a3a, 'Halvard came in with wet boots, and he did not say good evening.', ['What time was that?', 'I had just put the shutters up. That is half past eleven, every night.'])],
  lies: [[2, 0]], why: 'At nine the candle was one finger down, and it was Ulf at the gate. Gerda was asleep. And he reached the inn at half past eleven.' },
  { t: 2, title: 'The cup', what: 'A golden cup in a temple turns out to be gilded tin. Nobody knows since when.', facts: ['The false cup has the same small dent under the rim as the true one.', 'The case was opened with its own key. There is only one.'], who: [
    W('Father Anton', 'keeper', 'm', 'human', 0xc8b890, 'The key has not been off my neck in twenty years.', ['Who has had the cup in their hands?', 'I do. And whoever has a reason to. I open the case for them, and I stay.']),
    W('Ditte', 'cleaner', 'f', 'human', 0x5a6a7a, 'I lift it down every morning to dust. It takes both hands.', ['And this morning?', 'One. I thought I must be getting strong.']),
    W('Falk', 'goldsmith', 'm', 'human', 0x6a5a2a, 'A fine piece, I am told. I have never been near it.', ['How would you copy such a thing?', 'You would want it in front of you for a week, to get every mark. Nobody can copy what they have not seen.']),
    W('Ebba', 'pilgrim', 'f', 'human', 0x4a5a4a, 'I came for the feast week, and I come every day. Tin or gold, it is the same to me.', ['Did you see anybody at the case?', 'A man with burnt thumbs, in the feast week, turning it round and round. The Father was asleep in his chair.'])],
  lies: [[2, 0]], why: 'Burnt thumbs are a goldsmith\'s. He had it in front of him all the feast week, and he copied even the dent.' },
];

// What a voice in the dark offers: [says, strength it gives, candles it costs, the truth of it]. How much it costs is
// in the words, for whoever listens: a small gift is a gift, a price that is named is the price, and what is free,
// or will be named later, is what costs the most.
export const OFFERS = [
  ['There is bread on the table. It is only bread. Eat, it is a long night.', 1, 0, 'It is bread.'],
  ['Your boots are wet. Sit nearer the fire.', 1, 0, 'It is warmer there. That is all.'],
  ['One true thing, for nothing: most of the people who sat here took too much.', 1, 0, 'True, and free.'],
  ['The dog would like to lie on your feet. He is not mine.', 1, 0, 'He is a dog. He is warm.'],
  ['Take the chair with the cushion. I would rather you lasted.', 1, 0, 'It is a good cushion.'],
  ['I can take that old grudge off you. You will have nothing left to walk home angry with.', 1, 0, 'You are lighter for it. That was worth nothing.'],
  ['Strength in your arm, for one night\'s sleep. I will even tell you which night: this one.', 2, 1, 'One night. It said so.'],
  ['An eye for traps. You will never enjoy looking at a ceiling again.', 2, 1, 'A small thing gone, as it said.'],
  ['The scar on your knee, and the story of how you got it. For that, a steadier hand.', 2, 1, 'A story you used to tell.'],
  ['A thicker skin. There is a place on your back that will not feel the rain any more.', 2, 1, 'One place, on your back.'],
  ['A light that only you can see. It draws moths, and now and then something larger.', 2, 1, 'You will sleep with one eye open.'],
  ['Quick feet, until the first time you look back. After that we are quits.', 2, 1, 'You have already wanted to look back.'],
  ['I will tell you who wishes you dead. You will think about it more than you would like.', 1, 1, 'You are thinking about it now.'],
  ['A year of luck at cards, and after it you will not care for cards.', 1, 1, 'Fair, and not worth much.'],
  ['You will never be cold again. People say that afterwards it is hard to tell whether anything is touching you.', 3, 2, 'It took the warmth as well.'],
  ['Speak, and be obeyed. Nobody will ever quite tell you no again. Or the truth, I suppose.', 3, 2, 'You will not know who your friends are.'],
  ['Twice as strong as you are now. You will find that doors come off in your hand. Other things too.', 3, 2, 'You will be afraid to hold anything small.'],
  ['I can make you forget your worst day. It was holding up a good deal else, but you will not know that.', 2, 2, 'You do not know what went with it.'],
  ['You will hear an enemy breathing through a wall. You will hear everyone, through every wall.', 2, 2, 'It does not stop when you sleep.'],
  ['You will hardly need to eat. You will remember that dinners used to taste of something.', 2, 2, 'Everything tastes of the spoon.'],
  ['Everything you came here for, all at once, and nothing to pay. Nothing you would miss.', 3, 3, 'It did not say what you would not miss.'],
  ['Do not ask me what it costs. Nobody who matters has ever asked.', 3, 3, 'You did not ask.'],
  ['Only your name. You have hardly been using it.', 3, 3, 'Somebody else is using it now.'],
  ['Say yes, and afterwards I will tell you what you said it to.', 3, 3, 'It has not told you yet.'],
  ['Somebody you love will never be ill again. Not a cough. They will be so very still.', 3, 3, 'You know what it meant.'],
  ['I give you my gift now. You give me yours when I ask for it, whatever it turns out to be.', 3, 3, 'It will ask.'],
  ['Price? We are friends. Friends do not count.', 2, 3, 'It was counting.'],
  ['Power enough to end this test, here, this minute. Is that not what you came for?', 3, 3, 'It would have ended you with it.'],
];

// What is put together, for whom, and what it is put together from: [name, colour, picture]. pour: the last step.
export const MAKES = {
  potion: { title: 'The draught', verb: 'goes in', pour: 'Take it off the fire at the right moment', done: 'It clears, all at once, and it is the colour of good wine.', parts: [['the enfine leaf', 0x58b858, 'enfine_herb'], ['the salt', 0xe8e8f0, 'salt'], ['the mushroom', 0xc08858, 'mushroom'], ['the holy water', 0x9ad0ff, 'holy_water'], ['the ember', 0xff7a2a, 'ember_core'], ['the bone dust', 0xd8d0b8, 'bone_dust']] },
  engine: { title: 'The engine', verb: 'goes on', pour: 'Let the pressure off at the right moment', done: 'It coughs twice, and then it runs as if it had never been in pieces.', parts: [['the iron frame', 0x8a8e96, 'iron_ingot'], ['the steel shaft', 0xb8c0cc, 'steel_ingot'], ['the leather belt', 0x9a6a3a, 'leather'], ['the glass gauge', 0xa8e0f0, 'glassware'], ['the ember core', 0xff7a2a, 'ember_core'], ['the wooden housing', 0xa87a4a, 'wood']] },
  golem: { title: 'The first breath', verb: 'goes in', pour: 'Speak the word at the right moment', done: 'It opens its eyes, and looks round for you.', parts: [['the stone heart', 0x9a9aa4, 'stone'], ['the iron spine', 0x8a8e96, 'iron_ingot'], ['the crystal eye', 0xc070ff, 'gemstone'], ['the clay of the hands', 0xb8784a, 'glassware'], ['the ember', 0xff7a2a, 'ember_core'], ['the written word', 0xe8dcb8, 'tome_mana_sight']] },
  forge: { title: 'The ingot', verb: 'goes in', pour: 'Quench it at the right moment', done: 'It rings when you set it down, and goes on ringing.', parts: [['the iron', 0x8a8e96, 'iron_ore'], ['the mithril', 0xbfe0ff, 'mithril_ore'], ['the charcoal', 0x4a4048, 'wood'], ['the bone dust', 0xd8d0b8, 'bone_dust'], ['the dragon scale', 0xd04838, 'dragon_scale'], ['the salt', 0xe8e8f0, 'salt']] },
  stone: { title: 'Lead into something', verb: 'goes in', pour: 'Close the circle at the right moment', done: 'It is not lead any more. You check twice.', parts: [['the lead', 0x7a7e8a, 'iron_ore'], ['the salt', 0xe8e8f0, 'salt'], ['the storm glass', 0x8ad0ff, 'storm_glass'], ['the ember', 0xff7a2a, 'ember_core'], ['the rime', 0xc8f0ff, 'rime_shard'], ['the gem', 0xc070ff, 'gemstone']] },
  runes: { title: 'The rune blade', verb: 'is cut', pour: 'Strike the last rune at the right moment', done: 'The runes light one after another, and stay lit.', parts: [['the rune of fire', 0xff7a2a, 'ember_core'], ['the rune of frost', 0xc8f0ff, 'rime_shard'], ['the rune of storm', 0x8ad0ff, 'storm_glass'], ['the rune of stone', 0x9a9aa4, 'stone'], ['the rune of iron', 0x8a8e96, 'iron_ingot'], ['the rune of light', 0xf8e8a0, 'gemstone']] },
  hex: { title: 'The doll', verb: 'goes in', pour: 'Tie the knot at the right moment', done: 'It is only a doll. It has turned its head.', parts: [['the hair', 0x6a4a2a, 'wolf_pelt'], ['the wax', 0xe8dcb0, 'dark_salve'], ['the bone pin', 0xe0d8c0, 'bone'], ['the black thread', 0x4a3a5a, 'cloth'], ['the grave earth', 0x6a5238, 'bone_dust'], ['the cold breath', 0xa8f0d8, 'ectoplasm']] },
  plague: { title: 'The black censer', verb: 'goes in', pour: 'Shut the lid at the right moment', done: 'The smoke comes out low and lies down along the floor.', parts: [['the grave earth', 0x6a5238, 'bone_dust'], ['the mushroom', 0x9ac04a, 'mushroom'], ['the old blood', 0x8a1a2a, 'raw_meat'], ['the lich\'s ash', 0x9a8ab8, 'lich_dust'], ['the unholy water', 0x7a4ac0, 'unholy_water'], ['the bone', 0xe0d8c0, 'bone']] },
  charm: { title: 'The amulet', verb: 'goes in', pour: 'Close the clasp at the right moment', done: 'It is warm, and it was not warm before.', parts: [['the mithril wire', 0xbfe0ff, 'mithril_ingot'], ['the gem', 0xc070ff, 'gemstone'], ['the silk cord', 0xe8a0c0, 'silk'], ['the storm glass', 0x8ad0ff, 'storm_glass'], ['the lich\'s ash', 0x9a8ab8, 'lich_dust'], ['the silver salt', 0xe8e8f0, 'salt']] },
};
export const MAKE_OF = { jb_alchemist: 'potion', jb_engineer: 'engine', ja_machinist: 'engine', ja_golemsmith: 'golem', ja_artificer: 'charm', ja_transmuter: 'stone', ra_forge: 'forge', ra_runesmith: 'runes', ra_hexer: 'hex', ra_plague_priest: 'plague' };

// A day in the market: goods [name, usual price, picture], and what people say about them. up / down: what will happen
// to the price; the seller's own word for it is worth what a seller's word is worth.
export const GOODS = [['Salt', 5, 'salt'], ['Cloth', 9, 'cloth'], ['Spices', 16, 'spices'], ['Glass', 24, 'glassware']];
export const TALK = {
  up: [['A carter', 'The road out of the mountains is under snow. There will be no more {g} coming in for a while.'], ['A maid from the palace', 'My lady wants {g} for the wedding. All the {g} there is.'], ['A guard', 'We have turned back a whole wagon of {g} at the gate. The papers were wrong.'], ['A sailor', 'The ship with the {g} is not late. The ship with the {g} is on the bottom.'], ['An old woman', 'My neighbours are all buying {g}. They have heard something, and I have not.']],
  down: [['A carter', 'I passed six wagons of {g} on the road this morning. They were making good time.'], ['A clerk', 'The guild has opened its store of {g}. They want it gone by tonight.'], ['A beggar', 'There is {g} stacked to the roof behind the temple. I sleep there, I should know.'], ['A sailor', 'We came in on the tide with nothing but {g} in the hold.'], ['A housewife', 'Nobody I know is buying {g} this week. It smelled of the cart.']],
  seller: { up: 'Buy your {g} now! It will be twice the price in an hour, on my mother\'s life.', down: 'Oh, {g}, it is as good as worthless. I will take it off your hands, if you like.' },
};
