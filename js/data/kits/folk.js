// The racial advancements and awakenings of humans, elves and dark elves. (Any job may have any of these, so a blow here
// asks for no particular weapon: need:none, and rw where a bow or a gun will do as well as a blade.)
export default `
# ra_champion school:racial res:sp
m
Bloody Grin|m x1.6 low.5:1.35 need:none|You hit him rather hard, and he looked pleased about it
On His Feet|b regen:2 atk_up:3:.25 cleanse|One hand on the wall. Now no hands on the wall
Swing for the Rafters|m x1.9 acc-8 stun.25:1 need:none|He did not hold any of it back for later
Worse Is Better|P laststand%35|You should have stopped while he was only tired
Built From Bad Days|P hp%10 fort+3|There have been a good many of them
Somebody Has To|P cover%10 def+2|He looked round, and nobody else had put their hand up
Break the Siege|m x1.4 a1 self push2 need:none|There is a gap now. Everybody out through the gap
Eleventh Hour|h self x1.6 low.4:1.6|It is always about then
Shoulder to the Gate|m x1.7 c5 def_down.6:2 push1 need:none|It was a very good gate
Last Man at the Bridge|b fortress:1 atk_up:4:.35 taunt:1|They sang about it afterwards. They got his name wrong
Everything He Has|m x2.8 hp.08 need:none|And a bit that he had borrowed
Up, Damn You|h r2 revive.4|He said it to you, and then he said it to his knees
f
Bright in the Dark|m x1.4 holy blind.4:1 need:none|They could see her from the other side of the field
Eyes on Me|p a2 atk_up:3:.2 mindward:3|She did not say that she was not afraid
Every Hand to the Rope|p a3 haste:1 acc_up:3|She had already taken hold of it
Burns Like a Fuse|P laststand%28 inspire%5|There is less of her every minute, and more light
For the Ones Behind Her|P avenge%30 cover%6|She has got their names sewn in her collar
Clear Eyes|P crit+6 tenacity%20|She had a good cry on Tuesday. It is done
Torch and Steel|m x1.7 fire burn.5:3 need:none|One in each hand, and neither one was going out
Do Not Look Down|a r5 fortress1:1 atk_up1:2|She was looking at you when she said it
Rise With the Sun|h x1.3 a2 r4 @atk_up:2|She woke you. She had been up for hours
Brighter Yet|b atk_up:4:.3 empower:4:.3 regen:3 hp.08|It hurts to look at. It hurts rather more from the inside
Charge of the Hopeless|p a4 atk_up:3:.35 haste:1 mindward:3|It worked. It should not have worked
One Good Blow for All of You|m x2.6 crit20 low.5:1.3 need:none|She counted you first
# rw_hero school:racial res:sp
m
Will Not Fall|P undying laststand%45|There is a statue. It is not very like him. It is leaning a bit
Name on Every Wall|P atk%14 pres%15 inspire%6|Mostly spelled right
Has Been Worse|P hp%16 regen%2 tenacity%30|He was going to tell you when, but it has slipped his mind
What Heroes Are For|m x3.6 low.6:1.4 need:none|There was one thing left that nobody could do
Stand Up, All of You|p a5 atk_up:4:.35 fortress:1 cleanall|He did not shout it. He just stood up himself
And Then He Hit It Again|m x1.6 *3 def_down.5:3 need:none|The song has four verses at this point. All of them are that line
f
Star of the Morning|P inspire%12 laststand%35|It is the one that you steer home by
They Follow Her|P cover%12 pres%20 heal%10|She looked behind her once, and there were forty thousand
She Has Already Won|P first+1 crit+10 eva+5|The rest of it is only finding out how
Blaze|m x2.4 a2 self holy blind.5:2 need:none|There was a woman there, and then there was a second sun
Hope Is Heavy|m x3.5 holy stun.4:1 need:none|She carried it all the way up here to drop it on you
Nobody Is Left Behind|h r6 revive.6 @haste:2|She went back. Of course she went back
# ra_gifted school:racial res:sp
m
Trained Hand|s x1.3 arcane acc10|He did it nine thousand times. This is the nine thousand and first
Know the Limits|b empower:3:.3 guard:2:.7|He drew a line round them in chalk
Exactly Enough|s x1.6 arcane sure|He never spills any
Practice, Practice|P matk%8 acc+6 mpregen%2|His fingers move when he is asleep
One Gift, Many Uses|P skill%10 fresh%8|It opens jars
Taught Himself|P int+2 thrift%10 crit+3|There was not anybody else to ask
Turn It Inward|b regen:3 def_up:3 mdef_up:3|It took him a year to find out that it went that way as well
Second Application|s x.95 *2 arcane slow.4:2|He made a note after the first one
Under Control|d r6 silence.6:2 atk_down.6:2|His. Yours, on the other hand
Mastery|s x2.7 arcane ign.3|You make it look easy, they tell him. He has stopped arguing
Show Your Working|s x1.8 a2 arcane mdef_down.6:3|He wrote it all out for you on the air
Let It All the Way Out|b empower:4:.45 crit15|It is generally kept in a small box, in his chest, and he sits on the lid
f
It Heard That|s x1.2 arcane bounce2|She only thought it
Asks It Nicely|h x1.3 r5 cleanse|It likes her. It would like you to be better
Hums When She Is Near|p a2 mdef_up:3 empower:2|So do the glasses in the cupboard
It Answers|P echo%16 matk%6|She has never told it what to do
Dreamed It First|P eva+6 first+1|She woke up knowing which way you were going to go
Listens Back|P mpregen%3 heal%8 mdef+3|There is a good deal to hear, if you are quiet
Cross With You|s x1.7 arcane stun.3:1|She was not. It was. She has spoken to it
Go and See|d r8 reveal mark.9:3 def_down.6:2|It came back, and it told her about your knee
Held in the Palm|a r5 shield1:3 regen1:3|It is quite safe. It has only ever dropped one
Whatever It Wants|s x1.4 luck.5:2.2 arcane a1|She lets it off the lead on Sundays
Sing Me Another|s x2.5 arcane mpsteal.4|It does the low part
Wide Awake|p a3 empower:3:.35 haste:1|All of you. She has never been asleep in her life, it turns out
# rw_demigod school:racial res:sp
m
Half of Something|P matk%14 atk%10 hp%10|His mother never would say
Too Big for the Body|P area%22 skill%10|There are cracks at the elbows. There is light in the cracks
Remembers the Mountain|P tenacity%35 mdef+7 fresh%14|There were twelve chairs, and one of them was too small for anybody else
Thunderbolt, by Hand|s x3.7 lightning stun.4:1|He picked it up off the floor
Labour the Thirteenth|m x3.4 blunt ign.4 need:none|They told him twelve
Command the Sea and the Sky|s x2.1 a3 lightning wet.7:3 push1|They came. They were a little surprised at themselves
f
The Gift Has Her|P echo%26 matk%14|It was never the other way about
Altars in the Kitchens|P heal%16 pres%20 mpregen%3|She keeps on asking them to stop
It Speaks Through Her|P ail%22 crit+9|That was not her voice, and she has heard about it since
Weeps Gold|h x2.1 a3 r7 regen1:3|You can spend it. Please do not
As Above|s x3.6 holy sure blind.5:2|It came down exactly where she was looking
Let There Be|s x2 a3 holy dispel def_down.6:3|She had not decided what. It was a bit late by then
# ra_survivor school:racial res:sp
m
Seen It Once|b guard:3:.6 def_up:3:.25|It is not going to work twice
Scar Tissue|b hp.05 def_up:4:.4 taunt:1|Go on. That side does not feel anything
Bite the Strap|h self x1.4 cleanall|It has got teeth marks in it from when he was nine
Thick Where It Healed|P def+3 taken%5 hp%6|There is not a lot of him left that has not
Not Falling for That|P tenacity%30 resist:poison:35 fort+4|Fire, water, wolves, and an uncle
Pays It Back|P thorns%18 counter%10|He keeps a list. It is a short one, now
Learn From It|b acc_up:3:15 crit15 eva_up:2|He watched your feet
Rock in the Sock|m x1.6 blunt stun.3:1 need:none|Everybody carries something
Do Unto Others|m x1.7 perill.2 need:none|He is only passing it on
Fool Me Twice|b fortress:2 atk_up:3:.3|That is the end of the saying. He does not know what comes after
It Hurt Him Once|m x2.6 low.6:1.4 need:none|He has been thinking about it ever since
Won't Stay Down|b regen:5:.08 def_up:4 cleanall|They filled the hole in. He came up on the other side of the wall
f
Ducks Early|b eva_up:3:30 acc_up:2|She was already on the floor when you thought of it
Knows Where It Is Soft|m x1.4 ign.4 perill.15 need:none|Everybody has a place. Yours is the left
Kick the Lamp Over|g r5 a1 ground:fire:3|She had noticed the lamp when she came in
Eyes in Her Boots|P eva+7 acc+5|She knows about the loose board
Three Ways Out|P run%4 move+1 tenacity%18|The fourth one is you
Seen That One Before|P exploit%16 crit+4|And the one after it, where you feint left
Sand, Spit, Elbow|m x.7 *3 blind.35:2 need:none|In that order
You Drop Your Shoulder|d r6 mark.9:3 atk_down.7:2|She is not even telling you in order to be unkind
Roll With It|b guard:2:.4 haste:1|It got her coat
Been Waiting for It|m x2.5 crit20 @eva_up:2:25 need:none|She had her foot on your cloak for the whole of that speech
Same Trick, Other Hand|m x1.3 *2 def_down.5:2 need:none|You did watch the first hand. Well done
Everybody Behind Me Now|p a3 eva_up:3:25 guard:1|She started moving before the roof did
# rw_immortal school:racial res:sp
m
Tried That Already|P undying regen%3 hardy%25|So did the river
Nothing Left to Hurt|P taken%10 def+5 tenacity%30|It has all been hit. It has all been hit twice
Old Wounds, Old Friends|P thorns%26 atk%10|He has names for one or two of them
Outlives You|m x3.4 steal.4 need:none|It has never been anything personal
Buried and Back|h self x3 cleanall atk_up:4:.4|He would like his boots, please
Every Blow He Ever Took|m x2.3 a2 self blunt stun.35:1 need:none|He had saved them up. They are all yours
f
Has Seen the End|P undying first+1 eva+7|It was a wet Thursday
Nine Hundred Birthdays|P skill%14 crit+8 tenacity%25|She only counts the ones with cake
Knows You Already|P exploit%28 acc+10|You are very like somebody that she buried in the old capital
This Is How You Die|m x3.6 crit25 exec.15 need:none|She recognised it
Still Here in the Morning|h self a3 x1.6 cleanse eva_up:3|You had all better have something to eat
It Always Ends Like This|d everyone r9 atk_down.7:3 def_down.7:3 slow.4:2|She sat down on a stone and she waited for you to get to the part where you run
# ra_wood school:racial res:sp
m
Long Draw|m x1.6 rw acc12 need:none|You could have made tea
Bough to Bough|b eva_up:2:25 acc_up:2:20|He did not come down for three days, once
Barbed Leaf|m x1.3 rw bleed.7:3 need:none|He whittles them in the evenings
Green Cloak|P eva+6 opener%14|There is a tree there that you do not remember
Knows the Wind|P acc+8 range+1|They were at school together
Hands Like Yew|P atk%8 crit+4|They creak when it rains
Split the Reed|m x1.8 rw crit25 need:none|There was a reed between the two of you. There are two reeds
Pin the Boar|m x1.5 rw root.7:2 need:none|It was coming straight at him, and then it was a rug
Whole Quiver|m x.55 *5 rw need:none|There were five of you, and he had five
Oak-Splitter|m x2.7 rw ign.4 need:none|It took three trees to stop it, and you were the first
Silence in the Canopy|b hidden:2 crit20 acc_up:3|The birds are all looking the other way. They were asked to
Rain Off the Leaves|m x1.3 a2 rw need:none|It stopped raining an hour ago
f
Running Shot|m x1.2 rw @haste:1 need:none|She does not slow down. She does not see why she would
Quick as Sap|b haste:3|Do you know how fast it goes, in April
Right Through the Lot|m x1.3 l5 rw need:none|She went with it for the first part
Never Touches the Ground|P eva+6 move+1|Leaf, branch, helmet, branch
First Leaf of Spring|P first+1 crit+5|She is there before the snow has finished talking
Greenblood|P regen%2 resist:poison:30 healed%8|If you cut her it smells of cucumbers
Hawk's Errand|m x1.6 c6 rw crit15 need:none|You heard the wings afterwards
Swallows at Evening|m x.6 *4 rw @eva_up:1:20 need:none|They come from everywhere, and none of them hit each other
Between the Ribs of the Wood|b blink6 crit20 eva_up:1:25|There is a way through. She is the way through
Arrow in Flight|m x2.5 c8 rw crit15 need:none|There was no bow. You may think about that for as long as you have got
Wind Says Now|m x2.2 rw sure delay.5 need:none|She had been talking it over with it
All of the Green at Once|p a3 haste:2 eva_up:3:20 acc_up:3|She said go, and it had been waiting
# rw_forest_king school:racial res:sp
m
Crown of Antlers|P atk%14 hp%10 pres%14|He has to go through doors sideways
Every Tree a Bow|P crit+10 range+1 ign%10|They bend, when he asks
The Wood Closes|P trait:zoc thorns%18 eva+6|There was a path. There was a path just there
King's Arrow|m x3.8 rw ign.5 need:none|It was a sapling when he let go of it
Rise, Roots and Branches|s x2 a3 pierce root.6:2 bleed.5:3|He knocked twice on the ground with the end of his bow
Hunt of the High Summer|p a5 atk_up:4:.35 haste:2 acc_up:4|There was a horn, and then everything with legs was running
f
Queen of the Quick|P first+1 eva+10 move+1|You bowed, and when you looked up there was only a nightingale
Leaves Turn as She Goes|P run%7 fresh%16|It is October behind her
Sweet Water, Sharp Thorn|P regen%2 heal%12 crit+8|You may have whichever one you asked for
The Arrow Is Alive|m x3.5 rw sure crit20 poison.8:3 need:none|It had buds on it
Thousand Green Birds|m x.4 *10 rw need:none|She clapped her hands, and the tree flew away
Under Her Boughs|p a4 regen:4 eva_up:4:25 shield:3|There is room for all of you, if nobody minds a squirrel
# ra_high school:racial res:sp
m
Volume One|s x1.3 arcane|It is mostly introductions
In Its Proper Place|d r6 slow.7:2 silence.35:2|And that goes for you as well
Shelved|b mdef_up:4:.4 shield:2|He put himself between two very large dictionaries
Order Before Power|P matk%9 thrift%12|He alphabetised the lightning
Three Thousand Volumes|P int+2 mp%14|He has lent you one of them. He would like it back
Copperplate|P acc+7 crit+4 skill%5|You could frame that curse
Cross-Reference|s x1.5 arcane dispel|See also: you
Diagram of a Storm|s x1.4 a1 lightning slow.5:2|It is labelled
Marginal Ward|p a2 mdef_up:3 shield:2|It is only a small drawing of a knight fighting a snail
Complete Works|s x2.6 arcane mdef_down.7:3|Bound in calf. Yours
Chapter, Verse, Fire|s x1.8 a2 fire burn.5:3|He did have to look up the last word
Return It to the Shelf|s x1.8 arcane delay.7 atk_down.6:2|You are out of order
f
Without Looking|s x1.4 arcane acc10|She was talking to somebody else
Finger Snap|s x1.1 lightning quick|It is rather rude
Never Mind the Words|b empower:3:.35 quick|They are only there so that the others can keep up
Knew It in the Cradle|P matk%10 crit+4|It set fire to the curtains
Wand Is for Show|P fresh%12 mpregen%2|She points with it. She stirs with it
Laughs Mid-Spell|P echo%14 eva+4|It was something that the ceiling said
Oh, That Old Thing|s x1.8 arcane ign.3|They had been trying to translate it for sixty years. It was a rhyme about a goose
Off the Top of Her Head|s x.75 *3 arcane luck.3:1.6|She did not know what the third one would be either
Improvised Comet|s x1.5 a1 fire push1|There was a teapot in it
Lost Page|s x2.5 arcane silence.5:2|It was never lost. She was sitting on it
Makes One Up|s x1.9 a2 arcane charm.25:1 blind.35:2|There. That is a spell now
Wave of the Sleeve|p a3 empower:3 mdef_up:3 haste:1|And there is tea
# rw_ancient_elf school:racial res:sp
m
First Library|P matk%16 int+3 mp%15|It had one book in it. He was writing it
Rules Were His Idea|P thrift%22 tenacity%30 mdef+7|He has regretted one or two of them
Slow and Certain|P ign%18 crit+8|He started this sentence before your grandfather was born
Word That Set the Stars|s x3.9 arcane ign.4|He looked up afterwards, to check
Let It Be Written|d a3 r8 silence1:2 def_down.8:3:.35 slow.6:2|There. In ink
Index of All Things|p a5 empower:4:.4 mdef_up:4 regen:3|You are under H, for "help me, please"
f
Older Than the Song|P matk%15 echo%20|She was in the audience
Forgets the Centuries|P fresh%20 eva+8|There was a city here on Tuesday
Whatever She Hums|P mpregen%4 ail%22|You will find that you have been walking in time to it since the bridge
There Was a Word for It|s x3.7 arcane stun.4:1|It is on the tip of her tongue. Ah
Young Again for a Minute|b haste:3 empower:4:.45 eva_up:3:25 cleanall|She kicked her shoes off, and you heard trees laughing
Sky the Way It Used to Be|s x2.1 a3 arcane blind.6:2 mdef_down.7:3|There were more of them. They were closer. They moved about
# ra_grove school:racial res:sp
m
Root Hold|b def_up:3:.4 fortress:1|You will want a spade. You will want a number of people with spades
Up Through the Boots|s x1.2 pierce root.6:2|They only want to know who you are
Ironbark|a r4 def_up1:4:.4 mdef_up1:3|It itches on Thursdays
Planted|P def+3 tenacity%28 hp%7|He has been moved twice, and one of those was a landslip
Deep Water|P regen%2 mpregen%2|It is a long way down, but it is always cold and it is always there
Moss on the North Side|P mdef+5 cover%7|You can tell which way he is facing
Hollow Log|p a1 shield:3 def_up:2|There is somebody already living in it, but she does not mind
Knock on Wood|s x1.7 blunt stun.3:1|It knocked back
Fallen Giant|s x1.5 l6 blunt slow.6:2|He had asked you to stand somewhere else
Heartwood|b def_up:5:.45 regen:5 mdef_up:5|You will blunt a good many before you get to it
Grove Rises|s x1.8 a2 pierce root.6:2 slow.4:2|You are in it. You are in quite a lot of it
Ring by Ring|p a3 def_up:4:.3 regen:4|He counted. You have got a good many to go
f
Turn to the Sun|p a2 regen:3 mdef_up:3|You did not even notice that you had done it
Dew Before Morning|h x1.3 r5 cleanse|She goes round with a little cup
Pollen|d a1 r5 sleep.4:2 blind.4:2|You had been going to sneeze. You had been going to
Everything Grows Near Her|P heal%12 inspire%4|Beards, too
Sap Runs|P mpregen%3 regen%2|You can hear it if you put your ear to her wrist
Blossom|P cover%8 healed%8 cha+2|She is out for about two weeks, and people come from miles away
Sunbreak|s x1.6 a1 holy blind.5:2|She moved a branch
Good Earth|h x1.1 a2 r5 regen1:2|It smells of rain, and your grandfather's hat
Petal Storm|s x1.3 a2 slash slow.4:2 charm.2:1|It is ever so pretty. Mind your eyes
High Summer|p a4 regen:4:.07 atk_up:4:.25|It is only for the afternoon
Windfall|h x1.9 r6 @regen:3|It dropped into your lap, and it was ripe
Seed in the Ashes|h r4 revive.45|She tucked it in with her thumb
# rw_world_tree school:racial res:sp
m
Trunk of the World|P hp%18 def+5 taken%6|There are cities in the bark
Roots in Every Country|P area%22 trait:zoc regen%2|They are holding up your house
Has Not Moved|P tenacity%50 cover%16 thorns%16|The mountains have. He has seen them go by
The Axe Broke|b fortress:2 def_up:4:.5 taunt:1|So did the next one
Under All of You|s x2.2 a4 r8 pierce root.7:2 slow.6:2|You had thought that it was the ground
Weight of a Thousand Rings|s x3.6 blunt stun.45:1 def_down.6:3|He leaned on you
f
All the Birds of the World|P inspire%9 heal%16 eva+5|She knows what each of them is on about
Light Through Nine Heavens|P mpregen%5 regen%3|It comes down green
Fruit of the Highest Branch|P healed%16 cover%14 hp%10|There is one a year, and she always gives it to somebody
Shade for Everyone|p a5 regen:5:.08 shield:4 mindward:4|Friends, strangers, sheep
Spring Without End|h x2 a4 r8 cleanall|It started at her feet, and it has not got to the sea yet, but it is going to
She Shook Her Hair|s x2.1 a3 arcane slow.6:2 sleep.35:2|It snowed white petals for eleven days, and there was not a war in it anywhere
# ra_shadow school:racial res:sp
m
Not There|b hidden:2 eva_up:2|You looked straight at him
Cut and Quiet|m x1.6 behind silence.6:2 need:none|He caught you, so that you would not make a noise when you landed
Steps Over the Leaf|m x1.4 c5 crit12 need:none|It did not turn over
Soft Tread|P opener%20 eva+5|He goes home to his own house like that. His wife has put a bell on him
Black on Black|P eva+6 crit+4|He has eleven sorts
No Breath, No Heartbeat|P acc+5 ign%8 tenacity%15|He stops them both for the last few yards
Drag Into the Dark|m x1.5 pull2 blind.6:2 need:none|You were standing next to somebody, and now they are not
Whoever Is Last in Line|m x1.7 back.6 bleed.6:3 need:none|He starts at the back and he works forward
Snuff|d a1 r6 blind.6:2 slow.4:2|Thumb and finger
Finished Before It Began|m x2.7 behind crit25 need:none|You heard nothing. That was him
Dark Has a Hand|m x2.2 r4 stun.4:1 need:none|It was round your ankle for a while before it pulled
The Long Quiet|b hidden:3 crit25 atk_up:3|A whole valley of it
f
Corner of the Eye|b eva_up:3:30 acc_up:2|There. No. There
Wrong Shadow|m x1.4 @eva_up:2:25 need:none|You stabbed it. It was yours
Handful of Dusk|d a1 r5 blind.65:2|She keeps a little in her glove
Seen and Not Caught|P eva+9|She waves
Two Places at Once|P crit+5 fresh%10|Three, on a good night
Lets You Look|P pres%9 counter%10|It gives her time to walk round
Smoke Where She Stood|b blink6 eva_up:2:25|It is still smiling
Flicker|m x.65 *3 blind.3:1 need:none|On, off, on
What Was That|d a2 r7 fear.45:2 mark.5:2|It was not her. She is behind you
Laughs From the Rafters|d a2 r6 atk_down.7:2 slow.4:2 taunt.3:1|You all looked up, and there went the candle
Kiss Like a Knife|m x2.4 charm.3:1 crit20 need:none|It was not like a knife
Ten of Her, All Lying|b eva_up:4:40 crit20|One of them has got a different ring on. That is not her either
# rw_night_lord school:racial res:sp
m
Owns the Dark|P opener%35 atk%12|He leases it out, in the summer
Between Two Seconds|P first+1 eva+9|He has got a chair in there
Nothing Follows|P finisher%28 ign%14|Not even your last thought. It got as far as the corner
Curtain of the World|d everyone r9 blind.8:2 def_down.6:3|He drew it by the cord
Midnight's Hand|m x3.8 behind crit30 need:none|It came down on your shoulder, quite gently
All Lamps Out|m x2 a2 self silence.6:2 bleed.6:3 need:none|One, and one, and one, and one
f
Lady of Every Window|P eva+12 pres%18|You have seen her in it. You live on the fourth floor
Was Never That One|P fresh%20 counter%14|She lets you be sure
Stars Are Holes in Her Coat|P crit+10 mdef+7 ail%16|She has been meaning to mend it
Everyone in Masks|d everyone r9 charm.35:1 blind.6:2|Everybody has got the same mask on, and one of them is not wearing a mask
Moonlight on Nothing|m x3.5 crit35 @eva_up:3:30 need:none|There was a dress, and it bowed, and there was nobody inside it
She Put Your Name Out|m x2.7 silence1:3 atk_down.7:3 need:none|Your friends were calling. They have forgotten what
# ra_wildheart school:racial res:sp
m
Down on All Fours|b haste:2 atk_up:2|It was only his hands being in the way before
Shoulder to Shoulder|u sum:dire_wolf:1:6|They have run this hill since they were both small
Take the Hind Leg|m x1.4 slow.7:2 bleed.5:3 need:none|That is his job. The front end is hers
First in the Chase|P run%5 move+1|He is not leading. He is just not behind
Same Breath|P pack%9 fort+3|In at the oak, out at the river
Ears Back|P killheal%10 atk%6|You can see it in the ears
Over the Log, Under the Branch|m x1.7 c6 crit15 need:none|He did not break his stride. You broke his stride
Bay at Heel|d r7 root.5:1 mark.8:3 fear.4:2|You can hear them on both sides now
Bring It Down Together|m x1.5 *2 def_down.5:2 need:none|One at the throat, one at the knee
Full Cry|p a3 haste:2 atk_up:3:.3|There is not any word for it, and all of them are saying it
The Whole Hill Running|m x2.5 c8 push1 stun.3:1 need:none|You could feel it through the ground for a good minute first
Wolves on the Wind|u sum:dire_wolf:3:5|He did not call. They were already in the bracken
f
Holds Out Her Hand|u sum:forest_bear:1:6|It sniffed it. It has made up its mind
Whistled Low|a r6 haste1:2 atk_up1:3|It works on people too
There, Easy Now|d r6 charm.5:1 atk_down.6:2|You had forgotten what you were so angry about
They Know Her Step|P summon%20 inspire%4|Every ear in the wood goes up
Crumbs in Her Pocket|P heal%8 cha+2 cover%6|She has never once been hungry on her own
Soft Voice|P ail%12 pres%8|You have to come nearer to hear it. That is the thing about it
Set Them On|m x1.5 r6 bleed.7:3 need:none|She pointed with her chin
Hawk to the Glove|u sum:hunting_hawk:2:6|One for you, and one for your eyes
Come Here, All of You|p a3 regen:3 atk_up:3|There were more than she had thought
Mother Bear|u sum:forest_bear:2:6|You had better put the little one down
Everything With Teeth|s x1.9 a2 pierce bleed.7:3 fear.3:1|She was sitting on a wall when she said it, eating an apple
Eat From My Hand|h x1.8 r5 cleanall|It is only bread. It is very good bread
# rw_primal school:racial res:sp
m
Before There Were Names|P atk%14 regen%2|It was simply that one, there, with the teeth
Alpha of Every Pack|P pack%10 inspire%9|He does not need to turn round and look
Runs Down the Sun|P run%9 move+1 killheal%12|He has had it by the tail
The Old Hunt|m x3.6 c9 bleed.8:3 need:none|It is still going on. You have wandered into it
Heart Like a Drum|p a5 atk_up:4:.4 haste:2 mindward:4|You do not hear it with your ears
Red Tooth, Red Claw|m x.55 *7 bleed.4:3 need:none|He was not using the spear by then
f
Lady of the Beasts|P summon%35 heal%12|There is a very old picture of her, with a lion on each side. They are the same two lions
Nothing Will Bite Her|P taken%8 eva+7 tenacity%30|They have been asked to leave you till last
Den Mother|P cover%16 regen%2 healed%10|You are one of hers now. You are the runt. She does not mind
The Forest Came|u sum:forest_bear:3:7|She had not called, exactly. She had only sighed
Stampede at Dusk|s x2.4 l10 blunt push2 stun.3:1|They parted to go round her
Lie Down|d everyone r8 charm.45:1 slow.7:2 atk_down.6:3|The horses did, first
# ra_thorn school:racial res:sp
m
Grip of the Root|s x1.2 blunt root.7:2|It is not in any hurry
Choke Vine|d r6 silence.6:2 atk_down.5:2 poison.4:3|Up the leg, up the back, round
Tangle|g r5 a1 ground:brambles:4|You could cut through it. It will have grown back by the second cut
Never Let Go|P ailturns+1 natk%8|He has got a tree in his yard with a horseshoe in it. It has got most of the horse
Slow Strangle|P dot%25 exploit%8|It has all year
Stubborn Wood|P def+2 tenacity%25 hp%5|He bends. He does it very slowly, and only in the one direction
Pull Down|s x1.6 blunt pull1 slow.7:2|There is a lot of room down there
Crushing Coil|s x1.3 a1 blunt def_down.6:3|One turn for each of you
Hold and Break|s x1.7 blunt perill.2|He had been waiting until you were quite still
Buried to the Neck|s x2.3 blunt root1:2 def_down.7:3|He left you your nose
Wood Drinks|s x1.6 a1 negative steal.4 root.4:1|It has been a dry summer
The Ground Has Hands|s x1.6 a3 root.6:2 pierce slow.4:2|There was one for every ankle, and there were some left over
f
If You Would|s x1.3 pierce bleed.6:3|She said please
Briar Kiss|s x1 a1 pierce poison.6:3|It is the small ones that get you
Hedge|p a1 shield:2 def_up:3|There are some faces in it, but they are only wrens
Was Always There|P thorns%15 crit+4|It was in the hem of your coat. It was in your bed
Rose Among Them|P pres%10 eva+5 cha+1|You may pick it. You may try
Points Outward|P ail%10 natk%7|Mostly
Bloom and Barb|s x1.4 l6 pierce bleed.6:3|There is a flower at the far end of it. It is for you
Needle Rain|s x.45 *5 a1 pierce bleed.4:3|From the hawthorn. She has thanked it
Crown for You|d r6 bleed1:3:8 atk_down.7:3 mark.6:2|It was a little small, and she has pushed it down
Bower|p a2 shield:3 regen:3 eva_up:2|There is a nightingale in it. It does not get paid
Whole Garden Turned|s x1.8 a2 pierce bleed.8:3 fear.35:2|Every one of the roses is looking at you
Long Sleep Under Briars|d r7 sleep.7:3 poison.6:4|A hundred years, unless somebody comes. She has put the hedge up so that they do not
# rw_wrath school:racial res:sp
m
It Is Taking It Back|P natk%16 regen%2|The road went first
Slow, Then All at Once|P exploit%24 ailturns+1|A thousand years of leaning, and then the wall came down
Under the City|P area%24 ign%14|There were always roots in the cellar. They told each other it was damp
Strangle the Tower|s x3.6 blunt root1:2 def_down.7:3:.35|There is a green tower there now
No More Axes|d everyone r9 atk_down1:3:.35 root.5:1|Every handle put out a leaf
Forest Eats|s x2.2 a3 negative steal.4 root.5:2|It opened, and it closed. There are toadstools
f
She Asked Them to Move|P natk%15 thorns%24|They have been wanting to for such a long time
Red in the Rose|P ail%24 dot%30|It was white when she planted it
Sleeps in the Hawthorn|P eva+8 regen%2 crit+8|Do not bring it into the house
March of the Hedgerows|s x2.1 a4 pierce bleed.7:3 slow.5:2|They came up the lane, and over the gate
Thorn Through the Heart of It|s x3.7 pierce ign.4 bleed1:3:14|It is a very small one. It has got such a long way to go in
Queen of Thorns Is Displeased|d a4 r8 fear.7:2 bleed1:3:10 def_down.6:3|She has put down her cup
`;
