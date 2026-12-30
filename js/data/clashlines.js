// What the four who can open a domain say while two of them fight it out (#485; the page: game/clashview.js, who speaks and
// when: game/battletalk.js clashLine). The owner: "Like a real struggle between sides. Voice lines and everything too."
//
// Every line is this game's own, nothing is quoted, as in data/battlelines.js, whose OWN takes these in. {who} is the foe.
//   clashin   the two worlds are about to meet          clashread   they read the foe right (push, brace, feint)
//   clashup   gaining ground                            clashfool   the foe read them
//   clashdown losing it                                 laststand   the bar is nearly gone, and they stake something real
//   standhit  and it lands                              standbreak  and it breaks
//   clashsaw  the foe tried a cheap trick, and they saw it coming (what is said over one's own: TRICK_LINES)
// domwon and domlost (who has the field in the end) are in battlelines.js.
const L = (s) => s.split('|').map((x) => x.trim());

export const CLASH_MOMENTS = ['clashin', 'clashup', 'clashdown', 'clashread', 'clashfool', 'laststand', 'standhit', 'standbreak', 'clashsaw'];

export const CLASH_LINES = {
  gojo: {
    clashin: L('Oh, you brought one too! Let\'s see whose holds. | Careful, {who}. Mine doesn\'t have a floor. | Two worlds, one field. Somebody\'s moving out! | Nice place, {who}. Shame about the sky.'),
    clashup: L('Feel that? That\'s the edge of yours, coming loose. | Come on, {who}, push! It\'s no fun otherwise. | A little further... and a little further... | I\'ve still got a hand in my pocket, you know.'),
    clashdown: L('Whoa, whoa. That\'s heavier than it looks! | Okay. You\'ve been practising. | Huh. I actually have to try. | Hey! I just had those stars put in!'),
    clashread: L('Saw it coming. I see everything coming. | You lean before you move, {who}. Did nobody ever tell you? | Wrong hand! | And THAT is why you do your homework.'),
    clashfool: L('Oof. All right. That was clever. | You got me! How did you get me? | Ha! I walked right into that. | Okay, {who}. Now I\'m curious.'),
    laststand: L('Right. No more playing around. | One shot. I like those odds. | Everything I\'ve got, then. All of it. | Stand back, {who}. I\'ve never tried this one.'),
    standhit: L('THERE it is! | How\'s THAT for a dying star? | Ha! Still the strongest thing in the room! | Did you blink? You shouldn\'t have blinked.'),
    standbreak: L('Ah. Too much. That was too much. | And there goes the sky... | Well. It was a good idea. | Oops.'),
    clashsaw: L('Really, {who}? THAT one? | Nice try. I saw you think of it. | Cute. | Nope!'),
  },
  sukuna: {
    clashin: L('You would open a door in my presence, {who}? | Good. Bring it here. I will take it apart. | Let us see what yours is built on. Mine is built on the dead. | Kneel, or be cut down where you stand. It is all one to me.'),
    clashup: L('Is that its wall? It cuts like cloth. | Further back, {who}. Further. | I can hear yours cracking. Can you? | You are running out of ground.'),
    clashdown: L('Hoh. It pushes. | Heh. Good. Lean on it harder. | So there is something in you after all. | You dare...!'),
    clashread: L('I have seen that done better, by men long dead. | Too plain, {who}. Far too plain. | Your eyes told me. You should put them out. | A child\'s trick.'),
    clashfool: L('...Clever. Once. | You will not have that a second time. | Tch! | Hah! You have teeth, {who}!'),
    laststand: L('Then I will burn the whole shrine to be rid of you. | Enough. All of it, at once. | Look well, {who}. Few have seen this, and none have told of it. | You wanted my best? Hold still.'),
    standhit: L('Cut. | Fall. | There. Now you know the distance between us. | Hahaha! Look at it come down!'),
    standbreak: L('...It could not bear me. | So the bones give way before I do. | Tch. Badly built. | Hm. That was the wrong stone to lean on.'),
    clashsaw: L('You would try THAT on me? | I invented that one, {who}. | Pathetic. | Too slow.'),
  },
  trap_trick: {
    clashin: L('Two shows on one stage? Oh, {who}, somebody\'s getting the hook! | Welcome, welcome! Mind the roses, they bite. | Yours is very nice, {who}. Mine has teacups. | Places, everybody! Curtain in three, two...'),
    clashup: L('Look, {who}, your scenery\'s falling over! | A little more garden... just there... lovely. | And the audience leans in! | Is that your wall? It was. It\'s a hedge now.'),
    clashdown: L('Not the hedges! I JUST did the hedges! | Oh, you\'re heavy. That\'s not a compliment. | The show goes on! The show... goes... on! | Who let {who} backstage?'),
    clashread: L('Was THIS your card? | You looked at the wrong hand, {who}. They always do. | Ta-da! | I knew you\'d do that. It\'s written on the back.'),
    clashfool: L('Hey! That was MY kind of trick! | You peeked. You must have peeked. | Oh, that\'s good. May I steal that? | Ow! Heckler!'),
    laststand: L('For my next trick, I\'ll need absolutely everything. | No net this time. Don\'t tell my cat. | Hold your applause, {who}. Hold your breath, too. | All fifty-two at once. I\'ve never got it right in rehearsal!'),
    standhit: L('And THAT\'S the trick! | Fifty-two pickup, {who}! | Did you see that? Did EVERYBODY see that? | Encore!'),
    standbreak: L('...That wasn\'t in the rehearsal. | Oh dear. The whole deck. | And the magician vanishes... | Nobody clap. Please.'),
    clashsaw: L('I wrote that trick, {who}! | Saw the string. | Boo! Old material! | You have to SMILE while you do it.'),
  },
  hellsing: {
    clashin: L('I don\'t go to Hell any more, {who}. It comes when I whistle. | Mind the step. It\'s a long way down. | Pretty. Let\'s see how it burns. | Betsy and I have cleared worse houses than this.'),
    clashup: L('It\'s warm on this side, {who}. You\'ll see. | That\'s your wall gone. I\'d step back. | Slow and steady. I\'ve got all night. I\'ve got all of them. | Hear the chains? They like you.'),
    clashdown: L('Hm. That\'s got some weight behind it. | I\'ve been thrown out of better places. | Easy, Betsy. Let them come. | You push like someone with something to lose.'),
    clashread: L('You breathed in first. They always breathe in first. | Two hundred years, {who}. I\'ve seen that one. | No. | I waited. It\'s most of the job.'),
    clashfool: L('Well. Aren\'t you quick. | That\'ll teach me to stand still. | Good. I\'d have been disappointed. | Ngh. That was the bad shoulder.'),
    laststand: L('One in the barrel. That\'ll do. | I\'ve paid in blood before. Put it on my account. | Last call, {who}. | Hold my hat, Betsy.'),
    standhit: L('Go on down, {who}. Tell them I sent you. | And that\'s the door shut. | Amen. | Never bet against a man who can\'t stay dead.'),
    standbreak: L('Misfire. It happens. | And the gates come off. Of course they do. | Hm. Should have oiled the hinges. | Down I go. I know the way.'),
    clashsaw: L('Heard the click. | I taught that to a fellow once. He\'s dead now. | Not tonight, {who}. | Seen it. Buried it.'),
  },
};

// Over a cheap trick, by which it is (game/clashtricks.js): what is said fits what is seen
export const TRICK_LINES = {
  blue: L('Behind you. No, really! | Mind the pull, {who}.'), tap: L('Boo. | Psst. Up here, {who}.'), red: L('Watch your step! | Careful, {who}. Hot floor.'),
  ankles: L('Watch your feet, {who}. | Were you using those?'), slab: L('Here. Catch. | Your floor, {who}. Take it back.'), ear: L('Hold still. | The next one does not miss, {who}.'),
  eyes: L('Pick a card, {who}. No, really. Any card! | Is THIS your card?'), door: L('Don\'t look down! | Mind the step, {who}!'), grin: L('Smile, {who}! One of us has to. | Say cheese!'),
  grave: L('I never said I\'d aim at you. | Bank shot. Off the headstone.'), chain: L('Nobody ever checks the ground. | You dropped something, {who}. It\'s attached.'), flash: L('Blink, {who}. | No lead in that one. Just the light.'),
};
