// Hellsing's longer conversations, and what the story's people have to say of him once they have met him (#429; all of
// it this game's own invention). Same shape as data/convos.js, which takes these in.
const T = (c) => c.n.trust || 0;
const knows = (c, t, why = 'he doesn\'t know you well enough yet') => (T(c) < t ? why : null);
const H = (c) => c.S.npcs?.hellsing;
const how = (c, id) => H(c)?.ties?.[id]?.how || null; // which way it went between him and them (data/hunter.js MEETS)
const chapter = (c) => c.S.player.hs?.ch || 0;
const drinker = (c) => ['vampire', 'true_vampire', 'dhampir'].includes(c.race);

export const HELLSING = {
  open: (c) => ((c.S.t / 3600) % 24 >= 20 || (c.S.t / 3600) % 24 < 5 ? 'He shifts along to make room. "Go on."' : 'Hellsing pushes his hat back an inch. "I\'m listening. I\'m also watching that hedge. Don\'t take it personally."'),
  topics: [
    { id: 'half', label: '"What are you, exactly?"', to: 'h1' },
    { id: 'judge', label: '"Why not kill all of them?"', to: 'j1' },
    { id: 'betsy', label: '"Tell me about the gun."', to: 'b1' },
    { id: 'dying', label: '"What is it like, dying?"', to: 'd1', need: (c) => knows(c, 10) },
    { id: 'thirst', label: '"Do you ever get thirsty?"', to: 't1', need: (c) => knows(c, 20) },
    { id: 'arms', label: '"And the others? The sword, the pistols, the chains?"', to: 'a1', locked: true },
    { id: 'mother', label: '"Who were your parents?"', to: 'm1', locked: true, need: (c) => knows(c, 35) },
    { id: 'eclipse', label: '"What happens when you let it out?"', to: 'e1', locked: true, need: (c) => knows(c, 30) },
    { id: 'me', label: '"What do you make of me?"', to: 'y1', need: (c) => knows(c, 15) },
    { id: 'king', label: '"What about the Sorcerer King?"', to: 'k1', when: (c) => c.arc('sorcerer_kingdom') },
    { id: 'road', label: '"Is it strange, travelling with someone?"', to: 'r1', when: (c) => c.party },
    { id: 'after', label: '"The list is ash. What will you do now?"', to: 'f1', when: (c) => chapter(c) >= 5 },
  ],
  nodes: {
    // ---------------- half of each
    h1: { text: '"Dhampir. One living parent and one who\'d stopped." He says it like a man giving his name at an inn. "I get the strength, and the hearing, and I heal. I can go out at noon. I burn a bit easier than you do. In church I itch."', opts: [
      { label: '"Which half is in charge?"', to: 'h2' },
      { label: '"That sounds lonely."', aff: 3, to: 'h3' },
      { label: '"I\'m one of those myself."', when: drinker, aff: 3, to: 'h4' },
    ] },
    h2: { text: '"Me," says Hellsing. "Both halves work for me. I don\'t ask how they feel about it." He thinks. "The one with the teeth asks for a rise about once a week."', opts: [
      { label: '"And if it stops asking?"', open: 'eclipse', to: 'h5' },
      { label: '"I\'ll remember that."', reply: '"Do. Preferably from a distance."' },
    ] },
    h3: { text: '"It was." He turns the brim of his hat round, a finger at a time. "The living didn\'t want the teeth, and the dead didn\'t want the conscience. After the first hundred years you stop laying a second place." A glance at you. "You get out of the habit. That\'s all it is. A habit."', opts: [
      { label: '"Who laid the first one?"', open: 'mother', reply: '"My mother. Every night. For someone who couldn\'t eat." He looks at the hedge for a while. "Ask me some other time. I\'d like to be sitting down."' },
      { label: '"Habits can be broken."', aff: 3, trust: 1, reply: '"So can necks," says Hellsing. But he doesn\'t move away.' },
    ] },
    h4: { text: '"I know. You didn\'t blink for the whole of that story about the miller." It isn\'t unfriendly. "How do you manage?"', opts: [
      { label: '"I ask first."', trust: 4, reply: '"Good." He touches the brim of his hat. "That\'s the whole of it. People write books, and that\'s the whole of it."' },
      { label: '"I take what I need."', trust: -3, reply: '"Mm." He doesn\'t write it down. He makes sure you see him not writing it down.' },
      { label: '"Badly, some nights."', trust: 5, aff: 3, open: 'thirst', reply: '"Yes," says Hellsing, after a moment. "Some nights." He finds a flask, and gives you the first of it.' },
    ] },
    h5: { text: '"Then somebody ought to shoot me." Quite cheerfully. "I\'ve left instructions. The trouble is that it wouldn\'t take."', opts: [
      { label: '"I\'d try talking first."', aff: 2, trust: 2, reply: '"You would, too," he says, as if it worried him.' },
      { label: '"Noted."', reply: '"Left side. There\'s a gap in the coat."' },
    ] },
    // ---------------- whom he hunts
    j1: { text: '"All of what?" says Hellsing. "The dead? I\'ve met dead men who sweep the chapel every morning. The living? I shot one on Tuesday, he had a cellar." He shrugs. "I go by what they do. It\'s slower. You have to look things up."', opts: [
      { label: '"And if you get it wrong?"', to: 'j2' },
      { label: '"Most people would say a monster is a monster."', to: 'j3' },
      { label: '"They say that about my kind."', when: (c) => c.monster || c.undead, aff: 3, to: 'j4' },
    ] },
    j2: { text: 'He takes out the little book, and turns to the front, where the paper is brown. Two names, by themselves on a page.\n\n"I got it wrong," he says. "Twice. In three hundred years. People tell me that\'s very good."', opts: [
      { label: '"Is it?"', to: 'j5' },
      { label: 'Say nothing', trust: 2, reply: 'He shuts the book. After a while he says, "Thank you," as if you had said something.' },
    ] },
    j3: { text: '"Most people have never been hidden in a cellar by one, with soldiers walking about overhead." He tips his head. "I was nine. She had tusks. She sang very quietly the whole time so I wouldn\'t hear what was going on upstairs. The soldiers were human. They had a flag and everything."', opts: [
      { label: '"What happened to her?"', to: 'j6' },
      { label: '"So you owe them."', trust: 2, reply: '"I owe her," says Hellsing. "I can\'t pay her. So I pay whoever\'s nearest."' },
    ] },
    j4: { text: '"They say it about mine. I\'ve seen the pamphlet. The drawing isn\'t bad." He looks you over. "What did you do yesterday?"', opts: [
      { label: '"Nothing I\'m ashamed of."', trust: 3, reply: '"Then you\'re ahead of most of the people who read the pamphlet."' },
      { label: '"You wouldn\'t like it."', trust: -2, reply: '"No," he agrees. "But you told me. That\'s something. Do better tomorrow. I mean that quite literally: I\'ll be asking."' },
    ] },
    j5: { text: '"Ask them," says Hellsing.', opts: [
      { label: '"What were they called?"', aff: 3, trust: 3, to: 'j7' },
      { label: '"I\'m sorry."', trust: 1, reply: '"So am I. It doesn\'t do anything, but you have to keep it up."' },
    ] },
    j6: { text: '"They came down the stairs in the end. They always do. I came out of that cellar and she didn\'t." He checks the hammer of the gun, which does not need checking. "I didn\'t know what I was going to do with my life until then. I was nine. It saved time."', opts: [
      { label: '"What was the song?"', aff: 4, trust: 3, reply: 'He opens his mouth, and shuts it. Then he hums it. It is about a goat. It is a very silly song, and he hums all of it.' },
      { label: '"And the soldiers?"', reply: '"First four names in the book," says Hellsing.' },
    ] },
    j7: { text: '"Anselm. He kept bees. And a woman who only ever told me she was called Nan." He has to stop for a moment. "Nobody\'s asked me that before. They ask me how I shot them."', opts: [
      { label: '"Anselm and Nan."', trust: 3, aff: 3, reply: '"Yes," says Hellsing. "That\'s right."' },
    ] },
    // ---------------- Betsy
    b1: { text: '"Betsy." He turns her so the light goes down the barrel. "Silver in the breech, silver in the shot, and a stock off an altar that didn\'t need it any more. She\'s been repaired so often I don\'t think there\'s any of the first one left. I haven\'t told her."', opts: [
      { label: '"Why Betsy?"', to: 'b2' },
      { label: '"Can I hold her?"', to: 'b3' },
      { label: '"What else do you carry?"', open: 'arms', to: 'a1' },
    ] },
    b2: { text: '"There was a gunsmith. She lent me the first one, on condition I brought it back." The corner of his mouth moves. "I brought it back in eleven pieces. She rebuilt it. I brought it back in nine. She said, \'You\'re improving.\' That went on for forty years. She was Betsy."', opts: [
      { label: '"You were fond of her."', aff: 3, to: 'b4' },
      { label: '"Forty years of broken guns."', reply: '"She charged me for every one," says Hellsing, with deep satisfaction.' },
    ] },
    b3: { text: (c) => (T(c) >= 40 ? 'He hands her over without a word. She weighs about as much as a calf. There is a dent in the stock, just where a cheek would go.\n\n"She likes you," says Hellsing. "She doesn\'t pull left for everybody."' : '"No," says Hellsing, very nicely.'), opts: [
      { label: 'Give her back carefully', when: (c) => T(c) >= 40, trust: 2, reply: '"Both hands. Well done. You\'d be amazed how many people don\'t."' },
      { label: '"Fair enough."', when: (c) => T(c) < 40, reply: '"It isn\'t you. She\'s shy."' },
    ] },
    b4: { text: '"She got old," he says. "I didn\'t. I used to come in by the back door so I wouldn\'t have to walk past the mirror in the shop with her." He runs a thumb along the plate, where the name is. "She cut that herself. She said, \'So you\'ll have to be careful with me.\' It hasn\'t helped much. But I do try."', opts: [
      { label: '"She\'d be glad you still have her."', aff: 4, trust: 3, reply: '"She\'d be furious about the state of the lock," says Hellsing, and smiles properly, teeth and all.' },
    ] },
    a1: { text: '"Absolution," he says, with a hand on the sword. "What she cuts stays cut. Good for things that knit. Mercy and Judgment are the pistols; Mercy\'s on the left. And the chains I got from a monastery, for doing them a favour." He considers. "They used to pray over them all night, every night. It\'s soaked in. Things don\'t like it. I don\'t like it."', opts: [
      { label: '"It burns you to hold them?"', to: 'a2' },
      { label: '"What was the favour?"', reply: '"The abbot," says Hellsing.' },
      { label: '"Why does Mercy go on the left?"', trust: 1, reply: '"I\'m slower on the left. It gives them a moment to say something."' },
    ] },
    a2: { text: 'He pulls off one glove. Across the palm there is a line of old white scars, in links.\n\n"Every time," he says. "I could wear thicker gloves. I thought about it. I think it ought to cost something, tying somebody up."', opts: [
      { label: '"That\'s a hard rule."', aff: 2, trust: 2, reply: '"It\'s an easy rule. It\'s hard gloves I couldn\'t get used to."' },
      { label: '"Get thicker gloves."', aff: 2, reply: '"You and Betsy would have got on," says Hellsing.' },
    ] },
    // ---------------- dying
    d1: { text: (c) => (chapter(c) >= 5 ? '"Quieter, these days," says Hellsing. "I haven\'t been down since we burned it. I\'m told they\'ve taken my name off the hook."' : '"Which time?" He settles back. "It\'s a road, and it goes downhill, and the light\'s the colour of a bruise. There\'s a desk. There\'s always a queue. And then somebody looks at my name, and sighs, and I wake up in a hedge."'), opts: [
      { label: '"Who sighs?"', when: (c) => chapter(c) < 5, to: 'd2' },
      { label: '"Doesn\'t it frighten you?"', to: 'd3' },
      { label: '"What is the first thing you do when you wake up?"', aff: 2, reply: '"Count my fingers," says Hellsing. "Then find my hat."' },
    ] },
    d2: { text: '"The one with the keys. He\'s got a face like a shut door. I\'ve known him longer than I\'ve known anybody. I don\'t know what he\'s called. I asked once. He wrote that down as well." He rubs his jaw. "I died so many times that they don\'t want me. That\'s what I always say. It gets a laugh."', opts: [
      { label: '"Is it true?"', trust: 1, reply: '"It gets a laugh," says Hellsing again, more slowly, and he does not say anything else for a bit.' },
      { label: '"It\'s a good line."', reply: '"I\'ve had time to work on it."' },
    ] },
    d3: { text: '"It hurts. You don\'t get used to that; people think you would." He watches a bird go over. "But frightened? You\'re frightened because there\'s one of you, and it stops. I\'ve lost that. I notice it\'s gone, the way you notice a tooth. I have to do sums, now, for things that you\'d just know."', opts: [
      { label: '"What sort of sums?"', to: 'd4' },
      { label: '"I could be frightened for you."', aff: 4, trust: 3, reply: 'Hellsing opens his mouth to say something clever. It does not come. "All right," he says.' },
    ] },
    d4: { text: '"Whether you\'d mind if I walked into a room first. You would, it turns out. So would I, if it was you." He looks faintly annoyed. "Took me forty years to work that one out, and I had to be told."', opts: [
      { label: '"Who told you?"', reply: '"It\'s on the gun," says Hellsing.' },
      { label: '"I\'d mind."', trust: 3, aff: 3, reply: '"Yes, well," he says. "I\'ve written it down."' },
    ] },
    // ---------------- thirst
    t1: { text: '"Every day." He does not look away when he says it. "It isn\'t like wanting a drink. It\'s like somebody in the next room, being reasonable, all day long. \'Just that one. He beats his dog. Nobody would miss him.\'"', opts: [
      { label: '"What do you say to it?"', to: 't2' },
      { label: '"What do you do about it?"', to: 't3' },
      { label: 'Hold out your wrist', when: (c) => !c.undead, to: 't4' },
    ] },
    t2: { text: '"\'No, thank you.\' It\'s important to be polite. The day I start shouting at it, it\'s in the same room as me."', opts: [
      { label: '"And if you did say yes?"', open: 'eclipse', reply: '"Then somebody would come after me," says Hellsing, "with a hat, and a gun, and a book. I\'ve met him. I shave him every morning."' },
      { label: '"You\'re a strong man."', aff: 2, reply: '"I\'m a stubborn one. It\'s cheaper to run."' },
    ] },
    t3: { text: '"Butchers. There\'s an apothecary in E-Rantel who thinks I make sausages." He taps the red stone at his collar. "And this. It\'s older than I am. It doesn\'t take the thirst away. It keeps it so I can hear myself over it."', opts: [
      { label: '"Where did you get it?"', open: 'mother', to: 't5' },
      { label: '"What if you lost it?"', trust: 1, reply: '"I\'d ask you to walk about ten paces behind me," says Hellsing, "and not hum."' },
    ] },
    t4: { text: 'He is very still. For a moment there is nobody behind his eyes at all. Then he takes hold of your sleeve, and pulls it down over your wrist, and buttons it.\n\n"Don\'t ever do that again," says Hellsing. His voice is not quite his own. "Not because I\'d stop you. Because you meant it."', opts: [
      { label: '"I\'m sorry."', trust: 4, aff: 3, reply: '"Don\'t be. It\'s the nicest thing anybody\'s tried to do to me since the war." He does not say which war.' },
      { label: '"I trust you."', trust: 5, aff: 5, reply: '"I know," he says. "It\'s a dreadful thing to do to a person. Give me a minute."' },
    ] },
    t5: { text: '"My mother had it made. She sold the house." He closes his hand over it. "I was eleven. I thought we were going on a journey."', opts: [
      { label: '"She must have loved you a great deal."', aff: 3, trust: 2, reply: '"She was frightened of me," says Hellsing, "and she sold the house. Yes. I think that\'s what it is."' },
    ] },
    // ---------------- his parents
    m1: { text: '"She painted shop signs. She had a good steady hand, and she couldn\'t spell." He has taken his glasses off to say it. His eyes are redder than you had thought. "He was passing through. I mean that he passed through about once every eight years. He\'d bring me a book."', opts: [
      { label: '"A vampire who brought you books?"', to: 'm2' },
      { label: '"What did she tell you about him?"', to: 'm3' },
    ] },
    m2: { text: '"He was very well read. He had lovely manners. He\'d ask about my lessons." He folds the glasses. "And there\'d be a funeral in the next village. Every time. I was twelve before I put the one next to the other."', opts: [
      { label: '"What did you do?"', to: 'm4' },
      { label: '"You were a child."', aff: 2, to: 'm4' },
    ] },
    m3: { text: '"The truth. That he was charming, and that he\'d never lied to her, and that she\'d never asked him the right question." A pause. "She set a place for him at supper, every night, in case. I used to think it was love. Then I got older and I thought it was so she\'d hear the chair."', opts: [
      { label: '"Which was it?"', reply: '"I\'ve had three hundred years on it," says Hellsing. "Both."' },
      { label: '"And when you worked it out?"', to: 'm4' },
    ] },
    m4: { text: '"I waited for him. Eight years. I was very patient. I got the bees\' wax for the candles, and I got the silver, and I read every book he\'d ever given me, twice, in case there was anything in them about it." He puts the glasses back on. "There was, too. He\'d underlined it."', opts: [
      { label: '"He wanted you to?"', to: 'm5' },
      { label: '"You don\'t have to tell me the rest."', trust: 4, aff: 3, reply: '"No," he agrees, a good deal lighter. "There isn\'t much rest."' },
    ] },
    m5: { text: '"He came in, and he hung up his hat, and he looked at what I had in my hand. He said, \'Oh, good.\'" Hellsing turns the black hat over, and looks into the crown of it. "It\'s a decent hat. I\'ve had the band changed."', opts: [
      { label: 'Sit with him a while', aff: 5, trust: 5, reply: 'You sit. He does not say anything else about it, then or later. But when you get up, he gets up too, and walks on your side of the road.' },
    ] },
    // ---------------- Eclipse Form
    e1: { text: '"You\'ll have seen the moon go black in front of the sun. All the birds stop." He is choosing the words. "It\'s like that. I\'m still there. I\'m only behind something. And it\'s so easy, and I\'m so quick, and I haven\'t a single doubt in my head."', opts: [
      { label: '"That sounds useful."', to: 'e2' },
      { label: '"That sounds terrible."', trust: 2, to: 'e3' },
    ] },
    e2: { text: '"It is. That\'s the worst of it. I\'ve put down things that would have eaten a town." He holds up one hand, all five fingers. "I count. Five breaths, about. It burns me the whole time. Anything holy goes in like a hot nail, and afterwards I couldn\'t fight off a goose. If I ever stop counting, it isn\'t me who\'s stopped."', opts: [
      { label: '"I\'ll count with you."', aff: 3, trust: 3, reply: '"Out loud, please," says Hellsing. "It hates that."' },
      { label: '"And if somebody\'s standing too near?"', reply: '"Then I hope I\'ve got the pendant on. Don\'t stand near me, afterwards. Not for a moment or two. I\'ll tell you when."' },
    ] },
    e3: { text: '"It isn\'t, though. You\'d think it would be." He is quiet. "It\'s the only time I\'m not tired. That\'s what frightens me. Not the teeth."', opts: [
      { label: '"You could rest without it."', aff: 3, trust: 2, reply: '"People keep telling me that," says Hellsing. "All of them had beds."' },
    ] },
    // ---------------- you
    y1: { text: (c) => { const k = c.S.player.karma || 0; return k <= -100 ? '"You\'re good company," says Hellsing, "and I\'ve got a page with your name at the top." He does not smile. "It\'s in pencil. I\'d like to keep it in pencil."' : k >= 100 ? '"You stop for people. I\'ve been watching. You\'ve been late to two things this week because somebody\'s cart was stuck." He sounds as though he is reading it off a label. "It\'s a bad habit. You\'ll never get rich."' : '"I haven\'t finished," says Hellsing. "You\'re careful with your back, and careless with your purse. You\'re kinder when you think nobody\'s looking, which is the right way round. That\'s as far as I\'ve got."'; }, opts: [
      { label: '"Is there anything I should change?"', to: 'y2' },
      { label: '"And what do I write about you?"', to: 'y3' },
    ] },
    y2: { text: (c) => (c.S.crimes?.length ? '"You could stop doing things that end up on posters." He says it without heat. "I can read, you know."' : '"Eat something. And look up more. Nobody ever looks up."'), opts: [
      { label: '"I\'ll try."', trust: 1, reply: '"That\'s all anyone does."' },
    ] },
    y3: { text: '"Tall. Punctual. Died well." He thinks about it. "No. Put \'tried\'. I\'d like that better."', opts: [
      { label: '"I\'ll put \'good with bees\'."', aff: 4, reply: 'It takes him by surprise. He laughs: one short bark, like a dog that has been let in.' },
      { label: '"\'Tried\' it is."', aff: 2, trust: 2, reply: '"Good hand, please. No spelling mistakes."' },
    ] },
    // ---------------- the Sorcerer King
    k1: { text: (c) => (c.arc('kingdom_falls') ? '"He killed a country," says Hellsing. "I walked through it. I\'ve run out of anything to say about it that isn\'t a number."' : c.arc('massacre') ? '"I was at the Plains, after. I\'ve laid a lot of people out. I\'ve never had to stop because I couldn\'t find anywhere to put my feet." Then, unwillingly: "And his streets are safe, and his dead don\'t bite. I don\'t know. I\'m still reading."' : '"A dead man with a crown. I\'ve met a few. They don\'t generally pave the roads."'), opts: [
      { label: '"Would you fight him?"', to: 'k2' },
      { label: '"I serve him."', when: (c) => c.servant, to: 'k3' },
    ] },
    k2: { text: '"For what? For being dead?" He shakes his head. "For what he\'s done, I\'d have to win. If I lose, he doesn\'t swat me. He swats whoever was standing nearest. So I\'d want to be very sure, and I\'d want to be very far from anyone I liked."', opts: [
      { label: '"That\'s not a no."', reply: '"No," says Hellsing. "It isn\'t."' },
      { label: '"Stay out of his way."', trust: 1, reply: '"I\'m three hundred years old. That\'s how."' },
    ] },
    k3: { text: 'He looks at you for quite a while.\n\n"Then you\'re well placed," he says. "When he\'s about to do a thing, you\'ll hear of it before I do. I\'m not asking you to do anything about it. I\'m asking you to notice whether you want to."', opts: [
      { label: '"I\'ll think about it."', trust: 3, reply: '"That\'s all I meant."' },
      { label: '"He is not what you think."', reply: '"I hope so," says Hellsing, and it sounds as if he does.' },
    ] },
    // ---------------- on the road
    r1: { text: '"You talk in your sleep," says Hellsing. "I sit up, you see. I\'ve heard all about the ducks."', opts: [
      { label: '"What ducks?"', to: 'r2' },
      { label: '"You watch us sleep?"', to: 'r3' },
    ] },
    r2: { text: '"I don\'t like to say. You were very upset." His face gives away nothing at all. "It came right in the end. I think you were made their king."', opts: [
      { label: '"You\'re making this up."', aff: 3, reply: '"Long live the king," says Hellsing.' },
      { label: 'Say nothing, with dignity', aff: 2, reply: 'He makes a small quacking noise about an hour later, when you have forgotten all about it.' },
    ] },
    r3: { text: '"I watch the dark. You\'re just in front of it." He pulls his collar up. "It\'s different, sitting up for somebody. I\'d forgotten. It goes faster."', opts: [
      { label: '"Thank you for sitting up."', aff: 4, trust: 3, reply: '"I don\'t sleep," he says. "It isn\'t a kindness." And then, quite a lot later: "You\'re welcome."' },
    ] },
    // ---------------- after the Tally
    f1: { text: '"I don\'t know." He says it as if he had found a coin in an old coat. "I\'ve never had a day that wasn\'t owed to somebody. I thought I might go and see the families. The ones in the book. I\'d knock. I haven\'t worked out what comes after knocking."', opts: [
      { label: '"I\'ll come with you."', aff: 5, trust: 5, reply: '"You needn\'t say anything," says Hellsing. "Just stand there. You\'ve got a good face for a doorway."' },
      { label: '"Tell them their names were read out."', aff: 4, trust: 4, reply: 'He nods slowly. "Every one," he says. "Out loud. Till it got light. Yes. I can say that."' },
      { label: '"And after that?"', to: 'f2' },
    ] },
    f2: { text: '"After that there\'s still something in every wood that thinks people are food." He settles the hat. "I haven\'t given up work. I\'ve just started going home from it."', opts: [
      { label: '"Home where?"', aff: 3, reply: '"I\'m looking," says Hellsing. "I\'ve got it down to somewhere with a chair."' },
    ] },
  },
};

// "What do you make of Hellsing?", for whoever of the story's people has run into him (data/hunter.js MEETS).
// [who, topics' first node, nodes]: joined onto their own trees.
const met = (id) => (c) => !!how(c, id);
const ASK = { id: 'hellsing', label: '"Have you met a man called Hellsing?"', to: 'hs1' };
export const OF_HELLSING = {
  evileye: { when: met('evileye'), nodes: {
    hs1: { text: (c) => ({ drawn: '"The man in the hat." The mask is quite still. "He looked at me, and I looked at him, and each of us knew precisely what the other had for a heart. Neither of us enjoyed it."', truce: '"He said that if I ever became what people think I am, he would come and end it." A pause. "People have been kind to me before. It has never been so practical."' })[how(c, 'evileye')] || '"We sat on a roof." She seems to consider that a full account. "He does not chatter. I approve of him."', opts: [
      { label: '"Do you trust him?"', to: 'hs2' }, { label: '"He speaks well of you."', aff: 3, reply: '"Hmph." The mask turns away. It takes her a moment too long to turn it back.' }] },
    hs2: { text: '"I trust what he is afraid of," says Evileye. "It is the same thing that I am afraid of. He keeps his in a pendant, and I keep mine behind a mask."', opts: [{ label: '"That is honest of you."', aff: 2, reply: '"I am two and a half centuries old. I have run out of the other thing."' }] },
  } },
  sebas: { when: met('sebas'), nodes: {
    hs1: { text: (c) => (how(c, 'sebas') === 'door' ? '"He held a door for me." Sebas is silent a moment. "I was carrying someone. He did not ask who I was, or whom I serve. He looked at her, and he looked at me, and he held the door. I have not forgotten it."' : '"We passed one another in the street. There was some small unpleasantness with a flower seller, already concluded." The faintest inclination of the head. "He bows correctly. It is rarer than you would think."'), opts: [
      { label: '"He hunts things like you."', to: 'hs2' }, { label: '"He respects you."', aff: 2, reply: '"Then I shall endeavour to go on deserving it."' }] },
    hs2: { text: '"He hunts those who prey upon the helpless," says Sebas. "I am a butler. I do not anticipate any difficulty." And then, with great gentleness: "Were he ever to raise his hand against the master, I would be obliged to stop him. I should be sorry for it."', opts: [{ label: '"So would I."', aff: 2, reply: '"Then let us both hope for quiet evenings."' }] },
  } },
  lupusregina: { when: met('lupusregina'), nodes: {
    hs1: { text: (c) => (how(c, 'lupusregina') === 'roof' ? '"The staring man!" Lupusregina claps her hands. "He sat on a roof and stared at me all night! And I stared at him! Neither of us did anything! It was the best night I\'ve had in months~"' : '"The staring man! I carried a bucket for a granny. Two buckets! And he watched me the whole time, waiting for me to do something." She giggles. "I didn\'t! He looked so disappointed. No. Relieved? They\'re so close together on that one."'), opts: [
      { label: '"He knows what you are."', to: 'hs2' }, { label: '"Leave him alone."', reply: '"But he\'s got such a good nose," says Lupusregina, wistfully.' }] },
    hs2: { text: '"Of course he does. I know what he is too." The smile does not change at all. "He smells like a grave with the lid off. I wonder how many times he gets up. Don\'t you wonder? I wonder."', opts: [{ label: '"Don\'t."', reply: '"I\'m only wondering~"' }] },
  } },
  momon: { when: met('momon'), nodes: {
    hs1: { text: '"The hunter." The black helm turns a little toward the window. "He stood across the street from me one night for the better part of an hour, with a loaded gun, and decided not to use it. I found that I respected both halves of that."', opts: [
      { label: '"What did he want?"', to: 'hs2' }, { label: '"Were you worried?"', reply: '"No," says Momon. Then, as if it surprises him: "Interested."' }] },
    hs2: { text: '"To know whether the people asleep behind me were safe." A pause inside the armour. "It is a fair question. I would think less of a man who did not ask it."', opts: [] },
  } },
  ainz: { when: met('ainz'), nodes: {
    hs1: { text: (c) => ({ offer: '"I offered him a generous sum for a small quantity of his blood. He declined." One bony finger taps the arm of the throne. "He was polite. He was also calculating, the entire time, how he would kill me, and arriving at the correct answer. I enjoyed the conversation."', sworn: '"He walks my roads and moves people off them." The red lights do not flicker. "He has broken no law of mine. If he comes here with a gun, I will know what to do with him. Until then, I have a hunter who keeps vermin from my subjects, and I do not have to pay him."' })[how(c, 'ainz')] || '"A dhampir came to look at my city. He counted the death knights, and bought a loaf of bread, and asked the baker whether anyone had made her smile at him." A dry sound. "I am told she threw a second loaf at him. I consider that a success."', opts: [
      { label: '"Is he a danger to the Tomb?"', to: 'hs2' }, { label: '"He cannot be killed."', to: 'hs3' }] },
    hs2: { text: '"By himself? No. But a man who gets up again has time to learn, and I respect anyone who learns." He considers. "I have given instructions that he is not to be harmed for sport. That is a waste. Shalltear took it rather hard."', opts: [] },
    hs3: { text: '"Everything can be killed. It is a question of how often one is prepared to do it." The jaw moves in what may be amusement. "He would bore me before I ran out of ways. Do not tell him so. He would take it for a compliment."', opts: [] },
  } },
  shalltear: { when: met('shalltear'), nodes: {
    hs1: { text: (c) => ({ dawn: '"The mongrel!" Her eyes light up. "He would not lie down, de arinsu! I put him down again and again, and he would get up, and fix his hat! His HAT!" She fans herself. "I was having such a lovely time, and then it was morning."' })[how(c, 'shalltear')] || 'The parasol stops turning. "A man in a black hat," says Shalltear, slowly. "In the woods. There is a hole in those nights, de arinsu. I am told that I was hunting, and I do not remember what. There was something that tasted like dust and candles..." She shakes herself. "It is not a hole I like to stand near."', opts: [
      { label: '"He is half a vampire."', to: 'hs2' }, { label: '"He is still alive."', reply: '"Is he?" She licks one tooth, thoughtfully. "How rude of him."' }] },
    hs2: { text: '"Half!" Shalltear is shocked. "One does not do it by halves, de arinsu. It is like wearing one shoe." She thinks. "Although Peroroncino-sama did once say that a tragic half-blood with silver hair was a classic." A pause. "I shall have to be polite to him. How tiresome."', opts: [] },
  } },
  enri: { when: met('enri'), nodes: {
    hs1: { text: '"With the hat? He came to see about our goblins." Enri starts to laugh. "He had his gun out. And Jugem looked at him and said he looked thin, and they sat him down and gave him soup. He ate two bowls. He said he couldn\'t taste it and that it was very good."', opts: [
      { label: '"Were you frightened of him?"', to: 'hs2' }, { label: '"He was impressed by you."', aff: 2, reply: '"By me? I only told them to wash the bowl."' }] },
    hs2: { text: '"For a moment." She thinks about it. "Then he asked Nemu if she\'d like to hold his hat. You can\'t be frightened of someone after that. It came down to her chin."', opts: [] },
  } },
  gazef: { when: met('gazef'), nodes: {
    hs1: { text: '"I stood him a drink." Gazef turns his cup round. "Six roads he\'s made safe this year, and nobody sent him, and nobody paid him. I have three hundred men, and a banner, and I made four safe. I thought that I ought to shake his hand."', opts: [
      { label: '"You know that he is half a vampire?"', to: 'hs2' }, { label: '"What did you talk about?"', reply: '"Boots, mostly," says Gazef. "He knows a great deal about boots."' }] },
    hs2: { text: '"The gate told me. I was a farmer\'s boy who had no business at court; the gate told them that, too." He shrugs, and the armour creaks. "I watched what he did with his hands when a child ran into him. That told me the rest."', opts: [{ label: '"You judge like he does."', aff: 3, reply: '"Then he and I will get on," says Gazef, "for as long as I last."' }] },
  } },
  remedios: { when: met('remedios'), nodes: {
    hs1: { text: (c) => (how(c, 'remedios') === 'half' ? '"Him." Remedios scowls. "He brought back eleven of our people. He has fangs. You can\'t have both!" Her hand opens and shuts on her sword. "Kelart says you can. I still don\'t see how."' : '"The one with teeth? I had him in a cell. I went to ask Kelart whether he was a man or a monster, and when I got back there was nobody in it, and he\'d folded the blanket." It is the blanket that seems to bother her.'), opts: [
      { label: '"He protects people."', to: 'hs2' }, { label: '"Would you arrest him again?"', reply: '"Yes," says Remedios at once. Then, "I\'d ask him about the eleven first."' }] },
    hs2: { text: '"I know!" says Remedios Custodio, in real distress. "That\'s what makes it so difficult!"', opts: [] },
  } },
  neia: { when: (c) => how(c, 'remedios') === 'half', nodes: {
    hs1: { text: '"He brought eleven people home," says Neia. "Nobody would look at him. So I thanked him. He took off his hat and said that somebody had better tell me my eyes were nothing to be sorry for, and that he\'d had his for three hundred years." She touches the corner of one. "It was a strange thing to say. I think about it a lot."', opts: [
      { label: '"He was right."', aff: 3, to: 'hs2' }, { label: '"He asks after you."', aff: 2, reply: 'Neia glares at you, scarlet. That is only what her face does.' }] },
    hs2: { text: '"He said that people decide what a face means before they know what it\'s for." She draws herself up a little. "So I\'ve decided what mine is for."', opts: [] },
  } },
  brain: { when: met('brain'), nodes: {
    hs1: { text: '"I cut his head half off," says Brain. "Best draw of my life. He sat up, put it straight, and said, \'That was very good. Can you do it from the left?\'" He looks into the fire. "I couldn\'t do it from the left. I can now."', opts: [
      { label: '"Were you frightened?"', to: 'hs2' }, { label: '"He liked you."', aff: 2, reply: '"He\'s got a strange way of picking friends," says Brain. "So have you."' }] },
    hs2: { text: '"For about as long as it takes to laugh. Then I thought: there\'s a man I can practise on properly." He goes back to the stone. "He told me I was going to break my heart on something. I said I hadn\'t got one. He said that\'d make it worse."', opts: [] },
  } },
  clementine: { when: met('clementine'), nodes: {
    hs1: { text: '"The one whose eye grows back?" Clementine sighs with pure happiness. "I did it three times. It goes pop, and then it\'s all milky, and then it\'s just looking at you again, all disappointed. I\'ve never been looked at like that by the same eye twice."', opts: [
      { label: '"He will come for you, one day."', to: 'hs2' }, { label: '"You\'re not to do that to him again."', reply: '"You never let me have anything nice," says Clementine.' }] },
    hs2: { text: '"I know," she says. "He told me. He told me what day it\'d be, if I did one more. He was so calm about it." For a moment the smile isn\'t doing anything. "I haven\'t done one more. Isn\'t that funny?"', opts: [] },
  } },
};
// Joined onto the trees of data/convos.js.
export function joinHunter(CONVOS) {
  CONVOS.hellsing = HELLSING;
  for (const [id, { when, nodes }] of Object.entries(OF_HELLSING)) {
    const C = CONVOS[id]; if (!C) continue;
    C.topics.push({ ...ASK, when }); Object.assign(C.nodes, nodes);
  }
}
