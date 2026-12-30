// The racial advancements and awakenings of dwarves, goblins, werewolves and dragonkin.
export default `
# ra_stone school:racial res:sp
m
The Bridge Is Shut|b guard:2 taunt:1 def_up:3:.3 then>&ward_slash:2|There is a sign. He is the sign
Boss of the Shield|m x1.4 blunt push2 need:none steel>x1.3|It has got a face on it. You have now got the same face
Stand Behind the Beard|a r3 def_up1:3:.4 shield1:2 then>~ward_blunt:3|There is room for two. Three, if they are elves
Bedrock|P def+4 hp%7 near.25>!slow:1|They tried to dig past him once
Not One Step|P trait:zoc tenacity%30 step>def_up:1|He would like to know who told you that you could come this way
Wall Has Ears|P cover%12 thorns%10|It has a nose as well. It has been hit in it
Close the Gate|d a1 r4 root.6:1 slow.7:2 then>!def_down:2|You were halfway through
Keystone|b fortress:2 @taunt:1|Take him out and the whole hill comes down. You cannot take him out
Toll|m x1.7 blunt atk_down.7:2 need:none|You have not got the change for it
Ten Thousand Tons|m x2.7 blunt stun.35:1 need:none then>steady|He put it down rather than swung it
Rebuild It, Then|p a3 shield:4 def_up:4:.3 mdef_up:4|He has already mixed the mortar
Old Bones of the Hill|b def_up:5:.55 regen:5 mindward:5|He sat down in the road. He filled his pipe
Chews Gravel|P resist:poison:25 mended>def_up:2|For the minerals, he says
Leans on the Door|P still>&ward_pierce:1 fort+4|It is the leaning that does it. The bolt is for show
Nods, Eventually|P immune:charm at5>atk_up:4|Give him a moment. He is considering it
f
Hers|m x1.4 blunt taunt1:2 need:none|You have got one foot on it. She has seen the foot
Swing Shut|m x1.2 blunt a1 self push1 need:none many>!slow:1|She is the hinge. She is also the door
Hands on Hips|d a2 r5 atk_down.7:3 taunt.4:1|There was a silence. It had an echo
Quarry-Born|P def+3 atk%6 fort+3|The cradle was slate. She has still got the pillow
Answers Back|P counter%22|With the other end of it
Keeps the Keys|P mdef+4 tenacity%25 cover%8|There are eighty-eight, and she can find any one of them in the dark
Drop the Portcullis|m x1.6 c4 blunt slow.8:2 need:none hit>fortress:1|You heard the chain go
Everyone Inside|p a3 shield:3 def_up:2 haste:1|She counts them through on her fingers
Lintel|b guard:3:.6 atk_up:3:.3 then>ward_pierce:3 then>ward_blunt:2|Everything that ever leant on her is still there
Down Comes the Span|s x1.9 a2 r5 blunt slow.6:2 stun.25:1 hit>!ground:brambles:2|It was only ever holding up because she asked it to
Out of My Hall|m x2.4 blunt push2 fear.5:1 need:none|And wipe your feet
Hearthstone|h x1.4 a3 r5 cleanse def_up:3 then>&ward_cold:4|There is always one warm one, and she knows which
Knock, and See|P near.3>dmg30:blunt|She knocks back
Counts the Guests Out|P foefall>shield:1|There were nine at supper. There are eight
Broom by the Gate|P shove>!slow:2|It is not for sweeping
# rw_mountain_king school:racial res:sp
m
King Under All of It|P def+7 hp%16 tenacity%40 hurt.2>ward_blunt:1|The crown is iron. The rest of him is granite
Nine Gates|P trait:zoc cover%18 thorns%18|You are at the first one, and it took you all day
It Does Not Come to You|P taken%10 avenge%35|You go to it. You have to bring a rope
Throne of the Deep|b fortress:3 def_up:5:.5 taunt:2 then>&ward_fire:4|He sat, and there was a noise a long way down, like a bolt going home
The Hill Comes Down|s x2.3 a3 r8 blunt slow.7:2 stun.35:1 many>&shield:2 hit>!root:1|He had asked you, please, not to shout
Royal Hammer|m x3.7 blunt ign.4 stun.45:1 need:none kill>nova60:blunt|It has got a name. It would take you till supper to say it
Moves the Chair|m x2.9 need:none a1 blunt push3 many>!stun.3:1|He had been sitting on it. It is most of a hill
Bell in the Deep|d a4 r8 slow.8:2 fear.4:1 then>&def_up:3|It has rung twice before. Both times are in the books
Swears It on the Stone|p a5 guarded:2 then>&ward_negative:4|There is a dent where they have all put their hands
f
Queen of the Long Dark|P def+6 atk%12 counter%16|She has a lamp. She does not light it on her own account
Veins of Silver|P regen%3 mdef+7 resist:lightning:25|You can see them, when she is cross
All Doors Are Hers|P cover%16 pres%16 tenacity%30|She has never in her life been kept waiting outside of one
Stones Remember|p a5 fortress:1 def_up:4:.4 regen:4|She asked them all by name
Raise the Peak|s x2.2 a3 r7 blunt push2 def_down.6:3|There is a new one on the map. It has got your hat on it
Crown and Anvil|m x3.6 blunt sure def_down.7:3 need:none kill>&def_up:3|You may kneel for it, or it can be arranged
Lights the Long Hall|p a5 atk_up:3:.3 mdef_up:4 then>&mp10|Ten thousand lamps, and she knows who trimmed each one
Sends the Dead Down First|u sum:stone_spirit:2:6 then>&ward_slash:3 then>&hp6|They still know the way. They built it
Turns the Key|s x2.4 r7 blunt root1:2 steel>x1.4|You had thought that was a wall
# ra_runesmith school:racial res:sp
m
Cut the Rune|m x1.4 need:none burn.5:3 def_down.4:2|One stroke down, two across, and a bit of you
Call It by Name|b atk_up:3:.35 crit15 then>ward_fire:3|He told the axe what it was called, and it sat up
Mark of Ward|a r4 mdef_up1:4 shield1:3 then>~empower:2|He licked his thumb first
Steel Remembers|P atk%9 ign%6 cast4>surecrit|Every one that he has ever told it
Deep-Cut|P critdmg+20 crit>ready|He sharpens the chisel after each letter
Forty Years on One Letter|P int+2 tenacity%22 skill%6|It is a lovely letter
Rune of Thunder|m x1.6 lightning stun.3:1 need:none hit>!mdef_down:1|It is next to the rune for "cat". You do have to be careful
Rune of Winter|m x1.5 cold slow.8:2 a1 need:none|His beard has got icicles in it. He looks quite pleased
Rune of Hunger|m x1.5 steal.5 need:none half>x1.25|He keeps that one covered up with a bit of leather
Finish the Word|m x2.7 ign.35 perill.1 need:none kill>ready|It was only missing the last letter
Relit Blade|b flameblade:4 atk_up:4:.3 haste:1|There was a time when every dwarf could do it. There was a time when no dwarf could
Three on One Edge|m x1 *3 burn.4:2 slow.4:2 stun.2:1 need:none|His grandfather managed two
Chisel Behind the Ear|P bless>next25 acc+4|He will not remember where he left it
Tests It on His Thumb|P hurt.3>next25 atk%4|It works
Spoils a Good Shield|P foebuff>!def_down:2|There is a word for that. He has just cut it in
f
Draw It in the Air|s x1.3 arcane burn.3:3|You can still see it when you shut your eyes
Ring of Chalk|p a2 mdef_up:3 shield:2 then>&ward_lightning:3 then>&hp5|She has got it all down her apron
Quick Scribble|s x.8 *2 arcane slow.4:2 hit>!mark:2|That says "ow"
Air Remembers|P echo%14 matk%7 every3>leap35:lightning|There is a corner of her workshop where it has been raining since March
Clean Hand|P matk%8 acc+6 thrift%8|Not a wobble in it
Reads the Old Ones|P int+2 mdef+4 ail%7|There are three people alive who can, and the other two ask her
Rune of Falling|s x1.5 a1 blunt push1 slow.6:2|She turned it upside down, and then so were you
Rune of Asleep|d r6 sleep.55:2 then>!mdef_down:3|It has got a curly bit on the end
Rune of Mending|h x1.6 r5 cleanse regen1:2|She learnt it off a teapot
All in One Breath|s x1.8 a2 arcane mdef_down.6:3 kill>mp8|Forty letters. She went a bit blue
Write Over It|s x2.3 arcane dispel silence.5:2|Yours has been crossed out
Set in Light|p a3 empower:4:.35 atk_up:4:.3|Hold still. It does not hurt, it only tickles, and it does not wash off
Dust on the Fingertips|P cast3>shield:1|She blew it off, and it stayed where it was
Corrects Yours|P foecast.35>dmg40:arcane|You had left out the second stroke
Draws on the Tablecloth|P start>empower:3 mp%5|They have stopped putting out the good one
# rw_runelord school:racial res:sp
m
Every Rune There Ever Was|P atk%14 ign%14 cast5>free,surecrit|There are gaps on the shelf where the lost ones were. There were
Written on the Bones|P tenacity%40 def+5 mdef+5|He did the left hand himself. He had to have help with the right
Weapon of the First Forge|P critdmg+45 dtype:fire:15|It has got six runes on it. You cannot get six runes on it
Six at Once|m x.7 *6 burn.4:3 slow.4:2 def_down.4:2 need:none|He said them as he went. There was not time for you to say anything
Rune of Ending|m x3.8 ign.5 exec.15 need:none|It is quite a small one. It is a full stop
Carve the Battlefield|b empower:4:.4 atk_up:4:.45 fortress:1|He walked round it with a plough
Hammers the Sky Flat|s x2.7 a2 r8 lightning hit>wither8:mdef:3 many>next40|It had a crease in it
Names the Sword Again|b atk_up:5:.45 then>ward_fire:3,ward_cold:3,ward_lightning:3|It had been called something else, before. It likes this one
Stone That Says No|d a2 r8 silence1:2 then>strip,!slow:1|It is a very short inscription
f
Alphabet of Sparks|P matk%15 echo%20 cast3>!burn:2 fresh%8|She taught it to the fire
The Air Is Her Slate|P area%22 mpregen%3 cast4>nova45:arcane|And her sleeve is the duster
What Is Written Stays|P ailturns+1 ail%22 curse.3>wither3:mdef:6|Until she says
Word Nobody Dared|s x3.7 arcane sure silence.6:2 hit>wither10:pow:2|There is a reason that nobody dared. She had thought that there might be
Whole Sky, Both Sides|s x2.1 a4 r9 arcane burn.5:3 slow.5:2|She ran out of room at Tuesday
Sign Here|d r8 atk_down1:4:.4 def_down1:4:.4 mark1:4|You did it before you had read it
Rubs It Out|d r8 mdef_down1:3:.4 atk_down1:3:.3 then>purge|You had been looking so well, too
Writes It on the Rain|s x2 a4 r9 lightning wet>x1.4 hit>!wet:2|Every drop has one letter. It is quite a long word
Last Clean Page|b mindward:4 empower:4:.4 then>free,surecrit|She had been saving it
# ra_forge school:racial res:sp
m
Still Hot|m x1.4 fire burn.7:3 need:none hit>!def_down:1|He has only just taken it out
Quench|m x1.3 cold def_down.6:2 need:none|You were red. You were red, and now there is a crack in you
Work the Bellows|b atk_up:3:.3 regen:2 haste:1 then>ward_cold:3|In. Out. You can hear him in the next valley
Leather Apron|P def+3 resist:fire:50|It would stand up on its own. It has done
Heat in the Arm|P atk%8 dtype:fire:8|He has got one arm that is a good bit bigger than the other
Strikes While It Is|P momentum%5 blow3>next30|If he stops, it goes cold, and he has to begin again
Flatten|m x1.8 blunt def_down.7:3 need:none burn>x1.3|You had been a complicated shape
Slag|s x1.2 a1 r5 fire burn.7:3 slow.5:2 hit>!ground:fire:2|It does not look hot. It is a dull sort of grey
Anvil Song|m x.65 *4 blunt need:none kill>&atk_up:2|It is a good tune. You are the anvil
Hot Enough|m x2.6 fire ign.35 burn.8:3 need:none steel>x1.2|Do not look right at it
Overturn the Crucible|s x1.7 a2 fire burn.8:3 hit>!ground:fire:3|Mind your feet. Mind your knees
Tempered|b def_up:4:.4 atk_up:4:.35 mindward:4 cleanse|In the fire, in the water, in the fire. He says you get used to it
Stirs It With His Hand|P resist:fire:35 spelled>empower:1|He keeps a spoon for visitors
Beard Full of Sparks|P near.3>!burn:2|He has set fire to three chairs and a bishop
Working on Something|P every3>grow4:atk:4|He has not said what. It has a handle
f
Forge Came Too|b flameblade:3 def_up:2|It followed her out of the door
Handful of Coals|s x1.2 a1 r4 fire burn.6:3 many>!blind:1|She does not wear gloves for it
Hot Rivet|m x1.4 fire need:none burn.6:2 hit>wither4:def:3|In at the front, flat at the back
Never Let It Go Out|P regen%2 atk%5 matk%5|Her mother lit it, and her mother's mother
Mends as She Goes|P def+2 mdef+3 cover%7|She has done your shield. She did it while you were holding it
Sparks in Her Plaits|P dtype:fire:12 thorns%8|They have asked her not to come in the hay barn
Hammer in a Ring|m x1.4 self a1 blunt burn.6:3 need:none|One turn, with the fire going round after it
Patch and Rivet|a r4 shield1:4 def_up1:4:.35 then>~ward_fire:3|It will not match. It will outlast you
Stoke|p a2 atk_up:3:.3 ward_cold:3|She opened the little door, and everyone's eyebrows moved
Pour|s x1.8 l6 fire burn.8:3 slow.4:2 wet>x1.4|It goes wherever it likes. It likes you
Make You Into Something|m x2.6 blunt fire stun.3:1 need:none|A gate, possibly
Everyone Gets a Good One|p a3 atk_up:4:.35 flameblade:3|It is her own mark on it. It means "told you so"
Keeps the Tongs Hot|P crit>!burn:3|For handling. She does not say what
Bellows in Her Chest|P cast4>sp12|You can see it light up when she breathes in
Bangs on the Pipe|P mate.35>~def_up:1|It means duck, or supper
# rw_volcano school:racial res:sp
m
Mountain With a Temper|P thorns%25 dtype:fire:18 hp%12|There is a village on him. He does keep telling them
Rock for Skin|P def+7 immune:burn tenacity%30|It cracks when he smiles, and you can see in
Has Been Rumbling|P momentum%8 laststand%30|They felt it in the capital. It was only his stomach
Erupt|s x2.5 self a3 fire burn1:3 hp.06|It was a lovely morning, right up to then
Red River|s x2.4 l10 fire burn.9:3 slow.6:2 hit>push2|It has never once gone round
Fist of the Deep Fire|m x3.7 fire def_down.7:3 burn1:4 need:none|There is a dent in the shape of you. It is glowing
Spits on the Floor|g r5 a2 ground:fire:4 then>!def_down:2|It went through the floor, and the one below
Cools, With You In|s x2.6 r6 fire root1:1 burn>x1.35 hit>!frozen.3:1|You can still make out the expression
Shrugs|m x2.2 a2 self need:none fire push2 crowd>x1.3|There was a village on that shoulder. It has moved
f
Heart of Fire|P regen%3 atk%10 matk%10 hurt.25>!burn:2|You may warm your hands at it. Stand a little further back
Ash in Her Hair|P thorns%18 ail%12 step>!blind:1|It snows wherever she has been, and it is not snow
What Burned Will Grow|P heal%14 healed%16 hp%8|Nothing likes a hillside so well as grapes do, afterwards
Curtain of Fire|s x2.2 a3 r7 fire burn.9:3 blind.5:2 then>ground:smoke:3|She drew it all the way across
Glass Where You Stood|s x3.7 fire ign.4 low.4:1.3|Green, with a bubble in it
Warm Ground|p a5 regen:5:.08 atk_up:4:.35 ward_cold:5|They took off their coats, and then they took off yours
Ash for Three Days|d a4 r9 blind.7:2 slow.6:2 then>&ward_fire:3|They lit the lamps at noon
Walks Into the Sea|s x2.5 a3 self fire wet>x1.5 many>shield:3|There is an island there now. It is hers
Loves You to Cinders|m x2.9 need:none fire burn1:3:9 hit>leech8|It was only a hug
# ra_hobgoblin school:racial res:sp
m
Bigger|m x1.5 push1 need:none lone>x1.2|He had to duck to come in. He was not used to it, and he has hurt his head
Do as I Do|p a2 atk_up:2 def_up:2 then>&sp5|Not that. Do not do that. That was a sneeze
Fat Lip|m x1.4 blunt atk_down.6:2 need:none live>!taunt:1|He has always wanted to find out what it felt like from this end
Growing Lad|P hp%9 str+2 foefall>grow2:atk:8|Two breakfasts. One of them was yours
Drilled, a Bit|P acc+6 def+2 pack%4|Left. Left. Other left
Shoves Back|P counter%14 tenacity%18 near.25>push1|It used to be all shoving and no back
Charge, I Said|m x1.7 c5 need:none kill>&next20|He was the only one who had been listening
Shield-Wall of One|b fortress:1 def_up:3:.3 taunt:1 then>ward_pierce:2|He is being very wide
Stamp|m x1.2 self a1 blunt slow.5:2 need:none many>atk_up:1|There are a lot of toes down there. He used to have to live among them
Captain's Club|m x2.6 blunt stun.35:1 need:none hit>!atk_down:2|There is a ribbon on it, so that everybody knows
Now They Listen|p a3 atk_up:4:.3 mindward:3 haste:1 then>&acc_up:3|He did the voice
Bit of a Giant|b atk_up:4:.4 def_up:4:.3 regen:3 big>shield:3|For a goblin. Do not say "for a goblin"
Found a Helmet|P start>def_up:3 hp%5|There was somebody in it. That is sorted now
Carries Two of You|P moved3>&sp4 str+1|He has forgotten why he picked up the second one
Second Dinner|P kill>hp6 regen%1|There was a first dinner. That was hours ago
f
By the Numbers|m x1.2 *2 need:none pack>x1.2 hit>&next10|One. Two. There is not a three. There has never been any need for one
This Line, Here|p a2 guard:1 def_up:3|She drew it with her heel
Eyes Front|d r5 mark.9:3 def_down.5:2 then>&next20|Not you. Them. Their eyes, on your front
Up Before the Sun|P first+1 acc+5|It has started to feel guilty
Kit Inspection|P def+2 thrift%8 start>&ward_slash:2|She found a frog in there, and she let it off with a warning
Sergeant's Voice|P inspire%6 pres%8 matelow>~mindward:3|You can hear it in your teeth
Step, Thrust, Step|m x1.7 ign.25 need:none pack>x1.25|She had done it four hundred times by breakfast
Close Up Ranks|p a2 shield:3 def_up:3 then>&ward_slash:2 then>&next15|There was a gap. She looked at it, and then there was not
Again, From the Top|a r4 haste1:1 atk_up1:3:.3 then>~next20|They hate her. They would follow her off a roof
Advance|m x2.2 c6 push1 stun.25:1 need:none hit>&next15|There is nothing in the drill about stopping
Whole Hundred, One Boot|p a4 atk_up:4:.35 acc_up:4 mindward:4 then>&ward_slash:3|They heard it in the town, and they shut the gates, and there were nine of them
Parade Rest|b fortress:1 def_up:4:.4 regen:3|It is a rest. You would not know it to look at
Whistle Round Her Neck|P every3>&acc_up:2|One is stop. Two is go. Three is oh dear
Darns Their Socks|P still>&sp4|An army marches on them, she says
Makes You Do It Again|P matelow>~next40|Better, this time
# rw_goblin_king school:racial res:sp
m
King of All of Them|P inspire%14 pack%9 foefall>&next15|He counted. He got as far as "a lot", which is as far as it goes
Biggest Chair|P hp%16 def+5 str+3|It is made out of other chairs
Kept the Crown On|P tenacity%35 atk%12 laststand%25|It is a bucket. Do not tell him. He knows. Do not tell him
All the Goblins|u sum:goblin:4:7 then>!fear:1|They were under there the whole time
Royal Thump|m x3.7 blunt stun.45:1 push2 need:none kill>coin15|By appointment
Tribe Goes to War|p a6 atk_up:4:.45 haste:2 fortress:1 then>&ward_pierce:3|You will have heard that they run away
Sits on the Prisoner|m x2.4 need:none blunt stun.6:1 kill>coin15|He was meant to be answering questions
Throws Them Over the Wall|r x1.1 *3 a1 blunt kill>sum:goblin:4|They had asked to go. They always ask to go
Crown Over One Ear|b atk_up:4:.4 shield:3 then>&rage:2|It is somebody else's. You can tell from the size
f
Queen of the Hundred Holes|P inspire%12 pack%7 moved3>&shield:1|You have found one of them
Runs a Tight Tribe|P def+5 acc+10 thrift%15|They have a latrine rota. Kingdoms have fallen for want of one
Has Read a Book|P opener%18 first+1 cast3>!mark:2|It was about sieges. She has some notes on it
Goblin Guard|u sum:goblin:3:8 @shield:3|They have been practising. Look, that one has got his helmet on the right way round
Ordered Volley|m x.6 *6 r8 need:none bleed.4:3 hit>!mark:2|She lowered her hand, and the hedge stood up
Checkmate, Is It|d everyone r9 def_down.7:3 slow.6:2 mark.6:3|She has not got the horse one. She has put a mushroom
Signs It in Blue|p a5 def_up:4:.35 acc_up:4 then>&cool1|It is not a request. It has a seal on it, and a paw mark
Under the Floor Since Tuesday|u sum:goblin:3:6 then>!bleed:2,hidden:1|They had been quite good about the noise
Reads You the Charges|d r8 mark1:4 silence.7:2 then>&next30|There are eleven, and you did nine of them
# ra_cutthroat school:racial res:sp
m
Knife First|m x1.5 need:none full>x1.25 hit>!bleed:2|Then he said hello
In the Knee|m x1.2 slow1:2 bleed.6:3 need:none hit>!atk_down:1|He can reach that
Up Your Back|m x1.4 behind need:none poison.4:3|He climbed it. He was up there for a while
Low and Nasty|P opener%12 atk%5 start>!poison:2|It is a short way up to anything you would miss
Three More in the Boot|P fresh%8 miss>dmg35:pierce|There is a spoon in the other one. He is still working on the spoon
Slippery Little|P eva+6 trait:slippery crowd>slip3|You had him by the ear a moment ago
Snick, Snick, Snick|m x.6 *4 bleed.4:3 need:none bleed>x1.2 crit>stretch1|He does the noise as well
Cut the Belt|m x1.4 def_down.7:2 slow.5:2 need:none|You need one hand for the sword and one for the trousers
Sand in the Stew|d a1 r4 poison.7:4 blind.4:1 then>!silence:1|They got into the camp last night. They did not take anything
Ear to Ear|m x2.7 crit25 low.4:1.4 need:none hid>x1.3|It only looks as if you are smiling
Off With Your Purse|m x1.9 behind steal.4 @haste:1 need:none|And your buttons
Bag of Knives|m x.5 *6 r4 need:none hit>!poison:2|He tipped it out over you
Coughs, on Purpose|P near.3>!poison:1,!blind:1|He has been saving that one
Counts Your Buttons|P crit>coin3|There are two fewer than there were
Runs Into Your Legs|P moved4>!slow:1|You looked over his head for him. Common mistake
f
Arrow First|m x1.3 r7 need:none poison.5:3 hid>x1.25|It was a hello. She is a better speller than him
Then the Knife|m x1.5 c5 crit20 need:none poison>x1.4|She was right behind it
Behind the Barrel|b hidden:1 eva_up:2 then>slip2|There were three barrels. There were three barrels before, were there not
Good Eye, Bad Heart|P acc+7 opener%14|The other one is glass. She won it
Bramble-Legs|P eva+5 move+1 step>!root:1|You will not catch her in there. You will not get your cloak back either
Dips the Tips|P dot%22 ail%7 crit>stretch1|In what? In that. It used to be a badger
Two in the Air|m x.8 *2 r7 poison.4:3 need:none poison>!slow:2|One of them was so that you would duck
Trip Line|d r6 a1 slow.7:2 root.4:1 then>!bleed:2|She lay there giggling for an hour before you even got there
Pop Up|b blink5 crit20 haste:1|There. There. There. She is out of breath. There
From the Bush|m x2.5 r7 crit20 need:none hid>x1.25|She did ask the bush first
Shoot, Laugh, Run|m x2 r6 blind.4:1 @haste:2 @eva_up:2:25 need:none|It is the middle bit that hurts
Every Bush, Actually|m x1.2 a2 r7 poison.6:3 need:none many>hidden:1|She has got cousins
Bites the Coin|P kill>coin2,next20|It was real. The last one was not
Down the Rabbit Hole|P low>slip5,hidden:1|She fits. You do not
Licks the Arrow|P hit.35>!poison:2 acc+3|Do not do this at home, unless you are green
# rw_redcap school:racial res:sp
m
Keep the Cap Wet|P killheal%18 atk%12 drain%5|It was white, when his granny made it
Iron Boots|P def+4 move+1 tenacity%25|You can hear them coming. He has found that you do not run any better for it
Teeth Like Awls|P crit+10 critdmg+35 crit>hp4|He has got two rows of them, and he is waiting on a third
Fresh Coat|m x3.6 bleed1:3:10 steal.4 need:none kill>atk_up:3|Hold still. It drips
Old Tower Welcome|m x1.9 behind *2 crit15 need:none hid>x1.25 kill>rage:2|Somebody told you that it was empty. They were not lying. They were not very well
Red From Top to Toe|b atk_up:4:.5 haste:3 regen:4:.08 then>hp10|There is not any white left on it at all
Boots First|m x2.8 need:none c8 blunt hit>!bleed:3 kill>hidden:1|He had been up on the lintel. The boots weigh more than he does
Wrings It Out|b regen:4:.08 rage:4 then>hp15|You would not want to see the bucket
Teeth in the Ankle|m x2.2 need:none root1:1 bleed1:3 hit>leech6|You can walk. He is coming with you
f
Little Red Lady|P opener%24 crit+6 kill>haste:2|She has got a basket. Do not look in the basket
Counts the Travellers|P killheal%18 crit+7 run%4|One, two, three. She does not have to go on past three
Ruins Are Hers|P thorns%16 regen%2 alone>def_up:1|There was a battle here, and she came for that, and she has stayed on for you
Pull the Cap Down|b hidden:2 crit30 atk_up:3:.3 then>next30|It goes right over her eyes. She does not need them for it
Red Rain|m x.5 *8 r6 bleed.5:3 need:none bleed>x1.15 kill>leap40|There is not a cloud in the sky
Grandmother's Scissors|m x3.6 crit25 exec.2 need:none half>x1.3|Snip
Skips Rope With It|m x1.3 *3 need:none slash hit>!slow:2 bleed>x1.2|It is longer than you would have thought
Rings Your Doorbell|d a1 r8 fear.7:2 mark1:3 then>hidden:1|There is nobody there. There is a small red footprint
Sews the Cap a Friend|u sum:mirror_self:1:5 then>next35 then>&atk_up:2|It has her smile. They stitched that last
# ra_hexer school:racial res:sp
m
Bone Rattle|s x1.2 negative atk_down.6:2 hit>!mdef_down:1|There is something in it. It wants to come out
Bad Word|d r6 silence.55:2 def_down.6:2 then>!atk_down:2|His mother washed his mouth out for that one, and the soap died
Spit in the Eye|s x.9 acid blind.7:2 def_down.4:2|It is mostly newt
Pockets Full of Bits|P ail%10 thrift%8|A toe. A feather. A different toe
Mean Streak|P matk%8 dot%15|It goes all the way to the middle
Hex-Marked|P mdef+4 thorns%12 cursed.4>pass|He did it with a burnt stick, and he has spelled it wrong, and it is worse like that
Warts|d r6 a1 poison.7:4 def_down.5:2|You had been so nice-looking
Pins in the Dolly|s x1.7 negative sure stun.25:1 ill>x1.25|It has got your hair on. You did wonder where that had gone
Bad Tummy|d r6 poison1:4 atk_down.7:3 slow.5:2|It says so on the bone. It has got a little drawing
Curse on Your Cow|s x1.8 a2 negative fester.6:3|And your cousin, and your cousin's cow
Big Bone Rattle|s x2.4 negative fear.6:2 fear>x1.35 many>!silence:1|It is a leg. It is the leg of a really very large
Nasty Pot|s x1.2 r6 a2 poison poison1:4 blind.5:2 kill>spread|Do not breathe in. Do not breathe out, either, it is too late for that
Shakes the Bag|P every3>!slow:1 ail%5|It is not dice
Crow on the Head|P foefall>mp5,hp2|It tells him who is next. It is usually right
Pulls Your Hair|P near>!mdef_down:2|Just the one. He has a jar for it
f
Very Old Word|s x1.3 negative mdef_down.5:2 mage>x1.25|She does not know what it means. The stones do
Granny's Spit|h x1.2 r4 cleanse then>~mdef_up:2|Rub it in. Do not make that face
Evil Little Tune|d a1 r6 slow.6:2 atk_down.5:2 then>!silence.4:1|It is on a bit of pipe, and it only has the two notes, and they are both wrong
Knows Whose Bones|P mpregen%2 natk%7 grave%6|She asks them things. They were kings, some of them. They are ever so helpful
Smoke in the Hair|P mdef+3 spelled>hidden:1 night%6|She has been sitting over that pot since she was four
Eye of This, Toe of That|P ail%8 heal%8 dot%12|She does not measure. She sniffs
Ask the Skull|d r8 reveal mark.9:3 mdef_down.7:3|It says the left one. It says you are frightened of ducks
Moss and Muttering|h x1.2 a2 r5 regen1:3 then>&ward_negative:2|It has grown over, look. It will drop off when it is ready
Turn Your Shadow Round|d r6 charm.45:1 blind.5:2 then>!mark:3|It is in front of you now, and it does not like you
Older Than Goblins|s x2.5 negative ign.3 silence.4:2 ill>x1.3|She only said the first half of it
Stir the Pot|s x1.7 a2 poison poison.7:4 slow.4:2|Widdershins. There is something with elbows in it
Grandmothers Are Watching|p a3 mindward:4 regen:4 mdef_up:4|There is a row of them, over there, behind the fire. They have all got their arms folded
Knots Three Times|P curse.4>dmg25:negative|One to catch it, one to hold it, and one to be nasty
Warm Pot, Cold Night|P mended>&mp4 night%5|Do not ask what is in it. It is Wednesday, so it is Tuesday's
Teeth on a String|P critted>!silence:2|They chatter when somebody is about to be rude
# rw_witch_doctor school:racial res:sp
m
Big Mask|P pres%22 matk%14 mdef+5|There is a smaller one underneath, and you will not like it any better
Doll for Everyone|P ail%26 ailturns+1 curse.25>leech3|They are on a shelf, in order. He has just finished yours
Takes the Bad Out|P heal%16 dot%25|He puts it in somebody else. It has got to go somewhere
Stick It In|s x3.6 negative sure def_down.8:3 ill>dmg60:negative|He looked you in the eye, and he looked at the dolly, and he picked the long one
Dance for the Rain|s x2.1 a4 r9 poison poison.8:4 slow.6:2 poison>x1.3|It came. It was not rain
Up Again, Uncle|h r5 revive.6 @regen:3 then>~ward_negative:3|Uncle did not especially want to
Wears Your Face|d a2 r7 fear.7:2 atk_down.6:2 then>copy then>!silence:1|He has done the ears wrong
Rattles the Whole Bag|s x.7 *5 r8 negative ill>x1.25 hit>!slow:1|There is a knee in there somewhere
Boils the River|g r8 a3 ground:unholy:3 then>!poison:3,!wet:3|It had fish in it. It has soup in it
f
Mother of Hexes|P matk%13 dot%35 echo%12|She has got their christening mugs
Speaks With the Pot|P mpregen%4 heal%14 ail%14|It is mostly gossip
Feathers and Teeth|P mdef+7 thorns%16 regen%2|She rattles when she sits down, and everybody else stops talking
What Did I Tell You|d everyone r9 atk_down.8:3 mdef_down.8:3 fester.6:3|She did tell you. You were eating
Swallow This|h x2.4 r5 cleanall atk_up1:4:.4 then>~regen:3|All of it. There is a bit at the bottom
Old, Old, Old|s x3.5 negative low.5:1.35 slow1:2|There was a word before there was anybody to say it. It has been so lonely
Tells the Pot Your Name|d r9 poison1:4:9 mark1:4 then>stretch2|It is boiling now. You had better sit down
Good Bones, Bad Bones|b empower:4:.4 regen:3 then>sum:skeleton:4|She threw them, and they landed standing up
Hundred Hags' Laugh|s x2.2 a3 self sonic fear.5:2 fear>x1.35|There is only the one of her. You did count
# ra_alpha school:racial res:sp
m
Pack Is Behind Him|p a3 atk_up:3:.25 acc_up:2 then>&soon10|You had only seen the one
Hackles|d a2 self atk_down.7:2 fear.35:1 many>atk_up:2|He has gone up two sizes, and none of it is fluff
Alpha Eats First|m x1.5 bleed.7:3 need:none kill>&hp4|It is his by right
Front of the Wedge|P atk%7 inspire%4 hit.3>&next15|The snow is deepest there
Scarred Muzzle|P hp%7 def+2 thorns%8|They have each of them tried him, once
Takes the Watch|P trait:zoc tenacity%22 step>!atk_down:1|Nobody has ever seen him sleep. There is a spot where the grass is flat
Knock You Down|m x1.6 c5 stun.3:1 push1 need:none kill>stride3|Four hundredweight, and it had a run up
Two Packs, One Hill|m x1.8 def_down.6:2 need:none pack>x1.25 hit>&acc_up:2|That is what this is about. It has nothing to do with you
Call Them In|u sum:dire_wolf:2:6 then>&haste:1|One long, two short
Law of the Pack|m x2.6 low.4:1.35 need:none pack>x1.3|It is not written down. It has got only the one line in it
None Turn Back|p a4 atk_up:4:.35 mindward:4 regen:3 me>&hp10|There was one who did, once. They do not howl his name
King-Killer|m x1.1 *3 bleed.6:3 crit15 need:none|He had a father. That is how it is done
Looks Until You Look Away|P start>!fear.4:1 pres%5|You did
Eats Last, in a Bad Winter|P matelow>~hp10,~sp10|He says he is not hungry. They let him say it
Takes the Scar for You|P mate.35>next30|He has room for one more
f
All Around You|d a1 r6 mark.7:3 def_down.7:2 many>&acc_up:2|Count the eyes, and halve it, and you will still be wrong
She Is in Front|m x1.4 c5 need:none hit>&haste:1|She let you see her. That was so that you would look that way
Nip and Turn|m x.8 *2 slow.5:2 @haste:1 need:none|She has not even got you in her mouth yet
Many Mouths|P pack%8 exploit%6|One dinner
Knows Them by Their Feet|P inspire%5 acc+5|You are favouring the left
Nobody Eats Alone|P cover%8 killheal%8 healed%8|The oldest go first, and then the small ones, and then her
Drive Them to the River|m x1.4 a1 push2 slow.5:2 need:none|They had been at it since the afternoon. You thought that it was your idea to come this way
Sisters|u sum:dire_wolf:2:6 @haste:1|There is one who limps. She is the one to watch
Lick It Better|h x1.5 r2 cleanse regen1:3 night>~hp10|It is rough. It works. You will smell of it for a week
Now|p a4 haste:2 acc_up:3 atk_up:3 then>&sp8|It was not a loud sort of a noise at all
Pull Down the Elk|m x2.5 root.6:1 bleed.7:3 need:none|It had antlers out to here
Circle Closes|m x1.5 self a2 bleed.6:3 fear.3:1 need:none|It had been getting smaller for quite some time
Shoulder to Hers|P pack%3 bless>&next15|You do not have to say anything
Runs the Long Way Round|P moved4>&ward_slash:1|They heard her on the left. She was on the right
Calls the Roll|P every4>&purge|There is a howl for each of them. Nobody misses theirs
# rw_wolf_king school:racial res:sp
m
The Winter's Own|P atk%14 hp%12 immune:fear|When the snow comes down off the hill, it is walking behind him
Every Pack Is His|P inspire%14 pack%10 call>&atk_up:2|They lay down in a ring. There were eleven packs of them, and they had never liked one another
Throat of the World|P critdmg+30 exploit%14 hit.3>!silence:1|He has had his eye on it
Eat the Sun|m x3.7 bleed1:3:10 blind.5:2 need:none|There is a story. In the story he gets it
Great Hunt, White Hill|u sum:dire_wolf:4:7 then>&rage:2|You could not see the hill for backs
Howl That Ended the War|d everyone r9 fear.6:2 atk_down.8:3 then>&atk_up:2|Both of the armies went home. They did not say why
Winter Comes In With Him|s x2.4 a3 self cold slow.7:2 many>&haste:1|He had left the door open
Pulls Down the Bear|m x3 need:none pack>x1.4 hit>!bleed:3 big>x1.2|He had the throat. The rest of them had the rest
Grey Muzzle, Grey Morning|p a5 mindward:4 guarded:1 then>&next30|He has led them home from worse than this
f
Queen of the Long Winter|P atk%12 regen%2 tenacity%30|She does not feel it. You will, from about here down
Mother to All of It|P cover%16 inspire%10 healed%14|She suckled two boys, once, and one of them built a city. She does not talk about the other one
The Ring Has No Gap|P trait:zoc pack%10 step>!fear:1|There was one, just there. You were meant to try it
The Whole Ring Leaps|m x.55 *7 bleed.5:3 need:none bleed>x1.2 hit>&sp3|There was some growling over who got which bit
Snow and Teeth|s x2.1 a3 r7 cold slow.7:2 bleed.6:3|It is white, and then it is not
Go On Ahead|p a5 haste:3 atk_up:4:.4 regen:3 then>&hidden:1|I will be behind you, she said. Nobody has ever run so well
Teeth of the Avalanche|m x2.6 need:none c9 cold push2 kill>&atk_up:3|You heard the snow. It was not the snow
Sings Them Up the Hill|p a6 haste:2 rage:3 then>&sp15|There were eight of her. The hill says there were eighty
Drives the Herd|d a3 r9 fear.6:2 slow.7:2 then>push3|Toward the others. That is what the others are for
# ra_moon_hunter school:racial res:sp
m
Has Your Scent|d r8 mark1:4 def_down.6:3 then>haste:2|You washed. He thought that was sweet
Runs It Down|m x1.4 c7 need:none hit>!mark:2|There is no hurry in it. There is no stopping in it, either
Behind the Knee|m x1.3 slow.8:2 bleed.5:3 need:none slow>x1.25|You will not be needing that one
One Track Mind|P exploit%12 acc+6 miss>sp10,next20|There are forty footprints there. He is only interested in the one
Runs All Night|P mpregen%2 move+1 fort+3|You stopped to sleep. That is generally how it goes
Fresh Blood|P atk%5 kill>atk_up:2|Two miles off. It has turned east. It has had onions
From Out of the Moon|m x1.8 c6 crit20 need:none night>x1.3 hit>!slow:1|For a moment there was a shape across it
Shake It Dead|m x.7 *3 def_down.4:2 need:none kill>rage:1|It is much the same as he does with your slippers
Night Eyes Open|b acc_up:4:18 crit20 atk_up:3 night>surecrit|They are yellow, and there are two of them, and they are nearer than you had thought
End of the Trail|m x2.7 low.5:1.3 need:none slow>x1.25|It goes up to the wall. It does not go over the wall
Never Lost One Yet|m x2 sure bleed1:3 slow.6:2 need:none mark>x1.4|You changed your boots. You swam the river. You have got a new name
Moon Is Up|b atk_up:4:.45 haste:2 regen:3 night>ready|It pulls the sea about. You had better believe it can pull him
Nose to the Ground|P foefall>!mark:3|He knows how many are left. He knows which one is limping
Sleeps by Day|P night%8 hp%3|Do not wake him. Do not be there when he wakes
Never Barks|P opener%12 crit>next20|You were listening for it
f
Yesterday|m x1.4 back.4 crit15 need:none night>x1.25|She has been here since then. She had a nap in your hayloft
Downwind|b hidden:2 acc_up:2 night>surecrit then>stride2|Everything smells of you. Nothing smells of her
Little Bite|m x1.1 poison.5:3 bleed.6:3 need:none bleed>!slow:1|She can wait now
Already Behind You|P opener%16 night%8 kill>hidden:1|You had stopped to look at the footprints. They were yours. There were some more inside of them
Silver Pelt|P mdef+3 far.3>hidden:1|It is only the moonlight. She takes it off when she comes in
Patient as the Tide|P fresh%10 still>next25|In, and out, and in, a little further up the beach
Between One Breath and the Next|m x1.6 behind silence.5:2 need:none hid>x1.35|You did not get the next one
Play With It a Bit|m x.7 *3 slow.5:2 atk_down.5:2 need:none|She let you up twice
Leave Her a Trail|d r7 bleed1:4 mark1:3|You need not look down. She does not need to, either
New Moon|b hidden:2 crit30 night>haste:2|You cannot see it, and it is still up there
Taste of Silver|m x2.6 steal.3 crit15 need:none|You had bought it specially. She got used to it when she was nine
Whole Night to Do It In|m x1.8 behind bleed1:4 @hidden:1 need:none|It is only just gone ten
Paw on the Latch|P first+1 night%5 step>next25|You had been told to put the bar across
Whiter Than the Snow|P still>hidden:1 mdef+4|You are looking straight at her
Shakes Off the Rain|P cursed.4>cleanse|All over the rug, too
# rw_nightfang school:racial res:sp
m
Fang of the Dark Moon|P critdmg+40 night%12|There is one night in the month when even the wolves stay in
Smells the Fear Before It|P exploit%22 first+1 acc+10 foefall>!fear:1|You have not had it yet. It will be along
Never Been Outrun|P run%8 move+1 finisher%22|There was a horse, once. It was a very good horse
Bite Through the Night|m x3.8 crit25 bleed1:3:10 need:none bleed>x1.3|There is a piece out of it. You can see the stars through the hole
Hunted to the Edge|m x2.4 c10 low.5:1.5 need:none night>x1.3|There is a cliff, and there is him, and you have been thinking about the cliff
Black Moon Rising|b atk_up:4:.5 crit30 haste:3 hidden:1|There is a hole in the sky, and it is looking at you
Eyes in the Tree Line|d a3 r9 mark1:4 fear.6:2 night>!silence:1|Two. Then two more. Then you lost count
Takes the Lantern Man|m x3 need:none c9 crit20 lone>x1.4 kill>hidden:2|It was the only light they had
Drinks the Moon Down|b regen:4:.08 haste:3 night>next60|It was full. Now he is
f
The Last Thing You Hear|P opener%28 ail%10 crit>!silence:1|There is not any sound. That is what you hear
Moon Follows Her|P mdef+6 regen%2 night%9|It ought to have set by now
Gone Before the Dogs Bark|P fresh%16 trait:slippery hurt.3>slip4|They do not bark. They have got under the bed
Soft as Snow, and Then|m x3.6 behind crit30 need:none night>x1.3 hit>!slow:2|There was no "and then"
Silver Mile|m x1.5 *3 crit15 need:none kill>again|She came across the whole of the frozen lake, and there was not a mark on it
Dream You Were Running|d r8 sleep.65:2 fear.7:2 def_down1:3|Your legs were so heavy
White on White|b hidden:2 ward_cold:5 then>surecrit,stride3|Somewhere on that field there is a wolf
Follows You Home|m x2.7 need:none sure slow1:2 mark>x1.35|She let you get the key out
One Red Footprint|d r9 mark1:5 atk_down.8:3 then>haste:2|It is yours. She put it there to be fair
# ra_wolf_priest school:racial res:sp
m
Howl for the Wounded|h x1.1 a2 r5 then>&ward_cold:2|They got up. You could not not get up
Old Rite|b regen:3 empower:3 def_up:2|Bark, bone, salt, and a good long scratch
Bless the Teeth|a r4 atk_up1:4:.35|He had a quick look at them while he was in there
Tends the Pack|P heal%12 healed%5 mend>&sp3|A cold nose, at three in the morning, to see if you are still breathing
Bones of the Fathers|P mdef+4 wis+2 low>sum:dire_wolf:3|They are all buried under the same tree. He forgets where he has put them, now and then
Thick Coat, Warm Hands|P hp%7 resist:cold:35|There are generally two or three children asleep in it
Moon's Bite|s x1.5 cold vs:undead:1.4 def_down.4:2 night>x1.2|It has not got any teeth. He has lent it some
Ring Round the Fire|p a3 regen:3 mindward:3 then>&ward_fire:2|You sit there. You sit there. You, stop chewing that
Send the Sickness Off|h x1.3 r5 cleanall then>~haste:1|He barked at it
Voice of All the Fathers|s x1.8 self a2 sonic fear.5:2|There are nine hundred of them, and they all come in on the chorus
Not Tonight|h r4 revive.45 then>~shield:4 night>~rage:3|He had got hold of you by the scruff
Blood Remembers|p a4 atk_up:4:.3 regen:4 haste:1 me>&hp8|You have never been to that valley. You know the way home from it
Bone in His Mane|P tenacity%12 matefall>&hp8|It was his teacher's. It still tells him off
Smoke From the Low Fire|P every3>&regen:1|Sit down. No, on that side
Bites the Fever|P mend.5>~purge|He spat it out in the snow, and it hissed
f
Sing to the Moon|s x1.3 holy slow.4:2|It knows this one
The Moon Answers|h x1.2 r6 regen1:2 night>~hp8|It came down and stood in the doorway
Silver Lullaby|d r6 a1 sleep.4:2 night>!mark:2|The big one went first. He had his thumb in
High Clear Note|P heal%10 cha+2|The glasses do not break. They hum it for a bit
Moonwashed|P mdef+4 mpregen%2 night%6|She leaves it out on the sill in a bowl
Keeps the Calendar|P skill%8 heal%5|Twenty-eight knots in the string, and she can do it behind her back
Pale Lance|s x1.7 holy vs:undead:1.5|It came through the hole in the roof, and it brought the hole with it
Tide Goes Out|d a1 r6 atk_down.7:3 slow.5:2 night>!silence:1|All the strength went out of your arms, a long way out, and there were shells
Turn Your Face to It|p a2 mdef_up:4 empower:3 shield:2 then>&ward_negative:2|Everyone looks well by it. It is a kind light
Full, and Low, and Yellow|h x1.4 a3 r7 cleanse night>&hp10|You could have reached up and got it
Moonfall|s x1.9 a2 holy blind.5:2 night>!mdef_down:3|She hit the top note
Song Goes On Without Her|p a4 regen:5 empower:4 mindward:4|She had stopped for breath, and it was still going, a long way up
Knows What the Tide Knows|P every4>&mindward:2 mp%4|It is eleven miles to the sea, and she can feel it turn
Lick, and Stop Crying|P mend>~shield:1|There. All gone
Hum, With Her Eyes Shut|P foecast>&mdef_up:1|They all lie down, one after another
# rw_lunar_avatar school:racial res:sp
m
Moon Walks|P heal%15 atk%8 pres%14|There is a gap in the sky, and there is a wolf in the road
Fathers Walk Too|P inspire%11 cover%12|You could see the fence through them
Death Is a Short Night|P undying healed%16|He has been told that it is quite warm, once you are in
Bring Down the Moon|s x2.2 a3 r9 holy stun.35:1 slow.5:2|He had it by the ear
Great Rite|h x2 a4 r7 cleanall atk_up:3 then>&ward_fire:3|He sang for all of you. He did not leave a verse out
Jaws of Silver|m x3.6 holy vs:undead:1.5 need:none bleed.6:3|It was open the whole way across the sky, and it shut
Paw Print on the Moon|s x2.7 a2 r9 holy night>x1.35 hit>!mark:3|Look for it. It is just left of the middle
Carries Them in His Mouth|h r6 revive.5 then>~haste:2,~guarded:1|By the scruff, very gently, back from the edge
Old Names, Sung|p a5 empower:3 regen:4 grave>&atk_up:4|The dead ones answer in their turn
f
She Is the Moon|P matk%14 heal%14 mpregen%3 mend>&mp3|She was only borrowing the other one
Every Tide|P ail%18 mdef+7 echo%14|It goes in, and it goes out, and so do you
Never the Same Face|P fresh%20 every3>copy|There are eight. You have met five of them
Lunacy|d everyone r9 charm.35:1 atk_down.7:3 blind.5:2|They let go of their swords, and they went to look at it in the pond
White Road Over the Water|p a5 haste:2 regen:5 mindward:5 shield:3|You can walk on it. Do not stop to think
Eclipse of Silver|s x3.6 holy mdef_down.7:3 silence.5:2|She turned her face away, and there was only a ring of light
Drinks From Her Hands|h x1.9 r7 cleanall night>~empower:3|It was water when she dipped them in
Tide Up the Stairs|s x2.1 a4 r9 cold push2 night>x1.3 hit>!wet:3|It came in under the door, all silver
Shadow Side|b hidden:2 mdef_up:4:.5 then>&hidden:1|Nobody has ever seen it. That is the point of it
# ra_wyrmling school:racial res:sp
m
For a Little While|b atk_up:3:.35 def_up:3:.25 regen:2 then>hp5|He got it from his mother's side
Proper Breath|s x1.3 cone3 fire burn.6:3 many>!ground:fire:2|He has been told to aim it away from the curtains
Both Wings, Hard|m x1.3 self a1 blunt push2 need:none many>def_up:2|Two of them. They come out through the shirt
Thicker Scales|P def+4 resist:fire:35 hurt.2>!burn:1|You could tile a roof with him
Dragon's Appetite|P hp%8 killheal%8|He had an ox. He would not mind another ox
Big for His Boots|P atk%8 fort+3 outnum>atk_up:1|He has gone through four pair this month
Tail, Then Teeth|m x.95 *2 def_down.5:2 need:none full>x1.2|You had been watching the wrong end
Drop On It|m x1.8 c7 blunt stun.3:1 need:none crowd>x1.25|He is still learning how to land. He has found that you help
Gilded Hide|b def_up:4:.45 mdef_up:4 taunt:1|It comes of sleeping on coins
Out It Comes|s x2 cone4 fire burn.8:3 burn>x1.25 many>def_up:2|He had been holding on to it since the bridge
Dragon, Then|b atk_up:4:.45 def_up:4:.35 haste:1 empower:4:.3|He was a lad with a spear, and then he was a good deal of dragon with a spear in its foot
Down the Red Lane|m x2.6 fire steal.3 need:none|He bit off more than he could chew. He chewed it
Counts His Pennies|P kill>coin3|He sleeps on them. There are not enough yet to be comfortable
Hiccups Smoke|P hurt.3>!blind:1|It is worse when he is cross
Growls in His Sleep|P immune:sleep start>rage:2|He says he does not
f
Dragon Is Her|b atk_up:3 empower:3:.3 then>ward_fire:3|She looked in the glass, and it was the glass that stepped back
Little Hot Breath|s x1.2 r5 fire burn.6:3 hit>!def_down:1|She can light a candle with it from here. She can do the candlestick, too
On the Wing|m x1.4 c7 need:none hit>stride2|Her feet had not touched the ground since the gate
Bright Scales|P mdef+4 spelled>next20 start>&ward_fire:2|They are green, or else they are gold. It depends how you ask
Born to the Air|P move+1 immune:root moved4>next20|Stairs are for people who have not thought about it
Ember-Throated|P matk%7 dtype:fire:8 cast3>!burn:2|She should not whistle. The birds come down cooked
Rake as She Passes|m x1.3 l5 slash bleed.6:3 need:none run>x1.25|She did it with her feet. She was looking at something else
Smoke Ring|d a1 r5 blind.6:2 slow.4:2 then>haste:1|It is a very good one. It went over your head and it sat there
Shine|p a2 mdef_up:3 atk_up:3:.25 ward_fire:3|Stand in it. It is quite all right. It is only a bit like standing in an oven
Down Out of the Sun|m x2.4 c8 fire crit15 need:none|You put your hand up to your eyes. She had been counting on that
Sky Breath|s x1.8 a2 r7 fire burn.8:3 many>!ground:fire:2 hit>!def_down:1|She was a dot. There was a dot, and it was getting louder
Let the Dragon Drive|b haste:2 atk_up:4:.35 empower:4:.35 crit15|She sat back, and she shut her eyes, and it knew the way
Takes Up the Whole Bed|P every4>regen:2 hp%4|There are two cats and a lieutenant asleep on her tail
Tail Round Her Ankles|P crowd>nova30:slash|She had been holding it still so nicely
Something in Her Teeth|P crit>hp3,sp3|It was a belt buckle
# rw_true_dragon school:racial res:sp
m
No More Pretending|P atk%14 def+6 hp%12|The boots are down there, somewhere
Lord of What He Sees|P pres%18 immune:fear inspire%8|He can see as far as the sea
Fire That Does Not Go Out|P dtype:fire:18 regen%2 matk%10|There is a hill still burning that he sneezed on when he was twenty
Breath of the Old Kings|s x3 cone5 fire burn1:3 def_down.6:3|There was a wood there. There was a road. There was a bit of the sea
Down Comes All of Him|m x3.6 self a1 blunt stun.45:1 need:none many>!fear:1|You had been looking at his shadow, and wondering why it had got so big
Dragon's Hour|b atk_up:4:.5 def_up:4:.5 mdef_up:4 regen:4:.08|The clocks stopped. They would like not to be noticed
Lands on the Cathedral|m x2.6 need:none a2 self c10 blunt crowd>x1.3 many>shield:4|It had been quite a tall cathedral
Breathes In|b empower:4:.45 atk_up:3 then>pull3,!slow:1|The tents leaned toward him, and then they left
Hoards You|d r8 root1:2 charm.3:1 then>coin10|You are on the pile, between a crown and a clock
f
Never Was Anything Else|P atk%10 matk%12 start>!fear:1|She had only been keeping her elbows in
Queen of the Air|P move+1 first+1 kill>stride4|Even the weather gives way to the right
Jewel in Her Brow|P mdef+8 mpregen%3 tenacity%25|It can see you as well
Burn the Sky Blue|s x2.3 a3 r9 fire burn1:3 many>mp10 burn>x1.2|When it stops being red you should really have been leaving
Stoop|m x3.6 c10 crit25 need:none full>x1.3 hit>!def_down:2|It is a mile, straight down. She folded up everything that she had
Wings Over All of You|p a5 shield:4 mdef_up:4 haste:2 regen:3|It went dark, and it was warm, and nothing got in
Shadow Over Nine Villages|d a4 r9 fear.7:2 atk_down.7:3 then>haste:2|The geese went quiet first
Sheds the Old Skin|b regen:4:.08 ward_slash:4 then>purge|There is a church roofed with the last one
Picks Up the Tower|r x3.2 a1 blunt stun.4:1 steel>x1.35 kill>stride4|She put it down again, too, in a way
# ra_dragon_fist school:racial res:sp need:unarmed
m
Dragon in the Fist|m x1.6 fire need:unarmed|He opened his hand, and there was a little one in there, and he shut it again
Scale Knuckles|m x1.2 blunt need:unarmed hit>wither5:def:3|There goes your breastplate. It rang rather nicely
Swallow the Fire|b atk_up:3:.35 ward_fire:3 flameblade:2|It is like very strong brandy, he says, except that it is fire
Iron Wrist|P atk%8 when:unarmed def+2|He has been hitting the same post for nineteen years. It is the ninth post
Belly Full of Coals|P hp%7 dtype:fire:8|You can hear it, if you put your ear there. Do not put your ear there
Roots of the Mountain|P tenacity%25 def+2 fort+3 near.25>def_up:1|You may push him. There is a queue
Dragon Goes Up|m x1.8 blunt stun.35:1 need:unarmed kill>next30|It goes up through your chin and it takes you with it as far as the rafters
Tail Wind|m x1.3 self a1 blunt push1 need:unarmed|He has not got a tail. You could have sworn
Nine Coils|m x.5 *5 blunt need:unarmed hit>!slow:1|Round, and round, and round, and there was your belt
Heaven's Gate Knock|m x2.7 fire ign.35 need:unarmed|He did it politely, with the one knuckle
Dragon Leaves by the Back|m x2 l4 fire burn.7:3 need:unarmed|It went in at the front. There is a hole in the wall behind you as well
Eight Gates of Fire|b atk_up:4:.4 haste:2 crit15 hp.08|He opened them one at a time. There was a draught
Broke His Hand Once|P taken%3 blow3>def_up:1|On a gate. The gate remembers it differently
Sweeps the Steps at Dawn|P full>next20 fort+3|Nine hundred and ninety-nine. He says the last one sweeps him
Spits Out the Ember|P blow4>dmg40:fire|It had been in there since the lesson on breathing
f
Step Before It|b crit15 haste:1 then>next40 then>stride1|You were watching her hands. Everybody does
Cloud Palm|m x1.3 blunt push2 need:unarmed hit>ward_blunt:1|It was so soft that you were some way off before you noticed
River Turns|m x.8 *2 blunt slow.4:2 need:unarmed then>guard:1|It went round you. It took your ankles with it
Dragon-Dancing|P when:unarmed crit+4 counter>next20|There are nine people under that dragon, on feast days. There is only the one of her
Breath Like a Bell-Rope|P mpregen%2 fort+3 acc+5|Pull, and wait. Pull, and wait
Water Over Scales|P counter%16 hurt.25>regen:1|You hit it. It let you. It hit you
Chase the Pearl|m x1.5 c7 crit20 need:unarmed crit>!def_down:2|You are not the pearl. You are only in between
Mist Around the Peak|b mdef_up:3 cleanse then>ground:smoke:2|You can see her feet, and you can see her smile
Reed Bends, Reed Returns|b guard:2:.5 atk_up:3:.35 acc_up:3|With interest
Ninth Step|m x2.6 crit25 need:unarmed run>x1.3|There were eight that you saw
Whiskers in the Wind|m x.55 *5 need:unarmed hit>!atk_down:1|You had hold of them a moment ago
Long Dragon Goes Home|m x1.8 l7 blunt stun.3:1 need:unarmed many>next30|From one end of the street to the other, and she bowed to the last of you
Walks on the Wine Jars|P tenacity%14 moved3>acc_up:1|They are full. They are still full
Drinks Her Tea, Then Yours|P counter>hp4|You had left it unguarded
Reads Your Feet|P step>surecrit|You are about to go left
# rw_dragon_emperor school:racial res:sp need:unarmed
m
Emperor's Knuckle|P atk%15 critdmg+35 when:unarmed ign%10|There is a mark that it leaves. It is a very small dragon. It has got five claws
Yellow River in His Chest|P regen%3 hp%14 full>shield:1|It floods every so often. It has moved towns
Ten Thousand Pupils|P inspire%10 momentum%7 pres%12|They all breathed out at once, and the snow came off the mountain
One Blow, Ten Thousand Years|m x4 ign.4 need:unarmed full>x1.2|He did not do it twice. He has not ever done it twice
Dragon Circles the Throne|m x2.2 self a2 fire burn.8:3 push2 need:unarmed|It had been carved on the pillar
Mandate|b atk_up:4:.5 fortress:2 regen:4 cleanall|It came down on a very small cloud, and there was a scroll
Bows, and the Hall Bows|d a4 self slow.8:2 atk_down.7:2 then>atk_up:4|The pillars did it too
Nine Dragons, One Sleeve|m x.6 *6 a1 need:unarmed fire many>again|They had been embroidered on. They had been wanting to come off
Buries His Fist in the River|s x2.5 l9 cold push2 hit>!slow:2 then>ward_fire:4|It stopped, and thought about it, and went the other way
f
Heaven's Footwork|P when:unarmed move+1 moved4>surecrit|There is a dent in the marble, just the one. It is worn so smooth that you can drink out of it
Phoenix on Her Other Side|P healed%15 regen%2 low>regen:4,ward_fire:3|They do not get on. They would both of them die for her
Nothing Lands|P counter%28 mdef+6|Flies have tried it
Pearl of the Whole Sky|m x3.5 crit30 blind.5:2 need:unarmed hit>hp10|It was the moon. She had only caught it up with
Hundred Dragon Dance|m x.4 *10 need:unarmed kill>again|There were drums. There was a good deal of red paper
Empress Sits Down|d everyone r9 atk_down.7:3 slow.6:2 fear.4:1|There was not a chair. There was by the time that she got there
Rides the Phoenix Out|m x2.7 a1 c10 need:unarmed fire hit>!burn:3 kill>regen:4|It was on her sleeve. It was on the sleeve this morning
Pours, Without Looking|b shield:3 acc_up:4 then>regen:4,surecrit|There was an arrow in the air at the time. It is holding the lid
Silk Around the Spear|m x2.4 need:unarmed hit>rob steel>x1.4|He had been holding it a moment ago
# ra_dragon_sage school:racial
m
Reads You a Page|s x1.3 fire mdef_down.4:2|It is written in fire. You do have to turn it over with tongs
Claw-Script|s x1.2 a1 arcane burn.5:3 burn>!mdef_down:2|They did not have pens. It is cut into the hill
Spectacles On|b empower:3:.3 acc_up:3 mdef_up:3|You had thought that you were frightened of him before
Library Under the Lake|P int+2 matk%7 every4>cool2|It is bigger than the lake
Cites His Sources|P acc+6 skill%5 miss>mp5|"And in the third year he ate the messenger." You see
Dragon's Patience|P thrift%12 mpregen%2 still>mp5|There was a chapter that took him eleven years, and it was about moss
Small Print at the Bottom|s x1.6 lightning sure clean>x1.25|It is longer than the page
Old Treaty|d r7 atk_down.8:3 silence.35:2 then>!mark:3|You will find that your side did sign it
Chapter on Weather|s x1.4 a2 lightning wet.7:3|It is a dry sort of a book, up to there
Unabridged|s x2.6 fire ign.3 burn.7:3|All forty volumes, and they had to widen the door
What the First One Wrote|s x1.8 a2 arcane def_down.6:3 mdef_down.6:3|It is quite short. "Mine"
Reading Aloud|p a3 empower:4:.35 mdef_up:4 mindward:4|He does all of the voices. The little gold ones used to fall asleep on his feet
Clears His Throat|P start>!silence.35:1|There is a little smoke in it
Asleep, With One Eye|P immune:sleep foecast>next20|He is only resting it. He heard every word
Marks His Place|P dry>ready,mp15|With a knight's visor. It was to hand
f
As My Grandmother Said|s x1.4 fire luck.3:1.6|She said it from the top of a volcano, with her mouth full
Low Rumble|d a2 r6 fear.4:2 slow.5:2 then>!def_down:1|It is a lullaby. It is for something with much bigger ears
Hum of Scales|p a2 mdef_up:3 regen:2 then>&ward_cold:2|There were four hundred of them in the cave, and it was raining out
Old Voices|P echo%14 matk%6 every4>leap45:fire|There is one who only ever says "duck", and she has learned to
Remembers Being Large|P hp%5 mdef+5 tenacity%20|She still turns sideways for doors
Fire Before Words|P dtype:fire:10 cast3>nova30:fire|You had to say it quickly, or else it lit your beard
They Said the Sky Was Lower|s x1.5 a1 cold slow.5:2 slow>x1.3|She has reached up, and pulled a bit of it back down
What Do You Say to a Knight|s x1.8 fire def_down.6:2 steel>x1.35|They all of them said the same thing. It was not a word, exactly
Asks the Egg|h x1.7 r6 shield1:3 then>~ward_cold:3|It is still thinking. It wishes you well
All of Them Speaking|s x1.8 a2 r7 sonic stun.3:1 mdef_down.5:3|They were never any good at taking turns
Last Thing the Oldest Said|s x2.6 arcane silence.5:2 mage>x1.3|She has never told anyone what it was. She told you
Warm Dark Cave|p a3 regen:4 shield:3 mindward:4 cleanse|There is a tail round all of you, and it is still a while till the spring
Shell Under Her Pillow|P low>ward_blunt:3,ward_slash:3|It is a little small for her now
Knows That Tune|P spelled>dmg30|It was hers. It was a lullaby, before you got it wrong
Tastes the Weather|P resist:lightning:25 mp%4|Snow by Thursday, and an army
# rw_elder_wyrm school:racial
m
Older Than the Alphabet|P matk%16 int+3 mdef+6|They came and asked him what sort of a noise "A" should be
Has Forgotten More|P thrift%20 skill%12 cast4>ready|He is very sorry. He did have a spell for that. It is under the other one
Slept Through Four Empires|P tenacity%35 regen%2 hp%10 hurt.2>regen:2|The fifth one put a road over his tail
Closing Argument|s x3.8 fire ign.4 silence.5:2|He took off his spectacles
Weather of the First Morning|s x2.2 a4 r9 lightning wet.7:3 stun.3:1|He remembers it as a bit brisk
Wild Magic, Annotated|b empower:4:.5 mdef_up:4 haste:2 cleanall|There is a note in the margin that says "No!!"
Loses His Temper, Politely|s x2.8 cone4 fire silence>x1.4 hit>!silence:1|He had asked for quiet twice
Footnote the Size of a House|s x2.6 a2 r9 blunt stun.35:1 mage>x1.4|See page nine hundred. See it now
Turns Over in His Sleep|d everyone r9 slow1:2 then>!def_down:3|Three valleys, one after another
f
All the Grandmothers|P echo%22 matk%13 foecast>copy|They are pleased with you, dear. They think that you are thin
Sang the Hills Up|P area%20 mpregen%4|She did that long one over there when she was cross
Tooth, Gold and Memory|P mdef+8 ail%18 regen%2|She has got every one that she has ever lost. They are in a box
Name of the Fire|s x3.7 fire burn1:4 sure burn>x1.3 kill>ready|It does not come when it is called. It had only been out in the garden
Song Before the World|s x2.1 a3 r9 sonic slow.6:2 charm.3:1|There was nobody to hear it. So she had made some
Mother of Wyrms Remembers You|h x2.2 a3 r8 cleanall empower:3|You were no bigger than that. You bit her
Licks the Wound Shut|h x2.3 r7 regen1:4 then>~ward_fire:4|You will have a lovely warm scar
Whole Sky Remembers Her|b haste:2 empower:4:.45 then>&mdef_up:4,&mp10|It had missed her. It went quite pink
Egg-Song|p a5 shield:3 regen:4 then>&ward_cold:4|You have heard it before. You were very round at the time
`;
