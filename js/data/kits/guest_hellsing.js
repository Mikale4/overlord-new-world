// Hellsing the Revenant's own classes (data/guests.js): six bases, each with three advancements and an awakening behind
// each. His signature arts are not here: they come with him whatever he takes (data/hellsing.js).
export default `
# gb_vampire_hunter school:martial res:sp
Silver in the First Chamber|r x1.05 holy vs:undead:1.4 hit>!fester:1|The first is always silver. If it was not needed, he apologises
Knows What It Is|P bane:undead:14 acc+4|One look at the boots, one at the shadow. He has already chosen the bullet
Come Here, He Says|m x.9 need:whip r3 pull2 slow.5:2 then>!late20|It is a long whip. It is also a short conversation
Holy Water, Second-Best|s x.7 +14 r5 a1 holy vs:undead:1.5 mp5 fx:rain:holy|The best is in the other coat
Garlic Is a Myth|P resist:negative:12 mdef+3 spelled>next15|He carries it anyway. He likes to cook
Follows Blood in Snow|P exploit%10 hit.5>!bleed:1 crit+3|He does not need the snow
Pins the Cloak|r x.95 pierce root.55:1 then>!slow:1|They always wear a cloak
Set by the Window|g r4 ground:holy:3 mp6 then>&acc_up:2|A line of salt, a line of silver filings, and the one way in left open
Reads the Bite|P study%6 opener%10|Two marks, so far apart. Left-handed. In a hurry
Quicksilver Draught|b haste:2 eva_up:2:12 quick mp6|It tastes of thermometers
Vial and Shot|r x.8 a1 acid def_down.55:2 sp6 then>blast30:holy|He throws the bottle up. He is not looking at it when he shoots it
Oil for the Edge|b empower:3:.2 acc_up:3 then>next20|Oil of vitriol, oil of cloves. One is for the smell
Spear Between the Ribs|m x1.15 pierce need:pole r2 ign.3 vs:undead:1.35|A stake with a longer reach, and better manners
Suspects the Butler|P first+1 crit+5 start>!mark:2|It is the butler more often than you would think
Night Work Pays Double|P night%12 acc+3 critdmg+8|He sleeps in the afternoons, badly
No Invitation Needed|m x1.1 need:none c5 stun.3:1 full>x1.2|They may not cross a threshold uninvited. Nobody ever said that about him
Wound That Will Not Close|r x1 pierce fester:3 bleed.6:3|There are flakes of silver in it. You will be some time picking them out
Second Barrel for the Friend|r x.7 *2 bounce1 hit>!mark:1|There is always a friend, behind the curtain
Professional Interest|P exploit%14 curse.4>mp3|He makes a small note. He is on his ninth notebook
Old Enemies, Old Habits|P bane:undead:18 bane:demon:12 taken%4|They have met before. They were taller
Reload, Walking|P moved3>free fresh%8|He has never once stopped to do it
Ring of Candles|p a3 @regen:3:.05 @mindward:3 @ward_negative:3 mp12|Blessed, and also practical. It gets dark in crypts
Stake, Hammer, Good Morning|m x1.7 pierce need:none exec.14 vs:undead:1.6|He says it every time. It is the only joke that he has kept
The Whole Bandolier|r x.55 *4 holy hit>grow2:crit:4 sp14|He was saving them for something with wings
# ga_silver_executioner school:martial res:sp
Cast His Own|P dtype:holy:10 crit+4|He melted down the family spoons. It was not his family
Straight Through the Locket|r x1.3 pierce crit15 low.4:1.4|There is generally a locket
Reads You the List|b empower:3:.3 acc_up:3 then>!mark:1 mp6|Every one that you killed. It is a long list. He does not hurry it
Nothing Grows Back|P fresh%8 hit.35>!fester:2|He has seen what happens when you leave a bit
On Your Knees, Please|r x1.1 pierce root.5:1 def_down.6:2|In the knee, so that he need not ask
One for Each Eye|r x.8 *2 blind.5:2 crit10|It looked at him. He does not like to be looked at
Carried Out at Once|m x1.9 need:none slash exec.2 vs:undead:1.4 kill>hp8|He does it himself. He will not ask it of anybody else
Block and Blade|r x1.6 holy ign.35 mark>x1.35|He marks the place with chalk, first
Silver Hail|r x.5 *5 holy burst sp16|It rings on the flagstones for a while afterwards
Executioner's Arithmetic|P finisher%18 kill>surecrit|So many shots. So many of you. It comes out even
Clean Hands, Heavy Coat|P taken%5 kill>cleanse,mp4|He washes them each time. The coat is another matter
Hangman's Courtesy|P critdmg+20 crit>!silence.3:1|He asks if it is too tight
Weighs the Head|m x1.2 need:none holy atk_down.6:2 kill>&atk_up:2|Four pounds, eight ounces. He writes that down as well
Bullet With a Name In|r x1.35 holy sure big>x1.25|He cut it on Sunday. He has spelled it properly
Last Request Refused|P foemend>!fester:2,!mark:2 exploit%8|You may not have a glass of anything
# gw_dawnbringer school:martial res:sp
First Light, Forty Yards|r x2.4 l8 holy blind.6:2 vs:undead:1.5|It comes in at the window that he broke for the purpose
Sun in the Magazine|P dtype:holy:22 hit.3>!burn:2 crit>nova30:holy|He has carried it for two hundred years. It is still warm
Morning Is a Weapon|P tenacity%20 night%18 turn>hp3|He is always there for it. It is about the only thing he has never missed
Every Shutter in the House|s x1.9 +70 everyone holy vs:undead:1.6 mdef_down.5:3 mp26|Bang, bang, bang, all the way down the gallery
Dawn Will Find You Here|r x2.7 holy root.8:2 exec.2 sp20|He has nailed your coat to the floor. He sits down to wait
What the Cock Crowed For|s x1.6 +60 a3 self holy stun.3:1 then>&purge mp24|Three times. He counted
Walks Out Into It|b atk_up:4:.35 regen:4:.08 then>purge,ward_holy:4|He puts his hat on first. Old habit
Ash by Breakfast|P reap%9 foefall>mp6,sp6|He sweeps up. It is only polite
Grants You the Sunrise|r x2.2 holy burst half>x1.5|You said that you would like to see one, once. He remembered
# ga_chainbearer school:martial res:sp
Forty Feet of It|P range+1 acc+5 when:whip|He knows where every link is, the way that you know your own teeth
Drags It Into the Light|m x1.1 need:none r4 pull3 holy vs:undead:1.3|There is some light, over here. You will not enjoy it
Around the Wrists|d r4 root.75:2 atk_down.6:2 then>!steady1 mp6|Left. Right. He has had the practice
Rattles It First|P step>!fear.35:1 eva+3|It is only fair to give you the chance
Whole Row in One Throw|m x.9 need:none r3 a1 slow.7:2 many>!root:1|He used to do it with skittles
Penitent's Belt|P thorns%14 def+3|It is worn with the spikes inward. He has it on the other way
Hang There a Moment|m x1.5 need:none r3 blunt stun.45:1 delay.3|From the beam. It is a good beam
Reel|m x1.3 need:none r5 pull4 hit>grow3:atk:4 slash|He turns the handle. He whistles something
Links of the Third Lamb|p a3 @ward_negative:3 @def_up:3:.3 mp10 then>&steady|He puts a length of it round everyone. Nobody is to ask about the lamb
Nobody Is Leaving|P trait:zoc rooted%12|He has one end. You have the other. Shall we?
Iron Whispers|P curse.35>!silence:1 ail%10|It says your name in it, over and over, in a small voice
Wound on the Wheel|m x.6 need:none r3 *4 bleed.4:2 root>x1.3|Round, and round
Collar and Cross|d r4 fester:3 silence.6:2 mp8|It will come off when you mean it
Links Through the Wall|s x1.2 +34 l6 holy pierce slow.6:2 ign.25|He threw it at you. The wall was not consulted
Swings the Censer|m x1.2 need:none a1 self holy ground:holy:2|Smoke, and a great deal of iron behind it
# gw_warden_penance school:martial res:sp
Every Chain He Ever Wore|s x1.7 +60 a3 r7 holy root.8:2 fester.8:3 mp26|He kept them all. He thought that there might be a use
Confession Takes All Night|P ail%24 ailturns+1 exploit%12|He has nowhere to be
Unbroken Circle|P cover%14 taken%8 matelow>~shield:2|You are inside it. They are not. That is all there is to a circle
Pulls Down the Rafters|s x2 +80 a2 r8 blunt stun.5:1 then>!slow:2 mp24|One end round the beam, one round you
Hook, Line, Penitence|m x2.6 need:none r6 pull5 holy vs:demon:1.5 vs:undead:1.5 root.5:1|You have come a long way to say sorry
Seven Locks|d r6 a2 root.8:2 silence.7:2 atk_down.8:3:.3 mp20|He has the key to six of them
Weight of It|P crowd%12 near>!slow:1 def+8|You could carry it for a while, if you would like to know
Bound Hand to Hand|d r7 mark:3 def_down:3:.35 delay.4 then>swap mp14|His to yours. Now neither of you can leave
Lets You Go, Once|m x2.3 need:none r5 holy push3 stun.6:1 kill>&hp10|He opens his hand. You are at the wrong end of the swing
# ga_silver_chemist school:alchemy res:mp
Colloidal|s x.9 +20 r6 a1 holy fester:2 vs:undead:1.4|Very small silver. There is a good deal of it, and now it is in you
Label Fallen Off|s x.8 +18 r5 a1 luck.6:1.8 poison.5:3|He thinks that it was the blue one
Dose to Taste|P ail%10 dot%12 mdef+2|A drop for a mouse. You are not a mouse
Shakes Before Use|b empower:3:.3 quick mp4 then>cool1|He was told not to
Wolfsbane, Fresh|s x.85 +18 r5 poison poison.7:3 atk_down.5:2 vs:beast:1.4|From the garden behind the chapel. He weeds it himself
For Him, a Tonic|h self x1 +20 cleanse matk then>regen:2 mp7|Iron, beetroot and something out of a skull
Kingwater|s x1.3 +34 r6 acid def_down.8:3:.35 mdef_down.5:3|It will eat gold. Your buckles have started to go
Smoke With Something In It|s x.9 +24 r6 a2 poison sleep.35:2 blind.5:2|Do breathe in
Bottle Rack|P fresh%14 thrift%12 cast3>next25|Eleven loops. He can tell them apart in the dark by the corks
Autopsy Notes|P exploit%16 foefall>mp4,grow2:pow:6|He finds out what it was afterwards. It is a comfort to him
Test Subject Number One|P resist:poison:50 cursed.5>cleanse hp%6|It has always been him
Reagent in the Wound|P hit.4>!bleed:2 curse>!dmg25:acid matk%4|One drop. It goes in with the bullet
Lunar Caustic|s x1.1 +28 r6 cold burn.7:3 blind.4:2 night>x1.2|Silver again, in its other coat. It burns cold, and stays black for a month
Black Vinegar Compress|a r4 cleanall regen:3 then>~hp10 mp9|It smells like a mistake, and it works like a charm
Fulminate of Something|s x1 +30 r7 a1 fire push1 stun.2:1 then>ground:fire:2|He has written "of something" on the jar
# gw_doctor_dead school:alchemy res:mp
Patient Is Already Dead|P bane:undead:26 finisher%18 dot%20|That does simplify the dosage
Whole Pharmacy|s x.8 +40 *4 r7 a1 poison perill.25 mp26|All eleven loops, left to right
Resurrection, Unlicensed|h revive.5 r3 mp30 uses1 matk then>~regen:3|He wants it understood that this is not medicine
Great Work, in Silver|s x2.2 +90 r8 a2 holy fester:3 def_down.7:3 mp26|Forty years in the making. It has a very pretty cloud
Bitter to the Last|P cursed>next30,mp3 taken%7 resist:acid:40|There is nothing left that you can put in his cup
What the Leeches Left|s x1.8 +70 r7 negative steal.5 bleed.8:4:9 mp18|He keeps them in the hat. No. The other hat
Prescribes Fire|s x2 +80 r8 fire burn:3:14 burst mp20|To be taken once
Dissolves the Evidence|d r7 dispel def_down:3:.4 mdef_down:3:.4 mp15|There was a castle. There was a count. There is a rather nice pond
Second Opinion, Also His|P echo%16 fresh%12 matk%8|He agrees with himself. It is quite bad, he says

# gb_revenant school:martial res:sp
Got Up Again|P undying hp%5 hit.4>cleanse|He brushed the soil off. He was only a little late for supper
Hands Like Cellar Stone|m x1 need:none negative slow.5:2 hit>hp2|He does apologise. They have been like it since the first time
Does Not Bleed Much|P taken%4 immune:bleed hp%3|There was only so much in there to begin with
Knits While You Watch|b regen:3:.07 def_up:2:.2 quick cd4|It makes a small noise, like somebody folding a letter
Hit Him Again|b taunt:2 def_up:2:.35 regen:2 then>next25|Please. He is trying to count something
Weight of a Dead Man|m x1.05 need:none c4 blunt push2 slow.4:1|He does not brace. He just does not stop
Old Holes|P hurt.25>ward_pierce:2 def+3|There is a place that the arrows go. They may as well go there again
Walks Through It|b eva_up:2:15 mindward:3 then>steady,cleanse mp5|It is on fire. He noticed. He is on his way to the other side
Pulse, Optional|P immune:poison regen%1.5|He starts it up for company
Up Off the Slab|h self x1.2 +18 matk me>x1.4 mp7|Somebody had put pennies on his eyes. He has kept the pennies
Same Shirt|P laststand%15 fort+2 kill>hp3|It has eleven holes in it. He can tell you about nine
Slow to Take Offence|P hurt>grow1:atk:8 mdef+3|He has not started yet
Grip Like Winter|m x1.1 need:none root.5:1 steal.35|You shook his hand. That was brave of you
Pennies for the Ferryman|P killheal%10 kill>coin3|He takes them back again afterwards. So does the ferryman
Loses the Arm, Keeps the Appointment|P tenacity%22 hardy%12|He picks it up on the way home
Wrong Funeral|b hidden:1 decoy:2 mp9 then>next25,cleanse|It was a lovely service. He stood at the back
Not His First Execution|P immune:fear critted>shield:2 def+4|The rope was a good one. He took it with him
Returns the Knife|m x1.35 need:none pierce crit12 bleed.6:3 me>x1.25|You left this in him, at the inn. It has been sharpened
Heals Crooked|P adapt%5 taken%3 low>regen:4:.08|A little different every time. He quite likes the new ear
Whatever Was Owed|P avenge%16 matefall>grow5:pow:4,hp12|He writes them all down. He pays them all back
Shrugs It Shut|h self x1.7 +34 cleanse matk mp11 then>def_up:2|There. It was only a lung
Buried With His Boots On|P rooted%10 regen%2 def+4 fall>dmg90:negative|He asked them to. It saves time
Death's Bad Penny|b shield:3 regen:3 atk_up:3:.25 then>cleanse,hp10 mp12|It keeps on turning up
Tenth Time Down|m x1.9 need:none negative low.5:1.5 me>x1.4 steal.4 sp14|He learnt this one lying on his back
# ga_deathless school:martial res:sp
Second Heart, Behind the First|P hp%10 low>regen:3:.1|He had it put in for emergencies. It has been a long emergency
Drinks the Bad Night|h self x1.6 +34 matk cleanse night>x1.3 mp9|He tips his head back, and it goes in like rain into a dry field
Wound Closed for Business|P healed%20 mended>def_up:2|There is a little sign
Slower Than the Grave|b regen:4:.09 taunt:2 cd5|You can hit him now. You can also hit him in an hour
Grey About the Edges|P resist:negative:35 resist:cold:20 spelled.4>hp5|He has been stood near it for so long that it has begun to rub off
Rises With the Damp|m x1.4 need:none negative slow.6:2 grave>x1.3 steal.3|Up through the boards. Mind the rug
Puts Himself Back|b fortress:1 regen:3:.1 then>purge mp13 cd6|This goes here. That goes there. He has a bit left over
Nine Coffins, None Used|P undying hardy%8 mdef+3|He rents them out
Too Stubborn to Stop|P proud%8 hp%6 at4>hp20|The doctor said a week. The doctor has been dead since the spring
Regrows the Hand Mid-Swing|m x1.7 need:none me>x1.4 hit>hp6|It was late. It got there
Spits the Bullet Back|r x1.3 rw pierce sure ign.3 need:none|He turned it over with his tongue first, to see whose it was
Counts Ribs|P hurt.35>shield:1 thorns%8|Twenty-four. Good. Twenty-three. Good
Breath for Both|h x1.2 +26 r3 matk hp.08 then>~regen:2 mp7|He does not need his. You may have it
Only Resting|b hidden:1 regen:2:.12 still mp10|He lay down among the others. They are not getting up. He is
Morning After the Wake|P half>hp6,cleanse fort+4|There is some cake left
# gw_who_returns school:martial res:sp
Again|b regen:4:.12 atk_up:4:.4 then>purge,hp35 mp20 uses2|It is the only word on the stone. He had it put there himself
Earth Would Not Keep Him|P undying hp%12 regen%3 tenacity%20|It tried. It was very apologetic
Every Death, Returned|m x2.8 need:none negative perill.1 me>x1.5 steal.5 sp20|He has saved them all up. There are a good many, and they are yours
Knock From the Inside|s x1.9 +70 a2 self negative push2 stun.45:1 mp22|Three slow ones. Then the lid
Hearse Comes Back Empty|P adapt%8 taken%6 low>again|He was sat up in front with the driver
Outlives the Question|P momentum%6 healed%25 every4>purge|You asked him something, once. He is ready to answer
Grave With a Handle Inside|P resist:negative:50 immune:stun fort+6 matefall>&hp10|He thought it only sensible
Leaves by the Front Door|m x2.4 need:none c7 blunt push3 def_down.8:3:.35 then>regen:3|They had nailed it. He was not told
Dead Man's Stubborn Mercy|h revive.4 r3 hp.2 mp24 uses2 matk then>~shield:3|Not today. He has done it himself; it is a bad day for it
# ga_vengeful_shade school:martial res:sp
Remembers Your Face|d r6 mark:3 def_down.6:2 then>grow2:atk:5 mp5|He never forgets one. It is most of what is wrong with him
Pays It Back in Kind|P counter%20 counter.5>next25|Same place. Same knife
Cold Fury|b rage:2 empower:3:.25 acc_up:3 hp.05|He has gone very quiet. Do move the children
Behind You All the Way Home|m x1.2 need:none behind negative fear.4:1|You heard nothing. You heard it all the way back
Teeth of the Wronged|m x.7 need:none *2 slash bleed.6:2 me>x1.35|There were nineteen people in that village. Here is one. Here is another
Never Lets Go of a Thing|P study%8 crit+3 far%3|It is not a good quality. It is a very useful one
Nineteen Names|m x.42 need:none *6 slash hit>!def_down:1|He says each one. He is not even out of breath
Shadow That Owes You|s x1.4 +40 r7 negative delay.4 fear>x1.35|It got up before he did
Grudge, Vintage|P avenge%22 hurt>next12|It has been laid down in the dark, on its side, and turned
Lowest Point Is a Weapon|P laststand%20 night%8|He has been a good deal further down than this
Eye for the Eye|m x1.5 need:none pierce blind.8:2 crit14 me>x1.2|It is the only bit of the Book that he can quote
Door Behind You Closes|P far%6 trait:zoc|Click
Says It to Your Portrait|P foecast>grow2:pow:6 exploit%8|He had to break into the gallery. He put a chair in front
Wakes You at Three|d r7 fear.6:2 slow.7:2 atk_down.5:3 night>!mark:3 mp9|He was sat at the end of the bed. He had been reading
Straight Line Through the House|m x1.45 need:none c6 slash many>x1.2 l3|There was a wall. There was a piano
# gw_wrath_returned school:martial res:sp
The Reckoning Has Your Address|m x3 need:none negative sure mark>x1.4 sp22|Third floor. The green door. He wiped his feet
Avalanche of Small Debts|P study%16 finisher%20|A spoon. A letter. A dog. He has them all in a column
Did It for Them|P avenge%35 matefall>purge,atk_up:4 hp%8|They would not have asked. It is why he does it
Quiet Before Him|s x1.6 +60 a3 self negative silence.8:2 fear.5:1 mp22|The birds went first
Even|m x2.4 need:none exec.25 big>x1.4 then>hp10|There. Now they are
Face Like the Last Page|P step>!fear.6:1 crit+8 critdmg+25|You have seen it before. You were the one who turned it over
Blood on the Ledger|m x.7 need:none *5 slash bleed:3:9 grave>x1.3 sp18|He pressed too hard, and the pen went through
Old Wrongs, Young Legs|b haste:3 atk_up:4:.35 then>stride2,surecrit mp14|He has been walking for a hundred years. He would like to run now
None of You Were Sorry|s x2.1 +80 everyone negative half>x1.3 mp28|He did ask
# ga_iron_corpse school:martial res:sp
Hide Like a Church Door|P def+6 mdef+3 rooted%7|You could nail things to it. People have
Rust Is Only Colour|P resist:slash:15 resist:pierce:15|He goes a nice brown in the autumn
Stood in the Corridor|b fortress:1 taunt:3 then>&def_up:2 cd4|There was a corridor. He has it now
Weighs What a Tomb Weighs|m x1.3 need:none blunt stun.35:1 slow.5:2|It is the lead lining
Coffin Nails, Swallowed|P thorns%18 near.3>!bleed:2|For the iron. He was told it was good for you
Takes Yours as Well|a r5 guarded:2 shield:2 then>def_up:2 mp8|He has room for it. He steps in front, and does not say a word
Bank Vault With a Grudge|P wall%22 def+4|It has a dial on the front, more or less
Leans on You|m x1.6 need:none blunt root.6:2 slow.8:2 steal.2|He is tired. You will do
Stands Until Tuesday|b def_up:5:.5 regen:5 mp10 then>steady|He did not say which one
Not Even a Dent|P taken%7 hurt.2>!stun:1|You have hurt your hand. Let him see
Swallows the Doorway|P trait:guardstance cover%10|They came at them through the door. There was no door. There was him
Bell Metal|P critted>def_up:3 hit4>!stun.3:1|Hit him, and he rings. It is a rather fine note
Shoulder to the Portcullis|m x1.35 need:none c4 blunt push3 a1|He lifted it. Then he remembered what he had wanted it for
Undertaker Gave Up|P hp%8 healed%15 dodge>hp2|He could not get the lid down
Dead Lift|m x1.2 need:none blunt pull1 push3 crowd>x1.25|He picks you up. It is not a hug
# gw_unkillable school:martial res:sp
Run Out of Ideas|P taken%8 adapt%10 hardy%14|Fire, water, rope, stake, train. What is next? Take your time
Besieged, Not Bothered|b fortress:2 taunt:3 regen:4:.08 then>def_up:3 mp18|They brought ladders. He held one steady for them
Falls On You|m x2.5 need:none blunt a1 stun.6:1 slow:2 sp18|It was a short flight. You were a soft landing
Whole Weight of Every Grave|s x1.8 +70 a3 self blunt root.7:2 def_down.6:3 mp22|He has been in a good many. He brought some with him
Dies at His Own Pace|P undying immune:stun hp%14|He will let you know
Wall With Opinions|P wall%36 def+8 mdef+5|They are mostly about you
Hands Back the Cannonball|r x2.2 need:none rw blunt push3 stun.5:1 sure|He believes that you dropped this
Last Thing Standing|P alone>shield:2,regen:2 lone%20 fort+6|There was a town here
Everybody Behind the Corpse|p a4 @shield:3 @def_up:4:.35 @guarded:2 then>taunt:3 mp20|He does not mind. He is used to it

# gb_purgatory_wanderer school:necro dtype:negative
Grey Plain, Grey Sky|g r4 ground:smoke:3 mp4 then>!fear.3:1|It comes in under the door. It has no weather, and no edges
Toll Paid in Bruises|P cursed>mp5 mdef+4|He always has the right change
A Cold From Further Down|s x.5 +8 r5 slow.4:2 delay.15 mp4|You will feel it in the teeth
Whistle for the Hound|u sum:purgatory_hound:1:5 r3 mp9|It comes to anybody who whistles. That is what is the matter with it
Seen Worse|P immune:fear cursed.35>atk_up:1|He was there on a bank holiday
Reads Your Charge Sheet|d r6 mark:3 mdef_down.5:2 mp5 then>!atk_down:1|There are seven pages. There is a drawing
Door That Was Not There|s x.8 +16 r6 push2 mp7 then>swap|It was not much of a door. You went through it all the same
Borrowed a Chain From a Demon|s x.65 +14 r6 root.6:1 perill.1 mp6|It wants it back. It does not know who has it
Between Two Ticks|P dodge>soon20 eva+4|There is a gap in there. He lived in it for a year
Penance, by Instalments|s x.35 +10 r6 delay.2 then>!late25 mp6|There is a small book, and it is stamped each time
Ledger of the Damned|P foefall>mp5,grow2:pow:6 matk%5|He is not in it. He has looked under every spelling
Asks for the Manager|d r6 fear.5:2 then>push2 mp7|He used to do it every morning. They would hide
Serves Your Sentence|s x.95 +24 r6 perill.2 late>x1.2 mp9|Two hundred years, concurrent
Rejected at the Gate|P undying spelled.4>next25|It is a very small stamp. He has it on the back of his hand
Smells of Brimstone and Soap|P resist:fire:20 resist:negative:20 mp%8|He does wash
Everybody's Unfinished Business|s x.75 +20 r6 a2 fear.3:1 slow.4:2 mp12|They crowd round. They all want to tell you about it
Hour That Lasts a Year|d r6 a1 delay.4 slow.7:2 mp11|They have a clock there. It is not for telling the time
Knows a Short Cut|s blink6 @hidden:1 mp9|Left at the lake of fire. If you get to the choir, you have gone too far
Sins Have a Weight|P exploit%13 curse.4>!slow:1|He has got quite good at guessing it, like a man at a fair
Haggles With It|P callfall>hp8,mp8 summon%14|It wanted his soul. It went home with a hat and a cold
Second-Hand Damnation|s x1.2 +34 r7 then>spread steal.2 mp13|Hardly used
Wears the Place Home|P grave%10 at4>nova40:negative resist:fire:10|It is in the lining. You cannot get it out
Turned Away Nine Times|b shield:3 mindward:4 then>purge,&ward_negative:3 mp14|They have asked him, in writing, to stop
Weeping and the Gnashing|s x1.25 +36 r7 a2 sonic atk_down.6:3 fear.35:1 mp17|Two different departments. He has arranged for both
# ga_gatekeeper school:necro dtype:negative
Terms, and Then Conditions|P summon%16 call>shield:1 mp%5|He reads all of it. The demons have stopped putting things in the small print
Penance Brute, on Loan|u sum:purgatory_brute:1:6 r3 mp14|Return it by Thursday. It bites the hand that feeds it, and the one that does not
Holds the Door for Them|d r6 fear.4:1 def_down.7:3 mp6 then>&next15|After you
Leash Made of Its Own Name|P company%8 callfall>!dmg60:negative|It spelled it for him itself. It was showing off
Key on a Nail|b empower:3:.3 quick cd4 then>cool1,mp4|It is a different key every time. It is always the same nail
Fed Them Yesterday|P call>next30 mpregen%2|He did not say what
Two at Once Is a Queue|u sum:purgatory_wretch:3:5 r4 mp17|They are arguing about whose turn it is. Then they see you
Opens Under You|s x1.5 +44 r7 a1 root.4:1 delay.3 mp14|It opens inward. You were stood on inward
Better the Devil He Knows|P summon%16 inspire%8 hp%4|He knows a good many. They send cards
Tears Up the Contract|s x1.7 +50 r7 half>x1.3 dispel mp16|Clause nine. He wrote clause nine
Slams It|s x1.3 +40 a2 self push3 stun.3:1 mp15|Something on the other side says a word
Never Turns His Back on It|P trait:zoc eva+5 near.35>!fear:1|He taught it to fetch. He did not say that he trusts it
Eats Out of His Hand|a r4 rage:2 regen:2 hp.06 mp9|It has eaten most of the glove, as well
Bribes the Porter|P thrift%14 kill>cool1|A pipe of tobacco. It goes a long way, down there
Names the Price|d r7 mark:3 atk_down.7:3 late>!stun:1 mp10|It is quite reasonable. It is what you like best
# gw_black_gate school:necro dtype:negative
The Gaoler Itself|u sum:purgatory_fiend:1:8 r3 mp30 uses2|It has a ring of keys, and it does not like him. It likes you less
Gate Stands Open|P summon%30 every4>sum:purgatory_wretch:4|There is a draught. Things come in with it
All of Hell's Rejects|u sum:purgatory_hound:3:6 r4 mp28 then>!fear.5:1|They were turned away for behaviour
Initial Each Page|d r8 def_down:3:.4 mdef_down:3:.4 atk_down:3:.3 then>sip20 mp18|And here. And, for the goat, here
Hinges Scream|s x2.1 +80 everyone sonic fear.5:1 stun.2:1 mp28|He has been meaning to oil them
Landlord Down Below|P company%14 inspire%12 callfall>mp15,hp10|He bought it cheap. There was a problem with the neighbours
Wrong Side of the Bars|s x2.4 +95 r8 root:2 silence.7:2 mp22|There is a bench. There is a bucket. There is somebody already using the bench
Turns the Key Twice|b empower:4:.4 shield:3 mp10 cd7 then>cool3|Once to open it. Once so that it stays
Lets One Out for Every One In|P foefall>sum:purgatory_wretch:4 killsp%12|It is a very old arrangement
# ga_soul_ferryman school:necro dtype:negative
Coin Under the Tongue|P killheal%8 kill>coin5,mp6|He checks. People do try it on with buttons
Black Water, Up to the Knee|s x.95 +24 r6 a1 cold slow.7:2 fear.25:1 mp8|Do not look down. They do so like it when you look down
Hand Over the Side|h x1.3 +28 r5 mp8 then>~cleanse|Up you come. It is not your stop
Rows Standing Up|P eva+5 moved3>mp4,sp4|Long, slow strokes. He has never been in a hurry on the water
Fare Is the Same Both Ways|s x1.2 +30 r6 steal.4 then>&hp5 mp10|He takes it off you, and gives it to somebody who was going the other way
Lantern at the Prow|p a3 @mindward:4 @regen:3 reveal mp9|It is green. It is not for seeing by. It is for being seen
Nobody Swims It|s x1.5 +44 r7 a1 cold root.5:2 wet>x1.25 mp14|There was one. We do not talk about him
Calls the Next Stop|d r7 delay.5 silence.5:2 mp11 then>!mark:2|Yours
Both Banks at Once|b blink0 haste:2 hidden:1 eva_up:3:18 mp12|He is over there. He is over here. The boat has not moved
Weight of Passengers|P reap%6 foefall>hp4|She sits a little lower with each. He does not mind. It keeps her steady
Drowned Men's Chorus|s x1.2 +38 a2 r6 sonic slow.6:2 sleep.25:2 mp15|All basses
Knows Every Rock|P taken%5 step.4>eva_up:1 spelled>eva_up:1|He has hit most of them
Pole in the Ribs|m x1.3 need:none pierce r2 push2 slow.5:2|It is twelve feet of ash. It is not only for the river
Return Ticket|P matelow>~hp15 heal%12|He is not supposed to sell those
Mist Off the River|b ward_pierce:3 ward_slash:3 eva_up:3:16 then>&eva_up:2 mp11|It comes up about this time. So does he
# gw_ferryman_damned school:necro dtype:negative
Everybody Off|s x2.2 +85 r8 a3 cold wet:3 push2 mp27|Middle of the river. Mind the gap
Crossing Is Free Tonight|h revive.6 r4 mp32 uses2 then>~cool2|He turned the boat about. There will be a stiff letter
River Rises|s x1.6 +65 everyone cold slow.8:3 wet:3 then>&regen:3 mp28|It has come to see where they have all got to
Oar Across the Knees|P cover%10 reap%10 mate.3>!slow:1|He is only sat there. Nobody else gets on
Ten Thousand Fares|P gild%2 kill>coin9,mp12 matk%8|He has never spent one. He has no idea what they would buy
Other Shore, Seen Close|s x2.8 +110 r8 exec.18 mp24 slow>x1.35|It has a beach. You would not call it nice
What the Water Kept|b regen:4:.1 shield:4 then>&shield:2 mp18|Hats, mostly. And one good shield
Sings to the Drowned|d everyone slow.7:2 delay.35 sleep.25:2 mp24|They come up to listen. There are more than you thought
Low Tide of the Soul|s x1.9 +75 r8 mpsteal.6 steal.4 mdef_down:3 mp12|You can see the bottom. You had hoped not to
# ga_sin_eater school:necro dtype:negative
Bread and Salt|h x1.1 +24 r4 cleanall mp8 then>grow2:pow:6|Off the lid of the coffin. It is only a bit stale
Your Pride, First|s x1 +24 r6 big>x1.3 atk_down.5:2 mp7|It is always the biggest piece. It is mostly air
Takes It All on Himself|P cursed>grow2:pow:7 matefall>mp10|There is always room for another
Hand It Over|b mdef_up:3 mp6 then>pass,next25|He has got rather a lot of yours. He thinks that you should have it back
Sloth in the Limbs|d r6 slow:3 sleep.25:1 mp8 then>sip4|Sit down. There is no rush. There is no rush ever again
Envy, on the Rocks|s x1.05 +26 r6 cold then>rob mp9|You had something that he liked
Gluttony, Second Helping|s x1.4 +40 r6 steal.45 perill.2 mp13|He wipes the plate with a piece of you
Wrath, Neat|s x1.6 +46 r7 fire burn.7:3 crit>nova30:fire mp13|It burns the whole way down
Keeps a Clean Plate|P exploit%18 kill>purge|He was brought up properly
Heartburn|P hurt.25>nova35:fire resist:fire:25|It is not what he eats. It is whose
Greed Has Sticky Fingers|s x1.1 +30 r6 mpsteal.4 then>coin6,rob mp10|He counted your fingers after he had shaken your hand
Funeral Meats|P foefall>hp5,mp5 healed%10|There were sandwiches
Lust, but for Gold|d r6 charm.4:2 mark.6:3 mp11 then>rob|It is a very small coin, on a very long string
Confession Is Fattening|P dressed%4 ail%12 mp%10|He has had to have the coat let out
Spoon Long Enough|s x1.25 +32 r8 pull2 fester.6:3 mp11|To sup with the devil. He has two, one for guests
# gw_seven_sins school:necro dtype:negative
All Seven Courses|s x.5 +30 *7 r7 perill.12 mp28|He would like to compliment the chef. The chef was you
Sin of Being Here|P exploit%20 curse>grow1:pow:10 mp%5|It is a new one. He has put it at the end
Last Supper, Table for One|s x2.6 +100 r7 steal.6 exec.15 mp24|There was a table for thirteen. The others cancelled
Absolved, More or Less|h everyone x1.1 +40 cleanall mp26 then>&next25|He has eaten it. It is none of your business now
Everyone Here Is Guilty|d everyone mark:3 def_down.7:3 mdef_down.7:3 mp24|He looked round the room. He did not have to look long
Seven Rings, Seven Stains|P matk%18 cursed>copy fresh%10|They do not come off. Nor do the stains
Full to the Brim|P spent%26 mp%16 resist:negative:30|If he laughs, some of it will come out
Vomits the Lot|s x2 +85 l7 perill.3 fester:3 then>spread mp22|He did say that he had better not
Hunger With No Bottom|P drain%10 killheal%16 low>hp25|He was asked if he had eaten. There was a silence

# gb_blood_manipulator school:arcane dtype:slash
Opens a Vein|s x.6 +10 r5 hp.04 bleed.6:3 mp3 then>soon15 fx:darts:blood|His own. It is quicker than a sword, and he always has it on him
Runs Uphill if He Asks It|P dot%12 hit.35>!bleed:2|It has very good manners, for blood
Red on the Cuff|r x.95 bleed.7:3 steal.2|He turned back the sleeve first
Clots on Command|b shield:2 hp.05 mp4 then>next20|It was a cut. It is a breastplate
Second Helping of Iron|P hit.4>!bleed:2 drain%4 hp%5|Liver, spinach, and you
Little Red Threads|s x.7 +14 r6 root.4:1 bleed>x1.3 mp5|One to every finger. Yours, not his
Takes It Neat|h self x1 +16 matk mp6 then>!bleed:2|No ice
Pins and Needles|s x.3 +6 *4 r6 pierce bleed.25:2 mp7|You were sat on your foot. That is not what it is
Pressure, Rising|P exploit%9 hit.2>!bleed:2 crit+3 momentum%2|He can hear it from here. So can you, now
Copper Mist|s x.6 +14 a1 r6 blind.5:2 bleed.4:2 mp8|It smells like a handful of pennies
Lends You a Pint|h x1.4 +20 r5 matk hp.1 mp4 then>~atk_up:2|It is a good year. It is a good century
Scab Over It|P hurt.3>shield:1 regen%1|He would rather not talk about it, either
Writes It in Red|d r6 mark:3 bleed.7:3 mp7 bleed>!def_down:2|Two words. You have spelled worse ones
Boils Yours|s x1.05 +28 r6 fire burn.4:2 bleed>x1.35 mp9|It is about the temperature of tea. You would not like it as tea
Heartbeat to Heartbeat|P study%7 mpregen%1.5|Yours is a little quick
Tide Coming In|s x.85 +22 l5 bleed.6:3 push1 wet:1 mp11|The carpet was cream
Wears It Like a Coat|b shield:3 ward_slash:3 empower:3:.2 hp.06 mp7|It has a collar. He insisted upon a collar
Never Waste a Drop|P foefall>hp6 hit.25>!bleed:2 killheal%6|There were starving counts in Carpathia
Boiled Down|s x1.1 +30 r6 burst mp13 kill>ready|He leaves it on the hob until it is only the important part
Scarlet Fever|d r6 a1 bleed.8:4 slow.5:2 def_down.5:2 mp12|Do not scratch it
Old Vintage|P hardy%10 matk%8 fort+3|He was laid down in 'forty-one. He is not going to say which 'forty-one
Thirteen Red Swords|s x.32 +7 *5 r7 slash bleed.4:3 mp16|They hang in the air behind him and drip on the tiles
Every Drop on the Floor|s x1.1 +30 a2 r6 bleed>x1.5 steal.3 mp17|He asked it nicely to get up
Heart in His Hand|s x1.8 +48 r5 low.4:1.5 stun.3:1 mp18|It is yours. Would you like it back?
# ga_blood_armorer school:arcane dtype:slash
Hammered on His Own Pulse|P atk%6 matk%6 hurt.25>grow1:atk:6|Seventy strokes to the minute. More, if you are pretty
Scythe Out of the Wrist|m x1.3 need:none r2 a1 slash bleed.6:3 hp.04|It takes a moment to set
Plate, Still Warm|b shield:3 def_up:3:.35 mdef_up:3:.3 hp.07 mp7|It fits very well. It ought to
Spare Blades|P crit>dmg40:slash hit.2>!bleed:2|He has eight pints of them
Buckler of the Common Vein|a r5 shield:3 hp.05 mp6 then>~hp8|Do not worry whose it is. It is dry
Whetted on the Bone|b empower:3:.3 quick hp.04 cd4 then>surecrit|Not yours. Not yet
Halberd, Two Pints|s x1.7 +48 r3 ign.35 slash bleed:3 mp13|He felt a bit faint. It passed. So did the halberd
Hail of Red Nails|s x.36 +12 *5 r7 pierce bleed.5:3 mp15 then>!strip|There was a shelf that wanted putting up
Drinks Back the Sword|P kill>cool1,hp5 drain%5|He never leaves one lying about
Crimson Foundry|P dtype:slash:8 skill%10 hurt>next10|It is hot in there. Put your ear to his coat
Mail Made of Strangers|P taken%5 foefall>def_up:2,shield:1|He could not tell you their names. He is sorry about that
Rust Will Not Take It|P tenacity%16 resist:acid:30 def+4|It has been tried, by better rain
Lance for a Tall Horse|s x1.4 +40 l5 pierce push2 bleed.6:3 full>x1.2 mp13|He has not got the horse any more. It was a very tall horse
Net of Capillaries|s x.9 +26 r6 a1 root.6:2 bleed.7:3 mp11|You have about sixty thousand miles of it. He only wanted a yard
Breaks Off in You|m x1.4 need:none pierce bleed:4:7 ign.25|He makes them so that they do
# gw_crimson_arsenal school:arcane dtype:slash
Rack of a Thousand|s x.56 +32 *6 r8 slash bleed.5:3 mp28 then>grow3:atk:3|He can never decide. So
Armed to the Heart|P atk%14 matk%14 crit>!bleed:2|It is a short way. It is all downhill
Citadel, Red|p a4 @shield:4 @ward_slash:4 @ward_pierce:4 hp.1 mp20|You can see through the walls if you hold up a lamp. He would not
Greatsword of the Whole Village|s x2.9 +115 r3 a1 slash bleed>x1.35 mp24|They would have wanted it. He asked them
Blood Knows the Shape of It|P fresh%16 thrift%14 skill%12|He has not had to think about it since the siege
Nothing Up the Sleeve but Sleeve|m x1.9 need:none *2 slash behind crit18|And then a yard and a half of sword
Hangs in the Air a Moment|s x2.2 +90 later1 a2 r8 bleed:4:9 stun.3:1 mp22|Look up
Quenched in Something Else|b atk_up:4:.35 empower:4:.35 regen:3 hp.08 mp12 then>&hp6|It hissed. It was not water
Melts the Suit Back Down|P half>hp10,cleanse taken%9|He can always make another. He is always making another
# ga_haemomancer school:arcane dtype:slash
Tugs a String|s x.9 +22 r6 bleed>x1.25 pull2 mp6|It goes round your heart, and out at his cuff
Dance, Then|d r6 charm.45:1 bleed.6:3 mp9|Left foot. The other left
Knows Your Type|P ail%12 kill>stretch1|Tall, armed, and O negative
Stops It at the Elbow|d r6 atk_down.85:3:.3 slow.5:2 mp7|Your arm has gone to sleep. It is dreaming about somebody else
Fever Chart|P dot%20 hit.3>!bleed:2 turn3>!mdef_down:2|It is going up. That is the line that he likes
Thins It|d r6 fester:3 bleed.8:4 mp8 then>stretch1|It will not close now. It has forgotten how
Conducts|d r7 a2 bleed.8:3 slow.5:2 then>&next15 mp13|He has a small baton. The brass come in late, screaming
Fist, Closing|s x1.6 +46 r6 stun.4:1 bleed>x1.3 mp14|He is holding something. It is not in his hand
Sleepwalkers|d r6 a1 sleep.5:2 bleed.4:3 mp12|Warm milk. Not milk. Warm
Orchestra Pit|P curse.4>spread ailturns+1|It only takes one of them to start tapping
Turns It Round|s x1.2 +34 r6 delay.3 bleed>!late20 mp10|It was going out. It is now going in. Your heart is not pleased
Red Marionette|P kill>rise:zombie:4 summon%16|He cuts the strings when they have done. He is not a monster
Migraine|s x1.05 +28 r7 blind.5:2 silence.5:1 mp9|Just behind the eye. There. That is him
Tourniquet|a r5 cleanse shield:2 def_up:3 matk mp7|Hold still. This is the nice sort
Everyone's Pulse at Once|P crowd%8 cast3>!bleed:2 mdef+5|It took him forty years to learn to stop hearing it
# gw_sovereign_blood school:arcane dtype:slash
Rise, Red Sea|s x1.9 +75 everyone bleed.7:4:8 mp28|It parted for the other fellow. He asked it to do the opposite
All Rivers Run to Him|P drain%8 dot%40 foefall>hp6,mp6|They do not know why. They were going to the sea
Kneel, Says Your Blood|d everyone root.5:1 atk_down.7:3:.3 bleed.6:3 mp24|You did not want to. It did
Puts You in a Bottle|s x2.6 +105 r7 steal.6 exec.15 bleed>x1.3 mp24|He has written the year on
Borrowed Armies|d r7 a2 charm.5:2 mp20|They will want to know why they did that. He will be gone by then
King Under the Skin|P ail%24 ailturns+1 matk%8 pres%6|You did not vote for him
Simmer|d everyone bleed.8:4:8 burn.6:3:8 mp22 then>!def_down:2|He turned it down low, and went to see to his boots
Bursts Like a Grape|s x2.2 +90 r7 burst mp20 then>blast50:slash|It was a very expensive carpet
Royal Transfusion|h x2 +60 r5 matk cleanall hp.08 mp18 then>~atk_up:3|You will have a craving for steak, and a dislike of mornings
# ga_blood_drinker school:martial res:sp
At the Throat|m x1.25 need:none slash steal.4 bleed.5:3|He did ask. It was a very short question
Warm Again|P drain%6 full>haste:1|He gets some colour in his cheeks. It is your colour
Hot, Red and Quick|b haste:2 acc_up:3 hp.05 cd4 then>surecrit|The room has gone slow, and very detailed
Bites Off More|m x.65 need:none *2 steal.35 bleed>x1.3|He was told to chew
Wine-Dark|b regen:3:.08 eva_up:3:14 hp.04 then>next20|There are legs down the side of the glass. There are legs under the table, too
Thirst Sharpens Him|P laststand%16 crit+5|He has not eaten since the abbey
Leaves You the Hat|m x1.7 need:none steal.5 kill>again exec.1|It was a good hat. It was not a good neck
From One to the Next|m x1.05 need:none bounce2 steal.3 slash|He is a terrible guest at parties
Quick as a Cut|P hit.3>!bleed:2 crit>soon25 eva+5|You will find it when you take your shirt off
Drinks and Leaves|m x1.4 need:none steal.35 then>slip4,eva_up:1|He did not even sit down
Lips Stitched Red|P killheal%12 mdef+4 cursed.4>hp6|He is trying to give it up. There was a pledge
Never on a First Meeting|P study%9 drain%4|He likes to know the family
Eyes Go First|b hidden:1 mp9 then>surecrit night>haste:1|They go red. Then the lamp goes out. Then
Hunger Walks Ahead of Him|m x1.3 need:none c5 steal.3 fear.4:1|It has longer legs
Raises a Glass|p a3 @atk_up:3 hp.06 mp8 then>&hp6|To absent friends. To present ones, in moderation
# gw_red_thirst school:martial res:sp
Drains the Cup|m x2.6 need:none steal.8 exec.15 bleed>x1.25 sp20|To the lees. He turned it upside down to be sure
Four Hundred Years Sober|P laststand%30 drain%8 crit+8|Tonight does not count
Throats, Plural|m x1.1 need:none *3 bounce2 steal.35 slash sp20|He lost count at the third. That is what the third one is for
Red All the Way Down|b atk_up:4:.45 haste:3 rage:3 hp.1 cd7|There is a man at the bottom of it. He is holding on to the ladder
Every Vein a Road|m x2 need:none c8 behind steal.5 then>stride2|It is all much closer together than you would think
Bite, and Be Forgiven|m x1.8 need:none steal.5 fester:3 then>&hp10|Somebody ought to get some good out of it
One More, He Says|P kill>again,hp10 hit.35>!bleed:3|He always says it. He has never once been right
Heart Beats Now|P full>haste:2 hp%10 pack%6 crit>hp4 dressed%4|It is embarrassingly loud
Wakes With It on His Chin|P night%20 low>atk_up:4:.5,haste:3|He does not remember whose. He goes and looks at the graves, and counts

# gb_gravebound school:necro dtype:negative
Shovel First|m x1.05 need:none blunt slow.4:2 fx:slam:earth|It was not made for this. It does very well
Soil in His Pockets|P def+3 grave%8|From home. He puts it under his pillow
Headstone, Thrown|s x.7 +14 r5 blunt stun.2:1 mp5 then>!push1 fx:ball:stone|It had a very nice verse on it
Digs One the Right Size|s x.55 +12 r5 root.6:1 def_down.4:2 mp6|He has a good eye. Six foot one, with the boots
Smells of Lilies|P step.35>!slow:1 fort+2|So does everybody, in the end
Hand Up Through the Turf|s x.5 +12 r6 a1 root.4:1 bleed.3:2 mp7 fx:hand:bone|Somebody down there would like a word
Gravel in the Voice|d r5 fear.45:1 atk_down.6:2 mp5|He clears his throat. Some of it comes out
Wakes the Neighbours|u sum:skeleton_warrior:2:5 r3 mp9 then>&shield:1|He knocked. It is only manners
Long Black Hour|P foefall>grow2:pow:6,hp3|He takes his hat off, and he counts to ten
Wreath for You|d r6 mark:3 slow.5:2 mp6 then>next15|He left the name off the card. You may write it in
Lead-Lined|P resist:cold:20 resist:negative:20 mdef+4|It keeps the weather out
Mound|b shield:2 def_up:3:.3 regen:2 mp8|He pulls it up over himself like a blanket
Six Feet of Persuasion|s x1 +28 r6 slow.6:2 low.4:1.3 mp10|He finds that people come round to it
Damp Gets Everywhere|s x.72 +20 r6 a1 cold wet.6:2 slow.4:2 mp9 then>!sip4|It gets in at the ears
Keeps the Register|P reap%5 foefall>mp4|Name, date, and what they were holding
Yew Tree Knows|s x.9 +24 l5 poison poison.6:3 root.3:1 mp11 fx:spikes:nature|It has had nothing to do for nine hundred years but learn poisons
Night Watchman|P night%10 first+1 trait:zoc|He makes tea at two, and at two each morning somebody down there coughs
Turf Closes|s x1.1 +30 r5 grave>x1.3 delay.25 mp11|You would never know. That is the beauty of turf
Borrows an Arm|P fresh%9 hit4>!dmg45:negative|He will put it back
Lych-Gate|g r4 ground:unholy:3 mp10 then>&ward_negative:3|They rest the coffin there a while. It is for the bearers. It is not for the coffin
Sleeps in the Family Plot|P regen%2 half>shield:1 hp%5|It is not his family. They are very good about it
Funeral Procession|s x1.1 +34 l6 fear.4:1 slow.6:2 mp16|It goes at a walk. It does not go round things
Fresh Grave, Open Invitation|s x1.35 +40 r6 exec.12 root.5:2 mp16|There is a lantern. There is a spade left standing. How thoughtful
Everybody Out|u sum:skeleton_warrior:3:6 r4 mp19 then>&atk_up:2|It is the last trumpet. It is a rehearsal
# ga_gravedigger school:necro dtype:blunt
Pit Trap, Occupied|s x1.1 +28 r6 root.7:2 bleed.5:3 mp9 fx:pit:earth|There is somebody in it already. He would be glad of the company
Blisters Gone to Leather|P atk%7 matk%7 hurt.25>hp3|He has dug nine hundred. He was in four of them
Heaps It on You|s x.9 +24 r6 a1 slow.7:2 def_down.6:2 mp8|A spadeful at a time
Strikes Something Hollow|P crit+5 hit5>!stun.4:1|Thud, thud, thud. Tock
Loose Earth|g r5 ground:brambles:4 mp7 then>!slow:1|You put your foot down, and it went on going
Straight-Sided and True|P rooted%14 acc+5|He uses a string and two pegs. He is not an animal
Takes Out the Prop|s x1.4 +42 r6 a2 stun.3:1 slow.6:2 mp16|He took out just the one prop
Up to the Neck in It|s x1.3 +38 r6 root:3 atk_down.7:3 mp14|So that you can still see who it is
Spade to the Temple|m x1.8 need:none blunt stun.5:1 root>x1.3 sp10|You were at just the right height
Nobody Buried Alone|P crowd%7 exploit%14 curse.35>!root:1|He puts them in with a friend, where there is a friend
What the Roots Found|s x1 +30 r6 steal.4 poison.6:3 mp11|It has been down there a while. It was hungry
Shored Up With Ribs|P taken%5 near.3>!bleed:2 def+4|You use what there is
Tunnels Under You|s x1.1 +28 behind blunt stun.35:1 r7 mp10|There was a molehill. There was a bigger one
Fills It In Again|h self x1.4 +30 matk then>def_up:3 mp9|The hole was in him
Digs in the Rain|P wade%16 resist:cold:15 resist:lightning:15|It is easier. It is also sadder. He does not mind either
# gw_lord_boneyard school:necro dtype:negative
Whole Acre Turns Over|s x1.8 +72 everyone blunt root.5:1 slow.7:2 mp27|It had been lying on that side for a long time
Bones Do the Digging Now|P summon%26 every4>sum:skeleton_warrior:4 grave%16|He sits on the wall, and he smokes
No Bottom to It|s x2.8 +110 r7 blunt exec.2 root>x1.3 mp24|He was going to put in a bottom. He got interested
Ossuary Walls|p a4 @def_up:5:.45 @shield:3 mp18 then>&steady|He is really very neat. Look at the pattern with the shins
Catacomb Opens|s x2 +85 a3 r8 blunt stun.35:1 then>ground:unholy:3 mp25|Mind the stairs. There are no stairs
Landowner|P grave%24 wall%14 def+6|It is a big estate. It is all in small pieces
Mausoleum, Falling|s x2.3 +92 later2 a3 r8 blunt stun.5:1 def_down.7:3 mp20|He sold it to you. You are stood in the delivery area
Lies Down in It Himself|b regen:3:.15 fortress:2 mp16 cd7 then>cool1|He tried it for size. He dropped off
Earth to Earth to Earth|s x1.4 +60 *2 r7 slow.6:2 delay.3 mp22|He repeats the bit that he likes
# ga_coffin_bearer school:martial res:sp
Lid as a Shield|b shield:2 def_up:3:.35 mp5 then>next15|Oak. Brass handles. Somebody paid for that
Swings the Whole Box|m x1.4 need:none a1 self blunt push1 many>next20|There is something loose in it
On His Shoulder|P def+4 fort+3 hp%4 tenacity%8|It is not heavy. He says that every time, in the same voice
Get In, Quickly|a r4 guarded:2 cleanse shield:2 mp7|Get in. No, do not lie down. Just crouch
Drops His End|m x1.2 need:none blunt slow.7:2 def_down.5:2|Sorry. Was that your foot? Were those your feet?
Handles, Six|P near.3>!slow:1 tenacity%14|He uses all of them. He would rather not say how
Slides It Along the Floor|m x1.5 need:none l4 blunt push2 many>!slow:2|It is polished underneath. You could say that it is what it is for
Shuts You In|m x1.4 need:none blunt root.7:2 silence.7:2 blind.5:2|Four nails. He does it in four
Air Holes|b regen:4:.08 fortress:1 mindward:4 mp11 then>keep1|He thought of everything. He had the time
Carried Better Men|P avenge%14 cover%8 matefall>shield:3|He does not say this to you. He says it to the box
Velvet Inside|P healed%16 start>shield:3 mdef+5|Plum. He did not choose it
Marches in Step|P moved3>def_up:2 pack%5|Left. And left. He is the only one here. He is still in step
Brass Corner, First|m x1.6 need:none pierce blunt bleed.6:3 crit12|They never look at the corners
Knock Twice for Yes|P hurt.25>!fear:1 thorns%10|Knock, knock
Puts It Down, Rolls His Neck|b atk_up:3:.35 haste:1 cleanse sp6 cd4|Now, then
# gw_last_pallbearer school:martial res:sp
Bears the Whole World Out|m x2.7 need:none a1 blunt stun.5:1 push3 sp21|It was a short service. It was a very large box
Sets It Down Between You|p a4 @guarded:3 @shield:4 mp18 then>taunt:2|There is one of him, and there is one of it. Nobody has ever got past the pair
Never Dropped One|P taken%9 cover%14 immune:slow|One. It was raining. He goes back every year
Carries You Off the Field|h revive.5 r3 sp18 uses2 matk then>~guarded:2|He did not have to measure you. He put you back down by the fire
Lid Off|s x2 +80 l6 negative fear.6:2 steal.3 mp22|You did want to know what was in there
Six Men's Work|P atk%12 hp%10 alone>atk_up:1|The others fell out along the way, a man at a time. The box still has to get there
It Was Empty|P undying low>fortress:1,hp15|Whose did you think that it was?
Last Slow March|d everyone slow:2 delay.3 atk_down.5:2 mp20|Everybody walks at his pace. It is only for the length of the road
Shuts the Lid on It|m x2.3 need:none exec.25 blunt silence:3 kill>&hp12 sp17|Quite gently
# ga_bell_toller school:necro dtype:sonic
One for the Man|s x1 +24 r6 stun.25:1 delay.2 mp7|You can feel it in your fillings
Tolls It Slowly|P every3>!dmg60:sonic mdef+3|There is a good long time between them. That is the worst of it
Hears It First|d r7 mark:3 fear.4:1 mp6 then>!late15|You looked round. Nobody else had
Rope Burns|P matk%6 cast3>cool1 fort+2|He has been pulling on it since the plague
Muffled Peal|d r6 a1 silence.6:2 atk_down.4:2 mp8|A leather cap on the clapper. It is a mark of respect. It is also a mark of something else
Nine Tailors|s x.24 +5 *6 r6 sonic crit>!stun:1 mp10|Three times three, for a man
Quarter Past the End|s x1.7 +50 later2 a1 r7 sonic stun.35:1 mp12|He looks at his watch. He looks at you
Cracks the Sky a Bit|s x1.3 +40 a2 r7 sonic def_down.6:3 mdef_down.6:3 mp15|It has a crack in it. So has the sky. He does not know which was first
Calls Them to Prayers|p a4 @atk_up:3 @haste:1 mp14 then>&cleanse|Up you get. It is only the living who are allowed to lie in
Every Hour Wounds|P dot%14 turn.35>!bleed:2 exploit%8|It is written round the dial
Ear to the Bronze|P foecast>next15,mp3 mpregen%2|It hums all of the time, if you know how to listen
Rung Backwards|s x1.05 +28 r7 dispel sonic then>copy mp10|It is an alarm. It is also very rude
Counts the Strokes|P study%9 blow6>!dmg90:sonic|Five. Do you know, he has lost his place. He had better start again
Curfew|d r7 slow.8:2 blind.5:2 night>!silence:1 mp9|Lamps out
Frog in the Belfry|h x1.2 +26 r5 then>~soon20 mp7|It is only small. It does its best. It is really quite uplifting
# gw_final_toll school:necro dtype:sonic
Twelfth Stroke|s x2.7 +108 r8 sonic exec.18 late>x1.35 mp24|You had been counting as well. You had hoped that you were wrong
Bell Heard in Every Country|s x1.8 +72 everyone sonic stun.25:1 delay.3 mp28|A woman in Arwintar put down her knitting
It Tolls for You|d r8 mark:4 def_down:4:.4 delay.6 then>!late25 mp15|You were advised not to ask
Hangs in the Air for Years|P echo%18 every3>nova45:sonic|You can hear it now, if you hold your breath
Quiet After the Bell|d everyone silence.8:2 fear.5:1 mp22 then>&soon15|It is much louder
Time's Own Undertaker|P first+1 fresh%14 at5>!dmg200:sonic,again|He is never late. He says that everybody else is always early
Bronze Heart|P matk%16 resist:sonic:60 hurt.3>nova30:sonic|He swallowed the clapper for a bet
Bring Out Your Dead|s x1.6 +65 a3 r8 sonic grave>x1.5 then>sum:skeleton_warrior:4 mp24|They were coming anyway
The Hour Is Struck|p a5 @haste:2 @empower:4:.35 mp24 then>cool1,&soon20|Now. No, now

# gb_hellfire_specialist school:martial res:sp need:gun
Grave Salt and Black Powder|r x1.1 fire burn.45:2 vs:undead:1.25|Three parts to one. He will not say of which
Sawn-Off Sermon|r x.8 a1 fire push1 need:gun|It is short, and everybody at the front gets something out of it
Chambers a Curse|r x1 negative def_down.5:2 mark.3:2|He whispers something down the barrel. It is not a nice thing
Heat in the Barrel|P blow3>next25 dtype:fire:6|He can light a cigar on it. He does not smoke
Ember Under the Tongue|P hit.35>!burn:2 resist:fire:15|It gives him something to say
Sulphur on the Fingers|P acc+5 dtype:fire:8|It does not come off. He has stopped minding
Shoots the Lantern|r x.85 a1 fire ground:fire:2 burn.4:2|It was a nice lantern
Salt Round|r x1 holy slow.6:2 vs:undead:1.4 silence.3:1|For ghosts, and for burglars
Kicks Like a Coffin Lid|r x1.15 push2 stun.25:1|He leans into it, as you would into weather
Devil's Own Eyesight|P far%5 night%8 acc+4|He traded something for it. He cannot now see what
Last Rites at Forty Paces|r x1.1 holy half>x1.3 kill>hp6|In nomine, and so on
Smoke From Both Nostrils|b hidden:1 empower:2:.2 then>ground:smoke:2 mp6|It is not the gun that is smoking
Phosphorous Grin|r x.95 fire blind.55:2 burn.5:3|It lights up the whole of his face from below. He has been told about it
Hot Brass Down the Collar|P crit>!burn:2 critdmg+15|Not his collar
Loads by Feel|P fresh%10 thrift%8 dry>sp30|In the dark. In the rain. In a coffin, once
Buckshot Benediction|r x.4 *4 fire crit8|Bless you. And you. And you. And, at the back, you
Dragon's Breath Cartridge|r x.95 cone3 fire burn.7:3 need:gun|It does exactly what it says on the box
Scorch Mark Shaped Like You|P exploit%12 dot%18 hit3>!burn:3|On the wall. It is a rather good likeness
Grave-Dirt Wadding|r x1.05 negative fester:2 grave>x1.3|He never uses paper. Paper is for the living
Two Taps and a Prayer|r x.75 *2 holy crit10 hit>mp3|The prayer goes in the middle. It is a short one
Powder Kept Dry in Hell|P opener%16 full>next15|It is about the only place that it is dry
Furnace, Door Open|r x1.2 a2 fire burn.6:3 push1 sp14|Mind yourself. It opens outward
Purgatory's Own Calibre|r x1.6 negative burn.6:3 ign.3 sp13|It is a very odd size. You can only get them in the one place
Everything Left in the Belt|r x.45 *5 fire hit>!burn:1 kill>free sp16|He does not like to carry them home
# ga_gravefire_gunslinger school:martial res:sp need:gun
Fans the Hammer|r x.48 *3 fire crit8 burn.4:2|It is bad for the gun. It is a good deal worse for you
Quick on the Draw, Slow to Bury|P first+1 opener%10 kill>ready|He has got to do both himself. There is only so much of him
Blue Flame, Low|b empower:3:.3 flameblade:3 quick cd4|It is the hot part. It does not look like much
Spins It Back Into Leather|P kill>cool1,eva_up:1 eva+4|He does practise. He would rather you did not mention it
Left Hand Knows|P two:1 crit+3|What the right hand is doing. It is doing the same thing
Crossfire of One|r x.65 *2 bounce2 fire|He is over there as well. In a manner of speaking
Six Little Hells|r x.36 *6 fire burn.25:2 sp15|There is one in each. They are quite cramped
Shoots the Hat First|r x1.35 crit20 fear.4:1 full>x1.2|So that you know that he can
Duel at the Stroke of It|r x1.75 lone>x1.35 sure|Ten paces. He counts them for you
Never Holsters It Hot|P blow4>soon25 dtype:fire:8|It ruins the trousers
Rolls Out of the Muzzle Flash|P dodge>next20 moved3>acc_up:1 eva+4|Where he was, there is a very bright light, and nobody
Bounces It Off the Bell|r x1.2 bounce1 sure slow.4:1 sonic|Dong
Spurs Strike Sparks|r x1.1 fire burn.5:2 then>stride2,slip3|He only wears them for the look of it, and for this
Smiles With the Gun|P crit>grow1:crit:8 miss>surecrit|The rest of his face does not move
Grave at Each Heel|P run%4 foefall>haste:1|He would sooner keep going
# gw_abyss_gunslinger school:martial res:sp need:gun
High Noon in the Underworld|r x2.8 sure crit25 lone>x1.3 sp20|It is always dark there. They ring a bell for it
Fastest Hand Never Buried|P two:1 fresh%16 crit+8|They did bury the rest of him
Seven Shots From a Six-Gun|r x.52 *7 fire crit10 sp22 then>sp15|He gets asked about it. He says to count again
Every Bullet a Little Soul|P blow3>!blast40:negative killsp%12|They do as they are told. They did not, in life
Draws From the Wrong Side of Death|r x2.3 negative fear.5:2 hid>x1.5 kill>again sp18|You shot first. That was what went wrong
Waltz of the Empties|r x.8 a3 self fire burn.6:3 kill>ready sp18|They come down round him like small brass rain, and he has not stopped turning
Nobody Beats the Flame|P first+1 opener%30 crit>!burn:3 acc+8|They have all had a go
Hangs Up His Shadow|b hidden:2 empower:3:.4 haste:2 then>surecrit mp15|On the hook by the door. It is resting. He is not
Sunset, Reloaded|P every4>free,surecrit reap%9 mp%6|He rides into it. He comes back out of it
# ga_hellmouth_gunner school:martial res:sp need:gun
Loads It With Teeth|r x1.15 cone3 pierce bleed.6:3|Whose, is a question that has come up
Shoulder Like an Anvil|P area%12 def+4|He puts the stock to it, and it is the wall that moves
Everybody in the Hall|r x.95 a2 fire burn.4:2 many>next20|He does not knock. He does not aim. There is not a lot of call for it
Blows the Door In, and the Wall|r x1.25 a1 blunt def_down.7:3 stun.25:1|He was told to go round to the front. This is the front, now
Close Enough to Smell It|P crowd%10 near>next20|Pepper. Sulphur. A bit of you
Reloads With Your Hand|m x1.1 need:none blunt steal.2 then>next30,free|You were not using it
Both Pits at Once|r x.9 *2 a1 fire ground:fire:2 sp13|One is the left barrel. The other is the reason that you do not ask about the left barrel
Cannon Off a Drowned Ship|r x1.8 a1 cold blunt push3 wet:2 sp12|It was only lying there. So was the ship
Hell Hath a Trigger Guard|b atk_up:3:.4 def_up:3:.3 then>ground:fire:2 cd5|It is mostly to stop the children getting at it
Doorway Is a Barrel|P area%18 pack%5|If you think about it. He thinks about it a lot
Ringing in Everybody's Ears|P crowd>!silence:1 area%8 shove>!stun.3:1|What? he says. What?
Iron Lungs, Lead Breakfast|P hp%8 taken%4 hurt.3>next15|He has it with a little mustard
Chimney, Swept|r x1.3 l5 fire burn.6:3 blind.4:2|From the inside. All at once
Hot Coals for a Bed|g r4 ground:fire:4 mp6 then>!burn:2|Do lie down
Recoil Does Half the Work|r x1.2 push2 then>slip3,next15|He is over there now. So are you, a bit
# gw_mouth_hell school:martial res:sp need:gun
Mouth of Hell, Say Ah|r x1.9 cone5 fire burn:3:12 fear.5:1 sp22|He could see all the way down. It wanted a dentist
Eight Bore, Nine Circles|P area%30 dtype:fire:14|They do not quite line up. He used a hammer
Levels the Chapel|r x2.4 a2 blunt stun.4:1 silence.7:2 sp21|He had asked them to stop singing
Everything on Fire but Him|P resist:fire:70 hit.4>!burn:3 hurt.3>ground:fire|He looks down, sometimes. No. Still not
Blunderbuss of the Apocalypse|r x.7 *4 a1 fire luck.6:1.7 sp24|There are four horsemen. There is one each
Point Blank, Point Taken|r x2.6 fire crowd>x1.35 lone>x1.2 exec.15 sp20|You had said that he would not dare
Opens His Coat|s x1.6 +60 everyone fire burn.6:3 mp24|It has been building up in there since Lent
Congregation of Splinters|r x1.2 bounce3 a1 pierce bleed.7:3 sp19|Let us stand. Let us all sit down again, quite suddenly
Breathes In Smoke, Out Men|P foefall>hp6,next20 killsp%14 atk%8|He coughs. It has got a belt buckle in it
# ga_cinder_marksman school:martial res:sp need:gun
Burns a Hole in the Fog|r x1.2 fire acc20 reveal mark.6:2|He just wanted to see
Breath Held Since Easter|P rooted%13 acc+6 critdmg+10|He forgets to start again. It has never seemed to matter
One Coal, Long Barrel|r x1.35 fire ign.35 burn.6:3|It has been in the grate since he set out
Wind, and What Is in It|P far%5 crit+3 eva+3|Woodsmoke. Rain. You had onions
Through the Keyhole, Through You|r x1.25 pierce l7 crit10|He did knock. You looked
Watches the Chimney|b acc_up:4:20 empower:3:.25 still then>surecrit cd4|You have to come out some time. You like toast
Coffin Plate, Read From a Mile|r x1.8 crit18 mark>x1.3 sure sp11|It has got your name on. He is just checking the spelling
Slow Fuse in the Lung|r x1.2 later1 fire a1 burn:3 stun.3:1 sp11|You will be all right for a minute
Cinders Know the Way|P crit>!burn:3 exploit%14|He only lets go of them
Second Shadow on the Hill|P step>slip3 trait:overwatch eva+4|Yours is the one in front
Grey Ghost, Red Dot|b hidden:2 eva_up:2:14 mp8 then>!mark:2|You have got something on your shirt
Silver Tracer|r x1.15 holy reveal def_down.6:3 vs:undead:1.4|So that the others can see where it is that you hurt
Heart, From Behind the Ribs|r x1.4 back.6 crit14 bleed.5:3|There is a gap. Fourth and fifth. He has measured
Church Spire, Good View|P far%4 finisher%14 night%8|He had to ask the bells to budge up
Eyelid on the Ironsight|P miss>surecrit study%7|He is not asleep
# gw_eye_judgment school:martial res:sp need:gun
Verdict From the Next Valley|r x3 pierce sure ign.5 exec.15 sp21|You will not hear it. You will hear about it
Eye Like a Furnace Door|P far%10 crit+10 critdmg+30|He keeps the other one shut, mostly. It is a kindness
Counts You, Then Subtracts|r x1.3 *3 bounce1 pierce crit12 sp21|There were four. Carry the one
Nowhere That Is Not in Range|P range+3 exploit%16 trait:overwatch|You might try being somebody else
Judged and Found in the Open|r x2.4 holy big>x1.4 mark:3 fear.4:1 sp18|There was cover. It was just over there
Ash Where the Bullet Went|r x2.2 l9 fire burn:3:12 ground:fire:2 sp20|It is quite easy to follow. It goes all the way back to him
Blinks Once a Century|P rooted%26 at3>next80 still>next25|He did it on the Tuesday. You missed it
Weighs You by Your Silhouette|d r9 mark:4 def_down:4:.4 slow.6:2 then>surecrit mp12|A little light. It will be the conscience
Pulls the Thread of Smoke|P kill>ready reap%10 crit>mp5,sp5|And you come along with it, on the other end

# rb_dhampir school:racial res:sp
Neither One Thing|P hp%4 mp%4 resist:negative:10|He gets invited to neither lot's weddings
Teeth, Kept Behind the Lips|m x1.05 need:none slash steal.3 bleed.4:2 then>!fear.3:1|He smiles with his mouth shut. You have not been asked what you think of that
Heard You on the Stairs|P eva+4 first+1|The fourth one creaks. You also have a cold
Half His Father's Strength|P atk%6 crit>push1|It is the half that lifts things
Half His Mother's Patience|P fort+3 mdef+3 cursed.3>cleanse|It is the half that has let you live so far
Quick Between Two Lamps|b haste:1 eva_up:2:16 mp6 then>cool1|He is not in the dark. He is just a bit further on than you were looking
Skin Closes Like a Book|P regen%1.5 low>regen:3:.07|Quietly. He has marked the page
Red in the Whites of Them|d r5 fear.45:1 slow.4:2 mp5 night>!atk_down:2|He took the shades off. It is not a threat. It is only what they are like
Jumps the Whole Street|m x1.15 need:none c6 blunt then>eva_up:1|He was on that roof. This is a different one
Walks at Noon|P resist:holy:15 resist:fire:10|He gets a bit pink across the nose
Old Before the Bridge Was|P study%5 tenacity%12|He remembers the river
Blood Calls Across the Room|s x.7 +16 r6 slash steal.35 matk mp7|It leans toward him a little, in the glass
Claws, When Pressed|m x.65 need:none *2 slash crit10 me>x1.3|He bites them down. They are always back by the evening
Holds Himself Back|P def+3 low>rage:3|With both hands
Holds Himself Back Less|P laststand%14 crit+3 tenacity%8|With one
Up the Wall and Over|s blink4 @eva_up:2:15 mp6|He never has cared for front doors
Bats, a Few|s x.4 +8 *3 r6 bleed.3:2 blind.25:1 mp8|He does not turn into them. They are just fond of him
Mirror Shows Half|P dodge>next15 miss>eva_up:1|The left half. He has to shave from memory
Long Night, Light Sleeper|P night%10 start>acc_up:2 mpregen%1|He sleeps in the chair, with his boots on, in the direction of the door
Feeds, and Does Not Kill|m x1.2 need:none steal.55 sleep.3:2 then>cleanse|You will wake up under a blanket, with a biscuit beside you
Bears the Cross, Blistering|P resist:holy:25 dtype:holy:7|It is a small one. There is a scar in the shape of it
Both Halves Agree|b atk_up:3:.3 regen:3:.06 mp11 then>ready|It is a rare thing. Do take a step back
Wolf at the Edge of Him|m x1.5 need:none slash bleed.6:3 fear.35:1 half>x1.25 sp11|You saw it for a moment. It saw you for rather longer
Not His Father|P kill>cleanse,hp5 proud%10 mdef+4|He says it out loud, now and then, in empty houses
# ra_daywalker school:racial res:sp
Sun on His Shoulders|P dtype:holy:9 mdef+3 full>regen:1|It hurts a little. He stands in it on purpose
Shade From the Brim|P resist:holy:20 resist:fire:12 eva+4|It is a very good hat
Noon Is Nobody's Friend|m x1.25 need:none holy blind.5:2 night>x.9|There are no shadows to stand in. He has looked
Kindness, Out of Practice|h x1.3 +24 r4 matk cleanse mp7 then>~regen:2|He pats you on the shoulder. It is like being patted by a gate
Opens the Curtains|s x1 +26 a2 r6 holy vs:undead:1.5 blind.4:1 mp11|Oh, he says. Were you asleep?
Human, on His Mother's Side|P mended>next20 healed%14 cha+1|She had a laugh that you could hear from the well
Stands Between|a r5 guarded:2 def_up:2 then>taunt:1 mp6|They were ordinary people. It has always seemed to him enough of a reason
Hand on the Cross, Smoking|m x1.7 need:none holy hp.05 burn.5:3 vs:undead:1.4 vs:demon:1.3|He does not let go of it. He does not let go of you, either
Freckles by August|P taken%5 every3>cleanse|It only took three hundred summers
Daylight Robbery|m x1.4 need:none holy then>rob,hp5|You had a very nice blessing on you
Knows What Bread Is For|P regen%2 mate.3>~hp3|It is for sharing. She was quite clear about that
Honest Work|P skill%9 rooted%8|He has mended the fence. He killed the thing that broke it. He mended the fence first
Shadow Falls the Right Way|P crit>!blind:1 acc+6 resist:negative:15|He checks it, every morning, against the wall
Walks Them Home|p a3 @mindward:3 @haste:1 @ward_negative:3 mp9|It was on his way. It is always on his way
Long Shadows, Short Tempers|m x1.35 need:none c5 holy push2 late>x1.25|It is getting on for evening, and he had said that he would be done by evening
# rw_child_dawn school:racial res:sp
Child of the Dawn|b regen:4:.1 ward_holy:4 atk_up:4:.35 then>purge mp16|It came up over the hill, and for once it did not mind him
Mother's Half Wins|P healed%22 undying resist:holy:35|She would have said that it was never in doubt
Sunrise, Both Barrels|r x2.3 a1 holy blind.6:2 vs:undead:1.5 sp19|He turned round so that he should have it at his back
Every Window in the Village|p a5 @regen:4:.06 @shield:3 @mindward:4 mp20 then>&cleanse|One lamp, and then the next, and then all of them. He stood out in the road, and looked
No Night Lasts|P every4>purge,&hp6 tenacity%22|He has waited for the end of a hundred thousand of them
Casts a Shadow Like Anyone|P dtype:holy:18 crit+7 taken%6|He is stupidly proud of it
Light That Knows Him|m x2.6 need:none holy exec.15 vs:demon:1.4 vs:undead:1.4 sp19 hit>hp8|It asked after his mother
Puts Down the Night|s x1.8 +70 everyone holy atk_down.6:3 then>&acc_up:3 mp26|Like a man setting down a heavy case, just inside his own front door
Breakfast, With People|P pack%8 inspire%12 mend>next20|Somebody passed him the butter. He did not know where to look
# ra_half_blood school:racial res:sp
Family Ring, Worn Inward|P cha+2 matk%8 atk%5|He keeps the crest against the palm. It still opens doors
You Will Bow|d r6 root.5:1 then>strip mp7|It is only the voice. His father had it, too
Cloak of Old Red|b shield:3 eva_up:2:12 mp7 then>next15|It came with the title. He sold the castle. He kept the cloak
Portrait's Eyes|d r6 fear.5:2 mark.6:3 then>close3 mp7|They follow you round the room. So does he
Drinks From the Good Glass|h self x1.4 +28 matk then>atk_up:2 mp8|You are what is in it
Rank Will Tell|P big%12 proud%8|He did not mean to stand like that. It is how he was taught to stand
Swarm of Relations|s x.34 +10 *5 r7 slash steal.2 bleed.3:2 mp14|They have come about the will
Commands the Lesser Dead|s x1.1 +30 r6 a1 slow.7:2 vs:undead:1.6 root.4:1 mp12|He said "sit". He was rather hoping that they would not
Dinner Is Served|m x1.7 need:none steal.5 low.4:1.4 kill>shield:2|And you came dressed for it
Cold Blue Blood|P resist:cold:25 taken%4 spelled.3>copy|It is quite a short family tree. It goes round, a bit
Inherits the Temper|P hurt.3>atk_up:2 critdmg+18|There is a dent in the panelling, from the last one
Old Tongue, One Word|d r7 silence.7:2 mdef_down.7:3 mp9 then>!sip6|He will not tell you what it means. You will find it in the morning, in your own handwriting
Drawing-Room Manners, Dungeon Hands|P acc+5 near.3>!root:1 counter%14|Do sit down
Dust Sheets Off|P opener%14 start>haste:1,empower:2|It has all been waiting, just as he had left it
Lets the Portcullis Down|b fortress:1 taunt:2 then>&shield:2 cd4|He pulled a lever. He had forgotten that there was a lever
# rw_scarlet_heir school:racial res:sp
Crown He Will Not Wear|P matk%14 atk%12 cha+3 proud%14|It is in a hatbox. It is in the lake
Scarlet Court Assembles|s x1.7 +68 everyone slash bleed.6:3:8 steal.15 mp28|None of them has been alive for years. They have all brought wine
Father's Own Voice|d everyone fear.6:2 mp22 then>late25|He hates that he can do it
House Red|h self x2.2 +60 matk cleanall then>empower:3 mp17|It is a very old house
Throne of Somebody Else's Bones|P big%22 wall%12 thorns%16|It came with the room. It is not comfortable
Uncrowned|m x2.6 need:none slash steal.5 big>x1.35 sp20|He took it off you. He handed it to a boy who was passing, with a goose
Last of the Line|P lone%26 undying|He means to see to that
Thousand-Year Lease|P mpregen%4 regen%3 killsp%10|There is a clause about the soul. He had it struck out
Red Carpet|s x2 +85 l8 slash bleed:4:9 slow.7:2 mp23|It unrolls. You go with it
# ra_night_huntsman school:racial res:sp
Smells You From the Road|P exploit%10 first+1 start>!mark:2|Wet dog. Old fear. A very cheap soap
Shape Low to the Ground|b hidden:1 eva_up:2:14 then>stride2,next15 mp7|You thought that it was a dog. You called it over
Pounces Off the Gallows|m x1.3 need:none c6 slash bleed.5:3 crit8|It is a good height, and nobody else was using it
Night Eyes, Day Coat|P night%14 trait:highground crit+3|He can read by the light of one star. It is generally a disappointing book
Two Hundred Winters' Scars|P taken%4 critted>def_up:2 hp%5|He has one for each. He was careless in the 'sixties
Snaps the Lantern Out|d r6 blind.8:2 slow.4:1 mp6 then>hidden:1|Now you are in his house
Runs You to Ground|m x1.6 need:none c8 slash run>x1.35 slow.6:2|You went a long way. You went in a circle. He had sat down
Bite on the Run|m x.8 need:none *2 steal.35 bleed.5:3 then>slip3|You will feel it when you stop. Do not stop
Wolves Owe Him One|u sum:wolf:3:6 r3 mp13 then>&grow8:crit:1|It was a thorn. It was a very large paw
Lets You Get a Start|P run%5 far%4 first+1|He is a sportsman. He has a sandwich
Scars Itch Before Rain|P dodge>soon15 spelled.35>eva_up:2|And before arrows
Drops From the Eaves|m x1.4 need:none behind blunt stun.35:1|You looked left. You looked right
Trophy Wall, Bare|P kill>grow2:atk:6 finisher%10|He never keeps anything. He remembers where each one would go
Howl He Did Not Mean To|d a2 self fear.5:2 mp9 then>atk_up:2|It got out. He coughs, and does up a button
Old Trapper's Trick|g r4 ground:brambles:3 mp6 then>!root:1|A bit of wire. A bent tree. The very worst part of a Tuesday
# rw_immortal_huntsman school:racial res:sp
The Hunt Does Not End|P reap%11 kill>again hp%8|He has outlived the deer, and the forest, and the man who owned them
Moon Behind His Hat|b atk_up:4:.4 haste:3 then>surecrit night>&atk_up:3 mp16|It sat down there of its own accord
Every Road Leads Past Him|m x2.4 need:none c9 slash slow.8:2 mark>x1.35 sp19|You took the other fork. So had he
Prey, It Turns Out|d r8 fear.7:2 mark:4 mp15 then>surecrit|You had thought that it was the other way about
Runs With What Is Left|u sum:wolf:4:8 r4 mp20 then>&grow3:atk:3|There used to be forty men, and a horn
Teeth in the Tree Line|s x1.7 +68 a3 r8 slash bleed:4:9 fear.4:1 mp24|There were two eyes. Then there were a lot of eyes
Longest Chase on Record|P run%8 study%12 momentum%4|He was a boy when he started. So was it
Nothing Left but the Following|P tenacity%24 low>haste:3,regen:3 crit+8|He has put down the horn, and the map, and most of the reasons
Bows to the Stag|m x2.8 need:none exec.22 lone>x1.3 kill>&hp10 sp20|And then he does it. And then he bows again
`;
