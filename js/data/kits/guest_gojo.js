// Satoru Gojo's own classes (data/jujutsu.js says how they open one another; data/guests.js puts them in his tree).
// The first of each three is what he takes when nobody chooses for him: his techniques as they were given to him.
// What the techniques are is the story's; how they work here, and every word of it, is this game's own.
// Four things two sorcerers can both do (a Black Flash is a Black Flash) are written here once, and are named by their id
// in data/kits/guest_sukuna.js.
// Taught outright, beside the three to choose from (data/jujutsu.js gives; what it says and does: data/infinity.js)
export const GIVEN = {
  gb_infinity: ['Infinity|P|You are very nearly touching him. You will go on very nearly touching him'],
};
export default `
# gb_six_sorcerer school:arcane
Cursed Energy Control|b empower:2:.3 then>mp4 fx:power:lapse|Where another sorcerer spends a bucket, he spends a drop
Reads the Residue|d r7 mark:3 mdef_down.6:2 reveal mp6 fx:gaze:lapse|Everybody leaves traces. He can tell you who, and when, and in what sort of mood
Loosens His Collar|b acc_up:3 eva_up:2:12 quick then>steady fx:focus:lapse|It is the only warning you will get, and it looks a good deal like boredom
Special Grade|P matk%6 big%6|There are four grades of sorcerer, and then a drawer for the few who will not go into them
Sugar for the Brain|P mp%6 foefall>mp4|A head that never rests wants a great many sweets
Fashionably Late|P int+2 at3>haste:2,mp6|He could have been here sooner. There was a queue at the cake shop
Rapid Approach|b blink4 quick then>stride1,next10 fx:swift:arcane|There is a crack in the floor where the running began, and nothing at all in between
Two Fingers|s r1 x1.25 blunt push2 hit>!late15 fx:burst:lapse|A flick on the forehead. You will want to sit down
Paper Talismans|s r6 x1.1 root.45:1 ill>x1.25 fx:chains:holy|They are for keeping doors shut. He has decided that you are a door
Field Trip|P inspire%5 matelow>~shield:1|He has brought the whole class. They were told that it would be educational
Never Breaks a Sweat|P thrift%6 full>eva_up:1:12|You have given him your best. He has checked his telephone
Takes the Stairs Four at a Time|P move+1 moved3>mp3,acc_up:1|He is at the top already, and he would like to know what kept you
Point Blank Barrage|s r1 x.65 *3 hit>!def_down:1:.15 fx:blade:curse|Every one of them lands before the first of them has finished hurting
Lowers the Curtain|p a2 @eva_up:2:12 @mindward:2 then>!mark:1 mp12 fx:veil:shadow|It comes down like ink over a glass. Nobody outside will ever know that there was a fight
Raw Output|s r7 x1.3 a1 blunt then>next10 fx:ball:lapse|There is no technique in it. There is only a very great deal of him
After the Flash|P crit>grow3:pow:4,mp3|Once you have landed one, the whole world is a little sharper for the rest of the day
Strongest of His Year|P proud%9 kill>soon20|There were not many in his year. That is not why
Talks All Through It|P curse.4>mp3 ail%8|He will explain what he is about to do to you. It does not help
Warm-Up Is Over|b haste:2 empower:1:.3 full>keep1 fx:rage:lapse|He rolls one shoulder, and then the other one
Watch Closely, Now|s r6 x1.3 then>&next15 fx:orb:lapse|It is a lesson. You are the blackboard
Kicks the Table Over|s cone3 x1.35 blunt slow.5:1 many>mp6 fx:quake:earth|It was somebody's dinner. He says that he will pay for it
Black Flash|s r1 x2.1 crit35 crit>empower:2:.2 fx:bolts:curse|Blow and cursed energy land in the same instant, and for that instant all of the light goes black
Opens the Tap|s r6 a2 x1.8 blunt ign.2 push2 fx:blackhole:lapse|He has been holding it back since he was born. This is him holding it back a little less
Settles It in One|s r2 x1.9 blunt sure hale>x1.3 fx:hammer:lapse|He does hate for a thing to drag on

# ga_gojo_reverse school:arcane
Reverse Cursed Technique|h x2 +35 r3 matk then>~purge fx:heal:holy|One negative multiplied by another. Your arm seems to have grown back
Learned It Dying|h self x1.5 +30 matk me>x1.6 then>empower:1:.2 fx:heal:lapse|He worked it out on the ground, with a hole in his throat and nothing better to do
Burns Out the Rot|a r4 cleanall regen:2 then>~hp8,~mdef_up:1:.2 mp12 fx:cleanse:holy|Poison is only another thing that is not supposed to be in there
Positive Energy|P regen%1.5 heal%10 bane:undead:12|It is good for the living. It is dreadful for anything that ought not to be
Runs It All Day|P mpregen%1 hurt.25>hp3|He has kept it going, on and off, since he was seventeen
Fresh Brain, Every Hour|P tenacity%12 every4>purge|It burns out. He grows another. He would not recommend it
Soul Repair|h x2.6 r2 matk ill>x1.2 fx:heal:spirit|There is a shape that you are meant to be. He pushes you gently back into it
Heals You by Accident|h r4 a1 x1.3 +20 matk then>&mp4 fx:healrain:holy|He was only thinking about something nice
Stitches While Walking|b regen:3:.07 haste:1 cleanse then>slip2 fx:swift:holy|He has not looked down. There is a leg there again
Rebuild the Vessel|p a2 regen:4 shield:2 then>&cleanse,&mp4 fx:healrain:gold|Bone first, then whatever it is that goes on bone
Overflow|s r5 a1 x1.4 holy vs:undead:1.6 then>&hp5 fx:burst:holy|He had some over. It has to go somewhere
Gives the Curse a Kindness|s r4 x1.6 holy vs:demon:1.5 vs:undead:1.5 kill>&regen:2 fx:pillar:holy|It was made out of misery. It has no idea what to do with this
Back From the Edge of It|P laststand%14 low>hp15,mp10|He was very nearly dead once. He found it clarifying
Doctor's Friend|P mend>~mdef_up:2 heal%8|She does it properly. He learned by standing behind her and saying that he saw
Does Not Leave a Scar|P healed%15 mended>mp4,cleanse|You would never know. He rather wishes that somebody would ask

# ga_gojo_amplification school:arcane
Domain Amplification|b mdef_up:3 mindward:2 quick then>ward_arcane:2 fx:hexwall:lapse|He wears a barrier like a second skin. What touches it forgets what it was
Pours It Over His Fists|b empower:2:.2 acc_up:2 then>next20,!strip1 fx:power:lapse|He cannot use his own technique while he does it. You cannot use yours either
Turns the Tap Off|d r4 dispel silence.4:1 mp9 fx:cut:lapse|There was a spell on you. He has put it out, like a lamp
Neutral Ground|P mdef+4 spelled>mp4|Whatever you throw arrives as a warm breeze
Empty Technique|P resist:arcane:14 foebuff>next15|There is nothing in it at all. That is what is so clever about it
Hands-On Teacher|P matk%5 near>!mdef_down:1:.15|He says that you learn better by being hit
Disrupt Technique|s r1 x1.7 silence1:2 hit>!strip fx:sigil:lapse|You had begun a sentence. It will come back to you later
Wrings the Spell Out of You|s r3 x1.35 mpsteal.3 mdef_down.6:2 fx:drain:lapse|He holds on until it drips
Walks Through the Fireball|b blink5 ward_fire:2 ward_cold:2 then>nova30 fx:swift:lapse|It parts round him. He has kept his hands in his pockets
Counterpressure|s self a2 x2 silence.7:2 many>shield:1 fx:nova:lapse|Everybody near him swallows, and finds that their ears have popped
Presses the Two Together|s r5 a1 x1.6 mdef_down.7:2 ill>x1.25 fx:implode:lapse|One field against another. The thinner one is yours
Cancels the Appointment|d r6 a1 silence.55:2 atk_down.5:2:.25 delay.2 mp15 fx:sigil:lapse|You were going to do something dreadful at three. It is off
Nothing Up His Sleeve|P ign%8 foecast.4>!late15|There is no trick. You are only not as good at this as he is
Skin of a Domain|P taken%5 cursed>shield:1|It is as thin as a soap bubble, and it has never burst
Eats What It Touches|P exploit%8 hit.25>sip4|It has been round a great many techniques. It has grown fond of them

# ga_gojo_simple school:arcane
Simple Domain|b shield:2 mindward:2 then>steady,cleanse fx:ward:lapse|A circle the width of a doorstep, and inside it the rules are his
Draws It With His Heel|g r3 ground:holy:3 then>&mindward:2 mp8 fx:sigil:lapse|You could do it with chalk, if you had chalk, and an hour
New Shadow Stance|b guard:1 acc_up:2 crit20 still>empower:2:.25 fx:moon:steel|Weak people thought of this, to live through people like him. He thinks that it is wonderful
Small Print|P def+4 hurt.2>ward_arcane:1|You are standing in it. You ought to have read it first
Something for the Students|P cover%7 matelow>~guarded:1,~steady|He teaches this one in the first term. It is the one that lets them come home
Rule of the Circle|P trait:zoc step>!slow:1|You may come in. You may not come in quickly
Compressed Barrier|p a2 def_up:3 mdef_up:3 then>&steady fx:hexwall:lapse|He folds it over and over until it is about as thick as good intentions
Everybody Behind Me|p a3 shield:1 guarded:1 then>taunt:1 mp16 fx:ward:arcane|He puts out one arm. That is really all that it takes
Four Talismans and a Rope|b mdef_up:3:.4 fortress:1 then>purge fx:sigil:holy|North, south, east and west. The knot is from a book about sailing
Falling Blossom Emotion|p a2 shield:3 mindward:3 then>&ward_slash:1 fx:healrain:trick|What comes near is met by something about as heavy as a petal, and no further
Snips the Threads|s r5 a1 x1.5 slash dispel then>&purge fx:strings:lapse|A domain is only a great many threads. He has brought the scissors
Gives You Back Your Hit|s r3 x1.55 sure me>x1.3 then>shield:1 fx:gaze:lapse|He kept it. He thought that you might want it
Stands Where He Stood|P rooted%10 still>mdef_up:1:.25,mp3|He has not moved. He would like you to notice that
Old Families, Old Tricks|P fort+3 critted>!dmg40:arcane|Three great houses, a thousand years, and all of it to keep somebody like him out
Holds the Door|P taken%4 matefall>shield:2,soon50|He has been late for this once. He is not going to be late for it again

# gw_gojo_domain school:arcane
Unlimited Void|s self a5 x2.2 +60 stun1:1 silence1:2 sure fx:blackhole:void|You will see everything, and understand all of it, for ever. You will not be able to lift one finger
A Fifth of a Second|s r7 a2 x1.9 +60 stun.75:1 mdef_down.8:2 fx:mind:void|He opened it, and he shut it. For you that was about six months
Shows You One Star|s r8 x2.4 +70 charm.55:1 then>!silence:2 fx:gaze:void|Only the one. You have stopped talking. They all stop talking
k_boundless_void=Unlimited Void: No Barrier|s self a6 x2.6 +90 slow1:1 stun1:1 silence1:2 sure fx:blackhole:void|He takes the walls away as well. There was always more of it than the walls let you think
Smaller Than a Fist|s r6 a1 x2.6 +60 ign.5 root.8:1 then>shield:2 fx:implode:void|He makes it so little that there is nowhere left on it to strike
Opens It Five Times Running|s r7 *5 x.55 +14 hit>grow3:pow:5 fx:sigil:void|They kept on breaking it. He kept on having another one
Resident of the Void|P matk%10 mdef+6 turn>mp3|He is quite at home. He has found somewhere to put his feet up
Knowing, Without End|P ail%15 ailturns+1 curse.35>!slow:2|You cannot take it all in. It goes on coming all the same
Nobody to Talk to in Here|P proud%14 alone>empower:1:.2,mp4|It is a very large place, and there has only ever been one person in it

# gb_infinity school:arcane
Strolls Right Up|b haste:1 mdef_up:2 quick inf>stride4 noinf>stride2 fx:swift:lapse|Everybody else is running. He has his hands in his pockets, and he gets there first
Slower and Slower|d r6 a1 slow.8:2 then>!late10 @infslow:3 mp7 fx:clock:lapse|There is half of the way left. Then there is half of that
Umbrella, Unnecessary|b eva_up:2:12 ward_pierce:3 infdry:3 then>mp4 fx:rain:cold|The rain stops a hand's breadth from his hair. He has never owned a hat
Always On|P mdef+3 infhold+1|He stopped having to think about it when he was a boy
Half, and Half Again|P infpast%20 stopped>mp2|It is a sum. You are at the wrong end of it
Sorts the Pebbles From the Knives|P def+3 infsift%25|It lets in the air. It does not let in you. It does this by itself, while he is thinking about lunch
Folded Step|b blink7 quick inf>nova45 noinf>nova20 fx:swift:lapse|He creases the street down the middle and steps over the fold
Lends You the Gap|a r5 shield:2 then>~eva_up:2:15 inf>~guarded:2 mp9 fx:hexwall:arcane|Somebody falls a very long way, and stops just above the pavement, and is put down
Holds It at Arm's Length|s r2 x1.3 blunt push1 atk_down.6:2 hit>shield:1 inf>x1.35 fx:wave:lapse|You are swinging as hard as you can. He has one finger on your forehead
Personal Space|P trait:zoc stopped.4>!push1|That is quite near enough. It is as near as anybody ever gets
Leaves It Running Overnight|P mpregen%1 infdomain+1|He sleeps for about three hours. It does not sleep
Never the Same Distance|P eva+4 infoff>eva_up:2:20,haste:1|You measured it. That was a moment ago
Interval|s self a2 x1.4 push3 then>shield:1 @infwide:2 fx:nova:lapse|He widens it. You were standing in the part that got wider
Pinned to the Air|s r6 x1.25 root.6:2 root>x1.25 inf>!root:2 fx:chains:lapse|You have been put down very carefully on nothing at all
Runs Out of Road|s l7 x1.3 slow.6:2 many>!root:1 noinf>infsoon1 fx:wave:lapse|It is a perfectly good street. It will not end
By Invitation Only|P cover%5 torn>!dmg90:arcane,!atk_down:2:.25|He takes it down for his friends. He could count them for you on one hand
Between One and Zero|P tenacity%12 infothers+1|There is a great deal of room in there, if you know how to look
Limitless Inheritance|P mp%5 int+2 infsoon+1|One child in every four hundred years or so. They had rather given up
Squeezes the Gap Shut|s r5 x1.5 blunt stun.25:1 gathers fx:implode:lapse|There was some room between you and the wall. He has had it back
Turns Up the Collar of It|b shield:2 regen:3:.04 noinf>infon then>free cd6 fx:veil:lapse|All of that distance, and he wears it as if it were a coat
Two Places, One Stride|s r7 x1.45 then>close inf>!late25 fx:gate:lapse|He was at the other end of the bridge. That was before you blinked
Infinite Distance|b shield:4 mindward:4 infall:2 then>&shield:1 cd6 fx:hexwall:void|He has all of the room in the world rolled up in his hand, and he puts it between you
Asks You to Try Again|b taunt:2 shield:2 infturn:2 fx:gaze:lapse|Go on. He will stand still. He has shut his eyes
Lets the Whole World Catch Up|s self a4 x1.7 slow.9:2 slow>x1.25 then>soon25 inf>cool1 fx:clock:void|Everything else has nearly stopped. He walks about in it, straightening things

# gb_six_eyes school:arcane
Six Eyes|P thrift%22 acc+9 mpregen%2|He sees the energy, and not the thing that is wearing it. It is why he keeps them covered
Blindfold On|P mdef+3 immune:blind spelled>mp4|He sees you better with it on. He only sees everything else a little less
Sunglasses Indoors|P acc+7 crit+3 critted>eva_up:2:15|They are not for the sun. They have never been for the sun
Atom by Atom|P ign%6 cast4>surecrit|It is all very small, once you look. It is all only pieces
Knew You Were There|P first+1 start>!mark:2|He waved. You were behind a wall, and a street away
Counts Your Heartbeats|P study%4 blow3>!def_down:2:.15|They have got faster. He thinks that you ought to know
Read the Flow|s sure r7 x1.4 mark1:2 mark>mp5 fx:gaze:lapse|It runs down your arm before you move it. He would like to thank you for the hint
Seam in the Technique|s r6 x1.3 ign.35 ill>grow3:acc:4 fx:beam:lapse|Every one has a place where it was joined. He can see yours from here
Tells You What Is Wrong With It|d r7 def_down.8:2 mdef_down.8:2 then>acc_up:2 mp8 fx:gaze:arcane|Your weight is on the wrong foot, for a start
Eyes in the Back of It|P eva+3 dodge>next12,!mark:1|There are only the two of them. It is a manner of speaking
Not a Drop Spilled|P spent%8 dry>mp20|He has never once run out. He has sometimes wondered what it feels like
Sees Who You Were|P bane:demon:10 bane:undead:10 curse.3>!mark:1|There is somebody in there still. He has seen them, and he is sorry
Perfect Focus|b empower:2:.4 then>surecrit fx:focus:lapse|The whole of the street goes quiet, except for the part with you in it
Lifts One Corner|s cone5 x1.2 fear.4:1 blind.4:2 then>empower:1:.25 fx:gaze:holy|He has pushed the blindfold up with one thumb. Now you may be frightened
Reads It Off the Air|b acc_up:3 mindward:3 reveal then>cool1 fx:mind:lapse|What you did, and what you were going to do after it. It was not bad
Too Much to Look At|P int+3 every3>cleanse|Every leaf, every brick, everybody's bones. He has something sweet, and lies down for a minute
Reads the Last Page First|P wis+3 foecast.5>!mark:1,mp2|He knows how it ends. He is only here to see you find out
Takes In the Room|P area%8 outnum>acc_up:1,mp2|Eleven of you, two on the roof, and one who does not want to be here
Aims Without Turning Round|s r8 x1.5 back.5 sure then>slip2 fx:lance:lapse|He is talking to somebody else at the time
Seen This One Before|b eva_up:2:25 acc_up:2 then>next25,mp4 fx:moon:lapse|He knows how it goes. He watches it anyway, to be polite
Finds the Real One|s r7 a1 x1.35 dispel reveal mark>x1.2 fx:beam:holy|There were nine of you. Eight of you did not have a pulse
Perfect Efficiency|P thrift%10 mpregen%3 cast6>free,cool1|It costs him less than it costs you to be afraid of it
Only the Nerve|s r6 x1.6 stun.35:1 crit>!silence:2 fx:darts:lapse|There is one, just there, about as thick as a hair. He hit that
Bare-Eyed|b empower:4:.3 crit15 haste:1 full>mdef_up:2 fx:gaze:holy|He has put the blindfold in his pocket. It is a very particular shade of blue

# gb_reversal_red school:arcane
Reversal Red|s r6 a1 x1.35 push3 hit>!def_down:1:.15 fx:ball:reversal|It is no bigger than a cherry. Then the wall behind you is not there
Points, Quite Amiably|s r5 x1.2 blunt push2 stun.2:1 then>next10 fx:burst:reversal|He has snapped his fingers at you, and there is a noise
Red Marbles|s r6 *3 x.42 bounce1 miss>next20 fx:darts:reversal|They bounce. He has a pocketful
Reads It Backwards|P matk%5 mend>next12|Take the healing, and turn it round, and give it somewhere to go
Red Light|P far%3 step>!push1|Stop there, please
Outward Only|P acc+3 shove>!dmg20:blunt|It is a very simple technique. It would like you to be over there
Repulsion|s self a2 x1.4 push2 crowd>x1.25 fx:nova:reversal|Everybody who had got hold of him has let go
Clears the Doorway|s l5 x1.3 blunt push2 then>stride2 fx:beam:reversal|There were six people in it. There is still a doorway, more or less
Sends It All Back|b ward_pierce:2 ward_arcane:2 then>next20 fx:nova:reversal|Whatever you threw has stopped, and thought about it, and turned round
Kick Like a Cannon|P critdmg+15 crit>!push1|He does not need the technique for this part. He puts it in to be friendly
Does Not Count the Windows|P area%9 shove>mp3|Somebody else will have to. He has gone for his lunch
Warm in the Palm|P opener%8 start>empower:1:.2|It was there already. He had only been carrying it about
Maximum Red|s def_down.5:1 r6 a2 x1.7 push4 hit>!late10 fx:ball:reversal|It is the same thing, with the word maximum in front of it. The street is not the same
Red, From Behind|s behind x1.45 push3 back.4 fx:burst:reversal|He threw it from the other side of you. It did seem to be a long time coming
One Off Each Hand|s r6 *2 x.85 a1 push1 many>mp8 fx:orb:reversal|He is right-handed, and he is left-handed
Long Way to Land|P exploit%9 shove>!late12|You will come down in a moment. It is a very nice view
Keeps Walking at You|P momentum%3 hit.25>!push1|You are going backwards. He has not hurried
Red Sky at Night|P night%9 kill>!nova20|Nobody has any trouble seeing where he is
Spins It on One Finger|b empower:3:.3 then>surecrit,taunt:1 fx:sun:reversal|Like a ball. Everybody in the street is watching it, and nobody is watching him
Gets Everybody Out|s self a3 x1.15 push3 then>&eva_up:2:15 fx:wave:reversal|There were some people standing about. They are standing about in the next street now
Leaves One Behind Him|s r5 a2 x1.9 later2 push2 fx:ball:reversal|It hangs in the air where he was. It is very pretty. Do not look at it for long
Reversal Burst|s sure self a4 x2.8 push5 fx:nova:reversal|He opens his hand all the way
Says the Whole Verse|s l9 x2.5 push3 def_down.6:2 fx:beam:reversal|He leaves the words out, as a rule. He has put them all back in for you
Against Your Ribs|s r1 x2.9 push5 stun.4:1 fx:burst:reversal|There is no distance at all to throw it. So it does not lose anything on the way

# gb_lapse_blue school:arcane
Lapse Blue|s r7 a1 x1.12 pull2 then>!slow:1 fx:implode:lapse|There is a place in the air where there is less than nothing. Everything goes to see
Over Here, Please|s r6 x1.2 pull4 hit>!mark:1 fx:orb:lapse|He has not raised his voice. You are standing beside him all the same
Blue Marble|s r5 a1 x1.05 slow.5:2 ill>x1.25 fx:ball:lapse|He has set it rolling. The tables are going after it
Minus One Apple|P matk%4 curse>!dmg12:arcane|There cannot be fewer than no apples. He has some of them here
Everything Falls Toward Him|P small%8 foefall>mp3|Leaves, hats, people. He is used to it
Attraction|P study%3 hit.2>!pull1|It is nothing personal. It is only arithmetic
Blue Lapse Strike|s r2 x1.4 pull1 crit12 then>soon10 fx:hammer:lapse|His fist is not all that fast. You are, though. You are being pulled on to it
Rides the Pull|b blink6 haste:1 then>next15 fx:swift:lapse|He puts it where he wants to be, and lets go of where he is
Drops You From a Height|s r6 x1.35 blunt pull1 stun.3:1 fx:meteor:lapse|First you were taken up there. It did not say anything about down
Never Runs, Only Arrives|P move+1 run%3|Nobody has ever seen him on the way to anywhere
Tidies the Street|P crowd%5 foefall>shield:1|The rubble has all gone into one corner, and so have you
Weight of Deep Water|P ail%8 curse.3>!slow:1|Your arm has never been so heavy. It has never wanted so badly to be over there
Maximum Blue|s slow.6:1 r8 a2 x1.5 pull3 many>mp8 fx:vortex:lapse|Three streets have come to see what the matter is
Drags It Down the Avenue|s l8 x1.45 pull2 root.4:1 fx:wave:lapse|He walks, and it follows him, and it eats the lamp-posts
Empties the Shelf|s r7 a2 x1.25 pull2 hit>!wither8:def:3 fx:vortex:arcane|Shield, helmet, and a boot. He has got quite a collection
Centre of It All|P area%6 outnum>empower:1:.2|There are twenty of you, and you are all of you leaning
In Orbit|P eva+3 every3>nova20|There are some bricks that go round him. He says that they will stop by themselves
Size of a Pea|P big%8 blow4>!root:1|It is only a very little thing. It ought not to make the floor sag
Winds It Round His Fist|b empower:2:.3 acc_up:2 then>ward_blunt:2 fx:power:lapse|All the air within reach is going into that one hand
Blue Under Your Feet|d r7 a1 root.7:1 def_down.6:2 then>!pull2 mp12 fx:pit:lapse|The floor is still there. It is only that you have begun to go through it
Takes You Along|s r6 x1.4 pull3 then>slip3 fx:gate:lapse|You have hold of his sleeve. You are both of you at the bottom of the sea
Gravitational Collapse|s r9 a3 x2.4 pull4 root1:1 many>empower:1:.2 fx:blackhole:lapse|It is all one place now. It used to be a crossroads
Swallows the Moonlight|s r8 a3 x2 later2 pull3 blind.6:2 fx:implode:lapse|It gets darker, and then it gets bluer. Then you begin to hear it
Folds You Up Small|s r6 x2.6 slow.7:2 ign.2 half>x1.3 fx:implode:lapse|He has made a parcel. It would go through a letter box

# gw_hollow_purple school:arcane
Hollow Purple|s r9 l9 x2.6 ign.45 sure fx:beam:hollow|Blue in one hand, and red in the other, and he puts his hands together. There is a very straight road there now
Imaginary Mass|s r7 x2.7 ign.4 exec.15 fx:erase:hollow|It is not there. It weighs more than the hill. You had better ask him
Holds One of Each|b empower:3:.5 then>next40 fx:focus:hollow|They would like very much to meet. He keeps his arms apart, and smiles at you between them
Unrestricted Purple|s self a5 x3.3 ign.5 uses1 fx:nova:hollow|He has stopped being careful about where it goes, and he is standing in the middle of it
Twice as Much as There Is|s r9 a2 x2.4 push3 hale>x1.35 fx:ball:hollow|He got up early, and had some friends sing for him, and he put in all of it and then the same again
What the Verse Is For|b empower:2:.6 crit30 then>surecrit,steady fx:sigil:hollow|It has four lines to it. By the third one the windows have begun to go
Neither One Nor the Other|P matk%9 ign%8 every3>surecrit|You add a thing to the opposite of itself. You ought to get nothing. He got this
Leaves a Very Neat Hole|P finisher%16 kill>nova40:arcane|You can see right through to the sea
Kept It From the Elders|P echo%10 every4>free|His family know about it. He told them, and then he asked them which of them would like to tell anybody else
`;
