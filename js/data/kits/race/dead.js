// What a skeleton, a zombie and a ghost learn in the sixteen base classes that nobody else does (data/racekits.js):
// four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# skeleton
martial
Elbow, All Point|m x1.1 pierce crit12 clean>!bleed:2|There is nothing on it to soften it
Nothing Left to Bruise|P taken%4 immune:bleed|You go for the kidneys. There are no kidneys
Falls Apart on Purpose|P when:unarmed dodge>dmg25:blunt eva+3|Most of you was over here. One of the hands was over there
Two Hundred and Six|m x.5 *6 blunt mark.3:2|One for each of them, but you do the small ones together
ranger
Shoots a Rib|r x1.05 pierce hp.03 miss>free|You have got a couple of dozen. You can always go and pick it up again
Hollow Eyes, Good Eyes|P acc+3 immune:blind crit+2|There is nothing in there to get dust in
Steady as a Gravestone|P far%3 still>acc_up:1:10 tenacity%8|You have not got a pulse to put you off
Volley From the Ossuary|r x1.2 a2 pierce grave>x1.4 slow.35:2|All of the lads gave something
knight
Rattle of Old Plate|m x1.1 blunt fear.2:1 @def_up:1|It is quite a big suit. There is a lot of room to rattle in
Vow Outlasted the Vower|P def+2 tenacity%12 matefall>def_up:2|You cannot remember who it was that you promised. You remember what
Ribs Like a Portcullis|P resist:pierce:20 near.25>shield:1|They put the spear through, and it is stuck there now, and it is yours
Dead Man's Watch|m x1.7 a1 self negative @fortress:1 grave>&shield:2|Nobody has come to relieve you. It has been four hundred years
warrior
Thigh-Bone Club|m x1.35 blunt stun.12:1 grave>x1.2|It is a good length for it. It is not one of yours
Lighter Without the Meat|P eva+3 move+1 atk%3|You used to get out of breath on the stairs
Grins Through It|P laststand%12 near.2>!fear:1|You could not stop if you wanted to
Army of One Pile|m x1.8 a1 blunt kill>rise:skeleton:4 hit>!slow:1|You kick it, and it gets up, and there is more of it than you thought
swordsman
Rusted Edge, Clean Cut|m x1.2 fester.4:3 crit10|It has been in the ground as long as you have
Drills Without Sleep|P when:sword acc+5 every4>next25|Left foot. Right foot. It is three in the morning. Left foot
Blade Between the Ribs|P when:sword counter%10 resist:slash:15|You let it go in, and you turn, and it is out of their hand
Reaper's Second Cousin|m x2.3 negative low.35:1.3 crit15|You are not in the family business. You do help out at weekends
lancer
Bone-Dry Thrust|m x1.3 r2 pierce acc6 steel>x1.2|There is a small click at the end of it
Set and Forgotten|P when:pole def+2 still>ward_pierce:1,next10|They left you there to guard a door. The door has gone
Wind Goes Through You|P when:pole eva+4 far.35>next15|It whistles a bit, on the way
Fence of the Fallen|m x1.6 r2 a1 pierce root.35:1 kill>!ground:brambles:2|You plant them in a row, points up, and you stand behind it with your chin on your hand
thief
Finger in the Lock|m x1.05 need:edged pierce steal hit>free|It is a very thin one. You get it back when you have done
Plays Dead, With Practice|P low>hidden:2 crit+3|Somebody even said a few words
No Footprint, No Shadow, No Meat|P eva+3 start>hidden:1|There was a clicking on the stairs. It was only the stairs
Under the Floorboards All Along|m x2.1 need:edged behind fear.3:1 hid>x1.3|They had always said that the house was damp
arcane
Cold Light in the Skull|s x.8 +6 r6 cold mdef_down.3:2 night>&mp3|There are two of them, and they are blue, and they have looked round
Forgot to Stop Studying|P int+1 mpregen%1 mp%4|You did notice that your tea had gone cold. That was some time ago
Marrow Turned to Ink|P matk%6 thrift%5 matefall>mp10|You have written on the inside of your own arm
Last Lecture|s x1.6 +30 r7 a1 arcane silence.3:1 late>x1.35|The hall is empty. You have got to slide sixty of nine hundred
black
Knucklebone Hex|s x.75 +6 r6 negative luck1.35:.9 mark.25:2|You throw five of them. They have all come up as you
Colleagues in the Crypt|P summon%12 call>shield:1|That one was a baker. That one was a bishop. They do get on
Death Is a Technicality|P matk%5 regen%1 cursed.3>pass|There was some paperwork. You did not fill it in
Everybody Up|u sum:skeleton_warrior:2:6 then>&atk_up:2,&steady|It is a very big churchyard. There is a bit of a queue to get out
red
Frost on the Bone|m x1.15 cold mp slow.35:2 full>x1.15|You have not been warm for a while, and you do not see why they should be
Unlearned Nothing|P int+1 def+1 cast3>def_up:1|The flesh was weak. The syllabus was not
Two Empty Hands|P matk%5 atk%4 resist:cold:20|They are full of something. It is only that you can see through it
Danse Macabre|m x.7 *4 negative mp then>eva_up:2 grave>x1.2|Take your partner. No, that is his leg. Take the rest of him
cleric
Bandage Round a Bone|h x.7 +8 r4 none then>~ward_slash:2|You never could see the point of them. You are very good at them
Bless This Dust|P heal%6 mdef+2 foefall>&shield:1|You were going to be ashes. You have stayed at dust
Prays in an Empty Church|P heal%5 alone>mp6 still>mp3|You do both of the parts. You do the coughing as well
Rise, It Is Only Morning|h x.55 +18 self a3 none grave>&next25 then>&steady|They were lying down. They have thought better of it
druid
Root Through the Eye Socket|s x.8 +6 r5 pierce bleed.3:2 grave>!root:1|It came up in the spring, and you did not like to disturb it
Bones Make Good Soil|P natk%5 foefall>grow2:pow:5|There were never such roses
Nest in the Ribcage|P natk%4 eva+2 mended>mp5|They are wrens. You walk very carefully until June
Winter Has No Skin|s x1.3 +26 r6 a2 cold slow.6:2 frozen.15:1 slow>x1.2|It is only the shape of the thing that is left, and it is walking about
seer
Skull on the Desk|s x.75 +7 r6 negative sure mark>mp5|It is not a skull on a desk. It is you, having a sit down
Already Been to the End|P mdef+3 finisher%7|It ends like this. It ends quite like this
Hourglass With No Sand|P first+1 miss>soon20 matk%2|You have finished yours. You can look after theirs
Your Own Grave, From Above|s x1.8 +28 r7 negative fear.4:2 low.4:1.25|There is your name, and there is a date, and there are two people, and one of them has an umbrella
bard
Xylophone, Technically|s x.45 +3 *3 r5 blunt atk_down.2:2|You play it with your own fingers, on your own chest. It is a good trick, and there is only the one
No Lungs, No Rests|P pres%5 every2>mp4,sp3|You have never once had to stop for a breath
Gallows Humour|P pres%5 critted>&next15|They were good about it, really. They gave you plenty of rope
Hornpipe at the Lychgate|p a4 haste:1 def_up:3 grave>&haste:1|The whole of the churchyard has got its boots off
alchemist
Bone-Meal Bomb|s x.8 +7 r5 blunt sp blind.4:2 clean>!slow:1|It is very good for roses. It is not very good for eyes
Does Not Need the Mask|P immune:poison dot%8 int+1|You breathe in. You remember that you do not
Pickled Something|P thrift%6 curse.25>!fester:2|There is no label on it. It has waved at you, once
Everlasting Draught|b regen:4:.06 shield1:2 ward_holy:3|You tip it up, and it goes straight down on to the carpet, and it has worked
engineer
Spare Part|r x1.05 blunt def_down.3:2 hp.03|It is a shin. You have been meaning to replace it
Hinges Instead of Knees|P dex+1 eva+2 moved3>shield:1|They only want a drop of oil in the winter
Wired Together|P def+2 low>regen:3 fort+2|There is copper all through it, and it is mostly holding
Catapult Full of Cousins|s x1.3 +30 r7 a1 blunt kill>rise:skeleton:3 stun.15:1|They wanted to help. They love an outing

# zombie
martial
Falls On You Slowly|m x1.15 blunt slow.4:2 fester.2:2|You can see it coming. You can see it coming for quite some time
Does Not Feel That|P hp%6 hurt.2>next20|You hit it. It looked down to see what you had hit
Arm Came Off, Carried On|P when:unarmed low>atk_up:3,hp10 dmg+1|It picked it up, and it used it
Pile of the Dead|m x1.9 a1 blunt fester.5:3 crowd>hp8|There was somebody at the bottom of it. There still is
ranger
Shoots Where You Were|r x1.15 fester.45:3 slow>x1.25|It will get there. You will have stopped by then
Never Stops Following|P acc+3 regen%1 turn.25>stride1|You ran for the whole of the night. It walked
One Good Eye|P crit+4 miss>grow3:acc:5|The other one is in a pocket, somewhere
Arrows Still in It|r x.6 *4 fester.3:3 me>x1.3|Every one of them was somebody else's. It pulls them out as it needs them
knight
Shield Arm Will Not Let Go|m x1.05 blunt root.2:1 @def_up:2|They tried to get it off, for the burial
Armour Rusted Shut|P def+3 resist:slash:10 armour|It would be more trouble to take it off
Stands Where It Was Left|P when:armoured still>hp3 taken%3|Somebody said wait here. Nobody has said anything since
Door Held Shut by the Dead|b fortress:2 regen:2:.08 then>!slow:1,taunt:1|There is a hand between the boards. It is not trying to get in. It is holding it
warrior
Swing, Miss, Swing Again|m x1.4 acc-4 miss>soon40|It does not get cross about it
Meat Is Only Meat|P hp%7 killheal%6 healed%6|It has got some new bits, since you saw it last
Rot Sets In|P atk%4 hit.25>!fester:2|It is on the blade. It is on the handle as well
Gets Up Again, Angrier|m x2.2 blunt fester1:3 grave>x1.2 kill>hp12|It was a very good funeral. It was quite spoilt
swordsman
Forgets the Rest of the Form|m x1.35 slash fester.35:3 miss>next30|There were eight steps, and it does the first one again, and then the first one again
Grip of the Grave|P when:sword tenacity%12 dmg+1|You would have to bury it with the thing
Cannot Be Parried by Reason|P when:sword ign%7 hurt.2>!slow:1|You put your sword in the way. It walked along your sword
Long, Slow Beheading|m x2.4 acc-4 slow>x1.35 low.3:1.3|You will have time to say something. People mostly do not think of anything good
lancer
Leans On It|m x1.3 r2 pierce fester.35:2 root>x1.2|It has put its whole weight on, and it has just gone to sleep there
Walks Up the Spear|P when:pole near.3>hp3 hp%4|You had it on the end of the thing. You did not have it on the end of the thing for long
Grave-Digger's Shoulders|P when:pole atk%4 grave%7|It has not forgotten how deep
Pitchforks, From the Other Side|m x1.7 r2 a1 fester.6:3 fester>x1.25|There was a mob. It has joined the mob. The mob has joined it
thief
Bites the Hand That Digs|m x1.1 need:edged fester.4:3 ill>x1.15|You were only reaching in for the ring
Smell Goes in First|P eva+2 step.35>!atk_down:2|You think that it is the drains
Nobody Robs the Dead|P crit+3 near.25>coin6 fort+2|Somebody did try. That is whose hand that is
Hand Out of the Grave|m x1.9 need:edged root.5:1 clean>x1.25 then>!fear:1|There were flowers on it. They have gone flying
arcane
Spell Said Backwards|s x.8 +7 r5 poison fester.35:3 delay.15|It was going the wrong way, and it got there all the same
Brain, Mostly|P int+1 hp%5 miss>mp10|It is about two thirds. It is the good two thirds
One Idea at a Time|P matk%6 study%5|There is a candle. There is still a candle
Swamp Gas, Lit|s x1.4 +30 r5 a2 fire poison.5:3 fester>x1.25|It had been building up
black
Breath of the Vault|s x.7 +6 cone3 poison fester.45:3|It has been shut up in there with a bishop
Shares Its Condition|P ail%7 hurt.25>!poison:2|It is ever so easy to catch
Slow Curse, Sure Curse|P ailturns+1 dot%6 hp%4|There is no hurry. It is a thing that it knows about
The Whole Village Got Up|u sum:zombie:3:6 then>!fester:2,&regen:2|There is the postman. There is your aunt
red
Burns While It Walks|m x1.2 fire mp burn.35:2 me>x1.3|It is alight. It has not brought it up
Stitched From Two Students|P matk%4 atk%4 miss>next15|One of them did the arm-work, and one of them did the reading, and they argue
Forgets to Fall Over|P matelow>shield:1 laststand%8 def+1|There were some rules about it, and it was not listening
Pyre That Fights Back|m x1.8 a1 fire mp burn.6:3 hp.06 grave>rage:2|They lit it. That was the first mistake. It was the last, as well
cleric
Sews It Back On|h x.8 +7 r2 none then>~def_up:2|It is a bit to the left of where it was, and the thumb is on the other side
Patience of Graves|P heal%6 regen%1 every4>&hp3|There is a lady who comes on Sundays. It listens
Cold Comfort|P heal%5 mdef+2 mend>~ward_cold:2|It pats you, on the head, three times, quite hard
Nobody Stays Down Here|h x.6 +18 r5 a2 none me>&hp8 then>&regen:3|It has got you by the collar. It is only that it is lifting you up
druid
Throws the Compost|s x.8 +6 r5 poison poison.4:3 fester>!slow:2|It is warm, and there is something living in it. There is something not living in it
Mushrooms on the Shoulder|P natk%5 near.25>!sleep:1 hp%3|They are quite pretty. There is one that only comes out at night
Fed the Orchard|P heal%4 natk%4 kill>&regen:1|They were the best plums in the county, and nobody liked to say why
Marsh That Remembers Drowning|s x1.2 +28 r6 a2 poison root.4:1 poison.5:3 then>&hp5|It is only knee deep. It is always only knee deep
seer
Looks at You Too Long|s x.75 +7 r5 negative slow.3:2 mark.3:2|It has got its mouth a little bit open
Died of It Once|P mdef+2 critted>grow8:def:4 fort+1|It is not going to be caught out by a staircase again
Knows That Smell|P acc+2 mdef+2 curse>next10|That is tomorrow. It smells just like that
What the Worms Said|s x1.6 +30 r6 acid def_down.5:3 fester.5:3 then>free|They go everywhere. They hear all sorts of things
bard
Moan in a Minor Key|s x.8 +6 self a2 atk_down.35:2 lone>!fear:1|There is only one word in it, and it is not a very nice word
Groan Along If You Know It|P pres%5 hp%4 matefall>&regen:1|Everybody knows it
Shuffles in Three-Four Time|P pres%5 step>!slow:1|There is a step, and there is a drag, and there is a bit of a wait for the other foot
March of the Unburied|p a4 regen:4 def_up:2 then>&steady,!slow:1|It is a very slow march. Nobody has ever stopped it
alchemist
Cough in a Jar|s x.8 +7 r5 poison sp fester.4:3 ill>x1.2|Take the lid off. Stand on the side that I am not standing on
Test Subject and Scientist|P hp%5 cursed>grow3:atk:4 int+1|It writes down what happened. What happened was, it died
Better With Age|P dot%7 mended>&hp3 hp%2|It has gone off. That is how you know that it is ready
Plague Year|s x1.2 +28 r6 a2 poison poison.5:4 fester.6:4 then>next20|It began with a cough, in one house, in one jar
engineer
Bolt Through the Neck|m x1.2 lightning need:none sp stun.12:1 @regen:1|There is one on each side, for the sake of the symmetry
Replaced That Bit With Wood|P def+2 low>def_up:3 hp%3|It has got a very nice table leg on
Runs on Lightning|P resist:lightning:30 spelled>haste:1 dtype:lightning:4|There was a storm, and there was a kite, and there was a big lever
Wheelbarrow of Arms|r x.75 *3 blunt fester.3:2 hit.3>!root:1|Some of them take hold. That was not in the plans, but it was left in

# ghost
martial
Hand Through the Chest|m x1.05 cold ign.35 mp need:none|You feel it go by, like somebody walking behind you with a tray
Not Really Standing There|P eva+5 near.2>!mdef_down:2|You have hit the wall. It was a very good hit
Memory of a Fist|P when:unarmed dtype:cold:8 crit+3|There is not any hand. There is only how it used to feel
A Hundred Slammed Doors|m x.45 *7 blunt fear.15:1|Every one of them, all the way down to the cellar, and then all the way back up
ranger
Arrow That Was Fired Long Ago|r x1.05 ign.25 cold night>x1.2|It went by you when you were a child. It has come round again
Drifts Off the Line|P eva+4 far.35>eva_up:1:10|You saw it at the end of the avenue. You saw it at the other end of the avenue
Lonely Watch|P far%3 alone>acc_up:1,mdef_up:1|There is a light, on the tower. There is not a tower
The Ghost of Every Arrow|r x1.3 a2 cold ign.4 slow.4:2 clean>!fear:1|There was a battle in this field, and it is still coming down
knight
Empty Helm, Bowing|m x1.1 cold taunt.35:2 @eva_up:1|It bows. There is nobody in it, and it bows very well
Armour Walks By Itself|P def+2 eva+2 critted>eva_up:1|It goes along the gallery at ten, and it comes back at two
Swears It on Your Grave|P mdef+3 matefall>&ward_negative:2,&steady|It was your grave. It was a good oath, though
Sir Nobody's Last Stand|m x1.6 a1 self negative ign.3 @hidden:1 grave>x1.3|There is a brass of it, in the church. The face has been worn away
warrior
Cold Spot With an Axe|m x1.25 cold slow.35:2 clean>x1.15|You can see your breath, and then you see the other thing
Rage Has No Body|P atk%5 resist:blunt:15 hurt.15>!mdef_down:1|It is what was left when all the rest of it had gone
Throws the Furniture|P atk%4 every3>nova25:blunt|There goes the dresser
Slaughter, Repeated Nightly|m x1.8 a1 slash night>x1.3 kill>ready|It does it again at midnight. You can set your clock by it
swordsman
Blade You Can See Through|m x1.2 cold ign.25 crit8|You could read a letter through it
Parries With Regret|P when:sword counter%9 counter>!slow:1 eva+2|You ought to have married that girl. Mind your left side
Unfinished Duel|P when:sword duel%7 low>eva_up:2,surecrit|You were on nine all, and it was raining
The Same Cut, Forever|m x1.3 *2 cold ign.2 then>ready|It is the one that killed you. You have got rather good at it
lancer
Pike Through the Wall|m x1.15 l3 cold ign.3|It came out of the wallpaper
Sentry of No Gate|P when:pole eva+3 still>ward_blunt:1,mp3|There was a gate. There was a town
Passes Through the Rank|P when:pole ign%8 moved3>eva_up:1|The front row felt it, and then the second row felt it
Regiment in the Fog|m x1.5 r3 a1 cold fear.35:1 then>&hidden:1|You can hear the drum. You can very nearly see the drum
thief
Hand in Your Pocket, No Hand|m x.95 need:edged cold steal hit>sip4|You only notice that your keys are cold
Walks Out Through the Vault|P eva+3 trait:slippery kill>eva_up:2|It was still locked, in the morning. It had been locked the whole of the time
Hides in the Portrait|P still>hidden:1,mp3 crit+2|It is the one on the stairs. Its eyes were blue yesterday
Steals the Breath|m x1.8 need:edged behind cold silence.5:2 mpsteal.2|There was a candle by the bed. It went out first
arcane
Chalk Moves by Itself|s x.75 +7 r7 arcane sure silence>x1.3|It is writing something. It has got as far as your name
Lingers in the Library|P matk%4 eva+2 every3>mp5|It turns down the corners of the pages. The librarians have complained
Forgotten Formula|P matk%5 ign%5 cursed>eva_up:1|Everybody else who knew it is dead as well
Cold Equations|s x1.6 +30 r7 cold ign.3 mdef_down.5:3 slow>x1.2|It all comes out to nought
black
Breath on the Neck|s x.75 +6 r6 cold fear.15:1 lone>x1.25|You are on your own in here. You had been quite sure of it
Grudge Keeps You Here|P matk%5 hurt.3>grow2:pow:5|It is only the one thing. It was about a fence
Whole House Is Yours|P ail%7 step.35>!mark:1|You know which of the floorboards. You are which of the floorboards
Séance Gone Wrong|s x1.4 +28 r6 a2 negative silence.35:1 fear.4:2 then>sum:wraith:3|They had only wanted to ask about the will
red
Will-o'-Wisp Riposte|m x1.1 fire mp blind.3:2 @eva_up:1|You followed it. You had been told about following it
Half in Each World|P matk%4 atk%4 dodge>free|The left foot is on the carpet. The right foot is in the snow
Pale Fire Method|P int+1 spelled>eva_up:1,mp4|It is blue, and it does not warm the kettle
Duel in the Mirror|m x1.6 cold mp ign.3 then>sum:mirror_self:2 blind>x1.25|You are fencing with it. You put down your sword, and it does not
cleric
Hand You Cannot Feel|h x.7 +8 r6 none then>~eva_up:2|It is only a draught, but it does take the fever down
Still Says Grace|P heal%6 eva+2 mdef+1|There is one more place laid than there are people
Unfinished Prayer|P heal%5 low>&hp8,&shield:1|You had got as far as and deliver us
Those Who Went Before|h x.55 +18 self a3 none then>&ward_negative:3,&eva_up:2|They are all standing round the bed. They have come rather a long way
druid
Grave-Mist|s x.75 +6 r6 a1 cold slow.3:2 blind.25:1|It comes up from the river, and it stops at your gate, and it waits
Oak Where They Hanged You|P natk%5 mdef+2 matefall>&mp5|It is a very good tree. You do not hold it against the tree
Haunts the Clearing|P natk%4 eva+3 foefall>eva_up:1|There are not any birds. There are bluebells, though
Stag That Died in the Snow|u sum:spirit_stag:1:6 then>&ward_cold:3,&eva_up:2|It has still got the arrow in. It has stopped minding about it
seer
Planchette|s x.75 +7 r6 negative silence.2:1 mark>x1.2|It says Y. It says O. It says U. Oh, stop pushing it
Sees Both Sides|P mdef+4 foefall>acc_up:2|There are the ones that are here, and there are the ones that are here
Dead Already, Thank You|P tenacity%14 matk%4|What else have you got?
Cold Reading|s x1.7 +28 r7 cold mark1:3 mpsteal.25 then>mp6|You had a brother. You did something about it. It is all right. He is standing just there
bard
Tune From the Locked Room|s x.8 +6 r7 fear.2:1 silence.2:1|There is a piano in there. There is a sheet over it, and it has not got any strings
Voice Through the Wall|P pres%5 eva+3 miss>mp6|You cannot make out the words. You do know that it is about you
Encore From Beyond|P pres%5 low>&regen:2 echo%4|You had thought that it was over. So had they
Requiem, Sung by Its Subject|p a4 mdef_up:3 ward_negative:3 regen:2 grave>&empower:2|It is a lovely turnout. You had not thought that so many would come
alchemist
Ectoplasm, Bottled|s x.8 +6 r5 cold sp slow.35:2 mdef_down.3:2|It has got out twice. It always comes back to the bottle
Vapour of Itself|P eva+3 int+1 near.2>!blind:1|You tried it on yourself, and there is not any more yourself
Shakes the Shelves|P thrift%5 critted>nova25:acid|All the good ones are on the bottom shelf now
Vanishing Cream|p a2 hidden:1 eva_up:2 then>slip2|You put a small amount on your hands, and then you do not know where they are
engineer
Poltergeist in the Gears|s x.8 +6 r6 lightning slow.3:2 steel>!late20|It was working, until you walked in
Possesses the Toolbox|P thrift%5 dex+1 every4>cool1|The spanner comes when you call it. The hammer comes when it likes
Machine Runs With Nobody In|P summon%14 call>eva_up:2|It goes up and down the lane, and it stops for every passenger
The Haunted Engine|u sum:gun_turret:1:6:Haunted_Engine then>!fear:1,eva_up:2|Nobody has put any coal on it since the accident
`;
