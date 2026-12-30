// What an insectoid, a zern, a doppelganger and a brain eater learn in the sixteen base classes that nobody else does
// (data/racekits.js): four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# insectoid
martial
Third and Fourth Fists|m x.36 *3 blunt acc4 hit.3>!def_down:1|He was very good. He had an answer ready for the first two
Knees Bend Both Ways|P when:unarmed eva+2 dodge>ward_blunt:1|He was sure about which way it would go. He had been to school with knees
Bows Before He Hits You|P duel%7 start>def_up:2|It is a short bow. It is only polite. After that you are not at all polite
Mantis Folds, Mantis Opens|m x2.3 slash crit15 still>x1.3 then>!slow:1|You had been stood there like that, with your hands together, for ten minutes. He had begun to feel sorry for you
ranger
Barb With a Hook In|r x1.05 pierce bleed.3:3 steel>x1.15|You grew it. It does not come out by the way that it went in
Six Hundred Little Pictures|P acc+3 far%2 immune:blind|He is in all of them. In one of them he is reaching for his belt
Clings to the Ceiling|P trait:highground still>next12 eva+1|They came in, and they looked behind the door, and they looked under the bed
Hornet Volley|r x.45 *5 pierce acc3 poison.2:3 clean>x1.15|You cannot hear them coming. That is not so. It is all that you can hear
knight
Carapace First|m x1.05 blunt @def_up:2 @ward_pierce:1|You put your shoulder down, and it goes click, and there is no more shoulder, there is just the one long curve
Two Shields, One Knight|P when:shield def+2 cover%4|You have got a hand for each, and you have got a hand for the sword, and you have got a hand for waving
Will Not Strike a Fallen Foe|P cha+1 kill>def_up:2 tenacity%8|You wait until he has got up. You hold his hat
Last Guard of the Ice Hall|p a2 def_up:4 ward_slash:2 then>!mark:3,rage:1|You drew a line with the end of it. You said that you were very much looking forward to meeting them
warrior
Mandibles|m x1.35 pierce def_down.3:2 half>x1.15|It is what they are for. It has never come up at dinner
Chitin Thick as a Plank|P def+3 resist:fire:-10 hurt.15>shield:1|It has got rings in it, like a tree. That one was a hard winter
Lifts Fifty Times Its Weight|P str+1 big%6|You have to be small to do it properly. You are not small, and you still can
Swarm in One Skin|m x.48 *5 slash crit10 bleed>x1.2 crowd>x1.15|You look like one person. You have come apart into something that has a good many edges
swordsman
Four Swords' Opening|m x.42 *3 slash need:sword clean>!mark:2|It is a sort of salute. You do have to stand well back
Scythe Where the Hand Was|P when:sword dtype:slash:5 crit+2|You have often wondered why they go and buy one
Drawn From Under the Wing|P when:sword opener%6 at1>next15|It is a very good place to keep it. It does make a noise like somebody opening a fan
Frozen Moment, Cut Out|m x2.3 slash cold crit18 slow>x1.25 kill>def_up:2|He has stopped. You have walked all the way round him. It was a pleasure
lancer
Sting|m x1.25 r2 pierce poison.3:3 acc4|You did not see where that one had been. You had been told that there was one
Halberd Held in Four Places|P when:pole acc+4 ign%4|There is no wobble to it at all. You could stand your tea on it
Hurdles Like a Flea|P when:pole move+1 moved4>next15|You were on this side of the river. It is not a very wide river. It is quite a wide river
Pinned Like a Moth|m x1.9 r3 pierce root.6:2 lone>x1.25|There is a label goes with it, with the date on, and the name of the wood
thief
Feelers Round the Corner|m x1.05 need:edged mark.4:2 then>eva_up:1|They came round first. They patted him on the shoulder. He said, what is it now, Harold
Six Quiet Feet|P eva+2 moved3>acc_up:2 crit+2|They are not all quiet at the same time. It averages out
Eats Through the Lock|P ign%5 kill>sp6 crit+2|It was brass. You would have liked it better if it had been the wood
Wasp in the Bedroom|m x1.9 need:edged poison.6:3 behind poison>x1.2 then>slip2|He had been sure that he heard it go out of the window
arcane
Pollen Bolt|s x.75 +7 r6 blind.2:1 sleep.08:1|It is a very nice yellow. He has sneezed, and he has sat down
Mind With Many Windows|P matk%4 acc+2 foecast.25>def_up:1|You have looked at the spell from about six hundred sides. It is thinner on that one
Iridescent|P matk%4 spelled.3>empower:1 mdef+1|It is green, and then you turn a bit, and it is purple, and it has gone off the other way
Lantern-Flies|s x.4 +8 *4 r7 lightning mark>x1.2 blind.12:1|They go on, and off, and on. They have all gone on
black
Grub Under the Skin|s x.7 +7 r6 poison bleed.25:3 atk_down.2:2|It was quite small when it went in
Chrysalis|P low>shield:2,empower:2 matk%3|You went in there as one thing. You will be out in a minute
Drinks It Through the Lid|P matk%4 curse.25>leech3|You do not need for it to be open. You only want the one very small hole
Locust Year|s x1.3 +28 self a3 poison atk_down.5:3 many>mp8,sp8|It came up over the hill like a bit of brown weather. There is no hill
red
Spark Between the Feelers|m x1.15 lightning mp acc4 mage>mp4|They came quite close together, and there was a little blue one, and it went pop
One Pair for Steel, One for Spells|P atk%4 matk%4 cast3>next10|There is a third pair. You sit on those
Shell of Polished Jet|P mdef+2 atk%3 spelled.25>dmg20:arcane|He can see himself in it. He can see his fireball in it, and it is getting bigger
Emperor Moth, Burning|m x1.8 a1 fire mp blind.35:1 burn.5:3 full>x1.15|You could never leave a candle alone. This time you have got one on either wing
cleric
Wax and Honey|h x.75 +8 r3 then>~def_up:2|You press it in with a thumb. It sets, and it smells of June
Builds Them a Cell Each|P heal%5 def+1 mend.3>~ward_pierce:2|There are six sides to it. It is a very good fit for a person, with the knees up
Works, Never Sleeps|P heal%5 immune:sleep every4>&sp4|You have seen them do it. You do not see how they get anything done
Royal Jelly|h x.7 +24 r3 then>~atk_up:3,~regen:3|There is only ever the one spoonful. You have looked round at all of them, and you have picked
druid
Threads of Silk|s x.75 +6 r6 blunt root.25:1 silence.12:1|It is very fine, and there is rather a lot of it. He has walked into it with his mouth open
Knows Every Flower|P natk%4 mpregen%1 healed%6|You could draw them a map to it. You would have to do it by dancing
Moult Comes With the Moon|P cursed.3>cleanse,def_up:1 natk%3|There is an old one of you on the back of the chair. It has got its hands on its knees
Hatching|u sum:thornling:3:6:Brood_Mantis then>&def_up:2,&next10|It was a brown sort of a lump, on a twig. You had been told not to bring it indoors
seer
Compound Glance|s x.55 +5 *2 r7 mark.25:2 acc4|You looked at him. You looked at him again, at the same time, from a bit further along
Feels the Floor Hum|P first+1 step.35>next12 acc+2|There are eleven of them, on the stairs, and one is carrying the soup
Patience of the Trapdoor|P matk%3 at3>surecrit acc+2|There is a lid, and you have got two legs on it, and it is not yet
The Hive That Will Be|s x1.4 +28 r7 a2 poison mark.6:3 slow.4:2 then>&acc_up:2|You had a look at a hundred years from now. It is all hexagons. It is really very tidy
bard
Legs on the Wing-Case|s x.8 +6 r6 sonic slow.2:2 crit6|It goes on all night. Nobody has ever once found out where you are
Summer Evening|P pres%5 night%4 still>&mp2|It is warm, and there is one of you in every bush, and you are all saying, here, here, here
Wing-Beat Drone|P pres%4 foecast.25>!silence:1 fresh%3|It is a B flat. You are sorry about it
Dance of the Eight-Shaped Path|p a4 acc_up:4 haste:1 then>&next12,!mark:2|You do a turn, and you waggle, and you do the other turn. Everybody knows just where the enemy is
alchemist
Formic|s x.8 +7 r6 acid bleed.2:2 acc5|It is in a bag, at the back. You have to lift yourself up a bit to do it
Venom Sac, Labelled|P dot%8 near.2>!poison:2 def+1|It is on the left. There is a label, in case you should ever be in a hurry
Hive Glue|P thrift%5 near.2>!slow:1 dex+1|You have mended the chair. You have mended the chair to the floor
Swarm in a Smoke Pot|s x1.2 +28 r7 a2 poison poison.5:3 blind.4:2 root>x1.2|It is to make them quiet. It has made the bees quiet
engineer
Snap-Jaw|s x.85 +6 r4 pierce root.2:1 def_down.25:2|There is a little hair in the middle of it. You had copied it off your aunt
Many Small Joints|P dex+1 def+1 fresh%4|You know all about joints. You have about ninety, and there is not one of them that squeaks
Paper Walls, Six Deep|P def+2 thrift%3 mate.2>~shield:1|You chew it up, and you spread it out. It has kept out a bear
Clockwork Hornet's Nest|u sum:gun_turret:2:6:Clockwork_Hornet then>&acc_up:2,!poison:2|It had been hanging there, going tick. Somebody has thrown a stone at it
# zern
martial
Shell Edge|m x1.1 slash clean>!atk_down:1|You do not make a fist. You could not very well make a fist
Click of the Joints|P when:unarmed counter%8 crit+2|It goes off just before you do. By the time that they have worked it out, it has gone off
Feels No Colour of Pain|P taken%3 hurt.15>mindward:2|He says that it is a nasty red. You will have to take his word for it
Thousand-Leg Rush|m x.4 *6 pierce slow>x1.2 hit.3>!def_down:2|You do not have a thousand. It is an expression. It is a very good expression
ranger
Aims at the Movement|r x1.1 acc6 mark>x1.15|You do not see him very well at all. You do see that a bit of the wood has scratched its nose
Grey on Grey on Grey|P eva+2 acc+2 night%4|They had got themselves up in green. They had taken such trouble over it
Told by a Thousand Others|P start>&acc_up:2 crit+2|There is one of you under every leaf from here to the river. They have been passing it along
Volley of One Mind|r x.65 *3 pierce pack>x1.25 then>&next20|Nobody said now. Nobody had to say it
knight
For the Prince|m x1.05 pierce @taunt:1 then>&def_up:1|It is only the one word, in your language. It is mostly clicks
Guard of the Birthing Hall|P when:armoured mdef+2 matelow>&shield:1|There are nine doors, and you have shut eight, and you are the other one
Expendable, Proudly|P cover%8 fall>&atk_up:4,&shield:2|There were four hundred of you, in the same week. You were always very fond of number sixty
Ring of Shells|p a3 fortress:1 def_up:3 then>&mindward:3|You all turn outward, and you all shuffle in. It is a much bigger beetle than any of you
warrior
Raises All of Them|m x1.3 slash pack>x1.25|There are your arms, and there are your sister's arms, and it is hard to say, from there, who has got the axe
First to Rise|P outnum>atk_up:1 atk%2 few%3|There were a great many of you in there, and there was one of him, at the door, with a whip. Somebody had to
Anger Travels|P matefall>&rage:1 pack%3|It went in at your cousin. It has come out at you
Uprising|m x2.1 a1 slash crowd>x1.2 pack>x1.2 then>&next20|It was very quiet, in the pens. It was much too quiet, if he had thought to notice
swordsman
Nips at the Wrist|m x1.25 pierce atk_down.3:2 mark>x1.1|He is holding on to it. He is holding on to it with rather less
Same Cut as My Sisters|P when:sword acc+3 pack%3 mate.25>next10|One of you learned it. You have all known it, since
Facets Count the Beats|P when:sword foecast.3>next15 crit+3|There are eight, and he breathes in on the seventh, and he has no idea that he does it
Queen's Executioner|m x2.4 slash acc6 mark>x1.2 kill>&atk_up:2|She is very sorry about it. She has asked for it to be quick, and you have said that it will be
lancer
Ovipositor, Officially|m x1.25 r2 pierce slow.25:2 hit.25>!fester:2|It is a spear. That is what it says on the form
Rows and Rows|P when:pole pack%3 def+1 cover%4|There is one, and one, and one, and the row behind of them, and one, and one, and one
Points Turn Together|P when:pole acc+3 step.3>&next10|It is quite a small noise. It is what it would sound like if a hedge had looked round
Hive Comes Out by the Front Door|m x1.6 l5 pierce slow.4:2 pack>x1.25 hit>&acc_up:2|He had knocked it with a stick, to see if there was anybody in
thief
Smaller Than the Crack|m x1.05 need:edged behind acc6 mark.3:2|There is a line of you, going up the wall, and along, and in at the back of the larder
Nobody Counts Workers|P eva+2 full/2>hidden:1 small%4|There was one of them going past with a crumb. There is always one of them going past with a crumb
Whole Nest Knows the Way|P first+1 pack%2 thrift%4|You have never been here. You go left, and down, and mind the third step
Stole the Crown Jewels One at a Time|m x.7 *3 need:edged steal hit>rob mark>x1.15|There were three hundred and six of them. It took you a morning
arcane
Hum of the Core|s x.75 +7 r7 sonic mark.2:2 then>&mp2|It is not only you that is thinking it. It gets quite loud
Shares the Studying|P int+1 every4>&mp4 pack%2|You took the first page, and she took the second one, and now you have all read it
Prismatic, They Tell Me|P matk%3 mdef+3 spelled.25>mp4|It is grey. Everybody says how lovely it is, and you say yes, it is, is it not
Thought With a Million Feet|s x1.4 +30 r7 a1 arcane slow.5:2 mdef_down.4:3 pack>x1.2 then>&mp5|It got up in the one of you, and it went round, and by the time that it had got back it was running
black
Whispers in the Brood-Tongue|s x.75 +7 r6 negative silence.12:1 atk_down.2:2|There are a good many of them, and they are all a little bit out of time
Slave-Mark, Turned Round|P matk%4 cursed.35>dmg30:negative|It was put on you with an iron. It has been thinking about who by
Eggs in the Rafters|P matk%4 kill>sum:thornling:3 company%4|You were only passing through. You left them something, for the winter
All the Little Mouths|s x1.4 +28 r6 a1 poison fester.5:3 bleed.4:3 many>x1.15|It has gone from white to grey, that horse. No, you tell me. What has it gone to
red
Glint on the Shell|m x1.15 arcane mp blind.15:1 then>&eva_up:1|He looked at the wrong one of you. There are always two or three that are the wrong one of you
Borrowed Hands|P atk%3 matk%4 pack%2|You have got the sword, and she is doing the writing, and it is going very nicely
Reflexes From Next Door|P eva+2 mate.25>next12,mp2|It was her that saw it. It was you that ducked
Sevenfold Flash|m x.32 *7 lightning mp mark>x1.2 hit.3>!mark:2|There is the one of you with a sword, and there are six more, in the air, where you had been
cleric
Trophallaxis|h x.75 +8 r1 then>~sp10,~mp6|You had better not look it up. It is a sort of a kiss, and it is a sort of a soup
Nurse of the Lower Hall|P heal%6 mend>def_up:1 inspire%2|You had two thousand of them, at one time. You used to do the feet first
One Is Hurt, All Are Hurt|P heal%5 mate.2>&hp1 mdef+1|There is a great deal of it going round. It is thinner, when you spread it out
Whole Hive Holds Its Breath|h x.6 +18 r7 a3 then>&def_up:2|It stops. All of it, right down to the cellars, stops, and it leans, a little bit, the one way
druid
Mandible Gust|s x.8 +6 r6 slash def_down.25:2 mark>x1.15|You did not altogether blow. You did not altogether bite
Fungus Farm|P natk%5 mended>mp5 thrift%3|You do not eat the leaves. You give the leaves to the mushroom. The leaves would be horrid
Tunnels Breathe|P natk%4 resist:fire:-10 every3>&hp2|There is a cold one going down, and there is a warm one coming up, and that is all that weather is
Every Ant in the Hill|u sum:thornling:4:5:Hive_Soldier then>&next12|You laid a finger on the ground, and you tapped it, and you took the finger away rather quickly
seer
Sees the Heat of Them|s x.75 +7 r8 fire mark.35:2 acc4|You are told that it is orange. It is only that it is where he is
What One Sees, All See|P acc+2 curse.25>&acc_up:2 matk%2|There is a scout. She is about four miles off, and she has just found a leg
Prince's Own Oracle|P matk%4 mdef+2 matelow>~mindward:2|He has been asking you about the weather. You do not like to say who it is really about
Map Drawn in Scent|s x1.4 +28 r9 a1 mark1:3 slow.4:2 mark>x1.15 then>&next15|It goes from here to there, and there is a bit of a smudge, and that is where they had all better be
bard
Tymbal|s x.8 +7 r6 sonic mark>x1.2 sleep.1:1|You have not got a throat for it. You have got a sort of a lid, at the side, that goes in and out
March of the Workers|P pres%5 pack%2 every4>&stride1|There are only the four notes in it. There are only the four things to do
Harmony of Clicks|P pres%5 bless>&acc_up:1 cover%3|You are doing the one that comes between hers. She is doing the one that comes between yours
The Princess Is Crowned|p a4 mdef_up:3 empower:3 then>&cleanse,&sp5|You have none of you ever been so happy. You have, all of you, been exactly as happy
alchemist
Scent of Alarm|s x.75 +7 r6 poison fear.2:1 mark.3:2|It smells of lemons. It means, to me, to me, to me
Shell Lacquer|P def+2 mdef+1 bless>ward_acid:2|It wants nine coats. You will not be able to tell him what colour it has come out
Works by Smell Alone|P int+1 acc+3 dot%4|You had them label it red and blue. It took you a long time to tell them why that had not helped
Queen Substance|p a3 mindward:3 atk_up:3 then>&regen:2|There is a drop of it goes round, on the end of a stick, and then nobody wants anything any more
engineer
Tunnel Charge|s x.8 +6 r5 fire blind.2:1 mark>x1.15|You all backed out of it, one after another, saying sorry
Built by Nobody in Particular|P thrift%5 pack%2 mate.2>sp3|There was not a plan. There was a bit that wanted doing, and you were next to it
Wall Mended Before You Hit It|P def+2 foecast.2>def_up:1 every4>shield:1|There was a crack coming. Somebody had smelled it
Living Bridge|p a3 haste:1 def_up:2 then>&stride3,&ward_slash:1|You take hold of her feet, and she takes hold of her feet. You are to walk on the hard bits
# doppelganger
martial
Your Own Fist|m x1.1 blunt big>x1.2 then>copy|It has even got the scar on it. He is looking at the scar
Soft Bones|P when:unarmed eva+3 critted>eva_up:2|It went in about a foot, and it came out again. You had been thinking about something else
Whatever He Just Did|P hurt.3>next20 acc+2|You do not know its name. You can ask him what it is called, afterwards
Every Master He Ever Had|m x.5 *5 blunt acc5 hit.3>!atk_down:2 full>x1.1|There is the old one, and the drunk one, and there is the one that he had thought was dead
ranger
Wears the Deer|r x1.1 clean>x1.2 crit5|There was a doe in the clearing. She had something behind her back
Any Face in the Crowd|P eva+2 crit+3 kill>copy|They had a drawing of you. They held it up next to everybody
Remembers His Handwriting|P study%4 acc+2 foebuff.3>next15|You have it all, just as he has it, down to the way that he puts his tongue out
Shot by a Friend|r x2 crit20 clean>x1.25 then>!fear.4:1|He had waved. You had waved. You had got the wave exactly
knight
Borrowed Coat of Arms|m x1.05 @mdef_up:1 hit.5>copy|There are two of them holding the gate, with the same nose
Helm With Anyone In It|P when:armoured mdef+2 foebuff.3>def_up:1|He pushed up the visor, and it was his mother
Sworn to Whoever Asks|P matelow>swap def+1|You have taken the oath, under nine different names. It has turned out that you mean it
The Captain's Back, and the Captain|p a3 decoy:1 def_up:2 then>&eva_up:1,taunt:1|They had just carried him off on a door. He is standing in front of them, asking who has moved the flag
warrior
Hits Like He Hits|m x1.35 big>x1.2 miss>next30|You had to put on about six stone to do it
Puts On Somebody Bigger|P big%6 hp%3 foebuff.3>grow3:atk:3|You looked him up, and you looked him down. You went away, and you came back, and you were looking down
Dies in Someone Else's Name|P low>masked:1,next30 atk%2|They have put it up on the stone. You have been to see it. You took flowers
Two of Him, Now|m x2 a1 many>copy then>decoy:1 half>x1.2|There was the one, and that had been quite bad enough
swordsman
Mirror Guard|m x1.25 @guard:1 steel>rob|You are left-handed because he is right-handed. You are only being polite
Learned It in the Doorway|P when:sword study%4 curse>acc_up:1|You had watched him through the crack in it, every morning, for a week
No Style Is a Style|P when:sword foefall>grow2:crit:5 acc+2|They have written it all down. It says, see under everyone
Killed With His Own Secret|m x2.3 crit15 gilt>x1.2 hit>rob need:sword|There was only ever the one man who knew it, and he has just worked out that there are two
lancer
Sentry, Relieved|m x1.25 r2 clean>x1.15 @eva_up:1|You had the word, and you had the lantern. You had his boots on
Same Drill, Wrong Army|P when:pole mdef+2 foebuff.3>atk_up:2|You were in step with them the whole way there
Grows the Arm for It|P when:pole range+1 acc+2|It is a bit longer than it was. You will put it back after
One Lancer, Three Shadows|m x.7 *3 r2 pierce then>decoy:1 clean>x1.15|There was one of them that was real. It has turned out to be all of them
thief
Hands Him His Own Purse|m x1.05 need:edged steal crit4 clean>x1.1 kill>coin30|He thanked you. He gave you something for your trouble
Is Not Here Today|P eva+2 opener%5 kill>masked:1|They have asked everybody in the house. You were very helpful
Sat at the Table All Along|P cursed.25>!mark:2 crit+3 gild%2|There are nine of them at the meeting. There had been eight chairs
Marries the Heiress|m x2 need:edged charm.25:1 hit>rob kill>coin60,copy|It was a lovely service. He is in a cupboard, with a sock in his mouth
arcane
Repeat After You|s x.75 +7 r7 mage>copy mark.15:2|You have it back to front, to begin with. It works from that end as well
Spell Seen Once|P foecast.35>empower:1 int+1|You did not catch the middle of it. You have put in something of your own
No Face, No Worries|P matk%3 immune:charm mdef+2 foebuff.2>mp4|It is very restful, with nothing on it. You keep it like that when you are reading
Grand Finale by Another Hand|s x1.6 +30 r7 a1 arcane mage>x1.2 hit>rob then>decoy:1|It was he that thought of it. He had not planned on being underneath
black
His Shadow Waves Back|s x.7 +7 r6 negative hit>copy atk_down.2:2|He had not waved
Wears the Dead|P matk%4 foefall>mp2,eva_up:1|It is only until the family have got used to it
Curse Addressed to Occupier|P cursed.4>pass matk%4 mdef+1|It came to the right house. It looked at you, and it looked at the paper
Nobody You Know|s x1.5 +28 r6 a1 negative fear.4:1 silence.3:1 then>masked:1|It is all of them. It is everybody that he has ever met, and there is something wrong with the eyes
red
His Left Hand, Your Right|m x1.15 arcane mp hit.3>copy crit5|He threw it, and you threw it, and yours had got something behind it
Actor's Memory|P int+1 atk%3 kill>free|You have never in your life learned to do it. You have learned to be somebody who can
Behind a Very Thin Tree|P bless>eva_up:1 atk%3 matk%3|You went behind that tree as one of them. It is a very thin tree
Both Duellists|m x.85 *2 arcane mp then>decoy:1,next15 clean>x1.2|They bowed, and they turned, and they each took ten paces. He would very much like to know who is counting
cleric
Mother's Voice|h x.75 +8 r4 then>~mindward:2|You knew what she would say. You did not like to ask how you knew
Confessor With Any Face|P heal%5 cha+1 mend.25>&mindward:1|They will tell it to anyone. They like it best if it is somebody that they have wronged
Knows Where It Hurts|P heal%5 study%3 mended>mp4|You had it yourself, a minute ago. You had to have it, to get the face right
Everyone Gets Back Who They Lost|h x.6 +18 r6 a2 then>&masked:1,&mindward:2|It is only for a minute, and they do know. They have all of them held on very tightly
druid
Tree With a Pulse|s x.8 +6 r6 blunt hid>x1.3 slow.25:1|He had sat down against it. He had told it about his wife
Many-Shaped|P natk%5 every3>copy eva+1|You were a hare. You were a very worried sort of hare
Skin of the River|P natk%4 cursed>eva_up:1 healed%6|You laid yourself out flat, and you let the ducks land
Wolf That Was a Man That Was a Wolf|u sum:mirror_self:1:5 then>&eva_up:2,masked:1|It has gone round so many times that you are both of you waiting for the other one to say
seer
Looks Out of His Eyes|s x.75 +7 r8 acc4 blind.15:1 mage>sip4|It is rather untidy in there. He has left something on the stove
Rehearses Tomorrow|P first+1 matk%3 at2>surecrit|You have been all of them. You have done it with the hat, and without the hat
Never Shows Its Hand|P mdef+3 dodge>masked:1|There were five cards in it. They are looking at a rather nice picture of a horse
Future With You In It|s x1.6 +28 r7 arcane clean>x1.2 hit>rob then>masked:1|He had a look, and there he was, an old man in a garden. The old man had looked up, and winked
bard
Sings It Back Wrong|s x.8 +7 r6 silence.15:1 hit>copy|You have got all of the notes in. You have put the last one somewhere that he will be looking for it for years
Cast of Thousands|P pres%5 summon%6 cast4>&next12|You do the king, and you do the king's wife, and you do the crowd. The crowd is very good
Takes Off the Mask, Has Another|P pres%5 critted>masked:1 cha+1|There was a gasp. You waited. You took that one off as well
Encore by Popular Demand|p a4 empower:2 atk_up:2 then>&soon20,&keep1|They had all got their coats on. They have all sat down, and they do not remember having done it
alchemist
Looks Like Water|s x.8 +7 r5 poison clean>x1.2 atk_down.25:2|It says water on it. You did the label yourself, and you are very good at labels
Reagent: One Face|P thrift%5 mended>copy int+1|You have got to have been somebody, to begin with. Any one will do
Borrowed Recipe|P foebuff.35>free dot%6|He had the book in a safe, and he had the key round his neck, and he had told his brother
Somebody Else's Soup|p a2 masked:1 atk_up:2 then>grow5:atk:2,&eva_up:2|You had better write your names on your hands, before you drink it
engineer
Exact Replica|r x1.05 blunt clean>x1.15 hit.25>copy|It is the one off his own bench. It has got the chip out of the corner
Fits Any Glove|P dex+1 int+1 miss>acc_up:2|You had better have small ones for this next bit. There
Reverse of the Blueprint|P ign%5 foebuff.25>ready mdef+1|You held it up to the lamp, and you did it from the back
Workshop Full of Selves|u sum:mirror_self:1:4 then>next25,haste:1|There are nine of you, all with a pencil behind the ear, and not one of you will make the tea
# brain_eater
martial
Feeler to the Temple|m x1.05 arcane mdef_down.3:2 mage>mp3|It is only a little tap. He has forgotten what the word is, for knees
Knows You Will Go Left|P when:unarmed foecast.3>eva_up:1 eva+2 crit+2|You had read it before he had finished writing it
Soft, and It Does Not Matter|P resist:blunt:-10 matk%3 dodge>!mdef_down:2|There is hardly anything to you. It has hardly ever come to that
Lobotomy, by Hand|m x1.9 ign.3 silence.6:2 mage>x1.25 then>mp8|It is all in the wrist. There is a good deal more of it in him
ranger
Shot Where He Will Think Of|r x1.1 acc6 mage>x1.15|He had not thought of it yet. That is all right
Tastes a Mind at a Hundred Yards|P acc+3 curse.25>mp3 small%4|That is a sheep. That is a sheep. That is a man who is worried about a sheep
Prey Tells You Where It Is|P crit+3 mdef+1 step.3>!mdef_down:2|It is all that it can think about. Do not look at the barrel, do not look at the barrel
Migraine Arrow|r x1.8 arcane silence.4:2 mdef_down.5:3 silence>x1.2|You did not hit him in the head. It has gone there by itself
knight
Pushes the Thought Aside|m x1 arcane @mindward:2 atk_down.25:2|He had been going to swing it. He is trying to remember what it was that he had been going to do
Armour for Such a Soft Thing|P when:armoured mdef+3 int+1|It is mostly padding. There is a bowl in the top
Duty, as a Concept|P tenacity%10 mate.2>~mindward:1 def+1|You do not feel it. You have looked at it from every side, and you find that it holds up
Wall of Everyone's Will|p a3 mdef_up:4 mindward:3 then>!silence:1|You took a bit from each of them. They will not have missed it, until they come to want something
warrior
Hungry for the Clever Ones|m x1.3 mage>x1.25 steal.15|He had written a book. You could tell by the smell
Rage, Observed|P atk%4 hurt.2>empower:1,atk_up:1|It is quite interesting. It is hot, and it is a sort of a red. You are making a note
Ate a Sergeant, Knows the Drill|P kill>grow3:acc:4,grow3:atk:4 study%3|There is a left turn that you have never had any use for
Cracks It Like an Egg|m x2.3 blunt ign.2 mdef_down.5:2 kill>mp15,hp10|You do it with the back of a spoon. You will not be needing a spoon
swordsman
The Cut He Is Afraid Of|m x1.25 fear.15:1 mage>x1.15|You went in, and you asked for it by name
Reads the Next Six Moves|P when:sword foecast.35>def_up:1 counter%8|He has got a very good one, on the fifth. You are quite looking forward to it
Surgeon's Grip|P when:sword crit+3 ign%3 finisher%4|You hold it as though it were a pencil. You draw the line first
Clean Through the Memory of It|m x2.1 arcane need:sword silence.4:2 mdef_down.4:3 mage>x1.2|There is not a mark on him. He would just like to know who all of these people are
lancer
Feeler, Lengthened|m x1.2 r3 arcane mpsteal.1|It is as thin as a hair, and it is going in by the ear
Keeps Its Distance|P when:pole eva+2 int+1 far.25>next15|There is a good deal of shouting, at that end. It is much nicer over here
Puppet on the Point|P when:pole crit>!charm:1 acc+2|He is not falling down. You have got him by the bit that does the falling down
Nail Through a Dream|m x1.8 r3 sleep.25:1 mage>x1.2 then>!slow:2|He was asleep, and he was in his own bed. He is still in his own bed
thief
He Will Not Remember|m x1.05 need:edged mpsteal.1 hit.2>strip|You did introduce yourself. You had quite a long chat
Steals the Combination|P gild%3 foecast.25>next15 ign%3|He had been so careful not to say it. He had been saying it to himself, over and over
Blind Spot, Installed|P eva+2 curse.25>eva_up:1 opener%4|There is a bit of the room that he does not seem to care for. You are standing in it
Takes the Only Thing He Knew|m x1.9 need:edged mpsteal.3 silence.5:2 hit>rob|It was the name of a street. He had come a very long way with it
arcane
Psychic Needle|s x.8 +7 r7 mage>x1.2 hit.2>!silence:1|It goes in just over the eyebrow. It is a bit like having remembered something
Brain the Size of a Pumpkin|P int+2 matk%3|You have to have somebody to do up your collar
Has Eaten Three Libraries|P matk%5 foecast.25>mp5 kill>free|You had to do it a librarian at a time
Thought Too Big for the Room|s x1.6 +32 r6 a1 arcane mdef_down.5:3 stun.15:1 mage>x1.2|They had each of them got a corner of it. That was enough
black
Sips|s x.7 +7 r5 arcane mpsteal.25 mage>x1.15 atk_down.15:2|It is only the froth
Torturer's Vocabulary|P matk%4 ail%5 curse.2>!stretch1|There are eleven words for it. You have been asked to stop using the ninth
Nightmares Keep|P matk%4 curse.2>!fear:1 night%3|You put them up in jars. They do go a little bit cloudy
Everything He Ever Loved, Alphabetically|s x1.6 +28 r6 arcane atk_down.6:3 silence.4:2 ill>x1.2 then>mp10|You had only got as far as the dog
red
Unpicks the Spell|m x1.15 arcane mp hit.4>strip mage>x1.15|There was a loose end to it. There always is, just at the back of the neck
Parries With a Theory|P int+1 matk%3 atk%3 foecast.2>!atk_down:1|It ought not to have worked. You have got the sums here, if he would like to see
Mind Over Muscle Over Mind|P matk%5 atk%4 critted>mindward:2|You do not lift it. You persuade it
Severs the Silver Cord|m x2 arcane mp mpsteal.15 silence.3:2 silence>x1.2|There is one goes up from the top of everybody. You had better not tug on yours
cleric
Forget the Pain|h x.8 +7 r5 none then>~mindward:2|You have not mended it. You have just put it somewhere where he will not come across it
Anatomy, From Memory|P heal%5 int+1 mdef+2|They are not your memories. He was a very good doctor
Good for the Meat|P heal%5 mend.25>mp4 thrift%3|You would not want it to go off
One Mind, All of You, Quiet Now|h x.6 +18 r7 a2 cleanse then>&mindward:3,&mp6|It is very large, and it is very cold, and it has gone round and put a blanket over every one of them
druid
Spores Behind the Eyes|s x.75 +6 r6 poison charm.08:1 atk_down.2:2|He is feeling much better. He would like to go and stand on something high
The Forest Has Opinions|P natk%5 foecast.2>!root:1|It takes about a week for it to have one. It is very firm about it, after that
Tastes Like Owl|P natk%4 kill>grow3:pow:4 night%3|You know where all of the mice are, now. You are finding it rather hard to care about anything else
Vines Through the Dream|s x1.3 +26 r7 a2 arcane sleep.2:1 slow.5:2 mage>x1.15|There was a path, and there was a gate, and he had known, for some time, that he ought not to go in
seer
Reads His Mind Aloud|s x.75 +7 r7 mdef_down.3:2 silence>x1.2|You did the voice. You did all of the voices
Already Had This Conversation|P matk%4 first+1 dodge>next20|You will say that. He will say that. You had better just give him the hat
Has Been in There Before|P matk%4 exploit%5 first+1|You had left yourself a window open
Eats the Future Out of It|s x1.7 +30 r7 arcane mpsteal.2 mdef_down.6:3 mage>x1.15 kill>grow5:pow:3|He was going to be a baker. It would have been a very good one, too, with raisins
bard
Tune You Cannot Get Rid Of|s x.45 +4 *2 r7 arcane silence.1:1|It has only got the one bit. That is the bit
Plays the Audience|P pres%5 curse.25>mp3 ailturns+1|You look for the one in the third row. You press him, and she laughs
Applause, Remotely|P pres%5 foefall>&mp3 company%4|You do not see that it matters whose idea it was
Concert for Captive Minds|s x1.3 +26 self a3 arcane charm.18:1 mdef_down.5:3 then>mp10|They may leave whenever they like. They only have to like
alchemist
Cerebral Tonic|s x.8 +7 r5 acid mdef_down.35:2 mage>x1.15|It is for people who think too much. They do not, after
Pickles the Good Ones|P mp%5 kill>mp6 reap%2|That is a judge. That is a judge. That was sold to you as a judge
Dosage Is Everything|P dot%6 ail%6 thrift%3|There is a drop that wakes you, and a drop that does not. They are out of the same bottle
Distillate of Reason|s x1.4 +30 r6 a1 arcane mdef_down.6:3 silence.35:1 then>cool1,mp6|There were eleven philosophers in that. You have got about a cupful
engineer
Skull-Saw, Portable|m x1.2 slash need:none sp bleed.3:3 crit6|It has got a little guard on it, so that nobody will get hurt
Never Forgets a Diagram|P int+1 fresh%4 cast4>ready|You have not got one on you. You have got them all on you
Thinks It Into Place|P matk%4 thrift%4 still>next12|You looked at it, and the screw went round. You looked at the next one
Helmet of Other People's Thoughts|s x1.4 +32 r7 a1 lightning mdef_down.4:3 silence.3:1 then>empower:2|There is a wire to each of them. The dial goes from one, up to shouting
`;
