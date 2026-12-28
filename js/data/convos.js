// Conversations with the story's people: topics, each a small tree of back-and-forth (game/convo.js runs them).
//
// A character: { open: their line when you sit down to talk, topics: [...], nodes: {...} }
// A topic:     { id, label, to: first node, when?(c), need?(c) → reason it is not open yet, locked?: opened by talk }
// A node:      { text: string | (c) => string, opts: [...] }
// An option:   { label, to?: next node (none: back to the topics, with `reply` said first), when?(c),
//                aff?, trust?, fear?, mem?, karma?, flag?, journal?, open?: 'topic' | 'who:topic',
//                check?: { name, attr, skill, base, pass, fail, win?, lose? } }
// Effects apply once, ever; a check is rolled once and stays as it fell. c is game/convo.js ctxOf.
//
// The facts each of them knows are the books' (README "Deeper conversations" lists them, with sources); every word they
// say is this game's own.
import { joinHunter } from './convos_hunter.js';
import { joinSorcerers } from './convos_jujutsu.js';
import { armed } from '../rpg/nazarick.js'; // has Ainz handed his Guardians the guild's World Items?

const notYet = (c, aff, why = 'you don\'t know each other well enough yet') => (c.aff < aff ? why : null);

export const CONVOS = {
  // ------------------------------------------------------------------ Carne Village
  enri: {
    open: (c) => `Enri wipes her hands on her apron. "Is something the matter?"`,
    topics: [
      { id: 'family', label: '"Your family..."', to: 'fam', when: (c) => c.f('carne.raided') && !c.f('carne.emmots') },
      { id: 'saved', label: '"Your parents are well?"', to: 'saved', when: (c) => c.f('carne.emmots') },
      { id: 'goblins', label: '"These goblins of yours..."', to: 'gob', when: (c) => c.f('carne.goblins') },
      { id: 'nfirea', label: '"About Nfirea..."', to: 'nf', when: (c) => c.alive('nfirea'), need: (c) => notYet(c, 15) },
      { id: 'village', label: '"How is Carne doing?"', to: 'vil', when: (c) => c.f('carne.raided') },
    ],
    nodes: {
      fam: { text: `"Father went to the door to hold them so we could run. Mother..." She stops. "Nemu and I ran for the trees. A knight caught us at the edge of the forest. And then the black thing came out of the air."`, opts: [
        { label: '"I\'m sorry. Nobody should have to see that."', to: 'fam_kind', aff: 3 },
        { label: '"The black thing?"', to: 'fam_ainz' },
        { label: '"At least you two are alive."', to: 'fam_alive' },
      ] },
      fam_alive: { text: `"At least." She says it back to you flatly, and then lets it go. "You're right. I know you're right. I tell myself so every morning."`, opts: [
        { label: '"That came out wrong. I\'m sorry."', to: 'fam_kind', aff: 2 },
        { label: '"Does it help?"', reply: `"Some mornings." She goes back to her work.` },
      ] },
      fam_kind: { text: `"Thank you." She looks out at the field. "I keep thinking I should have done something. I can't even lift a sword. I can lift a sack of grain. That's all."`, opts: [
        { label: '"You kept Nemu alive. That was something."', to: 'fam_nemu', aff: 3, trust: 2 },
        { label: '"Then learn. I could show you how to hold one."', to: 'fam_learn', when: (c) => c.lvl >= 3, aff: 2 },
      ] },
      fam_nemu: { text: `"...Yes. I did, didn't I." It is the first smile you have seen on her. "She asks when Mother is coming back. I tell her the truth now. I tried lying, the first night. She knew."`, opts: [
        { label: '"She sounds braver than either of us."', aff: 2, reply: `"She is. Don't you dare tell her, she'll be unbearable." Enri laughs, and wipes her eyes, and laughs again.` },
      ] },
      fam_learn: { text: `"Me? With a sword?" She looks at her hands as though they belonged to somebody else. "...Show me how you stand, then. Not today. But show me."`, opts: [
        { label: '"Feet apart. Weight forward. Like that."', aff: 2, journal: 'Showed Enri Emmot how to stand with a blade.', reply: `She copies you, frowning, and then again until it looks less like copying. "Like this?" It almost does.` },
      ] },
      fam_ainz: { text: `"Lord Ainz Ooal Gown." She says the name carefully, like something that might break. "A great magic caster, in a mask. At his word a monster came out of the air and cut a knight in two." A breath. "He gave me two little horns. He said if we were ever in danger again, to blow one."`, opts: [
        { label: '"What do you think he is?"', to: 'fam_what' },
        { label: '"Have you blown one?"', when: (c) => !c.f('carne.goblins'), reply: `"Not yet. I keep them under my pillow." She flushes. "Is that silly?"` },
        { label: '"And when you blew one..."', when: (c) => c.f('carne.goblins'), open: 'goblins', reply: `"Goblins," she says faintly. "A whole troop of them. Ask me about them some time. I'm still not sure what happened."` },
      ] },
      fam_what: { text: `"I don't know. A good person, I think." She hesitates. "His hands... I only saw them for a moment, under the sleeves. They weren't like ours." She looks straight at you. "Does it matter? He saved us. Nobody else came."`, opts: [
        { label: '"No. It doesn\'t matter."', aff: 2, reply: `"No," she agrees, more firmly, as if you had settled something for her.` },
        { label: '"It might matter a great deal, one day."', trust: 2, reply: `"Then I hope I never find out." She means it.` },
        { label: '"Nobody else came. Remember that, when people tell you to fear his kind. Or mine."', when: (c) => c.monster, aff: 4, trust: 3, reply: `"...I'll remember." She looks at you a while longer, at whatever you are. She does not step back.` },
      ] },
      saved: { text: `"They're well. Father's back in the field and Mother scolds him for it." She takes your hand in both of hers, quickly, and lets go. "If you hadn't been here that day... I think about it at night. I try not to."`, opts: [
        { label: '"Then don\'t. They\'re here."', aff: 2, to: 'saved2' },
        { label: '"Anyone would have done it."', to: 'saved2' },
      ] },
      saved2: { text: `"Not anyone. The knights were people too." She shakes her head. "Nemu tells everybody you're a hero out of a story. You'll have to put up with it, I'm afraid."`, opts: [
        { label: '"I\'ll try to live up to it."', aff: 2, reply: `"Don't try too hard. Heroes in stories don't come home."` },
      ] },
      gob: { text: `"Jugem and the others came out of the horn, all bowing, calling me their mistress." She covers her face. "I didn't know what to do. So I gave them dinner."`, opts: [
        { label: '"That seems like the right start."', to: 'gob2', aff: 1 },
        { label: '"Goblins are monsters. Aren\'t you afraid of them?"', to: 'gob_fear' },
      ] },
      gob2: { text: `"They work harder than anyone. Jugem keeps the night watch, and the archers bring back rabbits for everyone. The village was terrified of them at first." A small smile. "Now the children follow them about."`, opts: [
        { label: '"And you lead them."', to: 'gob_lead' },
        { label: '"Will they stay?"', reply: `"They say they're mine for as long as I live. I asked them not to put it like that."` },
        { label: '"Could I watch them drill?"', scene: 'talk_drill' },
      ] },
      gob_lead: { text: `"I don't lead anything! I just... tell them what needs doing, and they do it." She frowns at you. "Is that leading?"`, opts: [
        { label: '"That\'s exactly what leading is."', aff: 3, reply: `"Oh no," Enri says. But she is standing a little straighter.` },
        { label: '"Something like it."', reply: `"Something like it," she repeats, and seems to prefer that.` },
      ] },
      gob_fear: { text: `"I was. For about a day." She shrugs. "Then one of them carried old Morga's firewood all the way home and wouldn't take anything for it. It's hard to stay afraid of someone who does that."`, opts: [
        { label: '"People can be worse than monsters."', aff: 2, reply: `"The knights who came here were people." She says it without any heat at all.` },
        { label: '"Be careful all the same."', reply: `"I am careful. That's why there are so many of them."` },
      ] },
      nf: { text: `"Nfirea?" Enri goes pink. "He's my friend. Since we were little. He comes out from E-Rantel for herbs, and he always stays a day longer than the herbs need."`, opts: [
        { label: '"Only a friend?"', to: 'nf2' },
        { label: '"He must really like the herbs."', to: 'nf_tease' },
      ] },
      nf_tease: { text: `"They're very good herbs." Enri tries to look stern and gives up halfway. "...What are you trying to say?"`, opts: [
        { label: '"Only what you said: a day longer than the herbs need."', to: 'nf3' },
      ] },
      nf2: { text: `"Of course only a friend! What else would he..." She stops. "...Do you think he...?"`, opts: [
        { label: '"I think he stays a day longer than the herbs need."', aff: 2, to: 'nf3' },
        { label: '"No idea. Ask him."', reply: `"I couldn't! What would I even say?"` },
      ] },
      nf3: { text: `"Oh." She sits down on the fence rail. "Oh. I always thought he just liked the herbs." A long pause. "He's very clever, you know. Cleverer than anybody in Carne. He could have any girl in the city."`, opts: [
        { label: '"He doesn\'t seem to want one."', aff: 3, open: 'nfirea:enri', reply: `Enri says nothing at all for a long while. Then she goes back to work, and after a bit she is humming.` },
        { label: '"Maybe he will, if you wait too long."', aff: -1, open: 'nfirea:enri', reply: `"That's mean." But she looks thoughtful, and toward the E-Rantel road.` },
      ] },
      vil: { text: (c) => c.f('carne.palisade') || c.f('carne.rebuilt') ? `"Better. We've a wall now, of sorts, and the goblins keep the watch. The burnt houses are coming down and new ones going up." She looks around. "It doesn't feel like the same village. I can't decide if that's bad."` : `"We buried twenty-odd people in a week. The fields don't care; they still want working." She pushes her hair back. "Everyone does what they can. It isn't much."`, opts: [
        { label: '"What does it need most?"', to: 'vil2' },
        { label: '"You\'ve all done well."', aff: 1, reply: `"We've all done what we had to." But she looks pleased.` },
      ] },
      vil2: { text: `"People. Hands. We lost too many of the men." She hesitates. "And a reason to think it won't happen again. The Kingdom didn't come until it was over. If it hadn't been for Lord Ainz..."`, opts: [
        { label: '"Then Carne has to look after itself."', trust: 2, reply: `"Yes," she says slowly, as if hearing it for the first time. "Yes, I suppose it does."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the Bareare apothecary
  nfirea: {
    open: (c) => `"Ah — hello." Nfirea pushes his fringe out of his eyes, and lets it fall back.`,
    topics: [
      { id: 'talent', label: '"They say you have a Talent."', to: 't1' },
      { id: 'potion', label: '"Potions that don\'t go blue?"', to: 'p1', locked: true },
      { id: 'red', label: '"This red potion everyone talks about..."', to: 'p1', when: (c) => c.f('brita.redpotion') && !c.other('nfirea').open.includes('potion') },
      { id: 'enri', label: '"Enri said something about you."', to: 'e1', locked: true },
      { id: 'taken', label: '"The night they took you..."', to: 'k1', when: (c) => c.f('nfirea.kept') || c.arc('dance_of_death') },
    ],
    nodes: {
      t1: { text: `"I can use any magic item. Any at all, even ones made for other races, or for kinds of caster I'm not." He shrugs. "It sounds grander than it is. Mostly it means people want to borrow me."`, opts: [
        { label: '"Borrow you?"', to: 't2' },
        { label: '"That sounds dangerous. For you."', to: 't3', aff: 2 },
      ] },
      t2: { text: `"Nobles who want to try an item they can't use themselves. Collectors. Grandmother says one day somebody will want to borrow me without asking."`, opts: [
        { label: '"Then be careful."', trust: 2, to: 't3' },
        { label: '"Could you use anything? A god\'s weapon?"', to: 't2b' },
      ] },
      t2b: { text: `"In theory." He looks uncomfortable. "Using a thing and surviving it aren't the same. My Talent opens the door. It doesn't promise anything about what's behind it."`, opts: [
        { label: '"Then be careful."', trust: 2, to: 't3' },
      ] },
      t3: { text: `"Grandmother says that too." He smiles. "I mostly make potions. There's no Talent for that, just work. I'm trying to make a better one — a potion that doesn't go blue."`, opts: [
        { label: '"Don\'t they all go blue?"', open: 'potion', to: 'p1' },
        { label: '"Could I try making one?"', scene: 'talk_brew' },
      ] },
      p1: { text: `"Every healing potion in the world is blue. It's the herbs, and the magic binding them; and blue ones lose their strength as they age." His eyes go bright. "But there's a red one in town. A real one. Grandmother has seen it. A potion that is simply finished when it's made, the way the old stories say the gods' blood was."`, opts: [
        { label: '"The gods\' blood?"', to: 'p2' },
        { label: '"Where did it come from?"', to: 'p3', when: (c) => c.f('brita.redpotion') },
      ] },
      p2: { text: `"An old saying. True potions are red, the colour of the gods' blood. Ours are blue because we can't make true ones; we make the best we can, and it fades." He spreads his hands. "Two hundred years of alchemists, and none of us has made red."`, opts: [
        { label: '"Maybe you\'ll be the first."', aff: 3, to: 'p4' },
        { label: '"Maybe it can\'t be done."', reply: `"Maybe. Grandmother says that too. Then she goes back to the workbench."` },
      ] },
      p3: { text: `"A copper-plate warrior gave it to Brita at the inn. Momon, the one in black armour." He frowns. "Who carries a potion like that, and gives it away to pay for a broken bottle?"`, opts: [
        { label: '"Someone who has a lot of them."', to: 'p3b' },
        { label: '"Someone from very far away."', to: 'p3b' },
      ] },
      p3b: { text: `"That's what frightens Grandmother. Not the potion: whoever made it." He looks along the shelves of blue bottles. "...I'd still like to meet them."`, opts: [
        { label: '"Maybe you\'ll make one yourself, first."', aff: 2, to: 'p4' },
      ] },
      p4: { text: `"I would give anything for that." He says it quietly, and you believe him. "Anything at all."`, opts: [
        { label: '"Show me how you work."', scene: 'talk_brew' },
      ] },
      e1: { text: `"Enri? About me?" He goes very still. "What did she say?"`, opts: [
        { label: '"That you stay a day longer than the herbs need."', to: 'e2' },
        { label: '"Nothing. I\'m teasing."', aff: -2, reply: `"Oh." He looks so disappointed that you almost feel bad.` },
      ] },
      e2: { text: `Nfirea goes red to the ears. "She noticed?" He sits down rather suddenly. "I'm not good at — I never know what to say to her. I talk about herbs. For hours. She must be bored to death."`, opts: [
        { label: '"Tell her the truth. That you come for her."', aff: 3, to: 'e3' },
        { label: '"She didn\'t sound bored."', aff: 1, to: 'e3' },
      ] },
      e3: { text: `"The truth." He says it like a man looking up at a cliff. "Next time. Next time I go to Carne, I'll tell her." A pause. "...Probably."`, opts: [
        { label: '"No \'probably\'."', aff: 2, flag: 'nfirea.courage', journal: 'Talked Nfirea Bareare into telling Enri Emmot how he feels, next time he goes to Carne.', reply: `"No probably," Nfirea agrees, faintly. He looks terrified, and happier than you have seen him.` },
      ] },
      k1: { text: (c) => c.f('nfirea.kept') ? `"You cut me loose in the street." He turns a pestle over in his hands. "I keep dreaming they didn't let go."` : `"They put a crown on my head. I don't remember much after that. Light. A great deal of screaming, some of it mine. Then Momon was there, and the crown was in pieces, and I could see again."`, opts: [
        { label: '"What did they want with you?"', to: 'k2' },
        { label: '"You\'re safe now."', aff: 2, to: 'k3' },
      ] },
      k2: { text: `"My Talent. With the Crown of Wisdom on, I could cast magic I've no right to touch. Khajit wanted a spell big enough to make the whole city a graveyard." He swallows. "Through me."`, opts: [
        { label: '"It wasn\'t your fault."', aff: 3, to: 'k3' },
        { label: '"Then your Talent is a weapon. Think about who knows of it."', trust: 3, to: 'k3' },
      ] },
      k3: { text: `"Grandmother wants us to leave the city. Somewhere quieter." A faint smile. "I suggested Carne. She said I'd suggest Carne if she suggested the bottom of a lake."`, opts: [
        { label: '"Carne would be lucky to have you."', aff: 1, reply: `"I hope Carne thinks so," he says, and you both know he means one person in it.` },
      ] },
    },
  },

  lizzie: {
    open: () => `"Well? Out with it."`,
    topics: [
      { id: 'boy', label: '"About Nfirea..."', to: 'l1', when: (c) => c.alive('nfirea') },
      { id: 'red', label: '"This red potion..."', to: 'r1', when: (c) => c.f('brita.redpotion') },
    ],
    nodes: {
      l1: { text: `"What about him?" The old woman's eyes narrow. "If you've come to borrow his Talent, the door is behind you."`, opts: [
        { label: '"No. I wanted to ask how he is."', aff: 2, to: 'l2' },
        { label: '"What would it cost?"', aff: -5, reply: `"More than you have. Get out." She means it, mostly.` },
      ] },
      l2: { text: `She looks you over again, longer. "He is a good boy. Too good. Too clever and too soft, and the whole world wants to put a harness on him." She stirs a pot that does not need stirring. "I raised him. I am what he has."`, opts: [
        { label: '"He\'s lucky to have you."', aff: 3, to: 'l3' },
        { label: '"And he\'s what you have."', trust: 3, to: 'l3' },
      ] },
      l3: { text: `"Hmph." But the corner of her mouth moves. "If anyone ever lays a finger on him I will boil them down for the lye." She does not sound as if she is joking. "Remember I said so."`, opts: [
        { label: '"I\'ll remember."', trust: 2, reply: `"See you do." She goes back to the pot, and this time it does need stirring.` },
      ] },
      r1: { text: `"You've heard, then." She sets down a bottle very carefully. "Third-tier magic and a lifetime at this bench, and I cannot make a potion that keeps. That one was red as heart's blood and it was not fading at all. Not at all."`, opts: [
        { label: '"What does it mean?"', to: 'r2' },
        { label: '"Are you afraid of it?"', to: 'r3' },
      ] },
      r2: { text: `"It means someone in this city has a thing the gods' own alchemists would have wept for, and hands it out to pay for broken bottles." She taps the counter. "Either they're a fool, or they have so many they don't care. I know which one frightens me."`, opts: [
        { label: '"Momon."', to: 'r3' },
      ] },
      r3: { text: `"I'm old, not stupid. Of course I'm afraid." She snorts. "And I'd give my right hand to know how it's made. Both at once, child. That is what being an alchemist is."`, opts: [] },
    },
  },

  // ------------------------------------------------------------------ E-Rantel
  brita: {
    open: () => `"What?" Brita doesn't look up from her mug.`,
    topics: [
      { id: 'potion', label: '"That red potion of yours..."', to: 'b1', when: (c) => c.f('brita.redpotion') },
      { id: 'cave', label: '"The bandits\' cave. You were there."', to: 'c1', when: (c) => c.arc('hideout_massacre'), need: (c) => notYet(c, 15, 'she won\'t talk about it to a stranger') },
    ],
    nodes: {
      b1: { text: `"The black-armour one. Momon. Some loudmouth stuck his foot out, Momon threw him across the room, and the idiot landed on my table and broke my potion. A month's savings." She taps the bottle at her belt. "So Momon gave me this."`, opts: [
        { label: '"Are you going to sell it?"', to: 'b2' },
        { label: '"Lucky you."', to: 'b3' },
      ] },
      b2: { text: `"Lizzie Bareare offered me a sum I won't say out loud." She shakes her head. "I didn't sell. Something tells me I'll need it more than the money."`, opts: [] },
      b3: { text: `"Lucky." She considers the word. "Everybody keeps saying that. Feels more like being looked at, if you want the truth. Like someone big noticed me."`, opts: [
        { label: '"Is that bad?"', reply: `"Ask me in a year." She drinks.` },
      ] },
      c1: { text: `"I don't talk about it." Her hand has gone to the red potion without her seeming to notice.`, opts: [
        { label: '"Please. I\'d like to understand."', check: { name: 'Persuade', attr: 'cha', base: 0.35, pass: 'c2', fail: 'c_no', win: { aff: 2, trust: 4 }, lose: { aff: -1 } } },
        { label: '"Then I won\'t ask."', aff: 2, reply: `"...Thanks." She means it.` },
      ] },
      c_no: { text: `"I said no." She gets up and goes to sit somewhere else.`, opts: [] },
      c2: { text: `"It came out of the dark. A girl, pale, in a ball gown. Laughing." Brita's knuckles are white on the bottle. "I threw this at her. It was all I had. It burned her, a little. And she stopped, and looked at it, and asked me where I got it." She drinks. "Then she let me go. Everyone else..."`, opts: [
        { label: '"Why would something like that care about a potion?"', to: 'c3' },
        { label: '"You\'re alive. Hold on to that."', aff: 2, reply: `"I'm trying." She almost smiles. "Some nights it's a near thing."` },
      ] },
      c3: { text: `"Because whoever made it matters to her." Brita says it very quietly. "And I know who gave it to me. So don't. I don't want to know any more than that."`, opts: [
        { label: '"All right. I won\'t say it."', aff: 2, reply: `"Thanks." She pushes the second mug across to you without a word, and you drink together in silence.` },
      ] },
    },
  },

  ainzach: {
    open: () => `"Make it quick. The board doesn't post itself."`,
    topics: [
      { id: 'past', label: '"You were an adventurer once?"', to: 'a1' },
      { id: 'momon', label: '"What do you make of Momon?"', to: 'm1', when: (c) => c.arc('momon_registers') && !c.f('erantel.sorcerer') },
      { id: 'king', label: '"The Sorcerer King and the guild..."', to: 's1', when: (c) => c.f('erantel.sorcerer') },
    ],
    nodes: {
      a1: { text: `"Orichalcum, a long time ago, with a team you'll never have heard of." He leans back. "Theo and I — Theo Rakheshir, of the Magic Guild — we came up together. He still owes me for a griffon."`, opts: [
        { label: '"Why stop?"', to: 'a2' },
        { label: '"What makes a good adventurer?"', to: 'a3' },
      ] },
      a2: { text: `"My knees." He laughs. "No. Somebody has to sit in this chair and stop the young ones taking jobs that will kill them. Nobody stopped us. Half my old team is under the cemetery."`, opts: [
        { label: '"Then thank you for the chair."', aff: 3, reply: `"Don't thank me. Take the jobs I tell you to and come back alive."` },
      ] },
      a3: { text: `"Knowing when to run. Every adventurer I've buried was braver than me." He taps the desk. "And taking the dull jobs. The ogres that eat sheep keep the guild open; the dragons only make the songs."`, opts: [
        { label: '"I\'ll remember."', aff: 1, reply: `"Everyone says that. Prove it."` },
      ] },
      m1: { text: `"Copper plate on a warrior who should have been adamantite the day he walked in." He shakes his head. "I've never seen anything like him. I'd dearly like to know where he trained. He won't say."`, opts: [
        { label: '"Does that worry you?"', to: 'm2' },
      ] },
      m2: { text: `"An adamantite on our side is a gift from the gods. An adamantite who isn't is the end of the city." He pours two cups. "So I buy him drinks, and I hope."`, opts: [
        { label: '"And if hoping isn\'t enough?"', reply: `"Then I'll have bought a great many drinks for nothing." He drinks his. "It's never stopped me."` },
      ] },
      s1: { text: `"His Majesty — the Sorcerer King — wants the guild remade. Explorers, not exterminators. Maps of places nobody has mapped." He rubs his face. "Some of the monsters are his people now. You can't put a bounty on a citizen."`, opts: [
        { label: '"Will it work?"', to: 's2' },
        { label: '"You don\'t seem to mind me."', when: (c) => c.monster, to: 's3' },
      ] },
      s2: { text: `"It could be the best thing that ever happened to adventurers, or a very fine cage." He shrugs. "I've decided to find out which from the inside."`, opts: [] },
      s3: { text: `"I've had an elder lich in my office asking about guild fees." He waves a hand. "You're not the strangest thing I've seen this month."`, opts: [
        { label: '"I\'ll take that as a welcome."', aff: 2, reply: `"Take it as a guildmaster who is past being surprised."` },
      ] },
    },
  },

  momon: {
    open: () => `The black helm turns toward you. "Yes?"`,
    topics: [
      { id: 'where', label: '"Where are you from, Momon?"', to: 'w1' },
      { id: 'hamsuke', label: '"That beast you ride..."', to: 'h1', when: (c) => c.f('hamsuke.gone') && !c.f('hamsuke.player') },
    ],
    nodes: {
      w1: { text: `"Far from here. A land you won't find on any map of the Kingdom." The helm tilts. "Nabe and I travel to make our names. That's all."`, opts: [
        { label: '"Why make a name?"', to: 'w2' },
        { label: '"That\'s a vague answer."', to: 'w3' },
        { label: '(Lower your voice) "Lord Ainz..."', when: (c) => c.servant, to: 'w4' },
      ] },
      w2: { text: `"So that anyone else from where I come from will hear it, and know where to find me." A pause, as if he had said more than he meant. "...And for the money. Adventuring pays."`, opts: [
        { label: '"Have you found any of them?"', reply: `"Not yet." The helm is very still. "Not yet."` },
      ] },
      w3: { text: `"It is." The helm doesn't move. "And it's the only one you'll get." It is not unkindly said.`, opts: [] },
      w4: { text: `The black helm turns toward you, slowly, and the air goes cold. "I am Momon," he says, very quietly. "Here, I am only Momon. Do you understand?"`, opts: [
        { label: '"Perfectly, Momon-san."', aff: 4, reply: `"Good." A faint nod, and the cold lifts.` },
        { label: '"Forgive me."', fear: 5, reply: `"There is nothing to forgive. Simply remember."` },
      ] },
      h1: { text: `"Hamsuke? The Wise King of the Forest." There is a pause that might, under the helm, be a man choosing his words. "The people here find her very impressive."`, opts: [
        { label: '"Don\'t you?"', reply: `"She is... very loyal." He says it so carefully that you can almost hear what he isn't saying.` },
      ] },
    },
  },

  nabe: {
    open: () => `Nabe looks at you as if you had crawled out from under a stone. "What."`,
    topics: [
      { id: 'why', label: '"Why do you travel with Momon?"', to: 'n1' },
    ],
    nodes: {
      n1: { text: `"Momon-sa— Momon-san is the only one worth travelling with." The correction is very fast. "You are a mosquito. You would not understand."`, opts: [
        { label: '"A mosquito?"', to: 'n2' },
        { label: '(Quietly) "Narberal..."', when: (c) => c.servant, to: 'n3' },
      ] },
      n2: { text: `"Or a louse. A dung beetle. A woodlouse. Choose whichever you like. They are all beneath my notice."`, opts: [
        { label: '"You\'re very rude."', reply: `"Thank you."` },
        { label: '"I\'ll take woodlouse."', aff: 1, reply: `For a moment something like surprise crosses her face. "...Very well, woodlouse." It is the most she has ever said to anyone at the inn.` },
      ] },
      n3: { text: `Her eyes narrow. "Do not use that name here." Then, under her breath: "...You may be slightly less of a mosquito than the others."`, opts: [] },
    },
  },

  // ------------------------------------------------------------------ the Swords of Darkness
  peter: {
    open: () => `"Peter Mork, of the Swords of Darkness. What can I do for you?"`,
    topics: [
      { id: 'name', label: '"Why \'Swords of Darkness\'?"', to: 'n1' },
      { id: 'swords', label: '"Lakyus of Blue Rose sent you a message."', to: 's1', locked: true },
    ],
    nodes: {
      n1: { text: `"After the four swords of the Black Knight, of the Thirteen Heroes." Peter grins, a little sheepishly. "We mean to find one. Someday. It's good to have something to aim at past the next job."`, opts: [
        { label: '"Is anyone close?"', to: 'n2' },
        { label: '"Sounds like a children\'s story."', aff: -2, reply: `"It is," Peter says, not offended. "So's being an adventurer, from the outside."` },
      ] },
      n2: { text: `"One's found. Kilineiram. Lady Lakyus of Blue Rose carries it." He laughs. "So: three to go. Lukrut says we'll find one in a pawnshop. Ninya says Lukrut will find one in a pawnshop and sell it for drink."`, opts: [
        { label: '"I hope you find one."', aff: 3, reply: `"So do we." He says it lightly. He does not mean it lightly.` },
      ] },
      s1: { text: `"Lady Lakyus? For us?" Peter's voice goes up half a tone. Behind him, Lukrut has stopped chewing.`, opts: [
        { label: '"If you ever want to see a sword you\'re named for, Blue Rose\'s door is open."', aff: 4, journal: 'Passed Lakyus\'s message to the Swords of Darkness: Blue Rose\'s door is open to them.', to: 's2' },
      ] },
      s2: { text: `For a moment none of them says anything. Then Dyne lets out a long breath, and Ninya laughs out loud, and Lukrut thumps the table hard enough to spill everyone's drinks.\n\n"Thank you," Peter says. "Truly. That is... we'll go. When we've earned it. We'll go."`, opts: [
        { label: '"You will."', aff: 1, reply: `Lukrut is already ordering another round "for the future owners of a legendary sword". Nobody stops him.` },
      ] },
    },
  },

  ninya: {
    open: () => `"Yes?" The young caster looks up from a book.`,
    topics: [
      { id: 'talent', label: '"Ninya the Caster: they say you\'re gifted."', to: 't1' },
      { id: 'why', label: '"Why did you become an adventurer?"', to: 'w1', need: (c) => notYet(c, 15) },
    ],
    nodes: {
      t1: { text: `"A Talent for magic. Spells come to me in half the time they take anyone else." A shrug. "Half of a long time is still a long time. I study."`, opts: [
        { label: '"Most people with a gift would rest on it."', aff: 2, reply: `"Most people with a gift don't have anything they need it for."` },
      ] },
      w1: { text: `Ninya closes the book. "There was a noble, when we were villagers. He saw my sister in the road and he took her. Just took her, the way you'd take an apple off a cart." A pause. "I mean to get strong enough to bring her back."`, opts: [
        { label: '"What was her name?"', to: 'w2' },
        { label: '"I hope you find her."', aff: 3, reply: `"I will." Not hope: a plan.` },
      ] },
      w2: { text: `"Tuare." The name is said softly, like something kept in a pocket for years.`, opts: [
        { label: '"Tuare... I think I\'ve met her. In the capital. She was with an old butler called Sebas."', when: (c) => c.f('tuare.met'), to: 'w3' },
        { label: '"It\'s a good name."', aff: 2, reply: `"It is." Ninya opens the book again, but does not read it.` },
      ] },
      w3: { text: `The book falls. Ninya is on their feet. "In the capital? Alive? Was she — was she well? Who is this Sebas?"`, opts: [
        { label: '"She was alive. Frightened, but out of that place, and the old man was taking care of her."', aff: 8, trust: 6, journal: 'Told Ninya of the Swords of Darkness that their sister Tuare is alive, with an old butler called Sebas.', to: 'w4' },
      ] },
      w4: { text: `Ninya sits down again, slowly, as if their legs had decided it. "Alive," they say. And then, to nobody: "Alive." When they look up their eyes are wet and fierce. "Thank you. I don't know how I'll ever pay that back. But I will."`, opts: [] },
    },
  },

  // ------------------------------------------------------------------ the royal capital
  gazef: {
    open: () => `"Speak freely. I prefer it."`,
    topics: [
      { id: 'knights', label: '"Who are these knights?"', to: 'kn1', when: (c) => !c.city && !c.f('gazef.debt') },
      { id: 'court', label: '"What do you make of the court?"', to: 'c1', when: (c) => !c.arc('massacre') && !!c.city },
      { id: 'carne', label: '"About Carne Village..."', to: 'cv1', when: (c) => c.f('gazef.debt') },
      { id: 'climb', label: '"You train the princess\'s guard?"', to: 'cl1', when: (c) => !!c.city },
      { id: 'brain', label: '"Brain Unglaus. You fought him once."', to: 'b1', when: (c) => c.heard('cl3') || c.f('brain.beaten') || c.joined('brain') || c.f('brain.dead') },
    ],
    nodes: {
      kn1: { text: `"They burn villages and wear the Empire's colours." He shakes his head. "The Empire's knights don't fight like that. They don't need to. Someone wants it to look like the Empire, and wants me out here chasing smoke."`, opts: [
        { label: '"Who?"', to: 'kn2' },
        { label: '"A trap, then."', to: 'kn2' },
      ] },
      kn2: { text: `"There are nobles at court who'd be glad to see me dead, and nations that would be gladder." He tightens a strap on his gauntlet. "Trap or not, the villages are burning. So I ride."`, opts: [
        { label: '"Then I\'ll ride too."', aff: 3, reply: `"I won't refuse a good sword." He studies you. "Stay close to my men."` },
      ] },
      c1: { text: (c) => c.f('katze.camp') ? `"His Majesty has called the levies to the Katze Plains. Two hundred thousand farmers with spears." Gazef is quiet a moment. "I will be in front of them. That is what I am for."` : `"Two factions, the King's and the nobles', and half the nobles in the Eight Fingers' pocket." He does not lower his voice. "His Majesty is a good man in a bad seat. I serve him. That is all I can do, and I do it."`, opts: [
        { label: '"Why serve, then?"', to: 'c2', when: (c) => !c.f('katze.camp') },
        { label: '"The Eight Fingers own nobles?"', to: 'c3', when: (c) => !c.f('katze.camp') },
        { label: '"Two hundred thousand against what?"', to: 'k2', when: (c) => c.f('katze.camp') },
      ] },
      c2: { text: `"Because I was a farmer's son with a sword, and His Majesty set me at his right hand while every noble in the hall laughed." He looks toward the palace. "He is old and tired, and his heirs are what they are. If I leave, who stands beside him?"`, opts: [
        { label: '"You could serve something better."', to: 'c4' },
        { label: '"Then I hope he deserves you."', aff: 3, reply: `"He does," Gazef says. "That is the trouble."` },
      ] },
      c3: { text: `"Some. Enough." His jaw sets. "Princess Renner fights them with lists, and Blue Rose with swords. I cannot touch them. I am the King's sword, and the King's sword goes where the King sends it."`, opts: [
        { label: '"That must chafe."', reply: `"Every day." He says nothing else about it.` },
        { label: '"I could go where you can\'t."', trust: 3, reply: `"...I did not hear that." A pause. "But if I had, I would say: be careful. They are many, and they have friends in that castle."` },
      ] },
      c4: { text: `"Others have said so. Nobles mostly, with better pay." He meets your eyes. "My life is the King's. Not because he is the best of men. Because I gave my word, and he never once made me sorry for it."`, opts: [
        { label: '"I respect that."', aff: 3, reply: `"Then we understand each other."` },
      ] },
      k2: { text: `"Against the Empire, they say. And against him." He does not say the name. "The Sorcerer. The man who saved me at Carne. I have heard what he did to the Imperial knights. If he is on that field..." He stops.`, opts: [
        { label: '"Then don\'t be in front."', aff: 1, reply: `"Where else would I be?" He almost smiles.` },
        { label: '"You could talk to him."', reply: `"I may," Gazef says slowly. "If he asks."` },
      ] },
      cv1: { text: (c) => `"I was beaten. Down in the grass, with angels over me, and then that masked caster stepped in front of me as if they were nothing." He shakes his head. "Ainz Ooal Gown. I owe him my life, and my men's. I do not know what he is.${c.f('gazef.friend') ? ' I know what you are: you rode out beside us.' : ''}"`, opts: [
        { label: '"What do you think he is?"', to: 'cv2' },
        { label: '"You were outnumbered. There\'s no shame in it."', aff: 2, to: 'cv3' },
      ] },
      cv2: { text: `"Not a traveller." He rubs his jaw. "A man who kills angels with a word and does not want thanking is either a saint, or something with no use for thanks. I would like it to be a saint."`, opts: [
        { label: '"And if it isn\'t?"', to: 'cv4' },
        { label: '"Would it matter to you, if he weren\'t a man at all?"', when: (c) => c.monster, to: 'cv5' },
      ] },
      cv3: { text: `"No shame. A lesson." He looks at his hands. "The Theocracy wanted me dead badly enough to burn villages to draw me out. Every one of those villages is on me."`, opts: [
        { label: '"They\'re on whoever set the fires."', aff: 3, reply: `"So my head says." He taps his chest. "This disagrees."` },
      ] },
      cv4: { text: `"Then I owe my life to something I may one day have to stand against." He is quiet a while. "I hope that day does not come. I would hate to repay him with a sword."`, opts: [] },
      cv5: { text: `Gazef looks at you for a long moment. "He saved my men and asked for nothing. A man who does that, I would call a man, whatever he looks like." A pause. "Is there something you want to tell me?"`, opts: [
        { label: '"No."', reply: `"Then I asked nothing."` },
        { label: '"Only that I\'m glad you think so."', aff: 4, trust: 4, reply: `"Hm." He claps your shoulder. If he guesses, he keeps it to himself.` },
      ] },
      cl1: { text: `"Climb? When I can." Something like a smile. "No talent at all, that boy. None. And he will not stop. I have known men with every gift in the world who were not worth half of him."`, opts: [
        { label: '"Why train him, if he has no talent?"', to: 'cl2' },
        { label: '"He seemed capable to me."', to: 'cl2' },
      ] },
      cl2: { text: `"Because talent is what you are given, and he was given nothing, and he will not stop." He folds his arms. "I was a farmer's son with a good eye. A little talent. That boy has none, and he will be better than many who had a great deal, from pure stubbornness."`, opts: [
        { label: '"You see yourself in him."', aff: 2, to: 'cl3' },
        { label: '"Stubbornness gets people killed."', to: 'cl3' },
      ] },
      cl3: { text: `"It does," Gazef says quietly. "If I fall some day, someone must go on teaching him. I have a man in mind. A better swordsman than me, on his day, if he ever finds his feet again." He does not say who.`, opts: [] },
      b1: { text: `"The royal tournament." Something lights in his face. "The finest swordsman I have ever crossed blades with. I won by a hair. Less than a hair." His eyes narrow. "Where did you hear that name?"`, opts: [
        { label: '"He\'s in my guild."', when: (c) => c.joined('brain'), to: 'b2' },
        { label: '"He\'s still talked about."', when: (c) => !c.f('brain.dead'), to: 'b3' },
        { label: '"He\'s dead."', when: (c) => c.f('brain.dead'), to: 'b4' },
      ] },
      b2: { text: `"In your—!" Gazef laughs aloud, and heads turn on the bridge. "Then he found something worth following. Good. Good. Tell him from me his left side is still slow." He sobers. "And that I would like to see him, if he ever comes to the capital."`, opts: [
        { label: '"I\'ll tell him."', aff: 3, open: 'brain:msg', reply: `"Do." Gazef is still smiling when you leave him.` },
      ] },
      b3: { text: `"He left the capital after, swearing he'd come back and beat me. I have been waiting years." The light goes out of his face. "I hear he sells his sword to bandits now. A waste. Such a waste."`, opts: [] },
      b4: { text: `Gazef is silent for a long time. "Then I will never have my rematch." He looks away over the bridge. "I would have liked it to be me, at least."`, opts: [] },
    },
  },

  climb: {
    open: () => `"Yes? I'm listening." Climb stands exactly as straight as he was taught.`,
    topics: [
      { id: 'princess', label: '"Tell me about the princess."', to: 'p1' },
      { id: 'gazef', label: '"Gazef Stronoff trains you?"', to: 'g1' },
      { id: 'sebas', label: '"An old butler called Sebas..."', to: 's1', when: (c) => c.f('tuare.met') },
    ],
    nodes: {
      p1: { text: `"Her Highness found me in the gutter when I was a child, and took me in." He says it simply, as a fact about the weather. "Everything I am is hers. If I am not strong enough to protect her, I will become strong enough. That is all."`, opts: [
        { label: '"What is she like?"', to: 'p2' },
        { label: '"You\'d die for her?"', to: 'p3' },
      ] },
      p2: { text: `"Kind. Cleverer than anyone at court." He hesitates. "They call her the Golden Princess, and they mean her hair. They should mean her heart."`, opts: [
        { label: '"You love her."', to: 'p4' },
        { label: '"Clever how?"', to: 'p5' },
      ] },
      p3: { text: `"Without a second thought." He grimaces. "Not that it would help much. I'm not strong. But she has no one else who would."`, opts: [
        { label: '"Then get strong enough that you don\'t have to die."', aff: 3, reply: `"...That is what the Warrior-Captain says." He bows to you, oddly moved.` },
      ] },
      p4: { text: `Climb goes scarlet to the collar. "She is a princess and I am a foundling she picked out of the gutter. What I feel does not matter. What matters is that she is safe."`, opts: [
        { label: '"It matters to you."', aff: 1, reply: `"Please don't say that where anyone can hear," he says, very quietly.` },
        { label: '"Sorry. I shouldn\'t have said it."', aff: 1, reply: `"No — it's... it's all right."` },
      ] },
      p5: { text: `"She writes proposals: to end the slave trade, to stop the Eight Fingers. The nobles laugh at them, and then months later they pass, and nobody remembers whose they were." He sounds proud. "She never takes the credit."`, opts: [
        { label: '"Doesn\'t that strike you as strange?"', check: { name: 'Insight', attr: 'wis', skill: null, base: 0.3, pass: 'p6a', fail: 'p6b' } },
        { label: '"She sounds remarkable."', aff: 2, reply: `"She is." He beams, which makes him look about twelve.` },
      ] },
      p6a: { text: `"Strange?" Climb frowns, honestly puzzled. "She is modest. That is all."\n\n(Watching him say it, something sits wrong with you: a woman who sees months ahead, and makes sure everyone forgets she did. You keep the thought to yourself.)`, opts: [] },
      p6b: { text: `"Strange?" Climb frowns. "She is modest. That is all." You can't think of an answer to that.`, opts: [] },
      g1: { text: `"The Warrior-Captain is very kind to me. He did not have to be." Climb flushes. "He says I have no talent. He is right. So I train more."`, opts: [
        { label: '"What does he teach you?"', to: 'g2' },
        { label: '"Doesn\'t that hurt, hearing it?"', to: 'g3' },
      ] },
      g2: { text: `"To keep my guard up when I'm tired. To expect the second blow. Never to fight for pride." He smiles. "I still lose every bout. But I lose more slowly."`, opts: [] },
      g3: { text: `"It's true, so it can't hurt me." He shrugs. "I train before dawn and after dusk. The other guards laugh. I don't mind. The Warrior-Captain doesn't laugh."`, opts: [
        { label: '"I don\'t laugh either."', aff: 3, reply: `"Thank you," Climb says, and means it entirely.` },
      ] },
      s1: { text: `"Sebas-sama!" Climb stands even straighter. "He... showed me what it is to face real killing intent. I stood in front of him and I very nearly died of it, standing still." He swallows. "He said I stayed on my feet. He said that was enough."`, opts: [
        { label: '"Who is he, really?"', to: 's2' },
      ] },
      s2: { text: `"A butler. That is what he says." Climb hesitates. "A butler who walked into the Eight Fingers' house alone and came out carrying a girl, and nobody followed him." He looks at you. "I don't think I want to know who he serves."`, opts: [
        { label: '"Probably wise."', reply: `"Probably." Climb looks at his own hands, as if checking they had stopped shaking. They have. Mostly.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the north of the Holy Kingdom (world/roble.js)
  // From the books: Remedios Custodio, Holy Knight Commander, with the holy sword Safarlink, who served the Holy Queen
  // Calca Bessarez and has no use for the undead; Gustav Montagnes, her adjutant; Neia Baraja, a squire with her
  // father's glare and his gift for the bow, who attended the Sorcerer King and came to believe he is justice.
  remedios: {
    open: (c) => (c.undead ? `Remedios Custodio does not take her hand off her sword. "Speak. Quickly."` : `"Well?" Remedios Custodio looks at you as if you were a problem she could cut through.`),
    topics: [
      { id: 'queen', label: '"The Holy Queen..."', to: 'q1', when: (c) => c.f('holy.war') },
      { id: 'sword', label: '"That sword."', to: 'sw1' },
      { id: 'king', label: '"The Sorcerer King is helping you."', to: 'k1', when: (c) => c.f('sorcerer.abroad') || c.f('sorcerer.fallen') },
      { id: 'camp', label: '"The camp, the other night..."', to: 'cp1', when: (c) => c.f('holy.camp_you') },
    ],
    nodes: {
      q1: { text: `"Her Majesty is lost." She says it flatly, the way you would report a count of arrows. "I was not there. I should have been there. That is all there is to say about it, and I will not say it again."`, opts: [
        { label: '"Then what now?"', to: 'q2' },
        { label: '"I\'m sorry."', aff: 2, reply: `"Sorry does not kill demi-humans." She looks away. "...But thank you."` },
      ] },
      q2: { text: `"Now we kill every one of them north of the Wall, and we bring our people home, and then we find out who let the Wall fall." Her jaw sets. "Justice first. Grief after."`, opts: [
        { label: '"And if nobody let it fall? If it was just too strong?"', to: 'q3' },
      ] },
      q3: { text: `For a long moment she says nothing. "Then I was not strong enough," she says at last. "And I will be, next time." She turns away. "Go and help Gustav. He always has something."`, opts: [
        { label: '"Nobody could have been."', aff: 3, reply: `"Don't," she says. But her shoulders come down, a little.` },
      ] },
      sw1: { text: `She draws it a hand's breadth, and the steel shines with its own light. "Safarlink. One of the holy swords of the Holy Kingdom. It cuts what is evil and does not care how hard it is."`, opts: [
        { label: '"It suits you."', aff: 2, reply: `"It suits whoever is strong enough to carry it," she says. But she looks pleased.` },
      ] },
      k1: { text: `"An undead king." Her lip curls. "Gustav says we need him. Gustav is probably right. I do not have to like it." She lowers her voice. "The dead do not do anything for nothing. Watch what he wants."`, opts: [
        { label: '"He might just want allies."', reply: `"Then he wants something." She turns back to her maps.` },
        { label: '"I\'ll watch."', trust: 3, reply: `"Good." For a moment she almost looks grateful.` },
      ] },
      cp1: { text: `"Every one of them walked out." She says it like an accusation, and then stops. "That has not happened before. Not once, in all of this." She holds out a gauntleted hand. "You fight like a paladin. Whatever you are."`, opts: [
        { label: 'Take her hand', aff: 5, trust: 5, reply: `Her grip would break a smaller hand. "Come back when we march again."` },
      ] },
    },
  },
  gustav: {
    open: () => `Gustav Montagnes looks up from a list of names. "Yes? I have a moment. Perhaps two."`,
    topics: [
      { id: 'army', label: '"How did the liberation army come together?"', to: 'a1', when: (c) => c.f('holy.war') },
      { id: 'remedios', label: '"Your commander..."', to: 'r1' },
      { id: 'list', label: '"What is the list?"', to: 'l1', when: (c) => c.f('holy.war') },
    ],
    nodes: {
      a1: { text: `"What was left of the northern army, what was left of the paladins, and anyone who could hold a spear and had nowhere to run to." He taps the map. "We cannot fight their army in the field. So we break what we can reach: the camps, the supply lines, the bands that wander too far."`, opts: [
        { label: '"Is it enough?"', reply: `"No," says Gustav. "But it is what there is."` },
      ] },
      r1: { text: `"She is the strongest paladin in the Holy Kingdom, and the most honest person I have ever met." He chooses the next words carefully. "She sees the world as justice and injustice. It makes her very brave. It makes my work... interesting."`, opts: [
        { label: '"Interesting how?"', to: 'r2' },
        { label: '"You do the thinking for her."', reply: `"I do the counting," he says. "Someone must."` },
        { label: '"You admire her."', aff: 2, reply: `"I would follow her into the Abelion Hills," he says. "I just want to have a map with me when I do."` },
      ] },
      r2: { text: `"There are things a commander has to weigh. Ten lives here against a hundred there. Food for the soldiers, or for the people we free." He rubs his eyes. "She does not weigh. She charges. Usually she is right to. When she is not, it is my task to be standing where she cannot see."`, opts: [
        { label: '"That sounds lonely."', to: 'r3' },
      ] },
      r3: { text: `Gustav laughs, short and surprised. "Nobody in this camp has time to be lonely." Then, more quietly: "Her sister would have known how to talk to her. Kelart was a priestess; she could make Remedios listen. She was with the Queen." He does not say what that means. He does not have to.`, opts: [
        { label: '"I\'m sorry."', aff: 3, trust: 2, reply: `"So are we all," he says, and goes back to his list.` },
      ] },
      l1: { text: `"The people taken from the villages north of here. Names, where they were from, who came out of the camps alive." He turns it so you can see it: long, and most of it not crossed off. "I mean to cross off every one."`, opts: [
        { label: '"I\'ll help."', trust: 3, reply: `"Then go and see the sergeant at the gate," he says. "He always needs more."` },
      ] },
    },
  },
  neia: {
    open: () => `Neia Baraja turns her glare on you. It is not meant unkindly: her eyes simply look like that. "Can I help you?"`,
    topics: [
      { id: 'eyes', label: '"People step back from you."', to: 'e1' },
      { id: 'him', label: '"The Sorcerer King..."', to: 'h1', when: (c) => c.f('sorcerer.fallen') && !c.f('holy.freed') },
      { id: 'justice', label: '"You preach about him now."', to: 'j1', when: (c) => c.f('holy.freed') },
    ],
    nodes: {
      e1: { text: `"I know." She sighs. "I have my father's eyes. He was a famous archer, and people stepped back from him too. I got his bow arm as well, so it is not all bad."`, opts: [
        { label: '"He taught you?"', to: 'e2' },
        { label: '"I like your eyes."', aff: 3, reply: `Neia blinks, and for a second she does not look frightening at all. "That is... nobody has said that before."` },
      ] },
      e2: { text: `"From when I could hold a bow." She turns hers over in her hands. "I wanted to be a paladin, so I am a squire, and I am not very good at the sword. But when I draw, I hear him. 'Breathe out. Don't think about the arrow. Think about where it is already going.'"`, opts: [
        { label: '"Show me."', to: 'e3' },
      ] },
      e3: { text: `She nocks, draws and looses in one movement, without seeming to aim. Far off, the arrow stands in a fence post, dead centre. Neia lowers the bow and, for the first time, looks a little pleased with herself. "That is the only thing I am really good at."`, opts: [
        { label: '"It\'s a lot to be good at."', aff: 3, reply: `"Maybe." She goes to fetch the arrow. "Thank you."` },
        { label: '"Teach me."', trust: 2, reply: `"I can try," says Neia. "Breathe out first."` },
      ] },
      h1: { text: `"He is not dead." She says it before you have finished. "They did not find a body. He went to fight the demon so that we would not have to, and he is not dead, and he will come back." She grips her bow. "Until he does, I will fight in his place."`, opts: [
        { label: '"And if he doesn\'t?"', reply: `"He will," says Neia, and that is the end of it.` },
        { label: '"I hope you\'re right."', aff: 3, reply: `"I am," she says. But she smiles.` },
      ] },
      j1: { text: `"He is justice." She says it simply. "Not the justice of the temples, that waits for the gods. Justice that has the strength to act. When we were dying, who came? Not the gods. Him." Her eyes burn. "Justice without strength is only a wish."`, opts: [
        { label: '"He\'s undead."', reply: `"Then the undead were better to us than the living were." She does not raise her voice. She does not need to.` },
        { label: '"Strength first, then."', trust: 3, reply: `"Strength so that justice can be done," she corrects you, gently. "Come and listen, some evening."` },
      ] },
    },
  },

  lakyus: {
    open: () => `Lakyus sets down her cup. "Yes?"`,
    topics: [
      { id: 'work', label: '"What is Blue Rose working on?"', to: 'w1' },
      { id: 'sword', label: '"That sword..."', to: 's1' },
      { id: 'raise', label: '"You brought Gagaran back."', to: 'r1', when: (c) => c.f('bluerose.raised') },
      { id: 'fire', label: '"About the house, that night."', to: 'f1', when: (c) => c.f('bluerose.saved') },
    ],
    nodes: {
      f1: { text: `Lakyus is quiet for a moment. "Evileye told me. The black flame, and what you did." She turns the cup in her hands. "I can raise the dead. I have done it. They come back less than they were, and some of them never forgive you for it." She looks up. "I did not have to find out which kind Gagaran is. Thank you."`, opts: [
        { label: '"Anyone would have."', aff: 3, reply: `"No," Lakyus says. "They would not. I have watched a great many people not do it."` },
        { label: '"What was that maid?"', to: 'f2' },
      ] },
      f2: { text: `"I do not know." Lakyus frowns. "Evileye says she was not human, nor anything Evileye has a name for, and Evileye has names for nearly everything. She served him. That is all we know." A pause. "The houses were empty before we got there. Every one. Somebody knew."`, opts: [
        { label: '"Somebody at court?"', reply: `"Somebody." Her mouth goes thin. "Renner will find out who. She always does."` },
      ] },
      w1: { text: (c) => c.arc('capital_riot') ? `"Rebuilding, mostly. Burying people." Her hand rests on the black sword's hilt without her seeming to notice. "Momon of E-Rantel drove the demon off. We held a street. Remember it that way, if anyone asks you."` : `"The Eight Fingers." She says the name like something she has stepped in. "Their drug comes from fields out in the country. We burn the fields; they plant more. Her Highness and I have a list. It gets shorter, slowly."`, opts: [
        { label: '"Burning fields? Not very adventurer-like."', to: 'w2', when: (c) => !c.arc('capital_riot') },
        { label: '"Her Highness and you?"', to: 'w3' },
      ] },
      w2: { text: `"No. Adventurers are not supposed to meddle in politics." A thin smile. "We are monster-slayers. So I suppose the Eight Fingers are monsters, this year."`, opts: [
        { label: '"Does the Guild allow it?"', reply: `"The Guild doesn't ask, and I don't tell it."` },
      ] },
      w3: { text: `"Renner and I were girls together at court. She is the cleverest person I know." Lakyus turns her cup. "She tells me where to strike, and Blue Rose strikes."`, opts: [
        { label: '"Do you ever wonder how she knows?"', to: 'w4' },
      ] },
      w4: { text: `"...Sometimes." She lets out a breath. "Renner hears everything. Maids, merchants, Climb. She puts it together faster than anyone. That's all." A pause, a little too long. "That's all."`, opts: [
        { label: '(Let it lie)', trust: 2, reply: `Lakyus nods, as if you had agreed with something.` },
      ] },
      s1: { text: `"Kilineiram. One of the four swords of the Black Knight of the Thirteen Heroes." Her smile goes a little fixed. "It is a perfectly ordinary demon sword. It does not talk to me. Not at all."`, opts: [
        { label: '"It doesn\'t talk to you?"', to: 's2' },
        { label: '"The Black Knight\'s four swords?"', to: 's3' },
      ] },
      s2: { text: `"Certainly not." Her hand tightens on the hilt. "Sometimes I feel... a darkness, trying to rise in me. A second self, born of the blade, hungering—" She stops. Her ears have gone red. "It is a perfectly ordinary demon sword."`, opts: [
        { label: '"Of course it is."', aff: 3, reply: `"Thank you," Lakyus says, with enormous dignity.` },
        { label: '"Your second self sounds exciting."', aff: -1, reply: `She gives you a look that could freeze a lake. "Never. Ever. Bring that up again."` },
      ] },
      s3: { text: `"Kilineiram, and three more nobody has found." She brightens. "There's a silver-plate team in E-Rantel who named themselves after them, you know. The Swords of Darkness. Evileye thinks it's sweet. She'd never say so."`, opts: [
        { label: '"I know them."', when: (c) => c.alive('peter'), to: 's4' },
        { label: '"Maybe they\'ll find one."', reply: `"Maybe. I hope they do." She sounds as if she means it.` },
      ] },
      s4: { text: `"Do you?" Lakyus smiles, a real one. "Then tell them from me: if they ever want to see one of the swords they named themselves for, Blue Rose's door is open. Every adventurer should have a dream."`, opts: [
        { label: '"I\'ll tell them."', aff: 2, open: 'peter:swords', reply: `"Good." She raises her cup to you.` },
      ] },
      r1: { text: `"I did. Resurrection costs the dead more than it costs the caster." She glances across the room. "Gagaran lost strength coming back. She'll earn it again; she says it's an excuse to eat more."`, opts: [
        { label: '"Could you do that for anyone?"', to: 'r2' },
      ] },
      r2: { text: `"For anyone strong enough to survive coming back. The weak don't." Her face is very still. "The temple will tell you it is the gods' will. I think it is just what it costs."`, opts: [
        { label: '"That\'s a hard thing to carry."', aff: 2, reply: `"It's the job," Lakyus says. "Somebody has to know the price, so nobody else has to pay it twice."` },
      ] },
    },
  },

  evileye: {
    open: () => `The mask turns toward you. "What."`,
    topics: [
      { id: 'mask', label: '"What are you, under the mask?"', to: 'm1' },
      { id: 'momon', label: '"Tell me about Momon."', to: 'mo1' },
      { id: 'heroes', label: '"Tell me about the Thirteen Heroes."', to: 'h1', locked: true },
    ],
    nodes: {
      m1: { text: `"Old." The mask does not move. "That is all you need to know, and more than most people get."`, opts: [
        { label: '"How old?"', to: 'm2' },
        { label: '"Fair enough."', aff: 2, reply: `"Hm. You're less tiresome than most."` },
      ] },
      m2: { text: `"Older than this Kingdom's royal line." A small shrug. "I travelled with the Thirteen Heroes, once. Most of them are bones now."`, opts: [
        { label: '"The Thirteen Heroes? They\'re a legend."', to: 'm3' },
        { label: '"You\'re undead, aren\'t you."', check: { name: 'Insight', attr: 'wis', skill: null, base: 0.25, pass: 'm4', fail: 'm3' } },
      ] },
      m3: { text: `"Legends were people first. Loud, stupid, brave people." She folds her small arms. "Rigrit was the last of them I talked to. She is why I'm in Blue Rose. She wanted to retire, and wanted me in her place; I said no; she bet that Lakyus's team could beat me. They did."`, opts: [
        { label: '"Tell me about the Heroes."', open: 'heroes', to: 'h1' },
        { label: '"You lost a bet and joined a team?"', reply: `"I keep my word. It is one of the few things I have left from being alive." She seems to hear what she said, and says nothing else.` },
      ] },
      m4: { text: (c) => `The mask turns to you very slowly. "...And what are you, to see that by looking?" A long silence.${c.undead ? ' "Ah. One of us knows another, I suppose."' : ''} "Keep it to yourself. People see a vampire and reach for the holy water, and Lakyus would have to explain me to the Guild."`, opts: [
        { label: '"Your secret\'s safe."', aff: 4, trust: 5, open: 'heroes', reply: `"It had better be." But she sounds, very slightly, relieved.` },
      ] },
      mo1: { text: (c) => c.arc('capital_riot') || c.f('bluerose.raised') ? `"He came up the road through the fire as if it were a summer lane, and he put himself between us and that demon." Her voice goes strange. "I have lived a very long time. I have never seen anyone like him. Never."` : `"The adamantite from E-Rantel? I have heard of him." A sniff. "Everyone is somebody, until they meet something worse."`, opts: [
        { label: '"You sound smitten."', when: (c) => c.arc('capital_riot') || c.f('bluerose.raised'), to: 'mo2' },
        { label: '"He\'s very strong."', when: (c) => c.arc('capital_riot') || c.f('bluerose.raised'), to: 'mo3' },
      ] },
      mo2: { text: `"I am NOT—" The mask jerks up. "I am far, far too old to be smitten. I am professionally interested in a warrior of his calibre." She fidgets. "...Is he seeing anyone? Professionally."`, opts: [
        { label: '"There\'s Nabe."', to: 'mo4' },
        { label: '"No idea."', reply: `"Useless," Evileye says. She does not sound as if she means it.` },
      ] },
      mo3: { text: `"Strong? Jaldabaoth threw me down a street like a doll, and Momon walked between us as if it were only raining." She is quiet. "In two hundred years nobody has ever had to rescue me. It was extremely annoying."`, opts: [] },
      mo4: { text: `"THAT woman." The temperature drops. "She looks at him the way a hound looks at its master. That is not a romance. That is a—" She stops herself. "I will simply have to be better than her."`, opts: [
        { label: '"Good luck."', aff: 2, reply: `"I do not need luck." A pause. "...Thank you."` },
      ] },
      h1: { text: `"There were more than thirteen, to begin with. Strong people from all over, of all kinds; the songs remember the humans and forget the rest." The mask tilts. "We fought the Evil Deities, and won, mostly. The songs leave out what it cost."`, opts: [
        { label: '"Not all of them human?"', to: 'h2' },
        { label: '"What did it cost?"', to: 'h3' },
      ] },
      h2: { text: `"Dwarves. Elves. Things the Theocracy would burn on sight." Her voice is dry. "People forget that. People always forget that."`, opts: [
        { label: '"I won\'t."', when: (c) => c.monster, aff: 3, reply: `"No," she says, looking at you properly. "I suppose you won't."` },
        { label: '"Thank you for telling me."', aff: 1, reply: `"Hm."` },
      ] },
      h3: { text: `"Friends." Just that. Then: "Go away now."`, opts: [] },
    },
  },

  gagaran: {
    open: () => `"Hah! What d'you want?"`,
    topics: [
      { id: 'rank', label: '"How does a team get to adamantite?"', to: 'a1' },
    ],
    nodes: {
      a1: { text: `"Hit things. Don't die. Let Lakyus do the talking and Evileye do the thinking." Gagaran grins. "And don't get eaten by anything you could've run from. That last one's harder than it sounds."`, opts: [
        { label: '"What\'s the hardest thing you\'ve fought?"', to: 'a2' },
        { label: '"How about that arm-wrestle?"', check: { name: 'Strength', attr: 'str', skill: null, base: 0.1, pass: 'a3', fail: 'a4', win: { aff: 4 }, lose: { aff: 1 } } },
        { label: '"Drink with me. Loser pays."', scene: 'talk_drink' },
      ] },
      a2: { text: (c) => c.f('bluerose.saved') ? `"That demon. Jaldabaoth." Gagaran stops grinning. "Black fire, coming at me down a hall, and I knew. You know? You just know." She looks at you. "Then I was going through a window. Never been so glad to land on cobbles."` : c.f('bluerose.raised') ? `"Before or after I died?" She laughs like a landslide. "Jaldabaoth. I didn't so much fight it as stand in front of it for a moment. Moment was shorter than I'd have liked."` : `"A young dragon, once. Little thing. Still nearly had my arm." She flexes it fondly. "Glad it didn't. I like this arm."`, opts: [
        { label: '"Did dying hurt?"', when: (c) => c.f('bluerose.raised'), reply: `"Less than coming back." For once she isn't grinning. Then she is again. "Don't recommend either."` },
        { label: '"You\'d have done the same for me."', when: (c) => c.f('bluerose.saved'), aff: 2, reply: `"Course I would. Doesn't mean you had to." She punches your shoulder, gently, for her. It still hurts.` },
        { label: '"Did you kill it?"', when: (c) => !c.f('bluerose.raised') && !c.f('bluerose.saved'), reply: `"Nah. Evileye froze it solid. I got the credit at the bar, though. That's what counts."` },
      ] },
      a3: { text: `Your elbows go down on the table. The whole inn turns to watch. For a long, long moment nothing moves at all, and then her knuckles touch the wood.\n\n"HAH!" Gagaran slams her other fist down so hard the cups jump. "AGAIN!"`, opts: [
        { label: '"Once was enough."', reply: `"Coward!" She says it with enormous affection, and buys you a drink.` },
        { label: '"Drink instead? Mug for mug."', scene: 'talk_drink' },
      ] },
      a4: { text: `Your elbows go down on the table. It is like trying to push over a wall. Gagaran waits politely for you to finish trying, and then puts your hand down very gently.\n\n"Come back when you've eaten something."`, opts: [
        { label: '"I\'ll be back."', reply: `"Good! Bring a bigger arm."` },
        { label: '"Then let me win it back at the table."', scene: 'talk_drink' },
      ] },
    },
  },

  tia: {
    open: () => `"Hm."`,
    topics: [
      { id: 'past', label: '"You and your sister were assassins?"', to: 't1' },
    ],
    nodes: {
      t1: { text: `"Ijaniya. We were sent to kill Lakyus." Tia shrugs. "Didn't work. She's annoying to kill. We stayed."`, opts: [
        { label: '"Why stay?"', to: 't2' },
      ] },
      t2: { text: `"She beat us. Then she bought us dinner." Another shrug. "Nobody had done the second thing before."`, opts: [
        { label: '"And the Ijaniya let you go?"', to: 't3' },
      ] },
      t3: { text: `"Tira, the third of us. She still runs it." A flicker of something. "She sends a letter every year. It says 'come home'. We don't."`, opts: [
        { label: '"Do you write back?"', reply: `"Tina does." Tia's mouth twitches. "She draws pictures of Lakyus losing her temper. Tira keeps them, I think."` },
      ] },
    },
  },

  tina: {
    open: () => `Tina doesn't stop turning the throwing knife over her knuckles. "Mm?"`,
    topics: [
      { id: 'ijaniya', label: '"Is the Ijaniya still after you?"', to: 't1' },
    ],
    nodes: {
      t1: { text: `"They know where we are." She flips the knife, catches it. "They also know who we're with. So, no."`, opts: [
        { label: '"Do you miss it?"', to: 't2' },
      ] },
      t2: { text: `"The work? No." Flip, catch. "The food was terrible and nobody ever said thank you. Lakyus says thank you. It's weird. I like it."`, opts: [
        { label: '"Thank you, then."', aff: 2, reply: `Tina stops turning the knife. "...Huh." She starts again, faster. "Weird."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ Carne's watcher
  lupusregina: {
    open: () => `Lupusregina beams at you. "Ye-es?"`,
    topics: [
      { id: 'carne', label: '"What are you doing in Carne?"', to: 'l1' },
    ],
    nodes: {
      l1: { text: `"Watching!" She spreads her arms to take in the whole village. "Somebody has to keep an eye on our lord's little village. And the girl with the horns. And the goblins. And the boy. And whatever happens to all of them next."`, opts: [
        { label: '"You\'d protect them?"', to: 'l2' },
        { label: '"What do you think of the humans here?"', when: (c) => c.servant, to: 'l3' },
      ] },
      l2: { text: `"If I'm told to." The smile stays exactly the same. "And if I'm not told to, I watch. Watching is fun too."`, opts: [
        { label: '"That\'s not the same thing."', reply: `"No," she agrees happily. "It isn't, is it?"` },
      ] },
      l3: { text: `"Toys! Nice ones." She leans in, conspiratorial. "Lord Ainz says to be nice to them, so I'm very, very nice. Ask anyone. Nobody's died that I didn't let—" She stops, and laughs. "—that I didn't see coming. Ooh, I almost said something."`, opts: [] },
    },
  },

  // ------------------------------------------------------------------ the lake
  zaryusu: {
    open: () => `"Speak."`,
    topics: [
      { id: 'blade', label: '"That blade..."', to: 'f1' },
      { id: 'crusch', label: '"About Crusch..."', to: 'c1', when: (c) => c.alive('crusch') || c.arc('lizard_first') },
      { id: 'cocytus', label: '"Living under Cocytus..."', to: 'y1', when: (c) => c.f('lizardmen.subjugated') },
    ],
    nodes: {
      f1: { text: `"Frost Pain. One of the four treasures of the tribes." The blade breathes cold into the warm air. "I took the right to carry it from the Sharp Edge's chief, in the old war."`, opts: [
        { label: '"The old war?"', trust: 3, to: 'f2' },
        { label: '"You left your tribe to travel, I heard."', trust: 3, to: 'f3' },
      ] },
      f2: { text: `"Too many tribes and too few fish. We killed each other over a lake." He looks at the water. "Five tribes are what's left. The losers, the ones too stubborn to die, became the Dragon Tusk."`, opts: [] },
      f3: { text: `"A traveller loses his place in the tribe. I didn't care. I wanted to know whether the world held a way to feed us without war." A flash of teeth. "I found fish. Fish in pens, fed and kept. I brought it home. The tribe eats in winter now."`, opts: [
        { label: '"That\'s worth more than a sword."', aff: 3, trust: 5, to: 'f4' },
      ] },
      f4: { text: `"My brother says so too." He touches Frost Pain's hilt anyway, a little fondly. "Shasryu. He's chief of the Green Claw. He never forgave me for leaving, and never stopped sending for me when he needed advice."`, opts: [
        { label: '"Sounds like he missed you."', trust: 3, reply: `"He'd bite your tail off for saying it." Zaryusu's eyes crinkle. "He did."` },
      ] },
      c1: { text: `"I asked her to marry me the day I met her." Zaryusu looks at the water. "It was the wrong moment. There was a war coming. I would do it again."`, opts: [
        { label: '"What did she say?"', trust: 3, to: 'c2' },
      ] },
      c2: { text: (c) => c.f('lizardmen.subjugated') ? `"That I should ask again after the war, if we lived." His tail moves slowly through the mud. "We lived. Not the way either of us thought."` : `"That I should ask again after the war, if we live." He bares his teeth, not quite a smile. "So I intend to live."`, opts: [
        { label: '"Did you ask again?"', when: (c) => c.f('lizardmen.subjugated'), reply: `"The very next morning." His tail thumps the mud. "She said I was impossible, and yes."` },
        { label: '"Then live."', when: (c) => !c.f('lizardmen.subjugated'), aff: 2, trust: 5, reply: `"That is the plan," says Zaryusu.` },
      ] },
      y1: { text: `"He fought us with honour, and he killed me." The scales along his neck lift. "And then I was alive again. Their king wanted Crusch's word, and paid for it with me."`, opts: [
        { label: '"Do you resent it?"', to: 'y2' },
      ] },
      y2: { text: `"Resent being alive?" He considers. "We are fed. We are safe. Our eggs hatch. Cocytus-sama asks after the children by name." A long breath. "I resent only that it took a god to do it."`, opts: [
        { label: '"Gods don\'t usually ask after children."', reply: `"No." He watches a hatchling chase a frog through the shallows. "That is what keeps me up at night."` },
      ] },
    },
  },

  crusch: {
    open: () => `The white lizardwoman inclines her head. "Yes?"`,
    topics: [
      { id: 'white', label: '"Your scales are white."', to: 'w1' },
    ],
    nodes: {
      w1: { text: `"I was hatched this way. Some tribes would have left an egg like mine in the reeds." Her red eyes are calm. "The Red Eye made me their priestess instead. It is easier to fear a white lizard if she can speak to the spirits."`, opts: [
        { label: '"Did they fear you?"', to: 'w2' },
      ] },
      w2: { text: `"Until the drought, when I found them food and the chief did not." She folds her claws. "Then they feared him, and listened to me. It is not the same as being loved. It is better than the reeds."`, opts: [
        { label: '"Zaryusu doesn\'t seem afraid of you."', to: 'w3', when: (c) => c.alive('zaryusu') },
      ] },
      w3: { text: `Crusch's tail gives one sharp twitch. "Zaryusu," she says, "is not afraid of anything that he ought to be." A long pause. "It is very annoying. I am getting used to it."`, opts: [
        { label: '"He\'s lucky."', aff: 2, reply: `"He is," Crusch agrees serenely. "I tell him so every day."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the story's people in your guild
  brain: {
    open: () => `Brain looks up from his whetstone. "What."`,
    topics: [
      { id: 'why', label: '"What drives you?"', to: 'q1', guild: true },
      { id: 'gazef', label: '"You and Gazef Stronoff..."', to: 'g1', guild: true },
      { id: 'msg', label: '"Gazef has a message for you."', to: 'm1', guild: true, locked: true },
      { id: 'cave', label: '"What happened at the cave?"', to: 's1', guild: true, when: (c) => c.f('brain.shaken') },
      { id: 'katze', label: '"Gazef died at Katze."', to: 'k1', guild: true, when: (c) => c.arc('massacre') && !c.alive('gazef') },
      { id: 'spar', label: '"Cross swords with me."', to: 'b1', guild: true },
    ],
    nodes: {
      q1: { text: `"One question. How strong can a man get with a sword?" He runs the stone along the edge, once. "Everything else is noise."`, opts: [
        { label: '"And the answer?"', to: 'q2' },
      ] },
      q2: { text: `"Stronger than me. That's the only answer I've found so far." A short laugh. "So I keep going. What else is there?"`, opts: [
        { label: '"Friends. A place. A reason."', to: 'q3' },
        { label: '"Nothing. Keep going."', aff: 2, reply: `"Hm." Brain nods, as if you had passed a test.` },
      ] },
      q3: { text: `He looks at you for a while. "I had none of those for ten years, and I got strong. Then I got some, and I got stronger." He goes back to the stone. "Don't tell anyone I said so."`, opts: [
        { label: '"Your secret\'s safe."', aff: 2, reply: `"It's not a secret. It's just embarrassing." But he's almost smiling.` },
      ] },
      g1: { text: `"The royal tournament. I'd never lost. Not once, not to anyone. Then him." His jaw works. "I spent every day since trying to close the gap."`, opts: [
        { label: '"Did you close it?"', to: 'g2' },
      ] },
      g2: { text: (c) => c.f('brain.shaken') ? `"No. Something else closed it for me, the other way. Showed me the gap between him and me was a crack in the floor, and the real gap was a cliff." He grips the hilt. "I'm still climbing out of that."` : `"Not yet." He tests the edge with his thumb. "When I do, he'll be the first to know."`, opts: [
        { label: '"And then?"', reply: `Brain stops sharpening. "Then I find someone stronger." He sounds, for a moment, perfectly happy.` },
      ] },
      m1: { text: `"Does he." Brain's mouth twitches. "Let me guess. My left side."`, opts: [
        { label: '"Your left side is still slow."', aff: 4, to: 'm2' },
      ] },
      m2: { text: `Brain laughs: a real laugh, the first you have heard from him. "He's right, damn him." He sheathes the sword. "Tell him I'll come. When I'm ready. Tell him to stay alive till then."`, opts: [
        { label: '"I\'ll tell him."', aff: 1, reply: `"Good." He goes back to his whetstone, and for once he's whistling.` },
      ] },
      s1: { text: `"A girl. Silver hair, a dress, a parasol." His sword hand clenches. "She caught my best stroke on the tip of a fingernail. My best. The one I built my whole life around. Caught it like a fly and laughed."`, opts: [
        { label: '"How did you go on?"', to: 's2' },
      ] },
      s2: { text: `"I ran. I ran until I couldn't, and hid, and shook." He says it flatly, as a fact. "Then I met a boy with no talent who would not stop. And I thought: if he can, maybe I can."`, opts: [
        { label: '"Climb."', reply: `"Climb." Brain nods. "Don't tell him either."` },
      ] },
      k1: { text: `"I know." He does not look up. "He went out to meet that thing alone, and it killed him in one stroke. I was there. I carried him back."`, opts: [
        { label: '"I\'m sorry."', aff: 2, to: 'k2' },
      ] },
      b1: { text: `Brain stops sharpening. He looks at you the way he looks at a blade he hasn't decided about yet. "With me." It isn't a question. Then, slowly, he grins. "Fine. Don't expect me to go easy."`, opts: [
        { label: '"I don\'t."', scene: 'talk_brain' },
        { label: '"Another time."', reply: `"Whenever you're ready." He goes back to the stone. "I'll still be here."` },
      ] },
      k2: { text: `"Don't be. He chose it." The stone stops. "He got there before me. He always did. Even that."`, opts: [
        { label: '"You\'re still here."', reply: `"I am." He gets up. "So I'd better be worth it." He goes out to the yard, and you hear the sword for an hour.` },
      ] },
    },
  },

  clementine: {
    open: () => `Clementine smiles at you. It doesn't help. "Yes, boss?"`,
    topics: [
      { id: 'scripture', label: '"You were in the Black Scripture?"', to: 'b1', guild: true },
      { id: 'why', label: '"Why follow me?"', to: 'y1', guild: true },
    ],
    nodes: {
      b1: { text: `"Ninth Seat! Lovely job. They point, you kill, nobody asks what you enjoyed about it." She twirls a stiletto. "Very clean. Very holy."`, opts: [
        { label: '"Why leave?"', to: 'b2' },
      ] },
      b2: { text: `"Because there's always someone above you." The smile thins. "And my darling brother is in the Scripture too, and everyone always said how wonderful he was, and I'd rather eat glass than hear it again."`, opts: [
        { label: '"Your brother?"', to: 'b3' },
        { label: '"So you stole a crown and ran."', reply: `"Didn't I just!" She sounds delighted with herself.` },
      ] },
      b3: { text: `"Quaiesse." She says it like spitting out a pip. "Perfect, pious, adored. If I ever see him again I'll show him everything I learned since." The smile comes back, all teeth. "Everything."`, opts: [
        { label: '"And if he\'s stronger than you?"', reply: `"Then I'll bring you," Clementine says sweetly. "You're stronger than everyone."` },
      ] },
      y1: { text: `"Because you beat me. Again and again and again." She laughs. "Do you know how rare that is? Everyone else, I could kill. You I can't. It's restful."`, opts: [
        { label: '"That\'s a dark reason."', reply: `"Is there a bright one?" She seems genuinely curious.` },
        { label: '"Don\'t try anything."', fear: 3, reply: `"Wouldn't dream of it." A pause. "Well. I'd dream of it."` },
        { label: '"I\'m glad you\'re with us."', when: (c) => c.S.player.karma <= 0, aff: 3, reply: `For once she doesn't have an answer ready. "...Huh," says Clementine.` },
      ] },
    },
  },

  hamsuke: {
    open: () => `"My lord, de gozaru!" Hamsuke sits up very straight, which is not very straight.`,
    topics: [
      { id: 'forest', label: '"You ruled the forest?"', to: 'f1', guild: true },
      { id: 'kind', label: '"Are there others like you?"', to: 'k1', guild: true, need: (c) => notYet(c, 35, 'she would be shy to talk of it yet') },
    ],
    nodes: {
      f1: { text: `"Two hundred years, de gozaru! The south of the Great Forest of Tob was mine. The Giant of the East and the Demon Snake of the West held the rest, and we kept out of one another's way."`, opts: [
        { label: '"Do you miss it?"', to: 'f2' },
      ] },
      f2: { text: `"Not one bit, de gozaru!" Her whiskers quiver. "Two hundred years of sitting in a hole being wise. Serving one who beat me fair is a great deal more interesting."`, opts: [
        { label: '"Being wise is dull?"', reply: `"Terribly, de gozaru! Nobody ever came to ask anything. They only ran away." She brightens. "You ask me things!"` },
      ] },
      k1: { text: `"I have never met one, de gozaru." Her tail droops. "Not in two hundred years. I would very much like to. For the continuation of the line, you understand. Children, de gozaru."`, opts: [
        { label: '"I\'ll keep an eye out."', aff: 5, journal: 'Promised Hamsuke to keep an eye out for another of her kind.', reply: `Hamsuke's eyes fill. "My lord is far too kind, de gozaru!" She tries to bow, and falls over.` },
      ] },
    },
  },

  zenberu: {
    open: () => `"Ha! What is it?"`,
    topics: [
      { id: 'tusk', label: '"Tell me about the Dragon Tusk."', to: 't1' },
    ],
    nodes: {
      t1: { text: `"Losers!" Zenberu thumps his chest happily. "Every tribe that lost the old war, what was left of them came together, and the strongest ruled. That was me." He grins. "Nobody leads losers by being kind."`, opts: [
        { label: '"Would you ever leave them?"', to: 't2' },
        { label: '"And if someone beat you?"', reply: `"Then they would lead the Dragon Tusk!" He laughs hugely. "Want to try?"` },
      ] },
      t2: { text: `"Leave?" Zenberu stops laughing long enough to think about it. "They lost everything once already. If I go, who hits the next thing that comes out of the trees?" The grin comes back. "Come and get me for a good fight, and I am home for supper. Any day! But I am home for supper."`, opts: [
        { label: '"They\'re lucky to have you."', aff: 3, reply: `"Ha! Tell them that. They say I snore."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ Foresight
  hekkeran: {
    open: () => `"Hey. What's up?"`,
    topics: [
      { id: 'workers', label: '"Why be a worker and not an adventurer?"', to: 'w1' },
    ],
    nodes: {
      w1: { text: `"The Guild won't touch half the jobs that pay. We will." Hekkeran shrugs. "And nobody tells us which jobs are beneath us. Some of them are. We take them anyway, and we sleep fine."`, opts: [
        { label: '"And Imina?"', to: 'w2' },
      ] },
      w2: { text: `"Ah." He grins, and drops his voice. "Don't tell her I told you. When there's enough put by, we're going to stop. A house somewhere boring. She'll hate it for a month and then love it."`, opts: [
        { label: '"I hope you get there."', aff: 3, reply: `"Me too." Then, louder: "Not a word."` },
      ] },
    },
  },

  imina: {
    open: () => `Imina's eyes narrow. "What do you want?"`,
    topics: [
      { id: 'trust', label: '"You don\'t trust anyone, do you?"', to: 'i1' },
    ],
    nodes: {
      i1: { text: `"I trust four people. Three are on my team." She doesn't say who the fourth is, or whether they're alive. "Workers who trust strangers end up in ditches."`, opts: [
        { label: '"What would it take?"', to: 'i2' },
      ] },
      i2: { text: `"Time. Coin that comes when you said. Not smiling too much." A pause. "You're doing all right on the third one."`, opts: [
        { label: '"I\'ll work on the other two."', reply: `"Do." She almost smiles, and catches herself in time.` },
      ] },
    },
  },

  roberdyck: {
    open: () => `"Peace to you. How can I help?"`,
    topics: [
      { id: 'temple', label: '"Why leave your temple?"', to: 'r1' },
    ],
    nodes: {
      r1: { text: `"The temple charged for healing, and charged more for more healing." Roberdyck's voice is mild. "I began to wonder why the gods should want paying. I have not found an answer that satisfied me."`, opts: [
        { label: '"So now you heal for pay instead?"', to: 'r2' },
      ] },
      r2: { text: `"For my team, yes. For anyone else on the road, for nothing." He smiles. "Half my share goes to the poor wards in Arwintar. Hekkeran calls me a bad investment. He has never once asked me to stop."`, opts: [
        { label: '"He sounds like a good friend."', aff: 2, reply: `"The best," Roberdyck says simply. "Do not tell him; he will raise my share and I will have to give that away too."` },
      ] },
    },
  },

  arche: {
    open: () => `Arche looks up. Her eyes are older than the rest of her. "Yes?"`,
    topics: [
      { id: 'sisters', label: '"You have sisters?"', to: 's1', need: (c) => notYet(c, 10, 'she doesn\'t talk about her family with strangers') },
      { id: 'talent', label: '"I hear you can see magic."', to: 't1' },
    ],
    nodes: {
      s1: { text: `"Ureirika and Kuuderika. Twins, and very small." The smallest softening. "My parents still think we are a noble house. They spend money we haven't had for years, and the creditors come to me."`, opts: [
        { label: '"Why not leave them?"', to: 's2' },
      ] },
      s2: { text: `"I mean to. With the girls." Her hands tighten on her staff. "One more good job. Enough for a house and a year. Then I take them and go, and my parents can explain themselves to the creditors."`, opts: [
        { label: '"Where would you go?"', to: 's3' },
        { label: '"I hope you make it."', aff: 3, reply: `"I will." It doesn't sound like a hope. It sounds like a plan.` },
      ] },
      s3: { text: `"Somewhere far. Somewhere nobody knows the name Furt." She looks out of the window. "The girls want a garden. I've never grown anything in my life. I'll learn."`, opts: [
        { label: '"I could help you get there."', when: (c) => c.myGuild, aff: 3, reply: `Arche looks at you for a long moment, weighing it like coin. "...We'll see," she says. It's not a no.` },
        { label: '"You\'ll learn."', aff: 1, reply: `"I learned magic most people never reach. A garden can't be harder." She doesn't sound sure.` },
      ] },
      t1: { text: `"A Talent. I see a caster's power around them, like heat over a road: what tier of magic they can reach." She tilts her head. "At the Academy I saw my teacher's. Fluder Paradyne. Like standing next to a bonfire."`, opts: [
        { label: '"What do you see around me?"', to: 't2' },
      ] },
      t2: { text: (c) => {
        if (!c.caster) return `Arche looks at you, frowning slightly. "Nothing. You're not a caster." She seems to find that restful. "Most people aren't."`;
        if (c.lvl >= 60) return `Arche looks at you, and the colour goes out of her face. She takes a step back, and another, with one hand over her mouth. "Don't," she says, when she can. "Don't stand so close. Please."`;
        if (c.lvl >= 25) return `Arche looks at you, and her eyes widen. "...That's more than anyone I know but my teacher." She swallows. "Who taught you?"`;
        return `Arche looks at you, and nods. "A caster. Not bad. You'll get further if you study." Her mouth twitches. "Everyone does."`;
      }, opts: [] },
    },
  },

  gondo: {
    open: () => `Gondo puts his mug down, more or less where the table is. "Eh?"`,
    topics: [
      { id: 'runes', label: '"Tell me about runes."', to: 'r1' },
    ],
    nodes: {
      r1: { text: `"Runes!" Gondo brightens. "My father cut runes that would make a blade sing. His father before him. Now the smiths say a rune costs more than it's worth, and the young ones won't learn, and the old ones die." He glares into the mug. "I can't cut them like he could. Worse than an apprentice. But somebody has to find out how it's done again, or it's gone forever."`, opts: [
        { label: '"Why did runes die?"', to: 'r2' },
        { label: '"Why keep at it, if you\'re bad at it?"', to: 'r3' },
      ] },
      r2: { text: `"Magic." He spits the word. "Any half-trained caster can enchant a blade with a spell in an afternoon. A rune takes weeks, and you need gold and silver for the inlay. Who pays for the slow way?"`, opts: [
        { label: '"Then why bother?"', to: 'r3' },
      ] },
      r3: { text: `"Because the slow way lasts." He taps the table with a thick finger. "And because my father's hands knew something nobody's hands know now. If I let it go, it's gone. Not lost. Gone."`, opts: [
        { label: '"Then don\'t let it go."', aff: 3, reply: `Gondo looks at you, and then for a long time at his own hands. "...No," he says. "No, I won't."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ Carne Village: Enri's little sister
  nemu: {
    open: (c) => `Nemu looks up at you${c.lvl >= 10 ? ' a long way, very seriously' : ''}. "Hello! Are you an adventurer?"`,
    topics: [
      { id: 'day', label: '"The day the knights came..."', to: 'd1', when: (c) => c.f('carne.raided') },
      { id: 'sister', label: '"Your sister works hard."', to: 's1' },
      { id: 'nfirea', label: '"Do you know Nfirea?"', to: 'n1', when: (c) => c.alive('nfirea') && c.arc('bareare_move') },
    ],
    nodes: {
      d1: { text: (c) => `Nemu thinks about it with her whole face. "Enri held my hand so hard it hurt. We ran into the trees and a knight came, and then there was a black door in the air and a skeleton came out of it in a big robe." ${c.f('carne.emmots') ? '"Mother and Father hid in the cellar. They came out after."' : 'She stops. "Mother and Father didn\'t come out of the house."'}`, opts: [
        { label: '"A skeleton? Weren\'t you frightened?"', to: 'd2' },
        { label: '"I\'m sorry, Nemu."', to: 'd3', when: (c) => !c.f('carne.emmots'), aff: 3 },
      ] },
      d2: { text: `"Yes." She says it as if it were obvious. "But then he killed the knights, and he gave Enri a horn, and he talked to us very politely. Skeletons who are polite are all right. Enri says I'm not to tell people that."`, opts: [
        { label: '"Your sister is wise."', reply: `"She's the wisest," Nemu agrees.` },
        { label: '"Do you know who he was?"', to: 'd4' },
      ] },
      d3: { text: `Nemu nods, and looks at her feet for a while. "Enri cries at night when she thinks I'm asleep. I pretend I'm asleep so she can." She looks up. "Is that a lie? Pretending?"`, opts: [
        { label: '"No. That\'s kindness."', aff: 4, trust: 2, reply: `Nemu thinks about that, and decides she likes it. "Then I'm kind every night."` },
        { label: '"A small one. A good one."', aff: 2, reply: `"A good lie." She tries the words out. "All right."` },
      ] },
      d4: { text: `"Ainz Ooal Gown." She says it carefully, the way she has practised. "He said it was his name. He said if we ever needed help again, we should..." She frowns. "I forget the rest. Enri remembers."`, opts: [
        { label: '"Would you like to see him again?"', reply: `Nemu thinks about it for a long time. "Only to say thank you," she says. "And then go home."` },
      ] },
      s1: { text: `"She does everything." Nemu counts on her fingers. "The field, and the house, and the goblins, and me." She runs out of fingers. "I help. I carry water. I'm getting stronger. Look."`, opts: [
        { label: 'Look', to: 's2' },
        { label: '"You should play, too."', reply: `"I do play," Nemu says, offended. "Carrying water is a game if you count."` },
      ] },
      s2: { text: (c) => `She makes a fist and holds up her arm, and there is nothing there at all. "${c.f('carne.goblins') ? 'The goblins say I\'ll be as strong as Enri. They call her big sister. They call me little big sister.' : 'Enri says I\'ll be strong like Father.'}"`, opts: [
        { label: '"That\'s a very strong arm."', aff: 3, reply: `Nemu beams so hard her eyes go shut.` },
        { label: '"Keep carrying water, then."', to: 's3' },
      ] },
      s3: { text: `"I will." She picks up a bucket that is nearly as big as she is, to show you. "When I'm big I'm going to be the one who does everything, and Enri can sit down."`, opts: [
        { label: '"She\'d like that."', aff: 2, reply: `"She'd say no," Nemu says, and lugs the bucket off. "But she'd like it."` },
      ] },
      n1: { text: `Nemu puts her hands over her mouth and giggles into them. "He likes Enri. He goes red. Everybody knows except Enri."`, opts: [
        { label: '"Should someone tell her?"', to: 'n2' },
        { label: '"That\'s their business, Nemu."', reply: `"Everything is everybody's business in Carne," Nemu says wisely. It is the truest thing anyone has told you here.` },
      ] },
      n2: { text: `"I tried." She sighs, the way grown-ups sigh. "I said, 'Nfirea likes you,' and Enri said, 'Of course he does, we're friends,' and went to feed the chickens."`, opts: [
        { label: '"Give it time."', reply: `"I've given it ages," Nemu says.` },
        { label: '"Maybe he should tell her himself."', to: 'n3' },
      ] },
      n3: { text: `Nemu looks at you as if you have said something very clever. "I'll tell him you said so." She runs off before you can stop her.`, opts: [
        { label: '(Let her go)', reply: `Somewhere across the village you hear a small voice shouting Nfirea's name.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the master of the Tomb (spoken to in the Throne
  // Room after your audience, and on the road to Feo Berkana)
  ainz: {
    sub: 'Master of the Great Tomb of Nazarick',
    open: (c) => (c.g.tomb?.berkana ? `The Sorcerer King turns his head. The red lights in the skull settle on you. "Yes?"` : `The red lights in the skull find you from the throne. "You may speak."`),
    topics: [
      { id: 'banners', label: '"Forty-one banners..."', to: 'b1', when: (c) => !!c.g.tomb && !c.g.tomb.berkana },
      { id: 'world', label: '"What do you want with this world?"', to: 'w1', when: (c) => !!c.g.tomb },
      { id: 'servants', label: '"Your servants worship you."', to: 'v1', when: (c) => !!c.g.tomb && (!c.g.tomb.berkana || c.servant) },
      { id: 'runes', label: '"Why runes?"', to: 'r1', when: (c) => !!c.g.tomb?.berkana },
      { id: 'dragon', label: '"The dragon lord..."', to: 'k1', when: (c) => !!c.g.tomb?.berkana && !!c.flags['berkana.lord'] },
    ],
    nodes: {
      b1: { text: `"One for each of us." He does not look at them. "Each of the Forty-One made something of this place. A floor. A servant. A joke nobody else understood." Something in the voice changes, a very little. "They are not here now."`, opts: [
        { label: '"Where are they?"', to: 'b2' },
        { label: '"And you stayed."', to: 'b3' },
      ] },
      b2: { text: `"Gone." A long pause. "To lives elsewhere. Work. Families. Things that mattered more." He says it with no anger at all, which is worse than anger. "I do not blame them."`, opts: [
        { label: '"Then why keep their banners?"', to: 'b3' },
        { label: '"Perhaps some of them came here too."', to: 'b4' },
      ] },
      b3: { text: `"Because it is ours." The skull turns to the banners at last. "Someone must keep the house. Someone must still be home, if any of them comes back."`, opts: [
        { label: '"They would be proud of what you kept."', aff: 3, mem: 'Said my friends would be proud of what I kept', reply: `The red lights dim, and come back. "...Perhaps," he says. "That will do."` },
        { label: '"That sounds lonely."', to: 'b4' },
      ] },
      b4: { text: `He is silent so long you think he will not answer. "If any of them is in this world," he says at last, "they will hear the name Ainz Ooal Gown. I will make certain it is a name that every land knows. That is all I can do for them now."`, opts: [
        { label: '"Then I hope they hear it."', aff: 2, reply: `"So do I." And then, more briskly, as if he has caught himself: "You may go."` },
        { label: '"That is why you took the name."', reply: `"Perceptive." He does not say yes. He does not need to.` },
      ] },
      w1: { text: (c) => `"To know it." He spreads one hand. "Its magic. Its people. ${c.g.tomb?.berkana ? 'Its runes.' : 'Its strong ones.'} What it has that I do not, and what it has that could hurt what is mine."`, opts: [
        { label: '"And then?"', to: 'w2' },
        { label: '(Insight) Watch him, not the hand', check: { name: 'Insight', attr: 'wis', skill: 'insight', base: 0.3, pass: 'w3', fail: 'w4' } },
      ] },
      w2: { text: `"And then we shall see." It is said grandly, and with a great deal of confidence. You have the odd feeling it is not an answer he has.`, opts: [
        { label: '"You don\'t know yet."', to: 'w3' },
        { label: '"Fair enough."', reply: `"Quite."` },
      ] },
      w3: { text: `For a moment, behind the grandeur, something is less sure of itself than it sounds: a pause a breath too long, a hand that does not know where to rest. Then it is gone, and he is the master of the Tomb again. "Nazarick will be safe," he says. "Everything else follows from that."`, opts: [
        { label: '"That is a good place to start."', aff: 2, trust: 1, reply: `"I think so too." It sounds, very slightly, like relief.` },
      ] },
      w4: { text: `There is nothing to read. A skull is a skull, and the lights in it do not change. "You are staring," he observes.`, opts: [
        { label: '"Forgive me."', reply: `"There is nothing to forgive. Everyone stares."` },
      ] },
      v1: { text: `"They do." It is said without pride. "They were made to. Each of them believes I am wiser and greater than I..." He stops. "...than they can imagine. They deserve a master who is all of that."`, opts: [
        { label: '"Aren\'t you?"', to: 'v2' },
        { label: '"Then be that master."', aff: 2, reply: `"I intend to." The red lights burn a little brighter. "Every day."` },
      ] },
      v2: { text: `"Demiurge believes I planned the whole of the last month from the first day." A pause, a shade too long. "Naturally, I did."`, opts: [
        { label: '"Your secret is safe with me."', aff: 3, trust: 2, mem: 'Said my secret was safe with them', reply: `"There is no secret," says the Sorcerer King, a little too quickly. Then, more slowly: "...But I will remember that you said so."` },
        { label: '"Naturally."', reply: `"Quite," says the Sorcerer King, and that is all you will get.` },
      ] },
      r1: { text: `"Because nobody else has them." He watches the gate go by. "Magic, every land has, more or less of it. A craft that the world has let die, that only a handful of old dwarves still understand, is a thing that may be found nowhere else. I collect such things."`, opts: [
        { label: '"Nowhere else in this world?"', to: 'r2' },
        { label: '"You collect things?"', to: 'r3' },
      ] },
      r2: { text: `The skull turns to you. "In this world," he agrees, after a moment, "or in any other." And you have the feeling you have touched something he would rather you had not.`, opts: [
        { label: '"Gondo will be glad of a patron."', reply: `"Gondo will be very busy," says the Sorcerer King, with something like satisfaction.` },
        { label: '(Let it go)', aff: 1, reply: `He nods, very slightly, as if to thank you for it.` },
      ] },
      r3: { text: `"Rarities. Old things. Things there is only one of." For the first time he sounds almost warm. "My friends and I spent years gathering them. One does not lose the habit."`, opts: [
        { label: '"I understand that."', aff: 2, reply: `"Do you? Good." The red lights go back to the road.` },
        { label: '"Even people?"', to: 'r2' },
      ] },
      k1: { text: (c) => (c.flags['berkana.lord'] === 'knelt' ? `"He knelt." The Sorcerer King sounds faintly surprised still. "You did that. I had expected to kill him."` : `"He would not listen." It is said without heat. "He called himself a dragon lord. He was not one, and did not know it. Such people are always the last to know."`), opts: [
        { label: '"Was it necessary?"', to: 'k2' },
        { label: '"His son is more use to you."', to: 'k3' },
      ] },
      k2: { text: `"Necessary." He weighs the word. "He threatened what is mine, in front of his whole house. Had I let it pass, every one of them would have tried me in turn. One death now saves many later." A pause. "That is how I choose to see it."`, opts: [
        { label: '"It\'s a fair way to see it."', reply: `"I am glad you think so."` },
        { label: '"Is it how you feel it?"', aff: 1, reply: `The red lights hold on you a long moment. "I find," he says, "that I do not feel very much, about such things. It is a convenience. Mostly."` },
      ] },
      k3: { text: `"Hejinmal reads." He says it as if it were the highest praise he knows. "A dragon who reads, in a palace full of dwarven books. I could have done much worse."`, opts: [
        { label: '"He wants to show someone a treatise on drainage."', aff: 2, reply: `"Then someone will be shown it," says the Sorcerer King gravely. "I have assigned worse duties."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the King's daughter (at court, after the audience)
  renner: {
    sub: 'Third Princess of Re-Estize',
    open: () => `Princess Renner turns to you with a smile like the sun coming out. "Please. Ask me anything. Nobody ever does."`,
    topics: [
      { id: 'climb', label: '"Your guard, Climb..."', to: 'c1' },
      { id: 'reform', label: '"They say slavery was ended at your word."', to: 'f1' },
      { id: 'lakyus', label: '"Lady Lakyus..."', to: 'l1', when: (c) => c.alive('lakyus') },
      { id: 'fires', label: '"The night of the fires..."', to: 'x1', when: (c) => c.arc('capital_riot') },
    ],
    nodes: {
      c1: { text: `Her face lights, and she looks across at the young soldier standing very straight behind her. "Climb has been with me since he was very small. I found him, you know. Nobody else wanted him." She smiles. "Now he is mine."`, opts: [
        { label: '"He is very devoted to you."', to: 'c2' },
        { label: '(Insight) Watch her eyes, not her smile', check: { name: 'Insight', attr: 'wis', skill: 'insight', base: 0.2, pass: 'c3', fail: 'c4' } },
      ] },
      c2: { text: `"He is." Something in her voice goes soft and pleased, like a cat in the sun. "He would die for me. He tells me so. I tell him not to be silly." She tilts her head. "He would, though."`, opts: [
        { label: '"Let us hope he never has to."', reply: `"Oh, let us," says the princess warmly.` },
        { label: '"You are lucky to have him."', aff: 2, reply: `"Yes," she says, and for once it sounds like something she means all the way down.` },
      ] },
      c3: { text: `Her smile is perfect. Her eyes, while she says "mine," are not smiling at all: they are perfectly still, and they are looking at Climb the way a collector looks at the best piece in the cabinet. Then she blinks, and they are warm again, and you are not sure you saw it.`, opts: [
        { label: '(Say nothing)', mem: 'Looked at me a moment too long', reply: `Princess Renner smiles at you, sweetly, and you have the uncomfortable feeling that she knows exactly what you saw.` },
        { label: '"He is lucky to have you."', reply: `"Isn't he?" says the princess.` },
      ] },
      c4: { text: `She looks at Climb as anyone would look at an old friend: fondly, and a little sadly, as if he were a puppy that has grown too big for the house. It is a lovely thing to see.`, opts: [
        { label: '"You care for him."', aff: 1, reply: `"More than anyone in this castle," she says, and you believe her.` },
      ] },
      f1: { text: `"Not at my word. I only wrote it down." She folds her hands. "My father signed it. The nobles let him, because they did not think it would change anything." She looks at you brightly. "They were nearly right."`, opts: [
        { label: '"Nearly?"', to: 'f2' },
        { label: '"It was still well done."', aff: 2, reply: `"Thank you." She seems to mean it. "So few people say so."` },
      ] },
      f2: { text: `"A law is paper." Her voice does not change at all. "The Eight Fingers still keep their houses, and the nobles who drink in them still sit in my father's council. Climb thinks I weep about it at night." The smile again. "Somebody must."`, opts: [
        { label: '"What would you do about it?"', to: 'f3' },
        { label: '"That must be hard."', reply: `"It is very hard," agrees the princess, "to be the only one who sees."` },
      ] },
      f3: { text: `"Me?" She laughs, a lovely silver sound. "I am the third princess. I write letters, and I have ideas that the council finds charming. I am the least dangerous person in this room." She does not look away from you as she says it.`, opts: [
        { label: '"Of course, Highness."', reply: `"Of course," she agrees.` },
        { label: '"I don\'t believe you."', mem: 'Said they did not believe me', reply: `"Nobody ever does," says Princess Renner, perfectly pleasantly, "until it is too late to matter." And then, brightly: "I mean about my ideas."` },
      ] },
      l1: { text: `"Lakyus is my dearest friend." She means that; you can hear it. "She is the only person at court who argues with me. Everybody else agrees with whatever I say and then does as they like."`, opts: [
        { label: '"She speaks well of you."', aff: 2, reply: `"Does she?" The princess looks genuinely pleased. "She tells me I worry too much about the kingdom. I tell her she worries too little about herself."` },
        { label: '"Why does she argue?"', to: 'l2' },
      ] },
      l2: { text: `"Because she thinks I am too good." Renner smiles. "She keeps trying to protect me from how bad things are. She does not know I already know. It would hurt her to find out."`, opts: [
        { label: '"Then don\'t tell her."', reply: `"I never do," says the princess.` },
      ] },
      x1: { text: `For a moment the princess is quite still. "The demons came out of the fire, and Lakyus and her team fought them in the streets, and the adventurer Momon fought their master. And in the morning the city was still here." She smiles. "Mostly."`, opts: [
        { label: '"Where were you?"', to: 'x2' },
        { label: '"Momon saved the city."', reply: `"Momon did." Something in how she says it makes the name sound like a password.` },
      ] },
      x2: { text: `"Here. With Climb." She looks out of the high windows at the city. "He wanted to go out and fight. I would not let him. I told him I was afraid." The smile. "I was not afraid at all, as it happens. I knew exactly how it would end."`, opts: [
        { label: '"How could you know?"', reply: `"Oh, I guess things," says Princess Renner. "It is my only talent." She turns away to speak to someone else.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the Tomb's butler (on the Ninth Floor)
  sebas: {
    sub: 'Butler of Nazarick',
    open: () => `Sebas Tian inclines his head, exactly as far as courtesy asks. "How may I be of service?"`,
    topics: [
      { id: 'maker', label: '"Who made you, Sebas?"', to: 'm1' },
      { id: 'humans', label: '"What do you think of humans?"', to: 'h1' },
      { id: 'tuare', label: '"Tuare..."', to: 't1', when: (c) => c.f('tuare.met') && c.arc('six_arms') },
    ],
    nodes: {
      m1: { text: `"The Supreme Being Touch Me." The name is said the way some men speak of their fathers and fewer of their gods. "He was the strongest of the Forty-One, and the most just. He used to say that when someone is in trouble, it is only natural to help them."`, opts: [
        { label: '"Is that what you believe?"', to: 'm2' },
        { label: '"And Demiurge?"', to: 'm3' },
      ] },
      m2: { text: `"It is what I was made to believe." He considers it with great care. "I find that I would believe it anyway. That is perhaps the best gift a maker can give."`, opts: [
        { label: '"Not everyone here would agree."', to: 'm3' },
        { label: '"He chose well."', aff: 3, reply: `Sebas bows, a little lower than before. "Thank you. I will think of that."` },
      ] },
      m3: { text: `A very small pause. "Demiurge was made by the Supreme Being Ulbert Alain Odle. Lord Ulbert and Lord Touch Me..." He chooses the next word. "...did not always agree. Demiurge and I do not always agree either. We both serve the master. That is enough."`, opts: [
        { label: '"Do you dislike him?"', to: 'm4' },
        { label: '"Spoken like a butler."', reply: `"I hope so," says Sebas, gravely. "It is what I am."` },
      ] },
      m4: { text: `"I respect him." It is said without hesitation, and also without warmth. "He is the cleverest of us. He sees a human and sees a use. I see a human and see a human." He straightens a cuff that does not need it. "Perhaps our makers would be pleased that we still argue."`, opts: [
        { label: '"I prefer your way."', aff: 3, trust: 2, mem: 'Said they preferred how I see people', reply: `"Please do not say so where Demiurge can hear," says Sebas, and there is the very faintest smile under the beard.` },
        { label: '"There\'s room for both."', aff: 1, reply: `"So the master believes," says Sebas. "So I believe."` },
      ] },
      h1: { text: `"Fragile." He says it gently. "Short-lived. Often foolish, often cruel. And now and then, braver than they have any right to be." He looks at you. "The master permits me my... softness. Not everyone in the Tomb shares it."`, opts: [
        { label: '"I\'m glad someone here has it."', to: 'h2' },
        { label: '"Is it a weakness?"', to: 'h3' },
      ] },
      h2: { text: `"Do not rely on it, I beg you." It is quite sincere. "If the master orders otherwise, I will obey. That is also what I am."`, opts: [
        { label: '"I understand."', trust: 2, reply: `"Thank you." He seems relieved you do.` },
      ] },
      h3: { text: (c) => (c.arc('six_arms') ? `"Demiurge would say so." Sebas folds his hands behind his back. "I once nearly lost the master's trust for the sake of one human girl. I would do it again. Whether that is weakness, the master has not yet told me."` : `"Demiurge would say so." Sebas folds his hands behind his back. "I have not yet been made to choose between it and my duty. I pray to the Supreme Beings that I never am."`), opts: [
        { label: '"It isn\'t."', aff: 2, reply: `"You are kind." He bows. "It may still be both."` },
      ] },
      t1: { text: `Something in the old face eases. "Tuare is well. She is a maid of this floor now, and works harder than she needs to, and is afraid of nothing here except Lady Albedo, which is wise of her."`, opts: [
        { label: '"You saved her."', to: 't2' },
        { label: '"Is she happy?"', to: 't3' },
      ] },
      t2: { text: `"I picked her up out of the gutter." He says it flatly. "That is not the same thing. The master saved her. He let her stay." A pause. "I am more grateful for that than for anything he has ever given me."`, opts: [
        { label: '"Then she was lucky twice."', aff: 2, reply: `"Yes," says Sebas, and the very faint smile comes back.` },
      ] },
      t3: { text: `"She sings while she works, when she thinks no one is listening." He looks away down the corridor. "I take care to be no one, at those times."`, opts: [
        { label: '"That\'s kind of you."', aff: 3, reply: `"It is the least I can do," says Sebas. "Most days it is also the most."` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the Overseer (in the Throne Room, on the Tenth Floor)
  albedo: {
    sub: 'Overseer of the Floor Guardians',
    open: () => `Albedo regards you from the top of the steps, black wings folded, smiling exactly as much as is required. "Well?"`,
    topics: [
      { id: 'master', label: '"Lord Ainz..."', to: 'a1' },
      { id: 'maker', label: '"Who made you?"', to: 'k1' },
      { id: 'left', label: '"The ones who left..."', to: 'x1', need: (c) => (c.aff < 10 && !c.servant ? 'she will not talk of that with a stranger' : null) },
    ],
    nodes: {
      a1: { text: `The change in her is immediate and total: the cool smile goes warm, her wings stir, her hands come together under her chin. "Lord Ainz is the greatest of all the Supreme Beings. The kindest. The wisest. The most..." She catches herself, and smooths her dress. "You had a question."`, opts: [
        { label: '"You love him."', to: 'a2' },
        { label: '"Does he know?"', to: 'a3' },
      ] },
      a2: { text: `"With all that I am." It is not a confession. It is a statement of fact, like the floor being stone. "And all that I am was made for him."`, opts: [
        { label: '"Made?"', to: 'k1' },
        { label: '"He is lucky."', aff: 3, reply: `Albedo looks at you properly for the first time, and her smile is almost real. "You have good judgment. Keep it."` },
      ] },
      a3: { text: `"He knows." The wings give a small, satisfied rustle. "He is... modest, about it. Shy, I think. It will not last." She smiles. Several of the Death Knights by the door shift their feet.`, opts: [
        { label: '"I wish you luck."', aff: 2, reply: `"Luck," says Albedo, "is for those who have not planned."` },
        { label: '"And Shalltear?"', reply: `The smile does not move by a hair. "Shalltear," says Albedo pleasantly, "is a dear colleague, and is welcome to her opinions."` },
      ] },
      k1: { text: `"The Supreme Being Tabula Smaragdina." She says the name with care, as if it were a fragile thing. "He wrote everything I am. Every line." A pause, very small. "Almost every line."`, opts: [
        { label: '"Almost?"', to: 'k2' },
        { label: '"He wrote you well."', aff: 2, reply: `"He did," Albedo agrees, and seems pleased that you noticed.` },
      ] },
      k2: { text: `For a moment something moves behind her eyes that you cannot name. Then she smiles, and looks up at the empty throne. "The last line is the one that matters." She does not say what it was.`, opts: [
        { label: '(Say nothing)', reply: `Albedo goes back to her work, humming.` },
      ] },
      x1: { text: `Albedo's smile stays exactly where it is, and goes cold all the way through, like a lake freezing. "They left him." Four words, with nothing in them at all. "Forty of them. One by one. He waited, and they did not come back."`, opts: [
        { label: '"Perhaps they had reasons."', to: 'x2' },
        { label: '"He still keeps their banners."', to: 'x3' },
      ] },
      x2: { text: `"Perhaps." Her voice is very soft. "If any of them should ever come back, I should very much like to hear those reasons. In person." She smooths her gloves, finger by finger. "You will not repeat that."`, opts: [
        { label: '"I won\'t."', trust: 2, mem: 'Heard what I think of the ones who left, and kept quiet', reply: `"No," Albedo agrees, "you will not." She smiles, and it is warm again, which is somehow worse.` },
      ] },
      x3: { text: `"He does." For a moment she looks almost unhappy. "He is too kind to take them down. That is why he needs someone who is not."`, opts: [
        { label: '"And that is you."', reply: `"That," says Albedo, "is me." She turns back to the throne.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the Fifth Floor's Guardian (on the Glacier)
  cocytus: {
    sub: 'Guardian of the Fifth Floor',
    open: () => `Cocytus turns his head, mandibles clicking. Cold comes off him in a breath of white. "SPEAK."`,
    topics: [
      { id: 'blade', label: '"Your sword..."', to: 'b1' },
      { id: 'lizards', label: '"The lizardmen..."', to: 'l1', when: (c) => c.f('lizardmen.subjugated') },
      { id: 'warriors', label: '"What makes a warrior?"', to: 'w1' },
    ],
    nodes: {
      b1: { text: `One of his four hands comes to rest on the great blade at his side. "THIS. WAS. GIVEN. TO. ME. BY. MY. CREATOR. THE. SUPREME. BEING. WARRIOR. TAKEMIKAZUCHI."`, opts: [
        { label: '"He must have trusted you."', to: 'b2' },
        { label: '"Do you miss him?"', to: 'b3' },
      ] },
      b2: { text: `"HE. TRUSTED. ME. TO. BE. WORTHY. OF. IT." The mandibles click once. "EACH. DAY. I. TRAIN. SO. THAT. WHEN. HE. RETURNS. HE. WILL. SEE. THAT. I. WAS."`, opts: [
        { label: '"Will he return?"', to: 'b3' },
        { label: '"I am sure you are."', aff: 2, reply: `"THAT. IS. FOR. HIM. TO. SAY." But he stands a little straighter.` },
      ] },
      b3: { text: `Cocytus is silent a long while. Frost creeps out across the snow from his feet. "HIS. BANNER. STILL. HANGS. IN. THE. THRONE. ROOM. THE. MASTER. WILL. NOT. HAVE. IT. TAKEN. DOWN." Another silence. "I. DO. NOT. KNOW. IF. HE. RETURNS. I. KEEP. THE. BLADE. SHARP."`, opts: [
        { label: '"That is all any of us can do."', aff: 3, trust: 1, reply: `"YES." A pause. "THAT. IS. ALL."` },
      ] },
      l1: { text: `"THEY. FOUGHT. WELL." He says it with deep approval. "OUTNUMBERED. OUTMATCHED. THEY. DID. NOT. RUN. ZARYUSU. SHASHA. CAME. TO. MEET. ME. KNOWING. HE. WOULD. DIE." The mandibles click. "I. ASKED. THE. MASTER. TO. LET. ME. RULE. THEM. RATHER. THAN. END. THEM. HE. ALLOWED. IT."`, opts: [
        { label: '"Why spare them?"', to: 'l2' },
        { label: '"They are lucky in their master."', aff: 2, reply: `"I. HOPE. THEY. THINK. SO." He seems genuinely uncertain.` },
      ] },
      l2: { text: `"A. WARRIOR. IS. NOT. MADE. OF. STRENGTH. ALONE. IT. IS. MADE. OF. WHAT. HE. DOES. WHEN. HE. HAS. NONE." He looks out across the glacier. "TO. DESTROY. THAT. WOULD. BE. A. WASTE. AND. IT. WOULD. NOT. BE. WHAT. MY. CREATOR. WOULD. HAVE. DONE."`, opts: [
        { label: '"Then you have honoured him."', to: 'l3' },
      ] },
      l3: { text: `"I. HAVE. TRIED." A pause. "SOMETIMES. I. IMAGINE. THE. MASTER'S. HEIR. A. CHILD. OF. THE. MASTER. AND. I. WOULD. TEACH. THAT. CHILD. TO. HOLD. A. BLADE. AND. IT. WOULD. CALL. ME..." He stops abruptly. "FORGET. THAT. I. SAID. THAT."`, opts: [
        { label: '"Said what?"', aff: 3, reply: `Cocytus looks at you for a long moment, and then, gravely, bows. "THANK. YOU."` },
        { label: '"It\'s a good dream."', aff: 1, reply: `"IT. IS. A. FOOLISH. DREAM." A pause. "IT. IS. MINE."` },
      ] },
      w1: { text: (c) => `He looks you up and down${c.lvl >= 20 ? ', and does not dismiss what he sees' : ''}. "NOT. THE. BLADE. NOT. THE. ARM. THE. MOMENT. BEFORE. THE. BLOW. WHEN. YOU. KNOW. YOU. MAY. NOT. SURVIVE. IT. AND. STRIKE. ANYWAY."`, opts: [
        { label: '"Have you ever known that moment?"', to: 'w2' },
        { label: '"Teach me."', reply: `"NOT. THIS. WAY." A pause. "ASK. ME. FOR. A. LESSON. IN. ARMS. ONE. HOUR. AND. YOU. WILL. LISTEN."` },
      ] },
      w2: { text: (c) => (c.f('lizardmen.subjugated') ? `"ONCE. AT. THE. LAKE." The cold around him deepens. "ZARYUSU. SHASHA. KNEW. HE. COULD. NOT. WIN. HE. STRUCK. ANYWAY." The mandibles click, almost fondly. "I. HAVE. NOT. FORGOTTEN. IT."` : `"NOT. YET." The cold around him deepens. "I. WAIT. FOR. IT. AN. ENEMY. WHO. KNOWS. HE. CANNOT. WIN. AND. STRIKES. ANYWAY. THAT. IS. WORTH. MEETING."`), opts: [
        { label: '"I hope I meet mine well."', aff: 2, reply: `"SO. DO. I." For the first time he sounds as if he means you.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the twins of the Sixth Floor (and Aura on the road
  // to Feo Berkana)
  aura: {
    sub: 'Guardian of the Sixth Floor',
    open: (c) => (c.g.tomb?.berkana ? `Aura bounces on her heels. "What? We're kind of busy. But okay!"` : `Aura looks you over with her hands on her hips. "A guest! What do you want? Make it interesting."`),
    topics: [
      { id: 'maker', label: '"Who made you and Mare?"', to: 'k1' },
      { id: 'beasts', label: '"Your beasts..."', to: 'b1' },
      { id: 'shalltear', label: '"You and Shalltear..."', to: 's1' },
      { id: 'scroll', label: '"That scroll on your back..."', to: 'w1', when: (c) => armed(c.g.S) && !c.g.S.canonGot?.depiction_nature_society },
    ],
    nodes: {
      w1: { text: `Aura's hand goes to it at once. It is rolled up tight and longer than her arm. "You don't touch that. It's a World Item. The master gave one to every Guardian after Shalltear, so nobody can get inside our heads. Not anybody. Not ever."`, opts: [
        { label: '"What does it do?"', to: 'w2' },
        { label: '"I wouldn\'t dream of it."', aff: 1, reply: `"Good answer," says Aura, and keeps her hand on it anyway.` },
      ] },
      w2: { text: `"It's a painting." Her grin comes back. "You unroll it, and then everybody's in it. And there's a way out, and if they find it, they get to keep the painting. So nobody finds it." She pats the scroll. "They don't usually have time to look."`, opts: [
        { label: '"Remind me not to make you angry."', aff: 2, reply: `"I'll remind you once," says Aura generously.` },
      ] },
      k1: { text: `"Lady Bukubukuchagama!" Aura says it like a cheer. "She made both of us at the same time. She was Lord Peroroncino's big sister, and she was the best at everything, and she always won their arguments."`, opts: [
        { label: '"Lord Peroroncino?"', to: 'k2' },
        { label: '"What was she like?"', to: 'k3' },
      ] },
      k2: { text: `"Shalltear's maker." Aura makes a face. "So Shalltear's kind of like my... cousin? Ugh. Don't tell her I said that."`, opts: [
        { label: '"Your secret\'s safe."', aff: 2, reply: `"It better be," Aura says darkly, and then grins.` },
        { label: '"Is that why you argue?"', to: 's1' },
      ] },
      k3: { text: `Aura thinks about it, and her face goes soft for a second. "Loud. Funny. She used to come down here and just sit with us, sometimes, when the others weren't around." She scuffs the grass with a boot. "She hasn't come back."`, opts: [
        { label: '"I\'m sorry, Aura."', aff: 3, reply: `"It's fine!" It's not. "Ainz-sama stayed. That's what counts."` },
      ] },
      b1: { text: `"Oh, you want to see them?" Aura brightens all the way. "There's Fen, he's a fenrir, he's the best boy. And there's loads more. I'm a beast tamer, so they're all mine, and they all do what I say. Mostly."`, opts: [
        { label: '"Mostly?"', to: 'b2' },
        { label: '"Which is the strongest?"', to: 'b3' },
      ] },
      b2: { text: `"There's one in the far part of the forest who won't. But he's sulking, and that doesn't count." She waves a hand. "Don't go in the far part of the forest."`, opts: [
        { label: '"I won\'t."', reply: `"Good," says Aura. "I'd have to clean you up."` },
      ] },
      b3: { text: `"Strongest?" She grins so wide you can see her fangs. "Me. But of the beasts?" She leans in. "That's a secret. If I told you, you might try to fight it, and then I'd have to clean you up."`, opts: [
        { label: '"Fair."', aff: 1, reply: `"I'm always fair," Aura says, and whistles for something enormous.` },
      ] },
      s1: { text: `"She started it." Aura crosses her arms. "She always starts it. She says things about Albedo, and Albedo says things about her, and then they both look at me like I'm supposed to pick, and I'm not picking. I'm a Guardian. I have a floor."`, opts: [
        { label: '"Do you like her?"', to: 's2' },
        { label: '"Very sensible."', reply: `"I know," says Aura.` },
      ] },
      s2: { text: (c) => (c.arc('world_item') ? `Aura thinks about it with obvious reluctance. "...When the master went out to fight her, after somebody got in her head, I was really scared. Like, really." She glares at you. "If you tell her that, I'll feed you to Fen."` : `Aura thinks about it with obvious reluctance. "...She's annoying. But she's ours. Nobody else gets to be mean to her except me." She glares at you. "If you tell her that, I'll feed you to Fen."`), opts: [
        { label: '"Not a word."', aff: 3, trust: 2, mem: 'Kept a secret about Shalltear for me', reply: `"Good." She thumps your arm, quite hard. "You're okay, for a guest."` },
      ] },
    },
  },
  mare: {
    sub: 'Guardian of the Sixth Floor',
    open: () => `Mare clutches his staff to his chest. "U-um... did you want something? I-it's all right if you don't..."`,
    topics: [
      { id: 'walls', label: '"The hills round the Tomb..."', to: 'h1' },
      { id: 'sister', label: '"Your sister..."', to: 's1' },
      { id: 'gloves', label: '"Those gauntlets don\'t match."', to: 'g1', when: (c) => armed(c.g.S) && !c.g.S.canonGot?.avarice_generosity },
    ],
    nodes: {
      g1: { text: `Mare holds them up. One is black, all thorns and claws, and one is white and as fine as a lady's. Both are far too big for him. "Th-they're not supposed to. They're a World Item. The master lent them to me, after Lady Shalltear, so that n-nobody could make me do anything bad."`, opts: [
        { label: '"Are they heavy?"', to: 'g2' },
        { label: '"They suit you."', aff: 2, reply: `"D-do they?" He looks from the claws to the lace and back again, and tries very hard to look like somebody they suit.` },
      ] },
      g2: { text: `"A little." He thinks about it, very seriously. "N-not to carry. It's more that... if the master gave me something this important, then I can't ever lose. So I won't." It is the first thing he has said without looking at his feet.`, opts: [
        { label: '"I believe you."', aff: 3, trust: 1, reply: `Mare remembers his feet. "Th-thank you," he tells them.` },
      ] },
      h1: { text: `"Oh! Th-that was me." He goes pink. "The walls were too easy to see, from outside. So I made the ground come up over them, a-and grass on top. So nobody would know." He looks at his feet. "The master gave me a ring for it."`, opts: [
        { label: '"A ring?"', to: 'h2' },
        { label: '"It was well done."', to: 'h3' },
      ] },
      h2: { text: `He holds out one small hand, shyly. On it is a ring you have only heard of: the guild's own. "The Ring of Ainz Ooal Gown. He said... he said I'd earned it." He looks at it as if it might vanish. "I-I didn't think I had."`, opts: [
        { label: '"He wouldn\'t give it if you hadn\'t."', aff: 3, reply: `Mare stares at you, and then at the ring, and then hides behind his staff. "Th-thank you," says the staff.` },
      ] },
      h3: { text: `"R-really?" He peeks at you over the staff. "Big sister said it was boring magic. Just dirt." A very small, very determined frown. "It was good dirt."`, opts: [
        { label: '"The best dirt."', aff: 2, to: 'h2' },
      ] },
      s1: { text: `"She's really brave." Mare says it with total certainty. "She's not scared of anything. She talks to everybody. I-I'm not very good at that."`, opts: [
        { label: '"You\'re doing fine now."', to: 's2' },
        { label: '"Does she look after you?"', to: 's3' },
      ] },
      s2: { text: `Mare goes pinker. "...I-I am, aren't I?" He thinks about this. "Big sister will be so surprised."`, opts: [
        { label: '"Tell her I said so."', aff: 2, reply: `"I-I will!" He nods hard. "Um. Maybe."` },
      ] },
      s3: { text: `"Always." A small smile. "And I look after her, when she doesn't notice. When she gets into fights with Lady Shalltear I make the ground go soft, so if anybody falls down it doesn't hurt." He looks worried. "D-don't tell her."`, opts: [
        { label: '"I won\'t."', aff: 3, trust: 2, reply: `"Th-thank you." Mare clutches his staff and looks very relieved.` },
      ] },
    },
  },

  // ------------------------------------------------------------------ the Guardian of the first three floors (on the road
  // to Feo Berkana)
  shalltear: {
    sub: 'Guardian of the First, Second and Third Floors',
    open: () => `Shalltear twirls her parasol and looks at you as if you were a cake she has not decided whether to eat. "Mm? You wished to speak with me, de arinsu?"`,
    topics: [
      { id: 'maker', label: '"Who made you?"', to: 'k1' },
      { id: 'albedo', label: '"You and Lady Albedo..."', to: 'a1' },
      { id: 'fight', label: '"They say you once fought the master."', to: 'f1', when: (c) => c.arc('world_item'), need: (c) => (c.aff < 5 && !c.servant ? 'she is not about to discuss that with you' : null) },
    ],
    nodes: {
      k1: { text: `"Lord Peroroncino." She presses a hand to where her heart would be, if it beat. "He made me perfect in every particular. Every single one, de arinsu." She smooths the front of her gown with great care.`, opts: [
        { label: '"Every one?"', to: 'k2' },
        { label: '"He must have been devoted."', to: 'k3' },
      ] },
      k2: { text: `Her eyes narrow to red slits. "Every. One." The parasol stops twirling. "Was there something else you wished to ask, de arinsu? Or shall we see how you look without your blood?"`, opts: [
        { label: '"Nothing else. Every one."', reply: `"Good." The parasol twirls again. "I like you. A little."` },
      ] },
      k3: { text: `"He was." Something sad crosses her face, quickly. "His sister made Aura, and they quarrelled all the time, and he always lost." A little laugh. "I think he liked losing to her. I never understood that."`, opts: [
        { label: '"Siblings are like that."', aff: 2, reply: `"Are they?" Shalltear looks over at Aura, and away again quickly. "How tiresome, de arinsu."` },
      ] },
      a1: { text: `"That gorilla." Shalltear's smile shows a great many teeth. "She thinks that because she is Overseer she has first claim on the master's... attention. She is mistaken, de arinsu."`, opts: [
        { label: '"And you have first claim?"', to: 'a2' },
        { label: '"Gorilla?"', reply: `"You have seen her in her armour," says Shalltear, as if that settles it.` },
      ] },
      a2: { text: `"I," says Shalltear grandly, "am the master's first and truest consort, in all but the details." She considers. "The details are a matter of time. I have a great deal of it. I am undead."`, opts: [
        { label: '"Good luck."', aff: 2, reply: `"Luck!" She laughs, a high pretty sound. "How sweet. You may live, de arinsu."` },
      ] },
      f1: { text: `The parasol stops. For a moment she looks younger than she is, and much less sure. "I do not remember it." Very quietly. "Somebody put their hand inside my head, out in the woods. And then I woke, and the master was there, and they told me what I had done."`, opts: [
        { label: '"It wasn\'t your fault."', to: 'f2' },
        { label: '"Who did it?"', to: 'f3' },
        { label: '"Could it happen again?"', to: 'f4', when: (c) => armed(c.g.S) },
      ] },
      f2: { text: `"The master said so too." She looks at her hands. "He forgave me before I had even asked. That is worse, de arinsu. Do you understand? It is much worse."`, opts: [
        { label: '"Then make it up to him."', aff: 3, trust: 2, reply: `"Every day," says Shalltear fiercely. "Every single day, until the stars go out." Then she remembers you are there, and the parasol twirls again.` },
      ] },
      f4: { text: (c) => (c.g.S.canonGot?.eighth_floor_item ? `Her hand goes to a red cord at her waist, and finds nothing on it. The look she gives you could strip paint. "The master gave me something so that it could not. I do not have it any more, de arinsu. We both know why."` : `Her hand goes to a small silver bell on a red cord at her waist. She shakes it. It makes no sound at all. "Not while I have this. The master gave every Guardian a World Item, after. This is Harpocrates' Bell, from the Eighth Floor." Very quietly: "He gave it to me with his own hand."`), opts: [
        { label: '"Then you are safe."', reply: `"Safe?" The parasol starts to turn again. "I am not the one who needs to be safe, de arinsu."` },
      ] },
      f3: { text: `Her eyes go red all the way through. "I do not know. Yet." The smile that follows is not pretty at all. "But the master is finding out. And when he does, I mean to be there."`, opts: [
        { label: '(Say nothing)', reply: `Shalltear hums a little tune, and goes back to watching the dark.` },
      ] },
    },
  },
};
joinSorcerers(CONVOS); // Gojo's and Sukuna's (data/convos_jujutsu.js)
joinHunter(CONVOS); // Hellsing's own, and what they each make of him (data/convos_hunter.js)
