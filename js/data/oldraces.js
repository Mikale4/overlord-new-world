// The racial classes of the races with no line of their own in the class tree (an orc, an ogre, a demon, a minotaur...:
// a player's, or one made for a guild, a land or a lair). Their lines are the short ones of data/classes.js; the owner's rule is every class's all the
// same: "Every single class in the game should have something to learn at every other level". So each of them teaches at
// 1, 3 and 5: what it taught at 4 comes at 3, and what was missing is here, in the kit language (data/kitlang.js), three
// to choose from, in the order of the levels it had nothing at. Read by data/treekit.js (the skills), data/classes.js
// (the levels) and data/roll_racial.js (the three).
import { OVERHAUL } from './overhaul.js';
import { slug } from './slug.js';

const TEXT = `
# orc_blood
Red Behind the Eyes|P atk%5 hurt.3/2>rage:1|You can see the moment he stops hearing you
Tusks Grow Back|P hp%6 fort+3 critted>cleanse|He has broken the left one four times. It is his favourite
Never Sits Down to Eat|P healed%12 kill>sp8|An orc who sits down to a meal has already won
# orc_warlord
Banner on a Spear|p a3 def_up:3 then>&steady then>&ward_pierce:2|It is only a hide on a pole. Nobody has ever got it down
Point at Him|d r6 mark:3 then>&next15|He does not shout. He lifts one finger, and forty orcs turn round
Drums All Night|d a2 r5 atk_down.6:2 ill>!late20|You have not slept. They have not either, and they are singing
Warband of Forty|P inspire%6 foefall>&sp4|He knows all their names. Some of them are not very good names
The Horn Is Still Ringing|P start>&haste:1 mate.2>!atk_down:1|He blew it at the top of the pass. You can feel it in your teeth
Took It off a Bigger Orc|P big%10 kill>copy|That is how you come by the chair, the cloak and the job
# imp
Pitchfork from Nowhere|m x1.2 pierce burn.5:2 need:none behind|You heard the giggle first
Tripped Over Nothing|m x.9 blunt slow.6:2 need:none then>slip3|It is a very small demon. It is a very long tail
Spit Coals|s x.9 r5 fire bounce2 many>next20|He was told not to play with the grate. He was told by the grate
Small Enough to Miss|P move+1 near.25>slip2|He was on your shoulder. He is on the other one now
Whispers in the Ear|P ail%12 curse.25>!mark:2|It is always such a reasonable suggestion
Warm Little Horns|P matk%6 resist:fire:30 every3>next15|Do not let him sit on the good chair
# demon
Sign in Red|d r5 mdef_down:3 mark:2 then>!wither8:atk|It is a very short form. There is only the one line, at the bottom
Wings Wide Open|p a2 mdef_up:3 then>!fear.4:1|They were folded. You had taken them for a cloak
Claw Through the Ledger|m x1.6 slash need:none ill>x1.3 hit>rob|There was a line in it with your name on. There is not now
Contract Kept|P ail%10 curse.3>hp3|He never breaks one. That is what is so terrible about it
Pit-Forged|P def+4 resist:fire:40 hurt.2>!burn:2 tenacity%8|They leave them in till they stop complaining
Seventh Son of the Seventh Ring|P matk%8 dtype:fire:8 kill>nova40:fire|He is quite respectable, where he comes from
# arch_devil
Seven Steps Ahead|b then>cool1 then>keep1 mdef_up:3|You have just moved the piece that he was waiting for you to move
Every Word a Hook|d a1 r6 silence.6:2 mdef_down:2 then>!late25|He only asked how you were. You found that you could not say
Hell, Rolled Out|s x2 a2 r7 fire burn.7:2 ground:fire:3 many>mp8|He has it brought up, like a carpet
Terms and Conditions|P matk%10 cursed.4>pass|You signed it. It was on the back
A Prince Does Not Run|P taken%8 still>mp6 still>ward_holy:1|He put his cup down first. Then he stood up
All According to Plan|P study%4 every4>free matefall>surecrit|He had a second plan, for if you broke the first. That was the plan
# insect_warrior
Four Arms, One Mind|P atk%6 blow4>again|One for the sword, one for the shield, and two for whatever you do about it
Cold Morning, Slow Start|P momentum%3 at3>haste:2|Give him until the sun is on the wall
Shell Thickens|P def+4 every3>shield:1|You can hear it creak at night
# vermin_lord
Ice on the Mandibles|m x1.7 cold slow.6:2 need:none hit>late10|He breathes out, and it falls to the floor and breaks
Bows, and Then Begins|d r6 taunt:2 then>def_up:2 lone>!def_down:2|He bows first. It takes some time. Then he hits you
Hundred-Year Halberd|m x1.1 a1 slash bleed.5:2 crit>!frozen.5:1|There is a notch on it for each of them. He remembers them, too
Worthy Foe|P duel%10 big%6 kill>&atk_up:2|He will be sorry when you are gone. He will put up a stone
Blue Shell Armour|P def+6 resist:cold:40 hurt.15>!slow:1|Swords have been brought to him with the edge turned like a leaf
Loyal to the Last Leg|P matelow>&def_up:2 low>steady,rage:2|He has six. He would stand on one
# doppelganger
Your Own Face|d r4 blind.4:1 atk_down.6:2 then>copy|It is looking at you out of your own eyes. It has got the ears wrong
Soft as Wax|b cleanse eva_up:1 then>grow3:mdef|He let the face go for a moment. There was nothing under it at all
Learned It Off You|m x1.4 need:none big>x1.25 hit>copy|You did that to him a minute ago. He has been practising
Good Ear for Voices|P cha+1 foecast.35>!mdef_down:1|He finished your spell for you. He finished it wrong
Any Shape but His Own|P hp%5 every4>copy|He has not seen his own face since he was small
Remembers Everyone He Was|P study%4 foefall>grow2:pow|There is quite a crowd in there. They get on, on the whole
# greater_doppelganger
Full Dress Rehearsal|b empower:3 then>copy then>next20|He did the bow twice. He was not satisfied with the first
Forty Faces|p a2 masked:1 then>&mdef_up:2|Which of them is the one? They have all put up their hands
Stolen Finale|s x1.9 r6 arcane clean>x1.25 hit>rob|It was going to be your best trick. You will have to find another one
Bows to Every Side|P cha+2 crit>&mp4|Nobody clapped. He waited until they did
The Understudy|P matefall>empower:3 hp%5|He knew all the lines already. He had only been waiting to be asked
Copies the Handwriting|P matk%8 foecast.3>empower:1|There are two of the letter. You wrote one of them
# orc_bloodshaman
Reads the Red Water|P heal%8 hurt.25>&hp3|He stirs it with one finger, and nods, and will not tell you
Bones on a String|P wis+1 crowd>ward_slash:1 matefall>&rage:1|They were his grandfather's. Some of them were his grandfather
Paid in Blood|P spent%10 half>free|The spirits do not take copper
# orc_raider
Gone Before the Bell|P move+1 kill>stride2|There was smoke. There was a gate with no gate in it
Takes the Good Horses|P run%4 kill.5>coin2|He leaves you the slow one, out of courtesy
Burn the Bridge Behind|P moved4>!slow:1 dodge>sp4|They were halfway over it. They were not halfway for long
# hellknight
Black Iron, Red Hot|P def+4 dtype:fire:6 near.25>!burn:1|There is somebody inside the armour. He does not mind
Rides Without a Horse|P run%4 moved3>def_up:1|You heard the hooves. You looked for the rest of it for some time
Oath Sworn Downward|P atk%6 low>rage:2,ward_holy:2|Most knights look up when they swear
# profaner
Candles Burn Black|P matk%6 foemend>!dmg60:negative|He pinched one out. The dark did not go away
Spat in the Font|P bane:angel:12 spelled.35>pass|They have had to dig a new well
Hymn Sung Backward|P ail%10 cast4>!silence:1|It is a good tune, either way
# mantis_stalker
Head Turned All the Way Round|P acc+6 far.4>next15|You thought that you were behind it
Leaf Among Leaves|P still>hidden:1 crit+4|You have been looking straight at it. It has been looking straight at you
Eats the Winner|P reap%4 kill>hp8|It was a courtship. It was, up to a point
# swarm_speaker
Every Crack in the Wall|P summon%10 start>!slow:2|Something is coming through it, and it is not in a hurry, because there is so much of it
Hum Under the Skin|P natk%7 curse.25>!poison:2|You keep scratching. There is nothing there. It is going up your arm
One Mind, Ten Thousand Legs|P company%6 callfall>!poison:3|You have trodden on one. The others felt it
# face_thief
Already in Your House|P opener%10 start>hidden:1 cha+1|Your wife said that you came home an hour ago
Wears It Better|P cha+1 kill>copy kill>eva_up:1|It was rather a plain face, on you
Never the Same Man Twice|P tenacity%12 crit>cleanse|They have hanged four people for what he did
# mirror_magus
Bad Luck, Seven Years|P matk%6 miss>!def_down:1 spelled.3>mp6|You did break it. He did tell you
The Wrong Side of the Glass|P mdef+4 spelled.3>dmg20:arcane|Lift your left hand. It has lifted its left hand
Two Moons in the Window|P echo%7 every4>masked:1|One of them is the moon
# dullahan
Head Under One Arm|P fort+5 critted>next25|You went for the neck. Everybody does, once
Says Your Name Once|P atk%5 foefall>!fear.4:1|He reads it off a list. He has to hold the head up to see it
Cold Hands on the Reins|P resist:cold:25 hp%6 near.2>!slow:1|The horse has not got one either
# headless_knight
Throws the Head First|P opener%8 at1>!mark:3|It comes round the door by itself and has a look
Never Out of Breath|P fresh%6 every3>sp6|There is nowhere for it to come from
Coach at Midnight|P night%8 kill>!fear.5:1|It stops at one door. Nobody has ever sent for it
# dullahan_striker
Head as a Hammer|P atk%6 blow3>!stun.4:1|He swings it by the hair
Looking the Other Way|P eva+3 counter>next20|The body is fighting you. The head is reading
Hard Old Skull|P def+3 shove>sp6 hurt.15>!stun.5:1|It has been dropped down more stairs than you have climbed
# grave_herald
Reads Out the List|P heal%6 foefall>mp4|He has a very fine voice. You have stopped wanting to hear the next one
Bell with No Clapper|P ail%10 matefall>!silence:2|It rings on the day. It does not ring on the others
Bier Bearers|P summon%10 kill/1>rise:skeleton:3|They have come to carry somebody. They are not sure who yet
# brain_eater
Knows What You Had for Breakfast|P matk%6 every3>!mdef_down:1|Now it knows what you were going to say
Four Wet Fingers|P near.25>!sip8|They are quite gentle. They are looking for the way in
Tastes of Lamp Oil|P int+1 kill>mp10|He prefers scholars. He says that you can tell
# elder_brain
Room in the Skull for Two|d r5 charm.4:1 mdef_down.7:3 then>!sip10|You had an odd idea just now. It was not one of yours
Quiet in There|d a2 r5 silence.55:2 sleep.25:1|Everybody stopped in the middle of what they were
Old Thoughts, Kept in Jars|b empower:3 mdef_up:3 then>ready|He took the lid off one, and closed his eyes
Hears You Decide|P mdef+5 dodge>!late15|You had only thought about hitting him
Library of Other People|P matk%8 foecast.3>grow3:pow:3|There is a farmer on the third shelf who knew a great deal about turnips
Hunger with Manners|P mpregen%2 half>!leech6|He will wait until you have finished your sentence
# mind_torturer
Where It Hurts, and Where It Will|P exploit%8 hit.2>!wither4:def|He put a little cross there, in chalk
Takes His Time|P dot%14 every3>!stretch1|He warmed the instruments. He is not a monster
They Always Talk|P acc+5 crit>!silence:2|You told him everything. He had not asked yet
# psion
Bent Every Spoon|P matk%7 cast3>!push1|She is sorry about the spoons
A Wall That Is Only a Thought|P mdef+4 low>shield:2|It is made of the word no
Nosebleed|P spent%12 dry>empower:2|She wiped it off with the back of her hand, and went on
# ogre_brute
Sat on the Bridge|P hp%8 near.2>!push1|It was a good bridge
Too Stupid to Fall|P laststand%12 low>hp12|Someone will have to go and tell him
Fists Like Anvils|P atk%7 full>next10|He caught it. It was a cannonball
# ogre_chieftain
Biggest Voice Wins|P inspire%5 bless>&def_up:1|That is the whole of their law
Shares Out the Meat|P healed%10 kill>&hp4|He takes the leg. He takes the other leg. Then he shares it out
Chair Made of Chairs|P taken%6 crowd>&atk_up:1|He asked them for a chair. He kept on asking
# ogre_butcher
Apron Never Washed|P resist:poison:30 kill>hp7 dot%8|It stands up on its own in the corner
Knows the Joints|P ign%8 blow4>!def_down:2|He goes in just there, and it all comes apart
By the Pound|P small%10 crit>!bleed:3|You are about fourteen stone. He had a guess, when you came in
# ogre_shaman
Rattle and Stamp|P natk%6 bless>!slow:1|The rain is quite often late. Nobody has ever told him so
Big Magic, Big Hands|P heal%7 mend>def_up:1|He pats you, and it does help. It also hurts
Smoke in the Skull Pipe|P mdef+3 start>ground:smoke:2|He sees things. He will not say what, only that you were in them
# minotaur
Head Goes Down|P run%4 moved3>!stun.25:1|Once he has started you should not be in front, and it is all front
Knows Every Turning|P swing%4 kill>stride2|Left, left, right, and then you. He has done it in the dark
Bellow in the Dark|P hp%6 low>nova50:sonic|It came from the left. It came from the left on every side
# minotaur_lord
Maze of His Own|P taken%5 step.3>!slow:2|He built it round himself, and then he forgot about doors
Ring Through the Nose, Pure Gold|P tenacity%14 crowd>shield:1|Many have tried to lead him by it. They are on the wall
Runs with the Herd|P pack%5 matefall>haste:2|You can feel it in the floor before you hear it
# minotaur_axelord
Axe with Two Moons|P atk%6 crit>!blast40|One for each side of you
Splits Doors, Shields and Hairs|P ign%7 blow4>!strip|There was a door. He did not notice it
Wide Shoulders, Narrow Halls|P crowd%5 kill>next20|There is nowhere for you to stand where he is not
# maze_warden
The Way Out Has Moved|P ail%10 every4>!root:1|It was here. You put a mark on the wall. There is the mark
Lamp at the Centre|P mpregen%2 still>&mdef_up:1|Nobody has got close enough to see who lights it
Walls Listen|P mdef+4 step>!mark:2|You whispered. Something whispered it on to the next corridor
# troll_kin
Arm Grew Back|P regen%2 critted>regen:3|He has kept the old one. He finds it handy
Eats the Bones Too|P hp%6 kill>hp8|Nothing wasted. He was brought up properly
River Under the Skin|P resist:fire:15 every4>cleanse,hp4|Cut it, and it closes, like water
# war_troll
Armour Nailed On|P def+5 hurt.2>!dmg40|Somebody had to hold him down. Somebody had to be six people
Fights Asleep|P immune:sleep still>hp6|He has been snoring since the second bell
Will Be Back|P undying|You burned the body? You are sure that you burned the body?
# troll_crusher
Rock in the Fist|P atk%6 blow3>!def_down:1|He picks a new one every spring
Step on It|P small%10 hit.2>!root:1|It is how he deals with most things
Ground Shakes First|P shove>next20 moved3>!slow:1|There were rings in the soup
# troll_hexer
Wart for Every Curse|P ail%12 kill>!spread|She is very proud of the one on her chin
Swamp Follows Her|P natk%6 step>!poison:2|The floor was dry when she came in
Boils It Twice|P dot%12 foefall>mp4|The first time is for the taste. The second is for you
# beastman
Smelled You Yesterday|P acc+5 opener%6 start>stride2|He has only been waiting for the wind to change
Drops onto All Fours|P move+1 run%3 kill>haste:1|He is quite polite about it. He puts the hat down first
Mane Stands Up|P fort+4 outnum>atk_up:2|You did not think that he could get any bigger
# beast_lord
King of the Long Grass|P inspire%6 kill>!fear.4:1|There was nothing in it. Then there were eyes in it, and they had been there
Meat for All of Them|P killheal%6 foefall>&hp3|He eats last. He has never needed to eat second
Country Carried on His Back|P hp%7 matelow>&atk_up:2|There are nine cubs, two old uncles and a well
# beast_reaver
Four Red Lines|P atk%5 blow4>!bleed:3|You looked down, and there they were
Does Not Stop at Dead|P reap%5 kill>next20|He was already on the next one
Tastes It First|P drain%5 crit>rage:1|He licked it off his thumb, and thought about it
# fang_stalker
Three Days on One Scent|P study%4 hit.25>!mark:2|You crossed two rivers. He swam them
Yellow Eyes, Shut|P night%8 at2>surecrit|He shuts them so that you will not see them
Neck, Always the Neck|P finisher%10 kill>hidden:1 acc+4|It is not personal. It is where it is
# bafolk
Hooves on the Scree|P move+1 dodge>!slow:1|You could not stand there. He is eating there
Bangs Heads for Fun|P def+3 shove>atk_up:2|It is how they say good morning
Stubborn as All of Them|P tenacity%14 cursed.3>def_up:1|You can pull him. It has been tried. They had to build round him
# bafolk_lord
Skulls with Names on|P reap%4 kill>&atk_up:1|He talks to them in the evening. He is quite fair to them
Horn Grown into a Crown|P cha+1 crowd>next15|It took ninety years. He sleeps sitting up
Down from the Hills Tonight|P start>&stride1 night%7|You saw the fires. You thought that they were stars
# hill_raider
Uphill Both Ways|P con+1 near.2>sp5|He thinks that this is flat
Took Your Goats|P kill>coin2 kill>stride1|They went quite willingly. He speaks to them nicely
Rock Before Sword|P opener%7 at1>!stun.3:1|He threw the rock first, to see what you would do about the rock
# hill_shaman
Thunder Comes When Called|P natk%7 cast4>!dmg50:lightning|He has a name for it. It is a bit like a dog's
Beard Full of Weather|P mdef+3 start>ward_lightning:3|You can tell what tomorrow will be. Today there was a small storm in it
Milk and Cheese and Omens|P heal%7 mend>&mp3|It is good cheese. The omens are so-so
# birdman
Light as His Own Boots|P eva+3 moved4>next15|He weighs about as much as his own boots
Sees the Mouse Move|P acc+6 start>!mark:2 far%2|It was four fields away, and it only twitched
Down the Wind|P run%4 kill>slip3|You felt the air first
# sky_lord
Shadow Goes Over|P far%3 start>!atk_down:2|It was only a cloud. It had feathers
Above the Weather|P resist:lightning:30 full>stride1|It is always a fine day, up there
Eyrie Law|P inspire%5 matefall>surecrit|They push the young ones out. Then they go down and catch them. Mostly
# sky_archer
Leads the Goose|P far%4 blow3>!slow:1|He does not aim at where you are. He is not rude about it
Feather His Own|P acc+5 kill>next20|He plucks them himself. It makes his eyes water
Shoots Hanging Upside Down|P dodge>next20 when:ranged critdmg+10|He says that the ground is easier to see that way
# storm_caller
Charge in the Quills|P matk%6 every3>!dmg45:lightning|Do not stroke him on a dry day
Counts the Seconds|P every4>cool1,mp4|One. Two. You had better come in from under that tree. Three
Nest in the Thunderhead|P resist:lightning:40 spelled.3>mp6|It was the only place where the children would be left alone
# naga
Slow Blood, Long Life|P hp%6 still>hp4|He has not moved since you came in. He has not blinked, either
Sheds the Whole Skin|P every4>purge def+2|It is hanging over the chair. It has still got its rings on
Coil Under the Cushions|P near.2>!root:1|You thought that there were a great many cushions
# naga_elder
Eyes Like Old Coins|P ail%10 curse.25>!late15|You had better not look. You are looking
Temple Under the Lake|P mdef+4 still>mp5 pres%5|They ring the bells. You hear it as bubbles
Poison in the Rings|P dot%12 near.2>!poison:3|He gave you his hand to kiss
# coil_warden
Squeeze Until It Stops|P study%5 blow3>!atk_down:1|He is only holding on. That is all that it is
Scales Like Roof Slates|P def+4 rooted%6 still>ward_slash:1|The rain runs off him
No Legs to Cut From Under|P fort+5 every4>steady hp%4|They swept low. There was only more of him
# naga_sorcerer
Venom in the Ink|P matk%6 cast3>!poison:2|You read the scroll. You should not have licked your finger
Hiss Between the Words|P ail%8 foecast.3>!sip6|You take it for a lisp
Milk from Her Own Fangs|P dot%10 kill>mp7|She keeps it in a cream jug
# frost_giant
Beard of Icicles|P resist:cold:40 near.2>!slow:1 healed%8|He laughs, and they fall in his soup
Steps Over the Wall|P move+1 big%4 shove>sp6|You built it very high. He was impressed
Mountain Asleep|P hp%8 still>def_up:1|There were trees on him
# giant_jarl
Hall with the Roof Off|P inspire%5 start>&ward_cold:4|There was a feast, and somebody stood up too quickly
Oath on the Glacier|P taken%6 matelow>steady,&steady|It moves an inch a year. He moves less
Mead from a Barrel, in One|P healed%14 kill>rage:1|He says that it is only the small barrel
# frost_reaver
Blue Edge|P dtype:cold:8 blow4>!frozen.5:1|It sticks to you. Then it comes off, and so do you
Long Winter, Short Temper|P atk%6 hurt.2>!slow:1|It has been winter for eleven years
Cuts a Road Through|P swing%5 kill>nova30:cold|There was a wood in the way
# rime_priest
Prayers You Can See|P heal%7 mend>&ward_cold:2|They hang in front of his mouth, and then they drop
Kept in the Ice|P mdef+4 matelow>~regen:2|His god is in there. You can make out a hand
Slow the Heart Down|P regen%2 curse.25>!frozen.3:1|Put your ear to it. There. Wait. There
# quagoa
Eats Ore for Supper|P def+4 every4>grow4:def|You can tell by the colour what sort he grew up on
Fur Turns the Blade|P resist:slash:20 critted>def_up:2|It is quite soft, stroked the right way. Nobody has stroked it the wrong way twice
Blinks in Daylight|P night%7 acc+4 start>ground:smoke:1|He put his paw up, and swore, and went for you by ear
# quagoa_clanlord
Eight Clans, One Lord|P inspire%6 foefall>&def_up:1|They had never agreed about anything. They had not agreed about this. He won
Best Claws in the Mountain|P atk%6 crit>!strip|He ate the mithril himself. He did not tell the others where it was
Sends the Young Ones Back|P matelow>~shield:2 matefall>rage:2|He is not a kind lord. He can count
# ore_fang
Blue Teeth|P ign%8 blow3>grow2:atk|He has never had them seen to. They have been valued
Chews the Sword|P counter>!strip near.2>!atk_down:1|He gave you the handle back
Dug Through Three Kingdoms|P rooted%6 still>next12|He came up in a cellar, and said sorry, and went down again
# tunnel_shaman
Knocks, and Something Knocks Back|P natk%6 cast3>!root:1|They are quite friendly, the things down there. They miss company
Dark Is Only Dark|P resist:negative:25 night%6 spelled.2>cleanse|He does not know what you are afraid of. He was born there
Roof Held Up by Asking|P mdef+3 mate.2>&ward_blunt:1|It wants to come down. He has a word with it, most days
# zern
Lays Them in Rows|P hp%6 matefall>rage:2|There are forty. They have all got names already
Skin Like Wet Paper|P resist:blunt:20 near.2>slip2|You had hold of him. You have hold of some of him
Smells of Vinegar|P resist:poison:35 hurt.2>!poison:2|It is worse when he is pleased to see you
# hive_lord
Mother Speaks Through Him|P inspire%6 every3>&sp4|He opened his mouth, and it was somebody else's voice, and it was very old
All of Them Would Die for It|P cover%8 matefall>&shield:1|They do not call it brave. They have not got the word
Knows Where Each One Is|P acc+5 mate.3>next12|He turned his head just before you hit him. Not him. The other one
# hive_lancer
Lance Grown, Not Made|P atk%5 blow4>!dmg45:pierce|It itches in the spring
First Rank Kneels|P def+4 still>guard:1|Then the second rank leans on them
Straight Through Two|P ign%7 kill>leap50|The second one had been standing there for the shelter
# hive_singer
Note That Opens Doors|P matk%6 cast4>!mdef_down:2|It opens jars as well. It opened a tooth, once
Lullaby for the Larvae|P heal%7 every4>&regen:1|It is a bit damp, as songs go
Hum You Cannot Place|P ail%10 foecast.3>!late15|It is behind you. It is behind everybody
# young_dragon
First Hoard|P gild%1 kill>coin2 tenacity%8|It is six spoons and a cartwheel. He counts it every night
Ice Down the Back|P resist:cold:35 dtype:cold:7 crit>!slow:2|You had your collar up. It got in all the same
Sat in the Snow for a Year|P hp%7 tenacity%10 still>ward_cold:2|His uncle told him to. His uncle had forgotten him
# dragon_lord
Four Wives and a Mountain|P inspire%5 matelow>rage:2|He is not sure which of them is the oldest. They are
Will Not Look Down|P proud%8 full>mdef_up:1|There was something talking. It was somewhere by his foot
Gold for a Pillow|P gild%2 taken%4 still>hp5|It leaves the marks of little kings on his cheek
# wyrm_ravager
Tail Has Its Own Quarrels|P crowd%5 near.25>!push1|He was looking at you. The tail was looking at your friend
Bit the Bell Off the Church|P ign%7 kill>nova40:sonic|It rings when he swallows
Teeth in Three Rows|P atk%6 crit>leech8|The back row is for thinking with
# frostwyrm_sorcerer
Runes Under the Ice|P matk%7 every3>next15|You could read them, if you got down on your knees. That is what they are for
Reads by the Light of Snow|P mpregen%2 cast4>!frozen.35:1|He turns the pages with one claw. He tears about one in nine
Northern Lights, Kept In|P mdef+4 spelled.25>!blind:1|It gets out at the corners when he yawns
# death_knight
Will Not Lie Down|P laststand%10 low>shield:2|You hit it, and it fell, and you went and told people
Shield as Tall as a Door|P cover%10 near.15>!push1|You could have a family behind it
Everybody He Kills Gets Up|P kill/2>rise:zombie:3|He does not even turn round to look
# dread_knight
The Second Rank Is Dead Too|P summon%12 callfall>atk_up:2|And the third. The fourth is new
Helmet Full of Nothing|P fort+6 mdef+3 cursed.3>pass|There are two red lights. There is nothing behind them to be cross with
Order Given Once|P inspire%6 call>&haste:1|A long time ago, somebody said: hold this gate
# flamberge_knight
Wavy Edge|P swing%4 blow3>!bleed:3|It is so that it will not close up again
One Hand, Two-Handed Sword|P atk%6 crowd>next15|He has the shield in the other. It is not a fair arrangement
Rust and Red Leather|P def+3 kill>def_up:2|It is not all rust
# grave_chaplain
Says It Over Both Sides|P heal%6 foefall>&hp3|He takes his hat off. He takes your hat off, as well
Last Rites, First|P finisher%8 crit>!mdef_down:2|He finds that it saves time
Vestments of Sackcloth|P mdef+4 resist:holy:25 low>&ward_holy:2|It scratches. He does not notice, these days
# succubus
Perfume You Dream About|P ail%12 curse.2>!sip6|You asked her what it was called. It is called after you
Warm Hands, Cold Heart|P cha+1 kill>hp8|It was the other way about. She changed it
Laughs at Your Jokes|P pres%7 foebuff.3>rob|They were not very good jokes. You have forgotten how they went
# night_queen
Moon in the Window, Twice|P night%9 every4>&mp4|One of them is hers. She had it put in
Everybody's Second Dance|P pres%8 dodge>!charm.25:1|You were going to ask someone else
Crown of Other People's Sleep|P ail%10 kill>free|You have not been sleeping well. She has
# dusk_knight
Cape That Was Wings|P eva+3 near.2>def_up:1|She folds them when she is being formal
Duel at the Edge of the Ball|P duel%9 counter>hp4|They held her glass for her. It took less time than that
Kisses the Blade First|P dtype:negative:7 blow4>leech6|It leaves a mark. You will find it after
# temptress
Just This Once|P gild%1 curse.2>!strip|It has never been just that once
Letters Tied with Ribbon|P cha+1 start>!atk_down:2|She has kept all of them. She has kept yours
Lock with No Key|P taken%5 low>!charm.6:1|You will not find it. She does not mind you looking
`;

// class -> { level: [three ids] } of what is new, and the text of each (in rows of three)
export const OLD_LINES = {}; // class -> [[line, line, line], ...]
if (OVERHAUL) {
  let to = null;
  for (const l of TEXT.split('\n').map((x) => x.trim()).filter(Boolean)) {
    if (l.startsWith('# ')) { to = OLD_LINES[l.slice(2)] = []; continue; }
    if (!to.length || to.at(-1).length === 3) to.push([]);
    to.at(-1).push(l);
  }
}
export const oldIds = (row) => row.map((l) => slug(l.split('|')[0]));
// The levels of one of them made odd: what it taught at an even level a level sooner, and the new rows in the gaps.
export function oddLevels(id, c) {
  const rows = OLD_LINES[id];
  if (!rows) return;
  const g = {};
  for (const [lv, ids] of Object.entries(c.grants || {})) (g[lv % 2 ? lv : lv - 1] ||= []).push(...ids);
  let i = 0;
  for (let l = 1; l <= c.max; l += 2) if (!g[l] && rows[i]) g[l] = [oldIds(rows[i++])[0]];
  c.grants = g;
}
