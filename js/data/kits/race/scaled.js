// What a dragonoid, a slime and a vampire learn in the sixteen base classes that nobody else does (data/racekits.js):
// four lines to a class, its first skill, its first passive, its later passive and its great skill.
export default `
# dragonoid
martial
Tail Out of Nowhere|m x1.1 blunt push1 rear>x1.3|You have not got one. It hit them all the same
Skin Like a Shield|P def+3 critted>ward_pierce:2|There are scales, but you have to look for them, and by then you are too near
Slow Breath, Hot Breath|P when:unarmed still>next15 dtype:fire:6|In for four. Hold it for four. Mind the curtains
The Whole Dragon, Briefly|m x2.3 fire push2 hale>x1.25 then>!fear:1|There was a shadow behind you, and it was not the right shape
ranger
Hot Barb|r x1.05 fire burn.3:3 big>x1.15|You breathed on it first
From Above, Always|P acc+3 trait:highground crit+3|You keep on looking for a cliff
Eyes for a Hoard|P gild%3 crit+4 kill>acc_up:2|One gold piece, at a mile, on edge
Strafing Run|r x1.2 l6 fire burn.5:3 run>x1.25|All along the road, from the one end to the other end
knight
Scale Against Steel|m x1.1 fire @ward_slash:2 hit>!wither3:def|One of the two is going to need to go back to the smith
Too Proud to Duck|P def+2 proud%8|You have seen what happens to people who duck
Sits on the Hoard|P when:armoured rooted%7 mdef+3|It is only a small one, as yet. It is only a bag. But you are sitting on it
Fire Behind the Shield|m x1.6 cone3 fire burn.6:3 need:none @def_up:3|They thought that they were safe on that side of it
warrior
Swings Like a Falling Gate|m x1.4 blunt acc-3 hale>x1.2|It is not a fast one. You do not have to be fast. They have to be fast
Old Blood, Hot Blood|P hp%5 resist:fire:20 hurt.2>!burn:2|It comes up in the winter, and the snow goes off the roof
Anger Older Than the Kingdom|P big%8 hurt.2>rage:1|It belonged to somebody with wings
Brings the Mountain|m x2 a1 blunt fire stun.2:1 hale>x1.15 kill>nova30:fire|There is a noise that a hill makes, just once
swordsman
Sword Heated in the Hand|m x1.25 fire hit>grow2:atk:4|It was a cold sword. You held on to it for a while
Noble Stance|P when:sword proud%7 mdef+2|You have not been taught it. You have only ever stood like that
One Claw Is Enough|P when:sword duel%7 critdmg+15|You put the other hand behind your back. It is good manners
Horizon Burns Down|m x1.9 l5 fire burn.5:3 hale>surecrit|From the left side of the world to the right side of the world
lancer
Fang, Two Yards Long|m x1.3 r2 pierce ign.2 big>x1.15|It is only a tooth, with some more tooth behind it
Coil and Strike|P when:pole still>next15,acc_up:1 def+1|Everything goes back, and back, and it all goes into the one place
Dragon Does Not Give Ground|P when:pole def+2 shove>!fear:1|They pushed. They pushed again. They looked up
Spear From the Sun|m x2.1 c7 fire open>x1.3 hit>blast30:fire|You go up, and they lose you in the light, and then it is noon
thief
Hoarder's Snatch|m x1.05 need:edged steal gilt>x1.25|You are not going to spend it. You are going to lie on it
Knows Every Coin|P gild%5 kill>next15 mdef+1|You would know if there was one gone. You would know which
Quiet, for Something So Big|P crit+4 move+1 crit>eva_up:1|The floor does not like it, but the floor keeps it to itself
The Hoard Takes It Back|m x2 need:edged behind fire kill>coin60,hp8|It was always yours. They were only wearing it
arcane
Ember From the Throat|s x.85 +5 r5 fire burn.35:2 hale>x1.15|You cleared your throat. You did say excuse me
Spells in the Old Speech|P matk%5 mdef+2 dtype:fire:5|It has eleven words, and all of them are shouted
Heart Like a Furnace|P mp%8 mpregen%1 resist:cold:20|You never did have to buy any coal
The Breath, Spelled Out|s x1.5 +32 cone5 fire burn.7:3 then>!fear.3:1|There is a word for each of the flames, and there are rather a lot of words
black
Smoke From the Nostrils|s x.7 +7 cone3 negative blind.4:2|You have not even started yet. That is only the smoke
Cruelty Is a Birthright|P matk%5 proud%5 ail%4|There was a time when they used to bring you a goat, and say please
Bones Under the Gold|P matk%5 grave%8|They came for the gold as well
Black Fire of the Old Line|s x1.8 +30 r6 a1 fire burn1:3 fester.6:3 hp.06|It does not give a light. It takes one
red
Fire on Both Hands|m x1.15 fire mp @flameblade:2|You were told to pick a hand
Bred to Rule, Taught to Read|P int+1 atk%4 proud%4|The books were a present, from a kingdom that did not want any trouble
Scale, Spark and Steel|P def+2 crit>nova20:fire|One of them for each day of the week, and then the week is over
Sky Falls in Gold|m x1.7 a2 fire mp burn.5:3 full>x1.2 then>ward_fire:3|It was the last thing that the old city saw, and people said it was very fine
cleric
Warm Hand on the Heart|h x.75 +8 r3 then>~ward_cold:3|It is rather too warm, if anything
Kneels to Very Few|P heal%6 proud%5 tenacity%10|You did it once, and the floor has not forgotten it
Guardian of a Small Place|P heal%5 cover%6 mate.2>shield:1|There is a village at the bottom of the hill, and it has no idea
Golden Benediction|p a3 atk_up:3 def_up:3 ward_fire:3 hale>&shield:2|You open your wings over all of them, and you have not got any wings
druid
Hot Spring With a Grudge|s x.8 +6 r5 fire wet.6:2 burn.25:2|It comes up out of the ground, and it is quite angry about something
The Land Knows Its Owner|P natk%5 def+1 proud%4|It was a hill once. You were only asleep on it
Storms in the Family|P natk%7 resist:lightning:20 spelled>grow2:pow:4|It clouds over when you are in a mood
Volcano's Little Brother|s x1.3 +30 r6 a2 fire burn.5:3 hit>!ground:fire:2|There was a field here. There is a very warm field here
seer
Slit-Eyed Stare|s x.75 +7 r6 fear.25:1 hale>!mark:2|It does not blink. It goes the other way, from the side
Remembers Being Older|P mdef+4 int+1|You have not lived that long. Somebody did
Sees What It Is Worth|P matk%5 gild%3 foebuff>copy|You look at them, and you know the price
Gaze of the Wyrm|s x1.9 +30 r7 fire stun.2:1 full>x1.2|It is one eye, and it is as big as the door
bard
Rumble in the Chest|s x.8 +7 self a2 slow.35:2 hale>x1.2|You had hardly opened your mouth
Vain About the Voice|P pres%6 proud%5|You have been told. You would like to be told again
Song of the Last Hoard|P pres%5 gild%4 foefall>mp5|It is a list, for the most part. You do the list very well
Roar in Four Verses|s x1.4 +28 cone4 sonic fear.5:2 push1 then>&atk_up:2|They heard the first verse. They had gone before the second
alchemist
Drop of Dragon Bile|s x.85 +6 r5 acid sp burn.4:3 hale>!def_down:1|It has gone through the jar. It has gone through the table
Fireproof, Mostly|P resist:fire:30 dot%6 def+1|You pick it out of the coals and you have a look at it
Shed Scales, Ground Fine|P def+2 mended>shield:1|There are always some in the bath
Heart's-Blood Elixir|b empower:3 regen:3 ward_fire:3 hp.1 then>free|It has one ingredient. It took a big knife to get it
engineer
Boiler With a Temper|s x.85 +5 cone3 fire sp hale>x1.2|You are the boiler
Built to Be Sat On|P def+2 big%6 hurt.15>def_up:1|There was one before this. You sat on it
Pays in Gold, Wants It Perfect|P gild%4 fresh%4 crit+2|Do it again. No. Do it again
Flying Machine That Breathes|u sum:brass_golem:1:5:Brass_Wyvern then>!burn:2,next30|The wings do not work. Nobody has noticed, because of the other end

# slime
martial
Punches Go In|m x1.05 acid hit>wither3:def:4|They hit you in the middle, and their hand is still in there
Nothing in There to Break|P resist:blunt:25 hurt.2>eva_up:1|There was a crack. It was somebody else's crack
Wobbles|P eva+4 dodge>dmg20:acid|You lean out of the way, and some of you is late
Closes Over the Top|m x1.8 blunt root.5:2 steal.35 root>x1.3|It is quite calm inside there. It is a bit green
ranger
Spit, Aimed|r x1 acid def_down.45:2 clean>x1.15|You have got a very good eye. You keep it wherever you like
Eyes Anywhere You Like|P acc+3 mdef+2 near.2>!mark:2|There is one round the back, at the moment, and one on a stick
Puddle in the Road|P crit+3 still>hidden:1,regen:1|It had not rained. They walked right up to it
Swallows It and Sends It Back|r x1.8 ign.3 then>copy,hp6|It was their arrow. It has been improved
knight
Soft Shield|m x1.05 @shield1:1 blunt hit>!slow:1|It goes in quite easily. It is getting it out again
Armour Full of Jelly|P when:armoured resist:pierce:20 regen%1|There is nobody in there. There is something in there, though, and it has got a cold hand
Fits Any Suit|P mdef+2 cover%6 matelow>~eva_up:2|You go round the outside of them, like a coat
The Wall You Cannot Cut|b fortress:1 regen:3:.07 then>&ward_slash:2|They cut it in half, and now there are two walls
warrior
Heavy, Wet Slap|m x1.3 blunt wet.5:2 wet>x1.2|It can be heard from some distance
Eats What It Kills|P killheal%10 kill>grow3:def:4|There were some boots, and then there were not
Bigger Every Meal|P hp%6 foefall>hp4|You started in a cup
Drops On You|m x2.2 a1 blunt slow.6:2 hit>leech5|It was on the ceiling. It was most of the ceiling
swordsman
Bends Round the Parry|m x1.2 acc12 steel>strip|An arm has an elbow. This does not have an elbow
Arm as Long as It Likes|P when:sword counter%8 miss>acc_up:1:10|It is still your turn. You are still over there
Grip Like Glue|P when:sword near.2>!slow:1 crit+3|You cannot be disarmed. It has been tried, and now we have two swords
Eight Arms, One Mind|m x.45 *8 need:sword crowd>x1.2|There is one behind you as well
lancer
Stretch and Stab|m x1.2 r3 acid fester.4:2|You are nowhere near them. You are over here
Pours Along the Pole|P when:pole eva+3 step>slip2|You are at that end of it, and then you are at the other end of it
Two of You Holding It|P when:pole atk%4 fresh%5|One for the front of it, and one for the back of it, and both of them are you
Up Through the Drain|m x1.9 r3 wet.6:2 stun.25:1 clean>!root:2|There was a grating. You came up through all of the holes at once
thief
Slips Under the Door|m x1 behind acid need:edged clean>x1.2|It is a very small gap. You are a very thin lodger
Shape of a Bucket|P first+1 eva+2 trait:slippery|It was a bucket. It went out of the room with the silver in it
It Is All Pocket|P crit>coin8 thrift%5|It is all just in there, going round slowly
Goes Home Wearing You|m x1.8 need:edged behind acid hit>rob then>hidden:1|He opened the door, and it was him, and he said come in
arcane
Bubble of Something|s x.75 +7 r6 acid slow.35:2 clean>late10|It floats. It is very pretty. Do not
Dissolved a Library|P int+1 mp%7 mdef+2|You had the whole of the third shelf. It was mostly about ships
Thinks With All of It|P matk%5 mpregen%1 cursed>mp6|There is not a head. It is all head
Prism in the Gel|s x.6 +12 *3 r7 arcane burn.3:2 slow.3:2|The light goes in white, and nobody could have told you that it had that many corners
black
Bad Puddle|s x.7 +6 r5 poison poison.5:3 mdef_down.25:2|It is not the sort that you jump in
Digests a Curse|P mdef+3 cursed>hp5,mp5|It tasted of pennies
Mould Grows on Everything|P dot%10 ail%5 curse.25>hp3|It has got you. It has got the furniture
Dark Water, Rising|s x1.4 +28 self a3 negative wet1:2 slow.5:2 fester.4:2|It was at the ankles. Nobody said anything until the knees
red
Acid Down the Fuller|m x1.15 acid mp def_down.35:2 steel>x1.25|There is a groove along the blade, and it is not empty
Learns by Eating|P matk%4 atk%4 kill>grow2:pow:4,grow2:atk:4|You had a wizard, and then you had a guardsman, and now you know a bit about both
Fire and Water Get Along|P resist:fire:20 cast3>shield:1|There was a lot of steam to begin with
Copy of the Master|m x1.6 arcane mp then>sum:mirror_self:3,mp5|There was one of you. There was only the one, and it was enough
cleric
Cool Hand, No Hand|h x.7 +8 r3 cleanse then>~ward_fire:2|It is nice on a burn. It is nice on most things
Clear All the Way Through|P heal%6 mdef+2 resist:poison:20|You can see the little lamp behind it, burning quite steadily
Takes the Sickness In|P heal%5 mend.35>cleanse,~cleanse|It was in them, and now it is in you, and now it is not anywhere
Everybody In|h x.65 +20 self a2 cleanall then>&shield:1|It closes over the top of you, and it is warm, and it hums
druid
Pond With Teeth|s x.8 +6 r5 cold wet.5:2 wet>!root:1|There were some ducks on it earlier
Rain Is Family|P natk%5 regen%1 resist:lightning:-10|You go out and stand in it. Some of it stays
Splits in the Spring|P summon%10 hp%4 call>&hp5|There is you, and there is you, and that one is shy
Pond Gets Up and Walks|u sum:slime:3:5 then>&regen:3|It has picked up a frog. The frog does not seem to mind
seer
Lens of Clear Gel|s x.75 +6 r8 fire mark>x1.25 burn.3:2|You only have to stand in the sun, and think about somebody
Reflections in It|P mdef+3 foecast.35>copy|They are in there, upside down, and they are about a second early
Ripples Come Before|P eva+3 first+1 matk%3|You shook, and then the door opened
The Bottom of the Well|s x1.6 +28 r7 cold silence.4:2 wet.5:2 wet>x1.2|You look down, and somebody down there has already been looking up
bard
Glass-Bowl Note|s x.8 +6 r6 sonic wet>x1.35 mdef_down.35:2|You run a finger round the rim. You are the finger. You are the rim
Bubbles in Time|P pres%5 cast3>&hp2|One, two, three, pop
Echo in the Jelly|P pres%4 echo%6|It goes in, and it goes round, and it comes back out a bit slower
Dance of the Wobbling Lights|p a3 eva_up:3 regen:3 then>&ward_blunt:2|Everybody loosens up. Nobody has got any choice in the matter
alchemist
Spoonful of Yourself|s x.85 +6 r5 acid hp.03 fester.35:3|You will grow it back. You usually do
Is the Laboratory|P int+1 thrift%7 resist:acid:40|It is all done in there. You can watch, if you hold up a light
Never Washes the Beaker|P dot%10 curse.25>!poison:2|There are six things in it, and one of them is winning
Universal Solvent|s x1.6 +30 r5 acid ign.4 def_down.7:3 hit>strip|There is a question about what you keep it in. You keep it in you
engineer
Oil That Thinks|s x.8 +6 r4 acid slow.4:2 steel>!def_down:2|It gets into the gears, and it has a look round
Seals the Leak|P def+1 regen%1 matelow>~regen:3|You put a bit of you in it. That bit is a pipe now
Goes In at the Keyhole|P ign%7 first+1 crit+2|You turn it from the inside, with a sort of a thumb
Pressure Vessel|s x1.4 +34 self a2 blunt push1 wet.5:2 then>shield:1|You hold it, and you hold it, and you go quite round, and you go quite red

# vampire
martial
Cold Fingers on the Throat|m x1.1 cold steal.2 atk_down.3:2|There was no sound at all. There was only somebody's rings
Does Not Breathe Hard|P every3>sp8 tenacity%8|You stopped some time ago. You had only been doing it to be polite
Older Than the School|P when:unarmed crit+4 drain%3|You knew the man who thought of it. He tasted of cloves
Embrace|m x2.1 steal.5 charm.25:1 lone>x1.2|It looks quite kind, from over there
ranger
Quill Dipped in Red|r x1 bleed.4:3 bleed>leech3|You write to them first. It is only manners
Hears the Heart Go|P acc+4 finisher%8 night%4|It is behind that wall. It is going rather fast
Hunts by Invitation|P crit+3 night%6 kill>hp5|You were asked in, once, by somebody's great-grandmother, and nobody ever took it back
Red Volley Under the Moon|r x.7 *3 bleed.45:3 night>x1.25 bleed>hp5|There were three of them on the balcony, and they had been waving
knight
Courteous Thrust|m x1.15 steal.15 lone>x1.2 @def_up:1|After you. No. After you. I insist
Black Plate, Red Lining|P def+2 drain%2 night%4|It has to be the good velvet. You will be buried in it
Lord of an Empty House|P when:armoured regen%1 alone>def_up:1,mdef_up:1|There are ninety rooms. There is one candle, and it moves
Nobody Leaves the Ball|m x1.6 a2 self taunt1:2 steal.25 night>!fear:1|The doors have been shut since eleven
warrior
Tears It Open|m x1.3 slash bleed.5:3 kill>hp10|You do have a very nice knife for it. You were hungry
Hunger Wakes First|P atk%4 drain%3 low>next60|You are always the second one to know about it
Centuries of Bad Temper|P atk%5 night%5 kill>regen:2|It was a small thing. It was about a hat. They have all been dead for years
Red Harvest|m x1.6 a1 slash bleed.6:3 steal.3 crowd>x1.2|They came up to the castle with their forks. It was very thoughtful of them
swordsman
Duel at the Witching Hour|m x1.25 steal.15 night>x1.2|You have both got your collars open. It is nearly time
Three Hundred Seasons of Fencing|P when:sword acc+4 crit+4 crit>hp3|You used to let them win, in the first hundred
Blood Grooves Run Upwards|P when:sword drain%4 crit>grow2:atk:4|It goes up the blade, and over the hilt, and it does not stain your cuff
Rose Opened With a Blade|m x2.2 crit20 bleed1:3 steal.25|There is a petal, and there is a petal, and there is another one
lancer
Impaler's Courtesy|m x1.3 r2 bleed.45:3 kill>!fear:1|There used to be a whole avenue of them. It was thought to be very striking
Never Once Hurried|P when:pole tenacity%8 still>next15|They run up to you, and they get tired, and you have not moved your feet
Castle Guard Forever|P when:pole trait:zoc regen%1|You were told to stay at that gate. It was a different century
Stake Through Everyone Else|m x1.8 l4 pierce steal.25 many>hp8|You have never cared for them. You do see the point
thief
Kiss on the Wrist|m x1.05 need:edged steal.2 mark.4:2|You bow, and you do not get up again for rather a long time
Not in the Mirror|P eva+4 critted>hidden:1|There is the room, and there is the bed, and there is the open window
Mist Under the Door|P moved3>hidden:1 drain%2|It was a clear night. There was only that one bit of fog, and it had come to the right house
Bat, Bat, Bat, You|m x2.1 need:edged behind steal.3 then>slip2|They were all looking at the bats
arcane
Red Thread|s x.75 +6 r6 steal.25 bleed.3:2 arcane|It comes out of them, and it goes into you, and it is ever so thin
Reads by No Light|P matk%4 night%5 mp%4|You have had the time. You have had the whole of the time
Blood Is Only Ink|P matk%6 hp%-3 kill>mp8|You ran out of the other sort in the second century
Moon Drunk to the Lees|s x1.7 +28 r7 cold steal.35 night>x1.25 then>mp10|You tip it up, and it goes dark, and you wipe your mouth
black
Sip|s x.7 +6 r5 steal.45 mpsteal.2|You would not call it a bite
Coffin Lined With Letters|P matk%5 mdef+3 low>mp15|She wrote to you for sixty years. You kept every one of them
Thirst That Learns|P matk%4 drain%3 curse>grow1:pow:8|It knows what it likes, now
All the Wine in the Cellar|s x1.5 +28 self a3 steal.4 bleed.5:3 crowd>hp10|It is a very good year, and he was called Thomas
red
Red Is Your Colour|m x1.15 arcane mp steal.15 bleed>mp4|You always did look well in it
Crimson Tutor|P matk%5 atk%3 drain%2|Lessons are after dark. Please bring a scarf
Etiquette of the Duel|P int+1 duel%6 mdef+2|You salute, and you wait, and you let them have the first one
Waltz of the Red Hour|m x.8 *3 negative mp steal.25 night>x1.2|One, two, three. You may sit down now. They have sat down
cleric
Old Blood for New|h x.75 +9 r4 none hp.04 then>~atk_up:2|You bite your own wrist for it, and you look away
Prays With the Lamps Out|P heal%6 night%3 mdef+2|You are not sure that anybody is listening. You were not sure before, either
Every Drop Is Counted|P heal%5 drain%3 kill>&hp3|You keep it in a book. You are very fair about it
Communion of the Long Night|h x.6 +18 self a3 none night>&regen:3 then>&atk_up:2|You pass the cup along. It does not seem to get any emptier
druid
Bats Out of the Belfry|s x.55 +5 *2 r6 slash steal.15 blind.2:1|There were not any bats up there. You had been quite sure of it
Garden That Opens at Night|P natk%5 night%5 foefall>mp4|It is all white flowers. They open when you go by
Wolves at the Door Are Yours|P summon%10 drain%2 natk%3|You let them in, when it is cold, and they lie across your feet
Children of the Night, Sing|u sum:vampire_wolf:2:5 then>&next25,&steady|Listen to that. There used to be eleven parts
seer
Portrait With the Eyes Cut Out|s x.75 +6 r7 negative mark.4:2 fear.15:1|It has been watching you eat your soup
Seen It All Before|P mdef+3 matk%4 critted>shield:1|This is the fourth war. It is the third one with that name
Names in the Family Bible|P matk%5 kill>!mark:2|You can turn back to the front of it, and there you are. You have the same collar on
Midnight Told You|s x1.8 +30 r7 negative steal.3 silence.35:1 night>surecrit|It strikes twelve, and it goes on striking
bard
Whisper at the Nape|s x.75 +6 r5 charm.2:1 steal.2|You are on the other side of the room. You are not on the other side of the room
Voice Like Dark Honey|P pres%6 ail%5 night%3|They could not have told you what it was that you said
Last Guest at the Party|P pres%5 foefall>hp3,mp3|They have all gone home. They have all gone somewhere
Nocturne for an Open Window|s x1.3 +26 r6 a2 sleep.35:1 steal.3 night>&hp6|They all get up, very slowly, and they all go and undo the latch
alchemist
Vial of the Good Stuff|s x.75 +7 r5 acid bleed.35:3 bleed>hp6|You were keeping it for a birthday
Vintner of the Red|P int+1 drain%2 dot%6|North side of the hill, and a dry summer, and a farmer who worried
Preserved Rather Well|P hp%5 resist:poison:25 immune:bleed|You are not sure how. You have written to several people
The Sun in a Bottle|s x1.5 +32 r6 a1 fire blind.5:2 hp.08 night>x1.2|You wear three pairs of gloves, and you throw it a very long way
engineer
Syringe on a Spring|s x.8 +5 r5 pierce steal.25 bleed.25:2|It says medicine on the side, in the old spelling
Clocks That Only Count Nights|P night%6 int+1 first+1|There is no noon on it. There is a little door there, painted shut
Pipes Full of Something Red|P regen%1 thrift%5 kill>free|It is not water. You would rather that they did not ask
Iron Maiden, Improved|m x2 pierce need:none root.4:1 bleed1:3 steal.25|You have padded the back of it. People were complaining
`;
